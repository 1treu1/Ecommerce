// Qué le falta a la tienda, como lo vio la última construcción (src/modulos/ficha). Está en el panel, que solo ve el equipo.
// Los permisos se cuentan aquí, con la fecha de hoy: avisan a los 90, 30 y 7 días, y cuando ya vencieron.
export interface Faltante {
  falta: string;
  arreglo: string;
  frena: 'vendiendo' | 'abierta' | null;
}
export interface PermisoQueVence {
  nombre: string;
  /** AAAA-MM-DD, o null si no vence. */
  vence: string | null;
}

const DIA = 86_400_000;
/** Días que faltan para la fecha, en Colombia. Negativo si ya pasó. */
const diasHasta = (fecha: string, ahora: number) => Math.ceil((Date.parse(`${fecha}T00:00:00-05:00`) - ahora) / DIA);

function comoVa(p: PermisoQueVence, ahora: number): { texto: string; urgente: boolean } {
  if (!p.vence) return { texto: 'No vence.', urgente: false };
  const n = diasHasta(p.vence, ahora);
  if (n < 0) return { texto: `Venció hace ${-n} ${n === -1 ? 'día' : 'días'}: sus productos ya no salen en Google. Renuévalo.`, urgente: true };
  if (n <= 7) return { texto: `Vence en ${n} ${n === 1 ? 'día' : 'días'} (${p.vence}).`, urgente: true };
  if (n <= 30) return { texto: `Vence en ${n} días (${p.vence}). Empieza la renovación.`, urgente: true };
  if (n <= 90) return { texto: `Vence en ${n} días (${p.vence}).`, urgente: false };
  return { texto: `Vigente hasta el ${p.vence}.`, urgente: false };
}

const GRUPOS = [
  { frena: 'vendiendo', titulo: 'Para recibir pedidos' },
  { frena: 'abierta', titulo: 'Para salir en Google' },
  { frena: null, titulo: 'Para estar completa' },
] as const;

export function QueFalta({ estado, falta, permisos }: { estado: string; falta: Faltante[]; permisos: PermisoQueVence[] }) {
  const ahora = Date.now();
  return (
    <section className="tarjeta" aria-labelledby="que-falta">
      <h2 id="que-falta">Qué falta</h2>
      <p>
        La tienda está en «{estado}». Esta lista es la de la última publicación: se arregla en la ficha y se vuelve a publicar.
      </p>
      {falta.length === 0 && <p>No falta nada.</p>}
      {GRUPOS.map((g) => {
        const lista = falta.filter((f) => f.frena === g.frena);
        return (
          lista.length > 0 && (
            <div key={g.titulo}>
              <h3>{g.titulo}</h3>
              <ul>
                {lista.map((f) => (
                  <li key={f.falta}>
                    <strong>{f.falta}.</strong> {f.arreglo}
                  </li>
                ))}
              </ul>
            </div>
          )
        );
      })}
      {permisos.length > 0 && (
        <div>
          <h3>Permisos</h3>
          <ul>
            {permisos.map((p) => {
              const { texto, urgente } = comoVa(p, ahora);
              return (
                <li key={p.nombre}>
                  {p.nombre}: {urgente ? <strong>{texto}</strong> : texto}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
