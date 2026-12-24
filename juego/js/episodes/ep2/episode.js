/* ============================================================
   EPISODIO 2 · PLAN B  (continúa tras el capítulo 23: «Pasemos al Plan B»)
   Escenas: claro (Nagano) → ecos (memoria) → bosque (descenso) → ancla (noche).
   Los textos viven en es.js / en.js (claves e2.*). Medidor: Atención del sistema.
   ============================================================ */
(function (G) {
  'use strict';
  var IMG = 'assets/img/', AV = 'assets/img/avatars/';
  var say = function (w, k) { return G.say(w, k); };
  var nar = function (k) { return G.narrate(k); };
  async function hub(id, opts) {
    var left = opts.filter(function (o) { return !o.exit && (!o.if || o.if()) && (o.once === false || !G.seen('hub:' + id + ':' + o.id)); });
    if (!left.length) { G.toast('ui.nomore'); return; }
    await G.hub(id, opts);
  }
  function choose(opts, p) { return G.choose(opts.map(function (o) { o.say = o.say === true; return o; }), p); }
  var X = function (k) { return { id: 'x', key: k || 'e2.exit', exit: true }; };

  var people = {
    eliana: { avatar: AV + 'eliana.webp' }, salvador: { avatar: AV + 'salvador.webp' }, yo: { avatar: AV + 'yo.webp' },
    e_ines: { avatar: AV + 'ines.webp' }, e_tarek: { avatar: AV + 'tarek.webp' }, e_silvia: { avatar: AV + 'silvia.webp' },
    e_nadir: { avatar: AV + 'nadir.webp' }, e_custodio: { avatar: AV + 'custodio.webp' }, e_luz: { avatar: AV + 'luz.webp' }
  };

  var items = {
    mapa: { icon: 'doc' }, nota: { icon: 'glyph' },
    corte: { icon: 'search' }, farol: { icon: 'lens' }, escalones: { icon: 'down' },
    centro: { icon: 'eye', img: IMG + 'nagano-claro.webp' },
    tortuga: { icon: 'seal' }, agua: { icon: 'wave' },
    recuerdo: { icon: 'eye', img: IMG + 'nagano-eliana.webp' },
    mito: { icon: 'book' }, tres: { icon: 'rings' }, salida: { icon: 'key' }, registro: { icon: 'tablet' }, residuo: { icon: 'wave' },
    atajo: { icon: 'lock' }, firma: { icon: 'mask' }
  };

  /* ---------- utilidades de estado ---------- */
  function scars() { return ['corte', 'farol', 'escalones'].filter(function (i) { return G.has(i); }).length; }
  function att() { return G.stat('attention'); }
  function concede(n) { G.inc('yo', n || 1); G.toast('e2.toast.yo'); }
  function consult(id) { if (!G.f('cs_' + id)) { G.set('cs_' + id); if (id !== 'nadir') G.inc('attention'); } }
  function tolMul() {
    var m = 1; if (G.has('residuo')) m += 0.5; if (G.f('witness') === 'both') m += 0.25; if (G.stat('yo') >= 2) m += 0.15;
    if (att() >= 5) m *= 0.65; else if (att() >= 4) m *= 0.8; return Math.max(0.5, Math.min(2, m));
  }

  /* ================= 1 · EL CLARO (Nagano) ================= */
  async function runTriangulate() {
    var ok = await G.puzzle('triangulate', {
      id: 'triangulacion', title: 'pz.tri.title', desc: 'pz.tri.desc', seed: 7, target: { x: 98, y: 108 },
      points: [{ x: 28, y: 52, label: 'pz.tri.p1' }, { x: 168, y: 40, label: 'pz.tri.p2' }, { x: 130, y: 176, label: 'pz.tri.p3' }]
    });
    if (!ok) return;
    G.give('centro'); G.set('centro'); await nar('c.centro1'); await say('salvador', 'c.centro2'); await say('eliana', 'c.centro3');
    var c = await choose([{ id: 'dig', key: 'c.ch.dig', decisive: true }, { id: 'yo', key: 'c.ch.yo', decisive: true }], 'c.ch.prompt');
    if (c === 'dig') {
      G.set('cavar', 'dig'); G.inc('sal'); await nar('c.dig1'); await say('salvador', 'c.dig2'); G.give('tortuga'); await nar('c.dig3');
    } else {
      G.set('cavar', 'yo'); concede(1); G.inc('attention'); await nar('c.yo1'); await say('yo', 'c.yo2'); G.give('tortuga'); G.give('recuerdo'); await say('salvador', 'c.yo3');
    }
    G.objective('obj.ecos'); await say('eliana', 'c.next');
  }
  var claro = {
    bg: IMG + 'nagano-claro.webp', ar: 0.6, mood: 'tension',
    people: function () { return G.f('yo_awake') ? ['salvador', 'yo'] : ['salvador']; },
    hotspots: [
      { id: 'cielo', x: 12, y: 3, w: 76, h: 12, icon: 'eye', onClick: async function () {
        await nar('c.cielo'); if (!G.f('cielo')) { G.set('cielo'); G.inc('attention'); await nar('c.cielo2'); } } },
      { id: 'corte', x: 17, y: 66, w: 66, h: 7, icon: 'search', onClick: async function () {
        if (G.has('corte')) { await nar('c.corte.again'); return; } await nar('c.corte'); G.give('corte'); await afterScar(); } },
      { id: 'farol', x: 12, y: 66, w: 17, h: 13, icon: 'lens', onClick: async function () {
        if (G.has('farol')) { await nar('c.farol.again'); return; } await nar('c.farol'); G.give('farol'); await afterScar(); } },
      { id: 'escalones', x: 78, y: 72, w: 17, h: 10, icon: 'down', onClick: async function () {
        if (G.has('escalones')) { await nar('c.esc.again'); return; } await nar('c.esc'); G.give('escalones'); await afterScar(); } },
      { id: 'centro', x: 28, y: 76, w: 44, h: 12, icon: 'eye', onClick: async function () {
        if (G.f('centro')) { await nar('c.centro.again'); return; }
        if (scars() < 3) { await say('eliana', 'c.centro.no'); return; }
        await runTriangulate(); } },
      { id: 'ecos', x: 38, y: 36, w: 24, h: 12, icon: 'chat', if: function () { return G.f('centro'); }, onClick: async function () {
        if (!G.f('yo_awake')) { G.set('yo_awake'); }
        await nar('c.ecos'); G.music('threshold'); await G.goto('ecos'); } },
      { id: 'senda', x: 34, y: 90, w: 32, h: 8, icon: 'down', if: function () { return G.f('ecos_done'); }, onClick: async function () {
        await nar('c.senda'); await G.goto('bosque'); } }
    ],
    talk: {
      salvador: async function () {
        await hub('c.sal', [
          { id: 'q1', key: 'c.sal.q1', run: async function () { await say('salvador', 'c.sal.a1'); } },
          { id: 'q2', key: 'c.sal.q2', run: async function () {
            await say('salvador', 'c.sal.a2'); G.give('nota'); await nar('c.sal.nota');
            var c = await choose([{ id: 'press', key: 'c.sal.c1' }, { id: 'keep', key: 'c.sal.c2' }]);
            if (c === 'press') { G.set('nota', 'press'); G.inc('sal', -1); await say('salvador', 'c.sal.r1'); G.inc('caution', 1); }
            else { G.set('nota', 'keep'); G.inc('sal'); await say('salvador', 'c.sal.r2'); }
          } },
          { id: 'q3', key: 'c.sal.q3', if: function () { return G.f('centro'); }, run: async function () { await say('salvador', 'c.sal.a3'); G.inc('sal'); } },
          X()
        ]);
      },
      yo: async function () {
        await hub('c.yo', [
          { id: 'q1', key: 'c.yo.q1', run: async function () { await say('yo', 'c.yo.a1'); } },
          { id: 'q2', key: 'c.yo.q2', run: async function () { await say('yo', 'c.yo.a2'); await say('eliana', 'c.yo.a2e'); } },
          X()
        ]);
      }
    },
    onEnter: async function () {
      if (G.f('c_intro')) return;
      G.set('c_intro'); if (G.hard()) G.inc('attention');
      G.objective('obj.claro'); G.music('tension'); G.give('mapa', true);
      await nar('c.n1'); await say('salvador', 'c.sal1'); await say('eliana', 'c.e1'); await nar('c.n2');
      await say('salvador', 'c.sal2'); await say('eliana', 'c.e2'); G.toast('e2.toast.att');
    }
  };
  async function afterScar() {
    var n = scars();
    if (n === 1) await say('salvador', 'c.s1'); else if (n === 2) await say('eliana', 'c.s2');
    else if (n === 3) { await say('eliana', 'c.s3'); await say('salvador', 'c.s3b'); G.objective('obj.tri'); }
  }

  /* ================= 2 · SALA DE ECOS ================= */
  var ECHO_LABEL = { ines: 'e_ines', tarek: 'e_tarek', silvia: 'e_silvia', nadir: 'e_nadir', custodio: 'e_custodio' };
  async function afterConsult() {
    if (!G.f('luz_seen') && G.f('cs_ines') && G.f('cs_custodio') && G.f('cs_nadir')) { await luzEvent(); }
    if (!G.f('ecos_done') && G.f('cs_ines') && G.f('cs_silvia') && G.f('cs_custodio')) {
      G.set('ecos_done'); G.objective('obj.bosque'); await say('yo', 'ec.done1'); await say('yo', 'ec.done2');
    }
  }
  async function luzEvent() {
    G.set('luz_seen'); G.sfx('pulse'); await nar('ec.luz.n'); await say('e_luz', 'ec.luz1'); await say('yo', 'ec.luz.yo');
    var c = await choose([{ id: 'take', key: 'ec.luz.c1', decisive: true }, { id: 'ask', key: 'ec.luz.c2', decisive: true }, { id: 'turn', key: 'ec.luz.c3' }]);
    if (c === 'take') await accept(); else if (c === 'ask') await interrogate(); else { await nar('ec.luz.turn'); }
  }
  async function accept() {
    await say('e_luz', 'ec.luz.ok'); G.give('atajo'); G.set('luz_accepted'); G.inc('attention', 2); G.inc('sal', -1); await say('yo', 'ec.luz.warn');
  }
  async function interrogate() {
    if (!(G.has('mito') && G.has('registro') && G.has('salida'))) { await say('eliana', 'ec.luz.noevid'); return; }
    var ok = await G.puzzle('deduce', { id: 'eco_falso', title: 'pz.d2.title', desc: 'pz.d2.desc', seed: 5, questions: [
      { q: 'pz.d2.q1', opts: ['pz.d2.q1a', 'pz.d2.q1b', 'pz.d2.q1c'], answer: 0, item: 'mito' },
      { q: 'pz.d2.q2', opts: ['pz.d2.q2a', 'pz.d2.q2b', 'pz.d2.q2c'], answer: 2, item: 'registro' },
      { q: 'pz.d2.q3', opts: ['pz.d2.q3a', 'pz.d2.q3b', 'pz.d2.q3c'], answer: 1, item: 'salida' }
    ] });
    if (!ok) { await nar('ec.luz.wait'); return; }
    G.set('luz_exposed'); G.give('firma'); G.sfx('success'); await say('e_luz', 'ec.luz.exp1'); await nar('ec.luz.exp2'); await say('yo', 'ec.luz.exp3');
  }
  var ecos = {
    bg: IMG + 'tablilla.webp', ar: 0.5134, mood: 'threshold',
    people: function () {
      var l = ['e_ines', 'e_tarek', 'e_silvia', 'e_nadir', 'e_custodio']; if (G.f('luz_seen') && !G.f('luz_exposed')) l.push('e_luz'); l.push('yo'); return l;
    },
    hotspots: [
      { id: 'tablilla', x: 8, y: 38, w: 84, h: 38, icon: 'glyph', onClick: async function () { await nar('ec.tab'); if (!G.f('tab')) { G.set('tab'); await say('yo', 'ec.tab.yo'); } } },
      { id: 'volver', x: 30, y: 88, w: 40, h: 8, icon: 'down', onClick: async function () { await nar('ec.back'); G.music('tension'); await G.goto('claro'); } }
    ],
    talk: {
      e_ines: async function () {
        consult('ines');
        await hub('ec.ines', [
          { id: 'q1', key: 'ec.ines.q1', run: async function () { await say('e_ines', 'ec.ines.a1'); } },
          { id: 'q2', key: 'ec.ines.q2', run: async function () { await say('e_ines', 'ec.ines.a2'); G.give('mito'); await nar('ec.ines.n'); } },
          X()
        ]); await afterConsult();
      },
      e_tarek: async function () {
        consult('tarek');
        await hub('ec.tarek', [
          { id: 'q1', key: 'ec.tarek.q1', run: async function () { await say('e_tarek', 'ec.tarek.a1'); } },
          { id: 'q2', key: 'ec.tarek.q2', run: async function () { await say('e_tarek', 'ec.tarek.a2'); G.give('residuo'); await nar('ec.tarek.n'); } },
          X()
        ]); await afterConsult();
      },
      e_silvia: async function () {
        consult('silvia');
        await hub('ec.silvia', [
          { id: 'q1', key: 'ec.silvia.q1', run: async function () { await say('e_silvia', 'ec.silvia.a1'); } },
          { id: 'q2', key: 'ec.silvia.q2', run: async function () { await say('e_silvia', 'ec.silvia.a2'); G.give('tres'); await nar('ec.silvia.n'); } },
          X()
        ]); await afterConsult();
      },
      e_nadir: async function () {
        consult('nadir');
        await hub('ec.nadir', [
          { id: 'q1', key: 'ec.nadir.q1', run: async function () { await say('e_nadir', 'ec.nadir.a1'); } },
          { id: 'q2', key: 'ec.nadir.q2', run: async function () { await say('e_nadir', 'ec.nadir.a2'); G.give('registro'); await nar('ec.nadir.n'); } },
          X()
        ]); await afterConsult();
      },
      e_custodio: async function () {
        consult('custodio');
        await hub('ec.cus', [
          { id: 'q1', key: 'ec.cus.q1', run: async function () { await say('e_custodio', 'ec.cus.a1'); } },
          { id: 'q2', key: 'ec.cus.q2', run: async function () { await say('e_custodio', 'ec.cus.a2'); G.give('salida'); await nar('ec.cus.n'); } },
          X()
        ]); await afterConsult();
      },
      e_luz: async function () {
        if (G.f('luz_accepted')) { await say('e_luz', 'ec.luz.again'); return; }
        await say('e_luz', 'ec.luz.again2');
        var c = await choose([{ id: 'ask', key: 'ec.luz.c2', decisive: true }, { id: 'take', key: 'ec.luz.c1', decisive: true }, { id: 'turn', key: 'ec.luz.c3' }]);
        if (c === 'take') await accept(); else if (c === 'ask') await interrogate();
      },
      yo: async function () {
        await hub('ec.yo', [
          { id: 'q1', key: 'ec.yo.q1', run: async function () { await say('yo', 'ec.yo.a1'); } },
          { id: 'q2', key: 'ec.yo.q2', run: async function () { await say('yo', 'ec.yo.a2'); await say('eliana', 'ec.yo.a2e'); } },
          X()
        ]);
      }
    },
    onEnter: async function () {
      if (G.f('ec_intro')) return;
      G.set('ec_intro'); G.set('yo_awake'); G.objective('obj.ecos2'); G.music('threshold');
      await nar('ec.n1'); await G.vision(['ec.v1', 'ec.v2'], { sfx: 'memory', img: IMG + 'nagano-eliana.webp' }); G.give('recuerdo', true);
      await say('yo', 'ec.yo1'); await say('eliana', 'ec.e1');
      var c = await choose([{ id: 'guide', key: 'ec.c1', say: true }, { id: 'limit', key: 'ec.c2', say: true }, { id: 'ask', key: 'ec.c3', say: true }], 'ec.prompt');
      if (c === 'guide') { concede(1); await say('yo', 'ec.r1'); }
      else if (c === 'limit') { G.inc('caution'); await say('yo', 'ec.r2'); }
      else { await say('yo', 'ec.r3'); await say('eliana', 'ec.r3e'); G.inc('curiosity'); }
      await nar('ec.n2');
    }
  };

  /* ================= 3 · EL BOSQUE DE LOS FAROLES ================= */
  async function runRitual() {
    var ok;
    if (G.has('atajo')) { G.state.solved.ritual = 'assisted'; await nar('bo.atajo'); ok = true; }
    else ok = await G.puzzle('order', { id: 'ritual', title: 'pz.ord.title', desc: 'pz.ord.desc', seed: 9, intro: 'pz.ord.intro', hint1: 'pz.ord.hint1',
      steps: ['pz.ord.s1', 'pz.ord.s2', 'pz.ord.s3', 'pz.ord.s4', 'pz.ord.s5'] });
    if (!ok) return;
    G.set('ritual'); await nar('bo.rit1'); await say('salvador', 'bo.rit2'); await say('eliana', 'bo.rit3'); G.objective('obj.ancla');
    G.music('threshold'); await G.goto('ancla');
  }
  var bosque = {
    bg: IMG + 'nagano-bosque.webp', ar: 0.6, mood: 'under',
    people: function () { return G.f('yo_awake') ? ['salvador', 'yo'] : ['salvador']; },
    hotspots: [
      { id: 'hueco', x: 62, y: 66, w: 11, h: 9, icon: 'search', onClick: async function () {
        if (G.f('hueco')) { await nar('bo.hueco.again'); return; } G.set('hueco'); await nar('bo.hueco'); await say('salvador', 'bo.hueco.sal'); } },
      { id: 'faroles', x: 8, y: 66, w: 28, h: 28, icon: 'lens', onClick: async function () { await nar('bo.faroles'); } },
      { id: 'arroyo', x: 30, y: 90, w: 40, h: 9, icon: 'wave', onClick: async function () {
        if (G.has('agua')) { await nar('bo.arroyo.again'); return; }
        await nar('bo.arroyo1');
        var opts = [{ id: 'sal', key: 'bo.ar.c1', decisive: true }, { id: 'yo', key: 'bo.ar.c2', decisive: true }, { id: 'rod', key: 'bo.ar.c3' }];
        var c = await choose(opts, 'bo.ar.prompt');
        if (c === 'sal') { G.set('ice', 'sal'); G.set('sal_hurt'); G.inc('sal'); await nar('bo.ar.sal1'); await say('salvador', 'bo.ar.sal2'); await nar('bo.ar.sal3'); }
        else if (c === 'yo') { G.set('ice', 'yo'); concede(1); G.inc('attention'); await nar('bo.ar.yo1'); await say('yo', 'bo.ar.yo2'); await say('salvador', 'bo.ar.yo3'); }
        else { G.set('ice', 'rod'); G.inc('caution'); await nar('bo.ar.rod1'); await say('salvador', 'bo.ar.rod2'); }
        G.give('agua'); if (G.has('tortuga')) G.objective('obj.ritual');
      } },
      { id: 'farolvivo', x: 22, y: 74, w: 14, h: 12, icon: 'seal', onClick: async function () {
        if (!G.has('tortuga') || !G.has('agua')) { await say('eliana', 'bo.rit.no'); return; }
        if (G.f('ritual')) { await G.goto('ancla'); return; }
        await nar('bo.rit.start'); await runRitual(); } }
    ],
    talk: {
      salvador: async function () {
        await hub('bo.sal', [
          { id: 'q1', key: 'bo.sal.q1', run: async function () { await say('salvador', 'bo.sal.a1'); } },
          { id: 'q2', key: 'bo.sal.q2', if: function () { return G.f('sal_hurt') || G.stat('sal') >= 1; }, run: async function () { await say('salvador', G.f('sal_hurt') ? 'bo.sal.a2h' : 'bo.sal.a2'); G.inc('sal'); } },
          X()
        ]);
      },
      yo: async function () {
        await hub('bo.yo', [
          { id: 'q1', key: 'bo.yo.q1', run: async function () { await say('yo', 'bo.yo.a1'); } },
          X()
        ]);
      }
    },
    onEnter: async function () {
      if (G.f('bo_intro')) return;
      G.set('bo_intro'); G.objective('obj.bosque2'); G.music('under');
      await nar('bo.n1'); await say('salvador', 'bo.sal1'); await say('eliana', 'bo.e1');
      if (att() >= 3) { G.flash('#7fe'); await nar('bo.edit'); }
      await nar('bo.n2');
    }
  };

  /* ================= 4 · EL ANCLA ================= */
  async function placeNode(kind) {
    if (G.f('node_' + kind)) { await nar('an.node.again'); return; }
    if (kind === 'tierra') { await nar('an.tierra'); }
    else if (kind === 'agua') { await nar('an.agua'); }
    else {
      await nar('an.testigo1'); await say('salvador', 'an.testigo2');
      var opts = [{ id: 'sal', key: 'an.w.sal', decisive: true }, { id: 'eliana', key: 'an.w.eli', decisive: true }, { id: 'both', key: 'an.w.both', decisive: true }];
      var c = await choose(opts, 'an.w.prompt');
      G.set('witness', c);
      if (c === 'sal') { G.inc('sal'); await say('salvador', G.f('sal_hurt') ? 'an.w.sal.h' : 'an.w.sal.r'); }
      else if (c === 'eliana') { G.inc('caution'); await say('yo', 'an.w.eli.r'); }
      else { concede(1); G.inc('attention'); await say('yo', 'an.w.both.r'); await say('salvador', 'an.w.both.s'); }
    }
    G.set('node_' + kind); G.sfx('clue');
    if (G.f('node_tierra') && G.f('node_agua') && G.f('node_testigo')) { await nar('an.nodes'); await runTune(); }
  }
  async function runTune() {
    G.music('tension');
    if (att() >= 5) { G.flash('#e44'); G.shake(); await nar('an.sys'); }
    var ok = await G.puzzle('tune', { id: 'sintonia', title: 'pz.tune.title', desc: 'pz.tune.desc', seed: 13, freq: 3.4, phase: 1.9, tolMul: tolMul() });
    if (!ok) { G.objective('obj.tune'); return; }
    G.set('anchor'); G.sfx('success'); G.flash('#9ff'); await nar('an.ok1'); await say('yo', 'an.ok2'); await say('salvador', 'an.ok3'); await finale();
  }
  async function finale() {
    G.checkpoint(); await nar('an.f1');
    var c = await choose([{ id: 'restore', key: G.has('salida') ? 'an.fc1x' : 'an.fc1', decisive: true }, { id: 'hide', key: 'an.fc2', decisive: true }], 'an.fprompt');
    G.set('final', c);
    if (c === 'restore') {
      if (G.has('salida')) { await nar('an.r1x'); G.set('exit_left'); } else { await nar('an.r1'); }
      await say('eliana', 'an.r2'); G.flash('#fff'); await G.vision(['an.rv1', 'an.rv2'], { sfx: 'memory', img: IMG + 'nagano-eliana.webp' });
      await G.endGame('restaurado');
    } else {
      await nar('an.h1'); await say('eliana', 'an.h2'); G.flash('#9ff'); await G.vision(['an.hv1', 'an.hv2'], { sfx: 'pulse', img: IMG + 'siluetas.webp' });
      await G.endGame('anclado');
    }
  }
  var ancla = {
    bg: IMG + 'nagano-ancla.webp', ar: 0.6, mood: 'threshold',
    people: function () { var l = ['salvador', 'yo']; return l; },
    hotspots: [
      { id: 'tierra', x: 45, y: 69, w: 10, h: 7, icon: 'seal', onClick: async function () { await placeNode('tierra'); } },
      { id: 'agua', x: 25, y: 79, w: 10, h: 7, icon: 'wave', onClick: async function () { await placeNode('agua'); } },
      { id: 'testigo', x: 65, y: 79, w: 10, h: 7, icon: 'eye', onClick: async function () { await placeNode('testigo'); } },
      { id: 'circulo', x: 22, y: 68, w: 56, h: 22, icon: 'rings', if: function () { return G.f('node_tierra') && G.f('node_agua') && G.f('node_testigo') && !G.f('anchor'); }, onClick: async function () { await runTune(); } },
      { id: 'arco', x: 12, y: 8, w: 76, h: 14, icon: 'eye', onClick: async function () { await nar('an.arco'); } }
    ],
    talk: {
      salvador: async function () {
        await hub('an.sal', [
          { id: 'q1', key: 'an.sal.q1', run: async function () { await say('salvador', 'an.sal.a1'); } },
          { id: 'q2', key: 'an.sal.q2', if: function () { return G.f('nota'); }, run: async function () { await say('salvador', 'an.sal.a2'); } },
          X()
        ]);
      },
      yo: async function () {
        await hub('an.yo', [
          { id: 'q1', key: 'an.yo.q1', run: async function () { await say('yo', 'an.yo.a1'); } },
          { id: 'q2', key: 'an.yo.q2', run: async function () { await say('yo', 'an.yo.a2'); concede(0); } },
          X()
        ]);
      }
    },
    onEnter: async function () {
      if (G.f('an_intro')) return;
      G.set('an_intro'); G.objective('obj.nodos'); G.music('threshold');
      await nar('an.n1'); await say('salvador', 'an.sal1'); await say('eliana', 'an.e1'); await say('yo', 'an.yo1'); await nar('an.n2');
    }
  };

  /* ================= Consecuencias y finales ================= */
  function epilogue(G) {
    var out = [], a = att();
    out.push(G.f('final') === 'restore' ? 'e2.ep.A' : 'e2.ep.B');
    out.push(a >= 5 ? 'e2.ep.att3' : a >= 3 ? 'e2.ep.att2' : 'e2.ep.att1');
    if (G.stat('yo') >= 2) out.push('e2.ep.yo2'); else if (G.stat('yo') === 1) out.push('e2.ep.yo1'); else out.push('e2.ep.yo0');
    if (G.f('luz_accepted')) out.push('e2.ep.luzA'); else if (G.f('luz_exposed')) out.push('e2.ep.luzE'); else if (G.f('luz_seen')) out.push('e2.ep.luzO');
    if (G.f('witness') === 'sal') out.push(G.f('sal_hurt') ? 'e2.ep.salH' : 'e2.ep.sal'); else if (G.f('witness') === 'eliana') out.push('e2.ep.wEli'); else if (G.f('witness') === 'both') out.push('e2.ep.wBoth');
    if (G.f('final') === 'restore') out.push(G.has('salida') ? 'e2.ep.exit' : 'e2.ep.noexit');
    if (G.f('nota') === 'press') out.push('e2.ep.notaP'); else if (G.f('nota') === 'keep') out.push('e2.ep.notaK'); else out.push('e2.ep.notaN');
    var sv = G.state.solved, vals = Object.keys(sv).map(function (k) { return sv[k]; });
    if (vals.some(function (v) { return v === 'assisted'; })) out.push('e2.ep.assist'); else if (vals.length >= 3 && vals.every(function (v) { return v === 'clean'; })) out.push('e2.ep.clean');
    return out;
  }

  G.registerEpisode({
    id: 'ep2', num: 2, start: 'claro', people: people, items: items,
    scenes: { claro: claro, ecos: ecos, bosque: bosque, ancla: ancla },
    endings: {
      restaurado: { code: 'A', art: IMG + 'nagano-eliana.webp', title: 'e2.end.A.title', subtitle: 'e2.end.A.subtitle', text: ['e2.end.A.t1', 'e2.end.A.t2'], hook: 'e2.end.A.hook' },
      anclado: { code: 'B', art: IMG + 'nagano-ancla.webp', title: 'e2.end.B.title', subtitle: 'e2.end.B.subtitle', text: ['e2.end.B.t1', 'e2.end.B.t2'], hook: 'e2.end.B.hook' }
    },
    epilogue: epilogue,
    puzzlesList: { triangulacion: 1, eco_falso: 1, ritual: 1, sintonia: 1 },
    meter: { key: 'attention', max: 5, label: 'ui.meter.attention' },
    titleSub: 'ui.title.sub2', endChapter: 'ui.end.chapter2', endNext: 'ui.end.next2', docTitle: 'ui.doc.title2',
    titleArt: IMG + 'nagano-eliana.webp', titleMood: 'under',
    intro: ['e2.i1', 'e2.i2', 'e2.i3', 'e2.i4', 'e2.i5']
  });
})(window.Game);
