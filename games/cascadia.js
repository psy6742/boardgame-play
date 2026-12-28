/* =====================================================================
   보드게임 플레이 ① 캐스캐디아 (Cascadia) — 독립 게임 모듈
   window.BG_GAMES.cascadia = { mount(container, { onHome, openManual }), ... }
   · 실물 타일 85장(단일 25 + 2지형·동물2종 45 + 2지형·동물3종 15) + 시작 타일 5세트
   · 동물 점수 카드 표준 A~D 20장 + 초심자/중급자 변형 카드
   · 자체 SVG 그래픽 (외부 이미지·상업 일러스트 사용 0건)
   · 아이패드 가로 1180×690 한 화면(스크롤 0) 기준 설계
   ===================================================================== */
(function () {
  'use strict';

  var BG = window.BG_GAMES = window.BG_GAMES || {};

  /* ---------- 기본 상수 ---------- */
  // pointy-top 육각형 이웃 방향(축 좌표): 0=오른쪽, 1=오른쪽위, 2=왼쪽위, 3=왼쪽, 4=왼쪽아래, 5=오른쪽아래
  var DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  var HAB_KEYS = ['mountain', 'forest', 'meadow', 'wetland', 'river'];
  var ANI_KEYS = ['bear', 'elk', 'salmon', 'hawk', 'fox'];
  var CARD_KEYS = ['A', 'B', 'C', 'D'];
  var TURN_LIMIT = 20;

  var HAB = {
    mountain: { name: '산', base: '#A3AED0', dark: '#48578A', light: '#E9EDF9', glyph: 'hab-mountain' },
    forest: { name: '숲', base: '#7DB78F', dark: '#2E6A4C', light: '#E3F1E6', glyph: 'hab-forest' },
    meadow: { name: '초원', base: '#EBD27C', dark: '#896B1E', light: '#FAF3DA', glyph: 'hab-meadow' },
    wetland: { name: '습지', base: '#B79AD8', dark: '#5F4390', light: '#F0E9FA', glyph: 'hab-wetland' },
    river: { name: '강', base: '#7CC6E8', dark: '#236E93', light: '#E1F3FB', glyph: 'hab-river' }
  };

  /* v2.7 광역 지형 보너스 OFF — 지형 색을 없애지 않고 은은한 파스텔·톤다운 회색빛으로 차분하게 */
  var HAB_MUTED = {
    mountain: { base: '#CDD2E0', dark: '#7E879C' },
    forest: { base: '#C9D9CB', dark: '#78927D' },
    meadow: { base: '#E9E2CB', dark: '#9C9177' },
    wetland: { base: '#D6CCE2', dark: '#877A9C' },
    river: { base: '#C8DEE9', dark: '#6F93A5' }
  };

  // 야생동물 토큰 색 — 실물 토큰과 일치(곰 갈색 · 엘크 연갈색/베이지 · 연어 분홍 · 매 파랑 · 여우 주황)
  var ANI = {
    bear: { name: '곰', color: '#7A5236', soft: '#EAD7C4', ring: '#5A3B24', glyph: 'ani-bear' },
    elk: { name: '엘크', color: '#C6A470', soft: '#F3E6CF', ring: '#85673C', glyph: 'ani-elk' },
    salmon: { name: '연어', color: '#E06386', soft: '#FAD5DF', ring: '#A43A5B', glyph: 'ani-salmon' },
    hawk: { name: '매', color: '#5BA6D8', soft: '#D2E9F7', ring: '#2E6E9A', glyph: 'ani-hawk' },
    fox: { name: '여우', color: '#E2833A', soft: '#FADFC8', ring: '#A8561B', glyph: 'ani-fox' }
  };

  var PLAYER_COLORS = ['#C8553D', '#3E78B2', '#D99A24', '#4F8A5B'];
  var COLOR_NAMES = ['빨강', '파랑', '노랑', '초록'];
  /* v2.8 — 측면 패널 테두리 바깥 은은한 색 링(--pcolsoft)용: 플레이어 색 hex → rgba */
  function csSoft(hex, a) {
    var m = /^#([0-9a-fA-F]{6})$/.exec(String(hex || ''));
    if (!m) return 'rgba(62,134,99,' + (a == null ? .18 : a) + ')';
    var v = parseInt(m[1], 16);
    return 'rgba(' + ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + (a == null ? .18 : a) + ')';
  }
  var DEFAULT_NAMES = ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'];

  /* ---------- 동물 점수 카드 규칙(실물 카드 기준 · 단위: 쌍·무리·마리·종류·줄·점) ---------- */
  var CARD_RULES = {
    bear: {
      A: { lead: '짝(2마리 무리) 수', items: [['1쌍', '4점'], ['2쌍', '11점'], ['3쌍', '19점'], ['4쌍+', '27점']], note: '1마리·3마리+ 무리 0점' },
      B: { lead: '정확히 3마리짜리 무리', items: [['1무리', '10점'], ['2무리', '20점'], ['3무리', '30점']], note: '다른 크기 무리 0점' },
      C: { lead: '무리 크기별 (1·2·3마리)', items: [['1마리 무리', '2점'], ['2마리 무리', '5점'], ['3마리 무리', '8점']], note: '세 규모 모두 있으면 +3점 · 4마리+ 무리 0점' },
      D: { lead: '무리 크기별 (2·3·4마리)', items: [['2마리 무리', '5점'], ['3마리 무리', '8점'], ['4마리 무리', '13점']], note: '1마리·5마리+ 무리 0점' }
    },
    elk: {
      A: { lead: '곧게 한 줄로 이어진 무리', items: [['1마리', '2점'], ['2마리', '5점'], ['3마리', '9점'], ['4마리', '13점']], note: '방향 무관 · 한 줄 4마리까지' },
      B: { lead: '카드 모양 그대로 (회전 가능)', items: [['1마리', '2점'], ['나란히 2마리', '5점'], ['삼각형 3마리', '9점'], ['다이아몬드 4마리', '13점']], note: '무리끼리 맞닿아도 최대 점수 조합으로' },
      C: { lead: '이어진 무리 크기', items: [['1마리', '2점'], ['2마리', '4점'], ['3마리', '7점'], ['4마리', '10점'], ['5마리', '14점'], ['6마리', '18점'], ['7마리', '23점'], ['8마리+', '28점']] },
      D: { lead: '중심 타일 주위 고리 (최대 6마리)', items: [['1마리', '2점'], ['2마리', '5점'], ['3마리', '8점'], ['4마리', '12점'], ['5마리', '16점'], ['6마리', '21점']], note: '고리의 일부만 있어도 인정' }
    },
    salmon: {
      A: { lead: '떼 크기', items: [['1마리', '2점'], ['2마리', '5점'], ['3마리', '8점'], ['4마리', '12점'], ['5마리', '16점'], ['6마리', '20점'], ['7마리+', '25점']], note: '한 연어는 다른 연어 2마리까지만 인접' },
      B: { lead: '떼 크기', items: [['1마리', '2점'], ['2마리', '4점'], ['3마리', '9점'], ['4마리', '11점'], ['5마리+', '17점']], note: '한 연어는 다른 연어 2마리까지만 인접' },
      C: { lead: '3마리+ 떼만 점수', items: [['3마리', '10점'], ['4마리', '12점'], ['5마리+', '15점']], note: '1~2마리 떼 0점' },
      D: { lead: '3마리+ 떼만 점수', items: [['연어 1마리', '1점'], ['인접 다른 동물 1마리', '1점']], note: '1~2마리 떼 0점 · 한 동물은 한 번만' }
    },
    hawk: {
      A: { lead: '다른 매와 인접하지 않은 매', items: [['1마리', '2점'], ['2마리', '5점'], ['3마리', '8점'], ['4마리', '11점'], ['5마리', '14점'], ['6마리', '18점'], ['7마리', '22점'], ['8마리+', '26점']] },
      B: { lead: '인접하지 않고 가시선으로 이어진 매', items: [['2마리', '5점'], ['3마리', '9점'], ['4마리', '12점'], ['5마리', '16점'], ['6마리', '20점'], ['7마리', '24점'], ['8마리+', '28점']], note: '1마리 0점 · 가시선은 다른 매만 막음' },
      C: { lead: '인접하지 않은 두 매 사이 가시선', items: [['1줄', '3점'], ['2줄', '6점'], ['3줄', '9점'], ['4줄+', '12점']], note: '한 매가 여러 줄에 걸칠 수 있음' },
      D: { lead: '짝지은 두 매 사이 가시선 위 다른 동물', items: [['1종류', '4점'], ['2종류', '7점'], ['3종류+', '9점']], note: '다른 매 제외 · 한 매는 한 짝' }
    },
    fox: {
      A: { lead: '여우마다 인접한 동물 가짓수', items: [['1종류', '1점'], ['2종류', '2점'], ['3종류', '3점'], ['4종류', '4점'], ['5종류', '5점']], note: '여우 포함' },
      B: { lead: '여우마다 인접한 2마리+ 동물 종류', items: [['1종류', '3점'], ['2종류', '5점'], ['3종류', '7점']], note: '여우 제외 · 둘이 맞닿을 필요 없음' },
      C: { lead: '여우마다 인접한 동물 1종의 최대 마릿수', items: [['1마리', '1점'], ['2마리', '2점'], ['3마리', '3점'], ['4마리', '4점'], ['5마리', '5점'], ['6마리', '6점']], note: '여우 제외' },
      D: { lead: '짝지은 여우 주변 8칸의 2마리+ 동물 종류', items: [['1종류', '5점'], ['2종류', '7점'], ['3종류', '9점'], ['4종류+', '11점']], note: '여우 제외 · 한 여우는 한 짝' }
    }
  };
  var VAR_RULES = {
    family: { name: '초심자', lead: '무리 크기 (다섯 동물 공통)', items: [['1마리 무리', '2점'], ['2마리 무리', '5점'], ['3마리+ 무리', '9점']], note: '한 동물도 1마리 무리로 셈' },
    intermediate: { name: '중급자', lead: '무리 크기 (다섯 동물 공통)', items: [['2마리 무리', '5점'], ['3마리 무리', '8점'], ['4마리+ 무리', '12점']], note: '1마리 무리 0점' }
  };

  /* ---------- 실물 타일 85장 ----------
     [지형1, 지형2, [동물…]]  ·  단일 지형 타일은 핵심(Keystone) 타일: [지형, 동물] → 솔방울 표시 */
  var SINGLE_TILES = [
    ['wetland', 'fox'], ['wetland', 'salmon'], ['forest', 'fox'], ['mountain', 'elk'], ['meadow', 'elk'],
    ['meadow', 'salmon'], ['river', 'bear'], ['mountain', 'hawk'], ['meadow', 'salmon'], ['mountain', 'bear'],
    ['mountain', 'hawk'], ['river', 'salmon'], ['wetland', 'hawk'], ['river', 'hawk'], ['forest', 'fox'],
    ['mountain', 'elk'], ['forest', 'bear'], ['forest', 'elk'], ['river', 'hawk'], ['river', 'bear'],
    ['forest', 'bear'], ['wetland', 'fox'], ['wetland', 'salmon'], ['meadow', 'fox'], ['meadow', 'elk']
  ];
  var DOUBLE2_TILES = [
    // 1열 (사진 왼쪽 열, 위→아래)
    ['river', 'mountain', ['hawk', 'elk']], ['wetland', 'river', ['hawk', 'bear']], ['mountain', 'meadow', ['elk', 'salmon']], ['meadow', 'river', ['fox', 'hawk']], ['forest', 'meadow', ['elk', 'fox']], ['river', 'mountain', ['salmon', 'hawk']], ['wetland', 'river', ['salmon', 'bear']], ['forest', 'wetland', ['fox', 'hawk']], ['wetland', 'river', ['fox', 'hawk']],
    // 2열
    ['river', 'mountain', ['salmon', 'bear']], ['mountain', 'meadow', ['bear', 'salmon']], ['wetland', 'river', ['fox', 'salmon']], ['forest', 'river', ['elk', 'hawk']], ['meadow', 'wetland', ['salmon', 'hawk']], ['river', 'mountain', ['hawk', 'bear']], ['forest', 'meadow', ['bear', 'elk']], ['forest', 'river', ['elk', 'bear']], ['meadow', 'wetland', ['elk', 'salmon']],
    // 3열
    ['forest', 'river', ['bear', 'salmon']], ['meadow', 'wetland', ['fox', 'hawk']], ['forest', 'river', ['fox', 'salmon']], ['forest', 'wetland', ['elk', 'salmon']], ['wetland', 'river', ['salmon', 'hawk']], ['meadow', 'wetland', ['elk', 'fox']], ['forest', 'river', ['fox', 'bear']], ['forest', 'meadow', ['fox', 'salmon']], ['meadow', 'river', ['fox', 'bear']],
    // 4열
    ['forest', 'wetland', ['bear', 'fox']], ['meadow', 'river', ['elk', 'hawk']], ['forest', 'meadow', ['bear', 'fox']], ['meadow', 'river', ['elk', 'salmon']], ['mountain', 'forest', ['hawk', 'bear']], ['mountain', 'wetland', ['elk', 'fox']], ['mountain', 'meadow', ['hawk', 'elk']], ['forest', 'meadow', ['elk', 'salmon']], ['forest', 'wetland', ['bear', 'salmon']],
    // 5열
    ['mountain', 'wetland', ['elk', 'hawk']], ['mountain', 'forest', ['hawk', 'elk']], ['mountain', 'wetland', ['hawk', 'salmon']], ['mountain', 'meadow', ['hawk', 'fox']], ['mountain', 'forest', ['bear', 'fox']], ['forest', 'wetland', ['elk', 'hawk']], ['mountain', 'forest', ['elk', 'fox']], ['mountain', 'wetland', ['bear', 'salmon']], ['river', 'mountain', ['bear', 'elk']]
  ];
  var DOUBLE3_TILES = [
    // 1열
    ['forest', 'river', ['fox', 'hawk', 'elk']], ['mountain', 'forest', ['bear', 'fox', 'elk']], ['river', 'mountain', ['hawk', 'salmon', 'bear']],
    // 2열
    ['meadow', 'river', ['hawk', 'fox', 'bear']], ['mountain', 'wetland', ['hawk', 'fox', 'bear']], ['mountain', 'meadow', ['bear', 'fox', 'elk']], ['mountain', 'meadow', ['fox', 'salmon', 'bear']], ['meadow', 'wetland', ['fox', 'salmon', 'hawk']], ['forest', 'meadow', ['fox', 'salmon', 'elk']],
    // 3열
    ['mountain', 'wetland', ['bear', 'salmon', 'elk']], ['mountain', 'forest', ['bear', 'hawk', 'elk']], ['wetland', 'river', ['hawk', 'salmon', 'bear']], ['meadow', 'river', ['fox', 'salmon', 'bear']], ['forest', 'wetland', ['hawk', 'salmon', 'elk']], ['meadow', 'wetland', ['fox', 'salmon', 'elk']]
  ];

  /* ---------- 시작 타일 5세트 (3칸 묶음 · 사진 실물 기준) ----------
     core: 단일 지형 + 핵심 동물(솔방울) / out 2칸: 2지형 타일 (동물 3종 + 동물 2종) */
  var STARTERS = [
    { id: 'S1', core: { hab: 'meadow', ani: 'fox' }, out: [{ habs: ['river', 'wetland'], animals: ['fox', 'salmon', 'hawk'] }, { habs: ['mountain', 'forest'], animals: ['bear', 'elk'] }] },
    { id: 'S2', core: { hab: 'river', ani: 'salmon' }, out: [{ habs: ['forest', 'meadow'], animals: ['bear', 'salmon', 'elk'] }, { habs: ['wetland', 'mountain'], animals: ['fox', 'hawk'] }] },
    { id: 'S3', core: { hab: 'mountain', ani: 'bear' }, out: [{ habs: ['wetland', 'forest'], animals: ['fox', 'hawk', 'elk'] }, { habs: ['meadow', 'river'], animals: ['salmon', 'bear'] }] },
    { id: 'S4', core: { hab: 'forest', ani: 'elk' }, out: [{ habs: ['river', 'mountain'], animals: ['bear', 'hawk', 'elk'] }, { habs: ['meadow', 'wetland'], animals: ['fox', 'salmon'] }] },
    { id: 'S5', core: { hab: 'wetland', ani: 'hawk' }, out: [{ habs: ['forest', 'river'], animals: ['hawk', 'salmon', 'elk'] }, { habs: ['mountain', 'meadow'], animals: ['bear', 'fox'] }] }
  ];

  /* ---------- 타일 목록 만들기 (id: t01~t85) ---------- */
  var ALL_TILES = (function () {
    var out = [], n = 0;
    function push(t) { n += 1; t.id = 't' + (n < 10 ? '0' + n : n); out.push(t); return t; }
    SINGLE_TILES.forEach(function (s) { push({ habs: [s[0]], animals: [s[1]], keystone: s[1], single: true }); });
    DOUBLE2_TILES.forEach(function (t) { push({ habs: [t[0], t[1]], animals: t.slice(2)[0].slice(), keystone: null, single: false }); });
    DOUBLE3_TILES.forEach(function (t) { push({ habs: [t[0], t[1]], animals: t.slice(2)[0].slice(), keystone: null, single: false }); });
    return out;
  })();

  function tileCountFor(count) { return count === 4 ? 83 : count === 3 ? 63 : 43; }

  /* ---------- 도움말(설명서) 데이터 — 호스트의 openManual 연결용 ---------- */
  var MANUAL = {
    id: 'cascadia',
    game: 'cascadia',
    title: '캐스캐디아',
    subtitle: '규칙 요약',
    sections: [
      {
        heading: '목표와 준비',
        lines: [
          '태평양 북서부 생태계를 가장 번성하게 만든 사람이 승리합니다. 모두 정확히 20턴씩 차례를 가집니다.',
          '인원별 서식지 타일: 1인 43장 · 2인 43장 · 3인 63장 · 4인 83장 (85장 중 무작위로 필요한 만큼만 사용).',
          '시작 타일: 3칸 묶음 5세트 중 무작위 1세트씩. 시작 타일의 3칸도 광역 지형에서 각각 1칸으로 셉니다.',
          '동물 점수 카드: 곰·엘크·연어·매·여우 각각 A~D 중 1장씩 고릅니다(처음에는 A 추천). 초심자/중급자는 다섯 동물이 같은 카드 하나를 씁니다.',
          '선택지에 타일 4장을 펼치고, 주머니에서 동물 토큰 4개를 뽑아 한 장씩 짝지어 놓습니다. 두 칸씩 남는 타일은 상자에 돌려놓습니다.'
        ]
      },
      {
        heading: '한 차례 순서',
        lines: [
          '① 과잉 공급 확인 — 선택지의 동물 토큰 4개가 모두 같으면 반드시 「4개 교체」 버튼을 눌러 전부 교체합니다(해결될 때까지 반복, 교체하기 전에는 선택지를 고를 수 없어요). 3개가 같으면 차례를 시작하는 사람이 이번 차례에 한 번만, 원하면 그 3개를 교체합니다. 솔방울은 들지 않습니다.',
          '② 솔방울 사용(선택) — 차례에 원하는 만큼 연속 사용할 수 있습니다. 1개로 ㉠ 타일 1장과 토큰 1개를 따로따로 원하는 대로 가져오기, 또는 ㉡ 동물 토큰을 원하는 만큼 치우고 새로 교체하기.',
          '③ 선택지의 4쌍 중 1쌍(타일 1장 + 토큰 1개)을 가져옵니다.',
          '④ 타일 배치 — 기존 타일(시작 타일 포함)과 변을 한 개 이상 맞닿게 빈 칸에 놓습니다. 60° 단위로 회전할 수 있고, 겹치거나 옮길 수 없으며, 지형이 꼭 이어질 필요는 없습니다.',
          '⑤ 동물 토큰 배치 — 토큰이 없고 그 동물 그림이 있는 내 타일 1곳에 놓습니다. 놓을 수 없거나 놓기 싫으면 주머니로 돌려놓습니다. 핵심(단일 지형) 타일에 표시된 동물 토큰을 놓으면 즉시 솔방울 1개를 얻습니다.',
          '⑥ 선택지 빈자리를 타일 더미와 토큰 주머니에서 보충합니다. 타일을 보충할 수 없으면(1인은 2쌍을 채울 타일이 모자라면) 게임이 끝나고 점수를 매깁니다.'
        ]
      },
      {
        heading: '1인 솔로 규칙',
        lines: [
          '준비는 2인과 같지만 타일 43장을 쓰고, 시작 타일 1세트만 자기 앞에 둡니다.',
          '차례마다 타일·토큰을 배치한 뒤, 선택지에서 덱에서 가장 먼(아래쪽) 한 쌍을 게임에서 제거합니다. 남은 2쌍을 옮기고, 앞의 두 칸을 더미·주머니에서 새로 채웁니다.',
          '타일 더미에 1장만 남아 더 이상 4쌍을 만들지 못하면 게임이 끝납니다(나도 정확히 20턴).'
        ]
      },
      {
        heading: '게임 종료와 점수',
        lines: [
          '① 동물 점수 — 이번 판에 고른 동물 점수 카드 5종의 규칙대로 계산합니다.',
          '② 광역 지형 — 같은 지형이 변으로 이어진 최대 단일 덩어리 하나만 셉니다. 1칸 = 1점(지형 5종 각각).',
          '③ 광역 지형 상위권 보너스 — 1인: 7칸 이상인 지형마다 +2점 · 2인: 더 큰 쪽 +2점(동률이면 1점씩) · 3·4인: 1등 +3점, 2등 +1점(1등 2명 동률이면 각 +2점, 3명 이상 동률이면 각 +1점, 2등 동률은 0점).',
          '④ 남은 솔방울 1개 = 1점. 총점이 가장 높은 사람이 우승하고, 동점이면 솔방울이 많은 사람, 그래도 같으면 공동 우승입니다.',
          '광역 지형 보너스는 설정에서 끌 수 있습니다(끄면 ②의 덩어리 점수만 계산).'
        ]
      },
      {
        heading: '동물 점수 카드 핵심',
        lines: [
          '곰 — 맞닿은 곰 무리. 카드에 적힌 마릿수(짝 2마리, 3마리, 4마리 등)와 정확히 같은 무리만 점수. 두 무리가 맞닿으면 한 무리로 셉니다.',
          '엘크 — 무리끼리 맞닿아도 되지만 각 엘크는 한 무리에만. 연결된 엘크들은 카드에 맞는 최고 점수 조합으로 나눕니다.',
          '연어 — 떼 = 서로 이어진 연어. 연어 1마리는 다른 연어 2마리까지만 인접할 수 있습니다(삼각형 3마리는 가능). 연어 3마리 이상과 인접한 연어는 어느 떼에도 들지 못하고 빠지며, 남은 연어로 떼를 다시 셉니다.',
          '매 — 가시선은 타일의 변(꼭지점 아님)을 직각으로 지나 중심을 잇는 일직선. 다른 매만 가시선을 막고, 빈칸·다른 동물은 막지 않습니다. 인접한 두 매는 가시선으로 치지 않습니다(C).',
          '여우 — 여우 1마리 기준 주변 6칸, 여우 1쌍 기준 주변 8칸에 있는 동물을 봅니다. B·D의 "2마리+ 종류"는 같은 종이 2마리 이상 있으면 3마리 이상이어도 한 종류로 1쌍만 셉니다.'
        ]
      },
      {
        heading: '타일 구성 (실물 기준)',
        lines: [
          '서식지 타일 85장 = 단일 지형 + 동물 1종(핵심 타일, 솔방울 표시) 25장 + 2지형 + 동물 2종 45장 + 2지형 + 동물 3종 15장.',
          '동물 토큰은 곰·엘크·연어·매·여우 각 20개(총 100개). 솔방울은 게임 종료 시 남은 1개당 1점입니다.',
          '이 앱은 실물 사진의 타일 85장과 시작 타일 5세트를 그대로 옮겨 담았고, 점수는 보드의 타일·토큰 배치에서 자동으로 계산합니다.'
        ]
      }
    ]
  };
  MANUAL.text = MANUAL.sections.map(function (s) { return '【' + s.heading + '】 ' + s.lines.join(' '); }).join('\n');

  /* ---------- 작은 유틸 ---------- */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function keyOf(q, r) { return q + ',' + r; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }
  function lookup(arr, idx) { return arr[Math.min(Math.max(idx, 0), arr.length - 1)] || 0; }

  /* =====================================================================
     점수 계산 엔진 (규칙서 기준 · 독립 순수 함수)
     ===================================================================== */
  function edgeHab(cell, e) {
    if (cell.habs.length === 1) return cell.habs[0];
    return ((e + (cell.rot || 0)) % 6 < 3) ? cell.habs[0] : cell.habs[1];
  }
  function makeMap(cells) {
    var m = new Map();
    cells.forEach(function (c) { m.set(keyOf(c.q, c.r), c); });
    return m;
  }
  function neighborsOf(cell, map) {
    var out = [];
    for (var e = 0; e < 6; e++) {
      var n = map.get(keyOf(cell.q + DIRS[e][0], cell.r + DIRS[e][1]));
      if (n) out.push(n);
    }
    return out;
  }
  function areAdjacent(a, b) {
    var dq = b.q - a.q, dr = b.r - a.r;
    for (var e = 0; e < 6; e++) if (DIRS[e][0] === dq && DIRS[e][1] === dr) return true;
    return false;
  }
  function componentsOfTokens(cells, species, map, excludeSet) {
    var toks = [], tokSet = new Set();
    cells.forEach(function (c) {
      if (c.token !== species) return;
      if (excludeSet && excludeSet.has(keyOf(c.q, c.r))) return;
      toks.push(c); tokSet.add(keyOf(c.q, c.r));
    });
    var seen = new Set(), comps = [];
    toks.forEach(function (c) {
      var k0 = keyOf(c.q, c.r);
      if (seen.has(k0)) return;
      var comp = [], st = [c]; seen.add(k0);
      while (st.length) {
        var x = st.pop(); comp.push(x);
        for (var e = 0; e < 6; e++) {
          var nk = keyOf(x.q + DIRS[e][0], x.r + DIRS[e][1]);
          if (tokSet.has(nk) && !seen.has(nk)) { seen.add(nk); st.push(map.get(nk)); }
        }
      }
      comps.push(comp);
    });
    return comps;
  }
  function lowestBitIndex(mask) { return 31 - Math.clz32(mask & -mask); }

  /* 최대 점수 묶음 고르기(elk A·B·D): 후보 {mask, pts} 중 겹치지 않게 골라 합 최대 */
  function bestPacking(n, candidates) {
    if (!n) return 0;
    var parent = [];
    for (var i = 0; i < n; i++) parent.push(i);
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function uni(a, b) { a = find(a); b = find(b); if (a !== b) parent[a] = b; }
    candidates.forEach(function (c) {
      var first = -1;
      for (var t = 0; t < n; t++) if (c.mask & (1 << t)) { if (first < 0) first = t; else uni(first, t); }
    });
    var groups = new Map();
    candidates.forEach(function (c) {
      var r = find(lowestBitIndex(c.mask));
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(c);
    });
    var total = 0;
    groups.forEach(function (list, root) {
      var members = [];
      for (var t = 0; t < n; t++) if (find(t) === root) members.push(t);
      var local = new Map();
      members.forEach(function (t, k) { local.set(t, k); });
      var m = members.length;
      var bestByMask = new Map();
      list.forEach(function (c) {
        var lm = 0;
        for (var t = 0; t < n; t++) if (c.mask & (1 << t)) lm |= (1 << local.get(t));
        if (!bestByMask.has(lm) || bestByMask.get(lm) < c.pts) bestByMask.set(lm, c.pts);
      });
      var byTok = [];
      for (var k = 0; k < m; k++) byTok.push([]);
      bestByMask.forEach(function (pts, lm) {
        for (var k = 0; k < m; k++) if (lm & (1 << k)) byTok[k].push({ mask: lm, pts: pts });
      });
      var memo = new Map();
      function f(mask) {
        if (!mask) return 0;
        if (memo.has(mask)) return memo.get(mask);
        var low = mask & -mask, k0 = 31 - Math.clz32(low);
        var best = f(mask & ~low);
        var arr = byTok[k0];
        for (var z = 0; z < arr.length; z++) {
          var c = arr[z];
          if ((c.mask & mask) === c.mask) {
            var v = c.pts + f(mask & ~c.mask);
            if (v > best) best = v;
          }
        }
        memo.set(mask, best);
        return best;
      }
      total += f((m >= 31) ? 0x7fffffff : ((1 << m) - 1));
    });
    return total;
  }

  /* 최대 점수 짝짓기(hawk D·fox D): edge {a,b,w}, 한 토큰은 한 짝만 */
  function bestMatching(n, edges) {
    if (!n || !edges.length) return 0;
    var parent = [];
    for (var i = 0; i < n; i++) parent.push(i);
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function uni(a, b) { a = find(a); b = find(b); if (a !== b) parent[a] = b; }
    edges.forEach(function (e) { if (e.w > 0) uni(e.a, e.b); });
    var groups = new Map();
    edges.forEach(function (e) {
      if (e.w <= 0) return;
      var r = find(e.a);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(e);
    });
    var total = 0;
    groups.forEach(function (list, root) {
      var members = [];
      for (var t = 0; t < n; t++) if (find(t) === root) members.push(t);
      var local = new Map();
      members.forEach(function (t, k) { local.set(t, k); });
      var m = members.length;
      var adj = [];
      for (var k = 0; k < m; k++) adj.push([]);
      var bestEdge = new Map();
      list.forEach(function (e) {
        var a = local.get(e.a), b = local.get(e.b);
        var mk = a < b ? a + ':' + b : b + ':' + a;
        if (!bestEdge.has(mk) || bestEdge.get(mk) < e.w) bestEdge.set(mk, e.w);
      });
      bestEdge.forEach(function (w, mk) {
        var p = mk.split(':'), a = +p[0], b = +p[1];
        adj[a].push({ to: b, w: w }); adj[b].push({ to: a, w: w });
      });
      var memo = new Map();
      function f(mask) {
        if (!mask) return 0;
        if (memo.has(mask)) return memo.get(mask);
        var low = mask & -mask, k0 = 31 - Math.clz32(low);
        var best = f(mask & ~low);
        var arr = adj[k0];
        for (var z = 0; z < arr.length; z++) {
          var e = arr[z];
          if (mask & (1 << e.to)) {
            var v = e.w + f(mask & ~low & ~(1 << e.to));
            if (v > best) best = v;
          }
        }
        memo.set(mask, best);
        return best;
      }
      total += f((m >= 31) ? 0x7fffffff : ((1 << m) - 1));
    });
    return total;
  }

  /* 초심자/중급자: 다섯 동물 모두 같은 무리 크기 규칙 (연결된 같은 동물 무리) */
  function groupVariant(species, cells, mode, map) {
    var comps = componentsOfTokens(cells, species, map);
    var pts = 0, parts = [];
    comps.forEach(function (comp) {
      var s = comp.length, v;
      if (mode === 'family') v = s === 1 ? 2 : s === 2 ? 5 : 9;
      else v = s === 2 ? 5 : s === 3 ? 8 : s >= 4 ? 12 : 0;
      pts += v;
      if (v) parts.push(s + '마리 ' + v + '점');
    });
    return { pts: pts, detail: parts.length ? parts.join(' · ') : '0점' };
  }

  /* ---- 곰 ---- */
  function scoreBear(cells, card, mode, map) {
    if (mode !== 'standard') return groupVariant('bear', cells, mode, map);
    var comps = componentsOfTokens(cells, 'bear', map);
    var sizes = comps.map(function (c) { return c.length; });
    var pts = 0, detail = '';
    if (card === 'A') {
      var pairs = sizes.filter(function (s) { return s === 2; }).length;
      pts = lookup([0, 4, 11, 19, 27], pairs);
      detail = '2마리 무리 ' + pairs + '쌍 → ' + pts + '점';
    } else if (card === 'B') {
      var tri = sizes.filter(function (s) { return s === 3; }).length;
      pts = tri * 10;
      detail = '3마리 무리 ' + tri + '무리 → ' + pts + '점';
    } else if (card === 'C') {
      var c1 = 0, c2 = 0, c3 = 0;
      sizes.forEach(function (s) { if (s === 1) { c1++; pts += 2; } else if (s === 2) { c2++; pts += 5; } else if (s === 3) { c3++; pts += 8; } });
      var bonus = (c1 > 0 && c2 > 0 && c3 > 0) ? 3 : 0; pts += bonus;
      detail = '1마리 ' + c1 + ' · 2마리 ' + c2 + ' · 3마리 ' + c3 + (bonus ? ' · 세 규모 모두 +3' : '') + ' → ' + pts + '점';
    } else {
      var d2 = 0, d3 = 0, d4 = 0;
      sizes.forEach(function (s) { if (s === 2) { d2++; pts += 5; } else if (s === 3) { d3++; pts += 8; } else if (s === 4) { d4++; pts += 13; } });
      detail = '2마리 ' + d2 + ' · 3마리 ' + d3 + ' · 4마리 ' + d4 + ' → ' + pts + '점';
    }
    return { pts: pts, detail: detail };
  }

  /* ---- 엘크 ---- */
  function elkConnectedCandidates(elks, idx, map) {
    // 연결된 부분집합(최대 8마리) 후보 — 모양 무관(C)
    var n = elks.length, byMask = new Map();
    function w(k) { return lookup([0, 2, 4, 7, 10, 14, 18, 23, 28], k); }
    // 각 시작 토큰에서 BFS 성장으로 크기 1..8 연결 부분집합 열거 (중복은 mask로 제거)
    for (var s = 0; s < n; s++) {
      var startMask = 1 << s;
      var frontier = [{ mask: startMask, last: s, cand: [s] }];
      var seenMasks = new Set();
      while (frontier.length) {
        var cur = frontier.shift();
        if (!byMask.has(cur.mask)) byMask.set(cur.mask, w(cur.cand.length));
        if (cur.cand.length >= 8) continue;
        // 현재 집합에 인접한 바깥 토큰
        var ext = [];
        cur.cand.forEach(function (t) {
          for (var e = 0; e < 6; e++) {
            var nk = keyOf(elks[t].q + DIRS[e][0], elks[t].r + DIRS[e][1]);
            if (idx.has(nk)) { var j = idx.get(nk); if (!(cur.mask & (1 << j)) && ext.indexOf(j) < 0) ext.push(j); }
          }
        });
        for (var z = 0; z < ext.length; z++) {
          var j = ext[z];
          var nm = cur.mask | (1 << j);
          if (seenMasks.has(nm)) continue;
          seenMasks.add(nm);
          frontier.push({ mask: nm, last: j, cand: cur.cand.concat([j]) });
        }
      }
      byMask.set(startMask, 2);
    }
    var out = [];
    byMask.forEach(function (pts, mask) { out.push({ mask: mask, pts: pts }); });
    return out;
  }

  function scoreElk(cells, card, mode, map) {
    if (mode !== 'standard') return groupVariant('elk', cells, mode, map);
    var elks = cells.filter(function (c) { return c.token === 'elk'; });
    var n = elks.length;
    if (!n) return { pts: 0, detail: '엘크 없음' };
    var idx = new Map();
    elks.forEach(function (c, i) { idx.set(keyOf(c.q, c.r), i); });

    if (card === 'C') {
      // 연결된 엘크 덩어리마다: 8마리 이하는 통째로, 큰 덩어리는 연결 부분집합 최적 분할
      var comps = componentsOfTokens(cells, 'elk', map);
      var ptsC = 0, partsC = [];
      comps.forEach(function (comp) {
        if (comp.length <= 8) {
          var v = lookup([0, 2, 4, 7, 10, 14, 18, 23, 28], comp.length);
          ptsC += v; partsC.push(comp.length + '마리 ' + v + '점');
        } else if (comp.length <= 12) {
          // 덩어리 내부 토큰만 인덱싱해 최적 분할
          var sub = new Array(comp.length); var subIdx = new Map();
          comp.forEach(function (c, i) { sub[i] = c; subIdx.set(keyOf(c.q, c.r), i); });
          var cs = elkConnectedCandidates(sub, subIdx, map);
          var vv = bestPacking(comp.length, cs);
          ptsC += vv; partsC.push(comp.length + '마리 덩어리 → ' + vv + '점');
        } else {
          // 아주 큰 덩어리(드묾): 8마리씩 연결된 조각으로 나눠 계산
          var left = comp.slice(); var vv2 = 0;
          while (left.length) {
            var take = Math.min(8, left.length);
            var chunk = [left.shift()];
            var more = true;
            while (chunk.length < take && left.length) {
              var found = -1;
              for (var a = 0; a < left.length; a++) {
                if (chunk.some(function (x) { return areAdjacent(x, left[a]); })) { found = a; break; }
              }
              if (found < 0) break;
              chunk.push(left.splice(found, 1)[0]);
            }
            vv2 += lookup([0, 2, 4, 7, 10, 14, 18, 23, 28], chunk.length);
          }
          ptsC += vv2; partsC.push(comp.length + '마리 덩어리 → ' + vv2 + '점');
        }
      });
      return { pts: ptsC, detail: partsC.join(' · ') };
    }

    var cands = [];
    var seenCand = new Map();
    function add(mask, pts) { if (!seenCand.has(mask) || seenCand.get(mask) < pts) seenCand.set(mask, pts); }

    if (card === 'A') {
      for (var di = 0; di < 3; di++) {
        var d = di;
        elks.forEach(function (c) {
          var pk = keyOf(c.q - DIRS[d][0], c.r - DIRS[d][1]);
          if (idx.has(pk)) return; // 줄의 맨 앞에서만 생성
          var run = [c], cur = c;
          while (true) {
            var nk = keyOf(cur.q + DIRS[d][0], cur.r + DIRS[d][1]);
            if (idx.has(nk)) { cur = elks[idx.get(nk)]; run.push(cur); } else break;
          }
          for (var s = 0; s < run.length; s++) {
            for (var len = 1; len <= 4 && s + len <= run.length; len++) {
              var mask = 0;
              for (var k = 0; k < len; k++) mask |= 1 << idx.get(keyOf(run[s + k].q, run[s + k].r));
              add(mask, [0, 2, 5, 9, 13][len]);
            }
          }
        });
      }
    } else if (card === 'B') {
      for (var i = 0; i < n; i++) add(1 << i, 2);
      for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) if (areAdjacent(elks[i], elks[j])) add((1 << i) | (1 << j), 5);
      for (var i = 0; i < n; i++) {
        var nb = [];
        for (var j = 0; j < n; j++) if (j !== i && areAdjacent(elks[i], elks[j])) nb.push(j);
        for (var a = 0; a < nb.length; a++) for (var b = a + 1; b < nb.length; b++) {
          if (areAdjacent(elks[nb[a]], elks[nb[b]])) add((1 << i) | (1 << nb[a]) | (1 << nb[b]), 9);
        }
      }
      for (var i = 0; i < n; i++) {
        for (var d = 0; d < 6; d++) {
          var ids = [d, (d + 1) % 6, (d + 2) % 6].map(function (dd) {
            var nk = keyOf(elks[i].q + DIRS[dd][0], elks[i].r + DIRS[dd][1]);
            return idx.has(nk) ? idx.get(nk) : -1;
          });
          if (ids[0] >= 0 && ids[1] >= 0 && ids[2] >= 0) {
            add((1 << i) | (1 << ids[0]) | (1 << ids[1]) | (1 << ids[2]), 13);
          }
        }
      }
    } else { // D — 중심 타일 주위 고리(최대 6마리, 일부만 있어도 인정)
      for (var i = 0; i < n; i++) add(1 << i, 2);
      cells.forEach(function (center) {
        var ks = [];
        for (var e = 0; e < 6; e++) {
          var nk = keyOf(center.q + DIRS[e][0], center.r + DIRS[e][1]);
          if (idx.has(nk)) ks.push(idx.get(nk));
        }
        if (!ks.length) return;
        var total = 1 << ks.length;
        for (var sub = 1; sub < total; sub++) {
          var mask = 0, k = 0;
          for (var b = 0; b < ks.length; b++) if (sub & (1 << b)) { mask |= 1 << ks[b]; k++; }
          add(mask, lookup([0, 2, 5, 8, 12, 16, 21], k));
        }
      });
    }
    seenCand.forEach(function (pts, mask) { cands.push({ mask: mask, pts: pts }); });
    var pts = bestPacking(n, cands);
    return { pts: pts, detail: '엘크 ' + n + '마리 최적 조합 → ' + pts + '점' };
  }

  /* ---- 연어 ---- */
  function salmonRuns(cells, map) {
    var sal = cells.filter(function (c) { return c.token === 'salmon'; });
    var setK = new Set(sal.map(function (c) { return keyOf(c.q, c.r); }));
    var excl = new Set();
    sal.forEach(function (c) {
      var d = 0;
      for (var e = 0; e < 6; e++) if (setK.has(keyOf(c.q + DIRS[e][0], c.r + DIRS[e][1]))) d++;
      if (d >= 3) excl.add(keyOf(c.q, c.r));
    });
    return componentsOfTokens(cells, 'salmon', map, excl);
  }
  function scoreSalmon(cells, card, mode, map) {
    if (mode !== 'standard') return groupVariant('salmon', cells, mode, map);
    var runs = salmonRuns(cells, map);
    var sizes = runs.map(function (r) { return r.length; });
    var pts = 0, detail = '';
    if (card === 'A') {
      sizes.forEach(function (s) { pts += lookup([0, 2, 5, 8, 12, 16, 20, 25], s); });
      detail = '떼 ' + (sizes.length ? sizes.join('·') + '마리' : '없음') + ' → ' + pts + '점';
    } else if (card === 'B') {
      sizes.forEach(function (s) { pts += lookup([0, 2, 4, 9, 11, 17], s); });
      detail = '떼 ' + (sizes.length ? sizes.join('·') + '마리' : '없음') + ' → ' + pts + '점';
    } else if (card === 'C') {
      runs.forEach(function (r) { if (r.length === 3) pts += 10; else if (r.length === 4) pts += 12; else if (r.length >= 5) pts += 15; });
      detail = '3마리+ 떼 ' + sizes.filter(function (s) { return s >= 3; }).length + '개 → ' + pts + '점';
    } else {
      runs.forEach(function (r) {
        var s = r.length; if (s < 3) return;
        var adj = new Set();
        r.forEach(function (c) {
          for (var e = 0; e < 6; e++) {
            var n = map.get(keyOf(c.q + DIRS[e][0], c.r + DIRS[e][1]));
            if (n && n.token && n.token !== 'salmon') adj.add(keyOf(n.q, n.r));
          }
        });
        pts += s + adj.size;
      });
      detail = '3마리+ 떼 ' + sizes.filter(function (s) { return s >= 3; }).length + '개(연어+인접 동물) → ' + pts + '점';
    }
    return { pts: pts, detail: detail };
  }

  /* ---- 매 ---- */
  function hawkLosPairs(hawks, hawkSet, map) {
    var out = [];
    for (var i = 0; i < hawks.length; i++) for (var j = i + 1; j < hawks.length; j++) {
      var a = hawks[i], b = hawks[j];
      var dq = b.q - a.q, dr = b.r - a.r;
      var steps = 0, sq = 0, sr = 0;
      if (dr === 0 && dq !== 0) { steps = Math.abs(dq); sq = dq > 0 ? 1 : -1; }
      else if (dq === 0 && dr !== 0) { steps = Math.abs(dr); sr = dr > 0 ? 1 : -1; }
      else if (dq + dr === 0 && dq !== 0) { steps = Math.abs(dq); sq = dq > 0 ? 1 : -1; sr = dq > 0 ? -1 : 1; }
      else continue;
      if (steps < 2) continue; // 인접한 두 매는 가시선(가시선 1줄)으로 치지 않음
      var blocked = false, mids = [];
      for (var k = 1; k < steps; k++) {
        var mq = a.q + sq * k, mr = a.r + sr * k, mk = keyOf(mq, mr);
        if (hawkSet.has(mk)) { blocked = true; break; }
        mids.push(map.get(mk));
      }
      if (!blocked) out.push({ i: i, j: j, steps: steps, mids: mids });
    }
    return out;
  }
  function scoreHawk(cells, card, mode, map) {
    if (mode !== 'standard') return groupVariant('hawk', cells, mode, map);
    var hawks = cells.filter(function (c) { return c.token === 'hawk'; });
    var n = hawks.length;
    if (!n) return { pts: 0, detail: '매 없음' };
    var hawkSet = new Set(hawks.map(function (c) { return keyOf(c.q, c.r); }));
    var adj = [];
    for (var i = 0; i < n; i++) {
      var d = 0;
      for (var e = 0; e < 6; e++) if (hawkSet.has(keyOf(hawks[i].q + DIRS[e][0], hawks[i].r + DIRS[e][1]))) d++;
      adj.push(d);
    }
    var pairs = hawkLosPairs(hawks, hawkSet, map); // steps>=2 (인접 제외) + 다른 매가 막지 않음
    var pts = 0, detail = '';
    if (card === 'A') {
      var lone = adj.filter(function (d) { return d === 0; }).length;
      pts = lookup([0, 2, 5, 8, 11, 14, 18, 22, 26], lone);
      detail = '인접 매 없는 매 ' + lone + '마리 → ' + pts + '점';
    } else if (card === 'B') {
      var hasLos = new Set();
      pairs.forEach(function (p) { hasLos.add(p.i); hasLos.add(p.j); });
      var qual = 0;
      for (var i = 0; i < n; i++) if (adj[i] === 0 && hasLos.has(i)) qual++;
      pts = lookup([0, 0, 5, 9, 12, 16, 20, 24, 28], qual);
      detail = '가시선으로 이어진 외로운 매 ' + qual + '마리 → ' + pts + '점';
    } else if (card === 'C') {
      pts = pairs.length * 3;
      detail = '가시선 ' + pairs.length + '줄 × 3점 → ' + pts + '점';
    } else {
      var edges = [];
      pairs.forEach(function (p) {
        var sp = new Set();
        p.mids.forEach(function (m) { if (m && m.token && m.token !== 'hawk') sp.add(m.token); });
        var k = sp.size;
        var w = k === 0 ? 0 : k === 1 ? 4 : k === 2 ? 7 : 9;
        if (w > 0) edges.push({ a: p.i, b: p.j, w: w });
      });
      pts = bestMatching(n, edges);
      detail = '매 짝 최적 조합 → ' + pts + '점';
    }
    return { pts: pts, detail: detail };
  }

  /* ---- 여우 ---- */
  function scoreFox(cells, card, mode, map) {
    if (mode !== 'standard') return groupVariant('fox', cells, mode, map);
    var foxes = cells.filter(function (c) { return c.token === 'fox'; });
    var n = foxes.length;
    if (!n) return { pts: 0, detail: '여우 없음' };
    var pts = 0, detail = '';
    if (card === 'A') {
      foxes.forEach(function (f) {
        var sp = new Set();
        neighborsOf(f, map).forEach(function (nb) { if (nb.token) sp.add(nb.token); });
        pts += sp.size;
      });
      detail = '여우 ' + n + '마리 인접 가짓수 합 → ' + pts + '점';
    } else if (card === 'B') {
      foxes.forEach(function (f) {
        var cnt = {};
        neighborsOf(f, map).forEach(function (nb) { if (nb.token && nb.token !== 'fox') cnt[nb.token] = (cnt[nb.token] || 0) + 1; });
        var pairs = 0;
        for (var k in cnt) if (cnt[k] >= 2) pairs++;
        pts += lookup([0, 3, 5, 7], pairs);
      });
      detail = '여우 ' + n + '마리 2마리+ 인접 종류 → ' + pts + '점';
    } else if (card === 'C') {
      foxes.forEach(function (f) {
        var cnt = {};
        neighborsOf(f, map).forEach(function (nb) { if (nb.token && nb.token !== 'fox') cnt[nb.token] = (cnt[nb.token] || 0) + 1; });
        var mx = 0; for (var k in cnt) if (cnt[k] > mx) mx = cnt[k];
        pts += mx;
      });
      detail = '여우 ' + n + '마리 인접 최다 마릿수 합 → ' + pts + '점';
    } else {
      var fset = new Set(foxes.map(function (c) { return keyOf(c.q, c.r); }));
      var edges = [];
      for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) {
        if (!areAdjacent(foxes[i], foxes[j])) continue;
        var around = new Set();
        neighborsOf(foxes[i], map).forEach(function (nb) { var k = keyOf(nb.q, nb.r); if (k !== keyOf(foxes[j].q, foxes[j].r)) around.add(k); });
        neighborsOf(foxes[j], map).forEach(function (nb) { var k = keyOf(nb.q, nb.r); if (k !== keyOf(foxes[i].q, foxes[i].r)) around.add(k); });
        var cnt = {};
        around.forEach(function (k) { var c = map.get(k); if (c && c.token && c.token !== 'fox') cnt[c.token] = (cnt[c.token] || 0) + 1; });
        var pairs = 0; for (var s in cnt) if (cnt[s] >= 2) pairs++;
        var w = lookup([0, 5, 7, 9, 11], Math.min(pairs, 4));
        if (w > 0) edges.push({ a: i, b: j, w: w });
      }
      pts = bestMatching(n, edges);
      detail = '여우 ' + n + '마리 짝 최적 조합 → ' + pts + '점';
    }
    return { pts: pts, detail: detail };
  }

  function scoreAnimal(cells, species, card, mode, map) {
    if (species === 'bear') return scoreBear(cells, card, mode, map);
    if (species === 'elk') return scoreElk(cells, card, mode, map);
    if (species === 'salmon') return scoreSalmon(cells, card, mode, map);
    if (species === 'hawk') return scoreHawk(cells, card, mode, map);
    return scoreFox(cells, card, mode, map);
  }

  /* ---- 광역 지형 (최대 단일 연결 덩어리, 변과 변이 같은 지형일 때만 연결) ---- */
  function corridorLargest(cells) {
    var map = makeMap(cells), out = {};
    HAB_KEYS.forEach(function (h) {
      var seen = new Set(), best = 0;
      cells.forEach(function (c) {
        if (c.habs.indexOf(h) < 0) return;
        var k0 = keyOf(c.q, c.r);
        if (seen.has(k0)) return;
        var st = [c]; seen.add(k0); var cnt = 0;
        while (st.length) {
          var x = st.pop(); cnt++;
          for (var e = 0; e < 6; e++) {
            if (edgeHab(x, e) !== h) continue;
            var n = map.get(keyOf(x.q + DIRS[e][0], x.r + DIRS[e][1]));
            if (!n) continue;
            var nk = keyOf(n.q, n.r);
            if (seen.has(nk)) continue;
            if (n.habs.indexOf(h) < 0) continue;
            if (edgeHab(n, (e + 3) % 6) !== h) continue;
            seen.add(nk); st.push(n);
          }
        }
        if (cnt > best) best = cnt;
      });
      out[h] = best;
    });
    return out;
  }

  function corridorBonuses(largestList, count, enabled) {
    var res = largestList.map(function () { var o = {}; HAB_KEYS.forEach(function (h) { o[h] = 0; }); return o; });
    if (!enabled) return res;
    HAB_KEYS.forEach(function (h) {
      var vals = largestList.map(function (x) { return x[h] || 0; });
      if (count === 1) { if (vals[0] >= 7) res[0][h] = 2; return; }
      if (count === 2) {
        if (vals[0] === 0 && vals[1] === 0) return;
        if (vals[0] > vals[1]) res[0][h] = 2; else if (vals[1] > vals[0]) res[1][h] = 2; else { res[0][h] = 1; res[1][h] = 1; }
        return;
      }
      var mx = Math.max.apply(null, vals);
      if (mx <= 0) return;
      var tops = [];
      for (var i = 0; i < count; i++) if (vals[i] === mx) tops.push(i);
      if (tops.length === 1) {
        res[tops[0]][h] = 3;
        var sec = 0;
        for (var i = 0; i < count; i++) if (i !== tops[0] && vals[i] > sec) sec = vals[i];
        if (sec > 0) {
          var sIdx = [];
          for (var i = 0; i < count; i++) if (i !== tops[0] && vals[i] === sec) sIdx.push(i);
          if (sIdx.length === 1) res[sIdx[0]][h] = 1;
        }
      } else if (tops.length === 2) {
        res[tops[0]][h] = 2; res[tops[1]][h] = 2;
      } else {
        tops.forEach(function (i) { res[i][h] = 1; });
      }
    });
    return res;
  }

  /* ---- 최종 점수 (게임이 끝난 뒤에만 호출) ---- */
  function computeScores(g) {
    var cards = g.cards || { bear: 'A', elk: 'A', salmon: 'A', hawk: 'A', fox: 'A' };
    var mode = g.mode || 'standard';
    var corridorOn = g.corridor !== false;
    var players = g.players, count = players.length;
    var largestList = players.map(function (p) { return corridorLargest(Array.from(p.board.values())); });
    var bonuses = corridorBonuses(largestList, count, corridorOn);
    var results = players.map(function (p, i) {
      var cells = Array.from(p.board.values()), map = makeMap(cells);
      var animals = {}, aniTotal = 0;
      ANI_KEYS.forEach(function (a) {
        var cardLabel = mode === 'standard' ? (cards[a] || 'A') : (mode === 'family' ? '초심자' : '중급자');
        var r = scoreAnimal(cells, a, cards[a] || 'A', mode, map);
        animals[a] = { card: cardLabel, pts: r.pts, detail: r.detail };
        aniTotal += r.pts;
      });
      var corridors = {}, corTotal = 0, bonTotal = 0;
      HAB_KEYS.forEach(function (h) {
        var L = largestList[i][h] || 0;
        var b = corridorOn ? (bonuses[i][h] || 0) : 0;
        corridors[h] = { largest: L, bonus: b };
        corTotal += L; bonTotal += b;
      });
      var pine = p.pine || 0;
      var total = aniTotal + (corridorOn ? corTotal + bonTotal : 0) + pine;
      return {
        index: i, name: p.name, color: p.color,
        animals: animals, animalTotal: aniTotal,
        corridors: corridors, corridorLargestTotal: corTotal,
        bonusTotal: corridorOn ? bonTotal : 0, corridorOn: corridorOn,
        pine: pine, total: total
      };
    });
    results.forEach(function (r) {
      var better = results.filter(function (x) {
        return x.total > r.total || (x.total === r.total && x.pine > r.pine);
      }).length;
      r.rank = better + 1;
    });
    var best = results.reduce(function (a, b) { return (b.total > a.total || (b.total === a.total && b.pine > a.pine)) ? b : a; }, results[0]);
    var winners = results.filter(function (r) { return r.total === best.total && r.pine === best.pine; }).map(function (r) { return r.index; });
    results.forEach(function (r) { r.winner = winners.indexOf(r.index) >= 0; });
    return { players: results, winners: winners, mode: mode, cards: cards, corridor: corridorOn, count: count };
  }

  /* =====================================================================
     게임 진행 엔진
     ===================================================================== */
  function newBag() { var b = {}; ANI_KEYS.forEach(function (k) { b[k] = 20; }); return b; }
  function drawToken(bag) {
    var total = 0;
    ANI_KEYS.forEach(function (k) { total += bag[k] || 0; });
    if (total <= 0) return null;
    var r = Math.floor(Math.random() * total);
    for (var i = 0; i < ANI_KEYS.length; i++) {
      var k = ANI_KEYS[i];
      if (r < (bag[k] || 0)) { bag[k]--; return k; }
      r -= (bag[k] || 0);
    }
    return null;
  }
  function allSame4(tokens) { return !!tokens[0] && tokens.every(function (t) { return t === tokens[0]; }); }
  function threeSameInfo(tokens) {
    var counts = {};
    tokens.forEach(function (t) { if (t) counts[t] = (counts[t] || 0) + 1; });
    for (var k in counts) if (counts[k] === 3) {
      var slots = [];
      tokens.forEach(function (t, i) { if (t === k) slots.push(i); });
      return { species: k, slots: slots };
    }
    return null;
  }

  function createGame(setup) {
    var count = clamp(parseInt(setup.count, 10) || 3, 1, 4);
    var colors = (setup.colors && setup.colors.length === 4) ? setup.colors : PLAYER_COLORS;
    var names = [];
    for (var i = 0; i < count; i++) {
      var nm = (setup.names && setup.names[i]) ? String(setup.names[i]).trim().slice(0, 10) : '';
      names.push(nm || DEFAULT_NAMES[i]);
    }
    var bag = newBag();
    var need = tileCountFor(count);
    var deck = shuffle(ALL_TILES).slice(0, need);
    var display = [];
    for (var i = 0; i < 4; i++) display.push({ tile: deck.pop(), token: drawToken(bag) });
    var starters = shuffle(STARTERS).slice(0, count);
    var players = [];
    for (var i = 0; i < count; i++) {
      var st = starters[i], board = new Map();
      board.set(keyOf(0, 0), { q: 0, r: 0, habs: [st.core.hab], animals: [st.core.ani], keystone: st.core.ani, rot: 0, token: null, starter: true, core: true, tileId: 'core' });
      board.set(keyOf(0, -1), { q: 0, r: -1, habs: st.out[0].habs.slice(), animals: st.out[0].animals.slice(), keystone: null, rot: 0, token: null, starter: true, tileId: 'out0' });
      board.set(keyOf(-1, 0), { q: -1, r: 0, habs: st.out[1].habs.slice(), animals: st.out[1].animals.slice(), keystone: null, rot: 0, token: null, starter: true, tileId: 'out1' });
      players.push({ name: names[i], color: colors[i] || PLAYER_COLORS[i], pine: 0, turns: 0, board: board, starterId: st.id });
    }
    var cards = {};
    ANI_KEYS.forEach(function (a) { cards[a] = (setup.cards && CARD_KEYS.indexOf(setup.cards[a]) >= 0) ? setup.cards[a] : 'A'; });
    var mode = (setup.mode === 'family' || setup.mode === 'intermediate') ? setup.mode : 'standard';
    return {
      count: count, names: names, mode: mode, cards: cards, corridor: setup.corridor !== false,
      players: players, deck: deck, bag: bag, display: display,
      turnIdx: 0, totalTurnsDone: 0, step: 'select', sel: null, rot: 0,
      pendingToken: null, tokenResolved: null, supply3Used: false,
      freeMode: null, replMode: null, notice: null, overLog: [],
      undo: []
    };
  }

  /* ---------- 되돌리기(undo) — 상태 스냅샷 스택 ---------- */
  function cloneBoard(board) {
    var m = new Map();
    board.forEach(function (c, k) {
      var nc = {};
      for (var p in c) nc[p] = Array.isArray(c[p]) ? c[p].slice() : c[p];
      m.set(k, nc);
    });
    return m;
  }
  function clonePlain(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function snapshotGame(g) {
    return {
      count: g.count, names: g.names.slice(), mode: g.mode, cards: clonePlain(g.cards), corridor: g.corridor,
      players: g.players.map(function (p) {
        return { name: p.name, color: p.color, pine: p.pine, turns: p.turns, starterId: p.starterId, board: cloneBoard(p.board) };
      }),
      deck: g.deck.slice(), bag: clonePlain(g.bag),
      display: g.display.map(function (d) { return { tile: d.tile, token: d.token }; }),
      turnIdx: g.turnIdx, totalTurnsDone: g.totalTurnsDone, step: g.step,
      sel: g.sel ? { slot: g.sel.slot, tileSlot: g.sel.tileSlot, tokenSlot: g.sel.tokenSlot, free: g.sel.free } : null,
      rot: g.rot, pendingToken: g.pendingToken, tokenResolved: g.tokenResolved, supply3Used: g.supply3Used,
      freeMode: g.freeMode ? { tileSlot: g.freeMode.tileSlot, tokenSlot: g.freeMode.tokenSlot } : null,
      replMode: g.replMode ? { slots: g.replMode.slots.slice() } : null,
      notice: g.notice ? { kind: g.notice.kind, text: g.notice.text } : null,
      overLog: g.overLog.slice()
    };
  }
  function pushUndo(g) {
    if (!g) return;
    if (!g.undo) g.undo = [];
    g.undo.push(snapshotGame(g));
    if (g.undo.length > 40) g.undo.shift();
  }
  function restoreGame(g, snap) {
    g.count = snap.count; g.names = snap.names; g.mode = snap.mode; g.cards = snap.cards; g.corridor = snap.corridor;
    g.players = snap.players; g.deck = snap.deck; g.bag = snap.bag; g.display = snap.display;
    g.turnIdx = snap.turnIdx; g.totalTurnsDone = snap.totalTurnsDone; g.step = snap.step;
    g.sel = snap.sel; g.rot = snap.rot; g.pendingToken = snap.pendingToken; g.tokenResolved = snap.tokenResolved;
    g.supply3Used = snap.supply3Used; g.freeMode = snap.freeMode; g.replMode = snap.replMode;
    g.notice = snap.notice; g.overLog = snap.overLog;
  }
  function undoGame(g) {
    if (!g || !g.undo || !g.undo.length) return false;
    var snap = g.undo.pop();
    restoreGame(g, snap);
    g.notice = { kind: 'info', text: '↩ 바로 전 상태로 되돌렸어요.' };
    return true;
  }
  function canUndo(g) { return !!(g && g.undo && g.undo.length); }

  function replaceSlots(game, slots) {
    var aside = [];
    slots.forEach(function (i) { aside.push(game.display[i].token); game.display[i].token = null; });
    slots.forEach(function (i) { game.display[i].token = drawToken(game.bag); });
    return aside;
  }
  /* v2.2: 과잉 공급(4개 동일)은 자동 교체하지 않는다 — 플레이어가 「4개 교체」 버튼을 눌러 직접 교체.
     교체하기 전에는 공용 선택지(타일+토큰 쌍) 선택을 잠근다. */
  function fourSameNow(game) {
    return allSame4(game.display.map(function (d) { return d.token; }));
  }
  function useSupply4(game) {
    if (!game || game.step !== 'select' || game.freeMode || game.replMode) return false;
    if (!fourSameNow(game)) return false;
    pushUndo(game);
    var aside = replaceSlots(game, [0, 1, 2, 3]);
    aside.forEach(function (sp) { if (sp) game.bag[sp]++; });
    game.overLog.push('4개 동일 → 전부 교체');
    if (fourSameNow(game)) game.notice = { kind: 'gold', text: '🌰 과잉 공급(4개 동일): 4개를 교체했는데 또 모두 같아요 — 다시 「4개 교체」를 눌러 주세요.' };
    else game.notice = { kind: 'gold', text: '🌰 과잉 공급(4개 동일): 같은 동물 토큰 4개를 모두 교체했어요.' };
    return true;
  }
  function startTurn(game) {
    game.step = 'select'; game.sel = null; game.rot = 0; game.pendingToken = null; game.tokenResolved = null;
    game.supply3Used = false; game.freeMode = null; game.replMode = null; game.notice = null;
    /* v2.6: 차례를 넘긴 직후에도 「↩ 되돌리기」로 직전 플레이어의 차례로 돌아갈 수 있게 undo 스택을 유지한다
       (새 게임은 createGame의 undo: []에서 시작) */
    if (fourSameNow(game)) game.notice = { kind: 'gold', text: '과잉 공급(4개 동일): 같은 동물 토큰 4개 → 「4개 교체」를 누른 뒤 선택지에서 고르세요.' };
  }

  function useSupply3(game) {
    if (game.supply3Used || game.step !== 'select') return false;
    if (fourSameNow(game)) return false;
    var info = threeSameInfo(game.display.map(function (d) { return d.token; }));
    if (!info) return false;
    pushUndo(game);
    game.supply3Used = true;
    var aside = replaceSlots(game, info.slots);
    aside.forEach(function (sp) { if (sp) game.bag[sp]++; });
    game.overLog.push('3개 동일 → 무료 1회 교체');
    if (fourSameNow(game)) game.notice = { kind: 'gold', text: '🌰 과잉 공급(3개 동일): 3개를 교체했는데 남은 토큰이 4개 모두 같아요 — 「4개 교체」를 눌러 주세요.' };
    else game.notice = { kind: 'gold', text: '🌰 과잉 공급(3개 동일): 같은 토큰 3개를 무료로 교체했어요.' };
    return true;
  }

  function toggleReplSlot(game, slot) {
    if (game.step !== 'select' || game.freeMode) return false;
    if (!game.replMode) game.replMode = { slots: [] };
    var i = game.replMode.slots.indexOf(slot);
    if (i >= 0) game.replMode.slots.splice(i, 1); else game.replMode.slots.push(slot);
    game.notice = null;
    return true;
  }
  function cancelRepl(game) { game.replMode = null; return true; }
  function executeRepl(game) {
    if (game.step !== 'select' || !game.replMode || !game.replMode.slots.length) return false;
    var p = game.players[game.turnIdx];
    if (p.pine < 1) return false;
    var n = game.replMode.slots.length;
    pushUndo(game);
    p.pine -= 1;
    var aside = replaceSlots(game, game.replMode.slots.slice());
    aside.forEach(function (sp) { if (sp) game.bag[sp]++; });
    game.replMode = null;
    if (fourSameNow(game)) game.notice = { kind: 'gold', text: '🌰 솔방울 1개로 동물 토큰 ' + n + '개를 교체했어요. 그런데 4개가 모두 같아졌어요 — 「4개 교체」를 눌러 주세요.' };
    else game.notice = { kind: 'gold', text: '🌰 솔방울 1개로 동물 토큰 ' + n + '개를 교체했어요.' };
    return true;
  }

  function startFreeMode(game) {
    if (game.step !== 'select') return false;
    if (fourSameNow(game)) return false;
    if (game.players[game.turnIdx].pine < 1) return false;
    game.replMode = null;
    game.freeMode = { tileSlot: null, tokenSlot: null };
    game.notice = { kind: 'info', text: '자유 조합: 타일 1장과 토큰 1개를 각각 골라 주세요. (솔방울 1개)' };
    return true;
  }
  function cancelFreeMode(game) { game.freeMode = null; return true; }
  function pickFreeTile(game, slot) {
    if (!game.freeMode) return false;
    game.freeMode.tileSlot = (game.freeMode.tileSlot === slot) ? null : slot;
    return true;
  }
  function pickFreeToken(game, slot) {
    if (!game.freeMode) return false;
    game.freeMode.tokenSlot = (game.freeMode.tokenSlot === slot) ? null : slot;
    return true;
  }
  function confirmFreeMode(game) {
    if (!game.freeMode || game.freeMode.tileSlot == null || game.freeMode.tokenSlot == null) return false;
    var p = game.players[game.turnIdx];
    if (p.pine < 1) return false;
    pushUndo(game);
    p.pine -= 1;
    game.sel = { slot: null, tileSlot: game.freeMode.tileSlot, tokenSlot: game.freeMode.tokenSlot, free: true };
    game.pendingToken = game.display[game.freeMode.tokenSlot].token;
    game.step = 'tile'; game.rot = 0; game.freeMode = null;
    game.notice = { kind: 'gold', text: '🌰 솔방울 1개로 자유 조합을 가져왔어요. 타일을 60°씩 돌려 점선 칸에 놓으세요.' };
    return true;
  }

  function choosePair(game, slot) {
    if (game.step !== 'select' || game.freeMode || game.replMode) return false;
    if (fourSameNow(game)) return false;   // v2.2: 4개 과잉 공급은 「4개 교체」를 누르기 전까지 선택 잠금
    if (!game.display[slot] || !game.display[slot].tile || !game.display[slot].token) return false;
    pushUndo(game);
    game.sel = { slot: slot, tileSlot: slot, tokenSlot: slot, free: false };
    game.pendingToken = game.display[slot].token;
    game.step = 'tile'; game.rot = 0;
    game.notice = { kind: 'info', text: '타일을 60°씩 돌려 점선 칸에 놓으세요.' };
    return true;
  }
  /* 배치 전 취소 — 선택지로 되돌아가기 */
  function cancelPick(game) {
    if (!game || game.step !== 'tile') return false;
    if (undoGame(game)) return true;
    game.step = 'select'; game.sel = null; game.pendingToken = null; game.rot = 0;
    game.notice = null;
    return true;
  }

  function candidateCells(board) {
    var out = [], seen = new Set();
    board.forEach(function (c) {
      for (var e = 0; e < 6; e++) {
        var q = c.q + DIRS[e][0], r = c.r + DIRS[e][1], k = keyOf(q, r);
        if (board.has(k) || seen.has(k)) continue;
        seen.add(k); out.push({ q: q, r: r });
      }
    });
    out.sort(function (a, b) { return a.r - b.r || a.q - b.q; });
    return out;
  }
  function tokenSpots(board, species) {
    var out = [];
    board.forEach(function (c) {
      if (!c.token && c.animals.indexOf(species) >= 0) out.push(c);
    });
    out.sort(function (a, b) { return a.r - b.r || a.q - b.q; });
    return out;
  }

  function placeTile(game, q, r) {
    if (game.step !== 'tile' || !game.sel) return false;
    var p = game.players[game.turnIdx], k = keyOf(q, r);
    if (p.board.has(k)) return false;
    var adj = false;
    for (var e = 0; e < 6; e++) if (p.board.has(keyOf(q + DIRS[e][0], r + DIRS[e][1]))) { adj = true; break; }
    if (!adj) {
      game.notice = { kind: 'warn', text: '기존 타일과 변을 한 개 이상 맞닿는 빈 칸에만 놓을 수 있어요.' };
      return false;
    }
    var tile = game.display[game.sel.tileSlot].tile;
    pushUndo(game);
    p.board.set(k, {
      q: q, r: r, habs: tile.habs.slice(), animals: tile.animals.slice(), keystone: tile.keystone,
      rot: game.rot, token: null, starter: false, tileId: tile.id
    });
    game.step = 'token'; game.rot = 0;
    var spots = tokenSpots(p.board, game.pendingToken);
    if (spots.length === 0) {
      game.bag[game.pendingToken] = (game.bag[game.pendingToken] || 0) + 1;
      game.tokenResolved = 'returned'; game.step = 'done';
      game.notice = { kind: 'ok', text: '놓을 수 있는 타일이 없어 ' + ANI[game.pendingToken].name + ' 토큰을 주머니로 돌려놓았어요. 「차례 넘기기 ➜」를 누르세요.' };
    } else {
      game.notice = { kind: 'info', text: '타일을 놓았어요. ' + ANI[game.pendingToken].name + ' 토큰을 놓을 타일을 고르세요. (' + spots.length + '곳)' };
    }
    return true;
  }

  function placeToken(game, q, r) {
    if (game.step !== 'token') return false;
    var p = game.players[game.turnIdx], c = p.board.get(keyOf(q, r));
    if (!c || c.token || c.animals.indexOf(game.pendingToken) < 0) return false;
    pushUndo(game);
    c.token = game.pendingToken;
    game.tokenResolved = 'placed';
    var gain = 0;
    if (c.keystone && c.keystone === game.pendingToken) { p.pine += 1; gain = 1; }
    game.step = 'done';
    game.notice = gain
      ? { kind: 'gold', text: '🌰 핵심 타일에 ' + ANI[game.pendingToken].name + ' 토큰을 놓아 솔방울 +1! 「차례 넘기기 ➜」를 누르세요.' }
      : { kind: 'ok', text: '동물 토큰을 놓았어요. 「차례 넘기기 ➜」를 눌러 주세요.' };
    return true;
  }
  function returnToken(game) {
    if (game.step !== 'token') return false;
    pushUndo(game);
    game.bag[game.pendingToken] = (game.bag[game.pendingToken] || 0) + 1;
    game.tokenResolved = 'returned';
    game.step = 'done';
    game.notice = { kind: 'ok', text: ANI[game.pendingToken].name + ' 토큰을 주머니로 돌려놓았어요. 「차례 넘기기 ➜」를 누르세요.' };
    return true;
  }

  function finishTurn(game) {
    if (game.step !== 'done' || !game.sel) return { ended: false };
    /* v2.6: 차례 넘기기도 되돌릴 수 있는 한 단계 — 「↩ 되돌리기」로 직전 플레이어의 차례 끝 상태로 복귀 */
    pushUndo(game);
    var p = game.players[game.turnIdx];
    p.turns += 1; game.totalTurnsDone += 1;
    var tileSlot = game.sel.tileSlot, tokenSlot = game.sel.tokenSlot;
    var ended = false;
    if (game.count === 1) {
      var remTiles = [], remTokens = [];
      for (var i = 0; i < 4; i++) {
        if (i !== tileSlot) remTiles.push(game.display[i].tile);
        if (i !== tokenSlot) remTokens.push(game.display[i].token);
      }
      var pairs = [];
      for (var i = 0; i < remTiles.length; i++) pairs.push({ tile: remTiles[i], token: remTokens[i] });
      pairs.pop(); // 덱에서 가장 먼(오른쪽 끝) 한 쌍 제거
      if (game.deck.length < 2) {
        ended = true;
      } else {
        var newPairs = [];
        for (var i = 0; i < 2; i++) newPairs.push({ tile: game.deck.pop(), token: drawToken(game.bag) });
        game.display = [newPairs[0], newPairs[1], pairs[0], pairs[1]];
      }
    } else {
      if (game.deck.length === 0) {
        ended = true;
      } else {
        game.display[tileSlot].tile = game.deck.pop();
        game.display[tokenSlot].token = drawToken(game.bag);
      }
    }
    game.sel = null; game.pendingToken = null; game.replMode = null; game.freeMode = null;
    if (ended || game.totalTurnsDone >= game.count * TURN_LIMIT || game.players.every(function (pp) { return pp.turns >= TURN_LIMIT; })) {
      return { ended: true };
    }
    game.turnIdx = (game.turnIdx + 1) % game.count;
    return { ended: false, nextIdx: game.turnIdx };
  }

  /* =====================================================================
     SVG 자산 (자체 디자인 · cs- 접두사로 문서 내 충돌 방지)
     ===================================================================== */
  var SPRITE = '' +
    '<symbol id="cs-hab-mountain" viewBox="0 0 48 48"><path d="M3.5 39.5 17.8 11l9 15.8 6.4-9.4 11.3 22.1z" fill="currentColor"/><path d="M17.8 11l4.9 8.6-4.9-2.5-3.9 2.7zM33.2 17.4l3.9 7.6-3.9-2.2-3.2 2.3z" fill="#FFFFFF" opacity=".55"/></symbol>' +
    '<symbol id="cs-hab-forest" viewBox="0 0 48 48"><path d="M14 5l8.4 13.2h-4.5l6.6 10.3H3.5l6.6-10.3H5.6z" fill="currentColor"/><path d="M36 16l6.6 10.4h-3.5l5 7.9H27.9l5-7.9h-3.5z" fill="currentColor"/><path d="M24 29.5l5.4 8.4h-3l4 6.6H17.6l4-6.6h-3z" fill="currentColor"/><rect x="12.2" y="28.5" width="3.6" height="6" rx="1.2" fill="currentColor"/></symbol>' +
    '<symbol id="cs-hab-meadow" viewBox="0 0 48 48"><g transform="translate(0 -14.5)"><path d="M4.2 43.4h39.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M6.6 41.8 L6.9 36.2 L9.4 39.2 L10.6 32.2 L13.2 38.8 L15 35.4 L16.6 41.8 Z" fill="currentColor"/><path d="M19.4 41.8 L19.6 36.8 L22 39.4 L23.6 33.4 L25.8 39.2 L27.6 36 L29 41.8 Z" fill="currentColor"/><path d="M31.4 41.8 L31.8 35.8 L34.4 39 L35.8 32.4 L38.2 38.8 L40 35.4 L41.6 41.8 Z" fill="currentColor"/></g></symbol>' +
    '<symbol id="cs-hab-wetland" viewBox="0 0 48 48"><g transform="translate(0 -1.5)"><path d="M4 41.4c3.4-2.6 6.8-2.6 10.2 0s6.6 2.6 10 0 6.6-2.6 10 0 6.6 2.6 9.8 0" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M7 46.6c3.4-2.4 6.8-2.4 10.2 0s6.6 2.4 10 0 6.6-2.4 10 0 5.6 2 8.2.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="12.4" y="5" width="7.4" height="15.4" rx="3.7" fill="currentColor"/><path d="M16.1 20.4V38.8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><rect x="27.4" y="10.4" width="6.6" height="13.2" rx="3.3" fill="currentColor"/><path d="M30.7 23.6V38.8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M16.1 38.8c-2-5.6-4.8-9.2-8.8-11.2M30.7 38.8c1.8-4.6 4.4-7.6 8-9.4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></g></symbol>' +
    '<symbol id="cs-hab-river" viewBox="0 0 48 48"><path d="M5 16.5c5.2-6.4 9.4-6.4 14.4 0s9.2 6.4 14.4 0 8.2-5.4 10-2.2M5 27c5.2-6.4 9.4-6.4 14.4 0s9.2 6.4 14.4 0 8.2-5.4 10-2.2M5 37.5c5.2-6.4 9.4-6.4 14.4 0s9.2 6.4 14.4 0 8.2-5.4 10-2.2" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></symbol>' +
    '<symbol id="cs-ani-bear" viewBox="0 0 48 48"><circle cx="11.6" cy="14.8" r="6.3" fill="currentColor"/><circle cx="36.4" cy="14.8" r="6.3" fill="currentColor"/><circle cx="11.6" cy="14.8" r="2.6" fill="#FFF1DE"/><circle cx="36.4" cy="14.8" r="2.6" fill="#FFF1DE"/><path d="M24 10.4c-8.4 0-14.6 6-14.6 14.3 0 8.5 6.2 14.4 14.6 14.4s14.6-5.9 14.6-14.4c0-8.3-6.2-14.3-14.6-14.3z" fill="currentColor"/><ellipse cx="24" cy="31" rx="7.3" ry="5.7" fill="#FFF1DE"/><ellipse cx="24" cy="28.4" rx="2.6" ry="1.9" fill="#2C231B"/><circle cx="18.2" cy="23.2" r="1.7" fill="#2C231B"/><circle cx="29.8" cy="23.2" r="1.7" fill="#2C231B"/></symbol>' +
    '<symbol id="cs-ani-elk" viewBox="0 0 48 48"><path d="M20.2 20c-1.6-5.2-5.4-8.4-10.6-10.8M17.4 14.2l-5.8-.2M19.4 17.4l-5.2-2.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M27.8 20c1.6-5.2 5.4-8.4 10.6-10.8M30.6 14.2l5.8-.2M28.6 17.4l5.2-2.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M13.6 24.4c-3.5-1.4-5.9-3.5-7-6.2 3.1.2 5.6 1.5 7.6 3.8zM34.4 24.4c3.5-1.4 5.9-3.5 7-6.2-3.1.2-5.6 1.5-7.6 3.8z" fill="currentColor"/><path d="M24 17.4c-5.6 0-9.4 4.7-9.4 11.1 0 8.2 4.2 14 9.4 14s9.4-5.8 9.4-14c0-6.4-3.8-11.1-9.4-11.1z" fill="currentColor"/><ellipse cx="24" cy="35.8" rx="4.6" ry="4.1" fill="#FFF1DE"/><ellipse cx="24" cy="34.4" rx="2.1" ry="1.6" fill="#2C231B"/><circle cx="19.6" cy="28.8" r="1.6" fill="#FFF1DE"/><circle cx="28.4" cy="28.8" r="1.6" fill="#FFF1DE"/></symbol>' +
    '<symbol id="cs-ani-salmon" viewBox="0 0 48 48"><path d="M5 24c5.5-9 17.6-11.6 27-4.7l7.9-5.9-1.7 10.6 1.7 10.6-7.9-5.9C22.6 35.6 10.5 33 5 24z" fill="currentColor"/><circle cx="14.4" cy="21.6" r="2.1" fill="#FFF1DE"/><circle cx="14.4" cy="21.6" r="1" fill="#2C231B"/><path d="M20.4 17.6c1.4 4.2 1.4 8.8 0 13" fill="none" stroke="#FFF1DE" stroke-width="1.8" stroke-linecap="round" opacity=".85"/><circle cx="26" cy="27.6" r="1.3" fill="#FFF1DE" opacity=".85"/><circle cx="29.6" cy="24.2" r="1.3" fill="#FFF1DE" opacity=".85"/></symbol>' +
    '<symbol id="cs-ani-hawk" viewBox="0 0 48 48"><path d="M24 8.6c2.1 0 3.7 1.9 3.9 4.8L41 18.2l4.2 8.4-15.6-3.7-2.6 8.8 4.6 9.8-7.6-3.5L16.4 41.5l4.6-9.8-2.6-8.8L2.8 26.6 7 18.2l13.1-4.8c.2-2.9 1.8-4.8 3.9-4.8z" fill="currentColor"/><circle cx="24" cy="15" r="1.6" fill="#FFF1DE"/><path d="M24 16.6l2.5 3.4h-5z" fill="#2C231B" opacity=".72"/></symbol>' +
    '<symbol id="cs-ani-fox" viewBox="0 0 48 48"><path d="M24 9.4l11.6-4.9-2.2 13.4c4.2 4 5 11.6-.2 16.4L24 42.4 14.8 34c-5.2-4.8-4.4-12.4-.2-16.4L12.4 4.5z" fill="currentColor"/><path d="M14.8 7.8l4.8 5.6-5.2-.8zM33.2 7.8l-4.8 5.6 5.2-.8z" fill="#FFF1DE" opacity=".9"/><path d="M24 42.4c-4.4-4.2-9.2-8.4-9.2-13.4 0-3 2.6-5 5.6-5 1.7 0 2.9.8 3.6 2 .7-1.2 1.9-2 3.6-2 3 0 5.6 2 5.6 5 0 5-4.8 9.2-9.2 13.4z" fill="#FFF1DE"/><circle cx="18.4" cy="25.6" r="1.7" fill="#2C231B"/><circle cx="29.6" cy="25.6" r="1.7" fill="#2C231B"/><path d="M24 29.2l2.4 2.7h-4.8z" fill="#2C231B"/></symbol>' +
    '<symbol id="cs-ico-eye" viewBox="0 0 24 24"><path d="M2.5 12S6 5.6 12 5.6 21.5 12 21.5 12 18 18.4 12 18.4 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-cards" viewBox="0 0 24 24"><rect x="7.5" y="3.6" width="12" height="16.8" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 7.4v11a2 2 0 0 0 2 2h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="13.5" cy="11.4" r="2.6" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-crown" viewBox="0 0 24 24"><path d="M3 18.6l-1.2-11 5.4 4.2L12 4.4l4.8 7.4 5.4-4.2-1.2 11z" fill="currentColor"/><circle cx="12" cy="3.6" r="1.4" fill="currentColor"/><circle cx="1.9" cy="6.8" r="1.3" fill="currentColor"/><circle cx="22.1" cy="6.8" r="1.3" fill="currentColor"/><rect x="3" y="19.8" width="18" height="2.2" rx="1.1" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-rotate" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M20 3.8v4.8h-4.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-arrow" viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-back" viewBox="0 0 24 24"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-check" viewBox="0 0 24 24"><path d="M5 12.6l4.6 4.6L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></symbol>' +
    '<symbol id="cs-ico-pinecone" viewBox="0 0 24 24"><path d="M12 1.8v2.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9.6 3.4c.6.6 1.4 1 2.4 1s1.8-.4 2.4-1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 5.2c-3 0-5.4 2.4-5.4 5.8 0 4.6 2.4 9.6 5.4 10.6 3-1 5.4-6 5.4-10.6 0-3.4-2.4-5.8-5.4-5.8z" fill="currentColor"/><path d="M8.6 9.4c2.2 1.2 4.6 1.2 6.8 0M7.6 12.8c2.8 1.4 6 1.4 8.8 0M7.9 16.2c2.6 1.3 5.7 1.3 8.2 0M9.7 19.2c1.5.7 3.1.7 4.6 0" fill="none" stroke="#FFF6E2" stroke-width="1.25" stroke-linecap="round"/></symbol>' +
    '<symbol id="cs-ico-tiles" viewBox="0 0 24 24"><path d="M8 3.4l4.6 2.6v5.2L8 13.8l-4.6-2.6V6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 10.2l4.6 2.6v5.2L16 20.6l-4.6-2.6V12.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-person" viewBox="0 0 24 24"><circle cx="12" cy="8.2" r="3.7" fill="currentColor"/><path d="M4.8 20.4c0-4.3 3.2-6.9 7.2-6.9s7.2 2.6 7.2 6.9z" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-shuffle" viewBox="0 0 24 24"><path d="M3 7h4.4c4.6 0 5.6 10 10.2 10H21M3 17h4.4c1.4 0 2.4-.9 3.3-2.2M21 7h-3.4c-1.4 0-2.4.9-3.3 2.2M18.2 4.2L21 7l-2.8 2.8M18.2 14.2L21 17l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-leaf" viewBox="0 0 24 24"><path d="M19.6 3.6C11 3.8 5.4 7.8 5.4 14.2c0 2 .6 3.7 1.7 5.1C8.7 13 12 9.5 17 7.4c-4 3-7 6.6-8.5 11.9 1.3 1 3 1.5 4.9 1.5 6.4 0 9.4-6 6.2-17.2z" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-star" viewBox="0 0 24 24"><path d="M12 2.2l3 6.4 6.8.8-5 4.8 1.3 6.8L12 17.6 5.9 21l1.3-6.8-5-4.8 6.8-.8z" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-trophy" viewBox="0 0 24 24"><path d="M7 3.6h10v5.2a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5.2H4.2c0 3 1.4 4.8 3.6 5.2M17 5.2h2.8c0 3-1.4 4.8-3.6 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 13.8v3.4M8.2 20.6c0-2 1.6-3.4 3.8-3.4s3.8 1.4 3.8 3.4z" fill="currentColor"/></symbol>' +
    '<symbol id="cs-ico-book" viewBox="0 0 24 24"><path d="M4 5.2c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v13.4c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.4v13.4" stroke="currentColor" stroke-width="1.8"/></symbol>' +
    '<symbol id="cs-ico-home" viewBox="0 0 24 24"><path d="M3.6 11.4L12 4l8.4 7.4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.8 10.4v9.2h12.4v-9.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M10 19.6v-5.4h4v5.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></symbol>' +
    '<symbol id="cs-ico-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></symbol>' +
    '<symbol id="cs-logo" viewBox="0 0 48 48"><path d="M24 3.6l17.6 10.2v20.4L24 44.4 6.4 34.2V13.8z" fill="#3E8663"/><path d="M24 8.8l13.2 7.6v15.2L24 39.2l-13.2-7.6V16.4z" fill="#DCEEE1"/><path d="M32.4 14.6c-7.4.2-12.2 3.6-12.2 9 0 1.7.5 3.1 1.4 4.3 1.4-5.3 4.2-8.3 8.5-10.1-3.4 2.5-6 5.6-7.2 10 1.1.8 2.5 1.2 4.1 1.2 5.4 0 7.9-5 5.4-14.4z" fill="#3E8663"/></symbol>';

  function defsSVG() {
    return '<svg class="cs-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>' + SPRITE + '</defs></svg>';
  }
  function ic(name, cls) {
    return '<svg class="cs-ic ' + (cls || '') + '" aria-hidden="true"><use href="#cs-' + name + '"></use></svg>';
  }

  /* 육각형 좌표 도우미 (pointy-top, size=s 반지름) */
  var SQ3 = Math.sqrt(3);
  function hexCenter(q, r, s) { return { x: s * SQ3 * (q + r / 2), y: s * 1.5 * r }; }
  var VERT_DEG = [-90, -30, 30, 90, 150, 210];
  function hexVertices(cx, cy, s) {
    return VERT_DEG.map(function (d) { var a = d * Math.PI / 180; return { x: cx + s * Math.cos(a), y: cy + s * Math.sin(a) }; });
  }
  function ptsStr(pts) { return pts.map(function (p) { return p.x.toFixed(2) + ',' + p.y.toFixed(2); }).join(' '); }
  function polyStr(pts) { return pts.map(function (p) { return p.x.toFixed(2) + ',' + p.y.toFixed(2); }).join(' '); }

  /* 타일 1칸 그래픽 (cell: {q,r,habs,animals,keystone,rot,token}) */
  function tileGraphics(cell, cx, cy, s, opts) {
    opts = opts || {};
    var muted = !!opts.muted;
    var out = '';
    var V = hexVertices(cx, cy, s);
    var rot = cell.rot || 0;
    var fullPts = ptsStr(V);
    var h0 = HAB[cell.habs[0]];
    var h1 = cell.habs.length > 1 ? HAB[cell.habs[1]] : null;
    var b0 = (muted && HAB_MUTED[cell.habs[0]]) ? HAB_MUTED[cell.habs[0]].base : h0.base;
    var d0 = (muted && HAB_MUTED[cell.habs[0]]) ? HAB_MUTED[cell.habs[0]].dark : h0.dark;
    var b1 = h1 ? ((muted && HAB_MUTED[cell.habs[1]]) ? HAB_MUTED[cell.habs[1]].base : h1.base) : null;
    var d1 = h1 ? ((muted && HAB_MUTED[cell.habs[1]]) ? HAB_MUTED[cell.habs[1]].dark : h1.dark) : null;

    if (!opts.noShadow) {
      out += '<polygon points="' + fullPts + '" fill="#1E2E25" opacity=".14" transform="translate(0 ' + (s * 0.045).toFixed(2) + ')"/>';
    }
    var inner = '';
    if (!h1) {
      inner += '<polygon points="' + fullPts + '" fill="' + b0 + '"/>';
      // 지형 무늬
      var gsz = s * 0.96;
      inner += '<use href="#cs-' + h0.glyph + '" x="' + (cx - gsz / 2).toFixed(2) + '" y="' + (cy - gsz / 2 - s * 0.02).toFixed(2) + '" width="' + gsz.toFixed(2) + '" height="' + gsz.toFixed(2) + '" color="' + d0 + '" opacity=".30"/>';
    } else {
      // 두 지형: 캐논(왼쪽위→오른쪽아래 대각) 반반
      var polyA = [V[5], V[0], V[1], V[2]];
      var polyB = [V[2], V[3], V[4], V[5]];
      inner += '<polygon points="' + ptsStr(polyA) + '" fill="' + b0 + '"/>';
      inner += '<polygon points="' + ptsStr(polyB) + '" fill="' + b1 + '"/>';
      var cA = { x: (polyA[0].x + polyA[1].x + polyA[2].x + polyA[3].x) / 4, y: (polyA[0].y + polyA[1].y + polyA[2].y + polyA[3].y) / 4 };
      var cB = { x: (polyB[0].x + polyB[1].x + polyB[2].x + polyB[3].x) / 4, y: (polyB[0].y + polyB[1].y + polyB[2].y + polyB[3].y) / 4 };
      var gs = s * 0.62;
      inner += '<use href="#cs-' + h0.glyph + '" x="' + (cA.x - gs * 0.72).toFixed(2) + '" y="' + (cA.y - gs / 2).toFixed(2) + '" width="' + gs.toFixed(2) + '" height="' + gs.toFixed(2) + '" color="' + d0 + '" opacity=".36"/>';
      inner += '<use href="#cs-' + h1.glyph + '" x="' + (cB.x - gs * 0.28).toFixed(2) + '" y="' + (cB.y - gs / 2).toFixed(2) + '" width="' + gs.toFixed(2) + '" height="' + gs.toFixed(2) + '" color="' + d1 + '" opacity=".36"/>';
      inner += '<line x1="' + V[2].x.toFixed(2) + '" y1="' + V[2].y.toFixed(2) + '" x2="' + V[5].x.toFixed(2) + '" y2="' + V[5].y.toFixed(2) + '" stroke="#FFFBF0" stroke-width="' + (s * 0.045).toFixed(2) + '" stroke-linecap="round"/>';
    }
    out += '<g' + (rot ? ' transform="rotate(' + (rot * 60) + ' ' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ')"' : '') + '>' + inner + '</g>';
    // 테두리
    out += '<polygon points="' + fullPts + '" fill="none" stroke="#FFFBF0" stroke-width="' + (s * 0.055).toFixed(2) + '" stroke-linejoin="round"/>';
    out += '<polygon points="' + fullPts + '" fill="none" stroke="rgba(60,50,25,.16)" stroke-width="1"/>';

    // 타일 위 동물 아이콘 (1~3종)
    var an = cell.animals || [];
    var hasToken = !!cell.token;
    var pos;
    if (an.length <= 1) pos = [[0, 0.01]];
    else if (an.length === 2) pos = [[-0.27, -0.02], [0.27, -0.02]];
    else pos = [[0, -0.34], [-0.30, 0.21], [0.30, 0.21]];
    var br = s * (an.length === 1 ? 0.21 : 0.185);
    an.forEach(function (asp, i) {
      var p = pos[i] || pos[pos.length - 1];
      var bx = cx + p[0] * s, by = cy + p[1] * s;
      out += '<circle cx="' + bx.toFixed(2) + '" cy="' + by.toFixed(2) + '" r="' + br.toFixed(2) + '" fill="#FFFBF0" stroke="' + ANI[asp].color + '" stroke-width="' + (s * 0.028).toFixed(2) + '"/>';
      var ig = br * 1.36;
      out += '<use href="#cs-' + ANI[asp].glyph + '" x="' + (bx - ig / 2).toFixed(2) + '" y="' + (by - ig / 2).toFixed(2) + '" width="' + ig.toFixed(2) + '" height="' + ig.toFixed(2) + '" color="' + ANI[asp].color + '"/>';
    });

    // 핵심(단일 지형) 타일 솔방울 배지 — 타일 경계를 넘지 않게 타일 안쪽 상단(중앙 위)에 배치
    if (cell.keystone) {
      var kx = cx, ky = cy - s * 0.60, kr = s * 0.185;
      out += '<circle cx="' + kx.toFixed(2) + '" cy="' + ky.toFixed(2) + '" r="' + kr.toFixed(2) + '" fill="#F7C948" stroke="#9A6F16" stroke-width="' + (s * 0.028).toFixed(2) + '"/>';
      var kg = kr * 1.45;
      out += '<use href="#cs-ico-pinecone" x="' + (kx - kg / 2).toFixed(2) + '" y="' + (ky - kg / 2).toFixed(2) + '" width="' + kg.toFixed(2) + '" height="' + kg.toFixed(2) + '" color="#6B4A10"/>';
    }

    // 놓인 동물 토큰 (큰 원형 나무 조각)
    if (cell.token) {
      var tok = ANI[cell.token];
      var tr = s * 0.335;
      out += '<circle cx="' + cx.toFixed(2) + '" cy="' + (cy + s * 0.035).toFixed(2) + '" r="' + tr.toFixed(2) + '" fill="#1E2E25" opacity=".22"/>';
      out += '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="' + tr.toFixed(2) + '" fill="' + tok.color + '" stroke="#FFFBF0" stroke-width="' + (s * 0.06).toFixed(2) + '"/>';
      out += '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="' + (tr * 0.78).toFixed(2) + '" fill="none" stroke="rgba(255,255,255,.42)" stroke-width="' + (s * 0.026).toFixed(2) + '"/>';
      var tg = tr * 1.3;
      out += '<use href="#cs-' + tok.glyph + '" x="' + (cx - tg / 2).toFixed(2) + '" y="' + (cy - tg / 2).toFixed(2) + '" width="' + tg.toFixed(2) + '" height="' + tg.toFixed(2) + '" color="#FFFBF0"/>';
    }
    return out;
  }

  /* 타일 썸네일 (선택지 카드용) */
  function tileThumb(tile, rot, muted) {
    var s = 46, pad = 14;
    var vw = Math.ceil(s * SQ3 + pad * 2 + s * 0.35), vh = Math.ceil(s * 2 + pad * 2 + s * 0.2);
    var cx = pad + s * SQ3 / 2, cy = pad + s * 1.06;
    var cell = { q: 0, r: 0, habs: tile.habs, animals: tile.animals, keystone: tile.keystone, rot: rot || 0, token: null };
    return '<svg class="cs-thumb" viewBox="0 0 ' + vw + ' ' + vh + '" aria-hidden="true">' + tileGraphics(cell, cx, cy, s, { muted: muted }) + '</svg>';
  }
  /* 선택한 타일(회전 중) 큰 미리보기 */
  function tilePreview(tile, rot, muted) {
    var s = 52, pad = 16;
    var vw = Math.ceil(s * SQ3 + pad * 2 + s * 0.4), vh = Math.ceil(s * 2 + pad * 2 + s * 0.25);
    var cx = pad + s * SQ3 / 2, cy = pad + s * 1.08;
    var cell = { q: 0, r: 0, habs: tile.habs, animals: tile.animals, keystone: tile.keystone, rot: rot || 0, token: null };
    return '<svg class="cs-preview" viewBox="0 0 ' + vw + ' ' + vh + '" aria-hidden="true">' + tileGraphics(cell, cx, cy, s, { noShadow: true, muted: muted }) + '</svg>';
  }
  /* 선택지에서 고른 타일을 크게 확대한 미리보기(회전 상태 실시간 반영) */
  function tilePreviewLarge(tile, rot, muted) {
    var s = 90, pad = 20;
    var vw = Math.ceil(s * SQ3 + pad * 2), vh = Math.ceil(s * 2 + pad * 2 + s * 0.12);
    var cx = pad + s * SQ3 / 2, cy = pad + s * 1.06;
    var cell = { q: 0, r: 0, habs: tile.habs, animals: tile.animals, keystone: tile.keystone, rot: rot || 0, token: null };
    return '<svg class="cs-bigprev-svg" viewBox="0 0 ' + vw + ' ' + vh + '" aria-hidden="true">' + tileGraphics(cell, cx, cy, s, { muted: muted }) + '</svg>';
  }

  /* 동물 토큰 원형 배지 (HTML) */
  function tokenDisc(species, cls) {
    var a = ANI[species];
    return '<span class="cs-tok ' + (cls || '') + '" style="--tc:' + a.color + ';--tcs:' + a.soft + ';--tcr:' + a.ring + '">' + ic(a.glyph) + '</span>';
  }
  /* 서식지 알약 */
  function habPill(h, cls) {
    var b = HAB[h];
    return '<span class="cs-habpill ' + (cls || '') + '" style="--hc:' + b.base + ';--hcd:' + b.dark + ';--hcl:' + b.light + '"><i>' + ic(b.glyph) + '</i>' + b.name + '</span>';
  }

  /* =====================================================================
     v2.7 — SVG 동물 점수 카드 20장 (A·B·C·D × 곰·엘크·연어·매·여우)
     · 시안(cascadia-v27-preview)의 A세트 스타일(300×197 · 육각 타일 + 초록 메달 배지) 그대로
     · 숫자·문구·메모는 전부 CARD_RULES 에서 읽어 점수 계산과 100% 같은 기준을 쓴다.
     · 피드백 ① 엘크 A '2점(1마리)' 위 가로줄 삭제 · ② 연어 A 구불구불(꺾인) 떼 그림
     ===================================================================== */
  function scF(n) { return (+n).toFixed(2); }
  function scPts(a, l, i) { return String(CARD_RULES[a][l].items[i][1]).replace(/[^0-9+]/g, ''); }
  function scKey(a, l, i) { return String(CARD_RULES[a][l].items[i][0]); }
  var SC_HEX_DIRS = [-90, -30, 30, 90, 150, 210];
  function scHexPts(cx, cy, s) {
    return SC_HEX_DIRS.map(function (d) { var a = d * Math.PI / 180; return scF(cx + s * Math.cos(a)) + ',' + scF(cy + s * Math.sin(a)); }).join(' ');
  }
  function scBadge(cx, cy, r, txt, tone) {
    var fs = String(txt).length >= 2 ? r * 0.86 : r * 1.06;
    var c1 = tone === 'zero' ? '#A99D88' : '#2E7051';
    var c2 = tone === 'zero' ? '#B9AD97' : '#3A8362';
    return '<g><circle cx="' + scF(cx) + '" cy="' + scF(cy) + '" r="' + scF(r) + '" fill="' + c1 + '"/>' +
      '<circle cx="' + scF(cx) + '" cy="' + scF(cy) + '" r="' + scF(r - 1.5) + '" fill="' + c2 + '" stroke="#F7F1DF" stroke-width="1.1" stroke-dasharray="1.5 1.7" opacity=".92"/>' +
      '<text x="' + scF(cx) + '" y="' + scF(cy + fs * 0.36) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '" font-weight="800" fill="#FFFDF4">' + esc(txt) + '</text></g>';
  }
  function scHex(cx, cy, s, fill, glyph, glyphColor, gs) {
    var out = '<polygon points="' + scHexPts(cx, cy, s) + '" fill="' + fill + '" stroke="#FFFBF1" stroke-width="1.1" stroke-linejoin="round"/>';
    if (glyph) {
      var g = s * (gs || 1.32);
      out += '<use href="#cs-' + glyph + '" x="' + scF(cx - g / 2) + '" y="' + scF(cy - g / 2 - 0.2) + '" width="' + scF(g) + '" height="' + scF(g) + '" color="' + glyphColor + '"/>';
    }
    return out;
  }
  function scPale(cx, cy, s, fill, glyph, glyphColor) {
    var out = scHex(cx, cy, s, fill, glyph, glyphColor, 1.2);
    var k = s * 0.46;
    out += '<path d="M' + scF(cx - k) + ' ' + scF(cy - k) + 'L' + scF(cx + k) + ' ' + scF(cy + k) + 'M' + scF(cx + k) + ' ' + scF(cy - k) + 'L' + scF(cx - k) + ' ' + scF(cy + k) + '" stroke="#BE6350" stroke-width="1.9" stroke-linecap="round" fill="none" opacity=".88"/>';
    return out;
  }
  var SC_TILE_FILL = { bear: '#7A5236', elk: '#BE9A62', salmon: '#E06386', hawk: '#5AA4D6', fox: '#E2833A' };
  function scAnimalHex(cx, cy, s, a, gs) {
    return scHex(cx, cy, s, SC_TILE_FILL[a], ANI[a].glyph, '#FFF9EC', gs || 1.32);
  }
  function scAnimalPale(cx, cy, s, a) {
    return scPale(cx, cy, s, ANI[a].soft, ANI[a].glyph, '#FCF7EB');
  }
  /* 점수에 포함되지 않는 동물 타일(회색빛 · X 없음) */
  function scMutedHex(cx, cy, s, a) {
    var an = ANI[a], g = s * 1.28;
    return '<polygon points="' + scHexPts(cx, cy, s) + '" fill="#EFE8D8" stroke="#FFFBF1" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<use href="#cs-' + an.glyph + '" x="' + scF(cx - g / 2) + '" y="' + scF(cy - g / 2 - 0.2) + '" width="' + scF(g) + '" height="' + scF(g) + '" color="' + an.color + '" opacity=".42"/>';
  }
  /* 동물 없는 맥락 타일(예: 엘크 D 의 중심 타일) */
  function scContextHex(cx, cy, s, glyph, glyphColor, fill) {
    var g = s * 1.08;
    return '<polygon points="' + scHexPts(cx, cy, s) + '" fill="' + (fill || '#EFE6D2') + '" stroke="#FFFBF1" stroke-width="1.1" stroke-linejoin="round"/>' +
      (glyph ? '<use href="#cs-' + glyph + '" x="' + scF(cx - g / 2) + '" y="' + scF(cy - g / 2) + '" width="' + scF(g) + '" height="' + scF(g) + '" color="' + glyphColor + '"/>' : '');
  }
  /* 육각 좌표 묶음을 (cx, cy) 중심으로 그리기 */
  function scCluster(list, cx, cy, s, a, pale) {
    var xs = list.map(function (p) { return SQ3 * s * (p[0] + p[1] / 2); });
    var ys = list.map(function (p) { return 1.5 * s * p[1]; });
    var mx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var my = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    var out = '';
    list.forEach(function (p, i) {
      if (pale) out += scAnimalPale(cx + xs[i] - mx, cy + ys[i] - my, s, a);
      else out += scAnimalHex(cx + xs[i] - mx, cy + ys[i] - my, s, a, 1.34);
    });
    return out;
  }
  /* v2.8.4 — 동물 점수 카드 세로 확장 컨텍스트.
     카드 폭은 논리 단위 300 그대로 두고, 카드 높이 H(논리)에 맞춰
       · 본문 좌표(Y)는 y=44(머리줄 아래)부터 y=H-8 까지 늘려 간격을 키우고
       · 그림·배지 크기(S)·글씨 크기(F)는 완만하게 키운다.
     기준 설계 H=197(K=1)에서는 기존 카드 좌표·크기와 똑같다. */
  var SC_V = { H: 197, K: 1, k: 1, kf: 1, Y: function (y) { return y; }, S: function (v) { return v; }, F: function (v) { return v; } };
  function scSetCtx(H) {
    H = (H && isFinite(H)) ? +H : 197;
    H = Math.max(184, Math.min(250, H));
    var K = (H - 52) / 145;              /* 세로 간격 배율 · 197→1.00 · 236→1.27 */
    var k = 1 + (K - 1) * 0.42;          /* 육각·배지 크기 배율 · 236→1.11 */
    var kf = 1 + (K - 1) * 0.30;         /* 글씨 크기 배율 · 236→1.08 */
    SC_V = {
      H: H, K: K, k: k, kf: kf,
      Y: function (y) { return 44 + (y - 44) * K; },
      S: function (v) { return v * k; },
      F: function (v) { return v * kf; }
    };
    return SC_V;
  }
  /* 글자 폭 어림(em) — 카드 글씨가 가로로 넘치지 않게 최대 폭 안에 맞춘다 */
  function scEm(txt) {
    var w = 0, s = String(txt);
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === ' ') w += 0.32;
      else if (ch === '(' || ch === ')') w += 0.42;
      else if (ch >= '0' && ch <= '9') w += 0.58;
      else if (ch === '+' || ch === '·' || ch === '.' || ch === ',' || ch === '~' || ch === '-') w += 0.45;
      else if (ch >= 'A' && ch <= 'z') w += 0.6;
      else w += 0.97;
    }
    return w;
  }
  /* 최대 폭(maxW) 안에 들어가는 글씨 크기 — baseFs 를 넘지 않는다 */
  function scFitFs(txt, baseFs, maxW) {
    return Math.max(8.2, Math.min(baseFs, maxW / Math.max(scEm(txt), 0.1)));
  }
  /* 점수 카드 본문 안내 문구(갈색 작은 글씨) — 세로 위치는 Y(), 크기는 F() 후 폭에 맞춰 줄임 */
  function scNoteSVG(txt, cx, yOld, maxW) {
    if (!txt) return '';
    var fs = scFitFs(txt, SC_V.F(11.2), maxW || 268);
    /* 짧은 카드(H<197)에서도 아래 테두리 안에 들어오도록 기준선을 H-10.2 아래로는 내리지 않는다 */
    var yb = Math.min(SC_V.Y(yOld), SC_V.H - 10.2);
    return '<text x="' + scF(cx) + '" y="' + scF(yb) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '" font-weight="700" fill="#8C6A2A">' + esc(txt) + '</text>';
  }
  /* 아래쪽 숫자 칸 표: 머리글(마리 수·줄 수) → 가로줄 → 초록 메달 배지 (v2.8.4 세로 확장 대응) */
  function scColTable(labels, pts, x0, x1, yHead, yBadge, o) {
    o = o || {};
    var n = labels.length, cw = (x1 - x0) / n, r = SC_V.S(o.r || 11.2), out = '';
    var hfs = SC_V.F(o.hfs || 13.4);
    var yHead2 = SC_V.Y(yHead), yBadge2 = SC_V.Y(yBadge);
    var yLine = o.yLine != null ? SC_V.Y(o.yLine) : SC_V.Y(yHead + 7);
    var vTop = o.vTop != null ? SC_V.Y(o.vTop) : SC_V.Y(yHead - 13);
    for (var i = 0; i < n; i++) {
      var cx = x0 + cw * (i + 0.5);
      out += '<text x="' + scF(cx) + '" y="' + scF(yHead2) + '" text-anchor="middle" font-size="' + hfs.toFixed(1) + '" font-weight="800" fill="#4A3C2A">' + esc(labels[i]) + '</text>';
      out += scBadge(cx, yBadge2, r, pts[i], (o.zero && o.zero[i]) ? 'zero' : null);
      if (i > 0) out += '<line x1="' + scF(x0 + cw * i) + '" y1="' + scF(vTop) + '" x2="' + scF(x0 + cw * i) + '" y2="' + scF(yBadge2 + r + (o.vTail != null ? o.vTail : 0.2)) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
    }
    out += '<line x1="' + x0 + '" y1="' + scF(yLine) + '" x2="' + x1 + '" y2="' + scF(yLine) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
    return out;
  }
  function scCaptionFit(cap, name) {
    var avail = 286 - (79 + name.length * 19 + 8);
    function em(ch) {
      if (ch === ' ') return 0.32;
      if (ch === '(' || ch === ')') return 0.42;
      if (ch >= '0' && ch <= '9') return 0.58;
      if (ch === '+' || ch === '·' || ch === '.' || ch === ',') return 0.45;
      if (ch >= 'A' && ch <= 'z') return 0.6;
      return 0.97;
    }
    var w = 0;
    for (var i = 0; i < cap.length; i++) w += em(cap.charAt(i));
    var fs = 12.5;
    if (w * fs > avail) fs = avail / w;
    return Math.max(8.6, Math.min(12.5, fs));
  }

  var SC_SHAPES = {
    1: [[0, 0]],
    2: [[0, 0], [1, 0]],
    3: [[0, 0], [1, 0], [0, 1]],
    4: [[0, 0], [1, 0], [0, 1], [1, 1]]
  };

  /* ---- 곰 ---- */
  function scBearBody(a, l) {
    var note = CARD_RULES[a][l].note || '';
    var items = CARD_RULES[a][l].items;
    var out = '', Y = SC_V.Y, S = SC_V.S, F = SC_V.F;
    if (l === 'A' || l === 'B') {
      var n = items.length;
      var top = Y(63), bottom = Y(186.5), rh = (bottom - top) / n;
      var hfs = F(11.5).toFixed(1);
      out += '<text x="44" y="' + scF(Y(58)) + '" text-anchor="middle" font-size="' + hfs + '" font-weight="800" fill="#7C6C52">' + (l === 'A' ? '짝 수' : '무리 수') + '</text>';
      out += '<text x="99" y="' + scF(Y(58)) + '" text-anchor="middle" font-size="' + hfs + '" font-weight="800" fill="#7C6C52">점수</text>';
      out += '<line x1="12" y1="' + scF(top) + '" x2="132" y2="' + scF(top) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
      out += '<line x1="71.5" y1="' + scF(Y(48)) + '" x2="71.5" y2="' + scF(bottom) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
      for (var i = 0; i < n; i++) {
        var cy = top + rh * (i + 0.5);
        if (i > 0) out += '<line x1="12" y1="' + scF(top + rh * i) + '" x2="132" y2="' + scF(top + rh * i) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
        out += '<text x="44" y="' + scF(cy + S(5.8)) + '" text-anchor="middle" font-size="' + S(16.5).toFixed(1) + '" font-weight="800" fill="#4A3C2A">' + esc(scKey(a, l, i).replace(/쌍|무리/g, '').trim()) + '</text>';
        out += scBadge(99, cy, S(12.3), scPts(a, l, i));
      }
      out += '<line x1="12" y1="' + scF(bottom) + '" x2="132" y2="' + scF(bottom) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
      /* 카드가 세로로 길어질수록 오른쪽 그림을 살짝 오른쪽으로 밀어 왼쪽 표와의 사이를 유지 */
      var artOx = 199.5 + (SC_V.K - 1) * 18;
      if (l === 'A') {
        var s0 = S(17), ox = artOx, oy = Y(105);
        var paleB = [[1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [2, 0], [2, -1]];
        paleB.forEach(function (p) { var c = hexCenter(p[0], p[1], s0); out += scAnimalPale(ox + c.x, oy + c.y, s0, 'bear'); });
        [[0, 0], [1, 0]].forEach(function (p) { var c = hexCenter(p[0], p[1], s0); out += scAnimalHex(ox + c.x, oy + c.y, s0, 'bear', 1.34); });
        out += scNoteSVG(note, artOx + 14.5, 172, 132);
      } else {
        /* 정확히 3마리 — 삼각형 무리 + 옆에 붙으면 4마리가 되는 자리 2곳은 흐린 X */
        var s1 = S(16.5), ox1 = artOx + 0.5, oy1 = Y(100);
        [[1, 1], [-1, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], s1); out += scAnimalPale(ox1 + c.x, oy1 + c.y, s1, 'bear'); });
        [[0, 0], [1, 0], [0, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], s1); out += scAnimalHex(ox1 + c.x, oy1 + c.y, s1, 'bear', 1.34); });
        out += scNoteSVG(note, artOx + 14.5, 174, 132);
      }
      return out;
    }
    /* C·D — 무리 크기별 4칸 비교 (1·2·3 / 1·2·3·4) */
    var cols = [48, 116, 184, 252];
    var pts = [], labels = [];
    if (l === 'C') {
      pts = [scPts(a, l, 0), scPts(a, l, 1), scPts(a, l, 2), '0'];
      labels = ['1마리', '2마리', '3마리', '4마리+'];
    } else {
      pts = ['0', scPts(a, l, 0), scPts(a, l, 1), scPts(a, l, 2)];
      labels = ['1마리', '2마리', '3마리', '4마리'];
    }
    var labFs = Math.min(F(12.5), 56 / scEm('4마리+'));
    for (var ci = 0; ci < 4; ci++) {
      var zero = (ci === 3 && l === 'C') || (ci === 0 && l === 'D');
      out += scCluster(SC_SHAPES[ci + 1], cols[ci], Y(86), S(12), 'bear', zero);
      out += scBadge(cols[ci], Y(132), S(12), pts[ci], zero ? 'zero' : null);
      out += '<text x="' + cols[ci] + '" y="' + scF(Y(159)) + '" text-anchor="middle" font-size="' + labFs.toFixed(1) + '" font-weight="800" fill="#4A3C2A">' + labels[ci] + '</text>';
    }
    out += scNoteSVG(note, 150, 185, 272);
    return out;
  }

  /* ---- 엘크 ---- */
  function scElkBody(a, l) {
    var note = CARD_RULES[a][l].note || '';
    var out = '', i, k, Y = SC_V.Y, S = SC_V.S, F = SC_V.F;
    if (l === 'A') {
      /* ★ 피드백① — 1마리(2점) 줄 위 가로줄 삭제: 줄 사이 선 3개만 */
      var sE = S(13), colW = SQ3 * sE;
      var total = 23 + 12 + 4 * colW, startX = (300 - total) / 2, bcx = startX + 11.5, hexLeft = startX + 35;
      [78, 110, 142].forEach(function (y) { out += '<line x1="14" y1="' + scF(Y(y)) + '" x2="286" y2="' + scF(Y(y)) + '" stroke="#E0D3B5" stroke-width="1.3"/>'; });
      for (i = 0; i < 4; i++) {
        var cy = Y(62 + 32 * i);
        out += scBadge(bcx, cy, S(11.4), scPts(a, l, i));
        for (k = 0; k <= i; k++) out += scAnimalHex(hexLeft + colW / 2 + k * colW, cy, sE, 'elk', 1.34);
      }
      out += scNoteSVG(note, 150, 187, 272);
      return out;
    }
    if (l === 'B') {
      /* v2.8.1 — 4가지를 2×2 배열로: (1마리 · 나란히 2마리) / (삼각형 3마리 · 다이아몬드 4마리) */
      var names = ['1마리', '나란히 2마리', '삼각형 3마리', '다이아몬드 4마리'];
      var sB = S(9), cwB = SQ3 * sB, rB = S(11.2);
      var nameFs = Math.min(F(12.5), 122 / scEm('다이아몬드 4마리'));
      out += '<line x1="150" y1="' + scF(Y(49)) + '" x2="150" y2="' + scF(Y(176)) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
      out += '<line x1="14" y1="' + scF(Y(111.5)) + '" x2="286" y2="' + scF(Y(111.5)) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
      var cellsB = [[16, 44.5], [152, 44.5], [16, 117], [152, 117]];
      for (var r = 0; r < 4; r++) {
        var cellX = cellsB[r][0], cellY = cellsB[r][1], ccx = cellX + 66;
        out += '<text x="' + ccx + '" y="' + scF(Y(cellY + 13.5)) + '" text-anchor="middle" font-size="' + nameFs.toFixed(1) + '" font-weight="800" fill="#4A3C2A">' + names[r] + '</text>';
        var shape = SC_SHAPES[r + 1];
        var xs = shape.map(function (p) { return cwB * (p[0] + p[1] / 2); });
        var ys = shape.map(function (p) { return 1.5 * sB * p[1]; });
        var minXs = Math.min.apply(null, xs), maxXs = Math.max.apply(null, xs);
        var minYs = Math.min.apply(null, ys), maxYs = Math.max.apply(null, ys);
        var clusterW = (maxXs - minXs) + cwB;
        var groupW = rB * 2 + 7 + clusterW;
        var gx = cellX + (132 - groupW) / 2;
        var cyC = Y(cellY + 39.5);
        var bx = gx + rB, hxC = gx + rB * 2 + 7 + clusterW / 2;
        var offX = hxC - (minXs + maxXs) / 2, offY = cyC - (minYs + maxYs) / 2;
        out += scBadge(bx, cyC, rB, scPts(a, l, r));
        shape.forEach(function (p) { out += scAnimalHex(offX + cwB * (p[0] + p[1] / 2), offY + 1.5 * sB * p[1], sB, 'elk', 1.34); });
      }
      out += scNoteSVG(note, 150, 187, 272);
      return out;
    }
    if (l === 'C') {
      /* 이어진 무리 — 5마리 연결 그림 + 8칸 표 */
      out += scCluster([[0, 0], [1, 0], [2, 0], [1, 1], [2, 1]], 150, Y(64), S(12), 'elk', false);
      out += '<text x="150" y="' + scF(Y(111)) + '" text-anchor="middle" font-size="' + F(11.2).toFixed(1) + '" font-weight="700" fill="#8C6A2A">이어져 있으면 한 무리로 세요</text>';
      var labelsC = [], ptsC = [];
      for (i = 0; i < 8; i++) { labelsC.push(scKey(a, l, i).replace(/마리/g, '')); ptsC.push(scPts(a, l, i)); }
      out += scColTable(labelsC, ptsC, 14, 286, 138, 164, { r: 11.4, hfs: 13.2, vTop: 124, yLine: 144.5 });
      return out;
    }
    /* D — 중심 타일 주위 고리 (최대 6마리) */
    var sD = S(12), cxD = 150, cyD = Y(78);
    var ringD = [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]];
    out += scContextHex(cxD, cyD, sD, 'hab-meadow', '#B5A58A', '#EFE6D2');
    ringD.forEach(function (p) { var c = hexCenter(p[0], p[1], sD); out += scAnimalHex(cxD + c.x, cyD + c.y, sD, 'elk', 1.34); });
    var labelsD = [], ptsD = [];
    for (i = 0; i < 6; i++) { labelsD.push(scKey(a, l, i).replace(/마리/g, '')); ptsD.push(scPts(a, l, i)); }
    out += scColTable(labelsD, ptsD, 14, 286, 137, 163, { r: 11.4, hfs: 13.2, vTop: 123, yLine: 143.5 });
    out += scNoteSVG(note, 150, 187, 272);
    return out;
  }

  /* ---- 연어 ---- */
  function scSalmonBody(a, l) {
    var note = CARD_RULES[a][l].note || '';
    var out = '', i, Y = SC_V.Y, S = SC_V.S, F = SC_V.F;
    if (l === 'A') {
      /* ★ 피드백② — 구불구불 꺾여서 이어지는 떼 */
      var sS = S(13.5), oxS = 120.8, oyS = Y(65.9);
      [[2, 0], [0, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], sS); out += scAnimalPale(oxS + c.x, oyS + c.y, sS, 'salmon'); });
      [[0, 0], [1, 0], [1, 1], [2, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], sS); out += scAnimalHex(oxS + c.x, oyS + c.y, sS, 'salmon', 1.36); });
      out += scNoteSVG(note, 150, 121, 272);
      var labelsA = [], ptsA = [];
      for (i = 0; i < 7; i++) { labelsA.push(scKey(a, l, i).replace(/마리/g, '')); ptsA.push(scPts(a, l, i)); }
      out += scColTable(labelsA, ptsA, 14, 286, 143, 168, { r: 11.2, hfs: 14.2, vTop: 131, yLine: 150 });
      return out;
    }
    if (l === 'B') {
      /* 떼 크기 — 5마리 꺾인 사슬 */
      var sB2 = S(12), oxB = 118.8, oyB = Y(59);
      [[2, 0], [0, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], sB2); out += scAnimalPale(oxB + c.x, oyB + c.y, sB2, 'salmon'); });
      [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]].forEach(function (p) { var c = hexCenter(p[0], p[1], sB2); out += scAnimalHex(oxB + c.x, oyB + c.y, sB2, 'salmon', 1.36); });
      out += scNoteSVG(note, 150, 121, 272);
      var labelsB = [], ptsB = [];
      for (i = 0; i < 5; i++) { labelsB.push(scKey(a, l, i).replace(/마리/g, '')); ptsB.push(scPts(a, l, i)); }
      out += scColTable(labelsB, ptsB, 14, 286, 143, 167, { r: 11.6, hfs: 14.2, vTop: 131, yLine: 150 });
      return out;
    }
    if (l === 'C') {
      /* 3마리+ 떼만 점수 — 왼쪽 4마리 떼(점수) · 오른쪽 2마리 떼(흐린 X) */
      var fsR = Math.min(F(11.2), 120 / scEm('1~2마리 떼 · 0점'));
      out += scCluster([[0, 0], [1, 0], [0, 1], [1, 1]], 84, Y(76), S(13), 'salmon', false);
      out += scCluster([[0, 0], [1, 0]], 208, Y(76), S(12), 'salmon', true);
      out += '<text x="84" y="' + scF(Y(113)) + '" text-anchor="middle" font-size="' + Math.min(F(11.2), 112 / scEm('3마리+ 떼')).toFixed(1) + '" font-weight="800" fill="#2E7051">3마리+ 떼</text>';
      out += '<text x="208" y="' + scF(Y(113)) + '" text-anchor="middle" font-size="' + fsR.toFixed(1) + '" font-weight="800" fill="#8C6A2A">1~2마리 떼 · 0점</text>';
      var labelsC = [], ptsC = [];
      for (i = 0; i < 3; i++) { labelsC.push(scKey(a, l, i)); ptsC.push(scPts(a, l, i)); }
      out += scColTable(labelsC, ptsC, 14, 286, 139, 161, { r: 12.2, hfs: 14.5, vTop: 125, yLine: 145.5 });
      out += scNoteSVG(note, 150, 188, 272);
      return out;
    }
    /* D — 3마리+ 떼 + 인접 다른 동물 */
    var sD2 = S(11.2), oxD = 145, oyD = Y(76);
    var othersD = [[[1, -1], 'elk'], [[-1, 0], 'bear'], [[1, 1], 'fox']];
    othersD.forEach(function (it) { var c = hexCenter(it[0][0], it[0][1], sD2); out += scAnimalHex(oxD + c.x, oyD + c.y, sD2, it[1], 1.3); });
    [[0, 0], [1, 0], [0, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], sD2); out += scAnimalHex(oxD + c.x, oyD + c.y, sD2, 'salmon', 1.34); });
    out += scCluster([[0, 0], [1, 0]], 240, Y(76), S(9.2), 'salmon', true);
    out += '<text x="240" y="' + scF(Y(102)) + '" text-anchor="middle" font-size="' + Math.min(F(10.5), 92 / scEm('1~2마리 떼 0점')).toFixed(1) + '" font-weight="700" fill="#8C6A2A">1~2마리 떼 0점</text>';
    out += '<line x1="14" y1="' + scF(Y(110)) + '" x2="286" y2="' + scF(Y(110)) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
    out += '<text x="16" y="' + scF(Y(123.5)) + '" font-size="' + F(11).toFixed(1) + '" font-weight="800" fill="#7C6C52">점수 기준</text>';
    /* v2.8.1 — 머리글 아래 가로선 추가 · ‘점수’ 글자를 초록 배지 열(중심 x=262)에 세로 중앙 정렬 */
    out += '<line x1="14" y1="' + scF(Y(129.5)) + '" x2="286" y2="' + scF(Y(129.5)) + '" stroke="#E0D3B5" stroke-width="1.3"/>';
    out += '<text x="262" y="' + scF(Y(123.5)) + '" text-anchor="middle" font-size="' + F(11).toFixed(1) + '" font-weight="800" fill="#7C6C52">점수</text>';
    var rowTxtFs = Math.min(F(12.5), 186 / scEm('인접 다른 동물 1마리'));
    var rowCy = [Y(142), Y(164.5)];
    for (i = 0; i < 2; i++) {
      var cyD2 = rowCy[i];
      var miniA = i === 0 ? 'salmon' : 'elk';
      out += scAnimalHex(27, cyD2, S(8), miniA, 1.35);
      out += '<text x="44" y="' + scF(cyD2 + S(4)) + '" font-size="' + rowTxtFs.toFixed(1) + '" font-weight="800" fill="#4A3C2A">' + esc(scKey(a, l, i)) + '</text>';
      if (i === 0) out += '<line x1="14" y1="' + scF(Y(153)) + '" x2="286" y2="' + scF(Y(153)) + '" stroke="#EADFC8" stroke-width="1.2"/>';
      out += scBadge(262, cyD2, S(10), scPts(a, l, i));
    }
    out += scNoteSVG(note, 150, 187, 272);
    return out;
  }

  /* ---- 매 ---- */
  function scHawkBody(a, l) {
    var note = CARD_RULES[a][l].note || '';
    var out = '', i, Y = SC_V.Y, S = SC_V.S, F = SC_V.F;
    if (l === 'A') {
      var sH = S(13.5), oxH = 150, oyH = Y(76);
      [[0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1]].forEach(function (p) { var c = hexCenter(p[0], p[1], sH); out += scAnimalPale(oxH + c.x, oyH + c.y, sH, 'hawk'); });
      out += scAnimalHex(oxH, oyH, sH, 'hawk', 1.34);
      var labelsA = [], ptsA = [];
      for (i = 0; i < 8; i++) { labelsA.push(scKey(a, l, i).replace(/마리/g, '')); ptsA.push(scPts(a, l, i)); }
      out += scColTable(labelsA, ptsA, 12, 288, 143.5, 169.5, { r: 11.1, hfs: 13.4, vTop: 131, yLine: 150.5 });
      return out;
    }
    if (l === 'B') {
      /* 인접하지 않고 가시선으로 이어진 매 — 매 · 다른 동물 · 매 · 다른 동물 · 매 한 줄 */
      var sB = S(12), oxB = 150 - 2 * SQ3 * sB, oyB = Y(74);
      out += '<line x1="' + scF(oxB) + '" y1="' + scF(oyB) + '" x2="' + scF(oxB + 4 * SQ3 * sB) + '" y2="' + scF(oyB) + '" stroke="#9D6B5C" stroke-width="1.8" stroke-dasharray="3 2.4" stroke-linecap="round" opacity=".85"/>';
      [[0, 'hawk'], [1, 'elk'], [2, 'hawk'], [3, 'bear'], [4, 'hawk']].forEach(function (it) {
        out += scAnimalHex(oxB + it[0] * SQ3 * sB, oyB, sB, it[1], 1.3);
      });
      out += scNoteSVG(note, 150, 119, 272);
      var labelsB = [], ptsB = [];
      for (i = 0; i < 7; i++) { labelsB.push(scKey(a, l, i).replace(/마리/g, '')); ptsB.push(scPts(a, l, i)); }
      out += scColTable(labelsB, ptsB, 12, 288, 142, 167, { r: 11.3, hfs: 13.4, vTop: 129, yLine: 149 });
      return out;
    }
    if (l === 'C') {
      /* 인접하지 않은 두 매 사이 가시선 — 가운데 매에서 여섯 방향으로 뻗은 선 */
      var sC = S(8.6), oxC = 150, oyC = Y(84);
      var ringC = [[2, 0], [2, -2], [0, -2], [-2, 0], [-2, 2], [0, 2]];
      ringC.forEach(function (p) {
        var c = hexCenter(p[0], p[1], sC);
        out += '<line x1="150" y1="' + scF(oyC) + '" x2="' + scF(oxC + c.x) + '" y2="' + scF(oyC + c.y) + '" stroke="#9D6B5C" stroke-width="1.6" stroke-dasharray="2.6 2.2" stroke-linecap="round" opacity=".8"/>';
      });
      ringC.forEach(function (p) { var c = hexCenter(p[0], p[1], sC); out += scAnimalHex(oxC + c.x, oyC + c.y, sC, 'hawk', 1.34); });
      out += scAnimalHex(oxC, oyC, sC, 'hawk', 1.34);
      var labelsC = [], ptsC = [];
      for (i = 0; i < 4; i++) { labelsC.push(scKey(a, l, i)); ptsC.push(scPts(a, l, i)); }
      out += scColTable(labelsC, ptsC, 14, 286, 141, 162, { r: 11.5, hfs: 14.5, vTop: 128, yLine: 148 });
      out += scNoteSVG(note, 150, 188, 272);
      return out;
    }
    /* D — 짝지은 두 매 사이 가시선 위 다른 동물 */
    var sD = S(11), oxD = 150 - 2 * SQ3 * sD, oyD = Y(78);
    out += '<line x1="' + scF(oxD) + '" y1="' + scF(oyD) + '" x2="' + scF(oxD + 4 * SQ3 * sD) + '" y2="' + scF(oyD) + '" stroke="#9D6B5C" stroke-width="1.8" stroke-dasharray="3 2.4" stroke-linecap="round" opacity=".85"/>';
    [[0, 'hawk'], [1, 'elk'], [2, 'fox'], [3, 'bear'], [4, 'hawk']].forEach(function (it) {
      out += scAnimalHex(oxD + it[0] * SQ3 * sD, oyD, sD, it[1], 1.3);
    });
    var labelsD = [], ptsD = [];
    for (i = 0; i < 3; i++) { labelsD.push(scKey(a, l, i)); ptsD.push(scPts(a, l, i)); }
    out += scColTable(labelsD, ptsD, 20, 280, 139, 161, { r: 12.2, hfs: 14.5, vTop: 126, yLine: 146 });
    out += scNoteSVG(note, 150, 188, 272);
    return out;
  }

  /* ---- 여우 ---- */
  function scFoxBody(a, l) {
    var note = CARD_RULES[a][l].note || '';
    var out = '', i, Y = SC_V.Y, S = SC_V.S, F = SC_V.F;
    if (l === 'A') {
      var sF = S(13.5), oxF = 150, oyF = Y(77);
      var ringF = [[[0, -1], 'elk'], [[1, -1], 'salmon'], [[-1, 0], 'hawk'], [[1, 0], 'bear'], [[-1, 1], 'fox']];
      var cSE = hexCenter(0, 1, sF);
      out += scAnimalPale(oxF + cSE.x, oyF + cSE.y, sF, 'bear');
      ringF.forEach(function (it) { var c = hexCenter(it[0][0], it[0][1], sF); out += scAnimalHex(oxF + c.x, oyF + c.y, sF, it[1], 1.3); });
      out += scAnimalHex(oxF, oyF, sF, 'fox', 1.32);
      out += scNoteSVG(note, 150, 124, 272);
      var labelsA = [], ptsA = [];
      for (i = 0; i < 5; i++) { labelsA.push(scKey(a, l, i).replace(/종류/g, '')); ptsA.push(scPts(a, l, i)); }
      out += scColTable(labelsA, ptsA, 18, 282, 146, 171.5, { r: 12, hfs: 15.2, vTop: 134, yLine: 153 });
      return out;
    }
    if (l === 'B') {
      /* 인접한 2마리+ 동물 종류 — 두 마리씩 있는 엘크·연어만 점수, 1마리 매·제외 여우는 흐림 */
      var sB = S(12.2), cxB = 150, cyB = Y(80);
      var ringB = [
        [[0, -1], 'elk', 0], [[1, -1], 'elk', 0], [[1, 0], 'salmon', 0],
        [[0, 1], 'salmon', 0], [[-1, 1], 'hawk', 1], [[-1, 0], 'fox', 1]
      ];
      out += scAnimalHex(cxB, cyB, sB, 'fox', 1.32);
      ringB.forEach(function (it) {
        var c = hexCenter(it[0][0], it[0][1], sB);
        out += it[2] ? scMutedHex(cxB + c.x, cyB + c.y, sB, it[1]) : scAnimalHex(cxB + c.x, cyB + c.y, sB, it[1], 1.3);
      });
      out += scNoteSVG(note, 150, 125, 272);
      var labelsB = [], ptsB = [];
      for (i = 0; i < 3; i++) { labelsB.push(scKey(a, l, i)); ptsB.push(scPts(a, l, i)); }
      out += scColTable(labelsB, ptsB, 20, 280, 144, 168, { r: 11.8, hfs: 14.5, vTop: 130, yLine: 150 });
      return out;
    }
    if (l === 'C') {
      /* 인접한 동물 1종의 최대 마릿수 — 여우 둘레에 엘크 4마리 */
      var sC = S(11), cxC = 150, cyC = Y(78);
      var ringC = [
        [[0, -1], 'elk'], [[1, -1], 'elk'], [[1, 0], 'elk'], [[0, 1], 'elk'], [[-1, 1], 'bear'], [[-1, 0], 'salmon']
      ];
      out += scAnimalHex(cxC, cyC, sC, 'fox', 1.32);
      ringC.forEach(function (it) { var c = hexCenter(it[0][0], it[0][1], sC); out += scAnimalHex(cxC + c.x, cyC + c.y, sC, it[1], 1.3); });
      var labelsC = [], ptsC = [];
      for (i = 0; i < 6; i++) { labelsC.push(scKey(a, l, i).replace(/마리/g, '')); ptsC.push(scPts(a, l, i)); }
      out += scColTable(labelsC, ptsC, 14, 286, 130, 155, { r: 11.6, hfs: 14.2, vTop: 117, yLine: 137 });
      out += scNoteSVG(note, 150, 187, 272);
      return out;
    }
    /* D — 짝지은 여우 주변 8칸의 2마리+ 동물 종류 */
    var sD = S(9.6), oxD = 141.6, oyD = Y(82);
    var ringD = [
      [[0, -1], 'elk', 0], [[1, -1], 'bear', 0], [[-1, 0], 'salmon', 0], [[-1, 1], 'elk', 0],
      [[0, 1], 'salmon', 0], [[2, 0], 'hawk', 1], [[2, -1], 'fox', 1], [[1, 1], 'bear', 0]
    ];
    ringD.forEach(function (it) {
      var c = hexCenter(it[0][0], it[0][1], sD);
      out += it[2] ? scMutedHex(oxD + c.x, oyD + c.y, sD, it[1]) : scAnimalHex(oxD + c.x, oyD + c.y, sD, it[1], 1.3);
    });
    [[0, 0], [1, 0]].forEach(function (p) { var c = hexCenter(p[0], p[1], sD); out += scAnimalHex(oxD + c.x, oyD + c.y, sD, 'fox', 1.34); });
    out += scNoteSVG(note, 150, 121, 272);
    var labelsD = [], ptsD = [];
    for (i = 0; i < 4; i++) { labelsD.push(scKey(a, l, i)); ptsD.push(scPts(a, l, i)); }
    out += scColTable(labelsD, ptsD, 16, 284, 141, 166, { r: 11.8, hfs: 14.2, vTop: 128, yLine: 148 });
    return out;
  }

  function scoreCardSVG(a, letter, H) {
    if (!CARD_RULES[a]) return '';
    letter = (CARD_RULES[a][letter]) ? letter : 'A';
    var an = ANI[a], rule = CARD_RULES[a][letter];
    var ctx = scSetCtx(H);
    var ch = ctx.H;
    var body = a === 'bear' ? scBearBody(a, letter) : a === 'elk' ? scElkBody(a, letter) : a === 'salmon' ? scSalmonBody(a, letter) : a === 'hawk' ? scHawkBody(a, letter) : scFoxBody(a, letter);
    var fs = scCaptionFit(rule.lead, an.name);
    return '<svg class="cs-scard" viewBox="0 0 300 ' + ch.toFixed(2) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(an.name + ' 점수 카드 ' + letter + ' — ' + rule.lead) + '" data-animal="' + a + '" data-letter="' + letter + '" data-h="' + ch.toFixed(1) + '">' +
      '<rect x="1" y="1" width="298" height="' + scF(ch - 2) + '" rx="15" fill="#FCF7EA" stroke="#D6CBAE" stroke-width="1.6"/>' +
      '<rect x="5.6" y="5.6" width="288.8" height="' + scF(ch - 11.2) + '" rx="11" fill="none" stroke="#EEE5CF" stroke-width="1.1"/>' +
      '<rect x="12" y="10" width="31" height="31" rx="9.5" fill="#2F6E50"/>' +
      '<text x="27.5" y="32.5" text-anchor="middle" font-size="19" font-weight="800" fill="#FFFDF4">' + letter + '</text>' +
      '<circle cx="60" cy="25.5" r="13" fill="' + an.soft + '" stroke="' + an.color + '" stroke-width="1.8"/>' +
      '<use href="#cs-' + an.glyph + '" x="52.5" y="18" width="15" height="15" color="' + an.color + '"/>' +
      '<text x="79" y="32" font-size="18.5" font-weight="800" fill="#2B4436">' + an.name + '</text>' +
      '<text x="286" y="31" text-anchor="end" font-size="' + fs.toFixed(1) + '" font-weight="700" fill="#8A6F3E">' + esc(rule.lead) + '</text>' +
      body + '</svg>';
  }

  /* 서식지·야생동물 마크 안내 칸 (설정 화면 2×3 의 6번째 칸 · 점수 카드 팝업) */
  function legendCellHTML(cls) {
    var habs = HAB_KEYS.map(function (h) {
      var b = HAB[h];
      return '<span class="cs-litem hab"><i style="--hc:' + b.base + ';--hcd:' + b.dark + ';--hcl:' + b.light + '">' + ic(b.glyph) + '</i><b>' + b.name + '</b></span>';
    }).join('');
    var anis = ANI_KEYS.map(function (a) {
      var n = ANI[a];
      return '<span class="cs-litem ani"><i style="--ac:' + n.color + ';--acs:' + n.soft + '">' + ic(n.glyph) + '</i><b>' + n.name + '</b></span>';
    }).join('');
    return '<div class="cs-lcell ' + (cls || '') + '">' +
      '<div class="cs-lcell-t">' + ic('ico-cards') + ' 서식지·야생동물 마크 안내</div>' +
      '<div class="cs-lcell-h">서식지 5종</div>' +
      '<div class="cs-lrow">' + habs + '</div>' +
      '<div class="cs-lcell-h">야생동물 5종</div>' +
      '<div class="cs-lrow">' + anis + '</div>' +
      '</div>';
  }

  /* ---------- 보드 SVG ---------- */
  function boardSVG(player, opts) {
    opts = opts || {};
    var S = opts.S || 62;
    var board = player.board;
    var cells = Array.from(board.values());
    var cands = opts.candidates || [];
    var spots = opts.spots || [];
    var spotSet = new Set(spots.map(function (c) { return keyOf(c.q, c.r); }));
    var view = opts.view || { k: 1, tx: 0, ty: 0 };
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    function expand(c) {
      var p = hexCenter(c.q, c.r, S);
      var rx = S * SQ3 / 2 + S * 0.16, ry = S + S * 0.16;
      if (p.x - rx < minX) minX = p.x - rx;
      if (p.x + rx > maxX) maxX = p.x + rx;
      if (p.y - ry < minY) minY = p.y - ry;
      if (p.y + ry > maxY) maxY = p.y + ry;
    }
    cells.forEach(expand); cands.forEach(expand);
    if (!isFinite(minX)) { minX = -S; maxX = S; minY = -S; maxY = S; }
    var pad = opts.pad != null ? opts.pad : S * 0.42;
    var vx = minX - pad, vy = minY - pad, vw = (maxX - minX) + pad * 2, vh = (maxY - minY) + pad * 2;
    var vb = vx.toFixed(1) + ' ' + vy.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1);

    var g = '';
    // 타일: 위→아래, 왼→오른쪽
    var sorted = cells.slice().sort(function (a, b) { return a.r - b.r || a.q - b.q; });
    sorted.forEach(function (c) {
      var p = hexCenter(c.q, c.r, S);
      g += '<g class="cs-tile-cell" data-q="' + c.q + '" data-r="' + c.r + '">' + tileGraphics(c, p.x, p.y, S, { muted: opts.muted }) + '</g>';
    });

    // 토큰 놓을 수 있는 칸 강조
    if (opts.mode === 'token' && opts.pendingToken) {
      var tk = ANI[opts.pendingToken];
      spots.forEach(function (c) {
        var p = hexCenter(c.q, c.r, S);
        var V = hexVertices(p.x, p.y, S * 0.9);
        g += '<polygon points="' + ptsStr(V) + '" fill="rgba(247,201,72,.20)" stroke="#D99A24" stroke-width="' + (S * 0.075).toFixed(1) + '" stroke-dasharray="' + (S * 0.17).toFixed(1) + ' ' + (S * 0.11).toFixed(1) + '" class="cs-spot-ring"/>';
        g += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (S * 0.27).toFixed(1) + '" fill="' + tk.color + '" opacity=".82"/>';
        g += '<use href="#cs-' + tk.glyph + '" x="' + (p.x - S * 0.19).toFixed(1) + '" y="' + (p.y - S * 0.19).toFixed(1) + '" width="' + (S * 0.38).toFixed(1) + '" height="' + (S * 0.38).toFixed(1) + '" color="#FFFBF0"/>';
        g += '<polygon points="' + polyStr(hexVertices(p.x, p.y, S)) + '" fill="transparent" class="cs-hit cs-hit-token" data-cell="' + c.q + ',' + c.r + '" data-kind="token"/>';
      });
    }

    // 배치 가능한 빈 칸 (점선) — 기존 타일과 변을 한 개 이상 맞닿는 모든 빈 칸
    if (opts.mode === 'tile') {
      cands.forEach(function (c) {
        var p = hexCenter(c.q, c.r, S);
        var V = hexVertices(p.x, p.y, S * 0.93);
        g += '<polygon points="' + ptsStr(V) + '" fill="rgba(62,134,99,.08)" stroke="#3E8663" stroke-width="' + (S * 0.062).toFixed(1) + '" stroke-dasharray="' + (S * 0.16).toFixed(1) + ' ' + (S * 0.12).toFixed(1) + '" stroke-linejoin="round" class="cs-cand"/>';
        g += '<path d="M' + (p.x - S * 0.16).toFixed(1) + ' ' + p.y.toFixed(1) + 'h' + (S * 0.32).toFixed(1) + 'M' + p.x.toFixed(1) + ' ' + (p.y - S * 0.16).toFixed(1) + 'v' + (S * 0.32).toFixed(1) + '" stroke="#3E8663" stroke-width="' + (S * 0.07).toFixed(1) + '" stroke-linecap="round" opacity=".85"/>';
        g += '<polygon points="' + polyStr(hexVertices(p.x, p.y, S * 0.98)) + '" fill="transparent" class="cs-hit cs-hit-cand" data-cell="' + c.q + ',' + c.r + '" data-kind="cand"/>';
      });
    }

    var label = opts.label || '서식지 판';
    return '<svg id="' + (opts.id || 'csBoardSvg') + '" class="cs-board-svg" viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(label) + '">' +
      '<g id="csPZ" transform="translate(' + view.tx.toFixed(2) + ' ' + view.ty.toFixed(2) + ') scale(' + view.k.toFixed(3) + ')">' + g + '</g></svg>';
  }

  /* 전체 보기용 미니 보드 */
  function miniBoardSVG(player, muted) {
    var S = 32;
    var cells = Array.from(player.board.values());
    if (!cells.length) return '';
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    cells.forEach(function (c) {
      var p = hexCenter(c.q, c.r, S);
      minX = Math.min(minX, p.x - S * SQ3 / 2); maxX = Math.max(maxX, p.x + S * SQ3 / 2);
      minY = Math.min(minY, p.y - S); maxY = Math.max(maxY, p.y + S);
    });
    var pad = 14;
    var vb = (minX - pad).toFixed(1) + ' ' + (minY - pad).toFixed(1) + ' ' + (maxX - minX + pad * 2).toFixed(1) + ' ' + (maxY - minY + pad * 2).toFixed(1);
    var g = '';
    cells.slice().sort(function (a, b) { return a.r - b.r || a.q - b.q; }).forEach(function (c) {
      var p = hexCenter(c.q, c.r, S);
      g += tileGraphics(c, p.x, p.y, S, { noShadow: true, muted: muted });
    });
    return '<svg class="cs-mini-svg" viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" aria-label="' + esc(player.name) + '의 서식지">' + g + '</svg>';
  }

  /* =====================================================================
     화면 렌더 (설정 · 플레이 · 패스 · 종료 · 모달)
     ===================================================================== */
  function ruleChipsHTML(r, cls) {
    var h = '<div class="cs-rulechips ' + (cls || '') + '"><span class="cs-lead">' + esc(r.lead) + '</span>';
    r.items.forEach(function (it) {
      h += '<span class="cs-rc"><span class="k">' + esc(it[0]) + '</span><span class="v">' + esc(it[1]) + '</span></span>';
    });
    if (r.note) h += '<span class="cs-rnote">' + esc(r.note) + '</span>';
    return h + '</div>';
  }
  function ruleMiniText(r, maxItems) {
    var its = r.items.slice(0, maxItems || 4).map(function (it) { return it[0] + ' ' + it[1]; }).join(' · ');
    return esc(r.lead) + ' — ' + esc(its) + (r.items.length > (maxItems || 4) ? ' …' : '');
  }
  function cardRuleOf(animal, setup) {
    if (setup.mode === 'standard') return CARD_RULES[animal][setup.cards[animal] || 'A'];
    return VAR_RULES[setup.mode];
  }
  function cardLabelOf(animal, setup) {
    if (setup.mode === 'standard') return setup.cards[animal] || 'A';
    return setup.mode === 'family' ? '초심자' : '중급자';
  }

  /* ---------- 통일 1줄 헤더 — 왼쪽: ← 홈 + 아이콘 + 캐스캐디아 / 오른쪽: 설명서 + 새 게임 ---------- */
  function topHeaderHTML(mid) {
    return '<header class="cs-top">' +
      '<button class="cs-homebtn" data-act="home" title="홈으로">← 홈</button>' +
      '<div class="cs-brand"><svg class="cs-logo"><use href="#cs-logo"></use></svg><b>캐스캐디아</b></div>' +
      (mid || '') +
      '<span class="cs-spacer"></span>' +
      '<button class="cs-btn" data-act="manual">' + ic('ico-book') + ' 설명서</button>' +
      '<button class="cs-btn gold" data-act="newgame">' + ic('ico-shuffle') + ' 새 게임</button>' +
      '</header>';
  }

  /* ---------- 설정 화면 (v2.7 — 2×3 SVG 점수 카드 · 전반 확대) ---------- */
  function setupHTML() {
    var s = app.setup;
    var count = s.count;
    var tileN = tileCountFor(count);
    var countBtns = [1, 2, 3, 4].map(function (n) {
      var lb = n === 1 ? '1인 솔로' : n + '인';
      var sub = n === 1 ? '43장 · 혼자 20턴' : n === 2 ? '43장 · 20턴씩' : n === 3 ? '63장 · 20턴씩' : '83장 · 20턴씩';
      return '<button class="cs-cntbtn ' + (count === n ? 'on' : '') + '" data-act="setup-count" data-v="' + n + '"><b>' + lb + '</b><small>' + sub + '</small></button>';
    }).join('');
    var nameInputs = '';
    var colsNow = playerColors(s);
    for (var i = 0; i < count; i++) {
      var colNow = colsNow[i] || PLAYER_COLORS[i];
      var openC = (s.pickColor === i);
      var popC = '';
      if (openC) {
        var sws = PLAYER_COLORS.map(function (c, ci) {
          var owner = colsNow.indexOf(c);
          var isCur = (colsNow[i] === c);
          var oTxt = (owner !== i && owner >= 0 && owner < count) ? '<span class="cs-csw-o">' + (owner + 1) + '</span>' : '';
          var tip = COLOR_NAMES[ci] + (owner !== i && owner >= 0 && owner < count ? ' — ' + nameVal(owner, s, count) + ' 색과 서로 바뀜' : (owner === i ? ' — 지금 색' : ''));
          return '<button type="button" class="cs-csw' + (isCur ? ' on' : '') + '" data-act="setup-color" data-p="' + i + '" data-c="' + ci + '" style="--sw:' + c + '" title="' + esc(tip) + '" aria-label="' + COLOR_NAMES[ci] + (isCur ? ' (지금 색)' : '') + '">' +
            '<i></i>' + (isCur ? '<em>' + ic('ico-check') + '</em>' : '') + oTxt + '</button>';
        }).join('');
        popC = '<div class="cs-colorpop' + (i >= 2 ? ' right' : '') + '" data-colorpop="1">' +
        '<div class="cs-cpop-h"><b>' + esc(nameVal(i, s, count)) + ' 색깔</b><small>다른 사람 색을 고르면 서로 바뀌어요</small></div>' +
          '<div class="cs-cpop-row">' + sws + '</div>' +
          '<span class="cs-cpop-legend">숫자 = 그 색을 쓰는 플레이어 차례</span>' +
          '</div>';
      }
      nameInputs += '<div class="cs-namebox' + (openC ? ' pick' : '') + '">' +
        '<div class="cs-nameline">' +
        '<button type="button" class="cs-colordot' + (openC ? ' on' : '') + '" data-act="setup-colors" data-v="' + i + '" style="--pd:' + colNow + '" title="색깔 바꾸기" aria-label="' + esc(nameVal(i, s, count)) + ' 색깔 고르기"><i></i></button>' +
        '<input data-name="' + i + '" type="text" maxlength="10" value="' + esc(nameVal(i, s, count)) + '" placeholder="이름" aria-label="플레이어 ' + (i + 1) + ' 이름">' +
        '</div>' +
        '<small>' + (i === 0 ? '시작 플레이어' : '차례 ' + (i + 1)) + '</small>' +
        popC +
        '</div>';
    }
    var modeBtns = [['standard', '표준 A~D'], ['family', '초심자'], ['intermediate', '중급자']].map(function (m) {
      return '<button class="cs-modebtn ' + (s.mode === m[0] ? 'on' : '') + '" data-act="setup-mode" data-v="' + m[0] + '">' + m[1] + '</button>';
    }).join('');
    var cardArea = '';
    if (s.mode === 'standard') {
      /* 알파벳 칩만 — 글자 옆 긴 설명은 뺀다 */
      cardArea = ANI_KEYS.map(function (a) {
        var an = ANI[a], c = s.cards[a] || 'A';
        var chips = CARD_KEYS.map(function (k) {
          return '<button class="cs-cchip ' + (c === k ? 'on' : '') + '" data-act="setup-card" data-a="' + a + '" data-c="' + k + '" title="' + an.name + ' 카드 ' + k + '">' + k + '</button>';
        }).join('');
        return '<div class="cs-anrow">' +
          '<span class="cs-an-name"><i class="cs-an-ico" style="--ac:' + an.color + ';--acs:' + an.soft + '">' + ic(an.glyph) + '</i>' + an.name + '</span>' +
          '<div class="cs-cardchips">' + chips + '</div>' +
          '</div>';
      }).join('');
    } else {
      var vr = VAR_RULES[s.mode];
      cardArea = '<div class="cs-varbox"><div class="cs-varbox-t"><b>' + vr.name + ' 변형 카드</b><span>다섯 동물 모두 이 카드 하나로 같은 규칙을 씁니다.</span></div>' + ruleChipsHTML(vr) + '</div>';
    }
    /* 오른쪽 2×3 — 이번 판 동물 점수 카드 5장(SVG) + 서식지·야생동물 마크 안내 칸 */
    var prevCells = '';
    if (s.mode === 'standard') {
      prevCells = ANI_KEYS.map(function (a) {
        var c = s.cards[a] || 'A';
        return '<div class="cs-pcell" title="' + ANI[a].name + ' 점수 카드 ' + c + '">' + scoreCardSVG(a, c) + '</div>';
      }).join('') + legendCellHTML();
    } else {
      var vv = VAR_RULES[s.mode];
      prevCells = '<div class="cs-pcell varbig"><div class="cs-varcard"><div class="cs-varbox-t"><b>' + vv.name + ' 변형 카드</b><span>다섯 동물 모두 이 카드 하나로 같은 규칙을 씁니다.</span></div>' + ruleChipsHTML(vv) + '<div class="cs-varnote">곰·엘크·연어·매·여우 모두 무리 크기만으로 계산합니다.</div></div></div>' + legendCellHTML('wide');
    }
    return '' +
      topHeaderHTML('<span class="cs-chip">' + ic('ico-tiles') + ' 실물 타일 <b>85</b>장 · 시작 타일 <b>5</b>세트</span>') +
      '<main class="cs-set-main">' +
      '<section class="cs-set-left">' +
      '<div class="cs-card cs-block">' +
      '<div class="cs-block-h"><span class="cs-num">1</span> 인원 <small>1인 솔로 ~ 4인 패스&amp;플레이</small></div>' +
      '<div class="cs-cnt-row">' + countBtns + '</div>' +
      '</div>' +
      '<div class="cs-card cs-block">' +
      '<div class="cs-block-h"><span class="cs-num">2</span> 플레이어 이름 <small>이 차례는 ‘' + esc(nameVal(0, s, count)) + '’부터 시작해요</small></div>' +
      '<div class="cs-names">' + nameInputs + '</div>' +
      '</div>' +
      '<div class="cs-card cs-block cs-block-cards">' +
      '<div class="cs-block-h"><span class="cs-num">3</span> 동물 점수 카드' +
      '<span class="cs-spacer"></span>' +
      '<div class="cs-modebtns">' + modeBtns + '</div>' +
      '<button class="cs-btn gold mid" data-act="setup-random">' + ic('ico-shuffle') + ' 랜덤 뽑기</button>' +
      '</div>' +
      '<div class="cs-cardarea">' + cardArea + '</div>' +
      '</div>' +
      '<div class="cs-card cs-block-cor">' +
      '<div class="cs-cor-h">' +
      '<span class="cs-cor-t"><span class="cs-num">4</span> 광역 지형 보너스</span>' +
      '<button class="cs-toggle ' + (s.corridor ? 'on' : '') + '" data-act="setup-corridor" aria-pressed="' + s.corridor + '"><i></i></button>' +
      '<span class="cs-cor-hint">' + (s.corridor ? '1인: 7칸+ 지형마다 +2 · 2인: 1등 +2(동률 +1씩) · 3·4인: 1등 +3, 2등 +1' : '끄면 광역 지형 점수(최대 덩어리 + 상위권 보너스)를 0점 처리해요') + '</span>' +
      '</div>' +
      '</div>' +
      '<button class="cs-start" data-act="start"><span>게임 시작</span><small>' + count + '인 · 타일 ' + tileN + '장 · ' + (s.mode === 'standard' ? '표준 카드 ' + ANI_KEYS.map(function (a) { return s.cards[a]; }).join('·') : VAR_RULES[s.mode].name + ' 카드') + '</small>' + ic('ico-arrow') + '</button>' +
      '</section>' +
      '<aside class="cs-set-right">' +
      '<div class="cs-card cs-prevwrap">' +
      '<div class="cs-prevtitle"><b>' + ic('ico-cards') + ' 이번 판 동물 점수 카드</b><small>' + (s.mode === 'standard' ? '표준 A~D · 곰·엘크·연어·매·여우' : VAR_RULES[s.mode].name + ' 변형') + '</small></div>' +
      '<div class="cs-prevgrid">' + prevCells + '</div>' +
      '</div>' +
      '</aside>' +
      '</main>';
  }
  /* ---------- 플레이 화면 ---------- */
  function gameHTML() {
    var g = app.game;
    if (!g) return '';
    var p = g.players[g.turnIdx];
    var isSolo = g.count === 1;
    var cells = Array.from(p.board.values());
    var tokCount = cells.filter(function (c) { return c.token; }).length;
    var cands = g.step === 'tile' ? candidateCells(p.board) : [];
    var spots = g.step === 'token' ? tokenSpots(p.board, g.pendingToken) : [];
    var nextIdx = isSolo ? 0 : (g.turnIdx + 1) % g.count;
    var nextName = g.players[nextIdx].name;
    var selTile = g.sel ? g.display[g.sel.tileSlot].tile : null;

    var mirrorMode = (g.step === 'tile' || g.step === 'token') && g.sel && g.sel.free;
    var mutedTiles = g.corridor === false;
    var boardOpts = {
      candidates: cands, spots: spots,
      mode: g.step === 'tile' ? 'tile' : (g.step === 'token' ? 'token' : ''),
      pendingToken: g.pendingToken, view: app.ui.view, label: p.name + '의 서식지 판', muted: mutedTiles
    };

    var tokens = g.display.map(function (d) { return d.token; });
    var supply4Lock = (g.step === 'select' && allSame4(tokens));
    var hint = '';
    if (g.freeMode) hint = '자유 조합: 오른쪽에서 타일 1장과 토큰 1개를 따로 고르세요';
    else if (g.replMode) hint = '바꿀 토큰을 고르고 「교체 실행」을 누르세요';
    else if (supply4Lock) hint = '같은 동물 토큰 4개! 먼저 오른쪽 「4개 교체」를 눌러 주세요';
    else if (g.step === 'select') hint = '오른쪽 선택지에서 타일 + 토큰 1쌍을 고르세요' + (isSolo ? ' · 덱에서 가장 먼(아래쪽) 한 쌍은 차례 끝에 제거' : '');
    else if (g.step === 'tile') hint = '점선 칸을 누르면 타일이 놓여요 · ' + cands.length + '곳 · 60°씩 회전';
    else if (g.step === 'token') hint = ANI[g.pendingToken].name + ' 토큰을 놓을 타일을 고르세요 · ' + spots.length + '곳';
    else if (g.step === 'done') hint = isSolo ? '「차례 넘기기 ➜」를 누르면 다음 턴으로 넘어가요' : '「차례 넘기기 ➜」를 누르면 ' + nextName + '에게 패드를 넘겨요';

    var notice = g.notice ? '<div class="cs-float cs-notice ' + (g.notice.kind || 'info') + '">' + esc(g.notice.text) + '</div>' : '';

    var boardPanel = '<section class="cs-board-panel">' +
      '<div class="cs-board-head">' +
      '<span class="cs-who" style="--pc:' + p.color + '"><i class="cs-dot"></i><b>' + esc(p.name) + '</b>의 서식지</span>' +
      '<span class="cs-board-meta">타일 ' + cells.length + '칸 · 동물 ' + tokCount + '마리' + (mirrorMode ? ' · 핸드오버 없음' : '') + '</span>' +
      '<span class="cs-spacer"></span>' +
      (g.count > 1 ? '<button class="cs-btn sm" data-act="overview">' + ic('ico-eye') + ' 전체 보기</button>' : '') +
      '<button class="cs-btn sm gold" data-act="cards">' + ic('ico-cards') + ' 점수 카드</button>' +
      '<span class="cs-headpills">' + HAB_KEYS.map(function (h) { return habPill(h, 'sm'); }).join('') + '</span>' +
      '</div>' +
      '<div class="cs-board-wrap" id="csBoardWrap">' +
      boardSVG(p, boardOpts) +
      '<div class="cs-float cs-zoom"><button data-act="zoom" data-v="in" title="확대">+</button><button data-act="zoom" data-v="out" title="축소">−</button><button data-act="zoom" data-v="fit" title="맞춤">맞춤</button></div>' +
      notice +
      '<div class="cs-float cs-hint">' + esc(hint) + '</div>' +
      '</div></section>';

    /* ---- 오른쪽: 선택지 ---- */
    var t3 = threeSameInfo(tokens);
    var supply = '';
    if (supply4Lock) {
      supply = '<div class="cs-supply four"><span class="cs-supply-txt">' + ic('ico-pinecone') + '<b>같은 토큰 4개!</b> 반드시 전부 교체</span><button class="cs-btn gold sm" data-act="supply4">4개 교체</button></div>';
    } else if (t3 && !g.supply3Used && g.step === 'select' && !g.freeMode && !g.replMode) {
      supply = '<div class="cs-supply"><span class="cs-supply-txt">' + ic('ico-pinecone') + '<b>같은 토큰 3개!</b> 과잉 공급 — 무료 교체 1회</span><button class="cs-btn gold sm" data-act="supply3">3개 교체</button></div>';
    } else if (t3 && g.supply3Used) {
      supply = '<div class="cs-supply used">과잉 공급 3개 교체를 이미 사용했어요</div>';
    }
    var lockMsg = supply4Lock ? '<div class="cs-lockmsg" role="status"><b>같은 동물 토큰 4개!</b> 「4개 교체」를 누르기 전에는 선택할 수 없어요</div>' : '';

    var pairHTML = g.display.map(function (d, i) {
      if (!d.tile || !d.token) return '';
      var tile = d.tile, tok = d.token;
      var an = ANI[tok];
      var names = tile.habs.map(function (h) { return HAB[h].name; }).join(' + ');
      var anames = tile.animals.map(function (a) { return ANI[a].name; }).join(' ');
      /* 선택지에서 고른 1쌍(또는 자유 조합에서 고른 타일) → 그 칸 안에서 크게 확대 + 회전 미리보기 + 돌아가기 */
      if (g.step === 'tile' && g.sel && g.sel.tileSlot === i) {
        var tokSp = g.sel.free ? g.pendingToken : tok;
        var tokAn = ANI[tokSp];
        return '<div class="cs-pair cs-selbig on" style="--ac:' + tokAn.color + ';--acs:' + tokAn.soft + '">' +
          '<div class="cs-selbig-top">' +
          '<span class="cs-pair-no">' + (i + 1) + '</span><b>' + (g.sel.free ? '자유 조합 — 고른 타일' : '선택한 쌍') + '</b>' +
          '<span class="cs-seldeg"><small>회전</small> ' + (g.rot * 60) + '°</span>' +
          '</div>' +
          '<div class="cs-selbig-main">' +
          '<div class="cs-bigprev">' + tilePreviewLarge(tile, g.rot, mutedTiles) + '</div>' +
          '<div class="cs-bigside">' +
          tokenDisc(tokSp, 'big') +
          '<b class="cs-bighabs">' + names + '</b>' +
          '<span class="cs-bigtokname">' + tokAn.name + ' 토큰</span>' +
          '<small>타일 위 동물 · ' + anames + '</small>' +
          '</div>' +
          '</div>' +
          '<div class="cs-selbig-btns">' +
          '<button class="cs-btn primary rotbtn" data-act="rotate">' + ic('ico-rotate') + ' 60° 회전</button>' +
          '<button class="cs-btn backbtn" data-act="cancel-pick">' + ic('ico-back') + ' 선택지로 돌아가기</button>' +
          '</div>' +
          '</div>';
      }
      var picked = false, tilePicked = false, tokPicked = false, replOn = false;
      if (g.freeMode) { tilePicked = g.freeMode.tileSlot === i; tokPicked = g.freeMode.tokenSlot === i; }
      else if (g.replMode) { replOn = g.replMode.slots.indexOf(i) >= 0; }
      else if (g.sel) { picked = (g.sel.slot === i) || (g.sel.free && (g.sel.tileSlot === i || g.sel.tokenSlot === i)); }
      var cls = 'cs-pair' + (picked ? ' on' : '') + (tilePicked ? ' tpick' : '') + (tokPicked ? ' kpick' : '') + (replOn ? ' repl' : '');
      var cls2 = g.freeMode ? 'cs-pairbtn tile-btn' + (tilePicked ? ' sel' : '') : 'cs-pair-tile';
      var tokBtnCls = g.freeMode ? 'cs-pairbtn tok-btn' + (tokPicked ? ' sel' : '') : (g.replMode ? 'cs-pairbtn tok-btn replbtn' + (replOn ? ' sel' : '') : 'cs-pair-tok');
      var tileBlock = g.freeMode
        ? '<button class="' + cls2 + '" data-act="free-tile" data-v="' + i + '" aria-label="선택지 ' + (i + 1) + ' 타일 고르기">' + tileThumb(tile, 0, mutedTiles) + '</button>'
        : '<div class="' + cls2 + '">' + tileThumb(tile, 0, mutedTiles) + '</div>';
      var tokBlock = (g.freeMode || g.replMode)
        ? '<button class="' + tokBtnCls + '" data-act="' + (g.freeMode ? 'free-token' : 'repl-toggle') + '" data-v="' + i + '" aria-label="선택지 ' + (i + 1) + ' 토큰 고르기">' + tokenDisc(tok) + (replOn ? '<span class="cs-replx">✕</span>' : '') + '</button>'
        : '<div class="' + tokBtnCls + '">' + tokenDisc(tok) + '</div>';
      var pickBtn = (g.step === 'select' && !g.freeMode && !g.replMode)
        ? '<button class="cs-pair-hit' + (supply4Lock ? ' locked' : '') + '" data-act="pick" data-v="' + i + '"' + (supply4Lock ? ' disabled aria-disabled="true" title="같은 토큰 4개라 먼저 「4개 교체」가 필요해요"' : '') + ' aria-label="선택지 ' + (i + 1) + ' 고르기"></button>' : '';
      var flags = '';
      if (picked) flags += '<span class="cs-picked">' + ic('ico-check') + ' 선택됨</span>';
      if (tilePicked) flags += '<span class="cs-pickflag tile">타일 선택</span>';
      if (tokPicked) flags += '<span class="cs-pickflag tok">토큰 선택</span>';
      if (replOn) flags += '<span class="cs-pickflag repl">교체 표시</span>';
      return '<div class="' + cls + '" style="--ac:' + an.color + ';--acs:' + an.soft + '">' +
        '<span class="cs-pair-no">' + (i + 1) + '</span>' +
        tileBlock + '<span class="cs-plus">+</span>' + tokBlock +
        '<div class="cs-pair-info"><b>' + names + '</b><span>' + an.name + ' 토큰</span><small>타일 동물 · ' + anames + '</small></div>' +
        flags + pickBtn +
        '</div>';
    }).join('');

    var modeBar = '';
    if (g.freeMode) {
      var okFree = g.freeMode.tileSlot != null && g.freeMode.tokenSlot != null;
      modeBar = '<div class="cs-modebar"><span class="cs-modeinfo">' + ic('ico-pinecone') + ' 자유 조합 — 타일 ' + (g.freeMode.tileSlot != null ? '✓' : '고르세요') + ' · 토큰 ' + (g.freeMode.tokenSlot != null ? '✓' : '고르세요') + '</span>' +
        '<button class="cs-btn primary sm" data-act="free-exec" ' + (okFree ? '' : 'disabled') + '>' + ic('ico-check') + ' 가져가기 <small>솔방울 1</small></button>' +
        '<button class="cs-btn sm" data-act="free-cancel">취소</button></div>';
    } else if (g.replMode) {
      var nRepl = g.replMode.slots.length;
      modeBar = '<div class="cs-modebar"><span class="cs-modeinfo">' + ic('ico-pinecone') + ' 바꿀 토큰 <b>' + nRepl + '개</b> 선택</span>' +
        '<button class="cs-btn primary sm" data-act="repl-exec" ' + (nRepl ? '' : 'disabled') + '>' + ic('ico-check') + ' 교체 실행 <small>솔방울 1</small></button>' +
        '<button class="cs-btn sm" data-act="repl-cancel">취소</button></div>';
    }

    var canReplStart = g.step === 'select' && !g.freeMode && !g.replMode && !supply4Lock && p.pine > 0;
    var canFreeStart = g.step === 'select' && !g.freeMode && !g.replMode && !supply4Lock && p.pine > 0;
    var pineBar = g.step !== 'select' ? '' : ('<div class="cs-pinebar">' +
      '<div class="cs-pinehead">' + ic('ico-pinecone') + ' 솔방울<span class="cs-pinecnt">' + p.pine + '개</span></div>' +
      '<div class="cs-pinebtns">' +
      '<button class="cs-pbtn" data-act="repl-start" ' + (canReplStart ? '' : 'disabled') + '>' + ic('ico-shuffle') + ' 토큰 교체</button>' +
      '<button class="cs-pbtn" data-act="free-start" ' + (canFreeStart ? '' : 'disabled') + '>' + ic('ico-plus') + ' 자유 조합</button>' +
      '</div></div>');

    var actMain = '';
    if (g.step === 'done') {
      actMain = '<button class="cs-endturn" data-act="end-turn"><span class="cs-et-main">차례 넘기기 ➜</span><span class="cs-et-sub">' + (isSolo ? '다음 턴으로' : '다음 플레이어 · ' + esc(nextName)) + '</span></button>';
    } else if (g.step === 'token') {
      actMain = '<button class="cs-endturn return" data-act="return-token"><span class="cs-et-main">' + ic('ico-back') + ' 토큰 놓지 않고 돌려놓기</span><span class="cs-et-sub">놓을 타일(' + spots.length + '곳)을 누르면 바로 놓여요</span></button>';
    } else if (g.step === 'tile') {
      actMain = '<button class="cs-endturn wait" disabled><span class="cs-et-main">타일 놓기</span><span class="cs-et-sub">60° 회전 후 점선 칸을 누르세요</span></button>';
    } else if (g.freeMode) {
      actMain = '<button class="cs-endturn wait" disabled><span class="cs-et-main">자유 조합 고르는 중</span><span class="cs-et-sub">타일과 토큰을 각각 고르고 「가져가기」</span></button>';
    } else if (g.replMode) {
      actMain = '<button class="cs-endturn wait" disabled><span class="cs-et-main">토큰 교체 고르는 중</span><span class="cs-et-sub">바꿀 토큰을 고르고 「교체 실행」</span></button>';
    } else if (supply4Lock) {
      actMain = '<button class="cs-endturn wait" disabled><span class="cs-et-main">4개 교체가 먼저 필요해요</span><span class="cs-et-sub">같은 토큰이 4개라 전부 교체해야 선택할 수 있어요</span></button>';
    } else {
      actMain = '<button class="cs-endturn wait" disabled><span class="cs-et-main">선택지에서 1쌍 고르기</span><span class="cs-et-sub">타일과 토큰을 고르면 타일을 놓을 수 있어요</span></button>';
    }
    /* 모든 상황에서 항상 보이는 되돌리기 — 직전 상태로 복구 */
    var undoBtn = '<button class="cs-undo" data-act="undo" ' + (canUndo(g) ? '' : 'disabled') + '>↩ 되돌리기</button>';
    var actHTML = '<div class="cs-actrow">' + actMain + undoBtn + '</div>';

    var soloNote = isSolo ? '<div class="cs-solonote">1인 솔로 · 덱에서 가장 먼(아래쪽) 한 쌍은 차례 끝에 제거돼요</div>' : '';
    var bigPick = g.step === 'tile' && !!g.sel;

    var hasBanner = isSolo || (g.step === 'select' && (!!supply || !!lockMsg));
    var side = '<aside class="cs-side' + (hasBanner ? ' tightbar' : '') + '" style="--pcol:' + p.color + ';--pcolsoft:' + csSoft(p.color, .18) + '">' +
      '<div class="cs-side-h"><b>공용 선택지</b><span>' + (g.freeMode ? '자유 조합 — 따로따로 고르기' : g.replMode ? '바꿀 토큰 고르기' : supply4Lock ? '같은 토큰 4개 — 먼저 4개 교체' : g.step === 'select' ? (isSolo ? '4쌍 중 1쌍 · 맨 아래(덱에서 가장 먼 쪽)' : '4쌍 중 1쌍을 고르세요') : g.step === 'tile' ? '타일 놓는 중' : g.step === 'token' ? '동물 토큰 놓기' : '차례 넘기기만 남음') + '</span></div>' +
      soloNote + supply + lockMsg +
      '<div class="cs-pairs' + (bigPick ? ' tilepick' : '') + (supply4Lock ? ' locked' : '') + (hasBanner ? ' tight' : '') + '">' + pairHTML + '</div>' +
      modeBar +
      pineBar +
      actHTML +
      '<div class="cs-side-foot">' + (isSolo ? '점수는 20턴을 마친 뒤 최종 점수표에서 공개돼요.' : '점수는 모두 20턴을 마친 뒤 최종 점수표에서 한 번에 공개돼요.') + '</div>' +
      '</aside>';

    var badge = '<div class="cs-turnbadge" style="--pc:' + p.color + '"><i class="cs-dot"></i><b>' + esc(p.name) + '</b> 차례 <span class="cs-turnno">' + (p.turns + 1) + '/20턴</span><span class="cs-prog"><i style="width:' + Math.round(p.turns / 20 * 100) + '%"></i></span></div>';

    return '' +
      topHeaderHTML(
        badge +
        '<span class="cs-chip">' + ic('ico-tiles') + ' 남은 타일 <b>' + g.deck.length + '</b>장</span>' +
        '<span class="cs-chip">전체 <b>' + g.totalTurnsDone + '</b>/' + (g.count * 20) + '턴</span>'
      ) +
      '<main class="cs-play">' + boardPanel + side + '</main>';
  }

  /* ---------- 패스 화면 ---------- */
  function passHTML() {
    var g = app.game;
    var idx = g.turnIdx, p = g.players[idx];
    var prev = g.players[(idx + g.count - 1) % g.count];
    return '' +
      topHeaderHTML('<span class="cs-chip">' + ic('ico-person') + ' 패스&amp;플레이</span>') +
      '<div class="cs-pass"><div class="cs-pass-card">' +
      '<div class="cs-pass-dev">' + ic('ico-person') + '</div>' +
      '<div class="cs-pass-k">패드를 건네주세요</div>' +
      '<h2><span style="color:' + p.color + '">' + esc(p.name) + '</span> 차례로!</h2>' +
      '<p>' + esc(prev.name) + ' 차례가 끝났어요 · 남은 타일 <b>' + g.deck.length + '</b>장 · <b>' + esc(p.name) + '</b> ' + (p.turns + 1) + '/20턴</p>' +
      '<button class="cs-start" data-act="pass-ready"><span>준비됐어요, 시작</span>' + ic('ico-arrow') + '</button>' +
      '</div></div>';
  }

  /* ---------- 1인 목표 점수 테이블 ---------- */
  var SOLO_TARGETS = [[60, '시작이 좋네요!'], [70, '감 좀 잡으셨군요!'], [80, '꽤 괜찮습니다!'], [90, '훌륭합니다!'], [100, '굉장한 실력이시군요!'], [110, '대자연의 신이시여!']];
  function soloTargetHTML(total) {
    var curIdx = -1;
    SOLO_TARGETS.forEach(function (t, i) { if (total >= t[0]) curIdx = i; });
    var rows = SOLO_TARGETS.map(function (t, i) {
      var achieved = total >= t[0];
      return '<div class="cs-trow' + (achieved ? ' on' : '') + (i === curIdx ? ' cur' : '') + '"><b>' + t[0] + '+</b><span>' + t[1] + '</span>' + (i === curIdx ? '<em>현재</em>' : '') + '</div>';
    }).join('');
    return '<div class="cs-target"><div class="cs-target-h">' + ic('ico-trophy') + ' 목표 점수 <small>내 총점 ' + total + '점</small></div><div class="cs-target-grid">' + rows + '</div></div>';
  }

  /* v2.8.7: 종료 순위 통일 — 🥇 1위 · 🥈 2위 · 🥉 3위 · 4위 (5위 이상은 숫자만). 공동 1위면 둘 다 🥇 1위 */
  function csRankLabel(rank) {
    rank = parseInt(rank, 10) || 0;
    if (rank === 1) return '🥇 1위';
    if (rank === 2) return '🥈 2위';
    if (rank === 3) return '🥉 3위';
    return rank + '위';
  }

  /* ---------- 종료 · 최종 점수표 ---------- */
  function endHTML(res) {
    var g = app.game;
    var winnerNames = res.winners.map(function (i) { return res.players[i].name; });
    var top = res.players[res.winners[0]];
    var isSolo = res.count === 1;
    var winLine = isSolo
      ? '<span class="cs-win-crown">' + ic('ico-trophy') + '</span><b>솔로 결과</b> <strong>' + top.total + '점</strong>'
      : '<span class="cs-win-crown">' + ic('ico-crown') + '</span><b>' + esc(winnerNames.join(' · ')) + '</b> ' + (winnerNames.length > 1 ? '공동 우승' : '우승') + ' <strong>' + top.total + '점</strong>';
    var tieNote = '';
    if (!isSolo) {
      var sameTotal = res.players.filter(function (r) { return r.total === top.total; });
      if (sameTotal.length > 1) {
        tieNote = winnerNames.length > 1 ? ' · 총점과 남은 솔방울까지 같아 공동 우승' : ' · 총점 동점 → 남은 솔방울 많은 쪽이 우승';
      }
    }
    var cols = res.players.map(function (r, idx) {
      var aniRows = ANI_KEYS.map(function (a) {
        var an = ANI[a], ad = r.animals[a];
        return '<div class="cs-srow" title="' + esc(ad.detail) + '"><i class="cs-an-ico xs" style="--ac:' + an.color + ';--acs:' + an.soft + '">' + ic(an.glyph) + '</i><span class="cs-sn">' + an.name + '</span><span class="cs-sletter">' + esc(ad.card) + '</span><b class="cs-sp">' + ad.pts + '</b></div>';
      }).join('');
      var habRows = HAB_KEYS.map(function (h) {
        var hb = HAB[h], hd = r.corridors[h];
        return '<div class="cs-srow"><i class="cs-hab-ico xs" style="--hc:' + hb.base + ';--hcd:' + hb.dark + '">' + ic(hb.glyph) + '</i><span class="cs-sn">' + hb.name + '</span><b class="cs-shab">' + hd.largest + '칸</b>' + (r.corridorOn ? '<span class="cs-bon ' + (hd.bonus ? 'has' : '') + '">+' + hd.bonus + '</span>' : '<span class="cs-bon">—</span>') + '</div>';
      }).join('');
      var headHtml = '<button class="cs-res-head" data-act="final-board" data-v="' + idx + '" title="' + esc(r.name) + '의 최종 서식지 보드 보기">' +
        '<span class="cs-res-head1">' +
        '<span class="cs-res-rank">' + csRankLabel(r.rank) + '</span><b class="cs-res-name">' + esc(r.name) + '</b>' +
        '<span class="cs-res-see">' + ic('ico-eye') + '</span>' +
        '</span>' +
        '<span class="cs-res-head2">' +
        '<span class="cs-res-see-txt">' + ic('ico-eye') + ' 최종 보드 보기</span>' +
        '<span class="cs-res-total"><b>' + r.total + '</b>점</span>' +
        '</span>' +
        '</button>';
      var animalBlock = '<div class="cs-res-sec">야생동물 점수</div>' + aniRows + '<div class="cs-res-sub">동물 소계 <b>' + r.animalTotal + '점</b></div>';
      var habBlock = '<div class="cs-res-sec">광역 지형 ' + (r.corridorOn ? '<small>1칸=1점 · 금색=보너스</small>' : '<small>OFF (0점)</small>') + '</div>' + habRows +
        '<div class="cs-res-sub">' + (r.corridorOn ? '지형 <b>' + r.corridorLargestTotal + '점</b> + 보너스 <b>' + r.bonusTotal + '점</b>' : '광역 지형 <b>0점</b>') + '</div>';
      var pineRow = '<div class="cs-srow cs-spine">' + ic('ico-pinecone') + '<span class="cs-sn">남은 솔방울</span><b class="cs-sp">' + r.pine + '</b><span class="cs-shab">1개=1점</span></div>';
      var totalRow = '<div class="cs-res-totalrow"><span>총점</span><b>' + r.total + '</b></div>';
      if (isSolo) {
        /* v2.1 1인 전용: 좌우 두 칸으로 나눠 높이를 줄이고, 총점 하단 빈 공간에 목표 점수 테이블 */
        return '<div class="cs-res-col solo ' + (r.winner ? 'win' : '') + '" style="--pc:' + r.color + '">' +
          headHtml +
          '<div class="cs-solo-cols"><div class="cs-solo-half">' + animalBlock + '</div><div class="cs-solo-half">' + habBlock + '</div></div>' +
          pineRow + totalRow + soloTargetHTML(r.total) +
          '</div>';
      }
      return '<div class="cs-res-col ' + (r.winner ? 'win' : '') + '" style="--pc:' + r.color + '">' +
        headHtml +
        animalBlock + habBlock + pineRow + totalRow +
        '</div>';
    }).join('');

    var ruleBlocks = '';
    if (res.mode === 'standard') {
      ruleBlocks = ANI_KEYS.map(function (a) {
        var an = ANI[a], c = res.cards[a] || 'A';
        return '<div class="cs-erule" style="--ac:' + an.color + ';--acs:' + an.soft + '">' +
          '<div class="cs-erule-h"><i class="cs-an-ico xs" style="--ac:' + an.color + ';--acs:' + an.soft + '">' + ic(an.glyph) + '</i><b>' + an.name + '</b><span class="cs-letter">' + c + '</span></div>' +
          ruleChipsHTML(CARD_RULES[a][c]) + '</div>';
      }).join('');
    } else {
      var vv = VAR_RULES[res.mode];
      ruleBlocks = '<div class="cs-erule big"><div class="cs-erule-h"><i class="cs-an-ico xs" style="--ac:#3E8663;--acs:#E3F0E7">' + ic('ico-cards') + '</i><b>' + vv.name + ' 변형</b><span class="cs-letter">공통</span></div>' + ruleChipsHTML(vv) + '<div class="cs-varnote">다섯 동물 모두 무리 크기만으로 계산합니다.</div></div>' +
        ANI_KEYS.map(function (a) {
          var an = ANI[a];
          return '<div class="cs-erule mini"><div class="cs-erule-h"><i class="cs-an-ico xs" style="--ac:' + an.color + ';--acs:' + an.soft + '">' + ic(an.glyph) + '</i><b>' + an.name + '</b><span class="cs-letter">' + vv.name + '</span></div></div>';
        }).join('');
    }

    return '' +
      topHeaderHTML(
        '<span class="cs-chip">' + ic('ico-check') + ' 모두 20턴 완료</span>' +
        '<span class="cs-chip">' + ic('ico-tiles') + ' 타일 <b>' + tileCountFor(res.count) + '</b>장 사용' + (res.corridor ? '' : ' · 광역 지형 OFF') + '</span>'
      ) +
      '<main class="cs-end-main">' +
      '<section class="cs-end-left">' +
      '<div class="cs-winbar">' + winLine + '<span class="cs-wintie">' + esc(tieNote) + '</span>' +
      (isSolo ? '<button class="cs-hofbtn" data-act="hof">' + ic('ico-trophy') + ' 명예의 전당 <b>' + hofLoad().length + '</b></button>' : '') +
      '<span class="cs-win-rule">총점 → 남은 솔방울 순</span></div>' +
      '<div class="cs-res-cols" style="grid-template-columns:repeat(' + res.count + ',1fr)">' + cols + '</div>' +
      '</section>' +
      '<aside class="cs-end-right">' +
      '<div class="cs-end-rules-h">' + ic('ico-cards') + ' 이 판의 동물 점수 카드 <small>단위: 쌍·무리·마리·종류·줄·점</small></div>' +
      '<div class="cs-erules">' + ruleBlocks + '</div>' +
      '<div class="cs-end-note">점수는 보드의 타일·토큰 배치에서 게임 종료 후 자동 계산했습니다.</div>' +
      '</aside>' +
      '</main>';
  }

  /* ---------- 최종 서식지 보드 보기 모달 (점수판 이름/행 클릭) ---------- */
  function finalBoardModalHTML() {
    var g = app.game, res = app.result;
    if (!g || !res) return '';
    var idx = app.finalBoard == null ? (res.winners[0] || 0) : app.finalBoard;
    idx = clamp(idx, 0, res.players.length - 1);
    var r = res.players[idx], p = g.players[idx];
    var tokCount = 0;
    p.board.forEach(function (c) { if (c.token) tokCount += 1; });
    var tabs = res.players.map(function (x, i) {
      return '<button class="cs-fbtab ' + (i === idx ? 'on' : '') + '" style="--pc:' + x.color + '" data-act="final-board" data-v="' + i + '">' +
        '<i class="cs-dot"></i>' + esc(x.name) + ' <b>' + x.total + '점</b>' + (x.winner ? ' ' + ic('ico-crown') : '') + '</button>';
    }).join('');
    var board = boardSVG(p, { S: 46, id: 'csFinalBoardSvg', label: p.name + '의 최종 서식지 보드', view: { k: 1, tx: 0, ty: 0 }, muted: res.corridor === false });
    return '<div class="cs-modal" data-act="modal-bg"><div class="cs-modal-card finalboard" data-stop="1">' +
      '<div class="cs-modal-h"><h2>' + ic('ico-eye') + ' <span style="color:' + p.color + '">' + esc(p.name) + '</span> 최종 서식지 보드 <small>' + csRankLabel(r.rank) + ' · ' + r.total + '점</small></h2>' +
      '<button class="cs-iconbtn" data-act="modal-close" aria-label="닫기">' + ic('ico-x') + '</button></div>' +
      '<div class="cs-fbscore" style="--pc:' + r.color + '">' +
        '<div class="cs-fbs-total"><small>총점</small><b>' + r.total + '점</b><span>' + csRankLabel(r.rank) + (r.winner ? ' · 우승' : '') + '</span></div>' +
        '<div class="cs-fbs-animals">' + ANI_KEYS.map(function (a) {
          var an = ANI[a], ad = r.animals[a];
          return '<span class="cs-fbs-an" title="' + esc(ad.detail) + '"><i class="cs-an-ico xs" style="--ac:' + an.color + ';--acs:' + an.soft + '">' + ic(an.glyph) + '</i>' + an.name + ' <em>' + esc(ad.card) + '</em> <b>' + ad.pts + '점</b></span>';
        }).join('') + '</div>' +
        '<div class="cs-fbs-more"><span>동물 소계 <b>' + r.animalTotal + '</b></span>' +
          (r.corridorOn ? '<span>광역 지형 <b>' + r.corridorLargestTotal + '</b> + 보너스 <b>' + r.bonusTotal + '</b></span>' : '<span>광역 지형 <b>0</b> (OFF)</span>') +
          '<span>남은 솔방울 <b>' + r.pine + '</b></span></div>' +
      '</div>' +
      '<div class="cs-fbtabs">' + tabs + '</div>' +
      '<div class="cs-fbmap">' + board + '</div>' +
      '<div class="cs-modal-foot">타일 ' + p.board.size + '칸 · 동물 ' + tokCount + '마리 · 남은 솔방울 ' + r.pine + '개 (1개=1점) · 위 이름을 누르면 다른 플레이어 보드로 전환</div>' +
      '<div class="cs-modal-btns"><button class="cs-btn primary" data-act="modal-close">점수판으로 돌아가기</button></div>' +
      '</div></div>';
  }

  /* ---------- 모달 ---------- */
  function cardsModalHTML() {
    var g = app.game;
    var inner = '';
    if (g.mode === 'standard') {
      inner = '<div class="cs-mgrid">' + ANI_KEYS.map(function (a) {
        var c = g.cards[a] || 'A';
        return '<div class="cs-mcell">' + scoreCardSVG(a, c) + '</div>';
      }).join('') + legendCellHTML() + '</div>';
    } else {
      var vv = VAR_RULES[g.mode];
      inner = '<div class="cs-mgrid"><div class="cs-mcell varbig"><div class="cs-varcard"><div class="cs-varbox-t"><b>' + vv.name + ' 변형 카드</b><span>다섯 동물 모두 이 카드 하나로 같은 규칙을 씁니다.</span></div>' + ruleChipsHTML(vv) + '<div class="cs-varnote">곰·엘크·연어·매·여우 모두 무리 크기 규칙으로 계산합니다.</div></div></div>' + legendCellHTML('wide') + '</div>';
    }
    return '<div class="cs-modal" data-act="modal-bg"><div class="cs-modal-card cards" data-stop="1">' +
      '<div class="cs-modal-h"><h2>' + ic('ico-cards') + ' 이번 판 동물 점수 카드</h2><span class="cs-mh-sub">' + (g.mode === 'standard' ? '표준 A~D · 곰·엘크·연어·매·여우' : VAR_RULES[g.mode].name + ' 변형') + '</span><button class="cs-iconbtn" data-act="modal-close" aria-label="닫기">' + ic('ico-x') + '</button></div>' +
      '<div class="cs-modal-body">' + inner + '</div>' +
      '<div class="cs-modal-foot">동물 점수는 게임이 끝난 뒤 마지막 점수표에서 카드 규칙대로 자동 계산됩니다.</div>' +
      '</div></div>';
  }
  function overviewModalHTML() {
    var g = app.game;
    var cards = g.players.map(function (p, i) {
      return '<div class="cs-ov-card ' + (i === g.turnIdx ? 'cur' : '') + '" style="--pc:' + p.color + '">' +
        '<div class="cs-ov-h"><i class="cs-dot"></i><b>' + esc(p.name) + '</b>' + (i === g.turnIdx ? '<span class="cs-cur">지금 차례</span>' : '') + '<span class="cs-spacer"></span><span class="cs-ov-meta">타일 ' + p.board.size + '칸 · 솔방울 ' + p.pine + '</span></div>' +
        '<div class="cs-ov-map">' + miniBoardSVG(p, g.corridor === false) + '</div>' +
        '<div class="cs-ov-foot">' + p.turns + '/20턴 완료</div>' +
        '</div>';
    }).join('');
    return '<div class="cs-modal" data-act="modal-bg"><div class="cs-modal-card ov" data-stop="1">' +
      '<div class="cs-modal-h"><h2>' + ic('ico-eye') + ' 전체 보기 — 모두의 서식지</h2><button class="cs-iconbtn" data-act="modal-close" aria-label="닫기">' + ic('ico-x') + '</button></div>' +
      '<div class="cs-ov-row" style="grid-template-columns:repeat(' + g.count + ',1fr)">' + cards + '</div>' +
      '<div class="cs-modal-foot">점수는 게임이 끝난 뒤 마지막 점수표에서 한 번에 공개됩니다.</div>' +
      '<div class="cs-modal-btns"><button class="cs-btn primary" data-act="modal-close">내 서식지로 돌아가기</button></div>' +
      '</div></div>';
  }

  /* ---------- 1인 모드 명예의 전당 모달 ---------- */
  function hofModalHTML() {
    var arr = hofSort(hofLoad());
    var list = '';
    if (!arr.length) {
      list = '<div class="cs-hof-empty">아직 기록이 없어요.<br>1인 솔로 게임을 마치면 점수와 동물 점수 카드가 이 기기에 자동으로 저장됩니다.</div>';
    } else {
      list = arr.map(function (e, i) {
        var animals = (e.animals || []).map(function (a) {
          return '<span class="cs-hof-an"><b>' + a.name + '</b> <i>' + esc(a.card) + '</i> ' + a.pts + '</span>';
        }).join('');
        var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
        return '<div class="cs-hof-row' + (i === 0 ? ' top' : '') + '" data-hof-id="' + e.id + '">' +
          '<div class="cs-hof-rank">' + medal + '</div>' +
          '<div class="cs-hof-main">' +
            '<div class="cs-hof-l1"><input class="cs-hof-name" data-hof-name="' + e.id + '" maxlength="12" value="' + esc(e.name || '') + '" aria-label="플레이어 이름 (수정 가능)"><span class="cs-hof-date">' + esc(e.date || '') + '</span></div>' +
            '<div class="cs-hof-l2"><span class="cs-hof-total"><b>' + e.total + '</b>점</span>' + animals + '</div>' +
            '<div class="cs-hof-l3">동물 소계 ' + (e.animalTotal || 0) + ' · 광역 지형 ' + ((e.corridorLargestTotal || 0) + (e.bonusTotal || 0)) + (e.corridorOn === false ? ' (OFF)' : '') + ' · 남은 솔방울 ' + (e.pine || 0) + (e.mode && e.mode !== 'standard' ? ' · ' + (VAR_RULES[e.mode] ? VAR_RULES[e.mode].name : e.mode) + ' 변형' : ' · 표준 A~D') + '</div>' +
          '</div>' +
          '<button class="cs-hof-del" data-act="hof-del" data-id="' + e.id + '" title="이 기록 삭제">삭제</button>' +
        '</div>';
      }).join('');
    }
    return '<div class="cs-modal" data-act="modal-bg"><div class="cs-modal-card hof" data-stop="1">' +
      '<div class="cs-modal-h"><h2>' + ic('ico-trophy') + ' 1인 모드 명예의 전당 <small>점수 높은 순 · ' + arr.length + '개 기록</small></h2><button class="cs-iconbtn" data-act="modal-close" aria-label="닫기">' + ic('ico-x') + '</button></div>' +
      '<div class="cs-modal-body"><div class="cs-hof-list">' + list + '</div></div>' +
      '<div class="cs-modal-foot">이 기기에만 저장됩니다(localStorage 오프라인 저장) · 이름을 누르면 수정할 수 있어요 · 날짜 · 총점 · 동물 점수 카드(A~D) 기록</div>' +
      '<div class="cs-modal-btns"><button class="cs-btn primary" data-act="modal-close">닫기</button></div>' +
      '</div></div>';
  }

  function manualModalHTML() {
    var secs = MANUAL.sections.map(function (s) {
      return '<div class="cs-man-sec"><h4>' + esc(s.heading) + '</h4><ul>' + s.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
    return '<div class="cs-modal" data-act="modal-bg"><div class="cs-modal-card manual" data-stop="1">' +
      '<div class="cs-modal-h"><h2>' + ic('ico-book') + ' 캐스캐디아 규칙 요약</h2><button class="cs-iconbtn" data-act="modal-close" aria-label="닫기">' + ic('ico-x') + '</button></div>' +
      '<div class="cs-modal-body cs-man-cols">' + secs + '</div>' +
      '</div></div>';
  }

  function modalHTML() {
    if (!app.modal) return '';
    if (app.modal === 'cards') return cardsModalHTML();
    if (app.modal === 'overview') return overviewModalHTML();
    if (app.modal === 'manual') return manualModalHTML();
    if (app.modal === 'finalboard') return finalBoardModalHTML();
    if (app.modal === 'hof') return hofModalHTML();
    return '';
  }

  /* =====================================================================
     앱 상태 · 이벤트 · 마운트
     ===================================================================== */
  var app = null, root = null, opts = {};
  var ui = { pointers: new Map(), drag: null, pinch: null, suppressClick: false };
  var rootRO = null;

  function initApp() {
    app = {
      screen: 'setup',
      setup: {
        count: 3,
        names: DEFAULT_NAMES.slice(),
        custom: [false, false, false, false],
        colors: PLAYER_COLORS.slice(),
        pickColor: null,
        mode: 'standard',
        cards: { bear: 'A', elk: 'A', salmon: 'A', hawk: 'A', fox: 'A' },
        corridor: true
      },
      game: null, result: null, modal: null, finalBoard: null,
      ui: { view: { k: 1, tx: 0, ty: 0 } }
    };
    ui = { pointers: new Map(), drag: null, pinch: null, suppressClick: false };
  }
  function resetView() { if (app) app.ui.view = { k: 1, tx: 0, ty: 0 }; }
  function nameVal(i, s, count) {
    if (s.custom && s.custom[i]) return s.names[i] || '';
    return DEFAULT_NAMES[i] || ('플레이어 ' + (i + 1));
  }
  /* v2.8.1 — 플레이어 색깔 고르기 (4색은 항상 서로 다른 네 색을 한 바퀴 돌도록 유지 · 이미 쓰는 색을 고르면 서로 교체) */
  function playerColors(s) {
    if (!s.colors || s.colors.length !== 4) s.colors = PLAYER_COLORS.slice();
    return s.colors;
  }
  function setPlayerColor(i, ci) {
    if (!app || !app.setup) return false;
    var s = app.setup, cols = playerColors(s);
    if (i < 0 || i >= s.count || ci < 0 || ci >= PLAYER_COLORS.length) return false;
    var next = PLAYER_COLORS[ci], cur = cols[i];
    s.pickColor = null;
    if (next === cur) return false;
    var j = cols.indexOf(next);
    cols[i] = next;
    if (j >= 0 && j !== i) cols[j] = cur;
    return true;
  }
  function closeColorPick() {
    if (!app || !app.setup || app.setup.pickColor == null) return false;
    app.setup.pickColor = null;
    if (root) {
      var pop = root.querySelector('.cs-colorpop'); if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
      var onDots = root.querySelectorAll('.cs-colordot.on'); for (var i = 0; i < onDots.length; i++) onDots[i].classList.remove('on');
      var picks = root.querySelectorAll('.cs-namebox.pick'); for (var j = 0; j < picks.length; j++) picks[j].classList.remove('pick');
    }
    return true;
  }

  /* ---------- 1인 모드 명예의 전당 (localStorage 오프라인 저장) ---------- */
  var HOF_KEY = 'cs_solo_hof_v1';
  function hofLoad(){
    try { var raw = localStorage.getItem(HOF_KEY); var arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
  }
  function hofSave(arr){ try { localStorage.setItem(HOF_KEY, JSON.stringify(arr)); } catch (e) { } }
  function hofSort(arr){
    return arr.slice().sort(function (a, b) { return (b.total || 0) - (a.total || 0) || (b.ts || 0) - (a.ts || 0); });
  }
  function saveSoloHof(g, res){
    var r = res && res.players && res.players[0]; if (!r) return;
    var d = new Date();
    function p2(n){ return (n < 10 ? '0' : '') + n; }
    var entry = {
      id: 'h' + d.getTime() + Math.floor(Math.random() * 900 + 100),
      ts: d.getTime(),
      date: d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()),
      name: (g.players[0] && g.players[0].name) || '플레이어 1',
      total: r.total, animalTotal: r.animalTotal,
      corridorLargestTotal: r.corridorLargestTotal, bonusTotal: r.bonusTotal, corridorOn: r.corridorOn,
      pine: r.pine, mode: res.mode,
      animals: ANI_KEYS.map(function (a) { return { key: a, name: ANI[a].name, card: r.animals[a].card, pts: r.animals[a].pts }; }),
      habs: HAB_KEYS.map(function (h) { return { key: h, name: HAB[h].name, largest: r.corridors[h].largest, bonus: r.corridors[h].bonus }; })
    };
    var arr = hofLoad(); arr.push(entry); hofSave(hofSort(arr));
  }

  /* ---------- 진행 중인 게임 자동 저장 (localStorage: cs_save_v1) ----------
     홈에 갔다가 다시 들어와도 하던 그대로 이어서 하도록 전체 상태를 저장한다.
     cs_solo_hof_v1(명예의 전당)과는 별개 키. 삭제는 새 게임으로 초기화할 때만 한다. */
  var SAVE_KEY = 'cs_save_v1';
  function csClearSave(){ try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  function csPackSnap(snap){
    var players = (snap.players || []).map(function (p) {
      var entries = [];
      if (p.board && typeof p.board.forEach === 'function') p.board.forEach(function (c, k) { entries.push([k, c]); });
      return { name: p.name, color: p.color, pine: p.pine || 0, turns: p.turns || 0, starterId: p.starterId, board: entries };
    });
    return {
      count: snap.count, names: (snap.names || []).slice(), mode: snap.mode, cards: clonePlain(snap.cards), corridor: snap.corridor !== false,
      players: players, deck: (snap.deck || []).slice(), bag: clonePlain(snap.bag || {}), display: clonePlain(snap.display || []),
      turnIdx: snap.turnIdx || 0, totalTurnsDone: snap.totalTurnsDone || 0, step: snap.step || 'select',
      sel: snap.sel ? { slot: snap.sel.slot, tileSlot: snap.sel.tileSlot, tokenSlot: snap.sel.tokenSlot, free: !!snap.sel.free } : null,
      rot: snap.rot || 0, pendingToken: snap.pendingToken || null, tokenResolved: snap.tokenResolved || null,
      supply3Used: !!snap.supply3Used,
      freeMode: snap.freeMode ? { tileSlot: snap.freeMode.tileSlot, tokenSlot: snap.freeMode.tokenSlot } : null,
      replMode: snap.replMode ? { slots: (snap.replMode.slots || []).slice() } : null,
      notice: snap.notice ? { kind: snap.notice.kind, text: snap.notice.text } : null,
      overLog: (snap.overLog || []).slice()
    };
  }
  function csPackGame(g){
    var out = csPackSnap(snapshotGame(g));
    out.undo = (g.undo || []).map(csPackSnap);
    return out;
  }
  function csUnpackSnap(o){
    o = o || {};
    var g = {};
    g.count = clamp(parseInt(o.count, 10) || 3, 1, 4);
    g.names = (o.names || []).slice();
    g.mode = (o.mode === 'family' || o.mode === 'intermediate') ? o.mode : 'standard';
    g.cards = o.cards || { bear: 'A', elk: 'A', salmon: 'A', hawk: 'A', fox: 'A' };
    g.corridor = o.corridor !== false;
    g.players = (o.players || []).map(function (p) {
      var b = new Map();
      (p.board || []).forEach(function (e) { if (e && e.length === 2) b.set(e[0], e[1]); });
      return { name: p.name, color: p.color, pine: p.pine || 0, turns: p.turns || 0, starterId: p.starterId, board: b };
    });
    g.deck = o.deck || []; g.bag = o.bag || {}; g.display = o.display || [];
    g.turnIdx = o.turnIdx || 0; g.totalTurnsDone = o.totalTurnsDone || 0; g.step = o.step || 'select';
    g.sel = o.sel || null; g.rot = o.rot || 0; g.pendingToken = o.pendingToken || null; g.tokenResolved = o.tokenResolved || null;
    g.supply3Used = !!o.supply3Used; g.freeMode = o.freeMode || null; g.replMode = o.replMode || null;
    g.notice = o.notice || null; g.overLog = o.overLog || [];
    return g;
  }
  function csUnpackGame(o){
    var g = csUnpackSnap(o);
    g.undo = (o && o.undo ? o.undo : []).map(csUnpackSnap);
    return g;
  }
  function csValidGame(g){
    try {
      if (!g || !g.players || !g.players.length || g.players.length > 4) return false;
      for (var i = 0; i < g.players.length; i++) {
        var p = g.players[i];
        if (!p || !(p.board instanceof Map) || !p.board.size) return false;
      }
      if (!Array.isArray(g.deck) || !Array.isArray(g.display) || g.display.length !== 4) return false;
      for (var j = 0; j < g.display.length; j++) if (!g.display[j] || !g.display[j].tile) return false;
      if (g.turnIdx < 0 || g.turnIdx >= g.players.length) return false;
      if (['select', 'tile', 'token', 'done'].indexOf(g.step) < 0) return false;
      return true;
    } catch (e) { return false; }
  }
  function csLoadSave(){
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.game) return null;
      if (o.screen !== 'game' && o.screen !== 'pass' && o.screen !== 'end') return null;
      var g = csUnpackGame(o.game);
      if (!csValidGame(g)) return null;
      if (o.screen === 'end' && (!o.result || !o.result.players || !o.result.players.length || !o.result.winners)) return null;
      return {
        screen: o.screen, setup: o.setup || null, view: o.view || null,
        result: (o.screen === 'end') ? o.result : null,
        game: g
      };
    } catch (e) { return null; }
  }
  function csSaveNow(){
    if (!app || !app.game) return;
    if (app.screen !== 'game' && app.screen !== 'pass' && app.screen !== 'end') return;
    try {
      var payload = {
        v: 1, ts: Date.now(), screen: app.screen,
        setup: clonePlain(app.setup), view: clonePlain(app.ui.view),
        result: app.result ? clonePlain(app.result) : null,
        game: csPackGame(app.game)
      };
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(payload)); }
      catch (e1) {
        /* 저장 공간이 부족하면 undo 기록을 줄여 다시 시도 */
        payload.game.undo = (payload.game.undo || []).slice(-6);
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(payload)); }
        catch (e2) { payload.game.undo = []; localStorage.setItem(SAVE_KEY, JSON.stringify(payload)); }
      }
    } catch (e) { }
  }

  function updateCompact() {
    if (!root) return;
    var h = root.clientHeight || 0;
    root.classList.toggle('cs-compact', h > 0 && h < 676);
    root.classList.toggle('cs-tiny', h > 0 && h < 590);
    fitPrevGrid();
  }
  /* v2.8.4 — 설정 화면 2×3 점수 카드 칸을 남는 세로 공간까지 꽉 채운다.
     열 폭(cw)을 먼저 채우고 행 높이는 그리드 높이를 3등분한 값(chRaw)을 그대로 쓴다.
     그러면 카드 논리 높이 H = 300 * chRaw / cw (폭 300 논리 단위) 가 되어 위아래 여백이 사라지고,
     H 는 184~250 사이로 제한한다(아주 길쭉한 화면에서는 비율을 지키며 가운데 정렬).
     H 가 바뀌면 5장 SVG 의 viewBox·본문을 H 에 맞춰 다시 그리고, 안내 칸 배율(--lk)도 함께 맞춘다. */
  function fitPrevGrid() {
    if (!root) return;
    var grid = root.querySelector('.cs-prevgrid');
    if (!grid) return;
    var cards = grid.querySelectorAll('.cs-scard');
    if (cards.length !== 5) {
      grid.style.gridTemplateColumns = ''; grid.style.gridTemplateRows = '';
      grid.style.justifyContent = ''; grid.style.alignContent = '';
      grid.style.removeProperty('--lk');
      return;
    }
    var cs = window.getComputedStyle ? window.getComputedStyle(grid) : null;
    var rg = cs ? parseFloat(cs.rowGap) : NaN, cg = cs ? parseFloat(cs.columnGap) : NaN;
    if (!isFinite(rg)) rg = 8; if (!isFinite(cg)) cg = 8;
    var aw = grid.clientWidth, ah = grid.clientHeight;
    if (aw < 20 || ah < 20) return;
    var cwRaw = (aw - cg) / 2, chRaw = (ah - 2 * rg) / 3;
    if (cwRaw < 20 || chRaw < 20) return;
    var H = Math.max(184, Math.min(250, 300 * chRaw / cwRaw));
    var cw = Math.min(cwRaw, chRaw * 300 / H);
    var ch = cw * H / 300;
    grid.style.gridTemplateColumns = 'repeat(2,' + cw.toFixed(2) + 'px)';
    grid.style.gridTemplateRows = 'repeat(3,' + ch.toFixed(2) + 'px)';
    grid.style.justifyContent = 'center';
    grid.style.alignContent = 'center';
    /* 안내 칸(서식지·야생동물 마크 안내) 배율: 기준 칸 높이 186px = 1, 카드가 커진 만큼 아이콘·글씨도 키운다 */
    var lk = Math.max(1, Math.min(1.22, 1 + (ch - 186) / 186 * 0.9));
    grid.style.setProperty('--lk', lk.toFixed(3));
    var Hr = Math.round(H * 10) / 10;
    if (grid.getAttribute('data-h') === String(Hr)) return;
    grid.setAttribute('data-h', String(Hr));
    var cells = grid.querySelectorAll('.cs-pcell');
    for (var i = 0; i < cells.length; i++) {
      var sv = cells[i].querySelector('.cs-scard');
      if (!sv) continue;
      var an = sv.getAttribute('data-animal'), lt = sv.getAttribute('data-letter');
      sv.outerHTML = scoreCardSVG(an, lt, Hr);
    }
  }
  function render() {
    if (!root) return;
    var body = '';
    if (app.screen === 'setup') body = setupHTML();
    else if (app.screen === 'game') body = gameHTML();
    else if (app.screen === 'pass') body = passHTML();
    else if (app.screen === 'end') body = endHTML(app.result);
    root.setAttribute('data-screen', app.screen);
    root.innerHTML = '<style>' + CSS + '</style>' + defsSVG() + body + modalHTML();
    updateCompact();
    csSaveNow();
  }

  /* ---------- 설명서 연결 ---------- */
  function manualHtmlString() {
    return MANUAL.sections.map(function (s) {
      return '<h3>' + esc(s.heading) + '</h3><ul>' + s.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
    }).join('');
  }
  function doManual() {
    var payload = {
      id: 'cascadia', game: 'cascadia', title: MANUAL.title, subtitle: MANUAL.subtitle,
      sections: MANUAL.sections, text: MANUAL.text, html: manualHtmlString()
    };
    var handled = false;
    if (typeof opts.openManual === 'function') {
      try { handled = (opts.openManual(payload) !== false); } catch (e) { handled = false; }
    }
    if (!handled) { app.modal = 'manual'; render(); }
  }

  /* ---------- 게임 시작 / 차례 ---------- */
  function startNewGame() {
    var s = app.setup;
    var names = [];
    for (var i = 0; i < s.count; i++) names.push(nameVal(i, s, s.count));
    var g = createGame({ count: s.count, names: names, mode: s.mode, cards: s.cards, corridor: s.corridor, colors: playerColors(s).slice() });
    s.pickColor = null;
    app.game = g; app.result = null; app.modal = null; app.finalBoard = null; app.screen = 'game';
    resetView();
    startTurn(g);
    if (g.notice == null && g.overLog.length) { /* startTurn에서 안내 없음 */ }
    render();
  }

  function handleEndTurn() {
    var g = app.game;
    if (!g || g.step !== 'done') return;
    var r = finishTurn(g);
    if (r.ended) {
      app.result = computeScores(g);
      app.finalBoard = null;
      if (g.count === 1) saveSoloHof(g, app.result);
      app.screen = 'end'; app.modal = null; resetView(); render();
    } else if (g.count > 1) {
      /* v2.1: 「차례 넘기기」를 누르면 「준비됐어요」 중간 창 없이 바로 다음 플레이어로 전환 (v2.6: 버튼 이름 차례 넘기기 ➜ · undo는 finishTurn에서 쌓은 스냅샷으로 복귀) */
      app.screen = 'game'; app.modal = null;
      startTurn(g); resetView(); render();
    } else {
      startTurn(g); resetView(); render();
    }
  }

  function handleCell(cellAttr, kind) {
    var g = app.game;
    if (!g || !cellAttr) return;
    var p = cellAttr.split(',');
    var q = parseInt(p[0], 10), r = parseInt(p[1], 10);
    if (kind === 'cand' && g.step === 'tile') {
      if (placeTile(g, q, r)) render();
      else render();
    } else if (kind === 'token' && g.step === 'token') {
      if (placeToken(g, q, r)) render();
    }
  }

  /* 새 게임 — 호스트 콜백이 있으면 호스트에 맡기고, 없으면 설정 화면으로 초기화 */
  function handleNewGame() {
    if (app && app.screen === 'setup') { initApp(); render(); return; }
    if (typeof opts.onNewGame === 'function') {
      try { opts.onNewGame(); return; } catch (e) { /* 폴백 */ }
    }
    newGame();
  }

  /* ---------- 클릭 처리 ---------- */
  function onClick(ev) {
    if (ui.suppressClick) { ui.suppressClick = false; return; }
    if (!root) return;
    var cellEl = ev.target.closest ? ev.target.closest('[data-cell]') : null;
    if (cellEl && root.contains(cellEl)) {
      handleCell(cellEl.getAttribute('data-cell'), cellEl.getAttribute('data-kind'));
      return;
    }
    var el = ev.target.closest ? ev.target.closest('[data-act]') : null;
    var g = app.game;
    if (app.screen === 'setup' && app.setup.pickColor != null) {
      var inPop = ev.target.closest ? ev.target.closest('.cs-colorpop, .cs-colordot') : null;
      if (!inPop) closeColorPick();
    }
    if (!el || !root.contains(el)) return;
    var act = el.getAttribute('data-act');
    var v = el.getAttribute('data-v');
    g = app.game;

    if (act === 'modal-bg') { if (ev.target === el) { app.modal = null; render(); } return; }
    if (act === 'modal-close') { app.modal = null; render(); return; }
    if (act === 'noop') return;

    if (act === 'home') {
      if (typeof opts.onHome === 'function') opts.onHome();
      else { app.screen = 'setup'; app.modal = null; resetView(); render(); }
      return;
    }
    if (act === 'manual') { doManual(); return; }
    if (act === 'newgame') { handleNewGame(); return; }

    if (act === 'setup-count') { app.setup.count = clamp(parseInt(v, 10) || 3, 1, 4); app.setup.pickColor = null; render(); return; }
    if (act === 'setup-colors') {
      var pci = clamp(parseInt(v, 10) || 0, 0, app.setup.count - 1);
      app.setup.pickColor = (app.setup.pickColor === pci) ? null : pci;
      render(); return;
    }
    if (act === 'setup-color') {
      setPlayerColor(parseInt(el.getAttribute('data-p'), 10), parseInt(el.getAttribute('data-c'), 10));
      render(); return;
    }
    if (act === 'setup-mode') { app.setup.mode = (v === 'family' || v === 'intermediate') ? v : 'standard'; render(); return; }
    if (act === 'setup-card') {
      var a = el.getAttribute('data-a'), c = el.getAttribute('data-c');
      if (app.setup.mode === 'standard' && ANI_KEYS.indexOf(a) >= 0 && CARD_KEYS.indexOf(c) >= 0) { app.setup.cards[a] = c; render(); }
      return;
    }
    if (act === 'setup-random') {
      app.setup.mode = 'standard';
      ANI_KEYS.forEach(function (k) { app.setup.cards[k] = CARD_KEYS[Math.floor(Math.random() * CARD_KEYS.length)]; });
      render(); return;
    }
    if (act === 'setup-corridor') { app.setup.corridor = !app.setup.corridor; render(); return; }
    if (act === 'start') { startNewGame(); return; }
    if (act === 'restart') { csClearSave(); app.screen = 'setup'; app.game = null; app.result = null; app.modal = null; resetView(); render(); return; }

    if (act === 'overview') { if (g) { app.modal = 'overview'; render(); } return; }
    if (act === 'cards') { if (g) { app.modal = 'cards'; render(); } return; }
    if (act === 'hof') { app.modal = 'hof'; render(); return; }
    if (act === 'hof-del') {
      var delId = el.getAttribute('data-id');
      hofSave(hofLoad().filter(function (e) { return e.id !== delId; }));
      render(); return;
    }
    if (act === 'final-board') {
      if (g && app.result) {
        app.finalBoard = clamp(parseInt(v, 10) || 0, 0, g.players.length - 1);
        app.modal = 'finalboard';
        render();
      }
      return;
    }

    if (act === 'zoom') { doZoom(v); return; }

    if (!g) return;

    if (act === 'undo') { if (undoGame(g)) render(); return; }
    if (act === 'cancel-pick') { if (cancelPick(g)) render(); return; }
    if (act === 'pick') { if (choosePair(g, parseInt(v, 10))) render(); return; }
    if (act === 'supply3') { if (useSupply3(g)) render(); return; }
    if (act === 'supply4') { if (useSupply4(g)) render(); return; }
    if (act === 'rotate') { if (g.step === 'tile') { g.rot = (g.rot + 1) % 6; render(); } return; }
    if (act === 'return-token') { if (returnToken(g)) render(); return; }
    if (act === 'end-turn') { handleEndTurn(); return; }
    if (act === 'pass-ready') { app.screen = 'game'; resetView(); startTurn(g); render(); return; }

    if (act === 'repl-start') {
      if (g.step === 'select' && !g.freeMode && !fourSameNow(g) && g.players[g.turnIdx].pine > 0) {
        g.replMode = { slots: [] };
        g.notice = { kind: 'info', text: '바꿀 동물 토큰을 고르세요 (여러 개 가능). 고른 뒤 「교체 실행」을 누르세요.' };
        render();
      }
      return;
    }
    if (act === 'repl-toggle') { if (toggleReplSlot(g, parseInt(v, 10))) render(); return; }
    if (act === 'repl-exec') { if (executeRepl(g)) render(); return; }
    if (act === 'repl-cancel') { cancelRepl(g); g.notice = null; render(); return; }

    if (act === 'free-start') { if (startFreeMode(g)) render(); return; }
    if (act === 'free-tile') { if (pickFreeTile(g, parseInt(v, 10))) render(); return; }
    if (act === 'free-token') { if (pickFreeToken(g, parseInt(v, 10))) render(); return; }
    if (act === 'free-exec') { if (confirmFreeMode(g)) render(); return; }
    if (act === 'free-cancel') { cancelFreeMode(g); g.notice = null; render(); return; }
  }

  function onInput(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-hof-name')) {
      var hid = t.getAttribute('data-hof-name');
      var arr = hofLoad();
      var hit = false;
      arr.forEach(function (e) { if (e.id === hid) { e.name = t.value; hit = true; } });
      if (hit) hofSave(arr);
      return;
    }
    if (t.getAttribute('data-name') != null) {
      var i = parseInt(t.getAttribute('data-name'), 10);
      if (i >= 0 && i < 4) {
        app.setup.names[i] = t.value;
        app.setup.custom[i] = true;
      }
    }
  }

  /* ---------- 핀치 줌 / 드래그 ---------- */
  function getPZ() { return root ? root.querySelector('#csPZ') : null; }
  function getBoardSvg() { return root ? root.querySelector('#csBoardSvg') : null; }
  function applyView() {
    var el = getPZ();
    if (el) el.setAttribute('transform', 'translate(' + app.ui.view.tx.toFixed(2) + ' ' + app.ui.view.ty.toFixed(2) + ') scale(' + app.ui.view.k.toFixed(3) + ')');
  }
  function clientToSvg(svg, cx, cy) {
    var ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    var pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
    var p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }
  function zoomAt(svg, cx, cy, factor) {
    var v = app.ui.view;
    var k = clamp(v.k * factor, 0.5, 4);
    var p = clientToSvg(svg, cx, cy);
    var tx = p.x - (p.x - v.tx) * (k / v.k);
    var ty = p.y - (p.y - v.ty) * (k / v.k);
    app.ui.view = { k: k, tx: tx, ty: ty };
    applyView();
  }
  function doZoom(dir) {
    if (app.screen !== 'game') return;
    if (dir === 'fit') { resetView(); applyView(); return; }
    var svg = getBoardSvg();
    if (!svg) return;
    var rc = svg.getBoundingClientRect();
    zoomAt(svg, rc.left + rc.width / 2, rc.top + rc.height / 2, dir === 'in' ? 1.22 : 1 / 1.22);
  }
  function onWheel(ev) {
    if (!root || app.screen !== 'game' || app.modal) return;
    var svg = ev.target.closest ? ev.target.closest('#csBoardSvg') : null;
    if (!svg) return;
    ev.preventDefault();
    var factor = ev.deltaY < 0 ? 1.14 : 1 / 1.14;
    zoomAt(svg, ev.clientX, ev.clientY, factor);
  }
  function onPointerDown(ev) {
    if (!root || app.screen !== 'game' || app.modal) return;
    var svg = ev.target.closest ? ev.target.closest('#csBoardSvg') : null;
    if (!svg) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    ui.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (ui.pointers.size === 1) {
      ui.drag = {
        moved: false,
        startClient: { x: ev.clientX, y: ev.clientY },
        startSvg: clientToSvg(svg, ev.clientX, ev.clientY),
        view0: { k: app.ui.view.k, tx: app.ui.view.tx, ty: app.ui.view.ty },
        svg: svg
      };
      ui.pinch = null;
    } else if (ui.pointers.size === 2) {
      var pts = Array.from(ui.pointers.values());
      var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      ui.pinch = {
        dist: dist, midSvg: clientToSvg(svg, mid.x, mid.y),
        view0: { k: app.ui.view.k, tx: app.ui.view.tx, ty: app.ui.view.ty }
      };
      ui.drag = null;
      ui.suppressClick = true;
    }
  }
  function onPointerMove(ev) {
    if (!root || !ui.pointers.has(ev.pointerId)) return;
    var p = ui.pointers.get(ev.pointerId);
    p.x = ev.clientX; p.y = ev.clientY;
    if (ui.pinch && ui.pointers.size >= 2) {
      var svg = getBoardSvg();
      if (!svg) return;
      var pts = Array.from(ui.pointers.values());
      var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      var k = clamp(ui.pinch.view0.k * (dist / ui.pinch.dist), 0.5, 4);
      var ms = clientToSvg(svg, mid.x, mid.y), m0 = ui.pinch.midSvg;
      var tx = ms.x - (m0.x - ui.pinch.view0.tx) * (k / ui.pinch.view0.k);
      var ty = ms.y - (m0.y - ui.pinch.view0.ty) * (k / ui.pinch.view0.k);
      app.ui.view = { k: k, tx: tx, ty: ty };
      applyView();
      ui.suppressClick = true;
      if (ev.cancelable) ev.preventDefault();
      return;
    }
    if (ui.drag) {
      var dx = ev.clientX - ui.drag.startClient.x, dy = ev.clientY - ui.drag.startClient.y;
      if (Math.hypot(dx, dy) > 6) ui.drag.moved = true;
      if (ui.drag.moved) {
        var svg2 = ui.drag.svg || getBoardSvg();
        if (!svg2) return;
        var cur = clientToSvg(svg2, ev.clientX, ev.clientY);
        app.ui.view = {
          k: ui.drag.view0.k,
          tx: ui.drag.view0.tx + (cur.x - ui.drag.startSvg.x),
          ty: ui.drag.view0.ty + (cur.y - ui.drag.startSvg.y)
        };
        applyView();
      }
    }
  }
  function onPointerUp(ev) {
    if (!ui.pointers.has(ev.pointerId)) return;
    ui.pointers.delete(ev.pointerId);
    if (ui.drag && ui.drag.moved) {
      ui.suppressClick = true;
      setTimeout(function () { ui.suppressClick = false; }, 120);
    }
    if (ui.pointers.size === 0) { ui.drag = null; ui.pinch = null; }
    else if (ui.pointers.size === 1) { ui.pinch = null; ui.drag = null; ui.suppressClick = true; setTimeout(function () { ui.suppressClick = false; }, 120); }
  }

  /* =====================================================================
     마운트 · 공개 API
     ===================================================================== */
  function mount(container, options) {
    if (!container) throw new Error('BG_GAMES.cascadia.mount: container가 필요합니다');
    if (root && root.parentNode) {
      try { root.parentNode.removeChild(root); } catch (e) { /* noop */ }
    }
    opts = options || {};
    initApp();
    root = document.createElement('div');
    root.className = 'cs-root';
    root.setAttribute('data-screen', 'setup');
    container.innerHTML = '';
    container.appendChild(root);
    /* cs_save_v1에 진행 중인 게임이 있으면 설정 화면 대신 하던 플레이 화면 그대로 복원 */
    var restored = csLoadSave();
    if (restored) {
      var sv = restored.setup;
      if (sv) {
        try {
          if (typeof sv.count === 'number') app.setup.count = clamp(parseInt(sv.count, 10) || 3, 1, 4);
          if (Array.isArray(sv.names)) for (var si = 0; si < 4; si++) if (typeof sv.names[si] === 'string') app.setup.names[si] = sv.names[si];
          if (Array.isArray(sv.custom)) for (var ci = 0; ci < 4; ci++) app.setup.custom[ci] = !!sv.custom[ci];
          if (Array.isArray(sv.colors) && sv.colors.length === 4) {
            var colsSave = [], colsSeen = {};
            for (var ck = 0; ck < 4; ck++) {
              var cv = String(sv.colors[ck] || '').toUpperCase();
              if (PLAYER_COLORS.indexOf(cv) < 0 || colsSeen[cv]) { colsSave = null; break; }
              colsSeen[cv] = 1; colsSave.push(cv);
            }
            if (colsSave) app.setup.colors = colsSave;
          }
          app.setup.pickColor = null;
          if (sv.mode === 'standard' || sv.mode === 'family' || sv.mode === 'intermediate') app.setup.mode = sv.mode;
          if (sv.cards && typeof sv.cards === 'object') ANI_KEYS.forEach(function (a) { if (CARD_KEYS.indexOf(sv.cards[a]) >= 0) app.setup.cards[a] = sv.cards[a]; });
          if (typeof sv.corridor === 'boolean') app.setup.corridor = sv.corridor;
        } catch (e0) { }
      }
      if (restored.view && typeof restored.view.k === 'number') {
        app.ui.view = { k: restored.view.k, tx: restored.view.tx || 0, ty: restored.view.ty || 0 };
      }
      app.game = restored.game;
      app.result = restored.result || null;
      app.finalBoard = null;
      app.modal = null;
      app.screen = restored.screen;
    }
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('resize', updateCompact);
    if (rootRO) { try { rootRO.disconnect(); } catch (e) {} rootRO = null; }
    if (typeof ResizeObserver !== 'undefined') {
      rootRO = new ResizeObserver(updateCompact);
      rootRO.observe(root);
    }
    render();
    return {
      destroy: function () {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('resize', updateCompact);
        if (rootRO) { try { rootRO.disconnect(); } catch (e) {} rootRO = null; }
        if (root && root.parentNode) root.parentNode.removeChild(root);
        root = null;
      },
      getState: function () { return app; }
    };
  }

  function newGame() {
    csClearSave();
    if (!app || !root) return;
    app.screen = 'setup'; app.game = null; app.result = null; app.modal = null; app.finalBoard = null;
    resetView(); updateCompact(); render();
  }

  BG.cascadia = {
    id: 'cascadia',
    title: '캐스캐디아',
    mount: mount,
    newGame: newGame,
    manual: MANUAL,
    __test: {
      getApp: function () { return app; },
      getGame: function () { return app ? app.game : null; },
      render: function () { render(); },
      startTurn: function () { if (app && app.game) startTurn(app.game); },
      choosePair: choosePair,
      cancelPick: cancelPick,
      undoGame: undoGame,
      canUndo: canUndo,
      placeTile: placeTile,
      placeToken: placeToken,
      returnToken: returnToken,
      finishTurn: finishTurn,
      useSupply3: useSupply3,
      useSupply4: useSupply4,
      fourSameNow: fourSameNow,
      toggleReplSlot: toggleReplSlot,
      executeRepl: executeRepl,
      startFreeMode: startFreeMode,
      pickFreeTile: pickFreeTile,
      pickFreeToken: pickFreeToken,
      confirmFreeMode: confirmFreeMode,
      computeScores: computeScores,
      scoreAnimal: scoreAnimal,
      corridorLargest: corridorLargest,
      corridorBonuses: corridorBonuses,
      candidateCells: candidateCells,
      tokenSpots: tokenSpots,
      edgeHab: edgeHab,
      makeGame: createGame,
      forceTokens: function (tokens) {
        if (!app || !app.game) return;
        for (var i = 0; i < 4; i++) app.game.display[i].token = tokens[i];
        render();
      },
      endNow: function () {
        if (!app || !app.game) return;
        app.result = computeScores(app.game);
        app.screen = 'end'; app.modal = null; resetView(); render();
      },
      setDeckEmpty: function () { if (app && app.game) app.game.deck = []; },
      allTiles: ALL_TILES,
      starters: STARTERS,
      HAB: HAB, ANI: ANI, CARD_RULES: CARD_RULES, VAR_RULES: VAR_RULES,
      scoreCardSVG: scoreCardSVG
    }
  };

  /* =====================================================================
     스타일 (전부 .cs-root 아래로 스코프)
     ===================================================================== */
  var CSS = '' +
    '.cs-root{position:relative;width:100%;height:100%;min-height:0;box-sizing:border-box;overflow:hidden;color:#263A2F;' +
    'font-family:"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;font-size:12.5px;line-height:1.35;' +
    'background:radial-gradient(circle at 10% 6%,#FBF7EA 0,rgba(251,247,234,0) 46%),radial-gradient(circle at 94% 96%,#E7F0E4 0,rgba(231,240,228,0) 42%),#F4EEDF;' +
    'user-select:none;-webkit-user-select:none;}' +
    '.cs-root *{box-sizing:border-box;}' +
    '.cs-root button{font-family:inherit;cursor:pointer;}' +
    '.cs-root button:disabled{cursor:default;}' +
    '.cs-defs{position:absolute;width:0;height:0;overflow:hidden;}' +
    '.cs-ic{width:1em;height:1em;display:inline-block;vertical-align:-0.14em;flex:none;}' +
    '.cs-spacer{flex:1 1 auto;}' +

    /* 공통 상단 바 */
    '.cs-top{height:44px;display:flex;align-items:center;gap:7px;padding:0 12px;flex:none;}' +
    '.cs-brand{display:flex;align-items:center;gap:6px;font-weight:800;font-size:16.5px;letter-spacing:-.02em;white-space:nowrap;}' +
    '.cs-brand small{font-weight:700;color:#6B7C70;font-size:10.5px;background:#FFFBF0;border:1px solid #DCD4BF;border-radius:999px;padding:1px 8px;}' +
    '.cs-logo{width:24px;height:24px;}' +
    '.cs-iconbtn{width:29px;height:29px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:#FFFDF7;border:1px solid #D9D1BD;font-size:15px;flex:none;}' +
    '.cs-homebtn{display:inline-flex;align-items:center;justify-content:center;height:31px;padding:0 12px;border-radius:10px;background:#FFFDF7;border:1.5px solid #D9D1BD;font-weight:800;font-size:13.5px;color:#33493C;white-space:nowrap;flex:none;box-shadow:0 1px 0 #E3DCC9;}' +
    '.cs-homebtn:active{transform:translateY(1px);box-shadow:none;}' +
    '.cs-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:29px;padding:0 10px;border-radius:9px;background:#FFFDF7;border:1px solid #D9D1BD;font-weight:700;font-size:12px;color:#33493C;white-space:nowrap;}' +
    '.cs-btn.sm{height:26px;padding:0 8px;font-size:11.5px;}' +
    '.cs-btn small{font-weight:600;font-size:10.5px;opacity:.8;}' +
    '.cs-btn:hover:not(:disabled):not(.primary):not(.gold){background:#FFFFFF;}' +
    '.cs-btn.primary:hover:not(:disabled){filter:brightness(1.06);}' +
    '.cs-btn.gold:hover:not(:disabled){filter:brightness(1.03);}' +
    '.cs-btn:disabled{opacity:.42;}' +
    '.cs-btn.ghost{background:rgba(255,253,247,.6);}' +
    '.cs-btn.primary{background:#3E8663;color:#FFFDF4;border-color:#2F6C4E;}' +
    '.cs-btn.gold{background:#F6E3B4;border-color:#D9B25C;color:#6A4B10;}' +
    '.cs-headpills{display:inline-flex;align-items:center;gap:3px;}' +
    '.cs-chip{display:inline-flex;align-items:center;gap:4px;height:27px;padding:0 9px;border-radius:999px;background:#FFFDF7;border:1px solid #DDD5C1;font-size:11.5px;font-weight:700;color:#3F5447;white-space:nowrap;}' +
    '.cs-chip b{font-weight:800;}' +
    '.cs-chip.pine{background:#FBF0D3;border-color:#E2C376;color:#6E4E12;}' +
    '.cs-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--pc,#3E8663);flex:none;}' +
    '.cs-turnbadge{display:inline-flex;align-items:center;gap:5px;height:29px;padding:0 10px;border-radius:999px;background:#FFF4EF;border:1.5px solid color-mix(in srgb,var(--pc,#C8553D) 35%,#E6D5CC);font-size:12px;font-weight:700;color:#4A332A;white-space:nowrap;}' +
    '.cs-turnbadge b{font-weight:800;}' +
    '.cs-turnno{font-weight:800;color:#7A4A3A;margin-left:1px;}' +
    '.cs-prog{width:44px;height:5px;border-radius:999px;background:#EADFD5;overflow:hidden;display:inline-block;}' +
    '.cs-prog i{display:block;height:100%;background:var(--pc,#C8553D);border-radius:999px;}' +

    /* ===== 설정 화면 ===== */
    '.cs-set-main{position:absolute;left:0;right:0;top:44px;bottom:0;padding:2px 14px 12px;display:grid;grid-template-columns:746px minmax(0,1fr);gap:14px;min-height:0;}' +
    '.cs-set-left{display:flex;flex-direction:column;gap:8px;min-height:0;}' +
    '.cs-card{background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.04);}' +
    '.cs-block{padding:9px 13px 10px;}' +
    '.cs-block-h{display:flex;align-items:center;gap:7px;font-weight:800;font-size:14.5px;color:#2B4436;margin-bottom:6px;white-space:nowrap;}' +
    '.cs-block-h small{font-weight:600;color:#73857A;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-num{width:20px;height:20px;border-radius:50%;background:#3E8663;color:#FFF;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:800;flex:none;}' +
    '.cs-cnt-row{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;}' +
    '.cs-cntbtn{display:flex;flex-direction:column;align-items:center;gap:2px;padding:7px 4px 6px;border-radius:12px;border:1.5px solid #DDD5C1;background:#FFFDF7;}' +
    '.cs-cntbtn b{font-size:15px;font-weight:800;color:#33493C;}' +
    '.cs-cntbtn small{font-size:11px;color:#7B8B80;font-weight:700;}' +
    '.cs-cntbtn.on{border-color:#3E8663;background:#E7F2EA;}' +
    '.cs-cntbtn.on b{color:#245A3F;}' +
    '.cs-names{display:flex;gap:9px;}' +
    '.cs-namebox{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;border:1.5px solid #DDD5C1;border-radius:10px;padding:3px 8px;background:#FFFEFA;}' +
    '.cs-namedot{width:8px;height:8px;border-radius:50%;flex:none;}' +
    '.cs-namebox input{flex:1 1 auto;min-width:0;width:100%;border:none;outline:none;background:transparent;font-family:inherit;font-size:14px;font-weight:700;color:#2D4236;padding:4px 0;}' +
    '.cs-namebox small{font-size:10.2px;color:#84948A;font-weight:600;white-space:nowrap;}' +
    '.cs-modebtns{display:inline-flex;background:#F1EBDD;border-radius:10px;padding:3px;gap:3px;}' +
    '.cs-modebtn{height:26px;padding:0 10px;border-radius:8px;font-size:12px;font-weight:700;color:#6E7C71;background:transparent;border:none;}' +
    '.cs-modebtn.on{background:#FFFDF7;color:#245A3F;box-shadow:0 1px 2px rgba(60,50,20,.16);}' +
    '.cs-cardarea{display:flex;flex-direction:column;gap:5px;}' +
    '.cs-anrow{display:flex;align-items:center;gap:9px;height:38px;padding:0 6px;border-radius:10px;background:#FBF8EE;border:1px solid #EEE7D6;}' +
    '.cs-an-name{display:inline-flex;align-items:center;gap:5px;width:72px;font-weight:800;font-size:13.5px;color:#2E4438;flex:none;}' +
    '.cs-an-ico{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--acs,#EEE);color:var(--ac,#555);font-size:15px;flex:none;border:1.5px solid var(--ac,#888);}' +
    '.cs-an-ico.xs{width:17px;height:17px;font-size:11px;border-width:1.3px;}' +
    '.cs-hab-ico.xs{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:5px;background:var(--hc,#CCC);color:#FFFDF4;font-size:11px;flex:none;}' +
    '.cs-cardchips{display:inline-flex;gap:4px;flex:none;}' +
    '.cs-cchip{width:28px;height:28px;border-radius:8px;border:1.5px solid #D8D0BC;background:#FFFDF7;font-weight:800;font-size:13px;color:#6B7B70;}' +
    '.cs-cchip.on{background:#3E8663;border-color:#2F6C4E;color:#FFFDF4;}' +
    '.cs-rulemini{flex:1 1 auto;min-width:0;font-size:12px;color:#5D6F63;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-varbox{padding:4px 6px;border-radius:9px;background:#FBF8EE;border:1px solid #EEE7D6;}' +
    '.cs-varbox-t{display:flex;gap:7px;align-items:baseline;margin-bottom:2px;}' +
    '.cs-varbox-t b{font-size:12px;color:#245A3F;}' +
    '.cs-varbox-t span{font-size:10.5px;color:#73857A;}' +
    '.cs-block-cor .cs-block-h{margin-bottom:0;}' +
    '.cs-toggle{display:inline-flex;align-items:center;gap:4px;width:56px;height:25px;border-radius:999px;background:#DAD3C2;padding:2px;font-size:10px;font-weight:800;color:#6B6A5E;flex:none;}' +
    '.cs-toggle i{width:21px;height:21px;border-radius:50%;background:#FFFDF7;display:block;}' +
    '.cs-toggle span{display:none;}' +
    '.cs-toggle.on{background:#3E8663;}' +
    '.cs-toggle.on i{transform:translateX(30px);}' +
    '.cs-start{display:flex;align-items:center;justify-content:center;gap:11px;height:56px;border-radius:16px;background:linear-gradient(180deg,#48926D,#37785A);color:#FFFDF4;font-weight:800;box-shadow:0 3px 0 #285B43,0 5px 12px rgba(40,80,55,.25);flex:none;}' +
    '.cs-start span{font-size:19px;letter-spacing:-.01em;}' +
    '.cs-start small{font-size:12px;font-weight:700;opacity:.88;}' +
    '.cs-start .cs-ic{font-size:22px;}' +
    '.cs-start:hover{filter:brightness(1.04);}' +
    '.cs-set-right{display:flex;flex-direction:column;gap:9px;min-height:0;}' +
    '.cs-prevwrap{padding:9px 12px 10px;display:flex;flex-direction:column;gap:7px;min-height:0;}' +
    '.cs-prevtitle{display:flex;align-items:baseline;gap:6px;}' +
    '.cs-prevtitle b{font-size:14.5px;color:#2B4436;}' +
    '.cs-prevtitle small{font-size:11.5px;color:#7B8B80;font-weight:600;}' +
    '.cs-prevlist{display:flex;flex-direction:column;gap:6px;}' +
    '.cs-prevcard{padding:5px 8px 6px;border-radius:10px;background:#FBF8EE;border:1px solid #EEE7D6;}' +
    '.cs-prev-h{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:#2E4438;margin-bottom:2px;}' +
    '.cs-letter{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:19px;padding:0 5px;border-radius:6px;background:#3E8663;color:#FFFDF4;font-size:11px;font-weight:800;margin-left:2px;}' +
    '.cs-rulechips{display:flex;flex-wrap:wrap;align-items:center;gap:4px 5px;font-size:12px;line-height:1.3;}' +
    '.cs-rulechips .cs-lead{font-weight:800;color:#3D5245;margin-right:2px;}' +
    '.cs-rc{display:inline-flex;align-items:center;gap:3px;padding:1px 6px 1px 4px;border-radius:999px;background:#FFFDF7;border:1px solid #E0D8C4;font-size:11.2px;white-space:nowrap;}' +
    '.cs-rc .k{color:#6A7A6F;font-weight:700;}' +
    '.cs-rc .v{color:#245A3F;font-weight:800;}' +
    '.cs-rnote{font-size:10.8px;color:#8C6A2A;font-weight:700;}' +
    '.cs-rulechips.sm{font-size:11.2px;gap:3px 4px;}' +
    '.cs-rulechips.sm .cs-rc{font-size:10.6px;padding:1px 5px 1px 3px;}' +
    '.cs-varnote{font-size:11.5px;color:#6B7C70;margin-top:4px;font-weight:600;}' +
    '.cs-legend{padding:9px 12px 10px;display:flex;flex-direction:column;gap:7px;}' +
    '.cs-legend-row{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:12px;color:#3D5245;}' +
    '.cs-legend-row b{width:82px;font-size:12px;color:#2B4436;flex:none;}' +
    '.cs-habpill{display:inline-flex;align-items:center;gap:3px;padding:2px 7px 2px 3px;border-radius:999px;background:var(--hcl,#EEE);border:1px solid color-mix(in srgb,var(--hc,#999) 55%,#FFF);font-size:11.5px;font-weight:800;color:var(--hcd,#333);white-space:nowrap;}' +
    '.cs-habpill i{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:var(--hc,#999);color:#FFFDF4;font-size:11px;}' +
    '.cs-habpill.sm{font-size:10px;padding:0 5px 0 2px;gap:2px;}' +
    '.cs-habpill.sm i{width:15px;height:15px;font-size:9.5px;}' +
    '.cs-anipill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 3px;border-radius:999px;background:var(--acs,#EEE);border:1px solid color-mix(in srgb,var(--ac,#999) 50%,#FFF);font-size:11.5px;font-weight:800;color:#3B3B33;white-space:nowrap;}' +
    '.cs-anipill.sm{font-size:10px;}' +
    '.cs-legend-note{font-size:11px;color:#7B8B80;font-weight:600;line-height:1.4;}' +

    /* ===== 플레이 화면 ===== */
    '.cs-top-game{gap:6px;}' +
    '.cs-play{position:absolute;left:0;right:0;top:44px;bottom:0;padding:2px 12px 10px;display:grid;grid-template-columns:minmax(0,1fr) 362px;gap:10px;min-height:0;}' +
    '.cs-board-panel{background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:16px;display:flex;flex-direction:column;min-height:0;overflow:hidden;box-shadow:0 2px 0 rgba(70,60,30,.04);}' +
    '.cs-board-head{display:flex;align-items:center;gap:7px;padding:6px 10px 4px 12px;flex:none;}' +
    '.cs-who{display:inline-flex;align-items:center;gap:5px;font-size:13.5px;font-weight:700;color:#2B4436;}' +
    '.cs-who b{font-weight:800;}' +
    '.cs-board-meta{font-size:11px;color:#73857A;font-weight:600;}' +
    '.cs-board-wrap{position:relative;flex:1 1 auto;min-height:0;margin:0 8px 8px;border-radius:12px;overflow:hidden;touch-action:none;' +
    'background:radial-gradient(circle at 22% 12%,rgba(255,255,255,.9),rgba(255,255,255,0) 44%),repeating-linear-gradient(0deg,rgba(62,134,99,.04) 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,rgba(62,134,99,.04) 0 1px,transparent 1px 28px),#ECF2E6;' +
    'border:1px solid #D9E3D2;}' +
    '.cs-board-svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;}' +
    '.cs-tile-cell{pointer-events:none;}' +
    '.cs-hit{pointer-events:all;cursor:pointer;}' +
    '.cs-hit-cand:hover{fill:rgba(62,134,99,.15);}' +
    '.cs-cand{pointer-events:none;}' +
    /* v2.2: 반짝임 애니메이션 제거 — 선명한 고정 점선 링 */
    '.cs-spot-ring{pointer-events:none;}' +
    '.cs-float{position:absolute;}' +
    '.cs-zoom{right:10px;top:10px;display:flex;gap:4px;z-index:6;}' +
    '.cs-zoom button{height:27px;min-width:28px;padding:0 7px;border-radius:8px;background:#FFFDF7;border:1.5px solid #D5CDB9;font-weight:800;font-size:13px;color:#3C5345;box-shadow:0 1px 0 rgba(50,40,20,.06);}' +
    '.cs-zoom button:last-child{font-size:10.5px;}' +
    '.cs-rot{right:10px;top:45px;display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:12px;background:#FFFDF7;border:1.5px solid #D9C98E;box-shadow:0 3px 10px rgba(90,70,20,.14);z-index:6;}' +
    '.cs-rot-thumb{width:44px;height:44px;flex:none;}' +
    '.cs-preview{width:100%;height:100%;display:block;}' +
    '.cs-rot-txt{display:flex;flex-direction:column;line-height:1.15;}' +
    '.cs-rot-txt small{font-size:9.5px;color:#7B8B80;font-weight:700;}' +
    '.cs-rot-txt b{font-size:14px;color:#6A4B10;font-weight:800;}' +
    '.cs-notice{left:50%;top:10px;transform:translateX(-50%);max-width:72%;padding:5px 11px;border-radius:999px;background:#FFFDF7;border:1.5px solid #CFDCCB;font-size:11.5px;font-weight:700;color:#33513F;box-shadow:0 2px 8px rgba(50,70,45,.12);z-index:5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-notice.gold{background:#FBF0D3;border-color:#E2C376;color:#6E4E12;}' +
    '.cs-notice.warn{background:#FBE7E1;border-color:#E4B5A8;color:#96402F;}' +
    '.cs-hint{left:10px;bottom:10px;padding:4px 9px;border-radius:999px;background:rgba(255,253,247,.9);border:1px solid #D9D1BD;font-size:10.5px;font-weight:700;color:#53675B;z-index:4;max-width:64%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    /* v2.8.3 — 현재 영역/강조 테두리는 한 줄 실선만(바깥 0 0 0 링 제거) */
    '.cs-side{background:#FFFDF7;border:2.5px solid var(--pcol,#3E8663);border-radius:16px;padding:9px 11px 9px;display:flex;flex-direction:column;gap:5px;min-height:0;overflow:hidden;box-shadow:0 3px 10px rgba(50,70,45,.12);}' +
    '.cs-side-h{display:flex;align-items:baseline;gap:6px;flex:none;}' +
    '.cs-side-h b{font-size:15px;font-weight:800;color:#2B4436;}' +
    '.cs-side-h span{font-size:11.5px;color:#73857A;font-weight:600;}' +
    '.cs-solonote{font-size:10.4px;color:#7B8B80;font-weight:600;background:#F7F3E7;border-radius:7px;padding:2px 7px;flex:none;}' +
    '.cs-supply{display:flex;align-items:center;gap:6px;padding:4px 4px 4px 8px;border-radius:10px;background:#FBF0D3;border:1.5px solid #E2C376;flex:none;min-width:0;}' +
    '.cs-supply-txt{flex:1 1 auto;min-width:0;font-size:11px;font-weight:700;color:#6E4E12;display:inline-flex;align-items:center;gap:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-supply-txt b{font-weight:800;flex:none;}' +
    '.cs-supply .cs-btn{height:26px;padding:0 9px;font-size:11.5px;flex:none;}' +
    '.cs-supply.used{padding:3px 8px;font-size:10px;font-weight:700;color:#7B6A45;background:#F5EFDF;border-color:#E0D6BE;}' +
    '.cs-supply.four{background:linear-gradient(180deg,#FFD9C4,#FFB08F);border-color:#D9582A;}' +
    '.cs-supply.four .cs-btn{background:linear-gradient(180deg,#FF7A3D,#E04E12);border-color:#A63A0C;box-shadow:0 2px 0 #A63A0C;}' +
    '.cs-lockmsg{flex:none;display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9px;background:#FDEDE6;border:1.5px solid #E0A38B;color:#8E2F16;font-size:11px;font-weight:700;line-height:1.3;white-space:normal;word-break:keep-all;}' +
    '.cs-lockmsg b{font-weight:800;color:#B03A00;}' +
    '.cs-pairs.locked .cs-pair-hit{cursor:not-allowed;}' +
    '.cs-pair-hit:disabled{cursor:not-allowed;}' +
    '.cs-pair-hit:disabled:hover{background:transparent;}' +
    '.cs-pairs{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;}' +
    '.cs-pair{position:relative;display:flex;align-items:center;gap:6px;flex:1 1 0;height:auto;min-height:52px;max-height:76px;padding:0 7px 0 5px;border-radius:12px;border:1.5px solid #E3DCC9;background:#FFFEFA;}' +
    '.cs-pair.on{border-color:#3E8663;background:#EFF7F1;}' +
    '.cs-pair.tpick,.cs-pair.kpick{border-color:#D99A24;background:#FDF5DF;}' +
    '.cs-pair.repl{border-color:#C8553D;background:#FBEEE9;}' +
    '.cs-pair-no{width:17px;height:17px;border-radius:50%;background:#EDE6D4;color:#6B6A55;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex:none;}' +
    '.cs-pair-tile,.cs-pairbtn.tile-btn{width:64px;height:64px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:10px;}' +
    '.cs-thumb{width:100%;height:100%;display:block;}' +
    '.cs-pairs.tilepick .cs-pair:not(.cs-selbig){display:none;}' +
    '.cs-pair.cs-selbig{flex:1 1 auto;max-height:none;min-height:0;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:7px;padding:8px 10px 10px;}' +
    '.cs-selbig-top{display:flex;align-items:center;gap:6px;flex:none;}' +
    '.cs-selbig-top b{font-size:15.5px;font-weight:800;color:#245A3F;}' +
    '.cs-seldeg{margin-left:auto;font-size:15px;font-weight:800;color:#6A4B10;background:#FBF0D3;border:1.5px solid #E2C376;border-radius:999px;padding:2px 11px;}' +
    '.cs-seldeg small{font-size:10.5px;font-weight:700;color:#8A7A52;margin-right:2px;}' +
    '.cs-selbig-main{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;gap:9px;}' +
    '.cs-bigprev{flex:0 0 auto;width:188px;height:210px;background:#F4EEDF;border:1.5px solid #E3DCC9;border-radius:14px;display:flex;align-items:center;justify-content:center;padding:4px;}' +
    '.cs-bigprev-svg{width:100%;height:100%;display:block;}' +
    '.cs-bigside{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px;}' +
    '.cs-tok.big{width:56px;height:56px;font-size:33px;margin-bottom:3px;}' +
    '.cs-bighabs{font-size:17px;font-weight:800;color:#2B4436;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}' +
    '.cs-bigtokname{font-size:14.5px;font-weight:800;color:var(--ac,#2B4436);}' +
    '.cs-bigside small{font-size:12px;font-weight:600;color:#73857A;line-height:1.25;max-width:100%;}' +
    '.cs-selbig-btns{display:flex;gap:6px;flex:none;}' +
    '.cs-selbig-btns .cs-btn{flex:1 1 0;height:44px;border-radius:12px;font-size:13.5px;font-weight:800;gap:5px;padding:0 6px;}' +
    '.cs-selbig-btns .cs-btn.primary{box-shadow:0 3px 0 #285B43;}' +
    '.cs-selbig-btns .cs-btn.backbtn{background:#F7F3E7;border-color:#D9C98E;color:#5C4A1E;}' +
    '.cs-selbig-btns .cs-btn .cs-ic{font-size:17px;}' +
    '.cs-pairbtn{position:relative;border-radius:9px;border:none;background:transparent;padding:0;}' +
    '.cs-pairbtn.sel{box-shadow:0 0 0 2.5px #D99A24;background:#FFF8E4;}' +
    '.cs-pair-tok,.cs-pairbtn.tok-btn{width:48px;height:48px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:50%;}' +
    '.cs-tok{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:var(--tc,#888);color:#FFFBF0;font-size:23px;border:2.5px solid #FFFBF0;box-shadow:0 0 0 1.5px var(--tcr,#555),0 2px 3px rgba(40,30,15,.2);}' +
    '.cs-pairbtn.tok-btn .cs-tok{width:42px;height:42px;font-size:24px;}' +
    '.cs-replx{position:absolute;right:-2px;top:-2px;width:18px;height:18px;border-radius:50%;background:#C8553D;color:#FFF;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #FFFDF7;}' +
    '.cs-plus{font-weight:800;color:#9AA79E;font-size:13px;flex:none;}' +
    '.cs-pair-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;line-height:1.22;padding-left:2px;}' +
    '.cs-pair-info b{font-size:13.5px;font-weight:800;color:#2B4436;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-pair-info span{font-size:11.3px;font-weight:700;color:#5B6E62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-pair-info small{font-size:10.2px;font-weight:600;color:#8A998E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-pair-hit{position:absolute;inset:0;border-radius:11px;z-index:2;cursor:pointer;background:transparent;border:none;padding:0;}' +
    '.cs-pair-hit:hover{background:rgba(62,134,99,.06);}' +
    '.cs-picked{position:absolute;right:5px;top:-8px;display:inline-flex;align-items:center;gap:2px;height:18px;padding:0 6px;border-radius:999px;background:#3E8663;color:#FFFDF4;font-size:9.5px;font-weight:800;z-index:3;}' +
    '.cs-pickflag{position:absolute;right:5px;top:-8px;height:18px;padding:0 6px;border-radius:999px;font-size:9.5px;font-weight:800;display:inline-flex;align-items:center;z-index:3;background:#D99A24;color:#FFFDF4;}' +
    '.cs-pickflag.tok{background:#3E78B2;}' +
    '.cs-pickflag.repl{background:#C8553D;}' +
    '.cs-modebar{display:flex;align-items:center;gap:4px;padding:3px 5px;border-radius:10px;background:#FBF5E4;border:1.5px solid #DCC98E;flex:none;}' +
    '.cs-modeinfo{flex:1 1 auto;font-size:10.3px;font-weight:700;color:#6E4E12;display:inline-flex;align-items:center;gap:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-pinebar{border-radius:12px;background:#FBF6E8;border:1.5px solid #E8DCBE;padding:5px 7px 6px;flex:none;}' +
    '.cs-pinehead{display:flex;align-items:center;gap:4px;font-size:12px;font-weight:800;color:#5C4A1E;margin-bottom:5px;white-space:nowrap;}' +
    '.cs-pinehead b{font-weight:800;}' +
    '.cs-pinehead small{margin-left:auto;font-size:10px;font-weight:600;color:#8A7A52;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-pinebtns{display:grid;grid-template-columns:1fr 1fr;gap:5px;}' +
    '.cs-pbtn{display:flex;align-items:center;justify-content:center;gap:5px;height:34px;border-radius:10px;background:#FFFDF7;border:1.5px solid #D9C98E;font-size:12.5px;font-weight:800;color:#5C4A1E;}' +
    '.cs-pbtn b{width:17px;height:17px;border-radius:50%;background:#F6C33B;color:#5A3E0C;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;}' +
    '.cs-pbtn:disabled{opacity:.4;}' +
    '.cs-endturn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:60px;border-radius:14px;background:linear-gradient(180deg,#48926D,#37785A);color:#FFFDF4;box-shadow:0 3px 0 #285B43;flex:none;}' +
    '.cs-endturn:hover:not(:disabled){filter:brightness(1.05);}' +
    '.cs-endturn.wait{background:#E9E3D3;color:#8C8B7D;box-shadow:none;border:1.5px dashed #CFC7B2;}' +
    '.cs-endturn.return{background:linear-gradient(180deg,#E9B34F,#D4932B);box-shadow:0 3px 0 #9C6A18;color:#3F2C08;}' +
    '.cs-et-main{font-size:15px;font-weight:800;display:inline-flex;align-items:center;gap:5px;}' +
    '.cs-et-sub{font-size:11px;font-weight:700;opacity:.85;}' +
    '.cs-actrow{display:flex;gap:6px;flex:none;align-items:stretch;}' +
    '.cs-actrow .cs-endturn{flex:1 1 auto;min-width:0;}' +
    '.cs-undo{flex:0 0 auto;min-width:96px;border-radius:14px;background:#FFFDF7;border:1.5px solid #D9C98E;font-size:14px;font-weight:800;color:#5C4A1E;display:inline-flex;align-items:center;justify-content:center;gap:4px;box-shadow:0 2px 0 #E3D8B8;padding:0 10px;white-space:nowrap;}' +
    '.cs-undo:hover:not(:disabled){background:#FBF5E4;}' +
    '.cs-undo:disabled{opacity:.4;}' +
    '.cs-side-foot{font-size:10.3px;color:#8A998E;font-weight:600;text-align:center;line-height:1.35;flex:none;}' +
    '.cs-side-help{margin-top:auto;border-radius:10px;background:#F7F3E7;border:1px solid #E8E0CC;padding:5px 8px;display:flex;flex-direction:column;gap:2px;font-size:10.3px;color:#5D6F63;font-weight:600;line-height:1.35;flex:none;}' +
    '.cs-side-help b{color:#3D5245;font-weight:800;margin-right:3px;}' +

    /* ===== 패스 화면 ===== */
    '.cs-pass{position:absolute;left:0;right:0;top:44px;bottom:0;display:flex;align-items:center;justify-content:center;}' +
    '.cs-pass-card{width:460px;padding:24px 28px 22px;border-radius:22px;background:#FFFDF7;border:2px solid #E3DCC9;box-shadow:0 10px 30px rgba(70,60,30,.14);display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;}' +
    '.cs-pass-dev{width:58px;height:58px;border-radius:50%;background:#E7F2EA;color:#3E8663;display:flex;align-items:center;justify-content:center;font-size:32px;}' +
    '.cs-pass-k{font-size:11.5px;font-weight:800;color:#73857A;letter-spacing:.02em;}' +
    '.cs-pass-card h2{font-size:28px;font-weight:800;letter-spacing:-.02em;margin:0;}' +
    '.cs-pass-card p{font-size:12px;color:#5B6E62;font-weight:600;margin:0 0 6px;}' +
    '.cs-pass-card .cs-start{width:100%;height:52px;}' +
    '.cs-pass-card .cs-start span{font-size:17px;}' +
    '.cs-pass-card .cs-btn.ghost{height:32px;}' +

    /* ===== 종료 · 최종 점수표 ===== */
    '.cs-end-main{position:absolute;left:0;right:0;top:44px;bottom:0;padding:2px 12px 10px;display:grid;grid-template-columns:minmax(0,1fr) 356px;gap:10px;min-height:0;}' +
    '.cs-end-left{display:flex;flex-direction:column;gap:7px;min-height:0;}' +
    '.cs-winbar{display:flex;align-items:center;gap:6px;min-height:42px;padding:5px 13px;border-radius:14px;background:linear-gradient(90deg,#FBF0D3,#F7F4E7);border:1.5px solid #E2C376;flex:none;white-space:nowrap;overflow:hidden;}' +
    '.cs-winbar b{font-size:15px;font-weight:800;color:#5A3E0C;}' +
    '.cs-winbar strong{font-size:17px;font-weight:800;color:#8A5A0C;}' +
    '.cs-win-crown{color:#D99A24;font-size:20px;display:inline-flex;}' +
    '.cs-wintie{font-size:12px;font-weight:700;color:#8A7A52;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}' +
    '.cs-win-rule{margin-left:auto;font-size:11px;font-weight:600;color:#8A7A52;flex:none;}' +
    '.cs-res-cols{display:grid;gap:8px;flex:1 1 auto;min-height:0;}' +
    '.cs-res-col{display:flex;flex-direction:column;gap:1px;padding:8px 9px 7px;border-radius:14px;background:#FFFDF7;border:1.5px solid #E3DCC9;min-width:0;overflow:hidden;}' +
    '.cs-res-col.win{border-color:#D9A53A;border-width:2.5px;background:linear-gradient(180deg,#FFF9E8,#FFFDF7 42%);}' +
    '.cs-res-head{display:flex;flex-direction:column;align-items:stretch;gap:2px;width:100%;padding:0 0 5px;border:none;border-bottom:2px solid #ECE5D3;margin-bottom:4px;flex:none;text-align:left;background:transparent;cursor:pointer;border-radius:0;}' +
    '.cs-res-head:hover{background:rgba(62,134,99,.06);}' +
    '.cs-res-head:active{transform:translateY(1px);}' +
    '.cs-res-head1{display:flex;align-items:center;gap:4px;min-width:0;}' +
    '.cs-res-head2{display:flex;align-items:baseline;justify-content:space-between;gap:4px;min-width:0;}' +
    '.cs-res-see-txt{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;color:#3E8663;white-space:nowrap;}' +
    '.cs-res-crown{color:#D99A24;font-size:22px;display:inline-flex;flex:none;}' +
    '.cs-res-rank{font-size:11px;font-weight:800;padding:2px 6px;border-radius:999px;background:var(--pc,#3E8663);color:#FFFDF4;flex:none;white-space:nowrap;line-height:1.45;}' +
    '.cs-res-name{font-size:19px;font-weight:800;color:#2B4436;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto;}' +
    '.cs-res-total{font-size:13px;font-weight:700;color:#5B6E62;white-space:nowrap;flex:none;}' +
    '.cs-res-total b{font-size:26px;font-weight:800;color:#245A3F;}' +
    '.cs-res-see{color:#3E8663;font-size:17px;display:inline-flex;flex:none;margin-left:auto;opacity:.8;}' +
    '.cs-res-sec{font-size:12.5px;font-weight:800;color:#7B8B80;letter-spacing:.02em;margin-top:6px;margin-bottom:2px;flex:none;}' +
    '.cs-res-sec small{font-weight:600;font-size:10.5px;color:#9AA79E;margin-left:3px;}' +
    '.cs-srow{display:flex;align-items:center;gap:5px;height:28px;font-size:15px;flex:none;min-width:0;}' +
    '.cs-res-col .cs-an-ico.xs{width:22px;height:22px;font-size:14px;}' +
    '.cs-res-col .cs-hab-ico.xs{width:22px;height:22px;font-size:14px;border-radius:6px;}' +
    '.cs-sn{font-weight:800;color:#3D5245;flex:none;}' +
    '.cs-sletter{font-size:11.5px;font-weight:800;color:#6B7B70;background:#F1EBDD;border-radius:5px;padding:0 5px;line-height:19px;flex:none;}' +
    '.cs-shab{font-size:12.5px;color:#5B6E62;font-weight:800;margin-left:auto;white-space:nowrap;}' +
    '.cs-sp{margin-left:auto;font-size:16px;font-weight:800;color:#2B4436;min-width:24px;text-align:right;}' +
    '.cs-shab + .cs-sp{margin-left:4px;min-width:28px;}' +
    '.cs-bon{font-size:12.5px;font-weight:800;border-radius:6px;padding:0 6px;line-height:21px;color:#9AA79E;background:#F4F0E4;flex:none;min-width:34px;text-align:center;}' +
    '.cs-bon.has{color:#6A4B10;background:#F6E3B4;}' +
    '.cs-res-sub{display:flex;justify-content:flex-end;gap:3px;font-size:12px;font-weight:700;color:#7B8B80;padding:2px 0 4px;border-bottom:1px dashed #EAE3D2;margin-bottom:2px;flex:none;white-space:nowrap;}' +
    '.cs-res-sub b{color:#2B4436;font-weight:800;}' +
    '.cs-spine{margin-top:6px;padding-top:6px;border-top:2px solid #ECE5D3;color:#6E4E12;font-weight:800;gap:5px;}' +
    '.cs-spine .cs-ic{font-size:19px;}' +
    '.cs-spine .cs-shab{font-size:11.5px;color:#8A7A52;font-weight:700;margin-left:6px;}' +
    '.cs-res-totalrow{display:flex;align-items:baseline;justify-content:space-between;margin-top:8px;padding:6px 10px;border-radius:10px;background:#E7F2EA;font-size:15px;font-weight:800;color:#245A3F;flex:none;}' +
    '.cs-res-totalrow b{font-size:30px;font-weight:800;}' +
    '.cs-end-right{background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:16px;padding:8px 10px 8px;display:flex;flex-direction:column;gap:5px;min-height:0;overflow:hidden;}' +
    '.cs-end-rules-h{font-size:12.5px;font-weight:800;color:#2B4436;display:flex;align-items:baseline;gap:5px;flex:none;}' +
    '.cs-end-rules-h small{font-size:9.5px;font-weight:600;color:#8A998E;}' +
    '.cs-erules{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;overflow:hidden;}' +
    '.cs-erule{border-radius:9px;background:#FBF8EE;border:1px solid #EEE7D6;padding:3px 6px 4px;}' +
    '.cs-erule-h{display:flex;align-items:center;gap:4px;font-size:11.5px;font-weight:800;color:#2E4438;margin-bottom:1px;}' +
    '.cs-erule .cs-rulechips{font-size:10px;gap:2px 3px;}' +
    '.cs-erule .cs-rc{font-size:9.6px;padding:0 4px 0 3px;}' +
    '.cs-erule .cs-lead{font-size:10px;}' +
    '.cs-erule.big{padding:5px 8px;}' +
    '.cs-erule.mini{padding:2px 6px;}' +
    '.cs-end-note{font-size:9.5px;color:#8A998E;font-weight:600;flex:none;text-align:center;}' +

    /* ===== 모달 ===== */
    '.cs-modal{position:absolute;inset:0;z-index:40;background:rgba(28,40,32,.46);display:flex;align-items:center;justify-content:center;padding:16px;}' +
    '.cs-modal-card{background:#FFFDF7;border-radius:18px;border:2px solid #E3DCC9;box-shadow:0 16px 40px rgba(20,30,20,.3);padding:12px 16px 12px;max-width:1120px;width:100%;max-height:calc(100% - 16px);display:flex;flex-direction:column;gap:8px;overflow:hidden;}' +
    '.cs-modal-card.cards{width:900px;}' +
    '.cs-modal-card.ov{width:1040px;}' +
    '.cs-modal-card.manual{width:960px;}' +
    '.cs-modal-card.finalboard{width:1040px;height:calc(100% - 16px);}' +
    '.cs-fbtabs{display:flex;gap:6px;flex:none;flex-wrap:wrap;}' +
    '.cs-fbtab{display:inline-flex;align-items:center;gap:5px;height:33px;padding:0 12px;border-radius:999px;background:#F7F3E7;border:1.5px solid #E3DCC9;font-size:13.5px;font-weight:800;color:#3D5245;white-space:nowrap;}' +
    '.cs-fbtab .cs-dot{background:var(--pc,#3E8663);}' +
    '.cs-fbtab b{font-weight:800;color:#245A3F;}' +
    '.cs-fbtab .cs-ic{color:#D99A24;font-size:15px;}' +
    '.cs-fbtab.on{background:#E7F2EA;border-color:#3E8663;}' +
    '.cs-fbmap{position:relative;flex:1 1 auto;min-height:0;background:radial-gradient(circle at 22% 12%,rgba(255,255,255,.9),rgba(255,255,255,0) 44%),repeating-linear-gradient(0deg,rgba(62,134,99,.04) 0 1px,transparent 1px 28px),repeating-linear-gradient(90deg,rgba(62,134,99,.04) 0 1px,transparent 1px 28px),#ECF2E6;border:1px solid #D9E3D2;border-radius:12px;overflow:hidden;}' +
    '.cs-fbmap .cs-board-svg{cursor:default;}' +
    '.cs-modal-h h2 small{font-size:12px;font-weight:700;color:#73857A;margin-left:4px;}' +
    '.cs-modal-h{display:flex;align-items:center;gap:8px;flex:none;}' +
    '.cs-modal-h h2{margin:0;font-size:17px;font-weight:800;color:#2B4436;display:inline-flex;align-items:center;gap:6px;}' +
    '.cs-modal-h .cs-iconbtn{margin-left:auto;}' +
    '.cs-modal-body{flex:1 1 auto;min-height:0;overflow:auto;}' +
    '.cs-modal-foot{font-size:10.5px;color:#7B8B80;font-weight:600;text-align:center;flex:none;}' +
    '.cs-modal-btns{display:flex;justify-content:center;flex:none;}' +
    '.cs-mcards{display:flex;flex-direction:column;gap:7px;padding:2px 2px 4px;}' +
    '.cs-mcard{border-radius:11px;background:#FBF8EE;border:1px solid #EEE7D6;padding:7px 10px 8px;}' +
    '.cs-mcard-h{display:flex;align-items:center;gap:5px;font-size:14px;font-weight:800;color:#2E4438;margin-bottom:3px;}' +
    '.cs-mcard .cs-rulechips{font-size:12px;}' +
    '.cs-mcard .cs-rc{font-size:11.5px;}' +
    '.cs-ov-row{display:grid;gap:10px;flex:1 1 auto;min-height:0;}' +
    '.cs-ov-card{border-radius:13px;border:1.5px solid #E3DCC9;background:#FBF8EE;display:flex;flex-direction:column;min-height:0;overflow:hidden;}' +
    '.cs-ov-card.cur{border-color:var(--pc,#3E8663);border-width:2.5px;}' +
    '.cs-ov-h{display:flex;align-items:center;gap:4px;padding:5px 8px;font-size:12.5px;font-weight:800;color:#2B4436;flex:none;}' +
    '.cs-ov-h .cs-dot{background:var(--pc,#3E8663);}' +
    '.cs-ov-meta{font-size:10px;font-weight:600;color:#73857A;white-space:nowrap;}' +
    '.cs-cur{font-size:9px;font-weight:800;padding:1px 5px;border-radius:999px;background:#3E8663;color:#FFFDF4;}' +
    '.cs-ov-map{flex:1 1 auto;min-height:0;background:#ECF2E6;border-radius:9px;margin:0 6px;overflow:hidden;display:flex;align-items:center;justify-content:center;}' +
    '.cs-mini-svg{width:100%;height:100%;max-height:440px;display:block;}' +
    '.cs-ov-foot{font-size:9.5px;color:#7B8B80;font-weight:600;text-align:center;padding:3px 0 4px;flex:none;}' +
    '.cs-man-cols{column-count:2;column-gap:22px;padding:2px 4px 2px 0;}' +
    '.cs-man-sec{break-inside:avoid;margin:0 0 8px;}' +
    '.cs-man-sec h4{margin:0 0 3px;font-size:12.5px;font-weight:800;color:#245A3F;}' +
    '.cs-man-sec ul{margin:0;padding-left:15px;font-size:11px;line-height:1.45;color:#3D5245;font-weight:500;}' +
    '.cs-man-sec li{margin-bottom:2px;}'
    /* ===== 호스트 상단 바 포함 690px(모듈 영역 ~646px) 등 좁은 높이 대응 ===== */ +
    '.cs-root.cs-compact .cs-set-main{grid-template-columns:734px minmax(0,1fr);gap:10px;padding:0 12px 6px;}' +
    '.cs-root.cs-compact .cs-set-left{gap:5px;}' +
    '.cs-root.cs-compact .cs-block{padding:6px 11px 7px;}' +
    '.cs-root.cs-compact .cs-block-h{font-size:13.5px;margin-bottom:4px;gap:6px;}' +
    '.cs-root.cs-compact .cs-block-h small{font-size:10.8px;}' +
    '.cs-root.cs-compact .cs-num{width:18px;height:18px;font-size:10.5px;}' +
    '.cs-root.cs-compact .cs-cnt-row{gap:8px;}' +
    '.cs-root.cs-compact .cs-cntbtn{padding:4px 4px;gap:1px;}' +
    '.cs-root.cs-compact .cs-cntbtn b{font-size:14px;}' +
    '.cs-root.cs-compact .cs-cntbtn small{font-size:10.3px;}' +
    '.cs-root.cs-compact .cs-namebox{padding:2px 7px;}' +
    '.cs-root.cs-compact .cs-namebox input{font-size:13px;padding:3px 0;}' +
    '.cs-root.cs-compact .cs-namebox small{font-size:9.8px;}' +
    '.cs-root.cs-compact .cs-modebtn{height:24px;padding:0 9px;font-size:11.3px;}' +
    '.cs-root.cs-compact .cs-anrow{height:32px;gap:8px;padding:0 5px;}' +
    '.cs-root.cs-compact .cs-an-name{width:66px;font-size:12.5px;gap:4px;}' +
    '.cs-root.cs-compact .cs-an-ico{width:21px;height:21px;font-size:13.5px;}' +
    '.cs-root.cs-compact .cs-cchip{width:25px;height:25px;font-size:12px;}' +
    '.cs-root.cs-compact .cs-rulemini{font-size:11.2px;}' +
    '.cs-root.cs-compact .cs-cardarea{gap:4px;}' +
    '.cs-root.cs-compact .cs-toggle{width:52px;height:23px;}' +
    '.cs-root.cs-compact .cs-toggle i{width:19px;height:19px;}' +
    '.cs-root.cs-compact .cs-toggle.on i{transform:translateX(29px);}' +
    '.cs-root.cs-compact .cs-start{height:48px;border-radius:14px;gap:9px;}' +
    '.cs-root.cs-compact .cs-start span{font-size:17px;}' +
    '.cs-root.cs-compact .cs-start small{font-size:11px;}' +
    '.cs-root.cs-compact .cs-start .cs-ic{font-size:19px;}' +
    '.cs-root.cs-compact .cs-set-right{gap:6px;}' +
    '.cs-root.cs-compact .cs-prevwrap{padding:6px 10px 7px;gap:5px;}' +
    '.cs-root.cs-compact .cs-prevtitle b{font-size:13.5px;}' +
    '.cs-root.cs-compact .cs-prevtitle small{font-size:10.8px;}' +
    '.cs-root.cs-compact .cs-prevlist{gap:4px;}' +
    '.cs-root.cs-compact .cs-prevcard{padding:4px 7px 5px;}' +
    '.cs-root.cs-compact .cs-prev-h{font-size:12px;margin-bottom:1px;}' +
    '.cs-root.cs-compact .cs-letter{min-width:19px;height:18px;font-size:10.5px;}' +
    '.cs-root.cs-compact .cs-rulechips{font-size:11px;gap:3px 4px;}' +
    '.cs-root.cs-compact .cs-rc{font-size:10.4px;padding:1px 5px 1px 3px;}' +
    '.cs-root.cs-compact .cs-rnote{font-size:10px;}' +
    '.cs-root.cs-compact .cs-rulechips.sm{font-size:10.4px;gap:2px 3px;}' +
    '.cs-root.cs-compact .cs-rulechips.sm .cs-rc{font-size:9.9px;padding:0 4px 0 3px;}' +
    '.cs-root.cs-compact .cs-varnote{font-size:10.5px;}' +
    '.cs-root.cs-compact .cs-legend{padding:6px 10px 7px;gap:5px;}' +
    '.cs-root.cs-compact .cs-legend-row{font-size:11px;gap:4px;}' +
    '.cs-root.cs-compact .cs-legend-row b{width:74px;font-size:11px;}' +
    '.cs-root.cs-compact .cs-habpill{font-size:10.5px;padding:1px 6px 1px 2px;}' +
    '.cs-root.cs-compact .cs-habpill i{width:16px;height:16px;font-size:10px;}' +
    '.cs-root.cs-compact .cs-anipill{font-size:10.5px;padding:1px 6px 1px 2px;gap:3px;}' +
    '.cs-root.cs-compact .cs-legend-note{font-size:9.8px;}' +
    '.cs-root.cs-tiny .cs-side-help{display:none;}' +
    '.cs-root.cs-compact .cs-modal{padding:8px;}' +
    '.cs-root.cs-compact .cs-modal-card{padding:10px 12px;gap:6px;}' +

    /* v2.1 — 상단 글씨·버튼 크기 통일 · 4쌍 확대 · 솔방울 영역 확대 · 과잉 공급 강조 · 목표 점수/명예의 전당 */
    '.cs-top{height:48px;gap:8px;padding:0 12px;}' +
    '.cs-brand{font-size:20px;gap:7px;}' +
    '.cs-logo{width:27px;height:27px;}' +
    '.cs-homebtn{height:34px;padding:0 14px;border-radius:11px;font-size:14px;box-shadow:0 2px 0 #E3DCC9;}' +
    '.cs-btn{height:34px;padding:0 12px;border-radius:11px;font-size:14px;gap:6px;box-shadow:0 2px 0 #E3DCC9;}' +
    '.cs-btn.sm{height:30px;padding:0 10px;font-size:12.5px;}' +
    '.cs-chip{height:32px;padding:0 11px;font-size:13px;gap:5px;}' +
    '.cs-turnbadge{height:34px;padding:0 12px;font-size:13.5px;gap:6px;}' +
    '.cs-turnno{font-size:13px;}' +
    '.cs-set-main,.cs-play,.cs-pass,.cs-end-main{top:48px;}' +
    '.cs-side-h{white-space:nowrap;overflow:hidden;}' +
    '.cs-side-h span{overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-side-h b{font-size:16px;}' +
    '.cs-side-h span{font-size:12.5px;}' +
    '.cs-solonote{font-size:11.5px;padding:3px 8px;}' +
    '.cs-supply{background:linear-gradient(180deg,#FFE9A6,#FFD25E);border:2px solid #E09A12;}' +
    '.cs-supply-txt{color:#6A3E00;font-weight:800;font-size:11.5px;}' +
    '.cs-supply-txt b{color:#B03A00;}' +
    '.cs-supply .cs-btn{background:linear-gradient(180deg,#FFB300,#F08A00);border-color:#B36A00;color:#fff;font-weight:900;height:30px;font-size:13px;box-shadow:0 2px 0 #B36A00;}' +
    '.cs-supply.used{padding:3px 8px;font-size:10.5px;font-weight:700;color:#8A5A10;background:#FFE9B8;border-color:#E8B64A;}' +
    '.cs-notice.gold{background:#FFE9A6;border-color:#E0A21A;color:#6A3E00;font-weight:800;}' +
    '.cs-pairs{gap:5px;}' +
    '.cs-pair{max-height:86px;min-height:74px;gap:7px;padding:0 8px 0 6px;}' +
    '.cs-pair-no{width:20px;height:20px;font-size:11px;}' +
    '.cs-pair-tile,.cs-pairbtn.tile-btn{width:72px;height:72px;}' +
    '.cs-pair-tok,.cs-pairbtn.tok-btn{width:56px;height:56px;}' +
    '.cs-tok{width:46px;height:46px;font-size:26px;}' +
    '.cs-pairbtn.tok-btn .cs-tok{width:48px;height:48px;font-size:27px;}' +
    '.cs-plus{font-size:15px;}' +
    '.cs-pair-info b{font-size:15px;}' +
    '.cs-pair-info span{font-size:12.5px;}' +
    '.cs-pair-info small{font-size:11.2px;}' +
    '.cs-pinebar{padding:6px 8px 7px;}' +
    '.cs-pinehead{font-size:14px;gap:5px;margin-bottom:6px;}' +
    '.cs-pinehead b{font-size:14px;}' +
    '.cs-pinehead small{font-size:10.8px;}' +
    '.cs-pbtn{height:40px;font-size:14px;}' +
    '.cs-pbtn b{width:20px;height:20px;font-size:11.5px;}' +
    '.cs-side-help{font-size:11px;padding:5px 8px;}' +
    '.cs-side-foot{font-size:10.8px;}' +
    '.cs-end-right{padding:8px 11px;gap:6px;}' +
    '.cs-end-rules-h{font-size:14px;}' +
    '.cs-end-rules-h small{font-size:10.5px;}' +
    '.cs-erules{gap:5px;}' +
    '.cs-erule{padding:5px 8px 6px;}' +
    '.cs-erule-h{font-size:13.5px;margin-bottom:2px;gap:5px;}' +
    '.cs-erule .cs-rulechips{font-size:12.5px;gap:4px 5px;line-height:1.45;}' +
    '.cs-erule .cs-rc{font-size:11.8px;padding:1px 6px 1px 4px;}' +
    '.cs-erule .cs-lead{font-size:12px;}' +
    '.cs-erule .cs-rnote{font-size:10.8px;}' +
    '.cs-erule.big{padding:6px 9px;}' +
    '.cs-erule.mini{padding:4px 8px;}' +
    '.cs-end-note{font-size:10.5px;}' +
    '.cs-res-col.solo{padding:8px 12px;}' +
    '.cs-solo-cols{display:grid;grid-template-columns:1fr 1fr;gap:0 20px;flex:0 0 auto;}' +
    '.cs-solo-half{min-width:0;}' +
    '.cs-target{margin-top:8px;border-radius:11px;background:linear-gradient(180deg,#FFF7DE,#FFFDF5);border:1.5px solid #E6C877;padding:6px 9px 7px;flex:0 0 auto;}' +
    '.cs-target-h{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:#6A4B10;margin-bottom:4px;}' +
    '.cs-target-h .cs-ic{font-size:16px;color:#D99A24;}' +
    '.cs-target-h small{margin-left:auto;font-size:11px;color:#8A7A52;font-weight:700;}' +
    '.cs-target-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px;}' +
    '.cs-trow{display:flex;align-items:center;gap:6px;height:27px;padding:0 7px;border-radius:8px;background:#FFFDF7;border:1px solid #EEE3C6;font-size:12.5px;font-weight:700;color:#A3947A;white-space:nowrap;overflow:hidden;}' +
    '.cs-trow b{font-size:13px;font-weight:800;color:#B7A98F;width:34px;flex:none;}' +
    '.cs-trow span{overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-trow.on{background:#FBF0D3;border-color:#E2C376;color:#5A3E0C;}' +
    '.cs-trow.on b{color:#8A5A0C;}' +
    '.cs-trow.cur{background:linear-gradient(180deg,#FFE9A6,#FFD96E);border-color:#D99A24;border-width:2px;color:#4A3006;font-weight:800;}' +
    '.cs-trow em{margin-left:auto;font-style:normal;font-size:9.5px;font-weight:800;color:#fff;background:#C98A2E;border-radius:999px;padding:0 5px;line-height:15px;flex:none;}' +
    '.cs-hofbtn{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 11px;border-radius:999px;border:1.5px solid #D9B25C;background:linear-gradient(180deg,#FFF3CF,#FBE1A0);font-size:12.5px;font-weight:800;color:#6A4B10;white-space:nowrap;flex:none;margin-left:auto;}' +
    '.cs-hofbtn b{font-size:12px;background:#C98A2E;color:#fff;border-radius:999px;padding:0 6px;line-height:17px;}' +
    '.cs-winbar .cs-hofbtn + .cs-win-rule{margin-left:6px;}' +
    '.cs-modal-card.hof{width:880px;height:auto;max-height:calc(100% - 16px);}' +
    '.cs-modal-card.hof .cs-modal-body{flex:0 1 auto;min-height:0;overflow-y:auto;max-height:calc(100vh - 190px);}' +
    '.cs-hof-list{display:flex;flex-direction:column;gap:6px;padding:2px 2px 4px;}' +
    '.cs-hof-empty{font-size:13.5px;font-weight:700;color:#7B8B80;text-align:center;padding:34px 10px;line-height:1.6;}' +
    '.cs-hof-row{display:flex;align-items:center;gap:9px;padding:6px 9px;border-radius:12px;background:#FBF8EE;border:1.5px solid #EEE7D6;}' +
    '.cs-hof-row.top{background:linear-gradient(90deg,#FFF4D2,#FFFDF5);border-color:#E2C376;}' +
    '.cs-hof-rank{flex:0 0 34px;text-align:center;font-size:20px;font-weight:900;color:#8A6B3A;}' +
    '.cs-hof-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}' +
    '.cs-hof-l1{display:flex;align-items:center;gap:8px;min-width:0;}' +
    '.cs-hof-name{flex:0 1 190px;min-width:110px;height:28px;border-radius:8px;border:1.5px solid #E0CFB2;background:#FFFDF7;padding:0 8px;font-family:inherit;font-size:14.5px;font-weight:800;color:#2B4436;outline:none;}' +
    '.cs-hof-name:focus{border-color:#3E8663;box-shadow:0 0 0 2px rgba(62,134,99,.18);}' +
    '.cs-hof-date{font-size:11.5px;font-weight:700;color:#8A998E;white-space:nowrap;}' +
    '.cs-hof-l2{display:flex;align-items:center;gap:6px;flex-wrap:wrap;}' +
    '.cs-hof-total{font-size:12.5px;font-weight:700;color:#5B6E62;margin-right:2px;}' +
    '.cs-hof-total b{font-size:20px;font-weight:800;color:#245A3F;}' +
    '.cs-hof-an{display:inline-flex;align-items:center;gap:3px;font-size:11.8px;font-weight:800;color:#3D5245;background:#FFFDF7;border:1px solid #E6DCC3;border-radius:999px;padding:1px 8px 1px 5px;white-space:nowrap;}' +
    '.cs-hof-an i{font-style:normal;font-size:10.5px;font-weight:800;color:#6B7B70;background:#F1EBDD;border-radius:4px;padding:0 4px;}' +
    '.cs-hof-an b{font-weight:800;color:#5B6E62;font-size:11px;}' +
    '.cs-hof-l3{font-size:11px;font-weight:700;color:#8A998E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-hof-del{flex:0 0 auto;height:28px;padding:0 9px;border-radius:8px;border:1.5px solid #E3C2B4;background:#FFF7F2;font-size:11.5px;font-weight:800;color:#A8543A;}' +
    '.cs-fbscore{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:5px 10px;border-radius:12px;background:#FBF8EE;border:1.5px solid #E3DCC9;}' +
    '.cs-fbs-total{display:inline-flex;align-items:baseline;gap:5px;font-size:13px;font-weight:800;color:#5B6E62;}' +
    '.cs-fbs-total b{font-size:22px;font-weight:800;color:#245A3F;}' +
    '.cs-fbs-total span{font-size:11.5px;font-weight:800;color:#8A6B3A;background:#F6E3B4;border-radius:999px;padding:1px 8px;}' +
    '.cs-fbs-animals{display:flex;align-items:center;gap:4px;flex-wrap:wrap;flex:1 1 auto;min-width:0;}' +
    '.cs-fbs-an{display:inline-flex;align-items:center;gap:3px;font-size:11.8px;font-weight:800;color:#3D5245;background:#FFFDF7;border:1px solid #E6DCC3;border-radius:999px;padding:1px 7px 1px 3px;white-space:nowrap;}' +
    '.cs-fbs-an em{font-style:normal;font-size:10.5px;color:#6B7B70;background:#F1EBDD;border-radius:4px;padding:0 4px;}' +
    '.cs-fbs-an b{color:#245A3F;}' +
    '.cs-fbs-more{display:flex;gap:8px;flex-wrap:wrap;font-size:11.5px;font-weight:700;color:#7B8B80;}' +
    '.cs-fbs-more b{color:#2B4436;font-weight:800;}' +
    '.cs-side{border:2.5px solid var(--pcol,#3E8663);box-shadow:0 3px 10px rgba(50,70,45,.12);}' +
    '.cs-side-help{display:none;}' +
    '.cs-side{padding-top:8px;padding-bottom:8px;gap:4px;}' +
    '.cs-pairs{gap:4px;}' +
    '.cs-pair{min-height:0;max-height:none;gap:5px;padding:0 6px 0 5px;}' +
    '.cs-pair-tile,.cs-pairbtn.tile-btn{width:96px;height:96px;}' +
    '.cs-pair-tok,.cs-pairbtn.tok-btn{width:56px;height:56px;}' +
    '.cs-pair .cs-tok{width:50px;height:50px;font-size:29px;}' +
    '.cs-pairbtn.tok-btn .cs-tok{width:52px;height:52px;font-size:30px;}' +
    '.cs-pair-info{padding-left:2px;}' +
    '.cs-pair-info b{font-size:16px;}' +
    '.cs-pair-info span{font-size:12.8px;}' +
    '.cs-pair-info small{font-size:11px;}' +
    '.cs-pair-no{width:18px;height:18px;}' +
    /* v2.8.1 — 과잉공급 3·4개 배너가 뜰 때(.tight)도 96px 타일 유지: 다른 칸을 세로로 접어 자리를 만든다 */
    '.cs-pairs.tight .cs-pair-tile,.cs-pairs.tight .cs-pairbtn.tile-btn{width:96px;height:96px;}' +
    '.cs-pairs.tight .cs-pair-tok,.cs-pairs.tight .cs-pairbtn.tok-btn{width:56px;height:56px;}' +
    '.cs-pairs.tight .cs-tok{width:50px;height:50px;font-size:29px;}' +
    '.cs-pairs.tight .cs-pairbtn.tok-btn .cs-tok{width:52px;height:52px;font-size:30px;}' +
    '.cs-side.tightbar .cs-side-foot{display:none;}' +
    '.cs-side.tightbar .cs-supply{padding:3px 4px 3px 8px;}' +
    '.cs-side.tightbar .cs-supply .cs-btn{height:27px;font-size:12.5px;}' +
    '.cs-side.tightbar .cs-supply.used{padding:3px 8px;}' +
    '.cs-side.tightbar .cs-lockmsg{padding:3px 8px;font-size:10.5px;}' +
    '.cs-side.tightbar .cs-pinebar{display:flex;align-items:center;gap:6px;padding:3px 6px 3px 8px;}' +
    '.cs-side.tightbar .cs-pinehead{margin-bottom:0;flex:none;font-size:13px;gap:4px;white-space:nowrap;}' +
    '.cs-side.tightbar .cs-pinecnt{height:22px;padding:0 8px;font-size:11.5px;margin-left:0;}' +
    '.cs-side.tightbar .cs-pinebtns{flex:1 1 auto;min-width:0;grid-template-columns:1fr 1fr;gap:4px;}' +
    '.cs-side.tightbar .cs-pbtn{height:30px;font-size:12.5px;gap:4px;padding:0 4px;white-space:nowrap;}' +
    '.cs-side.tightbar .cs-endturn{min-height:52px;}' +
    '.cs-pinebar{padding:5px 8px 6px;}' +
    '.cs-pinehead{font-size:14px;gap:5px;margin-bottom:4px;}' +
    '.cs-pinecnt{margin-left:auto;display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;background:#F6C33B;border:1.5px solid #C99B1E;color:#5A3E0C;font-size:12.5px;font-weight:800;white-space:nowrap;}' +
    '.cs-pbtn b{display:none;}' +
    '.cs-pbtn{height:36px;}' +
    '.cs-endturn{min-height:56px;}' +
    '.cs-set-main{grid-template-columns:520px minmax(0,1fr);gap:14px;padding:2px 14px 12px;}' +
    '.cs-set-left{gap:7px;}' +
    '.cs-block{padding:9px 12px 10px;}' +
    '.cs-block-h{font-size:16px;gap:7px;margin-bottom:6px;}' +
    '.cs-block-h small{font-size:12.5px;}' +
    '.cs-num{width:23px;height:23px;font-size:13px;}' +
    '.cs-cntbtn{padding:6px 4px 5px;gap:1px;}' +
    '.cs-cntbtn b{font-size:17px;line-height:1.25;}' +
    '.cs-cntbtn small{font-size:12px;}' +
    '.cs-namebox{height:42px;padding:3px 9px;}' +
    '.cs-namebox input{font-size:15.5px;font-weight:800;padding:4px 0;}' +
    '.cs-namebox small{font-size:11px;}' +
    '.cs-block-cards{flex:1 1 auto;display:flex;flex-direction:column;min-height:0;}' +
    '.cs-modebtns{border-radius:11px;flex:none;}' +
    '.cs-modebtn{height:30px;padding:0 11px;font-size:13.5px;font-weight:800;}' +
    '.cs-btn.mid{height:32px;padding:0 11px;font-size:13.5px;border-radius:10px;flex:none;}' +
    '.cs-cardarea{flex:1 1 auto;display:flex;flex-direction:column;gap:6px;min-height:0;}' +
    '.cs-anrow{flex:1 1 0;min-height:0;height:auto;display:flex;align-items:center;gap:10px;padding:0 10px 0 9px;border-radius:12px;}' +
    '.cs-an-name{flex:1 1 auto;width:auto;min-width:0;gap:9px;font-size:17px;}' +
    '.cs-an-ico{width:34px;height:34px;font-size:20px;border-width:1.8px;}' +
    '.cs-cardchips{gap:7px;}' +
    '.cs-cchip{width:45px;height:37px;border-radius:10px;font-size:17.5px;}' +
    '.cs-block-cor{padding:8px 12px 9px;}' +
    '.cs-cor-h{display:flex;align-items:center;gap:8px;}' +
    '.cs-cor-t{display:inline-flex;align-items:center;gap:7px;font-weight:800;font-size:16px;color:#2B4436;white-space:nowrap;flex:none;}' +
    '.cs-cor-h .cs-toggle{width:60px;height:29px;}' +
    '.cs-cor-h .cs-toggle i{width:25px;height:25px;box-shadow:0 1px 2px rgba(60,50,20,.18);}' +
    '.cs-cor-h .cs-toggle.on i{transform:translateX(31px);}' +
    '.cs-cor-hint{flex:1 1 auto;min-width:0;text-align:right;font-size:12px;font-weight:600;color:#73857A;line-height:1.28;white-space:normal;word-break:keep-all;}' +
    '.cs-start{height:58px;}' +
    '.cs-start span{font-size:21px;}' +
    '.cs-start small{font-size:13px;}' +
    '.cs-start .cs-ic{font-size:23px;}' +
    '.cs-set-right{display:flex;min-height:0;}' +
    '.cs-prevwrap{flex:1 1 auto;min-width:0;min-height:0;padding:9px 12px 11px;display:flex;flex-direction:column;gap:8px;}' +
    '.cs-prevtitle b{font-size:16.5px;display:inline-flex;align-items:center;gap:5px;}' +
    '.cs-prevtitle b .cs-ic{font-size:17px;color:#3E8663;}' +
    '.cs-prevtitle small{font-size:12.5px;}' +
    '.cs-prevgrid{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));gap:8px;}' +
    '.cs-pcell{min-width:0;min-height:0;display:flex;}' +
    '.cs-pcell.varbig{grid-column:1/-1;grid-row:1/3;align-items:center;justify-content:center;}' +
    '.cs-scard{width:100%;height:100%;display:block;filter:drop-shadow(0 1.5px 1.2px rgba(70,60,30,.12));}' +
    '.cs-scard text{font-family:inherit;}' +
    '.cs-varcard{width:100%;padding:12px 14px;border-radius:14px;background:#FBF8EE;border:1.5px dashed #D8CEB4;}' +
    /* v2.8.4 — 안내 칸도 카드와 같은 높이로 커진 만큼 아이콘·글씨·여백을 --lk 배율로 키운다 */
    '.cs-lcell{min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:calc(8px * var(--lk,1)) calc(11px * var(--lk,1)) calc(5px * var(--lk,1));border-radius:14px;background:#FBF8EE;border:1.5px dashed #D8CEB4;overflow:hidden;}' +
    '.cs-lcell.wide{grid-column:1/-1;}' +
    '.cs-lcell-t{font-size:calc(14.5px * var(--lk,1));font-weight:800;color:#2B4436;display:flex;align-items:center;gap:calc(5px * var(--lk,1));margin-bottom:calc(4px * var(--lk,1));white-space:nowrap;}' +
    '.cs-lcell-t .cs-ic{font-size:calc(15px * var(--lk,1));color:#3E8663;}' +
    '.cs-lcell-h{display:flex;align-items:center;gap:calc(7px * var(--lk,1));font-size:calc(12.5px * var(--lk,1));font-weight:800;color:#5E7466;margin-top:calc(3px * var(--lk,1));white-space:nowrap;}' +
    '.cs-lcell-h:after{content:\'\';flex:1 1 auto;height:1px;background:#E6DDC8;}' +
    '.cs-lrow{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:calc(3px * var(--lk,1));margin:calc(3px * var(--lk,1)) 0;}' +
    '.cs-litem{display:flex;flex-direction:column;align-items:center;gap:calc(2px * var(--lk,1));min-width:0;}' +
    '.cs-litem i{width:calc(34px * var(--lk,1));height:calc(34px * var(--lk,1));border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:calc(19px * var(--lk,1));flex:none;}' +
    '.cs-litem.hab i{background:var(--hcl);color:var(--hcd);border:1.8px solid var(--hc);}' +
    '.cs-litem.ani i{background:var(--acs);color:var(--ac);border:1.8px solid var(--ac);}' +
    '.cs-litem b{font-size:calc(13px * var(--lk,1));font-weight:800;color:#33493C;line-height:1.2;white-space:nowrap;}' +
    '.cs-modal-card.cards{width:1000px;}' +
    '.cs-mh-sub{font-size:12px;font-weight:600;color:#7B8B80;}' +
    '.cs-mgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;padding:2px;}' +
    '.cs-mcell{min-width:0;display:flex;}' +
    '.cs-mcell.varbig{grid-column:1/-1;align-items:center;}' +
    '.cs-mcell .cs-scard{width:100%;height:auto;}' +
    '.cs-root.cs-compact .cs-lcell{padding:5px 7px;}' +
    '.cs-root.cs-compact .cs-lcell-t{font-size:12px;margin-bottom:2px;}' +
    '.cs-root.cs-compact .cs-lcell-h{font-size:10.5px;margin-top:1px;}' +
    '.cs-root.cs-compact .cs-lrow{gap:2px;margin:2px 0;}' +
    '.cs-root.cs-compact .cs-litem i{width:26px;height:26px;font-size:14px;}' +
    '.cs-root.cs-compact .cs-litem b{font-size:11px;}' +
    '.cs-root.cs-compact .cs-prevtitle b{font-size:14px;}' +
    '.cs-root.cs-compact .cs-prevtitle small{font-size:11px;}' +

    /* ===== v2.8.1 — 플레이어 색깔 고르기 (이름 칸 안 색깔 단추 + 색 선택 팝오버) ===== */
    '.cs-namebox{position:relative;flex:1 1 0;min-width:0;height:auto;min-height:51px;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:1px;padding:3px 8px 3px 6px;}' +
    '.cs-nameline{display:flex;align-items:center;gap:6px;min-width:0;}' +
    '.cs-namebox input{height:26px;padding:0;}' +
    '.cs-namebox small{padding-left:32px;line-height:1.2;}' +
    '.cs-colordot{width:26px;height:26px;flex:none;border-radius:50%;padding:4px;border:1.5px solid #D9D1BD;background:#FFFDF7;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 1px 0 #E3DCC9;}' +
    '.cs-colordot i{display:block;width:100%;height:100%;border-radius:50%;background:var(--pd,#C8553D);}' +
    '.cs-colordot:hover,.cs-colordot.on{border-color:var(--pd,#C8553D);}' +
    '.cs-namebox.pick{border-color:#3E8663;}' +
    '.cs-colorpop{position:absolute;left:0;top:calc(100% + 6px);z-index:25;width:214px;padding:7px 9px 8px;border-radius:13px;background:#FFFDF7;border:1.5px solid #D9C98E;box-shadow:0 8px 22px rgba(70,55,20,.24);display:flex;flex-direction:column;gap:6px;}' +
    '.cs-colorpop.right{left:auto;right:0;}' +
    '.cs-cpop-h{display:flex;flex-direction:column;gap:1px;min-width:0;}' +
    '.cs-cpop-h b{font-size:12.5px;font-weight:800;color:#2B4436;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.cs-cpop-h small{font-size:10.2px;font-weight:600;color:#7B8B80;line-height:1.25;white-space:nowrap;}' +
    '.cs-cpop-row{display:flex;justify-content:space-between;gap:6px;padding:2px 3px 1px;}' +
    '.cs-csw{position:relative;width:38px;height:38px;border-radius:50%;padding:0;border:none;background:transparent;flex:none;box-shadow:0 0 0 2px #FFFDF7,0 0 0 3.5px #DCCBAE;}' +
    '.cs-csw i{display:block;width:100%;height:100%;border-radius:50%;background:var(--sw);}' +
    '.cs-csw.on{box-shadow:0 0 0 2px #FFFDF7,0 0 0 4.5px #3E8663;}' +
    '.cs-csw em{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#FFFDF4;font-style:normal;font-size:18px;text-shadow:0 1px 2px rgba(0,0,0,.28);}' +
    '.cs-csw .cs-csw-o{position:absolute;right:-4px;bottom:-4px;min-width:16px;height:16px;padding:0 3px;border-radius:999px;background:#2B4436;color:#FFFDF4;font-size:10px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px #FFFDF7;}' +
    '.cs-cpop-legend{font-size:9.6px;font-weight:600;color:#8A998E;white-space:nowrap;}' +
    '.cs-root.cs-compact .cs-namebox{min-height:46px;padding:2px 7px 2px 5px;}' +
    '.cs-root.cs-compact .cs-colordot{width:22px;height:22px;padding:3px;}' +
    '.cs-root.cs-compact .cs-namebox input{height:22px;}' +
    '.cs-root.cs-compact .cs-namebox small{padding-left:28px;}' +
    /* 좁은 높이(호스트 상단 바 포함 690px, 모듈 영역 ~646px)에서는 기존처럼 타일을 줄여 넘침을 막는다 */
    '.cs-root.cs-compact .cs-pair-tile,.cs-root.cs-compact .cs-pairbtn.tile-btn{width:84px;height:84px;}' +
    '.cs-root.cs-compact .cs-pairs.tight .cs-pair-tile,.cs-root.cs-compact .cs-pairs.tight .cs-pairbtn.tile-btn{width:74px;height:74px;}' +
    '.cs-root.cs-compact .cs-pairs.tight .cs-pair-tok,.cs-root.cs-compact .cs-pairs.tight .cs-pairbtn.tok-btn{width:54px;height:54px;}' +
    '.cs-root.cs-compact .cs-pairs.tight .cs-tok{width:46px;height:46px;font-size:27px;}' +
    '.cs-root.cs-compact .cs-pairs.tight .cs-pairbtn.tok-btn .cs-tok{width:48px;height:48px;font-size:28px;}' +
    /* 2×3 칸이 카드 비율로 줄어든 만큼 마크 안내 칸 내용도 좁혀 넘침 없이 맞춘다 */ +
    '.cs-lcell{padding-bottom:calc(5px * var(--lk,1));}' +
    '.cs-root.cs-compact .cs-lrow{gap:2px;margin:1px 0;}' +
    '.cs-root.cs-compact .cs-litem i{width:22px;height:22px;font-size:12px;border-width:1.5px;}' +
    '.cs-root.cs-compact .cs-litem b{font-size:10px;}' +
    '.cs-root.cs-compact .cs-lcell-h{margin-top:0;font-size:10px;}' +
    '.cs-root.cs-compact .cs-lcell-t{font-size:11.5px;margin-bottom:1px;}' +
    '.cs-root.cs-compact .cs-lcell{padding:3px 6px 3px;}';

})();
