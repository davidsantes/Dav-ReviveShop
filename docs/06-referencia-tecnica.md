# 🛠️ Referencia técnica — Revive shop

Detalle de API, modelo de datos, autenticación y límites de implementación. La vista resumida está en [arquitectura](01-arquitectura.md); la operación local, en [operación](04-operacion.md).

**Navegación:** [Índice](00-indice.md) · [Arquitectura](01-arquitectura.md) · [Configuración](02-configuracion.md) · [Flujos](03-flujos.md)

Este documento refleja la implementación actual del MVP local y separa sus límites de las posibles ampliaciones.

## Arquitectura ejecutable

- **Interfaz:** HTML, CSS y JavaScript nativo, servido por Express. No usa React, Next.js ni otro framework de frontend.
- **Servidor:** Node.js 22, Express 5 y API REST en `backend/server.js`.
- **Base de datos:** PostgreSQL 17 en Docker Compose. La base no publica un puerto en Windows; el servicio web se enlaza a `127.0.0.1:8001`.
- **Recursos visuales:** las fotos de ejemplo vienen de Unsplash y algunas fuentes se cargan desde Google Fonts. La web no se publica, pero el navegador solicita esos recursos remotos.
- **Fotos:** la interfaz acepta una foto por anuncio en JPG, PNG o WebP. El navegador la reduce a un máximo de 1200 px y la envía como JPEG. El servidor comprueba formato y tamaño (máximo 5 MB tras la reducción), guarda el archivo en `listing_uploads` y registra su ruta en PostgreSQL.
- **Persistencia:** volumen `revive-shop_postgres_data` para PostgreSQL y `revive-shop_listing_uploads` para las imágenes. Reiniciar los contenedores conserva ambos volúmenes.

`docker-compose.yml` crea los servicios `web` y `db` en una red propia de Compose y espera a que PostgreSQL esté saludable. Al arrancar, el backend aplica `backend/schema.sql`; si no hay anuncios, agrega 18 ejemplos no contactables. Los ejemplos no cuentan como comparables para precio.

## Reconocimiento de imágenes

`POST /api/assist/analyze` valida una imagen y, si está definida `OPENAI_API_KEY`, la envía desde el servidor a OpenAI Responses API para recibir una ficha estructurada en español: título, marca, categoría, talla, estado y descripción. El navegador no recibe la clave. La ficha sugerida se puede editar y no se publica sin acción del vendedor.

La IA es opcional y sus llamadas pueden tener coste. Sin clave o si el proveedor falla, la publicación sigue disponible: el navegador propone datos básicos a partir del nombre del archivo. Ese mecanismo alternativo no analiza el contenido visual.

## Estimación de precio

`GET /api/price-estimate?category=...` consulta anuncios publicados de cuentas activas en la misma categoría. Con menos de tres no devuelve un rango. A partir de tres calcula percentiles 25, 50 y 75; la interfaz presenta el rango intercuartílico y la mediana. No filtra por marca ni estado, no consulta ventas cerradas ni usa fuentes externas.

## Modelo de datos

El esquema está en [`backend/schema.sql`](../backend/schema.sql):

- `users`: correo, usuario, hash de contraseña, nombre público, ciudad y estado de cuenta.
- `listings`: propietario, descripción del artículo, categoría, condición, talla, precio EUR, estado y fechas.
- `listing_images`: ruta y orden de las imágenes. El esquema permite varias, pero el flujo de publicación actual guarda una.
- `favorites`: relación usuario-anuncio.
- `conversations` y `messages`: conversaciones entre comprador y vendedor, mensajes, fechas y estado de lectura.
- `moderation_reports`: reportes con destino a anuncio o mensaje según el esquema. La ruta actual de reportes solo acepta anuncios y no está conectada a un botón de la interfaz.

Los identificadores son `BIGINT` y la API los serializa como texto para JavaScript. Las consultas usan parámetros; la base restringe categorías, estados, importes y relaciones.

## API disponible

| Método | Ruta | Uso actual |
|---|---|---|
| `GET` | `/api/health` | Estado de la API y conexión a PostgreSQL |
| `POST` | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Registro, acceso y cierre de sesión |
| `GET` | `/api/auth/me` | Consultar la sesión actual |
| `GET` | `/api/listings` | Catálogo: texto, categoría, precio máximo, orden; máximo 100 resultados |
| `GET` | `/api/listings/:id` | Detalle de anuncio publicado |
| `POST` | `/api/listings` | Publicar anuncio con una imagen |
| `PATCH`, `DELETE` | `/api/listings/:id` | Editar o marcar como eliminado (API, sin controles en la interfaz) |
| `GET` | `/api/me/listings`, `/api/favorites` | Anuncios propios y favoritos (API) |
| `POST` | `/api/listings/:id/favorite` | Alternar favorito |
| `POST` | `/api/listings/:id/conversations` | Iniciar conversación con vendedor activo |
| `GET` | `/api/conversations`, `/api/conversations/:id/messages` | Bandeja e historial de mensajes |
| `POST` | `/api/conversations/:id/messages` | Enviar mensaje |
| `POST` | `/api/assist/analyze` | Sugerir una ficha a partir de una imagen |
| `POST` | `/api/reports` | Registrar un reporte de anuncio (API sin formulario visible) |

La interfaz implementa registro, acceso, catálogo, publicación, favoritos, bandeja y chat. No implementa edición/cierre de anuncios ni reportes. La bandeja refresca mensajes cada cuatro segundos; no usa WebSockets.

## Autenticación y controles

- Contraseñas derivadas mediante scrypt; el registro exige un mínimo de 10 caracteres.
- Sesión firmada con HMAC en cookie `HttpOnly`, `SameSite=Lax`, con expiración de 14 días.
- Las rutas de publicación, favorito y conversación verifican sesión y permisos en el servidor.
- La carga limita el archivo original a 10 MB en navegador y la imagen procesada a 5 MB en servidor; el backend comprueba las firmas básicas de JPEG, PNG y WebP.
- Se aplican límites de campos, consultas SQL parametrizadas y encabezados básicos, incluida Content Security Policy.

## Operación local

```powershell
docker compose up --build -d
docker compose ps
docker compose logs -f web
docker compose exec db psql -U revive -d revive_shop
docker compose down
```

No añadir `-v` a `docker compose down` salvo que se quiera borrar también la base y las fotos. El despliegue actual es local; no está preparado para exponerse a Internet. Para ello se necesitarían HTTPS, secretos únicos, límites y protección contra abuso, copias de seguridad, retención y borrado, moderación operativa y revisión de privacidad.
