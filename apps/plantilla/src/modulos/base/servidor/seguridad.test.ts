import { describe, expect, it } from 'vitest';
import { iguales, sellar, selloValido } from './seguridad';

describe('los sellos', () => {
  it('detectan una fila cambiada', async () => {
    const fila = { referencia: '261212-ABCD', documento: 'datos', acepto: 1 };
    const s = await sellar(fila, 'secreto');
    expect(await selloValido(fila, s, 'secreto')).toBe(true);
    expect(await selloValido({ ...fila, acepto: 0 }, s, 'secreto')).toBe(false);
    expect(await selloValido(fila, s, 'otro')).toBe(false);
  });
  it('comparan textos', async () => {
    expect(await iguales('abc', 'abc')).toBe(true);
    expect(await iguales('abc', 'abd')).toBe(false);
  });
});
