// Limpiar lo que llega escrito y armar lo que sale (HTML y hojas de cálculo).

/** Sin caracteres raros y con tope. Respeta los saltos de línea. Si no es texto, vacío. */
export const textoLimpio = (v: unknown, max: number): string =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u0008\u000b-\u001f]/g, '')
        .trim()
        .slice(0, max)
    : '';

/** Igual, pero en una sola línea: los saltos se vuelven espacios. */
export const textoEnLinea = (v: unknown, max: number): string =>
  typeof v === 'string'
    ? v
        .replace(/[\u0000-\u001f]/g, ' ')
        .trim()
        .slice(0, max)
    : '';

const ENTIDADES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapar = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

// Los números van tal cual (un -2 es un número para Excel); a los textos que empiezan como fórmula se les antepone '.
const celda = (v: unknown) => {
  if (typeof v === 'number') return String(v);
  const s = v == null ? '' : String(v);
  return /[",;\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s;
};

/** Una hoja para Excel en español: punto y coma, CRLF y la marca que le dice que es UTF-8. */
export const hojaCsv = (campos: readonly string[], filas: unknown[][]) => '﻿' + [campos.join(';'), ...filas.map((f) => f.map(celda).join(';'))].join('\r\n');

/** "16/12/2026, 10:00:05 a. m.", en hora de Colombia. */
export const fechaYHora = (t: number) => new Date(t).toLocaleString('es-CO', { timeZone: 'America/Bogota' });
