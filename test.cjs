const fs = require('node:fs')
const path = require('node:path')
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'betternotepad-'))
const screenshots = process.argv.includes('--screenshots')
const packaged = process.argv.slice(2).find((arg) => !arg.startsWith('--'))
const exe = packaged || require('electron')
for (const phase of ['workspace', 'restart']) {
  const args = [...(packaged ? [] : ['.']), '--smoke', '--user-data-dir=' + dir]
  if (phase === 'restart') args.push('--resume-test')
  const result = require('node:child_process').spawnSync(exe, args, {
    env: { ...process.env, TEMP: dir, TMP: dir },
    timeout: 30000,
    stdio: 'inherit',
    windowsHide: true,
  })
  if (result.status !== 0) throw result.error || Error('App failed')
  const report = fs.readFileSync(path.join(dir, 'betternotepad-test-status.txt'), 'utf8')
  console.log(report)
  if (report !== 'PASS ' + phase) throw Error('Failed ' + phase)
}

if (screenshots) {
  fs.mkdirSync('docs', { recursive: true })
  for (const name of ['editor', 'rename'])
    fs.copyFileSync(path.join(dir, name + '.png'), path.join('docs', name + '.png'))
}
