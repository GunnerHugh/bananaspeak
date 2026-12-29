import { CURRICULUM } from '../data/curriculum';
import { getFeelingByKey } from '../data/feelingMap';
import type { FeelingKey, Line, MissionPattern, TutorRequest, TutorResponse } from '../types';
import { findMistake, findUpgrade } from './coach';
import { ADV, PP, sameSentence, usesPattern } from './patterns';
import { rhythmTip } from './rhythm';

/*
 * 체험 모드용 간이 튜터. coach.ts의 규칙에 걸리는 실수만 고치며,
 * 문장 전체를 평가하지는 못합니다. (그건 AI가 합니다)
 */

/** 교재에 있는 문장이면 한글 뜻을 찾아 줍니다. 그 밖의 문장은 체험 모드가 번역할 수 없습니다. */
function knownMeaning(sentence: string): string | undefined {
  for (const { drills, briefing } of CURRICULUM) {
    const drill = drills.find((d) => sameSentence(d.target_en, sentence) || sameSentence(d.native_alt, sentence));
    const ko = drill?.ko_prompt ?? briefing.examples.find((e) => sameSentence(e.en, sentence))?.ko;
    if (ko) return ko;
  }
}

export function toCasual(text: string): string {
  return text
    .replace(new RegExp(`\\bI have(?=${ADV}\\s+${PP}\\b)`, 'gi'), "I've")
    .replace(/\bwould have\b/gi, "would've")
    .replace(/\bcould have\b/gi, "could've")
    .replace(/\bI would\b(?!')/gi, "I'd")
    .replace(/\bI am\b/gi, "I'm")
    .replace(/\b(he|she|it) is\b/gi, "$1's")
    .replace(/\b(you|we|they) are\b(?=\s+\w)/gi, "$1're")
    .replace(/\bdo not\b/gi, "don't")
    .replace(/\bdid not\b/gi, "didn't")
    .replace(/\bgoing to (?=(?:be|get|go|do|have|make|take|eat|call|buy|see|sleep|wear|watch|work|study)\b)/gi, 'gonna ')
    .replace(/\btwo times\b/gi, 'twice');
}

export function mockTutor(req: TutorRequest, patterns: MissionPattern[], replyAfter: (hits: FeelingKey[]) => Line): TutorResponse {
  const text = req.user_transcript.trim();
  const found = findMistake(text, req.feeling_key);
  const misheard = found?.type === 'stt_likely';
  const corrected = found?.corrected ?? text;
  const upgrade = found ? null : findUpgrade(text);
  const hits = patterns.filter((p) => usesPattern(corrected, p.match) || (upgrade && usesPattern(upgrade.corrected, p.match) && p.key === upgrade.key));
  const reply = replyAfter(hits.map((p) => p.key));
  const native = toCasual(upgrade?.corrected ?? corrected);
  const cue = getFeelingByKey((hits[0] ?? patterns[0]).key)?.cueBadge;
  return {
    is_correct: !found || misheard,
    pattern_used: hits.length > 0,
    matched_patterns: hits.map((p) => p.key),
    feeling_key: found?.key ?? upgrade?.key,
    meaning_ko: knownMeaning(corrected),
    user_original: req.user_transcript,
    corrected,
    native_upgrade: native,
    error_type: found?.type ?? (upgrade ? 'nuance' : 'none'),
    korean_explanation:
      found?.why ?? upgrade?.why ??
      (hits.length ? `딱 원하는 그림이 살아났어요! '${cue}' 감각을 바로 툭 던졌네요.` : `뜻은 통해요! 이번엔 '${cue}' 감각을 살려볼까요? 예: ${patterns[0].sample}`),
    speaking_tip: rhythmTip(native),
    tutor_reply: reply.en,
    tutor_reply_ko: reply.ko,
  };
}
