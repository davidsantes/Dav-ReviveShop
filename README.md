# 🛍️ Revive shop

Marketplace local de ropa y accesorios de segunda mano, en español y para España. Esta versión incluye landing, catálogo, búsqueda, cuentas, publicación de anuncios con foto, favoritos y contacto por chat.

## Arrancar en Docker

Necesitas Docker Desktop con el motor iniciado. Desde PowerShell, en la carpeta del proyecto:

```powershell
Copy-Item .env.example .env   # opcional: configura secretos locales y la clave de IA
docker compose up --build -d
```

Abre [http://127.0.0.1:8001](http://127.0.0.1:8001). La web solo escucha en loopback. PostgreSQL no publica un puerto en Windows ni en Internet. Aunque la web no se publica, las imágenes de ejemplo y algunas fuentes se cargan desde Unsplash y Google Fonts.

Para detener los contenedores: `docker compose down`. La base y las fotos permanecen guardadas. No uses `docker compose down -v` si quieres conservarlas.

## Datos y persistencia

- PostgreSQL: volumen Docker `revive-shop_postgres_data`.
- Fotos subidas: volumen Docker `revive-shop_listing_uploads`.
- Base: `revive_shop`; usuario: `revive`; servicio dentro de Compose: `db`.

Para abrir una consola SQL:

```powershell
docker compose exec db psql -U revive -d revive_shop
```

El esquema está en [`backend/schema.sql`](backend/schema.sql). Se aplica al arrancar el backend. Si la base no tiene anuncios, se cargan 18 anuncios de ejemplo. Están marcados como ejemplos, no admiten contacto y no participan en el cálculo de precios.

## Funciones implementadas

- Búsqueda por texto, categoría y precio máximo; orden por novedades y precio. La API devuelve hasta 100 resultados, sin paginación.
- Registro, inicio y cierre de sesión; publicación, favoritos y conversaciones asociados a cuentas.
- Una foto por anuncio en la interfaz actual. Se puede seleccionar JPG, PNG o WebP; en dispositivos compatibles, el selector también permite usar la cámara. La imagen se reduce en el navegador antes de subirla.
- El comprador y el vendedor conversan por chat y acuerdan allí el pago y la entrega. La web no procesa pagos ni organiza envíos.
- La interfaz no incluye todavía edición/cierre de anuncios, reportes ni herramientas de moderación. Hay rutas de API para editar/cerrar anuncios y para reportar anuncios, pero no controles visibles para esas acciones.

## Reconocimiento y precio

El reconocimiento visual real requiere `OPENAI_API_KEY` en `.env`. La clave solo la usa el backend. Si se configura, el servicio propone título, marca, categoría, talla, estado y descripción; quien publica revisa y corrige la ficha antes de confirmar. La llamada al proveedor puede generar costes.

Sin clave —o si falla el proveedor— se puede publicar manualmente. La sugerencia local se basa en el nombre del archivo, no en la imagen.

El precio orientativo calcula mediana y rango intercuartílico de anuncios publicados por cuentas activas de la misma categoría. Requiere al menos tres anuncios comparables. No ajusta por marca o estado y no utiliza precios de ventas cerradas; es una referencia del catálogo, no una tasación.

## Requisitos y ejecución

- **Docker (recomendado):** Docker Desktop con el motor iniciado. El procedimiento completo está en [operación](docs/04-operacion.md).
- **Ejecución directa:** el proyecto declara Node.js 22 o superior y el script `npm start`; requiere PostgreSQL y las variables de entorno de [configuración](docs/02-configuracion.md). El proyecto no incluye un procedimiento local separado para instalar PostgreSQL.
- **Configuración:** `.env.example` enumera las variables usadas por Compose. Copiarlo a `.env` es opcional para el arranque local, pero hay que reemplazar las claves antes de compartir el servicio.

## Documentación

Consulta el [índice maestro de documentación](docs/00-indice.md), que reúne guías, documentación funcional, prototipos, pruebas y el proyecto audiovisual.

## Límite de uso

Esta configuración es para desarrollo local, no para exponer el servicio a otras redes. Antes de compartirlo harían falta secretos propios, HTTPS, límites y protección frente a abuso, copias de seguridad y controles de privacidad y moderación.
