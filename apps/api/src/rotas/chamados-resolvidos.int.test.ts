// Os chamados resolvidos em páginas (spec chamados, "Resolvidos em páginas"; change
// lista-dos-chamados, design, decisão 2, e tarefa 1.1): os resolvidos que a conta vê, com os
// fechados, do mais novo ao mais velho pela resolução, o empate pelo número maior, de uma conta ou de
// todas, 50 de cada vez, com o cursor da página seguinte.
import { chamados, naOrganizacao } from '@grafite/db';
import { HORARIO_DA_TI_PADRAO, prazoEmMinutos } from '@grafite/domain';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  type ChamadosDeTeste,
  montarChamados,
  type UsuarioDosChamados,
} from '../../test/chamados.ts';
import { type ApiDeTeste, abrirApi, criarConta, criarRelogio } from '../../test/integracao.ts';

const host = 'grafite.chamados-resolvidos.local';
const hostDasPaginas = 'grafite.chamados-resolvidos-paginas.local';
/** A segunda, 30 de novembro de 2026, às 12:00 em São Paulo. */
const AGORA = new Date('2026-11-30T15:00:00.000Z');
const MINUTO = 60_000;
const HORA = 60 * MINUTO;

let api: ApiDeTeste;
let c: ChamadosDeTeste;

type LocalDoResolvido = 'jundiai' | 'campinas' | null;

interface Resolvido {
  numero: number;
  local: LocalDoResolvido;
  /** Quem resolveu. */
  por: UsuarioDosChamados;
  /** Quem atendia; sem ele, quem resolveu. */
  com?: UsuarioDosChamados;
  em: Date;
  fechadoEm?: Date;
  situacao?: 'resolvido' | 'em-atendimento';
}

/** Os chamados gravados direto no banco, resolvidos ou abertos, como as ações gravam. */
const incluir = (de: ChamadosDeTeste, lista: Resolvido[]) =>
  naOrganizacao(api.banco, de.org, (tx) =>
    tx.insert(chamados).values(
      lista.map((chamado) => {
        const resolvido = (chamado.situacao ?? 'resolvido') === 'resolvido';
        const abertoEm = new Date(chamado.em.getTime() - 2 * HORA);
        return {
          orgId: de.org,
          numero: chamado.numero,
          tipoId: de.tipos.Outro ?? '',
          titulo: `Chamado ${chamado.numero}`,
          tituloNormalizado: `chamado ${chamado.numero}`,
          pessoaId: de.pessoas.marina,
          origem: 'ti' as const,
          abertoPor: de.conta('ana'),
          abertoEm,
          formulario: {},
          locais: chamado.local === null ? [] : [de.locais[chamado.local]],
          semLocal: chamado.local === null,
          situacao: chamado.situacao ?? ('resolvido' as const),
          responsavelId: de.conta(chamado.com ?? chamado.por),
          responsavelDesde: abertoEm,
          prazo: {
            ...prazoEmMinutos(
              {
                modo: 'horario',
                resposta: { valor: 1, unidade: 'h' },
                resolucao: { valor: 8, unidade: 'h' },
              },
              HORARIO_DA_TI_PADRAO,
            ),
          },
          relogioDesde: resolvido ? null : abertoEm,
          primeiraRespostaEm: abertoEm,
          resolvidoEm: resolvido ? chamado.em : null,
          resolvidoPor: resolvido ? de.conta(chamado.por) : null,
          fechadoEm: chamado.fechadoEm ?? null,
        };
      }),
    ),
  );

interface ResolvidoNaResposta {
  numero: number;
  titulo: string;
  tipo: { id: string; nome: string; icone: string };
  pessoa: { id: string; nome: string };
  resolvidoPor: { conta: string; nome: string };
  resolvidoEm: string;
  fechado: boolean;
}

interface Pagina {
  chamados: ResolvidoNaResposta[];
  proximo: string | null;
}

const resolvidos = async (
  usuario: UsuarioDosChamados | 'sem',
  consulta: Record<string, string> = {},
  de: ChamadosDeTeste = c,
) => {
  const busca = new URLSearchParams(consulta).toString();
  return de.cliente.consultar(
    `/chamados/resolvidos${busca ? `?${busca}` : ''}`,
    usuario === 'sem' ? semAcesso : de.como(usuario),
  );
};

const numeros = (pagina: Pagina) => pagina.chamados.map(({ numero }) => numero);

let semAcesso: ReturnType<ChamadosDeTeste['como']>;

beforeAll(async () => {
  api = await abrirApi({ relogio: criarRelogio(AGORA) });
  c = await montarChamados(api, host);
  await c.entrar();
  await criarConta(api, c.org, { usuario: 'sem', nome: 'Sem Chamados' });
  semAcesso = await c.cliente.entrar('sem');
  await incluir(c, [
    // Ana atendia o #2001, e Diego o resolveu.
    {
      numero: 2001,
      local: 'jundiai',
      por: 'diego',
      com: 'ana',
      em: new Date(AGORA.getTime() - 3 * HORA),
    },
    {
      numero: 2002,
      local: 'campinas',
      por: 'ana',
      em: new Date(AGORA.getTime() - HORA),
      fechadoEm: new Date(AGORA.getTime() - 30 * MINUTO),
    },
    { numero: 2003, local: 'campinas', por: 'elisa', em: new Date(AGORA.getTime() - HORA) },
    {
      numero: 2004,
      local: 'jundiai',
      por: 'ana',
      em: new Date(AGORA.getTime() - 10 * MINUTO),
      situacao: 'em-atendimento',
    },
    { numero: 2005, local: null, por: 'carla', em: new Date(AGORA.getTime() - 2 * HORA) },
  ]);
});

describe('os resolvidos em páginas', () => {
  it('traz só os resolvidos, do mais novo, com o empate pelo número maior, e o que cada um mostra', async () => {
    const r = await resolvidos('ana');
    expect(r.statusCode, r.body).toBe(200);
    const pagina = r.json() as Pagina;
    expect(numeros(pagina)).toEqual([2003, 2002, 2005, 2001]);
    expect(pagina.proximo).toBeNull();
    expect(pagina.chamados[1]).toEqual({
      numero: 2002,
      titulo: 'Chamado 2002',
      tipo: { id: c.tipos.Outro, nome: 'Outro', icone: expect.any(String) },
      pessoa: { id: c.pessoas.marina, nome: 'Marina Rocha' },
      resolvidoPor: { conta: c.conta('ana'), nome: 'Ana Souza' },
      resolvidoEm: new Date(AGORA.getTime() - HORA).toISOString(),
      fechado: true,
    });
    expect(pagina.chamados[0]?.fechado).toBe(false);
  });

  it('traz só os dos locais que a conta vê', async () => {
    const r = await resolvidos('bruno');
    expect(r.statusCode, r.body).toBe(200);
    expect(numeros(r.json() as Pagina)).toEqual([2003, 2002]);
  });

  it('com a conta, traz só os que ela resolveu, mesmo o que outra pessoa atendia', async () => {
    const deDiego = await resolvidos('ana', { conta: c.conta('diego') });
    expect(numeros(deDiego.json() as Pagina)).toEqual([2001]);
    const deAna = await resolvidos('ana', { conta: c.conta('ana') });
    expect(numeros(deAna.json() as Pagina)).toEqual([2002]);
  });

  it('recusa quem não vê os chamados e o cursor que não se lê', async () => {
    expect((await resolvidos('sem')).statusCode).toBe(403);
    const r = await resolvidos('ana', { apos: 'qualquer-coisa' });
    expect(r.statusCode, r.body).toBe(400);
  });

  it('pagina de 50 em 50 pelo cursor, sem repetir nem pular', async () => {
    const outra = await montarChamados(api, hostDasPaginas);
    await outra.entrar('ana');
    // 120 resolvidos, de dois em dois no mesmo minuto, para o empate cair entre as páginas.
    await incluir(
      outra,
      Array.from({ length: 120 }, (_, indice) => ({
        numero: 3001 + indice,
        local: 'jundiai' as const,
        por: 'diego' as const,
        em: new Date(AGORA.getTime() - Math.floor(indice / 2) * MINUTO),
      })),
    );
    const vistos: number[] = [];
    const tamanhos: number[] = [];
    let apos: string | null = null;
    do {
      const consulta: Record<string, string> = apos ? { apos } : {};
      const r = await resolvidos('ana', consulta, outra);
      expect(r.statusCode, r.body).toBe(200);
      const pagina = r.json() as Pagina;
      tamanhos.push(pagina.chamados.length);
      vistos.push(...numeros(pagina));
      apos = pagina.proximo;
    } while (apos !== null && tamanhos.length < 5);
    expect(tamanhos).toEqual([50, 50, 20]);
    // Do mais novo: no mesmo minuto, o número maior primeiro.
    const esperados = Array.from({ length: 60 }, (_, par) => [
      3002 + 2 * par,
      3001 + 2 * par,
    ]).flat();
    expect(vistos).toEqual(esperados);
  });
});
