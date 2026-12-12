/* Tipos de enigma reutilizables: 'scan' (observación), 'bands' (razonamiento), 'sequence' (patrón numérico).
   Cada uno recibe (api, cfg). api.solve() resuelve, api.fail() marca error, api.onHint / api.onReveal se asignan aquí. */
(function (Game) {
  'use strict';
  var t = Game.t, NS = 'http://www.w3.org/2000/svg';

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function svgEl(tag, attrs, parent) { var e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(e); return e; }

  /* ---------- 1. SCAN: encuentra el sello que no pertenece a la misma escritura ---------- */
  function glyph(rnd, isSeal) {
    var s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 60 60'); s.setAttribute('class', 'glyph');
    var st = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    if (isSeal) {
      svgEl('path', Object.assign({ d: 'M30 6 L54 30 L30 54 L6 30 Z' }, st), s);
      svgEl('circle', Object.assign({ cx: 30, cy: 30, r: 9 }, st), s);
      svgEl('path', Object.assign({ d: 'M30 6 V51 M24 40 H36' }, st), s);
      svgEl('circle', { cx: 30, cy: 30, r: 1.8, fill: 'currentColor' }, s);
      return s;
    }
    var dash = ['', '3 3', '9 4', '1 4'][Math.floor(rnd() * 4)];
    svgEl('circle', Object.assign({ cx: 30, cy: 30, r: 21 + Math.floor(rnd() * 3), 'stroke-dasharray': dash }, st), s);
    var kind = Math.floor(rnd() * 6), a = rnd() * 360;
    var g = svgEl('g', { transform: 'rotate(' + a.toFixed(0) + ' 30 30)' }, s);
    if (kind === 0) svgEl('path', Object.assign({ d: 'M30 14 V46 M14 30 H46' }, st), g);
    if (kind === 1) svgEl('path', Object.assign({ d: 'M30 14 L44 38 H16 Z' }, st), g);
    if (kind === 2) { svgEl('circle', { cx: 22, cy: 30, r: 2.2, fill: 'currentColor' }, g); svgEl('circle', { cx: 38, cy: 30, r: 2.2, fill: 'currentColor' }, g); svgEl('circle', { cx: 30, cy: 22, r: 2.2, fill: 'currentColor' }, g); }
    if (kind === 3) svgEl('path', Object.assign({ d: 'M18 36 Q30 14 42 36' }, st), g);
    if (kind === 4) svgEl('path', Object.assign({ d: 'M18 24 H42 M18 30 H42 M18 36 H42' }, st), g);
    if (kind === 5) svgEl('circle', Object.assign({ cx: 30, cy: 30, r: 8 }, st), g);
    return s;
  }
  Game.puzzles.scan = function (api, cfg) {
    var COLS = 6, ROWS = 5, N = COLS * ROWS, rnd = rng(cfg.seed || 7), sealIdx = cfg.sealIndex != null ? cfg.sealIndex : 19;
    var wrap = document.createElement('div'); wrap.className = 'scan-wrap'; api.body.appendChild(wrap);
    function layer(cls) {
      var l = document.createElement('div'); l.className = 'scan-layer ' + cls; l.style.gridTemplateColumns = 'repeat(' + COLS + ',1fr)';
      var r2 = rng(cfg.seed || 7); for (var i = 0; i < N; i++) { var c = document.createElement('div'); c.className = 'cell'; c.appendChild(glyph(r2, i === sealIdx)); l.appendChild(c); }
      return l;
    }
    var base = layer('base'), sharp = layer('sharp'); wrap.appendChild(base); wrap.appendChild(sharp);
    var lens = document.createElement('div'); lens.className = 'lens'; wrap.appendChild(lens);
    var mark = document.createElement('div'); mark.className = 'hintmark'; mark.hidden = true; wrap.appendChild(mark);
    var R = 84;
    function pos(e) { var r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; }
    function move(e) { var p = pos(e); wrap.style.setProperty('--x', p.x + 'px'); wrap.style.setProperty('--y', p.y + 'px'); lens.style.transform = 'translate(' + (p.x - R) + 'px,' + (p.y - R) + 'px)'; lens.classList.add('on'); }
    wrap.addEventListener('pointermove', move);
    wrap.addEventListener('pointerdown', function (e) {
      move(e); var p = pos(e), cw = p.w / COLS, ch = p.h / ROWS, col = Math.floor(p.x / cw), row = Math.floor(p.y / ch);
      if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return;
      var cx = (col + 0.5) * cw, cy = (row + 0.5) * ch; if (Math.hypot(p.x - cx, p.y - cy) > R) return;
      var idx = row * COLS + col, cell = sharp.children[idx];
      if (idx === sealIdx) { cell.classList.add('found'); api.msg.textContent = t('pz.scan.found'); api.solve(); }
      else { cell.classList.add('wrong'); api.msg.textContent = t('pz.scan.no'); api.fail(); setTimeout(function () { cell.classList.remove('wrong'); }, 700); }
    });
    wrap.style.setProperty('--x', '-999px'); wrap.style.setProperty('--y', '-999px');
    function showMark(kind) {
      var r = Math.floor(sealIdx / COLS), c = sealIdx % COLS; mark.hidden = false;
      if (kind === 'row') { mark.style.cssText = 'left:0;width:100%;top:' + (r * 100 / ROWS) + '%;height:' + (100 / ROWS) + '%'; }
      else if (kind === 'col') { mark.style.cssText = 'top:0;height:100%;left:' + (c * 100 / COLS) + '%;width:' + (100 / COLS) + '%'; }
      else { mark.style.cssText = 'left:' + (c * 100 / COLS) + '%;top:' + (r * 100 / ROWS) + '%;width:' + (100 / COLS) + '%;height:' + (100 / ROWS) + '%'; mark.classList.add('cell'); }
    }
    api.onHint = function (n) { api.msg.textContent = t('pz.scan.hint' + Math.min(n, 3)); showMark(n === 1 ? 'row' : n === 2 ? 'col' : 'cell'); };
    api.onReveal = function () { showMark('cell'); };
  };

  /* ---------- 2. BANDS: ordena las cuatro franjas ---------- */
  Game.puzzles.bands = function (api, cfg) {
    var correct = cfg.order, opts = cfg.options; // arrays de claves
    var box = document.createElement('div'); box.className = 'bands'; api.body.appendChild(box);
    var svg = svgEl('svg', { viewBox: '-110 -110 220 220', class: 'bands-svg' }, box);
    var radii = [96, 74, 52, 30];
    radii.forEach(function (r, i) {
      var g = svgEl('g', { 'data-i': i, class: 'ringg' }, svg);
      svgEl('circle', { r: r, cx: 0, cy: 0, fill: 'none', stroke: 'currentColor', 'stroke-width': 17, opacity: 0.16 + i * 0.04 }, g);
      svgEl('circle', { r: r, cx: 0, cy: 0, fill: 'none', stroke: 'currentColor', 'stroke-width': 11, 'stroke-dasharray': ['2 6', '9 5', '1 3 7 3', '14 4'][i], opacity: 0.85 }, g);
      svgEl('text', { x: 0, y: -r + 4, 'text-anchor': 'middle', 'font-size': 10, fill: 'currentColor' }, g).textContent = (i + 1);
    });
    svgEl('circle', { r: 11, fill: 'currentColor', opacity: 0.9 }, svg);
    var rows = document.createElement('div'); rows.className = 'band-rows'; box.appendChild(rows);
    var selects = [];
    correct.forEach(function (c, i) {
      var row = document.createElement('label'); row.className = 'band-row';
      var span = document.createElement('span'); span.textContent = t('pz.bands.row', { n: i + 1 }) + (i === 0 ? ' ' + t('pz.bands.outer') : i === 3 ? ' ' + t('pz.bands.inner') : '');
      var sel = document.createElement('select'); var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '—'; sel.appendChild(o0);
      opts.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = t(k); sel.appendChild(o); });
      sel.addEventListener('change', function () { api.msg.textContent = ''; });
      sel.addEventListener('focus', function () { svg.dataset.hl = i; }); sel.addEventListener('mouseenter', function () { svg.dataset.hl = i; });
      row.appendChild(span); row.appendChild(sel); rows.appendChild(row); selects.push(sel);
    });
    var chk = document.createElement('button'); chk.type = 'button'; chk.className = 'btn primary'; chk.textContent = t('ui.btn.check'); rows.appendChild(chk);
    function count() { return selects.filter(function (s, i) { return s.value === correct[i]; }).length; }
    chk.addEventListener('click', function () {
      if (selects.some(function (s) { return !s.value; })) { api.msg.textContent = t('pz.bands.empty'); api.fail(); return; }
      var n = count(); if (n === correct.length) api.solve(); else { api.msg.textContent = t('pz.bands.some', { n: n, total: correct.length }); api.fail(); }
    });
    api.onHint = function (n) {
      if (n === 1) api.msg.textContent = t('pz.bands.hint1');
      else { var i = Math.min(n - 2, correct.length - 1); selects[i].value = correct[i]; selects[i].classList.add('given'); api.msg.textContent = t('pz.bands.hint2', { n: i + 1 }); }
    };
    api.onReveal = function () { selects.forEach(function (s, i) { s.value = correct[i]; }); };
  };

  /* ---------- 3. SEQUENCE: completa el tercer bloque ---------- */
  Game.puzzles.sequence = function (api, cfg) {
    var box = document.createElement('div'); box.className = 'seq'; api.body.appendChild(box);
    var b1 = document.createElement('div'); b1.className = 'blk'; var s1 = svgEl('svg', { viewBox: '0 0 120 60' }, b1);
    [[20, 30, 14], [46, 30, 10], [68, 30, 14], [92, 30, 8], [106, 30, 5]].forEach(function (c) { svgEl('circle', { cx: c[0], cy: c[1], r: c[2], fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 }, s1); });
    var b2 = document.createElement('div'); b2.className = 'blk'; var s2 = svgEl('svg', { viewBox: '0 0 120 60' }, b2);
    ['M8 8 H40 V52', 'M52 52 V8 H84', 'M96 8 V52 H114'].forEach(function (d) { svgEl('path', { d: d, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'miter' }, s2); });
    var b3 = document.createElement('div'); b3.className = 'blk nums'; b3.innerHTML = cfg.sequence.map(function (n) { return '<b>' + n + '</b>'; }).join('<i>·</i>') + '<i>·</i><b class="q">?</b>';
    [[b1, 'pz.seq.b1'], [b2, 'pz.seq.b2'], [b3, 'pz.seq.b3']].forEach(function (x) { var w = document.createElement('div'); w.className = 'blkw'; w.appendChild(x[0]); var c = document.createElement('small'); c.textContent = t(x[1]); w.appendChild(c); box.appendChild(w); });
    var ans = document.createElement('div'); ans.className = 'answers'; box.appendChild(ans);
    cfg.choices.forEach(function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn num'; b.textContent = n;
      b.addEventListener('click', function () {
        if (n === cfg.answer) { $q(b3).textContent = n; b.classList.add('ok'); api.solve(); } else { b.classList.add('bad'); b.disabled = true; api.msg.textContent = t('pz.seq.no'); api.fail(); }
      });
      ans.appendChild(b);
    });
    function $q(e) { return e.querySelector('.q'); }
    api.onHint = function (n) { api.msg.textContent = t('pz.seq.hint' + Math.min(n, 2)); };
    api.onReveal = function () { $q(b3).textContent = cfg.answer; };
  };
})(window.Game);
