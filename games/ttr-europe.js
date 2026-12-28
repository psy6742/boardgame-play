/* 보드게임 플레이 ⑥ 티켓 투 라이드: 유럽 v2.8.2 (Ticket to Ride: Europe) — 독립 게임 모듈
 * window.BG_GAMES['ttr-europe'] = { id, title, icon, manual, mount(container,{onHome,openManual,onNewGame}), newGame(), _debug }
 * 실물 게임판 사진(2026-12-25) 그대로: 47개 도시 · 101개 노선(도시 쌍 90 + 이중 노선 11쌍) · 목적지 46장(장거리 6 + 일반 40).
 * v2.8: 지도 전수 정리(라벨 반경 16.5~34px 최적화 · 노선 trim/bow 조정 · 브레스트↔팜플로나 육지 경유 · 기차역 오프셋)
 *       + 상황판 테두리 통일(2.5px + 2px 옅은 링) + 오프라인 AI 1인 모드(쉬움·보통·어려움)
 * v2.8.1: 1인 vs AI 설정 배치(AI 색 원=플레이어 1과 같은 세로줄 · 난이도 버튼=AI 행 오른쪽) + AI 색 충돌 자동 교체
 *         + AI 행동 영역 테두리 강조(노선·뽑은 카드 자리·기차역·목적지 덱)
 * v2.8.2: 곡선(bow/via) 페리 노선(로마–팔레르모·브린디시–아테네·아테네–이즈미르)에도 기관차 칸 그림 누락 복구
 * v2.8.3: 기관차 실루엣 4곳(맵 페리·기차 덱 뒷면·기차 카드·목적지 덱 뒷면)을 목적지 덱 뒷면 모양 하나로 통일 + 목적지 덱 가로·세로 정중앙 정렬
 *         + 맵 페리 기관차 방향 교정(상하 뒤집힘 0 · 위치가 왼쪽이면 왼쪽 보기, 오른쪽이면 좌우 반전) + AI 행동/현재 영역 강조 테두리 한 줄 실선 통일
 * v2.8.4: 최종 보드의 「유럽 익스프레스」 행·총점을 점수판과 같은 computeFinal 결과로 통일(수혜자 +10·총점 누락 버그 수정)
 *         + 최종 보드에서 「유럽 익스프레스」 줄을 누르면 그 플레이어의 가장 긴 연속 노선을 지도에 정적 강조(다시 누르면 해제 · 비수혜자도 가능)
 * 아이패드 가로 1180×690(자체 1줄 헤더 포함, 스크롤 0). 진행 자동 저장 키: ttr_europe_save_v1
 */
(function () {
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};

  var SAVE_KEY = 'ttr_europe_save_v1';
  var TITLE = '티켓 투 라이드: 유럽';

  /* ================= 1. 도시 47개 (지도 좌표는 2888×1998 기준) ================= */
  var CITIES = [
    {ko:'암스테르담', x:895, y:652, dx:-16, dy:-28, a:'end'},
    {ko:'앙카라', x:2535, y:1873, dx:18, dy:-16, a:'start'},
    {ko:'바르셀로나', x:571, y:1745, dx:0, dy:46, a:'middle'},
    {ko:'베를린', x:1424, y:732, dx:-36, dy:-34, a:'middle'},
    {ko:'브레스트', x:317, y:983, dx:-28, dy:8, a:'end'},
    {ko:'브린디시', x:1574, y:1626, dx:0, dy:-40, a:'middle'},
    {ko:'브뤼셀', x:829, y:789, dx:-20, dy:-14, a:'end'},
    {ko:'부쿠레슈티', x:2164, y:1353, dx:30, dy:-18, a:'start'},
    {ko:'부다페스트', x:1728, y:1141, dx:18, dy:10, a:'start'},
    {ko:'이스탄불', x:2310, y:1710, dx:-32, dy:22, a:'end'},
    {ko:'그단스크', x:1759, y:502, dx:-26, dy:-8, a:'end'},
    {ko:'디에프', x:586, y:903, dx:-28, dy:-16, a:'end'},
    {ko:'에든버러', x:419, y:194, dx:0, dy:-34, a:'middle'},
    {ko:'에르주룸', x:2773, y:1807, dx:-22, dy:8, a:'end'},
    {ko:'에센', x:1133, y:683, dx:-20, dy:12, a:'end'},
    {ko:'프랑크푸르트', x:1084, y:881, dx:36, dy:36, a:'start'},
    {ko:'하르키우', x:2738, y:1018, dx:20, dy:-14, a:'start'},
    {ko:'코펜하겐', x:1349, y:379, dx:-18, dy:-16, a:'end'},
    {ko:'키이우', x:2336, y:868, dx:34, dy:-40, a:'middle'},
    {ko:'리스본', x:48, y:1782, dx:24, dy:-14, a:'start'},
    {ko:'런던', x:617, y:639, dx:14, dy:-28, a:'start'},
    {ko:'마드리드', x:247, y:1711, dx:-26, dy:6, a:'end'},
    {ko:'마르세유', x:983, y:1468, dx:0, dy:54, a:'middle'},
    {ko:'모스크바', x:2783, y:581, dx:-34, dy:-6, a:'end'},
    {ko:'팔레르모', x:1428, y:1939, dx:0, dy:48, a:'middle'},
    {ko:'팜플로나', x:537, y:1479, dx:-28, dy:-16, a:'end'},
    {ko:'파리', x:723, y:1036, dx:-24, dy:32, a:'end'},
    {ko:'상트페테르부르크', x:2504, y:229, dx:16, dy:-24, a:'start'},
    {ko:'리가', x:2001, y:238, dx:22, dy:-20, a:'start'},
    {ko:'로마', x:1327, y:1556, dx:-22, dy:24, a:'end'},
    {ko:'로스토프나도누', x:2857, y:1177, dx:-16, dy:-28, a:'end'},
    {ko:'사라예보', x:1785, y:1503, dx:-22, dy:40, a:'end'},
    {ko:'세바스토폴', x:2570, y:1393, dx:24, dy:-14, a:'start'},
    {ko:'스몰렌스크', x:2526, y:652, dx:18, dy:34, a:'start'},
    {ko:'이즈미르', x:2173, y:1935, dx:0, dy:48, a:'middle'},
    {ko:'소치', x:2830, y:1441, dx:-30, dy:36, a:'end'},
    {ko:'소피아', x:1984, y:1529, dx:-24, dy:20, a:'end'},
    {ko:'스톡홀름', x:1653, y:150, dx:14, dy:38, a:'start'},
    {ko:'베네치아', x:1305, y:1291, dx:16, dy:-20, a:'start'},
    {ko:'바르샤바', x:1896, y:710, dx:14, dy:-36, a:'start'},
    {ko:'빈', x:1587, y:1067, dx:-20, dy:36, a:'end'},
    {ko:'빌뉴스', x:2226, y:639, dx:18, dy:26, a:'start'},
    {ko:'아테네', x:1926, y:1851, dx:0, dy:54, a:'middle'},
    {ko:'카디즈', x:242, y:1931, dx:0, dy:48, a:'middle'},
    {ko:'뮌헨', x:1256, y:1014, dx:0, dy:-40, a:'middle'},
    {ko:'자그레브', x:1552, y:1331, dx:18, dy:14, a:'start'},
    {ko:'취리히', x:1067, y:1199, dx:-26, dy:26, a:'end'}
  ];
  var CITY_IX = {};
  CITIES.forEach(function (c, i) { CITY_IX[c.ko] = i; });

  /* ================= 2. 노선 101개 — 실물 게임판 사진 1:1 대조 =================
     [출발, 도착, 칸수, 색, 옵션]
     dbl: 이중 노선의 두 번째 길 색 / tunnel: 1 → 터널 / ferry: N → 기관차 N장 필수 */
  var RD = [
    /* 스코틀랜드 · 잉글랜드 · 프랑스 */
    ['에든버러', '런던', 4, 'black', { dbl: 'orange' }],
    ['런던', '암스테르담', 2, 'grey', { ferry: 2, trim: 33 }],
    ['런던', '디에프', 2, 'grey', {dbl: 'grey', ferry: 1, trim: 40}],
    ['디에프', '브레스트', 2, 'orange', {trim: 34, bow: 8}],
    ['디에프', '브뤼셀', 2, 'green', {trim: 30, bow: -12}],
    ['디에프', '파리', 1, 'purple', { trim: 44 }],
    ['브레스트', '파리', 3, 'black', {trim: 56}],
    ['브레스트', '팜플로나', 4, 'purple', {via: [[497,1050], [529,1118], [552,1193], [566,1240], [565,1377], [531,1442]], trim: 103.8}],
    /* 저지대 · 독일 */
    ['파리', '브뤼셀', 2, 'yellow', {dbl: 'red', trim: 52, bow: -12}],
    ['파리', '프랑크푸르트', 3, 'white', {dbl: 'orange', trim: 48, bow: 12}],
    ['파리', '팜플로나', 4, 'blue', { dbl: 'green', via: [[670,1180],[655,1290],[640,1370],[625,1420]], trim: 52 }],
    ['파리', '마르세유', 4, 'grey', {trim: 40}],
    ['파리', '취리히', 3, 'grey', { tunnel: 1 }],
    ['브뤼셀', '암스테르담', 1, 'black'],
    ['브뤼셀', '프랑크푸르트', 2, 'blue'],
    ['암스테르담', '에센', 3, 'yellow', { bow: -103 }],
    ['암스테르담', '프랑크푸르트', 2, 'white', {trim: 44}],
    ['에센', '프랑크푸르트', 2, 'green', {trim: 24, bow: -29}],
    ['에센', '베를린', 2, 'blue', {trim: 56}],
    ['에센', '코펜하겐', 3, 'grey', { dbl: 'grey', ferry: 1 }],
    ['프랑크푸르트', '베를린', 3, 'black', {dbl: 'red', trim: 52, bow: 12}],
    ['프랑크푸르트', '뮌헨', 2, 'purple', {trim: 30, bow: 39}],
    /* 북해 · 스칸디나비아 · 발트 */
    ['코펜하겐', '스톡홀름', 3, 'yellow', { dbl: 'white' }],
    ['스톡홀름', '상트페테르부르크', 8, 'grey', { tunnel: 1, bow: -40, trim: 28.3 }],
    ['베를린', '그단스크', 4, 'grey', {trim: 33, bow: -27}],
    ['그단스크', '바르샤바', 2, 'grey', {trim: 30, bow: 12}],
    ['그단스크', '리가', 3, 'black'],
    /* 중부 유럽 */
    ['베를린', '바르샤바', 4, 'purple', {dbl: 'yellow', trim: 52}],
    ['베를린', '빈', 3, 'green'],
    ['바르샤바', '빈', 4, 'blue', {trim: 30, bow: -12}],
    ['바르샤바', '빌뉴스', 3, 'red', {trim: 40, bow: 16}],
    ['바르샤바', '키이우', 4, 'grey', {trim: 30, bow: 12}],
    ['빈', '뮌헨', 3, 'orange'],
    ['빈', '부다페스트', 1, 'red', { dbl: 'white' }],
    ['빈', '자그레브', 2, 'grey', {trim: 40}],
    ['뮌헨', '취리히', 2, 'yellow', { tunnel: 1 }],
    ['뮌헨', '베네치아', 2, 'blue', { tunnel: 1, trim: 34.5 }],
    ['취리히', '베네치아', 2, 'green', { tunnel: 1 }],
    ['취리히', '마르세유', 2, 'purple', { tunnel: 1, trim: 34.5 }],
    /* 이베리아 */
    ['마르세유', '팜플로나', 4, 'red', { bow: 24, trim: 25.3 }],
    ['마르세유', '바르셀로나', 4, 'grey', { bow: 75, trim: 55 }],
    ['마르세유', '로마', 4, 'grey', { tunnel: 1, via: [[1025,1425],[1080,1370],[1135,1320],[1195,1325],[1235,1365],[1255,1415],[1250,1465],[1270,1510]], trim: 56 }],
    ['팜플로나', '바르셀로나', 2, 'grey', {tunnel: 1, trim: 30, bow: -8}],
    ['팜플로나', '마드리드', 3, 'black', { dbl: 'white', tunnel: 1 }],
    ['바르셀로나', '마드리드', 2, 'yellow', {trim: 56}],
    ['마드리드', '리스본', 3, 'purple', {trim: 48, bow: 130}],
    ['마드리드', '카디즈', 3, 'orange', { bow: -121 }],
    ['리스본', '카디즈', 2, 'blue'],
    /* 이탈리아 */
    ['베네치아', '로마', 2, 'black'],
    ['베네치아', '자그레브', 2, 'grey'],
    ['로마', '브린디시', 2, 'white'],
    ['로마', '팔레르모', 4, 'grey', {ferry: 1, trim: 30, bow: 8}],
    ['브린디시', '팔레르모', 3, 'grey', { ferry: 1 }],
    ['브린디시', '아테네', 4, 'grey', {ferry: 1, bow: 48}],
    ['팔레르모', '이즈미르', 6, 'grey', {ferry: 2, trim: 52}],
    /* 발칸 */
    ['자그레브', '부다페스트', 2, 'orange'],
    ['자그레브', '사라예보', 3, 'red', { bow: 59 }],
    ['부다페스트', '사라예보', 3, 'purple'],
    ['부다페스트', '부쿠레슈티', 4, 'grey', {tunnel: 1, trim: 50, bow: 20}],
    ['부다페스트', '키이우', 6, 'grey', {tunnel: 1, trim: 60, bow: -12}],
    ['사라예보', '소피아', 2, 'grey', { tunnel: 1, bow: -52 }],
    ['사라예보', '아테네', 4, 'green', {trim: 24, bow: 24}],
    ['소피아', '부쿠레슈티', 2, 'grey', { tunnel: 1 }],
    ['소피아', '이스탄불', 3, 'blue', {trim: 36}],
    ['소피아', '아테네', 3, 'purple'],
    /* 튀르키예 · 흑해 */
    ['아테네', '이즈미르', 2, 'grey', {ferry: 1, trim: 30, bow: -12}],
    ['이스탄불', '앙카라', 2, 'grey', { tunnel: 1, trim: 32.5 }],
    ['이스탄불', '이즈미르', 2, 'grey', { tunnel: 1 }],
    ['이스탄불', '세바스토폴', 4, 'grey', { ferry: 2 }],
    ['부쿠레슈티', '키이우', 4, 'grey', { trim: 42 }],
    ['부쿠레슈티', '세바스토폴', 4, 'white'],
    ['부쿠레슈티', '이스탄불', 3, 'yellow', { trim: 32 }],
    ['세바스토폴', '로스토프나도누', 4, 'grey', { bow: -83 }],
    ['세바스토폴', '소치', 2, 'grey', { ferry: 1 }],
    ['세바스토폴', '에르주룸', 4, 'grey', { ferry: 2 }],
    ['로스토프나도누', '하르키우', 2, 'green', { bow: 54 }],
    ['로스토프나도누', '소치', 2, 'grey'],
    ['소치', '에르주룸', 3, 'red', {tunnel: 1, trim: 40}],
    ['앙카라', '이즈미르', 3, 'orange', { tunnel: 1 }],
    ['앙카라', '에르주룸', 3, 'black', { bow: 97 }],
    /* 우크라이나 · 러시아 */
    ['키이우', '하르키우', 4, 'grey', {trim: 48}],
    ['키이우', '스몰렌스크', 3, 'red', {trim: 27, bow: 73}],
    ['키이우', '빌뉴스', 2, 'grey', {trim: 40, bow: -16}],
    ['하르키우', '모스크바', 4, 'grey'],
    ['모스크바', '스몰렌스크', 2, 'orange', {trim: 40, bow: -8}],
    ['모스크바', '상트페테르부르크', 4, 'white', {trim: 27, bow: 17}],
    ['스몰렌스크', '빌뉴스', 3, 'yellow', { bow: 45 }],
    ['빌뉴스', '리가', 4, 'green'],
    ['빌뉴스', '상트페테르부르크', 4, 'blue', {trim: 44}],
    ['리가', '상트페테르부르크', 4, 'grey', { bow: 75, trim: 50 }]
  ];

  var ROUTES = [];
  (function buildRoutes() {
    var pairId = 0;
    RD.forEach(function (d) {
      var a = CITY_IX[d[0]], b = CITY_IX[d[1]], o = d[4] || {};
      if (a === undefined || b === undefined) { console.error('unknown city', d[0], d[1]); return; }
      var base = { ai: a, bi: b, n: d[2], tunnel: !!o.tunnel, ferry: o.ferry || 0, via: o.via || null, trim: o.trim || 0, bow: o.bow || 0 };
      if (o.dbl) {
        var i0 = ROUTES.length;
        var r0 = { ai: a, bi: b, n: d[2], color: d[3], tunnel: !!o.tunnel, ferry: o.ferry || 0, via: o.via || null, trim: o.trim || 0, bow: o.bow || 0, pair: pairId, side: 0, mate: i0 + 1 };
        var r1 = { ai: a, bi: b, n: d[2], color: o.dbl, tunnel: !!o.tunnel, ferry: o.ferry || 0, via: o.via || null, trim: o.trim || 0, bow: o.bow || 0, pair: pairId, side: 1, mate: i0 };
        ROUTES.push(r0, r1);
        pairId++;
      } else {
        base.color = d[3]; base.pair = -1; base.side = 0; base.mate = -1;
        ROUTES.push(base);
      }
    });
  })();
  var N_ROUTES = ROUTES.length;

  /* ================= 3. 목적지 카드 46장 (장거리 6 + 일반 40) — 실물 사진 대조 ================= */
  var TICKETS = [
    /* 장거리 6장 */
    { a: '코펜하겐', b: '에르주룸', pts: 21, long: 1 },
    { a: '카디즈', b: '스톡홀름', pts: 21, long: 1 },
    { a: '에든버러', b: '아테네', pts: 21, long: 1 },
    { a: '팔레르모', b: '모스크바', pts: 20, long: 1 },
    { a: '브레스트', b: '상트페테르부르크', pts: 20, long: 1 },
    { a: '리스본', b: '그단스크', pts: 20, long: 1 },
    /* 일반 40장 */
    { a: '베를린', b: '모스크바', pts: 12 },
    { a: '키이우', b: '상트페테르부르크', pts: 6 },
    { a: '베를린', b: '부쿠레슈티', pts: 8 },
    { a: '리가', b: '부쿠레슈티', pts: 10 },
    { a: '런던', b: '빈', pts: 10 },
    { a: '에센', b: '키이우', pts: 10 },
    { a: '암스테르담', b: '빌뉴스', pts: 12 },
    { a: '브레스트', b: '베네치아', pts: 8 },
    { a: '브뤼셀', b: '그단스크', pts: 9 },
    { a: '키이우', b: '소치', pts: 8 },
    { a: '바르샤바', b: '스몰렌스크', pts: 6 },
    { a: '취리히', b: '부다페스트', pts: 6 },
    { a: '프랑크푸르트', b: '스몰렌스크', pts: 13 },
    { a: '에든버러', b: '파리', pts: 7 },
    { a: '소피아', b: '이즈미르', pts: 5 },
    { a: '프랑크푸르트', b: '코펜하겐', pts: 3 },
    { a: '스몰렌스크', b: '로스토프나도누', pts: 8 },
    { a: '아테네', b: '빌뉴스', pts: 11 },
    { a: '취리히', b: '브린디시', pts: 6 },
    { a: '파리', b: '자그레브', pts: 7 },
    { a: '에르주룸', b: '로스토프나도누', pts: 5 },
    { a: '마드리드', b: '취리히', pts: 8 },
    { a: '마르세유', b: '에센', pts: 8 },
    { a: '스톡홀름', b: '빈', pts: 11 },
    { a: '자그레브', b: '브린디시', pts: 6 },
    { a: '바르셀로나', b: '뮌헨', pts: 8 },
    { a: '아테네', b: '앙카라', pts: 5 },
    { a: '로마', b: '이즈미르', pts: 8 },
    { a: '사라예보', b: '세바스토폴', pts: 8 },
    { a: '마드리드', b: '디에프', pts: 8 },
    { a: '런던', b: '베를린', pts: 7 },
    { a: '부다페스트', b: '소피아', pts: 5 },
    { a: '브레스트', b: '마르세유', pts: 7 },
    { a: '팔레르모', b: '이스탄불', pts: 8 },
    { a: '바르셀로나', b: '브뤼셀', pts: 8 },
    { a: '베네치아', b: '이스탄불', pts: 10 },
    { a: '앙카라', b: '하르키우', pts: 10 },
    { a: '베를린', b: '로마', pts: 9 },
    { a: '파리', b: '빈', pts: 8 },
    { a: '암스테르담', b: '팜플로나', pts: 7 }
  ];
  var N_TICKETS = TICKETS.length; /* 46 */
  TICKETS.forEach(function (t, i) {
    t.id = i; t.ai = CITY_IX[t.a]; t.bi = CITY_IX[t.b];
    if (t.ai === undefined || t.bi === undefined) console.error('unknown ticket city', t.a, t.b);
    t.long = t.long ? 1 : 0;
  });

  /* ================= 4. 육지 실루엣 · 바다 이름 (지도 배경) ================= */
  var LAND = "M66,1452 80,1492 78,1526 86,1560 86,1610 66,1632 78,1652 78,1672 64,1704 64,1794 88,1816 118,1886 176,1894 200,1908 204,1930 190,1948 190,1956 228,1994 270,1982 306,1952 324,1948 346,1934 372,1936 406,1922 474,1920 508,1878 552,1868 578,1816 588,1806 620,1792 622,1728 600,1706 604,1686 676,1610 720,1572 748,1568 754,1550 800,1518 798,1486 808,1470 834,1448 864,1438 884,1442 938,1476 940,1510 946,1520 992,1526 1014,1510 1038,1476 1022,1454 1026,1434 1068,1400 1096,1392 1112,1368 1148,1342 1162,1338 1178,1342 1192,1360 1204,1364 1228,1396 1224,1416 1200,1428 1196,1444 1212,1468 1212,1482 1264,1536 1272,1554 1272,1578 1312,1600 1340,1606 1386,1626 1396,1636 1400,1654 1436,1672 1450,1694 1472,1714 1508,1718 1520,1728 1524,1790 1504,1824 1516,1836 1524,1836 1530,1820 1578,1770 1578,1762 1556,1732 1556,1706 1574,1678 1600,1672 1604,1646 1624,1632 1622,1590 1582,1572 1554,1572 1538,1584 1516,1584 1488,1566 1468,1562 1424,1528 1422,1502 1402,1468 1396,1440 1376,1432 1348,1404 1328,1410 1314,1406 1300,1384 1296,1366 1300,1344 1312,1334 1332,1334 1352,1318 1368,1314 1394,1326 1414,1346 1448,1348 1466,1366 1482,1414 1500,1432 1516,1436 1534,1458 1556,1472 1570,1492 1636,1538 1652,1536 1674,1544 1716,1600 1712,1672 1706,1688 1728,1724 1726,1750 1756,1782 1754,1830 1766,1848 1792,1850 1818,1878 1814,1904 1830,1914 1858,1908 1932,1914 1946,1902 1972,1892 1978,1870 1962,1852 1962,1840 1970,1828 1966,1816 1942,1798 1932,1772 1900,1780 1886,1776 1874,1760 1874,1746 1898,1716 1920,1716 1940,1734 1958,1724 1978,1722 1984,1718 1988,1694 1998,1684 2036,1668 2080,1676 2100,1696 2100,1720 2086,1738 2088,1776 2076,1796 2092,1804 2104,1820 2100,1846 2118,1856 2140,1858 2152,1874 2148,1894 2124,1908 2140,1932 2136,1962 2146,1974 2172,1974 2208,1998 2228,1992 2314,1998 2360,1990 2422,1998 2458,1988 2502,1988 2524,1998 2876,1998 2888,1986 2888,1716 2870,1696 2828,1692 2816,1676 2816,1648 2826,1628 2820,1574 2834,1508 2856,1482 2888,1474 2888,122 2882,118 2088,118 2074,132 2074,148 2062,164 2016,178 1960,174 1948,164 1942,140 1920,136 1914,140 1912,168 1890,184 1892,226 1864,258 1876,278 1874,306 1858,330 1854,360 1838,394 1842,410 1838,430 1826,440 1804,442 1782,462 1762,462 1748,450 1738,450 1730,458 1726,484 1694,500 1692,538 1742,560 1798,556 1794,526 1814,506 1818,470 1842,454 1842,444 1854,428 1868,424 1920,452 1936,476 1938,498 1930,526 1932,562 1928,570 1892,596 1878,600 1864,596 1838,566 1830,564 1824,568 1822,596 1788,614 1756,612 1746,618 1726,618 1704,636 1686,642 1640,642 1572,652 1544,644 1530,654 1504,660 1490,672 1460,674 1440,682 1426,678 1410,662 1404,644 1372,640 1366,648 1386,656 1402,680 1398,700 1376,712 1312,708 1210,692 1196,680 1190,660 1158,656 1130,628 1130,614 1170,558 1188,552 1186,532 1224,472 1246,456 1250,424 1270,408 1286,382 1300,378 1314,382 1340,404 1344,428 1350,432 1378,416 1402,410 1460,406 1474,384 1474,352 1488,334 1510,326 1558,328 1578,310 1604,304 1624,264 1628,230 1644,208 1664,206 1680,190 1694,186 1708,190 1730,214 1794,162 1800,150 1780,136 1758,140 1738,156 1716,156 1686,118 1340,118 1334,122 1340,174 1364,226 1390,260 1390,276 1354,316 1308,328 1288,322 1278,312 1274,292 1280,272 1258,262 1246,246 1248,218 1266,192 1266,144 1256,140 1228,150 1204,192 1140,208 1124,242 1118,380 1144,422 1140,458 1154,476 1154,524 1128,554 1114,558 1094,552 1042,556 904,522 896,530 882,586 858,602 852,620 854,648 844,662 840,686 804,732 766,746 752,746 732,758 714,810 694,830 658,850 644,852 624,844 606,866 592,870 558,866 540,852 512,858 494,874 444,876 418,884 342,926 296,928 266,956 254,986 272,1018 286,1030 304,1038 334,1038 368,1024 382,1028 398,1044 416,1038 436,1040 462,1058 480,1086 480,1100 472,1114 478,1126 504,1130 516,1140 526,1160 528,1188 506,1216 526,1232 530,1246 550,1268 542,1306 520,1318 518,1326 520,1338 516,1360 520,1380 526,1400 522,1420 510,1438 496,1444 482,1440 468,1430 452,1426 398,1416 368,1422 278,1404 208,1408 184,1398 158,1398 134,1412 78,1430Z M288,120 280,140 286,166 304,186 304,200 292,216 276,222 274,238 292,262 308,258 330,264 342,280 342,292 326,316 312,320 298,316 272,284 250,286 210,270 184,288 156,290 116,314 132,340 132,354 120,370 94,374 70,368 64,372 64,486 74,500 64,532 64,620 78,636 100,638 126,628 142,610 162,606 186,590 254,578 288,506 286,464 302,440 302,400 320,350 342,338 366,350 388,342 402,346 420,378 446,398 450,458 480,462 498,448 518,448 542,480 542,498 530,514 508,518 502,534 476,556 462,560 448,556 424,526 424,482 382,468 368,472 372,496 360,516 388,532 392,558 372,582 352,592 326,592 318,604 328,618 380,638 392,654 392,666 372,690 358,698 344,724 328,738 322,756 298,772 298,782 328,792 352,768 370,760 406,764 430,732 448,726 462,730 486,750 520,734 550,742 558,734 562,684 574,668 588,664 618,668 630,678 634,714 668,710 694,684 714,676 722,666 722,660 706,648 702,628 732,598 726,534 708,516 670,514 658,504 626,428 626,404 594,366 570,352 558,330 546,294 546,274 528,226 512,206 490,202 478,192 474,166 496,134 498,122 492,118Z M1232,1932 1224,1926 1196,1924 1178,1904 1152,1896 1110,1906 1094,1918 1054,1926 1008,1914 984,1920 960,1916 938,1928 898,1938 876,1928 814,1924 732,1942 662,1942 606,1976 596,1992 622,1998 666,1982 696,1978 710,1982 726,1996 764,1990 786,1998 824,1998 858,1990 884,1998 934,1998 986,1982 1004,1984 1022,1998 1054,1990 1084,1998 1122,1998 1146,1988 1182,1998 1204,1992 1226,1996 1232,1988 1218,1970 1218,1956Z M1150,1480 1128,1504 1108,1516 1098,1538 1096,1556 1114,1596 1114,1608 1102,1624 1080,1634 1076,1648 1080,1680 1076,1702 1082,1728 1072,1744 1074,1774 1108,1798 1132,1772 1156,1760 1162,1738 1160,1692 1170,1678 1162,1630 1142,1606 1142,1594 1150,1582 1148,1554 1162,1524 1158,1488Z M1268,1876 1272,1888 1310,1910 1328,1928 1372,1944 1418,1994 1452,1986 1482,1948 1482,1940 1438,1904 1434,1882 1442,1864 1436,1860 1366,1872 1330,1856 1302,1858Z M754,436 756,446 780,466 806,468 850,486 858,482 858,472 872,446 872,438 854,420 804,388 792,394 792,406 778,424Z";
  var SEA = [
    {ko:'대서양', x:160, y:760, rot:-70},
    {ko:'북해', x:760, y:470, rot:0},
    {ko:'발트해', x:1600, y:392, rot:-20, size:30},
    {ko:'지중해', x:1010, y:1900, rot:-4},
    {ko:'흑해', x:2490, y:1630, rot:-10, size:30}
  ];
  /* 발트해 축소 — 그단스크·베를린이 육지 위에 오도록 남부 해안선을 북쪽으로 올린 땅 패치 */
  var LAND_PATCH = 'M1392,664 1430,640 1500,612 1570,582 1650,548 1720,520 1759,500 1772,468 1795,432 1830,402 1862,382 1900,382 2040,400 2040,640 1700,700 1480,720 1400,700 Z';
  var BALTIC_COAST = 'M1392,664 1430,640 1500,612 1570,582 1650,548 1720,520 1759,500 1772,468 1795,432 1830,402 1862,382';
  /* 흑해·아조프해 — 실물 사진처럼 땅 대신 바다로 (두 조각) */
  var SEA_PATCH = [
    'M2295,1440 2360,1410 2440,1420 2490,1430 2515,1390 2540,1330 2535,1380 2555,1410 2575,1440 2605,1440 2630,1410 2645,1370 2670,1320 2720,1360 2780,1395 2810,1430 2825,1470 2830,1560 2800,1630 2740,1680 2650,1710 2550,1730 2450,1740 2370,1720 2320,1680 2335,1670 2350,1600 2330,1520 2300,1470 Z',
    'M2660,1340 2700,1300 2760,1240 2810,1195 2850,1210 2860,1250 2840,1310 2790,1360 2740,1390 2690,1380 Z'
  ];

  /* ================= 5. 색 팔레트 ================= */
  /* 노선·기차 카드 색 8종 + 기관차.
     route 셀: fill/stroke/sw/dash (검정=차콜 실선 · 회색=쿨그레이 점선 · 흰색=순백 베이지 실선)
     손패·공개 카드: solid + ink (밝은 색=검정 글씨, 어두운 색=흰 글씨) */
  var RC = {
    red:    { ko: '빨강', bg: '#F3CBC5', ln: '#B4564B', solid: '#C8453B', dk: '#8A2823', ink: '#ffffff', fill: '#F3CBC5', stroke: '#B4564B', sw: 2, dash: '' },
    orange: { ko: '주황', bg: '#F9DEC0', ln: '#C27A33', solid: '#CC6A16', dk: '#9E5A1B', ink: '#2E1600', inkDark: 1, fill: '#F9DEC0', stroke: '#C27A33', sw: 2, dash: '' },
    yellow: { ko: '노랑', bg: '#F8EBB4', ln: '#C7A02B', solid: '#E8B831', dk: '#9C7412', ink: '#3A2A00', inkDark: 1, fill: '#F8EBB4', stroke: '#C7A02B', sw: 2, dash: '' },
    green:  { ko: '초록', bg: '#CAE3C8', ln: '#558F5B', solid: '#2F7D40', dk: '#1F5A2C', ink: '#ffffff', fill: '#CAE3C8', stroke: '#558F5B', sw: 2, dash: '' },
    blue:   { ko: '파랑', bg: '#C9DCF4', ln: '#4C7FBE', solid: '#2F6FC4', dk: '#244C87', ink: '#ffffff', fill: '#C9DCF4', stroke: '#4C7FBE', sw: 2, dash: '' },
    white:  { ko: '흰색', bg: '#FBF5E7', ln: '#B8A88A', solid: '#FAF4E6', dk: '#B8A88A', ink: '#4A3B22', inkDark: 1, fill: '#FFFFFF', stroke: '#C2B08D', sw: 2, dash: '' },
    black:  { ko: '검정', bg: '#D9D6D2', ln: '#24211E', solid: '#3E3934', dk: '#1F1C19', ink: '#ffffff', fill: '#8A8E99', stroke: '#7B7F8B', sw: 1.8, dash: '' },
    purple: { ko: '보라', bg: '#E0D0EC', ln: '#8A63A4', solid: '#7A4CA3', dk: '#5F3F7A', ink: '#ffffff', fill: '#E0D0EC', stroke: '#8A63A4', sw: 2, dash: '' },
    grey:   { ko: '회색', bg: '#E3E6EB', ln: '#7A818D', solid: '#C4C7CE', dk: '#5F6672', ink: '#262B33', inkDark: 1, fill: '#EFE9DA', stroke: '#C4B79B', sw: 1.8, dash: '5 4' },
    loco:   { ko: '기관차', bg: '#F1E3C4', ln: '#8A6A3A', solid: '#C9853B', dk: '#6B4A1E', ink: '#ffffff', fill: '#E8CFA4', stroke: '#8A6A3A', sw: 2, dash: '' }
  };
  var CARD_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'white', 'black', 'purple', 'loco'];
  var ROUTE_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'white', 'black', 'purple'];
  var PLAYER_COLORS = [
    { key: 'blue',   ko: '파란 기차', c: '#3F78C8', d: '#244C87', soft: '#DCE8F8' },
    { key: 'red',    ko: '빨간 기차', c: '#C9453E', d: '#8A2823', soft: '#F8DEDB' },
    { key: 'green',  ko: '초록 기차', c: '#4D9A5A', d: '#2E6839', soft: '#DBEEDD' },
    { key: 'yellow', ko: '노란 기차', c: '#E2B33A', d: '#9C7412', soft: '#FBEFC6' },
    { key: 'black',  ko: '검은 기차', c: '#3E3934', d: '#1F1C19', soft: '#E0DAD2' }
  ];
  var ROUTE_PTS = { 1: 1, 2: 2, 3: 4, 4: 7, 6: 15, 8: 21 };
  var TRAINS_PER_PLAYER = 45, STATIONS_PER_PLAYER = 3;

  /* ================= 6. 스타일 (한 번만 주입) ================= */
  var CSS = [
    /* ---- 껍데기 ---- */
    '.tt-root{position:absolute; inset:0; overflow:hidden; color:#3B2C1C; font-size:13px; background:radial-gradient(900px 460px at 8% -8%,#FFFAF0 0%,rgba(255,250,240,0) 60%),radial-gradient(820px 480px at 106% 112%,#F1DBBB 0%,rgba(241,219,187,0) 60%),linear-gradient(180deg,#FBF2E2 0%,#F4E5CE 100%);}',
    '.tt-root.has-hdr{padding-top:var(--hdr-h,48px);}',
    '.tt-root *{box-sizing:border-box;}',
    '.tt-root :where(button){font-family:inherit; cursor:pointer; border:none; background:none; color:inherit; padding:0;}',
    '.tt-root .bg-hdr{background:linear-gradient(180deg,#FFFDF8 0%,#F3E4CB 100%); border-bottom:2px solid #CDB28A; box-shadow:0 2px 10px rgba(96,68,32,.14);}',
    /* v2.7 — 상단 버튼을 캐스캐디아(.cs-homebtn / .cs-btn / .cs-btn.gold / .cs-ic)와 똑같은 모양·크기·색으로 통일 */
    '.tt-root .bg-hdr .bg-hbtn{display:inline-flex; align-items:center; justify-content:center; gap:6px; height:34px; padding:0 12px; border-radius:11px; background:#FFFDF7; border:1px solid #D9D1BD; font-weight:700; font-size:14px; letter-spacing:0; color:#33493C; white-space:nowrap; box-shadow:0 2px 0 #E3DCC9;}',
    '.tt-root .bg-hdr .bg-hbtn:hover{background:#FFFFFF;}',
    '.tt-root .bg-hdr .bg-hbtn.tt-gold{background:#F6E3B4; border-color:#D9B25C; color:#6A4B10;}',
    '.tt-root .bg-hdr .bg-hbtn.tt-gold:hover{background:#F6E3B4; filter:brightness(1.03);}',
    '.tt-root .bg-hdr .bg-hbtn.bg-hhome{display:inline-flex; align-items:center; justify-content:center; height:34px; padding:0 14px; border-radius:11px; background:#FFFDF7; border:1.5px solid #D9D1BD; font-weight:800; font-size:14px; letter-spacing:0; color:#33493C; box-shadow:0 2px 0 #E3DCC9; flex:none;}',
    '.tt-root .bg-hdr .bg-hbtn.bg-hhome:hover{background:#FFFFFF;}',
    '.tt-root .bg-hdr .bg-hbtn:active{transform:translateY(1px); box-shadow:none;}',
    '.tt-hic{width:1em; height:1em; display:inline-block; vertical-align:-0.14em; flex:none;}',
    '.tt-root svg text{font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Pretendard","Noto Sans KR","Malgun Gothic",sans-serif; -webkit-user-select:none; user-select:none;}',
    '.tt-card{background:#FFFDF7; border:1.5px solid #E3D3B8; border-radius:14px; box-shadow:0 2px 0 rgba(90,60,20,.06);}',

    /* ---- 설정 화면 ---- */
    '.tt-setup{height:100%; display:flex; flex-direction:column; padding:8px 14px 10px; gap:8px; overflow:hidden;}',
    '.tt-setup-main{flex:1 1 auto; min-height:0; display:flex; gap:12px;}',
    '.tt-setup-left{flex:1.12 1 0; min-width:0; display:flex; flex-direction:column; padding:12px 14px; gap:8px; min-height:0; overflow:hidden;}',
    '.tt-setup-right{flex:0.88 1 0; min-width:0; display:flex; flex-direction:column; gap:8px; min-height:0;}',
    '.tt-sc-head{display:flex; align-items:center; gap:8px;}',
    '.tt-step{width:26px; height:26px; border-radius:50%; background:linear-gradient(180deg,#C98643,#A66125); color:#fff; font-weight:900; font-size:14px; display:inline-flex; align-items:center; justify-content:center; flex:none; box-shadow:0 2px 0 #8A4E1C;}',
    '.tt-sc-title{font-size:17px; font-weight:900; letter-spacing:-.4px; color:#4A331C;}',
    '.tt-sc-hint{margin-left:auto; font-size:12px; font-weight:700; color:#9B8463;}',
    '.tt-count-row{display:flex; gap:8px;}',
    '.tt-count-btn{flex:1 1 0; height:58px; border-radius:12px; border:2px solid #E4D5BC; background:#FFFDF8; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; box-shadow:0 2px 0 #E4D5BC;}',
    '.tt-count-btn b{font-size:18px; font-weight:900; color:#5B4326; line-height:1.1;}',
    '.tt-count-btn small{font-size:10.5px; font-weight:800; color:#9C8562;}',
    '.tt-count-btn.on{border-color:#C98643; background:linear-gradient(180deg,#FFF4DA,#FBE6BC); box-shadow:0 2px 0 #C08A4C;}',
    '.tt-count-btn.on b{color:#8A4E1C;}',
    /* v2.8.1 — 1인 vs AI: AI 색 원은 플레이어 1과 같은 세로줄, 난이도 버튼은 AI 행 오른쪽 (위쪽 난이도 줄 제거) */
    '.tt-ai-btn{height:26px; padding:0 12px; border-radius:999px; font-size:12px; font-weight:900; border:1.5px solid #E0CDB0; background:#FFFDF7; color:#7A6446; white-space:nowrap;}',
    '.tt-ai-btn.on{background:linear-gradient(180deg,#E8A84C,#D0812E); color:#fff; border-color:#B36A20; box-shadow:0 2px 0 #9C5A19;}',
    '.tt-ai-name{flex:0 0 120px; width:120px; font-size:14px; font-weight:900; color:#4A331C; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}',
    '.tt-ai-lvset{margin-left:auto; display:flex; align-items:center; gap:4px; flex:none;}',
    '.tt-prow.tt-ai-row{background:linear-gradient(180deg,#FFF9EC,#FBF1DC); border-color:#E2C892;}',
    '.tt-prow.tt-ai-row .tt-pright{margin-left:6px;}',
    '.tt-dash{height:1.5px; background:repeating-linear-gradient(90deg,#E2D2B6 0 7px,transparent 7px 13px); margin:2px 0;}',
    '.tt-sub-title{font-size:14.5px; font-weight:900; color:#5B4326; display:flex; align-items:baseline; gap:6px;}',
    '.tt-sub-title small{font-size:11px; font-weight:700; color:#9B8463;}',
    '.tt-plist{display:flex; flex-direction:column; gap:6px;}',
    '.tt-prow{display:flex; align-items:center; gap:8px; height:46px; padding:0 10px; border-radius:12px; border:1.5px solid #EADCC5; background:#FFFCF5; position:relative;}',
    '.tt-prow.off{opacity:.45;}',
    '.tt-phue{width:26px; height:26px; border-radius:50%; background:var(--pc); box-shadow:inset 0 0 0 3px #fff, 0 0 0 1.5px var(--pc); flex:none;}',
    '.tt-pname-in{width:120px; height:32px; border-radius:9px; border:1.5px solid #E2D2B8; background:#fff; font-family:inherit; font-size:14px; font-weight:800; color:#3B2C1C; padding:0 8px; outline:none; -webkit-user-select:text; user-select:text;}',
    '.tt-pname-in:focus{border-color:#C98643; box-shadow:0 0 0 2px rgba(201,134,67,.18);}',
    '.tt-pcol{font-size:12px; font-weight:800; color:#6E563A; background:var(--psoft); border:1.5px solid #E6D6BC; border-radius:999px; padding:0 9px; height:24px; display:inline-flex; align-items:center; gap:5px; white-space:nowrap;}',
    '.tt-pcol i{width:9px; height:9px; border-radius:50%; background:var(--pc); display:inline-block;}',
    '.tt-pright{margin-left:auto; display:flex; align-items:center; gap:6px;}',
    '.tt-seat-btn{height:26px; padding:0 10px; border-radius:999px; font-size:11.5px; font-weight:900; border:1.5px solid #E0CDB0; background:#FFF8EA; color:#8A6A3F; white-space:nowrap;}',
    '.tt-seat-btn.on{background:linear-gradient(180deg,#E8A84C,#D0812E); color:#fff; border-color:#B36A20; box-shadow:0 2px 0 #9C5A19;}',
    '.tt-prow.off .tt-seat-btn{pointer-events:none;}',
    '.tt-palette{display:flex; gap:5px; align-items:center;}',
    '.tt-sw{width:22px; height:22px; border-radius:50%; border:2px solid #fff; box-shadow:0 0 0 1.5px #DCCBAE;}',
    '.tt-sw.on{box-shadow:0 0 0 2.5px #C98643;}',
    '.tt-sw:disabled{opacity:.25;}',
    '.tt-setup-note{font-size:11.5px; font-weight:800; color:#9B8463; line-height:1.45;}',
    '.tt-hero{position:relative; border-radius:14px; padding:12px 14px; background:linear-gradient(160deg,#FFF6E0 0%,#F6E4C0 100%); border:1.5px solid #E2C892; box-shadow:inset 0 0 0 4px rgba(255,255,255,.45); overflow:hidden;}',
    '.tt-hero-top{display:flex; justify-content:space-between; font-size:10.5px; font-weight:900; letter-spacing:1.2px; color:#A97A3A;}',
    '.tt-hero-route{display:flex; align-items:center; gap:10px; margin:6px 0 8px;}',
    '.tt-hero-city b{font-size:21px; font-weight:900; color:#5B3A16; display:block; line-height:1.1;}',
    '.tt-hero-city small{font-size:10px; font-weight:800; color:#A97A3A; letter-spacing:.6px;}',
    '.tt-hero-city.r{text-align:right;}',
    '.tt-hero-line{flex:1 1 auto; height:2px; border-top:2.5px dashed #C79C5C; position:relative; text-align:center;}',
    '.tt-hero-line i{position:absolute; left:50%; top:-15px; transform:translateX(-50%); font-style:normal; font-size:22px;}',
    '.tt-hero-meta{display:flex; gap:6px; align-items:center; flex-wrap:wrap;}',
    '.tt-hero-chip{font-size:11px; font-weight:800; color:#7A5A2E; background:rgba(255,255,255,.66); border:1.5px solid #E4CFA4; border-radius:999px; padding:2px 9px;}',
    '.tt-rules{flex:1 1 auto; min-height:0; padding:10px 13px 9px; display:flex; flex-direction:column; gap:6px; overflow:hidden;}',
    '.tt-tiles{display:flex; gap:6px;}',
    '.tt-tile{flex:1 1 0; background:#FFF8EC; border:1.5px solid #EADCC5; border-radius:11px; padding:5px 4px 4px; text-align:center;}',
    '.tt-tile b{display:block; font-size:16px; font-weight:900; color:#5B3A16; line-height:1.15;}',
    '.tt-tile small{font-size:10px; font-weight:800; color:#9B8463;}',
    '.tt-rlist{list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:4px;}',
    '.tt-rlist li{font-size:11.8px; line-height:1.42; color:#5A462D; font-weight:700; display:flex; gap:6px;}',
    '.tt-rlist li .ic{flex:none; width:16px; text-align:center;}',
    '.tt-rlist b{color:#8A4E1C;}',
    '.tt-palrow{display:flex; flex-wrap:wrap; gap:4px 8px; align-items:center; font-size:10.5px; font-weight:800; color:#7A6446; border-top:1px dashed #E6D6BC; padding-top:6px;}',
    '.tt-palrow i{width:11px; height:11px; border-radius:50%; display:inline-block; vertical-align:-1px; margin-right:3px; border:1px solid rgba(0,0,0,.18);}',
    '.tt-tip{font-size:11px; font-weight:800; color:#8A5A1E; background:#FFF4DC; border:1.5px solid #EBD09B; border-radius:9px; padding:4px 8px;}',
    '.tt-setup-foot{display:flex; align-items:center; gap:12px; height:48px; padding:0 4px;}',
    '.tt-foot-hint{font-size:12px; font-weight:800; color:#8D7553;}',
    '.tt-start-btn{margin-left:auto; height:46px; padding:0 30px; border-radius:13px; font-size:18px; font-weight:900; letter-spacing:-.3px; color:#FFF8EC; background:linear-gradient(180deg,#D0703F,#AC4B23); box-shadow:0 3px 0 #7E3517, 0 6px 14px rgba(120,60,20,.28);}',
    '.tt-start-btn:active{transform:translateY(2px); box-shadow:0 1px 0 #7E3517;}',

    /* ---- 플레이 화면 ---- */
    '.tt-play{height:100%; display:flex; flex-direction:column; padding:7px 10px 7px; gap:6px; overflow:hidden;}',
    '.tt-main{flex:1 1 auto; min-height:0; display:flex; gap:8px;}',
    '.tt-mapwrap{flex:1 1 auto; min-width:0; min-height:0; position:relative; display:flex; flex-direction:column; overflow:hidden; background:linear-gradient(180deg,#FFFDF7,#FBF4E6); border:1.5px solid #E3D3B8; border-radius:14px; box-shadow:0 2px 0 rgba(90,60,20,.06);}',
    '.tt-mapbox{position:relative; flex:1 1 auto; min-height:0; overflow:hidden; display:flex; align-items:center; justify-content:center; padding:3px 4px 0; touch-action:none; cursor:grab;}',
    '.tt-mapbox.grabbing{cursor:grabbing;}',
    '.tt-zoomctl{position:absolute; right:8px; bottom:8px; z-index:16; display:flex; gap:4px;}',
    '.tt-zoomctl button{width:30px; height:30px; border-radius:9px; background:rgba(255,252,244,.95); border:1.5px solid #C0A87F; color:#4A331C; font-weight:900; font-size:15px; line-height:1; box-shadow:0 2px 0 rgba(90,60,20,.2);}',
    '.tt-zoomctl button:active{transform:translateY(1px); box-shadow:none;}',
    '.tt-map-svg{width:100%; height:100%; display:block;}',
    '.tt-legend{flex:0 0 30px; display:flex; align-items:center; gap:10px; padding:0 12px; font-size:11.5px; font-weight:800; color:#6E563A; border-top:1px dashed #E6D6BC; background:#FFFCF4; white-space:nowrap; overflow:hidden;}',
    '.tt-legend .sp{margin-left:auto; color:#9B8463; font-weight:800;}',
    '.tt-lg-train{display:inline-block; width:18px; height:10px; border-radius:4px; margin-right:4px; vertical-align:-1px; box-shadow:inset 0 -2px 0 rgba(0,0,0,.2);}',
    '.tt-legend .sep{width:1px; height:14px; background:#E2D2B6;}',

    /* 지도 안 요소 */
    '.tt-map-svg .land{filter:drop-shadow(0 1px 0 rgba(120,90,40,.18));}',
    '.tt-map-svg .map-sea-lbl{font-size:40px; font-weight:800; fill:#AFA07F; letter-spacing:5px; opacity:.6; pointer-events:none;}',
    '.tt-map-svg .map-city-lbl{font-size:31px; font-weight:900; fill:#3F2C19; letter-spacing:.6px; paint-order:stroke; stroke:#FFF7E4; stroke-width:8.5px; stroke-linejoin:round; pointer-events:none;}',
    '.tt-map-svg .map-city-lbl.hl{fill:#7A3400; stroke:#FFE7A0; stroke-width:11px;}',
    '.tt-map-svg .hl-ring{fill:rgba(255,176,0,.22); stroke:#FF8F00; stroke-width:9; pointer-events:none;}',
    '.tt-map-svg .hl-ring2{fill:none; stroke:#FFF6DC; stroke-width:4; pointer-events:none;}',
    '.tt-map-svg .hl-pulse{fill:none; stroke:#FFB300; stroke-width:7; opacity:.9; pointer-events:none; transform-origin:0px 0px; animation:tthlp 1.15s ease-out infinite;}',
    '@keyframes tthlp{0%{transform:scale(.95); opacity:.95}100%{transform:scale(2.25); opacity:0}}',
    '.tt-map-svg .hl-pin{pointer-events:none;}',
    '.tt-map-svg .rt{cursor:default;}',
    '.tt-map-svg .rt-hit{fill:transparent; pointer-events:all;}',
    '.tt-map-svg .rt.clickable{cursor:pointer;}',
    '.tt-map-svg .rt.clickable:hover .rt-hl, .tt-map-svg .rt.sel .rt-hl{opacity:1;}',
    '.tt-map-svg .rt-hl{fill:#FFE9A8; opacity:0; transition:opacity .12s; pointer-events:none;}',
    '.tt-map-svg .route-dim{opacity:.22;}',
    '.tt-map-svg .city-dot{pointer-events:none;}',
    '.tt-map-svg .city-ring{fill:none; stroke:#F2B23A; stroke-width:12; opacity:0; pointer-events:none;}',
    '.tt-map-svg .city-pick .city-ring{opacity:.85;}',
    '.tt-map-svg .city-pick{cursor:pointer;}',
    '.tt-map-svg .city-pick:hover .city-ring{opacity:1; stroke:#E08A1E;}',
    '.tt-map-svg .claimed{pointer-events:none;}',
    '.tt-map-svg .claimed.dim{opacity:.16;}',
    '.tt-map-svg .claim-glow{fill:none; stroke:#FFD34E; stroke-width:14; opacity:.85; pointer-events:none;}',
    /* v2.8.1 — AI가 건드린 영역 강조(정적 · 애니메이션 0 · AI 기차 색): 노선·뽑은 카드 자리·기차역·목적지 덱
       v2.8.3 — 흰 헤일로(바탕선)·바깥 번짐 링을 없애고 한 줄 실선만: 노선 10.5 · 도시/기차역 링 10 (약 2.5~2.7px) */
    '.tt-map-svg .ai-frame-tint{fill:var(--aihi,#C9453E); opacity:.2; pointer-events:none;}',
    '.tt-map-svg .ai-frame{fill:none; stroke:var(--aihi,#C9453E); stroke-width:10.5; stroke-linejoin:round; pointer-events:none;}',
    '.tt-map-svg .ai-st-ring{fill:none; stroke:var(--aihi,#C9453E); stroke-width:10; pointer-events:none;}',
    '.tt-root .ai-hi{outline:3px solid var(--aihi,#C9453E); outline-offset:1.5px;}',
    '.tt-root .tt-ocard.ai-hi{overflow:visible; z-index:3; opacity:1 !important; filter:none !important;}',
    '.tt-root .tt-deck-card.ai-hi{opacity:1 !important; filter:none !important;}',
    '.tt-root .tt-bbtn.ai-hi[disabled]{opacity:1; pointer-events:none;}',
    '.tt-root .tt-ai-tag{position:absolute; top:-9px; left:50%; transform:translateX(-50%); height:17px; padding:0 4px; border-radius:999px; background:#FFFDF6; border:1.5px solid var(--aihi,#C9453E); font-size:10px; font-weight:900; line-height:14px; color:var(--aihi,#C9453E); white-space:nowrap; z-index:6; pointer-events:none; box-shadow:0 1px 2px rgba(60,35,10,.25);}',
    '.tt-root .tt-deck-card .tt-ai-tag{left:auto; right:-6px; transform:none;}',
    '.tt-map-svg .station{pointer-events:none;}',
    '.tt-map-svg .map-compass-lbl{font-size:30px; font-weight:900; fill:#8B6A42;}',

    /* 오른쪽 패널 */
    /* v2.8 — 카르카손·스플렌더·포켓몬과 같은 픽셀 두께: 2.5px 테두리
       v2.8.3 — 바깥 0 0 0 2px 옅은 링 제거(한 줄 실선) · 부드러운 그림자만 */
    '.tt-side{flex:0 0 406px; width:406px; display:flex; flex-direction:column; gap:6px; min-height:0; position:relative; padding:5px 6px 6px; border:2.5px solid var(--pcol,#C9A36B); border-radius:18px; box-shadow:0 3px 12px rgba(90,60,20,.12); background:rgba(255,253,247,.5);}',
    '.tt-pub{padding:7px 9px 6px; display:flex; flex-direction:column; gap:4px;}',
    '.tt-pub-hd{display:flex; align-items:center; gap:6px; min-height:28px; font-size:12.5px; font-weight:900; color:#5B4326;}',
    '.tt-pub-hd .tt-discard-chip{margin-left:2px;}',
    '.tt-pub-hd .pill{margin-left:auto; font-size:10.5px; font-weight:800; color:#8A6A3F; background:#FFF3DC; border:1px solid #EAD2A4; border-radius:999px; padding:1px 7px; white-space:nowrap;}',
    '.tt-replace{margin-left:auto; height:27px; padding:0 12px; border-radius:999px; font-size:12px; font-weight:900; color:#fff; background:linear-gradient(180deg,#E8892E,#C15E12); border:1.5px solid #8F3F06; box-shadow:0 2px 0 #7A3504; white-space:nowrap; animation:ttPulseBtn 1.1s ease-in-out infinite;}',
    '@keyframes ttPulseBtn{0%,100%{box-shadow:0 2px 0 #7A3504, 0 0 0 0 rgba(232,137,46,.65)}50%{box-shadow:0 2px 0 #7A3504, 0 0 0 6px rgba(232,137,46,0)}}',
    '.tt-pub.locked{border-color:#E08A2E; box-shadow:0 2px 0 rgba(90,60,20,.06), 0 3px 10px rgba(224,138,46,.3);}',
    '.tt-pub-row{display:flex; align-items:flex-start; gap:6px;}',
    '.tt-deck{display:flex; flex-direction:column; align-items:center; gap:2px; flex:none; width:62px;}',
    '.tt-deck-card{position:relative; width:54px; height:76px; border-radius:8px; border:1.5px solid #6B4C2A; box-shadow:0 2px 0 rgba(60,35,10,.35), 0 4px 8px rgba(60,35,10,.18); cursor:pointer; overflow:visible;}',
    '.tt-deck-card.dest{width:54px; height:76px; margin-top:0; border-color:#4F2F18;}',
    '.tt-deck-card:active{transform:translateY(1px);}',
    '.tt-deck-card.locked{filter:saturate(.55) brightness(.82);}',
    '.tt-deck-card.locked::after{content:"🔒"; position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-size:21px; background:rgba(40,24,8,.32); border-radius:7px; text-shadow:0 1px 2px rgba(0,0,0,.5);}',
    '.tt-deck-card:disabled{pointer-events:none;}',
    '.tt-deck-card b{position:absolute; right:-5px; bottom:-5px; min-width:24px; height:24px; border-radius:999px; background:#FFFDF5; border:2px solid #6B4C2A; font-size:11.5px; font-weight:900; color:#4A331C; display:flex; align-items:center; justify-content:center; padding:0 4px; box-shadow:0 1px 2px rgba(0,0,0,.25); z-index:2;}',
    '.tt-cback{position:absolute; inset:0; border-radius:7px; overflow:hidden; display:block; pointer-events:none;}',
    '.tt-cback svg{width:100%; height:100%; display:block;}',
    '.tt-deck-lab{font-size:10.5px; font-weight:900; color:#6E563A; white-space:nowrap; margin-top:6px;}',
    '.tt-discard-chip{font-size:10px; font-weight:900; color:#7A6446; background:#F4EAD6; border:1px solid #E0CDAF; border-radius:999px; padding:0 7px; line-height:16px; white-space:nowrap;}',
    '.tt-open{display:flex; gap:5px; flex:1 1 auto; justify-content:center; padding-top:8px;}',
    '.tt-ocard{position:relative; width:44px; height:62px; border-radius:7px; border:1.5px solid #C9B48E; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; cursor:pointer; box-shadow:0 2px 0 rgba(80,50,20,.25); overflow:hidden;}',
    '.tt-ocard:active{transform:translateY(1px);}',
    '.tt-ocard.empty{background:#F1E8D6; border-style:dashed; cursor:default; opacity:.55;}',
    '.tt-open.locked .tt-ocard:not(.empty){opacity:.6; filter:saturate(.55);}',
    '.tt-open.locked .tt-ocard .oc-cnt{display:none;}',
    '.tt-ocard .oc-ic{width:24px; height:18px; display:block;}',
    '.tt-ocard .oc-ic svg{width:100%; height:100%; display:block;}',
    '.tt-ocard .oc-nm{font-size:9.5px; font-weight:900; line-height:1; opacity:.92;}',
    '.tt-ocard.loco{background:linear-gradient(120deg,#D2473E 0%,#E59B36 30%,#E7C744 50%,#5BA866 68%,#4E88D2 85%,#8A5DA5 100%);}',
    '.tt-ocard.loco .oc-nm{color:#fff; text-shadow:0 1px 1px rgba(0,0,0,.45);}',
    '.tt-ocard .oc-cnt{position:absolute; right:2px; top:2px; font-size:9.5px; font-weight:900; background:#FFFDF5; border-radius:999px; padding:0 4px; color:#4A331C; display:none;}',
    '.tt-open.asked .tt-ocard:not(.empty) .oc-cnt{display:block;}',

    '.tt-opps{padding:4px 10px; display:flex; flex-direction:column; gap:2px; flex:none;}',
    '.tt-opp{display:flex; align-items:center; gap:6px; height:23px; font-size:12px; font-weight:800; color:#5B4326;}',
    '.tt-opp .dot{width:10px; height:10px; border-radius:50%; flex:none;}',
    '.tt-opp .nm{font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:110px;}',
    '.tt-opp .seat{font-size:10px; font-weight:900; color:#fff; background:#D0812E; border-radius:999px; padding:0 6px; line-height:16px;}',
    '.tt-opp .st{margin-left:auto; font-size:11.5px; color:#7A6446; white-space:nowrap;}',
    '.tt-opp .st b{color:#4A331C; font-weight:900;}',
    '.tt-opp .sc{margin-left:6px; min-width:46px; text-align:center; font-size:11.5px; font-weight:900; color:#fff; background:#8E5D31; border-radius:999px; padding:1px 7px;}',
    '.tt-opp.turn{background:#FFF3DC; border-radius:8px; box-shadow:inset 0 0 0 1.5px #EBCB8E;}',

    '.tt-mine{padding:6px 9px 7px; display:flex; flex-direction:column; gap:4px; flex:none; border-color:#D9BE8B; background:linear-gradient(180deg,#FFFDF7,#FCF5E6);}',
    '.tt-mine-hd{display:flex; align-items:center; gap:6px; font-size:13px; font-weight:900; color:#4A331C;}',
    '.tt-mine-hd .dot{width:12px; height:12px; border-radius:50%; box-shadow:0 0 0 1.5px #fff;}',
    '.tt-mine-nm{max-width:112px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;}',
    '.tt-turn-pill{font-size:10.5px; font-weight:900; color:#fff; background:linear-gradient(180deg,#E08A2E,#C46A1C); border-radius:999px; padding:1px 7px; white-space:nowrap;}',
    '.tt-mine-st{margin-left:auto; font-size:11.5px; font-weight:800; color:#7A6446; white-space:nowrap;}',
    '.tt-mine-st b{color:#4A331C; font-weight:900;}',
    '.tt-score-pill{flex:none; font-size:12px; font-weight:900; color:#fff; background:#8E5D31; border-radius:999px; padding:2px 10px; white-space:nowrap;}',
    '.tt-hand-meta{font-size:10.5px; font-weight:800; color:#8A7355; display:flex; justify-content:flex-start;}',
    '.tt-hand{display:flex; gap:4px;}',
    '.tt-htile{flex:1 1 0; height:46px; border-radius:8px; border:1.5px solid #C9B48E; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:0; position:relative; box-shadow:0 2px 0 rgba(80,50,20,.22);}',
    '.tt-htile.zero{opacity:.34; box-shadow:none;}',
    '.tt-htile.loco{background:linear-gradient(120deg,#D2473E 0%,#E59B36 30%,#E7C744 50%,#5BA866 68%,#4E88D2 85%,#8A5DA5 100%);}',
    '.tt-htile .hc{font-size:15px; font-weight:900; line-height:1; color:inherit; text-shadow:0 1px 1px rgba(0,0,0,.2);}',
    '.tt-htile.dark-ink .hc, .tt-htile.dark-ink .hn{text-shadow:none;}',
    '.tt-htile.loco .hc{color:#fff; text-shadow:0 1px 1px rgba(0,0,0,.45);}',
    '.tt-htile .hn{font-size:9.5px; font-weight:900; line-height:1.1; color:inherit; opacity:.95;}',
    '.tt-htile.loco .hn{color:#fff; text-shadow:0 1px 1px rgba(0,0,0,.45);}',
    '.tt-htile .hico{position:absolute; left:3px; top:3px; width:14px; height:10px; opacity:.8;}',
    '.tt-htile .hico svg{width:100%; height:100%; display:block;}',

    '.tt-tix{flex:1 1 auto; min-height:0; padding:5px 9px 4px; display:flex; flex-direction:column; gap:4px; overflow:hidden;}',
    '.tt-tix-hd{display:flex; align-items:center; gap:6px; font-size:12.5px; font-weight:900; color:#5B4326; flex:none;}',
    '.tt-tix-hd .cnt{margin-left:auto; font-size:11px; font-weight:900; color:#3E7A46; background:#E6F3E4; border:1px solid #BFDCAE; border-radius:999px; padding:1px 8px; white-space:nowrap;}',
    '.tt-tix-scroll{flex:1 1 auto; min-height:0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); grid-auto-rows:92px; gap:6px; overflow-y:auto; overflow-x:hidden; padding:2px 2px 2px; scrollbar-width:thin; align-content:start;}',
    '.tt-tix-scroll::-webkit-scrollbar{width:6px;}',
    '.tt-tix-scroll::-webkit-scrollbar-thumb{background:#D9C7A8; border-radius:3px;}',
    '.tt-tcard{min-width:0; height:92px; border-radius:10px; border:1.5px solid #D8C6A8; background:linear-gradient(180deg,#FFFDF7,#F6EBDA); padding:4px 6px 4px; display:flex; flex-direction:column; gap:1px; position:relative; box-shadow:0 2px 0 rgba(90,60,20,.12); text-align:center; cursor:pointer;}',
    '.tt-tcard.long{border-color:#6D8FC2; background:linear-gradient(180deg,#F4F8FF,#E4EEFA);}',
    '.tt-tcard.done{border-color:#7FB07A; background:linear-gradient(180deg,#F7FCF3,#E6F3E0);}',
    '.tt-tcard.hi{border-color:#E8892E; border-width:2px; box-shadow:0 2px 0 #C07A2A;}',
    '.tt-tcard .tc-top{display:flex; justify-content:space-between; align-items:center; font-size:9px; font-weight:900; color:#8A7355;}',
    '.tt-tcard.long .tc-top{color:#3F6296;}',
    '.tt-tcard .tc-pts{font-size:15px; font-weight:900; color:#8A4E1C; line-height:1;}',
    '.tt-tcard.long .tc-pts{color:#2E5488;}',
    '.tt-tcard .tc-pts small{font-size:8px; margin-left:1px;}',
    '.tt-tcard .tc-route{flex:1 1 auto; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; font-size:11.5px; font-weight:900; color:#4A331C; line-height:1.18; text-align:center; overflow:hidden;}',
    '.tt-tcard .tc-route .tc-arrow{font-size:12px; color:#B08A52; line-height:1;}',
    '.tt-tcard .tc-st{font-size:9.5px; font-weight:900; text-align:center; border-radius:6px; padding:1px 0; background:#F1E7D5; color:#8A7355;}',
    '.tt-tcard.done .tc-st{background:#DCEFD6; color:#2E6B37;}',
    '.tt-tix-note{flex:none; font-size:10px; font-weight:800; color:#9B8463; text-align:center;}',

    /* 하단 상태 바 */
    '.tt-bar{flex:0 0 42px; display:flex; align-items:center; gap:8px; padding:0 10px; background:#FFFDF7; border:1.5px solid #E3D3B8; border-radius:13px; box-shadow:0 2px 0 rgba(90,60,20,.06);}',
    '.tt-bar .tt-bar-right{margin-left:auto; display:flex; align-items:center; gap:6px; flex:none;}',
    '.tt-bar .bdot{width:12px; height:12px; border-radius:50%; flex:none; box-shadow:0 0 0 1.5px #fff, 0 0 0 2.5px rgba(90,60,20,.15);}',
    '.tt-bar .bmain{flex:1 1 auto; font-size:13px; font-weight:900; color:#4A331C; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0;}',
    '.tt-bar .bhint{font-size:11.5px; font-weight:700; color:#8A7355; margin-left:5px;}',
    '.tt-bbtn{flex:none; height:30px; padding:0 12px; border-radius:10px; font-size:12px; font-weight:900; color:#5A4327; background:#FFFDF8; border:1.5px solid #DECDB1; box-shadow:0 2px 0 #D8C5A5; white-space:nowrap;}',
    '.tt-bbtn.tt-pass{height:32px; padding:0 15px; font-size:13px;}',
    '.tt-bbtn:active{transform:translateY(1px); box-shadow:none;}',
    '.tt-bbtn.on{background:linear-gradient(180deg,#FFF0C9,#F8DD9E); border-color:#D9AE5C;}',
    '.tt-bbtn[disabled]{opacity:.42; pointer-events:none;}',
    '.tt-bbtn.pri{background:linear-gradient(180deg,#D0703F,#AC4B23); color:#FFF8EC; border-color:#8C3D1C; box-shadow:0 2px 0 #7E3517;}',
    /* v2.8 — AI 차례 상태 바 */
    '.tt-bar.tt-ai-turn{border-color:#E7C27A; box-shadow:0 2px 0 rgba(90,60,20,.06);}',

    /* 지도 위 팝업 (오른쪽 상황판은 가리지 않는다) */
    '.tt-pop{position:absolute; z-index:20; left:50%; top:50%; transform:translate(-50%,-50%); width:452px; max-width:94%; background:#FFFDF7; border:2px solid #C98643; border-radius:16px; box-shadow:0 14px 34px rgba(70,40,10,.34); padding:12px 14px 12px; display:flex; flex-direction:column; gap:8px;}',
    '.tt-pop.small{width:392px;}',
    /* 목적지 뽑기 팝업 — 왼쪽 지도를 가리지 않도록 오른쪽 상단(공용 카드·플레이어 자리) 위에 */
    '.tt-pop.tp-pop{left:0; top:0; transform:none; width:100%; max-width:none; padding:8px 10px 9px; gap:6px; border-radius:14px; z-index:34;}',
    '.tt-pop.tp-pop .tt-pop-hd{font-size:13.5px;}',
    '.tt-pop.tp-pop .tt-pop-hd .x{width:26px; height:26px;}',
    '.tt-pop.tp-pop .tt-pick{display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px;}',
    '.tt-pop.tp-pop .tt-pkcard{width:auto; height:140px; padding:5px 6px; gap:2px;}',
    '.tt-pop.tp-pop .tt-pkcard .pkt{font-size:9.5px;}',
    '.tt-pop.tp-pop .tt-pkcard .pkp{font-size:17px;}',
    '.tt-pop.tp-pop .tt-pkcard .pkr{font-size:12.5px; line-height:1.15;}',
    '.tt-pop.tp-pop .tt-pkcard .pks{font-size:10px; padding:2px 0;}',
    '.tt-pop.tp-pop .tt-pop-foot .note{font-size:10.5px;}',
    '.tt-pop.tp-pop .tt-pbtn{height:32px; padding:0 12px; font-size:12.5px;}',
    '.tt-pop-hd{display:flex; align-items:center; gap:7px; font-size:15px; font-weight:900; color:#4A331C; line-height:1.25;}',
    '.tt-pop-hd .x{margin-left:auto; width:28px; height:28px; border-radius:9px; border:1.5px solid #E0CDB0; background:#FFF8EA; font-size:13px; font-weight:900; color:#7A6446; flex:none;}',
    '.tt-pop-sub{font-size:12px; font-weight:800; color:#7A6446; line-height:1.4;}',
    '.tt-pop-sub b{color:#8A4E1C;}',
    '.tt-route-line{display:flex; align-items:center; gap:6px; font-size:14px; font-weight:900; color:#4A331C; flex-wrap:wrap;}',
    '.tt-badge{display:inline-flex; align-items:center; gap:3px; font-size:10.5px; font-weight:900; border-radius:999px; padding:1px 7px; border:1px solid; white-space:nowrap;}',
    '.tt-badge.tunnel{background:#F2E7D2; border-color:#C9B48E; color:#6B4A1E;}',
    '.tt-badge.ferry{background:#E3EEF9; border-color:#A9C2E4; color:#2F5488;}',
    '.tt-badge.dbl{background:#F3E4F7; border-color:#CDB2DA; color:#654384;}',
    '.tt-opts{display:flex; flex-direction:column; gap:5px;}',
    '.tt-optlab{font-size:11px; font-weight:900; color:#8A7355;}',
    '.tt-optrow{display:flex; flex-wrap:wrap; gap:5px;}',
    '.tt-opt{display:inline-flex; align-items:center; gap:5px; height:32px; padding:0 9px; border-radius:10px; border:1.5px solid #DFCFB4; background:#FFFCF5; font-size:12px; font-weight:900; color:#4A331C; box-shadow:0 2px 0 rgba(120,90,40,.14);}',
    '.tt-opt .cc{display:inline-flex; align-items:center; gap:3px; padding:1px 6px; border-radius:7px; border:1px solid rgba(0,0,0,.16); font-size:11.5px;}',
    '.tt-opt.on{border-color:#C98643; background:linear-gradient(180deg,#FFF3D4,#F9E1AB); box-shadow:0 2px 0 #C08A4C;}',
    '.tt-opt:disabled{opacity:.35; pointer-events:none;}',
    '.tt-pop .cc{display:inline-flex; align-items:center; gap:3px; padding:1px 6px; border-radius:7px; border:1px solid rgba(0,0,0,.16); font-size:11.5px; font-weight:900; vertical-align:1px; margin:0 2px;}',
    '.tt-pop .tt-t-res .cc{margin:0; padding:2px 7px; font-size:12px;}',
    '.tt-pop-foot{display:flex; gap:8px; justify-content:flex-end; align-items:center;}',
    '.tt-pop-foot .note{margin-right:auto; flex:1 1 auto; min-width:0; font-size:11px; font-weight:800; color:#9B8463; line-height:1.35;}',
    '.tt-pbtn{flex:none; white-space:nowrap; height:36px; padding:0 16px; border-radius:11px; font-size:13.5px; font-weight:900; border:1.5px solid #D8C5A5; background:#FFFDF8; color:#5A4327; box-shadow:0 2px 0 #D8C5A5;}',
    '.tt-pbtn:active{transform:translateY(1px); box-shadow:none;}',
    '.tt-pbtn.pri{background:linear-gradient(180deg,#D0703F,#AC4B23); color:#FFF8EC; border-color:#8C3D1C; box-shadow:0 2px 0 #7E3517;}',
    '.tt-pbtn.give{background:linear-gradient(180deg,#F3EADB,#E7D9C2); border-color:#D0BC9B; box-shadow:0 2px 0 #C0AB88;}',
    '.tt-pbtn[disabled]{opacity:.4; pointer-events:none; box-shadow:none;}',

    /* 노선 연결 — 내 손패에서 낼 카드 직접 고르기 */
    '.tt-pop.claim-pop{width:472px;}',
    '.tt-cpick-lab{font-size:11px; font-weight:900; color:#8A7355;}',
    '.tt-cpick-lab small{font-size:10.5px; font-weight:800; color:#A08A6A; margin-left:4px;}',
    '.tt-cpick{display:flex; flex-wrap:wrap; gap:6px;}',
    '.tt-cwrap{position:relative; flex:0 0 auto; width:84px; height:70px;}',
    '.tt-ctile{position:relative; width:100%; height:100%; border-radius:11px; border:1.5px solid #D8C5A5; background:#FFFDF8; display:flex; flex-direction:column; align-items:flex-start; justify-content:center; gap:1px; padding:5px 22px 5px 13px; text-align:left; opacity:.5; overflow:hidden;}',
    '.tt-ctile .tt-ctile-bar{position:absolute; left:0; top:0; bottom:0; width:7px;}',
    '.tt-ctile .tt-ctile-nm{font-size:11.5px; font-weight:900; color:#4A331C; line-height:1.15; white-space:nowrap;}',
    '.tt-ctile .tt-ctile-cnt{font-size:10px; font-weight:800; color:#8A7355; line-height:1.2; white-space:nowrap;}',
    '.tt-ctile .tt-ctile-cnt b{color:#5B4326; font-weight:900;}',
    '.tt-ctile .tt-ctile-sel{font-size:10px; font-weight:800; color:#A08A6A; line-height:1.2; white-space:nowrap;}',
    '.tt-ctile .tt-ctile-sel b{font-weight:900;}',
    '.tt-ctile .tt-ctile-chk{position:absolute; right:4px; top:4px; width:18px; height:18px; border-radius:50%; background:#5C3817; color:#FFF7E6; font-size:11px; font-weight:900; display:none; align-items:center; justify-content:center; line-height:1;}',
    '.tt-ctile.on{opacity:1; background:#FFFFFF; border:2px solid #5C3817; box-shadow:0 2px 0 rgba(92,56,23,.22); padding:4px 22px 4px 13px;}',
    '.tt-ctile.on .tt-ctile-chk{display:flex;}',
    '.tt-ctile.on .tt-ctile-sel, .tt-ctile.on .tt-ctile-sel b{color:#8A4E1C;}',
    '.tt-ctile.none{opacity:.2; pointer-events:none;}',
    '.tt-ctile:active{transform:translateY(1px);}',
    '.tt-cwrap.on .tt-ctile{padding-bottom:21px;}',
    '.tt-ctile-min{position:absolute; left:12px; bottom:3px; width:24px; height:17px; border-radius:7px; background:#FFF3DC; border:1.5px solid #C98643; color:#8A4E1C; font-size:13px; font-weight:900; line-height:1; display:flex; align-items:center; justify-content:center;}',
    '.tt-ctile-min:active{transform:translateY(1px);}',
    '.tt-cpick-status{font-size:11.5px; font-weight:900; color:#7A6446; background:#FBF3E4; border:1.5px dashed #E0CDAF; border-radius:9px; padding:4px 9px; line-height:1.3; min-height:26px; display:flex; align-items:center;}',
    '.tt-cpick-status.ok{color:#2E6B37; background:#EEF7EA; border:1.5px solid #BFDCAE;}',

    /* 종료 조건(남은 기차 2개 이하) 달성 알림 팝업 */
    '.tt-endpop{position:absolute; inset:0; z-index:45; background:rgba(58,40,18,.48); display:flex; align-items:center; justify-content:center; padding:14px;}',
    '.tt-endbox{width:440px; max-width:96%; background:#FFFDF7; border:2px solid #C98643; border-radius:16px; box-shadow:0 14px 34px rgba(70,40,10,.34); padding:14px 16px 13px; display:flex; flex-direction:column; gap:9px;}',
    '.tt-endhd{display:flex; align-items:center; gap:8px; font-size:17px; font-weight:900; color:#8A4E1C; letter-spacing:-.3px;}',
    '.tt-endsub{font-size:12.5px; font-weight:800; color:#6B4A1E; line-height:1.5;}',
    '.tt-endsub b{color:#8A4E1C;}',
    '.tt-endlist{display:flex; flex-direction:column; gap:4px;}',
    '.tt-endrow{display:flex; align-items:center; gap:7px; height:30px; padding:0 9px; border-radius:9px; border:1.5px solid #EADCC5; background:#FFFCF5; font-size:12.5px; font-weight:900; color:#4A331C;}',
    '.tt-endrow i{width:11px; height:11px; border-radius:50%; flex:none;}',
    '.tt-endrow .who{margin-left:auto; font-size:11.5px; font-weight:900; color:#2E6B37; white-space:nowrap;}',
    '.tt-endrow .who.zero{color:#A08A6A;}',
    '.tt-endrow.by{border-color:#E0B05C; background:#FFF4DC;}',
    '.tt-endtag{font-size:10px; font-weight:900; color:#fff; background:#D0812E; border-radius:999px; padding:0 6px; line-height:16px; white-space:nowrap;}',
    '.tt-endnote{font-size:12px; font-weight:900; color:#6B3E0E; background:#FFF4DC; border:1.5px solid #EBD09B; border-radius:10px; padding:6px 10px; text-align:center;}',
    '.tt-endfoot{display:flex; justify-content:flex-end;}',

    /* 터널 팝업 */
    '.tt-tunnel{width:470px;}',
    '.tt-tcards{display:flex; gap:10px; justify-content:center; padding:2px 0;}',
    '.tt-tcard-flip{position:relative; width:76px; height:106px; border-radius:9px; border:1.5px solid #6B4C2A; background-size:cover; background-position:center; box-shadow:0 3px 0 rgba(60,35,10,.32), 0 6px 12px rgba(60,35,10,.2); cursor:pointer; transition:transform .12s; padding:0; overflow:hidden;}',
    '.tt-tcard-flip.revealed{cursor:default; border-color:#C9B48E; box-shadow:0 3px 0 rgba(60,35,10,.22);}',
    '.tt-tcard-flip:not(.revealed):hover{transform:translateY(-3px);}',
    '.tt-tcard-flip .fc{position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; font-size:12px; font-weight:900;}',
    '.tt-tcard-flip .fc .ic{width:34px; height:26px;}',
    '.tt-tcard-flip .fc .ic svg{width:100%; height:100%;}',
    '.tt-tcard-flip.match{outline:3px solid #E08A2E; outline-offset:1px;}',
    '.tt-t-flip-tip{text-align:center; font-size:12px; font-weight:800; color:#7A6446; min-height:18px;}',
    '.tt-t-flip-tip b{color:#B3561E;}',
    '.tt-t-res{display:flex; align-items:center; justify-content:center; gap:8px; font-size:13.5px; font-weight:900; color:#4A331C; flex-wrap:wrap;}',
    '.tt-t-res.bad{color:#A63A2C;}',
    '.tt-t-res.ok{color:#2E6B37;}',

    /* 목적지 고르기 · 초기 목적지 선택 */
    '.tt-pick{display:flex; gap:10px; justify-content:center;}',
    '.tt-pkcard{width:128px; height:172px; border-radius:11px; border:2px solid #D8C6A8; background:linear-gradient(180deg,#FFFDF7,#F4E9D6); padding:7px 8px; display:flex; flex-direction:column; gap:4px; box-shadow:0 2px 0 rgba(90,60,20,.14); text-align:left;}',
    '.tt-pkcard.long{border-color:#6D8FC2; background:linear-gradient(180deg,#F4F8FF,#E3EDFA);}',
    '.tt-pkcard.on{border-color:#C98643; border-width:2.5px; box-shadow:0 3px 0 #C08A4C; transform:translateY(-3px);}',
    '.tt-pkcard .pkt{display:flex; justify-content:space-between; align-items:baseline; font-size:10px; font-weight:900; color:#8A7355;}',
    '.tt-pkcard.long .pkt{color:#3F6296;}',
    '.tt-pkcard .pkp{font-size:20px; font-weight:900; color:#8A4E1C; line-height:1;}',
    '.tt-pkcard.long .pkp{color:#2E5488;}',
    '.tt-pkcard .pkr{flex:1 1 auto; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; font-size:14px; font-weight:900; color:#4A331C;}',
    '.tt-pkcard .pks{font-size:11px; font-weight:900; text-align:center; border-radius:7px; padding:3px 0; background:#F1E7D5; color:#8A7355;}',
    '.tt-pkcard.on .pks{background:#FCE7BC; color:#8A4E1C;}',

    /* 초기 목적지 선택 화면 — 왼쪽 지도 + 오른쪽 목적지 카드 */
    '.tt-init{height:100%; display:flex; padding:8px 12px 10px; gap:8px; overflow:hidden;}',
    '.tt-init-main{flex:1 1 auto; min-width:0; min-height:0; display:flex; gap:10px;}',
    '.tt-init-map{flex:1.08 1 0; min-width:0; min-height:0; display:flex; flex-direction:column; overflow:hidden; padding:4px 5px 5px; position:relative;}',
    '.tt-init-map .tt-mapbox{flex:1 1 auto; min-height:0;}',
    /* v2.8.3 — 초기 목적지 선택 화면 오른쪽 패널도 플레이 화면(.tt-side)처럼 지금 고르는 플레이어 색 한 줄 실선 테두리 + 부드러운 그림자 */
    '.tt-init-side{flex:0 0 452px; width:452px; min-height:0; display:flex; flex-direction:column; gap:7px; padding:10px 12px 10px; border:2.5px solid var(--pcol,#C9A36B); border-radius:18px; box-shadow:0 2px 8px var(--pcolsoft,rgba(201,163,107,.18));}',
    '.tt-init-hd{display:flex; align-items:center; gap:6px; flex:none;}',
    '.tt-init-who{display:inline-flex; align-items:center; gap:5px; font-size:13px; font-weight:900; color:#5B4326; white-space:nowrap;}',
    '.tt-init-who i{width:12px; height:12px; border-radius:50%; flex:none;}',
    '.tt-init-title{font-size:16px; font-weight:900; color:#4A331C; letter-spacing:-.3px; white-space:nowrap;}',
    '.tt-init-prog{margin-left:auto; display:flex; gap:4px; align-items:center;}',
    '.tt-init-prog i{width:21px; height:21px; border-radius:50%; background:#EDE2CE; color:#9B8463; font-style:normal; display:inline-flex; align-items:center; justify-content:center; font-size:10.5px; font-weight:900;}',
    '.tt-init-prog i.done{background:#DCEFD6; color:#2E6B37;}',
    '.tt-init-prog i.cur{background:linear-gradient(180deg,#E08A2E,#C46A1C); color:#fff;}',
    '.tt-init-sub{display:flex; align-items:baseline; gap:8px; padding:4px 9px; border-radius:9px; background:#FFF5DF; border:1.5px solid #EBD09B; flex:none;}',
    '.tt-init-sub b{font-size:14.5px; font-weight:900; color:#8A4E1C;}',
    '.tt-init-sub span{font-size:11px; font-weight:800; color:#8A6A3F;}',
    '.tt-init-cards{flex:1 1 auto; min-height:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); grid-template-rows:repeat(2,minmax(0,1fr)); gap:8px;}',
    '.tt-icard{position:relative; min-height:0; border-radius:13px; border:2px solid #D8C6A8; background:linear-gradient(180deg,#FFFDF7,#F4E9D6); padding:8px 10px; display:flex; flex-direction:column; gap:4px; text-align:left; box-shadow:0 2px 0 rgba(90,60,20,.14); cursor:pointer;}',
    '.tt-icard.long{border-color:#6D8FC2; background:linear-gradient(180deg,#F7FAFF,#E3EDFA);}',
    '.tt-icard.on{border-color:#C98643; border-width:2.5px; box-shadow:0 3px 0 #C08A4C;}',
    '.tt-icard.hi{border-color:#E8892E; border-width:2.5px; box-shadow:0 3px 0 #D07C25;}',
    '.tt-icard .ic-top{display:flex; justify-content:space-between; align-items:baseline;}',
    '.tt-icard .ic-kind{font-size:12px; font-weight:900; color:#6B4A1E; background:#F1E3C6; border:1px solid #E0C897; border-radius:999px; padding:1px 9px;}',
    '.tt-icard.long .ic-kind{color:#fff; background:#4D75AD; border-color:#34598E;}',
    '.tt-icard .ic-pts{font-size:27px; font-weight:900; color:#8A4E1C; line-height:1;}',
    '.tt-icard.long .ic-pts{color:#2E5488;}',
    '.tt-icard .ic-pts small{font-size:11px; margin-left:1px;}',
    '.tt-icard .ic-route{flex:1 1 auto; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; font-size:18px; font-weight:900; color:#3F2C19; line-height:1.2; text-align:center;}',
    '.tt-icard .ic-route i{font-style:normal; font-size:13px; color:#B08A52; line-height:1;}',
    '.tt-icard .ic-state{font-size:11.5px; font-weight:900; text-align:center; border-radius:8px; padding:4px 0; background:#F1E7D5; color:#8A7355;}',
    '.tt-icard.on .ic-state{background:#FCE7BC; color:#8A4E1C;}',
    '.tt-icard .ic-check{position:absolute; right:7px; top:36px; font-size:13px; color:#fff; background:#C98643; width:20px; height:20px; border-radius:50%; display:none; align-items:center; justify-content:center;}',
    '.tt-icard.on .ic-check{display:flex;}',
    '.tt-init-foot{display:flex; align-items:center; gap:8px; flex:none; padding-top:2px;}',
    '.tt-init-note{font-size:13px; font-weight:900; color:#6B3E0E; white-space:nowrap;}',
    '.tt-init-hint{font-size:11px; font-weight:800; color:#9B8463; line-height:1.25; flex:1 1 auto; min-width:0;}',
    '.tt-init-foot .tt-start-btn{margin-left:0; flex:none; height:42px; padding:0 18px; font-size:15px;}',

    /* 점수보기 화면 */
    '.tt-score{height:100%; display:flex; flex-direction:column; padding:8px 14px 10px; gap:8px; overflow:hidden;}',
    '.tt-win{display:flex; align-items:center; gap:12px; padding:9px 16px; border-radius:14px; background:linear-gradient(90deg,#FFF6DC,#FBE7B4); border:2px solid #D9AE5C; box-shadow:0 2px 0 #C9994A;}',
    '.tt-win .medal{font-size:30px;}',
    '.tt-win b{font-size:21px; font-weight:900; color:#6B3E0E;}',
    '.tt-win b em{font-style:normal; color:#B3561E;}',
    '.tt-win small{display:block; font-size:12px; font-weight:800; color:#8A6A3F; margin-top:1px;}',
    '.tt-win .rp{margin-left:auto; display:flex; gap:6px;}',
    '.tt-win .rp span{font-size:11px; font-weight:900; color:#7A5A2E; background:rgba(255,255,255,.6); border:1.5px solid #E4CFA4; border-radius:999px; padding:2px 10px; white-space:nowrap;}',
    '.tt-ranks{flex:1 1 auto; min-height:0; display:flex; gap:8px;}',
    '.tt-rk{flex:1 1 0; min-width:0; display:flex; flex-direction:column; padding:9px 10px; border-radius:14px; border:1.5px solid #E3D3B8; background:#FFFDF7; box-shadow:0 2px 0 rgba(90,60,20,.06); position:relative; overflow:hidden; cursor:pointer;}',
    '.tt-rk.sel{border-color:#C98643; border-width:2.5px; box-shadow:0 2px 0 #C08A4C;}',
    '.tt-rk.win{border-color:#D9AE5C; background:linear-gradient(180deg,#FFFDF5,#FFF6DF);}',
    '.tt-rk-top{display:flex; align-items:center; gap:6px; flex-wrap:wrap;}',
    '.tt-rk-medal{height:26px; min-width:58px; padding:0 9px; border-radius:999px; background:#8E5D31; color:#fff; font-weight:900; font-size:13.5px; display:inline-flex; align-items:center; justify-content:center; flex:none; white-space:nowrap; gap:2px;}',
    '.tt-rk.win .tt-rk-medal{background:linear-gradient(180deg,#E8A84C,#C4761F);}',
    '.tt-tag{font-size:11.5px; font-weight:900; border-radius:999px; padding:1px 8px; border:1px solid #E0CDB0; background:#FFF8EA; color:#8A6A3F; white-space:nowrap;}',
    '.tt-tag.win{background:#FBE3AC; border-color:#D9AE5C; color:#7A4A10;}',
    '.tt-tag.seat{background:#FCE9D2; border-color:#E7B77D; color:#A3541A;}',
    '.tt-rk-name{display:flex; align-items:center; gap:6px; font-size:17.5px; font-weight:900; color:#4A331C; margin-top:4px;}',
    '.tt-rk-name i{width:13px; height:13px; border-radius:50%; flex:none;}',
    '.tt-rk-total{display:flex; align-items:baseline; gap:3px; margin-top:2px;}',
    '.tt-rk-total b{font-size:38px; font-weight:900; color:#6B3E0E; line-height:1;}',
    '.tt-rk-total span{font-size:13px; font-weight:900; color:#8A6A3F;}',
    '.tt-rk-total small{margin-left:auto; font-size:12px; font-weight:800; color:#A08A6A;}',
    '.tt-rk-list{flex:1 1 auto; min-height:0; display:flex; flex-direction:column; gap:5px; margin-top:6px; border-top:1px dashed #E6D6BC; padding-top:6px; overflow:hidden;}',
    '.tt-rk-item{display:flex; align-items:baseline; gap:4px; font-size:14px; font-weight:900; color:#5B4326;}',
    '.tt-rk-item .k{flex:none;}',
    '.tt-rk-item .v{margin-left:auto; font-size:15.5px; font-weight:900; white-space:nowrap;}',
    '.tt-rk-item .v.plus{color:#2E7A3E;}',
    '.tt-rk-item .v.minus{color:#B03A2C;}',
    '.tt-rk-item .v.zero{color:#A08A6A;}',
    '.tt-rk-sub{font-size:12px; font-weight:700; color:#8A7657; line-height:1.3; margin:-1px 0 3px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;}',
    '.tt-rk-foot{display:flex; align-items:baseline; gap:4px; border-top:1.5px solid #EADCC5; margin-top:4px; padding-top:4px;}',
    '.tt-rk-foot span{font-size:12.5px; font-weight:900; color:#8A6A3F;}',
    '.tt-rk-foot b{margin-left:auto; font-size:26px; font-weight:900; color:#6B3E0E;}',
    '.tt-score-foot{display:flex; align-items:center; gap:10px;}',
    '.tt-sf-hint{font-size:11.5px; font-weight:800; color:#8A7355;}',
    '.tt-final-btn{height:40px; padding:0 18px; border-radius:12px; font-size:14px; font-weight:900; background:#FFFDF8; border:1.5px solid #DECDB1; color:#5A4327; box-shadow:0 2px 0 #D8C5A5;}',
    '.tt-final-btn.pri{background:linear-gradient(180deg,#D0703F,#AC4B23); color:#FFF8EC; border-color:#8C3D1C; box-shadow:0 2px 0 #7E3517;}',

    /* 최종 보드 보기 오버레이 */
    '.tt-final{position:absolute; inset:0; z-index:40; background:rgba(58,40,18,.55); display:flex; align-items:center; justify-content:center; padding:14px;}',
    '.tt-final-in{width:100%; height:100%; display:flex; flex-direction:column; gap:6px; padding:10px 12px; background:#FFFDF7; border:2px solid #C98643; border-radius:16px; box-shadow:0 18px 40px rgba(40,20,0,.4); overflow:hidden;}',
    '.tt-final-hd{display:flex; align-items:center; gap:8px; font-size:16px; font-weight:900; color:#4A331C; flex:none;}',
    '.tt-final-hd .x{margin-left:auto; height:32px; padding:0 14px; border-radius:10px; border:1.5px solid #DECDB1; background:#FFF8EA; font-size:13px; font-weight:900; color:#5A4327;}',
    '.tt-final-body{flex:1 1 auto; min-height:0; display:flex; gap:10px;}',
    '.tt-final-map{position:relative; flex:1 1 auto; min-width:0; min-height:0; display:flex; align-items:center; justify-content:center;}',
    '.tt-final-side{flex:0 0 250px; display:flex; flex-direction:column; gap:6px; overflow-y:auto; padding-right:2px;}',
    '.tt-final-side h4{margin:0; font-size:12px; font-weight:900; color:#8A6A3F;}',
    '.tt-fk{font-size:11.5px; font-weight:800; color:#5B4326; border:1.5px solid #EADCC5; border-radius:9px; padding:4px 7px; display:flex; gap:5px; align-items:baseline; background:#FFFCF5;}',
    '.tt-fk.done{border-color:#BFDCAE; background:#F4FBF0;}',
    '.tt-fk b{margin-left:auto; font-weight:900; white-space:nowrap;}',
    '.tt-fk.done b{color:#2E7A3E;}',
    '.tt-fk.miss b{color:#B03A2C;}',
    /* v2.8.4 — 최종 보드 「유럽 익스프레스」 줄: 누르면 그 플레이어의 가장 긴 연속 노선을 지도에 정적 강조(토글) */
    '.tt-fk.tt-exp-btn{width:100%; display:grid; grid-template-columns:1fr auto; align-items:baseline; column-gap:5px; row-gap:1px; font-family:inherit; text-align:left; cursor:pointer; padding:4px 7px 5px;}',
    '.tt-fk.tt-exp-btn:hover{border-color:#D9AE5C; background:#FFF6DF;}',
    '.tt-fk.tt-exp-btn.on{border-color:#E08A1E; background:#FFE9A8; box-shadow:0 0 0 2px rgba(224,138,30,.22);}',
    '.tt-fk.tt-exp-btn:disabled{cursor:default; opacity:.55;}',
    '.tt-fk.tt-exp-btn:disabled:hover{border-color:#EADCC5; background:#FFFCF5;}',
    '.tt-fk.tt-exp-btn .tt-exp-sub{grid-column:1 / -1; font-size:10px; font-weight:800; color:#8A6A3F; line-height:1.25; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}',
    '.tt-fk.tt-exp-btn.on .tt-exp-sub{color:#7A3E00;}',
    '.tt-fk.tt-exp-btn b.plus{color:#2E7A3E;}',
    '.tt-fk.tt-exp-btn b.zero{color:#A08A6A;}',
    '.tt-fk.tt-final-total{border-color:#D9AE5C; background:#FFF6DF;}',
    '.tt-fk.tt-final-total span{font-weight:900; color:#6B3E0E;}',
    '.tt-fk.tt-final-total b{font-size:16px; color:#B3561E;}',
    '.tt-exp-chip{flex:none; height:27px; padding:0 12px; border-radius:999px; background:#FFF3CC; border:2px solid #E08A1E; color:#7A3E00; font-size:12px; font-weight:900; display:inline-flex; align-items:center; gap:5px; box-shadow:0 1px 3px rgba(60,35,10,.15); white-space:nowrap;}',
    /* 최장 연속 노선 강조(정적 · 애니메이션 0): 금색 후광 + 굵은 금색 프레임(트레인 아래에 깔아 기차는 그대로 보임) + 양 끝 도시 링 */
    '.tt-map-svg .claimed.subdim{opacity:.26;}',
    '.tt-map-svg .exp-glow{fill:#FFC640; opacity:.24; pointer-events:none;}',
    '.tt-map-svg .exp-frame{fill:none; stroke:#E08A1E; stroke-width:13; stroke-linejoin:round; pointer-events:none;}',
    '.tt-map-svg .exp-end{fill:none; stroke:#E08A1E; stroke-width:9; pointer-events:none;}',

    /* v2.7 점수표 모달 */
    '.tt-modal{position:absolute; inset:0; z-index:70; background:rgba(58,40,18,.5); display:flex; align-items:center; justify-content:center; padding:14px;}',
    '.tt-modal-box{width:372px; max-width:96%; background:#FFFDF7; border:2px solid #C98643; border-radius:16px; box-shadow:0 16px 36px rgba(40,20,0,.4); padding:13px 16px 14px; display:flex; flex-direction:column; gap:9px;}',
    '.tt-modal-hd{display:flex; align-items:center; gap:7px; color:#4A331C;}',
    '.tt-modal-hd h3{margin:0; font-size:17px; font-weight:900; color:#4A331C;}',
    '.tt-modal-ic{font-size:18px; line-height:1;}',
    '.tt-modal-hd .x{margin-left:auto; width:28px; height:28px; border-radius:9px; border:1.5px solid #E0CDB0; background:#FFF8EA; font-size:13px; font-weight:900; color:#7A6446; flex:none;}',
    '.tt-stbl{width:100%; border-collapse:separate; border-spacing:0; border:1.5px solid #E3D3B8; border-radius:11px; overflow:hidden; font-size:15px; font-weight:900; color:#4A331C;}',
    '.tt-stbl th{background:#F7E7C6; color:#7A5A2E; font-size:12.5px; font-weight:900; padding:6px 12px; text-align:left; border-bottom:1.5px solid #E3D3B8;}',
    '.tt-stbl th:last-child{text-align:right;}',
    '.tt-stbl td{padding:5px 12px; border-bottom:1px solid #F0E5D1;}',
    '.tt-stbl tr:last-child td{border-bottom:none;}',
    '.tt-stbl tbody tr:nth-child(even) td{background:#FBF5E8;}',
    '.tt-stbl td.pts{text-align:right; color:#8A4E1C; font-size:17px;}',
    '.tt-sbonus{display:flex; flex-direction:column; gap:5px;}',
    '.tt-sbrow{display:flex; align-items:center; gap:6px; height:36px; padding:0 11px; border-radius:10px; background:#FFF4DC; border:1.5px solid #EBD09B; font-size:14px; font-weight:900; color:#5B4326;}',
    '.tt-sbrow b{margin-left:auto; font-size:16px; font-weight:900; color:#8A4E1C; white-space:nowrap;}',
    '.tt-sbnote{font-size:11.5px; font-weight:800; color:#9B8463; text-align:center; line-height:1.35;}',

    /* 토스트 */
    '.tt-toast{position:absolute; left:50%; bottom:60px; transform:translateX(-50%); z-index:60; background:rgba(60,40,16,.94); color:#fff; padding:9px 18px; border-radius:999px; font-weight:900; font-size:13.5px; box-shadow:0 8px 20px rgba(0,0,0,.3); pointer-events:none; white-space:nowrap;}',

    /* 덱에서 뽑은 기차 카드 앞면 잠깐 공개 (1.2초 또는 탭으로 닫기) */
    '.tt-reveal{position:absolute; inset:0; z-index:80; background:rgba(46,30,12,.36); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; cursor:pointer; animation:ttFadeIn .12s ease-out;}',
    '.tt-reveal-card{width:150px; height:208px; border-radius:15px; border:3px solid #FFF8E8; box-shadow:0 16px 36px rgba(30,16,0,.45), 0 0 0 2px rgba(60,35,10,.35); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; position:relative; animation:ttPopIn .18s cubic-bezier(.2,1.4,.5,1);}',
    '.tt-reveal-card .rv-ic{width:78px; height:56px;}',
    '.tt-reveal-card .rv-ic svg{width:100%; height:100%; display:block;}',
    '.tt-reveal-card .rv-nm{font-size:22px; font-weight:900; line-height:1;}',
    '.tt-reveal-card .rv-sub{font-size:11.5px; font-weight:900; opacity:.85; letter-spacing:.5px;}',
    '.tt-reveal-hint{font-size:12.5px; font-weight:800; color:#FFF6E2; text-shadow:0 1px 3px rgba(0,0,0,.55);}',
    '@keyframes ttFadeIn{from{opacity:0}to{opacity:1}}',
    '@keyframes ttPopIn{0%{transform:scale(.7); opacity:0}100%{transform:scale(1); opacity:1}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('bg-ttr-style')) return;
    var st = document.createElement('style');
    st.id = 'bg-ttr-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ================= 8. 공통 헬퍼 ================= */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hexToRgba(hex, a) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return 'rgba(201,163,107,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function zeroHand() { var h = {}; CARD_COLORS.forEach(function (c) { h[c] = 0; }); return h; }
  function addCard(hand, c, n) { hand[c] = (hand[c] || 0) + (n === undefined ? 1 : n); }
  function removeCard(hand, c, n) { hand[c] = Math.max(0, (hand[c] || 0) - (n || 1)); }
  function handTotal(hand) { var t = 0; CARD_COLORS.forEach(function (c) { t += (hand[c] || 0); }); return t; }
  function buildTrainDeck() {
    var d = [];
    CARD_COLORS.forEach(function (c) { if (c === 'loco') return; for (var i = 0; i < 12; i++) d.push(c); });
    for (var k = 0; k < 14; k++) d.push('loco');
    return shuffle(d);
  }
  function fmtSigned(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }

  var DEFAULT_SEATS = [
    { name: '플레이어 1', colorIdx: 0 },
    { name: '플레이어 2', colorIdx: 1 },
    { name: '플레이어 3', colorIdx: 2 },
    { name: '플레이어 4', colorIdx: 3 },
    { name: '플레이어 5', colorIdx: 4 }
  ];

  /* ================= 9. 상태 저장 · 불러오기 ================= */
  var S = null;
  var els = { root: null };
  var toastTimer = null;

  /* ---- v2.8.3 — 기관차 실루엣 단일 원본 ----
     목적지 덱 뒷면(cbackTicketSVG) 기관차 모양을 그대로 추출: 폭 24(-12..12) · 높이 18.8(-9.4..9.4),
     중심 (0,0), 왼쪽(-x)을 보고 있다. 4곳(맵 페리·기차 덱 뒷면·기차 카드·목적지 덱 뒷면)이 모두 이 모양을 쓴다.
     winFill을 생략하면 창을 구멍(evenodd)으로 뚫어 뒤 배경이 비친다. */
  function locoShapeHTML(fill, winFill) {
    var cab = winFill
      ? '<rect x="0" y="-9.4" width="12" height="12" rx="2.4"/>'
      : '<path fill-rule="evenodd" d="M2.4,-9.4 H9.6 A2.4,2.4 0 0 1 12,-7 V0.2 A2.4,2.4 0 0 1 9.6,2.6 H2.4 A2.4,2.4 0 0 1 0,0.2 V-7 A2.4,2.4 0 0 1 2.4,-9.4 Z M4,-6.8 H7.4 A1,1 0 0 1 8.4,-5.8 V-3.8 A1,1 0 0 1 7.4,-2.8 H4 A1,1 0 0 1 3,-3.8 V-5.8 A1,1 0 0 1 4,-6.8 Z"/>';
    return '<g fill="' + fill + '">' +
      '<rect x="-12" y="-4.4" width="22" height="9" rx="2.6"/>' +
      cab +
      '<rect x="-8" y="-8.8" width="3.6" height="5" rx="1.1"/>' +
      (winFill ? '<rect x="3" y="-6.8" width="5.4" height="4" rx="1" fill="' + winFill + '"/>' : '') +
      '<circle cx="-5" cy="6.6" r="2.8"/><circle cx="8" cy="6.6" r="2.8"/>' +
    '</g>';
  }

  /* ---- 카드 뒷면 (실물 사진 참고 · 깔끔한 SVG 디자인) ---- */
  function cbackTrainSVG() {
    var ticks = '';
    for (var i = 0; i < 12; i++) {
      var a = i * Math.PI / 6;
      var r1 = i % 3 === 0 ? 11.5 : 13.2;
      var x1 = 30 + Math.sin(a) * r1, y1 = 37 - Math.cos(a) * r1;
      var x2 = 30 + Math.sin(a) * 15.6, y2 = 37 - Math.cos(a) * 15.6;
      ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#8A6A38" stroke-width="' + (i % 3 === 0 ? 1.5 : 0.9) + '"/>';
    }
    return '<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect x="0" y="0" width="60" height="84" rx="6" fill="#2E6C9B"/>' +
      '<rect x="2.2" y="2.2" width="55.6" height="79.6" rx="5" fill="none" stroke="#143A58" stroke-width="2.2"/>' +
      '<rect x="5.2" y="5.2" width="49.6" height="73.6" rx="4" fill="none" stroke="#D8B56A" stroke-width="1.1"/>' +
      '<circle cx="7.6" cy="7.6" r="1.5" fill="#E9CD8C"/><circle cx="52.4" cy="7.6" r="1.5" fill="#E9CD8C"/>' +
      '<circle cx="7.6" cy="76.4" r="1.5" fill="#E9CD8C"/><circle cx="52.4" cy="76.4" r="1.5" fill="#E9CD8C"/>' +
      '<circle cx="30" cy="35" r="18.5" fill="#F6EFD9" stroke="#D8B56A" stroke-width="1.6"/>' +
      ticks +
      '<path d="M30,23 L30,35 L37.5,39" fill="none" stroke="#4B3A22" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="30" cy="35" r="1.8" fill="#4B3A22"/>' +
      '<g transform="translate(22.5,51.5) scale(0.95)">' + locoShapeHTML('#1E2D3A') + '</g>' +
      '<g fill="#D8B56A" opacity=".85"><rect x="14" y="67" width="32" height="1.5" rx=".7"/><rect x="20" y="71" width="20" height="1.5" rx=".7"/></g>' +
    '</svg>';
  }
  function cbackTicketSVG() {
    return '<svg viewBox="0 0 60 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect x="0" y="0" width="60" height="84" rx="6" fill="#7A4A2C"/>' +
      '<rect x="2.2" y="2.2" width="55.6" height="79.6" rx="5" fill="none" stroke="#3F2412" stroke-width="2.2"/>' +
      '<rect x="5.2" y="5.2" width="49.6" height="73.6" rx="4" fill="#8A5634" stroke="#E2C48A" stroke-width="1.3"/>' +
      '<path d="M8,17 H52 M8,61 H52" stroke="#E2C48A" stroke-width="1" opacity=".8"/>' +
      '<text x="30" y="13.4" text-anchor="middle" font-family="Georgia,serif" font-size="8.6" font-weight="700" letter-spacing="1.5" fill="#F8E8C4">TICKET</text>' +
      /* v2.8.3 — 카드 안 틀(5.2..54.8 × 5.2..78.8) 중심 (30,42)에 기관차 중심을 정확히 맞춘다 */
      '<g transform="translate(30,42) scale(1.05)">' + locoShapeHTML('#F3DDAF', '#7A4A2C') + '</g>' +
      '<g fill="#F0D6A4" opacity=".8"><rect x="15" y="66" width="30" height="1.5" rx=".7"/><rect x="15" y="70" width="30" height="1.5" rx=".7"/><rect x="20" y="74" width="20" height="1.5" rx=".7"/></g>' +
      '<circle cx="8.6" cy="8.6" r="1.4" fill="#E2C48A"/><circle cx="51.4" cy="8.6" r="1.4" fill="#E2C48A"/><circle cx="8.6" cy="75.4" r="1.4" fill="#E2C48A"/><circle cx="51.4" cy="75.4" r="1.4" fill="#E2C48A"/>' +
    '</svg>';
  }
  function cardBackHTML(kind) {
    return '<span class="tt-cback" aria-hidden="true">' + (kind === 'ticket' ? cbackTicketSVG() : cbackTrainSVG()) + '</span>';
  }

  /* ---- 덱에서 뽑은 기차 카드 앞면 잠깐 공개 ---- */
  var revealCard = null;
  var revealTimer = null;
  function hideReveal() {
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
    revealCard = null;
    var el = document.getElementById('ttReveal'); if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function revealHTML() {
    if (!revealCard) return '';
    var c = revealCard, cc = RC[c] || RC.loco;
    var isLoco = c === 'loco';
    var bg = isLoco ? 'linear-gradient(130deg,#C8453B 0%,#CC6A16 26%,#E8B831 48%,#2F7D40 68%,#2F6FC4 86%,#7A4CA3 100%)' : cc.solid;
    var ink = isLoco ? '#ffffff' : cc.ink;
    return '<div id="ttReveal" class="tt-reveal" role="dialog" aria-label="뽑은 기차 카드">' +
      '<div class="tt-reveal-card" style="background:' + bg + '; color:' + ink + ';">' +
        '<span class="rv-ic">' + trainGlyph() + '</span>' +
        '<span class="rv-nm">' + (isLoco ? '기관차' : cc.ko) + '</span>' +
        '<span class="rv-sub">기차 덱에서 뽑음</span>' +
      '</div>' +
      '<div class="tt-reveal-hint">탭하면 닫혀요</div>' +
    '</div>';
  }
  function showReveal(c) {
    if (revealTimer) { clearTimeout(revealTimer); revealTimer = null; }
    revealCard = c;
    revealTimer = setTimeout(function () {
      revealTimer = null; revealCard = null;
      var el = document.getElementById('ttReveal'); if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 1200);
    var old = document.getElementById('ttReveal'); if (old && old.parentNode) old.parentNode.removeChild(old);
    if (!els.root) return;
    var tmp = document.createElement('div'); tmp.innerHTML = revealHTML();
    if (tmp.firstChild) els.root.appendChild(tmp.firstChild);
  }

  /* ---- 지도 두 손가락 확대/축소 + 드래그 이동 ---- */
  var MAP_W = 764, MAP_H = 536, MAP_MAXK = 3.6;
  var mapZoom = { k: 1, x: 0, y: 0 };
  var mapPtrs = {}, mapPinch = null, mapDrag = null, mapSuppressClick = false;
  function resetMapZoom() { mapZoom.k = 1; mapZoom.x = 0; mapZoom.y = 0; }
  function clampMapZoom() {
    mapZoom.k = Math.max(1, Math.min(MAP_MAXK, mapZoom.k));
    var w = MAP_W / mapZoom.k, h = MAP_H / mapZoom.k;
    mapZoom.x = Math.max(0, Math.min(MAP_W - w, mapZoom.x));
    mapZoom.y = Math.max(0, Math.min(MAP_H - h, mapZoom.y));
  }
  function applyMapZoom() {
    if (!els.root) return;
    var w = MAP_W / mapZoom.k, h = MAP_H / mapZoom.k;
    var list = els.root.querySelectorAll('svg.map-svg');
    for (var i = 0; i < list.length; i++) {
      list[i].setAttribute('viewBox', mapZoom.x.toFixed(2) + ' ' + mapZoom.y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2));
    }
  }
  function svgMetrics(svg) {
    var r = svg.getBoundingClientRect();
    var s = Math.min(r.width / MAP_W, r.height / MAP_H) || 0.001;
    return { rect: r, s: s, offX: (r.width - MAP_W * s) / 2, offY: (r.height - MAP_H * s) / 2 };
  }
  function zoomMapAt(clientX, clientY, newK, svg) {
    var m = svgMetrics(svg);
    var k0 = mapZoom.k;
    var bx = mapZoom.x + (clientX - m.rect.left - m.offX) / (m.s * k0);
    var by = mapZoom.y + (clientY - m.rect.top - m.offY) / (m.s * k0);
    mapZoom.k = Math.max(1, Math.min(MAP_MAXK, newK));
    mapZoom.x = bx - (clientX - m.rect.left - m.offX) / (m.s * mapZoom.k);
    mapZoom.y = by - (clientY - m.rect.top - m.offY) / (m.s * mapZoom.k);
    clampMapZoom(); applyMapZoom();
  }
  function zoomMapBy(f) {
    var svg = els.root && els.root.querySelector('.tt-mapbox svg.map-svg');
    if (!svg) { mapZoom.k = Math.max(1, Math.min(MAP_MAXK, mapZoom.k * f)); clampMapZoom(); applyMapZoom(); return; }
    var r = svg.getBoundingClientRect();
    zoomMapAt(r.left + r.width / 2, r.top + r.height / 2, mapZoom.k * f, svg);
  }
  function mapBoxFromTarget(t) {
    if (!t || !t.closest) return null;
    var mb = t.closest('.tt-mapbox');
    if (!mb || !els.root || !els.root.contains(mb)) return null;
    if (t.closest('.tt-pop') || t.closest('.tt-zoomctl')) return null;
    return mb;
  }
  function onMapPointerDown(e) {
    if (!els.root || !els.root.isConnected) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var mb = mapBoxFromTarget(e.target); if (!mb) return;
    var svg = mb.querySelector('svg.map-svg'); if (!svg) return;
    if (!mapPinch) mapSuppressClick = false;
    mapPtrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(mapPtrs);
    if (ids.length === 1) {
      mapDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, svg: svg };
      mapPinch = null;
    } else if (ids.length >= 2) {
      var p1 = mapPtrs[ids[0]], p2 = mapPtrs[ids[1]];
      var m = svgMetrics(svg), mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      mapPinch = {
        ids: [ids[0], ids[1]], k0: mapZoom.k,
        dist0: Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y)),
        bx: mapZoom.x + (mid.x - m.rect.left - m.offX) / (m.s * mapZoom.k),
        by: mapZoom.y + (mid.y - m.rect.top - m.offY) / (m.s * mapZoom.k),
        svg: svg
      };
      mapDrag = null; mapSuppressClick = true;
    }
  }
  function onMapPointerMove(e) {
    if (!els.root || !els.root.isConnected) return;
    if (!mapPtrs[e.pointerId]) return;
    mapPtrs[e.pointerId].x = e.clientX; mapPtrs[e.pointerId].y = e.clientY;
    if (mapPinch && mapPtrs[mapPinch.ids[0]] && mapPtrs[mapPinch.ids[1]]) {
      var a = mapPtrs[mapPinch.ids[0]], b = mapPtrs[mapPinch.ids[1]];
      var dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      var m = svgMetrics(mapPinch.svg);
      var k = Math.max(1, Math.min(MAP_MAXK, mapPinch.k0 * dist / mapPinch.dist0));
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      mapZoom.k = k;
      mapZoom.x = mapPinch.bx - (mx - m.rect.left - m.offX) / (m.s * k);
      mapZoom.y = mapPinch.by - (my - m.rect.top - m.offY) / (m.s * k);
      clampMapZoom(); applyMapZoom();
      mapSuppressClick = true;
      return;
    }
    if (mapDrag && mapDrag.id === e.pointerId) {
      var dx = e.clientX - mapDrag.lx, dy = e.clientY - mapDrag.ly;
      mapDrag.lx = e.clientX; mapDrag.ly = e.clientY;
      if (!mapDrag.moved && Math.hypot(e.clientX - mapDrag.sx, e.clientY - mapDrag.sy) > 7) {
        mapDrag.moved = true;
        var mb = mapDrag.svg.closest('.tt-mapbox'); if (mb) mb.classList.add('grabbing');
      }
      if (mapDrag.moved) {
        var m2 = svgMetrics(mapDrag.svg);
        mapZoom.x -= dx / (m2.s * mapZoom.k);
        mapZoom.y -= dy / (m2.s * mapZoom.k);
        clampMapZoom(); applyMapZoom();
        mapSuppressClick = true;
      }
    }
  }
  function onMapPointerUp(e) {
    if (!mapPtrs[e.pointerId]) return;
    delete mapPtrs[e.pointerId];
    if (mapDrag && mapDrag.id === e.pointerId) {
      if (mapDrag.moved) mapSuppressClick = true;
      var mb = mapDrag.svg && mapDrag.svg.closest ? mapDrag.svg.closest('.tt-mapbox') : null;
      if (mb) mb.classList.remove('grabbing');
      mapDrag = null;
    }
    if (mapPinch && (!mapPtrs[mapPinch.ids[0]] || !mapPtrs[mapPinch.ids[1]])) {
      mapPinch = null; mapDrag = null; mapSuppressClick = true;
    }
  }
  function onMapWheel(e) {
    if (!els.root || !els.root.isConnected) return;
    var mb = mapBoxFromTarget(e.target); if (!mb) return;
    var svg = mb.querySelector('svg.map-svg'); if (!svg) return;
    e.preventDefault();
    var f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0016));
    zoomMapAt(e.clientX, e.clientY, mapZoom.k * f, svg);
  }

  function blankState() {
    return { v: 1, screen: 'setup', n: 4, first: 0, seats: clone(DEFAULT_SEATS), aiLevel: 'normal', ui: {} };
  }
  function save() {
    try { if (S) localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }
  }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      var st = JSON.parse(raw);
      if (!st || st.v !== 1) return null;
      st.ui = {};
      st.history = st.history || [];
      return st;
    } catch (e) { return null; }
  }
  function clearSaved() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

  function pushHist() {
    if (!S.history) S.history = [];
    var c = clone(S); c.history = []; c.ui = {};
    S.history.push(JSON.stringify(c));
    if (S.history.length > 60) S.history.shift();
  }
  function undo() {
    if (S.screen !== 'play') return;
    if (!S.history || !S.history.length) { toast('되돌릴 수 있는 동작이 없어요'); return; }
    var st = JSON.parse(S.history.pop());
    st.history = S.history;
    st.ui = {};
    hideToast();
    hideReveal();
    S = st;
    save(); render(); rerenderToast();
  }

  var toastText = null;
  function hideToast() { toastText = null; if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; } }
  function toast(msg) {
    toastText = msg;
    var el = document.getElementById('ttToast');
    if (el) { el.textContent = msg; el.hidden = false; }
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastText = null; var e2 = document.getElementById('ttToast'); if (e2) e2.hidden = true; }, 2000);
  }
  function rerenderToast() {
    var el = document.getElementById('ttToast');
    if (!el) return;
    if (toastText) { el.textContent = toastText; el.hidden = false; } else { el.hidden = true; }
  }

  function pc(pi) { return PLAYER_COLORS[S.players[pi].colorIdx] || PLAYER_COLORS[0]; }
  function cur() { return S.players[S.turn]; }

  /* ================= 10. 게임 시작 · 초기 목적지 분배 ================= */
  function startGame() {
    resetMapZoom(); hideReveal();
    var aiMode = S.n === 1;
    var lv = S.aiLevel || 'normal';
    var n = aiMode ? 2 : S.n;
    var players = [];
    for (var i = 0; i < n; i++) {
      var nm = (S.seats[i].name || '').trim() || ('플레이어 ' + (i + 1));
      if (aiMode && i === 1) nm = 'AI (' + AI_LEVELS[lv] + ')';
      players.push({
        name: nm,
        colorIdx: S.seats[i].colorIdx,
        hand: zeroHand(), trains: TRAINS_PER_PLAYER, stationsLeft: STATIONS_PER_PLAYER,
        tickets: [], ai: aiMode && i === 1
      });
    }
    var deck = buildTrainDeck();
    for (i = 0; i < n; i++) for (var k = 0; k < 4; k++) addCard(players[i].hand, deck.pop());

    /* 장거리 6장: 섞어 1장씩 나눠 주고 남은 장거리는 게임에서 제외 */
    var longs = shuffle([0, 1, 2, 3, 4, 5]);
    var normals = shuffle([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45]);
    var initTickets = [];
    for (i = 0; i < n; i++) {
      var t = [longs[i]];
      for (k = 0; k < 3; k++) t.push(normals.pop());
      initTickets.push(t);
    }
    var open = [];
    for (i = 0; i < 5; i++) open.push(deck.pop());
    var owners = [];
    for (i = 0; i < N_ROUTES; i++) owners.push(-1);
    var order = [];
    for (i = 0; i < n; i++) order.push((S.first + i) % n);

    S = {
      v: 1, screen: 'play', phase: 'init', n: n, first: S.first, seats: S.seats,
      ai: aiMode ? { seat: 1, level: lv } : null, aiLevel: lv,
      players: players, turn: S.first,
      trainDeck: deck, trainDiscard: [], open: open, destDeck: normals,
      owners: owners, stations: {},
      init: { idx: 0, order: order, tickets: initTickets, sel: [false, false, false, false] },
      play: { drawCount: 0, endRound: null, lastAi: null },
      ui: {}, history: []
    };
    fixOpen();
    save(); render();
  }
  function initPlayerIdx() { return S.init.order[S.init.idx]; }
  function initToggle(k) {
    var sel = S.init.sel; sel[k] = !sel[k];
    S.ui = S.ui || {};
    var pi = initPlayerIdx(), tid = S.init.tickets[pi][k];
    if (sel[k]) { S.ui.tixHi = tid; resetMapZoom(); }
    else if (S.ui.tixHi === tid) {
      S.ui.tixHi = null;
      for (var j = 0; j < sel.length; j++) if (sel[j]) { S.ui.tixHi = S.init.tickets[pi][j]; break; }
    }
    render();
  }
  /* 선택한 목적지를 반영하고 다음 사람으로 넘김 (렌더 없이 상태만) */
  function applyInitConfirm() {
    var sel = S.init.sel;
    var pi = initPlayerIdx();
    var tix = S.init.tickets[pi];
    var kept = [];
    tix.forEach(function (tid, k) { if (sel[k]) kept.push(tid); });
    S.players[pi].tickets = kept;
    /* 고르지 않은 목적지(장거리 포함)는 이번 판에서 제외 */
    S.init.idx++;
    S.ui = S.ui || {}; S.ui.tixHi = null;
    if (S.init.idx >= S.n) {
      S.phase = 'play'; S.turn = S.first; S.init = null;
      S.ui = {};
      toast('모두 목적지를 골랐어요 — ' + S.players[S.first].name + '부터 출발!');
    } else {
      S.init.sel = [false, false, false, false];
      var np = initPlayerIdx();
      toast(S.players[np].name + ' 님, 목적지 카드를 고르세요');
    }
    save();
  }
  function initConfirm() {
    var sel = S.init.sel, cnt = 0;
    sel.forEach(function (v) { if (v) cnt++; });
    if (cnt < 2) { toast('목적지 카드는 최소 2장을 골라야 해요'); return; }
    applyInitConfirm();
    render(); rerenderToast();
  }

  /* ================= 11. 기차 카드 뽑기 ================= */
  function drawFromDeck() {
    if (!S.trainDeck.length) {
      if (!S.trainDiscard.length) return null;
      S.trainDeck = shuffle(S.trainDiscard.slice());
      S.trainDiscard = [];
    }
    return S.trainDeck.pop();
  }
  function fixOpen() {
    var i, c;
    /* 빈 자리만 채웁니다. 기관차가 3장 이상 나오면 자동 교체하지 않고
       플레이어가 '5장 교체' 버튼을 누를 때까지 오픈 5장·기차 덱 뽑기를 잠급니다. */
    for (i = 0; i < 5; i++) if (!S.open[i]) { c = drawFromDeck(); S.open[i] = c || null; }
  }
  function openLocoCount() {
    var n = 0;
    for (var i = 0; i < 5; i++) if (S.open[i] === 'loco') n++;
    return n;
  }
  function openReplaceNeeded() { return openLocoCount() >= 3; }
  function replaceOpen() {
    if (blockedByPending()) return;
    if (S.phase !== 'play' || !canAct()) return;
    if (!openReplaceNeeded()) return;
    for (var i = 0; i < 5; i++) { if (S.open[i]) S.trainDiscard.push(S.open[i]); S.open[i] = null; }
    for (var k = 0; k < 5; k++) { var c = drawFromDeck(); S.open[k] = c || null; }
    save(); render();
  }
  /* 행동을 마치고 '차례 넘기기 ➜' 를 기다리는 중이면 행동을 막고 안내 */
  function blockedByPending() {
    if (S.phase === 'play' && S.screen === 'play' && S.play && S.play.pendingEnd) {
      toast('행동을 마쳤어요 — 차례 넘기기 ➜ 를 눌러 주세요'); return true;
    }
    return false;
  }
  function canAct() {
    return S.phase === 'play' && !S.ui.tunnel && !S.ui.ticketPick && !S.play.pendingEnd && !S.ui.endPopup;
  }
  function takeOpen(i) {
    if (blockedByPending()) return;
    if (!canAct()) return;
    if (openReplaceNeeded()) { toast('기관차가 3장 이상 나와 있어요 — 5장 교체를 먼저 눌러 주세요'); return; }
    if (S.play.drawCount >= 2) return;
    var c = S.open[i];
    if (!c) return;
    /* 펼쳐진 기관차는 한 차례에 1장만 — 이미 1장 뽑은 뒤에는 둘째로 가져갈 수 없다 (덱에서 우연히 나오는 기관차는 허용) */
    if (c === 'loco' && S.play.drawCount > 0) { toast('펼쳐진 기관차는 한 차례에 1장만 뽑을 수 있어요 — 1장 더 뽑아 차례를 마쳐요'); return; }
    pushHist();
    S.open[i] = null;
    addCard(cur().hand, c);
    S.play.drawCount++;
    fixOpen();
    if (c === 'loco' || S.play.drawCount >= 2) {
      finishAction();
    }
    save(); render();
  }
  function takeDeck() {
    if (blockedByPending()) return;
    if (!canAct()) return;
    if (openReplaceNeeded()) { toast('기관차가 3장 이상 나와 있어요 — 5장 교체를 먼저 눌러 주세요'); return; }
    if (S.play.drawCount >= 2) return;
    pushHist();
    var c = drawFromDeck();
    if (!c) { S.history.pop(); toast('기차 덱도 버림 덱도 비었어요'); return; }
    addCard(cur().hand, c);
    S.play.drawCount++;
    if (S.play.drawCount >= 2) {
      finishAction();
    }
    save(); render();
    showReveal(c);
  }

  /* ================= 12. 노선 연결 · 터널 · 페리 ================= */
  function routeBlockedByDouble(ri) {
    var r = ROUTES[ri];
    return S.n <= 3 && r.pair >= 0 && S.owners[r.mate] >= 0;
  }
  /* 노선 연결 — 조합 나열 대신 내 손패에서 낼 카드를 직접 탭해 +1 고른다.
     이 노선에 낼 수 있는 색(회색이면 내가 가진 색들, 유색이면 그 색) + 기관차만 표시.
     규칙: 색은 최대 1종 + 기관차, 총합 = 노선 칸 수, 기관차 >= 페리 필수 수 */
  function claimEligibleColors(ri) {
    var r = ROUTES[ri], h = cur().hand, cols = [];
    if (r.color === 'grey') {
      ROUTE_COLORS.forEach(function (col) { if ((h[col] || 0) > 0) cols.push(col); });
    } else cols.push(r.color);
    cols.push('loco');
    return cols;
  }
  function claimPicksTotal(picks) {
    var t = 0; Object.keys(picks || {}).forEach(function (k) { t += picks[k] || 0; }); return t;
  }
  function claimPickInfo(ri, picks) {
    var r = ROUTES[ri], loco = 0, col = null, colCnt = 0, colors = 0;
    Object.keys(picks || {}).forEach(function (k) {
      var v = picks[k] || 0; if (!v) return;
      if (k === 'loco') loco += v; else { colors++; col = k; colCnt += v; }
    });
    var total = loco + colCnt;
    return {
      loco: loco, card: col, c: colCnt, l: loco, total: total, colors: colors,
      oneColor: colors <= 1, full: total === r.n, ferryOk: loco >= r.ferry,
      valid: colors <= 1 && total === r.n && loco >= r.ferry
    };
  }
  function claimCanPay(ri) {
    var r = ROUTES[ri], h = cur().hand, L = h.loco || 0;
    var cols = r.color === 'grey' ? ROUTE_COLORS : [r.color];
    for (var i = 0; i < cols.length; i++) {
      var have = h[cols[i]] || 0;
      var lMin = Math.max(r.ferry, r.n - have);
      if (lMin <= Math.min(L, r.n)) return true;
    }
    return false;
  }
  function openClaim(ri) {
    if (blockedByPending()) return;
    if (!canAct() || S.ui.stationMode) return;
    if (S.play.drawCount > 0) { toast('기차 카드 1장 더 뽑아야 차례가 끝나요'); return; }
    if (S.owners[ri] >= 0) return;
    var r = ROUTES[ri];
    if (routeBlockedByDouble(ri)) { toast('2·3인전에서는 이중 노선 중 한 길만 쓸 수 있어요'); return; }
    if (cur().trains < r.n) { toast('남은 기차가 부족해요 (필요 ' + r.n + '개 · 남음 ' + cur().trains + '개)'); return; }
    if (!claimCanPay(ri)) { toast('낼 수 있는 기차 카드가 부족해요'); return; }
    S.ui.claim = { ri: ri, picks: {} };
    render();
  }
  function claimPick(ri, c) {
    var cl = S.ui.claim; if (!cl) return;
    var r = ROUTES[ri], h = cur().hand;
    var have = h[c] || 0;
    if (have <= 0) return;
    if (!cl.picks) cl.picks = {};
    var picks = cl.picks;
    var nm = c === 'loco' ? '기관차' : (RC[c] || RC.grey).ko;
    /* 다른 색이 이미 골라져 있으면 이 색으로 자동 전환 (한 노선 = 한 색 + 기관차) */
    var other = null;
    if (c !== 'loco') Object.keys(picks).forEach(function (k) { if (k !== 'loco' && k !== c && (picks[k] || 0) > 0) other = k; });
    if (claimPicksTotal(picks) - (other ? picks[other] : 0) >= r.n) { toast('노선 ' + r.n + '칸을 다 채웠어요 — − 로 줄이거나 다른 카드를 빼 주세요'); return; }
    if (other) {
      picks[other] = 0;
      toast((RC[other] || RC.grey).ko + ' → ' + nm + '색으로 바꿨어요 — 한 노선에는 한 색 + 기관차만 낼 수 있어요');
    }
    if ((picks[c] || 0) >= have) { toast(nm + ' 카드는 ' + have + '장까지예요'); return; }
    picks[c] = (picks[c] || 0) + 1;
    render();
  }
  function claimSub(ri, c) {
    var cl = S.ui.claim; if (!cl || !cl.picks) return;
    if ((cl.picks[c] || 0) > 0) { cl.picks[c]--; render(); }
  }
  function payOption(p, o) {
    if (o.c > 0) removeCard(p.hand, o.card, o.c);
    if (o.l > 0) removeCard(p.hand, 'loco', o.l);
  }
  /* 낸 기차 카드를 버림 덱으로 */
  function toDiscard(o) {
    if (!o) return;
    for (var i = 0; i < (o.c || 0); i++) S.trainDiscard.push(o.card);
    for (var j = 0; j < (o.l || 0); j++) S.trainDiscard.push('loco');
  }
  function doClaim() {
    var cl = S.ui.claim; if (!cl) return;
    var ri = cl.ri, r = ROUTES[ri], p = cur();
    var info = claimPickInfo(ri, cl.picks);
    if (!info.valid) {
      if (!info.oneColor) toast('한 노선에는 한 가지 색 + 기관차만 낼 수 있어요');
      else if (!info.full) toast(info.total > r.n ? '노선 칸 수(' + r.n + '칸)보다 많이 골랐어요' : '노선 ' + r.n + '칸만큼 카드를 골라 주세요');
      else if (!info.ferryOk) toast('페리 노선은 기관차 ' + r.ferry + '장이 꼭 필요해요');
      return;
    }
    var o = { card: info.card || (r.color === 'grey' ? 'grey' : r.color), c: info.c, l: info.l, allLoco: info.c === 0 };
    if (!r.tunnel) {
      pushHist();
      payOption(p, o);
      toDiscard(o);
      S.owners[ri] = S.turn;
      p.trains -= r.n;
      S.ui.claim = null;
      toast(p.name + ' — ' + CITIES[r.ai].ko + ' ↔ ' + CITIES[r.bi].ko + ' 연결! +' + ROUTE_PTS[r.n] + '점');
      finishAction();
      save(); render();
      return;
    }
    /* 터널: 기본 카드를 낸 뒤 덱에서 3장 공개 */
    pushHist();
    payOption(p, o);
    var cards = [];
    for (var k = 0; k < 3; k++) { var c = drawFromDeck(); if (!c) break; cards.push(c); }
    S.ui.claim = null;
    S.ui.tunnel = { ri: ri, o: o, cards: cards, flips: cards.map(function () { return false; }), extra: null, canPay: false };
    save(); render();
  }
  function tunnelAllFlipped(t) {
    for (var i = 0; i < t.cards.length; i++) if (!t.flips[i]) return false;
    return true;
  }
  function tunnelMatches(t) {
    var m = 0;
    t.cards.forEach(function (c, i) {
      if (!t.flips[i]) return;
      if (t.o.allLoco) { if (c === 'loco') m++; }
      else if (c === 'loco' || c === t.o.card) m++;
    });
    return m;
  }
  function tunnelExtraPay(t) {
    var p = cur(), extra = t.extra;
    if (t.o.allLoco) {
      if ((p.hand.loco || 0) < extra) return null;
      return { card: 'loco', c: 0, l: extra };
    }
    var col = t.o.card;
    var useC = Math.min(extra, p.hand[col] || 0), useL = extra - useC;
    if ((p.hand.loco || 0) < useL) return null;
    return { card: col, c: useC, l: useL };
  }
  function flipTunnel(k) {
    var t = S.ui.tunnel; if (!t) return;
    if (t.flips[k]) return;
    t.flips[k] = true;
    if (tunnelAllFlipped(t)) {
      t.extra = tunnelMatches(t);
      t.canPay = !!tunnelExtraPay(t);
    }
    render();
  }
  function tunnelBuild() {
    var t = S.ui.tunnel; if (!t) return;
    if (!tunnelAllFlipped(t)) { toast('카드 3장을 모두 뒤집어 주세요'); return; }
    var pay = tunnelExtraPay(t);
    if (!pay) { toast('추가로 낼 카드가 부족해요'); return; }
    var p = cur(), r = ROUTES[t.ri];
    payOption(p, pay);
    /* 낸 기본 카드 + 추가 지불 카드 + 펼친 3장 모두 버림 덱으로 */
    toDiscard(t.o); toDiscard(pay);
    (t.cards || []).forEach(function (c) { S.trainDiscard.push(c); });
    S.owners[t.ri] = S.turn;
    p.trains -= r.n;
    S.ui.tunnel = null;
    toast('터널 연결 성공! ' + CITIES[r.ai].ko + ' ↔ ' + CITIES[r.bi].ko + ' +' + ROUTE_PTS[r.n] + '점');
    finishAction();
    save(); render();
  }
  function tunnelGiveUp() {
    var t = S.ui.tunnel; if (!t) return;
    var p = cur();
    /* 낸 카드는 손패로 복귀, 펼친 3장은 버림 덱으로 */
    if (t.o.c > 0) addCard(p.hand, t.o.card, t.o.c);
    if (t.o.l > 0) addCard(p.hand, 'loco', t.o.l);
    t.cards.forEach(function (c) { S.trainDiscard.push(c); });
    S.ui.tunnel = null;
    toast('터널 연결을 포기했어요 — 낸 카드는 돌려받고 차례를 마쳤어요');
    finishAction();
    save(); render();
  }

  /* ================= 13. 목적지 카드 뽑기 ================= */
  function startDrawTickets() {
    if (blockedByPending()) return;
    if (!canAct() || S.ui.stationMode) return;
    if (S.play.drawCount > 0) { toast('기차 카드 1장 더 뽑아야 차례가 끝나요'); return; }
    if (!S.destDeck.length) { toast('목적지 덱이 비었어요'); return; }
    var cards = [];
    for (var k = 0; k < 3; k++) { if (!S.destDeck.length) break; cards.push(S.destDeck.pop()); }
    S.ui.ticketPick = { cards: cards, sel: cards.map(function () { return false; }) };
    S.ui.tixHi = null;
    render();
  }
  function toggleTicketPick(k) {
    var tp = S.ui.ticketPick; if (!tp) return;
    tp.sel[k] = !tp.sel[k];
    var tid = tp.cards[k];
    if (tp.sel[k]) { S.ui.tixHi = tid; resetMapZoom(); }
    else if (S.ui.tixHi === tid) {
      S.ui.tixHi = null;
      for (var j = 0; j < tp.sel.length; j++) if (tp.sel[j]) { S.ui.tixHi = tp.cards[j]; break; }
    }
    render();
  }
  function confirmTicketPick() {
    var tp = S.ui.ticketPick; if (!tp) return;
    var keep = tp.sel.filter(function (v) { return v; }).length;
    if (!keep) { toast('최소 1장은 골라야 해요'); return; }
    pushHist();
    var p = cur();
    tp.cards.forEach(function (tid, k) {
      if (tp.sel[k]) p.tickets.push(tid);
      else S.destDeck.unshift(tid); /* 안 고른 카드는 목적지 덱 맨 아래로 */
    });
    S.ui.ticketPick = null; S.ui.tixHi = null;
    toast(p.name + ' — 목적지 카드 ' + keep + '장 받음');
    finishAction();
    save(); render();
  }
  function cancelTicketPick() {
    var tp = S.ui.ticketPick; if (!tp) return;
    /* 뽑아 둔 카드를 덱 위로 되돌린다 */
    for (var k = tp.cards.length - 1; k >= 0; k--) S.destDeck.push(tp.cards[k]);
    S.ui.ticketPick = null; S.ui.tixHi = null; render();
  }

  /* ================= 14. 기차역 건설 ================= */
  function toggleStationMode() {
    if (blockedByPending()) return;
    if (!canAct()) return;
    if (S.play.drawCount > 0) { toast('기차 카드 1장 더 뽑아야 차례가 끝나요'); return; }
    if (!S.ui.stationMode && cur().stationsLeft <= 0) { toast('기차역을 모두 지었어요'); return; }
    S.ui.stationMode = !S.ui.stationMode;
    S.ui.stationCity = null;
    render();
  }
  function stationCost() { return STATIONS_PER_PLAYER - cur().stationsLeft + 1; }
  function stationOptions(cost) {
    var h = cur().hand, out = [];
    ROUTE_COLORS.forEach(function (col) {
      var maxL = Math.min(h.loco || 0, cost);
      for (var l = maxL; l >= 0; l--) {
        var need = cost - l;
        if ((h[col] || 0) >= need) out.push({ card: col, c: need, l: l });
      }
    });
    out.sort(function (a, b) { return a.l - b.l || (b.c - a.c); });
    var seen = {}, res = [];
    out.forEach(function (o) { var k = o.card + '|' + o.c + '|' + o.l; if (!seen[k]) { seen[k] = 1; res.push(o); } });
    return res.slice(0, 8);
  }
  function pickStationCity(ci) {
    if (!S.ui.stationMode) return;
    if (S.stations[ci] !== undefined) { toast('이미 기차역이 있는 도시예요 (한 도시에 1개)'); return; }
    var cost = stationCost();
    var opts = stationOptions(cost);
    if (!opts.length) { toast('기차역 비용 ' + cost + '장을 낼 카드가 부족해요'); return; }
    S.ui.stationCity = ci; S.ui.stationOpts = opts; S.ui.stationSel = 0;
    render();
  }
  function confirmStation() {
    var ci = S.ui.stationCity; if (ci === undefined || ci === null) return;
    var o = S.ui.stationOpts[S.ui.stationSel];
    if (!o) return;
    var p = cur();
    pushHist();
    payOption(p, o);
    toDiscard(o);
    p.stationsLeft--;
    S.stations[ci] = S.turn;
    S.ui.stationMode = false; S.ui.stationCity = null;
    toast(p.name + ' — ' + CITIES[ci].ko + '에 기차역 건설! (안 쓴 기차역 1개 = +4점)');
    finishAction();
    save(); render();
  }
  function cancelStation() {
    S.ui.stationMode = false; S.ui.stationCity = null; render();
  }

  /* ================= 15. 행동 마침 · 차례 넘기기 · 마지막 라운드 ================= */
  /* 행동(기차 2장·펼친 기관차 1장·노선 연결·터널·목적지 뽑기·기차역)을 마치면
     바로 차례를 넘기지 않고 '차례 넘기기 ➜' 버튼을 기다린다 (보드 확인·되돌리기용).
     이때 남은 기차가 2개 이하가 처음 되는 순간이면 마지막 라운드 시작 + 1회성 알림 팝업. */
  function finishAction() {
    var p = cur();
    S.ui = {};
    S.play.pendingEnd = { by: S.turn };
    if (!p.ai) S.play.lastAi = null;   /* 사람 행동이면 AI 강조 해제 */
    if (!S.play.endRound && p.trains <= 2) {
      /* fresh: 아직 달성자가 차례를 넘기지 않은 상태 (이번 넘김은 카운트에서 제외) · acked: 확인 팝업을 누른 적 있음 */
      S.play.endRound = { left: S.n, by: S.turn, fresh: true, acked: false };
      S.ui.endPopup = { by: S.turn };
    }
  }
  /* 플레이어별 남은 차례 (마지막 라운드) */
  function remainingTurnsByPlayer() {
    var er = S.play && S.play.endRound, cnt = {};
    if (!er) return cnt;
    var start = S.play.pendingEnd ? (S.turn + 1) % S.n : S.turn;
    for (var k = 0; k < er.left; k++) { var pi = (start + k) % S.n; cnt[pi] = (cnt[pi] || 0) + 1; }
    return cnt;
  }
  function passTurn() {
    if (S.screen !== 'play' || !S.play.pendingEnd) return;
    pushHist();
    S.play.pendingEnd = null;
    S.play.drawCount = 0;
    S.play.lastAi = null;
    S.ui = {};
    if (S.play.endRound) {
      if (S.play.endRound.fresh) {
        S.play.endRound.fresh = false; /* 달성자 본인의 차례 마침은 제외 */
      } else {
        S.play.endRound.left--;
        if (S.play.endRound.left <= 0) {
          S.play.endRound = null;
          S.screen = 'score'; S.phase = 'score';
          S.ui = { scoreSel: 0 };
          toast('게임 종료! 점수를 확인해요');
          save(); render();
          return;
        }
      }
    }
    S.turn = (S.turn + 1) % S.n;
    save(); render();
  }

  /* ================= 16. 점수 계산 ================= */
  function buildAdj(pi, extra) {
    var adj = {};
    function add(ri) {
      var r = ROUTES[ri];
      (adj[r.ai] = adj[r.ai] || []).push({ to: r.bi, len: r.n, ri: ri });
      (adj[r.bi] = adj[r.bi] || []).push({ to: r.ai, len: r.n, ri: ri });
    }
    for (var i = 0; i < N_ROUTES; i++) if (S.owners[i] === pi) add(i);
    if (extra) for (var k = 0; k < extra.length; k++) add(extra[k]);
    return adj;
  }
  function connected(adj, a, b) {
    if (a === b) return true;
    var seen = {}, q = [a]; seen[a] = 1;
    while (q.length) {
      var x = q.shift(); var es = adj[x] || [];
      for (var i = 0; i < es.length; i++) {
        var y = es[i].to;
        if (seen[y]) continue;
        if (y === b) return true;
        seen[y] = 1; q.push(y);
      }
    }
    return false;
  }
  function stationCandidates(pi) {
    var res = [];
    Object.keys(S.stations).forEach(function (k) {
      var ci = +k;
      if (S.stations[k] !== pi) return;
      var list = [];
      for (var i = 0; i < N_ROUTES; i++) {
        var r = ROUTES[i];
        if (r.ai === ci || r.bi === ci) { if (S.owners[i] >= 0 && S.owners[i] !== pi) list.push(i); }
      }
      if (list.length) res.push({ city: ci, routes: list });
    });
    return res;
  }
  function ticketStats(pi, extra) {
    var adj = buildAdj(pi, extra);
    var ok = 0, fail = 0, okList = [], failList = [], status = {};
    S.players[pi].tickets.forEach(function (tid) {
      var t = TICKETS[tid];
      var done = connected(adj, t.ai, t.bi);
      status[tid] = done;
      if (done) { ok += t.pts; okList.push(t); } else { fail += t.pts; failList.push(t); }
    });
    return { ok: ok, fail: fail, okList: okList, failList: failList, status: status };
  }
  function bestStationHelp(pi) {
    var cands = stationCandidates(pi);
    if (!cands.length) return { extra: [], stats: ticketStats(pi, []) };
    var total = 1; cands.forEach(function (c) { total *= (c.routes.length + 1); });
    if (total > 3000) return { extra: [], stats: ticketStats(pi, []) };
    var best = null;
    var chosen = [];
    function rec(k) {
      if (k === cands.length) {
        var st = ticketStats(pi, chosen);
        if (!best || st.ok > best.st.ok || (st.ok === best.st.ok && chosen.length < best.extra.length)) {
          best = { extra: chosen.slice(), st: st };
        }
        return;
      }
      rec(k + 1);
      cands[k].routes.forEach(function (ri) { chosen.push(ri); rec(k + 1); chosen.pop(); });
    }
    rec(0);
    return { extra: best.extra, stats: best.st };
  }
  /* v2.8.4 — 가장 긴 연속 노선: 길이(len)와 함께 경로(노선 인덱스 edges · 양 끝 도시 start/end)를 돌려준다.
     최종 보드에서 유럽 익스프레스 줄을 누르면 이 경로를 지도에 강조한다. */
  function longestRoutePath(pi) {
    var edges = [];
    for (var i = 0; i < N_ROUTES; i++) if (S.owners[i] === pi) edges.push(i);
    if (!edges.length) return { len: 0, edges: [], start: -1, end: -1 };
    var adj = {};
    edges.forEach(function (ri, k) {
      var r = ROUTES[ri];
      (adj[r.ai] = adj[r.ai] || []).push({ to: r.bi, len: r.n, k: k });
      (adj[r.bi] = adj[r.bi] || []).push({ to: r.ai, len: r.n, k: k });
    });
    var best = 0, bestPath = [], bestStart = -1, bestEnd = -1, steps = 0, used = {}, cur = [];
    var nodes = Object.keys(adj).map(Number);
    for (var s = 0; s < nodes.length; s++) {
      (function dfs(node, sum, startNode) {
        if (sum > best) { best = sum; bestPath = cur.slice(); bestStart = startNode; bestEnd = node; }
        if (++steps > 1500000) return;
        var es = adj[node] || [];
        for (var j = 0; j < es.length; j++) {
          var e = es[j];
          if (used[e.k]) continue;
          used[e.k] = 1; cur.push(edges[e.k]); dfs(e.to, sum + e.len, startNode); cur.pop(); used[e.k] = 0;
          if (steps > 1500000) return;
        }
      })(nodes[s], 0, nodes[s]);
    }
    return { len: best, edges: bestPath, start: bestStart, end: bestEnd };
  }
  function longestRoute(pi) { return longestRoutePath(pi).len; }
  function playerSummary(pi) {
    var routePts = 0, routeN = 0, routeCnt = 0;
    for (var i = 0; i < N_ROUTES; i++) if (S.owners[i] === pi) { routePts += ROUTE_PTS[ROUTES[i].n]; routeN += ROUTES[i].n; routeCnt++; }
    var help = bestStationHelp(pi);
    var longest = longestRoute(pi);
    return {
      routePts: routePts, routeN: routeN, routeCnt: routeCnt,
      ticket: help.stats, helpExtra: help.extra, longest: longest,
      stUnused: S.players[pi].stationsLeft, stBuilt: STATIONS_PER_PLAYER - S.players[pi].stationsLeft
    };
  }
  function liveScore(pi) {
    var s = playerSummary(pi);
    return s.routePts + s.ticket.ok;
  }
  var finalCache = null;
  function computeFinal() {
    if (finalCache) return finalCache;
    var rows = [];
    var maxLong = 0;
    for (var pi = 0; pi < S.n; pi++) {
      var s = playerSummary(pi);
      if (s.longest > maxLong) maxLong = s.longest;
      rows.push({ pi: pi, s: s });
    }
    rows.forEach(function (rw) {
      var s = rw.s;
      rw.express = (maxLong > 0 && s.longest === maxLong) ? 1 : 0;
      rw.total = s.routePts + s.ticket.ok - s.ticket.fail + s.stUnused * 4 + (rw.express ? 10 : 0);
      rw.doneCnt = s.ticket.okList.length;
    });
    rows.sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      if (b.doneCnt !== a.doneCnt) return b.doneCnt - a.doneCnt;
      if (b.s.stUnused !== a.s.stUnused) return b.s.stUnused - a.s.stUnused;
      return a.pi - b.pi;
    });
    rows.forEach(function (r, k) { r.rank = k + 1; });
    finalCache = { rows: rows, maxLong: maxLong };
    return finalCache;
  }

  /* ================= 17. 지도 SVG (실물 게임판 1:1 노선) ================= */
  var SC = 0.2615, OX = 0, OY = 22;
  var MAP_VIEW = '0 0 764 536';

  function routeGeom(r) {
    var a = CITIES[r.ai], b = CITIES[r.bi];
    var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    var off = r.pair >= 0 ? (r.side === 0 ? -1 : 1) * 15 : 0;
    var trim = r.trim || 30;
    var ax = a.x + ux * trim + nx * off, ay = a.y + uy * trim + ny * off;
    var bx = b.x - ux * trim + nx * off, by = b.y - uy * trim + ny * off;
    var total = Math.hypot(bx - ax, by - ay);
    var mx = (ax + bx) / 2, my = (ay + by) / 2;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var gap = 5;
    var slotLen = (total - (r.n - 1) * gap) / r.n;
    return { mx: mx, my: my, ang: ang, total: total, gap: gap, slotLen: slotLen, x1: ax, y1: ay, x2: bx, y2: by };
  }
  /* 곡선 노선(경유점 via) — 경로를 따라 칸을 배치한다 */
  function routeOffsetPoly(pts, off) {
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], pr = pts[Math.max(0, i - 1)], nx = pts[Math.min(pts.length - 1, i + 1)];
      var ax = nx.x - pr.x, ay = nx.y - pr.y, L = Math.hypot(ax, ay) || 1;
      out.push({ x: p.x - ay / L * off, y: p.y + ax / L * off });
    }
    return out;
  }
  function polyTrim(pts, trim) {
    var out = pts.map(function (p) { return { x: p.x, y: p.y }; });
    var t = trim;
    while (t > 0 && out.length > 1) {
      var d = Math.hypot(out[1].x - out[0].x, out[1].y - out[0].y);
      if (d <= t) { t -= d; out.shift(); }
      else { var f = t / d; out[0] = { x: out[0].x + (out[1].x - out[0].x) * f, y: out[0].y + (out[1].y - out[0].y) * f }; t = 0; }
    }
    t = trim;
    while (t > 0 && out.length > 1) {
      var n = out.length, d2 = Math.hypot(out[n - 1].x - out[n - 2].x, out[n - 1].y - out[n - 2].y);
      if (d2 <= t) { t -= d2; out.pop(); }
      else { var f2 = t / d2; out[n - 1] = { x: out[n - 1].x + (out[n - 2].x - out[n - 1].x) * f2, y: out[n - 1].y + (out[n - 2].y - out[n - 1].y) * f2 }; t = 0; }
    }
    return out;
  }
  function polyPointAt(pts, s) {
    for (var i = 0; i < pts.length - 1; i++) {
      var dx = pts[i + 1].x - pts[i].x, dy = pts[i + 1].y - pts[i].y, L = Math.hypot(dx, dy);
      if (s <= L || i === pts.length - 2) {
        var f = Math.max(0, Math.min(1, L ? s / L : 0));
        return { x: pts[i].x + dx * f, y: pts[i].y + dy * f };
      }
      s -= L;
    }
    return { x: pts[0].x, y: pts[0].y };
  }
  function routeCurved(r) { return !!(r.via || r.bow); }
  function curveGeom(r) {
    var ax0 = CITIES[r.ai].x, ay0 = CITIES[r.ai].y, bx0 = CITIES[r.bi].x, by0 = CITIES[r.bi].y;
    var raw = [{ x: ax0, y: ay0 }];
    if (r.via) {
      for (var v = 0; v < r.via.length; v++) raw.push({ x: r.via[v][0], y: r.via[v][1] });
    } else if (r.bow) {
      /* 완만한 곡선(bow): a→b 왼쪽 법선 쪽으로 bow만큼 휘는 2차 베지어를 점으로 펼친다 */
      var bdx = bx0 - ax0, bdy = by0 - ay0, bl = Math.hypot(bdx, bdy) || 1;
      var bcx = (ax0 + bx0) / 2 + (-bdy / bl) * 2 * r.bow, bcy = (ay0 + by0) / 2 + (bdx / bl) * 2 * r.bow;
      var SEG = 32;
      for (var tt = 1; tt < SEG; tt++) {
        var uu = tt / SEG;
        raw.push({ x: (1 - uu) * (1 - uu) * ax0 + 2 * (1 - uu) * uu * bcx + uu * uu * bx0, y: (1 - uu) * (1 - uu) * ay0 + 2 * (1 - uu) * uu * bcy + uu * uu * by0 });
      }
    }
    raw.push({ x: bx0, y: by0 });
    var off = r.pair >= 0 ? (r.side === 0 ? -1 : 1) * 15 : 0;
    if (off) raw = routeOffsetPoly(raw, off);
    var pts = polyTrim(raw, r.trim || 30);
    var L = 0;
    for (var i = 0; i < pts.length - 1; i++) L += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    var gap = 5, slotLen = (L - (r.n - 1) * gap) / r.n, cells = [];
    for (var k = 0; k < r.n; k++) {
      var s0 = k * (slotLen + gap), s1 = s0 + slotLen;
      var p0 = polyPointAt(pts, s0), p1 = polyPointAt(pts, s1);
      cells.push({
        cx: (p0.x + p1.x) / 2, cy: (p0.y + p1.y) / 2,
        ang: Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI,
        len: Math.hypot(p1.x - p0.x, p1.y - p0.y)
      });
    }
    return { pts: pts, cells: cells, total: L, slotLen: slotLen, gap: gap };
  }
  function distToPoly(px, py, pts) {
    var best = 1e9;
    for (var i = 0; i < pts.length - 1; i++) {
      var d = distToSeg(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      if (d < best) best = d;
    }
    return best;
  }

  /* 손가락 터치도 정확하게: 포인터에서 가장 가까운 빈 노선 / 도시 찾기 (SVG 로컬 좌표) */
  function distToSeg(px, py, x1, y1, x2, y2) {
    var vx = x2 - x1, vy = y2 - y1, wx = px - x1, wy = py - y1;
    var L2 = vx * vx + vy * vy || 1;
    var t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / L2));
    var cx = x1 + vx * t, cy = y1 + vy * t;
    return Math.hypot(px - cx, py - cy);
  }
  function svgLocalPoint(svg, e) {
    try {
      /* 좌표는 지도(2888×1998) 로컬 좌표계 — 안쪽 변환 그룹의 행렬을 쓴다 */
      var ref = svg.querySelector('g[transform]') || svg;
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var ctm = ref.getScreenCTM(); if (!ctm) return null;
      return pt.matrixTransform(ctm.inverse());
    } catch (err) { return null; }
  }
  function nearestRouteAt(svg, e, maxD) {
    var p = svgLocalPoint(svg, e); if (!p) return -1;
    maxD = (maxD || 40) / (mapZoom.k || 1);
    var best = -1, bestD = maxD;
    for (var i = 0; i < N_ROUTES; i++) {
      if (S.owners[i] >= 0) continue;
      if (S.n <= 3 && ROUTES[i].pair >= 0 && S.owners[ROUTES[i].mate] >= 0) continue;
      var d;
      if (routeCurved(ROUTES[i])) d = distToPoly(p.x, p.y, curveGeom(ROUTES[i]).pts);
      else { var g = routeGeom(ROUTES[i]); d = distToSeg(p.x, p.y, g.x1, g.y1, g.x2, g.y2); }
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }
  function nearestCityAt(svg, e, maxD) {
    var p = svgLocalPoint(svg, e); if (!p) return -1;
    maxD = (maxD || 62) / (mapZoom.k || 1);
    var best = -1, bestD = maxD;
    for (var i = 0; i < CITIES.length; i++) {
      if (S.stations[i] !== undefined) continue;
      var d = Math.hypot(p.x - CITIES[i].x, p.y - CITIES[i].y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  /* v2.8.3 — 기차 카드 아이콘(trainGlyph)도 목적지 덱 뒷면 기관차 모양 하나로 통일 (currentColor · 창은 구멍) */
  function trainGlyph() {
    return '<svg viewBox="0 0 27 19" aria-hidden="true"><g transform="translate(13.5,9.5) scale(0.97)">' +
      locoShapeHTML('currentColor') + '</g></svg>';
  }
  /* v2.8.3 — 맵 페리 기관차: 회전각을 [-90°, +90°]로 정규화해 굴뚝이 항상 위 · 바퀴가 아래를 향하게 한다(상하 뒤집힘 0).
     기관차 칸이 노선 중심보다 왼쪽이면 원본 그대로(왼쪽 보기), 오른쪽이면 좌우 반전(오른쪽 보기). */
  function locoUprightDelta(ang) {
    var d = ((ang % 180) + 180) % 180;   /* [0,180) */
    if (d > 90) d -= 180;                 /* (-90, 90] */
    return d - ang;                        /* 0 또는 ±180 */
  }
  function locoMapScale(slotLen) {
    return Math.min(1.08, Math.max(0.5, (slotLen - 8) / 24));
  }
  function locoChipSVG(cx, cy, sc, ang, faceRight) {
    var d = locoUprightDelta(ang);
    var sx = faceRight ? -sc : sc;
    return '<g class="loco-chip" data-d="' + d.toFixed(1) + '" data-mirror="' + (faceRight ? 1 : 0) + '" transform="translate(' + cx.toFixed(2) + ',' + cy.toFixed(2) + ') rotate(' + d.toFixed(2) + ') scale(' + sx.toFixed(3) + ',' + sc.toFixed(3) + ')">' +
      locoShapeHTML('#352A1E', '#FBF0D8') + '</g>';
  }

  /* 빈 노선: 연한 파스텔 + 가는 테두리 / 검정·회색·흰색 3색 구분 / 놓인 기차는 claimedRouteSVG 로 짙게 */
  function emptyRouteSVG(ri, clickable, selRi) {
    var r = ROUTES[ri];
    var c = RC[r.color] || RC.grey;
    var h = 24;
    var fill = c.fill || c.bg, stroke = c.stroke || c.ln, sw = c.sw || 2;
    var dashAttr = c.dash ? (' stroke-dasharray="' + c.dash + '"') : '';
    /* 검정=파스텔 슬레이트 실선 / 회색(무색)=연한 베이지 점선 틀(빛줄기 없음) / 흰색=순백+베이지 실선 */
    var hlOp = r.color === 'white' ? .7 : r.color === 'grey' ? 0 : r.color === 'black' ? .22 : .38;
    var cls = 'rt' + (clickable ? ' clickable' : '') + (selRi === ri ? ' sel' : '');
    if (routeCurved(r)) {
      var cg = curveGeom(r);
      var locoMidX = (cg.cells[0].cx + cg.cells[cg.cells.length - 1].cx) / 2;
      var o = '<g class="' + cls + '" data-ri="' + ri + '" data-c="' + r.color + '">';
      cg.cells.forEach(function (cell, ci) {
        var sl = cell.len;
        o += '<g transform="translate(' + cell.cx.toFixed(2) + ',' + cell.cy.toFixed(2) + ') rotate(' + cell.ang.toFixed(2) + ')">';
        o += '<rect class="rt-hit" x="' + (-sl / 2 - 7).toFixed(2) + '" y="' + (-h / 2 - 7) + '" width="' + (sl + 14).toFixed(2) + '" height="' + (h + 14) + '" rx="12"/>';
        o += '<rect class="rt-hl" x="' + (-sl / 2 - 5).toFixed(2) + '" y="' + (-h / 2 - 5) + '" width="' + (sl + 10).toFixed(2) + '" height="' + (h + 10) + '" rx="14"/>';
        if (r.tunnel) o += '<rect class="tunnel-halo" x="' + (-sl / 2 - 8).toFixed(2) + '" y="' + (-h / 2 - 8) + '" width="' + (sl + 16).toFixed(2) + '" height="' + (h + 16) + '" rx="18" fill="none" stroke="#7A5C38" stroke-width="4.4" stroke-dasharray="14 10" stroke-linecap="round" opacity=".82"/>';
        if (r.ferry && ci >= r.n - r.ferry) {
          /* v2.8.2 — 곡선 페리 노선의 기관차 칸도 회색 바탕 + 기관차 그림으로 통일(직선 노선과 같은 규칙)
             v2.8.3 — 기관차 모양 통일 + 방향 교정(상하 뒤집힘 0 · 왼쪽/오른쪽 보기) */
          var fsc = locoMapScale(sl);
          o += '<rect x="' + (-sl / 2).toFixed(2) + '" y="' + (-h / 2) + '" width="' + sl.toFixed(2) + '" height="' + h + '" rx="7.5" fill="#C4C7CE" stroke="#7A818D" stroke-width="3" stroke-dasharray="6 4"/>';
          o += locoChipSVG(0, 0, fsc, cell.ang, cell.cx > locoMidX);
        } else {
          o += '<rect x="' + (-sl / 2).toFixed(2) + '" y="' + (-h / 2) + '" width="' + sl.toFixed(2) + '" height="' + h + '" rx="7.5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + dashAttr + '/>';
          if (hlOp > 0) o += '<rect x="' + (-sl / 2 + 3).toFixed(2) + '" y="' + (-h / 2 + 3.2) + '" width="' + Math.max(2, sl - 6).toFixed(2) + '" height="4.6" rx="2.3" fill="#fff" opacity="' + hlOp + '"/>';
        }
        o += '</g>';
      });
      o += '</g>';
      return o;
    }
    var g = routeGeom(r);
    var out = '<g class="' + cls + '" data-ri="' + ri + '" data-c="' + r.color + '" transform="translate(' + g.mx.toFixed(2) + ',' + g.my.toFixed(2) + ') rotate(' + g.ang.toFixed(2) + ')">';
    out += '<rect class="rt-hit" x="' + (-g.total / 2 - 7).toFixed(2) + '" y="' + (-h / 2 - 7) + '" width="' + (g.total + 14).toFixed(2) + '" height="' + (h + 14) + '" rx="12"/>';
    out += '<rect class="rt-hl" x="' + (-g.total / 2 - 5).toFixed(2) + '" y="' + (-h / 2 - 5) + '" width="' + (g.total + 10).toFixed(2) + '" height="' + (h + 10) + '" rx="14"/>';
    if (r.tunnel) {
      out += '<rect class="tunnel-halo" x="' + (-g.total / 2 - 8).toFixed(2) + '" y="' + (-h / 2 - 8) + '" width="' + (g.total + 16).toFixed(2) + '" height="' + (h + 16) + '" rx="18" fill="none" stroke="#7A5C38" stroke-width="4.4" stroke-dasharray="14 10" stroke-linecap="round" opacity=".82"/>';
    }
    for (var i = 0; i < r.n; i++) {
      var cx = -g.total / 2 + g.slotLen / 2 + i * (g.slotLen + g.gap);
      var x = cx - g.slotLen / 2;
      if (r.ferry && i >= r.n - r.ferry) {
        /* 페리 노선의 기관차 칸 — 회색 바탕 + 기관차 그림으로 통일
           v2.8.3 — 맵 x좌표(cx*cos(ang))가 노선 중심보다 왼쪽이면 왼쪽 보기, 오른쪽이면 좌우 반전 */
        var sc = locoMapScale(g.slotLen);
        var cellMapDx = cx * Math.cos(g.ang * Math.PI / 180);
        out += '<rect x="' + x.toFixed(2) + '" y="' + (-h / 2) + '" width="' + g.slotLen.toFixed(2) + '" height="' + h + '" rx="7.5" fill="#C4C7CE" stroke="#7A818D" stroke-width="3" stroke-dasharray="6 4"/>';
        out += locoChipSVG(cx, 0, sc, g.ang, cellMapDx > 0);
      } else {
        out += '<rect x="' + x.toFixed(2) + '" y="' + (-h / 2) + '" width="' + g.slotLen.toFixed(2) + '" height="' + h + '" rx="7.5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"' + dashAttr + '/>';
        if (hlOp > 0) out += '<rect x="' + (x + 3).toFixed(2) + '" y="' + (-h / 2 + 3.2) + '" width="' + Math.max(2, g.slotLen - 6).toFixed(2) + '" height="4.6" rx="2.3" fill="#fff" opacity="' + hlOp + '"/>';
      }
    }
    out += '</g>';
    return out;
  }

  /* 놓인 기차 한 칸 (중심 0,0 기준) — 짙은 단색 입체 기차 + 흰 테두리 · 그림자 */
  function trainCellInner(w, h, p) {
    var x = -w / 2, out = '';
    out += '<rect x="' + (x + 0.8).toFixed(2) + '" y="' + (-h / 2 + 3.2) + '" width="' + w.toFixed(2) + '" height="' + h + '" rx="8" fill="#3A2812" opacity=".26"/>';
    out += '<rect x="' + x.toFixed(2) + '" y="' + (-h / 2) + '" width="' + w.toFixed(2) + '" height="' + h + '" rx="8" fill="' + p.c + '" stroke="#FFFDF6" stroke-width="3.4"/>';
    out += '<rect x="' + (x + 3).toFixed(2) + '" y="' + (-h / 2 + 2.6) + '" width="' + Math.max(2, w - 6).toFixed(2) + '" height="4.4" rx="2.2" fill="#fff" opacity=".42"/>';
    out += '<rect x="' + (x + 3).toFixed(2) + '" y="' + (h / 2 - 6.4) + '" width="' + Math.max(2, w - 6).toFixed(2) + '" height="3.8" rx="1.9" fill="' + p.d + '" opacity=".55"/>';
    if (w > 34) {
      out += '<rect x="-7.4" y="-3.4" width="5.6" height="6.8" rx="1.8" fill="#FFF3D6" opacity=".95"/>';
      out += '<rect x="1.8" y="-3.4" width="5.6" height="6.8" rx="1.8" fill="#FFF3D6" opacity=".95"/>';
    } else {
      out += '<rect x="-3.2" y="-3.4" width="6.4" height="6.8" rx="1.8" fill="#FFF3D6" opacity=".95"/>';
    }
    out += '<circle cx="' + (x + 6).toFixed(2) + '" cy="7.4" r="2.1" fill="' + p.d + '"/>';
    out += '<circle cx="' + (x + w - 6).toFixed(2) + '" cy="7.4" r="2.1" fill="' + p.d + '"/>';
    return out;
  }
  /* v2.8.1 — AI가 연결한 노선 테두리 강조(정적): AI 기차 색 테두리 + 옅은 색 채움
     v2.8.3 — 흰 바탕선(ai-frame-bg) 제거: 한 줄 실선 테두리만 */
  function aiRouteFrameSVG(len) {
    var x = (-len / 2 - 8).toFixed(2), w = (len + 16).toFixed(2), hh = 44;
    return '<rect class="ai-frame-tint" x="' + x + '" y="' + (-hh / 2) + '" width="' + w + '" height="' + hh + '" rx="16"/>' +
      '<rect class="ai-frame" x="' + x + '" y="' + (-hh / 2) + '" width="' + w + '" height="' + hh + '" rx="16"/>';
  }
  /* v2.8.4 — 최종 보드 최장 연속 노선 강조 프레임(정적): 옅은 금색 후광 + 굵은 금색 테두리. 기차 셈 위가 아니라 아래에 깔아 기차가 그대로 보인다 */
  function expFrameSVG(len) {
    var x = (-len / 2 - 10).toFixed(2), w = (len + 20).toFixed(2), hh = 48;
    return '<rect class="exp-glow" x="' + x + '" y="' + (-hh / 2) + '" width="' + w + '" height="' + hh + '" rx="17"/>' +
      '<rect class="exp-frame" x="' + x + '" y="' + (-hh / 2) + '" width="' + w + '" height="' + hh + '" rx="17"/>';
  }
  function claimedRouteSVG(ri, dim, assist, aiHi, expHi, subDim) {
    var r = ROUTES[ri];
    var pi = S.owners[ri];
    var p = PLAYER_COLORS[S.players[pi].colorIdx] || PLAYER_COLORS[0];
    var h = 28;
    var isAi = !!(aiHi && aiHi.route === ri);
    var cls = 'claimed' + (dim ? ' dim' : '') + (subDim ? ' subdim' : '') + (isAi ? ' ai-hi' : '') + (expHi ? ' exp-hi' : '');
    if (routeCurved(r)) {
      var cg = curveGeom(r);
      var cs = '<g class="' + cls + '" data-ri="' + ri + '" data-owner="' + pi + '">';
      cg.cells.forEach(function (cell) {
        var w = cell.len + 2.2;
        cs += '<g transform="translate(' + cell.cx.toFixed(2) + ',' + cell.cy.toFixed(2) + ') rotate(' + cell.ang.toFixed(2) + ')">';
        if (expHi) cs += expFrameSVG(cell.len);
        if (assist) cs += '<rect class="claim-glow" x="' + (-cell.len / 2 - 6).toFixed(2) + '" y="' + (-h / 2 - 6) + '" width="' + (cell.len + 12).toFixed(2) + '" height="' + (h + 12) + '" rx="14"/>';
        if (isAi) cs += aiRouteFrameSVG(cell.len);
        cs += trainCellInner(w, h, p) + '</g>';
      });
      cs += '</g>';
      return cs;
    }
    var g = routeGeom(r);
    var w = g.slotLen + 2.2;
    var out = '<g class="' + cls + '" data-ri="' + ri + '" data-owner="' + pi + '" transform="translate(' + g.mx.toFixed(2) + ',' + g.my.toFixed(2) + ') rotate(' + g.ang.toFixed(2) + ')">';
    if (expHi) out += expFrameSVG(g.total);
    if (assist) {
      out += '<rect class="claim-glow" x="' + (-g.total / 2 - 6).toFixed(2) + '" y="' + (-h / 2 - 6) + '" width="' + (g.total + 12).toFixed(2) + '" height="' + (h + 12) + '" rx="14"/>';
    }
    if (isAi) out += aiRouteFrameSVG(g.total);
    for (var i = 0; i < r.n; i++) {
      var cx = -g.total / 2 + g.slotLen / 2 + i * (g.slotLen + g.gap);
      out += '<g transform="translate(' + cx.toFixed(2) + ',0)">' + trainCellInner(w, h, p) + '</g>';
    }
    out += '</g>';
    return out;
  }

  /* v2.8 — 기차역 아이콘 도시별 오프셋 [dx, dy, scale] : 도시 이름(라벨)을 가리지 않는 빈 방향으로 자동 배치 */
  var ST_POS = [[22,5,1.28],[-21,17,1.28],[-33,-18,1.28],[-14,29,1.28],[11,1,1.28],[25,21,1.28],[21,17,1.28],[-12,-4,1.28],[-22,-13,1.28],[11,24,1.28],[12,-4,1.28],[11,24,1.28],[-31,27,1.28],[28,7,1.28],[21,17,1.28],[-5,7,1.28],[-21,17,1.28],[31,27,1.28],[0,26,1.28],[-11,1,1.18],[-28,7,1.28],[14,29,1.28],[8,-12,1.28],[24,-4,1.28],[-33,-18,1.28],[11,1,1.28],[11,1,1.18],[-22,-13,1.28],[-17,-11,1.28],[41,-21,1.28],[-17,37,1.28],[18,-4,1.28],[-18,-4,1.28],[0,-34,1.28],[-13,-17,1.28],[8,4,1.28],[0,-48,1.28],[-25,21,1.28],[-22,5,1.28],[0,26,1.28],[0,-28,1.28],[-21,17,1.28],[17,-11,1.28],[0,-16,1.28],[11,24,1.28],[-22,5,1.28],[0,-40,1.28]];
  function stationSVG(ci, pi, aiHi) {
    var c = CITIES[ci];
    var p = PLAYER_COLORS[S.players[pi].colorIdx] || PLAYER_COLORS[0];
    var o = ST_POS[ci] || [0, -4, 1.28];
    return '<g class="station' + (aiHi ? ' ai-hi' : '') + '" data-owner="' + pi + '" data-ci="' + ci + '" transform="translate(' + (c.x + o[0]).toFixed(1) + ',' + (c.y + o[1]).toFixed(1) + ') scale(' + o[2] + ')">' +
      (aiHi ? '<circle class="ai-st-ring" cx="0" cy="-6" r="42"/>' : '') +
      '<ellipse cx="0" cy="16" rx="26" ry="9" fill="#3A2812" opacity=".2"/>' +
      '<path d="M-24,-2 L0,-25 L24,-2 Z" fill="' + p.d + '" stroke="#FFF9EC" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="-19" y="-3" width="38" height="25" rx="4.5" fill="' + p.c + '" stroke="#FFF9EC" stroke-width="4"/>' +
      '<rect x="-9" y="3.5" width="18" height="12" rx="3.2" fill="#FFF3D6" opacity=".96"/>' +
      '<path d="M0,-25 L0,-32" stroke="' + p.d + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-34" r="4.2" fill="' + p.c + '" stroke="#FFF9EC" stroke-width="2.4"/>' +
      '</g>';
  }

  function compassSVG() {
    var pts = '';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, r1 = i % 2 === 0 ? 64 : 36, r2 = i % 2 === 0 ? 15 : 9;
      var x1 = Math.cos(a - Math.PI / 2) * r1, y1 = Math.sin(a - Math.PI / 2) * r1;
      var x2 = Math.cos(a - Math.PI / 2 + Math.PI / 4) * r2, y2 = Math.sin(a - Math.PI / 2 + Math.PI / 4) * r2;
      var x3 = Math.cos(a - Math.PI / 2 - Math.PI / 4) * r2, y3 = Math.sin(a - Math.PI / 2 - Math.PI / 4) * r2;
      pts += '<path d="M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' L' + x3.toFixed(1) + ',' + y3.toFixed(1) + ' Z" fill="' + (i % 2 === 0 ? '#8B6A42' : '#C7A874') + '"/>';
    }
    return '<g transform="translate(178,1260)" opacity=".6">' +
      '<circle r="66" fill="none" stroke="#8B6A42" stroke-width="3"/>' +
      '<circle r="51" fill="none" stroke="#8B6A42" stroke-width="1.6" stroke-dasharray="5 5"/>' +
      pts +
      '<text x="0" y="-82" text-anchor="middle" class="map-compass-lbl">N</text>' +
      '</g>';
  }

  /* opt: { interactive, stationMode, scorePi, assist:[ri], hl:{ai,bi}, aiHi:{route,open,deck,station,tickets}, expHi:{edges:[ri], start, end} } */
  function buildMapSVG(opt) {
    opt = opt || {};
    var hl = opt.hl || null;
    var aiHi = opt.aiHi || null;
    var hlSet = {};
    if (hl) { hlSet[hl.ai] = 1; hlSet[hl.bi] = 1; }
    var s = '<svg class="map-svg tt-map-svg" viewBox="' + MAP_VIEW + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="티켓 투 라이드 유럽 노선 지도">';
    s += '<defs>' +
      '<radialGradient id="ttParch" cx="50%" cy="42%" r="72%"><stop offset="0%" stop-color="#FCF7EA"/><stop offset="58%" stop-color="#F5EAD6"/><stop offset="100%" stop-color="#EBDABD"/></radialGradient>' +
      '<radialGradient id="ttSeaU" gradientUnits="userSpaceOnUse" cx="1471" cy="886" r="1476"><stop offset="0%" stop-color="#FCF7EA"/><stop offset="58%" stop-color="#F5EAD6"/><stop offset="100%" stop-color="#EBDABD"/></radialGradient>' +
      '<linearGradient id="ttLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F2E3C3"/><stop offset="55%" stop-color="#ECD7AE"/><stop offset="100%" stop-color="#E4C999"/></linearGradient>' +
      '<linearGradient id="ttLandU" gradientUnits="userSpaceOnUse" x1="0" y1="118" x2="0" y2="1998"><stop offset="0%" stop-color="#F2E3C3"/><stop offset="55%" stop-color="#ECD7AE"/><stop offset="100%" stop-color="#E4C999"/></linearGradient>' +
      '<pattern id="ttGrain" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18 L18 0" stroke="#8C6A3C" stroke-width=".7" opacity=".055"/><path d="M0 0 L18 18" stroke="#8C6A3C" stroke-width=".7" opacity=".04"/></pattern>' +
      '</defs>';
    s += '<rect x="0" y="0" width="764" height="536" fill="url(#ttParch)"/>';
    s += '<rect x="0" y="0" width="764" height="536" fill="url(#ttGrain)"/>';
    s += '<g class="tt-board" transform="translate(' + OX + ',' + OY + ') scale(' + SC + ') translate(-10,-110)">';
    s += '<path class="land" d="' + LAND + '" fill="url(#ttLandU)" stroke="#B89A6A" stroke-width="3.4" stroke-linejoin="round"/>';
    s += '<path d="' + LAND + '" fill="none" stroke="#FFF9EA" stroke-width="1.2" stroke-linejoin="round" opacity=".5"/>';
    /* 흑해·아조프해 — 땅 위에 바다 조각을 덮어 바다로 */
    SEA_PATCH.forEach(function (d) {
      s += '<path class="sea-patch" d="' + d + '" fill="url(#ttSeaU)" stroke="#B89A6A" stroke-width="3.4" stroke-linejoin="round"/>';
    });
    /* 발트해 축소 땅 패치 + 새 해안선 */
    s += '<path class="land-patch" d="' + LAND_PATCH + '" fill="url(#ttLandU)"/>';
    s += '<path d="' + BALTIC_COAST + '" fill="none" stroke="#B89A6A" stroke-width="3.4" stroke-linejoin="round"/>';
    s += '<path d="' + BALTIC_COAST + '" fill="none" stroke="#FFF9EA" stroke-width="1.2" stroke-linejoin="round" opacity=".5"/>';
    SEA.forEach(function (x) {
      s += '<text class="map-sea-lbl" x="' + x.x + '" y="' + x.y + '" text-anchor="middle"' + (x.size ? (' style="font-size:' + x.size + 'px"') : '') + ' transform="rotate(' + (x.rot || 0) + ' ' + x.x + ' ' + x.y + ')">' + esc(x.ko) + '</text>';
    });
    s += compassSVG();

    var i;
    /* v2.8.4 — 최종 보드 최장 연속 노선 강조 대상(expHi.edges) */
    var expHi = opt.expHi || null;
    var expSet = {};
    if (expHi && expHi.edges) for (i = 0; i < expHi.edges.length; i++) expSet[+expHi.edges[i]] = 1;
    /* 빈 노선 */
    s += '<g class="routes-empty">';
    for (i = 0; i < N_ROUTES; i++) {
      if (S.owners[i] >= 0) continue;
      if (opt.scorePi !== undefined && opt.scorePi !== null) { s += emptyRouteSVG(i, false, null); continue; }
      var clickable = !!opt.interactive && !opt.stationMode && S.owners[i] < 0 && !(S.n <= 3 && ROUTES[i].pair >= 0 && S.owners[ROUTES[i].mate] >= 0);
      s += emptyRouteSVG(i, clickable, null);
    }
    s += '</g>';

    /* 놓인 기차 */
    s += '<g class="routes-claimed">';
    var assist = opt.assist || [];
    var aidx = [];
    for (i = 0; i < assist.length; i++) aidx.push(+assist[i]);
    for (i = 0; i < N_ROUTES; i++) {
      if (S.owners[i] < 0) continue;
      var dim = false, isAssist = aidx.indexOf(i) >= 0, subDim = false;
      var isExp = !!expSet[i];
      if (opt.scorePi !== undefined && opt.scorePi !== null) {
        dim = (S.owners[i] !== opt.scorePi) && !isAssist;
        /* 최장 노선 강조 중에는 내 OTHER 노선을 옅게 낮춰 경로가 또렷하게 보이게 */
        if (expHi && S.owners[i] === opt.scorePi && !isExp) subDim = true;
      }
      s += claimedRouteSVG(i, dim, isAssist, aiHi, isExp, subDim);
    }
    s += '</g>';

    /* v2.8.1 — AI가 연결한 노선의 양 끝 도시 링(정적) */
    if (aiHi && aiHi.route >= 0 && S.owners[aiHi.route] >= 0) {
      var ari = ROUTES[aiHi.route];
      s += '<g class="ai-route-ends">';
      [ari.ai, ari.bi].forEach(function (ci) {
        var c = CITIES[ci]; if (!c) return;
        s += '<g transform="translate(' + c.x + ',' + c.y + ')"><circle class="ai-st-ring" r="25"/></g>';
      });
      s += '</g>';
    }

    /* 도시 */
    s += '<g class="cities">';
    CITIES.forEach(function (c, ci) {
      var pick = !!opt.stationMode;
      var hasSt = S.stations[ci] !== undefined;
      var cls = pick ? ('city' + (hasSt ? '' : ' city-pick')) : 'city';
      s += '<g class="' + cls + '" data-ci="' + ci + '">' +
        (pick && !hasSt ? '<circle class="city-ring" cx="' + c.x + '" cy="' + c.y + '" r="24"/>' : '') +
        '<circle cx="' + c.x + '" cy="' + c.y + '" r="16" fill="#F9ECCE" stroke="#573B21" stroke-width="4.4"/>' +
        '<circle cx="' + c.x + '" cy="' + c.y + '" r="10.4" fill="#E3A543" stroke="#A56E28" stroke-width="2.4"/>' +
        '<circle cx="' + (c.x - 4) + '" cy="' + (c.y - 4.2) + '" r="3" fill="#FFF5DA" opacity=".78"/>' +
      '</g>';
    });
    s += '</g>';

    /* v2.8.4 — 최장 연속 노선 강조: 양 끝 도시 링 (도시 원 위에 그려 또렷하게) */
    if (expHi && expHi.edges && expHi.edges.length) {
      var expEnds = [];
      if (expHi.start >= 0) expEnds.push(expHi.start);
      if (expHi.end >= 0 && expHi.end !== expHi.start) expEnds.push(expHi.end);
      s += '<g class="exp-ends">';
      expEnds.forEach(function (ci) {
        var c = CITIES[ci]; if (!c) return;
        s += '<g transform="translate(' + c.x + ',' + c.y + ')"><circle class="exp-end" r="27"/></g>';
      });
      s += '</g>';
    }

    /* 목적지 강조 링 — 도시 이름 아래에 깔아 글씨가 가리지 않게 */
    if (hl) {
      s += '<g class="city-hl-group">';
      [hl.ai, hl.bi].forEach(function (ci) {
        var c = CITIES[ci]; if (!c) return;
        s += '<g class="city-hl" transform="translate(' + c.x + ',' + c.y + ')">' +
          '<circle class="hl-pulse" r="34"/>' +
          '<circle class="hl-ring" r="42"/>' +
          '<circle class="hl-ring2" r="28"/>' +
        '</g>';
      });
      s += '</g>';
    }

    /* 기차역 — v2.8: 라벨보다 먼저 그려 도시 이름이 항상 위에 보이게 (오프셋도 라벨을 피해 배치) */
    s += '<g class="stations">';
    Object.keys(S.stations).forEach(function (k) { s += stationSVG(+k, S.stations[k], !!(aiHi && aiHi.station === +k)); });
    s += '</g>';

    /* 도시 이름 */
    s += '<g class="city-labels">';
    CITIES.forEach(function (c, ci) {
      s += '<text class="map-city-lbl' + (hlSet[ci] ? ' hl' : '') + '" x="' + (c.x + c.dx).toFixed(1) + '" y="' + (c.y + c.dy).toFixed(1) + '" text-anchor="' + c.a + '">' + esc(c.ko) + '</text>';
    });
    s += '</g>';

    /* 목적지 핀 — 글씨 위에 또렷하게 */
    if (hl) {
      s += '<g class="city-hl-pins">';
      [hl.ai, hl.bi].forEach(function (ci) {
        var c = CITIES[ci]; if (!c) return;
        s += '<g class="hl-pin" transform="translate(' + c.x + ',' + c.y + ')"><g transform="' + (c.y < 170 ? 'translate(0,54) scale(1,-1)' : 'translate(0,-62)') + '">' +
            '<path d="M0,2 C-17,-18 -23,-37 0,-56 C23,-37 17,-18 0,2 Z" fill="#F59E0B" stroke="#7A3E00" stroke-width="4" stroke-linejoin="round"/>' +
            '<circle cx="0" cy="-36" r="8.5" fill="#FFF8E7" stroke="#7A3E00" stroke-width="3"/>' +
          '</g></g>';
      });
      s += '</g>';
    }

    s += '</g></svg>';
    return s;
  }

  /* ================= 18. 화면 렌더 — 헤더 · 설정 ================= */
  /* 상단 버튼 SVG — 캐스캐디아의 책(cs-ico-book)·셔플(cs-ico-shuffle)과 같은 도형 · 점수표는 표 모양 */
  function hic(name) {
    if (name === 'book') return '<svg class="tt-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v13.4c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.4v13.4" stroke="currentColor" stroke-width="1.8"/></svg>';
    if (name === 'shuffle') return '<svg class="tt-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4.4c4.6 0 5.6 10 10.2 10H21M3 17h4.4c1.4 0 2.4-.9 3.3-2.2M21 7h-3.4c-1.4 0-2.4.9-3.3 2.2M18.2 4.2L21 7l-2.8 2.8M18.2 14.2L21 17l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (name === 'table') return '<svg class="tt-hic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.6 9.4h16.8M9.4 9.4v10M14.8 9.4v10" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
    return '';
  }
  function headerHTML() {
    return '<header class="bg-hdr tt-hdr">' +
      '<div class="bg-hdr-l">' +
        '<button type="button" class="bg-hbtn bg-hhome" data-bg-hdr="home" aria-label="홈으로">← 홈</button>' +
        '<span class="bg-hico" aria-hidden="true">🚂</span>' +
        '<span class="bg-htitle">티켓 투 라이드: 유럽</span>' +
      '</div>' +
      '<div class="bg-hdr-r">' +
        '<button type="button" class="bg-hbtn tt-hbtn" data-act="scoreTable" aria-label="점수표 보기">' + hic('table') + ' 점수표</button>' +
        '<button type="button" class="bg-hbtn tt-hbtn" data-bg-hdr="manual">' + hic('book') + ' 설명서</button>' +
        '<button type="button" class="bg-hbtn tt-hbtn tt-gold" data-bg-hdr="new">' + hic('shuffle') + ' 새 게임</button>' +
      '</div>' +
    '</header>';
  }

  /* 점수표 모달 — 노선 길이별 점수(설명서 7쪽) + 남은 기차역 + 가장 긴 노선 */
  var ROUTE_PTS_TBL = [1, 2, 3, 4, 5, 6].map(function (n) { return { n: n, pts: n === 5 ? 10 : ROUTE_PTS[n] }; });
  function scoreTableHTML() {
    var rows = ROUTE_PTS_TBL.map(function (x) {
      return '<tr><td class="len">' + x.n + '칸</td><td class="pts">' + x.pts + '점</td></tr>';
    }).join('');
    return '<div class="tt-modal" data-act="scoreTableClose">' +
      '<div class="tt-modal-box" role="dialog" aria-label="점수표">' +
        '<div class="tt-modal-hd"><span class="tt-modal-ic">📊</span><h3>점수표</h3><button type="button" class="x" data-act="scoreTableClose" aria-label="닫기">✕</button></div>' +
        '<table class="tt-stbl"><thead><tr><th>노선 길이</th><th>점수</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="tt-sbonus">' +
          '<div class="tt-sbrow"><span>🏛️ 남은 기차역</span><b>1개당 +4점</b></div>' +
          '<div class="tt-sbrow"><span>🚄 가장 긴 노선</span><b>+10점</b></div>' +
        '</div>' +
        '<div class="tt-sbnote">목적지 카드는 이으면 +점수 · 못 이으면 −점수 · 8칸 노선(1개)은 21점</div>' +
      '</div>' +
    '</div>';
  }

  /* v2.8.1 — 활성 좌석 기차 색이 겹치지 않게 정리 (인원 변경·예전 저장 대비) */
  function fixSeatColors(lim) {
    var used = {}, i, k;
    for (i = 0; i < lim && i < S.seats.length; i++) {
      var ci = S.seats[i].colorIdx;
      if (ci < 0 || ci >= PLAYER_COLORS.length || used[ci]) {
        for (k = 0; k < PLAYER_COLORS.length; k++) if (!used[k]) { ci = k; break; }
        S.seats[i].colorIdx = ci;
      }
      used[ci] = 1;
    }
  }

  function renderSetup() {
    var aiMode = S.n === 1;
    var counts = [1, 2, 3, 4, 5].map(function (n) {
      if (n === 1) return '<button type="button" class="tt-count-btn' + (S.n === 1 ? ' on' : '') + '" data-act="count" data-n="1"><b>1인</b><small>vs AI</small></button>';
      var sub = n === 2 ? '가장 빠른 확장' : n === 5 ? '꽉 찬 유럽' : '표준 규칙';
      return '<button type="button" class="tt-count-btn' + (S.n === n ? ' on' : '') + '" data-act="count" data-n="' + n + '"><b>' + n + '명</b><small>' + sub + '</small></button>';
    }).join('');
    var lvNow = S.aiLevel || 'normal';
    /* v2.8.1 — 난이도 버튼은 AI 행 오른쪽(원래 색 원 자리)으로 이동, 위쪽 별도 줄 제거 */
    var aiLvBtns = ['easy', 'normal', 'hard'].map(function (lv) {
      return '<button type="button" class="tt-ai-btn' + (lvNow === lv ? ' on' : '') + '" data-act="aiLevel" data-lv="' + lv + '" aria-pressed="' + (lvNow === lv) + '">' + AI_LEVELS[lv] + '</button>';
    }).join('');
    var seatRows = aiMode ? 2 : S.n;

    var rows = S.seats.map(function (seat, i) {
      var off = i >= seatRows;
      var pal = PLAYER_COLORS.map(function (pc0, ci) {
        return '<button type="button" class="tt-sw' + (seat.colorIdx === ci ? ' on' : '') + '" data-act="swatch" data-p="' + i + '" data-c="' + ci + '" style="background:' + pc0.c + '" aria-label="' + (aiMode && i === 1 ? 'AI ' : '플레이어 ' + (i + 1) + ' ') + pc0.ko + '"' + (off ? ' disabled' : '') + '></button>';
      }).join('');
      if (aiMode && i === 1) {
        return '<div class="tt-prow tt-ai-row" data-seat="1">' +
          '<span class="tt-phue" style="--pc:' + PLAYER_COLORS[seat.colorIdx].c + '"></span>' +
          '<span class="tt-ai-name">🤖 AI (' + AI_LEVELS[lvNow] + ')</span>' +
          '<span class="tt-palette">' + pal + '</span>' +
          '<span class="tt-ai-lvset" role="group" aria-label="AI 난이도">' + aiLvBtns + '</span>' +
          '<span class="tt-pright">' +
            '<button type="button" class="tt-seat-btn' + (S.first === i ? ' on' : '') + '" data-act="first" data-p="' + i + '">' + (S.first === i ? '🚩 선 플레이어' : '선 플레이어로') + '</button>' +
          '</span>' +
        '</div>';
      }
      return '<div class="tt-prow' + (off ? ' off' : '') + '" data-seat="' + i + '">' +
        '<span class="tt-phue" style="--pc:' + PLAYER_COLORS[seat.colorIdx].c + '"></span>' +
        '<input class="tt-pname-in" data-act="name" data-p="' + i + '" value="' + esc(seat.name) + '" maxlength="10" aria-label="플레이어 ' + (i + 1) + ' 이름"' + (off ? ' disabled' : '') + '>' +
        '<span class="tt-palette">' + pal + '</span>' +
        '<span class="tt-pright">' +
          '<button type="button" class="tt-seat-btn' + (S.first === i ? ' on' : '') + '" data-act="first" data-p="' + i + '"' + (off ? ' disabled' : '') + '>' + (S.first === i ? '🚩 선 플레이어' : '선 플레이어로') + '</button>' +
        '</span>' +
      '</div>';
    }).join('');

    return '<div class="tt-setup">' +
      '<div class="tt-setup-main">' +
        '<div class="tt-setup-left tt-card">' +
          '<div class="tt-sc-head"><span class="tt-step">1</span><span class="tt-sc-title">함께할 인원</span><span class="tt-sc-hint">1인(AI)~5명 · 선 플레이어부터 차례가 돌아가요</span></div>' +
          '<div class="tt-count-row">' + counts + '</div>' +
          '<div class="tt-dash"></div>' +
          '<div class="tt-sub-title"><span class="tt-step" style="width:22px;height:22px;font-size:12px;">2</span>플레이어 · 기차 색<small>이름을 누르면 바꿀 수 있어요</small></div>' +
          '<div class="tt-plist">' + rows + '</div>' +
          '<div class="tt-setup-note">' + (aiMode ? '🎨 기차 색은 빨강·파랑·초록·노랑·검정 5가지 — 사람이 AI와 같은 색을 고르면 AI가 남는 다른 색으로 자동으로 바뀌어요.' : '🎨 기차 색은 빨강·파랑·초록·노랑·검정 5가지 — 색을 고르면 기존 플레이어와 서로 바뀌어요.') + '<br>🚩 <b>선 플레이어</b>를 누르면 그 사람부터 첫 차례를 시작해요.</div>' +
        '</div>' +
        '<div class="tt-setup-right">' +
          '<div class="tt-hero">' +
            '<div class="tt-hero-top"><span>EUROPEAN EXPRESS</span><span>유럽 횡단 열차권 · No. 045</span></div>' +
            '<div class="tt-hero-route">' +
              '<div class="tt-hero-city"><b>런던</b><small>LONDON</small></div>' +
              '<div class="tt-hero-line"><i>🚂</i></div>' +
              '<div class="tt-hero-city r"><b>이스탄불</b><small>İSTANBUL</small></div>' +
            '</div>' +
            '<div class="tt-hero-meta"><span class="tt-hero-chip">👥 1~5명</span><span class="tt-hero-chip">⏱ 40~60분</span><span class="tt-hero-chip">🧩 8세 이상</span></div>' +
          '</div>' +
          '<div class="tt-rules tt-card">' +
            '<div class="tt-sc-head"><span class="tt-sc-title" style="font-size:16px;">🎫 게임 한눈에</span><span class="tt-sc-hint">표준 규칙</span></div>' +
            '<div class="tt-tiles">' +
              '<div class="tt-tile"><b>45개</b><small>한 사람 기차</small></div>' +
              '<div class="tt-tile"><b>3개</b><small>한 사람 기차역</small></div>' +
              '<div class="tt-tile"><b>2개 이하</b><small>남으면 마지막 1라운드</small></div>' +
            '</div>' +
            '<ul class="tt-rlist">' +
              '<li><span class="ic">🛤️</span><span>같은 색 기차 카드를 내고 두 도시 사이 <b>노선</b>을 차지해요. <b>1칸 1점 · 2칸 2점 · 3칸 4점 · 4칸 7점 · 6칸 15점 · 8칸 21점</b></span></li>' +
              '<li><span class="ic">🎫</span><span>시작 때 <b>장거리 1 + 일반 3</b> 중 <b>최소 2장</b>을 골라요. 이으면 <b>+점수</b>, 못 이으면 <b>−점수</b>!</span></li>' +
              '<li><span class="ic">🏆</span><span>가장 긴 노선 <b>+10점</b>(유럽 익스프레스) · 안 쓴 기차역 1개당 <b>+4점</b></span></li>' +
              '<li><span class="ic">🚇</span><span><b>터널</b>은 덱에서 3장을 뒤집어 같은 색이 나오면 한 장 더! <b>페리</b>는 기관차 카드가 꼭 필요해요.</span></li>' +
              '<li><span class="ic">🏛️</span><span><b>기차역</b>은 1번째 1장 · 2번째 같은 색 2장 · 3번째 같은 색 3장 — 다른 사람 노선 1개를 내 목적지에 이어 쓸 수 있어요.</span></li>' +
            '</ul>' +
            '<div class="tt-palrow">노선 색 ' +
              ROUTE_COLORS.map(function (k) { return '<span><i style="background:' + RC[k].solid + '"></i>' + RC[k].ko + '</span>'; }).join('') +
              '<span class="tt-hero-chip" style="padding:0 7px;">기관차(만능)</span>' +
            '</div>' +
            '<div class="tt-tip">💡 첫 차례 전, 각자 목적지 카드 4장 중 최소 2장을 고르고 출발해요.</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="tt-setup-foot">' +
        '<div class="tt-foot-hint">🎟️ 유럽을 가로지르는 철도 여행 — 목적지를 잇고, 가장 긴 노선을 노려 보세요!</div>' +
        '<button type="button" class="tt-start-btn" data-act="start">게임 시작 →</button>' +
      '</div>' +
    '</div>';
  }

  /* ================= 19. 초기 목적지 선택 화면 ================= */
  function pkCardHTML(tid, on, act, k, hi) {
    var t = TICKETS[tid];
    return '<button type="button" class="tt-pkcard' + (t.long ? ' long' : '') + (on ? ' on' : '') + (hi ? ' hi' : '') + '" data-act="' + act + '" data-k="' + k + '">' +
      '<span class="pkt"><span>' + (t.long ? '장거리' : '단거리') + '</span><span class="pkp">' + t.pts + '<small>점</small></span></span>' +
      '<span class="pkr"><span>' + esc(t.a) + '</span><span style="font-size:11px;color:#B08A52;">🚂</span><span>' + esc(t.b) + '</span></span>' +
      '<span class="pks">' + (on ? '✓ 선택됨' : '눌러서 선택') + '</span>' +
    '</button>';
  }

  function initCardHTML(tid, on, k, hi) {
    var t = TICKETS[tid];
    return '<button type="button" class="tt-icard' + (t.long ? ' long' : '') + (on ? ' on' : '') + (hi ? ' hi' : '') + '" data-act="initToggle" data-k="' + k + '">' +
      '<span class="ic-top"><span class="ic-kind">' + (t.long ? '장거리' : '단거리') + '</span><span class="ic-pts">' + t.pts + '<small>점</small></span></span>' +
      '<span class="ic-route"><b>' + esc(t.a) + '</b><i>🚂</i><b>' + esc(t.b) + '</b></span>' +
      '<span class="ic-state">' + (on ? '✓ 선택됨' : '눌러서 선택') + '</span>' +
    '</button>';
  }

  function renderInit() {
    var pi = initPlayerIdx();
    var p = S.players[pi], c = PLAYER_COLORS[p.colorIdx];
    var tix = S.init.tickets[pi];
    var selCnt = S.init.sel.filter(function (v) { return v; }).length;
    var hiId = (S.ui && S.ui.tixHi !== undefined && S.ui.tixHi !== null) ? S.ui.tixHi : null;
    var hl = hiId !== null ? TICKETS[hiId] : null;
    var cards = tix.map(function (tid, k) { return initCardHTML(tid, S.init.sel[k], k, hiId === tid); }).join('');
    var prog = S.init.order.map(function (pIdx, k) {
      var cls = k < S.init.idx ? ' done' : (k === S.init.idx ? ' cur' : '');
      return '<i class="' + cls + '">' + (k < S.init.idx ? '✓' : (k + 1)) + '</i>';
    }).join('');
    return '<div class="tt-init">' +
      '<div class="tt-init-main">' +
        '<div class="tt-init-map tt-card">' +
          '<div class="tt-mapbox">' + buildMapSVG({ hl: hl }) +
            '<div class="tt-zoomctl"><button type="button" data-act="zoomOut" aria-label="지도 축소">−</button><button type="button" data-act="zoomIn" aria-label="지도 확대">＋</button><button type="button" data-act="zoomReset" aria-label="지도 맞춤">⟲</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="tt-init-side tt-card" style="--pcol:' + c.c + ';--pcolsoft:' + hexToRgba(c.c, .18) + '">' +
          '<div class="tt-init-hd">' +
            '<span class="tt-init-who"><i style="background:' + c.c + '"></i>' + esc(p.name) + ' 님</span>' +
            '<span class="tt-init-title">목적지 카드를 고르세요</span>' +
            '<span class="tt-init-prog">' + prog + '</span>' +
          '</div>' +
          '<div class="tt-init-sub"><b>장거리 1 · 단거리 3</b><span>최소 2장 ~ 최대 4장(전체) 선택 가능</span></div>' +
          '<div class="tt-init-cards">' + cards + '</div>' +
          '<div class="tt-init-foot">' +
            '<span class="tt-init-note">' + selCnt + '장 선택됨</span>' +
            '<span class="tt-init-hint">카드 탭 → 지도에 도시 표시</span>' +
            '<button type="button" class="tt-start-btn" data-act="initOk"' + (selCnt < 2 ? ' disabled style="opacity:.45; pointer-events:none;"' : '') + '>선택 완료 (' + selCnt + '장) →</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ================= 20. 플레이 화면 조각 ================= */
  function pubHTML(aiHi) {
    var locked = openReplaceNeeded();
    var locoLock = S.play.drawCount > 0 && !locked; /* 1장 뽑은 뒤 펼쳐진 기관차는 잠금 */
    var hiOpen = (aiHi && aiHi.open) ? aiHi.open : [];
    var open = S.open.map(function (c, i) {
      var isHi = hiOpen.indexOf(i) >= 0;   /* v2.8.1 — AI가 뽑아 간 공개 카드 자리 */
      if (!c) return '<div class="tt-ocard empty' + (isHi ? ' ai-hi' : '') + '" data-open="' + i + '"></div>';
      var cc = RC[c], have = cur().hand[c] || 0;
      var bg = c === 'loco' ? '' : ('background:' + cc.solid + ';color:' + cc.ink + ';border-color:' + cc.dk + ';');
      var lk = locoLock && c === 'loco';   /* 1장 뽑은 뒤 펼쳐진 기관차 — 흐림·자물쇠 없이 탭만 막고 안내 토스트만 */
      return '<button type="button" class="tt-ocard' + (c === 'loco' ? ' loco' : '') + (isHi ? ' ai-hi' : '') + '" data-act="open" data-i="' + i + '" style="' + bg + '" aria-label="공개 카드 ' + (c === 'loco' ? '기관차' : cc.ko) + (lk ? ' — 지금은 뽑을 수 없음' : '') + '"' + (lk ? ' aria-disabled="true"' : '') + '>' +
        (isHi ? '<span class="tt-ai-tag">🤖</span>' : '') +
        '<span class="oc-ic">' + trainGlyph() + '</span>' +
        '<span class="oc-nm">' + (c === 'loco' ? '기관차' : cc.ko) + '</span>' +
        (have > 0 ? '<span class="oc-cnt">' + have + '</span>' : '') +
      '</button>';
    }).join('');
    var ticketsOk = S.phase === 'play' && !S.ui.stationMode && !S.ui.tunnel && !S.ui.ticketPick && !S.play.pendingEnd && S.play.drawCount === 0 && S.destDeck.length > 0;
    return '<div class="tt-pub tt-card' + (locked ? ' locked' : '') + '">' +
      '<div class="tt-pub-hd"><span>🃏 공용 기차 카드</span>' +
        '<span class="tt-discard-chip">버림 ' + S.trainDiscard.length + '장</span>' +
        (locked ? '<button type="button" class="tt-replace" data-act="replaceOpen">🔄 5장 교체</button>' : '<span class="pill">기관차 3장↑ 나오면 5장 교체</span>') +
      '</div>' +
      '<div class="tt-pub-row">' +
        '<div class="tt-deck">' +
          '<button type="button" class="tt-deck-card' + (locked ? ' locked' : '') + (aiHi && aiHi.deck ? ' ai-hi' : '') + '" data-act="deck" aria-label="기차 덱에서 1장 뽑기">' + cardBackHTML('train') + '<b>' + S.trainDeck.length + '</b>' + (aiHi && aiHi.deck ? '<span class="tt-ai-tag">🤖</span>' : '') + '</button>' +
          '<span class="tt-deck-lab">기차 덱</span>' +
        '</div>' +
        '<div class="tt-open' + (locked ? ' locked' : '') + '">' + open + '</div>' +
        '<div class="tt-deck">' +
          '<button type="button" class="tt-deck-card dest' + (aiHi && aiHi.tickets ? ' ai-hi' : '') + '" data-act="tickets" aria-label="목적지 카드 3장 뽑기"' + (ticketsOk ? '' : ' style="opacity:.72"') + '>' + cardBackHTML('ticket') + '<b>' + S.destDeck.length + '</b>' + (aiHi && aiHi.tickets ? '<span class="tt-ai-tag">🤖</span>' : '') + '</button>' +
          '<span class="tt-deck-lab">목적지 덱</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function oppsHTML() {
    var out = '';
    for (var i = 0; i < S.n; i++) {
      if (i === S.turn) continue;
      var p = S.players[i], c = PLAYER_COLORS[p.colorIdx];
      var seat = (S.first === i) ? '<span class="seat">🚩 선</span>' : '';
      out += '<div class="tt-opp">' +
        '<i class="dot" style="background:' + c.c + '"></i>' +
        '<span class="nm">' + esc(p.name) + '</span>' + seat +
        '<span class="st">기차 <b>' + p.trains + '</b> · 역 <b>' + p.stationsLeft + '</b><span class="sc">' + liveScore(i) + '점</span></span>' +
      '</div>';
    }
    return '<div class="tt-opps tt-card">' + out + '</div>';
  }

  function mineHTML() {
    var p = cur(), c = pc(S.turn);
    var tiles = CARD_COLORS.map(function (k) {
      var cc = RC[k], n = p.hand[k] || 0;
      var bg = k === 'loco' ? '' : ('background:' + cc.solid + ';color:' + cc.ink + ';border-color:' + (cc.stroke || cc.dk) + ';');
      return '<div class="tt-htile' + (k === 'loco' ? ' loco' : '') + (cc.inkDark ? ' dark-ink' : '') + (n ? '' : ' zero') + '" data-hand="' + k + '" style="' + bg + '">' +
        '<span class="hico">' + trainGlyph() + '</span>' +
        '<span class="hc">' + n + '</span>' +
        '<span class="hn">' + (k === 'loco' ? '기관차' : cc.ko) + '</span>' +
      '</div>';
    }).join('');
    return '<div class="tt-mine tt-card">' +
      '<div class="tt-mine-hd"><i class="dot" style="background:' + c.c + '"></i><span class="tt-mine-nm">' + esc(p.name) + '</span><span class="tt-turn-pill">현재 차례</span>' +
        '<span class="tt-mine-st">기차 <b>' + p.trains + '</b> · 역 <b>' + p.stationsLeft + '</b></span>' +
        '<span class="tt-score-pill">' + liveScore(S.turn) + '점</span></div>' +
      '<div class="tt-hand-meta"><span>공개 손패 · 기차 카드 <b>' + handTotal(p.hand) + '장</b></span></div>' +
      '<div class="tt-hand">' + tiles + '</div>' +
    '</div>';
  }

  function ticketCardHTML(tid, done, hi) {
    var t = TICKETS[tid];
    return '<button type="button" class="tt-tcard' + (t.long ? ' long' : '') + (done ? ' done' : '') + (hi ? ' hi' : '') + '" data-act="tixHi" data-tid="' + tid + '">' +
      '<span class="tc-top"><span>' + (t.long ? '장거리' : '단거리') + '</span><span class="tc-pts">' + t.pts + '<small>점</small></span></span>' +
      '<span class="tc-route"><span>' + esc(t.a) + '</span><span class="tc-arrow">🚂</span><span>' + esc(t.b) + '</span></span>' +
      '<span class="tc-st">' + (done ? '✅ 완성' : '⬜ 미완성') + '</span>' +
    '</button>';
  }

  function ticketsHTML() {
    var p = cur();
    var st = bestStationHelp(S.turn).stats;
    var doneCnt = 0;
    var hiId = (S.ui && S.ui.tixHi !== undefined && S.ui.tixHi !== null) ? S.ui.tixHi : null;
    var cards = p.tickets.map(function (tid) { var d = !!st.status[tid]; if (d) doneCnt++; return ticketCardHTML(tid, d, hiId === tid); }).join('');
    return '<div class="tt-tix tt-card">' +
      '<div class="tt-tix-hd"><span>🎫 내 목적지 카드 <b>' + p.tickets.length + '장</b></span><span class="cnt">✅ 완성 ' + doneCnt + ' / ' + p.tickets.length + '</span></div>' +
      '<div class="tt-tix-scroll">' + cards + '</div>' +
      '<div class="tt-tix-note">카드를 누르면 지도에 두 도시를 표시해요 · 6장을 넘으면 스크롤</div>' +
    '</div>';
  }

  function legendHTML() {
    var out = '';
    S.players.forEach(function (p) {
      var c = PLAYER_COLORS[p.colorIdx];
      out += '<span><i class="tt-lg-train" style="background:' + c.c + '"></i>' + esc(p.name) + '</span>';
    });
    out += '<span class="sep"></span>';
    out += '<span>터널 점선</span><span>페리 기관차</span><span>기차역 🏛️</span>';
    out += '<span class="sp">47개 도시 · 101개 노선 · 기차 45개씩</span>';
    return out;
  }

  function hintText() {
    if (S.ui.endPopup) return '종료 조건 달성 — 확인을 눌러 주세요';
    if (S.play.pendingEnd) {
      if (S.play.lastAi && S.play.pendingEnd.by === aiSeat()) {
        var aiTxt = S.play.lastAi.text || '행동을 마쳤어요';
        if (S.play.endRound) return '🤖 ' + aiTxt + ' — 마지막 라운드! 차례 넘기기 ➜ (남은 차례 ' + S.play.endRound.left + '번)';
        return '🤖 ' + aiTxt + ' — 차례 넘기기 ➜ 를 누르면 내 차례';
      }
      if (S.play.endRound) return '마지막 라운드 — 차례 넘기기 ➜ (남은 차례 ' + S.play.endRound.left + '번)';
      return '행동을 마쳤어요 — 차례 넘기기 ➜ 를 눌러 주세요';
    }
    if (S.ui.stationMode) return '기차역을 지을 도시를 지도에서 고르세요 (다시 누르면 취소)';
    if (S.play.drawCount === 1) return '기차 카드 1장 더 뽑기 (1/2)';
    if (S.play.endRound) return '마지막 라운드! 남은 차례 ' + S.play.endRound.left + '번';
    if (openReplaceNeeded()) return '기관차 3장↑ — 5장 교체를 먼저 눌러요';
    if (S.phase === 'play' && S.turn === aiSeat()) return 'AI 차례 — 잠시만요';
    return '기차 2장 · 노선 · 목적지 덱 · 기차역 중 하나';
  }

  function barHTML(aiHi) {
    var p = cur(), c = pc(S.turn);
    var pending = !!S.play.pendingEnd;
    var aiTurn = S.phase === 'play' && S.turn === aiSeat() && !pending;
    var canBtn = S.phase === 'play' && !S.ui.tunnel && !S.ui.ticketPick && !S.ui.claim && !pending && !aiTurn;
    var mainCls = aiTurn ? 'bmain tt-ai-bmain' : 'bmain';
    return '<div class="tt-bar' + (aiTurn ? ' tt-ai-turn' : '') + '">' +
      '<i class="bdot" style="background:' + c.c + '"></i>' +
      '<span class="' + mainCls + '">' + (aiTurn ? '🤖 ' : '') + esc(p.name) + ' 차례<span class="bhint">— ' + hintText() + '</span></span>' +
      '<span class="tt-bar-right">' +
        '<button type="button" class="tt-bbtn' + (S.ui.stationMode ? ' on' : '') + (aiHi && aiHi.station >= 0 ? ' ai-hi' : '') + '" data-act="station"' + (canBtn ? '' : ' disabled') + '>🏛️ 기차역 건설</button>' +
        '<button type="button" class="tt-bbtn" data-act="undo"' + (S.history && S.history.length && !S.ui.tunnel && !(pending && S.play.pendingEnd.by === aiSeat()) ? '' : ' disabled') + '>↩ 되돌리기</button>' +
        (pending ? '<button type="button" class="tt-bbtn pri tt-pass" data-act="passTurn">차례 넘기기 ➜</button>' : '') +
      '</span>' +
    '</div>';
  }

  /* ================= 21. 지도 위 팝업 ================= */
  function optChipHTML(o) {
    var h = '';
    if (o.c > 0) {
      var cc = RC[o.card];
      h += '<span class="cc" style="background:' + cc.solid + ';color:' + cc.ink + ';">' + cc.ko + ' ×' + o.c + '</span>';
    }
    if (o.l > 0) h += '<span class="cc" style="background:linear-gradient(120deg,#D2473E,#E7C744 45%,#4E88D2 80%,#8A5DA5);color:#fff;">기관차 ×' + o.l + '</span>';
    return h;
  }

  /* 노선 연결 팝업 — 내 손패 카드 타일(보유·선택 수 표시, 탭 +1 / − 감소) */
  function claimPickTilesHTML(ri) {
    var cl = S.ui.claim; if (!cl) return '';
    var h = cur().hand, picks = cl.picks || {};
    var cols = claimEligibleColors(ri);
    return cols.map(function (c) {
      var isLoco = c === 'loco';
      var cc = RC[c] || RC.loco;
      var nm = isLoco ? '기관차' : cc.ko;
      var have = h[c] || 0, n = picks[c] || 0, on = n > 0;
      var bg = isLoco ? 'linear-gradient(180deg,#D2473E 0%,#E59B36 22%,#E7C744 44%,#5BA866 64%,#4E88D2 82%,#8A5DA5 100%)' : cc.solid;
      return '<div class="tt-cwrap' + (on ? ' on' : '') + '">' +
        '<button type="button" class="tt-ctile' + (on ? ' on' : '') + (isLoco ? ' loco' : '') + (have ? '' : ' none') + '" data-act="claimPick" data-c="' + c + '"' + (have ? '' : ' disabled') + ' aria-label="' + nm + ' 카드 보유 ' + have + '장, 선택 ' + n + '장"' + (on ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' +
          '<i class="tt-ctile-bar" style="background:' + bg + '"></i>' +
          '<span class="tt-ctile-nm">' + nm + '</span>' +
          '<span class="tt-ctile-cnt">보유 <b>' + have + '</b></span>' +
          '<span class="tt-ctile-sel">선택 <b>' + n + '</b></span>' +
          '<span class="tt-ctile-chk" aria-hidden="true">✓</span>' +
        '</button>' +
        (on ? '<button type="button" class="tt-ctile-min" data-act="claimSub" data-c="' + c + '" aria-label="' + nm + ' 한 장 빼기">−</button>' : '') +
      '</div>';
    }).join('');
  }
  function claimStatusText(ri, info) {
    var r = ROUTES[ri];
    if (info.valid) {
      var parts = [];
      if (info.c > 0) parts.push((RC[info.card] || RC.grey).ko + ' ' + info.c + '장');
      if (info.l > 0) parts.push('기관차 ' + info.l + '장');
      return '✓ ' + parts.join(' + ') + ' — ' + r.n + '칸 완성! ' + (r.tunnel ? '터널 확인을 눌러 주세요' : '연결하기를 누르세요');
    }
    var msgs = [];
    if (!info.oneColor) msgs.push('한 가지 색 + 기관차만 낼 수 있어요');
    if (info.total < r.n) msgs.push(r.n + '칸 중 ' + info.total + '칸 선택 — ' + (r.n - info.total) + '장 더 고르세요');
    else if (info.total > r.n) msgs.push('노선 칸 수(' + r.n + '칸)보다 많이 골랐어요');
    if (r.ferry && info.loco < r.ferry) msgs.push('⛴ 페리 — 기관차 ' + r.ferry + '장 이상 필요 (지금 ' + info.loco + '장)');
    return msgs.join(' · ') || ('노선 칸 수(' + r.n + '칸)를 맞춰 주세요');
  }
  function claimPopHTML() {
    var cl = S.ui.claim; if (!cl) return '';
    var r = ROUTES[cl.ri], c = RC[r.color] || RC.grey;
    var badges = '';
    if (r.color === 'grey') badges += '<span class="tt-badge" style="background:#EFE8DA;border-color:#CDBFA4;color:#6B5A3E;">회색 = 아무 한 색</span>';
    else badges += '<span class="tt-badge" style="background:' + c.bg + ';border-color:' + c.ln + ';color:#3B2C1C;">' + c.ko + '</span>';
    if (r.tunnel) badges += '<span class="tt-badge tunnel">🚇 터널</span>';
    if (r.ferry) badges += '<span class="tt-badge ferry">⛴ 페리 · 기관차 ' + r.ferry + '장 필수</span>';
    if (r.pair >= 0) badges += '<span class="tt-badge dbl">이중 노선</span>';
    var info = claimPickInfo(cl.ri, cl.picks);
    var note = r.tunnel ? '터널이에요 — 기본 카드를 내면 덱에서 3장을 뒤집어 확인해요' : (r.ferry ? '기관차 ' + r.ferry + '장을 반드시 넣어요' : '낸 카드는 버림 덱으로 가요');
    return '<div class="tt-pop claim-pop" role="dialog" aria-label="노선 연결">' +
      '<div class="tt-pop-hd"><span>🛤️ 노선 연결</span><button type="button" class="x" data-act="claimCancel" aria-label="닫기">✕</button></div>' +
      '<div class="tt-route-line">' + esc(CITIES[r.ai].ko) + ' <span style="color:#B08A52;">↔</span> ' + esc(CITIES[r.bi].ko) +
        '<span style="font-size:12px;color:#8A7355;">' + r.n + '칸 · +' + ROUTE_PTS[r.n] + '점</span></div>' +
      '<div class="tt-route-line" style="gap:4px;">' + badges + '</div>' +
      '<div class="tt-cpick-lab">낼 기차 카드를 직접 눌러 고르세요 <small>' + esc(cur().name) + ' 손패 · 탭 +1 · 한 가지 색 + 기관차</small></div>' +
      '<div class="tt-cpick">' + claimPickTilesHTML(cl.ri) + '</div>' +
      '<div class="tt-cpick-status' + (info.valid ? ' ok' : '') + '">' + claimStatusText(cl.ri, info) + '</div>' +
      '<div class="tt-pop-foot"><span class="note">' + note + '</span>' +
        '<button type="button" class="tt-pbtn" data-act="claimCancel">취소</button>' +
        '<button type="button" class="tt-pbtn pri" data-act="claimOk"' + (info.valid ? '' : ' disabled') + '>' + (r.tunnel ? '터널 확인 →' : '연결하기') + '</button>' +
      '</div>' +
    '</div>';
  }

  /* 종료 조건(남은 기차 2개 이하) 첫 달성 1회성 알림 팝업 */
  function endPopupHTML() {
    var ep = S.ui && S.ui.endPopup;
    if (!ep || S.screen !== 'play') return '';
    var byP = S.players[ep.by] || cur();
    var remaining = remainingTurnsByPlayer();
    var allOne = true, k, pi;
    for (k = 0; k < S.n; k++) if ((remaining[k] || 0) !== 1) allOne = false;
    var rows = '';
    for (k = 0; k < S.n; k++) {
      pi = (ep.by + k) % S.n;
      var p = S.players[pi], c = PLAYER_COLORS[p.colorIdx] || PLAYER_COLORS[0];
      var cnt = remaining[pi] || 0;
      rows += '<div class="tt-endrow' + (pi === ep.by ? ' by' : '') + '">' +
        '<i style="background:' + c.c + '"></i>' + esc(p.name) +
        (pi === ep.by ? '<span class="tt-endtag">달성자</span>' : '') +
        '<span class="who' + (cnt ? '' : ' zero') + '">' + (cnt ? cnt + '차례 남음' : '남은 차례 없음') + '</span></div>';
    }
    return '<div class="tt-endpop" role="dialog" aria-label="종료 조건 달성">' +
      '<div class="tt-endbox">' +
        '<div class="tt-endhd">🏁 종료 조건 달성!</div>' +
        '<div class="tt-endsub"><b>' + esc(byP.name) + '</b> 님의 남은 기차가 <b>2개 이하</b>가 됐어요. 이제 마지막 라운드 — 지금부터 한 바퀴를 더 돈 뒤 게임이 끝나요.</div>' +
        '<div class="tt-endlist">' + rows + '</div>' +
        '<div class="tt-endnote">' + (allOne ? '달성자 포함 모두 1차례씩 남음' : '남은 차례는 위와 같아요') + '</div>' +
        '<div class="tt-endfoot"><button type="button" class="tt-pbtn pri" data-act="endOk">확인</button></div>' +
      '</div>' +
    '</div>';
  }

  function tunnelPopHTML() {
    var t = S.ui.tunnel; if (!t) return '';
    var r = ROUTES[t.ri];
    var cc = RC[t.o.card];
    var flipped = tunnelAllFlipped(t);
    var extra = flipped ? tunnelMatches(t) : null;
    var cards = t.cards.map(function (c, i) {
      if (!t.flips[i]) {
        return '<button type="button" class="tt-tcard-flip" data-act="flip" data-k="' + i + '" aria-label="' + (i + 1) + '번째 카드 뒤집기">' + cardBackHTML('train') + '</button>';
      }
      var k2 = RC[c];
      var isMatch = t.o.allLoco ? (c === 'loco') : (c === 'loco' || c === t.o.card);
      var bg = c === 'loco' ? 'linear-gradient(120deg,#D2473E 0%,#E59B36 30%,#E7C744 50%,#5BA866 68%,#4E88D2 85%,#8A5DA5 100%)' : ('linear-gradient(180deg,' + k2.bg + ',' + k2.solid + ')');
      var ink = c === 'loco' ? '#fff' : k2.ink;
      return '<div class="tt-tcard-flip revealed' + (isMatch ? ' match' : '') + '" style="background:' + bg + ';color:' + ink + ';">' +
        '<span class="fc"><span class="ic" style="color:' + ink + '">' + trainGlyph() + '</span><span>' + (c === 'loco' ? '기관차' : k2.ko) + '</span>' +
        '<span style="font-size:10px;opacity:.85;">' + (isMatch ? '같은 색!' : '해당 없음') + '</span></span></div>';
    }).join('');
    var tip;
    if (!flipped) tip = '뒤집힌 카드를 하나씩 눌러 공개하세요 (' + t.flips.filter(function (v) { return v; }).length + ' / ' + t.cards.length + ')';
    else tip = '같은 색·기관차 <b>' + extra + '장</b>이 나왔어요';
    var res = '';
    if (flipped) {
      if (t.canPay) {
        var pay = tunnelExtraPay(t);
        res = '<div class="tt-t-res ok">추가 지불: ' + optChipHTML({ card: pay.card, c: pay.c, l: pay.l }) + ' → 건설할 수 있어요!</div>';
      } else {
        res = '<div class="tt-t-res bad">추가로 낼 카드가 부족해요 — 포기하면 낸 카드를 돌려받아요</div>';
      }
    }
    return '<div class="tt-pop tt-tunnel" role="dialog" aria-label="터널 확인">' +
      '<div class="tt-pop-hd"><span>🚇 터널 — 추가 카드 확인</span><button type="button" class="x" data-act="tunnelGive" aria-label="포기">✕</button></div>' +
      '<div class="tt-pop-sub">' + esc(CITIES[r.ai].ko) + ' ↔ ' + esc(CITIES[r.bi].ko) + ' · ' + r.n + '칸 · 기본 카드: ' + optChipHTML(t.o) +
        '<br>' + (t.o.allLoco ? '기관차만 냈으니 <b>공개된 기관차만</b> 추가로 내요.' : '같은 색(' + (t.o.card ? cc.ko : '') + ') 카드·기관차가 나오면 그만큼 <b>추가로</b> 내요.') + '</div>' +
      '<div class="tt-tcards">' + cards + '</div>' +
      '<div class="tt-t-flip-tip">' + tip + '</div>' +
      res +
      '<div class="tt-pop-foot"><span class="note">포기하면 낸 카드는 손패로 돌아오고 공개한 3장은 버림 덱으로 가요</span>' +
        '<button type="button" class="tt-pbtn give" data-act="tunnelGive">포기</button>' +
        '<button type="button" class="tt-pbtn pri" data-act="tunnelOk"' + (flipped && t.canPay ? '' : ' disabled') + '>건설</button>' +
      '</div>' +
    '</div>';
  }

  function ticketPickPopHTML() {
    var tp = S.ui.ticketPick; if (!tp) return '';
    var hiId = (S.ui && S.ui.tixHi !== undefined && S.ui.tixHi !== null) ? S.ui.tixHi : null;
    var cards = tp.cards.map(function (tid, k) { return pkCardHTML(tid, tp.sel[k], 'tpToggle', k, hiId === tid); }).join('');
    var cnt = tp.sel.filter(function (v) { return v; }).length;
    return '<div class="tt-pop tp-pop" role="dialog" aria-label="목적지 카드 고르기">' +
      '<div class="tt-pop-hd"><span>🎫 목적지 카드 ' + tp.cards.length + '장 — 받을 카드를 고르세요</span><button type="button" class="x" data-act="tpCancel" aria-label="닫기">✕</button></div>' +
      '<div class="tt-pick">' + cards + '</div>' +
      '<div class="tt-pop-foot"><span class="note">최소 1장 · 카드를 누르면 지도에 두 도시가 표시돼요 · 안 고른 카드는 덱 맨 아래로</span>' +
        '<button type="button" class="tt-pbtn" data-act="tpCancel">취소</button>' +
        '<button type="button" class="tt-pbtn pri" data-act="tpOk"' + (cnt ? '' : ' disabled') + '>선택한 ' + cnt + '장 받기</button>' +
      '</div>' +
    '</div>';
  }

  function stationPopHTML() {
    if (S.ui.stationCity === undefined || S.ui.stationCity === null) return '';
    var ci = S.ui.stationCity, cost = stationCost();
    var opts = (S.ui.stationOpts || []).map(function (o, k) {
      return '<button type="button" class="tt-opt' + (S.ui.stationSel === k ? ' on' : '') + '" data-act="stSel" data-k="' + k + '">' + optChipHTML(o) + '</button>';
    }).join('');
    return '<div class="tt-pop small" role="dialog" aria-label="기차역 건설">' +
      '<div class="tt-pop-hd"><span>🏛️ 기차역 건설 — ' + esc(CITIES[ci].ko) + '</span><button type="button" class="x" data-act="stCancel" aria-label="취소">✕</button></div>' +
      '<div class="tt-pop-sub">' + (STATIONS_PER_PLAYER - cur().stationsLeft + 1) + '번째 기차역 · ' +
        (cost === 1 ? '아무 색 기차 카드 1장' : '같은 색 기차 카드 ' + cost + '장') + ' (기관차는 어떤 색으로도 가능)' +
        '<br>다른 사람이 놓은 노선에 기차역을 세우면, 게임 끝에 그 도시에 붙은 노선 1개를 내 노선처럼 이어 목적지를 달성할 수 있어요.</div>' +
      '<div class="tt-opts"><div class="tt-optlab">낼 기차 카드 고르기</div><div class="tt-optrow">' + opts + '</div></div>' +
      '<div class="tt-pop-foot"><span class="note">안 쓴 기차역 1개 = 게임 끝에 +4점</span>' +
        '<button type="button" class="tt-pbtn" data-act="stCancel">취소</button>' +
        '<button type="button" class="tt-pbtn pri" data-act="stOk">기차역 건설</button>' +
      '</div>' +
    '</div>';
  }

  function zoomCtlHTML() {
    return '<div class="tt-zoomctl"><button type="button" data-act="zoomOut" aria-label="지도 축소">−</button><button type="button" data-act="zoomIn" aria-label="지도 확대">＋</button><button type="button" data-act="zoomReset" aria-label="지도 맞춤">⟲</button></div>';
  }
  function renderPlay() {
    var pops = '';
    if (S.ui.claim) pops = claimPopHTML();
    else if (S.ui.tunnel) pops = tunnelPopHTML();
    else if (S.ui.stationCity !== undefined && S.ui.stationCity !== null) pops = stationPopHTML();
    var hiId = (S.ui && S.ui.tixHi !== undefined && S.ui.tixHi !== null) ? S.ui.tixHi : null;
    var hl = hiId !== null ? TICKETS[hiId] : null;
    var curCol = pc(S.turn);
    var aiHi = aiHiInfo();   /* v2.8.1 — AI가 건드린 영역 강조 정보 */
    return '<div class="tt-play">' +
      '<div class="tt-main">' +
        '<div class="tt-mapwrap">' +
          '<div class="tt-mapbox">' + buildMapSVG({ interactive: true, stationMode: !!S.ui.stationMode, hl: hl, aiHi: aiHi }) + pops + zoomCtlHTML() + '</div>' +
          '<div class="tt-legend">' + legendHTML() + '</div>' +
        '</div>' +
        '<aside class="tt-side" style="--pcol:' + curCol.c + ';--pcolsoft:' + hexToRgba(curCol.c, .18) + '">' + pubHTML(aiHi) + oppsHTML() + mineHTML() + ticketsHTML() + (S.ui.ticketPick ? ticketPickPopHTML() : '') + '</aside>' +
      '</div>' +
      barHTML(aiHi) + endPopupHTML() +
    '</div>';
  }

  /* ================= 22. 점수보기 · 최종 보드 ================= */
  function ticketListStr(list) {
    if (!list.length) return '없음';
    return list.map(function (t) { return t.a + '→' + t.b + ' ' + t.pts; }).join(' · ');
  }
  /* v2.8.7: 종료 순위 통일 — 🥇 1위 · 🥈 2위 · 🥉 3위 · 4위 (5위 이상은 숫자만) */
  function ttRankLabel(rank) {
    rank = parseInt(rank, 10) || 0;
    if (rank === 1) return '🥇 1위';
    if (rank === 2) return '🥈 2위';
    if (rank === 3) return '🥉 3위';
    return rank + '위';
  }
  function renderScore(preview) {
    var fin = computeFinal();
    var rows = fin.rows;
    var sel = (S.ui && S.ui.scoreSel !== undefined && S.ui.scoreSel !== null && S.ui.scoreSel !== '') ? S.ui.scoreSel : rows[0].pi;
    var winner = rows[0];
    var wp = pc(winner.pi);
    var second = rows[1];
    var cards = rows.map(function (r) {
      var p = S.players[r.pi], c = PLAYER_COLORS[p.colorIdx], s = r.s;
      var isWin = r.rank === 1;
      var tags = '';
      if (isWin && !preview) tags += '<span class="tt-tag win">👑 우승</span>';
      if (isWin && preview) tags += '<span class="tt-tag win">현재 1위</span>';
      if (S.first === r.pi) tags += '<span class="tt-tag seat">🚩 선 플레이어</span>';
      if (r.express) tags += '<span class="tt-tag">🚄 유럽 익스프레스</span>';
      else tags += '<span class="tt-tag">최장 ' + s.longest + '칸</span>';
      var expSub = r.express ? ('가장 긴 노선 ' + s.longest + '칸 · +10') : ('해당 없음 · 최장 ' + s.longest + '칸');
      return '<div class="tt-rk' + (isWin ? ' win' : '') + (sel === r.pi ? ' sel' : '') + '" data-act="rankSel" data-pi="' + r.pi + '">' +
        '<div class="tt-rk-top"><span class="tt-rk-medal">' + ttRankLabel(r.rank) + '</span>' + tags + '</div>' +
        '<div class="tt-rk-name"><i style="background:' + c.c + '"></i>' + esc(p.name) + '</div>' +
        '<div class="tt-rk-total"><b>' + r.total + '</b><span>점</span><small>' + (preview ? '현재 점수' : '최종 점수') + '</small></div>' +
        '<div class="tt-rk-list">' +
          '<div class="tt-rk-item"><span class="k">🛤️ 노선</span><span class="v plus">' + fmtSigned(s.routePts) + '</span></div>' +
          '<div class="tt-rk-sub">기차 ' + s.routeN + '칸 · ' + s.routeCnt + '개 노선</div>' +
          '<div class="tt-rk-item"><span class="k">🎫 목적지 성공</span><span class="v plus">' + fmtSigned(s.ticket.ok) + '</span></div>' +
          '<div class="tt-rk-sub">' + esc(ticketListStr(s.ticket.okList)) + '</div>' +
          '<div class="tt-rk-item"><span class="k">🎫 목적지 실패</span><span class="v minus">' + fmtSigned(-s.ticket.fail) + '</span></div>' +
          '<div class="tt-rk-sub">' + esc(ticketListStr(s.ticket.failList)) + '</div>' +
          '<div class="tt-rk-item"><span class="k">🏛️ 안 쓴 기차역</span><span class="v plus">' + fmtSigned(s.stUnused * 4) + '</span></div>' +
          '<div class="tt-rk-sub">' + s.stUnused + '개 × 4점 · ' + s.stBuilt + '개 건설' + (s.helpExtra.length ? ' · 노선 ' + s.helpExtra.length + '개 도움' : '') + '</div>' +
          '<div class="tt-rk-item"><span class="k">🚄 유럽 익스프레스</span><span class="v ' + (r.express ? 'plus' : 'zero') + '">' + (r.express ? '+10' : '—') + '</span></div>' +
          '<div class="tt-rk-sub">' + expSub + '</div>' +
        '</div>' +
        '<div class="tt-rk-foot"><span>총점</span><b>' + r.total + '</b></div>' +
      '</div>';
    }).join('');

    var selP = S.players[sel] || S.players[winner.pi];
    var selName = selP ? selP.name : '';
    var banner;
    if (preview) {
      banner = '<div class="tt-win" style="background:linear-gradient(90deg,#F4F8FF,#DDEBFA);border-color:#A9C2E4;box-shadow:0 2px 0 #9BB4D4;">' +
        '<span class="medal">📊</span>' +
        '<div><b style="color:#2E5488;">지금까지의 점수 <em>' + winner.total + '점</em> — ' + esc(S.players[winner.pi].name) + '</b>' +
        '<small>게임을 마치면 목적지 실패(−) · 안 쓴 기차역(+4) · 유럽 익스프레스(+10)까지 모두 반영해요</small></div>' +
        '<div class="rp"><span>👥 ' + S.n + '명</span><span>🎫 진행 중</span></div>' +
      '</div>';
    } else {
      banner = '<div class="tt-win">' +
        '<span class="medal">🏆</span>' +
        '<div><b>' + esc(S.players[winner.pi].name) + ' 우승! <em>' + winner.total + '점</em></b>' +
        '<small>' + (winner.express ? ('가장 긴 노선 ' + winner.s.longest + '칸으로 유럽 익스프레스 +10') : ('목적지 ' + winner.doneCnt + '장 성공')) +
        (second ? (' · 2위 ' + esc(S.players[second.pi].name) + ' ' + second.total + '점') : '') + '</small></div>' +
        '<div class="rp"><span>👥 ' + S.n + '명 플레이</span><span>🚂 기차 45개씩</span><span>🏁 마지막 1라운드 종료</span></div>' +
      '</div>';
    }

    var foot = preview
      ? '<div class="tt-score-foot"><span class="tt-sf-hint">👆 플레이어 카드를 누르면 그 사람의 보드를 볼 수 있어요 · 진행 중 미리 보기예요</span>' +
        '<button type="button" class="tt-final-btn" data-act="scoreBack" style="margin-left:auto;">↩ 플레이로 돌아가기</button>' +
        '<button type="button" class="tt-final-btn pri" data-act="finalOpen" data-pi="' + sel + '">🗺️ ' + esc(selName) + '의 최종 보드 보기</button></div>'
      : '<div class="tt-score-foot"><span class="tt-sf-hint">👆 플레이어 카드를 누르면 아래 버튼의 주인이 바뀌어요</span>' +
        '<button type="button" class="tt-final-btn" data-act="finalOpen" data-pi="' + sel + '" style="margin-left:auto;">🗺️ ' + esc(selName) + '의 최종 보드 보기</button>' +
        '<button type="button" class="tt-final-btn pri" data-act="scoreNew">🔄 새 게임</button></div>';

    return '<div class="tt-score">' + banner + '<div class="tt-ranks">' + cards + '</div>' + foot + '</div>';
  }

  function finalBoardHTML(pi) {
    var p = S.players[pi], c = PLAYER_COLORS[p.colorIdx];
    /* v2.8.4 — 점수판(renderScore)과 같은 computeFinal 결과를 그대로 쓴다: 유럽 익스프레스(+10)·총점이 항상 일치 */
    var fin = computeFinal(), row = null;
    for (var k = 0; k < fin.rows.length; k++) if (fin.rows[k].pi === pi) { row = fin.rows[k]; break; }
    var s = row ? row.s : playerSummary(pi);
    var expOn = !!(row && row.express);
    var total = row ? row.total : (s.routePts + s.ticket.ok - s.ticket.fail + s.stUnused * 4);
    /* v2.8.4 — 익스프레스 줄을 누르면(S.ui.finalExpressHi) 이 플레이어의 가장 긴 연속 노선 경로를 지도에 정적 강조 */
    var expCan = s.longest > 0;
    var expHl = !!(S.ui && S.ui.finalExpressHi) && expCan;
    var expPath = expHl ? longestRoutePath(pi) : null;
    if (expPath && !expPath.edges.length) expPath = null;
    var tix = p.tickets.map(function (tid) {
      var t = TICKETS[tid], done = !!s.ticket.status[tid];
      return '<div class="tt-fk' + (done ? ' done' : ' miss') + '"><span>' + (t.long ? '장거리 ' : '') + esc(t.a) + ' → ' + esc(t.b) + '</span><b>' + (done ? '+' : '−') + t.pts + '</b></div>';
    }).join('');
    var helps = s.helpExtra.map(function (ri) { var r = ROUTES[ri]; return '<div class="tt-fk"><span>🏛️ ' + esc(CITIES[r.ai].ko) + ' ↔ ' + esc(CITIES[r.bi].ko) + ' (' + esc(S.players[S.owners[ri]].name) + ' 노선)</span><b>기차역으로 연결</b></div>'; }).join('');
    var expSub = expHl
      ? ('🚄 가장 긴 노선 ' + s.longest + '칸 강조 중 · 다시 누르면 끄기')
      : ((expOn ? ('가장 긴 노선 ' + s.longest + '칸 · +10') : ('해당 없음 · 최장 ' + s.longest + '칸')) + (expCan ? ' · 눌러서 지도에 보기' : ''));
    var expBtn = '<button type="button" class="tt-fk tt-exp-btn' + (expHl ? ' on' : '') + '" data-act="finalExpress" aria-pressed="' + (expHl ? 'true' : 'false') + '" aria-label="유럽 익스프레스 — 가장 긴 연속 노선 지도에 보기"' + (expCan ? '' : ' disabled') + '>' +
        '<span>🚄 유럽 익스프레스</span><b class="' + (expOn ? 'plus' : 'zero') + '">' + (expOn ? '+10' : '—') + '</b>' +
        '<small class="tt-exp-sub">' + expSub + '</small>' +
      '</button>';
    var mapOpt = { scorePi: pi, assist: s.helpExtra };
    if (expPath) mapOpt.expHi = { edges: expPath.edges, start: expPath.start, end: expPath.end };
    return '<div class="tt-final"><div class="tt-final-in">' +
      '<div class="tt-final-hd"><i style="width:14px;height:14px;border-radius:50%;background:' + c.c + ';display:inline-block;"></i>' +
        esc(p.name) + '의 최종 보드 <span style="font-size:12px;color:#8A7355;font-weight:800;">— 내 기차 ' + s.routeN + '칸 · 노선 ' + s.routePts + '점 · 최장 ' + s.longest + '칸' + (expOn ? ' (+10)' : '') + '</span>' +
        (expPath ? '<span class="tt-exp-chip">🚄 가장 긴 노선 ' + s.longest + '칸 강조 중</span>' : '') +
        '<button type="button" class="x" data-act="finalClose">닫기 ✕</button></div>' +
      '<div class="tt-final-body">' +
        '<div class="tt-final-map">' + buildMapSVG(mapOpt) + '</div>' +
        '<div class="tt-final-side">' +
          '<h4>🎫 목적지 카드 (' + p.tickets.length + '장)</h4>' + (tix || '<div class="tt-fk">목적지 카드가 없어요</div>') +
          (helps ? '<h4>🏛️ 기차역으로 이은 노선</h4>' + helps : '') +
          '<h4>📊 합계</h4>' +
          '<div class="tt-fk"><span>🛤️ 노선</span><b>+' + s.routePts + '</b></div>' +
          '<div class="tt-fk done"><span>🎫 목적지 성공</span><b>+' + s.ticket.ok + '</b></div>' +
          '<div class="tt-fk miss"><span>🎫 목적지 실패</span><b>−' + s.ticket.fail + '</b></div>' +
          '<div class="tt-fk"><span>🏛️ 안 쓴 기차역</span><b>+' + (s.stUnused * 4) + '</b></div>' +
          expBtn +
          '<div class="tt-fk tt-final-total"><span>총점</span><b>' + total + '점</b></div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ================= 23. 렌더 · 이벤트 ================= */
  function render() {
    if (!els.root) return;
    finalCache = null;
    /* v2.8.1 — AI 강조색 = AI 기차 색 */
    try {
      if (S && S.ai) {
        var aS = aiSeat(), aP = (S.players && S.players[aS >= 0 ? aS : 1]) || null;
        var aCi = aP ? aP.colorIdx : ((S.seats && S.seats[1]) ? S.seats[1].colorIdx : 1);
        var aCol = PLAYER_COLORS[aCi] || PLAYER_COLORS[1];
        els.root.style.setProperty('--aihi', aCol.c);
        els.root.style.setProperty('--aihi-soft', hexToRgba(aCol.c, .24));
      } else {
        els.root.style.removeProperty('--aihi');
        els.root.style.removeProperty('--aihi-soft');
      }
    } catch (e) { }
    /* 새로고침으로 ui가 비워졌을 때도, 아직 확인하지 않은 종료 조건 팝업은 다시 보여 준다 */
    if (S.screen === 'play' && S.phase === 'play' && S.play && S.play.pendingEnd && S.play.endRound && S.play.endRound.fresh && !S.play.endRound.acked && S.ui && S.ui.endPopup === undefined) {
      S.ui.endPopup = { by: S.play.endRound.by };
    }
    aiAuto();   /* v2.8 — AI 차례면 여기서 한 번 행동한다 */
    var html;
    if (S.screen === 'setup') html = renderSetup();
    else if (S.ui && S.ui.scorePreview) html = renderScore(true);
    else if (S.screen === 'score') html = renderScore(false);
    else if (S.phase === 'init') html = renderInit();
    else html = renderPlay();
    var overlay = '';
    if (S.ui && S.ui.finalFor !== undefined && S.ui.finalFor !== null) overlay = finalBoardHTML(S.ui.finalFor);
    els.root.innerHTML = headerHTML() + html + overlay + ((S.ui && S.ui.scoreTable) ? scoreTableHTML() : '') + revealHTML() +
      '<div id="ttToast" class="tt-toast"' + (toastText ? '' : ' hidden') + '>' + esc(toastText || '') + '</div>';
    rerenderToast();
    applyMapZoom();
  }

  function act(name, el, e) {
    var k = el ? +(el.getAttribute('data-k') || 0) : 0;
    switch (name) {
      /* ---- 설정 ---- */
      case 'count':
        S.n = +(el.getAttribute('data-n') || 4);
        S.aiLevel = S.aiLevel || 'normal';
        if (S.first >= (S.n === 1 ? 2 : S.n)) S.first = 0;
        fixSeatColors(S.n === 1 ? 2 : S.n);
        save(); render(); break;
      case 'aiLevel':
        S.aiLevel = el.getAttribute('data-lv') || 'normal';
        save(); render(); break;
      case 'swatch': {
        var pi = +(el.getAttribute('data-p') || 0), ci = +(el.getAttribute('data-c') || 0);
        var lim = S.n === 1 ? 2 : S.n;
        if (pi >= lim) break;
        if (ci < 0 || ci >= PLAYER_COLORS.length) break;
        var old = S.seats[pi].colorIdx, other = -1;
        /* v2.8.1 — 5좌석 전체에서 같은 색 주인과 서로 교체(쉼·비활성 좌석과도 맞바꿔 색이 절대 겹치지 않는다) */
        for (var j = 0; j < S.seats.length; j++) if (j !== pi && S.seats[j].colorIdx === ci) { other = j; break; }
        S.seats[pi].colorIdx = ci;
        if (other >= 0) S.seats[other].colorIdx = old;
        /* 1인 vs AI — 사람이 AI와 같은 색을 고르면 AI가 자동으로 남는 다른 색(사람이 쓰던 색)으로 교체 */
        if (S.n === 1 && pi === 0 && other === 1 && old !== ci) {
          toast('🤖 AI 기차 색을 ' + PLAYER_COLORS[old].ko + '로 바꿨어요');
        }
        save(); render(); break;
      }
      case 'first': {
        var fp = +(el.getAttribute('data-p') || 0);
        if (fp < (S.n === 1 ? 2 : S.n)) S.first = fp;
        save(); render(); break;
      }
      case 'start': startGame(); break;
      /* ---- 초기 목적지 ---- */
      case 'initToggle': initToggle(k); break;
      case 'initOk': initConfirm(); break;
      /* ---- 플레이 ---- */
      case 'open': takeOpen(+(el.getAttribute('data-i') || 0)); break;
      case 'deck': takeDeck(); break;
      case 'replaceOpen': replaceOpen(); break;
      case 'tickets': startDrawTickets(); break;
      case 'station': toggleStationMode(); break;
      case 'tixHi': {
        var htid = +(el.getAttribute('data-tid') || 0);
        S.ui = S.ui || {};
        if (S.ui.tixHi === htid) S.ui.tixHi = null;
        else { S.ui.tixHi = htid; resetMapZoom(); }
        render(); break;
      }
      case 'zoomIn': zoomMapBy(1.35); break;
      case 'zoomOut': zoomMapBy(1 / 1.35); break;
      case 'zoomReset': resetMapZoom(); applyMapZoom(); break;
      case 'scoreTable':
        S.ui = S.ui || {};
        S.ui.scoreTable = true;
        render(); break;
      case 'scoreTableClose':
        if (S.ui) S.ui.scoreTable = false;
        render(); break;
      case 'score':
        S.ui.scorePreview = true;
        S.ui.scoreSel = null;
        render(); break;
      case 'scoreBack':
        S.ui.scorePreview = false; render(); break;
      case 'scoreNew': newGame(); break;
      case 'undo': undo(); break;
      case 'passTurn': passTurn(); break;
      case 'endOk': if (S.ui.endPopup) { if (S.play && S.play.endRound) S.play.endRound.acked = true; S.ui.endPopup = null; save(); render(); } break;
      /* ---- 노선 연결 / 터널 ---- */
      case 'claimPick': if (S.ui.claim) claimPick(S.ui.claim.ri, el.getAttribute('data-c')); break;
      case 'claimSub': if (S.ui.claim) claimSub(S.ui.claim.ri, el.getAttribute('data-c')); break;
      case 'claimCancel': S.ui.claim = null; render(); break;
      case 'claimOk': doClaim(); break;
      case 'flip': flipTunnel(k); break;
      case 'tunnelOk': tunnelBuild(); break;
      case 'tunnelGive': tunnelGiveUp(); break;
      /* ---- 목적지 뽑기 ---- */
      case 'tpToggle': toggleTicketPick(k); break;
      case 'tpOk': confirmTicketPick(); break;
      case 'tpCancel': cancelTicketPick(); break;
      /* ---- 기차역 ---- */
      case 'stSel': S.ui.stationSel = k; render(); break;
      case 'stOk': confirmStation(); break;
      case 'stCancel': cancelStation(); break;
      /* ---- 점수보기 ---- */
      case 'rankSel': S.ui.scoreSel = +(el.getAttribute('data-pi') || 0); render(); break;
      case 'finalOpen': S.ui.finalFor = +(el.getAttribute('data-pi') || 0); S.ui.finalExpressHi = false; render(); break;
      case 'finalClose': S.ui.finalFor = null; S.ui.finalExpressHi = false; render(); break;
      case 'finalExpress':
        if (S.ui.finalFor === undefined || S.ui.finalFor === null) break;
        S.ui.finalExpressHi = !S.ui.finalExpressHi; render(); break;
    }
  }

  function onRootClick(e) {
    var tgt = e.target;
    if (!tgt || !tgt.closest) return;
    if (tgt.closest('.tt-reveal')) { hideReveal(); return; }
    if (mapSuppressClick) {
      mapSuppressClick = false;
      if (tgt.closest('svg.map-svg')) return;
    }
    var hdr = tgt.closest('[data-bg-hdr]');
    if (hdr) {
      if (!window.BG_APP) {
        var h = hdr.getAttribute('data-bg-hdr');
        if (h === 'new') newGame();
        else if (h === 'manual') { /* 텍스트 설명서는 app.js 없이 생략 */ }
      }
      return;
    }
    var el = tgt.closest('[data-act]');
    if (el) {
      if (el.classList && el.classList.contains('tt-modal') && tgt !== el) return;  /* 모달 안쪽 클릭은 유지, 바깥 덮개만 닫기 */
      if (el.disabled) return;
      act(el.getAttribute('data-act'), el, e);
      return;
    }
    var mb = tgt.closest('.tt-mapbox');
    var svg = mb ? mb.querySelector('svg.map-svg') : null;
    if (svg && svg.contains(tgt)) {
      if (S.ui && S.ui.stationMode) {
        var ci2 = nearestCityAt(svg, e);
        if (ci2 >= 0) pickStationCity(ci2);
        return;
      }
      if (S.screen === 'play' && !S.ui.scorePreview && !S.ui.claim && !S.ui.tunnel && !S.ui.ticketPick) {
        var ri2 = nearestRouteAt(svg, e);
        if (ri2 >= 0) openClaim(ri2);
      }
      return;
    }
  }

  function onRootInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-act') === 'name') {
      var i = +(t.getAttribute('data-p') || 0);
      if (S.seats[i]) { S.seats[i].name = t.value.slice(0, 10); save(); }
    }
  }

  function onKey(e) {
    if (!els.root || !els.root.isConnected) return;
    if (e.key === 'Escape') {
      if (revealCard) { hideReveal(); return; }
      if (S.ui && S.ui.scoreTable) { S.ui.scoreTable = false; render(); return; }
      if (S.ui.finalFor !== undefined && S.ui.finalFor !== null) { S.ui.finalFor = null; S.ui.finalExpressHi = false; render(); }
      else if (S.ui.claim) { S.ui.claim = null; render(); }
      else if (S.ui.ticketPick) { cancelTicketPick(); }
      else if (S.ui.stationCity !== undefined && S.ui.stationCity !== null) { S.ui.stationCity = null; render(); }
      else if (S.ui.stationMode) { S.ui.stationMode = false; render(); }
      else if (S.ui.scorePreview) { S.ui.scorePreview = false; render(); }
    }
  }

  /* ================= 23b. 오프라인 AI — 1인 vs AI (순수 JS 휴리스틱, 외부 호출 0) ================= */
  var AI_LEVELS = { easy: '쉬움', normal: '보통', hard: '어려움' };
  function aiSeat() { return (S && S.ai && typeof S.ai.seat === 'number') ? S.ai.seat : -1; }
  function aiLevel() { return (S && S.ai && S.ai.level) || 'normal'; }
  /* v2.8.1 — AI가 행동하며 건드린 영역: 노선 · 뽑은 카드 자리(open/deck) · 기차역 · 목적지 덱 */
  function aiHiInfo() {
    if (!S || !S.ai || S.screen !== 'play' || !S.play || !S.play.lastAi) return null;
    var la = S.play.lastAi, h = la.hi || {};
    var out = {
      route: (typeof h.route === 'number') ? h.route : (la.ri >= 0 ? la.ri : -1),
      open: h.open || [],
      deck: !!h.deck,
      station: (typeof h.station === 'number') ? h.station : -1,
      tickets: !!h.tickets
    };
    if (out.route < 0 && !out.open.length && !out.deck && out.station < 0 && !out.tickets) return null;
    return out;
  }
  function countSel(arr) { var n = 0; for (var i = 0; i < arr.length; i++) if (arr[i]) n++; return n; }

  function aiFreeRoute(ri) {
    if (S.owners[ri] >= 0) return false;
    var r = ROUTES[ri];
    if (S.n <= 3 && r.pair >= 0 && S.owners[r.mate] >= 0) return false;
    return true;
  }
  function aiRouteCost(r) { return r.n + (r.ferry ? 0.5 : 0) + (r.tunnel ? 0.8 : 0); }

  /* 내(또는 상대) 노선으로 이어진 도시 컴포넌트 */
  function aiNetwork(pi) {
    var adj = buildAdj(pi), comp = {}, cid = 0, i, k;
    for (i = 0; i < CITIES.length; i++) {
      if (comp[i] !== undefined) continue;
      var q = [i]; comp[i] = cid;
      while (q.length) {
        var x = q.shift(), es = adj[x] || [];
        for (k = 0; k < es.length; k++) if (comp[es[k].to] === undefined) { comp[es[k].to] = cid; q.push(es[k].to); }
      }
      cid++;
    }
    return comp;
  }

  /* 비어 있는 노선(지을 수 있는 길) 그래프 — 다익스트라 */
  function aiFreeAdj(skipRi) {
    var adj = {}, ri, r;
    for (ri = 0; ri < N_ROUTES; ri++) {
      if (ri === skipRi) continue;
      if (!aiFreeRoute(ri)) continue;
      r = ROUTES[ri];
      (adj[r.ai] = adj[r.ai] || []).push({ to: r.bi, ri: ri, w: aiRouteCost(r) });
      (adj[r.bi] = adj[r.bi] || []).push({ to: r.ai, ri: ri, w: aiRouteCost(r) });
    }
    return adj;
  }
  function aiShortestFree(fromCities, targetSet, skipRi) {
    var adj = aiFreeAdj(skipRi);
    var dist = {}, prev = {}, done = {}, q = [], i;
    fromCities.forEach(function (c) { if (dist[c] === undefined) { dist[c] = 0; q.push(c); } });
    var goal = -1;
    while (q.length) {
      var bi = 0;
      for (i = 1; i < q.length; i++) if (dist[q[i]] < dist[q[bi]]) bi = i;
      var u = q.splice(bi, 1)[0];
      if (done[u]) continue;
      done[u] = 1;
      if (targetSet[u]) { goal = u; break; }
      var es = adj[u] || [];
      for (i = 0; i < es.length; i++) {
        var e = es[i];
        if (done[e.to]) continue;
        var nd = dist[u] + e.w;
        if (dist[e.to] === undefined || nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = { city: u, ri: e.ri }; q.push(e.to); }
      }
    }
    if (goal < 0) return null;
    var edges = [], c = goal;
    while (prev[c]) { edges.push(prev[c].ri); c = prev[c].city; }
    edges.reverse();
    return { edges: edges, cost: dist[goal], end: goal };
  }

  /* 목적지별 최단 경로(아직 내 노선으로 안 이어진 카드만) */
  function aiTicketPlans(me) {
    var comp = aiNetwork(me), adjOwn = buildAdj(me), p = S.players[me];
    var out = [];
    p.tickets.forEach(function (tid) {
      var t = TICKETS[tid];
      if (connected(adjOwn, t.ai, t.bi)) { out.push({ tid: tid, pts: t.pts, done: true, edges: [], cost: 0 }); return; }
      var from = [], target = {}, c;
      for (c = 0; c < CITIES.length; c++) {
        if (comp[c] === comp[t.ai]) from.push(c);
        if (comp[c] === comp[t.bi]) target[c] = 1;
      }
      var sp = aiShortestFree(from, target);
      out.push({ tid: tid, pts: t.pts, done: false, edges: sp ? sp.edges : null, cost: sp ? sp.cost : 999 });
    });
    return out;
  }
  /* 노선 우선순위 — 목적지 최단경로 위 노선에 목적지 점수를 나눠 준다 */
  function aiPriority(me) {
    var plans = aiTicketPlans(me), pri = {};
    plans.forEach(function (pl) {
      if (pl.done || !pl.edges || !pl.edges.length) return;
      var w = pl.pts / pl.edges.length;
      pl.edges.forEach(function (ri, k) { pri[ri] = (pri[ri] || 0) + w * (k === 0 ? 1.12 : 1); });
    });
    return { plans: plans, pri: pri };
  }

  /* 이 노선에 낼 수 있는 지불 조합 (기관차 적게) */
  function aiPayOptions(ri) {
    var r = ROUTES[ri], h = cur().hand, out = [];
    var cols = r.color === 'grey' ? ROUTE_COLORS : [r.color];
    cols.forEach(function (col) {
      var have = h[col] || 0, L = h.loco || 0;
      for (var l = Math.max(r.ferry, r.n - have); l <= Math.min(L, r.n); l++) {
        var c = r.n - l;
        if (c <= have) out.push({ card: col, c: c, l: l });
      }
    });
    out.sort(function (a, b) { return a.l - b.l || (b.c - a.c); });
    return out;
  }
  /* 터널 추가 지불 여유가 있는지 (최대 3장 더) */
  function aiTunnelSafe(ri, opt) {
    var r = ROUTES[ri], h = cur().hand;
    if (!r.tunnel) return true;
    var spare;
    if (opt.c === 0) spare = (h.loco || 0) - opt.l;
    else spare = ((h[opt.card] || 0) - opt.c) + ((h.loco || 0) - opt.l);
    return spare >= (aiLevel() === 'easy' ? 1 : 2);
  }

  /* 노선 연결 실행 (터널은 3장 공개·추가 지불·포기까지 자동 처리) */
  function aiClaimRoute(ri, opt) {
    var r = ROUTES[ri], p = cur();
    pushHist();
    var o = { card: opt.card, c: opt.c, l: opt.l, allLoco: opt.c === 0 };
    payOption(p, o);
    var nm = CITIES[r.ai].ko + ' ↔ ' + CITIES[r.bi].ko;
    if (!r.tunnel) {
      toDiscard(o);
      S.owners[ri] = S.turn; p.trains -= r.n;
      return { ri: ri, hi: { route: ri }, text: nm + ' 노선 연결 (+' + ROUTE_PTS[r.n] + '점)' };
    }
    var cards = [];
    for (var k = 0; k < 3; k++) { var c = drawFromDeck(); if (!c) break; cards.push(c); }
    var t = { ri: ri, o: o, cards: cards, flips: cards.map(function () { return true; }), extra: null, canPay: false };
    t.extra = tunnelMatches(t);
    var pay = tunnelExtraPay(t);
    if (pay) {
      payOption(p, pay); toDiscard(o); toDiscard(pay);
      cards.forEach(function (cc) { S.trainDiscard.push(cc); });
      S.owners[ri] = S.turn; p.trains -= r.n;
      var extraTxt = (pay.c > 0 ? (RC[pay.card] || RC.grey).ko + ' ' + pay.c + '장' : '') + (pay.l > 0 ? (pay.c > 0 ? ' + ' : '') + '기관차 ' + pay.l + '장' : '');
      return { ri: ri, hi: { route: ri }, text: '터널 ' + nm + ' 연결! 3장 중 ' + t.extra + '장 같은 색 → ' + extraTxt + ' 더 내고 (+' + ROUTE_PTS[r.n] + '점)' };
    }
    /* 추가 카드 부족 → 포기: 낸 카드 손패로 복귀, 공개한 3장은 버림 덱으로 */
    if (o.c > 0) addCard(p.hand, o.card, o.c);
    if (o.l > 0) addCard(p.hand, 'loco', o.l);
    cards.forEach(function (cc) { S.trainDiscard.push(cc); });
    return { ri: -1, text: '터널 ' + nm + ' — 추가 카드가 부족해 포기 (낸 카드는 돌려받음)' };
  }

  function aiReplaceOpen() {
    for (var i = 0; i < 5; i++) { if (S.open[i]) S.trainDiscard.push(S.open[i]); S.open[i] = null; }
    for (var k = 0; k < 5; k++) { var c = drawFromDeck(); S.open[k] = c || null; }
  }

  /* 손패·목적지 경로에 맞춰 필요한 색 */
  function aiNeededColors(me, pri) {
    var need = {};
    Object.keys(pri || {}).forEach(function (k) {
      var r = ROUTES[+k];
      if (r.color === 'grey') return;
      need[r.color] = (need[r.color] || 0) + r.n;
    });
    return need;
  }

  function aiDeckDrawable() { return S.trainDeck.length > 0 || S.trainDiscard.length > 0; }
  function aiCanDrawAny() {
    if (aiDeckDrawable()) return true;
    for (var i = 0; i < 5; i++) if (S.open[i] && !(S.open[i] === 'loco' && S.play.drawCount > 0)) return true;
    return false;
  }
  function aiPickCard(need) {
    var h = cur().hand, dc = S.play.drawCount, lv = aiLevel();
    var bestI = -1, bestW = 0, i, c, w;
    for (i = 0; i < 5; i++) {
      c = S.open[i];
      if (!c) continue;
      if (c === 'loco') {
        if (dc === 0 && (lv !== 'easy' || Math.random() < 0.6)) return { open: i };
        continue;
      }
      w = (need[c] || 0) - (h[c] || 0);
      if (w > bestW) { bestW = w; bestI = i; }
    }
    if (bestI >= 0 && (lv !== 'easy' || Math.random() < 0.85)) return { open: bestI };
    /* 덱·버림 덱이 비었으면 공개 카드라도 가져와야 차례가 막히지 않는다 */
    if (!aiDeckDrawable()) {
      for (i = 0; i < 5; i++) {
        c = S.open[i];
        if (!c) continue;
        if (c === 'loco' && dc > 0) continue;
        return { open: i };
      }
      return null;
    }
    return { deck: true };
  }

  /* 기차 카드 2장 뽑기 — drawCount 1일 때 공개 기관차 금지, 기관차 3장↑나오면 5장 교체 */
  function aiDrawCards(need) {
    var drew = [], pickOpen = [], pickDeck = 0, p = cur(), guard = 0;
    pushHist();
    while (S.play.drawCount < 2 && guard++ < 8) {
      if (openReplaceNeeded()) aiReplaceOpen();
      var pk = aiPickCard(need);
      if (!pk) break;
      if (pk.open !== undefined) {
        var c = S.open[pk.open];
        if (!c) break;
        if (c === 'loco' && S.play.drawCount > 0) break;
        pickOpen.push(pk.open);   /* v2.8.1 — AI가 가져간 공개 카드 자리 */
        S.open[pk.open] = null; addCard(p.hand, c); S.play.drawCount++; fixOpen(); drew.push(c);
        if (c === 'loco') break;   /* 공개 기관차는 1장만 뽑고 차례 끝 */
      } else {
        var c2 = drawFromDeck();
        if (!c2) break;
        pickDeck++;
        addCard(p.hand, c2); S.play.drawCount++; drew.push(c2);
      }
      if (openReplaceNeeded() && S.play.drawCount < 2) aiReplaceOpen();
    }
    if (!drew.length) { if (S.history && S.history.length) S.history.pop(); return null; }
    var names = drew.map(function (c) { return c === 'loco' ? '기관차' : (RC[c] || RC.grey).ko; }).join(', ');
    return { ri: -1, hi: { open: pickOpen, deck: pickDeck > 0 }, text: '기차 카드 ' + drew.length + '장 뽑기 (' + names + ')' };
  }

  /* 기차역 건설 — 지금 지으면 목적지 점수가 실제로 오르는 도시만 */
  function aiTryStation() {
    var me = aiSeat(), p = cur(), lv = aiLevel();
    if (lv === 'easy') return null;
    if (p.stationsLeft <= 0) return null;
    var cost = stationCost();
    var opts = stationOptions(cost);
    if (!opts.length) return null;
    var baseOk = bestStationHelp(me).stats.ok;
    var best = null, ci, ri;
    for (ci = 0; ci < CITIES.length; ci++) {
      if (S.stations[ci] !== undefined) continue;
      var hasOpp = false;
      for (ri = 0; ri < N_ROUTES; ri++) {
        var r = ROUTES[ri];
        if ((r.ai === ci || r.bi === ci) && S.owners[ri] >= 0 && S.owners[ri] !== me) { hasOpp = true; break; }
      }
      if (!hasOpp) continue;
      S.stations[ci] = me;
      var ok2 = bestStationHelp(me).stats.ok;
      delete S.stations[ci];
      var gain = ok2 - baseOk;
      if (gain > 0 && (!best || gain > best.gain)) best = { ci: ci, gain: gain };
    }
    if (!best) return null;
    if (lv === 'normal' && best.gain < 5) return null;
    var opt = opts[0];
    pushHist();
    payOption(p, opt); toDiscard(opt);
    p.stationsLeft--; S.stations[best.ci] = me;
    return { ri: -1, hi: { station: best.ci }, text: CITIES[best.ci].ko + '에 기차역 건설 (+' + best.gain + '점 목적지 도움)' };
  }

  /* 목적지 카드 뽑기 — 이미 이었거나 가까운 것만 고른다 */
  function aiDrawTickets() {
    var me = aiSeat(), p = cur(), lv = aiLevel();
    if (!S.destDeck.length) return null;
    var cards = [];
    for (var k = 0; k < 3; k++) { if (!S.destDeck.length) break; cards.push(S.destDeck.pop()); }
    if (!cards.length) return null;
    var comp = aiNetwork(me), adjOwn = buildAdj(me), keep = [];
    cards.forEach(function (tid, k) {
      var t = TICKETS[tid];
      if (connected(adjOwn, t.ai, t.bi)) { keep.push(k); return; }
      var from = [], target = {}, c;
      for (c = 0; c < CITIES.length; c++) { if (comp[c] === comp[t.ai]) from.push(c); if (comp[c] === comp[t.bi]) target[c] = 1; }
      var sp = aiShortestFree(from, target);
      var lim = lv === 'hard' ? 9 : 6;
      if (sp && sp.cost <= lim && p.trains >= 10) keep.push(k);
    });
    if (!keep.length) keep.push(0);
    pushHist();
    cards.forEach(function (tid, k) { if (keep.indexOf(k) >= 0) p.tickets.push(tid); else S.destDeck.unshift(tid); });
    return { ri: -1, hi: { tickets: true }, text: '목적지 카드 ' + cards.length + '장 중 ' + keep.length + '장 받기' };
  }

  /* 어려움: 상대 네트워크에 닿은 노선 견제 + 대체 길이 없는 병목 노선 가점 */
  function aiBlockBonus(ri, ctx) {
    if (!ctx) return 0;
    var r = ROUTES[ri], bonus = 0;
    if (ctx.size[ctx.comp[r.ai]] >= 2) bonus += 0.9;
    if (ctx.size[ctx.comp[r.bi]] >= 2) bonus += 0.9;
    var tgt = {}; tgt[r.bi] = 1;
    var alt = aiShortestFree([r.ai], tgt, ri);
    if (!alt || alt.cost > aiRouteCost(r) * 1.9) bonus += 0.8;
    return bonus;
  }

  function aiBlockCtx(me) {
    var opp = -1, i;
    for (i = 0; i < S.n; i++) if (i !== me) opp = i;
    if (opp < 0) return null;
    var comp = aiNetwork(opp), size = {};
    for (i = 0; i < CITIES.length; i++) size[comp[i]] = (size[comp[i]] || 0) + 1;
    return { opp: opp, comp: comp, size: size };
  }

  /* AI 한 차례 — 기차 카드 뽑기 · 노선 연결 · 목적지 뽑기 · 기차역 중 하나 */
  function aiTakeTurn() {
    var me = aiSeat(), p = cur(), lv = aiLevel();
    if (!p || me < 0) return;
    if (openReplaceNeeded()) aiReplaceOpen();
    var info = aiPriority(me), plans = info.plans, pri = info.pri;
    var lvW = lv === 'easy' ? 0.25 : (lv === 'normal' ? 1 : 1.25);
    var ctx = lv === 'hard' ? aiBlockCtx(me) : null;
    var cands = [], ri, r;
    for (ri = 0; ri < N_ROUTES; ri++) {
      if (!aiFreeRoute(ri)) continue;
      r = ROUTES[ri];
      if (p.trains < r.n) continue;
      var opts = aiPayOptions(ri);
      if (!opts.length) continue;
      var opt = null, q;
      for (q = 0; q < opts.length; q++) { if (aiTunnelSafe(ri, opts[q])) { opt = opts[q]; break; } }
      if (!opt) continue;   /* 터널 추가 지불 여유가 없으면 이번 차례엔 건너뜀 */
      var sc = (pri[ri] || 0) * lvW;
      if (lv !== 'easy') sc += (ROUTE_PTS[r.n] / r.n) * 0.6;
      if (lv === 'hard') sc += aiBlockBonus(ri, ctx);
      if (lv === 'easy') sc += Math.random() * 2.2 + (r.n >= 4 ? 0.8 : 0);
      cands.push({ ri: ri, opt: opt, score: sc });
    }
    cands.sort(function (a, b) { return b.score - a.score; });
    var res = null;
    var doneTickets = plans.length > 0 && plans.every(function (pl) { return pl.done; });
    var hasPrio = false;
    for (var pk0 in pri) { if (pri.hasOwnProperty(pk0)) { hasPrio = true; break; } }
    if (lv === 'easy') {
      if (cands.length) {
        var top = cands.slice(0, Math.min(3, cands.length));
        var pick = top[Math.floor(Math.random() * top.length)];
        res = aiClaimRoute(pick.ri, pick.opt);
      }
    } else {
      /* 목적지 최단경로 위 노선 중 지을 수 있는 것 최우선 */
      var priC = null, anyC = cands.length ? cands[0] : null, ci2;
      for (ci2 = 0; ci2 < cands.length; ci2++) if ((pri[cands[ci2].ri] || 0) > 0) { priC = cands[ci2]; break; }
      var pickC = priC;
      if (!pickC) {
        if (doneTickets || !hasPrio) pickC = anyC;
        else if (anyC) {
          /* 경로 노선이 지금 지을 수 없을 때: 기차가 모자라거나 카드를 더 못 뽑으면 다른 노선이라도 지어 진행 */
          var minPriLen = 99, kk;
          for (kk in pri) if (pri.hasOwnProperty(kk)) minPriLen = Math.min(minPriLen, ROUTES[+kk].n);
          if (p.trains < minPriLen || !aiCanDrawAny()) pickC = anyC;
          else if (lv === 'hard' && anyC.score >= 3) pickC = anyC;   /* 견제·효율 노선 선점 */
        }
      }
      if (pickC) res = aiClaimRoute(pickC.ri, pickC.opt);
    }
    if (!res && (!doneTickets || lv === 'hard')) {
      var stn = aiTryStation();
      if (stn) res = stn;
    }
    if (!res && (doneTickets || lv === 'hard') && p.tickets.length < 4 && S.destDeck.length && p.trains >= 12) {
      var tk = aiDrawTickets();
      if (tk) res = tk;
    }
    if (!res) {
      var need = aiNeededColors(me, pri);
      res = aiDrawCards(need);
    }
    if (!res) res = { ri: -1, text: '할 수 있는 행동이 없어 차례를 넘김' };
    finishAction();
    S.play.lastAi = { ri: res.ri >= 0 ? res.ri : -1, text: res.text || '', hi: res.hi || null };
    toast('🤖 ' + res.text);
    save();
  }

  /* AI 초기 목적지 카드 고르기(최소 2장) */
  function aiInitPick() {
    var pi = initPlayerIdx(), tix = S.init.tickets[pi], lv = aiLevel();
    var sel = [false, false, false, false];
    var scored = tix.map(function (tid, k) {
      var t = TICKETS[tid], tgt = {};
      tgt[t.bi] = 1;
      var sp = aiShortestFree([t.ai], tgt);
      return { k: k, tid: tid, long: !!t.long, cost: sp ? sp.cost : 99 };
    });
    if (lv === 'easy') {
      var idxs = [0, 1, 2, 3];
      shuffle(idxs);
      var keepN = 2 + (Math.random() < 0.5 ? 1 : 0);
      if (Math.random() < 0.75) { var lk = -1; scored.forEach(function (x) { if (x.long) lk = x.k; }); if (lk >= 0) sel[lk] = true; }
      idxs.forEach(function (k) { if (countSel(sel) < keepN) sel[k] = true; });
    } else {
      scored.forEach(function (x) { if (x.long) sel[x.k] = true; });
      var norm = scored.filter(function (x) { return !x.long; }).sort(function (a, b) { return a.cost - b.cost; });
      var lim = lv === 'hard' ? 11 : 9;
      norm.forEach(function (x) { if (countSel(sel) < 3 && (x.cost <= lim || countSel(sel) < 2)) sel[x.k] = true; });
    }
    for (var k = 0; k < 4 && countSel(sel) < 2; k++) if (!sel[k]) sel[k] = true;
    S.init.sel = sel;
    applyInitConfirm();
  }

  /* render() 맨 앞에서 불리는 자동 진행 — AI 차례(또는 AI 초기 선택)면 한 번 움직인다 */
  function aiAuto() {
    if (!S || !S.ai || typeof S.ai.seat !== 'number' || S.screen !== 'play') return;
    for (var guard = 0; guard < 4; guard++) {
      if (S.phase === 'init') {
        if (S.init && initPlayerIdx() === S.ai.seat) { aiInitPick(); continue; }
        return;
      }
      if (S.phase === 'play' && S.turn === S.ai.seat && S.play && !S.play.pendingEnd && !S.ui.tunnel && !S.ui.claim && !S.ui.ticketPick && !S.ui.endPopup
          && (S.ui.stationCity === undefined || S.ui.stationCity === null)) {
        aiTakeTurn();
        return;
      }
      return;
    }
  }

  /* ================= 24. 텍스트 설명서 (PDF 뷰어가 연결되기 전에도 동작) ================= */
  var MANUAL =
    '<h2>티켓 투 라이드: 유럽 — 규칙 요약</h2>' +
    '<p>각자 기차 45개 · 기차역 3개 · 기차 카드 4장으로 시작해요. 유럽 47개 도시 사이 101개 노선을 이어 목적지 카드를 달성하고, 남은 기차가 2개 이하가 되면 마지막 한 바퀴를 돌고 게임이 끝나요.</p>' +
    '<h3>준비</h3>' +
    '<ul>' +
    '<li>기차 카드 110장(8색 × 12장 + 기관차 14장). 각자 4장을 받고, 앞면 5장을 공개해요. <b>앞면에 기관차가 3장 이상이면 5장을 모두 버리고 새로 5장을 깔아요.</b></li>' +
    '<li>목적지 카드는 장거리 6장 + 일반 40장. 각자 <b>장거리 1장 + 일반 3장</b>을 받고 <b>최소 2장</b>(4장 모두 가능)을 골라요. 고르지 않은 카드는 이번 판에서 제외돼요.</li>' +
    '</ul>' +
    '<h3>차례에 하는 일 (네 가지 중 하나)</h3>' +
    '<ul>' +
    '<li><b>기차 카드 뽑기</b> — 공개 5장 또는 덱에서 최대 2장. <b>공개된 기관차를 가져가면 1장만 뽑고 차례가 끝나요.</b> 덱에서 우연히 기관차가 나오면 2장까지 뽑을 수 있어요. 가져간 자리는 즉시 채워요.</li>' +
    '<li><b>노선 연결</b> — 노선과 같은 색(회색은 아무 한 색) 카드를 칸수만큼 내요. 기관차는 어떤 색으로도 낼 수 있어요.</li>' +
    '<li><b>목적지 카드 뽑기</b> — 목적지 덱에서 3장을 뽑아 <b>1~3장</b>을 골라요. 안 고른 카드는 덱 맨 아래로 가요.</li>' +
    '<li><b>기차역 건설</b> — 역이 없는 도시에 세워요. 1번째=아무 색 1장, 2번째=같은 색 2장, 3번째=같은 색 3장. 한 도시에 1개, 한 사람 최대 3개.</li>' +
    '</ul>' +
    '<h3>터널 · 페리 · 이중 노선</h3>' +
    '<ul>' +
    '<li><b>터널</b>: 기본 카드를 낸 뒤 덱에서 3장을 공개해요. 낸 색과 같은 카드(기관차 포함)가 나온 장수만큼 같은 색 카드를 더 내야 해요. 기관차만 냈다면 공개된 기관차만큼만 더 내요. 못 내면 포기하고 낸 카드를 돌려받아요(차례는 끝나요).</li>' +
    '<li><b>페리</b>: 노선에 그려진 기관차 수만큼은 반드시 기관차 카드를 넣어야 해요. 나머지는 같은 색 카드.</li>' +
    '<li><b>이중 노선</b>: <b>2~3인 플레이에서는 한쪽 길이 차면 반대쪽 길은 잠겨요.</b> 4~5인은 둘 다 쓸 수 있어요.</li>' +
    '</ul>' +
    '<h3>점수</h3>' +
    '<ul>' +
    '<li>노선: 1칸 1점 · 2칸 2점 · 3칸 4점 · 4칸 7점 · 6칸 15점 · 8칸 21점</li>' +
    '<li>목적지: 이으면 +점수, 못 이으면 −점수. 건설한 기차역에 붙은 다른 사람 노선 1개를 내 노선처럼 이어 쓸 수 있어요.</li>' +
    '<li>안 쓴 기차역 1개당 +4점 · 가장 긴 연속 노선 +10점(유럽 익스프레스, 동점이면 모두 +10)</li>' +
    '<li>동점이면 목적지 카드를 더 많이 이은 사람, 그래도 같으면 안 쓴 기차역이 많은 사람이 이겨요.</li>' +
    '</ul>' +
    '<div class="note">📖 원본 한국어 규칙서 PDF(8쪽)는 앱의 설명서 뷰어에서 그대로 볼 수 있어요.</div>';

  /* ================= 25. 마운트 / 모듈 등록 ================= */
  function mount(container, cbs) {
    injectCSS();
    els.root = container;
    container.className = 'tt-root has-hdr';
    if (!S) {
      var saved = loadSaved();
      S = saved || blankState();
    }
    if (S.screen === 'setup' && S.seats) fixSeatColors(S.n === 1 ? 2 : S.n);   /* v2.8.1 — 예전 저장에 색이 겹쳐 있어도 정리 */
    S.ui = S.ui || {};
    if (!S.history) S.history = [];
    if (!container.__ttBound) {
      container.addEventListener('click', onRootClick);
      container.addEventListener('input', onRootInput);
      container.addEventListener('pointerdown', onMapPointerDown);
      container.addEventListener('wheel', onMapWheel, { passive: false });
      document.addEventListener('keydown', onKey);
      if (!window.__ttMapHooks) {
        window.addEventListener('pointermove', onMapPointerMove);
        window.addEventListener('pointerup', onMapPointerUp);
        window.addEventListener('pointercancel', onMapPointerUp);
        window.__ttMapHooks = true;
      }
      container.__ttBound = true;
    }
    mapPtrs = {}; mapPinch = null; mapDrag = null; mapSuppressClick = false;
    render();
    return {
      getState: function () { return S; },
      setState: function (st) { S = st; S.ui = S.ui || {}; S.history = S.history || []; render(); },
      controller: { render: render }
    };
  }
  function newGame() {
    clearSaved();
    hideToast(); hideReveal(); resetMapZoom();
    if (els.root) els.root.classList.remove('tt-hasfinal');
    S = blankState();
    if (els.root) render();
  }

  window.BG_GAMES['ttr-europe'] = {
    id: 'ttr-europe',
    title: '티켓 투 라이드: 유럽',
    icon: '🚂',
    manual: MANUAL,
    mount: mount,
    newGame: newGame,
    _debug: {
      CITIES: CITIES, ROUTES: ROUTES, TICKETS: TICKETS, RC: RC, PLAYER_COLORS: PLAYER_COLORS,
      getState: function () { return S; },
      setState: function (st) { S = st; S.ui = S.ui || {}; S.history = S.history || []; finalCache = null; if (els.root) render(); },
      computeFinal: computeFinal,
      startGame: startGame,
      aiTakeTurn: aiTakeTurn, aiAuto: aiAuto, aiInitPick: aiInitPick, aiTicketPlans: aiTicketPlans,
      aiShortestFree: aiShortestFree, aiPayOptions: aiPayOptions, aiLevel: aiLevel,
      aiClaimRoute: aiClaimRoute, aiTryStation: aiTryStation, aiDrawTickets: aiDrawTickets, aiDrawCards: aiDrawCards
    }
  };
})();
