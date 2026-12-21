const cmd = (n) => () => {
  ed.focus()
  ed.execCommand(n)
  statusSoon()
}
const clip = (n) => () => {
  ed.focus()
  document.execCommand(n)
}
const groups = {
  File: [
    ['New file', () => create(), 'Ctrl+N'],
    ['Open files…', () => choose(), 'Ctrl+O'],
    ['Open folder…', () => choose(true), 'Ctrl+Shift+O'],
    ['Reopen closed file', reopen, 'Ctrl+Shift+T'],
    ['Quick open…', () => folderSearch(true), 'Ctrl+Alt+P'],
    ['Checkpoints…', checkpoints, 'Ctrl+Alt+K'],
    ['Toggle session recovery', toggleRecovery],
    [
      'Recent files…',
      async () => {
        const paths = await call('history')
        if (!paths.length) return toast('No recent files')
        palette(
          [
            ...paths.map((path) => [nameOf(path) + '    ' + path, () => open(path)]),
            ['Clear history', () => call('history', true)],
          ],
          'Open recent file',
        )
      },
    ],
    ['Save', () => save(), 'Ctrl+S'],
    ['Save as…', () => save(current(), true), 'Ctrl+Shift+S'],
    [
      'Save all',
      async () => {
        for (const d of docs) if (d.dirty && !(await save(d))) break
      },
      'Ctrl+Alt+S',
    ],
    [
      'Reload from disk',
      async () => {
        let d = current()
        if (!d.path) return
        if (d.dirty && (await call('ask', 'Discard unsaved edits?', ['Reload', 'Cancel']))) return
        let x = await call('read', d.path)
        d.recovered = false
        d.s.setValue(x.text)
        d.hash = x.hash
        d.original = d.enc = x.enc
        d.eol = d.s.doc.getNewLineCharacter()
        dirty(d)
        refresh()
      },
    ],
    [
      'Print…',
      () => {
        let pre = document.createElement('pre')
        pre.textContent = ed.getValue()
        document.body.append(pre)
        window.onafterprint = () => pre.remove()
        return call('print')
      },
      'Ctrl+P',
    ],
    ['Close tab', () => closeDoc(), 'Ctrl+W'],
    [
      'Close all',
      async () => {
        for (let d of [...docs]) {
          await closeDoc(d)
          if (docs.includes(d)) break
        }
      },
    ],
  ],
  Edit: [
    ['Undo', cmd('undo'), 'Ctrl+Z'],
    ['Redo', cmd('redo'), 'Ctrl+Y'],
    ['Cut', clip('cut')],
    ['Copy', clip('copy')],
    ['Paste', clip('paste')],
    ['Select all', cmd('selectall'), 'Ctrl+A'],
    ['Duplicate selection or line', cmd('duplicateSelection'), 'Ctrl+D'],
    ['Delete line', cmd('removeline'), 'Ctrl+Shift+K'],
    ['Move line up', cmd('movelinesup'), 'Alt+Up'],
    ['Move line down', cmd('movelinesdown'), 'Alt+Down'],
    ['Toggle comment', cmd('togglecomment'), 'Ctrl+/'],
    ['Uppercase', cmd('touppercase')],
    ['Lowercase', cmd('tolowercase')],
    ['Sort lines', () => transform((t) => t.split(/\r?\n/).sort().join('\n'))],
    ['Remove duplicate lines', () => transform((t) => [...new Set(t.split(/\r?\n/))].join('\n'))],
    ['Trim trailing spaces', () => transform((t) => t.replace(/[ \t]+$/gm, ''))],
    ['Format JSON', () => transform((t) => JSON.stringify(JSON.parse(t), null, prefs.tabSize))],
  ],
  Search: [
    ['Find…', cmd('find'), 'Ctrl+F'],
    ['Replace…', cmd('replace'), 'Ctrl+H'],
    ['Find next', cmd('findnext'), 'F3'],
    ['Find previous', cmd('findprevious'), 'Shift+F3'],
    ['Filter lines…', filterLines, 'Ctrl+Shift+L'],
    ['Jump to tab…', switchTab, 'Ctrl+Alt+J'],
    ['Find in folder…', () => folderSearch(false), 'Ctrl+Alt+F'],
    ['Search open files…', findTabs, 'Ctrl+Shift+F'],
    ['Go to line…', go, 'Ctrl+G'],
    ['Toggle bookmark', mark, 'Ctrl+F2'],
    ['Next bookmark', jump, 'F2'],
    [
      'Clear bookmarks',
      () => {
        ed.session.clearBreakpoints()
        checkpoint()
      },
    ],
  ],
  Refactor: [
    ['Rename identifier…', () => refactor(true), 'Shift+F2'],
    ['Replace with preview…', () => refactor(false), 'Ctrl+Shift+H'],
    ['Wrap in parentheses', () => wrapSelection('(', ')')],
    ['Wrap in braces', () => wrapSelection('{', '}')],
    ['Wrap in double quotes', () => wrapSelection('"', '"')],
    ['Wrap in single quotes', () => wrapSelection("'", "'")],
  ],
  View: [
    ['Focus mode', focusMode, 'F11'],
    [
      'Toggle sidebar',
      () => {
        $('aside').hidden = !$('aside').hidden
        resize()
      },
      'Ctrl+B',
    ],
    ['Split editor', toggleSplit, 'Ctrl+\\'],
    ['Next tab', () => activate(docs[(docs.indexOf(current()) + 1) % docs.length]), 'Ctrl+Tab'],
    ['Word wrap', () => setting('wrap'), 'Alt+Z'],
    ['Show whitespace', () => setting('showInvisibles')],
    ['Line numbers', () => setting('showGutter')],
    ['Fold all', () => ed.session.foldAll()],
    ['Unfold all', () => ed.session.unfold()],
    ['Zoom in', () => setting('fontSize', Math.min(42, prefs.fontSize + 1)), 'Ctrl+='],
    ['Zoom out', () => setting('fontSize', Math.max(9, prefs.fontSize - 1)), 'Ctrl+-'],
    ['Reset zoom', () => setting('fontSize', 15), 'Ctrl+0'],
  ],
  Tools: [
    ['Command palette…', () => palette(all), 'Ctrl+Shift+P'],
    ['Language…', language],
    ['Indentation…', indent],
    ['Encoding…', encoding],
    ['Switch LF / CRLF', eol],
    [
      'Start / stop macro',
      () => {
        ed.commands.toggleRecording(ed)
        statusSoon()
      },
      'Ctrl+Shift+R',
    ],
    ['Replay macro', () => ed.commands.replay(ed), 'Ctrl+Shift+E'],
    ['Java symbols…', outline, 'Ctrl+Shift+M'],
    ['Compare files…', () => compare(false), 'Ctrl+Alt+D'],
    ['Compare with saved version', () => compare(true), 'Ctrl+Alt+V'],
    ['Document statistics', stats, 'Ctrl+Alt+I'],
    ['Insert local timestamp', () => ed.insert(new Date().toLocaleString())],
    [
      'Keyboard shortcuts',
      () =>
        palette(
          all.filter((x) => x[2]),
          'Filter shortcuts',
        ),
    ],
  ],
}
const all = Object.values(groups).flat(),
  menu = $('#menu')
const shortcuts = new Map(
  all.filter(([, , key]) => key).map((item) => [item[2].toLowerCase(), item]),
)
function popup(items, x, y) {
  menu.replaceChildren()
  menu.hidden = false
  for (let [label, fn, key] of items)
    btn(
      menu,
      label,
      () => {
        menu.hidden = true
        ed.focus()
        return fn()
      },
      null,
      key,
    )
  menu.style.left = Math.max(0, Math.min(x, innerWidth - menu.offsetWidth)) + 'px'
  menu.style.top = Math.max(0, Math.min(y, innerHeight - menu.offsetHeight)) + 'px'
}
for (let [n, items] of Object.entries(groups)) {
  let b = btn($('nav'), n, () => popup(items, b.getBoundingClientRect().left, 38))
}
document.addEventListener('mousedown', (e) => {
  if (!menu.contains(e.target)) menu.hidden = true
})
$('#panes').oncontextmenu = (e) => {
  e.preventDefault()
  popup([...groups.Refactor.slice(0, 2), ...groups.Edit.slice(0, 9)], e.clientX, e.clientY)
}
window.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape') menu.hidden = true
    if (document.querySelector('dialog[open]') || e.target.tagName === 'INPUT') return
    if (e.key === 'Escape' && document.body.classList.contains('writing')) {
      focusMode()
      return
    }
    let key =
      (e.ctrlKey ? 'Ctrl+' : '') +
      (e.altKey ? 'Alt+' : '') +
      (e.shiftKey ? 'Shift+' : '') +
      e.key.replace('Arrow', '')
    const item = shortcuts.get(key.toLowerCase())
    if (item) {
      e.preventDefault()
      e.stopPropagation()
      menu.hidden = true
      run(item[1])
    }
  },
  true,
)
for (let [icon, n] of [
  ['\ue710', 'New file'],
  ['\ue8e5', 'Open files…'],
  ['\ue74e', 'Save'],
  ['\ue721', 'Find…'],
  ['\ue8b7', 'Find in folder…'],
  ['\ue7c3', 'Compare files…'],
  ['\ue89f', 'Split editor'],
]) {
  let [, fn, key] = all.find((x) => x[0] === n)
  btn($('#tools'), icon, fn).title = n + '   ' + key
}
$('#tabs').onwheel = (e) => ($('#tabs').scrollLeft += e.deltaY)
btn($('#tree'), 'Open folder', () => choose(true), '\ue8b7')
create()
host.listen('start', async (paths, test, resume) => {
  await startup(paths, test)
  if (!test) return
  const script = document.createElement('script')
  script.src = 'smoke.js'
  script.onload = () => runSmokeTests(resume)
  script.onerror = () => call('result', 'Failed to load integration tests')
  document.head.append(script)
})
