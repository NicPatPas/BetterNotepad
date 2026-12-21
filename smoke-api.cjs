const fs = require('node:fs'),
  p = require('node:path'),
  crypto = require('node:crypto')
module.exports = ({ app, known, folders, read, encode, api, window }) => ({
  fixture() {
    folders.add(__dirname)
    return __dirname
  },
  sample() {
    const path = p.join(__dirname, 'Hello.java')
    known.add(path)
    return path
  },

  testIO() {
    const path = p.join(app.getPath('temp'), crypto.randomUUID() + '.txt')
    known.add(path)
    try {
      for (const enc of ['UTF-8', 'UTF-8 BOM', 'UTF-16 LE', 'UTF-16 BE']) {
        const text = 'Grüße 🐈\r\nline'
        fs.writeFileSync(path, encode(text, enc))
        const data = read(path)
        if (data.text !== text || data.enc !== enc) throw Error(enc)
        api.save({ ...data, text: text + '!' })
        if (read(path).text !== text + '!') throw Error('save')
      }
    } finally {
      if (fs.existsSync(path)) fs.unlinkSync(path)
      known.delete(path)
    }
  },

  async capture(name) {
    if (!['editor', 'rename'].includes(name)) throw Error('Unknown screenshot')
    await window().webContents.capturePage()
    await new Promise((resolve) => setTimeout(resolve, 200))
    const image = await window().webContents.capturePage()
    fs.writeFileSync(p.join(app.getPath('temp'), name + '.png'), image.toPNG())
  },
  result(status) {
    fs.writeFileSync(p.join(app.getPath('temp'), 'betternotepad-test-status.txt'), status)
    app.exit()
  },
})
