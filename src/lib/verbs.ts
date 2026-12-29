/* 일상 동사의 모양 표. 체험 모드 교정과 2초 변주 드릴이 함께 씁니다. */
const IRREGULAR =
  'go went gone|come came come|get got gotten|give gave given|have had had|make made made|take took taken|do did done|eat ate eaten|drink drank drunk|see saw seen|say said said|tell told told|know knew known|think thought thought|buy bought bought|bring brought brought|catch caught caught|teach taught taught|leave left left|meet met met|feel felt felt|find found found|lose lost lost|keep kept kept|sleep slept slept|sit sat sat|stand stood stood|run ran run|swim swam swum|sing sang sung|drive drove driven|ride rode ridden|write wrote written|read read read|speak spoke spoken|break broke broken|choose chose chosen|forget forgot forgotten|wear wore worn|wake woke woken|put put put|cut cut cut|let let let|hit hit hit|set set set|quit quit quit|hurt hurt hurt|shut shut shut|send sent sent|spend spent spent|pay paid paid|sell sold sold|hear heard heard|hold held held|win won won|throw threw thrown|fly flew flown|draw drew drawn|grow grew grown|begin began begun|become became become|build built built|understand understood understood|shoot shot shot|hide hid hidden|lend lent lent|fall fell fallen|steal stole stolen|show showed shown|lie lay lain';
const REGULAR =
  'want need like love hate watch walk work play talk call ask help try use wait listen look live move stay visit study start stop finish enjoy learn cook clean wash open close turn order plan hope decide remember believe agree prefer worry search knock wave kick touch hug kiss marry discuss enter reach answer order practice save share pack unpack carry drop pick grab push pull lock unlock charge check text email post download print fold dry brush cry laugh smile dance shop travel exercise relax rest change return cancel book invite join miss pour mix boil fry chop order taste water feed vacuum wipe sweep iron hang park hurry follow allow expect explain cost mean need arrive happen seem care thank act rain snow fix solve recommend tie tuck guess finish borrow bake paint fail offer notice pretend end'.split(' ');
const DOUBLED = new Set('get run sit swim quit put cut let hit set shut begin forget stop plan drop grab hug shop chop win'.split(' '));

interface Forms { base: string; third: string; past: string; pp: string; ing: string }

const double = (v: string) => (DOUBLED.has(v) ? v + v.slice(-1) : v);
function build(base: string, past?: string, pp?: string): Forms {
  const third = base === 'have' ? 'has' : /(?:s|x|z|ch|sh|o)$/.test(base) ? `${base}es` : /[^aeiou]y$/.test(base) ? `${base.slice(0, -1)}ies` : `${base}s`;
  const ing = /ie$/.test(base) ? `${base.slice(0, -2)}ying` : /[^e]e$/.test(base) ? `${base.slice(0, -1)}ing` : `${double(base)}ing`;
  const regular = /e$/.test(base) ? `${base}d` : /[^aeiou]y$/.test(base) ? `${base.slice(0, -1)}ied` : `${double(base)}ed`;
  return { base, third, past: past ?? regular, pp: pp ?? regular, ing };
}

export const VERBS = new Map<string, Forms>();
for (const v of REGULAR) VERBS.set(v, build(v));
for (const row of IRREGULAR.split('|')) {
  const [base, past, pp] = row.split(' ');
  VERBS.set(base, build(base, past, pp));
}

const BASE_OF = new Map<string, string>();
for (const f of VERBS.values()) for (const form of [f.pp, f.past, f.ing, f.third]) BASE_OF.set(form, f.base);
for (const f of VERBS.values()) BASE_OF.set(f.base, f.base);
/** went → go. 동사가 아니면 undefined */
export const baseOf = (word: string) => BASE_OF.get(word.toLowerCase());
export const formsOf = (base: string) => VERBS.get(base.toLowerCase()) ?? build(base.toLowerCase());

export type Variation = '긍정' | '부정' | '질문' | '과거' | '과거부정' | '과거질문';
export const VARIATIONS: Variation[] = ['긍정', '부정', '질문', '과거', '과거부정', '과거질문'];

/** 뼈대 문장 하나를 여섯 모양으로 바꿉니다. */
export function vary(who: string, verb: string, rest: string, kind: Variation): string {
  const f = formsOf(verb);
  const single = /^(?:he|she|it)$/i.test(who);
  const Who = who[0].toUpperCase() + who.slice(1);
  const asked = who === 'I' ? 'I' : who.toLowerCase();
  switch (kind) {
    case '긍정': return `${Who} ${single ? f.third : f.base} ${rest}.`;
    case '부정': return `${Who} ${single ? "doesn't" : "don't"} ${f.base} ${rest}.`;
    case '질문': return `${single ? 'Does' : 'Do'} ${asked} ${f.base} ${rest}?`;
    case '과거': return `${Who} ${f.past} ${rest}.`;
    case '과거부정': return `${Who} didn't ${f.base} ${rest}.`;
    case '과거질문': return `Did ${asked} ${f.base} ${rest}?`;
  }
}
