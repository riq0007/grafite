## Context

Os abertos que a conta vê já chegam à web por duas consultas, debaixo da chave dos chamados, que o evento `chamados.mudaram` relê: o quadro (`GET /chamados/quadro`: a triagem e as colunas, com os números dos abertos de cada uma) e os prazos (`GET /chamados/prazos`: cada aberto, com o tipo, o título, quem pediu, quem atende e o relógio). Os resolvidos chegam só pelos de hoje, no pé das colunas. Não há mockup desta tela (ver proposal.md).

## Goals / Non-Goals

**Goals:** a lista por pessoa e a de todos, com os abertos e os resolvidos, sem consulta nova para os abertos.

**Non-Goals:** a escolha da ordem, os filtros além da aba, a exportação e as ações em vários chamados.

## Decisions

1. **Os abertos saem do quadro e dos prazos, na web.** As abas são a triagem e as colunas do quadro, na mesma ordem e com as mesmas chaves (`chaveDaColuna`), e cada aba lista os números da coluna dela, com o chamado da lista dos prazos. A contagem da aba é a da coluna, a mesma do quadro. A ordem é a das colunas (`quadradosDaColuna`: o vencimento, com os ilegíveis no fim). *Alternativa:* uma rota nova com os abertos filtrados; repetiria o que as duas consultas já trazem e poderia contar diferente do quadro.
2. **Os resolvidos vêm de uma rota nova, em páginas.** `GET /chamados/resolvidos?conta=<id>&apos=<cursor>`: os resolvidos que a conta vê, pela resolução, do mais novo, com o empate pelo número maior, de 50 em 50, com o cursor da linha seguinte (`resolvidoEm` e número). Na aba de uma pessoa, os que ela resolveu (`resolvido_por`), como o "Resolveu hoje" do pé da coluna. A página tem os `itens` e o `proximo`, como as outras listas paginadas, e a web a lê com o `useInfiniteQuery` do `paginar`, debaixo da chave dos chamados; a releitura refaz as páginas em sequência, cada uma pelo cursor da anterior. *Alternativa:* a página por deslocamento; com chamados resolvidos entre duas páginas, repetiria ou pularia linhas.
3. **A escolha fica no endereço:** `/chamados/lista?aba=<chave>&mostrar=resolvidos`, com `aba` como `triagem` ou a chave da coluna. Sem a `aba`, ou com uma que não existe mais, a tela fica em "Todos". Nos resolvidos, a Triagem sai, e a aba dela cai em "Todos"; a aba de quem não atende mais mostra os resolvidos da conta dela, como a outra coluna da mesma conta.
4. **O visual, sem mockup (a lacuna do mockup, o Claude decide):**
   - o cabeçalho das telas dos chamados (`CabecalhoDaPagina`, com a busca e o "Abrir chamado");
   - as abas do `Abas` do `@grafite/ui`, com o rótulo "Ana Souza · 2"; nos resolvidos, só o nome, porque a contagem seria a dos abertos;
   - o "Abertos | Resolvidos" no `ControleSegmentado`, no apoio do cabeçalho, ao lado do título: a faixa das abas do `Abas` não recebe outro controle, e as abas de uma TI grande rolam de lado;
   - as linhas na grade da lista dos prazos, sem a escala e a barra: o número em mono, o ícone do tipo com o título e quem pediu embaixo, quem atende, a situação no selo e o prazo em texto; nos resolvidos, quem resolveu, o selo "Resolvido" ou "Fechado" e a data da resolução;
   - o "Mostrar mais" no fim dos resolvidos, com o `Botao`, e não a rolagem que carrega sozinha, porque a tela não tem a rolagem própria da conversa.
5. **O nome da coluna vira o `Link` da lista,** dentro do título da coluna, sem mudar o tamanho nem a cor: o sublinhado aparece com o mouse em cima e com o foco. O quadrado continua o alvo do arraste e da prévia, e o link não entra no arraste.

## Risks / Trade-offs

- [A lista dos prazos chega antes do quadro, ou o contrário] → a linha espera as duas, como as colunas; sem o chamado na lista dos prazos, a linha mostra só o número, como o quadrado.
- [Uma pessoa que resolveu chamados e saiu da TI não tem aba] → os resolvidos dela aparecem em "Todos".
