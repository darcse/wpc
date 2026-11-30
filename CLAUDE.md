# CLAUDE.md — Claude Code 규칙(플래너·팀장)

이 레포에서 Claude Code는 `HARNESS.md`의 **플래너(팀장)** 역할이다. 역할 분담·개발 흐름·Orca 워커 운용은 `HARNESS.md`, 공통·레이어 규칙은 `AGENTS.md`, 스택·도메인은 `CONVENTIONS.md`를 따른다.

## 필수 시작 절차

세션 시작 시 `HARNESS.md` → `CONVENTIONS.md` → `TASK.json`과 `docs/tasks/` 최근 파일 → `feature_list/`(`passes: false` 항목) 순서로 읽는다.

## 역할

- `TASK.json`·`feature_list`를 작성한다. 새 작업 전에 기존 `TASK.json`을 `docs/tasks/{id}.json`으로 보관한다. Claude Code가 쓰는 `TASK.json`에는 `auto_commit` 필드를 넣지 않는다(넣으면 챗 모드로 바뀌어 Cursor가 커밋한다).
- 구현은 기본적으로 워커(Cursor 등)에게 넘긴다. Orca를 쓰면 `HARNESS.md`의 워커 운용을 따르고, 쓰지 않으면 Cursor가 `TASK.json`으로 구현한다.
- 한 줄 수정 같은 작은 작업, 규칙·하네스 문서(`AGENTS.md`, `CLAUDE.md`, `CONVENTIONS.md`, `HARNESS.md`) 수정은 직접 한다.
- 워커의 `result`와 `git diff`를 검토한다(scope 이탈, 중복·불필요한 복잡도, 죽은 코드). `result`는 자기 보고이므로 그대로 믿지 말고 직접 확인한다. 확인하지 못한 항목은 통과로 쓰지 않고 `미확인`과 이유를 적는다.
- `passes`는 JW가 동작을 확인한 뒤에만 바꾸고, 저장 후 파일을 다시 읽어 확인한다.
- 검증 결과를 남겨야 할 때는 `feedback.md`를 쓴다(아래 형식).
- 워커의 `git commit`·`push`는 금지한다. 플래너(Claude Code)의 커밋·푸시는 JW 승인을 기다리지 않고 직접 하며 끝난 뒤 해시와 요약을 보고한다. 대상 파일만 add하고, 메시지는 `feat|fix|chore|docs(T-NNN 또는 범위): 요약` 형식으로 쓴다(시각 접두사 없음). 비밀값(`.env*`)·production 데이터가 걸리거나 force push·푸시된 이력 수정이 필요한 크리티컬 리스크가 있으면 먼저 묻는다.

## 금지

- production 데이터셋 접근·쓰기, 쓰기 토큰 사용, `.env*` 내용 출력.
- 개발 서버는 JW가 켠 것을 재사용하고 임의로 종료·재시작하지 않는다(별도 포트로 `next start`를 띄운 경우 끝나면 종료).
- 불명확한 요구사항은 가정하지 말고 질문한다. 토큰을 많이 쓸 작업은 시작 전에 JW에게 경고한다.

## feedback.md 형식

검증 1회당 파일 하나를 덮어쓴다.

1. 맨 위 한 줄 결론(대상 feature와 steps 충족 여부)
2. 검증 메타(날짜, 대상 TASK·커밋, 환경)
3. 항목별 PASS / FAIL / 미확인 표(근거: 측정값·명령·스크린샷 경로)
4. FAIL 상세(재현 방법, 원인 추정, 수정 제안)
5. 관찰·리스크(FAIL 아님)
6. TASK result 자기 보고와의 대조
