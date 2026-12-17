// Qué palabras de camucamu quedan en una tienda construida: en el texto visible de cada página y en los archivos
// que baja el navegador. También cuántas páginas están fuera de Google. Solo lee.
// Uso: node palabras.mjs <carpeta dist>
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const PALABRAS = [
  'camu', 'agrocamucamu', 'pulpa', 'vino', 'mermelada', 'fruta', 'cosecha', 'perecedera', 'congelad', 'icopor', 'termo',
  'legu[ií]zamo', 'putumayo', 'r[ií]o', 'orilla', 'lancha', 'satena', 'asociaci[oó]n', 'sin [aá]nimo de lucro',
  'invima', 'registro sanitario', 'tornagu[ií]a', 'gobernaci[oó]n', 'alcohol', '18 años',
];

const dist = process.argv[2];
if (!dist) throw new Error('Uso: node palabras.mjs <carpeta dist>');

const andar = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? andar(p) : [p];
  });
const archivos = andar(dist).sort();
const corto = (f) => relative(dist, f).replace(/\\/g, '/');

/** Lo que una persona o un buscador alcanza a leer: sin scripts, estilos ni etiquetas. */
const visible = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<astro-island[^>]*>/g, ' ')
    .replace(/\b(?:alt|aria-label|content|title|placeholder)="([^"]*)"/g, '>$1<')
    .replace(/<[^>]+>/g, ' ');

const contar = (texto) =>
  PALABRAS.map((p) => [p, (texto.match(new RegExp(`(?<![a-záéíóúñ])${p}`, 'gi')) ?? []).length]).filter(([, n]) => n);

let total = 0;
for (const f of archivos) {
  const nombre = corto(f);
  // La lista de municipios del DANE trae nombres que se parecen, y no es texto de la tienda.
  if (!/\.(html|xml|txt|json|js)$/.test(nombre) || nombre === 'municipios.json') continue;
  const texto = readFileSync(f, 'utf8');
  const halladas = contar(nombre.endsWith('.html') ? visible(texto) : texto);
  const suma = halladas.reduce((s, [, n]) => s + n, 0);
  total += suma;
  if (suma) console.log(String(suma).padStart(4), nombre, '|', halladas.map(([p, n]) => `${p.replace(/\[.*?\]/g, (x) => x[1])} ${n}`).join(', '));
}
console.log('total', total);

const paginas = archivos.filter((f) => f.endsWith('.html'));
const cerradas = paginas.filter((f) => /<meta name="robots" content="noindex/.test(readFileSync(f, 'utf8')));
console.log(`fuera de Google: ${cerradas.length} de ${paginas.length} páginas`);
