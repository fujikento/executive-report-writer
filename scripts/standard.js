"use strict"
globalThis.Standard = (() => {
  const version = "3.2.0"
  const headings = ["件名","結論","ご判断・ご相談いただきたいこと","構造・全体像","理由・根拠","リスクと対策","次のアクション","確認したほうがよい点","保留詳細","編集メモ"]
  const sample = {
    version, date:"2026-12-21", team:"業務改革チーム", audience:"経営会議", title:"受注から出荷までを、{trial}に。",
    messages:["出荷までの時間を、{current}から{trial}へ。","承認待ちが、処理時間の{delay}を占めています。","毎週の点検で、確認漏れを防ぎます。","試行前に、対象金額と停止基準を決めます。"],
    conclusion:"一定額以下の注文は、担当者の承認だけで出荷する案です。上長の承認を待つ時間が減り、目標の{target}を下回る見込みです。",
    metrics:[
      {id:"current",label:"現行の処理日数",value:5.2,unit:"日",source:"受注台帳（前月）"},
      {id:"trial",label:"試行時の見込み",value:3.6,unit:"日",source:"工程別の試算"},
      {id:"target",label:"目標",value:4,unit:"日",source:"運用基準"},
      {id:"delay",label:"承認待ちの割合",value:58,unit:"%",source:"待ち時間の集計"}
    ],
    decision:{
      question:"国内の定型注文に絞り、来月から試行してよいですか？", deadline:"12月25日",
      options:[
        {name:"現行維持",benefit:"追加費用がかからない",cost:"承認待ちが残り、目標を上回る",reversible:"可逆"},
        {name:"承認の統合",benefit:"現行システムで目標達成を見込む",cost:"毎週の差し戻し点検が必要",reversible:"可逆"},
        {name:"システム刷新",benefit:"照合作業も自動化できる",cost:"開発費と移行期間は要確認",reversible:"一部不可逆"}
      ],
      recommend:"承認の統合",reason:"新たなシステムを購入せずに始められます。問題があれば従来の承認手順に戻せます。",exception:"差し戻しが増えて短縮効果が失われる場合は中止します。"
    },
    relation:"sequence",flow:["受注登録","金額と例外の照合","統合承認（一定額以下は担当承認）","出荷指示"],
    evidence:["前月の受注台帳をもとに、各工程の所要時間を集計しました。","定型注文で上長の承認を省くと、処理日数は{trial}になる見込みです。","高額注文と例外案件は現行の二重確認を続けます。"],
    chart:["current","trial","target"],
    risks:[{risk:"確認漏れ",response:"差し戻し率が停止基準に達したら、旧手順に戻します。",reversible:"可逆"},{risk:"高額注文の誤分類",response:"対象額を設定し、対象外の件数を照合します。",reversible:"可逆"}],
    actions:[{task:"対象となる注文を決める",owner:"経営会議",due:"12月25日"},{task:"新しい手順を各拠点に伝える",owner:"業務改革チーム",due:"12月末"},{task:"試行結果を報告する",owner:"営業責任者",due:"3月末"}],
    checks:"経営会議で承認額の上限を決めます。併せて、試行を中止する差し戻し率の基準も定めます。",details:"高額注文と例外案件は部長が承認します。定型注文の処理日数は、試行前の実績と比べます。",editor:"処理日数の見込みは工程別の試算です。試行後の実績と区別して示しました。",
    source:"架空の受注台帳・工程分析（説明用サンプル）"
  }

  function check(ok, message) {
    if (!ok) throw Error(message)
  }
  function parse(raw) {
    check(typeof raw==="string" && raw.length<=100000,"JSONは10万文字以内です。")
    const body = raw.trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i,"$1")
    let data
    try { data=JSON.parse(body) } catch { throw Error("JSONの括弧、引用符、カンマをご確認ください。") }
    const stack = []
    for (const [token] of body.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)) {
      if(token==="{") stack.push(new Set())
      else if(token==="}") stack.pop()
      else if(token.endsWith(":")) {
        const key=JSON.parse(token.slice(0,-1))
        const active=stack[stack.length-1]
        check(!active.has(key),key+" が重複しています。")
        active.add(key)
      }
    }
    return validate(data)
  }
  function validate(input) {
    function strict(value,model,path) {
      if(Array.isArray(model)) {
        check(Array.isArray(value) && value.length<=30,path+" は30件以内の配列です。")
        return value.map((row,i)=>strict(row,model[0],path+"["+i+"]"))
      }
      if(typeof model==="object") {
        check(value && typeof value==="object" && !Array.isArray(value),path+" の形式が違います。")
        for(const key of Object.keys(value)) check(Object.hasOwn(model,key),path+"."+key+" は未定義です。")
        return Object.fromEntries(Object.keys(model).map(key=>[key,strict(value[key],model[key],path+"."+key)]))
      }
      if(typeof model==="number") {
        check(Number.isFinite(value) && Math.abs(value)<1e10 && Number(value.toFixed(4))===value,path+" は絶対値100億未満、小数4桁以内の数値です。")
        return value
      }
      check(typeof value==="string" && value.trim(),path+" は必須です。不明なら「要確認」としてください。")
      const text=value.normalize("NFC").trim().replace(/[ \n\t\r]+/g," ")
      check(text.length<=800 && !/[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/.test(text),path+" の文字数または制御文字を確認してください。")
      return text
    }
    const data=strict(input,sample,"report")
    check(data.messages.length===4,"messages は4件の見出しを指定してください。")
    check(data.version===version,"この配布版は "+version+" 専用です。")
    check(/^\d{4}-\d\d-\d\d$/.test(data.date) && Number.isFinite(Date.parse(data.date)) && new Date(data.date).toISOString().startsWith(data.date),"date は実在する年月日 YYYY-MM-DD です。")
    const {metrics,decision,flow,chart,actions,risks,evidence}=data
    check(metrics.length<=4 && flow.length>=2 && flow.length<=6 && evidence.length>=1 && evidence.length<=3 && actions.length && risks.length,"KPI 0～4件、工程2～6件、根拠1～3件、リスク・アクション各1件以上が必要です。")
    const limits={sequence:[2,6],decision:[3,3],group:[3,5],change:[2,2]}
    check(Object.hasOwn(limits,data.relation),"relation は sequence / decision / group / change から指定します。")
    const [min,max]=limits[data.relation]
    check(flow.length>=min && flow.length<=max,"flow の項目数が "+data.relation+" と一致しません。")
    const byId=new Map()
    const labels=new Set()
    for(const m of metrics) {
      check(/^[a-z][a-z0-9_]{0,19}$/.test(m.id) && !byId.has(m.id) && !labels.has(m.label),"KPIのID・名称に重複または不正なIDがあります。")
      check(m.unit.length<=8 && !/[{}0-9]/.test(m.unit),"単位を確認してください。")
      byId.set(m.id,m)
      labels.add(m.label)
    }
    const options=decision.options
    check(options.length<=4 && options.length!==1 && new Set(options.map(o=>o.name)).size===options.length,"比較案は重複のない2～4件、報告のみなら0件です。")
    check(options.length ? options.some(o=>o.name===decision.recommend) && decision.question!=="なし（ご報告のみ）" : decision.recommend==="なし" && decision.deadline==="なし" && decision.question==="なし（ご報告のみ）","推奨案と選択肢または報告のみの表記を確認してください。")
    check(chart.length!==1 && chart.every(id=>byId.has(id) && byId.get(id).value>=0 && byId.get(id).unit===byId.get(chart[0]).unit) && new Set(chart).size===chart.length,"グラフは同じ単位の非負のKPIを重複なく2件以上指定するか、空配列にしてください。")
    function resolve(value,key) {
      if(Array.isArray(value)) return value.map(item=>resolve(item,key))
      if(typeof value==="object") return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,resolve(v,k)]))
      if(typeof value!=="string") return value
      if(["relation","id","unit","label","chart","name","recommend","source","date","deadline","due","version","team","audience"].includes(key)) {
        check(!/[{}]/.test(value),key+" ではKPI参照は使えません。")
        return value
      }
      for(const m of metrics) {
        const unit=m.unit.normalize("NFKC").replace(/[.*+?^$()|[\]{}\\]/g,"\\$&")
        const clean=value.normalize("NFKC").replace(/\d{1,2}月\d{1,2}日/g,"")
        check(!new RegExp("\\d\\s*"+unit).test(clean),key+" の数値は {"+m.id+"} などのKPI参照で指定してください。")
      }
      const result=value.replace(/\{([a-z0-9_]+)\}/g,(_,id)=>{
        check(byId.has(id),"未登録のKPIです "+id)
        const m=byId.get(id)
        return String(m.value)+m.unit
      })
      check(!/[{}]/.test(result),key+" のKPI参照が不正です。")
      return result
    }
    return resolve(data,"")
  }
  return {version,headings,sample,parse,check}
})()
