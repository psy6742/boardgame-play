/* 보드게임 플레이 ④ 스플렌더 v2.0 (Splendor) — 독립 게임 모듈
 * window.BG_GAMES.splendor = { title, manual, mount(container,{onHome,openManual}), newGame() }
 * 실물 덱(1단계 40 · 2단계 30 · 3단계 20) · 귀족 10종(르네상스풍 초상/문장 SVG) · 보석 토큰 6종 기준.
 * 아이패드 가로 가용 높이 1180×690(자체 1줄 헤더 포함, 스크롤 0).
 * v2.0: 통일 1줄 헤더 · 따뜻한 카드형 설정 화면 · 구매 가능 강조 · 현재 플레이어 상황판 + 상대 요약 칩 ·
 *       토큰(원형)/카드(사각) 구분 · 예약 카드 확대 · 토큰 10개 초과 시 두 가지 선택 · 귀족 방문 잔류 수정 · 전 상황 되돌리기.
 */
(function () {
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};

  /* ================= 데이터 ================= */
  var GEMS = ['white', 'blue', 'green', 'red', 'black'];
  var GEM_KO = { white: '다이아몬드', blue: '사파이어', green: '에메랄드', red: '루비', black: '오닉스', gold: '황금' };
  var GEM_STYLE = {
    white: { bg: '#f6f8fd', ring: '#93a0b4', soft: '#e9eef7', ink: '#2a3448' },
    blue: { bg: '#2f6fe0', ring: '#1a469c', soft: '#d9e6ff', ink: '#ffffff' },
    green: { bg: '#1f9d63', ring: '#0e6a40', soft: '#cdeedb', ink: '#ffffff' },
    red: { bg: '#d8394a', ring: '#8f1f2c', soft: '#ffd6da', ink: '#ffffff' },
    black: { bg: '#2b303c', ring: '#0f1218', soft: '#cfd4df', ink: '#ffffff' },
    gold: { bg: '#f2c230', ring: '#9a7208', soft: '#ffefba', ink: '#4a3600' }
  };

  function gemSvg(c, size) {
    var st = GEM_STYLE[c] || GEM_STYLE.white, s = size || 16, glyph = '';
    if (c === 'white') glyph = '<polygon points="12,4.5 18.5,9.8 12,19.5 5.5,9.8" fill="#c6d2e3" stroke="#8793a5" stroke-width="1"/>';
    else if (c === 'blue') glyph = '<ellipse cx="12" cy="12" rx="5.2" ry="6.6" fill="#8dbcff" opacity=".9"/>';
    else if (c === 'green') glyph = '<path d="M12 5.2 L18.2 8.8 V15.2 L12 18.8 L5.8 15.2 V8.8 Z" fill="#6fe3ab" opacity=".9"/>';
    else if (c === 'red') glyph = '<rect x="7.2" y="7.2" width="9.6" height="9.6" rx="1.8" transform="rotate(45 12 12)" fill="#ff93a0" opacity=".95"/>';
    else if (c === 'black') glyph = '<rect x="7.4" y="7.4" width="9.2" height="9.2" rx="1.6" fill="#828b9c"/>';
    else glyph = '<path d="M12 5 L14.4 9.7 L19.6 10.4 L15.8 14 L16.8 19.2 L12 16.6 L7.2 19.2 L8.2 14 L4.4 10.4 L9.6 9.7 Z" fill="#fff3c4"/>';
    return '<svg class="sp-svg" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10.4" fill="' + st.bg + '" stroke="' + st.ring + '" stroke-width="1.8"/>' + glyph + '</svg>';
  }

  function gemLogo(size) {
    var s = size || 26;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<path d="M7 3.6h10l4.4 5.2L12 20.6 2.6 8.8Z" fill="#4f8df7" stroke="#1f4bb8" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M2.6 8.8h18.8M7 3.6l2.2 5.2L12 20.6l2.8-11.8L17 3.6" fill="none" stroke="#dce9ff" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  }

  // [bonus, pv, white, blue, green, red, black]  (실물 덱 40/30/20)
  var DEFS = {
    1: [
      ["black", 0, 1, 1, 1, 1, 0], ["black", 0, 1, 2, 1, 1, 0], ["black", 0, 2, 2, 0, 1, 0], ["black", 0, 0, 0, 1, 3, 1], ["black", 0, 0, 0, 2, 1, 0], ["black", 0, 2, 0, 2, 0, 0], ["black", 0, 0, 0, 3, 0, 0], ["black", 1, 0, 4, 0, 0, 0],
      ["blue", 0, 1, 0, 1, 1, 1], ["blue", 0, 1, 0, 1, 2, 1], ["blue", 0, 1, 0, 2, 2, 0], ["blue", 0, 0, 1, 3, 1, 0], ["blue", 0, 1, 0, 0, 0, 2], ["blue", 0, 0, 0, 2, 0, 2], ["blue", 0, 0, 0, 0, 0, 3], ["blue", 1, 0, 0, 0, 4, 0],
      ["white", 0, 0, 1, 1, 1, 1], ["white", 0, 0, 1, 2, 1, 1], ["white", 0, 0, 2, 2, 0, 1], ["white", 0, 3, 1, 0, 0, 1], ["white", 0, 0, 0, 0, 2, 1], ["white", 0, 0, 2, 0, 0, 2], ["white", 0, 0, 3, 0, 0, 0], ["white", 1, 0, 0, 4, 0, 0],
      ["green", 0, 1, 1, 0, 1, 1], ["green", 0, 1, 1, 0, 1, 2], ["green", 0, 0, 1, 0, 2, 2], ["green", 0, 1, 3, 1, 0, 0], ["green", 0, 2, 1, 0, 0, 0], ["green", 0, 0, 2, 0, 2, 0], ["green", 0, 0, 0, 0, 3, 0], ["green", 1, 0, 0, 0, 0, 4],
      ["red", 0, 1, 1, 1, 0, 1], ["red", 0, 2, 1, 1, 0, 1], ["red", 0, 2, 0, 1, 0, 2], ["red", 0, 1, 0, 0, 1, 3], ["red", 0, 0, 2, 1, 0, 0], ["red", 0, 2, 0, 0, 2, 0], ["red", 0, 3, 0, 0, 0, 0], ["red", 1, 4, 0, 0, 0, 0]
    ],
    2: [
      ["black", 1, 3, 2, 2, 0, 0], ["black", 1, 3, 0, 3, 0, 2], ["black", 2, 0, 1, 4, 2, 0], ["black", 2, 0, 0, 5, 3, 0], ["black", 2, 5, 0, 0, 0, 0], ["black", 3, 0, 0, 0, 0, 6],
      ["blue", 1, 0, 2, 2, 3, 0], ["blue", 1, 0, 2, 3, 0, 3], ["blue", 2, 5, 3, 0, 0, 0], ["blue", 2, 2, 0, 0, 1, 4], ["blue", 2, 0, 5, 0, 0, 0], ["blue", 3, 0, 6, 0, 0, 0],
      ["white", 1, 0, 0, 3, 2, 2], ["white", 1, 2, 3, 0, 3, 0], ["white", 2, 0, 0, 1, 4, 2], ["white", 2, 0, 0, 0, 5, 3], ["white", 2, 0, 0, 0, 5, 0], ["white", 3, 6, 0, 0, 0, 0],
      ["green", 1, 3, 0, 2, 3, 0], ["green", 1, 2, 3, 0, 0, 2], ["green", 2, 4, 2, 0, 0, 1], ["green", 2, 0, 5, 3, 0, 0], ["green", 2, 0, 0, 5, 0, 0], ["green", 3, 0, 0, 6, 0, 0],
      ["red", 1, 2, 0, 0, 2, 3], ["red", 1, 0, 3, 0, 2, 3], ["red", 2, 1, 4, 2, 0, 0], ["red", 2, 3, 0, 0, 0, 5], ["red", 2, 0, 0, 0, 0, 5], ["red", 3, 0, 0, 0, 6, 0]
    ],
    3: [
      ["black", 3, 3, 3, 5, 3, 0], ["black", 4, 0, 0, 0, 7, 0], ["black", 4, 0, 0, 3, 6, 3], ["black", 5, 0, 0, 0, 7, 3],
      ["blue", 3, 3, 0, 3, 3, 5], ["blue", 4, 7, 0, 0, 0, 0], ["blue", 4, 6, 3, 0, 0, 3], ["blue", 5, 7, 3, 0, 0, 0],
      ["white", 3, 0, 3, 3, 5, 3], ["white", 4, 0, 0, 0, 0, 7], ["white", 4, 3, 0, 0, 3, 6], ["white", 5, 3, 0, 0, 0, 7],
      ["green", 3, 5, 3, 0, 3, 3], ["green", 4, 0, 7, 0, 0, 0], ["green", 4, 3, 6, 3, 0, 0], ["green", 5, 0, 7, 3, 0, 0],
      ["red", 3, 3, 5, 3, 0, 3], ["red", 4, 0, 0, 7, 0, 0], ["red", 4, 0, 3, 6, 3, 0], ["red", 5, 0, 0, 7, 3, 0]
    ]
  };

  // 귀족 10종 [white, blue, green, red, black] — 모두 3점
  var NOBLE_DEFS = [
    [0, 0, 3, 3, 3], [3, 0, 0, 3, 3], [4, 4, 0, 0, 0], [3, 3, 3, 0, 0], [0, 0, 0, 4, 4],
    [0, 3, 3, 3, 0], [0, 0, 4, 4, 0], [3, 3, 0, 0, 3], [4, 0, 0, 0, 4], [0, 4, 4, 0, 0]
  ];

  var CARDS = {};
  (function buildCards() {
    var id = 0;
    [1, 2, 3].forEach(function (lvl) {
      DEFS[lvl].forEach(function (d) {
        CARDS['c' + id] = {
          id: 'c' + id, lvl: lvl, bonus: d[0], pv: d[1],
          cost: { white: d[2], blue: d[3], green: d[4], red: d[5], black: d[6] }
        };
        id++;
      });
    });
  })();
  var NOBLES = NOBLE_DEFS.map(function (d, i) {
    return { id: 'n' + i, req: { white: d[0], blue: d[1], green: d[2], red: d[3], black: d[4] }, pv: 3 };
  });

  /* ================= 귀족 일러스트 (르네상스풍 초상/문장 SVG) ================= */
  var NOBLE_ROBES = [
    ['#b8384a', '#8a2436'], ['#2f66c8', '#1c4596'], ['#1f8a5a', '#136340'], ['#9a6a1a', '#6f4a0e'], ['#4a3f9a', '#2f2770'],
    ['#c2603a', '#94411f'], ['#2a7f88', '#1b5a61'], ['#7a3d8f', '#552666'], ['#3f6b3a', '#2a4c27'], ['#9a4a6a', '#6e2f49']
  ];

  function nobleSvg(idx, size) {
    var s = size || 48;
    var rb = NOBLE_ROBES[idx % NOBLE_ROBES.length];
    var v = idx % 5;
    var head = '', hat = '', back = '';
    // 얼굴 공통
    var face = '<ellipse cx="32" cy="28.5" rx="9" ry="10" fill="#f7d3ab"/>' +
      '<circle cx="28.4" cy="27.8" r="1.15" fill="#3a2a1a"/><circle cx="35.6" cy="27.8" r="1.15" fill="#3a2a1a"/>' +
      '<path d="M29.4 33 Q32 34.6 34.6 33" stroke="#a55a44" stroke-width="1.1" fill="none" stroke-linecap="round"/>' +
      '<circle cx="27.4" cy="30.4" r="1.5" fill="#f2a998" opacity=".55"/><circle cx="36.6" cy="30.4" r="1.5" fill="#f2a998" opacity=".55"/>';
    if (v === 0) { // 왕 — 왕관 + 수염
      back = '<path d="M22.5 27 C22 17 42 17 41.5 27 C40 21.5 36 20 32 20 C28 20 24 21.5 22.5 27 Z" fill="#6b4a2a"/>' +
        '<path d="M25 31.5 Q32 43 39 31.5 Q36 34.4 32 34.4 Q28 34.4 25 31.5 Z" fill="#6b4a2a"/>';
      hat = '<path d="M21.5 17.5 L23.5 8.5 L27.5 13.5 L32 6 L36.5 13.5 L40.5 8.5 L42.5 17.5 Z" fill="#f5c63c" stroke="#b58718" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<rect x="21.5" y="17" width="21" height="3.2" rx="1.2" fill="#e0a91f" stroke="#b58718" stroke-width=".8"/>' +
        '<circle cx="32" cy="12.4" r="1.8" fill="#d8394a"/><circle cx="26.6" cy="14.8" r="1.2" fill="#2f6fe0"/><circle cx="37.4" cy="14.8" r="1.2" fill="#1f9d63"/>';
    } else if (v === 1) { // 여왕 — 티아라 + 긴 머리 + 목걸이
      back = '<path d="M21 31 C19 18 26 15.5 32 15.5 C38 15.5 45 18 43 31 L45.5 41 C42 38.6 40.5 33 40.5 26 C38 21.8 26 21.8 23.5 26 C23.5 33 22 38.6 18.5 41 Z" fill="#3a2a44"/>' +
        '<path d="M24 43 Q32 48 40 43" stroke="#f5c63c" stroke-width="1.6" fill="none"/><circle cx="32" cy="46.5" r="1.7" fill="#d8394a"/>';
      hat = '<path d="M24.5 19.5 L26.5 13 L29.5 17 L32 11 L34.5 17 L37.5 13 L39.5 19.5 Z" fill="#f5c63c" stroke="#b58718" stroke-width="1"/>';
    } else if (v === 2) { // 주교 — 미트라 + 십자
      back = '<path d="M22.5 27 C22 19 42 19 41.5 27 L41.5 30 H22.5 Z" fill="#b9b2a2"/>';
      hat = '<path d="M24 20 C24 7.5 40 7.5 40 20 Z" fill="#f8f3e6" stroke="#c9b98f" stroke-width="1.2"/>' +
        '<path d="M32 10.5 V18.5 M29 13.5 H35" stroke="#d8a92c" stroke-width="1.6"/>';
    } else if (v === 3) { // 기사 — 투구 + 깃털
      back = '<path d="M22 27 C22 14.5 42 14.5 42 27 L42 31 H22 Z" fill="#98a4b9" stroke="#5d6a80" stroke-width="1.2"/>' +
        '<rect x="22" y="19.5" width="20" height="3.2" fill="#6f7d94"/>' +
        '<path d="M29 15 C31 8 42 6.5 45 14 C41 12.6 37 14.2 35 17.4 Z" fill="#d8394a"/>';
    } else { // 귀부인 — 넓은 모자 + 부채
      back = '<path d="M20.5 25 C20.5 15 43.5 15 43.5 25 Z" fill="#3d2f5c"/>' +
        '<ellipse cx="32" cy="18" rx="14.5" ry="3.4" fill="#5a4786"/>' +
        '<path d="M40 46 L49 38 L51 42 L44 49 Z" fill="#f5c63c" stroke="#b58718" stroke-width=".8"/>';
    }
    var collar = '<path d="M10.5 60 C12.5 47 22 42.5 32 42.5 C42 42.5 51.5 47 53.5 60 Z" fill="' + rb[0] + '"/>' +
      '<path d="M26 42.5 L32 51.5 L38 42.5 Z" fill="' + rb[1] + '"/>' +
      '<rect x="28.6" y="37.5" width="6.8" height="7.5" rx="3" fill="#e8b88a"/>';
    return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="30.4" fill="#fffdf3" stroke="#d8b24c" stroke-width="2.4"/>' +
      '<circle cx="32" cy="32" r="26.2" fill="none" stroke="#efd899" stroke-width="1"/>' +
      '<path d="M32 32 L32 3 A29 29 0 0 1 60 24 Z" fill="#fdf2cf" opacity=".6"/>' +
      '<path d="M32 32 L4 24 A29 29 0 0 0 32 61 Z" fill="#fbf1d6" opacity=".55"/>' +
      collar + back + face + hat +
      '<circle cx="32" cy="32" r="26.2" fill="none" stroke="#c99a2e" stroke-width="1" opacity=".35"/></svg>';
  }

  /* ================= 도우미 ================= */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function makeRng(seed) {
    var a = (seed >>> 0) || 123456789;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function totalTokens(p) {
    var s = 0; for (var k in p.tokens) s += p.tokens[k]; return s;
  }
  function bonusOf(p) {
    var b = { white: 0, blue: 0, green: 0, red: 0, black: 0 };
    p.cards.forEach(function (id) { b[CARDS[id].bonus]++; });
    return b;
  }
  function scoreOf(p) {
    var s = p.nobles.length * 3;
    p.cards.forEach(function (id) { s += CARDS[id].pv; });
    return s;
  }
  function canPay(p, card) {
    var b = bonusOf(p);
    var pay = { white: 0, blue: 0, green: 0, red: 0, black: 0, gold: 0 };
    var short = 0;
    GEMS.forEach(function (c) {
      var need = Math.max(0, card.cost[c] - b[c]);
      var use = Math.min(need, p.tokens[c]);
      pay[c] = use;
      short += need - use;
    });
    pay.short = short;
    pay.ok = short <= p.tokens.gold;
    pay.gold = pay.ok ? short : 0;
    return pay;
  }
  function nobleQual(p, noble) {
    var b = bonusOf(p);
    for (var i = 0; i < GEMS.length; i++) {
      if (b[GEMS[i]] < noble.req[GEMS[i]]) return false;
    }
    return true;
  }
  function nobleById(id) { for (var i = 0; i < NOBLES.length; i++) if (NOBLES[i].id === id) return NOBLES[i]; return null; }
  function costChips(cost, extra) {
    var h = '';
    GEMS.forEach(function (c) {
      if (cost[c] > 0) h += '<span class="sp-cost-chip' + (extra || '') + '"><b>' + cost[c] + '</b>' + gemSvg(c, 15) + '</span>';
    });
    return h;
  }
  function cardBg(c) {
    return c === 'white' ? 'linear-gradient(160deg,#ffffff 0%,#e6ecf6 100%)'
      : c === 'blue' ? 'linear-gradient(160deg,#eaf1ff 0%,#c2d8ff 100%)'
      : c === 'green' ? 'linear-gradient(160deg,#eafaf1 0%,#b9e9d0 100%)'
      : c === 'red' ? 'linear-gradient(160deg,#fff0f1 0%,#ffcdd3 100%)'
      : 'linear-gradient(160deg,#eef0f6 0%,#c1c7d5 100%)';
  }
  function cardTopBg(c) { return c === 'white' ? '#dfe6f2' : GEM_STYLE[c].bg; }

  /* ================= 스타일 ================= */
  var CSS = `
.bg-sp-root{position:absolute;inset:0;display:flex;flex-direction:column;padding:0 10px 6px;overflow:hidden;color:#1c2740;font-family:inherit;background:#eef2f8;}
.bg-sp-root.has-hdr{padding-top:var(--hdr-h,48px);}
.bg-sp-root.is-setup{background:radial-gradient(circle at 10% 4%,#fdf8ea 0,rgba(253,248,234,0) 46%),radial-gradient(circle at 94% 96%,#f0e5cf 0,rgba(240,229,207,0) 44%),#f4eedf;}
.bg-sp-root *{box-sizing:border-box;}
.bg-sp-root button{font-family:inherit;}
/* ── 통일 1줄 헤더 ── */
.sp-top{flex:0 0 42px;display:flex;align-items:center;gap:8px;padding:0 2px;}
.sp-hbtn{height:32px;padding:0 12px;border-radius:10px;background:#fffdf7;border:1.5px solid #d9cdb6;font-weight:800;font-size:13.5px;color:#4a3a28;display:inline-flex;align-items:center;gap:5px;box-shadow:0 1.5px 0 #e2d7c2;white-space:nowrap;}
.sp-hbtn:active{transform:translateY(1px);box-shadow:none;}
.sp-brand{display:flex;align-items:center;gap:7px;font-size:19px;font-weight:900;color:#22304f;letter-spacing:-.4px;white-space:nowrap;}
.sp-brand small{font-size:10.5px;font-weight:800;color:#8b7a5e;background:#fff8e8;border:1px solid #e3d5bd;border-radius:999px;padding:1px 8px;}
.sp-spacer{flex:1 1 auto;}

/* ── 플레이 배치 ── */
.bg-sp-main{flex:1 1 auto;min-height:0;display:flex;gap:8px;}
.bg-sp-board{flex:0 0 604px;min-width:0;display:flex;flex-direction:column;gap:6px;min-height:0;padding-top:2px;}
.bg-sp-nobles{flex:0 0 70px;display:flex;gap:5px;align-items:stretch;}
.bg-sp-nobles .ntitle{flex:0 0 44px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10.5px;font-weight:900;color:#6b5a1e;background:#fff5d6;border:2px solid #e7c96a;border-radius:10px;line-height:1.15;text-align:center;}
.sp-noble{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:4px;padding:3px 4px;background:linear-gradient(180deg,#fffdf4,#fff3d0);border:2px solid #e2c266;border-radius:11px;box-shadow:0 2px 0 #d9b855;position:relative;overflow:hidden;}
.sp-noble .nart{flex:0 0 auto;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 1px 1px rgba(90,60,10,.25));}
.sp-noble .ninfo{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}
.sp-noble .npts{font-size:15px;font-weight:900;color:#8a6408;line-height:1;}
.sp-noble .npts small{font-size:9px;font-weight:800;color:#a8873a;margin-left:1px;}
.sp-noble .nreq{display:flex;flex-wrap:wrap;gap:1px 2px;}
.sp-noble .nreq span{display:inline-flex;align-items:center;gap:0;font-size:11px;font-weight:900;color:#4a3d16;background:rgba(255,255,255,.62);border-radius:5px;padding:0 2px;line-height:1.25;}
.sp-noble.qual{border-color:#f0a000;background:linear-gradient(180deg,#fffbe8,#ffe7a0);box-shadow:0 0 0 2px #ffd257,0 0 14px rgba(255,170,0,.7),0 2px 0 #d9b855;animation:spnob 1.5s ease-in-out infinite;}
@keyframes spnob{0%,100%{box-shadow:0 0 0 2px #ffd257,0 0 8px rgba(255,170,0,.5),0 2px 0 #d9b855;}50%{box-shadow:0 0 0 3px #ffd257,0 0 18px rgba(255,170,0,.9),0 2px 0 #d9b855;}}
.sp-noble .nqual{position:absolute;left:50%;bottom:2px;transform:translateX(-50%);background:#d97400;color:#fff;font-size:8.5px;font-weight:900;border-radius:999px;padding:1px 6px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.3);}
.bg-sp-row{flex:1 1 0;min-height:0;display:flex;gap:6px;align-items:stretch;}
.sp-deck{flex:0 0 66px;border-radius:11px;border:2px solid #23346b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:0 3px 0 #0f1f4e;position:relative;}
.sp-deck.l1{background:linear-gradient(160deg,#2f9d63,#166b40);border-color:#0e5a33;box-shadow:0 3px 0 #0a4426;}
.sp-deck.l2{background:linear-gradient(160deg,#d98a1c,#a55f00);border-color:#8a4e00;box-shadow:0 3px 0 #6b3c00;}
.sp-deck.l3{background:linear-gradient(160deg,#2a63e0,#1b46b0);border-color:#16388f;box-shadow:0 3px 0 #12307e;}
.sp-deck .dl{font-size:16px;font-weight:900;line-height:1;}
.sp-deck .dc{font-size:12px;font-weight:800;opacity:.92;}
.sp-deck .dback{display:flex;gap:2px;margin-top:2px;}
.sp-deck .dback i{display:block;width:8px;height:8px;border-radius:2px;background:#ffe08a;}
.sp-deck .dhint{font-size:8.5px;font-weight:800;opacity:.85;}
.sp-deck:disabled{opacity:.45;}
.sp-card{flex:1 1 0;min-width:0;border-radius:12px;position:relative;overflow:hidden;display:flex;flex-direction:column;text-align:left;border:2px solid #c6cfdf;background:#fff;box-shadow:0 3px 0 rgba(20,30,60,.22);padding:0;}
.sp-card.empty{background:repeating-linear-gradient(135deg,#e9eef7 0 8px,#f6f8fc 8px 16px);border:2px dashed #c3cde0;box-shadow:none;}
.sp-card .ctop{height:40px;display:flex;align-items:center;justify-content:space-between;padding:2px 7px 0;flex:0 0 auto;}
.sp-card .cpts{font-size:29px;font-weight:900;line-height:1;}
.sp-card .cgem-top{display:flex;align-items:center;}
.sp-card .cart{flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:0;}
.sp-card .ccost{position:absolute;left:0;bottom:0;background:rgba(255,255,255,.92);border-top-right-radius:10px;padding:3px 6px 3px 5px;display:flex;flex-direction:column;gap:1px;border-top:1.5px solid rgba(255,255,255,.9);border-right:1.5px solid rgba(255,255,255,.9);}
.sp-cost-chip{display:inline-flex;align-items:center;gap:2px;font-size:14px;font-weight:900;line-height:1.05;}
.sp-card .clvl{position:absolute;right:5px;bottom:4px;font-size:9px;font-weight:900;color:rgba(30,40,70,.55);background:rgba(255,255,255,.6);border-radius:5px;padding:0 4px;}
.sp-card .canbuy{position:absolute;top:3px;left:50%;transform:translateX(-50%);background:#12903f;color:#fff;font-size:10px;font-weight:900;padding:1px 8px;border-radius:999px;box-shadow:0 2px 4px rgba(0,0,0,.28);white-space:nowrap;}
.sp-card.affordable{border:4px solid #0f9d4e;box-shadow:0 0 0 2px #86efac,0 0 18px rgba(24,180,90,.65),0 3px 0 rgba(20,30,60,.2);animation:spglow 1.6s ease-in-out infinite;}
@keyframes spglow{0%,100%{box-shadow:0 0 0 2px #86efac,0 0 10px rgba(24,180,90,.45),0 3px 0 rgba(20,30,60,.2);}50%{box-shadow:0 0 0 3px #86efac,0 0 22px rgba(24,180,90,.85),0 3px 0 rgba(20,30,60,.2);}}
.sp-card.sel{outline:3px solid #ff9d00;outline-offset:-1px;transform:translateY(-2px);}
.sp-card:active{transform:scale(.97);}

/* ── 오른쪽: 공급처 + 상대 요약 + 현재 플레이어 상황판 ── */
.bg-sp-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px;min-height:0;padding-top:2px;}
.bg-sp-bank{flex:0 0 78px;display:flex;gap:4px;padding:4px 5px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;}
.sp-pile{flex:1 1 0;min-width:0;border-radius:10px;border:2px solid #e1e7f2;background:#f7f9fd;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;position:relative;padding-top:2px;}
.sp-pile .pname{font-size:11px;font-weight:800;color:#52627e;line-height:1.1;white-space:nowrap;}
.sp-pile .pcnt{font-size:21px;font-weight:900;line-height:1;}
.sp-pile .pick{position:absolute;top:-5px;right:-2px;background:#ff8a00;color:#fff;font-size:12px;font-weight:900;border-radius:999px;padding:1px 6px;box-shadow:0 2px 4px rgba(0,0,0,.25);}
.sp-pile.on{border-color:#ff9d00;background:#fff4e0;box-shadow:0 0 0 2px #ffcf80 inset;}
.sp-pile:disabled{opacity:.45;}
.sp-opps{flex:0 0 auto;display:flex;gap:5px;}
.sp-opp{flex:1 1 0;min-width:0;background:#f8fafe;border:2px solid #dbe3f0;border-radius:11px;padding:3px 7px 4px;display:flex;flex-direction:column;gap:1px;box-shadow:0 1.5px 0 #d5ddeb;}
.sp-opp .ol1{display:flex;align-items:center;gap:4px;min-width:0;}
.sp-opp .pdot{flex:0 0 9px;height:9px;border-radius:50%;}
.sp-opp .oname{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-opp .oscore{flex:0 0 auto;font-size:12.5px;font-weight:900;color:#fff;background:#5b6b8c;border-radius:999px;padding:0 7px;line-height:1.4;}
.sp-opp .ostat{font-size:10.5px;font-weight:800;color:#55647e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-opp .ostat b{color:#22304f;}
.sp-me{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;background:#fff;border:2.5px solid #2a63e0;border-radius:14px;padding:6px 9px 7px;box-shadow:0 0 0 2px rgba(42,99,224,.14),0 2px 0 #b9c9ee;overflow:hidden;}
.sp-me-hd{flex:0 0 34px;display:flex;align-items:center;gap:6px;min-width:0;}
.sp-me-hd .pdot{flex:0 0 14px;height:14px;border-radius:50%;}
.sp-me-hd .mname{font-size:19px;font-weight:900;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-me-hd .mturn{flex:0 0 auto;font-size:10.5px;font-weight:900;color:#1b46b0;background:#e4edff;border:1px solid #b7cdf8;border-radius:999px;padding:1px 7px;}
.sp-me-hd .mscore{flex:0 0 auto;margin-left:auto;font-size:19px;font-weight:900;color:#fff;background:linear-gradient(180deg,#2a63e0,#1b46b0);border-radius:999px;padding:1px 12px;line-height:1.3;}
.sp-me-hd .mscore.win{background:linear-gradient(180deg,#f2a900,#d18100);}
.sp-me-box{flex:0 0 58px;display:flex;align-items:center;gap:6px;background:#f6f9ff;border:1.5px solid #dbe4f4;border-radius:11px;padding:2px 6px;}
.sp-me-box.bon{background:#fbf8f0;border-color:#e9e0cc;}
.me-lab{flex:0 0 36px;height:36px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;}
.me-lab.tok{background:#dfeaff;color:#1b46b0;border:1.5px solid #a9c2f2;}
.me-lab.card{border-radius:9px;background:#ffeacb;color:#8a5200;border:1.5px solid #e5bf7c;}
.me-chips{flex:1 1 auto;display:flex;gap:3px;align-items:center;min-width:0;}
.me-tot{flex:0 0 auto;font-size:12px;font-weight:900;color:#45536d;white-space:nowrap;}
.tokc{flex:1 1 0;min-width:0;height:50px;max-width:56px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f4f7fc;border:2px solid #c6d2e6;line-height:1;padding:0;}
.tokc b{font-size:15px;font-weight:900;line-height:1;margin-top:-1px;}
.tokc.zero{opacity:.32;}
.tokc.ret{border-color:#ff7a00;background:#fff1dc;box-shadow:0 0 0 2px #ffb35c;animation:retp 1s ease-in-out infinite;cursor:pointer;}
@keyframes retp{0%,100%{box-shadow:0 0 0 2px #ffb35c;}50%{box-shadow:0 0 0 4px #ffd699;}}
.bonc{flex:1 1 0;min-width:0;height:50px;max-width:56px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,#ffffff,#eef2fa);border:2px solid #c6d2e6;border-bottom-width:4px;line-height:1;}
.bonc b{font-size:15px;font-weight:900;line-height:1;margin-top:-1px;}
.bonc.zero{opacity:.34;}
.me-owned{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:3px;}
.me-sec{flex:0 0 auto;display:flex;align-items:baseline;gap:5px;font-size:12px;font-weight:900;color:#3b4a66;}
.me-sec small{font-size:10px;color:#8492aa;font-weight:800;}
.own-grid{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-wrap:wrap;gap:3px;align-content:flex-start;padding:1px;}
.own-t{width:41px;height:38px;border-radius:8px;position:relative;display:flex;align-items:center;justify-content:center;border:1.5px solid rgba(30,40,70,.28);box-shadow:0 1.5px 0 rgba(20,30,60,.16);}
.own-t b{position:absolute;left:3px;top:0;font-size:14px;font-weight:900;line-height:1.15;}
.own-t .ol{position:absolute;right:2px;bottom:0;font-size:8px;font-weight:900;opacity:.75;}
.me-res{flex:0 0 auto;display:flex;flex-direction:column;gap:3px;}
.res-row{display:flex;gap:5px;}
.sp-resc{flex:1 1 0;min-width:0;height:92px;border-radius:10px;border:2px solid #c6cfdf;position:relative;padding:3px 5px;text-align:left;display:flex;flex-direction:column;background:#fff;box-shadow:0 2px 0 rgba(20,30,60,.18);overflow:hidden;}
.sp-resc.empty{border:2px dashed #c9d3e4;background:repeating-linear-gradient(135deg,#f1f4fa 0 6px,#f8fafd 6px 12px);box-shadow:none;align-items:center;justify-content:center;font-size:10.5px;font-weight:800;color:#94a1b8;}
.sp-resc .r-top{display:flex;align-items:center;gap:3px;}
.sp-resc .r-pts{font-size:22px;font-weight:900;line-height:1;}
.sp-resc .r-lvl{margin-left:auto;font-size:9px;font-weight:900;color:#7b8aa4;background:rgba(255,255,255,.7);border-radius:5px;padding:0 4px;}
.sp-resc .r-cost{margin-top:auto;display:flex;flex-wrap:wrap;gap:1px 6px;}
.sp-resc .r-cost .sp-cost-chip{font-size:13px;}
.sp-resc.aff{border:3px solid #0f9d4e;box-shadow:0 0 0 2px #86efac,0 0 12px rgba(24,180,90,.55),0 2px 0 rgba(20,30,60,.18);}
.sp-resc.aff .canbuy{position:absolute;top:2px;left:50%;transform:translateX(-50%);background:#12903f;color:#fff;font-size:9px;font-weight:900;padding:0 6px;border-radius:999px;white-space:nowrap;}
.sp-resc.sel{outline:3px solid #ff9d00;outline-offset:-1px;}

/* ── 하단 바 ── */
.bg-sp-bar{flex:0 0 44px;margin-top:6px;display:flex;align-items:center;gap:6px;padding:0 8px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;min-width:0;}
.bg-sp-bar .who{flex:0 0 auto;font-size:13px;font-weight:900;display:flex;align-items:center;gap:5px;white-space:nowrap;}
.bg-sp-bar .who .wdot{width:11px;height:11px;border-radius:50%;}
.bg-sp-bar .msg{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:800;color:#40506c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.bg-sp-bar .btns{flex:0 0 auto;display:flex;align-items:center;gap:5px;}
.sp-btn{height:32px;padding:0 12px;border-radius:10px;font-weight:900;font-size:13px;background:#eef3fc;color:#1c2a48;border:2px solid #cfd9ec;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}
.sp-btn.primary{background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;border-color:#16388f;}
.sp-btn.gold{background:linear-gradient(180deg,#f2b640,#dd8f00);color:#3d2600;border-color:#b97800;}
.sp-btn.small{height:28px;padding:0 9px;font-size:12px;}
.sp-btn:disabled{opacity:.4;}
.sp-toast{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);background:rgba(20,30,60,.92);color:#fff;font-size:13px;font-weight:800;padding:7px 14px;border-radius:999px;pointer-events:none;z-index:30;}
.sp-overlay{position:absolute;inset:0;background:rgba(12,20,44,.55);z-index:40;display:flex;align-items:center;justify-content:center;padding:14px;}
.sp-modal{background:#fff;border-radius:16px;padding:12px 16px;max-width:660px;width:100%;max-height:100%;overflow:auto;box-shadow:0 18px 44px rgba(0,0,0,.35);}
.sp-modal h3{margin:0 0 6px;font-size:17px;color:#16327a;}
.sp-modal p{margin:4px 0;font-size:13px;color:#40506c;font-weight:700;}
.sp-rank{display:flex;flex-direction:column;gap:5px;margin:8px 0;}
.sp-rank .rk{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;border:2px solid #e1e7f2;background:#f8faff;font-weight:800;font-size:14px;}
.sp-rank .rk.first{border-color:#f2b640;background:#fff7e0;}
.sp-rank .rk .rs{margin-left:auto;font-size:18px;font-weight:900;color:#16327a;}
.sp-noble-pick{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;}
.sp-np-opt{display:flex;align-items:center;gap:7px;background:#fffdf4;border:2px solid #e2c266;border-radius:12px;padding:5px 10px 5px 6px;box-shadow:0 2px 0 #d9b855;}
.sp-np-opt b{color:#8a6408;font-size:13px;white-space:nowrap;}
.sp-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;}

/* ── 설정 화면 (따뜻한 카드형) ── */
.sp-setup{flex:1 1 auto;min-height:0;display:flex;padding:2px 2px 7px;overflow:hidden;}
.sp-setup-wrap{flex:1 1 auto;display:grid;grid-template-columns:minmax(0,704px) minmax(0,1fr);gap:12px;min-height:0;}
.sp-set-left,.sp-set-right{display:flex;flex-direction:column;gap:8px;min-height:0;}
.sp-scard{background:#fffdf7;border:1.5px solid #e3dcc9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.05);padding:9px 13px 10px;}
.sp-scard-h{display:flex;align-items:center;gap:7px;font-weight:800;font-size:14.5px;color:#2b3f58;margin-bottom:6px;white-space:nowrap;}
.sp-scard-h small{font-weight:700;color:#7c8674;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;}
.sp-num{width:20px;height:20px;border-radius:50%;background:#b98a2c;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:800;flex:none;}
.sp-hero{display:flex;align-items:center;gap:10px;padding:8px 13px;}
.sp-hero h2{margin:0;font-size:25px;color:#2b3f58;letter-spacing:-.5px;line-height:1.1;}
.sp-hero .sub{font-size:12.5px;color:#7c8674;font-weight:800;margin-top:2px;}
.sp-hero .desc{margin-left:auto;font-size:12px;color:#6b7666;font-weight:700;text-align:right;line-height:1.4;}
.sp-cnt-row{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;}
.sp-cntbtn{display:flex;flex-direction:column;align-items:center;gap:1px;padding:7px 4px 6px;border-radius:12px;border:1.5px solid #ddd5c1;background:#fffdf7;}
.sp-cntbtn b{font-size:15px;font-weight:800;color:#33493c;}
.sp-cntbtn small{font-size:11px;color:#7b8b80;font-weight:700;}
.sp-cntbtn.on{border-color:#b98a2c;background:#fff3d6;box-shadow:0 0 0 2px rgba(185,138,44,.2);}
.sp-cntbtn.on b{color:#7a5510;}
.sp-names{display:flex;gap:9px;}
.sp-namebox{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;border:1.5px solid #ddd5c1;border-radius:10px;padding:3px 8px;background:#fffefa;}
.sp-namebox .ndot{width:9px;height:9px;border-radius:50%;flex:none;}
.sp-namebox input{flex:1 1 auto;min-width:0;width:100%;border:none;outline:none;background:transparent;font-family:inherit;font-size:14px;font-weight:700;color:#2d4236;padding:4px 0;}
.sp-namebox input::placeholder{color:#a9b3a5;}
.sp-namebox .tag{font-size:10px;color:#8a9484;font-weight:700;white-space:nowrap;}
.sp-snote{font-size:12px;color:#5d6b62;font-weight:700;line-height:1.55;background:#fbf7ea;border:1.5px dashed #e2d4b4;border-radius:12px;padding:7px 11px;}
.sp-snote b{color:#8a5a0a;}
.sp-snote .sep{color:#c9b98f;margin:0 3px;}
.sp-set-actions{display:flex;gap:8px;align-items:center;margin-top:auto;}
.sp-startbtn{flex:1 1 auto;height:50px;border-radius:14px;font-size:18px;font-weight:900;border:2px solid #8a5a0a;background:linear-gradient(180deg,#e0a02a,#c07e10);color:#fff;box-shadow:0 3px 0 #8a5a0a,0 5px 12px rgba(120,80,10,.25);letter-spacing:-.2px;}
.sp-startbtn:active{transform:translateY(1px);box-shadow:0 1px 0 #8a5a0a;}
.sp-resumebtn{height:50px;padding:0 16px;border-radius:14px;font-size:13.5px;font-weight:900;border:2px solid #d3c6aa;background:#fffdf7;color:#5a4b30;box-shadow:0 3px 0 #e2d7c2;}
.sp-nprev-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;}
.sp-nprev{display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 2px 2px;border-radius:10px;background:#fbf8ee;border:1px solid #eee7d6;}
.sp-nprev .nreq{display:flex;flex-wrap:wrap;justify-content:center;gap:1px;font-size:10px;font-weight:900;color:#4a3d16;}
.sp-nprev .nreq span{display:inline-flex;align-items:center;}
.sp-comp{font-size:12px;color:#5d6b62;font-weight:700;line-height:1.6;}
.sp-comp b{color:#2b3f58;}
.sp-comp .row{display:flex;gap:5px;align-items:center;margin-top:3px;flex-wrap:wrap;}
.sp-comp .mini{display:inline-flex;align-items:center;gap:3px;background:#fbf8ee;border:1px solid #eee7d6;border-radius:999px;padding:1px 8px 1px 5px;font-size:11px;font-weight:800;color:#4f5d50;}
.sp-demo{display:flex;align-items:center;gap:10px;}
.sp-demo .sp-card{flex:0 0 92px;height:124px;border-radius:10px;pointer-events:none;box-shadow:0 2px 0 rgba(20,30,60,.16);}
.sp-demo .sp-card .ctop{height:28px;padding:1px 5px 0;}
.sp-demo .sp-card .cpts{font-size:21px;}
.sp-demo .sp-card .cgem-top svg{width:20px;height:20px;}
.sp-demo .sp-card .cart svg{width:36px;height:36px;}
.sp-demo .sp-card .ccost{padding:2px 4px;}
.sp-demo .sp-card .ccost .sp-cost-chip{font-size:11.5px;}
.sp-demo .sp-card .ccost .sp-cost-chip svg{width:12px;height:12px;}
.sp-demo .sp-card .clvl{font-size:8px;padding:0 3px;}
.sp-demo .sp-demo-t{flex:1 1 auto;font-size:12.5px;color:#5d6b62;font-weight:700;line-height:1.6;}
.sp-demo .sp-demo-t b{color:#8a5a0a;}
.sp-demo .sp-demo-t .row{display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;}
.sp-demo .sp-demo-t .row span{font-size:11px;font-weight:800;background:#fbf8ee;border:1px solid #eee7d6;border-radius:8px;padding:1px 7px;color:#4f5d50;}
`;

  function injectCss() {
    if (document.getElementById('bg-splendor-style')) return;
    var st = document.createElement('style');
    st.id = 'bg-splendor-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ================= 상태 ================= */
  var SAVE_KEY = 'bgplay-splendor-v2';
  var S = null;
  var els = null;
  var toastTimer = null;

  function blankState() {
    return {
      screen: 'setup', n: 3, names: ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'],
      seed: 0,
      players: [], bank: null, decks: null, open: null, nobles: [], cur: 0,
      stage: 'action', pending: null, sel: null, msg: null, toastMsg: null,
      endTrigger: null, nobleChoices: null, rank: null, turn: 1, overDismissed: false,
      history: []
    };
  }

  function startGame(n, names, seed) {
    var rnd = makeRng(seed || (Date.now() % 2147483647));
    var decks = { 1: [], 2: [], 3: [] };
    Object.keys(CARDS).forEach(function (id) { decks[CARDS[id].lvl].push(id); });
    [1, 2, 3].forEach(function (l) { shuffle(decks[l], rnd); });
    var open = { 1: [], 2: [], 3: [] };
    [1, 2, 3].forEach(function (l) { for (var i = 0; i < 4; i++) open[l].push(decks[l].shift() || null); });
    var nNobles = n === 2 ? 3 : (n === 3 ? 4 : 5);
    var nobles = shuffle(NOBLES.map(function (x) { return x.id; }), rnd).slice(0, nNobles);
    var per = n === 2 ? 4 : (n === 3 ? 5 : 7);
    var bank = { white: per, blue: per, green: per, red: per, black: per, gold: 5 };
    var players = [];
    for (var i = 0; i < n; i++) {
      players.push({
        name: ((names && names[i]) || '').trim() || ('플레이어 ' + (i + 1)),
        tokens: { white: 0, blue: 0, green: 0, red: 0, black: 0, gold: 0 },
        cards: [], reserved: [], nobles: []
      });
    }
    S = blankState();
    S.screen = 'play';
    S.n = n; S.names = S.names.map(function (x, i) { return (names && names[i]) || x; });
    S.seed = seed || 0;
    S.players = players; S.bank = bank; S.decks = decks; S.open = open; S.nobles = nobles;
    S.cur = 0; S.stage = 'action'; S.turn = 1;
    S.msg = '보석 토큰을 받거나 카드를 예약/구매하세요';
    save();
    render();
  }

  function curPlayer() { return S.players[S.cur]; }

  function snapshot() {
    if (!S || S.screen !== 'play') return;
    var copy = JSON.parse(JSON.stringify(S));
    copy.history = [];
    copy.toastMsg = null;
    copy.pending = null;
    copy.sel = null;
    S.history.push(copy);
    if (S.history.length > 40) S.history.shift();
  }
  function undo() {
    if (!S || !S.history || !S.history.length) { toast('되돌릴 수 있는 동작이 없어요'); return; }
    var prev = S.history.pop();
    var hist = S.history;
    S = prev;
    S.history = hist;
    S.toastMsg = null;
    save(); render();
    toast('되돌렸어요');
  }

  function save() {
    try { if (S && S.screen === 'play') localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }
  }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (s && s.screen === 'play' && s.players && s.players.length) return s;
    } catch (e) { }
    return null;
  }
  function clearSaved() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

  /* ================= 게임 동작 ================= */
  function drawDeck(lvl) { return S.decks[lvl].length ? S.decks[lvl].shift() : null; }

  function pendingValid() {
    var p = S.pending; if (!p) return false;
    var colors = GEMS.filter(function (c) { return (p.picks[c] || 0) > 0; });
    var total = 0; colors.forEach(function (c) { total += p.picks[c]; });
    if (p.mode === 'double') {
      return colors.length === 1 && p.picks[colors[0]] === 2 && S.bank[colors[0]] >= 4;
    }
    if (total !== colors.length) return false;
    var avail = GEMS.filter(function (c) { return S.bank[c] >= 1; }).length;
    return colors.length === Math.min(3, avail) && colors.length >= 1;
  }
  function pendingTotal() {
    var p = S.pending; if (!p) return 0;
    var t = 0; GEMS.forEach(function (c) { t += (p.picks[c] || 0); }); return t;
  }

  function clickPile(color) {
    if (S.stage !== 'action') return;
    if (color === 'gold') { toast('황금 토큰은 카드를 예약할 때만 받을 수 있어요'); return; }
    if (S.bank[color] <= 0) return;
    S.sel = null;
    var p = S.pending || { mode: 'diff', picks: {}, order: [] };
    if (!p.order) p.order = Object.keys(p.picks);
    var cur = p.picks[color] || 0;
    var count = Object.keys(p.picks).length;
    if (p.mode === 'double') {
      p.mode = 'diff'; p.picks = {}; p.order = [color]; p.picks[color] = 1;
    } else if (cur === 0) {
      if (count < 3) { p.picks[color] = 1; p.order.push(color); }
    } else { // cur === 1
      if (count === 1 && S.bank[color] >= 4) { p.mode = 'double'; p.picks = {}; p.order = [color]; p.picks[color] = 2; }
      else { delete p.picks[color]; p.order = p.order.filter(function (x) { return x !== color; }); }
    }
    S.pending = Object.keys(p.picks).length ? p : null;
    render();
  }

  // partial=true → 토큰 10개 한도까지만 받기(여기까지 받기)
  function confirmTake(partial) {
    if (!pendingValid()) return;
    var p = curPlayer(), pk = S.pending;
    var have = totalTokens(p);
    var picks = {};
    if (partial) {
      var cap = 10 - have;
      if (cap <= 0) return;
      var k;
      for (k = 0; k < pk.order.length && cap > 0; k++) {
        var c = pk.order[k];
        var n = Math.min(pk.picks[c] || 0, cap);
        if (n > 0) { picks[c] = n; cap -= n; }
      }
      if (!Object.keys(picks).length) return;
    } else picks = pk.picks;
    snapshot();
    var got = 0;
    GEMS.forEach(function (c) {
      var n = picks[c] || 0;
      if (n) { S.bank[c] -= n; p.tokens[c] += n; got += n; }
    });
    S.pending = null;
    S.msg = '보석 토큰 ' + got + '개를 받았어요' + (partial ? ' (10개 한도까지)' : '') + ' — 다음 차례를 위해 카드를 사거나 토큰을 정리하세요';
    afterAction();
  }

  function selectCard(where, tier, idx, pid) {
    if (S.stage !== 'action') return;
    var id = null;
    if (where === 'open') id = S.open[tier][idx];
    else if (where === 'reserved') id = S.players[pid].reserved[idx];
    if (!id) return;
    if (S.sel && S.sel.where === where && S.sel.tier === tier && S.sel.idx === idx && S.sel.pid === pid) { S.sel = null; render(); return; }
    S.sel = { where: where, tier: tier, idx: idx, pid: pid };
    S.pending = null;
    render();
  }

  function reserveSelected() {
    var sel = S.sel; if (!sel || S.stage !== 'action') return;
    var p = curPlayer();
    if (p.reserved.length >= 3) { toast('예약 카드는 3장까지 보관할 수 있어요'); return; }
    if (sel.where !== 'open') return;
    var id = S.open[sel.tier][sel.idx];
    if (!id) return;
    snapshot();
    S.open[sel.tier][sel.idx] = drawDeck(sel.tier);
    p.reserved.push(id);
    var gotGold = false;
    if (S.bank.gold > 0) { S.bank.gold--; p.tokens.gold++; gotGold = true; }
    S.sel = null;
    S.msg = '카드를 예약하고 황금 토큰' + (gotGold ? ' 1개를 받았어요' : '은 없어요(황금 소진)');
    afterAction();
  }

  function reserveDeck(tier) {
    if (S.stage !== 'action') return;
    var p = curPlayer();
    if (p.reserved.length >= 3) { toast('예약 카드는 3장까지 보관할 수 있어요'); return; }
    var id = drawDeck(tier);
    if (!id) { toast('덱에 카드가 없어요'); return; }
    snapshot();
    p.reserved.push(id);
    var gotGold = false;
    if (S.bank.gold > 0) { S.bank.gold--; p.tokens.gold++; gotGold = true; }
    S.sel = null;
    S.msg = tier + '단계 덱 맨 위 카드를 예약' + (gotGold ? ' + 황금 토큰 1개' : '');
    afterAction();
  }

  function buySelected() {
    var sel = S.sel; if (!sel || S.stage !== 'action') return;
    var p = curPlayer(), id = null;
    if (sel.where === 'open') id = S.open[sel.tier][sel.idx];
    else if (sel.where === 'reserved') { if (sel.pid !== S.cur) { toast('내가 예약한 카드만 구매할 수 있어요'); return; } id = p.reserved[sel.idx]; }
    if (!id) return;
    var card = CARDS[id];
    var pay = canPay(p, card);
    if (!pay.ok) { toast('토큰이 부족해요 (황금 ' + pay.short + '개 부족)'); return; }
    snapshot();
    GEMS.forEach(function (c) { p.tokens[c] -= pay[c]; S.bank[c] += pay[c]; });
    p.tokens.gold -= pay.gold; S.bank.gold += pay.gold;
    if (sel.where === 'open') { S.open[sel.tier][sel.idx] = drawDeck(sel.tier); }
    else p.reserved.splice(sel.idx, 1);
    p.cards.push(id);
    S.sel = null;
    S.msg = '개발 카드 구매 완료 (+' + card.pv + '점)';
    afterAction();
  }

  function afterAction() {
    S.pending = null; S.sel = null;
    var p = curPlayer();
    if (totalTokens(p) > 10) { S.stage = 'discard'; save(); render(); return; }
    afterDiscard();
  }

  function afterDiscard() {
    var p = curPlayer();
    var quals = S.nobles.filter(function (nid) { return nobleQual(p, nobleById(nid)); });
    if (quals.length === 1) {
      grantNoble(quals[0]);
      S.msg = '귀족이 방문했어요! +3점 · 테이블에 귀족 ' + S.nobles.length + '장 남음';
      finishTurnStage();
    } else if (quals.length > 1) {
      S.nobleChoices = quals;
      S.stage = 'noble';
      save(); render();
    } else finishTurnStage();
  }
  // 귀족 1명만 테이블에서 사라지고 나머지는 그대로 테이블에 남는다.
  function grantNoble(id) {
    var p = curPlayer();
    S.nobles = S.nobles.filter(function (x) { return x !== id; });
    p.nobles.push(id);
  }
  function chooseNoble(id) {
    if (S.stage !== 'noble') return;
    snapshot();
    grantNoble(id);
    S.nobleChoices = null;
    S.msg = '귀족이 방문했어요! +3점 · 테이블에 귀족 ' + S.nobles.length + '장 남음';
    finishTurnStage();
  }

  function finishTurnStage() {
    var p = curPlayer();
    if (S.endTrigger === null && scoreOf(p) >= 15) {
      S.endTrigger = S.cur;
      S.msg = p.name + ' 님이 15점 달성! 이번 라운드를 마치면 게임이 끝나요';
    }
    S.stage = 'end';
    S.sel = null; S.pending = null;
    save(); render();
  }

  function discardToken(color) {
    if (S.stage !== 'discard') return;
    var p = curPlayer();
    if (p.tokens[color] <= 0) return;
    p.tokens[color]--; S.bank[color]++;
    if (totalTokens(p) <= 10) { S.msg = '토큰 10개 한도에 맞춰 반납 완료'; afterDiscard(); return; }
    save(); render();
  }

  function endTurn() {
    if (S.stage !== 'end') return;
    var next = (S.cur + 1) % S.n;
    if (S.endTrigger !== null && next === S.endTrigger) {
      computeRank();
      S.stage = 'over';
      save(); render();
      return;
    }
    S.cur = next; S.stage = 'action'; S.pending = null; S.sel = null; S.nobleChoices = null; S.overDismissed = false;
    S.turn++;
    S.msg = '행동 하나를 선택하세요 — 보석 받기 / 카드 예약 / 카드 구매';
    save(); render();
  }

  function computeRank() {
    var arr = S.players.map(function (p, i) {
      return { i: i, name: p.name, score: scoreOf(p), cards: p.cards.length, nobles: p.nobles.length };
    });
    arr.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (a.cards !== b.cards) return a.cards - b.cards; // 개발 카드 수가 적은 쪽 승리
      return a.i - b.i;
    });
    var best = arr[0];
    arr.forEach(function (r) {
      r.win = (r.score === best.score && r.cards === best.cards);
    });
    S.rank = arr;
  }

  /* ================= 렌더 ================= */
  var PLAYER_HUES = ['#2a63e0', '#d8394a', '#1f9d63', '#b26a00'];

  function toast(text) {
    S.toastMsg = text;
    render();
    clearTimeout(toastTimer);
    var mine = text;
    toastTimer = setTimeout(function () { if (S && S.toastMsg === mine) { S.toastMsg = null; render(); } }, 1700);
  }

  function render() {
    var root = els.root;
    if (!S) S = blankState();
    root.classList.toggle('is-setup', S.screen === 'setup');
    root.classList.toggle('has-hdr', !!(window.BG_APP && typeof window.BG_APP.headerHTML === 'function'));
    if (S.screen === 'setup') { root.innerHTML = renderSetup(); return; }
    if (S.stage === 'over' && !S.rank) computeRank();
    root.innerHTML = renderPlay();
  }

  function headerHtml() {
    // 껍데기(app.js)가 있으면 공통 1줄 헤더 헬퍼를 사용(버튼은 app.js 위임으로 동작)
    if (window.BG_APP && typeof window.BG_APP.headerHTML === 'function') return window.BG_APP.headerHTML('splendor');
    return '<header class="sp-top">' +
      '<button class="sp-hbtn" data-act="home">← 홈</button>' +
      '<div class="sp-brand">' + gemLogo(25) + '<b>스플렌더</b><small>Splendor</small></div>' +
      '<span class="sp-spacer"></span>' +
      '<button class="sp-hbtn" data-act="manual">📖 설명서</button>' +
      '<button class="sp-hbtn" data-act="newgame">🔄 새 게임</button>' +
      '</header>';
  }

  function renderSetup() {
    var saved = loadSaved();
    var n = S.n;
    var cntBtns = [2, 3, 4].map(function (k) {
      return '<button class="sp-cntbtn' + (n === k ? ' on' : '') + '" data-act="setN" data-n="' + k + '"><b>' + k + '명</b><small>보석 각 ' +
        (k === 2 ? 4 : k === 3 ? 5 : 7) + '개 · 귀족 ' + (k === 2 ? 3 : k === 3 ? 4 : 5) + '장</small></button>';
    }).join('');
    var nameInputs = '';
    for (var i = 0; i < n; i++) {
      nameInputs += '<label class="sp-namebox"><span class="ndot" style="background:' + PLAYER_HUES[i] + '"></span>' +
        '<input data-name="' + i + '" maxlength="12" value="' + esc(S.names[i] || '') + '" placeholder="플레이어 ' + (i + 1) + '">' +
        '<span class="tag">' + (i === 0 ? '시작 플레이어' : '차례 ' + (i + 1)) + '</span></label>';
    }
    var nprev = NOBLES.map(function (nn, k) {
      return '<div class="sp-nprev">' + nobleSvg(k, 44) +
        '<div class="nreq">' + GEMS.filter(function (c) { return nn.req[c] > 0; }).map(function (c) {
          return '<span>' + nn.req[c] + gemSvg(c, 12) + '</span>';
        }).join('') + '</div></div>';
    }).join('');

    var h = headerHtml() +
      '<div class="sp-setup"><div class="sp-setup-wrap">' +
      '<div class="sp-set-left">' +
        '<div class="sp-scard sp-hero">' + gemLogo(40) +
          '<div><h2>스플렌더</h2><div class="sub">Splendor · 2~4명 · 15점 · 약 30분</div></div>' +
          '<div class="desc">르네상스 보석 상인 — 개발 카드와 귀족으로<br>가장 먼저 15점을 노려요!</div>' +
        '</div>' +
        '<div class="sp-scard">' +
          '<div class="sp-scard-h"><span class="sp-num">1</span> 인원 <small>인원마다 보석 토큰·귀족 수가 달라요</small></div>' +
          '<div class="sp-cnt-row">' + cntBtns + '</div>' +
        '</div>' +
        '<div class="sp-scard">' +
          '<div class="sp-scard-h"><span class="sp-num">2</span> 플레이어 이름 <small>기본 이름 ‘플레이어 1·2·3·4’ · 눌러서 바꿀 수 있어요</small></div>' +
          '<div class="sp-names">' + nameInputs + '</div>' +
        '</div>' +
        '<div class="sp-snote">차례마다 <b>행동 1가지</b>: ① 서로 다른 보석 3개 받기 ② 같은 색 2개 받기(공급처 4개 이상) ③ 카드 예약 + 황금 1개 ④ 카드 구매(보너스 할인).' +
          '<span class="sep">|</span>차례 끝에 토큰은 <b>10개까지</b> · 조건을 채우면 <b>귀족 1명 방문</b>(나머지 귀족은 테이블에 그대로!) · <b>15점</b> 달성 후 라운드를 마치면 종료!</div>' +
        '<div class="sp-scard sp-comp"><b>조작 방법</b> — 카드를 누르면 아래 바에 <b>구매 / 예약+황금 / 취소</b> 버튼이 나타나요. 보석 칸을 누르면 받을 토큰을 고르고, 실수했으면 언제든 <b>↩ 되돌리기</b>를 누르세요.</div>' +
        '<div class="sp-scard"><div class="sp-scard-h"><span class="sp-num">🃏</span> 개발 카드 이렇게 생겼어요 <small>왼쪽 위 점수 · 오른쪽 위 보너스 · 왼쪽 아래 비용</small></div>' +
          '<div class="sp-demo">' + demoCardHtml(1, 1) + demoCardHtml(2, 2) + demoCardHtml(3, 4) +
            '<div class="sp-demo-t">점수가 <b>0점</b>인 1단계 카드도 <b>보너스</b>가 영구 할인이라 꼭 사 모아요. 보너스가 쌓이면 비싼 카드가 싸지고, <b>귀족</b>이 방문해 3점을 줘요!' +
            '<div class="row"><span>1단계 40장 · 0~1점</span><span>2단계 30장 · 1~3점</span><span>3단계 20장 · 3~5점</span></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="sp-set-actions">' +
          '<button class="sp-startbtn" data-act="start">게임 시작 →</button>' +
          (saved ? '<button class="sp-resumebtn" data-act="resume">이어하기 (' + saved.n + '명 · ' + saved.turn + '턴)</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="sp-set-right">' +
        '<div class="sp-scard">' +
          '<div class="sp-scard-h"><span class="sp-num">♛</span> 귀족 타일 10종 <small>모두 3점 · 한 차례에 최대 1명</small></div>' +
          '<div class="sp-nprev-grid">' + nprev + '</div>' +
        '</div>' +
        '<div class="sp-scard sp-comp">' +
          '<b>구성물</b> — 개발 카드 <b>90장</b>(1단계 40 · 2단계 30 · 3단계 20) · 귀족 <b>10장</b> · 보석 토큰 <b>6종</b>(황금 5개)' +
          '<div class="row">' +
            ['white', 'blue', 'green', 'red', 'black'].map(function (c) { return '<span class="mini">' + gemSvg(c, 14) + GEM_KO[c] + '</span>'; }).join('') +
            '<span class="mini">' + gemSvg('gold', 14) + '황금</span>' +
          '</div>' +
        '</div>' +
        '<div class="sp-scard sp-comp">' +
          '<b>귀족 방문 규칙</b> — 차례 끝에 내 <b>보너스</b>가 조건을 모두 채우면 귀족 1명이 방문(3점). 여러 명이면 하나만 고르고, <b>나머지 귀족은 테이블에 남아</b> 다음 차례에 다시 노릴 수 있어요.' +
        '</div>' +
        '<div class="sp-scard sp-comp">' +
          '<b>점수와 승리</b> — 개발 카드 점수 + 귀족 3점×방문 수 = 내 점수. <b>15점 이상</b>이 되면 그 라운드를 모두 마친 뒤 종료! 동점이면 <b>개발 카드 수가 적은 사람</b>이 승리해요.' +
        '</div>' +
      '</div>' +
      '</div></div>';
    return h;
  }

  function demoCardHtml(lvl, pv) {
    var found = null;
    Object.keys(CARDS).forEach(function (id) {
      if (found) return;
      var c = CARDS[id];
      if (c.lvl === lvl && c.pv === pv) found = c;
    });
    if (!found) return '';
    return cardHtml(found, 'demo', 'disabled');
  }

  function cardHtml(card, cls, extraAttr) {
    if (!card) return '<button class="sp-card empty" disabled aria-label="빈 자리"></button>';
    var st = GEM_STYLE[card.bonus];
    var topBg = cardTopBg(card.bonus);
    var aff = (cls || '').indexOf('affordable') >= 0;
    var h = '<button class="sp-card ' + (cls || '') + '" style="background:' + cardBg(card.bonus) + '" ' + (extraAttr || '') + '>' +
      (aff ? '<span class="canbuy">구매 가능</span>' : '') +
      '<div class="ctop" style="background:' + topBg + '">' +
      '<span class="cpts" style="color:' + (card.bonus === 'white' ? '#2a3448' : '#fff') + '">' + (card.pv > 0 ? card.pv : '') + '</span>' +
      '<span class="cgem-top">' + gemSvg(card.bonus, 28) + '</span></div>' +
      '<div class="cart">' + gemSvg(card.bonus, 54) + '</div>' +
      '<div class="ccost">' + costChips(card.cost) + '</div>' +
      '<span class="clvl">' + card.lvl + '단계</span>' +
      '</button>';
    return h;
  }

  function nobleTileHtml(nid, p, artSize) {
    var n = nobleById(nid);
    var q = nobleQual(p, n);
    var idx = parseInt(nid.slice(1), 10);
    return '<div class="sp-noble' + (q ? ' qual' : '') + '" data-noble="' + nid + '">' +
      '<div class="nart">' + nobleSvg(idx, artSize || 46) + '</div>' +
      '<div class="ninfo"><div class="npts">3<small>점</small></div><div class="nreq">' +
      GEMS.filter(function (c) { return n.req[c] > 0; }).map(function (c) {
        return '<span>' + n.req[c] + gemSvg(c, 13) + '</span>';
      }).join('') + '</div></div>' +
      (q ? '<span class="nqual">방문 가능</span>' : '') + '</div>';
  }

  function tileStyle(c) {
    var st = GEM_STYLE[c];
    return 'background:linear-gradient(180deg,' + st.soft + ',' + st.bg + ');color:' + st.ink + ';';
  }

  function renderPlay() {
    var p = curPlayer();
    var h = headerHtml() + '<div class="bg-sp-main">';

    /* ---- 왼쪽: 귀족 + 카드 3줄 ---- */
    h += '<div class="bg-sp-board">';
    h += '<div class="bg-sp-nobles"><div class="ntitle">👑<br>귀족</div>';
    S.nobles.forEach(function (nid) { h += nobleTileHtml(nid, p, 46); });
    h += '</div>';

    [3, 2, 1].forEach(function (lvl) {
      h += '<div class="bg-sp-row" data-tier="' + lvl + '">';
      h += '<button class="sp-deck l' + lvl + '" data-act="reserveDeck" data-tier="' + lvl + '"' + (S.decks[lvl].length ? '' : ' disabled') + ' title="덱 맨 위 카드 예약(황금 1개)">' +
        '<span class="dl">' + lvl + '단계</span><span class="dc">' + S.decks[lvl].length + '장</span>' +
        '<span class="dback">' + new Array(lvl + 1).join('<i></i>') + '</span><span class="dhint">예약</span></button>';
      for (var i = 0; i < 4; i++) {
        var id = S.open[lvl][i];
        var card = id ? CARDS[id] : null;
        var cls = '';
        if (card && S.sel && S.sel.where === 'open' && S.sel.tier === lvl && S.sel.idx === i) cls += ' sel';
        if (card && S.stage === 'action' && canPay(p, card).ok) cls += ' affordable';
        h += cardHtml(card, cls, 'data-act="pickCard" data-where="open" data-tier="' + lvl + '" data-idx="' + i + '"');
      }
      h += '</div>';
    });
    h += '</div>';

    /* ---- 오른쪽: 공급처 + 상대 요약 + 현재 플레이어 상황판 ---- */
    h += '<div class="bg-sp-side"><div class="bg-sp-bank">';
    ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
      var pk = S.pending && S.pending.picks[c] ? S.pending.picks[c] : 0;
      var dis = (S.stage !== 'action') || S.bank[c] <= 0;
      h += '<button class="sp-pile' + (pk ? ' on' : '') + (c === 'gold' ? ' gold' : '') + '" data-act="pile" data-color="' + c + '"' + (dis ? ' disabled' : '') + '>' +
        (pk ? '<span class="pick">' + pk + '</span>' : '') +
        gemSvg(c, 30) + '<span class="pname">' + GEM_KO[c] + '</span><span class="pcnt">' + S.bank[c] + '</span></button>';
    });
    h += '</div>';

    /* 상대방 요약 칩 줄 */
    var opps = [];
    for (var k = 1; k < S.n; k++) { var oi = (S.cur + k) % S.n; opps.push(oi); }
    h += '<div class="sp-opps">';
    opps.forEach(function (pi) {
      var pl = S.players[pi];
      var sc = scoreOf(pl);
      h += '<div class="sp-opp" data-opp="' + pi + '">' +
        '<div class="ol1"><span class="pdot" style="background:' + PLAYER_HUES[pi] + '"></span>' +
        '<span class="oname">' + esc(pl.name) + '</span><span class="oscore" data-oscore="' + pi + '" style="' + (sc >= 15 ? 'background:#d18100;' : '') + '">' + sc + '점</span></div>' +
        '<div class="ostat">토큰 <b>' + totalTokens(pl) + '</b> · 카드 <b>' + pl.cards.length + '</b> · 귀족 <b>' + pl.nobles.length + '</b>' + (pl.reserved.length ? ' · 예약 <b>' + pl.reserved.length + '</b>' : '') + '</div>' +
        '</div>';
    });
    h += '</div>';

    /* 현재 플레이어 상황판 */
    var bn = bonusOf(p), sc = scoreOf(p), tt = totalTokens(p);
    h += '<div class="sp-me" data-me="' + S.cur + '">';
    h += '<div class="sp-me-hd"><span class="pdot" style="background:' + PLAYER_HUES[S.cur] + '"></span>' +
      '<span class="mname">' + esc(p.name) + '</span><span class="mturn">현재 차례</span>' +
      '<span class="mscore' + (sc >= 15 ? ' win' : '') + '" data-score="' + S.cur + '">' + sc + '점</span></div>';

    /* 토큰 (둥근 원형 칩) */
    h += '<div class="sp-me-box"><div class="me-lab tok">토큰</div><div class="me-chips">';
    ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
      var n = p.tokens[c];
      var canRet = S.stage === 'discard' && n > 0;
      var stc = GEM_STYLE[c];
      h += '<span class="tokc' + (n ? '' : ' zero') + (canRet ? ' ret' : '') + '" style="border-color:' + stc.ring + ';background:linear-gradient(180deg,#fff 0%,' + stc.soft + ' 100%)"' + (canRet ? ' data-act="ret" data-color="' + c + '"' : '') + ' data-tok="' + S.cur + '-' + c + '" title="' + GEM_KO[c] + ' ' + n + '개">' + gemSvg(c, 22) + '<b>' + n + '</b></span>';
    });
    h += '</div><div class="me-tot">' + tt + '<span style="opacity:.6">/10</span></div></div>';

    /* 보너스 카드 (각진 둥근 사각 배지) */
    h += '<div class="sp-me-box bon"><div class="me-lab card">카드</div><div class="me-chips">';
    GEMS.forEach(function (c) {
      var n = bn[c];
      h += '<span class="bonc' + (n ? '' : ' zero') + '" data-bonus="' + S.cur + '-' + c + '" title="' + GEM_KO[c] + ' 보너스 ' + n + '">' + gemSvg(c, 22) + '<b>' + n + '</b></span>';
    });
    h += '</div><div class="me-tot">👑 ' + p.nobles.length + '</div></div>';

    /* 내 개발 카드 */
    h += '<div class="me-owned"><div class="me-sec">내 개발 카드 <b>' + p.cards.length + '장</b><small>점수 ' + sc + '점</small></div><div class="own-grid">';
    if (!p.cards.length) h += '<span style="font-size:11px;color:#93a0b7;font-weight:800;padding:6px 4px">아직 구매한 카드가 없어요</span>';
    var sorted = p.cards.slice().sort(function (a, b) {
      var ca = CARDS[a], cb = CARDS[b];
      var d = GEMS.indexOf(ca.bonus) - GEMS.indexOf(cb.bonus);
      if (d) return d;
      return cb.pv - ca.pv || ca.lvl - cb.lvl;
    });
    sorted.forEach(function (id) {
      var cd = CARDS[id], st = GEM_STYLE[cd.bonus];
      var ink = cd.bonus === 'white' ? '#2a3448' : '#fff';
      h += '<span class="own-t" style="' + tileStyle(cd.bonus) + '" data-card="' + id + '" title="' + cd.lvl + '단계 · ' + GEM_KO[cd.bonus] + ' 보너스' + (cd.pv ? ' · ' + cd.pv + '점' : '') + '">' +
        '<b style="color:' + ink + '">' + (cd.pv > 0 ? cd.pv : '') + '</b>' + gemSvg(cd.bonus, 15) +
        '<span class="ol" style="color:' + ink + '">' + cd.lvl + '</span></span>';
    });
    h += '</div></div>';

    /* 예약 카드 (확대) */
    h += '<div class="me-res"><div class="me-sec">예약 카드 <b>' + p.reserved.length + '/3</b><small>눌러서 구매 · 카드는 3장까지</small></div><div class="res-row">';
    for (var ri = 0; ri < 3; ri++) {
      var rid = p.reserved[ri];
      if (!rid) { h += '<div class="sp-resc empty">빈 자리</div>'; continue; }
      var cd = CARDS[rid];
      var isSel = S.sel && S.sel.where === 'reserved' && S.sel.pid === S.cur && S.sel.idx === ri;
      var canBuy = S.stage === 'action' && canPay(p, cd).ok;
      h += '<button class="sp-resc' + (isSel ? ' sel' : '') + (canBuy ? ' aff' : '') + '" style="background:' + cardBg(cd.bonus) + '" data-act="pickCard" data-where="reserved" data-pid="' + S.cur + '" data-idx="' + ri + '">' +
        (canBuy ? '<span class="canbuy">구매 가능</span>' : '') +
        '<div class="r-top"><span class="r-pts" style="color:' + (cd.bonus === 'white' ? '#2a3448' : '#fff') + ';text-shadow:0 1px 1px rgba(0,0,0,.25)">' + (cd.pv > 0 ? cd.pv : '') + '</span>' + gemSvg(cd.bonus, 26) +
        '<span class="r-lvl">' + cd.lvl + '단계</span></div>' +
        '<div class="r-cost">' + costChips(cd.cost) + '</div></button>';
    }
    h += '</div></div></div>';

    h += '</div></div>'; // side / main

    /* ---- 하단 바 ---- */
    h += renderBar(p);

    /* ---- 오버레이 ---- */
    if (S.stage === 'noble' && S.nobleChoices) h += renderNoblePick();
    if (S.stage === 'over' && S.rank && !S.overDismissed) h += renderOver();
    if (S.toastMsg) h += '<div class="sp-toast">' + esc(S.toastMsg) + '</div>';
    return h;
  }

  function renderBar(p) {
    var h = '<div class="bg-sp-bar">';
    h += '<div class="who"><span class="wdot" style="background:' + PLAYER_HUES[S.cur] + '"></span>' + esc(p.name) + ' 차례</div>';
    var msg = '', btns = '';
    var have = totalTokens(p);
    if (S.stage === 'action') {
      if (S.pending) {
        var colors = GEMS.filter(function (c) { return (S.pending.picks[c] || 0) > 0; });
        var tot = pendingTotal();
        var avail = GEMS.filter(function (c) { return S.bank[c] >= 1; }).length;
        var need = Math.min(3, avail);
        var over = have + tot > 10;
        msg = (S.pending.mode === 'double' ? '같은 색 2개: ' : '서로 다른 보석: ') +
          colors.map(function (c) { return GEM_KO[c] + '×' + S.pending.picks[c]; }).join(' ') +
          (S.pending.mode === 'double' ? ' (공급처 4개 이상 확인)' : ' (' + tot + '/' + need + ')') +
          (over ? ' · ⚠ 토큰 10개 초과 예정 (' + have + '+' + tot + '=' + (have + tot) + ')' : '');
        if (over) {
          var cap = 10 - have;
          btns += '<button class="sp-btn primary" data-act="takeUpto"' + (cap > 0 && pendingValid() ? '' : ' disabled') + '>여기까지 받기 (' + Math.min(Math.max(cap, 0), tot) + '개)</button>';
          btns += '<button class="sp-btn gold" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>넘치게 받고 반납</button>';
        } else {
          btns += '<button class="sp-btn primary" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>받기 (' + tot + '개)</button>';
        }
        btns += '<button class="sp-btn" data-act="clearPending">취소</button>';
      } else if (S.sel) {
        var sel = S.sel, id = null;
        if (sel.where === 'open') id = S.open[sel.tier][sel.idx];
        else id = S.players[sel.pid].reserved[sel.idx];
        var card = id ? CARDS[id] : null;
        if (card) {
          var pay = canPay(p, card);
          msg = card.lvl + '단계 · ' + (card.pv > 0 ? card.pv + '점 · ' : '') + GEM_KO[card.bonus] + ' 보너스 · 비용 ' +
            GEMS.filter(function (c) { return card.cost[c] > 0; }).map(function (c) { return GEM_KO[c] + card.cost[c]; }).join(' ') +
            (pay.ok ? ' → 지불: 토큰 ' + GEMS.reduce(function (a, c) { return a + pay[c]; }, 0) + ' + 황금 ' + pay.gold : ' (부족: 황금 ' + pay.short + '개 부족)');
          btns += '<button class="sp-btn primary" data-act="buy"' + (pay.ok ? '' : ' disabled') + '>구매</button>';
          if (sel.where === 'open') btns += '<button class="sp-btn gold" data-act="reserve"' + (p.reserved.length >= 3 ? ' disabled' : '') + '>예약+황금</button>';
          btns += '<button class="sp-btn" data-act="selNone">취소</button>';
        }
      } else {
        msg = S.msg || '행동을 선택하세요 — 보석 받기 / 카드 예약 / 카드 구매';
        btns += '<span style="font-size:11.5px;font-weight:800;color:#7b8aa4">토큰 ' + have + '/10</span>';
      }
    } else if (S.stage === 'discard') {
      var overN = have - 10;
      msg = '토큰이 10개를 넘었어요 — 위 상황판의 토큰을 눌러 ' + overN + '개를 반납하세요 (지금 ' + have + '개)';
    } else if (S.stage === 'noble') {
      msg = '귀족이 방문할 수 있어요 — 받을 귀족 1명을 골라 주세요 (나머지는 테이블에 남아요)';
    } else if (S.stage === 'end') {
      msg = S.msg || '차례를 마쳤어요';
      btns += '<button class="sp-btn primary" data-act="endTurn">턴 종료 ➜</button>';
    } else if (S.stage === 'over') {
      msg = '게임 종료! — 오른쪽 위 🔄 새 게임으로 다시 시작할 수 있어요';
      if (S.overDismissed) btns += '<button class="sp-btn" data-act="showOver">🏆 최종 순위 보기</button>';
    }
    if (S.stage !== 'over') btns += '<button class="sp-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>';
    h += '<div class="msg">' + esc(msg) + '</div><div class="btns">' + btns + '</div>';
    h += '</div>';
    return h;
  }

  function renderNoblePick() {
    var h = '<div class="sp-overlay"><div class="sp-modal"><h3>👑 귀족 방문 — 한 명만 골라요</h3>' +
      '<p>조건을 충족한 귀족이 여러 명이에요. 이번 차례에는 <b>1명만</b> 방문하며, 고르지 않은 귀족은 <b>테이블에 그대로 남아</b> 다음 차례에 다시 노릴 수 있어요.</p><div class="sp-noble-pick">';
    S.nobleChoices.forEach(function (nid) {
      var n = nobleById(nid), idx = parseInt(nid.slice(1), 10);
      h += '<button class="sp-np-opt" data-act="chooseNoble" data-noble="' + nid + '">' + nobleSvg(idx, 52) +
        '<div style="display:flex;flex-direction:column;gap:2px;align-items:flex-start"><div class="nreq" style="display:flex;gap:3px">' +
        GEMS.filter(function (c) { return n.req[c] > 0; }).map(function (c) { return '<span style="display:inline-flex;align-items:center;font-size:12px;font-weight:900">' + n.req[c] + gemSvg(c, 14) + '</span>'; }).join('') +
        '</div><b>3점 · 방문 받기</b></div></button>';
    });
    h += '</div><div class="sp-modal-actions"><button class="sp-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button></div></div></div>';
    return h;
  }

  function renderOver() {
    var h = '<div class="sp-overlay"><div class="sp-modal"><h3>🏆 게임 종료!</h3>' +
      '<p>15점 이상 달성 후 라운드가 모두 끝났어요. 점수가 가장 높은 사람이 승리! (동점이면 개발 카드가 적은 사람 승리)</p><div class="sp-rank">';
    S.rank.forEach(function (r, i) {
      h += '<div class="rk' + (r.win ? ' first' : '') + '"><span style="width:24px;font-size:17px">' + (r.win ? '🏆' : (i + 1) + '위') + '</span>' +
        '<span class="pdot" style="display:inline-block;width:11px;height:11px;border-radius:50%;background:' + PLAYER_HUES[r.i] + '"></span>' +
        '<b>' + esc(r.name) + '</b><span style="font-size:12px;color:#6b7a94">개발 카드 ' + r.cards + '장 · 귀족 ' + r.nobles + '</span>' +
        '<span class="rs">' + r.score + '점</span></div>';
    });
    h += '</div><div class="sp-modal-actions"><button class="sp-btn primary" data-act="closeOver">보드 보기</button></div></div></div>';
    return h;
  }

  /* ================= 이벤트 ================= */
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-act');
    if (act === 'home') { if (els.opts && typeof els.opts.onHome === 'function') els.opts.onHome(); return; }
    if (act === 'manual') { if (els.opts && typeof els.opts.openManual === 'function') els.opts.openManual(); return; }
    if (act === 'newgame') { newGame(); return; }
    if (act === 'setN') { S.n = parseInt(el.getAttribute('data-n'), 10); render(); return; }
    if (act === 'start') { clearSaved(); startGame(S.n, S.names.slice(0, S.n), (Date.now() % 2147483647)); return; }
    if (act === 'resume') { var sv = loadSaved(); if (sv) { S = sv; S.history = S.history || []; render(); } return; }
    if (!S || S.screen !== 'play') return;
    if (act === 'pile') { clickPile(el.getAttribute('data-color')); return; }
    if (act === 'take') { confirmTake(false); return; }
    if (act === 'takeUpto') { confirmTake(true); return; }
    if (act === 'clearPending') { S.pending = null; render(); return; }
    if (act === 'pickCard') {
      selectCard(el.getAttribute('data-where'), parseInt(el.getAttribute('data-tier'), 10), parseInt(el.getAttribute('data-idx'), 10),
        el.getAttribute('data-pid') !== null ? parseInt(el.getAttribute('data-pid'), 10) : undefined);
      return;
    }
    if (act === 'selNone') { S.sel = null; render(); return; }
    if (act === 'reserve') { reserveSelected(); return; }
    if (act === 'reserveDeck') { reserveDeck(parseInt(el.getAttribute('data-tier'), 10)); return; }
    if (act === 'buy') { buySelected(); return; }
    if (act === 'ret') { discardToken(el.getAttribute('data-color')); return; }
    if (act === 'chooseNoble') { chooseNoble(el.getAttribute('data-noble')); return; }
    if (act === 'endTurn') { endTurn(); return; }
    if (act === 'undo') { undo(); return; }
    if (act === 'closeOver') { S.overDismissed = true; render(); return; }
    if (act === 'showOver') { S.overDismissed = false; render(); return; }
  }

  function onInput(e) {
    var t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-name') !== null) {
      var i = parseInt(t.getAttribute('data-name'), 10);
      S.names[i] = t.value;
    }
  }

  /* ================= 규칙 설명서 ================= */
  var MANUAL = '' +
    '<h2>💎 스플렌더 — 규칙 요약</h2>' +
    '<p>르네상스 시대의 보석 상인이 되어 <b>개발 카드</b>를 사들이고, 카드가 주는 <b>보너스(보석)</b>로 더 비싼 카드를 싸게 사고, <b>귀족</b>의 방문을 받아 <b>가장 먼저 15점</b>을 노리는 게임입니다(2~4명, 약 30분).</p>' +
    '<h3>구성물</h3><ul>' +
    '<li>보석 토큰 6종: 다이아몬드(흰색)·사파이어(파랑)·에메랄드(초록)·루비(빨강)·오닉스(검정) 각 7개, 황금(노랑) 5개</li>' +
    '<li>개발 카드 90장: 1단계 40장 · 2단계 30장 · 3단계 20장</li>' +
    '<li>귀족 타일 10장 (모두 3점)</li></ul>' +
    '<h3>세팅 — 인원별 토큰·귀족 수</h3>' +
    '<table><tr><th>인원</th><th>보석 토큰(색별)</th><th>황금</th><th>공개 귀족</th><th>카드 공개</th></tr>' +
    '<tr><td>2명</td><td>4개</td><td>5개</td><td>3장</td><td>1·2·3단계 각 4장</td></tr>' +
    '<tr><td>3명</td><td>5개</td><td>5개</td><td>4장</td><td>1·2·3단계 각 4장</td></tr>' +
    '<tr><td>4명</td><td>7개</td><td>5개</td><td>5장</td><td>1·2·3단계 각 4장</td></tr></table>' +
    '<p>2·3명일 때 뺀 보석 토큰은 상자에 넣어 두고 귀족 타일도 공개한 장 외에는 상자에 넣습니다. 카드는 단계별로 섞어 덱을 만들고, 각 단계 덱에서 4장씩 펼쳐 놓습니다.</p>' +
    '<h3>차례에 할 수 있는 일 — 아래 중 정확히 1가지</h3><ol>' +
    '<li><b>보석 토큰 받기</b>: 서로 다른 색 보석 토큰 3개를 가져옵니다. (공급처에 남은 색이 3색보다 적으면 남은 만큼만 가져옵니다.) 황금 토큰은 이 방법으로 가져올 수 없습니다.</li>' +
    '<li><b>같은 색 2개 받기</b>: 공급처에 그 색 토큰이 <b>4개 이상</b> 있을 때만 같은 색 보석 토큰 2개를 가져옵니다. 황금은 불가.</li>' +
    '<li><b>카드 예약 + 황금 1개</b>: 테이블에 펼쳐진 카드 1장(또는 덱 맨 위의 뒷면 카드 1장)을 손으로 가져와 보관하고, 황금 토큰 1개를 받습니다. 예약 카드는 <b>최대 3장</b>까지이며 본인만 구매할 수 있습니다. 황금 토큰이 없으면 예약만 합니다.</li>' +
    '<li><b>개발 카드 구매</b>: 펼쳐진 카드 또는 내 예약 카드 1장을 구매합니다. 비용은 카드 왼쪽 아래에 적힌 보석 수만큼이며, 내가 가진 <b>보너스</b>만큼 그 색 토큰을 냅니다. 황금 토큰은 어떤 색 대신 쓸 수 있고 여러 개 써도 됩니다.</li></ol>' +
    '<h3>보너스</h3><p>구매한 카드의 오른쪽 위 보석이 <b>영구 보너스</b>가 됩니다. 각 보너스는 그 색 토큰 1개와 같은 가치로, 앞으로 살 카드의 비용을 줄여 줍니다. 보너스는 없어지지 않습니다. 보너스가 비용보다 많아도 차액을 돌려받지는 않습니다.</p>' +
    '<h3>토큰 보유 한도</h3><p>차례가 끝날 때 손에 든 토큰은 <b>황금을 포함해 10개까지</b>만 가질 수 있습니다. 넘으면 초과분을 공급처에 돌려놓습니다. (차례 중간에는 10개를 넘어도 됩니다.) 이 앱에서는 토큰을 받을 때 10개를 넘으면 <b>‘여기까지 받기’</b>(한도까지)와 <b>‘넘치게 받고 반납’</b>(받은 뒤 반납) 중 골라서 할 수 있어요.</p>' +
    '<h3>귀족 방문</h3><p>차례가 끝날 때 내가 보유한 <b>보너스</b>가 귀족 타일의 조건을 모두 충족하면 귀족이 반드시 방문합니다(거절 불가). 한 차례에 귀족은 <b>한 명만</b> 방문하며, 여러 명이 조건을 충족하면 그중 하나를 고릅니다. <b>고르지 않은(또는 방문하지 않은) 나머지 귀족은 테이블에 그대로 남아</b> 다음 차례나 다른 플레이어를 노릴 수 있습니다. 귀족은 <b>3점</b>이고, 귀족이 방문해도 다음 차례가 아니라 <b>그 차례의 끝</b>에 처리합니다.</p>' +
    '<h3>게임 종료·승리</h3><p>누군가 <b>15점 이상</b>이 되면 게임 종료가 예고됩니다. 이미 시작된 라운드를 모든 플레이어가 같은 횟수의 차례를 마칠 때까지 계속한 뒤 게임이 끝납니다. 점수가 가장 높은 사람이 승리하고, <b>동점이면 구매한 개발 카드 수가 적은 사람</b>이 승리합니다.</p>' +
    '<div class="note">이 앱은 실물 덱(1단계 40·2단계 30·3단계 20장, 귀족 10종)을 그대로 반영했습니다. 화면에서 카드를 누르면 구매/예약을 고를 수 있고, 보석 칸을 누르면 받을 토큰을 고릅니다. 모든 상황에서 <b>↩ 되돌리기</b>가 가능해요.</div>';

  /* ================= 마운트 ================= */
  function mount(container, opts) {
    injectCss();
    container.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'bg-sp-root';
    container.appendChild(root);
    els = { root: root, opts: opts || {} };
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    if (!S || S.screen === undefined) S = blankState();
    else if (S.screen === 'play') { /* 이전 화면 유지 */ }
    else if (S.screen !== 'setup') S = blankState();
    render();
    return {
      getState: function () { return S; },
      setState: function (st) { S = st; S.history = S.history || []; render(); },
      controller: { startGame: startGame, render: render }
    };
  }
  function newGame() {
    clearSaved();
    S = blankState();
    if (els && els.root) render();
  }

  window.BG_GAMES.splendor = {
    id: 'splendor',
    title: '스플렌더',
    manual: MANUAL,
    mount: mount,
    newGame: newGame,
    _debug: {
      CARDS: CARDS, NOBLES: NOBLES, nobleSvg: nobleSvg,
      getState: function () { return S; },
      setState: function (st) { S = st; S.history = S.history || []; S.toastMsg = null; if (els && els.root) render(); }
    }
  };
})();
