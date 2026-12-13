# 🏗️ Arquitectura actual

Resumen del sistema ejecutable y de sus dependencias de ubicación. Para endpoints, datos y controles, consulta la [referencia técnica](06-referencia-tecnica.md).

**Navegación:** [Índice](00-indice.md) · [Configuración](02-configuracion.md) · [Flujos](03-flujos.md) · [Operación](04-operacion.md)

## Componentes

- **Frontend:** HTML, CSS y JavaScript nativo en la raíz: `index.html`, `styles.css`, `app.js`, `product-data.js` y `listing-assistant.js`.
- **Servidor/API:** Node.js 22, Express 5 y PostgreSQL (`backend/server.js`, `backend/schema.sql`). El `package.json` raíz declara `npm start` como `node backend/server.js`.
- **Contenedores:** `docker-compose.yml` inicia `web` y `db`; el puerto del host se enlaza a `127.0.0.1:8001`. PostgreSQL queda en la red de Compose sin puerto de host publicado.
- **Persistencia:** volúmenes Compose para PostgreSQL y para las imágenes subidas.
- **Reconocimiento de imagen:** opcional; el backend llama a OpenAI Responses API cuando está configurada `OPENAI_API_KEY`. Sin clave, la interfaz permite completar manualmente y la ayuda local usa el nombre del archivo.

## Dependencias de ubicación

Los siguientes enlaces dependen de la estructura actual y se deben actualizar conjuntamente antes de mover archivos:

1. `Dockerfile` copia `package.json` y luego el contexto completo al directorio `/app`.
2. `docker-compose.yml` monta `./backend/schema.sql` en el contenedor PostgreSQL.
3. `backend/server.js` importa `../product-data.js`, lee `schema.sql` junto al servidor y sirve explícitamente `index.html`, `styles.css`, `app.js`, `product-data.js` y `listing-assistant.js` desde la raíz.
4. `app.js` importa `./product-data.js` y `./listing-assistant.js`; `index.html` referencia `styles.css` y `app.js` mediante rutas relativas.
5. `backend/server.js` obtiene la raíz del proyecto desde la ubicación de `backend/`; mover el backend cambia esa resolución.
6. El proyecto audiovisual usa rutas locales relativas desde `video/revive-shop-promo/index.html`, incluidas `compositions/...` y `.media/audio/...`.

`preview-site/` contiene otra interfaz con nombres coincidentes, pero referencias locales a sus propios archivos. La aplicación Compose no la sirve; `.dockerignore` la excluye.

## Árbol funcional observado

```text
.
├── index.html, styles.css, app.js, product-data.js, listing-assistant.js
├── backend/                 API y esquema SQL
├── docs/                    índice, guías y documentación funcional/técnica
├── preview-site/            copia/prototipo independiente
├── prototipos/              imágenes de referencia
├── video/revive-shop-promo/ proyecto HyperFrames y salida MP4
└── README.md                resumen y entrada a la documentación
```

Los documentos funcional, técnico y de prototipos están centralizados en `docs/`. El código ejecutable y sus configuraciones permanecen en la raíz para conservar las rutas que usa Docker y el backend.
