function panel(title, markup) {
  const box = document.createElement('dialog')
  box.className = 'feature'
  box.innerHTML =
    '<div class="top"><strong></strong><button title="Close">×</button></div>' + markup
  const get = (q) => box.querySelector(q)
  get('strong').textContent = title
  get('button').onclick = () => box.close()
  document.body.append(box)
  box.addEventListener('close', () => {
    box.remove()
    ed.focus()
  })
  box.showModal()
  return { box, get }
}
async function folderSearch(names = false) {
  if (!workspace) {
    await choose(true)
    if (!workspace) return
  }
  const { box, get } = panel(
    names ? 'Quick open' : 'Find in folder',
    '<div class="root"></div><form><input class="query" required spellcheck="false"><input class="ext" placeholder="java, txt, js" aria-label="Extensions"><button class="primary">Search</button></form>' +
      '<div class="line"><label><input type="checkbox" class="exact"> Match case</label><label><input type="checkbox" class="whole"> Whole word</label><button class="change">Change folder</button></div><output></output><div class="hits"></div>',
  )
  const q = get('.query'),
    list = get('.hits'),
    info = get('output')
  get('.root').textContent = workspace
  q.placeholder = names ? 'Part of a file name or path' : 'Find text in saved files'
  q.value = names ? '' : ed.getSelectedText().split(/\r?\n/)[0].slice(0, 200)
  q.focus()
  q.select()
  get('.change').onclick = () =>
    run(async () => {
      await choose(true)
      get('.root').textContent = workspace
      list.replaceChildren()
      info.textContent = ''
    })
  let id = 0
  box.addEventListener('close', () => {
    id++
    call('stopSearch')
  })
  get('form').onsubmit = (e) => {
    e.preventDefault()
    const token = ++id
    const query = q.value
    list.replaceChildren()
    info.textContent = 'Searching…'
    run(async () => {
      const result = await call('search', {
        root: workspace,
        query,
        ext: get('.ext').value,
        exact: get('.exact').checked,
        whole: get('.whole').checked,
        names,
      })
      if (!result || token !== id) return
      const { rows, scanned, skipped, limited } = result
      info.textContent =
        rows.length +
        (names ? ' files' : ' matching lines') +
        ' · ' +
        scanned +
        ' checked · ' +
        skipped +
        ' skipped' +
        (limited ? ' · Limit reached, narrow your search' : '')
      for (const hit of rows) {
        const b = btn(list, hit.label + (names ? '' : '  ·  ' + (hit.row + 1)), async () => {
          await open(hit.path)
          box.close()
          if (names) return
          if (
            current()
              .s.getLine(hit.row)
              ?.slice(hit.col, hit.col + query.length)
              .toLowerCase() !== query.toLowerCase()
          ) {
            toast('This tab differs from disk. Search again within the tab.')
            return
          }
          ed.gotoLine(hit.row + 1, hit.col, true)
          ed.selection.setSelectionRange(
            new Range(hit.row, hit.col, hit.row, hit.col + query.length),
          )
        })
        if (!names) {
          const c = document.createElement('code')
          c.textContent = hit.preview
          b.append(c)
        }
      }
      list.firstChild?.focus()
    })
  }
  list.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      ;(e.key === 'ArrowDown'
        ? e.target.nextElementSibling
        : e.target.previousElementSibling
      )?.focus()
    }
  }
}
async function compare(disk = false, point = null) {
  const d = current()
  if (disk && !d.path) return toast('Save this tab first to compare it with disk.')
  const options = point ? [point] : docs.filter((x) => x !== d)
  if (!disk && !options.length) {
    const [path] = await call('choose', false)
    if (!path) return
    if (path === d.path) return compare(true)
    options.push({ ...(await call('read', path)), name: nameOf(path) })
  }
  if (disk) options.push({ ...(await call('read', d.path)), name: 'Saved version' })
  const { box, get } = panel(
    'Compare files',
    '<div class="line"><select aria-label="Original"></select><span>→</span><b></b><button class="browse">Browse…</button><label><input type="checkbox"> Ignore edge spaces</label></div>' +
      '<div class="line"><output></output><button class="prev">↑ Previous</button><button class="next">Next ↓</button><button class="primary">Go to edit</button></div><div class="diff"></div>',
  )
  box.classList.add('wide')
  const select = get('select'),
    list = get('.diff'),
    status = get('output')
  const add = (x) => select.add(new Option(x.path || x.name))
  options.forEach(add)
  get('b').textContent = d.name
  let groups = [],
    index = 0,
    serial = 0
  function move(n) {
    if (!groups.length) return
    index = (n + groups.length) % groups.length
    list.querySelector('.focus')?.classList.remove('focus')
    const block = list.children[index]
    block.classList.add('focus')
    block.scrollIntoView({ block: 'nearest' })
    status.textContent = 'Change ' + (index + 1) + ' of ' + groups.length
  }
  async function draw() {
    const stamp = ++serial
    const item = options[select.selectedIndex]
    const a = item.s ? item.s.getValue() : item.text,
      b = d.s.getValue()
    groups = []
    list.replaceChildren()
    status.textContent = 'Comparing…'
    let result
    try {
      result = await call('compare', a, b, get('input').checked)
    } catch (e) {
      status.textContent = e.message
      return
    }
    if (stamp !== serial) return
    groups = result
    if (!groups.length) {
      status.textContent = 'No line differences'
      return
    }
    const left = a.split(/\r\n?|\n/),
      right = b.split(/\r\n?|\n/)
    for (const g of groups) {
      const block = document.createElement('div')
      const title = document.createElement('button')
      title.textContent =
        'Original ' +
        (g.a + 1) +
        '   →   Current ' +
        (g.b + 1) +
        '     −' +
        (g.endA - g.a) +
        '  +' +
        (g.endB - g.b)
      title.onclick = () => move(groups.indexOf(g))
      block.append(title)
      const grid = document.createElement('div')
      grid.className = 'pair'
      for (const [lines, start, end, kind] of [
        [left, g.a, g.endA, 'removed'],
        [right, g.b, g.endB, 'added'],
      ]) {
        const cell = document.createElement('pre')
        const mark = document.createElement('span')
        mark.className = kind
        mark.textContent = lines.slice(start, end).join('\n') || ' '
        cell.append(
          start ? lines[start - 1] + '\n' : '',
          mark,
          end < lines.length ? '\n' + lines[end] : '',
        )
        grid.append(cell)
      }
      block.append(grid)
      list.append(block)
    }
    move(0)
  }
  get('.browse').onclick = () =>
    run(async () => {
      const [path] = await call('choose', false)
      if (!path) return
      const x = await call('read', path)
      options.push(x)
      add(x)
      select.selectedIndex = options.length - 1
      await draw()
    })
  get('.prev').onclick = () => move(index - 1)
  get('.next').onclick = () => move(index + 1)
  get('.primary').onclick = () => {
    if (groups.length) {
      box.close()
      activate(d)
      ed.gotoLine(groups[index].b + 1, 0, true)
    }
  }
  select.onchange = get('input').onchange = draw
  await draw()
}
function stats() {
  const t = ed.getSelectedText() || ed.getValue()
  let words = 0,
    characters = 0
  for (const match of t.matchAll(/[\p{L}\p{N}]+/gu)) words++
  for (const ch of t) characters++
  const { get } = panel(
    ed.selection.isEmpty() ? 'Document statistics' : 'Selection statistics',
    '<div class="stats"></div>',
  )
  for (const [label, n] of [
    ['Words', words],
    ['Characters', characters],
    ['UTF-8 bytes', new TextEncoder().encode(t).length],
    ['Minutes to read', Math.ceil(words / 220)],
  ]) {
    const el = document.createElement('div')
    el.textContent = label
    const b = document.createElement('b')
    b.textContent = n.toLocaleString()
    el.append(b)
    get('.stats').append(el)
  }
}

function focusMode() {
  const enabled = document.body.classList.toggle('writing')
  resize()
  ed.focus()
  if (enabled) toast('Focus mode · Press Esc or F11 to exit')
}
