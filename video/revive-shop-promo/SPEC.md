# 📋 SPEC

**GOAL:** recordar que Revive shop permite explorar una prenda de segunda mano y ofrece tres pasos concretos para poner ropa en circulación.

**OUTPUT:** HyperFrames, 1080 × 1920, 30 fps, 25 s, 750 fotogramas, H.264 MP4 con música instrumental.

**AUDIO:** «Golden Storm» de Diego Nava (Mixkit), recortada a los 25 s del vídeo, `data-volume="0.24"`, fundido de entrada de 0,8 s y salida de 1,5 s. Se conserva localmente en `.media/audio/bgm/bgm_001.mp3` con su procedencia registrada.

**LOOK:** fondo `#f5f8f7`; texto `#172b3b` y `#132e42`; acento `#087f80`; acento cálido `#f17a4b` solo en los colores ya presentes en las capturas. Inter para rótulos (familia incluida por HyperFrames), EB Garamond para la cursiva de «armario» y para la marca «r». La UI sigue siendo la captura original. Pantalla encuadrada de 860 × 1860 px, radio 44 px, sombra `0 24px 70px #173a481e`; sin grano, viñeta, filtros ni gradación.

**OBJECTS:** portada móvil real; logotipo HTML de la web; resultado real de catálogo «Cazadora vaquera oversize» (32 €, M, muy buen estado, Madrid); su ficha real; sección real de publicación; modal real de acceso a la comunidad; foto hero usada por la web.

**MOTION:** la pantalla entra a escala 1,035 y baja 34 px en 3,05 s con `power2.out`; la ficha entra en 0,56 s con `power3.out`; los pasos aparecen en tres entradas de 0,34 s, separadas por 0,70 s; marca a escala 0,72 en 0,42 s con `back.out(1.7)`; CTA en 0,42 s. Sin aleatoriedad, temporizadores ni filtros de imagen.

**SHOTS:**

- 0–105 fotogramas: portada real; el titular ya está visible en el primer fotograma; la pantalla se asienta y entrega el plano al wipe.
- 105–270: catálogo filtrado; el rótulo legible entra en 51 fotogramas; acercamiento a la foto de la cazadora para enlazar con su ficha.
- 270–390: ficha real; acercamiento lento al detalle; conserva el aviso de ejemplo y el pago/entrega por chat.
- 390–570: sección real «Cómo funciona»; los tres pasos llegan en orden; el acceso real a la comunidad ocupa los últimos 46 fotogramas.
- 570–750: foto de portada, lockup centrado, mensaje y CTA; CTA completo a más tardar en el fotograma 636 y sostenido hasta el final.

**BANNED:** fondo oscuro o neón; partículas; gradientes morados/azules; vidrio; numeración o botones decorativos añadidos; mockup de móvil 3D; paneles de pago; afirmaciones de compra o publicación completadas; foto genérica que no esté en el proyecto; texto ilegible fuera de la zona segura; repetición de fades en todos los planos.

**QA:** revisar fotogramas 0, 105, 270, 390, 525, 570 y 749; contacto de cortes en ±0,2 s; el catálogo debe mostrar solo la cazadora filtrada; la ficha debe mostrar 32 € y «ejemplo»; la publicación debe mostrar los tres pasos y el acceso real; CTA legible al final; comprobar 1080 × 1920, 30 fps, 25 s y la pista de audio estéreo con fundidos, recortada a la duración.
