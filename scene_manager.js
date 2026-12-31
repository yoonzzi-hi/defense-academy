/* =====================================================================
   디펜스 아카데미 v43b — 씬 매니저 (scene_manager.js)
   ---------------------------------------------------------------------
   · 기본 진입(?v=43 또는 일반 접속)에서 동작 · ?world=v42 이면 로드되지 않음(기존 v42 광장 롤백).
     장면: world_v43(대형 스크롤 월드) ↔ interior(v42 내부 맵 구동기: 기숙사 4 · 훈련장) ↔ off(타이틀·전투·영웅 테스트·연습).
     전환은 페이드 아웃 220ms → 교체 → 페이드 인 220ms.
   · interior 는 기존 hub_v41.js 내부 맵 구동기를 그대로 감싸 쓴다(DAHub.open / close).
   · hub_v41.js 의 openHub(mapId, spawnKey) 에서 onHubOpen(mapId, spawnKey) 를 호출한다.
       - scene==='world'      : 이미 월드 → true(무시)
       - scene==='interior'   : 'plaza' → 월드 복귀 / 지금 열린 interior 맵과 같으면 월드 복귀(영웅 테스트·연습 종료) / 그 외 false(v42 내부 맵 이동)
       - scene==='off'/'boot' : 월드로 진입(mapId 에 맞는 포탈 출구 스폰: training→door_training, dorm_*→해당 문)
   · 복귀 좌표: 내부 맵에서 나오면 월드 해당 문 링의 exit(링 y + ry + 40)로 스폰, 24px 이탈까지 재진입 잠금.
   · toLab()/toPractice(): 월드를 숨기고 v42 허브 구동기의 영웅 테스트(startLab)·시나리오 복습(openPractice)을 연다.
     종료 시 hub_v41.js 가 openHub('training') 을 호출 → onHubOpen 이 월드(훈련장 관문 앞)로 되돌린다.
   ===================================================================== */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  var active = qs.get('world') !== 'v42';
  if (!active) return;

  var FADE_MS = 220;
  var SM = { scene: 'boot', busy: false, interiorMap: null, fade: null, peekPractice: false };
  var MAP_TO_PORTAL = { training: 'door_training', dorm_water: 'door_water', dorm_fire: 'door_fire', dorm_earth: 'door_earth', dorm_wind: 'door_wind' };

  function W() { return window.DAWorldV43 || null; }

  function ensureFade() {
    if (SM.fade && SM.fade.parentNode) return SM.fade;
    var el = document.createElement('div');
    el.id = 'v43Fade';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;inset:0;background:#0a0d0c;opacity:0;pointer-events:none;z-index:2000000000;transition:opacity ' + FADE_MS + 'ms linear';
    document.body.appendChild(el);
    SM.fade = el;
    return el;
  }
  function fadeOut(cb) {
    var el = ensureFade();
    el.style.transition = 'none'; el.style.opacity = '0'; void el.offsetWidth;
    el.style.transition = 'opacity ' + FADE_MS + 'ms linear';
    el.style.opacity = '1';
    setTimeout(cb, FADE_MS);
  }
  function fadeIn() {
    var el = ensureFade();
    el.style.transition = 'opacity ' + FADE_MS + 'ms linear';
    el.style.opacity = '0';
  }

  /* 월드 → 내부 맵 (기숙사 4 · 훈련장) */
  function goInterior(mapId) {
    if (SM.busy) return false;
    if (SM.scene !== 'world') return false;
    if (!window.DA_HUB_DATA || !window.DA_HUB_DATA.maps[mapId]) return false;
    if (!window.DAHub || !window.DAHub.open) return false;
    SM.busy = true; SM.scene = 'transition'; SM.peekPractice = false;
    fadeOut(function () {
      var w = W();
      if (w) { try { w.savePos(); w.pause(); w.hide(); } catch (e) { } }
      try {
        window.__HUB_ACTIVE = true;
        SM.hookMute = true;
        window.DAHub.open(mapId, 'from_plaza');
        SM.hookMute = false;
      } catch (e) { console.error('[scene] 내부 맵 열기 실패', e); }
      SM.scene = 'interior'; SM.interiorMap = mapId; SM.busy = false;
      fadeIn();
    });
    return true;
  }

  /* 내부 맵 → 월드 (hub_v41.js travel(to='plaza') 후크 · 영웅 테스트/연습 종료 후 복귀) */
  function onInteriorExit(mapId) {
    if (!active) return false;
    if (SM.busy) return true;
    if (SM.scene !== 'interior') return false;
    SM.busy = true; SM.scene = 'transition'; SM.peekPractice = false;
    fadeOut(function () {
      try { if (window.DAHub && window.DAHub.close) window.DAHub.close(); } catch (e) { }
      try { Loop.setPause('hub', true); } catch (e) { }
      window.__HUB_ACTIVE = true;
      var w = W();
      if (w && w.enter) { try { w.enter({ fromInterior: mapId }); } catch (e) { console.error('[scene] 월드 복귀 실패', e); } }
      SM.scene = 'world'; SM.interiorMap = null; SM.busy = false;
      fadeIn();
    });
    return true;
  }

  function enterWorld(portalId) {
    try { Loop.setPause('hub', true); } catch (e) { }
    window.__HUB_ACTIVE = true;
    var w = W();
    if (w && w.enter) w.enter(portalId ? { portalId: portalId, keepPos: true } : { resume: true });
    SM.scene = 'world'; SM.interiorMap = null;
    fadeIn();
  }

  /* 타이틀·전투의 '아카데미' 버튼 등 hub_v41 openHub(...) → v43 월드로 */
  function onHubOpenPlaza(spawnKey) {
    if (!active) return false;
    if (SM.busy) return true;
    if (SM.scene === 'world') return true;
    try { if (document.documentElement.classList.contains('title-open')) hideTitle(); } catch (e) { }
    var el = ensureFade();
    el.style.transition = 'none'; el.style.opacity = '1'; void el.offsetWidth;
    enterWorld(null);
    return true;
  }

  function onHubOpen(mapId, spawnKey) {
    if (!active) return false;
    if (SM.hookMute) return false;   /* toPractice() 가 직접 DAHub.open 을 부를 때는 후크를 보류 */
    if (SM.busy) return true;
    if (SM.scene === 'world') return true;
    if (SM.scene === 'interior') {
      if (mapId === 'plaza') return onHubOpenPlaza(spawnKey);
      if (mapId === SM.interiorMap) return onInteriorExit(mapId);
      return false;
    }
    /* off / boot — 타이틀·영웅 테스트·연습 종료 뒤 월드로 */
    try { if (document.documentElement.classList.contains('title-open')) hideTitle(); } catch (e) { }
    var el = ensureFade();
    el.style.transition = 'none'; el.style.opacity = '1'; void el.offsetWidth;
    enterWorld(MAP_TO_PORTAL[mapId] || null);
    return true;
  }

  function toTitle() {
    if (SM.busy || SM.scene !== 'world') return false;
    SM.busy = true; SM.scene = 'transition'; SM.peekPractice = false;
    fadeOut(function () {
      var w = W();
      if (w) { try { w.savePos(); w.pause(); w.hide(); } catch (e) { } }
      window.__HUB_ACTIVE = false;
      try { Loop.setPause('hub', false); } catch (e) { }
      SM.scene = 'off'; SM.busy = false;
      try {
        if (window.DAHub && window.DAHub.toTitle) window.DAHub.toTitle();   /* gameOn 이면 saveSnap 포함(기존 v42 동작) */
        else { try { if (typeof reset === 'function') reset(); if (typeof fit === 'function') fit(); if (typeof ui === 'function') ui(); if (typeof showTitle === 'function') showTitle(); } catch (e2) { } }
      } catch (e) { }
      fadeIn();
    });
    return true;
  }

  function toFight() {
    if (SM.busy || SM.scene !== 'world') return false;
    SM.busy = true; SM.scene = 'transition'; SM.peekPractice = false;
    fadeOut(function () {
      var w = W();
      if (w) { try { w.savePos(); w.pause(); w.hide(); } catch (e) { } }
      SM.scene = 'off'; SM.busy = false;
      try { window.DAHub.toFight(); } catch (e) {
        try { window.__HUB_ACTIVE = false; Loop.setPause('hub', false); } catch (_) { }
      }
      fadeIn();
    });
    return true;
  }

  /* 월드 → v42 허브 구동기의 영웅 테스트 / 시나리오 복습 */
  function hideWorldForAction() {
    var w = W();
    if (w) { try { w.savePos(); w.pause(); w.hide(); } catch (e) { } }
  }
  function toLab() {
    if (SM.busy || SM.scene !== 'world') return false;
    SM.busy = true; SM.scene = 'transition'; SM.peekPractice = false;
    fadeOut(function () {
      hideWorldForAction();
      try { Loop.setPause('hub', false); } catch (e) { }
      SM.scene = 'interior'; SM.interiorMap = 'training'; SM.busy = false;
      try { window.__HUB_ACTIVE = false; window.DAHub.startLab(); } catch (e) { console.error('[scene] 영웅 테스트 열기 실패', e); }
      fadeIn();
    });
    return true;
  }
  function toPractice() {
    if (SM.busy || SM.scene !== 'world') return false;
    SM.busy = true; SM.scene = 'transition'; SM.peekPractice = true;
    fadeOut(function () {
      hideWorldForAction();
      window.__HUB_ACTIVE = true;
      SM.scene = 'interior'; SM.interiorMap = 'training'; SM.busy = false;
      SM.hookMute = true;
      try {
        window.__HUB_ACTIVE = true;
        window.DAHub.open('training', 'default');
        window.DAHub.openPractice();
      } catch (e) { console.error('[scene] 시나리오 복습 열기 실패', e); }
      SM.hookMute = false;
      fadeIn();
    });
    return true;
  }

  /* v44: 실습교관 → '시나리오 복습' 선택 모달만 닫았을 때(연습 미시작) — v42 훈련장 내부 화면이 남지 않게 월드로 복귀 */
  function onPracticeCancel() {
    if (!active) return false;
    if (SM.scene !== 'interior' || SM.interiorMap !== 'training' || !SM.peekPractice) return false;
    SM.peekPractice = false;
    return onInteriorExit('training');
  }

  function boot() {
    ensureFade();
    SM.fade.style.transition = 'none'; SM.fade.style.opacity = '0'; void SM.fade.offsetWidth;
    SM.fade.style.transition = 'opacity ' + FADE_MS + 'ms linear';
    try { if (window.DAHub && window.__v41 && window.__v41.open) window.DAHub.close(); } catch (e) { }
    try { if (document.documentElement.classList.contains('title-open')) hideTitle(); } catch (e) { }
    try { Loop.setPause('hub', true); } catch (e) { }
    window.__HUB_ACTIVE = true;
    var w = W();
    if (w && w.enter) w.enter({ boot: true });
    SM.scene = 'world'; SM.busy = false; SM.interiorMap = null;
  }

  window.__sceneManager = {
    get active() { return active; },
    get scene() { return SM.scene; },
    get busy() { return SM.busy; },
    get interiorMap() { return SM.interiorMap; },
    boot: boot,
    goInterior: goInterior,
    onInteriorExit: onInteriorExit,
    onHubOpen: onHubOpen,
    onHubOpenPlaza: onHubOpenPlaza,
    toTitle: toTitle,
    toFight: toFight,
    toLab: toLab,
    toPractice: toPractice,
    onPracticeCancel: onPracticeCancel,
    get peekPractice() { return SM.peekPractice; },
    fadeIn: fadeIn
  };
})();
