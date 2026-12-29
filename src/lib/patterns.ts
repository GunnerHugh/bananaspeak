import type { Matcher, PatternKey } from '../types';

const IRREGULAR_PP =
  'been|gone|done|seen|eaten|had|made|met|taken|given|written|read|heard|lost|left|found|felt|known|thought|bought|brought|taught|caught|told|said|spoken|broken|chosen|forgotten|gotten|got|driven|ridden|flown|grown|drunk|sung|swum|slept|spent|sent|kept|paid|won|worn|stolen|fallen|come|become|run|put|cut|let|hit|hurt|quit|cost|set|sat|stood|understood|begun|built|held|hung|shown|woken|agreed|studied';

/** "해버린 상태"를 나타내는 단어. need·red 같은 단어가 -ed로 오인되지 않게 막습니다. */
export const PP = `(?:${IRREGULAR_PP}|[a-z]+[^e\\W]ed)`;
export const ADV =
  '(?:\\s+(?:never|ever|already|just|always|really|actually|only|finally|recently|also|still|even|not|probably|definitely|totally))*';
const SUBJ = '(?:i|you|he|she|we|they|it)';

const BE = "(?:\\b(?:am|are|is|was|were|isn't|aren't|wasn't|weren't)|'m|'re|'s)";
/** ~ing가 아닌 행동 단어 (bring, sing은 원래 모양) */
const BASE = '(?!(?!(?:bring|sing)\\b)\\w+ing\\b)\\w+';

const HAVE_PP = new RegExp(
  `(?:\\b(?:have|has|haven't|hasn't)(?:\\s+${SUBJ})?|\\b(?:i|you|we|they)'ve)${ADV}\\s+${PP}\\b|\\b(?:he|she|it)'s${ADV}\\s+(?:been|gone)\\b`,
);
/** would have, should've 등은 have + PP로 세지 않도록 미리 지웁니다. */
const MODAL_HAVE = new RegExp(
  `(?:\\b(?:would|could|should|might|must|may|will)(?:n't)?|'d|'ll)(?:\\s+${SUBJ})?${ADV}(?:'ve|\\s+have)\\b`,
  'g',
);

export const PATTERNS: Record<PatternKey, Matcher> = {
  have_pp: { test: (text) => HAVE_PP.test(text.replace(MODAL_HAVE, ' - ')) },
  feel_like: /\b(?:feel|feels|felt|feeling)\s+like(?:\s+(?:just|not))*\s+(?!(?:something|anything|nothing|everything)\b)\w+ing\b/,
  would_have: new RegExp(
    `(?:\\bwould(?:n't)?|'d)(?:\\s+${SUBJ})?${ADV}(?:'ve|\\s+have|\\s+of)${ADV}\\s+${PP}\\b`,
  ),
  // be used to(익숙하다)는 다른 뜻이라 제외
  used_to: new RegExp(
    `^(?!.*(?:${BE}|\\bget|\\bgot|\\bgetting)(?:\\s+(?:not|so|really))*\\s+used\\s+to\\b).*(?:\\bused\\s+to|\\bdid(?:n't|\\s+not)?(?:\\s+${SUBJ})?\\s+use\\s+to)\\s+${BASE}`,
  ),
  // STT는 supposed to를 suppose to로 자주 받아 적으므로 둘 다 인정
  supposed_to: new RegExp(`${BE}(?:\\s+${SUBJ})?(?:\\s+(?:not|really|actually|also|still|already))*\\s+supposed?\\s+to\\s+${BASE}`),
  not_like: /\b(?:it's|its|it\s+is)\s+not\s+like\s+[\w']+\s+\w+/,
  if_i_were_you: /\bif\s+i\s+(?:were|was)\s+you\b.*\bi(?:'d|\s+would(?:n't)?)\s+\w+|\bi(?:'d|\s+would(?:n't)?)\s+\w+.*\bif\s+i\s+(?:were|was)\s+you\b/,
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
