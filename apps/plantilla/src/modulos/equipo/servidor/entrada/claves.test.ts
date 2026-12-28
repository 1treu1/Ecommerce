import { describe, expect, it } from 'vitest';
import { aBase32, claveCorrecta, codigoTotp, deBase32, firmarPaso, guardarClave, leerPaso, revisarClave, revisarTotp } from './claves';

describe('las claves del equipo', () => {
  it('se guardan con sal y se reconocen solo si son iguales', async () => {
    const g = await guardarClave('una clave larga');
    expect(g).toMatch(/^pbkdf2\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    expect(await guardarClave('una clave larga')).not.toBe(g);
    expect(await claveCorrecta('una clave larga', g)).toBe(true);
    expect(await claveCorrecta('una clave Larga', g)).toBe(false);
    expect(await claveCorrecta('x', null)).toBe(false);
  });
  it('piden un mínimo', () => {
    expect(revisarClave('corta')).toMatch(/10 caracteres/);
    expect(revisarClave('aaaaaaaaaaaa')).toMatch(/fácil/);
    expect(revisarClave('ana.perez2026!', 'ana.perez@correo.co')).toMatch(/correo/);
    expect(revisarClave('río grande 2026 azul')).toBeNull();
  });
});

describe('el segundo factor', () => {
  // RFC 6238, apéndice B: secreto "12345678901234567890" en SHA-1.
  const secreto = aBase32(new TextEncoder().encode('12345678901234567890'));
  it('convierte a base32 y de vuelta', () => {
    expect(secreto).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(new TextDecoder().decode(deBase32(secreto))).toBe('12345678901234567890');
  });
  it('da los códigos del estándar', async () => {
    expect(await codigoTotp(secreto, 1)).toBe('287082');
    expect(await codigoTotp(secreto, Math.floor(1111111109 / 30))).toBe('081804');
    expect(await codigoTotp(secreto, Math.floor(2000000000 / 30))).toBe('279037');
  });
  it('acepta el paso anterior y el siguiente, pero no un código ya usado', async () => {
    const ahora = 1111111109_000;
    expect(await revisarTotp(secreto, '081804', ahora)).toBe(Math.floor(1111111109 / 30));
    expect(await revisarTotp(secreto, '081 804', ahora + 30_000)).toBe(Math.floor(1111111109 / 30));
    expect(await revisarTotp(secreto, '081804', ahora + 90_000)).toBeNull();
    expect(await revisarTotp(secreto, '081804', ahora, Math.floor(1111111109 / 30))).toBeNull();
    expect(await revisarTotp(secreto, '12345', ahora)).toBeNull();
  });
});

describe('entre la clave y el código', () => {
  it('va un paso firmado y corto, que vence', async () => {
    const p = await firmarPaso('persona1', 1000, 'k');
    expect(await leerPaso(p, 'k', 999)).toBe('persona1');
    expect(await leerPaso(p, 'k', 1000)).toBeNull();
    expect(await leerPaso(p.replace('persona1', 'persona2'), 'k', 999)).toBeNull();
  });
});
