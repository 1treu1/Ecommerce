// Precios y disponibilidad de hoy. Con esto el carrito revisa lo que tenía guardado.
import type { APIRoute } from 'astro';
import { paraCatalogo, todos } from '../lib/tienda';

export const GET: APIRoute = async () => Response.json((await todos()).map(paraCatalogo));
