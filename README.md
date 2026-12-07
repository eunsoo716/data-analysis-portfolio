# 미국유학 A to Z — 행동 로그 수집 → 분석 포트폴리오

직접 만든 콘텐츠 사이트에 **GA4 이벤트 수집을 설계·구현**하고, BigQuery Export로 SQL 분석, Tableau Public으로 시각화하는 프로젝트입니다.
유입 채널은 직접 운영하는 인스타그램 계정(UTM 태깅)입니다.

- 사이트: https://eunsoo716.github.io/data-analysis-portfolio/
- 스택: GitHub Pages(Jekyll) · GA4(gtag.js) · BigQuery · SQL · Tableau Public
- 사이트 코드: [`docs/`](docs/) · 이벤트 코드: [`docs/assets/js/tracking.js`](docs/assets/js/tracking.js)

## 이벤트 설계 (Tracking Plan)

| 단계 | 이벤트 | 언제 | 주요 파라미터 |
|---|---|---|---|
| 0 | `page_view`, `session_start` | GA4 자동 | page_location, page_referrer |
| 1 | `select_category` | 카테고리 링크 클릭 | category_id, click_location |
| 2 | `select_post` | 글 카드 클릭 | post_id, post_category, click_location |
| 3 | `post_view` | 글 페이지 열람 | post_id, post_category |
| 4 | `scroll_depth` | 본문 25/50/75/100% 도달 | scroll_percent, post_id |
| 5 | `post_read` | 본문 75%+ 스크롤 **그리고** 30초+ 체류 | post_id, engaged_seconds |
| 6 | `instagram_click` | 인스타그램 링크 클릭 | click_location, post_id |

**모든 이벤트 공통 파라미터**
- `site_version` — 개선 전(v1)/후(v2) 비교용
- `page_type` — home / category / post
- `content_group` — 카테고리 이름 (GA4 기본 '콘텐츠 그룹' 측정기준)
- `lp_source`, `lp_medium`, `lp_campaign`, `lp_content` — 세션 첫 진입 시 URL의 UTM 값 (sessionStorage에 보관해 같은 세션의 모든 이벤트에 부착). GA4 자체 트래픽 소스(`collected_traffic_source`, `session_traffic_source_last_click`)와 교차 검증용
- `click_location` 값: nav, home_card, home_list, category_list, category_other, post_breadcrumb, post_related, post_bottom, home, category, footer

**퍼널 정의(초안):** 세션 시작 → 글 진입(`post_view`) → 50% 스크롤 → 끝까지 읽음(`post_read`) → `instagram_click`

## UTM 규칙 (인스타그램 → 사이트)

```
https://eunsoo716.github.io/data-analysis-portfolio/?utm_source=instagram&utm_medium=social&utm_campaign=post01&utm_content=empathy
```
- `utm_campaign`: post01 ~ post07 (게시물 번호), 프로필 링크는 `bio`
- `utm_content`: empathy(공감툰) / abroad(해외생활·유학정보툰) / bio(프로필 링크)
- `utm_medium=social`을 꼭 넣기 (없으면 GA4 매체가 (not set)으로 잡힘)

## 데이터 품질 장치
- `?me=1` 로 한 번 접속하면 그 브라우저는 `traffic_type=internal`로 표시 → 분석 시 제외 (`?me=0` 해제)
- `?debug=1` 로 접속하면 GA4 DebugView에 실시간 표시

---

## 운영 메모 (Eunsoo용)

**글 쓰기:** `docs/_posts/` 안의 `.md` 파일을 GitHub에서 열고 연필(✏️) 아이콘 → 내용 수정 → Commit changes. 1~2분 뒤 사이트에 반영.
- 맨 위 `---` 사이: `title`(제목), `summary`(카드에 보이는 요약). `post_id`, `cat`은 바꾸지 않기(분석 키).
- 본문 문법: `## 소제목`, `**굵게**`, `- 목록`, 빈 줄 = 문단 나눔. 이미지는 `docs/assets/img/`에 올린 뒤 `![설명](/data-analysis-portfolio/assets/img/파일명.jpg)`.
- 파일 이름의 날짜가 **오늘보다 미래면 글이 안 보여요.**

**인스타 계정 생기면:** `docs/_config.yml`의 `instagram_url`, `instagram_handle` 수정.

**개선 1회 할 때:** 바꾸기 직전에 `_config.yml`의 `site_version`을 `"v2"`로 바꾸고 날짜 기록.
