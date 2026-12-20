# CONVENTIONS.md — Wet Pillow Club (WPC)

## 프로젝트 개요

슈게이징과 주변 장르를 다루는 한국어 밴드 음악 아카이브. 공개·읽기 전용 중심이다.
배포 URL: https://wpc-khaki.vercel.app/

---

## 하네스 예외

이 절은 AGENTS.md·HARNESS.md와 충돌할 때 우선한다.

- 검증 명령: 이 레포에는 `tsc`, `build:check`, `build:verify` 스크립트가 없다. `npm run lint`, `npm run build`를 쓴다(AGENTS.md의 `npm run build` 금지보다 우선). docs layer 작업은 빌드 검증을 요구하지 않는다. 워커 지시문의 검증도 이 두 명령이다.
- 커밋 메시지는 `feat|fix|chore|docs(T-NNN 또는 범위): 요약` 형식이다(시각 접두사 없음).
- 이 프로젝트는 Sanity를 쓴다. HARNESS.md의 SQL·`docs/sql/` 규칙은 해당 없다.
- TASK.json에는 `layer`·`dataset` 필드가 있다(아래 "TASK.json 확장 필드").
- `feedback.md`는 플래너의 검증 결과 파일이다(아래 "feedback.md 형식").
- AGENTS.md 맨 위 `nextjs-agent-rules` 블록은 `next dev`가 자동으로 쓰는 관리 블록이다. 수정하지 않고, `sync.sh update`는 이 블록을 보존한다.

---

## 적용 스택 규칙

stacks/sanity.md, stacks/vercel.md

---

## 영역

영역: 개인

---

## 회고 등급

회고 등급: standard
커밋 형식: scoped

---

## 커밋 경로

챗 모드에서 auto_commit 시 git add 대상: src public scripts (docs, feature_list, TASK.json은 항상 포함)

---

## 기술 스택

- Framework: Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript. Node.js `>=22.12`
- Database: Sanity (콘텐츠 백엔드, Studio는 `/studio`에 임베드). Supabase는 쓰지 않는다.
- Deployment: Vercel
- AI: Google Gemini(`@google/genai`), Studio AI 글쓰기 전용. 서버 전용 키 `GEMINI_API_KEY`
- External API: Sanity 웹훅 → `POST /api/revalidate-tag`(태그 재검증, 시크릿 `SANITY_REVALIDATE_SECRET`)

버전 상세와 실행 명령은 `README.md`, 환경변수 이름은 `.env.example`이 기준이다.

---

## 폴더 구조

```
wpc/
├─ src/
│  ├─ app/
│  │  ├─ (site)/        공개 사이트 라우트 그룹 (site.css에 색 토큰)
│  │  ├─ studio/        Sanity Studio 임베드 (레이아웃·스타일 분리)
│  │  └─ api/           revalidate-tag, studio-ai/generate
│  ├─ components/       site/, genres/ 등 화면 컴포넌트
│  ├─ lib/              site.ts, fonts.ts, studio-ai/ (Gemini 글쓰기)
│  └─ sanity/
│     ├─ schemaTypes/   콘텐츠 모델 스키마
│     ├─ queries/       사이트 GROQ
│     ├─ lib/           client, fetch, image, live
│     ├─ actions/ components/ studio/   Studio 확장(AI 글쓰기 UI·인증)
├─ docs/                content-model.md, webhook-setup.md, design/, tasks/(완료 TASK 보관)
├─ feature_list/        기능 스펙 원본 (passes 포함)
├─ TASK.json            현재 작업 1건
└─ feedback.md          Claude Code 검증 결과
```

---

## DB 스키마·RLS

- Sanity 문서 타입: `genre`, `artist`, `album`, `article` + 공유 타입 `blockContent`, `sourceItem`. 기준 문서는 `docs/content-model.md`이며 코드와 다르면 임의로 바꾸지 말고 보고한다.
- 데이터셋: 로컬·에이전트는 `development`만, Vercel 운영은 `production`이다. 에이전트 권한 규칙은 stacks/sanity.md를 따른다.
- 공개 여부는 Sanity draft/published로만 통제한다(`reviewStatus` 필드 없음).
- 목록류(장르 소속 아티스트·앨범, 하위 장르 등)는 저장하지 않고 `references()` 쿼리로 계산한다.
- RLS는 없다(Sanity). Studio 검증은 API 쓰기에 적용되지 않는다.

---

## 도메인 규칙

- 한국어 단일 사이트. 다국어·번역 필드를 두지 않는다. Studio 라벨·검증 메시지는 한국어, 필드명은 영문.
- 모든 문서 타입에 `aiGenerated`(필수, 기본 true)와 `sources`를 둔다. `aiGenerated`가 true면 화면에 'AI 작성'으로 표시한다. 저자 필드는 없다.
- 아티클·아티스트는 출처 1개 이상이 편집 규칙이다. 연도·멤버·수상·수치 같은 구체 사실은 출처 없이 쓰지 않는다.
- 외부 글은 길게 그대로 가져오지 않고 직접 요약·재서술한다. 실존 인물 발언·가상의 저자명을 지어내지 않는다.
- `summary`는 160자 이내. 이미지가 있으면 alt 필수. slug는 공개 후 바꾸지 않는다.
- 본문에 유튜브 임베드를 넣지 않는다(뮤비는 앨범 필드로만).
- 디자인: 기준은 `docs/design/README.md`·`DESIGN.md`. 색은 `src/app/(site)/site.css` 토큰에만 정의하고 컴포넌트에 색 코드를 직접 쓰지 않는다. `docs/design/mockups`의 가짜 문구·제외 요소·CDN 링크는 가져오지 않는다.
- UI: `window.confirm/alert/prompt` 금지(인라인 확인 UI). 입력·본문 16px 이상, 메타·라벨 12px 이상, 터치 영역 44px 이상, 핀치 확대 허용. 반응형 확인 폭 390 / 800 / 1024 / 1440.
- 비밀값: `.env*` 출력·커밋 금지, 서버 전용 키에 `NEXT_PUBLIC_` 금지, 환경변수 전체 출력 금지. 셸 환경변수 전체를 출력하는 명령(env, printenv, set, export -p 등)과 process.env 전체 출력·로깅을 쓰지 않는다. 비밀 변수는 존재 여부와 길이만 확인한다. 값이 출력된 사실을 알게 되면 즉시 result에 보고하고 키 폐기·재발급을 안내한다.
- 검증 명령은 `npm run build`, `npm run lint`뿐이다(`tsc`, `build:verify` 없음).
- Next.js 16은 학습 지식과 다를 수 있으므로 코드 작성 전 `node_modules/next/dist/docs/`를 확인한다.

---

## TASK.json 확장 필드

- `layer`·`dataset`은 `goal`·`context`·`scope`·`done`과 같이 수정하지 않는다. 구현 전에 `layer`를 읽는다.
- `layer`가 `research`이면 어떤 파일도 만들거나 수정하지 않고 조사 결과만 `result`에 적는다.

---

## 플래너(Claude Code) 규칙

- 한 줄 수정 같은 작은 작업과 이 문서(`CONVENTIONS.md`) 수정은 직접 한다. 구현은 기본적으로 워커(Cursor 등)에게 넘긴다.
- 워커의 `result`는 자기 보고이므로 그대로 믿지 말고 직접 확인한다. 확인하지 못한 항목은 통과로 쓰지 않고 `미확인`과 이유를 적는다.
- `passes`는 JW가 동작을 확인한 뒤에만 바꾸고, 저장 후 파일을 다시 읽어 확인한다.
- 검증 결과를 남겨야 할 때는 `feedback.md`를 쓴다.
- 별도 포트로 `next start`를 띄운 경우 끝나면 종료한다. JW가 켠 dev 서버는 건드리지 않는다.
- 비밀값(`.env*`)·production 데이터가 걸리거나 force push·푸시된 이력 수정이 필요한 크리티컬 리스크가 있으면 먼저 묻는다.
- 워커는 Orca 채팅형으로 플래너가 직접 띄운다(`worker-start --agent cursor --worktree current`). JW에게 전달을 맡기지 않는다.
- 검수 단계(선택): 플래너는 착수 전에 범위와 위험도를 판단하고, TASK를 쓸 때 JW에게 "검수 필요 여부와 이유"를 한 줄로 알린다. 아래 중 하나라도 해당하면 워커 완료 후 읽기 전용 검수자(Codex)를 한 번 더 둔다: 스키마 변경·데이터 이관 / 인증·권한·비밀값·웹훅 / 여러 타입이 함께 쓰는 공용 구조(본문 렌더러·쿼리 헬퍼·레이아웃) / 로컬에서 재현하기 어려운 캐시·재검증 동작. 검수자는 파일을 수정하지 않고 `파일:라인` 근거가 붙은 보고서만 낸다. 수정은 플래너가 워커에게 다시 보낸다. 플래너는 워커·검수자 보고를 diff로 확인한 뒤 JW에게 보고한다.

---

## feedback.md 형식

검증 1회당 파일 하나를 덮어쓴다.

1. 맨 위 한 줄 결론(대상 feature와 steps 충족 여부)
2. 검증 메타(날짜, 대상 TASK·커밋, 환경)
3. 항목별 PASS / FAIL / 미확인 표(근거: 측정값·명령·스크린샷 경로)
4. FAIL 상세(재현 방법, 원인 추정, 수정 제안)
5. 관찰·리스크(FAIL 아님)
6. TASK result 자기 보고와의 대조
