/** "300 123 4567" → "3001234567". Devuelve null si no es un celular colombiano. */
export function celular(texto: string): string | null {
  const solo = texto.replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
  return /^3\d{9}$/.test(solo) ? solo : null;
}

export const enlaceWhatsApp = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
