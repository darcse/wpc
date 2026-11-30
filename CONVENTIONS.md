# CONVENTIONS.md — Wet Pillow Club (WPC)

## 프로젝트 개요

슈게이징과 주변 장르를 다루는 한국어 밴드 음악 아카이브. 공개·읽기 전용 중심이다.
배포 URL: https://wpc-khaki.vercel.app/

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
- 데이터셋: 로컬·에이전트는 `development`만, Vercel 운영은 `production`. `production` 접근과 쓰기 토큰 사용 금지.
- 에이전트의 Sanity 문서 직접 생성·수정·삭제 금지. 입력은 JW가 Studio에서 한다.
- 스키마 필드 삭제·이름 변경·타입 변경 금지. 추가는 선택 필드로 한다.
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
- 비밀값: `.env*` 출력·커밋 금지, 서버 전용 키에 `NEXT_PUBLIC_` 금지, 환경변수 전체 출력 금지.
- 검증 명령은 `npm run build`, `npm run lint`뿐이다(`tsc`, `build:verify` 없음).
- Next.js 16은 학습 지식과 다를 수 있으므로 코드 작성 전 `node_modules/next/dist/docs/`를 확인한다.
