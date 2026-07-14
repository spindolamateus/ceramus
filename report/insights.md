# Ceramus — insights da simulacao massiva

Base: **600,000 partidas** (100,000 por combinacao ruleset x politica), simuladas rodando o codigo Lua real do cartucho (VM wasmoon), seeds deterministicas 1..N iguais em todas as combinacoes (comparacao pareada).

Politicas: `random` joga qualquer encaixe legal; `greedy` maximiza celulas corretas do modelo a cada jogada; `smart` = greedy + gestao do deck (compra para nunca zerar) + lixeira corretiva.

## 1. Resultado das partidas

| ruleset | politica | vitoria | derrota travado | derrota deck 0 | derrota mao+deck | softlock (trava infinita) |
|---|---|---|---|---|---|---|
| v13 | guloso (jogador direto) | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| v13 | aleatorio (piso) | 14.7% | 0.0% | 0.0% | 85.2% | 0.1% |
| v13 | estrategico (teto realista) | 100.0% | 0.0% | 0.0% | 0.0% | 0.0% |
| v14 | guloso (jogador direto) | 0.0% | 0.0% | 100.0% | 0.0% | 0.0% |
| v14 | aleatorio (piso) | 0.0% | 0.0% | 100.0% | 0.0% | 0.0% |
| v14 | estrategico (teto realista) | 33.6% | 66.4% | 0.0% | 0.0% | 0.0% |

### Bugs do v1.3, quantificados

- **Vitoria por score e trivial**: 71.6% de vitorias no total; nas politicas greedy/smart a vitoria e praticamente garantida (ver tabela) — confirma o 'jogador sempre ganharia'.
- **Soft-lock (jogo trava para sempre, sem tela de derrota)**: 86 partidas (0.0%).
- **Game over falso** (fim de jogo com score >= 1, quando comprar destravaria): 85,177 de 85,177 game overs por mao+deck vazios (100.0%).

### Sanidade do v1.4

- softlock: 0 | turn_limit: 0 | score negativo: 0 | deck > 15: 0 (esperado: tudo zero em 300,000 partidas)

## 2. Duracao e progresso

| ruleset | politica | turnos (partida) | completude final do modelo (0-36) | pico de completude |
|---|---|---|---|---|
| v13 | greedy | media 10.6 | mediana 11 | p90 11 | max 15 | media 26.6 | mediana 27 | p90 29 | max 33 | media 26.6 | mediana 27 | p90 29 | max 33 |
| v13 | random | media 14.9 | mediana 15 | p90 15 | max 79 | media 7.6 | mediana 8 | p90 11 | max 19 | media 8.5 | mediana 8 | p90 11 | max 19 |
| v13 | smart | media 14.8 | mediana 14 | p90 16 | max 61 | media 27.1 | mediana 27 | p90 29 | max 36 | media 27.1 | mediana 27 | p90 29 | max 36 |
| v14 | greedy | media 10.0 | mediana 10 | p90 10 | max 10 | media 26.0 | mediana 26 | p90 28 | max 32 | media 26.0 | mediana 26 | p90 28 | max 32 |
| v14 | random | media 10.0 | mediana 10 | p90 10 | max 10 | media 6.1 | mediana 6 | p90 9 | max 19 | media 6.7 | mediana 7 | p90 9 | max 19 |
| v14 | smart | media 63.4 | mediana 64 | p90 81 | max 152 | media 33.3 | mediana 33 | p90 36 | max 36 | media 34.9 | mediana 35 | p90 36 | max 36 |

### Anatomia das vitorias no v1.4

- turnos ate vencer: media 50.5 | mediana 49 | p90 66 | max 119
- pecas colocadas: media 20.8 | mediana 21 | p90 25 | max 35
- compras: media 13.8 | mediana 14 | p90 18 | max 28 | lixeiras: media 15.9 | mediana 15 | p90 24 | max 56
- score final (sobra de caixa): media 114.5 | mediana 114 | p90 144 | max 203

## 3. Economia (pontos e deck)

| ruleset | politica | pontos ganhos/partida | gastos/partida | acerto de cor (tiles) | deck minimo visto |
|---|---|---|---|---|---|
| v13 | greedy | media 49.1 | mediana 49 | p90 54 | max 64 | media 0.0 | mediana 0 | p90 0 | max 0 | 75.6% | media 0.0 | mediana 0 | p90 0 | max 2 |
| v13 | random | media 34.3 | mediana 34 | p90 46 | max 61 | media 0.0 | mediana 0 | p90 0 | max 57 | 25.0% | media 0.0 | mediana 0 | p90 0 | max 2 |
| v13 | smart | media 52.6 | mediana 51 | p90 59 | max 96 | media 3.8 | mediana 3 | p90 4 | max 41 | 75.4% | media 2.0 | mediana 2 | p90 2 | max 2 |
| v14 | greedy | media 44.1 | mediana 44 | p90 51 | max 68 | media 0.0 | mediana 0 | p90 0 | max 0 | 75.9% | media 0.0 | mediana 0 | p90 0 | max 0 |
| v14 | random | media 19.7 | mediana 19 | p90 29 | max 54 | media 0.0 | mediana 0 | p90 0 | max 0 | 25.0% | media 0.0 | mediana 0 | p90 0 | max 0 |
| v14 | smart | media 174.2 | mediana 183 | p90 209 | max 257 | media 38.7 | mediana 39 | p90 53 | max 111 | 69.4% | media 2.0 | mediana 2 | p90 2 | max 2 |

Pontos por altura de acerto (soma sobre todas as partidas):

| ruleset | politica | nivel 1 (1pt) | nivel 2 (3pt) | nivel 3 (5pt) |
|---|---|---|---|---|
| v13 | greedy | 2,437,161 | 2,018,412 | 452,910 |
| v13 | random | 756,134 | 1,477,041 | 1,193,205 |
| v13 | smart | 2,471,934 | 2,209,821 | 575,390 |
| v14 | greedy | 2,409,179 | 1,710,114 | 286,375 |
| v14 | random | 611,345 | 872,940 | 487,275 |
| v14 | smart | 3,008,786 | 7,069,440 | 7,343,480 |

## 4. A regra 'sem resgate' na pratica

- Derrotas por travamento no v1.4: 66,363. Destas, **100.0% terminaram com o jogador ainda tendo pontos** (a lixeira poderia abrir espaco, mas a regra encerra na hora).
- Score medio na hora do travamento: 153.7.
- Dado para decisao de design: se esse numero parecer frustrante em playtest, a alternativa e so declarar game over quando (nada encaixa) E (score == 0 ou nao ha pilha para apagar) — fica como recomendacao.

## 5. Recomendacoes de balanceamento (dados, sem alteracao aplicada)

1. **A parede do turno 10.** Quem nao compra morre por deck 0 em exatamente 10 jogadas (100.0% das derrotas por deck das politicas que ignoram a compra): deck 15 - 5 da mao inicial = 10 reposicoes. A regra 'deck nunca zera' exige compra desde cedo — vale reforcar o feedback visual do contador (piscar/alerta com deck <= 3) e ensinar a compra no onboarding, ou subir o deck inicial se playtests mostrarem frustracao precoce.
2. **Pontos sobram no fim de jogo.** Vitorias terminam com mediana de 114 pontos em caixa; derrotas por travamento, com 154. O acerto empilhado (3/5 pts) gera moeda muito acima do que compra (1) e lixeira (1) conseguem drenar. Opcoes: encarecer a lixeira, precos progressivos, ou pontuar apenas a primeira vez que uma celula fica correta (isso tambem elimina o farm 'empilha certo -> apaga -> repete', que continua sendo fonte infinita de pontos no v1.4 — hoje inofensivo para a vitoria, mas inflaciona a economia).
3. **Derrotas por travamento morrem na porta da vitoria.** Completude mediana ao travar: 32/36 (vitoria exige 36). Com 100.0% dos travados ainda com pontos, a regra 'sem resgate' e o principal gerador de derrota do v1.4. Se quiser suavizar sem reintroduzir soft-lock: game over apenas quando (nada encaixa) E (score == 0 ou tabuleiro sem pilhas) — a lixeira vira valvula de escape e a derrota continua garantida porque cada uso drena 1 ponto.
4. **Dificuldade atual: 33.6% de vitoria jogando bem** (bot estrategico), 0% jogando sem gestao de deck. Se a meta for um jogo dificil-mas-justo estilo puzzle diario, esta na faixa; se for casual, os itens 1 e 3 sao os botoes de ajuste mais eficazes.

_Gerado por sim/analyze.py a partir de sim/data/matches.jsonl._
