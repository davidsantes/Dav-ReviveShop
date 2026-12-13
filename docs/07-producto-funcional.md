# 🛍️ Producto y alcance funcional — Revive shop

Describe el comportamiento implementado, los recorridos de comprador y vendedor y los límites del MVP.

**Navegación:** [Índice](00-indice.md) · [Flujos principales](03-flujos.md) · [Prototipos visuales](08-prototipos.md)

Este documento describe el comportamiento implementado. Las funciones todavía no disponibles se indican al final como trabajo futuro.

## Producto y público

**Revive shop** es un marketplace local de ropa y accesorios de segunda mano, en español y para España. Compradores y vendedores consultan anuncios y se ponen en contacto por chat. El pago y la entrega se acuerdan entre las personas; la web no los gestiona.

## Recorrido del comprador

1. Entra en la landing y explora el catálogo.
2. Busca por texto, filtra por categoría o precio máximo y ordena por novedades o precio.
3. Abre una ficha con la foto, el título, la marca si se indicó, categoría, talla, estado, precio, descripción, ciudad y vendedor.
4. Puede guardar un anuncio en favoritos tras iniciar sesión.
5. Si el anuncio pertenece a una cuenta activa, inicia una conversación con el vendedor. Los mensajes quedan guardados y aparecen en la bandeja de ambas cuentas.
6. Acuerda por chat cómo realizar el pago y la entrega.

Los 18 artículos iniciales son ejemplos de catálogo. Se muestran como tales, no tienen una persona vendedora conectada y no permiten iniciar una conversación.

## Recorrido del vendedor

1. Crea una cuenta con correo, nombre de usuario, nombre público, ciudad y contraseña, o inicia sesión.
2. Pulsa **Vender una prenda** y elige una foto JPG, PNG o WebP; en dispositivos compatibles puede abrir la cámara.
3. La aplicación reduce la foto y presenta una ficha editable.
4. Con `OPENAI_API_KEY`, el backend puede sugerir título, marca, categoría, talla, estado y descripción a partir de la imagen. La persona revisa cada campo.
5. Sin clave de IA o si falla el proveedor, se ofrece una sugerencia local basada en el nombre del archivo. La imagen no se analiza visualmente en ese modo.
6. La persona completa o corrige la ficha, establece el precio y publica el anuncio.
7. El anuncio aparece en el catálogo y su titular puede recibir mensajes por la bandeja de entrada.

La interfaz actual permite una foto por anuncio. No tiene una pantalla separada de previsualización, aunque la persona ve la foto y revisa la ficha antes de publicar.

## Catálogo y categorías

Las categorías disponibles son Ropa, Abrigos, Camisetas, Pantalones, Vestidos, Calzado, Bolsos y Accesorios. La búsqueda contempla título, marca, descripción, talla y ciudad. Los filtros visibles son categoría y precio máximo. Se puede ordenar por novedades o precio ascendente/descendente. La API limita la respuesta a 100 anuncios y aún no ofrece paginación.

## Orientación de precio

Se calcula con anuncios publicados por cuentas activas de la misma categoría. Con menos de tres comparables, la aplicación explica que no hay datos suficientes y pide introducir el precio manualmente. A partir de tres muestra el rango intercuartílico y la mediana. No usa marca, estado ni precios de ventas cerradas; el resultado es orientativo y no garantiza un precio de mercado.

## Cuenta, favoritos y conversación

El registro e inicio de sesión son necesarios para publicar, guardar favoritos o iniciar/enviar mensajes. Los anuncios, favoritos, cuentas y conversaciones se comparten mediante PostgreSQL. El chat refresca los mensajes periódicamente; no usa conexión en tiempo real.

## Límites actuales y trabajo futuro

- No hay pagos integrados, gestión de envíos, ofertas, valoraciones, perfiles editables ni recuperación de contraseña.
- La interfaz no permite editar o cerrar un anuncio publicado. El backend sí expone rutas autenticadas para editarlo o marcarlo como eliminado.
- No hay controles de reporte ni panel de moderación en la interfaz. Existe una ruta de API para reportar anuncios; el esquema de datos también contempla reportes asociados a mensajes, pero esa función no está conectada al flujo actual.
- No se admiten varias fotos, reordenación de imágenes ni eliminación selectiva desde el formulario.
- El precio no incorpora datos externos ni transacciones cerradas.
- Sin `OPENAI_API_KEY`, el reconocimiento visual no está activo y la sugerencia depende del nombre del archivo.
- No hay analítica de producto implementada. Las métricas de conversión, tiempo de publicación y correcciones de IA son propuestas para una fase futura.

## Decisión de diseño

La interfaz implementa el **diseño 3: transparencia y estimación**, con ficha editable, explicación de comparables y marca **Revive shop**.
