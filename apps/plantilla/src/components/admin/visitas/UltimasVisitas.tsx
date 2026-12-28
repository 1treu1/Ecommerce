// La lista de las últimas visitas.
import { duracion } from './Graficas';
import { DISPOSITIVOS, fechaHora, pagina, pais, type Resumen } from './datos';

export function UltimasVisitas({ ultimas }: { ultimas: Resumen['ultimas'] }) {
  return (
    <section aria-labelledby="t-ultimas" className="tarjeta ancha">
      <h2 id="t-ultimas">Últimas visitas</h2>
      {ultimas.length ? (
        <div className="desliza">
          <table className="lista ultimas">
            <thead>
              <tr>
                <th scope="col">Cuándo</th>
                <th scope="col">Página</th>
                <th scope="col">Desde</th>
                <th scope="col">Pantalla</th>
                <th scope="col" className="num">
                  Tiempo
                </th>
                <th scope="col" className="num">
                  Bajó hasta
                </th>
              </tr>
            </thead>
            <tbody>
              {ultimas.map((u) => (
                <tr key={`${u.t}-${u.ruta}`}>
                  <th scope="row">{fechaHora(u.t)}</th>
                  <td>{pagina(u.ruta)}</td>
                  <td>{[u.ciudad, u.pais === 'CO' ? u.region : pais(u.pais)].filter(Boolean).join(', ') || 'Sin dato'}</td>
                  <td>
                    {DISPOSITIVOS[u.dispositivo] ?? u.dispositivo} · {u.navegador}
                  </td>
                  <td className="num">{duracion(u.duracion)}</td>
                  <td className="num">{u.scroll ?? 0} %</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="vacio">Todavía no hay visitas en estas fechas.</p>
      )}
    </section>
  );
}
