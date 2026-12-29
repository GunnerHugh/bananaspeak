"""교재 문장을 자연스러운 미국 영어 음성으로 만들어 public/voice에 넣습니다.

문장을 바꾸거나 더했을 때만 다시 돌리면 됩니다 (Python 3.12, ffmpeg 필요). 순서는 README 참고.
음성 모델: Kokoro-82M v1.0 (Apache-2.0), 목소리 af_heart
사용법: python make-voices.py <lines.json> <모델 폴더> <임시 폴더> [번호/전체]
  번호/전체를 주면 그 몫의 문장만 만들어 임시 폴더에 두고, 없으면 모아서 앱에 넣습니다.
"""
import hashlib, json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
RATE = 24000
# 사전에 없는 구어체
EXTRA = {"would've": 'wˈʊdəv', "could've": 'kˈʊdəv', "should've": 'ʃˈʊdəv', "might've": 'mˈItəv', "must've": 'mˈʌstəv'}


def name(text):
    return hashlib.sha1(text.encode()).hexdigest()[:16] + '.mp3'


def synth(lines, models, tmp):
    import numpy as np
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    from misaki import en, espeak

    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 1
    kokoro = Kokoro.from_session(ort.InferenceSession(str(models / 'kokoro.onnx'), opts), str(models / 'voices.bin'))
    g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False))
    g2p.lexicon.golds.update(EXTRA)
    for text in lines:
        out = tmp / name(text)
        if out.exists():
            continue
        phonemes, _ = g2p(text.replace('’', "'"))
        audio, _ = kokoro.create(phonemes, voice='af_heart', speed=1.0, is_phonemes=True, trim=False)
        # 앞뒤 무음을 다듬고 크기를 맞춥니다.
        loud = np.flatnonzero(np.abs(audio) > 0.01)
        audio = audio[max(0, loud[0] - int(0.04 * RATE)) : loud[-1] + int(0.12 * RATE)]
        voiced = audio[np.abs(audio) > 0.02]
        audio = audio * min(0.1 / np.sqrt(np.mean(voiced**2)), 0.95 / np.abs(audio).max())
        fade = np.linspace(0, 1, int(0.01 * RATE))
        audio[: len(fade)] *= fade
        audio[-len(fade) :] *= fade[::-1]
        part = out.with_suffix('.part')
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', str(part)],
            input=audio.astype('float32').tobytes(), check=True)
        part.rename(out)
        print(json.dumps({'text': text, 'phonemes': phonemes, 'seconds': round(len(audio) / RATE, 2)}, ensure_ascii=False), flush=True)


def pack(groups, tmp):
    out = ROOT / 'public/voice'
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob('*.mp3'):
        old.unlink()
    packs, clips = [], {}
    for i, group in enumerate(groups):
        data = b''
        for line in group:
            clip = (tmp / name(line['text'])).read_bytes()
            clips[line['key']] = [i, len(data), len(clip)]
            data += clip
        # 내용이 바뀌면 파일 이름도 바뀌어, 옛 파일이 캐시에 남아 있어도 섞이지 않습니다.
        packs.append(hashlib.sha1(data).hexdigest()[:10])
        (out / f'{packs[-1]}.mp3').write_bytes(data)
    (ROOT / 'src/data/voices.json').write_text(json.dumps({'packs': packs, 'clips': clips}, separators=(',', ':')) + '\n')


groups = json.loads(pathlib.Path(sys.argv[1]).read_text())
tmp = pathlib.Path(sys.argv[3])
tmp.mkdir(parents=True, exist_ok=True)
if len(sys.argv) > 4:
    i, n = map(int, sys.argv[4].split('/'))
    synth([l['text'] for g in groups for l in g][i::n], pathlib.Path(sys.argv[2]), tmp)
else:
    pack(groups, tmp)
