// Los archivos publicados (dist) que ve el Worker en las pruebas, con productos inventados: así las pruebas no
// dependen de los precios ni de los textos de esta tienda, y sirven igual para otra.

export const FRUTA = {
  slug: 'fruta',
  nombre: 'Fruta congelada',
  foto: '/_astro/fruta.svg',
  fondo: '#ffffff',
  disponible: true,
  conservacion: 'congelado' as const,
  soloMayores: false,
  presentaciones: [
    { etiqueta: '500 g', contenido: 500, unidad: 'g' as const, precio: 7000, pesoGramos: 515 },
    { etiqueta: '1 kg', contenido: 1000, unidad: 'g' as const, precio: 13500, pesoGramos: 1025 },
  ],
};
export const LICOR = {
  slug: 'licor',
  nombre: 'Licor artesanal',
  foto: '/_astro/licor.svg',
  fondo: '#ffffff',
  disponible: true,
  conservacion: 'alcohol' as const,
  soloMayores: true,
  presentaciones: [{ etiqueta: '750 ml', contenido: 750, unidad: 'ml' as const, precio: 30000, pesoGramos: 1350 }],
};
export const DULCE = {
  slug: 'dulce',
  nombre: 'Dulce de fruta',
  foto: '/_astro/dulce.svg',
  fondo: '#ffffff',
  disponible: true,
  conservacion: 'seco' as const,
  soloMayores: false,
  presentaciones: [{ etiqueta: '50 g', contenido: 50, unidad: 'g' as const, precio: 4000, pesoGramos: 65 }],
};
export const CATALOGO = [FRUTA, LICOR, DULCE];

const GALERIAS = Object.fromEntries(
  CATALOGO.map((p) => [
    p.slug,
    {
      nombre: p.nombre,
      fondo: p.fondo,
      fotos: [
        { id: 'archivo-0', alt: `Dibujo de ${p.nombre}`, pie: null, ancho: 800, alto: 800, dibujo: true, src: p.foto, miniatura: p.foto },
        {
          id: 'archivo-1',
          alt: `Foto de ${p.nombre}`,
          pie: 'Foto de prueba.',
          ancho: 960,
          alto: 741,
          src: `/_astro/${p.slug}.webp`,
          miniatura: `/_astro/${p.slug}-m.webp`,
        },
      ],
    },
  ]),
);

export const politica = (nombre: string) => `<!doctype html><html lang="es"><head><title>${nombre}</title></head><body>
<article data-documento="${nombre}" data-version="1 de enero de 2026"><h1>${nombre}</h1><style>p{color:red}</style>
<p>Primer&nbsp;párrafo de ${nombre} con <a href="/">un enlace</a> &amp; más.</p><ul><li>Uno</li><li>Dos &lt;tres&gt; &quot;cuatro&quot; &#39;cinco&#39;</li></ul>
<!--fin-documento--></article><footer>Pie</footer></body></html>`;

const producto = (p: (typeof CATALOGO)[number]) => `<!doctype html><html lang="es"><head><title>${p.nombre}</title>
<script type="application/ld+json">${JSON.stringify({
  '@type': 'Product',
  name: p.nombre,
  sku: p.slug,
  image: ['https://ejemplo.co/foto.jpg'],
  offers: p.presentaciones.map((x) => ({ '@type': 'Offer', name: x.etiqueta, price: x.precio, availability: 'https://schema.org/InStock' })),
})}</script></head><body><div data-galeria="${p.slug}"><img src="${p.foto}"></div><dd data-lista-precios="${p.slug}">precios</dd><span data-desde="${p.slug}">desde</span></body></html>`;

const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>${CATALOGO.flatMap((p) =>
  p.presentaciones.map((x) => `<item><g:id>${p.slug}-${x.contenido}</g:id><g:price>${x.precio} COP</g:price><g:availability>in_stock</g:availability></item>`),
).join('')}</channel></rss>`;

const llms = CATALOGO.map(
  (p) =>
    `- [${p.nombre}](https://ejemplo.co/producto/${p.slug}/): Texto. ${p.presentaciones.map((x) => `${x.etiqueta} $${x.precio.toLocaleString('es-CO')}`).join(', ')}. Fin.`,
).join('\n');

const HTML = 'text/html; charset=utf-8';
export const VIDEO = Uint8Array.from({ length: 1000 }, (_, i) => i % 251);

/** Dirección → [tipo, contenido]. Lo que no está aquí responde 404, como en Cloudflare. */
export const ARCHIVOS: Record<string, [string, string | Uint8Array]> = {
  '/': [
    HTML,
    `<!doctype html><html><head><title>Inicio</title></head><body>${CATALOGO.map((p) => `<span data-desde="${p.slug}">desde</span>`).join('')}</body></html>`,
  ],
  '/admin/': [HTML, '<!doctype html><html><head><title>Panel</title></head><body>El panel</body></html>'],
  '/catalogo.json': ['application/json', JSON.stringify(CATALOGO)],
  '/galerias.json': ['application/json', JSON.stringify(GALERIAS)],
  '/catalogo.xml': ['application/xml', xml],
  '/llms.txt': ['text/plain; charset=utf-8', llms],
  '/politicas/terminos/': [HTML, politica('terminos')],
  '/politicas/datos/': [HTML, politica('datos')],
  '/_astro/clip.mp4': ['video/mp4', VIDEO],
  '/robots.txt': ['text/plain', 'User-agent: *'],
  ...Object.fromEntries(CATALOGO.map((p) => [`/producto/${p.slug}/`, [HTML, producto(p)] as [string, string]])),
};
