/* 🏰 카르카손 (Carcassonne) — 보드게임 플레이 모듈
   window.BG_GAMES.carcassonne = { mount(container, { onHome, openManual }), newGame() }
   - 기본판 72장 분포(시작 타일 포함) + 강 확장 12장
   - 규칙서: v2.8.1부터 app.js MANUALS 의 원본 규칙서 페이지 이미지(assets/manuals/carcassonne · 8쪽)로 본다 (텍스트 내장 설명서 삭제)
   - v2.8.1: 수도원 3종(B12·R25·RLAK) 실물 복구 · 공식 순서(① 타일 → ② 미플 → ③ 점수·회수) · AI 강조·색 충돌 교체
   - v2.8.2: AI 점수 강조 = 완성 영역(성·길·수도원)에 포함된 타일(칸) 전체의 바깥 테두리 한 줄 실선 · 점수 배지는 대표 칸 위
             놓을 수 없는 타일(공식 규칙) = 사람은 「놓을 곳이 없어요 → 이 타일 버리고 다시 뽑기」 버튼, AI는 자동으로 버리고 다시 뽑기
   - v2.8.3: 배치 가능 자리 힌트 ON/OFF — 설정 화면 플레이어별 토글(기본 ON) · 플레이 중 상단 「🧭 도우미 표시」 알약을 누르면 즉시 ON/OFF
             (OFF면 보드 점선 마커·유령 타일 없이 빈 칸을 직접 눌러 놓기) · AI 행동 강조 테두리 전부 한 줄 실선으로 통일(흰 띠·겹친 링 제거)
   - v2.8.4: AI 강조 — 놓은 미플 둘레의 중복 둥근 테두리(.ai-new::before) 제거, 놓은 타일 테두리 1개만 유지(AI 설명 문구의 미플 배치 설명은 그대로)
             자리 힌트 OFF일 때 못 놓는 빈 칸(기존 타일과 인접)을 탭하면 0.8초 옅은 빨간 테두리 + 상단 알약 「여긴 놓을 수 없어요 · 짧은 이유」(회전 힌트 문구 없음)
   - v2.8.6: 상단 「🧭 도우미 표시 ✓ 자리 힌트 │ 🧩 남은 타일 N ▸」 한 덩어리 알약(.cg-hgrp) — 왼쪽 칸은 자리 힌트 즉시 ON/OFF, 오른쪽 칸은 남은 타일 현황 팝업
             남은 타일 현황 팝업: 기본판 24종(8×3) + 강 확장 10종(10×1, 강 확장 ON일 때만) 한 화면 · 남은 타일은 선명하게, 다 나온 타일(0/N)은 숨기지 않고 회색 처리 · 닫기 ✕·배경 탭·Esc로 닫기
             오른쪽 패널 「남은 타일 N장」은 그대로 표시 전용(클릭 연결 없음)
*/
(function(){
'use strict';
window.BG_GAMES = window.BG_GAMES || {};

/* =========================================================
   0. 상수 · 색
   ========================================================= */
var OPP = [2,3,0,1];              // N<->S, E<->W
var DX  = [0,1,0,-1];             // N,E,S,W
var DY  = [-1,0,1,0];
var CELL = 64;                    // 게임판 한 칸(plane px)

var COLORS = {
  red:    { name:'빨강', main:'#e23c2c', dark:'#96200f', light:'#ffe3de' },
  blue:   { name:'파랑', main:'#2f70d9', dark:'#17459b', light:'#dfeaff' },
  yellow: { name:'노랑', main:'#f4b41a', dark:'#9a6f05', light:'#fff2c9' },
  green:  { name:'초록', main:'#2f9e44', dark:'#17612a', light:'#dcf5e0' },
  black:  { name:'검정', main:'#3b414a', dark:'#0d1117', light:'#e2e6ec' }
};
var COLOR_ORDER = ['red','blue','yellow','green','black'];

/* =========================================================
   1. 타일 정의 (기본판 72장 = 사진 분포표와 동일, 강 12장)
      edges: 'N E S W' 각 글자 F=들판, R=길, C=성, V=강
      side(0/1): 경계 변의 시계방향 시작/끝 절반
        N: 0=서쪽 절반, 1=동쪽 절반
        E: 0=북쪽 절반, 1=남쪽 절반
        S: 0=동쪽 절반, 1=서쪽 절반
        W: 0=남쪽 절반, 1=북쪽 절반
   ========================================================= */
var TILE = {};
function def(id, o){ TILE[id] = Object.assign({ id:id }, o); }
function F(attach, cities, a){ return { attach:attach, cities:cities||[], a:a }; }
function CC(e, o){ return Object.assign({ e:e, p:false }, o||{}); }
function RR(e, a){ return { e:e, a:a }; }

/* --- 기본판 (분포표 5×5, 합계 72) --- */
def('B00', { edges:'FFFF', count:4, cloister:{a:[0.50,0.42]}, fields:[ F([['F',0],['F',1],['F',2],['F',3]], [], [0.50,0.82]) ] });
/* v2.8.1: 수도승(수도원) 자리 = 진짜 수도원 타일 — 실물과 공식 규칙대로 복구
   - B00 (기본판 4장): 들판 한가운데 수도원
   - B12 (기본판 2장): 수도원 + 수도원에서 시작해 남쪽으로 이어지는 길 (이전 v2.1의 '길 끝 마을(집)' 오류 수정)
   - R25 (강 1장): 수도원 + 강(N↔S) + 다리를 건너 동쪽(E) 한쪽으로만 나가는 길 (이전 '직선 길 관통 + 마을 집' 오류 수정 · 실물 사진 1:1)
   - RLAK (강 호수 1장): 수도원 + 호수(S로만 빠지는 강) (실물 사진과 일치)
   B12·R25는 길이 수도원 건물에서 시작하므로 길 양쪽·건물 둘레의 들판이 하나로 이어진다. */
def('B12', { edges:'FFRF', count:2, cloister:{a:[0.50,0.42]}, roads:[RR([2],[0.471,0.700])],
             fields:[ F([['F',0],['F',1],['F',3],['R',2,0],['R',2,1]], [], [0.18,0.80]) ] });
def('B01', { edges:'CFFF', count:5, cities:[CC([0],{a:[0.50,0.20]})],
             fields:[ F([['F',1],['F',2],['F',3]], [0], [0.50,0.70]) ] });
def('B02', { edges:'CFCF', count:3, cities:[CC([0],{a:[0.50,0.17]}), CC([2],{a:[0.50,0.83]})],
             fields:[ F([['F',1],['F',3]], [0,1], [0.50,0.50]) ] });
def('B03', { edges:'CCFF', count:2, cities:[CC([0],{a:[0.50,0.16]}), CC([1],{a:[0.84,0.50]})],
             fields:[ F([['F',2],['F',3]], [0,1], [0.24,0.80]) ] });
def('B04', { edges:'FCFC', count:1, cities:[CC([1,3],{a:[0.50,0.50]})],
             fields:[ F([['F',0]],[0],[0.50,0.12]), F([['F',2]],[0],[0.50,0.88]) ] });
def('B05', { edges:'FCFC', count:2, cities:[CC([1,3],{p:true,a:[0.50,0.50]})],
             fields:[ F([['F',0]],[0],[0.50,0.12]), F([['F',2]],[0],[0.50,0.88]) ] });
def('B06', { edges:'CFFC', count:3, cities:[CC([0,3],{a:[0.30,0.30]})],
             fields:[ F([['F',1],['F',2]],[0],[0.76,0.76]) ] });
def('B07', { edges:'CFFC', count:2, cities:[CC([0,3],{p:true,a:[0.30,0.30]})],
             fields:[ F([['F',1],['F',2]],[0],[0.76,0.76]) ] });
def('B08', { edges:'CCFC', count:3, cities:[CC([0,1,3],{a:[0.50,0.34]})],
             fields:[ F([['F',2]],[0],[0.50,0.90]) ] });
def('B09', { edges:'CCFC', count:1, cities:[CC([0,1,3],{p:true,a:[0.50,0.34]})],
             fields:[ F([['F',2]],[0],[0.50,0.90]) ] });
def('B10', { edges:'CCCC', count:1, cities:[CC([0,1,2,3],{p:true,a:[0.50,0.50]})], fields:[] });
def('B13', { edges:'CCRC', count:1, cities:[CC([0,1,3],{a:[0.50,0.30]})], roads:[RR([2],[0.500,0.870])],
             fields:[ F([['R',2,0]],[0],[0.78,0.92]), F([['R',2,1]],[0],[0.22,0.92]) ] });
def('B14', { edges:'CCRC', count:2, cities:[CC([0,1,3],{p:true,a:[0.50,0.30]})], roads:[RR([2],[0.500,0.870])],
             fields:[ F([['R',2,0]],[0],[0.78,0.92]), F([['R',2,1]],[0],[0.22,0.92]) ] });
def('B15', { edges:'FRFR', count:8, roads:[RR([1,3],[0.50,0.50])],
             fields:[ F([['F',0],['R',3,1],['R',1,0]],[],[0.50,0.20]), F([['F',2],['R',3,0],['R',1,1]],[],[0.50,0.80]) ] });
def('B16', { edges:'FFRR', count:9, roads:[RR([2,3],[0.347,0.652])],
             fields:[ F([['R',3,0],['R',2,1]],[],[0.13,0.88]), F([['F',0],['F',1],['R',3,1],['R',2,0]],[],[0.56,0.40]) ] });
/* v2.5: 성+길 타일(B17·B20·B21·B23)은 성벽과 길 사이에 초록 들판 틈이 또렷하게 남도록
   성 깊이·곡선·갈림길 위치를 조정 — 앵커(roads·fields·cities)도 옮긴 그림에 맞춤 */
def('B17', { edges:'CRFR', count:4, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([1,3],[0.50,0.58])],
             fields:[ F([['R',3,1],['R',1,0]],[0],[0.16,0.33]), F([['F',2],['R',3,0],['R',1,1]],[],[0.50,0.80]) ] });
def('B18', { edges:'CFRR', count:3, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([2,3],[0.347,0.652])],
             fields:[ F([['R',3,0],['R',2,1]],[],[0.12,0.90]), F([['F',1],['R',3,1],['R',2,0]],[0],[0.70,0.52]) ] });
def('B19', { edges:'CRRF', count:3, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([1,2],[0.653,0.652])],
             fields:[ F([['R',1,1],['R',2,0]],[],[0.88,0.90]), F([['F',3],['R',1,0],['R',2,1]],[0],[0.30,0.52]) ] });
def('B20', { edges:'CRRC', count:3, cities:[CC([0,3],{a:[0.26,0.26]})], roads:[RR([1,2],[0.690,0.690])],
             fields:[ F([['R',1,1],['R',2,0]],[],[0.90,0.90]), F([['R',1,0],['R',2,1]],[0],[0.90,0.36]) ] });
def('B21', { edges:'CRRC', count:2, cities:[CC([0,3],{p:true,a:[0.26,0.26]})], roads:[RR([1,2],[0.690,0.690])],
             fields:[ F([['R',1,1],['R',2,0]],[],[0.90,0.90]), F([['R',1,0],['R',2,1]],[0],[0.90,0.36]) ] });
/* v2.1: 갈림길 타일(B22·B23·B24)은 갈라진 가지마다 도로가 따로 끝나는 별개의 길이다.
   → 가지별로 road 세그먼트를 따로 두어 각각 미플을 놓고, 각각 완성 판정·점수처리한다. */
def('B22', { edges:'FRRR', count:4, roads:[RR([1],[0.821,0.552]), RR([2],[0.448,0.821]), RR([3],[0.179,0.448])],
             fields:[ F([['F',0],['R',3,1],['R',1,0]],[],[0.50,0.20]), F([['R',3,0],['R',2,1]],[],[0.18,0.84]), F([['R',1,1],['R',2,0]],[],[0.82,0.84]) ] });
/* v2.5: B23은 갈림길 원을 (50,58)로 내리자 성벽과 갈림길 사이에 초록 들판 틈이 생겨
   위쪽 두 들판(E·W 팔 위쪽)이 하나로 이어짐 — 실제 연결 구조(공식 타일 W/L과 같은 3들판)대로 정의 */
def('B23', { edges:'CRRR', count:3, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([1],[0.809,0.571]), RR([2],[0.436,0.798]), RR([3],[0.191,0.571])],
             fields:[ F([['R',3,1],['R',1,0]],[0],[0.24,0.36]), F([['R',3,0],['R',2,1]],[],[0.18,0.84]), F([['R',1,1],['R',2,0]],[],[0.82,0.84]) ] });
def('B24', { edges:'RRRR', count:1, roads:[RR([0],[0.552,0.179]), RR([1],[0.821,0.552]), RR([2],[0.448,0.821]), RR([3],[0.179,0.448])],
             fields:[ F([['R',0,1],['R',1,0]],[],[0.84,0.16]), F([['R',1,1],['R',2,0]],[],[0.84,0.84]), F([['R',2,1],['R',3,0]],[],[0.16,0.84]), F([['R',3,1],['R',0,0]],[],[0.16,0.16]) ] });

/* --- 강 확장 (12장) ---
   강은 타일의 들판을 가른다. 같은 기슭(강의 같은 쪽) 들판은 강 타일과 이웃해도
   강 건너편이 아니라 그 기슭을 따라 이어진다 → V 변의 양쪽 절반(0/1)에 들판을 붙인다.
   절반 규약은 길(R)과 같다: N 0=서·1=동 / E 0=북·1=남 / S 0=동·1=서 / W 0=남·1=북 */
def('RSRC', { edges:'FFVF', count:1, river:[2], riverSeg:[[2]], fields:[ F([['F',0],['F',1],['F',3],['V',2,0],['V',2,1]], [], [0.50,0.22]) ] });
def('RLAK', { edges:'FFVF', count:1, cloister:{a:[0.36,0.37]}, river:[2], riverSeg:[[2]],
              fields:[ F([['F',0],['F',1],['F',3],['V',2,0],['V',2,1]], [], [0.50,0.10]) ] });
/* v2.8.1 R25 실물(사진) 1:1 — 강은 N↔S, 길은 수도원에서 시작해 다리를 건너 E 한쪽(동쪽 가운데)으로만 나간다. W는 들판.
   들판 3곳: 서쪽 기슭(수도원 둘레·큰 들판) / 동쪽 기슭 북쪽(길 위) / 동쪽 기슭 남쪽(길 아래) */
def('R25',  { edges:'VRVF', count:1, cloister:{a:[0.30,0.53]}, river:[0,2], riverSeg:[[0,2]], roads:[RR([1],[0.740,0.512])],
              fields:[ F([['F',3],['V',0,0],['V',2,1]],[],[0.18,0.30]), F([['V',0,1],['R',1,0]],[],[0.90,0.14]), F([['R',1,1],['V',2,0]],[],[0.90,0.86]) ] });
def('R26',  { edges:'CVRV', count:1, cities:[CC([0],{a:[0.50,0.16]})], river:[1,3], riverSeg:[[1,3]], roads:[RR([2],[0.470,0.819])],
              fields:[ F([['V',1,0],['V',3,1]],[0],[0.50,0.34]), F([['R',2,0],['V',1,1]],[],[0.82,0.88]), F([['R',2,1],['V',3,0]],[],[0.18,0.88]) ] });
def('R27',  { edges:'FVFV', count:2, river:[1,3], riverSeg:[[1,3]],
              fields:[ F([['F',0],['V',1,0],['V',3,1]],[],[0.50,0.14]), F([['F',2],['V',1,1],['V',3,0]],[],[0.50,0.86]) ] });
def('R28',  { edges:'FFVV', count:2, river:[2,3], riverSeg:[[2,3]],
              fields:[ F([['V',2,1],['V',3,0]],[],[0.14,0.88]), F([['F',0],['F',1],['V',2,0],['V',3,1]],[],[0.64,0.28]) ] });
def('R29',  { edges:'CVCV', count:1, cities:[CC([0],{a:[0.50,0.15]}), CC([2],{a:[0.50,0.85]})], river:[1,3], riverSeg:[[1,3]],
              fields:[ F([['V',1,0],['V',3,1]],[0],[0.50,0.35]), F([['V',1,1],['V',3,0]],[1],[0.50,0.65]) ] });
def('R30',  { edges:'CCVV', count:1, cities:[CC([0,1],{a:[0.68,0.26]})], river:[2,3], riverSeg:[[2,3]],
              fields:[ F([['V',2,0],['V',3,1]],[0],[0.24,0.30]), F([['V',2,1],['V',3,0]],[],[0.13,0.88]) ] });
def('R31',  { edges:'RVRV', count:1, river:[1,3], riverSeg:[[1,3]], roads:[RR([0,2],[0.50,0.50])],
              fields:[ F([['R',0,0],['V',3,1]],[],[0.20,0.18]), F([['R',0,1],['V',1,0]],[],[0.80,0.18]), F([['R',2,0],['V',1,1]],[],[0.80,0.82]), F([['R',2,1],['V',3,0]],[],[0.20,0.82]) ] });
def('R32',  { edges:'RRVV', count:1, river:[2,3], riverSeg:[[2,3]], roads:[RR([0,1],[0.652,0.347])],
              fields:[ F([['R',0,1],['R',1,0]],[],[0.86,0.12]), F([['R',0,0],['R',1,1],['V',2,0],['V',3,1]],[],[0.38,0.46]), F([['V',2,1],['V',3,0]],[],[0.13,0.88]) ] });

var TILE_NAME = {
  B00:'수도원', B12:'수도원 + 길', B01:'성 하나', B02:'마주 보는 성', B03:'이어진 성 두 곳',
  B04:'긴 성', B05:'긴 성+방패', B06:'모퉁이 성', B07:'모퉁이 성+방패', B08:'세 면 성', B09:'세 면 성+방패',
  B10:'가득 찬 성', B13:'성+길', B14:'성+길+방패', B15:'곧은 길', B16:'굽은 길', B17:'성+곧은 길',
  B18:'성+굽은 길', B19:'성+굽은 길', B20:'모퉁이 성+굽은 길', B21:'모퉁이 성+굽은 길+방패',
  B22:'세 갈래 길', B23:'성+세 갈래 길', B24:'네 갈래 길',
  RSRC:'강 샘', RLAK:'호수 수도원', R25:'강+다리+수도원', R26:'강+성+다리', R27:'곧은 강', R28:'굽은 강',
  R29:'강+성 두 곳', R30:'강+모퉁이 성', R31:'강+곧은 길 다리', R32:'강+굽은 길'
};

/* =========================================================
   2. 회전 기하
   ========================================================= */
function rotPt(a, rot){
  var x = a[0], y = a[1], n = ((rot % 4) + 4) % 4;
  for (var i=0; i<n; i++){ var nx = 1 - y, ny = x; x = nx; y = ny; }
  return [x, y];
}
function buildGeom(d, rot){
  var r = function(e){ return (e + rot) % 4; };
  var edges = [0,1,2,3].map(function(dir){ return d.edges[(dir - rot + 4) % 4]; });
  var cities = (d.cities||[]).map(function(c){ return { edges: c.e.map(r), p: !!c.p, a: rotPt(c.a, rot) }; });
  var roads  = (d.roads||[]).map(function(rd){ return { edges: rd.e.map(r), a: rotPt(rd.a, rot) }; });
  var cloister = d.cloister ? { a: rotPt(d.cloister.a, rot) } : null;
  var river = (d.river||[]).map(r);
  var riverSeg = (d.riverSeg||[]).map(function(sg){ return sg.map(r); });
  var fields = (d.fields||[]).map(function(f){
    return {
      attach: f.attach.map(function(at){
        if (at[0] === 'F') return ['F', r(at[1])];
        return [at[0], r(at[1]), at[2]];   // ['R', dir, half] 또는 ['V', dir, half] — 회전해도 절반 번호는 그대로
      }),
      cities: f.cities.slice(),
      a: rotPt(f.a, rot)
    };
  });
  var fieldSlot = {};
  fields.forEach(function(f, i){
    f.attach.forEach(function(at){ fieldSlot[at[0] === 'F' ? ('F' + at[1]) : (at[0] + at[1] + ',' + at[2])] = i; });
  });
  var cityOfEdge = [-1,-1,-1,-1], roadOfEdge = [-1,-1,-1,-1];
  cities.forEach(function(c, i){ c.edges.forEach(function(e){ cityOfEdge[e] = i; }); });
  roads.forEach(function(rd, i){ rd.edges.forEach(function(e){ roadOfEdge[e] = i; }); });
  return { edges:edges, cities:cities, roads:roads, cloister:cloister, river:river, riverSeg:riverSeg,
           fields:fields, fieldSlot:fieldSlot, cityOfEdge:cityOfEdge, roadOfEdge:roadOfEdge };
}
var _geom = {};
function geom(typeId, rot){
  var n = ((rot % 4) + 4) % 4;
  var k = typeId + '|' + n;
  return _geom[k] || (_geom[k] = buildGeom(TILE[typeId], n));
}
function nidCity(x,y,i){ return 'C' + x + ',' + y + ',' + i; }
function nidRoad(x,y,i){ return 'R' + x + ',' + y + ',' + i; }
function nidField(x,y,i){ return 'F' + x + ',' + y + ',' + i; }
function nidCloister(x,y){ return 'M' + x + ',' + y; }

/* =========================================================
   3. 타일 그림 (SVG, 정식 방향 기준)
   ========================================================= */
function house(x, y){
  return '<g transform="translate(' + x + ',' + y + ')"><rect x="0" y="0" width="7" height="5" rx="0.6" fill="#fbf3df" stroke="#9a7642" stroke-width="0.9"/>' +
    '<path d="M -1,0 L 3.5,-3.8 L 8,0 Z" fill="#c8643a" stroke="#9a7642" stroke-width="0.9" stroke-linejoin="round"/></g>';
}
function shield(x, y){
  return '<g transform="translate(' + x + ',' + y + ')"><path d="M0,0 H13 V8 Q13,14 6.5,17 Q0,14 0,8 Z" fill="#3f74c4" stroke="#ffffff" stroke-width="1.6"/>' +
    '<path d="M6.5,3 V11 M3,6.5 H10" stroke="#fff" stroke-width="1.6" fill="none"/></g>';
}
/* 성 타일 그림 원칙
   - 성이 닿는 변은 타일 변 전체를 꼭짓점(모서리)까지 정확히 채운다 → 옆 타일과 이어지는지/끊기는지 한눈에 보임
   - 타일 안쪽 성벽 선은 직선 삼각형이 아니라 살짝 구불구불한 유기적인 곡선(베지어)으로 그린다 */
function cityCap(dir, pennant, depth){
  var d = depth || 58;                                   // d가 작을수록 성이 얕음
  var wall = 'M 100,0 C 76,' + d + ' 24,' + (d * 0.82).toFixed(1) + ' 0,0';
  var fill = 'M 0,0 H 100 C 76,' + d + ' 24,' + (d * 0.82).toFixed(1) + ' 0,0 Z';
  var g = '<g transform="rotate(' + (dir * 90) + ' 50 50)">';
  g += '<path d="' + fill + '" fill="url(#cgCity)"/>';
  g += '<path d="' + wall + '" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="butt"/>';
  if (d >= 54) g += house(10,6) + house(28,8) + house(46,12) + house(64,11) + house(84,7);
  else         g += house(14,4) + house(38,7) + house(60,7) + house(82,4);
  if (pennant) g += shield(41, d >= 54 ? 17 : 11);
  g += '</g>';
  return g;
}
function cityCorner(rotDeg, pennant, tight){
  /* tight=true: 모서리 성을 더 작게 조여 강 타일(R30)처럼 들판 띠가 끊기지 않게
     tight='mid' (v2.5): B20·B21(모퉁이 성+굽은 길) — 깊은 성이 길 위까지 덮던 것을 조여
     성벽과 굽은 길 사이에 초록 들판 틈이 또렷하게 보이도록 */
  var mid = tight === 'mid';
  var curve = mid ? 'C 74,36 36,74' : (tight ? 'C 46,18 18,46' : 'C 90,52 48,90');
  var wall = 'M 100,0 ' + curve + ' 0,100';
  var houses = tight
    ? (house(10,10) + house(28,8) + house(46,7) + house(8,32) + house(8,56))
    : (house(10,8) + house(36,7) + house(60,9) + house(8,30) + house(8,54));
  var inner = '<path d="M 0,0 H 100 ' + curve + ' 0,100 Z" fill="url(#cgCity)"/>' +
    '<path d="' + wall + '" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="butt"/>' +
    houses;
  if (pennant) inner += mid ? shield(30, 34) : shield(tight ? 44 : 34, tight ? 20 : 40);
  return '<g transform="rotate(' + rotDeg + ' 50 50)">' + inner + '</g>';
}
function cityBand(pennant){
  var s = '<path d="M 0,0 C 26,42 74,42 100,0 L 100,100 C 74,58 26,58 0,100 Z" fill="url(#cgCity)"/>' +
    '<path d="M 0,0 C 26,42 74,42 100,0" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="butt"/>' +
    '<path d="M 100,100 C 74,58 26,58 0,100" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="butt"/>' +
    house(10,38) + house(36,44) + house(64,40) + house(86,34);
  if (pennant) s += shield(44, 40);
  return s;
}
function cityThree(pennant){
  var s = '<path d="M 0,0 H 100 V 100 C 70,62 30,62 0,100 Z" fill="url(#cgCity)"/>' +
    '<path d="M 100,100 C 70,62 30,62 0,100" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="butt"/>' +
    house(12,16) + house(44,10) + house(76,16) + house(12,46) + house(76,46) + house(44,58);
  if (pennant) s += shield(22, 30);
  return s;
}
function cityFull(pennant){
  var s = '<rect x="0" y="0" width="100" height="100" fill="url(#cgCity)"/>' +
    house(12,16) + house(46,10) + house(80,18) + house(16,50) + house(68,50) + house(20,80) + house(78,80);
  if (pennant) s += shield(43, 40);
  return s;
}
function roadPath(d){
  return '<path d="' + d + '" fill="none" stroke="#b89b6a" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#fbf4e2" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/>';
}
function junction(cx, cy){
  /* v2.5: B23은 갈림길 원을 아래(50,58)로 내려 성벽과의 초록 들판 틈을 확보 — B22·B24는 그대로 (50,50) */
  cx = (cx === undefined) ? 50 : cx; cy = (cy === undefined) ? 50 : cy;
  return '<circle cx="' + cx + '" cy="' + cy + '" r="9.5" fill="#efd24e" stroke="#b08a1c" stroke-width="2"/>';
}
function bridge(){
  return '<rect x="39" y="43" width="22" height="14" rx="2.5" fill="#c99a5e" stroke="#7a5a30" stroke-width="2"/>' +
         '<path d="M 44,43 V 57 M 50,43 V 57 M 56,43 V 57" stroke="#7a5a30" stroke-width="1.2" opacity=".7"/>';
}
/* v2.8.1: R25 실물처럼 굽은 나무다리 — 다리 중심선을 따라 나무 판자(굵은 갈색 선 + 판자 홈)로 그린다.
   다리 중심선 d 는 ROAD_ART.R25 의 길과 함께 fxStrokeSamples 가 길 샘플로도 읽는다. */
function bridgeBeam(d){
  return '<path d="' + d + '" fill="none" stroke="#6f4a22" stroke-width="13.5" stroke-linecap="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#c68f5a" stroke-width="10" stroke-linecap="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#7a5a30" stroke-width="1.3" stroke-dasharray="1.6 3.4" opacity=".8"/>';
}
function riverPath(d){
  return '<path d="' + d + '" fill="none" stroke="#2d7cc6" stroke-width="21" stroke-linecap="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#5fb0ee" stroke-width="16" stroke-linecap="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#c7e8fc" stroke-width="5" stroke-linecap="round" stroke-dasharray="5 11" opacity=".95"/>';
}
/* v2.8.1: RLAK 호수 — 실물 사진의 커다란 호수(오른쪽 위 만 + 수도원 아래 왼쪽 팔 + 아래(S) 출수구).
   위상: edges FFVF, 강은 S 로만 빠진다 → 호수 둘레의 들판은 하나로 이어져 출구 양쪽 기슭도 같은 들판이다. */
function lakeArt(){
  return '<path d="M44.0,44.0 C48.8,43.2 54.0,42.2 58.0,42.0 C62.0,41.8 65.5,44.0 68.0,43.0 C70.5,42.0 72.7,38.7 73.0,36.0 C73.3,33.3 71.0,29.5 70.0,27.0 C69.0,24.5 66.0,22.5 67.0,21.0 C68.0,19.5 73.0,17.7 76.0,18.0 C79.0,18.3 83.5,20.8 85.0,23.0 C86.5,25.2 84.0,28.5 85.0,31.0 C86.0,33.5 90.8,35.5 91.0,38.0 C91.2,40.5 87.3,43.7 86.0,46.0 C84.7,48.3 83.0,49.8 83.0,52.0 C83.0,54.2 85.8,56.5 86.0,59.0 C86.2,61.5 85.3,64.7 84.0,67.0 C82.7,69.3 79.2,70.8 78.0,73.0 C76.8,75.2 78.3,77.7 77.0,80.0 C75.7,82.3 72.5,84.8 70.0,87.0 C67.5,89.2 64.0,90.8 62.0,93.0 C60.0,95.2 61.7,98.8 58.0,100.0 C54.3,101.2 43.7,101.3 40.0,100.0 C36.3,98.7 37.0,94.7 36.0,92.0 C35.0,89.3 35.2,86.7 34.0,84.0 C32.8,81.3 31.2,78.2 29.0,76.0 C26.8,73.8 23.7,72.8 21.0,71.0 C18.3,69.2 14.8,67.2 13.0,65.0 C11.2,62.8 9.3,60.3 10.0,58.0 C10.7,55.7 13.8,52.8 17.0,51.0 C20.2,49.2 24.5,48.2 29.0,47.0 C33.5,45.8 39.2,44.8 44.0,44.0 Z" fill="#4d9fe3" stroke="#2d7cc6" stroke-width="2.6" stroke-linejoin="round"/>' +
         '<ellipse cx="77" cy="28" rx="4" ry="2.2" fill="#c7e8fc" opacity=".85"/>' +
         '<ellipse cx="60" cy="64" rx="12" ry="4" fill="#7fc0f1" opacity=".55"/>' +
         '<ellipse cx="27" cy="58" rx="7" ry="2.6" fill="#7fc0f1" opacity=".55"/>';
}
function pond(big){
  var rx = big ? 19 : 15, ry = big ? 14.5 : 12;
  return '<ellipse cx="50" cy="' + (big ? 42 : 41) + '" rx="' + rx + '" ry="' + ry + '" fill="#4d9fe3" stroke="#2d7cc6" stroke-width="3"/>' +
         '<ellipse cx="' + (big ? 44 : 45) + '" cy="' + (big ? 37 : 36) + '" rx="' + (big ? 6 : 5) + '" ry="3.2" fill="#c7e8fc" opacity=".85"/>' +
         '<path d="M 60,30 q 7,-5 10,1" fill="none" stroke="#3a8a3f" stroke-width="2.2" stroke-linecap="round"/>';
}
/* 수도원 그림 — 어느 타일에서나 '들판에 홀로 선 수도원 교회' 하나로 뚜렷하게 보이도록
   (강 다리 옆의 작은 집 모양과 헷갈리지 않게 큰 지붕·십자가·문을 또렷하게) */
function cloisterArt(cx, cy, s){
  s = s || 1;
  return '<g transform="translate(' + cx + ',' + cy + ') scale(' + s + ')">' +
    '<ellipse cx="0" cy="18" rx="18" ry="4.2" fill="#5d8a35" opacity=".4"/>' +
    '<rect x="-14" y="-4" width="28" height="19" rx="2" fill="#fbf1d9" stroke="#6b4a24" stroke-width="2.8"/>' +
    '<path d="M -18,-4 L 0,-20 L 18,-4 Z" fill="#b9532e" stroke="#6b4a24" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M 0,-20 V -31 M -6,-25.5 H 6" stroke="#4e331a" stroke-width="3.4" stroke-linecap="round"/>' +
    '<rect x="-4" y="4" width="8" height="11" rx="1.4" fill="#6b4a24"/>' +
    '<circle cx="0" cy="-7" r="2.6" fill="#6b4a24" opacity=".55"/>' +
    '</g>';
}
/* v2.8.1: B12·R25·RLAK 도 진짜 수도원 그림 — 타일별 크기 보정 (R25·RLAK 는 강·호수와 함께 놓이도록 작게) */
var CLOISTER_SCALE = { B00:1.28, B12:1.28, R25:1.05, RLAK:1.08 };
/* 마을(집) 그림 — v2.1에서 B12·R25 에 썼으나 v2.8.1에서 두 타일 모두 수도원으로 복구해 지금은 쓰는 타일이 없다(예비) */
function villageArt(cx, cy, s){
  s = s || 1;
  return '<g transform="translate(' + cx + ',' + cy + ') scale(' + s + ')">' +
    '<ellipse cx="0" cy="13" rx="20" ry="5" fill="#5d8a35" opacity=".38"/>' +
    '<g transform="scale(1.9)">' + house(-9, -6) + house(1, 1) + house(-4, 8) + '</g>' +
    '</g>';
}

var CITY_ART = {
  B01: [function(){ return cityCap(0,false); }],
  B02: [function(){ return cityCap(0,false); }, function(){ return cityCap(2,false); }],
  B03: [function(){ return cityCap(0,false,38); }, function(){ return cityCap(1,false,38); }],
  B04: [function(){ return cityBand(false); }],
  B05: [function(){ return cityBand(true); }],
  B06: [function(){ return cityCorner(0,false); }],
  B07: [function(){ return cityCorner(0,true); }],
  B08: [function(){ return cityThree(false); }],
  B09: [function(){ return cityThree(true); }],
  B10: [function(){ return cityFull(true); }],
  B13: [function(){ return cityThree(false); }],
  B14: [function(){ return cityThree(true); }],
  B17: [function(){ return cityCap(0,false,50); }],
  B18: [function(){ return cityCap(0,false); }],
  B19: [function(){ return cityCap(0,false); }],
  B20: [function(){ return cityCorner(0,false,'mid'); }],
  B21: [function(){ return cityCorner(0,true,'mid'); }],
  B23: [function(){ return cityCap(0,false,50); }],
  /* 강 타일의 성은 강과 사이에 들판 띠가 남도록 얕게(강 건너 들판과 구분) */
  R26: [function(){ return cityCap(0,false,42); }],
  R29: [function(){ return cityCap(0,false,42); }, function(){ return cityCap(2,false,42); }],
  R30: [function(){ return cityCorner(90,false,true); }]
};
/* v2.3: 길 타일 — A안 자연스러운 곡선(직선 타일 S 굽이 ±7.6px, 모서리 타일은 S자로 한 번 굽이침).
   테두리에 닿는 끝점은 반드시 변의 정중앙(0/100, 50)에서 수직·수평 접선으로 맞물린다.
   v2.5: B17(성+곧은 길)·B20·B21(모퉁이 성+굽은 길)·B23(성+세 갈래 길)은 성벽과 길이 맞붙지 않도록
   성을 살짝 얕게/모퉁이로 조이고 길·갈림길 원을 성 반대쪽으로 옮겨 초록 들판 틈을 확보.
   R25·R31 강은 180° 반전 위상(왼쪽 반은 아래로 굽음), RSRC·RLAK 강은 연못 아래쪽에서만 굽는다.
   (downloads/carcassonne-curve-preview/source/curves.js 의 a 블록) */
var ROAD_ART = {
  /* v2.8.1: B12 — 길은 수도원 문 앞(50,62)에서 시작해 남쪽(S) 변으로 (이전에는 집 앞에서 끝났다) */
  B12: function(){ return roadPath('M50,100 C50,90 58,88.8 50,77 C43.5,67 50,65.5 50,62'); },
  B13: function(){ return roadPath('M50,100 C50,94.28 54.42,93.76 50,87 C45.58,80.24 50,79.72 50,74'); },
  B14: function(){ return roadPath('M50,100 C50,94.28 54.42,93.76 50,87 C45.58,80.24 50,79.72 50,74'); },
  B15: function(){ return roadPath('M0,50 C22,50 24,33 50,50 C76,67 78,50 100,50'); },
  B16: function(){ return roadPath('M0,50 C12,50 24.7,47.88 34.7,65.2 C44.7,82.52 50,88 50,100'); },
  /* v2.5: B17은 성 반대쪽으로 살짝 처지는 곡선(가운데 y=58), B20·B21은 모퉁이 쪽으로 더 붙는 곡선 → 성벽과 초록 틈 */
  B17: function(){ return roadPath('M0,50 C24,50 26,58 50,58 C74,58 76,50 100,50'); },
  B18: function(){ return roadPath('M0,50 C12,50 24.7,47.88 34.7,65.2 C44.7,82.52 50,88 50,100'); },
  B19: function(){ return roadPath('M100,50 C88,50 75.3,47.88 65.3,65.2 C55.3,82.52 50,88 50,100'); },
  B20: function(){ return roadPath('M100,50 C84,50 50,84 50,100'); },
  B21: function(){ return roadPath('M100,50 C84,50 50,84 50,100'); },
  B22: function(){ return roadPath('M100,50 C84,50 76,67 50,50') + roadPath('M50,100 C50,84 33,76 50,50') + roadPath('M0,50 C16,50 24,33 50,50') + junction(); },
  /* v2.5: B23은 갈림길 중심을 (50,58)로 내리고 세 팔도 거기에 맞춤 */
  B23: function(){ return roadPath('M100,50 C84,50 76,69 50,58') + roadPath('M50,100 C50,84 33,76 50,58') + roadPath('M0,50 C16,50 24,69 50,58') + junction(50, 58); },
  B24: function(){ return roadPath('M50,0 C50,16 67,24 50,50') + roadPath('M100,50 C84,50 76,67 50,50') + roadPath('M50,100 C50,84 33,76 50,50') + roadPath('M0,50 C16,50 24,33 50,50') + junction(); },
  /* v2.8.1: R25 실물 — 수도원(동쪽 문)에서 시작해 굽은 나무다리로 강을 건너 동쪽(E) 한쪽으로만 나가는 길 */
  R25: function(){ return roadPath('M52,48 C56,42 60,38.5 65,40.5 C70,42.5 73,52 79,57 C84,61 88,62 92,58 C95,55 97,52 100,51') + bridgeBeam('M66,41 C70,42.5 73,52 82,59.5'); },
  R26: function(){ return roadPath('M50,52 C50,62.56 58.16,63.52 50,76 C41.84,88.48 50,89.44 50,100') + bridge(); },
  R31: function(){ return roadPath('M50,0 C50,22 67,24 50,50 C33,76 50,78 50,100') + bridge(); },
  R32: function(){ return roadPath('M50,0 C50,12 47.88,24.7 65.2,34.7 C82.52,44.7 88,50 100,50'); }
};
/* v2.3: 강 타일 — A안 자연스러운 곡선. 모든 테두리 끝점은 정확히 50(0/100 경계, 수직·수평 접선)에 맞춤. */
var RIVER_ART = {
  RSRC: function(){ return pond(false) + riverPath('M50,54 C37,60 50,82 50,100'); },
  RLAK: function(){ return lakeArt(); },
  /* v2.8.1: R25 실물 — 강은 N↔S(가운데에서 오른쪽으로 부풀었다가 아래로). 강은 들판을 가른다 */
  R25:  function(){ return riverPath('M51,0 C51,16 79,18 79,44 C79,68 50,70 50,100'); },
  R26:  function(){ return riverPath('M0,50 C18,50 24,33 50,50 C76,67 82,50 100,50'); },
  R27:  function(){ return riverPath('M0,50 C18,50 24,33 50,50 C76,67 82,50 100,50'); },
  R28:  function(){ return riverPath('M0,50 C12,50 24.7,47.88 34.7,65.2 C44.7,82.52 50,88 50,100'); },
  R29:  function(){ return riverPath('M0,50 C18,50 24,33 50,50 C76,67 82,50 100,50'); },
  R30:  function(){ return riverPath('M0,50 C12,50 24.7,47.88 34.7,65.2 C44.7,82.52 50,88 50,100'); },
  R31:  function(){ return riverPath('M0,50 C18,50 24,33 50,50 C76,67 82,50 100,50'); },
  R32:  function(){ return riverPath('M0,50 C12,50 24.7,47.88 34.7,65.2 C44.7,82.52 50,88 50,100'); }
};

var ART_CACHE = {};
function artFor(typeId){
  if (ART_CACHE[typeId]) return ART_CACHE[typeId];
  var d = TILE[typeId];
  var s = '';
  s += '<rect x="0" y="0" width="100" height="100" fill="url(#cgField)"/>';
  s += '<g fill="#7ea843" opacity=".5"><ellipse cx="17" cy="82" rx="10" ry="4"/><ellipse cx="80" cy="16" rx="10" ry="4"/>' +
       '<ellipse cx="62" cy="66" rx="7" ry="3"/><ellipse cx="30" cy="34" rx="6" ry="3"/><ellipse cx="88" cy="52" rx="6" ry="3"/></g>';
  if (RIVER_ART[typeId]) s += RIVER_ART[typeId]();
  (CITY_ART[typeId] || []).forEach(function(fn){ s += fn(); });
  if (ROAD_ART[typeId]) s += ROAD_ART[typeId]();
  if (d.cloister) s += cloisterArt(d.cloister.a[0] * 100, d.cloister.a[1] * 100, CLOISTER_SCALE[typeId] || 1);
  if (d.house) s += villageArt(d.house.a[0] * 100, d.house.a[1] * 100, d.house.s || 1);
  // 테두리
  s += '<rect x="0.5" y="0.5" width="99" height="99" fill="none" stroke="rgba(60,70,40,.28)" stroke-width="1"/>';
  ART_CACHE[typeId] = s;
  return s;
}
function tileSVG(typeId, rot){
  return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="cg-svg-tile" aria-hidden="true">' +
    '<g transform="rotate(' + (rot * 90) + ' 50 50)">' + artFor(typeId) + '</g></svg>';
}
function svgMeeple(colorKey, plain){
  var c = COLORS[colorKey];
  var d1 = '<circle cx="32" cy="15" r="10.6"/>';
  var d2 = '<path d="M23 28.5 L7.5 35 Q3.5 36.8 4.9 40.9 Q6.3 45 10.4 43.6 L23.5 38.5 Z"/>';
  var d3 = '<path d="M41 28.5 L56.5 35 Q60.5 36.8 59.1 40.9 Q57.7 45 53.6 43.6 L40.5 38.5 Z"/>';
  var d4 = '<path d="M20.5 28 Q32 21.5 43.5 28 L45.3 48 Q45.3 57 45 58 Q44.5 63 39.2 63 H36.3 Q32.6 63 32.2 58.6 L32 53 L31.8 58.6 Q31.4 63 27.7 63 H24.8 Q19.5 63 19 58 Q18.7 57 18.7 48 Z"/>';
  var body = plain
    ? '<g fill="' + c.main + '" stroke="' + c.dark + '" stroke-width="4">' + d1 + d2 + d3 + d4 + '</g>'
    : '<g>' +
        '<g fill="' + c.dark + '" stroke="' + c.dark + '" stroke-width="5" stroke-linejoin="round">' + d1 + d2 + d3 + d4 + '</g>' +
        '<g fill="' + c.main + '">' + d1 + d2 + d3 + d4 + '</g>' +
        '<ellipse cx="27" cy="11" rx="4" ry="2.6" fill="#ffffff" opacity=".22" transform="rotate(-24 27 11)"/>' +
      '</g>';
  return '<svg viewBox="0 0 64 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + body + '</svg>';
}
/* v2.3: 미플 자리 마커 — 흰색 반투명 고스트 미플(중립색 · 유채색 없음).
   실루엣 외곽선은 svgMeeple 4개 도형(머리 원 + 양팔 + 몸통)의 합집합 경계를 한 붙임선으로 뽑은 것
   (downloads/carcassonne-marker-preview/audit/meeple_outline.txt · 64×68 viewBox).
   흰 점선 외곽 + 아주 얇은 어두운 테두리 보조로 밝은 들판·성 위에서도 또렷하게 보인다. */
var MEEPLE_OUTLINE = 'M29.6,4.5 L34.0,4.4 L38.0,6.1 L40.9,9.3 L42.4,12.8 L42.4,16.8 L41.6,19.3 L38.3,23.4 L35.6,25.0 L40.5,26.4 L43.0,27.6 L43.8,29.6 L57.0,35.1 L58.9,36.8 L59.4,38.0 L58.6,41.8 L57.5,43.1 L55.8,43.9 L53.5,43.6 L44.4,40.3 L45.1,46.0 L44.9,58.5 L43.6,61.3 L40.5,62.9 L35.3,62.9 L34.0,62.4 L32.4,60.3 L32.0,56.4 L31.4,60.3 L29.8,62.4 L28.5,62.9 L23.3,62.9 L21.3,62.1 L19.1,59.5 L18.6,56.8 L18.6,46.0 L19.4,40.3 L10.3,43.6 L8.0,43.9 L5.6,42.5 L4.4,39.8 L4.9,36.8 L6.8,35.1 L20.0,29.6 L20.4,28.0 L23.3,26.4 L28.1,25.0 L25.5,23.4 L22.1,19.3 L21.4,16.8 L21.4,12.8 L23.1,8.8 L25.8,6.1 Z';
function ghostSVG(){
  return '<svg viewBox="0 0 64 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path d="' + MEEPLE_OUTLINE + '" fill="none" stroke="#16210d" stroke-opacity=".5" stroke-width="6" stroke-linejoin="round"/>' +
    '<path d="' + MEEPLE_OUTLINE + '" fill="#ffffff" fill-opacity=".55"/>' +
    '<path d="' + MEEPLE_OUTLINE + '" fill="none" stroke="#ffffff" stroke-width="2.9" stroke-linejoin="round" stroke-dasharray="7 6"/></svg>';
}

/* =========================================================
   3b. 들판·도시 영역 모양 (v2.4: 종료 후 농부 땅 테두리 · 맞닿은 완성 성 강조)
   - 타일 그림(CITY_ART · ROAD_ART · RIVER_ART)과 같은 도형 정의로 타일마다 격자(48×48)를 만들어
     '들판(풀)인 칸'을 판정한다. 도시 · 길 띠 · 강 띠 · 연못은 막힌 칸.
   - 농부가 속한 들판 칸에서 칸 채우기(BFS) → 연결된 들판 구역 → 바깥 윤곽선 → SVG 패스
   ========================================================= */
var FX_N = 48;
function fxCubic(p0, p1, p2, p3, n){
  var out = [];
  for (var i=0; i<=n; i++){
    var t = i / n, u = 1 - t;
    var a = u*u*u, b = 3*u*u*t, c = 3*u*t*t, d = t*t*t;
    out.push([a*p0[0] + b*p1[0] + c*p2[0] + d*p3[0], a*p0[1] + b*p1[1] + c*p2[1] + d*p3[1]]);
  }
  return out;
}
/* 타일 회전과 같은 방식(중심 50,50 기준 시계방향 90°×turns)으로 점을 돌린다 */
function fxRot(pts, turns){
  var n = ((turns % 4) + 4) % 4;
  if (!n) return pts;
  return pts.map(function(p){
    var x = p[0], y = p[1];
    for (var i=0; i<n; i++){ var nx = 100 - y, ny = x; x = nx; y = ny; }
    return [x, y];
  });
}

/* 도시 영역 다각형 — CITY_ART 와 같은 도형(타일 정식 방향, 0..100) */
var FX_CITY_POLY = {};
function fxCityPolys(typeId){
  if (FX_CITY_POLY[typeId]) return FX_CITY_POLY[typeId];
  function cap(depth, turns){
    var dp = depth || 58;
    var pts = [[0,0],[100,0]].concat(fxCubic([100,0],[76,dp],[24,dp*0.82],[0,0],16).slice(1, -1));
    return turns ? fxRot(pts, turns) : pts;
  }
  function corner(tight, turns){
    var mid = tight === 'mid';
    var c1 = mid ? [74,36] : (tight ? [46,18] : [90,52]), c2 = mid ? [36,74] : (tight ? [18,46] : [48,90]);
    var pts = [[0,0],[100,0]].concat(fxCubic([100,0],c1,c2,[0,100],16).slice(1));
    return turns ? fxRot(pts, turns) : pts;
  }
  function band(){
    var top = fxCubic([0,0],[26,42],[74,42],[100,0],12);
    var bot = fxCubic([100,100],[74,58],[26,58],[0,100],12);
    return top.concat([[100,100]], bot.slice(1));
  }
  function three(){
    return [[0,0],[100,0],[100,100]].concat(fxCubic([100,100],[70,62],[30,62],[0,100],16).slice(1));
  }
  function full(){ return [[0,0],[100,0],[100,100],[0,100]]; }
  var out = [];
  switch (typeId){
    case 'B01': case 'B18': case 'B19': out = [cap(58,0)]; break;
    case 'B17': case 'B23': out = [cap(50,0)]; break;   // v2.5: 성을 살짝 얕게
    case 'B02': out = [cap(58,0), cap(58,2)]; break;
    case 'B03': out = [cap(38,0), cap(38,1)]; break;
    case 'B04': case 'B05': out = [band()]; break;
    case 'B06': case 'B07': out = [corner(false,0)]; break;
    case 'B20': case 'B21': out = [corner('mid',0)]; break;   // v2.5: 모퉁이 성을 조여 길과 들판 틈 확보
    case 'B08': case 'B09': case 'B13': case 'B14': out = [three()]; break;
    case 'B10': out = [full()]; break;
    case 'R26': out = [cap(42,0)]; break;
    case 'R29': out = [cap(42,0), cap(42,2)]; break;
    case 'R30': out = [corner(true,1)]; break;
    default: out = [];
  }
  FX_CITY_POLY[typeId] = out;
  return out;
}

/* 길 · 강 중심선 샘플 (ROAD_ART · RIVER_ART 의 실제 곡선 d 문자열에서 뽑는다) */
var FX_STROKE = {};
function fxPathPts(d, n){
  var toks = d.match(/[MLCZz]|-?\d*\.?\d+/g) || [];
  var pts = [], cur = null, i = 0, cmd = null;
  while (i < toks.length){
    var tk = toks[i];
    if (/^[MLCZz]$/.test(tk)){ cmd = tk; i++; continue; }
    if (cmd === 'M'){
      cur = [parseFloat(toks[i]), parseFloat(toks[i+1])]; i += 2; pts.push(cur); cmd = 'L';
    } else if (cmd === 'L'){
      cur = [parseFloat(toks[i]), parseFloat(toks[i+1])]; i += 2; pts.push(cur);
    } else if (cmd === 'C'){
      var c1 = [parseFloat(toks[i]), parseFloat(toks[i+1])];
      var c2 = [parseFloat(toks[i+2]), parseFloat(toks[i+3])];
      var p = [parseFloat(toks[i+4]), parseFloat(toks[i+5])];
      i += 6;
      var seg = fxCubic(cur, c1, c2, p, n);
      for (var k=1; k<seg.length; k++) pts.push(seg[k]);
      cur = p;
    } else { i++; }
  }
  return pts;
}
function fxStrokeSamples(typeId){
  if (FX_STROKE[typeId]) return FX_STROKE[typeId];
  var roads = [], rivers = [], ponds = [];
  function grab(html, arr){
    var re = /\sd="([^"]+)"/g, m, seen = {};
    while ((m = re.exec(html))){
      if (seen[m[1]]) continue;      // 바깥/안쪽 같은 d 문자열 중복
      if (/[^MLCZ0-9.,\-\s]/.test(m[1])) continue;   // 다리(V) · 연못 장식(q) 같은 다른 도형은 건너뜀
      seen[m[1]] = 1;
      arr.push(fxPathPts(m[1], 12));
    }
  }
  if (ROAD_ART[typeId]) grab(ROAD_ART[typeId](), roads);
  if (RIVER_ART[typeId]) grab(RIVER_ART[typeId](), rivers);
  if (typeId === 'RSRC') ponds.push({ cx:50, cy:41, rx:16.5, ry:13.5 });
  /* v2.8.1: RLAK 커다란 호수 모양을 타원 5개로 근사 (들판 테두리 계산용) */
  if (typeId === 'RLAK') ponds.push({ cx:58, cy:63, rx:28, ry:18 }, { cx:77, cy:30, rx:9.5, ry:12 }, { cx:24, cy:60, rx:15, ry:11 }, { cx:47, cy:47, rx:19, ry:5.5 }, { cx:49, cy:90, rx:9, ry:11 });
  if (typeId === 'B22' || typeId === 'B24') ponds.push({ cx:50, cy:50, rx:10.5, ry:10.5 });
  if (typeId === 'B23') ponds.push({ cx:50, cy:58, rx:10.5, ry:10.5 });   // v2.5: 갈림길 원을 내린 위치
  FX_STROKE[typeId] = { roads:roads, rivers:rivers, ponds:ponds };
  return FX_STROKE[typeId];
}

function fxPointInPoly(x, y, poly){
  var inside = false;
  for (var i=0, j=poly.length-1; i<poly.length; j=i++){
    var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function fxNearLine(x, y, pts, r){
  var r2 = r * r;
  for (var i=0; i<pts.length-1; i++){
    var ax = pts[i][0], ay = pts[i][1], bx = pts[i+1][0], by = pts[i+1][1];
    var dx = bx - ax, dy = by - ay, L2 = dx*dx + dy*dy;
    var t = L2 ? ((x - ax) * dx + (y - ay) * dy) / L2 : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var qx = ax + t * dx - x, qy = ay + t * dy - y;
    if (qx*qx + qy*qy <= r2) return true;
  }
  return false;
}

/* 타일 격자 — 1 = 들판(풀), 0 = 도시 · 길 · 강 · 연못 */
var FX_RASTER = {};
function fxGrassGrid(typeId, rot){
  var k = typeId + '|' + rot;
  if (FX_RASTER[k]) return FX_RASTER[k];
  var N = FX_N, grid = new Uint8Array(N * N), step = 100 / N;
  var polys = fxCityPolys(typeId).map(function(p){ return fxRot(p, rot); });
  var st = fxStrokeSamples(typeId);
  var roads = st.roads.map(function(s){ return fxRot(s, rot); });
  var rivers = st.rivers.map(function(s){ return fxRot(s, rot); });
  var odd = ((rot % 2) + 2) % 2 === 1;
  var ponds = st.ponds.map(function(q){
    if (!rot) return q;
    var c = fxRot([[q.cx, q.cy]], rot)[0];
    return { cx:c[0], cy:c[1], rx: odd ? q.ry : q.rx, ry: odd ? q.rx : q.ry };
  });
  for (var j=0; j<N; j++){
    for (var i=0; i<N; i++){
      var x = (i + 0.5) * step, y = (j + 0.5) * step, blocked = false;
      for (var a=0; a<polys.length && !blocked; a++) if (fxPointInPoly(x, y, polys[a])) blocked = true;
      for (var b=0; b<roads.length && !blocked; b++) if (fxNearLine(x, y, roads[b], 7.5)) blocked = true;
      for (var c2=0; c2<rivers.length && !blocked; c2++) if (fxNearLine(x, y, rivers[c2], 10.5)) blocked = true;
      for (var d2=0; d2<ponds.length && !blocked; d2++){
        var q = ponds[d2], ex = (x - q.cx) / q.rx, ey = (y - q.cy) / q.ry;
        if (ex*ex + ey*ey <= 1) blocked = true;
      }
      if (!blocked) grid[j * N + i] = 1;
    }
  }
  FX_RASTER[k] = grid;
  return grid;
}

/* 한 타일 안의 들판 칸(필드 인덱스) 하나가 차지하는 칸.
   씨앗: 앵커 + 이 들판이 닿는 타일 변(attach)의 풀 칸 전부 →규칙의 들판 정의(attach 목록)를 기준으로 한다.
   (도시 벽과 길이 거의 맞닿아 1~2px 틈만 남는 타일도 같은 들판으로 이어지게) */
var FX_FMASK = {};
function fxFieldMask(typeId, rot, fi, a){
  var k = typeId + '|' + rot + '|' + fi;
  if (FX_FMASK[k]) return FX_FMASK[k];
  var N = FX_N, grid = fxGrassGrid(typeId, rot), mask = new Uint8Array(N * N);
  var stack = [];
  function seedCell(ci, cj){
    if (ci < 0 || cj < 0 || ci >= N || cj >= N) return;
    var idx = cj * N + ci;
    if (grid[idx] && !mask[idx]){ mask[idx] = 1; stack.push(idx); }
  }
  var ax = a[0] * N, ay = a[1] * N;
  var sx = Math.max(0, Math.min(N - 1, Math.floor(ax))), sy = Math.max(0, Math.min(N - 1, Math.floor(ay)));
  if (!grid[sy * N + sx]){
    var best = -1, bd = 1e9;
    for (var j=0; j<N; j++) for (var i=0; i<N; i++){
      if (!grid[j * N + i]) continue;
      var dd = (i + 0.5 - ax) * (i + 0.5 - ax) + (j + 0.5 - ay) * (j + 0.5 - ay);
      if (dd < bd){ bd = dd; best = j * N + i; }
    }
    if (best >= 0){ sx = best % N; sy = (best / N) | 0; }
  }
  if (grid[sy * N + sx]) seedCell(sx, sy);
  var g = geom(typeId, rot), f = g.fields[fi];
  (f ? f.attach : []).forEach(function(at){
    var dir = at[1], half = at[2];
    var t0 = at[0] === 'F' ? 0 : (half === 0 ? 0 : 50);
    var t1 = at[0] === 'F' ? 100 : (half === 0 ? 50 : 100);
    var c0 = Math.round(t0 / 100 * N), c1 = Math.round(t1 / 100 * N);
    for (var c = c0; c < c1; c++){
      if (dir === 0) seedCell(c, 0);
      else if (dir === 1) seedCell(N - 1, c);
      else if (dir === 2) seedCell(N - 1 - c, N - 1);
      else seedCell(0, N - 1 - c);
    }
  });
  while (stack.length){
    var cur = stack.pop(), ci = cur % N, cj = (cur / N) | 0;
    if (ci > 0 && grid[cur - 1] && !mask[cur - 1]){ mask[cur - 1] = 1; stack.push(cur - 1); }
    if (ci < N - 1 && grid[cur + 1] && !mask[cur + 1]){ mask[cur + 1] = 1; stack.push(cur + 1); }
    if (cj > 0 && grid[cur - N] && !mask[cur - N]){ mask[cur - N] = 1; stack.push(cur - N); }
    if (cj < N - 1 && grid[cur + N] && !mask[cur + N]){ mask[cur + N] = 1; stack.push(cur + N); }
  }
  FX_FMASK[k] = mask;
  return mask;
}

/* 연결된 들판 구역(여러 타일) → 전역 격자 */
function fxRegionMask(nodes){
  var N = FX_N, items = [], minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  (nodes || []).forEach(function(nid){
    var p = String(nid).slice(1).split(',');
    var x = +p[0], y = +p[1], fi = +p[2];
    var t = S.board.get(key(x, y)); if (!t) return;
    var g = geom(t.typeId, t.rot), f = g.fields[fi]; if (!f) return;
    items.push({ x:x, y:y, fi:fi, typeId:t.typeId, rot:t.rot, a:f.a });
    if (x < minx) minx = x; if (x > maxx) maxx = x;
    if (y < miny) miny = y; if (y > maxy) maxy = y;
  });
  if (!items.length) return null;
  var gw = (maxx - minx + 1) * N, gh = (maxy - miny + 1) * N;
  var fill = new Uint8Array(gw * gh);
  items.forEach(function(it){
    var m = fxFieldMask(it.typeId, it.rot, it.fi, it.a);
    var ox = (it.x - minx) * N, oy = (it.y - miny) * N;
    for (var j=0; j<N; j++){
      var dst = (oy + j) * gw + ox, src = j * N;
      for (var i=0; i<N; i++) if (m[src + i]) fill[dst + i] = 1;
    }
  });
  return { fill:fill, gw:gw, gh:gh, minx:minx, miny:miny };
}

/* 칸 테두리(모서리 격자) → 닫힌 윤곽선 고리들 */
function fxRegionLoops(R){
  var gw = R.gw, gh = R.gh, f = R.fill, VW = gw + 1;
  function F(i, j){ return (i >= 0 && j >= 0 && i < gw && j < gh) ? f[j * gw + i] : 0; }
  var edges = new Map();
  function add(ax, ay, bx, by){
    var a = ay * VW + ax, b = by * VW + bx;
    var arr = edges.get(a); if (!arr){ arr = []; edges.set(a, arr); }
    arr.push(b);
  }
  for (var j=0; j<gh; j++) for (var i=0; i<gw; i++){
    if (!F(i, j)) continue;
    if (!F(i, j - 1)) add(i, j, i + 1, j);
    if (!F(i + 1, j)) add(i + 1, j, i + 1, j + 1);
    if (!F(i, j + 1)) add(i + 1, j + 1, i, j + 1);
    if (!F(i - 1, j)) add(i, j + 1, i, j);
  }
  var loops = [], keys = Array.from(edges.keys());
  for (var ki=0; ki<keys.length; ki++){
    var start = keys[ki], list0 = edges.get(start);
    if (!list0 || !list0.length) continue;
    var loop = [start], cur = list0.pop(), guard = 0;
    while (cur !== start && guard++ < 400000){
      loop.push(cur);
      var arr = edges.get(cur);
      if (!arr || !arr.length) break;
      cur = arr.pop();
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops.map(function(lp){
    return lp.map(function(v){ return [v % VW, (v / VW) | 0]; });
  });
}

function fxChaikin(pts, iters){
  var p = pts;
  for (var it=0; it<iters; it++){
    var out = [], n = p.length;
    for (var i=0; i<n; i++){
      var a = p[i], b = p[(i + 1) % n];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      out.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = out;
  }
  return p;
}
function fxRDP(pts, eps){
  if (pts.length < 3) return pts;
  function distSeg(p, a, b){
    var dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx*dx + dy*dy;
    var t = L2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var x = a[0] + t * dx - p[0], y = a[1] + t * dy - p[1];
    return Math.sqrt(x*x + y*y);
  }
  var keep = new Uint8Array(pts.length); keep[0] = 1; keep[pts.length - 1] = 1;
  var stack = [[0, pts.length - 1]];
  while (stack.length){
    var seg = stack.pop(), a = seg[0], b = seg[1];
    if (b - a < 2) continue;
    var md = 0, mi = -1;
    for (var i=a+1; i<b; i++){ var dd = distSeg(pts[i], pts[a], pts[b]); if (dd > md){ md = dd; mi = i; } }
    if (md > eps && mi > 0){ keep[mi] = 1; stack.push([a, mi]); stack.push([mi, b]); }
  }
  var out = [];
  for (var k=0; k<pts.length; k++) if (keep[k]) out.push(pts[k]);
  return out;
}
function fxPathStr(pts){
  var s = '';
  for (var i=0; i<pts.length; i++) s += (i ? 'L' : 'M') + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1);
  return s + 'Z';
}
function fxFieldPath(nodes){
  var R = fxRegionMask(nodes);
  if (!R) return '';
  var loops = fxRegionLoops(R), d = '';
  for (var i=0; i<loops.length; i++){
    var pts = loops[i].map(function(v){ return [(R.minx + v[0] / FX_N) * CELL, (R.miny + v[1] / FX_N) * CELL]; });
    pts = fxChaikin(pts, 2);
    pts = fxRDP(pts, 0.38);
    d += fxPathStr(pts);
  }
  return d;
}
function fxPolyCentroid(pts){
  var a = 0, cx = 0, cy = 0;
  for (var i=0; i<pts.length; i++){
    var p = pts[i], q = pts[(i + 1) % pts.length];
    var cr = p[0] * q[1] - q[0] * p[1];
    a += cr; cx += (p[0] + q[0]) * cr; cy += (p[1] + q[1]) * cr;
  }
  if (!a) return null;
  return { a: Math.abs(a) / 2, cx: cx / (3 * a), cy: cy / (3 * a) };
}
/* 맞닿은 완성된 성(도시) 하나의 모양 — 타일별 도시 영역 다각형을 합친 패스 + 무게중심 */
function fxCityShapePath(cityNodes){
  var d = '', tx = 0, ty = 0, ta = 0;
  (cityNodes || []).forEach(function(nid){
    var p = String(nid).slice(1).split(',');
    var x = +p[0], y = +p[1], ci = +p[2];
    var t = S.board.get(key(x, y)); if (!t) return;
    var poly = fxCityPolys(t.typeId)[ci]; if (!poly) return;
    var rp = fxRot(poly, t.rot);
    var pts = [];
    for (var k=0; k<rp.length; k++){
      var px = (x + rp[k][0] / 100) * CELL, py = (y + rp[k][1] / 100) * CELL;
      pts.push([px, py]);
    }
    d += fxPathStr(pts);
    var c = fxPolyCentroid(pts);
    if (c && c.a > 0){ tx += c.cx * c.a; ty += c.cy * c.a; ta += c.a; }
  });
  return { d:d, cx: ta ? tx / ta : 0, cy: ta ? ty / ta : 0 };
}

/* =========================================================
   4. 게임 상태 · 엔진
   ========================================================= */
var prefs = { n:2, colors:['red','blue','yellow','green','black'], river:false, farmers:true, names:[], vsAI:false, aiLevel:'normal', hints:[true,true,true,true,true] };   /* v2.8.3: 플레이어별 배치 가능 자리 힌트(기본 ON) */
/* v2.8 — 오프라인 AI 난이도 (순수 JS 휴리스틱 · 외부 호출 0) */
var CG_AI_LV = {
  easy:   { key:'easy',   label:'쉬움',   desc:'성·길 완성 보너스 가볍게 + 랜덤', oppW:0.20, fieldW:0.35, meepleUnit:2.0, cityP:0.60, roadP:0.60, cloisterW:0.60, topK:5, noise:2.2 },
  normal: { key:'normal', label:'보통',   desc:'즉시 완성 우선 + 미플 효율',       oppW:0.55, fieldW:0.75, meepleUnit:3.5, cityP:0.85, roadP:0.85, cloisterW:0.85, topK:1, noise:0 },
  hard:   { key:'hard',   label:'어려움', desc:'합승·방해 견제 · 농부 가치 · 미플 관리', oppW:0.65, fieldW:1.00, meepleUnit:3.0, cityP:0.95, roadP:0.95, cloisterW:0.95, topK:1, noise:0 }
};
function isAISeat(i){ return !!(S && S.vsAI && i === 1); }
var S = null;                 // 게임 상태
var root = null;              // 모듈 컨테이너
var cb = { onHome:null, openManual:null, onNewGame:null };
var ui = {};
var history = [];             // 되돌리기 스냅샷 스택 (모든 상황)
var HISTORY_MAX = 240;

function shuffle(arr){
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--){
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function makeBoard(){
  S.board = new Map();
  S.players = [];
  for (var i=0;i<prefs.n;i++){
    var nm = (prefs.names && prefs.names[i]) ? String(prefs.names[i]).trim() : '';
    if (S.vsAI && i === 1) nm = 'AI · ' + (CG_AI_LV[S.aiLevel] || CG_AI_LV.normal).label;   /* v2.8 — 1인 (vs AI) */
    S.players.push({ color: prefs.colors[i], score:0, meeples:7, name: nm || ('플레이어 ' + (i+1)), hint: !(prefs.hints && prefs.hints[i] === false) });   /* v2.8.3: 플레이어별 자리 힌트 */
  }
  S.cur = 0;
  S.meeples = [];
  S.closedRoots = new Set();
  S.log = [];
  S.lastPlaced = null;
  S.placed = null;
  S.opts = [];
  S.step = 'place';
  S.current = null;
  S.finalEvents = [];
  S.finalMeeples = null;   // v2.4: 종료 직전 보드에 남아 있던 미완성 미플 + 농부
  S.finalFarmers = null;   // v2.4: 종료 후 농부 들판별 점수 요약
  S.over = null;
  S.view = { tx:0, ty:0, scale:1 };
  S.dragMoved = false;
}
function buildDeck(){
  var center = [];
  Object.keys(TILE).forEach(function(id){
    if (TILE[id].river) return;
    var n = TILE[id].count;
    if (id === 'B17') n -= 1;            // 시작 타일 1장은 따로
    for (var i=0;i<n;i++) center.push(id);
  });
  return shuffle(center);
}

/* v2.8 — 게임 상태 생성(화면에 그리지 않는 순수 로직). vsAI면 사람(0번) + AI(1번) 2명.
   - AI 차례: 타일 배치·미플 배치를 하나의 차례로 마치고 'end'에서 결과를 보여 주며 대기(「차례 넘기기 ➜」)
   - multi(다인) 모드: 기존 흐름 그대로 */
function buildGameState(vsAI, aiLevel){
  S = { screen:'game', riverOn: !!prefs.river, farmersOn: !!prefs.farmers, vsAI: !!vsAI, aiLevel: aiLevel || 'normal', aiResult: null };
  history = [];
  makeBoard();
  S.deck = buildDeck();
  if (S.riverOn){
    var mids = ['R25','R26','R27','R27','R28','R28','R29','R30','R31','R32'];
    S.riverDeck = ['RLAK'].concat(shuffle(mids));   // pop() → 섞인 10장 … 마지막이 호수
    S.board.set('0,0', { typeId:'RSRC', rot:0 });
    S.riverTip = { x:0, y:1, edge:0, inDir:2 };
    S.lastRiverTurn = 0;
  } else {
    S.riverDeck = [];
    S.board.set('0,0', { typeId:'B17', rot:0 });
    S.riverTip = null; S.lastRiverTurn = 0;
  }
  S.lastPlaced = { x:0, y:0 };
  return S;
}

function startGame(){
  buildGameState(prefs.vsAI, prefs.aiLevel);
  drawNext();
  renderGame();
  saveGame();
  requestAnimationFrame(function(){ autoFit(); saveGame(); });
}

function key(x,y){ return x + ',' + y; }

function fits(typeId, rot, x, y){
  var g = geom(typeId, rot), touch = 0;
  for (var d=0; d<4; d++){
    var n = S.board.get(key(x + DX[d], y + DY[d]));
    if (!n) continue;
    touch++;
    if (geom(n.typeId, n.rot).edges[OPP[d]] !== g.edges[d]) return false;
  }
  return touch > 0;
}
function riverTurnInfo(typeId, rot, inDir){
  var g = geom(typeId, rot);
  var enter = OPP[inDir];
  for (var s=0; s<g.riverSeg.length; s++){
    var seg = g.riverSeg[s];
    if (seg.indexOf(enter) >= 0){
      var others = seg.filter(function(e){ return e !== enter; });
      if (!others.length) return { out:null, turn:0 };
      var out = others[0];
      return { out: out, turn: (out - inDir + 4) % 4 };
    }
  }
  return null;
}
function legalCells(typeId, rot){
  var out = [];
  var g = geom(typeId, rot);
  if (TILE[typeId].river && S.riverTip){
    var tip = S.riverTip;
    var k = key(tip.x, tip.y);
    if (S.board.has(k)) return out;
    if (g.edges[tip.edge] !== 'V') return out;
    if (!fits(typeId, rot, tip.x, tip.y)) return out;
    var rt = riverTurnInfo(typeId, rot, tip.inDir);
    if (!rt) return out;
    if (rt.turn !== 0 && rt.turn === S.lastRiverTurn) return out;
    if (rt.out === 0) return out;          // 강은 옆·아래로만 (위로 거슬러 오르지 않음)
    out.push(k);
    return out;
  }
  var cand = {};
  S.board.forEach(function(v, kk){
    var p = kk.split(','), x = +p[0], y = +p[1];
    for (var d=0; d<4; d++){
      var nx = x + DX[d], ny = y + DY[d], nk = key(nx, ny);
      if (!S.board.has(nk)) cand[nk] = [nx, ny];
    }
  });
  Object.keys(cand).forEach(function(kk){
    var c = cand[kk];
    if (fits(typeId, rot, c[0], c[1])) out.push(kk);
  });
  return out;
}
function pickBestRot(typeId){
  var best = 0, bestN = -1;
  for (var r=0; r<4; r++){
    var n = legalCells(typeId, r).length;
    if (n > bestN){ bestN = n; best = r; }
  }
  return best;
}

/* v2.8.2 공식 규칙: 뽑은 타일을 어느 위치·어느 회전에도 놓을 수 없으면
   자동으로 다시 뽑지 않고, 사람이면 「놓을 곳이 없어요 → 이 타일 버리고 다시 뽑기」 버튼을 기다린다(AI는 aiPlayTurn 에서 자동 처리). */
function cgTilePlaceableInAnyRot(typeId){
  for (var r=0; r<4; r++) if (legalCells(typeId, r).length > 0) return true;
  return false;
}
/* 현재 타일을 이번 게임에서 제거(다시 덱에 넣지 않음)하고 로그를 남긴다 */
function cgDiscardTile(logPrefix){
  if (!S || !S.current) return null;
  var typeId = S.current.typeId, fromRiver = !!S.current.fromRiver;
  var nm = TILE_NAME[typeId] || typeId;
  S.log.unshift((logPrefix || '') + '놓을 수 없는 타일(' + nm + ')은 상자에 넣었어요');
  if (fromRiver && S.riverTip && S.board.has(key(S.riverTip.x, S.riverTip.y))) S.riverTip = null;
  S.current = null;
  return nm;
}
function drawNext(){
  var typeId = null, fromRiver = false;
  if (S.riverDeck.length){ typeId = S.riverDeck.pop(); fromRiver = true; }
  else if (S.deck.length){ typeId = S.deck.pop(); fromRiver = false; }
  else { S.current = null; return; }
  var bestRot = 0, bestN = -1;
  for (var r=0; r<4; r++){
    var n = legalCells(typeId, r).length;
    if (n > bestN){ bestN = n; bestRot = r; }
  }
  var noPlace = bestN <= 0;
  S.current = noPlace ? { typeId: typeId, fromRiver: fromRiver, noPlace: true } : { typeId: typeId, fromRiver: fromRiver };
  S.rot = noPlace ? 0 : bestRot;
  S.step = 'place';
  S.placed = null;
  S.opts = [];
  S.closedRoots = new Set();
}
/* v2.8.2: 사람이 「놓을 곳이 없어요 → 이 타일 버리고 다시 뽑기」 를 눌렀을 때 — 되돌리기 스냅샷을 남기고 타일 제거 → 새 타일 뽑기 */
function discardUnplaceable(){
  if (!S || S.screen !== 'game' || S.step !== 'place' || !S.current || !S.current.noPlace) return false;
  pushHistory();
  cgDiscardTile('');
  if (!S.riverDeck.length && !S.deck.length){ S.current = null; endGame(); return true; }
  drawNext();
  if (!S.current){ endGame(); return true; }
  updateAll();
  saveGame();
  return true;
}

/* ---------- 지형 연결 계산 ---------- */
function computeFeatures(board){
  var cells = new Map();
  board.forEach(function(v, k){
    var p = k.split(','), x = +p[0], y = +p[1];
    cells.set(k, { x:x, y:y, typeId:v.typeId, rot:v.rot, g: geom(v.typeId, v.rot) });
  });
  var parent = new Map();
  function add(id){ if (!parent.has(id)) parent.set(id, id); }
  function find(a){
    var r = a;
    while (parent.get(r) !== r) r = parent.get(r);
    while (parent.get(a) !== r){ var nx = parent.get(a); parent.set(a, r); a = nx; }
    return r;
  }
  function union(a, b){
    add(a); add(b);
    var ra = find(a), rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  }
  cells.forEach(function(c){
    c.g.cities.forEach(function(_, i){ add(nidCity(c.x, c.y, i)); });
    c.g.roads.forEach(function(_, i){ add(nidRoad(c.x, c.y, i)); });
    c.g.fields.forEach(function(_, i){ add(nidField(c.x, c.y, i)); });
    if (c.g.cloister) add(nidCloister(c.x, c.y));
  });
  cells.forEach(function(c){
    for (var d=0; d<4; d++){
      var nx = c.x + DX[d], ny = c.y + DY[d];
      var n = cells.get(nx + ',' + ny);
      if (!n) continue;
      var et = c.g.edges[d];
      if (et !== n.g.edges[OPP[d]]) continue;
      if (et === 'C'){
        union(nidCity(c.x, c.y, c.g.cityOfEdge[d]), nidCity(nx, ny, n.g.cityOfEdge[OPP[d]]));
      } else if (et === 'R'){
        union(nidRoad(c.x, c.y, c.g.roadOfEdge[d]), nidRoad(nx, ny, n.g.roadOfEdge[OPP[d]]));
        for (var s=0; s<2; s++){
          var a = c.g.fieldSlot['R' + d + ',' + s];
          var b = n.g.fieldSlot['R' + OPP[d] + ',' + (1 - s)];
          if (a !== undefined && b !== undefined) union(nidField(c.x, c.y, a), nidField(nx, ny, b));
        }
      } else if (et === 'F'){
        var fa = c.g.fieldSlot['F' + d], fb = n.g.fieldSlot['F' + OPP[d]];
        if (fa !== undefined && fb !== undefined) union(nidField(c.x, c.y, fa), nidField(nx, ny, fb));
      } else if (et === 'V'){
        /* 강은 들판을 가른다 — 강을 사이에 둔 반대편이 아니라, 같은 기슭(절반)끼리만 잇는다.
           강 타일끼리 변을 맞대면 강의 위쪽 기슭은 위쪽 기슭끼리, 아래쪽 기슭은 아래쪽 기슭끼리 이어진다. */
        for (var vs=0; vs<2; vs++){
          var va = c.g.fieldSlot['V' + d + ',' + vs];
          var vb = n.g.fieldSlot['V' + OPP[d] + ',' + (1 - vs)];
          if (va !== undefined && vb !== undefined) union(nidField(c.x, c.y, va), nidField(nx, ny, vb));
        }
      }
    }
  });

  var comps = { city:new Map(), road:new Map(), field:new Map(), cloister:new Map() };
  cells.forEach(function(c){
    c.g.cities.forEach(function(city, i){
      var id = nidCity(c.x, c.y, i), r = find(id);
      var comp = comps.city.get(r);
      if (!comp){ comp = { kind:'city', root:r, cells:new Set(), pennants:0, open:false, nodes:[], meeples:[] }; comps.city.set(r, comp); }
      comp.cells.add(c.x + ',' + c.y);
      comp.nodes.push(id);
      if (city.p) comp.pennants++;
      city.edges.forEach(function(e){
        var nb = cells.get((c.x + DX[e]) + ',' + (c.y + DY[e]));
        if (!nb || nb.g.edges[OPP[e]] !== 'C') comp.open = true;
      });
    });
    c.g.roads.forEach(function(rd, i){
      var id = nidRoad(c.x, c.y, i), r = find(id);
      var comp = comps.road.get(r);
      if (!comp){ comp = { kind:'road', root:r, cells:new Set(), open:false, nodes:[], meeples:[] }; comps.road.set(r, comp); }
      comp.cells.add(c.x + ',' + c.y);
      comp.nodes.push(id);
      rd.edges.forEach(function(e){
        var nb = cells.get((c.x + DX[e]) + ',' + (c.y + DY[e]));
        if (!nb || nb.g.edges[OPP[e]] !== 'R') comp.open = true;
      });
    });
    c.g.fields.forEach(function(f, i){
      var id = nidField(c.x, c.y, i), r = find(id);
      var comp = comps.field.get(r);
      if (!comp){ comp = { kind:'field', root:r, cells:new Set(), nodes:[], meeples:[], cityRoots:new Set() }; comps.field.set(r, comp); }
      comp.cells.add(c.x + ',' + c.y);
      comp.nodes.push(id);
      f.cities.forEach(function(ci){ comp.cityRoots.add(find(nidCity(c.x, c.y, ci))); });
    });
    if (c.g.cloister){
      var mid = nidCloister(c.x, c.y), filled = 0;
      for (var dx=-1; dx<=1; dx++) for (var dy=-1; dy<=1; dy++){
        if (!dx && !dy) continue;
        if (cells.has((c.x + dx) + ',' + (c.y + dy))) filled++;
      }
      comps.cloister.set(mid, { kind:'cloister', root:mid, x:c.x, y:c.y, filled:filled, complete: filled === 8, nodes:[mid], meeples:[] });
    }
  });
  // 미플 배치
  for (var mi=0; mi<S.meeples.length; mi++){
    var m = S.meeples[mi];
    var rr = find(m.node);
    var cp = comps[m.kind].get(rr);
    if (cp) cp.meeples.push(m);
  }
  return { cells:cells, comps:comps, find:find };
}

function majority(meeples){
  var cnt = {}, mx = 0;
  meeples.forEach(function(m){ cnt[m.p] = (cnt[m.p] || 0) + 1; if (cnt[m.p] > mx) mx = cnt[m.p]; });
  return Object.keys(cnt).filter(function(p){ return cnt[p] === mx; }).map(Number);
}
function colorName(p){ return COLORS[S.players[p].color].name; }
function playerName(p){ var pl = S.players[p]; return (pl && pl.name) ? pl.name : colorName(p); }
function removeMeeples(list){
  list.forEach(function(m){
    S.players[m.p].meeples++;
    var idx = S.meeples.indexOf(m);
    if (idx >= 0) S.meeples.splice(idx, 1);
  });
}
function scoreCompleted(){
  var F = computeFeatures(S.board);
  var events = [], closedRoots = new Set();
  function settle(kind, comp, pts, detail){
    if (!comp.meeples.length) return;
    var winners = majority(comp.meeples);
    winners.forEach(function(p){ S.players[p].score += pts; });
    removeMeeples(comp.meeples);
    closedRoots.add(comp.root);
    /* v2.8.1: AI 차례 강조용으로 완성된 영역의 root·nodes 도 함께 남긴다 */
    /* v2.8.2: 강조 테두리용 — 이 점수에 포함된 타일(칸) 목록 cells (칸 = 'x,y') */
    var scoreCells;
    if (kind === 'cloister'){
      scoreCells = [];
      for (var ddx=-1; ddx<=1; ddx++) for (var ddy=-1; ddy<=1; ddy++) scoreCells.push(key(comp.x + ddx, comp.y + ddy));
    } else {
      scoreCells = [];
      if (comp.cells) comp.cells.forEach(function(k){ scoreCells.push(k); });
    }
    events.push({ kind:kind, pts:pts, winners:winners, detail:detail || '', root:comp.root, nodes:comp.nodes.slice(), cells:scoreCells });
  }
  F.comps.city.forEach(function(c){
    if (!c.open) settle('city', c, c.cells.size * 2 + c.pennants * 2, '타일 ' + c.cells.size + '×2' + (c.pennants ? ' + 방패 ' + c.pennants + '×2' : ''));
  });
  F.comps.road.forEach(function(c){ if (!c.open) settle('road', c, c.cells.size, '타일 ' + c.cells.size); });
  F.comps.cloister.forEach(function(c){ if (c.complete) settle('cloister', c, 9, '주변 8칸 + 자기 1'); });
  return { F:F, events:events, closedRoots:closedRoots };
}
function eventText(ev){
  var who = ev.winners.map(playerName).join(' · ');
  var icon = ev.kind === 'city' ? '🏰' : ev.kind === 'road' ? '🛣️' : ev.kind === 'cloister' ? '⛪' : '🌾';
  var nm = ev.kind === 'city' ? '성 완성' : ev.kind === 'road' ? '길 완성' : ev.kind === 'cloister' ? '수도원 완성' : '농부 점수';
  return icon + ' ' + who + ' ' + nm + ' +' + ev.pts + '점' + (ev.detail ? ' (' + ev.detail + ')' : '');
}

function meepleOptions(){
  var x = S.placed.x, y = S.placed.y;
  var t = S.board.get(key(x, y));
  var g = geom(t.typeId, t.rot);
  var F2 = computeFeatures(S.board);
  var opts = [];
  var closed = S.closedRoots;
  var seen = {};   // 같은 연결 지형(돌아서 이어진 경우 등)은 한 번만
  function fresh(kind, r){ var k = kind + '|' + r; if (seen[k]) return false; seen[k] = true; return true; }
  g.cities.forEach(function(c, i){
    var n = nidCity(x, y, i), r = F2.find(n), comp = F2.comps.city.get(r);
    if (comp && !comp.meeples.length && !closed.has(r) && fresh('city', r)) opts.push({ kind:'city', node:n, label:'성에 기사 놓기', a:c.a });
  });
  g.roads.forEach(function(c, i){
    var n = nidRoad(x, y, i), r = F2.find(n), comp = F2.comps.road.get(r);
    if (comp && !comp.meeples.length && !closed.has(r) && fresh('road', r)) opts.push({ kind:'road', node:n, label:'길에 강도 놓기', a:c.a });
  });
  if (g.cloister){
    var n = nidCloister(x, y), comp = F2.comps.cloister.get(n);
    if (comp && !comp.meeples.length && !closed.has(n)) opts.push({ kind:'cloister', node:n, label:'수도원에 수도승 놓기', a:g.cloister.a });
  }
  if (S.farmersOn){
    g.fields.forEach(function(f, i){
      var n = nidField(x, y, i), r = F2.find(n), comp = F2.comps.field.get(r);
      /* 연결된 들판(강 같은 기슭을 따라 이어진 들판 포함) 어디에라도 미플이 있으면 놓을 수 없다 */
      if (comp && !comp.meeples.length && !closed.has(r) && fresh('field', r)) opts.push({ kind:'field', node:n, label:'들판에 농부 눕히기 (게임 끝에 점수)', a:f.a });
    });
  }
  return opts;
}

/* =========================================================
   4b. 되돌리기 스냅샷 (배치 전 취소 · 모든 상황 ↩ 되돌리기)
   ========================================================= */
function cloneData(o){ return JSON.parse(JSON.stringify(o)); }
function snapshotState(){
  if (!S) return null;
  return cloneData({
    board: Array.from(S.board.entries()),
    deck: S.deck, riverDeck: S.riverDeck,
    riverTip: S.riverTip, lastRiverTurn: S.lastRiverTurn,
    players: S.players, cur: S.cur, meeples: S.meeples,
    closedRoots: Array.from(S.closedRoots), log: S.log,
    lastPlaced: S.lastPlaced, placed: S.placed, step: S.step,
    current: S.current, rot: S.rot, riverOn: S.riverOn, farmersOn: S.farmersOn,
    vsAI: !!S.vsAI, aiLevel: S.aiLevel || 'normal', aiResult: S.aiResult ? cloneData(S.aiResult) : null,
    finalMeeples: S.finalMeeples || null, finalFarmers: S.finalFarmers || null
  });
}
function pushHistory(){
  if (!S || S.screen !== 'game') return;
  var sn = snapshotState();
  if (!sn) return;
  history.push(sn);
  if (history.length > HISTORY_MAX) history.shift();
}
function restoreState(sn){
  var curHints = (S && S.players) ? S.players.map(function(p){ return p.hint; }) : null;
  S.board = new Map(sn.board);
  S.deck = sn.deck.slice(); S.riverDeck = sn.riverDeck.slice();
  S.riverTip = sn.riverTip ? Object.assign({}, sn.riverTip) : null;
  S.lastRiverTurn = sn.lastRiverTurn;
  S.players = sn.players.map(function(p){ return Object.assign({}, p); });
  /* v2.8.3: 자리 힌트는 화면 표시 설정 — 되돌리기로 예전 값으로 거꾸로 돌아가지 않게 지금 설정을 유지 */
  if (curHints && curHints.length === S.players.length) S.players.forEach(function(p, i){ p.hint = curHints[i]; });
  S.cur = sn.cur;
  S.meeples = sn.meeples.map(function(m){ return Object.assign({}, m); });
  S.closedRoots = new Set(sn.closedRoots);
  S.log = sn.log.slice();
  S.lastPlaced = sn.lastPlaced ? Object.assign({}, sn.lastPlaced) : null;
  S.placed = sn.placed ? Object.assign({}, sn.placed) : null;
  S.step = sn.step;
  S.current = sn.current ? Object.assign({}, sn.current) : null;
  S.rot = sn.rot;
  S.riverOn = sn.riverOn; S.farmersOn = sn.farmersOn;
  S.vsAI = !!sn.vsAI; S.aiLevel = sn.aiLevel || 'normal';
  S.aiResult = sn.aiResult ? cloneData(sn.aiResult) : null;
  S.finalMeeples = sn.finalMeeples ? cloneData(sn.finalMeeples) : null;
  S.finalFarmers = Array.isArray(sn.finalFarmers) ? cloneData(sn.finalFarmers) : null;
  S.screen = 'game'; S.over = null; S.finalEvents = [];
  S.dragMoved = false;
  S.opts = (S.step === 'meeple' && S.placed) ? meepleOptions() : [];
}
/* =========================================================
   4c. 진행 중 게임 자동 저장 · 복원 (localStorage cg_save_v1)
   - 타일 배치 · 미플 배치/건너뛰기 · 되돌리기 · 회전 · 종료 등 상태가 바뀔 때마다 저장
   - mount() 시 진행 중('game') 또는 종료('over') 게임이 있으면 설정 화면 대신 바로 그 화면 복원
   - 헤더·종료 화면의 「새 게임」을 눌렀을 때만 지우고 설정 화면으로 돌아간다
   ========================================================= */
var SAVE_KEY = 'cg_save_v1';
var SAVE_HIST_MAX = 60;
function serializeGame(){
  if (!S || (S.screen !== 'game' && S.screen !== 'over')) return null;
  var sn = snapshotState();
  if (!sn) return null;
  sn.screen = S.screen;
  sn.view = S.view ? { tx:S.view.tx, ty:S.view.ty, scale:S.view.scale } : { tx:0, ty:0, scale:1 };
  sn.over = S.over ? cloneData(S.over) : null;
  sn.finalEvents = cloneData(S.finalEvents || []);
  return sn;
}
function saveGame(){
  if (!S) return;
  if (S.screen !== 'game' && S.screen !== 'over') return;
  try {
    var sn = serializeGame();
    if (!sn) return;
    /* v2.8.3: 플레이어별 자리 힌트 상태를 prefs 에 맞춰 두고 저장한다 */
    if (!Array.isArray(prefs.hints)) prefs.hints = [true,true,true,true,true];
    if (S.players) S.players.forEach(function(p, i){ if (typeof p.hint === 'boolean') prefs.hints[i] = p.hint; });
    var payload = {
      v: 1, savedAt: Date.now(),
      prefs: { n:prefs.n, colors:prefs.colors.slice(), river:!!prefs.river, farmers:!!prefs.farmers, names:(prefs.names || []).slice(), vsAI:!!prefs.vsAI, aiLevel:prefs.aiLevel || 'normal', hints:(prefs.hints || []).slice() },
      S: sn, history: history.slice(-SAVE_HIST_MAX)
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(payload)); }
    catch (eQuota) { payload.history = []; localStorage.setItem(SAVE_KEY, JSON.stringify(payload)); }
  } catch (e) { }
}
function clearSavedGame(){ try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
function loadSavedGame(){
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    var data = JSON.parse(raw);
    var sn = data && data.S;
    if (!sn || (sn.screen !== 'game' && sn.screen !== 'over')) return null;
    if (!Array.isArray(sn.board) || !sn.board.length) return null;
    if (!Array.isArray(sn.players) || !sn.players.length) return null;
    return data;
  } catch (e) { return null; }
}
function resumeSavedGame(){
  var data = loadSavedGame();
  if (!data) return false;
  var sn = data.S;
  try {
    if (data.prefs && typeof data.prefs === 'object'){
      if (typeof data.prefs.n === 'number' && data.prefs.n >= 2 && data.prefs.n <= 5) prefs.n = data.prefs.n;
      if (Array.isArray(data.prefs.colors)) prefs.colors = data.prefs.colors.slice();
      if (Array.isArray(data.prefs.names)) prefs.names = data.prefs.names.slice();
      if (typeof data.prefs.river === 'boolean') prefs.river = data.prefs.river;
      if (typeof data.prefs.farmers === 'boolean') prefs.farmers = data.prefs.farmers;
      if (typeof data.prefs.vsAI === 'boolean') prefs.vsAI = data.prefs.vsAI;
      if (CG_AI_LV[data.prefs.aiLevel]) prefs.aiLevel = data.prefs.aiLevel;
      if (Array.isArray(data.prefs.hints)) prefs.hints = data.prefs.hints.slice();   /* v2.8.3: 플레이어별 자리 힌트 */
      ensurePrefsColors();
    }
    S = { screen:'game', riverOn: !!sn.riverOn, farmersOn: sn.farmersOn !== false };
    restoreState(sn);
    /* v2.8.3: 예전 저장(힌트 값 없음)은 기본 ON 으로 채운다 */
    if (S.players) S.players.forEach(function(p, i){ if (typeof p.hint !== 'boolean') p.hint = !(prefs.hints && prefs.hints[i] === false); });
    history = Array.isArray(data.history) ? data.history.slice(-HISTORY_MAX) : [];
    var vw = (sn.view && isFinite(sn.view.tx) && isFinite(sn.view.ty) && isFinite(sn.view.scale) && sn.view.scale > 0) ? sn.view : null;
    S.view = vw ? { tx:vw.tx, ty:vw.ty, scale:vw.scale } : { tx:0, ty:0, scale:1 };
    if (sn.screen === 'over' && sn.over){
      S.screen = 'over';
      S.over = sn.over;
      S.finalEvents = Array.isArray(sn.finalEvents) ? sn.finalEvents : [];
      renderOver();
    } else {
      S.screen = 'game';
      renderGame();
      if (vw && (vw.tx || vw.ty || vw.scale !== 1)){ keepView(); cgRecenterIfHidden(); }   /* v2.8.7: 직전 배치 타일이 보드 밖이면 가운데로 */
      else requestAnimationFrame(function(){ autoFit(); cgRecenterIfHidden(); });
      /* v2.8 — AI 차례의 타일 놓기 단계에서 저장됐다면 AI가 이어 간다 */
      if (isAISeat(S.cur) && S.step === 'place' && S.current) aiPlayTurn();
    }
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}
function canUndo(){ return !!(S && history.length); }
function undo(){
  if (!S || !history.length) return false;
  var wasOver = (S.screen === 'over');
  var sn = history.pop();
  restoreState(sn);
  if (wasOver || !ui.plane) {
    renderGame();
    updateAll();
    /* v2.8 — AI 차례 직전 상태로 돌아갔으면 AI가 다시 둔다 */
    if (isAISeat(S.cur) && S.step === 'place' && S.current) { aiPlayTurn(); return true; }
  } else if (isAISeat(S.cur) && S.step === 'place' && S.current) {
    aiPlayTurn();
    return true;
  } else {
    /* v2.1: 되돌리기·타일 배치 후에도 현재 카메라 팬/줌 중심 유지 (autoFit으로 시점이 튀지 않음) */
    updateAll();
  }
  saveGame();
  return true;
}

function placeTile(x, y){
  if (!S || S.screen !== 'game' || S.step !== 'place' || !S.current) return;
  var typeId = S.current.typeId, rot = S.rot;
  if (legalCells(typeId, rot).indexOf(key(x, y)) < 0) return;
  pushHistory();
  S.board.set(key(x, y), { typeId: typeId, rot: rot });
  S.lastPlaced = { x:x, y:y };
  if (TILE[typeId].river && S.riverTip){
    var rt = riverTurnInfo(typeId, rot, S.riverTip.inDir);
    S.lastRiverTurn = rt ? rt.turn : 0;
    if (rt && rt.out !== null){
      S.riverTip = { x: x + DX[rt.out], y: y + DY[rt.out], edge: OPP[rt.out], inDir: rt.out };
    } else {
      S.riverTip = null;
    }
  }
  /* v2.8.1 공식 순서: ① 타일 놓기 → ② 미플 놓기 → ③ 점수 계산·미플 회수.
     예전에는 여기서 scoreCompleted() 를 먼저 불러 회수한 미플을 같은 턴에 다시 놓을 수 있었다.
     이제 점수 계산·회수는 ②를 마친 beginTurnEnd() 에서만 한다. */
  S.placed = { x:x, y:y, typeId:typeId, rot:rot };
  S.step = 'meeple';
  S.opts = meepleOptions();
  if (S.players[S.cur].meeples <= 0 || !S.opts.length){
    if (S.players[S.cur].meeples <= 0) S.log.unshift('미플이 없어서 ' + playerName(S.cur) + '는 건너뛰어요');
    /* v2.6: 미플을 놓을 자리가 없어도 자동으로 넘기지 않고 「차례 넘기기 ➜」를 누를 때까지 기다린다 */
    beginTurnEnd();
    return;
  }
  updateAll();
  keepView();
  fitNow();      // v2.2: 새 타일과 마커가 가장자리·확대 버튼에 잘리지 않게 시점을 최소한만 민다
  saveGame();
}
function placeMeeple(node){
  if (!S || S.step !== 'meeple') return;
  if (S.players[S.cur].meeples <= 0) return;
  var opt = null;
  for (var i=0; i<S.opts.length; i++) if (S.opts[i].node === node) opt = S.opts[i];
  if (!opt) return;
  pushHistory();
  S.players[S.cur].meeples--;
  S.meeples.push({ p:S.cur, kind:opt.kind, node:opt.node, x:S.placed.x, y:S.placed.y, a:opt.a });
  /* v2.8.1: ② 미플 놓기 뒤 ③ 점수 계산·회수는 beginTurnEnd() 에서 (빈 완성 지형에 놓은 미플도 여기서 점수를 받고 바로 돌아온다) */
  beginTurnEnd();
}
function skipMeeple(){ if (S && S.step === 'meeple'){ pushHistory(); beginTurnEnd(); } }

/* v2.6: 수동 차례 넘기기 — 타일 놓기·미플 놓기/건너뛰기(점수 계산 포함)를 마치면 'end' 단계에서 기다린다.
   하단 바의 「차례 넘기기 ➜」 버튼을 사용자가 누를 때 nextTurn()이 다음 플레이어로 넘긴다.
   (차례 넘기기는 따로 history에 쌓지 않으므로, 넘긴 뒤 ↩ 되돌리기 = 방금 전 미플 놓기 전 그 플레이어 차례로 복귀) */
function beginTurnEnd(){
  if (!S || S.screen !== 'game') return;
  /* v2.8.1: ③ 점수 계산·미플 회수 — ① 타일(placeTile) · ② 미플(placeMeeple/건너뛰기)를 마친 뒤 여기서 한 번만 계산한다.
     - 이번 턴에 회수된 미플은 다음 차례부터 다시 쓴다(같은 턴에 재사용 불가).
     - 이번 턴에 완성됐는데 미플이 없던 지형에 ②에서 미플을 놓았으면 여기서 바로 점수를 받고 회수된다. */
  var evs = [];
  if (S.step === 'meeple'){
    var res = scoreCompleted();
    S.closedRoots = res.closedRoots;
    evs = res.events;
    res.events.forEach(function(ev){
      if (ev.kind === 'field') return;
      S.log.unshift(eventText(ev));
    });
  }
  S.turnEvents = evs;              /* 이번 턴(③)에 완성된 지형 — AI 차례 강조용 */
  S.step = 'end';
  S.opts = [];
  updateAll();
  keepView();
  fitNow();
  saveGame();
}
function nextTurn(){
  if (!S || S.screen !== 'game' || S.step !== 'end') return;
  finishTurn();
}

function finishTurn(){
  S.step = 'place';
  S.placed = null;
  S.opts = [];
  S.closedRoots = new Set();
  S.turnEvents = null;
  S.aiResult = null;                  /* v2.8 — 지난 차례의 AI 결과 강조 지우기 */
  if (!S.riverDeck.length && !S.deck.length){ endGame(); return; }
  S.cur = (S.cur + 1) % S.players.length;
  drawNext();
  if (!S.current){ endGame(); return; }
  if (isAISeat(S.cur)){ aiPlayTurn(); return; }   /* v2.8 — AI 차례는 자동으로 두고 결과를 보여 준 뒤 「차례 넘기기 ➜」 대기 */
  updateAll();
  keepView();
  cgCenterOnLastPlaced(true);   /* v2.8.7: 앞선 플레이어가 방금 놓은 타일이 보드 가운데로 자동 이동 */
  saveGame();
}

/* v2.1: 현재 카메라 팬/줌 중심 유지 — 새 타일을 놓거나 차례가 넘어가도 시점을 다시 맞추지 않는다.
   (필요할 때만 오른쪽 아래 ⤢ 전체 보기 버튼으로 자동 맞춤) */
function keepView(){
  if (!S || !ui.plane) return;
  applyView();
}

/* ---------- 게임 종료 · 최종 점수 ---------- */
/* v2.4: 농부가 있는 들판별 점수 요약 (종료 화면 '농부 점수 확인'용)
   { root, nodes[필드 칸 id], winners[다수결], farmers[{p,node}], cities[{root,nodes}], pts } */
function buildFinalFarmers(F, completeCities){
  var out = [];
  F.comps.field.forEach(function(f){
    if (!f.meeples.length) return;
    var cities = [];
    f.cityRoots.forEach(function(r){
      if (!completeCities.has(r)) return;
      var cc = F.comps.city.get(r);
      if (cc) cities.push({ root: r, nodes: cc.nodes.slice() });
    });
    out.push({
      root: f.root,
      nodes: f.nodes.slice(),
      winners: majority(f.meeples),
      farmers: f.meeples.map(function(m){ return { p: m.p, node: m.node }; }),
      cities: cities,
      pts: cities.length * 3
    });
  });
  return out;
}
function ensureFinalFarmers(){
  if (!S || !S.farmersOn) return [];
  if (Array.isArray(S.finalFarmers)) return S.finalFarmers;
  /* 이전 저장에 농부 데이터가 없을 때: 보드 + 종료 시점 미플로 다시 계산 */
  var fm = S.finalMeeples || [];
  if (!fm.length){ S.finalFarmers = []; return S.finalFarmers; }
  var keep = S.meeples;
  try {
    S.meeples = cloneData(fm);
    var F = computeFeatures(S.board);
    var complete = new Set();
    F.comps.city.forEach(function(c){ if (!c.open) complete.add(c.root); });
    S.finalFarmers = buildFinalFarmers(F, complete);
  } catch (e) { S.finalFarmers = []; }
  S.meeples = keep;
  return S.finalFarmers;
}

function endGame(){
  var F = computeFeatures(S.board);
  /* v2.4: 종료 시점 보드에 남아 있던 미완성 미플(강도·기사·수도승)과 농부를 그대로 보존.
     플레이 중 완성되어 이미 치워진 미플은 S.meeples에 없으므로 여기에도 없다. */
  S.finalMeeples = cloneData(S.meeples);
  var events = [];
  var scored = [];   // 각 플레이어 추가 점수
  for (var i=0;i<S.players.length;i++) scored.push({ city:0, road:0, cloister:0, field:0, cities:[] });
  function settleFinal(kind, comp, pts, detail, extra){
    if (!pts) return;
    var winners = majority(comp.meeples);
    winners.forEach(function(p){ scored[p][kind] += pts; });
    removeMeeples(comp.meeples);
    events.push({ kind:kind, pts:pts, winners:winners, detail:detail || '' });
  }
  F.comps.city.forEach(function(c){
    if (c.open && c.meeples.length) settleFinal('city', c, c.cells.size + c.pennants, '미완성 성 타일 ' + c.cells.size + (c.pennants ? ' + 방패 ' + c.pennants : ''));
  });
  F.comps.road.forEach(function(c){
    if (c.open && c.meeples.length) settleFinal('road', c, c.cells.size, '미완성 길 타일 ' + c.cells.size);
  });
  F.comps.cloister.forEach(function(c){
    if (!c.complete && c.meeples.length) settleFinal('cloister', c, 1 + c.filled, '수도원 자기 1 + 주변 ' + c.filled);
  });
  var completeCities = new Set();
  F.comps.city.forEach(function(c){ if (!c.open) completeCities.add(c.root); });
  S.finalFarmers = S.farmersOn ? buildFinalFarmers(F, completeCities) : [];
  if (S.farmersOn) F.comps.field.forEach(function(f){
    if (!f.meeples.length) return;
    var cnt = 0;
    f.cityRoots.forEach(function(r){ if (completeCities.has(r)) cnt++; });
    if (!cnt) return;
    settleFinal('field', f, cnt * 3, '완성된 성 ' + cnt + '개 × 3');
  });
  S.finalEvents = events;
  var ranking = S.players.map(function(pl, idx){
    var add = scored[idx];
    var total = pl.score + add.city + add.road + add.cloister + add.field;
    return { idx:idx, color:pl.color, name:pl.name, base:pl.score, add:add, total:total };
  }).sort(function(a,b){ return b.total - a.total; });
  /* v2.8.7: 동점은 같은 순위 (1+ 나보다 점수가 높은 사람 수) — 공동 1위는 둘 다 🥇 1위 */
  ranking.forEach(function(r){ r.rank = 1 + ranking.filter(function(x){ return x.total > r.total; }).length; });
  var top = ranking[0] ? ranking[0].total : 0;
  S.over = { ranking:ranking, winners: ranking.filter(function(r){ return r.total === top; }).map(function(r){ return r.idx; }) };
  S.screen = 'over';
  renderOver();
  saveGame();
}

/* ---------- 드로잉 타일 확인용 헬퍼 ---------- */
function featureKindName(kind){
  return kind === 'city' ? '기사' : kind === 'road' ? '강도' : kind === 'cloister' ? '수도승' : '농부';
}

/* =========================================================
   4d. v2.8 — 오프라인 AI (순수 JS 휴리스틱 · 외부 호출 0)
   - AI가 뽑은 타일의 모든 합법 (x, y, 회전) + 합법 미플 놓기(또는 안 놓기)를 평가해 배치
   - 쉬움: 완성 보너스 가볍게 + 상위 후보 랜덤 · 보통: 즉시 완성 우선 + 미플 효율
     어려움: 합승·방해 견제(oppW), 들판 농부 가치(fieldW), 남은 미플 관리(meepleUnit)
   - 결과는 보드·미플 강조 + 한 줄 요약 후 「차례 넘기기 ➜」 대기
   ========================================================= */
function cgGeomSig(g){
  return g.edges.join('') + '|' +
    g.cities.map(function(c){ return c.edges.slice().sort().join('') + (c.p ? 'p' : ''); }).join(';') + '|' +
    g.roads.map(function(r){ return r.edges.slice().sort().join(''); }).join(';') + '|' +
    (g.cloister ? 'M' : '') + '|' + (g.river ? g.river.join(',') : '');
}
function cgOpenEdges(kind, comp, F){
  var open = 0, ch = kind === 'city' ? 'C' : 'R';
  for (var i = 0; i < comp.nodes.length; i++){
    var parts = comp.nodes[i].slice(1).split(',');
    var x = +parts[0], y = +parts[1], idx = +parts[2];
    var cell = F.cells.get(x + ',' + y); if (!cell) continue;
    var list = (kind === 'city' ? cell.g.cities[idx] : cell.g.roads[idx]).edges;
    for (var k = 0; k < list.length; k++){
      var e = list[k], nb = F.cells.get((x + DX[e]) + ',' + (y + DY[e]));
      if (!nb || nb.g.edges[OPP[e]] !== ch) open++;
    }
  }
  return open;
}
/* 보드의 모든 연결 지형(성·길·수도원·들판)에 현재 미플 수와 잠재 가치를 붙여 목록으로 */
function cgBuildItems(F, aiIdx, oppIdx, lv){
  var items = [], cityInfo = {};
  F.comps.city.forEach(function(c){
    var size = c.cells.size, ptsFull = size * 2 + c.pennants * 2;
    var openE = c.open ? cgOpenEdges('city', c, F) : 0;
    var lik = c.open ? lv.cityP / (1 + 0.7 * openE) : 1;
    var it = { kind:'city', root:c.root, complete:!c.open, pts:ptsFull, est:ptsFull * lik, aiN:0, oppN:0 };
    c.meeples.forEach(function(m){ if (m.p === aiIdx) it.aiN++; else if (m.p === oppIdx) it.oppN++; });
    items.push(it); cityInfo[c.root] = { complete:!c.open, lik:lik };
  });
  F.comps.road.forEach(function(c){
    var size = c.cells.size, openE = c.open ? cgOpenEdges('road', c, F) : 0;
    var lik = c.open ? lv.roadP / (1 + 0.5 * openE) : 1;
    var it = { kind:'road', root:c.root, complete:!c.open, pts:size, est:size * lik, aiN:0, oppN:0 };
    c.meeples.forEach(function(m){ if (m.p === aiIdx) it.aiN++; else if (m.p === oppIdx) it.oppN++; });
    items.push(it);
  });
  F.comps.cloister.forEach(function(c){
    var it = { kind:'cloister', root:c.root, complete:c.complete, pts:9, est:(c.complete ? 9 : ((c.filled + 1) + 0.45 * (8 - c.filled)) * lv.cloisterW), aiN:0, oppN:0 };
    c.meeples.forEach(function(m){ if (m.p === aiIdx) it.aiN++; else if (m.p === oppIdx) it.oppN++; });
    items.push(it);
  });
  if (S.farmersOn){
    F.comps.field.forEach(function(c){
      var fpts = 0;
      c.cityRoots.forEach(function(r){
        var ci = cityInfo[r]; if (!ci) return;
        fpts += ci.complete ? 3 : 3 * ci.lik * 0.6;
      });
      var it = { kind:'field', root:c.root, complete:false, pts:0, est:fpts, fieldPts:fpts, aiN:0, oppN:0 };
      c.meeples.forEach(function(m){ if (m.p === aiIdx) it.aiN++; else if (m.p === oppIdx) it.oppN++; });
      items.push(it);
    });
  }
  return items;
}
/* AI 관점 가치: 완성/잠재 점수 + 상대 잠재점 감점(견제) + 남은 미플 가치 */
function cgEvalItems(items, extraRoot, lv, curMeepAI, curMeepOpp){
  var val = 0, gainAI = 0, gainOpp = 0, retiredAI = 0, retiredOpp = 0;
  for (var i = 0; i < items.length; i++){
    var it = items[i];
    var aiN = it.aiN + (extraRoot && it.root === extraRoot ? 1 : 0);
    var oppN = it.oppN;
    if (it.kind === 'field'){
      if (!it.fieldPts) continue;
      if (aiN > 0 && aiN >= oppN) val += it.fieldPts * lv.fieldW;
      if (oppN > 0 && oppN >= aiN) val -= it.fieldPts * lv.fieldW * lv.oppW;
      continue;
    }
    var pts = it.complete ? it.pts : it.est;
    if (aiN > 0 && aiN >= oppN){ val += pts; if (it.complete) gainAI += it.pts; }
    if (oppN > 0 && oppN >= aiN){ val -= pts * lv.oppW; if (it.complete) gainOpp += it.pts; }
    if (it.complete){ retiredAI += aiN; retiredOpp += oppN; }
  }
  var aiAfter = curMeepAI - (extraRoot ? 1 : 0) + retiredAI;
  var oppAfter = curMeepOpp + retiredOpp;
  val += aiAfter * lv.meepleUnit - oppAfter * lv.meepleUnit * lv.oppW;
  return { val:val, gainAI:gainAI, gainOpp:gainOpp };
}
/* 방금 놓은 타일 위에서 합법적인 미플 자리들 (meepleOptions()와 같은 규칙) */
function cgMeepleOptionsAt(typeId, rot, x, y, F, aiIdx){
  var g = geom(typeId, rot), opts = [];
  if (S.players[aiIdx].meeples <= 0) return opts;
  var closed = {};
  F.comps.city.forEach(function(c){ if (!c.open && c.meeples.length) closed[c.root] = 1; });
  F.comps.road.forEach(function(c){ if (!c.open && c.meeples.length) closed[c.root] = 1; });
  F.comps.cloister.forEach(function(c){ if (c.complete && c.meeples.length) closed[c.root] = 1; });
  var seen = {};
  function fresh(kind, r){ var k = kind + '|' + r; if (seen[k]) return false; seen[k] = true; return true; }
  g.cities.forEach(function(c, i){
    var n = nidCity(x, y, i), r = F.find(n), comp = F.comps.city.get(r);
    if (comp && !comp.meeples.length && !closed[r] && fresh('city', r)) opts.push({ kind:'city', node:n, root:r, a:c.a });
  });
  g.roads.forEach(function(c, i){
    var n = nidRoad(x, y, i), r = F.find(n), comp = F.comps.road.get(r);
    if (comp && !comp.meeples.length && !closed[r] && fresh('road', r)) opts.push({ kind:'road', node:n, root:r, a:c.a });
  });
  if (g.cloister){
    var n = nidCloister(x, y), comp = F.comps.cloister.get(n);
    if (comp && !comp.meeples.length && !closed[n]) opts.push({ kind:'cloister', node:n, root:n, a:g.cloister.a });
  }
  if (S.farmersOn){
    g.fields.forEach(function(f, i){
      var n = nidField(x, y, i), r = F.find(n), comp = F.comps.field.get(r);
      if (comp && !comp.meeples.length && !closed[r] && fresh('field', r)) opts.push({ kind:'field', node:n, root:r, a:f.a });
    });
  }
  return opts;
}
function cgAiSummary(plan){
  var KO = { city:'성', road:'길', cloister:'수도원', field:'들판' };
  var ROLE = { city:'기사', road:'강도', cloister:'수도승', field:'농부' };
  var nm = TILE_NAME[plan.typeId] ? '‘' + TILE_NAME[plan.typeId] + '’ 타일' : '타일';
  var s = 'AI가 (' + plan.x + ',' + plan.y + ')에 ' + nm + ' 놓고 ';
  if (plan.meeple){
    if (plan.meeple.kind === 'field') s += '들판에 농부를 눕혔어요';
    else s += KO[plan.meeple.kind] + '에 ' + ROLE[plan.meeple.kind] + '를 배치했어요';
  } else s += '미플은 놓지 않았어요';
  if (plan.gainAI > 0) s += ' +' + plan.gainAI + '점';
  if (plan.gainOpp > 0) s += ' · 상대 +' + plan.gainOpp + '점';
  return s;
}
function cgAiChoosePlan(typeId, levelKey){
  var lv = CG_AI_LV[levelKey] || CG_AI_LV.normal;
  var aiIdx = S.cur, oppIdx = (aiIdx === 0) ? 1 : 0;
  var curMeepAI = S.players[aiIdx].meeples;
  var curMeepOpp = S.players[oppIdx] ? S.players[oppIdx].meeples : 0;
  var withMeeples = (curMeepAI > 0);
  var cands = [], seenSig = {};
  for (var rot = 0; rot < 4; rot++){
    var g = geom(typeId, rot);
    var sig = cgGeomSig(g);
    if (seenSig[sig]) continue;
    seenSig[sig] = 1;
    var cells = legalCells(typeId, rot);
    for (var ci = 0; ci < cells.length; ci++){
      var p = cells[ci].split(',');
      cands.push({ rot:rot, x:+p[0], y:+p[1] });
    }
  }
  if (!cands.length) return null;
  for (var i = 0; i < cands.length; i++){
    var c = cands[i], k = key(c.x, c.y);
    S.board.set(k, { typeId:typeId, rot:c.rot });
    var F = computeFeatures(S.board);
    S.board.delete(k);
    var items = cgBuildItems(F, aiIdx, oppIdx, lv);
    var base = cgEvalItems(items, null, lv, curMeepAI, curMeepOpp);
    c.best = { opt:null, val:base.val, gainAI:base.gainAI, gainOpp:base.gainOpp };
    if (withMeeples){
      var opts = cgMeepleOptionsAt(typeId, c.rot, c.x, c.y, F, aiIdx);
      for (var oi = 0; oi < opts.length; oi++){
        var ev = cgEvalItems(items, opts[oi].root, lv, curMeepAI, curMeepOpp);
        if (ev.val > c.best.val) c.best = { opt:opts[oi], val:ev.val, gainAI:ev.gainAI, gainOpp:ev.gainOpp };
      }
    }
    c.jval = c.best.val + (lv.noise ? (Math.random() * 2 - 1) * lv.noise : 0);
  }
  cands.sort(function(a, b){ return b.jval - a.jval; });
  var pick;
  if (lv.topK > 1){
    var topK = Math.min(lv.topK, cands.length);
    pick = cands[Math.floor(Math.random() * topK)];
  } else pick = cands[0];
  var plan = { x:pick.x, y:pick.y, rot:pick.rot, typeId:typeId, meeple:pick.best.opt, gainAI:pick.best.gainAI, gainOpp:pick.best.gainOpp };
  plan.summary = cgAiSummary(plan);
  return plan;
}
/* AI 차례 실행: 타일 배치 → 미플 배치(또는 건너뛰기) → 'end'에서 결과 강조·요약 후 「차례 넘기기 ➜」 대기 */
function aiPlayTurn(){
  if (!S || S.screen !== 'game' || !isAISeat(S.cur) || !S.current) return;
  var level = S.aiLevel || 'normal';
  var dropped = [], guard = 0;
  while (guard++ < 200){
    var typeId = S.current.typeId;
    /* v2.8.2 공식 규칙: AI도 놓을 수 없는 타일(어느 위치·회전에도 0곳)은 상자에 넣고 로그를 남긴 뒤 새 타일을 뽑아 진행 */
    var plan = (S.current.noPlace || !cgTilePlaceableInAnyRot(typeId)) ? null : cgAiChoosePlan(typeId, level);
    if (!plan){
      dropped.push(cgDiscardTile('AI · ') || (TILE_NAME[typeId] || typeId));
      if (!S.riverDeck.length && !S.deck.length){ S.current = null; endGame(); return; }
      drawNext();
      if (!S.current){ endGame(); return; }
      continue;
    }
    S.rot = plan.rot;
    placeTile(plan.x, plan.y);
    var placedMeeple = null;
    if (S.step === 'meeple'){
      if (plan.meeple && S.opts && S.opts.some(function(o){ return o.node === plan.meeple.node; })){ placedMeeple = plan.meeple; placeMeeple(plan.meeple.node); }
      else skipMeeple();
    }
    /* v2.8.1: AI가 건드린 영역 강조용 — 방금 놓은 타일(x,y) · 미플(node) · 완성 영역(events) · 점수 칸(winners) */
    var evs = (S.turnEvents || []).filter(function(ev){ return ev.kind !== 'field'; });
    var summary = (dropped.length ? '놓을 수 없는 타일(' + dropped.join(', ') + ')은 상자에 넣고 새 타일로 진행했어요 · ' : '') + plan.summary;
    S.aiResult = { x:plan.x, y:plan.y, rot:plan.rot, typeId:typeId, kind:placedMeeple ? placedMeeple.kind : null, node:placedMeeple ? placedMeeple.node : null,
                   meeplePlaced: !!placedMeeple,
                   gainAI:plan.gainAI, gainOpp:plan.gainOpp, summary:summary, level:level, events:evs };
    updateAll();
    keepView();
    fitNow();
    cgCenterOnLastPlaced(true);   /* v2.8.7: AI가 놓은 타일도 보드 가운데로 자동 이동 */
    saveGame();
    return;
  }
  /* 200장을 넘겨 계속 놓을 수 없는 비정상 상태 — 예전처럼 차례를 넘긴다 */
  S.aiResult = { x:null, y:null, node:null, kind:null, gainAI:0, gainOpp:0, summary:'AI가 놓을 수 있는 자리가 없어 차례를 넘겨요', events:[] };
  beginTurnEnd();
}
/* 자가 대전(검증용 — 화면의 게임 UI를 빌려 순수 로직으로 한 판 진행) */
function cgAiSelfPlay(l0, l1, maxTurns){
  var sp = { river:prefs.river, farmers:prefs.farmers, vsAI:prefs.vsAI, aiLevel:prefs.aiLevel, n:prefs.n };
  prefs.vsAI = false; prefs.n = 2;
  buildGameState(false, l0);
  S.vsAI = false;
  drawNext();
  renderGame();
  var levels = [l0, l1], turns = 0, guard = 0;
  while (S.screen === 'game' && guard++ < 300 && turns < (maxTurns || 200)){
    S.aiLevel = levels[S.cur] || 'normal';
    if (!S.current) break;
    if (S.current.noPlace){   /* v2.8.2: 놓을 수 없는 타일은 버리고 새로 뽑는다 */
      cgDiscardTile('');
      if (!S.riverDeck.length && !S.deck.length){ S.current = null; endGame(); break; }
      drawNext();
      continue;
    }
    var plan = cgAiChoosePlan(S.current.typeId, S.aiLevel);
    if (plan){
      S.rot = plan.rot;
      placeTile(plan.x, plan.y);
      if (S.step === 'meeple'){
        if (plan.meeple && S.opts && S.opts.some(function(o){ return o.node === plan.meeple.node; })) placeMeeple(plan.meeple.node);
        else skipMeeple();
      }
    } else {
      cgDiscardTile('');
      if (!S.riverDeck.length && !S.deck.length){ S.current = null; endGame(); break; }
      drawNext();
      continue;
    }
    turns++;
    if (S.screen !== 'game') break;
    nextTurn();
  }
  var out = { levels:[l0, l1], turns:turns, over:S.over, finalEvents:(S.finalEvents || []).slice() };
  prefs.river = sp.river; prefs.farmers = sp.farmers; prefs.vsAI = sp.vsAI; prefs.aiLevel = sp.aiLevel; prefs.n = sp.n;
  return out;
}

/* =========================================================
   5. 화면 — 설정
   ========================================================= */
var STYLE_INJECTED = false;
function injectStyle(){
  if (STYLE_INJECTED) return;
  STYLE_INJECTED = true;
  var defs = document.createElement('div');
  defs.id = 'cgDefs';
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;';
  defs.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>' +
    '<linearGradient id="cgField" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3c964"/><stop offset="1" stop-color="#85b24a"/></linearGradient>' +
    '<linearGradient id="cgCity" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8eccd"/><stop offset="1" stop-color="#ddc088"/></linearGradient>' +
    '</defs></svg>';
  document.body.appendChild(defs);

  var style = document.createElement('style');
  style.id = 'cgStyle';
  style.textContent = [
    '.cg-root{position:absolute;inset:0;overflow:hidden;font-family:inherit;color:#3b2c1c;}',
    '.cg-body{position:absolute;left:0;right:0;top:48px;bottom:0;overflow:hidden;}',
    /* 설정 — 따뜻한 카드형 */
    '.cg-setup{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px 14px;background:radial-gradient(1100px 420px at 50% -150px, rgba(255,253,246,.95) 0%, rgba(255,253,246,0) 72%),radial-gradient(900px 520px at 50% 118%, rgba(190,144,86,.28) 0%, rgba(190,144,86,0) 70%),linear-gradient(180deg,#F7F1E5 0%,#F1E7D5 55%,#E6D8BF 100%);}',
    '.cg-setup-card{width:min(880px,96%);max-height:100%;background:linear-gradient(180deg,#FFFDF9 0%,#FBF3E4 100%);border:1.5px solid #E3D1B2;border-radius:24px;box-shadow:0 18px 40px rgba(92,64,30,.2), inset 0 2px 0 rgba(255,255,255,.92);padding:13px 24px 15px;display:flex;flex-direction:column;gap:9px;overflow:hidden;}',
    '.cg-setup-head{display:flex;align-items:center;gap:12px;}',
    '.cg-logo-badge{width:52px;height:52px;flex:0 0 auto;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:29px;background:radial-gradient(circle at 30% 25%,#FFF8E8,#ECD9B8);border:1.5px solid #DCC7A2;box-shadow:0 3px 0 #CBB48E;}',
    '.cg-logo{font-size:25px;font-weight:900;letter-spacing:-.6px;color:#3A2A17;line-height:1.15;}',
    '.cg-tag{font-size:12.5px;color:#8A7354;font-weight:700;margin-top:1px;}',
    '.cg-set-row{display:grid;grid-template-columns:82px minmax(0,1fr);align-items:center;gap:10px;}',
    '.cg-set-label{font-size:14px;font-weight:900;color:#5B4222;}',
    '.cg-seg{display:flex;gap:8px;}',
    '.cg-seg-btn{height:38px;min-width:72px;border-radius:12px;font-size:15.5px;font-weight:900;background:#FFFDF8;border:1.5px solid #DECDB1;color:#5A4327;box-shadow:0 2px 0 #D8C5A5;}',
    '.cg-seg-btn.on{background:linear-gradient(180deg,#CF6C42,#B1502A);border-color:#8E3C1C;color:#fff;box-shadow:0 3px 0 #7B3115;}',
    '.cg-set-players{display:flex;flex-direction:column;gap:5px;}',
    '.cg-prow-set{display:flex;align-items:center;gap:8px;background:#FFF9EF;border:1.5px solid #E7D8BF;border-radius:12px;padding:3px 8px;height:36px;}',
    '.cg-prow-set .cg-dot{width:15px;height:15px;}',
    '.cg-name-in{flex:0 0 132px;height:28px;border-radius:8px;border:1.5px solid #E2D2B8;background:#fff;padding:0 8px;font-family:inherit;font-size:13px;font-weight:800;color:#3B2C1C;-webkit-user-select:text;user-select:text;}',
    '.cg-name-in:focus{outline:none;border-color:#C4603A;box-shadow:0 0 0 2px rgba(196,96,58,.18);}',
    /* v2.8.3: 플레이어별 「자리 힌트」 토글 (기본 ON) */
    '.cg-hintbtn{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px;border-radius:999px;border:1.5px solid #D9CDB6;background:#F3EDE2;color:#8B7555;font-size:11px;font-weight:900;font-family:inherit;white-space:nowrap;}',
    '.cg-hintbtn .ic{font-size:12px;line-height:1;}',
    '.cg-hintbtn .sw{font-size:9.5px;font-weight:900;border-radius:5px;padding:1px 4px;background:#E5DAC7;color:#8B7555;line-height:1.25;}',
    '.cg-hintbtn.on{border-color:#2E8B4F;background:#EAF6EC;color:#1F6B3A;}',
    '.cg-hintbtn.on .sw{background:#2E8B4F;color:#fff;}',
    '.cg-hintbtn:active{transform:translateY(1px);}',
    '.cg-colors{display:flex;gap:5px;margin-left:auto;}',
    '.cg-dotchip{width:26px;height:26px;border-radius:50%;border:2.5px solid transparent;box-shadow:0 2px 4px rgba(60,40,20,.22);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:900;line-height:1;}',
    '.cg-dotchip.on{border-color:#3B2C1C;box-shadow:0 0 0 2px #fff,0 0 0 4px rgba(59,44,28,.35);}',
    '.cg-ext-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
    '.cg-ext-btn{display:flex;align-items:center;gap:9px;height:50px;padding:0 12px;border-radius:14px;text-align:left;background:#FFFDF8;border:1.5px solid #DECDB1;box-shadow:0 2px 0 #D8C5A5;color:#5A4327;}',
    '.cg-ext-btn .ic{font-size:22px;line-height:1;flex:0 0 auto;}',
    '.cg-ext-btn .tx{display:flex;flex-direction:column;line-height:1.2;min-width:0;}',
    '.cg-ext-btn .tx b{font-size:14px;font-weight:900;color:#4A3418;}',
    '.cg-ext-btn .tx small{font-size:11px;font-weight:700;color:#95805F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.cg-ext-btn .sw{margin-left:auto;flex:0 0 auto;height:24px;padding:0 9px;border-radius:999px;background:#EFE4D1;color:#8B7555;font-size:11.5px;font-weight:900;display:inline-flex;align-items:center;}',
    '.cg-ext-btn.on{background:linear-gradient(180deg,#FFF9EE,#F7ECDA);border-color:#C4603A;box-shadow:0 2px 0 #A54C28;}',
    '.cg-ext-btn.on .sw{background:#C4603A;color:#fff;}',
    '.cg-ext-hint{margin-top:4px;font-size:11px;font-weight:700;color:#8A7354;line-height:1.35;}',
    '.cg-set-flow{display:flex;justify-content:center;align-items:center;gap:8px;font-size:12.5px;font-weight:800;color:#6B5334;background:#F8EFE0;border:1.5px dashed #DCC8A6;border-radius:12px;padding:7px 10px;}',
    '.cg-set-flow span:nth-child(even){color:#B09A78;}',
    '.cg-start-btn{align-self:center;height:46px;min-width:240px;font-size:17.5px;border-radius:14px;}',
    /* ===== v2.7 상단 헤더 — 캐스캐디아(cs-top/cs-homebtn/cs-btn) 스타일 통일 ===== */
    '.cg-top{position:absolute;left:0;right:0;top:0;height:48px;z-index:30;display:flex;align-items:center;gap:8px;padding:0 12px;flex:none;}',
    '.cg-homebtn{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:0 14px;border-radius:11px;background:#FFFDF7;border:1.5px solid #D9D1BD;font-weight:800;font-size:14px;color:#33493C;white-space:nowrap;flex:none;box-shadow:0 2px 0 #E3DCC9;}',
    '.cg-homebtn:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-brand{display:flex;align-items:center;gap:7px;font-weight:800;font-size:20px;letter-spacing:-.02em;color:#263A2F;white-space:nowrap;}',
    '.cg-brand b{font-weight:800;}',
    '.cg-bico{font-size:24px;line-height:1;display:inline-block;flex:none;}',
    '.cg-spacer{flex:1 1 auto;}',
    /* ===== v2.8.3 상단 헤더 「도우미 표시」 — 스플렌더(.sp-hsum)와 같은 알약 · 누르면 즉시 자리 힌트 ON/OFF ===== */
    '.cg-hmid{position:relative;flex:1 1 auto;min-width:0;display:flex;justify-content:center;align-items:center;padding:0 8px;}',
    '.cg-hsum{display:inline-flex;align-items:center;gap:4px;height:30px;padding:0 8px 0 9px;border-radius:999px;border:1.5px solid #E0D2B8;background:#FFFDF7;box-shadow:0 2px 0 #D9C7A8;font-size:11px;font-weight:900;color:#7A5510;white-space:nowrap;font-family:inherit;}',
    '.cg-hsum:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-hsum .hsum-cap{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;font-weight:900;color:#8A6A2E;}',
    '.cg-hsum .hsum-ic{font-size:13px;line-height:1;}',
    '.cg-hsum .cg-hs{display:inline-flex;align-items:center;gap:2px;height:21px;padding:0 6px;border-radius:999px;font-size:10.5px;font-weight:900;line-height:1;white-space:nowrap;border:1px solid transparent;}',
    '.cg-hsum .cg-hs i{font-style:normal;font-size:10px;line-height:1;}',
    '.cg-hsum .cg-hs.on{background:#EAF6EC;color:#1F6B3A;border-color:#9AD3A9;}',
    '.cg-hsum .cg-hs.off{background:#EFE9DF;color:#A3937B;border-color:#E0D5C2;}',
    '.cg-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border-radius:11px;background:#FFFDF7;border:1px solid #D9D1BD;font-weight:700;font-size:14px;color:#33493C;white-space:nowrap;box-shadow:0 2px 0 #E3DCC9;}',
    '.cg-btn:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-btn.gold{background:#F6E3B4;border-color:#D9B25C;color:#6A4B10;}',
    '.cg-ic{width:1em;height:1em;display:inline-block;vertical-align:-0.14em;flex:none;}',
    /* ===== v2.7 게임 레이아웃 — 하단 바 삭제 · 보드와 우측 패널을 세로로 길게 ===== */
    '.cg-game{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1fr) 308px;grid-template-rows:minmax(0,1fr);gap:8px;padding:2px 10px 10px;overflow:hidden;}',
    '.cg-board-wrap{grid-column:1;grid-row:1;position:relative;border-radius:18px;overflow:hidden;touch-action:none;background:radial-gradient(circle at 28% 18%,#d5e8b6 0%,#b3d48d 48%,#93bc6a 100%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.45),inset 0 8px 26px rgba(40,70,20,.2),0 8px 20px rgba(92,64,30,.14);}',
    '.cg-plane{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;}',
    '.cg-tile{position:absolute;width:64px;height:64px;border-radius:2px;overflow:hidden;}',
    /* v2.2: 반짝임 애니메이션 없이 선명한 고정 테두리 */
    '.cg-tile.last::after{content:"";position:absolute;inset:0;border:3px solid rgba(255,255,255,.96);border-radius:3px;box-shadow:0 0 0 2px rgba(30,60,30,.45) inset,0 0 14px 3px rgba(255,255,255,.55);pointer-events:none;opacity:1;}',
    '.cg-svg-tile{display:block;width:100%;height:100%;}',
    '.cg-mark{position:absolute;border-radius:9px;border:3px dashed rgba(255,255,255,.95);background:rgba(255,255,255,.3);box-shadow:0 0 0 3px rgba(255,255,255,.85),0 0 0 5px rgba(20,60,20,.35),inset 0 0 16px rgba(255,255,255,.75);cursor:pointer;overflow:hidden;z-index:3;}',
    '.cg-mark .cg-svg-tile{opacity:.55;}',
    /* 놓은 뒤 미플 — 플레이어 색 입체 미플 + 역할 배지, 농부는 눕힘 */
    '.cg-meeple{position:absolute;pointer-events:none;z-index:6;filter:drop-shadow(0 3px 2px rgba(0,0,0,.45));}',
    '.cg-meeple .cg-mbody{width:100%;height:100%;transform-origin:50% 50%;}',
    '.cg-meeple .cg-mbody svg{display:block;width:100%;height:100%;}',
    '.cg-meeple.farmer .cg-mbody{transform:rotate(90deg) scale(.92);}',
    /* v2.5: 역할 배지 4종 — 단색 원형 바탕 + 단순 실루엣 SVG(이모지 없음). 흰 테두리로 미플 색과 분리 */
    '.cg-mbadge{position:absolute;right:-6px;bottom:-6px;width:18px;height:18px;border-radius:50%;background:#fff;border:2px solid #fff;box-sizing:content-box;overflow:hidden;display:block;line-height:0;box-shadow:0 1px 3px rgba(0,0,0,.5),0 0 0 1px rgba(30,20,10,.3);}',
    '.cg-mbadge .cg-rb{display:block;width:100%;height:100%;border-radius:50%;}',
    '.cg-meeple.farmer .cg-mbadge{right:auto;left:50%;bottom:-15px;margin-left:-11px;}',
    /* v2.7: 합법 미플 배치 자리(고스트 미플 마커) — 오른쪽 「뽑은 타일」 112px 타일 위에 표시한다.
       드래그용 미플을 이 마커 위로 끌어 자석처럼 붙인 뒤 손을 떼면 보드 같은 자리에 놓인다(마커 탭 배치 없음). */
    '.cg-mk{position:absolute;width:var(--mkw,15.2px);height:var(--mkh,16px);margin:calc(var(--mkh,16px) / -2) 0 0 calc(var(--mkw,15.2px) / -2);z-index:8;pointer-events:none;filter:drop-shadow(0 1px 1.3px rgba(0,0,0,.55));}',
    '.cg-mk svg{display:block;width:100%;height:100%;overflow:visible;pointer-events:none;}',
    '.cg-mk.is-field svg{transform:rotate(90deg) scale(.92);transform-origin:50% 50%;}',
    '.cg-mk.dim{opacity:.24;}',
    '.cg-mk.snap{filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 5px rgba(255,255,255,1)) drop-shadow(0 1px 1.5px rgba(0,0,0,.65));z-index:12;transform:scale(1.36);}',
    /* v2.7: 끌고 있는 미플(뽑은 타일 위 짧은 드래그) + 손가락 점 + 스냅 연결선 — 화면 좌표(fixed) */
    '.cg-dragmeeple{position:fixed;width:46px;height:50px;z-index:72;pointer-events:none;opacity:.95;filter:drop-shadow(0 8px 7px rgba(0,0,0,.4));transform:translate(-50%,-90%) rotate(-7deg);transform-origin:50% 70%;}',
    '.cg-dragmeeple svg{display:block;width:100%;height:100%;}',
    '.cg-touch{position:fixed;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;z-index:71;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.5) 0%,rgba(255,255,255,.26) 46%,rgba(255,255,255,0) 70%);border:2px solid rgba(255,255,255,.85);box-shadow:0 0 0 4px rgba(255,255,255,.18),0 2px 8px rgba(0,0,0,.18);}',
    '.cg-snap-line{position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:70;overflow:visible;pointer-events:none;}',
    '.cg-zoom{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:5px;z-index:9;}',
    '.cg-zoom button{width:40px;height:40px;border-radius:12px;background:rgba(255,253,248,.95);border:1.5px solid #DECDB1;font-size:19px;font-weight:900;color:#5A4327;box-shadow:0 3px 8px rgba(60,40,20,.25);}',
    '.cg-zoom button:active{transform:scale(.94);}',
    /* ===== v2.7 우측 패널 — 현재 플레이어 색 둥근 테두리(전체 공통 규칙) ===== */
    '.cg-panel{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:6px;min-height:0;overflow:hidden;padding:7px;border-radius:20px;border:2.5px solid var(--pcol,#D9C7A8);background:linear-gradient(180deg,#FFFCF6 0%,#F4EAD8 100%);box-shadow:0 0 0 2px var(--pcolsoft,rgba(120,90,50,.08)),0 5px 14px rgba(92,64,30,.14);}',
    '.cg-panel section{background:#FFFFFF;border-radius:14px;border:1.5px solid #EFE2CC;box-shadow:0 2px 5px rgba(92,64,30,.05);padding:7px 9px;}',
    /* ① 차례 — 플레이어 이름 + 타일 배치 취소(색 채우기 + 흰 원형 되돌리기 SVG) */
    '.cg-turn{display:flex;align-items:center;flex:0 0 auto;padding:6px 8px 6px 10px;}',
    '.cg-turn-who{display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0;}',
    '.cg-turn-who #cgTurnName{font-size:18px;font-weight:900;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.cg-undo{margin-left:auto;flex:0 0 auto;height:36px;padding:0 13px 0 10px;border-radius:11px;display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:900;letter-spacing:-.2px;color:#fff;background:linear-gradient(180deg,var(--pcol,#C4603A),var(--pcold,#9C4424));border:1.5px solid var(--pcold,#8E3C1C);box-shadow:0 2px 0 var(--pcold,#7B3115);white-space:nowrap;text-shadow:0 1px 1px rgba(0,0,0,.18);}',
    '.cg-undo .cg-uico{width:17px;height:17px;flex:0 0 auto;display:block;}',
    '.cg-undo:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-undo:disabled{opacity:1;background:#F2E8D6;border-color:#E2D3B8;color:#B09C7E;box-shadow:0 2px 0 #E2D3B8;text-shadow:none;}',
    /* v2.7: 노랑 차례 — 글자를 더 어둡게, 색 채운 버튼은 밝은 금색 바탕 + 진한 갈색 글씨로 가독성 확보 */
    '.cg-panel.is-yellow .cg-undo:not(:disabled){background:linear-gradient(180deg,#FFD24A,#E0A008);border-color:#B07A05;box-shadow:0 2px 0 #B07A05;color:#4A3200;text-shadow:none;}',
    '.cg-dot{width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 2px rgba(60,40,20,.18);flex:0 0 auto;}',
    /* ② 각 플레이어별 점수 상황 — 이름 아랫줄에 남은 미플 그림을 나란히 */
    '.cg-players{flex:0 0 auto;display:flex;flex-direction:column;gap:5px;overflow:hidden;}',
    '.cg-prow{display:flex;flex-direction:column;gap:1px;padding:4px 8px 4px 9px;border-radius:12px;border:1.5px solid #F0E4CF;background:#FFFEFA;}',
    '.cg-pline{display:flex;align-items:center;gap:7px;min-width:0;}',
    '.cg-prow .cg-dot{width:15px;height:15px;}',
    '.cg-pname{font-size:14.5px;font-weight:900;color:#4A3418;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1 1 auto;min-width:0;}',
    '.cg-score{font-size:21px;font-weight:900;color:#3A2A17;font-variant-numeric:tabular-nums;line-height:1;min-width:26px;text-align:right;}',
    '.cg-pmee{display:flex;align-items:center;gap:2px;min-height:21px;padding-left:22px;}',
    '.cg-pm{flex:0 0 auto;width:19px;height:21px;display:block;}',
    '.cg-pm svg{display:block;width:100%;height:100%;}',
    '.cg-mytempty{font-size:12px;font-weight:900;color:#95805F;white-space:nowrap;}',
    '.cg-players.many{gap:4px;}',
    '.cg-players.many .cg-prow{padding:2px 8px 2px 9px;}',
    '.cg-players.many .cg-pm{width:17px;height:19px;}',
    '.cg-players.many .cg-pmee{min-height:19px;}',
    '.cg-players.many .cg-score{font-size:19px;}',
    /* ③ 뽑은 타일 — 배치 전·후 모두 112px 고정 통일. 배치 후에는 타일 위에 고스트 마커 + 오른쪽에 큼직한 미플 1개 */
    '.cg-draw{flex:0 0 auto;}',
    '.cg-draw-head{font-size:12.5px;font-weight:900;color:#8A7354;margin-bottom:5px;display:flex;align-items:center;gap:6px;}',
    '.cg-src{font-size:10.5px;font-weight:900;color:#fff;background:#2F8BD6;border-radius:999px;padding:1px 7px;}',
    '.cg-src:empty{display:none;}',
    '.cg-draw-body{display:flex;gap:10px;align-items:center;}',
    '.cg-preview{position:relative;width:112px;height:112px;flex:0 0 auto;border-radius:12px;overflow:hidden;background:#cfe3b0;box-shadow:0 3px 8px rgba(20,40,20,.25),0 0 0 2px #fff;--mkw:27px;--mkh:28px;}',
    '.cg-preview > svg{display:block;width:100%;height:100%;}',
    '.cg-preview.dim{opacity:.9;}',
    '.cg-preview.armed{box-shadow:0 0 0 3px #fff,0 0 0 6px rgba(47,158,68,.55),0 4px 12px rgba(20,40,20,.3);}',
    '.cg-draw-side{flex:1 1 auto;min-width:0;height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;}',
    '.cg-rot-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:54px;border-radius:13px;font-size:17px;font-weight:900;letter-spacing:-.2px;color:#5A4327;background:linear-gradient(180deg,#FFFDF8,#F6EAD4);border:1.5px solid #DECDB1;box-shadow:0 3px 0 #D8C5A5;}',
    '.cg-rot-btn .cg-ric{width:21px;height:21px;display:block;}',
    '.cg-rot-btn:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-mytray{display:flex;align-items:center;justify-content:center;min-height:70px;}',
    '.cg-bigmeeple{flex:0 0 auto;width:64px;height:70px;display:flex;align-items:center;justify-content:center;border-radius:16px;background:linear-gradient(180deg,#FFFFFF,#FFF5E4);border:2px solid #E2CDA8;box-shadow:0 3px 0 #D8C5A5,0 6px 12px rgba(92,64,30,.14);touch-action:none;cursor:default;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;}',
    '.cg-bigmeeple svg{display:block;width:52px;height:60px;pointer-events:none;}',
    '.cg-mytray.can-drag .cg-bigmeeple{cursor:grab;border-color:var(--pcol,#CDA878);box-shadow:0 3px 0 rgba(150,110,60,.3),0 6px 14px rgba(92,64,30,.2);}',
    '.cg-mytray.can-drag .cg-bigmeeple:active{cursor:grabbing;transform:translateY(1px);}',
    '.cg-mytempty-sil{width:64px;height:70px;border-radius:16px;border:2.5px dashed #D2BC98;background:rgba(255,247,235,.7);display:flex;align-items:center;justify-content:center;}',
    '.cg-mytempty-sil svg{display:block;width:46px;height:54px;}',
    '.cg-rolebox{min-height:32px;display:flex;align-items:center;justify-content:center;}',
    '.cg-mytcap{font-size:11px;font-weight:800;color:#8A7354;white-space:nowrap;line-height:1.15;}',
    '.role-pill{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 9px 0 5px;border-radius:999px;background:linear-gradient(180deg,#FFFDF9,#FFF4E0);border:2px solid #A98455;color:#2B2118;font-size:13px;font-weight:900;letter-spacing:-.2px;white-space:nowrap;box-shadow:0 2px 0 rgba(90,60,20,.18),0 0 0 2px rgba(255,255,255,.85);}',
    '.role-pill .cg-rb{width:20px;height:20px;border-radius:50%;display:block;flex:0 0 auto;box-shadow:0 0 0 1.5px #fff,0 0 0 3px #A98455;}',
    /* ④ 남은 타일 N장 + 오른쪽에 미플 건너뛰기 · 차례 넘기기 ➜ */
    '.cg-deck{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:7px 9px;min-height:58px;}',
    '.cg-deck-info{display:flex;flex-direction:column;gap:2px;min-width:0;}',
    '.cg-deck-row{display:flex;align-items:baseline;gap:5px;font-size:13px;font-weight:800;color:#7A6444;white-space:nowrap;}',
    '.cg-deck-row b{font-size:20px;color:#3A2A17;font-variant-numeric:tabular-nums;}',
    '.cg-deck-river b{color:#1d6fb8;}',
    '.cg-deck-act{margin-left:auto;display:flex;align-items:center;gap:6px;flex:0 0 auto;}',
    '.cg-skipbtn{flex:0 0 auto;height:40px;padding:0 14px;border-radius:12px;font-size:14px;font-weight:900;background:linear-gradient(180deg,#CF6C42,#B1502A);border:1.5px solid #8E3C1C;color:#fff;box-shadow:0 3px 0 #7B3115;white-space:nowrap;}',
    '.cg-skipbtn:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-nextbtn{flex:0 0 auto;height:40px;padding:0 15px;border-radius:12px;font-size:14.5px;font-weight:900;letter-spacing:-.2px;background:linear-gradient(180deg,#3F8E63,#2E6F4C);border:1.5px solid #235A3C;color:#fff;box-shadow:0 3px 0 #1D4B31;white-space:nowrap;}',
    '.cg-nextbtn:active{transform:translateY(1px);box-shadow:none;}',
    /* ⑤ 점수 · 완성 기록 — 13px 확대, 최신 기록이 맨 위에 쌓이고 이전 기록은 스크롤해서 다 본다 */
    '.cg-log{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;justify-content:flex-start;gap:3px;padding-right:2px;}',
    '.cg-log div{flex:0 0 auto;font-size:13px;font-weight:800;line-height:1.32;color:#7A6444;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;}',
    '.cg-log div:first-child{color:#9C4424;}',
    '.cg-log .cg-log-empty{color:#B09A78;font-weight:700;}',
    '.cg-log .cg-log-empty:first-child{color:#B09A78;}',
    '.cg-log::-webkit-scrollbar{width:6px;}',
    '.cg-log::-webkit-scrollbar-thumb{background:#DCC9AA;border-radius:999px;}',
    /* v2.7: 점수표 모달 */
    '.cg-modal-back{position:absolute;inset:0;z-index:80;background:rgba(46,30,12,.5);display:flex;align-items:center;justify-content:center;padding:14px;}',
    '.cg-modal-card{width:min(920px,96%);max-height:100%;overflow:hidden;display:flex;flex-direction:column;gap:10px;background:linear-gradient(180deg,#FFFDF9,#FBF2E2);border-radius:22px;border:1.5px solid #E3D1B2;box-shadow:0 24px 60px rgba(20,12,2,.5), inset 0 2px 0 rgba(255,255,255,.9);padding:14px 20px 16px;}',
    '.cg-modal-head{display:flex;align-items:center;gap:8px;}',
    '.cg-modal-title{font-size:20px;font-weight:900;letter-spacing:-.4px;color:#3A2A17;display:flex;align-items:center;gap:8px;}',
    '.cg-modal-close{margin-left:auto;height:34px;padding:0 14px;border-radius:11px;background:#FFFDF8;border:1.5px solid #DECDB1;box-shadow:0 2px 0 #D8C5A5;color:#5A4327;font-size:14px;font-weight:800;}',
    '.cg-modal-close:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-modal-sub{font-size:12.5px;font-weight:700;color:#8A7354;margin-top:-4px;}',
    '.cg-score-table{width:100%;border-collapse:separate;border-spacing:0 6px;table-layout:auto;}',
    '.cg-score-table th{font-size:12px;font-weight:900;color:#8A7354;text-align:left;padding:0 12px 2px;white-space:nowrap;}',
    '.cg-score-table td{background:#FFF9EF;border-top:1.5px solid #E6D6BC;border-bottom:1.5px solid #E6D6BC;padding:8px 12px;font-size:13.5px;font-weight:700;color:#5B472F;vertical-align:middle;white-space:nowrap;}',
    '.cg-score-table td:first-child{border-left:1.5px solid #E6D6BC;border-radius:12px 0 0 12px;width:116px;padding-right:16px;}',
    '.cg-score-table td:last-child{border-right:1.5px solid #E6D6BC;border-radius:0 12px 12px 0;}',
    '.cg-score-table tr td:first-child{font-weight:900;color:#3A2A17;}',
    '.cg-terrain{display:inline-flex;align-items:center;gap:7px;white-space:nowrap;}',
    '.cg-tbadge{width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;flex:none;}',
    '.cg-tbadge .cg-rb{width:26px;height:26px;display:block;border-radius:50%;}',
    '.cg-modal-note{font-size:11.5px;font-weight:700;color:#8A7354;line-height:1.45;}',
    '.cg-pts{font-weight:900;color:#9C4424;}',
    /* 종료 화면 — 따뜻한 카드형 */
    '.cg-game-over{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);}',
    '.cg-over{position:absolute;inset:0;background:rgba(46,30,12,.5);display:flex;align-items:center;justify-content:center;z-index:40;padding:10px;}',
    '.cg-over-card{width:min(760px,96%);max-height:100%;background:linear-gradient(180deg,#FFFDF9,#FBF2E2);border-radius:24px;border:1.5px solid #E3D1B2;box-shadow:0 24px 60px rgba(20,12,2,.5), inset 0 2px 0 rgba(255,255,255,.9);padding:14px 22px 15px;display:flex;flex-direction:column;gap:7px;overflow:hidden;}',
    '.cg-over-badge{width:50px;height:50px;margin:0 auto;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:27px;background:radial-gradient(circle at 30% 25%,#FFF8E8,#F1DFC0);border:1.5px solid #DCC7A2;box-shadow:0 3px 0 #CBB48E;}',
    '.cg-over-title{font-size:23px;font-weight:900;color:#3A2A17;text-align:center;letter-spacing:-.5px;}',
    '.cg-over-win{font-size:16.5px;font-weight:900;color:#9C4424;text-align:center;}',
    '.cg-over-sub{font-size:12px;font-weight:700;color:#8A7354;text-align:center;}',
    '.cg-rank{display:flex;flex-direction:column;gap:6px;overflow:hidden;}',
    '.cg-rrow{display:grid;grid-template-columns:64px 16px 96px 1fr auto;align-items:center;gap:8px;padding:6px 10px;border-radius:13px;background:#FFF9EF;border:1.5px solid #E6D6BC;}',
    '.cg-rrow.win{background:linear-gradient(90deg,#FFF3D4,#FFFBF0);border-color:#E4BC63;}',
    '.cg-rrow .rk{font-size:16px;font-weight:900;color:#8A6B3A;text-align:center;white-space:nowrap;}',
    '.cg-rrow .rn{font-size:14.5px;font-weight:900;color:#3A2A17;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.cg-rrow .rb{font-size:11.5px;font-weight:700;color:#8A7354;line-height:1.35;}',
    '.cg-rrow .rt{font-size:24px;font-weight:900;color:#3A2A17;font-variant-numeric:tabular-nums;}',
    '.cg-over-btns{display:flex;justify-content:center;gap:10px;margin-top:2px;flex-wrap:wrap;}',
    '.cg-overbar{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:41;display:flex;align-items:center;gap:10px;background:rgba(255,253,248,.96);border:1.5px solid #E3D1B2;border-radius:999px;padding:6px 14px 6px 6px;box-shadow:0 8px 24px rgba(40,24,6,.3);white-space:nowrap;}',
    '.cg-overbar span{font-size:12.5px;font-weight:800;color:#6B5334;}',
    '.cg-overbar .pill-btn{height:36px;padding:0 14px;font-size:13px;}',
    '.cg-overbar.with-panel{left:calc(50% - 150px);}',
    /* v2.4: 종료 후 '마지막 플레이 상황 보기' — 농부 들판 테두리 · 맞닿은 완성 성 강조 (애니메이션 없음) */
    '.cg-game-over.with-panel{grid-template-columns:minmax(0,1fr) 292px;}',
    '.cg-farm-panel{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:6px;min-height:0;overflow:hidden;padding:9px 10px 10px;border-radius:18px;background:linear-gradient(180deg,rgba(255,253,249,.98),rgba(251,243,229,.98));border:1.5px solid #E6D6BC;box-shadow:0 8px 22px rgba(60,40,20,.22);}',
    '.cg-farm-head{flex:0 0 auto;display:flex;align-items:center;gap:8px;}',
    '.cg-farm-title{font-size:15.5px;font-weight:900;color:#3A2A17;letter-spacing:-.2px;}',
    '.cg-farm-clear{margin-left:auto;flex:0 0 auto;height:30px;padding:0 11px;border-radius:10px;font-size:12.5px;font-weight:900;background:#FFFDF8;border:1.5px solid #DECDB1;box-shadow:0 2px 0 #D8C5A5;color:#5A4327;white-space:nowrap;}',
    '.cg-farm-clear:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-farm-clear:disabled{opacity:.42;}',
    '.cg-farm-sub{flex:0 0 auto;font-size:11px;font-weight:800;color:#8A7354;line-height:1.35;}',
    '.cg-farm-tot{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:5px;}',
    '.cg-farm-chip{display:inline-flex;align-items:center;gap:5px;height:23px;padding:0 9px 0 6px;border-radius:999px;background:#FFF4DC;border:1.5px solid #E2CFAF;font-size:11.5px;font-weight:900;color:#5A4327;white-space:nowrap;}',
    '.cg-farm-chip i{width:10px;height:10px;border-radius:50%;display:block;}',
    '.cg-farm-list{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;overflow-y:auto;padding-right:1px;}',
    '.cg-fitem{display:flex;align-items:center;gap:8px;width:100%;flex:0 0 auto;text-align:left;padding:5px 8px;border-radius:12px;background:#FFF9EF;border:1.5px solid #E6D6BC;color:#3A2A17;font-family:inherit;}',
    '.cg-fitem:active{transform:translateY(1px);}',
    '.cg-fitem .cg-fdots{display:flex;gap:2px;flex:0 0 auto;}',
    '.cg-fitem .cg-dot{width:13px;height:13px;}',
    '.cg-fitem .fi-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;line-height:1.22;}',
    '.cg-fitem .fi-main b{font-size:12.5px;font-weight:900;color:#3A2A17;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.cg-fitem .fi-main small{font-size:10.8px;font-weight:800;color:#7A6444;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.cg-fitem .fi-pts{flex:0 0 auto;font-size:15.5px;font-weight:900;color:#9C4424;font-variant-numeric:tabular-nums;}',
    '.cg-fitem.on{background:#FFF3D2;border-color:#E0A52A;box-shadow:0 0 0 2px rgba(242,161,0,.28);}',
    '.cg-farm-empty{font-size:12px;font-weight:800;color:#95805F;padding:4px 2px;}',
    /* 보드 위 강조 오버레이(평면 좌표) — 들판: 금색 점선 테두리 + 은은한 채움 / 맞닿은 완성 성: 파란 테두리 + 금색 +3점 배지 */
    '.cg-fx{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:5;}',
    '.cg-fx path{stroke-linejoin:round;stroke-linecap:round;}',
    '.cg-fx .cg-fx-field-fill{fill:rgba(255,214,64,.24);stroke:none;}',
    '.cg-fx .cg-fx-field-under{fill:none;stroke:rgba(255,255,255,.93);stroke-width:5.4;}',
    '.cg-fx .cg-fx-field-line{fill:none;stroke:#f2a100;stroke-width:2.9;stroke-dasharray:6.5 4.5;}',
    '.cg-fx .cg-fx-cfill{fill:rgba(47,112,217,.30);stroke:none;}',
    '.cg-fx .cg-fx-cunder{fill:none;stroke:rgba(255,255,255,.95);stroke-width:5.8;}',
    '.cg-fx .cg-fx-cline{fill:none;stroke:#1f63d0;stroke-width:3;}',
    '.cg-fx .cg-fx-badge rect{fill:#ffd23f;stroke:#7a4a00;stroke-width:1.6;}',
    '.cg-fx .cg-fx-badge text{font-size:12px;font-weight:900;fill:#3a2500;font-family:inherit;}',
    '.cg-meeple.cg-pick{pointer-events:auto;cursor:pointer;}',
    '.cg-meeple.cg-pick::after{content:"";position:absolute;inset:-7px;border-radius:10px;}',
    '.cg-meeple.sel{filter:drop-shadow(0 0 2.4px #fff) drop-shadow(0 0 4.4px #f2a100);}',
    /* ===== v2.8 1인 (vs AI) 설정 + AI 차례 결과·보드 강조 ===== */
    '.cg-ai-segbtn{min-width:112px;}',
    '.cg-ai-levels{display:flex;gap:8px;}',
    '.cg-ai-lvbtn{flex:1 1 0;min-width:0;height:48px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;padding:0 12px;border-radius:12px;background:#FFFDF8;border:1.5px solid #DECDB1;color:#5A4327;box-shadow:0 2px 0 #D8C5A5;text-align:left;}',
    '.cg-ai-lvbtn b{font-size:14.5px;font-weight:900;}',
    '.cg-ai-lvbtn small{font-size:10.5px;font-weight:700;color:#95805F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;}',
    '.cg-ai-lvbtn.on{background:linear-gradient(180deg,#7a5fc0,#5b4a8a);border-color:#443570;color:#fff;box-shadow:0 3px 0 #3a2c60;}',
    '.cg-ai-lvbtn.on small{color:rgba(255,255,255,.86);}',
    '.cg-prow-set.cg-prow-ai{background:#F6F1FF;border-color:#D6C8F5;}',
    '.cg-ai-name{font-size:14px;font-weight:900;color:#3E2E78;white-space:nowrap;flex:0 0 auto;}',
    '.cg-ai-note{margin-left:auto;font-size:11px;font-weight:700;color:#7C6BA8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}',
    '.cg-panel .cg-ai{flex:0 0 auto;background:#F3EEFF;border:1.5px solid #B7A2E8;border-radius:14px;padding:6px 9px 7px;box-shadow:0 2px 5px rgba(92,64,30,.08);}',
    '.cg-panel .cg-ai[hidden]{display:none;}',
    '.cg-ai-head{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:900;color:#4B3A80;margin-bottom:2px;}',
    '.cg-ai-ico{font-size:14px;line-height:1;}',
    '.cg-ai-lv{margin-left:auto;flex:0 0 auto;font-size:10.5px;font-weight:900;border-radius:999px;padding:1px 8px;background:#5b4a8a;color:#fff;}',
    '.cg-ai-msg{font-size:12.5px;font-weight:900;color:#2F2358;line-height:1.32;word-break:keep-all;overflow-wrap:anywhere;}',
    /* v2.8.1: AI 행동 영역 강조 — 정적 · 애니메이션 0.
       v2.8.3: 모든 AI 강조 테두리를 「한 줄 실선」으로 통일 — 흰 띠·바깥 링(box-shadow 0 0 0 Npx)·이중 outline·흰 inset 테두리를
       없애고 ① AI 색 단일 실선 하나 + ② 부드러운 번짐 그림자(0 2px 8px)만 쓴다.
       --aihi = AI 미플 색, --aihsoft = 같은 색 반투명(번짐 그림자) */
    '.cg-tile.ai-hl{overflow:visible;outline:3px solid var(--aihi,#2f70d9);outline-offset:1px;border-radius:3px;z-index:4;box-shadow:0 2px 8px var(--aihsoft,rgba(47,112,217,.45));}',
    '.cg-ai-tag{position:absolute;left:2px;top:1px;z-index:9;font-size:9px;font-weight:900;line-height:1;padding:2px 4px;border-radius:6px;background:var(--aihi,#2f70d9);color:#fff;box-shadow:0 1px 2px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap;}',
    /* v2.8.4: AI가 놓은 미플의 중복 둥근 테두리(.ai-new::before) 제거 — 강조 테두리는 놓은 타일(또는 완성 영역) 한 줄만 남긴다.
       z-index만 높여 미플이 타일 테두리 위에 또렷하게 보이게 한다. */
    '.cg-meeple.ai-new{z-index:10;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3));}',
    /* 점수 칸 강조 — AI 차례에서 점수가 바뀐 플레이어 줄 (다른 AI 강조와 같은 3px 한 줄 실선 + 번짐) */
    '.cg-prow.ai-hl{border:3px solid var(--aihi,#2f70d9);box-shadow:0 2px 8px var(--aihsoft,rgba(47,112,217,.4));}',
    '.cg-prow.ai-hl .cg-score{background:var(--aihi,#2f70d9);color:#fff;border-radius:9px;padding:1px 7px;box-shadow:0 1px 2px rgba(0,0,0,.18);}',
    /* 완성 영역 강조(v2.8.2 → v2.8.3) — 성·길·수도원에 포함된 타일(칸) 전체 바깥 둘레를 AI 색 한 줄 실선(3px)으로만 감싼다(흰 밑줄 삭제) */
    '.cg-ai-fx{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:5;}',
    '.cg-ai-fx .cg-ai-tline{fill:none;stroke:var(--aihi,#2f70d9);stroke-width:3;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 2px 4px var(--aihsoft,rgba(47,112,217,.35)));}',
    '.cg-ai-fx.cg-ai-badges{z-index:11;}',
    '.cg-ai-fx .cg-ai-badge{filter:drop-shadow(0 2px 4px rgba(0,0,0,.25));}',
    '.cg-ai-fx .cg-ai-badge rect{fill:var(--aihi,#2f70d9);stroke:none;}',
    '.cg-ai-fx .cg-ai-badge text{font-size:12px;font-weight:900;fill:#fff;font-family:inherit;}',
    /* v2.8.4: 자리 힌트 OFF일 때 못 놓는 빈 칸 탭 피드백 — 옅은 빨간 테두리가 0.8초 한 번(무한 반복 없음) 부드럽게 떴다 사라진다 */
    '.cg-badtap{position:absolute;box-sizing:border-box;border-radius:8px;border:3px solid rgba(226,86,63,.55);background:rgba(226,86,63,.08);pointer-events:none;z-index:3;transform-origin:50% 50%;animation:cgBadTapFade .8s ease-out 1 both;}',
    '@keyframes cgBadTapFade{0%{opacity:0;transform:scale(.92);}16%{opacity:1;transform:scale(1);}58%{opacity:1;transform:scale(1);}100%{opacity:0;transform:scale(1);}}',
    /* 상단 작은 알약 — 「여긴 놓을 수 없어요 · 짧은 이유」 한 줄 (거창한 팝업/모달 아님) */
    '.cg-badtap-pill{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:12;display:inline-flex;align-items:center;height:30px;max-width:calc(100% - 24px);padding:0 13px;border-radius:999px;background:rgba(255,251,248,.97);border:1.5px solid #E9AFA4;color:#A83B28;font-size:12.5px;font-weight:900;line-height:1;letter-spacing:-.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 3px 10px rgba(120,40,20,.18);pointer-events:none;}',
    '.cg-badtap-pill[hidden]{display:none;}',
    '.cg-badtap-pill.show{animation:cgBadTapPill 1.8s ease-out 1 both;}',
    '@keyframes cgBadTapPill{0%{opacity:0;transform:translate(-50%,-4px);}10%{opacity:1;transform:translate(-50%,0);}78%{opacity:1;transform:translate(-50%,0);}100%{opacity:0;transform:translate(-50%,0);}}',
    /* v2.8.2: 놓을 수 없는 타일(공식 규칙) — 뽑은 타일 안내·버리기 버튼 */
    '.cg-preview.stuck{box-shadow:0 0 0 3px #fff,0 0 0 6px rgba(226,86,63,.72),0 4px 12px rgba(20,40,20,.3);}',
    '.cg-stuck-note{font-size:11.5px;font-weight:900;color:#B23A22;white-space:nowrap;line-height:1.15;}',
    '.cg-discardbtn{flex:0 1 auto;min-width:0;min-height:40px;padding:5px 11px;border-radius:12px;font-size:12.5px;font-weight:900;line-height:1.28;letter-spacing:-.2px;background:linear-gradient(180deg,#E2563F,#C23B24);border:1.5px solid #8E2A18;color:#fff;box-shadow:0 3px 0 #7B2212;white-space:normal;word-break:keep-all;text-align:center;}',
    '.cg-discardbtn[hidden]{display:none;}',
    '.cg-discardbtn:active{transform:translateY(1px);box-shadow:none;}',
    '.cg-deck.stuck .cg-deck-info{display:none;}',
    '.cg-deck.stuck .cg-deck-act{flex:1 1 auto;margin-left:0;}',
    '.cg-deck.stuck .cg-discardbtn{flex:1 1 auto;font-size:13px;min-height:42px;}',
    /* AI 차례 결과 배너 — 완성된 지형 목록 줄 */
    '.cg-ai-evs{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;}',
    '.cg-ai-ev{font-size:11px;font-weight:900;border-radius:8px;padding:2px 6px;background:#fff;border:1.5px solid #B7A2E8;color:#3A2A5C;white-space:nowrap;}',
    '.cg-ai-ev.win{background:var(--aihsoft,rgba(47,112,217,.22));}',
    /* ===== v2.8.6: 상단 「도우미 표시(자리 힌트 ON/OFF) + 🧩 남은 타일 N」 한 덩어리 알약 ===== */
    '.cg-hgrp{display:inline-flex;align-items:stretch;height:30px;border-radius:999px;border:1.5px solid #E0D2B8;background:#FFFDF7;box-shadow:0 2px 0 #D9C7A8;overflow:hidden;}',
    '.cg-hseg{display:inline-flex;align-items:center;gap:4px;height:100%;padding:0 9px 0 10px;border:0;background:transparent;white-space:nowrap;font-family:inherit;color:#8A6A2E;cursor:pointer;}',
    '.cg-hseg:active{background:rgba(122,85,16,.09);}',
    '.cg-hseg .hsum-cap{display:inline-flex;align-items:center;gap:3px;font-size:11.5px;font-weight:900;color:#8A6A2E;}',
    '.cg-hseg .hsum-ic{font-size:13px;line-height:1;}',
    '.cg-hseg .cg-hs{display:inline-flex;align-items:center;gap:2px;height:21px;padding:0 6px;border-radius:999px;font-size:10.5px;font-weight:900;line-height:1;white-space:nowrap;border:1px solid transparent;}',
    '.cg-hseg .cg-hs i{font-style:normal;font-size:10px;line-height:1;}',
    '.cg-hseg .cg-hs.on{background:#EAF6EC;color:#1F6B3A;border-color:#9AD3A9;}',
    '.cg-hseg .cg-hs.off{background:#EFE9DF;color:#A3937B;border-color:#E0D5C2;}',
    '.cg-hseg.cg-tiles-seg{padding:0 8px 0 9px;border-left:1.5px solid #EADFC9;background:linear-gradient(180deg,#FFF9EC,#FAEDD2);}',
    '.cg-hseg.cg-tiles-seg .hsum-cap{color:#7A5510;}',
    '.cg-hseg.cg-tiles-seg .hsum-ic{font-size:14px;}',
    '.cg-htn{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:21px;padding:0 7px;border-radius:999px;background:#F6E3B4;border:1px solid #D9B25C;color:#6A4B10;font-size:12px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;}',
    '.cg-htn.zero{background:#EFE9DF;border-color:#D8CDBA;color:#A3937B;}',
    '.cg-hcaret{font-size:8px;color:#A08A6B;margin-left:1px;line-height:1;}',
    /* ===== v2.8.6: 남은 타일 현황 팝업 ===== */
    '.cg-tiles-back{padding:14px;}',
    '.cg-tiles-card{width:min(1150px,97%);max-height:100%;overflow:hidden;display:flex;flex-direction:column;gap:9px;background:linear-gradient(180deg,#FFFDF9,#FBF2E2);border-radius:24px;border:1.5px solid #E3D1B2;box-shadow:0 24px 60px rgba(20,12,2,.5), inset 0 2px 0 rgba(255,255,255,.9);padding:14px 22px 13px;}',
    '.cg-tiles-head{display:flex;align-items:center;gap:9px;flex:0 0 auto;}',
    '.cg-tiles-title{font-size:20px;font-weight:900;letter-spacing:-.4px;color:#3A2A17;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;}',
    '.cg-tiles-ico{font-size:20px;line-height:1;}',
    '.cg-sumpill{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 12px;border-radius:999px;font-size:12px;font-weight:900;white-space:nowrap;line-height:1;}',
    '.cg-sumpill b{font-size:16.5px;font-weight:900;font-variant-numeric:tabular-nums;}',
    '.cg-sumpill i{font-style:normal;font-weight:800;}',
    '.cg-sumpill.base{background:#EAF6EC;border:1.5px solid #9AD3A9;color:#1F6B3A;}',
    '.cg-sumpill.base i{color:#4E8A62;}',
    '.cg-sumpill.river{background:#E6F1FB;border:1.5px solid #9CC5EA;color:#1D5E9A;}',
    '.cg-sumpill.river i{color:#5E86A8;}',
    '.cg-tiles-head .cg-modal-close{margin-left:auto;flex:0 0 auto;}',
    '.cg-tiles-sub{font-size:12.5px;font-weight:700;color:#8A7354;margin-top:-4px;flex:0 0 auto;}',
    '.cg-tiles-sub b{color:#5B4222;font-weight:900;}',
    '.cg-tgroup{display:flex;flex-direction:column;gap:5px;flex:0 0 auto;}',
    '.cg-tgroup-head{display:flex;align-items:baseline;gap:8px;padding:0 1px;}',
    '.cg-tgroup-name{font-size:13.5px;font-weight:900;color:#5B4222;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;}',
    '.cg-tgroup-count{margin-left:auto;font-size:12px;font-weight:800;color:#8A7354;font-variant-numeric:tabular-nums;white-space:nowrap;}',
    '.cg-tgroup-count b{color:#3A2A17;font-weight:900;}',
    '.cg-tgrid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:9px 10px;}',
    '.cg-tgrid.river{grid-template-columns:repeat(10,minmax(0,1fr));}',
    '.cg-tcell{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;}',
    '.cg-tart{position:relative;width:96px;height:96px;flex:0 0 auto;}',
    '.cg-tart-in{width:100%;height:100%;border-radius:12px;overflow:hidden;background:#cfe3b0;box-shadow:0 3px 8px rgba(20,40,20,.24),0 0 0 2px #fff;}',
    '.cg-tart-in .cg-svg-tile{display:block;width:100%;height:100%;}',
    '.cg-tcell.zero .cg-tart-in{box-shadow:0 2px 5px rgba(20,40,20,.10),0 0 0 2px rgba(255,255,255,.75);}',
    '.cg-tcell.zero .cg-tart-in .cg-svg-tile{filter:grayscale(1) contrast(.86);opacity:.46;}',
    '.cg-tcnt{position:absolute;top:-6px;right:-6px;display:inline-flex;align-items:baseline;height:23px;padding:0 7px;border-radius:999px;background:#FFFFFF;border:2px solid #2E8B4F;color:#1F6B3A;font-size:12.5px;font-weight:900;line-height:23px;box-shadow:0 2px 4px rgba(20,40,20,.22);font-variant-numeric:tabular-nums;}',
    '.cg-tcnt b{font-size:13px;font-weight:900;}',
    '.cg-tcnt i{font-style:normal;font-size:10.5px;font-weight:800;color:#5F8E6D;margin-left:1px;}',
    '.cg-tcnt.zero{background:#F4EFE6;border-color:#C6B9A4;color:#8A7A64;}',
    '.cg-tcnt.zero i{color:#A99C88;}',
    '.cg-tname{font-size:11px;font-weight:800;color:#6B5334;line-height:1.2;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;}',
    '.cg-tcell.zero .cg-tname{color:#B5A690;}',
    '.cg-tiles-foot{display:flex;align-items:center;gap:16px;font-size:11.5px;font-weight:800;color:#8A7354;flex:0 0 auto;white-space:nowrap;}',
    '.cg-tiles-foot b{color:#5B4222;font-weight:900;}',
    '.cg-tiles-foot .dot{display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:-1px;margin-right:5px;}',
    '.cg-tiles-foot .dot.ok{background:#7cc08c;box-shadow:0 0 0 2px #EAF6EC;}',
    '.cg-tiles-foot .dot.off{background:#C9BEAC;box-shadow:0 0 0 2px #F1ECE2;}'
  ].join('\n');
  document.head.appendChild(style);
}

function cgFirstFreeColor(used){
  for (var i = 0; i < COLOR_ORDER.length; i++) if (used.indexOf(COLOR_ORDER[i]) < 0) return COLOR_ORDER[i];
  return COLOR_ORDER[0];
}
function ensurePrefsColors(){
  if (prefs.vsAI) prefs.n = 2;   /* v2.8 — 1인 (vs AI) = 사람 1 + AI 1 */
  if (!CG_AI_LV[prefs.aiLevel]) prefs.aiLevel = 'normal';
  prefs.colors = prefs.colors.slice();
  while (prefs.colors.length < prefs.n){
    for (var i=0;i<COLOR_ORDER.length;i++){
      if (prefs.colors.indexOf(COLOR_ORDER[i]) < 0){ prefs.colors.push(COLOR_ORDER[i]); break; }
    }
  }
  if (prefs.colors.length > prefs.n) prefs.colors = prefs.colors.slice(0, prefs.n);
  /* v2.8.1: 1인 vs AI — 사람과 AI 색이 겹치면 AI를 남은 다른 색으로 자동 교체 */
  if (prefs.vsAI && prefs.colors[0] === prefs.colors[1]) prefs.colors[1] = cgFirstFreeColor([prefs.colors[0]]);
  if (!Array.isArray(prefs.names)) prefs.names = [];
  while (prefs.names.length < prefs.n) prefs.names.push('');
  /* v2.8.3: 플레이어별 자리 힌트 — 기본 ON, 자리(0~4)마다 따로 기억 */
  if (!Array.isArray(prefs.hints)) prefs.hints = [true,true,true,true,true];
  while (prefs.hints.length < 5) prefs.hints.push(true);
}
function prefName(i){ var nm = prefs.names && prefs.names[i]; return (nm && String(nm).trim()) ? String(nm).trim() : ('플레이어 ' + (i+1)); }
/* =========================================================
   v2.8.3 — 배치 가능 자리 힌트 ON/OFF (플레이어별 · 기본 ON)
   - 설정 화면: 플레이어 줄마다 토글
   - 플레이 중: 상단 「🧭 도우미 표시」 알약을 누르면 지금 플레이어의 힌트가 즉시 ON/OFF
     (1인 vs AI 에서 AI 차례에는 사람의 설정을 보여 주고 바꾼다)
   ========================================================= */
function cgPlayerHint(i){
  if (S && S.players && S.players[i]) return S.players[i].hint !== false;
  return !prefs.hints || prefs.hints[i] !== false;
}
function cgSetPlayerHint(i, on){
  on = !!on;
  if (S && S.players && S.players[i]) S.players[i].hint = on;
  if (!Array.isArray(prefs.hints)) prefs.hints = [true,true,true,true,true];
  prefs.hints[i] = on;
}
function cgHintOwnerIdx(){
  if (!S || !S.players || !S.players.length) return 0;
  var c = (typeof S.cur === 'number') ? S.cur : 0;
  if (S.vsAI && c === 1) return 0;   /* AI 차례에는 사람의 설정을 보여 준다 */
  return c;
}
function cgHintChipHTML(on){
  return '<span class="cg-hs' + (on ? ' on' : ' off') + '"><i aria-hidden="true">' + (on ? '✓' : '–') + '</i>자리 힌트' + (on ? '' : ' OFF') + '</span>';
}
/* v2.8.6: 상단 알약 한 덩어리 — 왼쪽 칸(🧭 도우미 표시 · 자리 힌트 ON/OFF) + 오른쪽 칸(🧩 남은 타일 N → 현황 팝업) */
/* v2.8.6: 알약 숫자 N = 기본판 덱(S.deck)에 남은 장 수 — 오른쪽 패널 「남은 타일 N장」과 항상 같은 값 (강 타일은 패널의 🌊 강 타일 줄·팝업 강 그룹에서 따로 센다) */
function cgTilesRemainCount(){ return (S && S.deck) ? S.deck.length : 0; }
function cgTilesBtnInner(n){
  return '<span class="hsum-cap"><span class="hsum-ic" aria-hidden="true">🧩</span>남은 타일</span>' +
    '<span class="cg-htn' + (n ? '' : ' zero') + '" id="cgTilesN">' + n + '</span>' +
    '<span class="cg-hcaret" aria-hidden="true">▸</span>';
}
function cgHintToggleHTML(){
  if (!S || S.screen !== 'game' || !S.players || !S.players.length) return '';
  var oi = cgHintOwnerIdx();
  var on = cgPlayerHint(oi);
  var pname = playerName(oi);
  var n = cgTilesRemainCount();
  return '<div class="cg-hmid">' +
    '<div class="cg-hgrp" role="group" aria-label="도우미 표시·남은 타일">' +
      '<button type="button" class="cg-hseg" id="cgHintToggle" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + htmlEsc(pname) + ' 도우미 표시(배치 가능 자리 힌트) — 누르면 바로 ' + (on ? 'OFF' : 'ON') + '">' +
        '<span class="hsum-cap"><span class="hsum-ic" aria-hidden="true">🧭</span>도우미 표시</span>' + cgHintChipHTML(on) +
      '</button>' +
      '<button type="button" class="cg-hseg cg-tiles-seg" id="cgTilesBtn" aria-haspopup="dialog" title="전체 타일 중 남은 타일 현황 보기">' + cgTilesBtnInner(n) + '</button>' +
    '</div></div>';
}
function refreshHintToggle(){
  if (!root) return;
  var b = root.querySelector('#cgHintToggle');
  if (!b || !S || S.screen !== 'game' || !S.players || !S.players.length) return;
  var oi = cgHintOwnerIdx();
  var on = cgPlayerHint(oi);
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.setAttribute('title', playerName(oi) + ' 도우미 표시(배치 가능 자리 힌트) — 누르면 바로 ' + (on ? 'OFF' : 'ON'));
  b.innerHTML = '<span class="hsum-cap"><span class="hsum-ic" aria-hidden="true">🧭</span>도우미 표시</span>' + cgHintChipHTML(on);
  var tb = root.querySelector('#cgTilesBtn');
  if (tb) tb.innerHTML = cgTilesBtnInner(cgTilesRemainCount());
}
function toggleHint(){
  if (!S || S.screen !== 'game' || !S.players || !S.players.length) return;
  var oi = cgHintOwnerIdx();
  cgSetPlayerHint(oi, !cgPlayerHint(oi));
  updateAll();
  saveGame();
}
/* v2.7: 상단 헤더 아이콘 — 캐스캐디아의 cs-ico-book / cs-ico-shuffle 과 같은 모양·크기(1em=14px) */
var HDR_ICONS = {
  score: '<svg class="cg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="4.2" width="16.8" height="15.6" rx="2.6"/><path d="M3.6 9.6h16.8M9.6 9.6v10.2"/><path d="M13.2 13.4h4.2M13.2 16.8h3"/></svg>',
  book: '<svg class="cg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.2c2.8-.8 5.4-.4 8 1.2 2.6-1.6 5.2-2 8-1.2v13.4c-2.8-.8-5.4-.4-8 1.2-2.6-1.6-5.2-2-8-1.2z"/><path d="M12 6.4v13.4" stroke-width="1.8"/></svg>',
  shuffle: '<svg class="cg-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h4.4c4.6 0 5.6 10 10.2 10H21M3 17h4.4c1.4 0 2.4-.9 3.3-2.2M21 7h-3.4c-1.4 0-2.4.9-3.3 2.2M18.2 4.2L21 7l-2.8 2.8M18.2 14.2L21 17l-2.8 2.8"/></svg>',
  undo: '<svg class="cg-uico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  rotate: '<svg class="cg-ric" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3.8v4.8h-4.8"/></svg>'
};
function cgHeader(){
  return '<header class="cg-top">' +
    '<button type="button" class="cg-homebtn" data-bg-hdr="home" title="홈으로">← 홈</button>' +
    '<div class="cg-brand"><span class="cg-bico" aria-hidden="true">🏰</span><b>카르카손</b></div>' +
    (cgHintToggleHTML() || '<span class="cg-spacer"></span>') +
    '<button type="button" class="cg-btn" data-bg-hdr="score">' + HDR_ICONS.score + ' 점수표</button>' +
    '<button type="button" class="cg-btn" data-bg-hdr="manual">' + HDR_ICONS.book + ' 설명서</button>' +
    '<button type="button" class="cg-btn gold" data-bg-hdr="new">' + HDR_ICONS.shuffle + ' 새 게임</button>' +
  '</header>';
}
function hexToRgba(hex, a){
  var h = String(hex || '').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var n = parseInt(h, 16);
  if (isNaN(n)) return 'rgba(0,0,0,' + a + ')';
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

/* v2.7: 점수표 모달 — 도로 / 성 / 수도원 / 들판 */
var scoreModalEl = null;
function scoreModalHTML(){
  function terr(kind, name){ return '<span class="cg-terrain"><span class="cg-tbadge">' + roleBadgeSVG(kind) + '</span>' + name + '</span>'; }
  return '<div class="cg-modal-back" id="cgScoreModal">' +
    '<div class="cg-modal-card" role="dialog" aria-modal="true" aria-labelledby="cgScoreTitle">' +
      '<div class="cg-modal-head">' +
        '<div class="cg-modal-title" id="cgScoreTitle">' + HDR_ICONS.score + ' 점수표</div>' +
        '<button type="button" class="cg-modal-close" id="cgScoreClose">닫기 ✕</button>' +
      '</div>' +
      '<div class="cg-modal-sub">카르카손 기본판 · 완성된 지형은 바로 점수가 되고, 미완성 지형과 들판(농부)은 게임이 끝날 때 계산해요.</div>' +
      '<table class="cg-score-table">' +
        '<thead><tr><th>지형</th><th>완성했을 때</th><th>게임이 끝날 때 (미완성)</th></tr></thead>' +
        '<tbody>' +
          '<tr><td>' + terr('road', '도로') + '</td>' +
              '<td>길이 이어진 <b>타일 1장당 <span class="cg-pts">1점</span></b></td>' +
              '<td>타일 1장당 <b><span class="cg-pts">1점</span></b> (미완성도 같은 점수)</td></tr>' +
          '<tr><td>' + terr('city', '성') + '</td>' +
              '<td>타일 1장당 <b><span class="cg-pts">2점</span></b> + 방패 1개당 <b><span class="cg-pts">2점</span></b></td>' +
              '<td>타일 1장당 <b><span class="cg-pts">1점</span></b> + 방패 1개당 <b><span class="cg-pts">1점</span></b></td></tr>' +
          '<tr><td>' + terr('cloister', '수도원') + '</td>' +
              '<td>수도원 타일을 포함한 <b>3×3(9칸)이 모두 차면 <span class="cg-pts">9점</span></b></td>' +
              '<td>수도원을 둘러싼 타일 1장당 <b><span class="cg-pts">1점</span></b> (수도원 자기 타일 포함)</td></tr>' +
          '<tr><td>' + terr('field', '들판') + '</td>' +
              '<td>— (농부는 게임 끝에만 점수)</td>' +
              '<td>들판에 닿은 <b>완성된 성 1개당 <span class="cg-pts">3점</span></b></td></tr>' +
        '</tbody>' +
      '</table>' +
      '<div class="cg-modal-note">※ 미완성 지형은 게임이 끝났을 때만 점수로 계산해요. 성 하나에 미플이 여럿이면 미플이 더 많은 사람이 점수를 받아요. 들판은 「농부 규칙」을 켰을 때만 계산해요.</div>' +
    '</div></div>';
}
function closeScoreModal(){
  if (scoreModalEl && scoreModalEl.parentNode) scoreModalEl.parentNode.removeChild(scoreModalEl);
  scoreModalEl = null;
}
function openScoreModal(){
  if (!root) return;
  closeScoreModal();
  var host = root.querySelector('.cg-root') || root;
  host.insertAdjacentHTML('beforeend', scoreModalHTML());
  scoreModalEl = host.querySelector('#cgScoreModal');
  if (!scoreModalEl) return;
  var cl = scoreModalEl.querySelector('#cgScoreClose');
  if (cl) cl.addEventListener('click', closeScoreModal);
  scoreModalEl.addEventListener('click', function(e){ if (e.target === scoreModalEl) closeScoreModal(); });
}
/* ===== v2.8.6: 남은 타일 현황 팝업 =====
   - 남은 장 = 지금 덱(S.deck) + 강 덱(S.riverDeck)에 남아 있는 그 종류의 장 수 (지금 손에 든 뽑은 타일은 이미 나온 것)
   - 전체 장 = TILE[id].count (기본판 24종 합계 72 · 강 확장 10종 합계 12)
   - 0장인 종류도 숨기지 않고 회색(grayscale)으로 그 자리에 남긴다 → 타일 위치가 바뀌지 않아 빨리 훑을 수 있다 */
var tilesModalEl = null;
function cgTileGroups(){
  var rem = {};
  (S && S.deck ? S.deck : []).forEach(function(id){ rem[id] = (rem[id] || 0) + 1; });
  (S && S.riverDeck ? S.riverDeck : []).forEach(function(id){ rem[id] = (rem[id] || 0) + 1; });
  var base = [], river = [], bt = 0, br = 0, rt = 0, rr = 0;
  Object.keys(TILE).forEach(function(id){
    var t = TILE[id], r = rem[id] || 0;
    var row = { id:id, name:TILE_NAME[id] || id, total:t.count, remain:r };
    if (t.river){ river.push(row); rt += t.count; rr += r; }
    else { base.push(row); bt += t.count; br += r; }
  });
  return { base:base, river:river, baseTotal:bt, baseRemain:br, riverTotal:rt, riverRemain:rr };
}
function cgTileCellHTML(row){
  var zero = row.remain <= 0;
  return '<div class="cg-tcell' + (zero ? ' zero' : '') + '" data-tile="' + row.id + '" data-remain="' + row.remain + '" data-total="' + row.total + '" title="' + htmlEsc(row.name) + ' — 남음 ' + row.remain + ' / ' + row.total + '장">' +
    '<div class="cg-tart"><div class="cg-tart-in">' + tileSVG(row.id, 0) + '</div>' +
      '<span class="cg-tcnt' + (zero ? ' zero' : '') + '"><b>' + row.remain + '</b><i>/' + row.total + '</i></span></div>' +
    '<div class="cg-tname">' + htmlEsc(row.name) + '</div>' +
  '</div>';
}
function tilesModalHTML(){
  var g = cgTileGroups();
  var riverOn = !!(S && S.riverOn);
  var baseTypesLeft = g.base.filter(function(r){ return r.remain > 0; }).length;
  var riverTypesLeft = g.river.filter(function(r){ return r.remain > 0; }).length;
  var sum = '<span class="cg-sumpill base">전체 남음 <b>' + g.baseRemain + '</b> <i>/ ' + g.baseTotal + '장</i></span>' +
    (riverOn ? '<span class="cg-sumpill river">🌊 강 타일 <b>' + g.riverRemain + '</b> <i>/ ' + g.riverTotal + '장</i></span>' : '');
  var baseHead = '<div class="cg-tgroup-head"><span class="cg-tgroup-name">기본판 타일</span>' +
    '<span class="cg-tgroup-count">' + g.base.length + '종 중 <b>' + baseTypesLeft + '종</b> 남음</span></div>';
  var html = '<div class="cg-modal-back cg-tiles-back" id="cgTilesModal">' +
    '<div class="cg-tiles-card" role="dialog" aria-modal="true" aria-labelledby="cgTilesTitle">' +
      '<div class="cg-tiles-head">' +
        '<div class="cg-tiles-title" id="cgTilesTitle"><span class="cg-tiles-ico" aria-hidden="true">🧩</span>남은 타일 현황</div>' +
        sum +
        '<button type="button" class="cg-modal-close" id="cgTilesClose">닫기 ✕</button>' +
      '</div>' +
      '<div class="cg-tiles-sub">전체 타일 종류를 한 화면에 — 남은 타일은 선명하게, 다 나온 타일은 회색으로 보여 줘요.</div>' +
      '<section class="cg-tgroup" data-group="base">' + baseHead +
        '<div class="cg-tgrid base">' + g.base.map(cgTileCellHTML).join('') + '</div>' +
      '</section>';
  if (riverOn){
    html += '<section class="cg-tgroup" data-group="river">' +
      '<div class="cg-tgroup-head"><span class="cg-tgroup-name">🌊 강 확장</span>' +
      '<span class="cg-tgroup-count">' + g.river.length + '종 중 <b>' + riverTypesLeft + '종</b> 남음</span></div>' +
      '<div class="cg-tgrid river">' + g.river.map(cgTileCellHTML).join('') + '</div>' +
    '</section>';
  }
  html += '<div class="cg-tiles-foot">' +
      '<span><i class="dot ok"></i><b>선명한 타일</b> = 아직 뽑을 수 있어요</span>' +
      '<span><i class="dot off"></i><b>회색 타일</b> = 다 나와서 남은 장 0</span>' +
      '<span><b>배지 2/4</b> = 남은 2장 / 전체 4장</span>' +
    '</div>' +
    '</div></div>';
  return html;
}
function closeTilesModal(){
  if (tilesModalEl && tilesModalEl.parentNode) tilesModalEl.parentNode.removeChild(tilesModalEl);
  tilesModalEl = null;
}
function openTilesModal(){
  if (!root || !S || S.screen !== 'game') return;
  closeTilesModal();
  var host = root.querySelector('.cg-root') || root;
  host.insertAdjacentHTML('beforeend', tilesModalHTML());
  tilesModalEl = host.querySelector('#cgTilesModal');
  if (!tilesModalEl) return;
  var cl = tilesModalEl.querySelector('#cgTilesClose');
  if (cl) cl.addEventListener('click', closeTilesModal);
  tilesModalEl.addEventListener('click', function(e){ if (e.target === tilesModalEl) closeTilesModal(); });
}
var CG_KEY_BOUND = false;
function bindKeyOnce(){
  if (CG_KEY_BOUND) return;
  CG_KEY_BOUND = true;
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && scoreModalEl) closeScoreModal();
    if (e.key === 'Escape' && tilesModalEl) closeTilesModal();   /* v2.8.6: 남은 타일 팝업 */
  });
}

function renderSetup(){
  injectStyle();
  cgClearBadTap();   /* v2.8.4: 설정으로 돌아가면 못 놓는 칸 피드백 정리 */
  S = null;
  ensurePrefsColors();
  var html = '' +
  '<div class="cg-root">' +
    cgHeader() +
    '<div class="cg-body">' +
    '<div class="cg-setup"><div class="cg-setup-card">' +
      '<div class="cg-setup-head">' +
        '<div class="cg-logo-badge" aria-hidden="true">🏰</div>' +
        '<div><div class="cg-logo">카르카손</div>' +
        '<div class="cg-tag">타일을 이어 성 · 길 · 수도원을 완성하고, 미플을 놓아 점수를 얻어요!</div></div>' +
      '</div>' +
      '<div class="cg-set-row"><div class="cg-set-label">인원수</div><div class="cg-seg cg-seg-n" id="cgSetN">' +
        '<button type="button" class="cg-seg-btn cg-ai-segbtn' + (prefs.vsAI ? ' on' : '') + '" data-ai="1">1인 (vs AI)</button>' +
        [2,3,4,5].map(function(n){ return '<button type="button" class="cg-seg-btn' + (!prefs.vsAI && n === prefs.n ? ' on' : '') + '" data-n="' + n + '">' + n + '명</button>'; }).join('') +
      '</div></div>' +
      '<div class="cg-set-row"><div class="cg-set-label">플레이어</div><div>' +
        '<div class="cg-set-players" id="cgSetPlayers"></div>' +
        '<div class="cg-ext-hint">🧭 <b>자리 힌트</b> ON이면 놓을 수 있는 칸에 점선 타일이 보여요. OFF면 표시 없이 빈 칸을 직접 눌러 놓아요.</div>' +
      '</div></div>' +
      (prefs.vsAI ? '<div class="cg-set-row cg-set-air"><div class="cg-set-label">AI 난이도</div>' +
        '<div class="cg-ai-levels" id="cgSetAiLv">' +
          ['easy','normal','hard'].map(function(k){ var L = CG_AI_LV[k]; return '<button type="button" class="cg-ai-lvbtn' + (prefs.aiLevel === k ? ' on' : '') + '" data-lv="' + k + '" aria-pressed="' + (prefs.aiLevel === k ? 'true' : 'false') + '"><b>' + L.label + '</b><small>' + L.desc + '</small></button>'; }).join('') +
        '</div></div>' : '') +
      '<div class="cg-set-row"><div class="cg-set-label">확장 규칙</div>' +
        '<div><div class="cg-ext-grid">' +
          '<button type="button" id="cgSetRiver" class="cg-ext-btn' + (prefs.river ? ' on' : '') + '" aria-pressed="' + (prefs.river ? 'true' : 'false') + '">' +
            '<span class="ic" aria-hidden="true">🌊</span><span class="tx"><b>강 확장</b><small>강 타일 12장 · 샘 → 호수</small></span><span class="sw">' + (prefs.river ? '켜짐' : '꺼짐') + '</span></button>' +
          '<button type="button" id="cgSetFarmers" class="cg-ext-btn' + (prefs.farmers ? ' on' : '') + '" aria-pressed="' + (prefs.farmers ? 'true' : 'false') + '">' +
            '<span class="ic" aria-hidden="true">🌾</span><span class="tx"><b>농부 규칙</b><small>들판에 농부 미플 · 게임 끝에 성 1개당 3점</small></span><span class="sw">' + (prefs.farmers ? '켜짐' : '꺼짐') + '</span></button>' +
        '</div>' +
        '<div class="cg-ext-hint">강은 열린 강 끝에 옆·아래로만 이어 가고 같은 방향 연속 굽이는 안 돼요. · 농부 규칙을 끄면 들판에는 미플을 놓지 않아요.</div></div>' +
      '</div>' +
      '<div class="cg-set-flow"><span>① 타일 놓기</span><span>→</span><span>② 미플 놓기 (선택)</span><span>→</span><span>③ 완성된 길·성·수도원 점수</span></div>' +
      '<button type="button" id="cgSetStart" class="pill-btn primary cg-start-btn">게임 시작 ▶</button>' +
    '</div></div>' +
    '</div>' +
  '</div>';
  root.innerHTML = html;

  var pbox = root.querySelector('#cgSetPlayers');
  function drawPlayers(){
    pbox.innerHTML = '';
    for (var i=0; i<prefs.n; i++){
      var row = document.createElement('div');
      row.className = 'cg-prow-set' + (prefs.vsAI && i === 1 ? ' cg-prow-ai' : '');
      var dot = document.createElement('span');
      dot.className = 'cg-dot';
      dot.style.background = COLORS[prefs.colors[i]].main;
      dot.title = COLORS[prefs.colors[i]].name;
      row.appendChild(dot);
      if (prefs.vsAI && i === 1){
        /* v2.8 — AI 자리: 이름 입력·색 고르기 대신 고정 안내 */
        var aiTag = document.createElement('span');
        aiTag.className = 'cg-ai-name';
        aiTag.textContent = '🤖 AI 플레이어 · ' + (CG_AI_LV[prefs.aiLevel] || CG_AI_LV.normal).label;
        row.appendChild(aiTag);
        var aiNote = document.createElement('span');
        aiNote.className = 'cg-ai-note';
        aiNote.textContent = 'AI가 놓은 타일·미플은 보드에서 강조되고, 「차례 넘기기 ➜」로 내 차례로 넘어가요';
        row.appendChild(aiNote);
        pbox.appendChild(row);
        continue;
      }

      var inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'cg-name-in';
      inp.maxLength = 10;
      inp.value = prefName(i);
      inp.setAttribute('data-p', i);
      inp.setAttribute('aria-label', '플레이어 ' + (i+1) + ' 이름');
      inp.setAttribute('autocomplete', 'off');
      inp.setAttribute('autocorrect', 'off');
      inp.setAttribute('spellcheck', 'false');
      inp.addEventListener('input', function(e){
        var pi = +e.target.getAttribute('data-p');
        prefs.names[pi] = e.target.value;
      });
      inp.addEventListener('blur', function(e){
        var pi = +e.target.getAttribute('data-p');
        if (!String(e.target.value).trim()) { prefs.names[pi] = ''; e.target.value = '플레이어 ' + (pi+1); }
      });
      row.appendChild(inp);

      /* v2.8.3: 플레이어별 「자리 힌트」 ON/OFF 토글 (기본 ON) */
      var hintOn = prefs.hints[i] !== false;
      var hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'cg-hintbtn' + (hintOn ? ' on' : '');
      hintBtn.setAttribute('data-hint', i);
      hintBtn.setAttribute('aria-pressed', hintOn ? 'true' : 'false');
      hintBtn.title = '플레이어 ' + (i+1) + ' — 배치 가능 자리 힌트 ' + (hintOn ? 'ON' : 'OFF');
      hintBtn.innerHTML = '<span class="ic" aria-hidden="true">🧭</span><span class="lb">자리 힌트</span><span class="sw">' + (hintOn ? 'ON' : 'OFF') + '</span>';
      (function(pi){
        hintBtn.addEventListener('click', function(){
          prefs.hints[pi] = prefs.hints[pi] === false;
          drawPlayers();
        });
      })(i);
      row.appendChild(hintBtn);

      var colors = document.createElement('div');
      colors.className = 'cg-colors';
      COLOR_ORDER.forEach(function(ck){
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cg-dotchip' + (prefs.colors[i] === ck ? ' on' : '');
        b.style.background = COLORS[ck].main;
        b.title = COLORS[ck].name;
        b.setAttribute('data-p', i);
        b.setAttribute('data-c', ck);
        b.setAttribute('aria-label', COLORS[ck].name + ' 선택');
        b.setAttribute('aria-pressed', prefs.colors[i] === ck ? 'true' : 'false');
        if (prefs.colors[i] === ck) b.textContent = '✓';
        (function(pi){
          b.addEventListener('click', function(){
            if (prefs.vsAI){
              /* v2.8.1: 1인 vs AI — 사람이 AI와 같은 색을 고르면 AI가 남은 다른 색으로 자동 교체 */
              if (pi === 0){
                prefs.colors[0] = ck;
                if (prefs.colors[1] === ck) prefs.colors[1] = cgFirstFreeColor([ck]);
              } else prefs.colors[pi] = ck;
              if (prefs.colors[0] === prefs.colors[1]) prefs.colors[1] = cgFirstFreeColor([prefs.colors[0]]);
            } else {
              var j = prefs.colors.indexOf(ck);
              if (j >= 0 && j !== pi){ var t = prefs.colors[pi]; prefs.colors[pi] = ck; prefs.colors[j] = t; }
              else prefs.colors[pi] = ck;
            }
            drawPlayers();
          });
        })(i);
        colors.appendChild(b);
      });
      row.appendChild(colors);
      pbox.appendChild(row);
    }
  }
  drawPlayers();

  root.querySelector('#cgSetN').addEventListener('click', function(e){
    var ab = e.target.closest('[data-ai]');
    if (ab){ prefs.vsAI = true; prefs.n = 2; ensurePrefsColors(); renderSetup(); return; }
    var b = e.target.closest('[data-n]'); if (!b) return;
    prefs.vsAI = false;
    prefs.n = +b.getAttribute('data-n');
    ensurePrefsColors();
    renderSetup();
  });
  var aiLvWrap = root.querySelector('#cgSetAiLv');
  if (aiLvWrap) aiLvWrap.addEventListener('click', function(e){
    var b = e.target.closest('[data-lv]'); if (!b) return;
    var lv = b.getAttribute('data-lv');
    if (CG_AI_LV[lv]) prefs.aiLevel = lv;
    renderSetup();
  });
  root.querySelector('#cgSetRiver').addEventListener('click', function(){
    prefs.river = !prefs.river;
    renderSetup();
  });
  root.querySelector('#cgSetFarmers').addEventListener('click', function(){
    prefs.farmers = !prefs.farmers;
    renderSetup();
  });
  root.querySelector('#cgSetStart').addEventListener('click', startGame);
}

/* =========================================================
   6. 화면 — 게임
   ========================================================= */
/* v2.5: 역할 배지 4종 — 14~16px에서도 한눈에 구분되는 단순 단색(플랫) SVG 실루엣. 이모지 사용 안 함.
   성=파란 바탕+흰 성벽 톱니 · 길=회갈색 바탕+흰 굽은 도로와 점선 중앙선 · 들판=진한 초록 바탕+노란 밀 이삭 · 수도원=보라 바탕+흰 십자가 달린 예배당 */
var KIND_META = {
  city:     { terrain:'성',     label:'기사',   color:'#2D63C4' },
  road:     { terrain:'길',     label:'강도',   color:'#6E563B' },
  cloister: { terrain:'수도원', label:'수도승', color:'#6B3FA0' },
  field:    { terrain:'들판',   label:'농부',   color:'#266934' }
};
var BADGE_ART = {
  /* v2.6: 성(기사) 배지만 y 13~25.5(중심 19.25) → 3.25 위로 올려 9.75~22.25(중심 16.0) 세로 정중앙 보정. 다른 3종 배지는 그대로 */
  city: '<path fill="#fff" fill-rule="evenodd" d="M6.5 22.25V9.75H10.6V13.75H13.5V9.75H18.5V13.75H21.4V9.75H25.5V22.25ZM13.9 22.25V18.25A2.1 2.1 0 0 1 18.1 18.25V22.25Z"/>',
  road: '<path d="M11.5 28.6C11.5 21.6 20.5 20.6 20.5 13.6C20.5 9 18.4 6.6 16 3.4" fill="none" stroke="#fff" stroke-width="9.6" stroke-linecap="round"/>' +
        '<path d="M11.5 28.6C11.5 21.6 20.5 20.6 20.5 13.6C20.5 9 18.4 6.6 16 3.4" fill="none" stroke="#6E563B" stroke-width="2.6" stroke-dasharray="2.6 3"/>',
  field: '<path d="M16 28.6V9.4" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>' +
         '<g fill="#FFFFFF">' +
         '<ellipse cx="16" cy="6.2" rx="2.3" ry="3.8"/>' +
         '<ellipse cx="13.5" cy="10.4" rx="3.6" ry="2" transform="rotate(-122 13.5 10.4)"/>' +
         '<ellipse cx="18.5" cy="10.4" rx="3.6" ry="2" transform="rotate(-58 18.5 10.4)"/>' +
         '<ellipse cx="13.5" cy="15.3" rx="3.6" ry="2" transform="rotate(-122 13.5 15.3)"/>' +
         '<ellipse cx="18.5" cy="15.3" rx="3.6" ry="2" transform="rotate(-58 18.5 15.3)"/>' +
         '<ellipse cx="13.5" cy="20.2" rx="3.6" ry="2" transform="rotate(-122 13.5 20.2)"/>' +
         '<ellipse cx="18.5" cy="20.2" rx="3.6" ry="2" transform="rotate(-58 18.5 20.2)"/>' +
         '</g>',
  cloister: '<g fill="#fff"><path d="M15.1 3h1.8v7.6h-1.8z"/><path d="M12.3 5.5h7.4v1.8h-7.4z"/><path d="M16 9.6l8.4 8.4H7.6z"/><rect x="10" y="17.6" width="12" height="8.4"/></g>' +
            '<path fill="#6B3FA0" d="M13.9 26V21.7a2.1 2.1 0 0 1 4.2 0V26z"/>'
};
function roleBadgeSVG(kind){
  var k = BADGE_ART[kind] ? kind : 'field';
  return '<svg class="cg-rb" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
    '<circle cx="16" cy="16" r="16" fill="' + KIND_META[k].color + '"/>' + BADGE_ART[k] + '</svg>';
}
function meepleHTML(m, extra){
  var col = S.players[m.p].color;
  var left = (m.x + m.a[0]) * CELL, top = (m.y + m.a[1]) * CELL;
  var farmer = m.kind === 'field';
  var sz = 27, h = 29;
  var meta = KIND_META[m.kind] || KIND_META.field;
  var attrs = '';
  if (extra && extra.attr){
    for (var k in extra.attr) attrs += ' ' + k + '="' + htmlEsc(extra.attr[k]) + '"';
  }
  return '<div class="cg-meeple k-' + m.kind + (farmer ? ' farmer' : '') + (extra && extra.cls ? ' ' + extra.cls : '') + '"' + attrs + ' style="left:' + left.toFixed(1) + 'px;top:' + top.toFixed(1) + 'px;width:' + sz + 'px;height:' + h + 'px;margin-left:' + (-sz / 2) + 'px;margin-top:' + (-h + 7) + 'px;--kc:' + meta.color + '" title="' + COLORS[col].name + ' ' + meta.label + '">' +
    '<div class="cg-mbody">' + svgMeeple(col) + '</div>' +
    '<span class="cg-mbadge">' + roleBadgeSVG(m.kind) + '</span></div>';
}
/* v2.7: 놓을 자리는 오른쪽 「뽑은 타일」 112px 타일 위에 고스트 미플 마커로 표시한다.
   드래그용 미플 1개를 바로 옆 타일 위 원하는 자리로 짧게 끌어 놓으면 자석처럼 붙는다(맵 드래그·마커 탭 배치 없음). */
var MD = null;        // 미플 끌어놓기 상태 { pid, node, ptype, proxy, touch, line, lineEl }
function findOpt(node){
  if (!S || !S.opts) return null;
  for (var i = 0; i < S.opts.length; i++) if (S.opts[i].node === node) return S.opts[i];
  return null;
}
function dragAllowed(){
  return !!(S && S.screen === 'game' && S.step === 'meeple' && S.placed && S.opts && S.opts.length && S.players[S.cur].meeples > 0);
}
function previewMarkerHTML(o){
  var cls = 'cg-mk cg-pmk' + (o.kind === 'field' ? ' is-field' : '');
  return '<div class="' + cls + '" data-node="' + o.node + '" data-kind="' + o.kind + '" style="left:' + (o.a[0] * 100).toFixed(2) + '%;top:' + (o.a[1] * 100).toFixed(2) + '%">' + ghostSVG() + '</div>';
}
function silhouetteSVG(){
  return '<svg viewBox="0 0 64 68" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<path d="' + MEEPLE_OUTLINE + '" fill="rgba(190,160,120,.14)" stroke="#B7A181" stroke-width="3.2" stroke-linejoin="round" stroke-dasharray="6 4.5"/></svg>';
}
function previewMarkers(){
  return ui.preview ? ui.preview.querySelectorAll('.cg-mk') : [];
}
function refreshBar(){
  if (!S || !ui.roleBox) return;
  var meepleStep = (S.step === 'meeple');
  var endStep = (S.step === 'end');
  var stuckStep = !!(S.step === 'place' && S.current && S.current.noPlace);
  if (ui.skip) ui.skip.hidden = !meepleStep;
  if (ui.next) ui.next.hidden = !endStep;
  if (ui.discard) ui.discard.hidden = !stuckStep;
  if (ui.deck) ui.deck.classList.toggle('stuck', stuckStep);
  if (!S.placed){
    ui.roleBox.innerHTML = stuckStep ? '<span class="cg-stuck-note">어느 곳에도 놓을 수 없어요</span>' : '';
    return;
  }
  var pl = S.players[S.cur];
  if (pl.meeples <= 0){
    ui.roleBox.innerHTML = '<span class="cg-mytempty">미플 없음</span>';
    return;
  }
  if (!meepleStep){ ui.roleBox.innerHTML = ''; return; }
  var opt = (MD && MD.node) ? findOpt(MD.node) : null;
  if (opt){
    var k = KIND_META[opt.kind] || KIND_META.field;
    ui.roleBox.innerHTML = '<span class="role-pill">' + roleBadgeSVG(opt.kind) + '<span>' + k.terrain + ' · ' + k.label + '</span></span>';
  } else {
    ui.roleBox.innerHTML = '<span class="cg-mytcap">뽑은 타일로 끌어 놓기</span>';
  }
}
function clearDragNodes(){
  if (!MD) return;
  window.removeEventListener('pointermove', moveMeepleDrag);
  window.removeEventListener('pointerup', endMeepleDrag);
  window.removeEventListener('pointercancel', endMeepleDrag);
  [MD.proxy, MD.touch, MD.line].forEach(function(el){ if (el && el.parentNode) el.parentNode.removeChild(el); });
  MD = null;
  if (ui && ui.preview) ui.preview.classList.remove('armed');
}
function beginMeepleDrag(e){
  if (!dragAllowed() || MD) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  var pl = S.players[S.cur];
  MD = { pid: e.pointerId, node: null, ptype: e.pointerType || 'mouse', proxy: null, touch: null, line: null, lineEl: null };
  document.body.insertAdjacentHTML('beforeend',
    '<svg class="cg-snap-line" width="100%" height="100%"><line x1="0" y1="0" x2="0" y2="0" stroke="#ffffff" stroke-width="2.4" stroke-dasharray="4 5" stroke-linecap="round" opacity=".95"/></svg>' +
    '<div class="cg-touch"></div><div class="cg-dragmeeple">' + svgMeeple(pl.color) + '</div>');
  var lines = document.body.querySelectorAll('.cg-snap-line');
  var touches = document.body.querySelectorAll('.cg-touch');
  var proxies = document.body.querySelectorAll('.cg-dragmeeple');
  MD.line = lines[lines.length - 1] || null;
  MD.lineEl = MD.line ? MD.line.querySelector('line') : null;
  MD.touch = touches[touches.length - 1] || null;
  MD.proxy = proxies[proxies.length - 1] || null;
  if (MD.line) MD.line.style.display = 'none';
  window.addEventListener('pointermove', moveMeepleDrag);
  window.addEventListener('pointerup', endMeepleDrag);
  window.addEventListener('pointercancel', endMeepleDrag);
  moveMeepleDrag(e);
}
function moveMeepleDrag(e){
  if (!MD || (e.pointerId !== undefined && e.pointerId !== MD.pid)) return;
  if (!S || S.step !== 'meeple' || !ui.preview) return;
  var px = e.clientX, py = e.clientY;
  if (MD.proxy){ MD.proxy.style.left = px.toFixed(1) + 'px'; MD.proxy.style.top = py.toFixed(1) + 'px'; }
  if (MD.touch){ MD.touch.style.left = px.toFixed(1) + 'px'; MD.touch.style.top = py.toFixed(1) + 'px'; }
  var mks = previewMarkers();
  var target = null, targetC = null, bestD = 1e9;
  for (var i = 0; i < mks.length; i++){
    var r = mks[i].getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var d = Math.hypot(px - cx, py - cy);
    if (d < bestD){ bestD = d; target = mks[i]; targetC = { cx: cx, cy: cy }; }
  }
  var snapPx = (MD.ptype === 'touch') ? 42 : 32;
  if (bestD > snapPx){ target = null; targetC = null; }
  MD.node = target ? target.getAttribute('data-node') : null;
  for (var j = 0; j < mks.length; j++){
    var isT = (mks[j] === target);
    mks[j].classList.toggle('snap', isT);
    mks[j].classList.toggle('dim', !!target && !isT);
  }
  if (target && MD.line && MD.lineEl && targetC){
    MD.line.style.display = '';
    MD.lineEl.setAttribute('x1', px.toFixed(1)); MD.lineEl.setAttribute('y1', (py - 12).toFixed(1));
    MD.lineEl.setAttribute('x2', targetC.cx.toFixed(1)); MD.lineEl.setAttribute('y2', targetC.cy.toFixed(1));
  } else if (MD.line){ MD.line.style.display = 'none'; }
  if (ui.preview) ui.preview.classList.toggle('armed', !!target);
  refreshBar();
}
function endMeepleDrag(e){
  if (!MD) return;
  if (e && e.pointerId !== undefined && e.pointerId !== MD.pid) return;
  var node = MD.node;
  clearDragNodes();
  if (S) S.suppressClickUntil = Date.now() + 350;
  if (node && dragAllowed()){
    placeMeeple(node);
  } else if (S && S.screen === 'game'){
    updateAll();
  }
}

function renderGame(){
  injectStyle();
  closeTilesModal();   /* v2.8.6: 화면을 다시 그리면 남은 타일 팝업도 정리 */
  cgClearBadTap();   /* v2.8.4: 다시 그리기 전에 못 놓는 칸 피드백 타이머·알약 정리 */
  root.innerHTML = '' +
  '<div class="cg-root">' +
    cgHeader() +
    '<div class="cg-body">' +
    '<div class="cg-game">' +
      '<div class="cg-board-wrap" id="cgBoardWrap">' +
        '<div class="cg-plane" id="cgPlane"></div>' +
        '<div class="cg-badtap-pill" id="cgBadTapPill" role="status" aria-live="polite" hidden></div>' +
        '<div class="cg-zoom">' +
          '<button type="button" data-z="in" aria-label="확대">＋</button>' +
          '<button type="button" data-z="out" aria-label="축소">－</button>' +
          '<button type="button" data-z="fit" aria-label="전체 보기">⤢</button>' +
        '</div>' +
      '</div>' +
      '<aside class="cg-panel" id="cgPanel">' +
        '<section class="cg-turn">' +
          '<div class="cg-turn-who"><span class="cg-dot" id="cgTurnDot"></span><span id="cgTurnName">차례</span>' +
            '<button type="button" id="cgUndo" class="cg-undo" disabled>' + HDR_ICONS.undo + '<span id="cgUndoLab">되돌리기</span></button></div>' +
        '</section>' +
        '<section class="cg-ai" id="cgAiBanner" hidden></section>' +
        '<section class="cg-players" id="cgPlayers"></section>' +
        '<section class="cg-draw" id="cgDraw">' +
          '<div class="cg-draw-head">뽑은 타일 <span class="cg-src" id="cgDrawSrc"></span></div>' +
          '<div class="cg-draw-body">' +
            '<div class="cg-preview" id="cgPreview"></div>' +
            '<div class="cg-draw-side" id="cgDrawSide">' +
              '<button type="button" class="cg-rot-btn" id="cgRotate">' + HDR_ICONS.rotate + '<span>회전</span></button>' +
              '<div class="cg-mytray" id="cgMyTray" hidden></div>' +
              '<div class="cg-rolebox" id="cgRoleBox" aria-live="polite"></div>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="cg-deck" id="cgDeck">' +
          '<div class="cg-deck-info">' +
            '<div class="cg-deck-row"><span>남은 타일</span><b id="cgDeckMain">0</b><span>장</span></div>' +
            '<div class="cg-deck-row cg-deck-river" id="cgDeckRiver" hidden><span>🌊 강 타일</span><b id="cgDeckRiverN">0</b><span>장</span></div>' +
          '</div>' +
          '<div class="cg-deck-act">' +
            '<button type="button" class="cg-skipbtn" id="cgSkip" hidden>미플 건너뛰기</button>' +
            '<button type="button" class="cg-nextbtn" id="cgNext" hidden>차례 넘기기 ➜</button>' +
            '<button type="button" class="cg-discardbtn" id="cgDiscard" hidden>놓을 곳이 없어요 → 이 타일 버리고 다시 뽑기</button>' +
          '</div>' +
        '</section>' +
        '<section class="cg-log" id="cgLog"></section>' +
      '</aside>' +
    '</div>' +
    '</div>' +
  '</div>';

  ui = {
    root: root.querySelector('.cg-root'),
    panel: root.querySelector('#cgPanel'),
    aiBanner: root.querySelector('#cgAiBanner'),
    boardWrap: root.querySelector('#cgBoardWrap'),
    plane: root.querySelector('#cgPlane'),
    badTapPill: root.querySelector('#cgBadTapPill'),
    turnDot: root.querySelector('#cgTurnDot'),
    turnName: root.querySelector('#cgTurnName'),
    undo: root.querySelector('#cgUndo'),
    undoLab: root.querySelector('#cgUndoLab'),
    draw: root.querySelector('#cgDraw'),
    preview: root.querySelector('#cgPreview'),
    drawSrc: root.querySelector('#cgDrawSrc'),
    drawSide: root.querySelector('#cgDrawSide'),
    rotate: root.querySelector('#cgRotate'),
    myTray: root.querySelector('#cgMyTray'),
    roleBox: root.querySelector('#cgRoleBox'),
    skip: root.querySelector('#cgSkip'),
    next: root.querySelector('#cgNext'),
    discard: root.querySelector('#cgDiscard'),
    deck: root.querySelector('#cgDeck'),
    deckMain: root.querySelector('#cgDeckMain'),
    deckRiver: root.querySelector('#cgDeckRiver'),
    deckRiverN: root.querySelector('#cgDeckRiverN'),
    players: root.querySelector('#cgPlayers'),
    log: root.querySelector('#cgLog'),
    logKey: null
  };

  ui.undo.addEventListener('click', function(){ undo(); });
  ui.rotate.addEventListener('click', function(){
    if (!S || S.step !== 'place' || !S.current) return;
    S.rot = (S.rot + 1) % 4;
    updateAll();
    saveGame();
  });
  ui.skip.addEventListener('click', skipMeeple);
  ui.next.addEventListener('click', nextTurn);
  if (ui.discard) ui.discard.addEventListener('click', function(){ discardUnplaceable(); });
  /* v2.8.3: 상단 「🧭 도우미 표시」 알약 — 누르면 지금 플레이어의 자리 힌트를 즉시 ON/OFF */
  var hintToggleEl = root.querySelector('#cgHintToggle');
  if (hintToggleEl) hintToggleEl.addEventListener('click', toggleHint);
  /* v2.8.6: 같은 알약 오른쪽 칸 「🧩 남은 타일 N」 — 누르면 남은 타일 현황 팝업 */
  var tilesBtnEl = root.querySelector('#cgTilesBtn');
  if (tilesBtnEl) tilesBtnEl.addEventListener('click', openTilesModal);

  /* v2.7: 미플은 「뽑은 타일」 오른쪽의 큼직한 미플 1개를 112px 타일 위로 짧게 끌어 놓는다(드래그만, 탭 배치 없음) */
  ui.drawSide.addEventListener('pointerdown', function(e){
    if (!dragAllowed()) return;
    var mp = e.target.closest ? e.target.closest('.cg-bigmeeple') : null;
    if (!mp) return;
    beginMeepleDrag(e);
  });

  /* v2.8.3: 클릭은 보드 전체(.cg-board-wrap)에서 받는다 — 자리 힌트 OFF면 .cg-mark(점선 타일)가 없어 빈 칸 클릭이
     .cg-plane 이 아니라 .cg-board-wrap 에 닿기 때문. 마커 클릭은 그대로, 빈 칸이면 유효한 칸일 때만 놓는다 */
  ui.boardWrap.addEventListener('click', function(e){
    if (!S || S.screen !== 'game') return;
    if (e.target.closest && e.target.closest('.cg-zoom')) return;
    if (S.dragMoved || (S.suppressClickUntil && Date.now() < S.suppressClickUntil)) return;
    var mk = e.target.closest ? e.target.closest('.cg-mark') : null;
    if (mk){
      var c = mk.getAttribute('data-cell').split(',');
      placeTile(+c[0], +c[1]);
      return;
    }
    if (S.step === 'place' && S.current && !S.current.noPlace && typeof e.clientX === 'number'){
      var cell = cgCellAtClient(e.clientX, e.clientY);
      if (!cell) return;
      if (legalCells(S.current.typeId, S.rot).indexOf(key(cell.x, cell.y)) >= 0){ placeTile(cell.x, cell.y); return; }
      /* v2.8.4: 자리 힌트 OFF일 때 — 못 놓는 빈 칸(기존 타일과 변을 맞댄 칸)을 탭하면 0.8초 빨간 테두리 + 상단 짧은 알약 이유 */
      if (!cgPlayerHint(S.cur) && !S.board.has(key(cell.x, cell.y))){
        var why = cgPlaceFailReason(S.current.typeId, S.rot, cell.x, cell.y);
        if (why) cgShowBadTap(cell.x, cell.y, why);
      }
    }
  });

  ui.root.querySelector('.cg-zoom').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    var z = b.getAttribute('data-z');
    cgMarkUserView();   /* v2.8.7: ＋－⤢ 직접 조작도 사용자 시점으로 본다 */
    if (z === 'fit') autoFit();
    else zoomBy(z === 'in' ? 1.25 : 1 / 1.25);
  });

  attachBoardPanZoom(ui.boardWrap);
  updateAll();
}

function kindName(kind){ return kind === 'city' ? '기사' : kind === 'road' ? '강도' : kind === 'cloister' ? '수도승' : '농부'; }

function updateAll(){
  if (!S || S.screen !== 'game') return;
  cgClearBadTap();   /* v2.8.4: 보드가 다시 그려지면(배치·회전·되돌리기·힌트 토글) 못 놓는 칸 피드백도 지운다 */
  updateBoard();
  updatePanel();
  refreshHintToggle();   /* v2.8.3: 플레이어 차례·되돌리기에도 상단 힌트 알약 표시를 맞춘다 */
}
/* v2.8.3: 화면 좌표(클릭 지점) → 보드 칸 좌표 (자리 힌트 OFF일 때 빈 칸 직접 누르기용) */
function cgCellAtClient(clientX, clientY){
  if (!S || !ui.boardWrap) return null;
  var r = ui.boardWrap.getBoundingClientRect();
  var v = S.view || { tx:0, ty:0, scale:1 };
  var sc = v.scale || 1;
  var wx = (clientX - r.left - v.tx) / sc;
  var wy = (clientY - r.top - v.ty) / sc;
  return { x: Math.floor(wx / CELL), y: Math.floor(wy / CELL) };
}

/* =========================================================
   v2.8.4 — 자리 힌트 OFF일 때 못 놓는 빈 칸 탭 피드백
   - 기존 타일과 변을 맞댄 빈 칸만 「놓아 보려는 칸」으로 본다(보드와 떨어진 빈 잔디는 무시)
   - 옅은 빨간 테두리 0.8초 한 번 + 상단 알약 「여긴 놓을 수 없어요 · 짧은 이유」
   - 회전 안내 문구는 넣지 않는다
   ========================================================= */
var cgBadTapTimer = null, cgBadTapPillTimer = null;
function cgClearBadTap(){
  if (cgBadTapTimer){ clearTimeout(cgBadTapTimer); cgBadTapTimer = null; }
  if (cgBadTapPillTimer){ clearTimeout(cgBadTapPillTimer); cgBadTapPillTimer = null; }
  if (ui && ui.plane){
    var old = ui.plane.querySelectorAll('.cg-badtap');
    for (var i = 0; i < old.length; i++) if (old[i].parentNode) old[i].parentNode.removeChild(old[i]);
  }
  var pill = root && root.querySelector ? root.querySelector('#cgBadTapPill') : null;
  if (pill){ pill.hidden = true; pill.classList.remove('show'); pill.textContent = ''; }
}
/* 못 놓는 짧은 이유 — 맞댄 변끼리 지형이 다른 종류를 모아 「성이 안 이어져요」처럼 한 줄로.
   인접 타일이 없으면 null(놓아 보려는 칸이 아님). */
function cgPlaceFailReason(typeId, rot, x, y){
  if (!S || S.board.has(key(x, y))) return null;        /* 이미 타일이 있는 칸 */
  if (legalCells(typeId, rot).indexOf(key(x, y)) >= 0) return null;   /* 놓을 수 있는 칸은 이유 없음 */
  var g = geom(typeId, rot);
  var touch = 0, cats = [];
  function addCat(c){ if (cats.indexOf(c) < 0) cats.push(c); }
  for (var d = 0; d < 4; d++){
    var n = S.board.get(key(x + DX[d], y + DY[d]));
    if (!n) continue;
    touch++;
    var mine = g.edges[d], theirs = geom(n.typeId, n.rot).edges[OPP[d]];
    if (mine === theirs) continue;
    if (mine === 'V' || theirs === 'V') addCat('강');
    else if (mine === 'C' || theirs === 'C') addCat('성');
    else if (mine === 'R' || theirs === 'R') addCat('길');
  }
  if (!touch) return null;   /* 보드와 떨어진 빈 잔디 — 시도한 자리가 아님 */
  if (cats.length){
    var order = ['강','성','길'];
    cats.sort(function(a, b){ return order.indexOf(a) - order.indexOf(b); });
    return cats.slice(0, 2).join('·') + '이 안 이어져요';
  }
  if (TILE[typeId] && TILE[typeId].river && S.riverTip){
    if (S.riverTip.x !== x || S.riverTip.y !== y) return '강 끝에 이어야 해요';
    var rt = riverTurnInfo(typeId, rot, S.riverTip.inDir);
    if (rt && rt.out === 0) return '강은 위로는 못 가요';
    if (rt && rt.turn !== 0 && rt.turn === S.lastRiverTurn) return '강을 같은 쪽으로 또 꺾을 수 없어요';
    return '강이 안 이어져요';
  }
  return '들판이 안 맞아요';
}
function cgShowBadTap(x, y, reason){
  if (!S || !ui || !ui.plane) return;
  cgClearBadTap();
  var el = document.createElement('div');
  el.className = 'cg-badtap';
  el.setAttribute('data-cell', key(x, y));
  el.style.left = (x * CELL) + 'px';
  el.style.top = (y * CELL) + 'px';
  el.style.width = CELL + 'px';
  el.style.height = CELL + 'px';
  ui.plane.appendChild(el);
  cgBadTapTimer = setTimeout(function(){
    cgBadTapTimer = null;
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }, 860);
  var pill = ui.badTapPill || (root && root.querySelector('#cgBadTapPill'));
  if (pill){
    pill.textContent = '여긴 놓을 수 없어요 · ' + reason;
    pill.hidden = false;
    pill.classList.remove('show');
    void pill.offsetWidth;   /* 연달아 탭해도 알약이 처음부터 다시 떠오르게 */
    pill.classList.add('show');
    cgBadTapPillTimer = setTimeout(function(){
      cgBadTapPillTimer = null;
      pill.hidden = true;
      pill.classList.remove('show');
    }, 1800);
  }
}

/* =========================================================
   6b. v2.8.1 AI 행동 영역 강조 — 완성된 성 · 길 · 수도원 3×3 오버레이
   ========================================================= */
function cgRoadCenterline(nodes){
  var out = [];
  (nodes || []).forEach(function(nid){
    var parts = String(nid).slice(1).split(',');
    var x = +parts[0], y = +parts[1], ri = +parts[2];
    var t = S.board.get(key(x, y)); if (!t) return;
    var st = fxStrokeSamples(t.typeId);
    var line = st.roads[ri]; if (!line) return;
    var rp = fxRot(line, t.rot);
    var pts = rp.map(function(p){ return [(x + p[0] / 100) * CELL, (y + p[1] / 100) * CELL]; });
    if (!out.length){ out = pts; return; }
    var last = out[out.length - 1];
    var d0 = Math.hypot(last[0] - pts[0][0], last[1] - pts[0][1]);
    var d1 = Math.hypot(last[0] - pts[pts.length - 1][0], last[1] - pts[pts.length - 1][1]);
    if (d1 < d0) pts = pts.slice().reverse();
    out = out.concat(pts);
  });
  return out;
}
/* v2.8.2: 완성 영역에 포함된 타일(칸)들 전체의 바깥 둘레만 계산한다(칸 사이 맞닿은 내부 경계는 그리지 않음).
   칸 좌표 'x,y' → 64px 격자. 결과는 SVG path 문자열(둘레마다 M…Z 한 바퀴). */
function cgCellsBorderPath(cells){
  var set = {}, edges = [];
  cells.forEach(function(k){ set[k] = 1; });
  cells.forEach(function(k){
    var p = k.split(','), x = +p[0], y = +p[1];
    if (!set[key(x, y - 1)]) edges.push([x, y, x + 1, y]);          /* 위 */
    if (!set[key(x + 1, y)]) edges.push([x + 1, y, x + 1, y + 1]);  /* 오른쪽 */
    if (!set[key(x, y + 1)]) edges.push([x + 1, y + 1, x, y + 1]);  /* 아래 */
    if (!set[key(x - 1, y)]) edges.push([x, y + 1, x, y]);          /* 왼쪽 */
  });
  if (!edges.length) return '';
  var adj = {}, coord = {}, used = [];
  function vid(x, y){ return x + ',' + y; }
  edges.forEach(function(e, i){
    var a = vid(e[0], e[1]), b = vid(e[2], e[3]);
    (adj[a] = adj[a] || []).push({ to:b, i:i });
    (adj[b] = adj[b] || []).push({ to:a, i:i });
    coord[a] = [e[0] * CELL, e[1] * CELL];
    coord[b] = [e[2] * CELL, e[3] * CELL];
    used[i] = 0;
  });
  var d = '';
  for (var i = 0; i < edges.length; i++){
    if (used[i]) continue;
    used[i] = 1;
    var e = edges[i], start = vid(e[0], e[1]), cur = vid(e[2], e[3]);
    var pts = [start, cur], guard = 0;
    while (cur !== start && guard++ < 4000){
      var list = adj[cur] || [], nxt = null;
      for (var j = 0; j < list.length; j++){ if (!used[list[j].i]){ nxt = list[j]; break; } }
      if (!nxt) break;
      used[nxt.i] = 1;
      cur = nxt.to;
      if (cur !== start) pts.push(cur);
    }
    d += 'M' + coord[start][0] + ' ' + coord[start][1];
    for (var q = 1; q < pts.length; q++) d += 'L' + coord[pts[q]][0] + ' ' + coord[pts[q]][1];
    d += 'Z';
  }
  return d;
}
function cgCellCenter(k){
  var p = k.split(','); return [(+p[0] + 0.5) * CELL, (+p[1] + 0.5) * CELL];
}
/* 점수 배지를 얹을 대표 칸 — 새로 놓은 AI 타일(이 점수에 포함되면) → 수도원 타일 → 무게중심에 가까운 칸 순.
   미플이 있는 칸(occupied)과 이미 배지를 올린 칸(used)은 피해서 배지가 미플·다른 배지와 겹치지 않게 한다. */
function cgAnchorCell(ev, aiR, occupied, used){
  var cells = ev.cells || [];
  if (!cells.length) return null;
  var set = {};
  cells.forEach(function(k){ set[k] = 1; });
  function ok(k){ return set[k] && !occupied[k] && !used[k]; }
  if (aiR && aiR.x != null && aiR.y != null){
    var nk = key(aiR.x, aiR.y);
    if (ok(nk)) return nk;
  }
  if (ev.kind === 'cloister' && ev.root){
    var m = String(ev.root).slice(1).split(',');
    var rk = key(+m[0], +m[1]);
    if (ok(rk)) return rk;
  }
  var sx = 0, sy = 0;
  cells.forEach(function(k){ var p = k.split(','); sx += +p[0] + 0.5; sy += +p[1] + 0.5; });
  sx /= cells.length; sy /= cells.length;
  var ordered = cells.slice().sort(function(a, b){
    var pa = a.split(','), pb = b.split(',');
    var da = Math.pow((+pa[0] + 0.5) - sx, 2) + Math.pow((+pa[1] + 0.5) - sy, 2);
    var db = Math.pow((+pb[0] + 0.5) - sx, 2) + Math.pow((+pb[1] + 0.5) - sy, 2);
    return da - db;
  });
  for (var i = 0; i < ordered.length; i++) if (ok(ordered[i])) return ordered[i];
  for (var j = 0; j < ordered.length; j++) if (set[ordered[j]] && !used[ordered[j]]) return ordered[j];
  return ordered[0];
}
function cgAiFxHTML(aiR){
  if (!aiR || !aiR.events || !aiR.events.length) return '';
  var line = '', badges = '';
  var occupied = {}, used = {};
  (S.meeples || []).forEach(function(m){ occupied[key(m.x, m.y)] = 1; });
  aiR.events.forEach(function(ev){
    var cells = [], seen = {};
    (ev.cells || []).forEach(function(k){ if (!seen[k]){ seen[k] = 1; cells.push(k); } });
    if (!cells.length) return;
    var d = cgCellsBorderPath(cells);
    if (!d) return;
    line  += '<path class="cg-ai-tline" d="' + d + '"/>';   /* v2.8.3: 흰 밑줄(.cg-ai-tunder) 없이 AI 색 한 줄 실선만 */
    var ak = cgAnchorCell(ev, aiR, occupied, used);
    if (!ak) return;
    used[ak] = 1;
    var c = cgCellCenter(ak);
    badges += '<g class="cg-ai-badge" transform="translate(' + c[0].toFixed(1) + ',' + c[1].toFixed(1) + ')">' +
      '<rect x="-23" y="-11" width="46" height="22" rx="11"/><text x="0" y="4.4" text-anchor="middle">+' + ev.pts + '점</text></g>';
  });
  if (!line) return '';
  /* 테두리(칸 위)와 배지(미플·AI 태그 위, z-index 11)를 층을 나눠 그린다 */
  return '<svg class="cg-fx cg-ai-fx" id="cgAiFx" xmlns="http://www.w3.org/2000/svg" width="1" height="1" aria-hidden="true">' + line + '</svg>' +
    (badges ? '<svg class="cg-fx cg-ai-fx cg-ai-badges" id="cgAiFxBadges" xmlns="http://www.w3.org/2000/svg" width="1" height="1" aria-hidden="true">' + badges + '</svg>' : '');
}
function cgAiEventsHTML(evs){
  if (!evs || !evs.length) return '';
  var ico = { city:'🏰', road:'🛣️', cloister:'⛪' };
  var nm = { city:'성 완성', road:'길 완성', cloister:'수도원 완성' };
  return '<div class="cg-ai-evs">' + evs.map(function(ev){
    var winAi = (ev.winners || []).indexOf(1) >= 0;
    return '<span class="cg-ai-ev' + (winAi ? ' win' : '') + '">' + (ico[ev.kind] || '') + ' ' + (nm[ev.kind] || '') +
      ' +' + ev.pts + '점 · ' + htmlEsc((ev.winners || []).map(playerName).join(' · ')) + '</span>';
  }).join('') + '</div>';
}

function updateBoard(){
  if (!ui.plane) return;
  var html = '';
  var legal = (S.step === 'place' && S.current) ? legalCells(S.current.typeId, S.rot) : [];
  var aiR = S.aiResult;
  /* v2.8.1: AI 강조 색 = AI 미플 색 (보드·점수 칸 공통) */
  if (ui.root){
    if (S.vsAI && S.players[1]){
      var acol = COLORS[S.players[1].color].main;
      ui.root.style.setProperty('--aihi', acol);
      ui.root.style.setProperty('--aihsoft', hexToRgba(acol, .30));
    } else {
      ui.root.style.removeProperty('--aihi');
      ui.root.style.removeProperty('--aihsoft');
    }
  }
  S.board.forEach(function(t, k){
    var p = k.split(','), x = +p[0], y = +p[1];
    var isAI = !!(aiR && aiR.x === x && aiR.y === y);   /* v2.8 — AI가 놓은 타일 강조 */
    /* v2.8.3: AI가 놓은 타일에는 「방금 놓은 타일」 흰 테두리(.last)를 겹치지 않게 해 AI 강조를 한 줄로 유지 */
    var isLast = !isAI && S.lastPlaced && S.lastPlaced.x === x && S.lastPlaced.y === y;
    /* v2.8.2: 새로 놓은 AI 타일이 점수 영역 테두리 안에 있으면 별도 타일 테두리(.ai-hl)는 빼고 한 줄 테두리만 남긴다(🤖 AI 태그는 유지) */
    var inScore = false;
    if (isAI && aiR.events){
      for (var ei = 0; ei < aiR.events.length && !inScore; ei++){
        if ((aiR.events[ei].cells || []).indexOf(k) >= 0) inScore = true;
      }
    }
    var aiHl = isAI && !inScore;
    html += '<div class="cg-tile' + (isLast ? ' last' : '') + (aiHl ? ' ai-hl' : '') + '" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px">' + tileSVG(t.typeId, t.rot) + (isAI ? '<span class="cg-ai-tag">🤖 AI</span>' : '') + '</div>';
  });
  var showHint = !isAISeat(S.cur) && cgPlayerHint(S.cur);   /* v2.8.3: 플레이어별 자리 힌트 — OFF면 보드 점선·유령 타일을 그리지 않는다 */
  if (S.step === 'place' && S.current && showHint){
    legal.forEach(function(k){
      var p = k.split(','), x = +p[0], y = +p[1];
      html += '<div class="cg-mark" data-cell="' + k + '" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px;width:' + CELL + 'px;height:' + CELL + 'px">' +
              tileSVG(S.current.typeId, S.rot) + '</div>';
    });
  }
  S.meeples.forEach(function(m){
    var ex = (aiR && aiR.node && isAISeat(m.p) && m.node === aiR.node) ? { cls: 'ai-new' } : null;   /* v2.8 — AI가 방금 놓은 미플 강조 */
    html += meepleHTML(m, ex);
  });
  html += cgAiFxHTML(aiR);   /* v2.8.1 — AI가 완성한 성 · 길 · 수도원 3×3 강조 */
  ui.plane.innerHTML = html;
}

function updatePanel(){
  var pl = S.players[S.cur], col = COLORS[pl.color];
  /* v2.7: 우측 패널 전체를 현재 플레이어 색 둥근 테두리로 */
  if (ui.panel){
    ui.panel.style.setProperty('--pcol', col.main);
    ui.panel.style.setProperty('--pcold', col.dark);
    ui.panel.style.setProperty('--pcolsoft', hexToRgba(col.main, .18));
    ui.panel.classList.toggle('is-yellow', pl.color === 'yellow');
  }
  ui.turnDot.style.background = col.main;
  ui.turnName.textContent = playerName(S.cur) + ' 차례';
  /* 노랑 차례는 글자색을 더 어둡게 보정해 가독성 확보 */
  ui.turnName.style.color = (pl.color === 'yellow') ? '#5C3F00' : col.dark;

  /* ① 타일 배치 취소 — 색 채우기 + 흰 원형 되돌리기 SVG (단계에 따라 '되돌리기') */
  if (ui.undo){
    ui.undo.disabled = !canUndo();
    var isMeeple = (S.step === 'meeple');
    if (ui.undoLab) ui.undoLab.textContent = isMeeple ? '타일 배치 취소' : '되돌리기';
  }

  /* ③ 뽑은 타일 — 배치 전·후 모두 112px 고정. 배치 후(meeple)에는 타일 위에 고스트 마커 */
  var meepleStep = (S.step === 'meeple');
  var stuckStep = !!(S.step === 'place' && S.current && S.current.noPlace);
  if (S.step === 'place' && S.current){
    ui.preview.classList.remove('dim');
    ui.preview.classList.remove('armed');
    ui.preview.classList.toggle('stuck', stuckStep);
    ui.preview.innerHTML = tileSVG(S.current.typeId, S.rot);
    ui.drawSrc.textContent = S.current.fromRiver ? '강' : '';
  } else if (S.placed){
    ui.preview.classList.remove('stuck');
    ui.preview.classList.add('dim');
    ui.preview.classList.remove('armed');
    var pv = tileSVG(S.placed.typeId, S.placed.rot);
    if (meepleStep){
      (S.opts || []).forEach(function(o){ pv += previewMarkerHTML(o); });
    }
    ui.preview.innerHTML = pv;
    ui.drawSrc.textContent = '';
  }
  ui.rotate.hidden = !(S.step === 'place' && S.current && !S.current.noPlace);

  /* 배치 후 미플 드래그 영역 — 큼직한 미플 딱 1개(남은 미플 0이면 점선 실루엣 + '미플 없음') */
  var showSlot = !!(S.placed && (meepleStep || pl.meeples <= 0));
  ui.myTray.hidden = !showSlot;
  if (showSlot){
    if (pl.meeples > 0){
      ui.myTray.innerHTML = '<span class="cg-bigmeeple" id="cgBigMeeple" role="button" aria-label="남은 미플 ' + pl.meeples + '개 — 뽑은 타일로 끌어 놓기">' + svgMeeple(pl.color) + '</span>';
    } else {
      ui.myTray.innerHTML = '<span class="cg-mytempty-sil" aria-hidden="true">' + silhouetteSVG() + '</span>';
    }
    ui.myTray.classList.toggle('can-drag', dragAllowed());
  }

  ui.deckMain.textContent = S.deck.length;
  if (S.riverDeck.length){ ui.deckRiver.hidden = false; ui.deckRiverN.textContent = S.riverDeck.length; }
  else ui.deckRiver.hidden = true;

  /* ② 각 플레이어별 점수 상황 — 이름 아랫줄에 남은 미플 그림을 나란히 */
  var ph = '';
  var aiEvW = {};
  if (S.aiResult && S.aiResult.events) S.aiResult.events.forEach(function(ev){ (ev.winners || []).forEach(function(w){ aiEvW[w] = 1; }); });
  S.players.forEach(function(p, i){
    var c = COLORS[p.color];
    var isCur = (i === S.cur);
    var aiHL = !!aiEvW[i];   /* v2.8.1 — AI 차례로 점수가 바뀐 플레이어의 점수 칸 강조 */
    var pm = '';
    for (var k = 0; k < p.meeples; k++) pm += '<span class="cg-pm">' + svgMeeple(p.color) + '</span>';
    if (!p.meeples) pm = '<span class="cg-mytempty">남은 미플 없음</span>';
    ph += '<div class="cg-prow' + (isCur ? ' cur' : '') + (aiHL ? ' ai-hl' : '') + '" data-p="' + i + '" title="' + c.name + '"' +
        (isCur ? ' style="border-color:' + c.main + ';background:' + hexToRgba(c.main, .10) + '"' : '') + '>' +
      '<div class="cg-pline">' +
        '<span class="cg-dot" style="background:' + c.main + '"></span>' +
        '<span class="cg-pname">' + htmlEsc(p.name) + '</span>' +
        '<span class="cg-score">' + p.score + '</span>' +
      '</div>' +
      '<div class="cg-pmee" title="남은 미플 ' + p.meeples + '/7">' + pm + '</div>' +
      '</div>';
  });
  ui.players.innerHTML = ph;
  ui.players.classList.toggle('many', S.players.length >= 4);

  /* ⑤ 점수·완성 기록 — 최신 기록이 맨 위, 이전 기록도 스크롤해서 다 본다 */
  var lh = '';
  for (var i = 0; i < S.log.length; i++){
    if (!S.log[i]) continue;
    lh += '<div>' + htmlEsc(S.log[i]) + '</div>';
  }
  if (!lh) lh = '<div class="cg-log-empty">점수 · 완성 기록이 여기에 보여요</div>';
  ui.log.innerHTML = lh;
  var logKey = S.log.length + '|' + (S.log[0] || '');
  if (ui.logKey !== logKey){ ui.logKey = logKey; ui.log.scrollTop = 0; }
  /* v2.8 — AI 차례 결과 한 줄 요약 배너 (AI가 둔 수 뒤에만 보인다) */
  if (ui.aiBanner){
    if (S.aiResult && S.aiResult.summary){
      var aiv = CG_AI_LV[S.aiLevel] || CG_AI_LV.normal;
      ui.aiBanner.hidden = false;
      ui.aiBanner.innerHTML = '<div class="cg-ai-head"><span class="cg-ai-ico" aria-hidden="true">🤖</span><b>AI 차례 결과</b><span class="cg-ai-lv">' + htmlEsc(aiv.label) + '</span></div>' +
        '<div class="cg-ai-msg">' + htmlEsc(S.aiResult.summary) + '</div>' + cgAiEventsHTML(S.aiResult.events);
    } else {
      ui.aiBanner.hidden = true;
      ui.aiBanner.innerHTML = '';
    }
  }
  refreshBar();
}
function htmlEsc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }

/* =========================================================
   7. 게임판 보기 — 자동 맞춤 · 드래그 · 핀치 · 휠
   ========================================================= */
function applyView(){
  if (!ui.plane || !S) return;
  ui.plane.style.transform = 'translate(' + S.view.tx + 'px,' + S.view.ty + 'px) scale(' + S.view.scale + ')';
}
function boardBBox(includeMarks){
  var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  S.board.forEach(function(v, k){
    var p = k.split(','), x = +p[0], y = +p[1];
    if (x < minx) minx = x; if (x > maxx) maxx = x;
    if (y < miny) miny = y; if (y > maxy) maxy = y;
  });
  if (includeMarks && S.current && S.step === 'place'){
    legalCells(S.current.typeId, S.rot).forEach(function(k){
      var p = k.split(','), x = +p[0], y = +p[1];
      if (x < minx) minx = x; if (x > maxx) maxx = x;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
    });
  }
  return { minx:minx, maxx:maxx, miny:miny, maxy:maxy };
}
function autoFit(keepZoom){
  if (!ui.boardWrap || !S) return;
  var vw = ui.boardWrap.clientWidth, vh = ui.boardWrap.clientHeight;
  if (!vw || !vh) return;
  var bb = boardBBox(true);
  var pad = 26;
  var bw = (bb.maxx - bb.minx + 1) * CELL, bh = (bb.maxy - bb.miny + 1) * CELL;
  var sc = Math.min((vw - pad * 2) / bw, (vh - pad * 2) / bh);
  sc = Math.max(0.32, Math.min(1.8, sc));
  S.view.scale = sc;
  S.view.tx = (vw - bw * sc) / 2 - bb.minx * CELL * sc;
  S.view.ty = (vh - bh * sc) / 2 - bb.miny * CELL * sc;
  applyView();
}
function fitNow(){
  /* v2.2: 방금 놓은 타일과 그 위 마커가 보드 가장자리·＋－⤢ 버튼에 잘리지 않도록 시점을 최소한만 민다 (배율 유지) */
  if (!S || !ui.boardWrap || !ui.plane || !S.placed) return;
  var vw = ui.boardWrap.clientWidth, vh = ui.boardWrap.clientHeight;
  if (!vw || !vh) return;
  var sc = S.view.scale || 1;
  var tpx = CELL * sc;
  var margin = tpx * 0.16 + 20;                  // 들판 마커 여백 + 마커 반지름
  var x1 = S.view.tx + S.placed.x * tpx, y1 = S.view.ty + S.placed.y * tpx;
  var x2 = x1 + tpx, y2 = y1 + tpx;
  var padL = 8, padT = 8, padR = 58, padB = 10;  // 오른쪽 아래 ＋－⤢ 버튼 자리 비움(시안과 동일)
  var dx = 0, dy = 0;
  if (x2 + margin > vw - padR) dx = (vw - padR) - (x2 + margin);
  if (x1 - margin + dx < padL) dx = padL - (x1 - margin);
  if (y2 + margin > vh - padB) dy = (vh - padB) - (y2 + margin);
  if (y1 - margin + dy < padT) dy = padT - (y1 - margin);
  if (dx || dy){ S.view.tx += dx; S.view.ty += dy; }
  applyView();
}
function zoomBy(factor, cx, cy){
  if (!S || !ui.boardWrap) return;
  var vw = ui.boardWrap.clientWidth, vh = ui.boardWrap.clientHeight;
  if (cx === undefined){ cx = vw / 2; cy = vh / 2; }
  var old = S.view.scale;
  var ns = Math.max(0.3, Math.min(2.8, old * factor));
  var wx = (cx - S.view.tx) / old, wy = (cy - S.view.ty) / old;
  S.view.scale = ns;
  S.view.tx = cx - wx * ns;
  S.view.ty = cy - wy * ns;
  applyView();
}

/* ===== v2.8.7 — 방금 놓은 타일(lastPlaced)을 보드 뷰포트 정중앙으로 =====
   - 차례가 넘어갈 때(finishTurn · AI 배치 직후)와 저장에서 이어 열었을 때 타일이 보드 밖/구석에 있으면
     pan 좌표만 부드럽게(easeOutCubic, ~420ms) 옮겨 타일 정중앙이 뷰포트 정중앙에 오게 한다. 배율은 유지.
   - 사용자가 직접 드래그·핀치·휠·＋－⤢ 를 만지는 동안에는 양보한다(진행 중 애니메이션은 즉시 멈춤). */
var cgViewAnim = null, cgUserViewAt = 0;
var CG_USER_VIEW_HOLD = 500;
function cgCancelViewAnim(){
  if (cgViewAnim){ if (cgViewAnim.raf) cancelAnimationFrame(cgViewAnim.raf); cgViewAnim = null; }
}
function cgMarkUserView(){ cgUserViewAt = Date.now(); cgCancelViewAnim(); }
function cgUserViewing(){
  return (Date.now() - cgUserViewAt) < CG_USER_VIEW_HOLD ||
         !!(PZ && PZ.pointers && PZ.pointers.size > 0 && S && S.dragMoved);
}
function cgTileFullyVisible(x, y){
  if (!ui.boardWrap || !S || !S.view) return true;
  var vw = ui.boardWrap.clientWidth, vh = ui.boardWrap.clientHeight;
  var sc = S.view.scale || 1;
  var x1 = S.view.tx + x * CELL * sc, y1 = S.view.ty + y * CELL * sc;
  var x2 = x1 + CELL * sc, y2 = y1 + CELL * sc;
  var m = 6;
  return x1 >= m && y1 >= m && x2 <= vw - m && y2 <= vh - m;
}
function cgCenterOnLastPlaced(smooth, force){
  if (!S || S.screen !== 'game' || !ui.boardWrap || !ui.plane) return false;
  var lp = S.lastPlaced;
  if (!lp || !isFinite(lp.x) || !isFinite(lp.y)) return false;
  var vw = ui.boardWrap.clientWidth, vh = ui.boardWrap.clientHeight;
  if (!vw || !vh) return false;
  if (!force && (MD || cgUserViewing())) return false;
  var sc = (S.view && S.view.scale) || 1;
  var txTo = vw / 2 - (lp.x + 0.5) * CELL * sc;
  var tyTo = vh / 2 - (lp.y + 0.5) * CELL * sc;
  cgCancelViewAnim();
  var dx = txTo - S.view.tx, dy = tyTo - S.view.ty;
  if (Math.abs(dx) < 0.75 && Math.abs(dy) < 0.75){ S.view.tx = txTo; S.view.ty = tyTo; applyView(); return false; }
  if (!smooth){ S.view.tx = txTo; S.view.ty = tyTo; applyView(); return true; }
  var fromTx = S.view.tx, fromTy = S.view.ty, t0 = performance.now(), dur = 420;
  var anim = { raf:0 };
  function step(now){
    if (cgViewAnim !== anim) return;
    if (!S || S.screen !== 'game'){ cgViewAnim = null; return; }
    var p = Math.min(1, Math.max(0, (now - t0) / dur));
    var e = 1 - Math.pow(1 - p, 3);
    S.view.tx = fromTx + (txTo - fromTx) * e;
    S.view.ty = fromTy + (tyTo - fromTy) * e;
    applyView();
    if (p < 1){ anim.raf = requestAnimationFrame(step); }
    else { S.view.tx = txTo; S.view.ty = tyTo; applyView(); cgViewAnim = null; }
  }
  cgViewAnim = anim;
  anim.raf = requestAnimationFrame(step);
  return true;
}
function cgRecenterIfHidden(){
  if (!S || S.screen !== 'game' || !S.lastPlaced) return;
  requestAnimationFrame(function(){
    if (!S || S.screen !== 'game' || !S.lastPlaced || !ui.boardWrap) return;
    if (!cgTileFullyVisible(S.lastPlaced.x, S.lastPlaced.y)) cgCenterOnLastPlaced(true);
  });
}

var PZ = { wrap:null, pointers:new Map(), drag:null, bound:false, pt:null };
function attachBoardPanZoom(wrap){
  PZ.wrap = wrap;
  PZ.pointers = new Map();
  PZ.drag = null;
  function pt(e){ var r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  PZ.pt = pt;
  wrap.addEventListener('pointerdown', function(e){
    if (!S || MD) return;   // v2.2: 미플을 끄는 동안에는 보드 패닝 잠금
    if (e.target.closest && e.target.closest('.cg-zoom')) return;
    PZ.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (PZ.pointers.size === 1){
      PZ.drag = { mode:'pan', sx:e.clientX, sy:e.clientY, tx:S.view.tx, ty:S.view.ty };
      S.dragMoved = false;
    } else if (PZ.pointers.size === 2){
      var arr = Array.from(PZ.pointers.values());
      PZ.drag = { mode:'pinch', d0: Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y) || 1,
                  scale0: S.view.scale, tx0: S.view.tx, ty0: S.view.ty,
                  mid0: pt({ clientX:(arr[0].x + arr[1].x) / 2, clientY:(arr[0].y + arr[1].y) / 2 }) };
      S.dragMoved = true;
    }
  });
  wrap.addEventListener('wheel', function(e){
    if (!S) return;
    e.preventDefault();
    cgMarkUserView();   /* v2.8.7: 사용자가 직접 확대·축소하는 동안에는 자동 중앙 이동 양보 */
    var f = Math.pow(1.0016, -e.deltaY);
    var p = pt(e);
    zoomBy(f, p.x, p.y);
  }, { passive:false });
  if (!PZ.bound){
    PZ.bound = true;
    window.addEventListener('pointermove', function(e){
      if (!PZ.pointers.has(e.pointerId) || !PZ.drag || !S || !PZ.wrap) return;
      PZ.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (PZ.drag.mode === 'pan' && PZ.pointers.size === 1){
        var dx = e.clientX - PZ.drag.sx, dy = e.clientY - PZ.drag.sy;
        if (Math.abs(dx) + Math.abs(dy) > 7){ S.dragMoved = true; cgMarkUserView(); }
        S.view.tx = PZ.drag.tx + dx; S.view.ty = PZ.drag.ty + dy;
        applyView();
      } else if (PZ.drag.mode === 'pinch' && PZ.pointers.size >= 2){
        cgMarkUserView();
        var arr = Array.from(PZ.pointers.values());
        var d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y) || 1;
        var ns = Math.max(0.3, Math.min(2.8, PZ.drag.scale0 * d / PZ.drag.d0));
        var mid = PZ.pt({ clientX:(arr[0].x + arr[1].x) / 2, clientY:(arr[0].y + arr[1].y) / 2 });
        var wx = (PZ.drag.mid0.x - PZ.drag.tx0) / PZ.drag.scale0, wy = (PZ.drag.mid0.y - PZ.drag.ty0) / PZ.drag.scale0;
        S.view.scale = ns;
        S.view.tx = mid.x - wx * ns;
        S.view.ty = mid.y - wy * ns;
        applyView();
      }
    });
    function up(e){
      PZ.pointers.delete(e.pointerId);
      if (PZ.pointers.size === 0) PZ.drag = null;
      else if (PZ.pointers.size === 1 && PZ.drag && PZ.drag.mode === 'pinch'){
        var arr = Array.from(PZ.pointers.values());
        PZ.drag = { mode:'pan', sx:arr[0].x, sy:arr[0].y, tx:S.view.tx, ty:S.view.ty };
      }
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }
}

/* =========================================================
   8. 종료 화면 — 최종 점수 · 마지막 플레이 상황(+ 농부 들판 확인)
   ========================================================= */
var FX = { sel:null, byRoot:{}, byNode:{}, list:[] };

function fxSelect(rk){
  FX.sel = (rk && FX.byRoot[rk]) ? rk : null;
  fxDraw();
}
function fxBuildSvg(){
  if (!FX.sel || !FX.byRoot[FX.sel]) return '';
  var item = FX.byRoot[FX.sel], html = '';
  var d = fxFieldPath(item.nodes);
  if (d){
    html += '<path class="cg-fx-field-fill" d="' + d + '" fill-rule="evenodd"/>' +
            '<path class="cg-fx-field-under" d="' + d + '" fill-rule="evenodd"/>' +
            '<path class="cg-fx-field-line" d="' + d + '" fill-rule="evenodd"/>';
  }
  var cd = '', badges = '';
  (item.cities || []).forEach(function(city){
    var cp = fxCityShapePath(city.nodes);
    if (!cp.d) return;
    cd += cp.d;
    badges += '<g class="cg-fx-badge" transform="translate(' + cp.cx.toFixed(1) + ',' + cp.cy.toFixed(1) + ')">' +
      '<rect x="-20" y="-10.5" width="40" height="21" rx="10.5"/>' +
      '<text x="0" y="4.4" text-anchor="middle">+3점</text></g>';
  });
  if (cd){
    html += '<path class="cg-fx-cfill" d="' + cd + '" fill-rule="evenodd"/>' +
            '<path class="cg-fx-cunder" d="' + cd + '" fill-rule="evenodd"/>' +
            '<path class="cg-fx-cline" d="' + cd + '" fill-rule="evenodd"/>' + badges;
  }
  return html;
}
function fxDraw(){
  if (!ui || !ui.plane) return;
  var fx = ui.plane.querySelector('#cgFx');
  if (fx) fx.innerHTML = fxBuildSvg();
  var ms = ui.plane.querySelectorAll('.cg-meeple.cg-pick');
  for (var i=0; i<ms.length; i++) ms[i].classList.toggle('sel', ms[i].getAttribute('data-fx-field') === FX.sel);
  if (root){
    var its = root.querySelectorAll('.cg-fitem');
    for (var j=0; j<its.length; j++){
      var on = its[j].getAttribute('data-fx-field') === FX.sel;
      its[j].classList.toggle('on', on);
      its[j].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var c1 = root.querySelector('#cgFarmClear'); if (c1) c1.disabled = !FX.sel;
    var c2 = root.querySelector('#cgOverClear'); if (c2) c2.hidden = !FX.sel;
  }
}
function farmerNames(list){
  var names = [];
  (list || []).forEach(function(p){
    var nm = (S.players[p] && S.players[p].name) ? S.players[p].name : ('플레이어 ' + (p + 1));
    if (names.indexOf(nm) < 0) names.push(nm);
  });
  return names.join(' · ');
}
function renderFarmPanel(){
  var panel = root ? root.querySelector('#cgFarmPanel') : null;
  if (!panel) return;
  var list = FX.list || [];
  var h = '<div class="cg-farm-head"><span class="cg-farm-title">🌾 농부 점수</span>' +
    '<button type="button" class="cg-farm-clear" id="cgFarmClear" disabled>전체 보기</button></div>' +
    '<div class="cg-farm-sub">들판 항목이나 보드의 농부 미플을 누르면 그 땅의 테두리와 맞닿은 완성된 성(+3점)이 강조돼요.</div>';
  var totals = [];
  S.players.forEach(function(p, i){
    var pts = 0;
    list.forEach(function(f){ if (f.winners.indexOf(i) >= 0) pts += f.pts; });
    if (pts > 0) totals.push('<span class="cg-farm-chip"><i style="background:' + COLORS[p.color].main + '"></i>' + htmlEsc(p.name) + ' +' + pts + '</span>');
  });
  if (totals.length) h += '<div class="cg-farm-tot">' + totals.join('') + '</div>';
  h += '<div class="cg-farm-list">';
  if (!list.length) h += '<div class="cg-farm-empty">보드에 남은 농부가 없어요.</div>';
  list.forEach(function(f){
    var wins = f.winners.map(function(p){ return S.players[p]; }).filter(Boolean);
    var dots = wins.map(function(p){ return '<span class="cg-dot" style="background:' + COLORS[p.color].main + '"></span>'; }).join('');
    var title = farmerNames(f.winners) + ' 농부' + (wins.length > 1 ? ' (동수)' : '');
    var otherPs = [];
    (f.farmers || []).forEach(function(m){ if (f.winners.indexOf(m.p) < 0 && otherPs.indexOf(m.p) < 0) otherPs.push(m.p); });
    var extra = otherPs.length ? ' · ' + farmerNames(otherPs) + ' 농부 있음' : '';
    var sub = (f.cities && f.cities.length)
      ? '완성된 성 ' + f.cities.length + '개 = ' + f.pts + '점' + extra
      : '맞닿은 완성된 성 없음 = 0점' + extra;
    h += '<button type="button" class="cg-fitem" data-fx-field="' + htmlEsc(f.root) + '" aria-pressed="false">' +
      '<span class="cg-fdots">' + dots + '</span>' +
      '<span class="fi-main"><b>' + htmlEsc(title) + '</b><small>' + htmlEsc(sub) + '</small></span>' +
      '<span class="fi-pts">+' + f.pts + '</span></button>';
  });
  h += '</div>';
  panel.innerHTML = h;
  var clr = panel.querySelector('#cgFarmClear');
  if (clr) clr.addEventListener('click', function(){ fxSelect(null); });
  fxDraw();
}
function openOverView(){
  var ovBox = root.querySelector('.cg-over'), bar = root.querySelector('#cgOverBar');
  if (ovBox) ovBox.hidden = true;
  if (bar) bar.hidden = false;
  var panel = root.querySelector('#cgFarmPanel'), game = root.querySelector('#cgGameOver');
  if (panel && FX.list && FX.list.length){
    renderFarmPanel();
    panel.hidden = false;
    if (game) game.classList.add('with-panel');
    if (bar) bar.classList.add('with-panel');
    if (ui.overHint) ui.overHint.textContent = '농부를 누르면 들판과 완성된 성이 강조돼요 · 끌어서 이동';
  } else if (ui.overHint){
    ui.overHint.textContent = '게임판을 끌어서 이동 · 두 손가락/＋－로 확대할 수 있어요';
  }
  autoFit();
  fxDraw();
}
function closeOverView(){
  var ovBox = root.querySelector('.cg-over'), bar = root.querySelector('#cgOverBar');
  if (ovBox) ovBox.hidden = false;
  if (bar){ bar.hidden = true; bar.classList.remove('with-panel'); }
  var panel = root.querySelector('#cgFarmPanel'), game = root.querySelector('#cgGameOver');
  if (panel) panel.hidden = true;
  if (game) game.classList.remove('with-panel');
  fxSelect(null);
  autoFit();
}

/* v2.8.7: 순위 표시 통일 — 🥇 1위 · 🥈 2위 · 🥉 3위 · 4위 (5위 이상은 숫자만) */
function cgRankLabel(rank){
  rank = parseInt(rank, 10) || 0;
  if (rank === 1) return '🥇 1위';
  if (rank === 2) return '🥈 2위';
  if (rank === 3) return '🥉 3위';
  return rank + '위';
}
function renderOver(){
  injectStyle();
  var ov = S.over;
  var rows = '';
  ov.ranking.forEach(function(r, i){
    var c = COLORS[r.color];
    var isWin = ov.winners.indexOf(r.idx) >= 0;
    var rk = r.rank || (i + 1);
    var parts = [];
    if (r.add.city) parts.push('성 +' + r.add.city);
    if (r.add.road) parts.push('길 +' + r.add.road);
    if (r.add.cloister) parts.push('수도원 +' + r.add.cloister);
    if (r.add.field) parts.push('농부 +' + r.add.field);
    var detail = '게임 중 ' + r.base + '점' + (parts.length ? ' · 최종 +' + (r.add.city + r.add.road + r.add.cloister + r.add.field) + ' (' + parts.join(', ') + ')' : ' · 최종 추가 없음');
    rows += '<div class="cg-rrow' + (isWin ? ' win' : '') + '">' +
      '<span class="rk">' + cgRankLabel(rk) + '</span>' +
      '<span class="cg-dot" style="background:' + c.main + '"></span>' +
      '<span class="rn">' + htmlEsc(r.name) + '</span>' +
      '<span class="rb">' + htmlEsc(detail) + '</span>' +
      '<span class="rt">' + r.total + '</span>' +
      '</div>';
  });
  var winNames = ov.winners.map(function(idx){ return (S.players[idx] && S.players[idx].name) ? S.players[idx].name : colorName(idx); }).join(', ');

  /* v2.4: 종료 시점 보드에 남아 있던 미완성 미플 + 농부(finalMeeples)를 그대로 그리고,
     농부 옵션이면 들판별 농부 점수 목록 · 클릭 강조를 준비한다 */
  var finalMeeples = Array.isArray(S.finalMeeples) ? S.finalMeeples : (S.meeples || []);
  var farmers = ensureFinalFarmers();
  FX = { sel:null, byRoot:{}, byNode:{}, list:[] };
  farmers.forEach(function(f){
    FX.byRoot[f.root] = f;
    (f.nodes || []).forEach(function(n){ FX.byNode[n] = f.root; });
    (f.farmers || []).forEach(function(m){ FX.byNode[m.node] = f.root; });
  });
  FX.list = farmers.slice().sort(function(a, b){
    if (b.pts !== a.pts) return b.pts - a.pts;
    return String(a.root) < String(b.root) ? -1 : 1;
  });

  root.innerHTML = '' +
  '<div class="cg-root">' +
    cgHeader() +
    '<div class="cg-body">' +
      '<div class="cg-game cg-game-over" id="cgGameOver">' +
        '<div class="cg-board-wrap" id="cgBoardWrap"><div class="cg-plane" id="cgPlane"></div></div>' +
        '<aside class="cg-farm-panel" id="cgFarmPanel" hidden></aside>' +
      '</div>' +
      '<div class="cg-over"><div class="cg-over-card">' +
        '<div class="cg-over-badge" aria-hidden="true">🏁</div>' +
        '<div class="cg-over-title">게임 종료!</div>' +
        '<div class="cg-over-win">' + (ov.winners.length > 1 ? '🤝 공동 우승: ' + htmlEsc(winNames) : '🏆 우승: ' + htmlEsc(winNames)) + '</div>' +
        '<div class="cg-over-sub">최종 점수 = 게임 중 점수 + 남은 미완성 지형(도로·성·수도원)' + (S.farmersOn ? ' + 농부(들판에 닿은 완성된 성 1개당 3점)' : ' · 농부 규칙 꺼짐') + '</div>' +
        '<div class="cg-rank">' + rows + '</div>' +
        '<div class="cg-over-btns">' +
          '<button type="button" class="pill-btn ghost" id="cgOverView">👁 마지막 플레이 상황 보기</button>' +
          (canUndo() ? '<button type="button" class="pill-btn ghost" id="cgOverUndo">↩ 마지막 수 되돌리기</button>' : '') +
          '<button type="button" class="pill-btn primary" id="cgOverAgain">🔄 새 게임</button>' +
          '<button type="button" class="pill-btn ghost" id="cgOverHome">🏠 홈으로</button>' +
        '</div>' +
      '</div></div>' +
      '<div class="cg-overbar" id="cgOverBar" hidden>' +
        '<button type="button" class="pill-btn primary" id="cgOverBack">🏁 점수판으로 돌아가기</button>' +
        '<button type="button" class="pill-btn ghost" id="cgOverClear" hidden>전체 보기</button>' +
        '<span id="cgOverHint">게임판을 끌어서 이동 · 두 손가락/＋－로 확대할 수 있어요</span>' +
      '</div>' +
    '</div>' +
  '</div>';
  ui = {
    boardWrap: root.querySelector('#cgBoardWrap'),
    plane: root.querySelector('#cgPlane'),
    gameOver: root.querySelector('#cgGameOver'),
    farmPanel: root.querySelector('#cgFarmPanel'),
    overBar: root.querySelector('#cgOverBar'),
    overClear: root.querySelector('#cgOverClear'),
    overHint: root.querySelector('#cgOverHint'),
    ovBox: root.querySelector('.cg-over')
  };
  var html = '';
  S.board.forEach(function(t, k){
    var p = k.split(','), x = +p[0], y = +p[1];
    html += '<div class="cg-tile" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px">' + tileSVG(t.typeId, t.rot) + '</div>';
  });
  finalMeeples.forEach(function(m){
    var opt = null;
    if (m.kind === 'field'){
      var rk = FX.byNode[m.node];
      if (rk) opt = { cls:'cg-pick', attr:{ 'data-fx-field': rk, 'role':'button', 'aria-label': playerName(m.p) + ' 농부 — 이 들판 보기' } };
    }
    html += meepleHTML(m, opt);
  });
  html += '<svg class="cg-fx" id="cgFx" xmlns="http://www.w3.org/2000/svg" width="1" height="1" aria-hidden="true"></svg>';
  ui.plane.innerHTML = html;
  attachBoardPanZoom(ui.boardWrap);
  S.view = { tx:0, ty:0, scale:1 };
  requestAnimationFrame(function(){ autoFit(); });
  fxDraw();

  var again = root.querySelector('#cgOverAgain');
  if (again) again.addEventListener('click', function(){ newGame(); });
  var home = root.querySelector('#cgOverHome');
  if (home) home.addEventListener('click', function(){ if (cb.onHome) cb.onHome(); });
  var back = root.querySelector('#cgOverUndo');
  if (back) back.addEventListener('click', function(){ undo(); });
  var viewBtn = root.querySelector('#cgOverView');
  var backBtn = root.querySelector('#cgOverBack');
  if (viewBtn) viewBtn.addEventListener('click', openOverView);
  if (backBtn) backBtn.addEventListener('click', closeOverView);
  if (ui.overClear) ui.overClear.addEventListener('click', function(){ fxSelect(null); });
  if (ui.farmPanel){
    ui.farmPanel.addEventListener('click', function(e){
      var it = e.target.closest ? e.target.closest('.cg-fitem') : null;
      if (!it) return;
      var rk2 = it.getAttribute('data-fx-field');
      fxSelect(FX.sel === rk2 ? null : rk2);
    });
  }
  ui.plane.addEventListener('click', function(e){
    if (S && S.dragMoved) return;
    var mp = e.target.closest ? e.target.closest('.cg-meeple.cg-pick') : null;
    if (!mp) return;
    var rk3 = mp.getAttribute('data-fx-field');
    fxSelect(FX.sel === rk3 ? null : rk3);
  });
}

/* =========================================================
   10. 등록
   ========================================================= */
function mount(container, callbacks){
  root = container;
  cb = callbacks || {};
  bindKeyOnce();
  /* v2.7: 상단 「점수표」 버튼 — app.js 공통 위임은 home/manual/new 만 처리하므로 여기서 점수표 모달을 연다 */
  if (root && !root.__cgScoreBound){
    root.__cgScoreBound = true;
    root.addEventListener('click', function(e){
      var b = e.target && e.target.closest ? e.target.closest('[data-bg-hdr="score"]') : null;
      if (!b) return;
      openScoreModal();
    });
  }
  injectStyle();
  /* v2.3: 진행 중(또는 종료) 게임이 저장돼 있으면 설정 화면을 건너뛰고 바로 그 게임을 복원한다 */
  if (resumeSavedGame()) return;
  renderSetup();
}
function newGame(){
  /* v2.3: 헤더·종료 화면의 「새 게임」만 저장을 지우고 설정 화면으로 돌아간다 */
  closeScoreModal();
  closeTilesModal();   /* v2.8.6 */
  clearSavedGame();
  renderSetup();
}
function unmount(){
  cgClearBadTap();   /* v2.8.4 */
  clearDragNodes();
  closeScoreModal();
  closeTilesModal();   /* v2.8.6 */
  root = null; S = null; ui = {}; history = [];
}

window.BG_GAMES.carcassonne = {
  id: 'carcassonne',
  title: '카르카손',
  mount: mount,
  newGame: newGame,
  unmount: unmount,
  /* 테스트용 내부 접근 (검증 스크립트에서만 사용) */
  _debug: {
    getState: function(){ return S; },
    tileDefs: TILE,
    geom: geom,
    computeFeatures: computeFeatures,
    legalCells: legalCells,
    placeTile: placeTile,
    /* v2.8.3 — 배치 가능 자리 힌트 검증용 */
    hintOn: cgPlayerHint,
    setHint: cgSetPlayerHint,
    hintOwnerIdx: cgHintOwnerIdx,
    toggleHint: toggleHint,
    cellAtClient: cgCellAtClient,
    placeFailReason: cgPlaceFailReason,
    showBadTap: cgShowBadTap,
    clearBadTap: cgClearBadTap,
    placeMeeple: placeMeeple,
    skipMeeple: skipMeeple,
    nextTurn: nextTurn,
    startGame: startGame,
    prefs: prefs,
    /* v2.8 — AI 검증용 */
    AI_LV: CG_AI_LV,
    aiChoosePlan: cgAiChoosePlan,
    aiPlayTurn: aiPlayTurn,
    aiSelfPlay: cgAiSelfPlay,
    buildGameState: buildGameState,
    setBoard: function(cells, deck){ // [{x,y,typeId,rot}]
      S = { screen:'game', riverOn:false, farmersOn:true };
      history = [];
      makeBoard();
      S.deck = (deck || ['B15','B16','B01','B02','B13','B15','B16','B01']).slice(); S.riverDeck = []; S.riverTip = null;
      cells.forEach(function(c){ S.board.set(c.x + ',' + c.y, { typeId:c.typeId, rot:c.rot || 0 }); });
    },
    renderGame: renderGame,
    updateAll: updateAll,
    autoFit: autoFit,
    setCurrent: function(typeId, rot){ var noPlace = !cgTilePlaceableInAnyRot(typeId); S.current = noPlace ? { typeId:typeId, fromRiver:false, noPlace:true } : { typeId:typeId, fromRiver:false }; S.rot = rot || 0; S.step = 'place'; updateAll(); autoFit(); },
    discardUnplaceable: discardUnplaceable,
    drawNext: drawNext,
    tilePlaceable: cgTilePlaceableInAnyRot,
    cellsBorderPath: cgCellsBorderPath,
    discardTile: cgDiscardTile,
    endGame: endGame,
    undo: undo,
    canUndo: canUndo,
    historyLen: function(){ return history.length; },
    snapshotState: snapshotState,
    renderSetup: renderSetup,
    tileSVG: tileSVG,
    tileGroups: cgTileGroups,          /* v2.8.6: 남은 타일 현황 검증용 */
    openTilesModal: openTilesModal,    /* v2.8.6 */
    closeTilesModal: closeTilesModal,  /* v2.8.6 */
    svgMeeple: svgMeeple,
    ghostSVG: ghostSVG,
    meepleOutline: MEEPLE_OUTLINE,
    saveGame: saveGame,
    clearSavedGame: clearSavedGame,
    SAVE_KEY: SAVE_KEY,
    /* v2.4: 종료 후 농부 들판 강조 검증용 */
    _fxGrassGrid: fxGrassGrid,
    _fxFieldMask: fxFieldMask,
    _fxFieldPath: fxFieldPath,
    _fxCityShapePath: fxCityShapePath,
    _fxStroke: fxStrokeSamples,
    _roadCenterline: cgRoadCenterline,
    _fxSelect: fxSelect,
    _fxState: function(){ return FX; }
  }
};
})();
