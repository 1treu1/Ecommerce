// Las páginas publicadas, con lo que se cambió en el panel puesto al vuelo. Sin cambios, salen tal cual.
import type { HTMLRewriter as Reescritor } from '@cloudflare/workers-types';
import { enColombia } from '../../../base';
import type { Llegada } from '../../../base/servidor';
import { conPermisoVencido } from '../../../ficha/servidor';
import { expediente } from '../../../../negocio';
import { listaPrecios, textoDesde } from '../../ajustes';
import { htmlGaleria } from '../../galeria';
import { armarPagina, cambiosDeHoy, datosDeHoy, escaparJson, type PaginaDeHoy } from './servicio';

// Existe en Cloudflare, no en el navegador: por eso no está entre los tipos del proyecto.
declare const HTMLRewriter: new () => Reescritor;

/** Las direcciones que pueden llevar precios o fotos del panel: las páginas, los catálogos y el resumen para asistentes. */
export const cambiaConElPanel = (ruta: string) => ruta.endsWith('/') || ruta.endsWith('.html') || /^\/(catalogo\.(json|xml)|llms\.txt)$/.test(ruta);

/** Pide el archivo sin el «ya lo tengo» del navegador, que podría quedarse con una copia de antes del cambio. */
function sinCopiaVieja(peticion: Request) {
  const cabeceras = new Headers(peticion.headers);
  cabeceras.delete('if-none-match');
  cabeceras.delete('if-modified-since');
  return new Request(peticion, { headers: cabeceras });
}

/** El archivo cambiado: ya no es el mismo, así que pierde su etiqueta y no se guarda. */
function cambiado(original: Response, cuerpo: BodyInit | null) {
  const cabeceras = new Headers(original.headers);
  for (const c of ['etag', 'last-modified', 'content-length']) cabeceras.delete(c);
  cabeceras.set('Cache-Control', 'public, max-age=0, must-revalidate');
  return new Response(cuerpo, { status: original.status, headers: cabeceras });
}

function reescribir(original: Response, { vivos, galeria, ld }: PaginaDeHoy): ReadableStream | null {
  const porSlug = Object.fromEntries(vivos.map((p) => [p.slug, p]));
  // Mientras la isla del producto no se enciende, su contenido no se ve: así nadie alcanza a ver el precio de los
  // archivos. Al encenderse, la isla toma el de hoy (src/modulos/catalogo/navegador.ts) y se muestra.
  const ocultar = vivos.map((p) => `astro-island[ssr] [data-producto="${p.slug}"]`).join(',');
  let datos = '';
  const reescrita = new HTMLRewriter()
    .on('head', {
      element(e) {
        if (!vivos.length) return;
        e.append(`<script type="application/json" id="catalogo-vivo">${escaparJson(vivos)}</script>`, { html: true });
        e.append(`<style>${ocultar}{visibility:hidden}</style>`, { html: true });
      },
    })
    .on('[data-galeria]', {
      element(e) {
        if (galeria && e.getAttribute('data-galeria') === galeria.slug)
          e.setInnerContent(htmlGaleria(galeria.nombre, galeria.fondo, galeria.fotos), { html: true });
      },
    })
    .on('[data-desde]', {
      element(e) {
        const p = porSlug[e.getAttribute('data-desde') ?? ''];
        if (p) e.setInnerContent(textoDesde(p));
      },
    })
    .on('[data-lista-precios]', {
      element(e) {
        const p = porSlug[e.getAttribute('data-lista-precios') ?? ''];
        if (p) e.setInnerContent(listaPrecios(p));
      },
    })
    .on('script[type="application/ld+json"]', {
      text(t) {
        datos += t.text;
        if (!t.lastInTextNode) return void t.remove();
        t.replace(ld(datos), { html: true });
        datos = '';
      },
    })
    .transform(original as never);
  return reescrita.body as unknown as ReadableStream | null;
}

/** El catálogo para Meta y Google, sin los productos de esta lista. */
const sinProductos = (xml: string, slugs: string[]) =>
  xml.replace(/<item>[\s\S]*?<\/item>/g, (item) => (slugs.some((s) => item.includes(`<g:item_group_id>${s}</g:item_group_id>`)) ? '' : item));

/**
 * Si el permiso de un producto venció después de publicar, sale de Google sin volver a publicar: su página va con
 * noindex y el catálogo, sin él. Lo demás sigue igual: se puede pedir, como cualquier producto sin su permiso.
 * Devuelve qué hacerle a la respuesta de esta dirección, o null si el vencimiento no la toca.
 */
function sinLoVencido(ruta: string): ((r: Response) => Promise<Response>) | null {
  const vencidos = conPermisoVencido(expediente.permisos, enColombia(Date.now()).dia);
  if (!vencidos.length) return null;
  const producto = ruta.match(/^\/producto\/([a-z0-9-]+)\/$/)?.[1];
  if (producto && vencidos.includes(producto))
    return async (r) => {
      const sinIndice = cambiado(r, r.body);
      sinIndice.headers.set('X-Robots-Tag', 'noindex');
      return sinIndice;
    };
  if (ruta === '/catalogo.xml') return async (r) => cambiado(r, sinProductos(await r.text(), vencidos));
  return null;
}

/** Devuelve el archivo publicado, con los precios y las fotos de hoy si se cambiaron en el panel. */
export async function paginaDeHoy(l: Llegada): Promise<Response> {
  const quitar = sinLoVencido(l.url.pathname);
  if (!quitar) return conLoDeHoy(l);
  // Sin el «ya lo tengo»: con un 304, Google y Meta se quedarían con la copia de antes, que no dice noindex o que
  // todavía trae el producto. Y la respuesta sale sin etiqueta, para que no lo vuelvan a preguntar así.
  const r = await conLoDeHoy({ ...l, peticion: sinCopiaVieja(l.peticion) });
  return r.ok ? quitar(r) : r;
}

async function conLoDeHoy({ peticion, url, ctx, archivos }: Llegada): Promise<Response> {
  const cambios = await cambiosDeHoy(ctx, url.pathname);
  if (!cambios) return archivos(peticion);
  const original = await archivos(sinCopiaVieja(peticion));
  if (!original.ok) return original;
  const datos = await datosDeHoy(ctx, url.pathname, cambios, () => original.text());
  if (datos !== null) return cambiado(original, datos);
  if (!(original.headers.get('content-type') ?? '').includes('text/html')) return original;
  return cambiado(original, reescribir(original, await armarPagina(ctx, cambios)));
}
