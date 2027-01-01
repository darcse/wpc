# HANDOFF — 세션 인계 스냅샷

> 갱신은 기능 단위 커밋·푸시 또는 기기·에이전트 전환 시점에만 한다. 통째로 덮어쓰고 누적하지 않는다. 50~100줄 이내.
> 순서: TASK.json 갱신 → 이 파일 덮어쓰기 → 같은 커밋·푸시. 상태값·명세는 적지 않고 TASK id·feature id·경로로 가리킨다.

- 갱신: 2027-01-01 / 기기: 맥미니 / 에이전트: claude

## 현재 상태

- T-025(BOT-002)로 봇 API가 앨범을 받는다. Apple Music 앨범 주소를 보내면 커버 주소만 `album.coverUrl`에 저장한다
- BOT-002 passes가 false인 이유: Studio의 커버 주소 칸·검증 오류를 못 봤다(Studio 로그인 필요, JW 확인 대상)
- development 데이터: 장르 34·아티스트 19·앨범 18 발행. 커버 18장 모두 열림. 이미지 에셋 0개
- 메인(/)은 임시 화면이다. 커버 중심 메인은 아직 없다. 시안은 `docs/design/proposals/myaudio-ref/index.html`
- 미커밋 변경: 없음(`.claude/`만 미추적)

## 핵심 결정 (JW 2027-01-01)

- 커버는 저장하지 않고 마이오디오처럼 Apple 주소에서 불러온다(D-011). Cover Art Archive는 느려서 제외
- Apple 조건 때문에 커버를 쓰는 화면에는 Apple Music 링크를 함께 둔다(D-012). 모양은 메인 TASK에서 정한다
- 화면에서는 직접 올린 `cover`가 있으면 그것을, 없으면 `coverUrl`을 쓴다. 둘 다 없으면 토큰 색 면
- 마이오디오 메인처럼 커버로 촘촘히 채운 다크 화면. 스크롤 연출 없이 마이크로 인터랙션만
- 동떨어진 장르는 숨기기 기능 때 숨긴다(D-006·D-007)

## 주의사항

- 커버 주소 끝의 `1000x1000bb.jpg`에서 크기 부분을 바꾸면 작은 이미지를 받는다. 격자에는 작은 크기를 쓴다. `next/image` 기본 최적화는 서버가 이미지를 받아 캐시하므로 D-011과 맞는지 먼저 확인한다
- `next.config.ts`의 이미지 허용 호스트에는 cdn.sanity.io만 있다
- 앨범 데이터의 빈 곳: Bauhaus는 Apple 검색에서 못 찾아 앨범 없음. The Jesus and Mary Chain은 Psychocandy를 못 찾아 Darklands로 등록
- 발매일이 빈 앨범: Whirlpool(Apple 값이 1991-01-01뿐), Spiderland(Apple 판본마다 3/15·3/27로 다름). 정렬할 때 날짜 없는 앨범을 처리해야 한다
- Daydream Nation은 Apple(10/4)과 MusicBrainz(10/18)가 달라 MusicBrainz 값을 썼다
- 헤르메스 `wpc-push` 스킬은 아직 앨범을 보내지 않는다
- `--max-width-site`는 1288px(내용 1240px + 좌우 24px)다. 폭은 `SiteContainer`로 맞춘다
- Tailwind v4의 `scale-*` 전환은 `transition-[scale,filter]`로 쓴다
- 명랑·귀여운·장난스러운 인상과 둥글고 통통한 제호 금지
- `.env.local` 값 출력 금지. `src/lib/bot/env.ts` dataset 가드 약화 금지
- dev 서버는 localhost:3000(JW가 띄움). 아티스트 상세(PAGE-004)·앨범·글 페이지는 아직 없음(404)
- rtk가 curl 출력을 자르므로 HTML grep은 `rtk proxy curl`로

## 다음 첫 액션

1. 메인 TASK를 쓴다. feature_list/PAGE.json에 메인 항목을 먼저 추가하고, 시안과 `docs/design/DESIGN.md`를 기준으로 앨범 쿼리와 커버 격자를 만든다. Apple Music 링크 모양을 이때 정한다
2. JW가 Studio에서 커버 주소 칸을 확인하면 BOT-002 passes를 바꾼다
3. PAGE-004 아티스트 상세
4. 나중: 숨기기 기능(D-006·D-007), /studio 서체 미리 받기(D-008), 헤르메스 앨범 전송
