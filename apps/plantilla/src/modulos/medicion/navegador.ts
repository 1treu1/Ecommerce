// Avisa lo que hace el cliente: a la medición propia de la tienda (src/scripts/medicion.ts, que lo muestra
// en el embudo del panel) y a Google Tag Manager, si está puesto, para saber qué anuncio vende.
export function medir(evento: 'add_to_cart' | 'generate_lead', valor: number) {
  dispatchEvent(new CustomEvent('medir', { detail: { n: evento, v: valor } }));
  const { dataLayer } = window as typeof window & { dataLayer?: unknown[] };
  dataLayer?.push({ event: evento, value: valor, currency: 'COP' });
}
