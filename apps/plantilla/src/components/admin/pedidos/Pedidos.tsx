// Los pedidos que llegan de la tienda (src/modulos/pedidos/servidor/gestion): arriba, las ventas en cifras; luego la lista con
// filtros. Cada pedido se abre en DetallePedido. Lo que cada rol puede hacer lo decide el Worker; aquí solo se esconde.
import { useEffect, useState } from 'react';
import { cop } from '../../../modulos/base';
import { ESTADOS, LISTA_ESTADOS, type Estado } from '../../../modulos/pedidos';
import { cuando, pedir, textoError, type Yo } from '../api';
import { EtiquetaEstado } from './comunes';
import { DetallePedido } from './DetallePedido';
import { VentasEnCifras } from './VentasEnCifras';

interface FilaPedido {
  numero: string;
  creado: number;
  estado: Estado;
  nombre: string;
  celular: string;
  municipio: string;
  departamento: string;
  total: number;
  avisos: boolean;
  pideCancelar: boolean;
  prueba: boolean;
  anonimizado: boolean;
}

const RANGOS = [7, 30, 90, 365];

/**
 * La medianoche de hoy en Colombia (UTC−5, sin horario de verano). Un pedido «Nuevo» de un día anterior ya debe
 * tener su acuse de recibo, que la Ley 1480 (art. 50 lit. d) pide a más tardar el día calendario siguiente.
 */
const inicioDeHoy = () => {
  const dia = 86400_000;
  const desfase = 5 * 3600_000;
  return Math.floor((Date.now() - desfase) / dia) * dia + desfase;
};

export function Pedidos({ yo }: { yo: Yo }) {
  const [dias, setDias] = useState(30);
  const [estado, setEstado] = useState<'' | Estado>('');
  const [q, setQ] = useState('');
  const [buscar, setBuscar] = useState('');
  const [pruebas, setPruebas] = useState(false);
  const [producto, setProducto] = useState('');
  const [productos, setProductos] = useState<[string, string][]>([]);
  const [lista, setLista] = useState<{ pedidos: FilaPedido[]; conteo: Record<string, number> } | null>(null);
  const [error, setError] = useState('');
  const [abierto, setAbierto] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  const todo = yo.permisos.includes('pedidos.todo');

  const parametros = new URLSearchParams({
    dias: String(dias),
    ...(estado && { estado }),
    ...(buscar && { q: buscar }),
    ...(pruebas && { pruebas: '1' }),
    ...(producto && { producto }),
  });
  // Los nombres de los productos salen del mismo archivo público que usan las galerías.
  useEffect(() => {
    fetch('/galerias.json')
      .then((r) => r.json() as Promise<Record<string, { nombre: string }>>)
      .then(
        (g) => setProductos(Object.entries(g).map(([slug, x]) => [slug, x.nombre])),
        () => {},
      );
  }, []);
  useEffect(() => {
    setError('');
    pedir<{ pedidos: FilaPedido[]; conteo: Record<string, number> }>(`/admin/api/pedidos?${parametros}`).then(setLista, (e) => setError(textoError(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dias, estado, buscar, pruebas, producto, vuelta]);

  if (abierto)
    return (
      <DetallePedido
        numero={abierto}
        yo={yo}
        alVolver={() => {
          setAbierto(null);
          setVuelta((n) => n + 1);
        }}
      />
    );

  return (
    <div className="pedidos">
      {yo.permisos.includes('reportes') && <VentasEnCifras dias={dias} />}
      <section className="tarjeta ancha" aria-labelledby="titulo-pedidos">
        <h2 id="titulo-pedidos">Pedidos</h2>
        <form
          className="filtros-pedidos"
          onSubmit={(e) => {
            e.preventDefault();
            setBuscar(q.trim());
          }}
        >
          <label>
            <span>Desde hace</span>
            <select value={dias} onChange={(e) => setDias(Number(e.target.value))}>
              {RANGOS.map((d) => (
                <option key={d} value={d}>
                  {d === 365 ? 'un año' : `${d} días`}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Estado</span>
            <select value={estado} onChange={(e) => setEstado(e.target.value as Estado | '')}>
              <option value="">Todos</option>
              {LISTA_ESTADOS.map((x) => (
                <option key={x} value={x}>
                  {ESTADOS[x].nombre}
                  {lista?.conteo[x] && !estado ? ` (${lista.conteo[x]})` : ''}
                </option>
              ))}
            </select>
          </label>
          {productos.length > 0 && (
            <label>
              <span>Producto</span>
              <select value={producto} onChange={(e) => setProducto(e.target.value)}>
                <option value="">Todos</option>
                {productos.map(([slug, nombre]) => (
                  <option key={slug} value={slug}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="crece">
            <span>Buscar</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Número, nombre, celular o municipio" />
          </label>
          <button type="submit" className="boton-suave">
            Buscar
          </button>
          <label className="en-linea">
            <input type="checkbox" checked={pruebas} onChange={(e) => setPruebas(e.target.checked)} /> Ver pedidos de prueba
          </label>
          {todo && (
            <a className="boton-suave" href={`/admin/api/pedidos.csv?${parametros}`} download>
              Descargar CSV
            </a>
          )}
        </form>
        {error && (
          <p className="aviso" role="alert">
            {error}
          </p>
        )}
        {!lista && !error && <p className="nota">Cargando…</p>}
        {lista && !lista.pedidos.length && <p className="vacio">No hay pedidos con estos filtros.</p>}
        {lista && lista.pedidos.length > 0 && (
          <div className="desliza">
            <table className="lista tabla-pedidos">
              <caption className="sr-only">Pedidos, del más nuevo al más viejo</caption>
              <thead>
                <tr>
                  <th scope="col">Pedido</th>
                  <th scope="col">Fecha</th>
                  <th scope="col">Cliente</th>
                  <th scope="col">Municipio</th>
                  <th scope="col" className="num">
                    Total
                  </th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {lista.pedidos.map((p) => (
                  <tr key={p.numero}>
                    <th scope="row">
                      <button type="button" className="enlace-boton" onClick={() => setAbierto(p.numero)}>
                        {p.numero}
                      </button>
                      {p.prueba && <small className="marca-prueba">Prueba</small>}
                    </th>
                    <td>{cuando(p.creado)}</td>
                    <td>{p.anonimizado ? <em>Anonimizado</em> : p.nombre}</td>
                    <td>{p.municipio}</td>
                    <td className="num">{cop(p.total)}</td>
                    <td>
                      <EtiquetaEstado estado={p.estado} />
                      {p.avisos && <small className="ojo">Revisar avisos</small>}
                      {p.pideCancelar && <small className="ojo">Pide cancelar</small>}
                      {p.estado === 'nuevo' && !p.prueba && p.creado < inicioDeHoy() && <small className="ojo">Acuse pendiente: escríbele hoy</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
