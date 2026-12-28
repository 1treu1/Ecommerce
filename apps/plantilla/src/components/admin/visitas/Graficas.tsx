// Las gráficas del panel, hechas a mano en SVG y HTML: pesan poco y siguen la marca.
// Un solo color (el principal de la marca) sobre la hoja; barras delgadas con la punta redondeada; la cuadrícula, apenas
// visible; y al pasar el mouse, el dato exacto. Cada gráfica tiene su tabla.
import { marca } from '../../../data/marca';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

export const MARCA = marca.colores.primary;

/** El ancho de una caja, que se actualiza si cambia. */
export function useAncho(ref: RefObject<HTMLElement | null>) {
  const [ancho, setAncho] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setAncho(el.clientWidth);
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return ancho;
}

export const numero = (n: number | null | undefined) => (n ?? 0).toLocaleString('es-CO');

/** Un número con su palabra en singular o plural: 1 página vista, 2 páginas vistas. */
export const cuenta = (n: number | null | undefined, uno: string, varios: string) => `${numero(n)} ${(n ?? 0) === 1 ? uno : varios}`;

export function duracion(ms: number | null | undefined) {
  const s = Math.round((ms ?? 0) / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m} min ${s % 60} s` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

/** Un paso redondo (1, 2, 5, 10, 20, 50…) que cubra al menos v. */
function pasoRedondo(v: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  for (const m of [1, 2, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** Las marcas del eje: de 0 al tope, en tres o cuatro pasos redondos. */
function marcasDelEje(max: number) {
  const paso = pasoRedondo(Math.max(max, 3) / 3);
  const tope = Math.max(paso * 2, Math.ceil(max / paso) * paso); // con pocas visitas, la barra no llena todo
  const marcas = [];
  for (let m = 0; m <= tope; m += paso) marcas.push(m);
  return { tope, marcas };
}

/** Una barra con la punta (el extremo del dato) redondeada y la base plana. */
function barra(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, w / 2, h);
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
}

export interface Columna {
  clave: string;
  corto: string; // lo que va debajo de la barra
  valor: number;
  globo: ReactNode; // lo que dice al pasar el mouse
}

/** Barras verticales, una por día o por hora. */
export function Columnas({ filas, alto = 190, cadaCuanto = 1, nombre }: { filas: Columna[]; alto?: number; cadaCuanto?: number; nombre: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const ancho = useAncho(caja);
  const [activa, setActiva] = useState<number | null>(null);
  const izq = 34;
  const abajo = 24;
  const arriba = 8;
  const { tope: max, marcas } = marcasDelEje(Math.max(0, ...filas.map((f) => f.valor)));
  const paso = filas.length ? Math.max(1, (ancho - izq) / filas.length) : 1;
  const w = Math.max(2, Math.min(28, paso - 2));
  const y = (v: number) => arriba + (alto - arriba - abajo) * (1 - v / max);
  const total = filas.reduce((s, f) => s + f.valor, 0);

  return (
    <div className="columnas" ref={caja}>
      {ancho > 0 && (
        <svg width={ancho} height={alto} role="img" aria-label={`${nombre}: ${numero(total)} en total. Los datos están en la tabla.`}>
          {marcas.map((m) => (
            <g key={m}>
              <line x1={izq} x2={ancho} y1={y(m)} y2={y(m)} className="reja" />
              <text x={izq - 6} y={y(m)} dy="0.32em" textAnchor="end" className="eje">
                {numero(m)}
              </text>
            </g>
          ))}
          {filas.map((f, i) => {
            const x = izq + i * paso + (paso - w) / 2;
            const h = alto - abajo - y(f.valor);
            return (
              <g key={f.clave} onMouseEnter={() => setActiva(i)} onMouseLeave={() => setActiva(null)}>
                <rect x={izq + i * paso} y={0} width={paso} height={alto - abajo} fill="transparent" />
                {f.valor > 0 && <path d={barra(x, y(f.valor), w, h)} fill={MARCA} opacity={activa === null || activa === i ? 1 : 0.55} />}
                {i % cadaCuanto === 0 && (
                  <text x={izq + i * paso + paso / 2} y={alto - 6} textAnchor="middle" className="eje">
                    {f.corto}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {activa !== null && filas[activa] && (
        <div
          className="globo"
          style={{ left: Math.min(Math.max(izq + activa * paso + paso / 2, 70), ancho - 70), top: Math.max(0, y(filas[activa].valor) - 10) }}
        >
          {filas[activa].globo}
        </div>
      )}
    </div>
  );
}

export interface Renglon {
  clave: string;
  nombre: ReactNode;
  valor: number;
  extra?: ReactNode[]; // columnas de más, después del número
}

/** Una lista con su barra: es tabla y gráfica a la vez. */
export function Lista({
  filas,
  titulos,
  max: tope,
  vacia = 'Todavía no hay datos.',
  porcentaje,
}: {
  filas: Renglon[];
  titulos: string[]; // nombre, valor y las columnas de más
  max?: number;
  vacia?: string;
  porcentaje?: number; // si se da, muestra qué parte de este total es cada fila
}) {
  if (!filas.length) return <p className="vacio">{vacia}</p>;
  const max = tope ?? Math.max(1, ...filas.map((f) => f.valor));
  return (
    <table className="lista">
      <thead>
        <tr>
          <th scope="col">{titulos[0]}</th>
          <th scope="col" className="num">
            {titulos[1]}
          </th>
          {porcentaje !== undefined && (
            <th scope="col" className="num">
              %
            </th>
          )}
          {titulos.slice(2).map((t) => (
            <th scope="col" className="num" key={t}>
              {t}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.clave}>
            <th scope="row">
              <span className="nombre">{f.nombre}</span>
              <span className="pista" aria-hidden="true">
                <span style={{ width: `${Math.max(0.5, (f.valor / max) * 100)}%` }} />
              </span>
            </th>
            <td className="num">{numero(f.valor)}</td>
            {porcentaje !== undefined && <td className="num">{porcentaje ? `${Math.round((f.valor / porcentaje) * 100)} %` : '—'}</td>}
            {f.extra?.map((e, i) => (
              <td className="num" key={i}>
                {e}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Una cifra grande con su nombre. */
export function Cifra({ nombre, valor, nota }: { nombre: string; valor: ReactNode; nota?: string }) {
  return (
    <div className="cifra">
      <p className="valor">{valor}</p>
      <p className="nombre">{nombre}</p>
      {nota && <p className="nota">{nota}</p>}
    </div>
  );
}

/** Muestra los datos de una gráfica como tabla, plegada. */
export function ComoTabla({ titulos, filas }: { titulos: string[]; filas: (string | number)[][] }) {
  const [abierta, setAbierta] = useState(false);
  useEffect(() => setAbierta(false), [filas.length]);
  return (
    <details className="como-tabla" open={abierta} onToggle={(e) => setAbierta((e.target as HTMLDetailsElement).open)}>
      <summary>Ver como tabla</summary>
      {abierta && (
        <table className="lista">
          <thead>
            <tr>
              {titulos.map((t, i) => (
                <th scope="col" key={t} className={i ? 'num' : ''}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={String(f[0])}>
                {f.map((c, i) =>
                  i ? (
                    <td key={i} className="num">
                      {typeof c === 'number' ? numero(c) : c}
                    </td>
                  ) : (
                    <th key={i} scope="row">
                      {c}
                    </th>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}
