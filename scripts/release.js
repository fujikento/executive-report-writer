"use strict"
globalThis.Release = (() => {
  const expected = Object.freeze({
    proposal:"8b64574505e691ba20d57d6356ff059efa46776dde208f8f075543d63b67b473",
    a4:"051e2402be84e67c02bcaef1dc9fdd10b297f601b41afda81536a39b6a3de54b",
    deck:"48f0347fd4dd7a618527910a382e0b7fe630253f64a1c7542dda860132afff2b"
  })
  const verified=new Set()
  async function issue(raw,format) {
    Standard.check(Standard.version==="3.1.0" && Object.hasOwn(expected,format),"版または形式が違います。")
    if(!verified.has(format)) {
      const control=await Render.generate(JSON.stringify(Standard.sample),format)
      Standard.check(control.proof.sha256===expected[format],"見本PDFが基準と一致しません。配布版を一式ご確認ください。")
      verified.add(format)
    }
    return Render.generate(raw,format)
  }
  return {issue,expected}
})()
