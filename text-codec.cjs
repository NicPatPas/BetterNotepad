function decode(b) {
  let enc = 'UTF-8'
  if (b[0] === 255 && b[1] === 254) enc = 'UTF-16 LE'
  else if (b[0] === 254 && b[1] === 255) enc = 'UTF-16 BE'
  else if (b.subarray(0, 3).toString('hex') === 'efbbbf') enc = 'UTF-8 BOM'
  let text = new TextDecoder(enc.startsWith('UTF-16') ? enc.replace(' ', '') : 'utf-8', {
    fatal: true,
  }).decode(b)
  if (text.includes('\0')) throw Error('Binary data detected')
  return { text, enc }
}
function encode(text, enc) {
  if (enc.startsWith('UTF-16')) {
    let b = Buffer.from('\ufeff' + text, 'utf16le')
    return enc.endsWith('BE') ? b.swap16() : b
  }
  return Buffer.from((enc === 'UTF-8 BOM' ? '\ufeff' : '') + text)
}

module.exports = { decode, encode }
