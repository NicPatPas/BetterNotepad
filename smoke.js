async function screenshot(name) {
  await new Promise((resolve) => setTimeout(resolve, 450))
  await call('capture', name)
}
async function runSmokeTests(resume) {
  try {
    const assert = (x, n) => {
      if (!x) throw Error(n)
    }
    let d = current()
    if (resume) {
      await startup([], false)
      assert(current().dirty && current().s.getValue() === 'Recovered text!', 'restart with draft')
      assert(docs[0].dirty && docs[0].path.endsWith('Hello.java'), 'restart with file')
      assert(current().s.getBreakpoints()[0], 'restart bookmark')
      assert(current().points[0].text === 'Recovered text', 'checkpoint across restart')
      await call('snapshot', null)
      await call('result', 'PASS restart')
      return
    }
    await call('testIO')
    ed.insert('abc\nxyz')
    assert(d.dirty, 'dirty')
    ed.undo()
    await Promise.resolve()
    assert(!d.dirty, 'undo')
    ed.redo()
    assert(ed.getValue().includes('xyz'), 'redo')
    mark()
    assert(Object.keys(ed.session.getBreakpoints()).length, 'bookmark')
    toggleSplit()
    assert(editors[1].session === d.s, 'split')
    let second = create({ text: 'hello' })
    assert(current() === second, 'tab')
    await closeDoc()
    assert(current() === d, 'close')
    toggleSplit()
    setting('wrap')
    setting('wrap')
    ed.commands.toggleRecording(ed)
    ed.commands.toggleRecording(ed)
    cmd('find')()
    await new Promise((r) => setTimeout(r, 700))
    assert($('.ace_search'), 'search')
    ed.searchBox.hide()
    ed.undo()
    await Promise.resolve()
    await closeDoc(d)
    await new Promise((r) => setTimeout(r, 500))
    await open(await call('sample'))
    await new Promise((r) => setTimeout(r, 500))
    const java = current()
    const opts = { whole: true, exact: true, code: true }
    const probe = create({
      path: 'Probe.java',
      text: 'int foo = 2; foo++; foobar++; // foo\nString msg = "foo";\n/* foo */ foo++;',
    })
    await new Promise((r) => setTimeout(r, 200))
    const found = matches([probe], 'foo', opts)
    assert(found.length === 3, 'Java boundaries and exclusions ' + found.length)
    found[1].checked = false
    const original = probe.s.getValue()
    applyMatches(found, 'amount')
    assert(probe.s.getLine(0).startsWith('int amount = 2; foo++; foobar'), 'selective changes')
    ed.undo()
    assert(probe.s.getValue() === original, 'single undo')
    assert(
      matches([probe], 'foo', { ...opts, selection: new Range(0, 0, 0, 9) }).length === 1,
      'selection',
    )
    assert(matches([probe, java], 'String', opts).length === 4, 'multiple tabs')
    await Promise.resolve()
    assert(!probe.dirty, 'undo clean')
    await closeDoc(probe)
    activate(java)
    ed.gotoLine(7, 14)
    await screenshot('editor')
    refactor()
    const replacement = document.querySelector('#replacement')
    replacement.value = 'welcome'
    replacement.dispatchEvent(new Event('input', { bubbles: true }))
    await screenshot('rename')
    assert(document.querySelectorAll('#review .results label').length === 2, 'review matches')
    document.querySelector('#review #cancel').click()
    assert(java.mode.name === 'java' && java.s.getMode().$id === 'ace/mode/java', 'Java mode')
    assert(
      java.s.getTokens(2).some((t) => t.type !== 'text' && t.value === 'class'),
      'Java tokens',
    )
    assert(javaSymbols(java.s).length === 3, 'Java symbols ' + JSON.stringify(javaSymbols(java.s)))
    assert(detect({ name: 'Untitled', s: java.s }).name === 'java', 'Java paste')

    focusMode()
    assert(document.body.classList.contains('writing'), 'focus mode')
    focusMode()
    assert(
      fuzzyScore('Hello.java', 'hlj') < Infinity && fuzzyScore('Hello.java', 'jhl') === Infinity,
      'fuzzy',
    )
    switchTab()
    let finder = document.querySelector('dialog[open] input')
    finder.value = 'hlj:7'
    finder.oninput()
    document.querySelector('dialog[open] .chosen').click()
    assert(current() === java && ed.getCursorPosition().row === 6, 'tab switch')
    assert(JSON.stringify(contextRows([1, 3], 2, 5)) === '[0,1,2,3,4]', 'merged context')
    const lines = lineMatches(java.s, 'GREET', false, false, false)
    assert(
      lines.length === 2 && lineMatches(java.s, 'GREET', true, false, false).length === 0,
      'line match',
    )
    assert(
      lineMatches(java.s, 'GREET', false, true, false).length === java.s.getLength() - 2,
      'inverse',
    )
    filterLines()
    let filter = document.querySelector('dialog[open] .needle')
    filter.value = 'greet'
    filter.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 200))
    document.querySelector('dialog[open] .pin').click()
    assert(lineMatches(java.s, '', false, false, true).length === 2, 'bookmark hits')
    const originalJava = java.s.getValue()
    replaceDocument(java, 'edited')
    ed.undo()
    assert(java.s.getValue() === originalJava, 'undo restore')
    await compare(false, { name: 'Earlier', text: 'earlier version' })
    assert(document.querySelector('dialog[open] .focus'), 'checkpoint compare')
    document.querySelector('dialog[open]').close()
    const root = await call('fixture')
    const result = await call('search', {
      root,
      query: 'greet',
      ext: 'java',
      whole: true,
      exact: true,
    })
    assert(result.rows.length === 2, 'folder search')
    const files = await call('search', { root, query: 'Hello', ext: 'java', names: true })
    assert(files.rows.length === 1, 'file search')
    const changes = await call('compare', 'abc\nx\nend', 'abc\ny\nend\nmore', false)
    assert(changes.length === 2 && changes[0].a === 1 && changes[1].b === 3, 'compare')
    assert(!(await call('compare', 'abc ', 'abc', true)).length, 'ignore whitespace')
    ed.insert('edit')
    await compare(true)
    assert(document.querySelector('.diff .focus'), 'compare dialog')
    document.querySelector('.feature').close()
    const unsaved = create()
    ed.insert('Recovered text')
    mark()
    assert(rememberText(unsaved, 'Draft'), 'manual checkpoint')
    const state = captureState()
    state.tabs = state.tabs.slice(-2)
    state.active = 1
    await call('snapshot', state)
    const snapshot = await call('restore')
    docs = []
    create()
    await loadState(snapshot)
    assert(current().dirty && current().s.getValue() === 'Recovered text', 'restore untitled')
    assert(current().s.getBreakpoints()[0], 'recover bookmark')
    assert(
      docs[0].dirty && docs[0].path.endsWith('Hello.java') && docs[0].s.getValue().includes('edit'),
      'recover named',
    )
    await call('snapshot', null)
    assert(!(await call('restore')), 'erase recovery')
    ready = true
    ed.navigateFileEnd()
    ed.insert('!')
    await new Promise((r) => setTimeout(r, 2200))
    assert((await call('restore')).tabs.at(-1).text === 'Recovered text!', 'periodic checkpoint')
    await call('result', 'PASS workspace')
  } catch (e) {
    await call('result', String(e) + ' ' + e.stack)
  }
}
