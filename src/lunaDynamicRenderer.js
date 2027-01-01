import { createElement as h } from "react";
const p=(...a)=>h(...a);
const colors={body:["#343d52","#adbbd7"],accent:["#78476a","#f3acd9"],blue:["#2b5679","#8dc8f5"],green:["#275f50","#8ed9b3"],gold:["#9b753b","#f9d28b"],muted:["#4d4b62","#b5aecf"]};
const dx=x=>230+x*3.4,dy=y=>35+y*3.4;
function shape(s,i){
  const [k,...args]=s,c=args.pop(),[fill,stroke]=colors[c],style={key:i,fill,stroke,strokeWidth:1.8,strokeLinejoin:"round",strokeLinecap:"round"};
  const [x,y,a,b,cx,cy]=args;
  if(k==="rect")return p("rect",{...style,x:dx(x),y:dy(y),width:a*3.4,height:b*3.4,rx:4});
  if(k==="ellipse")return p("ellipse",{...style,cx:dx(x),cy:dy(y),rx:a*3.4,ry:b*3.4});
  if(k==="line")return p("line",{...style,fill:"none",x1:dx(x),y1:dy(y),x2:dx(a),y2:dy(b)});
  if(k==="curve")return p("path",{...style,fill:"none",d:"M"+dx(x)+" "+dy(y)+" Q"+dx(a)+" "+dy(b)+" "+dx(cx)+" "+dy(cy)});
  const points=args[0].map((n,j)=>j%2?dy(n):dx(n)).join(" ");
  return p(k,{...style,fill:k==="polyline"?"none":fill,points});
}
function lines(label){
  // Keep label width <= the available outer column; wrap on words where possible.
  const result=[];let current="";
  for(const word of label.split(/\s+/)){
    if(word.length>20){
      if(current){result.push(current);current="";}
      for(let i=0;i<word.length;i+=20)result.push(word.slice(i,i+20));
    }else if((current+" "+word).trim().length>21){result.push(current);current=word;}
    else current=(current+" "+word).trim();
  }
  if(current)result.push(current);
  return result;
}
export function renderScene(v){
  const groups=[[],[]];
  for(const l of v.labels)groups[l[1]<50?0:1].push(l);
  // Rebalance only the annotation columns, not the drawing coordinates.
  for(const g of groups)g.sort((a,b)=>a[2]-b[2]);
  // Up to eight labels per side; 52px per row leaves enough room for wrapping.
  const viewH=Math.max(410,90+Math.max(...groups.map(g=>g.length))*49);
  const offset=(viewH-410)/2;
  const graphics=v.shapes.map(shape);
  const callouts=[];
  groups.forEach((g,side)=>g.forEach(([label,x,y],i)=>{
    const y0=(i+1)*viewH/(g.length+1);
    const x0=side?595:205,edge=side?585:215;
    const textX=side?607:193,anchor=side?"start":"end";
    const ly=dy(y)+offset, lx=dx(x);
    const wrapped=lines(label);
    callouts.push(p("g",{key:side+"-"+i},
      p("path",{d:"M"+lx+" "+ly+" L"+edge+" "+y0+" H"+x0,className:"lv-leader"}),
      p("circle",{cx:lx,cy:ly,r:4,className:"lv-point"}),
      p("text",{x:textX,y:y0-(wrapped.length-1)*7+5,textAnchor:anchor,className:"lv-dynamic-label"},...wrapped.map((t,j)=>p("tspan",{key:j,x:textX,dy:j?15:0},t)))
    ));
  }));
  return p("div",{className:"lv-svg-scroll"},p("svg",{className:"lv-svg lv-dynamic-svg",viewBox:"0 0 800 "+viewH,role:"img","aria-label":v.title,xmlns:"http://www.w3.org/2000/svg"},p("title",null,v.title),p("g",{transform:"translate(0 "+offset+")"},...graphics),...callouts));
}
export function renderFact(v){
  return p("div",{className:"lv-fact-card"},p("div",{className:"lv-fact-value"},v.value));
}
