// File extensions take priority. Only guess from text for unnamed buffers.
function detect(d) {
  const m = modes.getModeForPath(d.name)
  if (d.path || m.name !== 'text') return m
  const head = d.s.getLines(0, 60).join('\n').slice(0, 8192)
  if (
    /^\s*(?:import\s+java[x]?\.|public\s+(?:(?:final|abstract|sealed)\s+)?(?:class|interface|enum|record)\s+\w+|public\s+static\s+void\s+main\s*\(|System\.out\.print)/m.test(
      head,
    )
  )
    return modes.getModeForPath('Demo.java')
  if (/^#!.*\bpython[23]?\b|^def\s+\w+\(.*\)\s*:/m.test(head))
    return modes.getModeForPath('demo.py')
  if (/^\s*(?:<!doctype html|<html\b)/i.test(head)) return modes.getModeForPath('demo.html')
  if (/^\s*(?:const|let|var)\s+[\w$]+\s*=|^\s*function\s+\w+\s*\(/m.test(head))
    return modes.getModeForPath('demo.js')
  return m
}
function scheduleDetect(d) {
  if (d.path || d.manual) return
  clearTimeout(d.detectTimer)
  d.detectTimer = setTimeout(() => {
    if (!docs.includes(d) || d.manual || d.path) return
    let m = detect(d)
    if (d.mode !== m) {
      mode(d, m)
      refresh()
    }
  }, 250)
}
const javaTemplates = [
  ['psvm', 'public static void main(String[] args) {\n\t${1}\n}'],
  ['sout', 'System.out.println(${1});'],
  ['fori', 'for (int ${1:i} = 0; ${1:i} < ${2:count}; ${1:i}++) {\n\t${3}\n}'],
  [
    'jclass',
    'public class ${1:Hello} {\n\tpublic static void main(String[] args) {\n\t\tSystem.out.println("${2:Hello, world!}");\n\t}\n}',
  ],
]
ace.require('ace/ext/language_tools').addCompleter({
  getCompletions(editor, s, pos, prefix, done) {
    done(
      null,
      s.$mode.$id === 'ace/mode/java'
        ? javaTemplates.map(([caption, snippet]) => ({
            caption,
            snippet,
            meta: 'Java template',
            score: 2000,
          }))
        : [],
    )
  },
})
function javaSymbols(s) {
  const symbols = []
  for (let i = 0; i < Math.min(s.getLength(), 50000); i++) {
    let line = s
      .getTokens(i)
      .map((t) => (/^(comment|string)/.test(t.type) ? ' ' : t.value))
      .join('')
    let type = line.match(/\b(class|interface|enum|record)\s+([\w$]+)/)
    let method = line.match(
      /^\s*(?:(?:public|private|protected|final|static|abstract|synchronized|native|default|strictfp)\s+)*(?:[\w$<>,.?\[\]]+\s+)+([\w$]+)\s*\([^;]*\)\s*(?:throws\s+[\w$., ]+)?\s*(?:\{|$)/,
    )
    if (type) symbols.push([type[1] + ' ' + type[2], i])
    else if (method && !/^\s*(?:return|throw|new|else)\b/.test(line))
      symbols.push([method[1] + '()', i])
  }
  return symbols
}
function outline() {
  const d = current()
  if (d.mode.name !== 'java') return toast('Open a Java document to browse its symbols')
  const items = javaSymbols(d.s).map(([name, i]) => [
    name,
    () => ed.gotoLine(i + 1, 0, true),
    'Line ' + (i + 1),
  ])
  if (!items.length) return toast('No Java declarations found')
  palette(items, 'Jump to a Java class or method')
}
