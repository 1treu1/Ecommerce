// El panel de la tienda: qué falta, pedidos, solicitudes, visitas, productos, inventario, datos personales y equipo. Aquí están
// la entrada y las pestañas; cada pestaña es una carpeta o un archivo de al lado, y las grandes se descargan al abrirlas.
// Lo apagado en la ficha (negocio.modulos) no tiene pestaña. Quien abre el panel deja de contarse como visita en este navegador.
import { lazy, Suspense, useEffect, useState } from 'react';
import { pedir, textoError, type Yo } from './api';
import { DatosPersonales } from './DatosPersonales';
import { Equipo } from './Equipo';
import { MiCuenta } from './MiCuenta';
import { Pedidos } from './pedidos/Pedidos';
import { QueFalta, type Faltante, type PermisoQueVence } from './QueFalta';
import { Solicitudes } from './Solicitudes';
import type { Permiso } from '../../modulos/equipo';
import { negocio } from '../../negocio';

const Visitas = lazy(() => import('./visitas/Visitas').then((m) => ({ default: m.Visitas })));
const Inventario = lazy(() => import('./inventario/Inventario').then((m) => ({ default: m.Inventario })));
const EditarProductos = lazy(() => import('./productos/EditarProductos').then((m) => ({ default: m.EditarProductos })));

try {
  localStorage.setItem('no-medir', '1');
} catch {
  // sin almacenamiento, el panel igual funciona
}

type Pestana = 'falta' | 'pedidos' | 'solicitudes' | 'visitas' | 'productos' | 'inventario' | 'datos' | 'equipo' | 'cuenta';
const PESTANAS: { id: Pestana; nombre: string; permiso: Permiso | null }[] = [
  { id: 'pedidos', nombre: 'Pedidos', permiso: 'pedidos' },
  { id: 'falta', nombre: 'Qué falta', permiso: 'equipo' },
  { id: 'solicitudes', nombre: 'Solicitudes', permiso: 'solicitudes' },
  { id: 'visitas', nombre: 'Visitas', permiso: 'visitas' },
  { id: 'productos', nombre: 'Productos y precios', permiso: null },
  { id: 'inventario', nombre: 'Inventario', permiso: null },
  { id: 'datos', nombre: 'Datos personales', permiso: 'datos' },
  { id: 'equipo', nombre: 'Equipo', permiso: 'equipo' },
  { id: 'cuenta', nombre: 'Mi cuenta', permiso: null },
];
const pestanaDeLaDireccion = (): Pestana | null => {
  const h = location.hash.slice(1);
  return PESTANAS.some((p) => p.id === h) ? (h as Pestana) : null;
};

/** El panel: cada pestaña aparece solo si el rol de la persona la puede usar (el Worker lo vuelve a revisar). */
export default function PanelAnalitica({ mapa, falta, permisos }: { mapa: string; falta: Faltante[]; permisos: PermisoQueVence[] }) {
  const [yo, setYo] = useState<Yo | null>(null);
  const [error, setError] = useState('');
  const [pestana, setPestana] = useState<Pestana | null>(pestanaDeLaDireccion);
  useEffect(() => {
    pedir<Yo>('/admin/api/yo').then(setYo, (e) => setError(textoError(e)));
    const alCambiar = () => setPestana(pestanaDeLaDireccion());
    addEventListener('hashchange', alCambiar);
    return () => removeEventListener('hashchange', alCambiar);
  }, []);

  if (error) return <p className="aviso espera">No se pudo abrir el panel: {error}</p>;
  if (!yo) return <p className="espera">Cargando el panel…</p>;

  const verProductos = yo.permisos.includes('productos') || yo.permisos.includes('pedidos.todo');
  // El inventario lo lleva quien tiene el permiso (Dueño, Bodega); Ventas lo ve para responder a los clientes.
  const verInventario = negocio.modulos.inventario && (yo.permisos.includes('inventario') || yo.permisos.includes('pedidos.todo'));
  const pestanas = PESTANAS.filter((x) =>
    x.id === 'productos' ? verProductos : x.id === 'inventario' ? verInventario : !x.permiso || yo.permisos.includes(x.permiso),
  );
  const actual = pestanas.find((x) => x.id === pestana)?.id ?? pestanas[0].id;
  const abrir = (p: Pestana) => {
    history.replaceState(null, '', `#${p}`);
    setPestana(p);
  };

  return (
    <div className="panel">
      <header className="cabeza">
        <div>
          <h1>Panel de la tienda</h1>
          <div className="pestanas" role="tablist" aria-label="Partes del panel">
            {pestanas.map((x, i) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                id={`pestana-${x.id}`}
                aria-selected={actual === x.id}
                aria-controls={`contenido-${x.id}`}
                tabIndex={actual === x.id ? 0 : -1}
                onClick={() => abrir(x.id)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                  const otra = pestanas[(i + (e.key === 'ArrowRight' ? 1 : pestanas.length - 1)) % pestanas.length].id;
                  abrir(otra);
                  document.getElementById(`pestana-${otra}`)?.focus();
                }}
              >
                {x.nombre}
              </button>
            ))}
          </div>
        </div>
        <div className="quien">
          <span>
            {yo.nombre} <small>{yo.rolNombre}</small>
          </span>
          <form method="post" action="/admin/salir">
            <button type="submit" className="salir">
              Salir
            </button>
          </form>
        </div>
      </header>

      {pestanas.map((x) => (
        <div key={x.id} role="tabpanel" id={`contenido-${x.id}`} aria-labelledby={`pestana-${x.id}`} hidden={actual !== x.id}>
          <Suspense fallback={<p className="espera">Cargando…</p>}>
            {actual === x.id && x.id === 'falta' && <QueFalta estado={negocio.estado} falta={falta} permisos={permisos} />}
            {actual === x.id && x.id === 'pedidos' && <Pedidos yo={yo} />}
            {actual === x.id && x.id === 'solicitudes' && <Solicitudes />}
            {actual === x.id && x.id === 'visitas' && <Visitas mapa={mapa} />}
            {actual === x.id && x.id === 'productos' && <EditarProductos puedeCambiar={yo.permisos.includes('productos')} />}
            {actual === x.id && x.id === 'inventario' && <Inventario />}
            {actual === x.id && x.id === 'datos' && <DatosPersonales />}
            {actual === x.id && x.id === 'equipo' && <Equipo yo={yo} />}
            {actual === x.id && x.id === 'cuenta' && <MiCuenta yo={yo} />}
          </Suspense>
        </div>
      ))}
    </div>
  );
}
