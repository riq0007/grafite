// Os chamados resolvidos em páginas (spec chamados, "Resolvidos em páginas"; change
// lista-dos-chamados, design, decisão 2): os resolvidos que a conta vê, com os fechados, do mais novo
// ao mais velho pela resolução, o empate pelo número maior, de uma conta ou de todas. A página
// seguinte começa depois da última linha, pelo cursor da resolução e do número, e não pelo
// deslocamento: um chamado resolvido entre duas páginas não repete nem pula nenhum.
import { chamados, contas, pessoas, type Transacao, tiposDeChamado } from '@grafite/db';
import { type Acesso, type ArvoreDeLocais, alcance, estaFechado } from '@grafite/domain';
import { and, desc, eq, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { ondeAContaVe } from './alcance.ts';
import { lerHorarioDaTi } from './horario.ts';

/** Quantos resolvidos cada página traz. */
export const RESOLVIDOS_POR_PAGINA = 50;

/** O cursor: o milissegundo da resolução e o número da última linha da página, como "1764514800000.1042". */
export const FORMATO_DO_CURSOR = /^\d{1,15}\.\d{1,10}$/;

export interface ChamadoResolvido {
  numero: number;
  titulo: string;
  tipo: { id: string; nome: string; icone: string };
  /** Quem pediu, pelo nome de agora. */
  pessoa: { id: string; nome: string };
  resolvidoPor: { conta: string; nome: string };
  resolvidoEm: string;
  /** O resolvido que fechou, pela tarefa ou pelo sétimo dia já passado. */
  fechado: boolean;
}

export interface ResolvidosDosChamados {
  chamados: ChamadoResolvido[];
  /** O cursor da página seguinte, ou nulo na última. */
  proximo: string | null;
}

const pessoaQueResolveu = alias(pessoas, 'pessoa_que_resolveu');

/**
 * A resolução no milissegundo: o cursor e a ordem usam a mesma conta, e duas resoluções no mesmo
 * milissegundo ficam na ordem do número.
 */
const resolucao = sql<Date>`date_trunc('milliseconds', ${chamados.resolvidoEm})`;

/** O cursor da linha: o milissegundo da resolução e o número. */
export const cursorDo = (resolvidoEm: Date, numero: number) => `${resolvidoEm.getTime()}.${numero}`;

/** A página dos resolvidos que a conta vê, de quem resolveu ou de todos, depois do cursor. */
export async function resolvidosDosChamados(
  tx: Transacao,
  {
    acesso,
    arvore,
    agora,
    conta,
    apos,
  }: {
    acesso: Acesso;
    arvore: ArvoreDeLocais;
    agora: Date;
    /** Só os que a conta resolveu. */
    conta?: string;
    /** O cursor da página anterior, no formato do `FORMATO_DO_CURSOR`. */
    apos?: string;
  },
): Promise<ResolvidosDosChamados> {
  const [milissegundo = '0', numero = '0'] = apos?.split('.') ?? [];
  const depoisDoCursor = apos
    ? sql`(${resolucao}, ${chamados.numero}) < (${new Date(Number(milissegundo)).toISOString()}::timestamptz, ${Number(numero)})`
    : undefined;
  const lidos = await tx
    .select({
      numero: chamados.numero,
      titulo: chamados.titulo,
      situacao: chamados.situacao,
      tipo: { id: tiposDeChamado.id, nome: tiposDeChamado.nome, icone: tiposDeChamado.icone },
      pessoa: { id: pessoas.id, nome: pessoas.nome },
      conta: contas.id,
      nomeDeQuemResolveu: pessoaQueResolveu.nome,
      resolvidoEm: chamados.resolvidoEm,
      fechadoEm: chamados.fechadoEm,
    })
    .from(chamados)
    .innerJoin(tiposDeChamado, eq(tiposDeChamado.id, chamados.tipoId))
    .innerJoin(pessoas, eq(pessoas.id, chamados.pessoaId))
    .innerJoin(contas, eq(contas.id, chamados.resolvidoPor))
    .innerJoin(pessoaQueResolveu, eq(pessoaQueResolveu.id, contas.pessoaId))
    .where(
      and(
        eq(chamados.situacao, 'resolvido'),
        ondeAContaVe(alcance(acesso, 'chamados.ver', arvore)),
        conta ? eq(chamados.resolvidoPor, conta) : undefined,
        depoisDoCursor,
      ),
    )
    .orderBy(desc(resolucao), desc(chamados.numero))
    .limit(RESOLVIDOS_POR_PAGINA + 1);
  const pagina = lidos.slice(0, RESOLVIDOS_POR_PAGINA);
  const ultima = pagina.at(-1);
  const { fuso } = await lerHorarioDaTi(tx);
  return {
    chamados: pagina.map((linha) => {
      const resolvidoEm = linha.resolvidoEm ?? agora;
      return {
        numero: linha.numero,
        titulo: linha.titulo,
        tipo: linha.tipo,
        pessoa: linha.pessoa,
        resolvidoPor: { conta: linha.conta, nome: linha.nomeDeQuemResolveu },
        resolvidoEm: resolvidoEm.toISOString(),
        fechado: estaFechado(
          { situacao: linha.situacao, resolvidoEm, fechadoEm: linha.fechadoEm },
          agora,
          fuso,
        ),
      };
    }),
    proximo:
      lidos.length > RESOLVIDOS_POR_PAGINA && ultima?.resolvidoEm
        ? cursorDo(ultima.resolvidoEm, ultima.numero)
        : null,
  };
}
