/* 보드게임 플레이 ④ 스플렌더 (Splendor) — 독립 게임 모듈
 * window.BG_GAMES.splendor = { title, manual, mount(container,{onHome,openManual}), newGame() }
 * 실물 덱(1단계 40 · 2단계 30 · 3단계 20) · 귀족 10종 · 보석 토큰 6종 기준.
 * 아이패드 가로 가용 높이 1180×690(상단 바 44 제외 646px) 스크롤 0.
 */
(function () {
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};

  /* ================= 데이터 ================= */
  var GEMS = ['white', 'blue', 'green', 'red', 'black'];
  var GEM_KO = { white: '다이아몬드', blue: '사파이어', green: '에메랄드', red: '루비', black: '오닉스', gold: '황금' };
  var GEM_STYLE = {
    white: { bg: '#f6f8fd', ring: '#93a0b4' },
    blue: { bg: '#2f6fe0', ring: '#1a469c' },
    green: { bg: '#1f9d63', ring: '#0e6a40' },
    red: { bg: '#d8394a', ring: '#8f1f2c' },
    black: { bg: '#2b303c', ring: '#0f1218' },
    gold: { bg: '#f2c230', ring: '#9a7208' }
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
  function costChips(cost, extra) {
    var h = '';
    GEMS.forEach(function (c) {
      if (cost[c] > 0) h += '<span class="sp-cost-chip' + (extra || '') + '"><b>' + cost[c] + '</b>' + gemSvg(c, 13) + '</span>';
    });
    return h;
  }

  /* ================= 스타일 ================= */
  var CSS = '' +
    '.bg-sp-root{position:absolute;inset:0;display:flex;flex-direction:column;padding:6px 8px 6px;gap:4px;overflow:hidden;color:#1c2740;font-family:inherit;}' +
    '.bg-sp-root *{box-sizing:border-box;}' +
    '.bg-sp-main{flex:1 1 auto;min-height:0;display:flex;gap:8px;}' +
    '.bg-sp-board{flex:0 0 580px;min-width:0;display:flex;flex-direction:column;gap:4px;min-height:0;}' +
    '.bg-sp-nobles{flex:0 0 56px;display:flex;gap:5px;align-items:stretch;}' +
    '.bg-sp-nobles .ntitle{flex:0 0 46px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10.5px;font-weight:900;color:#6b5a1e;background:#fff5d6;border:2px solid #e7c96a;border-radius:10px;line-height:1.15;text-align:center;}' +
    '.sp-noble{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:5px;padding:3px 6px;background:linear-gradient(180deg,#fffdf4,#fff3d0);border:2px solid #e2c266;border-radius:10px;box-shadow:0 2px 0 #d9b855;}' +
    '.sp-noble .np{flex:0 0 auto;font-size:18px;font-weight:900;color:#8a6408;line-height:1;}' +
    '.sp-noble .np small{display:block;font-size:9px;font-weight:800;color:#a8873a;}' +
    '.sp-noble .nreq{display:flex;flex-wrap:wrap;gap:2px 4px;align-items:center;}' +
    '.sp-noble .nreq span{display:inline-flex;align-items:center;gap:1px;font-size:11.5px;font-weight:900;color:#4a3d16;}' +
    '.sp-noble.qual{outline:3px solid #f2a900;outline-offset:-1px;}' +
    '.bg-sp-row{flex:0 0 170px;display:flex;gap:4px;align-items:stretch;min-height:0;}' +
    '.sp-deck{flex:0 0 66px;border-radius:10px;border:2px solid #23346b;background:linear-gradient(160deg,#2d4ea8,#162c68);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-shadow:0 3px 0 #0f1f4e;position:relative;}' +
    '.sp-deck .dl{font-size:17px;font-weight:900;line-height:1;}' +
    '.sp-deck .dc{font-size:11px;font-weight:800;opacity:.9;}' +
    '.sp-deck .dback{display:flex;gap:2px;margin-top:2px;}' +
    '.sp-deck .dback i{display:block;width:7px;height:7px;border-radius:2px;background:#f2c230;}' +
    '.sp-deck:disabled{opacity:.45;}' +
    '.sp-card{flex:0 0 122px;width:122px;height:170px;border-radius:11px;position:relative;overflow:hidden;display:flex;flex-direction:column;text-align:left;border:2px solid #c6cfdf;background:#fff;box-shadow:0 3px 0 rgba(20,30,60,.25);padding:0;}' +
    '.sp-card.empty{background:repeating-linear-gradient(135deg,#e9eef7 0 8px,#f6f8fc 8px 16px);border:2px dashed #c3cde0;box-shadow:none;}' +
    '.sp-card .ctop{height:38px;display:flex;align-items:center;justify-content:space-between;padding:2px 6px 0;flex:0 0 auto;}' +
    '.sp-card .cpts{font-size:26px;font-weight:900;line-height:1;text-shadow:0 1px 0 rgba(255,255,255,.7);}' +
    '.sp-card .cgem-top{display:flex;align-items:center;justify-content:center;}' +
    '.sp-card .cart{flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:0;opacity:.95;}' +
    '.sp-card .ccost{position:absolute;left:0;bottom:0;background:rgba(255,255,255,.88);border-top-right-radius:10px;padding:3px 5px 3px 4px;display:flex;flex-direction:column;gap:1px;border-top:1.5px solid rgba(255,255,255,.9);border-right:1.5px solid rgba(255,255,255,.9);}' +
    '.sp-cost-chip{display:inline-flex;align-items:center;gap:2px;font-size:13px;font-weight:900;line-height:1;}' +
    '.sp-card .cname{position:absolute;right:3px;bottom:3px;font-size:8.5px;font-weight:800;color:rgba(30,40,70,.55);}' +
    '.sp-card.sel{outline:3px solid #ff9d00;outline-offset:-1px;transform:translateY(-2px);}' +
    '.sp-card.affordable{box-shadow:0 0 0 2px #38b46b, 0 3px 0 rgba(20,30,60,.25);}' +
    '.sp-card:active{transform:scale(.97);}' +
    '.bg-sp-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:5px;min-height:0;}' +
    '.bg-sp-bank{flex:0 0 84px;display:flex;gap:4px;padding:5px 5px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;}' +
    '.sp-pile{flex:1 1 0;min-width:0;border-radius:10px;border:2px solid #e1e7f2;background:#f7f9fd;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;position:relative;padding-top:2px;}' +
    '.sp-pile .pname{font-size:9.5px;font-weight:800;color:#6b7a94;line-height:1;}' +
    '.sp-pile .pcnt{font-size:19px;font-weight:900;line-height:1;}' +
    '.sp-pile .pick{position:absolute;top:-4px;right:-2px;background:#ff8a00;color:#fff;font-size:11px;font-weight:900;border-radius:999px;padding:1px 6px;box-shadow:0 2px 4px rgba(0,0,0,.25);}' +
    '.sp-pile.on{border-color:#ff9d00;background:#fff4e0;box-shadow:0 0 0 2px #ffcf80 inset;}' +
    '.sp-pile:disabled{opacity:.4;}' +
    '.bg-sp-players{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:5px;}' +
    '.bg-sp-players.n2{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);}' +
    '.sp-player{min-width:0;min-height:0;display:flex;flex-direction:column;background:#fff;border:2px solid #dbe3f0;border-radius:12px;padding:3px 5px 4px;gap:2px;overflow:hidden;position:relative;}' +
    '.sp-player.cur{border-color:#2a63e0;box-shadow:0 0 0 2px rgba(42,99,224,.22),0 2px 0 #b9c9ee;background:linear-gradient(180deg,#f4f8ff,#fff);}' +
    '.sp-player .phd{flex:0 0 22px;display:flex;align-items:center;gap:4px;min-width:0;}' +
    '.sp-player .pdot{flex:0 0 10px;height:10px;border-radius:50%;}' +
    '.sp-player .pname{flex:1 1 auto;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.sp-player .pscore{flex:0 0 auto;font-size:15px;font-weight:900;color:#fff;background:linear-gradient(180deg,#2a63e0,#1b46b0);border-radius:999px;padding:1px 8px;line-height:1.25;}' +
    '.sp-player .pscore.win{background:linear-gradient(180deg,#f2a900,#d18100);}' +
    '.sp-player .prow{flex:0 0 21px;display:flex;align-items:center;gap:3px;min-width:0;}' +
    '.sp-player .tokchip{display:inline-flex;align-items:center;gap:1px;font-size:11px;font-weight:900;border-radius:7px;padding:0 3px;height:19px;background:#f3f6fb;border:1px solid #e0e6f1;min-width:0;}' +
    '.sp-player .tokchip.zero{opacity:.32;}' +
    '.sp-player .tokchip.ret{border-color:#ff8a00;background:#fff3e0;cursor:pointer;}' +
    '.sp-player .bchip{display:inline-flex;align-items:center;gap:1px;font-size:11px;font-weight:900;height:19px;border-radius:7px;padding:0 3px;background:#eef3fc;}' +
    '.sp-player .bchip.zero{opacity:.35;}' +
    '.sp-player .pbody{flex:1 1 auto;min-height:0;display:flex;gap:3px;}' +
    '.sp-player .stacks{flex:1 1 auto;min-width:0;min-height:0;display:flex;gap:2px;align-items:flex-end;overflow:hidden;}' +
    '.sp-stack{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;}' +
    '.sp-band{height:15px;margin-top:-2px;border-radius:3px;display:flex;align-items:center;justify-content:space-between;padding:0 2px;font-size:9px;font-weight:900;line-height:1;border:1px solid rgba(255,255,255,.75);box-shadow:0 1px 0 rgba(0,0,0,.18);}' +
    '.sp-band:first-child{margin-top:0;}' +
    '.sp-band .bp{color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.35);}' +
    '.sp-band.light{color:#2a3448;}' +
    '.sp-band.light .bp{color:#2a3448;text-shadow:none;}' +
    '.sp-player .pres{flex:0 0 auto;display:flex;align-items:center;gap:3px;min-height:24px;}' +
    '.sp-player .pres .plabel{font-size:9px;font-weight:900;color:#7b8aa4;flex:0 0 auto;}' +
    '.sp-res{width:30px;height:24px;border-radius:5px;border:1.5px solid #c9d4e6;background:#fff;display:flex;align-items:center;justify-content:center;gap:1px;font-size:11px;font-weight:900;padding:0;}' +
    '.sp-res.sel{outline:2px solid #ff9d00;}' +
    '.bg-sp-bar{flex:0 0 44px;display:flex;align-items:center;gap:6px;padding:0 8px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;min-width:0;}' +
    '.bg-sp-bar .who{flex:0 0 auto;font-size:13px;font-weight:900;display:flex;align-items:center;gap:5px;white-space:nowrap;}' +
    '.bg-sp-bar .who .wdot{width:11px;height:11px;border-radius:50%;}' +
    '.bg-sp-bar .msg{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:800;color:#40506c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.bg-sp-bar .btns{flex:0 0 auto;display:flex;align-items:center;gap:5px;}' +
    '.sp-btn{height:32px;padding:0 12px;border-radius:10px;font-weight:900;font-size:13px;background:#eef3fc;color:#1c2a48;border:2px solid #cfd9ec;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}' +
    '.sp-btn.primary{background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;border-color:#16388f;}' +
    '.sp-btn.gold{background:linear-gradient(180deg,#f2b640,#dd8f00);color:#3d2600;border-color:#b97800;}' +
    '.sp-btn.small{height:28px;padding:0 9px;font-size:12px;}' +
    '.sp-btn:disabled{opacity:.4;}' +
    '.sp-toast{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);background:rgba(20,30,60,.92);color:#fff;font-size:13px;font-weight:800;padding:7px 14px;border-radius:999px;pointer-events:none;z-index:30;}' +
    '.sp-overlay{position:absolute;inset:0;background:rgba(12,20,44,.55);z-index:40;display:flex;align-items:center;justify-content:center;padding:14px;}' +
    '.sp-modal{background:#fff;border-radius:16px;padding:12px 16px;max-width:640px;width:100%;max-height:100%;overflow:auto;box-shadow:0 18px 44px rgba(0,0,0,.35);}' +
    '.sp-modal h3{margin:0 0 6px;font-size:17px;color:#16327a;}' +
    '.sp-modal p{margin:4px 0;font-size:13px;color:#40506c;font-weight:700;}' +
    '.sp-rank{display:flex;flex-direction:column;gap:5px;margin:8px 0;}' +
    '.sp-rank .rk{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;border:2px solid #e1e7f2;background:#f8faff;font-weight:800;font-size:14px;}' +
    '.sp-rank .rk.first{border-color:#f2b640;background:#fff7e0;}' +
    '.sp-rank .rk .rs{margin-left:auto;font-size:18px;font-weight:900;color:#16327a;}' +
    '.sp-noble-pick{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;}' +
    '.sp-setup{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;background:radial-gradient(circle at 50% 20%,#fff8e8,#eef2f8 70%);}' +
    '.sp-setup-box{width:640px;max-width:100%;background:#fff;border-radius:18px;border:2px solid #e2e8f4;box-shadow:0 12px 30px rgba(27,45,95,.16);padding:14px 20px 14px;display:flex;flex-direction:column;gap:8px;}' +
    '.sp-setup-box h2{margin:0;font-size:22px;color:#16327a;display:flex;align-items:center;gap:8px;}' +
    '.sp-setup-box .sub{font-size:12px;color:#6b7a94;font-weight:800;}' +
    '.sp-setup-row{display:flex;align-items:center;gap:8px;}' +
    '.sp-setup-row .lab{flex:0 0 62px;font-size:13px;font-weight:900;color:#40506c;}' +
    '.sp-chipbtn{height:42px;padding:0 16px;border-radius:12px;border:2px solid #cfd9ec;background:#f4f7fd;font-size:14.5px;font-weight:900;}' +
    '.sp-chipbtn.on{background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;border-color:#16388f;}' +
    '.sp-name-input{flex:1 1 0;min-width:0;height:38px;border-radius:10px;border:2px solid #cfd9ec;padding:0 8px;font-size:13.5px;font-weight:800;font-family:inherit;color:#1c2740;background:#fff;}' +
    '.sp-setup-note{font-size:12px;color:#5a6a85;font-weight:700;line-height:1.5;background:#f3f7ff;border:1px solid #d6e3fb;border-radius:10px;padding:6px 10px;}' +
    '.sp-setup-actions{display:flex;gap:8px;align-items:center;margin-top:2px;}' +
    '.sp-bigbtn{height:46px;padding:0 22px;border-radius:13px;font-size:16px;font-weight:900;border:2px solid #16388f;background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;box-shadow:0 3px 0 #12307e;}' +
    '.sp-bigbtn.ghost{background:#eef3fc;color:#1c2a48;border-color:#cfd9ec;box-shadow:0 3px 0 #d8e0ee;}';

  function injectCss() {
    if (document.getElementById('bg-splendor-style')) return;
    var st = document.createElement('style');
    st.id = 'bg-splendor-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ================= 상태 ================= */
  var SAVE_KEY = 'bgplay-splendor-v1';
  var S = null;
  var els = null;       // {root, opts}
  var toastTimer = null;

  function blankState() {
    return {
      screen: 'setup', n: 3, names: ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'],
      seed: 0,
      players: [], bank: null, decks: null, open: null, nobles: [], cur: 0,
      stage: 'action', pending: null, sel: null, msg: null, toastMsg: null,
      endTrigger: null, nobleChoices: null, rank: null, turn: 1,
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
        name: (names && names[i]) || ('플레이어 ' + (i + 1)),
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
    S.history.push(copy);
    if (S.history.length > 40) S.history.shift();
  }
  function undo() {
    if (!S || !S.history || !S.history.length) { toast('되돌릴 수 있는 동작이 없어요'); return; }
    var prev = S.history.pop();
    var hist = S.history;
    S = prev;
    S.history = hist;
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

  function clickPile(color) {
    if (S.stage !== 'action') return;
    if (color === 'gold') { toast('황금 토큰은 카드를 예약할 때만 받을 수 있어요'); return; }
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
    } else { // cur === 1
      if (count === 1 && S.bank[color] >= 4) { p.mode = 'double'; p.picks = {}; p.picks[color] = 2; }
      else { delete p.picks[color]; }
    }
    S.pending = Object.keys(p.picks).length ? p : null;
    render();
  }

  function confirmTake() {
    if (!pendingValid()) return;
    snapshot();
    var p = curPlayer(), pk = S.pending;
    GEMS.forEach(function (c) {
      var n = pk.picks[c] || 0;
      if (n) { S.bank[c] -= n; p.tokens[c] += n; }
    });
    S.pending = null;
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
    snapshot();
    var id;
    if (sel.where === 'open') {
      id = S.open[sel.tier][sel.idx];
      if (!id) return;
      S.open[sel.tier][sel.idx] = drawDeck(sel.tier);
    } else return;
    p.reserved.push(id);
    var gotGold = false;
    if (S.bank.gold > 0) { S.bank.gold--; p.tokens.gold++; gotGold = true; }
    S.sel = null;
    S.msg = '카드를 예약하고 황금 토큰' + (gotGold ? ' 1개를 받았어요' : '은 없어요(황금 소진)');
    afterAction(true);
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
    afterAction(true);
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
    afterAction(true);
  }

  function afterAction(isAfterBuy) {
    S.pending = null; S.sel = null;
    var p = curPlayer();
    if (totalTokens(p) > 10) { S.stage = 'discard'; render(); return; }
    afterDiscard();
  }

  function afterDiscard() {
    var p = curPlayer();
    var quals = S.nobles.filter(function (nid) { return nobleQual(p, NOBLES.filter(function (n) { return n.id === nid; })[0]); });
    if (quals.length === 1) {
      grantNoble(quals[0]);
      S.msg = '귀족이 방문했어요! +3점';
      finishTurnStage();
    } else if (quals.length > 1) {
      S.nobleChoices = quals;
      S.stage = 'noble';
      render();
    } else finishTurnStage();
  }
  function nobleById(id) { for (var i = 0; i < NOBLES.length; i++) if (NOBLES[i].id === id) return NOBLES[i]; return null; }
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
    if (totalTokens(p) <= 10) { afterDiscard(); return; }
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
    S.cur = next; S.stage = 'action'; S.pending = null; S.sel = null; S.nobleChoices = null;
    S.turn++;
    S.msg = S.players[S.cur].name + ' 차례 — 행동 하나를 선택하세요';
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
    if (S.screen === 'setup') { root.innerHTML = renderSetup(); return; }
    if (S.stage === 'over' && !S.rank) computeRank();
    root.innerHTML = renderPlay();
  }

  function renderSetup() {
    var saved = loadSaved();
    var n = S.n;
    var h = '<div class="sp-setup"><div class="sp-setup-box">' +
      '<h2>💎 스플렌더 <span class="sub">Splendor · 2~4명 · 15점</span></h2>' +
      '<div class="sp-setup-row"><div class="lab">인원</div>';
    [2, 3, 4].forEach(function (k) {
      h += '<button class="sp-chipbtn' + (n === k ? ' on' : '') + '" data-act="setN" data-n="' + k + '">' + k + '명</button>';
    });
    h += '<span class="sub" style="margin-left:6px">보석 각 ' + (n === 2 ? 4 : n === 3 ? 5 : 7) + '개 · 황금 5 · 귀족 ' + (n === 2 ? 3 : n === 3 ? 4 : 5) + '장</span></div>';
    h += '<div class="sp-setup-row"><div class="lab">이름</div>';
    for (var i = 0; i < n; i++) {
      h += '<input class="sp-name-input" data-name="' + i + '" maxlength="12" value="' + esc(S.names[i]) + '" placeholder="플레이어 ' + (i + 1) + '">';
    }
    h += '</div>';
    h += '<div class="sp-setup-note">차례마다 <b>행동 1가지</b>: ① 서로 다른 보석 3개 받기 ② 같은 색 2개 받기(공급처 4개 이상) ③ 카드 예약 + 황금 1개 ④ 카드 구매(보너스 할인).<br>차례 끝에 토큰 10개까지 · 귀족 자동 방문 · <b>15점</b> 달성 시 그 라운드를 마치고 종료!</div>';
    h += '<div class="sp-setup-actions"><button class="sp-bigbtn" data-act="start">게임 시작</button>';
    if (saved) h += '<button class="sp-bigbtn ghost" data-act="resume">이어하기 (' + saved.n + '명 · ' + saved.turn + '턴)</button>';
    h += '<button class="sp-bigbtn ghost" data-act="manual" style="margin-left:auto">📖 규칙 보기</button></div>';
    h += '</div></div>';
    return h;
  }

  function cardHtml(card, cls, extraAttr) {
    if (!card) return '<button class="sp-card empty" disabled aria-label="빈 자리"></button>';
    var st = GEM_STYLE[card.bonus];
    var bodyBg = card.bonus === 'white' ? 'linear-gradient(160deg,#ffffff 0%,#e9eef7 100%)'
      : card.bonus === 'blue' ? 'linear-gradient(160deg,#eaf1ff 0%,#c9dcff 100%)'
      : card.bonus === 'green' ? 'linear-gradient(160deg,#eafaf1 0%,#c3ecd7 100%)'
      : card.bonus === 'red' ? 'linear-gradient(160deg,#fff0f1 0%,#ffd3d8 100%)'
      : 'linear-gradient(160deg,#eef0f6 0%,#c8cdd9 100%)';
    var topBg = card.bonus === 'white' ? '#dfe6f2' : st.bg;
    var h = '<button class="sp-card ' + (cls || '') + '" style="background:' + bodyBg + '" ' + (extraAttr || '') + '>' +
      '<div class="ctop" style="background:' + topBg + '">' +
      '<span class="cpts" style="color:' + (card.bonus === 'white' ? '#2a3448' : '#fff') + '">' + (card.pv > 0 ? card.pv : '') + '</span>' +
      '<span class="cgem-top">' + gemSvg(card.bonus, 26) + '</span></div>' +
      '<div class="cart">' + gemSvg(card.bonus, 52) + '</div>' +
      '<div class="ccost">' + costChips(card.cost) + '</div>' +
      '</button>';
    return h;
  }

  function renderPlay() {
    var p = curPlayer();
    var bonus = bonusOf(p);
    var h = '<div class="bg-sp-main">';

    /* ---- 왼쪽: 귀족 + 카드 3줄 ---- */
    h += '<div class="bg-sp-board">';
    h += '<div class="bg-sp-nobles"><div class="ntitle">👑<br>귀족</div>';
    S.nobles.forEach(function (nid) {
      var n = nobleById(nid);
      var q = nobleQual(p, n);
      h += '<div class="sp-noble' + (q ? ' qual' : '') + '" data-noble="' + nid + '">' +
        '<div class="np">3<small>점</small></div><div class="nreq">' +
        GEMS.filter(function (c) { return n.req[c] > 0; }).map(function (c) {
          return '<span>' + n.req[c] + gemSvg(c, 14) + '</span>';
        }).join('') + '</div></div>';
    });
    h += '</div>';

    [3, 2, 1].forEach(function (lvl) {
      h += '<div class="bg-sp-row" data-tier="' + lvl + '">';
      h += '<button class="sp-deck" data-act="reserveDeck" data-tier="' + lvl + '"' + (S.decks[lvl].length ? '' : ' disabled') + ' title="덱 맨 위 카드 예약(뒷면)">' +
        '<span class="dl">' + lvl + '단계</span><span class="dc">' + S.decks[lvl].length + '장</span>' +
        '<span class="dback">' + new Array(lvl + 1).join('<i></i>') + '</span></button>';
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

    /* ---- 오른쪽: 공급처 + 플레이어 ---- */
    h += '<div class="bg-sp-side"><div class="bg-sp-bank">';
    ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
      var pk = S.pending && S.pending.picks[c] ? S.pending.picks[c] : 0;
      var dis = (S.stage !== 'action') || S.bank[c] <= 0 || c === 'gold';
      h += '<button class="sp-pile' + (pk ? ' on' : '') + '" data-act="pile" data-color="' + c + '"' + (dis ? ' disabled' : '') + '>' +
        (pk ? '<span class="pick">' + pk + '</span>' : '') +
        gemSvg(c, 30) + '<span class="pname">' + GEM_KO[c] + '</span><span class="pcnt">' + S.bank[c] + '</span></button>';
    });
    h += '</div>';

    h += '<div class="bg-sp-players' + (S.n === 2 ? ' n2' : '') + '">';
    S.players.forEach(function (pl, pi) {
      var isCur = pi === S.cur;
      var bn = bonusOf(pl);
      var sc = scoreOf(pl);
      var tt = totalTokens(pl);
      h += '<div class="sp-player' + (isCur ? ' cur' : '') + '" data-player="' + pi + '">';
      h += '<div class="phd"><span class="pdot" style="background:' + PLAYER_HUES[pi] + '"></span>' +
        '<span class="pname">' + esc(pl.name) + (isCur ? ' <span style="color:#2a63e0">●</span>' : '') + '</span>' +
        '<span class="pscore' + (sc >= 15 ? ' win' : '') + '" data-score="' + pi + '">' + sc + '점</span></div>';
      /* 보석 토큰 */
      h += '<div class="prow">';
      ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
        var n = pl.tokens[c];
        var canRet = isCur && S.stage === 'discard' && n > 0;
        h += '<span class="tokchip' + (n ? '' : ' zero') + (canRet ? ' ret' : '') + '"' + (canRet ? ' data-act="ret" data-color="' + c + '"' : '') + ' data-tok="' + pi + '-' + c + '">' + gemSvg(c, 13) + n + '</span>';
      });
      h += '</div>';
      /* 보너스 */
      h += '<div class="prow">';
      GEMS.forEach(function (c) {
        var n = bn[c];
        h += '<span class="bchip' + (n ? '' : ' zero') + '" data-bonus="' + pi + '-' + c + '">' + gemSvg(c, 13) + n + '</span>';
      });
      h += '<span class="bchip" style="margin-left:auto">👑' + pl.nobles.length + '</span></div>';
      /* 쌓인 카드 (위쪽 띠만 보이게 세로로 겹침) */
      h += '<div class="pbody"><div class="stacks">';
      GEMS.forEach(function (c) {
        var list = pl.cards.filter(function (id) { return CARDS[id].bonus === c; });
        h += '<div class="sp-stack">';
        var shown = list.slice(-9);
        if (list.length > 9) h += '<div style="font-size:8.5px;font-weight:900;color:#7b8aa4;text-align:center">+' + (list.length - 9) + '</div>';
        shown.forEach(function (id) {
          var cd = CARDS[id];
          var light = (c === 'white');
          var bg = c === 'white' ? '#e8edf6' : GEM_STYLE[c].bg;
          h += '<div class="sp-band' + (light ? ' light' : '') + '" style="background:' + bg + '" data-card="' + id + '">' +
            '<span class="bp">' + (cd.pv > 0 ? cd.pv : '') + '</span>' + gemSvg(c, 10) + '</div>';
        });
        h += '</div>';
      });
      h += '</div></div>';
      /* 예약 카드 */
      h += '<div class="pres"><span class="plabel">예약</span>';
      if (!pl.reserved.length) h += '<span style="font-size:10px;color:#9aa7bd;font-weight:800">없음</span>';
      pl.reserved.forEach(function (id, ri) {
        var cd = CARDS[id];
        var selCls = (S.sel && S.sel.where === 'reserved' && S.sel.pid === pi && S.sel.idx === ri) ? ' sel' : '';
        var clickable = isCur && S.stage === 'action';
        h += '<button class="sp-res' + selCls + '" style="border-top:5px solid ' + GEM_STYLE[cd.bonus].bg + '"' +
          (clickable ? ' data-act="pickCard" data-where="reserved" data-pid="' + pi + '" data-idx="' + ri + '"' : ' disabled') + ' title="' + cd.lvl + '단계 카드">' +
          (cd.pv > 0 ? cd.pv : '') + gemSvg(cd.bonus, 11) + '</button>';
      });
      h += '</div></div>';
    });
    h += '</div></div></div>';

    /* ---- 하단 바 ---- */
    h += renderBar();
    /* ---- 오버레이 ---- */
    if (S.stage === 'noble' && S.nobleChoices) h += renderNoblePick();
    if (S.stage === 'over' && S.rank) h += renderOver();
    if (S.toastMsg) h += '<div class="sp-toast">' + esc(S.toastMsg) + '</div>';
    return h;
  }

  function renderBar() {
    var p = curPlayer();
    var h = '<div class="bg-sp-bar">';
    h += '<div class="who"><span class="wdot" style="background:' + PLAYER_HUES[S.cur] + '"></span>' + esc(p.name) + ' 차례</div>';
    var msg = '', btns = '';
    if (S.stage === 'action') {
      if (S.pending) {
        var colors = GEMS.filter(function (c) { return (S.pending.picks[c] || 0) > 0; });
        var tot = 0; colors.forEach(function (c) { tot += S.pending.picks[c]; });
        var avail = GEMS.filter(function (c) { return S.bank[c] >= 1; }).length;
        var need = Math.min(3, avail);
        msg = (S.pending.mode === 'double' ? '같은 색 2개: ' : '서로 다른 보석: ') +
          colors.map(function (c) { return GEM_KO[c] + '×' + S.pending.picks[c]; }).join(' ') +
          (S.pending.mode === 'double' ? ' (공급처 4개 이상 확인)' : ' (' + tot + '/' + need + ')');
        btns += '<button class="sp-btn primary" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>받기</button>';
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
          btns += '<button class="sp-btn" data-act="selNone">닫기</button>';
        }
      } else {
        msg = S.msg || '행동을 선택하세요 — 보석 받기 / 카드 예약 / 카드 구매';
        btns += '<span style="font-size:11.5px;font-weight:800;color:#7b8aa4">토큰 ' + totalTokens(p) + '/10</span>';
      }
    } else if (S.stage === 'discard') {
      var over = totalTokens(p) - 10;
      msg = '토큰이 10개를 넘었어요 — 내 토큰 칸을 눌러 ' + over + '개를 반납하세요 (지금 ' + totalTokens(p) + '개)';
    } else if (S.stage === 'noble') {
      msg = '귀족이 방문할 수 있어요 — 받을 귀족을 골라 주세요';
    } else if (S.stage === 'end') {
      msg = S.msg || '차례를 마쳤어요';
      btns += '<button class="sp-btn primary" data-act="endTurn">턴 종료 ➜</button>';
    } else if (S.stage === 'over') {
      msg = '게임 종료!';
    }
    if (S.stage !== 'over') btns += '<button class="sp-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>';
    h += '<div class="msg">' + esc(msg) + '</div><div class="btns">' + btns + '</div>';
    h += '</div>';
    return h;
  }

  function nobleHtml(n) {
    return '<div class="sp-noble"><div class="np">3<small>점</small></div><div class="nreq">' +
      GEMS.filter(function (c) { return n.req[c] > 0; }).map(function (c) { return '<span>' + n.req[c] + gemSvg(c, 14) + '</span>'; }).join('') + '</div></div>';
  }

  function renderNoblePick() {
    var h = '<div class="sp-overlay"><div class="sp-modal"><h3>👑 귀족 방문 — 한 명만 골라요</h3>' +
      '<p>조건을 충족한 귀족이 여러 명이에요. 이번 차례에는 하나만 방문합니다.</p><div class="sp-noble-pick">';
    S.nobleChoices.forEach(function (nid) {
      h += '<button data-act="chooseNoble" data-noble="' + nid + '" style="display:flex;align-items:center;gap:6px;background:#fffdf4;border:2px solid #e2c266;border-radius:12px;padding:6px 10px">' +
        nobleHtml(nobleById(nid)) + '<b style="color:#8a6408">방문 받기</b></button>';
    });
    h += '</div></div></div>';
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
    h += '</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="sp-btn primary" data-act="again">🔄 다시 하기</button>' +
      '<button class="sp-btn" data-act="home">🏠 홈으로</button></div></div></div>';
    return h;
  }

  /* ================= 이벤트 ================= */
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-act');
    if (act === 'setN') { S.n = parseInt(el.getAttribute('data-n'), 10); render(); return; }
    if (act === 'start') { clearSaved(); startGame(S.n, S.names.slice(0, S.n), (Date.now() % 2147483647)); return; }
    if (act === 'resume') { var sv = loadSaved(); if (sv) { S = sv; S.history = S.history || []; if (!S.history.length) S.history = []; render(); } return; }
    if (act === 'manual') { if (els.opts && typeof els.opts.openManual === 'function') els.opts.openManual(); return; }
    if (act === 'again') { clearSaved(); S.screen = 'setup'; render(); return; }
    if (act === 'home') { clearSaved(); if (els.opts && typeof els.opts.onHome === 'function') els.opts.onHome(); return; }
    if (!S || S.screen !== 'play') return;
    if (act === 'pile') { clickPile(el.getAttribute('data-color')); return; }
    if (act === 'take') { confirmTake(); return; }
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
    '<h3>토큰 보유 한도</h3><p>차례가 끝날 때 손에 든 토큰은 <b>황금을 포함해 10개까지</b>만 가질 수 있습니다. 넘으면 초과분을 공급처에 돌려놓습니다. (차례 중간에는 10개를 넘어도 됩니다.)</p>' +
    '<h3>귀족 방문</h3><p>차례가 끝날 때 내가 보유한 <b>보너스</b>가 귀족 타일의 조건을 모두 충족하면 귀족이 반드시 방문합니다(거절 불가). 한 차례에 귀족은 한 명만 방문하며, 여러 명이 조건을 충족하면 그중 하나를 고릅니다. 귀족은 <b>3점</b>이고, 귀족이 방문해도 다음 차례가 아니라 <b>그 차례의 끝</b>에 처리합니다.</p>' +
    '<h3>게임 종료·승리</h3><p>누군가 <b>15점 이상</b>이 되면 게임 종료가 예고됩니다. 이미 시작된 라운드를 모든 플레이어가 같은 횟수의 차례를 마칠 때까지 계속한 뒤 게임이 끝납니다. 점수가 가장 높은 사람이 승리하고, <b>동점이면 구매한 개발 카드 수가 적은 사람</b>이 승리합니다.</p>' +
    '<div class="note">이 앱은 실물 덱(1단계 40·2단계 30·3단계 20장, 귀족 10종)을 그대로 반영했습니다. 화면에서 카드를 누르면 구매/예약을 고를 수 있고, 보석 칸을 누르면 받을 토큰을 고릅니다.</div>';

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
    else S = blankState();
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
    _debug: { CARDS: CARDS, NOBLES: NOBLES }
  };
})();
