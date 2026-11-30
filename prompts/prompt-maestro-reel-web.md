# Prompt maestro · Reel web interactivo Yas Te Explica

Copia todo lo que está bajo la línea, completa los campos entre `{{ }}` y adjunta el XML del reel.

---

Crea un reel web interactivo de Yas Te Explica a partir del XML adjunto (`{{archivo.xml}}`).

## Fuentes

1. **Brief del reel:** el XML adjunto. Es la única fuente de escenas, tiempos, narración y cifras.
2. **Marca:** repo `Xolosky/yas-te-explica-brand`. Lee `manual/manual-de-marca.md`, `tokens/brand.css` y `referencias/personaje-yas/README.md` antes de diseñar. Si el XML trae paleta o tipografía propias, manda el manual de marca.
3. **Plantilla:** `Xolosky/Sebas-AI-Ops/santiago-reel-web/`. Reutiliza su arquitectura (escenario 1080×1920, motor de escenas, contadores, barras, controles, barra de narración con Yas) y cambia solo el contenido y las ilustraciones.

## Entregable

Carpeta `{{/nombre-del-reel-web}}` en el repo `Sebas-AI-Ops`, con:
- `index.html`, `style.css`, `script.js`
- `assets/*.svg` con los personajes, iconos y gráficos de este reel, dibujados desde cero
- `assets/` con los logos oficiales y los recortes de Yas que uses

Al terminar: commit y push a la rama de trabajo, y publícalo como Artifact para verlo en claude.ai.

## Estructura

- Una sola página vertical 9:16, escenario de 1080×1920 escalado y centrado en la ventana.
- Una `<section class="scene">` por escena del XML, en orden, con `data-start`, `data-end`, `data-name`, `data-narr` (narración del XML) y `data-yas` (pose de Yas).
- La duración de cada escena sale de `tiempo_estimado`. Duración total: `{{duracion_seg}}` s.
- Barra de progreso arriba con un segmento por escena, y etiqueta `ESCENA n/N · NOMBRE`.
- Sello fijo arriba a la derecha si el reel usa UF: `UF hoy ${{valor_uf}}`.
- Controles fuera del escenario: Anterior, Play/Pausa, Siguiente, Reiniciar y reloj `m:ss / m:ss`. Teclado: flechas, Espacio y R.
- Play recorre todas las escenas solo, sin deriva de tiempo, y se detiene en la última.
- Modo grabación con `?rec&autoplay`: sin controles y escenario a escala 1.

## Marca Yas Te Explica (obligatorio)

- **Colores:** azul profundo `#142D40`, verde petróleo `#17665F`, turquesa `#85D8C9`, dorado cálido `#C9A55A`, gris claro `#F4F7FA` (fondo del escenario), blanco `#FFFFFF`.
- **Contraste:** el texto va solo en azul profundo o blanco. El dorado y el turquesa son fondo o decoración, nunca texto sobre blanco.
- **Botones:** el principal es petróleo con texto blanco. El destacado es dorado con texto azul profundo.
- **Semántica de cifras:** positivo o ganancia en petróleo, deuda o gasto en azul profundo con barras doradas. No uses rojo, verde neón ni colores fuera de la paleta.
- **Tipografía:** Montserrat 600 para títulos y 700 para ganchos y cifras grandes. Source Sans 3 400/600 para textos y etiquetas, y en itálica para el eslogan. Alternativa: Arial.
- **Mayúsculas:** títulos con mayúscula inicial. Las mayúsculas completas solo van en etiquetas cortas.
- **Separador:** una línea dorada corta bajo cada título.
- **Logos oficiales sin modificar:** horizontal a color en la escena de apertura y blanco sobre azul profundo en el cierre. No estirar, recolorear ni añadir efectos.
- **Personas y propiedades:** conservan colores naturales. La paleta se aplica a títulos, tarjetas, iconos y gráficos.
- **Iconos:** trazos simples, grosor uniforme y terminaciones suaves.
- **Cierre:** escena final con fondo azul profundo, logo blanco, retrato de Yas, botón de llamada a la acción, eslogan *Te explico antes de que decidas* y disclaimer.

## Yas en el reel

- La barra de narración es "Yas te explica": fondo azul profundo, borde dorado inferior y avatar circular de Yas con borde turquesa.
- El avatar cambia de pose según la escena. Usa recortes de `referencias/personaje-yas/yas-seis-poses.png` (saludando, explicando, señalando, pensando, brazos cruzados, presentando) y del retrato maestro `yas-master-aprobada.jpeg` para el cierre.
- No alteres su rostro, lentes, pelo, proporciones ni vestuario. Si hay que elegir, manda el retrato maestro.
- Voz de Yas: cercana, clara, tranquila, de tú. No inventes frases suyas fuera del texto del XML, salvo títulos cortos de pantalla.

## Datos

- Usa solo las cifras del XML. No inventes ni redondees.
- Formato chileno: `$145.015.500` con puntos y decimales con coma (`13,5 UF`).
- Si el reel usa UF, muestra siempre UF y $ juntos.
- Muestra los supuestos de la simulación en notas cortas dentro de la escena donde aplican, con el texto del XML (costos no incluidos, plusvalía, tasa, etc.).
- Si una cifra del XML no cuadra con la cuenta (por ejemplo UF × valor UF), úsala tal cual y avísame al final.
- Disclaimer en el cierre: `{{disclaimer, por defecto: Contenido educativo, no es asesoría financiera. Consulta con tu banco / asesor.}}`

## Animación

- Contadores de 0 al valor final (o de valor inicial a final) con easing out-cubic, sincronizados con la entrada de cada elemento.
- Barras que crecen o bajan según el dato del XML.
- Transiciones: pop-in, slide-up, zoom al número clave de la escena y un barrido suave turquesa al cambiar de escena.
- Respeta `prefers-reduced-motion`.

## Verificación

1. Graba la página con Playwright a 1080×1920 en `?rec&autoplay` y registra la hora real de entrada a cada escena. Diferencia aceptable: ±50 ms respecto del storyboard.
2. Toma una captura al final de cada escena saltando con `window.reel.goto(i)` y revísalas: nada recortado, nada encima de la barra de narración, números finales exactos.
3. Corrige y repite hasta que todo calce. Cero errores de consola.

## Al terminar, infórmame

- Link del Artifact y rama con el commit.
- Tabla de tiempos real vs. storyboard.
- Cifras del XML que no cuadran.
- Recursos de marca usados que tengan aprobación pendiente (logos, poses de Yas).
- Cualquier cosa del XML que tuviste que adaptar al manual de marca.
