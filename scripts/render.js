"use strict"
globalThis.Render = (() => {
  const {check,headings,version,parse}=Standard
  const navy="#0C2A3C",blue="#00665F",ink="#132F40",grey="#405B64",line="#B5C4C1",pale="#E5F0EB"
  const paper="#FAF9F4",gold="#9C5A17",honey="#F6D28C",white="#FFFFFF",serif="serif"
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
    check(["a4","deck","proposal"].includes(format),"a4 または deck を選択してください。")
    check(jspdf.jsPDF.version==="4.2.1","PDFエンジンが異なります。")
    check(await hash("globalThis.ERWFonts="+JSON.stringify(ERWFonts)+"\n")==="1465848feb46371cf790e9d8f3396483a90d2ac0e3833888a61bcdf308d78d60","フォントが一致しません。")
    const id=await hash(JSON.stringify([version,format,d]))
    const slide=format!=="a4"
    const w=slide?1080:595.28,h=slide?(format==="proposal"?675:607.5):841.89
    const left=slide?52:38,width=w-2*left,bottom=h-(slide?63:52)
    const orientation=slide?"landscape":"portrait"
    const pdf=new jspdf.jsPDF({unit:"pt",format:[w,h],orientation,precision:3,putOnlyUsedFonts:true})
    pdf.setCreationDate("D:"+d.date.replaceAll("-","")+"000000+00'00'")
    pdf.setFileId(id.slice(0,32))
    pdf.setProperties({title:d.title,creator:"Executive Report Writer "+version})
    for(const [i,weight] of ["normal","bold","serif"].entries()) {
      const file="BIZ-"+weight+".ttf"
      pdf.addFileToVFS(file,ERWFonts[i])
      pdf.addFont(file,i===2?"Shippori":"BIZ",i===2?"normal":weight)
    }
    const size=slide?14:10.5,small=slide?11:8.5
    const pages=[], seen=[]
    let page,y,chapter,section
    function font(pt,bold) {
      pdf.setFont(bold===serif?"Shippori":"BIZ",bold===true?"bold":"normal").setFontSize(pt)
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
      fill(0,0,w,h,paper)
      const cover=pages.length===1
      if(cover) {
        pdf.addImage(ERWCover,"JPEG",0,0,w,w/3)
        fill(0,0,w,slide?52:35,navy)
      }
      const top=slide?19:12
      const color=cover?white:navy
      const mast=slide?15:9.5
      text("E X E C U T I V E    R E P O R T",left,top,width*.32,mast,serif,color)
      const offset=slide?291:190
      fill(left+offset-15,top+1,.7,mast,line)
      text(name,left+offset,top+2,width*.34,small,false,color)
      text(d.date.replaceAll("-","."),left+width*.67,top+2,width*.22,small,false,color,"right")
      rule(slide?52:35,cover?"#65828A":"#91A8A7",.75)
      y=slide?74:51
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
      const pt=slide?18:13
      space(pt+22+room)
      section=n
      seen.push(n)
      page.sections.push(n)
      text(pad(n),left,y,width*.08,pt,serif,gold)
      const offset=slide?40:29
      text(headings[n-1],left+offset,y,width-offset,pt,serif,navy)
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
      const pt=slide?14:9.6,dy=pt*1.50,gutter=slide?10:6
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
        const height=Math.max(...columns.map(col=>col.length))*dy+(slide?20:13)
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
          column.forEach((row,j)=>text(row,x+gutter,y+(slide?10:7)+j*dy,width*ratios[i]-2*gutter,pt,i===0,i===0?navy:ink))
          x+=width*ratios[i]
        })
        y+=height
        rule(y,index===entries.length-1?navy:line)
      })
      y+=19
    }

    function accent(value,x,top,max,pt,base=navy,focus=gold) {
      font(pt,serif)
      check(pdf.getTextWidth(value)<=max+.02,"見出しを短くしてください。")
      let cursor=x
      for(const part of value.split(/([0-9][\d,.]*[%日円件倍人社年月時間分億万]*)/).filter(Boolean)) {
        text(part,cursor,top,max-(cursor-x),pt,serif,/^\d/.test(part)?focus:base)
        cursor+=pdf.getTextWidth(part)
      }
    }
    function headline(value) {
      const pt=slide?28:17
      const rows=wrap(value,width,pt,serif)
      check(rows.length<=2,"見出しを2行以内にしてください。")
      for(const row of rows) {
        accent(row,left,y,width,pt)
        y+=pt*1.38
      }
      y+=13
    }
    function title() {
      page.sections.push(1)
      seen.push(1)
      section=1
      const pt=slide?39:20
      check(wrap(d.title,width,slide?39:21,serif).length===1,"件名は全角24文字以内の1行にしてください。")
      text("01   件名    /    "+d.team+"　 "+d.audience,left,y,width*.63,small,true,honey,"left","担当と提出先")
      const breaks=d.title.split(/(?<=、)/)
      const canSplit=breaks.length===2 && breaks.every(t=>t.length>2 && wrap(t,width*.56,pt,serif).length===1)
      const rows=canSplit?breaks:wrap(d.title,width*.56,pt,serif)
      check(rows.length===1 || rows[1].length>2,"件名の末尾が短くなります。読点の位置か表現を調整してください。")
      check(rows.length<=2,"件名を短くしてください。")
      y+=slide?36:20
      for(const row of rows) {
        const scale=/^\d/.test(row) && wrap(row,width*.56,pt*1.25,serif).length===1?1.25:1
        accent(row,left,y,width*.56,pt*scale,white,honey)
        y+=pt*scale*1.4
      }
      if(slide) {
        y+=16
        const summary=wrap(d.decision.question,width*.56,16,true)
        check(summary.length<=3,"表紙の判断事項は3行以内です。")
        for(const row of summary) {
          text(row,left,y,width*.56,16,true,white)
          y+=25
        }
      }
      y=w/3+(slide?(format==="proposal"?27:12):15)
      if(slide) {
        const steps=d.actions.slice(0,3)
        const cell=width/steps.length
        steps.forEach((a,i)=>{
          const x=left+i*cell
          const room=cell-68
          text(pad(i+1),x,y,44,24,serif,gold)
          const rows=wrap(a.task,room,16,serif)
          check(rows.length<=2,"最初の3件の作業名を短くしてください。")
          rows.forEach((s,j)=>text(s,x+44,y+1+j*21,room,16,serif,navy))
          const info=a.owner+"　／　"+a.due
          text(info,x+44,y+51,room,12,false,grey,"left","表紙の担当・期限")
          if(i) fill(x-15,y,.6,69,line)
        })
        y+=format==="proposal"?92:75
        rule(y)
        y+=12
        if(d.metrics.length) strip(false)
        else lines(d.messages[0],17,serif,blue)
      }
    }
    function strip(dark) {
      const col=width/d.metrics.length
      const height=slide?(dark?124:76):77
      space(height,true)
      if(dark) fill(left,y,width,height,navy)
      d.metrics.forEach((m,i)=>{
        const x=left+i*col
        const dx=slide?17:9
        const num=slide?(dark?36:30):19
        if(i) fill(x,y+10,.7,height-20,dark?"#4C6874":line)
        text(m.label,x+dx,y+(dark?13:4),col-2*dx,small,true,dark?white:navy,"left","KPI名")
        const value=String(m.value)
        font(num,serif)
        const length=pdf.getTextWidth(value)
        const at=y+(slide?(dark?38:24):25)
        const color=dark?(i===1?honey:white):(i===1?gold:navy)
        text(value,x+dx,at,col-2*dx,num,serif,color,"left","KPI値")
        text(m.unit,x+dx+length+3,at+num*.88-size*.88,col-2*dx-length-3,size,serif,color,"left","KPI単位")
        if(dark) {
          const rows=wrap(m.source,col-2*dx,small)
          check(rows.length<=2,"KPIの出所を2行以内にしてください。")
          rows.forEach((row,j)=>text(row,x+dx,y+(slide?85:50)+j*small*1.3,col-2*dx,small,false,"#DAE8E7"))
        }
      })
      y+=height
      if(dark) y+=slide?26:20
    }
    function summary() {
      headline(d.messages[0])
      heading(2,125)
      const pt=slide?15:11
      const rows=wrap(d.conclusion,width,pt)
      check(rows.length<=(slide?4:5),"結論を短くしてください。")
      lines(d.conclusion,pt)
      y+=6
      if(d.metrics.length) strip(true)
      else lines("主要指標　数値の提示なし",small,false,grey)
      if(slide) {
        const panels=[["判断事項",d.decision.question],["判断期限",d.decision.deadline]]
        space(103,true)
        panels.forEach(([label,value],i)=>{
          const x=left+width*i*.68
          const room=width*(i?.32:.68)-32
          text(label,x,y,room,15,serif,blue)
          const rows=wrap(value,room,16,true)
          check(rows.length<=3,"判断事項を短くしてください。")
          rows.forEach((row,j)=>text(row,x,y+27+j*23,room,16,true,navy))
          if(i) fill(x-20,y,.7,77,line)
        })
        y+=100
        const caveat="判断を見直す条件　　"+d.decision.exception
        if(y+47<=bottom && wrap(caveat,width-40,14).length===1) {
          fill(left,y,width,47,pale)
          text(caveat,left+20,y+15,width-40,14,true,blue)
          y+=47
        }
      }
    }
    function decision() {
      const q=d.decision
      if(slide) headline(q.question)
      heading(3,100)
      if(!slide) lines(q.question,size+1,true,navy)
      if(q.options.length) {
        lines("判断期限　"+q.deadline+"　　 推奨案　"+q.recommend,size,true,blue)
        table(["選択肢","利点","負担・制約","可逆性"],[.19,.30,.35,.16],q.options.map(o=>[[o.name,o.benefit,o.cost,o.reversible],o.name===q.recommend]))
      }
      if(slide) {
        const blocks=[["推奨する理由",q.reason],["判断を見直す条件",q.exception]]
        const room=width/2-49
        const cells=blocks.map(([,s])=>wrap(s,room,14))
        const height=70+Math.max(...cells.map(c=>c.length))*22
        space(height,true)
        blocks.forEach(([label],i)=>{
          const x=left+width/2*i
          fill(x,y,width/2-9,height,i?pale:navy)
          text(label,x+20,y+14,room,18,serif,i?blue:honey)
          cells[i].forEach((row,j)=>text(row,x+20,y+50+j*22,room,14,false,i?ink:white))
        })
        y+=height+9
      } else {
        lines("理由　"+q.reason)
        lines("見直す条件　"+q.exception)
      }
    }
    function flow() {
      const gap=slide?22:15,cell=(width-gap*(d.flow.length-1))/d.flow.length
      const pt=slide?15:9.5
      const rows=d.flow.map(label=>{
        const cols=wrap(label,cell-14,pt,serif)
        const parts=label.split(/(?=（)/)
        if(cols.length>1 && parts.length===2) {
          const split=parts.flatMap(part=>wrap(part,cell-14,pt,serif))
          if(split.length===3 && split[2].length<=3 && parts[1].includes("は")) {
            const pivot=parts[1].indexOf("は")+1
            return [parts[0],parts[1].slice(0,pivot),parts[1].slice(pivot)]
          }
          return split
        }
        return cols
      })
      const count=Math.max(...rows.map(col=>col.length))
      check(count<=4,"工程名は4行以内にしてください。")
      const height=(slide?59:37)+count*pt*1.48
      heading(4,height)
      fill(left,y,width,height,navy)
      rows.forEach((column,i)=>{
        const x=left+i*(cell+gap)
        text("STEP  "+pad(i+1),x+7,y+(slide?14:8),cell-14,small,true,honey,"center")
        column.forEach((row,j)=>text(row,x+7,y+(slide?38:25)+j*pt*1.48,cell-14,pt,serif,white,"center"))
        if(i<rows.length-1) text("→",x+cell,y+height/2-6,gap,slide?17:11,true,honey,"center")
      })
      y+=height+24
    }
    function evidence() {
      const values=d.chart.map(id=>d.metrics.find(m=>m.id===id))
      const paired=slide && values.length && d.evidence.every(s=>wrap(s,width*.45-44,size).length<=2)
      const span=paired?width*.51:width
      const dy=slide?38:29
      const spanHeight=40+dy*values.length
      const notesHeight=d.evidence.reduce((count,s)=>count+wrap(s,width*.45-44,size).length*22+17,0)
      heading(5,Math.max(spanHeight,paired?notesHeight:0))
      const top=y
      if(values.length) {
        const max=Math.max(...values.map(m=>m.value)) || 1
        text("指標の比較　／　0 起点",left,y,span,small,true,grey)
        y+=small+16
        values.forEach((m,i)=>{
          const x=left+span*.33,length=span*.46*m.value/max
          text(m.label,left,y,span*.31,size,i===0,navy)
          if(length) {
            fill(x,y,length,size,i===0?"#B77A35":blue)
            page.boxes.push({x,y,w:length,h:size,tag:"bar"})
          }
          text(String(m.value)+m.unit,left+span*.80,y,span*.2,size,true,navy,"right")
          y+=dy
        })
      }
      if(paired) {
        let pos=top
        const x=left+width*.55
        d.evidence.forEach((entry,i)=>{
          text(pad(i+1),x,pos,36,16,serif,gold)
          wrap(entry,width*.45-44,size).forEach(row=>{
            text(row,x+44,pos,width*.45-44,size)
            pos+=22
          })
          pos+=17
        })
        y=Math.max(y,pos)
      } else d.evidence.forEach((s,i)=>lines(pad(i+1)+"　"+s))
      y+=10
    }
    function risks() {
      heading(6,93)
      table(["リスク","対策","可逆性"],[.27,.56,.17],d.risks.map(r=>[[r.risk,r.response,r.reversible]]))
    }
    function next() {
      heading(7,93)
      if(slide && d.actions.length<=4 && d.actions.every(a=>wrap(a.task,width*.46,size,true).length===1 && wrap(a.owner,width*.24,size).length===1 && wrap(a.due,width*.17,size,true).length===1)) {
        space(d.actions.length*47,true)
        d.actions.forEach((a,i)=>{
          const track=left+width*.2
          const last=i===d.actions.length-1
          if(last) fill(left,y,width,47,pale)
          fill(track,y,.8,47,"#7A9697")
          fill(track-3,y+20,7,7,last?blue:gold)
          text(a.due,left+10,y+15,width*.17,size,true,last?blue:navy)
          text(a.task,track+22,y+15,width*.46,size,true,navy)
          text(a.owner,left+width*.74,y+15,width*.24,size,false,grey,"right")
          y+=47
          rule(y)
        })
        y+=16
      } else table(["実施内容","担当","期限"],[.52,.27,.21],d.actions.map(a=>[[a.task,a.owner,a.due]]))
    }
    function notes() {
      const pair=["checks","details"].map(key=>wrap(d[key],width/2-55,15))
      if(slide && pair.every(col=>col.length<=6)) {
        const height=95+Math.max(...pair.map(col=>col.length))*25
        space(height+18)
        pair.forEach((col,i)=>{
          const x=left+width/2*i, n=8+i
          section=n
          seen.push(n)
          page.sections.push(n)
          fill(x,y,width/2-10,height,i?pale:navy)
          text(pad(n)+"   "+headings[n-1],x+22,y+20,width/2-55,19,serif,i?blue:honey)
          col.forEach((row,j)=>text(row,x+22,y+65+j*25,width/2-55,15,false,i?navy:white))
        })
        y+=height+28
        heading(10,78)
        check(wrap(d.editor,width,size).length<=3,"編集メモは3行以内です。")
        lines(d.editor)
        return
      }
      for(const [i,field] of ["checks","details","editor"].entries()) {
        heading(i+8)
        if(i===2) check(wrap(d[field],width,size).length<=3,"編集メモは3行以内です。")
        lines(d[field])
        y+=10
      }
    }
    start(slide?"ご提案の概要":"ご判断のお願い")
    title()
    if(slide) start("結論と主要指標")
    summary()
    if(slide) start("選択肢の比較")
    decision()
    start("業務の流れと根拠")
    headline(d.messages[1])
    flow()
    evidence()
    if(slide) {
      start("実施計画")
      headline(d.messages[2])
    }
    risks()
    if(!slide) start("実施計画と補足")
    if(!slide) headline(d.messages[2])
    next()
    if(slide) {
      start("確認事項と補足")
      headline(d.messages[3])
    }
    notes()
    check(seen.join(",")==="1,2,3,4,5,6,7,8,9,10","必須項目の順序が不正です。")
    pages.forEach((p,i)=>{
      page=p
      pdf.setPage(i+1)
      const cover=i===0
      const top=slide?18:11
      const count=slide?15:10
      text(pad(i+1)+"  /  "+pad(pages.length),left+width*.90,top,width*.1,count,serif,cover?honey:gold,"right")
      rule(bottom+7,"#8DA6A5")
      const action=d.actions[0]
      const footer=["",d.messages[0],d.decision.reason,d.decision.exception,d.messages[1],d.decision.reason,d.decision.exception,d.decision.question,d.messages[3],d.messages[3],"次のアクション　　"+action.task+"　／　"+action.owner+"　／　"+action.due]
      const key=footer[p.sections.at(-1)] || d.title
      const takeaway=wrap(key,width,small+1,true).length===1?key:d.title
      text(takeaway,left,bottom+14,width,small+1,true,blue)
      text("出所　"+d.source,left,bottom+(slide?35:29),width*.82,small,false,grey,"left","出所")
      text("ERW   /   "+version,left+width*.82,bottom+(slide?35:29),width*.18,small,false,grey,"right")
      audit(page.boxes,w,h)
    })
    const bytes=new Uint8Array(pdf.output("arraybuffer"))
    check(bytes.length>1000 && pdf.getNumberOfPages()===pages.length,"PDF生成に失敗しました。")
    return {bytes,proof:{version,format,id,sha256:await digest(bytes),pages:pages.map(p=>({chapter:p.chapter,sections:p.sections,boxes:p.boxes.length}))}}
  }
  return {generate,audit,hash,digest}
})()
