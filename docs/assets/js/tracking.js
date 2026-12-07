/* ==========================================================
   미국유학 A to Z — GA4 이벤트 수집 코드
   ----------------------------------------------------------
   수집하는 맞춤 이벤트 (퍼널 순서대로)
     1) select_category : 카테고리 링크 클릭   (category_id, click_location)
     2) select_post     : 글 카드 클릭         (post_id, post_category, click_location)
     3) post_view       : 글 페이지 열람       (post_id, post_category)
     4) scroll_depth    : 25/50/75/100% 스크롤 (scroll_percent)
     5) post_read       : 글 75% 이상 스크롤 + 30초 이상 체류 (post_id, engaged_seconds)
     6) instagram_click : 인스타그램 링크 클릭 (click_location)

   모든 이벤트에 자동으로 붙는 값
     site_version, page_type, content_group(카테고리 이름),
     lp_source / lp_medium / lp_campaign / lp_content
       = 이번 방문(세션)에 처음 들어올 때 주소에 붙어 있던 UTM 값

   주소 뒤에 붙이는 특수 옵션
     ?debug=1  → GA4 DebugView에서 실시간 확인 (이 탭을 닫으면 해제)
     ?me=1     → 이 브라우저를 '내 방문'으로 표시 (traffic_type=internal). ?me=0 이면 해제
   ========================================================== */
(function () {
  var S = window.SITE || {};
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  var gtag = window.gtag;

  var params = new URLSearchParams(window.location.search);
  function store(type) {
    try { return window[type]; } catch (e) { return null; }
  }
  var ss = store('sessionStorage'), ls = store('localStorage');

  // ── 1. UTM 저장: 세션에 처음 들어온 UTM을 기억해서 이후 모든 이벤트에 붙임 ──
  var UTM_KEY = 'atoz_lp_utm';
  var utm = null;
  if (params.get('utm_source')) {
    utm = {
      lp_source: params.get('utm_source') || '',
      lp_medium: params.get('utm_medium') || '',
      lp_campaign: params.get('utm_campaign') || '',
      lp_content: params.get('utm_content') || ''
    };
    if (ss) ss.setItem(UTM_KEY, JSON.stringify(utm));
  } else if (ss && ss.getItem(UTM_KEY)) {
    try { utm = JSON.parse(ss.getItem(UTM_KEY)); } catch (e) { utm = null; }
  }
  if (!utm) utm = { lp_source: '(none)', lp_medium: '(none)', lp_campaign: '(none)', lp_content: '(none)' };

  // ── 2. 디버그 / 내 방문 표시 ──
  if (params.get('debug') === '1' && ss) ss.setItem('atoz_debug', '1');
  var debug = ss && ss.getItem('atoz_debug') === '1';
  if (params.get('me') === '1' && ls) ls.setItem('atoz_internal', '1');
  if (params.get('me') === '0' && ls) ls.removeItem('atoz_internal');
  var internal = ls && ls.getItem('atoz_internal') === '1';

  // ── 3. 공통 값 설정 + GA4 시작 ──
  var common = {
    site_version: S.siteVersion || 'v1',
    page_type: S.pageType || 'other',
    content_group: S.categoryName || '(none)',
    lp_source: utm.lp_source,
    lp_medium: utm.lp_medium,
    lp_campaign: utm.lp_campaign,
    lp_content: utm.lp_content
  };
  if (internal) common.traffic_type = 'internal';
  gtag('js', new Date());
  gtag('set', common);
  var config = {};
  if (debug) config.debug_mode = true; // false를 넣으면 오히려 디버그가 켜지는 GA4 버그가 있어 true일 때만 넣음
  gtag('config', S.measurementId, config);

  function track(name, extra) {
    var p = {};
    for (var k in common) p[k] = common[k];
    for (var j in extra) p[j] = extra[j];
    if (debug) p.debug_mode = true;
    gtag('event', name, p);
    if (debug && window.console) console.log('[GA4]', name, p);
  }
  window.atozTrack = track;

  // ── 4. 클릭 이벤트: data-track 속성이 붙은 링크를 감지 ──
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-track]') : null;
    if (!el) return;
    var t = el.getAttribute('data-track');
    var loc = el.getAttribute('data-location') || '(unknown)';
    if (t === 'category') {
      track('select_category', { category_id: el.getAttribute('data-category'), click_location: loc });
    } else if (t === 'post') {
      track('select_post', { post_id: el.getAttribute('data-post-id'), post_category: el.getAttribute('data-category'), click_location: loc });
    } else if (t === 'instagram') {
      track('instagram_click', { click_location: loc, post_id: S.postId || '(none)', link_url: el.href });
    }
  }, true);

  // ── 5. 글 페이지: post_view, 스크롤 깊이, 끝까지 읽음 ──
  var startTime = Date.now();
  var marks = [25, 50, 75, 100], sent = {}, readSent = false, reached75 = false;

  function scrollPercent() {
    var doc = document.documentElement;
    var target = document.querySelector('.post-body') || document.querySelector('main');
    var bottom = target ? target.getBoundingClientRect().bottom + window.scrollY : doc.scrollHeight;
    var top = target ? target.getBoundingClientRect().top + window.scrollY : 0;
    var seen = window.scrollY + window.innerHeight - top;
    var total = bottom - top;
    if (total <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round(seen / total * 100)));
  }
  function maybeRead() {
    if (S.pageType !== 'post' || readSent || !reached75) return;
    var secs = Math.round((Date.now() - startTime) / 1000);
    if (secs >= 30) {
      readSent = true;
      track('post_read', { post_id: S.postId, post_category: S.categoryId, engaged_seconds: secs });
    }
  }
  function onScroll() {
    var pct = scrollPercent();
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i];
      if (pct >= m && !sent[m]) {
        sent[m] = true;
        track('scroll_depth', { scroll_percent: m, post_id: S.postId || '(none)' });
        if (m >= 75) reached75 = true;
      }
    }
    maybeRead();
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (S.pageType === 'post') {
      track('post_view', { post_id: S.postId, post_category: S.categoryId });
    }
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      setTimeout(function () { ticking = false; onScroll(); }, 200);
    }, { passive: true });
    setTimeout(onScroll, 1000);          // 글이 짧아 스크롤이 필요 없는 경우
    setInterval(maybeRead, 5000);        // 75%까지 읽고 가만히 있어도 30초 지나면 기록
  });
})();
