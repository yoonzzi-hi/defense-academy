/* =====================================================================
   디펜스 아카데미 — HD-2D 광장 파일럿 렌더러 (hub_render3d.js)
   ---------------------------------------------------------------------
   · ?world=hd2d 일 때만 로드(index.html 로더) · 기본 v45·?world=v42 는 이 파일을 받지 않음.
   · 아래 층: 새 WebGL 캔버스(#worldCanvas3d) — 바닥·건물·나무·소품·지휘관/영웅 빌보드·빛·그림자·후처리
     위 층: 기존 투명 worldCanvas(2D) — 이름표·말풍선·미니맵·터치 입력·디버그 HUD (hub_world.js)
   · 공개 API: init / draw / project / pick / resize / dispose / setTime / toggleTime / stats / active
   · WebGL 초기화 실패·컨텍스트 손실 시 false 를 돌려주고 hub_world.js 가 기존 2D 렌더러로 자동 폴백한다.
   · 새 그림 0장: 기존 assets/world_v43·world_v44(ground_world · heroes40_rig8_C_4032 재배열본)만 사용.
   · 클로드 턴 22 §3-2/§3-3 값: 1m=48px · X=x/48 · Z=y/48/sin40° · 판 높이 h/48/cos40° ·
     내려보는 각 40° · 시야각 22° · 거리 38.6m(넓게 ÷0.85) · 해 #FFA860 1.15 · 하늘빛 0.55 ·
     등불 가까운 4개 #FFB060 7m 그림자 없음 · DOF 지휘관 앞뒤 3.2m · Bloom 0.72/0.38 · 안개 +6m.
   ===================================================================== */
(function () {
  'use strict';
  var CFG = window.DA_HD2D_CONFIG;
  var U = CFG.units;
  var T = null;   /* window.THREE_DA (지연 확보) */

  var st = {
    inited: false, ready: false, failed: false, active: false,
    api: null, q: null, time: 'dusk',
    flags: { shadow: true, dof: true, bloom: true, fog: true, lights: true },
    forced: {}, quality: 'auto', tier: 'high', tierManual: false,
    cw: 1280, ch: 720, dpr: 1, rw: 0, rh: 0,
    frame: null, lastNow: 0, buf: new Float32Array(180), bi: 0, bn: 0, curMs: 16.7,
    autoT0: 0, autoAcc: 0, autoN: 0, autoStep: 0,
    gpu: 'unknown', calls: 0, drawMs: 0, lost: false, initedAt: 0
  };

  var renderer, gl, scene, cam, orthoCam, quadGeo, quadMesh;
  var rtScene, rtDof, rtHalfA, rtHalfB, rtBlurA, rtBlurB;
  var dofMat, brightMat, blurMat, compMat;
  var sun, hemi, amb, pointLights = [], fog;
  var ground, skirt, bgMaterials = [], objMeshes = [], objByKey = {};
  var glowMeshes = [], blobTex = null, glowTex = null;
  var cmdMesh = null, cmdMat = null, npcMeshes = {}, heroMeshes = {}, blobMeshes = {};
  var texCache = {}, charTex = {};
  var rigImg = null, rigTex = null, idleTex = null;
  var v3a, v3b, m4;
  var presetApplied = null;

  /* ------------------------------------------------------------ 유틸 */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function toX(wx) { return wx / U.pxPerMeter; }
  function toZ(wy) { return (wy / U.pxPerMeter) * U.zScale; }
  function toH(px) { return (px / U.pxPerMeter) * U.hScale; }

  /* ------------------------------------------------------------ 셰이더 */
  var CHAR_VS = [
    'varying vec2 vUv;',
    'void main(){ vUv = uv; vec3 p = position; p.x *= uFlipX; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }'
  ].join('\n');
  var CHAR_FS = [
    'uniform sampler2D uMap; uniform vec2 uOffset; uniform vec2 uSize; uniform vec3 uTint; uniform float uOpacity;',
    'varying vec2 vUv;',
    'void main(){ vec2 uv = uOffset + vUv * uSize; vec4 c = texture2D(uMap, uv); if (c.a < 0.5) discard; gl_FragColor = vec4(c.rgb * uTint, uOpacity); }'
  ].join('\n');
  var QUAD_VS = [
    'varying vec2 vUv;',
    'void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
  ].join('\n');
  var DOF_FS = [
    'precision highp float;',
    'uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uTexel;',
    'uniform float uNear; uniform float uFar; uniform float uFocus; uniform float uBand; uniform float uFalloff; uniform float uMaxBlur;',
    'varying vec2 vUv;',
    'float lin(float d){ float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear)); }',
    'void main(){',
    '  vec4 base = texture2D(tColor, vUv);',
    '  float depth = lin(texture2D(tDepth, vUv).x);',
    '  float d = abs(depth - uFocus);',
    '  float coc = clamp((d - uBand) / uFalloff, 0.0, 1.0);',
    '  if (coc <= 0.002) { gl_FragColor = base; return; }',
    '  float r = coc * uMaxBlur;',
    '  vec3 acc = base.rgb; float ws = 1.0;',
    '  for (int i = 0; i < 12; i++) {',
    '    float fi = float(i);',
    '    float a = fi * 2.39996323;',
    '    float rr = sqrt((fi + 0.5) / 12.0);',
    '    vec2 off = vec2(cos(a), sin(a)) * rr * r * uTexel;',
    '    vec4 s = texture2D(tColor, vUv + off);',
    '    float w = 1.0 - rr * 0.55;',
    '    acc += s.rgb * w; ws += w;',
    '  }',
    '  gl_FragColor = vec4(acc / ws, base.a);',
    '}'
  ].join('\n');
  var BRIGHT_FS = [
    'precision highp float;',
    'uniform sampler2D tColor; uniform float uThreshold; varying vec2 vUv;',
    'void main(){ vec4 c = texture2D(tColor, vUv); float l = max(c.r, max(c.g, c.b)); float k = smoothstep(uThreshold, uThreshold + 0.22, l); gl_FragColor = vec4(c.rgb * k, 1.0); }'
  ].join('\n');
  var BLUR_FS = [
    'precision highp float;',
    'uniform sampler2D tColor; uniform vec2 uDir; varying vec2 vUv;',
    'void main(){ vec3 acc = texture2D(tColor, vUv).rgb * 0.227027;',
    '  acc += (texture2D(tColor, vUv + uDir * 1.384615).rgb + texture2D(tColor, vUv - uDir * 1.384615).rgb) * 0.316216;',
    '  acc += (texture2D(tColor, vUv + uDir * 3.230769).rgb + texture2D(tColor, vUv - uDir * 3.230769).rgb) * 0.070270;',
    '  gl_FragColor = vec4(acc, 1.0); }'
  ].join('\n');
  var COMP_FS = [
    'precision highp float;',
    'uniform sampler2D tBase; uniform sampler2D tBloom; uniform float uBloom; uniform float uExposure; uniform float uVignette; uniform float uAspect;',
    'varying vec2 vUv;',
    'vec3 aces(vec3 x){ const float a=2.51; const float b=0.03; const float c=2.43; const float d=0.59; const float e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }',
    'void main(){',
    '  vec3 c = texture2D(tBase, vUv).rgb;',
    '  vec3 b = texture2D(tBloom, vUv).rgb;',
    '  c += b * uBloom;',
    '  c *= uExposure;',
    '  vec2 q = vUv - 0.5; q.x *= uAspect;',
    '  float v = 1.0 - uVignette * smoothstep(0.35, 0.95, length(q));',
    '  c *= v;',
    '  c = aces(c);',
    '  float luma = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(luma), c, 0.90);',
    '  c = pow(c, vec3(1.0 / 2.2));',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'
  ].join('\n');

  /* ------------------------------------------------------------ 초기화 */
  function init(api) {
    if (st.inited) return st.active;
    st.inited = true; st.api = api;
    try {
      T = window.THREE_DA;
      if (!T) throw new Error('THREE_DA missing');
      var q = new URLSearchParams(location.search); st.q = q;
      ['shadow', 'dof', 'bloom', 'fog', 'lights'].forEach(function (k) {
        if (q.get(k) === '0') { st.flags[k] = false; st.forced[k] = true; st.quality = 'manual'; }
        else if (q.get(k) === '1') { st.forced[k] = true; st.quality = 'manual'; }
      });
      var qq = q.get('q'); if (qq) st.quality = qq;
      if (q.get('time') === 'day' || q.get('time') === 'dusk') st.time = q.get('time');
      st.tierManual = (st.quality !== 'auto');

      var cv = document.createElement('canvas');
      cv.id = 'worldCanvas3d'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;z-index:0;pointer-events:none;background:#15121a';
      var c2 = api.canvas2d;
      c2.parentNode.insertBefore(cv, c2);
      c2.style.zIndex = '1';
      st.canvas = cv;

      renderer = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' });
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      renderer.toneMapping = T.NoToneMapping;
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.autoClear = true;
      renderer.info.autoReset = false;
      gl = renderer.getContext();
      try {
        var ext = gl.getExtension('WEBGL_debug_renderer_info');
        st.gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      } catch (e) { st.gpu = 'unknown'; }

      cv.addEventListener('webglcontextlost', function (ev) {
        try { ev.preventDefault(); } catch (e) { }
        st.lost = true; st.failed = true; st.active = false;
        try { if (cv.parentNode) cv.parentNode.removeChild(cv); } catch (e) { }
        try { if (api.onContextLost) api.onContextLost(); } catch (e) { }
      }, false);

      rigImg = new Image(); rigImg.src = CFG.assets.rig4032;
      v3a = new T.Vector3(); v3b = new T.Vector3();

      st.active = true; st.initedAt = performance.now();
      return true;
    } catch (err) {
      try { console.warn('[hd2d] WebGL 초기화 실패 → 2D 폴백', err); } catch (e) { }
      st.failed = true; st.active = false;
      try { if (st.canvas && st.canvas.parentNode) st.canvas.parentNode.removeChild(st.canvas); } catch (e) { }
      return false;
    }
  }

  /* ------------------------------------------------------------ 텍스처 */
  function makeTex(img, pixel) {
    var t = new T.Texture(img);
    t.colorSpace = T.SRGBColorSpace;
    if (pixel) {
      t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false;
    } else {
      t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true;
      try { t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); } catch (e) { }
    }
    t.needsUpdate = true;
    return t;
  }
  function objTex(key, img) {
    if (!texCache[key]) texCache[key] = makeTex(img, false);
    return texCache[key];
  }
  function getCharTex(key, img, pixel) {
    if (!charTex[key]) charTex[key] = makeTex(img, pixel !== false);
    return charTex[key];
  }
  function makeGlowTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,245,220,1)');
    gr.addColorStop(0.18, 'rgba(255,214,150,0.95)');
    gr.addColorStop(0.42, 'rgba(255,160,84,0.55)');
    gr.addColorStop(0.72, 'rgba(255,120,50,0.16)');
    gr.addColorStop(1, 'rgba(255,100,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true;
    return t;
  }
  function makeBlobTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.36)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var t = new T.CanvasTexture(c); t.needsUpdate = true;
    return t;
  }

  /* ------------------------------------------------------------ 씬 구성 */
  function build() {
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(U.fovDeg, 16 / 9, 0.4, 220);
    orthoCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    /* 지면(기존 ground_world 3200×2000) */
    var gimg = st.api.getGroundImage();
    var gw = U.pxPerMeter * 3200 / 48; /* 3200px */
    var GWm = 3200 / U.pxPerMeter, GDm = (2000 / U.pxPerMeter) * U.zScale;
    var gGeo = new T.PlaneGeometry(GWm, GDm); gGeo.rotateX(-Math.PI / 2);
    var gTex = makeTex(gimg, false);
    var gMat = new T.MeshLambertMaterial({ map: gTex, color: 0xffffff });
    ground = new T.Mesh(gGeo, gMat);
    ground.position.set(GWm / 2, 0, GDm / 2);
    ground.receiveShadow = true;
    scene.add(ground);

    /* 월드 바깥 외곽 숲 바닥(어두운 자연색) — 빈 느낌 완화 */
    var sGeo = new T.PlaneGeometry(420, 420); sGeo.rotateX(-Math.PI / 2);
    var sMat = new T.MeshLambertMaterial({ color: 0x2a3a24 });
    skirt = new T.Mesh(sGeo, sMat);
    skirt.position.set(GWm / 2, -0.06, GDm / 2);
    skirt.receiveShadow = true;
    scene.add(skirt);

    /* 빛 */
    sun = new T.DirectionalLight(0xffffff, 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(CFG.effects.shadow.mapSize, CFG.effects.shadow.mapSize);
    var sc = sun.shadow.camera;
    sc.left = -CFG.effects.shadow.extent; sc.right = CFG.effects.shadow.extent;
    sc.top = CFG.effects.shadow.extent; sc.bottom = -CFG.effects.shadow.extent;
    sc.near = CFG.effects.shadow.near; sc.far = CFG.effects.shadow.far;
    sun.shadow.bias = -0.0006;
    scene.add(sun); scene.add(sun.target);
    hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(hemi);
    amb = new T.AmbientLight(0xffffff, 0.2); scene.add(amb);
    for (var i = 0; i < CFG.effects.lights.maxCount; i++) {
      var pl = new T.PointLight(CFG.lampColor, 0, CFG.effects.lights.distance, CFG.effects.lights.decay);
      pl.castShadow = false; scene.add(pl); pointLights.push(pl);
    }

    /* 공통 쿼드(NDC 풀스크린) */
    quadGeo = new T.PlaneGeometry(2, 2);
    quadMesh = new T.Mesh(quadGeo, null); quadMesh.frustumCulled = false;

    /* 렌더 타깃 */
    rtScene = makeRT(1280, 720, true);
    rtDof = makeRT(1280, 720, false);
    rtHalfA = makeRT(640, 360, false);
    rtHalfB = makeRT(640, 360, false);
    rtBlurA = makeRT(640, 360, false);
    rtBlurB = makeRT(640, 360, false);

    dofMat = new T.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uTexel: { value: new T.Vector2(1 / 1280, 1 / 720) }, uNear: { value: cam.near }, uFar: { value: cam.far }, uFocus: { value: 35 }, uBand: { value: CFG.effects.dof.focusRange * 0.5 }, uFalloff: { value: 11.0 }, uMaxBlur: { value: CFG.effects.dof.radius } },
      vertexShader: QUAD_VS, fragmentShader: DOF_FS, depthTest: false, depthWrite: false
    });
    brightMat = new T.ShaderMaterial({ uniforms: { tColor: { value: null }, uThreshold: { value: CFG.effects.bloom.threshold } }, vertexShader: QUAD_VS, fragmentShader: BRIGHT_FS, depthTest: false, depthWrite: false });
    blurMat = new T.ShaderMaterial({ uniforms: { tColor: { value: null }, uDir: { value: new T.Vector2() } }, vertexShader: QUAD_VS, fragmentShader: BLUR_FS, depthTest: false, depthWrite: false });
    compMat = new T.ShaderMaterial({ uniforms: { tBase: { value: null }, tBloom: { value: null }, uBloom: { value: CFG.effects.bloom.strength }, uExposure: { value: 1.0 }, uVignette: { value: 0.3 }, uAspect: { value: 16 / 9 } }, vertexShader: QUAD_VS, fragmentShader: COMP_FS, depthTest: false, depthWrite: false });

    glowTex = makeGlowTexture();
    blobTex = makeBlobTexture();

    /* 오브젝트 메시(텍스처는 이미지 준비되는 대로 지연 연결) */
    var OBJ = st.api.getObjects();
    var qGeo = new T.PlaneGeometry(1, 1);
    st.objQuad = qGeo;
    for (var k = 0; k < OBJ.length; k++) {
      var o = OBJ[k];
      var mat = new T.MeshBasicMaterial({ map: null, transparent: false, alphaTest: 0.5, depthWrite: true, fog: true });
      if (o.fadeWhenBehind) {
        mat.__fade = true;
      }
      var mesh = new T.Mesh(qGeo, mat);
      var w_m = o.w / U.pxPerMeter, h_m = toH(o.h);
      mesh.scale.set(w_m, h_m, 1);
      mesh.rotation.y = 0;   /* 카메라는 +Z(남쪽)에서 -Z(북쪽)를 내려다본다 → 기본 평면(+Z 면)이 카메라를 향한다 */
      var zoff = (k % 97) * 0.0012;   /* 같은 줄 겹침 z-fighting 방지용 미세 깊이 오프셋 */
      mesh.position.set(toX(o.x), h_m / 2, toZ(o.footY) + zoff);
      mesh.visible = false;
      mesh.castShadow = (o.kind === 'building' || o.kind === 'tree' || o.kind === 'wall' || (o.kind === 'prop' && o.h >= 70));
      mesh.receiveShadow = false;
      mesh.frustumCulled = true;
      scene.add(mesh);
      var rec = { o: o, mesh: mesh, mat: mat, zoff: zoff, w_m: w_m, h_m: h_m, alpha: 1, texKey: o.assetKey, fade: o.fadeWhenBehind ? CFG.occlusionFade.alpha : 1 };
      objMeshes.push(rec); objByKey[o.id] = rec;
    }

    /* 등불 글로우(가산 혼합 빌보드) */
    for (var li = 0; li < CFG.lamps.length; li++) {
      var L = CFG.lamps[li];
      var gm = new T.MeshBasicMaterial({ map: glowTex, color: new T.Color(CFG.lampColor), transparent: true, opacity: 1, depthWrite: false, blending: T.AdditiveBlending, fog: false });
      var gmesh = new T.Mesh(qGeo, gm);
      gmesh.rotation.y = 0;
      gmesh.scale.set(L.size, L.size, 1);
      gmesh.position.set(toX(L.x), toH(L.hPx), toZ(L.y) - 0.12);
      gmesh.renderOrder = 5;
      scene.add(gmesh);
      glowMeshes.push({ mesh: gmesh, mat: gm, def: L });
    }

    st.ready = true;
    resizeTargets(st.frame || { cw: 1280, ch: 720, dpr: 1 });
    applyPreset(true);
  }

  function makeRT(w, h, withDepth) {
    var opt = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.UnsignedByteType, depthBuffer: true, stencilBuffer: false };
    if (withDepth) { opt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); opt.depthTexture.format = T.DepthFormat; opt.depthTexture.minFilter = T.NearestFilter; opt.depthTexture.magFilter = T.NearestFilter; }
    var rt = new T.WebGLRenderTarget(w, h, opt);
    return rt;
  }

  /* ------------------------------------------------------------ 프리셋(시간대·효과) */
  function applyPreset(force) {
    if (!st.ready) return;
    var key = st.time + '|' + st.flags.shadow + st.flags.fog + st.flags.lights + st.flags.dof + st.flags.bloom;
    if (!force && presetApplied === key) return;
    presetApplied = key;
    var P = CFG.presets[st.time] || CFG.presets.dusk;
    renderer.setClearColor(new T.Color(P.clear), 1);
    sun.color.set(P.sunColor); sun.intensity = P.sunIntensity;
    sun.castShadow = !!st.flags.shadow;
    renderer.shadowMap.enabled = !!st.flags.shadow;
    hemi.color.set(P.hemiSky); hemi.groundColor.set(P.hemiGround); hemi.intensity = P.hemiIntensity;
    amb.color.set(P.ambient); amb.intensity = P.ambientIntensity;
    fog = st.flags.fog ? new T.Fog(new T.Color(P.fogColor), 30, 60) : null;
    scene.fog = fog;
    /* 배경 틴트 */
    var tr = P.bgTint[0] * P.tintMul, tg = P.bgTint[1] * P.tintMul, tb = P.bgTint[2] * P.tintMul;
    for (var i = 0; i < objMeshes.length; i++) objMeshes[i].mat.color.setRGB(tr, tg, tb);
    if (ground) ground.material.color.setRGB(P.groundTint[0] * P.groundTone, P.groundTint[1] * P.groundTone, P.groundTint[2] * P.groundTone);
    if (skirt) skirt.material.color.setRGB(0.16 * P.tintMul * 1.6, 0.24 * P.tintMul * 1.6, 0.15 * P.tintMul * 1.6);
    /* 캐릭터 틴트 */
    st.charTint = [P.charTint[0] * P.charMul, P.charTint[1] * P.charMul, P.charTint[2] * P.charMul];
    applyCharTint();
    /* 등불 글로우 */
    for (var g = 0; g < glowMeshes.length; g++) glowMeshes[g].mat.opacity = P.glowOpacity;
    /* 포인트 라이트 세기 */
    st.lampI = (P.lampOn && st.flags.lights) ? P.lampIntensity : 0;
    st.exposure = P.exposure; st.vignette = P.vignette;
    dofMat.uniforms.uBand.value = CFG.effects.dof.focusRange * 0.5;
    dofMat.uniforms.uMaxBlur.value = CFG.effects.dof.radius;
    brightMat.uniforms.uThreshold.value = CFG.effects.bloom.threshold;
    compMat.uniforms.uExposure.value = st.exposure;
    compMat.uniforms.uVignette.value = st.vignette;
  }
  function applyCharTint() {
    var c = st.charTint || [0.85, 0.75, 0.68];
    if (cmdMat) cmdMat.uniforms.uTint.value.set(c[0], c[1], c[2]);
    for (var k in npcMeshes) npcMeshes[k].mat.uniforms.uTint.value.set(c[0], c[1], c[2]);
    for (var h in heroMeshes) heroMeshes[h].mat.uniforms.uTint.value.set(c[0], c[1], c[2]);
  }
  function setTime(t) {
    if (t !== 'day' && t !== 'dusk') return st.time;
    st.time = t; applyPreset(true);
    return st.time;
  }
  function toggleTime() { return setTime(st.time === 'dusk' ? 'day' : 'dusk'); }

  /* ------------------------------------------------------------ 크기 */
  function resizeTargets(frame) {
    var cw = Math.max(200, frame.cw | 0), ch = Math.max(160, frame.ch | 0), dpr = Math.min(2, frame.dpr || 1);
    st.cw = cw; st.ch = ch; st.dpr = dpr;
    var bw = Math.max(2, Math.round(cw * dpr)), bh = Math.max(2, Math.round(ch * dpr));
    var cv = st.canvas;
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    var s = Math.min(1, CFG.quality.maxInternalW / bw, CFG.quality.maxInternalH / bh);
    var rw = Math.max(64, Math.round(bw * s)), rh = Math.max(64, Math.round(bh * s));
    if (rw !== st.rw || rh !== st.rh) {
      st.rw = rw; st.rh = rh;
      renderer.setPixelRatio(1);
      renderer.setSize(bw, bh, false);
      if (rtScene) {
        rtScene.setSize(rw, rh); rtDof.setSize(rw, rh);
        var hw = Math.max(32, rw >> 1), hh = Math.max(32, rh >> 1);
        rtHalfA.setSize(hw, hh); rtHalfB.setSize(hw, hh); rtBlurA.setSize(hw, hh); rtBlurB.setSize(hw, hh);
        dofMat.uniforms.uTexel.value.set(1 / rw, 1 / rh);
      }
    }
    if (cam) { cam.aspect = cw / ch; cam.updateProjectionMatrix(); }
    if (compMat) compMat.uniforms.uAspect.value = cw / ch;
  }
  function resize() { if (st.ready && st.frame) resizeTargets(st.frame); }

  /* ------------------------------------------------------------ 카메라 */
  function updateCamera(frame) {
    var cxw = frame.camX + frame.visW / 2, cyw = frame.camY + frame.visH / 2;
    var Xc = toX(cxw), Zc = toZ(cyw);
    var D = U.camDist / (frame.zoom || 1);
    var pitch = U.pitchDeg * Math.PI / 180;
    cam.position.set(Xc, D * Math.sin(pitch), Zc + D * Math.cos(pitch));
    cam.fov = U.fovDeg; cam.aspect = frame.cw / frame.ch;
    cam.near = Math.max(0.4, D - 26); cam.far = D + 75;
    cam.updateProjectionMatrix();
    cam.lookAt(Xc, 0, Zc);
    cam.updateMatrixWorld();
    st.camCenter = { x: Xc, z: Zc };
  }

  /* ------------------------------------------------------------ 오브젝트 동기화 */
  function syncObjects(frame) {
    var cx = st.camCenter.x, cz = st.camCenter.z;
    var halfW = (frame.visW / U.pxPerMeter) * 0.5 + 5;
    var dHalf = (frame.visH / U.pxPerMeter) * U.zScale * 0.5 + 7;
    for (var i = 0; i < objMeshes.length; i++) {
      var r = objMeshes[i], o = r.o;
      if (!r.texSet) {
        var img = st.api.getImage(o.assetKey);
        if (img && img.complete && img.naturalWidth) {
          r.mat.map = objTex(o.assetKey, img);
          r.mat.needsUpdate = true; r.texSet = true;
        }
      }
      if (!r.texSet) { r.mesh.visible = false; continue; }
      var mx = r.mesh.position.x, mz = r.mesh.position.z;
      r.mesh.visible = (mx + r.w_m * 0.5 > cx - halfW) && (mx - r.w_m * 0.5 < cx + halfW) && (mz + 1 > cz - dHalf - 8) && (mz - 2 < cz + dHalf + 12);
    }
  }

  /* ------------------------------------------------------------ 캐릭터 메시 */
  function makeCharMesh(tex, opts) {
    var mat = new T.ShaderMaterial({
      uniforms: {
        uMap: { value: tex }, uOffset: { value: new T.Vector2(0, 0) }, uSize: { value: new T.Vector2(1, 1) },
        uTint: { value: new T.Vector3(0.85, 0.75, 0.68) }, uOpacity: { value: 1 }, uFlipX: { value: 1 }
      },
      vertexShader: CHAR_VS.replace('uFlipX', 'uFlipX'), /* uniform 자동 선언됨 */
      fragmentShader: CHAR_FS, transparent: false, depthWrite: true, depthTest: true
    });
    /* ShaderMaterial 은 vertex 의 uniform 을 자동 선언하지 않으므로 uFlipX 선언 추가 */
    mat.vertexShader = 'uniform float uFlipX;\n' + CHAR_VS;
    var mesh = new T.Mesh(st.objQuad, mat);
    mesh.rotation.y = 0;
    scene.add(mesh);
    return { mesh: mesh, mat: mat };
  }
  function updateCharQuad(mesh, mat, wx, wy, wPx, cellPx, feetPx, tex, uOffX, uOffY, uSizeX, uSizeY, flip, yBobPx) {
    var w_m = wPx / U.pxPerMeter, h_m = (wPx / U.pxPerMeter) * U.hScale * (cellPx / cellPx);
    /* cell 은 정사각(112/112·512/512) 이므로 높이 = wPx/48/cos40 */
    var gapFrac = 1 - (feetPx / cellPx);
    mesh.scale.set(w_m, h_m, 1);
    mesh.position.set(toX(wx), h_m * 0.5 - h_m * gapFrac + (yBobPx || 0) / U.pxPerMeter * U.hScale, toZ(wy));
    mat.uniforms.uMap.value = tex;
    mat.uniforms.uOffset.value.set(uOffX, uOffY);
    mat.uniforms.uSize.value.set(uSizeX, uSizeY);
    mat.uniforms.uFlipX.value = flip ? -1 : 1;
    mesh.visible = true;
  }
  function blobFor(key) {
    if (!blobMeshes[key]) {
      var bm = new T.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.62, depthWrite: false, fog: false });
      var g = quadGeo; /* 2x2 NDC 지오메트리는 크기 2 → scale 1 이 2m */
      var m = new T.Mesh(g, bm);
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 1;
      scene.add(m);
      blobMeshes[key] = m;
    }
    return blobMeshes[key];
  }
  function placeBlob(key, wx, wy, rx, rz, opacity) {
    var m = blobFor(key);
    m.position.set(toX(wx), 0.035, toZ(wy));
    m.scale.set(rx / 2, rz / 2, 1);
    m.material.opacity = opacity;
    m.visible = true;
  }

  function syncCharacters(frame, now) {
    var api = st.api, cw = frame.cw, ch = frame.ch;
    /* --- 지휘관 --- */
    var cmd = api.getCommander();
    if (cmd) {
      var base = frame.pBase === 'ne' ? 'ne' : 'sw';
      var stripImg = cmd.walk[base], stripOn = !!(stripImg && stripImg.complete && stripImg.naturalWidth);
      var staticImg = cmd.img[base];
      var tex, ox = 0, oy = 0, sx = 1, sy = 1, useFlip = !!frame.pFlip;
      if (frame.moving && stripOn) {
        var dur = clamp(70 * 120 / (frame.curSpeed || 120), 46, 84) / 1000;
        var fi = ((Math.floor(frame.animT / dur) % 8) + 8) % 8;
        tex = getCharTex('cmd_walk_' + base, stripImg, true);
        sx = 1 / 8; sy = 1; ox = fi / 8; oy = 0;
      } else if (staticImg && staticImg.complete && staticImg.naturalWidth) {
        tex = getCharTex('cmd_static_' + base, staticImg, true);
      }
      if (tex) {
        if (!cmdMesh) { var cm = makeCharMesh(tex); cmdMesh = cm.mesh; cmdMat = cm.mat; }
        updateCharQuad(cmdMesh, cmdMat, frame.px, frame.py, 96, 112, 108, tex, ox, oy, sx, sy, useFlip, 0);
        cmdMat.uniforms.uTint.value.set(st.charTint[0], st.charTint[1], st.charTint[2]);
        placeBlob('__player', frame.px, frame.py + 1, 2.3, 1.0, 0.55);
      }
    }
    /* --- NPC (발터·실습교관) --- */
    var npcs = frame.npcs || [];
    for (var i = 0; i < npcs.length; i++) {
      var n = npcs[i], key = 'npc_' + n.id;
      var cdef = api.getChar(n.sprite || n.id);
      if (!cdef) continue;
      var v = n.dir === 'NE' ? 'ne' : 'sw';
      var im = cdef.img[v] || cdef.img.sw;
      if (!(im && im.complete && im.naturalWidth)) continue;
      var tx = getCharTex('npc_' + (n.sprite || n.id) + '_' + v, im, true);
      var rec = npcMeshes[key];
      if (!rec) { var nm = makeCharMesh(tx); rec = { mesh: nm.mesh, mat: nm.mat }; npcMeshes[key] = rec; }
      var nbob = n.moving ? -Math.abs(Math.sin((n.animT || 0) * Math.PI / 0.16)) * 2.4 : Math.sin(now / 520 + n.x) * 0.7;
      updateCharQuad(rec.mesh, rec.mat, n.x, n.y, 88, 512, 493, tx, 0, 0, 1, 1, !!n.flip, nbob);
      rec.mat.uniforms.uTint.value.set(st.charTint[0], st.charTint[1], st.charTint[2]);
      placeBlob(key, n.x, n.y + 1, 2.1, 0.9, 0.5);
    }
    /* --- 영웅 --- */
    var heroes = frame.heroes || [];
    var seen = {};
    var idleImg = api.getAtlasEl();
    var rigReady = !!(rigImg && rigImg.complete && rigImg.naturalWidth);
    if (rigReady && !rigTex) rigTex = makeTex(rigImg, true);
    if (idleImg && idleImg.complete && idleImg.naturalWidth && !idleTex) { idleTex = makeTex(idleImg, true); st.idleCols = Math.max(1, Math.round(idleImg.naturalWidth / 112)); st.idleRows = Math.max(1, Math.round(idleImg.naturalHeight / 112)); }
    for (var j = 0; j < heroes.length; j++) {
      var h = heroes[j]; seen[h.id] = 1;
      var rec2 = heroMeshes[h.id];
      if (!rec2) {
        var tex0 = rigTex || idleTex; if (!tex0) continue;
        var hm = makeCharMesh(tex0); rec2 = { mesh: hm.mesh, mat: hm.mat }; heroMeshes[h.id] = rec2;
      }
      var view = h.dir === 'NE' ? 'ne' : 'sw';
      var useTex = null, offX = 0, offY = 0, sizeX = 1, sizeY = 1, bobPx = 0;
      if (h.moving && rigReady && rigTex && h.rigRow != null) {
        var durH = clamp(70 * 72 / (h.speed || 72), 54, 100) / 1000;
        var fh = ((Math.floor(h.animT / durH) % 8) + 8) % 8;
        var oldIdx = h.rigRow * 8 + fh;
        var ncol = oldIdx % 36, nrow = Math.floor(oldIdx / 36);
        useTex = rigTex; sizeX = 112 / 4032; sizeY = 112 / 2016; offX = ncol * sizeX; offY = 1 - (nrow + 1) * sizeY;
      } else if (idleTex) {
        var c = h.cells ? (h.cells[view] || h.cells.sw) : { col: 0, row: 0 };
        useTex = idleTex; sizeX = 1 / (st.idleCols || 10); sizeY = 1 / (st.idleRows || 8); offX = c.col * sizeX; offY = 1 - (c.row + 1) * sizeY;
        bobPx = h.moving ? -Math.abs(Math.sin(h.animT * Math.PI / 0.15)) * 3.0 : Math.sin(now / 700 + h.phase) * 0.8;
      } else continue;
      updateCharQuad(rec2.mesh, rec2.mat, h.x, h.y, 96, 112, 108, useTex, offX, offY, sizeX, sizeY, !!h.flip, bobPx);
      rec2.mat.uniforms.uTint.value.set(st.charTint[0], st.charTint[1], st.charTint[2]);
      placeBlob('hero_' + h.id, h.x, h.y + 1, 1.9, 0.8, 0.5);
    }
    for (var id in heroMeshes) {
      if (!seen[id]) { try { scene.remove(heroMeshes[id].mesh); heroMeshes[id].mat.dispose(); } catch (e) { } delete heroMeshes[id]; var b = blobMeshes['hero_' + id]; if (b) { scene.remove(b); delete blobMeshes['hero_' + id]; } }
    }
    for (var hk in blobMeshes) {
      if (hk.indexOf('hero_') === 0 && !seen[hk.slice(5)]) { scene.remove(blobMeshes[hk]); delete blobMeshes[hk]; }
    }
  }

  /* ------------------------------------------------------------ 빛·그림자·안개·가림 */
  function updateLights(frame, now) {
    var P = CFG.presets[st.time] || CFG.presets.dusk;
    var cx = st.camCenter.x, cz = st.camCenter.z;
    var dir = P.sunDir, len = Math.sqrt(dir[0] * dir[0] + dir[1] * dir[1] + dir[2] * dir[2]) || 1;
    var S = 42;
    sun.position.set(cx + dir[0] / len * S, dir[1] / len * S, cz + dir[2] / len * S);
    sun.target.position.set(cx, 0, cz);
    sun.target.updateMatrixWorld();

    /* 등불: 지휘관과 가까운 4개만 */
    var maxN = CFG.effects.lights.maxCount;
    var arr = [];
    for (var i = 0; i < CFG.lamps.length; i++) {
      var L = CFG.lamps[i], dx = L.x - frame.px, dy = L.y - frame.py;
      arr.push({ i: i, d: dx * dx + dy * dy });
    }
    arr.sort(function (a, b) { return a.d - b.d; });
    var on = st.lampI > 0;
    for (var k = 0; k < pointLights.length; k++) {
      var pl = pointLights[k];
      if (!on || k >= arr.length) { pl.intensity = 0; continue; }
      var L2 = CFG.lamps[arr[k].i];
      pl.position.set(toX(L2.x), toH(L2.hPx) - 0.25, toZ(L2.y) - 0.22);
      var flick = 0.93 + 0.07 * Math.sin(now / 170 + arr[k].i * 1.7);
      pl.intensity = st.lampI * flick;
    }
    /* 글로우 깜빡임 */
    var gop = P.glowOpacity;
    for (var g = 0; g < glowMeshes.length; g++) {
      var gm = glowMeshes[g];
      gm.mat.opacity = gop * (0.86 + 0.14 * Math.sin(now / 150 + g * 1.9));
    }
  }
  function updateFog(frame) {
    if (!scene.fog) return;
    var focus = cam.position.distanceTo(v3a.set(toX(frame.px), 0.9, toZ(frame.py)));
    scene.fog.near = focus + CFG.effects.fog.behindPlayer;
    scene.fog.far = scene.fog.near + CFG.effects.fog.span;
  }
  function updateFade(frame, dt) {
    /* 화면 가림 처리: 카메라·지휘관 사이에 들어온 fadeWhenBehind 오브젝트를 부드럽게 반투명화 */
    if (!st.ready) return;
    var feet = project(frame.px, frame.py, 0);
    var head = project(frame.px, frame.py, 100);
    var lft = project(frame.px - 34, frame.py, 0), rgt = project(frame.px + 34, frame.py, 0);
    if (!feet.ok) return;
    var pr = { x0: Math.min(lft.x, rgt.x), x1: Math.max(lft.x, rgt.x), y0: head.y - 8, y1: feet.y + 6 };
    var rate = Math.min(1, dt * CFG.occlusionFade.rate);
    var FADE_A = CFG.occlusionFade.alpha;
    for (var i = 0; i < objMeshes.length; i++) {
      var r = objMeshes[i];
      if (!r.fade || !r.mesh.visible) continue;
      var o = r.o;
      var target = 1;
      if (o.footY > frame.py + 4) {
        var bl = project(o.x - o.w * 0.5, o.footY, 0), br = project(o.x + o.w * 0.5, o.footY, 0);
        var tp = project(o.x, o.footY, o.h);
        if (bl.ok && tp.ok) {
          var x0 = Math.min(bl.x, br.x), x1 = Math.max(bl.x, br.x), y0 = tp.y, y1 = bl.y;
          /* 지휘관 몸통 사각형과 겹치면 반투명 */
          var ix = Math.min(x1, pr.x1) - Math.max(x0, pr.x0);
          var iy = Math.min(y1, pr.y1) - Math.max(y0, pr.y0);
          if (ix > 6 && iy > 6) target = FADE_A;
        }
      }
      if (Math.abs(r.alpha - target) > 0.002) {
        r.alpha += (target - r.alpha) * rate;
        if (Math.abs(r.alpha - target) < 0.01) r.alpha = target;
        var a = r.alpha;
        if (a < 0.995) {
          if (!r.mat.transparent) { r.mat.transparent = true; r.mat.alphaTest = 0.04; r.mat.needsUpdate = true; }
          r.mat.opacity = a;
        } else {
          if (r.mat.transparent) { r.mat.transparent = false; r.mat.alphaTest = 0.5; r.mat.needsUpdate = true; }
          r.mat.opacity = 1;
        }
      }
    }
  }

  /* ------------------------------------------------------------ 성능 계측·자동 품질 */
  function recordFrame(now) {
    if (st.lastNow) {
      var ms = now - st.lastNow;
      if (ms > 0 && ms < 1500) { st.buf[st.bi] = ms; st.bi = (st.bi + 1) % st.buf.length; if (st.bn < st.buf.length) st.bn++; st.curMs = ms; }
    }
    st.lastNow = now;
  }
  function calcStats() {
    var n = st.bn, arr = [];
    for (var i = 0; i < n; i++) arr.push(st.buf[i]);
    arr.sort(function (a, b) { return a - b; });
    var sum = 0; for (var j = 0; j < n; j++) sum += arr[j];
    var avg = n ? sum / n : st.curMs;
    var p95 = n ? arr[Math.min(n - 1, Math.ceil(n * 0.95) - 1)] : st.curMs;
    return {
      fpsAvg: avg > 0 ? Math.round(10000 / avg) / 10 : 0,
      fpsCur: st.curMs > 0 ? Math.round(10000 / st.curMs) / 10 : 0,
      avgMs: Math.round(avg * 100) / 100, p95ms: Math.round(p95 * 100) / 100, frames: n
    };
  }
  function autoQuality(now) {
    if (st.tierManual) return;
    if (!st.autoT0) { st.autoT0 = now; st.autoAcc = 0; st.autoN = 0; return; }
    if (st.autoN > 0) { /* draw() 마다 누적 */ }
    if (now - st.autoT0 < CFG.quality.auto.measureMs) return;
    var s = calcStats();
    if (s.frames >= 5 && s.fpsAvg < CFG.quality.auto.minFps) {
      var steps = CFG.quality.auto.steps, changed = false;
      while (st.autoStep < steps.length && !changed) {
        var key = steps[st.autoStep++];
        if (st.forced[key]) continue;
        if (st.flags[key]) { st.flags[key] = false; changed = true; }
      }
      if (changed) { applyPreset(true); st.tier = tierName(); }
    }
    st.autoT0 = now; st.buf = new Float32Array(st.buf.length); st.bi = 0; st.bn = 0;
  }
  function tierName() {
    if (!st.flags.dof && !st.flags.bloom && !st.flags.shadow) return 'min';
    if (!st.flags.dof && !st.flags.bloom) return 'low';
    if (!st.flags.dof) return 'mid';
    return 'high';
  }

  /* ------------------------------------------------------------ 렌더 패스 */
  function renderPasses() {
    renderer.info.reset();
    /* 1) 장면 → rtScene */
    renderer.setRenderTarget(rtScene);
    renderer.clear();
    renderer.render(scene, cam);

    var baseTex = rtScene.texture;
    if (st.flags.dof) {
      dofMat.uniforms.tColor.value = rtScene.texture;
      dofMat.uniforms.tDepth.value = rtScene.depthTexture;
      dofMat.uniforms.uNear.value = cam.near; dofMat.uniforms.uFar.value = cam.far;
      quadMesh.material = dofMat;
      renderer.setRenderTarget(rtDof); renderer.clear(); renderer.render(quadMesh, orthoCam);
      baseTex = rtDof.texture;
    }
    if (st.flags.bloom) {
      brightMat.uniforms.tColor.value = baseTex;
      quadMesh.material = brightMat;
      renderer.setRenderTarget(rtHalfA); renderer.clear(); renderer.render(quadMesh, orthoCam);
      /* blur 2회(H·V) — 가로/세로 */
      var src = rtHalfA.texture, hw = rtHalfA.width, hh = rtHalfA.height;
      for (var it = 0; it < 2; it++) {
        blurMat.uniforms.tColor.value = src; blurMat.uniforms.uDir.value.set(1 / hw * (1 + it), 0);
        quadMesh.material = blurMat; renderer.setRenderTarget(rtBlurA); renderer.clear(); renderer.render(quadMesh, orthoCam);
        blurMat.uniforms.tColor.value = rtBlurA.texture; blurMat.uniforms.uDir.value.set(0, 1 / hh * (1 + it));
        renderer.setRenderTarget(rtBlurB); renderer.clear(); renderer.render(quadMesh, orthoCam);
        src = rtBlurB.texture;
      }
      compMat.uniforms.tBloom.value = rtBlurB.texture;
      compMat.uniforms.uBloom.value = CFG.effects.bloom.strength;
    } else {
      compMat.uniforms.tBloom.value = rtBlurB.texture;
      compMat.uniforms.uBloom.value = 0;
    }
    compMat.uniforms.tBase.value = baseTex;
    quadMesh.material = compMat;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(quadMesh, orthoCam);
    st.calls = renderer.info.render.calls;
  }

  /* ------------------------------------------------------------ 프레임 */
  function draw(now, frame) {
    if (!st.active || st.failed) return false;
    try {
      st.frame = frame;
      recordFrame(now);
      if (!st.ready) {
        var g = st.api.getGroundImage();
        if (!(g && g.complete && g.naturalWidth)) return false;
        build();
      }
      if (frame.cw !== st.cw || frame.ch !== st.ch || Math.min(2, frame.dpr || 1) !== st.dpr) resizeTargets(frame);
      updateCamera(frame);
      var dt = st.prevNow ? clamp((now - st.prevNow) / 1000, 0.001, 0.1) : 0.016;
      st.prevNow = now;
      /* 자동 품질용 샘플 누적 */
      if (!st.tierManual && st.autoT0 && st.autoN >= 0) { st.autoAcc += dt * 1000; st.autoN++; }
      autoQuality(now);
      syncObjects(frame);
      syncCharacters(frame, now);
      updateLights(frame, now);
      updateFog(frame);
      updateFade(frame, dt);
      /* 초점 거리(지휘관) */
      var focus = cam.position.distanceTo(v3a.set(toX(frame.px), 0.9, toZ(frame.py)));
      dofMat.uniforms.uFocus.value = focus;
      renderPasses();
      return true;
    } catch (err) {
      try { console.warn('[hd2d] draw 오류 → 2D 폴백', err); } catch (e) { }
      st.failed = true; st.active = false;
      try { if (st.api.onContextLost) st.api.onContextLost(); } catch (e) { }
      return false;
    }
  }

  /* ------------------------------------------------------------ project · pick */
  function project(wx, wy, hpx) {
    if (!st.ready || !cam) return { x: 0, y: 0, ok: false };
    v3b.set(toX(wx), toH(hpx || 0), toZ(wy)).project(cam);
    return { x: (v3b.x * 0.5 + 0.5) * st.cw, y: (-v3b.y * 0.5 + 0.5) * st.ch, ok: (v3b.z < 1 && v3b.z > -1), z: v3b.z };
  }
  function pick(sx, sy) {
    if (!st.ready || !cam || !st.frame) return null;
    var f = st.frame;
    /* 1) 캐릭터 빌보드 히트(몸통을 탭하면 그 캐릭터 발밑 월드 좌표) */
    var chars = [];
    if (f.heroes) for (var i = 0; i < f.heroes.length; i++) chars.push(f.heroes[i]);
    if (f.npcs) for (var j = 0; j < f.npcs.length; j++) chars.push(f.npcs[j]);
    for (var c = chars.length - 1; c >= 0; c--) {
      var ch = chars[c];
      var feet = project(ch.x, ch.y, 0);
      if (!feet.ok) continue;
      var top = project(ch.x, ch.y, 104);
      var l = project(ch.x - 30, ch.y, 0), r = project(ch.x + 30, ch.y, 0);
      var hw = Math.max(Math.abs(r.x - l.x) * 0.5, 12);
      if (sx >= feet.x - hw && sx <= feet.x + hw && sy >= top.y && sy <= feet.y + 8) return { x: ch.x, y: ch.y, hit: 'char', id: ch.id || null };
    }
    /* 2) 지면(y=0) 레이 교차 */
    var nx = (sx / st.cw) * 2 - 1, ny = -((sy / st.ch) * 2 - 1);
    v3a.set(nx, ny, 0.5).unproject(cam);
    v3a.sub(cam.position);
    var dy = v3a.y;
    if (Math.abs(dy) < 1e-6) return null;
    var t = -cam.position.y / dy;
    if (t <= 0) return null;
    var hitX = cam.position.x + v3a.x * t, hitZ = cam.position.z + v3a.z * t;
    return { x: hitX * U.pxPerMeter, y: hitZ / U.zScale * U.pxPerMeter, hit: 'ground' };
  }

  /* ------------------------------------------------------------ 통계 · 정리 */
  function stats() {
    var s = calcStats();
    return {
      active: st.active && st.ready && !st.failed, failed: st.failed, time: st.time,
      fpsAvg: s.fpsAvg, fpsCur: s.fpsCur, avgMs: s.avgMs, p95ms: s.p95ms,
      gpu: st.gpu, internalW: st.rw, internalH: st.rh, calls: st.calls,
      tier: st.tierManual ? (st.quality + ' · ' + tierName()) : ('auto · ' + tierName()),
      tierKey: tierName(), tierManual: st.tierManual, quality: st.quality,
      effects: { shadow: st.flags.shadow, dof: st.flags.dof, bloom: st.flags.bloom, fog: st.flags.fog, lights: st.flags.lights },
      flagsText: (st.flags.shadow ? 'S' : '-') + (st.flags.dof ? 'D' : '-') + (st.flags.bloom ? 'B' : '-') + (st.flags.fog ? 'F' : '-') + (st.flags.lights ? 'L' : '-'),
      objects: objMeshes.length, heroes: Object.keys(heroMeshes).length, npcs: Object.keys(npcMeshes).length
    };
  }
  function dispose() {
    try { st.active = false; if (renderer) renderer.dispose(); } catch (e) { }
    try { if (st.canvas && st.canvas.parentNode) st.canvas.parentNode.removeChild(st.canvas); } catch (e) { }
  }

  window.DAHd2d = {
    init: init, draw: draw, project: project, pick: pick, resize: resize, dispose: dispose,
    setTime: setTime, toggleTime: toggleTime, getTime: function () { return st.time; },
    stats: stats,
    get active() { return !!(st.active && !st.failed); },
    get ready() { return !!(st.ready && !st.failed); },
    get failed() { return !!st.failed; }
  };
})();
