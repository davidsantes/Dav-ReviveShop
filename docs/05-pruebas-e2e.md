# 🧪 Plan de pruebas E2E — Revive shop

Plan reutilizable y registro de resultados. E2E significa «end to end».

**Navegación:** [Índice](00-indice.md) · [Operación](04-operacion.md) · [Arquitectura](01-arquitectura.md)

Plan reutilizable para comprobar la aplicación completa en un entorno local. Las pruebas recorren la web, la API, PostgreSQL y la carga de imágenes. No necesitan una clave de OpenAI; el reconocimiento visual es opcional.

## Datos de ejecución

- Fecha/hora: 2026-12-13 (hora local; registro HTTP/API previo y revisión de navegador Codex descritos abajo)
- Commit o versión: no disponible (carpeta sin metadatos Git)
- Docker Desktop / motor: Docker Compose; imágenes construidas y servicios activos
- Resultado: el registro previo aprobó 11/11 escenarios mediante HTTP/API. La revisión posterior en navegador Codex comprobó los flujos E2E-01 a E2E-09; E2E-10 quedó parcial y E2E-11 no se repitió.
- Ejecutado por: Codex

## Requisitos y preparación

- Windows con PowerShell y Docker Desktop con el motor Linux iniciado.
- Navegador moderno; servicio local en `http://127.0.0.1:8001`.
- Ejecutar desde la raíz del proyecto.
- Para el flujo de conversación hacen falta dos cuentas de prueba y un anuncio publicado por la primera.
- Usar correos y nombres de usuario únicos para cada ejecución. Guardar las credenciales de prueba de forma local; no usar cuentas reales.
- No ejecutar `docker compose down -v`: elimina los volúmenes de base de datos e imágenes.

## Arranque y comprobación de disponibilidad

En PowerShell:

```powershell
docker compose up --build -d
docker compose ps
```

Esperar a que `db` figure como `healthy` y `web` como `running`. Después comprobar la salud de API y base de datos:

```powershell
$health = Invoke-RestMethod http://127.0.0.1:8001/api/health
$health | ConvertTo-Json
```

**Aceptación:** la respuesta contiene `status: ok` y `database: connected`; ambos servicios están activos. Si no se alcanza en 60 segundos, revisar `docker compose logs --tail 100 web db` y detener la ejecución como bloqueada.

## Casos de prueba

Marcar cada caso `APROBADO`, `FALLIDO` o `BLOQUEADO`; anotar el resultado observado y cualquier ID creado.

| ID | Caso y pasos | Resultado esperado |
|---|---|---|
| E2E-01 | Abrir la portada y recargarla; comprobar también CSS y JavaScript desde el navegador. | Carga sin error; se muestran navegación, catálogo y anuncios. |
| E2E-02 | Consultar `GET /api/listings`; abrir un anuncio de ejemplo. | La API devuelve anuncios; el detalle muestra título, precio, categoría y vendedor. Los ejemplos no ofrecen contacto. |
| E2E-03 | Buscar un término existente; filtrar por categoría y precio máximo; ordenar por precio ascendente y descendente. | Cada filtro modifica los resultados correctamente; el orden de precios corresponde a lo seleccionado. |
| E2E-04 | Abrir registro e intentar enviar datos inválidos (correo incorrecto o contraseña menor de 10 caracteres). | El formulario informa del error y no crea una sesión. |
| E2E-05 | Registrar la cuenta de prueba A con correo y usuario únicos. | Se crea la cuenta y la sesión queda iniciada; `GET /api/auth/me` devuelve la cuenta. |
| E2E-06 | Desde la sesión A, publicar un artículo válido con una imagen JPG, PNG o WebP. | Se confirma la publicación; aparece en catálogo y perfil; la imagen subida carga desde `/uploads/...`. |
| E2E-07 | Añadir a favoritos el anuncio recién creado y consultar favoritos. Volver a pulsar para quitarlo. | El anuncio aparece y desaparece de favoritos según la acción; la acción requiere sesión. |
| E2E-08 | Cerrar sesión A e iniciar sesión con la cuenta de prueba B, también única. Abrir el anuncio publicado por A e iniciar contacto. | Se inicia una conversación entre B y A; un usuario anónimo no puede iniciar contacto. |
| E2E-09 | Enviar un mensaje desde B; volver a la sesión A y responder desde la bandeja. | Ambos mensajes aparecen en la conversación con el remitente correcto. |
| E2E-10 | Cerrar sesión, navegar a favoritos, publicación y bandeja; probar además una llamada API protegida sin cookie. | La aplicación solicita iniciar sesión y la API responde `401` para la operación protegida. |
| E2E-11 | Reiniciar los servicios con `docker compose restart`; esperar salud y abrir de nuevo el anuncio y la conversación. | La API vuelve a estar saludable y las cuentas, anuncios, imágenes y mensajes persisten. |

## Cierre

Tras anotar los resultados, conservar la instancia local si se necesita inspeccionar los datos. Para detener los servicios sin borrar datos:

```powershell
docker compose down
```

No borrar volúmenes ni datos de prueba sin revisar primero si se quieren conservar. Si se limpia la base manualmente, eliminar solo las cuentas de prueba de esta ejecución.

## Informe de ejecución previo (HTTP/API)

| ID | Estado | Evidencia / observación |
|---|---|---|
| E2E-01 | APROBADO (HTTP) | `GET /`, CSS y scripts principales respondieron HTTP 200 en el registro previo. La revisión visual posterior está en el informe de navegador Codex. |
| E2E-02 | APROBADO (API) | Catálogo inicial: 18 anuncios; detalle de anuncio de prueba accesible. |
| E2E-03 | APROBADO (API) | Búsqueda, categoría Abrigos, máximo 40 €; orden ascendente 32, 37, 48, 55 € y descendente inverso. |
| E2E-04 | APROBADO (API) | Registro con correo/contraseña inválidos rechazado con HTTP 400. La presentación visual del mensaje queda pendiente. |
| E2E-05 | APROBADO (API) | Dos cuentas de prueba registradas; `/api/auth/me` devolvió el usuario esperado. |
| E2E-06 | APROBADO (API) | Anuncio de prueba ID 20 creado y su JPG servida con HTTP 200. |
| E2E-07 | APROBADO (API) | Favorito añadido, comprobado en la lista y retirado. |
| E2E-08 | APROBADO (API) | Conversación ID 2 iniciada; solicitud anónima de contacto rechazada con HTTP 401. |
| E2E-09 | APROBADO (API) | Dos mensajes enviados en ambas direcciones y recuperados correctamente. |
| E2E-10 | APROBADO (API) | En el registro previo, la ruta protegida de favoritos rechazó sesión anónima con HTTP 401 y el cierre invalidó la sesión. La navegación visual se documenta en el informe posterior. |
| E2E-11 | APROBADO | Tras reiniciar ambos servicios, API y PostgreSQL volvieron a estar saludables; el anuncio ID 20 y los dos mensajes persistieron. |

**Resumen:** 11/11 escenarios aprobados a nivel HTTP/API; 0 fallidos; inspección visual del navegador pendiente.  
**Incidencias:** no se detectaron fallos funcionales en los flujos comprobados. Se dejaron datos de prueba en los volúmenes locales para que puedan inspeccionarse: cuentas `e2ea_3464909de8` y `e2eb_3464909de8`, anuncio ID 20 y conversación ID 2. No borrar los volúmenes para retirarlos; limpiar únicamente esas cuentas y sus datos asociados si se desea una base sin datos de prueba.

## Informe de navegador Codex (2026-12-13)

Prueba realizada en `http://127.0.0.1:8001/`. La portada, CSS y JavaScript cargaron; no se observaron errores de consola. El reconocimiento por IA estaba desactivado, así que el anuncio se completó manualmente. Se usaron dos cuentas y datos sintéticos; se conservaron en los volúmenes locales.

| ID | Estado | Evidencia / observación |
|---|---|---|
| E2E-01 | APROBADO | Portada y recursos CSS/JS visibles en el navegador; recarga correcta y consola sin errores. |
| E2E-02 | APROBADO | Se abrió el detalle de «Cazadora vaquera oversize» (32 €, Abrigos); se identificó como ejemplo y sin contacto. |
| E2E-03 | APROBADO | Búsqueda «Cazadora», categoría Abrigos y máximo 40 €. Con consulta vacía quedaron dos resultados; orden ascendente 32 €, 37 € y descendente 37 €, 32 €. |
| E2E-04 | APROBADO | Registro con correo inválido rechazado por el formulario; no inició sesión. |
| E2E-05 | APROBADO | Dos cuentas de prueba creadas e iniciadas desde la interfaz: `codexe2e20261213` y `codexe2e20261213b`. |
| E2E-06 | APROBADO | Anuncio ID 21 creado desde la interfaz. Se subió un PNG de prototipo; la aplicación lo redujo y sirvió como JPEG de 1200 px. |
| E2E-07 | APROBADO | El anuncio apareció en favoritos y desapareció al quitarlo; el contador volvió a 0. |
| E2E-08 | APROBADO | Cuenta B inició contacto con el anuncio de A; conversación ID 3 asociada al anuncio ID 21. |
| E2E-09 | APROBADO | El mensaje del comprador y la respuesta del vendedor aparecieron en el chat y en la bandeja. |
| E2E-10 | APROBADO PARCIAL | Favoritos y publicación solicitaron iniciar sesión. La bandeja no está visible sin sesión; la ruta `/api/conversations` devolvió `AUTH_REQUIRED`. |
| E2E-11 | NO EJECUTADO | Se detuvo la prueba antes del reinicio de contenedores; no se comprobó persistencia posterior a reinicio en esta sesión. |

**Datos de esta revisión:** cuentas sintéticas `codexe2e20261213` y `codexe2e20261213b`, anuncio ID 21 y conversación ID 3. Permanecen guardados localmente para inspección; no se borraron datos ni volúmenes.
