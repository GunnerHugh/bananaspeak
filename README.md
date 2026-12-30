# BananaSpeak

문법 용어 없이 감각으로 익히는 개인용 영어 스피킹 PWA.

```bash
npm install
npm run dev      # 개발 서버
npm test         # 패턴 판별, 체험 모드, API 오류 처리 테스트
npm run build    # dist/ 생성
npm run preview  # 빌드 결과 확인 (PWA 포함)
```

- 휴대폰에서 마이크와 홈 화면 설치를 쓰려면 `dist/`를 HTTPS 주소로 배포해야 합니다. (`localhost`는 예외)
- AI 튜터는 Claude입니다. 웹 버전은 앱의 설정에서 Claude API 키(`sk-ant-...`)를 입력합니다. 브라우저 `localStorage`에 평문으로 저장되므로 개인 기기에서만 쓰세요. 키가 없거나 호출이 실패하면 체험 모드로 대체됩니다.
- `npm run build:claude`는 claude.ai 아티팩트용 `dist-claude/index.html`을 만듭니다. API 키 없이 보는 사람의 Claude 계정으로 답하고, 학습 기록도 그 계정에 저장합니다.
- 학습 내용은 모두 `src/data/`에 있습니다: 32일 레슨 `curriculum.ts`, 감각 사전과 원본 강의 링크 `feelingMap.ts`, 자가진단 8세트 `diagnostics.ts`, 빠른 훈련 `decks.ts`·`shortsSeed.ts`·`nouns.ts`·`drama.ts`, 보스전 `reviews.ts`.
- 예문, 드릴, 장면은 이 앱을 위해 새로 쓴 것이고 강의 대사는 들어 있지 않습니다.
- AI 없이 도는 교정 규칙과 드릴 채점은 `src/lib/coach.ts`, 패턴 판별식은 `src/lib/patterns.ts`에 있습니다.
- 색은 `src/index.css`의 역할 토큰으로 관리하며 시스템의 라이트/다크/고대비 설정을 따릅니다. 항상 밝게 쓰려면 그 파일의 `prefers-color-scheme: dark` 블록 두 개와 `index.html`의 다크 `theme-color`를 지우고 `color-scheme`을 `light`로 바꾸세요.
- AI 프롬프트와 JSON 스키마는 `src/lib/aiTutor.ts`에 있습니다.

## 음성

교재 문장은 미리 만든 음성(`public/voice`)으로, 레슨을 여는 말 강의는 `public/talk`로 들려줍니다. AI가 그때그때 지어낸 문장만 기기의 목소리로 읽습니다.

- 영어: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), 목소리 `af_heart`
- 한국어: [Supertonic 3](https://github.com/supertone-inc/supertonic)

### 앱에 든 음성 인식

아이폰 사파리의 음성 인식은 두 번째부터 무음만 받는 버그가 있습니다([WebKit 326069](https://github.com/WebKit/WebKit/pull/84786)). 그래서 받겠다고 한 기기에서는 직접 녹음해 [Moonshine tiny](https://github.com/moonshine-ai/moonshine)(영어 모델은 MIT, `public/ear/LICENSE.txt`)로 받아 적습니다. `onnxruntime-web`으로 기기 안에서 돌아가고 녹음은 밖으로 나가지 않습니다. 모델 파일을 바꾸면 `src/lib/earFiles.ts`의 `EAR_CACHE` 숫자를 올립니다.

### 음성 다시 만들기

영어 문장이나 `src/data/talks.ts`를 고쳤을 때만 필요합니다. Python 3.12와 ffmpeg를 준비하고, `work` 폴더에 모델을 받아 둡니다.

```bash
pip install "misaki[en]" kokoro-onnx sherpa-onnx soundfile   # spaCy의 en_core_web_sm도 필요
npx vite-node scripts/dump-voice-lines.ts work
python scripts/make-voices.py work/lines.json work/model work/clips 0/1   # 새 문장 만들기
python scripts/make-voices.py work/lines.json work/model work/clips       # 앱에 넣기
python scripts/make-talks.py work/talks.json work/supertonic work/clips work/ko 0/1
python scripts/make-talks.py work/talks.json work/supertonic work/clips work/ko
```

`work/model`에는 [kokoro-onnx 릴리스](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)의 모델을 `kokoro.onnx`, `voices.bin`으로, `work/supertonic`에는 [sherpa-onnx 릴리스](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models)의 `sherpa-onnx-supertonic-3-tts-int8`을 풀어 넣습니다.

## 아이폰 앱

사파리의 음성 인식 버그를 피하려고, 웹 화면을 띄우고 마이크만 아이폰 음성 인식으로 이어 주는 앱입니다.

1. Xcode에서 새 iOS App(SwiftUI)을 만들고 `ContentView.swift` 전체를 `xcode/ContentView.swift`로 바꿉니다.
2. TARGETS > Info에 `Privacy - Microphone Usage Description`과 `Privacy - Speech Recognition Usage Description`을 추가합니다.

앱은 학습 기록을 `Application Support/Backups`에 날짜별로 14일치 남기고, 화면 저장소가 비면 최근 것을 되살립니다. API 키는 백업과 내보낸 파일에 넣지 않습니다.

## 배포

`main`에 푸시하면 GitHub Actions가 테스트와 빌드를 거쳐 GitHub Pages에 배포합니다.
처음 한 번은 저장소의 Settings > Pages > Source를 **GitHub Actions**로 바꿔야 합니다.
