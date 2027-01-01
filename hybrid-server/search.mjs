import { uniqueNew, isDirectPage } from './sourceQuality.mjs';
import http from 'node:http';
import {dateWindow, publicationDate, withinWindow} from './temporal.mjs';
const allowed=new Set(['http://localhost:5173','http://localhost:4173','http://127.0.0.1:5173','http://127.0.0.1:4173']);
const words=s=>String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
const stop=new Set('who what when where which how is are was were the a an of in on for to with and or current latest verified information provide sources source additional independent verify announcements announcement updates technology technologies this week past days please today now check again me tell about news recent'.split(' '));
const terms=q=>[...new Set(words(q).filter(w=>w.length>1&&!stop.has(w)))];
const social=/(^|\.)(facebook\.com|instagram\.com|youtube\.com|youtu\.be|tiktok\.com|x\.com|twitter\.com|reddit\.com|threads\.net|threads\.com|linkedin\.com|blackall\.ai)$/i;
const trusted=/(^|\.)(reuters\.com|apnews\.com|bbc\.com|bbc\.co\.uk|thehindu\.com|indianexpress\.com|python\.org|microsoft\.com|google\.com|aws\.amazon\.com|openai\.com|nature\.com|acm\.org|ieee\.org)$/i;
const socialRequested=q=>/\b(facebook|instagram|youtube|tiktok|reddit|twitter|social media)\b/i.test(q);
// Evidence checks are conservative heuristics, not factual verification.
const modelRelease=q=>/\b(?:models?|llms?)\b/i.test(q)&&/\b(?:releases?|released|launch(?:es|ed)?|announcements?|unveil(?:ed|s)?)\b/i.test(q);
const incumbent=q=>/\b(?:current|incumbent|sitting|present)\b/i.test(q)&&/\b(?:minister|president|governor|mayor|prime minister|ceo)\b/i.test(q);
const officialHost=h=>/(^|\.)(gov\.in|nic\.in|gov|gov\.uk)$/.test(h);
const modelLabs=/(^|\.)(openai\.com|anthropic\.com|deepmind\.google|blog\.google|ai\.google|ai\.meta\.com|mistral\.ai|deepseek\.com|qwenlm\.github\.io|qwenlm\.ai|x\.ai|moonshot\.ai|kimi\.com|z\.ai|minimax\.io|minimax\.ai|qwen\.ai|aboutamazon\.com|aws\.amazon\.com|microsoft\.com)$/i;
function evidence(x,q){
 const title=String(x.title||''); const content=String(x.content||''); const host=new URL(x.url).hostname;
 if(incumbent(q)&&(/\b(?:quiz|mcq|solved|question.answer|as of 20\d\d)\b/i.test(title)||/\b(?:testbook\.com|challengerapp\.in|nina\.az)$/.test(host)))return false;
 if(modelRelease(q)){
  if(/countdown|predicted releases|estimated release dates|upcoming models/i.test(title+' '+content))return false;
  if(/\b(?:rumou?rs?|predictions?|forecast|leaks?|expected|upcoming)\b/i.test(title))return false;
  if(!/\b(?:model|llm|gpt|gemini|claude|qwen|deepseek|kimi|grok|llama|mistral)\b/i.test(title+' '+content))return false;
  if(!/\b(?:releases?|released|launch(?:es|ed)?|unveil(?:s|ed)?|introduc(?:es|ed|ing)|announc(?:es|ed)|now available)\b/i.test(title))return false;
  if(/\b(?:martech|roundup|rankings?|lose ground|matches .* tests)\b/i.test(title))return false;
 }
 return true;
}
function rank(results,q,window,excluded=[]){
 const t=terms(q); const seen=new Set(); const seenHosts=new Map();
 return uniqueNew(results,excluded).filter(x=>!window||!publicationDate(x)||withinWindow(x,window)).filter(x=>!window||isDirectPage(x.url)).filter(x=>{try{const u=new URL(x.url);return ['http:','https:'].includes(u.protocol)&&(!social.test(u.hostname)||socialRequested(q))&&!/\b(shocked|blows up|you won.t believe)\b/i.test(x.title||'')}catch{return false}}).filter(x=>evidence(x,q)).map(x=>{
 const title=new Set(words(x.title)), content=new Set(words(x.content));
 const hits=t.filter(w=>title.has(w)||content.has(w)).length;
 const coverage=t.length?hits/t.length:1;
 const host=new URL(x.url).hostname;
 const official=/(^|\.)(gov\.in|nic\.in|gov|gov\.uk|edu)$/.test(host);
 return {x,coverage,rank:(isDirectPage(x.url)?1:0)+coverage*3+t.filter(w=>title.has(w)).length*.25+(official?5:modelRelease(q)&&modelLabs.test(host)?5:trusted.test(host)?2:0)};
 }).filter(y=>y.coverage>=.35).sort((a,b)=>b.rank-a.rank).filter(({x})=>{if(seen.has(x.url))return false;seen.add(x.url);return true}).filter(({x})=>{const host=new URL(x.url).hostname.replace(/^www\./, "");const count=seenHosts.get(host)||0;if(count>=2)return false;seenHosts.set(host,count+1);return true}).slice(0,5).map(({x})=>({title:String(x.title||'').slice(0,180),url:x.url,publishedDate:publicationDate(x),description:String(x.content||'').slice(0,1400)}));
}
async function search(query,news=false,advanced=false,signal,window){
 const r=await fetch('https://api.tavily.com/search',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${process.env.TAVILY_API_KEY}`},body:JSON.stringify({query,search_depth:advanced?'advanced':'basic',max_results:10,...(!socialRequested(query)?{exclude_domains:['facebook.com','instagram.com','youtube.com','youtu.be','tiktok.com','x.com','twitter.com','reddit.com','threads.net','threads.com','linkedin.com','blackall.ai']}:{}),topic:news?'news':'general',...(window?{start_date:window.start,end_date:window.end}:news?{time_range:'week'}:{})}),signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
 if(!r.ok)throw Error('Provider error '+r.status);const data=await r.json();return Array.isArray(data.results)?data.results:[];
}
http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 if(!allowed.has(origin)){
  console.warn('[NEXUS] Search request rejected: unapproved origin '+JSON.stringify(String(origin||'(missing)').slice(0,200)));
  res.writeHead(403,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});return res.end(JSON.stringify({error:'Unapproved app origin'}));
 }
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
 if(req.url!=='/search'){res.writeHead(404);return res.end()}
 if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
 if(req.method!=='POST'){res.writeHead(405);return res.end()}
 const controller=new AbortController();res.on('close',()=>controller.abort());
 try{let body='';for await(const c of req){body+=c;if(body.length>12000)throw Error('Request too large')}
 const {query,additional,excludeUrls}=JSON.parse(body); const excluded=Array.isArray(excludeUrls)?excludeUrls.filter(x=>typeof x==='string').slice(0,60):[];if(typeof query!=='string'||!query.trim()||query.length>1000)throw Error('Invalid query');
 if(!process.env.TAVILY_API_KEY)throw Error('Missing API key');
 const window=dateWindow(query);
 const officialOnly=/\bofficial sources only\b/i.test(query);
 const news=!!window||/\b(news|headlines|breaking news|past 7 days|past week|this week)\b/i.test(query);
 const clean=query.replace(/(?:[?.!]|\n)\s*(?:give|provide|include|list|show)\s+(?:model names|names|release dates|dates|source links|official sources|sources|citations)[^?]*$/i, "").replace(/ — additional independent sources$/i,'').replace(/\bprovide (?:the )?(?:latest )?(?:verified )?information with sources\b/gi,'').trim();
 let results=await search(clean,news,false,controller.signal,window);let sources=rank(results,clean,window,excluded);
 if(sources.length<3 || (incumbent(clean)&&!sources.some(x=>officialHost(new URL(x.url).hostname))) || (modelRelease(clean)&&!sources.some(x=>modelLabs.test(new URL(x.url).hostname)))){const refined=clean.replace(/\b(please|verified|latest|today|now)\b/gi,'').replace(/\s+/g,' ').trim()||clean;try{results=results.concat(await search(refined+(modelRelease(clean)?" officially released AI language models launch announcement model availability":incumbent(clean)?" official government incumbent office holder":news?" recent announcements":" official sources"),news,true,controller.signal,window));sources=rank(results,clean,window,excluded)}catch(e){console.warn('Search retry failed:',e.message)}}
 if(officialOnly && modelRelease(clean)) {
 const primary = x=>{try{return modelLabs.test(new URL(x.url).hostname)&&isDirectPage(x.url)}catch{return false}};
 let official=rank(results.filter(primary),clean,window,excluded);
 if(!official.length){try{const extra=await search(clean+" official model announcement release notes",false,true,controller.signal,null);official=rank(extra.filter(primary),clean,window,excluded);}catch(e){console.warn('Official discovery failed:',e.message)}}
 sources=official;
 }
 if(!controller.signal.aborted)res.end(JSON.stringify({sources,window,error:!sources.length?(officialOnly?"No qualifying official announcement found. This does not mean no releases occurred.":"No relevant evidence found for this request."):undefined}));
 }catch(e){
  if(controller.signal.aborted)return;
  const message=String(e?.message||'');
  let errorCode='PROVIDER_UNAVAILABLE';
  if(message==='Missing API key')errorCode='MISSING_KEY';
  else if(/^Provider error (?:401|403)$/.test(message))errorCode='PROVIDER_AUTH';
  else if(/^Provider error (?:402|429)$/.test(message))errorCode='PROVIDER_LIMIT';
  else if(e?.name==='TimeoutError')errorCode='PROVIDER_TIMEOUT';
  else if(message==='Invalid query'||message==='Request too large'||e instanceof SyntaxError)errorCode='INVALID_REQUEST';
  console.warn('[NEXUS] Search failed:',errorCode);
  res.writeHead(errorCode==='INVALID_REQUEST'?400:503);
  res.end(JSON.stringify({error:'Search unavailable',errorCode}));
 }
}).listen(8787,'127.0.0.1',()=>console.log('NEXUS search ready on 8787'));
