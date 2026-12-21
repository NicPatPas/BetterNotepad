const {app,BrowserWindow,dialog,ipcMain,Menu,nativeTheme}=require('electron')
const fs=require('fs'),p=require('path'),crypto=require('crypto')
const test=process.argv.includes('--smoke')
app.setName('Slate')
nativeTheme.themeSource='dark'
let win,closing=false
const historyPath=p.join(app.getPath('userData'),'recent.json')
let recent=[]
try{recent=JSON.parse(fs.readFileSync(historyPath,'utf8')).filter(x=>typeof x==='string')}catch{}
const known=new Set(recent), folders=new Set()
function remember(path){
 recent=[path,...recent.filter(x=>x!==path)].slice(0,20)
 try{fs.mkdirSync(p.dirname(historyPath),{recursive:true});fs.writeFileSync(historyPath,JSON.stringify(recent))}catch{}
}
const digest=b=>crypto.createHash('sha256').update(b).digest('hex')
function read(path){
 if(!known.has(path))throw Error('Open this file first')
 if(fs.statSync(path).size>32*1024*1024)throw Error('File exceeds 32 MiB')
 let b=fs.readFileSync(path),enc='UTF-8'
 if(b[0]===255&&b[1]===254)enc='UTF-16 LE'
 else if(b[0]===254&&b[1]===255)enc='UTF-16 BE'
 else if(b.subarray(0,3).toString('hex')==='efbbbf')enc='UTF-8 BOM'
 let text=new TextDecoder(enc.startsWith('UTF-16')?enc.replace(' ',''):'utf-8',{fatal:true}).decode(b)
 if(text.includes('\0'))throw Error('Binary data detected')
 if(!test)remember(path)
 return {path,text,enc,hash:digest(b)}
}
function encode(text,enc){
 if(enc.startsWith('UTF-16')){
 let b=Buffer.from('\ufeff'+text,'utf16le')
 return enc.endsWith('BE')?b.swap16():b
 }
 return Buffer.from((enc==='UTF-8 BOM'?'\ufeff':'')+text)
}
function ask(message,buttons){
 return dialog.showMessageBoxSync(win,{message,buttons,cancelId:buttons.length-1,type:'question',noLink:true})
}
const api={
 ...require('./workspace.cjs')(known,folders,test),
 ask, read,
 sample(){const path=p.join(__dirname,'Hello.java');known.add(path);return path},
 history(clear=false){
 if(clear){recent=[];fs.writeFileSync(historyPath,'[]')}
 return recent
 },
 testIO(){
 if(!test)return
 const path=p.join(app.getPath('temp'),crypto.randomUUID()+'.txt')
 known.add(path)
 try{
 for(const enc of ['UTF-8','UTF-8 BOM','UTF-16 LE','UTF-16 BE']){
 const text='Grüße 🐈\r\nline'
 fs.writeFileSync(path,encode(text,enc))
 const data=read(path)
 if(data.text!==text||data.enc!==enc)throw Error(enc)
 api.save({...data,text:text+'!'})
 if(read(path).text!==text+'!')throw Error('save')
 }
 }finally{if(fs.existsSync(path))fs.unlinkSync(path);known.delete(path)}
 },
 choose(folder){
 let paths=dialog.showOpenDialogSync(win,{properties:folder?['openDirectory']:['openFile','multiSelections']})||[]
 paths.forEach(x=>(folder?folders:known).add(x))
 return paths
 },
 list(dir){
 if(!folders.has(dir))return []
 return fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory()||x.isFile()).map(x=>{
 let path=p.join(dir,x.name),folder=x.isDirectory()
 ;(folder?folders:known).add(path)
 return {path,folder,name:x.name}
 }).sort((a,b)=>b.folder-a.folder||a.name.localeCompare(b.name))
 },
 save({path,text,enc,hash,name,others}){
 if(!path){
 path=dialog.showSaveDialogSync(win,{defaultPath:name})
 if(!path)return
 if(others.some(x=>x.toLowerCase()===path.toLowerCase()))throw Error('Already open in another tab')
 }else{
 if(!known.has(path))throw Error('Unknown file')
 if((!fs.existsSync(path)||digest(fs.readFileSync(path))!==hash)&&ask('The file changed on disk. Overwrite it?',['Overwrite','Cancel']))return
 }
 const b=encode(text,enc)
 const tmp=p.join(p.dirname(path),'.slate-'+crypto.randomUUID()+'.tmp')
 fs.writeFileSync(tmp,b,{flag:'wx'})
 try{fs.renameSync(tmp,path)}catch(e){fs.unlinkSync(tmp);throw e}
 known.add(path)
 if(!test)remember(path)
 return {path,hash:digest(b)}
 },
 print(){win.webContents.print({})},
 quit(){closing=true;win.close()},
 async capture(){if(test)fs.writeFileSync(p.join(app.getPath('temp'),'slate-preview.png'),(await win.webContents.capturePage()).resize({width:950}).toPNG())},
 result(status){if(test){fs.writeFileSync(p.join(app.getPath('temp'),'slate-test-status.txt'),status);app.exit()}}
}
ipcMain.handle('slate',(_,key,...args)=>{if(Object.hasOwn(api,key))return api[key](...args)})
if(!test&&!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 app.on('second-instance',(_,args,cwd)=>{
  if(win.isMinimized())win.restore()
  win.focus()
  const files=args.slice(app.isPackaged?1:2).filter(x=>!x.startsWith('-')).map(x=>p.resolve(cwd,x)).filter(x=>fs.statSync(x,{throwIfNoEntry:false})?.isFile())
  files.forEach(x=>known.add(x))
  win.webContents.send('additional',files)
 })
 Menu.setApplicationMenu(null)
 win=new BrowserWindow({width:1370,height:890,minWidth:750,minHeight:460,show:!test,backgroundColor:'#101219',titleBarStyle:'hidden',titleBarOverlay:{color:'#171a22',symbolColor:'#c9ccda',height:39},webPreferences:{preload:p.join(__dirname,'preload.js'),sandbox:true,backgroundThrottling:!test}})
 const wc=win.webContents
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-navigate',e=>e.preventDefault())
 win.on('close',e=>{if(!closing){e.preventDefault();wc.send('close')}})
 const paths=process.argv.slice(app.isPackaged?1:2).filter(x=>!x.startsWith('-')&&fs.statSync(x,{throwIfNoEntry:false})?.isFile()).map(x=>p.resolve(x))
 paths.forEach(x=>known.add(x))
 wc.once('did-finish-load',()=>wc.send('start',paths,test,test&&process.argv.includes('--resume-test')))
 win.loadFile('index.html')
})
