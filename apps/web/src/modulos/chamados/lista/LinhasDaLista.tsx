// As linhas da Lista dos chamados (spec modulo-chamados, "Lista dos chamados"; change
// lista-dos-chamados, design, decisão 4): a grade da lista dos prazos, sem a escala e a barra. Cada
// linha é o link do chamado, com o número em mono, o ícone do tipo, o título e quem pediu embaixo;
// nos abertos, quem atende, a situação no selo e o prazo em texto. A cabeça das colunas é só
// desenho: cada linha diz o que é cada coisa.
import { Link } from '@tanstack/react-router';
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

/** O aberto; sem o chamado, que a lista dos prazos ainda não trouxe, só o número. */
function LinhaDoAberto({ linha: { numero, chamado, situacao } }: { linha: Quadrado }) {
  return (
    <li>
      <Link
        to="/chamados/$numero"
        params={{ numero: String(numero) }}
        className={estilos.linha}
        data-numero={numero}
      >
        <span className={estilos.numero}>#{numero}</span>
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
      </Link>
    </li>
  );
}
