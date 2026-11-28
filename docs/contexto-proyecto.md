# Cucut — Contexto del proyecto

_Antes se llamaba Concodo._

_Última actualización: 28 de noviembre de 2026 (noche)_

## Norma de trabajo
**Cada vez que se haga una mejora, cambio o aportación al proyecto, Claude debe actualizar este documento automáticamente**, sin esperar a que se lo pidan: estado actual, decisiones tomadas, próximos pasos y una entrada en el registro de cambios al final.

## Objetivo
Crear un gestor centralizado donde se reúna toda la información importante de cada alumno/usuario y del día a día del claustro, compartida entre los distintos agentes que intervienen: centro educativo (escuelas e institutos), AFA, servicios sociales, orientación/EAP, salud, etc.

## Problema que resuelve
- Cada vez hay más diversidad educativa, casuísticas y problemáticas por alumno, y es muy difícil recordar todas las historias.
- Actualmente la información está en Google Drive: es lento y hay que rebuscar entre documentos.
- La comunicación del claustro se hace por WhatsApp, que es privado y personal; muchos docentes no están de acuerdo en usarlo.
- Se necesita llegar a la información de forma rápida y fácil: escribir el nombre de un alumno y acceder a todo, tener a mano clases, reuniones y demás gestiones, y poder pedir ayuda urgente al resto del equipo.

## Usuaria principal
- **Amanda** gestiona la información. Tiene su propia página **Mi perfil**.

## Arquitectura de la aplicación (estilo SaaS estándar)
- **Menú lateral izquierdo** con iconos, plegable; cajón en móvil.
  - **General**: Inicio (con el asistente de IA integrado)
  - **Alumnado**: Alumnos · Clases · Protocolos
  - **Agenda**: Calendario · Reuniones · Guardias (contador por asignar hoy) · Tareas (contador vencidas/hoy)
  - **Equipo y centro**: Claustro · Documentos · Centro
- **Barra superior**: ruta de navegación (p. ej. «Alumnado / Alumnos / Nombre»), **Pedir ayuda**, **centro de notificaciones** (Notificaciones y Comunicados), botón **claro/oscuro**, **avatar con menú de cuenta**.
- **Chat flotante** del claustro abajo a la derecha, ampliable; pantalla completa en móvil.
- **Cada página tiene su propia URL** (enlace con #): #inicio, #alumnos, #clases, #reuniones, #guardias, #centro, #perfil, etc.
- **Ficha de alumno con URL propia y submenú**: `#alumno-<id>` (Resumen), `#alumno-<id>-datos`, `-nee`, `-social`, `-historial`.

## Código (repositorio GitHub)
- Repositorio: **mmartivillalba/cucut** (rama `main`).
- El prototipo vive en `public/app/` (`index.html`, `css/styles.css` y `js/`), sin compilación. Todo se sirve desde un Worker de Cloudflare con D1: web comercial en `/`, acceso en `/login`, administración en `/admin` y la app en `/app/` (ver README).
- Fuera de claude.ai el asistente IA no funciona (depende de `window.claude`); la caja de Inicio pasa a ser solo buscador.

## Identidad visual (desde v16): sistema de diseño de Cucut
- **Nombre y logotipo**: Cucut. El logotipo es la silueta de un cucut (cuco) en un solo tono salvia, minimal, inspirada en el isotipo de Baker (withbaker.com). Va en la barra lateral junto al nombre en Newsreader y como favicon. El trazo está en `js/datos.js` (`BIRD_D`, función `bird()`) y hereda `currentColor`.
- **Proporciones y componentes de la interfaz de Claude**: barra lateral de 288px (56px plegada) con filas de 32px y lo activo en neutro; barra superior de 52px sin borde; texto de interfaz a 14px; botones de 32px con radio de 8px y borde fino; campos de 36px; tarjetas con radio de 12px y sombra mínima; menús con filas de 32px; modales con radio de 16px; segmentos en cápsula gris; compositor tipo tarjeta (texto arriba, acciones y envío abajo); respuestas del asistente sin burbuja y en serif, mensajes propios en burbuja neutra.
- **Paleta crema y salvia**: fondo crema #FAF8F3, barra lateral #F3F0E7, superficies #FFFEFB; tinta #1D1C18; acento salvia #4A7560. Modo oscuro cálido (#262623, barra #1E1E1B) con salvia clara #9CC3AA. Rojo solo para urgencias. Sin cristal; sí un pequeño degradado suave en la zona superior (dos manchas radiales tenues), como en el diseño original.
- **Tema por defecto: claro.** No se sigue la preferencia del sistema; Amanda puede cambiarlo a oscuro desde Mi perfil o el botón de la barra superior, y la elección se recuerda.
- **Tipografía**: titulares en **Newsreader** (serif ligera), interfaz en **Figtree**.
- Los tokens están al principio de `css/styles.css`; la capa «Cucut» al final aplica proporciones y componentes.

## Criterios de diseño acordados
- Los **botones principales de cada sección van arriba**, nunca abajo.
- **Tarjetas horizontales**: bloques a lo ancho con los campos repartidos en columnas.
- Todo listado gestionable tiene **añadir, editar y eliminar** (modal común; eliminar con confirmación en la página).
- **Inicio con aspecto de asistente/chat de IA** con acciones rápidas.
- **Evitar el estrés visual**: espacio, bloque principal centrado, pocas opciones visibles, pestañas, una sola tarjeta flotante para «Tu día».
- En Inicio, «Tu día» queda **cerca del bloque del chat** (visible en la primera pantalla), sin grandes huecos entre ambos.
- Los desplegables siempre por encima del resto.
- **Listado primero, detalle en su propia página**: las secciones con registros (como Alumnos) muestran primero un listado general con buscador y filtros, y cada registro abre su página con URL, submenú y opciones de gestión.

## Definición funcional (prototipo)
- **Inicio**: saludo, caja de asistente IA + buscador (sugerencias de alumnos; al preguntar, la conversación se muestra ahí mismo, con enlace para empezar una pregunta nueva), acciones rápidas, alertas de ayuda activas y «Tu día» en tarjeta flotante con pestañas, justo debajo. El asistente es un chat de IA real sobre los datos del centro y puede llevar a la sección o ficha adecuada según la petición.
- **Alumnos (listado)**: cabecera con «+ Nuevo alumno»; buscador (nombre, curso o cualquier palabra de la ficha) y **filtros por clase, etapa, edad, etiqueta (NEE, Servicios sociales, Salud, AFA) y «Con alertas»**; orden por nombre, clase, edad o alertas primero; «Quitar filtros»; tabla con alumno, clase, edad, tutor/a, etiquetas y alertas. Cada fila abre la ficha.
- **Ficha del alumno (página propia)**: volver a Alumnos; cabecera con nombre, clase, edad, tutor/a y etiquetas; **acciones**: Añadir nota, Editar, Preguntar al asistente, Eliminar ficha; **alertas** con añadir y quitar; **submenú**: Resumen, Datos y familia, NEE y adaptaciones, Servicios sociales y salud (editables), Historial.
- **Clases**, **Protocolos**, **Calendario**, **Reuniones**, **Guardias**, **Contactos externos**: añadir, editar y eliminar. Guardias: asignar quién cubre cada franja.
- **Tareas**: casillas grandes y visibles.
- **Información del centro**, **Mi perfil**, **Chat del claustro**, **Pedir ayuda urgente**, **Notificaciones**, **Comunicados**, **Claustro**, **Documentos**: como en versiones anteriores.

## Estado actual
- Prototipo HTML publicado como artifact «Concodo» (versión 15): https://claude.ai/artifact/EgADouVnhaVE8XtNthxBzE
- Código en GitHub (mmartivillalba/cucut). v16 (rediseño y cambio de nombre) publicada como artifact «Cucut»: https://claude.ai/artifact/AzA69qDFA13aPwynJbAyJX
- Datos **ficticios**. Todo se guarda solo en el navegador de quien lo usa; las respuestas del chat del claustro son simuladas.
- El **asistente IA es real** (capacidad del artifact para preguntar a Claude con la cuenta de quien lo usa) solo dentro de claude.ai.
- Los 12 comentarios aplicados en v7 siguen abiertos en el artifact porque no se enviaron a Claude. Los comentarios enviados a Claude (v8-v15) tienen respuesta en su hilo.

## Decisiones tomadas
- **Fase de pruebas con Amanda**: desplegar el prototipo (datos ficticios) en `cucut.martivillalba.com`, al mínimo coste (capa gratuita). Solo para que Amanda lo pruebe y dé feedback; no es la versión compartida con datos reales.
- El Worker se despliega como proyecto **Workers Builds** conectado directamente al repo de GitHub (mismo patrón que `micasacalma-staging`): cada `git push` a `main` reconstruye y publica solo. El dominio se gestiona como **Dominio personalizado** de Cloudflare Workers (no como «ruta»), porque así Cloudflare crea él solo el registro DNS y el certificado; una ruta sola no basta. Se usa `"run_worker_first": true` en la config de assets para que el Worker se ejecute en *toda* petición.
- **Usuario y contraseña propios + administración (28/11/2026, noche)**: se sustituye la idea de Basic Auth y de Cloudflare Access por un acceso propio dentro del Worker, con base D1 `cucut` (UE). Motivo: Access gratis llega a 50 usuarios y Fedac tiene 24 colegios. Roles sencillos: `admin` y `centro`. Hay web comercial muy simple (qué hace, precio, pedir demo) y un panel de administración de demos, centros y usuarios. El primer administrador se crea desde `/login` al abrirlo por primera vez.
- **Datos de la app en la base de datos (28/11/2026, noche)**: alumnos y datos del centro se guardan en D1 por centro (compartidos) y el perfil por persona, en vez de en el navegador. Versión simple: se guardan los bloques completos, gana el último que guarda y no hay actualización en directo. Es suficiente para la demo; antes de usar datos reales hay que pasar a tablas por alumno, con permisos por rol y registro de accesos.
- **Centro demo por defecto (28/11/2026, noche)**: la app trabaja siempre con un centro demo («Institut Escola Can Cucut», protegido contra borrado) y el saludo y el perfil usan el nombre de quien ha entrado (p. ej. «Buenas noches, Miquel»), no el de Amanda. Cuando haya datos reales por centro, cada usuario entrará en el suyo.
- **Se probó primero con usuario y contraseña (Basic Auth)**, pero el secreto quedó solo como variable de *build* y no como secreto de *runtime*, así que nunca dejaba entrar a nadie (`env.STAGING_PASSWORD` llegaba vacío al código). Al detectarlo (28/11/2026), se decide **quitar el usuario/contraseña de momento** y dejar el staging solo con la cabecera `X-Robots-Tag: noindex, nofollow` (no indexable en buscadores), confiando en que el enlace no se comparte públicamente. Si hace falta, se puede volver a proteger con Basic Auth (esta vez como secreto de runtime) o con Cloudflare Access.
- El proyecto pasa a llamarse **Cucut** (27/11/2026).
- Se adopta el sistema de diseño de Claude (proporciones y componentes) con colores crema y salvia propios.
- «SAT» = **SaaS**: estructura estándar de aplicación SaaS.
- Tema solo claro u oscuro; la primera vez usa la preferencia del sistema.
- Comunicados en el centro de notificaciones.
- El perfil de Amanda es una página aparte (Mi perfil).
- «Restaurar datos de ejemplo» vive solo en Mi perfil.
- La caja de Inicio es buscador y entrada al asistente; ya no hay una página Asistente aparte — la conversación se muestra en la propia Inicio (28/11/2026: se quitó la página Asistente porque era redundante con Inicio y, fuera de claude.ai, solo mostraba el aviso de que no estaba disponible).
- El asistente puede llevar a la sección o ficha adecuada.
- Alumnos separado en **listado general** + **ficha con URL propia** (v14).
- La skill «impeccable» no está disponible en la cuenta; el rediseño v12 se hizo con la skill de diseño de interfaces disponible.
- El código se trabaja en GitHub, en el repositorio **cucut**, separado en HTML, CSS y JS.

## Decisiones pendientes / próximos pasos
0. ~~Confirmar el despliegue de pruebas~~ — **hecho (28/11/2026)**: en línea en https://cucut.martivillalba.com, sin usuario/contraseña por ahora (solo `noindex`); el enlace no debería compartirse más allá de Amanda.
1. Feedback de v14-v15 y del staging con Amanda.
2. Aplicar el mismo patrón listado → página propia a otras secciones si hace falta (clases, reuniones, docentes).
3. **IA con datos reales**: decidir si se permite enviar información de menores al asistente y en qué condiciones. Fuera de claude.ai habría que conectarlo a una API desde un servidor propio.
4. Posibles mejoras: acciones del asistente con confirmación, más filtros (tutor, NEE concreta), exportar listados, CRUD de docentes y documentos, comunicados editables, mensajes directos.
5. **Chat del claustro, alarmas y notificaciones reales**: versión compartida con servidor y push al móvil.
6. **Protección de datos** (RGPD/LOPDGDD): alojamiento y permisos por rol. El repositorio **cucut es público**: valorar hacerlo privado y no subir nunca datos reales.
7. ~~Usuarios e inicio de sesión~~ — hecho en versión básica (28/11/2026). Los datos de la app ya se guardan en D1 (28/11/2026), pero como bloques por centro. Falta: que cada usuario entre en su propio centro, permisos por rol, tablas por alumno y registro de accesos.
8. Fijar el precio por colegio (Fedac, 24 colegios) y ponerlo en la web comercial.
9. Avisar por email cuando llegue una solicitud de demo (hoy solo aparece en `/admin`).

## Stack recomendado (cuando se pase de pruebas a real)
Todo sobre la cuenta de Cloudflare que ya usa el usuario para sus otros proyectos (mismo panel, sin aprender herramientas nuevas):

- **Fase actual (prueba con Amanda)**: estático + Basic Auth sobre Cloudflare Workers. Sin servidor, sin base de datos, coste 0. Vale mientras los datos sean ficticios y solo entre Amanda.
- **Fase 2 (uso compartido del claustro, datos reales de alumnado)**:
  - **Login por persona**: hecho con acceso propio en el Worker (no Cloudflare Access, que gratis llega a 50 usuarios). Falta registrar quién entra y cuándo para la trazabilidad del RGPD/LOPDGDD.
  - **Base de datos**: **Cloudflare D1** (SQLite gestionado), con `primary_location_hint` en Europa (`weur`/`eeur`) para que los datos no salgan de la UE. Sigue siendo Worker + API, sin servidor que mantener.
  - **Documentos adjuntos**: **Cloudflare R2** (como ya usa en otros proyectos) en vez de guardarlos en el propio repositorio.
  - **Backend**: el mismo Worker, ahora con una pequeña API en vez de servir solo estáticos; es la evolución natural de lo desplegado en la fase de pruebas.
  - **Antes de subir un solo dato real**: son datos de menores con categorías especiales (salud, servicios sociales, NEE) — conviene una evaluación de impacto (DPIA) y decidir permisos por rol (quién ve qué) antes de activar esta fase, no después.


## Registro de cambios
- **08/11/2026** — Definición del objetivo y del alcance. Prototipo v1 publicado con datos ficticios.
- **08/11/2026** — Se acuerda que este documento se actualice automáticamente con cada mejora o aportación.
- **08/11/2026** — v2: selector de tema claro / sistema / oscuro.
- **09/11/2026** — v3: página de Inicio personalizada para Amanda y secciones del claustro.
- **09/11/2026** — v4: chat interno por canales y botón «Pedir ayuda» con alarma.
- **09/11/2026** — v5: primera iteración SaaS (menú lateral, notificaciones, chat flotante, tema de dos estados).
- **09/11/2026** — v6: menú de cuenta, Mi perfil e Información del centro.
- **09/11/2026** — v7 (12 comentarios): Inicio tipo chat de IA; tarjetas horizontales; «Nuevo alumno» arriba; añadir/editar/eliminar en varias secciones; asignar guardias; casillas visibles.
- **09/11/2026** — v8: Inicio con menos estrés visual.
- **09/11/2026** — v9: «Tu día» en pestañas.
- **09/11/2026** — v10: chat de IA real sobre la información del centro.
- **09/11/2026** — v11: «Tu día» en una sola tarjeta flotante.
- **09/11/2026** — v12: rediseño visual «lino y eucalipto».
- **09/11/2026** — v13: página Asistente con sesiones e historial; navegación por la app desde el asistente.
- **09/11/2026** — v14: nueva arquitectura de Alumnos (listado con buscador y filtros + ficha en página propia con URL, submenú y gestión).
- **09/11/2026** — v15 (comentario): tarjeta «Tu día» más cerca del bloque del chat en Inicio.
- **27/11/2026** — Código de la v15 subido a GitHub (mmartivillalba/cucut), separado en index.html, css/styles.css y js/ (datos, estado, vistas, app), con README y este documento en docs/.
- **27/11/2026** — v16: cambio de nombre a **Cucut**, logotipo de cucut en un solo tono, y rediseño con proporciones y componentes estilo Claude en crema y salvia (claro y oscuro).
- **28/11/2026** — Preparado el despliegue de pruebas: Cloudflare Worker con Basic Auth (`worker/staging-auth.js`) sirviendo los archivos estáticos, apuntado a `cucut.martivillalba.com` (`wrangler.jsonc`). Pendiente ejecutar `wrangler deploy` para que quede en línea.
- **28/11/2026** — Despliegue de pruebas en línea: Worker "cucut" conectado por Git a GitHub (Workers Builds), dominio personalizado `cucut.martivillalba.com` (DNS y TLS gestionados por Cloudflare) y `run_worker_first: true` para que el Worker se aplique siempre. Credenciales de Amanda: usuario `amanda`, contraseña guardada como secreto del Worker.
- **28/11/2026** — El Basic Auth no funcionaba (el secreto solo se había guardado como variable de build, no de runtime). Se quita el usuario/contraseña de momento y se deja el staging solo con `X-Robots-Tag: noindex, nofollow`.
- **28/11/2026** — Se quita la página Asistente: era redundante con Inicio (que ya tenía la caja de preguntar/buscar) y, fuera de claude.ai, solo mostraba el aviso de que no estaba disponible. La conversación con el asistente se muestra ahora directamente en Inicio, con un enlace para empezar una pregunta nueva.
- **28/11/2026** — Tema claro por defecto (ya no sigue la preferencia del sistema) y se recupera un degradado suave en la zona superior de la app, como en el diseño original, adaptado a la paleta crema y salvia (y a una versión más tenue en oscuro).
- **28/11/2026 (noche)** — Acceso con usuario y contraseña propio (sesiones en cookie, límite de intentos), base D1 `cucut` en la UE, web comercial sencilla (qué hace, precio «A consultar», pedir demo) y panel `/admin` para demos, centros y usuarios. La app pasa a `/app/` y exige sesión. Pendiente: crear el primer administrador en `/login` tras desplegar, fijar el precio y decidir permisos por rol dentro de la app.
- **28/11/2026 (noche)** — Centro demo creado en la base de datos y usado por la app para todos los usuarios; la app toma el nombre de la sesión (ya no aparece Amanda para otros usuarios) y separa los datos locales por centro y usuario. En `/admin`, el centro demo lleva la etiqueta «Demo» y no se puede eliminar.
- **28/11/2026 (noche)** — Los datos de la app (alumnos, centro y perfil) pasan del navegador a D1. Se siembran con los datos de ejemplo la primera vez; se ven los mismos datos desde cualquier navegador.
