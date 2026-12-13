# 🎞️ REVIEW

## Decisiones creativas

El montaje sigue una sola prenda —la «Cazadora vaquera oversize»— desde el catálogo filtrado hasta su ficha y después pasa a los tres pasos reales para publicar. La portada, paleta y capturas proceden de Revive shop. El cierre usa el logotipo HTML de la web y el CTA «Explorar prendas». No se presenta como completada una compra ni una publicación: la ficha identifica el anuncio como ejemplo y la escena de venta termina en el acceso real a la comunidad.

No se construyeron las alternativas «Publicar empieza con una foto» como relato principal ni «Encuentra algo único» como vídeo centrado casi por completo en catálogo. Se eligió «Una prenda, otra historia» para conectar exploración y circulación de ropa.

## Música

«Golden Storm» de Diego Nava, descargada desde [Mixkit](https://mixkit.co/free-stock-music/edm/) bajo su [Stock Music Free License](https://mixkit.co/license/#musicFree). La licencia permite vídeos sociales y anuncios online gratis; excluye TV/radio, videojuegos y distribución en CD/DVD. No exige atribución. El MP3 y su procedencia están registrados en `.media/manifest.jsonl`.

## Medición y revisión visual

- HyperFrames `check --json`: 0 errores; 0 avisos de lint, runtime, layout y contraste; contraste 10/10. Se revisaron beats, cortes y hoja de teléfono con `snapshot --review`, además del corte interno de venta.
- MP4 final con FFprobe: H.264 + AAC estéreo, 1080 × 1920, 30 fps, 750 fotogramas, 25,000 s, 7 534 598 bytes; audio a 48 kHz.
- HyperFrames `audio --json`: pista de 25 s, −24 LUFS integrados, −22,1 LUFS short-term máximo, pico de muestra −12,1 dBFS y pico verdadero −12 dBTP; 0 muestras con clipping y sin tramos de silencio. La pista se midió, pero no se escuchó. El MP4 fue inspeccionado visualmente con fotogramas extraídos de 1,75 s, 6,25 s, 16 s, 18 s y 22 s.

## Observación y límite

La captura de catálogo es la escena más limitada: la web solo ofrecía una prenda de ejemplo en el catálogo filtrado. El rótulo lateral aporta su nombre y datos sin tapar la interfaz; con más tiempo, una captura del catálogo con prendas reales distintas permitiría enseñar más variedad.

## Aviso y límite

El primer render se entregó en silencio porque no había una pista en el proyecto. Esta revisión incorpora música de Mixkit y conserva el MP3 con su registro de procedencia para que el proyecto pueda volver a renderizarse sin acceso a red.
