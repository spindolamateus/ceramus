// run.mjs : orquestra a simulacao massiva de partidas do ceramus.
//
// uso:
//   node run.mjs --smoke                       # 200 partidas/combinacao, rapido
//   node run.mjs --n 100000                    # rodada completa
//   node run.mjs --n 5000 --rulesets v14 --policies smart
//
// saida: data/matches.jsonl (uma linha por partida, campos ruleset/policy)

import { readFileSync, writeFileSync, mkdirSync, readdirSync, appendFileSync, rmSync, existsSync } from 'node:fs'
import { Worker } from 'node:worker_threads'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import os from 'node:os'
import { p8ToLua } from './preprocess.mjs'

const SIM_DIR = dirname(fileURLToPath(import.meta.url))

function arg(name, def) {
  const i = process.argv.indexOf(`--${name}`)
  if (i === -1) return def
  const v = process.argv[i + 1]
  return v && !v.startsWith('--') ? v : true
}

const smoke = process.argv.includes('--smoke')
const N = parseInt(arg('n', smoke ? 200 : 100000), 10)
const rulesets = String(arg('rulesets', 'v13,v14')).split(',')
const policies = String(arg('policies', 'random,greedy,smart')).split(',')
const batchSize = parseInt(arg('batch', 250), 10)
const recycleEvery = parseInt(arg('recycle', 1000), 10)
const nWorkers = parseInt(arg('workers', Math.max(1, Math.min(smoke ? 2 : 16, os.cpus().length - 2))), 10)
const outDir = String(arg('out', join(SIM_DIR, 'data')))

// fontes: shim + cartucho preprocessado + driver, num unico chunk por ruleset.
// v13 = snapshot do git (carts/v13.p8lua); v14 = arquivo vivo do jogo.
const shim = readFileSync(join(SIM_DIR, 'shim.lua'), 'utf8')
const driver = readFileSync(join(SIM_DIR, 'driver.lua'), 'utf8')
const cartPaths = {
  v13: join(SIM_DIR, 'carts', 'v13.p8lua'),
  v14: join(SIM_DIR, '..', 'ceramus v1.3.p8'),
}
const sources = {}
for (const r of rulesets) {
  const cart = p8ToLua(readFileSync(cartPaths[r], 'utf8'))
  sources[r] = `${shim}\n${cart}\n${driver}`
}

// divide cada combinacao (ruleset x policy) em fatias contiguas de seeds,
// distribuidas entre os workers. mesmas seeds em toda combinacao -> comparacao pareada.
const perWorker = Array.from({ length: nWorkers }, () => [])
const shardDir = join(outDir, 'shards')
mkdirSync(shardDir, { recursive: true })

let combo = 0
for (const ruleset of rulesets) {
  for (const policy of policies) {
    const base = Math.floor(N / nWorkers)
    let seed = 1
    for (let w = 0; w < nWorkers; w++) {
      const count = base + (w < N % nWorkers ? 1 : 0)
      if (count === 0) continue
      perWorker[w].push({
        ruleset,
        policy,
        seedStart: seed,
        count,
        shardPath: join(shardDir, `${ruleset}_${policy}_w${w}.jsonl`),
      })
      seed += count
    }
    combo++
  }
}

const total = N * combo
let doneCount = 0
const t0 = Date.now()

console.log(`ceramus sim: ${N} partidas x ${combo} combinacoes = ${total} | ${nWorkers} workers | lote ${batchSize}`)

await Promise.all(
  perWorker.map((assignments, w) => {
    if (assignments.length === 0) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const worker = new Worker(join(SIM_DIR, 'worker.mjs'), {
        workerData: { sources, assignments, batchSize, recycleEvery },
      })
      worker.on('message', (msg) => {
        if (msg.type === 'progress') {
          doneCount += msg.n
          const pct = ((doneCount / total) * 100).toFixed(1)
          const rate = doneCount / ((Date.now() - t0) / 1000)
          process.stdout.write(`\r${doneCount}/${total} (${pct}%) ~${rate.toFixed(0)} partidas/s   `)
        } else if (msg.type === 'done') {
          resolve()
        }
      })
      worker.on('error', reject)
      worker.on('exit', (code) => {
        if (code !== 0) reject(new Error(`worker ${w} saiu com codigo ${code}`))
      })
    })
  }),
)

// junta os shards num arquivo unico
const outPath = join(outDir, 'matches.jsonl')
if (existsSync(outPath)) rmSync(outPath)
writeFileSync(outPath, '')
for (const f of readdirSync(shardDir).sort()) {
  appendFileSync(outPath, readFileSync(join(shardDir, f)))
}
rmSync(shardDir, { recursive: true })

const secs = ((Date.now() - t0) / 1000).toFixed(1)
console.log(`\nok: ${total} partidas em ${secs}s -> ${outPath}`)
