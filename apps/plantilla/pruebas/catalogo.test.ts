// Los productos desde el panel: precios, agotados y fotos (que van a R2 y salen en la ficha del producto).
import { describe, expect, test } from 'vitest';
import { abrirTienda } from './tienda';

const t = await abrirTienda();
const dueno = await t.persona('dueno');
const ventas = await t.persona('ventas');

const guardar = (slug: string, cuerpo: unknown) => t.pedir(`/admin/api/productos/${slug}`, { metodo: 'PUT', como: dueno, cuerpo });

describe('precios y agotados', () => {
  test('el panel ve lo de los archivos, lo cambiado y cómo está hoy', async () => {
    await guardar('fruta', { precios: { '1 kg': 14000, '500 g': 7000 } });
    const { productos, cambios } = (await t.pedir('/admin/api/productos', { como: ventas })).cuerpo;
    expect(productos.map((p: { base: { slug: string }; ajuste: unknown }) => [p.base.slug, p.ajuste])).toEqual([
      ['fruta', { precios: { '1 kg': 14000 } }],
      ['licor', null],
      ['dulce', null],
    ]);
    expect(productos[0].hoy.presentaciones[1].precio).toBe(14000);
    expect(cambios).toMatchObject([{ slug: 'fruta', texto: '1 kg: $13.500 → $14.000', nombre: 'Persona dueno' }]);
  });

  test('guardar lo mismo no deja otro cambio', async () => {
    expect((await guardar('fruta', { precios: { '1 kg': 14000 } })).cuerpo).toMatchObject({ ok: true, cambios: [] });
    expect(await t.filas('SELECT COUNT(*) AS n FROM cambios')).toEqual([{ n: 1 }]);
  });

  test.each([
    ['fruta', { precios: { '1 kg': 10 } }, 400, 'El precio de 1 kg debe ser un número entero entre $1.000 y $5.000.000.'],
    ['fruta', { precios: { '9 kg': 9000 } }, 400, 'Fruta congelada no tiene la presentación 9 kg.'],
    ['fruta', { disponible: 'sí' }, 400, 'La disponibilidad debe ser sí o no.'],
    ['fruta', 'no es json', 400, 'Faltan los datos del producto.'],
    ['otro', {}, 404, 'Ese producto no existe.'],
  ])('%s con %j no se guarda', async (slug, cuerpo, estado, error) => {
    const r = await guardar(slug, cuerpo);
    expect([r.estado, r.cuerpo]).toEqual([estado, { error }]);
  });
});

describe('fotos', () => {
  const API = '/admin/api/fotos/fruta';
  const foto = (cambios: Record<string, string | null> = {}, tipo = 'image/webp', anchos = [200, 800]) => {
    const f = new FormData();
    const datos: Record<string, string | null> = {
      alt: 'Una canasta con fruta',
      origen: 'La tomó el equipo',
      permiso: 'equipo',
      pie: 'En la planta',
      derecho: '1',
      ancho: '800',
      alto: '600',
      ...cambios,
    };
    for (const [k, v] of Object.entries(datos)) if (v !== null) f.set(k, v);
    for (const w of anchos) f.set(`foto-${w}`, new File([new Uint8Array(w)], `${w}.webp`, { type: tipo }));
    return f;
  };
  const subir = (f: FormData) => t.pedir(API, { como: dueno, cuerpo: f });
  let id = '';

  test('subir una foto la guarda en R2, la pone al final y la muestra en la ficha', async () => {
    const r = await subir(foto());
    expect(r.cuerpo).toEqual({ ok: true, id: expect.stringMatching(/^subida-[\w-]{16}$/) });
    id = r.cuerpo.id.replace('subida-', '');
    const lista = (await t.pedir(API, { como: dueno })).cuerpo;
    expect(lista).toMatchObject({ slug: 'fruta', nombre: 'Fruta congelada', ocultas: [], r2: true });
    expect(lista.fotos.map((f: { id: string }) => f.id)).toEqual(['archivo-0', 'archivo-1', `subida-${id}`]);
    expect(lista.fotos[2]).toMatchObject({
      alt: 'Una canasta con fruta',
      origen: 'La tomó el equipo',
      permisoNombre: 'Tomada por el equipo de la tienda',
      deArchivo: false,
    });

    const archivo = await t.pedir(`/fotos/${id}-800.webp`);
    expect([archivo.estado, archivo.bytes.length, archivo.cabeceras['content-type'], archivo.cabeceras['cache-control']]).toEqual([
      200,
      800,
      'image/webp',
      'public, max-age=31536000, immutable',
    ]);
    const ficha = (await t.pedir('/producto/fruta/')).texto;
    expect(ficha).toContain(`/fotos/${id}-800.webp`);
    expect(ficha).toContain('En la planta');
  });

  test.each([
    [{ alt: 'Foto' }, 'Describe qué se ve en la foto (mínimo 5 letras).'],
    [{ origen: '' }, 'Escribe quién tomó la foto o de dónde salió.'],
    [{ permiso: 'ninguno' }, 'Elige con qué permiso se usa la foto.'],
    [{ permiso: 'abierta', pie: '' }, 'Con licencia abierta, el pie debe llevar el crédito y la licencia.'],
    [{ derecho: null }, 'Confirma que la tienda tiene derecho a usar la foto.'],
    [{ ancho: 'x' }, 'Faltan las medidas de la foto.'],
  ])('sin lo que hace falta no se sube: %j', async (cambios, error) => {
    const r = await subir(foto(cambios));
    expect([r.estado, r.cuerpo]).toEqual([400, { error }]);
  });

  test('tampoco sin archivo, de otro tipo o demasiado pesada', async () => {
    expect((await subir(foto({}, 'image/webp', []))).cuerpo).toEqual({ error: 'No llegó la foto.' });
    expect((await subir(foto({}, 'image/png'))).cuerpo).toEqual({ error: 'La foto debe llegar en WebP o JPEG.' });
    const pesada = foto();
    pesada.set('foto-1600', new File([new Uint8Array(6 * 1024 * 1024 + 1)], 'x.webp', { type: 'image/webp' }));
    expect((await subir(pesada)).cuerpo).toEqual({ error: 'La foto es demasiado pesada.' });
  });

  test('cambiar el orden y ocultar las de los archivos; siempre queda una', async () => {
    const orden = (cuerpo: unknown) => t.pedir(`${API}/orden`, { metodo: 'PUT', como: dueno, cuerpo });
    expect((await orden({ orden: [`subida-${id}`, 'archivo-1', 'archivo-0', 'inventada'], ocultas: ['archivo-0', `subida-${id}`] })).cuerpo).toEqual({
      ok: true,
    });
    const lista = (await t.pedir(API, { como: dueno })).cuerpo;
    expect([lista.fotos.map((f: { id: string }) => f.id), lista.ocultas]).toEqual([[`subida-${id}`, 'archivo-1', 'archivo-0'], ['archivo-0']]);
    expect((await orden({ orden: ['archivo-0'], ocultas: ['archivo-0'] })).estado).toBe(400);
    expect((await orden('no es json')).estado).toBe(400);
  });

  test('cambiar los datos y borrar', async () => {
    const una = `${API}/${id}`;
    expect((await t.pedir(una, { metodo: 'PATCH', como: dueno, cuerpo: { alt: 'x' } })).estado).toBe(400);
    expect((await t.pedir(una, { metodo: 'PATCH', como: dueno, cuerpo: { permiso: 'abierta', pie: '' } })).estado).toBe(400);
    expect((await t.pedir(una, { metodo: 'PATCH', como: dueno, cuerpo: { alt: 'Otra descripción' } })).cuerpo).toEqual({ ok: true });
    expect(await t.filas('SELECT alt, pie, permiso FROM fotos')).toEqual([{ alt: 'Otra descripción', pie: 'En la planta', permiso: 'equipo' }]);
    expect((await t.pedir(una, { metodo: 'DELETE', como: dueno })).cuerpo).toEqual({ ok: true });
    expect((await t.pedir(`/fotos/${id}-800.webp`)).estado).toBe(404);
    expect((await t.pedir(una, { metodo: 'DELETE', como: dueno })).cuerpo).toEqual({ error: 'Esa foto no existe.' });
    expect((await t.filas('SELECT accion FROM actividad WHERE objeto = ? ORDER BY t', 'fruta')).map((a) => a.accion)).toEqual([
      'producto.cambiar',
      'foto.subir',
      'foto.orden',
      'foto.cambiar',
      'foto.borrar',
    ]);
  });

  test('lo que no existe', async () => {
    expect((await t.pedir('/admin/api/fotos/otro', { como: dueno })).cuerpo).toEqual({ error: 'Ese producto no existe.' });
    expect((await t.pedir('/admin/api/fotos/fruta/a/b', { como: dueno })).estado).toBe(404);
    expect((await t.pedir('/fotos/no-existe-800.webp')).texto).toBe('No existe');
    expect((await t.pedir('/fotos/algo.png')).estado).toBe(404);
  });
});
