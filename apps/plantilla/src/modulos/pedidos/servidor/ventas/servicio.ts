import type { Contexto } from '../../../base/servidor';
import { contarSesiones } from '../../../medicion/servidor';
import * as repo from '../repositorio';

/** Las ventas en cifras, sin datos de personas, junto a las visitas de esos días. */
export async function ventas(ctx: Contexto, dias: number) {
  const desde = Date.now() - dias * 86400_000;
  const [totales, porEstado, porDia, porProducto, porMunicipio, visitas] = await ctx.db.batch([...repo.ventas(ctx.db, desde), contarSesiones(ctx.db, desde)]);
  const t = totales.results[0] as Partial<repo.Totales>;
  return {
    dias,
    pedidos: t.pedidos ?? 0,
    ventas: t.ventas ?? 0,
    valor: t.valor ?? 0,
    cancelados: t.cancelados ?? 0,
    ticket: t.ventas ? Math.round((t.valor ?? 0) / t.ventas) : 0,
    sesiones: (visitas.results[0] as { sesiones?: number } | undefined)?.sesiones ?? 0,
    porEstado: porEstado.results,
    porDia: porDia.results,
    porProducto: porProducto.results,
    porMunicipio: porMunicipio.results,
  };
}
