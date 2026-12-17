# Plataforma de referencia: Logística IBP (logistica.ibpereira.com)

> Análisis preliminar hecho **sin iniciar sesión**, solo con lo que el sitio entrega a cualquier visitante: HTML, manifest, el bundle JavaScript, las cabeceras HTTP y los metadatos OAuth que publica en `/.well-known`. No se llamó a ninguna API privada ni se intentó autenticar.
> Fecha: 2026-12-09 · La confianza se indica en cada hallazgo · Parte de: SDD, fase 1 (investigación de stack)

## TL;DR

- Es la **plataforma del equipo de logística de la Iglesia Bíblica de Pereira**: una aplicación web instalable (PWA) en React para coordinar voluntarios. Incluye agenda y turnos, disponibilidad, eventos, asignaciones, check-in, bitácora, inventario, incidentes, chat, avisos, cursos, biblioteca y un asistente de IA.
- **Frontend**: React (con React Compiler), Vite, TanStack Router (rutas por archivo, cada ruta se carga por separado), TanStack Query, Tailwind, Motion (Framer Motion) y Lucide. Funciona como PWA con service worker y tiene modo sin conexión.
- **Autenticación**: tiene su propio servidor OAuth 2.1 / OpenID Connect en `/api/auth`, con registro dinámico de clientes, JWKS, introspección y revocación de tokens. La forma de las rutas apunta a **Better Auth** (es una inferencia).
- **Tiene un servidor MCP** en `/api/mcp`, protegido con OAuth y con dos permisos: `logistica:read` y `logistica:write` ("crear y editar con tus mismos permisos, **no puede borrar nada**"). Es la forma limpia de conectarme: tú inicias sesión en tu navegador y nunca me pasas la contraseña.
- **Seguridad perimetral**: Cloudflare delante, Turnstile en el login, HSTS con preload y una CSP estricta (los scripts en línea van autorizados por hash).
- **Lo que no se ve desde fuera**: el runtime del backend, la base de datos, las colas, el despliegue y las pruebas. Para revisarlos hace falta el repositorio o, en parte, la conexión MCP.
- **Qué sirve para el e-commerce**: el stack de frontend para el panel del operador y, sobre todo, el patrón *auth con roles + OAuth + MCP con permisos acotados*. Este último es justo el modelo de "la IA propone y un humano aprueba" de la matriz de automatización.

---

## 1. Stack identificado y evidencia

| Capa | Tecnología | Evidencia | Confianza |
|---|---|---|---|
| UI | React con React Compiler (probablemente React 19) | Chunks `react`, `react-dom`, `jsx-runtime` y `compiler-runtime` | Alta (React) · media (versión 19) |
| Build | Vite | Archivos `/assets/<nombre>-<hash>.js`, `modulepreload` (77 precargas) y `script type="module" crossorigin` | Alta |
| Enrutamiento | TanStack Router con rutas por archivo y code-splitting | Chunks `useRouter`, `matchContext`, `redirect`, `link`, y chunks de ruta como `_app` y `_courseId` (así queda un `$courseId` al compilar) | Alta |
| Datos del servidor | TanStack Query | `QueryClientProvider`, `useQuery`, `infiniteQueryOptions`, `mutationOptions` y archivos `*-queries` | Alta |
| Estado de la UI | Zustand con `persist` (probable) | `localStorage['ibp.ui']` con la forma `{state, version}` y migraciones por versión | Media |
| Estilos | Tailwind CSS | Wappalyzer | Alta |
| Animación | Motion (Framer Motion) | `AnimatePresence` y Wappalyzer | Alta |
| Íconos | Lucide + `iconify-icon` | `createLucideIcon` | Alta |
| Validación | Zod (posible) | Una sola coincidencia en el bundle | Baja |
| PWA | Service worker con `registerSW`, probablemente generado con `vite-plugin-pwa` | Manifest con accesos directos (Agenda, Bitácora) e íconos `pwa-192/512` y `maskable` | Alta (PWA) · media (plugin) |
| Modo sin conexión | Revisa la conectividad con `/api/reachable` y `navigator.onLine`. Un script se repara solo: si la app no carga en 12 s, borra el service worker y las cachés | Código en línea del `index.html` y del bundle | Alta |
| IA en el navegador | Probablemente modelos que corren en el navegador (p. ej. Transformers.js u ONNX Runtime Web) | La CSP permite `huggingface.co`, `*.hf.co`, `cdn.jsdelivr.net/npm` y `'wasm-unsafe-eval'`. Hay chunks `asistente`, `modelos`, `laboratorio`, `captions` y `_transcriptId` | Media |
| Modelos locales | Posible conexión a servidores locales (tipo Ollama) o restos de desarrollo | `http://localhost:*` y `ws://localhost:*` en `connect-src` | Baja |
| Auth (servidor) | OAuth 2.1 + OIDC con issuer `https://logistica.ibpereira.com/api/auth` y endpoints `authorize`, `token`, `jwks`, `register` (RFC 7591), `introspect` y `revoke`. Soporta *client ID metadata documents* | Publicado en `/.well-known/oauth-authorization-server` y `/.well-known/openid-configuration` | Alta |
| Librería de auth | Better Auth (plugins de proveedor OAuth y JWT) | Rutas `/api/auth/oauth2/*` y `/api/auth/jwks`, y un chunk `auth-client` | Media-alta (inferencia) |
| Agentes de IA | Servidor MCP en `https://logistica.ibpereira.com/api/mcp` (RFC 9728), con permisos `logistica:read` y `logistica:write` | `/.well-known/oauth-protected-resource` | Alta |
| Perímetro | Cloudflare (`server: cloudflare`) con Turnstile en el login | Cabeceras, CSP y chunk `turnstile-field` | Alta |
| Seguridad HTTP | HSTS con preload. CSP: `default-src 'self'`, scripts por hash, `frame-ancestors 'none'`, `object-src 'none'` | Cabeceras de respuesta | Alta |
| API | Mismo dominio, bajo `/api/*` | `connect-src 'self'` y llamadas a `/api/` en el bundle | Alta |
| Backend (runtime, framework, base de datos, ORM, colas, almacenamiento) | **Desconocido** | No se ve desde el cliente | n/a |

Permisos (scopes) declarados, con el texto que ve el usuario:

| Scope | Descripción |
|---|---|
| `logistica:read` | Ver los cursos, la operación y la agenda de tus equipos |
| `logistica:write` | Crear y editar contenido con tus mismos permisos (no puede borrar nada) |
| `offline_access` | Seguir conectado sin pedirte que entres otra vez |
| `profile` / `email` | Ver tu nombre / tu correo |

## 2. Módulos que se ven y su equivalente en el hub de e-commerce

Estos módulos salen de los nombres de rutas y chunks del bundle, así que son indicios. Falta confirmarlos con acceso.

| Módulo en Logística IBP | Indicios | Equivalente en el hub de e-commerce |
|---|---|---|
| Asignaciones / mis asignaciones | `assignments`, `my-assignments`, `assignment-editor` | **Cola de trabajo del operador**: pedidos por confirmar, preguntas por aprobar, novedades por resolver |
| Check-in | `check-in` | Confirmar empaque y despacho (escanear la guía) |
| Bitácora, historial, actividad | `bitacora`, `historial`, `activity` | **Registro de auditoría** y bitácora operativa diaria |
| Inventario | `inventario` | Inventario y stock por proveedor |
| Incidentes | `incident-files` | Novedades de envío, reclamos y devoluciones |
| Chat, canales, mensajes, en vivo | `chat`, `_channelId`, `messages-square`, `live-chat`, `en-vivo` | **Bandeja unificada**: Mercado Libre, WhatsApp, Instagram y Facebook |
| Avisos, correos, notificaciones | `avisos`, `announcement`, `correos`, `bell` | Alertas operativas y de reputación |
| Cursos, lecciones, quizzes, guías, biblioteca, artículos (editor markdown) | `cursos`, `_lessonId`, `_quizId`, `guias`, `biblioteca`, `articulos`, `lazy-markdown-editor` | **Base de conocimiento**: procedimientos (SOPs) y fichas de producto que la IA usa para responder |
| Asistente de IA, modelos, laboratorio, generador de imágenes | `asistente`, `modelos`, `laboratorio`, `image-generator-dialog` | Borradores de respuestas, fichas de producto y creatividades |
| Rutinas y ejecuciones | `_routineId`, `_runId` | **Automatizaciones programadas** y su historial de ejecuciones |
| Proyectos (kanban) | `folder-kanban`, `_projectId` | Tablero para lanzar productos |
| Seguridad, invitaciones, equipos y roles | `security-queries`, `monitor-smartphone`, `invitaciones`, tema por `team` | Varios usuarios con roles, sesiones y dispositivos |
| Exportar y archivar | `export`, `archive` | Reportes y conciliación |
| Agenda, turnos, disponibilidad, días libres, eventos | `agenda`, `disponibilidad`, `days-off`, `eventos` | Turnos de atención si hay equipo, y calendario comercial (primas, CyberLunes) |
| Himnos y contenido litúrgico | `himnos`, `hymn-picker` | No aplica |

## 3. Qué tomar y qué no

**Vale la pena tomar:**

1. **El stack de frontend para el panel del operador** (React, Vite, TanStack Router y Query, Tailwind). Es productivo y está probado en producción. Como PWA se puede usar desde el celular para empacar, despachar o aprobar respuestas.
2. **El patrón de permisos para agentes de IA**: auth con roles, servidor OAuth y MCP con permisos acotados. En el hub se traduce en scopes como `tienda:read`, `tienda:draft` (la IA crea borradores de respuestas o fichas) y `tienda:write` (con aprobación humana). Así Claude puede operar la tienda sin poder cobrar, reembolsar ni borrar.
3. **Las decisiones de robustez**: revisar la conectividad, que el service worker se repare solo, CSP estricta y Turnstile en el login.
4. **Módulos genéricos** que el hub necesita igual: auditoría y bitácora, rutinas con historial de ejecuciones, notificaciones y base de conocimiento.

**No tomar, o evaluar antes:**

- Los módulos propios de la iglesia.
- La IA en el navegador. En el e-commerce la IA tiene que correr en el servidor, porque los webhooks de Mercado Libre y WhatsApp llegan aunque nadie tenga el panel abierto.
- El backend, mientras no se revise. No hay que asumir que su runtime y su base de datos aguantan colas, reintentos de webhooks e integraciones de alto volumen.

**Pendiente de verificar con acceso:** runtime del backend (¿Cloudflare Workers, Node o Bun?), framework de la API, base de datos y ORM, jobs y colas, almacenamiento de archivos, CI/CD, pruebas, estructura del repositorio, y qué herramientas expone el MCP y con qué permisos.

## 4. Cómo darme acceso (de mejor a peor opción)

| Opción | Qué veo | Cómo |
|---|---|---|
| **1. Repositorio** (si es tuyo o tienes permiso) | Todo: backend, base de datos, despliegue y pruebas | Dime la ruta local del clon o la URL del repositorio en GitHub |
| **2. Conector MCP** (ya existe) | El modelo de dominio y las herramientas que expone el MCP, con tus permisos. No veo el código | `claude mcp add --transport http logistica-ibp https://logistica.ibpereira.com/api/mcp`. Luego, en una sesión **interactiva** de Claude Code: `/mcp` → `logistica-ibp` → *Authenticate*. Se abre tu navegador, inicias sesión (con Turnstile) y apruebas en la pantalla de consentimiento. Si te deja escoger, autoriza **solo lectura** |
| **3. Playwright con login manual** | Toda la interfaz: pantallas, flujos y las llamadas a `/api` que hace | Yo abro una ventana de Chromium, tú escribes la contraseña y la sesión se guarda en un archivo local que se borra al terminar. Hay que instalar Playwright (unos 150 MB). Node v24 ya está instalado |
| **4. Manual** | Lo que tú captures | Capturas de pantalla y un HAR exportado desde DevTools (hay que quitarle tokens y cookies) |

- **Nunca pegues tu contraseña en el chat.**
- **Datos personales**: la plataforma guarda datos de voluntarios (nombres, agenda, disponibilidad). Al explorarla me enfoco en la estructura (pantallas, flujos, herramientas, esquemas) y no copio datos personales (Ley 1581 de 2012).

## Fuentes

1. Página principal y cabeceras HTTP: https://logistica.ibpereira.com/ (consultado 2026-12-09)
2. Manifest de la PWA: https://logistica.ibpereira.com/manifest.webmanifest (2026-12-09)
3. Bundle público: https://logistica.ibpereira.com/assets/index-Dpsc3LMX.js (2026-12-09)
4. Metadatos del servidor de autorización: https://logistica.ibpereira.com/.well-known/oauth-authorization-server (2026-12-09)
5. Metadatos del recurso protegido (MCP): https://logistica.ibpereira.com/.well-known/oauth-protected-resource (2026-12-09)
6. Captura de Wappalyzer compartida por el dueño: PWA, Tailwind CSS, Framer Motion, TanStack (2026-12-09)
