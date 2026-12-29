import { writeFileSync } from 'node:fs';
import { LESSONS } from '../src/data/lessons';
import { talkFor } from '../src/data/talks';
import { voiceKey } from '../src/lib/speech';
import { voiceLines } from './voice-lines';

// 사용법: npx vite-node scripts/dump-voice-lines.ts <저장할 폴더>
const seen = new Set<string>();
const groups = voiceLines()
  .map((lines) => lines.map((text) => ({ key: voiceKey(text), text })).filter(({ key }) => !seen.has(key) && seen.add(key)))
  .filter((g) => g.length);
const out = process.argv.at(-1);
writeFileSync(`${out}/lines.json`, JSON.stringify(groups));
writeFileSync(`${out}/talks.json`, JSON.stringify(LESSONS.map((l) => ({ day: l.day, lines: talkFor(l.day) }))));
