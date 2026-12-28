// Lo que aceptó el cliente, con su sello, y la descarga de la prueba completa.
import { cuando, pedir, textoError } from '../api';
import type { Detalle } from './comunes';

const DOCUMENTOS: Record<string, string> = { terminos: 'Términos', datos: 'Datos personales', promociones: 'Promociones', 'mayor-de-edad': 'Mayor de edad' };

async function descargarPrueba(numero: string) {
  const j = await pedir(`/admin/api/datos/consentimientos?referencia=${encodeURIComponent(numero)}`);
  const url = URL.createObjectURL(new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `consentimiento-${numero}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const Consentimientos = ({ p, puedeDescargar, alFallar }: { p: Detalle; puedeDescargar: boolean; alFallar: (error: string) => void }) => (
  <section className="tarjeta" aria-labelledby="consentimientos-pedido">
    <h3 id="consentimientos-pedido">Lo que aceptó</h3>
    <table className="lista">
      <thead>
        <tr>
          <th scope="col">Casilla</th>
          <th scope="col">Versión</th>
          <th scope="col">Decisión</th>
          <th scope="col">Sello</th>
        </tr>
      </thead>
      <tbody>
        {p.consentimientos.map((c) => (
          <tr key={c.id}>
            <th scope="row" className="nombre">
              {DOCUMENTOS[c.documento] ?? c.documento}
              <small>{c.casilla}</small>
            </th>
            <td>{c.version ?? '—'}</td>
            <td>
              {c.acepto ? 'Aceptó' : 'No aceptó'} <small>{cuando(c.t)}</small>
            </td>
            <td>{c.valido ? 'Íntegro' : <strong className="ojo">No cuadra</strong>}</td>
          </tr>
        ))}
      </tbody>
    </table>
    {puedeDescargar && (
      <button type="button" className="boton-suave" onClick={() => descargarPrueba(p.numero).catch((e) => alFallar(textoError(e)))}>
        Descargar la prueba (con el texto de cada política)
      </button>
    )}
  </section>
);
