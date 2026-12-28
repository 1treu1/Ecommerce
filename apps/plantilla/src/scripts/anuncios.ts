// Los anuncios: el aviso de cookies y Google Tag Manager (src/components/AvisoCookies.astro). Solo se carga con
// negocio.modulos.anuncios y un ID. Hasta el «sí», Google y Meta no cargan nada.
const aviso = document.querySelector<HTMLElement>('[data-anuncios]');
if (aviso) {
  const { anuncios: id, memoria } = aviso.dataset;
  const clave = `${memoria}-anuncios`;
  let cargado = false;
  // Google Tag Manager, y con él Meta Pixel o Google Ads, que ponen cookies de terceros.
  const cargar = () => {
    if (cargado) return;
    cargado = true;
    const w = window as typeof window & { dataLayer?: unknown[] };
    (w.dataLayer ??= []).push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
    document.head.append(s);
  };
  let decidido: string | null = null;
  try {
    decidido = localStorage.getItem(clave);
  } catch {
    // Sin almacenamiento no se puede recordar la decisión: se pregunta en cada página.
  }
  if (decidido === 'si') cargar();
  else if (decidido !== 'no') aviso.hidden = false;
  aviso.addEventListener('click', (e) => {
    const decision = (e.target as Element).closest<HTMLElement>('[data-decision]')?.dataset.decision;
    if (!decision) return;
    try {
      localStorage.setItem(clave, decision);
    } catch {
      // No queda guardada; igual vale para esta página.
    }
    aviso.hidden = true;
    if (decision === 'si') cargar();
  });
  // La política de cookies tiene un botón para volver a elegir.
  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-cambiar-cookies]')) return;
    try {
      localStorage.removeItem(clave);
    } catch {
      // Igual se vuelve a mostrar.
    }
    aviso.hidden = false;
    aviso.querySelector('button')?.focus();
  });
}
