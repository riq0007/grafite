// A Lista dos chamados (spec modulo-chamados, "Lista dos chamados"; change lista-dos-chamados,
// design, decisões 1 a 4): as abas "Todos", "Triagem" e uma por pessoa da TI, e o "Abertos |
// Resolvidos", os dois no endereço. Nos abertos, as abas têm a contagem do quadro, e a lista segue a
// ordem das colunas, com um relógio só, como o quadro: o prazo de cada linha vira no mesmo minuto.
// Nos resolvidos, a Triagem sai, e a aba de uma pessoa traz os que ela resolveu, de 50 em 50. A
// falha de uma releitura vai acima das abas, que ficam com a última leitura; sem as duas leituras,
// a falha fica no lugar delas.
import {
  Abas,
  Botao,
  CabecalhoDaPagina,
  ControleSegmentado,
  EstadoVazio,
  Icone,
  Segmento,
  useDataHora,
} from '@grafite/ui';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { CircleAlert, Info } from 'lucide-react';
import { type ReactNode, useMemo } from 'react';
import { itensDasPaginas } from '../../../api/consultas.ts';
import { useAgora } from '../../../casca/status/useAgora.ts';
import { NovoChamado } from '../abertura/NovoChamado.tsx';
import { BuscaNosChamados } from '../BuscaNosChamados.tsx';
import {
  type ChamadoNosPrazos,
  type PrazosDosChamados,
  usePrazosDosChamados,
  useQuadroDosChamados,
  useResolvidosDosChamados,
} from '../consultas.ts';
import { type ContarOPrazo, contadorDoPrazo } from '../prazo.ts';
import { listaPorNumero } from '../quadro/quadro.ts';
import { TabelaDosAbertos, TabelaDosResolvidos } from './LinhasDaLista.tsx';
import estilos from './ListaDosChamados.module.css';
import {
  ABA_DE_TODOS,
  type AbaDaLista,
  abaEscolhida,
  abasDaLista,
  linhasDosAbertos,
  type MostrarNaLista,
  rotuloDaAba,
  textoDaListaVazia,
} from './lista.ts';

export const TITULO_DA_LISTA = 'Lista dos chamados';

export function ListaDosChamados() {
  const quadro = useQuadroDosChamados();
  const prazos = usePrazosDosChamados();
  const agora = useAgora();
  const { fuso } = useDataHora();
  const contar = useMemo(() => contadorDoPrazo(agora, fuso), [agora, fuso]);
  const busca = useSearch({ from: '/chamados/lista' });
  const navegar = useNavigate({ from: '/chamados/lista' });
  const mostrar: MostrarNaLista = busca.mostrar ?? 'abertos';
  const lista = useMemo(() => (prazos.data ? listaPorNumero(prazos.data) : null), [prazos.data]);

  const falha = quadro.isError ? quadro.error : prazos.isError ? prazos.error : null;
  const relendo = quadro.isFetching || prazos.isFetching;
  const tentarDeNovo = (
    <Botao
      carregando={relendo}
      rotuloCarregando="Tentando de novo"
      onPress={() => {
        if (quadro.isError) void quadro.refetch();
        if (prazos.isError) void prazos.refetch();
      }}
    >
      Tentar de novo
    </Botao>
  );
  // As abas só com os dois pedidos na mão: a contagem vem do quadro, e a linha, dos prazos.
  const naTela =
    quadro.data && prazos.data && lista
      ? { quadro: quadro.data, horario: prazos.data.horario, lista }
      : null;

  // "Todos" e os abertos ficam fora do endereço, que é o da tela ao abrir.
  const escolher = (chave: string) =>
    void navegar({
      search: (atual) => ({ ...atual, aba: chave === ABA_DE_TODOS ? undefined : chave }),
      replace: true,
    });
  const mostrarOs = (valor: string) =>
    void navegar({
      search: (atual) => ({
        ...atual,
        mostrar: valor === 'resolvidos' ? ('resolvidos' as const) : undefined,
      }),
      replace: true,
    });

  let conteudo: ReactNode;
  if (naTela) {
    const abas = abasDaLista(naTela.quadro, mostrar);
    const escolhida = abaEscolhida(abas, busca.aba);
    conteudo = (
      <>
        {falha && (
          <div role="alert" className={estilos.falhaAoReler}>
            <Icone icone={CircleAlert} tamanho={14} />
            <p>{`${falha.message} A lista mostra a última leitura.`}</p>
            {tentarDeNovo}
          </div>
        )}
        {naTela.quadro.contandoSoOsLocaisQueVe && (
          <p className={estilos.aviso}>
            <Icone icone={Info} tamanho={14} />
            Contando só os chamados dos locais que você vê.
          </p>
        )}
        <Abas
          rotulo="De quem são os chamados"
          className={estilos.abas}
          selecionada={escolhida.chave}
          aoMudar={escolher}
          abas={abas.map((aba) => ({
            id: aba.chave,
            rotulo: rotuloDaAba(aba, mostrar),
            conteudo:
              mostrar === 'abertos' ? (
                <AbertosDaAba
                  aba={aba}
                  lista={naTela.lista}
                  horario={naTela.horario}
                  contar={contar}
                />
              ) : (
                <ResolvidosDaAba aba={aba} />
              ),
          }))}
        />
      </>
    );
  } else if (falha) {
    conteudo = <EstadoVazio className={estilos.vazio} titulo={falha.message} acao={tentarDeNovo} />;
  } else {
    conteudo = (
      <p role="status" className={estilos.carregando}>
        Carregando os chamados…
      </p>
    );
  }

  return (
    <div className={estilos.tela} data-janela-inteira="rola-por-dentro">
      <CabecalhoDaPagina
        titulo={TITULO_DA_LISTA}
        apoio={
          <ControleSegmentado rotulo="Mostrar" ocultarRotulo value={mostrar} onChange={mostrarOs}>
            <Segmento value="abertos">Abertos</Segmento>
            <Segmento value="resolvidos">Resolvidos</Segmento>
          </ControleSegmentado>
        }
        acoes={
          <>
            <BuscaNosChamados />
            <NovoChamado />
          </>
        }
      />
      {conteudo}
    </div>
  );
}

/** Os abertos de uma aba; o painel só monta o da aba escolhida. */
function AbertosDaAba({
  aba,
  lista,
  horario,
  contar,
}: {
  aba: AbaDaLista;
  lista: ReadonlyMap<number, ChamadoNosPrazos>;
  horario: PrazosDosChamados['horario'];
  contar: ContarOPrazo;
}) {
  const linhas = linhasDosAbertos(aba, { lista, horario, contar });
  if (linhas.length === 0) {
    return <EstadoVazio className={estilos.vazio} titulo={textoDaListaVazia(aba, 'abertos')} />;
  }
  return <TabelaDosAbertos linhas={linhas} />;
}

/**
 * Os resolvidos de uma aba: os de todos, em "Todos", ou os que a pessoa resolveu, de 50 em 50, com o
 * "Mostrar mais" enquanto houver mais.
 */
function ResolvidosDaAba({ aba }: { aba: AbaDaLista }) {
  const resolvidos = useResolvidosDosChamados(aba.conta);
  const itens = itensDasPaginas(resolvidos.data);
  if (!resolvidos.data) {
    if (resolvidos.isError) {
      return (
        <EstadoVazio
          className={estilos.vazio}
          titulo={resolvidos.error.message}
          acao={
            <Botao
              carregando={resolvidos.isFetching}
              rotuloCarregando="Tentando de novo"
              onPress={() => void resolvidos.refetch()}
            >
              Tentar de novo
            </Botao>
          }
        />
      );
    }
    return (
      <p role="status" className={estilos.carregando}>
        Carregando os resolvidos…
      </p>
    );
  }
  if (itens.length === 0) {
    return <EstadoVazio className={estilos.vazio} titulo={textoDaListaVazia(aba, 'resolvidos')} />;
  }
  return (
    <>
      <TabelaDosResolvidos itens={itens} />
      {resolvidos.hasNextPage && (
        <div className={estilos.mais}>
          <Botao
            carregando={resolvidos.isFetchingNextPage}
            rotuloCarregando="Carregando mais"
            onPress={() => void resolvidos.fetchNextPage()}
          >
            Mostrar mais
          </Botao>
        </div>
      )}
    </>
  );
}
