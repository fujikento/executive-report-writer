"use strict"
globalThis.ERWCover = (pdf,w,h) => {
  const ink="#081D3C"
  const point=([x,y])=>[x*w,y*h]
  const stroke=(a,b,tone,weight)=>pdf.setLineWidth(weight).setDrawColor(tone).line(...point(a),...point(b))
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const ramp=(a,b,t)=>"#"+mix(a,b,t).map(n=>Math.round(n).toString(16).padStart(2,"0")).join("")
  function plane(a,b,c,d,from,to) {
    const count=80
    for(let i=0;i<count;i++) {
      const u=i/count,v=(i+1)/count
      const p=point(mix(a,b,u)),q=point(mix(a,b,v)),r=point(mix(d,c,v)),s=point(mix(d,c,u))
      const tone=ramp(from,to,u)
      pdf.setDrawColor(tone).setFillColor(tone).setLineWidth(.62)
      pdf.triangle(...p,...q,...r,"FD").triangle(...p,...r,...s,"FD")
    }
  }
  pdf.setFillColor(ink).rect(0,0,w,h,"F")
  const apex=[.784,.125],base=[.784,1],edge=[1,.31]
  plane([.42,1],[.834,0],[1,0],[1,1],[8,29,60],[13,55,113])
  for(let i=0;i<=18;i++) stroke([.47+i*.014,1],[.79+i*.011,0],"#1A4880",.38)
  plane([.465,1],apex,base,base,[11,40,89],[15,94,231])
  plane(apex,edge,[1,1],base,[31,143,255],[8,52,164])
  for(let i=1;i<16;i++) stroke(mix(apex,edge,i/16),mix(base,[1,1],i/16),"#227DE2",.45)
  plane([.57,1],[1,.38],[1,1],[1,1],[11,41,91],[90,221,255])
  plane([.634,1],[1,.49],[1,1],[1,1],[7,34,82],[19,89,210])
  plane([.795,1],[1,.705],[1,1],[1,1],[14,56,129],[7,29,65])
  stroke([.465,1],apex,"#388FFB",.9)
  stroke(apex,edge,"#87DFFF",1.25)
  stroke(apex,[.784,.691],"#8FE6FF",1)
  stroke([.57,1],[1,.38],"#8DDFFF",.9)
}
