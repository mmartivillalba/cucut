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
js/vistas.js               Asistente, Inicio, editor común y secciones del centro
js/app.js                  Chat, ayuda urgente, perfil, centro, navegación, eventos y arranque
docs/contexto-proyecto.md  Objetivo, decisiones, próximos pasos y registro de cambios
```

Los scripts se cargan en ese orden y comparten el ámbito global (sin módulos ni paso de compilación).

## Rutas

Cada página tiene su URL con `#`: `#inicio`, `#asistente`, `#alumnos`, `#clases`, `#protocolos`, `#calendario`, `#reuniones`, `#guardias`, `#tareas`, `#claustro`, `#documentos`, `#centro`, `#comunicados`, `#perfil`.
Ficha de alumno: `#alumno-<id>` y sus pestañas `-datos`, `-nee`, `-social`, `-historial`.

## Asistente de IA

El asistente usa la capacidad de los artifacts de claude.ai (`window.claude`). **Fuera de claude.ai no está disponible**: la caja de Inicio pasa a funcionar como buscador de alumnos. Para usarlo fuera habría que conectarlo a una API (por ejemplo la de Anthropic) desde un servidor propio.

## Protección de datos

Antes de introducir datos reales hay que decidir alojamiento, permisos por rol e inicio de sesión: son datos de menores con categorías especiales según el RGPD/LOPDGDD. **No subas datos reales a este repositorio**, y menos mientras sea público.

## Prototipo original (cuando se llamaba Concodo)

Versión 15 publicada como artifact en claude.ai: https://claude.ai/artifact/EgADouVnhaVE8XtNthxBzE
