// La pestaña «Visitas» del panel: el rango de fechas y los datos de /admin/api/resumen (src/modulos/medicion/servidor), con la
// medición propia (src/scripts/medicion.ts).
import { useEffect, useState } from 'react';
import { negocio } from '../../../negocio';
import { Contenido } from './Contenido';
import { fechaHora, type Resumen } from './datos';

const RANGOS = [
  { dias: 1, nombre: 'Hoy' },
  { dias: 7, nombre: '7 días' },
  { dias: 30, nombre: '30 días' },
  { dias: 90, nombre: '90 días' },
  { dias: 365, nombre: 'Un año' },
];

const hoyEnColombia = () => new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);

/** Todos los días del rango, también los que no tuvieron visitas. */
function rellenarDias(desde: string, filas: { dia: string; vistas: number; visitantes: number }[]) {
  const por = new Map(filas.map((f) => [f.dia, f]));
  const salida = [];
  const hasta = hoyEnColombia();
  for (let d = new Date(`${desde}T12:00:00Z`); d.toISOString().slice(0, 10) <= hasta; d.setUTCDate(d.getUTCDate() + 1)) {
    const dia = d.toISOString().slice(0, 10);
    salida.push(por.get(dia) ?? { dia, vistas: 0, visitantes: 0 });
  }
  return salida;
}

export function Visitas({ mapa }: { mapa: string }) {
  const [dias, setDias] = useState(30);
  const [datos, setDatos] = useState<Resumen | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    setCargando(true);
    setError('');
    fetch(`/admin/api/resumen?dias=${dias}`, { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) return location.reload();
        const j = await r.json();
        if (!r.ok) throw new Error(j.detalle ?? j.error ?? `Error ${r.status}`);
        if (vivo) setDatos({ ...j, porDia: rellenarDias(j.desde, j.porDia) });
      })
      .catch((e) => vivo && setError(String(e?.message ?? e)))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [dias]);

  return (
    <>
      <div className="barra-visitas">
        <p className="nota">
          {datos
            ? `Actualizado: ${fechaHora(datos.generado)} (hora de Colombia)`
            : `Medición propia de ${negocio.dominio.replace('https://', '')}, sin cookies.`}
        </p>
        <div className="segmentos" role="radiogroup" aria-label="Fechas">
          {RANGOS.map((r) => (
            <button key={r.dias} type="button" role="radio" aria-checked={dias === r.dias} onClick={() => setDias(r.dias)}>
              {r.nombre}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <p className="aviso" role="alert">
          No se pudieron leer las visitas: {error}
        </p>
      )}
      {!datos && !error && <p className="nota">Cargando…</p>}
      {datos && <Contenido datos={datos} mapa={mapa} cargando={cargando} />}
    </>
  );
}
