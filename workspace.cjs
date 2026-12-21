const { app, safeStorage } = require('electron')
const fs = require('fs'),
  p = require('path')
const { Worker } = require('worker_threads')
module.exports = function (known, folders, test) {
  const file = p.join(app.getPath('userData'), test ? 'smoke-session.bin' : 'session.bin')
  let active
  return {
    snapshot(state) {
      if (!state) {
        fs.rmSync(file, { force: true })
        return
      }
      if (!safeStorage.isEncryptionAvailable()) throw Error('Windows encryption unavailable')
      const data = safeStorage.encryptString(JSON.stringify(state))
      fs.mkdirSync(p.dirname(file), { recursive: true })
      fs.writeFileSync(file + '.tmp', data)
      fs.renameSync(file + '.tmp', file)
    },
    restore() {
      if (!fs.existsSync(file)) return
      const state = JSON.parse(safeStorage.decryptString(fs.readFileSync(file)))
      for (const tab of state.tabs) if (tab.path) known.add(tab.path)
      if (state.root) folders.add(state.root)
      return state
    },
    stopSearch() {
      active?.terminate()
    },
    search(options) {
      if (!folders.has(options.root)) throw Error('Choose a folder first')
      active?.terminate()
      return new Promise((resolve, reject) => {
        const worker = (active = new Worker(p.join(__dirname, 'scan.cjs'), { workerData: options }))
        worker.once('message', (result) => {
          result.rows.forEach((x) => known.add(x.path))
          resolve(result)
        })
        worker.once('error', reject)
        worker.once('exit', () => {
          if (active === worker) active = null
          resolve(null)
        })
      })
    },
    compare(a, b, ignore) {
      if (a.length + b.length > 4000000) throw Error('Comparison limit is 4 million characters')
      const lines = (t) => t.split(/\r\n?|\n/)
      const left = lines(a),
        right = lines(b)
      if (left.length + right.length > 60000) throw Error('Comparison limit is 60,000 lines')
      const parts = require('diff').diffArrays(left, right, {
        timeout: 1200,
        maxEditLength: 5000,
        comparator: (x, y) => (ignore ? x.trim() === y.trim() : x === y),
      })
      if (!parts) throw Error('Too many differences for an interactive comparison')
      let i = 0,
        j = 0
      const groups = []
      for (const part of parts) {
        if (!part.added && !part.removed) {
          i += part.count
          j += part.count
          continue
        }
        const last = groups.at(-1)
        const group = last && last.endA === i && last.endB === j ? last : { a: i, b: j }
        if (group !== last) groups.push(group)
        if (part.added) j += part.count
        else i += part.count
        group.endA = i
        group.endB = j
      }
      return groups
    },
  }
}
