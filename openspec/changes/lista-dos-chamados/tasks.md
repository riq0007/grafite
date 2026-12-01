No modo rápido do `docs/agentes.md`: o teste antes do código só na ordem, no alcance e na aba que cai em "Todos"; a tela conferida no `pnpm dev`; o lint e o typecheck antes de cada commit; as suítes no CI do PR.

## 1. A API dos resolvidos

- [x] 1.1 A consulta e a rota `GET /chamados/resolvidos` (spec chamados, "Resolvidos em páginas"; design, decisão 2), com o teste de integração antes, em `apps/api/src/rotas/chamados-resolvidos.int.test.ts`, com o cenário do `apps/api/test/chamados.ts`: a ordem, o alcance, a conta de quem resolveu e as páginas pelo cursor; e o contrato regerado. Verificar: o teste de integração, o `pnpm contrato:verificar`, o lint e o typecheck.

## 2. A Lista na web

- [x] 2.1 A lógica da lista, em `apps/web/src/modulos/chamados/lista/lista.ts` (design, decisões 1 e 3): as abas do quadro, com a chave, o rótulo e a contagem; a aba do endereço, que cai em "Todos"; e as linhas dos abertos de cada aba, na ordem das colunas. O teste antes, em `lista.test.ts`, da ordem e da aba que cai em "Todos". Verificar: `pnpm --filter @grafite/web test -- lista`.
- [x] 2.2 A tela nos abertos (spec modulo-chamados, "Lista dos chamados" e "Chamados no dock"; design, decisão 4): a rota `/chamados/lista`, com a aba e o mostrar no endereço; o item "Lista" no menu, depois de "Prazos"; as abas; e as linhas, que abrem o chamado. Verificar: a tela no `pnpm dev`, em "Todos", na "Triagem" e na aba de uma pessoa; o lint e o typecheck.
- [x] 2.3 Os resolvidos na tela: o "Abertos | Resolvidos", no endereço; a consulta em páginas, as abas sem a contagem e sem a Triagem, as linhas com quem resolveu, o selo e a data, o "Mostrar mais" e as frases dos vazios. Verificar: a tela no `pnpm dev`, com mais de 50 resolvidos; o lint e o typecheck.
- [x] 2.4 O nome da coluna como o link da Lista, em "Quem está com o quê" e no Início (spec modulo-chamados, "Quem está com o quê"; design, decisão 5), sem mexer no arraste e na prévia. Verificar: no `pnpm dev`, o clique no nome e o arraste de um quadrado; o visual do CI, com as referências regravadas se a tela mudar.

## 3. A entrega

- [x] 3.1 O `docs/mapa.md` com a change, o `openspec validate --strict` e o PR da `dev` para a `main`, com o CI verde. Verificar: o CI do PR.
