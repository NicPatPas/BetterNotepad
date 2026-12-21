const fs = require('node:fs')
const path = require('node:path')
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'slate-'))
const result = require('node:child_process').spawnSync(require('electron'), ['.', '--smoke', '--user-data-dir='+dir], {
  env: {...process.env, TEMP:dir, TMP:dir}, timeout:20000, stdio:'inherit'
})
if(result.status!==0) throw result.error || Error('App failed')
const report = fs.readFileSync(path.join(dir,'slate-test-status.txt'),'utf8')
console.log(report)
if(report!=='PASS') process.exitCode=1
