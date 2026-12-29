/* 영어의 강세 박자: 뜻을 담은 말은 또렷하게, 이어 주는 말은 흘립니다. */
const WEAK = new Set(
  "a an the to for of in on at from with by as and or but so if than that i you he she it we they me him her us them my your his its our their am is are was were be been being do does did have has had can could will would should must gonna wanna gotta i'm you're he's she's it's we're they're i've you've we've they've i'd you'd he'd she'd we'd they'd i'll you'll he'll she'll we'll they'll there's that's let's just some would've could've should've".split(' '),
);
const FRONT =
  /^(?:(?:what|where|why|how|who|when)\s+(?:are|do|did|does|is)\s+(?:you|we|they|he|she|i|it)|(?:i'm|you're|we're|they're|he's|she's)\s+(?:gonna|going\s+to|trying\s+to|supposed\s+to)|i\s+(?:just|was\s+gonna|was\s+trying\s+to|kind\s+of)(?:\s+(?:wanna|want\s+to))?|(?:i|you|we|they)\s+(?:want\s+to|wanna|have\s+to|gotta|need\s+to)|(?:he|she)\s+(?:wants|has|needs)\s+to|(?:can|could|do|did|would|are)\s+you(?:\s+(?:want\s+to|wanna|gonna))?|do\s+you\s+want\s+me\s+to|i\s+don't\s+(?:want\s+to|wanna|have\s+to))\b/i;

export interface Beat { text: string; weight: 'front' | 'weak' | 'strong' | 'peak' }

const bare = (w: string) => w.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z']/g, '');

/** 문장이 '흘려보내는 앞부분'으로 시작하는지 */
export const frontOf = (sentence: string) => FRONT.exec(sentence.replace(/[‘’]/g, "'"))?.[0] ?? '';

/** 단어마다 힘의 크기를 매깁니다. 마지막 핵심어가 가장 셉니다. */
export function beats(sentence: string): Beat[] {
  const front = frontOf(sentence).split(/\s+/).filter(Boolean).length;
  const words = sentence.split(/\s+/).filter(Boolean);
  const list = words.map((text, i): Beat => ({ text, weight: i < front ? 'front' : WEAK.has(bare(text)) ? 'weak' : 'strong' }));
  let last = list.length - 1;
  while (last > 0 && list[last].weight !== 'strong') last--;
  if (list.length) list[list[last].weight === 'strong' ? last : list.length - 1].weight = 'peak';
  return list;
}

/** 힘줄 단어 + 흘리기·끝소리 요령을 한 줄로 */
export function rhythmTip(sentence: string): string {
  const list = beats(sentence);
  const strong = list.filter((b) => b.weight === 'peak' || b.weight === 'strong').map((b) => b.text.replace(/[^\w']/g, '').toUpperCase());
  const words = list.map((b) => bare(b.text));
  const stress = `강세는 ${strong.slice(-3).join(', ')}!`;
  const flap = words.findIndex((w, i) => /[aeiou][td]$/.test(w) && /^[aeiou]/.test(words[i + 1] ?? ''));
  if (flap >= 0) return `${stress} ${words[flap]} ${words[flap + 1]}는 t/d를 'ㄹ'처럼 굴려 이어요.`;
  const first = words.find((w) => ['excuse', 'remember', "it's", 'about', 'because', 'expensive', 'tomorrow'].includes(w));
  if (first) return `${stress} ${first}는 첫음절을 흘리고 뒤에 힘을 줘요.`;
  const lips = /\b(?:do you|on it|saw|what are you)\b/i.exec(sentence)?.[0];
  if (lips) return `${stress} ${lips}는 입술 힘을 빼고 모으지 말고 발음해요.`;
  const stop = words.findIndex((w, i) => i < words.length - 1 && /[a-z]{2}[td]$/.test(w) && /^[^aeiou]/.test(words[i + 1]));
  if (stop >= 0) return `${stress} ${words[stop]}의 끝소리는 터뜨리지 말고 숨만 딱 막아요.`;
  const letter = list.filter((b) => b.weight !== 'front').map((b) => bare(b.text)).find((w) => /^[fpl]/.test(w) && w.length > 2 && !WEAK.has(w));
  if (letter) {
    const how = { f: 'F는 바람 새기', p: 'P는 입술 닫았다 터뜨리기', l: 'L은 혀끝을 앞니 두 개 뒤에' }[letter[0] as 'f' | 'p' | 'l'];
    return `${stress} ${letter}의 ${how}.`;
  }
  const schwa = words.find((w) => ['to', 'for', 'of', 'a', 'the', 'can', 'at'].includes(w));
  return schwa ? `${stress} ${schwa}는 '어'에 가깝게 흘려요.` : `${stress} 나머지는 힘을 빼고 한 덩어리로 흘려요.`;
}

/** 정답의 앞 2~3단어. 짧은 문장은 다 드러나지 않게 1~2단어만 보여 줍니다. */
export function firstChunk(sentence: string) {
  const words = sentence.split(' ');
  return words.slice(0, words.length > 5 ? 3 : words.length > 3 ? 2 : 1).join(' ');
}
