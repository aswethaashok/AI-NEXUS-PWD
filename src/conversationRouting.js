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

export function isCurrentQuestion(q) {
  return /\b(?:latest|current|recent|today's|breaking)\s+(?:\w+\s+){0,3}(?:news|releases?|versions?|updates?|announcements?|prices?|weather|chief minister|prime minister|cm|pm|president|events?|results?|rates?)\b|\b(?:who is (?:the )?(?:current )?(?:cm|pm|chief minister|prime minister|president)|weather (?:in|today)|stock price|exchange rate|past \d+ days|last \d+ days|this week|this month)\b/i.test(q);
}

// Clear requests to retrieve real URLs or cite sources, not programming uses
// of the word "link" (e.g. "link CSS", "linked list", "symbolic link").
export function isLinkList(q) {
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
