// Convert model-produced SVG to bounded, inert V3 drawing data.
// Never insert model markup into the DOM. Only allowlisted shapes become data.
const numberText="[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?";
const numeric=new RegExp("^"+numberText+"(?:px)?$","i");
const num=(v,d=NaN)=>{if(v==null)return d;const t=String(v).trim();return numeric.test(t)?Number(t.replace(/px$/i,"")):NaN;};
const finite=x=>Number.isFinite(x)&&Math.abs(x)<=100000;
const round=x=>Math.round(x*100)/100;
function attrs(source){
  const out=Object.create(null);
  const re=/([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for(const m of source.matchAll(re)){
    const key=m[1].toLowerCase();
    if(!Object.hasOwn(out,key))out[key]=m[2]??m[3];
  }
  return out;
}
function numbers(s){
  if(typeof s!=="string"||s.length>5000)return null;
  const re=new RegExp(numberText,"g");
  if(s.replace(re,"").replace(/[\s,]/g,""))return null;
  const list=(s.match(re)||[]).map(Number);
  return list.every(finite)?list:null;
}
function labelText(s){
  if(typeof s!=="string")return "";
  const t=s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/\s+/g," ").trim();
  if(!t||t.length>44||/[<>\x00-\x1f]/.test(t)||/^(?:labels?|annotations?|diagram|illustration|background|outline|shapes?|svg|drawing|main drawing|end|start drawing)$/i.test(t))return "";
  return t;
}
function palette(value,defaultColor="gray"){
  let s=String(value||"").trim().toLowerCase();
  const named={black:"dark",white:"white",gray:"gray",grey:"gray",silver:"gray",red:"red",crimson:"red",maroon:"red",blue:"blue",navy:"blue",cyan:"teal",teal:"teal",turquoise:"teal",green:"green",lime:"green",forestgreen:"green",yellow:"gold",orange:"gold",gold:"gold",brown:"gold",pink:"pink",salmon:"pink",purple:"purple",violet:"purple"};
  if(Object.hasOwn(named,s))return named[s];
  let m=s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if(m){
    let h=m[1];if(h.length===3)h=h.split("").map(x=>x+x).join("");
    const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4),16);
    const max=Math.max(r,g,b),min=Math.min(r,g,b),lum=(r+g+b)/3;
    if(max-min<32)return lum>=205?"white":lum<115?"dark":"gray";
    if(r>g*1.17&&r>b*1.08)return b>g*1.25?"pink":"red";
    if(r>g*.95&&g>b*1.25)return "gold";
    if(b>r*1.2&&g>r*1.15&&g>b*.75)return "teal";
    if(b>r*1.17&&b>g*1.12)return "blue";
    if(g>r*1.13&&g>b*1.13)return "green";
    if(b>g*1.15&&r>g*1.1)return "purple";
  }
  return defaultColor;
}
function frame(a){
  let v=numbers(a.viewbox),x=0,y=0,w,h;
  if(v&&v.length===4){[x,y,w,h]=v;}
  else{w=num(a.width,100);h=num(a.height,100);}
  if(![x,y,w,h].every(finite)||w<1||h<1||w>10000||h>10000)return null;
  const scale=100/Math.max(w,h),ox=(100-w*scale)/2,oy=(100-h*scale)/2;
  const fx=z=>round(ox+(z-x)*scale),fy=z=>round(oy+(z-y)*scale);
  return {x,y,w,h,scale,fx,fy,inside:(a,b)=>finite(a)&&finite(b)&&a>=x&&a<=x+w&&b>=y&&b<=y+h};
}
const nargs={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};
function pathData(d,box){
  if(typeof d!=="string"||d.length>1800)return null;
  const re=new RegExp("[MLHVCSQTAZmlhvcsqtaz]|"+numberText,"g");
  if(d.replace(re,"").replace(/[\s,]/g,""))return null;
  const t=d.match(re)||[];
  if(!t.length||t.length>240||!/^m$/i.test(t[0]))return null;
  let i=0,cx=0,cy=0,sx=0,sy=0,current=null,out=[],points=[];
  const point=(x,y)=>{
    if(!box.inside(x,y))throw new Error("outside viewport");
    points.push([x,y]);return [box.fx(x),box.fy(y)];
  };
  try{
    while(i<t.length){
      if(/^[a-z]$/i.test(t[i]))current=t[i++];
      if(!current)return null;
      const cmd=current.toUpperCase(),rel=current!==cmd,len=nargs[cmd];
      if(len===undefined)return null;
      if(cmd==="Z"){out.push("Z");cx=sx;cy=sy;current=null;continue;}
      if(i+len>t.length)return null;
      const a=t.slice(i,i+len).map(Number);if(!a.every(finite))return null;i+=len;
      const px=n=>a[n]+(rel?cx:0),py=n=>a[n]+(rel?cy:0);
      let x,y,v;
      if(cmd==="H"){x=px(0);y=cy;v=point(x,y);out.push("L "+v.join(" "));}
      else if(cmd==="V"){x=cx;y=py(0);v=point(x,y);out.push("L "+v.join(" "));}
      else if(cmd==="A"){
        if(a[0]<=0||a[1]<=0||Math.abs(a[2])>360||![0,1].includes(a[3])||![0,1].includes(a[4]))return null;
        const rx=round(a[0]*box.scale),ry=round(a[1]*box.scale);if(rx>100||ry>100||rx<=0||ry<=0)return null;
        x=px(5);y=py(6);out.push("A "+[rx,ry,a[2],a[3],a[4],...point(x,y)].join(" "));
      }else{
        const norm=[];
        for(let j=0;j<len;j+=2){x=px(j);y=py(j+1);norm.push(...point(x,y));}
        out.push(cmd+" "+norm.join(" "));
      }
      cx=x;cy=y;
      if(cmd==="M"){sx=x;sy=y;current=rel?"l":"L";}
      if(out.length>55)return null;
    }
  }catch{return null;}
  if(points.length<2)return null;
  const a=points.map(p=>p[0]),b=points.map(p=>p[1]);
  return {d:out.join(" "),anchor:[box.fx((Math.min(...a)+Math.max(...a))/2),box.fy((Math.min(...b)+Math.max(...b))/2)]};
}
function shapeFrom(tag,a,b){
  if(a.transform)return null; // no unsupported transform can silently move a shape
  const {x,y,w,h,fx,fy,scale,inside}=b;
  const fill=String(a.fill||"").toLowerCase(),outline=fill==="none"||fill==="transparent";
  const color=palette(outline?a.stroke:a.fill,palette(a.stroke,"gray"));
  const n=(key,d)=>num(a[key],d);
  let shape,anchor;
  if(tag==="rect"){
    const x1=n("x",0),y1=n("y",0),ww=n("width"),hh=n("height");
    if(![x1,y1,ww,hh].every(finite)||ww<=0||hh<=0)return null;
    // Ignore fully off-canvas elements; clip a touched edge, never expand it.
    const l=Math.max(x,x1),t=Math.max(y,y1),r=Math.min(x+w,x1+ww),d=Math.min(y+h,y1+hh);
    if((r-l)*scale<1||(d-t)*scale<1||((r-l)*(d-t))/(ww*hh)<.75)return null;
    const X=fx(l),Y=fy(t),W=round((r-l)*scale),H=round((d-t)*scale);
    shape=outline?["U",color,`M ${X} ${Y} H ${fx(r)} V ${fy(d)} H ${X} Z`]:["R",color,X,Y,W,H];
    const large=ww>=w*.62&&hh>=h*.62;
    anchor=[fx(large?l+(r-l)*.07:(l+r)/2),fy(large?t+(d-t)*.1:(t+d)/2)];
  }else if(tag==="circle"||tag==="ellipse"){
    const cx=n("cx",0),cy=n("cy",0),rx=n(tag==="circle"?"r":"rx"),ry=tag==="circle"?rx:n("ry");
    if(![cx,cy,rx,ry].every(finite)||rx*scale<1||ry*scale<1||!inside(cx-rx,cy-ry)||!inside(cx+rx,cy+ry))return null;
    const X=fx(cx),Y=fy(cy),RX=round(rx*scale),RY=round(ry*scale);
    shape=outline?["U",color,`M ${fx(cx-rx)} ${Y} A ${RX} ${RY} 0 1 0 ${fx(cx+rx)} ${Y} A ${RX} ${RY} 0 1 0 ${fx(cx-rx)} ${Y} Z`]:
      tag==="circle"?["C",color,X,Y,RX]:["E",color,X,Y,RX,RY];
    anchor=[X,Y];
  }else if(tag==="line"){
    const x1=n("x1",0),y1=n("y1",0),x2=n("x2",0),y2=n("y2",0);
    if(!inside(x1,y1)||!inside(x2,y2)||(x1===x2&&y1===y2))return null;
    shape=[a["marker-end"]&&/^url\(#[\w-]+\)$/.test(a["marker-end"])?"A":"L",palette(a.stroke,color),fx(x1),fy(y1),fx(x2),fy(y2)];
    anchor=[fx((x1+x2)/2),fy((y1+y2)/2)];
  }else if(tag==="path"||tag==="polygon"||tag==="polyline"){
    let d=a.d;
    if(tag!=="path"){
      const p=numbers(a.points);if(!p||p.length<4||p.length%2||p.length>100)return null;
      d="M "+p.slice(0,2).join(" ");for(let i=2;i<p.length;i+=2)d+=" L "+p.slice(i,i+2).join(" ");
      if(tag==="polygon")d+=" Z";
    }
    const obj=pathData(d,b);if(!obj)return null;
    shape=[outline||tag==="polyline"?"U":"P",color,obj.d];anchor=obj.anchor;
  }
  return shape&&anchor?{shape,anchor}:null;
}
export function svgToIllustration(raw,question){
  if(typeof raw!=="string"||raw.length>24000)return null;
  const start=raw.match(/<svg\b([^<>]{0,1500})>/i);
  if(!start)return null;
  const box=frame(attrs(start[1]));if(!box)return null;
  let body=raw.slice(start.index+start[0].length);
  const close=body.search(/<\/svg\s*>/i);if(close>=0)body=body.slice(0,close);
  // Refuse dangerous SVG containers, entities, and executable/external content.
  if(/<\s*\/?\s*(?:script|foreignObject|iframe|image|use|object|embed|animate\w*|set|style|filter|mask|pattern|symbol|a|svg)\b|<!DOCTYPE|<!ENTITY|<\?/i.test(body))return null;
  const shapes=[],keys=new Set(),preferred=[],explicit=[],stack=[];
  let comment="",ignored=0;
  // Completed tags only. An unfinished final tag from a token-limited response
  // is ignored. Nothing from raw XML is ever returned as HTML.
  const tok=/<!--([\s\S]*?)-->|<text\b([^<>]*)>([^<>]{0,180})<\/text\s*>|<(\/?)([a-zA-Z][\w-]*)\b([^<>]{0,2500})>/gi;
  for(const m of body.matchAll(tok)){
    if(m[1]!=null){comment=labelText(m[1]);continue;}
    if(m[2]!=null){
      if(ignored)continue;
      const a=attrs(m[2]),label=labelText(m[3]),x=num(a.x),y=num(a.y);
      if(label&&box.inside(x,y)&&!a.transform)explicit.push([label,box.fx(x),box.fy(y)]);
      comment="";continue;
    }
    const closing=m[4]==="/",tag=m[5].toLowerCase(),a=attrs(m[6]);
    if(tag==="g"||tag==="defs"||tag==="clippath"||tag==="marker"){
      if(closing){const last=stack.pop();if(last?.skip)ignored=Math.max(0,ignored-1);}
      else if(!/\/\s*$/.test(m[6])){const skip=tag!=="g"||!!a.transform;stack.push({skip});if(skip)ignored++;}
      continue;
    }
    if(closing||ignored||!["rect","circle","ellipse","line","path","polygon","polyline"].includes(tag))continue;
    if(shapes.length>=32)break;
    const s=shapeFrom(tag,a,box);
    const hint=labelText(a["data-label"]||a["aria-label"]||comment);
    comment="";
    if(!s)continue;
    const key=JSON.stringify(s.shape);
    if(keys.has(key))continue;
    keys.add(key);shapes.push(s.shape);
    if(hint)preferred.push([hint,...s.anchor]);
  }
  if(shapes.length<2)return null;
  // A shape's own generated label / comment is a better anchor than free
  // placed SVG text. Retain only distinct labels; do not invent missing parts.
  const labels=[],names=new Set();
  for(const p of preferred.length>=3?preferred:[...preferred,...explicit]){
    const key=p[0].toLowerCase().replace(/\s*\([^)]*\)/g,"").trim();
    if(!key||names.has(key))continue;
    if(labels.length>=8)break;
    names.add(key);labels.push(p);
  }
  if(labels.length<2)return null;
  const title=labelText(String(question||"").replace(/^(?:please\s+|draw\s+(?:a\s+|an\s+)?|explain\s+|show\s+me\s+)+/i,"").replace(/[?!]$/,""))||"Labelled schematic";
  return {kind:"illustration",title,shapes,labels};
}
