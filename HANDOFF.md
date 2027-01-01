# HANDOFF — 세션 인계 스냅샷

> 갱신은 기능 단위 커밋·푸시 또는 기기·에이전트 전환 시점에만 한다. 통째로 덮어쓰고 누적하지 않는다. 50~100줄 이내.
> 순서: TASK.json 갱신 → 이 파일 덮어쓰기 → 같은 커밋·푸시. 상태값·명세는 적지 않고 TASK id·feature id·경로로 가리킨다.

- 갱신: 2027-01-02 / 기기: 맥미니 / 에이전트: claude

## 현재 상태

- T-025(BOT-002)로 봇 API가 앨범을 받는다. Apple Music 앨범 주소를 보내면 커버 주소만 `album.coverUrl`에 저장한다
- BOT-002는 Studio 화면까지 확인해 통과 처리했다. 에고 라이트에 Sanity 로그인이 되어 있다
- development 데이터: 장르 34·아티스트 19·앨범 18 발행. 커버 18장 모두 열림. 이미지 에셋 0개
- T-026(PAGE-005)로 커버 중심 메인(/)을 만들었다. 쿼리는 `src/sanity/queries/home.ts`, 계산은 `src/components/home/compute.ts`. development에서 대표 앨범 6장에 featured를 켰다
- T-027(PAGE-004)로 아티스트 상세, T-028(PAGE-006)로 앨범 상세(/albums/[slug]), T-029(PAGE-007)로 앨범 목록(/albums)을 만들었다. 셋 다 배포 확인만 남아 passes가 false다
- 앨범 카드는 `src/components/albums/AlbumCard.tsx` 하나를 메인·아티스트 상세·목록이 함께 쓴다. 본문·출처 표시는 `src/components/content/`를 함께 쓴다
- 미커밋 변경: 없음(`.claude/`만 미추적)

## 핵심 결정 (JW 2027-01-01)

- 커버는 저장하지 않고 마이오디오처럼 Apple 주소에서 불러온다(D-011). Cover Art Archive는 느려서 제외
- Apple 조건 때문에 커버를 쓰는 화면에는 Apple Music 링크를 함께 둔다(D-012). 지금은 글자 링크이며 공식 배지로 바꿀지는 운영 공개 전에 JW가 정한다(D-018)
- 화면에서는 직접 올린 `cover`가 있으면 그것을, 없으면 `coverUrl`을 쓴다. 둘 다 없으면 토큰 색 면
- 마이오디오 메인처럼 커버로 촘촘히 채운 다크 화면. 스크롤 연출 없이 마이크로 인터랙션만
- 앨범 커버·제목은 앨범 상세로 가고, Apple Music은 커버 가까이의 별도 새 탭 링크다
- 앨범 요약이 없으면 첫 아티스트 요약을 '아티스트 소개'로 대신 보여 준다. 뮤직비디오는 임베드하지 않고 링크로 둔다
- 동떨어진 장르는 숨기기 기능 때 숨긴다(D-006·D-007)

## 주의사항

- 커버는 `src/components/home/Cover.tsx`를 쓴다. 브라우저가 Apple에서 직접 받고 크기는 loader가 바꾼다. `next.config.ts`에 mzstatic을 추가하지 않는다(서버가 받아 캐시하게 됨)
- 서버 컴포넌트 children에 cloneElement로 값을 넘기지 않는다. DOM 속성으로 새고 개발 도구에만 오류가 뜬다
- 앨범 18장 모두 요약·본문·트랙리스트·레이블이 비어 있어 상세가 단출하다
- 앨범 데이터의 빈 곳: Bauhaus는 Apple 검색에서 못 찾아 앨범 없음. The Jesus and Mary Chain은 Psychocandy를 못 찾아 Darklands로 등록
- 발매일이 빈 앨범: Whirlpool(Apple 값이 1991-01-01뿐), Spiderland(Apple 판본마다 3/15·3/27로 다름). `compareAlbums`가 날짜 없는 앨범을 맨 뒤에 둔다
- Daydream Nation은 Apple(10/4)과 MusicBrainz(10/18)가 달라 MusicBrainz 값을 썼다
- 헤르메스 `wpc-push` 스킬은 아직 앨범을 보내지 않는다
- `--max-width-site`는 1288px(내용 1240px + 좌우 24px)다. 폭은 `SiteContainer`로 맞춘다
- Tailwind v4의 `scale-*` 전환은 `transition-[scale,filter]`로 쓴다
- 명랑·귀여운·장난스러운 인상과 둥글고 통통한 제호 금지
- `.env.local` 값 출력 금지. `src/lib/bot/env.ts` dataset 가드 약화 금지
- dev 서버는 localhost:3000(JW가 띄움). 글 페이지는 아직 없음(메뉴의 글은 404)
- dev 서버가 고친 파일의 옛 버전을 계속 내보낸 적이 있다(T-027, T-029). 잠시 뒤 새로고침하면 풀리기도 한다. 화면이 코드와 다르면 `build:check` 후 `BUILD_CHECK=true npx next start -p 3187`로 확인하고 끈다
- 외부 주소는 `src/lib/http-href.ts`처럼 해석한 `url.href`를 쓴다. 원문을 쓰면 `https:example.com`이 사이트 안 주소로 열린다
- 커버처럼 absolute 이미지가 꽉 찬 링크는 outline이 가려진다. 초점 표시는 after 테두리로 그리고 캡처로 확인한다
- 화면의 빈 값 확인용 Sanity 문서를 만들지 않는다(stacks/sanity.md). 임시 미리보기 화면에 가짜 값을 넣어 보고 지운다
- rtk가 curl 출력을 자르므로 HTML grep은 `rtk proxy curl`로

## 다음 첫 액션

1. JW가 배포 사이트에서 아티스트와 앨범을 하나씩 수정·발행해 상세·목록에 바로 반영되는지 확인하면 PAGE-004·006·007 passes를 true로 바꾼다
2. 다음 작업을 JW에게 묻는다. 후보: 앨범 요약·본문·트랙리스트 채우기(봇 API·헤르메스 앨범 전송), 글 목록·상세(메뉴의 글이 404), 숨기기 기능(D-006·D-007)
3. 글 상세를 만들면 `ContentBody.tsx`의 INTERNAL_LINK_PATHS에 article을 추가한다
4. 나중: /studio 서체 미리 받기(D-008), Apple Music 공식 배지(D-018·D-024)
