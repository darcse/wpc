# HANDOFF — 세션 인계 스냅샷

> 갱신은 기능 단위 커밋·푸시 또는 기기·에이전트 전환 시점에만 한다. 통째로 덮어쓰고 누적하지 않는다. 50~100줄 이내.
> 순서: TASK.json 갱신 → 이 파일 덮어쓰기 → 같은 커밋·푸시. 상태값·명세는 적지 않고 TASK id·feature id·경로로 가리킨다.

- 갱신: 2027-01-01 / 기기: 맥미니 / 에이전트: claude

## 현재 상태

- T-024(UX-001)로 `docs/design/DESIGN.md`의 색·서체·모서리·폭을 머리글·바닥글, 장르 목록·상세, 아티스트 목록, 404에 적용했다
- 메인(/)은 새 토큰만 입힌 임시 화면이다. 커버 중심 메인은 아직 없다. 시안은 `docs/design/proposals/myaudio-ref/index.html`
- development 데이터: 장르 34·아티스트 19 발행. 이미지가 있는 문서는 0개, 앨범·글 문서도 없음
- 미커밋 변경: 없음(`.claude/`만 미추적)

## 핵심 결정 (JW 2027-01-01)

- 이름의 뜻: 음악의 감성에 젖어 베갯잇을 적시는 밤
- 마이오디오 메인처럼 커버로 촘촘히 채운 다크 화면. 글자·무늬로만 채우는 안은 "비어 보인다"로 탈락
- 스크롤 연출 없이 마이크로 인터랙션만. 메인 항목은 나중에 바꾼다
- 동떨어진 장르 문서는 지우지 않고 D-006 숨기기 기능 때 숨긴다(`docs/decisions.tsv` D-007)
- 목록 카드는 작은 정사각 썸네일 + 글 구성(플래너 결정). 이미지가 없을 때 큰 빈 칸을 피하기 위해서다

## 주의사항

- `--max-width-site`는 1288px다. 내용 1240px에 좌우 여백 24px씩을 더한 값이라 1240으로 줄이지 않는다
- 폭은 `SiteContainer`로 맞춘다. `max-w-site`만 쓰면 머리글과 왼쪽 선이 어긋난다
- Tailwind v4의 `scale-*`는 `scale` 속성을 바꾼다. 전환은 `transition-[scale,filter]`로 쓴다
- `.site-root`가 `overflow-wrap: anywhere`를 상속시킨다. flex 안에서 `break-words`를 붙이면 긴 이름이 넘칠 수 있다
- 시안의 커버는 iTunes Search API에서 찾은 Apple 주소다. 공개 적용 전 사용 조건 확인 필요. Ride·Low는 못 찾음
- 아티스트 27팀 백업: `docs/backups/270101_removed-artists.json`
- 명랑·귀여운·장난스러운 인상과 둥글고 통통한 제호 금지
- `.env.local`의 `SANITY_API_WRITE_TOKEN`·`BOT_WRITE_SECRET` 값 출력 금지. `src/lib/bot/env.ts` dataset 가드 약화 금지
- dev 서버는 localhost:3000(JW가 띄움). 아티스트 상세(PAGE-004)·앨범·글 페이지는 아직 없음(404)
- rtk가 curl 출력을 자르므로 HTML grep은 `rtk proxy curl`로

## 다음 첫 액션

1. 커버를 Sanity에 어떻게 둘지(직접 업로드인지 외부 주소인지, Apple 이미지 사용 조건) 조사해 JW에게 추천안을 낸다
2. 정해지면 메인 TASK를 쓴다. 앨범 문서가 0건이라 봇 API의 album 지원(`src/lib/bot/validate.ts`)이 먼저 필요할 수 있다
3. PAGE-004 아티스트 상세
4. 나중: 숨기기 기능(D-006·D-007), /studio의 불필요한 서체 미리 받기(D-008)
