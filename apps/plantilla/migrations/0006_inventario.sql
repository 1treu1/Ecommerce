-- El inventario (src/lib/inventario.ts). Las existencias no se guardan: salen de sumar los movimientos.

-- Las presentaciones que se controlan. Una entra aquí con su primera entrada o conteo en el panel; mientras
-- no esté, se vende como siempre, con el «agotado» manual. Con activo = 0 deja de controlarse.
CREATE TABLE IF NOT EXISTS inventario_control (
  slug TEXT NOT NULL,
  etiqueta TEXT NOT NULL,      -- la presentación: "1 kg"
  activo INTEGER NOT NULL DEFAULT 1,
  umbral INTEGER,              -- desde cuántas avisa el panel; null = el de negocio.ts
  desde INTEGER NOT NULL,
  PRIMARY KEY (slug, etiqueta)
);

-- Cada movimiento, con quién, cuándo, cuánto y por qué. Solo se agregan filas: un error se corrige con otro
-- movimiento. d_existencias suma o resta lo que hay en la bodega; d_reservado, lo apartado por pedidos.
CREATE TABLE IF NOT EXISTS inventario (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  t INTEGER NOT NULL,
  slug TEXT NOT NULL,
  etiqueta TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'ajuste', 'reserva', 'liberacion', 'salida', 'devolucion')),
  d_existencias INTEGER NOT NULL DEFAULT 0,
  d_reservado INTEGER NOT NULL DEFAULT 0,
  lote TEXT,
  vence TEXT,                  -- AAAA-MM-DD
  costo INTEGER,               -- por unidad, en pesos; opcional y nunca se muestra en la tienda
  pedido TEXT,                 -- el pedido que lo movió (reserva, liberación, salida, devolución)
  motivo TEXT,                 -- en los ajustes: merma, dano, vencido, conteo, otro
  nota TEXT,
  persona TEXT,
  nombre TEXT
);
CREATE INDEX IF NOT EXISTS inventario_presentacion ON inventario (slug, etiqueta);
CREATE INDEX IF NOT EXISTS inventario_pedido ON inventario (pedido);
CREATE INDEX IF NOT EXISTS inventario_t ON inventario (t);

-- Un pedido aparta, libera, saca y devuelve cada presentación (y cada lote) una sola vez: dos clics seguidos
-- no apartan el doble.
CREATE UNIQUE INDEX IF NOT EXISTS inventario_una_vez ON inventario (pedido, slug, etiqueta, tipo, COALESCE(lote, '')) WHERE pedido IS NOT NULL;

-- Nadie aparta más de lo disponible, ni con dos confirmaciones al mismo tiempo: la base lo revisa al guardar
-- y, si no alcanza, deshace todo el cambio de estado.
CREATE TRIGGER IF NOT EXISTS inventario_alcanza BEFORE INSERT ON inventario
WHEN NEW.d_reservado > 0
BEGIN
  SELECT RAISE(ABORT, 'sin existencias')
  WHERE (SELECT COALESCE(SUM(d_existencias), 0) - COALESCE(SUM(d_reservado), 0) FROM inventario WHERE slug = NEW.slug AND etiqueta = NEW.etiqueta) < NEW.d_reservado;
END;

-- Un pedido no libera más de lo que apartó: si dos personas lo mueven a la vez (una lo envía y otra lo cancela),
-- la segunda no deja lo apartado en negativo; la base deshace su cambio y el panel pide recargar.
CREATE TRIGGER IF NOT EXISTS inventario_apartado_propio BEFORE INSERT ON inventario
WHEN NEW.d_reservado < 0 AND NEW.pedido IS NOT NULL
BEGIN
  SELECT RAISE(ABORT, 'sin apartado')
  WHERE (SELECT COALESCE(SUM(d_reservado), 0) FROM inventario WHERE pedido = NEW.pedido AND slug = NEW.slug AND etiqueta = NEW.etiqueta) + NEW.d_reservado < 0;
END;

-- Los movimientos no se cambian.
CREATE TRIGGER IF NOT EXISTS inventario_sin_cambios BEFORE UPDATE ON inventario
BEGIN
  SELECT RAISE(ABORT, 'los movimientos no se cambian');
END;
