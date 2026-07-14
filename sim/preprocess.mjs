// converte o lua do pico-8 para lua padrao.
// o cartucho usa apenas dois operadores fora do lua 5.x: `+=` e `-=`.
// a expansao NAO parentiza o rhs de proposito: linhas como
//   `points += 1     -- nivel 1 = 1 pt`
// viram `points = points + 1     -- nivel 1 = 1 pt` e o comentario sobrevive.
// nenhum rhs do cartucho tem operador de precedencia menor que +/-.

const COMPOUND = /([a-zA-Z_][a-zA-Z0-9_]*(?:\.[a-zA-Z_][a-zA-Z0-9_]*|\[[^\]\n]+\])*)\s*([+\-])=(?!=)/g

export function p8ToLua(src) {
  return src
    .split('\n')
    .map((line) => line.replace(COMPOUND, (_m, lhs, op) => `${lhs} = ${lhs} ${op} `))
    .join('\n')
}

// uso direto: node preprocess.mjs entrada.p8lua saida.lua
if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFileSync, writeFileSync } = await import('node:fs')
  const [inPath, outPath] = process.argv.slice(2)
  writeFileSync(outPath, p8ToLua(readFileSync(inPath, 'utf8')))
  console.log(`ok: ${inPath} -> ${outPath}`)
}
