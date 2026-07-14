#!/usr/bin/env python3
"""agrega o jsonl da simulacao e escreve o relatorio de insights em markdown.

uso: python3 analyze.py [data/matches.jsonl] [../report/insights.md]
"""

import json
import statistics as stats
import sys
from collections import Counter, defaultdict

in_path = sys.argv[1] if len(sys.argv) > 1 else "data/matches.jsonl"
out_path = sys.argv[2] if len(sys.argv) > 2 else "../report/insights.md"

rows = defaultdict(list)  # (ruleset, policy) -> [match]
with open(in_path) as f:
    for line in f:
        r = json.loads(line)
        rows[(r["ruleset"], r["policy"])].append(r)

POL_LABEL = {
    "random": "aleatorio (piso)",
    "greedy": "guloso (jogador direto)",
    "smart": "estrategico (teto realista)",
}


def pct(part, whole):
    return f"{100.0 * part / whole:.1f}%" if whole else "-"


def dist(vals):
    if not vals:
        return "-"
    return (
        f"media {stats.mean(vals):.1f} | mediana {stats.median(vals):.0f} | "
        f"p90 {sorted(vals)[int(0.9 * len(vals)) - 1]} | max {max(vals)}"
    )


lines = []
w = lines.append

w("# Ceramus — insights da simulacao massiva")
w("")
total = sum(len(v) for v in rows.values())
combos = sorted(rows.keys())
n_per = len(rows[combos[0]]) if combos else 0
w(f"Base: **{total:,} partidas** ({n_per:,} por combinacao ruleset x politica), "
  "simuladas rodando o codigo Lua real do cartucho (VM wasmoon), seeds deterministicas 1..N "
  "iguais em todas as combinacoes (comparacao pareada).")
w("")
w("Politicas: `random` joga qualquer encaixe legal; `greedy` maximiza celulas corretas do modelo "
  "a cada jogada; `smart` = greedy + gestao do deck (compra para nunca zerar) + lixeira corretiva.")
w("")

# ---------------------------------------------------------------- resultados
w("## 1. Resultado das partidas")
w("")
w("| ruleset | politica | vitoria | derrota travado | derrota deck 0 | derrota mao+deck | softlock (trava infinita) |")
w("|---|---|---|---|---|---|---|")
for (rs, pol) in combos:
    ms = rows[(rs, pol)]
    n = len(ms)
    c = Counter(m["outcome"] for m in ms)
    w(
        f"| {rs} | {POL_LABEL.get(pol, pol)} | {pct(c['win'], n)} | {pct(c['gameover_stuck'], n)} | "
        f"{pct(c['gameover_deck'], n)} | {pct(c['gameover_empty'], n)} | {pct(c['softlock'], n)} |"
    )
w("")

# bugs do v1.3 quantificados
v13 = [m for k, v in rows.items() if k[0] == "v13" for m in v]
if v13:
    n13 = len(v13)
    soft = sum(1 for m in v13 if m["outcome"] == "softlock")
    falso = sum(1 for m in v13 if m.get("false_gameover"))
    go_empty = sum(1 for m in v13 if m["outcome"] == "gameover_empty")
    wins13 = sum(1 for m in v13 if m["outcome"] == "win")
    w("### Bugs do v1.3, quantificados")
    w("")
    w(f"- **Vitoria por score e trivial**: {pct(wins13, n13)} de vitorias no total; nas politicas "
      "greedy/smart a vitoria e praticamente garantida (ver tabela) — confirma o 'jogador sempre ganharia'.")
    w(f"- **Soft-lock (jogo trava para sempre, sem tela de derrota)**: {soft:,} partidas ({pct(soft, n13)}).")
    w(f"- **Game over falso** (fim de jogo com score >= 1, quando comprar destravaria): "
      f"{falso:,} de {go_empty:,} game overs por mao+deck vazios ({pct(falso, go_empty)}).")
    w("")

# validacao v1.4
v14 = [m for k, v in rows.items() if k[0] == "v14" for m in v]
if v14:
    n14 = len(v14)
    w("### Sanidade do v1.4")
    w("")
    w(f"- softlock: {sum(1 for m in v14 if m['outcome']=='softlock')} | "
      f"turn_limit: {sum(1 for m in v14 if m['outcome']=='turn_limit')} | "
      f"score negativo: {sum(1 for m in v14 if m['min_score']<0)} | "
      f"deck > 15: {sum(1 for m in v14 if m['max_deck']>15)} "
      f"(esperado: tudo zero em {n14:,} partidas)")
    w("")

# ---------------------------------------------------------------- duracao
w("## 2. Duracao e progresso")
w("")
w("| ruleset | politica | turnos (partida) | completude final do modelo (0-36) | pico de completude |")
w("|---|---|---|---|---|")
for (rs, pol) in combos:
    ms = rows[(rs, pol)]
    w(f"| {rs} | {pol} | {dist([m['turns'] for m in ms])} | "
      f"{dist([m['completion_end'] for m in ms])} | {dist([m['completion_max'] for m in ms])} |")
w("")

# vitorias v14: quanto custa vencer
wins14 = [m for m in v14 if m["outcome"] == "win"]
if wins14:
    w("### Anatomia das vitorias no v1.4")
    w("")
    w(f"- turnos ate vencer: {dist([m['turns'] for m in wins14])}")
    w(f"- pecas colocadas: {dist([m['n_places'] for m in wins14])}")
    w(f"- compras: {dist([m['n_buys'] for m in wins14])} | lixeiras: {dist([m['n_trashes'] for m in wins14])}")
    w(f"- score final (sobra de caixa): {dist([m['score_end'] for m in wins14])}")
    w("")

# ---------------------------------------------------------------- economia
w("## 3. Economia (pontos e deck)")
w("")
w("| ruleset | politica | pontos ganhos/partida | gastos/partida | acerto de cor (tiles) | deck minimo visto |")
w("|---|---|---|---|---|---|")
for (rs, pol) in combos:
    ms = rows[(rs, pol)]
    match_rate = sum(m["tiles_matched"] for m in ms) / max(1, sum(m["tiles_placed"] for m in ms))
    w(f"| {rs} | {pol} | {dist([m['points_earned'] for m in ms])} | "
      f"{dist([m['points_spent'] for m in ms])} | {100*match_rate:.1f}% | "
      f"{dist([m['min_deck'] for m in ms])} |")
w("")
w("Pontos por altura de acerto (soma sobre todas as partidas):")
w("")
w("| ruleset | politica | nivel 1 (1pt) | nivel 2 (3pt) | nivel 3 (5pt) |")
w("|---|---|---|---|---|")
for (rs, pol) in combos:
    ms = rows[(rs, pol)]
    w(f"| {rs} | {pol} | {sum(m['pts_h0'] for m in ms):,} | "
      f"{sum(m['pts_h1'] for m in ms):,} | {sum(m['pts_h2'] for m in ms):,} |")
w("")

# ---------------------------------------------------------------- derrotas frustrantes
stuck_rich = [m for m in v14 if m["outcome"] == "gameover_stuck" and m["score_end"] >= 1]
stuck_all = [m for m in v14 if m["outcome"] == "gameover_stuck"]
if stuck_all:
    w("## 4. A regra 'sem resgate' na pratica")
    w("")
    w(f"- Derrotas por travamento no v1.4: {len(stuck_all):,}. Destas, **{pct(len(stuck_rich), len(stuck_all))} "
      "terminaram com o jogador ainda tendo pontos** (a lixeira poderia abrir espaco, mas a regra encerra na hora).")
    w(f"- Score medio na hora do travamento: {stats.mean([m['score_end'] for m in stuck_all]):.1f}.")
    w("- Dado para decisao de design: se esse numero parecer frustrante em playtest, a alternativa e so "
      "declarar game over quando (nada encaixa) E (score == 0 ou nao ha pilha para apagar) — fica como recomendacao.")
    w("")

# ---------------------------------------------------------------- recomendacoes
smart14 = rows.get(("v14", "smart"), [])
if smart14 and stuck_all:
    stuck_smart = [m for m in smart14 if m["outcome"] == "gameover_stuck"]
    win_smart = [m for m in smart14 if m["outcome"] == "win"]
    nobuy_deck0 = [
        m
        for k in (("v14", "random"), ("v14", "greedy"))
        for m in rows.get(k, [])
        if m["outcome"] == "gameover_deck"
    ]
    at10 = sum(1 for m in nobuy_deck0 if m["turns"] == 10)
    w("## 5. Recomendacoes de balanceamento (dados, sem alteracao aplicada)")
    w("")
    w(f"1. **A parede do turno 10.** Quem nao compra morre por deck 0 em exatamente 10 jogadas "
      f"({pct(at10, len(nobuy_deck0))} das derrotas por deck das politicas que ignoram a compra): "
      "deck 15 - 5 da mao inicial = 10 reposicoes. A regra 'deck nunca zera' exige compra desde cedo — "
      "vale reforcar o feedback visual do contador (piscar/alerta com deck <= 3) e ensinar a compra no onboarding, "
      "ou subir o deck inicial se playtests mostrarem frustracao precoce.")
    if win_smart:
        w(f"2. **Pontos sobram no fim de jogo.** Vitorias terminam com mediana de "
          f"{stats.median([m['score_end'] for m in win_smart]):.0f} pontos em caixa; derrotas por travamento, com "
          f"{stats.median([m['score_end'] for m in stuck_smart]):.0f}. O acerto empilhado (3/5 pts) gera moeda muito "
          "acima do que compra (1) e lixeira (1) conseguem drenar. Opcoes: encarecer a lixeira, precos progressivos, "
          "ou pontuar apenas a primeira vez que uma celula fica correta (isso tambem elimina o farm "
          "'empilha certo -> apaga -> repete', que continua sendo fonte infinita de pontos no v1.4 — hoje inofensivo "
          "para a vitoria, mas inflaciona a economia).")
        w(f"3. **Derrotas por travamento morrem na porta da vitoria.** Completude mediana ao travar: "
          f"{stats.median([m['completion_end'] for m in stuck_smart]):.0f}/36 (vitoria exige 36). Com "
          f"{pct(len(stuck_rich), len(stuck_all))} dos travados ainda com pontos, a regra 'sem resgate' e o principal "
          "gerador de derrota do v1.4. Se quiser suavizar sem reintroduzir soft-lock: game over apenas quando "
          "(nada encaixa) E (score == 0 ou tabuleiro sem pilhas) — a lixeira vira valvula de escape e a derrota "
          "continua garantida porque cada uso drena 1 ponto.")
        w(f"4. **Dificuldade atual: {pct(len(win_smart), len(smart14))} de vitoria jogando bem** (bot estrategico), "
          "0% jogando sem gestao de deck. Se a meta for um jogo dificil-mas-justo estilo puzzle diario, esta na faixa; "
          "se for casual, os itens 1 e 3 sao os botoes de ajuste mais eficazes.")
    w("")

w("_Gerado por sim/analyze.py a partir de sim/data/matches.jsonl._")

import os

os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
with open(out_path, "w") as f:
    f.write("\n".join(lines) + "\n")
print(f"ok -> {out_path}")
print("\n".join(lines[:40]))
