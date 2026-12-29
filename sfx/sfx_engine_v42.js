/* =====================================================================
   디펜스 아카데미 v42 — SFX 재생 엔진 (의존성 0, 파일 1개)
   ---------------------------------------------------------------------
   · 기존 index.html 의 WebAudio(audioCtx()/sfxG/OPTS.sfx/OPTS.muted)와 공존한다.
     - 같은 AudioContext(audioCtx())를 쓰고, 출력은 기존 sfxG(효과음 마스터)로 보내
       옵션 화면의 효과음 볼륨·음소거가 그대로 적용된다.
     - 단독 페이지(테스트)에서는 자체 GainNode를 만들어 동일 공식으로 볼륨을 흉내 낸다.
   · 사용법
       <script src="sfx/sfx_engine_v42.js"></script>
       // 첫 탭/터치 때 자동으로 sfx_map.json + mp3 30종을 받아 AudioBuffer로 디코드(프리로드)
       DA_SFX.playUnit('루크', 'attack');     // 평타
       DA_SFX.playUnit('루크', 'enhanced');   // 고유기·강화타 발동 순간
       DA_SFX.playUnit('루크', 'skill');      // 스킬(시전 + 임팩트 레이어, at 지연 예약)
       DA_SFX.play('crit_hit', {vol:0.8, pitch:1.0});
       DA_SFX.testReel();                     // 30종 순서대로 미리 듣기
   · 스프라이트(선택): DA_SFX.configure({useSprite:true}) → sprite/sfx_sprite.mp3 1파일만 디코드해 사용.
   ===================================================================== */
(function () {
  'use strict';
  if (window.DA_SFX) return;

  var DEFAULTS = {
    base: '',                       // sfx 폴더 기준 경로(예: 'downloads/defense-academy/v42-sfx/' 또는 'sfx/')
    mapUrl: 'sfx_map.json',
    spriteMetaUrl: 'sprite/sfx_sprite.json',
    useSprite: false,               // true면 개별 mp3 대신 스프라이트 1파일 사용
    autoLoad: true,                 // 첫 사용자 제스처에 자동 로드
    globalPolyphony: 14             // 동시에 살아 있는 목소리(보이스) 최대 수(핵심 스킬 레이어는 예외로 통과)
  };

  var S = {
    conf: null, map: null, buffers: {}, spriteBuf: null, spriteMeta: null,
    ac: null, ownGain: null, loading: null, loaded: false,
    voices: [], lastPlay: {}, tilt: 0,
    stats: { played: 0, skippedCooldown: 0, skippedPolyphony: 0, skippedMissing: 0, preloaded: 0 }
  };

  function extend(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b) if (b[k] !== undefined) o[k] = b[k]; return o; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function num(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }

  /* ---- 오디오 컨텍스트: 게임 것이 있으면 공유 ---- */
  function getCtx() {
    try { if (typeof audioCtx === 'function') { var c = audioCtx(); if (c) return c; } } catch (e) { }
    if (!S.ac) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      S.ac = new C();
    }
    return S.ac;
  }
  function getOut(c) {
    // 게임의 sfxG(효과음 마스터 gain)가 같은 컨텍스트에 살아 있으면 그것에 연결 → OPTS.sfx/음소거 자동 반영
    try { if (typeof sfxG !== 'undefined' && sfxG && sfxG.connect) return sfxG; } catch (e) { }
    if (!S.ownGain) {
      S.ownGain = c.createGain();
      var lvl = 70, muted = false;
      try { if (typeof OPTS !== 'undefined' && OPTS) { lvl = num(OPTS.sfx, 70); muted = !!OPTS.muted; } } catch (e) { }
      S.ownGain.gain.value = Math.pow(lvl / 100, 1.5) * 0.5 * (muted ? 0 : 1);
      S.ownGain.connect(c.destination);
    }
    return S.ownGain;
  }
  function isEnabled() {
    try { if (typeof OPTS !== 'undefined' && OPTS && (OPTS.muted || OPTS.sfx <= 0)) return false; } catch (e) { }
    return true;
  }
  function url(p) { return (S.conf.base || '') + p; }

  /* ---- 로드 ---- */
  function fetchJSON(u) {
    return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + u); return r.json(); });
  }
  function decode(c, ab) {
    return new Promise(function (res, rej) {
      try { c.decodeAudioData(ab, res, rej); } catch (e) { rej(e); }
    });
  }
  function loadMap() {
    if (window.DA_SFX_MAP) return Promise.resolve(window.DA_SFX_MAP);
    return fetchJSON(url(S.conf.mapUrl));
  }
  function loadAll() {
    var c = getCtx();
    if (!c) return Promise.reject(new Error('WebAudio unavailable'));
    return loadMap().then(function (map) {
      S.map = map;
      if (!S.conf.globalPolyphony && map.rules && map.rules.mixer && map.rules.mixer.polyphony_soft_limit) {
        S.conf.globalPolyphony = map.rules.mixer.polyphony_soft_limit;
      }
      var base = (S.conf.base || '');
      if (!base && window.DA_SFX_MAP_BASE) base = window.DA_SFX_MAP_BASE;
      if (S.conf.useSprite) {
        return Promise.all([
          fetch(url(S.conf.spriteMetaUrl)).then(function (r) { return r.json(); }),
          fetch(url('sprite/sfx_sprite.mp3')).then(function (r) { return r.arrayBuffer(); })
        ]).then(function (arr) {
          S.spriteMeta = arr[0];
          return decode(c, arr[1]).then(function (b) { S.spriteBuf = b; });
        });
      }
      var ids = Object.keys(map.sfx);
      return Promise.all(ids.map(function (id) {
        return fetch(url(map.sfx[id].file)).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
          .then(function (ab) { return decode(c, ab); })
          .then(function (b) { S.buffers[id] = b; S.stats.preloaded++; })
          .catch(function () { S.stats.skippedMissing++; });
      }));
    }).then(function () { S.loaded = true; return S.map; });
  }

  /* ---- 재생 ---- */
  function pruneVoices(t) {
    if (S.voices.length < 32) return;
    S.voices = S.voices.filter(function (v) { return v.end > t; });
  }
  function activeVoices(t) {
    var n = 0;
    for (var i = 0; i < S.voices.length; i++) if (S.voices[i].end > t) n++;
    return n;
  }
  function play(id, o) {
    o = o || {};
    if (!isEnabled()) return false;
    var c = getCtx(); if (!c) return false;
    if (c.state === 'suspended') { try { c.resume().catch(function () { }); } catch (e) { } }
    if (!S.map) return false;
    var meta = S.map.sfx && S.map.sfx[id];
    if (!meta) { S.stats.skippedMissing++; return false; }
    var t = c.currentTime;
    var when = t + Math.max(0, num(o.at, 0)) + (o.when != null ? Math.max(0, o.when - t) : 0);
    var cd = num(o.cooldown_ms, meta.cooldown_ms || 0) / 1000;
    var lastT = S.lastPlay[id];
    if (cd > 0 && lastT !== undefined && Math.abs(when - lastT) < cd) { S.stats.skippedCooldown++; return false; }
    pruneVoices(when);
    var limit = num(o.polyphony, meta.max_polyphony || 4);
    var same = 0;
    for (var i = 0; i < S.voices.length; i++) if (S.voices[i].id === id && S.voices[i].end > when) same++;
    if (same >= limit) { S.stats.skippedPolyphony++; return false; }
    if (activeVoices(when) >= S.conf.globalPolyphony && !(o.priority >= 2)) { S.stats.skippedPolyphony++; return false; }

    var src = c.createBufferSource();
    var dur = meta.duration_ms / 1000;
    var rate = clamp(num(o.pitch, 1), 0.5, 2.2);
    if (S.conf.useSprite && S.spriteBuf && S.spriteMeta && S.spriteMeta.entries && S.spriteMeta.entries[id]) {
      var e = S.spriteMeta.entries[id];
      src.buffer = S.spriteBuf;
      src.playbackRate.value = rate;
      var g = c.createGain();
      g.gain.value = clamp(num(o.vol, 1) * num(meta.mix_vol, 1) * num(o.gain, 1), 0, 4);
      src.connect(g); g.connect(getOut(c));
      src.start(when, e.offset, e.duration_ms / 1000);
      dur = e.duration_ms / 1000;
    } else {
      var buf = S.buffers[id];
      if (!buf) { S.stats.skippedMissing++; return false; }
      src.buffer = buf;
      src.playbackRate.value = rate;
      var g2 = c.createGain();
      g2.gain.value = clamp(num(o.vol, 1) * num(meta.mix_vol, 1) * num(o.gain, 1), 0, 4);
      src.connect(g2); g2.connect(getOut(c));
      src.start(when);
    }
    S.lastPlay[id] = when;
    S.voices.push({ id: id, end: when + dur / rate + 0.02 });
    S.stats.played++;
    return true;
  }
  function playLayers(layers, baseWhen, gainMul) {
    if (!layers || !layers.length) return 0;
    var c = getCtx(); if (!c) return 0;
    var base = baseWhen != null ? baseWhen : c.currentTime;
    var n = 0;
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      // 핵심 레이어(스킬 임팩트·회복·보호막·버프·장치·타격)는 전역 폴리포니 상한에 걸려도 통과(priority 2)
      var prio = (L.role === 'impact' || L.role === 'heal' || L.role === 'shield' || L.role === 'buff' || L.role === 'device' || L.role === 'strike') ? 2 : 1;
      var ok = play(L.sfx, { pitch: L.pitch, vol: L.vol, at: L.at || 0, when: base, gain: gainMul, priority: prio });
      if (ok) n++;
    }
    return n;
  }
  function unitBlock(name, block) {
    if (!S.map) return null;
    var u = S.map.units[name];
    if (!u) return null;
    return u[block] || null;
  }
  function playUnit(name, block, o) {
    o = o || {};
    var c = getCtx(); if (!c) return 0;
    if (!isEnabled() || !S.map) return 0;
    if (c.state === 'suspended') { try { c.resume().catch(function () { }); } catch (e) { } }
    var gainMul = num(o.gain, 1);
    if (block === 'skill') {
      var sk = unitBlock(name, 'skill');
      if (!sk) return 0;
      var base = c.currentTime;
      var n = 0;
      if (sk.cast) n += play(sk.cast.sfx, { pitch: sk.cast.pitch, vol: sk.cast.vol, at: sk.cast.at || 0, when: base, gain: gainMul, priority: 2 }) ? 1 : 0;
      n += playLayers(sk.layers, base, gainMul);
      return n;
    }
    var blk = unitBlock(name, block);
    if (!blk) return 0;
    return playLayers(blk.layers, null, gainMul);
  }

  /* ---- 자동 로드 & 언락 ---- */
  function unlock() {
    var c = getCtx();
    if (c && c.state === 'suspended') { try { c.resume().catch(function () { }); } catch (e) { } }
  }
  function ensureLoaded() {
    if (!S.loading) {
      if (!S.conf) S.conf = extend(DEFAULTS, S.conf || {});
      S.loading = loadAll().catch(function (err) {
        S.loading = null;
        try { console.warn('[DA_SFX] load failed:', err && err.message || err); } catch (e) { }
        throw err;
      });
    }
    return S.loading;
  }
  function bootstrap(conf) {
    if (conf) S.conf = extend(S.conf || DEFAULTS, conf);
    else if (!S.conf) S.conf = extend(DEFAULTS, {});
    unlock();
    return ensureLoaded();
  }
  function attachAuto() {
    if (!S.conf) S.conf = extend(DEFAULTS, {});
    if (!S.conf.autoLoad) return;
    var once = function () {
      window.removeEventListener('pointerdown', once, true);
      window.removeEventListener('touchstart', once, true);
      window.removeEventListener('keydown', once, true);
      try { bootstrap(); } catch (e) { }
    };
    window.addEventListener('pointerdown', once, true);
    window.addEventListener('touchstart', once, true);
    window.addEventListener('keydown', once, true);
  }

  /* ---- 미리 듣기(검수용) ---- */
  function testReel(gapMs) {
    if (!S.map) return false;
    var ids = Object.keys(S.map.sfx);
    var gap = num(gapMs, 380), t = 40;
    ids.forEach(function (id) {
      setTimeout(function () { play(id, { cooldown_ms: 0, polyphony: 99, priority: 2 }); }, t);
      t += S.map.sfx[id].duration_ms + gap;
    });
    return t;
  }

  function status() {
    return {
      configured: !!S.conf, loaded: S.loaded, mapLoaded: !!S.map,
      preloaded: Object.keys(S.buffers).length, sprite: !!S.spriteBuf,
      voices: S.voices.length, stats: extend(S.stats, {})
    };
  }

  window.DA_SFX = {
    configure: function (conf) { S.conf = extend(S.conf || DEFAULTS, conf || {}); return S.conf; },
    bootstrap: bootstrap,
    load: function () { return ensureLoaded(); },
    ready: function () { return !!S.loaded; },
    unlock: unlock,
    play: play,
    playLayers: playLayers,
    playUnit: playUnit,
    playAttack: function (name, o) { return playUnit(name, 'attack', o); },
    playEnhanced: function (name, o) { return playUnit(name, 'enhanced', o); },
    playSkill: function (name, o) { return playUnit(name, 'skill', o); },
    testReel: testReel,
    status: status,
    map: function () { return S.map; }
  };

  // 스크립트가 로드되면 첫 제스처에 자동으로 sfx_map.json + mp3 프리로드 시작
  attachAuto();
})();
