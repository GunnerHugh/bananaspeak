import curriculum from '../data/curriculum.json';
import { getFeelingByKey } from '../data/feelingMap';
import type { Lesson, Line, MissionPattern, PatternKey, TutorRequest, TutorResponse } from '../types';
import { ADV, PP, sameSentence, usesPattern } from './patterns';

/*
 * 체험 모드용 간이 튜터. 레슨 패턴에서 자주 나오는 실수만 고치며,
 * 문장 전체의 문법을 평가하지는 못합니다. (그건 API 키를 넣었을 때 AI가 합니다)
 */

const TO_PP: Record<string, string> = {
  went: 'gone', go: 'gone', saw: 'seen', see: 'seen', ate: 'eaten', eat: 'eaten', did: 'done', do: 'done',
  took: 'taken', take: 'taken', came: 'come', gave: 'given', give: 'given', wrote: 'written', write: 'written',
  drank: 'drunk', forgot: 'forgotten', forget: 'forgotten', knew: 'known', know: 'known', spoke: 'spoken',
  speak: 'spoken', broke: 'broken', was: 'been', were: 'been', be: 'been', meet: 'met', buy: 'bought',
  bring: 'brought', leave: 'left', try: 'tried', visit: 'visited', study: 'studied', listen: 'listened',
  sleep: 'slept', call: 'called', stay: 'stayed', ask: 'asked', order: 'ordered', save: 'saved', tell: 'told',
};
const VERBS =
  'go eat sleep watch stay take have do make get drink cook run walk work study read play call meet leave order buy cry dance sing order text drive ride wake sit swim quit talk listen say ask tell send start stop give come wear live speak use wait'.split(' ');
const BE_SHORT: Record<string, string> = { i: "'m", you: "'re", we: "'re", they: "'re", he: "'s", she: "'s", it: "'s" };
const DOUBLED = ['get', 'run', 'sit', 'swim', 'quit', 'stop'];

function toIng(verb: string): string {
  if (DOUBLED.includes(verb)) return verb + verb.slice(-1) + 'ing';
  if (/[^e]e$/.test(verb)) return verb.slice(0, -1) + 'ing';
  return verb + 'ing';
}
const FROM_ING = Object.fromEntries(VERBS.map((v) => [toIng(v), v]));
const either = (words: string[]) => `(${words.join('|')})`;

interface Fix {
  corrected: string;
  why: string;
}

function fixFor(key: PatternKey, text: string): Fix | null {
  const pp = either(Object.keys(TO_PP));
  const verbs = either(VERBS);
  const ings = either(Object.keys(FROM_ING));
  const attempt = (re: string, to: (...groups: string[]) => string, why: string): Fix | null => {
    const corrected = text.replace(new RegExp(re, 'i'), (_all, ...groups) => to(...(groups as string[])));
    return corrected === text ? null : { corrected, why };
  };

  switch (key) {
    case 'have_pp':
      return (
        attempt(`((?:\\bhave|\\bhas|\\bhaven't|\\bhasn't|'ve)${ADV}\\s+)(?:went|go)(\\s+to\\b)`, (a, b) => `${a}been${b}`,
          "went는 과거의 그 순간에 딱 멈춰 있는 느낌이에요. '다녀온 경험을 지금 갖고 있다'면 have been to로 말해요.") ??
        attempt(`((?:\\bhave|\\bhas|\\bhaven't|\\bhasn't|'ve)${ADV}\\s+)${pp}\\b`, (a, v) => a + TO_PP[v.toLowerCase()],
          "have 뒤에는 '이미 끝나서 내 것이 된' 모양이 와요. 다 해본 일을 주머니에 넣고 있는 그림을 떠올려 보세요.")
      );
    case 'feel_like':
      return attempt(`(\\b(?:feel|felt)\\s+like\\s+(?:just\\s+)?)(?:to\\s+)?${verbs}\\b`, (a, v) => a + toIng(v.toLowerCase()),
        '머릿속에서 이미 그 행동을 하고 있는 장면이 떠올라 끌리는 거예요. 그래서 움직이는 모양인 ~ing가 와요.');
    case 'would_have':
      return attempt(`(\\b(?:would(?:n't|\\s+not)?|I'd)(?:'ve|\\s+have)${ADV}\\s+)${pp}\\b`, (a, v) => a + TO_PP[v.toLowerCase()],
        "상상 채널에서는 이미 '다 끝난 결과'를 보고 있어요. 그래서 끝난 상태를 나타내는 모양이 와요.");
    case 'used_to':
      return (
        attempt(`\\bI(?:'m| am| was)\\s+used\\s+to\\s+${verbs}\\b`, (v) => `I used to ${v}`,
          "I'm used to는 '지금 익숙하다'는 말이에요. 옛날 사진을 꺼내 보는 느낌이면 I used to만 툭 말해요.") ??
        attempt(`(\\b(?:I|you|we|they|he|she)\\s+used\\s+to\\s+)${ings}\\b`, (a, v) => a + FROM_ING[v.toLowerCase()],
          '이미 끊긴 옛 습관이라 지금 움직이는 느낌의 ~ing는 어울리지 않아요. 행동 단어를 그대로 붙여요.')
      );
    case 'supposed_to':
      return (
        attempt(`(^|[,.!?]\\s*|\\b(?:but|and|so|because)\\s+)(I|you|we|they|he|she|it)(\\s+not)?\\s+supposed?\\s+to\\b`,
          (lead, who, not = '') => `${lead}${who}${BE_SHORT[who.toLowerCase()]}${not} supposed to`,
          "일정표에 '적혀 있는 상태'라서 I'm처럼 상태를 나타내는 말이 앞에 꼭 붙어요.") ??
        attempt(`(\\bsupposed?\\s+to\\s+)${ings}\\b`, (a, v) => a + FROM_ING[v.toLowerCase()],
          '아직 하는 중이 아니라 하기로 적혀만 있는 일이에요. 행동 단어를 그대로 붙여요.')
      );
    case 'not_like':
      return (
        attempt(`\\bit\\s+not\\s+like\\b`, () => "It's not like", "'그런 상황은 아니야' 하고 그림 전체를 가리키는 말이라 It's로 시작해요.") ??
        attempt(`(\\bnot\\s+like\\s+)(I|you|we|they|he|she|it)\\s+(mad|angry|sad|upset|busy|sick|tired|hungry)\\b`,
          (a, who, feeling) => `${a}${who}${BE_SHORT[who.toLowerCase()]} ${feeling}`,
          "mad나 busy는 행동이 아니라 상태예요. 그 상태 '이다'라는 느낌으로 I'm처럼 이어 주세요.")
      );
    case 'if_i_were_you': {
      const fixed = text
        .replace(/\b(if i )am( you)\b/i, '$1were$2')
        .replace(/\b(if i were you,?\s+)i(?:'ll| will)\b/i, "$1I'd");
      return fixed === text ? null : {
        corrected: fixed,
        why: '진짜 네가 될 수는 없으니 상상 속 이야기예요. were와 would로 현실에서 한 발 떨어진 느낌을 줘요.',
      };
    }
  }
}

/** 교재에 있는 문장이면 한글 뜻을 찾아 줍니다. 그 밖의 문장은 체험 모드가 번역할 수 없습니다. */
function knownMeaning(sentence: string): string | undefined {
  for (const { drills, briefing } of curriculum as Lesson[]) {
    const drill = drills.find((d) => sameSentence(d.target_en, sentence) || sameSentence(d.native_alt, sentence));
    const line = briefing.examples.find((e) => sameSentence(e.en, sentence));
    const ko = drill?.ko_prompt ?? line?.ko;
    if (ko) return ko;
  }
}

export function toCasual(text: string): string {
  return text
    .replace(new RegExp(`\\bI have(?=${ADV}\\s+${PP}\\b)`, 'gi'), "I've")
    .replace(/\bwould have\b/gi, "would've")
    .replace(/\bI would\b(?!')/gi, "I'd")
    .replace(/\bit is not like\b/gi, "It's not like")
    .replace(/\bI am\b/gi, "I'm")
    .replace(/\bdo not\b/gi, "don't")
    .replace(/\bdid not\b/gi, "didn't")
    .replace(/\btwo times\b/gi, 'twice');
}

export function mockTutor(
  req: TutorRequest,
  patterns: MissionPattern[],
  replyAfter: (hits: PatternKey[]) => Line,
): TutorResponse {
  const text = req.user_transcript.trim();
  // have + PP 규칙은 would have에도 걸리므로 마지막에 확인합니다.
  const keys = patterns.map((p) => p.key).sort((a, b) => Number(a === 'have_pp') - Number(b === 'have_pp'));
  const fix = keys.reduce<Fix | null>((found, key) => found ?? fixFor(key, text), null);
  const corrected = fix?.corrected ?? text;
  const hits = patterns.filter((p) => usesPattern(corrected, p.match));
  const reply = replyAfter(hits.map((p) => p.key));
  return {
    is_correct: !fix,
    pattern_used: hits.length > 0,
    matched_patterns: hits.map((p) => p.key),
    meaning_ko: knownMeaning(corrected),
    user_original: req.user_transcript,
    corrected,
    native_upgrade: toCasual(corrected),
    error_type: fix ? 'grammar' : 'none',
    korean_explanation:
      fix?.why ??
      (hits.length
        ? `딱 원하는 그림이 살아났어요! '${getFeelingByKey(hits[0].key).cueBadge}' 감각을 바로 툭 던졌네요.`
        : `뜻은 통해요! 이번엔 '${getFeelingByKey(patterns[0].key).cueBadge}' 감각을 살려볼까요? 예: ${patterns[0].sample}`),
    speaking_tip: (hits[0] ?? patterns[0]).tip,
    tutor_reply: reply.en,
    tutor_reply_ko: reply.ko,
  };
}
