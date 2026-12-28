-- La tienda robusta: cuentas del equipo, pedidos guardados, prueba del consentimiento, PQR y solicitudes
-- de datos, y fotos subidas desde el panel. Todo lo que cambia queda en `actividad` con quién y cuándo.

-- Las personas del equipo que entran al panel. Cada una con su correo, su clave y su segundo factor.
CREATE TABLE IF NOT EXISTS personas (
  id TEXT PRIMARY KEY,               -- al azar
  correo TEXT NOT NULL UNIQUE,       -- en minúsculas
  nombre TEXT NOT NULL,
  rol TEXT NOT NULL,                 -- dueno, ventas, bodega o lectura (src/lib/permisos.ts)
  precios INTEGER NOT NULL DEFAULT 0, -- 1 si además puede cambiar precios, agotados y fotos
  activo INTEGER NOT NULL DEFAULT 1,
  clave TEXT,                        -- PBKDF2: "pbkdf2$iteraciones$sal$huella". Vacía hasta aceptar la invitación
  totp TEXT,                         -- secreto del segundo factor (base32). Vacío hasta configurarlo
  totp_nuevo TEXT,                   -- secreto que se está configurando
  totp_paso INTEGER NOT NULL DEFAULT 0, -- último código usado, para que no sirva dos veces
  invitacion TEXT,                   -- huella del enlace de invitación vigente
  invitacion_vence INTEGER,
  creado INTEGER NOT NULL,
  creado_por TEXT,
  ultimo_ingreso INTEGER
);

-- Sesiones abiertas. La cookie lleva un código al azar; aquí solo queda su huella.
CREATE TABLE IF NOT EXISTS sesiones (
  id TEXT PRIMARY KEY,               -- huella del código de la cookie
  persona TEXT NOT NULL,
  creada INTEGER NOT NULL,
  vence INTEGER NOT NULL,
  navegador TEXT                     -- "Chrome en Windows", para reconocerla
);
CREATE INDEX IF NOT EXISTS sesiones_persona ON sesiones (persona);

-- Quién hizo qué. Solo se agregan filas.
CREATE TABLE IF NOT EXISTS actividad (
  t INTEGER NOT NULL,
  persona TEXT,                      -- id de la persona, o vacío si fue la tienda sola
  nombre TEXT,                       -- su nombre en ese momento
  accion TEXT NOT NULL,              -- "pedido.estado", "producto.precios", "persona.invitar"...
  objeto TEXT,                       -- número de pedido, producto, correo...
  detalle TEXT
);
CREATE INDEX IF NOT EXISTS actividad_t ON actividad (t);

-- Los pedidos. Se guardan antes de abrir WhatsApp, con los precios que calcula el servidor.
CREATE TABLE IF NOT EXISTS pedidos (
  numero TEXT PRIMARY KEY,           -- el mismo del mensaje de WhatsApp: 261212-ABCD
  codigo TEXT NOT NULL,              -- código del enlace de seguimiento (solo muestra el estado, sin datos personales)
  creado INTEGER NOT NULL,
  actualizado INTEGER NOT NULL,
  estado TEXT NOT NULL,              -- nuevo, confirmado, pagado, preparacion, enviado, entregado, cancelado, devuelto
  nombre TEXT,
  celular TEXT,
  direccion TEXT,
  indicaciones TEXT,
  municipio TEXT,
  departamento TEXT,
  dane TEXT,                         -- código DANE del municipio
  envio TEXT,                        -- JSON: la forma de envío elegida, como la cotizó el servidor
  lineas TEXT NOT NULL,              -- JSON: [{slug, nombre, presentacion, cantidad, precio}]
  subtotal INTEGER NOT NULL,
  valor_envio INTEGER NOT NULL,
  total INTEGER NOT NULL,
  total_cliente INTEGER,             -- el total que vio el cliente; si no coincide, el panel avisa
  avisos TEXT,                       -- JSON: lo que el servidor vio distinto (precio cambiado, mínimo...)
  mayor_de_edad INTEGER NOT NULL DEFAULT 0,
  promociones INTEGER NOT NULL DEFAULT 0,
  transportadora TEXT,
  guia TEXT,
  pago_medio TEXT,
  pago_referencia TEXT,
  pago_valor INTEGER,
  pago_t INTEGER,
  motivo_cancelacion TEXT,
  pide_cancelar INTEGER NOT NULL DEFAULT 0,
  prueba INTEGER NOT NULL DEFAULT 0, -- pedidos de prueba: no cuentan y se borran
  anonimizado INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pedidos_creado ON pedidos (creado);
CREATE INDEX IF NOT EXISTS pedidos_estado ON pedidos (estado);
CREATE INDEX IF NOT EXISTS pedidos_celular ON pedidos (celular);

-- Cada cambio de estado o nota de un pedido.
CREATE TABLE IF NOT EXISTS pedido_historial (
  numero TEXT NOT NULL,
  t INTEGER NOT NULL,
  persona TEXT,
  nombre TEXT,                       -- quién; "Cliente" o "Tienda" si no fue el equipo
  de TEXT,
  a TEXT,
  nota TEXT,
  interna INTEGER NOT NULL DEFAULT 0 -- 1: solo la ve el equipo
);
CREATE INDEX IF NOT EXISTS pedido_historial_numero ON pedido_historial (numero, t);

-- El texto exacto de cada versión de las políticas que alguien aceptó.
CREATE TABLE IF NOT EXISTS textos_legales (
  huella TEXT PRIMARY KEY,           -- SHA-256 del texto
  documento TEXT NOT NULL,           -- terminos, datos
  version TEXT NOT NULL,
  texto TEXT NOT NULL,
  visto INTEGER NOT NULL             -- cuándo lo guardó la tienda por primera vez
);

-- La prueba del consentimiento. Solo se agregan filas: retirar un permiso es una fila nueva.
CREATE TABLE IF NOT EXISTS consentimientos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  t INTEGER NOT NULL,                -- hora del servidor
  origen TEXT NOT NULL,              -- pedido, solicitud o panel
  referencia TEXT NOT NULL,          -- número de pedido o radicado
  nombre TEXT,
  celular TEXT,
  documento TEXT NOT NULL,           -- terminos, datos, promociones, mayor-de-edad
  version TEXT,                      -- versión del documento vigente
  huella_texto TEXT,                 -- huella del texto vigente (textos_legales)
  casilla TEXT NOT NULL,             -- lo que decía la casilla
  acepto INTEGER NOT NULL,
  ip TEXT,
  navegador TEXT,
  huella_persona TEXT NOT NULL,      -- SHA-256 de nombre, celular, IP y navegador: queda aunque se anonimice
  sello TEXT NOT NULL                -- HMAC con el secreto SELLO de todo menos los datos personales (que van en huella_persona)
);
CREATE INDEX IF NOT EXISTS consentimientos_referencia ON consentimientos (referencia);
CREATE INDEX IF NOT EXISTS consentimientos_celular ON consentimientos (celular);

-- Peticiones, quejas, reclamos y solicitudes sobre datos personales.
CREATE TABLE IF NOT EXISTS solicitudes (
  radicado TEXT PRIMARY KEY,
  t INTEGER NOT NULL,
  tipo TEXT NOT NULL,                -- peticion, queja, reclamo, datos-consulta, datos-correccion, datos-supresion, datos-revocar
  nombre TEXT,
  celular TEXT,
  correo TEXT,
  pedido TEXT,
  mensaje TEXT NOT NULL,
  estado TEXT NOT NULL,              -- abierta, en-tramite, respondida
  vence TEXT NOT NULL,               -- AAAA-MM-DD, en días hábiles de Colombia
  respuesta TEXT,
  respondida INTEGER,
  prueba INTEGER NOT NULL DEFAULT 0,
  anonimizado INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS solicitudes_t ON solicitudes (t);
CREATE INDEX IF NOT EXISTS solicitudes_celular ON solicitudes (celular);

CREATE TABLE IF NOT EXISTS solicitud_historial (
  radicado TEXT NOT NULL,
  t INTEGER NOT NULL,
  persona TEXT,
  nombre TEXT,
  de TEXT,
  a TEXT,
  nota TEXT
);
CREATE INDEX IF NOT EXISTS solicitud_historial_radicado ON solicitud_historial (radicado, t);

-- Fotos de producto subidas desde el panel. El archivo está en R2 (FOTOS): productos/<id>-<ancho>.webp
CREATE TABLE IF NOT EXISTS fotos (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  alt TEXT NOT NULL,                 -- qué se ve, para quien no ve la foto
  pie TEXT,                          -- lo que se muestra debajo (crédito si la licencia lo pide)
  origen TEXT NOT NULL,              -- quién la tomó o de dónde salió
  permiso TEXT NOT NULL,             -- asociacion, equipo o abierta
  ancho INTEGER NOT NULL,
  alto INTEGER NOT NULL,
  anchos TEXT NOT NULL,              -- JSON: los tamaños guardados, [800, 1600]
  tipo TEXT NOT NULL,                -- image/webp o image/jpeg
  creado INTEGER NOT NULL,
  persona TEXT
);
CREATE INDEX IF NOT EXISTS fotos_slug ON fotos (slug);

-- El orden de las fotos de cada producto y las de los archivos que se ocultaron.
CREATE TABLE IF NOT EXISTS galerias (
  slug TEXT PRIMARY KEY,
  orden TEXT NOT NULL,               -- JSON: ["archivo-0", "subida-abc", ...]
  ocultas TEXT NOT NULL,             -- JSON: ids de fotos de los archivos que no se muestran
  actualizado INTEGER NOT NULL
);

-- El historial de precios ahora dice quién hizo cada cambio.
ALTER TABLE cambios ADD COLUMN persona TEXT;
ALTER TABLE cambios ADD COLUMN nombre TEXT;
