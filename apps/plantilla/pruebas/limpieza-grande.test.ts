// Una noche con muchos pedidos por borrar. La base acepta 100 valores por consulta, y una tanda de pedidos de prueba o
// sin confirmar puede pasar de ahí: la limpieza no puede depender de cuántos sean.
import { expect, test } from 'vitest';
import { abrirTienda } from './tienda';

const t = await abrirTienda();
const CUANTOS = 150;
const DIA = 86400_000;

test('borra y deja sin datos más de 100 pedidos en la misma noche', async () => {
  const nuevo = (numero: string, estado: string, creado: number) =>
    t.db
      .prepare(
        `INSERT INTO pedidos (numero, codigo, creado, actualizado, estado, nombre, celular, municipio, departamento, lineas, subtotal, valor_envio, total)
         VALUES (?, 'codigo', ?, ?, ?, 'Ana Prueba', '3001234567', 'Bogotá', 'Bogotá', '[]', 1, 0, 1)`,
      )
      .bind(numero, creado, creado, estado);
  const numeros = Array.from({ length: CUANTOS }, (_, i) => String(i).padStart(4, '0'));
  await t.db.batch(numeros.flatMap((n) => [nuevo(`N-${n}`, 'nuevo', t.ahora - 40 * DIA), nuevo(`C-${n}`, 'cancelado', t.ahora - 4 * 365 * DIA)]));
  await t.limpieza();
  expect(await t.filas('SELECT estado, nombre, COUNT(*) AS n FROM pedidos GROUP BY estado, nombre')).toEqual([
    { estado: 'cancelado', nombre: 'Anonimizado', n: CUANTOS },
  ]);
  expect(await t.filas("SELECT detalle FROM actividad WHERE accion = 'tarea.limpieza'")).toEqual([
    { detalle: `${CUANTOS} pedidos borrados, ${CUANTOS} anonimizados` },
  ]);
});
