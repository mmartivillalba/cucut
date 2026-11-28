# Cucut

Gestor interno para centros educativos (escuelas e institutos), AFA, servicios sociales, orientación/EAP y salud. Reúne en un solo sitio la información de cada alumno y el día a día del claustro.

> **Prototipo con datos ficticios.** Todo se guarda solo en el navegador de quien lo usa (localStorage). El chat del claustro y las alarmas son simulados.

## Cómo abrirlo

Ahora todo pasa por un Worker de Cloudflare (web comercial, acceso, administración y la app). En local:

```bash
npm install
npm run dev      # http://localhost:8787, con una base D1 local
```

La primera vez, `/login` pide crear la cuenta de administrador.

## Estructura

```
worker/index.js            Entrada: decide quién ve qué (/app y /admin exigen sesión)
worker/api.js              API: acceso, demos y administración (centros, usuarios)
worker/auth.js             Contraseñas (PBKDF2) y sesiones con cookie
worker/db.js               Esquema de D1 (se crea solo) y límite de intentos
public/index.html          Web comercial: qué hace, precio, pedir demo
public/login.html          Acceso con usuario y contraseña (y alta del primer administrador)
public/admin/              Panel de administración: demos, centros y usuarios
public/css/site.css        Estilos de la web, el acceso y el panel
public/app/index.html      Estructura de la app (menú, barra superior, modales)
public/app/css/styles.css             Sistema de diseño de Cucut: proporciones estilo Claude, crema y salvia (claro y oscuro)
public/app/js/datos.js                Utilidades y datos de ejemplo (alumnos, centro, chat, protocolos, iconos)
public/app/js/estado.js               Almacenamiento, búsqueda y páginas de Alumnos (listado y ficha)
public/app/js/vistas.js               Inicio (con el asistente de IA integrado), editor común y secciones del centro
public/app/js/app.js                  Chat, ayuda urgente, perfil, centro, navegación, eventos y arranque
docs/contexto-proyecto.md  Objetivo, decisiones, próximos pasos y registro de cambios
```

Los scripts se cargan en ese orden y comparten el ámbito global (sin módulos ni paso de compilación).

## Rutas

Cada página tiene su URL con `#`: `#inicio`, `#alumnos`, `#clases`, `#protocolos`, `#calendario`, `#reuniones`, `#guardias`, `#tareas`, `#claustro`, `#documentos`, `#centro`, `#comunicados`, `#perfil`.
Ficha de alumno: `#alumno-<id>` y sus pestañas `-datos`, `-nee`, `-social`, `-historial`.

## Asistente de IA

Ya no es una página aparte: la caja de Inicio hace de buscador y, si hay asistente disponible, de chat (la conversación se muestra ahí mismo, con un enlace para empezar una pregunta nueva).

El asistente usa la capacidad de los artifacts de claude.ai (`window.claude`). **Fuera de claude.ai no está disponible**: la caja de Inicio pasa a funcionar como buscador de alumnos. Para usarlo fuera habría que conectarlo a una API (por ejemplo la de Anthropic) desde un servidor propio.

## Acceso, administración y web comercial

- **Web comercial** (`/`): qué hace Cucut, precio y formulario de pedir demo. El precio está como «A consultar» en `public/index.html` hasta que se fije.
- **Acceso** (`/login`): usuario y contraseña. Contraseñas con PBKDF2 (100.000 iteraciones, el máximo de Workers), sesión de 14 días en cookie `HttpOnly`, y límite de intentos por usuario y por IP.
- **Primer administrador**: mientras no exista ningún usuario, `/login` ofrece crear la cuenta de administrador. **Hay que hacerlo nada más desplegar**, porque cualquiera que abra la página antes podría crearla.
- **Administración** (`/admin`, solo rol administrador): solicitudes de demo, centros y usuarios (alta, edición, desactivar, restablecer contraseña, eliminar).
- **Roles**: `admin` (toda la plataforma) y `centro` (pertenece a un centro). Hoy los usuarios de centro entran a `/app/`; los permisos por rol dentro de la app todavía no existen.
- **La app** (`/app/`) exige sesión y sabe quién ha entrado: el saludo y el nombre del perfil salen de la sesión.
- **Datos de la app en D1** (tablas `datos_centro` y `perfiles`): alumnos y datos del centro se comparten entre todos los usuarios del centro; el perfil es de cada persona. El Worker inyecta los datos en `/app/` (`window.CUCUT_DATOS`) y la app los guarda con `PUT /api/app/{alumnos,centro,perfil}` tras una pausa de 0,4 s. La primera vez se guardan los datos de ejemplo. Límites conocidos: gana el último que guarda (no hay fusión entre dos personas editando a la vez), no se ven los cambios de otras personas hasta recargar, y las fechas de los datos de ejemplo se fijan al sembrarlos (se renuevan con «Restaurar datos de ejemplo» en Mi perfil). El historial del asistente de IA sigue en el navegador.
- **Centro demo**: existe siempre («Institut Escola Can Cucut», el mismo de los datos de ejemplo) y no se puede eliminar. Mientras los datos de la app no estén en D1, todos los usuarios entran en él. El Worker inyecta `window.CUCUT_SESION` en `/app/` (ver `worker/index.js`) y `centroDeLaApp()` en `worker/db.js` es el único sitio que habrá que cambiar para que cada usuario entre en su propio centro.

## Despliegue (staging)

En línea en **https://cucut.martivillalba.com**, con `X-Robots-Tag: noindex, nofollow`. Coste: capa gratuita de Cloudflare Workers y D1.

El proyecto está conectado por Git en el panel de Cloudflare (Workers Builds): cada `git push` a `main` reconstruye y publica solo, sin ejecutar `wrangler deploy` a mano (mismo patrón que MiCasaCalma).

- `worker/index.js` se ejecuta en toda petición (`"run_worker_first": true` en `wrangler.jsonc`) para aplicar sesión y cabeceras. Los archivos estáticos salen de `public/`.
- **Base de datos**: D1 `cucut` (zona de Europa occidental), enlazada como `DB`. Las tablas se crean solas en la primera petición; no hay migraciones que ejecutar.
- El dominio `cucut.martivillalba.com` está conectado como **Dominio personalizado** del Worker en el panel; no se declara como `route`.
- Cuando la web comercial deba salir en buscadores, hay que quitar `noindex` de `worker/index.js` solo para las páginas públicas.

## Protección de datos

Antes de introducir datos reales hay que decidir alojamiento, permisos por rol e inicio de sesión: son datos de menores con categorías especiales según el RGPD/LOPDGDD. **No subas datos reales a este repositorio**, y menos mientras sea público. El staging de pruebas sigue con datos ficticios.

## Prototipo original (cuando se llamaba Concodo)

Versión 15 publicada como artifact en claude.ai: https://claude.ai/artifact/EgADouVnhaVE8XtNthxBzE
