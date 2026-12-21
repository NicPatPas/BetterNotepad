const { decode } = require('./text-codec.cjs')
const { parentPort, workerData } = require('worker_threads')
const { root, query, ext, exact, whole, names } = workerData
const fs = require('fs'),
  p = require('path')
const extensions = ext
  .toLowerCase()
  .split(/[,; ]+/)
  .map((x) => x.replace(/^\*?\.?/, ''))
  .filter(Boolean)
const skip = new Set(['.git', '.svn', '.hg', 'node_modules', '.venv', '__pycache__'])
const rows = [],
  dirs = [root]
let scanned = 0,
  skipped = 0,
  bytes = 0,
  limited = false
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const word = '[\\p{L}\\p{M}\\p{N}_$]'
const re = new RegExp(
  whole ? '(?<!' + word + ')' + escape(query) + '(?!' + word + ')' : escape(query),
  exact ? 'u' : 'iu',
)
outer: while (dirs.length) {
  const dir = dirs.pop()
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    skipped++
    continue
  }
  for (const entry of entries) {
    const path = p.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!skip.has(entry.name)) dirs.push(path)
      continue
    }
    if (
      !entry.isFile() ||
      (extensions.length && !extensions.some((x) => entry.name.toLowerCase().endsWith('.' + x)))
    )
      continue
    if (++scanned > 30000 || bytes > 512 * 1024 * 1024) {
      limited = true
      break
    }
    const label = p.relative(root, path)
    if (names) {
      if (re.test(label)) rows.push({ path, label })
    } else
      try {
        const size = fs.statSync(path).size
        if (size > 4 * 1024 * 1024) {
          skipped++
          continue
        }
        bytes += size
        const b = fs.readFileSync(path)
        const { text } = decode(b)
        let row = 0
        for (const line of text.split(/\r\n?|\n/)) {
          const match = re.exec(line)
          if (match)
            rows.push({
              path,
              label,
              row,
              col: match.index,
              preview: line.slice(Math.max(0, match.index - 45), match.index + 125),
            })
          if (rows.length >= 500) {
            limited = true
            break outer
          }
          row++
        }
      } catch {
        skipped++
      }
    if (rows.length >= 500) {
      limited = true
      break
    }
  }
}
parentPort.postMessage({ rows, scanned, skipped, limited })
