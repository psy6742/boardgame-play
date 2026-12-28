/* 보드게임 플레이 ④ 스플렌더 v2.0 (Splendor) — 독립 게임 모듈
 * window.BG_GAMES.splendor = { title, manual, mount(container,{onHome,openManual}), newGame() }
 * 실물 덱(1단계 40 · 2단계 30 · 3단계 20) · 귀족 10종(르네상스풍 초상/문장 SVG) · 보석 6종 기준.
 * 아이패드 가로 가용 높이 1180×690(자체 1줄 헤더 포함, 스크롤 0).
 * v2.0: 통일 1줄 헤더 · 따뜻한 카드형 설정 화면 · 구매 가능 강조 · 현재 플레이어 상황판 + 상대 요약 칩 ·
 *       보석(원형)/카드(사각) 구분 · 예약 카드 확대 · 보석 10개 초과 시 두 가지 선택 · 귀족 방문 잔류 수정 · 전 상황 되돌리기.
 * v2.8.2: 도우미 표시(구매·황금·귀족)는 헤더 요약과 같은 주인(helperOwnerIdx — AI 차례에는 사람 설정)의 규칙을 따르고,
 *       귀족 OFF면 조건을 채운 귀족 타일이어도 테두리 강조(qualready·호버 금색 링)·방문 가능 배지를 완전히 표시하지 않는다(직접 터치 방문은 유지).
 * v2.8.3: AI 행동 강조(.ai-hl/.ai-took/.ai-new)를 전부 '한 줄 실선 3px #6b4ba8' 테두리 하나로 통일 —
 *       outline·0 0 0 링·겹침 테두리·카드 안쪽 장식 프레임 제거(보라색 두 줄 제거).
 * v2.8.4: 예약 카드 비용을 2×2 배치로 바꿔 비용 3~4종류여도 왼쪽 위 점수와 절대 겹치지 않게 함 ·
 *       상대 요약을 포켓몬 스플렌더와 같은 1명당 1줄 가로 띠로 변경(색별 보석·카드 아이콘+숫자 · 예약 배지 삭제 · 👑 귀족 N 항상 표시) ·
 *       보유 보석 + 고른 보석 합계가 10개에 닿으면 고른 게 1~2개뿐이어도 '여기까지 받기' 즉시 활성화.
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

  /* v2.4: 화면 곳곳의 보석 아이콘도 유화 카드의 다면체 보석 SVG 하나로 통일한다 (구 원형 배지 아이콘 대체). */
  function gemSvg(c, size) { return gemFacetSvg(c, size); }

  /* 다면체 보석 SVG — 유화 카드 상단 띠·비용·귀족 조건·공급처·보석/카드·상대 요약 공용 (5색 즉시 구분 · 흰 다이아몬드는 은회색 테두리 · 황금은 다면체 금화) */
  function gemFacetSvg(c, size) {
    var s = size || 24, g = '';
    if (c === 'white') {
      g = '<polygon points="20,3 31.5,12.5 36.5,17.5 20,37 3.5,17.5 8.5,12.5" fill="#e6eef7"/>' +
        '<polygon points="20,3 8.5,12.5 20,17.5" fill="#ffffff"/>' +
        '<polygon points="20,3 31.5,12.5 20,17.5" fill="#f4f9ff"/>' +
        '<polygon points="3.5,17.5 8.5,12.5 20,17.5" fill="#d6e2ef"/>' +
        '<polygon points="36.5,17.5 31.5,12.5 20,17.5" fill="#bfcede"/>' +
        '<polygon points="3.5,17.5 20,17.5 20,37" fill="#d0dcea"/>' +
        '<polygon points="36.5,17.5 20,17.5 20,37" fill="#aebfd2"/>' +
        '<polygon points="14,17.5 20,17.5 20,28" fill="#ffffff" opacity=".85"/>' +
        '<path d="M20 3V17.5V37M3.5 17.5H36.5M8.5 12.5H31.5" fill="none" stroke="#7c899b" stroke-width="1.1"/>' +
        '<polygon points="20,3 31.5,12.5 36.5,17.5 20,37 3.5,17.5 8.5,12.5" fill="none" stroke="#5c697c" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (c === 'blue') {
      g = '<polygon points="20,3 28.5,6.5 34.5,13 36,20 34.5,27 28.5,33.5 20,37 11.5,33.5 5.5,27 4,20 5.5,13 11.5,6.5" fill="#1f5ed6"/>' +
        '<polygon points="20,3 28.5,6.5 27,13 20,10" fill="#7fb3fc"/>' +
        '<polygon points="20,3 11.5,6.5 13,13 20,10" fill="#5b9bfa"/>' +
        '<polygon points="28.5,6.5 34.5,13 29.5,20 27,13" fill="#3b7cee"/>' +
        '<polygon points="11.5,6.5 5.5,13 10.5,20 13,13" fill="#4f90f7"/>' +
        '<polygon points="34.5,13 36,20 34.5,27 29.5,20" fill="#1543a8"/>' +
        '<polygon points="5.5,13 4,20 5.5,27 10.5,20" fill="#1a4fbd"/>' +
        '<polygon points="29.5,20 34.5,27 28.5,33.5 27,27" fill="#123c9c"/>' +
        '<polygon points="10.5,20 5.5,27 11.5,33.5 13,27" fill="#1646ad"/>' +
        '<polygon points="20,37 28.5,33.5 27,27 20,30" fill="#0f3590"/>' +
        '<polygon points="20,37 11.5,33.5 13,27 20,30" fill="#123c9c"/>' +
        '<polygon points="20,10 27,13 29.5,20 27,27 20,30 13,27 10.5,20 13,13" fill="#4f90f7" stroke="#1a48ac" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<polygon points="20,10 27,13 20,20 13,13" fill="#8fc0ff"/>' +
        '<polygon points="27,13 29.5,20 20,20" fill="#6aa6fb"/>' +
        '<polygon points="20,20 29.5,20 27,27 20,30" fill="#2f6fe0"/>' +
        '<polygon points="20,20 13,27 10.5,20" fill="#3f82ee"/>' +
        '<path d="M20 10L20 30M13 13L27 27M27 13L13 27" fill="none" stroke="#1a48ac" stroke-width="1"/>' +
        '<polygon points="20,3 28.5,6.5 34.5,13 36,20 34.5,27 28.5,33.5 20,37 11.5,33.5 5.5,27 4,20 5.5,13 11.5,6.5" fill="none" stroke="#0e368c" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (c === 'green') {
      g = '<polygon points="11,4 29,4 36,11 36,29 29,36 11,36 4,29 4,11" fill="#17915a"/>' +
        '<polygon points="11,4 29,4 13,9 13,9" fill="#17915a"/>' +
        '<polygon points="11,4 29,4 31,13 13,13" fill="#0f7a4b"/>' +
        '<polygon points="4,11 11,4 13,13 9,13" fill="#2bb673"/>' +
        '<polygon points="36,11 29,4 27,9 31,13" fill="#0c6840"/>' +
        '<polygon points="13,9 27,9 31,13 31,27 27,31 13,31 9,27 9,13" fill="#2bb673" stroke="#0b6b3f" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<polygon points="13,9 27,9 13,13 9,13" fill="#58d695"/>' +
        '<polygon points="15,13 25,13 27,15 27,25 25,27 15,27 13,25 13,15" fill="#58d695" stroke="#0b6b3f" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<polygon points="15,13 25,13 17,15 15,24 13,25 13,15" fill="#9af0c2"/>' +
        '<polygon points="25,13 27,15 27,25 17,15" fill="#3fc886"/>' +
        '<polygon points="15,27 25,27 27,25 17,25" fill="#128451" opacity=".55"/>' +
        '<path d="M4,11L9,13M36,11L31,13M4,29L9,27M36,29L31,27M11,36L13,31M29,36L27,31M11,4L13,9M29,4L27,9" fill="none" stroke="#0b6b3f" stroke-width="1.1"/>' +
        '<polygon points="11,4 29,4 36,11 36,29 29,36 11,36 4,29 4,11" fill="none" stroke="#075030" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (c === 'red') {
      g = '<polygon points="9,3.5 31,3.5 36.5,9 36.5,31 31,36.5 9,36.5 3.5,31 3.5,9" fill="#c92434"/>' +
        '<polygon points="9,3.5 31,3.5 27,11 13,11" fill="#ff7f8a"/>' +
        '<polygon points="36.5,9 31,3.5 27,11 29,13" fill="#f25664"/>' +
        '<polygon points="36.5,9 36.5,31 29,27 29,13" fill="#e64352"/>' +
        '<polygon points="36.5,31 31,36.5 27,29 29,27" fill="#a21725"/>' +
        '<polygon points="31,36.5 9,36.5 13,29 27,29" fill="#8d1220"/>' +
        '<polygon points="3.5,31 9,36.5 13,29 11,27" fill="#cf2c3c"/>' +
        '<polygon points="3.5,9 3.5,31 11,27 11,13" fill="#e03846"/>' +
        '<polygon points="3.5,9 9,3.5 13,11 11,13" fill="#ff9aa2"/>' +
        '<polygon points="13,11 27,11 29,13 29,27 27,29 13,29 11,27 11,13" fill="#e64352" stroke="#8e1522" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<polygon points="13,11 27,11 20,20 11,13" fill="#ffb3ba"/>' +
        '<polygon points="27,11 29,13 29,27 20,20" fill="#d12b3b"/>' +
        '<polygon points="27,29 13,29 20,20" fill="#a21725"/>' +
        '<polygon points="11,27 11,13 20,20" fill="#f06a76"/>' +
        '<path d="M13 11L29 27M27 11L11 27M20 11V29" fill="none" stroke="#8e1522" stroke-width="1"/>' +
        '<polygon points="9,3.5 31,3.5 36.5,9 36.5,31 31,36.5 9,36.5 3.5,31 3.5,9" fill="none" stroke="#6e0c18" stroke-width="2.2" stroke-linejoin="round"/>';
    } else if (c === 'black') {
      /* black — 오닉스 (은테 원형 캐보숑) */
      g = '<circle cx="20" cy="20" r="15.5" fill="#1c212b" stroke="#8e97a8" stroke-width="2.2"/>' +
        '<circle cx="20" cy="20" r="12.6" fill="#262c38" stroke="#0b0e14" stroke-width="1.1"/>' +
        '<polygon points="9.5,13.5 20,6 30.5,10.5 21,16.5" fill="#4d5668"/>' +
        '<polygon points="24.5,17 34,15.5 31,26 24,24" fill="#3a4252"/>' +
        '<polygon points="11,23.5 20,17 24,24 15.5,31.5" fill="#2f3644"/>' +
        '<path d="M12.2 14.2A10.4 10.4 0 0 1 21 8.2" fill="none" stroke="#c8d0dd" stroke-width="2.1" stroke-linecap="round"/>' +
        '<circle cx="26.5" cy="12.5" r="1.4" fill="#e6ecf5"/>';
    } else {
      /* gold — 다면체 골드 코인 (12각 금화 테두리 + 8면 브릴리언트 컷 + 반짝임) */
      g = '<polygon points="20,2 29,4.4 35.6,11 38,20 35.6,29 29,35.6 20,38 11,35.6 4.4,29 2,20 4.4,11 11,4.4" fill="#d18f0d"/>' +
        '<polygon points="20,2 11,4.4 13,7.9 20,6" fill="#fff0a6"/>' +
        '<polygon points="20,2 29,4.4 27,7.9 20,6" fill="#ffdf6b"/>' +
        '<polygon points="11,4.4 4.4,11 7.9,13 13,7.9" fill="#ffd24d"/>' +
        '<polygon points="29,4.4 35.6,11 32.1,13 27,7.9" fill="#f0b21f"/>' +
        '<polygon points="4.4,11 2,20 6,20 7.9,13" fill="#f2b62a"/>' +
        '<polygon points="35.6,11 38,20 34,20 32.1,13" fill="#d99610"/>' +
        '<polygon points="2,20 4.4,29 7.9,27 6,20" fill="#c9860c"/>' +
        '<polygon points="38,20 35.6,29 32.1,27 34,20" fill="#b57608"/>' +
        '<polygon points="4.4,29 11,35.6 13,32.1 7.9,27" fill="#a96c05"/>' +
        '<polygon points="35.6,29 29,35.6 27,32.1 32.1,27" fill="#965c03"/>' +
        '<polygon points="11,35.6 20,38 20,34 13,32.1" fill="#8a5202"/>' +
        '<polygon points="29,35.6 20,38 20,34 27,32.1" fill="#7c4801"/>' +
        '<polygon points="20,7 29.2,10.8 33,20 29.2,29.2 20,33 10.8,29.2 7,20 10.8,10.8" fill="#e0a114" stroke="#7a4a00" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<polygon points="20,7 29.2,10.8 20,20 10.8,10.8" fill="#fff3b8"/>' +
        '<polygon points="29.2,10.8 33,20 20,20" fill="#ffdc66"/>' +
        '<polygon points="33,20 29.2,29.2 20,20" fill="#f6bd2c"/>' +
        '<polygon points="29.2,29.2 20,33 20,20" fill="#d18c0c"/>' +
        '<polygon points="20,33 10.8,29.2 20,20" fill="#c07d08"/>' +
        '<polygon points="10.8,29.2 7,20 20,20" fill="#e3a318"/>' +
        '<polygon points="7,20 10.8,10.8 20,20" fill="#f7c235"/>' +
        '<path d="M20 7L33 20M29.2 10.8L29.2 29.2M29.2 29.2L7 20M10.8 29.2L10.8 10.8" fill="none" stroke="#8a5603" stroke-width="1"/>' +
        '<polygon points="20,14 24.2,15.8 26,20 24.2,24.2 20,26 15.8,24.2 14,20 15.8,15.8" fill="#ffd64f" stroke="#8a5603" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<polygon points="20,14 24.2,15.8 20,20 15.8,15.8" fill="#fff9dc"/>' +
        '<polygon points="24.2,15.8 26,20 20,20" fill="#ffe784"/>' +
        '<polygon points="26,20 24.2,24.2 20,20" fill="#f2b92a"/>' +
        '<polygon points="24.2,24.2 20,26 20,20" fill="#dd9a14"/>' +
        '<polygon points="20,26 15.8,24.2 20,20" fill="#c8870c"/>' +
        '<polygon points="15.8,24.2 14,20 20,20" fill="#eab125"/>' +
        '<polygon points="14,20 15.8,15.8 20,20" fill="#ffd966"/>' +
        '<path d="M28 7.5 L29.3 11 L32.8 12.3 L29.3 13.6 L28 17.1 L26.7 13.6 L23.2 12.3 L26.7 11 Z" fill="#fffbe2" stroke="#b07808" stroke-width=".6"/>' +
        '<path d="M20 2L29 4.4L35.6 11L38 20L35.6 29L29 35.6L20 38L11 35.6L4.4 29L2 20L4.4 11L11 4.4Z" fill="none" stroke="#6e4300" stroke-width="2.2" stroke-linejoin="round"/>';
    }
    return '<svg class="gemf" viewBox="0 0 40 40" width="' + s + '" height="' + s + '" aria-hidden="true">' + g + '</svg>';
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

  /* ================= 귀족 일러스트 (르네상스 유화풍 B안 10종 · 원형 금테 메달리온) =================
     assets/nobles/n{0..9}.webp (256×256) — 왕 n4 · 여왕 n8 · 공작 n0 · 귀부인 n7 · 신사 n5
     갑옷·긴 수염 남성 n1 · 붉은 모자 남성 n2 · 두건·베일 여인 n3 · 붉은 머리 여성 n6 · 흰 높은 모자 노인 n9 */
  var NOBLE_ART_DIR = 'assets/nobles/';
  var nobleArtPreloaded = false;
  function nobleArtUrl(idx) { return NOBLE_ART_DIR + 'n' + idx + '.webp'; }
  function preloadNobleArt() {
    if (nobleArtPreloaded || typeof Image === 'undefined') return;
    nobleArtPreloaded = true;
    for (var i = 0; i < 10; i++) { var im = new Image(); im.src = nobleArtUrl(i); }
  }
  function nobleMedallion(idx, size) {
    var s = size || 46;
    return '<span class="nmedal" style="width:' + s + 'px;height:' + s + 'px;background-image:url(\'' + nobleArtUrl(idx) + '\')" aria-hidden="true"></span>';
  }

  /* ================= 개발 카드 아트 (르네상스 유화풍 15장 · 448×628 WebP q72) =================
     assets/cards/t{1..3}-{white|blue|green|red|black}.webp — 텍스트·숫자·테두리 없는 풀블리드 유화
     assets/backs/deck{1..3}.webp — 실물 스타일 덱 뒷면(보석을 쥔 손 + 금색 Splendor 레터링 + 금색 점) */
  var CARD_ART_DIR = 'assets/cards/';
  var DECK_BACK_DIR = 'assets/backs/';
  var GEM_FILE = { white: 'diamond', blue: 'sapphire', green: 'emerald', red: 'ruby', black: 'onyx' };
  function cardArtUrl(card) { return CARD_ART_DIR + 't' + card.lvl + '-' + GEM_FILE[card.bonus] + '.webp'; }
  function deckBackUrl(lvl) { return DECK_BACK_DIR + 'deck' + lvl + '.webp'; }
  var CARD_ART_URLS = (function () {
    var a = [];
    [1, 2, 3].forEach(function (l) { GEMS.forEach(function (c) { a.push(CARD_ART_DIR + 't' + l + '-' + GEM_FILE[c] + '.webp'); }); });
    a.push(DECK_BACK_DIR + 'deck1.webp', DECK_BACK_DIR + 'deck2.webp', DECK_BACK_DIR + 'deck3.webp');
    return a;
  })();
  var cardArtPreloaded = false;
  var _cardArtCache = [];
  function preloadCardArt() {
    if (cardArtPreloaded || typeof Image === 'undefined') return;
    cardArtPreloaded = true;
    CARD_ART_URLS.forEach(function (u) {
      var im = new Image();
      im.src = u;
      _cardArtCache.push(im);
      if (im.decode) { try { im.decode().catch(function () { }); } catch (e) { } }
    });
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
      if (cost[c] > 0) h += '<span class="sp-cost-chip' + (extra || '') + '"><b>' + cost[c] + '</b>' + gemFacetSvg(c, 15) + '</span>';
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
.bg-sp-nobles{flex:0 0 70px;display:flex;gap:6px;align-items:stretch;}
.sp-noble{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:4px;padding:3px 4px;background:linear-gradient(180deg,#fffdf4,#fff3d0);border:2px solid #e2c266;border-radius:11px;box-shadow:0 2px 0 #d9b855;position:relative;overflow:hidden;}
.sp-noble .nart{flex:0 0 auto;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 1px 1px rgba(90,60,10,.25));}
.sp-noble .ninfo{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}
.sp-noble .npts{font-size:15px;font-weight:900;color:#8a6408;line-height:1;}
.sp-noble .npts small{font-size:9px;font-weight:800;color:#a8873a;margin-left:1px;}
.sp-noble .nreq{display:flex;flex-wrap:wrap;gap:1px 2px;}
.sp-noble .nreq span{display:inline-flex;align-items:center;gap:0;font-size:11px;font-weight:900;color:#4a3d16;background:rgba(255,255,255,.62);border-radius:5px;padding:0 2px;line-height:1.25;}
.sp-noble.qual{border-color:#f0a000;background:linear-gradient(180deg,#fffbe8,#ffe7a0);box-shadow:0 0 0 2px #ffd257,0 0 10px rgba(255,170,0,.55),0 2px 0 #d9b855;}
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
.sp-card.affordable{border:4px solid #0f9d4e;box-shadow:0 0 0 2px #86efac,0 0 10px rgba(24,180,90,.45),0 3px 0 rgba(20,30,60,.2);}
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
.tokc.ret{border-color:#ff7a00;background:#fff1dc;box-shadow:0 0 0 3px #ffb35c;cursor:pointer;}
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
/* v2.6 — 15점 달성 알림 팝업 */
.sp-endn-modal{max-width:560px;}
.sp-endn-list{display:flex;flex-direction:column;gap:5px;margin:8px 0 2px;}
.sp-endn-row{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:10px;border:2px solid #E9DCC4;background:#FBF4E8;font-size:14px;font-weight:800;color:#3B2C1C;min-width:0;}
.sp-endn-row.remain{border-color:#E4BC63;background:#FFF7E0;}
.sp-endn-row .en-dot{flex:0 0 auto;width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px rgba(0,0,0,.14);}
.sp-endn-row .en-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-endn-row .en-badge{flex:0 0 auto;font-size:10.5px;font-weight:900;border-radius:999px;padding:1px 7px;white-space:nowrap;line-height:1.45;}
.sp-endn-row .en-badge.first{background:#FFEA9E;border:1.5px solid #A97610;color:#553400;}
.sp-endn-row .en-badge.hit{background:#B1502A;color:#fff;}
.sp-endn-row .en-st{margin-left:auto;flex:0 0 auto;font-size:12.5px;font-weight:900;border-radius:999px;padding:2px 10px;white-space:nowrap;line-height:1.35;}
.sp-endn-row.remain .en-st{background:#2F8548;color:#fff;}
.sp-endn-row.done .en-st{background:#E9DFCE;color:#8B7555;}
.sp-endn-note{display:flex;flex-direction:column;gap:2px;margin:6px 0 0;font-size:13px;font-weight:900;color:#8A6408;}
.sp-endn-note b{color:#6B4426;}
.sp-endn-note small{font-size:12px;font-weight:800;color:#6B5334;}

/* ── 설정 화면 (v2.2 — 플레이어별 도우미 표시 · 전체 적용 바) ── */
.bg-sp-root .nmedal{display:block;flex:none;border-radius:50%;background-color:#fffdf3;background-position:50% 50%;background-size:cover;background-repeat:no-repeat;border:2.4px solid #d8b24c;box-shadow:inset 0 0 0 1.5px rgba(255,253,243,.92),0 1px 2px rgba(90,60,10,.32);}
.sp-setup{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:7px;padding:2px 2px 0;overflow:hidden;}
.sp-scard{background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.05);padding:8px 11px 9px;}
.sp-scard-h{flex:0 0 24px;display:flex;align-items:center;gap:7px;font-weight:900;font-size:14px;color:#2B3F58;margin-bottom:6px;white-space:nowrap;min-width:0;}
.sp-scard-h small{font-weight:700;color:#7C8674;font-size:11px;overflow:hidden;text-overflow:ellipsis;min-width:0;}
.sp-num{width:20px;height:20px;border-radius:50%;background:#b98a2c;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:900;flex:none;}

/* 1) 히어로 + 인원 선택 (한 줄) */
.sp-topcard{flex:0 0 58px;display:flex;align-items:center;gap:10px;min-width:0;padding:0 12px 0 13px;background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.06);}
.sp-hero{display:flex;align-items:center;gap:9px;min-width:0;}
.sp-hero-tx{display:flex;flex-direction:column;min-width:0;}
.sp-hero-tx b{font-size:22px;font-weight:900;line-height:1.05;color:#2B3F58;letter-spacing:-.5px;white-space:nowrap;}
.sp-hero-tx small{font-size:11.5px;font-weight:800;color:#7C8674;margin-top:2px;white-space:nowrap;}
.sp-cntwrap{margin-left:auto;display:flex;align-items:center;gap:8px;flex:none;}
.sp-cntlab{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:900;color:#8A6A2E;background:#FFF3D6;border:1px solid #E3C98A;border-radius:999px;padding:2px 9px 2px 3px;white-space:nowrap;}
.sp-cntlab i{width:16px;height:16px;border-radius:50%;background:#B98A2C;color:#fff;font-style:normal;font-size:10px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;line-height:1;}
.sp-cntbtns{display:flex;gap:7px;}
.sp-cntbtn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;line-height:1.15;padding:3px 10px;min-width:120px;border-radius:11px;border:1.5px solid #DDD5C1;background:#FFFDF7;}
.sp-cntbtn b{font-size:14px;font-weight:900;color:#33493C;}
.sp-cntbtn small{font-size:9.5px;font-weight:700;color:#7B8B80;white-space:nowrap;}
.sp-cntbtn.on{border-color:#B98A2C;background:#FFF3D6;box-shadow:0 0 0 2px rgba(185,138,44,.2);}
.sp-cntbtn.on b{color:#7A5510;}

/* 본문 2열 */
.sp-mainrow{flex:1 1 auto;min-height:0;display:flex;gap:9px;}
.sp-maincard{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;gap:6px;padding:8px 11px 9px;background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.06);}
.sp-cardhd{flex:0 0 24px;display:flex;align-items:center;gap:7px;min-width:0;font-size:14px;font-weight:900;color:#2B3F58;white-space:nowrap;}
.sp-cardhd .hic{font-size:15px;line-height:1;flex:none;}
.sp-cardhd small{font-size:11px;font-weight:700;color:#7C8674;overflow:hidden;text-overflow:ellipsis;min-width:0;}

/* 2-a) 전체 적용 바 */
.sp-gbar{flex:0 0 58px;display:flex;align-items:stretch;gap:7px;min-width:0;padding:5px 7px;background:#FBF4E4;border:1.5px solid #E8D7B4;border-radius:12px;}
.sp-gbar-lab{flex:0 0 86px;display:flex;flex-direction:column;justify-content:center;gap:1px;padding-left:2px;}
.sp-gbar-lab b{font-size:12.5px;font-weight:900;color:#7A5510;white-space:nowrap;display:flex;align-items:center;gap:3px;}
.sp-gbar-lab span{font-size:9.5px;font-weight:800;color:#9A8466;line-height:1.25;white-space:nowrap;}
.sp-gbtn{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:0 8px;border-radius:10px;border:1.5px solid #E0D2B8;background:#FFFDF7;text-align:left;color:#3B2C1C;box-shadow:0 1.5px 0 rgba(120,90,40,.08);}
.sp-gbtn-l1{display:flex;align-items:center;gap:5px;min-width:0;}
.sp-okey{width:10px;height:10px;border-radius:3px;flex:none;background:var(--oc);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);}
.sp-gbtn-l1 b{font-size:13.5px;font-weight:900;white-space:nowrap;letter-spacing:-.2px;}
.sp-gbtn-l1 .pill{margin-left:auto;flex:none;font-size:10px;font-weight:900;border-radius:999px;padding:1.5px 7px;white-space:nowrap;background:#EFE4D1;color:#8B7555;}
.sp-gbtn-l2{display:flex;align-items:center;gap:5px;padding-left:15px;min-width:0;}
.sp-pips{display:flex;gap:3px;flex:none;}
.sp-pips i{width:13px;height:13px;border-radius:50%;background:#F1E9DA;border:1px solid #DCCFB8;color:#B3A48B;font-style:normal;font-size:8px;font-weight:900;line-height:1;display:inline-flex;align-items:center;justify-content:center;}
.sp-pips i.on{background:var(--c);border-color:rgba(0,0,0,.18);color:#fff;}
.sp-gbtn .hint{font-size:9px;font-weight:800;color:#9A8466;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-gbtn.part{border-color:#E0A21A;background:#FFF8E8;box-shadow:0 0 0 1.5px rgba(224,162,26,.18);}
.sp-gbtn.part .pill{background:#E8963A;color:#fff;}
.sp-gbtn.all{border-color:#4E9E5E;background:#EEF7E8;box-shadow:0 0 0 1.5px rgba(78,158,94,.16);}
.sp-gbtn.all .pill{background:#3F9553;color:#fff;}
.sp-gbtn.off{border-color:#E0D2B8;background:#FFFDF7;}
.sp-gbtn:active{transform:translateY(1px);}

/* 2-b) 플레이어별 행 */
.sp-rows{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:6px;}
.sp-prow{flex:1 1 0;min-height:0;max-height:116px;min-width:0;display:flex;align-items:center;gap:7px;padding:4px 9px;border-radius:12px;border:1.5px solid #E7DAC2;border-left:5px solid var(--pcol);background:linear-gradient(90deg,var(--psoft) 0%,#FFFDF7 48%);box-shadow:0 2px 0 rgba(120,90,40,.07);}
.sp-pname{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;}
.sp-name-line{position:relative;display:flex;align-items:center;gap:6px;height:33px;min-width:0;border:1.5px solid #DDD5C1;border-radius:10px;background:#FFFEFA;padding:0 7px;}
.sp-name-line:focus-within{border-color:#B98A2C;box-shadow:0 0 0 2px rgba(185,138,44,.18);}
.sp-name-line .ndot{width:15px;height:15px;border-radius:50%;flex:none;padding:0;border:0;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px rgba(0,0,0,.18);cursor:pointer;}
.sp-name-line .ndot:focus-visible{outline:2px solid #B98A2C;outline-offset:2px;}
.sp-name-line input{flex:1 1 auto;min-width:0;border:none;outline:none;background:transparent;font-family:inherit;font-size:15px;font-weight:900;color:#2D4236;padding:0;}
.sp-name-line input::placeholder{color:#a9b3a5;font-weight:700;}
.sp-name-line .tag{flex:none;font-size:9.5px;font-weight:900;color:#8A7A62;background:#F4ECDD;border:1px solid #E5D7BD;border-radius:999px;padding:1px 6px;white-space:nowrap;}
.sp-status{font-size:10px;font-weight:800;color:#8E7A5E;padding-left:5px;white-space:nowrap;}
.sp-status.s-on{color:#2F8548;}
.sp-status.s-mid{color:#B7760A;}
.sp-status.s-off{color:#A3937B;}
.sp-chips{flex:0 0 auto;display:flex;gap:5px;margin-left:auto;}
.sp-chip{flex:0 0 auto;width:104px;height:44px;display:flex;align-items:center;gap:4px;padding:0 6px;border-radius:11px;border:2px dashed #D3C5AC;background:#FBF7EF;color:#9A8A72;text-align:left;}
.sp-chip .cico{flex:none;width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;line-height:1;background:#EFE7D8;border:1px dashed #C9BBA1;color:#A3937B;}
.sp-chip .clab{font-size:13px;font-weight:900;white-space:nowrap;letter-spacing:-.25px;}
.sp-chip .cst{margin-left:auto;flex:none;font-size:10px;font-weight:900;border-radius:6px;padding:1px 3px;background:#E9DFCE;color:#8B7555;line-height:1.25;}
.sp-chip.on{border:2px solid var(--oc);background:var(--os);color:#33251A;box-shadow:0 2px 0 rgba(120,90,40,.16);}
.sp-chip.on .cico{background:var(--oc);border:1.5px solid var(--oc);color:#fff;}
.sp-chip.on .clab{color:#33251A;}
.sp-chip.on .cst{background:var(--oc);color:var(--cink,#fff);}
.sp-chip:active{transform:translateY(1px);}
.sp-footnote{flex:0 0 18px;display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;color:#8E7A5E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:auto;}
.sp-footnote b{color:#7A5510;font-weight:900;}

/* 색 팔레트 팝업 */
.sp-palette{position:absolute;top:calc(100% + 5px);left:-3px;z-index:40;display:flex;gap:5px;align-items:center;padding:6px 8px;background:#FFFDF7;border:1.5px solid #DCC9A8;border-radius:12px;box-shadow:0 8px 22px rgba(60,40,10,.28);}
.sp-swatch{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px rgba(0,0,0,.18);color:#fff;font-size:12px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;padding:0;line-height:1;}
.sp-swatch.on{box-shadow:0 0 0 2.5px #3B2C1C;}
.sp-swatch:active{transform:scale(.94);}

/* 오른쪽 설명 패널 */
.sp-side{flex:0 0 346px;min-width:0;min-height:0;display:flex;flex-direction:column;gap:6px;}
.sp-side .sp-scard{display:flex;flex-direction:column;gap:4px;padding:7px 11px 8px;}
.sp-lg{display:flex;flex-direction:column;gap:1px;padding:2px 7px 3px;border-radius:10px;background:var(--os);border:1px solid var(--ob);}
.sp-lg-h{display:flex;align-items:center;gap:5px;min-width:0;}
.sp-lg-h .sp-okey{width:11px;height:11px;}
.sp-lg-h b{font-size:13px;font-weight:900;color:#33251A;white-space:nowrap;}
.sp-lg-demo{margin-left:auto;flex:none;font-size:9.5px;font-weight:900;border-radius:999px;padding:1px 7px;background:var(--oc);color:var(--cink,#fff);white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.15);}
.sp-lg-l{display:flex;gap:4px;align-items:flex-start;font-size:10px;font-weight:700;line-height:1.38;color:#4E4032;}
.sp-lg-l i{flex:none;font-style:normal;font-size:8.5px;font-weight:900;border-radius:4px;padding:0 3px;line-height:14px;margin-top:1px;min-width:22px;text-align:center;background:var(--oc);color:var(--cink,#fff);}
.sp-lg-l .lg-tx{min-width:0;}
.sp-lg-l b{font-weight:900;color:var(--dark,#33251A);}
.sp-lg-l.off{color:#8E7E68;}
.sp-lg-l.off i{background:#E6DACA;color:#8B7555;}
.sp-lg-l.off b{color:#6B5B44;}
.sp-st-row{display:flex;gap:6px;}
.sp-st-col{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:2px 4px;border-radius:10px;border:1.5px solid #E7DAC2;background:#FFFEFA;}
.sp-st-col .pill{font-size:10.5px;font-weight:900;border-radius:999px;padding:2px 9px;white-space:nowrap;}
.sp-st-col .pill.allon{background:#3F9553;color:#fff;}
.sp-st-col .pill.part{background:#E8963A;color:#fff;}
.sp-st-col .pill.alloff{background:#E9DFCE;color:#8B7555;}
.sp-st-col small{font-size:9.5px;font-weight:800;color:#8A7A62;white-space:nowrap;}
.sp-st-note{font-size:10.5px;font-weight:700;color:#6B5B44;line-height:1.45;}
.sp-st-note b{color:#B7641A;font-weight:900;}
.sp-nprev-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;}
.sp-nprev{display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 2px 2px;border-radius:10px;background:#FBF8EE;border:1px solid #EEE7D6;}
.sp-nprev .nreq{display:flex;justify-content:center;gap:2px;font-size:10px;font-weight:900;color:#4A3D16;line-height:1;}
.sp-nprev .nreq span{display:inline-flex;align-items:center;}

/* 하단: 핵심 규칙 요약 + 게임 시작 */
.sp-bottomrow{flex:0 0 52px;display:flex;gap:8px;align-items:stretch;}
.sp-ruleline{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:7px;padding:0 13px;background:#FBF4E4;border:1.5px solid #E8D7B4;border-radius:13px;font-size:12px;font-weight:800;color:#6B4A1E;white-space:nowrap;overflow:hidden;}
.sp-ruleline .gic{font-size:16px;line-height:1;flex:none;}
.sp-ruleline b{color:#B7641A;font-weight:900;}
.sp-ruleline .sep{color:#C9B98F;margin:0 3px;}
.sp-startbtn{flex:0 0 300px;height:52px;border-radius:14px;font-size:19px;font-weight:900;letter-spacing:-.2px;border:2px solid #8A5A0A;background:linear-gradient(180deg,#E0A02A,#C07E10);color:#fff;box-shadow:0 3px 0 #8A5A0A,0 5px 12px rgba(120,80,10,.25);}
.sp-startbtn:active{transform:translateY(1px);box-shadow:0 1px 0 #8A5A0A;}
.sp-resumebtn{flex:0 0 auto;height:52px;padding:0 15px;border-radius:14px;font-size:13px;font-weight:900;border:2px solid #d3c6aa;background:#fffdf7;color:#5a4b30;box-shadow:0 3px 0 #e2d7c2;white-space:nowrap;}

/* ═══════════ v2.1 — 베이지톤 · 플레이어 색 테두리 · 상대 개별 보석 · 개발 카드 5열 띠 쌓기 · 황금 구매 구분 · 귀족 회색 ═══════════ */
.bg-sp-root{color:#3b2c1c;background:radial-gradient(900px 460px at 10% -10%,#FFFAF1 0%,rgba(255,250,241,0) 60%),radial-gradient(800px 480px at 105% 110%,#F3DDBE 0%,rgba(243,221,190,0) 60%),linear-gradient(180deg,#FBF1E0 0%,#F5E5CE 100%);}
.bg-sp-bank{background:#FFFCF6;border:2px solid #E6D8C0;box-shadow:0 2px 0 #DCC9A8;}
.sp-pile{background:#FBF4E8;border:2px solid #E9DCC4;}
.sp-pile .pname{color:#7b6444;}
.sp-pile .pcnt{color:#3b2c1c;}
.sp-pile.on{border-color:#E8963A;background:#FFF4E0;box-shadow:0 0 0 2px #FFD49A inset;}
.sp-pile:disabled{opacity:.5;}
.sp-opps{align-items:stretch;}
.sp-opp{background:#FFFCF6;border:2px solid #E6D8C0;border-radius:11px;padding:3px 6px 4px;display:flex;flex-direction:column;gap:1px;box-shadow:0 1.5px 0 #DCC9A8;min-width:0;}
.sp-opp .oname{color:#3b2c1c;}
.sp-opp .oscore{background:#8a7354;color:#fff;}
.sp-opp .ol1 .onoble{font-size:10px;font-weight:900;color:#8A6408;white-space:nowrap;}
.opp-line{display:flex;align-items:center;gap:2px;height:16px;font-size:10.5px;font-weight:800;color:#7b6444;white-space:nowrap;overflow:hidden;}
.opp-lb{flex:0 0 22px;font-size:9.5px;font-weight:800;color:#9a8466;}
.opp-g{display:inline-flex;align-items:center;gap:0;min-width:0;font-size:10.5px;font-weight:900;color:#4a361e;}
.opp-g.zero{opacity:.32;}
.opp-g .sp-svg{flex:none;}
.sp-opp.clickable{cursor:pointer;}
.sp-opp.clickable:hover{border-color:#C98A2E;background:#FFF6E2;}
.sp-opp.viewing{border-color:var(--pcol,#C98A2E);box-shadow:0 0 0 2px rgba(201,138,46,.28),0 1.5px 0 #DCC9A8;background:#FFF8EA;}
.sp-me{background:#FFFDF8;border:2.5px solid var(--pcol,#2a63e0);border-radius:14px;box-shadow:0 0 0 2px var(--pcolsoft,rgba(42,99,224,.14)),0 2px 0 #DCC9A8;}
.sp-me-hd .mname{color:#3b2c1c;}
.sp-me-hd .mturn{color:#fff;background:var(--pcol,#2a63e0);border-color:transparent;}
.sp-me-hd .mscore{background:linear-gradient(180deg,var(--pcol,#2a63e0),var(--pcold,#1b46b0));}
.sp-me-hd .mscore.win{background:linear-gradient(180deg,#f2a900,#d18100);}
.sp-me-box{flex:0 0 52px;background:#FBF4E8;border:1.5px solid #E9DCC4;}
.sp-me-box.bon{background:#F8EFE0;border-color:#E3D4B8;}
.me-lab.tok{background:#EFE4D1;color:#6B4A33;border:1.5px solid #DCC9A8;}
.me-lab.card{background:#FFEACB;color:#8A5200;border:1.5px solid #E5BF7C;}
.tokc{height:44px;background:#FFFDF8;border-color:#DCC9A8;color:#3b2c1c;}
.bonc{height:44px;background:linear-gradient(180deg,#ffffff,#F6EEDF);border-color:#DCC9A8;color:#3b2c1c;}
.me-tot{color:#7b6444;}
.me-sec{color:#6B5334;}
.me-sec small{color:#9a8466;}
.sp-resc{height:84px;border-color:#DCC9A8;box-shadow:0 2px 0 rgba(120,80,30,.16);}
.sp-resc.empty{border:2px dashed #DCC9A8;background:repeating-linear-gradient(135deg,#F6EEDF 0 6px,#FCF7EC 6px 12px);color:#a8977b;}
.sp-resc .r-lvl{color:#7b6444;background:rgba(255,250,240,.75);}
.bg-sp-bar{background:#FFFCF6;border:2px solid #E6D8C0;box-shadow:0 2px 0 #DCC9A8;}
.bg-sp-bar .who{color:#3b2c1c;}
.bg-sp-bar .msg{color:#6B5334;}
.sp-btn{background:#F7EFE1;color:#4A361E;border:2px solid #DCC9A8;}
.sp-btn.primary{background:linear-gradient(180deg,#CF6C42,#B1502A);color:#fff;border-color:#8E3C1C;}
.sp-btn.gold{background:linear-gradient(180deg,#F2B640,#DD8F00);color:#3d2600;border-color:#b97800;}
.sp-top{flex:0 0 48px;}
.sp-hbtn{height:34px;padding:0 13px;border-radius:11px;font-size:14px;background:#FFFDF8;border:1.5px solid #DECDB1;box-shadow:0 2px 0 #D8C5A5;color:#5A4327;}
.sp-brand{color:#3C2B18;font-size:20px;}
.sp-modal h3{color:#6B4522;}
.sp-modal p{color:#5B472F;}
.sp-rank .rk{background:#FBF4E8;border-color:#E9DCC4;}
.sp-rank .rk{flex-wrap:nowrap;}
.sp-rank .rk b{white-space:nowrap;}
.sp-rank .rk .rs{color:#3b2c1c;}
.sp-rank .rk.first{border-color:#E4BC63;background:#FFF7E0;}

/* 내 개발 카드 — 보석별 5열 나란히, 카드 상단 띠가 보이게 세로로 쌓기 (확대) */
.me-owned{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:3px;}
.own-cols{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;}
.own-col{display:flex;flex-direction:column;min-width:0;min-height:0;border-radius:8px;border:1.5px solid #E9DCC4;background:#FBF4E8;overflow:hidden;}
.own-col-h{flex:0 0 18px;display:flex;align-items:center;justify-content:center;gap:2px;height:18px;font-size:11px;font-weight:900;color:#fff;}
.own-col-h b{font-size:11.5px;line-height:1;}
.own-col.own-white .own-col-h{background:#8e9bb0;}
.own-col.own-blue .own-col-h{background:#2f6fe0;}
.own-col.own-green .own-col-h{background:#1f9d63;}
.own-col.own-red .own-col-h{background:#d8394a;}
.own-col.own-black .own-col-h{background:#2b303c;}
/* (v2.5) 내 개발 카드 겹침 제거 — 카드마다 4px 간격으로 분리해 둥근 테두리와 '1단계/2단계/3단계' 글자가 온전히 보인다.
   카드가 많아져 열이 넘치면 그 열(.own-col-c) 안에서만 세로 스크롤(전체 화면 스크롤 0 유지). */
.own-col-c{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:3px 2px 4px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(120,90,50,.45) transparent;}
.own-col-c::-webkit-scrollbar{width:5px;}
.own-col-c::-webkit-scrollbar-thumb{background:rgba(120,90,50,.45);border-radius:999px;}
.own-col-c::-webkit-scrollbar-track{background:transparent;}
.own-col-empty{font-size:11px;font-weight:800;color:#c4b498;margin:auto;}
.own-card{position:relative;flex:0 0 auto;display:flex;align-items:center;gap:2px;height:28px;padding:0 4px;border-radius:6px;border:1.5px solid rgba(80,54,24,.36);box-shadow:0 1px 2px rgba(40,24,6,.2);background:#fff;overflow:hidden;}
.own-card .oc-pts{flex:0 0 auto;font-size:13px;font-weight:900;line-height:1;min-width:10px;}
.own-card .oc-gem{flex:0 0 auto;display:inline-flex;line-height:0;}
.own-card .oc-lvl{margin-left:auto;font-size:9px;font-weight:900;opacity:.78;}

/* (v2.3) 황금 사용 힌트는 카드 위 강조를 없앴다 — 선택 시 하단 바에서만 표시 */
.sp-card.affordable .canbuy,.sp-resc.aff .canbuy{background:#12903f;}

/* 귀족 — 방문한 귀족 회색 처리 / 수동 모드 터치 가능 */
.sp-noble.visited{background:#F1EADF;border-color:#CFC5B2;box-shadow:none;}
.sp-noble.visited .nart,.sp-noble.visited .ninfo{filter:grayscale(1);opacity:.55;}
.sp-noble.visited .nqual{display:none;}
.sp-noble .nwho{position:absolute;right:3px;top:3px;font-size:8.5px;font-weight:900;border-radius:999px;padding:0 5px;line-height:14px;color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);}
.sp-noble.manual{cursor:pointer;}
/* v2.8.2 — 귀족 OFF: 직접 터치용 버튼이지만 테두리 강조(호버 금색 링·qualready)는 전혀 표시하지 않는다 */
.sp-noble.manual:hover{filter:brightness(1.04);}
.sp-noble-pick{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;}
.sp-visit-card{display:flex;align-items:center;gap:12px;padding:4px 2px 8px;}
.sp-visit-card .vc-art{flex:0 0 auto;filter:drop-shadow(0 2px 3px rgba(90,60,10,.3));}
.sp-visit-card .vc-txt{flex:1 1 auto;min-width:0;}
.sp-visit-card .vc-txt b{display:block;font-size:19px;font-weight:900;color:#6B4522;}
.sp-visit-card .vc-txt span{font-size:13.5px;font-weight:800;color:#8a6408;}

/* ═══════════ v2.3 — 르네상스 유화 개발 카드 15장 · 상단 반투명 크림 띠 · 풀블리드 귀족 C안 · 실물 스타일 덱 뒷면 ═══════════ */
/* 개발 카드 — 유화가 카드 전체를 꽉 채움 (풀블리드) */
.sp-card{display:block;padding:0;border:2px solid #b9a37c;background:#1c140c;box-shadow:0 2px 0 rgba(46,32,14,.34),0 4px 9px rgba(46,32,14,.22);}
.sp-card .card-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;z-index:0;display:block;pointer-events:none;}
.sp-card::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(120% 92% at 50% 48%,rgba(0,0,0,0) 58%,rgba(16,9,3,.30) 100%);}
.sp-card::after{content:"";position:absolute;inset:3px;z-index:5;pointer-events:none;border-radius:8px;border:1px solid rgba(255,247,228,.5);box-shadow:0 0 0 1px rgba(40,24,8,.16);}
.sp-card.empty::before,.sp-card.empty::after{display:none;}
/* 상단 띠: 밝은 반투명 크림(흐림) 유리 — 왼쪽 진한 세리프 점수 · 오른쪽 큼직한 다면체 보석 */
.sp-card .ctop{position:absolute;left:0;right:0;top:0;z-index:3;height:35px;display:flex;align-items:center;justify-content:space-between;padding:1px 5px 2px 7px;background:rgba(255,250,238,.78);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border-bottom:1px solid rgba(255,255,255,.62);box-shadow:0 1px 0 rgba(70,45,12,.16),inset 0 1px 0 rgba(255,255,255,.5);}
.sp-card .cpts{font-family:Georgia,'Noto Serif KR','Noto Serif CJK KR','Liberation Serif',serif;font-size:26px;font-weight:900;line-height:1;color:#2a1f12;min-width:15px;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums;font-feature-settings:"lnum" 1,"tnum" 1;text-shadow:0 1px 0 rgba(255,255,255,.7);}
.sp-card .cpts.d1{font-size:28px;letter-spacing:.01em;-webkit-text-stroke:.5px currentColor;}
.sp-card .cgem-top{display:flex;align-items:center;line-height:0;filter:drop-shadow(0 1px 1.5px rgba(40,26,8,.42));}
.sp-card .cgem-top svg{display:block;width:31px;height:31px;}
.sp-card .cart{display:none;}
/* 좌하단 띠: 같은 반투명 크림 띠 위 비용 숫자 + 보석 점 세로 정렬 */
.sp-card .ccost{position:absolute;left:0;bottom:0;z-index:3;display:flex;flex-direction:column;gap:1px;padding:4px 8px 4px 6px;border-top-right-radius:11px;background:rgba(255,250,238,.80);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:inset 0 1px 0 rgba(255,255,255,.62),0 -1px 0 rgba(70,45,12,.12);}
.sp-cost-chip{display:inline-flex;align-items:center;gap:3px;font-size:14px;font-weight:900;line-height:1;color:#2a1f12;text-shadow:0 1px 0 rgba(255,255,255,.6);}
.sp-cost-chip b{font-weight:900;}
.sp-cost-chip svg{display:block;flex:none;}
.sp-card .clvl{position:absolute;right:5px;bottom:4px;z-index:3;font-size:9px;font-weight:900;color:#3d2f1c;background:rgba(255,250,238,.82);border-radius:6px;padding:1px 5px;box-shadow:0 1px 2px rgba(40,24,8,.2);}
.sp-card .canbuy{top:2px;z-index:6;font-size:9.5px;line-height:16px;height:16px;padding:0 7px;box-shadow:0 1px 3px rgba(0,0,0,.45);}
.sp-card.affordable{border:3px solid #1f9d55;box-shadow:0 0 0 1.5px #86efac,0 0 11px rgba(28,190,100,.5),0 3px 0 rgba(15,80,45,.3);}
.sp-card.affordable::after{inset:2px;}
.sp-card.affordable .canbuy,.sp-resc.aff .canbuy{background:linear-gradient(180deg,#2bbd6c,#128a46);color:#fff;border:1px solid rgba(214,255,228,.85);}
/* 황금 표시 — 카드가 아니라 '선택 시 하단 바'의 알약 + 구매 버튼 금색만 */
.sp-gold-pill{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;background:linear-gradient(180deg,#FFE7A6,#F5C24E);border:1.5px solid #D99A16;color:#4A3200;font-size:11.5px;font-weight:900;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.6);}

/* 예약 카드 — 같은 유화 풀블리드 + 반투명 크림 띠 */
.sp-resc{display:block;padding:0;border:2px solid #b09a74;background:#1c140c;box-shadow:0 2px 0 rgba(46,32,14,.3);}
.sp-resc .card-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;z-index:0;pointer-events:none;}
.sp-resc::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(120% 95% at 50% 50%,rgba(0,0,0,0) 55%,rgba(16,9,3,.3) 100%);}
.sp-resc .r-top{position:absolute;left:0;right:0;top:0;z-index:3;height:26px;display:flex;align-items:center;gap:3px;padding:1px 4px 0 5px;background:rgba(255,250,238,.78);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border-bottom:1px solid rgba(255,255,255,.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.5);}
.sp-resc .r-pts{font-family:Georgia,'Noto Serif KR','Noto Serif CJK KR','Liberation Serif',serif;font-size:19px;font-weight:900;line-height:1;color:#2a1f12;min-width:11px;font-variant-numeric:lining-nums tabular-nums;font-feature-settings:"lnum" 1,"tnum" 1;text-shadow:0 1px 0 rgba(255,255,255,.7);}
.sp-resc .r-pts.d1{font-size:20.5px;-webkit-text-stroke:.4px currentColor;}
.sp-resc .r-pts:empty{min-width:4px;}
.sp-resc .r-top svg{display:block;flex:none;filter:drop-shadow(0 1px 1px rgba(40,26,8,.4));}
.sp-resc .r-lvl{margin-left:auto;font-size:8.5px;font-weight:900;color:#3d2f1c;background:rgba(255,255,255,.55);border-radius:5px;padding:0 4px;line-height:14px;}
.sp-resc .r-cost{position:absolute;left:0;bottom:0;z-index:3;margin:0;display:flex;flex-direction:column;gap:1px;padding:3px 6px 3px 5px;border-top-right-radius:9px;background:rgba(255,250,238,.80);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:inset 0 1px 0 rgba(255,255,255,.6);}
.sp-resc .r-cost .sp-cost-chip{font-size:12.5px;}
.sp-resc .r-cost .sp-cost-chip svg{width:13px;height:13px;}
.sp-resc .canbuy{top:28px;z-index:6;font-size:9px;line-height:15px;height:15px;padding:0 6px;}
.sp-resc.aff{border:3px solid #1f9d55;box-shadow:0 0 0 1.5px #86efac,0 0 10px rgba(28,190,100,.5),0 2px 0 rgba(15,80,45,.28);}

/* 귀족 타일 — C안(풀블리드 초상) + 왼쪽 반투명 크림 띠(점수 좌 · 조건 보석 우) — v2.4 앞 '귀족' 네모 제거로 타일 확대 */
.sp-noble{display:block;padding:0;border:1.5px solid #c9bba4;border-radius:10px;background:#d6cbbb;box-shadow:0 2px 0 rgba(90,66,26,.32),0 1px 3px rgba(70,50,20,.18);overflow:hidden;}
.sp-noble .nart{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:58% 20%;z-index:0;display:block;pointer-events:none;filter:none;}
.sp-noble::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(30,18,6,.05) 0%,rgba(30,18,6,0) 30%,rgba(30,18,6,.22) 100%);}
.sp-noble::after{content:"";position:absolute;inset:3px;z-index:4;pointer-events:none;border-radius:7px;border:1px solid rgba(255,250,239,.55);box-shadow:0 0 0 1px rgba(70,50,25,.10);}
.sp-noble .ninfo{position:absolute;left:0;top:0;bottom:0;z-index:3;width:80px;padding:3px 5px 3px 7px;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:5px;background:linear-gradient(90deg,rgba(255,250,238,.94) 0%,rgba(255,250,238,.88) 80%,rgba(255,250,238,0) 100%);}
.sp-noble .npts{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Georgia,'Noto Serif KR','Noto Serif CJK KR','Liberation Serif',serif;font-size:25px;font-weight:900;line-height:.9;color:#2a1f12;white-space:nowrap;letter-spacing:-.4px;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 1px 0 rgba(255,255,255,.7);}
.sp-noble .npts small{font-family:inherit;font-size:10px;font-weight:800;color:#5f503d;margin:2px 0 0 0;line-height:1;letter-spacing:0;}
.sp-noble .nreq{flex:0 1 auto;display:flex;flex-direction:column;gap:1px;flex-wrap:nowrap;border-left:1px solid rgba(70,45,12,.32);padding-left:4px;}
.sp-noble .nreq span{display:inline-flex;align-items:center;gap:2px;font-size:12.5px;font-weight:900;line-height:15px;color:#2e2418;background:transparent;padding:0;border-radius:0;text-shadow:0 1px 0 rgba(255,255,255,.55);}
.sp-noble .nreq svg{display:block;flex:none;width:15px;height:15px;}
.sp-noble.qual{border-color:#f0a000;background:#2a1d0e;box-shadow:0 0 0 2px #ffd257,0 0 10px rgba(255,170,0,.55),0 2px 0 #d9b855;}
.sp-noble .nqual{bottom:3px;left:auto;right:4px;transform:none;z-index:6;font-size:8.5px;padding:1px 6px;background:#d97400;}
.sp-noble .nwho{z-index:6;right:4px;top:4px;font-size:8.5px;padding:0 6px;line-height:15px;}
.sp-noble.visited{background:#b9ad9a;border-color:#8f8370;box-shadow:none;}
.sp-noble.visited .nart{filter:grayscale(1) brightness(.92);opacity:.55;}
.sp-noble.visited .ninfo{filter:grayscale(1);opacity:.72;}
.sp-noble.manual{padding:0;cursor:pointer;}
.sp-noble.manual:hover{filter:brightness(1.04);}

/* 덱 타일 — 실물 스타일 유화 뒷면 위에 단계·남은 장수·금색 점·예약만 깔끔하게 */
.sp-deck{overflow:hidden;padding:0 2px;gap:0;border:1.5px solid #17305e;isolation:isolate;}
.sp-deck .deck-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;z-index:0;pointer-events:none;}
.sp-deck::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(10,8,4,.62) 0%,rgba(10,8,4,.10) 30%,rgba(10,8,4,.08) 62%,rgba(10,8,4,.68) 100%);}
.sp-deck::after{content:"";position:absolute;inset:2px;z-index:2;pointer-events:none;border-radius:8px;border:1px solid rgba(255,232,170,.35);}
.sp-deck>span{position:relative;z-index:3;text-shadow:0 1px 2px rgba(0,0,0,.85);}
.sp-deck .dl{font-family:Georgia,'Noto Serif KR','Noto Serif CJK KR','Liberation Serif',serif;font-size:14px;font-weight:900;line-height:1;color:#ffe9b0;}
.sp-deck .dc{font-size:13px;font-weight:900;margin-top:2px;}
.sp-deck .dback{display:flex;gap:2px;margin-top:3px;}
.sp-deck .dback i{width:7px;height:7px;border-radius:50%;background:#ffd257;box-shadow:0 0 0 1px rgba(60,36,0,.5);}
.sp-deck .dhint{margin-top:3px;font-size:8.5px;font-weight:900;opacity:.96;background:rgba(0,0,0,.36);border-radius:999px;padding:1px 6px;text-shadow:none;}
.sp-deck.l1{border-color:#0e5a33;box-shadow:0 3px 0 #0a4426;}
.sp-deck.l2{border-color:#8a4e00;box-shadow:0 3px 0 #6b3c00;}
.sp-deck.l3{border-color:#16388f;box-shadow:0 3px 0 #12307e;}

/* 내 개발 카드 — 작은 유화 칩 (상단 띠 느낌의 크림 그라디언트 위 점수·보석·단계) */
.own-card{background:#1c140c;border:1px solid rgba(255,244,220,.5);}
.own-card .oc-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%;z-index:0;pointer-events:none;}
.own-card .oc-shade{position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(255,250,238,.92) 0%,rgba(255,250,238,.76) 52%,rgba(255,250,238,.10) 100%);}
.own-card .oc-pts,.own-card .oc-gem,.own-card .oc-lvl{position:relative;z-index:2;color:#2a1f12;}
.own-card .oc-gem svg{display:block;}
.own-card .oc-lvl{background:rgba(255,250,238,.78);border-radius:5px;padding:0 3px;line-height:14px;}
/* v2.5: v2.4의 겹침 구분선(.own-card + .own-card)은 카드 분리(gap:4px)로 삭제 — 카드마다 자기 둥근 테두리를 그대로 보여 준다. */
/* (v2.4) 내 개발 카드 5열 머리띠 — 다면체 보석이 또렷하게 보이도록 밝은 보석 톤 배경 */
.own-col .own-col-h{color:#3b2c1c;border-bottom:1.5px solid rgba(120,80,30,.28);}
.own-col.own-white .own-col-h{background:linear-gradient(180deg,#f4f7fc,#e2e9f4);}
.own-col.own-blue .own-col-h{background:linear-gradient(180deg,#e9f0ff,#cfe0ff);}
.own-col.own-green .own-col-h{background:linear-gradient(180deg,#e8f8ef,#c8ecd8);}
.own-col.own-red .own-col-h{background:linear-gradient(180deg,#fff0f1,#ffd4d9);}
.own-col.own-black .own-col-h{background:linear-gradient(180deg,#eceef4,#d2d6e0);}
/* (v2.4) 황금 공급처 칸 — 금화 톤 배경 */
.sp-pile.gold{background:linear-gradient(180deg,#FFFBEA,#FFF0BE);border-color:#E6C35A;}
/* (v2.4) 하단 바 황금 버튼 2종 — 진한 채움(구매) vs 흰 바탕 금색 아웃라인(예약+황금) */
.sp-btn.goldsolid{background:linear-gradient(180deg,#E4A51C 0%,#B47406 52%,#8E5702 100%);color:#fff;border:2px solid #3B2600;box-shadow:inset 0 1px 0 rgba(255,240,188,.7),0 2px 0 #2C1C00;text-shadow:0 1px 1px rgba(0,0,0,.5);}
.sp-btn.goldoutline{background:#FFFDF8;color:#8A5D00;border:1.5px solid #C9972B;box-shadow:inset 0 0 0 1px rgba(255,255,255,.85);}
/* (v2.4) 선 플레이어 금색 왕관 ‘선’ 배지 (설정·플레이·최종 결과 공용) */
.sp-firstbadge{display:inline-flex;align-items:center;gap:2px;flex:0 0 auto;height:19px;padding:0 7px 0 4px;border-radius:999px;background:linear-gradient(180deg,#FFEA9E 0%,#F2C14E 100%);border:1.5px solid #A97610;color:#553400;font-size:10.5px;font-weight:900;line-height:1;letter-spacing:-.1px;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 1px 1px rgba(90,60,10,.28);}
.sp-firstbadge .fb-crown{font-size:10.5px;line-height:1;}
.sp-opp .sp-firstbadge{height:16px;font-size:9.5px;padding:0 5px 0 3px;}
.sp-opp .sp-firstbadge .fb-crown{font-size:9.5px;}
.sp-name-line .tag.sp-firsttag{background:linear-gradient(180deg,#FFEA9E 0%,#F2C14E 100%);border-color:#A97610;color:#553400;font-size:10.5px;font-weight:900;padding:1px 8px 1px 5px;box-shadow:inset 0 1px 0 rgba(255,255,255,.8);}
.sp-rank .rk .sp-firstbadge{height:18px;}
.sp-me-hd .sp-firstbadge{margin-left:1px;}
/* (v2.4) 상단 헤더 — 도우미 표시 요약 배지 + 플레이어별 ON/OFF 팝오버 */
.sp-hdr{padding:0 10px 0 8px;}
/* (v2.5) 상단 헤더 '도우미 표시' — 포켓몬 스플렌더(.pk-hsum)와 같은 개별 칩 스타일(구매 · 황금 · 귀족). 아이콘은 🧭 유지 */
.sp-hmid{position:relative;flex:1 1 auto;min-width:0;display:flex;justify-content:center;align-items:center;padding:0 8px;}
.sp-hsum{display:inline-flex;align-items:center;gap:4px;height:30px;padding:0 8px 0 9px;border-radius:999px;border:1.5px solid #E0D2B8;background:#FFFDF7;box-shadow:0 2px 0 #D9C7A8;font-size:11px;font-weight:900;color:#7A5510;white-space:nowrap;}
.sp-hsum:active{transform:translateY(1px);box-shadow:none;}
.sp-hsum .hsum-cap{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;font-weight:900;color:#8A6A2E;}
.sp-hsum .hsum-ic{font-size:13px;line-height:1;}
.sp-hsum .sp-hs{display:inline-flex;align-items:center;gap:2px;height:21px;padding:0 6px;border-radius:999px;font-size:10.5px;font-weight:900;line-height:1;white-space:nowrap;border:1px solid transparent;}
.sp-hsum .sp-hs i{font-style:normal;font-size:10px;line-height:1;}
.sp-hsum .sp-hs.on{background:var(--os);color:var(--dark);border-color:var(--ob);}
.sp-hsum .sp-hs.off{background:#EFE9DF;color:#A3937B;border-color:#E0D5C2;}
.sp-hsum .hcaret{font-size:8.5px;color:#A08A6B;margin-left:1px;}
.sp-hpop{position:absolute;top:calc(100% + 7px);left:50%;transform:translateX(-50%);z-index:70;width:396px;max-width:calc(100vw - 24px);padding:9px 10px 10px;background:#FFFDF8;border:1.5px solid #D9C5A2;border-radius:14px;box-shadow:0 14px 32px rgba(60,40,10,.32),0 3px 0 #E3D3B8;}
.sp-hpop::before{content:"";position:absolute;top:-7px;left:50%;width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);background:#FFFDF8;border-left:1.5px solid #D9C5A2;border-top:1.5px solid #D9C5A2;}
.sp-hpop-h{display:flex;align-items:center;gap:6px;min-width:0;padding:0 2px 6px;border-bottom:1px solid #EDE2CE;margin-bottom:5px;}
.sp-hpop-h b{font-size:13.5px;font-weight:900;color:#3C2B18;white-space:nowrap;}
.sp-hpop-h small{font-size:10px;font-weight:800;color:#9A8466;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}
.sp-hpop-all{margin-left:auto;flex:0 0 auto;display:flex;gap:4px;}
.sp-hallbtn{height:24px;padding:0 8px;border-radius:8px;font-size:11px;font-weight:900;white-space:nowrap;}
.sp-hallbtn.on{background:#3F9553;color:#fff;border:1.5px solid #2E7A40;}
.sp-hallbtn.off{background:#EFE7D8;color:#7A6A54;border:1.5px solid #D3C5AC;}
.sp-hpop-cols{display:flex;align-items:center;gap:5px;padding:0 2px 2px;}
.sp-hpop-cols .hcn{flex:0 0 92px;font-size:9.5px;font-weight:900;color:#9A8466;letter-spacing:.1px;}
.sp-hpop-cols .hcl{flex:1 1 0;text-align:center;font-size:9.5px;font-weight:900;color:#8A7A62;}
.sp-hrow{display:flex;align-items:center;gap:5px;padding:3px 2px;}
.sp-hrow + .sp-hrow{border-top:1px solid #F3EBDB;}
.sp-hrow-n{flex:0 0 92px;min-width:0;display:flex;align-items:center;gap:4px;font-size:12px;font-weight:900;color:#3C2B18;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-hrow-n i{flex:0 0 9px;width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.12);}
.sp-hrow-chips{flex:1 1 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;}
.sp-hchip{height:28px;min-width:0;display:flex;align-items:center;gap:3px;padding:0 4px;border-radius:8px;border:1.5px dashed #D3C5AC;background:#FBF7EF;color:#9A8A72;}
.sp-hchip .hc-ic{flex:0 0 15px;width:15px;height:15px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;background:#EFE7D8;border:1px dashed #C9BBA1;font-size:9.5px;font-weight:900;line-height:1;}
.sp-hchip .hc-lb{font-size:11.5px;font-weight:900;white-space:nowrap;}
.sp-hchip .hc-st{margin-left:auto;flex:0 0 auto;font-size:8.5px;font-weight:900;border-radius:5px;padding:1px 3px;background:#E9DFCE;color:#8B7555;line-height:1.2;}
.sp-hchip.on{border:1.5px solid var(--oc);background:var(--os);color:#33251A;}
.sp-hchip.on .hc-ic{background:var(--oc);border:1px solid var(--oc);color:var(--cink,#fff);}
.sp-hchip.on .hc-st{background:var(--oc);color:var(--cink,#fff);}
.sp-hpop-foot{margin-top:5px;padding-top:5px;border-top:1px solid #EDE2CE;font-size:9.5px;font-weight:800;color:#9A8466;display:flex;align-items:center;gap:4px;white-space:nowrap;}
.sp-hpop-foot b{color:#7A5510;font-weight:900;}
/* (v2.4) 설정 화면 상단 — 중복 제목 제거 후 인원 버튼 왼쪽 · 오른쪽 메타 */
.sp-topcard .sp-cntwrap{margin-left:0;}
.sp-topmeta{margin-left:auto;flex:0 0 auto;font-size:12px;font-weight:800;color:#8A7A62;white-space:nowrap;padding-right:2px;}

/* ═══════════════════════════════════════════════════════════════════
   v2.7 — 상단 버튼 캐스캐디아 통일 · '토큰'→'보석' 용어 통일
   ═══════════════════════════════════════════════════════════════════ */

/* 1) 상단 헤더 버튼 3종 — 캐스캐디아(.cs-homebtn / .cs-btn)와 100% 동일 */
.bg-sp-root .bg-hdr .bg-hbtn{height:34px;padding:0 12px;border-radius:11px;font-size:14px;font-weight:700;letter-spacing:normal;gap:6px;background:#FFFDF7;color:#33493C;border:1px solid #D9D1BD;box-shadow:0 2px 0 #E3DCC9;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;}
.bg-sp-root .bg-hdr .bg-hbtn.bg-hhome{font-weight:800;padding:0 14px;gap:normal;border:1.5px solid #D9D1BD;background:#FFFDF7;color:#33493C;box-shadow:0 2px 0 #E3DCC9;}
.bg-sp-root .bg-hdr .bg-hbtn:hover:not(:disabled):not(.bg-hhome){background:#FFFFFF;}
.bg-sp-root .bg-hdr .bg-hbtn[data-bg-hdr="new"]{background:#F6E3B4;border-color:#D9B25C;color:#6A4B10;}
.bg-sp-root .bg-hdr .bg-hbtn[data-bg-hdr="new"]:hover{background:#F6E3B4;filter:brightness(1.03);}
.bg-sp-root .bg-hdr .bg-hbtn:active{transform:translateY(1px);box-shadow:none;}
.bg-sp-root .bg-hic{width:1em;height:1em;display:inline-block;vertical-align:-0.14em;flex:none;}
/* 껍데기 없이 단독 실행할 때의 폴백 헤더(.sp-top)도 같은 모양 */
.sp-hbtn{height:34px;padding:0 12px;border-radius:11px;font-size:14px;font-weight:700;letter-spacing:normal;gap:6px;background:#FFFDF7;border:1px solid #D9D1BD;box-shadow:0 2px 0 #E3DCC9;color:#33493C;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;}
.sp-hbtn.home{font-weight:800;padding:0 14px;border:1.5px solid #D9D1BD;}
.sp-hbtn.gold{background:#F6E3B4;border-color:#D9B25C;color:#6A4B10;}
.sp-hbtn:active{transform:translateY(1px);box-shadow:none;}

/* ═══════════════════════════════════════════════════════════════════
   v2.8 — 1인 (vs AI) · AI 차례 결과 강조 + 한 줄 요약
   ═══════════════════════════════════════════════════════════════════ */
.sp-cntbtn.sp-aicnt{padding-left:8px;padding-right:8px;}
.sp-cntbtn.sp-aicnt b{font-size:13.5px;}
.sp-airow .ai-ndot{display:inline-flex;align-items:center;justify-content:center;flex:none;width:19px;height:19px;border-radius:50%;background:var(--pcol,#5b4a8a);font-size:11px;line-height:1;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px rgba(91,74,138,.35);}
.sp-airow .sp-ainame{flex:1 1 auto;min-width:0;font-size:15px;font-weight:900;color:#2D2A4A;white-space:nowrap;}
.sp-aidiff .sp-chip{width:96px;}
.sp-aicnt.on b{color:#7A5510;}
/* v2.8.3 — AI 행동 강조는 전부 '한 줄 실선 3px · #6b4ba8' 테두리 하나만.
   outline·0 0 0 링·바깥 장식 프레임을 모두 없애 보라색 두 줄이 보이지 않게 한다. */
.sp-pile.ai-hl{border:3px solid #6b4ba8;background:#F3ECFF;box-shadow:none;outline:none;}
.sp-pile .aipick{position:absolute;top:-5px;left:-2px;background:#5b4a8a;color:#fff;font-size:12px;font-weight:900;border-radius:999px;padding:1px 6px;box-shadow:0 2px 4px rgba(0,0,0,.25);}
.sp-card.ai-took{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.sp-card.ai-took::after{display:none;}
.sp-card .aitake,.sp-deck .aitake{position:absolute;top:3px;left:50%;transform:translateX(-50%);background:#5b4a8a;color:#fff;font-size:10px;font-weight:900;padding:1px 8px;border-radius:999px;box-shadow:0 2px 4px rgba(0,0,0,.28);white-space:nowrap;}
.sp-resc.ai-new{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.own-card.ai-new{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.sp-noble.ai-hl{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.sp-noble.ai-hl::after{display:none;}
/* v2.8.1 — AI 행동 영역 강조 보강: 덱 예약 · AI 상황판 알약(보석/카드/합계/점수) */
.sp-deck.ai-hl{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.sp-deck.ai-hl::after{display:none;}
.tokc.ai-hl,.bonc.ai-hl{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.me-tot.ai-hl{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:0 8px;background:#F3ECFF;color:#4B3A80;border:3px solid #6b4ba8;border-radius:999px;box-shadow:none;outline:none;line-height:1;}
.sp-me-hd .mscore.ai-hl{border:3px solid #6b4ba8;box-shadow:none;outline:none;}
.bg-sp-bar.ai-bar{background:#F3EDFF;border-color:#B7A2E8;box-shadow:0 2px 0 #A48FDD;}
.bg-sp-bar.ai-bar .who{color:#4B3A80;}
.bg-sp-bar.ai-bar .msg{color:#4B3A80;white-space:normal;line-height:1.22;font-size:12.5px;font-weight:900;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.bg-sp-bar.ai-bar .sp-btn.primary{background:linear-gradient(180deg,#7a5fc0,#5b4a8a);border-color:#443570;}

/* ═══════════════════════════════════════════════════════════════════
   v2.8.4 — 예약 카드 비용 2×2(점수 가림 해결) · 상대 1줄 가로 요약 · 여기까지 받기 활성화
   ═══════════════════════════════════════════════════════════════════ */
/* 1) 예약 카드 — 비용을 2열 격자(최대 4종류 = 2×2)로 정렬해 아래쪽에만 머문다.
      하단 비용 띠 높이 ≈ 32px → 카드 84px에서 위쪽 26px 점수 띠와 26px 간격을 남겨 절대 겹치지 않는다. */
.sp-resc .r-cost{display:grid;grid-template-columns:repeat(2,auto);align-items:center;justify-items:start;gap:1px 4px;padding:3px 5px 3px 5px;}
.sp-resc .r-cost .sp-cost-chip{font-size:12px;gap:2px;}
.sp-resc .r-cost .sp-cost-chip svg{width:13px;height:13px;}
.sp-resc .r-cost .sp-cost-chip b{min-width:7px;text-align:right;}
/* 2) 상대 요약 — 포켓몬 스플렌더(.pk-opp1)와 같은 1명당 1줄 가로 띠 (2~4인 모두) */
.sp-opps{flex-direction:column;align-items:stretch;gap:4px;}
.sp-opp{position:relative;flex:0 0 38px;height:38px;min-width:0;display:flex;flex-direction:row;align-items:center;gap:3px;background:#FFFCF6;border:2px solid #E6D8C0;border-radius:11px;padding:0 8px 0 6px;box-shadow:0 1.5px 0 #DCC9A8;white-space:nowrap;overflow:hidden;}
.sp-opp .pdot{flex:0 0 11px;width:11px;height:11px;border-radius:50%;}
.sp-opp .oname{flex:0 1 auto;min-width:0;font-size:14px;font-weight:900;color:#3b2c1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.sp-opp .sp-firstbadge{height:20px;font-size:12px;padding:0 7px 0 3px;}
.sp-opp .sp-firstbadge .fb-crown{font-size:12px;}
.sp-opp .o1-lb{flex:none;font-size:10.5px;font-weight:800;color:#9a8466;margin-left:3px;}
.sp-opp .opp-g{flex:none;display:inline-flex;align-items:center;gap:1px;font-size:12.5px;font-weight:900;color:#4a361e;}
.sp-opp .opp-g .sp-svg{width:15px;height:15px;flex:none;}
.sp-opp .opp-g.zero{opacity:.32;}
.sp-opp .o1-noble{flex:none;display:inline-flex;align-items:center;gap:2px;font-size:12.5px;font-weight:900;color:#8A6408;margin-left:4px;white-space:nowrap;}
.sp-opp .oscore{margin-left:auto;flex:none;font-size:14px;font-weight:900;color:#fff;background:#8a7354;border-radius:999px;padding:0 10px;line-height:1.6;}
.sp-opp.clickable{cursor:pointer;}
.sp-opp.clickable:hover{border-color:#C98A2E;background:#FFF6E2;}
.sp-opp.viewing{border-color:var(--pcol,#C98A2E);box-shadow:0 0 0 2px rgba(201,138,46,.28),0 1.5px 0 #DCC9A8;background:#FFF8EA;}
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
  var helperOpen = false; /* v2.4 — 상단 헤더 '도우미 표시' 팝오버 열림 상태(화면 전용, 저장 안 함) */

  /* ================= 도우미 표시 규칙 — 플레이어별 독립 3종 ================= */
  var RULE_DEFS = [
    { k: 'showAfford', label: '구매', full: '구매 표시', accent: '#2E8B4F', soft: '#EAF6EC', ink: '#fff', dark: '#1F6B3A', demo: '구매 가능' },
    { k: 'showGold', label: '황금', full: '황금 표시', accent: '#C4860A', soft: '#FFF4DC', ink: '#3D2600', dark: '#8A5E00', demo: '황금 2개 사용' },
    { k: 'autoNoble', label: '귀족', full: '귀족 자동', accent: '#6B4BA8', soft: '#F2ECFF', ink: '#fff', dark: '#4C2F86', demo: '👑 귀족 +3점' }
  ];
  var RULE_KEYS = RULE_DEFS.map(function (o) { return o.k; });
  var PLAYER_PALETTE = ['#2a63e0', '#d8394a', '#1f9d63', '#b26a00', '#7a3b9c', '#0e8a9a', '#c2603a', '#5b6b8c'];
  function defaultRules() { return { showAfford: true, showGold: true, autoNoble: true }; }
  function normRules(r) {
    r = r || {};
    var aff = r.showAfford !== false;
    return { showAfford: aff, showGold: (r.showGold !== undefined ? r.showGold !== false : aff), autoNoble: r.autoNoble !== false };
  }
  function setupColorAt(i) {
    if (S && S.colors && S.colors[i]) return S.colors[i];
    return PLAYER_PALETTE[i % PLAYER_PALETTE.length];
  }
  function playerColor(i) {
    if (S && S.screen === 'play' && S.players && S.players[i]) return S.players[i].color || setupColorAt(i);
    return setupColorAt(i);
  }
  /* v2.8.1 — 1인 vs AI: AI(1번 자리)가 쓸 남는 다른 색. ① 사람이 쓰던 색(맞교환) ② 아무도 안 쓰는 첫 색 ③ 다른 아무 색 */
  function pickFreeAIColor(humanNew, humanOld) {
    var used = {};
    /* 지금 안 쓰는 자리(2·3번)의 색도 겹치지 않게 피한다 */
    for (var i = 2; i < S.colors.length; i++) { if (S.colors[i] != null) used[S.colors[i]] = true; }
    /* ① 사람이 쓰던 색으로 맞교환 ② 아무도 안 쓰는 첫 색 ③ 그 밖의 다른 색 */
    if (humanOld && humanOld !== humanNew && !used[humanOld]) return humanOld;
    for (var k = 0; k < PLAYER_PALETTE.length; k++) { var c = PLAYER_PALETTE[k]; if (c !== humanNew && !used[c]) return c; }
    return PLAYER_PALETTE[(PLAYER_PALETTE.indexOf(humanNew) + 1) % PLAYER_PALETTE.length];
  }
  /* 구 세이브(S.rules만 있던 v2.1 이전) → 플레이어별 규칙·색으로 마이그레이션 */
  function migrateState(s) {
    if (!s) return s;
    var base = normRules(s.rules);
    if (!s.rules) s.rules = base;
    if (!s.playerRules || !s.playerRules.length) s.playerRules = [];
    for (var i = 0; i < 4; i++) {
      if (!s.playerRules[i]) {
        s.playerRules[i] = (s.players && s.players[i] && s.players[i].rules) ? normRules(s.players[i].rules) : normRules(base);
      } else s.playerRules[i] = normRules(s.playerRules[i]);
    }
    if (!s.colors || !s.colors.length) s.colors = PLAYER_PALETTE.slice(0, 4);
    while (s.colors.length < 4) s.colors.push(PLAYER_PALETTE[s.colors.length % PLAYER_PALETTE.length]);
    if (s.players) {
      s.players.forEach(function (p, i) {
        p.rules = p.rules ? normRules(p.rules) : normRules(base);
        if (!p.color) p.color = s.colors[i] || PLAYER_PALETTE[i % PLAYER_PALETTE.length];
      });
    }
    if (s.paletteP === undefined) s.paletteP = null;
    if (s.first === undefined || s.first === null) s.first = 0; /* v2.4 — 선 플레이어 인덱스 */
    if (s.endNotice === undefined) s.endNotice = null; /* v2.6 — 15점 달성 알림 팝업(1회성) */
    if (s.vsAI === undefined) s.vsAI = false; /* v2.8 — 1인 (vs AI) 모드 */
    if (!s.aiLevel) s.aiLevel = 'normal';      /* v2.8 — AI 난이도 easy·normal·hard */
    if (s.aiResult === undefined) s.aiResult = null; /* v2.8 — AI가 둔 수 결과(강조·요약) */
    return s;
  }

  function blankState() {
    return {
      screen: 'setup', n: 3, names: ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'],
      seed: 0,
      rules: defaultRules(),
      playerRules: [defaultRules(), defaultRules(), defaultRules(), defaultRules()],
      colors: PLAYER_PALETTE.slice(0, 4), paletteP: null,
      first: 0,
      players: [], bank: null, decks: null, open: null, nobles: [], nobleOwner: {}, cur: 0,
      stage: 'action', pending: null, sel: null, msg: null, toastMsg: null,
      endTrigger: null, endNotice: null, nobleChoices: null, visit: null, visitReturn: null, viewP: null, rank: null, turn: 1, overDismissed: false,
      vsAI: false, aiLevel: 'normal', aiResult: null,
      history: []
    };
  }

  /* v2.8 — 게임 상태 생성(화면에 그리지 않는 순수 로직). n = 실제 플레이어 수(1인 vs AI면 2명 규칙). */
  function buildPlayState(n, names, seed, preRules, preColors, rnd, vsAI, aiLevel) {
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
        color: preColors[i], rules: preRules[i],
        tokens: { white: 0, blue: 0, green: 0, red: 0, black: 0, gold: 0 },
        cards: [], reserved: [], nobles: []
      });
    }
    var st = blankState();
    st.rules = preRules[0];
    st.playerRules = preRules; st.colors = preColors; st.paletteP = null;
    st.screen = 'play';
    st.n = n; st.names = names.slice();
    st.first = 0; /* v2.4 — 선 플레이어 */
    st.seed = seed || 0;
    st.players = players; st.bank = bank; st.decks = decks; st.open = open; st.nobles = nobles;
    st.cur = 0; st.stage = 'action'; st.turn = 1;
    st.vsAI = !!vsAI; st.aiLevel = aiLevel || 'normal'; st.aiResult = null;
    st.msg = '보석을 받거나 카드를 예약/구매하세요';
    return st;
  }

  function startGame(n, names, seed) {
    var vsAI = (n === 1);            /* v2.8: 설정의 「1인 (vs AI)」 → 사람 1 + AI 1 (2명 규칙) */
    var N = vsAI ? 2 : n;
    var seedV = seed || (Date.now() % 2147483647);
    var rnd = makeRng(seedV);
    var preRules = [0, 1, 2, 3].map(function (i) { return normRules(S && S.playerRules && S.playerRules[i] ? S.playerRules[i] : (S && S.players && S.players[i] && S.players[i].rules) ? S.players[i].rules : S && S.rules); });
    var preColors = [0, 1, 2, 3].map(function (i) { return setupColorAt(i); });
    var level = AI_LV[S && S.aiLevel] ? S.aiLevel : 'normal';
    if (vsAI) preRules[1] = defaultRules();
    var nm = [];
    for (var ni = 0; ni < N; ni++) {
      if (vsAI && ni === 1) nm.push('AI · ' + AI_LV[level].label);
      else nm.push((names && names[ni]) || '');
    }
    S = buildPlayState(N, nm, seedV, preRules, preColors, rnd, vsAI, level);
    helperOpen = false;
    preloadNobleArt();
    preloadCardArt();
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
      if (s && s.screen === 'play' && s.players && s.players.length) return migrateState(s);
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
  /* v2.8.4 — 보유 보석 + 고른 보석이 10개에 도달하면, 고른 게 1~2개뿐이어도 10개 한도까지 '여기까지 받기'로 받을 수 있다.
     기존 3색 선택·2개 같은 색(공급처 4개 이상)·공급처 고갈 조건(pendingValid)은 그대로 유효하다. */
  function pendingTakeUptoOk() {
    if (pendingValid()) return true;
    var p = S.pending; if (!p || p.mode === 'double') return false;
    var colors = GEMS.filter(function (c) { return (p.picks[c] || 0) > 0; });
    var total = 0;
    for (var i = 0; i < colors.length; i++) {
      var n = p.picks[colors[i]] || 0;
      if (n !== 1 || S.bank[colors[i]] < 1) return false;
      total += n;
    }
    if (total < 1) return false;
    return totalTokens(curPlayer()) + total >= 10;
  }
  function pendingTotal() {
    var p = S.pending; if (!p) return 0;
    var t = 0; GEMS.forEach(function (c) { t += (p.picks[c] || 0); }); return t;
  }

  function clickPile(color) {
    if (S.stage !== 'action') return;
    if (color === 'gold') { toast('황금 보석은 카드를 예약할 때만 받을 수 있어요'); return; }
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

  // partial=true → 보석 10개 한도까지만 받기(여기까지 받기)
  function confirmTake(partial) {
    if (partial ? !pendingTakeUptoOk() : !pendingValid()) return;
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
    S.msg = '보석 ' + got + '개를 받았어요' + (partial ? ' (10개 한도까지)' : '') + ' — 다음 차례를 위해 카드를 사거나 보석을 정리하세요';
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
    S.msg = '카드를 예약하고 황금 보석' + (gotGold ? ' 1개를 받았어요' : '은 없어요(황금 소진)');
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
    S.msg = tier + '단계 덱 맨 위 카드를 예약' + (gotGold ? ' + 황금 보석 1개' : '');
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
    if (!pay.ok) { toast('보석이 부족해요 (황금 ' + pay.short + '개 부족)'); return; }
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

  function unownedNobles() {
    return S.nobles.filter(function (nid) { return !(S.nobleOwner && S.nobleOwner[nid] != null); });
  }
  function afterDiscard() {
    var p = curPlayer();
    /* v2.2: 도우미 표시는 플레이어별 독립 — 지금 차례 플레이어의 「귀족 자동」 ON일 때만 차례 끝에 자동 방문 */
    if (p.rules && p.rules.autoNoble === false) { finishTurnStage(); return; }
    var quals = unownedNobles().filter(function (nid) { return nobleQual(p, nobleById(nid)); });
    if (quals.length === 1) {
      grantNoble(quals[0]);
      S.msg = '👑 귀족이 방문했어요! +3점';
      S.visit = { nid: quals[0], pi: S.cur };
      S.visitReturn = 'end';
      S.stage = 'nobleVisit';
      save(); render();
    } else if (quals.length > 1) {
      S.nobleChoices = quals;
      S.stage = 'noble';
      save(); render();
    } else finishTurnStage();
  }
  /* 귀족은 테이블에 그대로 남고 방문 표시(회색)만 남는다 — 어느 모드든 방문한 귀족은 회색 처리 */
  function grantNoble(id) {
    var p = curPlayer();
    if (!S.nobleOwner) S.nobleOwner = {};
    if (S.nobleOwner[id] != null) return;
    S.nobleOwner[id] = S.cur;
    p.nobles.push(id);
  }
  function chooseNoble(id) {
    if (S.stage !== 'noble') return;
    snapshot();
    grantNoble(id);
    S.nobleChoices = null;
    S.msg = '👑 귀족이 방문했어요! +3점';
    S.visit = { nid: id, pi: S.cur };
    S.visitReturn = 'end';
    S.stage = 'nobleVisit';
    save(); render();
  }
  function confirmNobleVisit() {
    if (S.stage !== 'nobleVisit') return;
    S.visit = null;
    if (S.visitReturn === 'action') { S.visitReturn = null; S.stage = 'action'; save(); render(); return; }
    S.visitReturn = null;
    finishTurnStage();
  }
  /* 스스로 챙기기(OFF) — 자기 차례에 조건을 채운 귀족 타일을 직접 터치했을 때 방문 처리 */
  function claimNoble(nid) {
    if (!S || S.screen !== 'play') return;
    var cp = curPlayer();
    if (!cp || !cp.rules || cp.rules.autoNoble !== false) return;
    if (S.stage !== 'action' && S.stage !== 'end') return;
    if (S.nobleOwner && S.nobleOwner[nid] != null) { toast('이미 방문한 귀족이에요'); return; }
    var n = nobleById(nid); if (!n) return;
    var p = curPlayer();
    if (!nobleQual(p, n)) { toast('이 귀족의 조건을 아직 채우지 못했어요 — 보너스가 부족해요'); return; }
    snapshot();
    var back = S.stage;
    grantNoble(nid);
    S.msg = '👑 귀족이 방문했어요! +3점';
    S.visit = { nid: nid, pi: S.cur };
    S.visitReturn = back;
    S.stage = 'nobleVisit';
    save(); render();
  }

  function finishTurnStage() {
    var p = curPlayer();
    if (S.endTrigger === null && scoreOf(p) >= 15) {
      S.endTrigger = S.cur;
      S.endNotice = { by: S.cur }; /* v2.6 — 처음 달성한 순간 1회성 알림 팝업 */
      S.msg = p.name + ' 님이 15점 달성! 이번 라운드를 마치면 게임이 끝나요';
    }
    S.stage = 'end';
    S.sel = null; S.pending = null;
    save(); render();
  }

  /* v2.6 — 라운드 경계: 선 플레이어부터 선 플레이어 앞사람까지. 15점 달성 이후 남은 한 라운드를 마치면 게임 종료 */
  function firstSeat() { return (S && S.first != null) ? S.first : 0; }
  function lastOfRound() { return (firstSeat() + S.n - 1) % S.n; }
  function roundPos(i) { return (i - firstSeat() + S.n) % S.n; }
  /* 알림 팝업의 확인 → 팝업 닫고 남은 마지막 라운드를 이어 간다(남은 사람이 없으면 바로 점수판) */
  function confirmEndNotice() {
    if (!S || S.stage !== 'end' || !S.endNotice) return;
    S.endNotice = null;
    endTurn();
  }

  function discardToken(color) {
    if (S.stage !== 'discard') return;
    var p = curPlayer();
    if (p.tokens[color] <= 0) return;
    p.tokens[color]--; S.bank[color]++;
    if (totalTokens(p) <= 10) { S.msg = '보석 10개 한도에 맞춰 반납 완료'; afterDiscard(); return; }
    save(); render();
  }

  function endTurn() {
    if (S.stage !== 'end') return;
    var next = (S.cur + 1) % S.n;
    /* v2.6: 선 플레이어 앞사람(라운드 마지막)의 차례가 끝나면 그 라운드로 게임 종료 — 모든 플레이어가 같은 횟수의 차례를 마친다 */
    if (S.endTrigger !== null && S.cur === lastOfRound()) {
      computeRank();
      S.stage = 'over';
      S.endNotice = null;
      save(); render();
      return;
    }
    S.cur = next; S.stage = 'action'; S.pending = null; S.sel = null; S.nobleChoices = null; S.overDismissed = false; S.viewP = null; S.visit = null; S.visitReturn = null; S.endNotice = null; S.aiResult = null;
    S.turn++;
    S.msg = '행동 하나를 선택하세요 — 보석 받기 / 카드 예약 / 카드 구매';
    if (isAISeat(S.cur)) { aiPlayTurn(); return; }   /* v2.8 — AI 차례는 자동으로 두고 결과를 보여 준 뒤 대기 */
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
    /* v2.8.7: 공동 1위는 둘 다 🥇 1위 — 순위 = 1 + 나보다 앞선 사람 수 */
    arr.forEach(function (r) {
      r.rank = 1 + arr.filter(function (x) {
        return x.score > r.score || (x.score === r.score && x.cards < r.cards);
      }).length;
      r.win = (r.score === best.score && r.cards === best.cards);
    });
    S.rank = arr;
  }

  /* v2.8.7: 종료 순위 통일 — 🥇 1위 · 🥈 2위 · 🥉 3위 · 4위 (5위 이상은 숫자만) */
  function spRankLabel(rank) {
    rank = parseInt(rank, 10) || 0;
    if (rank === 1) return '🥇 1위';
    if (rank === 2) return '🥈 2위';
    if (rank === 3) return '🥉 3위';
    return rank + '위';
  }

  /* ================= 렌더 ================= */
  /* (플레이어 기본 색 — v2.2부터는 S.colors / player.color를 쓴다) */
  var PLAYER_HUES = PLAYER_PALETTE.slice(0, 4);
  function hexToRgba(hex, a) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16) || 0, g = parseInt(h.slice(2, 4), 16) || 0, b = parseInt(h.slice(4, 6), 16) || 0;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }
  function shadeHex(hex, amt) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    function ch(i) {
      var v = parseInt(h.slice(i, i + 2), 16);
      v = Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
      return ('0' + v.toString(16)).slice(-2);
    }
    return '#' + ch(0) + ch(2) + ch(4);
  }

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

  /* v2.7 — 상단 버튼 아이콘을 캐스캐디아와 같은 SVG(책·셔플)로 통일 */
  var HDR_BOOK_SVG = '<svg class="bg-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v13.4c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.4v13.4" stroke="currentColor" stroke-width="1.8"/></svg>';
  var HDR_SHUFFLE_SVG = '<svg class="bg-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4.4c4.6 0 5.6 10 10.2 10H21M3 17h4.4c1.4 0 2.4-.9 3.3-2.2M21 7h-3.4c-1.4 0-2.4.9-3.3 2.2M18.2 4.2L21 7l-2.8 2.8M18.2 14.2L21 17l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function headerHtml(showHelper) {
    // 껍데기(app.js)가 있으면 공통 1줄 헤더와 같은 마크업을 쓰고(버튼은 app.js 위임), 가운데에 '도우미 표시' 배지를 넣는다.
    var mid = (showHelper && S && S.screen === 'play') ? helperHeaderHtml() : '';
    if (window.BG_APP && typeof window.BG_APP.headerHTML === 'function') {
      return '<header class="bg-hdr sp-hdr">' +
        '<div class="bg-hdr-l">' +
          '<button type="button" class="bg-hbtn bg-hhome" data-bg-hdr="home" aria-label="홈으로">← 홈</button>' +
          '<span class="bg-hico" aria-hidden="true">💎</span>' +
          '<span class="bg-htitle">스플렌더</span>' +
        '</div>' +
        mid +
        '<div class="bg-hdr-r">' +
          '<button type="button" class="bg-hbtn" data-bg-hdr="manual">' + HDR_BOOK_SVG + ' 설명서</button>' +
          '<button type="button" class="bg-hbtn" data-bg-hdr="new">' + HDR_SHUFFLE_SVG + ' 새 게임</button>' +
        '</div>' +
      '</header>';
    }
    return '<header class="sp-top">' +
      '<button class="sp-hbtn home" data-act="home" title="홈으로">← 홈</button>' +
      '<div class="sp-brand">' + gemLogo(25) + '<b>스플렌더</b><small>Splendor</small></div>' +
      '<span class="sp-spacer"></span>' + mid + '<span class="sp-spacer"></span>' +
      '<button class="sp-hbtn" data-act="manual">' + HDR_BOOK_SVG + ' 설명서</button>' +
      '<button class="sp-hbtn gold" data-act="newgame">' + HDR_SHUFFLE_SVG + ' 새 게임</button>' +
      '</header>';
  }

  /* v2.4 — 도우미 표시 요약 배지 + 플레이어별 ON/OFF 팝오버 (플레이 중 즉시 전환) */
  function playPlayerRules(i) {
    if (S && S.players && S.players[i]) {
      if (!S.players[i].rules) S.players[i].rules = normRules(S.rules);
      return normRules(S.players[i].rules);
    }
    return normRules(S.playerRules && S.playerRules[i]);
  }
  /* v2.5 — 헤더 요약: 포켓몬 스플렌더(.pk-hsum)처럼 규칙별 개별 칩(구매 · 황금 · 귀족)으로 ON/OFF를 한눈에.
     기준은 지금 보고 있는 플레이어(진행 중: 현재 차례 / 게임 종료 후: 상황 보기 플레이어). */
  function helperOwnerIdx() {
    if (!S) return 0;
    if (S.stage === 'over' && S.viewP != null) return S.viewP;
    var c = S.cur || 0;
    if (isAISeat(c)) return 0;   /* v2.8 — AI 차례에는 사람 도우미 설정을 보여 준다 */
    return c;
  }
  function helperHeaderHtml() {
    var oi = helperOwnerIdx();
    var r = playPlayerRules(oi);
    var chips = RULE_DEFS.map(function (o) {
      var on = r[o.k] !== false;
      return '<span class="sp-hs' + (on ? ' on' : ' off') + '" style="--oc:' + o.accent + ';--os:' + o.soft + ';--ob:' + hexToRgba(o.accent, .42) + ';--dark:' + o.dark + '"><i aria-hidden="true">' + (on ? '✓' : '–') + '</i>' + o.label + (on ? '' : ' OFF') + '</span>';
    }).join('');
    var pname = (S.players && S.players[oi] && S.players[oi].name) ? S.players[oi].name : ('플레이어 ' + (oi + 1));
    var h = '<div class="sp-hmid">' +
      '<button type="button" class="sp-hsum" data-act="helperPop" aria-expanded="' + (helperOpen ? 'true' : 'false') + '" aria-haspopup="dialog" title="' + esc(pname) + ' 도우미 표시(구매 · 황금 · 귀족) — 눌러서 플레이어별 ON/OFF">' +
        '<span class="hsum-cap"><span class="hsum-ic" aria-hidden="true">🧭</span>도우미 표시</span>' + chips + '<span class="hcaret" aria-hidden="true">' + (helperOpen ? '▲' : '▼') + '</span>' +
      '</button>';
    if (helperOpen) h += helperPopoverHtml();
    h += '</div>';
    return h;
  }
  function helperPopoverHtml() {
    var n = (S && S.n) ? Math.min(S.n, S.players.length) : S.players.length;
    var cols = RULE_DEFS.map(function (o) { return '<span class="hcl">' + o.label + '</span>'; }).join('');
    var rows = '';
    for (var i = 0; i < n; i++) {
      if (isAISeat(i)) continue;   /* v2.8 — AI 줄은 도우미 설정 대상이 아니다 */
      var pl = S.players[i], r = playPlayerRules(i), col = playerColor(i);
      var chips = RULE_DEFS.map(function (o) {
        var on = r[o.k] !== false;
        return '<button type="button" class="sp-hchip' + (on ? ' on' : '') + '" data-act="hpop" data-p="' + i + '" data-k="' + o.k + '" aria-pressed="' + on + '" ' +
          'style="--oc:' + o.accent + ';--os:' + o.soft + ';--cink:' + o.ink + '" title="' + esc(pl.name + ' — ' + o.full + ' ' + (on ? 'ON' : 'OFF')) + '">' +
          '<span class="hc-ic" aria-hidden="true">' + (on ? '✓' : '–') + '</span><span class="hc-lb">' + o.label + '</span><span class="hc-st">' + (on ? 'ON' : 'OFF') + '</span></button>';
      }).join('');
      rows += '<div class="sp-hrow" data-hrow="' + i + '">' +
        '<span class="sp-hrow-n" title="' + esc(pl.name) + '"><i style="background:' + col + '"></i>' + esc(pl.name) + '</span>' +
        '<span class="sp-hrow-chips">' + chips + '</span></div>';
    }
    return '<div class="sp-hpop" role="dialog" aria-label="도우미 표시 플레이어별 설정">' +
      '<div class="sp-hpop-h"><b>🧭 도우미 표시</b><small>플레이 중에도 바로 켜고 꺼요</small>' +
        '<span class="sp-hpop-all"><button type="button" class="sp-hallbtn on" data-act="hall" data-v="1">전체 ON</button><button type="button" class="sp-hallbtn off" data-act="hall" data-v="0">전체 OFF</button></span></div>' +
      '<div class="sp-hpop-cols"><span class="hcn">플레이어</span>' + cols + '</div>' +
      rows +
      '<div class="sp-hpop-foot">💡 칸을 누르면 <b>그 플레이어만</b> 즉시 바뀌고, 바깥을 누르면 닫혀요.</div>' +
    '</div>';
  }

  function legendCardHtml() {
    var legend = [
      { k: 'showAfford', on: '살 수 있는 카드에 <b>초록 테두리</b> + <b>구매 가능</b> 배지', off: '표시 없음 — 직접 보고 계산해요' },
      { k: 'showGold', on: '카드를 선택하면 하단 바에 <b>황금 N개 사용</b> 알약 + <b>구매 버튼 금색</b> 강조 (카드 위 표시 없음)', off: '카드 선택 시 황금 강조 없음 — 직접 계산해요' },
      { k: 'autoNoble', on: '조건을 채우면 차례 끝에 <b>귀족 자동 방문</b> + 팝업', off: '알림 없음 — 자기 차례에 귀족 타일을 <b>직접 터치</b>' }
    ];
    return legend.map(function (lg) {
      var o = RULE_DEFS.filter(function (x) { return x.k === lg.k; })[0];
      var st = '--oc:' + o.accent + ';--os:' + o.soft + ';--ob:' + hexToRgba(o.accent, .42) + ';--dark:' + o.dark + ';--cink:' + o.ink;
      return '<div class="sp-lg" style="' + st + '">' +
        '<div class="sp-lg-h"><span class="sp-okey"></span><b>' + o.full + '</b><span class="sp-lg-demo">' + o.demo + '</span></div>' +
        '<div class="sp-lg-l"><i>ON</i><span class="lg-tx">' + lg.on + '</span></div>' +
        '<div class="sp-lg-l off"><i>OFF</i><span class="lg-tx">' + lg.off + '</span></div>' +
        '</div>';
    }).join('');
  }

  function paletteHtml(i) {
    var cur = setupColorAt(i);
    return '<div class="sp-palette" role="listbox" aria-label="플레이어 색 선택" title="다른 플레이어의 색을 고르면 서로 바뀌어요">' +
      PLAYER_PALETTE.map(function (c) {
        var on = (c === cur);
        return '<button type="button" class="sp-swatch' + (on ? ' on' : '') + '" data-act="pickColor" data-p="' + i + '" data-c="' + c + '" aria-label="색 ' + c + '" aria-selected="' + on + '" style="background:' + c + '">' + (on ? '✓' : '') + '</button>';
      }).join('') + '</div>';
  }

  function setupRowHtml(i) {
    var hue = setupColorAt(i);
    var r = normRules(S.playerRules && S.playerRules[i]);
    var onCount = RULE_KEYS.filter(function (k) { return r[k] !== false; }).length;
    var stTxt = onCount === 0 ? '도우미 모두 꺼짐' : (onCount === 3 ? '도우미 3개 켜짐' : '도우미 ' + onCount + '개 켜짐');
    var stCls = onCount === 0 ? 's-off' : (onCount === 3 ? 's-on' : 's-mid');
    var pname = S.names[i] || ('플레이어 ' + (i + 1));
    var chips = RULE_DEFS.map(function (o) {
      var on = r[o.k] !== false;
      return '<button type="button" class="sp-chip' + (on ? ' on' : '') + '" data-act="popt" data-p="' + i + '" data-k="' + o.k + '" aria-pressed="' + on + '" ' +
        'style="--oc:' + o.accent + ';--os:' + o.soft + ';--cink:' + o.ink + '" title="' + esc(pname + ' — ' + o.full + ' ' + (on ? 'ON' : 'OFF')) + '">' +
        '<span class="cico">' + (on ? '✓' : '–') + '</span><span class="clab">' + o.label + '</span><span class="cst">' + (on ? 'ON' : 'OFF') + '</span></button>';
    }).join('');
    return '<div class="sp-prow" data-p="' + i + '" style="--pcol:' + hue + ';--psoft:' + hexToRgba(hue, .10) + '">' +
      '<div class="sp-pname">' +
        '<div class="sp-name-line">' +
          '<button type="button" class="ndot" data-act="palette" data-p="' + i + '" aria-label="플레이어 ' + (i + 1) + ' 색 고르기" aria-expanded="' + (S.paletteP === i ? 'true' : 'false') + '" style="background:' + hue + '"></button>' +
          '<input data-name="' + i + '" maxlength="12" value="' + esc(S.names[i] || '') + '" placeholder="플레이어 ' + (i + 1) + '" aria-label="플레이어 ' + (i + 1) + ' 이름">' +
          '<span class="tag' + (i === (S.first == null ? 0 : S.first) ? ' sp-firsttag' : '') + '" title="' + (i === (S.first == null ? 0 : S.first) ? '선 플레이어 — 가장 먼저 시작해요' : '차례 순서') + '">' + (i === (S.first == null ? 0 : S.first) ? '👑 선' : '차례 ' + (i + 1)) + '</span>' +
          (S.paletteP === i ? paletteHtml(i) : '') +
        '</div>' +
        '<div class="sp-status ' + stCls + '">' + stTxt + '</div>' +
      '</div>' +
      '<div class="sp-chips">' + chips + '</div>' +
    '</div>';
  }

  function gbarHtml() {
    var n = S.n;
    var lab = '<div class="sp-gbar-lab"><b>👥 전체 적용</b><span>한 번에 모두<br>켜기 · 끄기</span></div>';
    var btns = RULE_DEFS.map(function (o) {
      var on = [], j;
      for (j = 0; j < n; j++) { if (normRules(S.playerRules[j])[o.k] !== false) on.push(j); }
      var cnt = on.length;
      var st = cnt === n ? 'all' : (cnt === 0 ? 'off' : 'part');
      var pill = st === 'all' ? '전체 ON' : (st === 'off' ? '전체 OFF' : '일부 ' + cnt + '/' + n);
      var hint = st === 'all' ? '누르면 전체 OFF' : '누르면 전체 ON';
      var pips = '';
      for (j = 0; j < n; j++) {
        var isOn = on.indexOf(j) >= 0;
        pips += '<i class="' + (isOn ? 'on' : '') + '" style="--c:' + setupColorAt(j) + '" title="' + esc(S.names[j] || ('플레이어 ' + (j + 1))) + '">' + (j + 1) + '</i>';
      }
      return '<button type="button" class="sp-gbtn ' + st + '" data-act="gopt" data-k="' + o.k + '" aria-pressed="' + (st === 'all') + '" style="--oc:' + o.accent + '" title="' + o.full + ' — ' + hint + '">' +
        '<span class="sp-gbtn-l1"><i class="sp-okey"></i><b>' + o.full + '</b><span class="pill">' + pill + '</span></span>' +
        '<span class="sp-gbtn-l2"><span class="sp-pips">' + pips + '</span><span class="hint">' + hint + '</span></span>' +
      '</button>';
    }).join('');
    return lab + btns;
  }

  /* v2.8 — 1인 (vs AI) 난이도 선택 줄 */
  function aiSetupRowHtml() {
    var lv = (S.aiLevel && AI_LV[S.aiLevel]) ? S.aiLevel : 'normal';
    var defs = [
      { k: 'easy', label: '쉬움', desc: '가끔 실수해요 · 처음 해 보는 사람용', col: '#2F8548', soft: '#EAF6EC' },
      { k: 'normal', label: '보통', desc: '보너스 할인 · 점수 흐름을 충실히 챙겨요', col: '#B7760A', soft: '#FFF4DC' },
      { k: 'hard', label: '어려움', desc: '상대 견제 · 최소 턴으로 승점을 노려요', col: '#B1502A', soft: '#FFE4DA' }
    ];
    var chips = defs.map(function (o) {
      var on = (lv === o.k);
      return '<button type="button" class="sp-chip sp-aichip' + (on ? ' on' : '') + '" data-act="aiLevel" data-lv="' + o.k + '" aria-pressed="' + on + '" style="--oc:' + o.col + ';--os:' + (on ? o.soft : '#FBF7EF') + ';--cink:#fff" title="' + esc('AI 난이도 ' + o.label + ' — ' + o.desc) + '">' +
        '<span class="cico">' + (on ? '✓' : '·') + '</span><span class="clab">' + o.label + '</span><span class="cst">' + (on ? '선택' : '') + '</span></button>';
    }).join('');
    var cur = defs.filter(function (o) { return o.k === lv; })[0] || defs[1];
    var aiCol = (S.colors && S.colors[1]) || PLAYER_PALETTE[1];   /* v2.8.1 — AI의 실제 플레이어 색을 점에 보여 준다 */
    return '<div class="sp-prow sp-airow" data-p="ai" style="--pcol:' + cur.col + ';--psoft:' + hexToRgba(cur.col, .10) + '">' +
      '<div class="sp-pname">' +
        '<div class="sp-name-line"><span class="ndot ai-ndot" aria-hidden="true" style="background:' + aiCol + '" title="AI 플레이어 색 ' + esc(aiCol) + '">🤖</span>' +
          '<span class="sp-ainame">AI 플레이어</span><span class="tag">자동</span></div>' +
        '<div class="sp-status s-mid">난이도 ' + cur.label + ' — ' + cur.desc + '</div>' +
      '</div>' +
      '<div class="sp-chips sp-aidiff">' + chips + '</div></div>';
  }

  function renderSetup() {
    var saved = loadSaved();
    var n = S.n;
    if (!S.playerRules) S.playerRules = [defaultRules(), defaultRules(), defaultRules(), defaultRules()];
    if (!S.colors) S.colors = PLAYER_PALETTE.slice(0, 4);
    /* v2.8 — 1인 (vs AI) 추가: n === 1 이면 사람 1 + AI 1(2명 규칙)으로 시작 */
    var cntBtns = '<button class="sp-cntbtn sp-aicnt' + (n === 1 ? ' on' : '') + '" data-act="setN" data-n="1"><b>1인 (vs AI)</b><small>AI 난이도 선택 · 보석 각 4개 · 귀족 3장</small></button>' +
      [2, 3, 4].map(function (k) {
      return '<button class="sp-cntbtn' + (n === k ? ' on' : '') + '" data-act="setN" data-n="' + k + '"><b>' + k + '명</b><small>보석 각 ' +
        (k === 2 ? 4 : k === 3 ? 5 : 7) + '개 · 귀족 ' + (k === 2 ? 3 : k === 3 ? 4 : 5) + '장</small></button>';
    }).join('');
    var rows = '';
    for (var i = 0; i < n; i++) rows += setupRowHtml(i);
    if (n === 1) rows += aiSetupRowHtml();
    var nprev = NOBLES.map(function (nn, k) {
      return '<div class="sp-nprev">' + nobleMedallion(k, 32) +
        '<div class="nreq">' + GEMS.filter(function (c) { return nn.req[c] > 0; }).map(function (c) {
          return '<span>' + nn.req[c] + gemFacetSvg(c, 14) + '</span>';
        }).join('') + '</div></div>';
    }).join('');

    var h = headerHtml(false) +
      '<div class="sp-setup">' +
        '<div class="sp-topcard">' +
          '<div class="sp-cntwrap"><span class="sp-cntlab"><i>1</i>인원</span><div class="sp-cntbtns">' + cntBtns + '</div></div>' +
          '<span class="sp-topmeta">Splendor · 1인(vs AI)~4명 · 15점 · 약 30분</span>' +
        '</div>' +
        '<div class="sp-mainrow">' +
          '<section class="sp-maincard">' +
            '<div class="sp-cardhd"><span class="sp-num">2</span> 플레이어별 도우미 표시 <small>각 플레이어가 받는 도우미 표시를 따로 켜고 끌 수 있어요</small></div>' +
            '<div class="sp-gbar">' + gbarHtml() + '</div>' +
            '<div class="sp-rows">' + rows + '</div>' +
            '<div class="sp-footnote">💡 <span>칩을 누르면 <b>그 플레이어만</b> 바뀌고, 전체 적용 버튼은 <b>모든 플레이어</b>를 한 번에 바꿔요. 색 점(●)을 누르면 플레이어 색을 고를 수 있어요.</span></div>' +
          '</section>' +
          '<aside class="sp-side">' +
            '<div class="sp-scard">' +
              '<div class="sp-cardhd"><span class="hic">💡</span> 도우미 표시 3가지 <small>ON일 때 보이는 것</small></div>' +
              legendCardHtml() +
            '</div>' +
            '<div class="sp-scard">' +
              '<div class="sp-cardhd"><span class="hic">👥</span> 전체 적용 버튼 상태</div>' +
              '<div class="sp-st-row">' +
                '<div class="sp-st-col"><span class="pill allon">전체 ON</span><small>모두 켜짐</small></div>' +
                '<div class="sp-st-col"><span class="pill part">일부 2/4</span><small>일부만 켜짐</small></div>' +
                '<div class="sp-st-col"><span class="pill alloff">전체 OFF</span><small>모두 꺼짐</small></div>' +
              '</div>' +
              '<div class="sp-st-note">누를 때마다 <b>일부 → 전체 ON → 전체 OFF</b> 순서로 바뀌어요.</div>' +
            '</div>' +
            '<div class="sp-scard">' +
              '<div class="sp-cardhd"><span class="hic">♛</span> 귀족 타일 10종 <small>모두 3점 · 한 차례에 최대 1명</small></div>' +
              '<div class="sp-nprev-grid">' + nprev + '</div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
        '<div class="sp-bottomrow">' +
          '<div class="sp-ruleline"><span class="gic">🎲</span><span>차례마다 <b>행동 1가지</b> — 보석 3개 받기 · 같은 색 2개 · 카드 예약+황금 · 카드 구매<span class="sep">|</span>차례 끝 보석 <b>10개까지</b> · 조건을 채우면 <b>귀족 +3점</b> · <b>15점</b> 달성 후 라운드 종료</span></div>' +
          '<button class="sp-startbtn" data-act="start">게임 시작 →</button>' +
          (saved ? '<button class="sp-resumebtn" data-act="resume">이어하기 (' + saved.n + '명 · ' + saved.turn + '턴)</button>' : '') +
        '</div>' +
      '</div>';
    return h;
  }

  function cardHtml(card, cls, extraAttr, badge) {
    if (!card) return '<button class="sp-card empty" disabled aria-label="빈 자리"></button>';
    var aff = (cls || '').indexOf('affordable') >= 0;
    var h = '<button class="sp-card ' + (cls || '') + '" ' + (extraAttr || '') + '>' +
      '<img class="card-art" src="' + cardArtUrl(card) + '" alt="" decoding="sync" draggable="false">' +
      (aff ? '<span class="canbuy">구매 가능</span>' : '') +
      (badge ? '<span class="aitake">' + badge + '</span>' : '') +
      '<div class="ctop">' +
      '<span class="cpts' + (card.pv === 1 ? ' d1' : '') + '">' + (card.pv > 0 ? card.pv : '') + '</span>' +
      '<span class="cgem-top">' + gemFacetSvg(card.bonus, 30) + '</span></div>' +
      '<div class="ccost">' + costChips(card.cost) + '</div>' +
      '<span class="clvl">' + card.lvl + '단계</span>' +
      '</button>';
    return h;
  }

  function nobleTileHtml(nid, p, artSize) {
    var n = nobleById(nid);
    var owner = (S.nobleOwner && S.nobleOwner[nid] != null) ? S.nobleOwner[nid] : null;
    var autoN = normRules(p && p.rules).autoNoble !== false;
    /* v2.8.2 — 귀족 OFF면 테두리 강조·배지 없음 / AI 차례(aiWait)에는 사람 힌트를 띄우지 않는다 */
    var q = (owner == null) && autoN && S.stage !== 'aiWait' && nobleQual(p, n);
    var idx = parseInt(nid.slice(1), 10);
    var inner = '<img class="nart" src="' + nobleArtUrl(idx) + '" alt="" decoding="sync" draggable="false">' +
      '<div class="ninfo"><div class="npts">3<small>점</small></div><div class="nreq">' +
      GEMS.filter(function (c) { return n.req[c] > 0; }).map(function (c) {
        return '<span>' + n.req[c] + gemFacetSvg(c, 16) + '</span>';
      }).join('') + '</div></div>';
    if (owner != null) {
      var aiNl = (S.stage === 'aiWait' && S.aiResult && S.aiResult.nobleId === nid) ? ' ai-hl' : '';
      return '<div class="sp-noble visited' + aiNl + '" data-noble="' + nid + '" data-noble-owner="' + owner + '" title="' + esc(S.players[owner].name) + ' 방문 완료">' + inner +
        '<span class="nwho" style="background:' + playerColor(owner) + '">방문 · ' + esc(S.players[owner].name) + '</span></div>';
    }
    if (!autoN) {
      /* v2.8.2 — 귀족 OFF: 올 수 있는 귀족이어도 테두리 강조(qualready)를 완전히 숨긴다. 직접 터치해 챙기는 동작은 그대로 */
      return '<button type="button" class="sp-noble manual" data-act="claimNoble" data-nid="' + nid + '" title="내 차례에 조건을 채웠으면 눌러서 귀족 방문 받기">' + inner + '</button>';
    }
    return '<div class="sp-noble' + (q ? ' qual' : '') + '" data-noble="' + nid + '">' + inner +
      (q ? '<span class="nqual">방문 가능</span>' : '') + '</div>';
  }

  function tileStyle(c) {
    var st = GEM_STYLE[c];
    return 'background:linear-gradient(180deg,' + st.soft + ',' + st.bg + ');color:' + st.ink + ';';
  }

  function renderPlay() {
    var p = curPlayer();
    /* v2.8.2 — 도우미 표시(구매·황금·귀족)는 헤더 요약과 같은 주인(helperOwnerIdx: AI 차례에는 사람 설정)의 규칙을 따른다 */
    var hOwner = helperOwnerIdx();
    var hp = (S.players && S.players[hOwner]) || p;
    var pr = playPlayerRules(hOwner);
    /* v2.8.1 — AI 차례 결과(aiWait) 동안 AI가 건드린 모든 영역 강조에 쓸 결과값 */
    var aiRes = (S.stage === 'aiWait' && S.aiResult) ? S.aiResult : null;
    var aiDisc = (aiRes && aiRes.discarded) ? aiRes.discarded : null;
    var h = headerHtml(true) + '<div class="bg-sp-main">';

    /* ---- 왼쪽: 귀족 + 카드 3줄 ---- */
    h += '<div class="bg-sp-board">';
    /* v2.4: 앞의 '귀족' 네모 제거 — 그 폭만큼 귀족 타일이 넓어짐 */
    h += '<div class="bg-sp-nobles">';
    S.nobles.forEach(function (nid) { h += nobleTileHtml(nid, hp, 46); });
    h += '</div>';

    [3, 2, 1].forEach(function (lvl) {
      h += '<div class="bg-sp-row" data-tier="' + lvl + '">';
      var aiDeck = !!(aiRes && aiRes.type === 'reserveDeck' && aiRes.tier === lvl);
      h += '<button class="sp-deck l' + lvl + (aiDeck ? ' ai-hl' : '') + '" data-act="reserveDeck" data-tier="' + lvl + '"' + (S.decks[lvl].length ? '' : ' disabled') + ' title="덱 맨 위 카드 예약(황금 1개)">' +
        (aiDeck ? '<span class="aitake">🤖 AI 예약</span>' : '') +
        '<img class="deck-art" src="' + deckBackUrl(lvl) + '" alt="" decoding="sync" draggable="false">' +
        '<span class="dl">' + lvl + '단계</span><span class="dc">' + S.decks[lvl].length + '장</span>' +
        '<span class="dback">' + new Array(lvl + 1).join('<i></i>') + '</span><span class="dhint">예약</span></button>';
      for (var i = 0; i < 4; i++) {
        var id = S.open[lvl][i];
        var card = id ? CARDS[id] : null;
        var cls = '';
        if (card && S.sel && S.sel.where === 'open' && S.sel.tier === lvl && S.sel.idx === i) cls += ' sel';
        if (card && S.stage === 'action') {
          /* 카드 자체에는 '보석만으로 살 수 있음(구매 가능)' 초록 강조만 붙인다.
             황금을 쓰면 살 수 있다는 힌트는 카드에 절대 표시하지 않는다(선택 시 하단 바에서만). */
          var cpay = canPay(p, card);
          if (cpay.ok && cpay.gold === 0 && pr.showAfford !== false) cls += ' affordable';
        }
        /* v2.8 — AI가 방금 이 자리에서 카드를 가져갔음을 강조 (다음 카드가 새로 놓인 자리) */
        var aiTook = !!(aiRes && aiRes.type === 'buy' && aiRes.where === 'open' && aiRes.tier === lvl && aiRes.idx === i);
        var aiRsv = !!(aiRes && aiRes.type === 'reserve' && aiRes.where === 'open' && aiRes.tier === lvl && aiRes.idx === i);
        if ((aiTook || aiRsv) && card) cls += ' ai-took';
        h += cardHtml(card, cls, 'data-act="pickCard" data-where="open" data-tier="' + lvl + '" data-idx="' + i + '"', aiTook ? '🤖 AI 구매' : (aiRsv ? '🤖 AI 예약' : ''));
      }
      h += '</div>';
    });
    h += '</div>';

    /* ---- 오른쪽: 공급처 + 상대 요약 + 현재 플레이어 상황판 ---- */
    h += '<div class="bg-sp-side"><div class="bg-sp-bank">';
    ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
      var pk = S.pending && S.pending.picks[c] ? S.pending.picks[c] : 0;
      var dis = (S.stage !== 'action') || S.bank[c] <= 0;
      /* v2.8 — AI가 받아 간(또는 10개 초과로 반납한) 보석 칸 강조 */
      var aiPk = 0, aiBack = 0;
      if (aiRes) {
        if (aiRes.type === 'take' && aiRes.picks && aiRes.picks[c]) aiPk = aiRes.picks[c];
        else if (c === 'gold' && aiRes.gotGold) aiPk = 1;
        if (aiDisc && aiDisc[c]) aiBack = aiDisc[c];
      }
      h += '<button class="sp-pile' + (pk ? ' on' : '') + (c === 'gold' ? ' gold' : '') + ((aiPk || aiBack) ? ' ai-hl' : '') + '" data-act="pile" data-color="' + c + '"' + (dis ? ' disabled' : '') + '>' +
        (pk ? '<span class="pick">' + pk + '</span>' : '') +
        (aiPk ? '<span class="aipick">+' + aiPk + '</span>' : (aiBack ? '<span class="aipick back">↩' + aiBack + '</span>' : '')) +
        gemFacetSvg(c, 30) + '<span class="pname">' + GEM_KO[c] + '</span><span class="pcnt">' + S.bank[c] + '</span></button>';
    });
    h += '</div>';

    /* 상대방 요약 — v2.8.4: 포켓몬 스플렌더와 같은 1명당 1줄 가로 띠
       ● 이름 · 보석 [색별 아이콘+숫자 6종] · 카드 [색별 아이콘+숫자 5종] · 👑 귀족 N(항상 표시) · [N점] (예약 배지 없음) */
    var isOver = (S.stage === 'over');
    var viewIdx = (isOver && S.viewP != null) ? S.viewP : S.cur;
    var opps = [];
    for (var k = 1; k < S.n; k++) { var oi = (viewIdx + k) % S.n; opps.push(oi); }
    h += '<div class="sp-opps">';
    opps.forEach(function (pi) {
      var pl = S.players[pi];
      var sc = scoreOf(pl), bns = bonusOf(pl);
      var tokRow = '', bonRow = '';
      ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
        var n = pl.tokens[c] || 0;
        tokRow += '<span class="opp-g' + (n ? '' : ' zero') + '" title="' + GEM_KO[c] + ' 보석 ' + n + '개">' + gemFacetSvg(c, 15) + n + '</span>';
      });
      GEMS.forEach(function (c) {
        var n = bns[c] || 0;
        bonRow += '<span class="opp-g' + (n ? '' : ' zero') + '" title="' + GEM_KO[c] + ' 카드 ' + n + '장">' + gemFacetSvg(c, 15) + n + '</span>';
      });
      var viewing = (isOver && viewIdx === pi);
      h += '<div class="sp-opp' + (isOver ? ' clickable' : '') + (viewing ? ' viewing' : '') + '" data-opp="' + pi + '"' + (isOver ? ' data-act="viewPlayer" data-pi="' + pi + '" title="눌러서 ' + esc(pl.name) + '의 카드 상황 보기"' : '') + ' style="--pcol:' + playerColor(pi) + '">' +
        '<span class="pdot" style="background:' + playerColor(pi) + '"></span>' +
        '<span class="oname">' + esc(pl.name) + '</span>' +
        (S.first === pi ? '<span class="sp-firstbadge" title="선 플레이어"><span class="fb-crown" aria-hidden="true">👑</span>선</span>' : '') +
        '<span class="o1-lb">보석</span>' + tokRow +
        '<span class="o1-lb">카드</span>' + bonRow +
        '<span class="o1-noble" title="지금까지 방문한 귀족 ' + pl.nobles.length + '명">👑 귀족 <b>' + pl.nobles.length + '</b></span>' +
        '<span class="oscore" data-oscore="' + pi + '" style="' + (sc >= 15 ? 'background:#d18100;' : '') + '">' + sc + '점</span></div>';
    });
    h += '</div>';

    /* 현재 플레이어 상황판 — 현재 차례 플레이어 색 테두리 · 게임 종료 후에는 다른 플레이어를 눌러 카드 상황 전환 */
    var vp = S.players[viewIdx];
    var bn = bonusOf(vp), sc = scoreOf(vp), tt = totalTokens(vp);
    var vcol = playerColor(viewIdx);
    /* v2.8.1 — AI 차례 결과: AI 상황판의 알약(보석·카드·합계·점수)까지 건드린 것만 강조 */
    var aiTokCols = {}, aiBonCol = null, aiTokChanged = false, aiNobleChanged = false, aiScoreChanged = false;
    if (aiRes) {
      if (aiRes.type === 'take' && aiRes.picks) Object.keys(aiRes.picks).forEach(function (c) { if (aiRes.picks[c]) { aiTokCols[c] = 1; aiTokChanged = true; } });
      if (aiRes.gotGold) { aiTokCols.gold = 1; aiTokChanged = true; }
      if (aiDisc) Object.keys(aiDisc).forEach(function (c) { if (aiDisc[c]) { aiTokCols[c] = 1; aiTokChanged = true; } });
      if (aiRes.type === 'buy' && aiRes.bonus) aiBonCol = aiRes.bonus;
      if (aiRes.nobleId) aiNobleChanged = true;
      if (aiRes.scoreGain > 0) aiScoreChanged = true;
    }
    h += '<div class="sp-me" data-me="' + viewIdx + '" style="--pcol:' + vcol + ';--pcold:' + shadeHex(vcol, -0.18) + ';--pcolsoft:' + hexToRgba(vcol, .18) + ';">';
    h += '<div class="sp-me-hd"><span class="pdot" style="background:' + vcol + '"></span>' +
      '<span class="mname">' + esc(vp.name) + '</span>' +
      (S.first === viewIdx ? '<span class="sp-firstbadge" title="선 플레이어"><span class="fb-crown" aria-hidden="true">👑</span>선</span>' : '') +
      '<span class="mturn">' + (viewIdx === S.cur ? '현재 차례' : '보는 중') + '</span>' +
      '<span class="mscore' + (sc >= 15 ? ' win' : '') + (aiScoreChanged ? ' ai-hl' : '') + '" data-score="' + viewIdx + '">' + sc + '점</span></div>';

    /* 보석 (둥근 원형 칩) */
    h += '<div class="sp-me-box"><div class="me-lab tok">보석</div><div class="me-chips">';
    ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) {
      var n = vp.tokens[c];
      var canRet = S.stage === 'discard' && viewIdx === S.cur && n > 0;
      var stc = GEM_STYLE[c];
      /* v2.8.3 — AI 강조 중인 보석 칩은 인라인 테두리색을 빼서 CSS의 한 줄 보라 테두리(.tokc.ai-hl)가 그대로 보이게 */
      h += '<span class="tokc' + (n ? '' : ' zero') + (canRet ? ' ret' : '') + (aiTokCols[c] ? ' ai-hl' : '') + '" style="' + (aiTokCols[c] ? '' : 'border-color:' + stc.ring + ';') + 'background:linear-gradient(180deg,#fff 0%,' + stc.soft + ' 100%)"' + (canRet ? ' data-act="ret" data-color="' + c + '"' : '') + ' data-tok="' + viewIdx + '-' + c + '" title="' + GEM_KO[c] + ' ' + n + '개">' + gemFacetSvg(c, 26) + '<b>' + n + '</b></span>';
    });
    h += '</div><div class="me-tot' + (aiTokChanged ? ' ai-hl' : '') + '">' + tt + '<span style="opacity:.6">/10</span></div></div>';

    /* 보너스 카드 (각진 둥근 사각 배지) */
    h += '<div class="sp-me-box bon"><div class="me-lab card">카드</div><div class="me-chips">';
    GEMS.forEach(function (c) {
      var n = bn[c];
      h += '<span class="bonc' + (n ? '' : ' zero') + (aiBonCol === c ? ' ai-hl' : '') + '" data-bonus="' + viewIdx + '-' + c + '" title="' + GEM_KO[c] + ' 보너스 ' + n + '">' + gemFacetSvg(c, 26) + '<b>' + n + '</b></span>';
    });
    h += '</div><div class="me-tot' + (aiNobleChanged ? ' ai-hl' : '') + '">👑 ' + vp.nobles.length + '</div></div>';

    /* 내 개발 카드 — 보석별 5열 나란히, 카드 상단 띠가 보이게 세로로 쌓기 (확대) */
    h += '<div class="me-owned"><div class="me-sec">' + (isAISeat(viewIdx) ? esc(vp.name) + '의' : (viewIdx === S.cur ? '내' : esc(vp.name) + '의')) + ' 개발 카드 <b>' + vp.cards.length + '장</b><small>점수 ' + sc + '점</small>' +
      (isOver && S.n > 1 ? '<small style="margin-left:auto;color:#3E8663;font-weight:800">다른 플레이어를 누르면 카드 상황 전환</small>' : '') + '</div><div class="own-cols">';
    GEMS.forEach(function (c) {
      /* v2.8(추가 지시) — 각 보석 열 정렬은 획득한 순서 그대로: 먼저 얻은 카드가 위, 새로 얻은 카드가 아래로 쌓인다 */
      var list = vp.cards.filter(function (id) { return CARDS[id].bonus === c; });
      var cardsH = '';
      if (!list.length) cardsH = '<span class="own-col-empty">—</span>';
      else list.forEach(function (id) {
        var cd = CARDS[id];
        var aiNewCard = !!(aiRes && aiRes.type === 'buy' && aiRes.cardId === id);
        cardsH += '<span class="own-card' + (aiNewCard ? ' ai-new' : '') + '" data-card="' + id + '" title="' + cd.lvl + '단계 · ' + GEM_KO[c] + ' 보너스' + (cd.pv ? ' · ' + cd.pv + '점' : '') + '">' +
          '<img class="oc-art" src="' + cardArtUrl(cd) + '" alt="" decoding="sync" draggable="false"><span class="oc-shade"></span>' +
          '<span class="oc-pts">' + (cd.pv > 0 ? cd.pv : '·') + '</span><span class="oc-gem">' + gemFacetSvg(c, 15) + '</span><span class="oc-lvl">' + cd.lvl + '단계</span></span>';
      });
      h += '<div class="own-col own-' + c + '"><div class="own-col-h">' + gemFacetSvg(c, 15) + '<b>' + list.length + '</b></div><div class="own-col-c">' + cardsH + '</div></div>';
    });
    h += '</div></div>';

    /* 예약 카드 (확대) */
    h += '<div class="me-res"><div class="me-sec">예약 카드 <b>' + vp.reserved.length + '/3</b><small>눌러서 구매 · 카드는 3장까지</small></div><div class="res-row">';
    for (var ri = 0; ri < 3; ri++) {
      var rid = vp.reserved[ri];
      if (!rid) { h += '<div class="sp-resc empty">빈 자리</div>'; continue; }
      var cd = CARDS[rid];
      var isSel = S.sel && S.sel.where === 'reserved' && S.sel.pid === viewIdx && S.sel.idx === ri;
      var rpay = (viewIdx === S.cur && S.stage === 'action') ? canPay(vp, cd) : null;
      var rcls = '';
      if (rpay && rpay.ok && rpay.gold === 0 && pr.showAfford !== false) rcls = ' aff';
      var canBuy = !!rcls;
      if (aiRes && (aiRes.type === 'reserve' || aiRes.type === 'reserveDeck') && aiRes.resIdx === ri) rcls += ' ai-new';
      h += '<button class="sp-resc' + (isSel ? ' sel' : '') + rcls + '" data-act="pickCard" data-where="reserved" data-pid="' + viewIdx + '" data-idx="' + ri + '">' +
        '<img class="card-art" src="' + cardArtUrl(cd) + '" alt="" decoding="sync" draggable="false">' +
        (canBuy ? '<span class="canbuy">구매 가능</span>' : '') +
        '<div class="r-top"><span class="r-pts' + (cd.pv === 1 ? ' d1' : '') + '">' + (cd.pv > 0 ? cd.pv : '') + '</span>' + gemFacetSvg(cd.bonus, 24) +
        '<span class="r-lvl">' + cd.lvl + '단계</span></div>' +
        '<div class="r-cost">' + costChips(cd.cost) + '</div></button>';
    }
    h += '</div></div></div>';

    h += '</div></div>'; // side / main

    /* ---- 하단 바 ---- */
    h += renderBar(p);

    /* ---- 오버레이 ---- */
    if (S.stage === 'noble' && S.nobleChoices) h += renderNoblePick();
    if (S.stage === 'nobleVisit' && S.visit) h += renderNobleVisit();
    if (S.stage === 'end' && S.endNotice) h += renderEndNotice();
    if (S.stage === 'over' && S.rank && !S.overDismissed) h += renderOver();
    if (S.toastMsg) h += '<div class="sp-toast">' + esc(S.toastMsg) + '</div>';
    return h;
  }

  function renderBar(p) {
    var bIdx = (S.stage === 'over' && S.viewP != null) ? S.viewP : S.cur;
    var bvp = S.players[bIdx];
    var isAIWait = (S.stage === 'aiWait');
    var h = '<div class="bg-sp-bar' + (isAIWait ? ' ai-bar' : '') + '">';
    h += '<div class="who"><span class="wdot" style="background:' + playerColor(bIdx) + '"></span>' + esc(bvp.name) + (S.stage === 'over' && S.viewP != null ? ' 상황 보기' : (isAIWait ? ' 차례 결과' : ' 차례')) + '</div>';
    var msg = '', btns = '';
    var have = totalTokens(p);
    if (S.stage === 'aiWait') {
      /* v2.8 — AI가 둔 수의 한 줄 요약. 「내 차례 시작 ➜」를 눌러야 사람 차례로 넘어간다 */
      msg = (S.aiResult && S.aiResult.summary) ? S.aiResult.summary : (S.msg || 'AI 차례');
      btns += '<button class="sp-btn primary" data-act="aiDone">내 차례 시작 ➜</button>';
    } else if (S.stage === 'action') {
      if (S.pending) {
        var colors = GEMS.filter(function (c) { return (S.pending.picks[c] || 0) > 0; });
        var tot = pendingTotal();
        var avail = GEMS.filter(function (c) { return S.bank[c] >= 1; }).length;
        var need = Math.min(3, avail);
        var over = have + tot > 10;
        var exact10 = !over && (have + tot === 10);
        msg = (S.pending.mode === 'double' ? '같은 색 2개: ' : '서로 다른 보석: ') +
          colors.map(function (c) { return GEM_KO[c] + '×' + S.pending.picks[c]; }).join(' ') +
          (S.pending.mode === 'double' ? ' (공급처 4개 이상 확인)' : ' (' + tot + '/' + need + ')') +
          (over ? ' · ⚠ 보석 10개 초과 예정 (' + have + '+' + tot + '=' + (have + tot) + ')' : '');
        if (over) {
          /* 10개를 넘을 때만: 여기까지 받기(한도까지) + 넘치게 받고 반납 두 버튼 */
          var cap = 10 - have;
          btns += '<button class="sp-btn primary" data-act="takeUpto"' + (cap > 0 && pendingTakeUptoOk() ? '' : ' disabled') + '>여기까지 받기 (' + Math.min(Math.max(cap, 0), tot) + '개)</button>';
          btns += '<button class="sp-btn gold" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>넘치게 받고 반납</button>';
        } else if (exact10) {
          /* v2.5: 내 보석 + 고른 보석 = 딱 10개가 되는 순간 즉시 '여기까지 받기 (N개)' 단일 버튼
             v2.8.4: 고른 게 1~2개뿐이어도 10개에 도달하면 즉시 활성화 */
          btns += '<button class="sp-btn primary" data-act="takeUpto"' + (pendingTakeUptoOk() ? '' : ' disabled') + '>여기까지 받기 (' + tot + '개)</button>';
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
          var pRule = normRules(p.rules);
          var goldHint = (pRule.showGold !== false) && pay.ok && pay.gold > 0;
          var paidTok = GEMS.reduce(function (a, c) { return a + pay[c]; }, 0);
          msg = card.lvl + '단계 · ' + (card.pv > 0 ? card.pv + '점 · ' : '') + GEM_KO[card.bonus] + ' 보너스 · 비용 ' +
            GEMS.filter(function (c) { return card.cost[c] > 0; }).map(function (c) { return GEM_KO[c] + card.cost[c]; }).join(' ') +
            (pay.ok ? ' → 지불: 보석 ' + paidTok
              : (pRule.showGold !== false ? ' (부족: 황금 ' + pay.short + '개 부족)' : ' (보석이 부족해요)'));
          /* v2.4: 황금 구매 버튼은 꽉 찬 진한 골드(goldsolid), 예약+황금은 흰 바탕 금색 아웃라인(goldoutline)으로 강약 분리.
             황금 강조는 오직 카드를 선택했을 때 하단 바에서만 — 알약 + 구매 버튼. 카드 위에는 절대 표시하지 않는다. */
          if (goldHint) btns += '<span class="sp-gold-pill">황금 ' + pay.gold + '개 사용</span>';
          btns += '<button class="sp-btn ' + (goldHint ? 'goldsolid' : 'primary') + '" data-act="buy"' + (pay.ok ? '' : ' disabled') + '>구매</button>';
          if (sel.where === 'open') btns += '<button class="sp-btn' + (pRule.showGold !== false ? ' goldoutline' : '') + '" data-act="reserve"' + (p.reserved.length >= 3 ? ' disabled' : '') + '>예약+황금</button>';
          btns += '<button class="sp-btn" data-act="selNone">취소</button>';
        }
      } else {
        msg = S.msg || '행동을 선택하세요 — 보석 받기 / 카드 예약 / 카드 구매';
        btns += '<span style="font-size:11.5px;font-weight:800;color:#7b8aa4">보석 ' + have + '/10</span>';
      }
    } else if (S.stage === 'discard') {
      var overN = have - 10;
      msg = '보석이 10개를 넘었어요 — 위 상황판의 보석을 눌러 ' + overN + '개를 반납하세요 (지금 ' + have + '개)';
    } else if (S.stage === 'noble') {
      msg = normRules(p.rules).autoNoble === false ? '귀족 방문 — 받을 귀족을 골라 주세요' : '귀족이 방문할 수 있어요 — 받을 귀족 1명을 골라 주세요 (나머지는 테이블에 남아요)';
    } else if (S.stage === 'nobleVisit') {
      msg = '👑 귀족 방문! +3점 — 확인을 누르면 계속해요';
    } else if (S.stage === 'end') {
      msg = S.msg || '차례를 마쳤어요';
      if (normRules(p.rules).autoNoble === false) msg += ' · 귀족은 자기 차례에 직접 터치해 챙기세요';
      btns += '<button class="sp-btn primary" data-act="endTurn">턴 종료 ➜</button>';
    } else if (S.stage === 'over') {
      msg = S.overDismissed ? '게임 종료! — 다른 플레이어를 누르면 그 플레이어의 카드 상황을 볼 수 있어요' : '게임 종료! — 오른쪽 위 🔄 새 게임으로 다시 시작할 수 있어요';
      if (S.overDismissed) btns += '<button class="sp-btn" data-act="showOver">🏆 최종 순위 보기</button>';
    }
    if (S.stage !== 'over' && S.stage !== 'aiWait') btns += '<button class="sp-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>';
    h += '<div class="msg">' + esc(msg) + '</div><div class="btns">' + btns + '</div>';
    h += '</div>';
    return h;
  }

  function renderNoblePick() {
    var h = '<div class="sp-overlay"><div class="sp-modal"><h3>👑 귀족 방문 — 한 명만 골라요</h3>' +
      '<p>조건을 충족한 귀족이 여러 명이에요. 이번 차례에는 <b>1명만</b> 방문하며, 고르지 않은 귀족은 <b>테이블에 그대로 남아</b> 다음 차례에 다시 노릴 수 있어요.</p><div class="sp-noble-pick">';
    S.nobleChoices.forEach(function (nid) {
      var n = nobleById(nid), idx = parseInt(nid.slice(1), 10);
      h += '<button class="sp-np-opt" data-act="chooseNoble" data-noble="' + nid + '">' + nobleMedallion(idx, 52) +
        '<div style="display:flex;flex-direction:column;gap:2px;align-items:flex-start"><div class="nreq" style="display:flex;gap:3px">' +
        GEMS.filter(function (c) { return n.req[c] > 0; }).map(function (c) { return '<span style="display:inline-flex;align-items:center;font-size:12px;font-weight:900">' + n.req[c] + gemFacetSvg(c, 16) + '</span>'; }).join('') +
        '</div><b>3점 · 방문 받기</b></div></button>';
    });
    h += '</div><div class="sp-modal-actions"><button class="sp-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button></div></div></div>';
    return h;
  }

  function renderNobleVisit() {
    var v = S.visit; var n = nobleById(v.nid); var idx = parseInt(v.nid.slice(1), 10); var pl = S.players[v.pi];
    return '<div class="sp-overlay"><div class="sp-modal">' +
      '<h3>👑 귀족 방문!</h3>' +
      '<div class="sp-visit-card"><div class="vc-art">' + nobleMedallion(idx, 92) + '</div>' +
      '<div class="vc-txt"><b>' + esc(pl.name) + ' 님이 귀족을 맞이했어요!</b>' +
      '<span>+3점 · 방문한 귀족 타일은 테이블에 회색으로 남아요</span></div></div>' +
      '<p>하나의 귀족이 방문해 3점을 얻었어요. 조건을 채운 다른 귀족은 테이블에 그대로 남아 다음 차례에 다시 노릴 수 있어요.</p>' +
      '<div class="sp-modal-actions"><button class="sp-btn primary" data-act="nobleOk">확인</button></div>' +
      '</div></div>';
  }

  /* v2.6 — 15점 달성 알림 팝업: 달성자 이름 + 플레이어별 남은 차례(선 → 선 앞사람 기준) */
  function renderEndNotice() {
    var by = S.endNotice.by, bp = S.players[by], posT = roundPos(by);
    var remain = S.n - 1 - posT;
    var rows = '';
    for (var k = 0; k < S.n; k++) {
      var i = (firstSeat() + k) % S.n, pl = S.players[i];
      var done = roundPos(i) <= posT;
      rows += '<div class="sp-endn-row ' + (done ? 'done' : 'remain') + '">' +
        '<span class="en-dot" style="background:' + playerColor(i) + '"></span>' +
        '<b class="en-name">' + esc(pl.name) + '</b>' +
        (i === firstSeat() ? '<span class="en-badge first">👑 선</span>' : '') +
        (i === by ? '<span class="en-badge hit">🎉 달성</span>' : '') +
        '<span class="en-st">' + (done ? '종료' : '1차례 남음') + '</span></div>';
    }
    var note;
    if (remain <= 0) {
      note = '<div class="sp-endn-note">추가 차례 없음 · 확인을 누르면 바로 점수판으로 이동해요</div>';
    } else {
      var nextP = S.players[(by + 1) % S.n], lastP = S.players[lastOfRound()];
      note = '<div class="sp-endn-note"><span>이번 라운드는 <b>' + esc(lastP.name) + '</b> 님 차례까지예요 — 남은 ' + remain + '명이 한 차례씩 더 둔 뒤 점수판으로 이동해요</span>' +
        '<small>확인을 누르면 ' + esc(nextP.name) + ' 님 차례로 넘어가요</small></div>';
    }
    return '<div class="sp-overlay sp-endn-overlay"><div class="sp-modal sp-endn-modal">' +
      '<h3>🏆 15점 달성 — 마지막 라운드예요!</h3>' +
      '<p><b>' + esc(bp.name) + '</b> 님이 15점 이상을 처음 달성했어요 (현재 ' + scoreOf(bp) + '점). 이번 라운드가 끝나면 게임이 종료돼요.</p>' +
      '<div class="sp-endn-list">' + rows + '</div>' + note +
      '<div class="sp-modal-actions"><button type="button" class="sp-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>' +
      '<button type="button" class="sp-btn primary" data-act="endNoticeOk">확인</button></div>' +
      '</div></div>';
  }

  function renderOver() {
    var h = '<div class="sp-overlay"><div class="sp-modal"><h3>🏆 게임 종료!</h3>' +
      '<p>15점 이상 달성 후 라운드가 모두 끝났어요. 점수가 가장 높은 사람이 승리! (동점이면 개발 카드가 적은 사람 승리)</p><div class="sp-rank">';
    S.rank.forEach(function (r, i) {
      h += '<div class="rk' + (r.win ? ' first' : '') + '"><span style="flex:0 0 auto;min-width:56px;text-align:center;white-space:nowrap;font-size:17px">' + spRankLabel(r.rank || (r.win ? 1 : (i + 1))) + '</span>' +
        '<span class="pdot" style="display:inline-block;width:11px;height:11px;border-radius:50%;background:' + playerColor(r.i) + '"></span>' +
        '<b>' + esc(r.name) + '</b>' +
        (S.first === r.i ? '<span class="sp-firstbadge" title="선 플레이어"><span class="fb-crown" aria-hidden="true">👑</span>선</span>' : '') +
        '<span style="font-size:12px;color:#6b7a94">개발 카드 ' + r.cards + '장 ·  귀족 ' + r.nobles + '</span>' +
        '<span class="rs">' + r.score + '점</span></div>';
    });
    h += '</div><div class="sp-modal-actions"><button class="sp-btn primary" data-act="closeOver">보드 보기</button></div></div></div>';
    return h;
  }

  /* ══════════════════════════════════════════════════════════════════
     v2.8 — 오프라인 AI (순수 JS 휴리스틱 · 외부 호출 0)
     - 설정 「1인 (vs AI)」 → 사람(0번) + AI(1번), AI 난이도 easy·normal·hard
     - AI 차례: 보석 받기(10개 초과 반납 포함) · 카드 구매 · 예약(황금) · 귀족 방문을
       모두 규칙대로 수행하고, 보드에 강조 + 한 줄 요약 후 「내 차례 시작 ➜」 대기
     - 쉬움: 규칙상 합리적인 상위 후보(topK)에서 랜덤 · 보통: 표준 휴리스틱 ·
       어려움: 상대 견제(예약·구매 선점·보석 묶기) + 최소 턴 승점 최적화(후반 승점 가중)
     ══════════════════════════════════════════════════════════════════ */
  var AI_LV = {
    easy:   { key: 'easy',   label: '쉬움',   desc: '가끔 실수해요 · 처음 해 보는 사람용',   pointW: 100, bonusW: 34, goldW: 10, denyBuy: 0,    denyRes: 0,    potW: 0.07, resW: 0.09, deckW: 0.035, noblePW: 0.4, topK: 5, noise: 95, winB: 350 },
    normal: { key: 'normal', label: '보통',   desc: '보너스 할인 · 점수 흐름을 충실히 챙겨요', pointW: 100, bonusW: 36, goldW: 16, denyBuy: 0.12, denyRes: 0.2,  potW: 0.11, resW: 0.125, deckW: 0.04, noblePW: 1.0, topK: 1, noise: 0,  winB: 650 },
    hard:   { key: 'hard',   label: '어려움', desc: '상대 견제 · 최소 턴으로 승점을 노려요',   pointW: 100, bonusW: 30, goldW: 16, denyBuy: 0.2,  denyRes: 0.3,  potW: 0.14, resW: 0.16,  deckW: 0.04, noblePW: 1.6, topK: 1, noise: 0,  winB: 1000 }
  };
  function isAISeat(i) { return !!(S && S.vsAI && i === 1); }
  function aiTokCopy(t) { return { white: t.white, blue: t.blue, green: t.green, red: t.red, black: t.black, gold: t.gold }; }
  function aiTokTotal(t) { var s = 0; ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) { s += t[c] || 0; }); return s; }
  function aiBonusOfCards(cards) { var b = { white: 0, blue: 0, green: 0, red: 0, black: 0 }; cards.forEach(function (id) { if (CARDS[id]) b[CARDS[id].bonus]++; }); return b; }
  /* 이 카드를 지금 사려면 보석이 몇 개 부족한가 (황금은 아무 색 대신) */
  function aiShortfall(card, bonus, tok) {
    var short = 0;
    GEMS.forEach(function (c) { var need = Math.max(0, card.cost[c] - bonus[c]); if ((tok[c] || 0) < need) short += need - tok[c]; });
    return Math.max(0, short - (tok.gold || 0));
  }

  function aiBuildCtx(seat) {
    var lv = AI_LV[S.aiLevel] || AI_LV.normal;
    var p = S.players[seat];
    var openCards = [], reserved = [];
    [1, 2, 3].forEach(function (l) { for (var i = 0; i < 4; i++) { var id = S.open[l][i]; if (id && CARDS[id]) openCards.push({ tier: l, idx: i, id: id, card: CARDS[id] }); } });
    p.reserved.forEach(function (id, i) { if (CARDS[id]) reserved.push({ idx: i, id: id, card: CARDS[id] }); });
    /* 보석 색 수요: 공개 카드·내 예약 카드 비용 + 미방문 귀족 요구 */
    var demand = { white: 0, blue: 0, green: 0, red: 0, black: 0 };
    function addDemand(card, w) { GEMS.forEach(function (c) { if (card.cost[c] > 0) demand[c] += Math.min(3, card.cost[c]) * w; }); }
    openCards.forEach(function (o) { addDemand(o.card, 0.55); });
    reserved.forEach(function (r) { addDemand(r.card, 0.5); });
    var nobles = unownedNobles();
    nobles.forEach(function (nid) { var n = nobleById(nid); GEMS.forEach(function (c) { if (n.req[c] > 0) demand[c] += n.req[c] * 0.8; }); });
    var bw = {};
    GEMS.forEach(function (c) { bw[c] = lv.bonusW + Math.min(22, 2.0 * demand[c]); });
    var curBonus = bonusOf(p);
    var nobleFit = { white: 0, blue: 0, green: 0, red: 0, black: 0 };
    nobles.forEach(function (nid) {
      var n = nobleById(nid), tot = 0;
      GEMS.forEach(function (c) { tot += n.req[c]; });
      if (!tot) return;
      GEMS.forEach(function (c) { if (n.req[c] > curBonus[c]) nobleFit[c] += 24 * (n.req[c] - curBonus[c]) / tot; });
    });
    function valOf(card) { return card.pv * lv.pointW + bw[card.bonus] + nobleFit[card.bonus]; }
    /* 귀족 진행 가치: 지금 이 색 카드를 사면 남은 귀족 조건을 한 장 줄인다 → 300/남은 장수 */
    var nobleGain = { white: 0, blue: 0, green: 0, red: 0, black: 0 };
    nobles.forEach(function (nid) {
      var n = nobleById(nid), miss = 0, cols = [];
      GEMS.forEach(function (c) { var m = Math.max(0, n.req[c] - curBonus[c]); if (m > 0) { miss += m; cols.push(c); } });
      if (miss > 0) cols.forEach(function (c) { nobleGain[c] += 300 / miss; });
    });
    var cardVal = {};
    openCards.forEach(function (o) { cardVal[o.id] = valOf(o.card); });
    reserved.forEach(function (r) { cardVal[r.id] = valOf(r.card); });
    /* 덱 맨 위(뒷면) 카드의 단계별 기대값 — 카드 순서를 몰래 보지 않기 위해 단계 평균만 쓴다 */
    var tierAvg = {};
    [1, 2, 3].forEach(function (l) {
      var ids = Object.keys(CARDS).filter(function (id) { return CARDS[id].lvl === l; });
      var sum = 0; ids.forEach(function (id) { sum += valOf(CARDS[id]); });
      tierAvg[l] = ids.length ? sum / ids.length : 0;
    });
    var aiScore = scoreOf(p), oppScore = 0;
    S.players.forEach(function (pl, i) { if (i !== seat) oppScore = Math.max(oppScore, scoreOf(pl)); });
    var deckLeft = S.decks[1].length + S.decks[2].length + S.decks[3].length;
    var urgency = (aiScore >= 9 || oppScore >= 10 || deckLeft < 16);
    return { seat: seat, lv: lv, p: p, openCards: openCards, reserved: reserved, nobles: nobles, bw: bw, cardVal: cardVal, tierAvg: tierAvg,
             nobleGain: nobleGain, curBonus: curBonus, aiScore: aiScore, oppScore: oppScore, urgency: urgency };
  }

  /* 결과 상태의 가치: 즉시 점수 + 보너스 엔진 + 다음 카드까지의 거리(잠재력) */
  function aiSimValue(sim, ctx, removed) {
    var lv = ctx.lv;
    var b = aiBonusOfCards(sim.cards);
    var sc = sim.nobles.length * 3;
    sim.cards.forEach(function (id) { if (CARDS[id]) sc += CARDS[id].pv; });
    var E = 0;
    GEMS.forEach(function (c) { E += b[c] * ctx.bw[c]; });
    var pot = 0;
    ctx.openCards.forEach(function (o) {
      if (removed && removed[o.tier + '-' + o.idx]) return;
      pot += ctx.cardVal[o.id] * lv.potW * Math.pow(0.62, aiShortfall(o.card, b, sim.tokens));
    });
    sim.reserved.forEach(function (id) {
      if (!CARDS[id]) return;
      pot += ctx.cardVal[id] * lv.resW * Math.pow(0.62, aiShortfall(CARDS[id], b, sim.tokens));
    });
    var v;
    if (ctx.urgency) v = sc * lv.pointW * 1.12 + E * 0.92 + pot * 0.82;   /* 후반: 엔진보다 승점 전환 */
    else v = sc * lv.pointW + E + pot;
    if (sc >= 15 && ctx.aiScore < 15) v += lv.winB;
    return v;
  }

  /* 보석 반납 우선순위: 토큰 1개를 버리는 순간의 '실제 쓰임'이 작은 색부터, 황금은 맨 마지막.
     (보유량이 그 카드의 필요량을 넘으면 남는 토큰이라 가치 0 — 새로 받아서 덜 필요한 색이 먼저 버려진다) */
  function aiTokenUtility(ctx, bonus, tok) {
    var u = { white: 0.6, blue: 0.6, green: 0.6, red: 0.6, black: 0.6, gold: 1e9 };
    function add(card, val, w) {
      var near = Math.pow(0.62, aiShortfall(card, bonus, tok));
      GEMS.forEach(function (c) {
        var need = Math.max(0, card.cost[c] - bonus[c]);
        if (need > 0 && (tok[c] || 0) > 0 && (tok[c] || 0) <= need) u[c] += val * w * near;
      });
    }
    ctx.openCards.forEach(function (o) { add(o.card, ctx.cardVal[o.id], 1); });
    ctx.reserved.forEach(function (r) { add(r.card, ctx.cardVal[r.id], 1.1); });
    return u;
  }
  function aiTrimTokens(tok, ctx, sim) {
    var b = aiBonusOfCards(sim.cards);
    var dropped = {};
    var over = aiTokTotal(tok) - 10;
    while (over > 0) {
      var u = aiTokenUtility(ctx, b, tok);
      var pick = null, low = Infinity;
      ['white', 'blue', 'green', 'red', 'black', 'gold'].forEach(function (c) { if ((tok[c] || 0) > 0 && u[c] < low) { low = u[c]; pick = c; } });
      if (!pick) break;
      tok[pick]--; dropped[pick] = (dropped[pick] || 0) + 1; over--;
    }
    return dropped;
  }

  /* 조건을 채운 귀족 중 하나 — 어려움은 상대가 더 노리는(남은 조건이 적은) 귀족을 먼저 가져온다 */
  function aiPickNoble(list, seat) {
    if (!list.length) return null;
    var lvKey = (AI_LV[S.aiLevel] || AI_LV.normal).key;
    if (lvKey !== 'hard' || list.length === 1) return list[0];
    var opp = null;
    S.players.forEach(function (pl, i) { if (i !== seat) opp = pl; });
    var ob = opp ? bonusOf(opp) : null;
    var best = list[0], bestD = Infinity;
    list.forEach(function (nid) {
      var n = nobleById(nid), d = 0;
      if (ob) GEMS.forEach(function (c) { d += Math.max(0, n.req[c] - ob[c]); });
      if (d < bestD) { bestD = d; best = nid; }
    });
    return best;
  }
  function aiQualNobles(sim) {
    var b = aiBonusOfCards(sim.cards);
    return unownedNobles().filter(function (nid) {
      var n = nobleById(nid);
      for (var i = 0; i < GEMS.length; i++) if (b[GEMS[i]] < n.req[GEMS[i]]) return false;
      return true;
    });
  }

  function aiGenCandidates(ctx) {
    var p = ctx.p, cands = [];
    ctx.openCards.forEach(function (o) {
      var pay = canPay(p, o.card);
      if (pay.ok) cands.push({ type: 'buy', where: 'open', tier: o.tier, idx: o.idx, id: o.id, card: o.card, pay: pay });
    });
    p.reserved.forEach(function (id, idx) {
      var card = CARDS[id]; if (!card) return;
      var pay = canPay(p, card);
      if (pay.ok) cands.push({ type: 'buy', where: 'reserved', idx: idx, id: id, card: card, pay: pay });
    });
    if (p.reserved.length < 3) {
      ctx.openCards.forEach(function (o) { cands.push({ type: 'reserve', where: 'open', tier: o.tier, idx: o.idx, id: o.id, card: o.card }); });
      [1, 2, 3].forEach(function (t) { if (S.decks[t] && S.decks[t].length) cands.push({ type: 'reserveDeck', tier: t }); });
    }
    var avail = GEMS.filter(function (c) { return S.bank[c] >= 1; });
    var need = Math.min(3, avail.length);
    if (need >= 1) {
      (function rec(start, cur) {
        if (cur.length === need) { var picks = {}; cur.forEach(function (c) { picks[c] = 1; }); cands.push({ type: 'take', picks: picks }); return; }
        for (var i = start; i < avail.length; i++) { cur.push(avail[i]); rec(i + 1, cur); cur.pop(); }
      })(0, []);
    }
    GEMS.forEach(function (c) { if (S.bank[c] >= 4) { var pk = {}; pk[c] = 2; cands.push({ type: 'take', picks: pk, double: true }); } });
    return cands;
  }

  function aiScoreCand(cand, ctx) {
    var lv = ctx.lv, p = ctx.p, seat = ctx.seat;
    var sim = { tokens: aiTokCopy(p.tokens), cards: p.cards.slice(), reserved: p.reserved.slice(), nobles: p.nobles.slice() };
    var removed = {}, extra = 0;
    var opp = null;
    S.players.forEach(function (pl, i) { if (i !== seat) opp = pl; });
    if (cand.type === 'buy') {
      var pay = cand.pay, card = cand.card;
      GEMS.forEach(function (c) { sim.tokens[c] -= pay[c]; });
      sim.tokens.gold -= pay.gold;
      if (cand.where === 'open') removed[cand.tier + '-' + cand.idx] = 1; else sim.reserved.splice(cand.idx, 1);
      sim.cards.push(cand.id);
      extra -= pay.gold * lv.goldW;   /* 황금은 아껴 쓴다 */
      extra += lv.noblePW * ctx.nobleGain[card.bonus];   /* 귀족 조건에 맞는 보너스 색이면 진행 보너스 */
      if (opp && lv.denyBuy > 0 && canPay(opp, card).ok) extra += ctx.cardVal[cand.id] * lv.denyBuy;   /* 상대가 살 수 있던 카드 선점 */
    } else if (cand.type === 'reserve' || cand.type === 'reserveDeck') {
      if (cand.type === 'reserve') {
        removed[cand.tier + '-' + cand.idx] = 1;
        sim.reserved.push(cand.id);
        if (opp && lv.denyRes > 0 && canPay(opp, cand.card).ok) extra += ctx.cardVal[cand.id] * lv.denyRes;   /* 어려움: 상대 핵심 카드 예약 견제 */
      }
      if (S.bank.gold > 0) sim.tokens.gold += 1;
      extra -= sim.reserved.length * 14;
    } else if (cand.type === 'take') {
      GEMS.forEach(function (c) { sim.tokens[c] += (cand.picks[c] || 0); });
      cand.trimmed = aiTrimTokens(sim.tokens, ctx, sim);
      if (opp && lv.denyRes > 0) {   /* 어려움: 상대가 노리는 색이 공급처에서 마르면 보너스 */
        var ob = bonusOf(opp);
        GEMS.forEach(function (c) {
          var n = cand.picks[c] || 0;
          if (n && S.bank[c] - n <= 0) {
            var need2 = 0;
            ctx.openCards.concat(ctx.reserved).forEach(function (o) { if (o.card.cost[c] > ob[c]) need2++; });
            if (need2) extra += 10 * Math.min(need2, 3) * lv.denyRes;
          }
        });
      }
    }
    /* 귀족 방문(한 차례 최대 1명) */
    var qual = aiQualNobles(sim);
    var nobleId = null;
    if (qual.length) { nobleId = aiPickNoble(qual, seat); sim.nobles.push(nobleId); }
    var v = aiSimValue(sim, ctx, removed);
    if (cand.type === 'reserveDeck') v += ctx.tierAvg[cand.tier] * lv.deckW;
    v += extra;
    cand.value = v; cand.nobleId = nobleId;
  }

  function aiChoosePlan(seat) {
    var ctx = aiBuildCtx(seat);
    var cands = aiGenCandidates(ctx);
    if (!cands.length) return null;
    cands.forEach(function (c) { aiScoreCand(c, ctx); });
    var lv = ctx.lv;
    if (lv.noise > 0) cands.forEach(function (c) { c.value += (Math.random() * 2 - 1) * lv.noise; });
    cands.sort(function (a, b) { return b.value - a.value; });
    var topK = Math.min(lv.topK || 1, cands.length);
    var pick = cands[Math.floor(Math.random() * topK)];
    pick.ctx = ctx;
    return pick;
  }

  /* 10개 한도 반납을 실제 상태에 적용 */
  function aiForceTrimForReal(p) {
    var ctx = aiBuildCtx(S.cur);
    var sim = { cards: p.cards, reserved: p.reserved };
    var dropped = aiTrimTokens(p.tokens, ctx, sim);
    for (var c in dropped) { if (dropped[c]) S.bank[c] += dropped[c]; }
    return dropped;
  }

  function aiApplyPlan(seat, plan) {
    var p = S.players[seat];
    var res = { seat: seat, type: plan.type, picks: null, discarded: null, nobleId: null, scoreGain: 0, pv: 0, cardId: null, bonus: null, where: null, tier: null, idx: null, goldUsed: 0, gotGold: false, resIdx: null };
    var parts = [];
    if (plan.type === 'buy') {
      var card = plan.card;
      var pay = canPay(p, card);
      GEMS.forEach(function (c) { p.tokens[c] -= pay[c]; S.bank[c] += pay[c]; });
      p.tokens.gold -= pay.gold; S.bank.gold += pay.gold;
      if (plan.where === 'open') S.open[plan.tier][plan.idx] = drawDeck(plan.tier);
      else p.reserved.splice(plan.idx, 1);
      p.cards.push(plan.id);
      res.cardId = plan.id; res.bonus = card.bonus; res.pv = card.pv; res.where = plan.where; res.tier = plan.tier; res.idx = plan.idx; res.goldUsed = pay.gold;
      res.scoreGain += card.pv;
      parts.push('AI가 ' + card.lvl + '단계 ' + GEM_KO[card.bonus] + ' 카드를 구매했어요' + (plan.where === 'reserved' ? ' (예약해 둔 카드)' : '') + ' — +' + card.pv + '점' + (pay.gold ? ' · 황금 ' + pay.gold + '개 사용' : ''));
    } else if (plan.type === 'reserve' || plan.type === 'reserveDeck') {
      var rid;
      if (plan.type === 'reserve') { rid = S.open[plan.tier][plan.idx]; S.open[plan.tier][plan.idx] = drawDeck(plan.tier); }
      else rid = drawDeck(plan.tier);
      if (rid) {
        p.reserved.push(rid);
        res.resIdx = p.reserved.length - 1;
        res.cardId = rid; res.tier = plan.tier; res.idx = plan.idx;
        if (S.bank.gold > 0) { S.bank.gold--; p.tokens.gold++; res.gotGold = true; }
        var rc = CARDS[rid];
        if (plan.type === 'reserve') parts.push('AI가 ' + rc.lvl + '단계 ' + GEM_KO[rc.bonus] + ' 카드를 예약' + (res.gotGold ? '하고 황금 보석 1개를 받았어요' : '했어요 (황금 소진)'));
        else parts.push('AI가 ' + plan.tier + '단계 덱 맨 위 카드를 예약' + (res.gotGold ? '하고 황금 보석 1개를 받았어요' : '했어요'));
      }
      res.where = plan.type === 'reserve' ? 'open' : 'deck';
    } else if (plan.type === 'take') {
      res.picks = {};
      var names = [];
      GEMS.forEach(function (c) { var n = plan.picks[c] || 0; if (n) { S.bank[c] -= n; p.tokens[c] += n; res.picks[c] = n; names.push(GEM_KO[c] + (n > 1 ? ' ' + n + '개' : '')); } });
      if (plan.double) parts.push('AI가 ' + names[0] + ' 2개를 받았어요');
      else parts.push('AI가 ' + names.join(' · ') + '를 받았어요');
    }
    /* 보석 10개 한도 */
    if (totalTokens(p) > 10) {
      var dropped = aiForceTrimForReal(p);
      res.discarded = dropped;
      var dsum = 0, dnames = [];
      for (var dc in dropped) { if (dropped[dc]) { dsum += dropped[dc]; dnames.push(GEM_KO[dc] + ' ' + dropped[dc]); } }
      if (dsum) parts.push('보석 10개 한도에 맞춰 ' + dnames.join(' · ') + ' 반납');
    }
    /* 귀족 방문 */
    if (plan.type === 'buy' || plan.type === 'take' || plan.type === 'reserve' || plan.type === 'reserveDeck') {
      var qual = unownedNobles().filter(function (nid) { return nobleQual(p, nobleById(nid)); });
      if (qual.length) {
        res.nobleId = (plan.nobleId && qual.indexOf(plan.nobleId) >= 0) ? plan.nobleId : aiPickNoble(qual, seat);
        grantNoble(res.nobleId);
        res.scoreGain += 3;
        parts.push('👑 귀족 방문 +3점');
      }
    }
    res.summary = parts.join(' · ');
    return res;
  }

  /* AI 차례 실행: 행동 하나 → 결과를 S.aiResult에 담고 aiWait에서 대기 */
  function aiPlayTurn() {
    if (!S || S.screen !== 'play' || !isAISeat(S.cur)) return;
    var seat = S.cur;
    var plan = aiChoosePlan(seat);
    var res;
    if (!plan) {
      res = { seat: seat, type: 'pass', summary: 'AI가 할 수 있는 행동이 없어 차례를 넘겨요' };
    } else {
      res = aiApplyPlan(seat, plan);
      var p = S.players[seat];
      if (S.endTrigger === null && scoreOf(p) >= 15) {
        S.endTrigger = seat;
        res.endTriggered = true;
        res.summary += ' · 🏆 15점 달성! 마지막 라운드예요';
      }
    }
    S.aiResult = res;
    S.stage = 'aiWait';
    S.sel = null; S.pending = null; S.nobleChoices = null; S.visit = null; S.visitReturn = null; S.endNotice = null;
    S.msg = res.summary;
    save(); render();
  }
  /* 「내 차례 시작 ➜」 — AI 차례를 닫고 사람 차례로 넘긴다 */
  function aiConfirm() {
    if (!S || S.stage !== 'aiWait') return;
    S.aiResult = null;
    S.stage = 'end';
    endTurn();
  }

  /* 자가 대전(검증용 순수 로직 — 화면 미사용): levels = [0번 난이도, 1번 난이도, ...] */
  function aiSelfPlay(levels, seed, verbose) {
    var savedS = S, savedLv = S && S.aiLevel;
    var n = levels.length;
    var preRules = [0, 1, 2, 3].map(function () { return defaultRules(); });
    var preColors = PLAYER_PALETTE.slice(0, 4);
    var names = levels.map(function (lv, i) { return 'P' + (i + 1) + '-' + (AI_LV[lv] ? AI_LV[lv].label : lv); });
    var rnd = makeRng(seed || 1);
    S = buildPlayState(n, names, seed, preRules, preColors, rnd, false, levels[0]);
    var guard = 0, actionLog = [];
    function endT() {
      var next = (S.cur + 1) % S.n;
      if (S.endTrigger !== null && S.cur === lastOfRound()) { computeRank(); S.stage = 'over'; return; }
      S.cur = next; S.stage = 'action'; S.pending = null; S.sel = null; S.nobleChoices = null; S.visit = null; S.endNotice = null; S.turn++;
    }
    while (S.stage !== 'over' && guard++ < 600) {
      var seat = S.cur;
      S.aiLevel = levels[seat] || 'normal';
      var plan = aiChoosePlan(seat);
      if (!plan) { actionLog.push({ t: S.turn, seat: seat, type: 'pass' }); S.stage = 'end'; endT(); continue; }
      var vr = null;
      if (verbose) {
        var vctx = aiBuildCtx(seat), vc = aiGenCandidates(vctx);
        vc.forEach(function (c) { aiScoreCand(c, vctx); });
        vc.sort(function (a, b) { return b.value - a.value; });
        vr = vc.slice(0, 5).map(function (c) { return c.type + (c.where ? ':' + c.where : '') + (c.picks ? ':' + Object.keys(c.picks).map(function (k) { return k[0] + c.picks[k]; }).join('') : '') + (c.card ? ':' + c.card.lvl + '/' + c.card.bonus + '/' + c.card.pv + 'pv' : '') + '=' + Math.round(c.value); });
      }
      var res = aiApplyPlan(seat, plan);
      actionLog.push({ t: S.turn, seat: seat, type: res.type, where: res.where, tier: res.tier, pv: res.pv, noble: !!res.nobleId, picks: res.picks, discard: res.discarded, top: vr, chosen: plan.type + (plan.where ? ':' + plan.where : '') + (plan.card ? ':' + plan.card.lvl + '/' + plan.card.bonus : '') });
      if (S.endTrigger === null && scoreOf(S.players[seat]) >= 15) S.endTrigger = seat;
      S.stage = 'end';
      endT();
    }
    if (!S.rank) computeRank();   /* 교착(양쪽 10개 보유·공급원 마름)으로 guard에 걸린 판도 순위는 남긴다 */
    var out = {
      levels: levels, seed: seed, turns: S.turn, stalled: (S.stage !== 'over'),
      players: S.players.map(function (p, i) { return { seat: i, name: p.name, score: scoreOf(p), cards: p.cards.length, nobles: p.nobles.length, reservedLeft: p.reserved.length, tokens: totalTokens(p) }; }),
      rank: S.rank, actions: actionLog
    };
    S = savedS; if (savedS) S.aiLevel = savedLv;
    return out;
  }

  /* ================= 이벤트 ================= */
  function closeHelperPop() {
    helperOpen = false;
    var pop = els && els.root && els.root.querySelector('.sp-hpop');
    if (pop) pop.remove();
    var hb = els && els.root && els.root.querySelector('.sp-hsum');
    if (hb) { hb.setAttribute('aria-expanded', 'false'); if (hb.focus) { try { hb.focus(); } catch (e) { } } }
  }
  function onClick(e) {
    var el = e.target.closest('[data-act]');
    var act = (el && !el.disabled) ? el.getAttribute('data-act') : null;
    /* v2.4: 도우미 팝오버 바깥을 누르면 닫는다 (다른 버튼 동작은 그대로 진행) */
    if (helperOpen && act !== 'helperPop' && act !== 'hpop' && act !== 'hall') {
      var inPop = e.target.closest && (e.target.closest('.sp-hpop') || e.target.closest('.sp-hsum'));
      if (!inPop) closeHelperPop();
    }
    if (!el || el.disabled) {
      /* 팔레트 바깥을 누르면 색 팔레트만 닫는다(재렌더 없이 — 이름 입력 포커스 유지) */
      if (S && S.screen === 'setup' && S.paletteP != null && !(e.target.closest && e.target.closest('.sp-palette'))) {
        S.paletteP = null;
        var pe = els && els.root && els.root.querySelector('.sp-palette');
        if (pe) pe.remove();
      }
      return;
    }
    if (act === 'helperPop') { helperOpen = !helperOpen; render(); return; }
    if (act === 'hpop') {
      if (!S || S.screen !== 'play') return;
      var hp = parseInt(el.getAttribute('data-p'), 10), hk = el.getAttribute('data-k');
      var hpl = S.players[hp]; if (!hpl || RULE_KEYS.indexOf(hk) < 0) return;
      var hr = playPlayerRules(hp);
      hr[hk] = !(hr[hk] !== false);
      hpl.rules = hr; S.playerRules[hp] = hr; S.rules = playPlayerRules(0);
      save(); render(); return;
    }
    if (act === 'hall') {
      if (!S || S.screen !== 'play') return;
      var hv = el.getAttribute('data-v') === '1';
      var hn = (S.n && S.players) ? Math.min(S.n, S.players.length) : S.players.length;
      S.players.forEach(function (pl, hi) {
        if (hi >= hn) return;
        var hr2 = playPlayerRules(hi);
        RULE_KEYS.forEach(function (k) { hr2[k] = hv; });
        pl.rules = hr2; S.playerRules[hi] = hr2;
      });
      S.rules = playPlayerRules(0);
      save(); render(); return;
    }
    if (act === 'home') { helperOpen = false; if (els.opts && typeof els.opts.onHome === 'function') els.opts.onHome(); return; }
    if (act === 'manual') { if (els.opts && typeof els.opts.openManual === 'function') els.opts.openManual(); return; }
    if (act === 'newgame') { helperOpen = false; newGame(); return; }
    if (S && S.screen === 'setup' && S.paletteP != null && act !== 'palette' && act !== 'pickColor') S.paletteP = null;
    if (act === 'setN') { S.n = parseInt(el.getAttribute('data-n'), 10); render(); return; }
    if (act === 'aiLevel') { var alv = el.getAttribute('data-lv'); if (AI_LV[alv]) { S.aiLevel = alv; render(); } return; }   /* v2.8 — AI 난이도 */
    if (act === 'palette') {
      var pp = parseInt(el.getAttribute('data-p'), 10);
      S.paletteP = (S.paletteP === pp) ? null : pp;
      render(); return;
    }
    if (act === 'pickColor') {
      if (!S.colors) S.colors = PLAYER_PALETTE.slice(0, 4);
      var ci = parseInt(el.getAttribute('data-p'), 10), cc = el.getAttribute('data-c');
      var prevC = setupColorAt(ci), other = -1;
      /* v2.8.1 — 1인 vs AI: 사람이 AI 색을 고르면 AI는 남는 다른 색으로 자동 교체 */
      if (S.n === 1 && ci === 0 && cc === S.colors[1]) {
        S.colors[0] = cc;
        S.colors[1] = pickFreeAIColor(cc, prevC);
        S.paletteP = null;
        render(); return;
      }
      for (var cj = 0; cj < 4; cj++) { if (cj !== ci && S.colors[cj] === cc) { other = cj; break; } }
      S.colors[ci] = cc;
      if (other >= 0) S.colors[other] = prevC;   /* 중복 색은 자동 맞교환 */
      S.paletteP = null;
      render(); return;
    }
    if (act === 'popt') {
      var pi = parseInt(el.getAttribute('data-p'), 10), pk = el.getAttribute('data-k');
      if (!S.playerRules) S.playerRules = [defaultRules(), defaultRules(), defaultRules(), defaultRules()];
      var pr = normRules(S.playerRules[pi]);
      if (RULE_KEYS.indexOf(pk) >= 0) pr[pk] = !(pr[pk] !== false);
      S.playerRules[pi] = pr;
      render(); return;
    }
    if (act === 'gopt') {
      /* 전체 적용: 일부 → 전체 ON → 전체 OFF 순환 */
      var gk = el.getAttribute('data-k');
      if (RULE_KEYS.indexOf(gk) < 0) return;
      if (!S.playerRules) S.playerRules = [defaultRules(), defaultRules(), defaultRules(), defaultRules()];
      var allOn = true, gi;
      for (gi = 0; gi < S.n; gi++) { if (normRules(S.playerRules[gi])[gk] === false) allOn = false; }
      for (gi = 0; gi < S.n; gi++) { var gr = normRules(S.playerRules[gi]); gr[gk] = !allOn; S.playerRules[gi] = gr; }
      render(); return;
    }
    if (act === 'start') { S.paletteP = null; clearSaved(); startGame(S.n, S.names.slice(0, S.n), (Date.now() % 2147483647)); return; }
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
    if (act === 'claimNoble') { claimNoble(el.getAttribute('data-nid')); return; }
    if (act === 'nobleOk') { confirmNobleVisit(); return; }
    if (act === 'viewPlayer') {
      if (S.stage === 'over') { S.viewP = parseInt(el.getAttribute('data-pi'), 10); render(); }
      return;
    }
    if (act === 'endTurn') { endTurn(); return; }
    if (act === 'aiDone') { aiConfirm(); return; }   /* v2.8 — 「내 차례 시작 ➜」 */
    if (act === 'endNoticeOk') { confirmEndNotice(); return; }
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
    '<li>보석 6종: 다이아몬드(흰색)·사파이어(파랑)·에메랄드(초록)·루비(빨강)·오닉스(검정) 각 7개, 황금(노랑) 5개</li>' +
    '<li>개발 카드 90장: 1단계 40장 · 2단계 30장 · 3단계 20장</li>' +
    '<li>귀족 타일 10장 (모두 3점)</li></ul>' +
    '<h3>세팅 — 인원별 보석·귀족 수</h3>' +
    '<table><tr><th>인원</th><th>보석(색별)</th><th>황금</th><th>공개 귀족</th><th>카드 공개</th></tr>' +
    '<tr><td>2명</td><td>4개</td><td>5개</td><td>3장</td><td>1·2·3단계 각 4장</td></tr>' +
    '<tr><td>3명</td><td>5개</td><td>5개</td><td>4장</td><td>1·2·3단계 각 4장</td></tr>' +
    '<tr><td>4명</td><td>7개</td><td>5개</td><td>5장</td><td>1·2·3단계 각 4장</td></tr></table>' +
    '<p>2·3명일 때 뺀 보석은 상자에 넣어 두고 귀족 타일도 공개한 장 외에는 상자에 넣습니다. 카드는 단계별로 섞어 덱을 만들고, 각 단계 덱에서 4장씩 펼쳐 놓습니다.</p>' +
    '<h3>1인 (vs AI) 모드</h3><p>사람 1명과 AI 1명이 <b>2명 규칙</b>(보석 색별 4개 · 귀족 3장)으로 겨룹니다. AI 난이도는 <b>쉬움 · 보통 · 어려움</b> 중 고르고, AI가 보석을 받거나 카드를 사고/예약하면 보드에 강조와 함께 한 줄 요약이 보입니다. <b>내 차례 시작 ➜</b>를 누르면 내 차례가 돼요. AI는 기기 안에서만 도는 오프라인 규칙 판단이라 인터넷 연결이 필요 없어요.</p>' +
    '<h3>차례에 할 수 있는 일 — 아래 중 정확히 1가지</h3><ol>' +
    '<li><b>보석 받기</b>: 서로 다른 색 보석 3개를 가져옵니다. (공급처에 남은 색이 3색보다 적으면 남은 만큼만 가져옵니다.) 황금 보석은 이 방법으로 가져올 수 없습니다.</li>' +
    '<li><b>같은 색 2개 받기</b>: 공급처에 그 색 보석이 <b>4개 이상</b> 있을 때만 같은 색 보석 2개를 가져옵니다. 황금은 불가.</li>' +
    '<li><b>카드 예약 + 황금 1개</b>: 테이블에 펼쳐진 카드 1장(또는 덱 맨 위의 뒷면 카드 1장)을 손으로 가져와 보관하고, 황금 보석 1개를 받습니다. 예약 카드는 <b>최대 3장</b>까지이며 본인만 구매할 수 있습니다. 황금 보석이 없으면 예약만 합니다.</li>' +
    '<li><b>개발 카드 구매</b>: 펼쳐진 카드 또는 내 예약 카드 1장을 구매합니다. 비용은 카드 왼쪽 아래에 적힌 보석 수만큼이며, 내가 가진 <b>보너스</b>만큼 그 색 보석을 냅니다. 황금 보석은 어떤 색 대신 쓸 수 있고 여러 개 써도 됩니다.</li></ol>' +
    '<h3>보너스</h3><p>구매한 카드의 오른쪽 위 보석이 <b>영구 보너스</b>가 됩니다. 각 보너스는 그 색 보석 1개와 같은 가치로, 앞으로 살 카드의 비용을 줄여 줍니다. 보너스는 없어지지 않습니다. 보너스가 비용보다 많아도 차액을 돌려받지는 않습니다.</p>' +
    '<h3>보석 보유 한도</h3><p>차례가 끝날 때 손에 든 보석은 <b>황금을 포함해 10개까지</b>만 가질 수 있습니다. 넘으면 초과분을 공급처에 돌려놓습니다. (차례 중간에는 10개를 넘어도 됩니다.) 이 앱에서는 보석을 받을 때 딱 10개가 되면 <b>‘여기까지 받기’</b>, 10개를 넘으면 <b>‘여기까지 받기’</b>(한도까지)와 <b>‘넘치게 받고 반납’</b>(받은 뒤 반납) 중 골라서 할 수 있어요.</p>' +
    '<h3>귀족 방문</h3><p>차례가 끝날 때 내가 보유한 <b>보너스</b>가 귀족 타일의 조건을 모두 충족하면 귀족이 반드시 방문합니다(거절 불가). 한 차례에 귀족은 <b>한 명만</b> 방문하며, 여러 명이 조건을 충족하면 그중 하나를 고릅니다. <b>고르지 않은(또는 방문하지 않은) 나머지 귀족은 테이블에 그대로 남아</b> 다음 차례나 다른 플레이어를 노릴 수 있습니다. 귀족은 <b>3점</b>이고, 귀족이 방문해도 다음 차례가 아니라 <b>그 차례의 끝</b>에 처리합니다.</p>' +
    '<h3>게임 종료·승리</h3><p>누군가 <b>15점 이상</b>이 되면 게임 종료가 예고됩니다. 이미 시작된 라운드를 모든 플레이어가 같은 횟수의 차례를 마칠 때까지 계속한 뒤 게임이 끝납니다. 점수가 가장 높은 사람이 승리하고, <b>동점이면 구매한 개발 카드 수가 적은 사람</b>이 승리합니다.</p>' +
    '<div class="note">이 앱은 실물 덱(1단계 40·2단계 30·3단계 20장, 귀족 10종)을 그대로 반영했습니다. 화면에서 카드를 누르면 구매/예약을 고를 수 있고, 보석 칸을 누르면 받을 보석을 고릅니다. 모든 상황에서 <b>↩ 되돌리기</b>가 가능해요.</div>';

  /* ================= 마운트 ================= */
  function mount(container, opts) {
    injectCss();
    container.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'bg-sp-root';
    container.appendChild(root);
    els = { root: root, opts: opts || {} };
    helperOpen = false;
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    /* 진행 중인 게임은 홈 → 재진입 · 새로고침 후에도 설정 화면 없이 바로 복원한다.
       설정 화면은 헤더 '새 게임' 버튼(clearSaved)이나 게임 시작 때만 나온다. */
    if (!S || S.screen === undefined) {
      var savedPlay = loadSaved();
      S = savedPlay || blankState();
    } else if (S.screen === 'setup') {
      var savedPlay2 = loadSaved();
      if (savedPlay2) { S = savedPlay2; S.history = S.history || []; }
    }
    migrateState(S);
    preloadNobleArt();
    preloadCardArt();
    render();
    return {
      getState: function () { return S; },
      setState: function (st) { S = migrateState(st); S.history = S.history || []; render(); },
      controller: { startGame: startGame, render: render }
    };
  }
  function newGame() {
    helperOpen = false;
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
      CARDS: CARDS, NOBLES: NOBLES, nobleMedallion: nobleMedallion,
      getState: function () { return S; },
      setState: function (st) { S = st; S.history = S.history || []; S.toastMsg = null; if (els && els.root) render(); },
      /* v2.8 — AI 검증용 */
      AI_LV: AI_LV,
      startGame: startGame,
      aiChoosePlan: aiChoosePlan,
      aiApplyPlan: aiApplyPlan,
      aiPlayTurn: aiPlayTurn,
      aiConfirm: aiConfirm,
      selfPlay: aiSelfPlay,
      scoreOf: scoreOf, canPay: canPay, bonusOf: bonusOf
    }
  };
})();
