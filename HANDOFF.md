# HANDOFF — 세션 인계 스냅샷

> 갱신은 기능 단위 커밋·푸시 또는 기기·에이전트 전환 시점에만 한다. 통째로 덮어쓰고 누적하지 않는다. 50~100줄 이내.
> 순서: TASK.json 갱신 → 이 파일 덮어쓰기 → 같은 커밋·푸시. 상태값·명세는 적지 않고 TASK id·feature id·경로로 가리킨다.

- 갱신: 2027-01-01 / 기기: 맥미니 / 에이전트: claude

## 현재 상태

- 직전 기능: T-023 · BOT-001 — 봇 쓰기 API `POST /api/bot/documents` (사용법 `docs/bot-api.md`)
- 2027-01-01: 헤르메스 신비 프로필에 `wpc-push` 스킬 작성(레포 밖, `~/.hermes/profiles/sinbi/skills/note-taking/wpc-push/`). 볼트의 reviewed 노트(장르 34·아티스트 46)를 API로 보낸다. dry-run 80건 변환 OK, 실전송 2건(shoegaze, my-bloody-valentine) 생성·갱신·화면 표시 확인
- development 데이터: 위 2건만 있음(bot-test-*는 이미 없음)
- PAGE-003·BOT-001 passes false(JW 확인 전). 미커밋 변경: 없음(`.claude/`만 미추적)

## 핵심 결정

- 봇이 웹 조사로 바로 쓰지 않고, 엄지→신비 검수를 거친 볼트 reviewed 노트를 올린다(품질·출처 검수 재사용). 매핑은 `music_archive.py` wpc_export 재사용
- 담당 봇은 신비(JW 2027-01-01). 신비 SOUL.md의 "Sanity 직접 쓰기 금지"를 "wpc-push로 development에 직접 쓸 수 있다"로 변경(백업 `SOUL.md.bak-20270101`). 으나·엄지는 그대로 금지
- 실행 계기는 JW 지시("wpc에 올려"). 검수 후 자동 등록은 아님
- 테스트 단계라 바로 발행. 운영 전환 시 초안 모드·decisions.tsv D-001~003 재검토

## 주의사항

- `.env.local`의 `SANITY_API_WRITE_TOKEN`·`BOT_WRITE_SECRET` 값 출력 금지. `src/lib/bot/env.ts`의 dataset 가드를 약하게 만들지 않는다
- wpc-push는 dev 서버(localhost:3000)가 켜져 있어야 한다. 꺼져 있으면 봇은 멈추고 보고한다
- API가 members·featured·이미지를 받지 않아 아티스트 멤버는 본문 "## 멤버"로만, 이미지는 없음. 아티스트 상세 페이지(PAGE-004) 없음
- Sanity CLI는 `./node_modules/.bin/sanity`로 직접 실행. 초안까지 보려면 `--api-version v2021-06-07`
- rtk가 curl 출력을 자르므로 HTML grep은 `rtk proxy curl`로

## 다음 첫 액션

1. JW: dev 서버(3000)를 켠 뒤 Discord에서 신비에게 "wpc에 전체 올려" → 결과(created/failed/WARN) 확인. 봇이 새 SOUL·스킬을 못 읽으면 신비 세션·게이트웨이 재시작이 필요할 수 있음(JW 판단)
2. 등록 후 JW가 PAGE-003(/artists)·BOT-001 확인 → passes 갱신
3. 프론트 디자인 개편: `design-direction`(필요 시 `pick-prototype`) → 토큰·공통 레이아웃·기존 3페이지 적용 TASK → PAGE-004
