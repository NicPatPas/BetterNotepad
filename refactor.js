const Range = ace.require('ace/range').Range
const wordPattern = /[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*/gu
const validName = /^[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u
const boundary = /[$\u200c\u200d\p{ID_Continue}]/u

function atCursor() {
  const { row, column } = ed.getCursorPosition()
  const line = ed.session.getLine(row)
  for (const m of line.matchAll(wordPattern)) {
    if (m.index <= column && column <= m.index + m[0].length) return m[0]
  }
  return ''
}

function matches(targets, needle, { whole, code, exact, selection }) {
  if (!needle || /[\r\n]/.test(needle)) throw Error('Enter text on a single line.')
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(escaped, exact ? 'gu' : 'giu')
  const hits = []
  for (const d of targets) {
    const s = d.s
    if (code && (d.mode.name === 'text' || s.getMode().$id !== d.mode.mode))
      throw Error('Choose a language for ' + d.name + ' or turn off Code only.')
    const last = selection?.end.row ?? s.getLength() - 1
    for (let row = selection?.start.row ?? 0; row <= last; row++) {
      const line = s.getLine(row)
      let excluded
      for (const m of line.matchAll(pattern)) {
        const start = m.index,
          end = start + m[0].length
        if (
          selection &&
          ((row === selection.start.row && start < selection.start.column) ||
            (row === selection.end.row && end > selection.end.column))
        )
          continue
        if (
          whole &&
          (boundary.test(line.slice(Math.max(0, start - 2), start).match(/.$/u)?.[0] || '') ||
            boundary.test(line.slice(end, end + 2).match(/^./u)?.[0] || ''))
        )
          continue
        if (code) {
          if (!excluded) {
            excluded = []
            let offset = 0
            for (const token of s.getTokens(row)) {
              const next = offset + token.value.length
              if (/(^|\.)(comment|string|regexp)(\.|$)/.test(token.type))
                excluded.push([offset, next])
              offset = next
            }
          }
          if (excluded.some(([a, b]) => a < end && b > start)) continue
        }
        hits.push({ d, line, row, start, end, checked: true })
        if (hits.length > 1000) throw Error('Over 1,000 matches. Narrow the scope or search text.')
      }
    }
  }
  return hits
}

function applyMatches(hits, replacement) {
  const selected = hits.filter((h) => h.checked)
  if (selected.some((h) => !docs.includes(h.d) || h.d.s.getLine(h.row) !== h.line))
    throw Error('Text changed. Preview again.')
  const changed = new Set(selected.map((h) => h.d))
  for (const d of changed) {
    rememberText(d, 'Before replacement', true)
    d.s.markUndoGroup()
    for (const h of selected.filter((h) => h.d === d).reverse()) {
      d.s.replace(new Range(h.row, h.start, h.row, h.end), replacement)
    }
    d.s.markUndoGroup()
    dirty(d)
  }
  return changed.size
}

function refactor(rename = true) {
  const d = current(),
    range = ed.getSelectionRange()
  const selected = ed.getSelectedText()
  const initial =
    selected && !selected.includes('\n') && (!rename || validName.test(selected))
      ? selected
      : atCursor()
  const box = document.createElement('dialog')
  box.id = 'review'
  box.innerHTML =
    '<header></header><div class="fields"><label>Find<input id="needle" spellcheck="false"></label><label>Replace with<input id="replacement" spellcheck="false"></label></div>' +
    '<div class="options"><select aria-label="Scope"><option>This document</option><option>Selection</option><option>All open tabs</option></select>' +
    '<label><input type="checkbox" id="exact" checked>Match case</label><label><input type="checkbox" id="whole">Whole word</label><label><input type="checkbox" id="code">Code only</label></div>' +
    '<small></small><div class="options"><input type="checkbox" aria-label="Select all" id="every"><output></output></div><div class="results"></div>' +
    '<div class="actions"><button id="cancel">Cancel</button><button id="apply" disabled>Apply</button></div>'
  document.body.append(box)
  const get = (q) => box.querySelector(q)
  const from = get('#needle'),
    to = get('#replacement'),
    scope = get('select'),
    every = get('#every')
  const exact = get('#exact'),
    whole = get('#whole'),
    code = get('#code'),
    apply = get('#apply')
  get('header').textContent = rename ? 'Rename identifier' : 'Replace text'
  get('small').textContent =
    'Matches are textual and can span unrelated scopes. Code only skips recognized comments and strings. Changes stay unsaved.'
  scope.options[1].disabled = range.isEmpty()
  whole.checked = rename
  whole.disabled = exact.disabled = rename
  code.checked = rename && d.mode.name !== 'text'
  from.value = initial
  to.value = rename ? initial : ''
  let hits = [],
    timeout
  function count() {
    const n = hits.filter((h) => h.checked).length
    every.checked = n > 0 && n === hits.length
    every.indeterminate = n > 0 && n < hits.length
    get('output').textContent = n + ' of ' + hits.length + ' selected'
    apply.disabled =
      !n || hits.every((h) => !h.checked || h.line.slice(h.start, h.end) === to.value)
    apply.textContent = to.value ? 'Apply changes' : 'Delete selected text'
  }
  function preview() {
    const list = get('.results')
    list.replaceChildren()
    hits = []
    try {
      if (rename && (!validName.test(from.value) || !validName.test(to.value)))
        throw Error('Enter two valid identifier names.')
      hits = matches(scope.selectedIndex === 2 ? docs : [d], from.value, {
        exact: exact.checked,
        whole: whole.checked,
        code: code.checked,
        selection: scope.selectedIndex === 1 ? range : null,
      })
      let previous
      for (const h of hits) {
        if (previous !== h.d) {
          const title = document.createElement('h4')
          title.textContent = h.d.name
          title.title = h.d.path || h.d.name
          list.append(title)
          previous = h.d
        }
        const label = document.createElement('label')
        label.innerHTML = '<input type="checkbox" checked><span></span><code></code>'
        label.querySelector('input').onchange = (e) => {
          h.checked = e.target.checked
          count()
        }
        label.querySelector('span').textContent = h.row + 1
        const old = document.createElement('del'),
          fresh = document.createElement('ins')
        old.textContent = h.line.slice(h.start, h.end)
        fresh.textContent = to.value || '∅'
        label
          .querySelector('code')
          .append(
            h.line.slice(Math.max(0, h.start - 30), h.start),
            old,
            ' → ',
            fresh,
            h.line.slice(h.end, h.end + 60),
          )
        list.append(label)
      }
      if (!hits.length) list.textContent = 'No matches in this scope.'
    } catch (e) {
      list.textContent = e.message
    }
    count()
  }
  for (const field of [scope, from, to, whole, code, exact])
    field.oninput = () => {
      clearTimeout(timeout)
      apply.disabled = true
      get('.results').replaceChildren()
      hits = []
      count()
      timeout = setTimeout(preview, 160)
    }
  every.onchange = () => {
    hits.forEach((h) => (h.checked = every.checked))
    box.querySelectorAll('.results input').forEach((el) => (el.checked = every.checked))
    count()
  }
  get('#cancel').onclick = () => box.close()
  apply.onclick = () => {
    try {
      const n = applyMatches(hits, to.value)
      box.close()
      toast('Updated ' + n + ' tab(s). Undo with Ctrl+Z in each tab.')
    } catch (e) {
      get('output').textContent = e.message
      apply.disabled = true
    }
  }
  box.onclose = () => {
    clearTimeout(timeout)
    box.remove()
    ed.focus()
  }
  box.showModal()
  preview()
  const focus = initial ? to : from
  focus.focus()
  focus.select()
}

function wrapSelection(left, right) {
  if (ed.selection.isEmpty()) return toast('Select text first')
  transform((t) => left + t + right)
}
