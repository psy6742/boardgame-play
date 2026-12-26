/* 보드게임 플레이 v2.0 — 공통 껍데기
   - 홈(따뜻한 크림/우드 테이블) · 게임 열기 · 공통 1줄 헤더 헬퍼 · 설명서(텍스트 모달 / 실제 규칙서 PDF 페이지 뷰어)
   - 게임 모듈 인터페이스:
       window.BG_GAMES[id] = { title, icon?, manual?, mount(container, { onHome, openManual, onNewGame }), newGame?(), unmount?() }
     * onHome()        : 홈으로
     * openManual(data): 설명서 열기. PDF 규칙서가 있는 게임은 data와 무관하게 PDF 뷰어가 열리고 true를 반환.
                         PDF가 없는 게임은 data(문자열 HTML/객체) 또는 모듈의 manual을 텍스트 모달로 띄우고 true를 반환.
     * onNewGame()     : 새 게임
   - 공통 헤더: window.BG_APP.headerHTML(gameId|game) 로 1줄 헤더 마크업을 넣으면
     [data-bg-hdr="home|manual|new"] 버튼 클릭이 자동으로 연결됩니다(이벤트 위임).
*/
(function(){
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};

  var GAME_LIST = [
    { id:'cascadia',         title:'캐스캐디아',      sub:'Cascadia',            icon:'🌲', img:'assets/box-cascadia.jpg' },
    { id:'coffee-rush',      title:'커피 러시 : 겨울', sub:'Coffee Rush: Winter', icon:'☕', img:'assets/box-coffee-rush.jpg' },
    { id:'carcassonne',      title:'카르카손',        sub:'Carcassonne',         icon:'🏰', img:'assets/box-carcassonne.jpg' },
    { id:'splendor',         title:'스플렌더',        sub:'Splendor',            icon:'💎', img:'assets/box-splendor.jpg' },
    { id:'pokemon-splendor', title:'포켓몬 스플렌더',  sub:'Splendor Pokémon',    icon:'⚡', img:'assets/box-pokemon-splendor.jpg' },
    { id:'ttr-europe',       title:'티켓 투 라이드: 유럽', sub:'Ticket to Ride: Europe', icon:'🚂', img:'assets/box-ttr-europe.jpg' }
  ];

  /* 실제 규칙서 PDF 페이지 이미지 (assets/manuals/{gameId}/p01.jpg …) */
  var MANUALS = {
    'cascadia':          { title:'캐스캐디아 규칙서',        sub:'원본 규칙서 · 16쪽 · 한국어판',  pages:16, dir:'assets/manuals/cascadia' },
    'coffee-rush':       { title:'커피 러시 : 겨울 규칙서',   sub:'원본 규칙서 · 12쪽 · 한국어판',  pages:12, dir:'assets/manuals/coffee-rush' },
    'carcassonne':       { title:'카르카손 규칙서',          sub:'원본 규칙서 · 8쪽 · 한국어판',   pages:8,  dir:'assets/manuals/carcassonne' },
    'splendor':          { title:'스플렌더 규칙서',          sub:'원본 규칙서 · 4쪽 · 한국어판',   pages:4,  dir:'assets/manuals/splendor' },
    'pokemon-splendor':  { title:'포켓몬 스플렌더 규칙서',    sub:'원본 규칙서 · 4쪽 · 한국어판',   pages:4,  dir:'assets/manuals/pokemon-splendor' },
    'ttr-europe':        { title:'티켓 투 라이드: 유럽 규칙서', sub:'원본 규칙서 · 8쪽 · 한국어판',   pages:8,  dir:'assets/ttr/manual' }
  };

  var view = document.getElementById('view');

  /* 텍스트 설명서 모달 */
  var modal      = document.getElementById('manualModal');
  var modalTitle = document.getElementById('manualTitle');
  var modalBody  = document.getElementById('manualBody');
  var modalClose = document.getElementById('manualClose');

  /* PDF 규칙서 뷰어 */
  var pvEl      = document.getElementById('pdfViewer');
  var pvTitle   = document.getElementById('pvTitle');
  var pvSub     = document.getElementById('pvSub');
  var pvZoomOut = document.getElementById('pvZoomOut');
  var pvZoomIn  = document.getElementById('pvZoomIn');
  var pvZoomPct = document.getElementById('pvZoomPct');
  var pvFit     = document.getElementById('pvFit');
  var pvClose   = document.getElementById('pvClose');
  var pvThumbs  = document.getElementById('pvThumbs');
  var pvStage   = document.getElementById('pvStage');
  var pvImg     = document.getElementById('pvImg');
  var pvMsg     = document.getElementById('pvMsg');
  var pvPrev    = document.getElementById('pvPrev');
  var pvNext    = document.getElementById('pvNext');
  var pvPgNo    = document.getElementById('pvPgNo');

  var currentId = null;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function findGame(id){ for (var i=0;i<GAME_LIST.length;i++) if (GAME_LIST[i].id === id) return GAME_LIST[i]; return null; }
  function moduleOf(id){ return (window.BG_GAMES || {})[id] || null; }
  function titleOf(g){ var m = moduleOf(g.id); return (m && m.title) ? m.title : g.title; }
  function iconOf(g){ var m = moduleOf(g.id); return (m && m.icon) ? m.icon : g.icon; }
  function pad2(n){ return (n < 10 ? '0' : '') + n; }

  /* =========================================================
     통일 1줄 게임 헤더 헬퍼
     ========================================================= */
  function headerHTML(game){
    var g = (typeof game === 'string') ? findGame(game) : game;
    if (!g) g = { title:'', icon:'🎲' };
    return '' +
      '<header class="bg-hdr">' +
        '<div class="bg-hdr-l">' +
          '<button type="button" class="bg-hbtn bg-hhome" data-bg-hdr="home" aria-label="홈으로">← 홈</button>' +
          '<span class="bg-hico" aria-hidden="true">' + esc(iconOf(g)) + '</span>' +
          '<span class="bg-htitle">' + esc(titleOf(g)) + '</span>' +
        '</div>' +
        '<div class="bg-hdr-r">' +
          '<button type="button" class="bg-hbtn" data-bg-hdr="manual">📖 설명서</button>' +
          '<button type="button" class="bg-hbtn" data-bg-hdr="new">🔄 새 게임</button>' +
        '</div>' +
      '</header>';
  }
  /* 이미 렌더된 헤더에 직접 핸들러를 붙이고 싶을 때 (이벤트 위임이 기본으로 동작하므로 보통은 불필요) */
  function mountHeader(scope, handlers){
    if (!scope) return;
    handlers = handlers || {};
    var btns = scope.querySelectorAll('[data-bg-hdr]');
    for (var i=0;i<btns.length;i++){
      (function(b){
        b.addEventListener('click', function(){
          var act = b.getAttribute('data-bg-hdr');
          if (act === 'home' && handlers.onHome) handlers.onHome();
          else if (act === 'manual' && handlers.onManual) handlers.onManual();
          else if (act === 'new' && handlers.onNewGame) handlers.onNewGame();
        });
      })(btns[i]);
    }
  }
  /* 공통 헤더 버튼은 위임으로 항상 동작 */
  view.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('[data-bg-hdr]') : null;
    if (!b) return;
    var act = b.getAttribute('data-bg-hdr');
    if (act === 'home') showHome();
    else if (act === 'manual') { if (currentId) openManual(currentId); }
    else if (act === 'new') newGame();
  });

  /* =========================================================
     홈
     ========================================================= */
  function showHome(){
    currentId = null;
    closeManual();
    closePdf();
    view.innerHTML = '';

    var home = document.createElement('div');
    home.className = 'home';
    home.innerHTML =
      '<div class="home-top">' +
        '<div class="home-brand">' +
          '<span class="home-dice" aria-hidden="true">🎲</span>' +
          '<div class="home-title"><h1>보드게임 플레이</h1><p>오늘은 어떤 게임을 펼쳐 볼까요?</p></div>' +
        '</div>' +
        '<span class="home-count">' + GAME_LIST.length + '종</span>' +
      '</div>' +
      '<div class="home-grid" id="homeGrid"></div>';
    view.appendChild(home);
    var grid = home.querySelector('#homeGrid');

    GAME_LIST.forEach(function(g){
      var mod = moduleOf(g.id);
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.setAttribute('data-game', g.id);
      card.setAttribute('aria-label', g.title + ' 시작');
      card.innerHTML =
        '<div class="cover"><img src="' + g.img + '" alt="' + esc(g.title) + ' 박스 사진" draggable="false"></div>' +
        '<div class="cname">' + esc(g.title) + '<small>' + esc(g.sub) + '</small></div>' +
        '<span class="cta">플레이 ▶</span>' +
        (!mod ? '<span class="badge">준비 중</span>' : '');
      card.addEventListener('click', function(){ openGame(g.id); });
      grid.appendChild(card);
    });
  }

  /* =========================================================
     게임 열기
     ========================================================= */
  function openGame(id){
    var g = findGame(id);
    if (!g) return;
    var mod = moduleOf(id);
    if (!mod || typeof mod.mount !== 'function') {
      flashToast('「' + g.title + '」 모듈이 아직 준비되지 않았어요.');
      return;
    }
    currentId = id;
    closeManual();
    closePdf();
    view.innerHTML = '';
    var container = document.createElement('div');
    container.className = 'game-root';
    view.appendChild(container);
    try {
      mod.mount(container, {
        onHome: showHome,
        onManual: function(){ return openManual(id); },
        openManual: function(data){ return openManual(id, data); },
        onNewGame: newGame
      });
    } catch (err) {
      console.error(err);
      container.innerHTML = '<div style="padding:24px;font-weight:700;">게임을 여는 중 문제가 생겼어요.</div>';
    }
  }

  function newGame(){
    if (!currentId) return;
    var mod = moduleOf(currentId);
    if (!mod) return;
    closeManual();
    closePdf();
    if (typeof mod.newGame === 'function') {
      try { mod.newGame(); return; } catch (err) { console.error(err); }
    }
    openGame(currentId);
  }

  /* =========================================================
     텍스트 설명서 (규칙서 PDF 페이지가 없는 게임용)
     ========================================================= */
  function toManualHtml(m, depth){
    if (!m) return '';
    if (typeof m === 'string') return m;
    if (typeof m === 'function') { try { return toManualHtml(m(), (depth || 0) + 1); } catch(e){ return ''; } }
    if ((depth || 0) > 3) return '';
    if (Array.isArray(m)) {
      return m.map(function(s){
        if (typeof s === 'string') return s;
        if (s && typeof s === 'object') {
          var t = s.title || s.heading || s.head || s.h || '';
          var b = s.html || s.body || s.content || s.text || '';
          if (!b && Array.isArray(s.lines)) b = '<ul>' + s.lines.map(function(l){ return '<li>' + l + '</li>'; }).join('') + '</ul>';
          return (t ? '<h2>' + t + '</h2>' : '') + b;
        }
        return '';
      }).join('');
    }
    if (typeof m === 'object') {
      var head = (m.title ? '<h2>' + m.title + '</h2>' : '') + (m.subtitle ? '<p><b>' + m.subtitle + '</b></p>' : '');
      if (Array.isArray(m.sections)) return head + toManualHtml(m.sections, (depth || 0) + 1);
      var keys = ['html', 'body', 'content', 'text'];
      for (var i = 0; i < keys.length; i++) {
        if (typeof m[keys[i]] === 'string' && m[keys[i]].trim()) return head + m[keys[i]];
      }
      if (Array.isArray(m.items)) return head + toManualHtml(m.items, (depth || 0) + 1);
      if (Array.isArray(m.parts)) return head + toManualHtml(m.parts, (depth || 0) + 1);
    }
    return '';
  }

  function manualContentFor(id, data){
    var fromData = toManualHtml(data, 0);
    if (fromData && fromData.trim()) return fromData;
    var mod = moduleOf(id);
    if (mod) {
      var cands = [mod.manual, mod.manualHTML, mod.manualHtml, mod.rulesHTML, mod.rules, mod.manualHTMLText, mod.help];
      for (var i = 0; i < cands.length; i++) {
        var h = toManualHtml(cands[i], 0);
        if (h && h.trim()) return h;
      }
      if (typeof mod.getManual === 'function') {
        var hm = toManualHtml(mod.getManual(), 0);
        if (hm && hm.trim()) return hm;
      }
    }
    var g = findGame(id);
    return '<h2>' + (g ? g.title : '게임') + ' 설명서</h2><p>이 게임의 설명서는 아직 준비 중이에요.</p>';
  }

  function openHtmlManual(id, data){
    var g = findGame(id);
    modalTitle.textContent = '📖 ' + (g ? titleOf(g) : (id || '')) + ' 설명서';
    modalBody.innerHTML = manualContentFor(id, data);
    modalBody.scrollTop = 0;
    modal.hidden = false;
  }
  function closeManual(){ modal.hidden = true; }

  /* openManual: PDF 규칙서가 있으면 실제 페이지 뷰어, 없으면 텍스트 설명서 모달 */
  function openManual(id, data){
    if (MANUALS[id]) { openPdf(id); return true; }
    openHtmlManual(id, data);
    return true;
  }
  function closeManualBoth(){ closeManual(); closePdf(); }

  modalClose.addEventListener('click', closeManual);
  modal.addEventListener('click', function(e){ if (e.target === modal) closeManual(); });

  /* =========================================================
     실제 규칙서 PDF 페이지 뷰어
     ========================================================= */
  var pv = { id:null, page:0, zoom:1, fitW:0, fitH:0, ar:1 };

  function pdfUrl(id, pageIdx){
    var b = MANUALS[id];
    return b.dir + '/p' + pad2(pageIdx + 1) + '.jpg';
  }
  function openPdf(id){
    var b = MANUALS[id];
    if (!b) return;
    closeManual();
    pv.id = id; pv.page = 0; pv.zoom = 1; pv.fitW = 0; pv.fitH = 0;
    pvTitle.textContent = b.title;
    pvSub.textContent = b.sub || ('원본 규칙서 · ' + b.pages + '쪽');
    /* 쪽 목록 썸네일 */
    var th = '';
    for (var i = 0; i < b.pages; i++) {
      th += '<button type="button" class="pv-thumb" data-p="' + i + '" aria-label="' + (i + 1) + '쪽 보기">' +
              '<img loading="lazy" src="' + pdfUrl(id, i) + '" alt="' + esc(b.title) + ' ' + (i + 1) + '쪽 미리보기" draggable="false">' +
              '<span>' + (i + 1) + '</span>' +
            '</button>';
    }
    pvThumbs.innerHTML = th;
    pvThumbs.scrollTop = 0;
    pvEl.hidden = false;
    pvStage.scrollTop = 0; pvStage.scrollLeft = 0;
    loadPdfPage(0);
  }
  function closePdf(){
    if (!pvEl.hidden) {
      pvEl.hidden = true;
      pvImg.removeAttribute('src');
    }
    pv.id = null;
  }
  function updatePdfChrome(){
    var b = MANUALS[pv.id]; if (!b) return;
    pvPgNo.textContent = (pv.page + 1) + ' / ' + b.pages + '쪽';
    pvPrev.disabled = pv.page <= 0;
    pvNext.disabled = pv.page >= b.pages - 1;
    var ts = pvThumbs.querySelectorAll('.pv-thumb');
    for (var i = 0; i < ts.length; i++) {
      var on = (i === pv.page);
      ts[i].classList.toggle('on', on);
      if (on && ts[i].scrollIntoView) {
        try { ts[i].scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    }
  }
  function loadPdfPage(idx){
    var b = MANUALS[pv.id]; if (!b) return;
    idx = Math.max(0, Math.min(b.pages - 1, idx));
    pv.page = idx;
    pv.zoom = 1; pv.fitW = 0; pv.fitH = 0;
    pvMsg.hidden = true;
    pvImg.style.width = ''; pvImg.style.height = '';
    pvImg.alt = b.title + ' ' + (idx + 1) + '쪽';
    pvImg.src = pdfUrl(pv.id, idx);
    pvStage.scrollTop = 0; pvStage.scrollLeft = 0;
    pvZoomPct.textContent = '맞춤';
    pvStage.classList.remove('zoomed');
    updatePdfChrome();
    /* 이웃 쪽 미리 불러오기 */
    [idx - 1, idx + 1].forEach(function(n){
      if (n >= 0 && n < b.pages) { var im = new Image(); im.src = pdfUrl(pv.id, n); }
    });
  }
  pvImg.addEventListener('load', function(){
    if (pvEl.hidden) return;
    pv.ar = pvImg.naturalWidth / pvImg.naturalHeight || 0.7;
    computeFit();
    applyPdfZoom();
  });
  pvImg.addEventListener('error', function(){
    if (pvEl.hidden) return;
    pvMsg.hidden = false;
  });
  function computeFit(){
    var sw = pvStage.clientWidth || 900;
    var sh = pvStage.clientHeight || 560;
    var w = Math.min(sw - 16, (sh - 16) * pv.ar);
    w = Math.max(140, w);
    pv.fitW = w;
    pv.fitH = w / pv.ar;
  }
  function applyPdfZoom(){
    if (!pv.ar) return;
    var z = pv.zoom;
    pvImg.style.width = Math.round(pv.fitW * z) + 'px';
    pvImg.style.height = Math.round(pv.fitH * z) + 'px';
    pvZoomPct.textContent = z <= 1.001 ? '맞춤' : Math.round(z * 100) + '%';
    pvStage.classList.toggle('zoomed', z > 1.001);
    pvZoomOut.disabled = z <= 1.001;
    pvZoomIn.disabled = z >= 4;
  }
  function setPdfZoom(newZ, focalX, focalY){
    if (!pv.ar) return;
    newZ = Math.max(1, Math.min(4, Math.round(newZ * 100) / 100));
    if (Math.abs(newZ - pv.zoom) < 0.001) return;
    var sr = pvStage.getBoundingClientRect();
    var r  = pvImg.getBoundingClientRect();
    var fx = (focalX === undefined || focalX === null) ? (sr.left + sr.width / 2) : focalX;
    var fy = (focalY === undefined || focalY === null) ? (sr.top + sr.height / 2) : focalY;
    var cx = r.width ? (fx - r.left) / r.width : 0.5;
    var cy = r.height ? (fy - r.top) / r.height : 0.5;
    pv.zoom = newZ;
    applyPdfZoom();
    var r2 = pvImg.getBoundingClientRect();
    var imgLeft = r2.left - sr.left + pvStage.scrollLeft;
    var imgTop  = r2.top - sr.top + pvStage.scrollTop;
    pvStage.scrollLeft = imgLeft + cx * r2.width - (fx - sr.left);
    pvStage.scrollTop  = imgTop + cy * r2.height - (fy - sr.top);
  }

  pvPrev.addEventListener('click', function(){ if (pv.id && pv.page > 0) loadPdfPage(pv.page - 1); });
  pvNext.addEventListener('click', function(){ var b = MANUALS[pv.id]; if (b && pv.page < b.pages - 1) loadPdfPage(pv.page + 1); });
  pvThumbs.addEventListener('click', function(e){
    var t = e.target && e.target.closest ? e.target.closest('.pv-thumb') : null;
    if (!t) return;
    var p = +t.getAttribute('data-p');
    if (!isNaN(p) && p !== pv.page) loadPdfPage(p);
  });
  pvZoomIn.addEventListener('click', function(){ setPdfZoom(pv.zoom * 1.25); });
  pvZoomOut.addEventListener('click', function(){ setPdfZoom(pv.zoom / 1.25); });
  pvFit.addEventListener('click', function(){ setPdfZoom(1); pvStage.scrollTop = 0; pvStage.scrollLeft = 0; });
  pvClose.addEventListener('click', closePdf);
  pvEl.addEventListener('click', function(e){ if (e.target === pvEl) closePdf(); });

  /* 핀치 확대 + 더블탭(더블클릭) 확대 */
  var pvPointers = new Map();
  var pvPinch = null;
  pvStage.addEventListener('pointerdown', function(e){
    if (pvEl.hidden) return;
    pvPointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (pvPointers.size === 2) {
      var arr = Array.from(pvPointers.values());
      pvPinch = {
        d0: Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y) || 1,
        z0: pv.zoom
      };
    }
  });
  pvStage.addEventListener('pointermove', function(e){
    if (!pvPointers.has(e.pointerId)) return;
    pvPointers.set(e.pointerId, { x:e.clientX, y:e.clientY });
    if (pvPinch && pvPointers.size >= 2) {
      var arr = Array.from(pvPointers.values());
      var d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y) || 1;
      var midX = (arr[0].x + arr[1].x) / 2, midY = (arr[0].y + arr[1].y) / 2;
      setPdfZoom(pvPinch.z0 * d / pvPinch.d0, midX, midY);
      if (e.cancelable) e.preventDefault();
    }
  }, { passive:false });
  function pvPointerEnd(e){
    pvPointers.delete(e.pointerId);
    if (pvPointers.size < 2) pvPinch = null;
  }
  pvStage.addEventListener('pointerup', pvPointerEnd);
  pvStage.addEventListener('pointercancel', pvPointerEnd);
  pvStage.addEventListener('dblclick', function(e){
    if (pv.zoom > 1.001) { setPdfZoom(1); pvStage.scrollTop = 0; pvStage.scrollLeft = 0; }
    else setPdfZoom(2.2, e.clientX, e.clientY);
  });
  pvStage.addEventListener('wheel', function(e){
    if (!e.ctrlKey) return;
    e.preventDefault();
    setPdfZoom(pv.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX, e.clientY);
  }, { passive:false });

  window.addEventListener('resize', function(){
    if (pvEl.hidden || !pv.ar) return;
    var z = pv.zoom;
    computeFit();
    pv.zoom = z;
    applyPdfZoom();
  });

  /* 키보드 */
  document.addEventListener('keydown', function(e){
    if (!pvEl.hidden) {
      var b = MANUALS[pv.id];
      if (e.key === 'Escape') closePdf();
      else if (e.key === 'ArrowLeft' && b && pv.page > 0) loadPdfPage(pv.page - 1);
      else if (e.key === 'ArrowRight' && b && pv.page < b.pages - 1) loadPdfPage(pv.page + 1);
      else if (e.key === '+' || e.key === '=') setPdfZoom(pv.zoom * 1.25);
      else if (e.key === '-') setPdfZoom(pv.zoom / 1.25);
      else if (e.key === '0') { setPdfZoom(1); }
      return;
    }
    if (!modal.hidden && e.key === 'Escape') closeManual();
  });

  /* 간단 토스트 */
  function flashToast(msg){
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:rgba(60,40,16,.94);color:#fff;' +
      'padding:10px 18px;border-radius:999px;font-weight:800;font-size:14px;z-index:90;box-shadow:0 8px 20px rgba(0,0,0,.3);';
    document.body.appendChild(t);
    setTimeout(function(){ t.remove(); }, 1800);
  }

  /* 외부(모듈)에서 쓸 수 있는 공통 API */
  window.BG_APP = {
    showHome: showHome,
    openGame: openGame,
    newGame: newGame,
    openManual: openManual,
    closeManual: closeManualBoth,
    openPdfManual: openPdf,
    closePdfManual: closePdf,
    headerHTML: headerHTML,
    mountHeader: mountHeader,
    GAME_LIST: GAME_LIST,
    MANUALS: MANUALS
  };

  showHome();
})();
