# 🚀 Operación

Procedimiento de ejecución local y descripción de persistencia. Los escenarios y resultados de pruebas están en el [plan E2E](05-pruebas-e2e.md).

**Navegación:** [Índice](00-indice.md) · [Configuración](02-configuracion.md) · [Plan E2E](05-pruebas-e2e.md)

## Arranque Docker documentado

Desde la raíz, con Docker Desktop en marcha:

```powershell
Copy-Item .env.example .env
docker compose up --build -d
```

El README existente indica que copiar `.env.example` es opcional para desarrollo local. La web se enlaza a `http://127.0.0.1:8001`. La configuración de Compose espera a que PostgreSQL esté saludable antes de iniciar `web`.

Comandos recogidos por la documentación existente:

```powershell
docker compose ps
docker compose logs -f web
docker compose exec db psql -U revive -d revive_shop
docker compose down
```

No ejecutar `docker compose down -v` si se quieren conservar los volúmenes de datos e imágenes.

## Persistencia y alcance

- `postgres_data` guarda la base de datos.
- `listing_uploads` guarda las imágenes subidas.
- El puerto publicado se limita a loopback (`127.0.0.1`); la configuración actual está destinada a desarrollo local, no a exposición pública.
- Antes de compartir el servicio se necesitan secretos propios y una revisión de despliegue, HTTPS, protección frente a abuso, copias de seguridad y privacidad, como indica el README y el documento técnico.

## Pruebas

[05-pruebas-e2e.md](05-pruebas-e2e.md) contiene requisitos, preparación, pasos y criterios para portada, catálogo, cuentas, publicación, favoritos, conversación y persistencia. Incluye una ejecución previa de 11 escenarios HTTP/API y una revisión posterior en navegador Codex: E2E-01 a E2E-09 aprobados, E2E-10 parcial y E2E-11 no ejecutado.

No se ejecutaron pruebas como parte de esta actualización documental.
