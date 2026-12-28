/* ============================================================================
   보드게임 플레이 — ② 커피 러시 : 겨울 (coffee-rush)
   ----------------------------------------------------------------------------
   독립 모듈: window.BG_GAMES['coffee-rush'] = { title, manual, mount, newGame, unmount }
   규칙 기준: 《커피 러시 : 겨울》 규칙서 1~12쪽 (특히 6쪽 겨울 점수, 7쪽 업그레이드 6종, 11쪽 2인 전용 규칙)
   주문 카드 90장: 실물 사진 4장(스페셜티 40장 + 일반 50장) 전사. 아이스 카페 마로치노 2장 포함.
   화면: 아이패드 가로 가용 높이 1180×690 (앱 상단 바 44px 포함) · 스크롤 0
   ========================================================================== */
(function () {
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};
  if (window.BG_GAMES['coffee-rush']) return;

  /* ------------------------------------------------------------------ *
   *  1. 데이터
   * ------------------------------------------------------------------ */

  // 재료 8종 (스페셜티 = 과일 · 초콜릿 · 물 · 찻잎 → 금띠 타일)
  var ING = {
    bean:  { name: '커피콩', spec: false, ring: '#7A4A26', ringBg: '#F1DFC9' },
    milk:  { name: '우유',   spec: false, ring: '#8D97A3', ringBg: '#F6F1E7' },
    steam: { name: '스팀',   spec: false, ring: '#D65A4A', ringBg: '#FCE5DF' },
    ice:   { name: '얼음',   spec: false, ring: '#5AA7D6', ringBg: '#E0F1FB' },
    fruit: { name: '과일',   spec: true,  ring: '#E8862A', ringBg: '#FDE9D0' },
    water: { name: '물',     spec: true,  ring: '#3B7FC8', ringBg: '#DFEAF9' },
    tea:   { name: '찻잎',   spec: true,  ring: '#4C8B3B', ringBg: '#E4F1DC' },
    choc:  { name: '초콜릿', spec: true,  ring: '#6E4527', ringBg: '#ECDAC3' }
  };
  var ING_ORDER = ['bean', 'milk', 'steam', 'ice', 'fruit', 'water', 'tea', 'choc'];
  var SPEC_INGS = ['fruit', 'choc', 'water', 'tea'];
  var BASIC_TILES = ['bean', 'bean', 'bean', 'ice', 'ice', 'ice', 'steam', 'steam', 'steam', 'milk', 'milk', 'milk'];

  // 규칙서 2쪽 기본 재료판 배치 (4×4)
  //  [얼음][과일*][스팀][커피콩]
  //  [커피콩][우유][얼음][물*]
  //  [찻잎*][스팀][우유][커피콩]
  //  [우유][얼음][초콜릿*][스팀]      (* = 금띠 스페셜티 타일)
  var DEFAULT_BOARD = [
    ['ice', 'fruit', 'steam', 'bean'],
    ['bean', 'milk', 'ice', 'water'],
    ['tea', 'steam', 'milk', 'bean'],
    ['milk', 'ice', 'choc', 'steam']
  ];
  // 재료판 눈송이 칸 (랜덤 4×4에서 금띠 스페셜티 타일 4장이 가는 자리 — 규칙서 10쪽)
  var SNOW_CELLS = [[0, 1], [1, 3], [2, 0], [3, 2]];
  function isSnow(r, c) { return (r === 0 && c === 1) || (r === 1 && c === 3) || (r === 2 && c === 0) || (r === 3 && c === 2); }
  function isCorner(r, c) { return (r === 0 || r === 3) && (c === 0 || c === 3); }

  // 주문 카드 90장 — 실물 사진 전사 (name: 카드에 적힌 이름, recipe: 위→아래 순, n: 장수, sp: SPECIALTY MENU 금띠)
  var ORDER_TYPES = [
    /* ── 스페셜티 메뉴 (SPECIALTY MENU) 40장 ── */
    { id: 'iced_green_tea',        name: '아이스 녹차',            en: 'Iced Green Tea',           recipe: ['tea', 'water', 'ice'],           n: 2, sp: true },
    { id: 'iced_black_tea',        name: '아이스 홍차',            en: 'Iced Black Tea',           recipe: ['tea', 'water', 'ice'],           n: 2, sp: true },
    { id: 'iced_yuja_tea',         name: '아이스 유자차',          en: 'Iced Yuja Tea',            recipe: ['fruit', 'water', 'ice'],         n: 2, sp: true },
    { id: 'affogato',              name: '아포가토',               en: 'Affogato',                 recipe: ['bean', 'steam', 'milk', 'ice'],  n: 4, sp: true },
    { id: 'caffe_marocchino',      name: '카페 마로치노',          en: 'Caffe Marocchino',         recipe: ['bean', 'choc', 'milk', 'steam'], n: 2, sp: true },
    { id: 'iced_caffe_mocha',      name: '아이스 카페 모카',       en: 'Iced Caffe Mocha',         recipe: ['bean', 'choc', 'milk', 'ice'],   n: 2, sp: true },
    { id: 'punch',                 name: '펀치',                   en: 'Punch',                    recipe: ['fruit', 'tea', 'ice'],           n: 2, sp: true },
    { id: 'iced_grapefruit_tea',   name: '아이스 자몽차',          en: 'Iced Grapefruit Tea',      recipe: ['fruit', 'water', 'ice'],         n: 2, sp: true },
    { id: 'iced_caffe_marocchino', name: '아이스 카페 마로치노',   en: 'Iced Caffe Marocchino',    recipe: ['bean', 'choc', 'milk', 'ice'],   n: 2, sp: true },
    { id: 'green_tea',             name: '녹차',                   en: 'Green Tea',                recipe: ['tea', 'water', 'steam'],         n: 2, sp: true },
    { id: 'caffe_mocha',           name: '카페 모카',              en: 'Caffe Mocha',              recipe: ['bean', 'choc', 'milk', 'steam'], n: 2, sp: true },
    { id: 'bicerin',               name: '비체린',                 en: 'Bicerin',                  recipe: ['bean', 'choc', 'milk', 'steam'], n: 2, sp: true },
    { id: 'yuja_tea',              name: '유자차',                 en: 'Yuja Tea',                 recipe: ['fruit', 'water', 'steam'],       n: 2, sp: true },
    { id: 'black_tea',             name: '홍차',                   en: 'Black Tea',                recipe: ['tea', 'water', 'steam'],         n: 2, sp: true },
    { id: 'grapefruit_tea',        name: '자몽차',                 en: 'Grapefruit Tea',           recipe: ['fruit', 'water', 'steam'],       n: 2, sp: true },
    { id: 'vin_chaud',             name: '빈스',                   en: 'Vin Chaud',                recipe: ['fruit', 'tea', 'steam'],         n: 4, sp: true },
    { id: 'apple_cinnamon_latte',  name: '애플 시나몬 라떼',       en: 'Apple Cinnamon Latte',     recipe: ['bean', 'fruit', 'milk', 'steam'], n: 4, sp: true },
    /* ── 일반 메뉴 50장 ── */
    { id: 'milk_tea',              name: '밀크티',                 en: 'Milk Tea',                 recipe: ['tea', 'milk', 'steam'],          n: 3, sp: false },
    { id: 'americano',             name: '아메리카노',             en: 'Americano',                recipe: ['bean', 'water', 'steam'],        n: 4, sp: false },
    { id: 'white_choc_latte',      name: '화이트 초코 라떼',       en: 'White Chocolate Latte',    recipe: ['choc', 'milk', 'steam'],         n: 2, sp: false },
    { id: 'choco_shake',           name: '초코 쉐이크',            en: 'Chocolate Shake',          recipe: ['choc', 'milk', 'ice'],           n: 2, sp: false },
    { id: 'con_panna',             name: '콘 판나',                en: 'Con Panna',                recipe: ['bean', 'milk', 'steam'],         n: 2, sp: false },
    { id: 'iced_cocoa',            name: '아이스 코코아',          en: 'Iced Cocoa',               recipe: ['choc', 'milk', 'ice'],           n: 2, sp: false },
    { id: 'iced_white_choc_latte', name: '아이스 화이트 초코 라떼', en: 'Iced White Chocolate Latte', recipe: ['choc', 'milk', 'ice'],       n: 2, sp: false },
    { id: 'vanilla_caffe_latte',   name: '바닐라 카페 라떼',       en: 'Vanilla Caffe Latte',      recipe: ['bean', 'milk', 'steam'],         n: 2, sp: false },
    { id: 'iced_americano',        name: '아이스 아메리카노',      en: 'Iced Americano',           recipe: ['bean', 'water', 'ice'],          n: 4, sp: false },
    { id: 'iced_vanilla_caffe_latte', name: '아이스 바닐라 카페 라떼', en: 'Iced Vanilla Caffe Latte', recipe: ['bean', 'milk', 'ice'],       n: 2, sp: false },
    { id: 'espresso_doppio',       name: '에스프레소 도피오',      en: 'Espresso Doppio',          recipe: ['bean', 'bean', 'steam'],         n: 4, sp: false },
    { id: 'cocoa',                 name: '코코아',                 en: 'Cocoa',                    recipe: ['choc', 'milk', 'steam'],         n: 2, sp: false },
    { id: 'einspanner',            name: '아인슈패너',             en: 'Einspänner',               recipe: ['bean', 'milk', 'steam'],         n: 2, sp: false },
    { id: 'strawberry_latte',      name: '딸기 라떼',              en: 'Strawberry Latte',         recipe: ['fruit', 'milk', 'ice'],          n: 2, sp: false },
    { id: 'iced_caffe_latte',      name: '아이스 카페 라떼',       en: 'Iced Caffe Latte',         recipe: ['bean', 'milk', 'ice'],           n: 2, sp: false },
    { id: 'caffe_latte',           name: '카페 라떼',              en: 'Caffe Latte',              recipe: ['bean', 'milk', 'steam'],         n: 2, sp: false },
    { id: 'citrus_coffee',         name: '시트러스 커피',          en: 'Citrus Coffee',            recipe: ['bean', 'fruit', 'ice'],          n: 2, sp: false },
    { id: 'iced_milk_tea',         name: '아이스 밀크티',          en: 'Iced Milk Tea',            recipe: ['tea', 'milk', 'ice'],            n: 3, sp: false },
    { id: 'mazagran',              name: '마자그란',               en: 'Mazagran',                 recipe: ['bean', 'fruit', 'ice'],          n: 2, sp: false },
    { id: 'iced_einspanner',       name: '아이스 아인슈패너',      en: 'Iced Einspänner',          recipe: ['bean', 'milk', 'ice'],           n: 2, sp: false },
    { id: 'latte_macchiato',       name: '라떼 마키아토',          en: 'Latte Macchiato',          recipe: ['bean', 'milk', 'steam'],         n: 2, sp: false }
  ];
  ORDER_TYPES.forEach(function (t) { t.sorted = t.recipe.slice().sort().join(','); });

  // 업그레이드 타일 6종 (규칙서 7쪽)
  var UPGRADES = [
    { id: 'pawn2',   name: '게임말×2',        short: '다른 말 칸에서 2배',       desc: '다른 게임말이 있는 칸에서 재료 토큰을 2배로 받습니다. (2인은 내 다른 말을 지나칠 때도)' },
    { id: 'dest2',   name: '도착점×2',        short: '이동 마친 칸 2배',         desc: '이동을 마친 칸에서 재료 토큰을 2배로 받습니다.' },
    { id: 'corner2', name: '꼭짓점×2',        short: '네 꼭짓점 칸 2배',         desc: '재료판의 네 꼭짓점 칸에서 재료 토큰을 2배로 받습니다.' },
    { id: 'spec2',   name: '스페셜티 재료×2', short: '과일·초콜릿·물·찻잎 2배', desc: '과일, 초콜릿, 물, 찻잎 칸에서 재료 토큰을 2배로 받습니다.' },
    { id: 'diag',    name: '대각선 이동',     short: '대각선으로도 이동',        desc: '대각선 칸으로도 이동할 수 있습니다.' },
    { id: 'jump1',   name: '첫 이동 점프',    short: '첫 칸 포기 → +1칸',        desc: '처음 이동한 칸에서 재료 토큰을 받지 않으면, 이번 차례에 한 번 더 이동할 수 있습니다.' }
  ];
  var UP_BY_ID = {};
  UPGRADES.forEach(function (u) { UP_BY_ID[u.id] = u; });

  // 첫 게임 추천 조합 (규칙서 2쪽 그림): 게임말×2 · 꼭짓점×2 · 스페셜티 재료×2 · 대각선 이동
  var RECOMMEND_COMBO = ['pawn2', 'corner2', 'spec2', 'diag'];

  var COLORS = [
    { name: '빨간색', main: '#D8434E' },
    { name: '노란색', main: '#E8A61E' },
    { name: '파란색', main: '#3574C9' },
    { name: '초록색', main: '#3F9553' }
  ];

  var STEP_DEFS = [
    { n: 1, label: '업그레이드', tag: '선택' },
    { n: 2, label: '이동',       tag: '필수' },
    { n: 3, label: '재료 담기',  tag: '필수' },
    { n: 4, label: '주문 처리',  tag: '선택' },
    { n: 5, label: '시간의 흐름', tag: '필수' }
  ];

  var END_REASON_TEXT = { deck: '주문 카드 더미 소진', dislike: '싫어요 카드 5장' };

  /* ------------------------------------------------------------------ *
   *  2. SVG 아이콘 (자체 제작 — 상업 일러스트 0)
   * ------------------------------------------------------------------ */

  var ING_PATH = {
    bean: '<ellipse cx="12" cy="12" rx="6.4" ry="9" transform="rotate(28 12 12)" fill="#6B4226"/><path d="M8.2 5.6 C 11.4 9, 12.6 15, 15.8 18.4" fill="none" stroke="#F3E2CC" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="10" cy="9" rx="1.2" ry="2.2" transform="rotate(28 10 9)" fill="#8C5A38" opacity=".75"/>',
    milk: '<path d="M12 2.5 C 8 8.4, 5 12.2, 5 15.2 A 7 7 0 0 0 19 15.2 C 19 12.2, 16 8.4, 12 2.5 Z" fill="#FCF8F0" stroke="#8D97A3" stroke-width="1.7"/><path d="M8.6 15.6 A 3.6 3.6 0 0 0 11 19" fill="none" stroke="#D5DBE2" stroke-width="1.5" stroke-linecap="round"/>',
    steam: '<path d="M7.5 20.5 C 4.5 17.4, 10.5 15.4, 7.5 12.4 C 5.1 10, 9.5 8.4, 7.5 5.4" fill="none" stroke="#DC5B49" stroke-width="2.1" stroke-linecap="round"/><path d="M12.5 21 C 9.5 17.9, 15.5 15.9, 12.5 12.9 C 10.1 10.5, 14.5 8.9, 12.5 5.9" fill="none" stroke="#DC5B49" stroke-width="2.1" stroke-linecap="round"/><path d="M17.5 20.5 C 14.5 17.4, 20.5 15.4, 17.5 12.4 C 15.1 10, 19.5 8.4, 17.5 5.4" fill="none" stroke="#DC5B49" stroke-width="2.1" stroke-linecap="round"/>',
    ice: '<rect x="3.2" y="7.6" width="10.6" height="10.6" rx="2.6" transform="rotate(-8 8.5 12.9)" fill="#E8F7FF" stroke="#5AA7D6" stroke-width="1.6"/><rect x="10.4" y="6.8" width="10.6" height="10.6" rx="2.6" transform="rotate(9 15.7 12.1)" fill="#FFFFFF" stroke="#5AA7D6" stroke-width="1.6"/><path d="M13.4 9.4 L15.8 14.8" stroke="#BFE4F7" stroke-width="1.2" stroke-linecap="round"/>',
    fruit: '<circle cx="12" cy="12" r="9.2" fill="#F59A33" stroke="#D9741A" stroke-width="1.6"/><circle cx="12" cy="12" r="6.7" fill="#FFD18A"/><path d="M12 5.3 V 12 M12 12 L 17.8 8.6 M12 12 L 17.8 15.4 M12 12 L 12 18.7 M12 12 L 6.2 15.4 M12 12 L 6.2 8.6" stroke="#E2821F" stroke-width="1.2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.4" fill="#FFF3D6"/>',
    water: '<path d="M12 2.5 C 8 8.4, 5 12.2, 5 15.2 A 7 7 0 0 0 19 15.2 C 19 12.2, 16 8.4, 12 2.5 Z" fill="#4F9BE6" stroke="#2B64A8" stroke-width="1.6"/><ellipse cx="9.6" cy="15.2" rx="1.7" ry="2.3" fill="#BFE0FF" opacity=".85"/>',
    tea: '<path d="M4.5 17.6 C 5 10.5, 11 5, 19.5 4.5 C 19.5 12.5, 14.5 19.2, 4.5 17.6 Z" fill="#69B257" stroke="#3E7A2F" stroke-width="1.6"/><path d="M5.8 16.8 C 9.5 13.4, 13.5 10, 18 6.5" fill="none" stroke="#2F6224" stroke-width="1.5" stroke-linecap="round"/><path d="M9.6 13.8 L 8.4 11 M12.6 11.2 L 11.4 8.4 M15.2 9.2 L 14.2 6.4" stroke="#2F6224" stroke-width="1.1" stroke-linecap="round"/>',
    choc: '<rect x="4" y="4.5" width="16" height="15" rx="2.6" fill="#6E4527"/><rect x="5.6" y="6.1" width="12.8" height="11.8" rx="1.5" fill="#8A5A36"/><path d="M5.6 12 H18.4 M12 6.1 V17.9" stroke="#5A3620" stroke-width="1.5"/><path d="M7.1 8.2 L 8.8 8.2" stroke="#BD8860" stroke-width="1.2" stroke-linecap="round"/>'
  };
  var COOKIE_SVG = '<circle cx="12" cy="12" r="9" fill="#E9B567" stroke="#B57B35" stroke-width="1.6"/><circle cx="9" cy="9.5" r="1.5" fill="#6B4226"/><circle cx="14.6" cy="8.6" r="1.3" fill="#6B4226"/><circle cx="15.2" cy="14" r="1.5" fill="#6B4226"/><circle cx="9.8" cy="15" r="1.3" fill="#6B4226"/><circle cx="12.4" cy="12" r="1.1" fill="#6B4226"/>';
  var PAWN_SVG = '<circle cx="12" cy="7" r="3.4" fill="#fff"/><path d="M5.6 21 C 5.6 15, 8.3 11.8, 12 11.8 C 15.7 11.8, 18.4 15, 18.4 21 Z" fill="#fff"/>';
  var CROWN_SVG = '<path d="M3 18 L5 8 L9.5 12 L12 5 L14.5 12 L19 8 L21 18 Z" fill="#F2B631" stroke="#C98A12" stroke-width="1.4" stroke-linejoin="round"/><rect x="4" y="18" width="16" height="2.2" rx="1" fill="#C98A12"/>';
  function crownSvg(size) {
    size = size || 40;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + CROWN_SVG + '</svg>';
  }
  var SNOW_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 V21 M4.4 7.5 L19.6 16.5 M19.6 7.5 L4.4 16.5" fill="none" stroke="#6FA8D6" stroke-width="1.7" stroke-linecap="round"/><path d="M9.6 5 L12 7 L14.4 5 M9.6 19 L12 17 L14.4 19 M5.2 10.4 L7.8 11.6 L7.2 8.7 M18.8 13.6 L16.2 12.4 L16.8 15.3" fill="none" stroke="#6FA8D6" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var MUG_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 8 H16.5 V14.5 A 5.5 5.5 0 0 1 11 20 H10 A 5.5 5.5 0 0 1 4.5 14.5 Z" fill="#fff" stroke="#8E5F3D" stroke-width="1.5"/><path d="M16.5 10.5 H18.5 A 2.6 2.6 0 0 1 18.5 15.7 H16.5" fill="none" stroke="#8E5F3D" stroke-width="1.5"/></svg>';

  // 업그레이드 타일 아이콘 (앞면 빨간 타일에 흰 그림)
  /* v2.8.3 — 규칙서 6쪽 타일 그림에 맞춰 6종 다시 정리: ×2 가 타일 안에 쏙 들어오고 선이 또렷하게 */
  var UP_X2 = 'font-size="6.2" font-weight="900" fill="#fff" font-family="Arial,Helvetica,sans-serif" text-anchor="middle"';
  var UP_PATH = {
    /* 게임말×2 — 말 두 마리 카드 + ×2 (규칙서 1번 타일) */
    pawn2: '<rect x="1.5" y="4" width="10.6" height="16" rx="2.4" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="4.9" cy="9.4" r="1.4" fill="#fff"/><path d="M3.0 16.2 c0-1.95 0.85-3.0 1.9-3.0 s1.9 1.05 1.9 3.0 z" fill="#fff"/>' +
      '<circle cx="8.5" cy="9.4" r="1.4" fill="#fff"/><path d="M6.6 16.2 c0-1.95 0.85-3.0 1.9-3.0 s1.9 1.05 1.9 3.0 z" fill="#fff"/>' +
      '<text x="17.9" y="15.2" ' + UP_X2 + '>×2</text>',
    /* 도착점×2 — 말 + 오른쪽 화살표 + 끝 막대 카드, ×2 (규칙서 2번 타일) */
    dest2: '<rect x="1.5" y="4" width="10.6" height="16" rx="2.4" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="6.8" cy="8.4" r="1.4" fill="#fff"/><path d="M4.8 13.5 c0-1.9 0.83-2.9 2.0-2.9 s2.0 1.0 2.0 2.9 z" fill="#fff"/>' +
      '<path d="M3.2 17.2 H9.2" stroke="#fff" stroke-width="1.45" stroke-linecap="round"/>' +
      '<path d="M7.1 15.5 L9.3 17.2 L7.1 18.9" fill="none" stroke="#fff" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M10.8 15.2 V19.2" stroke="#fff" stroke-width="1.45" stroke-linecap="round"/>' +
      '<text x="17.9" y="15.2" ' + UP_X2 + '>×2</text>',
    /* 꼭짓점×2 — 3×3 격자, 네 꼭짓점 흰 칸, 가운데 ×2 는 칸 안에 쏙 들어가는 크기 (규칙서 3번 타일) */
    corner2: '<rect x="3.1" y="3.1" width="5.4" height="5.4" rx="1.1" fill="#fff"/>' +
      '<rect x="15.5" y="3.1" width="5.4" height="5.4" rx="1.1" fill="#fff"/>' +
      '<rect x="3.1" y="15.5" width="5.4" height="5.4" rx="1.1" fill="#fff"/>' +
      '<rect x="15.5" y="15.5" width="5.4" height="5.4" rx="1.1" fill="#fff"/>' +
      '<path d="M8.8 2.4 V21.6 M15.2 2.4 V21.6 M2.4 8.8 H21.6 M2.4 15.2 H21.6" fill="none" stroke="#fff" stroke-width=".75" opacity=".85"/>' +
      '<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="3" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<text x="12" y="14.1" font-size="5" font-weight="900" fill="#fff" font-family="Arial,Helvetica,sans-serif" text-anchor="middle">×2</text>',
    /* 스페셜티 재료×2 — 공용 재료 보드처럼 좌측 상단 대각선 띠만, 가운데 ×2 크고 선명하게 (규칙서 4번 타일) */
    spec2: '<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="3.2" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<rect x="5.2" y="5.2" width="13.6" height="13.6" rx="1.8" fill="none" stroke="#fff" stroke-width=".9" opacity=".8"/>' +
      '<polygon points="2.4,7.4 2.4,10.9 10.9,2.4 7.4,2.4" fill="#fff"/>' +
      '<text x="12" y="15.3" font-size="7.6" font-weight="900" fill="#fff" font-family="Arial,Helvetica,sans-serif" text-anchor="middle">×2</text>',
    /* 대각선 이동 — 3×3 격자, 가운데 작은 사람 + 네 모서리로 뻗는 대각선 화살표 4개 (사람과 화살표가 떨어지게) */
    diag: '<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="3.2" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<path d="M8.8 2.4 V21.6 M15.2 2.4 V21.6 M2.4 8.8 H21.6 M2.4 15.2 H21.6" fill="none" stroke="#fff" stroke-width=".9" opacity=".55"/>' +
      '<polygon points="3.2,3.2 6.9,3.8 3.8,6.9" fill="#fff"/><polygon points="20.8,3.2 17.1,3.8 20.2,6.9" fill="#fff"/>' +
      '<polygon points="3.2,20.8 6.9,20.2 3.8,17.1" fill="#fff"/><polygon points="20.8,20.8 17.1,20.2 20.2,17.1" fill="#fff"/>' +
      '<path d="M5.4 5.4 L8.8 8.8 M18.6 5.4 L15.2 8.8 M5.4 18.6 L8.6 15.4 M18.6 18.6 L15.4 15.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="12" cy="10.1" r="1.15" fill="#fff"/>' +
      '<path d="M10.4 14.4 c0-1.65 0.7-2.6 1.6-2.6 s1.6 0.95 1.6 2.6 z" fill="#fff"/>',
    /* 첫 이동 점프 — 3×3 격자, 왼쪽 칸의 말이 오른쪽 칸으로 넘어가는 곡선 화살표 (규칙서 6번 타일) */
    jump1: '<rect x="2.4" y="2.4" width="19.2" height="19.2" rx="3.2" fill="none" stroke="#fff" stroke-width="1.5"/>' +
      '<path d="M8.8 2.4 V21.6 M15.2 2.4 V21.6 M2.4 8.8 H21.6 M2.4 15.2 H21.6" fill="none" stroke="#fff" stroke-width=".9" opacity=".55"/>' +
      '<rect x="15.5" y="9.1" width="5.8" height="5.8" rx="1.4" fill="#fff" opacity=".36"/>' +
      '<circle cx="5.9" cy="10.2" r="1.3" fill="#fff"/><path d="M4.2 15 c0-1.8 0.74-2.8 1.7-2.8 s1.7 1 1.7 2.8 z" fill="#fff"/>' +
      '<path d="M7.6 9.6 C 9.4 5.0, 15.2 5.1, 17.0 10.4" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M15.6 9.8 L17.2 11.4 L17.7 9.0" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function ingIcon(ing, size) {
    size = size || 24;
    return '<svg class="cr-ing-svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + ING_PATH[ing] + '</svg>';
  }
  function cookieIcon(size) {
    size = size || 16;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + COOKIE_SVG + '</svg>';
  }
  function pawnIcon(size) {
    size = size || 20;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + PAWN_SVG + '</svg>';
  }
  function upgradeIcon(id, size) {
    size = size || 24;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' + UP_PATH[id] + '</svg>';
  }

  /* ------------------------------------------------------------------ *
   *  3. 상태
   * ------------------------------------------------------------------ */

  var CFG = {
    numPlayers: 3,
    aiLevel: 'normal',          // v2.8: 1인 vs AI 난이도 'easy' | 'normal' | 'hard'
    names: ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'],
    colors: [0, 1, 2, 3],
    startSeat: 0,
    cupCounts: [3, 3, 3, 3],
    upgrades: RECOMMEND_COMBO.slice(),   // 이전 호환·기본값 (v2.8.3부터 플레이어별 upgradesByPlayer 사용)
    /* v2.8.3 — 플레이어마다 따로 고르는 업그레이드 타일 4종. 기본값은 모두 같은 추천 조합(기존과 동일) */
    upgradesByPlayer: [RECOMMEND_COMBO.slice(), RECOMMEND_COMBO.slice(), RECOMMEND_COMBO.slice(), RECOMMEND_COMBO.slice()],
    boardMode: 'basic'
  };
  var upEditSeat = 0;   // v2.8.3 설정 화면 — 지금 편집 중인 플레이어 자리
  function upSetOf(seat) {
    if (!Array.isArray(CFG.upgradesByPlayer)) CFG.upgradesByPlayer = [];
    if (!Array.isArray(CFG.upgradesByPlayer[seat])) CFG.upgradesByPlayer[seat] = (CFG.upgrades || RECOMMEND_COMBO).slice();
    return CFG.upgradesByPlayer[seat];
  }
  function upAllReady() {
    for (var ui = 0; ui < cfgCount(); ui++) if (upSetOf(ui).length !== 4) return false;
    return true;
  }
  function upNamesText(set) {
    return set.map(function (id) { return UP_BY_ID[id] ? UP_BY_ID[id].name : id; }).join(' · ');
  }
  function upOwnerName(seat) {
    if (cfgIsAI() && seat === 1) return AI_NAME;
    return (CFG.names[seat] || '').trim() || ('플레이어 ' + (seat + 1));
  }

  /* v2.8 — 오프라인 AI 1인 모드 (사람 1 + AI 1 = 2인 규칙 그대로) */
  var AI_NAME = 'AI 바리스타';
  var AI_LEVELS = [
    { id: 'easy',   name: '쉬움',   note: '합리적 수 중 상위 랜덤 · 가벼운 최적화' },
    { id: 'normal', name: '보통',   note: '가장 급한 3·4번 칸 주문 완성 우선' },
    { id: 'hard',   name: '어려움', note: '급한 주문 + 스페셜티(쿠키) + 업그레이드 시너지 + 다음 턴 위치 선점' }
  ];
  function aiLevelDef(id) { for (var i = 0; i < AI_LEVELS.length; i++) if (AI_LEVELS[i].id === id) return AI_LEVELS[i]; return AI_LEVELS[1]; }
  function cfgIsAI() { return CFG.numPlayers === 1; }
  function cfgCount() { return CFG.numPlayers === 1 ? 2 : CFG.numPlayers; }
  /* v2.8.1 — 1인 vs AI: 사람이 AI 색을 고르면 AI는 남는 다른 색으로 자동 교체.
     ① 사람이 쓰던 색(맞교환)이 남아 있으면 그 색 ② 아니면 누구도 안 쓰는 첫 색 ③ 그래도 없으면 다른 아무 색 */
  function pickFreeAIColor(humanNew, humanOld) {
    var used = {};
    /* 지금 안 쓰는 자리(2·3번)의 색도 겹치지 않게 피한다 */
    for (var k = 2; k < COLORS.length; k++) { if (CFG.colors[k] != null) used[CFG.colors[k]] = true; }
    /* ① 사람이 쓰던 색으로 맞교환 ② 아무도 안 쓰는 첫 색 ③ 그 밖의 다른 색 */
    if (humanOld != null && humanOld !== humanNew && !used[humanOld]) return humanOld;
    for (var c = 0; c < COLORS.length; c++) { if (c !== humanNew && !used[c]) return c; }
    return (humanNew + 1) % COLORS.length;
  }

  var S = null;                 // 진행 중인 게임 상태 (null = 설정 화면)
  var rootEl = null;            // 마운트된 컨테이너
  var opts = null;              // { onHome, openManual, onNewGame }
  var flashMsg = null;
  var flashTimer = null;
  var ownManualOpen = false;
  var pickCup = null;           // 주문 카드 탭 시 일치하는 컵이 여러 개면 고르는 팝업 { slot, idx, cups }
  var aiRunning = false;        // v2.8: AI 차례 실행 중 (개별 행동이 되돌리기 기록을 쌓지 않게)
  var aiPlacing = false;        // v2.8: AI 초기 배치 자동 진행 중 (재진입 방지)

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pawnTag(name) {
    var m = String(name || '').match(/(\d+)\s*$/);
    if (m) return 'P' + m[1];
    return String(name || '').slice(0, 2);
  }
  function shuffleInPlace(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function flash(msg) {
    flashMsg = msg || null;
    if (flashTimer) clearTimeout(flashTimer);
    if (flashMsg) {
      flashTimer = setTimeout(function () { flashMsg = null; try { render(); } catch (e) {} }, 2600);
    }
  }

  /* ------------------------------------------------------------------ *
   *  4. 게임 만들기 / 기본 규칙 함수
   * ------------------------------------------------------------------ */

  function makeBoard(mode) {
    if (mode !== 'random') return DEFAULT_BOARD.map(function (row) { return row.slice(); });
    var b = [[null, null, null, null], [null, null, null, null], [null, null, null, null], [null, null, null, null]];
    var spec = shuffleInPlace(SPEC_INGS.slice());
    for (var i = 0; i < SNOW_CELLS.length; i++) {
      b[SNOW_CELLS[i][0]][SNOW_CELLS[i][1]] = spec[i];
    }
    var basics = shuffleInPlace(BASIC_TILES.slice());
    var k = 0;
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      if (b[r][c] === null) b[r][c] = basics[k++];
    }
    return b;
  }

  function buildDeck(nPlayers) {
    var cards = [];
    ORDER_TYPES.forEach(function (t, ti) {
      for (var i = 0; i < t.n; i++) cards.push({ tid: ti, uid: ti + '-' + i });
    });
    shuffleInPlace(cards);
    var remove = nPlayers === 2 ? 20 : nPlayers === 3 ? 10 : 0;
    return cards.slice(0, cards.length - remove); // 2인 70 / 3인 80 / 4인 90
  }

  function startGame() {
    var vsAI = cfgIsAI();
    var n = cfgCount();
    var s = vsAI ? 0 : CFG.startSeat;
    if (s >= n) s = 0;
    var gmNames = CFG.names.slice();
    if (vsAI) gmNames[1] = AI_NAME;
    var players = [];
    for (var i = 0; i < n; i++) {
      var cups = [];
      for (var k = 0; k < CFG.cupCounts[i]; k++) cups.push([]);
      players.push({
        seat: i,
        name: (gmNames[i] || '').trim() || ('플레이어 ' + (i + 1)),
        color: CFG.colors[i],
        cupCount: CFG.cupCounts[i],
        cups: cups,
        likes: 0,
        dislikes: 0,
        cookies: 0,             // v2.0: 시작 쿠키 0개 (★S 스페셜티 완성 시에만 +1)
        pawns: [],
        upgrades: upSetOf(i).map(function (id) { return { id: id, active: false }; }),
        queue: [[], [], [], []]
      });
    }
    var pawnsPer = (n === 2) ? 2 : 1;
    players.forEach(function (p) {
      for (var k = 0; k < pawnsPer; k++) p.pawns.push({ r: -1, c: -1 });
    });

    var deck = buildDeck(n);
    function draw() { return deck.pop(); }

    // 주문 카드 배분: 각자 1번 옆에 1장, 2번 옆에 1장. 시작 플레이어는 1번 옆에 1장 더.
    players.forEach(function (p) {
      p.queue[0].push(draw());
      p.queue[1].push(draw());
    });
    players[s].queue[0].push(draw());

    // 초기 말 배치 순서: 시작 플레이어의 왼쪽부터 돌고, 시작 플레이어가 마지막. 2인은 2개씩 번갈아.
    var pattern = [];
    for (var d = 1; d < n; d++) pattern.push((s + d) % n);
    pattern.push(s);
    var order = [];
    for (var rep = 0; rep < pawnsPer; rep++) order = order.concat(pattern);

    S = {
      n: n,
      boardMode: CFG.boardMode,
      players: players,
      board: makeBoard(CFG.boardMode),
      deck: deck,
      discard: 0,
      startSeat: s,
      current: s,
      closed: false,
      endReasons: [],
      endNotice: null,          // v2.6: 종료 조건(더미 소진·싫어요 5장)을 처음 달성한 순간의 1회성 알림 팝업 { by: seat }
      phase: 'place',
      prepReady: false,         // v2.7: 「카페 준비」 팝업 확인 전
      openReady: false,         // v2.7: 배치 완료 후 「카페 오픈」 팝업 대기
      cookieNotice: null,       // v2.7: 스페셜티 메뉴 완성 🍪+1 알림 팝업
      timeflowPopup: null,      // v2.8.3: 처리 가능한 주문이 남았는데 「시간의 흐름」을 누를 때 확인 팝업
      placement: { order: order, pos: 0, pending: null },
      turn: null,
      finalSeat: null,
      ai: vsAI ? { seat: 1, level: CFG.aiLevel || 'normal' } : null,   // v2.8: AI 1인 모드 정보
      aiPending: false,          // v2.8.2: 사용 안 함 (AI 차례는 「시간의 흐름」 뒤 자동 진행) — 이전 저장 호환용 필드
      aiReport: null,            // v2.8: AI 차례 내역(요약·보드 강조) — 「내 차례 시작 ➜」 대기
      aiPlaceHi: null,           // v2.8: AI 초기 배치 강조 { r, c, ing, cup }
      history: []
    };
    pickCup = null;
    flash('재료판과 주문 카드 90장 중 ' + deck.length + '장을 준비했어요 · 초기 배치를 시작합니다 (쿠키 0개)' + (vsAI ? ' · 1인 vs AI(' + aiLevelDef(CFG.aiLevel).name + ')' : ''));
    render();
  }

  function occAt(r, c) {
    var out = [];
    if (!S) return out;
    for (var s = 0; s < S.players.length; s++) {
      var pl = S.players[s];
      for (var i = 0; i < pl.pawns.length; i++) {
        if (pl.pawns[i].r === r && pl.pawns[i].c === c) out.push({ seat: s, idx: i });
      }
    }
    return out;
  }
  function activeUpSet(p) {
    var set = {};
    p.upgrades.forEach(function (u) { if (u.active) set[u.id] = true; });
    return set;
  }
  function activeUpCount(p) {
    var k = 0; p.upgrades.forEach(function (u) { if (u.active) k++; }); return k;
  }
  function canActivate(p) {
    if (p.likes < 3) return false;
    for (var i = 0; i < p.upgrades.length; i++) if (!p.upgrades[i].active) return true;
    return false;
  }
  function groupIngs(list) {
    var counts = {};
    list.forEach(function (ing) { counts[ing] = (counts[ing] || 0) + 1; });
    var out = [];
    ING_ORDER.forEach(function (ing) { if (counts[ing]) out.push({ ing: ing, n: counts[ing] }); });
    return out;
  }
  function queueCount(p) { return p.queue[0].length + p.queue[1].length + p.queue[2].length + p.queue[3].length; }

  function collectedCount() {
    var t = S && S.turn; if (!t) return 0;
    var n = 0; for (var k in t.collected) n += t.collected[k];
    return n;
  }

  /* v2.7 — 「이동 마치기」 버튼 삭제: 재료를 담거나 시간의 흐름을 누르는 순간이 이동의 끝이 된다 */
  function canEndMove() {
    var t = S.turn, p = S.players[S.current];
    if (t.pawnIdx === null) return { ok: false, msg: '움직일 말을 먼저 고르세요' };
    if (t.stepsTaken < 1) return { ok: false, msg: '이동은 필수예요 — 1칸 이상 움직여 주세요' };
    if (pawnOnOther(p, t.pawnIdx)) return { ok: false, msg: '다른 말이 있는 칸에서는 멈출 수 없어요 — 한 칸 더 이동하거나 🍪 쿠키를 쓰세요' };
    return { ok: true };
  }
  function applyMoveEnd() {
    var t = S.turn, p = S.players[S.current];
    var lastG = t.stepGains[t.stepGains.length - 1];
    if (activeUpSet(p).dest2 && lastG && !lastG.skipped) {
      addGain(lastG.gain, +1);
      lastG.gain.tags.push('도착점×2');
      lastG.final = true;
    }
    t.step = 3;
    if (collectedCount() === 0) t.step = 4;
  }
  function endMove() {
    var t = S.turn;
    if (t.step !== 2) return true;
    var chk = canEndMove();
    if (!chk.ok) { flash(chk.msg); render(); return false; }
    pushUndo();
    applyMoveEnd();
    return true;
  }

  function startTurn() {
    var p = S.players[S.current];
    S.turn = {
      step: 1,
      pawnIdx: (p.pawns.length === 1 ? 0 : null),
      stepsLeft: 3,
      stepsTaken: 0,
      collected: {},
      stepGains: [],
      jumpUsed: false,
      jumpAvail: false,
      processed: 0,
      activated: false,
      selectedIng: null
    };
    if (!canActivate(p)) S.turn.step = 2; // 활성화 불가(좋아요 3장 미만 등)면 1단계를 건너뛰고 이동으로
  }

  function viewSeat() {
    if (S.phase === 'place') {
      var pos = Math.min(S.placement.pos, S.placement.order.length - 1);
      return S.placement.order[pos];
    }
    /* v2.8.1 — AI 차례 내역을 보는 동안에는 AI의 패널(대기열·컵·업그레이드)을 보여 준다 */
    if (S.aiReport) return S.aiReport.seat;
    if (S.phase === 'end' && S.finalSeat !== null && S.finalSeat !== undefined) return S.finalSeat;
    return S.current;
  }

  /* ---------- 되돌리기 (모든 상황) ---------- */
  function cloneState(src) {
    var out = {};
    for (var k in src) if (k !== 'history') out[k] = src[k];
    return JSON.parse(JSON.stringify(out));
  }
  function pushUndo() {
    if (!S || aiRunning) return;   // v2.8: AI 차례 한 번 = 되돌리기 1칸 (개별 행동은 쌓지 않음)
    S.history.push(cloneState(S));
    if (S.history.length > 120) S.history.shift();
  }
  function undoLast() {
    if (!S) return;
    pickCup = null;
    if (S.phase === 'place' && S.history.length === 0) {
      // 아직 아무 말도 놓지 않았으면 '배치 전 취소' → 설정 화면으로
      clearSaved();
      S = null;
      if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
      flashMsg = null;
      render();
      return;
    }
    if (!S.history.length) return;
    var prev = S.history.pop();
    var hist = S.history;
    S = prev;
    S.history = hist;
    flash('↩ 직전 상태로 되돌렸어요');
    /* v2.8: AI 초기 배치로 돌아가면 AI가 그 칸을 다시 골라 놓는다 */
    if (S.ai && S.phase === 'place' && S.placement.pos < S.placement.order.length && S.placement.order[S.placement.pos] === S.ai.seat && !S.placement.pending) {
      aiPlaceAdvance();
      return;
    }
    /* v2.8.2: 되돌린 상태가 AI 차례이면(예전 저장·기록 호환) 이어서 AI가 플레이한다 */
    if (S.ai && S.phase === 'play' && S.current === S.ai.seat && !S.aiReport) {
      if (aiAutoAdvance()) return;
    }
    render();
  }

  /* ---------- 초기 배치 ---------- */
  function placePawn(r, c) {
    if (!S || S.phase !== 'place') return;
    if (S.placement.pos >= S.placement.order.length) return;
    if (S.placement.pending) { flash('먼저 놓은 칸의 재료를 담을 컵을 눌러 주세요'); render(); return; }
    if (occAt(r, c).length > 0) { flash('이미 다른 말이 있는 칸이에요 — 빈 칸을 골라 주세요'); render(); return; }
    var seat = S.placement.order[S.placement.pos];
    var p = S.players[seat];
    var pawIdx = -1;
    for (var k = 0; k < p.pawns.length; k++) if (p.pawns[k].r < 0) { pawIdx = k; break; }
    if (pawIdx < 0) return;
    pushUndo();
    p.pawns[pawIdx].r = r; p.pawns[pawIdx].c = c;
    var ing = S.board[r][c];
    S.placement.pending = { seat: seat, pawnIdx: pawIdx, r: r, c: c, ing: ing };
    flash(p.name + (p.pawns.length > 1 ? ' ' + (pawIdx + 1) + '번째 말' : ' 말') + '을 놓았어요 — ' + ING[ing].name + ' 재료를 담을 컵을 눌러 주세요');
    render();
  }
  function placePawnToCup(cupIdx) {
    if (!S || S.phase !== 'place') return;
    var pd = S.placement.pending;
    if (!pd) return;
    var p = S.players[pd.seat];
    if (cupIdx < 0 || cupIdx >= p.cups.length) return;
    pushUndo();
    p.cups[cupIdx].push(pd.ing);
    S.placement.pending = null;
    S.placement.pos++;
    var msg = p.name + (p.pawns.length > 1 ? ' ' + (pd.pawnIdx + 1) + '번째 말' : ' 말') + ' → ' + ING[pd.ing].name + ' 토큰을 컵 ' + (cupIdx + 1) + '에 담았어요';
    if (S.placement.pos >= S.placement.order.length) {
      /* v2.7: 배치가 끝나면 바로 시작하지 않고 「카페 오픈」 팝업을 띄운 뒤 첫 차례 */
      S.phase = 'play';
      S.current = S.startSeat;
      startTurn();
      S.openReady = true;
      flashMsg = null;
      if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    } else {
      flash(msg);
      /* v2.8: 다음 차례가 AI 배치 순서면 AI가 바로 이어서 놓는다 */
      if (S.ai && S.phase === 'place' && S.placement.pos < S.placement.order.length && S.placement.order[S.placement.pos] === S.ai.seat && !S.placement.pending) {
        aiPlaceAdvance();
        return;
      }
    }
    render();
  }

  /* ---------- 이동 ---------- */
  function gainFor(p, pawnIdx, r, c, isFinal) {
    var up = activeUpSet(p);
    var ing = S.board[r][c];
    var mult = 1, tags = [];
    var others = occAt(r, c).filter(function (o) { return !(o.seat === S.current && o.idx === pawnIdx); });
    if (up.pawn2 && others.length > 0) { mult *= 2; tags.push('게임말×2'); }
    if (up.corner2 && isCorner(r, c)) { mult *= 2; tags.push('꼭짓점×2'); }
    if (up.spec2 && ING[ing].spec) { mult *= 2; tags.push('스페셜티×2'); }
    if (isFinal && up.dest2) { mult *= 2; tags.push('도착점×2'); }
    return { ing: ing, n: mult, tags: tags };
  }
  function addGain(gain, sign) {
    var t = S.turn, ing = gain.ing;
    var cur = t.collected[ing] || 0;
    var nv = cur + sign * gain.n;
    if (nv > 0) t.collected[ing] = nv; else delete t.collected[ing];
  }
  function bfsReach(p, pawnIdx, maxSteps) {
    var out = {};
    if (maxSteps <= 0) return out;
    var pawn = p.pawns[pawnIdx];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (activeUpSet(p).diag) dirs = dirs.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    var seen = {}; seen[pawn.r + '-' + pawn.c] = 0;
    var q = [[pawn.r, pawn.c, 0]];
    while (q.length) {
      var cur = q.shift();
      if (cur[2] >= maxSteps) continue;
      for (var i = 0; i < dirs.length; i++) {
        var nr = cur[0] + dirs[i][0], nc = cur[1] + dirs[i][1];
        if (nr < 0 || nr > 3 || nc < 0 || nc > 3) continue;
        var key = nr + '-' + nc;
        if (seen[key] !== undefined) continue;
        seen[key] = cur[2] + 1;
        out[key] = cur[2] + 1;
        q.push([nr, nc, cur[2] + 1]);
      }
    }
    return out;
  }
  function isAdjacentCell(p, pawnIdx, r, c) {
    var pawn = p.pawns[pawnIdx];
    var dr = r - pawn.r, dc = c - pawn.c;
    var adr = Math.abs(dr), adc = Math.abs(dc);
    var orth = (adr + adc === 1);
    var diag = (adr === 1 && adc === 1 && !!activeUpSet(p).diag);
    return orth || diag;
  }
  function isValidTarget(p, pawnIdx, r, c) {
    var t = S.turn;
    // v2.0: 남은 이동 칸이 없으면 절대 이동 불가 — 반드시 🍪 쿠키 사용 (+1칸) 버튼으로만 한 칸이 열림
    if (t.stepsLeft <= 0) return false;
    if (!isAdjacentCell(p, pawnIdx, r, c)) return false;
    var occupied = occAt(r, c).some(function (o) { return !(o.seat === S.current && o.idx === pawnIdx); });
    if (occupied) {
      // 다른 말이 있는 칸은 통과만 가능 — 딛고 나갈 수 있을 때만(남은 이동이 있거나 쿠키가 있을 때)
      if (!(t.stepsLeft - 1 > 0 || p.cookies > 0)) return false;
    }
    return true;
  }
  function pawnOnOther(p, pawnIdx) {
    var pawn = p.pawns[pawnIdx];
    return occAt(pawn.r, pawn.c).some(function (o) { return !(o.seat === S.current && o.idx === pawnIdx); });
  }
  function moveOne(r, c) {
    var t = S.turn, p = S.players[S.current];
    if (t.stepsLeft <= 0) return;
    pushUndo();
    var pawn = p.pawns[t.pawnIdx];
    t.stepsLeft--; t.stepsTaken++;
    pawn.r = r; pawn.c = c;
    var g = gainFor(p, t.pawnIdx, r, c, false);
    addGain(g, +1);
    t.stepGains.push({ r: r, c: c, gain: g, skipped: false });
    if (t.stepsTaken === 1) {
      if (activeUpSet(p).jump1) t.jumpAvail = true;
    } else {
      t.jumpAvail = false;
    }
    render();
  }
  function useCookie() {
    var t = S.turn, p = S.players[S.current];
    if (S.phase !== 'play' || t.step !== 2 || t.pawnIdx === null || p.cookies <= 0) return;
    pushUndo();
    p.cookies--; t.stepsLeft++;
    flash('🍪 쿠키 1개 사용 → 이동 ' + t.stepsLeft + '칸 남음 (남은 쿠키 ' + p.cookies + '개) · 이제 1칸 더 움직일 수 있어요');
    render();
  }
  function useJump() {
    var t = S.turn;
    if (S.phase !== 'play' || t.step !== 2 || !t.jumpAvail || t.jumpUsed) return;
    pushUndo();
    var g0 = t.stepGains[0];
    if (g0 && !g0.skipped) { addGain(g0.gain, -1); g0.skipped = true; }
    t.jumpUsed = true; t.jumpAvail = false; t.stepsLeft++;
    flash('🦘 첫 이동 점프! 첫 칸 재료를 받지 않고 한 번 더 이동할 수 있어요 (+1칸)');
    render();
  }


  /* ---------- 재료 담기 ---------- */
  function addToCup(cupIdx) {
    var t = S.turn, p = S.players[S.current];
    if (S.phase !== 'play' || (t.step !== 2 && t.step !== 3)) return;
    var ing = t.selectedIng;
    if (!ing) { flash('먼저 담을 재료 칩을 누른 뒤 컵을 눌러 주세요'); render(); return; }
    if (!(t.collected[ing] > 0)) return;
    if (t.step === 2) { if (!endMove()) return; }
    pushUndo();
    p.cups[cupIdx].push(ing);
    t.collected[ing]--;
    if (t.collected[ing] <= 0) { delete t.collected[ing]; t.selectedIng = null; }
    if (collectedCount() === 0) { t.step = 4; t.selectedIng = null; }
    render();
  }
  function emptyCup(cupIdx) {
    var t = S.turn, p = S.players[S.current];
    if (S.phase !== 'play' || t.step < 2 || t.step > 4) return;
    if (!p.cups[cupIdx] || p.cups[cupIdx].length === 0) return;
    pushUndo();
    p.cups[cupIdx] = [];
    flash('컵 ' + (cupIdx + 1) + '을 비웠어요 — 재료는 공급처로 돌아갔어요');
    render();
  }

  /* ---------- v2.8.2: 모은 재료 버리기 (재료 담기 3단계) ----------
     컵에 다 담지 않아도 모은 재료를 공급처로 돌려보내고 바로 주문 처리(4단계)로 갈 수 있다. */
  function discardOneCollected(ing) {
    var t = S.turn;
    if (S.phase !== 'play' || !t) return;
    if (t.step !== 3) return;
    if (!(t.collected[ing] > 0)) return;
    pushUndo();
    t.collected[ing]--;
    if (t.collected[ing] <= 0) delete t.collected[ing];
    if (t.selectedIng === ing) t.selectedIng = null;
    var left = collectedCount();
    if (left === 0) {
      t.step = 4;
      flash('🗑 ' + ING[ing].name + '을(를) 버렸어요 — 모은 재료가 없어 주문 처리 단계로 넘어가요');
    } else {
      flash('🗑 ' + ING[ing].name + ' 1개를 버렸어요 (남은 재료 ' + left + '개)');
    }
    render();
  }
  function discardAllCollected() {
    var t = S.turn;
    if (S.phase !== 'play' || !t) return;
    if (t.step !== 3) return;
    var left = collectedCount();
    if (left === 0) { flash('버릴 재료가 없어요'); render(); return; }
    pushUndo();
    t.collected = {}; t.selectedIng = null;
    t.step = 4;
    flash('🗑 모은 재료 ' + left + '개를 모두 버렸어요 — 주문 처리 단계로 넘어가요');
    render();
  }


  /* ---------- 주문 처리 ---------- */
  function matchingCups(p, card) {
    var T = ORDER_TYPES[card.tid];
    var out = [];
    for (var i = 0; i < p.cups.length; i++) {
      var cup = p.cups[i];
      if (cup.length !== T.recipe.length) continue;
      if (cup.slice().sort().join(',') === T.sorted) out.push(i);
    }
    return out;
  }
  function processOrder(slot, idx, cupIdx) {
    var t = S.turn, p = S.players[S.current];
    /* v2.7: 재료를 다 담아 collected 가 비었을 때만 주문 처리 가능 */
    if (S.phase !== 'play' || t.step < 4 || collectedCount() > 0) return;
    var card = p.queue[slot] && p.queue[slot][idx];
    if (!card) return;
    if (matchingCups(p, card).indexOf(cupIdx) < 0) return;
    pushUndo();
    var T = ORDER_TYPES[card.tid];
    p.cups[cupIdx] = [];
    p.queue[slot].splice(idx, 1);
    p.likes++; t.processed++;
    var msg = '✅ ' + T.name + ' 완성! 👍 좋아요 +1';
    if (T.sp) { p.cookies++; msg += ' · ★S 스페셜티 🍪 쿠키 +1'; if (!(S.ai && S.current === S.ai.seat)) S.cookieNotice = { name: T.name, by: S.current }; }
    flash(msg + ' (이번 차례 처리 ' + t.processed + '장)');
    render();
  }
  /* 카드 본체를 탭하면 처리 — 일치하는 컵이 여러 개면 선택 팝업 */
  function onProcessCard(slot, idx) {
    var t = S.turn, p = S.players[S.current];
    if (S.phase !== 'play' || t.step < 4 || collectedCount() > 0) return;
    var card = p.queue[slot] && p.queue[slot][idx];
    if (!card) return;
    var matches = matchingCups(p, card);
    if (!matches.length) { flash('이 주문과 정확히 일치하는 컵이 아직 없어요'); render(); return; }
    if (matches.length === 1) { pickCup = null; processOrder(slot, idx, matches[0]); return; }
    pickCup = { slot: slot, idx: idx, cups: matches.slice() };
    render();
  }
  function setClosed(reason) {
    var first = !S.closed;
    S.closed = true;
    if (S.endReasons.indexOf(reason) < 0) S.endReasons.push(reason);
    /* v2.6: 처음 달성한 순간 — 1회성 알림 팝업 플래그(달성자 = 지금 차례 플레이어) */
    if (first && !S.endNotice) S.endNotice = { by: S.current };
  }
  /* v2.6: 알림 팝업의 확인 — 팝업만 닫으면 남은 마지막 라운드가 이어지고(이미 다음 차례 시작됨),
     라운드 마지막 사람이 달성했으면 phase가 'end'라서 바로 점수판이 보인다. */
  function confirmEndNotice() {
    if (!S || !S.endNotice) return;
    S.endNotice = null;
    pickCup = null;
    /* v2.8.2: 종료 알림을 확인했더니 AI 차례이면 이어서 AI가 플레이한다 */
    if (aiAutoAdvance()) return;
    render();
  }


  /* ---------- 시간의 흐름 ---------- */
  /* ---------- 시간의 흐름 (v2.7 — 남는 유일한 단계 버튼: 이동 마무리 · 주문 쇄도 · 대기열 밀기) ---------- */
  /* v2.8.3 — 주문 처리 가능한 카드가 남았는데 「시간의 흐름」을 누르면 안내 팝업 */
  /* 이 컵(+ 모은 재료)으로 그 주문 레시피를 정확히 채울 수 있는지 */
  function cupCanRecipe(cup, collected, recipe) {
    var need = {};
    for (var i = 0; i < recipe.length; i++) need[recipe[i]] = (need[recipe[i]] || 0) + 1;
    for (var j = 0; j < cup.length; j++) {
      var ing = cup[j];
      if (!(need[ing] > 0)) return false;   /* 주문에 없는 재료가 든 컵은 이 주문에 못 쓴다 */
      need[ing]--;
    }
    for (var k in need) if (need[k] > 0 && (collected[k] || 0) < need[k]) return false;
    return true;
  }
  function effectiveCollectedForTimeFlow() {
    var t = S.turn, p = S.players[S.current];
    var col = {};
    for (var k in t.collected) if (t.collected[k] > 0) col[k] = t.collected[k];
    /* 이동 단계에서 바로 시간의 흐름을 누르면 applyMoveEnd 가 도착점×2 를 먼저 붙인다 */
    if (t.step === 2) {
      var sg = (t.stepGains && t.stepGains.length) ? t.stepGains[t.stepGains.length - 1] : null;
      if (activeUpSet(p).dest2 && sg && !sg.skipped) col[sg.gain.ing] = (col[sg.gain.ing] || 0) + sg.gain.n;
    }
    return col;
  }
  function findProcessableOrders() {
    var out = [];
    if (!S || S.phase !== 'play' || !S.turn) return out;
    var t = S.turn, p = S.players[S.current];
    if (t.step < 2) return out;
    var col = effectiveCollectedForTimeFlow();
    for (var s = 0; s < 4; s++) {
      for (var i = 0; i < p.queue[s].length; i++) {
        var card = p.queue[s][i];
        var T = ORDER_TYPES[card.tid];
        var ok = false;
        for (var ci = 0; ci < p.cups.length; ci++) {
          if (cupCanRecipe(p.cups[ci], col, T.recipe)) { ok = true; break; }
        }
        if (ok) out.push({ slot: s, idx: i, tid: card.tid, name: T.name, sp: !!T.sp });
      }
    }
    return out;
  }
  function doTimeFlow(skipPush, leadMsg, force) {
    var t = S.turn;
    if (S.phase !== 'play' || !t) return;
    var msgs = [];
    if (leadMsg) msgs.push(leadMsg);
    if (t.step <= 2) {
      var chk = canEndMove();
      if (!chk.ok) { flash(chk.msg); render(); return; }
    }
    /* v2.8.3 — 지금 처리할 수 있는 주문이 남았는데 바로 넘어가려 하면 한 번 더 묻는다.
       AI 차례(skipPush)와 팝업의 「그대로 시간의 흐름」(force)에서는 건너뛴다. */
    if (!skipPush && !force && t.step >= 2) {
      var pendOrders = findProcessableOrders();
      if (pendOrders.length) {
        S.timeflowPopup = { orders: pendOrders, step: t.step, collected: collectedCount() };
        render();
        return;
      }
    }
    S.timeflowPopup = null;
    if (!skipPush) pushUndo();
    S.rushHi = null;   /* v2.8.1 — 차례가 끝나면 AI 쇄도 칸 강조 해제 */
    if (t.step <= 2) applyMoveEnd();
    if (t.step === 3) {
      var leftN = collectedCount();
      if (leftN > 0) msgs.push('담지 않은 재료 ' + leftN + '개는 공급처로 돌아갔어요');
      t.collected = {}; t.selectedIng = null;
      t.step = 4;
    }
    var p = S.players[S.current];
    /* 주문 쇄도 — 처리한 주문 1장마다 왼쪽 두 플레이어(2인은 상대)가 덱에서 1장씩 */
    var K = t.processed;
    if (K > 0) {
      var n = S.n;
      var recipients = (n === 2) ? [(S.current + 1) % n] : [(S.current + 1) % n, (S.current + 2) % n];
      var short = false;
      for (var round = 0; round < K; round++) {
        for (var i = 0; i < recipients.length; i++) {
          if (S.deck.length === 0) { short = true; continue; }
          S.players[recipients[i]].queue[0].push(S.deck.pop());
        }
      }
      if (short) setClosed('deck');
      var names = recipients.map(function (s) { return S.players[s].name; }).join('·');
      msgs.push('주문 쇄도! 처리한 ' + K + '장만큼 ' + names + '이(가) 1번 대기열에 카드 ' + K + '장씩 받았어요');
      if (short) msgs.push('덱이 부족해 시작 토큰이 CLOSED로 뒤집혔어요');
    }
    var missed = p.queue[3].slice();
    if (missed.length > 0) {
      p.dislikes += missed.length;
      msgs.push('주문 ' + missed.length + '장이 밀려 👎 싫어요 +' + missed.length);
      if (p.dislikes >= 5) setClosed('dislike');
    }
    p.queue[3] = p.queue[2]; p.queue[2] = p.queue[1]; p.queue[1] = p.queue[0]; p.queue[0] = [];
    if (S.n === 2) {
      if (S.deck.length > 0) {
        p.queue[0].push(S.deck.pop());
        msgs.push('2인 규칙: 새 주문 카드 1장을 1번 대기열에 놓았어요');
      } else {
        setClosed('deck');
        msgs.push('덱에 카드가 없어 시작 토큰이 CLOSED로 뒤집혔어요');
      }
    }
    var lastSeat = (S.startSeat + S.n - 1) % S.n;
    if (S.closed && S.current === lastSeat) {
      S.phase = 'end';
      flashMsg = null;
      if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    } else {
      S.current = (S.current + 1) % S.n;
      startTurn();
      msgs.unshift('🕒 시간의 흐름 — 이제 ' + S.players[S.current].name + ' 차례!');
      /* v2.8.2: AI 대전 — 다음이 AI 차례면 「차례 넘기기」 없이 바로 AI가 플레이하고 결과를 보여 준다 */
      if (S.ai && S.current === S.ai.seat) {
        flash(msgs.join(' · '));
        if (aiAutoAdvance()) return;   /* runAiTurn 이 AI 결과 화면까지 render 한다 */
        render();
        return;
      }
      flash(msgs.join(' · '));
    }
    render();
  }

  /* ---------- 업그레이드 활성화 ---------- */
  function doActivate(id) {
    var t = S.turn, p = S.players[S.current];
    if (S.phase !== 'play' || t.step !== 1) return;
    var u = null;
    p.upgrades.forEach(function (x) { if (x.id === id) u = x; });
    if (!u || u.active || p.likes < 3) return;
    pushUndo();
    p.likes -= 3;
    u.active = true;
    t.activated = true;
    t.step = 2;
    flash('⚡ ' + p.name + ': 좋아요 3장을 버리고 「' + UP_BY_ID[id].name + '」 활성화! 이번 차례부터 적용돼요 (+5점)');
    render();
  }
  function skipStep1() {
    if (S.phase !== 'play' || S.turn.step !== 1) return;
    pushUndo();
    S.turn.step = 2;
    render();
  }

  /* ------------------------------------------------------------------ *
   *  4-B. 오프라인 AI 1인 모드 (v2.8 — 순수 JS 휴리스틱 · 외부 호출 0)
   *   쉬움  : 합리적인 수 상위 랜덤 · 가벼운 주문 쇄도/업그레이드 고려
   *   보통  : 가장 급한 3·4번 칸 주문을 먼저 완성
   *   어려움: 급한 주문 + 스페셜티(쿠키) + 업그레이드 시너지 + 다음 턴 위치 선점
   * ------------------------------------------------------------------ */

  var AI_SLOT_W = {
    easy:   [2.2, 2.8, 3.4, 4.4],
    normal: [1.0, 2.2, 5.0, 10.0],
    hard:   [1.0, 2.2, 5.0, 10.0]
  };

  /* ---- 재료 다중집합(ing → 개수) 도우미 ---- */
  function msAdd(ms, ing, n) { ms[ing] = (ms[ing] || 0) + (n == null ? 1 : n); }
  function msCopy(ms) { var o = {}; for (var k in ms) if (ms[k] > 0) o[k] = ms[k]; return o; }
  function msCount(ms) { var n = 0; for (var k in ms) n += ms[k]; return n; }
  function msSubset(a, b) { for (var k in a) if (a[k] > 0 && (b[k] || 0) < a[k]) return false; return true; }
  function msSub(a, b) { var o = {}; for (var k in a) { var v = a[k] - (b[k] || 0); if (v > 0) o[k] = v; } return o; }
  function msFromList(list) { var o = {}; for (var i = 0; i < list.length; i++) o[list[i]] = (o[list[i]] || 0) + 1; return o; }
  function msKey(ms) { var s = ''; for (var i = 0; i < ING_ORDER.length; i++) { var k = ING_ORDER[i]; if (ms[k]) s += k + ms[k] + ','; } return s; }

  function aiCupProgressValue(cup, queue, slotW, spBonus) {
    if (!cup.length) return 0;
    var has = msFromList(cup);
    var best = -1;
    for (var s = 0; s < 4; s++) for (var k = 0; k < queue[s].length; k++) {
      var T = ORDER_TYPES[queue[s][k].tid];
      if (!msSubset(has, msFromList(T.recipe))) continue;
      var v = (cup.length / T.recipe.length) * (slotW[s] + (T.sp ? spBonus : 0)) * 0.4;
      if (v > best) best = v;
    }
    return best >= 0 ? best : -0.7 * cup.length;
  }

  /* 이번 차례 모은 재료를 어떻게 컵에 담고 어떤 주문을 완성할지 — 상태를 바꾸지 않는 순수 계산 */
  function aiCupPlan(cupsIn, collected, queueIn, slotW, spBonus, opts) {
    opts = opts || {};
    var cups = cupsIn.map(function (c) { return c.slice(); });
    var locked = cupsIn.map(function () { return false; });   // 완성돼 처리 대기 중인 컵 (이번 차례엔 다시 못 씀)
    var col = msCopy(collected);
    var queue = queueIn.map(function (slot) { return slot.slice(); });
    var assignments = [];
    var completed = [];
    var guard = 0;
    while (guard++ < 80) {
      /* A) 완성된 컵 → 가장 급한 주문부터 */
      var bestC = null;
      for (var ci = 0; ci < cups.length; ci++) {
        if (locked[ci] || !cups[ci].length) continue;
        var sig = cups[ci].slice().sort().join(',');
        for (var s = 0; s < 4; s++) for (var k = 0; k < queue[s].length; k++) {
          var T = ORDER_TYPES[queue[s][k].tid];
          if (T.sorted !== sig) continue;
          var val = slotW[s] * 1000 + (T.sp ? spBonus * 1000 : 0) + 2;
          if (!bestC || val > bestC.val) bestC = { val: val, ci: ci, s: s, k: k };
        }
      }
      if (bestC) {
        var card = queue[bestC.s].splice(bestC.k, 1)[0];
        var TT = ORDER_TYPES[card.tid];
        completed.push({ slot: bestC.s, uid: card.uid, tid: card.tid, name: TT.name, sp: !!TT.sp, cupIdx: bestC.ci });
        locked[bestC.ci] = true;
        continue;
      }
      /* B) 남은 재료 → 주문 레시피에 맞는 컵 자리로 */
      var bestA = null;
      for (var ing in col) {
        if (!(col[ing] > 0)) continue;
        for (var s2 = 0; s2 < 4; s2++) for (var k2 = 0; k2 < queue[s2].length; k2++) {
          var T2 = ORDER_TYPES[queue[s2][k2].tid];
          var recMs = msFromList(T2.recipe);
          if ((recMs[ing] || 0) <= 0) continue;
          for (var c2 = 0; c2 < cups.length; c2++) {
            if (locked[c2] || cups[c2].length >= T2.recipe.length || cups[c2].length >= 4) continue;
            var hasMs = msFromList(cups[c2]);
            if (!msSubset(hasMs, recMs)) continue;
            var afterMs = msCopy(hasMs); msAdd(afterMs, ing, 1);
            if (!msSubset(afterMs, recMs)) continue;
            var needAfter = msCount(msSub(recMs, afterMs));
            var base2 = slotW[s2] + (T2.sp ? spBonus : 0);
            var val2 = base2 * (cups[c2].length + 1) / T2.recipe.length + (cups[c2].length ? 0.25 : 0) - needAfter * 0.04;
            for (var c3 = 0; c3 < cups.length; c3++) {
              if (c3 === c2 || locked[c3] || !cups[c3].length) continue;
              if (msSubset(msFromList(cups[c3]), recMs) && cups[c3].length > cups[c2].length + 1) val2 -= base2 * 0.3;
            }
            if (!bestA || val2 > bestA.val2) bestA = { val2: val2, ing: ing, c2: c2 };
          }
        }
      }
      if (bestA) {
        cups[bestA.c2].push(bestA.ing);
        assignments.push({ ing: bestA.ing, cup: bestA.c2 });
        col[bestA.ing]--; if (col[bestA.ing] <= 0) delete col[bestA.ing];
        continue;
      }
      /* C) 맞는 주문이 없어도 남는 재료는 컵에 거둠 (다 모아야 4단계 주문 처리가 열림) */
      var wastePick = null;
      for (var ingW in col) {
        if (!(col[ingW] > 0)) continue;
        for (var cw = 0; cw < cups.length; cw++) {
          if (locked[cw] || cups[cw].length >= 4) continue;
          var loss = Math.max(0, aiCupProgressValue(cups[cw], queue, slotW, spBonus));
          var put = msFromList(cups[cw]); msAdd(put, ingW, 1);
          var stillOk = -1;
          for (var s4 = 0; s4 < 4; s4++) for (var k4 = 0; k4 < queue[s4].length; k4++) {
            var T4 = ORDER_TYPES[queue[s4][k4].tid];
            if (!msSubset(put, msFromList(T4.recipe))) continue;
            var b4 = (slotW[s4] + (T4.sp ? spBonus : 0)) * (cups[cw].length + 1) / T4.recipe.length;
            if (b4 > stillOk) stillOk = b4;
          }
          var wv = (stillOk >= 0 ? stillOk * 0.5 : 0) - loss - (cups[cw].length ? 0.15 : 0);
          if (!wastePick || wv > wastePick.wv) wastePick = { wv: wv, ing: ingW, cw: cw };
        }
      }
      if (wastePick) {
        cups[wastePick.cw].push(wastePick.ing);
        assignments.push({ ing: wastePick.ing, cup: wastePick.cw, waste: true });
        col[wastePick.ing]--; if (col[wastePick.ing] <= 0) delete col[wastePick.ing];
        continue;
      }
      break;   // 컵 자리가 없어 남는 재료는 공급처로 돌아간다
    }

    var leftover = msCount(col);
    var score = 0;
    for (var i = 0; i < completed.length; i++) {
      var cc = completed[i];
      score += 2 + slotW[cc.slot] + (cc.sp ? spBonus : 0) + (opts.likeBonus || 0.5);
    }
    var prog = 0;
    for (var p2 = 0; p2 < cups.length; p2++) {
      if (locked[p2] || !cups[p2].length) continue;
      prog += aiCupProgressValue(cups[p2], queue, slotW, spBonus);
    }
    score += prog;
    if (opts.rushCost && completed.length > 1) score -= opts.rushCost * (completed.length - 1);
    if (leftover > 0) {
      /* 담지 못한 재료가 있으면 4단계(주문 처리)로 넘어가지 못한다 — 이번 턴 완성은 무를 수 없다 */
      var compVal = 0;
      for (var j = 0; j < completed.length; j++) compVal += 2 + slotW[completed[j].slot] + (completed[j].sp ? spBonus : 0);
      score -= compVal + 1.5 * leftover;
    }
    return { assignments: assignments, completed: completed, leftover: leftover, score: score };
  }

  function aiCellMult(p, pawnIdx, up, r, c) {
    var ing = S.board[r][c];
    var mult = 1;
    var others = occAt(r, c).filter(function (o) { return !(o.seat === p.seat && o.idx === pawnIdx); });
    if (up.pawn2 && others.length > 0) mult *= 2;
    if (up.corner2 && isCorner(r, c)) mult *= 2;
    if (up.spec2 && ING[ing].spec) mult *= 2;
    return mult;
  }

  /* 4×4 보글 이동 경우의 수 탐색 (3칸 + 🍪 쿠키 +1칸 + 🦘 첫 점프 +1칸 고려) */
  function aiEnumerateMoves(p, pawnIdx, up, opts) {
    opts = opts || {};
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (up.diag) dirs = dirs.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    var pawn = p.pawns[pawnIdx];
    var cookieBudget = opts.cookieBudget || 0;
    var canJump = !!up.jump1 && !!opts.useJump;
    var outcomes = [];
    var seen = {};
    var memo = {};
    var occOther = function (r, c) {
      var o = occAt(r, c);
      for (var i = 0; i < o.length; i++) if (!(o[i].seat === p.seat && o[i].idx === pawnIdx)) return true;
      return false;
    };
    var walk = function (r, c, stepsLeft, stepsTaken, usedCookie, jumpUsed, path, col, lastGain) {
      /* 같은 칸·남은 칸·모은 재료 상태는 한 번만 탐색한다 (경로 경우의 수 폭발 방지) */
      var stKey = r + '-' + c + '|' + stepsLeft + '|' + usedCookie + '|' + (jumpUsed ? 1 : 0) + '|' + msKey(col);
      if (memo[stKey]) return;
      memo[stKey] = 1;
      if (stepsTaken >= 1 && !occOther(r, c)) {
        var fin = msCopy(col);
        if (up.dest2 && lastGain && !lastGain.skipped) fin[lastGain.ing] = (fin[lastGain.ing] || 0) + lastGain.n;
        var key = r + '-' + c + '|' + msKey(fin) + '|' + stepsLeft + '|' + usedCookie + '|' + (jumpUsed ? 1 : 0);
        if (!seen[key]) {
          seen[key] = 1;
          outcomes.push({ path: path.slice(), end: [r, c], collected: fin, cookie: usedCookie, jump: jumpUsed, steps: stepsTaken });
        }
      }
      if (stepsTaken >= 4 + cookieBudget) return;
      var expand = function (useCookieNow) {
        var sl = stepsLeft, uc = usedCookie;
        if (useCookieNow) { sl = 1; uc++; }
        for (var d = 0; d < dirs.length; d++) {
          var nr = r + dirs[d][0], nc = c + dirs[d][1];
          if (nr < 0 || nr > 3 || nc < 0 || nc > 3) continue;
          var occupied = occOther(nr, nc);
          if (occupied && !(sl - 1 > 0 || (p.cookies - uc) > 0)) continue;
          var ing = S.board[nr][nc];
          var n = aiCellMult(p, pawnIdx, up, nr, nc);
          var jumpOpts = [false];
          if (stepsTaken === 0 && canJump && !jumpUsed) jumpOpts.push(true);   // 첫 칸 재료를 포기하고 +1칸
          for (var j = 0; j < jumpOpts.length; j++) {
            var doJump = jumpOpts[j];
            var gain = { ing: ing, n: n, skipped: doJump };
            var nc2 = msCopy(col);
            if (!doJump) nc2[ing] = (nc2[ing] || 0) + n;
            var pth = path.concat([{ r: nr, c: nc, ing: ing, n: doJump ? 0 : n, skipped: doJump }]);
            walk(nr, nc, doJump ? sl : sl - 1, stepsTaken + 1, uc, jumpUsed || doJump, pth, nc2, gain);
          }
        }
      };
      if (stepsLeft > 0) expand(false);
      if (stepsLeft === 0 && usedCookie < cookieBudget) expand(true);
    };
    walk(pawn.r, pawn.c, 3, 0, 0, false, [], {}, null);
    return outcomes;
  }

  /* 다음 턴 위치 선점 계산용: 지금 주문들이 재료별로 얼마나 급한지 */
  function aiNeedWeights(p, slotW) {
    var w = {}; ING_ORDER.forEach(function (i) { w[i] = 0; });
    for (var s = 0; s < 4; s++) p.queue[s].forEach(function (card) {
      var T = ORDER_TYPES[card.tid];
      var rec = msFromList(T.recipe);
      var bestCupMs = null;
      p.cups.forEach(function (cup) {
        if (!cup.length) return;
        var cm = msFromList(cup);
        if (!msSubset(cm, rec)) return;
        if (!bestCupMs || cup.length > msCount(bestCupMs)) bestCupMs = cm;
      });
      for (var ing in rec) {
        var have = bestCupMs ? (bestCupMs[ing] || 0) : 0;
        var need = rec[ing] - have;
        if (need > 0) w[ing] += (slotW[s] / T.recipe.length) * Math.min(need, 2) * 0.5;
      }
    });
    return w;
  }

  function aiPosBonus(p, pawnIdx, up, r, c, needW) {
    if (!needW) return 0;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (up.diag) dirs = dirs.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    var total = 0, n = 0;
    for (var i = 0; i < dirs.length; i++) {
      var nr = r + dirs[i][0], nc = c + dirs[i][1];
      if (nr < 0 || nr > 3 || nc < 0 || nc > 3) continue;
      n++;
      total += (needW[S.board[nr][nc]] || 0) * aiCellMult(p, pawnIdx, up, nr, nc);
    }
    return n ? total / n : 0;
  }

  function aiCtxFor(p, lv) {
    var ctx = {
      level: lv,
      up: activeUpSet(p),
      slotW: AI_SLOT_W[lv] || AI_SLOT_W.normal,
      spBonus: lv === 'hard' ? 2.6 : lv === 'normal' ? 1.4 : 0.5,
      posW: lv === 'hard' ? 0.6 : 0,
      cookieCost: lv === 'hard' ? 1.2 : lv === 'normal' ? 1.8 : 3,
      planOpts: { rushCost: lv === 'hard' ? 0.5 : 0, likeBonus: lv === 'hard' ? 0.7 : 0.4 }
    };
    ctx.needW = lv === 'hard' ? aiNeedWeights(p, ctx.slotW) : null;
    return ctx;
  }

  /* 이번 차례 이동+담기+주문 처리 계획 */
  function aiPlanTurn(p) {
    var lv = (S.ai && S.ai.level) || 'normal';
    var up = activeUpSet(p);
    var ctx = aiCtxFor(p, lv);
    var cookieBudget = lv === 'easy' ? 0 : Math.min(p.cookies, lv === 'hard' ? 2 : 1);
    var cands = [];
    for (var pi = 0; pi < p.pawns.length; pi++) {
      var outs = aiEnumerateMoves(p, pi, up, { cookieBudget: cookieBudget, useJump: true });
      for (var k = 0; k < outs.length; k++) {
        var o = outs[k];
        var plan = aiCupPlan(p.cups, o.collected, p.queue, ctx.slotW, ctx.spBonus, ctx.planOpts);
        var sc = plan.score;
        if (ctx.posW) sc += aiPosBonus(p, pi, up, o.end[0], o.end[1], ctx.needW) * ctx.posW;
        if (o.cookie) sc -= ctx.cookieCost * o.cookie;
        if (o.jump) sc -= 0.15;
        cands.push({ pawnIdx: pi, out: o, plan: plan, score: sc });
      }
    }
    if (!cands.length) return null;
    cands.sort(function (a, b) { return b.score - a.score; });
    if (lv === 'easy') {
      /* 합리적인 수 상위 4개 중에서 점수 가중 무작위 */
      var pool = cands.slice(0, Math.min(4, cands.length));
      var total = 0;
      pool.forEach(function (c) { total += Math.max(0.5, c.score + 4); });
      var r = Math.random() * total;
      for (var i = 0; i < pool.length; i++) {
        r -= Math.max(0.5, pool[i].score + 4);
        if (r <= 0) return pool[i];
      }
      return pool[0];
    }
    return cands[0];
  }

  /* 1단계 — 업그레이드 활성화 판단 */
  function aiChooseUpgrade(p, lv) {
    if (!canActivate(p)) return null;
    var inact = p.upgrades.filter(function (u) { return !u.active; });
    if (!inact.length) return null;
    if (lv === 'easy') {
      if (p.likes < 5) return null;
      if (Math.random() < 0.35) return null;
      return inact[Math.floor(Math.random() * inact.length)].id;
    }
    var turnsLeft = Math.max(0, Math.floor(S.deck.length / 2.4));
    var queueSp = 0, queueTotal = 0;
    p.queue.forEach(function (slot) { slot.forEach(function (c) { queueTotal++; if (ORDER_TYPES[c.tid].sp) queueSp++; }); });
    var spFrac = queueTotal ? queueSp / queueTotal : 0.4;
    var rates = { dest2: 0.9, spec2: 0.55 + spFrac * 1.1, corner2: 0.45, diag: 0.5, pawn2: p.pawns.length > 1 ? 0.5 : 0.2, jump1: 0.5 };
    var best = null, bestV = -1;
    inact.forEach(function (u) {
      var v = (rates[u.id] || 0.4) * turnsLeft;
      if (lv === 'hard') {
        if (u.id === 'spec2') v *= 0.8 + spFrac * 1.4;
        if (u.id === 'dest2') v *= 1.1;
        if (u.id === 'diag') v *= 1.05;
      }
      if (v > bestV) { bestV = v; best = u.id; }
    });
    var threshold = lv === 'hard' ? 1.1 : 1.6;
    return (best && bestV >= threshold) ? best : null;
  }

  /* 초기 말 배치 — AI가 놓을 칸과 담을 컵 고르기 */
  function aiPlacementScore(p, r, c) {
    var ing = S.board[r][c];
    var lv = (S.ai && S.ai.level) || 'normal';
    var val = 0;
    var cupCounts = {};
    p.cups.forEach(function (cup) { cup.forEach(function (i) { cupCounts[i] = (cupCounts[i] || 0) + 1; }); });
    p.queue.forEach(function (slot, s) {
      slot.forEach(function (card) {
        var T = ORDER_TYPES[card.tid];
        var need = 0;
        for (var k = 0; k < T.recipe.length; k++) if (T.recipe[k] === ing) need++;
        need -= (cupCounts[ing] || 0);
        if (need > 0) val += (s === 0 ? 1.5 : 1.0) + (T.sp ? 0.35 : 0);
      });
    });
    p.cups.forEach(function (cup) {
      if (!cup.length) return;
      var cm = msFromList(cup); msAdd(cm, ing, 1);
      p.queue.forEach(function (slot, s) {
        slot.forEach(function (card) {
          var T = ORDER_TYPES[card.tid];
          if (cup.length + 1 <= T.recipe.length && msSubset(cm, msFromList(T.recipe))) val += (s === 0 ? 0.7 : 0.5) * (cup.length / T.recipe.length);
        });
      });
    });
    if (ING[ing].spec) val += lv === 'hard' ? 0.25 : 0.05;
    val += 0.12 * (3 - (Math.abs(r - 1.5) + Math.abs(c - 1.5)));   // 가운데일수록 다음 이동 선택지가 많다
    return val;
  }

  function aiPickPlaceCell(p) {
    var lv = (S.ai && S.ai.level) || 'normal';
    var list = [];
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      if (occAt(r, c).length > 0) continue;
      list.push({ r: r, c: c, v: aiPlacementScore(p, r, c) });
    }
    if (!list.length) return null;
    list.sort(function (a, b) { return b.v - a.v; });
    if (lv === 'easy') return list[Math.floor(Math.random() * Math.min(4, list.length))];
    return list[0];
  }

  function aiPickPlaceCup(p, ing) {
    var best = null;
    for (var ci = 0; ci < p.cups.length; ci++) {
      var cup = p.cups[ci];
      if (cup.length >= 4) continue;
      var after = msFromList(cup); msAdd(after, ing, 1);
      var v = -1;
      for (var s = 0; s < 4; s++) for (var k = 0; k < p.queue[s].length; k++) {
        var T = ORDER_TYPES[p.queue[s][k].tid];
        if (!msSubset(after, msFromList(T.recipe))) continue;
        var sc = (s === 0 ? 1.5 : 1.0) * (cup.length + 1) / T.recipe.length + (T.sp ? 0.3 : 0);
        if (sc > v) v = sc;
      }
      if (v < 0) v = cup.length ? -0.5 - cup.length * 0.1 : 0.05;
      if (!best || v > best.v) best = { ci: ci, v: v };
    }
    return best ? best.ci : 0;
  }

  function aiPlaceOne() {
    var seat = S.placement.order[S.placement.pos];
    var p = S.players[seat];
    var cell = aiPickPlaceCell(p);
    if (!cell) return false;
    var ing = S.board[cell.r][cell.c];
    var cupIdx = aiPickPlaceCup(p, ing);
    placePawn(cell.r, cell.c);
    S.aiPlaceHi = { r: cell.r, c: cell.c, ing: ing, cup: cupIdx };
    placePawnToCup(cupIdx);
    return true;
  }

  function aiPlaceAdvance() {
    if (!S || !S.ai || S.phase !== 'place') return;
    if (aiPlacing) return;
    aiPlacing = true;
    try {
      var guard = 0;
      while (S.phase === 'place' && S.placement.pos < S.placement.order.length &&
             S.placement.order[S.placement.pos] === S.ai.seat && !S.placement.pending && guard++ < 8) {
        if (!aiPlaceOne()) break;
      }
    } finally { aiPlacing = false; }
    if (S.phase === 'place' && S.aiPlaceHi) {
      var nl = S.placement.order[Math.min(S.placement.pos, S.placement.order.length - 1)];
      flash('🤖 ' + S.players[S.ai.seat].name + ': ' + ING[S.aiPlaceHi.ing].name + ' 칸에 말을 놓고 컵 ' + (S.aiPlaceHi.cup + 1) + '에 담았어요 · 이제 ' + S.players[nl].name + ' 차례');
    }
    render();
  }

  /* 이번에 모은 재료 1개를 컵에 담기 (사람 조작 없이) */
  function aiPutTokenFor(ing, cupIdx) {
    var t = S.turn;
    if (!t) return;
    if (t.step !== 2 && t.step !== 3) return;
    if (!(t.collected[ing] > 0)) return;
    t.selectedIng = ing;
    addToCup(cupIdx);
  }

  /* v2.8.2 — AI 차례 자동 진행: 사람이 「시간의 흐름」을 누르면 곧바로 AI가 플레이한다.
     종료 알림 같은 팝업이 떠 있으면 팝업을 확인한 뒤(confirmEndNotice 등) 이어서 부른다. */
  function aiAutoAdvance() {
    if (!S || !S.ai || S.phase !== 'play') return false;
    if (S.current !== S.ai.seat || S.aiReport || aiRunning) return false;
    if (S.endNotice || S.openReady || S.cookieNotice) return false;
    runAiTurn();
    return true;
  }

  /* AI 차례 실행 — 업그레이드 → 이동 → 담기 → 주문 처리 → 시간의 흐름, 그리고 보드 강조 + 한 줄 요약 */
  function runAiTurn() {
    if (!S || !S.ai || S.phase !== 'play') return;
    if (S.current !== S.ai.seat || S.aiReport || aiRunning) return;
    if (S.endNotice || S.openReady || S.cookieNotice) return;
    var p = S.players[S.ai.seat];
    var human = S.players[(S.ai.seat + 1) % S.n];
    var lv = S.ai.level || 'normal';

    /* v2.8.2: 되돌리기 1칸 = 사람이 「시간의 흐름」을 누르기 직전(내 차례) 상태 — doTimeFlow 가 이미 쌓은 기록을 그대로 쓴다 */
    S.aiPending = false;
    S.aiReport = null;
    S.aiPlaceHi = null;
    pickCup = null;

    var rep = { seat: S.ai.seat, level: lv, path: [], end: null, cookie: 0, jump: false, steps: 0, pawnNo: 1, moved: false, activated: null, activatedId: null, completed: [], spCount: 0, cupLines: [], rush: 0, rushUids: [], disDelta: 0, leftover: 0 };
    var summary = [];
    aiRunning = true;
    try {
      /* 1단계 — 업그레이드 */
      if (S.turn.step === 1) {
        var pick = aiChooseUpgrade(p, lv);
        if (pick) { doActivate(pick); rep.activated = UP_BY_ID[pick].name; rep.activatedId = pick; }
        else skipStep1();
      }
      /* 2~4단계 — 이동 · 담기 · 주문 처리 */
      var chosen = aiPlanTurn(p);
      if (chosen) {
        var t = S.turn;
        var out = chosen.out;
        var plan = chosen.plan;
        t.pawnIdx = chosen.pawnIdx;
        rep.pawnNo = chosen.pawnIdx + 1;
        rep.moved = true;
        rep.steps = out.steps;
        rep.cookie = out.cookie;
        rep.jump = out.jump;
        for (var i = 0; i < out.path.length; i++) {
          if (i > 0 && t.stepsLeft <= 0) useCookie();
          moveOne(out.path[i].r, out.path[i].c);
          if (i === 0 && out.jump) useJump();
          rep.path.push([out.path[i].r, out.path[i].c]);
        }
        rep.end = out.end;
        var cupMap = {};
        for (var a = 0; a < plan.assignments.length; a++) {
          var asg = plan.assignments[a];
          aiPutTokenFor(asg.ing, asg.cup);
          if (!cupMap[asg.cup]) cupMap[asg.cup] = [];
          cupMap[asg.cup].push(ING[asg.ing].name);
        }
        for (var ck in cupMap) rep.cupLines.push({ cup: (+ck) + 1, ings: cupMap[ck] });
        rep.leftover = plan.leftover;
        if (t.step === 2) endMove();
        if (plan.leftover === 0) {
          for (var c = 0; c < plan.completed.length; c++) {
            var comp = plan.completed[c];
            if (S.turn.step < 4 || collectedCount() > 0) break;
            var qslot = p.queue[comp.slot];
            var idx = -1;
            for (var q = 0; q < qslot.length; q++) if (qslot[q].uid === comp.uid) { idx = q; break; }
            if (idx < 0) continue;
            if (matchingCups(p, qslot[idx]).indexOf(comp.cupIdx) < 0) continue;
            processOrder(comp.slot, idx, comp.cupIdx);
            rep.completed.push({ name: comp.name, sp: comp.sp, slot: comp.slot, cup: comp.cupIdx });
            if (comp.sp) rep.spCount++;
          }
        }
      }
      /* 5단계 — 시간의 흐름 (주문 쇄도·대기열 밀기·다음 차례) */
      var humanQ0Before = human.queue[0].length;
      var disBefore = p.dislikes;
      doTimeFlow(true);
      rep.rush = Math.max(0, human.queue[0].length - humanQ0Before);
      /* v2.8.1 — 쇄도로 사람 1번 대기열에 새로 들어온 카드 uid (「내 차례 시작」 후 그 칸을 강조) */
      if (rep.rush > 0) {
        var hq0 = human.queue[0];
        rep.rushUids = hq0.slice(Math.max(0, hq0.length - rep.rush)).map(function (cc) { return cc.uid; });
      }
      rep.disDelta = Math.max(0, p.dislikes - disBefore);
    } finally {
      aiRunning = false;
    }

    if (rep.activated) summary.push('⚡ 「' + rep.activated + '」 활성화(좋아요 −3)');
    if (rep.moved) {
      var seq = rep.path.map(function (rc) { return ING[S.board[rc[0]][rc[1]]].name; }).join('→');
      summary.push('이동 ' + (p.pawns.length > 1 ? rep.pawnNo + '번 말 ' : '') + seq + ' (' + rep.steps + '칸' + (rep.jump ? ' · 🦘점프' : '') + (rep.cookie ? ' · 🍪' + rep.cookie + '개' : '') + ')');
    }
    if (rep.cupLines.length) {
      summary.push('담기 ' + rep.cupLines.map(function (cl) { return '컵' + cl.cup + '에 ' + cl.ings.join('·'); }).join(', '));
    }
    if (rep.completed.length) {
      summary.push(rep.completed.map(function (cc) { return (cc.sp ? '★S ' : '') + '「' + cc.name + '」'; }).join(' + ') + ' 완성 👍+' + rep.completed.length + (rep.spCount ? ' 🍪+' + rep.spCount : ''));
    }
    if (rep.rush > 0) summary.push('주문 쇄도 → ' + human.name + ' 1번에 ' + rep.rush + '장');
    if (rep.disDelta > 0) summary.push('👎 싫어요 +' + rep.disDelta);
    if (rep.leftover > 0) summary.push('못 담은 재료 ' + rep.leftover + '개는 공급처로');
    if (S.closed) summary.push('시작 토큰 CLOSED');

    if (S.phase === 'play' && S.current !== S.ai.seat) {
      S.aiReport = {
        seat: rep.seat, level: lv, path: rep.path, end: rep.end,
        summary: summary.join(' · ') || '차례를 마쳤어요',
        completed: rep.completed, activated: rep.activated, activatedId: rep.activatedId,
        cupLines: rep.cupLines, rush: rep.rush, rushUids: rep.rushUids
      };
      flash('🤖 ' + p.name + ' 차례 완료 — 내역을 확인한 뒤 「내 차례 시작 ➜」를 누르거나 바로 조작하세요');
    } else {
      S.aiReport = null;
    }
    render();
  }

  /* v2.8.2 — AI 결과 강조(보드 이동 경로·컵·완성 주문·쇄도 주문 카드)를 모두 지운다.
     내 차례의 첫 조작(게임말 터치·이동·업그레이드·재료 담기 등) 순간에 부른다. */
  function clearAiResultHi() {
    if (!S) return false;
    var had = false;
    if (S.aiReport) { S.aiReport = null; had = true; }
    if (S.rushHi) { S.rushHi = null; had = true; }
    return had;
  }

  /* v2.8.2 — AI 결과를 보는 중이어도 내 차례의 첫 조작이면 강조를 즉시 지운다.
     지금 누른 조작이 실제로 사람의 차례 행동인지 판단한다. */
  function isHumanTurnAction(act) {
    return act === 'skip1' || act === 'activate' || act === 'cookie' || act === 'jump' ||
      act === 'chip' || act === 'cupclick' || act === 'emptycup' || act === 'processcard' ||
      act === 'process' || act === 'timeflow' || act === 'discardone' || act === 'discardall';
  }

  /* ---------- 점수 계산 (겨울 버전) ---------- */
  function computeResults() {
    var rows = S.players.map(function (p, i) {
      var ups = p.upgrades.filter(function (u) { return u.active; });
      return {
        p: p, idx: i,
        likes: p.likes,
        dislikes: p.dislikes,
        ups: ups.length,
        upsList: ups,
        cookies: p.cookies,
        score: p.likes * 2 + ups.length * 5 - p.dislikes
      };
    });
    rows.sort(function (a, b) { return (b.score - a.score) || (b.likes - a.likes) || (b.cookies - a.cookies); });
    var top = rows[0];
    /* v2.8.7: 동점은 같은 순위 — 공동 1위면 둘 다 🥇 1위 */
    rows.forEach(function (r) {
      r.win = (r.score === top.score && r.likes === top.likes && r.cookies === top.cookies);
      r.rank = 1 + rows.filter(function (x) {
        return x.score > r.score ||
          (x.score === r.score && (x.likes > r.likes || (x.likes === r.likes && x.cookies > r.cookies)));
      }).length;
      r.tieScore = (!r.win && r.score === top.score);
    });
    return rows;
  }

  /* v2.8.7: 종료 순위 통일 — 🥇 1위 · 🥈 2위 · 🥉 3위 · 4위 (5위 이상은 숫자만) */
  function crRankLabel(rank) {
    rank = parseInt(rank, 10) || 0;
    if (rank === 1) return '🥇 1위';
    if (rank === 2) return '🥈 2위';
    if (rank === 3) return '🥉 3위';
    return rank + '위';
  }

  /* ------------------------------------------------------------------ *
   *  5. 통일 1줄 헤더 · 화면 그리기 — 설정
   * ------------------------------------------------------------------ */

  var COFFEE_ICON_SVG = '<svg class="cr-hcof" width="27" height="27" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M3.4 9.4 H14.8 V14 A4.6 4.6 0 0 1 10.2 18.6 H8 A4.6 4.6 0 0 1 3.4 14 Z" fill="#FFF8EC" stroke="#8E5F3D" stroke-width="1.7" stroke-linejoin="round"/>' +
    '<path d="M14.8 10.8 H16.8 A2.4 2.4 0 0 1 16.8 15.4 H14.8" fill="none" stroke="#8E5F3D" stroke-width="1.7"/>' +
    '<path d="M7.4 7 C 6.4 6, 8 5.2, 7 3.8 M11 7 C 10 6, 11.6 5.2, 10.6 3.8" fill="none" stroke="#C9A47E" stroke-width="1.5" stroke-linecap="round"/>' +
    '<path d="M2.8 20.6 H16" stroke="#C9A47E" stroke-width="1.7" stroke-linecap="round"/>' +
    '</svg>';

  /* v2.7 통일 1줄 헤더 — 캐스캐디아(cascadia.js)와 100% 같은 버튼 3종: ← 홈 · 설명서 · 새 게임 */
  var CR_IC_BOOK = '<svg class="cr-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v13.4c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.4v13.4" stroke="currentColor" stroke-width="1.8"/></svg>';
  var CR_IC_SHUFFLE = '<svg class="cr-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4.4c4.6 0 5.6 10 10.2 10H21M3 17h4.4c1.4 0 2.4-.9 3.3-2.2M21 7h-3.4c-1.4 0-2.4.9-3.3 2.2M18.2 4.2L21 7l-2.8 2.8M18.2 14.2L21 17l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function headerHTML() {
    return '<div class="cr-header">' +
      '<button type="button" class="cr-homebtn" data-act="home" title="홈으로">← 홈</button>' +
      '<span class="cr-brand">' + COFFEE_ICON_SVG + '<b>커피 러시 : 겨울</b></span>' +
      '<span class="cr-hgap"></span>' +
      '<button type="button" class="cr-hbtn" data-act="manual">' + CR_IC_BOOK + ' 설명서</button>' +
      '<button type="button" class="cr-hbtn gold" data-act="newgame">' + CR_IC_SHUFFLE + ' 새 게임</button>' +
      '</div>';
  }

  function flashHTML() {
    if (!flashMsg) return '';
    return '<div class="cr-toast">' + esc(flashMsg) + '</div>';
  }

  function upgradeOptHTML(u, set) {
    var on = set.indexOf(u.id) >= 0;
    return '<button type="button" class="cr-upopt' + (on ? ' on' : '') + '" data-act="up" data-id="' + u.id + '" aria-pressed="' + on + '">' +
      '<span class="cr-up-ic">' + upgradeIcon(u.id, 28) + '</span>' +
      '<span class="cr-up-tx"><b>' + u.name + '</b><small>' + u.short + '</small></span>' +
      '<span class="cr-check">' + (on ? '✓' : '') + '</span>' +
      '</button>';
  }

  function miniBoardHTML() {
    var h = '<div class="cr-miniboard">';
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
      if (CFG.boardMode === 'basic') {
        var ing = DEFAULT_BOARD[r][c];
        h += '<span class="cr-minicell mi-' + ing + (ING[ing].spec ? ' spec' : '') + '">' + ingIcon(ing, 24) + '</span>';
      } else {
        if (isSnow(r, c)) h += '<span class="cr-minicell snow">' + SNOW_SVG + '</span>';
        else h += '<span class="cr-minicell"><b>?</b></span>';
      }
    }
    h += '</div>';
    return h;
  }

  function setupHTML() {
    var n = CFG.numPlayers;
    var vsAI = cfgIsAI();
    var nEff = cfgCount();
    var aiLv = aiLevelDef(CFG.aiLevel);
    var eSeat = Math.min(Math.max(0, upEditSeat), nEff - 1);   /* v2.8.3 — 지금 편집 중인 플레이어 자리 */
    upEditSeat = eSeat;
    var npBtns = [[1, '1인 (vs AI)'], [2, '2명'], [3, '3명'], [4, '4명']].map(function (a) {
      var k = a[0];
      return '<button type="button" class="cr-seg' + (k === 1 ? ' ai' : '') + (k === n ? ' on' : '') + '" data-act="np" data-n="' + k + '">' + a[1] + '</button>';
    }).join('');

    var rows = '';
    for (var i = 0; i < 4; i++) {
      var active = i < nEff;
      var isAIPlayer = vsAI && i === 1;
      var col = active ? CFG.colors[i] : i;
      var sw = '';
      for (var ci = 0; ci < COLORS.length; ci++) {
        var onC = active && col === ci;
        sw += '<button type="button" class="cr-sw pc' + ci + (onC ? ' on' : '') + '" data-act="color" data-i="' + i + '" data-c="' + ci + '"' + (active ? '' : ' disabled') +
          ' title="' + COLORS[ci].name + '" aria-label="' + COLORS[ci].name + '" aria-pressed="' + onC + '"></button>';
      }
      var cups = [3, 4].map(function (v) {
        return '<button type="button" class="cr-seg sm' + (CFG.cupCounts[i] === v ? ' on' : '') + '" data-act="cup" data-i="' + i + '" data-v="' + v + '"' + (active ? '' : ' disabled') + '>' + v + '개</button>';
      }).join('');
      var isStart = active && !isAIPlayer && CFG.startSeat === i;
      var nameVal = isAIPlayer ? AI_NAME : (CFG.names[i] || '');
      /* v2.8.3 — 이 플레이어의 업그레이드 타일 4종 (누르면 오른쪽 편집 칸이 이 플레이어로 바뀜) */
      var setI = upSetOf(i);
      var upIcons = '';
      for (var ui = 0; ui < setI.length; ui++) upIcons += '<span class="cr-rowup-ic">' + upgradeIcon(setI[ui], 17) + '</span>';
      if (!setI.length) upIcons = '<span class="cr-rowup-none">⚡</span>';
      var upChip = '<button type="button" class="cr-rowup pc' + col + (active && i === eSeat ? ' on' : '') + (setI.length === 4 ? '' : ' miss') + '" data-act="upsel" data-i="' + i + '"' + (active ? '' : ' disabled') +
        ' aria-pressed="' + (active && i === eSeat) + '" title="업그레이드 타일: ' + esc(upNamesText(setI) || '없음') + ' — 눌러서 바꾸기" aria-label="' + (isAIPlayer ? 'AI' : ('플레이어 ' + (i + 1))) + ' 업그레이드 타일 ' + setI.length + '종 선택 — 바꾸기">' +
        upIcons + (setI.length !== 4 ? '<b class="cr-rowup-miss">' + setI.length + '/4</b>' : '') + '</button>';
      rows += '<div class="cr-prow pc' + col + (active ? '' : ' off') + (isAIPlayer ? ' ai' : '') + '">' +
        '<div class="cr-swatches">' + sw + '</div>' +
        '<input class="cr-namein" data-input="name" data-i="' + i + '" value="' + esc(nameVal) + '" maxlength="10"' + ((active && !isAIPlayer) ? '' : ' disabled') + ' aria-label="' + (isAIPlayer ? 'AI 플레이어' : ('플레이어 ' + (i + 1) + ' 이름')) + '">' +
        upChip +
        '<div class="cr-cupseg" title="사용할 컵 수 — 기본 3개 · 맞춤 4개">' + cups + '</div>' +
        (isAIPlayer
          ? '<span class="cr-aichip">🤖 AI</span>'
          : '<button type="button" class="cr-startbtn' + (isStart ? ' on' : '') + '" data-act="start" data-i="' + i + '"' + (active ? '' : ' disabled') + '>' + (isStart ? '▶ 시작 플레이어' : '시작으로') + '</button>') +
        '</div>';
    }

    var aiRow = vsAI
      ? '<div class="cr-airow"><span class="cr-airow-lb">🤖 AI 난이도</span><div class="cr-cupseg">' +
        AI_LEVELS.map(function (l) {
          return '<button type="button" class="cr-seg sm' + (l.id === CFG.aiLevel ? ' aion' : '') + '" data-act="aidiff" data-v="' + l.id + '" aria-pressed="' + (l.id === CFG.aiLevel) + '">' + l.name + '</button>';
        }).join('') +
        '</div><span class="cr-airow-note">' + esc(aiLv.note) + '</span></div>'
      : '';

    var eSet = upSetOf(eSeat);
    var eIsAI = vsAI && eSeat === 1;
    var eName = eIsAI ? ('🤖 ' + AI_NAME) : ((CFG.names[eSeat] || '').trim() || ('플레이어 ' + (eSeat + 1)));
    var upTabs = '';
    for (var ti = 0; ti < nEff; ti++) {
      var tIsAI = vsAI && ti === 1;
      var tName = tIsAI ? ('🤖 ' + AI_NAME) : ((CFG.names[ti] || '').trim() || ('플레이어 ' + (ti + 1)));
      var tSet = upSetOf(ti);
      upTabs += '<button type="button" class="cr-uptab pc' + CFG.colors[ti] + (ti === eSeat ? ' on' : '') + (tSet.length === 4 ? '' : ' miss') + '" data-act="upsel" data-i="' + ti + '" aria-pressed="' + (ti === eSeat) + '">' +
        '<i></i><span>' + esc(tName) + '</span><b>' + tSet.length + '/4</b></button>';
    }
    var upTiles = UPGRADES.map(function (u) { return upgradeOptHTML(u, eSet); }).join('');
    var upReady = upAllReady();

    return '<div class="cr-root cr-cafe cr-setup">' +
      headerHTML() +
      '<div class="cr-ssub">눈 내리는 겨울 카페 — 손님 주문을 처리하고 <b>평점</b>을 모아 최고의 바리스타가 되어 보세요!</div>' +
      '<div class="cr-sbody">' +
        '<div class="cr-spanel">' +
          '<div class="cr-sec-title">함께하는 바리스타 <span class="cr-sec-note">인원</span><span class="cr-sright">' + npBtns + '</span></div>' +
          '<div class="cr-plist">' + rows + '</div>' +
          aiRow +
          '<div class="cr-info-line">🎴 덱 장수 — <b>2인 70장</b> · <b>3인 80장</b> · <b>4인 90장</b> · <b>2인은 말 2개씩</b>, 상대만 주문 쇄도 · 시간의 흐름 때 카드 1장씩 받는 <b>2인 전용 규칙</b> 자동 적용' + (vsAI ? ' · <b>1인 vs AI</b>는 사람 1명 + AI 1명으로 2인 규칙 그대로!' : '') + '</div>' +
          '<div class="cr-scorebox">' +
            '<div class="cr-scorelb">게임이 끝나면 평점 계산 (겨울 버전)</div>' +
            '<div class="cr-scorerow"><span>👍 좋아요 카드 1장</span><b>+2점</b></div>' +
            '<div class="cr-scorerow"><span>⚡ 활성화한 업그레이드 1개</span><b>+5점</b></div>' +
            '<div class="cr-scorerow"><span>👎 싫어요 카드 1장</span><b>−1점</b></div>' +
            '<div class="cr-scorenote">동점이면 좋아요 수 → 쿠키 수 → 공동 우승 · 플레이 중에는 점수를 표시하지 않고 마지막에 결산해요<br>🍪 쿠키는 <b>0개</b>로 시작 · <b>★S 스페셜티</b> 메뉴를 완성할 때만 +1개</div>' +
          '</div>' +
        '</div>' +
        '<div class="cr-spanel">' +
          '<div class="cr-sec-title">업그레이드 타일 <span class="cr-sec-note">6종 중 4종 · 플레이어별</span><span class="cr-sright"><span class="cr-upcount' + (eSet.length === 4 ? ' ok' : '') + '">' + esc(eName) + ' · ' + eSet.length + '/4 선택</span></span></div>' +
          '<div class="cr-uptabs">' + upTabs + '</div>' +
          '<div class="cr-upgrid">' + upTiles + '</div>' +
          '<div class="cr-rec">첫 게임 추천: 게임말×2 · 꼭짓점×2 · 스페셜티 재료×2 · 대각선 이동 <button type="button" class="cr-link" data-act="uprecommend">추천 조합으로</button><button type="button" class="cr-link" data-act="upapplyall" title="지금 고른 4종을 모든 플레이어에게 똑같이 적용">전원에게 적용</button></div>' +
          '<div class="cr-flowbox"><div class="cr-scorelb">한 차례 흐름 — 차례마다 1 → 5 순서</div><div class="cr-flowrow">' +
            STEP_DEFS.map(function (s, k) { return '<span><i>' + s.n + '</i>' + s.label + '<small>' + s.tag + '</small></span>' + (k < STEP_DEFS.length - 1 ? '<b>›</b>' : ''); }).join('') +
          '</div></div>' +
          '<div class="cr-bmrow">' +
            '<div class="cr-bmtext">' +
              '<div class="cr-sec-title">재료판 배치</div>' +
              '<div class="cr-bmbtns">' +
                '<button type="button" class="cr-seg' + (CFG.boardMode === 'basic' ? ' on' : '') + '" data-act="boardmode" data-mode="basic">기본 배치</button>' +
                '<button type="button" class="cr-seg' + (CFG.boardMode === 'random' ? ' on' : '') + '" data-act="boardmode" data-mode="random">랜덤 4×4</button>' +
              '</div>' +
              '<div class="cr-bmnote">' + (CFG.boardMode === 'random'
                ? '금띠(스페셜티) 타일 4장은 <b>눈송이 칸</b>에만! 나머지 12칸은 커피콩·우유·스팀·얼음 각 3장'
                : '규칙서 기본 4×4 — 커피콩·우유·스팀·얼음 각 3장 + 과일·초콜릿·물·찻잎 각 1장') + '</div>' +
            '</div>' +
            miniBoardHTML() +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="cr-sfoot">' +
        '<div class="cr-snote">업그레이드 타일은 <b>플레이어별</b> 6종 중 4종 선택(기본은 모두 같은 추천 조합) · 컵 4개까지 · 시작 쿠키 <b>0개</b></div>' +
        '<button type="button" class="cr-bigbtn" data-act="startgame"' + (upReady ? '' : ' disabled') + '>☕ 게임 시작 <small>카페 준비부터</small></button>' +
      '</div>' +
      flashHTML() +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  6. 화면 그리기 — 진행 중
   * ------------------------------------------------------------------ */

  function stepsHTML(stepNow) {
    var h = '';
    for (var i = 0; i < STEP_DEFS.length; i++) {
      var s = STEP_DEFS[i];
      var cls = 'cr-step';
      if (stepNow > 0) {
        if (s.n < stepNow) cls += ' done';
        else if (s.n === stepNow) cls += ' cur';
      }
      h += '<span class="' + cls + '"><i>' + (stepNow > 0 && s.n < stepNow ? '✓' : s.n) + '</i>' + s.label + '<small>' + s.tag + '</small></span>';
      if (i < STEP_DEFS.length - 1) h += '<span class="cr-arrow">›</span>';
    }
    return h;
  }

  function topHTML(stepNow) {
    return '<div class="cr-top">' +
      '<div class="cr-steps">' + stepsHTML(stepNow) + '</div>' +
      '<div class="cr-topright">' +
        '<span class="cr-pill" title="남은 주문 카드 더미">주문 덱 <b>' + S.deck.length + '</b>장</span>' +
        '<span class="cr-pill' + (S.closed ? ' closed' : '') + '" title="시작 플레이어 토큰">시작 토큰 <b>' + (S.closed ? 'CLOSED' : 'OPEN') + '</b></span>' +
      '</div>' +
    '</div>';
  }

  function boardHTML() {
    var isPlace = S.phase === 'place';
    var t = S.turn;
    var cur = S.players[S.current];
    var aiSeatNow = S.ai ? S.ai.seat : -1;
    var showMove = (!isPlace && S.phase === 'play' && t && t.step === 2 && S.current !== aiSeatNow && !S.aiReport);
    /* v2.8: AI 차례 내역 — 이동 경로·도착 칸 / 초기 배치 칸 강조 */
    var aiPathMap = {};
    var aiEndKey = null;
    if (S.aiReport && S.aiReport.path) S.aiReport.path.forEach(function (pp) { aiPathMap[pp[0] + '-' + pp[1]] = true; });
    if (S.aiReport && S.aiReport.end) aiEndKey = S.aiReport.end[0] + '-' + S.aiReport.end[1];
    var aiPlaceKey = (S.aiPlaceHi && S.phase === 'place') ? (S.aiPlaceHi.r + '-' + S.aiPlaceHi.c) : null;

    var cells = '';
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 4; c++) {
        var ing = S.board[r][c];
        var def = ING[ing];
        var occ = occAt(r, c);
        var cls = 'cr-cell ing-' + ing + (def.spec ? ' spec' : '');

        if (isPlace) {
          if (S.placement.pending) {
            if (S.placement.pending.r === r && S.placement.pending.c === c) cls += ' cr-from';
          } else if (occ.length === 0) { cls += ' cr-canplace'; }
        } else if (showMove) {
          /* v2.7: 게임말을 눌러도 「이동 가능 칸 네모 · 숫자」 효과는 그리지 않는다 */
          var ownHere = cur.pawns.findIndex(function (pw) { return pw.r === r && pw.c === c; });
          if (t.pawnIdx === null) {
            if (ownHere >= 0) cls += ' cr-pick';
          } else {
            var isFrom = (cur.pawns[t.pawnIdx].r === r && cur.pawns[t.pawnIdx].c === c);
            if (isFrom) cls += ' cr-from';
            if (t.stepsTaken === 0 && ownHere >= 0 && ownHere !== t.pawnIdx) { cls += ' cr-pick'; }
          }
        }

        /* v2.8.2 — 내 말이 현재 올라가 있는 칸: 플레이어 색 굵은 테두리로 선명하게 (내 차례 동안) */
        if (!isPlace && S.phase === 'play' && !S.aiReport && !(S.ai && S.current === aiSeatNow)) {
          for (var mi = 0; mi < cur.pawns.length; mi++) {
            if (cur.pawns[mi].r === r && cur.pawns[mi].c === c) { cls += ' cr-mine pc' + cur.color; break; }
          }
        }

        if (aiPathMap[r + '-' + c]) cls += ' cr-aipath';
        if (aiEndKey === r + '-' + c) cls += ' cr-aiend';
        if (aiPlaceKey === r + '-' + c) cls += ' cr-aiplace';

        var pawns = '';
        if (occ.length) {
          pawns = '<span class="cr-pawns">';
          for (var k = 0; k < occ.length; k++) {
            var o = occ[k];
            var pl = S.players[o.seat];
            var selThis = (showMove && o.seat === S.current && t.pawnIdx !== null && o.idx === t.pawnIdx);
            pawns += '<span class="cr-pawn pc' + pl.color + (selThis ? ' sel' : '') + '" title="' + esc(pl.name) + ' 말">' + pawnIcon(18) +
              '<i>' + esc(pawnTag(pl.name)) + ((pl.pawns.length > 1) ? '·' + (o.idx + 1) : '') + '</i></span>';
          }
          pawns += '</span>';
        }

        cells += '<button type="button" class="' + cls + '" data-act="cell" data-r="' + r + '" data-c="' + c + '" aria-label="' + r + '행 ' + c + '열 ' + def.name + '">' +
          (def.spec ? '<span class="cr-ribbon"></span>' : '') +
          (isSnow(r, c) ? '<span class="cr-snow">' + SNOW_SVG + '</span>' : '') +
          '<span class="cr-ingic">' + ingIcon(ing, 50) + '</span>' +
          '<span class="cr-ingnm">' + def.name + '</span>' +
          pawns +
          '</button>';
      }
    }

    return '<div class="cr-boardwrap">' +
      '<div class="cr-boardtitle">공용 재료 보드 · 4×4</div>' +
      '<div class="cr-board">' + cells + '</div>' +
      '</div>';
  }

  function undoBtnHTML() {
    if (!S) return '';
    if (S.phase === 'place') {
      var cancel = (S.history.length === 0 && !S.placement.pending);
      return '<button type="button" class="cr-btn ghost cr-undo" data-act="undo" title="' + (cancel ? '배치를 취소하고 설정 화면으로 돌아가요' : '직전 배치를 되돌려요') + '">' + (cancel ? '↩ 배치 취소' : '↩ 되돌리기') + '</button>';
    }
    return '<button type="button" class="cr-btn ghost cr-undo" data-act="undo" title="직전 행동을 되돌려요"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>';
  }

  function statusHTML() {
    var isPlace = S.phase === 'place';
    var t = S.turn;
    var p = S.players[S.current];

    if (isPlace) {
      var seat = S.placement.order[S.placement.pos];
      var pl = S.players[seat];
      var stepNo = S.placement.pos + 1;
      var total = S.placement.order.length;
      var label = S.n === 2 ? ((pl.pawns.filter(function (pw) { return pw.r >= 0; }).length + 1) + '번째 말') : '말';
      var pd = S.placement.pending;
      var hint0 = pd
        ? '<b>초기 배치 ' + stepNo + '/' + total + '</b> — <b>' + esc(pl.name) + '</b> 말을 놓았어요! <b>' + ING[pd.ing].name + '</b> 재료를 담을 <b>컵</b>을 눌러 주세요'
        : '<b>초기 배치 ' + stepNo + '/' + total + '</b> — <b>' + esc(pl.name) + '</b>의 ' + label + '을 놓을 빈 칸을 클릭하세요';
      return '<div class="cr-panel cr-status">' +
        '<div class="cr-status-line"><span class="cr-curbadge pc' + pl.color + '"><i></i>' + esc(pl.name) + '</span>' +
        '<span class="cr-hint">' + hint0 + '</span></div>' +
        '<div class="cr-actions">' + undoBtnHTML() + '</div>' +
        '</div>';
    }

    if (S.phase === 'end') {
      return '<div class="cr-panel cr-status">' +
        '<div class="cr-status-line"><span class="cr-curbadge pc' + p.color + '"><i></i>' + esc(p.name) + '</span>' +
        '<span class="cr-hint"><b>마지막 라운드 종료</b> — 확인을 누르면 결산 화면으로 넘어가요</span></div>' +
        '<div class="cr-actions">' + undoBtnHTML() + '</div>' +
        '</div>';
    }

    /* v2.8: AI 차례 내역 — 보드 강조 + 한 줄 요약, 「내 차례 시작 ➜」 (v2.8.2: 바로 조작해도 강조가 지워진다) */
    if (S.aiReport) {
      return '<div class="cr-panel cr-status ai">' +
        '<div class="cr-status-line"><span class="cr-aibadge">🤖 AI 차례 완료</span>' +
        '<span class="cr-hint cr-aihint">' + esc(S.aiReport.summary) + '</span></div>' +
        '<div class="cr-actions"><button type="button" class="cr-btn ai" data-act="aiNext">내 차례 시작 ➜</button>' + undoBtnHTML() + '</div>' +
        '</div>';
    }

    var standing = (t.pawnIdx !== null && t.stepsTaken > 0) ? pawnOnOther(p, t.pawnIdx) : false;
    var tfBtn = '<button type="button" class="cr-btn primary cr-tfbtn" data-act="timeflow">🕒 시간의 흐름</button>';
    var hint = '', acts = '';

    if (t.step === 1) {
      hint = '<b>업그레이드</b> — 활성화할 타일을 누르거나 「다음에 하기」 (선택)';
      acts = '<button type="button" class="cr-btn primary" data-act="skip1">다음에 하기 →</button>';
    } else if (t.step === 2) {
      var canCookie = (t.pawnIdx !== null && p.cookies > 0);
      var canJump = (t.jumpAvail && !t.jumpUsed);
      var stepsMsg = t.pawnIdx === null
        ? '움직일 <b>말</b>을 고르세요'
        : (t.stepsLeft > 0
            ? '남은 <b>' + t.stepsLeft + '칸</b> · 지금까지 ' + t.stepsTaken + '칸'
            : '<b>이동 3칸을 다 썼어요</b> — 🍪 쿠키 사용 (+1칸)으로 1칸 더');
      hint = '<b>이동</b> — ' + stepsMsg + (t.stepsTaken >= 1 ? '' : ' · 1~3칸 (필수)') + (standing ? ' · <b>여기서 멈출 수 없어요!</b>' : '');
      acts = (canJump ? '<button type="button" class="cr-btn jump" data-act="jump">🦘 첫 점프: 첫 칸 포기 · +1칸</button>' : '') +
        '<button type="button" class="cr-btn cookie" data-act="cookie"' + (canCookie ? '' : ' disabled') + '>🍪 쿠키 사용 (+1칸) <small>' + p.cookies + '개</small></button>' + tfBtn;
    } else if (t.step === 3) {
      hint = '<b>재료 담기</b> — 재료 칩 → 컵 순서 · 남는 재료는 ✕ 또는 「남은 재료 버리기」';
      acts = '<button type="button" class="cr-btn discard" data-act="discardall">🗑 남은 재료 버리기</button>' + tfBtn;
    } else {
      hint = '<b>주문 처리</b> — 초록 테두리 주문 카드를 누르면 바로 처리 (선택) · 처리 ' + t.processed + '장';
      acts = tfBtn;
    }

    return '<div class="cr-panel cr-status">' +
      '<div class="cr-status-line"><span class="cr-curbadge pc' + p.color + '"><i></i>' + esc(p.name) + ' 차례</span><span class="cr-hint">' + hint + '</span></div>' +
      '<div class="cr-actions">' + acts + undoBtnHTML() + '</div>' +
      '</div>';
  }

  function playersStripHTML() {
    var curSeat = viewSeat();
    var h = '<div class="cr-players">';
    S.players.forEach(function (p, i) {
      var isCur = (i === curSeat);
      var aiCls = '';
      if (S.ai && i === S.ai.seat && !S.aiPending) {
        if (S.aiReport && S.aiReport.seat === i) aiCls = ' ai-done';
      }
      var ptag = '';
      if (isCur) {
        if (S.phase === 'place') ptag = '배치';
        else if (S.phase === 'play') ptag = '차례';
        else ptag = (S.finalSeat === null || S.finalSeat === undefined) ? '종료' : '보는 중';
      }
      h += '<div class="cr-player pc' + p.color + (isCur ? ' cur' : '') + aiCls + '">' +
        '<div class="cr-pl1"><span class="cr-pdot"></span>' +
        '<span class="cr-pname" title="' + esc(p.name) + '">' + esc(p.name) + '</span>' +
        (ptag ? '<span class="cr-ptag">' + ptag + '</span>' : '') + '</div>' +
        '<div class="cr-pl2">' +
        '<span class="cr-pstat" title="좋아요 카드">👍<b>' + p.likes + '</b></span>' +
        '<span class="cr-pstat" title="싫어요 카드">👎<b>' + p.dislikes + '</b></span>' +
        '<span class="cr-pstat cr-pstat-up" title="활성화한 업그레이드 타일">⚡<b>' + activeUpCount(p) + '</b></span>' +
        '<span class="cr-pstat" title="쿠키 토큰">🍪<b>' + p.cookies + '</b></span>' +
        '</div></div>';
    });
    h += '</div>';
    return h;
  }

  function orderCardHTML(card, slot, idx, owner, aiCls) {
    var T = ORDER_TYPES[card.tid];
    /* v2.7: 재료를 다 담은(step 4, collected 0) 뒤에만 조건 맞는 주문 카드가 초록 테두리로 뜬다 */
    var canProcess = (S.phase === 'play' && S.turn.step >= 4 && collectedCount() === 0 && owner === S.players[S.current]);
    var matches = canProcess ? matchingCups(owner, card) : [];
    var rec = '';
    for (var i = 0; i < T.recipe.length; i++) {
      var ing = T.recipe[i];
      rec += '<span class="cr-ring ri-' + ing + '">' + ingIcon(ing, 26) + '</span>';
    }
    var go = '';
    if (matches.length) {
      go = '<span class="cr-oc-go">' + (matches.length > 1 ? '👆 탭해서 처리 (컵 ' + matches.length + '개 중 선택)' : '👆 탭해서 처리 → 컵 ' + (matches[0] + 1)) + '</span>';
    }
    return '<button type="button" class="cr-ocard' + (T.sp ? ' sp' : '') + (matches.length ? ' match' : '') + (aiCls || '') + '"' +
      (matches.length ? ' data-act="processcard" data-slot="' + slot + '" data-idx="' + idx + '"' : ' disabled') +
      ' title="' + esc(T.name) + ' (' + esc(T.en) + ')">' +
      (T.sp ? '<span class="cr-oc-s">★S</span>' : '') +
      '<span class="cr-oc-name' + (T.sp ? ' has-s' : '') + '">' + esc(T.name) + '</span>' +
      '<span class="cr-oc-rec">' + rec + '</span>' +
      go +
      '</button>';
  }

  function queueHTML() {
    var vs = viewSeat();
    var vp = S.players[vs];
    var rush = (S.rushHi && S.rushHi.seat === vs) ? S.rushHi : null;   /* v2.8.1 — AI 주문 쇄도로 카드가 들어온 대기열 칸 */
    var rushMap = {};
    if (rush && rush.uids) rush.uids.forEach(function (u) { rushMap[u] = 1; });
    /* v2.8.1 — AI가 완성한 주문: 카드는 이미 대기열에서 빠졌으니 대기열 머리글에 강조 칩으로 보여 준다 */
    var doneHtml = '';
    if (S.aiReport && S.aiReport.completed && S.aiReport.completed.length) {
      doneHtml = '<span class="cr-aidone">' + S.aiReport.completed.map(function (cc) {
        return '<span class="cr-aidone-c">✅ ' + (cc.sp ? '★S ' : '') + esc(cc.name) + '</span>';
      }).join('') + '</span>';
    }
    var cols = '';
    for (var s = 0; s < 4; s++) {
      var cards = vp.queue[s];
      var slotRush = !!(rush && rush.slot === s);
      var inner = '';
      if (cards.length === 0) {
        inner = '<div class="cr-empty">비어 있어요</div>';
      } else {
        for (var i = 0; i < cards.length; i++) inner += orderCardHTML(cards[i], s, i, vp, (slotRush && rushMap[cards[i].uid]) ? ' cr-aicard' : '');
      }
      cols += '<div class="cr-slot' + (s === 3 ? ' last' : '') + '">' +
        '<div class="cr-slot-h"><b>' + (s + 1) + '번</b>' +
        (slotRush ? '<span class="cr-rush-tag">🤖 AI 쇄도 +' + rush.uids.length + '</span>' : (s === 3 ? '<span>⚠ 밀리면 싫어요</span>' : '')) +
        '</div>' +
        '<div class="cr-slot-c">' + inner + '</div>' +
        '</div>';
    }
    return '<div class="cr-panel cr-queue">' +
      '<div class="cr-ph"><b>' + esc(vp.name) + '의 주문 대기열</b><span>1번 → 4번 · 시간의 흐름이 지나면 오른쪽으로 한 칸씩 밀려요</span>' + doneHtml +
      '<span class="cr-spec-legend"><b>★S</b> 스페셜티 · 완성 시 🍪+1</span></div>' +
      '<div class="cr-slots">' + cols + '</div>' +
      '</div>';
  }

  function cupsHTML() {
    var vs = viewSeat();
    var vp = S.players[vs];
    var isPlay = S.phase === 'play';
    var t = S.turn;
    var pending = (S.phase === 'place') ? S.placement.pending : null;
    var canPlaceCup = !!pending;
    /* v2.7: 단계 구분 없이 — 재료가 1개라도 생기면(또는 담는 중이면) 바로 컵에 담기 가능 */
    var canAdd = isPlay && vs === S.current && (t.step === 3 || (t.step === 2 && t.pawnIdx !== null && collectedCount() > 0));
    var canEmpty = isPlay && t.step >= 2 && t.step <= 4 && vs === S.current;
    /* v2.8.2 — 재료 담기(3단계): 모은 재료를 칩의 ✕로 1개씩 버리기 */
    var canDiscardOne = isPlay && vs === S.current && t && t.step === 3 && collectedCount() > 0 && !(S.ai && S.current === S.ai.seat) && !S.aiReport;
    /* v2.8.1 — AI가 재료를 담거나 완성 주문에 쓴 컵 강조 */
    var aiCupSet = {};
    if (S.aiReport) {
      (S.aiReport.cupLines || []).forEach(function (cl) { aiCupSet[cl.cup - 1] = 1; });
      (S.aiReport.completed || []).forEach(function (cc) { if (cc.cup != null) aiCupSet[cc.cup] = 1; });
    }

    var cups = '';
    for (var i = 0; i < vp.cups.length; i++) {
      var cup = vp.cups[i];
      var groups = groupIngs(cup);
      var total = 0;
      for (var q = 0; q < groups.length; q++) total += groups[q].n;
      var tokH = total <= 4 ? 44 : total <= 6 ? 38 : 32;
      var tokIcon = total <= 4 ? 32 : total <= 6 ? 28 : 24;
      var body = '';
      if (groups.length === 0) body = '<span class="cr-cup-empty">비어 있어요</span>';
      else {
        for (var g = 0; g < groups.length; g++) {
          body += '<span class="cr-cup-tok ri-' + groups[g].ing + '" style="height:' + tokH + 'px;min-width:' + tokH + 'px">' + ingIcon(groups[g].ing, tokIcon) + (groups[g].n > 1 ? '<b>×' + groups[g].n + '</b>' : '') + '</span>';
        }
      }
      var act = (canAdd || canPlaceCup) ? ' data-act="cupclick" data-i="' + i + '"' : '';
      cups += '<div class="cr-cup' + (canAdd ? ' addable' : '') + (canPlaceCup ? ' pickable' : '') + (aiCupSet[i] ? ' cr-aicup' : '') + '"' + act + '>' +
        '<div class="cr-cup-h"><b>컵 ' + (i + 1) + '</b>' +
        ((canEmpty && cup.length) ? '<button type="button" class="cr-mini" data-act="emptycup" data-i="' + i + '">비우기</button>' : '') +
        '</div>' +
        '<div class="cr-mugwrap"><div class="cr-mug"><div class="cr-mug-in' + (total === 4 ? ' four' : '') + '">' + body + '</div></div><span class="cr-mughandle"></span></div>' +
        '</div>';
    }

    var pend = '';
    var hintTxt = '';
    if (S.phase === 'place') {
      if (pending) {
        pend = '<button type="button" class="cr-chip ri-' + pending.ing + ' sel" disabled>' + ingIcon(pending.ing, 26) + '<b>×1</b></button>';
        hintTxt = '<span class="cr-hint-inline">방금 놓은 칸의 ' + ING[pending.ing].name + ' — 담을 컵을 누르세요!</span>';
      } else {
        pend = '<span class="cr-pend-empty">말을 놓으면 여기에</span>';
        hintTxt = '<span class="cr-hint-inline">초기 배치 — 말을 놓은 뒤 원하는 컵에 담아요</span>';
      }
    } else if (isPlay) {
      var keys = Object.keys(t.collected).filter(function (k) { return t.collected[k] > 0; });
      keys.sort(function (a, b) { return ING_ORDER.indexOf(a) - ING_ORDER.indexOf(b); });
      if (keys.length === 0) pend = '<span class="cr-pend-empty">아직 없어요</span>';
      else {
        for (var k = 0; k < keys.length; k++) {
          var ing = keys[k];
          var chipOn = (t.step === 2 || t.step === 3);
          var sel = (chipOn && t.selectedIng === ing);
          var chipBtn = '<button type="button" class="cr-chip' + (canDiscardOne ? ' has-x' : '') + ' ri-' + ing + (sel ? ' sel' : '') + '" data-act="chip" data-ing="' + ing + '"' + (chipOn ? '' : ' disabled') + '>' + ingIcon(ing, 26) + '<b>×' + t.collected[ing] + '</b></button>';
          if (canDiscardOne) {
            pend += '<span class="cr-chipwrap">' + chipBtn +
              '<button type="button" class="cr-chipx" data-act="discardone" data-ing="' + ing + '" title="' + ING[ing].name + ' 1개 버리기" aria-label="' + ING[ing].name + ' 1개 버리기">✕</button></span>';
          } else {
            pend += chipBtn;
          }
        }
      }
      if (canAdd) hintTxt = '<span class="cr-hint-inline">담을 재료 칩을 고른 뒤 컵을 누르세요</span>';
    } else {
      pend = '<span class="cr-pend-empty">아직 없어요</span>';
    }

    return '<div class="cr-panel cr-cups' + (canPlaceCup ? ' picking' : '') + '">' +
      '<div class="cr-ph"><b>' + esc(vp.name) + '의 컵 ' + vp.cups.length + '개</b>' + hintTxt +
      '<div class="cr-pendwrap"><span class="cr-pend-lb">' + (S.phase === 'place' ? '배치할 재료' : '이번 차례 모은 재료') + '</span>' + pend + '</div></div>' +
      '<div class="cr-cuproW">' + cups + '</div>' +
      '</div>';
  }

  function upsHTML() {
    var vs = viewSeat();
    var vp = S.players[vs];
    var isPlay = S.phase === 'play';
    var t = S.turn;
    var canAct = isPlay && t && t.step === 1 && vs === S.current;
    var aiUpId = (S.aiReport && S.aiReport.activatedId) ? S.aiReport.activatedId : null;   /* v2.8.1 — AI가 활성화한 업그레이드 타일 강조 */

    var tiles = '';
    for (var i = 0; i < vp.upgrades.length; i++) {
      var u = vp.upgrades[i];
      var def = UP_BY_ID[u.id];
      var can = canAct && !u.active;
      var isAIup = !!(aiUpId && aiUpId === u.id);
      tiles += '<button type="button" class="cr-up' + (u.active ? ' on' : '') + (can ? ' can' : '') + (isAIup ? ' cr-aiup' : '') + '"' + (can ? ' data-act="activate" data-id="' + u.id + '"' : '') +
        ' title="' + esc(def.name + ' — ' + def.short) + '">' +
        '<span class="cr-up-ic">' + upgradeIcon(u.id, 46) + '</span>' +
        /* v2.8.1 — 긴 이름은 보기 좋게 두 줄로 정돈 (스페셜티 / 재료×2) */
        '<span class="cr-up-nm">' + esc(def.name).replace(def.name.length >= 8 ? / /g : /$^/, '<br>') + '</span>' +
        '<span class="cr-up-tag">' + (u.active ? '+5' : '뒷면') + '</span>' +
        '</button>';
    }
    return '<div class="cr-panel cr-ups pc' + vp.color + '">' +
      '<div class="cr-ph"><b>⚡ ' + esc(vp.name) + '의 업그레이드 타일</b></div>' +
      '<div class="cr-uprow">' + tiles + '</div>' +
      '</div>';
  }

  function pickCupHTML() {
    if (!pickCup || !S || S.phase !== 'play') return '';
    var p = S.players[S.current];
    var card = p.queue[pickCup.slot] && p.queue[pickCup.slot][pickCup.idx];
    if (!card) return '';
    var T = ORDER_TYPES[card.tid];
    var btns = pickCup.cups.map(function (ci) {
      var groups = groupIngs(p.cups[ci]);
      var rec = '';
      groups.forEach(function (g) {
        rec += '<span class="cr-ring ri-' + g.ing + '">' + ingIcon(g.ing, 24) + '</span>';
      });
      return '<button type="button" class="cr-pickbtn" data-act="pickcup" data-cup="' + ci + '">' +
        '<span class="cr-pickno">컵 ' + (ci + 1) + '</span>' +
        '<span class="cr-pickrec">' + rec + '</span>' +
        '<span class="cr-pickgo">이 컵으로 처리 →</span></button>';
    }).join('');
    return '<div class="cr-pop" data-act="pop-bg">' +
      '<div class="cr-popbox">' +
        '<div class="cr-poptitle">' + (T.sp ? '★S ' : '') + '「' + esc(T.name) + '」 — 일치하는 컵이 ' + pickCup.cups.length + '개예요</div>' +
        '<div class="cr-popsub">어느 컵으로 처리할까요? 그 컵은 비워지고 주문 카드는 좋아요 카드가 돼요' + (T.sp ? ' · ★S 스페셜티 🍪+1' : '') + '</div>' +
        '<div class="cr-pickrow">' + btns + '</div>' +
        '<button type="button" class="cr-btn ghost" data-act="pop-cancel">취소</button>' +
      '</div></div>';
  }

  /* v2.7 — 시작 구분 팝업 ① 카페 준비 */
  function prepPopupHTML() {
    var order = S.placement.order.map(function (seat, i) {
      var pl = S.players[seat];
      return '<span class="cr-prep-pc pc' + pl.color + '"><i></i><b>' + (i + 1) + '</b> ' + esc(pl.name) + '</span>';
    }).join('');
    return '<div class="cr-pop cr-prep" data-act="prep-bg"><div class="cr-prepbox">' +
      '<div class="cr-prep-ic">☕</div>' +
      '<div class="cr-prep-title">카페 준비</div>' +
      '<div class="cr-prep-sub">' + S.n + '인 · 주문 카드 <b>' + S.deck.length + '</b>장 · 시작 플레이어 <b>' + esc(S.players[S.startSeat].name) + '</b></div>' +
      '<div class="cr-prep-list">' +
        '<div class="cr-prep-step"><b>1</b><span>차례 순서대로 <b>게임말</b>을 빈 칸에 놓아요' + (S.n === 2 ? ' (2인은 말 2개씩 번갈아)' : '') + '</span></div>' +
        '<div class="cr-prep-step"><b>2</b><span>말을 놓은 칸의 <b>재료 토큰</b>은 원하는 <b>컵</b>을 눌러 담아요</span></div>' +
        '<div class="cr-prep-step"><b>3</b><span>모두 놓으면 <b>카페 오픈!</b> 팝업과 함께 첫 차례를 시작해요</span></div>' +
      '</div>' +
      '<div class="cr-prep-order-lb">게임말 놓는 순서</div>' +
      '<div class="cr-prep-order">' + order + '</div>' +
      (S.ai ? '<div class="cr-prep-ai">🤖 <b>' + AI_NAME + '</b>는 「' + aiLevelDef(S.ai.level).name + '」 난이도로 저절로 말을 놓고 재료를 컵에 담아요 — 내 차례가 오면 빈 칸을 눌러 주세요</div>' : '') +
      '<button type="button" class="cr-prepbtn" data-act="prepOk">게임말 놓으러 가기 →</button>' +
      '</div></div>';
  }

  /* v2.7 — 시작 구분 팝업 ② 카페 오픈 */
  function openPopupHTML() {
    var first = S.players[S.current];
    return '<div class="cr-pop cr-openpop" data-act="open-bg"><div class="cr-openbox">' +
      '<div class="cr-open-ic">☕</div>' +
      '<div class="cr-open-title">카페 오픈!</div>' +
      '<div class="cr-open-sub">게임말 배치가 끝났어요 — 이제 영업을 시작합니다</div>' +
      '<div class="cr-open-first pc' + first.color + '"><i class="cr-pdot"></i><b>' + esc(first.name) + '</b>부터 첫 차례</div>' +
      '<div class="cr-open-note">이동 → 재료 담기 → 주문 처리(선택) → 🕒 시간의 흐름 순서로 진행해요</div>' +
      '<button type="button" class="cr-openbtn" data-act="openOk">☕ 카페 오픈!</button>' +
      '</div></div>';
  }

  /* v2.7 — ★S 스페셜티 메뉴 완성 🍪 쿠키 +1 알림 팝업 */
  function cookiePopupHTML() {
    if (!S.cookieNotice) return '';
    var p = S.players[S.cookieNotice.by != null ? S.cookieNotice.by : S.current];
    return '<div class="cr-pop cr-cookie" data-act="cookie-bg"><div class="cr-cookiebox">' +
      '<div class="cr-cookie-ic">🍪</div>' +
      '<div class="cr-cookie-title">스페셜티 메뉴 완성!</div>' +
      '<div class="cr-cookie-name">★S ' + esc(S.cookieNotice.name) + '</div>' +
      '<div class="cr-cookie-sub"><b>' + esc(p.name) + '</b> 님 쿠키 <b>+1</b> — 지금 쿠키 <b>' + p.cookies + '개</b></div>' +
      '<div class="cr-cookie-note">🍪 쿠키는 이동 3칸을 다 쓴 뒤 1칸 더 움직일 때 쓸 수 있어요</div>' +
      '<div class="cr-cookie-actions"><button type="button" class="cr-btn ghost" data-act="undo">↩ 되돌리기</button>' +
      '<button type="button" class="cr-btn primary" data-act="cookieOk">확인</button></div>' +
      '</div></div>';
  }

  /* v2.8.3 — 처리할 수 있는 주문이 남았는데 「시간의 흐름」을 누를 때 안내 팝업 */
  function timeflowPopupHTML() {
    if (!S.timeflowPopup) return '';
    var info = S.timeflowPopup;
    var p = S.players[S.current];
    var n = info.orders.length;
    var chips = info.orders.map(function (o) {
      return '<span class="cr-tf-ord' + (o.sp ? ' sp' : '') + '">' + (o.sp ? '★S ' : '') + esc(o.name) + '</span>';
    }).join('');
    return '<div class="cr-pop cr-tfpop" data-act="tf-bg"><div class="cr-tfbox">' +
      '<div class="cr-tf-ic">☕</div>' +
      '<div class="cr-tf-title">처리할 수 있는 주문이 남았어요!</div>' +
      '<div class="cr-tf-sub"><b>' + esc(p.name) + '</b> 님이 지금 가진 재료로 완성할 수 있는 주문 카드가 <b>' + n + '장</b> 있어요.</div>' +
      '<div class="cr-tf-orders">' + chips + '</div>' +
      (info.step === 3 ? '<div class="cr-tf-note">아직 컵에 덜 담은 재료가 있어요 — 컵에 담고 남는 재료는 <b>🗑 남은 재료 버리기</b>로 돌려보낸 뒤 주문을 처리하세요.</div>' : '') +
      '<div class="cr-tf-note">그대로 시간의 흐름을 누르면 이번 차례에 주문을 처리하지 못한 채 넘어가요.</div>' +
      '<div class="cr-tf-actions">' +
        '<button type="button" class="cr-btn ghost" data-act="tf-go">그대로 시간의 흐름</button>' +
        '<button type="button" class="cr-btn primary" data-act="tf-back">돌아가서 처리하기</button>' +
      '</div>' +
      '</div></div>';
  }

  function finalStatusHTML() {
    var p = S.players[S.finalSeat];
    return '<div class="cr-panel cr-status cr-finalstatus">' +
      '<div class="cr-status-line"><span class="cr-curbadge pc' + p.color + '"><i></i>' + esc(p.name) + '</span>' +
      '<span class="cr-hint"><b>마지막 플레이 상태</b> — 👍 좋아요 ' + p.likes + ' · 👎 싫어요 ' + p.dislikes + ' · ⚡ 업그레이드 ' + activeUpCount(p) + ' · 🍪 쿠키 ' + p.cookies + ' · 미처리 주문 ' + queueCount(p) + '장</span></div>' +
      '<div class="cr-legend">게임이 끝난 뒤의 상태라 조작은 할 수 없어요 · 위의 다른 플레이어를 눌러 마지막 상태를 비교하거나 ← 결산 화면으로 돌아가세요</div>' +
      '</div>';
  }

  function gameHTML() {
    var stepNow = (S.phase === 'play') ? S.turn.step : 0;
    return '<div class="cr-root cr-cafe">' +
      headerHTML() +
      topHTML(stepNow) +
      '<div class="cr-body">' +
        '<div class="cr-left">' + boardHTML() + upsHTML() + '</div>' +
        '<div class="cr-right pc' + S.players[viewSeat()].color + '">' + playersStripHTML() + queueHTML() + cupsHTML() + statusHTML() + '</div>' +
      '</div>' +
      flashHTML() +
      '</div>';
  }

  /* v2.6 — 게임 종료 조건(주문 카드 더미 소진 · 싫어요 카드 5장) 달성 알림 팝업: 종료 사유 + 플레이어별 남은 차례 */
  function endNoticeHTML() {
    var n = S.n, start = S.startSeat || 0, by = S.endNotice.by;
    function pos(i) { return (i - start + n) % n; }
    var posT = pos(by), remain = n - 1 - posT, lastSeat = (start + n - 1) % n;
    var byP = S.players[by];
    var rows = '';
    for (var k = 0; k < n; k++) {
      var i = (start + k) % n, pl = S.players[i];
      var done = pos(i) <= posT;
      rows += '<div class="cr-endn-row pc' + pl.color + (done ? ' done' : ' remain') + '">' +
        '<span class="cr-pdot"></span><b class="cr-endn-name">' + esc(pl.name) + '</b>' +
        (i === start ? '<span class="cr-endn-badge first">' + crownSvg(12) + ' 시작</span>' : '') +
        (i === by ? '<span class="cr-endn-badge hit">달성</span>' : '') +
        '<span class="cr-endn-st">' + (done ? '종료' : '1차례 남음') + '</span></div>';
    }
    var hasD = S.endReasons.indexOf('dislike') >= 0, hasK = S.endReasons.indexOf('deck') >= 0;
    var reasons = S.endReasons.map(function (r) { return END_REASON_TEXT[r] || r; }).join(' · ');
    var why;
    if (hasD && hasK) why = '<b>' + esc(byP.name) + '</b> 님 차례에 주문 카드 더미가 바닥났고, 싫어요 카드도 <b>5장</b>이 됐어요';
    else if (hasD) why = '<b>' + esc(byP.name) + '</b> 님의 싫어요 카드가 <b>5장</b>이 됐어요';
    else why = '<b>' + esc(byP.name) + '</b> 님 차례에 주문 카드 더미가 바닥났어요';
    var note;
    if (remain <= 0) {
      note = '<div class="cr-endn-note">추가 차례 없음 · 확인을 누르면 바로 점수판으로 이동해요</div>';
    } else {
      var nextP = S.players[(by + 1) % n], lastP = S.players[lastSeat];
      note = '<div class="cr-endn-note"><span>이번 라운드는 <b>' + esc(lastP.name) + '</b> 님 차례까지예요 — 남은 ' + remain + '명이 한 차례씩 더 둔 뒤 결산해요</span>' +
        '<small>확인을 누르면 ' + esc(nextP.name) + ' 님 차례가 이어져요</small></div>';
    }
    return '<div class="cr-pop cr-endn" data-act="endn-bg"><div class="cr-endn-box">' +
      '<div class="cr-endn-title">🔔 종료 조건 달성 — ' + esc(reasons || '게임 종료') + '</div>' +
      '<div class="cr-endn-sub">' + why + '. 시작 토큰이 <b>CLOSED</b>로 뒤집혔어요 — 이번 라운드가 끝나면 영업을 종료하고 결산해요.</div>' +
      '<div class="cr-endn-list">' + rows + '</div>' + note +
      '<div class="cr-endn-actions"><button type="button" class="cr-btn ghost" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>' +
      '<button type="button" class="cr-btn primary" data-act="endNoticeOk">확인</button></div>' +
      '</div></div>';
  }

  /* ------------------------------------------------------------------ *
   *  7. 화면 그리기 — 종료 · 최종 점수 · 최종 플레이 상태
   * ------------------------------------------------------------------ */

  function endHTML() {
    var rows = computeResults();
    var reasons = S.endReasons.map(function (r) { return END_REASON_TEXT[r] || r; }).join(' · ') || '게임 종료';
    var winners = rows.filter(function (r) { return r.win; });

    var head = '<div class="cr-endhead">' +
      '<div class="cr-endtitle">🎉 영업 종료! 오늘의 결산</div>' +
      '<div class="cr-endsub">' + (winners.length > 1
        ? '🤝 공동 우승 — ' + winners.map(function (r) { return esc(r.p.name); }).join(' · ')
        : '🏆 오늘의 베스트 바리스타 — ' + esc(winners[0].p.name)) + '</div>' +
      '<div class="cr-endreason">종료 사유: ' + esc(reasons) + ' · ' + S.n + '인 · 시작 플레이어 ' + esc(S.players[S.startSeat].name) + ' · 재료판 ' + (S.boardMode === 'random' ? '랜덤 4×4' : '기본 배치') + ' · 동점이면 좋아요 → 쿠키 순</div>' +
      '</div>';

    var totals = { likes: 0, dislikes: 0, ups: 0, cookies: 0 };
    S.players.forEach(function (p) { totals.likes += p.likes; totals.dislikes += p.dislikes; totals.ups += activeUpCount(p); totals.cookies += p.cookies; });
    var stats = '<div class="cr-endstats">' +
      '<span>🎴 남은 주문 덱 <b>' + S.deck.length + '</b>장</span>' +
      '<span>👍 좋아요 합계 <b>' + totals.likes + '</b>장</span>' +
      '<span>👎 싫어요 합계 <b>' + totals.dislikes + '</b>장</span>' +
      '<span>⚡ 활성화 업그레이드 <b>' + totals.ups + '</b>개</span>' +
      '<span>🍪 쿠키 합계 <b>' + totals.cookies + '</b>개</span>' +
      '</div>';

    var cards = '<div class="cr-podium">';
    rows.forEach(function (r) {
      var p = r.p;
      var upChips = '';
      r.upsList.forEach(function (u) {
        upChips += '<span class="cr-endup">' + upgradeIcon(u.id, 14) + UP_BY_ID[u.id].name + '</span>';
      });
      var inactiveChips = '';
      p.upgrades.forEach(function (u) {
        if (!u.active) inactiveChips += '<span class="cr-endup off">뒷면 ' + UP_BY_ID[u.id].name + '</span>';
      });
      r.inactiveChips = inactiveChips;
      cards += '<button type="button" class="cr-pcard pc' + p.color + (r.win ? ' win' : '') + '" data-act="endview" data-i="' + r.idx + '" title="눌러서 ' + esc(p.name) + '의 마지막 플레이 화면 보기">' +
        (r.win ? '<div class="cr-crown">' + crownSvg(40) + '</div>' : '') +
        '<div class="cr-prank">' + crRankLabel(r.rank) + (r.win ? ' · 우승!' : '') + (r.tieScore ? ' <span class="cr-tie">동점 · 동점 규칙에서 밀림</span>' : '') + '</div>' +
        '<div class="cr-phead"><span class="cr-pdot"></span><span class="cr-pname2">' + esc(p.name) + '</span></div>' +
        '<div class="cr-pscore">' + r.score + '<small>점</small></div>' +
        '<div class="cr-break">' +
          '<div><span>👍 좋아요 ' + r.likes + '장 × 2</span><b>+' + (r.likes * 2) + '</b></div>' +
          '<div><span>⚡ 활성화 업그레이드 ' + r.ups + '개 × 5</span><b>+' + (r.ups * 5) + '</b></div>' +
          '<div><span>👎 싫어요 ' + r.dislikes + '장 × (−1)</span><b>−' + r.dislikes + '</b></div>' +
        '</div>' +
        '<div class="cr-upchips">' + (upChips || '<span class="cr-endup none">활성화한 업그레이드 없음</span>') +
          (r.inactiveChips || '') + '</div>' +
        '<div class="cr-pfoot">🍪 쿠키 ' + r.cookies + '개 · 미처리 주문 ' + queueCount(p) + '장<span class="cr-pview">👆 마지막 플레이 화면 보기</span></div>' +
        '</button>';
    });
    cards += '</div>';

    var foot = '<div class="cr-endfoot">' +
      '<div class="cr-endnote">평점 = 좋아요 ×2 <b>+</b> 활성화한 업그레이드 ×5 <b>−</b> 싫어요 ×1 &nbsp;·&nbsp; 동점 → 좋아요 수 → 쿠키 수 → 공동 우승</div>' +
      '<div class="cr-endbtns">' +
        '<button type="button" class="cr-btn ghost" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>' +
        '<button type="button" class="cr-btn primary" data-act="again">🔁 한 번 더 영업!</button>' +
        '<button type="button" class="cr-btn ghost" data-act="tosetup">⚙ 설정 바꾸기</button>' +
        '<button type="button" class="cr-btn ghost" data-act="home">🏠 홈으로</button>' +
      '</div>' +
      '</div>';

    return '<div class="cr-root cr-cafe cr-end">' + headerHTML() + head + stats + cards + foot + flashHTML() + '</div>';
  }

  function finalViewHTML() {
    var seat = S.finalSeat;
    var p = S.players[seat];
    var chips = S.players.map(function (pl, i) {
      return '<button type="button" class="cr-fchip pc' + pl.color + (i === seat ? ' on' : '') + '" data-act="endview" data-i="' + i + '">' + esc(pl.name) + '</button>';
    }).join('');
    return '<div class="cr-root cr-cafe cr-final">' +
      headerHTML() +
      '<div class="cr-finalbar">' +
        '<span class="cr-fb-title"><span class="cr-pdot pc' + p.color + '"></span><b>' + esc(p.name) + '</b>의 마지막 플레이 상태</span>' +
        '<span class="cr-fb-chips">' + chips + '</span>' +
        '<button type="button" class="cr-btn primary" data-act="endback">← 결산 화면으로</button>' +
      '</div>' +
      '<div class="cr-body">' +
        '<div class="cr-left">' + boardHTML() + upsHTML() + '</div>' +
        '<div class="cr-right pc' + S.players[viewSeat()].color + '">' + playersStripHTML() + queueHTML() + cupsHTML() + finalStatusHTML() + '</div>' +
      '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ *
   *  8. 자체 설명서 오버레이 (openManual 콜백이 없을 때만)
   * ------------------------------------------------------------------ */

  function ownManualHTML() {
    return '<div class="cr-ownman" data-act="ownman-bg">' +
      '<div class="cr-ownman-box">' +
        '<div class="cr-ownman-head"><b>📖 커피 러시 : 겨울 — 규칙 요약</b><button type="button" class="cr-mini" data-act="ownman-close">닫기 ✕</button></div>' +
        '<div class="cr-ownman-body">' + MANUAL + '</div>' +
      '</div></div>';
  }

  /* ------------------------------------------------------------------ *
   *  9. 이벤트
   * ------------------------------------------------------------------ */

  function onRootClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || !rootEl || !rootEl.contains(el)) return;
    var act = el.getAttribute('data-act');

    /* --- 공통 1줄 헤더 --- */
    if (act === 'manual') {
      if (opts && typeof opts.openManual === 'function') {
        try { opts.openManual(); return; } catch (err) { /* 폴백 */ }
      }
      ownManualOpen = true; render(); return;
    }
    if (act === 'ownman-close') { ownManualOpen = false; render(); return; }
    if (act === 'ownman-bg') { if (e.target === el) { ownManualOpen = false; render(); } return; }
    if (act === 'home') { if (opts && typeof opts.onHome === 'function') opts.onHome(); return; }
    if (act === 'newgame') {
      if (opts && typeof opts.onNewGame === 'function') { try { opts.onNewGame(); return; } catch (err) {} }
      newGame(); return;
    }

    /* --- 설정 화면 --- */
    if (!S) {
      if (act === 'np') { CFG.numPlayers = +el.getAttribute('data-n'); if (CFG.numPlayers === 1) CFG.startSeat = 0; if (CFG.startSeat >= cfgCount()) CFG.startSeat = 0; if (upEditSeat >= cfgCount()) upEditSeat = 0; render(); return; }
      if (act === 'aidiff') { CFG.aiLevel = el.getAttribute('data-v'); render(); return; }
      if (act === 'color') {
        var i = +el.getAttribute('data-i'), c = +el.getAttribute('data-c');
        if (i >= cfgCount()) return;
        var vsAICfg = cfgIsAI();
        /* v2.8.1 — 1인 vs AI 색 충돌: 사람이 AI 색을 고르면 AI가 남는 다른 색으로 자동 교체 */
        if (vsAICfg && i === 0 && c === CFG.colors[1]) {
          var hOld = CFG.colors[0];
          CFG.colors[0] = c;
          CFG.colors[1] = pickFreeAIColor(c, hOld);
          render(); return;
        }
        /* AI 줄에서 사람 색을 누르면 AI는 그 색을 가질 수 없어 남는 다른 색으로 */
        if (vsAICfg && i === 1 && c === CFG.colors[0]) {
          CFG.colors[1] = pickFreeAIColor(CFG.colors[0], c);
          render(); return;
        }
        for (var k = 0; k < cfgCount(); k++) if (k !== i && CFG.colors[k] === c) CFG.colors[k] = CFG.colors[i];
        CFG.colors[i] = c; render(); return;
      }
      if (act === 'cup') { CFG.cupCounts[+el.getAttribute('data-i')] = +el.getAttribute('data-v'); render(); return; }
      if (act === 'start') { CFG.startSeat = +el.getAttribute('data-i'); render(); return; }
      if (act === 'upsel') {
        var us = +el.getAttribute('data-i');
        if (us >= 0 && us < cfgCount()) { upEditSeat = us; render(); }
        return;
      }
      if (act === 'up') {
        var id = el.getAttribute('data-id');
        var es = Math.min(upEditSeat, cfgCount() - 1);
        var set = upSetOf(es);
        var idx = set.indexOf(id);
        if (idx >= 0) set.splice(idx, 1);
        else if (set.length >= 4) { flash(upOwnerName(es) + ' 업그레이드 타일은 4종까지만 선택해요 — 하나를 먼저 해제해 주세요'); render(); return; }
        else set.push(id);
        render(); return;
      }
      if (act === 'uprecommend') {
        var es2 = Math.min(upEditSeat, cfgCount() - 1);
        CFG.upgradesByPlayer[es2] = RECOMMEND_COMBO.slice();
        flash(upOwnerName(es2) + ' — 첫 게임 추천 조합으로 맞췄어요');
        render(); return;
      }
      if (act === 'upapplyall') {
        var es3 = Math.min(upEditSeat, cfgCount() - 1);
        var srcSet = upSetOf(es3).slice();
        for (var ua = 0; ua < cfgCount(); ua++) CFG.upgradesByPlayer[ua] = srcSet.slice();
        flash('모든 플레이어에게 같은 업그레이드 타일 4종을 적용했어요');
        render(); return;
      }
      if (act === 'boardmode') { CFG.boardMode = el.getAttribute('data-mode'); render(); return; }
      if (act === 'startgame') {
        if (!upAllReady()) { flash('모든 플레이어가 업그레이드 타일을 4종씩 선택해 주세요'); render(); return; }
        startGame(); return;
      }
      return;
    }

    /* --- v2.7: 카페 준비 · 카페 오픈 · 스페셜티 쿠키 팝업 --- */
    if (act === 'prep-bg' || act === 'open-bg' || act === 'cookie-bg') return;
    if (act === 'prepOk') {
      if (S.phase === 'place') {
        S.prepReady = true;
        var firstSeat = S.placement.order[0];
        if (S.ai && firstSeat === S.ai.seat) { aiPlaceAdvance(); return; }
        flash('카페 준비 — ' + S.players[firstSeat].name + '부터 게임말을 놓아요 (빈 칸을 눌러 주세요)');
        render();
      }
      return;
    }
    if (act === 'openOk') {
      if (S.openReady) {
        S.openReady = false;
        flash('☕ 카페 오픈! ' + S.players[S.current].name + '부터 첫 차례를 시작합니다');
        render();
      }
      return;
    }
    if (act === 'cookieOk') { S.cookieNotice = null; render(); return; }

    /* --- v2.8.3: 「시간의 흐름」 확인 팝업 --- */
    if (act === 'tf-bg') return;
    if (act === 'tf-back') { S.timeflowPopup = null; render(); return; }
    if (act === 'tf-go') { S.timeflowPopup = null; doTimeFlow(false, null, true); return; }

    /* --- 종료 조건 달성 알림 팝업 (v2.6) --- */
    if (act === 'endn-bg') return;
    if (act === 'endNoticeOk') { confirmEndNotice(); return; }

    /* --- 종료 화면 · 최종 플레이 상태 --- */
    if (S.phase === 'end') {
      if (act === 'endview') { S.finalSeat = +el.getAttribute('data-i'); pickCup = null; render(); return; }
      if (act === 'endback') { S.finalSeat = null; render(); return; }
      if (act === 'undo') { undoLast(); return; }
      if (act === 'again') { startGame(); return; }
      if (act === 'tosetup') { clearSaved(); S = null; pickCup = null; render(); return; }
      return;
    }

    /* --- 되돌리기 (모든 상황) --- */
    if (act === 'undo') { undoLast(); return; }

    /* --- v2.8.2: AI 차례 — 「내 차례 시작 ➜」 (v2.8.2부터 「차례 넘기기」 없이 시간의 흐름 → 바로 AI 플레이) --- */
    if (act === 'aiNext') {
      if (S.aiReport) {
        var rp = S.aiReport;
        S.aiReport = null;
        /* v2.8.1 — AI 주문 쇄도로 카드가 들어온 사람 1번 대기열 칸을 내 차례 동안 강조 */
        S.rushHi = (rp.rush > 0 && rp.rushUids && rp.rushUids.length) ? { seat: S.current, slot: 0, uids: rp.rushUids.slice() } : null;
        flash('☕ ' + S.players[S.current].name + ' 차례 — 시작해요!');
        render();
      }
      return;
    }

    /* --- 컵 선택 팝업 --- */
    if (act === 'pop-cancel') { pickCup = null; render(); return; }
    if (act === 'pop-bg') { if (e.target === el) { pickCup = null; render(); } return; }
    if (act === 'pickcup') {
      if (!pickCup) return;
      var choose = pickCup; pickCup = null;
      processOrder(choose.slot, choose.idx, +el.getAttribute('data-cup'));
      return;
    }

    /* --- 초기 배치 --- */
    if (act === 'cell') { onCell(+el.getAttribute('data-r'), +el.getAttribute('data-c')); return; }
    if (S.phase === 'place') {
      if (act === 'cupclick') { placePawnToCup(+el.getAttribute('data-i')); return; }
      return;
    }
    if (S.phase !== 'play') return;
    /* v2.8: AI 차례에는 사람이 조작할 수 없다 */
    if (S.ai && S.current === S.ai.seat) return;
    /* v2.8.2: AI 결과 강조를 보는 중이어도 내 차례의 첫 조작이면 강조를 즉시 지우고 그 조작을 그대로 진행한다 */
    if (S.aiReport || S.rushHi) {
      if (!isHumanTurnAction(act)) return;
      clearAiResultHi();
      render();   /* 강조부터 즉시 지운 화면 — 조작 처리에서 다시 그린다 */
    }

    if (act === 'skip1') { skipStep1(); return; }
    if (act === 'activate') { doActivate(el.getAttribute('data-id')); return; }
    if (act === 'cookie') { useCookie(); return; }
    if (act === 'jump') { useJump(); return; }
    if (act === 'discardone') { discardOneCollected(el.getAttribute('data-ing')); return; }
    if (act === 'discardall') { discardAllCollected(); return; }
    if (act === 'chip') {
      var ing = el.getAttribute('data-ing');
      if ((S.turn.step === 2 || S.turn.step === 3) && S.turn.collected[ing] > 0) {
        if (S.turn.step === 2) { if (!endMove()) return; }
        S.turn.selectedIng = (S.turn.selectedIng === ing) ? null : ing;
        render();
      }
      return;
    }
    if (act === 'cupclick') { if (S.turn.step === 2 || S.turn.step === 3) addToCup(+el.getAttribute('data-i')); return; }
    if (act === 'emptycup') { emptyCup(+el.getAttribute('data-i')); return; }
    if (act === 'processcard') { onProcessCard(+el.getAttribute('data-slot'), +el.getAttribute('data-idx')); return; }
    if (act === 'process') { processOrder(+el.getAttribute('data-slot'), +el.getAttribute('data-idx'), +el.getAttribute('data-cup')); return; }
    if (act === 'timeflow') { doTimeFlow(); return; }
  }

  function onCell(r, c) {
    if (!S) return;
    if (S.phase === 'place') { placePawn(r, c); return; }
    if (S.phase !== 'play' || S.openReady) return;
    if (S.ai && S.current === S.ai.seat) return;   // v2.8: AI 차례에는 사람 조작 불가
    var t = S.turn, p = S.players[S.current];
    /* v2.8.2: AI 결과를 보는 중이라도 내 말 터치·이동이 내 차례의 첫 조작이면 강조를 즉시 지우고 진행한다 */
    if (S.aiReport || S.rushHi) {
      var boardAct = false;
      if (t.step === 1) {
        boardAct = p.pawns.some(function (pw) { return pw.r === r && pw.c === c; });
      } else if (t.step === 2) {
        boardAct = p.pawns.some(function (pw) { return pw.r === r && pw.c === c; }) ||
          (t.pawnIdx !== null && isValidTarget(p, t.pawnIdx, r, c)) ||
          (t.pawnIdx !== null && t.stepsLeft <= 0 && isAdjacentCell(p, t.pawnIdx, r, c));
      }
      if (!boardAct) return;
      clearAiResultHi();
      render();   /* 강조부터 즉시 지운 화면 — 아래 조작 처리에서 다시 그린다 */
    }
    if (t.step === 1) {
      /* v2.7: 업그레이드를 건너뛰고 바로 움직이려면 게임말을 누르면 된다 (「다음에 하기」와 같은 효과) */
      var ownAt1 = -1;
      for (var q = 0; q < p.pawns.length; q++) if (p.pawns[q].r === r && p.pawns[q].c === c) { ownAt1 = q; break; }
      if (ownAt1 < 0) return;
      pushUndo();
      t.step = 2;
      if (t.pawnIdx === null) t.pawnIdx = ownAt1;
      render();
      return;
    }
    if (t.step !== 2) return;
    var ownIdx = -1;
    for (var i = 0; i < p.pawns.length; i++) if (p.pawns[i].r === r && p.pawns[i].c === c) { ownIdx = i; break; }

    if (t.pawnIdx === null) {
      if (ownIdx >= 0) { t.pawnIdx = ownIdx; flash(p.name + ': ' + (ownIdx + 1) + '번째 말을 골랐어요 — 옆 칸을 누르면 이동해요'); render(); }
      return;
    }
    if (t.stepsTaken === 0 && ownIdx >= 0 && ownIdx !== t.pawnIdx) {
      t.pawnIdx = ownIdx; flash(p.name + ': ' + (ownIdx + 1) + '번째 말로 바꿨어요 (이동을 시작하면 바꿀 수 없어요)'); render(); return;
    }
    if (isValidTarget(p, t.pawnIdx, r, c)) { moveOne(r, c); return; }
    if (t.stepsLeft <= 0 && isAdjacentCell(p, t.pawnIdx, r, c)) {
      flash('이동 3칸을 다 썼어요 — 🍪 쿠키 사용 (+1칸) 버튼을 누르면 1칸 더 이동할 수 있어요');
      render(); return;
    }
  }

  function onRootInput(e) {
    var t = e.target;
    if (!t || t.getAttribute('data-input') !== 'name') return;
    var i = +t.getAttribute('data-i');
    if (i >= 0 && i < 4) CFG.names[i] = t.value;
  }

  /* ------------------------------------------------------------------ *
   *  10. 마운트 / CSS
   * ------------------------------------------------------------------ */

  var CSS = `
.cr-root{--ink:#4A3226; --ink2:#6B4A33; --muted:#8A6F5C; --cream:#FFF8EC; --paper:#FFFBF4; --line:#E6C9A8;
  position:absolute; inset:0; width:100%; height:100%; display:flex; flex-direction:column; overflow:hidden;
  font-family:'Jua','Tmoney RoundWind','TMW',-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;
  color:var(--ink); background:radial-gradient(900px 460px at 10% -10%,#FFFAF1 0%,rgba(255,250,241,0) 60%),radial-gradient(800px 480px at 105% 110%,#F3DDBE 0%,rgba(243,221,190,0) 60%),linear-gradient(180deg,#FBF1E0 0%,#F5E5CE 100%);
  padding:6px 10px 8px; gap:5px; box-sizing:border-box; -webkit-user-select:none; user-select:none; line-height:1.2; text-align:left; font-size:13px;}
.cr-root *{box-sizing:border-box;}
.cr-root :where(button){font-family:inherit; color:inherit; border:none; background:none; cursor:pointer; padding:0; margin:0;}
.cr-root :where(button):disabled{cursor:default;}
.cr-root b{font-weight:800;}
.cr-root .pc0{--pc:#D8434E; --pcd:#9E2530; --pcl:#FBD9DC; --pcsoft:rgba(216,67,78,.18);}
.cr-root .pc1{--pc:#E8A61E; --pcd:#A56F06; --pcl:#FCEFC8; --pcsoft:rgba(232,166,30,.18);}
.cr-root .pc2{--pc:#3574C9; --pcd:#204E94; --pcl:#D7E6FA; --pcsoft:rgba(53,116,201,.18);}
.cr-root .pc3{--pc:#3F9553; --pcd:#286A39; --pcl:#D8EFDD; --pcsoft:rgba(63,149,83,.18);}

/* ───── 통일 1줄 헤더 (v2.7 — 캐스캐디아와 동일한 버튼 3종) ───── */
.cr-header{flex:0 0 48px; min-height:0; display:flex; align-items:center; gap:8px; padding:0 2px; min-width:0;}
.cr-homebtn{display:inline-flex; align-items:center; justify-content:center; height:34px; padding:0 14px; border-radius:11px; background:#FFFDF7; border:1.5px solid #D9D1BD; font-weight:800; font-size:14px; color:#33493C; white-space:nowrap; flex:none; box-shadow:0 2px 0 #E3DCC9;}
.cr-homebtn:active{transform:translateY(1px); box-shadow:none;}
.cr-hbtn{display:inline-flex; align-items:center; justify-content:center; gap:6px; height:34px; padding:0 12px; border-radius:11px; background:#FFFDF7; border:1.5px solid #D9D1BD; font-weight:700; font-size:14px; color:#33493C; white-space:nowrap; flex:none; box-shadow:0 2px 0 #E3DCC9;}
.cr-hbtn:hover{filter:brightness(1.03);}
.cr-hbtn.gold{background:#F6E3B4; border-color:#D9B25C; color:#6A4B10;}
.cr-hbtn:active{transform:translateY(1px); box-shadow:none;}
.cr-hic{width:1em; height:1em; display:inline-block; vertical-align:-0.14em; flex:none;}
.cr-brand{display:inline-flex; align-items:center; gap:7px; min-width:0; flex:0 0 auto; font-weight:800; font-size:20px; letter-spacing:-.02em; white-space:nowrap; color:#4A3226;}
.cr-hcof{width:27px; height:27px; display:block; flex:0 0 auto; filter:drop-shadow(0 1px 1px rgba(120,80,30,.22));}
.cr-hgap{flex:1 1 auto; min-width:0;}

/* ───── 상단 단계 · 덱 ───── */
.cr-top{flex:0 0 30px; display:flex; align-items:center; gap:8px; min-width:0;}
.cr-steps{flex:1 1 auto; display:flex; align-items:center; justify-content:center; gap:3px; min-width:0;}
.cr-step{display:inline-flex; align-items:center; gap:4px; height:29px; padding:0 9px; border-radius:999px; background:#F3E6D3; border:1.5px solid #E3CDB0; color:#8A6F5C; font-size:12.5px; font-weight:700; white-space:nowrap;}
.cr-step i{font-style:normal; width:17px; height:17px; border-radius:50%; background:#D8BE9C; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:10.5px; font-weight:800;}
.cr-step small{font-size:10px; opacity:.85; margin-left:1px;}
.cr-step.cur{background:#FFF4DC; border-color:#E8963A; color:#7A4A12; box-shadow:0 0 0 2px rgba(232,150,58,.25);}
.cr-step.cur i{background:#E8963A;}
.cr-step.done{background:#EAF5E9; border-color:#9CCB96; color:#3F7A4A;}
.cr-step.done i{background:#57A97C;}
.cr-arrow{color:#C9AE8C; font-weight:800; font-size:13px;}
.cr-topright{flex:0 0 auto; display:flex; align-items:center; gap:5px;}
.cr-pill{font-size:12px; font-weight:700; background:#FFF8EC; border:1.5px solid #E3CDB0; border-radius:999px; padding:4px 10px; color:#6B4A33; white-space:nowrap;}
.cr-pill b{color:#4A3226;}
.cr-pill.closed{border-color:#D8434E; color:#A62A35; background:#FBE4E4;}

/* ───── 몸통 ───── */
.cr-body{flex:1 1 auto; min-height:0; display:flex; gap:10px;}
.cr-left{flex:0 0 452px; width:452px; max-width:452px; min-width:0; display:flex; flex-direction:column; gap:6px; min-height:0;}
.cr-right{flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:5px; min-height:0;}

/* ───── 공용 재료 보드 ───── */
.cr-boardwrap{flex:0 0 auto; background:linear-gradient(180deg,#CB9866,#A9744A); border:3px solid #8E5F3D; border-radius:18px; padding:0 10px 10px; box-shadow:0 4px 0 #7A4E30,0 8px 16px rgba(80,40,10,.18);}
.cr-boardtitle{height:22px; display:flex; align-items:center; justify-content:center; font-size:12.5px; font-weight:800; color:#FFF3DF; letter-spacing:.4px;}
.cr-board{display:grid; grid-template-columns:repeat(4,1fr); gap:4px;}
.cr-cell{position:relative; aspect-ratio:1/1; width:100%; border-radius:12px; border:2px solid #C9B294; background:#F9F0E1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; overflow:hidden; box-shadow:inset 0 -3px 0 rgba(0,0,0,.07); transition:transform .08s; cursor:default; padding:0;}
.cr-cell.ing-bean{background:#F0DFCB; border-color:#7A4A26;}
.cr-cell.ing-milk{background:#F6F1E7; border-color:#9AA3AD;}
.cr-cell.ing-steam{background:#FCE5DF; border-color:#D65A4A;}
.cr-cell.ing-ice{background:#E0F1FB; border-color:#6FB5DD;}
.cr-cell.ing-fruit{background:#FDE9D0; border-color:#E8862A;}
.cr-cell.ing-water{background:#DFEAF9; border-color:#3B7FC8;}
.cr-cell.ing-tea{background:#E4F1DC; border-color:#4C8B3B;}
.cr-cell.ing-choc{background:#ECDAC3; border-color:#6E4527;}
.cr-cell.cr-canplace{cursor:pointer; box-shadow:0 0 0 3px #8FCB8A,inset 0 -3px 0 rgba(0,0,0,.07);}
.cr-cell.cr-canplace:active,.cr-cell.cr-can:active{transform:scale(.97);}
.cr-cell.cr-can{cursor:pointer; box-shadow:0 0 0 3px #FFD24D,0 0 0 5px rgba(255,210,77,.4),inset 0 -3px 0 rgba(0,0,0,.07); z-index:2;}
.cr-cell.cr-reach{box-shadow:0 0 0 2px rgba(255,210,77,.6),inset 0 -3px 0 rgba(0,0,0,.07);}
.cr-cell.cr-from{box-shadow:0 0 0 3px #57A97C,inset 0 -3px 0 rgba(0,0,0,.07);}
/* v2.2: 반짝임 애니메이션 제거 — 선명한 고정 테두리 */
.cr-cell.cr-pick{cursor:pointer; box-shadow:0 0 0 3px #E8963A,0 0 0 6px rgba(232,150,58,.28);}
.cr-ribbon{position:absolute; left:0; top:0; width:38px; height:38px; overflow:hidden; pointer-events:none;}
.cr-ribbon::after{content:""; position:absolute; left:-16px; top:9px; width:60px; height:12px; background:linear-gradient(180deg,#FFE07A,#F0B233); transform:rotate(-45deg); box-shadow:0 1px 2px rgba(120,80,0,.3);}
.cr-snow{position:absolute; right:3px; top:3px; opacity:.7; pointer-events:none; line-height:0;}
.cr-ingic{display:flex; align-items:center; justify-content:center; margin-top:2px; line-height:0;}
.cr-ingnm{font-size:11.5px; font-weight:800; color:#6B4A33; letter-spacing:-.2px;}
.cr-dist{position:absolute; right:5px; bottom:5px; min-width:19px; height:19px; padding:0 4px; border-radius:999px; background:#E8963A; color:#fff; font-size:11px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 1px 2px rgba(0,0,0,.2);}
.cr-passlb{position:absolute; left:5px; bottom:5px; font-size:9.5px; font-weight:800; background:#7B6A5A; color:#fff; border-radius:6px; padding:1px 4px;}
.cr-pawns{position:absolute; left:4px; top:4px; display:flex; gap:2px; z-index:3;}
.cr-pawn{width:32px; height:32px; border-radius:50%; background:var(--pc); border:2.5px solid #fff; box-shadow:0 2px 4px rgba(0,0,0,.25); display:flex; align-items:center; justify-content:center; position:relative; line-height:0;}
.cr-pawn i{position:absolute; bottom:-7px; left:50%; transform:translateX(-50%); font-style:normal; font-size:8.5px; font-weight:800; background:var(--pcd); color:#fff; border-radius:6px; padding:0 3px; white-space:nowrap; line-height:11px;}
.cr-pawn.sel{outline:3px solid #FFD24D; outline-offset:1px;}

/* ───── 패널 공통 ───── */
.cr-panel{background:var(--paper); border:2px solid var(--line); border-radius:14px; padding:5px 8px; min-height:0; flex:0 0 auto;}
.cr-ph{display:flex; align-items:center; gap:7px; font-size:13px; margin-bottom:3px; white-space:nowrap; min-height:24px;}
.cr-ph>b{color:#6B4426; flex:0 0 auto; font-size:13px;}
.cr-ph>span{font-size:10.5px; color:var(--muted); overflow:hidden; text-overflow:ellipsis; min-width:0;}
.cr-hint-inline{font-size:11px; color:#B16E1C; font-weight:800; flex:0 0 auto;}

/* ───── 플레이어 현황 스트립 (2줄 컴팩트) ───── */
.cr-players{flex:0 0 auto; display:flex; gap:5px;}
.cr-player{flex:1 1 0; min-width:0; display:flex; flex-direction:column; justify-content:center; gap:1px; background:var(--paper); border:2px solid var(--line); border-radius:12px; padding:2px 7px; overflow:hidden; white-space:nowrap; height:46px;}
.cr-player.cur{border-color:var(--pc); background:var(--pcl);}
.cr-pl1{display:flex; align-items:center; gap:4px; min-width:0; height:18px;}
.cr-pl2{display:flex; align-items:center; gap:7px; min-width:0; height:18px;}
.cr-pdot{flex:0 0 auto; width:11px; height:11px; border-radius:50%; background:var(--pc); border:1.5px solid #fff; box-shadow:0 0 0 1px var(--pcd); display:inline-block;}
.cr-pname{font-size:13.5px; font-weight:800; color:var(--ink); overflow:hidden; text-overflow:ellipsis; flex:0 1 auto; min-width:0; line-height:1.1;}
.cr-ptag{font-size:9.5px; font-weight:800; background:var(--pc); color:#fff; border-radius:6px; padding:1px 5px; flex:0 0 auto; line-height:1.25;}
.cr-pstat{font-size:11.5px; color:var(--ink2); display:inline-flex; align-items:center; gap:1px; flex:0 0 auto; line-height:1;}
.cr-pstat b{font-size:12.5px; color:var(--ink); margin-left:1px;}
.cr-pstat-up{background:#FFE9A8; border:1.5px solid #E3B341; border-radius:999px; padding:0 5px 0 3px; height:19px; color:#7A5200;}
.cr-pstat-up b{color:#5C3D00;}

/* ───── 주문 대기열 ───── */
.cr-queue{flex:1 1 auto; display:flex; flex-direction:column; min-height:0;}
.cr-spec-legend{margin-left:auto; flex:0 0 auto; font-size:11px; font-weight:800; color:#7A5200; background:linear-gradient(180deg,#FFF6D8,#FFE9A6); border:1.5px solid #E2B64B; border-radius:999px; padding:2px 9px; white-space:nowrap;}
.cr-spec-legend b{color:#B77A08; font-size:12px;}
.cr-slots{flex:1 1 auto; min-height:0; display:flex; gap:4px;}
.cr-slot{flex:1 1 0; min-width:0; display:flex; flex-direction:column; background:#F8EEDD; border:1.5px solid #E3CDB0; border-radius:10px; padding:3px; min-height:0;}
.cr-slot.last{background:#FDEDEA; border-color:#EFB7AE;}
.cr-slot-h{flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; font-size:11px; font-weight:800; color:var(--muted); padding:0 2px 2px;}
.cr-slot-h b{color:var(--ink2); font-size:12px;}
.cr-slot.last .cr-slot-h span{color:#B4463A; font-size:9px;}
.cr-slot-c{flex:1 1 auto; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:3px; scrollbar-width:thin;}
.cr-empty{font-size:10.5px; color:#B39B85; text-align:center; margin:auto 0; padding:8px 0;}
.cr-ocard{position:relative; background:#FFFDF8; border:1.5px solid #E0C9AA; border-radius:9px; padding:4px 5px 5px; box-shadow:0 1px 0 rgba(120,80,30,.08); display:flex; flex-direction:column; align-items:stretch; gap:2px; flex:0 0 auto; text-align:left; width:100%;}
.cr-ocard:disabled{opacity:1;}
.cr-ocard.sp{border:2px solid #E2B64B; background:linear-gradient(180deg,#FFFDF4,#FFF3D4);}
.cr-ocard.match{border-color:#3E9B52; box-shadow:0 0 0 2.5px rgba(91,174,106,.32); background:#F2FBF0; cursor:pointer;}
.cr-ocard.match:active{transform:scale(.98);}
.cr-oc-s{position:absolute; left:-2px; top:4px; height:19px; padding:0 7px 0 4px; display:inline-flex; align-items:center; font-size:11px; font-weight:900; color:#5C3A00; letter-spacing:-.2px; background:linear-gradient(180deg,#FFE785,#F0B233); border-radius:0 9px 9px 0; clip-path:polygon(0 0,100% 0,calc(100% - 5px) 50%,100% 100%,0 100%); box-shadow:0 1px 2px rgba(120,80,0,.25); line-height:1;}
.cr-oc-name{font-size:13px; font-weight:800; color:var(--ink); line-height:1.14; letter-spacing:-.2px; white-space:normal; word-break:keep-all; padding-left:1px;}
.cr-oc-name.has-s{padding-left:29px; min-height:19px;}
.cr-oc-rec{display:flex; gap:3px; flex-wrap:wrap;}
.cr-ring{width:29px; height:29px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; border:2px solid var(--rb,#C9B294); background:var(--rbg,#F4E9D8); line-height:0; flex:0 0 auto;}
.cr-ring svg,.cr-chip svg,.cr-cup-tok svg{display:block;}
.ri-bean{--rb:#7A4A26; --rbg:#F1DFC9;}
.ri-milk{--rb:#8D97A3; --rbg:#F6F1E7;}
.ri-steam{--rb:#D65A4A; --rbg:#FCE5DF;}
.ri-ice{--rb:#5AA7D6; --rbg:#E0F1FB;}
.ri-fruit{--rb:#E8862A; --rbg:#FDE9D0;}
.ri-water{--rb:#3B7FC8; --rbg:#DFEAF9;}
.ri-tea{--rb:#4C8B3B; --rbg:#E4F1DC;}
.ri-choc{--rb:#6E4527; --rbg:#ECDAC3;}
.cr-oc-go{font-size:11px; font-weight:800; color:#2E7A40; background:#E2F5E0; border:1px solid #9CCB96; border-radius:6px; padding:1px 4px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}

/* ───── 컵 (머그) · 모은 재료 ───── */
.cr-cups{flex:0 0 auto;}
.cr-cups.picking{border-color:#E8963A; box-shadow:0 0 0 3px rgba(232,150,58,.22);}
.cr-cups .cr-ph{min-height:38px;}
.cr-pendwrap{margin-left:auto; display:flex; align-items:center; gap:4px; flex:0 0 auto; height:36px; min-height:36px;}
.cr-pend-lb{font-size:10.5px; color:var(--muted); font-weight:700;}
.cr-pend-empty{font-size:10.5px; color:#B39B85;}
.cr-chip{display:inline-flex; align-items:center; gap:2px; height:36px; padding:0 8px 0 3px; border-radius:999px; border:2px solid #E3CDB0; background:#fff; font-size:13px; font-weight:800; color:var(--ink); line-height:1;}
.cr-chip b{margin-left:2px;}
.cr-chip:disabled{opacity:.95;}
.cr-chip:not(:disabled){cursor:pointer;}
.cr-chip.sel{border-color:#E8963A; background:#FFF1D8; box-shadow:0 0 0 3px rgba(232,150,58,.32);}
.cr-cuproW{display:flex; gap:6px;}
.cr-cup{flex:1 1 0; min-width:0; background:#F8EEDD; border:2px solid #D9C3A4; border-radius:14px; padding:3px 6px 4px; display:flex; flex-direction:column; height:139px;}
.cr-cup.addable{cursor:pointer; border-color:#E8963A; background:#FFF7E8; box-shadow:0 0 0 2px rgba(232,150,58,.25);}
.cr-cup.addable:active{background:#FFEED2;}
.cr-cup.pickable{cursor:pointer; border-color:#E8963A; background:#FFF7E8; box-shadow:0 0 0 3px rgba(232,150,58,.4);}
.cr-cup.pickable:active{background:#FFEED2;}
.cr-cup-h{flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; font-size:12px; font-weight:800; color:var(--ink2); height:22px; padding:0 1px;}
.cr-mini{font-size:10.5px; font-weight:800; padding:3px 8px; border-radius:999px; border:1.5px solid #D8BE9C; background:#FFF8EC; color:#6B4A33; white-space:nowrap; line-height:1.15;}
.cr-mugwrap{flex:1 1 auto; min-height:0; display:flex; align-items:stretch; gap:2px;}
.cr-mug{flex:1 1 auto; min-width:0; position:relative; border:3px solid #8E5F3D; border-radius:9px 9px 26px 26px / 9px 9px 34px 34px; background:linear-gradient(180deg,#FFFFFF 0%,#FBF5EB 46%,#F1E5D2 100%); box-shadow:inset 0 3px 0 rgba(142,95,61,.18),0 2px 3px rgba(90,55,25,.18); overflow:hidden; display:flex;}
.cr-mug::before{content:""; position:absolute; left:0; top:0; right:0; height:5px; background:linear-gradient(180deg,#B9855C,#8E5F3D); opacity:.75;}
.cr-mug-in{flex:1 1 auto; min-width:0; display:flex; flex-wrap:wrap; align-content:center; justify-content:center; gap:3px; padding:6px 5px 5px; overflow:hidden;}
/* v2.1: 재료를 4개 담으면 3+1이 아니라 2×2 바둑판 배치 */
.cr-mug-in.four{display:grid; grid-template-columns:repeat(2,max-content); grid-template-rows:repeat(2,max-content); justify-content:center; align-content:center; justify-items:center; align-items:center; gap:3px;}
.cr-mughandle{flex:0 0 22px; width:22px; margin:20px 0 16px -2px; border:4px solid #8E5F3D; border-left:none; border-radius:0 16px 16px 0; background:transparent; display:block;}
.cr-cup-tok{display:inline-flex; align-items:center; justify-content:center; gap:1px; font-size:12.5px; font-weight:800; color:var(--ink); background:#fff; border:2px solid var(--rb,#E3CDB0); border-radius:11px; padding:0 3px; line-height:1; box-shadow:0 1px 2px rgba(90,55,25,.14);}
.cr-cup-tok b{margin-left:1px; font-size:12px;}
.cr-cup-empty{font-size:11px; color:#B39B85; margin:auto;}

/* ───── 업그레이드 타일 (보드 아래) — v2.1 2×2 배열 ───── */
.cr-ups{flex:1 1 auto; display:flex; flex-direction:column; justify-content:center; min-width:0; overflow:hidden;}
.cr-uprow{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; min-width:0;}
.cr-up{min-width:0; height:40px; display:flex; flex-direction:row; align-items:center; justify-content:flex-start; gap:5px; padding:2px 22px 2px 4px; border-radius:10px; border:2px solid var(--pc); background:#FFFBF2; color:var(--ink); text-align:left; position:relative; overflow:hidden; box-shadow:0 2px 0 rgba(120,80,30,.16);}
.cr-up.on{background:linear-gradient(180deg,var(--pc),var(--pcd)); border-color:var(--pcd); color:#fff; box-shadow:0 2px 0 rgba(60,30,10,.28);}
.cr-up.can{border-color:#FFB800; cursor:pointer; box-shadow:0 0 0 2px rgba(255,184,0,.45);}
.cr-up-ic{flex:0 0 auto; width:24px; height:24px; border-radius:7px; background:var(--pc); display:flex; align-items:center; justify-content:center; line-height:0;}
.cr-up.on .cr-up-ic{background:rgba(255,255,255,.25);}
.cr-up-nm{flex:1 1 auto; min-width:0; font-size:12px; font-weight:800; line-height:1.12; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; letter-spacing:-.3px;}
.cr-up-tag{position:absolute; right:2px; top:2px; font-size:8.5px; font-weight:800; background:var(--pcl); color:var(--pcd); border-radius:6px; padding:0 4px; line-height:1.3;}
.cr-up.on .cr-up-tag{background:rgba(255,255,255,.92); color:var(--pcd);}

/* ───── 상태 · 액션 (컵 아래) ───── */
.cr-status{flex:0 0 auto; background:var(--paper); border:2px solid var(--line); border-radius:14px; padding:5px 10px; display:flex; flex-direction:column; gap:4px; overflow:hidden;}
.cr-status-line{display:flex; align-items:center; gap:6px; font-size:13px; color:var(--ink); min-height:23px;}
.cr-curbadge{flex:0 0 auto; display:inline-flex; align-items:center; gap:4px; background:var(--pcl); color:var(--pcd); border-radius:999px; padding:2px 9px; font-size:12px; font-weight:800; border:1.5px solid var(--pc); white-space:nowrap;}
.cr-curbadge i{width:8px; height:8px; border-radius:50%; background:var(--pc);}
.cr-hint{font-size:12.5px; line-height:1.25; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0;}
.cr-hint b{color:#7A4A12;}
.cr-actions{display:flex; align-items:center; gap:5px; flex-wrap:nowrap; min-height:38px;}
.cr-place-note{font-size:12px; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0;}
.cr-btn{height:36px; padding:0 12px; border-radius:11px; font-size:13px; font-weight:800; border:2px solid #D8BE9C; background:#FFF8EC; color:#6B4A33; box-shadow:0 2px 0 #D8BE9C; white-space:nowrap; display:inline-flex; align-items:center; gap:4px; flex:0 0 auto;}
.cr-btn small{font-size:11px; font-weight:700; opacity:.85; margin-left:2px;}
.cr-btn.primary{background:linear-gradient(180deg,#F0A445,#E08A28); color:#fff; border-color:#B76A14; box-shadow:0 3px 0 #B76A14;}
.cr-btn.ghost{background:#F7EDDD;}
.cr-btn.jump{background:linear-gradient(180deg,#EAF5E9,#D6ECD4); border-color:#8FC28A; color:#2E6A3C; box-shadow:0 2px 0 #8FC28A;}
.cr-btn.cookie{background:linear-gradient(180deg,#FFF3CF,#FFE39A); border-color:#D9A93C; color:#6B4700; box-shadow:0 2px 0 #D9A93C;}
.cr-btn.cr-undo{margin-left:auto;}
.cr-btn:disabled{opacity:.42; box-shadow:none;}
.cr-btn:active:not(:disabled){transform:translateY(1px); box-shadow:none;}
.cr-legend{font-size:10.5px; color:var(--muted); line-height:1.3; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}

/* ───── 토스트 ───── */
.cr-toast{position:absolute; left:50%; bottom:8px; transform:translateX(-50%); background:rgba(60,36,18,.94); color:#fff; font-size:13px; font-weight:800; padding:7px 16px; border-radius:999px; box-shadow:0 6px 16px rgba(0,0,0,.3); z-index:40; white-space:nowrap; max-width:94%; overflow:hidden; text-overflow:ellipsis; pointer-events:none;}
.cr-flashline{color:#A8540C; font-weight:800;}

/* ───── 컵 선택 팝업 ───── */
.cr-pop{position:absolute; inset:0; z-index:55; background:rgba(30,18,8,.55); display:flex; align-items:center; justify-content:center; padding:12px;}
.cr-popbox{width:min(640px,100%); background:#FFFBF4; border:3px solid #E2B64B; border-radius:18px; padding:14px 16px 14px; display:flex; flex-direction:column; gap:8px; align-items:center; box-shadow:0 18px 40px rgba(0,0,0,.35);}
.cr-poptitle{font-size:19px; font-weight:800; color:#6B4426; text-align:center;}
.cr-popsub{font-size:12.5px; color:var(--muted); text-align:center;}
.cr-pickrow{display:flex; gap:8px; width:100%;}
.cr-pickbtn{flex:1 1 0; min-width:0; display:flex; flex-direction:column; align-items:center; gap:5px; background:#FFF7E8; border:2.5px solid #E8963A; border-radius:14px; padding:8px 6px; box-shadow:0 3px 0 #D9A93C;}
.cr-pickbtn:active{transform:translateY(1px); box-shadow:none;}
.cr-pickno{font-size:16px; font-weight:800; color:#6B4700;}
.cr-pickrec{display:flex; gap:3px;}
.cr-pickgo{font-size:12.5px; font-weight:800; color:#2E7A40;}

/* ───── v2.6 — 종료 조건 달성 알림 팝업 ───── */
.cr-endn{z-index:70;}
.cr-endn-box{width:min(560px,100%); background:#FFFBF4; border:3px solid #E2B64B; border-radius:18px; padding:14px 16px; display:flex; flex-direction:column; gap:8px; box-shadow:0 18px 40px rgba(0,0,0,.35);}
.cr-endn-title{font-size:19px; font-weight:800; color:#6B4426; text-align:center;}
.cr-endn-sub{font-size:13px; color:var(--ink2); text-align:center; line-height:1.45;}
.cr-endn-sub b{color:#B4463A;}
.cr-endn-list{display:flex; flex-direction:column; gap:5px; width:100%;}
.cr-endn-row{display:flex; align-items:center; gap:7px; padding:6px 10px; border-radius:11px; border:2px solid var(--line); background:#FFF9EE; font-size:14px; font-weight:800; color:var(--ink); min-width:0;}
.cr-endn-row.remain{border-color:#E4BC63; background:#FFF7E0;}
.cr-endn-row .cr-endn-name{white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.cr-endn-badge{flex:0 0 auto; display:inline-flex; align-items:center; gap:2px; font-size:10.5px; font-weight:800; border-radius:999px; padding:1px 7px; white-space:nowrap; line-height:1.45;}
.cr-endn-badge.first{background:#FFEA9E; border:1.5px solid #A97610; color:#553400;}
.cr-endn-badge.hit{background:#B4463A; color:#fff;}
.cr-endn-st{margin-left:auto; flex:0 0 auto; font-size:12.5px; font-weight:800; border-radius:999px; padding:2px 10px; white-space:nowrap; line-height:1.35;}
.cr-endn-row.remain .cr-endn-st{background:#2E7A40; color:#fff;}
.cr-endn-row.done .cr-endn-st{background:#E9DFCE; color:#8B7555;}
.cr-endn-note{display:flex; flex-direction:column; gap:2px; width:100%; text-align:center; font-size:13px; font-weight:800; color:#8A4A10;}
.cr-endn-note b{color:#6B4426;}
.cr-endn-note small{font-size:12px; font-weight:700; color:var(--muted);}
.cr-endn-actions{display:flex; justify-content:flex-end; gap:8px; width:100%; margin-top:2px;}

/* ───── 설정 화면 ───── */
.cr-cafe.cr-setup{padding:6px 12px 8px; gap:6px;}
.cr-ssub{flex:0 0 22px; font-size:13.5px; color:var(--ink2); line-height:1.3; display:flex; align-items:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.cr-ssub b{color:#B4463A;}
.cr-sbody{flex:1 1 auto; min-height:0; display:flex; gap:10px;}
.cr-spanel{flex:1 1 0; min-width:0; background:var(--paper); border:2px solid var(--line); border-radius:16px; padding:9px 12px; display:flex; flex-direction:column; gap:5px; min-height:0; overflow:hidden;}
.cr-sec-title{flex:0 0 auto; display:flex; align-items:center; gap:6px; font-size:15px; font-weight:800; color:#6B4426; white-space:nowrap; min-height:26px;}
.cr-sec-note{font-size:11.5px; color:var(--muted); font-weight:700;}
.cr-sright{margin-left:auto; display:flex; align-items:center; gap:4px;}
.cr-sright .cr-seg{height:32px; padding:0 12px; font-size:13.5px;}
.cr-upcount{font-size:12.5px; font-weight:800; color:#B4463A; background:#FBE4E4; border-radius:999px; padding:2px 10px;}
.cr-upcount.ok{color:#2E7A40; background:#E2F5E0;}
.cr-plist{flex:0 0 auto; display:flex; flex-direction:column; gap:5px;}
.cr-prow{display:flex; align-items:center; gap:6px; height:52px; padding:0 8px; border-radius:12px; border:2px solid var(--line2,#EAD5B9); background:#FFFDF8;}
.cr-prow.off{opacity:.4; filter:grayscale(.5);}
.cr-prow.pc0{background:#FFF6F6; border-color:#F1C6CA;}
.cr-prow.pc1{background:#FFFBF0; border-color:#F0DDB0;}
.cr-prow.pc2{background:#F6FAFF; border-color:#C4D8F2;}
.cr-prow.pc3{background:#F5FBF5; border-color:#C4E3CA;}
.cr-prow.off{background:#F7F1E8; border-color:#E3D6C4;}
.cr-swatches{display:flex; gap:4px; flex:0 0 auto;}
.cr-sw{width:26px; height:26px; border-radius:50%; background:var(--pc); border:2.5px solid #fff; box-shadow:0 0 0 1.5px rgba(110,80,45,.28); opacity:1; display:inline-flex; align-items:center; justify-content:center; color:#fff; font-size:14px; font-weight:900; line-height:1; flex:0 0 auto;}
.cr-sw.on{transform:scale(1.1); box-shadow:0 0 0 2.5px #fff,0 0 0 5px var(--pc);}
.cr-sw.on::after{content:"✓"; text-shadow:0 1px 2px rgba(0,0,0,.4);}
.cr-sw:disabled{opacity:.3;}
.cr-namein{flex:1 1 auto; min-width:0; height:36px; border-radius:10px; border:1.5px solid #E0C9AC; background:#fff; padding:0 7px; font-family:inherit; font-size:14px; font-weight:800; color:var(--ink); outline:none;}
.cr-namein:focus{border-color:#E8963A; box-shadow:0 0 0 2px rgba(232,150,58,.25);}
.cr-cupseg{flex:0 0 auto; display:flex; gap:2px; align-items:center;}
.cr-seg{height:32px; padding:0 11px; border-radius:9px; border:1.5px solid #E0C9AC; background:#FFFDF8; font-size:13px; font-weight:800; color:var(--ink2); white-space:nowrap;}
.cr-seg.sm{height:34px; padding:0 9px; font-size:13px;}
.cr-seg.on{background:linear-gradient(180deg,#F0A445,#E08A28); color:#fff; border-color:#B76A14;}
.cr-startbtn{flex:0 0 auto; height:34px; padding:0 10px; border-radius:9px; border:1.5px solid #E0C9AC; background:#FFFDF8; font-size:12.5px; font-weight:800; color:var(--ink2); white-space:nowrap;}
.cr-startbtn.on{background:var(--pc); color:#fff; border-color:var(--pcd);}
.cr-info-line{flex:0 0 auto; font-size:12px; color:var(--ink2); line-height:1.38; background:#FBF3E4; border-radius:10px; padding:5px 9px;}
.cr-info-line b{color:#B4463A;}
.cr-scorebox{flex:1 1 auto; min-height:0; background:#FFF9EE; border:1.5px dashed #E0C49C; border-radius:12px; padding:7px 11px; display:flex; flex-direction:column; justify-content:center; gap:3px;}
.cr-scorelb{font-size:13px; font-weight:800; color:#6B4426; margin-bottom:1px;}
.cr-scorerow{display:flex; align-items:center; justify-content:space-between; font-size:14.5px; color:var(--ink2);}
.cr-scorerow span{display:inline-flex; align-items:center; gap:5px;}
.cr-scorerow b{font-size:15px; color:#B4463A;}
.cr-scorenote{font-size:11.5px; color:var(--muted); margin-top:3px; line-height:1.4;}
.cr-scorenote b{color:#B4463A;}
.cr-upgrid{flex:0 0 auto; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px;}
.cr-upopt{display:flex; align-items:center; gap:6px; height:56px; padding:0 8px; border-radius:12px; border:2px solid #C9A47E; background:linear-gradient(180deg,#B98C68,#9E704B); color:#FFF3DF; text-align:left; position:relative;}
.cr-upopt.on{border-color:#4E9E5E; box-shadow:0 0 0 2.5px rgba(78,158,94,.32);}
.cr-upopt .cr-up-ic{width:32px; height:32px; border-radius:9px; background:rgba(255,255,255,.2);}
.cr-up-tx{min-width:0; display:flex; flex-direction:column; line-height:1.15; overflow:hidden; padding-right:22px;}
.cr-upopt .cr-up-tx b{font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.cr-upopt .cr-up-tx small{font-size:10.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.cr-check{position:absolute; right:6px; top:50%; transform:translateY(-50%); width:22px; height:22px; border-radius:50%; background:rgba(255,255,255,.25); color:#fff; font-size:14px; font-weight:800; display:flex; align-items:center; justify-content:center;}
.cr-upopt.on .cr-check{background:#4E9E5E;}
.cr-rec{flex:0 0 auto; font-size:11.5px; color:var(--muted); display:flex; align-items:center; gap:5px; white-space:nowrap; overflow:hidden;}
.cr-link{font-size:11.5px; font-weight:800; color:#B4463A; text-decoration:underline; white-space:nowrap; flex:0 0 auto;}
.cr-rec .cr-link:first-of-type{margin-left:auto;}
/* ───── v2.8.3 — 플레이어별 업그레이드 타일 선택 (행 칩 + 편집 탭) ───── */
.cr-rowup{flex:0 0 auto; height:34px; padding:0 4px; display:inline-flex; align-items:center; gap:2px; border-radius:9px; border:1.5px solid #E0C9AC; background:#FFFDF8; cursor:pointer;}
.cr-rowup:disabled{opacity:.6; cursor:default;}
.cr-rowup-ic{width:18px; height:18px; border-radius:5px; background:var(--pc); display:inline-flex; align-items:center; justify-content:center; line-height:0; flex:0 0 auto;}
.cr-rowup-ic svg{display:block;}
.cr-rowup-none{width:18px; height:18px; display:inline-flex; align-items:center; justify-content:center; font-size:12px; color:var(--pc);}
.cr-rowup.on{border-color:var(--pc); background:var(--pcl);}
.cr-rowup.miss{border-color:#D8434E;}
.cr-rowup-miss{margin-left:2px; font-size:10.5px; font-weight:800; color:#B4463A;}
.cr-uptabs{flex:0 0 auto; display:flex; gap:5px; min-width:0;}
.cr-uptab{flex:1 1 0; min-width:0; height:30px; padding:0 7px; display:inline-flex; align-items:center; justify-content:center; gap:4px; border-radius:9px; border:1.5px solid #E0C9AC; background:#FFFDF8; font-size:12px; font-weight:800; color:var(--ink2); white-space:nowrap;}
.cr-uptab i{flex:0 0 auto; width:9px; height:9px; border-radius:50%; background:var(--pc);}
.cr-uptab span{min-width:0; overflow:hidden; text-overflow:ellipsis;}
.cr-uptab b{flex:0 0 auto; font-size:11px; font-weight:800; color:var(--muted); margin-left:1px;}
.cr-uptab.on{background:var(--pc); border-color:var(--pcd); color:#fff;}
.cr-uptab.on i{background:#fff;}
.cr-uptab.on b{color:#fff;}
.cr-uptab.miss b{color:#B4463A;}
.cr-uptab.on.miss b{color:#FFE3E0;}
.cr-flowbox{flex:0 0 auto; background:#FFF9EE; border:1.5px dashed #E0C49C; border-radius:12px; padding:4px 9px 6px;}
.cr-flowbox .cr-scorelb{font-size:12.5px;}
.cr-flowrow{display:flex; align-items:center; gap:2px; flex-wrap:nowrap; overflow:hidden;}
.cr-flowrow span{display:inline-flex; align-items:center; gap:3px; font-size:11px; font-weight:800; color:#6B4A33; background:#fff; border:1.5px solid #E3CDB0; border-radius:999px; padding:1px 7px; white-space:nowrap;}
.cr-flowrow span i{font-style:normal; width:15px; height:15px; border-radius:50%; background:#E8963A; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:9.5px;}
.cr-flowrow span small{font-size:8.5px; color:#A18770;}
.cr-flowrow b{color:#C9AE8C; font-size:12px;}
.cr-bmrow{flex:1 1 auto; min-height:0; display:flex; align-items:center; gap:10px;}
.cr-bmtext{flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:5px;}
.cr-bmtext .cr-sec-title{font-size:14px; min-height:22px;}
.cr-bmbtns{display:flex; gap:5px;}
.cr-bmnote{font-size:11.5px; color:var(--ink2); line-height:1.4;}
.cr-bmnote b{color:#B4463A;}
.cr-miniboard{flex:0 0 auto; display:grid; grid-template-columns:repeat(4,38px); grid-auto-rows:38px; gap:3px; padding:5px; background:linear-gradient(180deg,#CB9866,#A9744A); border-radius:10px;}
.cr-minicell{display:flex; align-items:center; justify-content:center; border-radius:6px; background:#F9F0E1; position:relative; line-height:0; font-size:13px; color:#B39B85; overflow:hidden;}
.cr-minicell.mi-bean{background:#F0DFCB;} .cr-minicell.mi-milk{background:#F6F1E7;} .cr-minicell.mi-steam{background:#FCE5DF;}
.cr-minicell.mi-ice{background:#E0F1FB;} .cr-minicell.mi-fruit{background:#FDE9D0;} .cr-minicell.mi-water{background:#DFEAF9;}
.cr-minicell.mi-tea{background:#E4F1DC;} .cr-minicell.mi-choc{background:#ECDAC3;}
.cr-minicell.spec::after{content:""; position:absolute; left:-2px; top:7px; width:22px; height:6px; background:#F0B233; transform:rotate(-45deg);}
.cr-sfoot{flex:0 0 auto; display:flex; align-items:center; gap:12px; background:var(--paper); border:2px solid var(--line); border-radius:16px; padding:7px 14px;}
.cr-snote{flex:1 1 auto; font-size:12.5px; color:var(--ink2); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.cr-snote b{color:#B4463A;}
.cr-bigbtn{flex:0 0 auto; height:48px; padding:0 32px; border-radius:14px; background:linear-gradient(180deg,#F3A94C,#E08A28); color:#fff; font-size:21px; font-weight:800; border:2px solid #B76A14; box-shadow:0 4px 0 #B76A14; white-space:nowrap; display:inline-flex; align-items:center; gap:6px;}
.cr-bigbtn small{font-size:12px; font-weight:700; opacity:.92;}
.cr-bigbtn:disabled{opacity:.45;}
.cr-bigbtn:active:not(:disabled){transform:translateY(2px); box-shadow:0 1px 0 #B76A14;}

/* ───── 종료 · 최종 점수 ───── */
.cr-end{padding:6px 16px 10px; gap:7px; align-items:stretch;}
.cr-endhead{flex:0 0 auto; text-align:center;}
.cr-endtitle{font-size:26px; font-weight:800; color:#6B4426; letter-spacing:-.5px; line-height:1.15;}
.cr-endsub{font-size:16px; font-weight:800; color:#B4463A; margin-top:1px;}
.cr-endreason{font-size:11.5px; color:var(--muted);}
.cr-podium{flex:1 1 auto; min-height:0; display:flex; align-items:center; justify-content:center; gap:10px; padding:2px 0;}
.cr-pcard{flex:0 1 300px; min-width:0; background:var(--paper); border:2.5px solid var(--line); border-radius:20px; padding:14px 16px 13px; display:flex; flex-direction:column; gap:6px; position:relative; box-shadow:0 4px 0 rgba(150,110,70,.18); text-align:left; cursor:pointer;}
.cr-pcard:active{transform:scale(.985);}
.cr-pcard.win{border-color:#E8A61E; background:linear-gradient(180deg,#FFFDF2,#FFF3D2); box-shadow:0 0 0 3px rgba(232,166,30,.25),0 4px 0 rgba(150,110,70,.18);}
.cr-crown{position:absolute; right:10px; top:-14px; width:40px; height:40px; filter:drop-shadow(0 2px 2px rgba(0,0,0,.2));}
.cr-crown svg{width:40px; height:40px; display:block;}
.cr-endstats{flex:0 0 auto; display:flex; justify-content:center; flex-wrap:wrap; gap:6px;}
.cr-endstats span{font-size:12px; font-weight:700; color:var(--ink2); background:#FFFBF4; border:1.5px solid var(--line); border-radius:999px; padding:3px 11px; white-space:nowrap;}
.cr-endstats b{color:#6B4426; font-size:13px;}
.cr-prank{font-size:13px; font-weight:800; color:var(--muted); white-space:nowrap;}
.cr-pcard.win .cr-prank{color:#B77A08;}
.cr-tie{font-size:10px; font-weight:700; color:#B4463A; background:#FBE4E4; border-radius:6px; padding:1px 5px; margin-left:3px;}
.cr-phead{display:flex; align-items:center; gap:5px;}
.cr-pname2{font-size:22px; font-weight:800; color:var(--ink); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;}
.cr-pscore{font-size:56px; font-weight:800; color:var(--pc); line-height:1.02; letter-spacing:-1px;}
.cr-pscore small{font-size:15px; margin-left:2px; color:var(--ink2);}
.cr-break{border-top:1.5px dashed #E0C9AC; border-bottom:1.5px dashed #E0C9AC; padding:6px 0; display:flex; flex-direction:column; gap:4px;}
.cr-break>div{display:flex; align-items:center; justify-content:space-between; font-size:14px; color:var(--ink2);}
.cr-break b{font-size:15.5px; color:var(--ink);}
.cr-upchips{display:flex; flex-wrap:wrap; gap:3px; min-height:20px;}
.cr-endup{display:inline-flex; align-items:center; gap:3px; font-size:11px; font-weight:800; background:linear-gradient(180deg,#E0565E,#C03B45); color:#fff; border-radius:7px; padding:2px 6px; line-height:1.1;}
.cr-endup svg{display:block;}
.cr-endup.none{background:#F3E6D3; color:var(--muted);}
.cr-endup.off{background:#F1E4D0; color:#8A6F5C;}
.cr-pfoot{font-size:11.5px; color:var(--muted); margin-top:auto; display:flex; align-items:center; justify-content:space-between; gap:4px 6px; flex-wrap:wrap; white-space:normal; min-width:0; line-height:1.3;}
.cr-pview{flex:0 0 auto; margin-left:auto; font-size:10.5px; font-weight:800; color:#2E7A40; background:#E2F5E0; border:1px solid #9CCB96; border-radius:999px; padding:1px 7px; white-space:nowrap;}
.cr-endfoot{flex:0 0 auto; display:flex; align-items:center; gap:10px;}
.cr-endnote{flex:1 1 auto; font-size:11.5px; color:var(--ink2);}
.cr-endnote b{color:#B4463A;}
.cr-endbtns{flex:0 0 auto; display:flex; gap:6px;}
.cr-endbtns .cr-btn{height:38px; font-size:13.5px; padding:0 13px;}

/* ───── 최종 플레이 상태 보기 ───── */
.cr-cafe.cr-final{padding:6px 10px 8px; gap:5px;}
.cr-finalbar{flex:0 0 42px; display:flex; align-items:center; gap:8px; background:var(--paper); border:2px solid var(--line); border-radius:12px; padding:0 10px; min-width:0;}
.cr-fb-title{display:inline-flex; align-items:center; gap:5px; font-size:15px; color:var(--ink2); white-space:nowrap; flex:0 0 auto;}
.cr-fb-title b{color:#6B4426;}
.cr-fb-chips{display:flex; align-items:center; gap:4px; margin-left:auto; min-width:0; overflow:hidden;}
.cr-fchip{height:30px; padding:0 11px; border-radius:999px; border:2px solid var(--pc); background:#FFFBF4; color:var(--ink2); font-size:12.5px; font-weight:800; white-space:nowrap; flex:0 0 auto;}
.cr-fchip.on{background:var(--pc); color:#fff;}
.cr-finalstatus{flex:0 0 auto;}

/* ───── 자체 설명서 오버레이 ───── */
.cr-ownman{position:absolute; inset:0; background:rgba(30,18,8,.55); z-index:60; display:flex; align-items:center; justify-content:center; padding:10px;}
.cr-ownman-box{width:min(900px,100%); height:100%; max-height:100%; background:#fff; border-radius:16px; overflow:hidden; display:flex; flex-direction:column;}
.cr-ownman-head{flex:0 0 auto; height:44px; display:flex; align-items:center; justify-content:space-between; padding:0 12px; background:#6B4426; color:#fff; font-size:15px;}
.cr-ownman-body{flex:1 1 auto; min-height:0; overflow-y:auto; padding:12px 18px 18px; font-size:13px; line-height:1.55; color:#1f2a40; -webkit-user-select:text; user-select:text;}
.cr-ownman-body h2{font-size:16px; margin:12px 0 4px; color:#6B4426; border-bottom:2px solid #eadbc4; padding-bottom:3px;}
.cr-ownman-body h2:first-child{margin-top:0;}
.cr-ownman-body h3{font-size:13.5px; margin:8px 0 2px; color:#8E5F3D;}
.cr-ownman-body ul,.cr-ownman-body ol{margin:4px 0; padding-left:20px;}
.cr-ownman-body li{margin:2px 0;}
.cr-ownman-body table{border-collapse:collapse; width:100%; margin:6px 0; font-size:12px;}
.cr-ownman-body th,.cr-ownman-body td{border:1px solid #d7c9b2; padding:4px 7px; text-align:left; vertical-align:top;}
.cr-ownman-body th{background:#f6eddf;}
.cr-ownman-body .note{background:#fff7e0; border:1px solid #f0d998; border-radius:10px; padding:7px 9px; margin:6px 0;}
.cr-ownman-body .tip{background:#eaf4ff; border:1px solid #b9d6fa; border-radius:10px; padding:7px 9px; margin:6px 0;}
/* ═════════ v2.7 — 캐스캐디아 스타일 헤더 · 우측 패널 테두리 · 업그레이드 확대 · 버튼 우측 정렬 ═════════ */
.cr-right{border:2.5px solid var(--pc,#D8434E); border-radius:16px; padding:3px; background:rgba(255,251,244,.72); box-shadow:0 0 0 2px var(--pcsoft,rgba(216,67,78,.18));}
.cr-left{flex:0 0 390px; width:390px; max-width:390px; gap:10px;}
.cr-ups{padding:4px 6px; justify-content:center;}
.cr-ups .cr-ph{min-height:18px; margin-bottom:2px; font-size:12px;}
.cr-uprow{gap:5px;}
/* v2.8 — 업그레이드 타일 확대: 53px → 68px, 아이콘·글자도 시원하게 */
/* v2.8.1 — 빨간 아이콘 상자를 타일 높이(68px)에 맞춰 56px 로 확대 · 긴 이름은 2줄 정돈 */
.cr-up{height:68px; padding:3px 7px 3px 6px; gap:8px; border-radius:12px;}
.cr-up-ic{width:56px; height:56px; border-radius:14px;}
.cr-up-nm{font-size:15px; line-height:1.14; white-space:normal; word-break:keep-all; overflow:visible; text-overflow:clip;}
.cr-up-tag{font-size:10.5px; right:4px; top:3px; padding:0 5px;}
.cr-actions{justify-content:flex-end;}
.cr-btn.cr-undo{margin-left:0;}

/* ═════════ v2.8 — 1인 vs AI 모드 · AI 차례 연출 ═════════ */
.cr-seg.ai.on{background:linear-gradient(180deg,#8E5FD0,#6B3FB0); border-color:#57308F;}
.cr-seg.aion{background:linear-gradient(180deg,#8E5FD0,#6B3FB0); color:#fff; border-color:#57308F;}
.cr-airow{flex:0 0 auto; display:flex; align-items:center; gap:8px; height:42px; padding:0 9px; border-radius:12px; background:#F4EEFC; border:1.5px solid #CDB6EE;}
.cr-airow-lb{font-size:13px; font-weight:800; color:#4F2E86; white-space:nowrap; flex:0 0 auto;}
.cr-airow-note{flex:1 1 auto; min-width:0; font-size:11px; font-weight:700; color:#6E5B8E; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.cr-prow.ai{background:#F6F1FD; border-color:#CDB6EE;}
.cr-aichip{flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center; height:34px; padding:0 12px; border-radius:9px; background:linear-gradient(180deg,#8E5FD0,#6B3FB0); color:#fff; font-size:12.5px; font-weight:800; white-space:nowrap; border:1.5px solid #57308F;}
.cr-prep-ai{width:100%; font-size:12.5px; font-weight:700; color:#4F2E86; background:#F4EEFC; border:1.5px solid #CDB6EE; border-radius:10px; padding:5px 9px; line-height:1.35; text-align:left;}
.cr-prep-ai b{font-weight:800;}
.cr-aibadge{flex:0 0 auto; display:inline-flex; align-items:center; gap:4px; background:#EFE6FB; color:#4F2E86; border-radius:999px; padding:2px 9px; font-size:12px; font-weight:800; border:1.5px solid #8E5FD0; white-space:nowrap;}
.cr-aibadge i{width:8px; height:8px; border-radius:50%; background:#8E5FD0;}
.cr-hint.cr-aihint{white-space:normal; line-height:1.28; font-size:12.3px; overflow:visible; text-overflow:clip;}
.cr-status.ai .cr-status-line{align-items:flex-start;}
.cr-status.ai .cr-hint{margin-top:2px;}
.cr-btn.ai{background:linear-gradient(180deg,#8E5FD0,#6B3FB0); color:#fff; border-color:#57308F; box-shadow:0 3px 0 #57308F;}
/* v2.8.3: AI 차례 대기(ai-pend) 점선 테두리 스타일은 쓰지 않는다 — AI 강조는 모두 한 줄 실선 */
.cr-player.ai-done{border:2px solid #6B3FB0; outline:none; background:#EFE6FB; box-shadow:none;}

/* ───── v2.7 시작 구분 팝업(카페 준비 · 카페 오픈) · 스페셜티 쿠키 팝업 ───── */
.cr-prep{z-index:62;}
.cr-prepbox{width:min(580px,100%); background:#FFFBF4; border:3px solid #E2B64B; border-radius:20px; padding:18px 20px 16px; display:flex; flex-direction:column; align-items:center; gap:7px; box-shadow:0 18px 40px rgba(0,0,0,.35); text-align:center;}
.cr-prep-ic,.cr-open-ic,.cr-cookie-ic{width:54px; height:54px; border-radius:50%; background:#FFE9B8; border:2px solid #E2B64B; display:flex; align-items:center; justify-content:center; font-size:30px; line-height:1;}
.cr-prep-title,.cr-open-title{font-size:30px; font-weight:800; color:#6B4426; letter-spacing:-.5px; line-height:1.15;}
.cr-prep-sub,.cr-open-sub{font-size:14px; font-weight:700; color:var(--ink2);}
.cr-prep-sub b{color:#B4463A;}
.cr-prep-list{width:100%; display:flex; flex-direction:column; gap:6px; margin-top:4px; text-align:left;}
.cr-prep-step{display:flex; align-items:center; gap:8px; padding:7px 10px; border-radius:12px; background:#FFF7E8; border:1.5px solid #E3CDB0; font-size:14px; font-weight:700; color:var(--ink); line-height:1.3;}
.cr-prep-step>b{flex:0 0 24px; width:24px; height:24px; border-radius:50%; background:#E8963A; color:#fff; display:inline-flex; align-items:center; justify-content:center; font-size:13px;}
.cr-prep-step span b{color:#B4463A; font-weight:800;}
.cr-prep-order-lb{width:100%; text-align:left; font-size:12px; font-weight:800; color:var(--muted); margin-top:4px;}
.cr-prep-order{width:100%; display:flex; flex-wrap:wrap; gap:5px;}
.cr-prep-pc{display:inline-flex; align-items:center; gap:4px; padding:3px 10px 3px 7px; border-radius:999px; background:var(--pcl); border:1.5px solid var(--pc); font-size:13.5px; font-weight:800; color:var(--ink); white-space:nowrap;}
.cr-prep-pc i{width:9px; height:9px; border-radius:50%; background:var(--pc);}
.cr-prep-pc b{font-weight:800; color:var(--pcd);}
.cr-prepbtn,.cr-openbtn{width:100%; height:52px; margin-top:6px; border-radius:14px; background:linear-gradient(180deg,#F3A94C,#E08A28); color:#fff; font-size:19px; font-weight:800; border:2px solid #B76A14; box-shadow:0 4px 0 #B76A14; white-space:nowrap;}
.cr-prepbtn:active,.cr-openbtn:active{transform:translateY(2px); box-shadow:0 1px 0 #B76A14;}
.cr-openpop{z-index:62;}
.cr-openbox{width:min(470px,100%); background:#FFFBF4; border:3px solid #E2B64B; border-radius:20px; padding:18px 20px 16px; display:flex; flex-direction:column; align-items:center; gap:6px; box-shadow:0 18px 40px rgba(0,0,0,.35); text-align:center;}
.cr-open-first{display:inline-flex; align-items:center; gap:6px; padding:6px 16px; border-radius:999px; background:var(--pcl); border:2px solid var(--pc); font-size:16px; font-weight:800; color:var(--ink);}
.cr-open-first b{color:var(--pcd);}
.cr-open-note{font-size:12.5px; font-weight:700; color:var(--muted);}
.cr-cookie{z-index:66;}
.cr-cookiebox{width:min(430px,100%); background:#FFFBF4; border:3px solid #E2B64B; border-radius:20px; padding:16px 18px 14px; display:flex; flex-direction:column; align-items:center; gap:5px; box-shadow:0 18px 40px rgba(0,0,0,.35); text-align:center;}
.cr-cookie-title{font-size:22px; font-weight:800; color:#6B4426;}
.cr-cookie-name{font-size:18px; font-weight:800; color:#B77A08; background:#FFF3D4; border:2px solid #E2B64B; border-radius:12px; padding:4px 14px; white-space:nowrap; max-width:100%; overflow:hidden; text-overflow:ellipsis;}
.cr-cookie-sub{font-size:15px; font-weight:700; color:var(--ink2);}
.cr-cookie-sub b{color:#B4463A;}
.cr-cookie-note{font-size:12px; font-weight:600; color:var(--muted); line-height:1.35;}
.cr-cookie-actions{display:flex; gap:6px; width:100%; margin-top:4px;}
.cr-cookie-actions .cr-btn{flex:1 1 0; height:40px; font-size:14.5px; justify-content:center;}

/* ═════════ v2.8.3 — AI 행동 강조: 전부 「보라 한 줄 실선」으로 통일 (이중 테두리·바깥 링·아웃라인 없음) ═════════ */
/* 대상: 보드 칸(이동 경로·도착·초기 배치) · 컵 · 업그레이드 타일 · 주문 카드 · 완성 주문 칩 · AI 플레이어 띠 */
.cr-cell.cr-aipath,.cr-cell.cr-aiend,.cr-cell.cr-aiplace{border:2.5px solid #6B3FB0; outline:none; box-shadow:inset 0 -3px 0 rgba(0,0,0,.07); z-index:2;}
.cr-cup.cr-aicup{border:2.5px solid #6B3FB0; outline:none; background:#F6F0FE; box-shadow:none;}
.cr-up.cr-aiup{border:2.5px solid #6B3FB0; outline:none; box-shadow:none;}
.cr-up.cr-aiup .cr-up-tag{background:#6B3FB0; color:#fff;}
.cr-ocard.cr-aicard{border:2.5px solid #6B3FB0; outline:none; box-shadow:none; background:#F7F2FE;}
.cr-rush-tag{flex:0 0 auto; font-size:9px; font-weight:900; color:#fff; background:#6B3FB0; border-radius:6px; padding:1px 5px; white-space:nowrap; line-height:1.25;}
.cr-ph>span.cr-aidone{flex:0 0 auto; display:inline-flex; align-items:center; gap:4px; overflow:visible; text-overflow:clip; margin-left:4px; font-size:11px;}
.cr-aidone-c{display:inline-flex; align-items:center; gap:3px; height:22px; padding:0 9px; border-radius:999px; background:#F4EEFC; border:2px solid #6B3FB0; outline:none; box-shadow:none; font-size:11px; font-weight:900; color:#4F2E86; white-space:nowrap; line-height:1;}

/* ═════════ v2.8.2 — 내 말이 올라가 있는 칸: 플레이어 색 굵은 테두리 + 흰 띠 ═════════ */
.cr-cell.cr-mine{border-width:4px; border-color:var(--pc); box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #fff,0 0 0 4.5px var(--pc),0 3px 8px rgba(0,0,0,.22); z-index:4;}
.cr-cell.cr-mine.cr-pick{cursor:pointer;}
.cr-cell.cr-mine.cr-from{box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #fff,0 0 0 5.5px var(--pc),0 0 14px 3px var(--pc),0 4px 10px rgba(0,0,0,.26); z-index:5;}

/* ───── v2.8.2 — 모은 재료 버리기 (재료 담기 3단계) ───── */
.cr-chipwrap{position:relative; display:inline-flex; align-items:center;}
.cr-chip.has-x{padding-right:28px;}
.cr-chipx{position:absolute; right:4px; top:50%; transform:translateY(-50%); width:20px; height:20px; border-radius:50%; background:#C24A3E; color:#fff; font-size:11px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; line-height:1; border:1.5px solid #fff; box-shadow:0 1px 2px rgba(0,0,0,.22);}
.cr-btn.discard{background:linear-gradient(180deg,#FBE9E6,#F6D6D2); border-color:#D9A19A; color:#8E3B31; box-shadow:0 2px 0 #D9A19A;}

/* ═════════ v2.8.3 — 「시간의 흐름」 확인 팝업: 처리할 수 있는 주문이 남았어요 ═════════ */
.cr-tfpop{z-index:67;}
.cr-tfbox{width:min(500px,100%); background:#FFFBF4; border:3px solid #E2B64B; border-radius:20px; padding:16px 18px 14px; display:flex; flex-direction:column; align-items:center; gap:6px; box-shadow:0 18px 40px rgba(0,0,0,.35); text-align:center;}
.cr-tf-ic{width:54px; height:54px; border-radius:50%; background:#FFE9B8; border:2px solid #E2B64B; display:flex; align-items:center; justify-content:center; font-size:30px; line-height:1;}
.cr-tf-title{font-size:24px; font-weight:800; color:#6B4426; letter-spacing:-.4px; line-height:1.15;}
.cr-tf-sub{font-size:14px; font-weight:700; color:var(--ink2); line-height:1.35;}
.cr-tf-sub b{color:#B4463A;}
.cr-tf-orders{display:flex; flex-wrap:wrap; justify-content:center; gap:5px; width:100%;}
.cr-tf-ord{display:inline-flex; align-items:center; height:28px; padding:0 11px; border-radius:999px; background:#F2FBF0; border:2px solid #3E9B52; font-size:13px; font-weight:800; color:#2E6A3C; white-space:nowrap;}
.cr-tf-ord.sp{background:#FFF3D4; border-color:#E2B64B; color:#7A5200;}
.cr-tf-note{font-size:12px; font-weight:600; color:var(--muted); line-height:1.35;}
.cr-tf-note b{color:#B4463A;}
.cr-tf-actions{display:flex; gap:8px; width:100%; margin-top:4px;}
.cr-tf-actions .cr-btn{flex:1 1 0; height:42px; font-size:14.5px; justify-content:center;}

`;

  function injectCSS() {
    if (document.getElementById('cr-style')) return;
    var st = document.createElement('style');
    st.id = 'cr-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  var MANUAL = `
<h2>☕ 커피 러시 : 겨울 — 규칙 요약</h2>
<p>눈 내리는 겨울 카페 거리, 손님 주문을 처리하고 <b>평점</b>을 모아 가장 높은 플레이어가 승리합니다. (2~4명 · 약 30분 · 만 8세 이상)</p>
<div class="note"><b>게임 종료</b>: 주문 카드 더미가 부족해 카드를 받을 수 없게 되거나, 누군가 <b>싫어요 카드 5장</b>을 받으면 즉시 시작 플레이어 토큰을 Closed 면으로 뒤집습니다. 모든 플레이어가 같은 횟수의 차례를 마치면(시작 플레이어의 오른쪽에 앉은 사람까지) 게임이 끝나고 평점을 계산합니다.</div>

<h2>구성물</h2>
<ul>
<li>재료판 1개 · 재료 타일 16개 (기본 배치: 커피콩·우유·스팀·얼음 각 3장, 과일·초콜릿·물·찻잎 각 1장)</li>
<li>주문 카드 90장 (스페셜티 메뉴 40장 + 일반 메뉴 50장) · 쿠키 토큰 15개 (모양에 따른 기능 차이는 없습니다)</li>
<li>개인판 4개 · 게임말 8개(색깔당 2개) · 컵 12개(색깔당 3개) · 업그레이드 타일 24개(색깔당 6종) · 시작 플레이어 토큰 · 재료 토큰과 쿠키 토큰 공급처</li>
</ul>

<h2>게임 준비</h2>
<ol>
<li>재료판을 가운데에 두고 재료 타일을 기본 배치대로 놓습니다.</li>
<li>플레이어 수에 따라 주문 카드를 앞면을 보지 않고 무작위로 덱에서 뺍니다 — <b>2인 20장 · 3인 10장 · 4인 0장</b>. 남은 카드를 잘 섞어 뒷면으로 덱을 만듭니다. → <b>2인 70장 · 3인 80장 · 4인 90장</b></li>
<li>모든 재료 토큰과 쿠키 토큰을 공급처에 모읍니다. <b>이 앱은 쿠키 토큰 0개로 시작</b>합니다. (규칙서 기본은 1개 — 서연 님 확정 규칙)</li>
<li>각자 원하는 색을 골라 개인판 1개, 게임말 1개(2인은 2개), 업그레이드 타일 6개, 컵 3개(맞춤 규칙: 4개)를 가져옵니다. <b>업그레이드 타일은 6종 중 이번 게임에 함께 쓸 4종을 골라</b> 개인판에 뒷면으로 올려둡니다. 첫 게임 추천 조합: 게임말×2 · 꼭짓점×2 · 스페셜티 재료×2 · 대각선 이동. 남은 타일은 상자에 돌려놓습니다.</li>
<li>시작 플레이어를 정하고 시작 플레이어 토큰을 자리 앞에 <b>Open</b> 면으로 놓습니다.</li>
<li>각자 덱 맨 위에서 카드 2장씩 가져와 <b>1번 옆에 1장, 2번 옆에 1장</b> 놓습니다(주문 대기열). 시작 플레이어는 카드 1장을 더 가져와 1번 옆에 놓습니다.</li>
<li>시작 플레이어의 오른쪽에 앉은 사람부터 원하는 빈 칸에 자기 게임말을 놓습니다(다른 말이 있는 칸은 불가). 놓은 칸의 재료 토큰을 공급처에서 가져와 <b>자기 컵에 담습니다</b>. 오른쪽으로 돌아가며 모두 놓습니다. <b>2인은 번갈아 말 2개씩</b>(시작 플레이어가 아닌 사람부터) 놓습니다.</li>
</ol>

<h2>차례 진행 — 1 → 2 → 3 → 4 → 5</h2>
<h3>1. 업그레이드 활성화 (선택)</h3>
<p>자기 차례가 시작될 때 개인판 왼쪽 위에 좋아요 카드가 <b>3장 이상</b> 있으면 그중 3장을 버리고 <b>업그레이드 타일 1개를 앞면으로 뒤집어</b> 활성화합니다. 이번 차례부터 바로 사용할 수 있고, 한 번 뒤집은 타일은 게임이 끝날 때까지 유지됩니다.</p>
<h3>2. 이동 (필수)</h3>
<ul>
<li>차례마다 <b>1~3번</b> 원하는 만큼 이동합니다. 상하좌우 인접 칸으로 한 칸씩 이동합니다.</li>
<li>도착한 칸의 재료 토큰을 받습니다. 같은 칸을 여러 번 지나가거나, 지나갔던 칸에 돌아와 멈춰도 됩니다.</li>
<li><b>다른 게임말이 있는 칸은 지나갈 수는 있지만 멈출 수는 없습니다.</b> 지나가며 그 칸의 재료도 받습니다.</li>
<li><b>쿠키 토큰 1개를 사용할 때마다 1번 더 이동</b>하고, 그 칸의 재료도 받습니다. <b>이 앱에서는 이동 3칸을 다 쓴 뒤 반드시 <code>🍪 쿠키 사용 (+1칸)</code> 버튼을 눌러야</b> 1칸이 열리며, 누르는 즉시 쿠키가 1개 줄어듭니다. (버튼을 누르지 않으면 추가 이동은 되지 않습니다.) 쓴 쿠키는 공급처로 돌아갑니다.</li>
</ul>
<h3>3. 재료 담기 (필수)</h3>
<ul>
<li>이번 차례 받은 재료 토큰을 자기 컵에 담습니다. 한 컵에 몰아 담거나 여러 컵에 나눠 담아도 됩니다.</li>
<li>이미 컵에 담긴 토큰을 꺼내 다른 컵으로 옮길 수 없습니다. 차례 중 컵을 비우면 그 컵의 토큰이 모두 공급처로 돌아갑니다.</li>
<li>원하는 만큼 담은 뒤 남은 재료 토큰은 모두 공급처로 되돌립니다.</li>
</ul>
<h3>4. 주문 처리 (선택)</h3>
<ul>
<li>컵에 담긴 재료의 <b>종류와 양이 주문 카드와 정확히 일치</b>하면 처리할 수 있습니다. 컵의 재료를 모두 공급처로 되돌리고, 주문 카드는 개인판 왼쪽 위에 뒷면으로 보관합니다(이제부터 <b>좋아요 카드</b>). 한 차례에 여러 장 처리할 수 있습니다.</li>
<li><b>스페셜티 메뉴</b>(금색 테두리 + <b>★S</b> 리본 배지) 카드를 처리할 때마다 <b>쿠키 토큰 1개</b>를 가져옵니다. <b>이 앱에서는 쿠키를 얻는 유일한 방법</b>입니다.</li>
<li><b>주문 쇄도</b>: 이번 차례 처리한 주문 카드 수만큼, 내 왼쪽 플레이어와 그 왼쪽 플레이어가 덱에서 카드를 가져와 각자의 <b>1번 대기열</b>에 놓습니다(왼쪽 플레이어부터). 덱이 부족하면 받을 수 있는 만큼만 받고 <b>시작 토큰을 Closed</b>로 뒤집습니다. (2인은 상대방만 받습니다.)</li>
</ul>
<h3>5. 시간의 흐름 (필수)</h3>
<ul>
<li>내 주문 대기열의 모든 카드를 아래쪽으로 한 칸씩 옮기고 차례를 넘깁니다.</li>
<li>4번 대기열에서 대기열 밖으로 밀려난 카드는 개인판 왼쪽 아래에 뒷면으로 보관하며 <b>싫어요 카드</b>가 됩니다. (규칙서 기본은 싫어요 1장당 쿠키 1개 지급이지만, <b>이 앱은 스페셜티 완성 시에만 쿠키를 받는 규칙</b>이라 싫어요 카드로는 쿠키를 받지 않고 −1점만 적용합니다.)</li>
<li>누군가의 싫어요 카드가 <b>5장 이상</b>이 되면 즉시 시작 플레이어 토큰을 Closed로 뒤집습니다.</li>
<li><b>2인 전용</b>: 대기열을 한 칸씩 옮긴 뒤, 주문 카드 더미 맨 위 카드 1장을 가져와 자기 <b>1번 대기열</b>에 놓고 차례를 마칩니다. 시간의 흐름에 의해 주문 카드가 다 떨어져도 시작 토큰을 Closed로 뒤집습니다.</li>
</ul>

<h2>업그레이드 타일 6종</h2>
<table>
<tr><th>타일</th><th>효과</th></tr>
<tr><td><b>게임말×2</b></td><td>다른 게임말이 있는 칸에서 재료 토큰 2배 (2인은 다른 자기 게임말이 있는 칸을 지나칠 때도)</td></tr>
<tr><td><b>도착점×2</b></td><td>이동을 마친 칸에서 재료 토큰 2배</td></tr>
<tr><td><b>꼭짓점×2</b></td><td>재료판의 네 꼭짓점 칸에서 재료 토큰 2배</td></tr>
<tr><td><b>스페셜티 재료×2</b></td><td>과일, 초콜릿, 물, 찻잎 칸에서 재료 토큰 2배</td></tr>
<tr><td><b>대각선 이동</b></td><td>대각선 칸으로도 이동할 수 있습니다.</td></tr>
<tr><td><b>첫 이동 점프</b></td><td>처음 이동한 칸에서 재료 토큰을 받지 않으면 이번 차례에 한 번 더 이동할 수 있습니다.</td></tr>
</table>
<div class="tip">업그레이드 효과가 여러 개 겹치면 <b>모든 효과를 곱해</b> 적용합니다. 예: 게임말×2 + 꼭짓점×2 칸 → 재료 4개.</div>

<h2>게임 종료 · 점수 계산 (겨울 버전)</h2>
<ul>
<li>좋아요 카드 1장당 <b>+2점</b></li>
<li>활성화한 업그레이드 타일 1개당 <b>+5점</b></li>
<li>싫어요 카드 1장당 <b>−1점</b></li>
</ul>
<p>가장 평점이 높은 플레이어가 승리합니다. 동점이면 <b>좋아요 카드가 더 많은 플레이어</b> → <b>쿠키 토큰이 더 많은 플레이어</b> 순으로 승자를 가리며, 쿠키 개수까지 같으면 공동 우승입니다.</p>
<div class="note">시작 플레이어 토큰이 Closed가 되면 모든 플레이어가 같은 횟수의 차례를 갖도록 <b>시작 플레이어의 오른쪽에 앉은 사람까지</b> 차례를 진행한 뒤 게임이 끝납니다. 시작 플레이어의 오른쪽 사람 차례에 Closed가 되었다면 그 차례를 마치고 바로 끝납니다.</div>

<h2>2인 전용 규칙</h2>
<ul>
<li><b>준비</b>: 게임말을 1개가 아닌 <b>2개</b>씩 가져옵니다. 시작 플레이어가 아닌 사람부터 번갈아 말 2개를 모두 놓고, 놓은 칸의 재료를 자기 컵에 담습니다.</li>
<li><b>이동</b>: 한 차례에는 자기 말 2개 중에서 <b>하나만</b> 골라 이동합니다. 이동 횟수를 나눠 두 말을 움직일 수 없습니다.</li>
<li><b>업그레이드</b>: 게임말×2는 다른 자기 게임말이 있는 칸을 지나칠 때도 적용됩니다.</li>
<li><b>주문 쇄도</b>: 처리한 주문 카드 수만큼 <b>상대방</b>이 카드를 가져와 1번 대기열에 놓습니다.</li>
<li><b>시간의 흐름</b>: 대기열을 한 칸 내린 뒤 덱 맨 위 카드 1장을 자기 1번 대기열에 놓고 차례를 마칩니다. 이때 덱이 다 떨어져도 시작 토큰을 Closed로 뒤집습니다.</li>
</ul>

<h2>변형 규칙</h2>
<h3>더 혼란스러운 재료판 — 랜덤 4×4</h3>
<p>스페셜티 재료 타일(과일·초콜릿·물·찻잎) 4장을 뒷면으로 뒤집어 섞어 <b>눈송이 표시 칸</b>에만 하나씩 놓고, 나머지 타일(커피콩·우유·스팀·얼음 각 3장)을 남은 칸에 채운 뒤 모두 앞면으로 뒤집어 공개합니다.</p>
<h3>업그레이드 자유 선택</h3>
<p>게임에 익숙해지면 6종 중 각자 원하는 4종을 골라 사용합니다. 설정 화면에서 플레이어마다 4종을 따로 고를 수 있고(기본은 모두 같은 추천 조합), 플레이어 행의 타일 칩이나 오른쪽 탭을 눌러 바꿀 플레이어를 고른 뒤 타일을 선택합니다.</p>
<h3>맞춤 규칙 — 컵 4개</h3>
<p>플레이어별로 기본 컵 3개 대신 <b>4개</b>를 사용할 수 있습니다. (이 앱은 어린이 규칙을 사용하지 않습니다.)</p>

<h2>이 앱에서 헷갈리기 쉬운 점</h2>
<ul>
<li><b>주문 대기열 1→4번</b>: 1번이 가장 새 카드, 4번이 가장 오래된 카드입니다. 4번 자리 카드는 이번 차례 <b>5. 시간의 흐름</b>에 밀려나 싫어요가 됩니다.</li>
<li><b>초기 말 배치</b>: 빈 칸을 누르면 말만 놓입니다. 그 칸의 재료는 <b>원하는 컵을 직접 눌러</b> 담습니다.</li>
<li><b>재료 담기</b>: "이번 차례 모은 재료" 칩을 누른 뒤 컵을 누르면 1개씩 담깁니다. 담기 싫은 재료는 칩의 <b>✕</b>로 1개씩, <b>🗑 남은 재료 버리기</b>로 한꺼번에 공급처로 돌려보내고 바로 주문 처리(4단계)로 갈 수 있어요. 버린 뒤에도 <b>↩ 되돌리기</b>로 복원됩니다.</li>
<li><b>★S 스페셜티</b>: 금색 테두리 + 왼쪽 ★S 리본 배지가 붙은 주문 카드입니다. 완성하면 🍪 쿠키 +1.</li>
<li><b>주문 카드 터치</b>: 4. 주문 처리 단계에서 일치하는 주문 카드는 <b>카드 어디든 터치</b>하면 바로 처리됩니다. 일치하는 컵이 여러 개면 컵 선택 팝업이 열립니다.</li>
<li><b>🍪 쿠키 사용 (+1칸)</b>: 이동 단계에서 쿠키만큼 누를 수 있고, 누른 즉시 남은 이동 칸이 1 늘고 쿠키가 1개 줄어듭니다. 버튼을 누르지 않으면 3칸을 넘겨 이동할 수 없습니다.</li>
<li><b>첫 이동 점프</b>: 첫 칸에 도착한 직후에만 나타나는 버튼입니다. 누르면 첫 칸 재료를 포기하고 +1칸을 받습니다.</li>
<li><b>도착점×2</b>: "이동 마치기"를 누를 때 마지막 칸에 자동으로 2배가 적용됩니다.</li>
<li><b>🕒 시간의 흐름 확인 팝업</b>: 지금 가진 컵·모은 재료로 처리할 수 있는 주문 카드가 남아 있는데 <b>시간의 흐름</b>을 누르면 한 번 더 묻습니다. <b>돌아가서 처리하기</b>를 누르면 현재 턴 그대로 돌아가고, <b>그대로 시간의 흐름</b>을 누르면 처리하지 않고 넘어갑니다.</li>
<li><b>↩ 되돌리기</b>: 어느 상황에서든 직전 행동을 되돌릴 수 있습니다. 초기 배치를 시작하기 전에는 <b>↩ 배치 취소</b>로 설정 화면으로 돌아갑니다.</li>
<li>플레이 중에는 실시간 점수를 보여주지 않고 <b>좋아요·싫어요·업그레이드(⚡)·쿠키 개수</b>만 표시합니다. 점수는 마지막 결산 화면에서 계산되며, 결산 화면에서 플레이어 카드를 누르면 <b>그 플레이어의 마지막 플레이 상태</b>를 볼 수 있습니다.</li>
</ul>
`;

  /* ------------------------------------------------------------------ *
   *  진행 중인 게임 자동 저장 (localStorage: cr_save_v1)
   *  홈에 갔다가 다시 들어와도 하던 그대로 이어서 하도록 S 전체를 저장한다.
   *  삭제는 새 게임으로 초기화할 때만 한다.
   * ------------------------------------------------------------------ */
  var SAVE_KEY = 'cr_save_v1';
  function clearSaved() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  function saveNow() {
    if (!S) return;
    try {
      var json = JSON.stringify({ v: 1, ts: Date.now(), state: S });
      try { localStorage.setItem(SAVE_KEY, json); }
      catch (e1) {
        /* 저장 공간이 부족하면 undo 기록만 빼고 다시 시도 */
        var slim = {};
        for (var k in S) if (k !== 'history') slim[k] = S[k];
        localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, ts: Date.now(), state: slim }));
      }
    } catch (e) { }
  }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      var s = (o && o.state) ? o.state : o;
      if (!s || typeof s !== 'object') return null;
      if (s.phase !== 'place' && s.phase !== 'play' && s.phase !== 'end') return null;
      if (!s.players || !s.players.length || s.n !== s.players.length) return null;
      if (!Array.isArray(s.board) || s.board.length !== 4) return null;
      if (!Array.isArray(s.deck)) return null;
      if (s.phase === 'place' && (!s.placement || !Array.isArray(s.placement.order))) return null;
      if (s.phase === 'play' && (!s.turn || typeof s.turn !== 'object')) return null;
      if (!Array.isArray(s.history)) s.history = [];
      if (s.finalSeat === undefined) s.finalSeat = null;
      if (s.endNotice === undefined) s.endNotice = null;
      /* v2.7: 예전 저장(v2.6 이하)에는 새 필드가 없다 — 진행 중인 저장은 팝업 없이 이어서 */
      if (s.prepReady === undefined) s.prepReady = true;
      if (s.openReady === undefined) s.openReady = false;
      if (s.cookieNotice === undefined) s.cookieNotice = null;
      s.timeflowPopup = null;   /* v2.8.3: 시간의 흐름 확인 팝업은 저장하지 않는다 */
      if (s.phase === 'place' && s.placement.pos > 0) s.prepReady = true;
      if (s.turn && s.turn.step > 4) s.turn.step = 4;
      /* v2.8: AI 1인 모드 필드 — 예전 저장에는 없다 */
      if (s.ai === undefined) s.ai = null;
      if (s.aiPending === undefined) s.aiPending = false;
      if (s.aiReport === undefined) s.aiReport = null;
      if (s.aiPlaceHi === undefined) s.aiPlaceHi = null;
      if (s.ai && (!s.ai.seat || s.ai.seat < 0 || s.ai.seat >= s.n)) s.ai = null;
      /* v2.8: 저장된 AI 1인 모드를 설정값에도 되살림 — 새로고침 뒤 「한 번 더 영업!」·「설정 바꾸기」가 사람 수로 돌아가지 않게 */
      if (s.ai) {
        CFG.numPlayers = 1; CFG.aiLevel = s.ai.level || 'normal'; CFG.startSeat = 0;
        for (var ci2 = 0; ci2 < 2; ci2++) {
          if (s.players[ci2]) {
            CFG.cupCounts[ci2] = s.players[ci2].cupCount || 3;
            CFG.colors[ci2] = (s.players[ci2].color != null) ? s.players[ci2].color : ci2;
          }
        }
      }
      /* v2.8.3: 저장된 판의 플레이어별 업그레이드 타일을 설정값에도 되살림 (설정 바꾸기·한 번 더 영업에서도 유지) */
      if (!Array.isArray(CFG.upgradesByPlayer)) CFG.upgradesByPlayer = [];
      for (var upi = 0; upi < s.players.length && upi < 4; upi++) {
        var upsSaved = s.players[upi].upgrades;
        if (Array.isArray(upsSaved)) CFG.upgradesByPlayer[upi] = upsSaved.map(function (u) { return u.id; });
      }
      return s;
    } catch (e) { return null; }
  }

  function appendOverlay(html) {
    if (!html) return;
    var host = rootEl.querySelector('.cr-root') || rootEl;
    host.insertAdjacentHTML('beforeend', html);
  }

  function render() {
    if (!rootEl) return;
    /* v2.8: AI가 차례를 실행하는 동안 중간 render 는 건너뛰고 마지막에 한 번만 그린다 */
    if (aiRunning) return;
    /* v2.8.2: AI 차례인데 아직 결과가 없으면(예: 팝업을 막 확인한 뒤·예전 저장 복원) 다음 틱에 바로 AI가 플레이한다 */
    if (S && S.phase === 'play' && S.ai && S.current === S.ai.seat && !S.aiReport && !S.aiPending && !S.endNotice && !S.openReady && !S.cookieNotice) {
      S.aiPending = true;   /* 예약 중복 방지 */
      setTimeout(function () {
        if (S && S.phase === 'play' && S.ai && S.current === S.ai.seat && !S.aiReport) { S.aiPending = false; aiAutoAdvance(); }
      }, 0);
    }
    if (!S) rootEl.innerHTML = setupHTML();
    else if (S.phase === 'end') rootEl.innerHTML = (S.finalSeat !== null && S.finalSeat !== undefined) ? finalViewHTML() : (S.endNotice ? gameHTML() : endHTML());
    else rootEl.innerHTML = gameHTML();
    /* v2.7: 팝업은 .cr-root 안에 넣어 색 변수(--pc · --ink 등)를 그대로 쓴다 */
    if (S && S.endNotice) appendOverlay(endNoticeHTML());
    if (S && S.phase === 'play' && pickCup) appendOverlay(pickCupHTML());
    if (S && S.phase === 'play' && S.cookieNotice) appendOverlay(cookiePopupHTML());
    if (S && S.phase === 'play' && S.timeflowPopup) appendOverlay(timeflowPopupHTML());
    if (S && S.phase === 'play' && S.openReady) appendOverlay(openPopupHTML());
    if (S && S.phase === 'place' && !S.prepReady) appendOverlay(prepPopupHTML());
    if (ownManualOpen) appendOverlay(ownManualHTML());
    saveNow();
  }

  var clickHandler = null, inputHandler = null;

  function mount(container, o) {
    injectCSS();
    opts = o || {};
    rootEl = container;
    pickCup = null;
    ownManualOpen = false;
    if (clickHandler) rootEl.removeEventListener('click', clickHandler);
    if (inputHandler) rootEl.removeEventListener('input', inputHandler);
    clickHandler = onRootClick;
    inputHandler = onRootInput;
    rootEl.addEventListener('click', clickHandler);
    rootEl.addEventListener('input', inputHandler);
    /* cr_save_v1에 진행 중인 게임이 있으면 설정 화면 대신 하던 화면 그대로 복원 */
    var saved = loadSaved();
    if (saved) {
      if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
      flashMsg = null;
      S = saved;
      /* v2.8: AI 배치 차례이면 이어서 놓는다 */
      if (S.ai && S.phase === 'place' && S.placement.pos < S.placement.order.length && S.placement.order[S.placement.pos] === S.ai.seat && !S.placement.pending) {
        aiPlaceAdvance();
        return;
      }
      /* v2.8.2: 저장된 판이 AI 차례이면 이어서 AI가 플레이한다 (v2.8.1 저장 호환) */
      if (S.ai && S.phase === 'play' && S.current === S.ai.seat && !S.aiReport) {
        if (aiAutoAdvance()) return;
      }
    } else {
      S = null;
    }
    render();
  }

  function newGame() {
    clearSaved();
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    flashMsg = null;
    S = null;
    pickCup = null;
    ownManualOpen = false;
    render();
  }

  function unmount() {
    if (rootEl && clickHandler) rootEl.removeEventListener('click', clickHandler);
    if (rootEl && inputHandler) rootEl.removeEventListener('input', inputHandler);
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    rootEl = null;
    opts = null;
    S = null;
    pickCup = null;
  }

  // 검증용 읽기 전용 스냅샷 (UI에는 쓰지 않음)
  function debugState() {
    if (!S) return { phase: 'setup', cfg: JSON.parse(JSON.stringify(CFG)) };
    return JSON.parse(JSON.stringify({
      phase: S.phase, n: S.n, current: S.current, startSeat: S.startSeat, closed: S.closed, endReasons: S.endReasons, endNotice: S.endNotice ? { by: S.endNotice.by } : null,
      deck: S.deck.length, board: S.board, placement: S.placement, turn: S.turn, finalSeat: S.finalSeat,
      undo: S.history.length,
      ai: S.ai || null, aiPending: !!S.aiPending, aiReport: S.aiReport || null, aiPlaceHi: S.aiPlaceHi || null, rushHi: S.rushHi || null,
      players: S.players.map(function (p) {
        return { name: p.name, color: p.color, cups: p.cups, cupCount: p.cupCount, likes: p.likes, dislikes: p.dislikes, cookies: p.cookies, pawns: p.pawns, upgrades: p.upgrades,
          queue: p.queue.map(function (q) { return q.map(function (c) { return { tid: c.tid, name: ORDER_TYPES[c.tid].name, sp: !!ORDER_TYPES[c.tid].sp, recipe: ORDER_TYPES[c.tid].recipe.slice() }; }); }) };
      }),
      orderTypes: ORDER_TYPES.map(function (t) { return { name: t.name, sp: !!t.sp, recipe: t.recipe.slice() }; })
    }));
  }

  /* 검증용 — AI 자가 대전 (사람 없이 양쪽 차례를 AI 로직으로 진행) */
  function testSelfPlay(levelA, levelB, maxTurns) {
    if (!S || !S.ai) return { err: 'no ai game' };
    var guard = 0;
    var log = [];
    while (S.phase === 'play' && guard++ < (maxTurns || 600)) {
      if (S.endNotice) S.endNotice = null;
      if (S.cookieNotice) S.cookieNotice = null;
      if (S.openReady) S.openReady = false;
      if (S.aiReport) { S.aiReport = null; continue; }
      S.ai.seat = S.current; S.aiPending = false;
      S.ai.level = (S.ai.seat === 0 ? levelA : levelB);
      var before = S.current;
      try { runAiTurn(); } catch (err) { log.push('ERR turn ' + guard + ': ' + (err && err.message)); break; }
      if (S.phase === 'play' && S.current === before && !S.closed) {
        log.push('NOADV turn ' + guard + ' cur=' + S.current + ' step=' + (S.turn && S.turn.step) + ' left=' + (S.turn && S.turn.stepsLeft));
        if (log.length > 4) break;
      }
    }
    var rows = computeResults().map(function (r) {
      return { seat: r.idx, name: r.p.name, score: r.score, likes: r.likes, dislikes: r.dislikes, ups: r.ups, cookies: r.cookies };
    });
    return { phase: S.phase, turnSteps: guard, deck: S.deck.length, reasons: S.endReasons.slice(), rows: rows, log: log };
  }

  window.BG_GAMES['coffee-rush'] = {
    title: '커피 러시 : 겨울',
    version: '2.8.3',
    manual: MANUAL,
    mount: mount,
    newGame: newGame,
    unmount: unmount,
    _debug: debugState,
    _test: { selfPlay: testSelfPlay, runAiTurn: runAiTurn, aiPlanTurn: aiPlanTurn, setCfg: function (o) {
      for (var k in o) CFG[k] = o[k];
      if (o && Array.isArray(o.upgrades)) {
        CFG.upgradesByPlayer = [0, 1, 2, 3].map(function () { return o.upgrades.slice(); });
      }
    } }
  };
})();
