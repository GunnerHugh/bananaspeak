import type { FeelingKey, Matcher } from '../types';
import { frontOf } from './rhythm';
import { baseOf, formsOf, VERBS } from './verbs';

const IRREGULAR_PP =
  'been|gone|done|seen|eaten|had|made|met|taken|given|written|read|heard|lost|left|found|felt|known|thought|bought|brought|taught|caught|told|said|spoken|broken|chosen|forgotten|gotten|got|driven|ridden|flown|grown|drunk|sung|swum|slept|spent|sent|kept|paid|won|worn|stolen|fallen|come|become|run|put|cut|let|hit|hurt|quit|cost|set|sat|stood|understood|begun|built|held|hung|shown|woken|agreed|studied|tried|sold|hidden|shut';

/** 끝난 상태를 나타내는 단어. need·red 같은 단어가 -ed로 오인되지 않게 막습니다. */
export const PP = `(?:${IRREGULAR_PP}|[a-z]+[^e\\W]ed)`;
export const ADV =
  '(?:\\s+(?:never|ever|already|just|always|really|actually|only|finally|recently|also|still|even|not|probably|definitely|totally|so|very|too|a\\s+bit|kind\\s+of))*';
export const SUBJ = '(?:i|you|he|she|we|they|it)';
/** 받는 사람 / 시키는 상대 */
export const PERSON = "(?:me|you|him|her|us|them|everyone|someone|people|(?:my|your|his|her|our|their|the)\\s+\\w+)";
export const either = (words: Iterable<string>) => `(?:${[...words].sort((a, b) => b.length - a.length).join('|')})`;
export const BASES = either(VERBS.keys());
/** give → give|gives|gave|given|giving */
const all = (...bases: string[]) => either(new Set(bases.flatMap((b) => Object.values(formsOf(b)))));

const STATE_WORDS =
  'strict full strong weak healthy late angry hungry tired sleepy happy sad busy sick thirsty full bored scared nervous excited worried mad upset cold hot ready sorry sure free single married lost broken closed open done finished stuck gone drunk early wrong right okay ok fine good bad great nice kind rude shy lazy quiet loud careful serious funny smart weird cute pretty tall short young old new cheap expensive big small dirty clean wet dry empty dead asleep awake lonely proud surprised confused embarrassed famous popular healthy strong weak jealous allergic different silly mean selfish honest polite patient picky difficult easy hard important possible true crazy off back here home';
export const STATES = either(STATE_WORDS.split(' '));
const BE_NOW = "(?:\\b(?:am|are|is|isn't|aren't)|'m|'re|'s)";
const BE_ANY = `(?:${BE_NOW}|\\b(?:was|were|wasn't|weren't))`;
const MODAL_HAVE = new RegExp(`(?:\\b(?:would|could|should|might|must|may|will)(?:n't)?|'d|'ll)(?:\\s+${SUBJ})?${ADV}(?:'ve|\\s+have)\\b`, 'g');

/** 잘라도 성질이 같아서 세지 않는 말 */
export const UNCOUNTED = 'advice information furniture luggage baggage homework bread equipment news money music rice traffic water coffee milk juice cheese butter meat fruit paper glass sugar salt hair work time help food rain snow sleep space'.split(' ');

const re = (source: string) => new RegExp(source);

/** 뒤 동사를 to / ing / pp로 죽였는지 */
const killed: Matcher = {
  test(text) {
    const words = text.replace(/[^a-z' ]/g, '').split(' ');
    return words.some((w, i) => {
      if (i === 0) return false;
      if (words[i - 1] === 'to') return i > 1 && VERBS.has(w) && !['go', 'went', 'going', 'come', 'got', 'get'].includes(words[i - 2]);
      const base = baseOf(w);
      return !!base && base !== w && (formsOf(base).ing === w || (re(`(?:am|is|are|was|were|be|get|got|'m|'re|'s)$`).test(words[i - 1]) && formsOf(base).pp === w));
    });
  },
};

export const PATTERNS: Record<FeelingKey, Matcher> = {
  one_verb: killed,
  do_helper: re(`\\b(?:do|does|did)(?:n't|\\s+not)?(?:\\s+${SUBJ}|\\s+(?:your|the|my|his|her)\\s+\\w+)?${ADV}\\s+${BASES}\\b`),
  be_state: re(`(?:${BE_ANY}|\\bbe)(?:\\s+${SUBJ})?${ADV}\\s+(?:being${ADV}\\s+)?(?:a\\s+)?${STATES}\\b|\\bbeing\\s+\\w+`),
  state_now: re(`${BE_NOW}(?:\\s+(?:${SUBJ}|(?:the|my|your)\\s+\\w+))?${ADV}\\s+${STATES}\\b`),
  direct_touch: re(
    `\\b(?:${all('knock')}\\s+on|${all('wave', 'shoot', 'look', 'laugh', 'smile', 'kick')}\\s+at|${all('live', 'sit', 'stand', 'hide')}\\s+(?:in|on|at|by|under|near|next|behind|with)|${all('worry', 'talk', 'think')}\\s+(?:about|to)|worried\\s+about|${all('search', 'wait', 'look')}\\s+for|${all('listen', 'talk')}\\s+to|${all('kick', 'shoot', 'search', 'hide', 'call', 'visit', 'marry', 'discuss', 'enter', 'hit', 'catch', 'touch', 'hold', 'hug')}\\s+(?:the|a|an|my|your|his|her|me|him|you|it|us|them|this|that|everyone))\\b`),
  give_two: re(`\\b${all('give', 'send', 'show', 'tell', 'teach', 'buy', 'bring', 'get', 'make', 'lend', 'cook', 'ask', 'text', 'pour')}\\s+${PERSON}\\s+(?!(?:to|about|if|that|for|and|in|on|at|up|out|back|${BASES.slice(3, -1)})\\b)\\w+`),
  to_or_now: re(`\\b(?:${all('want', 'need', 'ask', 'tell', 'expect', 'allow', 'get', 'help')}|'d\\s+like|would\\s+like)\\s+${PERSON}\\s+(?:not\\s+)?to\\s+${BASES}\\b|\\b${all('make', 'let', 'have', 'help', 'see', 'hear', 'watch')}\\s+${PERSON}\\s+${BASES}\\b`),
  have_own: { test: (text) => /(?:\b(?:have|has|had|haven't|hasn't)|'ve)\s+[a-z]/.test(text.replace(MODAL_HAVE, ' - ')) },
  five_verbs: re(`\\b(?:${all('get', 'give', 'have', 'make', 'take')}\\s+(?!to\\b)[a-z]|${all('do')}\\s+(?:the|my|your|his|her|a|some|it|this|that|homework|yoga|laundry)\\b)`),
  have_get_take: re(`\\b${all('have', 'get', 'take')}\\s+(?!to\\b)[a-z]`),
  long_chunks: re(`\\b(?:(?:here|there|home|out|up|for|at|in|about|of|without|by|time|busy)\\s+(?!(?:morning|evening|nothing|something|everything)\\b)[a-z]{2,}ing|(?:want|wants|wanted|need|needs|like|love|ready|trying|hard|easy)\\s+(?:${PERSON}\\s+)?to\\s+${BASES}|(?:what|where|how|when|who|which)\\s+(?:\\w+\\s+)?to\\s+${BASES})\\b`),
  same_stuff: re(`\\b(?:some|any|much|enough|no|lot\\s+of)\\s+[a-z]+|\\b${either(UNCOUNTED)}\\b|\\b(?:a|an|two|three|four|many|few)\\s+[a-z]+`),
  a_to_the: /\b(?:a|an|the)\s+[a-z]+|\b(?:to|at|in|from|after|before)\s+(?:school|work|bed|home|church|class|night|lunch|dinner|breakfast)\b|\bgo\s+home\b/,
  in_on_at: /\b(?:in|on|at)\s+[a-z0-9]+/,
  put_take_get: re(`\\b${all('put', 'take', 'get')}\\s+(?:[\\w']+\\s+){0,3}(?:on|off|in|out|up|down|away|back|over|through|into|to|together|from|along|by|past|across|rid)\\b`),
  had_pp: re(`\\bhad(?:n't)?(?:\\s+${SUBJ})?${ADV}\\s+${PP}\\b|'d\\s+(?:never|already|just)\\s+${PP}\\b|'d\\s+been\\b`),
  would_imagine: { test: (text) => re(`(?:\\b(?:would|could)(?:n't)?|'d)(?:\\s+${SUBJ})?${ADV}\\s+(?!better\\b)[a-z]+`).test(text.replace(MODAL_HAVE, ' - ')) },
  would_have: re(`(?:\\b(?:would|could|should)(?:n't)?|'d)(?:\\s+${SUBJ})?${ADV}(?:'ve|\\s+have|\\s+of)${ADV}\\s+${PP}\\b`),
  daily_moves: re(`${BE_NOW}(?:\\s+${SUBJ})?(?:\\s+not)?\\s+(?:gonna|going\\s+to)\\s+${BASES}\\b|\\b(?:can|could)\\s+you(?:\\s+(?:please|just))?\\s+${BASES}\\b`),
  two_second: { test: (text) => text.split(' ').length > 2 && text.replace(/[^a-z' ]/g, '').split(' ').some((w) => baseOf(w)) },
  front_fast: { test: (text) => { const front = frontOf(text); return front !== '' && text.length > front.length + 2; } },
  rhythm: { test: (text) => text.split(' ').length >= 2 },
  certainty: re(`${BE_NOW}(?:\\s+${SUBJ})?(?:\\s+not)?\\s+(?:gonna\\b|[a-z]{2,}ing\\b)|\\b(?:will|won't)\\b|'ll\\b|\\b(?:starts?|leaves?|opens?|closes?|begins?|ends?|have|has)\\b.*\\b(?:at|on|every|tomorrow|tonight)\\b`),
  get_be: re(`\\b${all('get')}(?:\\s+(?:so|really|a\\s+bit))?\\s+(?:${STATES}|up|there|to|the|over)\\b|(?:${BE_ANY})(?:\\s+${SUBJ})?${ADV}(?:\\s+almost)?\\s+(?:${STATES}|up|there)\\b`),
  have_been: re(`(?:\\b(?:have|has|haven't|hasn't)(?:\\s+${SUBJ})?|'ve|'s)${ADV}\\s+(?:been|${PP})\\b`),
  how_ask: /\bhow\b\s+\w+/,
  lips_loose: { test: (text) => text.split(' ').length >= 3 && /[fpl]|do you|on it|saw|excuse|remember|it's/.test(text) },
  lens_zoom: re(`\\b(?:in|on|at)\\s+(?:the|a|an|my|your|his|her|our)\\s+\\w+`),
  done_noun: re(`\\b${all('have', 'take', 'get', 'give', 'make')}\\s+(?:(?:it|me|him|her|us|them)\\s+)?(?:a|an|some)\\s+[a-z]+`),
  get_in_out: re(`\\b(?:${all('get')}\\s+(?:in|into|out|on|off)|${all('go', 'come')}\\s+(?:to|in|into|out|inside|over|here|there|home|back))\\b`),
  road_talk: /\b(?:street|road|pull(?:ed|ing)?\s+(?:up|over)|pick(?:ed|ing)?\s+\w+\s+up|drop(?:ped|ping)?\s+\w+\s+off|traffic|lights?|crosswalk|parked?|parking|car|seat|window|lane|turn|driv(?:e|ing))\b/,
  hair_safe: /\b(?:hair|ponytail|bun|bangs|ears|braid|soaked|shared|hard|hot|cold|dogs|cats|speak|did\s+you\s+eat|have\s+you\s+eaten)\b/,
};

export function normalize(text: string): string {
  return text.toLowerCase().replace(/[‘’`]/g, "'").replace(/\s+/g, ' ').trim();
}

export const usesPattern = (text: string, match: Matcher) => match.test(normalize(text));

/** 대소문자와 문장부호를 무시하고 같은 문장인지 비교 */
export const sameSentence = (a: string, b: string) => {
  const strip = (t: string) => normalize(t).replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim();
  return strip(a) === strip(b);
};
