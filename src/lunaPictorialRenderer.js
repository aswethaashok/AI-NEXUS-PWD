import { createElement as h } from "react";
const palette={
  red:["#a73d52","#f39ca3"],blue:["#315f9c","#8bbffb"],teal:["#266570","#7ed8dc"],
  gold:["#a77739","#f5ca89"],gray:["#3c465b","#a4aec4"],pink:["#875275","#f2b7de"],
  green:["#3d765c","#a5dcb9"],white:["#c6d1dd","#f0f4fb"],dark:["#182132","#7789a8"],purple:["#65539a","#b9a8fa"]
};
function graphic(s,i){
  const [k,c,...a]=s,[fill,stroke]=palette[c],props={key:i,fill,stroke,strokeWidth:1.75,vectorEffect:"non-scaling-stroke",strokeLinejoin:"round",strokeLinecap:"round"};
  if(k==="P"||k==="U")return h("path",{...props,d:a[0],fill:k==="U"?"none":fill});
  if(k==="C")return h("circle",{...props,cx:a[0],cy:a[1],r:a[2]});
  if(k==="E")return h("ellipse",{...props,cx:a[0],cy:a[1],rx:a[2],ry:a[3]});
  if(k==="R")return h("rect",{...props,x:a[0],y:a[1],width:a[2],height:a[3],rx:1.5});
  const [x1,y1,x2,y2]=a;
  if(k==="A"){
    const angle=Math.atan2(y2-y1,x2-x1),size=3;
    const points=[[x2,y2],[x2-size*Math.cos(angle-.46),y2-size*Math.sin(angle-.46)],[x2-size*Math.cos(angle+.46),y2-size*Math.sin(angle+.46)]].map(p=>p.join(",")).join(" ");
    return h("g",{key:i},h("line",{...props,fill:"none",x1,y1,x2,y2}),h("polygon",{points,fill:stroke}));
  }
  return h("line",{...props,fill:"none",x1,y1,x2,y2});
}
function wrap(label){
  const out=[];let cur="";
  for(const part of label.split(/\s+/)){
    if(part.length>21){
      if(cur){out.push(cur);cur="";}
      for(let i=0;i<part.length;i+=21)out.push(part.slice(i,i+21));
    }else if((cur+" "+part).trim().length>21){out.push(cur);cur=part;}
    else cur=(cur+" "+part).trim();
  }
  if(cur)out.push(cur);
  return out.filter(Boolean);
}
export function renderIllustration(v){
  const groups=[[],[]];for(const l of v.labels)groups[l[1]<50?0:1].push(l);
  for(const g of groups)g.sort((a,b)=>a[2]-b[2]);
  const height=Math.max(460,90+58*Math.max(...groups.map(g=>g.length)));
  const top=(height-400)/2;
  const dx=n=>240+4*n,dy=n=>top+4*n;
  const leaders=[];
  groups.forEach((g,s)=>g.forEach(([name,x,y],i)=>{
    const y0=(i+1)*height/(g.length+1),outer=s?663:217,edge=s?650:230,tx=s?675:205;
    const wrapped=wrap(name);
    leaders.push(h("g",{key:s+"-"+i},
      h("path",{d:"M "+dx(x)+" "+dy(y)+" L "+edge+" "+y0+" H "+outer,fill:"none",className:"lv-pictorial-leader"}),
      h("circle",{cx:dx(x),cy:dy(y),r:4,className:"lv-pictorial-dot"}),
      h("text",{x:tx,y:y0+5-(wrapped.length-1)*7,textAnchor:s?"start":"end",className:"lv-pictorial-label"},...wrapped.map((part,j)=>h("tspan",{key:j,x:tx,dy:j?16:0},part)))
    ));
  }));
  return h("div",{className:"lv-pictorial"},
    h("div",{className:"lv-svg-scroll"},h("svg",{className:"lv-svg lv-pictorial-svg",viewBox:"0 0 880 "+height,role:"img","aria-label":v.title,xmlns:"http://www.w3.org/2000/svg"},
      h("title",null,v.title),
      h("g",{transform:"translate(240 "+top+") scale(4)"},...v.shapes.map(graphic)),
      ...leaders)),
    h("div",{className:"lv-pictorial-note"},"AI-generated schematic · not to scale")
  );
}
