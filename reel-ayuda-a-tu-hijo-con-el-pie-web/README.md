# Ayuda a tu hijo con el pie de su primer depto

Reel web interactivo, vertical 9:16 (1080×1920), 24 s, 8 escenas. Muestra cómo un aporte de 6 UF al mes durante 60 meses suma 360 UF, el 64,3% del pie de un depto de 2.800 UF en Ñuñoa. Marca Yas Te Explica.

| Campo | Valor |
| --- | --- |
| Id propuesto | `reel-ayuda-a-tu-hijo-con-el-pie-santiago-nunoa` |
| Estado | En preparación. Previsualización; sin aprobación de Sebastián ni de Yas |
| Audiencia | Padres en Santiago con hijos de 16 a 23 años que quieren ayudar sin regalar todo |
| Pregunta | ¿Cómo ayudo a mi hijo con el pie sin endeudarme yo? |
| Referencias de marca | `Xolosky/yas-te-explica-brand`, revisión `91f7e05` (rama principal, 30-11-2026) |

## Archivos

| Ruta | Contenido |
| --- | --- |
| `index.html`, `style.css`, `script.js` | Código editable (equivale a `fuente/` en la regla de Reels) |
| `assets/` | SVG dibujados desde cero (escenas, personajes, iconos), logos oficiales sin cambios y recortes de Yas |
| `preview.html` | Previsualización autocontenida, generada con `Reels/herramientas/empaquetar-preview.py` |
| `brief.xml` | Brief original, sin cambios |
| `prompt-maestro.md` | Plantilla `reel-web-interactivo` completada y decisiones registradas |

Controles: Anterior, Play/Pausa, Siguiente, Reiniciar; teclado con flechas, Espacio y R. Modo grabación sin controles: `?rec&autoplay`. Para guardarlo en el repo de marca, `Reels/<id>/` pide `fuente/` y `Old/`; aquí no se movió nada ni se hizo commit en ese repo.

## Verificación (30-11-2026)

Playwright a 1080×1920 en `?rec&autoplay`, sin grabar video. Diferencia entre la entrada real de cada escena y el storyboard, en tres corridas (máximo):

| Escena | Storyboard | Diferencia máxima |
| --- | --- | --- |
| S01 Gancho | 0 s | 0 ms |
| S02 Problema | 3 s | +19 ms |
| S03 Solución | 6 s | +18 ms |
| S04 Flujo | 9 s | +16 ms |
| S05 Tiempo pasa | 12 s | +16 ms |
| S06 Clímax | 16 s | +19 ms |
| S07 Cierre | 19 s | +18 ms |
| S08 CTA | 22 s | +16 ms |

Cero errores de consola. Montserrat y Source Sans 3 cargaron. Capturas revisadas al final de cada escena. Todas las cifras visibles están en el XML.

## Decisiones y adaptaciones al manual de marca

- **Paleta y tipografía del brief:** el XML pedía beige `#F5E9D3`, dorado `#F2C94C` y texto dorado. Se usa la paleta aprobada; el dorado queda como decoración (separadores, bordes, barra "Falta") y nunca como texto.
- **Fondo:** gris claro `#F4F7FA` en lugar del crema `#FFF8E7` pedido en la solicitud; escena final en azul profundo.
- **Mayúsculas:** títulos con mayúscula inicial; las mayúsculas completas solo en la etiqueta "ESCENA n/8".
- **Escena final:** el brief pedía degradado morado a durazno. Se reemplazó por azul profundo con brillo cálido dorado y niebla turquesa (ciudad con ventanas encendidas), sin colores fuera de la paleta.
- **Iluminación:** luz lateral desde la izquierda en todas las escenas, sombras con relleno azul profundo (nunca negro), borde luminoso en personajes e iconos.
- **Yas:** barra de narración con avatar (poses de apoyo) y retrato maestro en el cierre. Los personajes del brief (padre o madre, hijo o hija) son ilustraciones propias distintas de Yas.
- **Texto en pantalla:** los títulos reutilizan la narración del XML. Se agregaron etiquetas descriptivas cortas y las notas de supuestos del XML.

## Para revisar antes de publicar

- **Cifra del brief:** el XML da el dividendo de 30 años como 10,82 UF = $448.531, pero 10,82 × $41.439,89 = $448.380. La diferencia ($151) sale de que $448.531 corresponde a 10,8236 UF; 10,82 es redondeo. El neto ($324.211) sigue ese mismo criterio. Se usaron las cifras del XML tal cual. Hay que confirmar si se muestran así o con 10,82 UF = $448.380 y neto 7,82 UF = $324.059.
- **Tiempos de narración:** S06 y S07 tienen narraciones largas para 3 s. Hay que ajustarlas a la voz real de Yas y, si hace falta, alargar esas escenas.
- **Narración:** sin audio. Falta la grabación de la voz real de Yas.
- **Aprobaciones pendientes:** el reel completo y el uso de su personaje generado (Yas). Los dos logos usados y los recortes de las poses tienen validación individual pendiente según el índice de marca.
- **Fuentes:** Montserrat y Source Sans 3 se cargan desde Google Fonts; sin conexión se usa Arial.
- **Avisos del brief:** no es asesoría financiera; el banco revisa renta, endeudamiento, tasación y antigüedad laboral; el hijo necesita renta demostrable a los 23 años. En Chile no existe un producto "cash-out refinance"; el reel no lo menciona.

## Recursos de marca usados

| Recurso | Origen | Estado |
| --- | --- | --- |
| `logo-yas-horizontal.png` | Copia sin cambios de `logos/yas-te-explica-real-estate-logo.png` (hash verificado) | Validación individual pendiente |
| `logo-yas-blanco.png` | Copia sin cambios de `logos/white-reversed-yas-te-explica-logo.png` (hash verificado) | Validación individual pendiente |
| `yas-master.jpg` | Recorte del retrato maestro, tomado del reel `santiago-luis-nunoa` y contrastado con el original | Retrato aprobado por Yas; recorte derivado |
| `yas-*.jpg` (6 poses) | Recortes de la lámina de poses, tomados del mismo reel | Lámina de apoyo sin aprobación individual |
