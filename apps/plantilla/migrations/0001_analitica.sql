-- La medición propia de la tienda: una fila por página vista. Sin cookies y sin guardar la IP.
-- La ubicación es la que Cloudflare estima por la IP (ciudad, región y país), redondeada a unos 1 km.

CREATE TABLE IF NOT EXISTS visitas (
  id TEXT PRIMARY KEY,          -- al azar, uno por página vista
  sesion TEXT NOT NULL,         -- al azar, uno por pestaña; se borra al cerrarla
  visitante TEXT,               -- huella del día: cambia cada día y no permite volver a la IP
  t INTEGER NOT NULL,           -- cuándo llegó (milisegundos, hora del servidor)
  dia TEXT NOT NULL,            -- AAAA-MM-DD en hora de Colombia
  hora INTEGER NOT NULL,        -- 0 a 23 en hora de Colombia
  ruta TEXT NOT NULL,
  referente TEXT,               -- solo el dominio de donde vino, si es otro sitio
  utm_fuente TEXT,
  utm_medio TEXT,
  utm_campana TEXT,
  pais TEXT,
  region TEXT,
  ciudad TEXT,
  lat REAL,
  lon REAL,
  dispositivo TEXT,             -- movil, tableta o escritorio, por el ancho de la pantalla
  navegador TEXT,
  sistema TEXT,
  idioma TEXT,
  ancho INTEGER,
  alto INTEGER,
  duracion INTEGER,             -- milisegundos con la página a la vista
  scroll INTEGER,               -- hasta dónde bajó, en porcentaje
  clics TEXT,                   -- JSON: [[etiqueta, veces], ...]
  puntos TEXT,                  -- JSON: [[tipo, x, y, veces], ...] tipo m = mouse, c = clic o toque
  eventos TEXT                  -- JSON: [{n: nombre, v: valor}, ...]
);
CREATE INDEX IF NOT EXISTS visitas_dia ON visitas (dia);

-- La sal de la huella del día. Se crea una al azar cada día y se borran las viejas:
-- sin ella no se puede rehacer la huella, así que nadie puede volver de la huella a la IP.
CREATE TABLE IF NOT EXISTS sales (
  dia TEXT PRIMARY KEY,
  sal TEXT NOT NULL
);

-- Intentos fallidos de entrar al panel, para frenar a quien prueba claves.
CREATE TABLE IF NOT EXISTS intentos (
  quien TEXT NOT NULL,          -- huella de la IP con la sal del día
  t INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS intentos_quien ON intentos (quien, t);
