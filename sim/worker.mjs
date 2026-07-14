// worker.mjs : hospeda uma VM lua (wasmoon) e roda lotes de partidas.
// recebe: { sources: {v13, v14}, assignments: [{ruleset, policy, seedStart, count, shardPath}], batchSize, recycleEvery }
// a fronteira js<->lua e' cruzada uma vez por lote (run_batch devolve jsonl pronto).

import { parentPort, workerData } from 'node:worker_threads'
import { createWriteStream } from 'node:fs'
import { LuaFactory } from 'wasmoon'

const { sources, assignments, batchSize, recycleEvery } = workerData
const factory = new LuaFactory()

async function makeVM(src) {
  const lua = await factory.createEngine()
  await lua.doString(src)
  await lua.doString('_init()') // define shapes e prepara estado base
  return lua
}

for (const a of assignments) {
  const stream = createWriteStream(a.shardPath)
  let lua = await makeVM(sources[a.ruleset])
  let done = 0
  let sinceRecycle = 0

  while (done < a.count) {
    const n = Math.min(batchSize, a.count - done)
    const runBatch = lua.global.get('run_batch')
    const chunk = runBatch(a.seedStart + done, n, a.policy, a.ruleset)
    stream.write(chunk + '\n')
    done += n
    sinceRecycle += n

    await lua.doString('collectgarbage("collect")')
    if (sinceRecycle >= recycleEvery && done < a.count) {
      lua.global.close()
      lua = await makeVM(sources[a.ruleset])
      sinceRecycle = 0
    }
    parentPort.postMessage({ type: 'progress', n, ruleset: a.ruleset, policy: a.policy })
  }

  lua.global.close()
  await new Promise((resolve) => stream.end(resolve))
}

parentPort.postMessage({ type: 'done' })
