/** 내려받은 음성 인식 파일을 보관하는 곳. 모델을 바꾸면 숫자를 올립니다. */
export const EAR_CACHE = 'ear-v1';

export type ToWorker = { type: 'open'; base: string } | { type: 'hear'; id: number; pcm: Float32Array };
export type FromWorker =
  | { type: 'progress'; percent: number }
  | { type: 'ready' }
  | { type: 'failed'; reason: string }
  | { type: 'text'; id: number; text: string | null };
