"use strict"
globalThis.Release = (() => {
  const expected = Object.freeze({
    a4:"59cf487f90db9deccbad7d6fb8a4a8caf346974fb4743f729c418f8b5bfa2ba5",
    deck:"3d087e42dd96cc361fdae48aa3d8fa61f273ffbcba62f6c408118f5f5cf633f1"
  })
  const verified=new Set()
  async function issue(raw,format) {
    Standard.check(Standard.version==="3.0.0" && Object.hasOwn(expected,format),"版または形式が違います。")
    if(!verified.has(format)) {
      const control=await Render.generate(JSON.stringify(Standard.sample),format)
      Standard.check(control.proof.sha256===expected[format],"見本PDFが基準と一致しません。配布版を一式ご確認ください。")
      verified.add(format)
    }
    return Render.generate(raw,format)
  }
  return {issue,expected}
})()
