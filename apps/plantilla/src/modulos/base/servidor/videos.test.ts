import { describe, expect, it } from 'vitest';
import { esVideo, porPartes, rango } from './videos';

describe('qué pedazo pide el navegador', () => {
  it('lee las tres formas de pedir', () => {
    expect(rango('bytes=0-1', 100)).toEqual([0, 1]);
    expect(rango('bytes=10-', 100)).toEqual([10, 99]);
    expect(rango('bytes=-20', 100)).toEqual([80, 99]);
  });
  it('recorta el final al tamaño del archivo', () => {
    expect(rango('bytes=50-500', 100)).toEqual([50, 99]);
    expect(rango('bytes=-500', 100)).toEqual([0, 99]);
  });
  it('dice cuándo el pedazo no existe', () => {
    expect(rango('bytes=100-', 100)).toBe('fuera');
    expect(rango('bytes=9-3', 100)).toBe('fuera');
    expect(rango('bytes=-0', 100)).toBe('fuera');
  });
  it('no atiende varios pedazos ni otras unidades: va el archivo entero', () => {
    expect(rango('bytes=0-1,5-9', 100)).toBeNull();
    expect(rango('items=0-1', 100)).toBeNull();
    expect(rango('bytes=-', 100)).toBeNull();
    expect(rango(null, 100)).toBeNull();
  });
  it('solo los .mp4 pasan por aquí', () => {
    expect(esVideo('/_astro/clip.C6ClG8FA.mp4')).toBe(true);
    expect(esVideo('/_astro/clip.D6kdmMdj.webp')).toBe(false);
  });
});

describe('la respuesta por partes', () => {
  const archivo = () =>
    new Response(new Uint8Array(Array.from({ length: 100 }, (_, i) => i)), {
      status: 200,
      headers: { 'Content-Type': 'video/mp4', 'Content-Length': '100', ETag: '"abc"', 'Cache-Control': 'public, max-age=31536000, immutable' },
    });
  const pedir = (cabeceras = {}, method = 'GET') => new Request('https://tienda.example/_astro/clip.mp4', { method, headers: cabeceras });

  it('Safari pide los dos primeros bytes y recibe un 206 con solo esos dos', async () => {
    const r = await porPartes(pedir({ Range: 'bytes=0-1' }), archivo());
    expect(r.status).toBe(206);
    expect(r.headers.get('Content-Range')).toBe('bytes 0-1/100');
    expect(r.headers.get('Content-Length')).toBe('2');
    expect(r.headers.get('Accept-Ranges')).toBe('bytes');
    expect(r.headers.get('Content-Type')).toBe('video/mp4');
    expect(r.headers.get('Cache-Control')).toContain('immutable');
    expect([...new Uint8Array(await r.arrayBuffer())]).toEqual([0, 1]);
  });
  it('entrega el resto desde donde va', async () => {
    const r = await porPartes(pedir({ Range: 'bytes=95-' }), archivo());
    expect(r.status).toBe(206);
    expect([...new Uint8Array(await r.arrayBuffer())]).toEqual([95, 96, 97, 98, 99]);
  });
  it('sin Range va entero, avisando que se puede pedir por partes', async () => {
    const r = await porPartes(pedir(), archivo());
    expect(r.status).toBe(200);
    expect(r.headers.get('Accept-Ranges')).toBe('bytes');
    expect((await r.arrayBuffer()).byteLength).toBe(100);
  });
  it('un pedazo que no existe es 416', async () => {
    const r = await porPartes(pedir({ Range: 'bytes=200-' }), archivo());
    expect(r.status).toBe(416);
    expect(r.headers.get('Content-Range')).toBe('bytes */100');
  });
  it('si el archivo cambió (If-Range distinto), va entero', async () => {
    const r = await porPartes(pedir({ Range: 'bytes=0-1', 'If-Range': '"otro"' }), archivo());
    expect(r.status).toBe(200);
    expect((await r.arrayBuffer()).byteLength).toBe(100);
  });
  it('un 304 o un 404 pasan tal cual', async () => {
    const no = new Response('no', { status: 404 });
    expect(await porPartes(pedir({ Range: 'bytes=0-1' }), no)).toBe(no);
  });
});
