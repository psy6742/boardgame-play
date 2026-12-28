/* 보드게임 플레이 ⑤ 포켓몬 스플렌더 v2.0 (Splendor Pokémon) — 독립 게임 모듈
 * window.BG_GAMES['pokemon-splendor'] = { title, manual, mount(container,{onHome,openManual}), newGame() }
 * 실물 사진으로 옮긴 카드 90장(1단계 35·2단계 30·3단계 15·희귀 5·전설/환상 5) + 진화 규칙 + 볼 토큰 6종.
 * v2.0: 통일 1줄 헤더 · 따뜻한 카드형 설정(트레이너 타일 선택) · 왼쪽 카드 확대 ·
 *       희귀/전설(환상) 더미 따로 섞어 맨 위 1장만 공개(잡으면 다음 장) · 같은 풀사이즈 카드 디자인 ·
 *       볼 이름 끝에 ‘볼’ · 필요 몬스터볼 확대 · 진화는 카드 보너스로만(토큰 불가) · 내 카드 진화 조건 표시 ·
 *       현재 플레이어 상황판 + 상대 요약 칩 + 트레이너 배지/이름 + 진화 전 카드(뒷면) N장 · 토큰 10개 초과 두 가지 선택.
 * v2.2: 트레이너 배지 B안(새 일러스트 4종 assets/trainers/*.webp) · 실물 토큰을 닮은 몬스터볼 6종 SVG ·
 *       터치 깜빡임 수정(loading=lazy 제거 · decoding=sync · 스프라이트 프리로드) · 최종 화면 상대 전환 viewIdx 수정 ·
 *       설정 화면 리디자인(전체 적용 바 · 플레이어별 포획/마스터볼/진화 ON/OFF · 이름 옆 색 점 팔레트·중복 시 맞교환) ·
 *       매 차례 플레이어별 도우미 표시 적용 · 무한 반짝임 애니메이션 제거.
 * v2.3: 1·2·3단계 덱 뒷면 업그레이드(순수 CSS/SVG 몬스터볼 엠블럼 · 점수 점 · 남은 장수/예약 배지 · 미세 이중 테두리 · 애니메이션 0) ·
 *       마스터볼 사용 카드 위 보라 강조 제거(선택 시 하단 바 알약 + 보라 잡기 버튼에만 표시 · showMaster OFF면 숨김) ·
 *       희귀/전설·환상 덱 표시 톤 통일 · A-2 우측 패널 확대(테이블 722→630px, 우측 패널 430→~522px, 잡은 카드 글씨 확대 8.5px↑) ·
 *       카드 안 세로 여백 축소 + 포켓몬 스프라이트 확대(92→106px) · 홈→재진입·새로고침 시 진행 중 게임 즉시 자동 복원(새 게임 버튼만 초기화).
 * v2.4: 왼쪽 A안(4줄 덱: 전설·환상/희귀 트레이 + 3·2·1단계 · 진화 규칙 칸 삭제 → 보드 500px) + 오른쪽 B안(슬림 공급처 띠 ·
 *       상대 1줄 바 · 토큰+카드 1줄 띠 · 잡은 포켓몬 5열 확대 · 열 내부 세로 스크롤) · 잡은 포켓몬·예약 카드 2안(상단 볼 색 띠) 통일 ·
 *       '1부족/2부족' 부족 힌트 제거 · 진화 OFF면 진화 가능 배지·진화!·✓·강조 테두리·진화 기회 팝업 전면 금지 ·
 *       S.first=0 선 플레이어 금색 왕관 '선' 배지(설정·플레이·최종 결과) · 헤더 도우미 표시 요약 버튼 + 플레이어별 포획/마스터볼/진화
 *       ON/OFF 팝오버(전체 ON/OFF 포함 · 플레이 중 즉시 적용) · 설정 화면 정리(중복 제목 삭제·인원수 왼쪽·홈 옆 몬스터볼 SVG·시작 버튼 300×52) ·
 *       진행 상태 자동 저장(bgplay-pokemon-splendor-v2) 유지 · 무한 애니메이션 0 · loading=lazy 0.
 * v2.5: 토큰 합계 10이 되는 순간 '여기까지 받기' 즉시 표시(>10일 때만 '넘치게 받고 반납' 함께) · 헤더 도우미 표시 아이콘 🧭 통일 ·
 *       공급처 몬스터볼·토큰/카드 띠 확대 · 힐볼(#C2186A)·퀵볼(#c48600) 상단 띠 흰 글씨 통일 ·
 *       자동 진화 팝업 삭제 → 내 잡은 포켓몬 카드 직접 탭 진화(대상 1장 즉시 · 2장 이상 선택 팝업 · 조건/대상 없으면 짧은 토스트 · 차례당 1회) ·
 *       진화 ON은 조건 충족+대상 있음 카드에만 볼 색 테두리(✓·진화! 삭제) · 진화 카드 → 대상 [볼]×N 확대 ·
 *       진화 횟수 '✨진화 N' 표기 + 중복 '진화 전(뒷면) N장' 삭제 · 전설·환상/희귀 뒷면 4줄 통일 + 트레이 배경 칸 삭제.
 * v2.6: 진화 가능 테두리 #00B8A9 청록(3px+옅은 외곽선) · 전설·환상 뒷면 두 줄(전설/환상) · 힐볼 상단 띠 #F6A9C8 베이비핑크+흰 글씨+text-shadow ·
 *       진화 대상 2장 이상은 팝업 대신 보드·예약 카드에 #00B8A9 테두리 + 하단 바 '진화할 ○○ 카드를 눌러 주세요' 직접 탭 선택 ·
 *       플레이어판 B안 통합(토큰/카드 1줄 띠 삭제 → 5열 머리에 토큰 N·카드 N·합 N, 마스터볼 N·토큰 N/10은 헤더 줄 점수 왼쪽) ·
 *       잡은 카드 전설·환상(보라)·희귀(분홍) 알약 배지 · 진화 예정 이름 글씨를 현재 이름 이하로 축소 ·
 *       18점 첫 달성 알림 팝업(플레이어별 남은 차례 + 확인) · 되돌리기 시 팝업 플래그 초기화.
 * v2.8: 진화 강조 #FF6B00 진한 주황(잡은 카드 ready · 진화 대상 evotgt 보드·예약) · 상단 ✨ 진화 도우미 버튼과 색 통일 ·
 *       내 헤더 알약 순서 [볼 N/10] [마스터볼 N] [✨ 진화 N] [점수] · 상대 띠 [볼 · 카드 · ✨ 진화 N · 점수] ·
 *       5열 머리 [볼아이콘 N] [카드 N] · 잡은 포켓몬 각 볼 열은 획득한 순서(idx 오름차순) 그대로 쌓음 ·
 *       오프라인 AI 1인 모드(1인 vs AI · 쉬움/보통/어려움 · 순수 JS 휴리스틱 · 외부 호출 0 · AI 차례 요약 배너 + 내 차례 시작 ➜).
 * v2.8.2: AI 예약으로 마스터볼을 얻으면 마스터볼 알약(.pk-stat.mas) + 공용 마스터볼 공급처도 같은 AI 색 강조 ·
 *       AI 행동 강조 테두리 통일(전부 실선 3px · AI 색 · 점선 삭제) · 진화 시 화면 중앙 팝업(이전→진화 후 이미지·이름·+점수, 확인/탭/5초 자동 닫기 · 유한 애니메이션만).
 * v2.8.3: AI 행동 강조(.ai-hi)를 전부 '한 줄 실선 3px · AI 색' 테두리 하나로 통일(outline·0 0 0 링 제거) ·
 *       진화 팝업을 실제 보드 카드(cardHtml) 디자인 그대로 재구성 — 동그라미 없는 화살표만, +점수·총점 문구 삭제,
 *       진화 성공 타이틀 배지 정돈, 확인 버튼 글씨 정중앙 정렬.
 * v2.8.4: 보유 볼 + 고른 볼 합계가 10개에 닿으면 고른 게 1~2개뿐이어도 '여기까지 받기' 즉시 활성화 ·
 *       예약 카드 비용 4종류 2×2 배치 점수 가림 없음 검증(레이아웃 유지).
 * 아이패드 가로 가용 높이 1180×690(자체 1줄 헤더 포함, 스크롤 0).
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
    heal: { top: '#F6A9C8', dark: '#C2618C', body1: '#fff0f6', body2: '#ffd3e5', ink: '#fff', shadow: '0 1px 2px rgba(0,0,0,.45)' },
    quick: { top: '#c48600', dark: '#8F6100', body1: '#fff8e0', body2: '#ffe9a6', ink: '#fff', shadow: '0 1px 2px rgba(0,0,0,.45)' },
    master: { top: '#6b3fa0', dark: '#3f1f6b', body1: '#f3ecff', body2: '#dcc9f7', ink: '#fff' }
  };

  /* v2.2 — 실물 볼 토큰 6종(사진 참고)을 닮게 다시 그린 SVG: 바깥 색 링 + 상반구/하반구 + 중앙 버튼 + 종류별 무늬 */
  var BALL_ART = {
    monster: { ring: '#f1555b', ringD: '#bd2c33', ringL: '#ffb0b2', top: '#e63842', band: '#1f2229', bottom: '#fff6f6', hi: '#ff9aa0' },
    super:   { ring: '#2f86d8', ringD: '#17569c', ringL: '#9bd2f8', top: '#1f74cd', band: '#152842', bottom: '#f7fbff', hi: '#7fc4f4' },
    hyper:   { ring: '#38393f', ringD: '#121317', ringL: '#777a85', top: '#23242a', band: '#0f1014', bottom: '#f3f4f7', hi: '#5c5f69' },
    heal:    { ring: '#f6a9c8', ringD: '#d2749c', ringL: '#ffe0ec', top: '#fbd6e5', band: '#a9b6e8', bottom: '#fff4f9', hi: '#ffffff' },
    quick:   { ring: '#f6cf36', ringD: '#bf9308', ringL: '#fff0a8', top: '#1f6ac6', band: '#1c2536', bottom: '#f6f9ff', hi: '#8fc2f2' },
    master:  { ring: '#7f42ba', ringD: '#48216f', ringL: '#c9a6f0', top: '#4d2e86', band: '#17131f', bottom: '#f6f3fb', hi: '#7a5cb2' }
  };

  function ballSvg(b, size) {
    var s = size || 18;
    var key = BALL_ART[b] ? b : 'monster';
    var a = BALL_ART[key];
    var pat = '';
    if (key === 'super') {
      // 파란 상반구 + 양쪽 빨간 날개무늬 + 밝은 셰이드
      pat = '<path d="M5.0 9.8 C5.3 7.2 7.0 5.5 9.3 5.4 C9.7 6.8 8.9 8.4 7.4 9.3 C6.6 9.8 5.8 9.9 5.0 9.8 Z" fill="#e8453a"/>' +
        '<path d="M19.0 10.7 C18.7 8.2 17.0 6.4 14.6 6.1 C14.2 7.8 15.1 9.7 16.8 10.8 C17.6 11.3 18.4 11.1 19.0 10.7 Z" fill="#e8453a"/>' +
        '<ellipse cx="10.9" cy="6.5" rx="2.3" ry="1.25" fill="#bfe3ff" opacity=".7"/>';
    } else if (key === 'hyper') {
      // 검은 상반구 + 노란 두 줄 아치 띠무늬
      pat = '<path d="M6.6 11.6 C6.2 7.6 8.6 4.5 12.6 4.1 C14.3 4.0 15.6 4.5 16.4 5.5" fill="none" stroke="#f4c21d" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M14.2 4.4 C13.3 6.6 13.6 9.2 14.8 11.6" fill="none" stroke="#f4c21d" stroke-width="2.1" stroke-linecap="round"/>';
    } else if (key === 'quick') {
      // 파란 상반구 + 노란 번개 X자 띠무늬
      pat = '<path d="M10.8 3.4 H14.2 V6.6 L16.6 5.6 L14.9 8.3 L18.7 8.9 L14.6 11.6 H9.4 L5.2 9.0 L8.6 8.4 L7.2 5.9 L10.9 6.8 Z" fill="#ffd633"/>' +
        '<ellipse cx="7.9" cy="7.8" rx="1.9" ry="1.2" fill="#cfe6fb" opacity=".8" transform="rotate(-32 7.9 7.8)"/>';
    } else if (key === 'heal') {
      // 연분홍 상반구 + 연노랑 고리 무늬 + 연하늘 가로 띠
      pat = '<path d="M7.4 9.9 A5.2 5.2 0 0 1 10.7 6.7" fill="none" stroke="#fcf1c4" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M13.3 6.7 A5.2 5.2 0 0 1 16.6 9.9" fill="none" stroke="#fcf1c4" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M7.4 14.1 A5.2 5.2 0 0 0 10.7 17.3" fill="none" stroke="#fcf1c4" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M13.3 17.3 A5.2 5.2 0 0 0 16.6 14.1" fill="none" stroke="#fcf1c4" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M3.7 11.2 Q12 13.6 20.3 11.2" fill="none" stroke="#a9b6e8" stroke-width="1.25" stroke-linecap="round"/>';
    } else if (key === 'master') {
      // 보라 상반구 + 양쪽 분홍 둥근 돌기 + 선명한 흰 M
      pat = '<ellipse cx="8.7" cy="7.6" rx="3.1" ry="2.1" fill="#e2455a" transform="rotate(-28 8.7 7.6)"/>' +
        '<ellipse cx="9.6" cy="6.4" rx="1.3" ry=".6" fill="#f68a94" transform="rotate(-28 9.6 6.4)"/>' +
        '<ellipse cx="17.4" cy="9.4" rx="1.35" ry="2.2" fill="#e2455a" transform="rotate(14 17.4 9.4)"/>' +
        '<path d="M12.1 10.9 L13.1 7.7 L14.2 9.8 L15.3 7.7 L16.3 10.9" fill="none" stroke="#fff" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"/>';
    } else {
      // 몬스터볼 — 빨간 상반구 + 왼쪽 위 하이라이트
      pat = '<ellipse cx="8.7" cy="6.9" rx="2.5" ry="1.4" fill="' + a.hi + '" opacity=".85" transform="rotate(-32 8.7 6.9)"/>';
    }
    var cid = 'pkclip-' + key;
    var btn = (key === 'heal')
      ? '<circle cx="12" cy="12" r="3.0" fill="#c9c6f2" stroke="#8f8bd6" stroke-width="0.8"/><circle cx="12" cy="12" r="1.9" fill="#eca6d8" stroke="#b26bb2" stroke-width="0.6"/><circle cx="12" cy="12" r="0.85" fill="#a958a5"/>'
      : '<circle cx="12" cy="12" r="2.75" fill="#fbfbfd" stroke="' + a.band + '" stroke-width="1.15"/><circle cx="12" cy="12" r="1.25" fill="#d7dbe1" stroke="#9aa1ab" stroke-width="0.6"/>';
    return '<svg class="pk-svg" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<defs><clipPath id="' + cid + '"><circle cx="12" cy="12" r="8.5"/></clipPath></defs>' +
      '<circle cx="12" cy="12" r="11.3" fill="' + a.ring + '" stroke="' + a.ringD + '" stroke-width="0.7"/>' +
      '<circle cx="12" cy="12" r="10.05" fill="none" stroke="' + a.ringL + '" stroke-width="0.9" opacity=".8"/>' +
      '<circle cx="12" cy="12" r="8.5" fill="' + a.bottom + '"/>' +
      '<g clip-path="url(#' + cid + ')">' +
        '<path d="M2.6 12 A9.4 9.4 0 0 1 21.4 12 Z" fill="' + a.top + '"/>' + pat +
      '</g>' +
      (key === 'heal' ? '' : '<rect x="3.4" y="11.25" width="17.2" height="1.5" fill="' + a.band + '"/>') +
      '<circle cx="12" cy="12" r="8.5" fill="none" stroke="' + (key === 'heal' ? '#e59abf' : a.ringD) + '" stroke-width="0.75"/>' +
      btn + '</svg>';
  }

  function spriteUrl(dex) { return POKE_LOCAL + dex + '.png'; }

  // [lvl, name, dex, pv, bonus, evoTo, evoN, evoType, costString]
  // costString: letters m=monster s=super h=hyper e=heal q=quick M=master followed by count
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
      ['알통몬', 66, 0, 'monster', '근육몬', 3, 'quick', 'm1q1e1h1'],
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

  // 규칙서 1쪽 트레이너 타일 4종 — 지우&피카츄 · 웅&롱스톤 · 이슬&고라파덕 · 로사&로이&나옹
  var TRAINERS = [
    { key: 'ash', name: '지우 & 피카츄', short: '지우', dex: 25, c1: '#e8483c', c2: '#9e1f19', light: '#ffb3a6', cap: '#e23b31', hair: '#2b2a33', skin: '#f7cf9f', jacket: '#2f63c8', collar: '#fff4e0' },
    { key: 'brock', name: '웅 & 롱스톤', short: '웅', dex: 95, c1: '#c08436', c2: '#74470f', light: '#ffdba6', cap: '#3b8a4a', hair: '#5a3a1e', skin: '#c98f5a', jacket: '#2f8a4c', collar: '#f7e2b8' },
    { key: 'misty', name: '이슬 & 고라파덕', short: '이슬', dex: 54, c1: '#f08a1c', c2: '#a85a05', light: '#ffd08a', cap: '#e23b31', hair: '#e8631d', skin: '#f7cf9f', jacket: '#f7c93a', collar: '#e23b31' },
    { key: 'rocket', name: '로사 & 로이 & 나옹', short: '로사·로이', dex: 52, c1: '#8a4fc7', c2: '#4e2680', light: '#d9b8ff', cap: '#fff4f8', hair: '#b5326f', skin: '#f7cf9f', jacket: '#2a2d38', collar: '#fff4f0' }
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

  /* ================= 트레이너 배지 (v2.2 B안 — 새 일러스트 4종, assets/trainers/*.webp) ================= */
  function trainerUrl(t) { return SCRIPT_BASE + 'assets/trainers/' + t.key + '.webp'; }

  function trainerBadge(ti, sz, noMon) {
    var idx = ((ti % TRAINERS.length) + TRAINERS.length) % TRAINERS.length;
    var t = TRAINERS[idx], s = sz || 24;
    return '<span class="pk-tbadge" data-trainer-badge="' + idx + '" style="width:' + s + 'px;height:' + s + 'px;border-color:' + t.c2 + '" title="' + esc(t.name) + '">' +
      '<img class="pk-tbimg" src="' + trainerUrl(t) + '" alt="" draggable="false" decoding="sync" onerror="this.style.display=\'none\'"></span>';
  }

  /* ================= 도우미 ================= */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* v2.7 — ♀/♂ 기호를 인라인 SVG로 그린다(아이패드 둥근 폰트에서 ♀ 아랫부분이 잘려 ∩처럼 보이던 문제 수정) */
  var SEX_F_SVG = '<svg class="gsex gsex-f" viewBox="0 0 12 16" aria-hidden="true"><circle cx="6" cy="5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 8.5V15M3.2 12.1h5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var SEX_M_SVG = '<svg class="gsex gsex-m" viewBox="0 0 12 16" aria-hidden="true"><circle cx="4.6" cy="10.8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.1 8.3L10.4 3.4M6.8 3.4h3.6v3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function nameHtml(v) {
    return esc(v).replace(/♀/g, SEX_F_SVG).replace(/♂/g, SEX_M_SVG);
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
    if (cost.master > 0) h += '<span class="pk-cost-chip pk-cost-m"><b>' + cost.master + '</b>' + ballSvg('master', 16) + '</span>';
    BALLS.forEach(function (c) {
      if (cost[c] > 0) h += '<span class="pk-cost-chip"><b>' + cost[c] + '</b>' + ballSvg(c, 16) + '</span>';
    });
    return h;
  }
  /* v2.2 — 터치할 때마다 전체 스프라이트가 날아갔다 다시 로드·디코드되던 깜빡임 수정:
     loading="lazy" 제거 + decoding="sync"(미리 받아 둔 메모리 캐시에서 같은 프레임에 바로 그림) + 게임 시작/마운트 때 로컬 스프라이트 프리로드 */
  var SPR_CACHE = [], SPR_LOADED = {};
  function preloadSprites() {
    if (SPR_LOADED.done) return;
    SPR_LOADED.done = true;
    var dexes = {};
    Object.keys(CARDS).forEach(function (id) { dexes[CARDS[id].dex] = 1; });
    Object.keys(dexes).forEach(function (dex) {
      var im = new Image(); im.decoding = 'sync'; im.src = spriteUrl(dex); SPR_CACHE.push(im);
      if (im.decode) { try { im.decode().catch(function () { }); } catch (e) { } }
    });
    TRAINERS.forEach(function (t) {
      var ti = new Image(); ti.decoding = 'sync'; ti.src = trainerUrl(t); SPR_CACHE.push(ti);
      if (ti.decode) { try { ti.decode().catch(function () { }); } catch (e) { } }
    });
  }

  function spriteImg(dex, cls, name) {
    var alt = esc(name || '');
    return '<span class="pk-spr-wrap"><span class="pk-spr-fb">' + esc((name || '?').slice(0, 1)) + '</span>' +
      '<img class="' + cls + '" alt="' + alt + '" draggable="false" decoding="sync" src="' + spriteUrl(dex) + '" ' +
      'onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + POKE_REMOTE + dex + '.png\';}else{this.style.display=\'none\';this.parentNode.classList.add(\'err\');}"></span>';
  }

  /* ================= 스타일 ================= */
  var CSS = `
.bg-pk-root{position:absolute;inset:0;display:flex;flex-direction:column;padding:0 10px 6px;overflow:hidden;color:#1c2740;font-family:inherit;background:#eef2f8;}
.bg-pk-root.has-hdr{padding-top:var(--hdr-h,48px);}
.bg-pk-root.is-setup{background:radial-gradient(circle at 10% 4%,#fdf8ea 0,rgba(253,248,234,0) 46%),radial-gradient(circle at 94% 96%,#f0e5cf 0,rgba(240,229,207,0) 44%),#f4eedf;}
.bg-pk-root *{box-sizing:border-box;}
.bg-pk-root button{font-family:inherit;}
/* ── 통일 1줄 헤더 ── */
.pk-top{flex:0 0 42px;display:flex;align-items:center;gap:8px;padding:0 2px;}
.pk-hbtn{height:32px;padding:0 12px;border-radius:10px;background:#fffdf7;border:1.5px solid #d9cdb6;font-weight:800;font-size:13.5px;color:#4a3a28;display:inline-flex;align-items:center;gap:5px;box-shadow:0 1.5px 0 #e2d7c2;white-space:nowrap;}
.pk-hbtn:active{transform:translateY(1px);box-shadow:none;}
.pk-brand{display:flex;align-items:center;gap:7px;font-size:19px;font-weight:900;color:#22304f;letter-spacing:-.4px;white-space:nowrap;}
.pk-brand small{font-size:10.5px;font-weight:800;color:#8b7a5e;background:#fff8e8;border:1px solid #e3d5bd;border-radius:999px;padding:1px 8px;}
.pk-spacer{flex:1 1 auto;}

/* ── 플레이 배치 ── */
.bg-pk-main{flex:1 1 auto;min-height:0;display:flex;gap:8px;}
.bg-pk-board{flex:0 0 630px;min-width:0;min-height:0;padding-top:2px;}
.pk-cols{display:flex;gap:6px;height:100%;min-height:0;}
.pk-special-col{flex:0 0 114px;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:6px;min-height:0;}
.pk-sp-block{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:0;}
.pk-sp-head{flex:0 0 14px;display:flex;align-items:center;justify-content:space-between;gap:3px;font-size:10px;font-weight:900;padding:0 2px;white-space:nowrap;overflow:hidden;line-height:14px;border-radius:999px;}
/* v2.3 — 희귀/전설·환상 덱 표시도 새 덱 뒷면과 같은 미세 포켓볼 점 패턴 톤으로 통일(크기·위치 변화 0) */
.pk-sp-block.leg .pk-sp-head{background:radial-gradient(rgba(107,63,160,.17) 1px,rgba(107,63,160,0) 1.25px) 0 0/5px 5px,linear-gradient(90deg,rgba(222,206,248,.80),rgba(240,230,255,.12));}
.pk-sp-block.rare .pk-sp-head{background:radial-gradient(rgba(176,62,116,.15) 1px,rgba(176,62,116,0) 1.25px) 0 0/5px 5px,linear-gradient(90deg,rgba(250,206,226,.82),rgba(255,232,242,.12));}
.pk-sp-head .tag{padding:0 5px;border-radius:999px;line-height:13px;height:13px;}
.pk-sp-block.leg .tag{background:linear-gradient(180deg,#f0e6ff,#e2d0fb);color:#4a2a86;box-shadow:inset 0 0 0 1px rgba(255,255,255,.6);}
.pk-sp-block.rare .tag{background:linear-gradient(180deg,#ffe9f4,#ffd5e7);color:#8a2a5c;box-shadow:inset 0 0 0 1px rgba(255,255,255,.6);}
.pk-sp-head .left{font-size:9px;font-weight:800;color:#6b7a94;}
.pk-sp-card{flex:1 1 0;min-height:0;display:flex;overflow:hidden;}
.pk-sp-card .pk-card{height:178px;}
.pk-evo-note{flex:1 1 0;min-height:0;border-radius:11px;padding:6px 7px;background:#f6f1ff;border:1.5px solid #d6c6f5;display:flex;flex-direction:column;gap:3px;overflow:hidden;}
.pk-evo-note b{font-size:11.5px;color:#4a2a86;display:flex;align-items:center;gap:3px;}
.pk-evo-note span{font-size:10px;font-weight:800;color:#5a4f7a;line-height:1.35;}
.pk-evo-note .no{color:#b3261e;background:#ffe5e2;border-radius:5px;padding:0 4px;font-weight:900;}
.pk-tiers{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px;min-height:0;}
.bg-pk-row{flex:1 1 0;min-height:0;display:flex;gap:4px;align-items:center;}
/* v2.3 — 1·2·3단계 덱 뒷면: 산뜻한 그라디언트 + 반투명 몬스터볼 엠블럼 + 점수 점 + 미세 이중 테두리 (순수 CSS/SVG · 외부 이미지 0 · 애니메이션 0) */
.pk-deck{position:relative;flex:0 0 46px;height:180px;border-radius:11px;border:2px solid #23346b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0;overflow:hidden;box-shadow:0 3px 0 #0f1f4e;cursor:pointer;font-family:inherit;}
.pk-deck::before{content:"";position:absolute;inset:3px;border-radius:7.5px;border:1px solid rgba(255,255,255,.40);pointer-events:none;}
.pk-deck::after{content:"";position:absolute;inset:0;border-radius:9px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,0) 36%,rgba(0,0,0,.12) 100%);}
.pk-deck>*{position:relative;z-index:1;}
.pk-deck.l1{background:radial-gradient(circle at 32% 12%,rgba(255,255,255,.36),rgba(255,255,255,0) 56%),radial-gradient(rgba(255,255,255,.17) 1px,rgba(255,255,255,0) 1.3px) 0 0/6px 6px,linear-gradient(165deg,#46c98f 0%,#24a46b 46%,#158555 100%);border-color:#0d6b43;box-shadow:0 3px 0 #0a5535;}
.pk-deck.l2{background:radial-gradient(circle at 32% 12%,rgba(255,255,255,.34),rgba(255,255,255,0) 56%),radial-gradient(rgba(255,255,255,.17) 1px,rgba(255,255,255,0) 1.3px) 0 0/6px 6px,linear-gradient(165deg,#f6b34b 0%,#e18e23 46%,#c3720f 100%);border-color:#965709;box-shadow:0 3px 0 #7c4806;}
.pk-deck.l3{background:radial-gradient(circle at 32% 12%,rgba(255,255,255,.34),rgba(255,255,255,0) 56%),radial-gradient(rgba(255,255,255,.16) 1px,rgba(255,255,255,0) 1.3px) 0 0/6px 6px,linear-gradient(165deg,#5c97f6 0%,#2f6ce7 46%,#1d48bb 100%);border-color:#173d9c;box-shadow:0 3px 0 #113180;}
.pk-deck .dp{display:flex;align-items:center;justify-content:center;height:10px;font-size:16px;font-weight:900;line-height:0;letter-spacing:1.5px;padding-left:1.5px;color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.30);}
.pk-deck .dball{width:34px;height:34px;display:block;flex:0 0 auto;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.22));}
.pk-deck .dl{font-size:12.5px;font-weight:900;line-height:1;letter-spacing:-.2px;text-shadow:0 1px 1px rgba(0,0,0,.28);}
.pk-deck .dc{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-width:30px;height:29px;padding:2px 4px 3px;border-radius:9px;background:rgba(10,30,44,.30);box-shadow:inset 0 0 0 1px rgba(255,255,255,.32);line-height:1;white-space:nowrap;}
.pk-deck .dc i{font-style:normal;font-size:7.4px;font-weight:800;letter-spacing:.2px;opacity:.9;line-height:1.15;}
.pk-deck .dc b{font-size:12px;font-weight:900;line-height:1.1;}
.pk-deck .dhint{display:inline-flex;align-items:center;justify-content:center;height:17px;padding:0 7px;border-radius:999px;border:1px solid rgba(255,255,255,.62);background:rgba(255,255,255,.16);font-size:9px;font-weight:900;line-height:1;letter-spacing:.5px;white-space:nowrap;}
.pk-deck:disabled{opacity:.45;cursor:default;}
.pk-deck:active:not(:disabled){transform:translateY(1px);}
.pk-card{flex:1 1 0;min-width:0;height:180px;border-radius:11px;position:relative;overflow:hidden;display:flex;flex-direction:column;text-align:left;border:2px solid #c6cfdf;box-shadow:0 3px 0 rgba(20,30,60,.25);padding:0;}
.pk-card.empty{background:repeating-linear-gradient(135deg,#e9eef7 0 8px,#f6f8fc 8px 16px);border:2px dashed #c3cde0;box-shadow:none;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;font-weight:800;color:#94a1b8;line-height:1.35;}
.pk-card .ctop{flex:0 0 34px;display:flex;align-items:center;justify-content:space-between;padding:1px 6px 0;}
.pk-card .cpts{font-size:26px;font-weight:900;line-height:1;text-shadow:var(--btsh,0 1px 0 rgba(255,255,255,.5));}
.pk-card .cbon{display:flex;gap:2px;align-items:center;}
.pk-card .cevo{flex:0 0 18px;display:flex;align-items:center;gap:2px;padding:0 5px;font-size:10.5px;font-weight:900;white-space:nowrap;overflow:hidden;background:rgba(255,255,255,.74);border-top:1px solid rgba(255,255,255,.9);border-bottom:1px solid rgba(0,0,0,.07);}
.pk-card .cevo .arr{opacity:.7}
.pk-card .cevo .req{display:inline-flex;align-items:center;gap:1px;padding:0 4px;border-radius:5px;background:#2a3448;color:#fff;font-size:10px;margin-left:2px;}
.pk-card .cart{flex:1 1 auto;min-height:0;display:flex;align-items:center;justify-content:center;padding-bottom:12px;}
.pk-card .cart img{width:106px;height:106px;object-fit:contain}
.pk-card .ccost{position:absolute;left:0;bottom:0;background:rgba(255,255,255,.93);border-top-right-radius:10px;padding:3px 6px 3px 4px;display:flex;flex-direction:column;gap:1px;border-top:1.5px solid rgba(255,255,255,.9);border-right:1.5px solid rgba(255,255,255,.9);}
.pk-cost-chip{display:inline-flex;align-items:center;gap:2px;font-size:14px;font-weight:900;line-height:1.05;}
.pk-cost-chip.pk-cost-m{color:#4a2a86;}
.pk-card .cname{position:absolute;right:3px;bottom:3px;font-size:11px;font-weight:900;color:#fff;background:rgba(24,34,62,.74);padding:1px 6px;border-radius:999px;max-width:82px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-card .canbuy{position:absolute;top:3px;left:50%;transform:translateX(-50%);background:#12903f;color:#fff;font-size:10px;font-weight:900;padding:1px 8px;border-radius:999px;box-shadow:0 2px 4px rgba(0,0,0,.28);white-space:nowrap;}
.pk-card.sel{outline:3px solid #ff9d00;outline-offset:-1px;transform:translateY(-2px);}
.pk-card.affordable{border:4px solid #0f9d4e;box-shadow:0 0 0 2px #86efac,0 0 14px rgba(24,180,90,.55),0 3px 0 rgba(20,30,60,.2);}
.pk-card:active{transform:scale(.97);}
.pk-spr-wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;}
.pk-spr-fb{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:11px;color:#a9b4c8;opacity:0;}
.pk-spr-wrap.err .pk-spr-fb{opacity:1;}
.pk-spr-wrap img{position:relative;}

/* ── 트레이너 배지 ── */
.pk-tbadge{display:inline-flex;align-items:center;justify-content:center;border-radius:32%;border:2px solid #555;position:relative;flex:none;overflow:hidden;padding:0;background:#f4ead8;box-shadow:0 1.5px 0 rgba(20,30,60,.25);}
.pk-tbadge .pk-tbimg{display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit;pointer-events:none;}

/* ── 오른쪽: 공급처 + 상대 요약 + 현재 플레이어 상황판 ── */
.bg-pk-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:6px;min-height:0;padding-top:2px;}
.bg-pk-bank{flex:0 0 74px;display:flex;gap:4px;padding:4px 5px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;}
.pk-pile{flex:1 1 0;min-width:0;border-radius:10px;border:2px solid #e1e7f2;background:#f7f9fd;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;position:relative;padding-top:2px;}
.pk-pile .pname{font-size:10.5px;font-weight:800;color:#52627e;line-height:1.15;white-space:nowrap;}
.pk-pile .pcnt{font-size:20px;font-weight:900;line-height:1;}
.pk-pile .pick{position:absolute;top:-5px;right:-2px;background:#ff8a00;color:#fff;font-size:12px;font-weight:900;border-radius:999px;padding:1px 6px;box-shadow:0 2px 4px rgba(0,0,0,.25);}
.pk-pile.on{border-color:#ff9d00;background:#fff4e0;box-shadow:0 0 0 2px #ffcf80 inset;}
.pk-pile:disabled{opacity:.45;}
.pk-pile.master{background:#f6f1ff;border-color:#d6c6f5;}
.pk-opps{flex:0 0 auto;display:flex;gap:5px;}
.pk-opp{flex:1 1 0;min-width:0;background:#f8fafe;border:2px solid #dbe3f0;border-radius:11px;padding:3px 6px 4px;display:flex;flex-direction:column;gap:1px;box-shadow:0 1.5px 0 #d5ddeb;}
.pk-opp .ol1{display:flex;align-items:center;gap:3px;min-width:0;}
.pk-opp .pdot{flex:0 0 8px;height:8px;border-radius:50%;}
.pk-opp .oname{flex:1 1 auto;min-width:0;font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-opp .oscore{flex:0 0 auto;font-size:12px;font-weight:900;color:#fff;background:#5b6b8c;border-radius:999px;padding:0 6px;line-height:1.4;}
.pk-opp .ostat{font-size:9.8px;font-weight:800;color:#55647e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.1px;}
.pk-opp .ostat b{color:#22304f;}
.pk-opp .ostat .trn{color:#7a3b9c;font-weight:900;}
.pk-me{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:4px;background:#fff;border:2.5px solid #2a63e0;border-radius:14px;padding:5px 8px 6px;box-shadow:0 0 0 2px rgba(42,99,224,.14),0 2px 0 #b9c9ee;overflow:hidden;}
.pk-me-hd{flex:0 0 30px;display:flex;align-items:center;gap:6px;min-width:0;}
.pk-me-hd .pdot{flex:0 0 13px;height:13px;border-radius:50%;}
.pk-me-hd .mname{font-size:18px;font-weight:900;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-me-hd .mturn{flex:0 0 auto;font-size:10px;font-weight:900;color:#1b46b0;background:#e4edff;border:1px solid #b7cdf8;border-radius:999px;padding:1px 6px;}
.pk-me-hd .mscore{flex:0 0 auto;margin-left:auto;font-size:18px;font-weight:900;color:#fff;background:linear-gradient(180deg,#2a63e0,#1b46b0);border-radius:999px;padding:1px 12px;line-height:1.3;}
.pk-me-hd .mscore.win{background:linear-gradient(180deg,#f2a900,#d18100);}
.pk-trainer-row{flex:0 0 44px;display:flex;align-items:center;gap:8px;padding:2px 7px;border-radius:11px;background:linear-gradient(90deg,var(--tsoft,#f3ecff),#fbf9ff);border:1.5px solid var(--tline,#d6c6f5);min-width:0;}
.pk-trainer-row .tr-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;}
.pk-trainer-row .tr-name{font-size:14px;font-weight:900;color:#2b2440;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.15;}
.pk-trainer-row .tr-name small{font-size:9.5px;font-weight:800;color:#7a6fa0;margin-left:4px;}
.pk-trainer-row .tr-evolved{display:flex;align-items:center;gap:4px;font-size:10.5px;font-weight:900;color:#5a4f7a;white-space:nowrap;}
.pk-trainer-row .tr-evolved b{color:#3a2a6a;}
.pk-cb{display:inline-flex;gap:2px;margin-left:2px;}
.pk-cb i{display:block;width:10px;height:15px;border-radius:2px;background:linear-gradient(135deg,#8a4fc7,#4e2680);border:1px solid #3f1f66;box-shadow:inset 0 0 0 1.5px #c9b2f0;}
.pk-cb i.more{width:auto;height:15px;padding:0 3px;font-style:normal;font-size:9px;font-weight:900;color:#5a2b8f;background:#efe6ff;border-color:#c9b2f0;box-shadow:none;display:inline-flex;align-items:center;}
.pk-me-box{flex:0 0 50px;display:flex;align-items:center;gap:6px;background:#f6f9ff;border:1.5px solid #dbe4f4;border-radius:11px;padding:2px 6px;}
.pk-me-box.bon{background:#fbf8f0;border-color:#e9e0cc;}
.me-lab{flex:0 0 34px;height:34px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;}
.me-lab.tok{background:#dfeaff;color:#1b46b0;border:1.5px solid #a9c2f2;}
.me-lab.card{border-radius:9px;background:#ffeacb;color:#8a5200;border:1.5px solid #e5bf7c;}
.me-chips{flex:1 1 auto;display:flex;gap:3px;align-items:center;min-width:0;}
.me-tot{flex:0 0 auto;font-size:12px;font-weight:900;color:#45536d;white-space:nowrap;}
.tokc{flex:1 1 0;min-width:0;height:42px;max-width:52px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f4f7fc;border:2px solid #c6d2e6;line-height:1;padding:0;}
.tokc b{font-size:13.5px;font-weight:900;line-height:1;margin-top:-1px;}
.tokc.zero{opacity:.32;}
.tokc.ret{border-color:#ff7a00;background:#fff1dc;box-shadow:0 0 0 3px #ffb35c;cursor:pointer;}
.bonc{flex:1 1 0;min-width:0;height:42px;max-width:52px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(180deg,#ffffff,#eef2fa);border:2px solid #c6d2e6;border-bottom-width:4px;line-height:1;}
.bonc b{font-size:13.5px;font-weight:900;line-height:1;margin-top:-1px;}
.bonc.zero{opacity:.34;}
.pk-owned{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:2px;}
.pk-sec{flex:0 0 auto;display:flex;align-items:baseline;gap:5px;font-size:11.5px;font-weight:900;color:#3b4a66;white-space:nowrap;}
.pk-sec small{font-size:10px;color:#8492aa;font-weight:800;}
.own-grid{flex:1 1 auto;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;align-content:start;padding:1px;}
.pk-own{position:relative;display:flex;align-items:center;gap:4px;height:41px;padding:1px 4px 1px 2px;border-radius:9px;background:#fff;border:1.5px solid #d5ddeb;box-shadow:0 1.5px 0 rgba(20,30,60,.12);overflow:hidden;min-width:0;}
.pk-own .o-spr{flex:0 0 32px;width:32px;height:32px;border-radius:50%;background:#f1f5fb;display:flex;align-items:center;justify-content:center;}
.pk-own .o-spr img{width:30px;height:30px;object-fit:contain;}
.pk-own .o-mid{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:0;line-height:1.15;}
.pk-own .o-name{font-size:10.5px;font-weight:900;color:#22304f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-own .o-evo{display:flex;align-items:center;gap:1px;font-size:9px;font-weight:900;color:#5a6a85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-own .o-evo i{font-style:normal;display:inline-flex;align-items:center;gap:0;background:#2a3448;color:#fff;border-radius:4px;padding:0 2px;font-size:8.5px;}
.pk-own .o-evo.none{color:#94a1b8;}
.pk-own .o-bon{position:absolute;right:2px;top:2px;display:inline-flex;align-items:center;gap:0;}
.pk-own .o-bon em{font-style:normal;font-size:8.5px;font-weight:900;color:#5a6a85;}
.pk-own .o-pv{position:absolute;right:2px;bottom:1px;font-size:10.5px;font-weight:900;color:#16327a;background:#e3edff;border-radius:5px;padding:0 4px;line-height:1.25;}
.pk-own.cond{border-color:#e0a200;background:#fffaf0;box-shadow:0 0 0 1.5px #ffd77a,0 1.5px 0 rgba(20,30,60,.12);}
.pk-own.ready{border-color:#e07b00;background:#fff3d6;box-shadow:0 0 0 2px #ffc24d,0 0 10px rgba(255,170,0,.6);}
.pk-own.ready::after{content:'진화!';position:absolute;left:2px;top:2px;background:#e07b00;color:#fff;font-size:8px;font-weight:900;border-radius:4px;padding:0 3px;line-height:1.3;}
.pk-res{flex:0 0 auto;display:flex;flex-direction:column;gap:2px;}
.res-row{display:flex;gap:4px;}
.pk-resc{flex:1 1 0;min-width:0;height:76px;border-radius:10px;border:2px solid #c6cfdf;position:relative;padding:2px 4px;text-align:left;display:flex;flex-direction:column;background:#fff;box-shadow:0 2px 0 rgba(20,30,60,.18);overflow:hidden;}
.pk-resc.empty{border:2px dashed #c9d3e4;background:repeating-linear-gradient(135deg,#f1f4fa 0 6px,#f8fafd 6px 12px);box-shadow:none;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:#94a1b8;}
.pk-resc .rc-top{display:flex;align-items:center;gap:2px;min-width:0;}
.pk-resc .rc-name{flex:1 1 auto;min-width:0;font-size:10.5px;font-weight:900;color:#22304f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-resc .rc-pv{flex:0 0 auto;font-size:11px;font-weight:900;color:#fff;background:#2a63e0;border-radius:5px;padding:0 4px;line-height:1.3;}
.pk-resc .rc-mid{display:flex;align-items:center;gap:2px;min-width:0;height:28px;}
.pk-resc .rc-mid img{width:26px;height:26px;object-fit:contain;flex:none;}
.pk-resc .rc-evo{flex:1 1 auto;min-width:0;font-size:8.5px;font-weight:900;color:#5a6a85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-resc .rc-evo i{font-style:normal;display:inline-flex;align-items:center;background:#2a3448;color:#fff;border-radius:4px;padding:0 2px;font-size:8px;}
.pk-resc .rc-cost{margin-top:auto;display:flex;flex-wrap:wrap;gap:0 5px;}
.pk-resc .rc-cost .pk-cost-chip{font-size:12px;}
.pk-resc .rc-cost .pk-cost-chip .pk-svg{width:14px;height:14px;}
.pk-resc.aff{border:3px solid #0f9d4e;box-shadow:0 0 0 2px #86efac,0 0 12px rgba(24,180,90,.55),0 2px 0 rgba(20,30,60,.18);}
.pk-resc.aff .canbuy{position:absolute;right:2px;bottom:2px;background:#12903f;color:#fff;font-size:8.5px;font-weight:900;padding:0 5px;border-radius:999px;white-space:nowrap;}
.pk-resc.sel{outline:3px solid #ff9d00;outline-offset:-1px;}

/* ── 하단 바 ── */
.bg-pk-bar{flex:0 0 44px;margin-top:6px;display:flex;align-items:center;gap:6px;padding:0 8px;background:#fff;border:2px solid #dbe3f0;border-radius:12px;box-shadow:0 2px 0 #d5ddeb;min-width:0;}
.bg-pk-bar .who{flex:0 0 auto;font-size:13px;font-weight:900;display:flex;align-items:center;gap:5px;white-space:nowrap;}
.bg-pk-bar .who .wdot{width:11px;height:11px;border-radius:50%;}
.bg-pk-bar .msg{flex:1 1 auto;min-width:0;font-size:12.5px;font-weight:800;color:#40506c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.bg-pk-bar .btns{flex:0 0 auto;display:flex;align-items:center;gap:5px;}
.pk-btn{height:32px;padding:0 12px;border-radius:10px;font-weight:900;font-size:13px;background:#eef3fc;color:#1c2a48;border:2px solid #cfd9ec;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}
.pk-btn.primary{background:linear-gradient(180deg,#2a63e0,#1b46b0);color:#fff;border-color:#16388f;}
.pk-btn.gold{background:linear-gradient(180deg,#f2b640,#dd8f00);color:#3d2600;border-color:#b97800;}
.pk-btn.small{height:28px;padding:0 9px;font-size:12px;}
.pk-btn:disabled{opacity:.4;}
.pk-overlay{position:absolute;inset:0;background:rgba(12,20,44,.55);z-index:40;display:flex;align-items:center;justify-content:center;padding:14px;}
.pk-modal{background:#fff;border-radius:16px;padding:12px 16px;max-width:680px;width:100%;max-height:100%;overflow:auto;box-shadow:0 18px 44px rgba(0,0,0,.35);}
.pk-modal h3{margin:0 0 6px;font-size:17px;color:#16327a;}
.pk-modal p{margin:4px 0;font-size:13px;color:#40506c;font-weight:700;}
.pk-modal .warnline{font-size:12.5px;font-weight:900;color:#b3261e;background:#ffe9e6;border:1px solid #f5b5ad;border-radius:9px;padding:4px 8px;margin:5px 0;}
.pk-evolist{display:flex;flex-direction:column;gap:6px;margin:8px 0;}
.pk-evoopt{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:12px;border:2px solid #e1e7f2;background:#f8faff;}
.pk-evoopt .evimgs{display:flex;align-items:center;gap:4px;}
.pk-evoopt .evimgs img{width:46px;height:46px;object-fit:contain;}
.pk-evoopt .evtxt{flex:1 1 auto;min-width:0;font-size:13px;font-weight:900;}
.pk-evoopt .evtxt small{display:block;font-size:11px;font-weight:800;color:#5a6a85;}
.pk-evoopt .evtxt .req{display:inline-flex;align-items:center;gap:2px;padding:1px 5px;border-radius:6px;background:#2a3448;color:#fff;font-size:11px;}
.pk-rank{display:flex;flex-direction:column;gap:5px;margin:8px 0;}
.pk-rank .rk{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;border:2px solid #e1e7f2;background:#f8faff;font-weight:800;font-size:14px;}
.pk-rank .rk.first{border-color:#f2b640;background:#fff7e0;}
.pk-rank .rk .rs{margin-left:auto;font-size:18px;font-weight:900;color:#16327a;}
.pk-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;}
.pk-toast{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);background:rgba(20,30,60,.92);color:#fff;font-size:13px;font-weight:800;padding:7px 14px;border-radius:999px;pointer-events:none;z-index:30;}

/* ── 설정 화면 (따뜻한 카드형) ── */
.pk-setup{flex:1 1 auto;min-height:0;display:flex;padding:2px 2px 7px;overflow:hidden;}
.pk-setup-wrap{flex:1 1 auto;display:grid;grid-template-columns:minmax(0,700px) minmax(0,1fr);gap:12px;min-height:0;}
.pk-set-left,.pk-set-right{display:flex;flex-direction:column;gap:6px;min-height:0;}
.pk-scard{background:#fffdf7;border:1.5px solid #e3dcc9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.05);padding:6px 12px 7px;}
.pk-scard-h{display:flex;align-items:center;gap:7px;font-weight:800;font-size:14.5px;color:#2b3f58;margin-bottom:5px;white-space:nowrap;}
.pk-scard-h small{font-weight:700;color:#7c8674;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;}
.pk-num{width:20px;height:20px;border-radius:50%;background:#b98a2c;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:800;flex:none;}
.pk-hero{display:flex;align-items:center;gap:10px;padding:5px 12px;}
.pk-hero h2{margin:0;font-size:22px;color:#2b3f58;letter-spacing:-.5px;line-height:1.1;}
.pk-hero .sub{font-size:12.5px;color:#7c8674;font-weight:800;margin-top:2px;}
.pk-hero .desc{margin-left:auto;font-size:12px;color:#6b7666;font-weight:700;text-align:right;line-height:1.4;}
.pk-cnt-row{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;}
.pk-cntbtn{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 4px 5px;border-radius:12px;border:1.5px solid #ddd5c1;background:#fffdf7;}
.pk-cntbtn b{font-size:14.5px;font-weight:800;color:#33493c;}
.pk-cntbtn small{font-size:10.5px;color:#7b8b80;font-weight:700;}
.pk-cntbtn.on{border-color:#b98a2c;background:#fff3d6;box-shadow:0 0 0 2px rgba(185,138,44,.2);}
.pk-cntbtn.on b{color:#7a5510;}
.pk-prow{display:flex;align-items:center;gap:5px;height:40px;}
.pk-prow .pdot{width:9px;height:9px;border-radius:50%;flex:none;}
.pk-namebox{flex:1 1 0;min-width:0;display:flex;align-items:center;border:1.5px solid #ddd5c1;border-radius:10px;padding:0 7px;background:#fffefa;height:32px;}
.pk-namebox input{flex:1 1 auto;min-width:0;width:100%;border:none;outline:none;background:transparent;font-family:inherit;font-size:13.5px;font-weight:700;color:#2d4236;padding:3px 0;}
.pk-namebox input::placeholder{color:#a9b3a5;}
.pk-trs{display:flex;gap:4px;flex:0 0 auto;}
.pk-trbtn{display:flex;align-items:center;gap:4px;height:32px;padding:0 6px 0 4px;border-radius:10px;border:1.5px solid #ddd5c1;background:#fffdf7;font-size:11px;font-weight:900;color:#4a5568;white-space:nowrap;}
.pk-trbtn.on{border-color:#7a3b9c;background:#f3e9ff;box-shadow:0 0 0 2px rgba(122,59,156,.2);color:#4a2470;}
.pk-trbtn:disabled{opacity:.35;}
.pk-tnote{font-size:11px;color:#6d6480;font-weight:800;background:#f6f1ff;border:1px dashed #d6c6f5;border-radius:9px;padding:3px 8px;line-height:1.4;margin-top:3px;}
.pk-tnote b{color:#4a2a86;}
.pk-snote{font-size:11px;color:#5d6b62;font-weight:700;line-height:1.45;background:#fbf7ea;border:1.5px dashed #e2d4b4;border-radius:12px;padding:4px 9px;}
.pk-snote b{color:#8a5a0a;}
.pk-snote .no{color:#b3261e;font-weight:900;}
.pk-set-actions{display:flex;gap:8px;align-items:center;margin-top:auto;}
.pk-startbtn{flex:1 1 auto;height:44px;border-radius:14px;font-size:17px;font-weight:900;border:2px solid #8a5a0a;background:linear-gradient(180deg,#e0a02a,#c07e10);color:#fff;box-shadow:0 3px 0 #8a5a0a,0 5px 12px rgba(120,80,10,.25);letter-spacing:-.2px;}
.pk-startbtn:active{transform:translateY(1px);box-shadow:0 1px 0 #8a5a0a;}
.pk-resumebtn{height:44px;padding:0 16px;border-radius:14px;font-size:13.5px;font-weight:900;border:2px solid #d3c6aa;background:#fffdf7;color:#5a4b30;box-shadow:0 3px 0 #e2d7c2;}
.pk-trgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}
.pk-trprev{position:relative;display:flex;align-items:center;gap:7px;border-radius:11px;border:1.5px solid #e3dcc9;background:#fbf8ee;padding:4px 7px 4px 5px;}
.pk-trprev .tp-info{flex:1 1 auto;min-width:0;}
.pk-trprev .tp-name{font-size:12px;font-weight:900;color:#2b3f58;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:34px;}
.pk-trprev .tp-sub{font-size:9px;font-weight:800;color:#8a7f6a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-trprev .tp-pts{display:flex;gap:2px;flex:none;position:absolute;right:5px;top:4px;}
.pk-trprev .tp-pts i{width:15px;height:15px;border-radius:50%;font-style:normal;font-size:8.5px;font-weight:900;color:#fff;display:inline-flex;align-items:center;justify-content:center;}
.pk-comp{font-size:12px;color:#5d6b62;font-weight:700;line-height:1.55;}
.pk-comp b{color:#2b3f58;}
.pk-comp .row{display:flex;gap:4px;align-items:center;margin-top:3px;flex-wrap:wrap;}
.pk-comp .mini{display:inline-flex;align-items:center;gap:2px;background:#fbf8ee;border:1px solid #eee7d6;border-radius:999px;padding:1px 7px 1px 4px;font-size:10.5px;font-weight:800;color:#4f5d50;}
.pk-evodemo .chain{display:flex;align-items:center;gap:4px;margin:0 0 2px;}
.pk-evodemo .chain img{width:28px;height:28px;object-fit:contain;}
.pk-evodemo .chain em{font-style:normal;color:#b98a2c;font-weight:900;}
.pk-evodemo .evn{display:inline-flex;align-items:center;gap:2px;font-size:11px;font-weight:900;color:#2b3f58;white-space:nowrap;}
.pk-evodemo .evn i{font-style:normal;display:inline-flex;align-items:center;background:#2a3448;color:#fff;border-radius:5px;padding:0 4px;font-size:10px;margin-left:2px;}
.pk-evodemo .evnote{font-size:11px;color:#5d6b62;font-weight:700;line-height:1.4;}
.pk-evodemo .evnote b{color:#8a5a0a;}

/* ═══════════ v2.1 — 베이지톤 · 플레이어 색 테두리 · 상대 개별 볼 · 마스터볼 구분 · 잡은 카드 A-1(볼별 5열) · 옵션 ═══════════ */
.bg-pk-root{color:#3b2c1c;background:radial-gradient(900px 460px at 10% -10%,#FFFAF1 0%,rgba(255,250,241,0) 60%),radial-gradient(800px 480px at 105% 110%,#F3DDBE 0%,rgba(243,221,190,0) 60%),linear-gradient(180deg,#FBF1E0 0%,#F5E5CE 100%);}
.bg-pk-bank{flex:0 0 60px;background:#FFFCF6;border:2px solid #E6D8C0;box-shadow:0 2px 0 #DCC9A8;}
.pk-pile{background:#FBF4E8;border:2px solid #E9DCC4;}
.pk-pile .pname{color:#7b6444;}
.pk-pile .pcnt{color:#3b2c1c;font-size:18px;}
.pk-pile .pk-svg{width:28px;height:28px;display:block;}
.pk-pile.on{border-color:#E8963A;background:#FFF4E0;box-shadow:0 0 0 2px #FFD49A inset;}
.pk-pile.master{background:#F4ECFF;border-color:#CDB6EE;}
.pk-pile:disabled{opacity:.5;}
.pk-opps{align-items:stretch;}
.pk-opp{background:#FFFCF6;border:2px solid #E6D8C0;padding:3px 5px 4px;gap:1px;box-shadow:0 1.5px 0 #DCC9A8;}
.pk-opp .oname{color:#3b2c1c;}
.pk-opp .oscore{background:#8a7354;color:#fff;}
.pk-opp .ol1 .onev{font-size:9.5px;font-weight:900;color:#7a3b9c;white-space:nowrap;}
.pk-opp .ol1 .trn{font-size:9.5px;color:#7a6fa0;font-weight:900;}
.opp-line{display:flex;align-items:center;gap:0;height:15px;font-size:10px;font-weight:800;color:#7b6444;white-space:nowrap;overflow:hidden;}
.opp-lb{flex:0 0 17px;font-size:9px;font-weight:800;color:#9a8466;}
.opp-g{display:inline-flex;align-items:center;font-size:10px;font-weight:900;color:#4a361e;}
.opp-g.zero{opacity:.32;}
.opp-g .pk-svg{width:11px;height:11px;flex:none;}
.pk-opp.clickable{cursor:pointer;}
.pk-opp.clickable:hover{border-color:#C98A2E;background:#FFF6E2;}
.pk-opp.viewing{border-color:var(--pcol,#C98A2E);box-shadow:0 0 0 2px rgba(201,138,46,.28),0 1.5px 0 #DCC9A8;background:#FFF8EA;}
.pk-me{background:#FFFDF8;border:2.5px solid var(--pcol,#2a63e0);border-radius:14px;padding:4px 5px 5px;gap:2px;box-shadow:0 0 0 2px var(--pcolsoft,rgba(42,99,224,.15)),0 2px 0 #DCC9A8;}
.pk-me-hd{flex:0 0 24px;}
.pk-me-hd .mname{color:#3b2c1c;}
.pk-me-hd .mturn{color:#fff;background:var(--pcol,#2a63e0);border-color:transparent;}
.pk-me-hd .mscore{background:linear-gradient(180deg,var(--pcol,#2a63e0),var(--pcold,#1b46b0));}
.pk-me-hd .mscore.win{background:linear-gradient(180deg,#f2a900,#d18100);}
.pk-trpill{flex:0 1 auto;min-width:0;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px 0 2px;border-radius:999px;background:var(--tsoft,#f3ecff);border:1.5px solid var(--tline,#d6c6f5);font-size:10.5px;font-weight:900;color:#4a3a5a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-trpill b{font-weight:900;overflow:hidden;text-overflow:ellipsis;}
.pk-me-box{flex:0 0 34px;background:#FBF4E8;border:1.5px solid #E9DCC4;padding:1px 5px;}
.pk-me-box.bon{background:#F8EFE0;border-color:#E3D4B8;}
.me-lab{flex:0 0 32px;height:32px;font-size:10.5px;}
.me-lab.tok{background:#EFE4D1;color:#6B4A33;border:1.5px solid #DCC9A8;}
.me-lab.card{background:#FFEACB;color:#8A5200;border:1.5px solid #E5BF7C;}
.pk-me .tokc{height:32px;max-width:48px;background:#FFFDF8;border-color:#DCC9A8;color:#3b2c1c;}
.pk-me .tokc .pk-svg{width:15px;height:15px;}
.pk-me .tokc b{font-size:12px;}
.pk-me .bonc{height:32px;max-width:48px;background:linear-gradient(180deg,#ffffff,#F6EEDF);border-color:#DCC9A8;color:#3b2c1c;}
.pk-me .bonc .pk-svg{width:15px;height:15px;}
.pk-me .bonc b{font-size:12px;}
.me-tot{color:#7b6444;}
.pk-sec{color:#6B5334;}

/* 잡은 카드 모아보기 — v2.3 A-2: 우측 패널 확대(430→~522px)로 볼별 5열 카드 글씨 확대(이름 10.5 · 대상 8.5 · 점수/개수 8.5↑) */
.pk-owned{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:2px;}
.pk-caught-h{flex:0 0 20px;display:flex;align-items:center;gap:5px;min-width:0;white-space:nowrap;overflow:hidden;}
.pk-caught-h b{font-size:13px;font-weight:900;color:#6B4522;}
.pk-caught-ready{flex:0 0 auto;font-size:10.5px;font-weight:900;color:#7A4200;background:linear-gradient(180deg,#FFE9A6,#FFD45E);border:1px solid #E0A21A;border-radius:999px;padding:0 7px;line-height:17px;}
.pk-caught-evo{margin-left:auto;flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:800;color:#7a6fa0;}
.pk-cb{display:inline-flex;gap:2px;margin-left:2px;}
.pk-cb i{display:block;width:8px;height:13px;border-radius:2px;background:linear-gradient(135deg,#8a4fc7,#4e2680);border:1px solid #3f1f66;box-shadow:inset 0 0 0 1.2px #c9b2f0;}
.pk-cb i.more{width:auto;height:13px;padding:0 2px;font-style:normal;font-size:8px;font-weight:900;color:#5a2b8f;background:#efe6ff;border-color:#c9b2f0;box-shadow:none;display:inline-flex;align-items:center;}
.caught{flex:1 1 auto;min-height:0;display:flex;gap:3px;min-width:0;}
.bcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;min-height:0;border:1.5px solid var(--btline,#DCC9A8);border-radius:9px;background:#FFFCF6;overflow:hidden;}
.bcol-h{flex:0 0 28px;height:28px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:1px 2px 0;background:var(--btint,#FBF4E8);border-bottom:1.5px solid var(--btline,#DCC9A8);line-height:1.12;overflow:hidden;}
.bcol-h .bh1{display:flex;align-items:center;gap:2px;font-size:10.5px;font-weight:900;color:#3b2c1c;white-space:nowrap;}
.bcol-h .bh1 .pk-svg{width:14px;height:14px;}
.bcol-h small{font-size:9.2px;font-weight:800;color:#7b6444;white-space:nowrap;}
.bcol-h small b{color:#3b2c1c;}
.bcol-cards{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;padding:3px 3px 2px;overflow:hidden;}
.acard{position:relative;flex:0 0 auto;height:48px;margin-top:-5px;padding:0.5px 4px 0 4px;border-radius:6px;border:1.5px solid #E9DCC4;border-left:4px solid var(--bt,#999);background:#FFFDF8;display:flex;flex-direction:column;justify-content:flex-start;overflow:hidden;box-shadow:0 -1px 2px rgba(60,40,20,.10);}
.acard:first-child{margin-top:0;}
.acard.ready{border-left-color:var(--bt);box-shadow:0 0 0 1.5px var(--btline),0 -1px 2px rgba(60,40,20,.10);background:#FFFBF2;}
.ac-top{display:flex;align-items:center;justify-content:space-between;gap:2px;height:11.5px;flex:none;}
.ac-name{font-size:10.5px;font-weight:900;color:#33261A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.4px;line-height:1.0;}
.ac-pv{flex:none;font-size:8.5px;font-weight:900;color:#fff;background:#2a63e0;border-radius:5px;padding:0 5px;line-height:1.3;}
.ac-mid{display:flex;align-items:center;gap:2px;height:17px;min-width:0;flex:none;}
.ac-spr{flex:none;width:18px;height:18px;border-radius:50%;background:var(--btint);border:1px solid var(--btline);display:flex;align-items:center;justify-content:center;}
.ac-spr img{width:24px;height:24px;object-fit:contain;}
.ac-spr .pk-spr-fb{font-size:9px;color:#a9b4c8;}
.ac-arrow{flex:none;font-size:8.5px;font-weight:900;color:#C98A2E;line-height:1;margin-left:1px;}
.ac-tgt{flex:none;font-size:8.5px;font-weight:900;color:#7A4200;letter-spacing:-.5px;white-space:nowrap;line-height:1;}
.acard.ready .ac-tgt{color:#B06600;}
.ac-notgt{flex:none;font-size:8px;font-weight:900;color:#A18B6E;letter-spacing:-.3px;white-space:nowrap;line-height:1;}
.ac-bot{display:flex;align-items:center;justify-content:center;height:11px;flex:none;}
.aevo{display:inline-flex;align-items:center;justify-content:center;gap:2px;font-size:8px;font-weight:900;white-space:nowrap;border-radius:6px;padding:0 7px;line-height:1.35;letter-spacing:-.3px;min-width:64px;}
.aevo.ready{color:#fff;box-shadow:0 1px 0 rgba(0,0,0,.25);}
.aevo.need{background:#EFE6D5;color:#6B563B;box-shadow:inset 0 0 0 1.2px #E0CFB2;}
.aevo.need b{color:#9C4424;}
.aevo.need .pk-svg{width:10px;height:10px;}
.aevo.none{background:#F3EAD9;color:#9A8466;box-shadow:inset 0 0 0 1.2px #E6D8C0;}
.aevo.none .pk-svg{width:10px;height:10px;}
.bcol-empty{font-size:10px;font-weight:800;color:#c4b498;text-align:center;margin:auto 0;}

/* 예약 포켓몬 (축소) */
.pk-resc{height:62px;border-color:#DCC9A8;box-shadow:0 2px 0 rgba(120,80,30,.16);}
.pk-resc.empty{border:2px dashed #DCC9A8;background:repeating-linear-gradient(135deg,#F6EEDF 0 6px,#FCF7EC 6px 12px);color:#a8977b;}
.pk-resc .rc-name{color:#33261A;}
.pk-resc .rc-evo{color:#6B563B;}
.pk-resc.aff{border:3px solid #0f9d4e;}
.pk-resc.aff-master{border:3px solid #7a3fa8;box-shadow:0 0 0 2px #cdb6ee,0 0 12px rgba(122,63,168,.55),0 2px 0 rgba(120,80,30,.18);}
.pk-resc.aff-master .canbuy{background:linear-gradient(180deg,#8a4fc7,#6b3fa0);color:#fff;}
.pk-resc.aff-master .canbuy,.pk-resc.aff .canbuy{position:absolute;right:2px;bottom:2px;font-size:8.5px;font-weight:900;padding:0 5px;border-radius:999px;white-space:nowrap;}
.pk-resc.aff .canbuy{background:#12903f;color:#fff;}

/* 살 수 있는 카드 — 일반(초록) / 마스터볼 사용(보라) 구분 */
.pk-card.afford-master{border:4px solid #7a3fa8;box-shadow:0 0 0 2px #cdb6ee,0 0 14px rgba(122,63,168,.55),0 3px 0 rgba(120,80,30,.2);}
.pk-card.afford-master .canbuy{background:linear-gradient(180deg,#8a4fc7,#6b3fa0);color:#fff;top:2px;}

/* 하단 바 · 버튼 */
.bg-pk-bar{flex:0 0 42px;margin-top:4px;background:#FFFCF6;border:2px solid #E6D8C0;box-shadow:0 2px 0 #DCC9A8;}
.bg-pk-bar .who{color:#3b2c1c;}
.bg-pk-bar .msg{color:#6B5334;}
.pk-btn{background:#F7EFE1;color:#4A361E;border:2px solid #DCC9A8;}
.pk-btn.primary{background:linear-gradient(180deg,#CF6C42,#B1502A);color:#fff;border-color:#8E3C1C;}
.pk-btn.gold{background:linear-gradient(180deg,#F2B640,#DD8F00);color:#3d2600;border-color:#b97800;}
.pk-top{flex:0 0 48px;}
.pk-hbtn{height:34px;padding:0 13px;border-radius:11px;font-size:14px;background:#FFFDF8;border:1.5px solid #DECDB1;box-shadow:0 2px 0 #D8C5A5;color:#5A4327;}
.pk-brand{color:#3C2B18;font-size:20px;}
.pk-modal h3{color:#6B4522;}
.pk-modal p{color:#5B472F;}
.pk-rank .rk{background:#FBF4E8;border-color:#E9DCC4;}
.pk-rank .rk .rs{color:#3b2c1c;}
.pk-rank .rk.first{border-color:#E4BC63;background:#FFF7E0;}
.pk-evoopt{background:#FBF4E8;border-color:#E9DCC4;}
.pk-set-left,.pk-set-right{gap:5px;}
.pk-scard{padding:5px 11px 6px;}
.pk-hero{padding:4px 11px;}
.pk-hero h2{font-size:21px;}
.pk-snote{padding:4px 9px;line-height:1.4;font-size:10.5px;}
.pk-comp{line-height:1.4;font-size:11px;}
.pk-evodemo .chain img{width:24px;height:24px;}
.pk-evodemo .evnote{font-size:10.5px;}
.pk-startbtn{height:40px;font-size:16px;}
.pk-resumebtn{height:40px;}
.pk-optbar{display:flex;gap:8px;align-items:stretch;}
.pk-optbtn{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px;padding:5px 9px;border-radius:12px;border:1.5px solid #E0D2B8;background:#FFFDF7;text-align:left;color:#5B472F;}
.pk-optbtn b{font-size:13px;font-weight:900;color:#3B2C1C;white-space:nowrap;}
.pk-optbtn small{flex:1 1 auto;min-width:0;font-size:10.5px;font-weight:700;color:#95805F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-optbtn .sw{flex:0 0 auto;min-width:44px;text-align:center;font-size:11px;font-weight:900;border-radius:999px;padding:2px 8px;background:#EFE4D1;color:#8B7555;}
.pk-optbtn.on{border-color:#4E9E5E;background:#EEF7E8;}
.pk-optbtn.on .sw{background:#3F9553;color:#fff;}
.pk-demo-optnote{flex:0 0 auto;font-size:10.5px;font-weight:800;color:#7a6fa0;}

/* ═══════════ v2.2 — 설정 화면 리디자인(전체 적용 바 · 플레이어별 3종 칩 · 색 팔레트) · 마스터볼 강조 · 배지 이미지 ═══════════ */
.pk-setup{padding:0;}
.pk-sbody{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:7px;overflow:hidden;}
.pk-topcard{flex:0 0 58px;display:flex;align-items:center;gap:10px;min-width:0;padding:0 12px 0 13px;background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.06);}
.pk-topcard .hero{display:flex;align-items:center;gap:9px;min-width:0;}
.pk-topcard .hero-tx{display:flex;flex-direction:column;min-width:0;}
.pk-topcard .hero-tx b{font-size:22px;font-weight:900;line-height:1.05;color:#2B3F58;letter-spacing:-.5px;white-space:nowrap;}
.pk-topcard .hero-tx small{font-size:11.5px;font-weight:800;color:#7C8674;margin-top:2px;white-space:nowrap;}
.pk-cntwrap{margin-left:auto;display:flex;align-items:center;gap:8px;flex:none;}
.pk-cntlab{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:900;color:#8A6A2E;background:#FFF3D6;border:1px solid #E3C98A;border-radius:999px;padding:2px 9px 2px 3px;white-space:nowrap;}
.pk-cntlab i{width:16px;height:16px;border-radius:50%;background:#B98A2C;color:#fff;font-style:normal;font-size:10px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;line-height:1;}
.pk-cntbtns{display:flex;gap:7px;}
.pk-cntbtn2{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;line-height:1.15;padding:3px 10px;min-width:120px;border-radius:11px;border:1.5px solid #DDD5C1;background:#FFFDF7;}
.pk-cntbtn2 b{font-size:14px;font-weight:900;color:#33493C;}
.pk-cntbtn2 small{font-size:9.5px;font-weight:700;color:#7B8B80;white-space:nowrap;}
.pk-cntbtn2.on{border-color:#B98A2C;background:#FFF3D6;box-shadow:0 0 0 2px rgba(185,138,44,.2);}
.pk-cntbtn2.on b{color:#7A5510;}
.pk-mainrow{flex:1 1 auto;min-height:0;display:flex;gap:9px;}
.pk-maincard{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column;gap:6px;padding:8px 11px 9px;background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.06);}
.pk-cardhd{flex:0 0 24px;display:flex;align-items:center;gap:7px;min-width:0;font-size:14px;font-weight:900;color:#2B3F58;white-space:nowrap;}
.pk-cardhd .num{width:20px;height:20px;border-radius:50%;background:#B98A2C;color:#fff;flex:none;display:inline-flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:900;}
.pk-cardhd small{font-size:11px;font-weight:700;color:#7C8674;overflow:hidden;text-overflow:ellipsis;min-width:0;}
.pk-cardhd .hic{font-size:15px;line-height:1;flex:none;}
.pk-gbar{flex:0 0 58px;display:flex;align-items:stretch;gap:7px;min-width:0;padding:5px 7px;background:#FBF4E4;border:1.5px solid #E8D7B4;border-radius:12px;}
.pk-gbar-lab{flex:0 0 82px;display:flex;flex-direction:column;justify-content:center;gap:1px;padding-left:2px;}
.pk-gbar-lab b{font-size:13px;font-weight:900;color:#7A5510;white-space:nowrap;display:flex;align-items:center;gap:3px;}
.pk-gbar-lab span{font-size:9.5px;font-weight:800;color:#9A8466;line-height:1.25;white-space:nowrap;}
.pk-gbtn{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:0 8px;border-radius:10px;border:1.5px solid #E0D2B8;background:#FFFDF7;text-align:left;color:#3B2C1C;box-shadow:0 1.5px 0 rgba(120,90,40,.08);}
.pk-gbtn-l1{display:flex;align-items:center;gap:5px;min-width:0;}
.pk-okey{width:10px;height:10px;border-radius:3px;flex:none;background:var(--oc);box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);}
.pk-gbtn-l1 b{font-size:13.5px;font-weight:900;white-space:nowrap;letter-spacing:-.2px;}
.pk-gpill{margin-left:auto;flex:none;font-size:10px;font-weight:900;border-radius:999px;padding:1.5px 7px;white-space:nowrap;background:#EFE4D1;color:#8B7555;}
.pk-gbtn-l2{display:flex;align-items:center;gap:5px;padding-left:15px;min-width:0;}
.pk-pips{display:flex;gap:3px;flex:none;}
.pk-pips i{width:13px;height:13px;border-radius:50%;background:#F1E9DA;border:1px solid #DCCFB8;color:#B3A48B;font-style:normal;font-size:8px;font-weight:900;line-height:1;display:inline-flex;align-items:center;justify-content:center;}
.pk-pips i.on{background:var(--c);border-color:rgba(0,0,0,.18);color:#fff;}
.pk-ghint{font-size:9px;font-weight:800;color:#9A8466;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-gbtn.part{border-color:#E0A21A;background:#FFF8E8;box-shadow:0 0 0 1.5px rgba(224,162,26,.18);}
.pk-gbtn.part .pk-gpill{background:#E8963A;color:#fff;}
.pk-gbtn.all{border-color:#4E9E5E;background:#EEF7E8;box-shadow:0 0 0 1.5px rgba(78,158,94,.16);}
.pk-gbtn.all .pk-gpill{background:#3F9553;color:#fff;}
.pk-gbtn.off{border-color:#E0D2B8;background:#FFFDF7;}
.pk-gbtn:active{transform:translateY(1px);}
.pk-rows{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:6px;}
.pk-prow2{position:relative;flex:1 1 0;min-height:0;max-height:120px;min-width:0;display:flex;align-items:center;gap:7px;padding:4px 9px;border-radius:12px;border:1.5px solid #E7DAC2;border-left:5px solid var(--pcol);background:linear-gradient(90deg,var(--psoft) 0%,#FFFDF7 48%);box-shadow:0 2px 0 rgba(120,90,40,.07);}
.pk-pname{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:2px;}
.pk-nameline{position:relative;display:flex;align-items:center;gap:5px;height:33px;min-width:0;border:1.5px solid #DDD5C1;border-radius:10px;background:#FFFEFA;padding:0 6px 0 3px;}
.pk-nameline:focus-within{border-color:#B98A2C;box-shadow:0 0 0 2px rgba(185,138,44,.18);}
.pk-ndot{flex:none;width:23px;height:23px;border-radius:50%;border:none;background:transparent;display:inline-flex;align-items:center;justify-content:center;padding:0;}
.pk-ndot i{display:block;width:13px;height:13px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1.5px rgba(255,255,255,.9),0 0 0 2.5px rgba(0,0,0,.08);}
.pk-ndot.on{background:#FFF3D6;box-shadow:0 0 0 1.5px #B98A2C;}
.pk-namein{flex:1 1 auto;min-width:0;width:100%;border:none;outline:none;background:transparent;font:inherit;font-size:15px;font-weight:900;color:#2D4236;padding:0;}
.pk-ptag{flex:none;font-size:9.5px;font-weight:900;color:#8A7A62;background:#F4ECDD;border:1px solid #E5D7BD;border-radius:999px;padding:1px 6px;white-space:nowrap;}
.pk-pstatus{font-size:10px;font-weight:800;color:#8E7A5E;padding-left:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-pstatus.s-on{color:#2F8548;}
.pk-pstatus.s-mid{color:#B7760A;}
.pk-pstatus.s-off{color:#A3937B;}
.pk-palette{position:absolute;left:-4px;top:36px;z-index:40;display:grid;grid-template-columns:repeat(4,26px);gap:5px;padding:7px 8px 8px;border-radius:12px;background:#FFFDF7;border:1.5px solid #D9C7A8;box-shadow:0 8px 20px rgba(80,55,20,.28);}
.pk-palette::before{content:'플레이어 색';grid-column:1 / -1;font-size:9.5px;font-weight:900;color:#8E7A5E;line-height:1.1;margin-bottom:1px;}
.pk-swatch{width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1.5px #DCCFB8;padding:0;}
.pk-swatch.on{box-shadow:0 0 0 2.5px #3B2C1C;}
.pk-trs{flex:0 0 auto;display:flex;align-items:center;gap:3px;}
.pk-trbtn2{display:flex;align-items:center;gap:2px;height:34px;padding:0 4px 0 2px;border-radius:10px;border:1.5px solid #DDD5C1;background:#FFFDF7;font-size:10px;font-weight:900;color:#6B5B44;white-space:nowrap;}
.pk-trbtn2.on{border-color:#7A3B9C;background:#F3E9FF;box-shadow:0 0 0 2px rgba(122,59,156,.2);color:#4A2470;}
.pk-trbtn2:active{transform:translateY(1px);}
.pk-chips{flex:0 0 auto;display:flex;gap:5px;margin-left:auto;}
.pk-chip{flex:0 0 auto;height:44px;display:flex;align-items:center;gap:4px;padding:0 6px;border-radius:11px;border:2px dashed #D3C5AC;background:#FBF7EF;color:#9A8A72;text-align:left;}
.pk-chip .cico{flex:none;width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;line-height:1;background:#EFE7D8;border:1px dashed #C9BBA1;color:#A3937B;}
.pk-chip .clab{font-size:13.5px;font-weight:900;white-space:nowrap;letter-spacing:-.25px;}
.pk-chip .cst{margin-left:auto;flex:none;font-size:10px;font-weight:900;border-radius:6px;padding:1px 4px;background:#E9DFCE;color:#8B7555;line-height:1.25;}
.pk-chip.on{border:2px solid var(--oc);border-style:solid;background:var(--os);color:#33251A;box-shadow:0 2px 0 rgba(120,90,40,.16);}
.pk-chip.on .cico{background:var(--oc);border:1.5px solid var(--oc);color:#fff;}
.pk-chip.on .clab{color:#33251A;}
.pk-chip.on .cst{background:var(--oc);color:#fff;}
.pk-chip:active{transform:translateY(1px);}
.pk-footnote2{flex:0 0 18px;display:flex;align-items:center;gap:5px;font-size:10.5px;font-weight:700;color:#8E7A5E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pk-footnote2 b{color:#7A5510;font-weight:900;}
.pk-side2{flex:0 0 346px;min-width:0;min-height:0;display:flex;flex-direction:column;gap:7px;}
.pk-scard2{display:flex;flex-direction:column;gap:6px;padding:8px 11px 9px;background:#FFFDF7;border:1.5px solid #E3DCC9;border-radius:14px;box-shadow:0 2px 0 rgba(70,60,30,.06);}
.pk-scard2.grow{flex:1 1 auto;min-height:0;overflow:hidden;padding:7px 11px 8px;gap:4px;}
.pk-lg{display:flex;flex-direction:column;gap:1px;padding:3px 7px 4px;border-radius:10px;background:var(--os);border:1px solid var(--ob);}
.pk-lg-h{display:flex;align-items:center;gap:5px;min-width:0;}
.pk-lg-h .pk-okey{width:11px;height:11px;}
.pk-lg-h b{font-size:13px;font-weight:900;color:#33251A;white-space:nowrap;}
.pk-lg-demo{margin-left:auto;flex:none;font-size:9.5px;font-weight:900;border-radius:999px;padding:1px 7px;background:var(--oc);color:#fff;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.15);}
.pk-lg-l{display:flex;gap:4px;align-items:flex-start;font-size:10px;font-weight:700;line-height:1.34;color:#4E4032;}
.pk-lg-l i{flex:none;font-style:normal;font-size:8.5px;font-weight:900;border-radius:4px;padding:0 3px;line-height:14px;margin-top:1px;min-width:22px;text-align:center;background:var(--oc);color:#fff;}
.pk-lg-l b{font-weight:900;color:var(--dark,#33251A);}
.pk-lg-l.off{color:#8E7E68;}
.pk-lg-l.off i{background:#E6DACA;color:#8B7555;}
.pk-lg-l.off b{color:#6B5B44;}
.pk-st-row{display:flex;gap:6px;}
.pk-st-col{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 4px;border-radius:10px;border:1.5px solid #E7DAC2;background:#FFFEFA;}
.pk-st-col .pill{font-size:10.5px;font-weight:900;border-radius:999px;padding:2px 9px;white-space:nowrap;}
.pk-st-col .pill.allon{background:#3F9553;color:#fff;}
.pk-st-col .pill.part{background:#E8963A;color:#fff;}
.pk-st-col .pill.alloff{background:#E9DFCE;color:#8B7555;}
.pk-st-col small{font-size:9.5px;font-weight:800;color:#8A7A62;white-space:nowrap;}
.pk-st-note{font-size:10.5px;font-weight:700;color:#6B5B44;line-height:1.45;}
.pk-st-note b{color:#B7641A;font-weight:900;}
.pk-info-l{font-size:10px;font-weight:700;color:#5B4A32;line-height:1.45;}
.pk-info-l b{color:#8A5A0A;font-weight:900;}
.pk-info-chips{display:flex;flex-wrap:nowrap;gap:2px 3px;}
.pk-info-chips span{display:inline-flex;align-items:center;gap:2px;background:#FBF4E4;border:1px solid #E8D7B4;border-radius:999px;padding:1px 5px 1px 2px;font-size:9px;font-weight:900;color:#6B4A1E;white-space:nowrap;}
.pk-bottomrow{flex:0 0 56px;display:flex;gap:8px;align-items:stretch;}
.pk-startbtn2{flex:1 1 auto;height:56px;border-radius:14px;font-size:19px;font-weight:900;letter-spacing:-.2px;border:2px solid #8A5A0A;background:linear-gradient(180deg,#E0A02A,#C07E10);color:#fff;box-shadow:0 3px 0 #8A5A0A,0 5px 12px rgba(120,80,10,.25);}
.pk-startbtn2:active{transform:translateY(1px);box-shadow:0 1px 0 #8A5A0A;}
.pk-resumebtn2{flex:0 0 auto;height:56px;padding:0 20px;border-radius:14px;font-size:14px;font-weight:900;border:2px solid #D3C6AA;background:#FFFDF7;color:#5A4B30;box-shadow:0 3px 0 #D9C7A8;white-space:nowrap;}
.pk-resumebtn2:active{transform:translateY(1px);box-shadow:0 1px 0 #D9C7A8;}
.pk-muse{display:inline-flex;align-items:center;gap:3px;height:26px;padding:0 9px 0 6px;border-radius:999px;background:#f1e6ff;border:1.5px solid #c3a4e4;color:#52276f;font-size:11.5px;font-weight:900;white-space:nowrap;}
.pk-btn.primary.master{background:linear-gradient(180deg,#9a5fd0,#6b3fa0);color:#fff;border-color:#4d2578;box-shadow:0 2px 0 #3d1c60;}
.pk-resc .rc-mid{height:25px;}

/* ═══════════════════════════════════════════════════════════════════
   v2.4 — 포켓몬 스플렌더 전체 개편
   · 왼쪽 A안(4줄 덱: 전설·환상/희귀 트레이 + 3·2·1단계, 진화 규칙 칸 삭제 → 보드 630→500px)
   · 오른쪽 B안(슬림 공급처 띠 · 상대 1줄 바 · 토큰+카드 1줄 띠 · 잡은 포켓몬 5열 확대)
   · 잡은 포켓몬·예약 카드 = 2안(상단 볼 색 띠) 스타일 · 부족 힌트 제거 · 진화 OFF 힌트/팝업 금지
   · 선 플레이어 금색 왕관 '선' 배지 · 헤더 도우미 표시 요약 버튼 + 플레이어별 팝오버 · 설정 화면 정리
   애니메이션 0 · loading=lazy 0
   ═══════════════════════════════════════════════════════════════════ */

/* ── 헤더: 도우미 표시 요약 버튼 + 플레이어별 ON/OFF 팝오버 ── */
/* 진화 기회·최종 결과 팝업(.pk-overlay, z40) 중에도 헤더의 도우미 표시를 바로 누를 수 있게 헤더를 위로 */
.bg-pk-root .bg-hdr{z-index:46;}
.pk-hwrap{position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); z-index:5;}
.pk-hwrap-in{position:relative; left:auto; top:auto; transform:none;}
.pk-hsum{display:inline-flex; align-items:center; gap:5px; height:30px; padding:0 8px 0 9px; border-radius:999px; border:1.5px solid #E0D2B8; background:#FFFDF7; box-shadow:0 2px 0 #D9C7A8; font-size:11px; font-weight:900; color:#7A5510; white-space:nowrap;}
.pk-hsum:active{transform:translateY(1px); box-shadow:none;}
.pk-hsum .hsum-cap{font-size:11.5px; font-weight:900; color:#8A6A2E;}
.pk-hsum .hs{display:inline-flex; align-items:center; gap:2px; height:21px; padding:0 6px; border-radius:999px; font-size:10.5px; font-weight:900; line-height:1; white-space:nowrap; border:1px solid transparent;}
.pk-hsum .hs i{font-style:normal; font-size:10px; line-height:1;}
.pk-hsum .hs.on{background:var(--os); color:var(--dark); border-color:var(--ob);}
.pk-hsum .hs.off{background:#EFE9DF; color:#A3937B; border-color:#E0D5C2;}
.pk-hsum .hcaret{font-size:8.5px; color:#A08A6B; margin-left:1px;}
.pk-pop-catch{--oc:#2E8B4F; --os:#EAF6EC; --ob:#A9D9B6; --dark:#1F6B3A;}
.pk-pop-master{--oc:#7A3FA8; --os:#F3E8FF; --ob:#C3A4E4; --dark:#52276F;}
.pk-pop-evo{--oc:#C25F00; --os:#FFF4E4; --ob:#EDBA82; --dark:#8F4500;}
.pk-pop{position:absolute; left:50%; top:calc(100% + 10px); transform:translateX(-50%); width:420px; padding:9px 10px 9px; border-radius:14px; background:#FFFDF8; border:1.5px solid #D9C7A8; box-shadow:0 14px 32px rgba(70,45,14,.34); z-index:45; color:#3B2C1C; text-align:left;}
.pk-pop-h{display:flex; align-items:center; gap:6px; margin-bottom:5px; white-space:nowrap;}
.pk-pop-h b{font-size:13.5px; font-weight:900; color:#3C2B18;}
.pk-pop-h small{font-size:10.5px; font-weight:800; color:#8A7354;}
.pk-pop-all{margin-left:auto; display:flex; gap:4px;}
.pk-pop-all button{height:25px; padding:0 8px; border-radius:8px; font-size:11px; font-weight:900; border:1.5px solid #DCC9A8; background:#F7EFE1; color:#5A4327;}
.pk-pop-all button.on{border-color:#3F9553; background:#EEF7E8; color:#1F6B3A;}
.pk-pop-row{display:flex; align-items:center; gap:6px; height:34px; padding:0 3px; border-top:1px dashed #EADCC5;}
.pk-pop-row .pp-dot{width:11px; height:11px; border-radius:50%; flex:none;}
.pk-pop-row .pp-name{flex:1 1 auto; min-width:0; font-size:12.5px; font-weight:900; color:#3B2C1C; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}
.pk-pop-row .pp-first{flex:none; font-size:10px; font-weight:900; color:#8A5C00; background:#FFE9A6; border:1px solid #E0A21A; border-radius:999px; padding:0 5px; line-height:16px; white-space:nowrap;}
.pk-pop-row .pp-rule{flex:0 0 auto; display:inline-flex; align-items:center; gap:3px; height:25px; padding:0 6px 0 5px; border-radius:8px; font-size:11px; font-weight:900; border:1.5px solid #E0D2B8; background:#FBF6EC; color:#A3937B; white-space:nowrap;}
.pk-pop-row .pp-rule.on{border-color:var(--ob); background:var(--os); color:var(--dark);}
.pk-pop-row .pp-rule .ppst{font-size:9.5px; border-radius:999px; padding:1px 4px; background:#E9DFCE; color:#8B7555; line-height:1.25;}
.pk-pop-row .pp-rule.on .ppst{background:var(--oc); color:#fff;}
.pk-pop-foot{margin-top:4px; font-size:10.5px; font-weight:800; color:#95805F; white-space:nowrap;}

/* ── 선 플레이어 금색 왕관 배지 ── */
.pk-first{display:inline-flex; align-items:center; gap:2px; height:19px; padding:0 7px 0 3px; border-radius:999px; background:linear-gradient(180deg,#FFF1B8,#FFC84A); border:1.5px solid #C98A0E; color:#6B4200; font-size:11.5px; font-weight:900; line-height:1; box-shadow:0 1.5px 0 rgba(150,100,10,.35); white-space:nowrap; flex:0 0 auto;}
.pk-first .pf-ic{display:inline-flex; width:12px; height:12px;}
.pk-first .pf-ic svg{width:12px; height:12px; display:block;}
.pk-first.sm{height:17px; padding:0 5px 0 2px; font-size:10px; gap:1px;}
.pk-first.sm .pf-ic, .pk-first.sm .pf-ic svg{width:10px; height:10px;}

/* ── 왼쪽 A안: 4줄 덱 ── */
.bg-pk-board{flex:0 0 500px; padding-top:2px;}
.pk-rows4{height:100%; display:flex; flex-direction:column; gap:5px; min-height:0; --spr:clamp(80px, calc((100dvh - 347px) / 4), 96px);}
.pk-rows4 .bg-pk-row{flex:1 1 0; min-height:0; display:flex; gap:4px; align-items:stretch;}
.pk-rows4 .bg-pk-row>.pk-card{flex:1 1 0; min-width:0; height:auto;}
.pk-rows4 .bg-pk-row>.pk-deck{flex:0 0 40px; height:auto; border-radius:10px; gap:3px;}
.pk-rows4 .pk-deck .dp{font-size:12px; height:8px; letter-spacing:1px;}
.pk-rows4 .pk-deck .dball{width:26px; height:26px;}
.pk-rows4 .pk-deck .dl{font-size:11px;}
.pk-rows4 .pk-deck .dc{min-width:26px; height:24px; padding:1px 3px 2px; border-radius:7px;}
.pk-rows4 .pk-deck .dc i{font-size:6.6px;}
.pk-rows4 .pk-deck .dc b{font-size:10.5px;}
.pk-rows4 .pk-deck .dhint{height:15px; padding:0 5px; font-size:8px;}
/* 4줄 카드 내부(111 × ≈143) */
.pk-rows4 .pk-card .ctop{flex:0 0 28px; padding:1px 5px 0;}
.pk-rows4 .pk-card .cpts{font-size:21px;}
.pk-rows4 .pk-card .cevo{flex:0 0 15px; font-size:9.5px; padding:0 4px; gap:2px;}
.pk-rows4 .pk-card .cevo .req{font-size:9px; padding:0 3px;}
.pk-rows4 .pk-card .cevo .req .pk-svg{width:11px; height:11px;}
.pk-rows4 .pk-card .cart{padding-bottom:8px;}
.pk-rows4 .pk-card .cart img{width:var(--spr,86px); height:var(--spr,86px);}
.pk-rows4 .pk-card .ccost{flex-direction:row; flex-wrap:wrap; max-width:62px; gap:1px 3px; padding:2px 4px 2px 3px; border-top-right-radius:7px;}
.pk-rows4 .pk-card .pk-cost-chip{font-size:12px; gap:1px;}
.pk-rows4 .pk-card .ccost .pk-svg{width:13px; height:13px;}
.pk-rows4 .pk-card .cname{font-size:10.5px; padding:1px 5px; bottom:2px; right:2px; max-width:72px;}
.pk-rows4 .pk-card .canbuy{font-size:9px; padding:1px 6px; top:2px;}

/* 맨 위 줄 — 전설·환상 / 희귀 트레이(뒷면 + 공개 1장) */
.pk-rows4 .sp-row{gap:5px;}
.sp-tray{flex:1 1 0; min-width:0; min-height:0; display:flex; align-items:center; justify-content:center; gap:5px; border-radius:12px; padding:0 4px; position:relative;}
/* v2.5 — 전설·환상/희귀 트레이의 연한 보라·분홍 배경 칸 삭제(뒷면 카드만 남김) */
.sp-tray.leg, .sp-tray.rare{background:none; box-shadow:none;}
.sp-tray>.pk-card{flex:0 0 111px; height:100%;}
.sp-back{flex:0 0 56px; height:100%; border-radius:10px; border:2px solid; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; position:relative; overflow:hidden; padding:0 2px;}
.sp-back::before{content:""; position:absolute; inset:3px; border-radius:6.5px; border:1px solid rgba(255,255,255,.40); pointer-events:none;}
.sp-back.leg{background:radial-gradient(rgba(255,255,255,.15) 1px,rgba(255,255,255,0) 1.3px) 0 0/6px 6px,linear-gradient(165deg,#8a5cc9 0%,#6b3fa0 48%,#4e2680 100%); border-color:#3f1f66; box-shadow:0 3px 0 #38205e;}
.sp-back.rare{background:radial-gradient(rgba(255,255,255,.16) 1px,rgba(255,255,255,0) 1.3px) 0 0/6px 6px,linear-gradient(165deg,#e86aa6 0%,#c74885 48%,#99285e 100%); border-color:#7a1e48; box-shadow:0 3px 0 #6b1a40;}
.sp-back>*{position:relative; z-index:1;}
/* v2.5 — 뒷면 순서를 1·2·3단계와 통일: ★/✦ → 몬스터볼 엠블럼 → 타이틀 → 남은 N장 알약(세로 길이·여백 동일) */
.sp-back .smark{display:flex; align-items:center; justify-content:center; height:8px; font-size:12px; line-height:0; letter-spacing:1px; text-shadow:0 1px 1px rgba(0,0,0,.30);}
.sp-back .dball{width:26px; height:26px; display:block; filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.22));}
.sp-back .sname{font-size:11px; font-weight:900; text-align:center; line-height:1; letter-spacing:-.3px; white-space:nowrap; text-shadow:0 1px 1px rgba(0,0,0,.28);}
.sp-back .scnt{display:inline-flex; flex-direction:column; align-items:center; justify-content:center; gap:0; min-width:26px; height:24px; padding:1px 3px 2px; border-radius:7px; background:rgba(10,30,44,.30); box-shadow:inset 0 0 0 1px rgba(255,255,255,.32); line-height:1; white-space:nowrap;}
.sp-back .scnt i{font-style:normal; font-size:6.6px; font-weight:800; letter-spacing:.2px; opacity:.9; line-height:1.15;}
.sp-back .scnt b{font-size:10.5px; font-weight:900; line-height:1.1;}

/* ── 오른쪽 B안: 슬림 공급처 띠 ── */
.bg-pk-side{gap:6px; padding-top:2px;}
.bg-pk-bank{flex:0 0 38px; padding:3px 4px; gap:3px; border-radius:11px; box-shadow:0 2px 0 #DCC9A8;}
.pile-s{position:relative; flex:1 1 0; min-width:0; border-radius:8px; border:1.5px solid #E9DCC4; background:#FBF4E8; display:flex; align-items:center; justify-content:center; gap:3px; padding:0 2px;}
.pile-s .pk-svg{width:23px; height:23px; flex:none; display:block;}
.pile-s .ps-tx{display:flex; flex-direction:column; line-height:1.05; min-width:0; align-items:flex-start;}
.pile-s .ps-nm{font-size:9.5px; font-weight:800; color:#7b6444; white-space:nowrap;}
.pile-s .ps-ct{font-size:15px; font-weight:900; color:#3b2c1c; line-height:1;}
.pile-s.master{background:#F4ECFF; border-color:#CDB6EE;}
.pile-s.on{border-color:#E8963A; background:#FFF4E0; box-shadow:0 0 0 2px #FFD49A inset;}
.pile-s:disabled{opacity:.5;}
.pile-s .pick{position:absolute; top:-5px; right:-2px; background:#ff8a00; color:#fff; font-size:11px; font-weight:900; border-radius:999px; padding:0 5px; line-height:1.5; box-shadow:0 2px 4px rgba(0,0,0,.25);}

/* ── 상대 요약: 1줄 초슬림 바 (상대마다 한 줄) ── */
.pk-opps{flex:0 0 auto; display:flex; flex-direction:column; gap:3px;}
.pk-opp1{position:relative; flex:0 0 28px; height:28px; min-width:0; display:flex; align-items:center; gap:4px; background:#FFFCF6; border:2px solid #E6D8C0; border-radius:10px; padding:0 6px 0 5px; box-shadow:0 1.5px 0 #DCC9A8; white-space:nowrap; overflow:hidden;}
.pk-opp1 .pdot{flex:0 0 9px; width:9px; height:9px; border-radius:50%;}
.pk-opp1 .o1-name{flex:0 1 auto; min-width:0; font-size:12.5px; font-weight:900; color:#3b2c1c; overflow:hidden; text-overflow:ellipsis;}
.pk-opp1 .o1-ev{flex:none; font-size:10.5px; font-weight:900; color:#3B2C1C;}
.pk-opp1 .o1-lb{flex:none; font-size:9.5px; font-weight:800; color:#9a8466; margin-left:5px;}
.pk-opp1 .opp-g{flex:none; display:inline-flex; align-items:center; font-size:11px; font-weight:900; color:#4a361e;}
.pk-opp1 .opp-g .pk-svg{width:13px; height:13px; flex:none;}
.pk-opp1 .opp-g.zero{opacity:.32;}
.pk-opp1 .o1-score{margin-left:auto; flex:none; font-size:12.5px; font-weight:900; color:#fff; background:#8a7354; border-radius:999px; padding:0 9px; line-height:1.65;}
.pk-opp1.clickable{cursor:pointer;}
.pk-opp1.clickable:hover{border-color:#C98A2E; background:#FFF6E2;}
.pk-opp1.viewing{border-color:var(--pcol,#C98A2E); box-shadow:0 0 0 2px rgba(201,138,46,.28),0 1.5px 0 #DCC9A8; background:#FFF8EA;}

/* ── 내 상황판 ── */
.pk-me{gap:3px; padding:4px 5px 5px;}
.pk-me-hd{flex:0 0 28px; gap:6px;}
.pk-me-hd .mname{font-size:19px;}
.pk-me-hd .mscore{font-size:19px;}
.pk-me-hd .mturn{font-size:10.5px;}
.pk-strip{flex:0 0 34px; display:flex; align-items:center; gap:3px; background:#FBF4E8; border:1.5px solid #E9DCC4; border-radius:10px; padding:0 5px; min-width:0;}
.strip-lab{flex:none; height:24px; padding:0 6px; border-radius:999px; display:inline-flex; align-items:center; font-size:10px; font-weight:900;}
.strip-lab.tok{background:#EFE4D1; color:#6B4A33; border:1px solid #DCC9A8;}
.strip-lab.bon{background:#FFEACB; color:#8A5200; border:1px solid #E5BF7C; border-radius:7px;}
.tk{flex:0 0 29px; width:29px; height:29px; border-radius:50%; border:1.5px solid #DCC9A8; background:#FFFDF8; display:inline-flex; flex-direction:column; align-items:center; justify-content:center; line-height:1;}
.tk .pk-svg{width:14px; height:14px;}
.tk b{font-size:11px; font-weight:900; line-height:1; margin-top:-1px;}
.tk.zero{opacity:.32;}
.tk.ret{border-color:#ff7a00; background:#fff1dc; box-shadow:0 0 0 3px #ffb35c; cursor:pointer;}
.bc{flex:0 0 27px; width:27px; height:27px; border-radius:8px; border:1.5px solid #DCC9A8; background:linear-gradient(180deg,#ffffff,#F6EEDF); display:inline-flex; flex-direction:column; align-items:center; justify-content:center; line-height:1;}
.bc .pk-svg{width:13px; height:13px;}
.bc b{font-size:10.5px; font-weight:900; line-height:1; margin-top:-1px;}
.bc.zero{opacity:.32;}
.strip-tot{font-size:11.5px; font-weight:900; color:#7b6444; margin-left:1px;}
.strip-div{width:1.5px; height:20px; background:#E2D3B8; margin:0 3px; flex:none;}
.strip-evo{font-size:11px; font-weight:900; color:#7a6fa0; margin-left:auto; white-space:nowrap;}

/* ── 잡은 포켓몬 (2안 · 상단 볼 색 띠) ── */
.pk-caught-h{flex:0 0 22px;}
.pk-caught-h b{font-size:14.5px;}
.pk-caught-ready{font-size:11.5px; padding:0 8px; line-height:19px;}
.pk-caught-evo{font-size:11.5px;}
.bcol-h{flex:0 0 30px; height:30px;}
.bcol-h .bh1{font-size:12px; gap:3px;}
.bcol-h .bh1 .pk-svg{width:16px; height:16px;}
.bcol-h small{font-size:10.5px;}
/* v2.4 — 카드가 열 높이를 넘으면 열 내부에서 세로 스크롤(문서 스크롤 0 유지 · 스크롤바는 슴김) */
.bcol-cards{padding:3px 3px 3px; overflow-y:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none;}
.bcol-cards::-webkit-scrollbar{display:none;}
/* v2.5 — 잡은 포켓몬 카드: ✓·진화! 배지 삭제 → → 대상 [볼]×N 글씨·볼 아이콘 확대 · 진화 ON(ready)은 볼 색 테두리 강조 */
.acard{position:relative; flex:0 0 auto; height:58px; margin-top:-6px; padding:0; border:1px solid #E6D8C0; border-radius:8px; background:#FFFCF6; display:flex; flex-direction:column; justify-content:flex-start; overflow:hidden; box-shadow:0 1px 0 rgba(90,60,20,.10);}
.acard:first-child{margin-top:0;}
.acard.tap{cursor:pointer;}
.acard.tap:active{transform:scale(.985);}
.acard .k-top{height:24px; flex:none; display:flex; align-items:center; gap:2px; padding:0 4px 0 3px; background:linear-gradient(180deg,var(--btop,#999),var(--bdark,#555)); border-radius:7px 7px 0 0; text-shadow:var(--btsh,none);}
.acard .ac-spr{width:19px; height:19px; border-radius:50%; background:#fff; border:none; box-shadow:0 0 0 1px rgba(0,0,0,.16); display:flex; align-items:center; justify-content:center; flex:none; overflow:hidden;}
.acard .ac-spr img{width:23px; height:23px; object-fit:contain; display:block;}
.acard .ac-name{flex:1 1 auto; min-width:0; display:block; font-size:12px; font-weight:900; line-height:1; color:var(--bink,#fff); white-space:nowrap; overflow:hidden; letter-spacing:-.5px;}
.acard .ac-pv{flex:none; display:inline-block; font-size:9.5px; font-weight:900; line-height:14px; padding:0 3px; border-radius:5px; white-space:nowrap;}
.acard .k-mid{height:28px; flex:none; display:flex; align-items:center; gap:2px; padding:0 3px 0 4px; min-width:0; overflow:hidden;}
.acard .ac-arrow{flex:none; display:inline-block; font-size:13px; font-weight:900; color:#C98A2E; line-height:1; margin-right:1px;}
.acard .ac-tgt{flex:none; display:inline-block; font-size:16px; font-weight:900; color:#7A4200; line-height:1; white-space:nowrap; letter-spacing:-.6px;}
.acard.lt .ac-tgt{font-size:13.5px; letter-spacing:-.8px;}
.acard.lt5 .ac-tgt{font-size:12px; letter-spacing:-.9px;}
.acard .ac-notgt{flex:none; display:inline-block; font-size:12px; font-weight:900; color:#A18B6E; line-height:1; white-space:nowrap; letter-spacing:-.4px;}
.acard .ac-cond{flex:none; display:inline-flex; align-items:center; gap:1px; margin-left:2px; font-size:13px; font-weight:900; color:#6B563B; line-height:1; white-space:nowrap; letter-spacing:-.2px;}
.acard .ac-cond .pk-svg{width:15px; height:15px; flex:none;}
.acard .k-band{flex:1 1 auto; min-height:0; background:linear-gradient(180deg,var(--bb2,#eee),var(--bb1,#fff)); border-radius:0 0 7px 7px;}
.acard.ready{border-color:var(--btop,#E07B00); background:#FFFCF6; box-shadow:0 0 0 2px var(--btop,#E07B00),0 0 9px var(--btop,#E07B00); z-index:2;}
.acard.ready .k-mid{background:#FFF8E6;}
.acard.ready .ac-tgt{color:#7A4200;}
.acard.ready .ac-cond{color:#B06600;}
.bcol-empty{font-size:11px;}

/* ── 예약 포켓몬 (2안 · 상단 볼 색 띠) ── */
.pk-res{gap:3px;}
.pk-sec{font-size:12px;}
.pk-sec small{font-size:10.5px;}
.res-row{display:flex; gap:6px;}
.pk-resc{flex:1 1 0; min-width:0; height:66px; border-radius:11px; border:1.5px solid #E6D8C0; background:#FFFCF6; position:relative; padding:0; text-align:left; display:flex; flex-direction:column; overflow:hidden; box-shadow:0 2px 0 rgba(120,80,30,.16);}
.pk-resc .rc-top{flex:0 0 26px; height:26px; display:flex; align-items:center; gap:3px; padding:0 5px 0 4px; min-width:0; background:linear-gradient(180deg,var(--btop,#999),var(--bdark,#555)); border-radius:9px 9px 0 0; text-shadow:var(--btsh,none);}
.pk-resc .rc-spr{flex:none; width:21px; height:21px; border-radius:50%; background:#fff; box-shadow:0 0 0 1px rgba(0,0,0,.16); display:flex; align-items:center; justify-content:center; overflow:hidden;}
.pk-resc .rc-spr img{width:25px; height:25px; object-fit:contain; display:block;}
.pk-resc .rc-name{flex:0 1 auto; min-width:0; display:block; font-size:13.5px; font-weight:900; color:var(--bink,#fff); white-space:nowrap; overflow:hidden; line-height:1; letter-spacing:-.4px;}
.pk-resc .rc-pv{flex:none; display:inline-block; font-size:10.5px; font-weight:900; line-height:15px; padding:0 5px; border-radius:6px; white-space:nowrap;}
.pk-resc .rc-canbuy{flex:none; margin-left:auto; font-size:9px; font-weight:900; color:#fff; background:#12903f; border-radius:999px; padding:1px 6px; line-height:1.3; white-space:nowrap;}
.pk-resc .rc-mid{flex:1 1 auto; height:auto; min-height:0; display:flex; align-items:center; gap:4px; padding:1px 5px 2px 6px; min-width:0;}
.pk-resc .rm-l2{flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden;}
.pk-resc .rm-arrow{flex:none; font-size:10.5px; font-weight:900; color:#C98A2E; line-height:1;}
.pk-resc .rm-tgt{flex:none; font-size:12px; font-weight:900; color:#7A4200; letter-spacing:-.3px; line-height:1; white-space:nowrap;}
.pk-resc.lt .rm-tgt{font-size:11px; letter-spacing:-.5px;}
.pk-resc .rm-cnd{flex:none; display:inline-flex; align-items:center; gap:1px; font-size:9.5px; font-weight:900; color:#6B563B; background:#F1E7D6; border-radius:5px; padding:0 4px; line-height:1.5; box-shadow:inset 0 0 0 1px #E0CFB2;}
.pk-resc .rm-cnd .pk-svg{width:11px; height:11px;}
.pk-resc .rm-none{font-size:10.5px; font-weight:900; color:#9A8466; white-space:nowrap;}
.pk-resc .rm-cost{flex:0 0 auto; display:grid; grid-template-columns:repeat(2,auto); gap:1px 3px; padding:2px 3px; border-radius:8px; background:rgba(255,255,255,.78); border:1.2px solid rgba(160,130,80,.3);}
.pk-resc .rm-cost .pk-cost-chip{font-size:11.5px; gap:1px;}
.pk-resc .rm-cost .pk-svg{width:12px; height:12px;}
.pk-resc .rc-band{flex:0 0 4px; background:linear-gradient(180deg,var(--bb2,#eee),var(--bb1,#fff));}
.pk-resc.empty{align-items:center; justify-content:center; border:2px dashed #DCC9A8; background:repeating-linear-gradient(135deg,#F6EEDF 0 6px,#FCF7EC 6px 12px); box-shadow:none; font-size:11px; font-weight:800; color:#a8977b;}
.pk-resc.aff{border:2.5px solid #0f9d4e; box-shadow:0 0 0 2px #86efac,0 0 10px rgba(24,180,90,.45),0 2px 0 rgba(120,80,30,.14);}
.pk-resc.sel{outline:3px solid #ff9d00; outline-offset:-1px;}

/* ── 설정(메인) 화면 정리: 중복 제목 삭제 · 인원수 왼쪽 · 시작 버튼 스플렌더 느낌으로 축소 ── */
.pk-topcard{flex:0 0 52px; padding:0 12px; gap:9px;}
.pk-set-sub{margin-left:auto; display:flex; align-items:center; gap:6px; white-space:nowrap;}
.pk-set-sub .pk-svg{width:22px; height:22px; flex:none;}
.pk-set-sub small{font-size:12px; font-weight:800; color:#7C8674; white-space:nowrap;}
.pk-bottomrow{flex:0 0 52px; gap:8px; align-items:stretch;}
.pk-ruleline{flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:7px; padding:0 13px; background:#FBF4E4; border:1.5px solid #E8D7B4; border-radius:13px; font-size:12px; font-weight:800; color:#6B4A1E; white-space:nowrap; overflow:hidden;}
.pk-ruleline .gic{font-size:16px; line-height:1; flex:none;}
.pk-ruleline b{color:#B7641A; font-weight:900;}
.pk-ruleline .sep{color:#C9B98F; margin:0 3px;}
.pk-startbtn2{flex:0 0 300px; height:52px; border-radius:14px; font-size:19px; font-weight:900; letter-spacing:-.2px; border:2px solid #8A5A0A; background:linear-gradient(180deg,#E0A02A,#C07E10); color:#fff; box-shadow:0 3px 0 #8A5A0A,0 5px 12px rgba(120,80,10,.25);}
.pk-startbtn2:active{transform:translateY(1px); box-shadow:0 1px 0 #8A5A0A;}
.pk-resumebtn2{flex:0 0 auto; height:52px; padding:0 15px; border-radius:14px; font-size:13px; font-weight:900; border:2px solid #d3c6aa; background:#fffdf7; color:#5a4b30; box-shadow:0 3px 0 #e2d7c2; white-space:nowrap;}
.pk-resumebtn2:active{transform:translateY(1px); box-shadow:0 1px 0 #e2d7c2;}
.pk-prow2 .pk-first{height:21px; font-size:12px;}

/* ═══════════════════════════════════════════════════════════════════
   v2.5 — 공급처 몬스터볼·토큰/카드 띠 확대(스크롤 0 유지) · 직접 탭 진화 · 힐볼/퀵볼 흰 글씨
   ═══════════════════════════════════════════════════════════════════ */
.bg-pk-bank{flex:0 0 44px; padding:3px 5px; gap:4px;}
.pile-s .pk-svg{width:27px; height:27px;}
.pile-s .ps-nm{font-size:10.5px;}
.pile-s .ps-ct{font-size:18px;}
.pk-strip{flex:0 0 40px; gap:4px; padding:0 5px;}
.strip-lab{height:28px; padding:0 7px; font-size:11px;}
.tk{flex:0 0 34px; width:34px; height:34px;}
.tk .pk-svg{width:17px; height:17px;}
.tk b{font-size:13px;}
.bc{flex:0 0 32px; width:32px; height:32px;}
.bc .pk-svg{width:16px; height:16px;}
.bc b{font-size:12.5px;}
.strip-tot{font-size:13px;}
.strip-div{height:24px; margin:0 2px;}
.strip-evo{font-size:12.5px;}
/* 진화 대상 선택 팝업(2장 이상일 때만) */
.pk-modal.pk-evopick{max-width:560px;}
.pk-evopick .pk-evoopt{padding:6px 9px;}
.pk-evopick .pk-evoopt .evimgs img{width:48px; height:48px;}
.pk-evopick .pk-evoopt .evtxt{font-size:14px;}
.pk-evopick .pk-evoopt .evtxt small{font-size:11.5px;}
.pk-evopick .pk-evoopt .pk-btn{height:36px; padding:0 14px; font-size:13.5px;}

/* ═══════════════════════════════════════════════════════════════════
   v2.6 — 진화 청록 테두리 · 전설·환상 두 줄 · 힐볼 베이비핑크 띠 ·
          플레이어판 B안 통합(토큰/카드/합 머리글 · 헤더 토큰/마스터볼 배지) ·
          잡은 카드 전설·환상/희귀 알약 배지 · 진화 예정 이름 글씨 비율 ·
          진화 대상 직접 탭 표시 · 18점 달성 알림 팝업
   ═══════════════════════════════════════════════════════════════════ */

/* 1) 진화 가능 테두리 — #00B8A9 청록 (3px 상당 + 옅은 청록 외곽선) · 포획(초록)/마스터볼(보라)과 구분 */
.acard.ready{border-color:#FF6B00;box-shadow:0 0 0 2px #FF6B00,0 0 0 4px rgba(255,107,0,.22),0 0 10px rgba(255,107,0,.42);z-index:2;}

/* 2) 왼쪽 전설·환상 덱 뒷면 — '전설' / '환상' 두 줄 */
.sp-back .sname.two{white-space:normal;line-height:1.14;font-size:11px;letter-spacing:-.2px;}

/* 3·5) 잡은 포켓몬 5열 머리글 (B안) — 볼 이름 · 합 N 칩 / 토큰 N(흰 알약) · 카드 N(볼 색) */
.pk-me .bcol-h{flex:0 0 46px;height:46px;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:2px;padding:2px 3px 3px;overflow:hidden;}
.pk-me .bcol-h .bh1{display:flex;align-items:center;gap:3px;height:16px;font-size:inherit;font-weight:900;color:#3b2c1c;white-space:nowrap;}
.pk-me .bcol-h .bh1 .pk-svg{width:16px;height:16px;flex:none;}
.pk-me .bcol-h .bhname{font-size:12.5px;font-weight:900;color:#3b2c1c;letter-spacing:-.2px;line-height:1;}
.pk-me .bcol-h .bhsum{margin-left:auto;display:inline-flex;align-items:center;gap:2px;height:17px;padding:0 6px;border-radius:999px;background:rgba(255,255,255,.82);border:1px solid #DCC9A8;color:#6B5334;}
.pk-me .bcol-h .bhsum .lb{font-size:9px;font-weight:800;color:#8a7456;line-height:1;}
.pk-me .bcol-h .bhsum b{font-size:13px;font-weight:900;color:#3B2C1C;line-height:1;}
.pk-me .bcol-h.w2 .bh1{gap:2px;}
.pk-me .bcol-h.w2 .bhname{font-size:11.5px;}
.pk-me .bcol-h.w2 .bhsum{padding:0 4px;}
.pk-me .bcol-h.w2 .bhsum b{font-size:12px;}
.pk-me .bcol-h .bh2{display:flex;align-items:center;justify-content:center;gap:4px;height:23px;}
.pk-me .tpill{flex:none;display:inline-flex;align-items:center;gap:2px;height:23px;padding:0 6px;border-radius:999px;background:#fff;border:1.5px solid #D8C6A8;color:#3B2C1C;box-shadow:0 1px 0 rgba(120,90,50,.08);white-space:nowrap;}
.pk-me .tpill .lb{font-size:9px;font-weight:800;color:#7b6444;line-height:1;}
.pk-me .tpill b{font-size:16px;font-weight:900;line-height:1;}
.pk-me .tpill.zero{background:#F8F3EA;}
.pk-me .tpill.zero b{color:#9C8A70;}
.pk-me .tpill.ret{border-color:#ff7a00;background:#fff1dc;box-shadow:0 0 0 2px #ffb35c;cursor:pointer;}
.pk-me .bpill{flex:none;display:inline-flex;align-items:center;gap:2px;height:23px;padding:0 6px;border-radius:6px;background:linear-gradient(180deg,var(--bt,#999),var(--btline,#555));color:var(--btink,#fff);text-shadow:var(--btsh,none);white-space:nowrap;}
.pk-me .bpill .lb{font-size:9px;font-weight:800;line-height:1;opacity:.96;}
.pk-me .bpill b{font-size:16px;font-weight:900;line-height:1;}

/* 5) 플레이어 헤더 줄 오른쪽(점수 왼쪽) — 토큰 N/10 · 마스터볼 N */
.pk-me-hd .mscore{margin-left:0;}
.pk-mstats{margin-left:auto;display:flex;align-items:center;gap:4px;flex:0 0 auto;white-space:nowrap;}
.pk-stat{display:inline-flex;align-items:center;gap:2px;height:24px;border-radius:999px;font-weight:900;white-space:nowrap;}
.pk-stat.tok{background:#FFF4DC;border:1.5px solid #D3A34A;color:#5B3A00;padding:0 8px 0 7px;gap:3px;}
.pk-stat.tok .lb{font-size:10px;color:#8A6A2E;}
.pk-stat.tok b{font-size:17px;line-height:1;color:#3B2C1C;}
.pk-stat.tok i{font-style:normal;font-size:11.5px;font-weight:800;color:#7B6444;}
.pk-stat.mas{background:#F3ECFF;border:1.5px solid #B48CE0;color:#52276F;padding:0 8px 0 4px;}
.pk-stat.mas .pk-svg{width:17px;height:17px;display:block;flex:none;}
.pk-stat.mas .lb{font-size:10px;}
.pk-stat.mas b{font-size:17px;line-height:1;}

/* 4) 진화 대상 2장 이상 직접 선택 — 보드·예약 카드에 #00B8A9 청록 테두리 */
.pk-card.evotgt{border:3px solid #FF6B00;box-shadow:0 0 0 2px #FFD2AE,0 0 0 5px rgba(255,107,0,.22),0 0 14px rgba(255,107,0,.45),0 3px 0 rgba(20,30,60,.2);cursor:pointer;z-index:3;}
.pk-card.evotgt .canbuy{background:#C24A00;}
.pk-resc.evotgt{border:2.5px solid #FF6B00;box-shadow:0 0 0 2px #FFD2AE,0 0 0 4px rgba(255,107,0,.22),0 0 10px rgba(255,107,0,.42);cursor:pointer;z-index:3;}

/* 6) 잡은 카드 전설·환상(보라)·희귀(분홍) 알약 배지 */
.acard .ac-pill{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0 8px;border-radius:999px;color:#fff;font-size:11px;font-weight:900;letter-spacing:-.3px;line-height:1;white-space:nowrap;}
.acard .ac-pill.leg{background:#6B3FA0;}
.acard .ac-pill.rare{background:#C74885;}

/* 7) 진화 예정 이름 글씨 — 현재 포켓몬 이름(12px) 이하 · 길면 자동으로 더 작게 */
.acard .ac-tgt{font-size:12px;letter-spacing:-.4px;}
.acard.lt .ac-tgt{font-size:11.5px;letter-spacing:-.5px;}
.acard.lt5 .ac-tgt{font-size:11px;letter-spacing:-.6px;}
.acard.lt6 .ac-tgt{font-size:10px;letter-spacing:-.6px;}

/* 8) 18점 첫 달성 알림 팝업 */
.pk-modal.pk-endnotice{max-width:520px;}
.pk-endlist{display:flex;flex-direction:column;gap:5px;margin:9px 0 4px;}
.pk-endrow{display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:10px;border:2px solid #E9DCC4;background:#FBF4E8;font-weight:800;font-size:13.5px;}
.pk-endrow.trig{border-color:#E4BC63;background:#FFF7E0;}
.pk-endrow .pdot{flex:0 0 11px;width:11px;height:11px;border-radius:50%;}
.pk-endrow b{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:900;color:#3B2C1C;}
.pk-endrow .pk-endtag{flex:none;font-size:10px;font-weight:900;color:#fff;background:linear-gradient(180deg,#e0a02a,#c07e10);border-radius:999px;padding:1px 7px;line-height:1.4;white-space:nowrap;}
.pk-endrow .pk-endsc{flex:none;font-size:12px;font-weight:900;color:#16327a;margin-left:auto;white-space:nowrap;}
.pk-endrow .pk-endleft{flex:none;min-width:76px;text-align:center;font-size:12px;font-weight:900;color:#fff;background:#2a63e0;border-radius:999px;padding:1px 9px;line-height:1.5;white-space:nowrap;}
.pk-endrow .pk-endleft.done{background:#E6DACA;color:#7b6444;}
.pk-modal .pk-endhint{margin:4px 0 0;font-size:11.5px;font-weight:800;color:#7b6444;}
.pk-modal .pk-endnote-warn{font-size:12.5px;font-weight:900;color:#8a5200;background:#FFF4DC;border:1px solid #E8C77A;border-radius:9px;padding:5px 9px;margin:5px 0 0;}

/* ═══════════════════════════════════════════════════════════════════
   v2.7 — 상단 버튼 캐스캐디아 통일 · 상대 상황 띠 확대 · '잡은 포켓몬 N마리' 줄 삭제 ·
          ✨ 진화 알약 · '토큰'→'볼' 용어 통일 · 5열 머리 여유 · 이름 확대 · ♀/♂ SVG
   ═══════════════════════════════════════════════════════════════════ */

/* 1) 상단 헤더 버튼 3종 — 캐스캐디아(.cs-homebtn / .cs-btn)와 100% 동일 */
.bg-pk-root .bg-hdr .bg-hbtn{height:34px;padding:0 12px;border-radius:11px;font-size:14px;font-weight:700;letter-spacing:normal;gap:6px;background:#FFFDF7;color:#33493C;border:1px solid #D9D1BD;box-shadow:0 2px 0 #E3DCC9;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;}
.bg-pk-root .bg-hdr .bg-hbtn.bg-hhome{font-weight:800;padding:0 14px;gap:normal;border:1.5px solid #D9D1BD;background:#FFFDF7;color:#33493C;box-shadow:0 2px 0 #E3DCC9;}
.bg-pk-root .bg-hdr .bg-hbtn:hover:not(:disabled):not(.bg-hhome){background:#FFFFFF;}
.bg-pk-root .bg-hdr .bg-hbtn[data-bg-hdr="new"]{background:#F6E3B4;border-color:#D9B25C;color:#6A4B10;}
.bg-pk-root .bg-hdr .bg-hbtn[data-bg-hdr="new"]:hover{background:#F6E3B4;filter:brightness(1.03);}
.bg-pk-root .bg-hdr .bg-hbtn:active{transform:translateY(1px);box-shadow:none;}
.bg-pk-root .bg-hic{width:1em;height:1em;display:inline-block;vertical-align:-0.14em;flex:none;}
/* 껍데기 없이 단독 실행할 때의 폴백 헤더(.pk-top)도 같은 모양 */
.pk-hbtn{height:34px;padding:0 12px;border-radius:11px;font-size:14px;font-weight:700;letter-spacing:normal;gap:6px;background:#FFFDF7;border:1px solid #D9D1BD;box-shadow:0 2px 0 #E3DCC9;color:#33493C;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;}
.pk-hbtn.home{font-weight:800;padding:0 14px;border:1.5px solid #D9D1BD;}
.pk-hbtn.gold{background:#F6E3B4;border-color:#D9B25C;color:#6A4B10;}
.pk-hbtn:active{transform:translateY(1px);box-shadow:none;}

/* 2) 다른 플레이어 1줄 요약 — 높이·폰트·아이콘 확대 */
.pk-opps{gap:4px;}
.pk-opp1{flex:0 0 38px;height:38px;gap:5px;padding:0 8px 0 6px;border-radius:11px;}
.pk-opp1 .pdot{flex:0 0 11px;width:11px;height:11px;}
.pk-opp1 .o1-name{font-size:14px;}
.pk-opp1 .o1-ev{font-size:12px;}
.pk-opp1 .o1-lb{font-size:10.5px;margin-left:6px;}
.pk-opp1 .opp-g{font-size:12.5px;gap:1px;}
.pk-opp1 .opp-g .pk-svg{width:15px;height:15px;}
.pk-opp1 .o1-score{font-size:14px;padding:0 10px;line-height:1.6;}
.pk-opp1 .pk-first{height:20px;font-size:12px;padding:0 7px 0 3px;}
.pk-opp1 .pk-first .pf-ic,.pk-opp1 .pk-first .pf-ic svg{width:13px;height:13px;}

/* 3) 내 상황판 헤더 — [✨ 진화 N] [볼 N/10] [마스터볼 N] [점수] 알약 통일 */
.pk-stat.evo{background:#FFF4E4;border:1.5px solid #EDBA82;color:#C25F00;padding:0 8px 0 6px;gap:3px;}
.pk-stat.evo .evi{font-size:11px;line-height:1;}
.pk-stat.evo .lb{font-size:10px;color:#C25F00;}
.pk-stat.evo b{font-size:17px;line-height:1;color:#C25F00;}

/* 4) 잡은 포켓몬 머리줄 — 내용이 있을 때만 얇게 */
.pk-caught-h{flex:0 0 20px;}

/* 5) 5열 상단 분류칸 세로 여유 확대 (46 → 56px) */
.pk-me .bcol-h{flex:0 0 56px;height:56px;gap:3px;padding:5px 3px 5px;}
.pk-me .bcol-h .bh1{flex:0 0 18px;height:18px;}
.pk-me .bcol-h .bh2{flex:0 0 25px;height:25px;}

/* 6) 잡은 몬스터 카드 이름 살짝 확대 (12 → 13px) */
.acard .ac-name{font-size:13px;letter-spacing:-.55px;}

/* 7) ♀/♂ 인라인 SVG 기호 */
.gsex{display:inline-block;width:.75em;height:1em;vertical-align:-.12em;margin-left:1px;flex:none;}

/* ═══════════════════════════════════════════════════════════════════
   v2.8 — 진화 #FF6B00 · 알약 순서/색 통일 · 5열 머리 볼 아이콘 ·
          오프라인 AI 1인 모드(난이도 선택 · AI 차례 요약 배너 · 강조)
   ═══════════════════════════════════════════════════════════════════ */

/* 1) 5열 머리 [볼그림 N] [카드 N] — '볼' 글자 대신 볼 아이콘 */
.pk-me .tpill{padding:0 7px 0 5px;gap:3px;}
.pk-me .tpill .pk-svg{width:17px;height:17px;flex:none;display:block;}
.pk-me .bcol-h.w2 .tpill .pk-svg{width:15px;height:15px;}
.pk-me .bcol-h.w2 .tpill{padding:0 5px 0 4px;gap:2px;}

/* 2) 상대 띠 ✨ 진화(갈색) · AI 표식 */
.pk-opp1 .o1-ev{color:#3B2C1C;}
.pk-opp1 .o1-ai{flex:none;font-size:10px;font-weight:900;color:#fff;background:linear-gradient(180deg,#7C8DB5,#5B6B8C);border-radius:999px;padding:0 6px;line-height:1.55;white-space:nowrap;}

/* 3) 설정 화면 — 1인 (vs AI) · AI 난이도(쉬움 · 보통 · 어려움)
      v2.8.1: 스플렌더(.sp-airow) 스타일 AI 플레이어 줄 + 같은 칩 버튼·배치·톤 */
.pk-cntbtn2.ai b{letter-spacing:-.3px;}
.pk-cntbtn2.ai.on{border-color:#2a63e0;background:#EAF1FF;box-shadow:0 0 0 2px rgba(42,99,224,.18);}
.pk-cntbtn2.ai.on b{color:#1B46B0;}
.pk-airow2 .pk-ainameline{border-color:transparent;background:transparent;padding:0 4px 0 2px;}
.pk-airow2 .pk-ai-ndot{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;border-radius:50%;font-size:12px;line-height:1;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px rgba(91,74,138,.35);}
.pk-airow2 .pk-ainame{flex:1 1 auto;min-width:0;font-size:15px;font-weight:900;color:#2D2A4A;white-space:nowrap;}
.pk-aidiff .pk-chip{width:96px;}
.pk-ai-note{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:12px;background:#EEF4FF;border:1.5px dashed #A9C2F2;font-size:12.5px;font-weight:800;color:#2B3F58;line-height:1.45;}
.pk-ai-note .ain{font-size:19px;line-height:1;flex:none;}
.pk-ai-note b{color:#1B46B0;}

/* 4) AI 차례 — 행동 요약 배너(하단 바 변형) + 보드·카드 강조(정적 · 애니메이션 0) */
.bg-pk-bar.ai-ban{background:linear-gradient(90deg,#FFF1D2 0%,#FFF9EC 46%,#FFFCF6 100%);border-color:#D9A441;box-shadow:0 2px 0 #C98A2E;}
.bg-pk-bar.ai-ban .ai-ban-ic{flex:none;width:28px;height:28px;border-radius:50%;background:#3B4B6B;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;}
.bg-pk-bar.ai-ban .who{display:flex;align-items:center;gap:5px;font-size:12.5px;color:#6B4A1E;}
.bg-pk-bar.ai-ban .who b{font-weight:900;color:#3B2C1C;}
.bg-pk-bar.ai-ban .ai-lvtag{font-size:10px;font-weight:900;color:#fff;background:#8a7354;border-radius:999px;padding:1px 7px;line-height:1.45;}
.bg-pk-bar.ai-ban .msg{font-size:13.5px;font-weight:900;color:#3B2C1C;}
.pk-btn.ai-go{background:linear-gradient(180deg,#F2B640,#DD8F00);color:#3d2600;border-color:#b97800;box-shadow:0 2px 0 #9a6400;font-size:13.5px;height:32px;padding:0 14px;}
.pk-btn.ai-go:active{transform:translateY(1px);box-shadow:none;}
/* v2.8.3 — AI 행동 강조는 전부 '한 줄 실선 3px · AI 색(--aihi)' 테두리 하나만.
   outline·0 0 0 링·바탕 테두리와 겹쳐 보이던 두 줄을 모두 없앤다. */
.pile-s.ai-hi{border:3px solid var(--aihi,#d8394a);background:#FFF4E0;box-shadow:none;outline:none;}
.pk-card.ai-hi{border:3px solid var(--aihi,#d8394a);box-shadow:none;outline:none;}
.acard.ai-hi{border:3px solid var(--aihi,#d8394a);box-shadow:none;outline:none;z-index:4;}
.pk-resc.ai-hi{border:3px solid var(--aihi,#d8394a);box-shadow:none;outline:none;z-index:4;}
.pk-me .tpill.ai-hi{border:3px solid var(--aihi,#d8394a);box-shadow:none;outline:none;}
.pk-me .pk-stat.tok.ai-hi,.pk-me .pk-stat.evo.ai-hi,.pk-me .pk-stat.mas.ai-hi{border:3px solid var(--aihi,#d8394a);box-shadow:none;outline:none;}

/* ═══════════════════════════════════════════════════════════════════
   v2.8.2 — 진화 중앙 팝업(오프라인 CSS/SVG · 유한 애니메이션만, infinite 0)
   v2.8.3 — 실제 보드 카드(cardHtml) 디자인 그대로 · 동그라미 없는 화살표 · +점수/총점 삭제 ·
            반짝임 배지 타이틀 · 확인 버튼 정중앙 정렬
   ═══════════════════════════════════════════════════════════════════ */
.pk-overlay.pk-evo-ov{z-index:60;background:radial-gradient(circle at 50% 44%,rgba(86,52,150,.62) 0%,rgba(14,10,38,.78) 72%);animation:pkEvoFade .22s ease-out 1 both;}
.pk-evopop{position:relative;width:min(560px,100%);max-height:100%;overflow:hidden;padding:16px 24px 12px;border-radius:26px;border:3px solid #EDB23A;background:linear-gradient(180deg,#FFFEF8 0%,#FFF6DD 58%,#FFE8B2 100%);box-shadow:0 24px 60px rgba(12,8,36,.55),inset 0 2px 0 rgba(255,255,255,.95);text-align:center;cursor:pointer;animation:pkEvoPop .46s cubic-bezier(.2,1.35,.4,1) 1 both;}
.pk-evo-rays{position:absolute;left:50%;top:48%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;pointer-events:none;background:repeating-conic-gradient(from 0deg,rgba(255,200,70,.30) 0deg 8deg,rgba(255,200,70,0) 8deg 22deg);-webkit-mask-image:radial-gradient(circle,#000 0 26%,rgba(0,0,0,.4) 48%,transparent 68%);mask-image:radial-gradient(circle,#000 0 26%,rgba(0,0,0,.4) 48%,transparent 68%);animation:pkEvoRays 1.5s ease-out 1 both;}
.pk-evo-title{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:9px;height:48px;padding:0 28px;border-radius:999px;background:linear-gradient(180deg,#FFF4B0 0%,#FFD44E 48%,#F2A51C 100%);border:2.5px solid #C07C06;box-shadow:0 4px 0 #B06F08,0 10px 24px rgba(190,120,10,.32),inset 0 2px 0 rgba(255,255,255,.82);animation:pkEvoPop .5s cubic-bezier(.2,1.5,.4,1) 1 both;}
.pk-evo-ttl{font-size:26px;font-weight:900;letter-spacing:-.8px;line-height:1;color:#4A2600;text-shadow:0 1px 0 rgba(255,255,255,.72);white-space:nowrap;}
.pk-evo-sp{flex:none;width:22px;height:22px;display:block;filter:drop-shadow(0 1px 1px rgba(120,70,0,.35));}
.pk-evo-stage{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;margin-top:12px;padding:6px 0 4px;}
.pk-evo-slot{position:relative;flex:0 0 152px;display:flex;align-items:center;justify-content:center;height:206px;}
.pk-evo-slot .pk-card{flex:0 0 auto;width:152px;height:196px;border-radius:14px;pointer-events:none;box-shadow:0 4px 0 rgba(60,40,10,.2),0 8px 18px rgba(40,24,8,.2);}
.pk-evo-slot.old .pk-card{transform:rotate(-2.5deg);}
.pk-evo-slot.neu{filter:drop-shadow(0 0 16px rgba(255,205,80,.6));}
.pk-evo-slot.neu .pk-card{transform:scale(1.05);box-shadow:0 4px 0 rgba(120,70,0,.25),0 12px 26px rgba(232,162,28,.4);animation:pkEvoCardNew .55s cubic-bezier(.2,1.5,.4,1) 1 both;}
.pk-evopop .pk-evo-slot .pk-card .ctop{flex:0 0 39px;padding:1px 8px 0;}
.pk-evopop .pk-evo-slot .pk-card .cpts{font-size:29px;}
.pk-evopop .pk-evo-slot .pk-card .cbon{gap:3px;}
.pk-evopop .pk-evo-slot .pk-card .cbon .pk-svg{width:29px;height:29px;}
.pk-evopop .pk-evo-slot .pk-card .cevo{flex:0 0 21px;font-size:13px;padding:0 7px;gap:3px;}
.pk-evopop .pk-evo-slot .pk-card .cevo .req{font-size:12px;padding:0 5px;margin-left:2px;}
.pk-evopop .pk-evo-slot .pk-card .cevo .req .pk-svg{width:15px;height:15px;}
.pk-evopop .pk-evo-slot .pk-card .cart{padding-bottom:11px;}
.pk-evopop .pk-evo-slot .pk-card .cart img{width:118px;height:118px;}
.pk-evopop .pk-evo-slot.neu .pk-card .cart img{animation:pkEvoGlow .8s ease-out 1 both;}
.pk-evopop .pk-evo-slot .pk-card .ccost{flex-direction:row;flex-wrap:wrap;max-width:88px;gap:1px 4px;padding:3px 6px 3px 5px;border-top-right-radius:10px;}
.pk-evopop .pk-evo-slot .pk-card .ccost .pk-cost-chip{font-size:16px;gap:1px;}
.pk-evopop .pk-evo-slot .pk-card .ccost .pk-cost-chip .pk-svg{width:17px;height:17px;}
.pk-evopop .pk-evo-slot .pk-card .cname{font-size:14px;padding:2px 7px;bottom:3px;right:3px;max-width:100px;}
.pk-evo-arrow{position:relative;flex:0 0 68px;display:flex;align-items:center;justify-content:center;animation:pkEvoArrow .55s ease-out .12s 1 both;}
.pk-evo-arrow svg{width:68px;height:46px;display:block;filter:drop-shadow(0 2px 2px rgba(90,50,0,.22));}
.pk-evopop .pk-evo-ok{position:relative;display:inline-flex;align-items:center;justify-content:center;text-align:center;margin-top:8px;min-width:140px;height:40px;padding:0 26px;font-size:16px;font-weight:900;line-height:1;letter-spacing:0;border-radius:12px;box-shadow:0 3px 0 #8E3C1C;}
.pk-evopop .pk-evo-ok:active{transform:translateY(1px);box-shadow:none;}
.pk-evo-hint{position:relative;margin-top:7px;font-size:10.5px;font-weight:800;color:#8A7048;}
@keyframes pkEvoFade{0%{opacity:0}100%{opacity:1}}
@keyframes pkEvoPop{0%{opacity:0;transform:translateY(16px) scale(.82)}100%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes pkEvoCardNew{0%{opacity:0;transform:scale(.76) rotate(2.5deg)}100%{opacity:1;transform:scale(1.05) rotate(0)}}
@keyframes pkEvoGlow{0%{filter:brightness(2.2) drop-shadow(0 0 0 rgba(255,214,90,0))}55%{filter:brightness(1.25) drop-shadow(0 0 14px rgba(255,206,80,.95))}100%{filter:brightness(1) drop-shadow(0 4px 4px rgba(20,12,40,.22))}}
@keyframes pkEvoArrow{0%{opacity:.15;transform:translateX(-14px)}60%{opacity:1;transform:translateX(3px)}100%{opacity:1;transform:translateX(0)}}
@keyframes pkEvoRays{0%{opacity:0;transform:rotate(-18deg) scale(.72)}45%{opacity:1}100%{opacity:.8;transform:rotate(8deg) scale(1)}}
`;

  function injectCss() {
    if (document.getElementById('bg-pk-splendor-style')) return;
    var st = document.createElement('style');
    st.id = 'bg-pk-splendor-style';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ================= 상태 ================= */
  var SAVE_KEY = 'bgplay-pokemon-splendor-v2';
  var S = null;
  var els = null;
  var toastTimer = null;
  var evoPopTimer = null;   /* v2.8.2 — 진화 중앙 팝업 자동 닫기 타이머 */
  var PLAYER_HUES = ['#2a63e0', '#d8394a', '#1f9d63', '#b26a00'];
  var PALETTE = ['#2a63e0', '#d8394a', '#1f9d63', '#b26a00', '#7a3fa8', '#0e8f9e', '#d6338c', '#8a7354'];
  var RULE_KEYS = ['showCatch', 'showMaster', 'showEvo'];
  function defRules() { return { showCatch: true, showMaster: true, showEvo: true }; }
  function normRules(r) {
    r = r || {};
    return { showCatch: r.showCatch !== false, showMaster: r.showMaster !== false, showEvo: r.showEvo !== false };
  }
  function defPrules() { return [defRules(), defRules(), defRules(), defRules()]; }

  function blankState() {
    return {
      screen: 'setup', n: 3, names: ['플레이어 1', '플레이어 2', '플레이어 3', '플레이어 4'], trainers: [0, 1, 2, 3],
      rules: defRules(), prules: defPrules(), colors: PLAYER_HUES.slice(), paletteFor: null,
      seed: 0, players: [], bank: null, decks: null, open: null,
      rare: { deck: [], top: null }, legend: { deck: [], top: null }, cur: 0,
      stage: 'action', pending: null, sel: null, msg: null, toastMsg: null,
      evoOptions: null, evoPick: null, evoUsed: null, endTrigger: null, endNotice: false, rank: null, turn: 1, overDismissed: false, viewP: null, history: [],
      first: 0,  // v2.4 — 선 플레이어 index(항상 시작 인원 0) · 선 배지 표시·저장
      vsAI: null, aiLevel: 'normal', aiBanner: null, aiHi: null,   // v2.8 — 오프라인 AI 1인 모드(vsAI: 'easy'|'normal'|'hard'|null)
      evoPopup: null   // v2.8.2 — 진화 중앙 팝업(이전 → 진화 후 · +점수)
    };
  }

  /* 구 세이브 호환 — 예전 저장(전역 rules만 있음)에도 플레이어별 rules·prules·colors를 채워 넣는다 */
  function normalizeState(s) {
    if (!s) return s;
    var old = normRules(s.rules);
    s.rules = old;
    if (!s.colors || !s.colors.length) s.colors = PLAYER_HUES.slice();
    while (s.colors.length < 4) s.colors.push(PLAYER_HUES[s.colors.length]);
    if (!s.prules || !s.prules.length) {
      s.prules = [];
      for (var i = 0; i < 4; i++) s.prules.push(normRules((s.players && s.players[i] && s.players[i].rules) || old));
    } else {
      for (var j = 0; j < 4; j++) s.prules[j] = normRules(s.prules[j] || old);
    }
    if (s.players) s.players.forEach(function (p, i) { p.rules = normRules(p.rules || s.prules[i] || old); });
    if (s.paletteFor === undefined) s.paletteFor = null;
    if (s.first === undefined || s.first === null) s.first = 0;   // v2.4 구 세이브 호환
    if (s.evoUsed === undefined) s.evoUsed = null;   // v2.5 — 차례당 진화 1회 기록
    if (s.evoPick === undefined) s.evoPick = null;   // v2.5 — 진화 대상 직접 선택 상태(팝업 아님 · v2.6에서 카드 테두리로 표시)
    if (s.endNotice === undefined) s.endNotice = false;   // v2.6 — 18점 첫 달성 알림 팝업 표시 플래그(1회성 · 되돌리기 시 자동 초기화)
    if (s.vsAI === undefined) s.vsAI = null;   // v2.8 — 구 세이브 호환(일반 대전)
    if (s.aiLevel !== 'easy' && s.aiLevel !== 'normal' && s.aiLevel !== 'hard') s.aiLevel = s.aiLevel || 'normal';
    if (s.aiBanner === undefined) s.aiBanner = null;
    if (s.aiHi === undefined) s.aiHi = null;
    if (s.evoPopup === undefined) s.evoPopup = null;   // v2.8.2 — 구 세이브 호환
    if (s.stage === 'evo') { s.stage = 'end'; s.evoOptions = null; s.evoPick = null; }   // v2.5 — 자동 진화 팝업 단계 삭제(구 세이브 호환)
    return s;
  }
  function rulesOf(p) { return normRules(p && p.rules ? p.rules : (S && S.rules)); }
  function pColor(i) { return (S && S.colors && S.colors[i]) || PLAYER_HUES[((i % 4) + 4) % 4]; }
  /* v2.8.1 — 1인 vs AI: AI(1번 자리)가 쓸 남는 다른 색. ① 사람이 쓰던 색(맞교환) ② 아무도 안 쓰는 첫 색 ③ 다른 아무 색 */
  function pickFreePokeColor(humanNew, humanOld) {
    var used = {};
    /* 지금 안 쓰는 자리(2·3번)의 색도 겹치지 않게 피한다 */
    for (var i = 2; i < S.colors.length; i++) { if (S.colors[i] != null) used[S.colors[i]] = true; }
    /* ① 사람이 쓰던 색으로 맞교환 ② 아무도 안 쓰는 첫 색 ③ 그 밖의 다른 색 */
    if (humanOld && humanOld !== humanNew && !used[humanOld]) return humanOld;
    for (var k = 0; k < PALETTE.length; k++) { var c = PALETTE[k]; if (c !== humanNew && !used[c]) return c; }
    return PALETTE[(PALETTE.indexOf(humanNew) + 1) % PALETTE.length];
  }

  function startGame(n, names, trainers, seed, aiLevel) {
    POP_OPEN = false;
    var prev = S || blankState();
    var vsAI = (n === 1) ? (aiLevel || prev.aiLevel || 'normal') : null;   // v2.8 — 1인 (vs AI)
    if (vsAI !== 'easy' && vsAI !== 'normal' && vsAI !== 'hard') vsAI = vsAI ? 'normal' : null;
    var realN = vsAI ? 2 : n;                                              // 플레이어 0 = 사람, 1 = AI
    var setupRules = [];
    for (var ri = 0; ri < realN; ri++) setupRules.push(normRules((prev.prules && prev.prules[ri]) || prev.rules));
    var rnd = makeRng(seed || (Date.now() % 2147483647));
    var decks = { 1: shuffle(BY_LVL[1].slice(), rnd), 2: shuffle(BY_LVL[2].slice(), rnd), 3: shuffle(BY_LVL[3].slice(), rnd) };
    var open = { 1: [], 2: [], 3: [] };
    [1, 2, 3].forEach(function (l) { for (var i = 0; i < 4; i++) open[l].push(decks[l].shift() || null); });
    var rare = shuffle(BY_LVL.rare.slice(), rnd);
    var legend = shuffle(BY_LVL.legend.slice(), rnd);
    var per = realN <= 2 ? 4 : (realN === 3 ? 5 : 7);   // v2.8 — 1인 vs AI는 2인 세팅(볼 각 4개 · 마스터볼 5개)
    var bank = { monster: per, super: per, hyper: per, heal: per, quick: per, master: 5 };
    var players = [];
    var hTr = (trainers && trainers[0] != null) ? trainers[0] : 0;
    var aTr = (hTr + 1) % TRAINERS.length;   // AI는 사람과 다른 트레이너 배지
    for (var i = 0; i < realN; i++) {
      if (vsAI && i === 1) {
        players.push({
          name: AI_NAME, ai: true, trainer: aTr, rules: defRules(),
          tokens: { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0, master: 0 },
          cards: [], evolved: [], reserved: []
        });
      } else {
        players.push({
          name: ((names && names[i]) || '').trim() || ('플레이어 ' + (i + 1)),
          trainer: (trainers && trainers[i] != null) ? trainers[i] : i,
          rules: normRules(setupRules[i] || setupRules[0]),
          tokens: { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0, master: 0 },
          cards: [], evolved: [], reserved: []
        });
      }
    }
    var keepNames = prev.names ? prev.names.slice() : null;
    var keepTr = prev.trainers ? prev.trainers.slice() : null;
    var keepPrules = prev.prules ? prev.prules.map(function (r) { return normRules(r); }) : defPrules();
    var keepColors = prev.colors ? prev.colors.slice() : PLAYER_HUES.slice();
    S = blankState();
    S.rules = normRules(setupRules[0]);
    S.prules = keepPrules;
    S.colors = keepColors;
    if (keepNames) S.names = keepNames.map(function (x, i) { return (names && names[i]) || x; });
    if (keepTr) S.trainers = keepTr.map(function (x, i) { return (trainers && trainers[i] != null) ? trainers[i] : x; });
    S.screen = 'play'; S.n = realN; S.seed = seed || 0; S.first = 0;   // v2.4 — 선 플레이어 = 시작 인원(0)
    S.vsAI = vsAI; S.aiLevel = vsAI || prev.aiLevel || 'normal'; S.aiBanner = null; S.aiHi = null;   // v2.8
    S.players = players; S.bank = bank; S.decks = decks; S.open = open;
    S.rare = { deck: rare.slice(1), top: rare[0] || null };
    S.legend = { deck: legend.slice(1), top: legend[0] || null };
    S.cur = 0; S.stage = 'action'; S.turn = 1;
    S.msg = vsAI ? '행동을 선택하세요 — 볼 받기 · 포켓몬 예약 · 포켓몬 잡기' : '볼을 받거나 포켓몬을 예약/잡으세요';
    preloadSprites();
    save(); render();
  }

  function curPlayer() { return S.players[S.cur]; }
  function snapshot() {
    if (!S || S.screen !== 'play') return;
    var copy = JSON.parse(JSON.stringify(S));
    copy.history = []; copy.toastMsg = null; copy.pending = null; copy.sel = null; copy.evoPick = null;
    S.history.push(copy); if (S.history.length > 40) S.history.shift();
  }
  function undo() {
    if (aiTurnActive()) return;   // v2.8 — AI 차례 연출 중에는 되돌리지 않는다
    if (!S || !S.history || !S.history.length) { toast('되돌릴 수 있는 동작이 없어요'); return; }
    var prev = S.history.pop(), hist = S.history;
    S = normalizeState(prev); S.history = hist; S.toastMsg = null; save(); render();
    toast('되돌렸어요');
  }
  function save() { try { if (S && S.screen === 'play') localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
      var s = JSON.parse(raw);
      if (s && s.screen === 'play' && s.players && s.players.length && s.rare && s.legend && typeof s.rare === 'object') return normalizeState(s);
    } catch (e) { }
    return null;
  }
  function clearSaved() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

  /* ================= 게임 동작 ================= */
  function drawDeck(lvl) { return S.decks[lvl].length ? S.decks[lvl].shift() : null; }
  function specialLeft(kind) { var p = S[kind]; return (p.top ? 1 : 0) + p.deck.length; }
  function specialTakeTop(kind) {
    var p = S[kind];
    p.top = p.deck.length ? p.deck.shift() : null;
  }

  function pendingValid() {
    var p = S.pending; if (!p) return false;
    var colors = BALLS.filter(function (c) { return (p.picks[c] || 0) > 0; });
    var total = 0; colors.forEach(function (c) { total += p.picks[c]; });
    if (p.mode === 'double') return colors.length === 1 && p.picks[colors[0]] === 2 && S.bank[colors[0]] >= 4;
    if (total !== colors.length) return false;
    var avail = BALLS.filter(function (c) { return S.bank[c] >= 1; }).length;
    return colors.length === Math.min(3, avail) && colors.length >= 1;
  }
  /* v2.8.4 — 보유 볼 + 고른 볼이 10개에 도달하면, 고른 게 1~2개뿐이어도 10개 한도까지 '여기까지 받기'로 받을 수 있다.
     기존 3색 선택·2개 같은 색(공급처 4개 이상)·공급처 고갈 조건(pendingValid)은 그대로 유효하다. */
  function pendingTakeUptoOk() {
    if (pendingValid()) return true;
    var p = S.pending; if (!p || p.mode === 'double') return false;
    var colors = BALLS.filter(function (c) { return (p.picks[c] || 0) > 0; });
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
    var t = 0; BALLS.forEach(function (c) { t += (p.picks[c] || 0); }); return t;
  }

  function clickPile(color) {
    if (S.stage !== 'action') return;
    if (color === 'master') { toast('마스터볼은 포켓몬을 예약할 때만 받을 수 있어요'); return; }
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
    } else {
      if (count === 1 && S.bank[color] >= 4) { p.mode = 'double'; p.picks = {}; p.order = [color]; p.picks[color] = 2; }
      else { delete p.picks[color]; p.order = p.order.filter(function (x) { return x !== color; }); }
    }
    S.pending = Object.keys(p.picks).length ? p : null;
    render();
  }

  function confirmTake(partial) {
    if (partial ? !pendingTakeUptoOk() : !pendingValid()) return;
    var p = curPlayer(), pk = S.pending;
    var have = totalTokens(p);
    var picks = {};
    if (partial) {
      var cap = 10 - have;
      if (cap <= 0) return;
      for (var k = 0; k < pk.order.length && cap > 0; k++) {
        var c = pk.order[k];
        var n = Math.min(pk.picks[c] || 0, cap);
        if (n > 0) { picks[c] = n; cap -= n; }
      }
      if (!Object.keys(picks).length) return;
    } else picks = pk.picks;
    snapshot();
    var got = 0;
    BALLS.forEach(function (c) { var n = picks[c] || 0; if (n) { S.bank[c] -= n; p.tokens[c] += n; got += n; } });
    S.pending = null;
    S.msg = '볼 ' + got + '개를 받았어요' + (partial ? ' (10개 한도까지)' : '');
    afterAction();
  }

  function selectCard(where, tier, idx, pid) {
    if (S.stage !== 'action') return;
    var id = null;
    if (where === 'open') id = S.open[tier][idx];
    else if (where === 'special') id = S[tier] ? S[tier].top : null;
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
    var id = S.open[sel.tier][sel.idx]; if (!id) return;
    snapshot();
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
    if (!S.decks[tier].length) { toast('덱에 카드가 없어요'); return; }
    snapshot();
    var id = drawDeck(tier);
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
    else if (sel.where === 'special') id = S[sel.tier] ? S[sel.tier].top : null;
    else if (sel.where === 'reserved') { if (sel.pid !== S.cur) { toast('내가 예약한 카드만 잡을 수 있어요'); return; } id = p.reserved[sel.idx]; }
    if (!id) return;
    var card = CARDS[id];
    var pay = canPay(p, card);
    if (!pay.ok) { toast(pay.needMaster ? '마스터볼이 부족해요' : '볼이 부족해요 (마스터볼 ' + pay.short + '개 부족)'); return; }
    snapshot();
    BALLS.forEach(function (c) { p.tokens[c] -= pay[c]; S.bank[c] += pay[c]; });
    p.tokens.master -= pay.master; S.bank.master += pay.master;
    if (sel.where === 'open') S.open[sel.tier][sel.idx] = drawDeck(sel.tier);
    else if (sel.where === 'special') specialTakeTop(sel.tier);
    else p.reserved.splice(sel.idx, 1);
    p.cards.push(id);
    S.sel = null;
    S.msg = card.name + ' 획득! (+' + card.pv + '점)' + (sel.where === 'special' ? ' · 같은 더미에서 다음 장이 열렸어요' : '');
    afterAction();
  }

  function afterAction() {
    S.pending = null; S.sel = null; S.evoPick = null;
    var p = curPlayer();
    if (totalTokens(p) > 10) { S.stage = 'discard'; save(); render(); return; }
    afterDiscard();
  }
  function afterDiscard() {
    /* v2.5 — 자동 진화 팝업(진화 기회 모달) 완전 삭제. 차례를 마치고, 내 잡은 포켓몬 카드를 직접 눌러 진화한다. */
    finishTurnStage();
  }

  /* v2.5 — 진화 대상 후보 전부(테이블 중앙 같은 이름 카드 + 내 예약 카드). 1장이면 즉시, 2장 이상이면 선택 상태(팝업 없이 보드·예약 카드에 #00B8A9 청록 테두리 + 하단 바 안내 후 직접 탭). */
  function evoTargetsFor(p, c) {
    var out = [], i;
    if (!c || !c.evo || typeof c.lvl !== 'number') return out;
    var tl = c.lvl + 1;
    for (i = 0; i < 4; i++) {
      var oid = S.open[tl] ? S.open[tl][i] : null;
      if (oid && CARDS[oid].name === c.evo.to) out.push({ where: 'open', tier: tl, idx: i, toId: oid });
    }
    for (i = 0; i < p.reserved.length; i++) {
      var rid = p.reserved[i];
      if (CARDS[rid].name === c.evo.to) out.push({ where: 'reserved', idx: i, toId: rid });
    }
    return out;
  }
  // 진화 조건은 오직 ‘잡아 둔 포켓몬 카드의 볼 보너스’로만 판정한다 — 볼(가진 볼)은 절대 세지 않는다.
  function evoReadyAt(p, cardIdx, bonus) {
    var id = p.cards[cardIdx]; var c = id ? CARDS[id] : null;
    if (!c || !c.evo) return null;
    var b = bonus || bonusOf(p);
    if ((b[c.evo.type] || 0) < c.evo.n) return null;
    var targets = evoTargetsFor(p, c);
    if (!targets.length) return null;
    return { cardIdx: cardIdx, cardId: id, card: c, need: c.evo.n, type: c.evo.type, toName: c.evo.to, targets: targets };
  }
  function evoUsedThisTurn() { return S.evoUsed === S.turn; }
  /* v2.5 — 직접 탭 진화: 진화 ON/OFF 공통 실행. 조건 미충족·대상 없음·이미 진화함이면 힌트가 새지 않는 짧은 토스트만. */
  function tapCaughtCard(cardIdx) {
    if (!S || S.screen !== 'play') return;
    if (aiTurnActive()) return;   // v2.8 — AI 차례에는 사람이 진화를 대신 누르지 못한다
    if (S.stage !== 'action' && S.stage !== 'end') { toast('지금은 진화할 수 없어요'); return; }
    var p = curPlayer();
    if (evoUsedThisTurn()) { toast('이번 차례에는 이미 진화했어요'); return; }
    var r = evoReadyAt(p, cardIdx);
    if (!r) { toast('지금은 진화할 수 없어요'); return; }
    if (r.targets.length === 1) { doEvolve(cardIdx, r.targets[0]); return; }
    S.evoPick = { cardIdx: cardIdx, cardId: r.cardId, targets: r.targets };
    S.sel = null; S.pending = null;
    save(); render();
  }
  function doEvolve(cardIdx, target) {
    if (!S || S.screen !== 'play') return;
    if (S.stage !== 'action' && S.stage !== 'end') return;
    var p = curPlayer();
    var oldId = p.cards[cardIdx]; var oldCard = oldId ? CARDS[oldId] : null;
    if (!oldCard || !oldCard.evo || !target) { S.evoPick = null; render(); return; }
    var newId = null;
    if (target.where === 'open') {
      newId = S.open[target.tier] ? S.open[target.tier][target.idx] : null;
      if (!newId || CARDS[newId].name !== oldCard.evo.to) { S.evoPick = null; toast('진화할 카드가 없어요'); return; }
    } else {
      newId = p.reserved[target.idx];
      if (!newId || CARDS[newId].name !== oldCard.evo.to) { S.evoPick = null; toast('진화할 카드가 없어요'); return; }
    }
    var b = bonusOf(p);
    if ((b[oldCard.evo.type] || 0) < oldCard.evo.n) { S.evoPick = null; toast('지금은 진화할 수 없어요'); return; }
    snapshot();
    if (target.where === 'open') S.open[target.tier][target.idx] = drawDeck(target.tier);
    else p.reserved.splice(target.idx, 1);
    var newCard = CARDS[newId];
    p.cards.splice(cardIdx, 1);
    p.evolved.push(oldId);
    p.cards.push(newId);
    S.evoPick = null; S.sel = null; S.pending = null;
    S.evoUsed = S.turn;                 // 규칙서: 한 차례에 조건을 만족한 포켓몬 1마리만 진화
    var evoMsg = '✨ ' + oldCard.name + ' → ' + newCard.name + ' 진화! (+' + (newCard.pv - oldCard.pv) + '점)';
    S.msg = evoMsg;
    /* v2.8.2 — 진화 중앙 팝업(이전 포켓몬 → 진화 후 포켓몬 · +점수). 확인 · 화면 탭 · 5초 뒤 자동 닫기 */
    S.evoPopup = { pi: S.cur, oldId: oldId, newId: newId, gain: newCard.pv - oldCard.pv, score: scoreOf(p) };
    if (S.stage === 'end') finishTurnStage();   // 18점 트리거 확인
    else { save(); render(); }
  }

  function finishTurnStage() {
    var p = curPlayer();
    if (S.endTrigger === null && scoreOf(p) >= 18) {
      S.endTrigger = S.cur;
      S.endNotice = true;   // v2.6 — 처음 잡히는 순간 1회성 알림 팝업(확인 후 남은 마지막 라운드 진행)
      S.msg = p.name + ' 님이 18점 달성! 이번 라운드를 마치면 게임이 끝나요';
    }
    S.stage = 'end'; S.sel = null; S.pending = null; S.evoPick = null;
    save(); render();
  }

  function discardToken(color) {
    if (S.stage !== 'discard') return;
    var p = curPlayer();
    if (p.tokens[color] <= 0) return;
    p.tokens[color]--; S.bank[color]++;
    if (totalTokens(p) <= 10) { S.msg = '볼 10개 한도에 맞춰 반납 완료'; afterDiscard(); return; }
    save(); render();
  }

  function endTurn() {
    if (S.stage !== 'end') return;
    var next = (S.cur + 1) % S.n;
    if (S.endTrigger !== null) {
      /* v2.6 — 마지막 라운드는 라운드 순서(선 플레이어 → 마지막 순서) 안에서 진행: 이번 라운드 마지막 순서 플레이어가 차례를 마치거나,
         트리거 플레이어가 라운드 마지막 순서라 앞사람 차례 없이 바로 끝나면(확인 누를 때 처리) 게임 종료. */
      var roundLast = ((S.first || 0) + S.n - 1) % S.n;
      if (S.cur === roundLast || next === S.endTrigger) { computeRank(); S.stage = 'over'; save(); render(); return; }
    }
    S.cur = next; S.stage = 'action'; S.pending = null; S.sel = null; S.evoOptions = null; S.evoPick = null; S.evoUsed = null; S.overDismissed = false; S.viewP = null;
    S.evoPopup = null;
    S.turn++;
    S.msg = '행동 하나를 선택하세요 — 볼 받기 / 포켓몬 예약 / 포켓몬 잡기';
    S.aiBanner = null; S.aiHi = null;                 // v2.8 — 지난 AI 요약 배너 내림
    if (S.vsAI && S.cur === aiIdx()) { runAITurn(); return; }   // v2.8 — AI 차례: AI가 행동하고 요약 배너를 띄운다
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
    /* v2.8.7: 공동 1위는 둘 다 🥇 1위 — 순위 = 1 + 나보다 앞선 사람 수 */
    arr.forEach(function (r) {
      r.rank = 1 + arr.filter(function (x) {
        return x.score > r.score ||
          (x.score === r.score && (x.evolved > r.evolved || (x.evolved === r.evolved && x.cards > r.cards)));
      }).length;
      r.win = (r.score === best.score && r.evolved === best.evolved && r.cards === best.cards);
    });
    S.rank = arr;
  }

  /* v2.8.7: 종료 순위 통일 — 🥇 1위 · 🥈 2위 · 🥉 3위 · 4위 (5위 이상은 숫자만) */
  function pkRankLabel(rank) {
    rank = parseInt(rank, 10) || 0;
    if (rank === 1) return '🥇 1위';
    if (rank === 2) return '🥈 2위';
    if (rank === 3) return '🥉 3위';
    return rank + '위';
  }

  /* ================= v2.8 — 오프라인 AI 1인 모드 (순수 JS 휴리스틱 · 외부 호출 0) =================
     - 1인 (vs AI)는 내부적으로 2인 세팅(플레이어 0 = 사람, 1 = AI)으로 진행한다.
     - AI 두뇌는 상태(st)만 받는 순수 함수라 DOM 없이도 자가 대전 시뮬레이션(aiSimulate)이 돌아간다.
     - 난이도: easy = 합리적 후보(볼 3개 받기·포획 가능 카드 잡기 등) 상위 3개 중 가중 랜덤 + 가벼운 평가 ·
               normal = 1수 평가(할인 보너스·진화 연결·고점/희귀 포획·볼 효율) ·
               hard = normal + 상대 핵심 카드 예약 견제 + 최소 턴 18점 계획 + 진화 타이브레이크 최적화. */
  var AI_LEVEL_KO = { easy: '쉬움', normal: '보통', hard: '어려움' };
  var AI_NAME = 'AI 트레이너';
  /* 난이도별 휴리스틱 가중치 (검증 시뮬레이션으로 조정) */
  var AI_TUNE = {
    needA: 0.14, capHard: 18, capLight: 12, tvBase: 8, tvMaster: 22, colorBase: 62, fullPenalty: 45, fullSwapPen: 16,
    resBase: 0.14, resBaseHard: 0.20, mastReward: 32, mastWant: 85, mastHaveWant: 38, mastHave: 10,
    blockPay: 0.42, blockFar: 0, blockDeny: 150,
    plan: 42, planTop: 8, planMode: 'tie', planWin: 25, fin: 22, finAt: 12, comboHelp: 10,
    evoTieHard: 45, evoTie: 25, evoDeny: 85,
    easyTop: 6, easyMinRatio: 0.5, easyW1: 0.2, easyW2: 0.18, easyW3: 0.18, easyW4: 0.16, easyW5: 0.14,
    easyDiscRnd: 0.35, lightBonus: 25, easyPointOnly: 0
  };
  function aiTun(k, v) { if (v !== undefined) AI_TUNE[k] = v; return AI_TUNE[k]; }
  var AI_BY_NAME = {};
  (function () { Object.keys(CARDS).forEach(function (id) { var c = CARDS[id]; if (!AI_BY_NAME[c.name]) AI_BY_NAME[c.name] = c; }); })();

  function aiIdx() { return 1; }
  function aiTurnActive() { return !!(S && S.screen === 'play' && S.vsAI && S.cur === aiIdx()); }
  function aiHiHasOpen(ahi, lvl, i) {
    if (!ahi || !ahi.open) return false;
    for (var k = 0; k < ahi.open.length; k++) { var o = ahi.open[k]; if (o && o.tier === lvl && o.idx === i) return true; }
    return false;
  }
  function aiNextInfo(card) { return (card && card.evo) ? (AI_BY_NAME[card.evo.to] || null) : null; }

  /* ---- st를 인자로 받는 순수 헬퍼 ---- */
  function aiEvoTargets(st, p, c) {
    var out = [], i;
    if (!c || !c.evo || typeof c.lvl !== 'number') return out;
    var tl = c.lvl + 1;
    for (i = 0; i < 4; i++) {
      var oid = st.open[tl] ? st.open[tl][i] : null;
      if (oid && CARDS[oid].name === c.evo.to) out.push({ where: 'open', tier: tl, idx: i, toId: oid });
    }
    for (i = 0; i < p.reserved.length; i++) {
      var rid = p.reserved[i];
      if (CARDS[rid].name === c.evo.to) out.push({ where: 'reserved', idx: i, toId: rid });
    }
    return out;
  }
  function aiCostTotal(card) { var t = card.cost.master || 0; BALLS.forEach(function (c) { t += card.cost[c] || 0; }); return t; }
  /* 목표 카드까지 남은 볼(할인·보유 볼 반영) */
  function aiRemain(st, p, card) {
    var b = bonusOf(p), rem = { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0 }, total = 0;
    BALLS.forEach(function (c) { var n = Math.max(0, (card.cost[c] || 0) - (b[c] || 0) - (p.tokens[c] || 0)); rem[c] = n; total += n; });
    var m = Math.max(0, (card.cost.master || 0) - (p.tokens.master || 0));
    return { rem: rem, total: total, master: m, all: total + m };
  }
  /* 지금 볼 수 있는 목표 카드: 보드 1~3단계 + 희귀·전설 top + 내 예약 */
  function aiTargetList(st, p) {
    var out = [];
    [1, 2, 3].forEach(function (lvl) {
      for (var i = 0; i < 4; i++) {
        var id = st.open[lvl] ? st.open[lvl][i] : null;
        if (id) out.push({ card: CARDS[id], id: id, where: 'open', tier: lvl, idx: i });
      }
    });
    if (st.rare && st.rare.top) out.push({ card: CARDS[st.rare.top], id: st.rare.top, where: 'special', tier: 'rare', idx: 0 });
    if (st.legend && st.legend.top) out.push({ card: CARDS[st.legend.top], id: st.legend.top, where: 'special', tier: 'legend', idx: 0 });
    (p.reserved || []).forEach(function (id, i) { out.push({ card: CARDS[id], id: id, where: 'reserved', tier: 'reserved', idx: i }); });
    return out;
  }
  /* 색 보너스 가치(100 = 1점) — 내 진화 조건에 쓰는 색이면 더 높게 */
  function aiColorWeight(p, color) {
    var base = AI_TUNE.colorBase, v = base, b = null;
    (p.cards || []).forEach(function (id) {
      var c = CARDS[id];
      if (c.evo && c.evo.type === color) {
        if (!b) b = bonusOf(p);
        var frac = Math.max(0, c.evo.n - (b[color] || 0)) / c.evo.n;
        if (frac > 0) v = Math.max(v, base + 36 * frac);
      }
    });
    return v;
  }
  /* 카드를 얻는 가치(100 = 1점) — light(쉬움)는 즉시 점수·보너스 위주로 가볍게 */
  function aiCardWorth(st, pi, card, light) {
    var p = st.players[pi], b = bonusOf(p);
    var w = card.pv * 100 + card.bonusN * (light ? AI_TUNE.lightBonus : aiColorWeight(p, card.bonus));
    if (light) {   // 쉬움 — 진화 잠재력·마스터볼·전설 최적화는 가볍게(즉시 점수+평평한 보너스 가치만)
      return w;
    }
    var nx = aiNextInfo(card);
    if (card.evo && nx) {
      var gain = Math.max(0, nx.pv - card.pv) * 100;
      var prog = Math.min(1, (b[card.evo.type] || 0) / card.evo.n);
      w += gain * (0.25 + 0.5 * prog) + 15;   // 진화 사슬 잠재력
    }
    (p.cards || []).forEach(function (id) {
      var oc = CARDS[id];
      if (!oc.evo) return;
      if (oc.evo.to === card.name) {   // 이 카드가 내 진화 대상이면
        if ((b[oc.evo.type] || 0) >= oc.evo.n) w += 70 + Math.max(0, card.pv - oc.pv) * 60;   // 지금 진화 가능한 대상
        else w += 20 * ((b[oc.evo.type] || 0) / oc.evo.n);
      }
      if (oc.evo.type === card.bonus) {   // 이 카드의 보너스 색이 내 진화 조건에 도움
        var left = Math.max(0, oc.evo.n - (b[oc.evo.type] || 0));
        if (left > 0) w += 12 * Math.min(2, left);
      }
    });
    w -= (card.cost.master || 0) * 18;   // 마스터볼 소모 부담
    return w;
  }

  /* 판단 재료(색별 볼 수요·토큰 가치 등)를 한 번에 계산 */
  function aiMakeCtx(st, pi, level) {
    var p = st.players[pi];
    var light = (level === 'easy');
    var targets = aiTargetList(st, p);
    var list = [];
    targets.forEach(function (t) {
      var rem = aiRemain(st, p, t.card);
      var worth = aiCardWorth(st, pi, t.card, light);
      list.push({ t: t, rem: rem, worth: worth });
    });
    var ctx = { st: st, pi: pi, p: p, level: level, light: light, targets: list, b: bonusOf(p), tt: totalTokens(p) };
    ctx.need = {};
    var cap = light ? AI_TUNE.capLight : AI_TUNE.capHard;
    BALLS.forEach(function (c) {
      var arr = [];
      list.forEach(function (it) {
        if (it.rem.total <= 0) return;
        if (!it.rem.rem[c]) return;
        arr.push(it.worth * AI_TUNE.needA / Math.max(1, it.rem.total));
      });
      arr.sort(function (a, b) { return b - a; });
      var d = (arr[0] || 0) + 0.55 * (arr[1] || 0) + 0.3 * (arr[2] || 0);
      ctx.need[c] = Math.min(cap, Math.round(d * 10) / 10);
    });
    ctx.tv = {};
    BALLS.forEach(function (c) { ctx.tv[c] = AI_TUNE.tvBase + ctx.need[c]; });
    ctx.tv.master = AI_TUNE.tvMaster;
    /* 마스터볼이 아쉬운 상황인가 — 희귀·전설 top을 마스터볼만 더 있으면 살 수 있을 때 */
    ctx.wantMaster = false;
    ['rare', 'legend'].forEach(function (k) {
      var id = st[k] && st[k].top; if (!id) return;
      var c = CARDS[id];
      if (canPay(p, c).ok) return;
      var short = 0;
      BALLS.forEach(function (cc) { short += Math.max(0, c.cost[cc] - (ctx.b[cc] || 0) - (p.tokens[cc] || 0)); });
      var needM = (c.cost.master || 0) + short - (p.tokens.master || 0);
      if (needM >= 1 && short <= 3) ctx.wantMaster = true;
    });
    return ctx;
  }

  function aiScoreBuy(ctx, card) {
    var p = ctx.p, pay = canPay(p, card);
    if (!pay.ok) return -1e9;
    var cost = 0;
    BALLS.forEach(function (c) { cost += pay[c] * ctx.tv[c]; });
    cost += pay.master * ctx.tv.master;
    var sc = aiCardWorth(ctx.st, ctx.pi, card, ctx.light) - cost;
    if (ctx.level === 'hard') {
      /* 엔진 보너스: 이 카드를 사면 할인 덕에 필요 볼이 줄어드는 다른 공개 카드 */
      var b2 = bonusOf(p); b2[card.bonus] = (b2[card.bonus] || 0) + card.bonusN;
      var help = 0;
      ctx.targets.forEach(function (it) {
        if (it.t.id === card.id) return;
        var c2 = it.t.card;
        var before = Math.max(0, (c2.cost[card.bonus] || 0) - (ctx.b[card.bonus] || 0));
        var after = Math.max(0, (c2.cost[card.bonus] || 0) - b2[card.bonus]);
        if (after < before) help++;
      });
      sc += Math.min(3, help) * AI_TUNE.comboHelp;
      if (scoreOf(p) >= AI_TUNE.finAt) sc += card.pv * AI_TUNE.fin;   // 18점 마무리 구간 — 점수 카드 우선
    }
    return sc;
  }

  function aiCombos(arr, k) {
    var out = [];
    (function rec(start, cur) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (var i = start; i < arr.length; i++) { cur.push(arr[i]); rec(i + 1, cur); cur.pop(); }
    })(0, []);
    return out;
  }
  function aiTakeCandidates(ctx) {
    var st = ctx.st, out = [];
    /* 볼 받기의 가치는 '손에 든 볼 유틸 합계의 순증가'. 10개를 넘으면 낮은 유틸부터 반납하므로 그만큼 빼고 계산한다 */
    var handVals = [];
    ALLB.forEach(function (c) { for (var i = 0; i < (ctx.p.tokens[c] || 0); i++) handVals.push(c === 'master' ? ctx.tv.master : ctx.tv[c]); });
    var handSum = handVals.reduce(function (a, b) { return a + b; }, 0);
    function takeDelta(addVals) {
      var pool = handVals.concat(addVals).sort(function (a, b) { return b - a; });   // 내림차순 → 상위 10개만 남는다
      var kept = pool.slice(0, 10).reduce(function (a, b) { return a + b; }, 0);
      return kept - handSum;
    }
    var avail = BALLS.filter(function (c) { return st.bank[c] >= 1; });
    var k = Math.min(3, avail.length);
    var swapPen = ctx.tt >= 10 ? AI_TUNE.fullSwapPen : 0;   // 이미 10개 — 받으면 그대로 반납해야 하므로 '자리 바꾸기'는 조금 불리하게
    if (k > 0) {
      aiCombos(avail, k).forEach(function (cols) {
        var vals = cols.map(function (c) { return AI_TUNE.tvBase + ctx.need[c]; });
        out.push({ type: 'take3', colors: cols, score: takeDelta(vals) - swapPen });
      });
    }
    BALLS.forEach(function (c) {
      if (st.bank[c] < 4) return;
      var v = AI_TUNE.tvBase + ctx.need[c];
      out.push({ type: 'take2', colors: [c, c], color: c, score: takeDelta([v, v * 0.88]) - swapPen });
    });
    return out;
  }

  function aiReserveCandidates(ctx) {
    var st = ctx.st, p = ctx.p, out = [];
    if (p.reserved.length >= 3) return out;
    var lvl = ctx.level;
    var opens = [];
    [1, 2, 3].forEach(function (tier) {
      for (var i = 0; i < 4; i++) { var id = st.open[tier] ? st.open[tier][i] : null; if (id) opens.push({ tier: tier, idx: i, card: CARDS[id] }); }
    });
    var mReward = st.bank.master > 0 ? (p.tokens.master === 0 ? (ctx.wantMaster ? AI_TUNE.mastWant : AI_TUNE.mastReward) : (ctx.wantMaster ? AI_TUNE.mastHaveWant : AI_TUNE.mastHave)) : 0;
    var clog = p.reserved.length >= 2 ? 0.6 : (p.reserved.length === 1 ? 0.8 : 1);
    opens.forEach(function (o) {
      var c = o.card;
      if (canPay(p, c).ok) return;   // 지금 살 수 있는 카드는 예약보다 바로 포획이 낫다
      var rem = aiRemain(st, p, c);
      var worth = aiCardWorth(st, ctx.pi, c, ctx.light);
      var prog = 1 - Math.min(1, rem.all / Math.max(1, aiCostTotal(c)));
      var base = lvl === 'hard' ? AI_TUNE.resBaseHard : AI_TUNE.resBase;
      var sc = worth * base * (0.55 + 0.45 * prog) * clog + mReward;
      (p.cards || []).forEach(function (id) {   // 내 진화 대상 카드 확보
        var oc = CARDS[id];
        if (oc.evo && oc.evo.to === c.name) {
          var ready = (ctx.b[oc.evo.type] || 0) >= oc.evo.n;
          sc += ready ? (lvl === 'hard' ? 130 : 90) : 28;
        }
      });
      if (lvl === 'hard' && st.players.length === 2) {
        var oppI = 1 - ctx.pi, opp = st.players[oppI];
        var ow = aiCardWorth(st, oppI, c, false);
        sc += ow * (canPay(opp, c).ok ? AI_TUNE.blockPay : AI_TUNE.blockFar);   // 상대 핵심 카드 견제
        var ob = bonusOf(opp);
        (opp.cards || []).forEach(function (id) {   // 상대가 진화하려는 대상 카드면 크게 견제
          var oc = CARDS[id];
          if (oc.evo && oc.evo.to === c.name && (ob[oc.evo.type] || 0) >= oc.evo.n) sc += AI_TUNE.blockDeny;
        });
      }
      out.push({ type: 'reserve', where: 'open', tier: o.tier, idx: o.idx, cardId: c.id, score: sc });
    });
    [1, 2, 3].forEach(function (tier) {   // 덱 맨 위 예약 — 마스터볼 확보용
      if (!st.decks[tier] || !st.decks[tier].length) return;
      var exp = tier === 1 ? 110 : tier === 2 ? 160 : 220;
      var sc2 = exp * 0.09 + mReward * 0.9 + (ctx.wantMaster && st.bank.master > 0 ? 32 : 0);
      out.push({ type: 'reserveDeck', tier: tier, score: sc2 });
    });
    return out;
  }

  function aiBuildActs(st, pi, level) {
    var ctx = aiMakeCtx(st, pi, level);
    var p = ctx.p, acts = [];
    aiTargetList(st, p).forEach(function (t) {
      if (!canPay(p, t.card).ok) return;
      acts.push({ type: 'buy', where: t.where, tier: t.tier, idx: t.idx, cardId: t.id, score: aiScoreBuy(ctx, t.card) });
    });
    aiTakeCandidates(ctx).forEach(function (a) { acts.push(a); });
    if (level !== 'easy') aiReserveCandidates(ctx).forEach(function (a) { acts.push(a); });
    return { ctx: ctx, acts: acts };
  }
  function aiActKey(a) {
    if (!a) return '';
    if (a.type === 'buy') return 'buy:' + a.where + ':' + a.tier + ':' + a.idx + ':' + a.cardId;
    if (a.type === 'take3') return 'take3:' + a.colors.slice().sort().join(',');
    if (a.type === 'take2') return 'take2:' + a.color;
    if (a.type === 'reserve') return 'reserve:' + a.tier + ':' + a.idx;
    if (a.type === 'reserveDeck') return 'reserveDeck:' + a.tier;
    return a.type;
  }

  function aiDecide(st, pi, level, rnd) {
    var b = aiBuildActs(st, pi, level);
    var acts = b.acts;
    if (level === 'easy') {
      if (AI_TUNE.easyPointOnly) {   // 쉬움 — 점수 카드부터(0점 보너스 카드는 점수 카드가 없을 때만)
        var ptBuys = acts.filter(function (a) { return a.type === 'buy' && CARDS[a.cardId].pv > 0; });
        var nonPt = acts.filter(function (a) { return !(a.type === 'buy' && CARDS[a.cardId].pv === 0); });
        if (ptBuys.length && nonPt.length) acts = nonPt;
      }
      if (b.ctx.tt >= 10) {   // 볼이 10개로 꽉 차면: 살 수 있는 카드를 먼저 사고, 없으면 예약(마스터볼 확보)으로 빠져나온다 — 자리 바꾸기만 반복하지 않게
        var buysOnly = acts.filter(function (a) { return a.type === 'buy'; });
        if (buysOnly.length) acts = buysOnly;
        else {
          var resvOnly = aiReserveCandidates(aiMakeCtx(st, pi, 'normal'));
          if (resvOnly.length) acts = resvOnly;
        }
      }
      if (!acts.length) acts = aiReserveCandidates(aiMakeCtx(st, pi, 'normal'));   // 살 것도 받을 것도 없을 때만 예약
      if (!acts.length) return null;
      acts.sort(function (x, y) { return y.score - x.score; });
      var top = acts.slice(0, AI_TUNE.easyTop);
      var best = top[0].score;
      var pool = top.filter(function (a) { return best > 0 ? (a.score >= best * AI_TUNE.easyMinRatio) : (a.score >= best - 5); });
      var r = rnd ? rnd() : Math.random();
      var wts = pool.map(function (a, i) { return [AI_TUNE.easyW1, AI_TUNE.easyW2, AI_TUNE.easyW3, AI_TUNE.easyW4, AI_TUNE.easyW5][i] || 0.05; });
      var sum = wts.reduce(function (a, c) { return a + c; }, 0), acc = 0, pick = r * sum;
      for (var i = 0; i < pool.length; i++) { acc += wts[i]; if (pick <= acc) return pool[i]; }
      return pool[0];
    }
    /* 어려움 — 최소 턴 18점 계획: 상위 후보를 한 수 두어 보고 '18점까지 남은 턴'이 줄어드는 수를 고른다 */
    if (level === 'hard' && acts.length) {
      var baseT = aiTurnEstimate(st, pi);
      var sortedA = acts.slice().sort(function (x, y) { return y.score - x.score; });
      var cands = sortedA.slice(0, AI_TUNE.planTop);
      cands.forEach(function (a) {
        var cl = aiCloneState(st);
        aiApply(cl, pi, a);
        a._t = baseT - aiTurnEstimate(cl, pi);   // 클수록 18점이 빨라진다
      });
      if (AI_TUNE.planMode === 'add') {
        cands.forEach(function (a) { a.score += a._t * AI_TUNE.plan; });
      } else if (AI_TUNE.planMode === 'tie') {
        /* 점수가 사실상 같은(planWin 이내) 수들 중에서 '18점까지 남은 턴'이 가장 짧아지는 수를 고른다 */
        var topS = sortedA[0].score;
        var near = cands.filter(function (a) { return a.score >= topS - AI_TUNE.planWin; });
        if (near.length > 1) {
          var bn = near[0];
          for (var ni = 1; ni < near.length; ni++) {
            if (near[ni]._t > bn._t + 1e-9 || (Math.abs(near[ni]._t - bn._t) <= 1e-9 && near[ni].score > bn.score)) bn = near[ni];
          }
          bn.score += 100000;   // 플래너가 고른 수를 최우선으로
        }
      }
    }
    var bestA = null;
    acts.forEach(function (a) {
      var s = a.score + (rnd ? rnd() * 0.4 : 0);
      if (!bestA || s > bestA._s) { a._s = s; bestA = a; }
    });
    return bestA;
  }

  /* ---- 상태 변경(순수) ---- */
  function aiApply(st, pi, act) {
    var p = st.players[pi];
    var info = { hi: { bank: [], open: [], reserved: [], caught: [], tok: false, evo: false, master: false, discard: [] }, text: '' };
    if (act.type === 'buy') {
      var id = null;
      if (act.where === 'open') id = st.open[act.tier][act.idx];
      else if (act.where === 'special') id = st[act.tier] ? st[act.tier].top : null;
      else id = p.reserved[act.idx];
      var card = CARDS[id], pay = canPay(p, card);
      BALLS.forEach(function (c) { p.tokens[c] -= pay[c]; st.bank[c] += pay[c]; });
      p.tokens.master -= pay.master; st.bank.master += pay.master;
      if (pay.master > 0) info.hi.master = true;   /* v2.8.2 — 마스터볼 개수가 바뀌면 마스터볼 알약도 강조 */
      if (act.where === 'open') st.open[act.tier][act.idx] = st.decks[act.tier].length ? st.decks[act.tier].shift() : null;
      else if (act.where === 'special') { var pile = st[act.tier]; pile.top = pile.deck.length ? pile.deck.shift() : null; }
      else p.reserved.splice(act.idx, 1);
      p.cards.push(id);
      info.hi.caught.push(p.cards.length - 1);
      if (act.where === 'open') info.hi.open.push({ tier: act.tier, idx: act.idx, kind: 'buy' });
      else if (act.where === 'special') info.hi.special = act.tier;   /* v2.8.1 — 희귀·전설/환상 공개 카드 포획 강조 */
      info.text = '포획: ' + card.name + ' (+' + card.pv + '점' + (pay.master ? ' · 마스터볼 ' + pay.master + '개 사용' : '') + ')';
    } else if (act.type === 'take3' || act.type === 'take2') {
      var got = {};
      act.colors.forEach(function (c) { st.bank[c]--; p.tokens[c]++; got[c] = (got[c] || 0) + 1; });
      info.hi.bank = Object.keys(got);
      info.hi.tok = true;
      var names = Object.keys(got).map(function (c) { return BALL_KO[c] + (got[c] > 1 ? ' ' + got[c] + '개' : ''); });
      info.text = (act.type === 'take2' ? '같은 색 2개 획득: ' : '서로 다른 볼 ' + act.colors.length + '개 획득: ') + names.join(' · ');
    } else if (act.type === 'reserve') {
      var id2 = st.open[act.tier][act.idx];
      st.open[act.tier][act.idx] = st.decks[act.tier].length ? st.decks[act.tier].shift() : null;
      p.reserved.push(id2);
      var gotM = false;
      if (st.bank.master > 0) { st.bank.master--; p.tokens.master++; gotM = true; }
      info.hi.open.push({ tier: act.tier, idx: act.idx, kind: 'reserve' });
      info.hi.reserved.push(p.reserved.length - 1);
      /* v2.8.2 — 예약으로 마스터볼을 받았으면 마스터볼 알약 + 공용 마스터볼 공급처도 AI 색으로 강조 */
      if (gotM) { info.hi.tok = true; info.hi.master = true; info.hi.bank.push('master'); }
      info.text = '예약: ' + CARDS[id2].name + (gotM ? ' (+ 마스터볼 1개)' : '');
    } else if (act.type === 'reserveDeck') {
      var id3 = st.decks[act.tier].shift();
      p.reserved.push(id3);
      var gotM2 = false;
      if (st.bank.master > 0) { st.bank.master--; p.tokens.master++; gotM2 = true; }
      info.hi.reserved.push(p.reserved.length - 1);
      if (gotM2) { info.hi.tok = true; info.hi.master = true; info.hi.bank.push('master'); }
      info.text = act.tier + '단계 덱 맨 위 예약' + (gotM2 ? ' (+ 마스터볼 1개)' : '');
    }
    return info;
  }
  function aiValidAction(st, pi, act) {
    if (!act) return false;
    var p = st.players[pi];
    if (act.type === 'buy') {
      var id = null;
      if (act.where === 'open') id = st.open[act.tier] ? st.open[act.tier][act.idx] : null;
      else if (act.where === 'special') id = st[act.tier] ? st[act.tier].top : null;
      else if (act.where === 'reserved') id = p.reserved[act.idx];
      if (!id) return false;
      return canPay(p, CARDS[id]).ok;
    }
    if (act.type === 'take3') {
      if (!act.colors || !act.colors.length) return false;
      var uniq = {}; act.colors.forEach(function (c) { uniq[c] = (uniq[c] || 0) + 1; });
      var avail = BALLS.filter(function (c) { return st.bank[c] >= 1; }).length;
      if (act.colors.length !== Math.min(3, avail)) return false;
      for (var k in uniq) { if (uniq[k] !== 1) return false; if (st.bank[k] < 1) return false; }
      return true;
    }
    if (act.type === 'take2') return !!act.color && st.bank[act.color] >= 4;
    if (act.type === 'reserve') return p.reserved.length < 3 && !!(st.open[act.tier] && st.open[act.tier][act.idx]);
    if (act.type === 'reserveDeck') return p.reserved.length < 3 && !!(st.decks[act.tier] && st.decks[act.tier].length);
    return false;
  }

  /* ---- 10개 초과 반납(자동) ---- */
  function aiDiscardTo(st, pi, level, rnd, keepCols) {
    var returned = [], guard = 0;
    while (totalTokens(st.players[pi]) > 10 && guard++ < 24) {
      var p = st.players[pi];
      var ctx = aiMakeCtx(st, pi, level === 'hard' ? 'normal' : level);
      var cols = ALLB.filter(function (c) { return p.tokens[c] > 0; });
      if (!cols.length) break;
      var kv = function (c) { return (c === 'master' ? ctx.tv.master : ctx.tv[c]) + (keepCols && keepCols.indexOf(c) >= 0 ? 7 : 0); };   // 방금 받은 볼은 덜 반납
      cols.sort(function (a, b) { return kv(a) - kv(b); });
      var pick = cols[0];
      if (level === 'easy' && rnd && rnd() < AI_TUNE.easyDiscRnd) {   // 쉬움 — 가끔 차선 반납(방금 받은 볼은 피해)
        var alts = cols.filter(function (c) { return !(keepCols && keepCols.indexOf(c) >= 0); });
        if (alts.length) pick = alts[Math.min(alts.length - 1, Math.floor(rnd() * alts.length))];
      }
      p.tokens[pick]--; st.bank[pick]++;
      returned.push(pick);
    }
    return returned;
  }

  /* ---- 진화(차례 끝 1회 · 자동) ---- */
  function aiEvolveOptions(st, pi) {
    var p = st.players[pi], b = bonusOf(p), out = [];
    (p.cards || []).forEach(function (id, ci) {
      var c = CARDS[id];
      if (!c.evo || (b[c.evo.type] || 0) < c.evo.n) return;
      var tg = aiEvoTargets(st, p, c);
      if (tg.length) out.push({ ci: ci, card: c, targets: tg });
    });
    return out;
  }
  function aiPickEvolve(st, pi, level, rnd) {
    var opts = aiEvolveOptions(st, pi);
    if (!opts.length) return null;
    if (level === 'easy') {   // 쉬움 — 조건 맞는 것 중 아무거나(가벼운 최적화)
      var o = opts[Math.floor((rnd ? rnd() : Math.random()) * opts.length)];
      return { ci: o.ci, target: o.targets[0] };
    }
    var p = st.players[pi], b = bonusOf(p), best = null;
    opts.forEach(function (o) {
      o.targets.forEach(function (tg) {
        var nc = CARDS[tg.toId];
        var sc = (nc.pv - o.card.pv) * 100 + (nc.bonusN * aiColorWeight(p, nc.bonus) - o.card.bonusN * aiColorWeight(p, o.card.bonus));
        if (nc.evo && aiNextInfo(nc)) sc += 20;
        sc += level === 'hard' ? AI_TUNE.evoTieHard : AI_TUNE.evoTie;   // 동점 타이브레이크(진화 횟수) 가치
        if (tg.where === 'reserved') sc += 12;   // 내 예약에서 가져오면 중앙을 비우지 않음
        if (level === 'hard' && tg.where === 'open') {   // 상대가 이 카드로 진화할 수 있었으면 견제 효과
          st.players.forEach(function (q, qi) {
            if (qi === pi) return;
            var qb = bonusOf(q);
            (q.cards || []).forEach(function (id) {
              var qc = CARDS[id];
              if (qc.evo && qc.evo.to === nc.name && (qb[qc.evo.type] || 0) >= qc.evo.n) sc += AI_TUNE.evoDeny;
            });
          });
        }
        if (!best || sc > best.sc) best = { ci: o.ci, target: tg, sc: sc };
      });
    });
    return best;
  }
  function aiApplyEvolve(st, pi, choice) {
    var p = st.players[pi];
    var oldId = p.cards[choice.ci], oldC = CARDS[oldId], tg = choice.target, newId;
    if (tg.where === 'open') {
      newId = st.open[tg.tier][tg.idx];
      st.open[tg.tier][tg.idx] = st.decks[tg.tier].length ? st.decks[tg.tier].shift() : null;
    } else { newId = p.reserved[tg.idx]; p.reserved.splice(tg.idx, 1); }
    var nc = CARDS[newId];
    p.cards.splice(choice.ci, 1);
    p.evolved.push(oldId);
    p.cards.push(newId);
    st.evoUsed = st.turn;
    return { old: oldC, neu: nc, ci: p.cards.length - 1 };
  }

  /* ---- 어려움 전용: 18점까지 예상 남은 턴(휴리스틱) + 상태 복제 ---- */
  function aiCloneState(st) {
    var c = { n: st.n, first: st.first || 0, cur: st.cur, turn: st.turn, evoUsed: st.evoUsed, endTrigger: st.endTrigger,
      bank: {}, decks: {}, open: {}, rare: { deck: st.rare.deck.slice(), top: st.rare.top }, legend: { deck: st.legend.deck.slice(), top: st.legend.top }, players: [] };
    ALLB.forEach(function (k) { c.bank[k] = st.bank[k]; });
    [1, 2, 3].forEach(function (l) { c.decks[l] = st.decks[l].slice(); c.open[l] = st.open[l].slice(); });
    st.players.forEach(function (p) {
      c.players.push({ name: p.name, ai: p.ai, trainer: p.trainer, tokens: { monster: p.tokens.monster, super: p.tokens.super, hyper: p.tokens.hyper, heal: p.tokens.heal, quick: p.tokens.quick, master: p.tokens.master },
        cards: p.cards.slice(), evolved: p.evolved.slice(), reserved: p.reserved.slice() });
    });
    return c;
  }
  function aiTurnEstimate(st, pi) {
    var p = st.players[pi], sc = scoreOf(p);
    if (sc >= 18) return 0;
    var need = 18 - sc, b = bonusOf(p), pool = [];
    aiTargetList(st, p).forEach(function (t) {
      var c = t.card; if (!c.pv) return;
      var rem = aiRemain(st, p, c);
      var turns = rem.all <= 0 ? 0.6 : (Math.ceil(rem.all / 3) + 0.6);
      pool.push({ pv: c.pv, turns: Math.max(0.6, turns) });
    });
    aiEvolveOptions(st, pi).forEach(function (o) {   // 바로 할 수 있는 진화는 이번 차례 끝 무료 점수
      o.targets.forEach(function (tg) { var gain = CARDS[tg.toId].pv - o.card.pv; if (gain > 0) pool.push({ pv: gain, turns: 0.35 }); });
      return;
    });
    pool.sort(function (a, b2) { return (b2.pv / b2.turns) - (a.pv / a.turns); });
    var acc = 0, turnsSum = 0, k = 0;
    while (acc < need && k < pool.length) {
      var it = pool[k++];
      acc += it.pv;
      turnsSum += it.turns * (k === 1 ? 1 : 0.55);   // 후속 카드는 병행 수집으로 더 빠르게
    }
    if (acc < need) turnsSum += (need - acc) * 2.5;
    var totB = 0; BALLS.forEach(function (c) { totB += b[c] || 0; });
    turnsSum *= Math.max(0.55, 1 - 0.02 * totB);     // 보너스가 많을수록 가속
    return turnsSum;
  }

  /* ---- 자가 대전 시뮬레이션(검증용 · DOM 없이 동작) ---- */
  function aiSimState(seed) {
    var rnd0 = makeRng(seed || 1);
    var decks = { 1: shuffle(BY_LVL[1].slice(), rnd0), 2: shuffle(BY_LVL[2].slice(), rnd0), 3: shuffle(BY_LVL[3].slice(), rnd0) };
    var open = { 1: [], 2: [], 3: [] };
    [1, 2, 3].forEach(function (l) { for (var i = 0; i < 4; i++) open[l].push(decks[l].shift() || null); });
    var rare = shuffle(BY_LVL.rare.slice(), rnd0), legend = shuffle(BY_LVL.legend.slice(), rnd0);
    var per = 4;
    var bank = { monster: per, super: per, hyper: per, heal: per, quick: per, master: 5 };
    var players = [0, 1].map(function (i) {
      return { name: i ? AI_NAME : '플레이어 1', ai: i === 1, trainer: i, rules: defRules(),
        tokens: { monster: 0, super: 0, hyper: 0, heal: 0, quick: 0, master: 0 }, cards: [], evolved: [], reserved: [] };
    });
    return { screen: 'play', n: 2, vsAI: 'normal', first: 0, seed: seed || 0, players: players, bank: bank, decks: decks, open: open,
      rare: { deck: rare.slice(1), top: rare[0] || null }, legend: { deck: legend.slice(1), top: legend[0] || null },
      cur: 0, turn: 1, stage: 'action', evoUsed: null, endTrigger: null };
  }
  /* 강한 평가자(보통 기준) 대비 후회값(0=최선, 1=최선의 가치가 0인 수준) */
  function aiStrongRegret(st, pi, act, level) {
    var pool = aiBuildActs(st, pi, 'normal').acts;
    if (level === 'easy') pool = pool.filter(function (a) { return a.type === 'buy' || a.type === 'take3' || a.type === 'take2'; });   // 쉬움의 합리적 후보 = 구매·볼 받기
    if (!pool.length) return null;
    var best = -1e18; pool.forEach(function (a) { if (a.score > best) best = a.score; });
    var key = aiActKey(act), got = null;
    pool.forEach(function (a) { if (aiActKey(a) === key) got = a.score; });
    if (got == null) return null;
    var denom = Math.max(70, Math.abs(best));
    return (best - got) / denom;
  }
  function aiSimTurn(st, pi, level, rnd, stats) {
    var p = st.players[pi];
    var beforeTok = JSON.stringify(p.tokens);
    var ttBefore = totalTokens(p);
    var act = aiDecide(st, pi, level, rnd);
    if (!act) { stats.stuck = (stats.stuck || 0) + 1; return 'stuck'; }   // 할 수 있는 행동이 없음(둘 다 볼 10개·공급처 볼 0) → 차례 넘김
    if (!aiValidAction(st, pi, act)) { stats.invalid = (stats.invalid || 0) + 1; return null; }
    var regret = aiStrongRegret(st, pi, act, level);
    var info = aiApply(st, pi, act);
    if (totalTokens(p) > 10) aiDiscardTo(st, pi, level, rnd, info.hi.bank);
    var wasted = (act.type === 'take2' || act.type === 'take3') && JSON.stringify(p.tokens) === beforeTok;
    if (wasted) stats.wastedTake = (stats.wastedTake || 0) + 1;
    var takeFull = (act.type === 'take2' || act.type === 'take3') && ttBefore >= 10;   // 볼 10개에서 받고 반납(자리 바꾸기)
    if (takeFull) stats.takeFull = (stats.takeFull || 0) + 1;
    if (wasted || takeFull) { stats.stall = (stats.stall || 0) + 1; stats.stallRun = (stats.stallRun || 0) + 1; stats.maxStall = Math.max(stats.maxStall || 0, stats.stallRun); }
    else stats.stallRun = 0;
    var evoC = aiPickEvolve(st, pi, level, rnd);
    var evo = evoC ? aiApplyEvolve(st, pi, evoC) : null;
    if (st.endTrigger === null && scoreOf(p) >= 18) st.endTrigger = pi;
    stats.acts = stats.acts || {};
    stats.acts[act.type] = (stats.acts[act.type] || 0) + 1;
    stats.hist = stats.hist || { lt20: 0, lt45: 0, ge45: 0 };
    if (regret == null) stats.hist.na = (stats.hist.na || 0) + 1;
    else if (regret < 0.2) stats.hist.lt20++;
    else if (regret < 0.45) stats.hist.lt45++;
    else stats.hist.ge45++;
    /* 헛짓 = 구매·볼 받기에서 강한 평가 최선 대비 45% 넘게 손해(또는 무효·빈 수). 견제용 예약은 전략이라 제외 */
    var blunder = (regret != null && regret > 0.45 && act.type !== 'reserve');
    if (blunder) { stats.blunders = (stats.blunders || 0) + 1; stats.consec = (stats.consec || 0) + 1; stats.maxConsec = Math.max(stats.maxConsec || 0, stats.consec); }
    else stats.consec = 0;
    return { act: act, info: info, evo: evo, regret: regret, blunder: blunder };
  }
  function aiSimulate(gamesPerPair, seedBase) {
    gamesPerPair = gamesPerPair || 100;
    seedBase = seedBase || 20261226;
    var levels = ['easy', 'normal', 'hard'];
    var pairs = [['easy', 'normal'], ['easy', 'hard'], ['normal', 'hard']];
    var out = { gamesPerPair: gamesPerPair, seedBase: seedBase, pairs: {}, overall: {}, stats: {}, illegal: 0 };
    levels.forEach(function (L) { out.stats[L] = { decisions: 0, blunders: 0, consec: 0, maxConsec: 0, wastedTake: 0, invalid: 0, acts: {}, games: 0, wins: 0, losses: 0, scoreSum: 0, longestGame: 0, sumTurns: 0 }; });
    pairs.forEach(function (pr, pIdx) {
      var rec = { a: pr[0], b: pr[1], aWins: 0, bWins: 0, games: 0, turnsSum: 0, aScoreSum: 0, bScoreSum: 0, aTurnsSum: 0, bTurnsSum: 0 };
      for (var g = 0; g < gamesPerPair; g++) {
        var seed = (seedBase + pIdx * 100003 + g * 7919) >>> 0;
        var st = aiSimState(seed);
        var seatLv = (g % 2 === 0) ? [pr[0], pr[1]] : [pr[1], pr[0]];   // 짝수 판은 a가 선(좌석 0)
        var rnd = makeRng((seed ^ 0x9e3779b9) >>> 0);
        var guard = 0, stuckRun = 0;
        while (guard++ < 300) {
          var pi = st.cur, lv = seatLv[pi];
          var r = aiSimTurn(st, pi, lv, rnd, out.stats[lv]);
          if (r === 'stuck') { stuckRun++; if (stuckRun >= 4) { out.stuckGames = (out.stuckGames || 0) + 1; break; } st.cur = (st.cur + 1) % st.n; st.turn++; continue; }
          stuckRun = 0;
          if (!r) { out.illegal++; break; }   // 규칙 위반
          out.stats[lv].decisions++;
          if (st.endTrigger !== null) {
            var roundLast = ((st.first || 0) + st.n - 1) % st.n;
            var nxt = (st.cur + 1) % st.n;
            if (st.cur === roundLast || nxt === st.endTrigger) break;
          }
          st.cur = (st.cur + 1) % st.n; st.turn++;
        }
        var sc0 = scoreOf(st.players[0]), sc1 = scoreOf(st.players[1]);
        var ev0 = st.players[0].evolved.length, ev1 = st.players[1].evolved.length;
        var cd0 = st.players[0].cards.length, cd1 = st.players[1].cards.length;
        var w;
        if (sc1 !== sc0) w = sc1 > sc0 ? 1 : 0;
        else if (ev1 !== ev0) w = ev1 > ev0 ? 1 : 0;
        else if (cd1 !== cd0) w = cd1 > cd0 ? 1 : 0;
        else w = 0;
        var winLv = seatLv[w];
        var aWin = (winLv === pr[0]);
        if (aWin) rec.aWins++; else rec.bWins++;
        rec.games++; rec.turnsSum += st.turn;
        rec.aScoreSum += (seatLv[0] === pr[0] ? sc0 : sc1); rec.bScoreSum += (seatLv[0] === pr[0] ? sc1 : sc0);
        [0, 1].forEach(function (seat) {
          var L = seatLv[seat], stt = out.stats[L], sc = seat ? sc1 : sc0;
          stt.games++; stt.sumTurns += st.turn; stt.scoreSum += sc; stt.longestGame = Math.max(stt.longestGame, st.turn);
          if (L === winLv) stt.wins++; else stt.losses++;
        });
      }
      rec.winRateA = rec.games ? rec.aWins / rec.games : 0;
      rec.avgTurns = rec.games ? rec.turnsSum / rec.games : 0;
      rec.avgScoreA = rec.games ? rec.aScoreSum / rec.games : 0;
      rec.avgScoreB = rec.games ? rec.bScoreSum / rec.games : 0;
      out.pairs[pr[0] + '_vs_' + pr[1]] = rec;
    });
    levels.forEach(function (L) {
      var s = out.stats[L];
      out.overall[L] = { winRate: s.games ? s.wins / s.games : 0, wins: s.wins, losses: s.losses, games: s.games,
        avgScore: s.games ? s.scoreSum / s.games : 0, avgTurns: s.games ? s.sumTurns / s.games : 0 };
    });
    return out;
  }

  /* ---- 실제 대전: AI 한 차례 실행 → 요약 배너 + 보드 강조 ---- */
  function runAITurn() {
    if (!S || S.screen !== 'play' || !S.vsAI || S.cur !== aiIdx()) return;
    var lv = S.vsAI, pi = aiIdx();
    S.evoPopup = null;   /* v2.8.2 — 지난 진화 팝업 내림(이번 차례에 진화하면 아래에서 다시 채운다) */
    var rnd = makeRng(((Date.now() & 0x7fffffff) ^ (S.turn * 2654435761)) >>> 0);
    var act = aiDecide(S, pi, lv, rnd);
    if (!act) { S.stage = 'end'; S.aiBanner = { text: '할 수 있는 행동이 없어 차례를 넘겼어요' }; S.aiHi = {}; save(); render(); return; }
    var info = aiApply(S, pi, act);
    var parts = [info.text];
    var p = S.players[pi], hi = info.hi;
    if (totalTokens(p) > 10) {
      var ret = aiDiscardTo(S, pi, lv, rnd, info.hi.bank);
      hi.discard = ret;
      if (ret.length) {
        var cnt = {}; ret.forEach(function (c) { cnt[c] = (cnt[c] || 0) + 1; });
        parts.push('10개 초과 → ' + Object.keys(cnt).map(function (c) { return BALL_KO[c] + ' ' + cnt[c] + '개'; }).join('·') + ' 반납');
        hi.tok = true;
      }
    }
    var evoC = aiPickEvolve(S, pi, lv, rnd);
    if (evoC) {
      var ev = aiApplyEvolve(S, pi, evoC);
      hi.caught.push(ev.ci); hi.evo = true;
      /* v2.8.2 — AI 진화도 중앙 팝업으로 보여 준다 */
      S.evoPopup = { pi: pi, oldId: ev.old.id, newId: ev.neu.id, gain: ev.neu.pv - ev.old.pv, score: scoreOf(p) };
      parts.push('✨ ' + ev.old.name + ' → ' + ev.neu.name + ' 진화 (+' + (ev.neu.pv - ev.old.pv) + '점)');
    }
    if (S.endTrigger === null && scoreOf(p) >= 18) {
      S.endTrigger = pi;
      S.endNotice = true;
      parts.push('18점 달성!');
    }
    S.pending = null; S.sel = null; S.evoPick = null;
    S.stage = 'end';
    S.aiBanner = { text: parts.join(' · '), lv: lv };
    S.aiHi = hi;
    S.msg = 'AI가 행동을 마쳤어요 — [내 차례 시작 ➜]를 누르세요';
    save(); render();
  }

  /* ================= 렌더 ================= */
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
    try { root.style.setProperty('--aihi', (S.vsAI && S.colors && S.colors[1]) || '#d8394a'); } catch (e) { }   // v2.8 — AI 강조색
    if (S.screen === 'setup') { clearEvoPopTimer(); root.innerHTML = renderSetup(); return; }
    if (S.stage === 'over' && !S.rank) computeRank();
    root.innerHTML = renderPlay();
    if (S.evoPopup) scheduleEvoPopAutoClose(); else clearEvoPopTimer();
  }

  /* ================= v2.4 — 헤더(몬스터볼 아이콘 · 도우미 표시 요약 버튼 + 플레이어별 팝오버) · 선 배지 ================= */
  var CROWN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 8.2l5 3.6L12 5l4.4 6.8 5-3.6-1.1 9.6H3.7z" ' +
    'fill="#C98A0E" stroke="#8A5C00" stroke-width="1.1" stroke-linejoin="round"/>' +
    '<rect x="4.2" y="18.2" width="15.6" height="2.4" rx="1.1" fill="#8A5C00"/></svg>';
  function firstBadgeHtml(small) {
    return '<span class="pk-first' + (small ? ' sm' : '') + '" title="선 플레이어"><span class="pf-ic">' + CROWN_SVG + '</span>선</span>';
  }
  var POP_OPEN = false;   // 도우미 표시 팝오버 열림(UI 상태 · 저장 안 함)
  var HELPER_OPTS = [
    { k: 'showCatch', cls: 'pk-pop-catch', ic: '🎯', lb: '포획' },
    { k: 'showMaster', cls: 'pk-pop-master', ic: '🔮', lb: '마스터볼' },
    { k: 'showEvo', cls: 'pk-pop-evo', ic: '✨', lb: '진화' }
  ];
  function ruleOwnerIdx() {
    if (!S) return 0;
    if (S.screen === 'play' && S.stage === 'over' && S.viewP != null) return S.viewP;
    return S.cur || 0;
  }
  function rulesOfIdx(pi) {
    if (S && S.players && S.players[pi]) return rulesOf(S.players[pi]);
    return normRules((S && S.prules && S.prules[pi]) || (S && S.rules));
  }
  function playerNameOf(pi) {
    return (S && S.players && S.players[pi] && S.players[pi].name) || (S && S.names && S.names[pi]) || ('플레이어 ' + (pi + 1));
  }
  function helperSummaryHtml() {
    var r = rulesOfIdx(ruleOwnerIdx());
    var hs = HELPER_OPTS.map(function (o) {
      var on = r[o.k] !== false;
      return '<span class="hs ' + o.cls + (on ? ' on' : ' off') + '"><i>' + o.ic + '</i>' + o.lb + (on ? '' : ' OFF') + '</span>';
    }).join('');
    return '<button type="button" class="pk-hsum" data-act="helperPop" aria-expanded="' + (POP_OPEN ? 'true' : 'false') + '" title="도우미 표시 — 눌러서 플레이어별 ON/OFF">' +
      '<span class="hsum-cap">🧭 도우미 표시</span>' + hs + '<span class="hcaret">' + (POP_OPEN ? '▲' : '▼') + '</span></button>';
  }
  function helperPopHtml() {
    if (!POP_OPEN || !S || S.screen !== 'play') return '';
    var n = S.n, rows = '', allOn = true, allOff = true;
    for (var i = 0; i < n; i++) {
      var pr = rulesOfIdx(i);
      var chips = HELPER_OPTS.map(function (o) {
        var on = pr[o.k] !== false;
        return '<button type="button" class="pp-rule ' + o.cls + (on ? ' on' : '') + '" data-act="ruleSet" data-p="' + i + '" data-k="' + o.k + '" aria-pressed="' + on + '">' +
          '<span class="ppic">' + o.ic + '</span>' + o.lb + '<span class="ppst">' + (on ? 'ON' : 'OFF') + '</span></button>';
      }).join('');
      HELPER_OPTS.forEach(function (o) { if (pr[o.k] !== false) allOff = false; else allOn = false; });
      rows += '<div class="pk-pop-row"><span class="pp-dot" style="background:' + pColor(i) + '"></span>' +
        '<span class="pp-name">' + esc(playerNameOf(i)) + '</span>' +
        (i === (S.first || 0) ? '<span class="pp-first">♛ 선</span>' : '') + chips + '</div>';
    }
    return '<div class="pk-pop" role="dialog" aria-label="도우미 표시 플레이어별 ON/OFF">' +
      '<div class="pk-pop-h"><b>🧭 도우미 표시</b><small>플레이어별 ON/OFF</small>' +
      '<span class="pk-pop-all"><button type="button" class="' + (allOn ? 'on' : '') + '" data-act="rulesAll" data-v="1">전체 ON</button>' +
      '<button type="button" class="' + (allOff ? 'on' : '') + '" data-act="rulesAll" data-v="0">전체 OFF</button></span></div>' +
      rows + '<div class="pk-pop-foot">누르면 바로 적용 — 플레이 중에도 바꿀 수 있어요 · OFF면 해당 힌트가 숨겨져요</div></div>';
  }
  /* v2.7 — 상단 버튼 아이콘을 캐스캐디아와 같은 SVG(책·셔플)로 통일 */
  var HDR_BOOK_SVG = '<svg class="bg-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v13.4c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6.4v13.4" stroke="currentColor" stroke-width="1.8"/></svg>';
  var HDR_SHUFFLE_SVG = '<svg class="bg-hic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4.4c4.6 0 5.6 10 10.2 10H21M3 17h4.4c1.4 0 2.4-.9 3.3-2.2M21 7h-3.4c-1.4 0-2.4.9-3.3 2.2M18.2 4.2L21 7l-2.8 2.8M18.2 14.2L21 17l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function headerHtml(play) {
    // 껍데기(app.js)가 있으면 공통 1줄 헤더 헬퍼를 사용(버튼은 app.js 위임으로 동작)
    var base;
    if (window.BG_APP && typeof window.BG_APP.headerHTML === 'function') {
      base = window.BG_APP.headerHTML('pokemon-splendor');
      /* v2.4 — 홈 버튼 옆 아이콘을 이모지(⚡) 대신 몬스터볼 SVG로 교체 */
      base = base.replace(/(<span class="bg-hico"[^>]*>)[^<]*(<\/span>)/, '$1' + ballSvg('monster', 24) + '$2');
      /* v2.7 — 설명서(📖)·새 게임(🔄) 이모지를 캐스캐디아 SVG 아이콘으로 */
      base = base.replace('📖 설명서', HDR_BOOK_SVG + ' 설명서').replace('🔄 새 게임', HDR_SHUFFLE_SVG + ' 새 게임');
      if (play) base = base.replace('<div class="bg-hdr-r">', '<div class="pk-hwrap">' + helperSummaryHtml() + helperPopHtml() + '</div><div class="bg-hdr-r">');
      return base;
    }
    return '<header class="pk-top">' +
      '<button class="pk-hbtn home" data-act="home" title="홈으로">← 홈</button>' +
      '<div class="pk-brand">' + ballSvg('monster', 25) + '<b>포켓몬 스플렌더</b><small>Splendor Pokémon</small></div>' +
      '<span class="pk-spacer"></span>' +
      (play ? '<div class="pk-hwrap pk-hwrap-in">' + helperSummaryHtml() + helperPopHtml() + '</div>' : '') +
      '<button class="pk-hbtn" data-act="manual">' + HDR_BOOK_SVG + ' 설명서</button>' +
      '<button class="pk-hbtn gold" data-act="newgame">' + HDR_SHUFFLE_SVG + ' 새 게임</button>' +
      '</header>';
  }

  /* ================= 설정 화면 v2.2 (확정 시안 02-poke + 서연 님 지시 반영) ================= */
  var SETUP_OPTS = [
    { k: 'showCatch', label: '포획', full: '포획 표시', accent: '#2E8B4F', soft: '#EAF6EC', ob: '#A9D9B6', dark: '#1F6B3A', demo: '포획 가능', w: 98,
      on: '잡을 수 있는 포켓몬 카드에 <b>초록 테두리</b> + <b>포획 가능</b> 배지', off: '표시 없음 — 카드를 직접 보고 계산해요' },
    { k: 'showMaster', label: '마스터볼', full: '마스터볼', accent: '#7A3FA8', soft: '#F3E8FF', ob: '#C3A4E4', dark: '#52276F', demo: '마스터볼 1개 사용', w: 122,
      on: '카드 선택 시 <b>잡기 버튼 보라 강조</b> + <b>마스터볼 N개 사용</b> 표시', off: '보라 강조 없음 — 직접 계산해요' },
    { k: 'showEvo', label: '진화', full: '진화 알림', accent: '#C25F00', soft: '#FFF4E4', ob: '#EDBA82', dark: '#8F4500', demo: '✨ 진화 가능 2장', w: 98,
      on: '진화 가능한 카드에 <b>주황(#FF6B00) 강조 테두리</b>가 보여요', off: '강조 테두리 숨김 — 자기 차례에 <b>카드를 직접 눌러 진화</b>' }
  ];
  function setupCountOn(k, n) { var c = 0; for (var i = 0; i < n; i++) if ((S.prules[i] || {})[k] !== false) c++; return c; }

  function setupGbarHtml() {
    var n = S.n;
    var lab = '<div class="pk-gbar-lab"><b>👥 전체 적용</b><span>한 번에 모두<br>켜기 · 끄기</span></div>';
    var btns = SETUP_OPTS.map(function (o) {
      var c = setupCountOn(o.k, n), st = c === n ? 'all' : (c === 0 ? 'off' : 'part');
      var pill = st === 'all' ? '전체 ON' : (st === 'off' ? '전체 OFF' : '일부 ' + c + '/' + n);
      var hint = st === 'all' ? '누르면 전체 OFF' : '누르면 전체 ON';
      var pips = '';
      for (var i = 0; i < n; i++) {
        var on = (S.prules[i] || {})[o.k] !== false;
        pips += '<i class="' + (on ? 'on' : '') + '" style="--c:' + pColor(i) + '" title="' + esc(S.names[i] || ('플레이어 ' + (i + 1))) + '">' + (i + 1) + '</i>';
      }
      return '<button type="button" class="pk-gbtn ' + st + '" data-act="gall" data-k="' + o.k + '" aria-pressed="' + (st === 'all') + '" style="--oc:' + o.accent + '" title="' + esc(o.full) + ' — ' + hint + '">' +
        '<span class="pk-gbtn-l1"><i class="pk-okey"></i><b>' + esc(o.full) + '</b><span class="pk-gpill">' + pill + '</span></span>' +
        '<span class="pk-gbtn-l2"><span class="pk-pips">' + pips + '</span><span class="pk-ghint">' + hint + '</span></span></button>';
    }).join('');
    return '<div class="pk-gbar">' + lab + btns + '</div>';
  }

  function paletteHtml(i) {
    if (S.paletteFor !== i) return '';
    return '<div class="pk-palette" data-pal="' + i + '">' + PALETTE.map(function (c) {
      return '<button type="button" class="pk-swatch' + (pColor(i) === c ? ' on' : '') + '" data-act="pickColor" data-p="' + i + '" data-c="' + c + '" style="background:' + c + '" aria-label="색 선택 ' + c + '"></button>';
    }).join('') + '</div>';
  }

  function setupRowHtml(i) {
    var pr = S.prules[i] || defRules();
    var col = pColor(i);
    var onCount = RULE_KEYS.filter(function (k) { return pr[k] !== false; }).length;
    var stTxt = onCount === 0 ? '도우미 모두 꺼짐' : ('도우미 ' + onCount + '개 켜짐');
    var stCls = onCount === 0 ? 's-off' : (onCount === RULE_KEYS.length ? 's-on' : 's-mid');
    /* v2.4 — 0번 플레이어는 '시작' 글자 대신 금색 왕관 '선' 배지 */
    var tagHtml = i === 0 ? firstBadgeHtml(false) : '<span class="pk-ptag">차례 ' + (i + 1) + '</span>';
    var trs = TRAINERS.map(function (t, ti) {
      var on = S.trainers[i] === ti;
      return '<button type="button" class="pk-trbtn2' + (on ? ' on' : '') + '" data-act="trainer" data-p="' + i + '" data-t="' + ti + '" aria-pressed="' + on + '" title="' + esc(t.name) + '">' +
        trainerBadge(ti, 22) + '<span>' + esc(t.short) + '</span></button>';
    }).join('');
    var chips = SETUP_OPTS.map(function (o) {
      var on = pr[o.k] !== false;
      return '<button type="button" class="pk-chip' + (on ? ' on' : '') + '" data-act="pring" data-p="' + i + '" data-k="' + o.k + '" aria-pressed="' + on + '" ' +
        'style="width:' + o.w + 'px;--oc:' + o.accent + ';--os:' + o.soft + '" title="' + esc(S.names[i] || ('플레이어 ' + (i + 1))) + ' — ' + esc(o.full) + ' ' + (on ? 'ON' : 'OFF') + '">' +
        '<span class="cico">' + (on ? '✓' : '–') + '</span><span class="clab">' + esc(o.label) + '</span><span class="cst">' + (on ? 'ON' : 'OFF') + '</span></button>';
    }).join('');
    return '<div class="pk-prow2" data-p="' + i + '" style="--pcol:' + col + ';--psoft:' + hexToRgba(col, .12) + '">' +
      '<div class="pk-pname"><div class="pk-nameline">' +
        '<button type="button" class="pk-ndot' + (S.paletteFor === i ? ' on' : '') + '" data-act="palette" data-p="' + i + '" style="--c:' + col + '" title="플레이어 색 바꾸기" aria-label="플레이어 ' + (i + 1) + ' 색 바꾸기"><i></i></button>' +
        '<input class="pk-namein" data-name="' + i + '" maxlength="12" value="' + esc(S.names[i] || '') + '" placeholder="플레이어 ' + (i + 1) + '" aria-label="플레이어 ' + (i + 1) + ' 이름">' +
        tagHtml +
        paletteHtml(i) +
      '</div><div class="pk-pstatus ' + stCls + '">' + stTxt + '</div></div>' +
      '<div class="pk-trs">' + trs + '</div><div class="pk-chips">' + chips + '</div></div>';
  }

  /* v2.8.1 — 설정 화면: 1인 (vs AI)일 때 플레이어 줄 아래에 붙는 AI 플레이어 줄.
     스플렌더(.sp-airow)와 같은 배치·버튼·톤: 왼쪽에 이름·난이도 설명, 오른쪽에 [쉬움][보통][어려움] 칩 */
  function aiSetupRowHtml() {
    var lv = (S.aiLevel === 'easy' || S.aiLevel === 'normal' || S.aiLevel === 'hard') ? S.aiLevel : 'normal';
    var defs = [
      { k: 'easy', label: '쉬움', desc: '아이가 이기기 쉬워요', col: '#2F8548', soft: '#EAF6EC' },
      { k: 'normal', label: '보통', desc: '할인·진화를 충실히 챙겨요', col: '#B7760A', soft: '#FFF4DC' },
      { k: 'hard', label: '어려움', desc: '상대 견제 · 18점을 최소 턴으로 노려요', col: '#B1502A', soft: '#FFE4DA' }
    ];
    var chips = defs.map(function (o) {
      var on = (lv === o.k);
      return '<button type="button" class="pk-chip pk-aichip' + (on ? ' on' : '') + '" data-act="setAI" data-v="' + o.k + '" aria-pressed="' + on + '" style="--oc:' + o.col + ';--os:' + (on ? o.soft : '#FBF7EF') + ';--cink:#fff" title="' + esc('AI 난이도 ' + o.label + ' — ' + o.desc) + '">' +
        '<span class="cico">' + (on ? '✓' : '·') + '</span><span class="clab">' + o.label + '</span><span class="cst">' + (on ? '선택' : '') + '</span></button>';
    }).join('');
    var cur = defs.filter(function (o) { return o.k === lv; })[0] || defs[1];
    var aiCol = (S.colors && S.colors[1]) || PLAYER_HUES[1];   /* AI의 실제 플레이어 색을 점에 보여 준다 */
    return '<div class="pk-prow2 pk-airow2" data-p="ai" style="--pcol:' + cur.col + ';--psoft:' + hexToRgba(cur.col, .10) + '">' +
      '<div class="pk-pname">' +
        '<div class="pk-nameline pk-ainameline"><span class="pk-ndot pk-ai-ndot" aria-hidden="true" style="background:' + aiCol + '" title="AI 플레이어 색 ' + esc(aiCol) + '">🤖</span>' +
          '<span class="pk-ainame">AI 플레이어</span><span class="pk-ptag">자동</span></div>' +
        '<div class="pk-pstatus s-mid">난이도 ' + cur.label + ' — ' + cur.desc + '</div>' +
      '</div>' +
      '<div class="pk-chips pk-aidiff">' + chips + '</div></div>';
  }

  function renderSetup() {
    var saved = loadSaved(); var n = S.n;
    /* v2.8 — 인원수에 1인 (vs AI) 추가 (2·3·4인 그대로 유지) */
    var cntBtns = [1, 2, 3, 4].map(function (k) {
      var main = k === 1 ? '1인 (vs AI)' : k + '명';
      var sub = k === 1 ? 'AI 대결 · 볼 각 4개' : ('볼 각 ' + (k === 2 ? 4 : k === 3 ? 5 : 7) + '개 · 마스터볼 5개');
      return '<button class="pk-cntbtn2' + (k === 1 ? ' ai' : '') + (n === k ? ' on' : '') + '" data-act="setN" data-n="' + k + '"><b>' + main + '</b><small>' + sub + '</small></button>';
    }).join('');
    var rows = '';
    for (var i = 0; i < n; i++) rows += setupRowHtml(i);
    if (n === 1) rows += aiSetupRowHtml();   /* v2.8.1 — AI 난이도 선택을 스플렌더처럼 AI 플레이어 줄로 */
    var legends = SETUP_OPTS.map(function (o) {
      return '<div class="pk-lg" style="--oc:' + o.accent + ';--os:' + o.soft + ';--ob:' + o.ob + ';--dark:' + o.dark + '">' +
        '<div class="pk-lg-h"><span class="pk-okey"></span><b>' + esc(o.full) + '</b><span class="pk-lg-demo">' + o.demo + '</span></div>' +
        '<div class="pk-lg-l"><i>ON</i><span>' + o.on + '</span></div>' +
        '<div class="pk-lg-l off"><i>OFF</i><span>' + o.off + '</span></div></div>';
    }).join('');
    var infoChips = ALLB.map(function (c) { return '<span>' + ballSvg(c, 14) + BALL_KO[c] + '</span>'; }).join('');
    return headerHtml(false) +
      '<div class="pk-setup"><div class="pk-sbody">' +
        '<div class="pk-topcard">' +
          '<span class="pk-cntlab"><i>1</i>인원</span><div class="pk-cntbtns">' + cntBtns + '</div>' +
          '<div class="pk-set-sub">' + ballSvg('monster', 22) + '<small>Splendor Pokémon · ' + (n === 1 ? '1인(vs AI)~4명' : '2~4명') + ' · 18점 · 약 30분</small></div>' +
        '</div>' +
        '<div class="pk-mainrow">' +
          '<section class="pk-maincard">' +
            '<div class="pk-cardhd"><span class="num">2</span> 플레이어 이름 · 트레이너 · 도우미 표시 <small>이름은 눌러서 바꾸고, 배지로 트레이너를 고르고, 칩으로 표시를 켜고 꺼요</small></div>' +
            setupGbarHtml() +
            '<div class="pk-rows">' + rows + '</div>' +
            (n === 1 ? '<div class="pk-ai-note"><span class="ain">🤖</span><span><b>1인 vs AI</b> — AI 트레이너가 맞수로 나와요.<br>AI가 한 차례를 마치면 <b>보드·카드 강조 + 행동 요약 배너</b>가 뜨고, <b>내 차례 시작 ➜</b>를 누르면 내 차례로 넘어가요. (난이도는 위 AI 플레이어 줄에서 고르세요)</span></div>' : '') +
            '<div class="pk-footnote2">💡 <span>색 점=플레이어 색 · 칩=그 플레이어만 · 전체 적용 버튼=모든 플레이어를 한 번에 바꿔요.</span></div>' +
          '</section>' +
          '<aside class="pk-side2">' +
            '<div class="pk-scard2"><div class="pk-cardhd"><span class="hic">💡</span> 도우미 표시 3가지 <small>ON일 때 보이는 것</small></div>' + legends + '</div>' +
            '<div class="pk-scard2"><div class="pk-cardhd"><span class="hic">👥</span> 전체 적용 버튼 상태</div>' +
              '<div class="pk-st-row">' +
                '<div class="pk-st-col"><span class="pill allon">전체 ON</span><small>모두 켜짐</small></div>' +
                '<div class="pk-st-col"><span class="pill part">일부 2/4</span><small>일부만 켜짐</small></div>' +
                '<div class="pk-st-col"><span class="pill alloff">전체 OFF</span><small>모두 꺼짐</small></div>' +
              '</div>' +
              '<div class="pk-st-note">누를 때마다 <b>일부 → 전체 ON → 전체 OFF</b> 순서로 바뀌어요.</div>' +
            '</div>' +
            '<div class="pk-scard2 grow"><div class="pk-cardhd"><span class="hic">🎲</span> 구성물 · 점수</div>' +
              '<div class="pk-info-l" title="1단계 35 · 2단계 30 · 3단계 15 · 희귀 5 · 전설/환상 5">포켓몬 카드 <b>90장</b>(1~3단계 80 · 희귀 5 · 전설/환상 5) · 볼 <b>40개</b></div>' +
              '<div class="pk-info-chips">' + infoChips + '</div>' +
              '<div class="pk-info-l"><b>18점</b> 달성 후 라운드 종료 · 동점이면 진화→포켓몬 많은 순 승리!</div>' +
              '<div class="pk-info-l">진화는 잡은 카드의 <b>볼 보너스로만</b> (가진 볼로는 불가)</div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
        '<div class="pk-bottomrow">' +
          '<div class="pk-ruleline"><span class="gic">🎲</span><span>차례마다 <b>행동 1가지</b> — 볼 3개 받기 · 같은 색 2개 · 예약+마스터볼 · 포켓몬 잡기<span class="sep">|</span>차례 끝 볼 <b>10개까지</b> · 진화 조건을 채우면 <b>진화</b> · <b>18점</b> 달성 후 라운드 종료</span></div>' +
          '<button class="pk-startbtn2" data-act="start">게임 시작 →</button>' +
          (saved ? '<button class="pk-resumebtn2" data-act="resume">↩ 이어하기 (' + (saved.vsAI ? '1인 vs AI · ' + (AI_LEVEL_KO[saved.vsAI] || '') : (saved.n + '명')) + ' · ' + saved.turn + '턴)</button>' : '') +
        '</div>' +
      '</div></div>';
  }

  /* v2.3 — 덱 뒷면 중앙 반투명 몬스터볼 엠블럼(순수 SVG · 외부 이미지 0) */
  function deckEmblemSvg(lvl) {
    /* v2.4 — 전설·환상(보라)·희귀(분홍) 뒷면 엠블럼 톤 추가 */
    var tint = lvl === 1 ? 'rgba(214,255,232,.22)' : (lvl === 3 ? 'rgba(212,230,255,.20)' : lvl === 'legend' ? 'rgba(236,220,255,.26)' : lvl === 'rare' ? 'rgba(255,222,238,.24)' : 'rgba(255,244,220,.22)');
    return '<svg class="dball" viewBox="0 0 48 48" aria-hidden="true">' +
      '<circle cx="24" cy="24" r="21" fill="rgba(255,255,255,.14)"/>' +
      '<path d="M3 24a21 21 0 0 1 42 0Z" fill="rgba(255,255,255,.34)"/>' +
      '<path d="M45 24a21 21 0 0 1-42 0Z" fill="' + tint + '"/>' +
      '<rect x="3.6" y="21.5" width="40.8" height="5" fill="rgba(255,255,255,.64)"/>' +
      '<circle cx="24" cy="24" r="8.2" fill="rgba(255,255,255,.30)" stroke="rgba(255,255,255,.82)" stroke-width="3.2"/>' +
      '<circle cx="24" cy="24" r="21" fill="none" stroke="rgba(255,255,255,.74)" stroke-width="3"/>' +
      '</svg>';
  }

  /* v2.4 — 4줄 덱 카드(111×≈143): 점수 21 · 보너스 볼 21 · 진화 조건 볼 12 */
  function cardHtml(card, cls, attr, masterN) {
    if (!card) return '<button class="pk-card empty" disabled aria-label="빈 자리"></button>';
    var th = BALL_THEME[card.bonus];
    var aff = (cls || '').indexOf('affordable') >= 0;
    /* 마스터볼 사용은 카드 자체가 아니라 선택 시 하단 바(알약·보라 잡기 버튼)에만 표시. 카드 위에는 '포획 가능'(초록)만 */
    var h = '<button class="pk-card ' + (cls || '') + '" style="background:linear-gradient(165deg,' + th.body1 + ' 0%,' + th.body2 + ' 100%)' + (th.shadow ? ';--btsh:' + th.shadow : '') + '" ' + (attr || '') + '>' +
      (aff ? '<span class="canbuy">포획 가능</span>' : '') +
      '<div class="ctop" style="background:' + th.top + '">' +
      '<span class="cpts" style="color:' + th.ink + '">' + (card.pv > 0 ? card.pv : '') + '</span>' +
      '<span class="cbon">' + ballSvg(card.bonus, 21) + (card.bonusN > 1 ? ballSvg(card.bonus, 21) : '') + '</span></div>';
    if (card.evo) {
      h += '<div class="cevo"><span class="arr">→</span><b>' + nameHtml(card.evo.to) + '</b>' +
        '<span class="req">' + ballSvg(card.evo.type, 12) + '×' + card.evo.n + '</span></div>';
    } else h += '<div class="cevo" style="opacity:.6"><span class="arr">—</span><b>' + (card.lvl === 'legend' ? '전설·환상' : card.lvl === 'rare' ? '희귀' : '최종 진화') + '</b></div>';
    h += '<div class="cart">' + spriteImg(card.dex, '', card.name) + '</div>' +
      '<div class="ccost">' + costChips(card.cost) + '</div>' +
      '<span class="cname">' + nameHtml(card.name) + '</span></button>';
    return h;
  }

  /* v2.4 A안 — 4줄 덱 맨 위 줄: 전설·환상 / 희귀 트레이(뒷면 + 공개 1장). 진화 규칙 칸은 삭제. */
  function specialTrayHtml(kind) {
    var pile = S[kind];
    var isLeg = kind === 'legend';
    var label = isLeg ? '★' : '✦';
    var name = isLeg ? '전설·환상' : '희귀';
    var left = specialLeft(kind);
    var card = pile.top ? CARDS[pile.top] : null;
    var h = '<div class="sp-tray ' + (isLeg ? 'leg' : 'rare') + '" data-special="' + kind + '">' +
      '<div class="sp-back ' + (isLeg ? 'leg' : 'rare') + '" title="' + name + ' 더미 · 남은 ' + left + '장">' +
        '<span class="smark">' + label + '</span>' +
        deckEmblemSvg(kind) +
        '<span class="sname' + (isLeg ? ' two' : '') + '">' + (isLeg ? '전설<br>환상' : name) + '</span>' +
        '<span class="scnt"><i>남은</i><b>' + left + '장</b></span>' +
      '</div>';
    if (card) {
      var p = curPlayer();
      var cls = '';
      if (S.sel && S.sel.where === 'special' && S.sel.tier === kind) cls += ' sel';
      if (S.stage === 'action') {
        var srl = rulesOf(p);
        var spay = canPay(p, card);
        /* 마스터볼 사용 카드에는 카드 위 보라 강조·배지 없음. 포획 표시(showCatch)만 초록 강조 */
        if (spay.ok && spay.master === 0 && srl.showCatch !== false) cls += ' affordable';
      }
      /* v2.8.1 — AI가 방금 희귀·전설/환상 공개 자리에서 가져갔으면 강조 */
      var sAhi = (aiTurnActive() && S.stage === 'end' && S.aiBanner) ? (S.aiHi || {}) : null;
      if (sAhi && sAhi.special === kind) cls += ' ai-hi';
      h += cardHtml(card, cls, 'data-act="pickCard" data-where="special" data-tier="' + kind + '" data-idx="0"', 0);
    } else {
      h += '<div class="pk-card empty" style="flex:0 0 111px;height:100%">' + name + ' 더미<br>모두 소진</div>';
    }
    h += '</div>';
    return h;
  }

  function ownedTileHtml(id, p, b, readySet) {
    var c = CARDS[id];
    var cond = !!(c.evo && b[c.evo.type] >= c.evo.n);
    var ready = !!readySet[id];
    var cls = 'pk-own' + (ready ? ' ready' : (cond ? ' cond' : ''));
    var evo = '';
    if (c.evo) {
      evo = '<span class="o-evo">→' + nameHtml(c.evo.to) + '<i>' + ballSvg(c.evo.type, 10) + '×' + c.evo.n + '</i></span>';
    } else {
      evo = '<span class="o-evo none">' + (c.lvl === 'legend' ? '전설·환상' : c.lvl === 'rare' ? '희귀' : '최종 진화') + '</span>';
    }
    return '<span class="' + cls + '" data-card="' + id + '" title="' + esc(c.name) + ' · ' + BALL_KO[c.bonus] + ' 보너스×' + c.bonusN + (c.evo ? ' · 진화: ' + c.evo.to + ' (' + BALL_KO[c.evo.type] + ' 보너스×' + c.evo.n + ')' : '') + '">' +
      '<span class="o-spr">' + spriteImg(c.dex, '', c.name) + '</span>' +
      '<span class="o-mid"><b class="o-name">' + nameHtml(c.name) + '</b>' + evo + '</span>' +
      '<span class="o-bon">' + ballSvg(c.bonus, 14) + (c.bonusN > 1 ? '<em>×2</em>' : '') + '</span>' +
      (c.pv > 0 ? '<span class="o-pv">' + c.pv + '점</span>' : '') + '</span>';
  }

  /* v2.5 2안 — 잡은 포켓몬 미니 카드: 상단 볼 색 띠(그림·이름·점수) + → 대상 [볼]×N + 하단 색 띠.
     · '1부족/2부족' 등 부족 힌트 없음 — 필요 볼 조건만.
     · 진화 ON: 조건 충족 + 진화 대상 있음(ready) 카드에만 볼 색 테두리 강조(✓·진화! 배지 삭제).
     · 진화 OFF: 강조 테두리까지 숨김(무힌트) — 실행은 ON/OFF 공통으로 카드를 직접 탭. */
  function caughtCardHtml(c, ready, canTap, cardIdx, aiHi) {
    var th = BALL_THEME[c.bonus];
    var toLen = (c.evo && c.evo.to) ? c.evo.to.length : 0;
    var lt = toLen >= 4;
    var lt5 = toLen >= 5;
    var lt6 = toLen >= 6;
    var cls = 'acard' + (ready ? ' ready' : '') + (lt ? ' lt' : '') + (lt5 ? ' lt5' : '') + (lt6 ? ' lt6' : '') + (canTap ? ' tap' : '') + (aiHi ? ' ai-hi' : '');
    var pvBg = th.ink === '#fff' ? 'rgba(0,0,0,.30)' : 'rgba(255,255,255,.68)';
    var sh = th.shadow ? ';--btsh:' + th.shadow : '';
    var h = '<div class="' + cls + '" data-card="' + c.id + '"' + (canTap ? ' data-act="evoCard" data-ci="' + cardIdx + '"' : '') +
      ' style="--btop:' + th.top + ';--bdark:' + th.dark + ';--bb1:' + th.body1 + ';--bb2:' + th.body2 + ';--bink:' + th.ink + sh + '" title="' + esc(c.name) + ' · ' + BALL_KO[c.bonus] + ' 보너스×' + c.bonusN + (c.evo ? ' · 진화: ' + c.evo.to + ' (' + BALL_KO[c.evo.type] + ' 보너스×' + c.evo.n + ')' : '') + '">' +
      '<div class="k-top"><span class="ac-spr">' + spriteImg(c.dex, '', c.name) + '</span><b class="ac-name">' + nameHtml(c.name) + '</b>' +
        (c.pv > 0 ? '<span class="ac-pv" style="background:' + pvBg + ';color:' + th.ink + '">' + c.pv + '점</span>' : '') + '</div>' +
      '<div class="k-mid">';
    if (c.evo) {
      h += '<span class="ac-arrow">→</span><b class="ac-tgt">' + nameHtml(c.evo.to) + '</b>' +
        '<span class="ac-cond">' + ballSvg(c.evo.type, 15) + '×' + c.evo.n + '</span>';
    } else if (c.lvl === 'legend') {
      h += '<span class="ac-pill leg">전설·환상 ×' + c.bonusN + '</span>';
    } else if (c.lvl === 'rare') {
      h += '<span class="ac-pill rare">희귀 ×' + c.bonusN + '</span>';
    } else {
      h += '<span class="ac-notgt">최종 진화</span>';
    }
    h += '</div><div class="k-band"></div></div>';
    return h;
  }

  /* v2.4 2안 — 예약 카드: 잡은 카드와 같은 상단 볼 색 띠 스타일 */
  function reservedCardHtml(cd, ri, viewIdx, isSel, canBuy, showCatch, evoTi, aiHi) {
    if (!cd) return '<div class="pk-resc empty">빈 자리</div>';
    var th = BALL_THEME[cd.bonus];
    var lt = !!(cd.evo && cd.evo.to.length >= 4);
    var pvBg = th.ink === '#fff' ? 'rgba(0,0,0,.30)' : 'rgba(255,255,255,.68)';
    var isTgt = evoTi != null && evoTi >= 0;   // v2.6 — 진화 대상 직접 선택 중 이 예약 카드가 진화 대상
    var cls = 'pk-resc' + (isSel ? ' sel' : '') + (canBuy && showCatch ? ' aff' : '') + (lt ? ' lt' : '') + (isTgt ? ' evotgt' : '') + (aiHi ? ' ai-hi' : '');
    var actAttr = isTgt ? 'data-act="evoPickTgt" data-ti="' + evoTi + '"' : 'data-act="pickCard" data-where="reserved" data-pid="' + viewIdx + '" data-idx="' + ri + '"';
    var h = '<button type="button" class="' + cls + '" ' + actAttr + ' style="--btop:' + th.top + ';--bdark:' + th.dark + ';--bb1:' + th.body1 + ';--bb2:' + th.body2 + ';--bink:' + th.ink + (th.shadow ? ';--btsh:' + th.shadow : '') + '" title="' + esc(cd.name) + ' 예약 카드">' +
      '<div class="rc-top"><span class="rc-spr">' + spriteImg(cd.dex, '', cd.name) + '</span><b class="rc-name">' + nameHtml(cd.name) + '</b>' +
        (cd.pv > 0 ? '<span class="rc-pv" style="background:' + pvBg + ';color:' + th.ink + '">' + cd.pv + '점</span>' : '') +
        (canBuy && showCatch ? '<span class="rc-canbuy">포획 가능</span>' : '') + '</div>' +
      '<div class="rc-mid">';
    if (cd.evo) {
      h += '<span class="rm-l2"><span class="rm-arrow">→</span><b class="rm-tgt">' + nameHtml(cd.evo.to) + '</b><span class="rm-cnd">' + ballSvg(cd.evo.type, 11) + '×' + cd.evo.n + '</span></span>';
    } else {
      h += '<span class="rm-l2"><span class="rm-none">' + (cd.lvl === 'legend' ? '전설·환상' : cd.lvl === 'rare' ? '희귀' : '최종 진화') + '</span></span>';
    }
    h += '<span class="rm-cost">' + costChips(cd.cost) + '</span></div><div class="rc-band"></div></button>';
    return h;
  }

  function renderPlay() {
    var p = curPlayer();
    var prl = rulesOf(p);          // 매 차례 현재 플레이어의 도우미 표시 설정 적용
    var showCatch = prl.showCatch !== false, showMaster = prl.showMaster !== false;
    var showEvoCur = prl.showEvo !== false;
    var b = bonusOf(p), sc = scoreOf(p), tt = totalTokens(p);
    var isOver = (S.stage === 'over');
    var viewIdx = (isOver && S.viewP != null) ? S.viewP : S.cur;
    /* v2.6 — 진화 대상이 2장 이상일 때 직접 선택 중인 상태(보드·예약 카드에 #00B8A9 테두리) */
    var ep = (S.evoPick && viewIdx === S.cur && (S.stage === 'action' || S.stage === 'end')) ? S.evoPick : null;
    /* v2.8 — AI 차례 연출: 요약 배너가 떠 있는 동안 AI가 건드린 보드·카드를 강조 */
    var ahi = (aiTurnActive() && S.stage === 'end' && S.aiBanner) ? (S.aiHi || {}) : null;
    var h = headerHtml(true) + '<div class="bg-pk-main">';

    /* ---- 왼쪽 A안: 4줄 덱 — 맨 위 줄 전설·환상 / 희귀 트레이(뒷면+1장), 아래 3·2·1단계 ---- */
    h += '<div class="bg-pk-board"><div class="pk-rows4">';
    h += '<div class="bg-pk-row sp-row">' + specialTrayHtml('legend') + specialTrayHtml('rare') + '</div>';
    [3, 2, 1].forEach(function (lvl) {
      h += '<div class="bg-pk-row" data-tier="' + lvl + '">';
      var dleft = S.decks[lvl].length;
      h += '<button class="pk-deck l' + lvl + '" data-act="reserveDeck" data-tier="' + lvl + '"' + (dleft ? '' : ' disabled') + ' title="덱 맨 위 카드 예약(마스터볼 1개)" aria-label="' + lvl + '단계 덱 · ' + lvl + '점 · 남은 ' + dleft + '장 · 예약">' +
        '<span class="dp" aria-hidden="true">' + (lvl === 3 ? '•••' : lvl === 2 ? '••' : '•') + '</span>' +
        deckEmblemSvg(lvl) +
        '<span class="dl">' + lvl + '단계</span>' +
        '<span class="dc"><i>남은</i><b>' + dleft + '장</b></span>' +
        '<span class="dhint">예약</span></button>';
      for (var i = 0; i < 4; i++) {
        var id = S.open[lvl][i];
        var card = id ? CARDS[id] : null;
        var cls = '';
        if (card && S.sel && S.sel.where === 'open' && S.sel.tier === lvl && S.sel.idx === i) cls += ' sel';
        if (card && S.stage === 'action') {
          var bpay = canPay(p, card);
          /* 마스터볼 사용 카드에는 카드 위 보라 강조·배지 없음(힌트는 선택 시 하단 바에만). 포획 표시만 초록 강조 */
          if (bpay.ok && bpay.master === 0 && showCatch) cls += ' affordable';
        }
        var eti = card && ep ? evoPickIdx(ep, 'open', lvl, i) : -1;
        if (eti >= 0) cls += ' evotgt';   // v2.8 — 진화 대상 직접 선택: #FF6B00 주황 테두리 + 이 카드를 탭하면 진화
        if (ahi && ahi.open && aiHiHasOpen(ahi, lvl, i)) cls += ' ai-hi';   // v2.8 — AI가 가져간(예약/포획) 자리 강조
        var attr = 'disabled';
        if (card) attr = eti >= 0 ? ('data-act="evoPickTgt" data-ti="' + eti + '"') : ('data-act="pickCard" data-where="open" data-tier="' + lvl + '" data-idx="' + i + '"');
        h += cardHtml(card, cls, attr, 0);
      }
      h += '</div>';
    });
    h += '</div></div>';

    /* ---- 오른쪽 B안: 슬림 공급처 띠 + 상대 1줄 바 + 내 상황판 ---- */
    h += '<div class="bg-pk-side"><div class="bg-pk-bank">';
    ALLB.forEach(function (c) {
      var pk = S.pending && S.pending.picks[c] ? S.pending.picks[c] : 0;
      var dis = (S.stage !== 'action') || S.bank[c] <= 0;
      h += '<button class="pile-s' + (pk ? ' on' : '') + (c === 'master' ? ' master' : '') + (ahi && ((ahi.bank && ahi.bank.indexOf(c) >= 0) || (ahi.discard && ahi.discard.indexOf(c) >= 0)) ? ' ai-hi' : '') + '" data-act="pile" data-color="' + c + '"' + (dis ? ' disabled' : '') + ' title="' + BALL_KO[c] + ' ' + S.bank[c] + '개">' +
        (pk ? '<span class="pick">' + pk + '</span>' : '') +
        ballSvg(c, 23) + '<span class="ps-tx"><span class="ps-nm">' + BALL_KO[c] + '</span><b class="ps-ct">' + S.bank[c] + '</b></span></button>';
    });
    h += '</div>';

    /* 상대방 요약 — 1줄 초슬림 바: 이름 + ✨ + 토큰/카드 요약 한 줄 + 점수 (상대마다 한 줄) */
    var opps = [];
    for (var k = 1; k < S.n; k++) opps.push((viewIdx + k) % S.n);
    h += '<div class="pk-opps">';
    opps.forEach(function (pi) {
      var pl = S.players[pi], osc = scoreOf(pl), trn = TRAINERS[pl.trainer || 0], ob = bonusOf(pl);
      var tokRow = '', bonRow = '';
      ALLB.forEach(function (c) {
        var n = pl.tokens[c] || 0;
        tokRow += '<span class="opp-g' + (n ? '' : ' zero') + '" title="' + BALL_KO[c] + ' 볼 ' + n + '개">' + ballSvg(c, 15) + n + '</span>';
      });
      BALLS.forEach(function (c) {
        var n = ob[c] || 0;
        bonRow += '<span class="opp-g' + (n ? '' : ' zero') + '" title="' + BALL_KO[c] + ' 보너스 ' + n + '">' + ballSvg(c, 15) + n + '</span>';
      });
      var viewing = (isOver && viewIdx === pi);
      h += '<div class="pk-opp1' + (isOver ? ' clickable' : '') + (viewing ? ' viewing' : '') + '" data-opp="' + pi + '"' + (isOver ? ' data-act="viewPlayer" data-pi="' + pi + '"' : '') + ' style="--pcol:' + pColor(pi) + '" title="' + esc(trn.name) + (isOver ? ' · 눌러서 ' + esc(pl.name) + '의 상황 보기' : '') + '">' +
        trainerBadge(pl.trainer || 0, 24, true) +
        '<span class="pdot" style="background:' + pColor(pi) + '"></span>' +
        '<span class="o1-name">' + esc(pl.name) + '</span>' +
        ((S.first || 0) === pi ? firstBadgeHtml(true) : '') +
        (pl.ai ? '<span class="o1-ai">🤖 ' + (AI_LEVEL_KO[S.vsAI] || 'AI') + '</span>' : '') +
        '<span class="o1-lb">볼</span>' + tokRow +
        '<span class="o1-lb">카드</span>' + bonRow +
        '<span class="o1-ev">✨ 진화 ' + pl.evolved.length + '</span>' +
        '<span class="o1-score" data-oscore="' + pi + '" style="' + (osc >= 18 ? 'background:#d18100;' : '') + '">' + osc + '점</span></div>';
    });
    h += '</div>';

    /* 현재 플레이어 상황판 — 플레이어 색 테두리 · 게임 종료 후 다른 플레이어를 눌러 상황 전환 */
    var vp = S.players[viewIdx];
    var vtr = TRAINERS[vp.trainer || 0];
    var tsoft = { 0: '#ffe9e6', 1: '#fff0dc', 2: '#fff1d9', 3: '#f1e6ff' }[vp.trainer || 0];
    var tline = { 0: '#f3b9b1', 1: '#eccfa2', 2: '#ecd0a4', 3: '#cfb4f0' }[vp.trainer || 0];
    var vb = bonusOf(vp), vsc = scoreOf(vp), vtt = totalTokens(vp);
    var vrl = rulesOf(vp);
    var showEvo = vrl.showEvo !== false, vShowCatch = vrl.showCatch !== false;
    /* v2.5 — 진화 ON일 때만, 이번 차례 아직 진화하지 않았을 때만 '조건 충족 + 진화 대상 있음(ready)' 카드에 볼 색 테두리 강조 */
    var evoDone = (viewIdx === S.cur) && evoUsedThisTurn();
    var vReady = {};
    if (showEvo && !evoDone && viewIdx === S.cur) {
      vp.cards.forEach(function (id, idx) {
        if (evoReadyAt(vp, idx, vb)) vReady[idx] = 1;
      });
    }
    var readyCount = Object.keys(vReady).length;
    var vcol = pColor(viewIdx);
    h += '<div class="pk-me" data-me="' + viewIdx + '" style="--pcol:' + vcol + ';--pcold:' + shadeHex(vcol, -0.18) + ';--pcolsoft:' + hexToRgba(vcol, .18) + ';">';
    h += '<div class="pk-me-hd"><span class="pdot" style="background:' + vcol + '"></span>' +
      '<span class="mname">' + esc(vp.name) + '</span>' +
      ((S.first || 0) === viewIdx ? firstBadgeHtml(false) : '') +
      '<span class="mturn">' + (viewIdx === S.cur ? '현재 차례' : '보는 중') + '</span>' +
      '<span class="pk-trpill" data-trainer-box="' + (vp.trainer || 0) + '" style="--tsoft:' + tsoft + ';--tline:' + tline + '">' + trainerBadge(vp.trainer || 0, 20, true) + '<b>' + esc(vtr.name) + '</b></span>' +
      /* v2.6 — B안: 토큰 N/10 · 마스터볼 N 배지를 플레이어 헤더 줄 오른쪽(점수 왼쪽)으로 */
      '<span class="pk-mstats">' +
        /* v2.8 — 알약 순서 통일: [볼 N/10] [마스터볼 N] [✨ 진화 N] [점수] */
        '<span class="pk-stat tok' + (ahi && ahi.tok ? ' ai-hi' : '') + '" title="내 볼 합계(마스터볼 포함) ' + vtt + '/10"><span class="lb">볼</span><b>' + vtt + '</b><i>/10</i></span>' +
        '<span class="pk-stat mas' + (ahi && ahi.master ? ' ai-hi' : '') + '" title="마스터볼 ' + (vp.tokens.master || 0) + '개">' + ballSvg('master', 17) + '<span class="lb">마스터볼</span><b>' + (vp.tokens.master || 0) + '</b></span>' +
        '<span class="pk-stat evo' + (ahi && ahi.evo ? ' ai-hi' : '') + '" title="진화한 횟수(진화 전 뒤집어 보관한 카드)"><span class="evi">✨</span><span class="lb">진화</span><b>' + vp.evolved.length + '</b></span>' +
      '</span>' +
      '<span class="mscore' + (vsc >= 18 ? ' win' : '') + '" data-score="' + viewIdx + '">' + vsc + '점</span></div>';

    /* v2.6 — 토큰/카드 1줄 띠(.pk-strip) 삭제: 토큰 N·카드 N·합 N은 잡은 포켓몬 5열 머리글로 통합(B안) */

    /* 잡은 포켓몬 — 2안 상단 볼 색 띠 · 볼별 5열 세로 겹침 (진화 가능한 카드는 진화 ON일 때만 맨 위로) */
    /* v2.7 — '잡은 포켓몬 N마리 · N점' 줄과 ✨진화(→ 헤더 알약) 삭제. 진화 가능 배지·종료 안내가 있을 때만 얇은 줄을 띄운다 */
    var caughtHead = '';
    if (showEvo && readyCount) caughtHead += '<span class="pk-caught-ready">✨ 진화 가능 ' + readyCount + '장</span>';
    if (isOver && S.n > 1) caughtHead += '<span class="pk-caught-ready" style="background:#EEF7E8;border-color:#9CCB96;color:#2E7A40">다른 플레이어를 누르면 전환</span>';
    h += '<div class="pk-owned">' + (caughtHead ? '<div class="pk-caught-h">' + caughtHead + '</div>' : '') +
      '<div class="caught">';
    /* v2.5 — 직접 탭 진화를 위해 카드 배열 인덱스(idx)를 그대로 넘긴다(같은 카드가 여러 장이어도 각각 구분) */
    var canTapCaught = (viewIdx === S.cur && (S.stage === 'action' || S.stage === 'end'));
    BALLS.forEach(function (bc) {
      var bth = BALL_THEME[bc];
      var list = [];
      vp.cards.forEach(function (id, idx) { if (CARDS[id].bonus === bc) list.push({ id: id, idx: idx }); });
      /* v2.8 — 정렬 없음: vp.cards에 push된 획득 순서(idx 오름차순) 그대로 — 먼저 획득한 카드가 맨 위, 새 카드가 아래로 쌓임.
         진화 가능 카드의 #FF6B00 강조 테두리(vReady)는 자기 자리에서 그대로 표시된다. */
      var bonusSum = 0; list.forEach(function (it) { bonusSum += CARDS[it.id].bonusN; });
      /* v2.6 B안 — 열 머리글: 볼 이름(‘N장’ 삭제) + 합 N 칩 / 토큰 N · 카드 N 알약. 두 자리 숫자는 .w2로 조여 넘침 0 */
      var tokCol = vp.tokens[bc] || 0;
      var colSum = tokCol + bonusSum;
      var w2col = (tokCol >= 10 || bonusSum >= 10 || colSum >= 10);
      var canRetCol = S.stage === 'discard' && viewIdx === S.cur && tokCol > 0;
      h += '<div class="bcol" style="--bt:' + bth.top + ';--btint:' + bth.body1 + ';--btline:' + bth.dark + ';--btink:' + bth.ink + ';--btsh:' + (bth.shadow || 'none') + '">' +
        '<div class="bcol-h' + (w2col ? ' w2' : '') + '">' +
          '<div class="bh1">' + ballSvg(bc, 16) + '<span class="bhname">' + BALL_KO[bc] + '</span>' +
            '<span class="bhsum" title="볼 ' + tokCol + ' + 카드 ' + bonusSum + ' = 합 ' + colSum + '"><span class="lb">합</span><b>' + colSum + '</b></span></div>' +
          '<div class="bh2">' +
            /* v2.8 — [볼 0] 글자 빼고 [볼그림 0] [카드 3] */
            '<span class="tpill' + (tokCol ? '' : ' zero') + (canRetCol ? ' ret' : '') + (ahi && ((ahi.bank && ahi.bank.indexOf(bc) >= 0) || (ahi.discard && ahi.discard.indexOf(bc) >= 0)) ? ' ai-hi' : '') + '"' + (canRetCol ? ' data-act="ret" data-color="' + bc + '"' : '') + ' title="' + BALL_KO[bc] + ' 볼 ' + tokCol + '개' + (canRetCol ? ' — 눌러서 1개 반납' : '') + '">' + ballSvg(bc, 17) + '<b>' + tokCol + '</b></span>' +
            '<span class="bpill" title="' + BALL_KO[bc] + ' 카드 보너스 합계 ' + bonusSum + '"><span class="lb">카드</span><b>' + bonusSum + '</b></span>' +
          '</div>' +
        '</div>' +
        '<div class="bcol-cards">';
      if (!list.length) h += '<div class="bcol-empty">없음</div>';
      list.forEach(function (it) {
        h += caughtCardHtml(CARDS[it.id], showEvo && !!vReady[it.idx], canTapCaught, it.idx, !!(ahi && ahi.caught && ahi.caught.indexOf(it.idx) >= 0));
      });
      h += '</div></div>';
    });
    h += '</div></div>';

    /* 예약 포켓몬 — 2안 스타일 미니 카드 3칸 */
    h += '<div class="pk-res"><div class="pk-sec">예약 포켓몬 <b>' + vp.reserved.length + '/3</b><small>눌러서 잡기 · 희귀·전설은 예약 불가</small></div><div class="res-row">';
    for (var ri = 0; ri < 3; ri++) {
      var rid = vp.reserved[ri];
      var isSel = !!rid && S.sel && S.sel.where === 'reserved' && S.sel.pid === viewIdx && S.sel.idx === ri;
      var rpay = (rid && viewIdx === S.cur && S.stage === 'action') ? canPay(vp, CARDS[rid]) : null;
      /* 마스터볼 강조(보라) 없음 — 포획 표시(초록)만 */
      var rAff = !!(rpay && rpay.ok && rpay.master === 0 && vShowCatch);
      var reti = (rid && ep) ? evoPickIdx(ep, 'reserved', null, ri) : -1;
      var rhi = !!(ahi && ahi.reserved && ahi.reserved.indexOf(ri) >= 0);
      h += reservedCardHtml(rid ? CARDS[rid] : null, ri, viewIdx, isSel, rAff, vShowCatch, reti, rhi);
    }
    h += '</div></div></div>';

    h += '</div></div>';

    h += renderBar(p);

    if (S.endNotice && S.endTrigger !== null && (S.stage === 'end' || S.stage === 'action')) h += renderEndNotice();   // v2.6 — 18점 첫 달성 1회성 알림
    if (S.stage === 'over' && S.rank && !S.overDismissed) h += renderOver();
    if (S.evoPopup) h += renderEvoPopup();   // v2.8.2 — 진화 중앙 팝업(가장 위 — 18점 알림 위에 뜬다)
    if (S.toastMsg) h += '<div class="pk-toast">' + esc(S.toastMsg) + '</div>';
    return h;
  }

  function renderBar(p) {
    var bIdx = (S.stage === 'over' && S.viewP != null) ? S.viewP : S.cur;
    var bvp = S.players[bIdx];
    var aiBan = !!(S.vsAI && S.cur === aiIdx() && S.stage === 'end' && S.aiBanner);   // v2.8 — AI 행동 요약 배너
    var h = '<div class="bg-pk-bar' + (aiBan ? ' ai-ban' : '') + '">';
    if (aiBan) {
      h += '<div class="ai-ban-ic" aria-hidden="true">🤖</div>' +
        '<div class="who"><b>AI 트레이너</b><span class="ai-lvtag">' + (AI_LEVEL_KO[S.vsAI] || '') + '</span></div>';
    } else {
      h += '<div class="who"><span class="wdot" style="background:' + pColor(bIdx) + '"></span>' + esc(bvp.name) + (S.stage === 'over' && S.viewP != null ? ' 상황 보기' : ' 차례') + '</div>';
    }
    var msg = '', btns = '';
    var have = totalTokens(p);
    var picking = !!(S.evoPick && (S.stage === 'action' || S.stage === 'end'));
    if (picking) {
      /* v2.6 — 진화 대상이 2장 이상: 팝업 대신 하단 바 안내 + 취소. 보드·예약 카드의 #00B8A9 테두리 카드를 직접 탭 */
      var epC = CARDS[S.evoPick.cardId];
      var epTo = (epC && epC.evo) ? epC.evo.to : '';
      msg = '진화할 ' + epTo + ' 카드를 눌러 주세요';
      btns += '<button class="pk-btn" data-act="cancelEvoPick">취소</button>';
    } else if (S.stage === 'action') {
      if (S.pending) {
        var colors = BALLS.filter(function (c) { return (S.pending.picks[c] || 0) > 0; });
        var tot = pendingTotal();
        var avail = BALLS.filter(function (c) { return S.bank[c] >= 1; }).length;
        var need = Math.min(3, avail);
        var over = have + tot > 10;
        var atCap = have + tot >= 10;
        msg = (S.pending.mode === 'double' ? '같은 색 2개: ' : '서로 다른 볼: ') +
          colors.map(function (c) { return BALL_KO[c] + '×' + S.pending.picks[c]; }).join(' ') +
          (S.pending.mode === 'double' ? ' (공급처 4개 이상 확인)' : ' (' + tot + '/' + need + ')') +
          (over ? ' · ⚠ 볼 10개 초과 예정 (' + have + '+' + tot + '=' + (have + tot) + ')'
                : (have + tot === 10 ? ' · 볼 ' + have + '+' + tot + '=10개' : ''));
        /* v2.5 — 내 토큰 + 고른 토큰 === 10이 되는 순간 즉시 '여기까지 받기' 표시. 넘칠 때(>10)만 '넘치게 받고 반납' 함께 표시. */
        if (atCap) {
          var cap = 10 - have;
          /* v2.8.4: 고른 게 1~2개뿐이어도 10개에 도달하면 즉시 활성화 */
          btns += '<button class="pk-btn primary" data-act="takeUpto"' + (cap > 0 && pendingTakeUptoOk() ? '' : ' disabled') + '>여기까지 받기 (' + Math.min(Math.max(cap, 0), tot) + '개)</button>';
          if (over) btns += '<button class="pk-btn gold" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>넘치게 받고 반납</button>';
        } else {
          btns += '<button class="pk-btn primary" data-act="take"' + (pendingValid() ? '' : ' disabled') + '>받기 (' + tot + '개)</button>';
        }
        btns += '<button class="pk-btn" data-act="clearPending">취소</button>';
      } else if (S.sel) {
        var sel = S.sel, id = null;
        if (sel.where === 'open') id = S.open[sel.tier][sel.idx];
        else if (sel.where === 'special') id = S[sel.tier] ? S[sel.tier].top : null;
        else id = S.players[sel.pid].reserved[sel.idx];
        var card = id ? CARDS[id] : null;
        if (card) {
          var pay = canPay(p, card);
          var costKo = (card.cost.master ? '마스터볼 ' + card.cost.master + ' + ' : '') + BALLS.filter(function (c) { return card.cost[c] > 0; }).map(function (c) { return BALL_KO[c] + ' ' + card.cost[c]; }).join(', ');
          msg = card.name + ' · ' + (card.pv > 0 ? card.pv + '점 · ' : '') + BALL_KO[card.bonus] + (card.bonusN > 1 ? '×2' : '') + ' 보너스 · 비용 ' + costKo +
            (pay.ok ? ' → 지불: 볼 ' + BALLS.reduce(function (a, c) { return a + pay[c]; }, 0) + ' + 마스터볼 ' + pay.master : (pay.needMaster ? ' (마스터볼 부족)' : ' (마스터볼 ' + pay.short + '개 부족)'));
          var useM = !!(pay.ok && pay.master > 0 && rulesOf(p).showMaster !== false);
          if (useM) btns += '<span class="pk-muse">' + ballSvg('master', 15) + '마스터볼 ' + pay.master + '개 사용</span>';
          btns += '<button class="pk-btn primary' + (useM ? ' master' : '') + '" data-act="buy"' + (pay.ok ? '' : ' disabled') + '>잡기</button>';
          if (sel.where === 'open') btns += '<button class="pk-btn gold" data-act="reserve"' + (p.reserved.length >= 3 ? ' disabled' : '') + '>예약+마스터볼</button>';
          btns += '<button class="pk-btn" data-act="selNone">취소</button>';
        }
      } else {
        msg = S.msg || '행동을 선택하세요 — 볼 받기 / 포켓몬 예약 / 포켓몬 잡기';
        btns += '<span style="font-size:11.5px;font-weight:800;color:#7b8aa4">볼 ' + have + '/10</span>';
      }
    } else if (S.stage === 'discard') {
      var overN = have - 10;
      msg = '볼이 10개를 넘었어요 — 잡은 포켓몬 칸의 볼 숫자를 눌러 ' + overN + '개를 반납하세요 (지금 ' + have + '개)';
    } else if (S.stage === 'end') {
      if (aiBan) {
        /* v2.8 — AI가 행동을 마치면 한 줄 행동 요약 배너 + [내 차례 시작 ➜] */
        msg = S.aiBanner.text;
        btns += '<button class="pk-btn primary ai-go" data-act="endTurn">내 차례 시작 ➜</button>';
      } else {
        msg = S.msg || '차례를 마쳤어요';
        btns += '<button class="pk-btn primary" data-act="endTurn">턴 종료 ➜</button>';
      }
    } else if (S.stage === 'over') {
      msg = S.overDismissed ? '게임 종료! — 다른 플레이어를 누르면 그 플레이어의 상황을 볼 수 있어요' : '게임 종료! — 오른쪽 위 🔄 새 게임으로 다시 시작할 수 있어요';
      if (S.overDismissed) btns += '<button class="pk-btn" data-act="showOver">🏆 최종 순위 보기</button>';
    }
    if (S.stage !== 'over' && !aiTurnActive()) btns += '<button class="pk-btn small" data-act="undo"' + (S.history.length ? '' : ' disabled') + '>↩ 되돌리기</button>';
    h += '<div class="msg">' + esc(msg) + '</div><div class="btns">' + btns + '</div></div>';
    return h;
  }

  /* v2.6 — 진화 대상 직접 선택: 보드(open)·예약 카드가 evoPick.targets의 몇 번째 대상인지 */
  function evoPickIdx(ep, where, tier, idx) {
    if (!ep || !ep.targets) return -1;
    for (var i = 0; i < ep.targets.length; i++) {
      var t = ep.targets[i];
      if (t.where !== where) continue;
      if (where === 'reserved') { if (t.idx === idx) return i; }
      else if (t.tier === tier && t.idx === idx) return i;
    }
    return -1;
  }

  /* v2.6 — 18점 첫 달성 알림: 라운드 순서(선 플레이어 → 마지막 순서)에서 트리거 플레이어 뒤에 남은 사람마다 1차례 */
  function endRemainingInfo() {
    if (!S || S.endTrigger === null || S.endTrigger === undefined) return null;
    var first = S.first || 0, order = [], pos = -1, k;
    for (k = 0; k < S.n; k++) order.push((first + k) % S.n);
    for (k = 0; k < order.length; k++) if (order[k] === S.endTrigger) pos = k;
    var rows = order.map(function (pi, p) {
      return { pi: pi, left: p > pos ? 1 : 0, trigger: pi === S.endTrigger };
    });
    var anyLeft = rows.some(function (r) { return r.left > 0; });
    return { rows: rows, anyLeft: anyLeft };
  }

  function renderEndNotice() {
    var info = endRemainingInfo(); if (!info) return '';
    var tr = S.players[S.endTrigger];
    var h = '<div class="pk-overlay pk-endnote"><div class="pk-modal pk-endnotice">' +
      '<h3>🏁 18점 달성! — 마지막 라운드</h3>' +
      '<p><b>' + esc(tr.name) + '</b> 님이 18점 이상을 처음 달성했어요. ' + (info.anyLeft ? '확인을 누르면 남은 마지막 라운드를 진행해요.' : '확인을 누르면 바로 점수판으로 이동해요.') + '</p>' +
      '<div class="pk-endlist">';
    info.rows.forEach(function (r) {
      var pl = S.players[r.pi];
      h += '<div class="pk-endrow' + (r.trigger ? ' trig' : '') + '">' +
        '<span class="pdot" style="background:' + pColor(r.pi) + '"></span>' +
        '<b>' + esc(pl.name) + '</b>' +
        (r.trigger ? '<span class="pk-endtag">18점 달성</span>' : '') +
        '<span class="pk-endsc">' + scoreOf(pl) + '점</span>' +
        '<span class="pk-endleft' + (r.left ? '' : ' done') + '">' + (r.left ? r.left + '차례 남음' : '종료') + '</span></div>';
    });
    h += '</div>';
    if (!info.anyLeft) {
      h += '<p class="pk-endnote-warn">추가 차례 없음 · 확인을 누르면 바로 점수판으로 이동해요</p>';
    } else {
      var leftNames = info.rows.filter(function (r) { return r.left > 0; }).map(function (r) { return esc(S.players[r.pi].name); });
      h += '<p class="pk-endhint">남은 차례: ' + leftNames.join(', ') + ' — 확인을 누르면 순서대로 1차례씩 더 두고 게임이 끝나요.</p>';
    }
    h += '<div class="pk-modal-actions"><button class="pk-btn primary" data-act="ackEnd">확인</button></div></div></div>';
    return h;
  }

  function renderOver() {
    var h = '<div class="pk-overlay"><div class="pk-modal"><h3>🏆 게임 종료!</h3>' +
      '<p>18점 이상 달성 후 라운드가 모두 끝났어요. 점수가 높은 사람이 승리! (동점이면 진화를 더 많이 한 사람 → 앞에 둔 포켓몬이 더 많은 사람)</p><div class="pk-rank">';
    S.rank.forEach(function (r, i) {
      h += '<div class="rk' + (r.win ? ' first' : '') + '"><span style="flex:0 0 auto;min-width:56px;text-align:center;white-space:nowrap;font-size:17px">' + pkRankLabel(r.rank || (r.win ? 1 : (i + 1))) + '</span>' +
        '<span class="pdot" style="display:inline-block;width:11px;height:11px;border-radius:50%;background:' + pColor(r.i) + '"></span>' +
        '<b>' + esc(r.name) + '</b>' + (r.i === (S.first || 0) ? firstBadgeHtml(true) : '') + '<span style="font-size:12px;color:#6b7a94">진화 ' + r.evolved + '회 · 포켓몬 ' + r.cards + '마리</span>' +
        '<span class="rs">' + r.score + '점</span></div>';
    });
    h += '</div><div class="pk-modal-actions"><button class="pk-btn primary" data-act="closeOver">보드 보기</button></div></div></div>';
    return h;
  }

  /* ================= v2.8.2 — 진화 중앙 팝업 =================
     확인 버튼 / 화면 아무 곳이나 탭 / 5초 뒤 자동으로 닫힌다. 오프라인 CSS·SVG · 유한 애니메이션만.
     v2.8.3: 실제 보드 카드(cardHtml) 디자인 그대로 · 동그라미 없는 화살표 · +점수/총점 문구 삭제 ·
             반짝임 배지 타이틀 · 확인 버튼 정중앙 정렬. */
  var EVO_POP_MS = 5000;
  function clearEvoPopTimer() { if (evoPopTimer) { clearTimeout(evoPopTimer); evoPopTimer = null; } }
  function scheduleEvoPopAutoClose() {
    if (!S || !S.evoPopup) { clearEvoPopTimer(); return; }
    if (evoPopTimer) return;   /* 이미 예약됨 — 다시 그려도 닫힘 시각은 그대로 */
    var token = S.evoPopup;
    evoPopTimer = setTimeout(function () {
      evoPopTimer = null;
      if (S && S.screen === 'play' && S.evoPopup === token) { S.evoPopup = null; save(); render(); }
    }, EVO_POP_MS);
  }
  function closeEvoPopup() {
    clearEvoPopTimer();
    if (!S || !S.evoPopup) return;
    S.evoPopup = null; save(); render();
  }
  function renderEvoPopup() {
    var ep = S.evoPopup; if (!ep) return '';
    var oc = CARDS[ep.oldId], nc = CARDS[ep.newId];
    if (!oc || !nc) return '';
    /* v2.8.3 — 팝업 안 카드도 실제 보드 카드 렌더 함수(cardHtml)를 그대로 재사용:
       상단 볼 색 띠 · 점수 · 보너스 볼 · 진화 표시(→ 대상 [볼]×N) · 스프라이트 · 비용 · 이름까지 보드와 같은 디자인 */
    var spark = '<svg class="pk-evo-sp" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6l2.9 7.5 7.5 2.9-7.5 2.9L12 22.4l-2.9-7.5L1.6 12l7.5-2.9z" fill="#FFF7C4" stroke="#D08A04" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    var arrowSvg = '<svg viewBox="0 0 68 46" aria-hidden="true">' +
      '<path d="M7 23H54M54 23L40.5 9.5M54 23L40.5 36.5" fill="none" stroke="#D9820A" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M7 23H54M54 23L40.5 9.5M54 23L40.5 36.5" fill="none" stroke="#FFC640" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';
    return '<div class="pk-overlay pk-evo-ov" data-act="closeEvoPop">' +
      '<div class="pk-evopop" role="dialog" aria-modal="true" aria-label="진화 성공" data-act="closeEvoPop">' +
        '<div class="pk-evo-rays" aria-hidden="true"></div>' +
        '<div class="pk-evo-title">' + spark + '<span class="pk-evo-ttl">진화 성공!</span>' + spark + '</div>' +
        '<div class="pk-evo-stage">' +
          '<div class="pk-evo-slot old">' + cardHtml(oc, '', 'tabindex="-1"') + '</div>' +
          '<div class="pk-evo-arrow" aria-hidden="true">' + arrowSvg + '</div>' +
          '<div class="pk-evo-slot neu">' + cardHtml(nc, '', 'tabindex="-1"') + '</div>' +
        '</div>' +
        '<button type="button" class="pk-btn primary pk-evo-ok" data-act="closeEvoPop">확인</button>' +
        '<div class="pk-evo-hint">화면을 누르면 바로 닫혀요 · 5초 뒤 자동으로 닫혀요</div>' +
      '</div></div>';
  }

  /* ================= 이벤트 ================= */
  function pickTrainer(pi, ti) {
    if (pi >= S.n) return;
    var prev = S.trainers[pi];
    if (prev === ti) return;
    for (var j = 0; j < S.n; j++) {
      if (j !== pi && S.trainers[j] === ti) { S.trainers[j] = prev; break; }
    }
    S.trainers[pi] = ti;
    render();
  }

  /* v2.4 — 헤더 도우미 표시 팝오버에서 플레이어별 포획·마스터볼·진화를 플레이 중 바로 변경 */
  function applyRule(pi, k, val) {
    if (!S.prules) S.prules = defPrules();
    if (!S.prules[pi]) S.prules[pi] = defRules();
    S.prules[pi][k] = val;
    if (S.players && S.players[pi]) {
      var nr = normRules(S.players[pi].rules); nr[k] = val; S.players[pi].rules = nr;
    }
    if (pi === 0 && S.rules) S.rules[k] = val;
  }
  function afterRuleChange() {
    /* v2.5 — 자동 진화 팝업이 없어졌으므로 도우미 표시를 바꿔도 단계는 그대로 두고 바로 저장 */
    save();
  }
  function setRule(pi, k, val) { applyRule(pi, k, val); afterRuleChange(); render(); }

  function pickColor(pi, c) {
    if (!S.colors) S.colors = PLAYER_HUES.slice();
    var prev = S.colors[pi];
    S.paletteFor = null;
    if (prev === c) { render(); return; }
    /* v2.8.1 — 1인 vs AI: 사람이 AI 색을 고르면 AI가 남는 다른 색으로 자동 교체 */
    if (S.n === 1 && pi === 0 && c === S.colors[1]) {
      S.colors[0] = c;
      S.colors[1] = pickFreePokeColor(c, prev);
      render(); return;
    }
    for (var j = 0; j < 4; j++) {
      if (j !== pi && S.colors[j] === c) { S.colors[j] = prev; break; }   // 이미 쓰는 색이면 자동 맞교환
    }
    S.colors[pi] = c;
    render();
  }

  function onClick(e) {
    var el = e.target.closest('[data-act]');
    if (S && el && !el.disabled) {
      var act0 = el.getAttribute('data-act');
      if (act0 === 'palette') {
        var pi0 = parseInt(el.getAttribute('data-p'), 10);
        S.paletteFor = (S.paletteFor === pi0) ? null : pi0;
        render(); return;
      }
      if (act0 === 'pickColor') { pickColor(parseInt(el.getAttribute('data-p'), 10), el.getAttribute('data-c')); return; }
      if (act0 === 'helperPop') { POP_OPEN = !POP_OPEN; render(); return; }
      if (act0 === 'ruleSet') {
        var pri = parseInt(el.getAttribute('data-p'), 10), kr = el.getAttribute('data-k');
        if (S.screen === 'play' && RULE_KEYS.indexOf(kr) >= 0 && pri < S.n) setRule(pri, kr, !(rulesOfIdx(pri)[kr] !== false));
        return;
      }
      if (act0 === 'rulesAll') {
        var rv = el.getAttribute('data-v') === '1';
        if (S.screen === 'play') { for (var ri2 = 0; ri2 < S.n; ri2++) for (var qj = 0; qj < RULE_KEYS.length; qj++) applyRule(ri2, RULE_KEYS[qj], rv); afterRuleChange(); render(); }
        return;
      }
    }
    /* 팝오버 바깥을 누르면 닫힘 */
    if (S && POP_OPEN) {
      var inPop = e.target && e.target.closest && e.target.closest('.pk-pop, .pk-hsum');
      if (!inPop) {
        POP_OPEN = false;
        if (!el || el.disabled) { render(); return; }
      }
    }
    if (S && S.paletteFor != null) {
      var inName = e.target && e.target.closest && e.target.closest('.pk-nameline, .pk-palette');
      if (!inName) {
        S.paletteFor = null;
        if (!el || el.disabled) { render(); return; }
      }
    }
    if (!el || el.disabled) return;
    var act = el.getAttribute('data-act');
    if (act === 'home') { if (els.opts && typeof els.opts.onHome === 'function') els.opts.onHome(); return; }
    if (act === 'manual') { if (els.opts && typeof els.opts.openManual === 'function') els.opts.openManual(); return; }
    if (act === 'newgame') { newGame(); return; }
    if (act === 'setN') { S.n = parseInt(el.getAttribute('data-n'), 10); S.paletteFor = null; render(); return; }
    if (act === 'setAI') { var aiv = el.getAttribute('data-v'); if (aiv === 'easy' || aiv === 'normal' || aiv === 'hard') { S.aiLevel = aiv; render(); } return; }
    if (act === 'gall') {
      var kg = el.getAttribute('data-k');
      if (S.screen === 'setup' && RULE_KEYS.indexOf(kg) >= 0) {
        var allOn = true;
        for (var ig = 0; ig < S.n; ig++) if ((S.prules[ig] || {})[kg] === false) allOn = false;
        for (var ig2 = 0; ig2 < S.n; ig2++) { if (!S.prules[ig2]) S.prules[ig2] = defRules(); S.prules[ig2][kg] = !allOn; }
        render();
      }
      return;
    }
    if (act === 'pring') {
      var pi = parseInt(el.getAttribute('data-p'), 10), kp = el.getAttribute('data-k');
      if (S.screen === 'setup' && RULE_KEYS.indexOf(kp) >= 0 && pi < S.n) {
        if (!S.prules[pi]) S.prules[pi] = defRules();
        S.prules[pi][kp] = !(S.prules[pi][kp] !== false);
        render();
      }
      return;
    }
    if (act === 'trainer') { pickTrainer(parseInt(el.getAttribute('data-p'), 10), parseInt(el.getAttribute('data-t'), 10)); return; }
    if (act === 'start') { clearSaved(); startGame(S.n, S.names.slice(0, S.n), S.trainers.slice(0, S.n), (Date.now() % 2147483647), S.aiLevel); return; }
    if (act === 'resume') {
      var sv = loadSaved();
      if (sv) { S = normalizeState(sv); S.history = S.history || []; if (S.vsAI && S.cur === aiIdx() && S.stage === 'action') { runAITurn(); return; } render(); }
      return;
    }
    if (!S || S.screen !== 'play') return;
    /* v2.8.2 — 진화 중앙 팝업: 확인 버튼·화면 탭으로 즉시 닫기 */
    if (act === 'closeEvoPop') { closeEvoPopup(); return; }
    /* v2.6 — 진화 대상 직접 선택 중에 다른 동작을 누르면 선택 상태만 해제하고 그 동작을 그대로 진행 */
    if (S.evoPick && act !== 'evoPickTgt' && act !== 'cancelEvoPick') S.evoPick = null;
    if (act === 'pile') { clickPile(el.getAttribute('data-color')); return; }
    if (act === 'take') { confirmTake(false); return; }
    if (act === 'takeUpto') { confirmTake(true); return; }
    if (act === 'clearPending') { S.pending = null; render(); return; }
    if (act === 'pickCard') {
      var tier = el.getAttribute('data-tier');
      selectCard(el.getAttribute('data-where'), isNaN(parseInt(tier, 10)) ? tier : parseInt(tier, 10),
        parseInt(el.getAttribute('data-idx'), 10),
        el.getAttribute('data-pid') != null ? parseInt(el.getAttribute('data-pid'), 10) : undefined);
      return;
    }
    if (act === 'selNone') { S.sel = null; render(); return; }
    if (act === 'reserve') { reserveSelected(); return; }
    if (act === 'reserveDeck') { reserveDeck(parseInt(el.getAttribute('data-tier'), 10)); return; }
    if (act === 'buy') { buySelected(); return; }
    if (act === 'ret') { discardToken(el.getAttribute('data-color')); return; }
    if (act === 'evoCard') { tapCaughtCard(parseInt(el.getAttribute('data-ci'), 10)); return; }
    if (act === 'evoPickTgt') {
      /* v2.6 — 진화 대상 2장 이상일 때 보드·예약 카드 중 고른 카드로 바로 진화 */
      if (S.evoPick) {
        var ept = S.evoPick.targets[parseInt(el.getAttribute('data-ti'), 10)];
        var epc = S.evoPick.cardIdx;
        if (ept) doEvolve(epc, ept);
      }
      return;
    }
    if (act === 'cancelEvoPick') { S.evoPick = null; save(); render(); return; }
    if (act === 'ackEnd') {
      /* v2.6 — 18점 첫 달성 알림 확인: 남은 차례가 없으면 바로 점수판, 있으면 마지막 라운드 진행 */
      S.endNotice = false;
      var eInfo = endRemainingInfo();
      if (eInfo && !eInfo.anyLeft) { computeRank(); S.stage = 'over'; S.evoPick = null; save(); render(); return; }
      save(); render(); return;
    }
    if (act === 'viewPlayer') {
      if (S.stage === 'over') { S.viewP = parseInt(el.getAttribute('data-pi'), 10); render(); }
      return;
    }
    if (act === 'endTurn') { endTurn(); return; }
    if (act === 'undo') { undo(); return; }
    if (act === 'closeOver') { S.overDismissed = true; render(); return; }
    if (act === 'showOver') { S.overDismissed = false; render(); return; }
  }
  function onInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-name') !== null) S.names[parseInt(t.getAttribute('data-name'), 10)] = t.value;
  }

  /* ================= 규칙 설명서 ================= */
  var MANUAL = '' +
    '<h2>⚡ 포켓몬 스플렌더 — 규칙 요약</h2>' +
    '<p>포켓몬을 <b>잡아</b> 모으고, 잡은 포켓몬의 <b>보너스(볼 할인)</b>로 더 강한 포켓몬을 잡고, 조건을 채우면 <b>진화</b>시켜 <b>18점</b>을 먼저 노리는 게임입니다(1인 vs AI · 2~4명, 약 30분).</p>' +
    '<h3>구성물</h3><ul>' +
    '<li>볼 40개: 몬스터볼(빨강)·슈퍼볼(파랑)·하이퍼볼(검정)·힐볼(분홍)·퀵볼(노랑) 각 7개 + 마스터볼(보라) 5개</li>' +
    '<li>포켓몬 카드 90장: 1단계 35장 · 2단계 30장 · 3단계 15장 · 희귀 5장 · 전설/환상 5장</li>' +
    '<li>트레이너 타일 4개 (고유 능력 없음 — 플레이어 표식 + 진화 전 카드를 뒤집어 보관하는 자리, 동점 1순위 기준)</li></ul>' +
    '<h3>세팅 — 인원별 볼 수</h3>' +
    '<table><tr><th>인원</th><th>몬스터·슈퍼·하이퍼·힐·퀵볼</th><th>마스터볼</th><th>공개 카드</th></tr>' +
    '<tr><td>2명</td><td>각 4개 (각 3개씩 제거)</td><td>항상 5개</td><td>1~3단계 각 4장 + 희귀 더미 맨 위 1장 + 전설·환상 더미 맨 위 1장</td></tr>' +
    '<tr><td>3명</td><td>각 5개 (각 2개씩 제거)</td><td>항상 5개</td><td>같음</td></tr>' +
    '<tr><td>4명</td><td>각 7개</td><td>항상 5개</td><td>같음</td></tr></table>' +
    '<p>1~3단계 덱을 섞어 4장씩 펼치고, <b>희귀 5장과 전설·환상 5장은 각각 따로 섞어 맨 위 1장씩만</b> 공개합니다. 잡으면 같은 더미에서 다음 장이 열립니다. 각자 트레이너 타일을 하나 고릅니다.</p>' +
    '<h3>차례에 할 수 있는 일 — 아래 중 정확히 1가지</h3><ol>' +
    '<li><b>서로 다른 볼 3개 받기</b>: 서로 다른 종류의 볼 3개를 가져옵니다. 남은 종류가 3종류보다 적으면 남은 종류만큼(2개 또는 1개) 가져옵니다. <b>마스터볼은 이 방법으로 받을 수 없습니다.</b></li>' +
    '<li><b>같은 색 2개 받기</b>: 공급처에 그 볼이 <b>4개 이상</b> 있을 때만 같은 종류 2개를 가져옵니다. 마스터볼은 불가.</li>' +
    '<li><b>예약 + 마스터볼 1개</b>: 펼쳐진 1~3단계 카드 1장(또는 1~3단계 덱 맨 위 뒷면 카드)을 손으로 가져오고 마스터볼 1개를 받습니다(최대 3장, 마스터볼이 없으면 예약만). <b>희귀·전설·환상 카드는 예약할 수 없습니다.</b> 예약 카드는 본인만 잡거나 진화에 쓸 수 있습니다.</li>' +
    '<li><b>포켓몬 잡기</b>: 펼쳐진 카드(희귀·전설·환상 포함)나 내 예약 카드 1장을 비용만큼 볼을 내고 가져옵니다. 내 <b>보너스</b>만큼 그 색 볼을 아끼고, <b>마스터볼은 어떤 색 볼 대신</b> 쓸 수 있습니다(여러 개 가능). 단, <b>희귀·전설·환상 카드의 비용에 표시된 마스터볼은 반드시 마스터볼로</b> 내야 하며 다른 볼·보너스로 대신할 수 없습니다.</li></ol>' +
    '<h3>보너스</h3><p>잡은 포켓몬 카드 오른쪽 위의 볼이 <b>영구 보너스</b>가 되어, 앞으로 잡을 때 그 볼 1개만큼 아껴 줍니다. 일반 카드는 1개, <b>희귀·전설·환상 카드는 2개</b>의 보너스를 줍니다. 보너스는 쓰여도 없어지지 않습니다.</p>' +
    '<h3>볼 보유 한도</h3><p>차례가 끝날 때 가진 볼은 <b>마스터볼 포함 10개까지</b>. 넘으면 초과분을 공급처에 돌려놓습니다. 이 앱에서는 볼을 받을 때 10개를 넘으면 <b>‘여기까지 받기’</b>(한도까지)와 <b>‘넘치게 받고 반납’</b>(받은 뒤 반납) 중 골라서 할 수 있어요.</p>' +
    '<h3>진화 — 이 게임만의 규칙</h3><ul>' +
    '<li>진화는 행동이 아닙니다. <b>차례 끝에(볼 한도 확인 후)</b> 조건을 만족한 포켓몬 <b>1마리</b>만 진화시킬 수 있습니다. 원하지 않으면 하지 않아도 됩니다. 이 앱에서는 <b>내 잡은 포켓몬 카드를 직접 눌러</b> 진화해요 — 진화 대상이 2장 이상이면 진화할 수 있는 같은 이름 카드(보드·예약)에 <b>주황(#FF6B00) 테두리</b>가 보이고, 그 카드를 누르면 돼요.</li>' +
    '<li><b>1단계 → 2단계, 2단계 → 3단계</b>로만 진화합니다. 3단계·희귀·전설·환상은 진화하지 않습니다.</li>' +
    '<li>카드 윗부분에 적힌 <b>진화 조건</b>(볼 보너스의 종류와 개수)을 잡아 둔 카드들의 보너스로 채워야 합니다. <b>가진 볼은 세지 않으며 — 볼로는 절대 진화할 수 없습니다.</b> 희귀·전설·환상 카드의 보너스는 2개로 셉니다. 보너스는 잡을 때 쓴 뒤에도 진화 조건에 그대로 셉니다.</li>' +
    '<li>진화시킬 포켓몬의 <b>다음 단계 카드가 테이블 중앙이나 내 예약 카드</b>에 있어야 합니다.</li>' +
    '<li>진화하면 다음 단계 카드를 가져와 이전 카드를 대신 놓고, <b>이전 카드는 트레이너 타일 아래 뒤집어</b> 둡니다(그 카드의 보너스·점수는 이제 없음). 중앙에서 가져왔으면 빈칸을 덱에서 새로 채웁니다.</li></ul>' +
    '<h3>게임 종료·승리</h3><p>차례가 끝날 때 누군가 <b>18점 이상</b>이면 종료가 예고되고, 라운드를 모든 플레이어가 같은 횟수의 차례를 마칠 때까지 마친 뒤 게임이 끝납니다. 점수가 가장 높은 사람이 승리. 동점이면 <b>진화를 더 많이 한 사람</b>(트레이너 타일 아래 카드가 많은 사람) → <b>자기 앞에 둔 포켓몬이 더 많은 사람</b> 순으로 승리합니다.</p>' +
    '<h3>1인 vs AI 모드</h3><p>설정 화면 인원수에서 <b>1인 (vs AI)</b>를 고르면 AI 트레이너와 둘이서 해요(2인 세팅 · 볼 각 4개). 난이도는 <b>쉬움 · 보통 · 어려움</b> 중에 골라요. AI는 인터넷 연결 없이 기기 안에서만 계산하는 규칙 기반 AI예요. AI가 한 차례(볼 획득 · 포획 · 예약 · 진화 · 10개 초과 반납 · 진화 대상 선택)를 마치면 <b>보드·카드 강조</b>와 <b>한 줄 행동 요약 배너</b>가 뜨고, <b>내 차례 시작 ➜</b>를 누르면 내 차례로 넘어갑니다.</p>' +
    '<div class="note">이 앱은 실물 사진으로 옮긴 카드 90장의 점수·보너스·비용·진화 조건을 그대로 반영했습니다. 카드를 누르면 잡기/예약, 볼 칸을 누르면 받을 볼을 고릅니다. 포켓몬 그림은 오프라인 스프라이트(assets/poke) 우선, 없으면 PokeAPI 스프라이트로 불러옵니다.</div>';

  /* ================= 마운트 ================= */
  function mount(container, opts) {
    injectCss();
    POP_OPEN = false;
    container.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'bg-pk-root';
    container.appendChild(root);
    els = { root: root, opts: opts || {} };
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    /* v2.3 — 홈에서 돌아오거나 새로고침해도 진행 중이던 게임(screen==='play')을 설정 화면 없이 그대로 자동 복원.
       헤더 '새 게임' 버튼(newGame → clearSaved)이나 새 게임 시작 때만 초기화되고 설정 화면이 뜬다. */
    if (!S || S.screen === undefined) S = loadSaved() || blankState();
    else if (S.screen !== 'setup' && S.screen !== 'play') S = loadSaved() || blankState();
    if (S.screen !== 'play') { var svM = loadSaved(); if (svM) S = svM; }
    S.history = S.history || [];
    normalizeState(S);
    preloadSprites();
    if (S.screen === 'play' && S.vsAI && S.cur === aiIdx() && S.stage === 'action') { runAITurn(); }
    else render();
    return {
      getState: function () { return S; },
      setState: function (st) { S = normalizeState(st); S.history = S.history || []; render(); },
      controller: { startGame: startGame, render: render }
    };
  }
  function newGame() { POP_OPEN = false; clearSaved(); S = blankState(); if (els && els.root) render(); }

  window.BG_GAMES['pokemon-splendor'] = {
    id: 'pokemon-splendor',
    title: '포켓몬 스플렌더',
    manual: MANUAL,
    mount: mount,
    newGame: newGame,
    _debug: {
      CARDS: CARDS, BY_LVL: BY_LVL, TRAINERS: TRAINERS,
      getState: function () { return S; },
      setState: function (st) { S = normalizeState(st); S.history = S.history || []; S.toastMsg = null; if (els && els.root) render(); },
      nameHtml: nameHtml,
      ai: {   // v2.8 — 오프라인 AI 1인 모드 (검증·시뮬레이션용)
        levels: AI_LEVEL_KO, decide: aiDecide, buildActs: aiBuildActs, valid: aiValidAction, apply: aiApply,
        applyEvolve: aiApplyEvolve, pickEvolve: aiPickEvolve, discardTo: aiDiscardTo, simulate: aiSimulate,
        simState: aiSimState, turnEstimate: aiTurnEstimate, runAITurn: runAITurn, startGame: startGame,
        tune: function (k, v) { return aiTun(k, v); }, tuneAll: function () { return JSON.parse(JSON.stringify(AI_TUNE)); }
      }
    }
  };
})();
