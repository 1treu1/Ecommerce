const pesos = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });

/** 89900 → "$89.900" */
export function cop(valor: number): string {
  return '$' + pesos.format(valor);
}
