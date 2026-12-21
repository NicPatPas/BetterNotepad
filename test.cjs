const fs = require('node:fs')
const path = require('node:path')
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'slate-'))
const packaged = process.argv[2]
const exe = packaged || require('electron')
for(const phase of ['workspace','restart']){
 const args = [...(packaged ? [] : ['.']), '--smoke', '--user-data-dir='+dir]
 if(phase==='restart')args.push('--resume-test')
 const result = require('node:child_process').spawnSync(exe,args,{
  env: {...process.env,TEMP:dir,TMP:dir},timeout:30000,stdio:'inherit',windowsHide:true
 })
 if(result.status!==0) throw result.error || Error('App failed')
 const report=fs.readFileSync(path.join(dir,'slate-test-status.txt'),'utf8')
 console.log(report)
 if(report!=='PASS '+phase)throw Error('Failed '+phase)
}
