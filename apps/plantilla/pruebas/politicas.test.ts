// Cada noche la tienda archiva la versión publicada de cada política, aunque nadie la haya aceptado todavía: así se
// puede leer la que valía cualquier día (Ley 1480, artículo 50, literal d). La que no está publicada no se inventa.
import { describe, expect, test } from 'vitest';
import { ARCHIVOS, politica } from './archivos';
import { abrirTienda } from './tienda';

const DIA = 86400_000;
const HTML = 'text/html; charset=utf-8';
const CINCO = ['cambios', 'cookies', 'datos', 'envios', 'terminos'];

const t = await abrirTienda('', {
  archivos: {
    ...ARCHIVOS,
    ...Object.fromEntries(['cambios', 'envios', 'cookies'].map((n) => [`/politicas/${n}/`, [HTML, politica(n)] as [string, string]])),
  },
});
const guardadas = () => t.filas('SELECT documento, version, huella, visto FROM textos_legales ORDER BY documento');

describe('el archivo de las políticas', () => {
  test('antes de la primera noche no hay ninguna versión guardada', async () => {
    expect(await guardadas()).toEqual([]);
    expect((await t.pedir('/api/versiones')).cuerpo).toEqual({ versiones: [] });
  });

  test('la primera noche guarda las cinco, aunque nadie haya pedido nada', async () => {
    await t.limpieza();
    const filas = await guardadas();
    expect(filas.map((f) => f.documento)).toEqual(CINCO);
    for (const f of filas) {
      expect(f.version).toBe('1 de enero de 2026');
      expect(f.huella).toMatch(/^[a-f0-9]{64}$/);
    }
    const lista = (await t.pedir('/api/versiones')).cuerpo.versiones;
    expect(lista.map((v: { documento: string }) => v.documento)).toEqual(CINCO);
    const envios = await t.pedir(`/api/versiones?h=${filas.find((f) => f.documento === 'envios')!.huella}`);
    expect(envios.cuerpo.texto).toBe('envios\nPrimer párrafo de envios con un enlace & más.\nUno\nDos <tres> "cuatro" \'cinco\'');
  });

  test('las noches siguientes no la repiten ni le cambian el día en que la vio', async () => {
    const antes = await guardadas();
    t.pasar(DIA);
    await t.limpieza();
    expect(await guardadas()).toEqual(antes);
  });
});

test('una política que no está publicada no se archiva, y la noche termina bien', async () => {
  const sinTodas = await abrirTienda();
  await sinTodas.limpieza();
  expect((await sinTodas.filas('SELECT documento FROM textos_legales ORDER BY documento')).map((f) => f.documento)).toEqual(['datos', 'terminos']);
});
