# 📚 Índice de documentación y recursos

**Navegación:** [← README del proyecto](../README.md)

Catálogo del estado actual del repositorio. La documentación de producto y diseño está centralizada en esta carpeta; el código ejecutable y sus configuraciones permanecen en la raíz.

## Producto y aplicación

| Recurso | Estado | Descripción |
|---|---|---|
| [README de proyecto](../README.md) | Vigente | Resumen, requisitos, arranque en Docker y enlaces a documentación. |
| [01 · Arquitectura](01-arquitectura.md) | Resumen vigente | Componentes ejecutables y dependencias de ubicación. |
| [02 · Configuración](02-configuracion.md) | Vigente | Variables verificadas en Compose y backend. |
| [03 · Flujos principales](03-flujos.md) | Resumen vigente | Catálogo, publicación asistida, precio y conversación; el detalle funcional está en el documento de producto. |
| [04 · Operación](04-operacion.md) | Vigente | Arranque, persistencia y límites de exposición. |
| [05 · Plan E2E](05-pruebas-e2e.md) | Plan y registros de ejecución | Incluye una ejecución HTTP/API previa y la revisión reciente en navegador Codex, con alcance por caso. |
| [06 · Referencia técnica](06-referencia-tecnica.md) | Vigente; referencia detallada | Inventario de API, modelo de datos, autenticación y controles. |
| [07 · Producto funcional](07-producto-funcional.md) | Vigente como descripción del MVP | Recorridos de usuario, alcance y límites funcionales. |

## Diseño

| Recurso | Estado | Descripción |
|---|---|---|
| [08 · Prototipos visuales](08-prototipos.md) | Referencia; no son pantallas ejecutables | Explica cuatro propuestas y señala la opción elegida. |
| [`prototipos/`](../prototipos/) | Referencias visuales | Cinco imágenes de prototipos; conservar. |
| `preview-site/` | Prototipo/copia independiente; vigencia por confirmar | Contiene `index.html`, CSS y JavaScript propios. No forma parte de las rutas servidas por el backend actual y `.dockerignore` lo excluye. |

## Proyecto audiovisual

| Recurso | Estado | Descripción |
|---|---|---|
| [`video/revive-shop-promo/SPEC.md`](../video/revive-shop-promo/SPEC.md) | Especificación | Formato, look, tomas, movimiento y criterios de QA. |
| [`STORYLINES.md`](../video/revive-shop-promo/STORYLINES.md) | Material creativo | Alternativas de relato. |
| [`STORYBOARD.md`](../video/revive-shop-promo/STORYBOARD.md) | Guion gráfico | Estructura visual del vídeo. |
| [`REVIEW.md`](../video/revive-shop-promo/REVIEW.md) | Revisión registrada | Decisiones, procedencia de música y revisión descrita. |
| [`video/revive-shop-promo/AGENTS.md`](../video/revive-shop-promo/AGENTS.md) y [`CLAUDE.md`](../video/revive-shop-promo/CLAUDE.md) | Instrucciones locales | Reglas y comandos propios de HyperFrames para ese subproyecto. |
| [`video/revive-shop-promo/index.html`](../video/revive-shop-promo/index.html) y `compositions/` | Fuente del vídeo | Composición principal y escenas HTML enlazadas mediante rutas relativas. |
| [`video/revive-shop-promo/output/revive-shop-promo.mp4`](../video/revive-shop-promo/output/revive-shop-promo.mp4) | Salida generada existente | Render final; no borrar ni mover sin autorización. |
| `video/revive-shop-promo/.hyperframes/`, `.media/`, `assets/` y `source-capture/` | Recursos del proyecto audiovisual | Estado, capturas, medios, archivos fuente y capturas de referencia. Preservar hasta verificar necesidades de re-render. |

## Código y configuración clave

| Recurso | Estado | Descripción |
|---|---|---|
| `index.html`, `styles.css`, `app.js`, `product-data.js`, `listing-assistant.js` | Código activo | Interfaz servida desde la raíz; el servidor mapea sus nombres a URL. |
| `backend/server.js`, `backend/schema.sql` | Código activo | API Express y esquema PostgreSQL. |
| `package.json` | Configuración activa | Declara Node.js, dependencias y `npm start`. |
| `Dockerfile`, `docker-compose.yml`, `.dockerignore` | Configuración activa | Imagen web, servicios y contexto de build. Compose usa rutas relativas a la raíz. |
| `.env.example` | Plantilla vigente | Valores de desarrollo; no contiene credenciales que deban compartirse como secretos. |
| `.agents/skills/ub-mode/` | Instrucción local | Skill de trabajo del repositorio; no es parte de la aplicación desplegada. |
| [`AGENTS.md`](../AGENTS.md) | Instrucción vigente | Preferencia de entorno para pruebas locales en navegador. |

## Datos locales y exclusión

| Ruta | Estado observado | Recomendación |
|---|---|---|
| `.venv/` | Entorno Python local, 1.015 archivos | Mantener local y excluir del contexto Docker/Git según proceda. No es requisito del runtime Node declarado. |
| `.hf-npm-cache/` | Caché npm de HyperFrames, 6.060 archivos | Mantener local; excluir del contexto Docker y revisar exclusión Git. |
| `output/` | Directorio raíz vacío al auditar | No mover ni borrar; excluir contenido generado si empieza a usarse. |
| `video/revive-shop-promo/output/` | Contiene MP4 generado | Conservar; decidir aparte si se versiona o se regenera. |
| `.git/` | No encontrado | El estado de versionado no se pudo determinar. |

El `.dockerignore` actual ya excluye `.venv`, `preview-site`, `prototipos`, `*.md`, `.env` y `uploads`, entre otros. No excluye `.hf-npm-cache` ni `video`; la propuesta de migración recomienda revisarlo para evitar enviar cachés y el proyecto audiovisual al contexto Docker. No se modificó esa configuración en esta actualización.
