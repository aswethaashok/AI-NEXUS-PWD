// LUNA Study Maps: derive useful diagrams from the text answer, never call AI again.
import { visualBlock, stripVisualBlocks, parseVisual } from "./lunaVisualSpec";
export const studyAnswerInstruction = "Answer directly in ordinary Markdown. Start with a brief explanation. For a process, give main components only if useful, then '### Working steps' with 3–6 numbered steps like 1. **Step:** a complete explanation. Result: a DIFFERENT short complete sentence describing the outcome, not a copy of the explanation. The app moves the Result sentence into its flowchart. For concepts use '### Key concepts' and - **Concept:** a clear definition. Example: a different short practical application. Do not repeat the definition. Finish every sentence. Bold only short labels, never entire paragraphs. Never use Label | Definition rows, and never output a diagram code block or hidden data. Simple questions need only a normal concise answer.";
const clean = s => String(s||"").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/\*\*|__|[`*#]/g,"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim();
const clip=(v,n)=>{v=clean(v);if(v.length<=n)return v;const cut=v.slice(0,n-1), word=cut.replace(/\s+\S*$/,"");return (word.length>=n*.6?word:cut).trim()+"…";};
const mapIntent = /\b(?:mind[ -]?map|concept[ -]?map|components?|parts|structure|architecture|classification|types|categories|features|benefits|advantages|disadvantages|compare|difference|labelled|labeled)\b/i;
const flowIntent = /\b(?:flow[ -]?chart|working|workflow|process|steps?|stages?|how (?:does|do|to|is|are)|cycle|algorithm|mechanism|sequence|procedure)\b/i;
const explicitMap = /\b(?:mind[ -]?map|concept[ -]?map)\b/i;
const explicitFlow = /\bflow[ -]?chart\b/i;
export function wantsStudyVisual(q){
  q=String(q||"").trim();
  return !!q && !/^(?:hi+|hey+|hello+|thanks?|thank you|ok(?:ay)?|good morning|good night|bye|yes|no|cool|sure|nice|hmm|pls|please)[!.?\s]*$/i.test(q)
    && !/\b(?:no (?:diagram|visual|chart|mind map|flowchart)|(?:only|just) (?:text|code|the code)|text[- ]only|without (?:a |any )?(?:diagram|visual|chart|flowchart|mind map)|don't (?:include|draw) (?:a )?(?:diagram|flowchart|mind map))\b/i.test(q)
    && !/^\s*(?:translate|rewrite|rephrase|proofread|correct the grammar|write an email|remember|forget|give (?:me )?(?:only )?the links)\b/i.test(q)
    && !/\b(?:source links|references only|citations only|just the answer)\b/i.test(q)
    && (q.length>=3 || /^[\p{L}\p{N}]{2}$/u.test(q));
}
const stepHeading=/^(?:working steps|working principle|working|working of .+|how .+ works|how it works|how it is done|step[- ]by[- ]step(?: guide)?|(?:process |working )?steps|process|process flow|flowchart|flow chart|workflow|sequence|stages(?: of .+)?|procedure|mechanism)$/i;
const mapHeading=/^(?:key concepts|key ideas|key points|mind map|concept map|main (?:parts|components|features|concepts)|components(?: of .+)?|parts(?: of .+)?|structure(?: of .+)?|types(?: of .+)?|features|advantages|disadvantages|comparison|overview|classification)$/i;
function heading(line){
  const s=line.trim();
  if(!s||/^\d+[.)]\s|^[-+*]\s|^\|/.test(s))return null;
  const t=clean(s).replace(/[:：]\s*$/,"").trim();
  if(stepHeading.test(t))return "flow";
  if(mapHeading.test(t))return "map";
  return /^#{1,6}\s|^\*\*[^*]+\*\*[:：]?$/.test(s)?"other":null;
}
// Only explicit concept names or complete short list labels become cards.
// Keep the original detail in Markdown when repairing malformed list rows.
function labelledParts(text){
  let raw=String(text||"").trim();
  // Qwen occasionally wraps an entire "label | definition" row in bold.
  if(/^\*\*[^*]+\*\*$/.test(raw))raw=raw.slice(2,-2);
  let m=raw.match(/^\*\*([^*\n]{2,65}?)\*\*\s*(?:[:：|]\s*|[-–—]\s+)?\s*(.+)$/);
  if(!m)m=raw.match(/^([^|:*\n]{2,65}?)(?:\s*\|\s*|\s*[:：]\s*|\s+[-–—]\s+)(.+)$/);
  if(!m)return null;
  const label=clean(m[1]).replace(/[:：|–—-]+$/,"").trim(),detail=m[2].trim();
  if(label.length<2||label.length>55||label.split(/\s+/).length>9||
     /[|!?;<>]/.test(label)||/[.]$/.test(label)||/\b(?:to|of|by|with|these|the|and|or|for)$/i.test(label)||
     !detail||/^[:：|\s]+$/.test(detail))return null;
  return {label,detail};
}
function splitItem(text){
  const part=labelledParts(text);
  if(part){
    const detail=clean(part.detail);
    return {label:part.label,detail};
  }
  const raw=clean(text);
  // Do NOT manufacture labels by splitting prose at the fifth word.
  if(raw.length>=2&&raw.length<=45&&raw.split(/\s+/).length<=6&&
     !/[.!?;:|<>]/.test(raw)&&! /\b(?:to|of|by|with|these|the|and|or|for)$/i.test(raw))
    return {label:raw,detail:""};
  return null;
}
function normalizeStudyAnswer(answer,question){
  const original=String(answer||"");
  // User-requested code/tables and fenced content retain their original layout.
  if(/\b(?:table|code|csv|markdown syntax|syntax example)\b/i.test(question))return original;
  const lines=original.split(/\r?\n/);
  let fence="",tableLines=new Set(),outside=[];
  for(let i=0;i<lines.length;i++){
    const f=lines[i].match(/^\s*(`{3,}|~{3,})/);
    if(f){if(!fence)fence=f[1][0];else if(fence===f[1][0])fence="";outside[i]=false;continue;}
    outside[i]=!fence;
    // Standard Markdown tables may omit the surrounding pipes.
    if(outside[i]&&/^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i])){
      for(let j=i-1;j>=0&&outside[j]&&lines[j].includes("|");j--)tableLines.add(j);
      tableLines.add(i);
      for(let j=i+1;j<lines.length&&lines[j].trim()&&lines[j].includes("|");j++)tableLines.add(j);
    }
  }
  const rowAt=i=>{
    if(!outside[i]||tableLines.has(i)||/^\s*\|/.test(lines[i]))return null;
    const m=lines[i].match(/^\s*(?:(\d{1,2}[.)]|[-*+])\s+)?(.+)$/);
    if(!m||!m[2].trim())return null;
    const raw=m[2].trim(),part=labelledParts(raw);
    if(!part)return null;
    const malformed=/^\*\*[^*]+\*\*$/.test(raw)||/^(?:\*\*)?[^|]{2,65}\|/.test(raw);
    return {prefix:m[1]||"-",part,malformed,listed:!!m[1]};
  };
  for(let i=0;i<lines.length;){
    const first=rowAt(i);
    if(!first){i++;continue;}
    let j=i+1;while(j<lines.length&&rowAt(j))j++;
    const run=Array.from({length:j-i},(_,n)=>rowAt(i+n));
    if(run.some(r=>r.malformed)&&(run.length>=2||first.malformed)){
      for(let k=i;k<j;k++){
        const r=run[k-i];
        lines[k]=r.prefix+" **"+r.part.label+":** "+r.part.detail;
      }
    }
    i=j;
  }
  // Recognize standalone educational headings, not ordinary prose.
  for(let i=0;i<lines.length;i++){
    if(!outside[i]||tableLines.has(i))continue;
    const raw=lines[i].trim(),h=heading(raw);
    if((h==="map"||h==="flow")&&!/^#{1,6}\s/.test(raw)&&
       /^\s*(?:Key concepts|Key ideas|Key points|Working steps|Working principle|Main components|Main parts|Components|Process|Steps|Stages|Overview)\s*[:：]?\s*$/i.test(raw))
      lines[i]="### "+clean(raw).replace(/[:：]$/,"");
  }
  // Repair the exact list-first + one overview paragraph shape without
  // rewriting the model's facts or reordering other sections.
  const joined=lines.join("\n");
  const introLast=joined.match(/^\s*(### (?:Key concepts|Key ideas|Key points|Main components|Main parts|Components)\s*\n)(\n?(?:[-*+]\s+[^\n]+\n){2,})\s*\n([^\n]+)\s*$/i);
  if(introLast){
    const overview=introLast[3].trim();
    if(overview.length>=65&&!/^(?:#|[-*+]|\d+[.)]|Note\b|In conclusion\b|Finally\b|In summary\b|For example\b|Overall\b|Let me know\b)/i.test(overview)&&
       /[.!?]$/.test(overview)){
      return overview+"\n\n"+introLast[1].trim()+"\n\n"+introLast[2].trim();
    }
  }
  return joined;
}
function unique(rows){
  const out=[],seen=new Set();
  for(const row of rows){if(!row)continue;const key=row.label.toLocaleLowerCase();if(seen.has(key))continue;seen.add(key);out.push(row);if(out.length>=6)break;}
  return out;
}
function topic(question){
  let t=clean(question).replace(/[?!.]+$/,"").trim();
  t=t.replace(/^(?:please\s+)?(?:can (?:you|u|yu)\s+)?(?:draw|construct|create|explain|describe|show me|show|tell me about|get me|give me|make|what (?:is|are))\s+/i,"");
  t=t.replace(/^(?:a\s+)?(?:mind[ -]?map|concept[ -]?map|flow[ -]?chart)\s+(?:of|for|about|on)\s+/i,"");
  const how=t.match(/^how (?:does|do)\s+(.+?)\s+(?:work|works|function|operate)$/i);
  if(how)t=how[1];
  else t=t.replace(/^how (?:does|do|to)\s+/i,"");
  t=t.replace(/^(?:working of|the different|different)\s+/i,"").replace(/^(?:the|a|an)\s+/i,"").trim();
  t=clip(t,55);
  return t?t[0].toLocaleUpperCase()+t.slice(1):"Main topic";
}
function tableItems(lines){
  const rows=lines.filter(l=>/^\s*\|.+\|\s*$/.test(l)).map(l=>l.trim().slice(1,-1).split("|").map(clean));
  const separator=rows.findIndex(r=>r.length>=2&&r.every(x=>/^:?-{2,}:?$/.test(x)));
  if(separator<1)return [];
  return unique(rows.slice(separator+1).filter(r=>r[0]&&r[1]&&!r.every(x=>/^:?-{2,}:?$/.test(x))).map(r=>({label:clip(r[0],45),detail:clip(r.slice(1).filter(Boolean).join(" · "),600)})));
}
function studySpecFromAnswer(answer,question,studyNotes=[]){
  if(!wantsStudyVisual(question))return "";
  const raw=stripVisualBlocks(normalizeStudyAnswer(answer,question));
  const plain=raw.replace(/^\s*```[^\n]*\n[\s\S]*?(?:^\s*```[ \t]*$|(?![\s\S]))/gm,"");
  if(!plain.trim()||/^(?:I (?:can(?:not|['’]t)|could(?:n['’]t| not)|don['’]t know|am unable|need more)|Which topic|Please (?:clarify|provide|specify)|No internet|Web search unavailable|Sorry[,!. ])/i.test(plain.trim()))return "";
  const lines=plain.split(/\r?\n/).filter(l=>!/^\s*(?:\*?(?:Offline knowledge|Built-in GK|Knowledge Vault|Retrieved web sources|Saved web sources)|\[|https?:)/i.test(l));
  let group={kind:"other",items:[],numbered:0},groups=[group];
  for(const line of lines){
    const type=heading(line);
    if(type){group={kind:type,items:[],numbered:0};groups.push(group);continue;}
    const m=line.match(/^\s*(?:(\d{1,2})[.)]\s+|[-*+]\s+)(.+)$/);
    if(m){const item=splitItem(m[2]);if(item){group.items.push(item);if(m[1])group.numbered++;}}
  }
  const best=(kind,minNum=0)=>groups.find(g=>g.kind===kind&&unique(g.items).length>=2&&g.numbered>=minNum);
  const mapFirst=explicitMap.test(question)||(mapIntent.test(question)&&!explicitFlow.test(question)&&!flowIntent.test(question));
  const orderedGroup=groups.find(g=>g.kind!=="map"&&g.numbered>=2&&g.numbered===g.items.length&&unique(g.items).length>=2);
  const flow=best("flow",2)||(!mapFirst&&flowIntent.test(question)&&(!mapIntent.test(question)||explicitFlow.test(question))?orderedGroup:null);
  if(flow&&!mapFirst&&(flow.items.length>6||flow.numbered!==flow.items.length))return "";
  let items=[],kind="map";
  if(flow&&!mapFirst){kind="flow";items=unique(flow.items);}
  else{
    const concepts=best("map");
    if(concepts)items=unique(concepts.items);
    else if(flow&&mapFirst)items=unique(flow.items);
    else{
      // Only use numbered rows as a sequence when the question actually asks
      // for a process; a list of categories never becomes a false flowchart.
      const ordered=groups.find(g=>g.kind!=="map"&&g.numbered>=2&&unique(g.items).length>=2);
      if(ordered&&!mapFirst&&flowIntent.test(question)&&!mapIntent.test(question)){kind="flow";items=unique(ordered.items);}
      else items=unique(groups.flatMap(g=>g.items));
    }
  }
  if(items.length<2){kind="map";items=tableItems(lines);}
  if(items.length<2)return "";
  // Flow descriptions are assigned only when they can be shown without
  // duplicating or losing the original answer. The fallback is a label-only
  // visual, not a sentence cut at an arbitrary character count.
  if(items.some(item=>Array.from(item.label).length>45))return "";
  const cards=items.map(item=>({label:item.label,detail:kind==="map"?alternativeCue(item.label,item.detail,studyNotes,raw):""}));
  return kind==="flow"?{kind:"flow",title:"Flowchart",items:cards}:{kind:"map",title:"Mind map",center:topic(question),items:cards};
}

// Keep the model's short, complementary card notes out of the visible answer.
// The reserved section is always last; no extra inference or executable code.
const cueMarker = "```nexus-study";
function markerTail(s){
  const lower=s.toLowerCase();
  for(let n=Math.min(cueMarker.length-1,lower.length);n>0;n--){
    if(lower.endsWith(cueMarker.slice(0,n)))return n;
  }
  return 0;
}
export function createStudyStreamFilter(){
  let pending="", hidden=false;
  return {
    push(token){
      if(hidden)return "";
      pending+=String(token||"");
      const i=pending.toLowerCase().indexOf(cueMarker);
      if(i>=0){const visible=pending.slice(0,i);hidden=true;pending="";return visible;}
      const keep=markerTail(pending);
      const visible=pending.slice(0,pending.length-keep);
      pending=pending.slice(pending.length-keep);
      return visible;
    },
    finish(){
      const visible=hidden||markerTail(pending)>=8?"":pending;
      pending="";return visible;
    }
  };
}
export function splitStudyNotes(raw){
  const s=String(raw||""), i=s.toLowerCase().indexOf(cueMarker);
  if(i<0){
    const tail=markerTail(s);
    return {text:tail>=8?s.slice(0,-tail):s,notes:[],hasNotes:tail>=8};
  }
  const text=s.slice(0,i),suffix=s.slice(i+cueMarker.length, i+cueMarker.length+8000);
  const end=suffix.indexOf("```");
  // If generation was truncated, use completed rows only.
  let rows=end>=0?suffix.slice(0,end).split(/\r?\n/):suffix.split(/\r?\n/).slice(0,-1);
  const notes=[];
  for(const row of rows){
    const m=row.trim().replace(/^[-*]\s+|^\d+[.)]\s+/,"").match(/^([^|]{2,90})\|([^|]{2,160})$/);
    if(!m)continue;
    const label=clean(m[1]), detail=clean(m[2]);
    if(label.length<2||label.length>65||detail.length<3||detail.length>100||/[<>]|https?:\/\//i.test(label+" "+detail))continue;
    notes.push({label,detail});
    if(notes.length>=12)break;
  }
  return {text,notes,hasNotes:true,complete:end>=0,after:end>=0?s.slice(i+cueMarker.length+end+3):"",body:end>=0?suffix.slice(0,end):suffix};
}
const key=s=>clean(s).replace(/\([^)]*\)/g,"").toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const words=s=>clean(s).toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const canonical=s=>words(s).join(" ");
function repeats(cue,source){
  const a=canonical(cue), b=canonical(source);
  if(!a)return true;
  if((" "+b+" ").includes(" "+a+" "))return true;
  const aw=words(cue);
  if(aw.length<4)return false;
  const sa=new Set(aw);
  const sentences=String(source).split(/[.!?\n;]+/);
  return sentences.some(sentence=>{
    const sb=new Set(words(sentence));
    const common=[...sa].filter(w=>sb.has(w)).length;
    return common/Math.max(sa.size,sb.size,1)>=.78;
  });
}
function alternativeCue(label,detail,notes,answer){
  const k=key(label), source=String(detail||"");
  const generated=notes.find(n=>key(n.label)===k && k && !repeats(n.detail,answer) && !repeats(n.detail,label));
  if(generated)return generated.detail;
  const direct=source.match(/^(.+?[.!?])\s+(?:Example|Application|Memory cue):\s+(.+)$/i);
  if(direct){
    const cue=clean(direct[2]);
    if(cue.length>=3&&cue.length<=120&&!repeats(cue,direct[1])&&!repeats(cue,label)&&!/[<>]|https?:\/\//i.test(cue))return cue;
  }
  // If Qwen omits its second wording, prefer examples already supported by
  // the main answer rather than guessing new facts or copying the definition.
  const ex=source.match(/(?:\b(?:examples? include|applications? include|used in|used for|common in|such as|for example)\s*[:,]?\s+|,\s*like\s+|\b(?:examples?|applications?|use cases?)\s*:\s*)([^.!?;]+)/i);
  if(ex){
    const value=clean(ex[1]).replace(/\s+and\s+/gi," · ");
    if(value&&value.length<=100)return "Examples: "+value;
  }
  const transform=source.match(/^Converts? (.{2,40}?) into (.{2,45}?)[.!]?$/i);
  if(transform)return clip(transform[1]+" → "+transform[2],90);
  // Use a complete, supported phrase instead of unrelated individual words.
  // If there is no safe concise cue, a clean concept label is sufficient.
  const core=source.split(/(?<=[.!?;])\s+/)[0]?.replace(/[.!?]$/,"").trim()||"";
  const clause=core.match(/,\s*((?:performing|holding|storing|providing|enabling|allowing|preventing|controlling|processing)\s+[^,;]+)$/i);
  if(clause&&clause[1].length<=95)return "Role: "+clause[1][0].toUpperCase()+clause[1].slice(1);
  const temporary=core.match(/^Stores? (.{2,50}?) temporarily\b/i);
  if(temporary)return "Temporary storage of "+temporary[1];
  const manages=core.match(/^Manages? ([^,;]{3,75}),/i);
  if(manages)return "Manages: "+manages[1];
  const compact=core.replace(/^(?:It (?:is used to|helps to)|Focuses on enabling machines to |Enables machines to |Allows machines to )/i,"").trim();
  if(compact!==core&&compact&&compact.length<=95)return compact[0].toUpperCase()+compact.slice(1);
  return "";
}

// The normal path uses ordinary prose. If a small model nevertheless emits
// the older card-only format, recover its real text rather than discarding it.
export function recoverStudyReply(raw){
  const result=splitStudyNotes(raw);
  if(!result.hasNotes)return {...result,salvaged:false};
  const visible=[result.text,result.after||""].filter(s=>s.trim()).join("\n\n");
  const substantive=visible.replace(/^\s*#{1,6}\s+.*$/gm,"").replace(/^\s*\*\*[^*]+\*\*\s*:?\s*$/gm,"").trim();
  if(substantive)return {...result,text:visible,salvaged:false};
  if(result.notes.length){
    // Keep model-supplied statements exactly; no invented definitions.
    const bullets=result.notes.map(n=>"- "+n.label+": "+n.detail).join("\n");
    return {...result,text:(visible.trim()?visible.trim()+"\n\n":"")+bullets,salvaged:true};
  }
  // Keep readable payloads from older wrappers without inventing definitions.
  // Empty or syntax-only fragments remain empty and trigger a plain-text retry.
  const body=String(result.body||"").trim().replace(/^\s*\x60{3}[^\n]*$/gm,"").trim();
  if(/[\p{L}\p{N}]{2}/u.test(body)&&!/^\s*[{}\[\],:"]*\s*$/.test(body)){
    return {...result,text:[visible,body].filter(x=>x.trim()).join("\n\n"),salvaged:true};
  }
  return {...result,text:"",salvaged:false};
}
// Flow steps need a complete thought; do not present a length-cut fragment
// as a finished description. No extra model request or invented paraphrase.
function fullSentence(text){
  return typeof text==="string" && text.trim().length>0 &&
    /[.!?。！？।]$/.test(text.trim()) && !/(?:\.{2,}|…)\s*$/.test(text) &&
    !/[\[\]<>\x60*_]|https?:\/\//i.test(text);
}
function checkedDiagram(spec){
  if(!spec)return "";
  const serialized=JSON.stringify(spec);
  // Same validation that the UI uses: never remove message text if the
  // corresponding card could not actually be displayed.
  return parseVisual(serialized)?visualBlock(spec):"";
}
function locateFlowRows(answer,spec){
  // Refuse editing structure containing code or special links; keep the
  // original text and use a label-only sequence in these rare cases.
  if(/^\s*(?:\x60{3,}|~{3,})/m.test(answer))return null;
  const lines=String(answer).split(/\r?\n/);
  const hits=[];
  for(let i=0;i<lines.length;i++){
    if(!/^\d{1,2}[.)]\s+/.test(lines[i]))continue;
    const rows=[];
    let j=i;
    while(j<lines.length){
      const m=lines[j].match(/^(\d{1,2})[.)]\s+(.+)$/);
      if(!m)break;
      const part=labelledParts(m[2]);
      if(!part)break;
      const raw=part.detail.replace(/\*\*(Result|Outcome):\*\*/gi,"$1:").replace(/\*\*(Result|Outcome)\*\*:/gi,"$1:");
      rows.push({index:j,num:Number(m[1]),label:part.label,raw,detail:clean(raw)});
      j++;
      while(j<lines.length&&!lines[j].trim())j++;
    }
    // Only a complete independent list of all the diagram steps can move.
    // Nested paragraphs, continuation lines and omitted steps are not edited.
    const begins=!i||!lines[i-1].trim()||heading(lines[i-1])==="flow";
    const ends=j>=lines.length||(!/^\s*\d+[.)]\s+|^\s+\S/.test(lines[j])&&(!lines[j-1]?.trim()||heading(lines[j])));
    if(begins&&ends&&rows.length===spec.items.length&&rows.length>=2&&rows.length<=6&&
      rows.every((r,k)=>r.num===k+1&&r.label===spec.items[k].label&&fullSentence(r.raw)&&
        Array.from(r.detail).length<=1200&&r.detail===r.raw.trim())){
      // Unambiguous only; a second matching sequence is never silently removed.
      let start=i;
      if(i>0&&heading(lines[i-1])==="flow")start=i-1;
      else if(i>1&&!lines[i-1].trim()&&heading(lines[i-2])==="flow")start=i-2;
      hits.push({lines,rows,start,end:j});
    }
    i=Math.max(i,j-1);
  }
  return hits.length===1?hits[0]:null;
}
function separateResult(r){
  const m=r.raw.match(/^(.+?[.!?。！？।])\s+\*{0,2}(?:Result|Outcome)\*{0,2}:\*{0,2}\s+(.+)$/i);
  if(!m)return null;
  const explanation=m[1].trim(),cue=m[2].trim();
  if(!fullSentence(explanation)||!fullSentence(cue)||cue.length>220||
     repeats(cue,explanation)||repeats(cue,r.label))return null;
  return {explanation,cue};
}
function prepareFlowPresentation(answer,spec,question){
  const plain={text:answer,diagram:checkedDiagram(spec)};
  if(/\b(?:table|code|csv|verbatim|exact wording|textual steps)\b/i.test(question))return plain;
  const located=locateFlowRows(answer,spec);
  if(!located)return plain;
  const {lines,rows,start,end}=located;
  const results=rows.map(separateResult);
  if(results.every(Boolean)&&new Set(results.map(x=>canonical(x.cue))).size===results.length&&
     results.every(r=>!results.some(other=>repeats(r.cue,other.explanation)))){
    // Explicit model-supplied alternative sentences: the detailed text stays
    // above, the different result is displayed only inside its flow card.
    const visual={...spec,items:rows.map((r,i)=>({label:r.label,detail:results[i].cue}))};
    const diagram=checkedDiagram(visual);
    if(diagram){
      const byIndex=new Map(rows.map((r,i)=>[r.index,r.num+". **"+r.label+":** "+results[i].explanation]));
      return {text:lines.map((l,i)=>byIndex.get(i)??l).join("\n"),diagram};
    }
  }
  // No reliable separate results? Make the chart itself the working-step
  // explanation, retaining the full step detail exactly once, alongside the
  // intro, component definitions and other sections. Do not guess new facts.
  const visual={...spec,items:rows.map(r=>{
    const parts=r.detail.match(/^(.+?[.!?。！？।])\s+(?:Result|Outcome):\s+(.+)$/i);
    const detail=parts&&canonical(parts[1])===canonical(parts[2])?parts[1]:r.detail;
    return {label:r.label,detail};
  })};
  const diagram=checkedDiagram(visual);
  if(!diagram)return plain;
  const remaining=[lines.slice(0,start).join("\n").trimEnd(),lines.slice(end).join("\n").trimStart()].filter(x=>x.trim()).join("\n\n").trim();
  return {text:remaining,diagram};
}
export function studyVisualFromAnswer(answer,question,studyNotes=[]){
  const spec=studySpecFromAnswer(answer,question,studyNotes);
  return checkedDiagram(spec);
}
export function prepareStudyPresentation(answer,question,studyNotes=[]){
  answer=normalizeStudyAnswer(answer,question);
  const spec=studySpecFromAnswer(answer,question,studyNotes);
  if(!spec)return {text:answer,diagram:""};
  if(spec.kind==="flow")return prepareFlowPresentation(answer,spec,question);
  // Do not edit examples-only requests or unrelated code.
  if(spec.kind!=="map"||/\b(?:give|show|list|provide|explain)\s+(?:me\s+)?(?:some\s+)?(?:examples|applications|use cases)\b/i.test(question)){
    return {text:answer,diagram:checkedDiagram(spec)};
  }
  const diagram=checkedDiagram(spec);
  if(!diagram)return {text:answer,diagram:""};
  const selected=new Map(spec.items.map(item=>[key(item.label),item.detail]));
  let fenced=false;
  const text=String(answer).split("\n").map(line=>{
    if(/^\s*\x60{3}/.test(line)){fenced=!fenced;return line;}
    if(fenced)return line;
    const row=line.match(/^\s*(?:\d{1,2}[.)]|[-*+])\s+(.+)$/);
    if(!row)return line;
    const item=splitItem(row[1]);
    if(!item)return line;
    // Move a trailing explicit Example: sentence only after a real definition,
    // and only when the exact full sentence actually exists in the map card.
    const m=line.match(/^(.*?[.!?])\s+(?:\*\*)?(?:Example|Application|Memory cue)(?:\*\*)?:\s*(?:\*\*)?\s*(.+)$/i);
    if(!m||!m[2].trim())return line;
    const definition=splitItem(m[1].replace(/^\s*(?:\d{1,2}[.)]|[-*+])\s+/,""));
    if(!definition?.detail||canonical(definition.detail).length<5)return line;
    const cue=clean(m[2]),actual=selected.get(key(item.label));
    if(!actual||canonical(actual)!==canonical(cue))return line;
    // Do not move formatted links, code, citations or source evidence.
    if(/[\[\]\x60<>]|https?:\/\//i.test(m[2]))return line;
    return m[1];
  }).join("\n");
  return {text,diagram};
}
