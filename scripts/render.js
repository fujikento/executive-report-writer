"use strict"
globalThis.Render = (() => {
  const {check,headings,version,parse}=Standard
  const navy="#102E2C",blue="#006B62",ink="#1F3334",grey="#496260",line="#C0CECB",pale="#E8F2EE"
  const paper="#F9F8F4",gold="#89521F",honey="#B4E1D4",white="#FFFFFF",display="display"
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
      const face=bold==="latin"?3:bold==="cover"?2:bold?1:0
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

    function mark(x,top,scale,color) {
      for(let i=0;i<3;i++) {
        const a=x+i*scale*.39
        const dx=scale*.35
        const dy=scale*(.68+i*.16)
        const base=top+scale
        pdf.setDrawColor(color).setLineWidth(scale*.20).line(a,base,a+dx,base-dy)
      }
    }
    function start(name) {
      check(pages.length<40,"40ページを超えました。内容を分割してください。")
      if(pages.length) pdf.addPage([w,h],orientation)
      chapter=name
      const first=pages.length===0
      const dark=slide && name==="確認事項と補足"
      page={chapter,boxes:[],sections:[],dark}
      pages.push(page)
      fill(0,0,w,h,dark?navy:first?paper:white)
      const tone=dark?white:navy
      const top=slide?32:23
      const height=slide?16:12
      if(first && slide) {
        const photoWidth=h*1122/1402
        const x=Math.max(w*.535,w-photoWidth)
        pdf.addImage(ERWCover,"JPEG",x,0,photoWidth,h)
        page.titleWidth=x-2*left
      }
      mark(left+1,top,height,dark?honey:blue)
      const offset=left+height*1.7
      if(first) {
        text("EXECUTIVE BRIEF",offset,top+1,width*.43,height,"latin",tone)
        y=slide?h*.255:62
      } else {
        const labels={"結論と主要指標":"OVERVIEW","選択肢の比較":"DECISION","実施計画":"EXECUTION","確認事項と補足":"NEXT STEPS"}
        text(labels[name]||"ANALYSIS",offset,top+1,width*.36,small,"latin",tone)
        text(name,left+width*.42,top+1,width*.58,small,true,dark?honey:grey,"right")
        y=slide?81:61
      }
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
      text(headings[n-1],left,y,width,pt,true,page.dark?white:navy)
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


    function headline(value) {
      const pt=headlineSize
      const rows=wrap(value,width,pt,"cover")
      check(rows.length<=2,"見出しを2行以内にしてください。")
      for(const row of rows) {
        text(row,left,y,width,pt,"cover",page.dark?white:navy)
        y+=pt*1.4
      }
      y+=slide?20:10
    }
    function title() {
      record(1)
      const pt=coverSize
      const span=slide?page.titleWidth:width*.62
      check(wrap(d.title,width,slide?39:21,"cover").length===1,"件名は全角24文字以内の1行にしてください。")
      const breaks=d.title.split(/(?<=、)/)
      const canSplit=breaks.length===2 && breaks.every(t=>t.length>2 && wrap(t,span,pt,"cover").length===1)
      const rows=canSplit?breaks:wrap(d.title,span,pt,"cover")
      check(rows.length<=3 && (rows.length===1 || rows.at(-1).length>2),"件名を短くし、読点で意味を区切ってください。")
      if(!slide) {
        const photoWidth=width*.305
        pdf.addImage(ERWCover,"JPEG",left+width-photoWidth,22,photoWidth,photoWidth*1402/1122)
      }
      if(slide) {
        text(d.audience+"　／　"+d.date.replaceAll("-","."),left,y,span,small+1,true,blue,"left","提出先")
        y+=45
      }
      for(const row of rows) {
        const scale=/^\d/.test(row) && wrap(row,span,pt*1.35,"cover").length===1?1.35:1
        text(row,left,y,span,pt*scale,"cover",scale>1?blue:navy)
        y+=pt*scale*1.34
      }
      if(slide) {
        y+=28
        fill(left,y,44,2,blue)
        y+=24
        const action=wrap(d.decision.question,span,size+1)
        check(action.length<=3 && y+action.length*(size+1)*1.65<h-97,"表紙の件名か判断事項を短くしてください。")
        for(const row of action) {
          text(row,left,y,span,size+1,false,ink)
          y+=(size+1)*1.65
        }
        text(d.team,left,h-67,span*.62,small+1,true,grey,"left","担当")
        text("01",left+span*.7,h-67,span*.30,small+1,true,grey,"right")
      } else {
        y+=8
        text(d.team+"　／　"+d.audience,left,y,span,size,true,grey)
        y+=size+6
        text(d.date.replaceAll("-","."),left,y,span,small,true,grey)
        check(y+small<222,"表紙の件名を短くしてください。")
        y=239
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
      if(slide) {
        record(2)
        headline(d.messages[0])
      } else heading(2,120)
      lines(d.conclusion,slide?size+2:size)
      y+=slide?19:5
      if(d.metrics.length) strip()
      else lines("主要指標　数値の提示なし",small,false,grey)
      if(slide) {
        const q=d.decision
        const col=width*.68
        const rows=wrap(q.question,col-54,size+2,true)
        const deadline=wrap(q.deadline,width-col-54,sectionSize,true)
        const block=65+Math.max(rows.length,deadline.length)*32
        space(block,true)
        fill(left,y,width,block,pale)
        fill(left,y,3,block,blue)
        text("ご判断いただきたいこと",left+25,y+16,col-54,small,true,blue)
        text("判断期限",left+col+24,y+16,width-col-54,small,true,blue)
        fill(left+col,y+15,1,block-30,line)
        rows.forEach((row,i)=>text(row,left+25,y+43+i*32,col-54,size+2,true,navy))
        deadline.forEach((row,i)=>text(row,left+col+24,y+42+i*32,width-col-54,sectionSize,true,navy))
        y+=block+22
        if(y+size*1.6<=bottom && wrap(q.reason,width,size).length===1) lines(q.reason)
      }
    }
    function decision() {
      const q=d.decision
      if(slide) {
        record(3)
        headline(q.question)
      } else {
        heading(3,100)
        lines(q.question,size+1,true,navy)
      }
      if(q.options.length) {
        lines("推奨案　"+q.recommend+"　　　判断期限　"+q.deadline,size,true,blue)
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
        triangle(center-span,mid,center,mid-span,center+span,mid,gold)
        triangle(center-span,mid,center,mid+span,center+span,mid,gold)
      }
      leaves.forEach((rows,i)=>{
        const x=left+i*(cell+gap)
        const tone=question && i===1?gold:blue
        connector(x+cell/2,mid,x+cell/2,top,tone)
        fill(x,top,cell,leafH,tone===blue?pale:"#F5EBDB")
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
      const cell=width/n,r=slide?20:13
      const inset=slide?10:5
      const inner=cell-inset*2
      const rows=d.flow.map(v=>labelRows(v,inner,pt))
      const count=Math.max(...rows.map(col=>col.length))
      check(count<=4,"工程名は4行以内にしてください。")
      const height=r*2+count*pt*1.44+(slide?23:14)
      heading(4,height)
      const mid=y+r
      rows.forEach((column,i)=>{
        const cx=left+cell*(i+.5)
        const last=i===n-1
        const label=change?(i?"後":"前"):pad(i+1)
        const tone=last?blue:navy
        pdf.setLineWidth(1.3).setDrawColor(tone).setFillColor(last?blue:white).circle(cx,mid,r,"FD")
        text(label,cx-r,mid-small*.53,r*2,small,true,last?white:tone,"center")
        if(!last) {
          const end=cx+cell-r-inset
          connector(cx+r+inset,mid,end-4,mid,line)
          triangle(end-6,mid-3.1,end,mid,end-6,mid+3.1,blue)
        }
        column.forEach((row,j)=>text(row,cx-inner/2,mid+r+(slide?12:8)+j*pt*1.44,inner,pt,true,tone,"center"))
      })
      y+=height+(slide?18:12)
      rule(y)
      y+=slide?19:13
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
        text("指標の比較　／　0 起点",left,y,span,small,true,grey)
        y+=small+16
        values.forEach((m,i)=>{
          const x=left+span*.33,length=span*.46*m.value/max
          text(m.label,left,y,span*.31,size,i===0,navy)
          if(length) {
            fill(x,y,length,size,i===0?blue:"#9CBAB2")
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
          text(pad(i+1),x,pos,36,size+1,display,gold)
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

    function closing() {
      const first=d.actions[0]
      const fields=[["最初に行うこと",first.task],["担当",first.owner],["期限",first.due]]
      const widths=[.50,.27,.23]
      const pt=slide?sectionSize:14
      const rows=fields.map(([,v],i)=>wrap(v,widths[i]*width-2*size,pt,true))
      const height=(slide?70:49)+Math.max(...rows.map(col=>col.length))*pt*1.46
      const top=bottom-height-14
      if(top<y+9 || rows.some(col=>col.length>2)) return
      rule(top,page.dark?"#73918D":blue,1)
      let x=left
      fields.forEach(([label],i)=>{
        const span=widths[i]*width
        text(label,x,top+size,span-size,small,true,page.dark?honey:blue)
        rows[i].forEach((row,j)=>text(row,x,top+size+small+10+j*pt*1.46,span-size,pt,true,page.dark?white:navy))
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
        const offset=slide?width*.33:0
        const rows=wrap(d[key],width-offset,pt)
        if(i===2) check(rows.length<=3,"編集メモは3行以内です。")
        if(!slide) {
          heading(8+i)
          lines(d[key])
          y+=10
          continue
        }
        const height=rows.length*pt*1.5+37
        space(height)
        record(8+i)
        rule(y,"#547C78",.65)
        text(headings[7+i],left,y+17,offset-10,size,true,honey)
        rows.forEach((row,j)=>text(row,left+offset,y+17+j*pt*1.5,width-offset,pt,false,white))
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
        const shade=p.dark?"#C4DAD3":grey
        rule(bottom+6,p.dark?"#547C78":line)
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
