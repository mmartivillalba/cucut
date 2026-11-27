# Cucut

Gestor interno para centros educativos (escuelas e institutos), AFA, servicios sociales, orientación/EAP y salud. Reúne en un solo sitio la información de cada alumno y el día a día del claustro.

> **Prototipo con datos ficticios.** Todo se guarda solo en el navegador de quien lo usa (localStorage). El chat del claustro y las alarmas son simulados.

## Cómo abrirlo

No necesita instalación ni servidor: abre `index.html` en el navegador.

Si prefieres servirlo en local:

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

## Estructura

```
index.html                 Estructura de la app (menú, barra superior, modales)
css/styles.css             Sistema de diseño de Cucut: proporciones estilo Claude, crema y salvia (claro y oscuro)
js/datos.js                Utilidades y datos de ejemplo (alumnos, centro, chat, protocolos, iconos)
js/estado.js               Almacenamiento, búsqueda y páginas de Alumnos (listado y ficha)
js/vistas.js               Inicio (con el asistente de IA integrado), editor común y secciones del centro
js/app.js                  Chat, ayuda urgente, perfil, centro, navegación, eventos y arranque
docs/contexto-proyecto.md  Objetivo, decisiones, próximos pasos y registro de cambios
```

Los scripts se cargan en ese orden y comparten el ámbito global (sin módulos ni paso de compilación).

## Rutas

Cada página tiene su URL con `#`: `#inicio`, `#alumnos`, `#clases`, `#protocolos`, `#calendario`, `#reuniones`, `#guardias`, `#tareas`, `#claustro`, `#documentos`, `#centro`, `#comunicados`, `#perfil`.
Ficha de alumno: `#alumno-<id>` y sus pestañas `-datos`, `-nee`, `-social`, `-historial`.

## Asistente de IA

Ya no es una página aparte: la caja de Inicio hace de buscador y, si hay asistente disponible, de chat (la conversación se muestra ahí mismo, con un enlace para empezar una pregunta nueva).

El asistente usa la capacidad de los artifacts de claude.ai (`window.claude`). **Fuera de claude.ai no está disponible**: la caja de Inicio pasa a funcionar como buscador de alumnos. Para usarlo fuera habría que conectarlo a una API (por ejemplo la de Anthropic) desde un servidor propio.

## Despliegue de pruebas (staging)

En línea en **https://cucut.martivillalba.com**, sin usuario ni contraseña por ahora (solo se comparte el enlace directamente con quien lo prueba), con la cabecera `X-Robots-Tag: noindex, nofollow` para que no aparezca en buscadores. Coste: la capa gratuita de Cloudflare Workers.

El proyecto está conectado por Git en el panel de Cloudflare (Workers Builds): cada `git push` a `main` reconstruye y publica solo, sin necesidad de ejecutar `wrangler deploy` a mano — mismo patrón que otros proyectos del usuario (p. ej. MiCasaCalma).

- `worker/staging-auth.js` sirve los archivos estáticos y añade `noindex`/`no-store`; ya no pide usuario y contraseña.
- `wrangler.jsonc` incluye `"run_worker_first": true`: así el Worker se ejecuta en *toda* petición (necesario para que las cabeceras se apliquen siempre) — sin esto, Cloudflare serviría los archivos estáticos directamente desde el borde, sin pasar por el código.
- El dominio `cucut.martivillalba.com` está conectado como **Dominio personalizado** del Worker en el panel (Cloudflare gestiona el DNS y el certificado TLS solo); no se declara como `route` en `wrangler.jsonc`.

Si más adelante se quiere volver a proteger con usuario y contraseña (o con Cloudflare Access), es cuestión de reactivar el Basic Auth en `worker/staging-auth.js`.

## Protección de datos

Antes de introducir datos reales hay que decidir alojamiento, permisos por rol e inicio de sesión: son datos de menores con categorías especiales según el RGPD/LOPDGDD. **No subas datos reales a este repositorio**, y menos mientras sea público. El staging de pruebas sigue con datos ficticios.

## Prototipo original (cuando se llamaba Concodo)

Versión 15 publicada como artifact en claude.ai: https://claude.ai/artifact/EgADouVnhaVE8XtNthxBzE
