/* ============================================================
   EL PLAN B DE ELIANA — Motor de aventura narrativa
   Un único objeto global `Game`. Los episodios se registran con
   Game.registerEpisode({...}) (ver docs/EXTENDING.md).
   ============================================================ */
window.Game = (function () {
  'use strict';
  var G = { config: { languages: ['es'], links: {} }, episodes: {}, puzzles: {}, debug: false };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  G.sleep = sleep; G.$ = $; G.$$ = $$;

  /* ---------- i18n ---------- */
  var i18n = G.i18n = {
    lang: 'es', dict: {}, missing: {},
    add: function (lang, obj) { this.dict[lang] = Object.assign(this.dict[lang] || {}, obj); },
    t: function (k, vars) {
      var d = this.dict, s = (d[this.lang] && d[this.lang][k]);
      if (s == null) s = d.es && d.es[k];
      if (s == null) { this.missing[k] = 1; return k; }
      if (vars) Object.keys(vars).forEach(function (v) { s = s.split('{' + v + '}').join(vars[v]); });
      return s;
    }
  };
  var t = G.t = function (k, v) { return i18n.t(k, v); };
  function applyStaticI18n() {
    $$('[data-i18n]').forEach(function (e) { e.textContent = t(e.getAttribute('data-i18n')); });
    $$('[data-i18n-aria]').forEach(function (e) { e.setAttribute('aria-label', t(e.getAttribute('data-i18n-aria'))); });
    document.documentElement.lang = i18n.lang;
  }

  /* ---------- estado y guardado ---------- */
  var SAVE_KEY, END_KEY, CP_KEY;
  function setKeys(id) { var b = 'planb_' + id; SAVE_KEY = b + '_save_v1'; END_KEY = b + '_endings_v1'; CP_KEY = b + '_cp_v1'; }   // ep1 conserva sus claves originales
  setKeys('ep1');
  var S = null, EP = null, saveTimer = null;
  function newState() { return { v: 1, scene: null, flags: {}, items: [], seen: {}, stats: { trust: 0, caution: 0, curiosity: 0 }, solved: {}, hints: 0, ending: null, objective: null }; }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function save() { if (!S || !S.scene || S.ending) return; lsSet(SAVE_KEY, S); }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
  G.save = save;
  G.f = function (k) { return S.flags[k]; };
  G.set = function (k, v) { S.flags[k] = v === undefined ? 1 : v; saveSoon(); };
  G.inc = function (k, n) { S.stats[k] = (S.stats[k] || 0) + (n === undefined ? 1 : n); saveSoon(); renderMeter(true); };
  G.stat = function (k) { return S.stats[k] || 0; };
  G.seen = function (k) { return !!S.seen[k]; };
  G.mark = function (k) { S.seen[k] = 1; };
  G.has = function (id) { return S.items.indexOf(id) >= 0; };
  G.solved = function (id) { return !!S.solved[id]; };
  Object.defineProperty(G, 'state', { get: function () { return S; } });

  /* ---------- referencias DOM ---------- */
  var D = {};
  function grab() {
    ['app', 'bg', 'stage', 'world', 'worldImg', 'hotspots', 'people', 'hud', 'hud-loc', 'hud-obj', 'caption', 'cap-av', 'cap-name', 'cap-role', 'cap-text', 'cap-next',
      'choices', 'toast', 'catch', 'fx', 'vision', 'fade', 'screen-title', 'screen-intro', 'screen-howto', 'screen-end', 'panel-evidence', 'panel-pause', 'panel-puzzle',
      'btn-evidence', 'btn-hints', 'btn-pause', 'usebar', 'dust'].forEach(function (id) { D[id] = document.getElementById(id); });
  }

  /* ---------- iconos ---------- */
  var ICONS = {
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    down: '<path d="M12 4v14M6 13l6 6 6-6"/>',
    hand: '<path d="M8 12V6a1.5 1.5 0 013 0v5m0-1V4.5a1.5 1.5 0 013 0V11m0-3a1.5 1.5 0 013 0v7a6 6 0 01-6 6h-1a6 6 0 01-5-3l-2-4a1.5 1.5 0 012.5-1.5L8 15"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 13h6M9 17h6"/>',
    lens: '<circle cx="10" cy="10" r="6"/><path d="M15 15l6 6M8 10h4M10 8v4"/>',
    seal: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 4v4M19 16l-3.5-2"/>',
    rings: '<ellipse cx="12" cy="12" rx="9" ry="3.5"/><ellipse cx="12" cy="12" rx="6" ry="9" /><circle cx="12" cy="12" r="1.6"/>',
    spiral: '<path d="M12 12m0 0a1.5 1.5 0 013 0 3.5 3.5 0 01-7 0 5.5 5.5 0 0111 0 7.5 7.5 0 01-15 0"/>',
    wave: '<path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>',
    tablet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2M8 8h8M8 11h8M8 14h5"/>',
    mask: '<path d="M5 5h14v7c0 5-3 8-7 8s-7-3-7-8z"/><path d="M9 11h.01M15 11h.01M9.5 15.5c1.5 1 3.5 1 5 0"/>',
    key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v4M15 12v3"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13"/>',
    glyph: '<path d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 7a5 5 0 015 5M12 7v10M7 12h5"/>'
  };
  G.icon = function (n, size) { return '<svg viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.search) + '</svg>'; };

  /* ---------- utilidades de interfaz ---------- */
  G.busy = 0;
  var sfx = function (n) { G.audio && G.audio.sfx(n); };
  G.sfx = sfx;
  G.toast = function (key, vars) {
    var el = D.toast; el.textContent = t(key, vars);
    el.classList.add('show'); clearTimeout(G._tt); G._tt = setTimeout(function () { el.classList.remove('show'); }, 3600);
  };
  G.flash = function (color) {
    if (reduceMotion) return; D.fx.style.background = color || '#fff'; D.fx.classList.remove('go'); void D.fx.offsetWidth; D.fx.classList.add('go');
  };
  G.shake = function () { if (reduceMotion) return; D.stage.classList.remove('shake'); void D.stage.offsetWidth; D.stage.classList.add('shake'); };
  G.music = function (m) { G.audio && G.audio.setMood(m); };
  function fade(to, ms) {
    D.fade.style.transitionDuration = (ms || 700) + 'ms'; D.fade.style.opacity = to ? 1 : 0; return sleep((ms || 700) + 40);
  }
  G.fade = fade;
  G.objective = function (key) { S.objective = key; renderObjective(true); saveSoon(); };
  function renderObjective(pulse) {
    D['hud-obj'].textContent = S.objective ? t(S.objective) : '';
    D['hud-obj'].parentElement.classList.toggle('empty', !S.objective);
    if (pulse) { D['hud-obj'].parentElement.classList.remove('ping'); void D['hud-obj'].offsetWidth; D['hud-obj'].parentElement.classList.add('ping'); }
  }

  /* ---------- medidor opcional del episodio (p. ej. «Atención del sistema») ---------- */
  var meterEl = null, lastMeter = 0;
  function renderMeter(pulse) {
    if (!meterEl) return; var m = EP && EP.meter;
    meterEl.hidden = !m || !S; if (!m || !S) { D.app.removeAttribute('data-att'); return; }
    var v = Math.max(0, Math.min(m.max, S.stats[m.key] || 0)), html = '<b></b><span class="pips">';
    for (var i = 0; i < m.max; i++) html += '<i class="' + (i < v ? 'on' : '') + '"></i>'; html += '</span>';
    meterEl.innerHTML = html; $('b', meterEl).textContent = t(m.label); meterEl.setAttribute('aria-label', t(m.label) + ' ' + v + '/' + m.max);
    D.app.setAttribute('data-att', v);
    if (pulse && v > lastMeter) { meterEl.classList.remove('ping'); void meterEl.offsetWidth; meterEl.classList.add('ping'); sfx('pulse'); }
    lastMeter = v;
  }
  G.episode = function () { return EP; };

  /* ---------- diálogo (máquina de escribir) ---------- */
  var cap = { active: false, typing: false, full: '', idx: 0, timer: null, resolve: null, who: null };
  var SPEEDS = { slow: 38, normal: 70, fast: 130, instant: 0 };
  function textSpeed() { try { return localStorage.getItem('planb_speed') || 'normal'; } catch (e) { return 'normal'; } }
  function personOf(who) { return (EP && EP.people && EP.people[who]) || null; }
  function setAvatar(el, who) {
    var p = personOf(who);
    if (!p || who === 'narrator') { el.style.backgroundImage = 'none'; el.classList.add('none'); return; }
    el.classList.remove('none'); el.style.backgroundImage = 'url(' + p.avatar + ')';
  }
  G.say = function (who, key, opts) {
    return new Promise(function (res) {
      var p = personOf(who), text = (opts && opts.raw) ? key : t(key, opts && opts.vars);
      D.caption.classList.toggle('narr', who === 'narrator' || !who);
      D['cap-name'].textContent = (who === 'narrator' || !who || !p) ? '' : t('p.' + who + '.name');
      D['cap-role'].textContent = (who === 'narrator' || !who || !p) ? '' : t('p.' + who + '.role');
      D.caption.dataset.who = who || 'narrator';
      setAvatar(D['cap-av'], who);
      D['cap-text'].textContent = '';
      D['cap-next'].classList.remove('on');
      D.caption.classList.add('show'); D.catch.classList.add('on'); D.choices.classList.remove('show');
      cap.active = true; cap.full = text; cap.idx = 0; cap.resolve = res; cap.who = who;
      clearInterval(cap.timer);
      G.audio && G.audio.speak(text, who);
      var cps = SPEEDS[textSpeed()];
      if (!cps) { finishTyping(); return; }
      cap.typing = true;
      cap.timer = setInterval(function () {
        cap.idx += 1;
        D['cap-text'].textContent = cap.full.slice(0, cap.idx);
        if (cap.idx % 4 === 0 && who !== 'narrator') sfx('type');
        if (cap.idx >= cap.full.length) finishTyping();
      }, 1000 / cps);
    });
  };
  G.narrate = function (key, opts) { return G.say('narrator', key, opts); };
  function finishTyping() {
    clearInterval(cap.timer); cap.typing = false; D['cap-text'].textContent = cap.full; D['cap-next'].classList.add('on');
  }
  function advance() {
    if (!cap.active) return;
    if (cap.typing) { finishTyping(); return; }
    var r = cap.resolve; cap.active = false; cap.resolve = null; sfx('ui');
    G.audio && G.audio.stopSpeak();
    setTimeout(function () { if (!cap.active) { D.caption.classList.remove('show'); D.catch.classList.remove('on'); } }, 30);
    if (r) r();
  }

  /* ---------- elecciones ---------- */
  var choiceState = null;
  G.choose = function (opts, promptKey) {
    return new Promise(function (res) {
      D.caption.classList.remove('show'); D.catch.classList.remove('on');
      var box = D.choices; box.innerHTML = '';
      if (promptKey) { var pr = document.createElement('p'); pr.className = 'prompt'; pr.textContent = t(promptKey); box.appendChild(pr); }
      opts.forEach(function (o, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'choice' + (o.decisive ? ' decisive' : '');
        b.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="tx"></span>'; b.lastChild.textContent = t(o.key);
        b.addEventListener('click', function () { pick(i); });
        box.appendChild(b);
      });
      box.classList.add('show');
      choiceState = { opts: opts, res: res };
      function pick(i) {
        if (!choiceState) return; var cs = choiceState; choiceState = null; sfx('ui'); box.classList.remove('show');
        var o = cs.opts[i];
        (o.say === false || !o.key ? Promise.resolve() : G.say(o.sayAs || 'eliana', o.key)).then(function () { cs.res(o.id !== undefined ? o.id : i); });
      }
      choiceState.pick = pick;
    });
  };
  /* Conversación en bucle: cada opción se muestra una sola vez salvo once:false. */
  G.hub = async function (hubId, opts, done) {
    while (true) {
      var avail = opts.filter(function (o) { return (!o.if || o.if()) && (o.exit || o.once === false || !S.seen['hub:' + hubId + ':' + o.id]); });
      if (done && done()) { return; }
      var real = avail.filter(function (o) { return !o.exit; });
      if (!real.length) return;
      var id = await G.choose(avail.map(function (o) { return { id: o.id, key: o.key, say: o.exit ? false : o.say, decisive: o.decisive }; }));
      var o = avail.filter(function (x) { return x.id === id; })[0];
      if (o.exit) return id;
      if (o.once !== false) S.seen['hub:' + hubId + ':' + o.id] = 1;
      await o.run();
    }
  };

  /* ---------- pruebas / inventario ---------- */
  G.give = function (id, silent) {
    if (G.has(id)) return; S.items.push(id); saveSoon();
    var it = EP.items[id]; if (!silent) { sfx('clue'); G.toast('ui.item.new', { item: t('i.' + id + '.name') }); }
    D['btn-evidence'].classList.add('new'); updateEvidenceCount();
  };
  function updateEvidenceCount() { var c = $('.count', D['btn-evidence']); if (c) c.textContent = S ? S.items.length : 0; }
  var using = null;
  function setUsing(id) {
    using = id; D.app.classList.toggle('using', !!id);
    D.usebar.classList.toggle('on', !!id);
    D.usebar.textContent = id ? t('ui.using', { item: t('i.' + id + '.name') }) : '';
  }
  function openEvidence() {
    var p = D['panel-evidence'], grid = $('.grid', p), det = $('.detail', p); grid.innerHTML = '';
    D['btn-evidence'].classList.remove('new');
    if (!S.items.length) { grid.innerHTML = '<p class="empty">' + t('ui.empty') + '</p>'; det.innerHTML = ''; }
    S.items.forEach(function (id, i) {
      var it = EP.items[id], b = document.createElement('button'); b.type = 'button'; b.className = 'item'; b.innerHTML = G.icon(it.icon, 28) + '<span></span>'; b.lastChild.textContent = t('i.' + id + '.name');
      b.addEventListener('click', function () { sel(id, b); }); grid.appendChild(b);
      if (i === S.items.length - 1) sel(id, b, true);
    });
    function sel(id, btn, quiet) {
      $$('.item', grid).forEach(function (x) { x.classList.remove('sel'); }); btn.classList.add('sel'); if (!quiet) sfx('ui');
      var it = EP.items[id];
      det.innerHTML = (it.img ? '<img class="item-img" alt="" src="' + it.img + '">' : '') + '<h3></h3><p></p>' + (it.usable ? '<button type="button" class="btn primary use"></button>' : '');
      $('h3', det).textContent = t('i.' + id + '.name'); $('p', det).textContent = t('i.' + id + '.desc');
      if (it.usable) { var ub = $('.use', det); ub.textContent = t('ui.btn.use'); ub.addEventListener('click', function () { setUsing(id); closePanel(p); }); }
    }
    openPanel(p);
  }
  var openPanels = [];
  function openPanel(p) { p.classList.add('open'); if (openPanels.indexOf(p) < 0) openPanels.push(p); sfx('ui'); D.app.classList.add('paused-ui'); var f = $('button', p); f && f.focus && f.focus({ preventScroll: true }); }
  function closePanel(p) { p.classList.remove('open'); openPanels = openPanels.filter(function (x) { return x !== p; }); if (!openPanels.length) D.app.classList.remove('paused-ui'); }
  G.openPanel = openPanel; G.closePanel = closePanel;

  /* ---------- visiones / cinemáticas ---------- */
  G.vision = function (keys, opts) {
    return new Promise(async function (res) {
      var v = D.vision; v.innerHTML = '<div class="rings"></div><p></p>'; v.classList.add('on'); var p = $('p', v);
      v.style.backgroundImage = (opts && opts.img) ? 'linear-gradient(rgba(1,6,8,.55),rgba(1,6,8,.78)),url(' + opts.img + ')' : ''; v.classList.toggle('pic', !!(opts && opts.img));
      if (opts && opts.sfx) sfx(opts.sfx);
      var skipped = false; function skip() { skipped = true; } v.addEventListener('click', skip);
      for (var i = 0; i < keys.length; i++) {
        skipped = false; p.classList.remove('in'); p.textContent = t(keys[i]); void p.offsetWidth; p.classList.add('in');
        var wait = 0, total = Math.max(2800, t(keys[i]).length * 55); while (wait < total && !skipped) { await sleep(60); wait += 60; }
        p.classList.remove('in'); await sleep(450);
      }
      v.removeEventListener('click', skip); v.classList.remove('on'); v.style.backgroundImage = ''; res();
    });
  };

  /* ---------- escenas ---------- */
  var SC = null, hsEls = [], peopleEls = [], showHints = false;
  function layout() {
    if (!SC) return;
    var W = D.stage.clientWidth, H = D.stage.clientHeight, ar = SC.ar || 0.57;
    var w = Math.min(W, H * ar), h = w / ar; D.world.style.width = w + 'px'; D.world.style.height = h + 'px';
  }
  function buildScene(id) {
    SC = EP.scenes[id]; D.worldImg.style.backgroundImage = 'url(' + SC.bg + ')'; D.bg.style.backgroundImage = 'url(' + SC.bg + ')';
    D.world.dataset.scene = id; D['hud-loc'].textContent = t('loc.' + id);
    D.hotspots.innerHTML = ''; hsEls = [];
    (SC.hotspots || []).forEach(function (h) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'hotspot';
      b.style.cssText = 'left:' + h.x + '%;top:' + h.y + '%;width:' + h.w + '%;height:' + h.h + '%';
      b.innerHTML = '<span class="pin">' + G.icon(h.icon || 'search', 18) + '</span><span class="lbl"></span>'; $('.lbl', b).textContent = t('hs.' + id + '.' + h.id);
      b.setAttribute('aria-label', t('hs.' + id + '.' + h.id));
      b.addEventListener('mouseenter', function () { if (!G.busy) sfx('hover'); });
      b.addEventListener('click', function () { onHotspot(id, h); });
      D.hotspots.appendChild(b); hsEls.push({ h: h, el: b });
    });
    layout(); refreshScene();
  }
  function refreshScene() {
    if (!SC) return;
    var id = D.world.dataset.scene;
    hsEls.forEach(function (o) { var show = !o.h.if || o.h.if(G); o.el.hidden = !show; o.el.classList.toggle('done', !!S.seen['hs:' + id + ':' + o.h.id]); });
    D.people.innerHTML = ''; peopleEls = [];
    var list = typeof SC.people === 'function' ? SC.people(G) : (SC.people || []);
    D.people.classList.toggle('empty', !list.length);
    list.forEach(function (pid) {
      var p = EP.people[pid], b = document.createElement('button'); b.type = 'button'; b.className = 'person';
      b.innerHTML = '<span class="av"></span><span class="nm"></span>'; $('.av', b).style.backgroundImage = 'url(' + p.avatar + ')'; $('.nm', b).textContent = t('p.' + pid + '.name');
      b.setAttribute('aria-label', t('ui.talk', { name: t('p.' + pid + '.name') }));
      b.classList.toggle('done', !!S.seen['talk:' + id + ':' + pid]);
      b.addEventListener('click', function () { onTalk(id, pid); });
      D.people.appendChild(b);
    });
    D.app.classList.toggle('show-hints', showHints);
  }
  G.refresh = refreshScene;
  async function guarded(fn) {
    if (G.busy) return; G.busy++; D.app.classList.add('busy');
    try { await fn(); } catch (e) { console.error(e); G.lastError = e; }
    G.busy = Math.max(0, G.busy - 1); if (!G.busy) D.app.classList.remove('busy'); refreshScene(); saveSoon();
  }
  function onHotspot(sid, h) {
    sfx('ui');
    guarded(async function () {
      S.seen['hs:' + sid + ':' + h.id] = 1;
      if (using) {
        var u = using; setUsing(null);
        if (h.useWith === u && h.onUse) { await h.onUse(G); return; }
        G.toast('ui.cantuse'); return;
      }
      if (h.onClick) await h.onClick(G);
    });
  }
  function onTalk(sid, pid) {
    sfx('ui');
    guarded(async function () {
      if (using) { setUsing(null); G.toast('ui.cantuse'); return; }
      S.seen['talk:' + sid + ':' + pid] = 1;
      var fn = SC.talk && SC.talk[pid]; if (fn) await fn(G);
    });
  }
  G.goto = async function (id, opts) {
    opts = opts || {}; if (opts.fade !== false) await fade(1, 650);
    S.scene = id; setUsing(null); buildScene(id); G.music(SC.mood); renderObjective(false); updateEvidenceCount(); renderMeter();
    if (opts.fade !== false) await fade(0, 800);
    var first = !S.seen['scene:' + id]; S.seen['scene:' + id] = 1; save();
    if (SC.onEnter) await SC.onEnter(G, first);
  };
  async function enterScene(id, opts) { G.busy = 1; D.app.classList.add('busy'); try { await G.goto(id, opts); } catch (e) { console.error(e); } G.busy = 0; D.app.classList.remove('busy'); refreshScene(); }

  /* ---------- puzzles ---------- */
  G.hard = function () { try { return localStorage.getItem('planb_diff') === 'hard'; } catch (e) { return false; } };
  G.puzzle = function (type, cfg) {
    cfg = cfg || {};
    return new Promise(function (res) {
      var p = D['panel-puzzle'], body = $('.body', p); body.innerHTML = '';
      $('.ptitle', p).textContent = t(cfg.title || 'ui.puz.title'); $('.pdesc', p).textContent = t(cfg.desc || '');
      var hintBtn = $('.hint', p), revBtn = $('.reveal', p), closeBtn = $('.pclose', p), msg = $('.pmsg', p);
      msg.textContent = ''; msg.className = 'pmsg'; revBtn.hidden = true; hintBtn.hidden = false; closeBtn.hidden = false;
      var hints = 0, startedAt = Date.now(), done = false;
      function finish(ok, skipped) {
        if (done) return; done = true; clearInterval(tick);
        if (ok) { S.solved[cfg.id || type] = skipped ? 'assisted' : (hints ? 'hint' : 'clean'); S.hints += hints; sfx('success'); msg.textContent = t('ui.puz.solved'); msg.className = 'pmsg ok'; saveSoon();
          setTimeout(function () { p.classList.remove('open'); D.app.classList.remove('paused-ui'); res(true); }, 900); }
        else { p.classList.remove('open'); D.app.classList.remove('paused-ui'); res(false); }
      }
      var api = { body: body, msg: msg, solve: function () { finish(true, false); }, fail: function () { sfx('error'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); },
        onHint: null, onReveal: null };
      var tick = setInterval(function () { if (!G.hard() && Date.now() - startedAt > 45000) revBtn.hidden = false; }, 1000);
      hintBtn.onclick = function () { hints++; sfx('ui'); if (api.onHint) api.onHint(hints); };
      revBtn.onclick = function () { hints += 3; if (api.onReveal) api.onReveal(); finish(true, true); };
      closeBtn.onclick = function () { finish(false); };
      G.puzzles[type](api, cfg);
      p.classList.add('open'); D.app.classList.add('paused-ui'); sfx('ui');
    });
  };

  /* ---------- finales ---------- */
  G.endGame = async function (id) {
    S.ending = id; lsDel(SAVE_KEY); var seen = lsGet(END_KEY) || {}; seen[id] = 1; lsSet(END_KEY, seen);
    await fade(1, 1400); showEnd(id); await fade(0, 900);
  };
  G.checkpoint = function () { G._cp = JSON.stringify(S); lsSet(CP_KEY, G._cp); };
  function showEnd(id) {
    var e = EP.endings[id], scr = D['screen-end']; G.music('end');
    var seen = lsGet(END_KEY) || {}, total = Object.keys(EP.endings).length, found = Object.keys(seen).length;
    var items = S.items.length, maxItems = Object.keys(EP.items).length;
    var clean = Object.keys(EP.puzzlesList || {}).filter(function (k) { return S.solved[k] === 'clean'; }).length, pz = Object.keys(EP.puzzlesList || {}).length;
    var cons = (EP.epilogue ? EP.epilogue(G) : []).map(function (k) { return '<li>' + t(k) + '</li>'; }).join('');
    scr.style.setProperty('--art', 'url(' + new URL(e.art, document.baseURI).href + ')');
    scr.innerHTML =
      '<div class="end-art"></div><div class="end-inner">' +
      '<p class="kicker">' + t(EP.endChapter || 'ui.end.chapter') + '</p>' +
      '<h2>' + t(e.title) + '</h2><p class="sub">' + t(e.subtitle) + '</p>' +
      e.text.map(function (k) { return '<p class="story">' + t(k) + '</p>'; }).join('') +
      '<p class="hook">' + t(e.hook) + '</p>' +
      '<div class="stats">' +
      '<div><b>' + items + '/' + maxItems + '</b><span>' + t('ui.end.file') + '</span></div>' +
      '<div><b>' + found + '/' + total + '</b><span>' + t('ui.end.endings') + '</span></div>' +
      '<div><b>' + clean + '/' + pz + '</b><span>' + t('ui.end.puzzles') + '</span></div></div>' +
      (cons ? '<h3>' + t('ui.end.consequences') + '</h3><ul class="cons">' + cons + '</ul>' : '') +
      '<div id="badge-slot"></div>' +
      '<div class="book-cta"><h3>' + t('ui.end.book.t') + '</h3><p>' + t('ui.end.book.d') + '</p><div class="row">' +
      '<a class="btn primary" target="_blank" rel="noopener" href="' + G.config.links.book + '">' + t('ui.end.btn.book') + '</a>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + G.config.links.instagram + '">' + t('ui.end.btn.ig') + '</a>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + G.config.links.spotify + '">' + t('ui.end.btn.spotify') + '</a>' +
      '<a class="btn" target="_blank" rel="noopener" href="' + G.config.links.web + '">' + t('ui.end.btn.web') + '</a></div></div>' +
      '<div class="row actions"><button class="btn" id="end-rechoose">' + t('ui.btn.rechoose') + '</button><button class="btn" id="end-again">' + t('ui.btn.again') + '</button>' +
      '<button class="btn ghost" id="end-menu">' + t('ui.btn.menu') + '</button></div>' +
      (EP.nextEpisode && G.episodes[EP.nextEpisode] ? '<div class="row actions"><button class="btn primary big" id="end-next">' + t('ui.btn.nextep') + '</button></div>' : '') +
      '<p class="next">' + t(EP.endNext || 'ui.end.next') + '</p></div>';
    scr.classList.add('open'); scr.scrollTop = 0;
    $('#end-again', scr).onclick = function () { scr.classList.remove('open'); startNew(); };
    $('#end-menu', scr).onclick = function () { scr.classList.remove('open'); showTitle(); };
    var nx = $('#end-next', scr); if (nx) nx.onclick = function () { scr.classList.remove('open'); G.setEpisode(EP.nextEpisode); startNew(); };
    var rc = $('#end-rechoose', scr); rc.hidden = !(G._cp || lsGet(CP_KEY));
    rc.onclick = function () { var cp = G._cp || JSON.stringify(lsGet(CP_KEY)); S = JSON.parse(cp); S.ending = null; scr.classList.remove('open'); D.app.classList.add('playing'); enterScene(S.scene, { fade: true }); };
    if (G.share) G.share.render($('#badge-slot', scr), id);
  }

  /* ---------- pantallas: título, intro, ayuda, pausa ---------- */
  function hideScreens() { ['screen-title', 'screen-intro', 'screen-howto', 'screen-end'].forEach(function (s) { D[s].classList.remove('open'); }); }
  function showTitle() {
    hideScreens(); D.app.classList.remove('playing'); D['screen-title'].classList.add('open'); G.music(EP.titleMood || 'camp'); renderMeter();
    $('#btn-continue').hidden = !lsGet(SAVE_KEY);
    SC = null;
  }
  function startNew() {
    lsDel(SAVE_KEY); S = newState(); hideScreens(); G.audio && G.audio.init();
    runIntro().then(function () { D.app.classList.add('playing'); enterScene(EP.start); });
  }
  function continueGame() {
    var sv = lsGet(SAVE_KEY); if (!sv) { startNew(); return; }
    S = sv; hideScreens(); G.audio && G.audio.init(); D.app.classList.add('playing'); enterScene(S.scene, { fade: true });
  }
  function runIntro() {
    return new Promise(function (res) {
      var scr = D['screen-intro']; scr.classList.add('open'); G.music('silence');
      var box = $('.lines', scr); box.innerHTML = ''; var keys = EP.intro, i = 0, alive = true, timer;
      function next() {
        if (!alive) return;
        if (i >= keys.length) { $('.enter', scr).classList.add('on'); return; }
        var p = document.createElement('p'); p.textContent = t(keys[i]); if (/^\*/.test(keys[i])) {} box.appendChild(p); void p.offsetWidth; p.classList.add('in'); i++;
        var len = p.textContent.length; timer = setTimeout(next, Math.max(1700, len * 48));
      }
      function skipAll() { clearTimeout(timer); while (i < keys.length) { var p = document.createElement('p'); p.textContent = t(keys[i]); p.className = 'in'; box.appendChild(p); i++; } $('.enter', scr).classList.add('on'); }
      $('.skip', scr).onclick = skipAll;
      $('.enter', scr).onclick = function () { alive = false; clearTimeout(timer); sfx('open'); scr.classList.remove('open'); res(); };
      G.audio && G.audio.init(); G.music('under'); next();
    });
  }
  function openPause() {
    var p = D['panel-pause']; var A = G.audio ? G.audio.state : {};
    $('#vol-music', p).value = A.music; $('#vol-sfx', p).value = A.sfx; $('#vol-voice', p).value = A.voice;
    $('#chk-mute', p).checked = !!A.muted; $('#chk-speak', p).checked = !!A.speak; $('#sel-speed', p).value = textSpeed();
    var inGame = D.app.classList.contains('playing'); $('#pause-restart', p).hidden = !inGame; $('#pause-menu', p).hidden = !inGame;
    openPanel(p);
  }

  /* ---------- polvo ambiental ---------- */
  function dust() {
    var c = D.dust, x = c.getContext('2d'), W, H, ps = [];
    function size() { W = c.width = innerWidth; H = c.height = innerHeight; } size(); addEventListener('resize', size);
    for (var i = 0; i < (innerWidth < 700 ? 26 : 56); i++) ps.push({ x: Math.random() * 2000, y: Math.random() * 1200, r: Math.random() * 1.5 + 0.3, v: Math.random() * 0.25 + 0.05, d: Math.random() * 6, a: Math.random() * 0.4 + 0.1, c: Math.random() < 0.7 ? '255,170,90' : '90,210,205' });
    if (reduceMotion) return;
    (function loop() {
      x.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.y -= p.v; p.d += 0.008; p.x += Math.sin(p.d) * 0.25; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; } x.beginPath(); x.arc(p.x % W, p.y, p.r, 0, 6.283); x.fillStyle = 'rgba(' + p.c + ',' + p.a + ')'; x.fill(); });
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- eventos globales ---------- */
  function bind() {
    $('#btn-start').onclick = function () { G.audio && G.audio.init(); sfx('open'); startNew(); };
    $('#btn-continue').onclick = function () { G.audio && G.audio.init(); sfx('ui'); continueGame(); };
    $('#btn-howto').onclick = function () { G.audio && G.audio.init(); sfx('ui'); D['screen-howto'].classList.add('open'); };
    $('#btn-title-settings').onclick = function () { G.audio && G.audio.init(); openPause(); };
    $('#howto-close').onclick = function () { D['screen-howto'].classList.remove('open'); sfx('ui'); };
    D['btn-evidence'].onclick = function () { if (D.app.classList.contains('playing')) openEvidence(); };
    D['btn-hints'].onclick = function () { showHints = !showHints; D['btn-hints'].classList.toggle('on', showHints); D.app.classList.toggle('show-hints', showHints); sfx('ui'); };
    D['btn-pause'].onclick = openPause;
    $$('.panel .close').forEach(function (b) { b.onclick = function () { closePanel(b.closest('.panel')); sfx('ui'); }; });
    D.usebar.onclick = function () { setUsing(null); };
    D.catch.addEventListener('click', advance); D.caption.addEventListener('click', advance);
    var p = D['panel-pause'];
    $('#vol-music', p).oninput = function (e) { G.audio.set('music', +e.target.value); };
    $('#vol-sfx', p).oninput = function (e) { G.audio.set('sfx', +e.target.value); sfx('clue'); };
    $('#vol-voice', p).oninput = function (e) { G.audio.set('voice', +e.target.value); };
    $('#chk-mute', p).onchange = function (e) { G.audio.set('muted', e.target.checked); };
    $('#chk-speak', p).onchange = function (e) { G.audio.set('speak', e.target.checked); };
    $('#sel-speed', p).onchange = function (e) { try { localStorage.setItem('planb_speed', e.target.value); } catch (x) {} };
    $('#pause-resume', p).onclick = function () { closePanel(p); };
    $('#pause-restart', p).onclick = function () { if (confirm(t('ui.confirm.restart'))) { closePanel(p); startNew(); } };
    $('#pause-menu', p).onclick = function () { closePanel(p); save(); showTitle(); };
    var langSel = $('#sel-lang', p), tl = document.getElementById('title-langs');
    function syncLang() {
      langSel.value = i18n.lang;
      if (tl) $$('button', tl).forEach(function (b) { b.classList.toggle('on', b.dataset.lang === i18n.lang); b.setAttribute('aria-pressed', b.dataset.lang === i18n.lang); });
    }
    var dsel = $('#sel-diff', p);
    if (dsel) { try { dsel.value = localStorage.getItem('planb_diff') || 'normal'; } catch (e) {} dsel.onchange = function () { try { localStorage.setItem('planb_diff', dsel.value); } catch (e) {} }; }
    G.setLang = function (l) {
      if (G.config.languages.indexOf(l) < 0) return; i18n.lang = l; try { localStorage.setItem('planb_lang', l); } catch (e) {}
      applyStaticI18n(); document.title = t(EP.docTitle || 'ui.doc.title'); syncLang(); renderMeter();
      if (SC) { buildScene(D.world.dataset.scene); renderObjective(); }
      G.audio && G.audio.stopSpeak();
    };
    if (G.config.languages.length > 1) {
      G.config.languages.forEach(function (l) {
        var o = document.createElement('option'); o.value = l; o.textContent = (i18n.dict[l] && i18n.dict[l].__name) || l; langSel.appendChild(o);
        if (tl) { var b = document.createElement('button'); b.type = 'button'; b.className = 'lbtn'; b.dataset.lang = l; b.textContent = l.toUpperCase(); b.setAttribute('aria-label', (i18n.dict[l] && i18n.dict[l].__name) || l); b.onclick = function () { sfx('ui'); G.setLang(l); }; tl.appendChild(b); }
      });
      langSel.onchange = function () { G.setLang(langSel.value); }; syncLang();
    } else { langSel.closest('.row').hidden = true; if (tl) tl.hidden = true; }
    addEventListener('resize', layout);
    addEventListener('keydown', function (e) {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      var k = e.key;
      if (k === 'Escape') { if (openPanels.length) { var top = openPanels[openPanels.length - 1]; if (top === D['panel-puzzle']) return; closePanel(top); } else if (D['screen-howto'].classList.contains('open')) D['screen-howto'].classList.remove('open'); else if (D.app.classList.contains('playing') || D['screen-title'].classList.contains('open')) openPause(); return; }
      if (cap.active && (k === ' ' || k === 'Enter')) { e.preventDefault(); advance(); return; }
      if (choiceState && /^[1-9]$/.test(k)) { var i = +k - 1; if (i < choiceState.opts.length) choiceState.pick(i); return; }
      if (!D.app.classList.contains('playing')) return;
      if (k === 'i' || k === 'I') { if (D['panel-evidence'].classList.contains('open')) closePanel(D['panel-evidence']); else openEvidence(); }
      if (k === 'h' || k === 'H') D['btn-hints'].click();
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) G.audio && G.audio.stopSpeak(); });
  }

  /* ---------- arranque ---------- */
  G.registerEpisode = function (def) { G.episodes[def.id] = def; };
  function applyEpisodeTitle() {
    var sub = $('#screen-title .sub'); if (sub) sub.setAttribute('data-i18n', EP.titleSub || 'ui.title.sub');
    var art = $('#screen-title .title-art'); if (art) art.style.backgroundImage = EP.titleArt ? 'linear-gradient(rgba(3,10,14,.35),rgba(3,10,14,.9)),url(' + EP.titleArt + ')' : '';
    applyStaticI18n(); $$('#title-eps button').forEach(function (b) { b.classList.toggle('on', b.dataset.ep === EP.id); b.setAttribute('aria-pressed', b.dataset.ep === EP.id); });
    document.title = t(EP.docTitle || 'ui.doc.title');
  }
  G.setEpisode = function (id) {
    if (!G.episodes[id]) return; EP = G.episodes[id]; setKeys(id); S = newState(); SC = null; lastMeter = 0;
    applyEpisodeTitle(); renderMeter(); $('#btn-continue').hidden = !lsGet(SAVE_KEY);
  };
  function buildEpisodePicker() {
    var box = document.getElementById('title-eps'); if (!box) return; box.innerHTML = '';
    var ids = Object.keys(G.episodes).sort(); if (ids.length < 2) { box.hidden = true; return; } box.hidden = false;
    ids.forEach(function (id) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ebtn'; b.dataset.ep = id; b.setAttribute('data-i18n', G.episodes[id].pickLabel || 'ui.ep.' + id);
      b.onclick = function () { sfx('ui'); G.setEpisode(id); }; box.appendChild(b);
    });
  }
  G.boot = function (episodeId) {
    grab(); var qe = (location.search.match(/[?&]ep=(\w+)/) || [])[1]; if (qe && /^\d+$/.test(qe)) qe = 'ep' + qe;
    EP = G.episodes[(qe && G.episodes[qe]) ? qe : episodeId]; setKeys(EP.id);
    var saved = null; try { saved = localStorage.getItem('planb_lang'); } catch (e) {}
    var q = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
    var nav = ((navigator.language || 'es').slice(0, 2)).toLowerCase();
    i18n.lang = [q, saved, nav].filter(function (l) { return l && G.config.languages.indexOf(l) >= 0; })[0] || 'es';
    meterEl = document.createElement('div'); meterEl.id = 'hud-meter'; meterEl.className = 'meter'; meterEl.hidden = true; var hr = $('#hud .hud-r'); hr.insertBefore(meterEl, hr.firstChild);
    buildEpisodePicker(); bind(); applyStaticI18n(); dust();
    S = newState(); applyEpisodeTitle();
    showTitle();
    if (G.debug) G.dbg = { EP: EP, enter: enterScene };
    G.ready = true;
  };
  G.start = function () { startNew(); };
  G.enter = function (id) { return enterScene(id); };
  return G;
})();
