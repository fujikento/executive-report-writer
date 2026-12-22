"use strict"
globalThis.Render = (() => {
  const {check,headings,version,parse}=Standard
  const navy="#081D3C",blue="#0C57CC",ink="#172B46",grey="#50627A",line="#C8D3E0",pale="#EAF2FF"
  const alternate="#185FBF",honey="#75D9FF",white="#FFFFFF",display="display"
  const pad=n=>String(n).padStart(2,"0")
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("")
  const hash=s=>digest(new TextEncoder().encode(s))

  const typeScale=Object.freeze({
    proposal:{cover:46,headline:35,section:23,body:18,table:17,caption:14,metric:46},
    deck:{cover:44,headline:33,section:21,body:17,table:16,caption:13,metric:42},
    a4:{cover:22,headline:20,section:15,body:12,table:11.25,caption:10,metric:23}
  })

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
    check(await hash("globalThis.ERWFonts="+JSON.stringify(ERWFonts)+"\n")==="8f9751ae6a30df0e2d58523bc147793532f8f8bc85aae80ed952f48c92294337","フォントが一致しません。")
    const id=await hash(JSON.stringify([version,format,d]))
    const slide=format!=="a4"
    const w=slide?1080:595.28,h=slide?(format==="proposal"?675:607.5):841.89
    const left=slide?52:38,width=w-2*left,bottom=h-(slide?63:52)
    const orientation=slide?"landscape":"portrait"
    const pdf=new jspdf.jsPDF({unit:"pt",format:[w,h],orientation,precision:3,putOnlyUsedFonts:true})
    pdf.setCreationDate("D:"+d.date.replaceAll("-","")+"000000+00'00'")
    pdf.setFileId(id.slice(0,32))
    pdf.setProperties({title:d.title,creator:"Executive Report Writer "+version})
    const families=["ZenKakuGothicNew-Medium","ZenKakuGothicNew-Bold","ZenOldMincho-Bold","Lato-Bold"]
    for(const [i,family] of families.entries()) {
      const file=family+".ttf"
      pdf.addFileToVFS(file,ERWFonts[i])
      pdf.addFont(file,family,"normal")
    }
    const {body:size,caption:small,table:tableSize,section:sectionSize,headline:headlineSize,cover:coverSize,metric:metricSize}=typeScale[format]
    const pages=[], seen=[]
    let page,y,chapter,section
    function font(pt,bold) {
      const face=bold==="latin"?3:bold?1:0
      pdf.setFont(families[face],"normal").setFontSize(pt)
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
      if(result.length===2 && !/[A-Za-z]{5}/.test(value)) {
        let best=Infinity
        for(let n=1;n<value.length;n++) {
          const before=value.slice(0,n).trimEnd(), after=value.slice(n).trimStart()
          if(!before || !after || /^[、。！？」）】％,.:;!?%]/.test(after) || /[「（【]$/.test(before)) continue
          if(/\d$/.test(before) && (/^\d/.test(after) || d.metrics.some(m=>after.startsWith(m.unit)))) continue
          const a=pdf.getTextWidth(before),b=pdf.getTextWidth(after)
          if(Math.max(a,b)>max-.25) continue
          const penalty=/[。！？]$/.test(before)?0:/[、」）]$/.test(before)?3:/[はがにとでへをも]$/.test(before)?5:10
          const score=Math.abs(a-b)/pt+penalty+(b>a?1:0)
          if(score<best) {
            best=score
            result[0]=before
            result[1]=after
          }
        }
      }
      return result
    }
    function text(value,x,top,max,pt=size,bold=false,color=ink,align="left",tag=chapter) {
      font(pt,/^[0-9A-Za-z .%/,-]+$/.test(value) && tag!=="headline" ? "latin" : bold)
      const actual=pdf.getTextWidth(value)
      check(actual<=max+.05,tag+" が長すぎます。短くしてください。")
      const glyphs=pdf.getFont().metadata
      for(const ch of value) check(ch.length===1 && glyphs.characterToGlyph(ch.charCodeAt(0))>0,"書体にない文字です "+ch+" を置き換えてください。")
      const pos=x+(align==="right"?max-actual:align==="center"?(max-actual)/2:0)
      page.boxes.push({tag,x:pos,y:top,w:actual,pt,h:pt*1.1})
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
      const first=pages.length===0
      page={chapter,boxes:[],sections:[]}
      pages.push(page)
      if(first) {
        ERWCover(pdf,w,slide?h:165)
        const t=slide?44:21
        fill(left,t+1,slide?5:3,small+1,honey)
        text("BUSINESS PROPOSAL",left+small,t,width*.53,small,"latin",white)
        y=slide?h*.245:51
        return
      }
      const labels={"結論と主要指標":0,"選択肢の比較":1,"実施計画":3,"確認事項と補足":4,"実施計画と補足":3}
      const current=labels[name]??2
      const headers=["EXECUTIVE SUMMARY","OPTIONS ANALYSIS","OPERATING MODEL","IMPLEMENTATION","DECISION POINTS"]
      const t=slide?25:21
      text(pad(current+1),left,t,small*1.7,small,"latin",blue)
      fill(left+small*2,t+2,1,small,line)
      text(headers[current],left+small*2.9,t,width*.48,small,"latin",blue)
      if(slide) {
        const tab=width*.087
        ;["提案要旨","比較検討","業務設計","実施計画","確認事項"].forEach((v,i)=>{
          const x=w-left-(5-i)*tab
          text(v,x,t,tab,small,i===current,i===current?blue:grey,"center")
          if(i===current) fill(x+6,t+small+9,tab-12,2.5,blue)
        })
      } else text(name,left+width*.55,t,width*.45,small,true,grey,"right")
      y=slide?72:53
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

    function record(n) {
      section=n
      seen.push(n)
      page.sections.push(n)
    }
    function heading(n,room=45) {
      const pt=sectionSize
      space(pt+20+room)
      record(n)
      const label=({4:{sequence:"業務フロー",group:"全体構成",change:"変更前後の比較",decision:"判断の分岐"}[d.relation],5:"判断の根拠",7:"実施スケジュール"})[n]||headings[n-1]
      text(label,left,y,width,pt,true,navy)
      y+=pt+(slide?15:10)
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
      const pt=tableSize,dy=pt*1.42,gutter=slide?10:6
      const headerHeight=pt+(format==="proposal"?21:15)
      function header() {
        fill(left,y,width,headerHeight,navy)
        let x=left
        labels.forEach((label,i)=>{
          text(label,x+gutter,y+(format==="proposal"?9:6),width*ratios[i]-2*gutter,pt,true,white)
          x+=width*ratios[i]
        })
        y+=headerHeight
        rule(y,navy)
      }
      entries.forEach(([row,recommended],index)=>{
        const columns=row.map((field,i)=>wrap(field,width*ratios[i]-2*gutter,pt,i===0))
        const height=Math.max(...columns.map(col=>col.length))*dy+(format==="proposal"?32:slide?22:13)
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
          column.forEach((row,j)=>text(row,x+gutter,y+(format==="proposal"?16:slide?11:7)+j*dy,width*ratios[i]-2*gutter,pt,i===0,recommended && i===0?blue:i===0?navy:ink))
          x+=width*ratios[i]
        })
        y+=height
        rule(y,index===entries.length-1?navy:line)
      })
      y+=format==="proposal"?31:19
    }


    function headline(value) {
      const pt=headlineSize
      const rows=wrap(value,width,pt,true)
      check(rows.length<=2,"見出しを2行以内にしてください。")
      for(const row of rows) {
        text(row,left,y,width,pt,true,navy)
        y+=pt*1.4
      }
      rule(y+(slide?5:2))
      fill(left,y+(slide?4:1),slide?82:45,2.6,blue)
      y+=slide?32:16
    }
    function title() {
      record(1)
      const pt=coverSize
      const span=slide?w*.51:w*.53
      check(wrap(d.title,width,slide?39:21,true).length===1,"件名は全角24文字以内の1行にしてください。")
      const breaks=d.title.split(/(?<=、|の)/)
      const canSplit=breaks.length===2 && breaks.every(t=>t.length>2 && wrap(t,span,pt,true).length===1)
      const rows=canSplit?breaks:wrap(d.title,span,pt,true)
      check(rows.length<=3 && (rows.length===1 || rows.at(-1).length>2),"件名を短くし、読点で意味を区切ってください。")
      if(slide) {
        text(d.audience,left,y,span,size+3,true,honey,"left","提出先")
        y+=43
      }
      for(const row of rows) {
        text(row,left,y,span,pt,true,white)
        y+=pt*1.34
      }
      if(slide) {
        y+=23
        fill(left,y,62,3,honey)
        y+=26
        const room=span*.87
        const action=wrap(d.decision.question,room,size+2)
        check(action.length<=3 && y+action.length*(size+2)*1.6<h-95,"表紙の件名か判断事項を短くしてください。")
        for(const row of action) {
          text(row,left,y,room,size+2,false,"#DFEDFF")
          y+=(size+2)*1.6
        }
        text(d.team,left,h-72,span*.50,size,true,white,"left","担当")
        text(d.date.replaceAll("-","."),left+span*.51,h-71,span*.23,size-1,"latin",white,"right")
      } else {
        check(y<127,"表紙の件名を短くしてください。")
        text(d.team+"　／　"+d.audience+"　　"+d.date.replaceAll("-","."),left,128,span,size,true,white)
        y=189
      }
    }
    function strip() {
      const col=width/d.metrics.length
      const height=slide?147:97
      space(height,true)
      rule(y,navy,1.2)
      d.metrics.forEach((m,i)=>{
        const x=left+i*col
        const gap=slide?14:7
        const dx=i?gap:0
        const room=col-dx-gap
        const num=metricSize
        if(i) fill(x,y+gap,.65,height-gap*2,line)
        text(m.label,x+dx,y+gap,room,small+1,true,ink,"left","KPI名")
        const value=String(m.value)
        font(num,"latin")
        const len=pdf.getTextWidth(value)
        const at=y+(slide?42:27)
        const tone=i===1?blue:navy
        text(value,x+dx,at,room,num,"latin",tone,"left","KPI値")
        text(m.unit,x+dx+len+4,at+num*.88-size*.88,room-len-4,size,true,tone,"left","KPI単位")
        const sources=wrap(m.source,room,small)
        check(sources.length<=2,"KPIの出所を2行以内にしてください。")
        sources.forEach((row,j)=>text(row,x+dx,y+(slide?102:62)+j*small*1.32,room,small,false,grey))
      })
      y+=height
      rule(y)
      y+=slide?34:20
    }
    function summary() {
      if(!slide) {
        heading(2,120)
        lines(d.conclusion)
        y+=5
        if(d.metrics.length) strip()
        else lines("主要指標　数値の提示なし",small,false,grey)
        return
      }
      record(2)
      headline(d.messages[0])
      const col=width*.585
      const span=width-col-94
      const q=d.decision
      const overview=wrap(d.conclusion,col,size+1)
      const request=wrap(q.question,span,sectionSize,true)
      const choice=wrap(q.recommend,span,size+2,true)
      const due=wrap(q.deadline,span,size+2,true)
      const count=d.metrics.length
      const cols=count<2?1:2
      const gap=36
      const unit=(col-gap*(cols-1))/cols
      const rowH=metricSize+small*3+33
      const intro=overview.length*size*1.65+24
      const height=Math.max(bottom-y-8,intro+Math.ceil(count/cols)*rowH,187+request.length*sectionSize*1.43+(choice.length+due.length)*(size+2)*1.4)
      if(height>bottom-y || d.metrics.some(m=>wrap(m.label,unit,small+2,true).length>1 || wrap(m.source,unit,small).length>1)) {
        lines(d.conclusion,size+1)
        if(count) strip()
        else lines("主要指標　数値の提示なし",small,false,grey)
        lines("判断事項　"+q.question,size,true,blue)
        lines("判断期限　"+q.deadline,size,true,navy)
        return
      }
      overview.forEach((v,i)=>text(v,left,y+i*size*1.65,col,size+1))
      if(!count) text("主要指標　数値の提示なし",left,y+intro,col,small,false,grey)
      const period=(height-intro)/Math.max(1,Math.ceil(count/cols))
      d.metrics.forEach((m,i)=>{
        const x=left+i%cols*(unit+gap)
        const top=y+intro+Math.floor(i/cols)*period
        fill(x,top,unit,1,line)
        text(m.label,x,top+13,unit,small+2,true,grey)
        const num=String(m.value)
        const tone=i===1?blue:navy
        font(metricSize,"latin")
        const len=pdf.getTextWidth(num)+6
        text(num,x,top+34,unit,metricSize,"latin",tone)
        text(m.unit,x+len,top+34+(metricSize-size)*.88,unit-len,size,true,tone)
        text(m.source,x,top+metricSize+44,unit,small,false,grey)
      })
      const x=w-left-span-28
      fill(x-28,y,span+56,height,navy)
      fill(x-28,y,span+56,4,blue)
      let t=y+29
      const parts=[["ご判断いただきたい事項",request,sectionSize],["推奨案",choice,size+2],["判断期限",due,size+2]].filter(([,rows])=>rows.length)
      const content=parts.reduce((a,[,rows,pt])=>a+32+rows.length*pt*1.43,0)
      const delta=(height-content-58)/Math.max(1,parts.length-1)
      parts.forEach(([label,rows,pt],i)=>{
        if(i) fill(x,t-delta/2,span,.75,"#466082")
        text(label,x,t,span,small+1,true,honey)
        t+=32
        rows.forEach(v=>{
          text(v,x,t,span,pt,true,white)
          t+=pt*1.43
        })
        t+=delta
      })
      y+=height
    }
    function decision() {
      const q=d.decision
      if(slide) {
        record(3)
        headline(q.options.length?"推奨案　"+q.recommend:q.question)
      } else {
        heading(3,100)
        lines(q.question,size+1,true,navy)
      }
      if(q.options.length) {
        lines((slide?q.question:"推奨案　"+q.recommend)+"　　　判断期限　"+q.deadline,size,true,blue)
        table(["選択肢","利点","負担・制約","可逆性"],[.19,.30,.35,.16],q.options.map(o=>[[o.name,o.benefit,o.cost,o.reversible],o.name===q.recommend]))
      }
      if(slide) {
        const blocks=[["推奨する理由",q.reason],["判断を見直す条件",q.exception]]
        const room=width/2-35
        const cells=blocks.map(([,s])=>wrap(s,room,size))
        const height=63+Math.max(...cells.map(c=>c.length))*size*1.55
        space(height,true)
        blocks.forEach(([label],i)=>{
          const x=left+(width/2+20)*i
          const tone=i?grey:blue
          fill(x,y+6,room,1.5,tone)
          text(label,x,y+21,room,sectionSize,true,tone)
          cells[i].forEach((row,j)=>text(row,x,y+58+j*size*1.55,room,size,false,ink))
        })
        y+=height+9
      } else {
        lines("理由　"+q.reason)
        lines("見直す条件　"+q.exception)
      }
    }
    function triangle(x1,y1,x2,y2,x3,y3,color) {
      pdf.setFillColor(color).triangle(x1,y1,x2,y2,x3,y3,"F")
    }
    function connector(x1,y1,x2,y2,color=grey) {
      pdf.setDrawColor(color).setLineWidth(slide?1.45:1).line(x1,y1,x2,y2)
    }
    function labelRows(label,span,pt) {
      const cols=wrap(label,span,pt,display)
      const parts=label.split(/(?=（)/)
      if(cols.length>1 && parts.length===2) {
        const split=parts.flatMap(part=>wrap(part,span,pt,display))
        if(split.length===3 && split[2].length<=3 && parts[1].includes("は")) {
          const pivot=parts[1].indexOf("は")+1
          const candidate=[parts[0],parts[1].slice(0,pivot),parts[1].slice(pivot)]
          if(candidate.every(v=>wrap(v,span,pt,display).length===1)) return candidate
        }
        return split
      }
      return cols
    }
    function branches(pt) {
      const question=d.relation==="decision"
      const n=d.flow.length-1
      const gap=slide?18:10
      const cell=(width-(n-1)*gap)/n
      const center=w/2,headWidth=width*.65
      const stem=slide?32:23
      const parent=wrap(d.flow[0],headWidth-2*pt,pt,display)
      const leaves=d.flow.slice(1).map(t=>labelRows(t,cell-pt,pt))
      const count=Math.max(...leaves.map(a=>a.length))
      check(count<=3 && parent.length<=2,"関係図の中央は2行、他の項目は3行以内にしてください。")
      const rootH=pt*(parent.length*1.45+1.18)
      const leafH=pt*(count*1.4+.95)+(question?small*1.65:0)
      heading(4,rootH+stem+leafH)
      const base=y+rootH,mid=base+stem*.48,top=base+stem
      fill(center-headWidth/2,y,headWidth,rootH,navy)
      parent.forEach((v,j)=>text(v,center-headWidth/2+pt,y+pt*(.65+1.45*j),headWidth-2*pt,pt,display,white,"center"))
      connector(center,base,center,mid)
      connector(left+cell/2,mid,left+width-cell/2,mid)
      if(question) {
        const span=stem*.3
        triangle(center-span,mid,center,mid-span,center+span,mid,alternate)
        triangle(center-span,mid,center,mid+span,center+span,mid,alternate)
      }
      leaves.forEach((rows,i)=>{
        const x=left+i*(cell+gap)
        const tone=question && i===1?alternate:blue
        connector(x+cell/2,mid,x+cell/2,top,tone)
        fill(x,top,cell,leafH,tone===blue?pale:"#EEF1F6")
        fill(x,top,cell,2,tone)
        if(question) {
          triangle(x+cell/2-4,top-6,x+cell/2+4,top-6,x+cell/2,top,tone)
          text(i?"いいえ":"はい",x,top+pt*.42,cell,small,true,tone,"center")
        }
        const ty=top+pt*(.51+(count-rows.length)*.7)+(question?small*1.65:0)
        rows.forEach((v,j)=>text(v,x+pt/2,ty+j*pt*1.4,cell-pt,pt,display,navy,"center"))
      })
      y=top+leafH+21
    }

    function flow() {
      const pt=slide?size:11
      if(["decision","group"].includes(d.relation)) return branches(pt)
      const change=d.relation==="change",n=d.flow.length
      const cell=width/n
      const inset=slide?17:10
      const inner=cell-inset*2-4
      const rows=d.flow.map(v=>labelRows(v,inner,pt))
      const count=Math.max(...rows.map(col=>col.length))
      check(count<=4,"工程名は4行以内にしてください。")
      const height=small+count*pt*1.38+(slide?40:25)
      heading(4,height)
      rows.forEach((column,i)=>{
        const x=left+cell*i
        const label=change?(i?"変更後":"変更前"):"STEP  "+pad(i+1)
        const tone=i===n-1?blue:["#0E2B53","#133C74","#164994","#1254B1"][Math.min(3,Math.floor(i*4/n))]
        const tip=i===n-1?0:inset
        fill(x,y,cell-tip,height,tone)
        if(tip) triangle(x+cell-tip-.4,y,x+cell,y+height/2,x+cell-tip-.4,y+height,tone)
        if(i) triangle(x-.3,y,x+inset,y+height/2,x-.3,y+height,white)
        const start=x+inset+2
        text(label,start,y+(slide?13:7),inner,small,true,honey,"center")
        const top=y+small+(slide?24:15)+(count-column.length)*pt*.69
        column.forEach((row,j)=>text(row,start,top+j*pt*1.38,inner,pt,true,white,"center"))
      })
      y+=height+(format==="proposal"?31:19)
    }
    function evidence() {
      const values=d.chart.map(id=>d.metrics.find(m=>m.id===id))
      const paired=slide && values.length && d.evidence.every(s=>wrap(s,width*.45-44,size).length<=2)
      const span=paired?width*.51:width
      const dy=slide?44:33
      const spanHeight=small+16+dy*values.length
      const notesHeight=d.evidence.reduce((count,s)=>count+wrap(s,width*.45-44,size).length*size*1.45+15,0)
      heading(5,Math.max(spanHeight,paired?notesHeight:0))
      const top=y
      if(values.length) {
        const max=Math.max(...values.map(m=>m.value)) || 1
        text("指標の比較（横軸はゼロ起点）",left,y,span,small,true,grey)
        y+=small+16
        values.forEach((m,i)=>{
          const x=left+span*.33,length=span*.46*m.value/max
          text(m.label,left,y,span*.31,size,i===0,navy)
          if(length) {
            fill(x,y,length,size,i===1?blue:i===0?navy:"#8AA9D6")
            page.boxes.push({x,y,w:length,h:size,tag:"bar"})
          }
          const unitPt=slide?small:10
          font(unitPt,true)
          const unitW=pdf.getTextWidth(m.unit)
          const numberW=span*.2-unitW-2
          text(String(m.value),left+span*.80,y,numberW,size,"latin",navy,"right")
          text(m.unit,left+span-unitW,y+.88*(size-unitPt),unitW,unitPt,true,navy,"right")
          y+=dy
        })
      }
      if(paired) {
        let pos=top
        const x=left+width*.55
        d.evidence.forEach((entry,i)=>{
          text(pad(i+1),x,pos,36,size+1,display,alternate)
          wrap(entry,width*.45-44,size).forEach(row=>{
            text(row,x+44,pos,width*.45-44,size)
            pos+=size*1.45
          })
          pos+=15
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
      const count=d.actions.length
      const span=width/count
      const track=slide && count>=2 && count<=4 && d.actions.every(a=>wrap(a.task,span-25,size,true).length<=2 && wrap("担当　"+a.owner,span-25,small+1).length===1 && wrap(a.due,span-25,size+2,true).length===1)
      const trackHeight=track && d.actions.some(a=>wrap(a.task,span-25,size,true).length>1)?167:141
      heading(7,track?trackHeight:93)
      if(!track) return table(["実施内容","担当","期限"],[.52,.27,.21],d.actions.map(a=>[[a.task,a.owner,a.due]]))
      y+=8
      const level=y+43
      fill(left,level,width-7,1.6,"#91B4E3")
      triangle(w-left-10,level-5,w-left,level+.8,w-left-10,level+6,"#91B4E3")
      d.actions.forEach((a,i)=>{
        const x=left+span*i
        const cx=x+8
        text(a.due,x,y,span-25,size+2,true,blue)
        triangle(cx-8,level,cx,level-8,cx+8,level,blue)
        triangle(cx-8,level,cx,level+8,cx+8,level,blue)
        const rows=wrap(a.task,span-25,size,true)
        rows.forEach((v,j)=>text(v,x,level+19+j*size*1.38,span-25,size,true,navy))
        text("担当　"+a.owner,x,level+30+rows.length*size*1.38,span-25,small+1,false,grey)
      })
      y+=trackHeight-8
    }
    function closing() {
      const first=d.actions[0]
      const fields=[["最初の対応",first.task],["担当",first.owner],["期限",first.due]]
      const widths=[.50,.27,.23]
      const pt=slide?sectionSize:14
      const rows=fields.map(([,v],i)=>wrap(v,widths[i]*width-2*size,pt,true))
      const height=(slide?70:49)+Math.max(...rows.map(col=>col.length))*pt*1.46
      const top=bottom-height-5
      if(top<y+9 || rows.some(col=>col.length>2)) return
      fill(left,top,width,height,navy)
      let x=left
      fields.forEach(([label],i)=>{
        const span=widths[i]*width
        text(label,x+size,top+size,span-2*size,small,true,honey)
        rows[i].forEach((row,j)=>text(row,x+size,top+size+small+10+j*pt*1.46,span-2*size,pt,true,white))
        x+=span
      })
    }
    function notes() {
      if(!slide) {
        space(116)
        headline(d.messages[3])
      }
      for(const [i,key] of ["checks","details","editor"].entries()) {
        const pt=slide?size+1:size
        const offset=slide?width*.31:0
        const rows=wrap(d[key],width-offset,pt)
        if(i===2) check(rows.length<=3,"編集メモは3行以内です。")
        if(!slide) {
          heading(8+i)
          lines(d[key])
          y+=10
          continue
        }
        const height=rows.length*pt*1.5+(format==="proposal"?54:38)
        space(height)
        record(8+i)
        rule(y,line,.8)
        const top=y+(format==="proposal"?26:18)
        text(pad(i+1),left,top,34,size,"latin",blue)
        text(["決定事項","補足事項","編集メモ"][i],left+44,top,offset-50,size,true,navy)
        rows.forEach((row,j)=>text(row,left+offset,top+j*pt*1.5,width-offset,pt,false,ink))
        y+=height
      }
    }
    start(slide?"ご提案の概要":"ご判断のお願い")
    title()
    if(slide) start("結論と主要指標")
    summary()
    if(slide) start("選択肢の比較")
    decision()
    start({sequence:"業務の流れと根拠",decision:"判断の分岐と根拠",group:"全体の構成と根拠",change:"変更前後と根拠"}[d.relation])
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
    closing()
    check(seen.join(",")==="1,2,3,4,5,6,7,8,9,10","必須項目の順序が不正です。")
    pages.forEach((p,i)=>{
      page=p
      pdf.setPage(i+1)

      if(!slide || i!==0) {
        const shade=grey
        rule(bottom+6,line)
        text("出所　"+d.source,left,bottom+19,width*.78,small,false,shade,"left","出所")
        text(pad(i+1)+"   /   "+pad(pages.length),left+width*.8,bottom+18,width*.2,small+1,true,shade,"right")
      }
      check(page.boxes.every(b=>b.pt===undefined || b.pt>=small),"文字サイズが基準を下回りました。")
      audit(page.boxes,w,h)
    })
    const bytes=new Uint8Array(pdf.output("arraybuffer"))
    check(bytes.length>1000 && pdf.getNumberOfPages()===pages.length,"PDF生成に失敗しました。")
    return {bytes,proof:{version,format,relation:d.relation,id,sha256:await digest(bytes),pages:pages.map(p=>({chapter:p.chapter,sections:p.sections,boxes:p.boxes.length,smallest:Math.min(...p.boxes.map(b=>b.pt??Infinity))}))}}
  }
  return {generate,audit,hash,digest,typeScale}
})()
