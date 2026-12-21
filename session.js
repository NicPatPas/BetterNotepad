let workspace = '',
  ready = false,
  checkpointTimer,
  changed = false
let recovery = localStorage.recovery !== 'off'
const closed = []
function captureState() {
  return {
    root: workspace,
    active: docs.indexOf(current()),
    split,
    panes: editors.map((e) => docs.findIndex((d) => d.s === e.session)),
    tabs: docs.map((d) => ({
      points: d.points,
      path: d.path,
      name: d.name,
      dirty: d.dirty,
      text: d.dirty || !d.path ? d.s.getValue() : undefined,
      hash: d.hash,
      enc: d.enc,
      manual: d.manual ? d.mode.name : null,
      cursor: d.s.selection.getCursor(),
      scroll: d.s.getScrollTop(),
      marks: Object.keys(d.s.getBreakpoints()).map(Number),
    })),
  }
}
function checkpoint() {
  if (!ready || !recovery) return
  changed = true
  if (!checkpointTimer)
    checkpointTimer = setTimeout(() => {
      checkpointTimer = null
      if (changed && ready && recovery) run(writeState)
    }, 1600)
}
async function writeState() {
  changed = false
  try {
    await call('snapshot', captureState())
  } catch (e) {
    changed = true
    throw Error('Recovery failed. Save your files. ' + e.message)
  }
}
async function toggleRecovery() {
  if (recovery) {
    if (
      await call('ask', 'Turn off recovery and erase the local snapshot?', [
        'Erase and disable',
        'Cancel',
      ])
    )
      return
    await call('snapshot', null)
    recovery = false
  } else {
    await writeState()
    recovery = true
  }
  ready = true
  localStorage.recovery = recovery ? 'on' : 'off'
  toast('Session recovery ' + (recovery ? 'enabled' : 'disabled'))
}
async function loadState(state) {
  if (!state?.tabs?.length) return
  const restored = []
  let missing = 0
  for (const tab of state.tabs) {
    try {
      const data = tab.path && !tab.dirty ? await call('read', tab.path) : tab
      const d = create(data)
      d.points = tab.points
      if (!tab.path) {
        d.name = tab.name
        seq = Math.max(seq, Number(tab.name.split(' ').pop()) || 0)
      }
      d.recovered = d.dirty = !!tab.dirty
      const m = modes.modes.find((x) => x.name === tab.manual)
      if (m) {
        d.manual = true
        mode(d, m)
      }
      for (const row of tab.marks) if (row < d.s.getLength()) d.s.setBreakpoint(row, 'marked')
      d.s.selection.moveCursorToPosition(tab.cursor)
      d.s.setScrollTop(tab.scroll)
      restored.push(d)
    } catch {
      restored.push(null)
      missing++
    }
  }
  if (restored.some(Boolean)) {
    docs.shift()
    if (state.split) {
      if (!split) toggleSplit()
      state.panes.forEach((i, n) => attach(editors[n], restored[i] || docs[0]))
      ed = editors[state.panes.indexOf(state.active)] || editors[0]
    }
    activate(restored[state.active] || docs[0])
  }
  if (state.root) await run(() => setWorkspace(state.root))
  if (missing) toast('Could not reopen ' + missing + ' saved file(s).')
  else if (restored.some((d) => d?.dirty)) toast('Recovered unsaved tabs. Review before saving.')
}
async function startup(paths, test) {
  if (!test && recovery) {
    try {
      await loadState(await call('restore'))
    } catch (e) {
      recovery = false
      toast('Snapshot unavailable. Recovery paused to protect it.')
    }
  }
  for (const path of paths) await run(() => open(path))
  ready = !test
  checkpoint()
}
async function exitEditor() {
  if (quitting || busy || !ready) return
  quitting = true
  try {
    if (recovery) {
      if (docs.some((d) => d.dirty)) {
        const choice = await call('ask', 'Keep unsaved work for next time?', [
          'Keep session',
          'Save all',
          'Cancel',
        ])
        if (choice === 2) return
        if (choice === 1) for (const d of docs) if (d.dirty && !(await save(d))) return
      }
      await writeState()
    } else for (const d of docs) if (!(await confirmClose(d))) return
    await call('quit')
  } finally {
    quitting = false
  }
}
async function setWorkspace(path) {
  await tree(path, $('#tree'), 0)
  workspace = path
  $('aside').hidden = false
  $('#root').textContent = nameOf(path) || path
  $('#root').title = path
  resize()
  checkpoint()
}
function reopen() {
  const path = closed.pop()
  if (path) return open(path)
  toast('No recently closed files')
}
for (const editor of editors) {
  editor.on('changeSelection', checkpoint)
  editor.on('changeSession', checkpoint)
}
