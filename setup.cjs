const fs = require('node:fs')
fs.cpSync('node_modules/ace-builds/src-min-noconflict', 'ace', { recursive: true })
fs.copyFileSync('node_modules/ace-builds/LICENSE', 'ace/LICENSE')
