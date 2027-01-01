import { workspaceScope } from './workspaceScope';
import { generalKnowledge } from './generalKnowledge';
import { isCurrentQuestion, normalizeQuestion, hasSensitiveData, personalConversation } from './conversationRouting';
const key = () => 'nexus_vault_' + workspaceScope().uid;
export function vaultItems(){try{return JSON.parse(localStorage.getItem(key())||'[]')}catch{return []}}
export function clearVault(){localStorage.removeItem(key())}
export function wantsWeb(q){return isCurrentQuestion(q) || /\b(latest|current|today|news|real.time|live|search the web|look up|recent|weather|price|now|incumbent|this week|this month|yesterday|last week|last month|past \d+ days|last \d+ days|202[5-9])\b/i.test(q)}
const stop=new Set('what who is are the a an of in on for to from with me tell about please give how can you your latest current today recent news updates information'.split(' '));
const aliases={ai:'artificial intelligence',cm:'chief minister',pm:'prime minister',js:'javascript',db:'database',tech:'technology',announcements:'updates',technologies:'technology'};
function words(q){return new Set(String(q).toLowerCase().replace(/[^\p{L}\p{N} ]/gu,' ').split(/\s+/).flatMap(w=>(aliases[w]||w).split(' ')).filter(w=>w.length>1&&!stop.has(w)))}
export function rankKnowledge(q,items){const terms=words(q);if(!terms.size)return [];return items.map(item=>{const title=words(item.query||item.title), body=words((item.sources||[]).map(s=>s.title+' '+s.description).join(' '));let hit=0,score=0;for(const w of terms){if(title.has(w)){hit++;score+=3}else if(body.has(w)){hit++;score+=1}}return {item,score,coverage:hit/terms.size,hit}}).filter(x=>x.coverage>=0.6&&x.hit>=Math.min(2,terms.size)).sort((a,b)=>b.score-a.score||String(b.item.date).localeCompare(String(a.item.date))).map(x=>x.item)}
export function localEvidence(q){const item=rankKnowledge(q,vaultItems())[0];if(item?.sources?.length)return {...item,cached:true};if(!wantsWeb(q)){const matches=rankKnowledge(q,generalKnowledge).slice(0,2);if(matches.length)return {kind:'reference',sources:matches.flatMap(x=>x.sources)}}return null}
function normalizeSource(value){try{const u=new URL(value);u.hash="";for(const k of [...u.searchParams.keys()])if(/^(utm_.*|fbclid|gclid|ref|mc_cid|mc_eid)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return u.hostname.toLowerCase().replace(/^www\./,"")+u.pathname.replace(/\/+$/,"")+u.search}catch{return ""}}
// Saved answers are scoped to an exact question, or a narrowly normalized
// officeholder question with the same office and place. Never use fuzzy
// source matching to replay an answer for a different current fact.
function snapshotKey(value) {
 const q=normalizeQuestion(value).normalize('NFKC').toLowerCase()
   .replace(/’/g,"'").trim().replace(/[?!.\s]+$/u,'').replace(/\s+/g,' ');
 if(!q || !isCurrentQuestion(q) || hasSensitiveData(q) || personalConversation(q))return null;
 const office='(chief minister|prime minister|cm|pm)';
 const lead="(?:(?:who is|who's|name of|tell me who is|what is the name of)\\s+)?(?:the\\s+)?(?:(?:current|present|incumbent|sitting)\\s+)?";
 const place="([\\p{L}][\\p{L} .'-]{0,65})";
 const tail="(?:\\s+(?:now|today|currently|name|yaar|yaaru|yaru))?";
 const forward=q.match(new RegExp('^'+lead+office+'\\s+(?:of|in|for)\\s+'+place+tail+'$','u'));
 const reverse=q.match(new RegExp('^'+lead+place+'\\s+(?:(?:current|present|incumbent|sitting)\\s+)?'+office+tail+'$','u'));
 if(forward||reverse){
   const role=(forward?forward[1]:reverse[2]).replace(/^cm$/,'chief minister').replace(/^pm$/,'prime minister');
   const entity=(forward?forward[2]:reverse[1]).trim().replace(/\s+(?:now|today|currently)$/u,'');
   if(entity && !/\b(?:who|what|which|is|are|and|or|vs|versus|compare|former|previous|first|last|my|our|you|your|his|her|their|this|that|it|here|there)\b/i.test(entity) && !/\b(?:chief minister|prime minister|cm|pm)\b/i.test(entity)){
     return 'office:'+role+':'+entity;
   }
 }
 return 'exact:'+q;
}
export function getSavedCurrentAnswer(query) {
 const topic=snapshotKey(query);
 if(!topic)return null;
 try {
   const rows=vaultItems();
   if(!Array.isArray(rows))return null;
   return rows.map(x=>x.currentAnswer).filter(x=>x?.topic===topic && typeof x?.text==='string' && x.text.trim() && x.text.length<=24000 && typeof x?.retrievedAt==='string' && Number.isFinite(Date.parse(x.retrievedAt)))
     .sort((a,b)=>Date.parse(b.retrievedAt)-Date.parse(a.retrievedAt))[0] || null;
 }catch{return null;}
}
export function saveCurrentAnswer(query,evidence,answer) {
 const topic=snapshotKey(query);
 const text=String(answer||'').trim();
 if(!topic || !text || text.length>24000 || !evidence?.sources?.length || evidence.cached || evidence.kind==='reference' || evidence.error || !Number.isFinite(Date.parse(evidence.date)))return false;
 try{
   const rows=vaultItems();
   if(!Array.isArray(rows))return false;
   // Only attach to the matching successful search already in this workspace.
   // Do not recreate entries if the user cleared the vault during generation.
   const index=rows.findIndex(x=>x.query===query && x.date===evidence.date);
   if(index<0)return false;
   rows[index]={...rows[index],currentAnswer:{topic,text,retrievedAt:evidence.date}};
   localStorage.setItem(key(),JSON.stringify(rows.slice(0,60)));
   return true;
 }catch{return false;}
}
const SEARCH_ENDPOINT = 'http://127.0.0.1:8787/search';
const SEARCH_ERRORS = {
 MISSING_KEY: 'Web search is not configured. Set up your own Tavily API key.',
 PROVIDER_AUTH: 'Tavily authentication failed. Check your configured API key.',
 PROVIDER_LIMIT: 'Tavily search quota or rate limit reached. Check your Tavily account.',
 PROVIDER_TIMEOUT: 'Tavily search timed out. Try again when connected.',
 PROVIDER_UNAVAILABLE: 'The Tavily search provider is unavailable. Try again later.',
 INVALID_REQUEST: 'The search request could not be processed. Try a shorter question.'
};
export async function research(q,mode,signal,{additional=false,excludeUrls=[]}={}){
 const local=()=>{const item=localEvidence(q);if(!additional||!item?.sources)return item;const seen=new Set(excludeUrls.map(normalizeSource));const sources=item.sources.filter(x=>!seen.has(normalizeSource(x.url)));return sources.length?{...item,sources}:null;};
 // Never hide the reason why fresh retrieval failed behind a cached snapshot.
 const fallback = message => {
   const saved = local();
   return saved ? {...saved,error:message + ' Saved information is not a live confirmation.'} : {error:message};
 };
 if(mode==='offline'||(mode==='auto'&&!wantsWeb(q)&&!additional))return local();
 signal?.throwIfAborted();
 if(!navigator.onLine)return fallback('No internet connection. Connect to the internet to verify current information.');
 try {
   const r=await fetch(SEARCH_ENDPOINT,{
     method:'POST',headers:{'Content-Type':'application/json'},
     cache:'no-store',credentials:'omit',
     body:JSON.stringify({query:q,additional,excludeUrls}),
     signal:AbortSignal.any([signal||new AbortController().signal,AbortSignal.timeout(45000)])
   });
   if(!r.ok) {
     let code;
     try { code=(await r.json())?.errorCode; } catch { /* A blocked or older server may not send JSON. */ }
     const message = Object.hasOwn(SEARCH_ERRORS,code) ? SEARCH_ERRORS[code]
       : r.status===403 ? 'The local search server rejected this app origin (HTTP 403).'
       : 'The local search server returned HTTP '+r.status+'. Check the Tavily server terminal.';
     console.warn('[NEXUS] Web search HTTP status:',r.status);
     return fallback(message);
   }
   const {sources,window,error}=await r.json();
   if(!Array.isArray(sources)||!sources.length)return {error:error||'No qualifying evidence found for this request.',window};
   const item={query:q,date:new Date().toISOString(),sources,window};
   try{
     const previous=getSavedCurrentAnswer(q);
     // A fresh search isn't a completed answer yet. Keep the last complete
     // answer with its original retrieval date until a new answer finishes.
     localStorage.setItem(key(),JSON.stringify([{...item,...(previous?{currentAnswer:previous}:{})},...vaultItems().filter(x=>x.query!==q)].slice(0,60)));
   }catch{}
   return item;
 } catch(e) {
   if(signal?.aborted)throw e;
   console.warn('[NEXUS] Web search request failed:',e?.name||'Error');
   return fallback(e?.name==='TimeoutError'
     ? 'The local search request timed out. Try again or check the Tavily server terminal.'
     : 'Cannot reach the local search server at 127.0.0.1:8787. Check that it is running and permits the NEXUS app origin.');
 }
}
