// Topic-independent visual planning. The previous formats remain readable for saved chats.
import { parseVisual as parseLegacy, visualBlock, stripVisualBlocks, fallbackVisual, wantsLunaVisual } from "./lunaVisualSpec";

const palette = new Set(["body","accent","blue","green","gold","muted"]);
const finite=(n,min=0,max=100)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
const clean=(s,max)=>typeof s==="string"&&s.trim()&&s.trim().length<=max&&!/[\u0000-\u001f\u007f]/.test(s)?s.trim():null;
const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
// Single-word subjects like DNA, CPU or AI should not be treated as greetings.
export function shouldVisualize(q){
  const text=String(q||"").trim();
  return wantsLunaVisual(text)||(/^[\p{L}\p{N}]{2,4}[?!.]?$/u.test(text)&&!/^(?:hi|hey|hello|bye|no|yes|ok|okay|thx|ty|hmm|lol)[?!.]?$/i.test(text));
}
export const answerInstruction = "Explain the actual question in readable Markdown. For an educational or technical question use a direct answer, then a short labelled list, steps, or comparison table as appropriate. Use short labels and accurate details. For physical systems identify their important parts and what they do. The application will draw the visual separately. Do not output diagram JSON, image code, HTML, or SVG. Do not invent facts or measurements.";

export function parseDynamicVisual(source){
  if(typeof source!=="string"||source.length>16000)return null;
  let v;try{v=JSON.parse(source);}catch{return null;}
  if(!object(v))return null;
  if(!["scene","fact"].includes(v.kind))return parseLegacy(source);
  const title=clean(v.title,100);if(!title)return null;
  if(v.kind==="fact"){
    const value=clean(v.value,250);return value?{kind:"fact",title,value}:null;
  }
  if(!Array.isArray(v.shapes)||v.shapes.length<2||v.shapes.length>40||!Array.isArray(v.labels)||v.labels.length<2||v.labels.length>8)return null;
  const shapes=[];
  for(const s of v.shapes){
    if(!Array.isArray(s)||typeof s[0]!=="string")return null;
    const [kind,...args]=s; const color=args.pop();
    if(!palette.has(color))return null;
    let ok=false;
    if(kind==="rect"&&args.length===4){const [x,y,w,h]=args;ok=finite(x)&&finite(y)&&finite(w,1,100-x)&&finite(h,1,100-y);}
    if(kind==="ellipse"&&args.length===4){const [x,y,rx,ry]=args;ok=finite(x)&&finite(y)&&finite(rx,1,Math.min(x,100-x))&&finite(ry,1,Math.min(y,100-y));}
    if(kind==="line"&&args.length===4)ok=args.every(n=>finite(n));
    if(kind==="curve"&&args.length===6)ok=args.every(n=>finite(n));
    if(["polygon","polyline"].includes(kind)&&args.length===1&&Array.isArray(args[0]))ok=args[0].length>= (kind==="polygon"?6:4)&&args[0].length<=32&&args[0].length%2===0&&args[0].every(n=>finite(n));
    if(!ok)return null;
    shapes.push(s);
  }
  const labels=[];
  for(const l of v.labels){
    if(!Array.isArray(l)||l.length!==3||!clean(l[0],38)||!finite(l[1])||!finite(l[2]))return null;
    labels.push([l[0].trim(),l[1],l[2]]);
  }
  // A scene needs actual shapes rather than just disconnected annotation lines.
  if(!shapes.some(s=>["rect","ellipse","polygon","curve"].includes(s[0])))return null;
  return {kind:"scene",title,shapes,labels};
}
const fence = String.fromCharCode(96).repeat(3);
const stripMarkdown=s=>String(s||"").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/[*_`#]/g,"").replace(/\s+/g," ").trim();
const clip=(s,n)=>s.length<=n?s:s.slice(0,n-1).replace(/\s+\S*$/,"")+"…";
const topic=q=>clip(stripMarkdown(q).replace(/^(?:please\s+)?(?:explain|describe|show me|get me|tell me|what is|what are)\s+/i,"").replace(/[?!.]+$/,"")||"Answer",80);
function meaningful(answer){
  const s=stripMarkdown(answer);
  return s.length>=2&&!/^(?:I (?:can(?:not|['’]t)|could(?:n['’]t| not)|don['’]t know|am unable|need more)|Which topic|Please (?:clarify|provide|specify)|No internet|Web search unavailable|Sorry[,!. ])/i.test(s);
}
// Always use actual answer content for the deterministic fallback; no subject
// database, no extra facts. A one-line answer becomes a fact card, not fake data.
export function visualFromAnswer(answer,question){
  const raw=stripVisualBlocks(answer);
  if(!shouldVisualize(question)||!meaningful(raw))return "";
  const previous=fallbackVisual(raw,question);
  if(previous)return previous;
  const withoutCode=raw.replace(/^\s*```[^\n]*\n[\s\S]*?(?:^\s*```[ \t]*$|(?![\s\S]))/gm,"");
  const rows=withoutCode.split("\n").filter(l=>!/^\s*(?:\*?(?:Offline knowledge|Built-in GK|Knowledge Vault|Retrieved web sources|Saved web sources)|\[|https?:|\||\s*$)/i.test(l)).map(stripMarkdown).filter(Boolean);
  const plain=rows.join(" ");
  if(!plain)return "";
  const phrases=plain.split(/(?<=[.!?;])\s+(?=[\p{L}\d])/u).map(x=>x.trim()).filter(x=>x.length>=8);
  if(phrases.length>=2){
    const items=phrases.slice(0,5).map((p,i)=>{
      const words=p.split(/\s+/); const head=words.slice(0,Math.min(5,words.length)).join(" ");
      return {label:clip(head,45),detail:clip(p,125)};
    });
    return visualBlock({kind:"map",title:"Key ideas",center:clip(topic(question),55),items});
  }
  return visualBlock({kind:"fact",title:topic(question),value:clip(plain,250)});
}
const planner = [
  "You are LUNA's local diagram designer. Return exactly one JSON object, no Markdown, no prose. Design a NEW diagram from the question and answer. Never choose a prebuilt topic or repeat an example. Use only concepts and facts supported by the provided answer. Do not add unsupported numbers, instructions or claims. If a diagram is inappropriate return {}.",
  'For a physical object, anatomy, machine or real-life system, prefer a labelled pictorial scene: {"kind":"scene","title":"Topic","shapes":[["ellipse",50,20,8,10,"body"],["rect",40,32,20,40,"body"],["line",50,30,50,32,"accent"]],"labels":[["Part A",50,20],["Part B",50,48]]}. This is ONLY a format example, not a subject. Compose a recognisable illustration using 2–24 shapes, with 2–8 meaningful labels. Coordinates are 0–100 in a square canvas; every shape must fit. Label coordinates are attachment points. The app positions text and leaders automatically. Shapes: ["ellipse",cx,cy,rx,ry,color], ["rect",x,y,w,h,color], ["line",x1,y1,x2,y2,color], ["curve",x1,y1,controlX,controlY,x2,y2,color], ["polygon",[x1,y1,x2,y2,x3,y3,...],color], ["polyline",[x1,y1,x2,y2,...],color]. Colors: body, accent, blue, green, gold, muted. Draw base outlines first, internal parts second. No raw SVG.',
  'For processes use {"kind":"flow","title":"Topic","items":[{"label":"Step 1","detail":"What happens"},{"label":"Step 2","detail":"What happens"}]}. For systems use "map" with "center":"Topic" and items. For comparisons use "compare" with items. For genuine numeric data use "bars" with "unit" and items with real numeric "value" fields. 2–6 items, short labels. For a single fact use {"kind":"fact","title":"Topic","value":"Fact"}. Match the user language. Never use examples as answer content. No fake data, no unrelated decorative chart.'
].join("\n");

function extractJSON(raw){
  const s=String(raw||"").replace(/<think>[\s\S]*?<\/think>/gi,"").trim();
  // Accept full JSON or a single fenced object. Never execute it.
  const fenced=s.match(/^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i);
  return parseDynamicVisual(fenced?fenced[1]:s);
}
function combinedSignal(signal,ms){
  const deadline=AbortSignal.timeout(ms);
  return signal?AbortSignal.any([signal,deadline]):deadline;
}
export async function planDynamicVisual({api,question,answer,signal}){
  if(!shouldVisualize(question)||!meaningful(answer))return "";
  const fallback=()=>visualFromAnswer(answer,question);
  try {
    const request={messages:[{role:"system",content:planner},{role:"user",content:JSON.stringify({question:clip(question,500),answer:clip(stripVisualBlocks(answer),1900)})}],temperature:0.15,top_p:0.85,max_tokens:850,stream:false,chat_template_kwargs:{enable_thinking:false}};
    const scoped=combinedSignal(signal,180000);
    const send=body=>fetch(api+"/v1/chat/completions",{method:"POST",signal:scoped,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    let r=await send({...request,response_format:{type:"json_object"}});
    if(r.status===400||r.status===422)r=await send(request);
    if(!r.ok)return fallback();
    const result=await r.json();
    signal?.throwIfAborted();
    const v=extractJSON(result.choices?.[0]?.message?.content);
    // Do not let the planner select old topic presets for new questions.
    if(v&&v.kind!=="preset"){
      if(v.kind==="bars"){
        const stated=new Set((String(answer).replace(/(?<=\d),(?=\d{3}\b)/g,"").match(/-?\d+(?:\.\d+)?/g)||[]).map(Number));
        if(!v.items.every(item=>stated.has(item.value)))return fallback();
      }
      return visualBlock(v);
    }
  }catch(err){if(signal?.aborted)throw signal.reason||err;}
  return fallback();
}
// Retry only if the normal LUNA answer stream produced no visible text.
// Reuse the same question (and, if relevant, evidence) rather than fake an answer.
export async function retryLunaText({api,conversation,signal}){
  const request={messages:conversation,temperature:0.25,max_tokens:1024,stream:false,chat_template_kwargs:{enable_thinking:false}};
  try{
    const r=await fetch(api+"/v1/chat/completions",{method:"POST",signal:combinedSignal(signal,90000),headers:{"Content-Type":"application/json"},body:JSON.stringify(request)});
    if(!r.ok)return null;
    const output=await r.json();signal?.throwIfAborted();
    const choice=output.choices?.[0];
    const text=stripVisualBlocks(String(choice?.message?.content||"").replace(/<think>[\s\S]*?<\/think>/gi,"")).trim();
    return text?{text,finishReason:choice.finish_reason||"stop"}:null;
  }catch(err){if(signal?.aborted)throw signal.reason||err;return null;}
}
