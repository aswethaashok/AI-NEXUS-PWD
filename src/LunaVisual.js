import { createElement as h } from "react";
import { parsePictorialVisual as parseVisual } from "./lunaPictorial"; // NEXUS_LUNA_PICTORIAL_V3
import { renderIllustration } from "./lunaPictorialRenderer";
import "./LunaPictorial.css";
import { renderScene, renderFact } from "./lunaDynamicRenderer";
import "./LunaDynamic.css";
import "./LunaVisual.css";

// All geometry is constructed by this renderer. Model strings are plain text;
// no innerHTML, SVG imports, remote URLs, eval or model-controlled CSS.
const e=(type,props,...children)=>h(type,props,...children);
const line=(x1,y1,x2,y2,props={})=>e("line",{x1,y1,x2,y2,...props});
const text=(x,y,label,props={})=>e("text",{x,y,...props},label);
const rect=(x,y,width,height,props={})=>e("rect",{x,y,width,height,...props});
const circle=(cx,cy,r,props={})=>e("circle",{cx,cy,r,...props});
const path=(d,props={})=>e("path",{d,...props});
const group=(props,...children)=>e("g",props,...children);
const arrow=(x1,y1,x2,y2,cls="lv-link")=>{
  const a=Math.atan2(y2-y1,x2-x1), length=9;
  const x3=x2-length*Math.cos(a-Math.PI/6), y3=y2-length*Math.sin(a-Math.PI/6);
  const x4=x2-length*Math.cos(a+Math.PI/6), y4=y2-length*Math.sin(a+Math.PI/6);
  return group({className:cls},line(x1,y1,x2,y2),e("polyline",{points:x3+","+y3+" "+x2+","+y2+" "+x4+","+y4}));
};
function svg(title,viewBox,...children){
  return e("div",{className:"lv-svg-scroll"},e("svg",{className:"lv-svg",viewBox,role:"img","aria-label":title,xmlns:"http://www.w3.org/2000/svg"},
    e("title",null,title),...children));
}
function callout(x,y,tx,ty,label,side="start"){
  const end=side==="middle"?tx:side==="end"?tx-14:tx+14;
  const ey=ty-13;
  const elbow=side==="middle"?tx:side==="end"?tx-label.length*9.4-12:tx+label.length*9.4+12;
  return group({key:label,className:"lv-callout"},
    path("M"+x+" "+y+" L"+elbow+" "+ey+" H"+end,{className:"lv-leader"}),
    circle(x,y,5,{className:"lv-point"}),text(tx,ty+5,label,{textAnchor:side,className:"lv-svg-label"}));
}
function car(){
  return svg("Simplified side view of a modern car showing software-controlled systems","0 0 800 455",
    // ground, silhouette and wheel assemblies
    line(105,350,698,350,{className:"lv-ground"}),
    path("M103 278 Q105 251 137 237 L222 217 L282 137 Q301 114 341 112 L492 112 Q525 112 549 137 L614 212 L662 225 Q692 235 697 265 L697 304 L625 304 Q619 260 571 260 Q524 260 517 304 L285 304 Q278 260 232 260 Q183 260 179 304 L103 304 Z",{className:"lv-car-body"}),
    path("M250 212 L302 144 Q314 130 342 130 H394 V212 Z",{className:"lv-window"}),
    path("M410 130 H491 Q511 130 528 148 L578 212 H410 Z",{className:"lv-window"}),
    line(400,216,400,291,{className:"lv-detail"}),line(145,251,660,251,{className:"lv-detail"}),
    rect(116,249,35,16,{rx:5,className:"lv-light"}),rect(664,245,23,16,{rx:4,className:"lv-light"}),
    rect(427,221,35,5,{rx:2,className:"lv-detail-fill"}),
    rect(305,274,185,17,{rx:5,className:"lv-battery"}),
    rect(146,260,52,27,{rx:5,className:"lv-engine"}),
    circle(232,309,51,{className:"lv-tire"}),circle(232,309,25,{className:"lv-hub"}),
    circle(571,309,51,{className:"lv-tire"}),circle(571,309,25,{className:"lv-hub"}),
    circle(232,309,8,{className:"lv-point"}),circle(571,309,8,{className:"lv-point"}),
    // Label leaders never cross the label text.
    callout(175,272,26,179,"Motor / ECU"),
    callout(350,180,26,56,"Infotainment"),
    callout(547,189,773,56,"Sensors / ADAS","end"),
    callout(674,254,773,174,"Lighting","end"),
    callout(232,309,30,402,"ABS / braking"),
    callout(399,283,398,416,"Battery / control","middle"),
    callout(571,309,773,402,"Steering","end"),
    text(400,448,"Conceptual placement · systems vary by vehicle",{className:"lv-svg-note",textAnchor:"middle"})
  );
}
function solar(){
  const planets=[
    ["Mercury",142,7,"#aab2c0"],["Venus",205,13,"#d8ad6d"],["Earth",270,14,"#64b5e5"],
    ["Mars",334,10,"#e69071"],["Jupiter",428,34,"#d9ad87"],["Saturn",545,26,"#e7ca91"],
    ["Uranus",650,18,"#8cd8da"],["Neptune",738,17,"#8095f7"]
  ];
  return svg("Eight planets from Mercury to Neptune, schematically ordered from the Sun","0 0 800 315",
    line(69,160,766,160,{className:"lv-ground"}),
    circle(57,160,47,{fill:"#f6ba56",stroke:"#ffe0a1",strokeWidth:2}),
    text(57,230,"Sun",{className:"lv-svg-label",textAnchor:"middle"}),
    ...planets.map(([name,x,r,col],i)=>group({key:name},
      name==="Saturn"?e("ellipse",{cx:x,cy:160,rx:44,ry:11,transform:"rotate(-15 "+x+" 160)",fill:"none",stroke:"#ddc59b",strokeWidth:5}):null,
      circle(x,160,r,{fill:col,stroke:"#ffffff55",strokeWidth:1.5}),
      name==="Jupiter"?group({stroke:"#ad775e",strokeWidth:3,fill:"none"},path("M402 146 Q428 156 454 146"),path("M399 160 Q428 171 457 160"),path("M404 176 Q428 185 452 176")):null,
      line(x,160+(i%2?r:-r),x,i%2?210:98,{className:"lv-leader"}),
      text(x,i%2?232:83,name,{textAnchor:"middle",className:"lv-svg-label"})
    )),
    text(400,288,"Order shown from the Sun outward · sizes and distances not to scale",{textAnchor:"middle",className:"lv-svg-note"})
  );
}
function heart(){
  const chamber=(x,y,a,b,oxygen)=>group({className:oxygen?"lv-oxygenated":"lv-deoxygenated"},rect(x,y,143,79,{rx:18,className:"lv-chamber"}),text(x+71.5,y+33,a,{textAnchor:"middle",className:"lv-svg-label"}),text(x+71.5,y+53,b,{textAnchor:"middle",className:"lv-svg-note"}));
  return svg("Blood flow: body, right atrium, right ventricle, lungs, left atrium, left ventricle, body","0 0 800 393",
    rect(325,15,150,60,{rx:14,className:"lv-box"}),text(400,50,"Lungs",{textAnchor:"middle",className:"lv-svg-label"}),
    rect(325,312,150,60,{rx:14,className:"lv-box"}),text(400,347,"Body",{textAnchor:"middle",className:"lv-svg-label"}),
    chamber(112,105,"Right atrium","Deoxygenated",false),chamber(112,215,"Right ventricle","To lungs",false),
    chamber(545,105,"Left atrium","Oxygenated",true),chamber(545,215,"Left ventricle","To body",true),
    // Return from body to right atrium uses an outside route.
    path("M325 342 H65 V145 H108",{className:"lv-blue-arrow",fill:"none"}),
    e("polyline",{points:"98,139 108,145 98,151",className:"lv-blue-arrow"}),
    arrow(183,184,183,210,"lv-blue-arrow"),
    path("M255 254 H292 V44 H320",{className:"lv-blue-arrow",fill:"none"}),
    e("polyline",{points:"310,38 320,44 310,50",className:"lv-blue-arrow"}),
    path("M475 44 H615 V100",{className:"lv-pink-arrow",fill:"none"}),
    e("polyline",{points:"609,90 615,100 621,90",className:"lv-pink-arrow"}),
    arrow(616,184,616,210,"lv-pink-arrow"),
    path("M688 254 H735 V342 H480",{className:"lv-pink-arrow",fill:"none"}),
    e("polyline",{points:"490,336 480,342 490,348",className:"lv-pink-arrow"}),
    text(118,380,"Blue · low oxygen",{className:"lv-svg-note"}),text(681,380,"Pink · oxygen rich",{textAnchor:"end",className:"lv-svg-note"})
  );
}
function photosynthesis(){
  return svg("Photosynthesis: sunlight, carbon dioxide and water enter; sugars are made and oxygen is released","0 0 800 372",
    circle(399,45,27,{fill:"#f6ba56",stroke:"#ffe0a1",strokeWidth:2}),
    text(449,50,"Sunlight",{className:"lv-svg-label"}),
    arrow(399,77,399,115),
    path("M400 290 Q263 251 284 134 Q400 119 504 189 Q493 278 400 290Z",{fill:"#285b50",stroke:"#8fdfa6",strokeWidth:2.5}),
    path("M400 290 Q423 242 470 190 M400 251 Q362 208 319 179 M419 224 L452 244",{stroke:"#a9e8b4",strokeWidth:2,fill:"none"}),
    text(392,201,"Leaf",{className:"lv-svg-label",textAnchor:"middle"}),
    text(392,222,"Chlorophyll",{className:"lv-svg-note",textAnchor:"middle"}),
    rect(32,117,173,56,{rx:12,className:"lv-box"}),text(118,149,"CO₂ from air",{textAnchor:"middle",className:"lv-svg-label"}),
    arrow(210,145,282,172),
    rect(32,245,173,56,{rx:12,className:"lv-box"}),text(118,277,"Water (H₂O)",{textAnchor:"middle",className:"lv-svg-label"}),
    arrow(210,273,305,245),
    rect(592,117,176,56,{rx:12,className:"lv-box"}),text(680,149,"Oxygen (O₂)",{textAnchor:"middle",className:"lv-svg-label"}),
    arrow(502,171,587,145),
    rect(592,245,176,56,{rx:12,className:"lv-box"}),text(680,277,"Sugars",{textAnchor:"middle",className:"lv-svg-label"}),
    arrow(502,246,587,271),
    text(400,346,"Light energy → chemical energy",{textAnchor:"middle",className:"lv-svg-label"})
  );
}
function computer(){
  const block=(x,y,w,l,sub)=>group({},rect(x,y,w,80,{className:"lv-box",rx:12}),text(x+w/2,y+31,l,{textAnchor:"middle",className:"lv-svg-label"}),text(x+w/2,y+54,sub,{textAnchor:"middle",className:"lv-svg-note"}));
  return svg("Computer architecture: input, CPU, memory, storage and output","0 0 800 345",
    block(24,132,150,"Input","Keyboard / sensors"),
    block(320,132,160,"CPU","Control unit + ALU"),
    block(626,132,150,"Output","Display / actions"),
    block(320,15,160,"Memory","Instructions + data"),
    block(320,249,160,"Storage","Persistent data"),
    arrow(179,172,314,172),arrow(485,172,620,172),
    arrow(385,127,385,100),arrow(417,100,417,127),
    arrow(385,217,385,244),arrow(417,244,417,217)
  );
}
function water(){
  return svg("Water cycle: evaporation, condensation, precipitation and collection","0 0 800 382",
    circle(103,66,32,{fill:"#f6ba56",stroke:"#ffe0a1",strokeWidth:2}),
    text(103,118,"Sun",{textAnchor:"middle",className:"lv-svg-label"}),
    path("M0 290 Q93 270 187 296 Q320 320 430 292 L430 365 H0Z",{fill:"#315c85",stroke:"#77cde7",strokeWidth:2}),
    path("M421 290 L565 128 L642 219 L696 167 L800 291 V365 H421Z",{fill:"#44556c",stroke:"#8999b3",strokeWidth:2}),
    path("M565 128 L533 164 L565 155 L588 171Z",{fill:"#c4d8eb"}),
    group({fill:"#a4b5ce",stroke:"#d8e2f1",strokeWidth:1.5,transform:"translate(0 13)"},circle(349,67,29),circle(389,51,39),circle(429,67,29),rect(341,65,97,30,{rx:14})),
    text(390,22,"Condensation",{className:"lv-svg-label",textAnchor:"middle"}),
    arrow(200,279,318,112),text(190,188,"Evaporation",{className:"lv-svg-label",textAnchor:"middle"}),
    ...[0,1,2,3].map(i=>arrow(435+i*19,108,450+i*19,190,"lv-blue-arrow")),
    text(566,100,"Precipitation",{className:"lv-svg-label",textAnchor:"middle"}),
    path("M621 251 Q542 282 494 304 Q463 325 413 322",{className:"lv-blue-arrow",fill:"none"}),
    e("polyline",{points:"425,316 414,322 425,328",className:"lv-blue-arrow"}),
    text(574,323,"Runoff",{className:"lv-svg-label"}),
    text(189,338,"Collection",{className:"lv-svg-label",textAnchor:"middle"})
  );
}
const presets={"car-software":car,"solar-system":solar,"heart-flow":heart,photosynthesis,"computer-architecture":computer,"water-cycle":water};
function flow(v){
  return e("div",{className:"lv-flow"},...v.items.map((item,i)=>e("div",{key:i,className:"lv-step-group"},
    e("div",{className:"lv-step"},e("span",{className:"lv-step-number"},i+1),e("div",null,e("strong",null,item.label),item.detail&&e("div",{className:"lv-detail-text"},item.detail))),
    i<v.items.length-1?e("div",{className:"lv-down","aria-hidden":true},"↓"):null
  )));
}
function concept(v){ // NEXUS_LUNA_STUDY_V5
  return e("div",{className:"lv-study-map"},e("div",{className:"lv-concept-center"},v.center),
    e("div",{className:"lv-branch-line","aria-hidden":true}),
    e("div",{className:"lv-study-branches"},...v.items.map((item,i)=>e("div",{className:"lv-concept-node",key:i},e("strong",null,item.label),item.detail&&e("div",{className:"lv-detail-text"},item.detail)))));
}
function comparison(v){
  return e("div",{className:"lv-compare"},...v.items.map((item,i)=>e("div",{className:"lv-compare-side",key:i},e("strong",null,item.label),item.detail&&e("div",{className:"lv-detail-text"},item.detail))));
}
function bars(v){
  const max=Math.max(...v.items.map(x=>x.value));
  return e("div",{className:"lv-bars"},...v.items.map((item,i)=>e("div",{className:"lv-bar-row",key:i},
    e("div",{className:"lv-bar-heading"},e("strong",null,item.label),e("span",null,item.value.toLocaleString(undefined,{maximumFractionDigits:6})+(v.unit?" "+v.unit:""))),
    e("div",{className:"lv-bar-track","aria-hidden":true},e("div",{className:"lv-bar-fill",style:{width:(100*item.value/max)+"%"}})),
    item.detail&&e("div",{className:"lv-detail-text"},item.detail))));
}
function sketch(v){
  return svg(v.title,"0 0 100 60",...v.shapes.map((s,i)=>{
    const [k,a,b,c,d]=s;
    if(k==="rect")return rect(a,b,c,d,{key:i,rx:1.3,className:"lv-sketch-shape"});
    if(k==="ellipse")return e("ellipse",{key:i,cx:a,cy:b,rx:c,ry:d,className:"lv-sketch-shape"});
    if(k==="line")return line(a,b,c,d,{key:i,className:"lv-sketch-link"});
    return text(a,b,c,{key:i,className:"lv-sketch-label",textAnchor:a<18?"start":a>82?"end":"middle"});
  }));
}
export default function LunaVisual({source}){
  const v=parseVisual(source);
  // Incomplete streaming JSON or malformed model output: leave the Markdown
  // explanation visible instead of rendering raw data or broken diagrams.
  if(!v)return null;
  const render=v.kind==="preset"?presets[v.scene]:{flow,map:concept,compare:comparison,bars,sketch,scene:renderScene,fact:renderFact,illustration:renderIllustration}[v.kind];
  return e("figure",{className:"luna-visual"},
    e("figcaption",{className:"lv-title"},v.title),
    render(v)
  );
}
