// As consultas dos chamados (spec modulo-chamados, "Telas atualizadas e módulo desligado"; change
// chamados-da-ti, design, decisões 14 e 22): tudo o que é dos chamados fica debaixo de uma chave,
// que o `chamados.mudaram` relê de uma vez; a ficha, debaixo dela, relê também pelos eventos do que
// só ela mostra; e os ajustes ficam à parte, com o evento deles. O quadro e a lista dos prazos são
// pedidos no fuso das preferências da conta, que decide o "hoje".
import type { components } from '@grafite/api-client';
import { useDataHora } from '@grafite/ui';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { consultar, paginar } from '../../api/consultas.ts';
import { useApi } from '../../api/useApi.tsx';

/** O começo da chave de toda consulta dos chamados: o quadro, os prazos e a ficha. */
export const CHAVE_DOS_CHAMADOS = ['chamados'] as const;

/** A chave da ficha do chamado, que mostra os alertas, a OS, a solicitação e o resumo do ativo. */
export const CHAVE_DA_FICHA_DO_CHAMADO = [...CHAVE_DOS_CHAMADOS, 'ficha'] as const;

/** O começo da chave dos ajustes: os tipos, o formulário, as respostas prontas e o horário. */
export const CHAVE_DOS_AJUSTES_DOS_CHAMADOS = ['ajustes-dos-chamados'] as const;

export type QuadroDosChamados = components['schemas']['QuadroDosChamados'];
export type ColunaDoQuadro = QuadroDosChamados['colunas'][number];
export type PrazosDosChamados = components['schemas']['PrazosDosChamados'];
export type ChamadoNosPrazos = PrazosDosChamados['chamados'][number];

/**
 * O quadro: a triagem, uma coluna por pessoa da TI, com a carga e os resolvidos hoje, e o aviso de
 * quem não vê a organização inteira (spec chamados, "Carga de cada pessoa").
 */
export function useQuadroDosChamados() {
  const api = useApi();
  const { fuso } = useDataHora();
  return useQuery({
    queryKey: [...CHAVE_DOS_CHAMADOS, 'quadro', fuso],
    queryFn: () =>
      consultar(
        () => api.GET('/chamados/quadro', { params: { query: { fuso } } }),
        'carregar o quadro dos chamados',
      ),
  });
}

export type FichaDoChamado = components['schemas']['FichaDoChamado'];

/**
 * A ficha do chamado aberto (spec modulo-chamados, "Chamado aberto"): o cabeçalho, o prazo, a
 * conversa e o que vem das outras capacidades. Só pede com o número do endereço válido.
 */
export function useFichaDoChamado(numero: number | null) {
  const api = useApi();
  return useQuery({
    queryKey: [...CHAVE_DA_FICHA_DO_CHAMADO, numero],
    enabled: numero !== null,
    queryFn: () =>
      consultar(
        () => api.GET('/chamados/{numero}', { params: { path: { numero: numero ?? 0 } } }),
        'carregar o chamado',
      ),
  });
}

export type TipoDaAbertura = components['schemas']['TipoDaAbertura'];

/**
 * Os tipos que a gaveta da abertura oferece, com o formulário de cada um, debaixo da chave dos
 * ajustes: o tipo ativado, inativado ou com o formulário trocado chega à gaveta aberta.
 */
export function useTiposDaAbertura() {
  const api = useApi();
  return useQuery({
    queryKey: [...CHAVE_DOS_AJUSTES_DOS_CHAMADOS, 'abertura'],
    queryFn: () => consultar(() => api.GET('/chamados/abertura'), 'carregar os tipos de chamado'),
  });
}

/** A lista dos abertos que a conta vê, com o tipo, o título e o relógio de cada um, e o horário. */
export function usePrazosDosChamados() {
  const api = useApi();
  const { fuso } = useDataHora();
  return useQuery({
    queryKey: [...CHAVE_DOS_CHAMADOS, 'prazos', fuso],
    queryFn: () =>
      consultar(
        () => api.GET('/chamados/prazos', { params: { query: { fuso } } }),
        'carregar os prazos dos chamados',
      ),
  });
}

export type ResolvidosDosChamados = components['schemas']['ResolvidosDosChamados'];
export type ChamadoResolvido = ResolvidosDosChamados['itens'][number];

/**
 * Os resolvidos que a conta vê, de 50 em 50, de quem os resolveu ou de todos (change
 * lista-dos-chamados, design, decisão 2), debaixo da chave dos chamados: o `chamados.mudaram` relê
 * as páginas já carregadas, cada uma depois da anterior.
 */
export function useResolvidosDosChamados(conta: string | null) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: [...CHAVE_DOS_CHAMADOS, 'resolvidos', conta],
    ...paginar(
      (apos) =>
        api.GET('/chamados/resolvidos', {
          params: { query: { ...(conta && { conta }), ...(apos && { apos }) } },
        }),
      'carregar os chamados resolvidos',
    ),
  });
}

export type TipoDeChamado = components['schemas']['TipoDeChamado'];

/** A chave dos tipos de chamado, debaixo da dos ajustes, que o evento deles relê. */
export const CHAVE_DOS_TIPOS_DE_CHAMADO = [...CHAVE_DOS_AJUSTES_DOS_CHAMADOS, 'tipos'] as const;

/** Os tipos de chamado, na ordem, com o prazo, quem atende e as contagens, a quem configura. */
export function useTiposDeChamado() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_DOS_TIPOS_DE_CHAMADO,
    queryFn: () => consultar(() => api.GET('/chamados/tipos'), 'carregar os tipos de chamado'),
  });
}

/** O formulário de um tipo, com o "Pede o ativo" e os chamados abertos dele. */
export type FormularioDoTipoDeChamado = components['schemas']['FormularioDoTipoDeChamado'];

/** A chave do formulário de um tipo, que o construtor regrava com a resposta do salvar. */
export const chaveDoFormularioDoTipo = (id: string | null) =>
  [...CHAVE_DOS_TIPOS_DE_CHAMADO, id, 'formulario'] as const;

/**
 * O formulário de um tipo de chamado, a quem configura: a gaveta do Rascunho mostra os campos dele,
 * e o construtor os edita. Sem o id, nada é pedido.
 */
export function useFormularioDoTipo(id: string | null) {
  const api = useApi();
  return useQuery({
    queryKey: chaveDoFormularioDoTipo(id),
    queryFn: () =>
      consultar(
        () =>
          api.GET('/chamados/tipos/{id}/formulario', { params: { path: { id: id as string } } }),
        'carregar o formulário do tipo',
      ),
    enabled: id !== null,
  });
}

/** A chave das respostas prontas, debaixo da dos ajustes, que o evento deles relê. */
export const CHAVE_DAS_RESPOSTAS_PRONTAS = [
  ...CHAVE_DOS_AJUSTES_DOS_CHAMADOS,
  'respostas-prontas',
] as const;

/** As respostas prontas, na ordem, com os tipos pelo nome, a quem configura (tarefa 5.25). */
export function useRespostasProntas() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_DAS_RESPOSTAS_PRONTAS,
    queryFn: () =>
      consultar(() => api.GET('/chamados/respostas-prontas'), 'carregar as respostas prontas'),
  });
}

/** A chave do horário da TI, debaixo da dos ajustes, que o evento deles relê. */
export const CHAVE_DO_HORARIO_DA_TI = [...CHAVE_DOS_AJUSTES_DOS_CHAMADOS, 'horario-da-ti'] as const;

/** O horário da TI, ou o padrão na organização que não gravou o dela, a quem configura (5.26). */
export function useHorarioDaTi() {
  const api = useApi();
  return useQuery({
    queryKey: CHAVE_DO_HORARIO_DA_TI,
    queryFn: () => consultar(() => api.GET('/chamados/horario-da-ti'), 'carregar o horário da TI'),
  });
}

/** As contas que atendem os chamados, que o editor do tipo oferece em quem atende por padrão. */
export function useContasQueAtendem() {
  const api = useApi();
  return useQuery({
    queryKey: [...CHAVE_DOS_AJUSTES_DOS_CHAMADOS, 'contas-que-atendem'],
    queryFn: () =>
      consultar(() => api.GET('/chamados/tipos/contas'), 'carregar quem atende os chamados'),
  });
}
