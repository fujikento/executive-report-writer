"use strict"
globalThis.Release = (() => {
  const expected = Object.freeze({
    proposal:"bcb7faebe63ad1686146579dc9551887295d918c49a5cc8dc7277649285875cf",
    a4:"315a48f37ff989c8da13dc7d629bc7643c3bcbcefcbd1176ed73f5050a463286",
    deck:"cbffe071d3503b3a7c08c8e09355fbfb8f6a81acdb496fc65b640b9d96c4bca4"
  })
  const verified=new Set()
  async function issue(raw,format) {
    Standard.check(Standard.version==="3.2.0" && Object.hasOwn(expected,format),"版または形式が違います。")
    if(!verified.has(format)) {
      const control=await Render.generate(JSON.stringify(Standard.sample),format)
      Standard.check(control.proof.sha256===expected[format],"見本PDFが基準と一致しません。配布版を一式ご確認ください。")
      verified.add(format)
    }
    return Render.generate(raw,format)
  }
  return {issue,expected}
})()
