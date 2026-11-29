// O AD falso da pilha (change aba-dos-colaboradores, design, decisão 14): um servidor LDAP em
// processo, no 127.0.0.1, como o SMTP e o push falsos. Ele fala o pouco do LDAP v3 que o cliente do
// diretório usa: o bind simples, a busca com a base, o escopo, o filtro, os atributos pedidos, o
// limite e o controle da paginação, e o unbind. Como o AD, ele só busca depois do bind, e o
// `objectSid` vai em bytes e casa no filtro pela forma `S-1-5-…`. As entradas ficam em memória.
import { type AddressInfo, createServer, type Socket } from 'node:net';

/** Uma entrada do AD: o DN, os atributos e, para quem entra, a senha. */
export interface EntradaDoAdFalso {
  dn: string;
  atributos: Record<string, (string | Buffer)[]>;
  senha?: string;
}

export interface AdFalso {
  /** O endereço do servidor, como `ldap://127.0.0.1:38389`. */
  url: string;
  fechar: () => Promise<void>;
}

/** Os bytes do `objectSid` de um SID em texto (MS-DTYP, 2.4.2.2). */
export function bytesDoSid(sid: string): Buffer {
  const partes = sid.split('-');
  const subautoridades = partes.slice(3).map(Number);
  const bytes = Buffer.alloc(8 + 4 * subautoridades.length);
  bytes[0] = 1;
  bytes[1] = subautoridades.length;
  bytes.writeUIntBE(Number(partes[2]), 2, 6);
  subautoridades.forEach((parte, indice) => {
    bytes.writeUInt32LE(parte, 8 + 4 * indice);
  });
  return bytes;
}

function textoDoSid(bytes: Buffer): string {
  if (bytes.length < 8) return '';
  const partes = [`S-${bytes[0]}-${bytes.readUIntBE(2, 6)}`];
  for (let indice = 8; indice + 4 <= bytes.length; indice += 4) {
    partes.push(String(bytes.readUInt32LE(indice)));
  }
  return partes.join('-');
}

// As operações e os resultados do LDAP v3 (RFC 4511) que o AD falso usa.
const BIND = 0x60;
const RESPOSTA_DO_BIND = 0x61;
const UNBIND = 0x42;
const BUSCA = 0x63;
const ENTRADA_ACHADA = 0x64;
const BUSCA_FEITA = 0x65;
const MUDANCA = 0x66;
const RESPOSTA_DA_MUDANCA = 0x67;
const ESTENDIDA = 0x77;
const RESPOSTA_ESTENDIDA = 0x78;
const SUCESSO = 0;
const FORA_DE_ORDEM = 1;
const LIMITE_EXCEDIDO = 4;
const OBJETO_INEXISTENTE = 32;
const CREDENCIAIS_INVALIDAS = 49;
const NAO_FAZ = 53;
const CONTROLE_DA_PAGINACAO = '1.2.840.113556.1.4.319';

/** Um TLV do BER: a etiqueta, o valor e onde ele termina. */
interface Tlv {
  tag: number;
  valor: Buffer;
  fim: number;
}

/** O TLV que começa em `inicio`, ou `null` enquanto os bytes não chegaram inteiros. */
function lerTlv(bytes: Buffer, inicio = 0): Tlv | null {
  if (bytes.length < inicio + 2) return null;
  const tag = bytes[inicio] ?? 0;
  let tamanho = bytes[inicio + 1] ?? 0;
  let comeco = inicio + 2;
  if (tamanho & 0x80) {
    const quantos = tamanho & 0x7f;
    if (bytes.length < comeco + quantos) return null;
    tamanho = quantos === 0 ? 0 : bytes.readUIntBE(comeco, quantos);
    comeco += quantos;
  }
  if (bytes.length < comeco + tamanho) return null;
  return { tag, valor: bytes.subarray(comeco, comeco + tamanho), fim: comeco + tamanho };
}

function filhos(valor: Buffer): Tlv[] {
  const lista: Tlv[] = [];
  for (let posicao = 0; posicao < valor.length; ) {
    const filho = lerTlv(valor, posicao);
    if (!filho) break;
    lista.push(filho);
    posicao = filho.fim;
  }
  return lista;
}

const numero = (valor: Buffer) =>
  valor.length === 0 ? 0 : valor.readIntBE(0, Math.min(valor.length, 6));
const texto = (valor: Buffer) => valor.toString('utf8');

function tlv(tag: number, ...partes: Buffer[]): Buffer {
  const valor = Buffer.concat(partes);
  const tamanho: number[] = [];
  for (let resto = valor.length; resto > 0; resto = Math.floor(resto / 256)) {
    tamanho.unshift(resto % 256);
  }
  const cabeca =
    valor.length < 0x80 ? [tag, valor.length] : [tag, 0x80 | tamanho.length, ...tamanho];
  return Buffer.concat([Buffer.from(cabeca), valor]);
}

const octetos = (valor: string | Buffer) =>
  tlv(0x04, Buffer.isBuffer(valor) ? valor : Buffer.from(valor, 'utf8'));

function inteiro(tag: number, valor: number): Buffer {
  const bytes: number[] = [];
  let resto = valor;
  do {
    bytes.unshift(resto % 256);
    resto = Math.floor(resto / 256);
  } while (resto > 0);
  if ((bytes[0] ?? 0) & 0x80) bytes.unshift(0);
  return tlv(tag, Buffer.from(bytes));
}

const resultado = (tag: number, codigo: number, mensagem = '') =>
  tlv(tag, inteiro(0x0a, codigo), octetos(''), octetos(mensagem));

const mensagem = (id: number, operacao: Buffer, controles?: Buffer) =>
  tlv(0x30, inteiro(0x02, id), operacao, ...(controles ? [controles] : []));

/** O valor para comparar: minúsculo e sem os espaços em volta das vírgulas e dos iguais do DN. */
const normalizar = (valor: string) =>
  valor
    .trim()
    .toLowerCase()
    .replace(/\s*([,=])\s*/g, '$1');

/** Os valores de um atributo em texto, com o `objectSid` na forma `S-1-5-…`. */
function textos(entrada: EntradaDoAdFalso, atributo: string): string[] {
  const nome = Object.keys(entrada.atributos).find(
    (chave) => chave.toLowerCase() === atributo.toLowerCase(),
  );
  const valores = nome ? (entrada.atributos[nome] ?? []) : [];
  return valores.map((valor) => (Buffer.isBuffer(valor) ? textoDoSid(valor) : valor));
}

function casaOsPedacos(valor: string, pedacos: Tlv[]): boolean {
  let posicao = 0;
  for (const pedaco of pedacos) {
    const parte = texto(pedaco.valor).toLowerCase();
    if (pedaco.tag === 0x80) {
      if (!valor.startsWith(parte)) return false;
      posicao = parte.length;
    } else if (pedaco.tag === 0x81) {
      const achado = valor.indexOf(parte, posicao);
      if (achado < 0) return false;
      posicao = achado + parte.length;
    } else if (pedaco.tag === 0x82) {
      if (!valor.endsWith(parte) || valor.length - parte.length < posicao) return false;
    }
  }
  return true;
}

/** Se a entrada casa com o filtro: o `&`, o `|`, o `!`, o igual, o com `*` e o presente. */
function casa(filtro: Tlv, entrada: EntradaDoAdFalso): boolean {
  switch (filtro.tag) {
    case 0xa0:
      return filhos(filtro.valor).every((filho) => casa(filho, entrada));
    case 0xa1:
      return filhos(filtro.valor).some((filho) => casa(filho, entrada));
    case 0xa2: {
      const [filho] = filhos(filtro.valor);
      return filho ? !casa(filho, entrada) : false;
    }
    case 0xa3:
    case 0xa8: {
      const [atributo, valor] = filhos(filtro.valor);
      if (!atributo || !valor) return false;
      const procurado = normalizar(texto(valor.valor));
      return textos(entrada, texto(atributo.valor)).some((v) => normalizar(v) === procurado);
    }
    case 0xa4: {
      const [atributo, pedacos] = filhos(filtro.valor);
      if (!atributo || !pedacos) return false;
      return textos(entrada, texto(atributo.valor)).some((v) =>
        casaOsPedacos(v.toLowerCase(), filhos(pedacos.valor)),
      );
    }
    case 0x87: {
      const atributo = texto(filtro.valor);
      return atributo.toLowerCase() === 'objectclass' || textos(entrada, atributo).length > 0;
    }
    default:
      return false;
  }
}

/** Se a entrada está no escopo da busca: a própria base, o nível abaixo dela ou a árvore inteira. */
function noEscopo(entrada: EntradaDoAdFalso, base: string, escopo: number): boolean {
  const dn = normalizar(entrada.dn);
  const raiz = normalizar(base);
  if (escopo === 0) return dn === raiz;
  if (escopo === 1) return dn.slice(dn.indexOf(',') + 1) === raiz;
  return dn === raiz || dn.endsWith(`,${raiz}`);
}

function atender(socket: Socket, entradas: EntradaDoAdFalso[]) {
  let pendente = Buffer.alloc(0);
  let entrou = false;

  /** O bind pelo DN ou pelo UPN, com a senha da entrada; a senha vazia, a entrada anônima, não. */
  const confere = (nome: string, senha: string) =>
    senha !== '' &&
    entradas.some(
      (entrada) =>
        entrada.senha === senha &&
        [entrada.dn, ...textos(entrada, 'userPrincipalName')].some(
          (aceito) => normalizar(aceito) === normalizar(nome),
        ),
    );

  function buscar(id: number, operacao: Tlv, controles: Tlv | undefined) {
    const [base, escopo, , limite, , , filtro, pedidos] = filhos(operacao.valor);
    if (!base || !escopo || !limite || !filtro || !pedidos) {
      socket.destroy();
      return;
    }
    if (!entrou) {
      socket.write(mensagem(id, resultado(BUSCA_FEITA, FORA_DE_ORDEM, 'Falta o bind.')));
      return;
    }
    const raiz = texto(base.valor);
    const nivel = numero(escopo.valor);
    if (nivel === 0 && !entradas.some((entrada) => normalizar(entrada.dn) === normalizar(raiz))) {
      socket.write(mensagem(id, resultado(BUSCA_FEITA, OBJETO_INEXISTENTE)));
      return;
    }
    const nomes = filhos(pedidos.valor).map((pedido) => texto(pedido.valor).toLowerCase());
    const todos = nomes.length === 0 || nomes.includes('*');
    const achadas = entradas.filter(
      (entrada) => noEscopo(entrada, raiz, nivel) && casa(filtro, entrada),
    );
    const maximo = numero(limite.valor);
    const enviadas = maximo > 0 ? achadas.slice(0, maximo) : achadas;
    for (const entrada of enviadas) {
      const atributos = Object.entries(entrada.atributos).filter(
        ([nome]) => todos || nomes.includes(nome.toLowerCase()),
      );
      socket.write(
        mensagem(
          id,
          tlv(
            ENTRADA_ACHADA,
            octetos(entrada.dn),
            tlv(
              0x30,
              ...atributos.map(([nome, valores]) =>
                tlv(0x30, octetos(nome), tlv(0x31, ...valores.map(octetos))),
              ),
            ),
          ),
        ),
      );
    }
    // A paginação responde tudo numa página só, com o cookie vazio do fim.
    const paginada = filhos(controles?.valor ?? Buffer.alloc(0)).some(
      (controle) =>
        texto(filhos(controle.valor)[0]?.valor ?? Buffer.alloc(0)) === CONTROLE_DA_PAGINACAO,
    );
    const fimDaPaginacao = paginada
      ? tlv(
          0xa0,
          tlv(
            0x30,
            octetos(CONTROLE_DA_PAGINACAO),
            octetos(tlv(0x30, inteiro(0x02, 0), octetos(''))),
          ),
        )
      : undefined;
    const codigo = achadas.length > enviadas.length ? LIMITE_EXCEDIDO : SUCESSO;
    socket.write(mensagem(id, resultado(BUSCA_FEITA, codigo), fimDaPaginacao));
  }

  function responder(pedido: Tlv) {
    const [id, operacao, controles] = filhos(pedido.valor);
    if (!id || !operacao) {
      socket.destroy();
      return;
    }
    const numeroDoPedido = numero(id.valor);
    switch (operacao.tag) {
      case BIND: {
        const [, nome, credencial] = filhos(operacao.valor);
        entrou =
          nome !== undefined &&
          credencial?.tag === 0x80 &&
          confere(texto(nome.valor), texto(credencial.valor));
        socket.write(
          mensagem(
            numeroDoPedido,
            resultado(RESPOSTA_DO_BIND, entrou ? SUCESSO : CREDENCIAIS_INVALIDAS),
          ),
        );
        return;
      }
      case UNBIND:
        socket.end();
        return;
      case BUSCA:
        buscar(numeroDoPedido, operacao, controles);
        return;
      case MUDANCA:
        socket.write(mensagem(numeroDoPedido, resultado(RESPOSTA_DA_MUDANCA, NAO_FAZ)));
        return;
      case ESTENDIDA:
        socket.write(mensagem(numeroDoPedido, resultado(RESPOSTA_ESTENDIDA, NAO_FAZ)));
        return;
      default:
        socket.destroy();
    }
  }

  socket.on('data', (pedaco: Buffer) => {
    pendente = Buffer.concat([pendente, pedaco]);
    for (let pedido = lerTlv(pendente); pedido; pedido = lerTlv(pendente)) {
      pendente = pendente.subarray(pedido.fim);
      responder(pedido);
    }
  });
  socket.on('error', () => socket.destroy());
}

/** Sobe o AD falso numa porta livre do 127.0.0.1, com as entradas dadas. */
export async function iniciarAdFalso(entradas: EntradaDoAdFalso[]): Promise<AdFalso> {
  const conexoes = new Set<Socket>();
  const servidor = createServer((socket) => {
    conexoes.add(socket);
    socket.on('close', () => conexoes.delete(socket));
    atender(socket, entradas);
  });
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  const { port } = servidor.address() as AddressInfo;
  return {
    url: `ldap://127.0.0.1:${port}`,
    fechar: () =>
      new Promise<void>((pronto) => {
        for (const conexao of conexoes) conexao.destroy();
        servidor.close(() => pronto());
      }),
  };
}
