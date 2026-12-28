// Dónde se mueve el mouse y dónde tocan, pintado encima de la página de verdad.
// La página se abre en un marco del mismo sitio, al ancho de una pantalla de ese tipo, y el calor se
// dibuja dentro de ella: al bajar por el marco, el calor baja con la página.
// Los puntos llegan como x de 0 a 100 (ancho de la página) e y de 0 a 1000 (alto de la página).
import { marca } from '../../../data/marca';
import { useEffect, useRef, useState } from 'react';
import { cuenta, useAncho } from './Graficas';

const PANTALLAS = {
  escritorio: { nombre: 'Computador', ancho: 1280, alto: 800 },
  tableta: { nombre: 'Tableta', ancho: 820, alto: 1100 },
  movil: { nombre: 'Celular', ancho: 390, alto: 844 },
} as const;
type Pantalla = keyof typeof PANTALLAS;
type Celda = [number, number, number];

/** «#1d5c4f» y 0.5 → «rgba(29,92,79,0.5)». */
const conAlfa = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

/** De claro a oscuro con los colores de la marca: el suave, el de acento, el principal y el del texto. Lo poco casi no tapa la página. */
const { secondary, accent, primary, foreground } = marca.colores;
const TRAMOS: [number, string][] = [
  [0, conAlfa(secondary, 0)],
  [0.12, conAlfa(secondary, 0.2)],
  [0.4, conAlfa(accent, 0.55)],
  [0.72, conAlfa(primary, 0.75)],
  [1, conAlfa(foreground, 0.88)],
];

let paleta: Uint8ClampedArray | null = null;
function colores() {
  if (paleta) return paleta;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  for (const [p, color] of TRAMOS) g.addColorStop(p, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 1);
  return (paleta = ctx.getImageData(0, 0, 256, 1).data);
}

const PASO = 4; // el calor es borroso: se calcula en cuadros de 4 × 4 píxeles y el navegador lo suaviza

/** Prepara la página del marco: sin animaciones, todo dibujado y los enlaces quietos. */
function preparar(doc: Document) {
  const estilo = doc.createElement('style');
  estilo.textContent =
    '*,*::before,*::after{animation:none!important;transition:none!important;content-visibility:visible!important}html{scroll-behavior:auto!important}';
  doc.head.append(estilo);
  doc.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((i) => (i.loading = 'eager'));
  doc.addEventListener('click', (e) => e.preventDefault(), true);
  doc.addEventListener('submit', (e) => e.preventDefault(), true);
}

/** Dibuja el calor dentro de la página del marco y lo vuelve a dibujar si la página cambia de alto. */
function pintar(doc: Document, celdas: Celda[], tipo: 'm' | 'c') {
  let lienzo = doc.getElementById('calor-panel') as HTMLCanvasElement | null;
  if (!lienzo) {
    lienzo = doc.createElement('canvas');
    lienzo.id = 'calor-panel';
    lienzo.setAttribute('aria-hidden', 'true');
    Object.assign(lienzo.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none', zIndex: '2147483646' });
    doc.body.append(lienzo);
  }
  const ctx = lienzo.getContext('2d')!;
  // Cada celda reparte sus veces en una campana alrededor del punto; se suma todo y el sitio con más
  // veces queda en el color más oscuro. Así se ve dónde se concentra, sin que todo se vuelva una mancha.
  const radio = tipo === 'm' ? 7 : 5; // en cuadros de PASO píxeles
  const campana: number[] = [];
  for (let dy = -radio; dy <= radio; dy++) for (let dx = -radio; dx <= radio; dx++) campana.push(Math.exp(-(dx * dx + dy * dy) / (2 * (radio / 2.2) ** 2)));
  let altoDibujado = 0;

  const dibujar = () => {
    lienzo.style.height = '0px';
    const w = doc.documentElement.scrollWidth;
    const h = Math.min(doc.documentElement.scrollHeight, 30000);
    altoDibujado = h;
    lienzo.style.width = `${w}px`;
    lienzo.style.height = `${h}px`;
    const gw = Math.ceil(w / PASO);
    const gh = Math.ceil(h / PASO);
    lienzo.width = gw;
    lienzo.height = gh;
    ctx.clearRect(0, 0, gw, gh);
    if (!celdas.length) return;
    const suma = new Float32Array(gw * gh);
    for (const [x, y, n] of celdas) {
      const cx = Math.round((x / 100) * (gw - 1));
      const cy = Math.round((y / 1000) * (gh - 1));
      let k = 0;
      for (let dy = -radio; dy <= radio; dy++) {
        const fy = cy + dy;
        for (let dx = -radio; dx <= radio; dx++, k++) {
          const fx = cx + dx;
          if (fx >= 0 && fx < gw && fy >= 0 && fy < gh) suma[fy * gw + fx] += n * campana[k];
        }
      }
    }
    // El tope es casi el máximo: un solo punto rarísimo no debe apagar todo lo demás.
    const altos = suma.filter((v) => v > 0).sort();
    const tope = altos[Math.floor(altos.length * 0.995)] || 1;
    const imagen = ctx.createImageData(gw, gh);
    const d = imagen.data;
    const p = colores();
    for (let i = 0; i < suma.length; i++) {
      if (!suma[i]) continue;
      const j = Math.min(255, Math.round((suma[i] / tope) * 255)) * 4;
      d[i * 4] = p[j];
      d[i * 4 + 1] = p[j + 1];
      d[i * 4 + 2] = p[j + 2];
      d[i * 4 + 3] = p[j + 3];
    }
    ctx.putImageData(imagen, 0, 0);
  };

  dibujar();
  const Observador = (doc.defaultView as (Window & typeof globalThis) | null)?.ResizeObserver ?? ResizeObserver;
  const ro = new Observador(() => {
    if (Math.abs(Math.min(doc.documentElement.scrollHeight, 30000) - altoDibujado) > 4) dibujar();
  });
  ro.observe(doc.body);
  return () => ro.disconnect();
}

export function MapaCalor({ paginas, dias, inicial }: { paginas: string[]; dias: number; inicial?: string }) {
  // Empieza por la pantalla con más visitas. En celular y tableta no hay mouse: se ven los toques.
  const primera: Pantalla = inicial && inicial in PANTALLAS ? (inicial as Pantalla) : 'escritorio';
  const [ruta, setRuta] = useState('/');
  const [pantalla, setPantalla] = useState<Pantalla>(primera);
  const [tipo, setTipo] = useState<'m' | 'c'>(primera === 'escritorio' ? 'm' : 'c');
  const elegirPantalla = (k: Pantalla) => {
    setPantalla(k);
    setTipo(k === 'escritorio' ? 'm' : 'c');
  };
  const [calor, setCalor] = useState<{ visitas: number; celdas: Celda[] } | null>(null);
  // La página que terminó de abrir en el marco. Es un objeto nuevo en cada carga: si el marco vuelve a
  // cargar la misma página, el calor se pinta otra vez.
  const [carga, setCarga] = useState<{ vista: string } | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLIFrameElement>(null);
  const ancho = useAncho(caja);
  const p = PANTALLAS[pantalla];
  const escala = ancho ? Math.min(1, ancho / p.ancho, pantalla === 'escritorio' ? 1 : 0.85) : 0;
  const rutas = [...new Set(['/', ...paginas])];
  const vista = `${ruta}|${pantalla}`;

  useEffect(() => {
    let vivo = true;
    setCalor(null);
    const q = new URLSearchParams({ ruta, dispositivo: pantalla, tipo, dias: String(dias) });
    fetch(`/admin/api/calor?${q}`, { cache: 'no-store' })
      .then((r) => (r.status === 401 ? (location.reload(), null) : r.json()))
      .then((j) => vivo && j && setCalor(j))
      .catch(() => vivo && setCalor({ visitas: 0, celdas: [] }));
    return () => {
      vivo = false;
    };
  }, [ruta, pantalla, tipo, dias]);

  useEffect(() => {
    const doc = marco.current?.contentDocument;
    if (carga?.vista !== vista || !doc?.body || !calor) return;
    return pintar(doc, calor.celdas, tipo);
  }, [calor, carga, vista, tipo]);

  return (
    <div className="calor">
      <div className="filtros" role="group" aria-label="Qué mapa de calor ver">
        <label>
          Página
          <select value={ruta} onChange={(e) => setRuta(e.target.value)}>
            {rutas.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <div className="segmentos" role="radiogroup" aria-label="Pantalla">
          {(Object.keys(PANTALLAS) as Pantalla[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={pantalla === k} onClick={() => elegirPantalla(k)}>
              {PANTALLAS[k].nombre}
            </button>
          ))}
        </div>
        <div className="segmentos" role="radiogroup" aria-label="Qué se mide">
          <button type="button" role="radio" aria-checked={tipo === 'm'} onClick={() => setTipo('m')}>
            Movimiento del mouse
          </button>
          <button type="button" role="radio" aria-checked={tipo === 'c'} onClick={() => setTipo('c')}>
            Toques y clics
          </button>
        </div>
      </div>
      <p className="nota" aria-live="polite">
        {calor === null
          ? 'Cargando…'
          : calor.visitas
            ? `${cuenta(calor.visitas, 'visita', 'visitas')} de ${PANTALLAS[pantalla].nombre.toLowerCase()} a ${ruta} en estas fechas. Baja dentro del marco para recorrer la página.`
            : tipo === 'm' && pantalla !== 'escritorio'
              ? 'En celular y tableta no hay mouse: mira “Toques y clics”.'
              : 'Todavía no hay datos para esta página en esta pantalla.'}
      </p>
      <div className="escala-calor" aria-hidden="true">
        <span>Menos</span>
        <span className="rampa" />
        <span>Más</span>
      </div>
      <div className="marco-calor" ref={caja}>
        <div className="visor" style={{ height: p.alto * escala, width: p.ancho * escala }}>
          {escala > 0 && (
            <iframe
              ref={marco}
              key={vista}
              src={ruta}
              title={`La página ${ruta} como se ve en ${PANTALLAS[pantalla].nombre.toLowerCase()}, con el mapa de calor encima`}
              width={p.ancho}
              height={p.alto}
              style={{ transform: `scale(${escala})` }}
              onLoad={(e) => {
                const doc = e.currentTarget.contentDocument;
                if (doc?.body) preparar(doc);
                setCarga({ vista });
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
