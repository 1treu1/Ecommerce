-- Un pedido sale de cada estado una sola vez (los estados no tienen vuelta atrás: src/lib/estados.ts).
-- Si dos personas lo mueven a la vez (una lo envía y otra lo cancela), el segundo cambio choca aquí y la base
-- deshace todo lo suyo, también lo del inventario; el panel le pide recargar el pedido.
CREATE UNIQUE INDEX IF NOT EXISTS pedido_sale_una_vez ON pedido_historial (numero, de) WHERE de IS NOT NULL;
