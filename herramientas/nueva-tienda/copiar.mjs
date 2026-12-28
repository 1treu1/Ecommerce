// Copia la plantilla a la carpeta de la tienda nueva. No copia lo que se genera solo (node_modules, dist…), ni secretos,
// ni lo que es de la tienda de muestra: sus productos, sus dibujos y las guías de la plantilla (la tienda trae las suyas).
import { cpSync } from 'node:fs';
import { relative, sep } from 'node:path';

/** En la raíz de la plantilla. */
const FUERA = new Set([
  'node_modules',
  'dist',
  '.astro',
  '.wrangler',
  'capturas',
  '.taste-skill',
  '.dev.vars',
  'CLAVE-ADMIN.txt',
  'README.md',
  'AGENTS.md',
  'PLANTILLA.md',
]);
/** Lo de la tienda de muestra: el generador escribe en su lugar lo de la tienda nueva. */
const DE_LA_MUESTRA = ['src/content/productos', 'src/assets/muestra'];

export const seCopia = (ruta) => {
  if (!ruta) return true;
  const partes = ruta.split('/');
  if (partes.length === 1 && (FUERA.has(ruta) || ruta.startsWith('.env'))) return false;
  return !DE_LA_MUESTRA.some((f) => ruta === f || ruta.startsWith(`${f}/`));
};

/** Copia `plantilla` en `app` (que no existe todavía). */
export function copiarPlantilla(plantilla, app) {
  cpSync(plantilla, app, { recursive: true, filter: (origen) => seCopia(relative(plantilla, origen).split(sep).join('/')) });
}
