import { useEffect, useState } from 'react';

/** claude.ai 아티팩트로 빌드했을 때만 true. 이때는 API 키 없이 보는 사람의 Claude 계정을 씁니다. */
export const IN_CLAUDE = import.meta.env.MODE === 'artifact';

/** 아이폰 앱으로 빌드했을 때만 true */
export const IN_APP = import.meta.env.MODE === 'app';

export interface Sample {
  json(input: string, options: { cache: false; effort: 'low' }): Promise<unknown>;
}
export interface Dictation {
  start(options: { language: string }): Promise<void>;
  stop(): Promise<void>;
  onPartial(handler: (e: { text: string }) => void): () => void;
  onFinal(handler: (e: { text: string }) => void): () => void;
  onState(handler: (e: { state: string; reason?: string }) => void): () => void;
}
interface Snapshot {
  exists: boolean;
  data(): unknown;
  metadata: { fromCache: boolean };
}
export interface Db {
  doc(path: string): { get(): Promise<Snapshot>; set(value: unknown): Promise<void> };
}
interface Capabilities {
  sample: Sample;
  dictation: Dictation;
  db: Db;
  user: { id(): Promise<string> };
}

export async function loadCapability<K extends keyof Capabilities>(name: K): Promise<Capabilities[K] | null> {
  if (IN_APP && name === 'dictation') return (await import('./nativeMic')).nativeMic as Capabilities[K];
  const host = (window as unknown as { claude?: { use(name: string): Promise<unknown> } }).claude;
  if (!IN_CLAUDE || !host) return null;
  return host.use(name).then((v) => (v ?? null) as Capabilities[K] | null, () => null);
}

/** 보는 사람이 거절했거나 쓸 수 없는 계정이면 다시 묻지 않습니다. */
let blocked = false;
export const blockSample = () => { blocked = true; };
export const sampleBlocked = () => blocked;

/** 지금 실제로 AI가 답하는지. 확인이 끝나기 전에는 된다고 봅니다. */
export function useHasTutor(apiKey: string): boolean {
  const [available, setAvailable] = useState(true);
  useEffect(() => {
    if (IN_CLAUDE) void loadCapability('sample').then((s) => setAvailable(s !== null));
  }, []);
  return IN_CLAUDE ? available && !blocked : apiKey !== '';
}
