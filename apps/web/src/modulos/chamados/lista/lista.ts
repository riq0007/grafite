// O que a Lista dos chamados monta do quadro e da lista dos prazos (spec modulo-chamados, "Lista dos
// chamados"; change lista-dos-chamados, design, decisões 1 e 3): as abas são as da triagem e das
// colunas do quadro, na mesma ordem e com as mesmas chaves; a contagem é a da coluna; e as linhas
// dos abertos seguem a ordem dos quadrados da coluna. Nos resolvidos, a Triagem sai, e a aba de uma
// pessoa leva a conta dela à rota dos resolvidos.
import type { HorarioDaTi } from '@grafite/domain';
import { type BuscaDaAbertura, validarAbertura } from '../abertura/abertura.ts';
import type { ChamadoNosPrazos, QuadroDosChamados } from '../consultas.ts';
import type { ContarOPrazo } from '../prazo.ts';
import { chaveDaColuna, type Quadrado, quadradosDaColuna } from '../quadro/quadro.ts';

/** O que a lista mostra: os abertos, ao abrir, ou os resolvidos. */
export type MostrarNaLista = 'abertos' | 'resolvidos';

export const ABA_DE_TODOS = 'todos';
export const ABA_DA_TRIAGEM = 'triagem';

/** Uma aba da lista. */
export interface AbaDaLista {
  /** "todos", "triagem" ou a chave da coluna no quadro. */
  chave: string;
  /** "Todos", "Triagem" ou o nome da pessoa, com "(não atende mais)" na coluna de quem saiu. */
  nome: string;
  /** O nome da pessoa, sem a marca, para as frases; nulo em "Todos" e na "Triagem". */
  pessoa: string | null;
  /** A conta da pessoa, que filtra os resolvidos; nula em "Todos" e na "Triagem". */
  conta: string | null;
  /** Os números dos abertos da aba, como o quadro os traz. */
  abertos: readonly number[];
}

/** A busca do endereço da lista: a aba, o mostrar e o `abrir` da gaveta da abertura. */
export interface BuscaDaLista extends BuscaDaAbertura {
  aba?: string;
  mostrar?: 'resolvidos';
}

/** A aba como texto e o `mostrar` só nos resolvidos; o resto do endereço é ignorado. */
export function validarBuscaDaLista(busca: Record<string, unknown>): BuscaDaLista {
  return {
    ...(typeof busca.aba === 'string' && busca.aba !== '' ? { aba: busca.aba } : {}),
    ...(busca.mostrar === 'resolvidos' ? { mostrar: 'resolvidos' as const } : {}),
    ...validarAbertura(busca),
  };
}

/**
 * As abas, na ordem: "Todos", a "Triagem", só nos abertos, e uma por coluna do quadro, na ordem das
 * colunas, com as de quem não atende mais depois das outras, como o quadro já as traz.
 */
export function abasDaLista(
  quadro: Pick<QuadroDosChamados, 'triagem' | 'colunas'>,
  mostrar: MostrarNaLista,
): AbaDaLista[] {
  const todos: AbaDaLista = {
    chave: ABA_DE_TODOS,
    nome: 'Todos',
    pessoa: null,
    conta: null,
    abertos: [...quadro.triagem.abertos, ...quadro.colunas.flatMap((coluna) => coluna.abertos)],
  };
  const triagem: AbaDaLista = {
    chave: ABA_DA_TRIAGEM,
    nome: 'Triagem',
    pessoa: null,
    conta: null,
    abertos: quadro.triagem.abertos,
  };
  const pessoas = quadro.colunas.map(
    (coluna): AbaDaLista => ({
      chave: chaveDaColuna(coluna),
      nome: coluna.naoAtendeMais ? `${coluna.nome} (não atende mais)` : coluna.nome,
      pessoa: coluna.nome,
      conta: coluna.conta,
      abertos: coluna.abertos,
    }),
  );
  return mostrar === 'abertos' ? [todos, triagem, ...pessoas] : [todos, ...pessoas];
}

/** "Ana Souza · 2" nos abertos; nos resolvidos, só o nome, porque a contagem é a dos abertos. */
export const rotuloDaAba = (aba: AbaDaLista, mostrar: MostrarNaLista) =>
  mostrar === 'abertos' ? `${aba.nome} · ${aba.abertos.length}` : aba.nome;

/**
 * A aba do endereço; sem ela, ou com uma que não está nas abas, como a de quem saiu das colunas ou a
 * Triagem nos resolvidos, "Todos", que é sempre a primeira.
 */
export function abaEscolhida(abas: readonly AbaDaLista[], chave: string | undefined): AbaDaLista {
  const todos = abas[0];
  if (!todos) throw new Error('A lista sempre tem a aba "Todos".');
  return abas.find((aba) => aba.chave === chave) ?? todos;
}

/** As linhas dos abertos da aba, na ordem dos quadrados das colunas do quadro. */
export const linhasDosAbertos = (
  aba: AbaDaLista,
  contexto: {
    lista: ReadonlyMap<number, ChamadoNosPrazos>;
    horario: HorarioDaTi;
    contar: ContarOPrazo;
  },
): Quadrado[] => quadradosDaColuna(aba.abertos, contexto);

/** A frase da lista sem chamados, pela aba e pelo que ela mostra. */
export function textoDaListaVazia(aba: AbaDaLista, mostrar: MostrarNaLista): string {
  if (mostrar === 'resolvidos') {
    return aba.pessoa ? `${aba.pessoa} não resolveu nenhum chamado.` : 'Nenhum chamado resolvido.';
  }
  if (aba.chave === ABA_DA_TRIAGEM) return 'Nenhum chamado na triagem.';
  return aba.pessoa ? `Nenhum chamado aberto com ${aba.pessoa}.` : 'Nenhum chamado aberto.';
}
