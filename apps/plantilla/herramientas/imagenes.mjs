// La imagen para compartir (1200 × 630, la que sale al pegar el enlace en WhatsApp) y el ícono de la pestaña, con el
// nombre y los colores de la marca. Si la tienda tiene logo, se cambian a mano por los suyos.
// Uso: npm run imagenes   (escribe public/favicon.svg y public/compartir.png). El generador la usa al armar la tienda.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { leerFicha } from './leer-ficha.mjs';

const escapar = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const LETRA = "'Segoe UI', Arial, Helvetica, sans-serif";
const ANCHO_UTIL = 1040;

/** El nombre en una o dos líneas, del tamaño más grande que quepa en el ancho (la letra mide más o menos 0,56 de alto). */
export function lineasDelNombre(nombre) {
  const tam = (texto) => Math.min(140, Math.floor(ANCHO_UTIL / (texto.length * 0.56)));
  const palabras = nombre.trim().split(/\s+/);
  if (palabras.length === 1 || tam(nombre) >= 96) return { lineas: [nombre.trim()], tam: tam(nombre.trim()) };
  let mejor = { lineas: [nombre.trim()], tam: tam(nombre.trim()) };
  for (let i = 1; i < palabras.length; i++) {
    const lineas = [palabras.slice(0, i).join(' '), palabras.slice(i).join(' ')];
    const t = Math.min(...lineas.map(tam));
    if (t > mejor.tam) mejor = { lineas, tam: t };
  }
  return mejor;
}

/** La imagen para compartir: el nombre en el color de la letra principal, sobre el color principal. */
export function svgCompartir({ nombre, colores }) {
  const { lineas, tam } = lineasDelNombre(nombre);
  const alto = Math.round(tam * 1.1);
  const primera = Math.round(315 - (alto * lineas.length) / 2 + tam * 0.78);
  const textos = lineas.map(
    (l, i) =>
      `<text x="80" y="${primera + i * alto}" font-family="${LETRA}" font-weight="700" font-size="${tam}" fill="${colores['primary-foreground']}">${escapar(l)}</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${colores.primary}"/>
${textos.join('\n')}
</svg>`;
}

/** El ícono: la primera letra del nombre en un cuadro redondeado del color principal. */
export function svgIcono({ nombre, colores }) {
  const inicial = [...nombre.trim()][0]?.toLocaleUpperCase('es-CO') ?? '·';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="${colores.primary}"/>
<text x="32" y="45" text-anchor="middle" font-family="system-ui, ${LETRA}" font-weight="700" font-size="38" fill="${colores['primary-foreground']}">${escapar(inicial)}</text>
</svg>
`;
}

/** Escribe `favicon.svg` y `compartir.png` en la carpeta. */
export async function hacerImagenes({ nombre, colores }, carpeta) {
  writeFileSync(join(carpeta, 'favicon.svg'), svgIcono({ nombre, colores }));
  await sharp(Buffer.from(svgCompartir({ nombre, colores })))
    .png({ compressionLevel: 9 })
    .toFile(join(carpeta, 'compartir.png'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { negocio, marca } = await leerFicha();
  const carpeta = fileURLToPath(new URL('../public/', import.meta.url));
  await hacerImagenes({ nombre: negocio.nombre, colores: marca.colores }, carpeta);
  console.log(`Listas public/favicon.svg y public/compartir.png para «${negocio.nombre}».`);
}
