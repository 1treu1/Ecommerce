// La puerta del panel (/admin). Cada ruta dice quién puede usarla; la sesión, el permiso y que el cambio salga del
// propio panel se revisan aquí, una sola vez, antes de llamarla. Una ruta sin permiso declarado no compila.
import type { ExecutionContext } from '@cloudflare/workers-types';
import { ir, json, leerCookie, llegada, mismoSitio, partesDe, PRIVADO, type Entorno, type Llegada, type Metodo } from '../../../base/servidor';
import { puede, type Permiso } from '../../permisos';
import { atenderEntrada, pantallaDeEntrada } from '../entrada/rutas';
import { personaConSesion, type PersonaConSesion } from '../entrada/servicio';

export interface LlegadaAlPanel extends Llegada {
  /** Quien está usando el panel. */
  yo: PersonaConSesion;
}

/** Basta con tener `uno` de estos permisos. Si no, se responde 403 con lo que dice `no`. */
export interface Requisito {
  uno: [Permiso, ...Permiso[]];
  no: string;
}

export interface RutaDelPanel {
  metodo: Metodo | 'cualquiera';
  camino: string | RegExp;
  /** Se revisan en orden: el primero que no se cumpla pone el mensaje. */
  permisos: [Requisito, ...Requisito[]] | 'todo el equipo';
  atender(l: LlegadaAlPanel): Promise<Response>;
}

const FALTA = { ...PRIVADO, 'Content-Type': 'text/plain; charset=utf-8' };

async function atenderApi(rutas: RutaDelPanel[], l: Llegada): Promise<Response> {
  const yo = await personaConSesion(l.ctx, leerCookie(l.peticion, 'sesion'));
  if (!yo) return json({ error: 'Sin sesión' }, 401);
  const metodo = l.peticion.method;
  for (const r of rutas) {
    if (r.metodo !== 'cualquiera' && r.metodo !== metodo) continue;
    const partes = partesDe(r.camino, l.url.pathname);
    if (!partes) continue;
    const falta = r.permisos !== 'todo el equipo' && r.permisos.find((q) => !q.uno.some((p) => puede(yo, p)));
    if (falta) return json({ error: falta.no }, 403);
    if (metodo !== 'GET' && !mismoSitio(l.peticion, l.url)) return json({ error: 'Solo se puede cambiar desde el panel.' }, 403);
    try {
      return await r.atender({ ...l, partes, yo });
    } catch (e) {
      return json({ error: 'No se pudo leer la base', detalle: e instanceof Error ? e.message : String(e) }, 500);
    }
  }
  return json({ error: 'No existe' }, 404);
}

/** La página del panel, con las cabeceras que la mantienen privada. */
async function pagina(l: Llegada): Promise<Response> {
  const publicada = await l.archivos(new Request(new URL('/admin/', l.url), l.peticion));
  const r = new Response(publicada.body, publicada);
  for (const [k, v] of Object.entries(PRIVADO)) r.headers.set(k, v);
  // El mapa de calor carga la tienda dentro del panel, en un marco del mismo sitio.
  r.headers.set('Content-Security-Policy', "frame-ancestors 'none'; frame-src 'self'");
  return r;
}

/** Todo lo que empieza por /admin: las rutas del equipo, la entrada y la página. */
export async function atenderPanel(rutas: RutaDelPanel[], peticion: Request, url: URL, env: Entorno, ejecucion: ExecutionContext): Promise<Response> {
  if (!env.FIRMA_ADMIN || !env.BASE) return new Response('El panel todavía no está configurado.', { status: 503, headers: FALTA });
  const l = llegada(peticion, url, env, ejecucion, []);
  if (url.pathname.startsWith('/admin/api/')) return atenderApi(rutas, l);

  const entrada = await atenderEntrada(l);
  if (entrada) return entrada;
  const enLaPuerta = url.pathname === '/admin' || url.pathname === '/admin/';
  if (!enLaPuerta) return ir('/admin/');
  return (await personaConSesion(l.ctx, leerCookie(peticion, 'sesion'))) ? pagina(l) : pantallaDeEntrada(l);
}
