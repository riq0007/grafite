// A Lista dos chamados (spec modulo-chamados, "Lista dos chamados"; change lista-dos-chamados,
// design, decisões 1, 3 e 4): as abas "Todos", "Triagem" e uma por pessoa da TI, com a contagem do
// quadro, e os abertos da aba escolhida, numa lista só, na ordem das colunas. A aba fica no
// endereço. Um relógio só, como no quadro: o prazo de cada linha vira no mesmo minuto. A falha de
// uma releitura vai acima das abas, que ficam com a última leitura; sem as duas leituras, a falha
// fica no lugar delas.
import { Abas, Botao, CabecalhoDaPagina, EstadoVazio, Icone, useDataHora } from '@grafite/ui';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { CircleAlert, Info } from 'lucide-react';
import { type ReactNode, useMemo } from 'react';
import { useAgora } from '../../../casca/status/useAgora.ts';
import { NovoChamado } from '../abertura/NovoChamado.tsx';
import { BuscaNosChamados } from '../BuscaNosChamados.tsx';
import {
  type ChamadoNosPrazos,
  type PrazosDosChamados,
  usePrazosDosChamados,
  useQuadroDosChamados,
} from '../consultas.ts';
import { type ContarOPrazo, contadorDoPrazo } from '../prazo.ts';
import { listaPorNumero } from '../quadro/quadro.ts';
import { TabelaDosAbertos } from './LinhasDaLista.tsx';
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
  const mostrar: MostrarNaLista = 'abertos';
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

  // "Todos" fica fora do endereço, que é o da tela ao abrir.
  const escolher = (chave: string) =>
    void navegar({
      search: (atual) => ({ ...atual, aba: chave === ABA_DE_TODOS ? undefined : chave }),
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
            conteudo: (
              <AbertosDaAba
                aba={aba}
                lista={naTela.lista}
                horario={naTela.horario}
                contar={contar}
              />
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
