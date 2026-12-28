-- Lo que se cambia desde el panel: precios y disponibilidad. Lo demás de cada producto (nombre, textos,
-- fotos, pesos) sigue en src/content/productos/*.md. Lo que hay aquí gana sobre esos archivos.

CREATE TABLE IF NOT EXISTS ajustes (
  slug TEXT PRIMARY KEY,        -- el nombre del archivo del producto: pulpa, vino, mermelada
  datos TEXT NOT NULL,          -- JSON: {disponible?, precios?: {"1 kg": 14000}, agotadas?: ["500 g"]}
  actualizado INTEGER NOT NULL  -- milisegundos
);

-- Lo que se cambió y cuándo, para poder revisarlo.
CREATE TABLE IF NOT EXISTS cambios (
  t INTEGER NOT NULL,
  slug TEXT NOT NULL,
  texto TEXT NOT NULL           -- "1 kg: $13.500 → $14.000"
);
CREATE INDEX IF NOT EXISTS cambios_t ON cambios (t);
