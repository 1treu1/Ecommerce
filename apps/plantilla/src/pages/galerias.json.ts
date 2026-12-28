// Las fotos de cada producto como quedaron en los archivos. El Worker las junta con las que se suben
// desde el panel (src/modulos/catalogo/servidor/fotos) y arma la galería de la ficha con src/modulos/catalogo/galeria.ts.
import type { APIRoute } from 'astro';
import { fondoDe, fotosDeArchivo, todos } from '../modulos/catalogo/astro';

export const GET: APIRoute = async () => {
  const salida: Record<string, unknown> = {};
  for (const p of await todos()) {
    salida[p.id] = { nombre: p.data.nombre, fondo: fondoDe(p), fotos: await fotosDeArchivo(p) };
  }
  return new Response(JSON.stringify(salida), { headers: { 'Content-Type': 'application/json' } });
};
