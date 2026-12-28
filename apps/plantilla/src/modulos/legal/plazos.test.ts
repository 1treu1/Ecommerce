import { describe, expect, it } from 'vitest';
import { venceEl } from './plazos';

describe('los plazos de respuesta', () => {
  it('cuentan días hábiles de Colombia', () => {
    // Viernes 11 de diciembre de 2026: 10 días hábiles → viernes 25 es Navidad, así que lunes 28.
    expect(venceEl('datos-consulta', new Date('2026-12-11T15:00:00Z'))).toBe('2026-12-28');
    expect(venceEl('reclamo', new Date('2026-12-11T15:00:00Z'))).toBe('2027-01-05');
  });
});
