# El Plan B de Eliana · The Anomaly (Episodio 1)

Aventura narrativa interactiva (HTML + CSS + JavaScript puro, sin frameworks ni backend) basada en los capítulos 1–4 de la novela.
Duración aproximada: 10–15 minutos · 5 escenas · 10 pruebas · 3 enigmas · 2 finales · guardado automático en el navegador.



## Estructura
```
index.html              Estructura de pantallas y carga de scripts + enlaces (Game.config.links)
css/game.css            Estilo visual y responsive
js/engine.js            Motor: escenas, diálogos, decisiones, pruebas, guardado, finales
js/audio.js             Audio sintetizado (sin derechos): música, efectos, voz opcional
js/puzzles.js           Tipos de enigma reutilizables (scan, bands, sequence)
js/lang/es.js, en.js    Textos de la interfaz (ES/EN)
js/episodes/ep1/        Episodio 1: episode.js (lógica), es.js y en.js (textos)
assets/img/             Ilustraciones del libro, avatares, QR
docs/EXTENDING.md       Cómo añadir episodios, personajes, diálogos, enigmas e idiomas
```

## Controles
Clic/toque en puntos luminosos · Espacio/Intro avanza diálogo · 1-4 elige respuesta · I pruebas · H pistas · Esc pausa.
