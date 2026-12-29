"""레슨을 여는 말 강의(src/data/talks.ts)를 음성으로 만들어 public/talk에 넣습니다.

한국어: Supertonic 3 (목소리 3번), 영어 예문: make-voices.py가 만든 원어민 음성
사용법: python make-talks.py <talks.json> <Supertonic 폴더> <make-voices 임시 폴더> <임시 폴더> [번호/전체]
  번호/전체를 주면 그 몫의 한국어 문장만 만들고, 없으면 이어 붙여 앱에 넣습니다.
"""
import hashlib, json, pathlib, subprocess, sys
import numpy as np

ROOT = pathlib.Path(__file__).resolve().parent.parent
RATE = 24000


def name(text):
    return hashlib.sha1(text.encode()).hexdigest()[:16]


def level(audio):
    """앞뒤 무음을 다듬고 크기를 맞춥니다."""
    loud = np.flatnonzero(np.abs(audio) > 0.01)
    audio = audio[max(0, loud[0] - int(0.03 * RATE)) : loud[-1] + int(0.1 * RATE)]
    voiced = audio[np.abs(audio) > 0.02]
    audio = audio * min(0.1 / np.sqrt(np.mean(voiced**2)), 0.95 / np.abs(audio).max())
    fade = np.linspace(0, 1, int(0.01 * RATE))
    audio[: len(fade)] *= fade
    audio[-len(fade) :] *= fade[::-1]
    return audio


def ffmpeg(args, data):
    return subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], input=data, stdout=subprocess.PIPE, check=True).stdout


def synth(lines, model, tmp):
    import sherpa_onnx as so

    part = lambda n: str(model / n)
    tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1, supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=part('duration_predictor.int8.onnx'), text_encoder=part('text_encoder.int8.onnx'),
        vector_estimator=part('vector_estimator.int8.onnx'), vocoder=part('vocoder.int8.onnx'),
        tts_json=part('tts.json'), unicode_indexer=part('unicode_indexer.bin'), voice_style=part('voice.bin')))))
    for text in lines:
        out = tmp / (name(text) + '.f32')
        if out.exists():
            continue
        g = so.GenerationConfig()
        g.sid, g.speed, g.num_steps, g.extra = 3, 1.0, 16, {'lang': 'ko'}
        made = tts.generate(text, g)
        raw = np.array(made.samples, dtype='float32').tobytes()
        out.write_bytes(ffmpeg(['-f', 'f32le', '-ar', str(made.sample_rate), '-ac', '1', '-i', '-', '-ar', str(RATE), '-f', 'f32le', '-'], raw))
        print(text, flush=True)


def build(talks, voices, tmp):
    out = ROOT / 'public/talk'
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*.mp3'):
        old.unlink()
    index = {}
    for talk in talks:
        parts, starts, at = [], [], 0
        for i, line in enumerate(talk['lines']):
            if 'ko' in line:
                raw = ffmpeg(['-i', str(voices / (name(line['say']) + '.mp3')), '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-'], None)
            else:
                raw = (tmp / (name(line['say']) + '.f32')).read_bytes()
            audio = level(np.frombuffer(raw, dtype='float32').copy())
            # 영어 문장 앞뒤에는 조금 더 쉬어서 귀에 들어오게 합니다.
            english = 'ko' in line or (i + 1 < len(talk['lines']) and 'ko' in talk['lines'][i + 1])
            gap = np.zeros(int((0.55 if english else 0.35) * RATE), dtype='float32')
            starts.append(round(at / RATE, 2))
            parts += [audio, gap]
            at += len(audio) + len(gap)
        mp3 = ffmpeg(['-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '40k', '-f', 'mp3', '-'], np.concatenate(parts).astype('float32').tobytes())
        file = hashlib.sha1(mp3).hexdigest()[:10]
        (out / f'{file}.mp3').write_bytes(mp3)
        index[talk['day']] = {'file': file, 'seconds': round(at / RATE), 'starts': starts}
    (ROOT / 'src/data/talkTimes.json').write_text(json.dumps(index, separators=(',', ':')) + '\n')


talks = json.loads(pathlib.Path(sys.argv[1]).read_text())
tmp = pathlib.Path(sys.argv[4])
tmp.mkdir(parents=True, exist_ok=True)
if len(sys.argv) > 5:
    i, n = map(int, sys.argv[5].split('/'))
    synth([l['say'] for t in talks for l in t['lines'] if 'ko' not in l][i::n], pathlib.Path(sys.argv[2]), tmp)
else:
    build(talks, pathlib.Path(sys.argv[3]), tmp)
