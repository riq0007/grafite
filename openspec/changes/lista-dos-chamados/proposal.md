## Why

A TI vê os chamados em colunas por pessoa ("Quem está com o quê") e pelo vencimento ("Prazos"), mas não tem uma lista para olhar só os chamados de uma pessoa, nem a lista de todos, com os já resolvidos. O usuário pediu, em 30/11/2026: "Se eu clicar na aba de alguém, vai mostrar só os chamados daquela pessoa, e, se eu quiser ver de todo mundo em lista, também posso ver". Ele escolheu uma tela nova, "Lista", com uma aba por pessoa da TI, e o nome no alto da coluna do quadro levando à aba da pessoa.

A change continua o subprojeto **S7 · Chamados** da spec mestre, depois da `chamados-da-ti` e da `chat-com-chamados`. Não há mockup desta tela: as decisões do visual ficam no design, com as peças das telas dos chamados que já existem.

Fica fora: a escolha da ordem, os filtros por tipo, por quem pediu e por local, a exportação e as ações em vários chamados de uma vez.

## What Changes

- **A Lista dos chamados**, uma tela nova do módulo Chamados, no menu depois de "Prazos", para quem vê os chamados:
  - as abas "Todos", "Triagem" e uma por pessoa da TI, na ordem das colunas de "Quem está com o quê", cada uma com a contagem dos abertos dela;
  - o controle "Abertos | Resolvidos";
  - nos abertos, uma linha por chamado, com o número, o tipo, o título, quem pediu, quem atende, a situação e o prazo, na ordem do vencimento;
  - nos resolvidos, os chamados resolvidos, na aba da pessoa os que ela resolveu, do mais novo ao mais velho, de 50 em 50;
  - a aba e o "Abertos | Resolvidos" ficam no endereço, e a linha abre o chamado.
- **O nome da pessoa no alto da coluna,** em "Quem está com o quê" e no Início dos chamados, passa a ser o link da Lista na aba dela.
- **A API dos resolvidos:** `GET /chamados/resolvidos`, com os resolvidos que a conta vê, de uma conta ou de todas, em páginas.

## Capabilities

### New Capabilities

Nenhuma.

### Modified Capabilities

- `modulo-chamados`: a Lista dos chamados (requisito novo), o item "Lista" no menu ("Chamados no dock") e o nome da coluna como link ("Quem está com o quê").
- `chamados`: os chamados resolvidos em páginas, de uma conta ou de todas (requisito novo).

## Impact

- **API:** a consulta e a rota `GET /chamados/resolvidos`, com a permissão `chamados.ver` e o alcance dos locais que a conta vê; o OpenAPI e o `@grafite/api-client` regerados.
- **Web:** a rota `/chamados/lista`, a tela e a lógica dela em `apps/web/src/modulos/chamados/lista/`, o item do menu no `modulo.ts` e o link no cabeçalho da coluna do `Quadro.tsx`, que o Início também usa.
- **Visual:** as referências do quadro e do Início regravadas, pelo nome que vira link.
- Sem migration e sem permissão nova.
