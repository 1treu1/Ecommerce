// Lo que el panel cuenta de las visitas: el resumen y el mapa de calor.
import { expect, test } from 'vitest';
import { abrirTienda } from './tienda';

const t = await abrirTienda();
const lectura = await t.persona('lectura');

const ver = (id: string, sesion: string, ruta: string, mas: Record<string, unknown> = {}, o: { ip?: string; ciudad?: string; computador?: boolean } = {}) =>
  t.pedir('/api/v', {
    cuerpo: {
      id,
      sesion,
      ruta,
      ref: '',
      utm: {},
      idioma: 'es-CO',
      ancho: o.computador ? 1400 : 390,
      alto: 800,
      duracion: 1000,
      scroll: 50,
      clics: [],
      puntos: [],
      eventos: [],
      ...mas,
    },
    ip: o.ip,
    cf: { country: 'CO', region: 'Valle del Cauca', city: o.ciudad ?? 'Cali', latitude: '3.43722', longitude: '-76.5225' },
  });

await ver('a1', 's1', '/', { ref: 'https://www.instagram.com/' });
await ver('a2', 's1', '/producto/fruta/', { eventos: [{ n: 'add_to_cart', v: 1 }], clics: [['Agregar', 2]] });
await ver('a3', 's1', '/pedido/', { eventos: [{ n: 'generate_lead', v: 1 }] });
t.pasar(86400_000);
await ver(
  'b1',
  's2',
  '/',
  {
    utm: { fuente: 'volante', medio: 'qr', campana: 'feria' },
    puntos: [
      ['m', 10, 20, 3],
      ['c', 10, 20, 1],
    ],
  },
  { ip: '190.0.0.9', ciudad: 'Pasto', computador: true },
);
await ver(
  'b2',
  's3',
  '/',
  {
    puntos: [
      ['m', 10, 20, 2],
      ['m', 30, 40, 1],
    ],
  },
  { ip: '190.0.0.8', computador: true },
);

test('el resumen cuenta vistas, sesiones, páginas, fuentes y el camino hasta WhatsApp', async () => {
  const r = (await t.pedir('/admin/api/resumen?dias=30', { como: lectura })).cuerpo;
  expect(r).toMatchObject({ dias: 30, desde: '2026-11-18', generado: t.ahora });
  expect(r.totales).toMatchObject({ vistas: 5, sesiones: 3, visitantes: 3 });
  expect(r.porDia.map((d: { dia: string; vistas: number }) => [d.dia, d.vistas])).toEqual([
    ['2026-12-16', 3],
    ['2026-12-17', 2],
  ]);
  expect(r.embudo).toEqual({ sesiones: 3, producto: 1, carrito: 1, pedido: 1, whatsapp: 1 });
  expect(r.paginas[0]).toMatchObject({ ruta: '/', vistas: 3 });
  expect(r.ciudades.map((c: { ciudad: string }) => c.ciudad)).toEqual(['Cali', 'Pasto']);
  expect(r.fuentes.map((f: { fuente: string }) => f.fuente).sort()).toEqual(['Directo o sin dato', 'instagram.com', 'volante']);
  expect(r.campanas).toEqual([{ campana: 'feria', medio: 'qr', sesiones: 1 }]);
  expect(r.clics).toEqual([{ etiqueta: 'Agregar', veces: 2 }]);
  expect(r.dispositivos).toEqual([
    { nombre: 'escritorio', sesiones: 2 },
    { nombre: 'movil', sesiones: 1 },
  ]);
  expect(Object.keys(r).sort()).toEqual([
    'campanas',
    'ciudades',
    'clics',
    'desde',
    'dias',
    'dispositivos',
    'embudo',
    'fuentes',
    'generado',
    'horas',
    'idiomas',
    'navegadores',
    'paginas',
    'paises',
    'porDia',
    'sistemas',
    'totales',
    'ultimas',
  ]);
});

test('los días se limitan entre 1 y 400', async () => {
  const dias = async (n: string) => (await t.pedir(`/admin/api/resumen?dias=${n}`, { como: lectura })).cuerpo.dias;
  expect([await dias('1'), await dias('9999'), await dias('-3'), await dias('x')]).toEqual([1, 400, 1, 30]);
});

test('el mapa de calor suma los puntos de una página y un tamaño de pantalla', async () => {
  const calor = async (q: string) => (await t.pedir(`/admin/api/calor?${q}`, { como: lectura })).cuerpo;
  expect(await calor('ruta=/&dispositivo=escritorio')).toEqual({
    ruta: '/',
    dispositivo: 'escritorio',
    tipo: 'm',
    visitas: 2,
    celdas: [
      [10, 20, 5],
      [30, 40, 1],
    ],
  });
  expect((await calor('ruta=/&tipo=c')).celdas).toEqual([[10, 20, 1]]);
  expect(await calor('ruta=/&dispositivo=movil')).toMatchObject({ visitas: 0, celdas: [] });
});

test('lo de más de 400 días se borra solo', async () => {
  t.pasar(401 * 86400_000);
  await ver('c1', 's9', '/');
  // La limpieza de la medición sigue después de responder.
  await expect.poll(async () => (await t.filas('SELECT id FROM visitas')).map((v) => v.id)).toEqual(['c1']);
});
