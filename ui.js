const $ = (q) => document.querySelector(q),
  call = host.call
const nameOf = (p) => p.split(/[\\/]/).pop()
const modes = ace.require('ace/ext/modelist')
ace.config.set('basePath', 'ace')
ace.config.setDefaultValue('session', 'useWorker', false)
let docs = [],
  seq = 0,
  split = false,
  busy = false,
  timer,
  frame
const prefs = JSON.parse(
  localStorage.settings ||
    '{"fontSize":15,"wrap":false,"showInvisibles":false,"tabSize":4,"useSoftTabs":true,"showGutter":true}',
)
const editors = ['left', 'right'].map((id) => {
  const e = ace.edit(id)
  e.setTheme('ace/theme-tomorrow_night')
  e.setOptions({
    ...prefs,
    fontFamily: 'Cascadia Mono, Consolas, monospace',
    showPrintMargin: false,
    enableBasicAutocompletion: true,
    enableSnippets: true,
    scrollPastEnd: 0.5,
  })
  e.renderer.setPadding(16)
  e.renderer.setScrollMargin(14, 14)
  e.on('focus', () => {
    ed = e
    refresh()
  })
  e.on('changeSelection', statusSoon)
  return e
})
let ed = editors[0]
const current = () => docs.find((d) => d.s === ed.session)
function toast(msg) {
  clearTimeout(timer)
  $('#toast').textContent = msg
  $('#toast').hidden = false
  timer = setTimeout(() => ($('#toast').hidden = true), 4600)
}
async function run(fn) {
  try {
    await fn()
  } catch (err) {
    toast(err.message)
  }
}
function btn(parent, label, fn, icon, key) {
  const b = document.createElement('button')
  if (icon) {
    const i = document.createElement('i')
    i.textContent = icon
    b.append(i)
  }
  b.append(label)
  if (key) {
    let k = document.createElement('kbd')
    k.textContent = key
    b.append(k)
  }
  b.onclick = () => run(fn)
  parent.append(b)
  return b
}
function mode(d, m) {
  d.mode = m
  d.s.setMode(m.mode)
  for (const e of editors)
    if (e.session === d.s) e.setOption('enableLiveAutocompletion', m.name === 'java')
}
function attach(e, d) {
  e.setSession(d.s)
  e.setOption('enableLiveAutocompletion', d.mode.name === 'java')
  e.setOptions(prefs)
}
function activate(d) {
  attach(ed, d)
  ed.focus()
  refresh()
  $('#tabs .active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
function create({ path = '', text = '', enc = 'UTF-8', hash } = {}) {
  const s = ace.createEditSession(text)
  s.setUseWorker(false)
  const d = {
    s,
    path,
    name: path ? nameOf(path) : 'Untitled ' + ++seq,
    enc,
    original: enc,
    hasSaved: !!path,
    hash,
    dirty: false,
  }
  docs.push(d)
  mode(d, detect(d))
  d.eol = s.getDocument().getNewLineCharacter()
  s.on('change', () => {
    checkpoint()
    scheduleDetect(d)
    dirty(d)
    queueMicrotask(() => dirty(d))
    statusSoon()
  })
  activate(d)
  return d
}
function dirty(d) {
  const changed =
    d.recovered ||
    !d.s.getUndoManager().isClean() ||
    d.original !== d.enc ||
    d.eol !== d.s.getDocument().getNewLineCharacter()
  if (d.dirty !== changed) {
    d.dirty = changed
    refresh()
  }
}
async function open(path) {
  const old = docs.find((d) => d.path.toLowerCase() === path.toLowerCase())
  if (old) return activate(old)
  const data = await call('read', path)
  if (docs.some((d) => d.path === path)) return
  const blank =
    docs.length === 1 && !split && !current().path && !current().dirty && !current().s.getValue()
  create(data)
  if (blank) {
    docs.shift()
    refresh()
  }
}
async function choose(folder = false) {
  const paths = await call('choose', folder)
  if (folder && paths.length) {
    $('aside').hidden = false
    $('#root').textContent = nameOf(paths[0])
    resize()
    await setWorkspace(paths[0])
  } else for (const path of paths) await run(() => open(path))
}
async function tree(path, parent, depth) {
  const items = await call('list', path)
  parent.replaceChildren()
  for (const x of items) {
    const sub = document.createElement('div')
    let b = btn(
      parent,
      x.name,
      async () => {
        if (!x.folder) return open(x.path)
        if (sub.childElementCount) sub.hidden = !sub.hidden
        else await tree(x.path, sub, depth + 1)
      },
      x.folder ? '\ue8b7' : '\ue8a5',
    )
    b.style.paddingLeft = 9 + depth * 14 + 'px'
    b.title = x.path
    if (x.folder) parent.append(sub)
  }
}
async function save(d = current(), as = false) {
  if (busy) return false
  busy = true
  try {
    const text = d.s.getValue(),
      enc = d.enc
    const result = await call('save', {
      name: d.name,
      path: as ? '' : d.path,
      hash: d.hash,
      text,
      enc,
      others: docs.filter((x) => x !== d && x.path).map((x) => x.path),
    })
    if (!result) return false
    Object.assign(d, result)
    d.name = nameOf(d.path)
    d.original = enc
    if (as || !d.hasSaved) mode(d, detect(d))
    d.hasSaved = true
    if (text === d.s.getValue()) {
      d.recovered = false
      d.s.getUndoManager().markClean()
      d.eol = d.s.getDocument().getNewLineCharacter()
    }
    dirty(d)
    refresh()
    return !d.dirty
  } finally {
    busy = false
  }
}
async function confirmClose(d) {
  if (!d.dirty) return true
  let n = await call('ask', 'Save changes to ' + d.name + '?', ['Save', 'Discard', 'Cancel'])
  return n === 1 || (n === 0 && (await save(d)))
}
async function closeDoc(d = current()) {
  if (busy || !(await confirmClose(d)) || !docs.includes(d)) return
  if (d.path) {
    closed.push(d.path)
    if (closed.length > 20) closed.shift()
  }
  let i = docs.indexOf(d)
  docs.splice(i, 1)
  let next = docs[Math.min(i, docs.length - 1)] || create()
  for (let e of editors) if (e.session === d.s) attach(e, next)
  ed.focus()
  refresh()
  if (ready && recovery) await writeState()
}
let quitting = false
host.listen('close', () => run(exitEditor))
host.listen('additional', (paths) =>
  run(async () => {
    for (const path of paths) await open(path)
  }),
)
function refresh() {
  checkpoint()
  let d = current()
  if (!d) return
  const title = $('#title')
  title.textContent = d.name
  title.title = d.path || d.name
  document.title = (d.dirty ? '● ' : '') + d.name + ' — BetterNotepad'
  const pos = $('#tabs').scrollLeft
  for (let parent of [$('#opened'), $('#tabs')]) {
    parent.replaceChildren()
    for (let x of docs) {
      let tab = parent.id === 'tabs'
      let b = btn(
        parent,
        x.name + (!tab && x.dirty ? ' •' : ''),
        () => activate(x),
        x.mode.name === 'text' ? '\ue8a5' : '\ue943',
      )
      b.title = x.path || x.name
      b.classList.toggle('active', x === d)
      b.onauxclick = (e) => {
        if (e.button === 1) run(() => closeDoc(x))
      }
      if (tab) {
        let c = document.createElement('span')
        c.textContent = x.dirty ? '●' : '×'
        c.title = 'Close'
        c.onclick = (e) => {
          e.stopPropagation()
          run(() => closeDoc(x))
        }
        b.append(c)
      }
    }
  }
  $('#tabs').scrollLeft = pos
  statusSoon()
}
function statusSoon() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(status)
}
function status() {
  let d = current()
  if (!d) return
  $('#welcome').hidden = split || !!d.path || d.s.getLength() > 1 || !!d.s.getLine(0)
  let f = $('footer'),
    c = ed.getCursorPosition()
  f.replaceChildren()
  btn(f, ed.commands.recording ? '● Recording' : d.mode.caption, language)
  if (d.mode.name === 'java') btn(f, 'Methods', outline)
  btn(
    f,
    'Ln ' +
      (c.row + 1) +
      '   Col ' +
      (c.column + 1) +
      (ed.selection.isEmpty() ? '' : '   Sel ' + ed.getSelectedText().length),
    go,
  )
  btn(f, d.s.getLength() + (d.s.getLength() === 1 ? ' line' : ' lines'), () =>
    toast(d.s.getValue().length + ' characters'),
  )
  btn(f, (prefs.useSoftTabs ? 'Spaces ' : 'Tabs ') + prefs.tabSize, indent)
  btn(f, d.s.doc.getNewLineCharacter() === '\r\n' ? 'CRLF' : 'LF', eol)
  btn(f, d.enc, encoding)
  btn(f, Math.round((prefs.fontSize / 15) * 100) + '%', () => setting('fontSize', 15))
}
function resize() {
  editors.forEach((e) => e.resize(true))
}
new ResizeObserver(resize).observe($('#panes'))
function toggleSplit() {
  split = !split
  $('#right').hidden = !split
  if (split) attach(editors[1], current())
  else {
    ed = editors[0]
    ed.focus()
  }
  resize()
  refresh()
}
function setting(k, v = !prefs[k]) {
  prefs[k] = v
  localStorage.settings = JSON.stringify(prefs)
  for (const d of docs) if (['wrap', 'tabSize', 'useSoftTabs'].includes(k)) d.s.setOption(k, v)
  for (const e of editors) e.setOption(k, v)
  statusSoon()
  ed.focus()
}
const dialog = $('dialog'),
  input = $('input')
function palette(items, hint = 'Search commands', submit) {
  input.value = ''
  input.placeholder = hint
  let index = 0,
    filtered
  function draw() {
    filtered = items.filter(([n]) => n.toLowerCase().includes(input.value.toLowerCase()))
    const list = $('#choices')
    list.replaceChildren()
    filtered.forEach(([n, fn, key], i) => {
      const b = btn(
        list,
        n,
        () => {
          dialog.close()
          return fn()
        },
        null,
        key,
      )
      if (i === index) {
        b.className = 'selected'
        b.scrollIntoView({ block: 'nearest' })
      }
    })
  }
  input.oninput = () => {
    index = 0
    draw()
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (submit) {
        dialog.close()
        run(() => submit(input.value))
      } else $('#choices .selected')?.click()
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      index = (index + (e.key === 'ArrowDown' ? 1 : -1) + filtered.length) % (filtered.length || 1)
      draw()
    }
  }
  dialog.showModal()
  draw()
  input.focus()
}
dialog.onclose = () => ed.focus()
function language() {
  palette(
    [
      [
        'Automatic detection',
        () => {
          let d = current()
          d.manual = false
          mode(d, detect(d))
          refresh()
        },
      ],
      ...modes.modes.map((m) => [
        m.caption,
        () => {
          current().manual = true
          mode(current(), m)
          refresh()
        },
      ]),
    ],
    'Select language',
  )
}
function go() {
  palette([], 'Go to line or line:column', (v) => {
    let [l, c] = v.split(':').map(Number)
    if (l > 0) ed.gotoLine(l, (c || 1) - 1, true)
  })
}
function indent() {
  palette([
    ['Toggle soft tabs', () => setting('useSoftTabs')],
    ...[2, 4, 8].map((n) => ['Tab width ' + n, () => setting('tabSize', n)]),
  ])
}
function eol() {
  checkpoint()
  let d = current()
  d.s.setNewLineMode(d.s.doc.getNewLineCharacter() === '\n' ? 'windows' : 'unix')
  dirty(d)
  queueMicrotask(() => dirty(d))
  statusSoon()
}
function encoding() {
  palette(
    ['UTF-8', 'UTF-8 BOM', 'UTF-16 LE', 'UTF-16 BE'].map((x) => [
      x,
      () => {
        let d = current()
        d.enc = x
        checkpoint()
        dirty(d)
        queueMicrotask(() => dirty(d))
        statusSoon()
      },
    ]),
    'Save with encoding',
  )
}
function mark() {
  checkpoint()
  let row = ed.getCursorPosition().row,
    s = ed.session
  if (s.getBreakpoints()[row]) s.clearBreakpoint(row)
  else s.setBreakpoint(row, 'marked')
}
function jump() {
  let rows = Object.keys(ed.session.getBreakpoints()).map(Number)
  if (rows.length) ed.gotoLine(1 + (rows.find((r) => r > ed.getCursorPosition().row) ?? rows[0]))
  else toast('Use Ctrl F2 to bookmark a line')
}
function transform(fn) {
  const range = ed.getSelectionRange()
  if (range.isEmpty()) {
    range.start = { row: 0, column: 0 }
    range.end = {
      row: ed.session.getLength() - 1,
      column: ed.session.getLine(ed.session.getLength() - 1).length,
    }
  }
  const text = ed.session.getTextRange(range)
  ed.session.replace(range, fn(text))
}
function findTabs() {
  palette([], 'Find literal text in open files', (v) => {
    if (!v) return
    let results = []
    for (let d of docs)
      for (let i = 0; i < d.s.getLength() && results.length < 500; i++) {
        let line = d.s.getLine(i),
          j = line.toLowerCase().indexOf(v.toLowerCase())
        if (j >= 0)
          results.push([
            d.name + ' · ' + (i + 1) + '    ' + line.trim().slice(0, 75),
            () => {
              activate(d)
              ed.gotoLine(i + 1, j, true)
              ed.selection.setSelectionRange(
                new (ace.require('ace/range').Range)(i, j, i, j + v.length),
              )
            },
          ])
      }
    if (results.length) palette(results, 'Matching lines · up to 500')
    else toast('No matches')
  })
}
