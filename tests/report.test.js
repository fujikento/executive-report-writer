"use strict"
const {test}=require("node:test")
const assert=require("node:assert/strict")
const fs=require("node:fs")
const path=require("node:path")
const {createHash}=require("node:crypto")
const read=name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8")
globalThis.jspdf=require("../assets/jspdf.umd.min.js")
require("../assets/fonts")
require("../assets/cover")
require("../scripts/standard")
require("../scripts/render")
require("../scripts/release")
require("../scripts/prompt")
const raw=read("examples/report.json")
function changed(modify) {
  const d=JSON.parse(raw)
  modify(d)
  return JSON.stringify(d)
}
function reverse(data) {
  if(Array.isArray(data)) return data.map(reverse)
  if(data && typeof data==="object") return Object.fromEntries(Object.entries(data).reverse().map(([k,v])=>[k,reverse(v)]))
  return data
}
test("short instructions, sample, prompt and renderer share one contract",()=>{
  assert.equal(ERWPrompt,read("templates/custom-instructions-compact.md"))
  assert.ok(ERWPrompt.length<=1500)
  assert.deepEqual(Standard.sample,JSON.parse(raw))
  const shape=v=>Array.isArray(v)?"array":typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,f])=>[k,shape(f)])):typeof v
  const compact=JSON.parse(ERWPrompt.split("\n").find(l=>l.startsWith("{")))
  assert.deepEqual(shape(compact),shape(Standard.sample))
  for(const key of ["metrics","risks","actions"]) assert.deepEqual(shape(compact[key][0]),shape(Standard.sample[key][0]))
  assert.deepEqual(shape(compact.decision.options[0]),shape(Standard.sample.decision.options[0]))
  assert.equal(compact.version,Standard.version)
  let last=-1
  for(const field of Standard.headings) {
    const i=ERWPrompt.indexOf(field,last+1)
    assert.ok(i>last,field)
    last=i
  }
})
for(const format of ["proposal","a4","deck"]) {
  test(format+" produces identical PDF bytes for file, reordered and fenced JSON",async()=>{
    const original=await Release.issue(raw,format)
    assert.equal(original.proof.pages.length,format==="a4"?3:6)
    const layout=format==="a4"?[[1,2,3],[4,5,6],[7,8,9,10]]:[[1],[2],[3],[4,5],[6,7],[8,9,10]]
    assert.deepEqual(original.proof.pages.map(p=>p.sections),layout)
    assert.doesNotMatch(Buffer.from(original.bytes).toString("latin1"),/\/Subtype\s*\/Image\b/)
    assert.ok(original.proof.pages.every(p=>p.smallest>=Render.typeScale[format].caption))
    assert.deepEqual(original.proof.pages.flatMap(p=>p.sections),[1,2,3,4,5,6,7,8,9,10])
    assert.equal(createHash("sha256").update(original.bytes).digest("hex"),Release.expected[format])
    for(const input of [JSON.stringify(reverse(JSON.parse(raw))),"\x60\x60\x60json\n"+raw+"\x60\x60\x60"]) {
      const result=await Release.issue(input,format)
      assert.ok(Buffer.from(result.bytes).equals(Buffer.from(original.bytes)))
    }
  })
}
test("a title that used to leave a two-character tail fits in two balanced lines",async()=>{
  const r=await Render.generate(changed(d=>d.title="出荷までの時間を短くする計画です"),"proposal")
  assert.equal(r.proof.pages.length,6)
})
test("the proposal type hierarchy keeps a 14pt floor and an 18pt reading size",()=>{
  const {proposal,deck,a4}=Render.typeScale
  assert.ok(proposal.caption>=14 && proposal.table>=17 && proposal.body>=18)
  assert.ok(proposal.headline>=35 && proposal.cover>proposal.headline)
  assert.ok(deck.body>=17 && a4.body>=12)
})
test("all required fields are enforced",()=>{
  for(const key of Object.keys(Standard.sample)) {
    assert.throws(()=>Standard.parse(changed(d=>{ delete d[key] })),/必須|配列|形式/)
  }
})
test("duplicate keys are rejected even if escaped",()=>{
  assert.throws(()=>Standard.parse(raw.replace("{",'{ "ver\\u0073ion":"3.0.0",')),/重複/)
})
for(const [name,edit,pattern] of [
  ["brand override",d=>d.css="color:red",/未定義/],
  ["old version",d=>d.version="2",/専用/],
  ["date",d=>d.date="2025-02-29",/年月日/],
  ["invalid KPI",d=>d.metrics[0].value="5.2",/小数/],
  ["conflicting value",d=>d.conclusion="見込みは９９日です。",/KPI参照/],
  ["unknown reference",d=>d.conclusion="{missing}",/未登録/],
  ["duplicate KPI",d=>d.metrics[1].id="current",/重複/],
  ["mismatched units",d=>d.chart.push("delay"),/グラフ/],
  ["negative bar",d=>d.metrics[1].value=-2,/グラフ/],
  ["unknown recommendation",d=>d.decision.recommend="案外",/推奨案/],
  ["no actions",d=>d.actions=[],/アクション/]
]) test(name,()=>assert.throws(()=>Standard.parse(changed(edit)),pattern))
for(const [name,edit,pattern] of [
  ["long subject",d=>d.title="表".repeat(28),/件名/],
  ["long flow",d=>d.flow[1]="照合".repeat(60),/工程名/],
  ["missing glyph",d=>d.details="💡",/書体/],
  ["long memo",d=>d.editor="字".repeat(200),/編集メモ/],
  ["oversized row",d=>d.actions[0].due="日".repeat(780),/長すぎ/]
]) test(name,async()=>assert.rejects(Render.generate(changed(edit),"a4"),pattern))
test("geometry checks reject collisions and page overflow",()=>{
  const box={x:10,y:10,w:20,h:20,tag:"label"}
  assert.throws(()=>Render.audit([box,box],100,100),/重なり/)
  assert.throws(()=>Render.audit([box],20,20),/用紙外/)
})
test("an altered font cannot silently fall back",async()=>{
  const original=ERWFonts[0]
  try {
    ERWFonts[0]=""
    await assert.rejects(Render.generate(raw,"a4"),/フォント/)
  } finally { ERWFonts[0]=original }
})
test("long tables paginate with all numbered sections",async()=>{
  const r=await Release.issue(changed(d=>d.actions=Array.from({length:30},(_,i)=>({...d.actions[0],task:"手順 "+i+" の確認"}))),"a4")
  assert.ok(r.proof.pages.length>3)
  assert.deepEqual(r.proof.pages.flatMap(p=>p.sections),[1,2,3,4,5,6,7,8,9,10])
})
test("informational report with no figures invents no metrics",async()=>{
  const r=await Release.issue(changed(d=>{
    d.title="対象範囲の確認結果"
    d.messages=["対象範囲を確認しました。","経緯を報告します。","対応を進めます。","次回確認します。"]
    d.metrics=[]
    d.chart=[]
    d.evidence=["担当者の報告を確認しました。"]
    d.conclusion="確認済みです。"
    Object.assign(d.decision,{question:"なし（ご報告のみ）",options:[],recommend:"なし",deadline:"なし"})
  }),"deck")
  assert.equal(r.proof.pages.length,6)
  assert.notEqual(r.proof.sha256,Release.expected.deck)
})

for(const [relation,flow] of [
  ["decision",["金額は上限以内ですか？","担当者が承認","上長が確認"]],
  ["group",["審査体制","営業部門","経理部門","管理部門"]],
  ["change",["二段階の承認","担当者のみで承認"]]
]) {
  test("draw "+relation+" with legible labels in all formats",async()=>{
    for(const format of ["proposal","deck","a4"]) {
      const result=await Release.issue(changed(d=>Object.assign(d,{flow,relation})),format)
      assert.equal(result.proof.relation,relation)
      assert.ok(result.proof.pages.every(p=>p.smallest>=Render.typeScale[format].caption))
      assert.deepEqual(result.proof.pages.flatMap(p=>p.sections),[1,2,3,4,5,6,7,8,9,10])
      assert.notEqual(result.proof.sha256,Release.expected[format])
    }
  })
}
test("reject a decision without two outcomes",()=>{
  assert.throws(()=>Standard.parse(changed(d=>{d.relation="decision";d.flow=["対象ですか？","承認"]})),/flow/)
})
