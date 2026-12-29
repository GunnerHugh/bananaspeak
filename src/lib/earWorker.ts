/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { EAR_CACHE, type FromWorker, type ToWorker } from './earFiles';
import { transcribe } from './moonshine';

/* 화면이 멈추지 않도록 음성 인식은 따로 떨어진 작업자에서 돌립니다. */

const post = (message: FromWorker) => self.postMessage(message);

let model: Promise<(pcm: Float32Array) => Promise<string>> | undefined;

async function open(base: string) {
  // 압축을 푼 크기. 진행률을 보여 주는 데만 씁니다.
  const files = [
    { url: new URL(wasmUrl, self.location.href).href, size: 14_848_852 },
    { url: `${base}encoder.ort`, size: 13_281_600 },
    { url: `${base}decoder.ort`, size: 30_412_256 },
    { url: `${base}tokens.json`, size: 316_249 },
  ];
  const total = files.reduce((sum, f) => sum + f.size, 0);
  const cache = await caches.open(EAR_CACHE);
  let received = 0;
  const parts: Uint8Array[] = [];
  for (const { url, size } of files) {
    const saved = await cache.match(url);
    if (saved) {
      parts.push(new Uint8Array(await saved.arrayBuffer()));
      received += size;
      continue;
    }
    const response = await fetch(url);
    if (!response.ok || !response.body) throw new Error(`${url} ${response.status}`);
    const chunks: Uint8Array[] = [];
    const reader = response.body.getReader();
    for (let read = await reader.read(); !read.done; read = await reader.read()) {
      chunks.push(read.value);
      received += read.value.length;
      post({ type: 'progress', percent: Math.min(99, Math.floor((received / total) * 100)) });
    }
    const blob = new Blob(chunks as BlobPart[]);
    await cache.put(url, new Response(blob));
    parts.push(new Uint8Array(await blob.arrayBuffer()));
  }
  const [wasm, encoderFile, decoderFile, tokenFile] = parts;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm.buffer as ArrayBuffer;
  const encoder = await ort.InferenceSession.create(encoderFile);
  const decoder = await ort.InferenceSession.create(decoderFile);
  const tokens = JSON.parse(new TextDecoder().decode(tokenFile)) as string[];
  const run = (pcm: Float32Array) => transcribe(ort, encoder, decoder, tokens, pcm);
  await run(new Float32Array(16_000)); // 첫 문장이 느리지 않도록 한 번 돌려 둡니다
  return run;
}

let queue = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === 'open') {
    model ??= open(data.base);
    model.then(() => post({ type: 'ready' }), (e: Error) => { model = undefined; post({ type: 'failed', reason: e.message }); });
    return;
  }
  const { id, pcm } = data;
  queue = queue.then(async () => {
    try {
      post({ type: 'text', id, text: await (await model!)(pcm) });
    } catch {
      post({ type: 'text', id, text: null });
    }
  });
};
