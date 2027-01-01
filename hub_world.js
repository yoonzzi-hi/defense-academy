/* =====================================================================
   디펜스 아카데미 v44 — 대형 스크롤 월드 엔진 (hub_world.js)
   ---------------------------------------------------------------------
   · 기본 진입(?v=43 또는 일반 접속)에서 로드 · ?world=v42 이면 로드 안 함(롤백). 로드 순서: data/hub_world_data.js → scene_manager.js → hub_world.js
   · 월드 3200×2000 · 512×512 청크 7×4=28장(오프스크린 사전 합성, LRU 16) · 뷰포트 내 청크만 blit
   · 카메라: 줌 1.0/0.85 토글 · 데드존 160×96(±80/±48) · 지수 보간 (1-e^(-7dt)) · 룩어헤드 40 · 월드 클램프 · 정수 스냅
   · 이동: WASD/방향키 · 드래그 조이스틱 · 바닥 탭 A*(8방향)+경로 단축 · 180px/s(700px 초과 탭은 0.4초 뒤 225px/s)
   · 지휘관 ⑥ 6프레임 걷기 스트립 재사용(발터·실습교관 정지 스프라이트도 기존 v41 자산 재사용)
   · Y-sort: sortKey = footY + layerBias*0.001 (담장1·건물/소품2·NPC3·플레이어4)
   · 건물/나무 뒤 반투명: 플레이어 footY < obj.footY-6 && 박스 겹침 → 건물 0.5 · 나무 0.55 · 소품 0.6 (150ms 진입/250ms 복귀)
   · 미니맵: 좌상단 둥근 사각 160×100 @ (15,44) (모바일 114×71) · 탭 → 960×600 확대 지도
   · 포탈 링 7개: 150ms 체류 발동 → scene_manager.goInterior(mapId) · 복귀 스폰=(x, y+ry+40) · 24px 이탈 잠금
   · world_assets.json 의 src 가 채워진 키(35종)는 실아트로 1:1 렌더(로드 실패 시에만 placeholder 폴백)
   · v43b: 영웅 40명 중 10~14명 랜덤 배회(기숙사 앞마당=같은 속성 · 광장/산책로/정원=자유) · 발터·실습교관 순찰
     · 가까이 말 걸기(E/Space/버튼/탭) → 멈춰 플레이어를 바라보며 머리 위 말풍선 + 하단 대화창(대사 3종 랜덤)
   · window.__v43 : stats() · player · cam · zoom · teleport() · portals() · npcs() · heroes() · talkState · object() · fadedObjects() · order() …
   ===================================================================== */
(function () {
  'use strict';
  var qs = new URLSearchParams(location.search);
  if (qs.get('world') === 'v42') return;                 /* ?world=v42 이면 기존 v42 광장(롤백) — 기본은 v43b 월드 */
  var HD_ON = qs.get('world') === 'hd2d';                /* HD-2D 광장 파일럿(?world=hd2d) — 이때만 WebGL 렌더러 사용, 기본 v45·v42 는 2D 그대로 */
  var WD = window.DA_WORLD_DATA;
  if (!WD) { console.error('[world_v43] data/hub_world_data.js 가 필요합니다'); return; }

  var WW = WD.world.w, WH = WD.world.h, CH = WD.world.chunk;
  var CCOLS = WD.world.chunkCols, CROWS = WD.world.chunkRows, BOUND = WD.world.boundary;
  var CHUNK_LRU = 16;
  var CAM = WD.camera, PLR = WD.player, PRULE = WD.portalRule;
  var $id = function (id) { return document.getElementById(id); };
  function isDebug() { return window.__V43_DEBUG === true; }
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rnd = Math.round;

  /* ---------------------------------------------------------------- CSS */
  var CSS = '' +
'#worldV43{position:fixed;inset:0;z-index:58;display:none;background:#16201a;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif}' +
'#worldV43.show{display:block}' +
'body.need-rotate #worldV43,body.need-rotate #worldBigMap{visibility:hidden!important}' +
'#worldCanvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
'#worldTop{position:absolute;right:calc(10px + env(safe-area-inset-right,0px));top:calc(8px + env(safe-area-inset-top,0px));display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;max-width:74vw;z-index:5}' +
'#worldTop button{padding:7px 11px;border-radius:999px;border:1.5px solid rgba(201,168,90,.85);background:rgba(14,12,18,.82);color:#ffe9b0;font:800 12.5px/1.1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 2px 6px #0007;touch-action:manipulation}' +
'#worldTop button:active{transform:scale(.96)}' +
'#worldTop button.pri{border-color:#f5d57a;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410}' +
'#worldPrompt{position:absolute;left:50%;bottom:calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:none;z-index:6}' +
'#worldPrompt.show{display:block}' +
'#worldPrompt button{padding:11px 22px;border-radius:999px;border:2px solid #f5d57a;background:rgba(22,17,12,.92);color:#ffe9b0;font:800 15px/1.1 system-ui,sans-serif;box-shadow:0 3px 12px #000a;cursor:pointer;white-space:nowrap}' +
'#worldHint{position:absolute;left:calc(12px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));padding:4px 9px;border-radius:8px;background:rgba(10,10,8,.55);color:#efe4cb;font:700 11px/1.25 system-ui,sans-serif;pointer-events:none;z-index:4}' +
'#worldToast{position:absolute;left:50%;top:calc(66px + env(safe-area-inset-top,0px));transform:translateX(-50%) translateY(-6px);opacity:0;transition:opacity .18s,transform .18s;padding:10px 18px;border-radius:12px;border:2px solid #c8922f;background:rgba(18,14,10,.94);color:#fff2cf;font:800 14.5px/1.4 system-ui,sans-serif;max-width:min(640px,88vw);text-align:center;pointer-events:none;z-index:8;white-space:pre-line}' +
'#worldToast.show{opacity:1;transform:translateX(-50%) translateY(0)}' +
'#worldJoy{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:2px solid rgba(255,233,176,.55);background:rgba(16,14,10,.32);display:none;pointer-events:none;z-index:7}' +
'#worldJoy i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(255,225,150,.72);border:2px solid #fff3cc;box-shadow:0 2px 8px #0008}' +
'#worldModal{position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(5,7,7,.72)}' +
'#worldModal.show{display:flex}' +
'.wmPanel{width:min(560px,94vw);max-height:92dvh;overflow:auto;border-radius:16px;border:3px solid #c8922f;background:linear-gradient(180deg,#2a231c 0%,#1b1612 60%,#120f0c 100%);box-shadow:0 0 0 2px #0d0906,0 14px 34px #000c;padding:14px 14px 12px;color:#f6ecd6;font-family:system-ui,sans-serif}' +
'.wmTitle{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;font:900 18px/1.25 system-ui,sans-serif;color:#ffe4a6}' +
'.wmTitle button{padding:4px 10px;border-radius:8px;border:1.5px solid #c8922f;background:#2a1f16;color:#ffe9b0;font:800 12px/1 system-ui,sans-serif;cursor:pointer}' +
'.wmText{font:600 13.5px/1.65 system-ui,sans-serif;color:#f3ead4;margin:0 0 10px;white-space:pre-line}' +
'.wmBtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:10px}' +
'.wmBtn{padding:10px 14px;border-radius:10px;border:2px solid #1f1712;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410;font:800 13.5px/1.1 system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #141018;white-space:nowrap}' +
'.wmBtn.sec{background:linear-gradient(180deg,#4a3a2c,#2c2118);color:#ffe9b0;border-color:#c8922f}' +
'.wmHelpList{font:600 13px/1.7 system-ui,sans-serif;color:#f3ead4;margin:0;padding-left:18px}' +
'.wmHelpList b{color:#ffe4a6}' +
'#worldBigMap{position:fixed;inset:0;z-index:64;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(5,7,7,.74)}' +
'#worldBigMap.show{display:flex}' +
'.wmMapPanel{width:min(960px,94vw);border-radius:16px;border:3px solid #c8922f;background:linear-gradient(180deg,#262019 0%,#171310 100%);box-shadow:0 14px 34px #000c;padding:10px 12px 10px;color:#f6ecd6;font-family:system-ui,sans-serif}' +
'.wmMapPanel .wmTitle{margin-bottom:6px}' +
'#worldBigMapCanvas{display:block;width:100%;height:auto;border-radius:10px;border:2px solid #3a2c1c;background:#233a2a}' +
'.wmLegend{margin-top:6px;font:700 11.5px/1.45 system-ui,sans-serif;color:#d8c9a6;text-align:center}' +
'@media (orientation:landscape) and (max-height:520px){#worldTop button{padding:5px 8px;font-size:11px}#worldHint{display:none}.wmMapPanel{width:min(720px,86vw);padding:6px 8px}.wmMapPanel .wmTitle{font-size:14px;margin-bottom:3px}.wmLegend{font-size:10px;margin-top:3px}}' +
'@media (max-width:760px){#worldHint{font-size:10px}}' +
'#worldTalk{position:absolute;left:50%;bottom:calc(64px + env(safe-area-inset-bottom,0px));transform:translateX(-50%) translateY(8px);width:min(560px,92vw);display:none;z-index:9;padding:11px 14px 10px;border-radius:16px;border:2.5px solid #c8922f;background:linear-gradient(180deg,rgba(42,35,28,.97) 0%,rgba(20,16,12,.97) 100%);box-shadow:0 0 0 2px #0d0906,0 12px 28px #000c;color:#f6ecd6;font-family:system-ui,sans-serif}' +
'#worldTalk.show{display:block}' +
'.wtHead{display:flex;align-items:baseline;gap:8px;margin:0 0 5px}' +
'.wtName{font:900 15px/1.2 system-ui,sans-serif;color:#ffe4a6}' +
'.wtSub{font:800 12px/1.2 system-ui,sans-serif;color:#ffd08a}' +
'.wtText{margin:0 0 8px;font:700 14px/1.55 system-ui,sans-serif;color:#fff4dc;white-space:pre-line}' +
'.wtBtns{display:flex;gap:7px;justify-content:flex-end}' +
'.wtBtn{padding:8px 13px;border-radius:10px;border:2px solid #1f1712;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410;font:800 12.5px/1.1 system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #141018;white-space:nowrap}' +
'.wtBtn.sec{background:linear-gradient(180deg,#4a3a2c,#2c2118);color:#ffe9b0;border-color:#c8922f}' +
'@media (orientation:landscape) and (max-height:520px){#worldTalk{bottom:calc(10px + env(safe-area-inset-bottom,0px));padding:7px 10px 7px;width:min(460px,70vw)}.wtText{font-size:12px;margin-bottom:5px}.wtBtn{padding:6px 9px;font-size:11px}#worldPrompt{bottom:10px}}';
  (function () {
    var st = document.createElement('style'); st.id = 'worldV43Style'; st.textContent = CSS;
    document.head.appendChild(st);
  })();

  /* ---------------------------------------------------------------- DOM */
  var root = document.createElement('div');
  root.id = 'worldV43';
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', '아카데미 캠퍼스 월드');
  root.innerHTML =
    '<canvas id="worldCanvas" aria-label="아카데미 캠퍼스 지도"></canvas>' +
    '<div id="worldTop">' +
      '<button type="button" id="worldSfxBtn" aria-label="효과음 음소거·볼륨 전환" title="효과음 음소거·볼륨 전환">🔊</button>' +
      '<button type="button" id="worldZoomBtn" aria-label="넓게 보기 전환">🔭 넓게 보기</button>' +
      '<button type="button" id="worldHelpBtn">❓ 도움말</button>' +
      '<button type="button" id="worldFightBtn" class="pri">⚔️ 출격(전투)</button>' +
      '<button type="button" id="worldTitleBtn">✕ 타이틀</button>' +
    '</div>' +
    '<div id="worldPrompt"><button type="button" id="worldPromptBtn"></button></div>' +
    '<div id="worldHint">이동: 바닥 탭 · 드래그 조이스틱 · WASD/방향키 &nbsp;|&nbsp; 상호작용: E / Enter &nbsp;|&nbsp; 미니맵 탭: 확대 지도</div>' +
    '<div id="worldJoy"><i></i></div>' +
    '<div id="worldToast" role="status" aria-live="polite"></div>' +
    '<div id="worldTalk" role="dialog" aria-live="polite" aria-label="대화">' +
      '<div class="wtHead"><span class="wtName"></span><span class="wtSub"></span></div>' +
      '<p class="wtText"></p>' +
      '<div class="wtBtns"><button type="button" class="wtBtn" data-act="talk_next">💬 다음 대사</button><button type="button" class="wtBtn sec" data-act="talk_close">닫기</button></div>' +
    '</div>' +
    '<div id="worldModal" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(root);

  var bigMapEl = document.createElement('div');
  bigMapEl.id = 'worldBigMap';
  bigMapEl.setAttribute('role', 'dialog');
  bigMapEl.setAttribute('aria-modal', 'true');
  bigMapEl.setAttribute('aria-label', '아카데미 캠퍼스 확대 지도');
  bigMapEl.innerHTML =
    '<div class="wmMapPanel">' +
      '<div class="wmTitle"><span>🗺️ 아카데미 캠퍼스 지도</span><button type="button" id="worldBigMapClose">✕ 닫기</button></div>' +
      '<canvas id="worldBigMapCanvas" width="960" height="600"></canvas>' +
      '<div class="wmLegend">실제 월드 축소 지도 · 핀 = 포탈(회색 🔒 = 잠금) · 노란 점 = 교직원 · 속성색 점 = 배회 영웅 · 흰 화살표 = 지휘관 · 흰 사각형 = 현재 화면</div>' +
    '</div>';
  document.body.appendChild(bigMapEl);

  var canvas = $id('worldCanvas');
  var ctx = canvas.getContext('2d');
  var modalEl = $id('worldModal');
  var toastEl = $id('worldToast');
  var promptBox = $id('worldPrompt'), promptBtn = $id('worldPromptBtn');
  var joyEl = $id('worldJoy');
  var bigCanvas = $id('worldBigMapCanvas'), bigCtx = bigCanvas.getContext('2d');
  var HDR = null;   /* HD-2D(?world=hd2d) 활성 시 window.DAHd2d, 초기화 실패·컨텍스트 손실 시 null → 2D 자동 폴백 */

  /* ---------------------------------------------------------------- 데이터 준비 */
  var OBJ = WD.objects.map(function (o) {
    o.colliders = o.colliders || (o.collider ? [o.collider] : []);
    o.bbox = { x: o.x - o.w * o.anchorX, y: o.footY - o.h * o.anchorY, w: o.w, h: o.h };
    return o;
  });
  var OBJ_BY_ID = {}; OBJ.forEach(function (o) { OBJ_BY_ID[o.id] = o; });
  var PORTALS = WD.portals.map(function (p) { p._inside = false; return p; });
  var PORTAL_BY_ID = {}; PORTALS.forEach(function (p) { PORTAL_BY_ID[p.id] = p; });
  var NPCS = WD.npcs.map(function (n) {
    return Object.assign({
      tx: null, ty: null, pause: 0.6 + Math.random() * 2.4, moving: false, animT: 0, flip: false,
      say: null, sayUntil: 0, greetIdx: Math.floor(Math.random() * (n.greetings ? n.greetings.length : 1))
    }, n);
  });
  var HEROES = WD.heroes || [];
  var HSP = WD.heroSpawn || {};
  var ZONES = WD.zones;

  /* ---------------------------------------------------------------- 상태 */
  var S = {
    open: false, raf: 0, lastT: 0, lastNowMs: 0,
    cw: 1280, ch: 720, dpr: 1, compact: false,
    zoom: CAM.zoomDefault, visW: 1280, visH: 720,
    px: WD.spawn.x, py: WD.spawn.y, dir: 'SW', base: 'sw', flip: false,
    moving: false, animT: 0, curSpeed: PLR.speed,
    keys: {}, joy: null, path: null, boostOn: false, boostT: 0, stuck: 0,
    cam: { x: 0, y: 0 }, camTarget: { x: 0, y: 0 }, lookX: 0, lookY: 0,
    faceVx: 0, faceVy: 1,
    dwell: {}, lockId: null, transitioning: false,
    near: null, modal: null, bigMap: false, tapRing: null,
    toastText: '', toastTimer: 0,
    alpha: {}, students: WD.students.map(function (s) { return Object.assign({ tx: null, ty: null, pause: 1 + Math.random() * 2, moving: false, t: Math.random() * 10 }, s); }),
    heroes: [], talk: null, pendingTalk: null, heroTries: 0,
    zone: '중앙 광장', saveT: 0
  };
  OBJ.forEach(function (o) { S.alpha[o.id] = 1; });

  function playSfx(kind) { try { if (typeof sfx === 'function') sfx(kind); } catch (e) { } }
  function toast(msg, ms) {
    S.toastText = String(msg);
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(S.toastTimer); S.toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2600);
  }

  /* ---------------------------------------------------------------- 에셋 매니페스트 · 캐릭터 · 영웅 아틀라스 */
  var MANIFEST = { assets: {} }, IMG = {};
  var HD = window.DA_HUB_DATA || { chars: {} };
  var CHAR = {};
  var ATLAS = new Image(); ATLAS.src = 'assets/heroes40_game_atlas_v2.webp?v=44';
  var ATLAS_COLS = 10, ATLAS_CELL = 112;
  /* v44: 영웅 40명 C안(x=±3) 8F 파츠 리깅 걷기 아틀라스 — 896×8960(8프레임×112 · 행=영웅i*2: SW / +1: NE).
     자동 분류상 40명 전부 좌우 부츠 틈이 검출돼 리깅형으로 생성(폴백 0). RIG_FB 는 만약을 위한 폴백 목록. */
  var RIG = new Image(); RIG.src = 'assets/world_v44/heroes40_rig8_C.webp?v=44';
  var RIG_FRAMES = 8, RIG_CELL = 112, RIG_FB = {};
  /* v44: 맨손 지휘관 — 정지본 cmd_bare_{sw,ne}(112) + C안 8F 걷기 스트립(896×112 · 70ms/컷 · 560ms 루프 · 120px/s · 발끝 y=108)
     (data/hub_data.js 의 v42 지휘관 정의는 ?world=v42 롤백용으로 그대로 두고 여기서만 교체) */
  var CMD44 = {
    size: 112, feet: 108,
    sw: 'assets/world_v44/cmd_bare_sw.webp?v=44', ne: 'assets/world_v44/cmd_bare_ne.webp?v=44',
    walk: {
      sw: 'assets/world_v44/cmd_rig8_C_sw_strip.webp?v=44', ne: 'assets/world_v44/cmd_rig8_C_ne_strip.webp?v=44',
      n: 8, dur: 70, frameW: 112, feet: 108
    }
  };
  var CMD44_SIZE = 96;   /* 표시 셀 96px = 키 85.7px(영웅 40명과 동일 체급) */
  function loadChars() {
    ['commander', 'walter', 'instructor'].forEach(function (key) {
      var def = (key === 'commander') ? CMD44 : (HD.chars && HD.chars[key]); if (!def) return;
      var o = { def: def, img: {}, walk: {} };
      for (var k in def) {
        if (k === 'size' || k === 'feet') continue;
        if (k === 'walk') {
          for (var d in def.walk) {
            if (typeof def.walk[d] !== 'string') continue;
            var im = new Image(); im.src = def.walk[d]; o.walk[d] = im;
          }
          continue;
        }
        if (typeof def[k] !== 'string') continue;
        var im2 = new Image(); im2.src = def[k]; o.img[k] = im2;
      }
      CHAR[key] = o;
    });
  }
  loadChars();
  function loadManifest() {
    if (!window.fetch) return Promise.resolve();
    return fetch('world_assets.json?v=44').then(function (r) { return r.json(); }).then(function (m) {
      MANIFEST = m || { assets: {} };
      var A = MANIFEST.assets || {}, jobs = [];
      for (var k in A) {
        if (!A[k] || !A[k].src) continue;
        (function (key, src) {
          jobs.push(new Promise(function (res) {
            var im = new Image();
            im.onload = function () {
              IMG[key] = im;
              if (key === 'ground_world') { CHUNKS.clear(); MM_BASE = null; BIG_BASE = null; if (S.open) prefetchChunks(); }
              res();
            };
            im.onerror = function () { res(); };
            im.src = src;
          }));
        })(k, A[k].src);
      }
      return Promise.all(jobs).then(function () {
        /* 모든 에셋 로드 완료 → 지면 청크·미니맵/확대지도 베이스를 실제 아트로 다시 굽는다 */
        CHUNKS.clear(); MM_BASE = null; BIG_BASE = null;
        if (S.open) prefetchChunks();
      });
    }).catch(function () { });
  }
  function phOf(o) {
    var a = MANIFEST.assets && MANIFEST.assets[o.assetKey];
    return (a && a.placeholder) || {};
  }

  /* ---------------------------------------------------------------- 충돌 격자 · A* */
  var GS = 32, GW = Math.ceil(WW / GS), GH = Math.ceil(WH / GS);
  var grid = new Uint8Array(GW * GH);
  function idx(c, r) { return r * GW + c; }
  function cellBlocked(c, r) { if (c < 0 || r < 0 || c >= GW || r >= GH) return true; return grid[idx(c, r)] === 1; }
  function blockRect(x, y, w, h) {
    var c0 = clamp(Math.floor(x / GS), 0, GW - 1), c1 = clamp(Math.floor((x + w - 0.01) / GS), 0, GW - 1);
    var r0 = clamp(Math.floor(y / GS), 0, GH - 1), r1 = clamp(Math.floor((y + h - 0.01) / GS), 0, GH - 1);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) grid[idx(c, r)] = 1;
  }
  function blockCircle(x, y, rad) {
    var c0 = clamp(Math.floor((x - rad) / GS), 0, GW - 1), c1 = clamp(Math.floor((x + rad) / GS), 0, GW - 1);
    var r0 = clamp(Math.floor((y - rad) / GS), 0, GH - 1), r1 = clamp(Math.floor((y + rad) / GS), 0, GH - 1);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
      var nx = clamp(x, c * GS, c * GS + GS), ny = clamp(y, r * GS, r * GS + GS);
      if ((nx - x) * (nx - x) + (ny - y) * (ny - y) <= rad * rad) grid[idx(c, r)] = 1;
    }
  }
  function blockEllipse(x, y, rx, ry) {
    var c0 = clamp(Math.floor((x - rx) / GS), 0, GW - 1), c1 = clamp(Math.floor((x + rx) / GS), 0, GW - 1);
    var r0 = clamp(Math.floor((y - ry) / GS), 0, GH - 1), r1 = clamp(Math.floor((y + ry) / GS), 0, GH - 1);
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
      var nx = clamp(x, c * GS, c * GS + GS), ny = clamp(y, r * GS, r * GS + GS);
      var dx = (nx - x) / rx, dy = (ny - y) / ry;
      if (dx * dx + dy * dy <= 1) grid[idx(c, r)] = 1;
    }
  }
  function buildGrid() {
    grid.fill(0);
    blockRect(0, 0, WW, BOUND); blockRect(0, WH - BOUND, WW, BOUND);
    blockRect(0, 0, BOUND, WH); blockRect(WW - BOUND, 0, BOUND, WH);
    OBJ.forEach(function (o) {
      o.colliders.forEach(function (c) {
        if (c.type === 'rect') blockRect(c.x, c.y, c.w, c.h);
        else if (c.type === 'circle') blockCircle(c.x, c.y, c.r);
        else if (c.type === 'ellipse') blockEllipse(c.x, c.y, c.rx, c.ry);
      });
    });
    /* 교직원·영웅은 배회하므로 격자에 굽지 않는다(플레이어 이동은 blockedByStaff 로 따로 막음) */
  }
  buildGrid();

  var FRX = PLR.feetRx, FRY = PLR.feetRy;
  function canStand(x, y) {
    if (x < FRX || y < FRY || x > WW - FRX || y > WH - FRY) return false;
    if (cellBlocked(Math.floor(x / GS), Math.floor(y / GS))) return false;
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      if (cellBlocked(Math.floor((x + Math.cos(a) * FRX) / GS), Math.floor((y + Math.sin(a) * FRY) / GS))) return false;
    }
    return true;
  }
  function cellWalkable(c, r) {
    if (cellBlocked(c, r)) return false;
    return canStand((c + 0.5) * GS, (r + 0.5) * GS);
  }

  /* 포탈 근접 판정 (회피 비용·잠금 등) */
  function portalNorm(p, x, y) { var dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry; return dx * dx + dy * dy; }
  function nearPortal(x, y, gap) {
    for (var i = 0; i < PORTALS.length; i++) {
      var p = PORTALS[i], dx = x - p.x, dy = y - p.y, rx = p.rx + gap, ry = p.ry + gap;
      if ((dx / rx) * (dx / rx) + (dy / ry) * (dy / ry) <= 1) return true;
    }
    return false;
  }
  function segBlockedForPath(x1, y1, x2, y2, skipPortalId) {
    var d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(d / 6));
    for (var i = 1; i < n; i++) {
      var t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      if (!canStand(x, y)) return true;   /* 발밑 타원(rx16·ry10) 기준 — 모서리 끼임 방지 */
      for (var k = 0; k < PORTALS.length; k++) {
        var p = PORTALS[k]; if (p.id === skipPortalId) continue;
        var dx = (x - p.x) / (p.rx + 8), dy = (y - p.y) / (p.ry + 8);
        if (dx * dx + dy * dy <= 1) return true;
      }
    }
    return false;
  }
  function segClearSimple(x1, y1, x2, y2) {
    var d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(d / 12));
    for (var i = 1; i <= n; i++) {
      var t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      if (!canStand(x, y)) return false;
    }
    return true;
  }

  /* ---- A* 8방향 (코너 자르기 금지 · 포탈 타원 회피 비용) ---- */
  var A_stamp = new Int32Array(GW * GH), A_g = new Float32Array(GW * GH), A_came = new Int32Array(GW * GH), A_closed = new Int32Array(GW * GH);
  var A_ver = 1;
  var HEAP = [];
  function heapPush(i, f) {
    HEAP.push(i, f);
    var k = (HEAP.length >> 1) - 1;
    while (k > 0) {
      var p = (k - 1) >> 1;
      if (HEAP[p * 2 + 1] <= HEAP[k * 2 + 1]) break;
      var ti = HEAP[p * 2], tf = HEAP[p * 2 + 1];
      HEAP[p * 2] = HEAP[k * 2]; HEAP[p * 2 + 1] = HEAP[k * 2 + 1];
      HEAP[k * 2] = ti; HEAP[k * 2 + 1] = tf; k = p;
    }
  }
  function heapPop() {
    var top = HEAP[0];
    var li = HEAP[HEAP.length - 2], lf = HEAP[HEAP.length - 1];
    HEAP.length -= 2;
    if (HEAP.length) {
      HEAP[0] = li; HEAP[1] = lf;
      var n = HEAP.length >> 1, k = 0;
      for (; ;) {
        var l = k * 2 + 1, r = l + 1, m = k;
        if (l < n && HEAP[l * 2 + 1] < HEAP[m * 2 + 1]) m = l;
        if (r < n && HEAP[r * 2 + 1] < HEAP[m * 2 + 1]) m = r;
        if (m === k) break;
        var ti = HEAP[k * 2], tf = HEAP[k * 2 + 1];
        HEAP[k * 2] = HEAP[m * 2]; HEAP[k * 2 + 1] = HEAP[m * 2 + 1];
        HEAP[m * 2] = ti; HEAP[m * 2 + 1] = tf; k = m;
      }
    }
    return top;
  }
  function cellCost(c, r, skipPortalId) {
    var x = c * GS + GS / 2, y = r * GS + GS / 2;
    for (var k = 0; k < PORTALS.length; k++) {
      var p = PORTALS[k]; if (p.id === skipPortalId) continue;
      var dx = (x - p.x) / (p.rx + 8), dy = (y - p.y) / (p.ry + 8);
      if (dx * dx + dy * dy <= 1) return 12;
    }
    return 1;
  }
  var DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  function findPath(sx, sy, tx, ty, skipPortalId) {
    var sc = clamp(Math.floor(sx / GS), 0, GW - 1), sr = clamp(Math.floor(sy / GS), 0, GH - 1);
    var tc = clamp(Math.floor(tx / GS), 0, GW - 1), tr = clamp(Math.floor(ty / GS), 0, GH - 1);
    if (!cellWalkable(sc, sr)) { /* 시작 칸이 막혔으면 가장 가까운 빈 칸으로 */
      var bs = null, bsd = 1e9;
      for (var rr = 1; rr <= 4 && !bs; rr++) for (var dr = -rr; dr <= rr; dr++) for (var dc = -rr; dc <= rr; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rr) continue;
        var c2 = sc + dc, r2 = sr + dr;
        if (cellWalkable(c2, r2)) { var d2 = Math.hypot((c2 + 0.5) * GS - sx, (r2 + 0.5) * GS - sy); if (d2 < bsd) { bsd = d2; bs = { c: c2, r: r2 }; } }
      }
      if (!bs) return null;
      sc = bs.c; sr = bs.r; sx = (sc + 0.5) * GS; sy = (sr + 0.5) * GS;
    }
    if (!cellWalkable(tc, tr)) {
      var bt = null, btd = 1e9;
      for (var rr2 = 1; rr2 <= 6 && !bt; rr2++) for (var dr2 = -rr2; dr2 <= rr2; dr2++) for (var dc2 = -rr2; dc2 <= rr2; dc2++) {
        if (Math.max(Math.abs(dr2), Math.abs(dc2)) !== rr2) continue;
        var c3 = tc + dc2, r3 = tr + dr2;
        if (cellWalkable(c3, r3)) { var d3 = Math.hypot((c3 + 0.5) * GS - tx, (r3 + 0.5) * GS - ty); if (d3 < btd) { btd = d3; bt = { c: c3, r: r3 }; } }
      }
      if (!bt) return null;
      tc = bt.c; tr = bt.r;
      tx = (tc + 0.5) * GS; ty = (tr + 0.5) * GS;
    }
    var start = idx(sc, sr), goal = idx(tc, tr);
    A_ver++;
    HEAP.length = 0;
    A_stamp[start] = A_ver; A_g[start] = 0; A_came[start] = -1; A_closed[start] = 0;
    heapPush(start, octile(sc, sr, tc, tr));
    var found = false, guard = 0;
    while (HEAP.length && guard++ < 20000) {
      var cur = heapPop();
      if (A_closed[cur] === A_ver) continue;
      A_closed[cur] = A_ver;
      if (cur === goal) { found = true; break; }
      var cr = Math.floor(cur / GW), cc = cur % GW;
      for (var i = 0; i < 8; i++) {
        var nx = cc + DIRS[i][0], ny = cr + DIRS[i][1];
        if (!cellWalkable(nx, ny)) continue;
        if (DIRS[i][2] > 1 && (!cellWalkable(cc + DIRS[i][0], cr) || !cellWalkable(cc, cr + DIRS[i][1]))) continue;
        var ni = idx(nx, ny);
        if (A_closed[ni] === A_ver) continue;
        var ng = A_g[cur] + DIRS[i][2] * cellCost(nx, ny, skipPortalId);
        if (A_stamp[ni] !== A_ver || ng < A_g[ni]) {
          A_stamp[ni] = A_ver; A_g[ni] = ng; A_came[ni] = cur;
          heapPush(ni, ng + octile(nx, ny, tc, tr));
        }
      }
    }
    if (!found) return null;
    var cells = [], k = goal;
    while (k !== -1) { cells.push(k); k = A_came[k]; }
    cells.reverse();
    var pts = cells.map(function (i2) { return { x: (i2 % GW + 0.5) * GS, y: (Math.floor(i2 / GW) + 0.5) * GS }; });
    pts[0] = { x: sx, y: sy };
    if (canStand(tx, ty)) pts[pts.length - 1] = { x: tx, y: ty };
    /* 경로 단축(발밑 타원 기준 가시선 직선화) */
    var out = [pts[0]], oi = 0;
    while (oi < pts.length - 1) {
      var j = pts.length - 1;
      while (j > oi + 1 && segBlockedForPath(pts[oi].x, pts[oi].y, pts[j].x, pts[j].y, skipPortalId)) j--;
      out.push(pts[j]); oi = j;
    }
    var len = 0;
    for (var m = 1; m < out.length; m++) len += Math.hypot(out[m].x - out[m - 1].x, out[m].y - out[m - 1].y);
    return { pts: out, len: len };
  }
  function octile(c, r, tc, tr) {
    var dx = Math.abs(c - tc), dy = Math.abs(r - tr);
    return (dx + dy) + (1.4142 - 2) * Math.min(dx, dy);
  }

  /* ---------------------------------------------------------------- 결정적 노이즈 */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pointInPoly(poly, x, y) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function bboxOfPoly(poly) {
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    poly.forEach(function (p) { b.x0 = Math.min(b.x0, p[0]); b.y0 = Math.min(b.y0, p[1]); b.x1 = Math.max(b.x1, p[0]); b.y1 = Math.max(b.y1, p[1]); });
    return b;
  }
  var AREA_BB = WD.terrain.areas.map(function (a) { return bboxOfPoly(a.poly); });
  function inAnyArea(x, y) {
    for (var i = 0; i < WD.terrain.areas.length; i++) if (pointInPoly(WD.terrain.areas[i].poly, x, y)) return true;
    return false;
  }

  /* ---------------------------------------------------------------- 청크 굽기 · 캐시 */
  var CHUNKS = new Map();
  function fillTex(g, key, fallback, x, y, w, h) {
    var img = IMG[key];
    if (img && img.complete && img.naturalWidth) {
      try {
        var pat = g.createPattern(img, 'repeat');
        if (pat) {
          try { if (pat.setTransform && typeof DOMMatrix !== 'undefined') pat.setTransform(new DOMMatrix().scaleSelf(1, 0.64)); } catch (e) { }
          g.fillStyle = pat; g.fillRect(x, y, w, h); return;
        }
      } catch (e) { }
    }
    g.fillStyle = fallback; g.fillRect(x, y, w, h);
  }
  function groundReady() { var g = IMG.ground_world; return !!(g && g.complete && g.naturalWidth); }
  /* v44: 지면은 사전 합성한 assets/world_v44/ground_world.webp(3200×2000)를 그대로 잘라 굽는다(생성 0장 · 로컬 합성).
     + 청크 굽기 시 건물·나무·담장·큰 소품 발밑에 부드러운 접지 AO(방사형 그라데이션)를 지면에 함께 굽는다(−10~16% 감쇠). */
  function bakeChunk(cx, cy) {
    var cv = document.createElement('canvas'); cv.width = CH; cv.height = CH;
    var g = cv.getContext('2d');
    var wx = cx * CH, wy = cy * CH;
    var cw = Math.min(CH, WW - wx), chh = Math.min(CH, WH - wy);
    var gw = IMG.ground_world;
    if (gw && gw.complete && gw.naturalWidth) {
      g.drawImage(gw, wx, wy, cw, chh, 0, 0, cw, chh);
    } else {
      g.fillStyle = '#5d9248'; g.fillRect(0, 0, cw, chh);
    }
    g.save();
    g.beginPath(); g.rect(0, 0, cw, chh); g.clip();
    g.translate(-wx, -wy);
    for (var i = 0; i < OBJ.length; i++) {
      var o = OBJ[i], b = o.bbox;
      if (o.kind !== 'building' && o.kind !== 'tree' && o.kind !== 'wall' && o.kind !== 'prop') continue;
      if (b.x + b.w < wx - 60 || b.x > wx + cw + 60 || b.y + b.h < wy - 60 || b.y > wy + chh + 120) continue;
      var rx, ry, a0;
      if (o.kind === 'building') { rx = o.w * 0.56 + 14; ry = Math.max(18, o.h * 0.11 + 6); a0 = 0.17; }
      else if (o.kind === 'tree') { rx = o.w * 0.42; ry = Math.max(16, o.w * 0.16); a0 = 0.16; }
      else if (o.kind === 'wall') { rx = o.w * 0.52; ry = 13; a0 = 0.11; }
      else { if (o.h < 70 && o.w < 110) continue; rx = Math.min(o.w * 0.50, 230); ry = Math.max(9, rx * 0.27); a0 = 0.13; }
      g.save();
      g.translate(o.x, o.footY - 6);
      g.scale(1, ry / rx);
      var gr = g.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      gr.addColorStop(0, 'rgba(8,14,10,' + a0 + ')');
      gr.addColorStop(0.55, 'rgba(8,14,10,' + Math.round(a0 * 55) / 100 + ')');
      gr.addColorStop(1, 'rgba(8,14,10,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 6.2832); g.fill();
      g.restore();
    }
    g.restore();
    return cv;
  }
  function getChunk(cx, cy, allowBake) {
    var key = cx + ',' + cy;
    var cv = CHUNKS.get(key);
    if (cv) { CHUNKS.delete(key); CHUNKS.set(key, cv); return cv; }
    if (!allowBake) return null;
    cv = bakeChunk(cx, cy);
    if (groundReady()) {
      CHUNKS.set(key, cv);
      while (CHUNKS.size > CHUNK_LRU) CHUNKS.delete(CHUNKS.keys().next().value);
    }
    return cv;
  }
  function prefetchChunks() {
    var c0 = clamp(Math.floor(S.cam.x / CH), 0, CCOLS - 1), c1 = clamp(Math.floor((S.cam.x + S.visW - 0.001) / CH), 0, CCOLS - 1);
    var r0 = clamp(Math.floor(S.cam.y / CH), 0, CROWS - 1), r1 = clamp(Math.floor((S.cam.y + S.visH - 0.001) / CH), 0, CROWS - 1);
    for (var r = Math.max(0, r0 - 1); r <= Math.min(CROWS - 1, r1 + 1); r++)
      for (var c = Math.max(0, c0 - 1); c <= Math.min(CCOLS - 1, c1 + 1); c++) getChunk(c, r, true);
  }

  /* ---------------------------------------------------------------- 미니맵 · 확대 지도 베이스 */
  var MM_BASE = null, BIG_BASE = null;
  /* v44: 실월드 베이스 맵 — 사전 합성 지면(바닥+광장+연못+길)을 축소하고 실제 오브젝트 스프라이트(건물·나무·소품)를
     월드 좌표 그대로 합성한다(그림판 fillRect 제거). 벡터 오버레이(포탈 핀·지휘관·영웅·NPC·현재 화면)는 그릴 때 얹는다.
     라벨은 확대 지도에서 구역명(ZONES)만 1회 — 건물 라벨과의 2중 중복 라벨 제거. */
  function buildMapBase(scale, labels) {
    var cv = document.createElement('canvas');
    cv.width = Math.round(WW * scale); cv.height = Math.round(WH * scale);
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    var gw = IMG.ground_world;
    if (gw && gw.complete && gw.naturalWidth) {
      g.drawImage(gw, 0, 0, WW, WH, 0, 0, cv.width, cv.height);
    } else {
      g.fillStyle = '#6c9f51'; g.fillRect(0, 0, cv.width, cv.height);
    }
    var objs = OBJ.slice().sort(function (a, b) { return a.footY - b.footY; });
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i], im = IMG[o.assetKey];
      if (!(im && im.complete && im.naturalWidth)) continue;
      var b = o.bbox;
      g.drawImage(im, b.x * scale, b.y * scale, b.w * scale, b.h * scale);
    }
    if (labels) {
      ZONES.forEach(function (z) {
        g.font = '800 15px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        var tx = (z.x + z.w / 2) * scale, ty = (z.y + 26) * scale;
        g.lineWidth = 4; g.strokeStyle = 'rgba(10,14,10,.8)'; g.strokeText(z.name, tx, ty);
        g.fillStyle = '#fff4d2'; g.fillText(z.name, tx, ty);
      });
    }
    return cv;
  }
  function ensureMaps() {
    if (!MM_BASE) MM_BASE = buildMapBase(0.1, false);
    if (!BIG_BASE) BIG_BASE = buildMapBase(0.3, true);
  }

  /* ---------------------------------------------------------------- placeholder 도형 */
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    else { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, 6.2832); }
  function plaque(g, text, cx, cy, size) {
    if (!text) return;
    g.save();
    g.font = '900 ' + size + 'px system-ui,sans-serif';
    var w = g.measureText(text).width + 22, h = size + 12;
    rr(g, cx - w / 2, cy - h / 2, w, h, 10);
    g.fillStyle = 'rgba(18,14,10,.72)'; g.fill();
    g.lineWidth = 2; g.strokeStyle = '#d8b56a'; g.stroke();
    g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, cx, cy + 1);
    g.restore();
  }
  var BLD = {
    main_hall: { wall: '#ddd0ad', wall2: '#c9b992', roof: '#5c6f8c', roof2: '#48587a', door: '#4a3220', glow: '#f0d68a', trim: '#8a7a5c', banner: '#2f63c0' },
    dorm_water: { wall: '#eef3f8', wall2: '#d5e0ee', roof: '#7fb6e8', roof2: '#5b97cf', door: '#2f63c0', glow: '#7fd0ff', trim: '#9bb0c8', banner: '#2f63c0' },
    dorm_fire: { wall: '#b0523a', wall2: '#8f3d2a', roof: '#4a3a3f', roof2: '#37292d', door: '#c23b2a', glow: '#ffb056', trim: '#e0a83a', banner: '#c23b2a' },
    dorm_earth: { wall: '#7a8a58', wall2: '#5f6d44', roof: '#4d6b3c', roof2: '#3c5530', door: '#3a4a2a', glow: '#8ee06a', trim: '#c9a65a', banner: '#6c8a3a' },
    dorm_wind: { wall: '#f4f6f4', wall2: '#d9e6e6', roof: '#5fb8d8', roof2: '#4396b8', door: '#2e8fb8', glow: '#8fe2ff', trim: '#9cc9c9', banner: '#35c4a8' }
  };
  function phMainHall(g, o, bx, by, w, h) {
    var P = BLD.main_hall;
    /* 본체 */
    g.fillStyle = P.wall; rr(g, bx + w * 0.07, by + h * 0.40, w * 0.86, h * 0.60, 10); g.fill();
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(bx + w * 0.80, by + h * 0.42, w * 0.13, h * 0.58);
    g.fillStyle = P.wall2; g.fillRect(bx + w * 0.07, by + h * 0.87, w * 0.86, h * 0.13);
    /* 지붕 */
    g.fillStyle = P.roof; g.beginPath(); g.moveTo(bx + w * 0.04, by + h * 0.42); g.lineTo(bx + w * 0.10, by + h * 0.29); g.lineTo(bx + w * 0.90, by + h * 0.29); g.lineTo(bx + w * 0.96, by + h * 0.42); g.closePath(); g.fill();
    g.fillStyle = P.roof2; g.fillRect(bx + w * 0.10, by + h * 0.29, w * 0.80, h * 0.028);
    g.strokeStyle = 'rgba(30,36,52,.35)'; g.lineWidth = 2;
    for (var ri = 1; ri < 6; ri++) { var rx = bx + w * (0.10 + ri * 0.133); g.beginPath(); g.moveTo(rx, by + h * 0.30); g.lineTo(rx + (ri < 3 ? -w * 0.008 : w * 0.008) * (3 - Math.abs(ri - 3)), by + h * 0.42); g.stroke(); }
    /* 중앙 시계탑 */
    g.fillStyle = P.wall; g.fillRect(bx + w * 0.41, by + h * 0.08, w * 0.18, h * 0.34);
    g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(bx + w * 0.55, by + h * 0.08, w * 0.04, h * 0.34);
    g.fillStyle = P.roof; g.beginPath(); g.moveTo(bx + w * 0.385, by + h * 0.09); g.lineTo(bx + w * 0.50, by + h * 0.012); g.lineTo(bx + w * 0.615, by + h * 0.09); g.closePath(); g.fill();
    g.strokeStyle = P.trim; g.lineWidth = Math.max(2, w * 0.006); g.beginPath(); g.moveTo(bx + w * 0.50, by - h * 0.04); g.lineTo(bx + w * 0.50, by + h * 0.012); g.stroke();
    /* 시계판 (숫자 없이 눈금·바늘만) */
    g.beginPath(); g.arc(bx + w * 0.50, by + h * 0.205, h * 0.055, 0, 6.2832); g.fillStyle = '#fff4d6'; g.fill();
    g.lineWidth = Math.max(2, h * 0.007); g.strokeStyle = P.trim; g.stroke();
    g.save(); g.translate(bx + w * 0.50, by + h * 0.205);
    g.strokeStyle = '#5a4a30'; g.lineWidth = Math.max(1.4, h * 0.004);
    for (var ti = 0; ti < 12; ti++) { var ta = ti * Math.PI / 6; g.beginPath(); g.moveTo(Math.cos(ta) * h * 0.040, Math.sin(ta) * h * 0.040); g.lineTo(Math.cos(ta) * h * 0.048, Math.sin(ta) * h * 0.048); g.stroke(); }
    g.lineWidth = Math.max(2, h * 0.006);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h * 0.032); g.moveTo(0, 0); g.lineTo(h * 0.024, h * 0.008); g.stroke();
    g.restore();
    /* 아치 창 6개 */
    [0.13, 0.205, 0.28, 0.655, 0.73, 0.805].forEach(function (fx) {
      g.fillStyle = '#3e4a60'; rr(g, bx + w * fx, by + h * 0.50, w * 0.045, h * 0.15, w * 0.022); g.fill();
      g.fillStyle = 'rgba(255,220,150,.45)'; rr(g, bx + w * fx + w * 0.008, by + h * 0.51, w * 0.018, h * 0.06, w * 0.009); g.fill();
    });
    /* 기둥 4개 */
    [0.10, 0.31, 0.645, 0.855].forEach(function (fx) { g.fillStyle = '#e7dbc0'; g.fillRect(bx + w * fx, by + h * 0.44, w * 0.022, h * 0.48); });
    /* 계단 */
    for (var si = 0; si < 4; si++) { g.fillStyle = si % 2 ? '#c7bca2' : '#d8cdb3'; g.fillRect(bx + w * (0.33 - si * 0.02), by + h * (0.952 + si * 0.012), w * (0.34 + si * 0.04), h * 0.013); }
    /* 아치 문 (월드 130×141) */
    var dw = w * (130 / 800), dh = h * (141 / 620), dx = bx + w * 0.5 - dw / 2, dy = by + h * 0.962 - dh;
    g.fillStyle = P.glow; rr(g, dx - 9, dy - 9, dw + 18, dh + 10, dw * 0.42); g.fill();
    g.fillStyle = P.door; rr(g, dx, dy, dw, dh, dw * 0.42); g.fill();
    g.fillStyle = 'rgba(255,220,150,.32)'; rr(g, dx + dw * 0.16, dy + dw * 0.40, dw * 0.68, dh * 0.50, 4); g.fill();
    g.strokeStyle = P.trim; g.lineWidth = 3; g.beginPath(); g.moveTo(dx + dw / 2, dy + dw * 0.4); g.lineTo(dx + dw / 2, dy + dh); g.stroke();
    /* 배너 2개 + 등불 */
    [0.395, 0.605].forEach(function (fx) {
      g.fillStyle = P.banner; g.beginPath(); g.moveTo(bx + w * fx - w * 0.018, by + h * 0.50); g.lineTo(bx + w * fx + w * 0.018, by + h * 0.50); g.lineTo(bx + w * fx + w * 0.018, by + h * 0.70); g.lineTo(bx + w * fx, by + h * 0.68); g.lineTo(bx + w * fx - w * 0.018, by + h * 0.70); g.closePath(); g.fill();
      g.fillStyle = '#f5d57a'; g.beginPath(); g.arc(bx + w * fx, by + h * 0.60, w * 0.008, 0, 6.2832); g.fill();
    });
    [0.372, 0.628].forEach(function (fx) { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(bx + w * fx, by + h * 0.545, 7, 0, 6.2832); g.fill(); });
    plaque(g, o.label || '본관', bx + w * 0.50, by + h * 0.447, 18);
  }
  function phDorm(g, o, bx, by, w, h) {
    var P = BLD[o.assetKey] || BLD.dorm_water;
    g.fillStyle = P.wall; rr(g, bx + w * 0.06, by + h * 0.30, w * 0.88, h * 0.70, 10); g.fill();
    g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(bx + w * 0.82, by + h * 0.34, w * 0.12, h * 0.66);
    g.fillStyle = P.wall2; g.fillRect(bx + w * 0.06, by + h * 0.88, w * 0.88, h * 0.12);
    if (o.assetKey === 'dorm_earth') {
      g.fillStyle = P.wall2; g.beginPath(); g.ellipse(bx + w * 0.30, by + h * 0.44, w * 0.26, h * 0.20, 0, 0, 6.2832); g.fill();
      g.fillStyle = '#4d6b3c'; g.beginPath(); g.arc(bx + w * 0.44, by + h * 0.16, w * 0.14, 0, 6.2832); g.arc(bx + w * 0.60, by + h * 0.20, w * 0.11, 0, 6.2832); g.fill();
      g.fillStyle = '#7a5a34'; g.fillRect(bx + w * 0.50, by + h * 0.22, w * 0.05, h * 0.16);
      g.fillStyle = '#c9a65a'; g.beginPath(); g.moveTo(bx + w * 0.20, by + h * 0.64); g.lineTo(bx + w * 0.24, by + h * 0.46); g.lineTo(bx + w * 0.28, by + h * 0.64); g.closePath(); g.fill();
      g.fillStyle = '#8ee06a'; g.beginPath(); g.moveTo(bx + w * 0.72, by + h * 0.66); g.lineTo(bx + w * 0.77, by + h * 0.48); g.lineTo(bx + w * 0.82, by + h * 0.66); g.closePath(); g.fill();
    } else {
      g.fillStyle = P.roof; g.beginPath(); g.ellipse(bx + w * 0.50, by + h * 0.32, w * 0.34, h * 0.20, 0, Math.PI, 0); g.fill();
      g.fillStyle = P.roof2; g.fillRect(bx + w * 0.16, by + h * 0.30, w * 0.68, h * 0.035);
      g.fillStyle = P.trim; g.fillRect(bx + w * 0.47, by + h * 0.075, w * 0.06, h * 0.075);
      if (o.assetKey === 'dorm_wind') {
        g.strokeStyle = '#35c4a8'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx + w * 0.50, by + h * 0.08); g.lineTo(bx + w * 0.50, by + h * 0.005); g.stroke();
        g.fillStyle = '#6ff0d8'; g.beginPath(); g.moveTo(bx + w * 0.50, by + h * 0.02); g.lineTo(bx + w * 0.64, by + h * 0.05); g.lineTo(bx + w * 0.50, by + h * 0.08); g.closePath(); g.fill();
      }
      if (o.assetKey === 'dorm_fire') {
        g.fillStyle = P.roof2; g.fillRect(bx + w * 0.44, by + h * 0.12, w * 0.12, h * 0.10);
        g.fillStyle = '#ffb056'; g.beginPath(); g.arc(bx + w * 0.50, by + h * 0.165, w * 0.026, 0, 6.2832); g.fill();
      }
      if (o.assetKey === 'dorm_water') { /* 조개 페디먼트 */
        g.fillStyle = '#f6e6d8'; g.beginPath(); g.arc(bx + w * 0.50, by + h * 0.30, w * 0.12, Math.PI, 0); g.fill();
        g.strokeStyle = P.roof2; g.lineWidth = 2; for (var qi = -2; qi <= 2; qi++) { g.beginPath(); g.moveTo(bx + w * 0.5 + qi * w * 0.024, by + h * 0.30); g.lineTo(bx + w * 0.5 + qi * w * 0.045, by + h * 0.22); g.stroke(); }
      }
    }
    /* 창문 2개 */
    [0.20, 0.68].forEach(function (fx) {
      g.fillStyle = 'rgba(40,55,70,.72)'; rr(g, bx + w * fx, by + h * 0.55, w * 0.12, h * 0.12, w * 0.05); g.fill();
      g.fillStyle = 'rgba(255,235,180,.45)'; rr(g, bx + w * fx + 5, by + h * 0.56, w * 0.045, h * 0.05, w * 0.02); g.fill();
    });
    /* 계단 */
    for (var si = 0; si < 3; si++) { g.fillStyle = si % 2 ? '#cfc5ad' : '#dfd6c0'; g.fillRect(bx + w * (0.34 - si * 0.03), by + h * (0.962 + si * 0.013), w * (0.32 + si * 0.06), h * 0.013); }
    /* 아치 문 (월드 90×125) */
    var dw = w * (90 / 460), dh = h * (125 / 420), dx = bx + w * 0.5 - dw / 2, dy = by + h * 0.968 - dh;
    g.fillStyle = P.glow; rr(g, dx - 9, dy - 9, dw + 18, dh + 12, dw * 0.44); g.fill();
    g.fillStyle = P.door; rr(g, dx, dy, dw, dh, dw * 0.44); g.fill();
    g.fillStyle = 'rgba(255,255,255,.32)'; rr(g, dx + dw * 0.16, dy + dw * 0.38, dw * 0.68, dh * 0.52, 4); g.fill();
    /* 배너 2개 */
    [0.29, 0.71].forEach(function (fx) { g.fillStyle = P.banner; rr(g, bx + w * fx - w * 0.018, by + h * 0.42, w * 0.036, h * 0.10, 2); g.fill(); });
    if (o.assetKey === 'dorm_water') {
      [[0.10, 0.90], [0.90, 0.90]].forEach(function (p) {
        g.fillStyle = '#8fa07a'; ell(g, bx + w * p[0], by + h * p[1], w * 0.055, h * 0.03); g.fill();
        g.fillStyle = '#ffffff'; ell(g, bx + w * p[0], by + h * p[1] - 5, w * 0.020, h * 0.018); g.fill();
        g.fillStyle = '#bfe0ff'; ell(g, bx + w * p[0] - 8, by + h * p[1] - 2, w * 0.014, h * 0.012); g.fill();
      });
    }
    if (o.assetKey === 'dorm_fire') {
      [[0.12, 0.92], [0.88, 0.92]].forEach(function (p) {
        g.fillStyle = '#6b5a3a'; g.fillRect(bx + w * p[0] - 6, by + h * p[1] - h * 0.07, 12, h * 0.07);
        g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(bx + w * p[0], by + h * p[1] - h * 0.08, w * 0.024, 0, 6.2832); g.fill();
        g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(bx + w * p[0], by + h * p[1] - h * 0.08, w * 0.012, 0, 6.2832); g.fill();
      });
    }
    plaque(g, o.label || '', bx + w * 0.50, by + h * 0.47, 15);
  }
  function phGate(g, o, bx, by, w, h) {
    if (o.assetKey === 'train_gate') {
      var openW = w * (130 / 300), side = (w - openW) / 2;
      /* 기둥 2개 */
      [bx, bx + w - side].forEach(function (px) {
        g.fillStyle = '#e2d2a8'; rr(g, px, by + h * 0.20, side, h * 0.80, 6); g.fill();
        g.fillStyle = '#c7b58a'; g.fillRect(px + side - 12, by + h * 0.20, 12, h * 0.80);
        g.strokeStyle = '#8a7f66'; g.lineWidth = 2;
        for (var i = 1; i < 5; i++) { g.beginPath(); g.moveTo(px + 2, by + h * (0.20 + i * 0.16)); g.lineTo(px + side - 2, by + h * (0.20 + i * 0.16)); g.stroke(); }
        g.fillStyle = '#6b5a3a'; rr(g, px + side / 2 - 16, by + h * 0.125, 32, h * 0.08, 4); g.fill();
        g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(px + side / 2, by + h * 0.10, 10, 0, 6.2832); g.fill();
        g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(px + side / 2, by + h * 0.10, 5, 0, 6.2832); g.fill();
        g.fillStyle = '#e0a83a'; rr(g, px + side / 2 - 10, by + h * 0.42, 20, h * 0.22, 2); g.fill();
        g.fillStyle = '#3a3020'; g.beginPath(); g.arc(px + side / 2, by + h * 0.50, 4.5, 0, 6.2832); g.fill();
      });
      /* 아치 상인방 */
      g.fillStyle = '#e2d2a8'; g.beginPath();
      g.moveTo(bx, by + h * 0.30); g.lineTo(bx + w, by + h * 0.30); g.lineTo(bx + w, by + h * 0.15);
      g.quadraticCurveTo(bx + w / 2, by - h * 0.03, bx, by + h * 0.15); g.closePath(); g.fill();
      g.strokeStyle = '#8a7f66'; g.lineWidth = 3; g.stroke();
      /* 교차 검 + 방패 문양 */
      g.fillStyle = '#5a4a30'; g.beginPath(); g.arc(bx + w / 2, by + h * 0.205, 17, 0, 6.2832); g.fill();
      g.fillStyle = '#e0a83a'; g.beginPath(); g.arc(bx + w / 2, by + h * 0.205, 10, 0, 6.2832); g.fill();
      g.strokeStyle = '#fff3c4'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(bx + w / 2 - 7, by + h * 0.205 - 5); g.lineTo(bx + w / 2 + 7, by + h * 0.205 + 5); g.moveTo(bx + w / 2 + 7, by + h * 0.205 - 5); g.lineTo(bx + w / 2 - 7, by + h * 0.205 + 5); g.stroke();
      plaque(g, o.label || '훈련장 관문', bx + w / 2, by + h * 0.06, 14);
    } else {
      /* 정문 (잠긴 철문) */
      g.fillStyle = '#3a3f46'; g.fillRect(bx + 40, by + h * 0.36, w - 80, h * 0.64);
      g.strokeStyle = '#5d646d'; g.lineWidth = 3;
      for (var i = 0; i <= 8; i++) { var x = bx + 44 + (w - 88) * i / 8; g.beginPath(); g.moveTo(x, by + h * 0.36); g.lineTo(x, by + h); g.stroke(); }
      g.beginPath(); g.moveTo(bx + 40, by + h * 0.36); g.lineTo(bx + w - 40, by + h * 0.36); g.stroke();
      g.fillStyle = '#b8ad96'; rr(g, bx, by + h * 0.22, 40, h * 0.78, 5); g.fill();
      g.fillStyle = '#9c9078'; g.fillRect(bx + 28, by + h * 0.22, 12, h * 0.78);
      rr(g, bx + w - 40, by + h * 0.22, 40, h * 0.78, 5); g.fillStyle = '#b8ad96'; g.fill();
      g.fillStyle = '#9c9078'; g.fillRect(bx + w - 12, by + h * 0.22, 12, h * 0.78);
      g.fillStyle = '#ffe08a'; rr(g, bx + w / 2 - 14, by + h * 0.54, 28, 24, 5); g.fill();
      g.strokeStyle = '#ffe08a'; g.lineWidth = 4; g.beginPath(); g.arc(bx + w / 2, by + h * 0.54, 9, Math.PI, 0); g.stroke();
      plaque(g, o.label || '정문', bx + w / 2, by + h * 0.16, 14);
    }
  }
  function phWall(g, o, bx, by, w, h) {
    if (o.assetKey === 'hedge') {
      g.fillStyle = '#5d8f4a';
      for (var i = 0; i < 4; i++) { g.beginPath(); g.arc(bx + w * (0.14 + i * 0.24), by + h * 0.52, h * 0.42, 0, 6.2832); g.fill(); }
      g.fillStyle = '#6fa458';
      for (var j = 0; j < 3; j++) { g.beginPath(); g.arc(bx + w * (0.26 + j * 0.24), by + h * 0.42, h * 0.27, 0, 6.2832); g.fill(); }
      g.fillStyle = '#8a5f33';
      [0.06, 0.5, 0.94].forEach(function (fx) { g.fillRect(bx + w * fx - 4, by + h * 0.55, 8, h * 0.45); });
      g.fillRect(bx, by + h * 0.68, w, 5); g.fillRect(bx, by + h * 0.86, w, 5);
      return;
    }
    if (o.assetKey === 'wall_end') {
      g.fillStyle = '#cdbf9d'; rr(g, bx + w * 0.16, by + h * 0.30, w * 0.68, h * 0.70, 4); g.fill();
      g.fillStyle = '#e6dab9'; rr(g, bx + w * 0.08, by + h * 0.16, w * 0.84, h * 0.18, 4); g.fill();
      g.strokeStyle = '#9b8f72'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + w * 0.16, by + h * 0.56); g.lineTo(bx + w * 0.84, by + h * 0.56); g.stroke();
      return;
    }
    g.fillStyle = '#cdbf9d'; rr(g, bx, by + h * 0.42, w, h * 0.58, 4); g.fill();
    g.fillStyle = '#e6dab9'; g.fillRect(bx, by + h * 0.36, w, h * 0.12);
    g.strokeStyle = '#9b8f72'; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(bx, by + h * 0.66); g.lineTo(bx + w, by + h * 0.66);
    g.moveTo(bx + w * 0.5, by + h * 0.48); g.lineTo(bx + w * 0.5, by + h * 0.66);
    g.moveTo(bx + w * 0.25, by + h * 0.66); g.lineTo(bx + w * 0.25, by + h);
    g.moveTo(bx + w * 0.75, by + h * 0.66); g.lineTo(bx + w * 0.75, by + h);
    g.stroke();
    if (o.assetKey === 'wall_a') {
      g.strokeStyle = '#4a4f58'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(bx, by + h * 0.34); g.lineTo(bx + w, by + h * 0.34); g.stroke();
      g.lineWidth = 2.5;
      for (var k = 0; k <= 8; k++) { var x = bx + w * k / 8; g.beginPath(); g.moveTo(x, by + h * 0.13); g.lineTo(x, by + h * 0.36); g.stroke(); }
      g.beginPath(); g.moveTo(bx, by + h * 0.15); g.lineTo(bx + w, by + h * 0.15); g.stroke();
    }
  }
  function phTree(g, o, bx, by, w, h) {
    var pine = o.assetKey === 'tree_pine';
    g.fillStyle = pine ? '#5c4026' : '#7a5a34';
    g.fillRect(bx + w * 0.44, by + h * 0.68, w * 0.12, h * 0.32);
    g.fillStyle = pine ? '#4a331e' : '#5d4326';
    g.fillRect(bx + w * 0.50, by + h * 0.68, w * 0.06, h * 0.32);
    if (pine) {
      var col = ['#3d7350', '#356647', '#468260', '#3d7350'];
      for (var i = 0; i < 4; i++) {
        var ty = by + h * (0.02 + i * 0.16), bw = w * (0.18 + i * 0.10);
        g.fillStyle = col[i];
        g.beginPath(); g.moveTo(bx + w * 0.5, ty); g.lineTo(bx + w * 0.5 - bw, ty + h * 0.24); g.lineTo(bx + w * 0.5 + bw, ty + h * 0.24); g.closePath(); g.fill();
      }
    } else {
      g.fillStyle = '#4f8a4a';
      g.beginPath(); g.arc(bx + w * 0.34, by + h * 0.42, w * 0.28, 0, 6.2832); g.arc(bx + w * 0.64, by + h * 0.40, w * 0.26, 0, 6.2832); g.arc(bx + w * 0.50, by + h * 0.26, w * 0.30, 0, 6.2832); g.fill();
      g.fillStyle = '#5f9c55';
      g.beginPath(); g.arc(bx + w * 0.40, by + h * 0.34, w * 0.20, 0, 6.2832); g.arc(bx + w * 0.56, by + h * 0.24, w * 0.19, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(160,210,130,.55)';
      g.beginPath(); g.arc(bx + w * 0.42, by + h * 0.22, w * 0.10, 0, 6.2832); g.fill();
    }
  }
  function phProp(g, o, bx, by, w, h) {
    switch (o.assetKey) {
      case 'fountain': {
        g.fillStyle = '#bdb39c'; ell(g, bx + w * 0.5, by + h * 0.74, w * 0.48, h * 0.24); g.fill();
        g.fillStyle = '#d8cfb8'; ell(g, bx + w * 0.5, by + h * 0.70, w * 0.48, h * 0.24); g.fill();
        g.fillStyle = '#57a6de'; ell(g, bx + w * 0.5, by + h * 0.70, w * 0.38, h * 0.17); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; ell(g, bx + w * 0.42, by + h * 0.66, w * 0.14, h * 0.03); g.fill();
        g.fillStyle = '#cfc6b2'; g.fillRect(bx + w * 0.44, by + h * 0.28, w * 0.12, h * 0.44);
        g.fillStyle = '#d8cfb8'; ell(g, bx + w * 0.5, by + h * 0.30, w * 0.20, h * 0.07); g.fill();
        g.fillStyle = '#7fc0ea'; ell(g, bx + w * 0.5, by + h * 0.29, w * 0.15, h * 0.04); g.fill();
        g.strokeStyle = 'rgba(190,230,255,.85)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(bx + w * 0.5, by + h * 0.26); g.quadraticCurveTo(bx + w * 0.36, by + h * 0.20, bx + w * 0.34, by + h * 0.56); g.stroke();
        g.beginPath(); g.moveTo(bx + w * 0.5, by + h * 0.26); g.quadraticCurveTo(bx + w * 0.64, by + h * 0.20, bx + w * 0.66, by + h * 0.56); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.8)'; ell(g, bx + w * 0.5, by + h * 0.13, w * 0.025, h * 0.05); g.fill();
        break;
      }
      case 'lamp_post': {
        g.fillStyle = 'rgba(255,224,138,.22)'; g.beginPath(); g.arc(bx + w * 0.5, by + h * 0.17, w * 0.75, 0, 6.2832); g.fill();
        g.fillStyle = '#33343a'; g.fillRect(bx + w * 0.42, by + h * 0.22, w * 0.16, h * 0.78);
        g.fillStyle = '#4a4c54'; g.fillRect(bx + w * 0.26, by + h * 0.94, w * 0.48, h * 0.06);
        g.fillStyle = '#ffe08a'; rr(g, bx + w * 0.22, by + h * 0.07, w * 0.56, h * 0.19, 4); g.fill();
        g.fillStyle = '#3a3a40'; g.beginPath(); g.moveTo(bx + w * 0.14, by + h * 0.09); g.lineTo(bx + w * 0.5, by); g.lineTo(bx + w * 0.86, by + h * 0.09); g.closePath(); g.fill();
        break;
      }
      case 'bench': {
        g.fillStyle = '#7a5330'; rr(g, bx + w * 0.04, by + h * 0.14, w * 0.92, h * 0.30, 4); g.fill();
        g.fillStyle = '#9a6a3a'; rr(g, bx + w * 0.02, by + h * 0.46, w * 0.96, h * 0.26, 4); g.fill();
        g.fillStyle = '#4a3a2c'; g.fillRect(bx + w * 0.08, by + h * 0.72, w * 0.08, h * 0.28); g.fillRect(bx + w * 0.84, by + h * 0.72, w * 0.08, h * 0.28);
        break;
      }
      case 'flowerbed_a': case 'flowerbed_b': {
        g.fillStyle = '#cbbf9f'; rr(g, bx, by + h * 0.30, w, h * 0.70, h * 0.3); g.fill();
        g.fillStyle = '#6e5238'; rr(g, bx + w * 0.06, by + h * 0.42, w * 0.88, h * 0.46, h * 0.22); g.fill();
        var cols = o.assetKey === 'flowerbed_a' ? ['#fff7d6', '#ffe08a', '#d9c9f0'] : ['#ffb463', '#fff7d6', '#ff9a5c'];
        for (var i = 0; i < 14; i++) {
          var fx = bx + w * (0.12 + ((i * 37) % 76) / 100), fy = by + h * (0.50 + ((i * 53) % 28) / 100);
          g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(fx, fy, Math.max(3, h * 0.06), 0, 6.2832); g.fill();
        }
        break;
      }
      case 'bush_round': case 'bush_flower': {
        g.fillStyle = '#4d8042'; g.beginPath(); g.arc(bx + w * 0.30, by + h * 0.62, h * 0.36, 0, 6.2832); g.arc(bx + w * 0.70, by + h * 0.62, h * 0.36, 0, 6.2832); g.arc(bx + w * 0.5, by + h * 0.44, h * 0.42, 0, 6.2832); g.fill();
        g.fillStyle = '#5e9a50'; g.beginPath(); g.arc(bx + w * 0.42, by + h * 0.46, h * 0.26, 0, 6.2832); g.arc(bx + w * 0.6, by + h * 0.38, h * 0.20, 0, 6.2832); g.fill();
        if (o.assetKey === 'bush_flower') {
          g.fillStyle = '#f2e9fb';
          [[0.32, 0.44], [0.56, 0.36], [0.70, 0.58], [0.44, 0.64]].forEach(function (p) { g.beginPath(); g.arc(bx + w * p[0], by + h * p[1], Math.max(3, h * 0.055), 0, 6.2832); g.fill(); });
        }
        break;
      }
      case 'brazier': {
        g.fillStyle = '#6b5a3a'; g.fillRect(bx + w * 0.3, by + h * 0.62, w * 0.4, h * 0.38);
        g.fillStyle = '#b8862f'; ell(g, bx + w * 0.5, by + h * 0.58, w * 0.46, h * 0.12); g.fill();
        g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(bx + w * 0.5, by + h * 0.08); g.quadraticCurveTo(bx + w * 0.84, by + h * 0.42, bx + w * 0.5, by + h * 0.54); g.quadraticCurveTo(bx + w * 0.16, by + h * 0.42, bx + w * 0.5, by + h * 0.08); g.fill();
        g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(bx + w * 0.5, by + h * 0.26); g.quadraticCurveTo(bx + w * 0.68, by + h * 0.44, bx + w * 0.5, by + h * 0.52); g.quadraticCurveTo(bx + w * 0.32, by + h * 0.44, bx + w * 0.5, by + h * 0.26); g.fill();
        break;
      }
      case 'target': {
        g.fillStyle = '#8a623a'; g.fillRect(bx + w * 0.42, by + h * 0.52, w * 0.16, h * 0.48); g.fillRect(bx + w * 0.16, by + h * 0.90, w * 0.68, h * 0.06);
        var cx0 = bx + w * 0.5, cy0 = by + h * 0.36, R = Math.min(w * 0.42, h * 0.30);
        g.fillStyle = '#e0c078'; g.beginPath(); g.arc(cx0, cy0, R, 0, 6.2832); g.fill();
        g.fillStyle = '#c23b2a'; g.beginPath(); g.arc(cx0, cy0, R * 0.72, 0, 6.2832); g.fill();
        g.fillStyle = '#f4ead4'; g.beginPath(); g.arc(cx0, cy0, R * 0.46, 0, 6.2832); g.fill();
        g.fillStyle = '#c23b2a'; g.beginPath(); g.arc(cx0, cy0, R * 0.2, 0, 6.2832); g.fill();
        break;
      }
      case 'dummy': {
        g.fillStyle = '#8a5f33'; g.fillRect(bx + w * 0.42, by + h * 0.16, w * 0.16, h * 0.84);
        g.fillStyle = '#d9c08a'; rr(g, bx + w * 0.18, by + h * 0.38, w * 0.64, h * 0.32, 10); g.fill();
        g.fillStyle = '#8a5f33'; g.fillRect(bx + w * 0.04, by + h * 0.46, w * 0.92, h * 0.07);
        g.fillStyle = '#e2cc98'; g.beginPath(); g.arc(bx + w * 0.5, by + h * 0.18, w * 0.22, 0, 6.2832); g.fill();
        break;
      }
      case 'weapon_rack': {
        g.fillStyle = '#7a5a36'; g.fillRect(bx + w * 0.08, by + h * 0.30, w * 0.06, h * 0.70); g.fillRect(bx + w * 0.86, by + h * 0.30, w * 0.06, h * 0.70);
        g.fillRect(bx + w * 0.04, by + h * 0.32, w * 0.92, h * 0.07); g.fillRect(bx + w * 0.04, by + h * 0.78, w * 0.92, h * 0.07);
        g.strokeStyle = '#c9d2dc'; g.lineWidth = 5;
        [0.30, 0.44, 0.58].forEach(function (fx) { g.beginPath(); g.moveTo(bx + w * fx - 6, by + h * 0.02); g.lineTo(bx + w * fx + 6, by + h * 0.66); g.stroke(); });
        g.fillStyle = '#9a6a3a'; g.beginPath(); g.arc(bx + w * 0.76, by + h * 0.50, w * 0.13, 0, 6.2832); g.fill();
        g.fillStyle = '#d8b05a'; g.beginPath(); g.arc(bx + w * 0.76, by + h * 0.50, w * 0.05, 0, 6.2832); g.fill();
        break;
      }
      case 'crates': {
        g.fillStyle = '#b08152'; rr(g, bx + w * 0.06, by + h * 0.40, w * 0.46, h * 0.60, 4); g.fill();
        g.fillStyle = '#c29262'; rr(g, bx + w * 0.46, by + h * 0.52, w * 0.48, h * 0.48, 4); g.fill();
        g.strokeStyle = '#6b4a2c'; g.lineWidth = 3;
        g.strokeRect(bx + w * 0.06, by + h * 0.40, w * 0.46, h * 0.60); g.strokeRect(bx + w * 0.46, by + h * 0.52, w * 0.48, h * 0.48);
        g.beginPath(); g.moveTo(bx + w * 0.08, by + h * 0.42); g.lineTo(bx + w * 0.50, by + h * 0.98); g.moveTo(bx + w * 0.50, by + h * 0.42); g.lineTo(bx + w * 0.08, by + h * 0.98); g.stroke();
        g.fillStyle = '#8a623a'; ell(g, bx + w * 0.36, by + h * 0.22, w * 0.20, h * 0.14); g.fill();
        g.fillStyle = '#a47848'; rr(g, bx + w * 0.16, by + h * 0.14, w * 0.40, h * 0.18, 6); g.fill();
        break;
      }
      case 'rocks': {
        g.fillStyle = '#7f837e'; ell(g, bx + w * 0.32, by + h * 0.62, w * 0.26, h * 0.34); g.fill();
        g.fillStyle = '#979b95'; ell(g, bx + w * 0.64, by + h * 0.70, w * 0.30, h * 0.28); g.fill();
        g.fillStyle = '#8c908a'; ell(g, bx + w * 0.52, by + h * 0.46, w * 0.18, h * 0.22); g.fill();
        g.fillStyle = 'rgba(111,154,88,.8)'; ell(g, bx + w * 0.28, by + h * 0.44, w * 0.14, h * 0.10); g.fill();
        break;
      }
      case 'garden_board': {
        g.fillStyle = '#6b4a2c'; g.fillRect(bx + w * 0.14, by + h * 0.40, w * 0.08, h * 0.60); g.fillRect(bx + w * 0.78, by + h * 0.40, w * 0.08, h * 0.60);
        g.fillStyle = '#7a5a36'; rr(g, bx + w * 0.04, by + h * 0.08, w * 0.92, h * 0.54, 6); g.fill();
        g.fillStyle = '#e8d8a8'; rr(g, bx + w * 0.10, by + h * 0.14, w * 0.80, h * 0.42, 4); g.fill();
        g.fillStyle = '#6fb6ff'; g.fillRect(bx + w * 0.16, by + h * 0.20, w * 0.20, h * 0.14);
        g.fillStyle = '#ff7a5c'; g.fillRect(bx + w * 0.40, by + h * 0.20, w * 0.20, h * 0.14);
        g.fillStyle = '#a6d36a'; g.fillRect(bx + w * 0.64, by + h * 0.20, w * 0.20, h * 0.14);
        g.fillStyle = '#b89365'; g.fillRect(bx + w * 0.16, by + h * 0.40, w * 0.68, h * 0.10);
        break;
      }
    }
  }
  function drawPlaceholder(o, bx, by, w, h) {
    DC++;
    if (o.kind === 'building') {
      if (o.assetKey === 'main_hall') phMainHall(ctx, o, bx, by, w, h);
      else if (o.assetKey === 'train_gate' || o.assetKey === 'south_gate') phGate(ctx, o, bx, by, w, h);
      else phDorm(ctx, o, bx, by, w, h);
    } else if (o.kind === 'wall') phWall(ctx, o, bx, by, w, h);
    else if (o.kind === 'tree') phTree(ctx, o, bx, by, w, h);
    else phProp(ctx, o, bx, by, w, h);
  }

  /* ---------------------------------------------------------------- 캐릭터 (지휘관 ⑥ 6프레임 걷기 · NPC) */
  function drawChar(key, x, y, imgKey, flip, bob, stepT, durMs) {
    var c = CHAR[key]; if (!c) return;
    var def = c.def, is112 = def.size === 112, size = is112 ? CMD44_SIZE : PLR.height;   /* v44 지휘관 96px 셀(키 85.7px) · 교직원 88px 유지 */
    ctx.save();
    /* 접지 그림자 (v44 강화) */
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, size * 0.25, size * 0.072, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(x + 2, y + 2, size * 0.36, size * 0.10, 0, 0, 6.2832); ctx.fill();
    var Wd = def.walk, st = Wd && c.walk ? c.walk[imgKey] : null;
    if (stepT != null && st && st.complete && st.naturalWidth) {
      var n = Wd.n || 6, fw = Wd.frameW || 192, dur = (durMs || Wd.dur || 108) / 1000;
      var fi = ((Math.floor(stepT / dur) % n) + n) % n;
      ctx.translate(x, y + (bob || 0));
      if (flip) ctx.scale(-1, 1);
      var topS = -(Wd.feet || 185) / fw * size;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(st, fi * fw, 0, fw, fw, -size / 2, topS, size, size); DC++;
      ctx.restore(); return;
    }
    var im = c.img[imgKey] || c.img.sw || c.img.ne;
    if (im && im.complete && im.naturalWidth) {
      ctx.translate(x, y + (bob || 0));
      if (flip) ctx.scale(-1, 1);
      var top = is112 ? -(def.feet || 108) / 112 * size : -(def.feet || 493) * (size / 512);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, -size / 2, top, size, size); DC++;
    }
    ctx.restore();
  }
  /* 영웅 40명 도트(아틀라스 112×112 셀 · SW=앞모습 / NE=뒷모습)
     v44: 배회 이동 중에는 C안 8F 리깅 걷기 아틀라스(RIG · 112×112×8프레임 · 70ms/컷 기준 · 속도 연동)를 재생,
     정지(Idle) 시에는 기존 정지 도트 + 숨쉬기. 리깅 없는 영웅(RIG_FB)은 기존 2컷 바운스+기울기 폴백. */
  function drawHero(g, h, now) {
    if (!ATLAS.complete || !ATLAS.naturalWidth) return;
    g.save();
    /* 접지 그림자 (v44 강화) */
    g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(h.x, h.y + 1, 21, 6.6, 0, 0, 6.2832); g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(h.x + 2, h.y + 2, 29, 9, 0, 0, 6.2832); g.fill();
    var view = h.dir === 'NE' ? 'ne' : 'sw';
    var SZ = 96;
    var rigRow = h.rigRow != null ? h.rigRow + (view === 'ne' ? 1 : 0) : -1;
    if (h.moving && rigRow >= 0 && !RIG_FB[h.rigIdx] && RIG.complete && RIG.naturalWidth) {
      var dur = clamp(70 * 72 / (h.speed || 72), 54, 100) / 1000;      /* 느린 영웅은 컷을 조금 길게 */
      var fi = ((Math.floor(h.animT / dur) % RIG_FRAMES) + RIG_FRAMES) % RIG_FRAMES;
      g.translate(h.x, h.y);
      if (h.flip) g.scale(-1, 1);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(RIG, fi * RIG_CELL, rigRow * RIG_CELL, RIG_CELL, RIG_CELL, -SZ / 2, -SZ * (108 / 112), SZ, SZ);
      g.restore(); DC++; return;
    }
    var step = h.moving ? Math.sin(h.animT * Math.PI / 0.15) : 0;
    var bob = h.moving ? -Math.abs(step) * 3.0 : Math.sin(now / 700 + h.phase) * 0.8;
    var c = h.cells[view] || h.cells.sw;
    g.translate(h.x, h.y + bob);
    if (h.flip) g.scale(-1, 1);
    if (h.moving) g.rotate(step * 0.045);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(ATLAS, c.col * ATLAS_CELL, c.row * ATLAS_CELL, ATLAS_CELL, ATLAS_CELL, -SZ / 2, -SZ * (108.06 / 112), SZ, SZ);
    g.restore();
    DC++;
  }
  function drawHeroName(h, active) {
    ctx.save();
    ctx.font = (active ? '900 12.5px' : '800 11.5px') + ' system-ui,sans-serif';
    var w = ctx.measureText(h.name).width + 16;
    rr(ctx, h.x - w / 2, h.y - 108, w, 18, 9);
    ctx.fillStyle = active ? 'rgba(66,42,10,.95)' : 'rgba(14,12,10,.70)'; ctx.fill();
    ctx.lineWidth = active ? 2 : 1.2; ctx.strokeStyle = active ? '#ffe58f' : (h.color || '#c9a85a'); ctx.stroke();
    ctx.fillStyle = '#fff0cc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(h.name, h.x, h.y - 98);
    ctx.restore();
  }
  function wrapBubbleLines(g, text, maxW) {
    var out = [], cur = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (g.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch === ' ' ? '' : ch; }
      else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  function drawSpeechBubble(cx, bottomY, text, accent) {
    if (!text) return;
    ctx.save();
    ctx.font = '800 13px system-ui,sans-serif';
    var lines = wrapBubbleLines(ctx, String(text), 226);
    if (lines.length > 4) { lines = lines.slice(0, 4); lines[3] = lines[3].slice(0, -1) + '…'; }
    var lh = 18, tw = 0, i;
    for (i = 0; i < lines.length; i++) tw = Math.max(tw, ctx.measureText(lines[i]).width);
    var w = tw + 26, h = lines.length * lh + 16;
    var x = cx - w / 2, y = bottomY - h;
    if (y < S.cam.y + 6) y = S.cam.y + 6;
    if (x < S.cam.x + 6) x = S.cam.x + 6;
    if (x + w > S.cam.x + S.visW - 6) x = S.cam.x + S.visW - 6 - w;
    var bx = clamp(cx, x + 16, x + w - 16);
    rr(ctx, x, y, w, h, 10); ctx.fillStyle = 'rgba(16,12,8,.94)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = accent || '#f5d57a'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx - 8, y + h - 1); ctx.lineTo(bx, y + h + 11); ctx.lineTo(bx + 8, y + h - 1); ctx.closePath();
    ctx.fillStyle = 'rgba(16,12,8,.94)'; ctx.fill();
    ctx.strokeStyle = accent || '#f5d57a'; ctx.beginPath(); ctx.moveTo(bx - 8, y + h); ctx.lineTo(bx, y + h + 11); ctx.lineTo(bx + 8, y + h); ctx.stroke();
    ctx.fillStyle = '#fff2cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (i = 0; i < lines.length; i++) ctx.fillText(lines[i], x + w / 2, y + 9 + i * lh);
    ctx.restore();
    DC += 2;
  }
  function drawStudent(g, s) {
    var x = s.x, y = s.y;
    g.save();
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x, y + 1, 20, 6.5, 0, 0, 6.2832); g.fill();
    var bob = s.moving ? Math.sin((s.walkT || 0) * Math.PI / 0.13) * 2 : 0;
    var flip = s.dir === 'SE';
    g.translate(x, y + bob);
    if (flip) g.scale(-1, 1);
    g.fillStyle = '#3a3340'; g.fillRect(-8, -14, 6, 14); g.fillRect(2, -14, 6, 14);
    g.fillStyle = s.color; rr(g, -12, -48, 24, 36, 9); g.fill();
    g.fillStyle = 'rgba(0,0,0,.16)'; rr(g, -12, -26, 24, 12, 6); g.fill();
    g.fillStyle = '#f0c9a2'; g.beginPath(); g.arc(0, -58, 11, 0, 6.2832); g.fill();
    g.fillStyle = s.hair; g.beginPath(); g.arc(0, -61, 11, Math.PI, 0); g.fill();
    g.restore();
    DC++;
  }
  function drawPillLabel(text, x, y, color) {
    ctx.save();
    ctx.font = '900 16px system-ui,sans-serif';
    var w = ctx.measureText(text).width + 24;
    rr(ctx, x - w / 2, y - 26, w, 27, 13);
    ctx.fillStyle = 'rgba(14,11,8,.84)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color || '#f5d57a'; ctx.stroke();
    ctx.fillStyle = '#fff2cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 12);
    ctx.restore();
  }
  function drawNameTag(name, x, y, active) {
    ctx.save();
    ctx.font = '800 14px system-ui,sans-serif';
    var w = ctx.measureText(name).width + 22;
    rr(ctx, x - w / 2, y - 22, w, 22, 11);
    ctx.fillStyle = active ? 'rgba(66,42,10,.95)' : 'rgba(14,12,10,.8)'; ctx.fill();
    ctx.lineWidth = active ? 2 : 1.5; ctx.strokeStyle = active ? '#ffe58f' : 'rgba(201,168,90,.75)'; ctx.stroke();
    ctx.fillStyle = '#fff0cc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, x, y - 11);
    ctx.restore();
  }
  function drawHintBadge(text, x, y) {
    ctx.save();
    ctx.font = '900 14px system-ui,sans-serif';
    var w = ctx.measureText(text).width + 22;
    rr(ctx, x - w / 2, y - 26, w, 25, 12);
    ctx.fillStyle = 'rgba(40,28,8,.94)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffe58f'; ctx.stroke();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 13);
    ctx.restore();
  }
  function drawPortalRing(p, now) {
    var pulse = 0.72 + 0.28 * Math.sin(now / 1000 * Math.PI * 2 / 1.2);
    var a = pulse;
    var col = p.locked ? '#c2b393' : (p.color || '#ffd36b');
    ctx.save();
    ctx.globalAlpha = a * 0.55; ctx.strokeStyle = '#120d08'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 6.2832); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 6.2832); ctx.stroke();
    ctx.globalAlpha = a * 0.22; ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx - 2, p.ry - 1, 0, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = a * 0.9; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * 0.58, p.ry * 0.58, 0, 0, 6.2832); ctx.stroke();
    if (!p.locked) {
      ctx.globalAlpha = a; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 10); ctx.lineTo(p.x - 9, p.y + 2); ctx.lineTo(p.x + 9, p.y + 2); ctx.closePath(); ctx.fill();
    }
    var dw = S.dwell[p.id] || 0;
    if (dw > 0 && !p.locked) {
      var k = Math.min(1, dw / PRULE.dwell);
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx * 0.9, p.ry * 0.9, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    }
    ctx.restore();
    drawPillLabel((p.locked ? '🔒 ' : '') + p.label, p.x, p.y - p.ry - 14, col);
    DC += 2;
  }

  /* ---------------------------------------------------------------- 입력 */
  var ptr = null;
  function localXY(e) { var r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function mmRect() {
    if (S.compact) return { x: 15, y: 44, w: 114, h: 71 };
    return { x: 15, y: 44, w: 160, h: 100 };
  }
  function inMinimap(lx, ly) {
    var r = mmRect();
    return lx >= r.x - 6 && lx <= r.x + r.w + 6 && ly >= r.y - 6 && ly <= r.y + r.h + 26;
  }
  function showJoy(x, y, kx, ky) {
    joyEl.style.display = 'block'; joyEl.style.left = x + 'px'; joyEl.style.top = y + 'px';
    joyEl.firstElementChild.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
  }
  function hideJoy() { joyEl.style.display = 'none'; }
  canvas.addEventListener('pointerdown', function (e) {
    if (!S.open || S.modal || S.bigMap || S.transitioning) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
    var p = localXY(e);
    ptr = { id: e.pointerId, sx: p[0], sy: p[1], mode: inMinimap(p[0], p[1]) ? 'minimap' : 'pending' };
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (ptr.mode === 'minimap') return;
    var p = localXY(e); var dx = p[0] - ptr.sx, dy = p[1] - ptr.sy, d = Math.hypot(dx, dy);
    if (ptr.mode === 'pending' && d > 12) { ptr.mode = 'joy'; S.joy = { nx: 0, ny: 0 }; }
    if (ptr.mode === 'joy' && S.joy) {
      var k = 64, cl = Math.min(1, d / k);
      S.joy.nx = d ? (dx / d) * cl : 0; S.joy.ny = d ? (dy / d) * cl : 0;
      S.path = null; S.boostOn = false;
      showJoy(ptr.sx, ptr.sy, S.joy.nx * 42, S.joy.ny * 42);
    }
  });
  function endPtr(e, cancel) {
    if (!ptr || e.pointerId !== ptr.id) return;
    var p = ptr; ptr = null;
    if (p.mode === 'minimap') { if (!cancel) { var q = localXY(e); if (Math.hypot(q[0] - p.sx, q[1] - p.sy) <= 16) openBigMap(); } return; }
    if (p.mode === 'joy') { S.joy = null; hideJoy(); return; }
    if (cancel) return;
    var l = localXY(e);
    if (Math.hypot(l[0] - p.sx, l[1] - p.sy) > 14) return;
    onTap(l[0], l[1]);
  }
  canvas.addEventListener('pointerup', function (e) { endPtr(e, false); });
  canvas.addEventListener('pointercancel', function (e) { endPtr(e, true); });

  function onTap(lx, ly) {
    if (S.modal || S.bigMap || S.transitioning) return;
    if (HDR && HDR.active) {                    /* HD-2D: 화면 좌표 → 월드 좌표는 렌더러의 pick(화면x, 화면y) */
      var hp = HDR.pick(lx, ly);
      if (hp) { onTapWorld(hp.x, hp.y); return; }
    }
    var wx = S.cam.x + lx / S.zoom, wy = S.cam.y + ly / S.zoom;
    onTapWorld(wx, wy);
  }
  function onTapWorld(wx, wy) {
    /* 0) 대화 중이면: 같은 상대를 또 탭하면 다음 대사, 다른 곳을 탭하면 닫기 */
    if (S.talk) {
      var tr = S.talk.ref;
      if (Math.abs(wx - tr.x) <= 46 && wy > tr.y - 118 && wy <= tr.y + 26) { nextTalkLine(); return; }
      closeTalk();
    }
    /* 1) 포탈 링을 먼저 본다 — 링 위를 탭하면 문이 우선(영웅이 링 앞에 서 있어도 문이 열림) */
    /* 포탈 링 탭 → 링 중심까지 걸어 들어가 발동 */
    for (var pi = 0; pi < PORTALS.length; pi++) {
      var p = PORTALS[pi];
      if (portalNorm(p, wx, wy) <= 2.0) {
        var res = findPath(S.px, S.py, p.x, p.y, p.id);
        if (res) {
          S.path = res.pts.slice(1); S.stuck = 0; S.boostOn = false; S.boostT = 0;
          S.pathLen = res.len; S.pendingTalk = null;
          S.tapRing = { x: p.x, y: p.y, t0: performance.now() };
          return;
        }
      }
    }
    /* 2) 배회 영웅을 직접 탭 → 가까우면 바로 대화, 멀면 그 앞까지 걸어가 말 걸기 */
    var hi = null, i;
    for (i = 0; i < S.heroes.length; i++) {
      var h = S.heroes[i];
      if (Math.abs(wx - h.x) <= 26 && wy >= h.y - 94 && wy <= h.y + 10) { hi = h; break; }
    }
    if (!hi) {
      for (i = 0; i < NPCS.length; i++) {
        var nn = NPCS[i];
        if (Math.abs(wx - nn.x) <= 30 && wy >= nn.y - 104 && wy <= nn.y + 10) { hi = { _npc: true, ref: nn }; break; }
      }
    }
    if (hi) {
      if (hi._npc) {
        var nic = hi.ref, dn = Math.hypot(S.px - nic.x, S.py - nic.y);
        if (dn <= (nic.interactR || 76) - 8) { doInteract(makeNear('npc', nic)); return; }
        walkToTalk('npc', nic, (nic.interactR || 76) - 14);
        return;
      }
      var dh = Math.hypot(S.px - hi.x, S.py - hi.y);
      if (dh <= 72) { doInteract(makeNear('hero', hi)); return; }
      walkToTalk('hero', hi, 56);
      return;
    }
    /* 2b) 둘러보기 NPC(가까이 있을 때) 탭 */
    if (S.near && S.near.kind === 'npc') {
      var n0 = S.near.ref;
      if (Math.abs(wx - n0.x) <= 60 && wy > n0.y - 118 && wy <= n0.y + 26) { doInteract(S.near); return; }
    }
    /* 3) 일반 바닥 탭 → A* */
    var r2 = findPath(S.px, S.py, wx, wy, null);
    if (!r2) { toast('거기까지는 갈 수 없어요'); return; }
    S.path = r2.pts.slice(1); S.stuck = 0; S.pendingTalk = null;
    S.boostOn = r2.len > PLR.boostDist; S.boostT = 0; S.pathLen = r2.len;
    S.tapRing = { x: r2.pts[r2.pts.length - 1].x, y: r2.pts[r2.pts.length - 1].y, t0: performance.now() };
  }
  function walkToTalk(kind, target, rad) {
    var goal = null;
    for (var t = 0; t < 16; t++) {
      var a = t * Math.PI / 8, rr0 = rad - (t % 3) * 6;
      var gx = target.x + Math.cos(a) * rr0, gy = target.y + Math.sin(a) * rr0 * 0.7;
      if (canStand(gx, gy)) { goal = { x: gx, y: gy }; break; }
    }
    if (!goal) return false;
    var res = findPath(S.px, S.py, goal.x, goal.y, null);
    if (!res) return false;
    S.path = res.pts.slice(1); S.stuck = 0; S.boostOn = false; S.boostT = 0; S.pathLen = res.len;
    S.pendingTalk = { kind: kind, ref: target, ax: target.x, ay: target.y, tries: 0 };
    S.tapRing = { x: goal.x, y: goal.y, t0: performance.now() };
    return true;
  }

  window.addEventListener('keydown', function (e) {
    if (!S.open) return;
    var tag = (e.target && e.target.tagName) || '';
    if (/input|textarea|select/i.test(tag)) return;
    var k = e.key;
    if (k === 'Escape') {
      if (S.bigMap) { closeBigMap(); e.preventDefault(); }
      else if (S.talk) { closeTalk(); e.preventDefault(); }
      else if (S.modal) { closeModal(); e.preventDefault(); }
      return;
    }
    if (S.talk) {
      if (k === 'e' || k === 'E' || k === 'Enter' || k === ' ') { e.preventDefault(); nextTalkLine(); }
      return;
    }
    if (S.modal || S.bigMap) return;
    if (k === 'F3') { window.__V43_DEBUG = !isDebug(); e.preventDefault(); return; }
    if (k === 'w' || k === 'W' || k === 'ArrowUp') { S.keys.up = true; S.path = null; S.pendingTalk = null; e.preventDefault(); }
    else if (k === 's' || k === 'S' || k === 'ArrowDown') { S.keys.down = true; S.path = null; S.pendingTalk = null; e.preventDefault(); }
    else if (k === 'a' || k === 'A' || k === 'ArrowLeft') { S.keys.left = true; S.path = null; S.pendingTalk = null; e.preventDefault(); }
    else if (k === 'd' || k === 'D' || k === 'ArrowRight') { S.keys.right = true; S.path = null; S.pendingTalk = null; e.preventDefault(); }
    else if (k === 'e' || k === 'E' || k === 'Enter' || k === ' ') {
      if (S.near && !S.transitioning) { e.preventDefault(); try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (_) { } doInteract(S.near); }
    }
  });
  window.addEventListener('keyup', function (e) {
    var k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') S.keys.up = false;
    else if (k === 's' || k === 'S' || k === 'ArrowDown') S.keys.down = false;
    else if (k === 'a' || k === 'A' || k === 'ArrowLeft') S.keys.left = false;
    else if (k === 'd' || k === 'D' || k === 'ArrowRight') S.keys.right = false;
  });
  window.addEventListener('blur', function () { S.keys = {}; S.joy = null; ptr = null; hideJoy(); });

  /* ---------------------------------------------------------------- 모달 · 대화 · 도움말 */
  function openModal(kind, html, text, id) {
    S.modal = { kind: kind, text: text || '', id: id || null };
    modalEl.innerHTML = html; modalEl.classList.add('show');
    updatePrompt();
  }
  function closeModal() { S.modal = null; modalEl.classList.remove('show'); modalEl.innerHTML = ''; updatePrompt(); }
  modalEl.addEventListener('click', function (e) {
    if (e.target === modalEl) { closeModal(); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.dataset.act;
    if (act === 'close') { closeModal(); playSfx('click'); return; }
    if (act === 'walter_training') { closeModal(); playSfx('click'); if (window.__sceneManager && window.__sceneManager.goInterior) window.__sceneManager.goInterior('training'); else toast('훈련장으로 갈 수 없어요'); return; }
    if (act === 'walter_fight') { closeModal(); playSfx('click'); if (window.__sceneManager && window.__sceneManager.toFight) window.__sceneManager.toFight(); return; }
    if (act === 'inst_lab') { closeModal(); playSfx('click'); if (window.__sceneManager && window.__sceneManager.toLab) window.__sceneManager.toLab(); return; }
    if (act === 'inst_practice') { closeModal(); playSfx('click'); if (window.__sceneManager && window.__sceneManager.toPractice) window.__sceneManager.toPractice(); return; }
    if (act === 'inst_talk') {
      var t = $id('instText');
      if (t) t.textContent = '"영웅 테스트는 40명 영웅과 16종 일반병을 모두 써 볼 수 있어요. 속성·코스트로 찾아 보드 아래쪽 아군 영역을 탭해 배치하고, 훈련 더미로 누적 피해와 DPS를 확인해 보세요.\n시나리오 복습은 깼던 스테이지를 다시 해 보는 연습이에요. 보상도 진행도도 저장 데이터도 건드리지 않으니 마음껏 실험해도 돼요."';
      playSfx('click'); return;
    }
  });

  /* ---------------------------------------------------------------- 말 걸기 · 대화(말풍선 + 하단 대화창) */
  var talkEl = $id('worldTalk');
  var talkName = talkEl.querySelector('.wtName'), talkSub = talkEl.querySelector('.wtSub'), talkText = talkEl.querySelector('.wtText');
  talkEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'talk_next') { nextTalkLine(); return; }
    if (b.dataset.act === 'talk_close') { closeTalk(); playSfx('click'); return; }
  });
  function makeNear(kind, ref) {
    if (kind === 'hero') return { kind: 'hero', id: ref.id, ref: ref, x: ref.x, y: ref.y, prompt: '\ud83d\udcac ' + ref.name + '에게 말 걸기', title: '\ud83d\udcac ' + ref.name + ' · ' + ref.attr + ' ' + ref.job, text: '' };
    return { kind: 'npc', id: ref.id, ref: ref, x: ref.x, y: ref.y, prompt: ref.prompt, title: ref.title, text: ref.text };
  }
  function heroLine(h) { return h.lines[h.lineIdx % h.lines.length]; }
  function showTalkLine() {
    var t = S.talk; if (!t) return;
    var h = t.ref, line = heroLine(h), nowMs = performance.now();
    h.say = line; h.sayUntil = nowMs + 600000; h.holdUntil = nowMs + 600000;
    talkName.textContent = '\ud83d\udcac ' + h.name;
    talkSub.textContent = h.attr + ' · ' + h.job + ' · ' + h.trait;
    talkSub.style.color = h.color || '#ffd08a';
    talkText.textContent = line;
    talkEl.classList.add('show');
  }
  function talkTo(h) {
    if (!h || !h.lines || !h.lines.length) return false;
    S.pendingTalk = null; S.path = null; S.boostOn = false; S.moving = false;
    S.talk = { kind: 'hero', ref: h, id: h.id, name: h.name };
    h.tx = null; h.ty = null; h.pause = 0;
    showTalkLine();
    faceHero(h, S.px, S.py);
    playSfx('click');
    updatePrompt();
    return true;
  }
  function nextTalkLine() {
    if (!S.talk) return false;
    var h = S.talk.ref;
    h.lineIdx = (h.lineIdx + 1) % h.lines.length;
    showTalkLine();
    playSfx('click');
    return true;
  }
  function closeTalk() {
    if (!S.talk) return false;
    var h = S.talk.ref, nowMs = performance.now();
    h.sayUntil = nowMs + 2200; h.holdUntil = nowMs + 2000;
    h.lineIdx = (h.lineIdx + 1) % h.lines.length;
    S.talk = null; talkEl.classList.remove('show');
    updatePrompt();
    return true;
  }
  function npcGreet(n) {
    var gs = n.greetings || [n.line || n.text || '']; 
    var line = gs[(n.greetIdx || 0) % gs.length];
    n.greetIdx = ((n.greetIdx || 0) + 1) % gs.length;
    n.say = line; n.sayUntil = performance.now() + 7000;
    return line;
  }
  function openWalterModal(line) {
    openModal('walter',
      '<div class="wmPanel">' +
        '<div class="wmTitle"><span>\ud83d\udcac 발터 <small style="opacity:.75;font-weight:700">교직원</small></span><button type="button" data-act="close">\u2715 닫기</button></div>' +
        '<p class="wmText">' + line + '\n\n' + (NPCS[0].text || '') + '</p>' +
        '<div class="wmBtns">' +
          '<button type="button" class="wmBtn sec" data-act="close">닫기</button>' +
          '<button type="button" class="wmBtn sec" data-act="walter_training">\ud83c\udfcb\ufe0f 훈련장으로</button>' +
          '<button type="button" class="wmBtn" data-act="walter_fight">\u2694\ufe0f 출격(전투)</button>' +
        '</div>' +
      '</div>', line, 'walter');
  }
  function openInstructorModal(line) {
    openModal('instructor',
      '<div class="wmPanel">' +
        '<div class="wmTitle"><span>\ud83d\udcac 실습교관</span><button type="button" data-act="close">\u2715 닫기</button></div>' +
        '<p class="wmText" id="instText">' + line + '</p>' +
        '<div class="wmBtns">' +
          '<button type="button" class="wmBtn sec" data-act="close">닫기</button>' +
          '<button type="button" class="wmBtn sec" data-act="inst_talk">\ud83d\udcac 대화</button>' +
          '<button type="button" class="wmBtn sec" data-act="inst_practice">\ud83d\udcd6 시나리오 복습</button>' +
          '<button type="button" class="wmBtn" data-act="inst_lab">\u2694\ufe0f 영웅 테스트</button>' +
        '</div>' +
      '</div>', line, 'instructor');
  }
  function doInteract(n) {
    if (!n) return;
    if (n.kind === 'hero') { talkTo(n.ref || n); return; }
    var who = n.ref || n;
    playSfx('click');
    var line = npcGreet(who);
    if (who.id === 'walter') openWalterModal(line);
    else if (who.id === 'instructor') openInstructorModal(line);
    else openModal(who.id,
      '<div class="wmPanel">' +
        '<div class="wmTitle"><span>' + who.title + '</span><button type="button" data-act="close">\u2715 닫기</button></div>' +
        '<p class="wmText">' + who.text + '</p>' +
        '<div class="wmBtns"><button type="button" class="wmBtn" data-act="close">닫기</button></div>' +
      '</div>', who.text, who.id);
  }
  function openHelpModal() {
    playSfx('click');
    openModal('help',
      '<div class="wmPanel">' +
        '<div class="wmTitle"><span>❓ 아카데미 캠퍼스 도움말</span><button type="button" data-act="close">✕ 닫기</button></div>' +
        '<ul class="wmHelpList">' +
          '<li><b>이동</b> — 바닥을 탭하면 경로를 찾아 걸어가고, 화면을 드래그하면 조이스틱이 나타나요. (PC: WASD / 방향키)</li>' +
          '<li><b>포탈</b> — 기숙사·훈련장 문 앞의 빛나는 링 안에 잠시 머물면 들어가요. 나올 때는 같은 문으로 나와요.</li>' +
          '<li><b>상호작용</b> — 발터·실습교관에게 가까이 가서 버튼을 누르거나 <b>E / Enter</b>.</li>' +
          '<li><b>미니맵</b> — 왼쪽 위 미니맵을 탭하면 확대 지도가 열려요.</li>' +
        '</ul>' +
        '<div class="wmBtns"><button type="button" class="wmBtn" data-act="close">닫기</button></div>' +
      '</div>', '아카데미 캠퍼스 도움말');
  }
  function openBigMap() {
    if (S.bigMap) return;
    S.bigMap = true; bigMapEl.classList.add('show');
    playSfx('click');
    renderBigMap();
    updatePrompt();
  }
  function closeBigMap() { if (!S.bigMap) return; S.bigMap = false; bigMapEl.classList.remove('show'); updatePrompt(); }
  function renderBigMap() {
    ensureMaps();
    bigCtx.clearRect(0, 0, 960, 600);
    bigCtx.imageSmoothingEnabled = true; bigCtx.imageSmoothingQuality = 'high';
    bigCtx.drawImage(BIG_BASE, 0, 0);
    var sc = 0.3;
    /* 현재 화면 사각형 */
    bigCtx.strokeStyle = 'rgba(255,255,255,.92)'; bigCtx.lineWidth = 2;
    bigCtx.strokeRect(S.cam.x * sc, S.cam.y * sc, S.visW * sc, S.visH * sc);
    /* 포탈 핀 (벡터) — 잠금 포탈은 회색 + 자물쇠, 열린 포탈은 링 색 핀 */
    PORTALS.forEach(function (p) {
      var px = p.x * sc, py = p.y * sc;
      bigCtx.beginPath();
      bigCtx.moveTo(px, py + 9); bigCtx.lineTo(px - 6.5, py - 1); bigCtx.quadraticCurveTo(px, py - 8.5, px + 6.5, py - 1); bigCtx.closePath();
      bigCtx.fillStyle = p.locked ? '#9a9384' : (p.color || '#ffd36b'); bigCtx.fill();
      bigCtx.lineWidth = 1.6; bigCtx.strokeStyle = '#1c140a'; bigCtx.stroke();
      bigCtx.beginPath(); bigCtx.arc(px, py - 3.4, 1.9, 0, 6.2832); bigCtx.fillStyle = '#1c140a'; bigCtx.fill();
      if (p.locked) { bigCtx.font = '700 10px system-ui,sans-serif'; bigCtx.textAlign = 'left'; bigCtx.textBaseline = 'middle'; bigCtx.fillStyle = '#f3e8cc'; bigCtx.fillText('🔒', px + 8, py - 3); }
    });
    /* NPC (교직원) */
    NPCS.forEach(function (n) {
      bigCtx.fillStyle = '#ffe08a'; bigCtx.strokeStyle = '#3a2a08'; bigCtx.lineWidth = 2;
      bigCtx.beginPath(); bigCtx.arc(n.x * sc, n.y * sc, 5.5, 0, 6.2832); bigCtx.fill(); bigCtx.stroke();
      bigCtx.font = '800 13px system-ui,sans-serif'; bigCtx.textAlign = 'center'; bigCtx.textBaseline = 'bottom';
      bigCtx.lineWidth = 3; bigCtx.strokeStyle = 'rgba(0,0,0,.8)'; bigCtx.strokeText(n.name, n.x * sc, n.y * sc - 8);
      bigCtx.fillStyle = '#ffe08a'; bigCtx.fillText(n.name, n.x * sc, n.y * sc - 8);
    });
    /* 배회 영웅 (속성색 점) */
    S.heroes.forEach(function (h) {
      bigCtx.fillStyle = h.color || '#ffe9b0'; bigCtx.strokeStyle = '#1c140a'; bigCtx.lineWidth = 1.5;
      bigCtx.beginPath(); bigCtx.arc(h.x * sc, h.y * sc, 4.2, 0, 6.2832); bigCtx.fill(); bigCtx.stroke();
    });
    /* 지휘관 화살표 */
    var ang = Math.atan2(S.faceVy, S.faceVx);
    bigCtx.save();
    bigCtx.translate(S.px * sc, S.py * sc);
    bigCtx.rotate(ang + Math.PI / 2);
    bigCtx.fillStyle = '#ffffff'; bigCtx.strokeStyle = '#1c140a'; bigCtx.lineWidth = 2;
    bigCtx.beginPath(); bigCtx.moveTo(0, -10); bigCtx.lineTo(7, 8); bigCtx.lineTo(0, 4); bigCtx.lineTo(-7, 8); bigCtx.closePath(); bigCtx.fill(); bigCtx.stroke();
    bigCtx.restore();
  }
  $id('worldBigMapClose').addEventListener('click', function () { closeBigMap(); playSfx('click'); });
  bigMapEl.addEventListener('click', function (e) { if (e.target === bigMapEl) closeBigMap(); });

  /* ---------------------------------------------------------------- 상태 갱신 */
  function zoneAt(x, y) {
    for (var i = 0; i < ZONES.length; i++) {
      var z = ZONES[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.name;
    }
    return '아카데미 캠퍼스';
  }
  function face(vx, vy) {
    var ax = Math.abs(vx), ay = Math.abs(vy);
    if (ax > ay) {
      if (vx > 0) { S.base = 'ne'; S.flip = false; S.dir = 'NE'; }
      else { S.base = 'sw'; S.flip = false; S.dir = 'SW'; }
    } else {
      if (vy > 0) { S.base = 'sw'; S.flip = vx > 0; S.dir = vx > 0 ? 'SE' : 'SW'; }
      else { S.base = 'ne'; S.flip = vx < 0; S.dir = vx < 0 ? 'NW' : 'NE'; }
    }
  }
  function updateCamera(dt, snap) {
    var visW = S.cw / S.zoom, visH = S.ch / S.zoom;
    S.visW = visW; S.visH = visH;
    if (snap) {
      S.camTarget.x = clamp(S.px + S.lookX - visW / 2, 0, Math.max(0, WW - visW));
      S.camTarget.y = clamp(S.py + S.lookY - visH / 2, 0, Math.max(0, WH - visH));
      S.cam.x = S.camTarget.x; S.cam.y = S.camTarget.y;
      return;
    }
    var tcx = S.camTarget.x + visW / 2, tcy = S.camTarget.y + visH / 2;
    var fx = S.px + S.lookX, fy = S.py + S.lookY;
    if (fx > tcx + CAM.deadzoneX) tcx = fx - CAM.deadzoneX; else if (fx < tcx - CAM.deadzoneX) tcx = fx + CAM.deadzoneX;
    if (fy > tcy + CAM.deadzoneY) tcy = fy - CAM.deadzoneY; else if (fy < tcy - CAM.deadzoneY) tcy = fy + CAM.deadzoneY;
    S.camTarget.x = clamp(tcx - visW / 2, 0, Math.max(0, WW - visW));
    S.camTarget.y = clamp(tcy - visH / 2, 0, Math.max(0, WH - visH));
    var k = 1 - Math.exp(-CAM.smooth * dt);
    S.cam.x += (S.camTarget.x - S.cam.x) * k;
    S.cam.y += (S.camTarget.y - S.cam.y) * k;
    S.cam.x = clamp(S.cam.x, 0, Math.max(0, WW - visW));
    S.cam.y = clamp(S.cam.y, 0, Math.max(0, WH - visH));
  }
  function updateNear() {
    var best = null, bd = 1e9;
    for (var i = 0; i < NPCS.length; i++) {
      var n = NPCS[i], d = Math.hypot(S.px - n.x, S.py - n.y), nr = n.interactR || 76;
      if (d <= nr && d / nr < bd) { bd = d / nr; best = makeNear('npc', n); }
    }
    for (var j = 0; j < S.heroes.length; j++) {
      var h = S.heroes[j], d2 = Math.hypot(S.px - h.x, S.py - h.y), hr = 74;
      if (d2 <= hr && d2 / hr * 1.15 < bd) { bd = d2 / hr * 1.15; best = makeNear('hero', h); }
    }
    S.near = best;
  }
  function updatePrompt() {
    var show = S.open && !S.modal && !S.bigMap && !S.transitioning && !S.talk && S.near;
    if (show) {
      if (promptBtn.textContent !== S.near.prompt) promptBtn.textContent = S.near.prompt;
      promptBox.classList.add('show');
    } else promptBox.classList.remove('show');
  }
  promptBtn.addEventListener('click', function () { if (S.near && !S.transitioning) { closeTalk(); doInteract(S.near); } });

  function enterPortal(p) {
    if (S.transitioning) return;
    if (p.locked) return;
    S.transitioning = true;
    S.path = null; S.boostOn = false; S.moving = false; S.stuck = 0;
    playSfx('click');
    try {
      if (window.__sceneManager && window.__sceneManager.goInterior) window.__sceneManager.goInterior(p.mapId);
      else toast('내부 맵 연결을 찾을 수 없어요');
    } catch (e) { S.transitioning = false; }
  }
  function updatePortals(dt) {
    for (var i = 0; i < PORTALS.length; i++) {
      var p = PORTALS[i];
      var dx = S.px - p.x, dy = S.py - p.y;
      var e = (dx / p.rx) * (dx / p.rx) + (dy / p.ry) * (dy / p.ry);
      if (S.lockId === p.id) {
        var ex = dx / (p.rx + PRULE.lockOut), ey = dy / (p.ry + PRULE.lockOut);
        if (ex * ex + ey * ey > 1) S.lockId = null;
        else continue;
      }
      if (e <= 1) {
        if (p.locked) {
          if (!p._inside) {
            p._inside = true;
            toast(p.msg || '🔒 아직 열 수 없어요.');
            playSfx('lose');
          }
        } else {
          S.dwell[p.id] = (S.dwell[p.id] || 0) + dt;
          if (S.dwell[p.id] >= PRULE.dwell) { S.dwell[p.id] = 0; enterPortal(p); break; }
        }
      } else {
        S.dwell[p.id] = 0;
        if (e > 1.3) p._inside = false;
      }
    }
  }
  function updateStudents(dt) {
    var m = 480;
    var x0 = S.cam.x - m, y0 = S.cam.y - m, x1 = S.cam.x + S.visW + m, y1 = S.cam.y + S.visH + m;
    for (var i = 0; i < S.students.length; i++) {
      var s = S.students[i];
      if (s.x < x0 || s.x > x1 || s.y < y0 || s.y > y1) continue;
      if (s.pause > 0) { s.pause -= dt; s.moving = false; continue; }
      if (s.tx == null) {
        var ok = false;
        for (var t = 0; t < 12; t++) {
          var a = Math.random() * Math.PI * 2, r = 40 + Math.random() * (s.homeR - 40);
          var tx = s.homeX + Math.cos(a) * r, ty = s.homeY + Math.sin(a) * r;
          if (!canStand(tx, ty) || nearPortal(tx, ty, 80)) continue;
          if (!segClearSimple(s.x, s.y, tx, ty)) continue;
          s.tx = tx; s.ty = ty; ok = true; break;
        }
        if (!ok) { s.pause = 1 + Math.random() * 2; continue; }
      }
      var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
      if (d < 6) { s.tx = null; s.ty = null; s.pause = 2 + Math.random() * 3; s.moving = false; continue; }
      var sp = s.speed * dt, nx = s.x + dx / d * sp, ny = s.y + dy / d * sp;
      if (canStand(nx, ny)) {
        s.x = nx; s.y = ny; s.moving = true; s.dir = (dx > 0 ? 'SE' : 'SW');
        s.walkT = (s.walkT || 0) + dt;
      } else { s.tx = null; s.ty = null; s.pause = 0.5 + Math.random(); s.moving = false; }
    }
  }

  /* ---------------------------------------------------------------- 영웅 랜덤 배치 · 교직원 순찰 · 배회 AI */
  function randRange(a, b) { return a + Math.random() * (b - a); }
  function shuffleArr(arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  function blockedByStaff(x, y) {
    for (var i = 0; i < NPCS.length; i++) { if (Math.hypot(x - NPCS[i].x, y - NPCS[i].y) < 19) return true; }
    return false;
  }
  function heroLinePool(h) {
    var pool = [];
    var uniq = h.lines || HD_HERO_LINES[h.key];
    if (uniq && uniq.length) { for (var i = 0; i < uniq.length; i++) pool.push(uniq[i]); }
    var dl = (HSP.dormLines || {})[h.attr] || [], jl = (HSP.jobLines || {})[h.job] || [], gl = HSP.generalLines || [];
    if (dl.length) pool.push(dl[Math.floor(Math.random() * dl.length)]);
    if (jl.length) pool.push(jl[Math.floor(Math.random() * jl.length)]);
    if (gl.length) pool.push(gl[Math.floor(Math.random() * gl.length)]);
    /* 고유 대사 2종은 반드시 포함하고, 나머지는 섞어서 3종 이상 */
    var head = [];
    if (uniq && uniq.length) { head.push(uniq[0]); if (Math.random() < 0.85 && uniq[1]) head.push(uniq[1]); }
    var rest = shuffleArr(pool.slice(head.length));
    var out = head.concat(rest);
    while (out.length < 3) out.push((gl[0] || '💬 ' + h.name + '입니다. 지휘관님, 반가워요!'));
    return shuffleArr(out);
  }
  var HD_HERO_LINES = {};
  HEROES.forEach(function (h) { if (h.lines) HD_HERO_LINES[h.key] = h.lines; });
  function validHeroSpot(x, y) {
    if (!canStand(x, y)) return false;
    for (var i = 0; i < PORTALS.length; i++) { if (portalNorm(PORTALS[i], x, y) <= 2.2) return false; }
    if (Math.hypot(x - S.px, y - S.py) < 88) return false;
    for (var j = 0; j < NPCS.length; j++) { if (Math.hypot(x - NPCS[j].x, y - NPCS[j].y) < 74) return false; }
    for (var k = 0; k < S.heroes.length; k++) { if (Math.hypot(x - S.heroes[k].x, y - S.heroes[k].y) < 58) return false; }
    return true;
  }
  function addHero(h, ax, ay, spread, homeR, speed, used) {
    if (!h || used[h.key]) return false;
    for (var t = 0; t < 22; t++) {
      var a = Math.random() * Math.PI * 2, rr0 = Math.sqrt(Math.random()) * spread;
      var x = ax + Math.cos(a) * rr0, y = ay + Math.sin(a) * rr0 * 0.8;
      if (!validHeroSpot(x, y)) continue;
      used[h.key] = 1;
      S.heroes.push({
        id: 'hero_' + h.key, key: h.key, name: h.name, attr: h.attr, job: h.job, trait: h.trait, unq: h.unq, unqN: h.unqN,
        cells: { sw: { col: h.sw[0], row: h.sw[1] }, ne: { col: h.ne[0], row: h.ne[1] } },
        rigIdx: ((h.sw[1] >> 1) * 10 + h.sw[0]), rigRow: (((h.sw[1] >> 1) * 10 + h.sw[0])) * 2,
        color: (HSP.attrColor || {})[h.attr] || '#ffe08a',
        homeX: x, homeY: y, homeR: homeR, speed: speed,
        x: x, y: y, dir: 'SW', flip: false, moving: false, animT: 0, phase: Math.random() * 6.28,
        pause: randRange(0.3, 2.6), tx: null, ty: null,
        lines: heroLinePool(h), lineIdx: 0, say: null, sayUntil: 0, holdUntil: 0
      });
      return true;
    }
    return false;
  }
  function spawnHeroes() {
    S.heroes = []; S.heroTries++;
    if (!HEROES.length || !HSP.countMin) return;
    var count = HSP.countMin + Math.floor(Math.random() * (HSP.countMax - HSP.countMin + 1));
    var yards = shuffleArr((HSP.dormYards || []).slice());
    var used = {};
    /* ① 4대 기숙사 앞마당 = 같은 속성 1명씩 + 무작위 추가(최대 2명) */
    var extraRoom = Math.min(yards.length, Math.max(0, count - yards.length - 4));
    var extra = Math.floor(Math.random() * (extraRoom + 1));
    yards.forEach(function (y, i) {
      var want = 1 + (i < extra ? 1 : 0);
      var pool = shuffleArr(HEROES.filter(function (h) { return h.attr === y.attr && !used[h.key]; }));
      for (var k = 0; k < want && k < pool.length; k++) addHero(pool[k], y.x, y.y, y.r, 44, randRange(52, 74), used);
    });
    /* ② 광장 중앙 · 산책로 · 정원 · 훈련장 주변 = 속성 자유 섞기 */
    var rest = count - S.heroes.length;
    var anchors = shuffleArr((HSP.mixed || []).slice());
    var pool2 = shuffleArr(HEROES.filter(function (h) { return !used[h.key]; }));
    var ai = 0, pi = 0, guard = 0;
    while (rest > 0 && pi < pool2.length && guard++ < 120) {
      var ad = anchors[ai % anchors.length]; ai++;
      if (addHero(pool2[pi], ad[0], ad[1], 54, randRange(70, 116), randRange(60, 90), used)) { pi++; rest--; }
    }
  }
  function faceHero(h, px, py) {
    var dx = px - h.x, dy = py - h.y;
    h.dir = (dy < -6) ? 'NE' : 'SW';
    h.flip = dx < 0;
    h.moving = false;
  }
  function updateHeroes(dt, now) {
    for (var i = 0; i < S.heroes.length; i++) {
      var h = S.heroes[i];
      if (S.talk && S.talk.ref === h) { faceHero(h, S.px, S.py); continue; }
      if (now < h.holdUntil) { faceHero(h, S.px, S.py); continue; }
      if (h.pause > 0) { h.pause -= dt; h.moving = false; continue; }
      if (h.tx == null) {
        var ok = false;
        for (var t = 0; t < 10; t++) {
          var a = Math.random() * Math.PI * 2, r = 18 + Math.random() * h.homeR;
          var tx = h.homeX + Math.cos(a) * r, ty = h.homeY + Math.sin(a) * r * 0.8;
          if (!canStand(tx, ty) || nearPortal(tx, ty, 18)) continue;
          if (!segClearSimple(h.x, h.y, tx, ty)) continue;
          if (Math.hypot(tx - S.px, ty - S.py) < 46) continue;
          h.tx = tx; h.ty = ty; ok = true; break;
        }
        if (!ok) { h.pause = 1.0 + Math.random(); continue; }
      }
      var dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
      if (d < 5) { h.tx = null; h.ty = null; h.pause = 2 + Math.random() * 3; h.moving = false; continue; }
      var sp = h.speed * dt, nx = h.x + dx / d * sp, ny = h.y + dy / d * sp;
      var blocked = !canStand(nx, ny) || Math.hypot(nx - S.px, ny - S.py) < 26;
      if (!blocked) {
        for (var j = 0; j < S.heroes.length; j++) { var o = S.heroes[j]; if (o !== h && Math.hypot(nx - o.x, ny - o.y) < 24) { blocked = true; break; } }
      }
      if (!blocked) {
        for (var n2 = 0; n2 < NPCS.length; n2++) { if (Math.hypot(nx - NPCS[n2].x, ny - NPCS[n2].y) < 26) { blocked = true; break; } }
      }
      if (blocked) { h.tx = null; h.ty = null; h.pause = 0.6 + Math.random() * 1.2; h.moving = false; continue; }
      h.x = nx; h.y = ny; h.moving = true; h.animT += dt;
      h.dir = (dy < -2) ? 'NE' : 'SW';
      h.flip = dx < 0;
    }
  }
  function updateStaff(dt, now) {
    for (var i = 0; i < NPCS.length; i++) {
      var n = NPCS[i];
      var talking = (S.talk && S.talk.ref === n) || (S.modal && S.modal.id === n.id);
      if (talking) { n.moving = false; faceHero(n, S.px, S.py); continue; }
      if (n.pause > 0) { n.pause -= dt; n.moving = false; continue; }
      if (n.tx == null) {
        var ok = false;
        for (var t = 0; t < 10; t++) {
          var a = Math.random() * Math.PI * 2, r = 20 + Math.random() * (n.homeR || 120);
          var tx = (n.homeX || n.x) + Math.cos(a) * r, ty = (n.homeY || n.y) + Math.sin(a) * r * 0.8;
          if (!canStand(tx, ty) || nearPortal(tx, ty, 34)) continue;
          if (!segClearSimple(n.x, n.y, tx, ty)) continue;
          if (Math.hypot(tx - S.px, ty - S.py) < 50) continue;
          n.tx = tx; n.ty = ty; ok = true; break;
        }
        if (!ok) { n.pause = 1.4 + Math.random(); continue; }
      }
      var dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
      if (d < 5) { n.tx = null; n.ty = null; n.pause = (n.pauseMin || 2) + Math.random() * ((n.pauseMax || 4) - (n.pauseMin || 2)); n.moving = false; continue; }
      var sp = (n.speed || 44) * dt, nx = n.x + dx / d * sp, ny = n.y + dy / d * sp;
      var blocked = !canStand(nx, ny) || Math.hypot(nx - S.px, ny - S.py) < 30;
      if (!blocked) { for (var j = 0; j < S.heroes.length; j++) { if (Math.hypot(nx - S.heroes[j].x, ny - S.heroes[j].y) < 26) { blocked = true; break; } } }
      if (blocked) { n.tx = null; n.ty = null; n.pause = 0.8 + Math.random(); n.moving = false; continue; }
      n.x = nx; n.y = ny; n.moving = true; n.animT = (n.animT || 0) + dt;
      n.dir = (dy < -2) ? 'NE' : 'SW';
      n.flip = dx < 0;
    }
  }

  function update(dt, now) {
    updateStudents(dt);
    updateHeroes(dt, now);
    updateStaff(dt, now);
    updateFades(dt);
    if (S.transitioning) { updateCamera(dt, false); return; }
    if (S.modal || S.bigMap || S.talk) { S.moving = false; updateNear(); updatePrompt(); updateCamera(dt, false); return; }
    if (S.lockId) { var lp = PORTAL_BY_ID[S.lockId]; if (lp) { var lx = (S.px - lp.x) / (lp.rx + PRULE.lockOut), ly = (S.py - lp.y) / (lp.ry + PRULE.lockOut); if (lx * lx + ly * ly > 1) S.lockId = null; } }
    var vx = 0, vy = 0, speed = PLR.speed;
    if (S.joy && (S.joy.nx || S.joy.ny)) { vx = S.joy.nx; vy = S.joy.ny; S.path = null; S.boostOn = false; }
    else {
      var k = S.keys;
      var kx = (k.right ? 1 : 0) - (k.left ? 1 : 0), ky = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      if (kx || ky) { var nrm = Math.hypot(kx, ky) || 1; vx = kx / nrm; vy = ky / nrm; S.path = null; S.boostOn = false; }
      else if (S.path && S.path.length) {
        var pt = S.path[0];
        var dx = pt.x - S.px, dy = pt.y - S.py, d = Math.hypot(dx, dy);
        if (d < 6) {
          S.path.shift();
          if (!S.path.length) { S.path = null; S.boostOn = false; }
        } else {
          vx = dx / d; vy = dy / d;
          if (S.boostOn) { S.boostT += dt; speed = PLR.speed + (PLR.boostSpeed - PLR.speed) * clamp((S.boostT - PLR.boostDelay) / PLR.boostRamp, 0, 1); }
        }
      }
    }
    if (Math.abs(vx) > 0.01 || Math.abs(vy) > 0.01) {
      face(vx, vy);
      S.faceVx = vx; S.faceVy = vy;
      S.curSpeed = speed;
      var mx = vx * speed * dt, my = vy * speed * dt;
      var nx = S.px + mx, ny = S.py + my;
      if (canStand(nx, ny) && !blockedByStaff(nx, ny)) { S.px = nx; S.py = ny; S.stuck = 0; }
      else if (canStand(nx, S.py) && !blockedByStaff(nx, S.py)) { S.px = nx; S.stuck = 0; }
      else if (canStand(S.px, ny) && !blockedByStaff(S.px, ny)) { S.py = ny; S.stuck = 0; }
      else if (S.path) { S.stuck += dt; if (S.stuck > 0.5) { S.path = null; S.boostOn = false; S.stuck = 0; } }
      if (!S.moving) S.animT = 0.108;
      S.moving = true; S.animT += dt;
    } else { S.moving = false; S.animT = 0; S.boostOn = false; S.boostT = 0; S.stuck = 0; }

    updatePortals(dt);
    if (S.pendingTalk) {
      var pt = S.pendingTalk, ptRef = pt.ref;
      var dd0 = Math.hypot(S.px - ptRef.x, S.py - ptRef.y);
      var needD = pt.kind === 'npc' ? (ptRef.interactR || 76) - 10 : 84;
      if (dd0 <= needD) { S.pendingTalk = null; S.path = null; S.boostOn = false; doInteract(makeNear(pt.kind, ptRef)); }
      else if (S.moving || (S.path && S.path.length)) {
        /* 대상(배회 영웅·교직원)이 움직였으면 목표 지점을 다시 잡는다(최대 4회) */
        if (Math.hypot(ptRef.x - pt.ax, ptRef.y - pt.ay) > 26 && (pt.tries || 0) < 4) {
          pt.tries = (pt.tries || 0) + 1; pt.ax = ptRef.x; pt.ay = ptRef.y;
          var needRad = pt.kind === 'npc' ? (ptRef.interactR || 76) - 24 : 44;
          for (var tt = 0; tt < 16; tt++) {
            var aa = tt * Math.PI / 8, rr1 = needRad - (tt % 3) * 6;
            var xx = ptRef.x + Math.cos(aa) * rr1, yy = ptRef.y + Math.sin(aa) * rr1 * 0.7;
            if (!canStand(xx, yy)) continue;
            var res2 = findPath(S.px, S.py, xx, yy, null);
            if (res2) { S.path = res2.pts.slice(1); S.stuck = 0; S.tapRing = { x: xx, y: yy, t0: now }; break; }
          }
        }
      } else { S.pendingTalk = null; }
    }
    updateNear(); updatePrompt();
    if (S.tapRing && now - S.tapRing.t0 > 520) S.tapRing = null;

    /* 룩어헤드 40px + 카메라 */
    var ltx = S.moving ? vx * CAM.lookahead : 0, lty = S.moving ? vy * CAM.lookahead : 0;
    var lk = Math.min(1, dt * 6);
    S.lookX += (ltx - S.lookX) * lk; S.lookY += (lty - S.lookY) * lk;
    updateCamera(dt, false);

    var zn = zoneAt(S.px, S.py); if (zn !== S.zone) S.zone = zn;
    S.saveT += dt;
    if (S.saveT > 0.8) { S.saveT = 0; savePos(); }
  }
  function savePos() {
    try { localStorage.setItem(WD.storageKey, JSON.stringify({ x: rnd(S.px), y: rnd(S.py), zone: S.zone, dir: S.dir, t: Date.now() })); } catch (e) { }
  }
  function loadPos() {
    try {
      var s = JSON.parse(localStorage.getItem(WD.storageKey) || 'null');
      if (s && isFinite(s.x) && isFinite(s.y) && s.x > 0 && s.y > 0 && s.x < WW && s.y < WH && canStand(s.x, s.y)) return s;
    } catch (e) { }
    return null;
  }

  /* ---------------------------------------------------------------- 렌더 */
  var DC = 0, lastActiveChunks = 0, lastEnts = [], fadedList = [], bakedThisFrame = 0;
  var PERF = { buf: new Float32Array(240), n: 0, i: 0 };

  function recordFrame(ms) {
    if (ms > 0 && ms < 400) { PERF.buf[PERF.i] = ms; PERF.i = (PERF.i + 1) % PERF.buf.length; if (PERF.n < PERF.buf.length) PERF.n++; }
  }
  function getStats() {
    var n = PERF.n, arr = [];
    for (var i = 0; i < n; i++) arr.push(PERF.buf[i]);
    arr.sort(function (a, b) { return a - b; });
    var sum = 0; for (var j = 0; j < n; j++) sum += arr[j];
    var avg = n ? sum / n : 0;
    var p95 = n ? arr[Math.min(n - 1, Math.ceil(n * 0.95) - 1)] : 0;
    return {
      fps: avg > 0 ? Math.round(10000 / avg) / 10 : 0,
      avgFrameMs: Math.round(avg * 100) / 100,
      p95FrameMs: Math.round(p95 * 100) / 100,
      frames: n,
      drawCalls: DC, activeChunks: lastActiveChunks,
      playerPos: { x: rnd(S.px), y: rnd(S.py) },
      camPos: { x: rnd(S.cam.x * 10) / 10, y: rnd(S.cam.y * 10) / 10 },
      zoom: S.zoom,
      fadedObjects: fadedList.slice()
    };
  }

  function objBoxOverlapPlayer(o) {
    var b = o.bbox;
    var px0 = S.px - 26, px1 = S.px + 26, py0 = S.py - 86, py1 = S.py;
    return px1 >= b.x - 8 && px0 <= b.x + b.w + 8 && py1 >= b.y - 8 && py0 <= b.y + b.h + 8;
  }
  function updateFades(dt) {
    for (var i = 0; i < OBJ.length; i++) {
      var o = OBJ[i]; if (!o.fadeWhenBehind) continue;
      var target = 1;
      if (S.py < o.footY - 6 && objBoxOverlapPlayer(o)) target = o.fadeAlpha;
      var cur = S.alpha[o.id];
      if (cur !== target) {
        var rate = (target < cur) ? (1 / 0.150) : (1 / 0.250);   /* 진입 150ms / 복귀 250ms */
        var step = dt * rate;
        if (cur < target) cur = Math.min(target, cur + step); else cur = Math.max(target, cur - step);
        S.alpha[o.id] = cur;
      }
    }
  }
  function drawObj(o) {
    var alpha = S.alpha[o.id];
    var b = o.bbox;
    var img = IMG[o.assetKey];
    ctx.save();
    if (alpha < 0.999) ctx.globalAlpha = alpha;
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, b.x, b.y, b.w, b.h); DC++;
    } else {
      drawPlaceholder(o, b.x, b.y, b.w, b.h);
    }
    ctx.restore();
  }

  function render2D(now) {
    DC = 0; bakedThisFrame = 0;
    var dpr = S.dpr, cw = S.cw, ch = S.ch, z = S.zoom;
    var cx = rnd(S.cam.x), cy = rnd(S.cam.y);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#233a2a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, -dpr * z * cx, -dpr * z * cy);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';

    var visW = cw / z, visH = ch / z;
    var vx0 = cx, vy0 = cy, vx1 = cx + visW, vy1 = cy + visH;

    /* 1) 지형 청크 */
    var c0 = Math.max(0, Math.floor(vx0 / CH)), c1 = Math.min(CCOLS - 1, Math.floor((vx1 - 0.001) / CH));
    var r0 = Math.max(0, Math.floor(vy0 / CH)), r1 = Math.min(CROWS - 1, Math.floor((vy1 - 0.001) / CH));
    var active = 0, miss = [];
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
      var key = c + ',' + r, cv = CHUNKS.get(key);
      if (cv) { CHUNKS.delete(key); CHUNKS.set(key, cv); ctx.drawImage(cv, 0, 0, CH, CH, c * CH, r * CH, CH, CH); DC++; active++; }
      else miss.push([c, r]);
    }
    for (var mi = 0; mi < miss.length; mi++) {
      var mc = miss[mi][0], mr = miss[mi][1];
      if (bakedThisFrame < 1) {
        var ncv = getChunk(mc, mr, true); bakedThisFrame++;
        ctx.drawImage(ncv, 0, 0, CH, CH, mc * CH, mr * CH, CH, CH); DC++; active++;
      } else { ctx.fillStyle = '#6fa254'; ctx.fillRect(mc * CH, mr * CH, CH, CH); DC++; }
    }
    lastActiveChunks = active;

    /* 2) 포탈 링 (지면 마커) */
    for (var pi = 0; pi < PORTALS.length; pi++) {
      var p = PORTALS[pi];
      if (p.x + p.rx < vx0 - 30 || p.x - p.rx > vx1 + 30 || p.y + p.ry < vy0 - 60 || p.y - p.ry > vy1 + 60) continue;
      drawPortalRing(p, now);
    }
    /* 탭 목표 링 */
    if (S.tapRing) {
      var tk = Math.min(1, (now - S.tapRing.t0) / 520);
      ctx.save(); ctx.globalAlpha = 1 - tk; ctx.strokeStyle = '#ffe58f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(S.tapRing.x, S.tapRing.y, 10 + tk * 18, (10 + tk * 18) * 0.5, 0, 0, 6.2832); ctx.stroke(); ctx.restore();
      DC++;
    }

    /* 가시 오브젝트 수집 (반투명 보간은 update() 에서 갱신) */
    var visObjs = [];
    for (var oi = 0; oi < OBJ.length; oi++) {
      var o = OBJ[oi], b = o.bbox;
      if (b.x + b.w < vx0 - 64 || b.x > vx1 + 64 || b.y + b.h < vy0 - 24 || b.y > vy1 + 96) continue;
      visObjs.push(o);
    }
    /* 3) 그림자 (정적 오브젝트 한 경로) */
    ctx.beginPath();
    for (var si = 0; si < visObjs.length; si++) {
      var so = visObjs[si];
      if (so.kind === 'tree') { ctx.moveTo(so.x + 34, so.footY); ctx.ellipse(so.x, so.footY, 34, 11, 0, 0, 6.2832); }
      else if (so.kind === 'wall') { ctx.moveTo(so.x + so.w * 0.45, so.footY - 4); ctx.ellipse(so.x, so.footY - 4, so.w * 0.45, 12, 0, 0, 6.2832); }
      else { var rx = Math.min(so.w * 0.36, 300), ry = rx * 0.20; ctx.moveTo(so.x + rx, so.footY - 4); ctx.ellipse(so.x, so.footY - 4, rx, ry, 0, 0, 6.2832); }
    }
    ctx.fillStyle = 'rgba(0,0,0,.24)'; ctx.fill(); DC++;

    /* 4) Y-sort 엔티티 */
    var ents = [];
    for (var vi = 0; vi < visObjs.length; vi++) ents.push({ k: 'o', y: visObjs[vi].footY + visObjs[vi].layerBias * 0.001, o: visObjs[vi] });
    for (var ni = 0; ni < NPCS.length; ni++) {
      var n = NPCS[ni];
      if (n.x < vx0 - 96 || n.x > vx1 + 96 || n.y < vy0 - 140 || n.y > vy1 + 120) continue;
      ents.push({ k: 'n', y: n.y + 3 * 0.001, n: n });
    }
    for (var st = 0; st < S.students.length; st++) {
      var stu = S.students[st];
      if (stu.x < vx0 - 96 || stu.x > vx1 + 96 || stu.y < vy0 - 100 || stu.y > vy1 + 100) continue;
      ents.push({ k: 's', y: stu.y + 3 * 0.001, s: stu });
    }
    for (var hh0 = 0; hh0 < S.heroes.length; hh0++) {
      var hero0 = S.heroes[hh0];
      if (hero0.x < vx0 - 70 || hero0.x > vx1 + 70 || hero0.y < vy0 - 130 || hero0.y > vy1 + 60) continue;
      ents.push({ k: 'h', y: hero0.y + 3 * 0.001, h: hero0 });
    }
    ents.push({ k: 'p', y: S.py + 4 * 0.001 });
    ents.sort(function (a, b2) { return a.y - b2.y; });
    lastEnts = ents.map(function (e) { return e.k === 'o' ? e.o.id : (e.k === 'n' ? 'npc:' + e.n.id : (e.k === 'h' ? 'hero:' + e.h.id : (e.k === 's' ? e.s.id : 'player'))); });

    var stripOn = false;
    try { var Wd = CHAR.commander && CHAR.commander.def && CHAR.commander.def.walk, cst = CHAR.commander && CHAR.commander.walk ? CHAR.commander.walk[S.base] : null; stripOn = !!(Wd && cst && cst.complete && cst.naturalWidth); } catch (e) { }
    var durMs = clamp(70 * 120 / (S.curSpeed || PLR.speed), 46, 84);   /* v44: C안 8F · 70ms/컷(120px/s 기준) */
    var bounce = (S.moving && !stripOn) ? -Math.abs(Math.sin(S.animT * Math.PI / 0.14)) * 3 : 0;

    for (var ei = 0; ei < ents.length; ei++) {
      var en = ents[ei];
      if (en.k === 'o') { drawObj(en.o); }
      else if (en.k === 'n') {
        var nn = en.n;
        var nbob = nn.moving ? -Math.abs(Math.sin((nn.animT || 0) * Math.PI / 0.16)) * 2.4 : Math.sin(now / 520 + nn.x) * 0.7;
        drawChar(nn.sprite || nn.id, nn.x, nn.y, (nn.dir === 'NE' ? 'ne' : 'sw'), !!nn.flip, nbob, null);
        DC++;
      } else if (en.k === 'h') { drawHero(ctx, en.h, now); }
      else if (en.k === 's') { drawStudent(ctx, en.s); }
      else {
        var key2 = S.base, flip2 = S.flip, stepT = null;
        if (S.moving) {
          if (stripOn) stepT = S.animT;
          else { var f = Math.floor(S.animT / 0.14) % 4; if (f === 0) key2 = S.base + '_l'; else if (f === 2) key2 = S.base + '_r'; }
        }
        drawChar('commander', S.px, S.py, key2, flip2, bounce, stepT, durMs);
      }
    }

    /* 반투명 중인 오브젝트 목록 */
    fadedList = [];
    for (var fi = 0; fi < visObjs.length; fi++) {
      var fo = visObjs[fi];
      if (fo.fadeWhenBehind && S.alpha[fo.id] < 0.999) fadedList.push({ id: fo.id, alpha: Math.round(S.alpha[fo.id] * 1000) / 1000 });
    }

    /* 5) 이름표·상호작용 힌트·말풍선 */
    for (var hk = 0; hk < S.heroes.length; hk++) {
      var h2 = S.heroes[hk];
      if (h2.x < vx0 - 60 || h2.x > vx1 + 60 || h2.y < vy0 - 20 || h2.y > vy1 + 120) continue;
      var activeH = !!(S.near && S.near.kind === 'hero' && S.near.ref === h2);
      drawHeroName(h2, activeH);
      if (activeH && !S.modal && !S.talk) drawHintBadge('💬 말 걸기', h2.x, h2.y - 128);
    }
    for (var nk = 0; nk < NPCS.length; nk++) {
      var n2 = NPCS[nk];
      if (n2.x < vx0 - 80 || n2.x > vx1 + 80 || n2.y < vy0 - 40 || n2.y > vy1 + 140) continue;
      var active2 = !!(S.near && S.near.kind === 'npc' && S.near.ref === n2);
      drawNameTag(n2.name, n2.x, n2.y - 100, active2);
      if (active2 && !S.modal) drawHintBadge('💬 대화', n2.x, n2.y - 126);
    }
    /* 말풍선 — 대화 중인 상대는 계속, 지나가며 인사한 상대는 잠시 */
    for (var bk = 0; bk < S.heroes.length; bk++) {
      var hb = S.heroes[bk];
      if (!hb.say) continue;
      var talkOnH = !!(S.talk && S.talk.ref === hb);
      if (!talkOnH && now >= hb.sayUntil) { hb.say = null; continue; }
      if (hb.x < vx0 - 120 || hb.x > vx1 + 120 || hb.y < vy0 - 40 || hb.y > vy1 + 160) continue;
      drawSpeechBubble(hb.x, hb.y - 110, hb.say, hb.color);
    }
    for (var bn = 0; bn < NPCS.length; bn++) {
      var nb = NPCS[bn];
      if (!nb.say) continue;
      if (now >= nb.sayUntil) { nb.say = null; continue; }
      if (nb.x < vx0 - 140 || nb.x > vx1 + 140 || nb.y < vy0 - 40 || nb.y > vy1 + 180) continue;
      drawSpeechBubble(nb.x, nb.y - 132, nb.say, '#f5d57a');
    }

    /* 6) 디버그 오버레이 (월드 좌표) */
    if (isDebug()) {
      ctx.save();
      ctx.lineWidth = 2;
      for (var dc = c0; dc <= c1 + 1; dc++) { ctx.strokeStyle = 'rgba(120,220,255,.8)'; ctx.beginPath(); ctx.moveTo(dc * CH, r0 * CH); ctx.lineTo(dc * CH, (r1 + 1) * CH); ctx.stroke(); }
      for (var dr = r0; dr <= r1 + 1; dr++) { ctx.strokeStyle = 'rgba(120,220,255,.8)'; ctx.beginPath(); ctx.moveTo(c0 * CH, dr * CH); ctx.lineTo((c1 + 1) * CH, dr * CH); ctx.stroke(); }
      ctx.font = '800 16px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      for (var lr = r0; lr <= r1; lr++) for (var lc = c0; lc <= c1; lc++) { ctx.fillStyle = 'rgba(180,240,255,.9)'; ctx.fillText('chunk ' + lc + ',' + lr, lc * CH + 8, lr * CH + 8); }
      /* 충돌 격자 */
      var gc0 = Math.max(0, Math.floor(vx0 / GS)), gc1 = Math.min(GW - 1, Math.floor(vx1 / GS));
      var gr0 = Math.max(0, Math.floor(vy0 / GS)), gr1 = Math.min(GH - 1, Math.floor(vy1 / GS));
      ctx.fillStyle = 'rgba(255,60,60,.22)';
      for (var gg = gr0; gg <= gr1; gg++) for (var gh = gc0; gh <= gc1; gh++) if (grid[idx(gh, gg)]) ctx.fillRect(gh * GS, gg * GS, GS, GS);
      ctx.strokeStyle = 'rgba(255,90,90,.35)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx2 = gc0; gx2 <= gc1 + 1; gx2++) { ctx.moveTo(gx2 * GS, gr0 * GS); ctx.lineTo(gx2 * GS, (gr1 + 1) * GS); }
      for (var gy2 = gr0; gy2 <= gr1 + 1; gy2++) { ctx.moveTo(gc0 * GS, gy2 * GS); ctx.lineTo((gc1 + 1) * GS, gy2 * GS); }
      ctx.stroke();
      /* 포탈 타원 + 체류 게이지 */
      PORTALS.forEach(function (pp) {
        ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y, pp.rx, pp.ry, 0, 0, 6.2832); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y, pp.rx + PRULE.lockOut, pp.ry + PRULE.lockOut, 0, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = '#ff00ff'; ctx.font = '800 13px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(pp.id + (pp.locked ? ' 🔒' : ' → ' + pp.mapId) + ' dwell ' + ((S.dwell[pp.id] || 0) * 1000 | 0) + 'ms', pp.x, pp.y + pp.ry + 18);
      });
      /* 플레이어 발밑 타원 + 카메라 데드존 */
      ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(S.px, S.py, FRX, FRY, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,0,.8)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
      var tcx2 = S.camTarget.x + S.visW / 2, tcy2 = S.camTarget.y + S.visH / 2;
      ctx.strokeRect(tcx2 - CAM.deadzoneX, tcy2 - CAM.deadzoneY, CAM.deadzoneX * 2, CAM.deadzoneY * 2);
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* 7) HUD (화면 좌표) */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawHudScreen(now);
  }

  /* ---------------------------------------------------------------- HD-2D 렌더 경로 (?world=hd2d)
     · render() 는 장면(WebGL)과 오버레이(이름표·말풍선·포탈링·HUD)를 나눠 그린다.
     · 아래 2D render2D() 는 기본 v45·?world=v42·WebGL 실패 폴백에서 그대로 쓰인다. */
  function render(now) {
    if (HDR && HDR.active) { hdRender(now); return; }
    render2D(now);
  }
  function initHd() {
    if (!HD_ON || HDR) return HDR;
    var M = window.DAHd2d; if (!M) return null;
    var ok = false;
    try {
      ok = M.init({
        canvas2d: canvas,
        getObjects: function () { return OBJ; },
        getImage: function (k) { return IMG[k]; },
        getGroundImage: function () { return IMG.ground_world; },
        getAtlasEl: function () { return ATLAS; },
        getChar: function (k) { return CHAR[k]; },
        getCommander: function () { return CHAR.commander; },
        onContextLost: function () { hdFallback(); }
      });
    } catch (e) { ok = false; }
    if (ok) {
      HDR = M;
      try { var hst = document.createElement('style'); hst.id = 'hd2dStyle'; hst.textContent = '#dbgPanel{display:none!important}'; document.head.appendChild(hst); } catch (e) { }
      var top = $id('worldTop');
      if (top && !$id('worldTimeBtn')) {
        var tb = document.createElement('button');
        tb.type = 'button'; tb.id = 'worldTimeBtn';
        tb.textContent = (M.getTime() === 'day' ? '🌙 황혼' : '☀️ 낮');
        tb.title = '시간대 전환 (황혼 ↔ 낮)';
        tb.addEventListener('click', function (e) {
          blurBtn(e);
          var t = (HDR ? HDR.toggleTime() : 'dusk');
          tb.textContent = (t === 'day' ? '🌙 황혼' : '☀️ 낮');
          playSfx('click');
        });
        top.insertBefore(tb, top.firstChild);
      }
    } else { HDR = null; }
    return HDR;
  }
  function hdFallback() {
    HDR = null;
    try { var b = $id('worldTimeBtn'); if (b && b.parentNode) b.parentNode.removeChild(b); } catch (e) { }
  }
  function hdFrame(now) {
    return {
      now: now, cw: S.cw, ch: S.ch, dpr: S.dpr, zoom: S.zoom,
      camX: S.cam.x, camY: S.cam.y, visW: S.visW, visH: S.visH,
      px: S.px, py: S.py, pBase: S.base, pFlip: S.flip, moving: S.moving, animT: S.animT, curSpeed: S.curSpeed,
      heroes: S.heroes, npcs: NPCS
    };
  }
  function hdPortalPoly(p, k) {
    var pts = [], N = 40, lim = (k == null ? N : Math.max(1, Math.round(N * k)));
    for (var i = 0; i <= lim; i++) {
      var a = -Math.PI / 2 + (i / N) * Math.PI * 2;
      var q = HDR.project(p.x + Math.cos(a) * p.rx, p.y + Math.sin(a) * p.ry, 0);
      pts.push([q.x, q.y]);
    }
    return pts;
  }
  function hdTracePoly(pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
  }
  function hdDrawPortal(p, now) {
    var pulse = 0.72 + 0.28 * Math.sin(now / 1000 * Math.PI * 2 / 1.2);
    var a = pulse, col = p.locked ? '#c2b393' : (p.color || '#ffd36b');
    var outer = hdPortalPoly(p, null);
    ctx.save();
    ctx.globalAlpha = a * 0.55; ctx.strokeStyle = '#120d08'; ctx.lineWidth = 8; hdTracePoly(outer); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 4; hdTracePoly(outer); ctx.stroke();
    ctx.globalAlpha = a * 0.20; ctx.fillStyle = col; hdTracePoly(outer); ctx.fill();
    ctx.globalAlpha = a * 0.9; ctx.lineWidth = 2.5; hdTracePoly(hdPortalPoly({ x: p.x, y: p.y, rx: p.rx * 0.58, ry: p.ry * 0.58 }, null)); ctx.stroke();
    var c = HDR.project(p.x, p.y, 0);
    if (!p.locked && c.ok) {
      ctx.globalAlpha = a; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(c.x, c.y - 11); ctx.lineTo(c.x - 9, c.y + 1); ctx.lineTo(c.x + 9, c.y + 1); ctx.closePath(); ctx.fill();
    }
    var dw = S.dwell[p.id] || 0;
    if (dw > 0 && !p.locked) {
      var k = Math.min(1, dw / PRULE.dwell);
      ctx.globalAlpha = 0.95; ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = 5;
      hdTracePoly(hdPortalPoly(p, k)); ctx.stroke();
    }
    ctx.restore();
    var lp = HDR.project(p.x, p.y - p.ry - 14, 0);
    drawPillLabel((p.locked ? '🔒 ' : '') + p.label, lp.x, lp.y + 14, col);
    DC += 2;
  }
  function hdOffset(wx, wy, hpx, fn) {
    var pt = HDR.project(wx, wy, hpx);
    if (!pt.ok) return;
    ctx.save(); ctx.translate(pt.x - wx, pt.y - (wy - hpx)); fn(); ctx.restore();
  }
  function hdRender(now) {
    DC = 0; bakedThisFrame = 0;
    var ok = HDR.draw(now, hdFrame(now));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!ok) { ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); drawHudScreen(now); return; }
    ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    var cw = S.cw, ch = S.ch, cx = rnd(S.cam.x), cy = rnd(S.cam.y), z = S.zoom;
    var visW = cw / z, visH = ch / z;
    var vx0 = cx, vy0 = cy, vx1 = cx + visW, vy1 = cy + visH;

    /* 1) 포탈 링(지면 마커) + 탭 목표 링 — HD 활성 시 project 로 화면에 투영 */
    for (var pi = 0; pi < PORTALS.length; pi++) {
      var p = PORTALS[pi];
      if (p.x + p.rx < vx0 - 120 || p.x - p.rx > vx1 + 120 || p.y + p.ry < vy0 - 80 || p.y - p.ry > vy1 + 200) continue;
      hdDrawPortal(p, now);
    }
    if (S.tapRing) {
      var q = HDR.project(S.tapRing.x, S.tapRing.y, 0);
      if (q.ok) {
        var tk = Math.min(1, (now - S.tapRing.t0) / 520);
        ctx.save(); ctx.globalAlpha = 1 - tk; ctx.strokeStyle = '#ffe58f'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(q.x, q.y, 10 + tk * 18, (10 + tk * 18) * 0.55, 0, 0, 6.2832); ctx.stroke(); ctx.restore();
        DC++;
      }
    }

    /* 2) 이름표·상호작용 힌트·말풍선 — HD 활성 시 project(높이) 로 위치 계산 */
    for (var hk = 0; hk < S.heroes.length; hk++) {
      var h2 = S.heroes[hk];
      if (h2.x < vx0 - 60 || h2.x > vx1 + 60 || h2.y < vy0 - 20 || h2.y > vy1 + 120) continue;
      var activeH = !!(S.near && S.near.kind === 'hero' && S.near.ref === h2);
      hdOffset(h2.x, h2.y, 108, function () { drawHeroName(h2, activeH); });
      if (activeH && !S.modal && !S.talk) hdOffset(h2.x, h2.y, 128, function () { drawHintBadge('💬 말 걸기', h2.x, h2.y - 128); });
    }
    for (var nk = 0; nk < NPCS.length; nk++) {
      var n2 = NPCS[nk];
      if (n2.x < vx0 - 80 || n2.x > vx1 + 80 || n2.y < vy0 - 40 || n2.y > vy1 + 140) continue;
      var active2 = !!(S.near && S.near.kind === 'npc' && S.near.ref === n2);
      hdOffset(n2.x, n2.y, 100, function () { drawNameTag(n2.name, n2.x, n2.y - 100, active2); });
      if (active2 && !S.modal) hdOffset(n2.x, n2.y, 126, function () { drawHintBadge('💬 대화', n2.x, n2.y - 126); });
    }
    for (var bk = 0; bk < S.heroes.length; bk++) {
      var hb = S.heroes[bk];
      if (!hb.say) continue;
      var talkOnH = !!(S.talk && S.talk.ref === hb);
      if (!talkOnH && now >= hb.sayUntil) { hb.say = null; continue; }
      if (hb.x < vx0 - 120 || hb.x > vx1 + 120 || hb.y < vy0 - 40 || hb.y > vy1 + 160) continue;
      hdOffset(hb.x, hb.y, 110, function () { drawSpeechBubble(hb.x, hb.y - 110, hb.say, hb.color); });
    }
    for (var bn = 0; bn < NPCS.length; bn++) {
      var nb = NPCS[bn];
      if (!nb.say) continue;
      if (now >= nb.sayUntil) { nb.say = null; continue; }
      if (nb.x < vx0 - 140 || nb.x > vx1 + 140 || nb.y < vy0 - 40 || nb.y > vy1 + 180) continue;
      hdOffset(nb.x, nb.y, 132, function () { drawSpeechBubble(nb.x, nb.y - 132, nb.say, '#f5d57a'); });
    }

    /* 3) HUD(화면 좌표) */
    drawHudScreen(now);
  }
  function drawHdDebugHud() {
    var s; try { s = HDR.stats(); } catch (e) { return; }
    var r = mmRect();
    var x = 15, y = r.y + r.h + 24, w = Math.min(S.cw - 30, 292);
    var gpu = String(s.gpu || 'unknown');
    if (gpu.length > 40) gpu = gpu.slice(0, 38) + '…';
    var lines = [
      'HD-2D 광장 파일럿 · ' + (s.time === 'day' ? '낮(day)' : '황혼(dusk)'),
      'FPS avg ' + s.fpsAvg + ' / cur ' + s.fpsCur + ' · p95 ' + s.p95ms + 'ms',
      'GPU ' + gpu,
      '내부 ' + s.internalW + '×' + s.internalH + ' · calls ' + s.calls,
      '품질 ' + s.tier + (s.tierManual ? ' (지정)' : ' (auto)'),
      '효과 ' + s.effects.shadow + '/' + s.effects.dof + '/' + s.effects.bloom + '/' + s.effects.fog + '/' + s.effects.lights + '  S/D/B/F/L = ' + s.flagsText
    ];
    var lh = 15, h = lines.length * lh + 12;
    ctx.save();
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = 'rgba(6,16,14,.84)'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(130,230,190,.55)'; ctx.stroke();
    ctx.font = '700 11.5px ui-monospace,Menlo,Consolas,monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    for (var i = 0; i < lines.length; i++) { ctx.fillStyle = i === 1 ? '#b8ffd8' : '#fff1c8'; ctx.fillText(lines[i], x + 8, y + 7 + i * lh); }
    ctx.restore();
    DC += 2;
  }

  function drawHudScreen(now) {
    /* 제목 박스 (15,8)~(155,33) */
    rr(ctx, 15, 8, 150, 26, 9);
    ctx.fillStyle = 'rgba(18,14,10,.86)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#c8922f'; ctx.stroke();
    ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe4a6'; ctx.fillText('🏫 아카데미 캠퍼스', 90, 22);
    DC++;

    /* 미니맵 */
    ensureMaps();
    var r = mmRect();
    var panelH = r.h + 22;
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, panelH, 10);
    ctx.fillStyle = 'rgba(12,16,14,.88)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(201,168,90,.85)'; ctx.stroke();
    ctx.save();
    rr(ctx, r.x, r.y, r.w, r.h, 6); ctx.clip();
    ctx.globalAlpha = 0.88;
    ctx.drawImage(MM_BASE, 0, 0, MM_BASE.width, MM_BASE.height, r.x, r.y, r.w, r.h);
    ctx.globalAlpha = 1;
    var sx = r.w / WW, sy = r.h / WH;
    /* 가시 영역 테두리 */
    ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x + S.cam.x * sx, r.y + S.cam.y * sy, S.visW * sx, S.visH * sy);
    /* 포탈 핀 (잠금 = 회색, 열림 = 링 색) */
    for (var mp = 0; mp < PORTALS.length; mp++) {
      var pp = PORTALS[mp];
      ctx.beginPath(); ctx.arc(r.x + pp.x * sx, r.y + pp.y * sy, 2.6, 0, 6.2832);
      ctx.fillStyle = pp.locked ? '#9a9384' : (pp.color || '#ffd36b'); ctx.fill();
      ctx.lineWidth = 0.9; ctx.strokeStyle = '#1c140a'; ctx.stroke();
    }
    /* NPC 점 */
    for (var i = 0; i < NPCS.length; i++) {
      var n = NPCS[i];
      ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#2a1c06'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(r.x + n.x * sx, r.y + n.y * sy, 3.2, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
    /* 영웅 점 (속성색) */
    for (var j = 0; j < S.heroes.length; j++) {
      var hh = S.heroes[j];
      ctx.fillStyle = hh.color || '#ffe9b0'; ctx.strokeStyle = '#2a1c06'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(r.x + hh.x * sx, r.y + hh.y * sy, 2.3, 0, 6.2832); ctx.fill(); ctx.stroke();
    }
    /* 플레이어 화살표 */
    ctx.save();
    ctx.translate(r.x + S.px * sx, r.y + S.py * sy);
    ctx.rotate(Math.atan2(S.faceVy, S.faceVx) + Math.PI / 2);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1c140a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-4.5, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
    /* 구역명 칩 */
    var zn = '📍 ' + S.zone;
    ctx.font = '800 11px system-ui,sans-serif';
    var tw = Math.min(r.w + 6, ctx.measureText(zn).width + 14);
    rr(ctx, r.x - 3, r.y + r.h + 3, tw, 15, 7);
    ctx.fillStyle = 'rgba(12,16,14,.90)'; ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(zn, r.x + 3, r.y + r.h + 11);
    DC += 3;

    if (isDebug()) {
      if (HDR && HDR.active) { drawHdDebugHud(); }
      else {
        var s = getStats();
        ctx.font = '800 12px ui-monospace,Menlo,Consolas,monospace';
        var txt = 'v44 DEBUG · ' + s.fps + 'fps · avg ' + s.avgFrameMs + 'ms · p95 ' + s.p95FrameMs + 'ms · draw ' + s.drawCalls + ' · chunks ' + s.activeChunks + ' · (' + Math.round(S.px) + ',' + Math.round(S.py) + ') · zoom ' + S.zoom;
        var w2 = ctx.measureText(txt).width + 18;
        rr(ctx, 180, 8, w2, 22, 8); ctx.fillStyle = 'rgba(8,20,16,.86)'; ctx.fill();
        ctx.fillStyle = '#aef7d0'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 190, 20);
      }
    }
  }

  /* ---------------------------------------------------------------- 루프 */
  function tick(now) {
    if (!S.open) { S.raf = 0; return; }
    S.raf = requestAnimationFrame(tick);
    var frozen = false;
    try { frozen = (typeof PAUSED !== 'undefined' && (PAUSED.has('rot') || PAUSED.has('hidden'))); } catch (e) { }
    if (frozen) { S.lastT = now; S.lastNowMs = now; return; }
    if (S.lastNowMs) recordFrame(now - S.lastNowMs);
    S.lastNowMs = now;
    var dt = Math.min(0.05, Math.max(0, (now - S.lastT) / 1000));
    S.lastT = now;
    update(dt, now);
    render(now);
  }

  /* ---------------------------------------------------------------- 상단 버튼 · 효과음 */
  function blurBtn(e) { try { if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); } catch (_) { } }
  var sfxBtnEl = $id('worldSfxBtn');
  function syncSfxBtn() {
    try {
      if (!sfxBtnEl || !window.__sfxUI) return;
      var ui = window.__sfxUI;
      if (ui.icon) { sfxBtnEl.textContent = ui.icon(); sfxBtnEl.title = ui.label(); sfxBtnEl.setAttribute('aria-label', ui.label()); sfxBtnEl.setAttribute('aria-pressed', String(!!(ui.state && ui.state().muted))); }
    } catch (e) { }
  }
  sfxBtnEl.addEventListener('click', function (e) {
    blurBtn(e);
    try { if (window.__sfxUI && window.__sfxUI.toggle) window.__sfxUI.toggle(); } catch (err) { }
    syncSfxBtn(); playSfx('click');
  });
  try { if (window.__sfxUI) window.__sfxUI.onChange = syncSfxBtn; } catch (e) { }
  syncSfxBtn();

  var zoomBtnEl = $id('worldZoomBtn');
  function syncZoomBtn() {
    zoomBtnEl.textContent = (S.zoom === CAM.zoomWide) ? '🔎 기본 보기' : '🔭 넓게 보기';
    zoomBtnEl.setAttribute('aria-pressed', String(S.zoom === CAM.zoomWide));
  }
  function setZoom(z) {
    z = (z === CAM.zoomWide) ? CAM.zoomWide : CAM.zoomDefault;
    if (S.zoom === z) return S.zoom;
    S.zoom = z;
    resize();
    updateCamera(0, true);
    syncZoomBtn();
    return S.zoom;
  }
  zoomBtnEl.addEventListener('click', function (e) { blurBtn(e); setZoom(S.zoom === CAM.zoomDefault ? CAM.zoomWide : CAM.zoomDefault); playSfx('click'); });
  $id('worldHelpBtn').addEventListener('click', function (e) { blurBtn(e); openHelpModal(); });
  $id('worldFightBtn').addEventListener('click', function (e) {
    blurBtn(e); playSfx('click');
    if (window.__sceneManager && window.__sceneManager.toFight) window.__sceneManager.toFight();
  });
  $id('worldTitleBtn').addEventListener('click', function (e) {
    blurBtn(e); playSfx('click');
    if (window.__sceneManager && window.__sceneManager.toTitle) window.__sceneManager.toTitle();
  });

  /* ---------------------------------------------------------------- 크기 · 입장 · 퇴장 */
  function resize() {
    var cw = Math.max(200, root.clientWidth || window.innerWidth);
    var ch = Math.max(160, root.clientHeight || window.innerHeight);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = rnd(cw * dpr), bh = rnd(ch * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    S.cw = cw; S.ch = ch; S.dpr = dpr;
    S.compact = cw < 1000;
    S.visW = cw / S.zoom; S.visH = ch / S.zoom;
    S.cam.x = clamp(S.cam.x, 0, Math.max(0, WW - S.visW));
    S.cam.y = clamp(S.cam.y, 0, Math.max(0, WH - S.visH));
    if (HDR) { try { HDR.resize(); } catch (e) { } }
  }
  window.addEventListener('resize', function () { if (S.open) { resize(); updateCamera(0, false); } });

  function enter(opts) {
    opts = opts || {};
    S.open = true; root.classList.add('show');
    window.__HUB_ACTIVE = true;
    try { Loop.setPause('hub', true); } catch (e) { }
    try { if (document.documentElement.classList.contains('title-open')) hideTitle(); } catch (e) { }
    try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (e) { }
    if (HD_ON && !HDR) initHd();
    resize();
    var pos = null, lockId = null;
    if (opts.fromInterior) {
      var p = null;
      for (var i = 0; i < PORTALS.length; i++) if (PORTALS[i].mapId === opts.fromInterior) { p = PORTALS[i]; break; }
      if (p) { pos = { x: p.exitX, y: p.exitY }; lockId = p.id; }
    }
    if (!pos && opts.portalId) {
      var p2 = PORTAL_BY_ID[opts.portalId];
      if (p2) { pos = { x: p2.exitX, y: p2.exitY }; lockId = p2.id; }
    }
    if (!pos && !opts.keepPos) {
      var saved = loadPos();
      if (saved) pos = { x: saved.x, y: saved.y };
    }
    if (!pos) pos = { x: S.px || WD.spawn.x, y: S.py || WD.spawn.y };
    if (!canStand(pos.x, pos.y)) pos = { x: WD.spawn.x, y: WD.spawn.y };
    S.px = pos.x; S.py = pos.y;
    S.dir = 'SW'; S.base = 'sw'; S.flip = false; S.moving = false; S.animT = 0;
    S.path = null; S.joy = null; S.keys = {}; S.stuck = 0; S.boostOn = false; S.boostT = 0;
    S.near = null; S.modal = null; S.bigMap = false; S.tapRing = null; S.talk = null; S.pendingTalk = null;
    S.transitioning = false; S.lockId = lockId;
    S.lookX = 0; S.lookY = 0; S.faceVx = 0; S.faceVy = 1;
    for (var k = 0; k < PORTALS.length; k++) { PORTALS[k]._inside = false; S.dwell[PORTALS[k].id] = 0; }
    /* 교직원은 홈으로 복귀, 영웅은 진입할 때마다 새로 랜덤 배치(10~14명) */
    NPCS.forEach(function (n) {
      n.x = n.homeX || n.x; n.y = n.homeY || n.y; n.tx = null; n.ty = null; n.pause = 0.5 + Math.random() * 2; n.moving = false; n.say = null; n.sayUntil = 0; n.dir = 'SW'; n.flip = false;
      if (!canStand(n.x, n.y)) {
        for (var t = 1; t <= 6; t++) {
          var found = false;
          for (var a = 0; a < 8 && !found; a++) { var gx = n.x + Math.cos(a * Math.PI / 4) * t * 24, gy = n.y + Math.sin(a * Math.PI / 4) * t * 24; if (canStand(gx, gy)) { n.x = gx; n.y = gy; found = true; } }
          if (found) break;
        }
      }
    });
    spawnHeroes();
    modalEl.classList.remove('show'); modalEl.innerHTML = '';
    bigMapEl.classList.remove('show');
    talkEl.classList.remove('show');
    S.zone = zoneAt(S.px, S.py);
    updateCamera(0, true);
    prefetchChunks();
    syncSfxBtn(); syncZoomBtn(); updatePrompt();
    PERF.n = 0; PERF.i = 0; S.lastNowMs = performance.now(); S.lastT = S.lastNowMs;
    if (!S.raf) S.raf = requestAnimationFrame(tick);
    if (opts.fromInterior) savePos();
  }
  function pause() {
    S.open = false;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    S.keys = {}; S.joy = null; ptr = null; hideJoy();
    updatePrompt();
  }
  function hide() { root.classList.remove('show'); }

  /* ---------------------------------------------------------------- 검증 API */
  window.__v43 = {
    get version() { return 'v44'; },
    get active() { return !!S.open; },
    get player() { return { x: S.px, y: S.py, dir: S.dir, base: S.base, flip: S.flip, moving: S.moving, animT: S.animT, speed: S.curSpeed || PLR.speed }; },
    get cam() { return { x: S.cam.x, y: S.cam.y, targetX: S.camTarget.x, targetY: S.camTarget.y, zoom: S.zoom, visW: S.visW, visH: S.visH }; },
    get zoom() { return S.zoom; },
    get scene() { try { return window.__sceneManager ? window.__sceneManager.scene : 'world'; } catch (e) { return 'world'; } },
    get world() { return { w: WW, h: WH, chunk: CH, chunkCols: CCOLS, chunkRows: CROWS, gridCols: GW, gridRows: GH }; },
    get modalOpen() { return !!S.modal; },
    get modalKind() { return S.modal ? S.modal.kind : null; },
    get modalText() { return S.modal ? S.modal.text : ''; },
    get bigMapOpen() { return !!S.bigMap; },
    get toast() { return S.toastText; },
    get near() { return S.near ? S.near.id : null; },
    get transitioning() { return !!S.transitioning; },
    get lockedPortal() { return S.lockId; },
    get zoneName() { return S.zone; },
    get debug() { return isDebug(); },
    setDebug(v) { window.__V43_DEBUG = !!v; },
    toggleDebug() { window.__V43_DEBUG = !isDebug(); return isDebug(); },
    get path() { return S.path ? S.path.map(function (p) { return { x: rnd(p.x), y: rnd(p.y) }; }) : []; },
    get pathLen() { return S.pathLen || 0; },
    stats: getStats,
    order() { return lastEnts.slice(); },
    fadedObjects() { return fadedList.slice(); },
    teleport(x, y) {
      S.px = x; S.py = y; S.path = null; S.boostOn = false; S.moving = false; S.stuck = 0;
      S.lockId = null; S.tapRing = null; S.lookX = 0; S.lookY = 0;
      for (var i = 0; i < PORTALS.length; i++) PORTALS[i]._inside = false;
      updateCamera(0, true); S.zone = zoneAt(x, y);
      return true;
    },
    walkableAt(x, y) { return canStand(x, y); },
    pathTo(x, y) { var r = findPath(S.px, S.py, x, y, null); return r ? { len: rnd(r.len), pts: r.pts.map(function (p) { return { x: rnd(p.x), y: rnd(p.y) }; }) } : null; },
    portals() {
      return PORTALS.map(function (p) {
        return { id: p.id, x: p.x, y: p.y, rx: p.rx, ry: p.ry, exitX: p.exitX, exitY: p.exitY, to: p.to || null, mapId: p.mapId || null, locked: !!p.locked, label: p.label || null, dwell: Math.round((S.dwell[p.id] || 0) * 1000) / 1000 };
      });
    },
    npcs() { return NPCS.map(function (n) { return { id: n.id, name: n.name, x: Math.round(n.x * 10) / 10, y: Math.round(n.y * 10) / 10, homeX: n.homeX, homeY: n.homeY, moving: !!n.moving, dir: n.dir, flip: !!n.flip, interactR: n.interactR, prompt: n.prompt, say: n.say || null, sayUntil: Math.round(n.sayUntil || 0) }; }); },
    staff() { return NPCS.map(function (n) { return { id: n.id, name: n.name, x: n.x, y: n.y, homeX: n.homeX, homeY: n.homeY, homeR: n.homeR, speed: n.speed, moving: !!n.moving, dir: n.dir, walk: canStand(n.x, n.y), say: n.say || null, tx: n.tx, ty: n.ty, pause: Math.round((n.pause || 0) * 100) / 100, animT: n.animT || 0 }; }); },
    heroes() { return S.heroes.map(function (h) { return { id: h.id, key: h.key, name: h.name, attr: h.attr, job: h.job, trait: h.trait, color: h.color, x: Math.round(h.x * 10) / 10, y: Math.round(h.y * 10) / 10, homeX: Math.round(h.homeX), homeY: Math.round(h.homeY), homeR: h.homeR, speed: h.speed, moving: !!h.moving, dir: h.dir, flip: !!h.flip, walk: canStand(h.x, h.y), animT: Math.round(h.animT * 1000) / 1000, pause: Math.round(h.pause * 100) / 100, lines: h.lines.slice(), lineIdx: h.lineIdx, say: h.say || null, sayUntil: Math.round(h.sayUntil || 0), holdUntil: Math.round(h.holdUntil || 0) }; }); },
    get talkState() {
      if (!S.talk) return null;
      var h = S.talk.ref;
      return { open: true, id: h.id, name: h.name, sub: h.attr + ' · ' + h.job + ' · ' + h.trait, lineIdx: h.lineIdx, line: heroLine(h), lines: h.lines.slice(), domShown: talkEl.classList.contains('show'), text: talkText.textContent, bubble: h.say }; 
    },
    bubbles() {
      var out = [], nowMs = performance.now(), i;
      for (i = 0; i < S.heroes.length; i++) { var h = S.heroes[i]; if (h.say && (nowMs < h.sayUntil || (S.talk && S.talk.ref === h))) out.push({ kind: 'hero', id: h.id, name: h.name, text: h.say, active: !!(S.talk && S.talk.ref === h) }); }
      for (i = 0; i < NPCS.length; i++) { var n = NPCS[i]; if (n.say && nowMs < n.sayUntil) out.push({ kind: 'npc', id: n.id, name: n.name, text: n.say, active: false }); }
      return out;
    },
    talkTo(id) {
      for (var i = 0; i < S.heroes.length; i++) if (S.heroes[i].id === id || S.heroes[i].key === id || S.heroes[i].name === id) { talkTo(S.heroes[i]); return true; }
      return false;
    },
    nextLine() { return nextTalkLine(); },
    closeTalk() { return closeTalk(); },
    respawnHeroes() { spawnHeroes(); return S.heroes.length; },
    heroTries() { return S.heroTries; },
    linePoolAll() { return HEROES.map(function (h) { return { key: h.key, name: h.name, attr: h.attr, job: h.job, trait: h.trait, lines: h.lines }; }); },
    heroDialogueFor(key) { var h = HEROES.filter(function (x) { return x.key === key; })[0]; return h ? heroLinePool(h) : null; },
    students() { return S.students.map(function (s) { return { id: s.id, x: rnd(s.x), y: rnd(s.y), homeX: s.homeX, homeY: s.homeY }; }); },
    interact() { if (S.near) { doInteract(S.near); return true; } return false; },
    interactId(id) { for (var i = 0; i < NPCS.length; i++) if (NPCS[i].id === id) { doInteract(makeNear('npc', NPCS[i])); return true; } for (var j = 0; j < S.heroes.length; j++) if (S.heroes[j].id === id) { doInteract(makeNear('hero', S.heroes[j])); return true; } return false; },
    modalButtons() { return Array.prototype.map.call(modalEl.querySelectorAll('button'), function (b) { return b.textContent.trim(); }); },
    clickModal(act) { var b = modalEl.querySelector('[data-act="' + act + '"]'); if (b) { b.click(); return true; } return false; },
    closeModal() { closeModal(); },
    openBigMap() { openBigMap(); },
    closeBigMap() { closeBigMap(); },
    toggleZoom() { return setZoom(S.zoom === CAM.zoomDefault ? CAM.zoomWide : CAM.zoomDefault); },
    setZoom(z) { return setZoom(z); },
    objects() { return OBJ.map(function (o) { return { id: o.id, assetKey: o.assetKey, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, footY: o.footY, colliders: o.colliders.length, fadeWhenBehind: !!o.fadeWhenBehind, fadeAlpha: o.fadeAlpha }; }); },
    object(id) {
      var o = OBJ_BY_ID[id]; if (!o) return null;
      return { id: o.id, assetKey: o.assetKey, kind: o.kind, x: o.x, y: o.y, w: o.w, h: o.h, footY: o.footY, alpha: Math.round(S.alpha[o.id] * 1000) / 1000, bbox: o.bbox };
    },
    toScreen(x, y) {
      var r = canvas.getBoundingClientRect();
      return [(x - S.cam.x) * S.zoom + r.left, (y - S.cam.y) * S.zoom + r.top];
    },
    tapWorld(x, y) { onTapWorld(x, y); },
    mmRect() { return mmRect(); },
    assets() { return { loaded: Object.keys(IMG), keys: Object.keys((MANIFEST.assets || {})), atlas: { complete: ATLAS.complete, w: ATLAS.naturalWidth, h: ATLAS.naturalHeight, src: ATLAS.src.split('/').pop() } }; },
    rigInfo() { return { ready: !!(RIG.complete && RIG.naturalWidth), w: RIG.naturalWidth, h: RIG.naturalHeight, frames: RIG_FRAMES, cell: RIG_CELL, fallback: Object.keys(RIG_FB).length, commanderCell: 112, commanderDisp: CMD44_SIZE }; },
    groundInfo() { var g = IMG.ground_world; return { ready: groundReady(), w: g ? g.naturalWidth : 0, h: g ? g.naturalHeight : 0, chunks: CHUNKS.size }; },
    mapsInfo() { return { mm: MM_BASE ? { w: MM_BASE.width, h: MM_BASE.height } : null, big: BIG_BASE ? { w: BIG_BASE.width, h: BIG_BASE.height } : null }; },
    walkSpec() { var w = CHAR.commander && CHAR.commander.def && CHAR.commander.def.walk; return { speed: PLR.speed, boostSpeed: PLR.boostSpeed, frames: w ? w.n : 0, dur: w ? w.dur : 0, frameW: w ? w.frameW : 0, feet: w ? (w.feet || 0) : 0, disp: CMD44_SIZE, sprite: CHAR.commander ? Object.keys(CHAR.commander.walk) : [] }; },
    heroRig() { return S.heroes.map(function (h) { return { id: h.id, key: h.key, rigIdx: h.rigIdx, rigRow: h.rigRow, fallback: !!RIG_FB[h.rigIdx] }; }); },
    portalNorm(id) { var p = PORTAL_BY_ID[id]; return p ? portalNorm(p, S.px, S.py) : -1; },
    hd() { return (HDR && HDR.active) ? { stats: HDR.stats(), time: HDR.getTime(), project: HDR.project, pick: HDR.pick } : null; },
    hdProject(x, y, h) { return (HDR && HDR.active) ? HDR.project(x, y, h) : null; },
    hdPick(sx, sy) { return (HDR && HDR.active) ? HDR.pick(sx, sy) : null; },
    hdSetTime(t) { return (HDR && HDR.active) ? HDR.setTime(t) : null; }
  };
  window.DAWorldV43 = { enter: enter, pause: pause, hide: hide, savePos: savePos, isOpen: function () { return !!S.open; }, root: root };

  if (HD_ON) { try { initHd(); } catch (e) { console.warn('[hd2d] init 실패 → 2D 폴백', e); HDR = null; } }
  loadManifest();
  ensureMaps();
})();
