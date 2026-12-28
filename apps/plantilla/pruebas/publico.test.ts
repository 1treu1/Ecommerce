// Lo que ve cualquiera que entra a la tienda: los archivos, los precios de hoy, los videos por partes, la
// medición de visitas y las versiones guardadas de las políticas.
import { describe, expect, test } from 'vitest';
import { DULCE, FRUTA, VIDEO } from './archivos';
import { abrirTienda, pedidoDe } from './tienda';

const t = await abrirTienda();
const dueno = await t.persona('dueno');

describe('los archivos', () => {
  test('www va a la dirección sin www, con el mismo camino', async () => {
    const r = await t.pedir('https://www.tienda.example/pedido/?a=1');
    expect(r.estado).toBe(301);
    expect(r.cabeceras.location).toBe('https://tienda.example/pedido/?a=1');
  });

  test('http va a la dirección segura, en un solo salto, también el panel y las rutas de la tienda', async () => {
    for (const ruta of ['/', '/pedido/?a=1', '/admin/', '/api/versiones']) {
      for (const www of ['', 'www.']) {
        const r = await t.pedir(`http://${www}tienda.example${ruta}`);
        expect([r.estado, r.cabeceras.location]).toEqual([301, `https://tienda.example${ruta}`]);
      }
    }
  });

  test('lo que no es del Worker sale tal cual, también el 404 y el «ya lo tengo»', async () => {
    expect((await t.pedir('/robots.txt')).texto).toBe('User-agent: *');
    expect((await t.pedir('/no-existe')).estado).toBe(404);
    expect((await t.pedir('/', { cabeceras: { 'if-none-match': '"de-dist"' } })).estado).toBe(304);
    expect((await t.pedir('/', { metodo: 'HEAD' })).estado).toBe(200);
  });

  test('los videos salen por partes, como los pide Safari', async () => {
    const entero = await t.pedir('/_astro/clip.mp4');
    expect([entero.estado, entero.bytes.length, entero.cabeceras['accept-ranges']]).toEqual([200, 1000, 'bytes']);
    const parte = await t.pedir('/_astro/clip.mp4', { cabeceras: { range: 'bytes=0-1' } });
    expect([parte.estado, parte.cabeceras['content-range'], [...parte.bytes]]).toEqual([206, 'bytes 0-1/1000', [...VIDEO.slice(0, 2)]]);
    const final = await t.pedir('/_astro/clip.mp4', { cabeceras: { range: 'bytes=-10' } });
    expect([final.estado, final.bytes.length]).toEqual([206, 10]);
    const fuera = await t.pedir('/_astro/clip.mp4', { cabeceras: { range: 'bytes=5000-' } });
    expect([fuera.estado, fuera.cabeceras['content-range']]).toEqual([416, 'bytes */1000']);
    expect((await t.pedir('/_astro/clip.mp4', { cabeceras: { range: 'bytes=0-1', 'if-range': '"otro"' } })).estado).toBe(200);
  });
});

describe('los precios de hoy', () => {
  test('sin cambios en el panel, todo sale como se publicó', async () => {
    for (const ruta of ['/', '/producto/fruta/', '/catalogo.json', '/catalogo.xml', '/llms.txt'])
      expect((await t.pedir(ruta)).cabeceras.etag).toBe('"de-dist"');
  });

  test('un cambio del panel llega a la página, al catálogo, al de Meta y Google y al resumen para asistentes', async () => {
    const r = await t.pedir('/admin/api/productos/fruta', { metodo: 'PUT', como: dueno, cuerpo: { precios: { '1 kg': 14000 }, agotadas: ['500 g'] } });
    expect(r.cuerpo.cambios).toEqual(['500 g agotada', '1 kg: $13.500 → $14.000']);

    const catalogo = await t.pedir('/catalogo.json');
    expect(catalogo.cabeceras.etag).toBeUndefined();
    expect(catalogo.cuerpo[0].presentaciones).toEqual([{ ...FRUTA.presentaciones[1], precio: 14000 }]);
    expect(catalogo.cuerpo[2]).toEqual(DULCE);

    const ficha = await t.pedir('/producto/fruta/', { cabeceras: { 'if-none-match': '"de-dist"' } });
    expect(ficha.estado).toBe(200);
    expect(ficha.texto).toContain('id="catalogo-vivo"');
    expect(ficha.texto).toContain('<dd data-lista-precios="fruta">1 kg: $14.000</dd>');
    expect(ficha.texto).toContain('"price":14000');
    expect(ficha.texto).toContain('astro-island[ssr] [data-producto="fruta"]{visibility:hidden}');

    expect((await t.pedir('/')).texto).toContain('<span data-desde="fruta">$14.000</span>');
    expect((await t.pedir('/catalogo.xml')).texto).toContain('<g:id>fruta-500</g:id><g:price>7000 COP</g:price><g:availability>out_of_stock</g:availability>');
    expect((await t.pedir('/llms.txt')).texto).toContain('1 kg $14.000');
    expect((await t.pedir('/robots.txt')).cabeceras.etag).toBe('"de-dist"');
  });

  test('volver a lo de los archivos deja todo como estaba', async () => {
    expect((await t.pedir('/admin/api/productos/fruta', { metodo: 'DELETE', como: dueno })).cuerpo.ajuste).toBeNull();
    expect((await t.pedir('/producto/fruta/')).cabeceras.etag).toBe('"de-dist"');
  });
});

describe('las visitas', () => {
  const visita = (cambios: Record<string, unknown> = {}) => ({
    id: 'visita-1',
    sesion: 'sesion-1',
    ruta: '/producto/fruta/',
    ref: 'https://www.google.com/search?q=fruta',
    utm: { fuente: 'instagram', medio: 'social', campana: 'diciembre' },
    idioma: 'es-CO',
    ancho: 390,
    alto: 844,
    duracion: 1500,
    scroll: 40,
    clics: [['Agregar', 2]],
    puntos: [['m', 50, 100, 3]],
    eventos: [{ n: 'add_to_cart', v: 13500 }],
    ...cambios,
  });
  const cf = { country: 'CO', region: 'Valle del Cauca', city: 'Cali', latitude: '3.43722', longitude: '-76.5225' };

  test('se guarda una fila por página vista, sin la IP ni el texto del navegador, y la siguiente señal la actualiza', async () => {
    expect((await t.pedir('/api/v', { cuerpo: visita(), cf })).estado).toBe(204);
    await t.pedir('/api/v', { cuerpo: visita({ duracion: 900, scroll: 80, clics: [], puntos: [], eventos: [] }), cf });
    const [v, ...otras] = await t.filas('SELECT * FROM visitas');
    expect(otras).toEqual([]);
    expect(v).toMatchObject({
      duracion: 1500,
      scroll: 80,
      clics: '[["Agregar",2]]',
      ciudad: 'Cali',
      lat: 3.44,
      dispositivo: 'movil',
      navegador: 'Chrome',
      sistema: 'Android',
      dia: '2026-12-16',
      hora: 10,
    });
    expect(JSON.stringify(v)).not.toContain('190.0.0.1');
    expect(JSON.stringify(v)).not.toContain('Mozilla');
  });

  test('otra sesión no puede cambiar una visita ajena', async () => {
    await t.pedir('/api/v', { cuerpo: visita({ sesion: 'intrusa', duracion: 9999 }), cf });
    expect(await t.filas('SELECT sesion, duracion FROM visitas')).toEqual([{ sesion: 'sesion-1', duracion: 1500 }]);
  });

  test('lo que no sirve se descarta en silencio: robots, GET, datos malos o muy grandes', async () => {
    for (const o of [
      { cuerpo: visita({ id: 'robot' }), cabeceras: { 'user-agent': 'Googlebot/2.1' } },
      { metodo: 'GET' },
      { cuerpo: 'no es json' },
      { cuerpo: visita({ id: 'mala', ruta: 'sin-barra' }) },
      { cuerpo: visita({ id: 'grande', idioma: 'x'.repeat(70_000) }) },
    ])
      expect((await t.pedir('/api/v', o)).estado).toBe(204);
    expect(await t.filas('SELECT COUNT(*) AS n FROM visitas')).toEqual([{ n: 1 }]);
  });

  test('cada día tiene una sal nueva: la de ayer se borra', async () => {
    const ayer = await t.filas('SELECT dia, sal FROM sales');
    t.pasar(86400_000);
    await t.pedir('/api/v', { cuerpo: visita({ id: 'visita-2' }), cf });
    await t.pedir('/api/v', { cuerpo: visita({ id: 'visita-3', ancho: 1400 }), ip: '190.0.0.2' });
    const hoy = await t.filas('SELECT dia, sal FROM sales');
    expect([ayer.length, hoy.length, hoy[0].dia]).toEqual([1, 1, '2026-12-17']);
    expect(hoy[0].sal).not.toBe(ayer[0].sal);
    const huellas = (await t.filas('SELECT visitante FROM visitas')).map((v) => v.visitante);
    expect(new Set(huellas).size).toBe(3);
  });
});

describe('las versiones de las políticas', () => {
  test('salen las guardadas, y con la huella, su texto', async () => {
    await t.pedir('/api/pedidos', { cuerpo: pedidoDe() });
    const lista = await t.pedir('/api/versiones');
    expect(lista.cabeceras['cache-control']).toBe('public, max-age=300');
    const terminos = lista.cuerpo.versiones.find(
      (v: { version: string; documento: string }) => v.version === '1 de enero de 2026' && v.documento === 'terminos',
    );
    expect(Object.keys(terminos).sort()).toEqual(['documento', 'huella', 'version', 'visto']);
    const una = await t.pedir(`/api/versiones?h=${terminos.huella}`);
    expect(una.cuerpo.texto).toBe('terminos\nPrimer párrafo de terminos con un enlace & más.\nUno\nDos <tres> "cuatro" \'cinco\'');
  });

  test('una huella mal escrita o que no está responde 404; otro método, 405', async () => {
    expect((await t.pedir('/api/versiones?h=abc')).estado).toBe(404);
    expect((await t.pedir(`/api/versiones?h=${'a'.repeat(64)}`)).estado).toBe(404);
    expect((await t.pedir('/api/versiones', { metodo: 'POST', cuerpo: {} })).estado).toBe(405);
  });
});
