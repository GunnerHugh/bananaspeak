import type { InferenceSession, Tensor, TypedTensor } from 'onnxruntime-web/wasm';

type Ort = typeof import('onnxruntime-web/wasm');

export const HEAR_RATE = 16_000;
const [START, END] = [1, 2];
/** 교재는 숫자를 글자로 씁니다. */
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
/** 'at 6.' → 'at six.' 시각(7:30)과 6pm은 그대로 둡니다. */
export const spellNumbers = (text: string) => text.replace(/(^|\s)(1[0-2]|\d)(?![\da-z:]|\.\d)/g, (_, gap: string, n: string) => gap + NUMBERS[Number(n)]);
const HEADS = 8;
const HEAD_SIZE = 36;

/** 16kHz 소리를 영어 문장으로 바꿉니다. (Moonshine tiny) */
export async function transcribe(ort: Ort, encoder: InferenceSession, decoder: InferenceSession, tokens: string[], pcm: Float32Array): Promise<string> {
  const ones = (n: number) => new ort.Tensor('int64', new BigInt64Array(n).fill(1n), [1, n]);
  const { last_hidden_state: hidden } = await encoder.run({ input_values: new ort.Tensor('float32', pcm, [1, pcm.length]), attention_mask: ones(pcm.length) });
  const mask = ones(hidden.dims[1]);

  const past: Record<string, Tensor> = {};
  const names = decoder.inputNames.filter((n) => n.startsWith('past_key_values.'));
  for (const name of names) past[name] = new ort.Tensor('float32', new Float32Array(0), [1, HEADS, 0, HEAD_SIZE]);

  const out: number[] = [];
  let next = START;
  // 잡음에서 같은 말을 끝없이 되풀이하지 않도록 길이에 맞춰 끊습니다.
  const limit = Math.ceil((pcm.length / HEAR_RATE) * 6.5) + 4;
  for (let step = 0; step < limit; step++) {
    const result = await decoder.run({
      ...past,
      input_ids: new ort.Tensor('int64', BigInt64Array.of(BigInt(next)), [1, 1]),
      encoder_hidden_states: hidden,
      encoder_attention_mask: mask,
      use_cache_branch: new ort.Tensor('bool', Uint8Array.of(step ? 1 : 0), [1]),
    });
    const scores = (result.logits as TypedTensor<'float32'>).data;
    next = scores.reduce((best, v, i) => (v > scores[best] ? i : best), 0);
    if (next === END) break;
    out.push(next);
    for (const name of names) {
      // 소리 쪽 기억은 첫 단계에서 한 번만 만들어집니다.
      if (step && name.includes('.encoder.')) continue;
      past[name] = result[name.replace('past_key_values', 'present')];
    }
  }
  return spellNumbers(out.map((id) => tokens[id]).join('').replace(/<[^>]*>/g, '').replace(/▁/g, ' ')).trim();
}
