# El Plan B de Eliana · The Anomaly (Episodio 1)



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

## Notas
- **Idiomas**: español e inglés. Se elige automáticamente según el navegador y se puede cambiar en la pantalla de título (ES/EN) o con `?lang=en` en la URL.
- **Retratos**: Eliana, Inés, Silvia (ingeniera de campo), Tarek, Salvador y Nadir usan las imágenes de `Personajes.docx` recortadas en `assets/img/avatars/`. El custodio usa su ilustración.
- **Tarek**: sus frases proceden del capítulo 5; revisa que encajen con su carácter.
- **Final B «El límite»** es una línea alternativa (no canónica) y así se indica en pantalla. El final A es el del capítulo 4.
