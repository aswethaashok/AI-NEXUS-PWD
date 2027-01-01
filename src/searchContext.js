import { normalizeQuestion, isLinkList, hasSensitiveData, personalConversation, isCurrentQuestion } from './conversationRouting';

const followup = /^(?:(?:now|okay|ok|yes|then)[,\s]+)?(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:now|what about now|how about now|check(?:\s+(?:it|that|this))?\s+again|verify(?:\s+(?:it|that|this))?(?:\s+again)?|are you sure|is (?:it|that|this) (?:correct|true|still true)|really|recheck|search again|any updates|who (?:is|are) (?:it|that|he|she|they)(?:\s+(?:now|currently))?|what is (?:it|that)\s+(?:now|currently)|(?:identify|answer|confirm|check|verify|search|find out|look up|look (?:it|that|this) up|tell me|tell me who|try)(?:\s+(?:it|that|this|the answer|the web))?(?:\s+(?:now|again|online|currently|on the web|with internet|with sources|with the internet))|(?:identify|answer|confirm|check|verify|look up)(?:\s+(?:it|that|this|the answer))|look (?:it|that|this) up|identify|confirm|verify|check|answer|find out|tell me|try)(?:\s+please)?[\s?!.]*$/i;
// Connection announcements do not themselves trigger search. When an explicit
// retry follows one, look past it to the actual previous user question.
const connectionNote = /^(?:(?:now|okay|ok|yes)[,\s]+)?(?:(?:i(?:'m| am)\s+)?(?:online|connected)(?:\s+now)?|(?:wi[ -]?fi|internet|network)(?:\s+is)?\s+(?:on|connected|enabled)(?:\s+now)?|(?:i\s+)?(?:switched|changed)\s+to\s+(?:smart|live)(?:\s+mode)?|(?:i(?:'m| am)\s+)?in\s+(?:smart|live)\s+mode)[?.!\s]*$/i;
const moreSources = /^(?:(?:why|how come)\s+)?(?:only (?:one|a single|\d+) (?:source|link|citation)s?(?: links?)?|(?:can you |please )?(?:give|find|show|provide|add|send|share) (?:me )?(?:more|additional|other) (?:source|link|citation)s?|more sources|other sources|any more sources)[?.!\s]*$/i;
const referenceOnly = /^(?:(?:can|could|would) you\s+)?(?:(?:please|any|some|more|other|additional)\s+|(?:get|give|find|send|share|show|provide|recommend|include)(?:\s+me)?\s+)*(?:(?:relevant|related|referring|reference|recommended|reliable|official|online|free|study)\s+)*(?:(?:book|books|e-?book|e-?books|article|articles|paper|papers|reading|documentation|website|websites)\s+)?(?:links?|urls?|sources?|references?|citations?)(?:\s+(?:for (?:this|that|it|the same)|please|online))?[?.!\s]*$/i;
const privateTopic = /\b(?:my|mine|our|remember|forget)\b|@|https?:\/\//i;
const usable = q => q && q.length >= 4 && q.length <= 300 && !/[\r\n]/.test(q) && !privateTopic.test(q) && !hasSensitiveData(q) && !personalConversation(q);
function compactTopic(q) {
  return q.replace(/^(?:(?:can|could|would) you\s+)?(?:please\s+)?(?:get|give|tell|show|find|send|teach|explain|describe|compare|recommend)(?:\s+(?:me|to me|about))*\s+/i, '')
    .replace(/\s+(?:advantages|disadvantages|pros and cons)(?:\s.*)?$/i, '')
    .replace(/\s+(?:with|and)\s+(?:real.world\s+)?examples?\b.*$/i, '')
    .replace(/[?.!\s]+$/, '');
}
function cleanLinkRequest(q) {
  return q.replace(/^(?:(?:can|could|would) you\s+)?(?:please\s+)?(?:(?:get|give|find|send|show|share|provide|recommend)(?:\s+me)?\s+)?(?:any|some)?\s*/i, '')
    .replace(/\b(?:links?|urls?)\s+(?:for|to|about|of)\s+/i, '')
    .replace(/\s+\b(?:links?|urls?)\b(?:\s+(?:online|please))?[?.!\s]*$/i, '')
    .replace(/[?.!\s]+$/, '').trim();
}
function resourceSuffix(q) {
  if (/\b(?:books?|e-?books?|reading)\b/i.test(q)) return ' reference books ebooks publisher library';
  if (/\b(?:papers?|articles?)\b/i.test(q)) return ' research articles publications';
  if (/\b(?:documentation|docs)\b/i.test(q)) return ' official documentation';
  return ' resources';
}
export function resolveSearchContext(messages, question) {
  const q = normalizeQuestion(question);
  const additional = moreSources.test(q);
  const linksOnly = isLinkList(q) || referenceOnly.test(q);
  const related = referenceOnly.test(q) || /\b(?:links?|urls?|sources?|references?)\s+(?:for|about)\s+(?:this|that|it|the same)(?:\s+topic)?[?.!\s]*$/i.test(q);
  if (!followup.test(q) && !additional && !related) {
    let query = linksOnly ? cleanLinkRequest(q) : q;
    if (linksOnly && /\bstor(?:y|ies)\b/i.test(query) && !/\bonline\b/i.test(query)) query += ' read online';
    return { query: query || q, linksOnly, followup: false, unresolved: false };
  }
  const turns = messages.filter(m => m.role === 'user');
  // The caller includes the current user message; skip that message only.
  let i = turns.length - 1;
  if (i >= 0 && normalizeQuestion(turns[i].content) === q) i--;
  for (; i >= 0; i--) {
    const topic = normalizeQuestion(turns[i].content);
    if (!topic || followup.test(topic) || connectionNote.test(topic) || moreSources.test(topic) || referenceOnly.test(topic)) continue;
    if (!usable(topic)) break;
    let query = isLinkList(topic) ? cleanLinkRequest(topic) : topic;
    if (related && !additional) query = compactTopic(query) + resourceSuffix(q);
    else if (additional) query = query.replace(/[?!.]+$/, '') + ' — additional independent sources';
    else if (!isCurrentQuestion(query)) query = query.replace(/[?!.]+$/, '') + ' — verify current information';
    // Keep inherently current topics intact: appending words can hide short
    // entity-first questions such as “Tamil Nadu CM” from the current-fact router.
    return { query, additional, linksOnly: linksOnly || additional, followup: true, unresolved: false };
  }
  return { query: q, additional, linksOnly, followup: true, unresolved: true };
}
