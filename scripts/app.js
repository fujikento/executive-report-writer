"use strict"
const el=id=>document.getElementById(id)
let revision=0, currentURL=""
function statusText(message,state="ready") {
  el("status").textContent=message
  el("status").dataset.state=state
}
function reset() {
  revision++
  delete el("status").dataset.hash
  if(currentURL) URL.revokeObjectURL(currentURL)
  currentURL=""
  el("preview").removeAttribute("src")
  el("download").removeAttribute("href")
  el("preview").hidden=el("download").hidden=true
  el("empty").hidden=false
  statusText("入力の確認後にPDFを作成してください。")
}
async function create() {
  reset()
  const stamp=revision,format=el("format").value
  el("generate").disabled=true
  statusText("基準PDFと入力内容を確認中です。","checking")
  try {
    const {bytes,proof}=await Release.issue(el("input").value,format)
    if(stamp!==revision) return
    currentURL=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}))
    el("download").href=currentURL
    el("preview").src=currentURL+"#toolbar=0&navpanes=0&view=FitH"
    el("download").download="report-"+proof.version+"-"+format+"-"+proof.id.slice(0,10)+".pdf"
    el("preview").hidden=el("download").hidden=false
    el("empty").hidden=true
    el("status").dataset.hash=proof.sha256
    statusText("検査合格　全"+proof.pages.length+"ページ　／　照合番号 "+proof.sha256.slice(0,16),"passed")
  } catch(e) {
    if(stamp===revision) statusText(e.message,"error")
  } finally { el("generate").disabled=false }
}
el("input").oninput=el("format").onchange=reset
el("generate").onclick=create
el("load").onclick=()=>el("file").click()
el("file").onchange=async()=>{
  const file=el("file").files[0]
  if(!file) return
  reset()
  el("file").value=""
  if(file.size>400000) return statusText("ファイルが大きすぎます。","error")
  const stamp=revision
  const value=await file.text()
  if(stamp===revision) el("input").value=value
}
el("prompt").value=globalThis.ERWPrompt
el("copy").onclick=async()=>{
  try {
    await navigator.clipboard.writeText(el("prompt").value)
    el("copy").textContent="指示文をコピーしました"
  } catch {
    el("help").open=true
    el("prompt").select()
  }
}
function example() {
  if(el("input").value && el("input").value!==JSON.stringify(Standard.sample,null,2) && !confirm("入力中の内容を見本に置き換えますか？")) return
  el("input").value=JSON.stringify(Standard.sample,null,2)
  return create()
}
el("sample").onclick=example
if(["#proposal","#a4","#deck"].includes(location.hash)) {
  el("format").value=location.hash.slice(1)
  example()
}
