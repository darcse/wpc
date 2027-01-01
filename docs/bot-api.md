# 봇 쓰기 API (`POST /api/bot/documents`)

헤르메스 봇이 아티스트·장르·앨범 문서를 JSON으로 보내면 서버가 검증·변환해 **development 데이터셋에 바로 발행**한다. 같은 `_type`·슬러그의 발행 문서가 있으면 보낸 필드만 갱신한다(BOT-001, T-023 / BOT-002, T-025).

코드: `src/app/api/bot/documents/route.ts`, `src/lib/bot/`

헤르메스 쪽: 신비 프로필의 `wpc-push` 스킬(`~/.hermes/profiles/sinbi/skills/note-taking/wpc-push/`). 볼트 `20_Music_Archive`의 reviewed 장르·아티스트 노트를 `music_archive.py`의 `wpc_export` 매핑으로 변환해 이 API로 보낸다(장르 상위부터 → 미해결 장르 재전송 → 아티스트). 멤버·대표 아티스트/앨범·이미지는 보내지 않는다. 로그 `~/.hermes/logs/wpc-push/`.

## 환경변수 (`.env.local`, 서버 전용)

| 이름 | 내용 |
|------|------|
| `BOT_WRITE_SECRET` | 봇 인증용 임의 문자열. 헤르메스 쪽에도 같은 값을 둔다. 예: `openssl rand -base64 32` |
| `SANITY_API_WRITE_TOKEN` | Sanity API 토큰(Editor 권한). sanity.io/manage → API → Tokens |
| `NEXT_PUBLIC_SANITY_DATASET` | `development`여야 동작한다 |

`NEXT_PUBLIC_`을 붙이지 않는다. 값을 바꾸면 dev 서버가 다시 읽어야 반영된다.

## 가드

| 상황 | 응답 |
|------|------|
| dataset이 `development`가 아님, 시크릿 또는 토큰이 비어 있음 | 503 `{ok:false, message}` (쓰기 없음, 비밀 값 없음) |
| `Authorization: Bearer <BOT_WRITE_SECRET>` 없음·불일치(상수 시간 비교) | 401 |
| 본문 256KB 초과 | 413 |
| JSON 오류·검증 실패 | 400 `{ok:false, errors:[{field, message}]}` (쓰기 없음) |
| 새 앨범인데 아티스트를 안 보냈거나 하나도 못 찾음 | 400 `{ok:false, errors:[{field:'data.artists', message}]}` (쓰기 없음) |
| slug 없이 보냈는데 자동 슬러그가 이름이 다른 기존 발행 문서와 겹침 | 409 `{ok:false, message, existingId, slug}` (쓰기 없음) |
| Sanity 쓰기 실패 | 502 |

Vercel production 배포에도 라우트 파일은 올라가지만 dataset 가드 때문에 쓰기는 일어나지 않는다.

## 요청

```bash
curl -X POST http://localhost:3000/api/bot/documents \
  -H "Authorization: Bearer $BOT_WRITE_SECRET" \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "artist",
    "data": {
      "name": "Slowdive",
      "slug": "slowdive",
      "artistType": "band",
      "summary": "영국 레딩 출신 슈게이즈 밴드",
      "bodyMarkdown": "## 결성\n\n본문 …",
      "genres": ["Shoegaze", "드림 팝"],
      "country": "UK",
      "activeFrom": 1989,
      "links": [{"kind": "bandcamp", "url": "https://slowdive.bandcamp.com"}],
      "sources": [{"title": "출처 제목", "url": "https://example.com"}],
      "image": {"url": "https://example.com/slowdive.jpg", "alt": "Slowdive 공연 사진"}
    }
  }'
```

포트는 JW가 띄운 dev 서버 포트를 쓴다.

## 응답

```json
{
  "ok": true,
  "action": "created",
  "id": "Q0MtMdUhQJbOnGgzAh9pYB",
  "slug": "slowdive",
  "path": "/artists/slowdive",
  "warnings": ["genres: '드림 팝' 장르를 찾지 못해 연결하지 않았습니다."]
}
```

`action`은 `created` 또는 `updated`. 경고가 있어도 문서는 저장된 것이다.

앨범 요청 예:

```bash
curl -X POST http://localhost:3000/api/bot/documents \
  -H "Authorization: Bearer $BOT_WRITE_SECRET" \
  -H 'Content-Type: application/json' \
  -d '{
    "type": "album",
    "data": {
      "title": "Loveless",
      "slug": "loveless-1991",
      "artists": ["My Bloody Valentine"],
      "albumType": "full",
      "releaseDate": "1991-11-04",
      "links": {"appleMusic": "https://music.apple.com/us/album/loveless/1440811546"}
    }
  }'
```

앨범 응답은 `path`가 `/albums/{slug}`이다. Apple 조회에 성공하면 `apple: {artistName, collectionName, releaseDate}`를 넣는다. 이 값으로 문서 필드를 채우지 않는다.

## 필드

공통(artist·genre):

| 필드 | 타입 | 규칙 |
|------|------|------|
| `name` | string | 필수 |
| `nameAlt` | string | |
| `slug` | string | 영문 소문자·숫자·하이픈, 96자 이내. upsert 기준. 없으면 `name`으로 생성하되, 이름에 한글 등 영문 외 문자가 있거나 슬러그가 96자를 넘으면 400(**한글 이름은 slug 필수**) |
| `summary` | string | 160자 이내 |
| `bodyMarkdown` | string | Studio AI 글쓰기와 같은 변환(`markdownToBodyBlocks`): h2/h3·목록·굵게·기울임·인용·링크. h1은 h2로, 표·이미지·코드 블록은 제거 |
| `sources` | `[{title, url?}]` | title 필수, url은 http(s) |
| `image` | `{url, alt?}` | url은 http(s). alt가 없으면 name |

artist 전용:

| 필드 | 타입 | 규칙 |
|------|------|------|
| `artistType` | string | `band` `solo` `duo` `project` `other` |
| `genres` | string[] | 장르 이름 |
| `country`, `city` | string | |
| `activeFrom`, `activeTo` | number | 1900~2100 정수 |
| `links` | `[{kind, url}]` | kind: `bandcamp` `website` `x` `instagram` `youtube` `other`, url은 http(s) |

genre 전용:

| 필드 | 타입 | 규칙 |
|------|------|------|
| `parentGenre` | string | 장르 이름 |
| `relatedGenres` | string[] | 장르 이름 |

`members`·`featuredAlbums`·`featuredArtists`·`featured`와 표에 없는 필드는 400으로 거절한다(Studio에서 입력).

album:

| 필드 | 타입 | 규칙 |
|------|------|------|
| `title` | string | 필수 |
| `titleAlt` | string | |
| `slug` | string | 필수. 영문 소문자·숫자·하이픈, 96자 이내. 자동 슬러그를 만들지 않는다 |
| `artists` | string[] | 아티스트 이름. 새 문서인데 없거나 하나도 못 찾으면 400. 갱신에서 빈 배열은 400 |
| `albumType` | string | `full` `ep` `single` `live` `compilation` `split` `other` |
| `releaseDate` | string | 실제로 있는 날짜, `YYYY-MM-DD` |
| `label` | string | |
| `summary` | string | 160자 이내 |
| `bodyMarkdown` | string | artist·genre와 같은 변환 |
| `genres` | string[] | 장르 이름 |
| `tracks` | string[] | |
| `musicVideoUrl` | string | http(s) |
| `links` | `{appleMusic?, youtubeMusic?, spotify?}` | 보낸 하위 키만 갱신. `appleMusic`은 `music.apple.com` 앨범 주소만. 쿼리·해시를 떼고 저장하며 곡 주소(`?i=`)도 앨범 주소로 정리한다. `youtubeMusic`·`spotify`는 http(s) |
| `sources` | `[{title, url?}]` | artist·genre와 같음 |

앨범에서 `name`·`nameAlt`·`image`·`featured`·`coverUrl`·`cover`와 표에 없는 필드는 400으로 거절한다. `coverUrl`은 `links.appleMusic`을 보냈을 때 서버가 채운다.

## 처리 규칙

- **upsert**: 같은 `_type`·슬러그의 발행 문서가 있으면 그 문서에 보낸 필드만 `set`한다(보내지 않은 필드는 유지). 없으면 새로 발행한다. 배열 필드(sources·links·genres 등)는 보낸 값으로 통째로 바뀐다. 앨범의 `links`는 객체라서 보낸 하위 키만 바꾸고 나머지는 유지한다.
- **자동 슬러그 보호**: slug를 보내지 않았을 때 같은 슬러그의 기존 문서가 있으면, 그 문서의 `name`·`nameAlt` 중 하나가 입력 `name`과 같을 때만(대소문자·앞뒤 공백 무시) 갱신하고 아니면 409. 기존 문서를 갱신하려면 slug를 명시한다.
- `aiGenerated`는 항상 true로 저장된다.
- 같은 슬러그의 `drafts.*` 문서는 건드리지 않고 경고만 돌려준다.
- **장르 이름 해석**: 발행된 장르의 `name` 또는 `nameAlt`와 대소문자·앞뒤 공백 무시로 비교한다. 못 찾으면 만들지 않고 경고. 장르 문서가 자기 자신을 상위·관련 장르로 지정하면 제외하고 경고. 보낸 이름이 모두 해석 실패면 기존 값을 지우지 않는다(빈 배열을 보내면 비운다).
- **이미지**: 서버가 내려받아 Sanity 에셋으로 올린다. http(s)만, 15초 타임아웃, 10MB 상한, `image/*`만. 리다이렉트는 최대 3번까지 직접 따라가며 매번 http(s)·localhost·사설 IP 리터럴을 검사해 거절한다(DNS 해석 결과는 검사하지 않음). 실패하면 이미지 없이 저장하고 경고(갱신이면 기존 이미지 유지). 앨범 경로에서는 이 업로드를 쓰지 않는다.
- **아티스트 이름 해석**: 발행된 아티스트의 `name` 또는 `nameAlt`와 대소문자·앞뒤 공백 무시로 비교한다. 장르 해석과 같은 방식이다. 못 찾으면 만들지 않고 경고. 새 앨범인데 `artists`를 안 보냈거나 하나도 못 찾으면 쓰기 없이 400. 갱신인데 하나도 못 찾으면 기존 값을 유지하고 경고. 갱신에서 빈 배열은 400.
- **앨범 커버**: `links.appleMusic`을 보냈을 때만 iTunes lookup으로 커버를 찾는다. 국가는 주소의 스토어 → KR → US → JP(중복 제외). 1000px이 안 열리면 600px을 시도한다. 저장하는 값은 https이면서 호스트가 `mzstatic.com` 또는 그 하위 도메인인 주소뿐이다. 이미지 파일은 Sanity에 올리지 않는다. 조회에 실패하면 경고한다. 기존 문서의 Apple Music 앨범 id와 다르면 `coverUrl`을 지우고, 같으면 유지한다. Apple 조회는 분당 약 20회 제한이 있으니 여러 건은 간격을 두고 보낸다.

## 운영 전환 시 할 일

1. 초안 모드: 발행 대신 `drafts.<id>`로 쓰도록 `src/lib/bot/upsert.ts`를 바꾸고, JW가 Studio에서 검토 후 발행한다.
2. production 허용: `src/lib/bot/env.ts`의 dataset 가드를 바꾸기 전에 production 전용 토큰·시크릿을 새로 발급하고 Vercel 환경변수에만 둔다. development 토큰을 재사용하지 않는다.
3. 이미지 SSRF: 서버가 외부에 노출되면 DNS 해석 결과까지 사설 주소 차단을 강화한다.
4. 호출 빈도 제한(rate limit)과 요청 로그(비밀 제외)를 추가한다.
