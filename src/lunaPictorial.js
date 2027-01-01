// V3: independent, topic-agnostic labelled illustration. No generated markup executes.
import { visualBlock, stripVisualBlocks } from "./lunaVisualSpec";
import { shouldVisualize, visualFromAnswer, parseDynamicVisual } from "./lunaDynamicVisual";
import { svgToIllustration } from "./lunaSvgIllustration"; // NEXUS_LUNA_SVG_V4

export const pictorialAnswerInstruction = "Answer in readable Markdown first. For a physical system, give its main parts and actual functions. If the question asks how something works, separate components from the sequence under a heading 'Working steps' with 3-6 concise numbered steps (not a list of parts). Use short labels and accurate details. The app will automatically add a visual and flowchart when appropriate; do not offer to draw one later or produce drawing code. Do not invent facts or measurements.";
const colors=new Set(["red","blue","teal","gold","gray","pink","green","white","dark","purple"]);
const f=(x,min=0,max=100)=>typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max;
const str=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max&&!/[\u0000-\u001f\u007f<>]/.test(v)?v.trim():null;
const finiteList=(v,n)=>v.length===n&&v.every(x=>f(x));
const clipped=(s,n)=>s.length<=n?s:s.slice(0,n-1).trimEnd()+"â€¦";
const pathArgs={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};

// Only absolute, bounded SVG geometry, reconstructed as data. No URLs, CSS, XML or JS.
export function safePath(raw){
  if(typeof raw!=="string"||raw.length>1100||!/^\s*M\b|^\s*M(?=[.\d])/u.test(raw))return null;
  const tokenRe=/[MLHVCSQTAZ]|[+-]?(?:\d+(?:\.\d*)?|\.\d+)/g;
  const tokens=raw.match(tokenRe)||[];
  if(!tokens.length||tokens.length>240||raw.replace(tokenRe,"").replace(/[ ,\t]/g,""))return null;
  let i=0,segments=0,started=false,active=null,out=[];
  while(i<tokens.length){
    const token=tokens[i];
    if(Object.hasOwn(pathArgs,token)){active=token;i++;}
    if(!active||(!started&&active!=="M"))return null;
    const k=active,len=pathArgs[k];
    if(k==="Z"){out.push("Z");active=null;continue;}
    if(i+len>tokens.length)return null;
    const vals=tokens.slice(i,i+len).map(Number);
    if(!vals.every((n,j)=>k==="A"&&j===2?f(n,-360,360):k==="A"&&(j===3||j===4)?(n===0||n===1):f(n)))return null;
    if(k==="A"&&(vals[0]<=0||vals[1]<=0))return null;
    out.push(k+" "+vals.join(" ")); i+=len;
    if(k==="M"){started=true;active="L";}else segments++;
    if(segments>60)return null;
  }
  return started&&segments>=1?out.join(" "):null;
}
function shape(row){
  if(!Array.isArray(row)||row.length<3)return null;
  const [k,c,...a]=row;
  if(!colors.has(c))return null;
  if(k==="P"||k==="U"){
    const d=a.length===1?safePath(a[0]):null;
    return d?[k,c,d]:null;
  }
  if(k==="C"&&finiteList(a,3)){
    const [x,y,r]=a;return r>=1&&r<=Math.min(x,y,100-x,100-y)?row:null;
  }
  if(k==="E"&&finiteList(a,4)){
    const [x,y,rx,ry]=a;return rx>=1&&ry>=1&&rx<=Math.min(x,100-x)&&ry<=Math.min(y,100-y)?row:null;
  }
  if(k==="R"&&finiteList(a,4)){
    const [x,y,w,h]=a;return w>=1&&h>=1&&x+w<=100&&y+h<=100?row:null;
  }
  if((k==="L"||k==="A")&&finiteList(a,4)&&(a[0]!==a[2]||a[1]!==a[3]))return row;
  return null;
}
export function validateIllustration(v){
  if(!v||v.kind!=="illustration"||!str(v.title,100)||!Array.isArray(v.shapes)||v.shapes.length<2||v.shapes.length>32||!Array.isArray(v.labels)||v.labels.length<2||v.labels.length>8)return null;
  const shapes=v.shapes.map(shape);
  if(shapes.some(x=>!x)||!shapes.some(x=>["P","C","E","R"].includes(x[0])))return null;
  const labels=[],names=new Set();
  for(const row of v.labels){
    if(!Array.isArray(row)||row.length!==3||!str(row[0],44)||!f(row[1])||!f(row[2])||names.has(row[0].trim().toLowerCase()))return null;
    names.add(row[0].trim().toLowerCase());labels.push([row[0].trim(),row[1],row[2]]);
  }
  return {kind:"illustration",title:v.title.trim(),shapes,labels};
}
export function parsePictorialVisual(source){
  if(typeof source!=="string"||source.length>18000)return null;
  let v;try{v=JSON.parse(source);}catch{return null;}
  return v?.kind==="illustration"?validateIllustration(v):parseDynamicVisual(source);
}

// Line-based form uses fewer tokens than XML or long JSON. A malformed or
// truncated final command can be discarded without losing all valid geometry.
export function parseDrawingText(raw,question="Labelled schematic"){
  if(typeof raw!=="string"||raw.length>18000)return null;
  const clean=raw.replace(/<think>[\s\S]*?<\/think>/gi,"").trim();
  if(/^NONE[.!]?$/i.test(clean))return null;
  let title=clipped(String(question).replace(/[<>\x00-\x1f]/g," ").trim(),88)||"Labelled schematic";
  const shapes=[],labels=[],seen=new Set();
  for(let line of clean.split(/\r?\n/).slice(0,110)){
    line=line.trim().replace(/^`{3}.*$/,"");
    if(!line)continue;
    const header=line.match(/^TITLE\s*:?\s+(.+)$/i);
    if(header){const v=str(header[1],100);if(v)title=v;continue;}
    const lab=line.match(/^T\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(.+)$/i);
    if(lab&&labels.length<8){
      const [,x,y,name]=lab, val=str(name.replace(/^["']|["']$/g,""),44);
      if(val&&f(+x)&&f(+y)&&!seen.has(val.toLowerCase())){seen.add(val.toLowerCase());labels.push([val,+x,+y]);}
      continue;
    }
    const m=line.match(/^([PUCERLA])\s+([a-z]+)\s+(.+)$/i);
    if(!m||shapes.length>=32)continue;
    const [,cmd,col,args]=m,k=cmd.toUpperCase(),c=col.toLowerCase();
    if(!colors.has(c))continue;
    const a=k==="P"||k==="U"?[args]:args.trim().split(/[\s,]+/).map(x=>/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x)?Number(x):NaN);
    const s=shape([k,c,...a]);if(s)shapes.push(s);
  }
  return validateIllustration({kind:"illustration",title,shapes,labels});
}
const planner="Create a recognizable labelled technical illustration as compact valid SVG. Draw the actual object or system, not a flowchart; show its silhouette and distinct main parts, using rect, circle, ellipse, path, polygon, and line. Use viewBox=\"0 0 100 100\" and short shape attributes. Put data-label=\"Part name\" directly on 3â€“6 important shapes so the app places outside callouts; alternatively use short text labels. Prefer 6â€“14 shapes, concise coordinates, fill colors, and curved paths when useful. Avoid comments, CSS, defs, transforms, prose and repeated elements. Use only supported facts, no invented measurements. Finish the SVG closing tag. For abstract topics with no useful picture output NONE. Return SVG only.";
function useful(answer){
  const s=stripVisualBlocks(answer).trim();
  return s.length>2&&!/^(?:I (?:can(?:not|['â€™]t)|could(?:n['â€™]t| not)|don['â€™]t know|am unable|need more)|Which topic|Please (?:clarify|provide|specify)|No internet|Sorry[,!. ])/i.test(s);
}
export function wantsPicture(question,answer){
  if(!shouldVisualize(question)||!useful(answer))return false;
  // Do not request a schematic for explicit text tasks, simple fact questions or
  // quantitative comparisons that already have an appropriate summary.
  if(/\b(?:draw|illustrat\w*|pictur\w*|schematic|diagram|visuali[sz]\w*|structure|working|how (?:does|do|is|are|can)|explain|show me|describe)\b/i.test(question))return true;
  if(/^(?:who (?:is|was|are)|when|where|how many|what is the (?:capital|currency|date|population)|compare|calculate|solve)\b/i.test(question))return false;
  return stripVisualBlocks(answer).length>=100;
}
// Extract the actual working section, not a numbered list of parts.
export function workingSummary(answer,question){
  const plain=stripVisualBlocks(answer);
  const rows=plain.split(/\r?\n/);
  const heading=/^\s*(?:#{1,6}\s*|\*\*\s*)?(?:working steps|working principle|working of (?:the )?[^:]+|how (?:it|the .+?) works|how .+? works|process steps|steps in the process|steps|process)\s*[:*]*\s*$/i;
  const start=rows.findIndex(l=>heading.test(l));
  if(start>=0){
    const items=[];
    for(const l of rows.slice(start+1)){
      if(/^\s*#{1,6}\s|^\s*\*\*[^*:]+:\*\*\s*$/.test(l)&&items.length)break;
      const m=l.match(/^\s*\d+[.)]\s+(.+)$/);
      if(!m)continue;
      const text=m[1].replace(/\*\*|[`]/g,"").trim();
      const parts=text.match(/^(.{2,44}?)\s*:\s+(.+)$/);
      let label=parts?parts[1]:text.split(/\s+/).slice(0,5).join(" ");
      label=clipped(label,44);
      const detail=parts?clipped(parts[2],120):text===label?"":clipped(text,120);
      items.push({label,detail});
      if(items.length===6)break;
    }
    if(items.length>=2)return visualBlock({kind:"flow",title:"Working steps",items});
  }
  const fallback=visualFromAnswer(answer,question);
  // A part inventory is not a time sequence. If we couldn't find a real working
  // section, keep its nodes but draw them as a concept map rather than arrows.
  const json=fallback.match(/```nexus-visual\s*\n([\s\S]+?)\n```/);
  if(json){
    const v=parseDynamicVisual(json[1]);
    if(v?.kind==="flow")return visualBlock({kind:"map",title:"Key concepts",center:clipped(String(question).trim(),55)||"Topic",items:v.items});
  }
  return fallback;
}
export async function planPicture({api,question,answer,signal}){
  if(!wantsPicture(question,answer))return {block:"",status:"not-needed"};
  const timeout=AbortSignal.timeout(240000);
  const scoped=signal?AbortSignal.any([signal,timeout]):timeout;
  const data={question:clipped(question,400),answer:clipped(stripVisualBlocks(answer),1500)};
  let raw="";
  const asPicture=()=>{
    const svg=svgToIllustration(raw,question);
    let v=svg?validateIllustration({...svg,shapes:svg.shapes.map(shape).filter(Boolean)}):null;
    if(v&&!/<\/svg\s*>/i.test(raw))v={...v,title:v.title.slice(0,82)+" Â· partial"};
    if(!v)v=parseDrawingText(raw,question);
    // Support valid V2 and V3 structured scenes too if the model returns them.
    if(!v){
      const text=String(raw||"").trim().replace(/^```(?:json)?\s*|\s*```$/g,"");
      const old=parseDynamicVisual(text);if(old?.kind==="scene")v=old;
    }
    return v?{block:visualBlock(v),status:"drawn"}:null;
  };
  try{
    const response=await fetch(api+"/v1/chat/completions",{method:"POST",signal:scoped,headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:[{role:"user",content:planner+"\nQuestion: "+data.question+"\nRelevant explanation: "+data.answer}],temperature:0.15,top_p:0.85,max_tokens:1000,stream:true,chat_template_kwargs:{enable_thinking:false}})});
    if(!response.ok)return {block:"",status:"engine-"+response.status};
    const type=response.headers.get("content-type")||"";
    if(type.includes("application/json")){
      const result=await response.json();
      raw=result.choices?.[0]?.message?.content||"";
    }else if(response.body){
      const reader=response.body.getReader(),decoder=new TextDecoder();
      let pending="";
      const handle=line=>{
        if(!line.startsWith("data:"))return;
        const data=line.slice(5).trim();
        if(!data||data==="[DONE]")return;
        let event;try{event=JSON.parse(data);}catch{return;}
        const token=event.choices?.[0]?.delta?.content;
        if(typeof token==="string")raw+=token;
      };
      try{
        while(true){
          const {value,done}=await reader.read();
          if(done)break;
          pending+=decoder.decode(value,{stream:true});
          const lines=pending.split(/\r?\n/);pending=lines.pop()||"";
          for(const line of lines)handle(line);
          if(raw.length>18000){await reader.cancel();return {block:"",status:"invalid-drawing"};}
          if(/(?:^|\n)END\s*$/i.test(raw)||/<\/svg\s*>/i.test(raw)){await reader.cancel();break;}
        }
        pending+=decoder.decode();if(pending)handle(pending);
      }finally{reader.releaseLock();}
    }
    signal?.throwIfAborted();
    if(/^NONE[.!]?$/i.test(String(raw||"").trim()))return {block:"",status:"not-applicable"};
    return asPicture()||{block:"",status:"invalid-drawing"};
  }catch(err){
    if(signal?.aborted)throw signal.reason||err;
    // The valid, finished part of a streamed drawing can be retained even if
    // a later token is cut off. Never show incomplete markup as a picture.
    return asPicture()||{block:"",status:timeout.aborted?"drawing-timeout":"engine-unavailable"};
  }
}
export function pictureNote(status,question){
  if(status==="drawn"||status==="not-needed")return "";
  if(status==="not-applicable"&&!/\b(?:draw|illustrat\w*|pictur\w*|schematic|diagram|structure|working)\b/i.test(question))return "";
  return "\n\n*The local model could not produce a usable labelled picture"+(status==="drawing-timeout"?" within the drawing time limit":"")+". The explanation and summary above are preserved.*";
}
