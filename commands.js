const cmd=n=>()=>{ed.focus();ed.execCommand(n);statusSoon()}
const clip=n=>()=>{ed.focus();document.execCommand(n)}
const groups={
 File:[
 ['New file',()=>create(),'Ctrl+N'],['Open files…',()=>choose(),'Ctrl+O'],['Open folder…',()=>choose(true),'Ctrl+Shift+O'],
 ['Reopen closed file',reopen,'Ctrl+Shift+T'],
 ['Quick open…',()=>folderSearch(true),'Ctrl+Alt+P'],
 ['Checkpoints…',checkpoints,'Ctrl+Alt+K'],
 ['Toggle session recovery',toggleRecovery],
 ['Recent files…',async()=>{
 const paths=await call('history')
 if(!paths.length)return toast('No recent files')
 palette([...paths.map(path=>[nameOf(path)+'    '+path,()=>open(path)]),['Clear history',()=>call('history',true)]],'Open recent file')
 }],
 ['Save',()=>save(),'Ctrl+S'],['Save as…',()=>save(current(),true),'Ctrl+Shift+S'],
 ['Save all',async()=>{for(const d of docs)if(d.dirty&&!await save(d))break},'Ctrl+Alt+S'],
 ['Reload from disk',async()=>{let d=current();if(!d.path)return;if(d.dirty&&await call('ask','Discard unsaved edits?',['Reload','Cancel']))return
 let x=await call('read',d.path);d.recovered=false;d.s.setValue(x.text);d.hash=x.hash;d.original=d.enc=x.enc;d.eol=d.s.doc.getNewLineCharacter();dirty(d);refresh()}],
 ['Print…',()=>{let pre=document.createElement('pre');pre.textContent=ed.getValue();document.body.append(pre);window.onafterprint=()=>pre.remove();return call('print')},'Ctrl+P'],
 ['Close tab',()=>closeDoc(),'Ctrl+W'],['Close all',async()=>{for(let d of [...docs]){await closeDoc(d);if(docs.includes(d))break}}]],
 Edit:[
 ['Undo',cmd('undo'),'Ctrl+Z'],['Redo',cmd('redo'),'Ctrl+Y'],['Cut',clip('cut')],['Copy',clip('copy')],['Paste',clip('paste')],
 ['Select all',cmd('selectall'),'Ctrl+A'],['Duplicate selection or line',cmd('duplicateSelection'),'Ctrl+D'],['Delete line',cmd('removeline'),'Ctrl+Shift+K'],
 ['Move line up',cmd('movelinesup'),'Alt+Up'],['Move line down',cmd('movelinesdown'),'Alt+Down'],
 ['Toggle comment',cmd('togglecomment'),'Ctrl+/'],['Uppercase',cmd('touppercase')],['Lowercase',cmd('tolowercase')],
 ['Sort lines',()=>transform(t=>t.split(/\r?\n/).sort().join('\n'))],
 ['Remove duplicate lines',()=>transform(t=>[...new Set(t.split(/\r?\n/))].join('\n'))],
 ['Trim trailing spaces',()=>transform(t=>t.replace(/[ \t]+$/gm,''))],
 ['Format JSON',()=>transform(t=>JSON.stringify(JSON.parse(t),null,prefs.tabSize))]],
 Search:[
 ['Find…',cmd('find'),'Ctrl+F'],['Replace…',cmd('replace'),'Ctrl+H'],['Find next',cmd('findnext'),'F3'],['Find previous',cmd('findprevious'),'Shift+F3'],
 ['Filter lines…',filterLines,'Ctrl+Shift+L'],
 ['Jump to tab…',switchTab,'Ctrl+Alt+J'],
 ['Find in folder…',()=>folderSearch(false),'Ctrl+Alt+F'],
 ['Search open files…',findTabs,'Ctrl+Shift+F'],['Go to line…',go,'Ctrl+G'],
 ['Toggle bookmark',mark,'Ctrl+F2'],['Next bookmark',jump,'F2'],['Clear bookmarks',()=>{ed.session.clearBreakpoints();checkpoint()}]],
 Refactor:[
 ['Rename identifier…',()=>refactor(true),'Shift+F2'],
 ['Replace with preview…',()=>refactor(false),'Ctrl+Shift+H'],
 ['Wrap in parentheses',()=>wrapSelection('(',')')],
 ['Wrap in braces',()=>wrapSelection('{','}')],
 ['Wrap in double quotes',()=>wrapSelection('"','"')],
 ['Wrap in single quotes',()=>wrapSelection("'","'")]],
 View:[
 ['Focus mode',focusMode,'F11'],
 ['Toggle sidebar',()=>{$('aside').hidden=!$('aside').hidden;resize()},'Ctrl+B'],['Split editor',toggleSplit,'Ctrl+\\'],
 ['Next tab',()=>activate(docs[(docs.indexOf(current())+1)%docs.length]),'Ctrl+Tab'],
 ['Word wrap',()=>setting('wrap'),'Alt+Z'],['Show whitespace',()=>setting('showInvisibles')],['Line numbers',()=>setting('showGutter')],
 ['Fold all',()=>ed.session.foldAll()],['Unfold all',()=>ed.session.unfold()],
 ['Zoom in',()=>setting('fontSize',Math.min(42,prefs.fontSize+1)),'Ctrl+='],['Zoom out',()=>setting('fontSize',Math.max(9,prefs.fontSize-1)),'Ctrl+-'],['Reset zoom',()=>setting('fontSize',15),'Ctrl+0']],
 Tools:[
 ['Command palette…',()=>palette(all),'Ctrl+Shift+P'],['Language…',language],['Indentation…',indent],['Encoding…',encoding],['Switch LF / CRLF',eol],
 ['Start / stop macro',()=>{ed.commands.toggleRecording(ed);statusSoon()},'Ctrl+Shift+R'],['Replay macro',()=>ed.commands.replay(ed),'Ctrl+Shift+E'],
 ['Java symbols…',outline,'Ctrl+Shift+M'],
 ['Compare files…',()=>compare(false),'Ctrl+Alt+D'],
 ['Compare with saved version',()=>compare(true),'Ctrl+Alt+V'],
 ['Document statistics',stats,'Ctrl+Alt+I'],
 ['Insert local timestamp',()=>ed.insert(new Date().toLocaleString())],
 ['Keyboard shortcuts',()=>palette(all.filter(x=>x[2]),'Filter shortcuts')]]
}
const all=Object.values(groups).flat(),menu=$('#menu')
function popup(items,x,y){
 menu.replaceChildren();menu.hidden=false
 for(let [label,fn,key] of items)btn(menu,label,()=>{menu.hidden=true;ed.focus();return fn()},null,key)
 menu.style.left=Math.max(0,Math.min(x,innerWidth-menu.offsetWidth))+'px'
 menu.style.top=Math.max(0,Math.min(y,innerHeight-menu.offsetHeight))+'px'
}
for(let [n,items] of Object.entries(groups)){
 let b=btn($('nav'),n,()=>popup(items,b.getBoundingClientRect().left,38))
}
document.addEventListener('mousedown',e=>{if(!menu.contains(e.target))menu.hidden=true})
$('#panes').oncontextmenu=e=>{e.preventDefault();popup([...groups.Refactor.slice(0,2),...groups.Edit.slice(0,9)],e.clientX,e.clientY)}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu.hidden=true
 if(document.querySelector('dialog[open]')||e.target.tagName==='INPUT')return
 if(e.key==='Escape'&&document.body.classList.contains('writing')){
  focusMode();return
 }
 let key=(e.ctrlKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+e.key.replace('Arrow','')
 let item=all.find(x=>x[2]?.toLowerCase()===key.toLowerCase())
 if(item){e.preventDefault();e.stopPropagation();menu.hidden=true;run(item[1])}
},true)
for(let [icon,n] of [['\ue710','New file'],['\ue8e5','Open files…'],['\ue74e','Save'],['\ue721','Find…'],['\ue8b7','Find in folder…'],['\ue7c3','Compare files…'],['\ue89f','Split editor']]){
 let [,fn,key]=all.find(x=>x[0]===n)
 btn($('#tools'),icon,fn).title=n+'   '+key
}
$('#tabs').onwheel=e=>$('#tabs').scrollLeft+=e.deltaY
btn($('#tree'),'Open folder',()=>choose(true),'\ue8b7')
create()
host.listen('start',async(paths,test,resume)=>{
 await startup(paths,test)
 if(test){
 try{
 const assert=(x,n)=>{if(!x)throw Error(n)}
 let d=current()
 if(resume){
  await startup([],false)
  assert(current().dirty&&current().s.getValue()==='Recovered text!','restart with draft')
  assert(docs[0].dirty&&docs[0].path.endsWith('Hello.java'),'restart with file')
  assert(current().s.getBreakpoints()[0],'restart bookmark')
 assert(current().points[0].text==='Recovered text','checkpoint across restart')
  await call('snapshot',null)
  await call('result','PASS restart')
  return
 }
 await call('testIO')
 ed.insert('abc\nxyz');assert(d.dirty,'dirty')
 ed.undo();await Promise.resolve();assert(!d.dirty,'undo')
 ed.redo();assert(ed.getValue().includes('xyz'),'redo')
 mark();assert(Object.keys(ed.session.getBreakpoints()).length,'bookmark')
 toggleSplit();assert(editors[1].session===d.s,'split')
 let second=create({text:'hello'});assert(current()===second,'tab')
 await closeDoc();assert(current()===d,'close')
 toggleSplit();setting('wrap');setting('wrap')
 groups.Tools[5][1]();groups.Tools[5][1]()
 cmd('find')()
 await new Promise(r=>setTimeout(r,700))
 assert($('.ace_search'),'search')
 ed.searchBox.hide()
 create({path:'sample.js',text:'// A small example\nconst hello = name => "Hello " + name;\nconsole.log(hello("Slate"));'})
 await new Promise(r=>setTimeout(r,500))
 await open(await call('sample'))
 await new Promise(r=>setTimeout(r,500))
 const java=current()
 const opts={whole:true,exact:true,code:true}
 const probe=create({path:'Probe.java',text:'int foo = 2; foo++; foobar++; // foo\nString msg = "foo";\n/* foo */ foo++;'})
 await new Promise(r=>setTimeout(r,200))
 const found=matches([probe],'foo',opts)
 assert(found.length===3,'Java boundaries and exclusions '+found.length)
 found[1].checked=false
 const original=probe.s.getValue()
 applyMatches(found,'amount')
 assert(probe.s.getLine(0).startsWith('int amount = 2; foo++; foobar'),'selective changes')
 ed.undo()
 assert(probe.s.getValue()===original,'single undo')
 assert(matches([probe],'foo',{...opts,selection:new Range(0,0,0,9)}).length===1,'selection')
 assert(matches([probe,java],'String',opts).length===4,'multiple tabs')
 await Promise.resolve()
 assert(!probe.dirty,"undo clean")
 await closeDoc(probe)
 activate(java)
 ed.gotoLine(7,14)
 refactor()
 assert(document.querySelectorAll('#review .results label').length===2,'review matches')
 document.querySelector('#review #cancel').click()
 assert(java.mode.name==='java'&&java.s.getMode().$id==='ace/mode/java','Java mode')
 assert(java.s.getTokens(2).some(t=>t.type!=='text'&&t.value==='class'),'Java tokens')
 assert(javaSymbols(java.s).length===3,'Java symbols '+JSON.stringify(javaSymbols(java.s)))
 assert(detect({name:'Untitled',s:java.s}).name==='java','Java paste')
 await call('capture')
 await new Promise(r=>setTimeout(r,300))
 await call('capture')
 focusMode()
 assert(document.body.classList.contains('writing'),'focus mode')
 focusMode()
 assert(fuzzyScore('Hello.java','hlj')<Infinity&&fuzzyScore('Hello.java','jhl')===Infinity,'fuzzy')
 switchTab()
 let finder=document.querySelector('dialog[open] input')
 finder.value='hlj:7';finder.oninput()
 document.querySelector('dialog[open] .chosen').click()
 assert(current()===java&&ed.getCursorPosition().row===6,'tab switch')
 assert(JSON.stringify(contextRows([1,3],2,5))==='[0,1,2,3,4]','merged context')
 const lines=lineMatches(java.s,'GREET',false,false,false)
 assert(lines.length===2&&lineMatches(java.s,'GREET',true,false,false).length===0,'line match')
 assert(lineMatches(java.s,'GREET',false,true,false).length===java.s.getLength()-2,'inverse')
 filterLines()
 let filter=document.querySelector('dialog[open] .needle')
 filter.value='greet';filter.dispatchEvent(new Event('input',{bubbles:true}))
 await new Promise(r=>setTimeout(r,200))
 document.querySelector('dialog[open] .pin').click()
 assert(lineMatches(java.s,'',false,false,true).length===2,'bookmark hits')
 const originalJava=java.s.getValue()
 replaceDocument(java,'edited')
 ed.undo()
 assert(java.s.getValue()===originalJava,'undo restore')
 await compare(false,{name:'Earlier',text:'earlier version'})
 assert(document.querySelector('dialog[open] .focus'),'checkpoint compare')
 document.querySelector('dialog[open]').close()
 const root=await call('fixture')
 const result=await call('search',{root,query:'greet',ext:'java',whole:true,exact:true})
 assert(result.rows.length===2,'folder search')
 const files=await call('search',{root,query:'Hello',ext:'java',names:true})
 assert(files.rows.length===1,'file search')
 const changes=await call('compare','abc\nx\nend','abc\ny\nend\nmore',false)
 assert(changes.length===2&&changes[0].a===1&&changes[1].b===3,'compare')
 assert(!(await call('compare','abc ','abc',true)).length,'ignore whitespace')
 ed.insert('edit')
 await compare(true)
 assert(document.querySelector('.diff .focus'),'compare dialog')
 document.querySelector('.feature').close()
 const unsaved=create()
 ed.insert('Recovered text')
 mark()
 assert(rememberText(unsaved,'Draft'),'manual checkpoint')
 const state=captureState()
 state.tabs=state.tabs.slice(-2)
 state.active=1
 await call('snapshot',state)
 const snapshot=await call('restore')
 docs=[];create()
 await loadState(snapshot)
 assert(current().dirty&&current().s.getValue()==='Recovered text','restore untitled')
 assert(current().s.getBreakpoints()[0],'recover bookmark')
 assert(docs[0].dirty&&docs[0].path.endsWith('Hello.java')&&docs[0].s.getValue().includes('edit'),'recover named')
 await call('snapshot',null)
 assert(!await call('restore'),'erase recovery')
 ready=true
 ed.navigateFileEnd()
 ed.insert('!')
 await new Promise(r=>setTimeout(r,2200))
 assert((await call('restore')).tabs.at(-1).text==='Recovered text!','periodic checkpoint')
 await call('result','PASS workspace')
 }catch(e){await call('result',String(e)+' '+e.stack)}
 }
})
