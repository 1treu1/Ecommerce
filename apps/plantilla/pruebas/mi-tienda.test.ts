// Un pedido completo con la ficha de verdad de esta tienda (R3): cada producto, a la ciudad de donde sale y a otra.
// Las demás pruebas usan la tienda de muestra; esta no. Lee los productos de lo construido (dist/catalogo.json), así
// que va después de `npm run build`:   npm run probar-tienda
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { servicios } from '../src/data/envios';
import { cargaDe, type ProductoCatalogo } from '../src/modulos/carrito';
import { cotizar, leerMunicipios, type DatosMunicipios, type Municipio } from '../src/modulos/envios';
import datos from '../src/modulos/envios/datos/municipios.json';
import { negocio } from '../src/negocio';
import { ARCHIVOS } from './archivos';
import { RAIZ } from './muestra';
import { abrirTienda, pedidoDe } from './tienda';

const publicado = join(RAIZ, 'dist', 'catalogo.json');
if (!existsSync(publicado)) throw new Error('Falta dist/catalogo.json: corre `npm run build` antes de `npm run probar-tienda`.');
const catalogo: ProductoCatalogo[] = JSON.parse(readFileSync(publicado, 'utf8'));

const municipios = leerMunicipios(datos as DatosMunicipios);
const municipio = (codigo: string) => municipios.find((m) => m.codigo === codigo)!;
const origen = municipio(negocio.origen.codigo);
// La otra ciudad: Bogotá, o Medellín si la tienda es de Bogotá.
const otra = municipio(origen.codigo === '11001' ? '05001' : '11001');

const t = await abrirTienda('', {
  deVerdad: true,
  archivos: { ...ARCHIVOS, '/catalogo.json': ['application/json', JSON.stringify(catalogo)] },
});

/** Pide una unidad de la primera presentación por la opción más barata, y la compara con lo que guardó el servidor. */
async function pedir(p: ProductoCatalogo, destino: Municipio) {
  const x = p.presentaciones[0];
  const carga = cargaDe([{ conservacion: p.conservacion, pesoGramos: x.pesoGramos, cantidad: 1 }]);
  const [opcion] = cotizar(destino, carga, servicios, negocio.frio).opciones;
  if (!opcion) return null;
  const pedido = pedidoDe(
    { lineas: [{ slug: p.slug, presentacion: x.etiqueta, cantidad: 1, precio: x.precio }], destino: destino.codigo, envio: opcion.servicioId },
    { mayorDeEdad: true },
  );
  const r = await t.pedir('/api/pedidos', { cuerpo: pedido });
  expect([r.estado, r.cuerpo]).toEqual([200, { ok: true, numero: pedido.numero }]);
  const [fila] = await t.filas('SELECT subtotal, valor_envio, total, envio FROM pedidos WHERE numero = ?', pedido.numero);
  expect(JSON.parse(fila.envio).servicioId).toBe(opcion.servicioId);
  expect([fila.subtotal, fila.valor_envio, fila.total]).toEqual([x.precio, opcion.total, x.precio + opcion.total]);
  return opcion;
}

const disponibles = catalogo.filter((p) => p.disponible);

describe(`${negocio.nombre}, con su ficha de verdad`, () => {
  test('tiene productos para pedir', () => {
    expect(disponibles.length).toBeGreaterThan(0);
  });

  test.each(disponibles.map((p) => [p.nombre, p] as const))(`%s se puede pedir en ${origen.nombre}`, async (_, p) => {
    const opcion = await pedir(p, origen);
    expect(opcion, `Ningún servicio de src/data/envios.ts llega a ${origen.nombre} para «${p.nombre}».`).not.toBeNull();
  });

  test(`algo llega a ${otra.nombre}, y lo que llega cuadra con el servidor`, async () => {
    const llegan = [];
    for (const p of disponibles) if (await pedir(p, otra)) llegan.push(p.slug);
    expect(llegan.length, `Ningún producto llega a ${otra.nombre}: revisa los servicios en src/data/envios.ts.`).toBeGreaterThan(0);
  });
});
