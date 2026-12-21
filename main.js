const { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme } = require('electron')
const fs = require('fs'),
  p = require('path'),
  crypto = require('crypto')
const { encode, decode } = require('./text-codec.cjs')
const test = process.argv.includes('--smoke')
app.setName('BetterNotepad')
app.setAppUserModelId('BetterNotepad.Desktop')
// Existing profiles contain encrypted drafts and browser preferences.
const legacyProfile = p.join(app.getPath('appData'), 'Slate')
if (
  !test &&
  !app.commandLine.hasSwitch('user-data-dir') &&
  fs.existsSync(legacyProfile) &&
  !fs.existsSync(app.getPath('userData'))
)
  app.setPath('userData', legacyProfile)
nativeTheme.themeSource = 'dark'
let win,
  closing = false
const historyPath = p.join(app.getPath('userData'), 'recent.json')
let recent = []
try {
  recent = JSON.parse(fs.readFileSync(historyPath, 'utf8')).filter((x) => typeof x === 'string')
} catch {}
const known = new Set(recent),
  folders = new Set()
function remember(path) {
  recent = [path, ...recent.filter((x) => x !== path)].slice(0, 20)
  try {
    fs.mkdirSync(p.dirname(historyPath), { recursive: true })
    fs.writeFileSync(historyPath, JSON.stringify(recent))
  } catch {}
}
const digest = (b) => crypto.createHash('sha256').update(b).digest('hex')
function read(path) {
  if (!known.has(path)) throw Error('Open this file first')
  if (fs.statSync(path).size > 32 * 1024 * 1024) throw Error('File exceeds 32 MiB')
  const b = fs.readFileSync(path)
  const { text, enc } = decode(b)
  if (!test) remember(path)
  return { path, text, enc, hash: digest(b) }
}
function ask(message, buttons) {
  return dialog.showMessageBoxSync(win, {
    message,
    buttons,
    cancelId: buttons.length - 1,
    type: 'question',
    noLink: true,
  })
}
const api = {
  ...require('./workspace.cjs')(known, folders, test),
  ask,
  read,
  history(clear = false) {
    if (clear) {
      recent = []
      fs.writeFileSync(historyPath, '[]')
    }
    return recent
  },
  choose(folder) {
    let paths =
      dialog.showOpenDialogSync(win, {
        properties: folder ? ['openDirectory'] : ['openFile', 'multiSelections'],
      }) || []
    paths.forEach((x) => (folder ? folders : known).add(x))
    return paths
  },
  list(dir) {
    if (!folders.has(dir)) return []
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((x) => x.isDirectory() || x.isFile())
      .map((x) => {
        let path = p.join(dir, x.name),
          folder = x.isDirectory()
        ;(folder ? folders : known).add(path)
        return { path, folder, name: x.name }
      })
      .sort((a, b) => b.folder - a.folder || a.name.localeCompare(b.name))
  },
  save({ path, text, enc, hash, name, others }) {
    if (!path) {
      path = dialog.showSaveDialogSync(win, { defaultPath: name })
      if (!path) return
      if (others.some((x) => x.toLowerCase() === path.toLowerCase()))
        throw Error('Already open in another tab')
    } else {
      if (!known.has(path)) throw Error('Unknown file')
      if (
        (!fs.existsSync(path) || digest(fs.readFileSync(path)) !== hash) &&
        ask('The file changed on disk. Overwrite it?', ['Overwrite', 'Cancel'])
      )
        return
    }
    const b = encode(text, enc)
    const tmp = p.join(p.dirname(path), '.betternotepad-' + crypto.randomUUID() + '.tmp')
    fs.writeFileSync(tmp, b, { flag: 'wx' })
    try {
      fs.renameSync(tmp, path)
    } catch (e) {
      fs.unlinkSync(tmp)
      throw e
    }
    known.add(path)
    if (!test) remember(path)
    return { path, hash: digest(b) }
  },
  print() {
    win.webContents.print({})
  },
  quit() {
    closing = true
    win.close()
  },
}
if (test)
  Object.assign(
    api,
    require('./smoke-api.cjs')({ app, known, folders, read, encode, api, window: () => win }),
  )
ipcMain.handle('betternotepad', (_, key, ...args) => {
  if (Object.hasOwn(api, key)) return api[key](...args)
})
function commandLineFiles(args, cwd) {
  const paths = args
    .slice(app.isPackaged ? 1 : 2)
    .filter((arg) => !arg.startsWith('-'))
    .map((arg) => p.resolve(cwd, arg))
    .filter((path) => fs.statSync(path, { throwIfNoEntry: false })?.isFile())
  for (const path of paths) known.add(path)
  return paths
}
if (!test && !app.requestSingleInstanceLock()) app.quit()
else
  app.whenReady().then(() => {
    app.on('second-instance', (_, args, cwd) => {
      if (win.isMinimized()) win.restore()
      win.focus()
      const files = commandLineFiles(args, cwd)
      win.webContents.send('additional', files)
    })
    Menu.setApplicationMenu(null)
    win = new BrowserWindow({
      icon: p.join(__dirname, 'icon.png'),
      width: 1370,
      height: 890,
      minWidth: 750,
      minHeight: 460,
      show: !test,
      backgroundColor: '#101219',
      titleBarStyle: 'hidden',
      titleBarOverlay: { color: '#171a22', symbolColor: '#c9ccda', height: 39 },
      webPreferences: {
        preload: p.join(__dirname, 'preload.js'),
        sandbox: true,
        backgroundThrottling: !test,
      },
    })
    const wc = win.webContents
    wc.setWindowOpenHandler(() => ({ action: 'deny' }))
    wc.on('will-navigate', (e) => e.preventDefault())
    win.on('close', (e) => {
      if (!closing) {
        e.preventDefault()
        wc.send('close')
      }
    })
    const paths = commandLineFiles(process.argv, process.cwd())
    wc.once('did-finish-load', () =>
      wc.send('start', paths, test, test && process.argv.includes('--resume-test')),
    )
    win.loadFile('index.html')
  })
