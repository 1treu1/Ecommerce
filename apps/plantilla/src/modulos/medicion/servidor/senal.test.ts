import { describe, expect, it } from 'vitest';
import { dispositivo, esRobot, limpiar, referente, sumarPuntos } from './senal';

const base = { id: 'a1-b2', sesion: 's-1', ruta: '/producto/helado/' };

describe('quién visita', () => {
  const chromeAndroid = 'Mozilla/5.0 (Linux; Android 14; SM-A146M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';

  it('no cuenta robots ni vistas previas de enlaces', () => {
    expect(esRobot('Googlebot/2.1')).toBe(true);
    expect(esRobot('WhatsApp/2.23')).toBe(true);
    expect(esRobot('')).toBe(true);
    expect(esRobot(chromeAndroid)).toBe(false);
  });
  it('decide la pantalla por el ancho', () => {
    expect(dispositivo(390)).toBe('movil');
    expect(dispositivo(820)).toBe('tableta');
    expect(dispositivo(1280)).toBe('escritorio');
  });
  it('guarda solo el dominio de otro sitio', () => {
    expect(referente('https://www.facebook.com/algo?x=1', 'tienda.example')).toBe('facebook.com');
    expect(referente('https://tienda.example/pedido/', 'tienda.example')).toBeNull();
    expect(referente('', 'tienda.example')).toBeNull();
  });
});

describe('lo que manda el navegador', () => {
  it('acepta una visita bien formada', () => {
    const m = limpiar({
      ...base,
      ancho: 390,
      duracion: 12000,
      scroll: 140,
      utm: { fuente: 'facebook', campana: 'diciembre' },
      clics: [['Agregar al carrito', 2]],
      puntos: [['c', 50, 300, 1]],
      eventos: [{ n: 'add_to_cart', v: 64000 }],
    });
    expect(m).toMatchObject({ ...base, ancho: 390, duracion: 12000, scroll: 100, utm_fuente: 'facebook', utm_campana: 'diciembre' });
    expect(m?.clics).toEqual([['Agregar al carrito', 2]]);
    expect(m?.puntos).toEqual([['c', 50, 300, 1]]);
    expect(m?.eventos).toEqual([{ n: 'add_to_cart', v: 64000 }]);
  });
  it('descarta lo que no es de la tienda', () => {
    expect(limpiar(null)).toBeNull();
    expect(limpiar({ ...base, ruta: 'https://otro.com/' })).toBeNull();
    expect(limpiar({ ...base, id: 'x; DROP TABLE visitas' })).toBeNull();
  });
  it('pone tope a las listas y quita lo raro', () => {
    const m = limpiar({
      ...base,
      puntos: [...Array(2000).fill(['m', 10, 10, 1]), ['m', 'a', 2, 1]],
      eventos: [
        { n: 'Hola Mundo', v: 1 },
        { n: 'generate_lead', v: 'x' },
      ],
    });
    expect(m?.puntos).toHaveLength(1500);
    expect(m?.eventos).toEqual([{ n: 'generate_lead', v: 0 }]);
  });
});

describe('el mapa de calor', () => {
  it('suma las celdas de varias visitas y separa mouse de toques', () => {
    const filas = [
      JSON.stringify([
        ['m', 10, 20, 3],
        ['c', 10, 20, 1],
      ]),
      JSON.stringify([
        ['m', 10, 20, 2],
        ['m', 99, 1000, 1],
      ]),
      'no es json',
    ];
    expect(sumarPuntos(filas, 'm').sort()).toEqual([
      [10, 20, 5],
      [99, 1000, 1],
    ]);
    expect(sumarPuntos(filas, 'c')).toEqual([[10, 20, 1]]);
  });
});
