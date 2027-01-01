import { findOfflineFact } from './offlineKnowledge';

// Normalize common conversational shorthand only outside quoted text, code and URLs.
// The original message remains untouched in chat history and memory.
export function normalizeQuestion(value) {
  const text = String(value || '');
  if (/^\s*(?:remember|forget)\b/i.test(text) || /(?:^|\n)\s*(?:const|let|var|function|class|import|def|SELECT|INSERT)\s+[^\n]*(?:[=({;]|\bFROM\b)/i.test(text)) return text;
  const protectedParts = /(```[\s\S]*?(?:```|$)|`[^`\n]*`|https?:\/\/[^\s]+|"[^"\n]*"|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b)/gi;
  return text.split(protectedParts).map((part, i) => i % 2 ? part : part
    .replace(/\b(get|give|tell|show|send|find|help|teach|recommend|explain(?:\s+to)?)\s+meh\b/gi, '$1 me')
    .replace(/\b(strys|stries)\b/gi, 'stories')
    .replace(/\bstry\b/gi, 'story')
    .replace(/\bnd\b/gi, 'and')
    .replace(/\byu\b/g, 'you')
    .replace(/\b(can|could|would|will|thank|for|with|are|do|did)\s+u\b/gi, '$1 you')
    .replace(/\babt\b/gi, 'about')
    .replace(/\bsmone\b/gi, 'someone')
    .replace(/\bsmthg\b/gi, 'something')
    .replace(/\bfrnship\b/gi, 'friendship')
    .replace(/\btdy\b/gi, 'today')
    .replace(/\b(cad|sql|nosql|html|css|api|ocr)\b/g, x => x === 'nosql' ? 'NoSQL' : x.toUpperCase())
  ).join('').trim();
}

export const hasSensitiveData = q => /\b(?:tvly-|sk-[a-z0-9]|password|passkey|api[ -]?key|secret token|private key|credit card|otp|one.time password)\b|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(q);
export const personalConversation = q => /\b(?:i (?:feel|am feeling|have a crush|am in love|want to die|want to hurt myself)|i'm (?:feeling|in love|suicidal)|my (?:crush|feelings|relationship|password|phone number|address|email)|how do i feel|kill myself|end my life|hurt myself|self.harm|suicid(?:e|al))\b/i.test(q);

// Present-tense officeholder questions are time-sensitive even without "current".
const OFFICE = '(?:chief ministers?|prime ministers?|vice presidents?|presidents?|governors?|mayors?|chief justices?|cji|finance ministers?|home ministers?|foreign ministers?|ministers?|ceos?|cm|pm)';
const OFFICE_CUE = new RegExp('\\b' + OFFICE + '\\b', 'i');

export function isCurrentQuestion(value) {
  const q = normalizeQuestion(value).replace(/’/g, "'").trim();
  const known = findOfflineFact(q);
  if (known?.kind === 'office') return true;
  if (known?.kind === 'gk' || known?.kind === 'fact') {
    return /\b(?:current|latest|present|today|now|currently)\b/i.test(q) && /capital|currency|states|territories/i.test(q);
  }
  // A request to explain, translate or convert text is not a request to
  // look up the facts mentioned inside that text.
  if (/^\s*(?:please\s+)?(?:translate|rewrite|rephrase|correct|proofread|summarize|convert)\b/i.test(q)) return false;
  if (/\b(?:latest|current|recent|today's|breaking)\s+(?:\w+\s+){0,3}(?:news|releases?|versions?|updates?|announcements?|prices?|weather|chief minister|prime minister|cm|pm|president|governor|mayor|ceo|events?|results?|rates?)\b|\b(?:weather (?:in|today)|stock price|exchange rate|past \d+ days|last \d+ days|this week|this month)\b/i.test(q)) return true;
  // Avoid historical and definition questions (e.g. "who was the CM",
  // "what is a CM", "how does a governor work") unless freshness is explicit.
  if (/\b(?:who was|who were|former|previous|first ever|historical|history of)\b/i.test(q) || /\b(?:in|during|before|after|from)\s+(?:18|19|20)\d{2}\b/i.test(q)) return false;
  if (/^\s*(?:what (?:is|are) (?:a|an)\b|what (?:is|are) (?:the )?(?:role|meaning|duties|powers|responsibilities|definition)\b|(?:explain|define)\s+(?:the )?(?:role|meaning|duties|powers|responsibilities|definition)\b|who (?:is|are) (?:a|an)\b)/i.test(q)) return false;
  const officeText = q.replace(/\b\d+(?::\d{2}|\.\d+)?\s*(?:am|pm|cm)\b/gi, "");
  if (OFFICE_CUE.test(officeText)) {
    if (/\bwho\s+(?:is|are)\b|\bwho's\b|\bwho\s+holds?\b|\b(?:yaar|yaaru|yar|yaru|yarru|yāru)\b|\b(?:name|incumbent)\b|\b(?:now|today|currently)\b/i.test(q)) return true;
    if (new RegExp('\\b' + OFFICE + '\\s+(?:of|in|for)\\s+[\\p{L}]', 'iu').test(q) && !/^\s*(?:what|how|why|explain|define|describe|compare)\b/i.test(q)) return true;
    // Short entity-first questions, e.g. "Tamil Nadu CM", "India PM".
    if (new RegExp('^[\\p{L}][\\p{L} .&-]{1,65}\\s+' + OFFICE + '[?.!\\s]*$', 'iu').test(q) && /\s/.test(q) && !/^\s*(?:what|how|why|explain|define|describe|compare|the|a|an|use|role|duties)\b/i.test(q)) return true;
  }
  if (/(?:முதலமைச்சர்|முதல்வர்|பிரதமர்|ஜனாதிபதி|குடியரசுத் தலைவர்)/u.test(q) && /(?:யார்|இப்போது|தற்போது|பெயர்)/u.test(q)) return true;
  if (/\b(?:gold|silver|bitcoin|ethereum|crypto(?:currency)?|petrol|diesel|fuel|stock|share)\s+(?:price|rate)s?\b|\b(?:price|rate)\s+of\s+(?:gold|silver|bitcoin|ethereum|petrol|diesel|fuel)\b|\b(?:weather|forecast)\s+(?:in|at|for)\b|\b(?:election|match|game)\s+(?:result|score)s?\b|\b(?:live|today'?s?)\s+(?:score|results?|news|weather)\b/i.test(q)) return true;
  if (/\b(?:who is|which party is)\s+(?:currently\s+)?(?:ruling|governing)\b|\b(?:ruling party|party in power)\b/i.test(q)) return true;
  if (/^[\p{L}][\p{L} .-]{1,65}\s+(?:weather|forecast)[?.!\s]*$/iu.test(q) && !/^(?:what|how|why|explain|define|describe|compare|the|a|an)\b/i.test(q)) return true;
  if (/\b(?:latest|newest|most recent)\s+(?:[\w.-]+\s+){0,5}(?:release|version|model|news|update|announcement)s?\b/i.test(q)) return true;
  return false;
}

// Clear requests to retrieve real URLs or cite sources, not programming uses
// of the word "link" (e.g. "link CSS", "linked list", "symbolic link").
export function isLinkList(q) {
  if (findOfflineFact(q)) return false;
  return /\b(?:links?|urls?|websites?|sites?)\s*(?:please|online|for me)?[?.!\s]*$/i.test(q)
    && !/^\s*(?:how (?:do|can|to)|explain|what (?:is|are)|define)\b/i.test(q)
    && !/\b(?:hyperlink|symbolic|hard|soft|data|network|shorten|create|make|generate|broken)\s+links?\b/i.test(q)
    || /\b(?:links?|urls?)\s+(?:to|for|about|of)\s+\S/i.test(q)
    && /\b(?:find|give|send|show|share|provide|get|recommend|any|some)\b/i.test(q);
}

export function shouldResearch(question, context = {}) {
  const q = normalizeQuestion(question);
  const topic = context.query || q;
  if (hasSensitiveData(q) || hasSensitiveData(topic) || personalConversation(q) || personalConversation(topic)) return false;
  if (context.unresolved) return false;
  if (context.additional || context.linksOnly || isLinkList(q)) return true;
  if (/\b(?:search (?:the )?(?:web|internet|online)|look up|browse the web|find (?:me )?(?:sources|references|links)|(?:provide|include|give|cite|show|share|send) (?:me )?(?:reliable |official |source )?(?:sources|references|citations|links))\b/i.test(q)) return true;
  return isCurrentQuestion(topic);
}
