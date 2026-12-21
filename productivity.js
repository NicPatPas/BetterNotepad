// Checkpoints belong to an open tab. Manual entries never get evicted automatically.
function rememberText(d, name, automatic = false) {
  const text = d.s.getValue()
  const entries = (d.points ??= [])
  if (automatic && entries[0]?.text === text) return true
  if (text.length > 1000000 || (entries.length >= 10 && entries.every((x) => !x.automatic)))
    return false
  if (entries.length >= 10)
    entries.splice(
      entries.findLastIndex((x) => x.automatic),
      1,
    )
  entries.unshift({ text, name, automatic, time: Date.now() })
  checkpoint()
  return true
}
function replaceDocument(d, text) {
  const s = d.s,
    end = s.getLength() - 1
  s.markUndoGroup()
  s.replace(new Range(0, 0, end, s.getLine(end).length), text)
  s.markUndoGroup()
  dirty(d)
}
function checkpoints() {
  const d = current()
  const { get, box } = panel(
    'Checkpoints · ' + d.name,
    '<form><input maxlength="70" placeholder="Name this version" required><button class="primary">Create checkpoint</button></form>' +
      '<output></output><div class="points"></div>',
  )
  const list = get('.points')
  function render() {
    list.replaceChildren()
    get('output').textContent =
      (d.points?.length || 0) +
      '/10 · ' +
      (recovery
        ? 'Kept across restarts while this tab stays open.'
        : 'Memory only. Recovery is off.') +
      ' Closing the tab clears its checkpoints.'
    for (const entry of d.points || []) {
      const row = document.createElement('div')
      row.className = 'line'
      const title = document.createElement('b')
      title.textContent = entry.name
      title.title = entry.name
      const time = document.createElement('small')
      time.textContent = new Date(entry.time).toLocaleString()
      row.append(title, time)
      btn(row, 'Compare', () => {
        box.close()
        return compare(false, entry)
      })
      btn(row, 'Restore', async () => {
        if (
          await call(
            'ask',
            'Replace the current tab text? Undo is available. The file on disk stays unchanged.',
            ['Restore', 'Cancel'],
          )
        )
          return
        box.close()
        replaceDocument(d, entry.text)
      })
      btn(row, 'Delete', async () => {
        if (await call('ask', 'Delete this checkpoint?', ['Delete', 'Cancel'])) return
        d.points.splice(d.points.indexOf(entry), 1)
        checkpoint()
        render()
      })
      list.append(row)
    }
  }
  get('form').onsubmit = (e) => {
    e.preventDefault()
    const name = get('input').value.trim()
    if (!name) return
    if (!rememberText(d, name)) {
      get('output').textContent =
        'Limit reached. Keep up to ten checkpoints of one million characters each.'
      return
    }
    get('input').value = ''
    render()
  }
  render()
  get('input').focus()
}
function lineMatches(s, query, exact, invert, marked) {
  const rows = [],
    marks = s.getBreakpoints()
  const term = exact ? query : query.toLowerCase()
  for (let n = 0; n < s.getLength(); n++) {
    if (marked && !marks[n]) continue
    const line = s.getLine(n)
    if (!term || (exact ? line : line.toLowerCase()).includes(term) !== invert) rows.push(n)
  }
  return rows
}
function contextRows(rows, radius, total) {
  const out = []
  for (const n of rows) {
    for (
      let i = Math.max(n - radius, 0, (out.at(-1) ?? -1) + 1);
      i <= Math.min(n + radius, total - 1);
      i++
    )
      out.push(i)
  }
  return out
}
function scratch(text, source) {
  if (!text) return toast('No text to extract')
  const next = create()
  mode(next, source.mode)
  next.manual = true
  ed.insert(text)
  ed.navigateFileStart()
}
function filterLines() {
  const d = current(),
    s = d.s
  const { box, get } = panel(
    'Filter lines · ' + d.name,
    '<input class="needle" placeholder="Filter text in the current tab" spellcheck="false">' +
      '<div class="line"><label><input type="checkbox" class="match"> Match case</label><label><input type="checkbox" class="inverse"> Exclude text</label><label><input type="checkbox" class="markedOnly"> Bookmarks only</label><label><input type="checkbox" class="context"> ±2 lines</label></div>' +
      '<div class="line"><output></output><button class="pin">Bookmark hits</button><button class="primary">Extract to new tab</button></div><div class="hits"></div>',
  )
  const q = get('.needle'),
    list = get('.hits')
  q.value = ed.getSelectedText().split(/\r?\n/)[0].slice(0, 200)
  let matches = [],
    rows = [],
    timeout,
    page = 0
  function render() {
    list.replaceChildren()
    const hits = new Set(matches)
    const start = page * 100
    for (const n of rows.slice(start, start + 100)) {
      const line = s.getLine(n)
      const pos =
        q.value && !get('.inverse').checked ? line.toLowerCase().indexOf(q.value.toLowerCase()) : 0
      const col = Math.max(0, pos)
      const b = btn(
        list,
        String(n + 1).padStart(5, ' ') + '   ' + line.slice(Math.max(0, col - 35), col + 170),
        () => {
          box.close()
          activate(d)
          ed.gotoLine(n + 1, col, true)
        },
      )
      if (get('.context').checked && !hits.has(n)) b.className = 'nearby'
    }
    list.scrollTop = 0
    get('output').textContent =
      matches.length.toLocaleString() +
      ' hits · ' +
      (rows.length ? start + 1 : 0) +
      '–' +
      Math.min(start + 100, rows.length) +
      ' of ' +
      rows.length.toLocaleString()
    get('.pin').disabled = !matches.length || matches.length > 10000
    get('.pin').title = 'Add up to 10,000 bookmarks'
    get('.primary').disabled = !rows.length
    back.disabled = !page
    next.disabled = start + 100 >= rows.length
  }
  const back = btn(get('output').parentElement, '←', () => {
    page--
    render()
  })
  const next = btn(get('output').parentElement, '→', () => {
    page++
    render()
  })
  function update() {
    page = 0
    matches = lineMatches(
      s,
      q.value,
      get('.match').checked,
      get('.inverse').checked,
      get('.markedOnly').checked,
    )
    rows = get('.context').checked ? contextRows(matches, 2, s.getLength()) : matches
    render()
  }
  box.oninput = () => {
    clearTimeout(timeout)
    get('.primary').disabled = get('.pin').disabled = back.disabled = next.disabled = true
    list.replaceChildren()
    timeout = setTimeout(update, 120)
  }
  box.addEventListener('close', () => clearTimeout(timeout))
  get('.pin').onclick = () => {
    const existing = Object.keys(s.getBreakpoints()).map(Number)
    const marked = [...new Set([...existing, ...matches])]
    s.setBreakpoints(marked)
    for (const n of marked) s.getBreakpoints()[n] = 'marked'
    checkpoint()
    box.close()
  }
  get('.primary').onclick = () => {
    const text = rows.map((n) => s.getLine(n)).join(s.doc.getNewLineCharacter())
    box.close()
    scratch(text, d)
  }
  q.onkeydown = (e) => {
    if (e.key === 'Enter') list.firstChild?.click()
  }
  update()
  q.focus()
  q.select()
}
function fuzzyScore(name, input) {
  const text = name.toLowerCase(),
    term = input.toLowerCase()
  let prev = -1,
    cost = 0
  for (const ch of term) {
    const pos = text.indexOf(ch, prev + 1)
    if (pos === -1) return Infinity
    cost += pos - prev - 1
    prev = pos
  }
  return cost + (text.startsWith(term) ? 0 : 20) + text.length / 1000
}
function switchTab() {
  const { box, get } = panel(
    'Jump to tab',
    '<input placeholder="Type part of a name, optionally followed by :line" spellcheck="false"><div class="hits"></div>',
  )
  const q = get('input'),
    list = get('.hits')
  let selected = 0
  function draw() {
    const [, term, line] = q.value.match(/^(.*?)(?::(\d+))?$/)
    const items = docs
      .map((d) => ({
        d,
        score: term
          ? Math.min(fuzzyScore(d.name, term), 50 + fuzzyScore(d.path, term))
          : d === current()
            ? 0
            : 1,
      }))
      .filter((x) => Number.isFinite(x.score))
      .sort((a, b) => a.score - b.score)
    list.replaceChildren()
    for (const { d } of items) {
      const b = btn(list, (d.dirty ? '● ' : '') + d.name, () => {
        box.close()
        activate(d)
        if (line) ed.gotoLine(Math.max(1, Number(line)), 0, true)
      })
      const path = document.createElement('code')
      path.textContent = d.path || 'Unsaved tab'
      b.append(path)
    }
    if (!items.length) list.textContent = 'No matching open tabs'
    select(0)
  }
  function select(n) {
    list.children[selected]?.classList.remove('chosen')
    selected = (n + list.children.length) % (list.children.length || 1)
    const b = list.children[selected]
    b?.classList.add('chosen')
    b?.scrollIntoView({ block: 'nearest' })
  }
  q.oninput = draw
  q.onkeydown = (e) => {
    if (e.key === 'Enter') list.children[selected]?.click()
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      select(selected + (e.key === 'ArrowDown' ? 1 : -1))
    }
  }
  draw()
  q.focus()
}
