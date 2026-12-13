# 🔄 Flujos principales

Resumen de los flujos principales implementados. El alcance completo y los recorridos de usuario están en [producto funcional](07-producto-funcional.md).

**Navegación:** [Índice](00-indice.md) · [Arquitectura](01-arquitectura.md) · [Referencia técnica](06-referencia-tecnica.md)

## Catálogo y contacto

El frontend consulta la API bajo `/api`. El catálogo admite búsqueda, categoría, precio máximo y orden; el backend limita la respuesta a 100 resultados. Las cuentas pueden guardar anuncios y abrir conversaciones con vendedores activos. Los mensajes se persisten en PostgreSQL y la interfaz los refresca periódicamente. El pago y la entrega se acuerdan directamente por chat.

El esquema carga ejemplos de catálogo si la base no tiene anuncios. El servidor los asocia a una cuenta inactiva, por lo que se muestran como ejemplos y no admiten contacto.

## Publicación y ayuda de imagen

El vendedor selecciona una imagen JPG, PNG o WebP. El navegador la comprime y manda los datos al backend. Con `OPENAI_API_KEY`, el backend solicita una ficha sugerida a OpenAI Responses API. La ficha se puede revisar antes de publicar. Sin clave o si no se obtiene una respuesta del proveedor, se ofrece una sugerencia local basada en el nombre del archivo, no en el análisis visual.

El esquema permite varias imágenes, pero el flujo de publicación actual guarda una foto. El backend guarda los ficheros en `UPLOAD_DIR` y registra su ruta en `listing_images`.

## Estimación de precio

La API calcula una referencia con precios de anuncios publicados de la misma categoría y de cuentas activas. Con menos de tres comparables no ofrece un rango. A partir de tres devuelve cuartiles; no ajusta por marca o condición ni usa ventas cerradas. Es una orientación del catálogo.

## Límites conocidos

La interfaz no tiene controles para editar o cerrar anuncios ni un formulario de reportes. El backend expone rutas para editar/cerrar y reportar anuncios. El documento técnico de la raíz contiene el inventario de rutas API y el modelo de datos completo.
