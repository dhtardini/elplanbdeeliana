# Cómo ampliar el juego

Todo episodio es un archivo JS que llama a `Game.registerEpisode({...})` y un archivo de textos con claves.

## 1. Nuevo episodio
1. Copia `js/episodes/ep1/` a `js/episodes/ep2/` y cambia `id: 'ep2'`.
2. En `index.html` carga `ep2/es.js` y `ep2/episode.js` y llama a `Game.boot('ep2')` (o crea `ep2.html`).
3. Las claves de guardado están en `engine.js` (`SAVE_KEY`, `END_KEY`, `CP_KEY`, con `ep1`): parametrízalas con el id del episodio al añadir el segundo.

Estructura del episodio:
```js
Game.registerEpisode({
  id, start: 'camp', people, items, scenes, endings, epilogue(G), puzzlesList, intro: ['intro.1', ...]
});
```

## 2. Personajes
En `people`: `miPersonaje: { avatar: 'assets/img/avatars/mi.webp' }`. En es.js añade `'p.miPersonaje.name'` y `'p.miPersonaje.role'`.
Para que aparezca en una escena, añade su id a `people: [...]` de la escena (o una función `people: function(G){...}` para que dependa del estado) y un manejador en `talk: { miPersonaje: async function(){...} }`.

## 3. Escenas y puntos de interacción
```js
miEscena: {
  bg: 'assets/img/escena.webp', ar: 900/1587,   // ancho/alto de la imagen
  mood: 'camp',                                  // camp | under | chamber | tension | threshold | end | silence
  people: ['salvador'],
  hotspots: [{ id:'puerta', x:50,y:56,w:22,h:20, icon:'down',        // % sobre la imagen
     if: function(G){...}, onClick: async function(G){...}, useWith:'lector', onUse: async function(G){...} }],
  talk: { salvador: async function(){...} },
  onEnter: async function(){ if (G.f('intro')) return; G.set('intro'); ... }
}
```
En es.js: `'loc.miEscena'`, `'hs.miEscena.puerta'`. Ir a otra escena: `await G.goto('otra')`.

## 4. Diálogo y decisiones
- `await G.say('salvador','clave')` · `await G.narrate('clave')`.
- Elección: `var c = await G.choose([{id:'a',key:'clave1'},{id:'b',key:'clave2',decisive:true}]);` (la opción elegida la pronuncia Eliana; `say:false` lo evita).
- Conversación en bucle: `G.hub('id',[{id,key,run,if,once,exit}])`.
- Estado: `G.set('flag')`, `G.f('flag')`, `G.inc('trust')` (trust / caution / curiosity), `G.stat('trust')`.
- Pruebas: añade a `items` (`icon`, `usable:true` si se «usa» sobre la escena); en es.js `'i.id.name'` y `'i.id.desc'`; entrégala con `G.give('id')`.
- Objetivo en pantalla: `G.objective('obj.clave')`. Efectos: `G.flash()`, `G.shake()`, `G.vision([claves])`, `G.music('mood')`, `G.sfx('pulse')`.

## 5. Enigmas
Tipos incluidos (`js/puzzles.js`): `scan` (lupa: encontrar el símbolo distinto), `bands` (ordenar anillos), `sequence` (completar secuencia numérica).
```js
var ok = await G.puzzle('sequence', { id:'secuencia', title:'pz.seq.title', desc:'pz.seq.desc', sequence:[1,1,2,3,5,8], answer:13, choices:[11,12,13,21] });
```
Devuelve `true` si se resuelve. Cada enigma tiene pista y, a los 45 s, «mostrar solución» (no bloquea a nadie). Para crear un tipo nuevo: `Game.puzzles.miTipo = function(api,cfg){ ... api.body ... api.solve() / api.fail() ... }`.

## 6. Finales
`endings: { id: { art, title, subtitle, text:[claves], hook } }` y `await G.endGame('id')`. Llama a `G.checkpoint()` antes de la decisión para permitir «Cambiar mi decisión». La pantalla final lista las consecuencias que devuelva `epilogue(G)` (array de claves).

## 7. Idiomas
El episodio 1 ya incluye `es.js` y `en.js`. Para un tercer idioma (o un episodio nuevo):
1. Copia `js/episodes/ep1/es.js` a `en.js`, cambia `'es'` por `'en'` y traduce los **valores** (no las claves).
2. Carga `js/lang/en.js` y `ep1/en.js` en `index.html` y pon `Game.config.languages = ['es','en']`. Aparece un selector en la pausa.
3. Comprobación: en consola, `Object.keys(Game.i18n.missing)` lista las claves sin traducir.

## 8. Audio
Todo es síntesis Web Audio (sin archivos). Para añadir música propia con licencia, crea un nuevo canal en `audio.js` o reproduce un `<audio>` conectado al bus de música.

## Novedades (v1.2)
- **Dificultad**: `planb_diff` (`normal`/`hard`) en localStorage; `Game.hard()` la lee. En difícil no hay botón de resolver, rondas más largas y rejillas con menos pistas.
- **Nuevos enigmas** (`js/puzzles.js`): `dial` (anillos acoplados), `echo` (secuencia de runas), `grid` (sudoku 4x4 de símbolos), `deduce` (preguntas sobre las pruebas).
- **Nuevas escenas**: corredor, muro, runas, mecanismo (`episode.js`, textos `cr.* mu.* ru.* me.*`).
- **Compartir logro** (`js/share.js`): insignia `assets/img/badge.jpg`, código `PB1-A|B-XXXX`, QR (vendor/qrcode.js) y enlace `?logro=CÓDIGO`.
- `G.vision(keys,{img})` muestra una imagen de fondo; los objetos pueden llevar `img`.
