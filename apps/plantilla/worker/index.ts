// La puerta de la tienda en Cloudflare. Va delante de los archivos de dist:
// - quien entra por http o por www se va a la dirección segura y sin www, con el mismo camino (http://www.tienda.com/pedido/
//   → https://tienda.com/pedido/): nada viaja sin cifrar y hay una sola dirección para compartir y para Google;
// - /api/… y /fotos/… las atiende el módulo dueño (worker/rutas.ts);
// - /admin abre el panel del equipo, que pide sesión y revisa el permiso de cada ruta (src/modulos/equipo);
// - las páginas y los catálogos salen con los precios y las fotos de hoy, si se cambiaron en el panel (src/modulos/catalogo);
// - los videos (.mp4) salen por partes, como los pide Safari (src/modulos/base/servidor/videos.ts);
// - todo lo demás son los archivos de dist, tal cual, con las cabeceras de public/_headers.
// Una vez al día se borra lo que ya no hace falta guardar (worker/limpieza.ts) y se archiva la versión publicada de cada política.
import type { ExecutionContext, ScheduledController } from '@cloudflare/workers-types';
import { abrirContexto, atenderPublica, esVideo, llegada, porPartes, type Entorno } from '../src/modulos/base/servidor';
import { cambiaConElPanel, complementarAjustes, paginaDeHoy } from '../src/modulos/catalogo/servidor';
import { atenderPanel } from '../src/modulos/equipo/servidor';
import { conExistencias } from '../src/modulos/inventario/servidor';
import { archivarVersiones } from '../src/modulos/legal/servidor';
import { sitio } from '../src/modulos/seo';
import { limpiar } from './limpieza';
import { RUTAS_DEL_PANEL, RUTAS_PUBLICAS } from './rutas';

// El catálogo no conoce el inventario: aquí se le dice que lo agotado también sale de ahí.
complementarAjustes(conExistencias);

export default {
  async fetch(peticion: Request, env: Entorno, ejecucion: ExecutionContext): Promise<Response> {
    const url = new URL(peticion.url);
    if (url.protocol === 'http:' || url.hostname.startsWith('www.')) {
      url.protocol = 'https:';
      url.hostname = url.hostname.replace(/^www\./, '');
      return Response.redirect(url.toString(), 301);
    }
    const publica = await atenderPublica(RUTAS_PUBLICAS, peticion, url, env, ejecucion);
    if (publica) return publica;
    const ruta = url.pathname;
    if (ruta === '/admin' || ruta.startsWith('/admin/')) return atenderPanel(RUTAS_DEL_PANEL, peticion, url, env, ejecucion);
    if (peticion.method === 'GET' && env.BASE && cambiaConElPanel(ruta)) return paginaDeHoy(llegada(peticion, url, env, ejecucion, []));
    const archivo = await env.ASSETS.fetch(peticion);
    return esVideo(ruta) ? porPartes(peticion, archivo) : archivo;
  },

  async scheduled(evento: ScheduledController, env: Entorno, ejecucion: ExecutionContext): Promise<void> {
    if (!env.BASE) return;
    ejecucion.waitUntil(limpiar(env.BASE, evento.scheduledTime));
    ejecucion.waitUntil(archivarVersiones(abrirContexto(env, sitio(), ejecucion)));
  },
};
