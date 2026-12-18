# HANDOFF — 세션 인계 스냅샷

> 갱신은 기능 단위 커밋·푸시 또는 기기·에이전트 전환 시점에만 한다. 통째로 덮어쓰고 누적하지 않는다. 50~100줄 이내.
> 순서: TASK.json 갱신 → 이 파일 덮어쓰기 → 같은 커밋·푸시. 상태값·명세는 적지 않고 TASK id·feature id·경로로 가리킨다.

- 갱신: 2026-12-18 / 기기: 맥미니 / 에이전트: claude

## 현재 상태

- 방금 커밋: T-023 · BOT-001 — 헤르메스 봇용 쓰기 API `POST /api/bot/documents` (artist·genre, development 전용, 바로 발행). 사용법 `docs/bot-api.md`
- PAGE-003(/artists)은 JW 브라우저 확인 대기. BOT-001도 passes false(JW 확인 전)
- 미커밋 변경: 없음(`.claude/`만 미추적)

## 핵심 결정

- 콘텐츠 등록 병목 해소를 위해 PAGE-004보다 봇 쓰기 기능을 먼저 넣음(JW 2026-12-18)
- 봇은 Sanity를 직접 쓰지 않고 wpc 라우트를 거친다: 검증·마크다운→본문·장르 이름→참조·aiGenerated=true를 서버가 강제. 쓰기 토큰은 wpc 서버에만
- 테스트 단계라 drafts가 아니라 바로 발행. 운영(production) 전환 시 초안 모드로 바꾸고 decisions.tsv D-001~003(동시 생성, chunked 본문, DNS SSRF)을 재검토
- 자동 슬러그는 영문 이름에서만 만든다. 한글 이름은 slug 필수(400), 이름 다른 문서와 겹치면 409

## 주의사항

- `.env.local`에 `SANITY_API_WRITE_TOKEN`(Sanity 토큰 이름 `wpc-bot-dev`, Editor 권한)과 `BOT_WRITE_SECRET`이 있다. 값 출력 금지. Editor 토큰은 production에도 쓸 수 있으므로 `src/lib/bot/env.ts`의 dataset 가드를 약하게 만들지 않는다
- dev 서버 포트는 3000(T-023 context의 3001은 오기)
- development 데이터는 전부 테스트용: seed-test-artist-a~d, drafts.seed-test-artist-e, bot-test 장르·아티스트, 이미지 에셋 1개, Shoegaze22 장르, test 아티클. JW 승인으로 전부 삭제하기로 함(삭제 직전 목록을 JW에게 다시 보여주고 실행)
- Sanity CLI는 `./node_modules/.bin/sanity`로 직접 실행(npx는 rtk가 npm run으로 바꿔 실패)

## 다음 첫 액션

1. development 문서 최종 목록 조회(`./node_modules/.bin/sanity documents query ... --dataset development`, drafts·이미지 에셋 포함) → JW 확인 → 삭제
2. 헤르메스 스킬 작성(`~/.hermes/skills/` 아래): `http://localhost:3000/api/bot/documents`, `.env.local`의 BOT_WRITE_SECRET 읽기, slug 항상 명시, 장르 먼저 등록, 출처 필수·원문 복사·지어낸 인용 금지
3. 헤르메스로 실제 장르·아티스트 채운 뒤 JW가 PAGE-003·BOT-001 확인 → passes 갱신 → PAGE-004(아티스트 상세) TASK 작성
