import { describe, expect, test } from 'vitest';
import { calendario, diaHace, enColombia, enPalabras, esHabil, festivos, hoyEnColombia, sumarHabiles } from './fechas';

const f = (s: string) => new Date(s + 'T00:00:00Z');
const s = (d: Date) => d.toISOString().slice(0, 10);

describe('festivos de Colombia', () => {
  test('2026 tiene los 18 festivos oficiales', () => {
    expect([...festivos(2026)].sort()).toEqual([
      '2026-01-01',
      '2026-01-12',
      '2026-03-23',
      '2026-04-02',
      '2026-04-03',
      '2026-05-01',
      '2026-05-18',
      '2026-06-08',
      '2026-06-15',
      '2026-06-29',
      '2026-07-20',
      '2026-08-07',
      '2026-08-17',
      '2026-10-12',
      '2026-11-02',
      '2026-11-16',
      '2026-12-08',
      '2026-12-25',
    ]);
  });

  test('un festivo que cae en lunes no se mueve', () => {
    expect(festivos(2026).has('2026-06-29')).toBe(true);
  });
});

describe('días hábiles', () => {
  test('sábado, domingo y festivo no cuentan', () => {
    expect(esHabil(f('2026-12-12'))).toBe(false);
    expect(esHabil(f('2026-12-13'))).toBe(false);
    expect(esHabil(f('2026-12-25'))).toBe(false);
    expect(esHabil(f('2026-12-09'))).toBe(true);
  });

  test('salta el fin de semana', () => {
    expect(s(sumarHabiles(f('2026-12-11'), 1))).toBe('2026-12-14');
  });

  test('salta Navidad', () => {
    expect(s(sumarHabiles(f('2026-12-24'), 1))).toBe('2026-12-28');
  });

  test('un pedido del miércoles 9 de diciembre llega entre el viernes y el martes', () => {
    const c = calendario(f('2026-12-09'), [2, 4]);
    expect([s(c.sale), s(c.desde), s(c.hasta)]).toEqual(['2026-12-10', '2026-12-11', '2026-12-15']);
  });
});

test('a las 11 de la noche en Bogotá todavía es hoy', () => {
  expect(s(hoyEnColombia(new Date('2026-12-10T04:00:00Z')))).toBe('2026-12-09');
});

test('la fecha se lee en español', () => {
  expect(enPalabras(f('2026-12-11'))).toBe('viernes 11 de diciembre');
});

describe('la hora de Colombia', () => {
  test('resta cinco horas a la hora universal', () => {
    expect(enColombia(Date.UTC(2026, 11, 12, 3, 30))).toEqual({ dia: '2026-12-11', hora: 22 });
    expect(enColombia(Date.UTC(2026, 11, 12, 15, 0))).toEqual({ dia: '2026-12-12', hora: 10 });
  });
  test('cuenta los días hacia atrás', () => {
    expect(diaHace(Date.UTC(2026, 11, 12, 15), 29)).toBe('2026-11-13');
  });
});
