import type { DrillItem, ErrorType, FeelingKey } from '../types';
import { diffWords } from './diff';
import { ADV, BASES, either, PERSON } from './patterns';
import { baseOf, formsOf, VERBS } from './verbs';

/*
 * AI 없이도 동작하는 교정 규칙. 드릴, 체험 모드, 워밍업이 함께 씁니다.
 * 한국인이 자주 하는 실수만 확실할 때 고치고, 애매하면 건드리지 않습니다.
 */
export interface Mistake {
  corrected: string;
  key: FeelingKey;
  why: string;
  type: ErrorType;
}
type Swap = [pattern: string, to: (...g: string[]) => string];
interface Rule {
  key: FeelingKey;
  why: string;
  type?: ErrorType;
  /** 이 레슨에서만 켜는 규칙 */
  only?: FeelingKey;
  /** 문장에 이 말이 있으면 건너뜀 */
  unless?: RegExp;
  swaps: Swap[];
}

const WHO = '(I|you|we|they|he|she)';
const WHO_IT = '(I|you|we|they|he|she|it)';
/** 문장이나 절이 새로 시작하는 자리 */
const LEAD = '(^|[,.!?]\\s*|\\b(?:but|and|so|because|sorry|think|well|if|when)\\s+)';
const single = (who: string) => /^(?:he|she|it)$/i.test(who);
const be = (who: string) => (/^i$/i.test(who) ? "'m" : single(who) ? "'s" : "'re");
const beWord = (who: string) => (/^i$/i.test(who) ? 'am' : single(who) ? 'is' : 'are');
const cap = (like: string, word: string) => (/^[A-Z]/.test(like) ? word[0].toUpperCase() + word.slice(1) : word);
const ing = (v: string) => formsOf(v).ing;
const done = (v: string) => formsOf(base(v)).pp;
const base = (v: string) => baseOf(v) ?? v;

const words = (list: string) => new Set(list.split(' '));
/** be 뒤에 와도 말이 되는 단어들 */
const FINE_AFTER_BE = words('put cut let hit set quit hurt read become open close clean dry like shut cost fix');
const FEEL_VERBS = words('want need know understand agree think believe remember hope have mean love hate prefer');
const NOUNISH = words('help sleep work water drink love rest change answer practice plan dance walk talk call visit study order try look show text care thank exercise share return check book cost act rain snow hope need wave touch kick search hug kiss cry laugh smile iron taste dry');
/** have a 없이도 have 뒤에 자주 오는 말 */
const HAVE_NOUN = words('break run swim drive ride fall catch stand feel laugh');
const minus = (...sets: Set<string>[]) => either([...VERBS.keys()].filter((v) => !sets.some((s) => s.has(v))));
const ACT = `(${minus(FINE_AFTER_BE, FEEL_VERBS)})`;
const FEEL = `(${either(FEEL_VERBS)})`;
const SURE_VERB = `(${minus(NOUNISH)})`;
const ANY = `(${BASES})`;
const forms = (pick: (v: string) => string, skip = (_v: string) => false) => either(new Set([...VERBS.keys()].filter((v) => pick(v) !== v && !skip(v)).map(pick)));
const THIRD = forms((v) => formsOf(v).third);
const PAST = forms((v) => formsOf(v).past, (v) => VERBS.has(formsOf(v).past));
const ING = forms((v) => formsOf(v).ing);
const BENT = `(?:${THIRD}|${PAST})`;
/** 과거 모양과 끝난 모양이 다른 동사: went/gone */
const PAST_NOT_PP = forms((v) => formsOf(v).past, (v) => formsOf(v).past === formsOf(v).pp || v === 'get');
const BASE_NOT_PP = either([...VERBS.keys()].filter((v) => formsOf(v).pp !== v));
const SURE_BASE_NOT_PP = either([...VERBS.keys()].filter((v) => formsOf(v).pp !== v && !NOUNISH.has(v) && !HAVE_NOUN.has(v)));

const BARE_STATE =
  '(late|angry|hungry|tired|sleepy|happy|sad|busy|sick|thirsty|full|nervous|excited|mad|ready|sorry|free|broken|early|wrong|shy|lazy|careful|asleep|lonely|jealous|allergic|afraid|cold|hot)';
const STATE = `(${BARE_STATE.slice(1, -1)}|bored|scared|worried|upset|lost|closed|done|finished|stuck|gone|drunk|married|confused|surprised|embarrassed)`;
const HOW = '((?:\\s+(?:so|very|really|too|still|just|always|already|a\\s+bit))*)';
const THING = "(the|a|an|my|your|his|her|our|their|this|that|it|me|him|you|us|them)";
const MASS = '(advice|information|furniture|luggage|baggage|homework|bread|equipment|news|music|rice|traffic|money|knowledge|evidence)';
const DAYS = '(monday|tuesday|wednesday|thursday|friday|saturday|sunday|my\\s+birthday|weekends)';
const MONTHS = '(january|february|march|april|may|june|july|august|september|october|november|december)';
const PLACES = '(seoul|busan|incheon|daegu|daejeon|jeju|korea|japan|tokyo|china|america|canada|london|paris|new\\s+york)';

/** 문장이 여기서 끝나거나 다른 말로 넘어갈 때만 */
const END = '(?=\\s*(?:$|[,.!?]|(?:today|here|now|in\\s+here|because|but|and)\\b))';

const TWO_VERBS = '동사가 두 마리 살아있어요! 뒤 동사를 to / ing / pp 중 하나로 죽여주세요.';
const HELPER = "행동 동사는 직접 못 움직여요. 물을 때나 아니라고 할 때는 쫄병 do를 앞세우세요.";
const BRIDGE = '대상에 직접 닿나요, 징검다리(전치사)를 건너나요?';
const TO_OR_NOW = "'나중·존중'이면 to를 넣고, '지금 당장·즉각'이면 to를 빼세요.";
const UNIFORM = '잘라도 같은 성질이면 안 세고 some으로 툭 붙이세요.';
const NOW_STATE = "지금 상태니까 현재(I'm late처럼)로!";
const DONE_SHAPE = 'have 주머니에는 다 끝난 모양이 들어가요. 해 본 일을 쥐고 있는 그림을 떠올려 보세요.';

const RULES: Rule[] = [
  { key: 'rhythm', type: 'stt_likely', why: 'F가 P로 들렸을 수 있어요. F는 입술을 살짝 물고 바람 새기, P는 닫았다 터뜨리기예요.', swaps: [
    ["\\b(I'm|I am|he's|she's|we're|it's)\\s+pine\\b", (a) => `${a} fine`],
    ["\\b(I'm|I am|we're)\\s+(so\\s+|really\\s+)?pull\\b", (a, b = '') => `${a} ${b}full`],
    ['\\b(drink|drinking|cup of|some|make|made|want|love)\\s+copy\\b', (a) => `${a} coffee`],
    ['\\b(so|too|very|really)\\s+past\\b', (a) => `${a} fast`],
    ['\\b(at|by)\\s+pour\\b', (a) => `${a} four`],
  ] },
  { key: 'would_imagine', why: '현실 채널인가요, 상상 채널인가요? 상상이면 would로 한 발 물러서요.', swaps: [
    [`\\b(if\\s+I\\s+)am(\\s+you\\b)`, (a, b) => `${a}were${b}`],
    [`\\b(if\\s+(?:I|you|we|they|he|she)\\s+(?:were|was|had|could|knew|won|lived)\\b[^.?!]*?\\b(?:I|you|we|they|he|she))(?:\\s+will|'ll)\\b`, (a) => `${a} would`],
    [`\\b(if\\s+(?:I|you|we|they|he|she)\\s+(?:were|was|had|knew|won|lived)\\b[^.?!]*?\\b(?:I|you|we|they|he|she))\\s+can\\b`, (a) => `${a} could`],
  ] },
  // 1. 동사 두 마리
  { key: 'one_verb', why: TWO_VERBS, swaps: [
    [`\\b(good at|bad at|interested in|thank you for|thanks for|sorry for|instead of|how about|tired of|enjoy|enjoyed|finish|finished|without)\\s+(?:to\\s+)?${SURE_VERB}\\b`, (a, v) => `${a} ${ing(v)}`],
    [`\\b(feel|feels|felt)\\s+like\\s+to\\s+${ANY}\\b`, (a, v) => `${a} like ${ing(v)}`],
    [`\\b(want|wants|wanted|need|needs|needed|like|likes|love|loves|hate|hates|hope|plan|decided|forgot|have|has)\\s+to\\s+(${ING}|${BENT})\\b`, (a, v) => `${a} to ${base(v)}`],
    [`(${WHO}\\s+(?:(?:don't|doesn't|didn't|really|just|also|always)\\s+)*(?:want|wants|wanted|need|needs|needed|like|likes|liked|love|loves|hate|hates|hope|decided|forgot|plan))\\s+${SURE_VERB}\\b`, (a, _w, v) => `${a} to ${v}`],
    [`(${WHO}\\s+(?:(?:don't|doesn't|didn't|really|just)\\s+)*(?:want|wants|wanted|need|needs|needed))\\s+(${either(NOUNISH)})\\s+(my|the|him|her|them|it|you|a|water|coffee|beer|something|english)\\b`, (a, _w, v, o) => `${a} to ${v} ${o}`],
    [`\\b(know|learn|learned|forgot|remember|decide|tell me|show me)\\s+(what|how|where|when)\\s+${SURE_VERB}\\b`, (a, b, v) => `${a} ${b} to ${v}`],
    [`\\b(can|can't|could|couldn't|will|won't|should|shouldn't|must)(\\s+(?:I|you|we|they|he|she|it))?\\s+to\\s+${ANY}\\b`, (a, b = '', v) => `${a}${b} ${v}`],
    [`\\b(can|can't|could|couldn't|will|won't|should|shouldn't|must)(\\s+(?:I|you|we|they|he|she|it))?\\s+(${ING})\\b`, (a, b = '', v) => `${a}${b} ${base(v)}`],
  ] },
  { key: 'do_helper', why: "행동 동사 앞에 be가 잘못 붙었어요. '상태'면 be, '행동'이면 동사만 (물을 땐 쫄병 do)!", swaps: [
    [`\\b(?:am|are)\\s+(I|you|we|they)\\s+${FEEL}\\b`, (w, v) => `Do ${w} ${v}`],
    [`\\bis\\s+(he|she|it)\\s+${FEEL}\\b`, (w, v) => `Does ${w} ${v}`],
    [`\\bare\\s+(you|they)\\s+like\\s+(?!me\\b|him\\b|her\\b|them\\b|that\\b|this\\b|us\\b|my\\b|your\\b|a\\b)(\\w+)`, (w, o) => `Do ${w} like ${o}`],
    [`\\b${WHO}(?:\\s+(?:am|are|is)|'m|'re|'s)\\s+not\\s+like\\s+(?!me\\b|him\\b|her\\b|them\\b|that\\b|this\\b|us\\b|my\\b|your\\b|you\\b|a\\b|the\\b|other)(\\w+)`, (w, o) => `${w} ${single(w) ? "doesn't" : "don't"} like ${o}`],
    [`\\b${WHO}(?:\\s+(?:am|are|is)|'m|'re|'s)\\s+not\\s+${FEEL}\\b`, (w, v) => `${w} ${single(w) ? "doesn't" : "don't"} ${v}`],
    [`\\b${WHO}(?:\\s+(?:am|are|is)|'m|'re|'s)\\s+${FEEL}\\b`, (w, v) => `${w} ${single(w) ? formsOf(v).third : v}`],
    [`\\b${WHO_IT}\\s+(?:was|were)\\s+${FEEL}\\b`, (w, v) => `${w} ${formsOf(v).past}`],
    [`\\b${WHO_IT}(?:\\s+(?:am|are|is|was|were)|'m|'re)\\s+(${PAST_NOT_PP})\\b`, (w, v) => `${w} ${v}`],
    [`\\b(?:do|does)\\s+${WHO_IT}${HOW}\\s+${BARE_STATE}\\b`, (w, h, s) => `${cap('A', beWord(w))} ${w}${h} ${s}`],
    [`\\b${WHO_IT}\\s+(?:don't|doesn't)${HOW}\\s+${BARE_STATE}\\b`, (w, h, s) => `${w}${be(w)} not${h} ${s}`],
    [`\\b(?:do|does)\\s+${WHO}\\s+(${ING})\\b`, (w, v) => `${cap('A', beWord(w))} ${w} ${v}`],
    [`\\b${WHO_IT}\\s+(?:don't|doesn't)\\s+(${ING})\\b`, (w, v) => `${w}${be(w)} not ${v}`],
  ] },
  { key: 'one_verb', why: TWO_VERBS, swaps: [
    [`\\b${WHO}(\\s+(?:am|are|is|was|were)|'m|'re|'s)(\\s+not)?(\\s+(?:just|really|always|also|still))?\\s+${ACT}\\b`, (w, b, n = '', a = '', v) => `${w}${b}${n}${a} ${ing(v)}`],
    [`\\b(am|are|is|was|were)\\s+${WHO}\\s+${ACT}\\b`, (b, w, v) => `${b} ${w} ${ing(v)}`],
  ] },
  { key: 'do_helper', why: HELPER, swaps: [
    [`^(what|where|why|how)\\s+(you|we|they)\\s+${ANY}\\b(?![^?]*\\b(?:is|was)\\b)`, (q, w, v) => `${q} do ${w} ${v}`],
    [`^(what|where|why|how)\\s+(he|she|it)\\s+(${THIRD}|${BASES})\\b(?![^?]*\\b(?:is|was)\\b)`, (q, w, v) => `${q} does ${w} ${base(v)}`],
    [`\\b(I|you|we|they)\\s+(?:not|no)\\s+${ANY}\\b`, (w, v) => `${w} don't ${v}`],
    [`\\b(he|she|it)\\s+(?:not|no)\\s+${ANY}\\b`, (w, v) => `${w} doesn't ${v}`],
    [`${LEAD}(he|she|it)\\s+don't\\b`, (l, w) => `${l}${w} doesn't`],
  ] },
  { key: 'do_helper', why: '쫄병 does, did가 s와 과거를 이미 가져갔어요. 뒤 동사는 원래 모양 그대로!', swaps: [
    [`\\b((?:do|does|did)(?:n't|\\s+not|\\s+(?:I|you|we|they|he|she|it)))\\s+(${BENT})\\b`, (a, v) => `${a} ${base(v)}`],
  ] },
  { key: 'do_helper', why: '쫄병 does, did가 s와 과거를 이미 가져갔어요. 뒤 동사는 원래 모양 그대로!', swaps: [
    [`${LEAD}(I|you|we|they|he|she)\\s+(do|does|did)\\s+(${BENT})\\b`, (l, w, a, v) => `${l}${w} ${a} ${base(v)}`],
  ] },
  { key: 'one_verb', why: '하는 중 모양은 혼자 못 서요. 왕관 쓴 am, are, is를 앞에 세워 주세요.', swaps: [
    [`${LEAD}${WHO_IT}\\s+(${ING})\\b`, (l, w, v) => `${l}${w}${be(w)} ${v}`],
    ['\\b(I|we|they|you)\\s+very\\s+(like|love|want|hate|need)\\b', (w, v) => `${w} really ${v}`],
    [`\\b(look(?:ing)?\\s+forward\\s+to)\\s+${ANY}\\b`, (a, v) => `${a} ${ing(v)}`],
  ] },
  { key: 'two_second', why: "he, she, it은 지금 이야기일 때 동사 끝에 s 꼬리가 붙어요.", swaps: [
    [`${LEAD}(he|she|my\\s+(?:mom|dad|boss|friend|brother|sister|wife|husband|son|daughter|teacher)|david|sarah)\\s+(${either([...VERBS.keys()].filter((v) => formsOf(v).past !== v))})\\b`, (l, w, v) => `${l}${w} ${formsOf(v).third}`],
  ] },
  // 2. 지금 상태
  { key: 'state_now', why: NOW_STATE, swaps: [
    [`${LEAD}(I|we|they|he|she|it)${HOW}\\s+${BARE_STATE}\\b`, (l, w, h, s) => `${l}${w}${be(w)}${h} ${s}`],
    [`\\b${WHO_IT}\\s+(?:was|were)${HOW}\\s+${STATE}(\\s+(?:right\\s+)?now)\\b`, (w, h, s, n) => `${w}${be(w)}${h} ${s}${n}`],
  ] },
  { key: 'state_now', only: 'state_now', unless: /\b(?:yesterday|last|ago|earlier|when|before|then|this morning)\b/i, why: NOW_STATE, swaps: [
    [`\\b${WHO_IT}\\s+(?:was|were)${HOW}\\s+${STATE}\\b`, (w, h, s) => `${w}${be(w)}${h} ${s}`],
    [`\\b(the|my|your)\\s+(\\w+)\\s+was${HOW}\\s+${STATE}\\b`, (d, n, h, s) => `${d} ${n} is${h} ${s}`],
  ] },
  // 3. 직접 닿기 vs 징검다리
  { key: 'direct_touch', why: BRIDGE, swaps: [
    [`\\b(I|we|they|you)\\s+(don't\\s+)?worry\\s+(you|him|her|them|my|your|the|it|this|that)\\b`, (w, n = '', o) => `${w} ${n}worry about ${o}`],
    [`\\b(don't\\s+worry)\\s+(it|him|her|them|me|the|that|this)\\b`, (a, o) => `${a} about ${o}`],
    [`\\b(knock|knocked|knocking|knocks)\\s+(the|a|my|your|his|her)\\b`, (a, o) => `${a} on ${o}`],
    [`\\b(live|lives|lived|living)\\s+${PLACES}\\b`, (a, o) => `${a} in ${o}`],
    [`\\b(listen|listens|listened|listening)\\s+(music|${THING.slice(1, -1)})\\b`, (a, o) => `${a} to ${o}`],
    [`\\b(wait|waited|waiting)\\s+(me|him|her|you|us|them|the|my|your)\\b`, (a, o) => `${a} for ${o}`],
    [`\\b(look|looked|looking)\\s+(me|him|them|this|the|my|it)\\b`, (a, o) => `${a} at ${o}`],
    [`\\b(wave|waved|waving)\\s+(me|him|her|you|us|them)\\b`, (a, o) => `${a} at ${o}`],
    [`\\b(talk|talked|talking)\\s+(me|him|her|you|us|them)\\b`, (a, o) => `${a} to ${o}`],
    [`\\b(sit|sat|sitting)\\s+(the|my|your|this|that)\\s+(chair|bench|sofa|couch|floor|bed)\\b`, (a, d, o) => `${a} on ${d} ${o}`],
    [`\\b(go|goes|went|going)\\s+(school|bed|church)\\b`, (a, o) => `${a} to ${o}`],
    [`\\b(discuss|discussed|discussing)\\s+about\\b`, (a) => a],
    [`\\b(marry|married)\\s+with\\s+(me|him|her|you|my|a)\\b`, (a, o) => `${a} ${o}`],
    [`\\b(enter|entered)\\s+(?:to|into)\\b`, (a) => a],
    [`\\b(visit|visited|contact|contacted|call|called)\\s+to\\s+(me|him|her|you|us|them|my|the|${PLACES.slice(1, -1)})\\b`, (a, o) => `${a} ${o}`],
    [`\\b(go|goes|went|going|come|came|get|got)\\s+to\\s+(home|here|there)\\b`, (a, o) => `${a} ${o}`],
  ] },
  { key: 'give_two', why: '받는 사람은 징검다리 없이 바로 옆 칸에 앉아요. 사람 먼저, 물건은 나중!', swaps: [
    [`\\b(give|gave|send|sent|show|showed|tell|told|teach|taught|bring|brought|buy|bought|lend|lent)\\s+(?:to|for)\\s+(me|him|her|us|them|you)\\s+(a|an|the|my|your|some|this|that|it)\\b`, (a, w, o) => `${a} ${w} ${o}`],
  ] },
  // 4. to 유무
  { key: 'to_or_now', why: TO_OR_NOW, swaps: [
    [`\\b(make|makes|made|making|let|lets|letting)\\s+(${PERSON})\\s+to\\s+${ANY}\\b`, (a, w, v) => `${a} ${w} ${v}`],
    [`\\b(want|wants|wanted|need|needs|needed|ask|asked|tell|told|expect|allow|allowed)\\s+(me|you|him|her|us|them)\\s+${ANY}\\b`, (a, w, v) => `${a} ${w} to ${v}`],
  ] },
  // 5. 주머니에 넣는 모양
  { key: 'would_have', why: "상상 속에서는 이미 끝난 일이에요. have 뒤에는 다 끝난 모양이 와요.", swaps: [
    [`\\b((?:would|could|should)(?:n't|\\s+not)?(?:'ve|\\s+have)${ADV})\\s+(${PAST_NOT_PP}|${BASE_NOT_PP})\\b`, (a, v) => `${a} ${done(v)}`],
    [`\\b((?:I|you|we|they|he|she)'d\\s+have${ADV})\\s+(${PAST_NOT_PP})\\b`, (a, v) => `${a} ${done(v)}`],
  ] },
  { key: 'have_own', why: DONE_SHAPE, swaps: [
    [`((?:\\b(?:have|has|haven't|hasn't)|'ve)${ADV})\\s+(?:went|go|gone)(\\s+to\\s+(?!(?:bed|work|sleep)\\b))`, (a, b) => `${a} been${b}`],
    [`((?:\\b(?:have|has|had|haven't|hasn't|hadn't)|'ve)${ADV})\\s+(${PAST_NOT_PP}|${SURE_BASE_NOT_PP})\\b`, (a, v) => `${a} ${done(v)}`],
    [`((?:\\b(?:have|has|haven't|hasn't)|'ve)\\s+(?:never|ever|already|just))\\s+(${BASE_NOT_PP})\\b`, (a, v) => `${a} ${done(v)}`],
  ] },
  { key: 'daily_moves', why: "gonna 앞에는 '상태' 말이 꼭 있어요. I'm gonna를 한 덩어리로 흘려 보세요.", swaps: [
    [`${LEAD}${WHO_IT}(\\s+not)?\\s+(gonna|going\\s+to|supposed\\s+to)\\b`, (l, w, n = '', g) => `${l}${w}${be(w)}${n} ${g}`],
  ] },
  // 6. 안 세는 말
  { key: 'same_stuff', why: UNIFORM, swaps: [
    [`\\bmany\\s+${MASS}s?\\b`, (m) => `a lot of ${m}`],
    [`\\b(?:a|an)\\s+${MASS}\\b(?=\\s*(?:$|[,.!?]|(?:for|to|and|from|at|in|on|with|yesterday|today|please|now|about)\\b))`, (m) => `some ${m}`],
    [`\\b(some|any|the|my|your|his|her|our|their|this|much|no|more|of)\\s+(?:these\\s+)?(advice|information|furniture|luggage|baggage|homework|bread|equipment|knowledge|evidence)s\\b`, (d, m) => `${d} ${m}`],
    [`\\b(advice|information|furniture|luggage|baggage|homework|bread|equipment|knowledge|evidence)s\\b`, (m) => `some ${m}`],
  ] },
  { key: 'in_on_at', why: 'in은 둘러싸인 공간, on은 달력 한 칸, at은 콕 찍은 점이에요. 얼마나 콕 집었는지 떠올려 보세요.', swaps: [
    [`\\b(?:in|at)\\s+${DAYS}\\b`, (d) => `on ${d}`],
    [`\\b(?:in|on)\\s+(\\d{1,2}(?::\\d\\d)?\\s*(?:o'clock|am|pm|a\\.m\\.|p\\.m\\.)|noon|night)(?!\\w)`, (d) => `at ${d}`],
    [`\\b(?:on|at)\\s+the\\s+(morning|afternoon|evening)\\b(?!\\s+of)`, (d) => `in the ${d}`],
    [`\\bin\\s+(morning|afternoon|evening)\\b`, (d) => `in the ${d}`],
    [`\\bon\\s+${MONTHS}\\b(?!\\s+(?:\\d|first|second|third))`, (d) => `in ${d}`],
    ['\\bat\\s+the\\s+night\\b', () => 'at night'],
  ] },
  { key: 'put_take_get', why: '몸을 접어 들어가면 get in, 발을 딛고 올라서면 get on이에요.', swaps: [
    ['\\b(get|got|getting)\\s+on\\s+(the|a|my|your|his|her)\\s+(car|taxi|cab)\\b', (a, d, o) => `${a} in ${d} ${o}`],
    ['\\b(get|got|getting)\\s+in\\s+(the|a|my)\\s+(bus|train|subway|plane)\\b', (a, d, o) => `${a} on ${d} ${o}`],
  ] },
  { key: 'five_verbs', type: 'konglish', why: '우리말을 그대로 옮긴 조합이에요. 골라 집으면 take, 없던 걸 만들어 내면 make, 해치우면 do!', swaps: [
    ['\\b(?:do|eat)\\s+(a\\s+shower|medicine|my\\s+medicine|the\\s+medicine)\\b', (o) => `take ${o}`],
    ['\\b(?:did|ate)\\s+(a\\s+shower|medicine|my\\s+medicine|the\\s+medicine)\\b', (o) => `took ${o}`],
    ['\\bdo\\s+a\\s+mistake\\b', () => 'make a mistake'],
    ['\\bdid\\s+a\\s+mistake\\b', () => 'made a mistake'],
    ['\\b(?:make|made)\\s+(my\\s+|the\\s+)?homework\\b', (o = '') => `do ${o}homework`],
  ] },
  // 7. 오해받기 쉬운 콩글리시
  { key: 'hair_safe', type: 'konglish', why: '잠깐, 그대로 말하면 전혀 다른 뜻으로 들려서 상대가 당황해요! 안전한 표현으로 바꿔 둘게요.', swaps: [
    [`\\bI(?:'m|\\s+am)(\\s+(?:so|very|really|too))?\\s+hard${END}`, (h = '') => `It's${h} hard`],
    [`\\bI(?:'m|\\s+am)(?:\\s+(?:so|very|really|all))?\\s+wet${END}`, () => "I'm soaked"],
    [`\\bI(?:'m|\\s+am)(\\s+(?:so|very|really|too))?\\s+hot${END}`, (h = '') => `It's${h} hot`],
    ['\\b(?:slept|sleep)\\s+with\\s+(my\\s+(?:friends?|roommates?|co-?workers?|classmates?|boss))\\b', (o) => `shared a room with ${o}`],
    ['\\b(like|love|hate|likes|loves|hates)\\s+(dog|cat|puppy|horse|rabbit|bird)(?=\\s*(?:$|[,.!?]|(?:and|but|so|because|more|very)\\b))', (a, o) => `${a} ${o === 'puppy' ? 'puppies' : `${o}s`}`],
    ['\\bcan\\s+(you|he|she|they)\\s+speak\\s+(english|korean|japanese|chinese)\\b', (w, l) => `${single(w) ? 'Does' : 'Do'} ${w} speak ${l}`],
    ['\\b(did you|have you)\\s+(eat|eaten)\\s+(?:rice|a\\s+meal|meal)\\b', (a, v) => `${a} ${v}`],
  ] },
  { key: 'be_state', why: '지금 이 순간의 상태니까 Are you waiting?처럼 상태 쪽으로!', swaps: [
    ['^do\\s+(you|they|we)\\s+(wait|leave|cry|laugh|joke|listen)(\\s+for\\s+\\w+)?(\\s+(?:right\\s+)?now)?(?=\\s*(?:$|\\?))', (w, v, f = '', n = '') => `Are ${w} ${ing(v)}${f}${n}`],
    [`\\bdo\\s+(you|they|we)\\s+${ACT}\\b([^.?!]*\\b(?:right\\s+)?now\\b)`, (w, v, r) => `Are ${w} ${ing(v)}${r}`],
    [`\\bdoes\\s+(he|she|it)\\s+${ACT}\\b([^.?!]*\\b(?:right\\s+)?now\\b)`, (w, v, r) => `Is ${w} ${ing(v)}${r}`],
  ] },
  { key: 'direct_touch', why: 'to는 지금 가는 물리적 길, for는 원래 목적지(멈춰 있어도 성립)예요.', swaps: [
    ['\\b(train|bus|flight|plane|ferry|subway)\\s+is\\s+to\\b', (a) => `${a} is for`],
    [`\\b(leave|leaves|left|leaving)\\s+to\\s+${PLACES}\\b`, (a, o) => `${a} for ${o}`],
    [`\\b(go|goes|went|going|come|came)\\s+for\\s+(school|work|bed|${PLACES.slice(1, -1)})\\b`, (a, o) => `${a} to ${o}`],
  ] },
];

/** 틀리진 않았지만 더 원어민답게 바꿀 수 있는 말 */
const UPGRADES: Rule[] = [
  { key: 'certainty', why: '표·약속 다 정해졌나요? 그러면 will 대신 ing나 현재로 쓰면 확실한 느낌이 살아요. will은 지금 순간 마음먹은 거예요!', swaps: [
    [`\\b${WHO}(?:\\s+will|'ll)\\s+(meet|have|go|see|leave|fly|visit|eat|start|move|work|come|take|get)\\b([^.?!]*\\b(?:tomorrow|tonight|at\\s+\\d+|next\\s+\\w+|this\\s+\\w+|on\\s+\\w+day)\\b)`, (w, v, r) => `${w}${be(w)} ${ing(v)}${r}`],
  ] },
  { key: 'have_been', why: "지금 상태를 묻는 말이면 I've로 현재까지 연결해 주세요. 단순 과거는 '옛날 얘기, 지금이랑 무관' 느낌이 나요.", unless: /\b(?:yesterday|last|ago|when|earlier|before|in \d{4}|this morning|then)\b/i, swaps: [
    [`${LEAD}(I|we|you|they)\\s+(?:already\\s+)?(finished|solved|lost|forgot|decided|fixed|changed|moved|saw|ate|sent|left|found|broke|bought)\\b`, (l, w, v) => `${l}${w}'ve ${/already/i.test(l) ? 'already ' : ''}${done(v)}`],
    [`${LEAD}(I|we|you|they)\\s+didn't\\s+(finish|solve|decide|fix|see|eat|send|hear|find|try|start|do)\\b`, (l, w, v) => `${l}${w} haven't ${done(v)}`],
  ] },
  { key: 'done_noun', why: "동작을 길게 풀기보다 '완결된 일 하나'로 묶으면 훨씬 부드럽고 원어민다워요.", swaps: [
    ['\\bfought\\s+seriously\\b', () => 'had a serious fight'],
    ["\\blet's\\s+talk\\s+quickly\\b", () => "Let's have a quick talk"],
    ['\\btalk\\s+quickly\\b', () => 'have a quick talk'],
    ['\\bwalked\\s+slowly\\b', () => 'took a slow walk'],
    ["\\b(I'll|I\\s+will|let\\s+me|can\\s+you|could\\s+you)\\s+look\\s+at\\s+(it|this|that)\\b", (a, o) => `${a} take a look${o === 'it' ? '' : ` at ${o}`}`],
    [`^(please\\s+)?sit\\s+down${END}`, (a = '') => `${a}have a seat`],
    [`^(just\\s+|please\\s+)?try\\s+it${END}`, (a = '') => `${a}give it a try`],
    [`\\b(sleep|rest)\\s+(?:a\\s+little|a\\s+bit|well)${END}`, (v) => `get some ${v}`],
  ] },
  { key: 'get_in_out', why: '차, 엘리베이터, 급한 상황처럼 걸림돌을 넘어 안팎이 바뀌면 go보다 get이 딱이에요.', swaps: [
    ['\\bgo\\s+(?:in|into|inside)\\s+(the\\s+|my\\s+|your\\s+)?(car|taxi|cab|elevator|bed)\\b', (d = '', o) => `get ${o === 'bed' ? 'into' : 'in'} ${d}${o}`],
    ['\\bgo\\s+out\\s+(?:of\\s+)?(the\\s+|my\\s+|your\\s+)(car|taxi|cab|elevator|room|house|building|bed)\\b', (d, o) => `get out of ${d}${o}`],
    [`^(?:hurry[,!.]?\\s+)?go\\s+out(\\s+(?:right\\s+)?now)${END}`, (n) => `get out${n}`],
  ] },
  { key: 'would_imagine', why: 'will은 현실 채널에서 바로 밀어붙이는 느낌이에요. would로 한 발 물러서면 부드러워져요.', swaps: [
    ['\\bwill\\s+you\\b', () => 'Would you'],
    ["\\bI\\s+want\\s+(a|an|some|the)\\b", (o) => `I'd like ${o}`],
  ] },
  { key: 'certainty', why: '마음은 먹었지만 아직 확정은 아닐 때, 입에 가장 잘 붙는 건 gonna예요.', swaps: [
    [`\\b${WHO}\\s+will\\s+${ANY}\\b`, (w, v) => `${w}${be(w)} gonna ${v}`],
  ] },
];

const compile = (rules: Rule[]) => rules.map((rule) => ({ rule, swaps: rule.swaps.map(([p, to]) => ({ re: new RegExp(p, 'i'), to })) }));
const COMPILED = compile(RULES);
const COMPILED_UPGRADES = compile(UPGRADES);
type Compiled = ReturnType<typeof compile>;

const apply = (text: string, { swaps }: Compiled[number]) =>
  swaps.reduce((now, { re, to }) => now.replace(re, (...hit) => {
    const at = hit.findIndex((x) => typeof x === 'number');
    return to(...(hit.slice(1, at) as string[]));
  }), text);
const capital = (original: string, text: string) => (/^[A-Z]/.test(original) ? text.replace(/^[a-z]/, (c) => c.toUpperCase()) : text);
const plain = (text: string) => text.replace(/[‘’`]/g, "'").trim();

/** 확실한 실수를 차례로 고칩니다. 설명은 가장 먼저 걸린 것 하나만 보여 줍니다. */
export function findMistake(text: string, lesson?: string): Mistake | null {
  const original = plain(text);
  let now = original;
  let first: Rule | undefined;
  for (const item of COMPILED) {
    const { rule } = item;
    if ((rule.only && rule.only !== lesson) || rule.unless?.test(now)) continue;
    const next = apply(now, item);
    if (next !== now) first ??= rule;
    now = next;
  }
  return first ? { corrected: capital(original, now), key: first.key, why: first.why, type: first.type ?? 'grammar' } : null;
}

/** 틀린 문장은 아니지만 더 원어민다운 말이 있으면 알려 줍니다. */
export function findUpgrade(text: string): Mistake | null {
  const original = plain(text);
  for (const item of COMPILED_UPGRADES) {
    if (item.rule.unless?.test(original)) continue;
    const next = apply(original, item);
    if (next !== original) return { corrected: capital(original, next), key: item.rule.key, why: item.rule.why, type: 'nuance' };
  }
  return null;
}

const ARTICLES = words('a an the some');
const ARTICLE_LESSONS: FeelingKey[] = ['same_stuff', 'a_to_the', 'have_get_take', 'done_noun'];
/** 문장의 뼈대. 명사나 형용사는 바꿔 말해도 되지만 이 말들은 맞아야 합니다. */
const SKELETON = words(
  'am is are was were been being do does did have has had will would could can should not to in on at for about from off out up down away back through over into with of get got take took put make made give gave let how',
);

/** 드릴 채점: 실수가 없고, 뼈대가 정답과 같으면 통과 */
export function judge(said: string, drill: Pick<DrillItem, 'target_en' | 'native_alt'>, lesson: string) {
  const mistake = findMistake(said, lesson);
  const heard = mistake?.type === 'stt_likely' ? mistake.corrected : said;
  const real = mistake && mistake.type !== 'stt_likely' ? mistake : null;
  const pass = !real && [drill.target_en, drill.native_alt].some((answer) => {
    const { ops, score } = diffWords(heard, answer);
    if (score === 1) return true;
    if (score < 0.5) return false;
    const off = ops.filter((o) => o.type !== 'same');
    if (off.some((o) => SKELETON.has(o.word) || (ARTICLES.has(o.word) && ARTICLE_LESSONS.includes(lesson as FeelingKey)))) return false;
    // go / went처럼 같은 동사의 모양만 다르면 시간이 어긋난 것
    return !off.some((a) => a.type === 'extra' && off.some((b) => b.type === 'missing' && baseOf(a.word) && baseOf(a.word) === baseOf(b.word)));
  });
  return { pass, mistake: real };
}

const HELPERS = words("am is are was were be been do does did have has had will would can could not going want wanted trying i you he she we they");
/** 핵심 동사만 채점: 관사와 to는 빼고, 동사와 쫄병이 순서대로 맞는지 봅니다. */
export function sameVerbCore(said: string, target: string): boolean {
  const { ops } = diffWords(said, target);
  return ops.some((o) => o.type === 'same') && !ops.some((o) => o.type !== 'same' && !ARTICLES.has(o.word) && o.word !== 'to' && (HELPERS.has(o.word) || baseOf(o.word)));
}
