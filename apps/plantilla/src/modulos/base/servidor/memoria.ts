// Para no ir a la base en cada página: lo leído se recuerda unos segundos en memoria y otros tantos en la
// caché de Cloudflare. Un cambio hecho en otra parte del mundo se ve cuando vence.
import type { Cache } from '@cloudflare/workers-types';
import type { Contexto } from './entorno';

const cache = () => (caches as unknown as { default: Cache }).default;

/** `camino`: con qué nombre se guarda en la caché. `vacio`: qué se usa si todavía no se ha podido leer nada. */
export function recordar<T extends object>(camino: string, vacio: T, segundos: number) {
  let memoria: { valor: T | null; t: number } = { valor: null, t: 0 };
  const llave = (ctx: Contexto) => new URL(camino, ctx.origen).href;
  return {
    /** Lo recordado o, si ya venció, lo que traiga `buscar`. Si falla, se sigue con lo último que se supo. */
    async leer(ctx: Contexto, buscar: () => Promise<T>): Promise<T> {
      const ahora = Date.now();
      if (memoria.valor && ahora - memoria.t < segundos * 1000) return memoria.valor;
      try {
        const guardado = await cache().match(llave(ctx));
        if (guardado) {
          memoria = { valor: await guardado.json<T>(), t: ahora };
          return memoria.valor as T;
        }
        const valor = await buscar();
        memoria = { valor, t: ahora };
        const copia = new Response(JSON.stringify(valor), { headers: { 'Content-Type': 'application/json', 'Cache-Control': `max-age=${segundos}` } });
        ctx.despues(cache().put(llave(ctx), copia as never));
        return valor;
      } catch {
        return memoria.valor ?? vacio;
      }
    },
    /** Después de un cambio: que esta parte de Cloudflare lo vea ya. */
    async olvidar(ctx: Contexto) {
      memoria = { valor: null, t: 0 };
      try {
        await cache().delete(llave(ctx));
      } catch {
        // si no se pudo, vence sola en unos segundos
      }
    },
  };
}
