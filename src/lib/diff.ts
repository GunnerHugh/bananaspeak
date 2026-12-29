import { normalize } from './patterns';

/** 화면에 보일 조각. 줄임말은 둘로 나눕니다: I've → I + 've */
export interface Piece {
  text: string;
  ok: boolean;
  /** 앞 조각에 붙여 씁니다 */
  glue: boolean;
}
export type Op = { type: 'same' | 'missing' | 'extra'; text: string; glue: boolean; /** 비교에 쓴 기본 모양 */ word: string };

interface Token {
  text: string;
  glue: boolean;
  /** 같은 말로 인정할 형태들 */
  forms: string[];
}

const ENDINGS: Record<string, string[]> = {
  "'ve": ['have'], "'m": ['am'], "'re": ['are'], "'ll": ['will'],
  "'d": ['would', 'had'], "'s": ['is', 'has', 'us', "'s"], "n't": ['not'],
};
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** 음성 인식이 다르게 적을 뿐 같은 소리인 말 */
const SAME: Record<string, string> = { ca: 'can', wo: 'will', suppose: 'supposed', ok: 'okay' };
const SLANG: Record<string, [string, string]> = { gonna: ['going', 'to'], wanna: ['want', 'to'], gotta: ['got', 'to'], cannot: ['can', 'not'] };

function tokenize(sentence: string): Token[] {
  return sentence.replace(/[‘’`]/g, "'").split(/\s+/).flatMap((word): Token[] => {
    const bare = normalize(word).replace(/[^a-z0-9']/g, '').replace(/^'+|'+$/g, '');
    if (!bare) return [];
    if (SLANG[bare]) return SLANG[bare].map((form, i) => ({ text: i ? '' : word, glue: i > 0, forms: [form] }));
    const ending = Object.keys(ENDINGS).find((e) => bare.endsWith(e) && bare.length > e.length);
    const stem = ending ? bare.slice(0, -ending.length) : bare;
    const forms = [SAME[stem] ?? NUMBERS[Number(stem)] ?? stem];
    if (!ending) return [{ text: word, glue: false, forms }];
    const cut = word.toLowerCase().lastIndexOf(ending);
    return [
      { text: word.slice(0, cut), glue: false, forms },
      { text: word.slice(cut), glue: true, forms: ENDINGS[ending] },
    ];
  });
}

const same = (a: Token, b: Token) => a.forms.some((f) => b.forms.includes(f));

/** 말한 문장과 목표 문장을 단어 단위로 비교합니다. (최장 공통 부분열) */
export function diffWords(said: string, target: string) {
  const a = tokenize(said);
  const b = tokenize(target);
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      len[i][j] = same(a[i], b[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);

  const ops: Op[] = [];
  const saidPieces: Piece[] = [];
  const targetPieces: Piece[] = [];
  const piece = ({ text, glue }: Token, ok: boolean): Piece => ({ text, glue, ok });
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(a[i], b[j])) {
      ops.push({ type: 'same', text: b[j].text, glue: b[j].glue, word: b[j].forms[0] });
      saidPieces.push(piece(a[i++], true));
      targetPieces.push(piece(b[j++], true));
    } else if (i < a.length && (j === b.length || len[i + 1][j] >= len[i][j + 1])) {
      ops.push({ type: 'extra', text: a[i].text, glue: a[i].glue, word: a[i].forms[0] });
      saidPieces.push(piece(a[i++], false));
    } else {
      ops.push({ type: 'missing', text: b[j].text, glue: b[j].glue, word: b[j].forms[0] });
      targetPieces.push(piece(b[j++], false));
    }
  }
  const total = a.length + b.length;
  return { ops, said: saidPieces, target: targetPieces, score: total ? (2 * len[0][0]) / total : 0 };
}

/** 따라 말하기 통과 기준. 음성 인식이 한 단어쯤 틀려도 넘어갑니다. */
export const REPEAT_PASS = 0.8;

/** 여러 모범 문장 중 말한 것과 가장 가까운 문장 */
export const closest = (said: string, targets: string[]) =>
  targets.reduce((best, t) => (diffWords(said, t).score > diffWords(said, best).score ? t : best));
