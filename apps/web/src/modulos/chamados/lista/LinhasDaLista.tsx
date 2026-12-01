// As linhas da Lista dos chamados (spec modulo-chamados, "Lista dos chamados"; change
// lista-dos-chamados, design, decisão 4): a grade da lista dos prazos, sem a escala e a barra. Cada
// linha é o link do chamado, com o número em mono, o ícone do tipo, o título e quem pediu embaixo;
// nos abertos, quem atende, a situação no selo e o prazo em texto; nos resolvidos, quem resolveu,
// "Resolvido" ou "Fechado" e a data e a hora da resolução. A cabeça das colunas é só desenho: cada
// linha diz o que é cada coisa.
import { useDataHora } from '@grafite/ui';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { ChamadoResolvido } from '../consultas.ts';
import { IconeDoTipo, PrazoEmTexto, Selo } from '../Pecas.tsx';
import type { Quadrado } from '../quadro/quadro.ts';
import estilos from './ListaDosChamados.module.css';

/** Os abertos da aba, na ordem dos quadrados das colunas do quadro. */
export function TabelaDosAbertos({ linhas }: { linhas: readonly Quadrado[] }) {
  return (
    <div className={estilos.tabela}>
      <div className={estilos.cabeca} aria-hidden="true">
        <span>Nº</span>
        <span>Chamado</span>
        <span className={estilos.quem}>Atende</span>
        <span className={estilos.situacao}>Situação</span>
        <span className={estilos.fim}>Prazo</span>
      </div>
      <ul className={estilos.linhas}>
        {linhas.map((linha) => (
          <LinhaDoAberto key={linha.numero} linha={linha} />
        ))}
      </ul>
    </div>
  );
}

/** Os resolvidos da página, do mais novo ao mais velho. */
export function TabelaDosResolvidos({ itens }: { itens: readonly ChamadoResolvido[] }) {
  const dataHora = useDataHora();
  return (
    <div className={estilos.tabela}>
      <div className={estilos.cabeca} aria-hidden="true">
        <span>Nº</span>
        <span>Chamado</span>
        <span className={estilos.quem}>Resolveu</span>
        <span className={estilos.situacao}>Situação</span>
        <span className={estilos.fim}>Resolvido em</span>
      </div>
      <ul className={estilos.linhas}>
        {itens.map((chamado) => (
          <li key={chamado.numero}>
            <LinkDaLinha numero={chamado.numero}>
              <span className={estilos.chamado}>
                <IconeDoTipo icone={chamado.tipo.icone} nome={chamado.tipo.nome} />
                <span className={estilos.tituloEQuem}>
                  <b>{chamado.titulo}</b>
                  <span>{chamado.pessoa.nome}</span>
                </span>
              </span>
              <span className={estilos.quem}>{chamado.resolvidoPor.nome}</span>
              <span className={estilos.situacao}>
                <Selo selo={chamado.fechado ? 'fechado' : 'resolvido'} />
              </span>
              <span className={[estilos.fim, estilos.momento].join(' ')}>
                {dataHora.formatarDataEHora(new Date(chamado.resolvidoEm))}
              </span>
            </LinkDaLinha>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A linha inteira é o link do chamado, com o número em mono no começo. */
function LinkDaLinha({ numero, children }: { numero: number; children: ReactNode }) {
  return (
    <Link
      to="/chamados/$numero"
      params={{ numero: String(numero) }}
      className={estilos.linha}
      data-numero={numero}
    >
      <span className={estilos.numero}>#{numero}</span>
      {children}
    </Link>
  );
}

/** O aberto; sem o chamado, que a lista dos prazos ainda não trouxe, só o número. */
function LinhaDoAberto({ linha: { numero, chamado, situacao } }: { linha: Quadrado }) {
  return (
    <li>
      <LinkDaLinha numero={numero}>
        {chamado ? (
          <>
            <span className={estilos.chamado}>
              <IconeDoTipo icone={chamado.tipo.icone} nome={chamado.tipo.nome} />
              <span className={estilos.tituloEQuem}>
                <b>{chamado.titulo}</b>
                <span>{chamado.pessoa.nome}</span>
              </span>
            </span>
            <span className={estilos.quem}>{chamado.responsavel?.nome ?? 'Sem responsável'}</span>
            <span className={estilos.situacao}>
              <Selo selo={chamado.situacao} />
            </span>
            <span className={estilos.fim}>
              <PrazoEmTexto situacao={situacao} forma="inteira" />
            </span>
          </>
        ) : (
          <span className={estilos.semOChamado}>Carregando o chamado…</span>
        )}
      </LinkDaLinha>
    </li>
  );
}
