## ADDED Requirements

### Requirement: Resolvidos em páginas

A API SHALL listar, a quem tem `chamados.ver`, os chamados resolvidos que a conta vê, com os fechados, pela resolução, do mais novo ao mais velho, e o empate pelo número, do maior ao menor, 50 de cada vez, com o cursor da página seguinte enquanto houver mais. Com a conta de uma pessoa, SHALL listar só os que ela resolveu.

Cada chamado SHALL trazer o número, o título, o tipo, com o nome e o ícone, quem pediu, quem resolveu, ou nada, a data e a hora da resolução e se já fechou.

#### Scenario: Só os que a conta vê
- **WHEN** Bruno, que vê só os chamados de Campinas, pede os resolvidos
- **THEN** a resposta traz só os resolvidos de Campinas, sem os de Jundiaí e sem os sem local

#### Scenario: De quem resolveu
- **WHEN** Ana pede os resolvidos com a conta de Diego
- **THEN** a resposta traz só os que Diego resolveu, mesmo os que outra pessoa atendia antes

#### Scenario: Páginas
- **WHEN** a organização tem 120 resolvidos, e Ana pede a primeira página e depois a seguinte, pelo cursor
- **THEN** cada página traz 50, sem repetir nem pular nenhum, e a terceira traz os 20 restantes, sem cursor
