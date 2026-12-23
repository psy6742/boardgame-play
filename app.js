/* 보드게임 플레이 — 앱 껍데기 (홈 · 상단 바 · 설명서 팝업 · 게임 모듈 연결) */
(function(){
  'use strict';
  window.BG_GAMES = window.BG_GAMES || {};

  var GAME_LIST = [
    { id:'cascadia',          title:'캐스캐디아',      sub:'Cascadia',            img:'assets/box-cascadia.jpg' },
    { id:'coffee-rush',       title:'커피 러시 : 겨울', sub:'Coffee Rush: Winter', img:'assets/box-coffee-rush.jpg' },
    { id:'carcassonne',       title:'카르카손',        sub:'Carcassonne',         img:'assets/box-carcassonne.jpg' },
    { id:'splendor',          title:'스플렌더',        sub:'Splendor',            img:'assets/box-splendor.jpg' },
    { id:'pokemon-splendor',  title:'포켓몬 스플렌더',  sub:'Splendor Pokémon',    img:'assets/box-pokemon-splendor.jpg' }
  ];

  var topbar   = document.getElementById('topbar');
  var topTitle = document.getElementById('topTitle');
  var btnHome  = document.getElementById('btnHome');
  var btnManual= document.getElementById('btnManual');
  var btnNew   = document.getElementById('btnNew');
  var view     = document.getElementById('view');
  var modal    = document.getElementById('manualModal');
  var modalTitle = document.getElementById('manualTitle');
  var modalBody  = document.getElementById('manualBody');
  var modalClose = document.getElementById('manualClose');

  var currentId = null;

  function findGame(id){ for (var i=0;i<GAME_LIST.length;i++) if (GAME_LIST[i].id === id) return GAME_LIST[i]; return null; }
  function moduleOf(id){ return (window.BG_GAMES || {})[id] || null; }
  function titleOf(g){ var m = moduleOf(g.id); return (m && m.title) ? m.title : g.title; }

  /* ---------- 홈 ---------- */
  function showHome(){
    currentId = null;
    closeManual();
    topbar.classList.add('home');
    topTitle.textContent = '보드게임 플레이';
    btnHome.hidden = true;
    btnManual.hidden = true;
    btnNew.hidden = true;
    view.innerHTML = '';

    var home = document.createElement('div');
    home.className = 'home';
    home.innerHTML =
      '<div class="home-head"><h1>🎲 보드게임 플레이</h1><span class="sub">하고 싶은 게임을 골라 주세요</span></div>' +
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
        '<div class="cover"><img src="' + g.img + '" alt="' + g.title + ' 박스 사진" draggable="false"></div>' +
        '<div class="cname">' + g.title + '<small>' + g.sub + '</small></div>' +
        (!mod ? '<span class="badge">준비 중</span>' : '');
      card.addEventListener('click', function(){ openGame(g.id); });
      grid.appendChild(card);
    });
  }

  /* ---------- 게임 열기 ---------- */
  function openGame(id){
    var g = findGame(id);
    if (!g) return;
    var mod = moduleOf(id);
    if (!mod || typeof mod.mount !== 'function') {
      // 모듈이 아직 없는 경우 (통합 전) 안내
      flashToast('「' + g.title + '」 모듈이 아직 준비되지 않았어요.');
      return;
    }
    currentId = id;
    closeManual();
    topbar.classList.remove('home');
    topTitle.textContent = titleOf(g);
    btnHome.hidden = false;
    btnManual.hidden = false;
    btnNew.hidden = false;
    view.innerHTML = '';
    var container = document.createElement('div');
    container.className = 'game-root';
    container.style.cssText = 'position:absolute; inset:0; overflow:hidden;';
    view.appendChild(container);
    try {
      mod.mount(container, {
        onHome: showHome,
        openManual: function(data){ openManual(id, data); }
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
    if (typeof mod.newGame === 'function') {
      try { mod.newGame(); return; } catch (err) { console.error(err); }
    }
    openGame(currentId);
  }

  /* ---------- 설명서 모달 ---------- */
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

  function openManual(id, data){
    var g = findGame(id);
    modalTitle.textContent = '📖 ' + (g ? titleOf(g) : (id || '')) + ' 설명서';
    modalBody.innerHTML = manualContentFor(id, data);
    modalBody.scrollTop = 0;
    modal.hidden = false;
  }
  function closeManual(){ modal.hidden = true; }

  modalClose.addEventListener('click', closeManual);
  modal.addEventListener('click', function(e){ if (e.target === modal) closeManual(); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !modal.hidden) closeManual(); });

  btnHome.addEventListener('click', showHome);
  btnManual.addEventListener('click', function(){ if (currentId) openManual(currentId); });
  btnNew.addEventListener('click', newGame);

  /* 간단 토스트 (모듈 없는 카드 눌렀을 때) */
  function flashToast(msg){
    var t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:rgba(20,30,60,.92);color:#fff;' +
      'padding:10px 18px;border-radius:999px;font-weight:800;font-size:14px;z-index:60;box-shadow:0 8px 20px rgba(0,0,0,.3);';
    document.body.appendChild(t);
    setTimeout(function(){ t.remove(); }, 1800);
  }

  /* 외부(모듈)에서 쓸 수 있는 공통 API */
  window.BG_APP = { showHome: showHome, openGame: openGame, openManual: openManual, closeManual: closeManual };

  showHome();
})();
