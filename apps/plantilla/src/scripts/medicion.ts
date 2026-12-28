// La medición propia de la tienda. Cuenta la visita y, mientras la página está abierta, cuánto tiempo se
// mira, hasta dónde se baja, dónde se toca y por dónde pasa el mouse. Lo manda a /api/v (src/modulos/medicion/servidor).
//
// Para no quitarle velocidad a la página:
// - empieza cuando el navegador queda libre (requestIdleCallback), después de que la página se ve;
// - los eventos son pasivos y el movimiento del mouse se toma a lo sumo 10 veces por segundo;
// - envía con sendBeacon, que no espera respuesta, al abrir la página y al salir o cambiar de pestaña.
//
// Sin cookies: el número de la pestaña vive en sessionStorage y se borra al cerrarla. No mide si la
// persona pidió no ser rastreada (GPC o Do Not Track) o apagó la medición en la política de datos.
type Punto = ['m' | 'c', number, number];

const DESTINO = '/api/v';
const MAX_CELDAS = 800;

function apagada() {
  try {
    if (localStorage.getItem('no-medir') === '1') return true;
  } catch {
    // Sin almacenamiento (modo privado estricto): se mide igual, sin guardar nada.
  }
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === '1';
}

const nuevoId = () => (typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

function sesion() {
  try {
    let s = sessionStorage.getItem('sesion');
    if (!s) sessionStorage.setItem('sesion', (s = nuevoId()));
    return s;
  } catch {
    return nuevoId();
  }
}

/** De dónde viene: las etiquetas utm de un anuncio o, si no hay, el clic de un anuncio de Google o Meta. */
function campana() {
  const q = new URLSearchParams(location.search);
  const fuente = q.get('utm_source') ?? (q.has('gclid') ? 'google (anuncio)' : q.has('fbclid') ? 'facebook (anuncio)' : null);
  return { fuente, medio: q.get('utm_medium'), campana: q.get('utm_campaign') };
}

/** El nombre de lo que se tocó: su etiqueta accesible o su texto. Nunca lo que se escribió en un campo. */
function etiqueta(el: Element | null) {
  const cosa = el?.closest('a, button, summary, label, select, input, textarea, [role="button"], [role="tab"]');
  if (!cosa) return null;
  const nombre =
    cosa.getAttribute('aria-label') ??
    (cosa instanceof HTMLInputElement || cosa instanceof HTMLTextAreaElement || cosa instanceof HTMLSelectElement
      ? (cosa.labels?.[0]?.textContent ?? cosa.name ?? cosa.type)
      : (cosa as HTMLElement).innerText || cosa.textContent);
  const limpio = (nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return limpio || (cosa instanceof HTMLAnchorElement ? cosa.pathname : cosa.tagName.toLowerCase());
}

function empezar() {
  let id = nuevoId();
  const datos = {
    sesion: sesion(),
    ruta: location.pathname,
    ref: document.referrer,
    utm: campana(),
    idioma: navigator.language,
  };
  let visible = document.visibilityState === 'visible' ? performance.now() : 0;
  let acumulado = 0;
  let scroll = 0;
  let clics = new Map<string, number>();
  let celdas = new Map<string, number>();
  let eventos: { n: string; v: number }[] = [];
  let cambios = true;

  const alto = () => Math.max(document.documentElement.scrollHeight, 1);
  const ancho = () => Math.max(document.documentElement.scrollWidth, 1);
  const tiempo = () => Math.round(acumulado + (visible ? performance.now() - visible : 0));
  const hastaDonde = () => Math.min(100, Math.round(((scrollY + innerHeight) / alto()) * 100));
  scroll = hastaDonde(); // en una página corta se ve todo sin bajar

  function sumar([tipo, x, y]: Punto) {
    const clave = `${tipo}${x},${y}`;
    if (!celdas.has(clave) && celdas.size >= MAX_CELDAS) return;
    celdas.set(clave, (celdas.get(clave) ?? 0) + 1);
    cambios = true;
  }
  const punto = (tipo: Punto[0], e: PointerEvent): Punto => [
    tipo,
    Math.min(100, Math.max(0, Math.round((e.pageX / ancho()) * 100))),
    Math.min(1000, Math.max(0, Math.round((e.pageY / alto()) * 1000))),
  ];

  function enviar(siempre = false) {
    if (!cambios && !siempre) return;
    cambios = false;
    const cuerpo = JSON.stringify({
      ...datos,
      id,
      ancho: innerWidth,
      alto: innerHeight,
      duracion: tiempo(),
      scroll,
      clics: [...clics],
      puntos: [...celdas].map(([clave, n]) => {
        const [x, y] = clave.slice(1).split(',').map(Number);
        return [clave[0], x, y, n];
      }),
      eventos,
    });
    try {
      if (!navigator.sendBeacon?.(DESTINO, cuerpo)) fetch(DESTINO, { method: 'POST', body: cuerpo, keepalive: true }).catch(() => {});
    } catch {
      // Si no se pudo enviar, se pierde esta señal y nada más.
    }
  }

  let pendienteScroll = false;
  addEventListener(
    'scroll',
    () => {
      if (pendienteScroll) return;
      pendienteScroll = true;
      requestAnimationFrame(() => {
        pendienteScroll = false;
        const hasta = hastaDonde();
        if (hasta > scroll) {
          scroll = hasta;
          cambios = true;
        }
      });
    },
    { passive: true },
  );

  let ultimoMovimiento = 0;
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || e.timeStamp - ultimoMovimiento < 100) return;
      ultimoMovimiento = e.timeStamp;
      sumar(punto('m', e));
    },
    { passive: true },
  );
  addEventListener('pointerdown', (e) => sumar(punto('c', e)), { passive: true });
  addEventListener(
    'click',
    (e) => {
      const nombre = etiqueta(e.target as Element);
      if (!nombre || (!clics.has(nombre) && clics.size >= 60)) return;
      clics.set(nombre, (clics.get(nombre) ?? 0) + 1);
      cambios = true;
    },
    { passive: true, capture: true },
  );
  addEventListener('medir', (e) => {
    const { n, v } = (e as CustomEvent<{ n: string; v: number }>).detail ?? {};
    if (n && eventos.length < 40) eventos.push({ n, v: Number(v) || 0 });
    cambios = true;
    enviar(); // un pedido enviado no debe esperar a que se cierre la pestaña
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (visible) acumulado += performance.now() - visible;
      visible = 0;
      cambios = true;
      enviar();
    } else {
      visible = performance.now();
    }
  });
  addEventListener('pagehide', () => {
    if (visible) acumulado += performance.now() - visible;
    visible = 0;
    enviar(true);
  });
  // Al volver con el botón Atrás, el navegador puede devolver la página tal cual quedó: es otra vista.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    id = nuevoId();
    acumulado = 0;
    scroll = hastaDonde();
    clics = new Map();
    celdas = new Map();
    eventos = [];
    visible = document.visibilityState === 'visible' ? performance.now() : 0;
    datos.ref = '';
    enviar(true);
  });

  enviar(true);
}

if (!apagada()) {
  if ('requestIdleCallback' in window) requestIdleCallback(empezar, { timeout: 4000 });
  else setTimeout(empezar, 1500);
}
