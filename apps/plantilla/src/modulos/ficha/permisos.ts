// Los permisos para vender (INVIMA, ICA…): a qué producto cubren y hasta cuándo. Un permiso vencido cuenta como no tenerlo.
import type { Permiso } from './esquema';

/** Los días se comparan como texto: "2030-12-19". */
export const vigente = (p: Pick<Permiso, 'vence'>, hoy: string) => !p.vence || p.vence >= hoy;

export interface ProductoConPermiso {
  id: string;
  /** no-necesita, por-confirmar o el id de un permiso. */
  permiso: string;
}

export type SituacionDelPermiso = 'no-necesita' | 'vigente' | 'vencido' | 'falta';

export function situacionDelPermiso(producto: ProductoConPermiso, permisos: Permiso[], hoy: string): SituacionDelPermiso {
  if (producto.permiso === 'no-necesita') return 'no-necesita';
  const suyo = permisos.find((p) => p.id === producto.permiso && p.cubre[producto.id]);
  if (!suyo) return 'falta';
  return vigente(suyo, hoy) ? 'vigente' : 'vencido';
}

/** Sin el permiso que necesita, un producto se puede pedir, pero no sale en Google ni en los catálogos. */
export const permisoAlDia = (s: SituacionDelPermiso) => s === 'no-necesita' || s === 'vigente';

/** Los productos con permiso, pero ya vencido. El Worker los revisa cada día: los saca de Google sin volver a publicar. */
export const conPermisoVencido = (permisos: Permiso[], hoy: string): string[] => {
  const cubiertos = (lista: Permiso[]) => new Set(lista.flatMap((p) => Object.keys(p.cubre)));
  const alDia = cubiertos(permisos.filter((p) => vigente(p, hoy)));
  return [...cubiertos(permisos)].filter((id) => !alDia.has(id));
};
