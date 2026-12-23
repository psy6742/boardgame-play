/* 보드게임 플레이 ⑤ 포켓몬 스플렌더 (Splendor Pokémon) — 독립 게임 모듈
 * window.BG_GAMES['pokemon-splendor'] = { title, manual, mount(container,{onHome,openManual}), newGame() }
 * 실물 사진으로 옮긴 카드 90장(1단계 35·2단계 30·3단계 15·희귀 5·전설/환상 5) + 진화 규칙 + 볼 토큰 6종.
 * 아이패드 가로 가용 높이 1180×690(상단 바 44 제외 646px) 스크롤 0.
 */
(function () {
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};

  var SCRIPT_BASE = (function () {
    try {
      var s = document.currentScript && document.currentScript.src;
      if (s) return s.replace(/games\/[^\/]+(\?.*)?$/, '');
    } catch (e) { }
    return '';
  })();
  var POKE_LOCAL = SCRIPT_BASE + 'assets/poke/';
  var POKE_REMOTE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

  /* ================= 데이터 ================= */
  var BALLS = ['monster', 'super', 'hyper', 'heal', 'quick'];
  var ALLB = ['monster', 'super', 'hyper', 'heal', 'quick', 'master'];
  var BALL_KO = { monster: '몬스터볼', super: '슈퍼볼', hyper: '하이퍼볼', heal: '힐볼', quick: '퀵볼', master: '마스터볼' };
  var BALL_SHORT = { monster: '몬', super: '슈', hyper: '하', heal: '힐', quick: '퀵', master: 'M' };
  var BALL_THEME = {
    monster: { top: '#e3404d', dark: '#a81f2c', body1: '#ffe6e8', body2: '#ffc9cd', ink: '#fff' },
    super: { top: '#2b6fd6', dark: '#1a4a9a', body1: '#e7f0ff', body2: '#c2d9ff', ink: '#fff' },
    hyper: { top: '#262a33', dark: '#0e1015', body1: '#eef0f5', body2: '#c9ceda', ink: '#fff' },
    heal: { top: '#f08bb4', dark: '#b04a78', body1: '#fff0f6', body2: '#ffd3e5', ink: '#5a1e3c' },
    quick: { top: '#f4c02c', dark: '#a67a00', body1: '#fff8e0', body2: '#ffe9a6', ink: '#4a3600' },
    master: { top: '#6b3fa0', dark: '#3f1f6b', body1: '#f3ecff', body2: '#dcc9f7', ink: '#fff' }
  };

  function ballSvg(b, size) {
    var s = size || 18;
    var th = BALL_THEME[b] || BALL_THEME.monster;
    var band = '#22252d', extra = '';
    if (b === 'super') { band = '#b32635'; extra = '<path d="M4.5 8.5 L8.5 3.5 M9 9.5 L14 4.2" stroke="#d8394a" stroke-width="1.6" fill="none"/>'; }
    else if (b === 'hyper') { band = '#111318'; extra = '<path d="M8 3.6 V9.6 M16 3.6 V9.6 M8 6.6 H16" stroke="#f2c230" stroke-width="1.8" fill="none"/>'; }
    else if (b === 'quick') { band = '#2b6fd6'; extra = '<path d="M5.4 8.6 L8.6 3.8 L11.8 8.6 M12.2 8.6 L15.4 3.8 L18.6 8.6" stroke="#2b6fd6" stroke-width="1.6" fill="none"/>'; }
    else if (b === 'heal') { band = '#8e6bd0'; extra = '<path d="M12 4.4 V8.8 M9.8 6.6 H14.2" stroke="#fff" stroke-width="1.6" fill="none"/>'; }
    else if (b === 'master') { band = '#3b1f66'; extra = '<text x="12" y="9.2" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff" font-family="Arial, sans-serif">M</text>'; }
    else { band = '#22252d'; }
    return '<svg class="pk-svg" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="10.4" fill="#fbfcff" stroke="#22252d" stroke-width="1.6"/>' +
      '<path d="M1.6 12 A10.4 10.4 0 0 1 22.4 12 Z" fill="' + th.top + '"/>' + extra +
      '<rect x="1.6" y="10.9" width="20.8" height="2.4" fill="' + band + '"/>' +
      '<circle cx="12" cy="12.1" r="3.5" fill="#fff" stroke="' + band + '" stroke-width="1.5"/>' +
      '<circle cx="12" cy="12.1" r="1.6" fill="#f2f4f8" stroke="' + band + '" stroke-width="1"/></svg>';
  }

  function spriteUrl(dex) { return POKE_LOCAL + dex + '.png'; }

  // [lvl, name, dex, pv, bonus, bonusN?, evoTo, evoN, evoType, costString]
  // costString: letters m=monster s=super h=hyper e=heal q=quick M=master followed by count, e.g. "h4" or "m2q1s1"
  function parseCost(str) {
    var c = { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0, master: 0 };
    var re = /([msheqM])(\d+)/g, m;
    while ((m = re.exec(str))) {
      var k = { m: 'monster', s: 'super', h: 'hyper', e: 'heal', q: 'quick', M: 'master' }[m[1]];
      c[k] += parseInt(m[2], 10);
    }
    return c;
  }

  var RAW = {
    1: [
      ['미뇽', 147, 1, 'hyper', '신뇽', 3, 'super', 'h4'],
      ['꼬마돌', 74, 0, 'super', '데구리', 3, 'heal', 'm2q1s1'],
      ['발챙이', 60, 0, 'heal', '슈륙챙이', 2, 'hyper', 'm3'],
      ['발챙이', 60, 0, 'heal', '슈륙챙이', 2, 'hyper', 'e2h2'],
      ['파이리', 4, 1, 'super', '리자드', 3, 'quick', 'h3e2'],
      ['고오스', 92, 0, 'quick', '고우스트', 3, 'hyper', 's1m1e1h1'],
      ['캐터피', 10, 0, 'heal', '단데기', 3, 'super', 'h2s1q1'],
      ['뚜벅초', 43, 0, 'hyper', '냄새꼬', 2, 'quick', 's3'],
      ['뿔충이', 13, 0, 'hyper', '딱충이', 3, 'monster', 's2m1e1'],
      ['케이시', 63, 1, 'heal', '윤겔라', 3, 'monster', 'e4'],
      ['알통몬', 66, 0, 'monster', '근육몬', 3, 'quick', 'q2e1h1'],
      ['뚜벅초', 43, 0, 'hyper', '냄새꼬', 2, 'quick', 'e2m1'],
      ['미뇽', 147, 1, 'hyper', '신뇽', 3, 'super', 'q3m2'],
      ['이상해씨', 1, 1, 'quick', '이상해풀', 3, 'heal', 'q4'],
      ['뚜벅초', 43, 0, 'hyper', '냄새꼬', 2, 'quick', 'q2h2'],
      ['니드런♀', 29, 0, 'quick', '니드리나', 2, 'super', 'm2e1'],
      ['파이리', 4, 1, 'super', '리자드', 3, 'quick', 'h4'],
      ['구구', 16, 0, 'super', '피죤', 2, 'monster', 'e3'],
      ['뿔충이', 13, 0, 'hyper', '딱충이', 3, 'monster', 'm1q1e1s1'],
      ['구구', 16, 0, 'super', '피죤', 2, 'monster', 's2m2'],
      ['발챙이', 60, 0, 'heal', '슈륙챙이', 2, 'hyper', 's2q1'],
      ['고오스', 92, 0, 'quick', '고우스트', 3, 'hyper', 'e2h1m1'],
      ['케이시', 63, 1, 'heal', '윤겔라', 3, 'monster', 's3q2'],
      ['꼬부기', 7, 1, 'monster', '어니부기', 3, 'hyper', 'm4'],
      ['꼬마돌', 74, 0, 'super', '데구리', 3, 'heal', 'h1q1e1m1'],
      ['꼬부기', 7, 1, 'monster', '어니부기', 3, 'hyper', 'e3s2'],
      ['알통몬', 66, 0, 'monster', '근육몬', 3, 'quick', 's1q1e1h1'],
      ['캐터피', 10, 0, 'heal', '단데기', 3, 'super', 's1q1m1h1'],
      ['이상해씨', 1, 1, 'quick', '이상해풀', 3, 'heal', 'e3h2'],
      ['니드런♀', 29, 0, 'quick', '니드리나', 2, 'super', 'h3'],
      ['구구', 16, 0, 'super', '피죤', 2, 'monster', 'q2h1'],
      ['모다피', 69, 0, 'monster', '우츠동', 2, 'heal', 'e2m2'],
      ['니드런♀', 29, 0, 'quick', '니드리나', 2, 'super', 's2q1'],
      ['모다피', 69, 0, 'monster', '우츠동', 2, 'heal', 'h2s1'],
      ['모다피', 69, 0, 'monster', '우츠동', 2, 'heal', 'q3']
    ],
    2: [
      ['윤겔라', 64, 3, 'heal', '후딘', 4, 'hyper', 'm4q4h1'],
      ['데구리', 75, 2, 'super', '딱구리', 3, 'hyper', 'e4q2h1'],
      ['고우스트', 93, 2, 'quick', '팬텀', 3, 'monster', 'h4e2m1'],
      ['니드리나', 30, 1, 'quick', '니드퀸', 4, 'super', 'q3e2m2'],
      ['신뇽', 148, 3, 'hyper', '망나뇽', 4, 'quick', 'h6'],
      ['냄새꼬', 44, 1, 'hyper', '라플레시아', 4, 'quick', 'h3s2m2'],
      ['신뇽', 148, 3, 'hyper', '망나뇽', 4, 'quick', 's4e4q1'],
      ['슈륙챙이', 61, 1, 'heal', '강챙이', 4, 'hyper', 'h3s2m2'],
      ['단데기', 11, 2, 'heal', '버터플', 3, 'quick', 'e5h2'],
      ['피죤', 17, 1, 'super', '피죤투', 4, 'monster', 's3e2h2'],
      ['피죤', 17, 1, 'super', '피죤투', 4, 'monster', 'm3q2e2'],
      ['근육몬', 67, 2, 'monster', '괴력몬', 3, 'super', 'm5e2'],
      ['우츠동', 70, 1, 'monster', '우츠보트', 4, 'heal', 'e3q2h2'],
      ['이상해풀', 2, 3, 'quick', '이상해꽃', 4, 'super', 'm4e4s1'],
      ['윤겔라', 64, 3, 'heal', '후딘', 4, 'hyper', 'e6'],
      ['이상해풀', 2, 3, 'quick', '이상해꽃', 4, 'super', 'q6'],
      ['냄새꼬', 44, 1, 'hyper', '라플레시아', 4, 'quick', 'q3s2m2'],
      ['근육몬', 67, 2, 'monster', '괴력몬', 3, 'super', 'q4h2s1'],
      ['어니부기', 8, 3, 'monster', '거북왕', 4, 'heal', 's4h4e1'],
      ['리자드', 5, 3, 'super', '리자몽', 4, 'monster', 'q4h4m1'],
      ['데구리', 75, 2, 'super', '딱구리', 3, 'hyper', 's5m2'],
      ['고우스트', 93, 2, 'quick', '팬텀', 3, 'monster', 'q5s2'],
      ['슈륙챙이', 61, 1, 'heal', '강챙이', 4, 'hyper', 'e3s2q2'],
      ['리자드', 5, 3, 'super', '리자몽', 4, 'monster', 's6'],
      ['니드리나', 30, 1, 'quick', '니드퀸', 4, 'super', 's3e2h2'],
      ['딱충이', 14, 2, 'hyper', '독침붕', 3, 'heal', 'm4s2e1'],
      ['어니부기', 8, 3, 'monster', '거북왕', 4, 'heal', 'm6'],
      ['우츠동', 70, 1, 'monster', '우츠보트', 4, 'heal', 'm3h2q2'],
      ['단데기', 11, 2, 'heal', '버터플', 3, 'quick', 's4e2q1'],
      ['딱충이', 14, 2, 'hyper', '독침붕', 3, 'heal', 'h5q2']
    ],
    3: [
      ['거북왕', 9, 5, 'monster', null, 0, null, 's7h3'],
      ['독침붕', 15, 4, 'hyper', null, 0, null, 'm6q4'],
      ['강챙이', 62, 3, 'heal', null, 0, null, 'e5q2m2'],
      ['버터플', 12, 4, 'heal', null, 0, null, 's6h4'],
      ['딱구리', 76, 4, 'super', null, 0, null, 'e6m4'],
      ['리자몽', 6, 5, 'super', null, 0, null, 'h7q3'],
      ['피죤투', 18, 3, 'super', null, 0, null, 's5h2q2'],
      ['후딘', 65, 5, 'heal', null, 0, null, 'q7m3'],
      ['망나뇽', 149, 5, 'hyper', null, 0, null, 'e7s3'],
      ['이상해꽃', 3, 5, 'quick', null, 0, null, 'm7e3'],
      ['우츠보트', 71, 3, 'monster', null, 0, null, 'm5h2s2'],
      ['니드퀸', 31, 3, 'quick', null, 0, null, 'q5m2e2'],
      ['팬텀', 94, 4, 'quick', null, 0, null, 'h6s4'],
      ['라플레시아', 45, 3, 'hyper', null, 0, null, 'h5s2e2'],
      ['괴력몬', 68, 4, 'monster', null, 0, null, 'q6e4']
    ],
    rare: [
      ['프테라', 142, 0, 'quick', null, 0, null, 'M1s3e2'],
      ['라프라스', 131, 0, 'monster', null, 0, null, 'M1h3s2'],
      ['이브이', 133, 0, 'hyper', null, 0, null, 'M1q3m2'],
      ['잠만보', 143, 0, 'heal', null, 0, null, 'M1m3h2'],
      ['메타몽', 132, 0, 'super', null, 0, null, 'M1e3q2']
    ],
    legend: [
      ['썬더', 145, 2, 'monster', null, 0, null, 'M1e3s3q3'],
      ['프리져', 144, 2, 'quick', null, 0, null, 'M1m3e3h3'],
      ['뮤츠', 150, 2, 'hyper', null, 0, null, 'M1e3m3s3'],
      ['파이어', 146, 2, 'heal', null, 0, null, 'M1s3q3h3'],
      ['뮤', 151, 2, 'super', null, 0, null, 'M1h3q3m3']
    ]
  };

  var TRAINERS = [
    { name: '지우 & 피카츄', dex: 25 },
    { name: '이슬 & 고라파덕', dex: 54 },
    { name: '웅 & 롱스톤', dex: 95 },
    { name: '로켓단 & 나옹', dex: 52 }
  ];

  var CARDS = {};   // id -> card
  var BY_LVL = { 1: [], 2: [], 3: [], rare: [], legend: [] };
  (function build() {
    var id = 0;
    ['1', '2', '3', 'rare', 'legend'].forEach(function (k) {
      var lvl = (k === 'rare' || k === 'legend') ? k : parseInt(k, 10);
      RAW[k].forEach(function (r) {
        var card = {
          id: 'p' + id, lvl: lvl, name: r[0], dex: r[1], pv: r[2], bonus: r[3],
          bonusN: (lvl === 'rare' || lvl === 'legend') ? 2 : 1,
          evo: r[4] ? { to: r[4], n: r[5], type: r[6] } : null,
          cost: parseCost(r[7])
        };
        CARDS[card.id] = card;
        BY_LVL[k].push(card.id);
        id++;
      });
    });
  })();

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
  function totalTokens(p) { var s = 0; for (var k in p.tokens) s += p.tokens[k]; return s; }
  function bonusOf(p) {
    var b = { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0 };
    p.cards.forEach(function (id) { var c = CARDS[id]; b[c.bonus] += c.bonusN; });
    return b;
  }
  function scoreOf(p) {
    var s = 0; p.cards.forEach(function (id) { s += CARDS[id].pv; }); return s;
  }
  function canPay(p, card) {
    var b = bonusOf(p);
    var reqM = card.cost.master || 0;
    var pay = { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0, master: 0 };
    var short = 0;
    BALLS.forEach(function (c) {
      var need = Math.max(0, card.cost[c] - b[c]);
      var use = Math.min(need, p.tokens[c]);
      pay[c] = use; short += need - use;
    });
    var masterAvail = p.tokens.master - reqM;
    pay.masterShort = short;
    if (p.tokens.master < reqM) { pay.ok = false; pay.short = short; pay.needMaster = reqM - p.tokens.master; return pay; }
    pay.ok = masterAvail >= short;
    pay.master = pay.ok ? reqM + short : reqM;
    pay.short = short;
    return pay;
  }
  function costChips(cost) {
    var h = '';
    if (cost.master > 0) h += '<span class="pk-cost-chip pk-cost-m"><b>' + cost.master + '</b>' + ballSvg('master', 12) + '</span>';
    BALLS.forEach(function (c) {
      if (cost[c] > 0) h += '<span class="pk-cost-chip"><b>' + cost[c] + '</b>' + ballSvg(c, 12) + '</span>';
    });
    return h;
  }
  function miniCost(cost) {
    var h = '';
    ALLB.forEach(function (c) {
      if (cost[c] > 0) {
        var th = BALL_THEME[c === 'master' ? 'master' : c];
        h += '<span class="pk-mc" style="background:' + th.body2 + ';color:#2a3448">' + BALL_SHORT[c] + cost[c] + '</span>';
      }
    });
    return h;
  }
  function spriteImg(dex, cls, name) {
    var alt = esc(name || '');
    return '<span class="pk-spr-wrap"><span class="pk-spr-fb">' + esc((name || '?').slice(0, 1)) + '</span>' +
      '<img class="' + cls + '" alt="' + alt + '" draggable="false" loading="lazy" src="' + spriteUrl(dex) + '" ' +
      'onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + POKE_REMOTE + dex + '.png\';}else{this.style.display=\'none\';}"></span>';
  }

  /* ================= 스타일 ================= */
  var CSS = '' +
    '.bg-pk-root{position:absolute;inset:0;display:flex;flex-direction:column;padding:6px 8px 6px;gap:4px;overflow:hidden;color:#1c2740;font-family:inherit;}' +
    '.bg-pk-root *{box-sizing:border-box;}' +
    '.bg-pk-main{flex:1 1 auto;min-height:0;display:flex;gap:8px;}' +
    '.bg-pk-board{flex:0 0 600px;min-width:0;display:flex;flex-direction:column;gap:3px;min-height:0;}' +
    '.pk-special-head{flex:0 0 17px;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:900;color:#6b5a9a;}' +
    '.pk-special-head .sg{display:inline-flex;align-items:center;gap:3px;padding:0 6px;border-radius:999px;height:16px;}' +
    '.pk-special-head .sg.leg{background:#e9dbff;color:#4a2a86;}' +
    '.pk-special-head .sg.rare{background:#ffe0ee;color:#8a2a5c;}' +
    '.pk-special-head .hint{margin-left:auto;font-size:10px;font-weight:800;color:#8794ab;}' +
    '.pk-special-row{flex:0 0 86px;display:flex;gap:3px;align-items:stretch;}' +
    '.pk-mini{flex:1 1 0;min-width:0;height:86px;border-radius:8px;border:2px solid #c6cfdf;display:flex;flex-direction:column;padding:1px 2px 2px;position:relative;overflow:hidden;text-align:left;background:#fff;box-shadow:0 2px 0 rgba(20,30,60,.22);}' +
    '.pk-mini.leg{border-color:#8d63d6;box-shadow:0 2px 0 #6b3fa0,0 0 0 1px #b79bf0 inset;}' +
    '.pk-mini.rare{border-color:#e070a4;box-shadow:0 2px 0 #b04a78,0 0 0 1px #f3b2d0 inset;}' +
    '.pk-mini.sel{outline:3px solid #ff9d00;outline-offset:-1px;}' +
    '.pk-mini.affordable{box-shadow:0 0 0 2px #38b46b,0 2px 0 rgba(20,30,60,.22);}' +
    '.pk-mini .mtop{height:14px;display:flex;align-items:center;justify-content:space-between;gap:1px;}' +
    '.pk-mini .mpts{font-size:12px;font-weight:900;line-height:1;}' +
    '.pk-mini .mbon{display:flex;gap:1px;}' +
    '.pk-mini .mart{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;}' +
    '.pk-mini .mart img{width:32px;height:32px;object-fit:contain}' +
    '.pk-mini .mcost{display:flex;flex-wrap:wrap;gap:1px;margin-top:auto;}' +
    '.pk-mini .mc{font-size:8px;font-weight:900;line-height:1.3;padding:0 2px;border-radius:3px;white-space:nowrap;}' +
    '.pk-mini .mname{display:block;text-align:center;font-size:8.5px;line-height:11px;height:11px;font-weight:900;color:#2a3448;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.bg-pk-row{flex:0 0 144px;display:flex;gap:4px;align-items:stretch;min-height:0;}' +
    '.pk-deck{flex:0 0 56px;border-radius:10px;border:2px solid #23346b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-shadow:0 3px 0 #0f1f4e;}' +
    '.pk-deck.l1{background:linear-gradient(160deg,#2f9d63,#166b40);border-color:#0e5a33;box-shadow:0 3px 0 #0a4426;}' +
    '.pk-deck.l2{background:linear-gradient(160deg,#d98a1c,#a55f00);border-color:#8a4e00;box-shadow:0 3px 0 #6b3c00;}' +
    '.pk-deck.l3{background:linear-gradient(160deg,#2a63e0,#1b46b0);border-color:#16388f;box-shadow:0 3px 0 #12307e;}' +
    '.pk-deck .dl{font-size:14px;font-weight:900;line-height:1;}' +
    '.pk-deck .dc{font-size:11px;font-weight:800;opacity:.92;}' +
    '.pk-deck:disabled{opacity:.45;}' +
    '.pk-card{flex:0 0 108px;width:108px;height:144px;border-radius:10px;position:relative;overflow:hidden;display:flex;flex-direction:column;text-align:left;border:2px solid #c6cfdf;box-shadow:0 3px 0 rgba(20,30,60,.25);padding:0;}' +
    '.pk-card.empty{background:repeating-linear-gradient(135deg,#e9eef7 0 8px,#f6f8fc 8px 16px);border:2px dashed #c3cde0;box-shadow:none;}' +
    '.pk-card .ctop{flex:0 0 30px;display:flex;align-items:center;justify-content:space-between;padding:1px 5px 0;}' +
    '.pk-card .cpts{font-size:22px;font-weight:900;line-height:1;text-shadow:0 1px 0 rgba(255,255,255,.55);}' +
    '.pk-card .cbon{display:flex;gap:2px;align-items:center;}' +
    '.pk-card .cevo{flex:0 0 16px;display:flex;align-items:center;gap:2px;padding:0 4px;font-size:9px;font-weight:900;white-space:nowrap;overflow:hidden;background:rgba(255,255,255,.72);border-top:1px solid rgba(255,255,255,.9);border-bottom:1px solid rgba(0,0,0,.06);}' +
    '.pk-card .cevo .arr{opacity:.7}' +
    '.pk-card .cevo .req{display:inline-flex;align-items:center;gap:1px;padding:0 3px;border-radius:5px;background:#2a3448;color:#fff;font-size:8.5px;}' +
    '.pk-card .cart{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;}' +
    '.pk-card .cart img{width:64px;height:64px;object-fit:contain}' +
    '.pk-card .ccost{position:absolute;left:0;bottom:0;background:rgba(255,255,255,.9);border-top-right-radius:9px;padding:2px 4px 2px 3px;display:flex;flex-direction:column;gap:1px;}' +
    '.pk-cost-chip{display:inline-flex;align-items:center;gap:1px;font-size:12px;font-weight:900;line-height:1.05;}' +
    '.pk-card .cname{position:absolute;right:2px;bottom:2px;font-size:9px;font-weight:900;color:#fff;background:rgba(24,34,62,.72);padding:1px 5px;border-radius:999px;max-width:74px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.pk-card.sel{outline:3px solid #ff9d00;outline-offset:-1px;transform:translateY(-2px);}' +
    '.pk-card.affordable{box-shadow:0 0 0 2px #38b46b,0 3px 0 rgba(20,30,60,.25);}' +
    '.pk-card:active{transform:scale(.97);}' +
    '.pk-spr-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;}' +
    '.pk-spr-fb{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;color:#a9b4c8;}' +
    '.pk-spr-wrap img{position:relative;}' +
    '.bg-pk-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:5px;min-height:0;}' +
    '.bg-pk-bank{flex:0 0 84px;display:flex;gap:4px;padding:5px 5px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;}' +
    '.pk-pile{flex:1 1 0;min-width:0;border-radius:10px;border:2px solid #e1e7f2;background:#f7f9fd;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;position:relative;padding-top:2px;}' +
    '.pk-pile .pname{font-size:9.5px;font-weight:800;color:#6b7a94;line-height:1;}' +
    '.pk-pile .pcnt{font-size:18px;font-weight:900;line-height:1;}' +
    '.pk-pile .pick{position:absolute;top:-4px;right:-2px;background:#ff8a00;color:#fff;font-size:11px;font-weight:900;border-radius:999px;padding:1px 6px;box-shadow:0 2px 4px rgba(0,0,0,.25);}' +
    '.pk-pile.on{border-color:#ff9d00;background:#fff4e0;box-shadow:0 0 0 2px #ffcf80 inset;}' +
    '.pk-pile:disabled{opacity:.4;}' +
    '.bg-pk-players{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:5px;}' +
    '.pk-player{min-width:0;min-height:0;display:flex;flex-direction:column;background:#fff;border:2px solid #dbe3f0;border-radius:12px;padding:3px 5px 4px;gap:2px;overflow:hidden;position:relative;}' +
    '.pk-player.cur{border-color:#2a63e0;box-shadow:0 0 0 2px rgba(42,99,224,.22),0 2px 0 #b9c9ee;background:linear-gradient(180deg,#f4f8ff,#fff);}' +
    '.pk-player .phd{flex:0 0 22px;display:flex;align-items:center;gap:4px;min-width:0;}' +
    '.pk-player .pdot{flex:0 0 10px;height:10px;border-radius:50%;}' +
    '.pk-player .pname{flex:1 1 auto;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.pk-player .ptr{flex:0 0 auto;font-size:10px;font-weight:900;background:#f0e8ff;color:#5a2ea6;border-radius:999px;padding:1px 6px;white-space:nowrap;}' +
    '.pk-player .pscore{flex:0 0 auto;font-size:15px;font-weight:900;color:#fff;background:linear-gradient(180deg,#2a63e0,#1b46b0);border-radius:999px;padding:1px 8px;line-height:1.25;}' +
    '.pk-player .pscore.win{background:linear-gradient(180deg,#f2a900,#d18100);}' +
    '.pk-player .prow{flex:0 0 21px;display:flex;align-items:center;gap:3px;min-width:0;}' +
    '.pk-player .tokchip{display:inline-flex;align-items:center;gap:1px;font-size:11px;font-weight:900;border-radius:7px;padding:0 3px;height:19px;background:#f3f6fb;border:1px solid #e0e6f1;min-width:0;}' +
    '.pk-player .tokchip.zero{opacity:.32;}' +
    '.pk-player .tokchip.ret{border-color:#ff8a00;background:#fff3e0;cursor:pointer;}' +
    '.pk-player .bchip{display:inline-flex;align-items:center;gap:1px;font-size:11px;font-weight:900;height:19px;border-radius:7px;padding:0 3px;background:#eef3fc;}' +
    '.pk-player .bchip.zero{opacity:.35;}' +
    '.pk-player .pbody{flex:1 1 auto;min-height:0;display:flex;gap:3px;}' +
    '.pk-player .stacks{flex:1 1 auto;min-width:0;min-height:0;display:flex;gap:2px;align-items:flex-end;overflow:hidden;}' +
    '.pk-stack{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;}' +
    '.pk-band{height:15px;margin-top:-2px;border-radius:3px;display:flex;align-items:center;justify-content:space-between;padding:0 2px;font-size:9px;font-weight:900;line-height:1;border:1px solid rgba(255,255,255,.75);box-shadow:0 1px 0 rgba(0,0,0,.18);}' +
    '.pk-band:first-child{margin-top:0;}' +
    '.pk-band .bp{color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.35);}' +
    '.pk-player .pres{flex:0 0 auto;display:flex;align-items:center;gap:3px;min-height:24px;}' +
    '.pk-player .pres .plabel{font-size:9px;font-weight:900;color:#7b8aa4;flex:0 0 auto;}' +
    '.pk-res{width:30px;height:24px;border-radius:5px;border:1.5px solid #c9d4e6;background:#fff;display:flex;align-items:center;justify-content:center;gap:1px;font-size:11px;font-weight:900;padding:0;}' +
    '.pk-res.sel{outline:2px solid #ff9d00;}' +
    '.bg-pk-bar{flex:0 0 44px;display:flex;align-items:center;gap:6px;padding:0 8px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;min-width:0;}' +
    '.bg-pk-bar .who{flex:0 0 auto;font-size:13px;font-weight:900;display:flex;align-items:center;gap:5px;white-space:nowrap;}' +
    '.bg-pk-bar .who .wdot{width:11px;height:11px;border-radius:50%;}' +
    '.bg-pk-bar .msg{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:800;color:#40506c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.bg-pk-bar .btns{flex:0 0 auto;display:flex;align-items:center;gap:5px;}' +
    '.pk-btn{height:32px;padding:0 12px;border-radius:10px;font-weight:900;font-size:13px;background:#eef3fc;color:#1c2a48;border:2px solid #cfd9ec;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}' +
    '.pk-btn.primary{background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;border-color:#16388f;}' +
    '.pk-btn.gold{background:linear-gradient(180deg,#f2b640,#dd8f00);color:#3d2600;border-color:#b97800;}' +
    '.pk-btn.small{height:28px;padding:0 9px;font-size:12px;}' +
    '.pk-btn:disabled{opacity:.4;}' +
    '.pk-overlay{position:absolute;inset:0;background:rgba(12,20,44,.55);z-index:40;display:flex;align-items:center;justify-content:center;padding:14px;}' +
    '.pk-modal{background:#fff;border-radius:16px;padding:12px 16px;max-width:660px;width:100%;max-height:100%;overflow:auto;box-shadow:0 18px 44px rgba(0,0,0,.35);}' +
    '.pk-modal h3{margin:0 0 6px;font-size:17px;color:#16327a;}' +
    '.pk-modal p{margin:4px 0;font-size:13px;color:#40506c;font-weight:700;}' +
    '.pk-evolist{display:flex;flex-direction:column;gap:6px;margin:8px 0;}' +
    '.pk-evoopt{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:12px;border:2px solid #e1e7f2;background:#f8faff;}' +
    '.pk-evoopt .evimgs{display:flex;align-items:center;gap:4px;}' +
    '.pk-evoopt img{width:44px;height:44px;object-fit:contain;}' +
    '.pk-evoopt .evtxt{flex:1 1 auto;min-width:0;font-size:13px;font-weight:900;}' +
    '.pk-evoopt .evtxt small{display:block;font-size:11px;font-weight:800;color:#5a6a85;}' +
    '.pk-evoopt .req{display:inline-flex;align-items:center;gap:2px;padding:1px 5px;border-radius:6px;background:#2a3448;color:#fff;font-size:11px;}' +
    '.pk-rank{display:flex;flex-direction:column;gap:5px;margin:8px 0;}' +
    '.pk-rank .rk{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;border:2px solid #e1e7f2;background:#f8faff;font-weight:800;font-size:14px;}' +
    '.pk-rank .rk.first{border-color:#f2b640;background:#fff7e0;}' +
    '.pk-rank .rk .rs{margin-left:auto;font-size:18px;font-weight:900;color:#16327a;}' +
    '.pk-toast{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);background:rgba(20,30,60,.92);color:#fff;font-size:13px;font-weight:800;padding:7px 14px;border-radius:999px;pointer-events:none;z-index:30;}' +
    '.pk-setup{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;background:radial-gradient(circle at 50% 20%,#fff4e6,#eef2f8 70%);}' +
    '.pk-setup-box{width:720px;max-width:100%;background:#fff;border-radius:18px;border:2px solid #e2e8f4;box-shadow:0 12px 30px rgba(27,45,95,.16);padding:12px 20px 12px;display:flex;flex-direction:column;gap:7px;}' +
    '.pk-setup-box h2{margin:0;font-size:21px;color:#16327a;display:flex;align-items:center;gap:8px;}' +
    '.pk-setup-box .sub{font-size:12px;color:#6b7a94;font-weight:800;}' +
    '.pk-setup-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}' +
    '.pk-setup-row .lab{flex:0 0 56px;font-size:13px;font-weight:900;color:#40506c;}' +
    '.pk-chipbtn{height:40px;padding:0 14px;border-radius:12px;border:2px solid #cfd9ec;background:#f4f7fd;font-size:14px;font-weight:900;}' +
    '.pk-chipbtn.on{background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;border-color:#16388f;}' +
    '.pk-name-input{width:130px;height:36px;border-radius:10px;border:2px solid #cfd9ec;padding:0 7px;font-size:13px;font-weight:800;font-family:inherit;color:#1c2740;background:#fff;}' +
    '.pk-tr-sel{width:172px;height:36px;border-radius:10px;border:2px solid #cfd9ec;padding:0 4px;font-size:11.5px;font-weight:800;font-family:inherit;color:#1c2740;background:#fff;}' +
    '.pk-setup-note{font-size:12px;color:#5a6a85;font-weight:700;line-height:1.5;background:#f3f7ff;border:1px solid #d6e3fb;border-radius:10px;padding:6px 10px;}' +
    '.pk-bigbtn{height:44px;padding:0 20px;border-radius:13px;font-size:15.5px;font-weight:900;border:2px solid #16388f;background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;box-shadow:0 3px 0 #12307e;}' +
    '.pk-bigbtn.ghost{background:#eef3fc;color:#1c2a48;border-color:#cfd9ec;box-shadow:0 3px 0 #d8e0ee;}';

  function injectCss() {
    if (document.getElementById('bg-pk-splendor-style')) return;
    var st = document.createElement('style');
    st.id = 'bg-pk-splendor-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ================= 상태 ================= */
  var SAVE_KEY = 'bgplay-pokemon-splendor-v1';
  var S = null;
  var els = null;
  var toastTimer = null;

  function blankState() {
    return {
      screen: 'setup', n: 3, names: ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'], trainers: [0, 1, 2, 3],
      seed: 0, players: [], bank: null, decks: null, open: null, rare: [], legend: [], cur: 0,
      stage: 'action', pending: null, sel: null, msg: null, toastMsg: null,
      evoOptions: null, endTrigger: null, rank: null, turn: 1, history: []
    };
  }

  function startGame(n, names, trainers, seed) {
    var rnd = makeRng(seed || (Date.now() % 2147483647));
    var decks = { 1: shuffle(BY_LVL[1].slice(), rnd), 2: shuffle(BY_LVL[2].slice(), rnd), 3: shuffle(BY_LVL[3].slice(), rnd) };
    var open = { 1: [], 2: [], 3: [] };
    [1, 2, 3].forEach(function (l) { for (var i = 0; i < 4; i++) open[l].push(decks[l].shift() || null); });
    var per = n === 2 ? 4 : (n === 3 ? 5 : 7);
    var bank = { monster: per, super: per, hyper: per, heal: per, quick: per, master: 5 };
    var players = [];
    for (var i = 0; i < n; i++) {
      players.push({
        name: (names && names[i]) || ('플레이어 ' + (i + 1)),
        trainer: (trainers && trainers[i] != null) ? trainers[i] : i,
        tokens: { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0, master: 0 },
        cards: [], evolved: [], reserved: []
      });
    }
    var keepNames = S ? S.names.slice() : null;
    S = blankState();
    if (keepNames) S.names = keepNames;
    S.screen = 'play'; S.n = n; S.seed = seed || 0;
    S.players = players; S.bank = bank; S.decks = decks; S.open = open;
    S.rare = BY_LVL.rare.slice(); S.legend = BY_LVL.legend.slice();
    S.cur = 0; S.stage = 'action'; S.turn = 1;
    S.msg = '볼 토큰을 받거나 포켓몬을 예약/잡으세요';
    save(); render();
  }

  function curPlayer() { return S.players[S.cur]; }
  function snapshot() {
    if (!S || S.screen !== 'play') return;
    var copy = JSON.parse(JSON.stringify(S)); copy.history = [];
    S.history.push(copy); if (S.history.length > 40) S.history.shift();
  }
  function undo() {
    if (!S || !S.history || !S.history.length) { toast('되돌릴 수 있는 동작이 없어요'); return; }
    var prev = S.history.pop(), hist = S.history;
    S = prev; S.history = hist; save(); render(); toast('되돌렸어요');
  }
  function save() { try { if (S && S.screen === 'play') localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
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
    var colors = BALLS.filter(function (c) { return (p.picks[c] || 0) > 0; });
    var total = 0; colors.forEach(function (c) { total += p.picks[c]; });
    if (p.mode === 'double') return colors.length === 1 && p.picks[colors[0]] === 2 && S.bank[colors[0]] >= 4;
    if (total !== colors.length) return false;
    var avail = BALLS.filter(function (c) { return S.bank[c] >= 1; }).length;
    return colors.length === Math.min(3, avail) && colors.length >= 1;
  }

  function clickPile(color) {
    if (S.stage !== 'action') return;
    if (color === 'master') { toast('마스터볼은 포켓몬을 예약할 때만 받을 수 있어요'); return; }
    if (S.bank[color] <= 0) return;
    S.sel = null;
    var p = S.pending || { mode: 'diff', picks: {} };
    var cur = p.picks[color] || 0;
    var count = Object.keys(p.picks).length;
    if (p.mode === 'double') {
      if (cur) { p.picks = {}; p.picks[color] = 1; p.mode = 'diff'; }
      else { p.mode = 'diff'; p.picks = {}; p.picks[color] = 1; }
    } else if (cur === 0) {
      if (count < 3) p.picks[color] = 1;
    } else {
      if (count === 1 && S.bank[color] >= 4) { p.mode = 'double'; p.picks = {}; p.picks[color] = 2; }
      else delete p.picks[color];
    }
    S.pending = Object.keys(p.picks).length ? p : null;
    render();
  }

  function confirmTake() {
    if (!pendingValid()) return;
    snapshot();
    var p = curPlayer(), pk = S.pending;
    BALLS.forEach(function (c) { var n = pk.picks[c] || 0; if (n) { S.bank[c] -= n; p.tokens[c] += n; } });
    S.pending = null;
    afterAction();
  }

  function selectCard(where, tier, idx, pid) {
    if (S.stage !== 'action') return;
    var id = null;
    if (where === 'open') id = S.open[tier][idx];
    else if (where === 'special') id = (tier === 'legend' ? S.legend : S.rare)[idx];
    else if (where === 'reserved') id = S.players[pid].reserved[idx];
    if (!id) return;
    if (S.sel && S.sel.where === where && S.sel.tier === tier && S.sel.idx === idx && S.sel.pid === pid) { S.sel = null; render(); return; }
    S.sel = { where: where, tier: tier, idx: idx, pid: pid };
    S.pending = null;
    render();
  }

  function reserveSelected() {
    var sel = S.sel; if (!sel || S.stage !== 'action') return;
    if (sel.where === 'special') { toast('희귀·전설·환상 포켓몬은 예약할 수 없어요'); return; }
    if (sel.where !== 'open') return;
    var p = curPlayer();
    if (p.reserved.length >= 3) { toast('예약 카드는 3장까지 보관할 수 있어요'); return; }
    snapshot();
    var id = S.open[sel.tier][sel.idx]; if (!id) return;
    S.open[sel.tier][sel.idx] = drawDeck(sel.tier);
    p.reserved.push(id);
    var got = false;
    if (S.bank.master > 0) { S.bank.master--; p.tokens.master++; got = true; }
    S.sel = null;
    S.msg = '포켓몬을 예약하고 마스터볼' + (got ? ' 1개를 받았어요' : '은 없어요(소진)');
    afterAction();
  }

  function reserveDeck(tier) {
    if (S.stage !== 'action') return;
    var p = curPlayer();
    if (p.reserved.length >= 3) { toast('예약 카드는 3장까지 보관할 수 있어요'); return; }
    var id = drawDeck(tier); if (!id) { toast('덱에 카드가 없어요'); return; }
    snapshot();
    p.reserved.push(id);
    var got = false;
    if (S.bank.master > 0) { S.bank.master--; p.tokens.master++; got = true; }
    S.sel = null;
    S.msg = tier + '단계 덱 맨 위 카드를 예약' + (got ? ' + 마스터볼 1개' : '');
    afterAction();
  }

  function buySelected() {
    var sel = S.sel; if (!sel || S.stage !== 'action') return;
    var p = curPlayer(), id = null;
    if (sel.where === 'open') id = S.open[sel.tier][sel.idx];
    else if (sel.where === 'special') id = (sel.tier === 'legend' ? S.legend : S.rare)[sel.idx];
    else if (sel.where === 'reserved') { if (sel.pid !== S.cur) { toast('내가 예약한 카드만 잡을 수 있어요'); return; } id = p.reserved[sel.idx]; }
    if (!id) return;
    var card = CARDS[id];
    var pay = canPay(p, card);
    if (!pay.ok) { toast(pay.needMaster ? '마스터볼 토큰이 부족해요' : '토큰이 부족해요 (마스터볼 ' + pay.short + '개 부족)'); return; }
    snapshot();
    BALLS.forEach(function (c) { p.tokens[c] -= pay[c]; S.bank[c] += pay[c]; });
    p.tokens.master -= pay.master; S.bank.master += pay.master;
    if (sel.where === 'open') S.open[sel.tier][sel.idx] = drawDeck(sel.tier);
    else if (sel.where === 'special') { if (sel.tier === 'legend') S.legend[sel.idx] = null; else S.rare[sel.idx] = null; }
    else p.reserved.splice(sel.idx, 1);
    p.cards.push(id);
    S.sel = null;
    S.msg = card.name + ' 획득! (+' + card.pv + '점)';
    afterAction();
  }

  function afterAction() {
    S.pending = null; S.sel = null;
    var p = curPlayer();
    if (totalTokens(p) > 10) { S.stage = 'discard'; render(); return; }
    afterDiscard();
  }
  function afterDiscard() {
    var opts = evoOptions(curPlayer());
    if (opts.length) { S.evoOptions = opts; S.stage = 'evo'; save(); render(); return; }
    finishTurnStage();
  }

  function evoOptions(p) {
    var b = bonusOf(p), seen = {}, opts = [];
    p.cards.forEach(function (id, idx) {
      var c = CARDS[id];
      if (!c.evo || seen[id]) return;
      if (b[c.evo.type] < c.evo.n) return;
      var tl = c.lvl + 1, target = null, i;
      for (i = 0; i < 4; i++) { var oid = S.open[tl][i]; if (oid && CARDS[oid].name === c.evo.to) { target = { where: 'open', tier: tl, idx: i }; break; } }
      if (!target) { for (i = 0; i < p.reserved.length; i++) { var rid = p.reserved[i]; if (CARDS[rid].name === c.evo.to) { target = { where: 'reserved', idx: i }; break; } } }
      if (!target) return;
      seen[id] = 1;
      opts.push({ cardIdx: idx, cardId: id, target: target, need: c.evo.n, type: c.evo.type, toName: c.evo.to, toId: target.where === 'open' ? S.open[target.tier][target.idx] : p.reserved[target.idx] });
    });
    return opts;
  }

  function applyEvo(opt) {
    if (S.stage !== 'evo') return;
    snapshot();
    var p = curPlayer();
    var oldId = p.cards[opt.cardIdx]; var oldCard = CARDS[oldId];
    if (!oldCard) return;
    var newId;
    if (opt.target.where === 'open') {
      newId = S.open[opt.target.tier][opt.target.idx];
      if (!newId || CARDS[newId].name !== oldCard.evo.to) { toast('중앙에 진화할 카드가 없어요'); return; }
      S.open[opt.target.tier][opt.target.idx] = drawDeck(opt.target.tier);
    } else {
      newId = p.reserved[opt.target.idx];
      if (!newId || CARDS[newId].name !== oldCard.evo.to) { toast('예약 카드에 진화할 카드가 없어요'); return; }
      p.reserved.splice(opt.target.idx, 1);
    }
    var newCard = CARDS[newId];
    p.cards.splice(opt.cardIdx, 1);
    p.evolved.push(oldId);
    p.cards.push(newId);
    S.evoOptions = null;
    S.msg = '✨ ' + oldCard.name + ' → ' + newCard.name + ' 진화! (+' + (newCard.pv - oldCard.pv) + '점)';
    finishTurnStage();
  }
  function skipEvo() { if (S.stage !== 'evo') return; S.evoOptions = null; S.msg = '진화를 건너뛰었어요'; finishTurnStage(); }

  function finishTurnStage() {
    var p = curPlayer();
    if (S.endTrigger === null && scoreOf(p) >= 18) {
      S.endTrigger = S.cur;
      S.msg = p.name + ' 님이 18점 달성! 이번 라운드를 마치면 게임이 끝나요';
    }
    S.stage = 'end'; S.sel = null; S.pending = null;
    save(); render();
  }

  function discardToken(color) {
    if (S.stage !== 'discard') return;
    var p = curPlayer();
    if (p.tokens[color] <= 0) return;
    p.tokens[color]--; S.bank[color]++;
    if (totalTokens(p) <= 10) { afterDiscard(); return; }
    save(); render();
  }

  function endTurn() {
    if (S.stage !== 'end') return;
    var next = (S.cur + 1) % S.n;
    if (S.endTrigger !== null && next === S.endTrigger) { computeRank(); S.stage = 'over'; save(); render(); return; }
    S.cur = next; S.stage = 'action'; S.pending = null; S.sel = null; S.evoOptions = null;
    S.turn++;
    S.msg = S.players[S.cur].name + ' 차례 — 행동 하나를 선택하세요';
    save(); render();
  }

  function computeRank() {
    var arr = S.players.map(function (p, i) {
      return { i: i, name: p.name, score: scoreOf(p), evolved: p.evolved.length, cards: p.cards.length };
    });
    arr.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.evolved !== a.evolved) return b.evolved - a.evolved;
      if (b.cards !== a.cards) return b.cards - a.cards;
      return a.i - b.i;
    });
    var best = arr[0];
    arr.forEach(function (r) { r.win = (r.score === best.score && r.evolved === best.evolved && r.cards === best.cards); });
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
    if (S.screen === 'setup') { root.innerHTML = renderSetup(); return; }
    if (S.stage === 'over' && !S.rank) computeRank();
    root.innerHTML = renderPlay();
  }

  function renderSetup() {
    var saved = loadSaved(); var n = S.n;
    var h = '<div class="pk-setup"><div class="pk-setup-box">' +
      '<h2>⚡ 포켓몬 스플렌더 <span class="sub">Splendor Pokémon · 2~4명 · 18점</span></h2>' +
      '<div class="pk-setup-row"><div class="lab">인원</div>';
    [2, 3, 4].forEach(function (k) { h += '<button class="pk-chipbtn' + (n === k ? ' on' : '') + '" data-act="setN" data-n="' + k + '">' + k + '명</button>'; });
    h += '<span class="sub" style="margin-left:6px">볼 각 ' + (n === 2 ? 4 : n === 3 ? 5 : 7) + '개 · 마스터볼 5개</span></div>';
    for (var i = 0; i < n; i++) {
      h += '<div class="pk-setup-row"><div class="lab">P' + (i + 1) + '</div>' +
        '<input class="pk-name-input" data-name="' + i + '" maxlength="12" value="' + esc(S.names[i]) + '" placeholder="플레이어 ' + (i + 1) + '">' +
        '<select class="pk-tr-sel" data-trainer="' + i + '">' +
        TRAINERS.map(function (t, ti) { return '<option value="' + ti + '"' + ((S.trainers[i] || 0) === ti ? ' selected' : '') + '>트레이너: ' + t.name + '</option>'; }).join('') +
        '</select></div>';
    }
    h += '<div class="pk-setup-note">차례마다 <b>행동 1가지</b>: ① 서로 다른 볼 3개 받기 ② 같은 색 2개 받기(공급처 4개 이상) ③ 예약 + 마스터볼 1개(희귀·전설·환상은 예약 불가) ④ 포켓몬 잡기(보너스 할인).<br>차례 끝에 <b>토큰 10개까지</b> · <b>진화</b>(한 차례에 1마리, 조건은 잡은 카드의 보너스로) · <b>18점</b> 달성 시 라운드를 마치고 종료!</div>';
    h += '<div class="pk-setup-row" style="margin-top:2px"><button class="pk-bigbtn" data-act="start">게임 시작</button>';
    if (saved) h += '<button class="pk-bigbtn ghost" data-act="resume">이어하기 (' + saved.n + '명 · ' + saved.turn + '턴)</button>';
    h += '<button class="pk-bigbtn ghost" data-act="manual" style="margin-left:auto">📖 규칙 보기</button></div>';
    h += '</div></div>';
    return h;
  }

  function miniCardHtml(card, cls, attr) {
    if (!card) return '<div class="pk-mini empty" style="border-style:dashed;background:repeating-linear-gradient(135deg,#e9eef7 0 8px,#f6f8fc 8px 16px);box-shadow:none"></div>';
    var th = BALL_THEME[card.bonus];
    var kind = card.lvl === 'legend' ? ' leg' : (card.lvl === 'rare' ? ' rare' : '');
    return '<button class="pk-mini' + kind + ' ' + (cls || '') + '" style="background:linear-gradient(165deg,' + th.body1 + ',' + th.body2 + ')" ' + (attr || '') + '>' +
      '<div class="mtop"><span class="mpts" style="color:' + (card.pv > 0 ? '#fff' : 'transparent') + ';background:' + th.dark + ';border-radius:5px;padding:0 3px' + (card.pv > 0 ? '' : ';display:none') + '">' + (card.pv > 0 ? card.pv : '') + '</span>' +
      '<span class="mbon">' + ballSvg(card.bonus, 13) + (card.bonusN > 1 ? ballSvg(card.bonus, 13) : '') + '</span></div>' +
      '<div class="mart">' + spriteImg(card.dex, '', card.name) + '</div>' +
      '<div class="mcost">' + miniCost(card.cost) + '</div>' +
      '<span class="mname">' + esc(card.name) + '</span></button>';
  }

  function cardHtml(card, cls, attr) {
    if (!card) return '<button class="pk-card empty" disabled aria-label="빈 자리"></button>';
    var th = BALL_THEME[card.bonus];
    var h = '<button class="pk-card ' + (cls || '') + '" style="background:linear-gradient(165deg,' + th.body1 + ' 0%,' + th.body2 + ' 100%)" ' + (attr || '') + '>' +
      '<div class="ctop" style="background:' + th.top + '">' +
      '<span class="cpts" style="color:' + th.ink + '">' + (card.pv > 0 ? card.pv : '') + '</span>' +
      '<span class="cbon">' + ballSvg(card.bonus, 22) + (card.bonusN > 1 ? ballSvg(card.bonus, 22) : '') + '</span></div>';
    if (card.evo) {
      h += '<div class="cevo"><span class="arr">→</span><b>' + esc(card.evo.to) + '</b>' +
        '<span class="req">' + ballSvg(card.evo.type, 11) + '×' + card.evo.n + '</span></div>';
    } else h += '<div class="cevo" style="opacity:.55"><span class="arr">—</span><b>' + (card.lvl === 'legend' ? '전설·환상' : card.lvl === 'rare' ? '희귀' : '최종 진화') + '</b></div>';
    h += '<div class="cart">' + spriteImg(card.dex, '', card.name) + '</div>' +
      '<div class="ccost">' + costChips(card.cost) + '</div>' +
      '<span class="cname">' + esc(card.name) + '</span></button>';
    return h;
  }

  function renderPlay() {
    var p = curPlayer();
    var h = '<div class="bg-pk-main">';

    /* ---- 왼쪽: 전설/환상 + 희귀 + 1~3단계 ---- */
    h += '<div class="bg-pk-board">';
    h += '<div class="pk-special-head"><span class="sg leg">★ 전설·환상 5</span><span class="sg rare">✦ 희귀 5</span><span class="hint">예약 불가 · 비용의 마스터볼은 마스터볼 토큰으로만</span></div>';
    h += '<div class="pk-special-row">';
    S.legend.forEach(function (id, i) {
      var card = id ? CARDS[id] : null, cls = '';
      if (card && S.sel && S.sel.where === 'special' && S.sel.tier === 'legend' && S.sel.idx === i) cls += ' sel';
      if (card && S.stage === 'action' && canPay(p, card).ok) cls += ' affordable';
      h += miniCardHtml(card, cls, card ? 'data-act="pickCard" data-where="special" data-tier="legend" data-idx="' + i + '"' : 'disabled');
    });
    S.rare.forEach(function (id, i) {
      var card = id ? CARDS[id] : null, cls = '';
      if (card && S.sel && S.sel.where === 'special' && S.sel.tier === 'rare' && S.sel.idx === i) cls += ' sel';
      if (card && S.stage === 'action' && canPay(p, card).ok) cls += ' affordable';
      h += miniCardHtml(card, cls, card ? 'data-act="pickCard" data-where="special" data-tier="rare" data-idx="' + i + '"' : 'disabled');
    });
    h += '</div>';

    [3, 2, 1].forEach(function (lvl) {
      h += '<div class="bg-pk-row" data-tier="' + lvl + '">';
      h += '<button class="pk-deck l' + lvl + '" data-act="reserveDeck" data-tier="' + lvl + '"' + (S.decks[lvl].length ? '' : ' disabled') + ' title="덱 맨 위 카드 예약(뒷면)">' +
        '<span class="dl">' + lvl + '단계</span><span class="dc">' + S.decks[lvl].length + '장</span></button>';
      for (var i = 0; i < 4; i++) {
        var id = S.open[lvl][i];
        var card = id ? CARDS[id] : null;
        var cls = '';
        if (card && S.sel && S.sel.where === 'open' && S.sel.tier === lvl && S.sel.idx === i) cls += ' sel';
        if (card && S.stage === 'action' && canPay(p, card).ok) cls += ' affordable';
        h += cardHtml(card, cls, card ? 'data-act="pickCard" data-where="open" data-tier="' + lvl + '" data-idx="' + i + '"' : 'disabled');
      }
      h += '</div>';
    });
    h += '</div>';

    /* ---- 오른쪽: 볼 공급처 + 플레이어 ---- */
    h += '<div class="bg-pk-side"><div class="bg-pk-bank">';
    ALLB.forEach(function (c) {
      var pk = S.pending && S.pending.picks[c] ? S.pending.picks[c] : 0;
      var dis = (S.stage !== 'action') || S.bank[c] <= 0 || c === 'master';
      h += '<button class="pk-pile' + (pk ? ' on' : '') + '" data-act="pile" data-color="' + c + '"' + (dis ? ' disabled' : '') + '>' +
        (pk ? '<span class="pick">' + pk + '</span>' : '') +
        ballSvg(c, 28) + '<span class="pname">' + BALL_KO[c].replace('몬스터볼', '몬스터').replace('슈퍼볼', '슈퍼').replace('하이퍼볼', '하이퍼').replace('힐볼', '힐').replace('퀵볼', '퀵').replace('마스터볼', '마스터') + '</span><span class="pcnt">' + S.bank[c] + '</span></button>';
    });
    h += '</div>';

    h += '<div class="bg-pk-players">';
    S.players.forEach(function (pl, pi) {
      var isCur = pi === S.cur;
      var bn = bonusOf(pl), sc = scoreOf(pl);
      var tr = TRAINERS[pl.trainer || 0];
      h += '<div class="pk-player' + (isCur ? ' cur' : '') + '" data-player="' + pi + '">';
      h += '<div class="phd"><span class="pdot" style="background:' + PLAYER_HUES[pi] + '"></span>' +
        '<span class="pname">' + esc(pl.name) + (isCur ? ' <span style="color:#2a63e0">●</span>' : '') + '</span>' +
        '<span class="ptr" title="' + esc(tr.name) + '">🎖 진화×' + pl.evolved.length + '</span>' +
        '<span class="pscore' + (sc >= 18 ? ' win' : '') + '" data-score="' + pi + '">' + sc + '점</span></div>';
      h += '<div class="prow">';
      ALLB.forEach(function (c) {
        var n = pl.tokens[c];
        var canRet = isCur && S.stage === 'discard' && n > 0;
        h += '<span class="tokchip' + (n ? '' : ' zero') + (canRet ? ' ret' : '') + '"' + (canRet ? ' data-act="ret" data-color="' + c + '"' : '') + ' data-tok="' + pi + '-' + c + '">' + ballSvg(c, 13) + n + '</span>';
      });
      h += '</div>';
      h += '<div class="prow">';
      BALLS.forEach(function (c) {
        var n = bn[c];
        h += '<span class="bchip' + (n ? '' : ' zero') + '" data-bonus="' + pi + '-' + c + '">' + ballSvg(c, 12) + n + '</span>';
      });
      h += '</div>';
      /* 잡은 포켓몬 카드 — 위쪽 띠(점수+볼)만 보이게 세로로 겹침 */
      h += '<div class="pbody"><div class="stacks">';
      BALLS.forEach(function (c) {
        var list = pl.cards.filter(function (id) { return CARDS[id].bonus === c; });
        h += '<div class="pk-stack">';
        var shown = list.slice(-9);
        if (list.length > 9) h += '<div style="font-size:8.5px;font-weight:900;color:#7b8aa4;text-align:center">+' + (list.length - 9) + '</div>';
        shown.forEach(function (id) {
          var cd = CARDS[id];
          h += '<div class="pk-band" style="background:' + BALL_THEME[c].top + '" data-card="' + id + '">' +
            '<span class="bp">' + (cd.pv > 0 ? cd.pv : (cd.bonusN > 1 ? '★' : '')) + '</span>' + ballSvg(c, 10) + '</div>';
        });
        h += '</div>';
      });
      h += '</div></div>';
      h += '<div class="pres"><span class="plabel">예약</span>';
      if (!pl.reserved.length) h += '<span style="font-size:10px;color:#9aa7bd;font-weight:800">없음</span>';
      pl.reserved.forEach(function (id, ri) {
        var cd = CARDS[id];
        var selCls = (S.sel && S.sel.where === 'reserved' && S.sel.pid === pi && S.sel.idx === ri) ? ' sel' : '';
        var clickable = isCur && S.stage === 'action';
        h += '<button class="pk-res' + selCls + '" style="border-top:5px solid ' + BALL_THEME[cd.bonus].top + '"' +
          (clickable ? ' data-act="pickCard" data-where="reserved" data-pid="' + pi + '" data-idx="' + ri + '"' : ' disabled') + ' title="' + cd.lvl + '단계 · ' + esc(cd.name) + '">' +
          (cd.pv > 0 ? cd.pv : '') + ballSvg(cd.bonus, 11) + '</button>';
      });
      h += '</div></div>';
    });
    h += '</div></div></div>';

    h += renderBar();
    if (S.stage === 'evo' && S.evoOptions) h += renderEvo();
    if (S.stage === 'over' && S.rank) h += renderOver();
    if (S.toastMsg) h += '<div class="pk-toast">' + esc(S.toastMsg) + '</div>';
    return h;
  }

  function renderBar() {
    var p = curPlayer();
    var h = '<div class="bg-pk-bar">';
    h += '<div class="who"><span class="wdot" style="background:' + PLAYER_HUES[S.cur] + '"></span>' + esc(p.name) + ' 차례</div>';
    var msg = '', btns = '';
    if (S.stage === 'action') {
      if (S.pending) {
        var colors = BALLS.filter(function (c) { return (S.pending.picks[c] || 0) > 0; });
        var tot = 0; colors.forEach(function (c) { tot += S.pending.picks[c]; });
        var avail = BALLS.filter(function (c) { return S.bank[c] >= 1; }).length;
        var need = Math.min(3, avail);
        msg = (S.pending.mode === 'double' ? '같은 색 2개: ' : '서로 다른 볼: ') +
          colors.map(function (c) { return BALL_KO[c] + '×' + S.pending.picks[c]; }).join(' ') +
          (S.pending.mode === 'double' ? ' (공급처 4개 이상 확인)' : ' (' + tot + '/' + need + ')');
        btns += '<button class="pk-btn primary" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>받기</button>';
        btns += '<button class="pk-btn" data-act="clearPending">취소</button>';
      } else if (S.sel) {
        var sel = S.sel, id = null;
        if (sel.where === 'open') id = S.open[sel.tier][sel.idx];
        else if (sel.where === 'special') id = (sel.tier === 'legend' ? S.legend : S.rare)[sel.idx];
        else id = S.players[sel.pid].reserved[sel.idx];
        var card = id ? CARDS[id] : null;
        if (card) {
          var pay = canPay(p, card);
          var costTxt = (card.cost.master ? 'M' + card.cost.master + ' ' : '') + BALLS.filter(function (c) { return card.cost[c] > 0; }).map(function (c) { return BALL_SHORT[c] + card.cost[c]; }).join(' ');
          var costKo = (card.cost.master ? '마스터볼 ' + card.cost.master + ' + ' : '') + BALLS.filter(function (c) { return card.cost[c] > 0; }).map(function (c) { return BALL_KO[c] + ' ' + card.cost[c]; }).join(', ');
          msg = card.name + ' · ' + (card.pv > 0 ? card.pv + '점 · ' : '') + BALL_KO[card.bonus] + (card.bonusN > 1 ? '×2' : '') + ' 보너스 · 비용 ' + costKo +
            (pay.ok ? ' → 지불: 토큰 ' + BALLS.reduce(function (a, c) { return a + pay[c]; }, 0) + ' + 마스터볼 ' + pay.master : (pay.needMaster ? ' (마스터볼 토큰 부족)' : ' (마스터볼 ' + pay.short + '개 부족)'));
          btns += '<button class="pk-btn primary" data-act="buy"' + (pay.ok ? '' : ' disabled') + '>잡기</button>';
          if (sel.where === 'open') btns += '<button class="pk-btn gold" data-act="reserve"' + (p.reserved.length >= 3 ? ' disabled' : '') + '>예약+마스터볼</button>';
          btns += '<button class="pk-btn" data-act="selNone">닫기</button>';
        }
      } else {
        msg = S.msg || '행동을 선택하세요 — 볼 받기 / 포켓몬 예약 / 포켓몬 잡기';
        btns += '<span style="font-size:11.5px;font-weight:800;color:#7b8aa4">토큰 ' + totalTokens(p) + '/10</span>';
      }
    } else if (S.stage === 'discard') {
      msg = '토큰이 10개를 넘었어요 — 내 토큰 칸을 눌러 ' + (totalTokens(p) - 10) + '개를 반납하세요 (지금 ' + totalTokens(p) + '개)';
    } else if (S.stage === 'evo') {
      msg = '진화할 포켓몬이 있어요 — 하나를 고르거나 건너뛰세요';
    } else if (S.stage === 'end') {
      msg = S.msg || '차례를 마쳤어요';
      btns += '<button class="pk-btn primary" data-act="endTurn">턴 종료 ➜</button>';
    } else if (S.stage === 'over') { msg = '게임 종료!'; }
    if (S.stage !== 'over' && S.stage !== 'evo') btns += '<button class="pk-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>';
    h += '<div class="msg">' + esc(msg) + '</div><div class="btns">' + btns + '</div></div>';
    return h;
  }

  function renderEvo() {
    var p = curPlayer(); var b = bonusOf(p);
    var h = '<div class="pk-overlay"><div class="pk-modal"><h3>✨ 진화 기회!</h3>' +
      '<p>차례 끝에 진화 조건을 채운 포켓몬 <b>1마리</b>를 진화시킬 수 있어요(선택). 진화할 카드는 테이블 중앙이나 내 예약 카드에 있어야 합니다.</p><div class="pk-evolist">';
    S.evoOptions.forEach(function (o, i) {
      var oldC = CARDS[o.cardId], newC = CARDS[o.toId];
      h += '<div class="pk-evoopt">' +
        '<div class="evimgs">' + spriteImg(oldC.dex, '', oldC.name) + '<b>→</b>' + spriteImg(newC.dex, '', newC.name) + '</div>' +
        '<div class="evtxt">' + oldC.name + ' → ' + newC.name + ' <span style="color:#1f9d63">(+' + (newC.pv - oldC.pv) + '점)</span>' +
        '<small>진화 조건: ' + BALL_KO[o.type] + ' 보너스 ×' + o.need + ' (보유 ' + b[o.type] + ') · ' + (o.target.where === 'open' ? '테이블 중앙 ' + o.target.tier + '단계 카드' : '내 예약 카드') + '</small></div>' +
        '<button class="pk-btn primary" data-act="doEvo" data-i="' + i + '">진화!</button></div>';
    });
    h += '</div><div style="display:flex;justify-content:flex-end;gap:8px"><button class="pk-btn" data-act="skipEvo">진화 안 함</button></div></div></div>';
    return h;
  }

  function renderOver() {
    var h = '<div class="pk-overlay"><div class="pk-modal"><h3>🏆 게임 종료!</h3>' +
      '<p>18점 이상 달성 후 라운드가 모두 끝났어요. 점수가 높은 사람이 승리! (동점이면 진화를 더 많이 한 사람 → 앞에 둔 포켓몬이 더 많은 사람)</p><div class="pk-rank">';
    S.rank.forEach(function (r, i) {
      h += '<div class="rk' + (r.win ? ' first' : '') + '"><span style="width:24px;font-size:17px">' + (r.win ? '🏆' : (i + 1) + '위') + '</span>' +
        '<span class="pdot" style="display:inline-block;width:11px;height:11px;border-radius:50%;background:' + PLAYER_HUES[r.i] + '"></span>' +
        '<b>' + esc(r.name) + '</b><span style="font-size:12px;color:#6b7a94">진화 ' + r.evolved + '회 · 포켓몬 ' + r.cards + '마리</span>' +
        '<span class="rs">' + r.score + '점</span></div>';
    });
    h += '</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="pk-btn primary" data-act="again">🔄 다시 하기</button>' +
      '<button class="pk-btn" data-act="home">🏠 홈으로</button></div></div></div>';
    return h;
  }

  /* ================= 이벤트 ================= */
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-act');
    if (act === 'setN') { S.n = parseInt(el.getAttribute('data-n'), 10); render(); return; }
    if (act === 'start') { clearSaved(); startGame(S.n, S.names.slice(0, S.n), S.trainers.slice(0, S.n), (Date.now() % 2147483647)); return; }
    if (act === 'resume') { var sv = loadSaved(); if (sv) { S = sv; S.history = S.history || []; render(); } return; }
    if (act === 'manual') { if (els.opts && typeof els.opts.openManual === 'function') els.opts.openManual(); return; }
    if (act === 'again') { clearSaved(); S.screen = 'setup'; render(); return; }
    if (act === 'home') { clearSaved(); if (els.opts && typeof els.opts.onHome === 'function') els.opts.onHome(); return; }
    if (!S || S.screen !== 'play') return;
    if (act === 'pile') { clickPile(el.getAttribute('data-color')); return; }
    if (act === 'take') { confirmTake(); return; }
    if (act === 'clearPending') { S.pending = null; render(); return; }
    if (act === 'pickCard') {
      selectCard(el.getAttribute('data-where'), isNaN(parseInt(el.getAttribute('data-tier'), 10)) ? el.getAttribute('data-tier') : parseInt(el.getAttribute('data-tier'), 10), parseInt(el.getAttribute('data-idx'), 10),
        el.getAttribute('data-pid') != null ? parseInt(el.getAttribute('data-pid'), 10) : undefined);
      return;
    }
    if (act === 'selNone') { S.sel = null; render(); return; }
    if (act === 'reserve') { reserveSelected(); return; }
    if (act === 'reserveDeck') { reserveDeck(parseInt(el.getAttribute('data-tier'), 10)); return; }
    if (act === 'buy') { buySelected(); return; }
    if (act === 'ret') { discardToken(el.getAttribute('data-color')); return; }
    if (act === 'doEvo') { applyEvo(S.evoOptions[parseInt(el.getAttribute('data-i'), 10)]); return; }
    if (act === 'skipEvo') { skipEvo(); return; }
    if (act === 'endTurn') { endTurn(); return; }
    if (act === 'undo') { undo(); return; }
  }
  function onInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-name') !== null) S.names[parseInt(t.getAttribute('data-name'), 10)] = t.value;
  }
  function onChange(e) {
    var t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-trainer') !== null) {
      S.trainers[parseInt(t.getAttribute('data-trainer'), 10)] = parseInt(t.value, 10);
    }
  }

  /* ================= 규칙 설명서 ================= */
  var MANUAL = '' +
    '<h2>⚡ 포켓몬 스플렌더 — 규칙 요약</h2>' +
    '<p>포켓몬을 <b>잡아</b> 모으고, 잡은 포켓몬의 <b>보너스(볼 할인)</b>로 더 강한 포켓몬을 잡고, 조건을 채우면 <b>진화</b>시켜 <b>18점</b>을 먼저 노리는 게임입니다(2~4명, 약 30분).</p>' +
    '<h3>구성물</h3><ul>' +
    '<li>볼 토큰 40개: 몬스터볼(빨강)·슈퍼볼(파랑)·하이퍼볼(검정)·힐볼(분홍)·퀵볼(노랑) 각 7개 + 마스터볼(보라) 5개</li>' +
    '<li>포켓몬 카드 90장: 1단계 35장 · 2단계 30장 · 3단계 15장 · 희귀 5장 · 전설/환상 5장</li>' +
    '<li>트레이너 타일 4개 (진화한 이전 카드를 뒤집어 끼워 두는 곳)</li></ul>' +
    '<h3>세팅 — 인원별 토큰 수</h3>' +
    '<table><tr><th>인원</th><th>몬스터·슈퍼·하이퍼·힐·퀵볼</th><th>마스터볼</th><th>공개 카드</th></tr>' +
    '<tr><td>2명</td><td>각 4개 (각 3개씩 제거)</td><td>항상 5개</td><td>1~3단계 각 4장 + 희귀 5 + 전설·환상 5</td></tr>' +
    '<tr><td>3명</td><td>각 5개 (각 2개씩 제거)</td><td>항상 5개</td><td>같음</td></tr>' +
    '<tr><td>4명</td><td>각 7개</td><td>항상 5개</td><td>같음</td></tr></table>' +
    '<p>1~3단계 덱을 섞어 4장씩 펼치고, 희귀 5장과 전설·환상 5장을 모두 펼쳐 둡니다. 각자 트레이너 타일을 하나 고릅니다.</p>' +
    '<h3>차례에 할 수 있는 일 — 아래 중 정확히 1가지</h3><ol>' +
    '<li><b>서로 다른 볼 3개 받기</b>: 서로 다른 종류의 볼 토큰 3개를 가져옵니다. 남은 종류가 3종류보다 적으면 남은 종류만큼(2개 또는 1개) 가져옵니다. <b>마스터볼은 이 방법으로 받을 수 없습니다.</b></li>' +
    '<li><b>같은 색 2개 받기</b>: 공급처에 그 볼이 <b>4개 이상</b> 있을 때만 같은 종류 2개를 가져옵니다. 마스터볼은 불가.</li>' +
    '<li><b>예약 + 마스터볼 1개</b>: 펼쳐진 1~3단계 카드 1장(또는 1~3단계 덱 맨 위 뒷면 카드)을 손으로 가져오고 마스터볼 1개를 받습니다(최대 3장, 마스터볼이 없으면 예약만). <b>희귀·전설·환상 카드는 예약할 수 없습니다.</b> 예약 카드는 본인만 잡거나 진화에 쓸 수 있습니다.</li>' +
    '<li><b>포켓몬 잡기</b>: 펼쳐진 카드(희귀·전설·환상 포함)나 내 예약 카드 1장을 비용만큼 토큰을 내고 가져옵니다. 내 <b>보너스</b>만큼 그 색 토큰을 아끼고, <b>마스터볼은 어떤 색 토큰 대신</b> 쓸 수 있습니다(여러 개 가능). 단, <b>희귀·전설·환상 카드의 비용에 표시된 마스터볼은 반드시 마스터볼 토큰으로</b> 내야 하며 다른 토큰·보너스로 대신할 수 없습니다.</li></ol>' +
    '<h3>보너스</h3><p>잡은 포켓몬 카드 오른쪽 위의 볼이 <b>영구 보너스</b>가 되어, 앞으로 잡을 때 그 볼 토큰 1개만큼 아껴 줍니다. 일반 카드는 1개, <b>희귀·전설·환상 카드는 2개</b>의 보너스를 줍니다. 보너스는 쓰여도 없어지지 않습니다.</p>' +
    '<h3>토큰 보유 한도</h3><p>차례가 끝날 때 가진 토큰은 <b>마스터볼 포함 10개까지</b>. 넘으면 초과분을 공급처에 돌려놓습니다.</p>' +
    '<h3>진화 — 이 게임만의 규칙</h3><ul>' +
    '<li>진화는 행동이 아닙니다. <b>차례 끝에(토큰 한도 확인 후)</b> 조건을 만족한 포켓몬 <b>1마리</b>만 진화시킬 수 있습니다. 원하지 않으면 하지 않아도 됩니다.</li>' +
    '<li><b>1단계 → 2단계, 2단계 → 3단계</b>로만 진화합니다. 3단계·희귀·전설·환상은 진화하지 않습니다.</li>' +
    '<li>카드 윗부분에 적힌 <b>진화 조건</b>(볼 보너스의 종류와 개수)을 잡아 둔 카드들의 보너스로 채워야 합니다. <b>토큰은 세지 않으며</b>, 희귀·전설·환상 카드의 보너스는 2개로 셉니다. 보너스는 잡을 때 쓴 뒤에도 진화 조건에 그대로 셉니다.</li>' +
    '<li>진화시킬 포켓몬의 <b>다음 단계 카드가 테이블 중앙이나 내 예약 카드</b>에 있어야 합니다.</li>' +
    '<li>진화하면 다음 단계 카드를 가져와 이전 카드를 대신 놓고, <b>이전 카드는 트레이너 타일 아래 뒤집어</b> 둡니다(그 카드의 보너스·점수는 이제 없음). 중앙에서 가져왔으면 빈칸을 덱에서 새로 채웁니다.</li></ul>' +
    '<h3>게임 종료·승리</h3><p>차례가 끝날 때 누군가 <b>18점 이상</b>이면 종료가 예고되고, 라운드를 모든 플레이어가 같은 횟수의 차례를 마칠 때까지 마친 뒤 게임이 끝납니다. 점수가 가장 높은 사람이 승리. 동점이면 <b>진화를 더 많이 한 사람</b>(트레이너 타일 아래 카드가 많은 사람) → <b>자기 앞에 둔 포켓몬이 더 많은 사람</b> 순으로 승리합니다.</p>' +
    '<div class="note">이 앱은 실물 사진으로 옮긴 카드 90장의 점수·보너스·비용·진화 조건을 그대로 반영했습니다. 카드를 누르면 잡기/예약, 볼 칸을 누르면 받을 토큰을 고릅니다. 포켓몬 그림은 오프라인 스프라이트(assets/poke) 우선, 없으면 PokeAPI 스프라이트로 불러옵니다.</div>';

  /* ================= 마운트 ================= */
  function mount(container, opts) {
    injectCss();
    container.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'bg-pk-root';
    container.appendChild(root);
    els = { root: root, opts: opts || {} };
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    if (!S || S.screen === undefined) S = blankState();
    render();
    return {
      getState: function () { return S; },
      setState: function (st) { S = st; S.history = S.history || []; render(); },
      controller: { startGame: startGame, render: render }
    };
  }
  function newGame() { clearSaved(); S = blankState(); if (els && els.root) render(); }

  window.BG_GAMES['pokemon-splendor'] = {
    id: 'pokemon-splendor',
    title: '포켓몬 스플렌더',
    manual: MANUAL,
    mount: mount,
    newGame: newGame,
    _debug: { CARDS: CARDS, BY_LVL: BY_LVL, TRAINERS: TRAINERS }
  };
})();
