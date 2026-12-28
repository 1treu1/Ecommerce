// npm run nueva-tienda: arma una tienda nueva desde la plantilla (specs/003-plantilla/spec.md, sección 6).
//
//   npm run nueva-tienda                                 pregunta los datos en la pantalla
//   npm run nueva-tienda -- --datos tienda.json          los lee de un archivo (la forma está en LEEME.md)
//   npm run nueva-tienda -- --destino ../mi-tienda       sigue donde iba, si algo se cortó (R30)
//
// En tu computador revisa la ficha, copia la plantilla, escribe la ficha y los documentos, instala, corre las pruebas,
// construye y revisa el diseño. Si algo falla, para ahí. Al final pregunta si guarda el primer commit.
// A Cloudflare solo va si le dices que sí, después de mostrarte la cuenta y los nombres (cloudflare.mjs).
//
// Para no contestar en la pantalla:
//   --commit / --sin-commit            guarda (o no) los commits sin preguntar
//   --cloudflare / --sin-cloudflare    sigue (o no) en Cloudflare sin preguntar; antes de crear algo, igual pregunta
//   --si-a-cloudflare                  tampoco pregunta antes de crear: úsalo solo si ya viste la cuenta y los nombres
//   --hasta <paso>                     para en ese paso de tu computador (y no va a Cloudflare)
//   --enlazar-modulos                  no instala: usa las librerías de la plantilla (para ensayar sin internet)
//   --wrangler <archivo.mjs>           un Wrangler de mentira, para las pruebas (pruebas/wrangler-de-mentira.mjs)
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { despedida, llamarWrangler, PASOS_CLOUDFLARE, retomarCuenta } from './cloudflare.mjs';
import { copiarPlantilla } from './copiar.mjs';
import { leerArchivoDeDatos, revisarDatos } from './datos.mjs';
import { documentos, fechaEnPalabras, MATRIZ_LEIDA, matrizVieja } from './documentos.mjs';
import { escribirFicha } from './ficha.mjs';
import { commitDeLaPlantilla, ECOMMERCE, herramienta, moduloFicha, PLANTILLA } from './plantilla.mjs';
import { preguntar } from './preguntas.mjs';

const ARCHIVO_DE_ESTADO = '.nueva-tienda.json';

/** El día de hoy en Colombia: "2026-12-17". */
export const hoyEnColombia = () => new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
const huellaDe = (datos) => createHash('sha256').update(JSON.stringify(datos)).digest('hex');

export function leerEstado(destino) {
  const ruta = join(destino, ARCHIVO_DE_ESTADO);
  return existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : null;
}
const guardarEstado = (destino, estado) => writeFileSync(join(destino, ARCHIVO_DE_ESTADO), `${JSON.stringify(estado, null, 2)}\n`);

/**
 * Corre un comando en una carpeta y muestra lo que dice. Uno de npm va como texto (en Windows necesita la consola), y es
 * siempre fijo; uno con datos (como el mensaje del commit) va como lista, sin consola de por medio.
 */
export function correr(comando, cwd) {
  const r = Array.isArray(comando)
    ? spawnSync(comando[0], comando.slice(1), { cwd, stdio: 'inherit' })
    : spawnSync(comando, { cwd, shell: true, stdio: 'inherit' });
  return r.status === 0;
}

export const GITIGNORE = `# Lo que el generador anota para seguir donde iba (npm run nueva-tienda)
${ARCHIVO_DE_ESTADO}
node_modules/

# Claves: nunca al repositorio
.env*
.dev.vars*
CLAVE-ADMIN.txt

# Fotos y videos originales: pueden salir personas. A la tienda solo pasan copias revisadas.
media/
`;

/** Los pasos en tu computador, en orden. Cada uno devuelve false si falló (y ya dijo por qué). */
export const PASOS = [
  {
    id: 'copiar',
    titulo: 'Copio la plantilla',
    hacer({ destino, app, estado, hoy }) {
      copiarPlantilla(PLANTILLA, app);
      writeFileSync(join(destino, '.gitignore'), GITIGNORE);
      copyFileSync(join(ECOMMERCE, '02-constitucion.md'), join(destino, '02-constitucion.md'));
      // R4: de qué commit de la plantilla salió, para comparar después (npm run comparar).
      const origen = { ...estado.plantilla, fecha: hoy, comparar: 'npm run comparar -- <esta carpeta>, desde Ecommerce' };
      writeFileSync(join(destino, 'plantilla.json'), `${JSON.stringify(origen, null, 2)}\n`);
    },
  },
  {
    id: 'ficha',
    titulo: 'Escribo la ficha, los productos, la imagen para compartir y el ícono',
    async hacer({ app, ficha, m, hoy, io }) {
      const { hacerImagenes } = await herramienta('imagenes.mjs');
      const escritos = await escribirFicha(ficha, app, { hoy, etiqueta: m.etiqueta, hacerImagenes, plantilla: PLANTILLA });
      // Lo que quedó escrito se vuelve a leer, como lo leerá la tienda, y tiene que decir lo mismo.
      const { importar } = await herramienta('leer-ficha.mjs');
      const leida = await importar(
        [
          "export { negocio, expediente } from './src/negocio';",
          "export { zonas, servicios } from './src/data/envios';",
          "export { marca } from './src/data/marca';",
        ].join('\n'),
        app,
      );
      for (const parte of ['negocio', 'expediente', 'zonas', 'servicios', 'marca'])
        if (JSON.stringify(leida[parte]) !== JSON.stringify(ficha[parte]))
          throw new Error(`Lo que se escribió en la ficha (${parte}) no dice lo mismo que los datos.`);
      io.escribir(`  ${escritos.length} archivos.`);
    },
  },
  {
    id: 'documentos',
    titulo: 'Lleno los documentos de la tienda',
    async hacer({ destino, app, ficha, falta, hoy, m, io }) {
      const hechos = await documentos({ ficha, falta, hoy, m, app });
      for (const d of hechos) {
        mkdirSync(dirname(join(destino, d.ruta)), { recursive: true });
        writeFileSync(join(destino, d.ruta), d.contenido);
      }
      io.escribir(`  ${hechos.map((d) => d.ruta).join(', ')}.`);
      // R36: las normas cambian. Con más de 6 meses, la matriz se revisa antes de vender.
      if (matrizVieja(hoy))
        io.escribir(`  Ojo: las normas de la matriz legal se leyeron el ${fechaEnPalabras(MATRIZ_LEIDA)}, hace más de 6 meses. Que un abogado la revise antes de vender.`);
    },
  },
  {
    id: 'instalar',
    titulo: 'Instalo las librerías',
    hacer({ app, opciones, io }) {
      // Para ensayar sin internet: usa las de la plantilla, sin copiarlas.
      if (opciones.flags.has('enlazar-modulos')) return void symlinkSync(join(PLANTILLA, 'node_modules'), join(app, 'node_modules'), 'junction');
      return io.correr('npm ci --no-audit --no-fund', app);
    },
  },
  { id: 'pruebas', titulo: 'Corro las pruebas del núcleo', hacer: ({ app, io }) => io.correr('npm test', app) },
  { id: 'fechar', titulo: 'Les pongo fecha a las políticas', hacer: ({ app, io }) => io.correr('npm run fechar', app) },
  { id: 'construir', titulo: 'Reviso los tipos, construyo y reviso el diseño', hacer: ({ app, io }) => io.correr('npm run build', app) },
  { id: 'probar-tienda', titulo: 'Pruebo un pedido con la ficha de la tienda', hacer: ({ app, io }) => io.correr('npm run probar-tienda', app) },
  {
    id: 'commit',
    titulo: 'El primer commit',
    async hacer({ destino, ficha, estado, opciones, io }) {
      if (!(await quiereCommit(opciones, io, `¿Guardo el primer commit en ${destino}?`)))
        return void io.escribir('  Sin commit. Lo puedes hacer después con git.');
      const mensaje = `Primera versión de ${ficha.negocio.nombre}, desde la plantilla (${estado.plantilla.commit.slice(0, 7)})`;
      const hecho =
        io.correr(['git', 'init', '-q', '-b', 'main'], destino) &&
        io.correr(['git', 'add', '-A'], destino) &&
        io.correr(['git', 'commit', '-q', '-m', mensaje], destino);
      if (hecho) estado.git = true;
      return hecho;
    },
  },
];

const quiereCommit = async (opciones, io, pregunta) => opciones.flags.has('commit') || (!opciones.flags.has('sin-commit') && (await io.siNo(pregunta)));

/** El último paso en Cloudflare: wrangler.jsonc ya dice la cuenta y la base. Si la tienda tiene commits, se guarda. */
const GUARDAR_LA_CUENTA = {
  id: 'commit-cloudflare',
  titulo: 'Guardo en git la cuenta y la base de Cloudflare',
  async hacer({ destino, ficha, estado, opciones, io }) {
    if (!estado.git) return void io.escribir('  No hace falta: la tienda todavía no tiene commits.');
    const archivo = `apps/${ficha.negocio.slug}/wrangler.jsonc`;
    // git diff --quiet dice 0 si el archivo no cambió.
    if (io.correr(['git', 'diff', '--quiet', 'HEAD', '--', archivo], destino)) return void io.escribir('  No cambió nada.');
    if (!(await quiereCommit(opciones, io, `¿Guardo en git el cambio de ${archivo} (la cuenta y la base)?`)))
      return void io.escribir('  Sin commit. Lo puedes hacer después con git.');
    return io.correr(['git', 'commit', '-q', '-m', `${ficha.negocio.nombre} en Cloudflare: su cuenta y su base`, '--', archivo], destino);
  },
};

/** Si los datos cambian, se vuelve a hacer desde la ficha. En Cloudflare, solo publicar: la base y los secretos se quedan. */
const SE_REPITEN = [
  ...PASOS.slice(PASOS.findIndex((p) => p.id === 'ficha'))
    .map((p) => p.id)
    .filter((id) => id !== 'commit'),
  'fotos',
  'publicar',
  'en-vivo',
];

function decir(io, titulo, lista) {
  if (!lista.length) return;
  io.escribir(`\n${titulo}`);
  for (const x of lista) io.escribir(`  • ${x}`);
}

/**
 * Arma la tienda. `opciones`: { datos, destino, hasta, flags: Set }. `io`: { leer, escribir, siNo, correr }.
 * Devuelve { ok, destino } y, si se armó, la revisión de la ficha.
 */
export async function nuevaTienda(opciones, io) {
  const m = await moduloFicha();
  const hoy = opciones.hoy ?? hoyEnColombia();
  let estado = opciones.destino ? leerEstado(resolve(opciones.destino)) : null;

  let rutaDatos = opciones.datos ? resolve(opciones.datos) : estado?.datos;
  let datos;
  let carpeta;
  if (rutaDatos) ({ datos, carpeta } = leerArchivoDeDatos(rutaDatos));
  else {
    datos = await preguntar({ leer: io.leer, escribir: io.escribir, m });
    // Las fotos, con su ruta completa: el archivo de datos se guarda en otra carpeta.
    for (const p of datos.productos) for (const f of p.fotos ?? []) if (!isAbsolute(f.archivo)) f.archivo = resolve(f.archivo);
    carpeta = process.cwd();
  }

  const r = revisarDatos(datos, m, carpeta, hoy);
  decir(io, 'La ficha tiene datos que no cuadran. Corrígelos y vuelve a correrlo:', r.errores);
  if (r.errores.length) return { ok: false, errores: r.errores };
  decir(io, 'Lo que dejé por confirmar:', r.avisos);
  decir(io, 'Qué falta (la tienda se arma igual, en prueba):', r.falta.map(m.enUnaFrase));

  const { slug } = r.ficha.negocio;
  const destino = resolve(opciones.destino ?? join(ECOMMERCE, '..', slug));
  estado ??= leerEstado(destino);
  if (!estado && existsSync(destino)) {
    io.escribir(`\nLa carpeta ${destino} ya existe y no la armó el generador. Escoge otra con --destino, o muévela si es tuya.`);
    return { ok: false, destino };
  }
  if (estado && estado.slug !== slug) {
    io.escribir(`\nLa carpeta ${destino} es de la tienda «${estado.slug}», no de «${slug}». El slug no se cambia después de armarla.`);
    return { ok: false, destino };
  }
  if (!estado) {
    mkdirSync(destino, { recursive: true });
    if (!rutaDatos) {
      // Las respuestas quedan guardadas: si algo se corta, no hay que volver a contestar.
      rutaDatos = join(destino, 'documentos', 'datos-de-la-tienda.json');
      mkdirSync(join(destino, 'documentos'), { recursive: true });
      writeFileSync(rutaDatos, `${JSON.stringify(datos, null, 2)}\n`);
      io.escribir(`\nGuardé las respuestas en ${rutaDatos}.`);
    }
    estado = { slug, datos: rutaDatos, huella: huellaDe(datos), plantilla: commitDeLaPlantilla(), pasos: {} };
    guardarEstado(destino, estado);
  } else if (estado.huella !== huellaDe(datos)) {
    // Los datos cambiaron desde la última vez: la ficha se vuelve a escribir, y todo lo que sigue se repite.
    io.escribir('\nLos datos cambiaron desde la última vez: vuelvo a escribir la ficha.');
    for (const id of SE_REPITEN) delete estado.pasos[id];
    estado.huella = huellaDe(datos);
    guardarEstado(destino, estado);
  }

  const app = join(destino, 'apps', slug);
  const guardar = () => guardarEstado(destino, estado);
  const contexto = { destino, app, estado, ficha: r.ficha, falta: r.falta, m, hoy, io, opciones, guardar };
  const otraVez = `npm run nueva-tienda -- --destino ${relative(process.cwd(), destino) || '.'}`;
  const todos = [...PASOS, ...PASOS_CLOUDFLARE, GUARDAR_LA_CUENTA];
  const armada = { ok: true, destino, app, falta: r.falta, ficha: r.ficha };
  const alFinal = (resultado) => {
    decir(
      io,
      'Cuánto tardó cada paso:',
      todos.filter((p) => estado.pasos[p.id]).map((p) => `${p.titulo}: ${estado.pasos[p.id].segundos} s`),
    );
    return resultado;
  };

  io.escribir(`\nArmo «${r.ficha.negocio.nombre}» en ${destino}`);
  const enTuComputador = await correrPasos(PASOS, contexto, opciones.hasta);
  if (enTuComputador.paro) {
    io.escribir(`\nSe detuvo en «${enTuComputador.paro.titulo}». Arréglalo y vuelve a correr: ${otraVez}`);
    return { ok: false, destino, paso: enTuComputador.paro.id };
  }
  if (enTuComputador.hasta) return alFinal(armada);

  // A Cloudflare solo si dices que sí. Si una corrida anterior ya empezó allá, sigue donde iba (R30).
  const f = opciones.flags;
  const vamos =
    !f.has('sin-cloudflare') &&
    (!!estado.cloudflare ||
      f.has('cloudflare') ||
      f.has('si-a-cloudflare') ||
      (await io.siNo('\n¿Seguimos en Cloudflare? Primero miro con qué cuenta entraste: no creo nada sin preguntarte.')));
  if (!vamos) {
    io.escribir(`\nLa tienda quedó armada en tu computador. Para publicarla en prueba: ${otraVez} --cloudflare`);
    return alFinal(armada);
  }
  io.escribir('\nEn Cloudflare:');
  contexto.w = llamarWrangler(app, opciones.wrangler ? resolve(opciones.wrangler) : undefined);
  if (!retomarCuenta(contexto)) return alFinal({ ok: false, destino, paso: 'cuenta' });
  const enCloudflare = await correrPasos([...PASOS_CLOUDFLARE, GUARDAR_LA_CUENTA], contexto);
  if (enCloudflare.dijoQueNo) {
    io.escribir(`\nLa tienda quedó armada en tu computador. Cuando quieras publicarla: ${otraVez} --cloudflare`);
    return alFinal(armada);
  }
  if (enCloudflare.paro) {
    io.escribir(`\nSe detuvo en «${enCloudflare.paro.titulo}». Arréglalo y vuelve a correr: ${otraVez}`);
    return alFinal({ ok: false, destino, paso: enCloudflare.paro.id });
  }
  alFinal(null);
  io.escribir(despedida({ ficha: r.ficha, estado, falta: r.falta, m }));
  return { ...armada, url: estado.cloudflare.url };
}

/**
 * Corre los pasos que falten, en orden, y anota cada uno al terminar: si algo se corta, la próxima vez sigue ahí (R30).
 * Un paso devuelve false si falló (y ya dijo por qué), o 'no' si la persona dijo que no.
 */
export async function correrPasos(pasos, contexto, hasta) {
  const { estado, io, guardar } = contexto;
  for (const paso of pasos) {
    if (estado.pasos[paso.id]) {
      io.escribir(`✓ ${paso.titulo} (ya estaba)`);
    } else {
      io.escribir(`→ ${paso.titulo}…`);
      const inicio = Date.now();
      const resultado = await paso.hacer(contexto);
      if (resultado === 'no') return { dijoQueNo: paso };
      if (resultado === false) return { paro: paso };
      estado.pasos[paso.id] = { segundos: Math.round((Date.now() - inicio) / 100) / 10, fecha: new Date().toISOString() };
      guardar();
    }
    if (hasta === paso.id) return { hasta: true };
  }
  return {};
}

/** --datos x.json --destino ../x --hasta ficha --commit … */
export function leerArgumentos(argv) {
  const opciones = { flags: new Set() };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (['--datos', '--destino', '--hasta', '--wrangler'].includes(x)) opciones[x.slice(2)] = argv[++i];
    else if (x.startsWith('--')) opciones.flags.add(x.slice(2));
    else throw new Error(`No entiendo «${x}». Mira las opciones al comienzo de herramientas/nueva-tienda/index.mjs.`);
  }
  if (opciones.hasta && !PASOS.some((p) => p.id === opciones.hasta))
    throw new Error(`No hay un paso «${opciones.hasta}»: ${PASOS.map((p) => p.id).join(', ')}.`);
  return opciones;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const io = {
    leer: (p) => rl.question(p),
    escribir: (t) => console.log(t),
    siNo: async (p) => /^(s|si|sí)$/i.test((await rl.question(`${p} (s/n) `)).trim()),
    correr,
  };
  try {
    const r = await nuevaTienda(leerArgumentos(process.argv.slice(2)), io);
    process.exitCode = r.ok ? 0 : 1;
  } catch (e) {
    console.error(`\n${e.message}`);
    process.exitCode = 1;
  } finally {
    rl.close();
  }
}
