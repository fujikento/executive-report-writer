"use strict"
const fs=require("node:fs")
const path=require("node:path")
const {createHash}=require("node:crypto")
const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8")
const hashes=[]
const html=read("index.html").replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
  const body=read(file)
  if(/<\/script/i.test(body)) throw Error(file)
  hashes.push("'sha256-"+createHash("sha256").update(body.replace(/\r\n?/g,"\n")).digest("base64")+"'")
  return "<script>"+body+"</script>"
})
const licenses=["assets/OFL.txt","assets/ZenOldMincho-OFL.txt","assets/Lato-OFL.txt","assets/jsPDF-LICENSE.txt"].map(file=>read(file).replaceAll("&","&amp;").replaceAll("<","&lt;")).join("\n")
const output=html.replace("script-src 'self'","script-src "+hashes.join(" "))
  .replace("</main>",()=>'<details><summary>Licenses</summary><pre style="white-space:pre-wrap">'+licenses+"</pre></details></main>")
fs.writeFileSync(process.argv[2],output,{flag:"wx"})
