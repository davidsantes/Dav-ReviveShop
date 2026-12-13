# ⚙️ Configuración y entorno

Guía de requisitos y variables comprobados en Compose y en el backend.

**Navegación:** [Índice](00-indice.md) · [Arquitectura](01-arquitectura.md) · [Operación](04-operacion.md)

## Requisitos comprobados

- Node.js 22 o superior para el runtime definido en `package.json` y `Dockerfile`.
- Docker Desktop con Compose para el procedimiento recomendado en README.
- `.env.example` sirve como plantilla de Compose. La ejecución directa requiere proporcionar las variables al proceso y una base PostgreSQL disponible; el proyecto no documenta cómo instalar esa base fuera de Docker.

## Variables

| Variable | Dónde se usa | Valor/configuración observada | Estado |
|---|---|---|---|
| `POSTGRES_PASSWORD` | `docker-compose.yml` | Compose usa una contraseña local predeterminada si no se define. Sustituirla antes de compartir el servicio. | Plantilla en `.env.example`; el valor predeterminado no es secreto. |
| `SESSION_SECRET` | Compose y `backend/server.js` | Compose pasa un valor local predeterminado; el backend también tiene fallback local. | Cambiar por una clave propia antes de compartir. |
| `DATABASE_URL` | `backend/server.js` / `pg` | Compose construye la URL para `db:5432/revive_shop`. | Inyectada por Compose; necesaria para conectar el backend a PostgreSQL. |
| `PORT` | `backend/server.js` | Compose configura `8000`; el backend usa `8000` como fallback. El host expone `127.0.0.1:8001`. | Configurada por Compose. |
| `UPLOAD_DIR` | `backend/server.js` | Compose configura `/app/uploads`, respaldado por volumen. | Configurada por Compose. |
| `OPENAI_API_KEY` | `backend/server.js` | Vacía por defecto en Compose/plantilla. Activa reconocimiento real; puede generar costes. | Opcional. |
| `OPENAI_VISION_MODEL` | `backend/server.js` | Compose y `.env.example` usan `gpt-4.1-mini` como fallback. | Opcional; solo afecta reconocimiento. |
| `NODE_ENV` | Compose y `backend/server.js` | Compose fija `production`; `Dockerfile` también define `production`. | Configurada en contenedor. |
| `FORCE_HTTPS` | `backend/server.js` | La cookie se marca `Secure` únicamente si `NODE_ENV=production` y `FORCE_HTTPS=true`. No aparece en `.env.example` ni en Compose. | [POR VERIFICAR] para una configuración fuera del Compose local. |

## Secretos

No publiques `.env` ni claves reales. `.dockerignore` ya excluye `.env`. El fallback incluido en los archivos está destinado al desarrollo local y no es adecuado para compartir el servicio en una red.
