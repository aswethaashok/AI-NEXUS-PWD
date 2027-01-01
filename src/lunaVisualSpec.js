// LUNA visuals are a data format, never executable HTML, SVG or JavaScript.
export const VISUAL_LANGUAGE = "nexus-visual";
const fence = String.fromCharCode(96).repeat(3);
const PRESETS = Object.freeze({
  "car-software": "Software inside a modern car",
  "solar-system": "Our solar system · not to scale",
  "heart-flow": "Blood circulation through the heart",
  "photosynthesis": "How photosynthesis works",
  "computer-architecture": "How a computer processes information",
  "water-cycle": "The water cycle"
});
const nonVisual = /^(?:hi+|hey+|hello+|thanks|thank you|ok(?:ay)?|good morning|good night|bye|yes|no)[!.?\s]*$/i;
const noPicture = /\b(?:no (?:diagram|visual|picture|image|chart)|(?:only|just) (?:text|code|the code|answer)|text[- ]only|without (?:a |any )?(?:diagram|visual|image|picture)|don't (?:draw|include a diagram))\b/i;
export function wantsLunaVisual(question) {
  const q = String(question || "").trim();
  return q.length >= 5 && !nonVisual.test(q) && !noPicture.test(q)
    && !/^\s*(?:translate|rewrite|rephrase|proofread|correct the grammar|write an email|remember|forget)\b/i.test(q);
}
export function presetForQuestion(question) {
  const q = String(question || "").toLowerCase();
  if (!wantsLunaVisual(q) || /\b(?:attack|hack|bypass|disable|weapon|crash|break into|poison)\b/.test(q)) return null;
  if (/\b(?:car|cars|automobile|vehicle|ev)\b/.test(q) && /\b(?:software|codes?|coding|programming|ecu|systems?|electronics)\b/.test(q)
      && !/\b(?:rental|price|repair code|css|html|game|toy|robotic car)\b/.test(q)) return "car-software";
  if (/\b(?:solar system|planets|largest planet|smallest planet|hottest planet|red planet|blue planet)\b/.test(q) && !/\b(?:astrology|exoplanet|new planet|latest)\b/.test(q)) return "solar-system";
  if (/\b(?:heart|cardiac)\b/.test(q) && /\b(?:chambers?|circulation|blood flow|anatomy|structure|working|work|diagram|pump)\b/.test(q) && !/\b(?:symptoms?|pain|disease|attack|surgery|emergency)\b/.test(q)) return "heart-flow";
  if (/\bphotosynthesis\b/.test(q) && !/\b(?:respiration|vs|versus|difference|compare)\b/.test(q)) return "photosynthesis";
  if (/\b(?:computer architecture|von neumann architecture|block diagram of computer|computer block diagram|components of (?:a )?computer|how (?:a )?computer works)\b/.test(q)) return "computer-architecture";
  if (/\b(?:water cycle|hydrologic cycle|hydrological cycle)\b/.test(q)) return "water-cycle";
  return null;
}
export function visualBlock(spec) {
  return "\n\n"+fence+VISUAL_LANGUAGE+"\n"+JSON.stringify(spec)+"\n"+fence+"\n\n";
}
export function presetBlock(scene) {
  return Object.hasOwn(PRESETS,scene) ? visualBlock({kind:"preset",title:PRESETS[scene],scene}) : "";
}
export function stripVisualBlocks(value) {
  return String(value||"").replace(/^\s*```nexus-visual[^\n]*\n[\s\S]*?(?:^\s*```[ \t]*$|(?![\s\S]))/gim,"").trim();
}
// This goes into the local model's system instruction only for LUNA.
export function visualInstruction(preset) {
  if(preset) return "LUNA visual mode: the application displays a built-in labelled illustration for this topic. Do not produce a second visual block. Begin with the direct answer, then explain the pictured parts using a concise Markdown table when useful. For estimates, distinguish rough ranges from verified counts; do not invent precise statistics.";
  return [
    "LUNA visual mode: explain visually when it genuinely improves understanding. Give a direct useful answer, then ONE short fenced nexus-visual JSON block, followed by any necessary details or table. Skip visuals for greetings, personal distress, writing, translation, source-only requests, and when the user asks for text/code only. Never invent numerical data for charts; use a concept map or flow instead. Use the user's language for labels. Use short labels, at most 6 items. Do not output raw HTML, SVG, Mermaid or executable code as a visual.",
    "Valid visual example (copy the structure, not the content):",
    fence+VISUAL_LANGUAGE,
    '{"kind":"flow","title":"Process","items":[{"label":"Input","detail":"Information enters"},{"label":"Processing","detail":"Transform or decide"},{"label":"Output","detail":"Show the result"}]}',
    fence,
    'Other kinds use the same items array: "map" with "center":"Main topic" and 2–6 related items; "compare" with 2–4 items and contrasting details; "bars" with "unit":"seconds" and items containing label, numeric value (>=0), optional detail; only use bars for actual known/user-supplied data. For a physical object, use "sketch" with canvas 100 x 60, shapes as arrays: ["rect",x,y,w,h], ["ellipse",cx,cy,rx,ry], ["line",x1,y1,x2,y2], ["text",x,y,"short label"]. 2–20 shapes, >=2 text labels; all coordinates fit the canvas. No other shape kinds. Make the diagram accurate and readable.',
    "For a familiar physical system you can request a built-in schematic: kind preset, title, scene one of car-software, solar-system, heart-flow, photosynthesis, computer-architecture, water-cycle. Only pick the matching subject. For factual questions use only supported facts."
  ].join("\n");
}
const str=(v,max)=>typeof v==="string" && !/[\u0000-\u001f\u007f]/.test(v) && v.trim().length>0 && Array.from(v.trim()).length<=max ? v.trim():null;
const num=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const obj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
function parseShapes(shapes){
  if(!Array.isArray(shapes)||shapes.length<2||shapes.length>20)return null;
  const out=[];let texts=0;
  for(const shape of shapes){
    if(!Array.isArray(shape))return null;
    const [k,a,b,c,d]=shape;
    if(k==="text"&&shape.length===4&&num(a,0,100)&&num(b,3,58)&&str(c,32)){
      out.push([k,a,b,str(c,32)]);texts++;
    } else if(k==="line"&&shape.length===5&&num(a,0,100)&&num(b,0,60)&&num(c,0,100)&&num(d,0,60)){
      out.push([k,a,b,c,d]);
    } else if(k==="rect"&&shape.length===5&&num(a,0,98)&&num(b,0,58)&&num(c,2,100-a)&&num(d,2,60-b)){
      out.push([k,a,b,c,d]);
    } else if(k==="ellipse"&&shape.length===5&&num(a,1,99)&&num(b,1,59)&&num(c,1,Math.min(a,100-a))&&num(d,1,Math.min(b,60-b))){
      out.push([k,a,b,c,d]);
    } else return null;
  }
  return texts>=2&&out.length>texts ? out:null;
}
export function parseVisual(source) {
  if(typeof source!=="string"||source.length>12000)return null;
  let v;try{v=JSON.parse(source.trim());}catch{return null;}
  if(!obj(v))return null;
  const title=str(v.title,100);if(!title)return null;
  if(v.kind==="preset"){
    return typeof v.scene==="string"&&Object.hasOwn(PRESETS,v.scene)?{kind:v.kind,title:PRESETS[v.scene],scene:v.scene}:null;
  }
  if(v.kind==="sketch"){
    const shapes=parseShapes(v.shapes);return shapes?{kind:v.kind,title,shapes}:null;
  }
  if(!["flow","map","compare","bars"].includes(v.kind)||!Array.isArray(v.items)||v.items.length<2||v.items.length>(v.kind==="compare"?4:6))return null;
  const items=[];
  for(const item of v.items){
    if(!obj(item))return null;
    const label=str(item.label,45),detail=item.detail==null||item.detail===""?"":str(item.detail,v.kind==="flow"?1200:125);
    if(!label||detail===null)return null;
    if(v.kind==="bars"&&!num(item.value,0,1e15))return null;
    items.push(v.kind==="bars"?{label,detail,value:item.value}:{label,detail});
  }
  if(v.kind==="map"){
    const center=str(v.center,55);if(!center)return null;
    return {kind:v.kind,title,center,items};
  }
  if(v.kind==="bars"){
    const unit=v.unit==null||v.unit===""?"":str(v.unit,30);if(unit===null||!items.some(x=>x.value>0))return null;
    return {kind:v.kind,title,unit,items};
  }
  return {kind:v.kind,title,items};
}
// If the small local model forgets its visual block, derive a diagram from
// the answer's own labelled list/table. This adds no new factual claims.
export function fallbackVisual(reply,question){
  const raw=String(reply||"");
  // Don't append a second block inside a malformed or unfinished visual fence.
  if(raw.includes(fence+VISUAL_LANGUAGE))return "";
  const q=String(question||"");
  if(!wantsLunaVisual(q)||/\b(?:source links|citations|references only)\b/i.test(q))return "";
  const plain=raw.replace(/^```[^\n]*\n[\s\S]*?(?:^```[ \t]*$|(?![\s\S]))/gm,"");
  const clean=v=>String(v||"").replace(/\*\*|__|[`*]/g,"").replace(/\s+/g," ").trim();
  const entries=[];
  const push=(label,detail="")=>{
    label=clean(label);detail=clean(detail);
    if(str(label,45)&&(!detail||str(detail,125))&&!entries.some(x=>x.label===label)&&entries.length<6)entries.push({label,detail});
  };
  const lines=plain.split("\n");
  for(const line of lines){
    if(!/^\s*\|.+\|\s*$/.test(line))continue;
    const c=line.trim().slice(1,-1).split("|").map(clean);
    if(c.length>=2&&c[0]&&!/^[: -]+$/.test(c[0]))push(c[0],c[1]);
  }
  // The first table row is a header, not a data point.
  if(entries.length>=3)entries.shift();else entries.length=0;
  if(entries.length<2){
    for(const line of lines){
      const m=line.match(/^\s*(?:[-*+]\s+|\d+[.)]\s+)(.+)$/);
      if(!m)continue;
      const t=clean(m[1]);
      const split=t.match(/^(.{2,45}?)(?:\s*:\s*|\s+[-–—]\s+)(.+)$/);
      if(split)push(split[1],split[2]);else push(t);
    }
  }
  if(entries.length<2)return "";
  const compare=/\b(?:compare|versus|vs|difference between)\b/i.test(q);
  const process=/\b(?:steps?|process|workflow|how (?:does|do|to)|working|stages?)\b/i.test(q)&&/^\s*\d+[.)]\s+/m.test(plain);
  const topic=clean(q).replace(/^(?:please\s+)?(?:explain|describe|what (?:is|are)|compare|tell me about)\s+/i,"").replace(/[?!.]+$/,"");
  const title=str(topic,65)||"Key concepts";
  if(compare)return visualBlock({kind:"compare",title,items:entries.slice(0,4)});
  if(process)return visualBlock({kind:"flow",title,items:entries});
  return visualBlock({kind:"map",title:"Key concepts",center:str(topic,55)||"Main topic",items:entries});
}
