#!/usr/bin/env python3
"""valida os criterios de aceite sobre o jsonl da simulacao.

uso: python3 validate.py [data/matches.jsonl]
sai com codigo != 0 se qualquer criterio falhar.
"""

import json
import sys
from collections import Counter

path = sys.argv[1] if len(sys.argv) > 1 else "data/matches.jsonl"

fails = Counter()
checked = 0


def expect(cond, rule, row):
    global fails
    if not cond:
        fails[rule] += 1
        if fails[rule] <= 3:  # mostra so os primeiros exemplos
            print(f"FALHA [{rule}] seed={row['seed']} policy={row['policy']} ruleset={row['ruleset']}")


with open(path) as f:
    for line in f:
        r = json.loads(line)
        checked += 1

        # invariantes dos dois rulesets
        expect(r["min_score"] >= 0, "score nunca negativo", r)
        expect(r["outcome"] != "turn_limit", "nenhuma partida estoura o limite de turnos", r)

        if r["ruleset"] == "v14":
            expect(r["outcome"] != "softlock", "v14: zero softlocks", r)
            expect(r["min_deck"] >= 0, "v14: deck nunca negativo", r)
            expect(r["max_deck"] <= 15, "v14: deck nunca passa de 15", r)
            if r["outcome"] == "win":
                expect(r["completion_end"] == 36, "v14: vitoria = 36/36 celulas replicadas", r)
                expect(r["moves_to_win"] == r["turns"], "v14: moves_to_win consistente", r)
            else:
                expect(r["completion_end"] < 36, "v14: nao-vitoria nunca tem replica completa", r)
            if r["outcome"] == "gameover_stuck":
                expect(not r["fits_end"], "v14: game over travado sse nada encaixa", r)
                expect(r["deck_end"] > 0, "v14: game over travado nao e por deck", r)
            if r["outcome"] == "gameover_deck":
                expect(r["deck_end"] == 0, "v14: game over de deck sse deck==0", r)
            # jogo nunca termina com acao legal sobrando sem win
            if r["outcome"] not in ("win",):
                expect(
                    (not r["fits_end"]) or r["deck_end"] == 0,
                    "v14: derrota sempre tem causa real (travou ou deck 0)",
                    r,
                )

print(f"\n{checked} partidas verificadas")
if fails:
    print("CRITERIOS VIOLADOS:")
    for rule, n in fails.most_common():
        print(f"  {n:>8}x {rule}")
    sys.exit(1)
print("todos os criterios de aceite passaram")
