/* =====================================================================
   디펜스 아카데미 — HD-2D 파일럿 설정 (data/hd2d_config.js)
   ---------------------------------------------------------------------
   · ?world=hd2d 일 때만 로드된다(기본 v45·?world=v42 는 이 파일을 받지 않음).
   · 클로드 턴 22 설계 §3-2 좌표/카메라 · §3-3 빛/효과 시작값을 그대로 옮긴 설정값.
   · 새 그림 0장: 기존 에셋(world_v43·world_v44)만 사용한다.
   ===================================================================== */
(function () {
  'use strict';
  window.DA_HD2D_CONFIG = {
    version: 'hd2d-pilot-1',
    /* ---- 좌표(§3-2): 1m = 월드 48px ---- */
    units: {
      pxPerMeter: 48,                 /* 1m = 월드 48px (지휘관 약 1.8m) */
      pitchDeg: 40,                   /* 내려보는 각 40° (25~35 로 낮추면 그림 각도와 어긋남) */
      fovDeg: 22,                     /* 시야각 22° */
      camDist: 38.6,                  /* 카메라 거리(m) ≈ 38.6 · 넓게 보기 ÷ 0.85 */
      wideDiv: 0.85,
      /* X = x / 48 · Z = y / 48 / sin(40°) · 세운 판 높이 = h / 48 / cos(40°) */
      zScale: 1 / Math.sin(40 * Math.PI / 180),
      hScale: 1 / Math.cos(40 * Math.PI / 180)
    },
    /* ---- 내부 해상도 상한 · 품질 단계 ---- */
    quality: {
      maxInternalW: 1280,
      maxInternalH: 720,
      auto: { measureMs: 3000, minFps: 26, steps: ['dof', 'bloom', 'shadow'] }
    },
    /* ---- 효과 시작값(§3-3) ---- */
    effects: {
      dof: { focusRange: 3.2, maxBlur: 2.6, radius: 4.2 },        /* 지휘관 앞뒤 3.2m 또렷 */
      bloom: { threshold: 0.72, strength: 0.38, radius: 1.0 },     /* 문턱 0.72 · 세기 0.38 */
      fog: { behindPlayer: 6, span: 24 },                          /* 지휘관보다 6m 뒤부터 */
      shadow: { mapSize: 1024, extent: 34, near: 1, far: 110 },
      lights: { maxCount: 4, distance: 7, decay: 1.6 },            /* 가까운 4개만 · 그림자 없음 */
      tintBg: 0.55,                                                /* 배경 원래 색 0.55 */
      tintChar: 0.85                                               /* 캐릭터 원래 색 0.85 (얼굴 어두움 방지) */
    },
    /* ---- 시간대 프리셋: 기본 황혼(dusk) · 낮(day) 전환 ---- */
    presets: {
      dusk: {
        label: '황혼', icon: '🌙',
        clear: '#2a1f2a',
        bgTint: [1.0, 0.90, 0.83], tintMul: 0.56,      /* 배경 원래색 × 0.56 × 따뜻한 황혼 기운 */
        charTint: [1.0, 0.92, 0.86], charMul: 0.85,     /* 캐릭터 원래색 × 0.85 × 기운 */
        sunColor: '#FFAE72', sunIntensity: 1.15, sunDir: [-0.52, 0.72, 0.46],
        hemiSky: '#8688e6', hemiGround: '#4c3a48', hemiIntensity: 0.58,
        ambient: '#4a4058', ambientIntensity: 0.3,
        fogColor: '#6a5560', fogTint: 1.0,
        groundTint: [1.0, 0.94, 0.89],
        lampIntensity: 26, lampOn: true, glowOpacity: 1.0,
        groundTone: 1.0, exposure: 1.08, vignette: 0.34
      },
      day: {
        label: '낮', icon: '☀️',
        clear: '#9fc0de',
        bgTint: [1.0, 0.99, 0.95], tintMul: 0.93,
        charTint: [1.0, 0.99, 0.96], charMul: 0.96,
        sunColor: '#FFF1D6', sunIntensity: 1.85, sunDir: [-0.46, 0.80, 0.38],
        hemiSky: '#bcd9ff', hemiGround: '#7d8a66', hemiIntensity: 0.95,
        ambient: '#dfe9ff', ambientIntensity: 0.35,
        fogColor: '#bcd2e6', fogTint: 1.0,
        groundTint: [1.0, 0.99, 0.95],
        lampIntensity: 0, lampOn: false, glowOpacity: 0.18,
        groundTone: 1.0, exposure: 1.02, vignette: 0.18
      }
    },
    /* ---- 등불 위치(월드 px · 발밑 기준) — 가까운 4개만 PointLight(그림자 없음) ---- */
    lamps: [
      { id: 'lamp_1', x: 1260, y: 985, hPx: 124, size: 2.9 },
      { id: 'lamp_2', x: 1940, y: 985, hPx: 124, size: 2.9 },
      { id: 'lamp_3', x: 1260, y: 1305, hPx: 124, size: 2.9 },
      { id: 'lamp_4', x: 1940, y: 1305, hPx: 124, size: 2.9 },
      { id: 'lamp_5', x: 1440, y: 1595, hPx: 124, size: 2.9 },
      { id: 'lamp_6', x: 1760, y: 1595, hPx: 124, size: 2.9 },
      { id: 'lamp_7', x: 760, y: 1085, hPx: 124, size: 2.9 },
      { id: 'lamp_8', x: 1040, y: 825, hPx: 124, size: 2.9 },
      { id: 'brazier_1', x: 790, y: 1655, hPx: 66, size: 3.4 },
      { id: 'brazier_2', x: 1070, y: 1655, hPx: 66, size: 3.4 }
    ],
    lampColor: '#FFB060',
    /* ---- 아틀라스(생성 0장 · 로컬 재배열) ---- */
    assets: {
      rig4032: 'assets/world_v44/heroes40_rig8_C_4032.webp?v=45',
      rig4032Layout: { cols: 36, rows: 18, cell: 112 },
      heroIdleAtlas: 'assets/heroes40_game_atlas_v2.webp?v=44',
      heroIdleLayout: { cols: 10, cell: 112 },
      cmdStatic: { sw: 'assets/world_v44/cmd_bare_sw.webp?v=44', ne: 'assets/world_v44/cmd_bare_ne.webp?v=44' },
      cmdWalk: {
        sw: 'assets/world_v44/cmd_rig8_C_sw_strip.webp?v=44', ne: 'assets/world_v44/cmd_rig8_C_ne_strip.webp?v=44',
        frames: 8, frameW: 112, feet: 108
      },
      /* 배경 대형 지면(3200×2000, 4096 이하) — 기존 v44 파일 그대로 */
      ground: 'assets/world_v44/ground_world.webp?v=44'
    },
    /* 화면을 가리는 남쪽 벚나무(HD 렌더 층에서만 반투명 페이드 · 2D 원본 좌표 불변) */
    occlusionFade: { alpha: 0.30, rate: 4.5 }
  };
})();
