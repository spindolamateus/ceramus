# Simulador headless do Ceramus

Roda o **código Lua real do cartucho** (sem reimplementação) numa VM Lua 5.4
(wasmoon/WebAssembly) com a API do PICO-8 substituída por stubs, e bots que
jogam milhares de partidas coletando dados.

## Requisitos

Node 18+ (testado no 24). Instalação: `npm install` dentro de `sim/`.

## Uso

```bash
node test.mjs                 # testes dirigidos das regras v1.4 + determinismo
node run.mjs --smoke          # 200 partidas por combinação (sanidade rápida)
node run.mjs --n 100000       # rodada completa (6 combinações = 600k partidas)
python3 validate.py           # asserts dos critérios de aceite sobre o jsonl
python3 analyze.py            # gera ../report/insights.md
```

Opções do `run.mjs`: `--n` partidas por combinação, `--rulesets v13,v14`,
`--policies random,greedy,smart`, `--workers N`, `--batch N`, `--out dir`.

Saída: `data/matches.jsonl` — uma linha JSON por partida (campos `ruleset`,
`policy`, `outcome`, economia, completude do modelo etc.; 1 a cada 500 seeds
carrega também o log jogada a jogada em `moves`).

## Como funciona

1. `preprocess.mjs` expande os operadores `+=`/`-=` do PICO-8 para Lua padrão
   (sem parentizar o lado direito, preservando comentários na linha).
2. `shim.lua` implementa `add/del/deli/all/flr/rnd/srand/min/max` e no-ops de
   desenho/som/entrada. O PRNG é próprio (Park-Miller): mesma seed → mesma
   partida em qualquer máquina.
3. O cartucho entra **inalterado** por cima do shim.
4. `driver.lua` (mesma VM, mesmos globais) enumera jogadas legais e aplica as
   ações chamando as funções do próprio jogo (`place_piece`,
   `buy_piece_deck`, e a lógica da lixeira replicada de `update_game`).
5. `run.mjs` paraleliza por `worker_threads` (1 VM por worker), cruzando a
   fronteira JS↔Lua uma vez por lote de partidas.

## Rulesets

- `v13` — snapshot original (`carts/v13.p8lua`, congelado do primeiro commit):
  vitória por score ≥ 50, game over só com mão+deck vazios.
- `v14` — o arquivo vivo `../ceramus v1.3.p8` com as regras corrigidas:
  vitória única por replicar 100% o modelo, game over por travamento ou deck
  em 0, teto de 15 no deck, mapeamento explícito `zone_to_tile`.

## Bots

- `random` — encaixe legal aleatório (piso de desempenho / detector de travas).
- `greedy` — maximiza o ganho de células corretas do modelo a cada jogada.
- `smart` — greedy + gestão do deck (compra para nunca zerar, respeitando o
  teto) + lixeira corretiva quando nenhuma jogada melhora o modelo.

## Nota sobre o cartucho

O `.p8` deste repositório contém apenas a seção de código Lua (sem
`__gfx__`/`__map__`/`__sfx__`). Para jogar, mescle o código no cartucho
completo dentro do PICO-8. Atenção à convenção visual: o sprite do tile `n`
e o sprite `16+n` (versão do modelo) precisam desenhar o mesmo tile — o
mapeamento lógico agora é explícito na tabela `zone_to_tile` do jogo.
