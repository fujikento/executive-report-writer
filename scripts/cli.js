"use strict"
const fs=require("node:fs")
globalThis.jspdf=require("../assets/jspdf.umd.min.js")
require("../assets/fonts")
require("../assets/cover")
require("./standard")
require("./render")
require("./release")

async function main() {
  const [input,format,out]=process.argv.slice(2)
  Standard.check(input && out && out.endsWith(".pdf"),"node scripts/cli.js input.json proposal|a4|deck output.pdf")
  const raw=fs.readFileSync(input==="-"?0:input,"utf8")
  const result=await Release.issue(raw,format)
  fs.writeFileSync(out,result.bytes,{flag:"wx"})
  console.log(JSON.stringify(result.proof,null,2))
}
main().catch(e=>{
  console.error(e.message)
  process.exitCode=1
})
