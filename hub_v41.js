/* =====================================================================
   디펜스 아카데미 v42 — 아카데미 탐험 허브 엔진 (hub_v41.js)
   ---------------------------------------------------------------------
   · index.html 본체 스크립트 뒤에 로드 (맵 데이터는 data/hub_data.js?v=42).
   · v42: 광장 rev4(대각선 훈련장 관문·4속성 전용 입구 6포탈·표지판 모달 제거) · 지휘관 ⑥ 걷기 6프레임 스트립(108ms, 170px/s, bob 0) · 허브 효과음 토글 버튼
   · 6맵(광장·불/물/땅/바람 기숙사·훈련장) 걷기 탐험 · 포탈 · 표지판 · NPC(발터/실습교관)
   · 훈련장 기능: ① 영웅 테스트(MODE='lab') ② 시나리오 복습(MODE='practice')
   · 두 연습 모드 모두 localStorage 스냅샷 백업/복원 + saveSnap/clearSnap 차단으로
     저장 데이터(da_save_v28·영입·무한모드 기록·ep:*:done·round)를 전혀 건드리지 않는다.
   · 맵 교체는 data/hub_data.js 의 해당 dorm_* 객체(image·walkPoly·obstacles·portals·spawns)만 수정.
   ===================================================================== */
(function () {
  'use strict';
  const HD = window.DA_HUB_DATA;
  if (!HD || !HD.maps) { console.error('[hub_v41] data/hub_data.js 가 필요합니다'); return; }

  const VW = HD.view.w, VH = HD.view.h;
  const FEET = 493 / 512;
  const FLAGS = { 불: '#C23B2A', 물: '#2F63C0', 땅: '#6C8A3A', 바람: '#35C4A8' };
  const $id = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------------------------------------------------------------- CSS */
  const CSS = `
#hubV41{position:fixed;inset:0;z-index:58;display:none;background:#0c0f0e;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,sans-serif}
#hubV41.show{display:block}
body.need-rotate #hubV41,body.need-rotate #labPanel,body.need-rotate #practiceBar,body.need-rotate #prResult{visibility:hidden!important}
#hubCanvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#hubTop{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) 0 calc(10px + env(safe-area-inset-left,0px));pointer-events:none;z-index:5}
#hubLoc{display:flex;flex-direction:column;gap:3px;max-width:56vw;pointer-events:none}
#hubLoc .badge{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;border:2px solid #c8922f;background:rgba(18,14,10,.86);color:#ffe4a6;font:900 15px/1.1 system-ui,sans-serif;box-shadow:0 2px 8px #0008;width:max-content;max-width:100%}
#hubLoc .sub{padding:3px 10px;border-radius:8px;background:rgba(12,10,8,.68);color:#f4ead0;font:700 11.5px/1.35 system-ui,sans-serif;text-shadow:0 1px 2px #000;width:max-content;max-width:100%}
#hubBtns{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end;pointer-events:auto;max-width:64vw}
#hubBtns button{padding:7px 11px;border-radius:999px;border:1.5px solid rgba(201,168,90,.85);background:rgba(14,12,18,.82);color:#ffe9b0;font:800 12.5px/1.1 system-ui,sans-serif;cursor:pointer;white-space:nowrap;box-shadow:0 2px 6px #0007;touch-action:manipulation}
#hubBtns button:active{transform:scale(.96)}
#hubBtns button.pri{border-color:#f5d57a;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410}
#hubPrompt{position:absolute;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:none;z-index:6}
#hubPrompt.show{display:block}
#hubPrompt button{padding:11px 22px;border-radius:999px;border:2px solid #f5d57a;background:rgba(22,17,12,.92);color:#ffe9b0;font:800 15px/1.1 system-ui,sans-serif;box-shadow:0 3px 12px #000a;cursor:pointer;white-space:nowrap}
#hubHint{position:absolute;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));padding:4px 9px;border-radius:8px;background:rgba(10,10,8,.55);color:#efe4cb;font:700 11px/1.25 system-ui,sans-serif;pointer-events:none;z-index:4}
#hubToast{position:absolute;left:50%;top:calc(68px + env(safe-area-inset-top,0px));transform:translateX(-50%) translateY(-6px);opacity:0;transition:opacity .18s,transform .18s;padding:10px 18px;border-radius:12px;border:2px solid #c8922f;background:rgba(18,14,10,.94);color:#fff2cf;font:800 14.5px/1.4 system-ui,sans-serif;max-width:min(640px,88vw);text-align:center;pointer-events:none;z-index:8;white-space:pre-line}
#hubToast.show{opacity:1;transform:translateX(-50%) translateY(0)}
#hubFade{position:absolute;inset:0;background:#0a0d0c;opacity:0;pointer-events:none;z-index:9}
#hubModal{position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(5,7,7,.72)}
#hubModal.show{display:flex}
.hmPanel{width:min(580px,94vw);max-height:92dvh;overflow:auto;border-radius:16px;border:3px solid #c8922f;background:linear-gradient(180deg,#2a231c 0%,#1b1612 60%,#120f0c 100%);box-shadow:0 0 0 2px #0d0906,0 14px 34px #000c;padding:14px 14px 12px;color:#f6ecd6;font-family:system-ui,sans-serif}
.hmTitle{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;font:900 18px/1.25 "Noto Serif CJK KR","Noto Serif KR",serif;color:#ffe4a6}
.hmTitle button{padding:4px 10px;border-radius:8px;border:1.5px solid #c8922f;background:#2a1f16;color:#ffe9b0;font:800 12px/1 system-ui,sans-serif;cursor:pointer}
.hmTitle small{font:700 12px/1 system-ui,sans-serif;color:#cbbf9f;margin-left:6px}
.hmText{font:600 13.5px/1.65 system-ui,sans-serif;color:#f3ead4;margin:0 0 10px;white-space:pre-line}
.hmBtns{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:10px}
.hmBtn{padding:10px 14px;border-radius:10px;border:2px solid #1f1712;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410;font:800 13.5px/1.1 system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #141018;white-space:nowrap}
.hmBtn.sec{background:linear-gradient(180deg,#4a3a2c,#2c2118);color:#ffe9b0;border-color:#c8922f}
.hmBtn:active{transform:translateY(2px);box-shadow:none}
.hmBtn:disabled{opacity:.42;cursor:default}
.hubDorms{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.hubDorm{display:flex;align-items:center;gap:9px;padding:10px 10px;border-radius:12px;border:2px solid rgba(255,255,255,.2);background:rgba(0,0,0,.32);color:#fff3dc;cursor:pointer;text-align:left;font:800 14.5px/1.25 system-ui,sans-serif}
.hubDorm:active{transform:scale(.98)}
.hubDorm .flag{width:28px;height:22px;border-radius:3px;flex:none;border:2px solid #f9ecd0}
.hubDorm small{display:block;font:600 11px/1.3 system-ui,sans-serif;color:#e2d4b8;margin-top:2px}
.hubList{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.hubList .hmBtn{justify-content:flex-start;text-align:left}
.hubHelpList{font:600 13px/1.7 system-ui,sans-serif;color:#f3ead4;margin:0;padding-left:18px}
.hubHelpList b{color:#ffe4a6}
#hubJoy{position:absolute;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;border:2px solid rgba(255,233,176,.55);background:rgba(16,14,10,.32);display:none;pointer-events:none;z-index:7}
#hubJoy i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(255,225,150,.72);border:2px solid #fff3cc;box-shadow:0 2px 8px #0008}
/* ---- 시나리오 복습 ---- */
.prOpts{display:flex;flex-direction:column;gap:5px;margin:0 0 10px}
.prOptRow{display:flex;align-items:center;gap:8px}
.prOptRow>span{flex:none;width:44px;font:800 12px/1 system-ui,sans-serif;color:#f5d57a}
.prCh{font:800 12px/1.2 system-ui,sans-serif;color:#f5d57a;margin:8px 0 4px;letter-spacing:.03em}
.prGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.prStage{display:flex;flex-direction:column;gap:3px;align-items:flex-start;padding:8px 10px;border-radius:10px;border:2px solid #5a4830;background:rgba(0,0,0,.3);color:#f4ead4;font:800 13px/1.25 system-ui,sans-serif;cursor:pointer;text-align:left}
.prStage.cl{border-color:#c8922f;background:rgba(80,56,20,.35)}
.prStage small{font:700 10.5px/1.2 system-ui,sans-serif;color:#9fe3a8}
.prStage:disabled{opacity:.45;cursor:default}
.prStage:disabled small{color:#cbbf9f}
#practiceBar{position:fixed;left:50%;top:calc(5px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:45;display:none;align-items:center;gap:8px;padding:5px 6px 5px 12px;border-radius:999px;border:2px solid #f5d57a;background:rgba(24,18,12,.92);color:#ffe9b0;font:800 12px/1.1 system-ui,sans-serif;box-shadow:0 3px 10px #0009;white-space:nowrap;max-width:96vw}
body.practice-mode #practiceBar{display:flex}
#practiceBar .pdot{width:8px;height:8px;border-radius:50%;background:#7ee06a;box-shadow:0 0 6px #7ee06a;flex:none}
#practiceBar b{overflow:hidden;text-overflow:ellipsis}
#practiceBar button{padding:5px 10px;border-radius:999px;border:1.5px solid #c8922f;background:#2a1f16;color:#ffe9b0;font:800 12px/1 system-ui,sans-serif;cursor:pointer;flex:none}
body.practice-mode #toTitle,body.practice-mode #rosterBtn,body.practice-mode #pauseBtn,body.practice-mode #hubBtn{display:none!important}
@media (orientation:landscape) and (max-height:520px){body.practice-mode #main{padding-top:40px}}
#prResult{position:fixed;inset:0;z-index:52;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(5,7,7,.74)}
#prResult.show{display:flex}
#prResult .hmPanel{width:min(560px,94vw)}
.prBadge{font:800 11px/1 system-ui,sans-serif;color:#c8ffd0;border:1.5px solid #3d7a4a;background:rgba(20,50,28,.6);padding:4px 8px;border-radius:999px}
/* ---- 영웅 테스트 (lab) ---- */
body.lab-mode{max-width:none!important;padding:0!important;background:#0b1210!important;overflow:hidden!important}
body.lab-mode #topLine,body.lab-mode #infoRow,body.lab-mode #mid,body.lab-mode #side,body.lab-mode #pick,body.lab-mode #synbar,body.lab-mode #synPop,body.lab-mode #banner,body.lab-mode #pauseBtn,body.lab-mode #zoom,body.lab-mode #bar,body.lab-mode #ucBack,body.lab-mode #unitCard,body.lab-mode #deck{display:none!important}
body.lab-mode #app{display:block!important;height:100vh;margin:0;padding:0}
body.lab-mode #main{height:100vh}
body.lab-mode #cw{height:100vh!important;display:flex;align-items:center;justify-content:center}
body.lab-mode #cvw{border-radius:0!important;background:#0b1210;margin:0 auto}
#labPanel{position:fixed;top:0;right:0;bottom:0;width:340px;max-width:42vw;z-index:46;display:none;flex-direction:column;background:linear-gradient(180deg,#1d1913 0%,#14110d 100%);border-left:3px solid #c8922f;color:#f4ead4;font-family:system-ui,sans-serif;box-shadow:-6px 0 18px #0008}
body.lab-mode #labPanel{display:flex}
#labHead{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 10px;border-bottom:2px solid #3a2c1c;flex:none}
#labHead b{font:900 14px/1.2 system-ui,sans-serif;color:#ffe4a6}
#labHead small{display:block;font:700 10.5px/1.35 system-ui,sans-serif;color:#c8ffd0;margin-top:2px}
#labHead button{padding:6px 10px;border-radius:8px;border:2px solid #1f1712;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410;font:800 12px/1 system-ui,sans-serif;cursor:pointer;flex:none}
#labBody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 9px 8px;display:flex;flex-direction:column;gap:6px}
.labSec{border:1.5px solid #4a3a26;border-radius:10px;padding:5px 7px 6px;background:rgba(0,0,0,.22);flex:none}
.labSec h4{margin:0 0 5px;font:800 11.5px/1.25 system-ui,sans-serif;color:#f5d57a;letter-spacing:.01em}
.labChips{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:5px}
.labChip{padding:4px 8px;border-radius:999px;border:1.5px solid #6a5638;background:#241c14;color:#e9dcc0;font:800 11px/1 system-ui,sans-serif;cursor:pointer}
.labChip.on{border-color:#f5d57a;background:#f2c14e;color:#3a2410}
#labSearch{width:100%;padding:5px 8px;border-radius:8px;border:1.5px solid #6a5638;background:#1c1610;color:#f4ead4;font:700 12px/1.2 system-ui,sans-serif;margin-bottom:4px}
#labGrid::-webkit-scrollbar{width:6px}#labGrid::-webkit-scrollbar-thumb{background:#6a5638;border-radius:3px}
#labGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;max-height:142px;overflow-y:auto;padding:2px}
.labUnit{display:flex;align-items:center;gap:4px;padding:3px 4px;border-radius:7px;border:1.5px solid #5a4830;background:#221b13;color:#f4ead4;font:800 10.5px/1.1 system-ui,sans-serif;cursor:pointer;text-align:left;min-width:0}
.labUnit.on{border-color:#ffe58f;background:#4a3a1c;box-shadow:0 0 0 1px #ffe58f}
.labUnit i{flex:none;width:20px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:10px;font-weight:900;color:#120b05}
.labUnit span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.labUnit small{margin-left:auto;flex:none;font:800 9.5px/1 system-ui,sans-serif;color:#ffd36b}
.labRow{display:flex;flex-wrap:wrap;gap:5px}
.labBtn{flex:1 1 auto;padding:7px 8px;border-radius:9px;border:2px solid #1f1712;background:linear-gradient(180deg,#ffe58f,#e0a83a);color:#3a2410;font:800 12px/1.1 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 0 #141018;white-space:nowrap}
.labBtn.sec{background:linear-gradient(180deg,#4a3a2c,#2c2118);color:#ffe9b0;border-color:#c8922f}
.labBtn.on{outline:2px solid #7ee06a;outline-offset:1px}
.labBtn:disabled{opacity:.45;cursor:default}
#labDps{width:100%;border-collapse:collapse;font:700 11px/1.25 system-ui,sans-serif}
#labDps th,#labDps td{padding:3px 4px;border-bottom:1px solid #3a2c1c;text-align:right}
#labDps th:first-child,#labDps td:first-child{text-align:left}
#labDps th{color:#f5d57a}
#labDps tfoot td{color:#ffe4a6;font-weight:900;border-top:2px solid #6a5638}
.labNote{font:700 10.5px/1.4 system-ui,sans-serif;color:#cbbf9f;margin:0 0 4px}
#labSelInfo{font:800 11.5px/1.35 system-ui,sans-serif;color:#c8ffd0;margin-top:5px}
@media (max-height:520px){#labPanel{width:min(340px,44vw)}#labBody{padding:6px 8px 8px;gap:6px}#labGrid{max-height:128px}.labSec{padding:5px 6px}}
@media (max-width:760px){#hubLoc .sub{display:none}}
`;
  (function () {
    const st = document.createElement('style'); st.id = 'hubV41Style'; st.textContent = CSS;
    document.head.appendChild(st);
  })();

  /* ---------------------------------------------------------------- DOM */
  const root = document.createElement('div');
  root.id = 'hubV41';
  root.setAttribute('role', 'application');
  root.setAttribute('aria-label', '아카데미 탐험 허브');
  root.innerHTML =
    '<canvas id="hubCanvas" aria-label="아카데미 탐험 맵"></canvas>' +
    '<div id="hubTop">' +
      '<div id="hubLoc"><span class="badge"><span aria-hidden="true">🏫</span><b id="hubLocName">중앙 광장</b></span><span class="sub" id="hubLocSub"></span></div>' +
      '<div id="hubBtns">' +
        '<button type="button" id="hubSfxBtn" aria-label="효과음 음소거·볼륨 전환" title="효과음 음소거·볼륨 전환">🔊</button>' +
        '<button type="button" id="hubGoFight" class="pri">⚔️ 출격(전투)</button>' +
        '<button type="button" id="hubFast">🧭 빠른이동</button>' +
        '<button type="button" id="hubHelp">❓ 도움말</button>' +
        '<button type="button" id="hubTitle">✕ 타이틀</button>' +
      '</div>' +
    '</div>' +
    '<div id="hubPrompt"><button type="button" id="hubPromptBtn"></button></div>' +
    '<div id="hubHint">이동: 바닥 탭 · 드래그 조이스틱 · WASD/방향키 &nbsp;|&nbsp; 상호작용: E / Enter</div>' +
    '<div id="hubJoy"><i></i></div>' +
    '<div id="hubToast" role="status" aria-live="polite"></div>' +
    '<div id="hubFade"></div>' +
    '<div id="hubModal" role="dialog" aria-modal="true"></div>';
  document.body.appendChild(root);

  const labPanel = document.createElement('aside');
  labPanel.id = 'labPanel';
  labPanel.setAttribute('aria-label', '영웅 테스트 패널');
  labPanel.innerHTML =
    '<div id="labHead">' +
      '<div><b>⚔️ 영웅 테스트</b><small>연습 모드 · 보상/진행도 무영향</small></div>' +
      '<button type="button" id="labExit">✕ 훈련장으로</button>' +
    '</div>' +
    '<div id="labBody">' +
      '<div class="labSec">' +
        '<h4>① 유닛 선택 — 56종 (영웅 40 + 일반병 16)</h4>' +
        '<input id="labSearch" type="search" placeholder="이름 검색 (예: 루크, 불검병)" autocomplete="off" aria-label="유닛 이름 검색">' +
        '<div class="labChips" id="labElChips"></div>' +
        '<div class="labChips" id="labCostChips"></div>' +
        '<div id="labGrid"></div>' +
        '<div id="labSelInfo">유닛을 고른 뒤 보드 아래쪽 아군 영역(아래 5줄)을 탭하세요. 배치된 유닛을 다시 탭하면 치워져요.</div>' +
      '</div>' +
      '<div class="labSec">' +
        '<h4>② 훈련 더미 (HP 50,000 · 이동/공격 없음)</h4>' +
        '<div class="labRow" id="labDummyRow">' +
          '<button type="button" class="labBtn sec" data-n="1">더미 1</button>' +
          '<button type="button" class="labBtn sec" data-n="2">더미 2</button>' +
          '<button type="button" class="labBtn sec" data-n="3">더미 3</button>' +
        '</div>' +
        '<div class="labRow" style="margin-top:5px">' +
          '<button type="button" class="labBtn" id="labStart">▶ 전투 시작</button>' +
          '<button type="button" class="labBtn sec" id="labReset">🔄 리셋</button>' +
          '<button type="button" class="labBtn sec" id="labClear">🧹 배치 비우기</button>' +
          '<button type="button" class="labBtn sec" id="labSpeed">속도 1×</button>' +
        '</div>' +
      '</div>' +
      '<div class="labSec">' +
        '<h4>③ 실시간 피해량 · DPS</h4>' +
        '<div class="labNote" id="labStatus">대기 중 — 유닛을 배치하고 [전투 시작]을 누르세요.</div>' +
        '<table id="labDps"><thead><tr><th>유닛</th><th>누적 피해</th><th>DPS</th></tr></thead><tbody></tbody><tfoot></tfoot></table>' +
      '</div>' +
    '</div>';
  document.body.appendChild(labPanel);

  const prBar = document.createElement('div');
  prBar.id = 'practiceBar';
  prBar.setAttribute('role', 'status');
  prBar.innerHTML = '<i class="pdot"></i><b id="prBarText">📖 연습 모드 · 보상/진행도 무영향</b><button type="button" id="prExitBtn">✕ 훈련장으로</button>';
  document.body.appendChild(prBar);

  const prResult = document.createElement('div');
  prResult.id = 'prResult';
  document.body.appendChild(prResult);

  const canvas = $id('hubCanvas');
  const ctx = canvas.getContext('2d');

  /* ---------------------------------------------------------------- 스프라이트·배경 */
  const SPR = {}, BG = {};
  function loadSpr(key) {
    if (SPR[key]) return SPR[key];
    const def = HD.chars[key]; if (!def) return null;
    const o = { def, img: {}, walkImg: {} };
    for (const k in def) {
      if (k === 'size' || k === 'feet') continue;
      if (k === 'walk') {   /* v42: 6프레임 걷기 스트립(1152×192) — 문자열 값만 이미지로 로드 */
        for (const d in def.walk) {
          if (typeof def.walk[d] !== 'string') continue;
          const im = new Image(); im.src = def.walk[d]; o.walkImg[d] = im;
        }
        continue;
      }
      if (typeof def[k] !== 'string') continue;
      const im = new Image(); im.src = def[k]; o.img[k] = im;
    }
    SPR[key] = o; return o;
  }
  function ensureBg(map) {
    if (BG[map.id]) return BG[map.id];
    const im = new Image(); im.src = map.image; BG[map.id] = im; return im;
  }
  loadSpr('commander'); loadSpr('walter'); loadSpr('instructor');
  for (const id in HD.maps) ensureBg(HD.maps[id]);

  /* ---------------------------------------------------------------- 허브 상태 */
  const S = {
    open: false, mapId: null, map: null,
    px: 640, py: 520, dir: 'SW', base: 'sw', flip: false, moving: false, animT: 0,
    target: null, stuck: 0, joy: null, keys: {}, arm: {}, cooldown: 0,
    trans: null, modal: null, near: null, tapRing: null,
    lastT: 0, raf: 0,
    dpr: 1, scale: 1, camX: 0, camY: 0, visW: VW, visH: VH, cw: VW, ch: VH
  };

  function walkable(map, x, y) {
    if (!map) return false;
    if (x < 2 || y < 2 || x > VW - 2 || y > VH - 2) return false;
    let inside = false;
    for (const poly of (map.walkPoly || [])) { if (inPoly(poly, x, y)) { inside = true; break; } }
    if (!inside) return false;
    for (const o of (map.obstacles || [])) {
      if (o.type === 'circle') { const dx = x - o.x, dy = y - o.y; if (dx * dx + dy * dy < o.r * o.r) return false; }
      else if (o.type === 'ellipse') { const dx = (x - o.x) / o.rx, dy = (y - o.y) / o.ry; if (dx * dx + dy * dy < 1) return false; }
      else if (o.type === 'rect') { if (x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h) return false; }
    }
    for (const n of (map.npcs || [])) { if (n.solid) { const dx = x - n.x, dy = y - n.y; if (dx * dx + dy * dy < n.solid * n.solid) return false; } }
    return true;
  }
  function inPoly(poly, x, y) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function playSfx(kind) { try { if (typeof sfx === 'function') sfx(kind); } catch (e) { } }
  let toastTimer = 0;
  function hubToast(msg, ms) {
    const el = $id('hubToast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms || 2600);
  }
  function resize() {
    if (!S.open) return;
    const cw = Math.max(200, root.clientWidth || window.innerWidth);
    const ch = Math.max(160, root.clientHeight || window.innerHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    S.cw = cw; S.ch = ch; S.dpr = dpr;
    const sc = Math.max(cw / VW, ch / VH);      /* cover-fit: 맵 밖 여백 0 */
    S.scale = sc; S.visW = cw / sc; S.visH = ch / sc;
    S.camX = clamp(S.camX, 0, Math.max(0, VW - S.visW));
    S.camY = clamp(S.camY, 0, Math.max(0, VH - S.visH));
  }
  window.addEventListener('resize', () => { if (S.open) resize(); });

  function subLine(map) {
    let s = map.sub || '';
    try {
      if (map.element && typeof U !== 'undefined' && Array.isArray(U)) {
        const hs = U.filter((u) => u.el === map.element && !u.basic).map((u) => u.n);
        if (hs.length) s += ' · 소속 영웅: ' + hs.slice(0, 5).join(' · ') + (hs.length > 5 ? ' 외 ' + (hs.length - 5) + '명' : '');
      }
    } catch (e) { }
    if (map.artNote) s += ' · 임시 아트';
    return s;
  }
  function updateLocUI() {
    const map = S.map; if (!map) return;
    const n = $id('hubLocName'), s = $id('hubLocSub');
    if (n) n.textContent = map.name;
    if (s) s.textContent = subLine(map);
  }

  function setMap(mapId, spawnKey) {
    const map = HD.maps[mapId]; if (!map) return false;
    S.mapId = mapId; S.map = map;
    const sp = (map.spawns && (map.spawns[spawnKey] || map.spawns.default)) || { x: VW / 2, y: VH * 0.75, dir: 'SW' };
    S.px = sp.x; S.py = sp.y;
    S.base = (sp.dir === 'NE') ? 'ne' : 'sw'; S.flip = false; S.dir = sp.dir || 'SW';
    S.target = null; S.joy = null; S.stuck = 0; S.moving = false; S.animT = 0; S.near = null; S.tapRing = null; S.keys = {};
    S.arm = {};
    for (const p of (map.portals || [])) {
      if (p.kind === 'walk') { const z = p.spot || p; S.arm[p.id] = Math.hypot(S.px - z.x, S.py - z.y) > z.r + 10; }
    }
    S.cooldown = 0.25;
    ensureBg(map); updateLocUI(); updatePrompt();
    return true;
  }

  function travel(to, spawnKey) {
    if (S.trans || !HD.maps[to]) return;
    /* v43b 후크: 내부 맵 → 광장 퇴장 시 씬 매니저가 있으면 월드 복귀를 위임(없으면 v42 그대로) */
    if (to === 'plaza' && S.mapId !== 'plaza' && window.__sceneManager && window.__sceneManager.onInteriorExit && window.__sceneManager.onInteriorExit(S.mapId)) { S.target = null; S.joy = null; S.moving = false; playSfx('click'); return; }
    S.trans = { stage: 'out', t: 0, to: to, spawn: spawnKey || 'default' };
    S.target = null; S.joy = null; S.moving = false;
    playSfx('click');
  }

  /* ---------------------------------------------------------------- 모달 */
  const modalEl = $id('hubModal');
  function openModal(kind, html) { S.modal = { kind: kind }; modalEl.innerHTML = html; modalEl.classList.add('show'); updatePrompt(); }
  function closeModal() { S.modal = null; modalEl.classList.remove('show'); modalEl.innerHTML = ''; updatePrompt(); }
  /* v44: v43 월드에서 toPractice()로 연 '시나리오 복습 선택 모달'만 닫았을 때 — 훈련장 내부 화면이 남지 않게
     씬 매니저로 복귀를 알린다(실제 연습 시작 시에는 PR.on=true 이므로 호출되지 않음). */
  function practicePeekDismiss() { if (!PR.on && window.__sceneManager && window.__sceneManager.onPracticeCancel) window.__sceneManager.onPracticeCancel(); }

  function openWalterModal() {
    openModal('walter', '<div class="hmPanel">' +
      '<div class="hmTitle"><span>💬 발터 <small>교직원</small></span><button type="button" data-act="close">✕ 닫기</button></div>' +
      '<p class="hmText">"어서 오렴, 지휘관. 이곳은 아카데미의 중앙 광장이란다.\n' +
      '왼쪽 아래 대각선 관문으로 걸어 나가면 훈련장, 네 기숙사는 각자의 문 앞으로 걸어 들어가면 된단다 — 왼쪽 언덕의 땅, 왼쪽 위 물, 오른쪽 위 불, 오른쪽 바람이지.\n' +
      '가운데 본관 문은 아직 닫혀 있으니 스토리를 기다리렴. 훈련이 필요하면 훈련장으로, 출격할 때가 되면 여기서 말을 걸어도 좋아."</p>' +
      '<div class="hmBtns">' +
        '<button type="button" class="hmBtn sec" data-act="close">닫기</button>' +
        '<button type="button" class="hmBtn sec" data-act="walter_training">🏋️ 훈련장으로</button>' +
        '<button type="button" class="hmBtn" data-act="walter_fight">⚔️ 출격(전투)</button>' +
      '</div></div>');
  }

  function openInstructorModal() {
    openModal('instructor', '<div class="hmPanel">' +
      '<div class="hmTitle"><span>💬 실습교관</span><button type="button" data-act="close">✕ 닫기</button></div>' +
      '<p class="hmText" id="instText">"훈련장에 온 걸 환영해요, 지휘관. 오늘은 무엇부터 해 볼까요?"</p>' +
      '<div class="hmBtns">' +
        '<button type="button" class="hmBtn sec" data-act="close">닫기</button>' +
        '<button type="button" class="hmBtn sec" data-act="inst_talk">💬 대화</button>' +
        '<button type="button" class="hmBtn sec" data-act="inst_practice">📖 시나리오 복습</button>' +
        '<button type="button" class="hmBtn" data-act="inst_lab">⚔️ 영웅 테스트</button>' +
      '</div></div>');
  }

  function openFastModal() {
    let b = '';
    for (const id of HD.order) {
      const m = HD.maps[id]; if (!m) continue;
      b += '<button type="button" class="hmBtn sec" data-act="fast:' + id + '">' + (id === S.mapId ? '📍 ' : '') + m.name + '</button>';
    }
    openModal('fast', '<div class="hmPanel">' +
      '<div class="hmTitle"><span>🧭 빠른이동</span><button type="button" data-act="close">✕ 닫기</button></div>' +
      '<p class="hmText">바로 가고 싶은 곳을 골라요.</p>' +
      '<div class="hubList">' + b + '</div>' +
      '<div class="hmBtns"><button type="button" class="hmBtn sec" data-act="close">닫기</button></div></div>');
  }

  function openHelpModal() {
    openModal('help', '<div class="hmPanel">' +
      '<div class="hmTitle"><span>❓ 아카데미 탐험 도움말</span><button type="button" data-act="close">✕ 닫기</button></div>' +
      '<ul class="hubHelpList">' +
        '<li><b>이동</b> — 바닥을 탭하면 그곳으로 걸어가고, 화면을 드래그하면 조이스틱이 나타나요. (PC: WASD / 방향키)</li>' +
        '<li><b>상호작용</b> — NPC·표지판·문에 가까이 가면 아래에 버튼이 떠요. 버튼을 누르거나 <b>E / Enter</b>.</li>' +
        '<li><b>훈련장</b> — 광장 왼쪽 다리 길로 걸어가면 입장. 실습교관에게 말을 걸어 <b>영웅 테스트</b>(56종·훈련 더미·실시간 DPS)와 <b>시나리오 복습</b>(깼던 스테이지 연습)을 할 수 있어요.</li>' +
        '<li><b>기숙사</b> — 광장에 문이 여섯 갈래 있어요. 각 문 앞의 링으로 걸어 들어가면 그 기숙사로 바로 들어가요(땅·물·불·바람). 본관 문은 아직 닫혀 있어요. 기숙사 왼쪽 문으로 광장에 돌아와요.</li>' +
        '<li><b>출격(전투)</b> — 상단 버튼으로 스토리 전투 화면으로 돌아가요. <b>빠른이동</b>으로 다른 맵에 바로 갈 수 있어요.</li>' +
      '</ul>' +
      '<div class="hmBtns"><button type="button" class="hmBtn" data-act="close">닫기</button></div></div>');
  }

  modalEl.addEventListener('click', function (e) {
    if (e.target === modalEl) { const pc = S.modal && S.modal.kind === 'practice'; closeModal(); if (pc) practicePeekDismiss(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') { const pc = S.modal && S.modal.kind === 'practice'; closeModal(); playSfx('click'); if (pc) practicePeekDismiss(); return; }
    if (act === 'walter_training') { closeModal(); travel('training', 'default'); return; }
    if (act === 'walter_fight') { closeModal(); toFight(); return; }
    if (act === 'inst_lab') { closeModal(); startLab(); return; }
    if (act === 'inst_practice') { PR.replay = false; PR.deckMode = 'current'; openPracticeModal(); return; }
    if (act === 'inst_talk') {
      const t = $id('instText');
      if (t) t.textContent = '"영웅 테스트는 56종 유닛을 전부 써 볼 수 있어요. 속성·코스트로 찾아 보드의 아군 영역을 탭해 배치하고, 훈련 더미로 누적 피해와 DPS를 확인해 보세요.\n시나리오 복습은 깼던 스테이지를 다시 해 보는 연습이에요. 보상도 진행도도 저장 데이터도 건드리지 않으니 마음껏 실험해도 돼요."';
      playSfx('click'); return;
    }
    if (act.indexOf('fast:') === 0) { const id = act.slice(5); closeModal(); if (id !== S.mapId || true) { travel(id, 'default'); } return; }
    if (act.indexOf('practice:replay:') === 0) { PR.replay = act.slice(16) === '1'; openPracticeModal(); return; }
    if (act.indexOf('practice:deck:') === 0) { PR.deckMode = act.slice(14); openPracticeModal(); return; }
    if (act.indexOf('practice:go:') === 0) { const idx = parseInt(act.slice(12), 10) | 0; startPractice(idx, { replay: PR.replay, deckMode: PR.deckMode }); return; }
  });

  /* ---------------------------------------------------------------- 상호작용 */
  function findInteractable(id) {
    const map = S.map; if (!map) return null;
    for (const p of (map.portals || [])) {
      if (p.id === id && p.kind === 'interact') return { id: p.id, kind: 'portal', portal: p, prompt: p.prompt || ('🚪 ' + (p.label || '문')) };
    }
    for (const n of (map.npcs || [])) {
      if (n.id === id) return { id: n.id, kind: 'npc', npc: n, prompt: n.prompt || ('💬 ' + n.name) };
    }
    return null;
  }
  function doInteract(o) {
    if (!o) return;
    if (o.kind === 'npc') {
      if (o.npc.id === 'walter') openWalterModal();
      else if (o.npc.id === 'instructor') openInstructorModal();
      else hubToast(o.npc.name);
      return;
    }
    const p = o.portal;
    if (p.kind === 'interact') {
      if (p.locked) { hubToast(p.msg || '아직 열 수 없어요.'); playSfx('lose'); }
      else if (p.to) travel(p.to, p.spawn || 'default');
    }
  }
  function updateNear() {
    const map = S.map; if (!map) { S.near = null; return; }
    let best = null, bd = 1e9;
    for (const p of (map.portals || [])) {
      if (p.kind !== 'interact') continue;
      const d = Math.hypot(S.px - p.x, S.py - p.y), ir = (p.interactR || p.r);
      if (d <= ir && d < bd) { bd = d; best = { id: p.id, kind: 'portal', portal: p, prompt: p.prompt || ('🚪 ' + (p.label || '문')) }; }
    }
    for (const n of (map.npcs || [])) {
      const d = Math.hypot(S.px - n.x, S.py - n.y);
      if (d <= (n.interactR || 70) && d < bd) { bd = d; best = { id: n.id, kind: 'npc', npc: n, prompt: n.prompt || ('💬 ' + n.name) }; }
    }
    S.near = best;
  }
  const promptBox = $id('hubPrompt'), promptBtn = $id('hubPromptBtn');
  function updatePrompt() {
    const show = S.open && !S.modal && !S.trans && S.near;
    if (show) {
      if (promptBtn.textContent !== S.near.prompt) promptBtn.textContent = S.near.prompt;
      promptBox.classList.add('show');
    } else promptBox.classList.remove('show');
  }
  promptBtn.addEventListener('click', function () { if (S.near) doInteract(S.near); });

  /* ---------------------------------------------------------------- 입력 */
  let ptr = null;
  const joyEl = $id('hubJoy');
  function localXY(e) { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function showJoy(x, y, kx, ky) {
    joyEl.style.display = 'block'; joyEl.style.left = x + 'px'; joyEl.style.top = y + 'px';
    joyEl.firstElementChild.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
  }
  function hideJoy() { joyEl.style.display = 'none'; }
  canvas.addEventListener('pointerdown', function (e) {
    if (!S.open || S.modal || S.trans) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
    const p = localXY(e);
    ptr = { id: e.pointerId, sx: p[0], sy: p[1], mode: 'pending' };
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = localXY(e); const dx = p[0] - ptr.sx, dy = p[1] - ptr.sy, d = Math.hypot(dx, dy);
    if (ptr.mode === 'pending' && d > 12) { ptr.mode = 'joy'; S.joy = { nx: 0, ny: 0 }; }
    if (ptr.mode === 'joy' && S.joy) {
      const k = 64, cl = Math.min(1, d / k);
      S.joy.nx = d ? (dx / d) * cl : 0; S.joy.ny = d ? (dy / d) * cl : 0;
      S.target = null;
      showJoy(ptr.sx, ptr.sy, S.joy.nx * 42, S.joy.ny * 42);
    }
  });
  function endPtr(e, cancel) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr; ptr = null;
    if (p.mode === 'joy') { S.joy = null; hideJoy(); return; }
    if (cancel) return;
    if (Math.hypot(e.clientX - root.getBoundingClientRect().left - p.sx, e.clientY - root.getBoundingClientRect().top - p.sy) > 14) return;
    onHubTap(p.sx, p.sy);
  }
  canvas.addEventListener('pointerup', function (e) { endPtr(e, false); });
  canvas.addEventListener('pointercancel', function (e) { endPtr(e, true); });

  function onHubTap(lx, ly) {
    if (!S.map) return;
    const wx = S.camX + lx / S.scale, wy = S.camY + ly / S.scale;
    if (S.near) {
      const o = findInteractable(S.near.id);
      if (o) {
        const ox = o.kind === 'npc' ? o.npc.x : o.portal.x;
        const oy = (o.kind === 'npc' ? o.npc.y : o.portal.y) - 22;
        if (Math.hypot(wx - ox, wy - oy) <= 60) { doInteract(S.near); return; }
      }
    }
    let tx = clamp(wx, 4, VW - 4), ty = clamp(wy, 4, VH - 4);
    /* v42: 포탈 링(또는 spot 판정원) 가까이를 탭하면 — 트리거 안의 '걸을 수 있는' 지점 중 탭에 가장 가까운 곳을 목표로 */
    for (const q of (S.map.portals || [])) {
      if (q.kind !== 'walk') continue;
      const z = q.spot || q;
      if (Math.hypot(wx - z.x, wy - z.y) <= z.r + 56) {
        let bp = null, bd = 1e9;
        for (let rr = 6; rr <= z.r; rr += 6) {
          for (let a = 0; a < 24; a++) {
            const nx2 = z.x + Math.cos(a * Math.PI / 12) * rr, ny2 = z.y + Math.sin(a * Math.PI / 12) * rr;
            if (walkable(S.map, nx2, ny2)) { const dd = Math.hypot(nx2 - wx, ny2 - wy); if (dd < bd) { bd = dd; bp = { x: nx2, y: ny2 }; } }
          }
        }
        if (bp) { tx = bp.x; ty = bp.y; S.target = { x: tx, y: ty }; S.stuck = 0; S.tapRing = { x: tx, y: ty, t0: performance.now() }; return; }
        break;
      }
    }
    if (!walkable(S.map, tx, ty)) {
      let found = false;
      for (let r = 14; r <= 110 && !found; r += 14) {
        for (let a = 0; a < 16; a++) {
          const nx = tx + Math.cos(a * Math.PI / 8) * r, ny = ty + Math.sin(a * Math.PI / 8) * r;
          if (walkable(S.map, nx, ny)) { tx = nx; ty = ny; found = true; break; }
        }
      }
      if (!found) return;
    }
    S.target = { x: tx, y: ty }; S.stuck = 0; S.tapRing = { x: tx, y: ty, t0: performance.now() };
  }

  window.addEventListener('keydown', function (e) {
    if (!S.open) return;
    const tag = (e.target && e.target.tagName) || '';
    if (/input|textarea|select/i.test(tag)) return;
    const k = e.key;
    if (k === 'Escape') { if (S.modal) { const pc = S.modal.kind === 'practice'; closeModal(); if (pc) practicePeekDismiss(); e.preventDefault(); } return; }
    if (S.modal) return;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') { S.keys.up = true; e.preventDefault(); }
    else if (k === 's' || k === 'S' || k === 'ArrowDown') { S.keys.down = true; e.preventDefault(); }
    else if (k === 'a' || k === 'A' || k === 'ArrowLeft') { S.keys.left = true; e.preventDefault(); }
    else if (k === 'd' || k === 'D' || k === 'ArrowRight') { S.keys.right = true; e.preventDefault(); }
    else if (k === 'e' || k === 'E' || k === 'Enter' || k === ' ') {
      if (S.near && !S.trans) { e.preventDefault(); try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (_) { } doInteract(S.near); }
    }
  });
  window.addEventListener('keyup', function (e) {
    const k = e.key;
    if (k === 'w' || k === 'W' || k === 'ArrowUp') S.keys.up = false;
    else if (k === 's' || k === 'S' || k === 'ArrowDown') S.keys.down = false;
    else if (k === 'a' || k === 'A' || k === 'ArrowLeft') S.keys.left = false;
    else if (k === 'd' || k === 'D' || k === 'ArrowRight') S.keys.right = false;
  });
  window.addEventListener('blur', function () { S.keys = {}; S.joy = null; ptr = null; hideJoy(); });

  /* ---------------------------------------------------------------- 업데이트 */
  function face(vx, vy) {
    const ax = Math.abs(vx), ay = Math.abs(vy);
    if (ax > ay) {
      if (vx > 0) { S.base = 'ne'; S.flip = false; S.dir = 'NE'; }
      else { S.base = 'sw'; S.flip = false; S.dir = 'SW'; }
    } else {
      if (vy > 0) { S.base = 'sw'; S.flip = vx > 0; S.dir = vx > 0 ? 'SE' : 'SW'; }
      else { S.base = 'ne'; S.flip = vx < 0; S.dir = vx < 0 ? 'NW' : 'NE'; }
    }
  }
  function update(dt, now) {
    if (S.modal) { S.moving = false; updateNear(); updatePrompt(); return; }
    if (S.trans) {
      S.trans.t += dt;
      const D = 0.18;
      if (S.trans.stage === 'out') {
        if (S.trans.t >= D) { const t = S.trans; setMap(t.to, t.spawn); S.trans = { stage: 'in', t: 0 }; }
      } else if (S.trans.t >= D) { S.trans = null; }
      updateFade();
      S.moving = false; return;
    }
    if (S.cooldown > 0) S.cooldown = Math.max(0, S.cooldown - dt);
    let vx = 0, vy = 0;
    if (S.joy && (S.joy.nx || S.joy.ny)) { vx = S.joy.nx; vy = S.joy.ny; S.target = null; }
    else {
      const k = S.keys;
      const kx = (k.right ? 1 : 0) - (k.left ? 1 : 0), ky = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      if (kx || ky) { const n = Math.hypot(kx, ky) || 1; vx = kx / n; vy = ky / n; S.target = null; }
      else if (S.target) {
        const dx = S.target.x - S.px, dy = S.target.y - S.py, d = Math.hypot(dx, dy);
        if (d < 5) S.target = null;
        else { const sp = Math.min(1, d / 26); vx = (dx / d) * sp; vy = (dy / d) * sp; }
      }
    }
    if (vx || vy) {
      face(vx, vy);
      const SP = 170;   /* v42: 225→170 px/s — 6프레임 걷기(108ms, 한 걸음 324ms) 발 미끄러짐 완화 */
      const mx = vx * SP * dt, my = vy * SP * dt;
      const nx = S.px + mx, ny = S.py + my;
      if (walkable(S.map, nx, ny)) { S.px = nx; S.py = ny; S.stuck = 0; }
      else if (walkable(S.map, nx, S.py)) { S.px = nx; S.stuck = 0; }
      else if (walkable(S.map, S.px, ny)) { S.py = ny; S.stuck = 0; }
      else if (S.target) { S.stuck += dt; if (S.stuck > 0.35) { S.target = null; S.stuck = 0; } }
      if (!S.moving) S.animT = 0.108;   /* 걷기 시작: 통과 자세(F2) 한 프레임 앞에서 출발 */
      S.moving = true; S.animT += dt;
    } else { S.moving = false; S.animT = 0; }

    /* 포탈/표지판 트리거 */
    if (S.cooldown <= 0 && !S.trans) {
      for (const p of (S.map.portals || [])) {
        if (p.kind !== 'walk') continue;
        const z = p.spot || p;   /* v42: 땅 기숙사처럼 문 앞 계단(spot)에서 판정하는 포탈 지원 */
        const d = Math.hypot(S.px - z.x, S.py - z.y);
        if (d <= z.r) {
          if (S.arm[p.id]) { S.arm[p.id] = false; travel(p.to, p.spawn); break; }
        } else if (d > z.r + 14) S.arm[p.id] = true;
      }
    }
    updateNear(); updatePrompt();
    if (S.tapRing && now - S.tapRing.t0 > 520) S.tapRing = null;

    /* 카메라(세로 크롭 시 플레이어 추적) */
    const tx = clamp(S.px - S.visW * 0.5, 0, Math.max(0, VW - S.visW));
    const ty = clamp(S.py - S.visH * 0.56, 0, Math.max(0, VH - S.visH));
    const kk = Math.min(1, dt * 9);
    S.camX += (tx - S.camX) * kk; S.camY += (ty - S.camY) * kk;
  }
  function updateFade() {
    const el = $id('hubFade'); if (!el) return;
    let a = 0;
    if (S.trans) { const k = Math.min(1, S.trans.t / 0.18); a = S.trans.stage === 'out' ? k : 1 - k; }
    el.style.opacity = a.toFixed(3);
  }

  /* ---------------------------------------------------------------- 렌더 */
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }
  function drawRing(p, now, color, alphaMul) {
    const pulse = 0.72 + 0.28 * Math.sin(now / 1000 * Math.PI * 2 / 1.2);
    const a = (alphaMul == null ? 1 : alphaMul) * pulse, ry = p.r * 0.46;
    ctx.save();
    /* 어두운 외곽선 → 밝은 바탕 위에서도 또렷하게 */
    ctx.globalAlpha = a * 0.55; ctx.strokeStyle = '#120d08'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.24; ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r - 2, ry - 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * 0.9; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.58, ry * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
    /* 위로 솟는 작은 화살표(V자) — 걸어 들어가는 방향 안내 */
    ctx.globalAlpha = a; ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 10); ctx.lineTo(p.x - 9, p.y + 2); ctx.lineTo(p.x + 9, p.y + 2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawPillLabel(text, x, y, color) {
    const tx = clamp(x, 90, VW - 90);
    ctx.save();
    ctx.font = '900 18px system-ui,sans-serif';
    const w = ctx.measureText(text).width + 24;
    rr(ctx, tx - w / 2, y - 28, w, 29, 14);
    ctx.fillStyle = 'rgba(14,11,8,.84)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color || '#f5d57a'; ctx.stroke();
    ctx.fillStyle = '#fff2cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, tx, y - 13);
    ctx.restore();
  }
  function drawHintBadge(text, x, y) {
    ctx.save();
    ctx.font = '900 14px system-ui,sans-serif';
    const w = ctx.measureText(text).width + 20;
    const bx = clamp(x, w / 2 + 6, VW - w / 2 - 6);
    rr(ctx, bx - w / 2, y - 26, w, 25, 12);
    ctx.fillStyle = 'rgba(40,28,8,.94)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffe58f'; ctx.stroke();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx, y - 13);
    ctx.restore();
  }
  function drawNameTag(name, x, y, active) {
    ctx.save();
    ctx.font = '800 13px system-ui,sans-serif';
    const w = ctx.measureText(name).width + 20;
    const bx = clamp(x, w / 2 + 6, VW - w / 2 - 6);
    rr(ctx, bx - w / 2, y - 21, w, 21, 10);
    ctx.fillStyle = active ? 'rgba(66,42,10,.95)' : 'rgba(14,12,10,.8)'; ctx.fill();
    ctx.lineWidth = active ? 2 : 1.5; ctx.strokeStyle = active ? '#ffe58f' : 'rgba(201,168,90,.75)'; ctx.stroke();
    ctx.fillStyle = '#fff0cc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, bx, y - 10);
    ctx.restore();
  }
  function drawDormSign(g, x, y, now) {
    g.save();
    /* 그림자 */
    g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.ellipse(x, y + 1, 32, 9, 0, 0, 7); g.fill();
    /* 기둥 */
    g.fillStyle = '#4a3220'; g.fillRect(x - 5, y - 52, 10, 53);
    g.fillStyle = '#7a5733'; g.fillRect(x - 4, y - 52, 4, 53);
    /* 널판 */
    rr(g, x - 46, y - 96, 92, 48, 6); g.fillStyle = '#6b4a2c'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a1a0e'; g.stroke();
    g.fillStyle = '#7d5a37'; rr(g, x - 42, y - 92, 84, 17, 3); g.fill();
    g.fillStyle = '#7d5a37'; rr(g, x - 42, y - 71, 84, 19, 3); g.fill();
    g.fillStyle = '#2a1a0e'; g.fillRect(x - 46, y - 72, 92, 2);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 16px system-ui,sans-serif'; g.lineWidth = 2.6; g.strokeStyle = 'rgba(0,0,0,.6)';
    g.strokeText('기숙사', x, y - 83); g.fillStyle = '#ffe9b0'; g.fillText('기숙사', x, y - 83);
    g.font = '800 11px system-ui,sans-serif'; g.lineWidth = 2;
    g.strokeText('4속성 선택', x, y - 60); g.fillStyle = '#f4dcae'; g.fillText('4속성 선택', x, y - 60);
    /* 깃발 4개 */
    const cols = [FLAGS['불'], FLAGS['물'], FLAGS['땅'], FLAGS['바람']];
    for (let i = 0; i < 4; i++) {
      const fx = x - 33 + i * 22;
      g.fillStyle = '#3a2514'; g.fillRect(fx - 1.5, y - 132, 3, 38);
      g.fillStyle = cols[i];
      g.beginPath(); g.moveTo(fx + 1.5, y - 131); g.lineTo(fx + 19, y - 124.5); g.lineTo(fx + 1.5, y - 118); g.closePath(); g.fill();
      g.lineWidth = 1.6; g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
    }
    g.restore();
  }
  function walkStripReady(sprKey, base) {
    const spr = SPR[sprKey]; if (!spr || !spr.def || !spr.def.walk || !spr.walkImg) return false;
    const st = spr.walkImg[base]; return !!(st && st.complete && st.naturalWidth);
  }
  function drawChar(sprKey, x, y, imgKey, flip, bob, stepT) {
    const spr = SPR[sprKey]; if (!spr) return;
    const def = spr.def, size = def.size || 104;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.34)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, size * 0.23, size * 0.068, 0, 0, 7); ctx.fill();
    const W = def.walk;
    if (stepT != null && W && spr.walkImg && spr.walkImg[imgKey] && spr.walkImg[imgKey].complete && spr.walkImg[imgKey].naturalWidth) {
      /* v42: 6프레임 걷기 스트립(칸 192×192, feet 185/192=493/512, dur ms/frame) */
      const st = spr.walkImg[imgKey], n = W.n || 6, fw = W.frameW || 192, dur = (W.dur || 108) / 1000;
      const fi = ((Math.floor(stepT / dur) % n) + n) % n;
      ctx.translate(x, y + (bob || 0));
      if (flip) ctx.scale(-1, 1);
      const topS = -(W.feet || 185) / fw * size;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(st, fi * fw, 0, fw, fw, -size / 2, topS, size, size);
      ctx.restore(); return;
    }
    const im = spr.img[imgKey] || spr.img.sw || spr.img.ne;
    if (im && im.complete && im.naturalWidth) {
      ctx.translate(x, y + (bob || 0));
      if (flip) ctx.scale(-1, 1);
      const top = -(def.feet || 493) * (size / 512);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(im, -size / 2, top, size, size);
    }
    ctx.restore();
  }
  function render(now) {
    const dpr = S.dpr, sc = S.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b0e0d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const map = S.map; if (!map) return;
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, -dpr * sc * S.camX, -dpr * sc * S.camY);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const bg = BG[map.id];
    if (bg && bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, VW, VH);
    else {
      ctx.fillStyle = '#141a17'; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = '#f5e8c8'; ctx.font = '800 24px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('불러오는 중…', VW / 2, VH / 2);
    }
    ctx.textBaseline = 'alphabetic';

    /* --- 바닥 표식: 포탈 링 --- */
    for (const p of (map.portals || [])) {
      if (p.kind === 'walk') {
        drawRing(p, now, p.color || '#ffd36b', 1);
        if (p.spot) drawRing({ x: p.spot.x, y: p.spot.y, r: p.spot.r * 0.86 }, now, p.color || '#ffd36b', 0.62);
        if (p.label) drawPillLabel((p.marker ? p.marker + ' ' : '') + p.label, p.x, p.y - p.r * 0.46 - 22, p.color || '#ffd36b');
      } else if (p.kind === 'interact' && p.locked) {
        drawRing({ x: p.x, y: p.y + 14, r: 34 }, now, '#d9825a', 0.35);
      }
    }
    /* 탭 목표 링 */
    if (S.tapRing) {
      const k = Math.min(1, (now - S.tapRing.t0) / 520);
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffe58f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(S.tapRing.x, S.tapRing.y, 10 + k * 16, (10 + k * 16) * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    /* --- Y 정렬 엔티티 --- */
    const ents = [{ y: S.py, kind: 'player' }];
    for (const n of (map.npcs || [])) ents.push({ y: n.y, kind: 'npc', n: n });
    for (const d of (map.decor || [])) ents.push({ y: d.y, kind: 'decor', d: d });
    ents.sort((a, b) => a.y - b.y);
    const stripOn = walkStripReady('commander', S.base);
    const bounce = (S.moving && !stripOn) ? -Math.abs(Math.sin(S.animT * Math.PI / 0.14)) * 3 : 0;
    for (const e of ents) {
      if (e.kind === 'player') {
        let key = S.base, flip = S.flip, stepT = null;
        if (S.moving) {
          if (stripOn) stepT = S.animT;   /* v42: 6프레임 스트립 · bob 은 그림에 구워져 bounce 0 */
          else { const f = Math.floor(S.animT / 0.14) % 4; if (f === 0) key = S.base + '_l'; else if (f === 2) key = S.base + '_r'; }
        }
        drawChar('commander', S.px, S.py, key, flip, bounce, stepT);
      } else if (e.kind === 'npc') {
        const n = e.n;
        drawChar(n.sprite || n.id, n.x, n.y, (n.dir === 'NE' ? 'ne' : 'sw'), false, Math.sin(now / 520 + n.x) * 0.7);
      } else if (e.kind === 'decor') {
        if (e.d.type === 'dorm_sign') drawDormSign(ctx, e.d.x, e.d.y, now);
      }
    }

    /* --- NPC 이름표 / 상호작용 힌트 --- */
    for (const n of (map.npcs || [])) {
      const active = !!(S.near && S.near.id === n.id);
      drawNameTag(n.name, n.x, n.y - 112, active);
      if (active) drawHintBadge('💬 대화', n.x, n.y - 138);
    }
    if (S.near && S.near.kind === 'portal') {
      const p = S.near.portal;
      const txt = p.locked ? '🔒 ' + (p.label || '문') : (p.label || '문');
      drawHintBadge(txt, p.x, p.y - 44);
    }
  }

  /* ---------------------------------------------------------------- 루프 */
  function tick(now) {
    if (!S.open) { S.raf = 0; return; }
    S.raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - S.lastT) / 1000)); S.lastT = now;
    /* v40 가로 전용 오버레이(#rot) · 탭 비활성(hidden) 시 허브 루프도 일시정지 */
    let frozen = false;
    try { frozen = (typeof PAUSED !== 'undefined' && (PAUSED.has('rot') || PAUSED.has('hidden'))); } catch (e) { }
    if (frozen) return;
    update(dt, now);
    render(now);
  }

  /* ---------------------------------------------------------------- 허브 열기/닫기 */
  function openHub(mapId, spawnKey) {
    if (LAB.on || PR.on) return false;
    /* v43b 후크: v43 월드 활성 중에는 openHub 요청을 씬 매니저가 월드로 넘긴다(없으면 v42 그대로) */
    if (window.__sceneManager && window.__sceneManager.onHubOpen && window.__sceneManager.onHubOpen(mapId, spawnKey || 'default')) return true;
    if (!HD.maps[mapId]) mapId = 'plaza';
    S.open = true; root.classList.add('show');
    window.__HUB_ACTIVE = true;
    try { Loop.setPause('hub', true); } catch (e) { }
    try { if (document.documentElement.classList.contains('title-open')) hideTitle(); } catch (e) { }
    try { document.activeElement && document.activeElement.blur && document.activeElement.blur(); } catch (e) { }
    resize();
    syncSfxBtn();
    setMap(mapId, spawnKey || 'default');
    S.lastT = performance.now();
    if (!S.raf) S.raf = requestAnimationFrame(tick);
    updateFade();
    return true;
  }
  function hideHub() {
    S.open = false; root.classList.remove('show');
    closeModal(); S.joy = null; S.target = null; S.trans = null; S.keys = {}; ptr = null; hideJoy();
    if (S.tapRing) S.tapRing = null;
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    window.__HUB_ACTIVE = false;
    try { Loop.setPause('hub', false); } catch (e) { }
    updatePrompt();
  }
  function closeToTitle() {
    hideHub();
    try { if (typeof gameOn !== 'undefined' && gameOn) { try { saveSnap(); } catch (e) { } } } catch (e) { }
    try { reset(); fit(); ui(); } catch (e) { }
    try { showTitle(); } catch (e) { }
  }
  function toFight() {
    closeModal();
    if (typeof MODE !== 'undefined' && MODE === 'story' && gameOn) { hideHub(); return true; }
    try {
      const sn = loadSnap();
      if (typeof snapOk === 'function' && sn && snapOk(sn)) {
        hideHub(); hideTitle(); resumeSnap(sn);
        try { if (typeof toast === 'function') toast('저장한 진행으로 돌아왔어요'); } catch (e) { }
        return true;
      }
    } catch (e) { }
    hideHub(); reset(); fit(); showTitle();
    hubToast('저장된 진행이 없어요 — 타이틀의 [게임 시작]에서 새로 시작해 주세요.');
    return false;
  }

  /* ---------------------------------------------------------------- localStorage 스냅샷 */
  function snapshotLS() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } } catch (e) { } return o; }
  function restoreLS(snap) { if (!snap) return; try { localStorage.clear(); for (const k in snap) localStorage.setItem(k, snap[k]); } catch (e) { } }
  function lsEqual(a, b) { const ka = Object.keys(a).sort(), kb = Object.keys(b).sort(); if (ka.join('|') !== kb.join('|')) return false; for (const k of ka) if (a[k] !== b[k]) return false; return true; }

  /* ================================================================
     영웅 테스트  (MODE='lab')
     ================================================================ */
  const LAB = { on: false, sel: null, elFilter: '전체', costFilter: 0, q: '', dummies: 1, speed: 1, seq: 0, dmg: {}, total: 0, fightStart: 0, kills: 0, lsBackup: null, timer: 0, orig: null, ptrDown: null };
  let labTimer = 0;

  /* 훈련 더미 스프라이트(코드 드로잉) — MON 레지스트리 등록 */
  (function makeDummySprite() {
    const c = document.createElement('canvas'); c.width = 66; c.height = 72; c.complete = true;
    const g = c.getContext('2d');
    /* 받침 */
    g.fillStyle = '#3a2412'; g.fillRect(14, 64, 38, 7);
    g.fillStyle = '#6b4423'; g.fillRect(14, 64, 38, 3);
    /* 기둥 */
    g.fillStyle = '#a97a44'; g.fillRect(29, 20, 8, 46);
    g.fillStyle = '#c99760'; g.fillRect(29, 20, 3, 46);
    g.strokeStyle = '#3a2412'; g.lineWidth = 1.5; g.strokeRect(29, 20, 8, 46);
    /* 몸통 자루 */
    g.fillStyle = '#d9c08a'; g.beginPath(); g.ellipse(33, 42, 19, 16, 0, 0, 7); g.fill();
    g.strokeStyle = '#5a3d1e'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = '#b08a4e'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(17, 34 + i * 4); g.lineTo(49, 36 + i * 4); g.stroke(); }
    /* 과녁 */
    g.fillStyle = '#c23b2a'; g.beginPath(); g.arc(33, 42, 12, 0, 7); g.fill();
    g.fillStyle = '#f4ead4'; g.beginPath(); g.arc(33, 42, 8, 0, 7); g.fill();
    g.fillStyle = '#c23b2a'; g.beginPath(); g.arc(33, 42, 4, 0, 7); g.fill();
    /* 팔대 */
    g.fillStyle = '#8a5f33'; g.fillRect(5, 31, 56, 6);
    g.strokeStyle = '#3a2412'; g.lineWidth = 1.5; g.strokeRect(5, 31, 56, 6);
    /* 짚 다발(팔 끝) */
    g.fillStyle = '#e0c894'; g.beginPath(); g.arc(5, 34, 4, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.arc(61, 34, 4, 0, 7); g.fill(); g.stroke();
    /* 머리 자루 */
    g.fillStyle = '#e0c894'; g.beginPath(); g.arc(33, 16, 10, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(28, 11); g.lineTo(25, 7); g.moveTo(33, 9); g.lineTo(33, 4); g.moveTo(38, 11); g.lineTo(41, 7); g.stroke();
    g.strokeStyle = '#5a3d1e'; g.lineWidth = 2; g.beginPath(); g.moveTo(23, 20); g.lineTo(43, 20); g.stroke();
    try { MON['훈련 더미'] = c; } catch (e) { console.error('[hub_v41] MON 등록 실패', e); }
  })();

  const labEl = $id('labGrid'), labChipsEl = $id('labElChips'), labCostEl = $id('labCostChips'), labSearch = $id('labSearch');

  function labRenderChips() {
    const els = ['전체', '불', '물', '땅', '바람'];
    labChipsEl.innerHTML = '';
    for (const e of els) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'labChip' + (LAB.elFilter === e ? ' on' : ''); b.textContent = e;
      b.onclick = function () { LAB.elFilter = e; labRenderChips(); labRenderGrid(); };
      labChipsEl.appendChild(b);
    }
    const costs = [0, 1, 2, 3, 4];
    labCostEl.innerHTML = '';
    for (const c of costs) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'labChip' + (LAB.costFilter === c ? ' on' : ''); b.textContent = c === 0 ? '코스트 전체' : c + '코스트';
      b.onclick = function () { LAB.costFilter = c; labRenderChips(); labRenderGrid(); };
      labCostEl.appendChild(b);
    }
  }
  function labFilteredUnits() {
    const q = (LAB.q || '').trim();
    return U.filter((u) => (LAB.elFilter === '전체' || u.el === LAB.elFilter) && (LAB.costFilter === 0 || u.cost === LAB.costFilter) && (!q || u.n.indexOf(q) >= 0));
  }
  function labRenderGrid() {
    labEl.innerHTML = '';
    const list = labFilteredUnits();
    if (!list.length) { const d = document.createElement('div'); d.className = 'labNote'; d.textContent = '조건에 맞는 유닛이 없어요.'; labEl.appendChild(d); return; }
    for (const u of list) {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'labUnit' + (LAB.sel === u.n ? ' on' : ''); b.dataset.name = u.n; b.title = u.n + ' · ' + u.el + ' ' + u.job + ' · 코스트 ' + u.cost + (u.basic ? ' · 일반병' : ' · 영웅');
      b.innerHTML = '<i style="background:' + (COL[u.el] || '#999') + '">' + u.cost + '</i><span>' + u.n + '</span>';
      b.onclick = function () { LAB.sel = (LAB.sel === u.n ? null : u.n); labRenderGrid(); updateLabPanel(); };
      labEl.appendChild(b);
    }
  }
  labSearch.addEventListener('input', function () { LAB.q = labSearch.value; labRenderGrid(); });
  $id('labExit').addEventListener('click', function () { exitLab(); });
  $id('labDummyRow').addEventListener('click', function (e) {
    const b = e.target.closest('[data-n]'); if (!b) return;
    const n = parseInt(b.dataset.n, 10) || 1;
    LAB.dummies = n;
    if (LAB.on && phase === 'fight') { foes = foes.filter((f) => !(f && f.labDummy)); spawnLabDummies(); }
    updateLabPanel(); playSfx('click');
  });
  $id('labStart').addEventListener('click', function () { labStartFight(); });
  $id('labReset').addEventListener('click', function () { labReset(); });
  $id('labClear').addEventListener('click', function () { if (!LAB.on) return; if (phase === 'fight') labReset(); team = []; bench = []; hand = []; sel = null; LAB.dmg = {}; LAB.total = 0; LAB.kills = 0; LAB.sel = null; try { ui(); } catch (e) { } labRenderGrid(); updateLabPanel(); playSfx('click'); });
  $id('labSpeed').addEventListener('click', function () {
    LAB.speed = LAB.speed === 1 ? 2 : 1;
    try { speed = LAB.speed; } catch (e) { }
    const b = $id('labSpeed'); b.textContent = '속도 ' + LAB.speed + '×'; b.classList.toggle('on', LAB.speed === 2);
  });

  function makeDummy(lane) {
    return { k: '훈련 더미', labDummy: true, hp: 50000, max: 50000, h: 72, d: 0, v: 0, g: 0, l: lane, y: 4.4, ac: 0, boss: 0, big: 0, def: 0, flash: 0 };
  }
  function labLanes(n) { return n <= 1 ? [3] : n === 2 ? [2, 4] : [2, 3, 4]; }
  function spawnLabDummies() {
    const lanes = labLanes(LAB.dummies);
    const used = foes.filter((f) => f && f.labDummy && f.hp > 0).map((f) => f.l);
    for (const L of lanes) if (used.indexOf(L) < 0) foes.push(makeDummy(L));
  }

  function startLab() {
    if (LAB.on) return;
    closeModal();
    hideHub();
    LAB.lsBackup = snapshotLS();
    try { hideTitle(); } catch (e) { }
    try { closeDeck(); } catch (e) { }
    try { if (typeof TUT !== 'undefined' && TUT.on && typeof tutSkip === 'function') tutSkip(); } catch (e) { }
    MODE = 'lab'; gameOn = false;
    reset();
    round = 0; gate = 10; gold = 0; buff = {}; shield = 0; reroll = 0; used = []; team = []; bench = []; hand = []; slots = 0;
    queue = []; foes = []; shots = []; vfx = []; fxq = []; floats = []; timer = 0; left = 0; loseWhy = ''; phase = 'set'; sel = null; speed = 1; dkOpen = false;
    LAB.on = true; LAB.sel = null; LAB.elFilter = '전체'; LAB.costFilter = 0; LAB.q = ''; LAB.dummies = 1; LAB.speed = 1; LAB.seq = 0; LAB.dmg = {}; LAB.total = 0; LAB.kills = 0; LAB.fightStart = 0;
    document.body.classList.add('lab-mode');
    LAB.orig = { down: cv.onpointerdown, move: cv.onpointermove, up: cv.onpointerup, cancel: cv.onpointercancel };
    cv.onpointerdown = labDown; cv.onpointermove = labMove; cv.onpointerup = labUp; cv.onpointercancel = function () { LAB.ptrDown = null; };
    fit(); sizeLabCanvas();
    try { ui(); } catch (e) { }
    labSearch.value = ''; labRenderChips(); labRenderGrid();
    const sp = $id('labSpeed'); sp.textContent = '속도 1×'; sp.classList.remove('on');
    updateLabPanel();
    clearInterval(labTimer); labTimer = setInterval(labTick, 180);
    playSfx('start');
  }
  function sizeLabCanvas() {
    if (!LAB.on) return;
    try {
      const pw = Math.min(340, Math.round(window.innerWidth * 0.40));
      const areaW = Math.max(220, window.innerWidth - pw - 18), areaH = Math.max(180, window.innerHeight - 12);
      const kk = cv.width / cv.height;
      const w = Math.min(areaW, areaH * kk), h = w / kk;
      const cvw = $('cvw'), app = $('app'), cw = $('cw');
      cvw.style.width = w + 'px'; cvw.style.height = h + 'px';
      app.style.paddingRight = (pw + 18) + 'px'; app.style.height = '100vh'; app.style.overflow = 'hidden';
      cw.style.height = '100vh';
      $id('labPanel').style.width = pw + 'px';
    } catch (e) { }
  }
  window.addEventListener('resize', function () { if (LAB.on) { try { fit(); } catch (e) { } sizeLabCanvas(); } });

  function labDown(e) {
    try { cv.setPointerCapture(e.pointerId); } catch (_) { }
    labPtrSet(e);
  }
  function labPtrSet(e) { LAB.ptrDown = { cx: e.clientX, cy: e.clientY }; }
  function labMove(e) { }
  function labUp(e) {
    const d = LAB.ptrDown; LAB.ptrDown = null;
    if (!LAB.on || !d) return;
    if (Math.hypot(e.clientX - d.cx, e.clientY - d.cy) >= 10) return;
    if (MODE !== 'lab' || phase !== 'set') return;
    let px, py;
    try { const p = pt(e); px = p[0]; py = p[1]; } catch (err) { return; }
    const t = tile(px, py); const l = t[0], row = t[1];
    if (l < 0 || l >= COLS || row < ZONE || row >= ROWS) return;
    labPlace(l, row);
  }
  function labPlace(l, row) {
    const at = team.find((u) => u.l === l && u.row === row);
    if (at) {
      const i = team.indexOf(at); if (i >= 0) team.splice(i, 1);
      if (at._labId != null) { delete LAB.dmg[at._labId]; }
      try { ui(); } catch (e) { }
      updateLabPanel(); playSfx('click'); return true;
    }
    if (!LAB.sel || !UbyN[LAB.sel]) return false;
    const id = ++LAB.seq;
    const u = Object.assign({}, UbyN[LAB.sel], { star: 1, l: l, row: row, y: row + 0.5, t: 0, _labId: id });
    team.push(u); LAB.dmg[id] = 0;
    try { ui(); } catch (e) { }
    updateLabPanel(); playSfx('click');
    return true;
  }
  function labStartFight() {
    if (!LAB.on) return false;
    if (phase !== 'set') return false;
    if (!team.length) { hubToast('보드에 유닛을 먼저 배치하세요 (패널의 유닛 선택 → 아군 영역 탭)'); return false; }
    for (const k in LAB.dmg) LAB.dmg[k] = 0;
    LAB.total = 0; LAB.kills = 0;
    try { start(); } catch (e) { console.error('[hub_v41] start 실패', e); return false; }
    if (phase !== 'fight') return false;
    LAB.fightStart = performance.now();
    foes = foes.filter((f) => !(f && f.labDummy));
    spawnLabDummies();
    for (const u of team) { if (u._labId == null) { u._labId = ++LAB.seq; LAB.dmg[u._labId] = 0; } }
    updateLabPanel();
    return true;
  }
  function labReset() {
    if (!LAB.on) return;
    try { if (phase === 'fight' && typeof dbgAbort === 'function') dbgAbort(); } catch (e) { }
    phase = 'set'; foes = []; shots = []; floats = []; vfx = []; fxq = []; timer = 0; left = 0; loseWhy = ''; gate = 10;
    for (const k in LAB.dmg) LAB.dmg[k] = 0;
    LAB.total = 0; LAB.kills = 0; LAB.fightStart = 0;
    for (const u of team) { try { u.cur = maxHp(u); } catch (e) { } u.atkT = 0; u.t = 0; u.mp = 0; u.sh = 0; u.shT = 0; u.dev = null; }
    try { ui(); } catch (e) { }
    updateLabPanel(); playSfx('click');
  }
  function labTick() {
    if (!LAB.on) return;
    if (phase === 'fight') {
      const live = foes.filter((f) => f && f.labDummy && f.hp > 0).length;
      if (live < LAB.dummies) {
        LAB.kills += (LAB.dummies - live);
        spawnLabDummies();
      }
    }
    updateLabPanel();
  }
  function fmtNum(v) { try { return Math.round(v).toLocaleString('ko-KR'); } catch (e) { return String(Math.round(v)); } }
  function updateLabPanel() {
    if (!LAB.on) return;
    try {
      const el = (performance.now() - LAB.fightStart) / 1000;
      const fighting = phase === 'fight' && LAB.fightStart > 0;
      const dum = foes.filter((f) => f && f.labDummy);
      const st = $id('labStatus');
      if (st) {
        st.textContent = fighting
          ? ('전투 중 · 경과 ' + el.toFixed(1) + '초 · 더미 격파 ' + LAB.kills + '회 · 더미 HP ' + (dum.length ? dum.map((f) => fmtNum(Math.max(0, f.hp))).join(' / ') : '-'))
          : ('배치 단계 — 유닛 ' + team.length + '종 · 더미 ' + LAB.dummies + '체 · [전투 시작]을 누르면 피해량 집계가 시작돼요');
      }
      const tb = document.querySelector('#labDps tbody'), tf = document.querySelector('#labDps tfoot');
      if (tb) {
        const rows = team.map((u) => ({ u: u, dmg: LAB.dmg[u._labId] || 0 })).sort((a, b) => b.dmg - a.dmg);
        tb.innerHTML = rows.length ? rows.map((r, i) => '<tr><td>' + r.u.n + (r.u.basic ? ' <small style="color:#cbbf9f">병</small>' : '') + '</td><td>' + fmtNum(r.dmg) + '</td><td>' + (fighting ? (r.dmg / Math.max(0.1, el)).toFixed(1) : '0.0') + '</td></tr>').join('') : '<tr><td colspan="3" style="text-align:left;color:#cbbf9f">아직 배치된 유닛이 없어요</td></tr>';
        if (tf) { const tot = rows.reduce((s, r) => s + r.dmg, 0); tf.innerHTML = '<tr><td>합계 (' + rows.length + '종)</td><td>' + fmtNum(tot) + '</td><td>' + (fighting ? (tot / Math.max(0.1, el)).toFixed(1) : '0.0') + '</td></tr>'; }
      }
      const info = $id('labSelInfo');
      if (info) info.textContent = LAB.sel ? ('선택: ' + LAB.sel + ' — 보드 아래쪽 아군 영역(5줄)을 탭해 배치하세요. (배치된 유닛을 다시 탭하면 치워져요)') : '유닛을 고른 뒤 보드 아래쪽 아군 영역(아래 5줄)을 탭하세요. 배치된 유닛을 다시 탭하면 치워져요.';
      const sb = $id('labStart'); if (sb) sb.disabled = (phase !== 'set');
      const db = $id('labDummyRow'); if (db) Array.prototype.forEach.call(db.children, function (b) { b.classList.toggle('on', (parseInt(b.dataset.n, 10) || 1) === LAB.dummies); });
    } catch (e) { }
  }
  function exitLab() {
    if (!LAB.on) return;
    clearInterval(labTimer); LAB.on = false;
    try { if (phase === 'fight' && typeof dbgAbort === 'function') dbgAbort(); } catch (e) { }
    if (LAB.orig) { try { cv.onpointerdown = LAB.orig.down; cv.onpointermove = LAB.orig.move; cv.onpointerup = LAB.orig.up; cv.onpointercancel = LAB.orig.cancel; } catch (e) { } LAB.orig = null; }
    document.body.classList.remove('lab-mode');
    try { const app = $('app'); app.style.paddingRight = ''; app.style.height = ''; app.style.overflow = ''; $('cw').style.height = ''; $('cvw').style.margin = ''; } catch (e) { }
    try { phase = 'set'; foes = []; queue = []; shots = []; floats = []; vfx = []; fxq = []; team = []; bench = []; hand = []; sel = null; speed = 1; left = 0; timer = 0; loseWhy = ''; gate = 10; } catch (e) { }
    restoreLS(LAB.lsBackup); LAB.lsBackup = null;
    MODE = 'story'; gameOn = false;
    try { reset(); fit(); ui(); } catch (e) { }
    openHub('training', 'default');
  }

  /* ================================================================
     시나리오 복습  (MODE='practice')
     ================================================================ */
  const PR = { on: false, idx: 0, replay: false, deckMode: 'current', lsBackup: null, bak: null, timer: 0, result: null };

  function clearedSet() {
    const out = new Set();
    try { for (const s of STAGES) { if (localStorage.getItem('ep:' + s.id + ':done') === '1') out.add(s.id); } } catch (e) { }
    let sr = 0;
    try { const sn = JSON.parse(localStorage.getItem('da_save_v28') || 'null'); if (sn && Array.isArray(sn.deck)) sr = Math.max(0, sn.round | 0); } catch (e) { }
    for (let i = 0; i < Math.min(sr, STAGES.length); i++) out.add(STAGES[i].id);
    try { if (localStorage.getItem('da_ch1_intro_seen_v31') === '1') out.add('1-1'); } catch (e) { }
    try { for (const id of (recruited || [])) { if (STAGES.some((s) => s.id === id)) out.add(id); } } catch (e) { }
    return out;
  }
  function openPracticeModal() {
    const cleared = clearedSet();
    let list = '';
    for (let ch = 1; ch <= 2; ch++) {
      const items = STAGES.map((s, i) => ({ s: s, i: i })).filter((x) => x.s.ch === ch);
      if (!items.length) continue;
      list += '<div class="prCh">제' + ch + '장</div><div class="prGrid">';
      for (const it of items) {
        const cl = cleared.has(it.s.id), can = cl || it.s.id === '1-1';
        const badge = cl ? '<small>클리어 ✓ · 복습 가능</small>' : (it.s.id === '1-1' ? '<small>연습 체험</small>' : '<small>아직 클리어 전</small>');
        list += '<button type="button" class="prStage' + (cl ? ' cl' : '') + '" data-act="practice:go:' + it.i + '"' + (can ? '' : ' disabled') + '><b>' + it.s.id + ' ' + it.s.name + '</b>' + badge + '</button>';
      }
      list += '</div>';
    }
    const note = cleared.size ? '' : '<p class="hmText" style="color:#ffd9a0">아직 클리어한 스테이지가 없어요. 1-1을 먼저 클리어하거나, 아래 <b>1-1 연습 체험</b>으로 바로 해 볼 수 있어요.</p>';
    openModal('practice', '<div class="hmPanel">' +
      '<div class="hmTitle"><span>📖 시나리오 복습</span><button type="button" data-act="close">✕ 닫기</button></div>' +
      '<p class="hmText">클리어한 스테이지를 <b>연습 모드</b>로 다시 해 볼 수 있어요. 연습 중에는 보상·영입·진행도(라운드)와 저장 데이터가 전혀 바뀌지 않아요.</p>' + note +
      '<div class="prOpts">' +
        '<div class="prOptRow"><span>컷신</span><div class="labChips" style="margin:0"><button type="button" class="labChip' + (!PR.replay ? ' on' : '') + '" data-act="practice:replay:0">건너뛰기(기본)</button><button type="button" class="labChip' + (PR.replay ? ' on' : '') + '" data-act="practice:replay:1">재생</button></div></div>' +
        '<div class="prOptRow"><span>덱</span><div class="labChips" style="margin:0"><button type="button" class="labChip' + (PR.deckMode === 'current' ? ' on' : '') + '" data-act="practice:deck:current">현재 덱</button><button type="button" class="labChip' + (PR.deckMode === 'rec' ? ' on' : '') + '" data-act="practice:deck:rec">추천 덱</button></div></div>' +
      '</div>' + list +
      '<div class="hmBtns"><button type="button" class="hmBtn sec" data-act="close">닫기</button></div></div>');
  }
  function updatePracticeBar() {
    const el = $id('prBarText'); if (!el) return;
    const st = STAGES[PR.idx] || STAGES[0];
    el.textContent = '📖 연습 모드 · 보상/진행도 무영향 · ' + st.id + ' ' + st.name + (phase === 'fight' ? ' · 전투 중' : (phase === 'end' ? ' · 종료' : ' · 준비'));
  }
  function startPractice(idx, opts) {
    opts = opts || {};
    if (PR.on) return false;
    idx = clamp(idx | 0, 0, STAGES.length - 1);
    closeModal();
    hideHub();
    PR.lsBackup = snapshotLS();
    PR.bak = { deckNames: deckNames.slice() };
    PR.on = true; PR.idx = idx; PR.replay = !!opts.replay; PR.deckMode = opts.deckMode || PR.deckMode || 'current'; PR.result = null;
    try { hideTitle(); } catch (e) { }
    try { closeDeck(); } catch (e) { }
    try { if (typeof TUT !== 'undefined' && TUT.on && typeof tutSkip === 'function') tutSkip(); } catch (e) { }
    MODE = 'practice'; gameOn = false;
    let names;
    if (PR.deckMode === 'rec') names = recDeckNames();
    else {
      /* 현재 덱 = 저장된 덱(da_deck_v26) 우선 → 없으면 메모리 deckNames → 그래도 16장이 아니면 추천 덱 */
      let cur = [];
      try { const sv = loadSavedDeck(); if (sv && sv.length === 16) cur = sv.filter((n) => !!UbyN[n]); } catch (e) { }
      if (cur.length !== 16) cur = deckNames.filter((n) => !!UbyN[n]);
      names = (cur.length === 16) ? cur.slice() : recDeckNames();
    }
    setDeck(names);
    reset();
    round = idx; gate = 10; gold = 10 + 10 * idx; reroll = idx; buff = {}; shield = 0; used = []; team = []; bench = []; hand = []; slots = 4;
    queue = []; foes = []; shots = []; timer = 0; left = 0; loseWhy = ''; phase = 'set'; sel = null; speed = 1; dkOpen = false;
    deal(); plan(); ui(); fit();
    document.body.classList.add('practice-mode');
    hidePracticeResult(); updatePracticeBar();
    clearInterval(PR.timer); PR.timer = setInterval(prTick, 220);
    playSfx('round');
    if (PR.replay) {
      const st = STAGES[idx];
      const introKey = st.intro || (st.concept != null ? st.concept : null);
      setTimeout(function () {
        try {
          if (introKey && INTRO[introKey]) showStory(introKey);
          else if (idx === 0 && typeof ch1Play === 'function' && window.STORY_CH1) ch1Play(window.STORY_CH1.story, function () { });
        } catch (e) { }
      }, 60);
    }
    return true;
  }
  function practiceRestart() {
    if (!PR.on) return;
    hidePracticeResult();
    phase = 'set'; foes = []; queue = []; shots = []; floats = []; vfx = []; fxq = []; timer = 0; left = 0; loseWhy = ''; gate = 10;
    gold = 10 + 10 * PR.idx; reroll = PR.idx; buff = {}; shield = 0; used = []; team = []; bench = []; hand = []; slots = 4; sel = null; speed = 1;
    try { hideStory(); } catch (e) { }
    try { hidePrologueClear(); } catch (e) { }
    deal(); plan(); ui(); fit();
    PR.result = null; updatePracticeBar(); playSfx('click');
  }
  function showPracticeResult(kind) {
    const st = STAGES[PR.idx] || STAGES[0];
    prResult.innerHTML = '<div class="hmPanel">' +
      '<div class="hmTitle"><span>' + (kind === 'clear' ? '🎉 연습 클리어!' : '💥 연습 종료') + '</span><span class="prBadge">연습 모드 · 보상/진행도 무영향</span></div>' +
      '<p class="hmText">' + (kind === 'clear'
        ? st.id + ' ' + st.name + ' — 연습 클리어! 보상·영입·진행도에는 아무것도 반영되지 않았어요.'
        : st.id + ' ' + st.name + ' — 이번 연습은 교문이 뚫렸어요. 다시 도전해 볼까요?') + '</p>' +
      '<div class="hmBtns">' +
        '<button type="button" class="hmBtn sec" data-act="pr:exit">🏋️ 훈련장으로</button>' +
        '<button type="button" class="hmBtn sec" data-act="pr:other">📖 다른 스테이지</button>' +
        '<button type="button" class="hmBtn" data-act="pr:again">🔄 다시 하기</button>' +
      '</div></div>';
    prResult.classList.add('show');
    playSfx(kind === 'clear' ? 'win' : 'lose');
  }
  function hidePracticeResult() { prResult.classList.remove('show'); prResult.innerHTML = ''; }
  prResult.addEventListener('click', function (e) {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'pr:again') { practiceRestart(); }
    else if (act === 'pr:other') { exitPractice(); openPracticeModal(); }
    else if (act === 'pr:exit') { exitPractice(); }
  });
  $id('prExitBtn').addEventListener('click', function () { exitPractice(); });
  function prTick() {
    if (!PR.on) return;
    if (phase === 'end' && !PR.result) {
      const win = gate > 0 && !loseWhy;
      PR.result = win ? 'clear' : 'lose';
      showPracticeResult(PR.result);
    }
    updatePracticeBar();
  }
  function exitPractice() {
    if (!PR.on) return;
    clearInterval(PR.timer); PR.on = false; PR.result = null;
    hidePracticeResult();
    document.body.classList.remove('practice-mode');
    try { hideStory(); } catch (e) { }
    try { hidePrologueClear(); } catch (e) { }
    try { if (window.__ch1 && window.__ch1.open) { c1HideAll(); } } catch (e) { }
    restoreLS(PR.lsBackup); PR.lsBackup = null;
    try { if (PR.bak && PR.bak.deckNames) setDeck(PR.bak.deckNames); } catch (e) { }
    MODE = 'story'; gameOn = false; phase = 'set'; foes = []; queue = []; team = []; bench = []; hand = []; used = []; buff = {}; gold = 10; gate = 10; round = 0; sel = null; speed = 1; loseWhy = ''; left = 0; timer = 0;
    try { reset(); fit(); ui(); } catch (e) { }
    openHub('training', 'default');
  }

  /* ---------------------------------------------------------------- index.html 연동 훅 */
  /* 전투 엔진 훅: lab 피해 집계 (direct() · 화상 틱에서 호출) */
  window.__labHit = function (src, f, dmg) {
    if (!LAB.on || !(dmg > 0)) return;
    if (src && src._labId != null) { LAB.dmg[src._labId] = (LAB.dmg[src._labId] || 0) + dmg; }
    LAB.total += dmg;
  };
  /* 전투 엔진 훅: 웨이브 전멸 판정 직전(step 내부) — lab/practice 에서는 라운드 진행·보상·저장을 막는다 */
  window.__hubWaveCleared = function () {
    if (LAB.on) return true;
    if (PR.on) {
      if (phase === 'fight') {
        phase = 'end'; PR.result = 'clear';
        try { ui(); } catch (e) { }
        showPracticeResult('clear');
      }
      return true;
    }
    return false;
  };

  /* 상단 버튼 */
  function blurBtn(e) { try { if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); } catch (_) { } }
  const hubSfxBtn = $id('hubSfxBtn');
  function syncSfxBtn() {
    try {
      if (!hubSfxBtn) return;
      const ui = window.__sfxUI;
      if (ui && ui.icon) { hubSfxBtn.textContent = ui.icon(); hubSfxBtn.title = ui.label(); hubSfxBtn.setAttribute('aria-label', ui.label()); hubSfxBtn.setAttribute('aria-pressed', String(!!(ui.state && ui.state().muted))); }
    } catch (e) { }
  }
  if (hubSfxBtn) hubSfxBtn.addEventListener('click', function (e) {
    blurBtn(e);
    try { if (window.__sfxUI && window.__sfxUI.toggle) window.__sfxUI.toggle(); } catch (err) { }
    syncSfxBtn(); playSfx('click');
  });
  try { if (window.__sfxUI) window.__sfxUI.onChange = syncSfxBtn; } catch (e) { }
  syncSfxBtn();
  $id('hubGoFight').addEventListener('click', function (e) { blurBtn(e); playSfx('click'); toFight(); });
  $id('hubFast').addEventListener('click', function (e) { blurBtn(e); playSfx('click'); openFastModal(); });
  $id('hubHelp').addEventListener('click', function (e) { blurBtn(e); playSfx('click'); openHelpModal(); });
  $id('hubTitle').addEventListener('click', function (e) { blurBtn(e); playSfx('click'); closeToTitle(); });

  /* 타이틀 · 스테이지 화면의 아카데미 버튼 */
  (function () {
    const tsHub = $id('tsHub');
    if (tsHub) tsHub.addEventListener('click', function () { playSfx('click'); openHub('plaza', 'default'); });
    const hubBtn = $id('hubBtn');
    if (hubBtn) hubBtn.addEventListener('click', function () {
      playSfx('click');
      if (typeof TUT !== 'undefined' && TUT.on) return;
      if (typeof gameOn !== 'undefined' && gameOn) { try { saveSnap(); } catch (e) { } }
      openHub('plaza', 'default');
    });
    /* 전투 시작 버튼(#go) — practice 모드에서 phase 'end' 일 때 덱 편성으로 새지 않게 가로채기 */
    const goEl = $id('go');
    if (goEl) {
      const origGo = goEl.onclick;
      goEl.onclick = function () {
        if (PR.on) {
          if (phase === 'set') { if (typeof TUT !== 'undefined' && TUT.on) return; start(); }
          else if (phase === 'end') { practiceRestart(); }
          return;
        }
        if (LAB.on) return;
        if (typeof origGo === 'function') origGo.call(this);
      };
    }
  })();

  /* ---------------------------------------------------------------- 부팅 · ?hub= */
  function bootFromQuery() {
    let q = null;
    try { q = new URLSearchParams(location.search).get('hub'); } catch (e) { }
    if (!q) return;
    const key = String(q).toLowerCase();
    const alias = { '1': 'plaza', plaza: 'plaza', training: 'training', dorm_fire: 'dorm_fire', fire: 'dorm_fire', dorm_water: 'dorm_water', water: 'dorm_water', dorm_earth: 'dorm_earth', earth: 'dorm_earth', dorm_wind: 'dorm_wind', wind: 'dorm_wind' };
    const id = alias[key]; if (!id) return;
    openHub(id, 'default');
  }

  /* ---------------------------------------------------------------- 검증 API */
  window.__v41 = {
    get version() { return 'v42'; },
    get open() { return S.open; },
    get mapId() { return S.mapId; },
    get maps() { return Object.keys(HD.maps); },
    get player() { return { x: S.px, y: S.py, dir: S.dir, base: S.base, flip: S.flip, moving: S.moving }; },
    get near() { return S.near ? S.near.id : null; },
    get moving() { return S.moving; },
    get modalKind() { return S.modal ? S.modal.kind : null; },
    get transitioning() { return !!S.trans; },
    get hubActive() { return !!window.__HUB_ACTIVE; },
    get paused() { try { return Loop.isPaused(); } catch (e) { return false; } },
    get bgReady() { const b = S.map && BG[S.mapId]; return !!(b && b.complete && b.naturalWidth); },
    get cam() { return { x: S.camX, y: S.camY, scale: S.scale, visW: S.visW, visH: S.visH }; },
    portals() { return (S.map ? S.map.portals : []).map((p) => ({ id: p.id, kind: p.kind, x: p.x, y: p.y, r: p.r, spot: p.spot || null, to: p.to || null, spawn: p.spawn || null, label: p.label || null, locked: !!p.locked, msg: p.msg || null })); },
    get walk() { return { moving: S.moving, animT: S.animT, base: S.base, flip: S.flip, dir: S.dir, strip: walkStripReady('commander', S.base), frame: S.moving ? (Math.floor(S.animT / ((HD.chars.commander.walk || {}).dur ? HD.chars.commander.walk.dur / 1000 : 0.108)) % 6) : -1, speed: 170, dur: (HD.chars.commander.walk || {}).dur || 108, n: (HD.chars.commander.walk || {}).n || 6 }; },
    get mapInfo() { const m = S.map || {}; return { id: m.id || null, image: m.image || null, walkPolyN: (m.walkPoly || []).length, obstaclesN: (m.obstacles || []).length, decorN: (m.decor || []).length }; },
    npcs() { return ((S.map && S.map.npcs) || []).map((n) => ({ id: n.id, name: n.name, x: n.x, y: n.y, interactR: n.interactR || 70 })); },
    walkableAt(x, y) { return !!S.map && walkable(S.map, x, y); },
    teleport(x, y) { if (S.map && walkable(S.map, x, y)) { S.px = x; S.py = y; S.target = null; S.stuck = 0; return true; } return false; },
    setArm(id, v) { S.arm[id] = !!v; },
    toClient(x, y) { const r = canvas.getBoundingClientRect(); return [(x - S.camX) * S.scale + r.left, (y - S.camY) * S.scale + r.top]; },
    interact() { if (S.near) { doInteract(S.near); return true; } return false; },
    interactAt(id) { const o = findInteractable(id); if (o) { doInteract(o); return true; } return false; },
    modalButtons() { return Array.prototype.map.call(modalEl.querySelectorAll('button'), (b) => b.textContent.trim()); },
    clickModal(act) { const b = modalEl.querySelector('[data-act="' + act + '"]'); if (b) { b.click(); return true; } return false; },
    hub: { open: openHub, close: hideHub, toTitle: closeToTitle, toFight: toFight },
    lab: {
      start: startLab, exit: exitLab, place: labPlace, startFight: labStartFight, reset: labReset,
      select(name) { LAB.sel = name; labRenderGrid(); updateLabPanel(); },
      setDummies(n) { LAB.dummies = clamp(n | 0, 1, 3); if (LAB.on && phase === 'fight') { foes = foes.filter((f) => !(f && f.labDummy)); spawnLabDummies(); } updateLabPanel(); },
      setSpeed(n) { LAB.speed = n === 2 ? 2 : 1; try { speed = LAB.speed; } catch (e) { } },
      get on() { return LAB.on; },
      get state() {
        const el = LAB.fightStart ? Math.max(0.001, (performance.now() - LAB.fightStart) / 1000) : 0.001;
        const rows = team.map((u) => ({ name: u.n, id: u._labId, l: u.l, row: u.row, dmg: LAB.dmg[u._labId] || 0, dps: LAB.dmg[u._labId] ? (LAB.dmg[u._labId] / el) : 0 }));
        return { on: LAB.on, sel: LAB.sel, dummies: LAB.dummies, speed: LAB.speed, phase: (typeof phase !== 'undefined' ? phase : null), mode: (typeof MODE !== 'undefined' ? MODE : null), round: (typeof round !== 'undefined' ? round : null), units: rows, total: LAB.total, kills: LAB.kills, elapsed: el, foes: foes.filter((f) => f && f.labDummy).map((f) => ({ l: f.l, hp: f.hp, max: f.max })) };
      }
    },
    practice: {
      openModal: openPracticeModal, start: startPractice, exit: exitPractice, restart: practiceRestart,
      get on() { return PR.on; },
      get state() { return { on: PR.on, idx: PR.idx, replay: PR.replay, deckMode: PR.deckMode, result: PR.result, phase: (typeof phase !== 'undefined' ? phase : null), mode: (typeof MODE !== 'undefined' ? MODE : null), round: (typeof round !== 'undefined' ? round : null), gate: (typeof gate !== 'undefined' ? gate : null), gold: (typeof gold !== 'undefined' ? gold : null), team: team.length, resultShown: prResult.classList.contains('show'), deck: deckNames.slice(), cleared: Array.from(clearedSet()) }; }
    },
    /* 검증용: 현재 localStorage 스냅샷 해시(키 정렬 후 문자열 길이·값 비교) */
    lsKeys() { const o = snapshotLS(); return Object.keys(o).sort(); }
  };
  window.DAHub = { open: openHub, close: hideHub, toTitle: closeToTitle, toFight: toFight, startLab: startLab, openPractice: openPracticeModal, warm: function () { return { labOn: LAB.on, prOn: PR.on }; } };
  window.__v42 = window.__v41;

  /* ---------------------------------------------------------------- 시작 */
  bootFromQuery();
  if (window.innerWidth >= 0) { try { if (S.open) resize(); } catch (e) { } }
})();
