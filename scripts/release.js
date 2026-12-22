"use strict"
globalThis.Release = (() => {
  const expected = Object.freeze({
    proposal:"4a78c1b4ffe12182495eeb3fcb2bdd597da95f9be94106d7d94c644485a94bfc",
    a4:"71f745dfe57be2fa351df6753c6440fe624ca996a567c21f35d17ff739142afa",
    deck:"7312cf50baeb45ea4b83b8a92d12eb69960de49de6a1b2343976831a24904dfa"
  })
  const verified=new Set()
  async function issue(raw,format) {
    Standard.check(Standard.version==="3.3.0" && Object.hasOwn(expected,format),"版または形式が違います。")
    if(!verified.has(format)) {
      const control=await Render.generate(JSON.stringify(Standard.sample),format)
      Standard.check(control.proof.sha256===expected[format],"見本PDFが基準と一致しません。配布版を一式ご確認ください。")
      verified.add(format)
    }
    return Render.generate(raw,format)
  }
  return {issue,expected}
})()
