const fs = require('node:fs')
const path = require('node:path')

if (process.platform !== 'win32') throw Error('Run the Windows build on Windows.')
const output = path.resolve(process.argv[2] || 'dist/BetterNotepad')
if (fs.existsSync(output)) throw Error('Choose a new output directory to avoid mixing builds.')

const runtime = path.dirname(require('electron'))
const appDir = path.join(output, 'resources', 'app')
fs.cpSync(runtime, output, { recursive: true })
fs.renameSync(path.join(output, 'electron.exe'), path.join(output, 'BetterNotepad.exe'))
const { Data, Resource, NtExecutable, NtExecutableResource } = require('resedit')
const executable = path.join(output, 'BetterNotepad.exe')
const binary = NtExecutable.from(fs.readFileSync(executable))
const resources = NtExecutableResource.from(binary)
const icons = Data.IconFile.from(fs.readFileSync('BetterNotepad.ico'))
const [group] = Resource.IconGroupEntry.fromEntries(resources.entries)
Resource.IconGroupEntry.replaceIconsForResource(
  resources.entries,
  group.id,
  group.lang,
  icons.icons.map((icon) => icon.data),
)
resources.outputResource(binary)
fs.writeFileSync(executable, Buffer.from(binary.generate()))
fs.mkdirSync(appDir, { recursive: true })

const files = [
  'package.json',
  'index.html',
  'icon.png',
  'Hello.java',
  'ace',
  'node_modules/diff',
  'main.js',
  'preload.js',
  'workspace.cjs',
  'scan.cjs',
  'text-codec.cjs',
  'ui.js',
  'session.js',
  'commands.js',
  'code.js',
  'refactor.js',
  'extras.js',
  'productivity.js',
  'style.css',
  'refactor.css',
  'extras.css',
  'smoke-api.cjs',
  'smoke.js',
]
for (const file of files) fs.cpSync(file, path.join(appDir, file), { recursive: true })
for (const file of ['THIRD_PARTY_NOTICES.md', 'README.md', 'docs']) {
  fs.cpSync(file, path.join(output, file), { recursive: true })
}
fs.copyFileSync('LICENSE', path.join(appDir, 'LICENSE'))
fs.copyFileSync('LICENSE', path.join(output, 'BetterNotepad-LICENSE.txt'))
console.log(path.join(output, 'BetterNotepad.exe'))
