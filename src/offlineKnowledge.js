import pack from "./offlineKnowledgePack";

// Exact normalized subject lookup; deliberately no fuzzy guesses between
// distinct people, places, dates, nationalities or concepts.
const clean = value => String(value||"").normalize("NFKC").toLowerCase()
  .replace(/[’‘]/g,"'").replace(/\bwho's\b/g,"who is").replace(/\bwhat's\b/g,"what is")
  .replace(/\b(?:yu|u)\b/g,"you")
  .replace(/(?<=\w)'(?=s\b)/g,"") // India’s capital -> Indias capital
  .replace(/[?!.,:;]+/g," ").replace(/[‐‑–—]/g,"-").replace(/\s+/g," ").trim();

function subject(value){
  return clean(value)
    .replace(/^(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:please\s+)?(?:(?:tell|give) me\s+)?(?:who is|who are|what is the name of|name of|what is|what are|which is|which are|name)\s+/i,"")
    .replace(/^(?:please\s+)?(?:tell me|give me|show me)\s+/i,"")
    .replace(/^the\s+/i,"")
    .replace(/^(?:current|present|incumbent|sitting|latest)\s+/i,"")
    .replace(/\s+(?:now|today|currently|name|yaar|yaaru|yaru|enna|ennaa|please)$/i,"").trim()
    .replace(/^a[n]?\s+/i,"")
    .replace(/\b(of|in|to|from|on|for) the\b/g,"$1");
}
const index=new Map();
const add=(value,entry)=>{
  const k=subject(value);
  if(!k)return;
  if(index.has(k) && index.get(k)?.id!==entry.id)index.set(k,null);
  else if(!index.has(k))index.set(k,entry);
};
for(const entry of pack){
  for(const region of entry.regions)for(const role of entry.roles){
    for(const r of [role,"current "+role,"present "+role]){
      for(const variant of [region+" "+r,region+"'s "+r,region+" oda "+r,r+" of "+region,r+" in "+region,r+" for "+region,r+" "+region,r+" name of "+region,r+" name in "+region])add(variant,entry);
    }
  }
  for(const q of [...entry.standalone,...entry.extra])add(q,entry);
}
export function findOfflineFact(value){
  // Never turn an explicit historical, extended, quoted or multi-part request
  // into a short answer. Only exact registered subject keys can match.
  if (/^(?:please\s+)?who is (?:the )?(?:(?:current|present) )?(?:cm|chief minister|pm|prime minister|president|governor)(?: now| today| currently)?$/.test(clean(value))) return null;
  return index.get(subject(value))||null;
}
export function formatOfflineFact(entry){
  if(!entry)return "";
  if(entry.kind==="gk"){
    return entry.answer + (/^Geography: (?:capitals|currencies)$/.test(entry.category)
      ? "\n\n*Built-in GK · December 2026 reference, not live-verified.*" : "");
  }
  return entry.answer+"\n\n*Offline knowledge · source checked "+entry.checkedAt+(entry.kind==="office"?" · not live-verified":"")+".*\n["+entry.source[0]+"](<"+entry.source[1]+">)";
}
