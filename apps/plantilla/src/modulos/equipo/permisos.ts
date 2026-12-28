// Qué puede hacer cada persona del equipo en el panel. Lo usan el Worker (que es el que decide) y el panel
// (que solo esconde lo que no se puede usar). Si cambias algo aquí, cambia en los dos lados.
// Lo que está apagado en la ficha (negocio.modulos) no da permisos: sin inventario, nadie lo lleva.
import { negocio } from '../../negocio';

export type Rol = 'dueno' | 'ventas' | 'bodega' | 'lectura';

export type Permiso =
  | 'visitas' // ver las visitas de la tienda
  | 'reportes' // ver las ventas en cifras, sin datos de personas
  | 'pedidos' // ver los pedidos con los datos del cliente
  | 'pedidos.todo' // cambiar cualquier estado, registrar pagos y cancelar
  | 'pedidos.bodega' // marcar preparación, envío (con guía) y entrega
  | 'productos' // precios, agotados y fotos
  | 'inventario' // registrar entradas, ajustes y conteos del inventario
  | 'solicitudes' // PQR y solicitudes de datos personales
  | 'datos' // buscar a una persona, exportar sus datos y anonimizarlos
  | 'equipo'; // dar y quitar acceso, ver la actividad

const { inventario, medicion } = negocio.modulos;
const encendido = (p: Permiso) => (p !== 'inventario' || inventario) && (p !== 'visitas' || medicion);
const rol = (nombre: string, explica: (string | false)[], permisos: Permiso[]) => ({
  nombre,
  explica: explica.filter(Boolean).join(' '),
  permisos: permisos.filter(encendido),
});

export const ROLES: Record<Rol, { nombre: string; explica: string; permisos: Permiso[] }> = {
  dueno: rol(
    'Dueño',
    ['Todo, incluido dar y quitar acceso al equipo.'],
    ['visitas', 'reportes', 'pedidos', 'pedidos.todo', 'pedidos.bodega', 'productos', 'inventario', 'solicitudes', 'datos', 'equipo'],
  ),
  ventas: rol(
    'Ventas',
    ['Pedidos, pagos, clientes, PQR y solicitudes de datos.', inventario && 'Ve el inventario, pero no lo cambia.'],
    ['visitas', 'reportes', 'pedidos', 'pedidos.todo', 'pedidos.bodega', 'solicitudes', 'datos'],
  ),
  bodega: rol(
    'Bodega',
    [inventario ? 'Ve los pedidos confirmados, marca preparación, envío y entrega, y lleva el inventario.' : 'Ve los pedidos confirmados y marca preparación, envío y entrega.'],
    ['pedidos', 'pedidos.bodega', 'inventario'],
  ),
  lectura: rol(
    'Solo lectura',
    [medicion ? 'Ve las visitas y las ventas en cifras.' : 'Ve las ventas en cifras.', 'No ve datos de clientes.'],
    ['visitas', 'reportes'],
  ),
};

export const esRol = (r: unknown): r is Rol => typeof r === 'string' && r in ROLES;

/** Los permisos de una persona: los de su rol y, si se le dio, el de productos. */
export function permisosDe(p: { rol: string; precios?: number | boolean }): Permiso[] {
  const base = esRol(p.rol) ? ROLES[p.rol].permisos : [];
  return p.precios && !base.includes('productos') ? [...base, 'productos'] : base;
}

export const puede = (p: { rol: string; precios?: number | boolean } | null | undefined, permiso: Permiso) => !!p && permisosDe(p).includes(permiso);
