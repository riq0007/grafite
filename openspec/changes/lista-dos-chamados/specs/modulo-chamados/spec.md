## ADDED Requirements

### Requirement: Lista dos chamados

A Lista dos chamados SHALL ter, no alto:
- o título "Lista dos chamados", o campo "Buscar nos chamados" e o "Abrir chamado", como as outras telas dos chamados;
- "Contando só os chamados dos locais que você vê.", a quem não vê os chamados da organização inteira (spec chamados, requisito "Carga de cada pessoa");
- as abas "Todos", "Triagem" e uma por pessoa da TI, com o nome, na ordem das colunas de "Quem está com o quê", com a de quem não atende mais depois das outras e com "não atende mais" junto do nome;
- à direita das abas, o controle "Abertos | Resolvidos", em "Abertos" ao abrir.

**Nos abertos,** cada aba SHALL ter a contagem dos abertos dela, como "Todos · 14", "Triagem · 3" e "Ana Souza · 2", a mesma do quadro, e listar:
- em "Todos", os abertos que a conta vê;
- na "Triagem", os sem responsável;
- na de uma pessoa, os da coluna dela no quadro.

Cada aberto SHALL ser uma linha com o número, em mono, o ícone do tipo, o título, quem pediu, quem atende, ou "Sem responsável", a situação em texto e o prazo em texto, na ordem das colunas de "Quem está com o quê": o vencimento, com o empate pelo número, e os de prazo ilegível por último.

**Nos resolvidos,** a Triagem SHALL sair, e as abas SHALL ter só o nome, sem a contagem. A lista SHALL mostrar os chamados resolvidos que a conta vê (spec chamados, requisito "Resolvidos em páginas"): em "Todos", todos; na de uma pessoa, os que ela resolveu. Cada um SHALL ser uma linha com o número, o ícone do tipo, o título, quem pediu, quem resolveu, "Resolvido" ou "Fechado" e a data e a hora da resolução, do mais novo ao mais velho, 50 de cada vez, com "Mostrar mais" no fim enquanto houver mais.

O clique e o Enter na linha SHALL abrir o chamado. A aba e o "Abertos | Resolvidos" SHALL ficar no endereço: abrir o endereço SHALL abrir a lista na mesma escolha, e a aba de uma pessoa que não está mais nas colunas, ou a da Triagem nos resolvidos, SHALL cair em "Todos".

Sem chamados, a lista SHALL dizer:
- nos abertos: "Nenhum chamado aberto.", "Nenhum chamado na triagem." ou "Nenhum chamado aberto com Ana Souza.";
- nos resolvidos: "Nenhum chamado resolvido." ou "Ana Souza não resolveu nenhum chamado.".

#### Scenario: Aba de uma pessoa
- **WHEN** Ana escolhe a aba "Bruno Lima · 4"
- **THEN** a lista mostra só os 4 abertos com Bruno, do estourado ao que vence depois, e o endereço passa a ter a aba de Bruno

#### Scenario: Todos
- **WHEN** Ana abre a Lista dos chamados, com 14 abertos, 3 deles na triagem
- **THEN** a aba "Todos · 14" mostra os 14, os da triagem com "Sem responsável"

#### Scenario: Resolvidos de uma pessoa
- **WHEN** Ana escolhe "Resolvidos" na aba de Bruno
- **THEN** a lista mostra os chamados que Bruno resolveu, do mais novo ao mais velho, com "Fechado" nos que já fecharam, e a aba "Triagem" sai

#### Scenario: Endereço com a aba de quem saiu
- **WHEN** Ana abre o endereço da aba de Renato, que não atende mais e não tem mais chamados abertos
- **THEN** a lista abre em "Todos"

## MODIFIED Requirements

### Requirement: Chamados no dock

A casca SHALL ter o módulo Chamados, com o ícone da boia, primeiro na ordem de fábrica do dock, antes do Início (spec dock). Ele SHALL ser visível para quem tem `chamados.ver`, `chamados.atender` ou `chamados.configurar`, e só com o módulo ligado na organização. No celular, o módulo SHALL ficar na barra de abas, antes do Início.

O menu SHALL ter:
- "Início", "Quem está com o quê", "Prazos" e "Lista", para quem vê os chamados;
- "Tipos de chamado", "Respostas prontas" e "Horário da TI", para quem configura os chamados.

O item do dock SHALL levar ao Início dos chamados ou, para quem só configura, aos Tipos de chamado. A busca SHALL oferecer, no caminho "Chamados":
- "Abrir um chamado", a quem atende;
- as telas do menu, a quem as vê.

Sem a permissão, o endereço do módulo SHALL dizer "Você não tem acesso aos chamados.", com a quem pedir acesso.

#### Scenario: Conta que nunca arrumou o dock
- **WHEN** Ana, que atende os chamados e nunca arrumou o dock, entra
- **THEN** o dock dela começa por Chamados, seguido do Início

#### Scenario: Conta que já arrumou o dock
- **WHEN** Bruno arrumou o dock antes dos chamados
- **THEN** o Chamados aparece depois dos módulos que ele arrumou, antes dos Ajustes, e ele o sobe quando quiser

#### Scenario: Quem só configura
- **WHEN** uma conta com só `chamados.configurar` abre o Chamados
- **THEN** o módulo abre nos Tipos de chamado, e o menu mostra só "Tipos de chamado", "Respostas prontas" e "Horário da TI"

### Requirement: Quem está com o quê

A tela SHALL ter:
- **no alto, os abertos que a conta vê,** como "12 abertos";
- **a coluna "Sem responsável",** tracejada, com os chamados da triagem e "3 na triagem · mais antigo #1038, há 6 h", ou só "0 na triagem";
- **uma coluna por pessoa da TI** (spec chamados, requisito "Carga de cada pessoa"), com:
  - a sigla num círculo;
  - o nome em peso forte;
  - "2 abertos · mais antigo #1041, há 17 h", ou só "0 abertos";
  - a barra de carga em pedaços;
  - no pé, "Resolveu hoje: #1035" ou "Nada resolvido hoje";
- **a coluna de quem não atende mais os chamados** e ainda tem chamados abertos, depois das outras, com "não atende mais os chamados" junto do nome;
- **"Contando só os chamados dos locais que você vê.",** acima das colunas, a quem não vê os chamados da organização inteira.

O nome de cada pessoa no alto da coluna SHALL ser o link da Lista dos chamados na aba dela, nos abertos (requisito "Lista dos chamados"); o da coluna de quem não atende mais, na aba dessa coluna. Como o Início mostra as mesmas colunas, o nome SHALL ser o mesmo link nele.

A idade do mais antigo SHALL arredondar para o mais perto, e não para baixo, como "há 17 h" para 16 h 35 min: em minutos até 59 min, em horas até 23 h e em dias daí em diante, com "há menos de 1 min" abaixo de meio minuto.

Cada chamado SHALL ser um quadrado com:
- o ícone do tipo;
- o número, em mono;
- uma linha só de título, cortada em reticências;
- o prazo, em mono, com o ícone e a palavra.

Na coluna, os quadrados SHALL seguir o vencimento, e o empate, o número:
1. os estourados;
2. os que vencem antes;
3. os de relógio parado;
4. os de prazo ilegível, por último.

Parar o ponteiro do mouse num quadrado por 200 ms, ou levar a ele o foco do teclado, SHALL abrir a prévia, opaca, sobre a área vazia das colunas. A prévia SHALL ter:
- a situação do prazo, como "Estourado há 20 min";
- o título inteiro;
- quem pediu, o ativo e quem atende;
- a última mensagem, com quem a escreveu e a hora;
- "Assumir", a ação principal;
- "Passar para…", com a carga de cada pessoa, como "Ana · 2 abertos".

"Passar para…" SHALL listar as pessoas que atendem os locais do chamado, na ordem das colunas, fora quem está com o chamado: as das colunas que recebem o quadrado no arraste.

Esc SHALL fechar a prévia. Enter e o clique SHALL abrir o chamado.

O menu do botão direito e o do teclado SHALL ter "Abrir o chamado", "Assumir", "Passar para…" e "Devolver à triagem", conforme as ações que o chamado aceita (spec chamados, requisito "Ações do atendimento"): sem "Assumir" no chamado que já está com a conta e sem "Devolver à triagem" no da triagem e no aguardando.

Quem só vê os chamados SHALL ter a prévia e o menu sem "Assumir", "Passar para…" e "Devolver à triagem".

As ações da prévia e do menu SHALL mandar a versão do chamado que a tela mostra (spec chamados, requisito "Ações do atendimento"), e o retorno SHALL vir num aviso:
- assumir: "Você assumiu o #1033.", com "Desfazer";
- passar: "Você passou o #1033 a Bruno.";
- devolver: "Você devolveu o #1033 à triagem.";
- o "Desfazer": "O #1033 voltou a Renato." ou "O #1042 voltou à triagem.";
- a recusa: a frase dela, como "O chamado #1038 mudou. Confira antes de assumir.". Depois dela, a tela SHALL reler o quadro e os prazos.

#### Scenario: Idade do mais antigo
- **WHEN** o #1041, o aberto mais antigo de Ana, foi aberto há 16 h 35 min
- **THEN** a coluna de Ana diz "2 abertos · mais antigo #1041, há 17 h", e, 1 h depois, "há 18 h", sem recarregar

#### Scenario: Prévia do estourado
- **WHEN** Ana para o ponteiro no #1033, com Renato
- **THEN** a prévia mostra "Estourado há 20 min", o título inteiro, Sandra Vieira, o ativo, Renato, a última mensagem de Sandra às 09:12, "Assumir" e "Passar para…" com Ana 2, Bruno 2 e Diego 3 abertos

#### Scenario: Assumir pela prévia
- **WHEN** Ana para o ponteiro no #1038, da triagem, e usa "Assumir"
- **THEN** o #1038 vai para a coluna de Ana, e o aviso diz "Você assumiu o #1038." com "Desfazer"

#### Scenario: Menu do chamado aguardando
- **WHEN** Ana abre o menu do #1041, que está com ela e aguarda Fernanda
- **THEN** o menu tem "Abrir o chamado" e "Passar para…", sem "Assumir" e sem "Devolver à triagem"

#### Scenario: Nome da coluna
- **WHEN** Ana clica em "Diego Ramos", no alto da coluna dele
- **THEN** a Lista dos chamados abre na aba "Diego Ramos · 3", com os 3 abertos dele
