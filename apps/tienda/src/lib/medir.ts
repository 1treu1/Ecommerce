// Le avisa a Google Tag Manager lo que hace el cliente, para saber qué anuncio vende.
// Si no hay Tag Manager, no hace nada.
export function medir(evento: 'add_to_cart' | 'generate_lead', valor: number) {
  const { dataLayer } = window as typeof window & { dataLayer?: unknown[] };
  dataLayer?.push({ event: evento, value: valor, currency: 'COP' });
}
