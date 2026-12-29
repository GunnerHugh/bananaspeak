import { DECKS } from '../src/components/Training';
import { LIGHTS, PAIRS } from '../src/data/contrasts';
import { FRAMES } from '../src/data/decks';
import { DIAGNOSTICS } from '../src/data/diagnostics';
import { SCENES } from '../src/data/drama';
import { LESSONS } from '../src/data/lessons';
import { NOUNS } from '../src/data/nouns';
import { REVIEWS } from '../src/data/reviews';
import { talkFor } from '../src/data/talks';
import { SHORTS } from '../src/data/shortsSeed';
import { firstChunk } from '../src/lib/rhythm';
import { VARIATIONS, vary } from '../src/lib/verbs';

/** 앱이 소리 내어 읽는 교재 문장 전부. 함께 쓰이는 문장끼리 한 묶음(파일 하나)입니다. */
export function voiceLines(): string[][] {
  return [
    ...LESSONS.map((l) => [
      ...l.briefing.examples.map((e) => e.en),
      ...l.drills.flatMap((d) => [d.target_en, d.native_alt, firstChunk(d.target_en)]),
      ...talkFor(l.day).filter((t) => t.ko).map((t) => t.text),
      l.roleplay.starter_message,
      ...l.roleplay.mock_replies.map((r) => r.en),
    ]),
    ...REVIEWS.map((r) => [r.opening.en, ...r.target_patterns.flatMap((p) => [p.sample_en, p.nudge.en]), 'Tell me more!']),
    [...LIGHTS.map((l) => l.en), ...PAIRS.flatMap((p) => [p.change[0], p.state[0]])],
    ...DIAGNOSTICS.map((d) => d.items.map((i) => i.en)),
    ...DECKS.map((d) => d.items.map((i) => i.en)),
    FRAMES.flatMap((f) => VARIATIONS.map((v) => vary(f.who, f.verb, f.rest, v))),
    NOUNS.map((n) => n.en),
    ...SCENES.map((s) => s.lines.map((l) => l.en)),
    SHORTS.flatMap((s) => s.lines.map((l) => l.en)),
  ];
}
