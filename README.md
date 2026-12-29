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

## 배포

`main`에 푸시하면 GitHub Actions가 테스트와 빌드를 거쳐 GitHub Pages에 배포합니다.
처음 한 번은 저장소의 Settings > Pages > Source를 **GitHub Actions**로 바꿔야 합니다.
