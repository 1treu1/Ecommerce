// De dónde nos visitan, sobre un mapa de Colombia. Cada punto es una ciudad: más grande,
// más vistas. La ubicación la estima Cloudflare por la conexión; en celular suele marcar la ciudad
// grande más cercana.
import { useState } from 'react';
import { ALTO, ANCHO, proyectar } from './mapa';
import { marca } from '../../../data/marca';
import { cuenta, MARCA } from './Graficas';

export interface Ciudad {
  pais: string | null;
  region: string | null;
  ciudad: string | null;
  lat: number | null;
  lon: number | null;
  vistas: number;
  visitantes: number;
}

export function MapaVisitas({ mapa, ciudades }: { mapa: string; ciudades: Ciudad[] }) {
  const [activa, setActiva] = useState<number | null>(null);
  const puntos = ciudades
    .filter((c) => c.pais === 'CO' && c.lat !== null && c.lon !== null)
    .map((c) => ({ ...c, xy: proyectar(c.lon!, c.lat!) }))
    .sort((a, b) => b.vistas - a.vistas);
  const max = Math.max(1, ...puntos.map((p) => p.vistas));
  const radio = (v: number) => 5 + 17 * Math.sqrt(v / max);
  const elegido = activa !== null ? puntos[activa] : null;

  return (
    <div className="mapa-visitas">
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={`Mapa de Colombia con ${puntos.length} ciudades. Están en la tabla de al lado.`}>
        <image href={mapa} width={ANCHO} height={ALTO} />
        {puntos.map((p, i) => (
          <circle
            key={`${p.ciudad}-${p.region}`}
            cx={p.xy[0]}
            cy={p.xy[1]}
            r={radio(p.vistas)}
            fill={MARCA}
            fillOpacity={activa === null || activa === i ? 0.85 : 0.4}
            stroke={marca.colores.card}
            strokeWidth={2}
            onMouseEnter={() => setActiva(i)}
            onMouseLeave={() => setActiva(null)}
          >
            <title>{`${p.ciudad ?? 'Sin ciudad'}: ${cuenta(p.vistas, 'vista', 'vistas')}`}</title>
          </circle>
        ))}
      </svg>
      {elegido && (
        <div className="globo" style={{ left: `${(elegido.xy[0] / ANCHO) * 100}%`, top: `${(elegido.xy[1] / ALTO) * 100}%` }}>
          <strong>{elegido.ciudad ?? 'Sin ciudad'}</strong>
          {elegido.region && <span>{elegido.region}</span>}
          <span>
            {cuenta(elegido.vistas, 'vista', 'vistas')} · {cuenta(elegido.visitantes, 'visitante', 'visitantes')}
          </span>
        </div>
      )}
      {!puntos.length && <p className="vacio sobre">Todavía no hay visitas desde Colombia en estas fechas.</p>}
    </div>
  );
}
