/* 보드게임 플레이 — 오프라인 Service Worker
 * v2.8.6 (2026-12-28)
 *
 * ■ 하는 일
 *   - install  : 앱 셸(index.html·app.js·style.css·manifest.json) · 게임 6종(js) · 아이콘·박스 표지 ·
 *                게임 그림(스플렌더 카드·귀족·뒷면, 포켓몬 스프라이트·트레이너, 티켓 카드 뒷면) ·
 *                규칙서 페이지까지 모두 프리캐시한다.
 *                (전체 165개 URL = './' + 저장소 164개 파일, 약 13.7MB — 2026-12-27 용량 확인.
 *                 설치 때 못 받은 파일은 설치를 막지 않고 건너뛰며, 처음 열 때 런타임 캐시에 저장된다.)
 *   - activate : 이전 버전 캐시(bgp-*)를 지우고 clients.claim() — 새 Service Worker가 바로 모든 탭을 맡는다.
 *   - fetch
 *       · HTML · JS · CSS · JSON (내비게이션 포함) → 네트워크 우선(no-cache 재검증)
 *            온라인이면 새 버전이 즉시 반영되고, 실패(오프라인)하면 캐시로 폴백한다.
 *       · 이미지 · 아이콘 등 정적 파일 → 캐시 우선(즉시 응답) + 온라인이면 백그라운드 재검증(SWR)
 *       · navigator.onLine === false 이면 네트워크 요청을 아예 시도하지 않는다
 *            → 오프라인에서 실패 요청 0 · 콘솔 오류 0. (새 버전 안내 팝업 없이 조용히 넘어간다)
 *       · 외부 URL(PokeAPI 스프라이트 등)과 이 앱 범위(/boardgame-play/) 밖 요청은 건드리지 않고 통과만 시킨다.
 *
 * ■ 버전을 올릴 때
 *   - 아래 VERSION 을 새 버전(예: 'v2.8.6')으로 바꾸면 캐시 이름이 'bgp-v2.8.6' 이 되고,
 *     activate 에서 옛 bgp-* 캐시가 자동으로 정리된다. (같은 도메인 다른 앱의 캐시는 건드리지 않음)
 *   - 저장소에 파일을 더하거나 빼면 아래 PRECACHE 목록을 함께 고친다.
 */
'use strict';

var VERSION = 'v2.8.6';
var CACHE_PREFIX = 'bgp-';
var CACHE_NAME = CACHE_PREFIX + VERSION;            /* bgp-v2.8.6 */

var SW_BASE = new URL('./', self.location.href);    /* https://…/boardgame-play/ */
var SCOPE_PATH = SW_BASE.pathname;                  /* /boardgame-play/ */
var INDEX_URL = new URL('index.html', SW_BASE).href;

/* 설치 때 이 파일들이 하나라도 빠지면 설치 자체를 실패시킨다 (앱이 열리지 않으면 안 되는 핵심 파일) */
var CORE_REQUIRED = [
  'index.html', 'app.js', 'style.css', 'manifest.json',
  'games/cascadia.js', 'games/coffee-rush.js', 'games/carcassonne.js',
  'games/splendor.js', 'games/pokemon-splendor.js', 'games/ttr-europe.js'
];

/* 설치 시 프리캐시할 전체 목록 — 저장소의 모든 파일(v2.8.6 기준 164개) + './' */
var PRECACHE = [
  './',                                             /* https://…/boardgame-play/ → index.html */
  /* ── 앱 셸 ── */
  'app.js',
  'index.html',
  'manifest.json',
  'style.css',
  /* ── 게임 6종 ── */
  'games/carcassonne.js',
  'games/cascadia.js',
  'games/coffee-rush.js',
  'games/pokemon-splendor.js',
  'games/splendor.js',
  'games/ttr-europe.js',
  /* ── 아이콘 · 홈 박스 표지 6장 ── */
  'assets/apple-touch-icon.png',
  'assets/box-carcassonne.jpg',
  'assets/box-cascadia.jpg',
  'assets/box-coffee-rush.jpg',
  'assets/box-pokemon-splendor.jpg',
  'assets/box-splendor.jpg',
  'assets/box-ttr-europe.jpg',
  'assets/icon-192.png',
  'assets/icon-512.png',
  /* ── 스플렌더: 카드 유화 15 · 귀족 10 · 덱 뒷면 3 ── */
  'assets/backs/deck1.webp',
  'assets/backs/deck2.webp',
  'assets/backs/deck3.webp',
  'assets/cards/t1-diamond.webp',
  'assets/cards/t1-emerald.webp',
  'assets/cards/t1-onyx.webp',
  'assets/cards/t1-ruby.webp',
  'assets/cards/t1-sapphire.webp',
  'assets/cards/t2-diamond.webp',
  'assets/cards/t2-emerald.webp',
  'assets/cards/t2-onyx.webp',
  'assets/cards/t2-ruby.webp',
  'assets/cards/t2-sapphire.webp',
  'assets/cards/t3-diamond.webp',
  'assets/cards/t3-emerald.webp',
  'assets/cards/t3-onyx.webp',
  'assets/cards/t3-ruby.webp',
  'assets/cards/t3-sapphire.webp',
  'assets/nobles/n0.webp',
  'assets/nobles/n1.webp',
  'assets/nobles/n2.webp',
  'assets/nobles/n3.webp',
  'assets/nobles/n4.webp',
  'assets/nobles/n5.webp',
  'assets/nobles/n6.webp',
  'assets/nobles/n7.webp',
  'assets/nobles/n8.webp',
  'assets/nobles/n9.webp',
  /* ── 포켓몬 스플렌더: 스프라이트 59 · 트레이너 4 ── */
  'assets/poke/1.png',
  'assets/poke/10.png',
  'assets/poke/11.png',
  'assets/poke/12.png',
  'assets/poke/13.png',
  'assets/poke/131.png',
  'assets/poke/132.png',
  'assets/poke/133.png',
  'assets/poke/14.png',
  'assets/poke/142.png',
  'assets/poke/143.png',
  'assets/poke/144.png',
  'assets/poke/145.png',
  'assets/poke/146.png',
  'assets/poke/147.png',
  'assets/poke/148.png',
  'assets/poke/149.png',
  'assets/poke/15.png',
  'assets/poke/150.png',
  'assets/poke/151.png',
  'assets/poke/16.png',
  'assets/poke/17.png',
  'assets/poke/18.png',
  'assets/poke/2.png',
  'assets/poke/25.png',
  'assets/poke/29.png',
  'assets/poke/3.png',
  'assets/poke/30.png',
  'assets/poke/31.png',
  'assets/poke/4.png',
  'assets/poke/43.png',
  'assets/poke/44.png',
  'assets/poke/45.png',
  'assets/poke/5.png',
  'assets/poke/52.png',
  'assets/poke/54.png',
  'assets/poke/6.png',
  'assets/poke/60.png',
  'assets/poke/61.png',
  'assets/poke/62.png',
  'assets/poke/63.png',
  'assets/poke/64.png',
  'assets/poke/65.png',
  'assets/poke/66.png',
  'assets/poke/67.png',
  'assets/poke/68.png',
  'assets/poke/69.png',
  'assets/poke/7.png',
  'assets/poke/70.png',
  'assets/poke/71.png',
  'assets/poke/74.png',
  'assets/poke/75.png',
  'assets/poke/76.png',
  'assets/poke/8.png',
  'assets/poke/9.png',
  'assets/poke/92.png',
  'assets/poke/93.png',
  'assets/poke/94.png',
  'assets/poke/95.png',
  'assets/trainers/ash.webp',
  'assets/trainers/brock.webp',
  'assets/trainers/misty.webp',
  'assets/trainers/rocket.webp',
  /* ── 티켓 투 라이드: 기차 · 목적지 카드 뒷면 ── */
  'assets/ttr/card-back-ticket.webp',
  'assets/ttr/card-back-train.webp',
  /* ── 규칙서 페이지 52장 (캐스캐디아 16 · 커피 러시 12 · 카르카손 8 · 스플렌더 4 · 포켓몬 스플렌더 4 · 티켓 8) ── */
  'assets/manuals/carcassonne/p01.jpg',
  'assets/manuals/carcassonne/p02.jpg',
  'assets/manuals/carcassonne/p03.jpg',
  'assets/manuals/carcassonne/p04.jpg',
  'assets/manuals/carcassonne/p05.jpg',
  'assets/manuals/carcassonne/p06.jpg',
  'assets/manuals/carcassonne/p07.jpg',
  'assets/manuals/carcassonne/p08.jpg',
  'assets/manuals/cascadia/p01.jpg',
  'assets/manuals/cascadia/p02.jpg',
  'assets/manuals/cascadia/p03.jpg',
  'assets/manuals/cascadia/p04.jpg',
  'assets/manuals/cascadia/p05.jpg',
  'assets/manuals/cascadia/p06.jpg',
  'assets/manuals/cascadia/p07.jpg',
  'assets/manuals/cascadia/p08.jpg',
  'assets/manuals/cascadia/p09.jpg',
  'assets/manuals/cascadia/p10.jpg',
  'assets/manuals/cascadia/p11.jpg',
  'assets/manuals/cascadia/p12.jpg',
  'assets/manuals/cascadia/p13.jpg',
  'assets/manuals/cascadia/p14.jpg',
  'assets/manuals/cascadia/p15.jpg',
  'assets/manuals/cascadia/p16.jpg',
  'assets/manuals/coffee-rush/p01.jpg',
  'assets/manuals/coffee-rush/p02.jpg',
  'assets/manuals/coffee-rush/p03.jpg',
  'assets/manuals/coffee-rush/p04.jpg',
  'assets/manuals/coffee-rush/p05.jpg',
  'assets/manuals/coffee-rush/p06.jpg',
  'assets/manuals/coffee-rush/p07.jpg',
  'assets/manuals/coffee-rush/p08.jpg',
  'assets/manuals/coffee-rush/p09.jpg',
  'assets/manuals/coffee-rush/p10.jpg',
  'assets/manuals/coffee-rush/p11.jpg',
  'assets/manuals/coffee-rush/p12.jpg',
  'assets/manuals/pokemon-splendor/p01.jpg',
  'assets/manuals/pokemon-splendor/p02.jpg',
  'assets/manuals/pokemon-splendor/p03.jpg',
  'assets/manuals/pokemon-splendor/p04.jpg',
  'assets/manuals/splendor/p01.jpg',
  'assets/manuals/splendor/p02.jpg',
  'assets/manuals/splendor/p03.jpg',
  'assets/manuals/splendor/p04.jpg',
  'assets/ttr/manual/p01.jpg',
  'assets/ttr/manual/p02.jpg',
  'assets/ttr/manual/p03.jpg',
  'assets/ttr/manual/p04.jpg',
  'assets/ttr/manual/p05.jpg',
  'assets/ttr/manual/p06.jpg',
  'assets/ttr/manual/p07.jpg',
  'assets/ttr/manual/p08.jpg'
];

/* ──────────────────────────────────────────────────────────
   설치 · 활성화
   ────────────────────────────────────────────────────────── */
self.addEventListener('install', function (event) {
  event.waitUntil(precache().then(function () {
    return self.skipWaiting();          /* 새 버전이 기다리지 않고 바로 활성화 */
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.map(function (key) {
      if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) return caches.delete(key);
    }));
    await self.clients.claim();         /* 열려 있던 탭도 바로 새 Service Worker가 맡는다 */
  })());
});

/* 설치: 전체 프리캐시 — 동시 8개씩 받고, 실패한 파일은 한 번 더 시도한다 */
async function precache() {
  var cache = await caches.open(CACHE_NAME);
  var failed = [];
  var queue = PRECACHE.slice();

  async function worker() {
    while (queue.length) {
      var url = queue.shift();
      try { await cache.add(url); }
      catch (e) { failed.push(url); }
    }
  }
  var workers = [];
  for (var i = 0; i < 8; i++) workers.push(worker());
  await Promise.all(workers);

  if (failed.length) {
    var retry = failed;
    failed = [];
    for (var j = 0; j < retry.length; j++) {
      try { await cache.add(retry[j]); }
      catch (e) { failed.push(retry[j]); }
    }
  }

  var fatal = failed.filter(function (u) { return CORE_REQUIRED.indexOf(u) >= 0; });
  if (fatal.length) throw new Error('[bgp sw] 핵심 파일을 프리캐시하지 못했어요: ' + fatal.join(', '));
  if (failed.length) {
    console.warn('[bgp sw] 일부 파일은 설치 때 저장하지 못했어요(처음 열 때 캐시에 저장): ' + failed.join(', '));
  }
}

/* ──────────────────────────────────────────────────────────
   요청 처리
   ────────────────────────────────────────────────────────── */
function isOnline() { return self.navigator.onLine !== false; }

function isCodeRequest(req, url) {
  if (req.mode === 'navigate') return true;
  var d = req.destination;
  if (d === 'document' || d === 'script' || d === 'style' || d === 'worker' || d === 'manifest') return true;
  return /\.(?:html?|js|css|json)$/i.test(url.pathname);
}

async function matchCached(cache, req) {
  var hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  if (req.mode === 'navigate') {
    hit = await cache.match(INDEX_URL);
    if (hit) return hit;
  }
  return null;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;        /* 외부(PokeAPI 등)는 그대로 통과 */
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;     /* 같은 도메인의 다른 앱 경로도 통과 */

  if (isCodeRequest(req, url)) {
    event.respondWith(networkFirst(req));                 /* HTML · JS · CSS · JSON */
  } else {
    staleWhileRevalidate(event);                          /* 이미지 · 아이콘 등 정적 파일 */
  }
});

/* HTML · JS · CSS · JSON — 네트워크 우선(온라인이면 새 버전 즉시 반영) → 실패하면 캐시 폴백 */
async function networkFirst(req) {
  var cache = await caches.open(CACHE_NAME);
  var isNav = req.mode === 'navigate';

  /* 오프라인: 네트워크를 아예 건드리지 않고 캐시에서 바로 — 실패 요청 · 콘솔 오류 0 */
  if (!isOnline()) {
    var offHit = await matchCached(cache, req);
    if (offHit) return offHit;
  }

  try {
    /* no-cache 재검증 — 온라인이면 GitHub Pages의 HTTP 캐시가 아니라 새 파일을 받는다 */
    var netReq = isNav
      ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })
      : new Request(req, { cache: 'no-cache' });
    var res = await fetch(netReq);

    if (res && res.ok) {
      if (res.status === 200) {
        try {
          if (isNav) await cache.put(INDEX_URL, res.clone());
          else if (!new URL(req.url).search) await cache.put(req, res.clone());
        } catch (e) { /* 캐시 저장 실패는 응답에 영향 없음 */ }
      }
      return res;
    }
    var stale = await matchCached(cache, req);
    return stale || res;
  } catch (e) {
    var hit = await matchCached(cache, req);
    if (hit) return hit;
    if (isNav) {
      return new Response(
        '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>보드게임 플레이 · 오프라인</title>' +
        '<body style="margin:0;font-family:system-ui,sans-serif;background:#F5EFE4;color:#3d2b1f;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center">' +
        '<div><h2 style="margin:0 0 10px">인터넷 연결이 없어요</h2>' +
        '<p style="margin:0">한 번 인터넷에 연결해 앱을 열고 나면, 다음부터는 오프라인에서도 열려요.</p></div></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

/* 이미지 · 아이콘 등 정적 파일 — 캐시 우선(즉시 응답) + 온라인이면 백그라운드 재검증(SWR) */
function staleWhileRevalidate(event) {
  var req = event.request;
  var release;
  var lifetime = new Promise(function (resolve) { release = resolve; });
  event.waitUntil(lifetime);            /* 백그라운드 재검증이 끝날 때까지 Service Worker 수명 유지 */

  event.respondWith((async function () {
    try {
      var cache = await caches.open(CACHE_NAME);
      var hit = await cache.match(req, { ignoreSearch: true });
      if (hit) {
        if (isOnline()) revalidate(cache, req).then(release, release);  /* 응답은 즉시, 갱신은 뒤에서 */
        else release();
        return hit;
      }
      /* 캐시에 없는 파일: 네트워크에서 받아 런타임 캐시에 저장 */
      var res = await fetch(req);
      if (res && res.ok && res.status === 200) {
        try { await cache.put(req, res.clone()); } catch (e) { }
      }
      release();
      return res;
    } catch (e) {
      release();
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
}

async function revalidate(cache, req) {
  try {
    var res = await fetch(new Request(req, { cache: 'no-cache' }));
    if (res && res.ok && res.status === 200) await cache.put(req, res.clone());
  } catch (e) { /* 오프라인 · 실패는 조용히 무시 — 캐시 사본을 그대로 쓴다 */ }
}
