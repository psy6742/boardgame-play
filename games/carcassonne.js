/* 🏰 카르카손 (Carcassonne) — 보드게임 플레이 모듈
   window.BG_GAMES.carcassonne = { mount(container, { onHome, openManual }), newGame(), manual }
   - 기본판 72장 분포(시작 타일 포함) + 강 확장 12장
   - 규칙 기준: 보드게임메이트(boardgamemate.com/games/carcassonne) 규칙 요약을 오프라인 내장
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
def('B12', { edges:'FFRF', count:2, cloister:{a:[0.50,0.36]}, roads:[RR([2],[0.50,0.70])],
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
def('B13', { edges:'CCRC', count:1, cities:[CC([0,1,3],{a:[0.50,0.30]})], roads:[RR([2],[0.50,0.80])],
             fields:[ F([['R',2,0]],[0],[0.78,0.92]), F([['R',2,1]],[0],[0.22,0.92]) ] });
def('B14', { edges:'CCRC', count:2, cities:[CC([0,1,3],{p:true,a:[0.50,0.30]})], roads:[RR([2],[0.50,0.80])],
             fields:[ F([['R',2,0]],[0],[0.78,0.92]), F([['R',2,1]],[0],[0.22,0.92]) ] });
def('B15', { edges:'FRFR', count:8, roads:[RR([1,3],[0.50,0.50])],
             fields:[ F([['F',0],['R',3,1],['R',1,0]],[],[0.50,0.20]), F([['F',2],['R',3,0],['R',1,1]],[],[0.50,0.80]) ] });
def('B16', { edges:'FFRR', count:9, roads:[RR([2,3],[0.20,0.80])],
             fields:[ F([['R',3,0],['R',2,1]],[],[0.13,0.88]), F([['F',0],['F',1],['R',3,1],['R',2,0]],[],[0.56,0.40]) ] });
def('B17', { edges:'CRFR', count:4, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([1,3],[0.50,0.50])],
             fields:[ F([['R',3,1],['R',1,0]],[0],[0.50,0.37]), F([['F',2],['R',3,0],['R',1,1]],[],[0.50,0.80]) ] });
def('B18', { edges:'CFRR', count:3, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([2,3],[0.20,0.80])],
             fields:[ F([['R',3,0],['R',2,1]],[],[0.12,0.90]), F([['F',1],['R',3,1],['R',2,0]],[0],[0.70,0.52]) ] });
def('B19', { edges:'CRRF', count:3, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([1,2],[0.80,0.80])],
             fields:[ F([['R',1,1],['R',2,0]],[],[0.88,0.90]), F([['F',3],['R',1,0],['R',2,1]],[0],[0.30,0.52]) ] });
def('B20', { edges:'CRRC', count:3, cities:[CC([0,3],{a:[0.26,0.26]})], roads:[RR([1,2],[0.80,0.80])],
             fields:[ F([['R',1,1],['R',2,0]],[],[0.90,0.90]), F([['R',1,0],['R',2,1]],[0],[0.70,0.56]) ] });
def('B21', { edges:'CRRC', count:2, cities:[CC([0,3],{p:true,a:[0.26,0.26]})], roads:[RR([1,2],[0.80,0.80])],
             fields:[ F([['R',1,1],['R',2,0]],[],[0.90,0.90]), F([['R',1,0],['R',2,1]],[0],[0.70,0.56]) ] });
def('B22', { edges:'FRRR', count:4, roads:[RR([1,2,3],[0.50,0.50])],
             fields:[ F([['F',0],['R',3,1],['R',1,0]],[],[0.50,0.20]), F([['R',3,0],['R',2,1]],[],[0.18,0.84]), F([['R',1,1],['R',2,0]],[],[0.82,0.84]) ] });
def('B23', { edges:'CRRR', count:3, cities:[CC([0],{a:[0.50,0.17]})], roads:[RR([1,2,3],[0.50,0.50])],
             fields:[ F([['R',3,1]],[0],[0.18,0.35]), F([['R',1,0]],[0],[0.82,0.35]), F([['R',3,0],['R',2,1]],[],[0.18,0.84]), F([['R',1,1],['R',2,0]],[],[0.82,0.84]) ] });
def('B24', { edges:'RRRR', count:1, roads:[RR([0,1,2,3],[0.50,0.50])],
             fields:[ F([['R',0,1],['R',1,0]],[],[0.84,0.16]), F([['R',1,1],['R',2,0]],[],[0.84,0.84]), F([['R',2,1],['R',3,0]],[],[0.16,0.84]), F([['R',3,1],['R',0,0]],[],[0.16,0.16]) ] });

/* --- 강 확장 (12장) --- */
def('RSRC', { edges:'FFVF', count:1, river:[2], riverSeg:[[2]], fields:[ F([['F',0],['F',1],['F',3]], [], [0.50,0.22]) ] });
def('RLAK', { edges:'FFVF', count:1, river:[2], riverSeg:[[2]], fields:[ F([['F',0],['F',1],['F',3]], [], [0.50,0.22]) ] });
def('R25',  { edges:'RVRV', count:1, river:[1,3], riverSeg:[[1,3]], roads:[RR([0,2],[0.50,0.50])], cloister:{a:[0.24,0.30]},
              fields:[ F([['R',0,0]],[],[0.12,0.10]), F([['R',0,1]],[],[0.82,0.14]), F([['R',2,0]],[],[0.82,0.88]), F([['R',2,1]],[],[0.18,0.88]) ] });
def('R26',  { edges:'CVRV', count:1, cities:[CC([0],{a:[0.50,0.16]})], river:[1,3], riverSeg:[[1,3]], roads:[RR([2],[0.50,0.76])],
              fields:[ F([],[0],[0.22,0.34]), F([],[0],[0.78,0.34]), F([['R',2,0]],[],[0.82,0.88]), F([['R',2,1]],[],[0.18,0.88]) ] });
def('R27',  { edges:'FVFV', count:2, river:[1,3], riverSeg:[[1,3]],
              fields:[ F([['F',0]],[],[0.50,0.14]), F([['F',2]],[],[0.50,0.86]) ] });
def('R28',  { edges:'FFVV', count:2, river:[2,3], riverSeg:[[2,3]],
              fields:[ F([],[],[0.14,0.88]), F([['F',0],['F',1]],[],[0.64,0.28]) ] });
def('R29',  { edges:'CVCV', count:1, cities:[CC([0],{a:[0.50,0.15]}), CC([2],{a:[0.50,0.85]})], river:[1,3], riverSeg:[[1,3]],
              fields:[ F([],[0],[0.50,0.35]), F([],[1],[0.50,0.65]) ] });
def('R30',  { edges:'CCVV', count:1, cities:[CC([0,1],{a:[0.68,0.26]})], river:[2,3], riverSeg:[[2,3]],
              fields:[ F([],[0],[0.24,0.30]), F([],[],[0.13,0.88]) ] });
def('R31',  { edges:'RVRV', count:1, river:[1,3], riverSeg:[[1,3]], roads:[RR([0,2],[0.50,0.50])],
              fields:[ F([['R',0,0]],[],[0.20,0.18]), F([['R',0,1]],[],[0.80,0.18]), F([['R',2,0]],[],[0.80,0.82]), F([['R',2,1]],[],[0.20,0.82]) ] });
def('R32',  { edges:'RRVV', count:1, river:[2,3], riverSeg:[[2,3]], roads:[RR([0,1],[0.80,0.18])],
              fields:[ F([['R',0,1],['R',1,0]],[],[0.86,0.12]), F([['R',0,0],['R',1,1]],[],[0.38,0.46]), F([],[],[0.13,0.88]) ] });

var TILE_NAME = {
  B00:'수도원', B12:'길 있는 수도원', B01:'성 하나', B02:'마주 보는 성', B03:'이어진 성 두 곳',
  B04:'긴 성', B05:'긴 성+방패', B06:'모퉁이 성', B07:'모퉁이 성+방패', B08:'세 면 성', B09:'세 면 성+방패',
  B10:'가득 찬 성', B13:'성+길', B14:'성+길+방패', B15:'곧은 길', B16:'굽은 길', B17:'성+곧은 길',
  B18:'성+굽은 길', B19:'성+굽은 길', B20:'모퉁이 성+굽은 길', B21:'모퉁이 성+굽은 길+방패',
  B22:'세 갈래 길', B23:'성+세 갈래 길', B24:'네 갈래 길',
  RSRC:'강 샘', RLAK:'강 호수', R25:'강+수도원+다리', R26:'강+성+다리', R27:'곧은 강', R28:'굽은 강',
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
      attach: f.attach.map(function(at){ return at[0] === 'F' ? ['F', r(at[1])] : ['R', r(at[1]), at[2]]; }),
      cities: f.cities.slice(),
      a: rotPt(f.a, rot)
    };
  });
  var fieldSlot = {};
  fields.forEach(function(f, i){
    f.attach.forEach(function(at){ fieldSlot[at[0] === 'F' ? ('F' + at[1]) : ('R' + at[1] + ',' + at[2])] = i; });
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
function cityCap(dir, pennant){
  var g = '<g transform="rotate(' + (dir * 90) + ' 50 50)">';
  g += '<path d="M -4,-4 H 104 V 15 Q 50,47 -4,15 Z" fill="url(#cgCity)"/>';
  g += '<path d="M -4,15 Q 50,47 104,15" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="round"/>';
  g += house(15,11) + house(32,8) + house(50,9) + house(67,12) + house(84,14);
  if (pennant) g += shield(70, 26);
  g += '</g>';
  return g;
}
function cityCorner(rotDeg, pennant){
  var inner = '<path d="M -4,-4 H 84 A 88 88 0 0 1 -4,84 Z" fill="url(#cgCity)"/>' +
    '<path d="M 84,-4 A 88 88 0 0 1 -4,84" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="round"/>' +
    house(10,12) + house(32,9) + house(54,9) + house(10,34) + house(9,55);
  if (pennant) inner += shield(56, 42);
  return '<g transform="rotate(' + rotDeg + ' 50 50)">' + inner + '</g>';
}
function cityBand(pennant){
  var s = '<path d="M 0,3 Q 50,50 100,3 L 100,97 Q 50,50 0,97 Z" fill="url(#cgCity)"/>' +
    '<path d="M 0,3 Q 50,50 100,3" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M 0,97 Q 50,50 100,97" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="round"/>' +
    house(14,40) + house(38,42) + house(68,50) + house(86,40);
  if (pennant) s += shield(44, 48);
  return s;
}
function cityThree(pennant){
  var s = '<path d="M -4,-4 H 104 V 104 Q 50,56 -4,104 Z" fill="url(#cgCity)"/>' +
    '<path d="M 104,104 Q 50,56 -4,104" fill="none" stroke="#8f6b3c" stroke-width="3.2" stroke-linecap="round"/>' +
    house(12,18) + house(44,11) + house(76,18) + house(14,50) + house(78,50) + house(46,70);
  if (pennant) s += shield(24, 30);
  return s;
}
function cityFull(pennant){
  var s = '<rect x="-4" y="-4" width="108" height="108" fill="url(#cgCity)"/>' +
    house(12,16) + house(50,11) + house(84,22) + house(16,50) + house(70,50) + house(20,80) + house(80,82);
  if (pennant) s += shield(43, 42);
  return s;
}
function roadPath(d){
  return '<path d="' + d + '" fill="none" stroke="#b89b6a" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#fbf4e2" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/>';
}
function junction(){
  return '<circle cx="50" cy="50" r="9.5" fill="#efd24e" stroke="#b08a1c" stroke-width="2"/>';
}
function bridge(){
  return '<rect x="39" y="43" width="22" height="14" rx="2.5" fill="#c99a5e" stroke="#7a5a30" stroke-width="2"/>' +
         '<path d="M 44,43 V 57 M 50,43 V 57 M 56,43 V 57" stroke="#7a5a30" stroke-width="1.2" opacity=".7"/>';
}
function riverPath(d){
  return '<path d="' + d + '" fill="none" stroke="#2d7cc6" stroke-width="21" stroke-linecap="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#5fb0ee" stroke-width="16" stroke-linecap="round"/>' +
         '<path d="' + d + '" fill="none" stroke="#c7e8fc" stroke-width="5" stroke-linecap="round" stroke-dasharray="5 11" opacity=".95"/>';
}
function pond(big){
  var rx = big ? 19 : 15, ry = big ? 14.5 : 12;
  return '<ellipse cx="50" cy="' + (big ? 42 : 41) + '" rx="' + rx + '" ry="' + ry + '" fill="#4d9fe3" stroke="#2d7cc6" stroke-width="3"/>' +
         '<ellipse cx="' + (big ? 44 : 45) + '" cy="' + (big ? 37 : 36) + '" rx="' + (big ? 6 : 5) + '" ry="3.2" fill="#c7e8fc" opacity=".85"/>' +
         '<path d="M 60,30 q 7,-5 10,1" fill="none" stroke="#3a8a3f" stroke-width="2.2" stroke-linecap="round"/>';
}
function cloisterArt(cx, cy){
  return '<g transform="translate(' + cx + ',' + cy + ')"><rect x="-12" y="-4" width="24" height="16" rx="2" fill="#f6ead0" stroke="#8f6b3c" stroke-width="2.4"/>' +
    '<path d="M -15,-4 L 0,-17 L 15,-4 Z" fill="#c8643a" stroke="#8f6b3c" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M 0,-17 V -24 M -4,-21 H 4" stroke="#7a5a30" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="-3" y="2" width="6" height="10" fill="#8f6b3c"/></g>';
}

var CITY_ART = {
  B01: [function(){ return cityCap(0,false); }],
  B02: [function(){ return cityCap(0,false); }, function(){ return cityCap(2,false); }],
  B03: [function(){ return cityCap(0,false); }, function(){ return cityCap(1,false); }],
  B04: [function(){ return cityBand(false); }],
  B05: [function(){ return cityBand(true); }],
  B06: [function(){ return cityCorner(0,false); }],
  B07: [function(){ return cityCorner(0,true); }],
  B08: [function(){ return cityThree(false); }],
  B09: [function(){ return cityThree(true); }],
  B10: [function(){ return cityFull(true); }],
  B13: [function(){ return cityThree(false); }],
  B14: [function(){ return cityThree(true); }],
  B17: [function(){ return cityCap(0,false); }],
  B18: [function(){ return cityCap(0,false); }],
  B19: [function(){ return cityCap(0,false); }],
  B20: [function(){ return cityCorner(0,false); }],
  B21: [function(){ return cityCorner(0,true); }],
  B23: [function(){ return cityCap(0,false); }],
  R26: [function(){ return cityCap(0,false); }],
  R29: [function(){ return cityCap(0,false); }, function(){ return cityCap(2,false); }],
  R30: [function(){ return cityCorner(90,false); }]
};
var ROAD_ART = {
  B12: function(){ return roadPath('M50,100 L50,44'); },
  B13: function(){ return roadPath('M50,100 L50,74'); },
  B14: function(){ return roadPath('M50,100 L50,74'); },
  B15: function(){ return roadPath('M-4,50 L104,50'); },
  B16: function(){ return roadPath('M-4,50 Q50,50 50,104'); },
  B17: function(){ return roadPath('M-4,50 L104,50'); },
  B18: function(){ return roadPath('M-4,50 Q50,50 50,104'); },
  B19: function(){ return roadPath('M104,50 Q50,50 50,104'); },
  B20: function(){ return roadPath('M104,50 Q54,56 50,104'); },
  B21: function(){ return roadPath('M104,50 Q54,56 50,104'); },
  B22: function(){ return roadPath('M-4,50 L104,50') + roadPath('M50,50 L50,104') + junction(); },
  B23: function(){ return roadPath('M-4,50 L104,50') + roadPath('M50,50 L50,104') + junction(); },
  B24: function(){ return roadPath('M50,-4 L50,104') + roadPath('M-4,50 L104,50') + junction(); },
  R25: function(){ return roadPath('M50,-4 L50,104') + bridge(); },
  R26: function(){ return roadPath('M50,40 L50,104') + bridge(); },
  R31: function(){ return roadPath('M50,-4 L50,104') + bridge(); },
  R32: function(){ return roadPath('M50,-4 Q50,50 104,50'); }
};
var RIVER_ART = {
  RSRC: function(){ return pond(false) + riverPath('M50,52 C46,68 53,84 50,104'); },
  RLAK: function(){ return pond(true) + riverPath('M50,55 C47,70 52,84 50,104'); },
  R25:  function(){ return riverPath('M-4,50 C18,42 32,58 50,50 C68,42 82,58 104,50'); },
  R26:  function(){ return riverPath('M-4,50 C18,42 32,58 50,50 C68,42 82,58 104,50'); },
  R27:  function(){ return riverPath('M-4,50 C18,42 32,58 50,50 C68,42 82,58 104,50'); },
  R28:  function(){ return riverPath('M-4,46 C30,44 52,60 50,104'); },
  R29:  function(){ return riverPath('M-4,50 C18,42 32,58 50,50 C68,42 82,58 104,50'); },
  R30:  function(){ return riverPath('M-4,46 C30,44 52,60 50,104'); },
  R31:  function(){ return riverPath('M-4,50 C18,42 32,58 50,50 C68,42 82,58 104,50'); },
  R32:  function(){ return riverPath('M-4,46 C30,44 52,60 50,104'); }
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
  if (d.cloister) s += cloisterArt(d.cloister.a[0] * 100, d.cloister.a[1] * 100);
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

/* =========================================================
   4. 게임 상태 · 엔진
   ========================================================= */
var prefs = { n:2, colors:['red','blue','yellow','green','black'], river:false };
var S = null;                 // 게임 상태
var root = null;              // 모듈 컨테이너
var cb = { onHome:null, openManual:null };
var ui = {};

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
  for (var i=0;i<prefs.n;i++) S.players.push({ color: prefs.colors[i], score:0, meeples:7, name:'플레이어 ' + (i+1) });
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

function startGame(){
  S = { screen:'game', riverOn: !!prefs.river };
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
  drawNext();
  renderGame();
  requestAnimationFrame(function(){ autoFit(); });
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

function drawNext(){
  var guard = 0;
  while (guard++ < 200){
    var typeId = null, fromRiver = false;
    if (S.riverDeck.length){ typeId = S.riverDeck.pop(); fromRiver = true; }
    else if (S.deck.length){ typeId = S.deck.pop(); fromRiver = false; }
    else { S.current = null; return; }
    var bestRot = 0, bestN = -1;
    for (var r=0; r<4; r++){
      var n = legalCells(typeId, r).length;
      if (n > bestN){ bestN = n; bestRot = r; }
    }
    if (bestN <= 0){
      S.log.unshift('놓을 수 없는 타일(' + (TILE_NAME[typeId] || typeId) + ')은 상자에 넣었어요');
      if (fromRiver && S.riverTip && S.board.has(key(S.riverTip.x, S.riverTip.y))){ S.riverTip = null; }
      continue;
    }
    S.current = { typeId: typeId, fromRiver: fromRiver };
    S.rot = bestRot;
    S.step = 'place';
    S.placed = null;
    S.opts = [];
    S.closedRoots = new Set();
    return;
  }
  S.current = null;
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
    events.push({ kind:kind, pts:pts, winners:winners, detail:detail || '' });
  }
  F.comps.city.forEach(function(c){
    if (!c.open) settle('city', c, c.cells.size * 2 + c.pennants * 2, '타일 ' + c.cells.size + '×2' + (c.pennants ? ' + 방패 ' + c.pennants + '×2' : ''));
  });
  F.comps.road.forEach(function(c){ if (!c.open) settle('road', c, c.cells.size, '타일 ' + c.cells.size); });
  F.comps.cloister.forEach(function(c){ if (c.complete) settle('cloister', c, 9, '주변 8칸 + 자기 1'); });
  return { F:F, events:events, closedRoots:closedRoots };
}
function eventText(ev){
  var who = ev.winners.map(colorName).join(' · ');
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
  g.cities.forEach(function(c, i){
    var n = nidCity(x, y, i), r = F2.find(n), comp = F2.comps.city.get(r);
    if (comp && !comp.meeples.length && !closed.has(r)) opts.push({ kind:'city', node:n, label:'성에 기사 놓기', a:c.a });
  });
  g.roads.forEach(function(c, i){
    var n = nidRoad(x, y, i), r = F2.find(n), comp = F2.comps.road.get(r);
    if (comp && !comp.meeples.length && !closed.has(r)) opts.push({ kind:'road', node:n, label:'길에 강도 놓기', a:c.a });
  });
  if (g.cloister){
    var n = nidCloister(x, y), comp = F2.comps.cloister.get(n);
    if (comp && !comp.meeples.length && !closed.has(n)) opts.push({ kind:'cloister', node:n, label:'수도원에 수도승 놓기', a:g.cloister.a });
  }
  g.fields.forEach(function(f, i){
    var n = nidField(x, y, i), r = F2.find(n), comp = F2.comps.field.get(r);
    if (comp && !comp.meeples.length && !closed.has(r)) opts.push({ kind:'field', node:n, label:'들판에 농부 눕히기 (게임 끝에 점수)', a:f.a });
  });
  return opts;
}

function placeTile(x, y){
  if (!S || S.screen !== 'game' || S.step !== 'place' || !S.current) return;
  var typeId = S.current.typeId, rot = S.rot;
  if (legalCells(typeId, rot).indexOf(key(x, y)) < 0) return;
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
  var res = scoreCompleted();
  S.closedRoots = res.closedRoots;
  res.events.forEach(function(ev){ S.log.unshift(eventText(ev)); });
  S.placed = { x:x, y:y, typeId:typeId, rot:rot };
  S.step = 'meeple';
  S.opts = meepleOptions();
  if (S.players[S.cur].meeples <= 0 || !S.opts.length){
    if (S.players[S.cur].meeples <= 0) S.log.unshift('미플이 없어서 ' + colorName(S.cur) + '는 건너뛰어요');
    else if (!res.events.length) S.log.unshift('');
    finishTurn();
    return;
  }
  updateAll();
  fitNow();
}
function placeMeeple(node){
  if (!S || S.step !== 'meeple') return;
  if (S.players[S.cur].meeples <= 0) return;
  var opt = null;
  for (var i=0; i<S.opts.length; i++) if (S.opts[i].node === node) opt = S.opts[i];
  if (!opt) return;
  S.players[S.cur].meeples--;
  S.meeples.push({ p:S.cur, kind:opt.kind, node:opt.node, x:S.placed.x, y:S.placed.y, a:opt.a });
  var res = scoreCompleted();
  res.events.forEach(function(ev){
    if (ev.kind === 'field') return;
    S.log.unshift(eventText(ev));
  });
  finishTurn();
}
function skipMeeple(){ if (S && S.step === 'meeple') finishTurn(); }

function finishTurn(){
  S.step = 'place';
  S.placed = null;
  S.opts = [];
  S.closedRoots = new Set();
  if (!S.riverDeck.length && !S.deck.length){ endGame(); return; }
  S.cur = (S.cur + 1) % S.players.length;
  drawNext();
  if (!S.current){ endGame(); return; }
  updateAll();
  fitNow();
}

/* ---------- 게임 종료 · 최종 점수 ---------- */
function endGame(){
  var F = computeFeatures(S.board);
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
  F.comps.field.forEach(function(f){
    if (!f.meeples.length) return;
    var names = [];
    f.cityRoots.forEach(function(r){ if (completeCities.has(r)) names.push(r); });
    if (!names.length) return;
    settleFinal('field', f, names.length * 3, '완성된 성 ' + names.length + '개 × 3');
  });
  S.finalEvents = events;
  var ranking = S.players.map(function(pl, idx){
    var add = scored[idx];
    var total = pl.score + add.city + add.road + add.cloister + add.field;
    return { idx:idx, color:pl.color, name:pl.name, base:pl.score, add:add, total:total };
  }).sort(function(a,b){ return b.total - a.total; });
  var top = ranking[0] ? ranking[0].total : 0;
  S.over = { ranking:ranking, winners: ranking.filter(function(r){ return r.total === top; }).map(function(r){ return r.idx; }) };
  S.screen = 'over';
  renderOver();
}

/* ---------- 드로잉 타일 확인용 헬퍼 ---------- */
function featureKindName(kind){
  return kind === 'city' ? '기사' : kind === 'road' ? '강도' : kind === 'cloister' ? '수도승' : '농부';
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
    '.cg-root{position:absolute;inset:0;overflow:hidden;font-family:inherit;color:#1c2740;}',
    /* 설정 */
    '.cg-setup{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 12%,#fffaf0 0%,#e9eff9 62%,#dde6f4 100%);}',
    '.cg-setup-card{width:min(780px,94%);max-height:calc(100% - 20px);background:#fff;border-radius:22px;border:2px solid #e2e8f4;box-shadow:0 18px 46px rgba(25,40,90,.18);padding:16px 26px 18px;display:flex;flex-direction:column;gap:11px;overflow:hidden;}',
    '.cg-setup-head{text-align:center;}',
    '.cg-logo{font-size:29px;font-weight:900;letter-spacing:-.6px;color:#20305c;}',
    '.cg-tag{font-size:13.5px;color:#63718c;font-weight:700;margin-top:2px;}',
    '.cg-set-row{display:grid;grid-template-columns:96px minmax(0,1fr);align-items:center;gap:10px;}',
    '.cg-set-label{font-size:14.5px;font-weight:900;color:#23365f;}',
    '.cg-seg{display:flex;gap:8px;}',
    '.cg-seg-btn{height:42px;min-width:72px;border-radius:12px;font-size:16px;font-weight:900;background:#f1f5fc;border:2px solid #d3dcee;color:#24365f;}',
    '.cg-seg-btn.on{background:linear-gradient(180deg,#2a63e0,#1b46b0);border-color:#16388f;color:#fff;box-shadow:0 3px 0 #12307e;}',
    '.cg-set-players{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;}',
    '.cg-pcolor{display:flex;align-items:center;gap:6px;background:#f4f7fd;border:1.5px solid #dbe3f2;border-radius:12px;padding:5px 9px;}',
    '.cg-pcolor .nm{font-size:13.5px;font-weight:800;color:#34456c;min-width:56px;}',
    '.cg-dotchip{width:26px;height:26px;border-radius:50%;border:3px solid transparent;box-shadow:0 2px 4px rgba(0,0,0,.2);}',
    '.cg-dotchip.on{border-color:#1c2a48;transform:scale(1.1);}',
    '.cg-set-river{display:flex;align-items:center;gap:10px;}',
    '.cg-toggle{height:42px;min-width:104px;border-radius:12px;font-size:15px;font-weight:900;background:#eef2f8;border:2px solid #d3dcee;color:#4a5875;}',
    '.cg-toggle.on{background:linear-gradient(180deg,#39a5ec,#1f7cc9);border-color:#155f9e;color:#fff;box-shadow:0 3px 0 #12507f;}',
    '.cg-hint{font-size:12px;color:#6e7c96;line-height:1.4;font-weight:600;}',
    '.cg-set-flow{display:flex;justify-content:center;gap:8px;font-size:13px;font-weight:800;color:#3a4c76;background:#f3f7fe;border:1.5px dashed #c3d3ef;border-radius:12px;padding:8px 10px;}',
    '.cg-set-flow span:nth-child(even){color:#8ea1c4;}',
    '.cg-start-btn{align-self:center;height:48px;min-width:220px;font-size:18px;border-radius:14px;}',
    /* 게임 레이아웃 */
    '.cg-game{position:absolute;inset:0;display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:8px;padding:8px;overflow:hidden;}',
    '.cg-board-wrap{position:relative;border-radius:16px;overflow:hidden;touch-action:none;background:radial-gradient(circle at 28% 18%,#d5e8b6 0%,#b3d48d 48%,#93bc6a 100%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.4),inset 0 8px 26px rgba(40,70,20,.2);}',
    '.cg-plane{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;}',
    '.cg-tile{position:absolute;width:64px;height:64px;border-radius:2px;overflow:hidden;}',
    '.cg-tile.last::after{content:"";position:absolute;inset:0;border:3px solid rgba(255,255,255,.85);border-radius:3px;box-shadow:0 0 0 2px rgba(30,60,30,.45) inset;pointer-events:none;animation:cgLast 1.4s ease-out;}',
    '@keyframes cgLast{0%{opacity:1}70%{opacity:.9}100%{opacity:0}}',
    '.cg-svg-tile{display:block;width:100%;height:100%;}',
    '.cg-mark{position:absolute;border-radius:9px;border:3px dashed rgba(255,255,255,.95);background:rgba(255,255,255,.3);box-shadow:0 0 0 2px rgba(20,60,20,.4),inset 0 0 14px rgba(255,255,255,.6);cursor:pointer;overflow:hidden;animation:cgPulse 1.15s infinite;z-index:3;}',
    '.cg-mark .cg-svg-tile{opacity:.55;}',
    '@keyframes cgPulse{0%,100%{box-shadow:0 0 0 2px rgba(20,60,20,.4),inset 0 0 14px rgba(255,255,255,.6);}50%{box-shadow:0 0 0 4px rgba(255,255,255,.95),inset 0 0 18px rgba(255,255,255,.9);}}',
    '.cg-meeple{position:absolute;pointer-events:none;z-index:6;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4));}',
    '.cg-meeple svg{display:block;width:100%;height:100%;}',
    '.cg-meeple.farmer{transform:rotate(90deg) scale(.9);transform-origin:50% 50%;}',
    '.cg-spot{position:absolute;width:28px;height:28px;margin-left:-14px;margin-top:-14px;border-radius:50%;background:rgba(255,255,255,.96);border:3px solid #1f4bb8;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:8;box-shadow:0 3px 9px rgba(0,0,0,.35);animation:cgPulse2 1.05s infinite;}',
    '.cg-spot svg{width:18px;height:20px;display:block;}',
    '@keyframes cgPulse2{0%,100%{box-shadow:0 3px 9px rgba(0,0,0,.35),0 0 0 0 rgba(31,75,184,.55);}50%{box-shadow:0 3px 9px rgba(0,0,0,.35),0 0 0 7px rgba(31,75,184,0);}}',
    '.cg-zoom{position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:5px;z-index:9;}',
    '.cg-zoom button{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.94);border:2px solid #cfd9ec;font-size:19px;font-weight:900;color:#23365f;box-shadow:0 3px 8px rgba(20,30,60,.25);}',
    '.cg-zoom button:active{transform:scale(.94);}',
    /* 오른쪽 패널 */
    '.cg-panel{display:flex;flex-direction:column;gap:7px;min-height:0;overflow:hidden;}',
    '.cg-panel section{background:#fff;border-radius:14px;border:2px solid #e2e8f4;box-shadow:0 4px 10px rgba(25,40,90,.07);padding:8px 10px;}',
    '.cg-turn{display:flex;flex-direction:column;gap:3px;flex:0 0 auto;}',
    '.cg-turn-who{display:flex;align-items:center;gap:7px;font-size:17px;font-weight:900;color:#1b2a4a;}',
    '.cg-dot{width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 2px rgba(0,0,0,.15);flex:0 0 auto;}',
    '.cg-step{font-size:12.5px;font-weight:800;color:#3b548c;line-height:1.35;}',
    '.cg-draw{flex:0 0 auto;}',
    '.cg-draw-head{font-size:12.5px;font-weight:900;color:#5a6a88;margin-bottom:5px;display:flex;align-items:center;gap:6px;}',
    '.cg-src{font-size:10.5px;font-weight:900;color:#fff;background:#2f8bd6;border-radius:999px;padding:1px 7px;}',
    '.cg-src:empty{display:none;}',
    '.cg-draw-body{display:flex;gap:9px;align-items:center;}',
    '.cg-preview{width:104px;height:104px;flex:0 0 auto;border-radius:12px;overflow:hidden;background:#cfe3b0;box-shadow:0 3px 8px rgba(20,40,20,.25);}',
    '.cg-preview svg{display:block;width:100%;height:100%;}',
    '.cg-preview.dim{opacity:.45;}',
    '.cg-draw-side{display:flex;flex-direction:column;gap:6px;flex:1 1 auto;min-width:0;}',
    '.cg-rot-btn,.cg-skip-btn{height:38px;font-size:13.5px;padding:0 8px;border-radius:11px;}',
    '.cg-deck{flex:0 0 auto;}',
    '.cg-deck-row{display:flex;align-items:baseline;gap:5px;font-size:13px;font-weight:800;color:#4a5b7d;}',
    '.cg-deck-row b{font-size:19px;color:#1c2a48;font-variant-numeric:tabular-nums;}',
    '.cg-deck-river b{color:#1d6fb8;}',
    '.cg-players{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px;overflow:hidden;}',
    '.cg-prow{display:grid;grid-template-columns:16px 58px minmax(0,1fr) auto;align-items:center;gap:6px;padding:4px 6px;border-radius:10px;border:2px solid transparent;}',
    '.cg-prow.cur{background:#eef4ff;border-color:#b9d0fb;}',
    '.cg-prow .cg-pname{font-size:12.5px;font-weight:900;color:#32446b;}',
    '.cg-pips{display:flex;gap:3px;align-items:center;}',
    '.cg-pips i{width:9px;height:9px;border-radius:50%;display:block;box-shadow:inset 0 -1px 0 rgba(0,0,0,.25);}',
    '.cg-pips i.off{opacity:.17;box-shadow:none;}',
    '.cg-score{font-size:22px;font-weight:900;color:#16264c;font-variant-numeric:tabular-nums;min-width:34px;text-align:right;}',
    '.cg-log{flex:0 0 auto;height:70px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;}',
    '.cg-log div{font-size:11.5px;font-weight:800;color:#43537a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.cg-log div:first-child{color:#16439c;}',
    /* 종료 화면 */
    '.cg-over{position:absolute;inset:0;background:rgba(16,26,56,.6);display:flex;align-items:center;justify-content:center;z-index:30;}',
    '.cg-over-card{width:min(720px,94%);max-height:calc(100% - 20px);background:#fff;border-radius:22px;border:2px solid #e2e8f4;box-shadow:0 22px 60px rgba(0,0,0,.4);padding:16px 22px 16px;display:flex;flex-direction:column;gap:9px;overflow:hidden;}',
    '.cg-over-title{font-size:24px;font-weight:900;color:#1b2a4a;text-align:center;}',
    '.cg-over-sub{font-size:12.5px;font-weight:700;color:#67758f;text-align:center;margin-top:-4px;}',
    '.cg-rank{display:flex;flex-direction:column;gap:6px;overflow:hidden;}',
    '.cg-rrow{display:grid;grid-template-columns:34px 18px 66px 1fr auto;align-items:center;gap:8px;padding:6px 10px;border-radius:12px;background:#f5f8fe;border:2px solid #e1e8f5;}',
    '.cg-rrow.win{background:linear-gradient(90deg,#fff7dc,#fffdf4);border-color:#f0cf72;}',
    '.cg-rrow .rk{font-size:17px;font-weight:900;color:#4a5b7d;text-align:center;}',
    '.cg-rrow .rn{font-size:14.5px;font-weight:900;color:#24365f;}',
    '.cg-rrow .rb{font-size:11.5px;font-weight:700;color:#5f6f8e;line-height:1.35;}',
    '.cg-rrow .rt{font-size:24px;font-weight:900;color:#16264c;font-variant-numeric:tabular-nums;}',
    '.cg-over-btns{display:flex;justify-content:center;gap:10px;margin-top:2px;}'
  ].join('\n');
  document.head.appendChild(style);
}

function ensurePrefsColors(){
  prefs.colors = prefs.colors.slice();
  while (prefs.colors.length < prefs.n){
    for (var i=0;i<COLOR_ORDER.length;i++){
      if (prefs.colors.indexOf(COLOR_ORDER[i]) < 0){ prefs.colors.push(COLOR_ORDER[i]); break; }
    }
  }
  if (prefs.colors.length > prefs.n) prefs.colors = prefs.colors.slice(0, prefs.n);
}

function renderSetup(){
  injectStyle();
  S = null;
  ensurePrefsColors();
  var html = '' +
  '<div class="cg-root">' +
    '<div class="cg-setup"><div class="cg-setup-card">' +
      '<div class="cg-setup-head"><div class="cg-logo">🏰 카르카손</div>' +
      '<div class="cg-tag">타일을 이어 도시 · 길 · 수도원을 완성하고, 미플을 놓아 점수를 얻어요!</div></div>' +
      '<div class="cg-set-row"><div class="cg-set-label">인원수</div><div class="cg-seg" id="cgSetN">' +
        [2,3,4,5].map(function(n){ return '<button type="button" class="cg-seg-btn' + (n === prefs.n ? ' on' : '') + '" data-n="' + n + '">' + n + '명</button>'; }).join('') +
      '</div></div>' +
      '<div class="cg-set-row"><div class="cg-set-label">플레이어 색</div><div class="cg-set-players" id="cgSetColors"></div></div>' +
      '<div class="cg-set-row"><div class="cg-set-label">강 확장</div><div class="cg-set-river">' +
        '<button type="button" id="cgSetRiver" class="cg-toggle' + (prefs.river ? ' on' : '') + '">' + (prefs.river ? '🌊 켜짐' : '꺼짐') + '</button>' +
        '<span class="cg-hint">강 타일 12장(샘 → 호수). 시작 타일 대신 샘에서 시작해요. 강은 마지막 강 타일의 열린 끝에 옆·아래로만 이어 놓고(위로 거슬러 오르지 않음), 같은 방향으로 연달아 꺾을 수 없어요.</span>' +
      '</div></div>' +
      '<div class="cg-set-flow"><span>① 타일 놓기</span><span>→</span><span>② 미플 놓기 (선택)</span><span>→</span><span>③ 완성된 길·성·수도원 점수</span></div>' +
      '<button type="button" id="cgSetStart" class="pill-btn primary cg-start-btn">게임 시작 ▶</button>' +
    '</div></div>' +
  '</div>';
  root.innerHTML = html;

  var colorBox = root.querySelector('#cgSetColors');
  function drawColors(){
    colorBox.innerHTML = '';
    for (var i=0; i<prefs.n; i++){
      var wrap = document.createElement('div');
      wrap.className = 'cg-pcolor';
      var nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = '플레이어 ' + (i + 1);
      wrap.appendChild(nm);
      COLOR_ORDER.forEach(function(ck){
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cg-dotchip' + (prefs.colors[i] === ck ? ' on' : '');
        b.style.background = COLORS[ck].main;
        b.title = COLORS[ck].name;
        b.setAttribute('data-p', i);
        b.setAttribute('data-c', ck);
        (function(pi){
          b.addEventListener('click', function(){
            var j = prefs.colors.indexOf(ck);
            if (j >= 0 && j !== pi){ var t = prefs.colors[pi]; prefs.colors[pi] = ck; prefs.colors[j] = t; }
            else prefs.colors[pi] = ck;
            drawColors();
          });
        })(i);
        wrap.appendChild(b);
      });
      colorBox.appendChild(wrap);
    }
  }
  drawColors();

  root.querySelector('#cgSetN').addEventListener('click', function(e){
    var b = e.target.closest('[data-n]'); if (!b) return;
    prefs.n = +b.getAttribute('data-n');
    ensurePrefsColors();
    renderSetup();
  });
  root.querySelector('#cgSetRiver').addEventListener('click', function(){
    prefs.river = !prefs.river;
    renderSetup();
  });
  root.querySelector('#cgSetStart').addEventListener('click', startGame);
}

/* =========================================================
   6. 화면 — 게임
   ========================================================= */
function renderGame(){
  injectStyle();
  root.innerHTML = '' +
  '<div class="cg-root">' +
    '<div class="cg-game">' +
      '<div class="cg-board-wrap" id="cgBoardWrap">' +
        '<div class="cg-plane" id="cgPlane"></div>' +
        '<div class="cg-zoom">' +
          '<button type="button" data-z="in" aria-label="확대">＋</button>' +
          '<button type="button" data-z="out" aria-label="축소">－</button>' +
          '<button type="button" data-z="fit" aria-label="전체 보기">⤢</button>' +
        '</div>' +
      '</div>' +
      '<aside class="cg-panel">' +
        '<section class="cg-turn">' +
          '<div class="cg-turn-who"><span class="cg-dot" id="cgTurnDot"></span><span id="cgTurnName">차례</span></div>' +
          '<div class="cg-step" id="cgStepText"></div>' +
        '</section>' +
        '<section class="cg-draw">' +
          '<div class="cg-draw-head">뽑은 타일 <span class="cg-src" id="cgDrawSrc"></span></div>' +
          '<div class="cg-draw-body">' +
            '<div class="cg-preview" id="cgPreview"></div>' +
            '<div class="cg-draw-side">' +
              '<button type="button" class="pill-btn ghost cg-rot-btn" id="cgRotate">⟳ 회전</button>' +
              '<button type="button" class="pill-btn primary cg-skip-btn" id="cgSkip" hidden>미플 건너뛰기</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<section class="cg-deck">' +
          '<div class="cg-deck-row"><span>남은 타일</span><b id="cgDeckMain">0</b><span>장</span></div>' +
          '<div class="cg-deck-row cg-deck-river" id="cgDeckRiver" hidden><span>🌊 강 타일</span><b id="cgDeckRiverN">0</b><span>장</span></div>' +
        '</section>' +
        '<section class="cg-players" id="cgPlayers"></section>' +
        '<section class="cg-log" id="cgLog"></section>' +
      '</aside>' +
    '</div>' +
  '</div>';

  ui = {
    root: root.querySelector('.cg-root'),
    boardWrap: root.querySelector('#cgBoardWrap'),
    plane: root.querySelector('#cgPlane'),
    turnDot: root.querySelector('#cgTurnDot'),
    turnName: root.querySelector('#cgTurnName'),
    stepText: root.querySelector('#cgStepText'),
    preview: root.querySelector('#cgPreview'),
    drawSrc: root.querySelector('#cgDrawSrc'),
    rotate: root.querySelector('#cgRotate'),
    skip: root.querySelector('#cgSkip'),
    deckMain: root.querySelector('#cgDeckMain'),
    deckRiver: root.querySelector('#cgDeckRiver'),
    deckRiverN: root.querySelector('#cgDeckRiverN'),
    players: root.querySelector('#cgPlayers'),
    log: root.querySelector('#cgLog')
  };

  ui.rotate.addEventListener('click', function(){
    if (!S || S.step !== 'place' || !S.current) return;
    S.rot = (S.rot + 1) % 4;
    updateAll();
  });
  ui.skip.addEventListener('click', skipMeeple);

  ui.plane.addEventListener('click', function(e){
    if (S.dragMoved) return;
    var mk = e.target.closest ? e.target.closest('.cg-mark') : null;
    if (mk){
      var c = mk.getAttribute('data-cell').split(',');
      placeTile(+c[0], +c[1]);
      return;
    }
    var sp = e.target.closest ? e.target.closest('.cg-spot') : null;
    if (sp){ placeMeeple(sp.getAttribute('data-node')); return; }
  });

  ui.root.querySelector('.cg-zoom').addEventListener('click', function(e){
    var b = e.target.closest('button'); if (!b) return;
    var z = b.getAttribute('data-z');
    if (z === 'fit') autoFit();
    else zoomBy(z === 'in' ? 1.25 : 1 / 1.25);
  });

  attachBoardPanZoom(ui.boardWrap);
  updateAll();
}

function kindName(kind){ return kind === 'city' ? '기사' : kind === 'road' ? '강도' : kind === 'cloister' ? '수도승' : '농부'; }

function updateAll(){
  if (!S || S.screen !== 'game') return;
  updateBoard();
  updatePanel();
}

function updateBoard(){
  if (!ui.plane) return;
  var html = '';
  var legal = (S.step === 'place' && S.current) ? legalCells(S.current.typeId, S.rot) : [];
  S.board.forEach(function(t, k){
    var p = k.split(','), x = +p[0], y = +p[1];
    var isLast = S.lastPlaced && S.lastPlaced.x === x && S.lastPlaced.y === y;
    html += '<div class="cg-tile' + (isLast ? ' last' : '') + '" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px">' + tileSVG(t.typeId, t.rot) + '</div>';
  });
  if (S.step === 'place' && S.current){
    legal.forEach(function(k){
      var p = k.split(','), x = +p[0], y = +p[1];
      html += '<div class="cg-mark" data-cell="' + k + '" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px;width:' + CELL + 'px;height:' + CELL + 'px">' +
              tileSVG(S.current.typeId, S.rot) + '</div>';
    });
  }
  S.meeples.forEach(function(m){
    var col = S.players[m.p].color;
    var left = (m.x + m.a[0]) * CELL, top = (m.y + m.a[1]) * CELL;
    var farmer = m.kind === 'field';
    var sz = farmer ? 22 : 25;
    html += '<div class="cg-meeple' + (farmer ? ' farmer' : '') + '" style="left:' + left + 'px;top:' + top + 'px;width:' + (sz + 3) + 'px;height:' + (sz + 3) + 'px;margin-left:' + (-(sz + 3) / 2) + 'px;margin-top:' + (-(sz + 3) + 3) + 'px" title="' + COLORS[col].name + ' ' + kindName(m.kind) + '">' + svgMeeple(col) + '</div>';
  });
  if (S.step === 'meeple' && S.placed){
    var pts = (S.opts || []).map(function(o){
      return { o:o, x:(S.placed.x + o.a[0]) * CELL, y:(S.placed.y + o.a[1]) * CELL };
    });
    // 표시가 겹치지 않게 서로 밀어 낸다
    for (var it=0; it<10; it++){
      for (var a=0; a<pts.length; a++) for (var b=a+1; b<pts.length; b++){
        var dx = pts[b].x - pts[a].x, dy = pts[b].y - pts[a].y;
        var d = Math.sqrt(dx*dx + dy*dy) || 0.01, minD = 22;
        if (d < minD){
          var push = (minD - d) / 2, ux = dx / d, uy = dy / d;
          pts[a].x -= ux * push; pts[a].y -= uy * push;
          pts[b].x += ux * push; pts[b].y += uy * push;
        }
      }
    }
    pts.forEach(function(pt){
      html += '<div class="cg-spot" data-node="' + pt.o.node + '" data-kind="' + pt.o.kind + '" style="left:' + pt.x.toFixed(1) + 'px;top:' + pt.y.toFixed(1) + 'px" title="' + pt.o.label + '">' + svgMeeple(S.players[S.cur].color, true) + '</div>';
    });
  }
  ui.plane.innerHTML = html;
}

function updatePanel(){
  var pl = S.players[S.cur], col = COLORS[pl.color];
  ui.turnDot.style.background = col.main;
  ui.turnName.textContent = col.name + ' 차례';
  ui.turnName.style.color = col.dark;

  var stepMsg;
  if (S.step === 'place'){
    if (S.current && S.current.fromRiver){
      stepMsg = '🌊 강 타일 — 강이 이어지는 반짝이는 칸에 놓으세요. (⟳ 회전)';
    } else {
      stepMsg = '① 반짝이는 칸을 눌러 타일을 놓으세요. (⟳ 회전)';
    }
  } else {
    stepMsg = '② 미플을 놓을 자리를 누르거나 「미플 건너뛰기」를 누르세요.';
  }
  ui.stepText.textContent = stepMsg;

  if (S.step === 'place' && S.current){
    ui.preview.classList.remove('dim');
    ui.preview.innerHTML = tileSVG(S.current.typeId, S.rot);
    ui.drawSrc.textContent = S.current.fromRiver ? '강' : '';
    ui.rotate.disabled = false;
    ui.rotate.style.visibility = 'visible';
    ui.skip.hidden = true;
  } else if (S.placed){
    ui.preview.classList.add('dim');
    ui.preview.innerHTML = tileSVG(S.placed.typeId, S.placed.rot);
    ui.drawSrc.textContent = '';
    ui.rotate.disabled = true;
    ui.rotate.style.visibility = 'hidden';
    ui.skip.hidden = false;
  }

  ui.deckMain.textContent = S.deck.length;
  if (S.riverDeck.length){ ui.deckRiver.hidden = false; ui.deckRiverN.textContent = S.riverDeck.length; }
  else ui.deckRiver.hidden = true;

  // 플레이어 목록
  var ph = '';
  S.players.forEach(function(p, i){
    var c = COLORS[p.color];
    var pips = '';
    for (var k=0;k<7;k++) pips += '<i class="' + (k < p.meeples ? '' : 'off') + '" style="background:' + c.main + '"></i>';
    ph += '<div class="cg-prow' + (i === S.cur ? ' cur' : '') + '">' +
      '<span class="cg-dot" style="background:' + c.main + '"></span>' +
      '<span class="cg-pname">' + c.name + '</span>' +
      '<span class="cg-pips" title="남은 미플 ' + p.meeples + '/7">' + pips + '</span>' +
      '<span class="cg-score">' + p.score + '</span>' +
      '</div>';
  });
  ui.players.innerHTML = ph;

  var lh = '';
  var shown = 0;
  for (var i=0; i<S.log.length && shown < 3; i++){
    if (!S.log[i]) continue;
    lh += '<div>' + S.log[i] + '</div>';
    shown++;
  }
  ui.log.innerHTML = lh;
}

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
  if (!S) return;
  // 놓은 타일이 화면 밖으로 나가지 않게 부드럽게 맞춤 (사용자가 확대해 둔 배율은 유지)
  var vw = ui.boardWrap.clientWidth, vh = ui.boardWrap.clientHeight;
  var bb = boardBBox(true);
  var pad = 18;
  var left = bb.minx * CELL * S.view.scale + S.view.tx;
  var top = bb.miny * CELL * S.view.scale + S.view.ty;
  var right = (bb.maxx + 1) * CELL * S.view.scale + S.view.tx;
  var bottom = (bb.maxy + 1) * CELL * S.view.scale + S.view.ty;
  var dx = 0, dy = 0;
  if (right > vw - pad) dx = (vw - pad) - right;
  if (left + dx < pad) dx = pad - left;
  if (bottom > vh - pad) dy = (vh - pad) - bottom;
  if (top + dy < pad) dy = pad - top;
  // 타일이 너무 작으면 확대
  var bw = (bb.maxx - bb.minx + 1) * CELL, bh = (bb.maxy - bb.miny + 1) * CELL;
  var fit = Math.min((vw - pad * 2) / bw, (vh - pad * 2) / bh);
  if (S.view.scale < fit * 0.92){
    autoFit();
    return;
  }
  S.view.tx += dx; S.view.ty += dy;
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

function attachBoardPanZoom(wrap){
  var pointers = new Map();
  var drag = null;
  function pt(e){ var r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  wrap.addEventListener('pointerdown', function(e){
    if (e.target.closest && e.target.closest('.cg-zoom')) return;
    pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (pointers.size === 1){
      drag = { mode:'pan', sx:e.clientX, sy:e.clientY, tx:S.view.tx, ty:S.view.ty };
      S.dragMoved = false;
    } else if (pointers.size === 2){
      var arr = Array.from(pointers.values());
      drag = { mode:'pinch', d0: Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y) || 1,
               scale0: S.view.scale, tx0: S.view.tx, ty0: S.view.ty,
               mid0: pt({ clientX:(arr[0].x + arr[1].x) / 2, clientY:(arr[0].y + arr[1].y) / 2 }) };
      S.dragMoved = true;
    }
  });
  window.addEventListener('pointermove', function(e){
    if (!pointers.has(e.pointerId) || !drag || !S) return;
    pointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (drag.mode === 'pan' && pointers.size === 1){
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 7) S.dragMoved = true;
      S.view.tx = drag.tx + dx; S.view.ty = drag.ty + dy;
      applyView();
    } else if (drag.mode === 'pinch' && pointers.size >= 2){
      var arr = Array.from(pointers.values());
      var d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y) || 1;
      var ns = Math.max(0.3, Math.min(2.8, drag.scale0 * d / drag.d0));
      var mid = pt({ clientX:(arr[0].x + arr[1].x) / 2, clientY:(arr[0].y + arr[1].y) / 2 });
      var wx = (drag.mid0.x - drag.tx0) / drag.scale0, wy = (drag.mid0.y - drag.ty0) / drag.scale0;
      S.view.scale = ns;
      S.view.tx = mid.x - wx * ns;
      S.view.ty = mid.y - wy * ns;
      applyView();
    }
  });
  function up(e){
    pointers.delete(e.pointerId);
    if (pointers.size === 0) drag = null;
    else if (pointers.size === 1 && drag && drag.mode === 'pinch'){
      var arr = Array.from(pointers.values());
      drag = { mode:'pan', sx:arr[0].x, sy:arr[0].y, tx:S.view.tx, ty:S.view.ty };
    }
  }
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  wrap.addEventListener('wheel', function(e){
    e.preventDefault();
    var f = Math.pow(1.0016, -e.deltaY);
    var p = pt(e);
    zoomBy(f, p.x, p.y);
  }, { passive:false });
}

/* =========================================================
   8. 종료 화면
   ========================================================= */
function renderOver(){
  injectStyle();
  var ov = S.over;
  var rankIcon = ['🥇','🥈','🥉','4','5'];
  var rows = '';
  ov.ranking.forEach(function(r, i){
    var c = COLORS[r.color];
    var isWin = ov.winners.indexOf(r.idx) >= 0;
    var parts = [];
    if (r.add.city) parts.push('성 +' + r.add.city);
    if (r.add.road) parts.push('길 +' + r.add.road);
    if (r.add.cloister) parts.push('수도원 +' + r.add.cloister);
    if (r.add.field) parts.push('농부 +' + r.add.field);
    var detail = '게임 중 ' + r.base + '점' + (parts.length ? ' · 최종 +' + (r.add.city + r.add.road + r.add.cloister + r.add.field) + ' (' + parts.join(', ') + ')' : ' · 최종 추가 없음');
    rows += '<div class="cg-rrow' + (isWin ? ' win' : '') + '">' +
      '<span class="rk">' + (isWin && ov.winners.length > 1 ? '🤝' : rankIcon[i] || (i + 1)) + '</span>' +
      '<span class="cg-dot" style="background:' + c.main + '"></span>' +
      '<span class="rn">' + c.name + '</span>' +
      '<span class="rb">' + detail + '</span>' +
      '<span class="rt">' + r.total + '</span>' +
      '</div>';
  });
  var winNames = ov.winners.map(function(idx){ return colorName(idx); }).join(', ');
  var eHtml = '';
  S.finalEvents.slice(0, 6).forEach(function(ev){ eHtml += '<div>' + eventText(ev) + '</div>'; });

  root.innerHTML = '' +
  '<div class="cg-root">' +
    '<div class="cg-game">' +
      '<div class="cg-board-wrap" id="cgBoardWrap"><div class="cg-plane" id="cgPlane"></div></div>' +
      '<aside class="cg-panel"><section class="cg-log">' + eHtml + '</section></aside>' +
    '</div>' +
    '<div class="cg-over"><div class="cg-over-card">' +
      '<div class="cg-over-title">🏁 게임 종료! ' + (ov.winners.length > 1 ? '🤝 공동 우승: ' + winNames : '🏆 우승: ' + winNames) + '</div>' +
      '<div class="cg-over-sub">최종 점수 = 게임 중 점수 + 남은 미완성 지형(도로·성·수도원) + 농부(들판에 닿은 완성된 성 1개당 3점)</div>' +
      '<div class="cg-rank">' + rows + '</div>' +
      '<div class="cg-over-btns">' +
        '<button type="button" class="pill-btn primary" id="cgOverAgain">🔄 새 게임</button>' +
        '<button type="button" class="pill-btn ghost" id="cgOverHome">🏠 홈으로</button>' +
      '</div>' +
    '</div></div>' +
  '</div>';
  ui = { boardWrap: root.querySelector('#cgBoardWrap'), plane: root.querySelector('#cgPlane') };
  // 종료 화면에도 판을 그대로 보여 준다
  var html = '';
  S.board.forEach(function(t, k){
    var p = k.split(','), x = +p[0], y = +p[1];
    html += '<div class="cg-tile" style="left:' + (x * CELL) + 'px;top:' + (y * CELL) + 'px">' + tileSVG(t.typeId, t.rot) + '</div>';
  });
  S.meeples.forEach(function(m){
    var col = S.players[m.p].color;
    var left = (m.x + m.a[0]) * CELL, top = (m.y + m.a[1]) * CELL;
    var farmer = m.kind === 'field';
    var sz = farmer ? 22 : 25;
    html += '<div class="cg-meeple' + (farmer ? ' farmer' : '') + '" style="left:' + left + 'px;top:' + top + 'px;width:' + (sz + 3) + 'px;height:' + (sz + 3) + 'px;margin-left:' + (-(sz + 3) / 2) + 'px;margin-top:' + (-(sz + 3) + 3) + 'px">' + svgMeeple(col) + '</div>';
  });
  ui.plane.innerHTML = html;
  S.view = { tx:0, ty:0, scale:1 };
  requestAnimationFrame(function(){ autoFit(); });
  root.querySelector('#cgOverAgain').addEventListener('click', function(){ renderSetup(); });
  root.querySelector('#cgOverHome').addEventListener('click', function(){ if (cb.onHome) cb.onHome(); });
}

/* =========================================================
   9. 설명서 (오프라인 내장 — 보드게임메이트 규칙 기준)
   ========================================================= */
var MANUAL_HTML = '' +
'<div class="note"><b>이 설명서는 보드게임메이트(boardgamemate.com) 카르카손 규칙을 이 앱에서 바로 볼 수 있게 요약한 오프라인 내장 설명서입니다.</b> 기준 판본: 코리아보드게임즈 한국어판(©2014)·Z-Man 3판. 이 앱은 기본판 72장(시작 타일 포함)과 강 확장 12장을 씁니다. 수도원장(수도승과 별개인 피스)은 쓰지 않아요.</div>' +

'<h2>🎯 게임 목표</h2><p>타일을 하나씩 이어 붙여 중세 도시 카르카손 주변을 만들어 가요. 길·성·수도원을 완성하면 그 자리에서 점수를 얻고, 들판에 누인 농부는 게임이 끝날 때 점수를 받아요. 최종 점수가 가장 높은 사람이 이깁니다(동점이면 공동 우승).</p>' +

'<h2>🧩 구성물과 준비</h2><ul>' +
'<li><b>지형 타일 72장</b>(시작 타일 1장 포함) — 시작 타일은 뒷면이 어두워요.</li>' +
'<li><b>강 타일 12장</b> — 샘·호수 포함. 강을 쓰면 시작 타일 대신 <b>샘 타일</b>을 시작 자리에 놓고, 시작 타일은 상자에 넣습니다.</li>' +
'<li>미플은 색마다 8개지만 1개는 점수 표시용이라 <b>실제로 놓을 수 있는 미플은 각자 7개</b>입니다. 이 앱에서는 7개로 시작해요.</li>' +
'<li>인원수는 2~5명. 이 앱은 <b>빨강·파랑·노랑·초록·검정</b> 5색 중 색을 골라요.</li></ul>' +

'<h2>🔄 내 턴에 하는 일 (항상 이 순서)</h2><ol>' +
'<li><b>타일 1장 놓기</b> — 뽑은 타일을 이미 놓인 타일에 변을 맞대어 놓아요. 반드시 놓아야 해요. 놓을 수 없는 타일이면 상자에 넣고 새로 뽑아요.</li>' +
'<li><b>미플 1개 놓기 (선택)</b> — 방금 놓은 타일 위의 길·성·수도원·들판 중 한 곳에 놓아요. 놓지 않고 넘어가도 돼요.</li>' +
'<li><b>점수 계산</b> — 이번 타일로 완성된 지형은 점수를 주고 미플을 돌려줘요. 이 앱은 타일을 놓는 순간 완성된 지형의 점수를 바로 올려요.</li></ol>' +
'<div class="tip">이 앱에서는 ① 타일 놓기 → ② 미플 놓기(또는 건너뛰기) → 다음 사람 순서로 진행되고, 점수판은 오른쪽에 항상 보여요. 방금 놓은 타일로 미완성 지형이 완성되면 곧바로 점수가 오르고 미플이 자동으로 돌아와요. 완성됐는데 미플이 없던 지형은 그 턴에 미플을 놓아 바로 점수 받을 수 있어요.</div>' +

'<h2>1단계 — 타일 놓기</h2><ul>' +
'<li>새 타일은 이미 놓인 타일과 변을 맞대야 해요.</li>' +
'<li>맞닿는 모든 변의 지형이 같아야 해요 — <b>길은 길과, 성은 성과, 들판은 들판과, 강은 강과</b> 만나야 해요. 한 변이라도 어긋나면 놓을 수 없어요.</li>' +
'<li>이 앱에서는 놓을 수 있는 칸이 반짝여요. 타일을 누르면 90°씩 회전해요(⟳ 회전).</li></ul>' +

'<h2>2단계 — 미플 놓기</h2><ul>' +
'<li>미플은 <b>방금 놓은 타일 위에만</b> 놓을 수 있어요. 이전에 놓인 타일에는 못 놓아요.</li>' +
'<li>자리에 따라 역할이 정해져요: 도로 = <b>강도</b>, 성 = <b>기사</b>, 수도원 = <b>수도승</b>, 들판 = <b>농부</b>(눕혀 놓음).</li>' +
'<li>그 지형(이어진 도로 전체·성 전체·들판 전체)에 미플이 하나라도 있으면 놓을 수 없어요. 내 미플이어도 마찬가지예요.</li>' +
'<li>미플이 다 나가 있으면 놓지 않고 넘어가요. 완성된 지형에서 돌아온 미플은 다시 쓸 수 있어요.</li></ul>' +

'<h2>3단계 — 점수: 도로 · 성 · 수도원</h2>' +
'<table><tr><th>지형</th><th>완성 조건</th><th>게임 중 점수</th></tr>' +
'<tr><td>도로</td><td>양쪽 끝이 모두 막힘(마을·성·수도원에 닿거나 고리로 닫힘)</td><td>타일 1장당 1점</td></tr>' +
'<tr><td>성</td><td>성벽으로 완전히 둘러싸이고 안에 빈칸이 없음</td><td>타일 1장당 2점 + 방패 문장 1개당 2점</td></tr>' +
'<tr><td>수도원</td><td>상하좌우·대각선 8칸이 모두 채워짐</td><td>9점 (주변 8칸 + 자기 1)</td></tr></table>' +
'<p>누가 완성시켰는지는 상관없어요. 다른 사람이 놓은 타일로 내 길·성이 완성돼도 내가 점수를 받아요.</p>' +

'<h2>👥 여러 미플이 한 지형에 있을 때</h2><ul>' +
'<li>가장 많은 미플을 놓은 사람이 점수를 전부 받아요.</li>' +
'<li>가장 많은 수가 같으면(동수) 그 사람들 모두가 전부 받아요. 나누지 않아요.</li>' +
'<li>점수를 받았든 못 받았든, 완성된 지형의 미플은 모두 주인에게 돌아가요.</li></ul>' +

'<h2>🌾 농부와 들판 (게임 끝에만)</h2><ul>' +
'<li>초록 지형이 들판이에요. 도로·성·강이 들판을 나눠요.</li>' +
'<li>들판에 미플을 눕혀 놓으면 농부예요. 농부는 게임 중에는 점수가 없고 <b>게임이 끝날 때만</b> 셉니다: <b>그 들판에 닿아 있는 완성된 성 1개당 3점</b>.</li>' +
'<li>한 들판에 농부가 여럿이면 도로·성과 같은 다수결을 써요. 다른 농부가 있는 들판에는 새 농부를 놓을 수 없어요.</li>' +
'<li>농부는 게임이 끝날 때까지 회수되지 않아요. 미플 7개 중 몇 개를 농부로 묶어 둘지가 전략의 핵심!</li></ul>' +

'<h2>🌊 강 (The River) — 강 확장을 켜면</h2><ul>' +
'<li>강 타일 12장(샘 1 + 가운데 10 + 호수 1)은 시작 타일을 대신해요.</li>' +
'<li>샘 타일을 가운데에 놓고, 나머지 강 타일 10장을 섞어 뒤에 <b>호수</b>를 맨 아래 둬요. 강 타일 12장을 다 놓을 때까지는 일반 타일이 아니라 <b>강 더미</b>에서 뽑아요.</li>' +
'<li>강 타일은 마지막에 놓인 강 타일의 <b>열린 강 끝</b>에 이어서 놓아요(강은 강과 만나야 해요). 이 앱에서는 강이 <b>옆이나 아래로만</b> 이어지고, 위로 거슬러 오르는 칸에는 놓을 수 없어요.</li>' +
'<li>굽이 타일 두 장이 <b>같은 쪽으로 연달아 꺾여</b> 강이 되돌아오는 모양도 놓을 수 없어요.</li>' +
'<li>미플은 평소처럼 강 타일의 도로·성·들판에 놓을 수 있어요. 강 위에는 못 놓아요.</li></ul>' +

'<h2>🏁 게임 종료와 최종 점수</h2><ul>' +
'<li>타일을 모두 놓고 더 뽑을 수 없으면 게임이 끝나요.</li>' +
'<li>이미 완성된 지형은 게임 중에 점수를 받았으니, 최종 점수에서는 <b>판에 남은 미플의 미완성 지형과 들판(농부)</b>만 셉니다.</li></ul>' +
'<table><tr><th>지형</th><th>게임 중 (완성 시)</th><th>게임 끝 (미완성)</th></tr>' +
'<tr><td>도로</td><td>타일 1장당 1점</td><td>타일 1장당 1점 (같음)</td></tr>' +
'<tr><td>성</td><td>타일 1장당 2점 + 방패 1개당 2점</td><td>타일 1장당 1점 + 방패 1개당 1점 (절반)</td></tr>' +
'<tr><td>수도원</td><td>9점 (주변 8 + 자기 1)</td><td>자기 1점 + 채워진 주변 칸당 1점</td></tr>' +
'<tr><td>들판 (농부)</td><td>— (게임 중엔 점수 없음)</td><td>들판에 닿은 완성된 성 1개당 3점</td></tr></table>' +
'<p>최종 점수까지 더해 가장 높은 사람이 승리해요. 동점이면 공동 우승이에요.</p>' +

'<h2>❓ 자주 헷갈리는 규칙</h2><ul>' +
'<li><b>다른 사람이 놓은 타일로 내 성이 완성됐어요.</b> 미플을 놓은 사람이 받아요.</li>' +
'<li><b>도로가 고리처럼 이어져 시작점과 만났어요.</b> 완성이에요.</li>' +
'<li><b>성벽은 다 이어졌는데 성 안에 빈칸이 하나 있어요.</b> 완성이 아니에요. 빈칸이 채워지는 순간 완성!</li>' +
'<li><b>수도원 옆 타일을 놓았는데 수도원에 미플을 놓을 수 있나요?</b> 아니요. 미플은 방금 놓은 타일에만 놓아요.</li>' +
'<li><b>미플이 하나도 남지 않았어요.</b> 미플 놓기는 선택이라 그냥 타일만 놓고 넘어가요. 완성된 지형에서 미플이 돌아오면 다시 쓸 수 있어요.</li>' +
'<li><b>강도·수도승이라는 말이 낯설어요.</b> 도둑·수도사와 같은 역할이에요. 이 설명서는 한국어판 설명서의 말(강도·기사·수도승·농부)을 따라요.</li></ul>' +

'<h2>📱 이 앱 사용법</h2><ul>' +
'<li><b>타일 옮기기</b>: 게임판을 손가락으로 끌면(드래그) 판이 움직여요. 두 손가락으로 벌리면(핀치) 확대·축소, 오른쪽 아래 <b>＋ － ⤢</b> 버튼으로도 조절할 수 있어요.</li>' +
'<li><b>회전</b>: 오른쪽 「⟳ 회전」 버튼을 누를 때마다 타일이 90°씩 돌아가요. 반짝이는 칸을 누르면 그 자리에 타일이 놓여요.</li>' +
'<li><b>미플</b>: 타일을 놓으면 놓을 수 있는 자리에 미플 표시가 반짝여요. 자리를 누르면 미플이 놓이고, 안 놓으려면 「미플 건너뛰기」를 눌러요.</li>' +
'<li><b>점수</b>: 오른쪽 점수판에 항상 실시간 점수가 보여요. 완성된 길·성·수도원은 즉시 점수가 오르고 미플이 돌아와요.</li>' +
'<li><b>농부 점수</b>: 들판의 농부 점수는 게임이 끝난 뒤 마지막 종료 화면에서 합산해요.</li></ul>';

/* =========================================================
   10. 등록
   ========================================================= */
function mount(container, callbacks){
  root = container;
  cb = callbacks || {};
  injectStyle();
  renderSetup();
}
function newGame(){
  renderSetup();
}
function unmount(){
  root = null; S = null; ui = {};
}

window.BG_GAMES.carcassonne = {
  id: 'carcassonne',
  title: '카르카손',
  mount: mount,
  newGame: newGame,
  unmount: unmount,
  manual: MANUAL_HTML,
  /* 테스트용 내부 접근 (검증 스크립트에서만 사용) */
  _debug: {
    getState: function(){ return S; },
    tileDefs: TILE,
    geom: geom,
    computeFeatures: computeFeatures,
    legalCells: legalCells,
    placeTile: placeTile,
    placeMeeple: placeMeeple,
    skipMeeple: skipMeeple,
    startGame: startGame,
    prefs: prefs,
    setBoard: function(cells, deck){ // [{x,y,typeId,rot}]
      S = { screen:'game', riverOn:false };
      makeBoard();
      S.deck = (deck || ['B15','B16','B01','B02','B13','B15','B16','B01']).slice(); S.riverDeck = []; S.riverTip = null;
      cells.forEach(function(c){ S.board.set(c.x + ',' + c.y, { typeId:c.typeId, rot:c.rot || 0 }); });
    },
    renderGame: renderGame,
    updateAll: updateAll,
    autoFit: autoFit,
    setCurrent: function(typeId, rot){ S.current = { typeId:typeId, fromRiver:false }; S.rot = rot || 0; S.step = 'place'; updateAll(); autoFit(); },
    endGame: endGame,
    tileSVG: tileSVG,
    svgMeeple: svgMeeple
  }
};
})();
