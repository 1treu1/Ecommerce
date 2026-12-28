// La galería de fotos de la ficha del producto: una pista que se desliza (con el dedo o con las
// miniaturas) y muestra una foto a la vez. La arma Astro al publicar (con las fotos de los archivos) y el
// Worker al entregar la página (si en el panel se subieron fotos o se cambió el orden): por eso el HTML
// sale de esta sola función.

export interface FotoGaleria {
  id: string; // "archivo-0" (de src/content/productos) o "subida-<id>" (del panel)
  alt: string;
  pie?: string | null;
  ancho: number;
  alto: number;
  dibujo?: boolean; // SVG: se muestra entero sobre el color de fondo
  src: string; // la imagen por defecto
  avif?: string; // srcset en AVIF
  webp?: string; // srcset en WebP
  miniatura: string;
}

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const TAMANOS = '(min-width: 64rem) 47vw, 100vw';

function imagen(f: FotoGaleria, i: number) {
  const carga = i === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy" decoding="async"';
  // --ancho: las fotos pequeñas no se agrandan más de la cuenta (se verían borrosas).
  const tope = f.dibujo ? '' : ` style="--ancho:${f.ancho}px"`;
  const img = `<img src="${esc(f.src)}" alt="${esc(f.alt)}" width="${f.ancho}" height="${f.alto}"${tope} ${carga}>`;
  if (f.dibujo || (!f.avif && !f.webp)) return img;
  return `<picture>${f.avif ? `<source type="image/avif" srcset="${esc(f.avif)}" sizes="${TAMANOS}">` : ''}${
    f.webp ? `<source type="image/webp" srcset="${esc(f.webp)}" sizes="${TAMANOS}">` : ''
  }${img}</picture>`;
}

/** El contenido de <div data-galeria>: la pista con las fotos y, si hay más de una, las miniaturas. */
export function htmlGaleria(nombre: string, fondo: string, fotos: FotoGaleria[]): string {
  const n = fotos.length;
  const pista = fotos
    .map(
      (f, i) =>
        `<figure class="galeria-foto${f.dibujo ? ' es-dibujo' : ''}" data-foto="${esc(f.id)}" style="background:${esc(fondo)}"${
          n > 1 ? ` role="group" aria-roledescription="foto" aria-label="${i + 1} de ${n}"` : ''
        }>${imagen(f, i)}${f.pie ? `<figcaption>${esc(f.pie)}</figcaption>` : ''}</figure>`,
    )
    .join('');
  const miniaturas =
    n > 1
      ? `<div class="galeria-miniaturas" role="group" aria-label="Elegir foto">${fotos
          .map(
            (f, i) =>
              `<button type="button" data-ir="${i}" aria-label="Ver foto ${i + 1} de ${n}: ${esc(f.alt)}"${i === 0 ? ' aria-current="true"' : ''} style="background:${esc(fondo)}"><img src="${esc(f.miniatura)}" alt="" width="64" height="64" loading="lazy" decoding="async"${f.dibujo ? ' class="es-dibujo"' : ''}></button>`,
          )
          .join('')}</div>`
      : '';
  return `<div class="galeria-pista"${n > 1 ? ` tabindex="0" aria-label="Fotos de ${esc(nombre)}. Desliza o usa las miniaturas."` : ''}>${pista}</div>${miniaturas}`;
}

/** Junta las fotos de los archivos con las del panel, en el orden guardado y sin las ocultas. */
export function ordenarGaleria(archivo: FotoGaleria[], subidas: FotoGaleria[], orden: string[] = [], ocultas: string[] = []): FotoGaleria[] {
  const todas = [...archivo, ...subidas];
  const porId = new Map(todas.map((f) => [f.id, f]));
  const vistas = new Set<string>();
  const salida: FotoGaleria[] = [];
  for (const id of [...orden, ...todas.map((f) => f.id)]) {
    const f = porId.get(id);
    if (!f || vistas.has(id) || ocultas.includes(id)) continue;
    vistas.add(id);
    salida.push(f);
  }
  return salida.length ? salida : archivo.slice(0, 1); // nunca sin foto
}

/** La foto subida desde el panel, como la galería la necesita. Los archivos están en /fotos/<id>-<ancho>.webp */
export function fotoSubida(f: { id: string; alt: string; pie?: string | null; ancho: number; alto: number; anchos: number[]; tipo: string }): FotoGaleria {
  const ext = f.tipo === 'image/jpeg' ? 'jpg' : 'webp';
  const anchos = [...f.anchos].sort((a, b) => a - b);
  const mayor = anchos[anchos.length - 1];
  const srcset = anchos.map((w) => `/fotos/${f.id}-${w}.${ext} ${Math.min(w, f.ancho)}w`).join(', ');
  return {
    id: `subida-${f.id}`,
    alt: f.alt,
    pie: f.pie,
    ancho: Math.min(f.ancho, mayor),
    alto: Math.round((f.alto * Math.min(f.ancho, mayor)) / f.ancho),
    src: `/fotos/${f.id}-${mayor}.${ext}`,
    ...(ext === 'webp' ? { webp: srcset } : {}),
    miniatura: `/fotos/${f.id}-${anchos[0]}.${ext}`,
  };
}
