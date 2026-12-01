// O que a Lista dos chamados monta do quadro e da lista dos prazos (spec modulo-chamados, "Lista dos
// chamados"; change lista-dos-chamados, design, decisões 1 e 3): as abas, com a contagem nos
// abertos, a aba do endereço, que cai em "Todos", e as linhas dos abertos na ordem das colunas.
import { describe, expect, it } from 'vitest';
import {
  AGORA_DOS_MOCKUPS,
  ANA,
  coluna,
  FUSO_DOS_MOCKUPS,
  HORARIO_DOS_MOCKUPS,
  PRAZOS_DOS_MOCKUPS,
  QUADRO_DOS_MOCKUPS,
  RENATO,
} from '../../../teste/chamados.ts';
import { contadorDoPrazo } from '../prazo.ts';
import { chaveDaColuna, listaPorNumero } from '../quadro/quadro.ts';
import {
  ABA_DA_TRIAGEM,
  ABA_DE_TODOS,
  abaEscolhida,
  abasDaLista,
  linhasDosAbertos,
  rotuloDaAba,
  textoDaListaVazia,
  validarBuscaDaLista,
} from './lista.ts';

const RENATO_SAIU = coluna(RENATO, [1045], null, { naoAtendeMais: true });
const COM_QUEM_SAIU = {
  ...QUADRO_DOS_MOCKUPS,
  colunas: [...QUADRO_DOS_MOCKUPS.colunas, RENATO_SAIU],
};

const numerosDa = (chave: string) => {
  const aba = abaEscolhida(abasDaLista(QUADRO_DOS_MOCKUPS, 'abertos'), chave);
  return linhasDosAbertos(aba, {
    lista: listaPorNumero(PRAZOS_DOS_MOCKUPS),
    horario: HORARIO_DOS_MOCKUPS,
    contar: contadorDoPrazo(AGORA_DOS_MOCKUPS, FUSO_DOS_MOCKUPS),
  }).map((linha) => linha.numero);
};

describe('as abas da lista', () => {
  it('nos abertos: Todos, Triagem e as pessoas na ordem das colunas, com a contagem do quadro', () => {
    const abas = abasDaLista(COM_QUEM_SAIU, 'abertos');
    expect(abas.map((aba) => rotuloDaAba(aba, 'abertos'))).toEqual([
      'Todos · 13',
      'Triagem · 3',
      'Ana Souza · 2',
      'Bruno Lima · 2',
      'Diego Martins · 3',
      'Renato Alves · 2',
      'Renato Alves (não atende mais) · 1',
    ]);
    expect(abas.map((aba) => aba.chave).slice(0, 3)).toEqual([
      ABA_DE_TODOS,
      ABA_DA_TRIAGEM,
      chaveDaColuna(QUADRO_DOS_MOCKUPS.colunas[0] ?? RENATO_SAIU),
    ]);
    expect(abas[2]?.conta).toBe(ANA.conta);
  });

  it('nos resolvidos: sem a Triagem e sem a contagem', () => {
    const abas = abasDaLista(COM_QUEM_SAIU, 'resolvidos');
    expect(abas.map((aba) => rotuloDaAba(aba, 'resolvidos'))).toEqual([
      'Todos',
      'Ana Souza',
      'Bruno Lima',
      'Diego Martins',
      'Renato Alves',
      'Renato Alves (não atende mais)',
    ]);
    expect(abas[0]?.conta).toBeNull();
  });
});

describe('a aba do endereço', () => {
  const abertos = abasDaLista(QUADRO_DOS_MOCKUPS, 'abertos');
  const resolvidos = abasDaLista(QUADRO_DOS_MOCKUPS, 'resolvidos');
  const deAna = chaveDaColuna(QUADRO_DOS_MOCKUPS.colunas[0] ?? RENATO_SAIU);

  it('a aba que existe', () => {
    expect(abaEscolhida(abertos, deAna).nome).toBe('Ana Souza');
    expect(abaEscolhida(abertos, ABA_DA_TRIAGEM).nome).toBe('Triagem');
    expect(abaEscolhida(resolvidos, deAna).nome).toBe('Ana Souza');
  });

  it('sem a aba, a de quem saiu das colunas e a Triagem nos resolvidos caem em "Todos"', () => {
    expect(abaEscolhida(abertos, undefined).chave).toBe(ABA_DE_TODOS);
    expect(abaEscolhida(abertos, chaveDaColuna(RENATO_SAIU)).chave).toBe(ABA_DE_TODOS);
    expect(abaEscolhida(resolvidos, ABA_DA_TRIAGEM).chave).toBe(ABA_DE_TODOS);
  });

  it('o endereço: a aba como texto e o mostrar só nos resolvidos', () => {
    expect(validarBuscaDaLista({ aba: deAna, mostrar: 'resolvidos' })).toEqual({
      aba: deAna,
      mostrar: 'resolvidos',
    });
    expect(validarBuscaDaLista({ aba: '', mostrar: 'outro' })).toEqual({});
    expect(validarBuscaDaLista({ aba: 42, abrir: '1' })).toEqual({ abrir: 1 });
  });
});

describe('as linhas dos abertos', () => {
  it('na aba da pessoa, os da coluna dela, pelo vencimento', () => {
    expect(numerosDa(chaveDaColuna(QUADRO_DOS_MOCKUPS.colunas[2] ?? RENATO_SAIU))).toEqual([
      1039, 1036, 1029,
    ]);
    expect(numerosDa(ABA_DA_TRIAGEM)).toEqual([1038, 1040, 1042]);
  });

  it('em "Todos", todos os abertos numa ordem só: o estourado primeiro e os parados no fim', () => {
    const todos = numerosDa(ABA_DE_TODOS);
    expect(todos).toHaveLength(12);
    expect(new Set(todos)).toEqual(
      new Set([1038, 1040, 1042, 1031, 1041, 1032, 1034, 1029, 1036, 1039, 1033, 1037]),
    );
    expect(todos[0]).toBe(1033);
    // O #1031 e o #1038 vencem juntos: o menor número primeiro.
    expect(todos.indexOf(1031)).toBe(todos.indexOf(1038) - 1);
    expect(todos.slice(-3)).toEqual([1041, 1032, 1029]);
  });
});

describe('a lista vazia', () => {
  const [todos, triagem, deAna] = abasDaLista(QUADRO_DOS_MOCKUPS, 'abertos');

  it('diz o que falta em cada aba', () => {
    expect(todos && textoDaListaVazia(todos, 'abertos')).toBe('Nenhum chamado aberto.');
    expect(triagem && textoDaListaVazia(triagem, 'abertos')).toBe('Nenhum chamado na triagem.');
    expect(deAna && textoDaListaVazia(deAna, 'abertos')).toBe(
      'Nenhum chamado aberto com Ana Souza.',
    );
    expect(todos && textoDaListaVazia(todos, 'resolvidos')).toBe('Nenhum chamado resolvido.');
    expect(deAna && textoDaListaVazia(deAna, 'resolvidos')).toBe(
      'Ana Souza não resolveu nenhum chamado.',
    );
  });
});
