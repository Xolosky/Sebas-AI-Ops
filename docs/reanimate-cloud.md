# reanimate en modo cloud

Skill `reanimate` (NiazMorshed2007/reanimate) incluido en `.claude/skills/reanimate/`, así está disponible en cualquier sesión cloud del repo sin instalar nada global.

## Cambios respecto al original
- `scripts/lib.ts`: `chromiumOptions()` usa el Chromium preinstalado (`/opt/pw-browsers/chromium` o `REANIMATE_CHROMIUM`) y `--no-sandbox` como root; `ffmpegPath()` cae al ffmpeg del sistema (o `REANIMATE_FFMPEG`).
- `capture.ts` / `sheet.ts`: lanzan Chromium con esas opciones.
- `scripts/package.json`: Playwright fijado a `1.63.0` (coincide con el ffmpeg/Chromium del contenedor; 1.64.1 pedía un ffmpeg que no existe).
- `scripts/setup.sh`: detecta cloud, no descarga navegadores, instala bun si falta.
- `.claude/settings.json`: hook SessionStart que ejecuta el setup (silencioso, idempotente).

## Uso
Pide en la sesión: "clona esta animación de <URL>". Los artefactos van a `.reanimate/<nombre>/` (ignorado por git).
Referencias que requieran login o YouTube/Loom: sube una grabación de pantalla.
