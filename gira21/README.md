# GIRA 21 · Sebas AI Game Studio

Elige una carta. Gira. Decide hasta dónde llegar. Juego web de un jugador (3 rondas, 1–3 min), pensado para iPhone en vertical. HTML + CSS + JS sin dependencias, sin servidor de aplicación.

## Ejecutar

```bash
cd gira21
python3 -m http.server 8080      # o: npx serve .
# abrir http://localhost:8080
```

Usa módulos ES, así que hay que servirlo por HTTP (no abrir `index.html` con `file://`).
Para jugarlo desde el iPhone hay que publicar la carpeta como sitio estático (GitHub Pages, Netlify, Cloudflare Pages…); no necesita build.

## Estructura

| Archivo | Responsabilidad |
|---|---|
| `js/rules.js` | Reglas y cálculo de puntos (funciones puras) |
| `js/state.js` | Estado de la partida: fases `idle → choosing → spinning → playResult → roundEnd → gameEnd` |
| `js/main.js` | Interfaz, ruleta SVG, animaciones y efectos |
| `js/audio.js` | Sonido sintetizado (Web Audio), activado solo tras un gesto |
| `js/storage.js` | Récord y preferencia de sonido en `localStorage` (con respaldo si falla) |
| `css/styles.css` | Estilos, zonas seguras, movimiento reducido |

## Pruebas

```bash
npm test            # reglas y estado (node:test, 12 pruebas)
npm run start &     # servidor
npm run test:e2e    # Playwright/Chromium con emulación de iPhone 14 (79 comprobaciones)
```

`tests/e2e.mjs` espera Playwright instalado globalmente (ver la línea `createRequire`) y escribe capturas en `/tmp/claude-0/shots` (variable `OUT`).
Las pruebas e2e son **simulación móvil en Chromium**, no un iPhone real.
