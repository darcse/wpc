# HANDOFF — 세션 인계 스냅샷

> 갱신은 기능 단위 커밋·푸시 또는 기기·에이전트 전환 시점에만 한다. 통째로 덮어쓰고 누적하지 않는다. 50~100줄 이내.
> 순서: TASK.json 갱신 → 이 파일 덮어쓰기 → 같은 커밋·푸시. 상태값·명세는 적지 않고 TASK id·feature id·경로로 가리킨다.

- 갱신: 2027-01-01 / 기기: 맥미니 / 에이전트: claude

## 현재 상태

- 디자인 방향 확정. 기준은 `docs/design/DESIGN.md`, 화면은 `docs/design/proposals/myaudio-ref/index.html`
- 실제 사이트에는 아직 적용하지 않았다(TASK.json은 직전 T-023 그대로)
- development 데이터: 장르 34·아티스트 19 발행. 이미지가 있는 문서는 0개, 앨범·글 문서도 없음
- 미커밋 변경: 없음(`.claude/`만 미추적)

## 핵심 결정 (JW 2027-01-01)

- 이름의 뜻: 음악의 감성에 젖어 베갯잇을 적시는 밤
- 마이오디오 메인처럼 커버로 촘촘히 채운 다크 화면으로 간다. 이미지 없이 글자·무늬로 채우는 안은 "비어 보인다"로 탈락
- 거창한 스크롤 연출 없이 마이크로 인터랙션만
- 메인에 들어가는 항목은 나중에 바꾼다
- 슈게이즈·드림 팝과 동떨어진 아티스트·장르는 제외(`docs/decisions.tsv` D-005)

## 주의사항

- 아티스트 27팀은 JW 승인으로 삭제했다. 백업은 `docs/backups/270101_removed-artists.json`(문서 원본이라 그대로 create하면 복구된다)
- 장르 문서 34개는 그대로다. 아티스트가 0팀인 장르가 20개이고 J-Rock·Britpop은 남은 팀이 쓴다. Rock·Punk Rock·Heavy Metal·Black Metal은 남는 장르의 상위라 지우기 전에 연결을 풀어야 한다
- 시안의 커버는 iTunes Search API에서 이름으로 찾은 Apple 주소다. 공개 적용 전 사용 조건 확인 필요. Ride·Low는 못 찾음
- 명랑·귀여운·장난스러운 인상과 둥글고 통통한 제호 금지
- myinspo의 조합 초안 `dark-music-genre-magazine`은 쓰지 않는다
- 풀페이지 캡처는 clip 대신 뷰포트 높이를 문서 높이로 늘려 찍는다
- `.env.local`의 `SANITY_API_WRITE_TOKEN`·`BOT_WRITE_SECRET` 값 출력 금지. `src/lib/bot/env.ts` dataset 가드 약화 금지
- dev 서버는 localhost:3000(JW가 띄움). 아티스트 상세(PAGE-004)·앨범·글 페이지는 아직 없음(404)
- rtk가 curl 출력을 자르므로 HTML grep은 `rtk proxy curl`로

## 다음 첫 액션

1. 색·서체 토큰(`src/app/(site)/site.css`, `src/lib/fonts.ts`), 머리글·바닥글, 기존 3페이지(장르 목록·상세, 아티스트 목록)에 `docs/design/DESIGN.md`를 적용하는 TASK를 쓴다. T-023은 `docs/tasks/`로 보관. 파일이 4개 이상이라 워커에게 맡긴다
2. 동떨어진 장르 문서 정리 여부를 JW에게 확인한다(아티스트 27팀만 지시받아 장르는 남겨 둠)
3. 커버를 Sanity에 어떻게 둘지 정한 뒤 메인과 PAGE-004로 간다
4. 나중: 관리자·헤르메스 제외 기능(`docs/decisions.tsv` D-006)
