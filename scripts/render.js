"use strict"
globalThis.Render = (() => {
  const {check,headings,version,parse}=Standard
  const navy="#051C2C",blue="#003A70",ink="#1E242B",grey="#5B6770",line="#CAD5DE",pale="#EEF4F9"
  const pad=n=>String(n).padStart(2,"0")
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("")
  const hash=s=>digest(new TextEncoder().encode(s))

  function audit(boxes,w,h) {
    boxes.forEach((a,i)=>{
      check([a.x,a.y,a.w,a.h].every(Number.isFinite) && a.x>=0 && a.y>=0 && a.w>=0 && a.h>0 && a.x+a.w<=w+.01 && a.y+a.h<=h+.01,"用紙外の要素 "+a.tag)
      for(const b of boxes.slice(0,i)) {
        check(a.x+a.w<=b.x+.01 || b.x+b.w<=a.x+.01 || a.y+a.h<=b.y+.01 || b.y+b.h<=a.y+.01,"重なり "+a.tag+" / "+b.tag)
      }
    })
  }
  async function generate(raw,format) {
    const d=parse(raw)
    check(["a4","deck"].includes(format),"a4 または deck を選択してください。")
    check(jspdf.jsPDF.version==="4.2.1","PDFエンジンが異なります。")
    check(await hash("globalThis.ERWFonts="+JSON.stringify(ERWFonts)+"\n")==="7cf9c1d0670da78127b3d0187c9c379bd11140840e9cc0ec1901a1aaf3b107b9","フォントが一致しません。")
    const id=await hash(JSON.stringify([version,format,d]))
    const slide=format==="deck"
    const w=slide?960:595.28,h=slide?540:841.89
    const left=slide?50:42,width=w-2*left,bottom=h-(slide?51:62)
    const orientation=slide?"landscape":"portrait"
    const pdf=new jspdf.jsPDF({unit:"pt",format:[w,h],orientation,precision:3,putOnlyUsedFonts:true})
    pdf.setCreationDate("D:"+d.date.replaceAll("-","")+"000000+00'00'")
    pdf.setFileId(id.slice(0,32))
    pdf.setProperties({title:d.title,creator:"Executive Report Writer "+version})
    for(const [i,weight] of ["normal","bold"].entries()) {
      const file="BIZ-"+weight+".ttf"
      pdf.addFileToVFS(file,ERWFonts[i])
      pdf.addFont(file,"BIZ",weight)
    }
    const size=slide?14:10.5, small=slide?11:8.5
    const pages=[], seen=[]
    let page,y,chapter,section
    function font(pt,bold) {
      pdf.setFont("BIZ",bold?"bold":"normal").setFontSize(pt)
    }
    function wrap(value,max,pt,bold=false) {
      const result=[]
      let row=""
      font(pt,bold)
      for(const ch of value) {
        check(ch.length===1,"書体にない文字です "+ch+" を置き換えてください。")
        if(row && pdf.getTextWidth(row+ch)>max-.5) {
          let cut=row.length
          const word=row.match(/[A-Za-z0-9._-]+$/)
          if(word && word.index>0 && pdf.getTextWidth(word[0])<max*.8 && (/[A-Za-z0-9]/.test(ch) || d.metrics.some(m=>m.unit.startsWith(ch)))) cut=word.index
          if(/[、。！？」）】％,.:;!?%]/.test(ch) || /[「（【]$/.test(row)) cut=Math.max(1,cut-1)
          result.push(row.slice(0,cut).trimEnd())
          row=row.slice(cut).trimStart()
        }
        if(ch!==" " || row) row+=ch
      }
      if(row) result.push(row)
      return result
    }
    function text(value,x,top,max,pt=size,bold=false,color=ink,align="left",tag=chapter) {
      font(pt,bold)
      const actual=pdf.getTextWidth(value)
      check(actual<=max+.05,tag+" が長すぎます。短くしてください。")
      const glyphs=pdf.getFont().metadata
      for(const ch of value) check(ch.length===1 && glyphs.characterToGlyph(ch.charCodeAt(0))>0,"書体にない文字です "+ch+" を置き換えてください。")
      const pos=x+(align==="right"?max-actual:align==="center"?(max-actual)/2:0)
      page.boxes.push({tag,x:pos,y:top,w:actual,h:pt*1.1})
      pdf.setTextColor(color).text(value,pos,top+pt*.88)
    }
    function rule(top,color=line,thick=.65) {
      pdf.setDrawColor(color).setLineWidth(thick).line(left,top,left+width,top)
    }
    function fill(x,top,length,height,color) {
      pdf.setFillColor(color).rect(x,top,length,height,"F")
    }
    function start(name) {
      check(pages.length<40,"40ページを超えました。内容を分割してください。")
      if(pages.length) pdf.addPage([w,h],orientation)
      chapter=name
      page={chapter,boxes:[],sections:[]}
      pages.push(page)
      const top=slide?23:29
      rule(top,navy,2.5)
      text("EXECUTIVE REPORT    /    "+name,left,top+10,width*.63,small,true,blue)
      text(d.date+"   /   v"+version,left+width*.63,top+10,width*.37,small,false,grey,"right")
      y=top+(slide?43:39)
    }
    function space(required,repeat=false) {
      if(y+required<=bottom) return false
      start(chapter)
      if(repeat && section) {
        text(pad(section)+"   "+headings[section-1]+"（続き）",left,y,width,size,true,blue)
        y+=size*1.54+10
      }
      check(y+required<=bottom,"項目が長すぎます。"+headings[section-1]+" を分けてください。")
      return true
    }
    function heading(n,room=45) {
      const pt=slide?19:13
      space(pt+22+room)
      section=n
      seen.push(n)
      page.sections.push(n)
      text(pad(n),left,y,width*.08,pt,true,blue)
      const offset=slide?40:29
      text(headings[n-1],left+offset,y,width-offset,pt,true,navy)
      y+=pt+9
      rule(y,navy,.9)
      y+=12
    }
    function lines(value,pt=size,bold=false,color=ink) {
      const rows=wrap(value,width,pt,bold)
      for(const row of rows) {
        space(pt*1.54,true)
        text(row,left,y,width,pt,bold,color)
        y+=pt*1.54
      }
      y+=8
    }
    function table(labels,ratios,entries) {
      const pt=slide?13:9.6,dy=pt*1.47,gutter=slide?10:6
      const headerHeight=pt+15
      function header() {
        let x=left
        labels.forEach((label,i)=>{
          text(label,x+gutter,y+5,width*ratios[i]-2*gutter,pt,true,navy)
          x+=width*ratios[i]
        })
        y+=headerHeight
        rule(y,navy)
      }
      entries.forEach(([row,recommended],index)=>{
        const columns=row.map((field,i)=>wrap(field,width*ratios[i]-2*gutter,pt,i===0))
        const height=Math.max(...columns.map(col=>col.length))*dy+13
        const moved=space(height+headerHeight*(index===0?1:0),true)
        if(!index || moved) {
          check(y+height+headerHeight<=bottom,"表の行が長すぎます。短くしてください。")
          header()
        }
        if(recommended) {
          fill(left,y,width,height,pale)
          fill(left,y,2.5,height,blue)
        }
        let x=left
        columns.forEach((column,i)=>{
          column.forEach((row,j)=>text(row,x+gutter,y+7+j*dy,width*ratios[i]-2*gutter,pt,i===0,i===0?blue:ink))
          x+=width*ratios[i]
        })
        y+=height
        rule(y,index===entries.length-1?navy:line)
      })
      y+=19
    }

    function title() {
      const pt=slide?34:21
      if(slide) y+=64
      text("01    件名",left,y,width,small,true,blue)
      page.sections.push(1)
      seen.push(1)
      section=1
      y+=small+13
      check(wrap(d.title,width,pt,true).length===1,"件名は全角"+Math.floor(width/pt)+"文字以内の1行にしてください。")
      text(d.title,left,y,width,pt,true,navy)
      y+=pt*1.4+6
      text(d.team+"    /    "+d.audience,left,y,width,size,false,grey,"left","担当と提出先")
      y+=size*1.54+23
      if(slide) {
        fill(left,y,66,3,blue)
        y+=29
        check(wrap(d.decision.question,width,19,true).length<=3,"表紙の判断事項は3行以内です。")
        lines(d.decision.question,19,true,blue)
      }
    }
    function summary() {
      heading(2,120)
      const pt=slide?17:12
      const rows=wrap(d.conclusion,width-34,pt,true)
      check(rows.length<=(slide?4:5),"結論を短くし、詳細は保留詳細に移してください。")
      const height=rows.length*pt*1.55+21
      fill(left,y,width,height,pale)
      fill(left,y,3,height,blue)
      rows.forEach((s,i)=>text(s,left+17,y+11+i*pt*1.55,width-34,pt,true,navy))
      y+=height+20
      if(!d.metrics.length) {
        lines("主要指標　　数値の提示なし",small,false,grey)
        return
      }
      const column=width/d.metrics.length
      const block=slide?100:83
      space(block,true)
      rule(y,navy,1.25)
      d.metrics.forEach((m,i)=>{
        const x=left+i*column
        if(i) fill(x,y,.6,block,line)
        text(m.label,x+9,y+9,column-18,small,true,grey,"left","KPI名")
        text(String(m.value)+m.unit,x+9,y+(slide?29:25),column-18,slide?25:18,true,blue,"left","KPI値")
        const rows=wrap(m.source,column-18,small)
        check(rows.length<=2,"KPIの出所を2行以内にしてください。")
        rows.forEach((row,j)=>text(row,x+9,y+(slide?64:51)+j*small*1.38,column-18,small,false,grey))
      })
      y+=block
      rule(y)
      y+=23
    }
    function decision() {
      const q=d.decision
      heading(3,100)
      lines(q.question,size+1,true,navy)
      if(q.options.length) {
        lines("判断期限　"+q.deadline+"　　 推奨案　"+q.recommend,size,true,blue)
        table(["選択肢","利点","負担・制約","可逆性"],[.19,.30,.35,.16],q.options.map(o=>[[o.name,o.benefit,o.cost,o.reversible],o.name===q.recommend]))
      }
      lines("理由　"+q.reason)
      lines("見直す条件　"+q.exception)
    }
    function flow() {
      const gap=16,cell=(width-gap*(d.flow.length-1))/d.flow.length
      const pt=slide?13:9.6
      const rows=d.flow.map(label=>wrap(label,cell-14,pt,true))
      const count=Math.max(...rows.map(col=>col.length))
      check(count<=4,"工程名は4行以内にしてください。")
      const height=36+count*pt*1.5
      heading(4,height)
      rows.forEach((column,i)=>{
        const x=left+i*(cell+gap)
        const focus=i===rows.length-1
        fill(x,y,cell,height,focus?blue:pale)
        text("STEP "+pad(i+1),x+7,y+7,cell-14,small,true,focus?"#FFFFFF":blue,"center")
        column.forEach((row,j)=>text(row,x+7,y+25+j*pt*1.5,cell-14,pt,true,focus?"#FFFFFF":navy,"center"))
        if(!focus) text("→",x+cell,y+height/2-6,gap,11,true,blue,"center")
      })
      y+=height+24
    }
    function evidence() {
      heading(5,100)
      const values=d.chart.map(id=>d.metrics.find(m=>m.id===id))
      if(values.length) {
        const max=Math.max(...values.map(m=>m.value)) || 1
        const dy=slide?33:30
        space(36+dy*values.length,true)
        text("指標の比較　／　0 起点",left,y,width,small,true,grey)
        y+=small+15
        values.forEach((m,i)=>{
          const x=left+width*.31,length=width*.48*m.value/max
          text(m.label,left,y,width*.29,size,i===0,navy)
          if(length) {
            fill(x,y,length,size,i===0?blue:"#C2CBD4")
            page.boxes.push({x,y,w:length,h:size,tag:"bar"})
          }
          text(String(m.value)+m.unit,left+width*.81,y,width*.19,size,true,navy,"right")
          y+=dy
        })
        rule(y)
        y+=15
      }
      d.evidence.forEach((s,i)=>lines(pad(i+1)+"　"+s))
      y+=9
    }
    function risks() {
      heading(6,93)
      table(["リスク","対策","可逆性"],[.27,.56,.17],d.risks.map(r=>[[r.risk,r.response,r.reversible]]))
    }
    function next() {
      heading(7,93)
      table(["実施内容","担当","期限"],[.52,.27,.21],d.actions.map(a=>[[a.task,a.owner,a.due]]))
    }
    function notes() {
      for(const [i,field] of ["checks","details","editor"].entries()) {
        heading(i+8)
        if(i===2) check(wrap(d[field],width,size).length<=3,"編集メモは3行以内です。")
        lines(d[field])
        y+=10
      }
    }
    start(slide?"BRIEFING":"DECISION")
    title()
    if(slide) start("EXECUTIVE SUMMARY")
    summary()
    if(slide) {
      lines("判断事項　"+d.decision.question,size,true,navy)
      lines("期限　"+d.decision.deadline,size,false,blue)
      start("DECISION")
    }
    decision()
    start("PROCESS & EVIDENCE")
    flow()
    evidence()
    if(slide) start("EXECUTION")
    risks()
    if(!slide) start("FOLLOW THROUGH")
    next()
    if(slide) start("APPENDIX")
    notes()
    check(seen.join(",")==="1,2,3,4,5,6,7,8,9,10","必須項目の順序が不正です。")
    pages.forEach((p,i)=>{
      page=p
      pdf.setPage(i+1)
      rule(bottom+9)
      text("出所　"+d.source,left,bottom+18,width*.83,small,false,grey,"left","出所")
      text(pad(i+1)+"  /  "+pad(pages.length),left+width*.83,bottom+18,width*.17,small,true,navy,"right")
      audit(page.boxes,w,h)
    })
    const bytes=new Uint8Array(pdf.output("arraybuffer"))
    check(bytes.length>1000 && pdf.getNumberOfPages()===pages.length,"PDF生成に失敗しました。")
    return {bytes,proof:{version,format,id,sha256:await digest(bytes),pages:pages.map(p=>({chapter:p.chapter,sections:p.sections,boxes:p.boxes.length}))}}
  }
  return {generate,audit,hash,digest}
})()
