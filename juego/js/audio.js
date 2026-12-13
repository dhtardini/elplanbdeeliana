/* Audio 100 % sintetizado con Web Audio (sin archivos con derechos de autor).
   Tres buses independientes: música, efectos y voces (síntesis de voz del navegador, opcional). */
(function (Game) {
  'use strict';
  var ctx = null, master, bus = {}, layers = {}, started = false;
  var S = { music: 0.55, sfx: 0.7, voice: 0.9, muted: false, speak: false };
  var KEY = 'planb_audio_v1';

  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved) Object.assign(S, saved); } catch (e) {}
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var MOODS = {
    silence:  { wind: 0,    drone: 0.15, shimmer: 0,    tension: 0 },
    camp:     { wind: 0.55, drone: 0.35, shimmer: 0,    tension: 0 },
    under:    { wind: 0.04, drone: 0.62, shimmer: 0.22, tension: 0 },
    chamber:  { wind: 0,    drone: 0.55, shimmer: 0.38, tension: 0.12 },
    tension:  { wind: 0.3,  drone: 0.5,  shimmer: 0.1,  tension: 0.5 },
    threshold:{ wind: 0.12, drone: 0.6,  shimmer: 0.3,  tension: 0.32 },
    end:      { wind: 0.22, drone: 0.42, shimmer: 0.34, tension: 0 }
  };
  var mood = 'silence';

  function noiseBuffer(sec) {
    var len = ctx.sampleRate * sec, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function osc(type, f, detune) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune; return o; }
  function lfo(rate, depth, target) {
    var o = osc('sine', rate), g = ctx.createGain(); g.gain.value = depth; o.connect(g); g.connect(target); o.start(); return o;
  }

  function build() {
    master = ctx.createGain(); master.connect(ctx.destination);
    ['music', 'sfx', 'voice'].forEach(function (n) { bus[n] = ctx.createGain(); bus[n].connect(master); });
    applyVolumes(true);

    // Eco largo para dar sensación de espacio
    var delay = ctx.createDelay(1.5); delay.delayTime.value = 0.42;
    var fb = ctx.createGain(); fb.gain.value = 0.38;
    var dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 1400;
    delay.connect(dl); dl.connect(fb); fb.connect(delay);
    var send = ctx.createGain(); send.gain.value = 0.35; send.connect(delay); delay.connect(bus.music);

    // Capa: viento (ruido filtrado con barrido lento)
    var wg = ctx.createGain(); wg.gain.value = 0; layers.wind = wg;
    var ns = ctx.createBufferSource(); ns.buffer = noiseBuffer(4); ns.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.7;
    ns.connect(bp); bp.connect(wg); lfo(0.07, 260, bp.frequency); lfo(0.11, 0.25, wg.gain);
    wg.connect(bus.music); ns.start();

    // Capa: zumbido grave
    var dg = ctx.createGain(); dg.gain.value = 0; layers.drone = dg;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320;
    [[55, 0], [82.41, 6], [110, -5]].forEach(function (p) { var o = osc('sawtooth', p[0], p[1]); var g = ctx.createGain(); g.gain.value = 0.16; o.connect(g); g.connect(lp); o.start(); });
    lfo(0.05, 90, lp.frequency); lp.connect(dg); dg.connect(bus.music); dg.connect(send);

    // Capa: brillo cristalino
    var sg = ctx.createGain(); sg.gain.value = 0; layers.shimmer = sg;
    [[440, 0], [659.25, 8], [880, -7], [1318.5, 4]].forEach(function (p, i) {
      var o = osc('sine', p[0], p[1]), g = ctx.createGain(); g.gain.value = 0.035; o.connect(g); g.connect(sg); o.start();
      lfo(0.08 + i * 0.037, 0.03, g.gain);
    });
    sg.connect(bus.music); sg.connect(send);

    // Capa: tensión (tritono batiente)
    var tg = ctx.createGain(); tg.gain.value = 0; layers.tension = tg;
    [[110, 0], [155.56, 0], [116, 0]].forEach(function (p) { var o = osc('triangle', p[0]), g = ctx.createGain(); g.gain.value = 0.09; o.connect(g); g.connect(tg); o.start(); });
    lfo(0.3, 0.05, tg.gain); tg.connect(bus.music); tg.connect(send);
    setMood(mood);
  }

  function applyVolumes(instant) {
    if (!ctx) return;
    var t = ctx.currentTime, m = S.muted ? 0 : 1;
    bus.music.gain.setTargetAtTime(S.music * m * 0.9, t, instant ? 0 : 0.1);
    bus.sfx.gain.setTargetAtTime(S.sfx * m, t, instant ? 0 : 0.05);
    bus.voice.gain.setTargetAtTime(S.voice * m, t, 0.05);
    master.gain.value = 1;
  }

  function setMood(name) {
    mood = MOODS[name] ? name : 'silence';
    if (!ctx) return;
    var t = ctx.currentTime, m = MOODS[mood];
    Object.keys(layers).forEach(function (k) { layers[k].gain.cancelScheduledValues(t); layers[k].gain.setTargetAtTime(m[k] || 0, t, 1.6); });
  }

  function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(f, dur, type, peak, slideTo, when) {
    if (!ctx) return; var t = ctx.currentTime + (when || 0), o = osc(type || 'sine', f), g = ctx.createGain();
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    env(g, t, 0.005, dur, peak || 0.25); o.connect(g); g.connect(bus.sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(dur, peak, freq, when) {
    if (!ctx) return; var t = ctx.currentTime + (when || 0), s = ctx.createBufferSource(); s.buffer = noiseBuffer(1);
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 800; var g = ctx.createGain(); env(g, t, 0.01, dur, peak || 0.3);
    s.connect(f); f.connect(g); g.connect(bus.sfx); s.start(t); s.stop(t + dur + 0.1);
  }
  var SFX = {
    ui:      function () { tone(520, 0.09, 'sine', 0.16); tone(780, 0.07, 'sine', 0.08, 0, 0.03); },
    hover:   function () { tone(900, 0.04, 'sine', 0.03); },
    type:    function () { tone(1400 + Math.random() * 300, 0.02, 'square', 0.012); },
    clue:    function () { tone(660, 0.5, 'sine', 0.2); tone(990, 0.6, 'sine', 0.15, 0, 0.09); tone(1320, 0.9, 'sine', 0.1, 0, 0.19); },
    open:    function () { tone(80, 1.2, 'sawtooth', 0.14, 40); burst(0.9, 0.12, 500); },
    pulse:   function () { tone(60, 1.6, 'sine', 0.55, 28); burst(0.5, 0.3, 300); tone(240, 1.2, 'triangle', 0.08, 90, 0.05); },
    success: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 0.7, 'triangle', 0.14, 0, i * 0.11); }); },
    error:   function () { tone(140, 0.28, 'sawtooth', 0.14, 90); },
    whoosh:  function () { burst(0.8, 0.16, 1800); },
    memory:  function () { [880, 740, 622, 523, 440, 370, 311].forEach(function (f, i) { tone(f, 1.4, 'sine', 0.09, f * 0.97, i * 0.38); }); }
  };
  function sfx(n) { if (!ctx || S.muted) return; (SFX[n] || SFX.ui)(); }

  /* Voz (opcional): se elige una voz femenina o masculina según el personaje.
     Los navegadores no indican el género de cada voz, así que se reconoce por el nombre y,
     si no hay ninguna adecuada, se fuerza con el tono. */
  var FEMALE = { eliana: 1, ines: 1, silvia: 1, narrator: 1 };
  var PITCH = { eliana: [1.08, 0.98], ines: [1.18, 0.97], silvia: [1.02, 1.03], narrator: [1.0, 0.92], salvador: [0.8, 0.95], tarek: [0.9, 1.02], nadir: [1.0, 1.0], custodio: [0.55, 0.82] };
  var FEM_RE = /female|femenin|mujer|helena|laura|m[oó]nica|paulina|sabina|elvira|dalia|salom[eé]|luc[ií]a|elena|carmen|marisol|ximena|camila|isabela|esperanza|marina|mar[ií]a|ana\b|zira|hazel|susan|samantha|victoria|karen|moira|fiona|tessa|serena|libby|sonia|jenny|aria|catherine|allison|ava\b|joanna|kendra|kimberly|salli|amy|emma|natasha|clara|hilda|google espa[nñ]ol|google us english|google uk english female|google fran[cç]ais|microsoft .*(online|natural)?.*(sabela|ximena|elvira|dalia|salome)/i;
  var MALE_RE = /\bmale\b|masculin|hombre|pablo|jorge|diego|juan\b|ra[uú]l|[aá]lvaro|enrique|carlos|miguel|andr[eé]s|david|mark\b|george|daniel|alex\b|fred\b|ryan|guy\b|james|thomas|oliver|arthur|rishi|liam|brian|matthew|gerardo|tom[aá]s|lorenzo|google uk english male|eddy|reed|rocko|grandpa|aaron|gordon|christopher|\beric\b|roger|steffan|richard|sean\b|alan\b|evan\b|davis|ronan|connor|jacob|elias|emilio|nicolas|ricardo|sergio|antonio|manuel|luca\b|marcos|jaime|felipe|alonso|pedro|arnau|isaac|jorge|raul/i;
  var voices = [];
  function curLang() { return (Game.i18n && Game.i18n.lang) || 'es'; }
  function loadVoices() {
    if (!window.speechSynthesis) return;
    var all = speechSynthesis.getVoices(), re = new RegExp('^' + curLang(), 'i');
    voices = all.filter(function (v) { return re.test(v.lang); });
  }
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  function kind(v) { var n = v.name || ''; if (FEM_RE.test(n)) return 'f'; if (MALE_RE.test(n)) return 'm'; return '?'; }
  function pickVoice(who) {
    var wantF = !!FEMALE[who], want = wantF ? 'f' : 'm', pool = voices.filter(function (v) { return kind(v) === want; });
    var names = ['eliana', 'ines', 'silvia', 'narrator', 'salvador', 'tarek', 'nadir', 'custodio'], idx = Math.max(0, names.indexOf(who));
    if (pool.length) return { voice: pool[idx % pool.length], forced: false };
    var unk = voices.filter(function (v) { return kind(v) === '?'; });          // sin género conocido: se fuerza con el tono
    return { voice: (unk.length ? unk : voices)[0] || null, forced: true };
  }
  function speak(text, who) {
    if (!S.speak || S.muted || !window.speechSynthesis || !text) return;
    try {
      loadVoices(); speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text), p = (PITCH[who] || [1, 1]).slice(), pk = pickVoice(who);
      if (pk.forced) p[0] = FEMALE[who] ? Math.max(p[0], 1.45) : Math.min(p[0], who === 'custodio' ? 0.3 : 0.5);
      u.lang = curLang() === 'en' ? 'en-GB' : 'es-ES'; u.pitch = p[0]; u.rate = p[1]; u.volume = Math.min(1, S.voice);
      if (pk.voice) { u.voice = pk.voice; u.lang = pk.voice.lang; }
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopSpeak() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }

  function init() {
    if (started) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); build(); started = true; if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; }
  }

  Game.audio = {
    init: init, sfx: sfx, setMood: setMood, speak: speak, stopSpeak: stopSpeak, state: S,
    set: function (k, v) { S[k] = v; persist(); applyVolumes(); if (k === 'speak' && !v) stopSpeak(); },
    get mood() { return mood; }
  };
})(window.Game);
