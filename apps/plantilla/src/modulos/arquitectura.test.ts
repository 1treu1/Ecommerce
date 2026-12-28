// Las reglas de carpetas y de buenas prácticas de la constitución (principios XIII y XIV), comprobadas en cada `npm test`.
// Si una prueba de aquí falla, el arreglo casi nunca es cambiar la prueba: es importar por la puerta del módulo, mover
// el archivo a su sitio o llevar el dato de la tienda a la ficha (src/negocio.ts, src/data, src/content).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, test } from 'vitest';
import { negocio } from '../negocio';
import { RUTAS_DEL_PANEL } from '../../worker/rutas';

// --- Lo que se permite a propósito. Cada excepción lleva su razón; si deja de hacer falta, la prueba pide quitarla.

/** Cada tabla tiene un solo módulo dueño: su repositorio es el único que la lee y la escribe. */
const DUENO_DE: Record<string, string> = {
  sales: 'conexiones',
  intentos: 'conexiones',
  visitas: 'medicion',
  consentimientos: 'legal',
  textos_legales: 'legal',
  personas: 'equipo',
  sesiones: 'equipo',
  actividad: 'equipo',
  ajustes: 'catalogo',
  cambios: 'catalogo',
  fotos: 'catalogo',
  galerias: 'catalogo',
  solicitudes: 'solicitudes',
  solicitud_historial: 'solicitudes',
  inventario: 'inventario',
  inventario_control: 'inventario',
  pedidos: 'pedidos',
  pedido_historial: 'pedidos',
};

/** Consultas que juntan tablas de dos módulos: "módulo: tabla" → por qué. */
const CONSULTAS_PRESTADAS: Record<string, string> = {
  'inventario: pedidos': 'Retirar un lote: qué cliente se lo llevó. Es una suma por pedido, y aparte serían dos idas a la base.',
  'solicitudes: pedidos': 'La limpieza no borra una PQR mientras se guarde su venta. Tiene que decidirse en el mismo lote.',
};

/** Rutas del panel que puede usar cualquiera del equipo. Las demás piden un permiso. */
const PARA_TODO_EL_EQUIPO: Record<string, string> = {
  'GET /admin/api/yo': 'Quién soy y qué puedo hacer.',
  'POST /admin/api/yo/clave': 'Cambiar la clave propia.',
};

/** Funciones del servidor de más de 60 líneas: "archivo: función" → por qué. */
const FUNCIONES_LARGAS: Record<string, string> = {};
/** Pantallas de más de 300 líneas: archivo → por qué. */
const PANTALLAS_LARGAS: Record<string, string> = {};

const LINEAS_POR_FUNCION = 60;
const LINEAS_POR_PANTALLA = 300;

// --- Los archivos y lo que importa cada uno.

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const relativa = (p: string) => relative(RAIZ, p).split(sep).join('/');
const leer = (a: string) => readFileSync(join(RAIZ, a), 'utf8');

function archivos(carpeta: string): string[] {
  return readdirSync(carpeta).flatMap((nombre) => {
    const p = join(carpeta, nombre);
    if (statSync(p).isDirectory()) return archivos(p);
    return /\.(ts|tsx|js|mjs|astro)$/.test(nombre) ? [relativa(p)] : [];
  });
}

// La ficha de muestra (pruebas/ficha) también: es la que usa la plantilla y la que copian las tiendas nuevas.
const FUENTES = [...archivos(join(RAIZ, 'src')), ...archivos(join(RAIZ, 'worker')), ...archivos(join(RAIZ, 'pruebas/ficha'))];
const esPrueba = (a: string) => /\.test\.[jt]sx?$/.test(a);
const moduloDe = (a: string) => a.match(/^src\/modulos\/([^/]+)\//)?.[1] ?? null;
const PUERTA = /^src\/modulos\/[^/]+\/(index|navegador|astro|servidor)\.ts$/;
const esPuerta = (a: string) => PUERTA.test(a) || /^src\/modulos\/[^/]+\/datos\//.test(a);
const esFicha = (a: string) => a === 'src/negocio.ts' || a.startsWith('src/data/') || a.startsWith('pruebas/ficha/');
const esServidor = (a: string) => /^src\/modulos\/[^/]+\/servidor(\.ts|\/)/.test(a);
const SERVIDOR = FUENTES.filter((a) => esServidor(a) && !esPrueba(a));
const WORKER = FUENTES.filter((a) => a.startsWith('worker/') && !esPrueba(a));
const CAPAS = ['repositorio', 'servicio', 'rutas'];
const capaDe = (a: string) => CAPAS.indexOf(a.match(/\/([a-z-]+)\.ts$/)?.[1] ?? '');

/** El código sin comentarios: ahí sí se puede contar de dónde sale cada regla. */
const sinComentarios = (a: string) =>
  leer(a)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

interface Importacion {
  de: string;
  /** El archivo importado, si es del proyecto. */
  a: string | null;
  /** El paquete, si no es del proyecto (react, astro:content, node:fs…). */
  paquete: string | null;
  /** `import type` o `export type`: desaparece al compilar. */
  soloTipos: boolean;
}

function resolver(de: string, especificador: string): string | null {
  const base = join(RAIZ, dirname(de), especificador.split('?')[0]);
  const opciones = ['', '.ts', '.tsx', '.js', '.mjs', '.astro', '.json', '/index.ts', '/index.js'].map((fin) => base + fin);
  const hallado = opciones.find((p) => existsSync(p) && statSync(p).isFile());
  return hallado ? relativa(hallado) : null;
}

function importaciones(de: string): Importacion[] {
  const lineas = leer(de).split('\n');
  const lista: Importacion[] = [];
  const agregar = (especificador: string, soloTipos: boolean) => {
    const local = especificador.startsWith('.');
    lista.push({ de, a: local ? resolver(de, especificador) : null, paquete: local ? null : especificador, soloTipos });
  };
  lineas.forEach((linea, i) => {
    for (const m of linea.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) {
      // La declaración empieza en la línea más cercana hacia arriba que abre con import o export.
      let j = i;
      while (j > 0 && !/^\s*(import|export)\b/.test(lineas[j])) j--;
      agregar(m[1], /^\s*(import|export)\s+type\b/.test(lineas[j]));
    }
    for (const m of linea.matchAll(/^\s*import\s*['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) agregar(m[1] ?? m[2], false);
  });
  return lista;
}

const TODAS = FUENTES.filter((a) => a !== 'src/modulos/arquitectura.test.ts').flatMap(importaciones);
const deModulos = TODAS.filter((i) => moduloDe(i.de) && !esPrueba(i.de));
const texto = (i: Importacion) => `${i.de} → ${i.a ?? i.paquete}`;

describe('los módulos', () => {
  test('todo import del proyecto apunta a un archivo que existe', () => {
    const rotos = TODAS.filter((i) => !i.paquete && !i.a).map((i) => i.de);
    expect(rotos).toEqual([]);
  });

  test('desde fuera, a un módulo solo se entra por su puerta (index, navegador, astro, servidor o datos/)', () => {
    const malos = TODAS.filter((i) => i.a && moduloDe(i.a) && moduloDe(i.a) !== moduloDe(i.de) && !esPuerta(i.a)).map(texto);
    expect(malos).toEqual([]);
  });

  test('un módulo no depende de las páginas, los componentes, los estilos ni el Worker', () => {
    const malos = deModulos.filter((i) => i.a && !moduloDe(i.a) && !esFicha(i.a)).map(texto);
    expect(malos).toEqual([]);
  });

  test('entre módulos no hay ciclos', () => {
    const usa = new Map<string, Set<string>>();
    for (const i of deModulos) {
      const [de, a] = [moduloDe(i.de)!, i.a && moduloDe(i.a)];
      if (a && a !== de) usa.set(de, (usa.get(de) ?? new Set()).add(a));
    }
    const ciclos = new Set<string>();
    const visitar = (m: string, camino: string[]) => {
      if (camino.includes(m)) return void ciclos.add([...camino.slice(camino.indexOf(m)), m].join(' → '));
      for (const otro of usa.get(m) ?? []) visitar(otro, [...camino, m]);
    };
    for (const m of usa.keys()) visitar(m, []);
    expect([...ciclos]).toEqual([]);
  });

  test('la ficha de la tienda (negocio.ts y data/) solo toma tipos de los módulos', () => {
    const malos = TODAS.filter((i) => esFicha(i.de) && i.a && moduloDe(i.a) && !i.soloTipos).map(texto);
    expect(malos).toEqual([]);
  });
});

describe('cada puerta, donde corre', () => {
  /** Todo lo que termina dentro de un archivo al compilar. */
  function alcanza(inicio: string): Importacion[] {
    const vistos = new Set<string>();
    const pendientes = [inicio];
    const salida: Importacion[] = [];
    while (pendientes.length) {
      const actual = pendientes.pop()!;
      if (vistos.has(actual)) continue;
      vistos.add(actual);
      for (const i of TODAS.filter((x) => x.de === actual && !x.soloTipos)) {
        salida.push(i);
        if (i.a && /\.(ts|tsx|js|mjs|astro)$/.test(i.a)) pendientes.push(i.a);
      }
    }
    return salida;
  }

  test('index.ts corre en cualquier lado: sin Astro, React, el navegador ni el servidor', () => {
    const SOLO_EN_UN_LADO = /^(astro:|react$|react-dom|react\/|nanostores$|@nanostores\/|@cloudflare\/)/;
    const malos = FUENTES.filter((a) => /^src\/modulos\/[^/]+\/index\.ts$/.test(a)).flatMap((puerta) =>
      alcanza(puerta)
        .filter((i) => (i.paquete && SOLO_EN_UN_LADO.test(i.paquete)) || (i.a && /\/(navegador|astro|servidor)\.ts$/.test(i.a)))
        .map((i) => `${puerta}: ${texto(i)}`),
    );
    expect(malos).toEqual([]);
  });

  test('el servidor nunca llega al navegador: solo lo usan el Worker y el servidor de otros módulos', () => {
    const malos = TODAS.filter((i) => i.a && esServidor(i.a) && !esServidor(i.de) && !i.de.startsWith('worker/')).map(texto);
    expect(malos).toEqual([]);
  });

  test('al navegador no llegan la revisión de la ficha ni el expediente (permisos, fuentes y cuentas)', () => {
    const delNavegador = FUENTES.filter((a) => !esPrueba(a) && (a.endsWith('.tsx') || /^src\/modulos\/[^/]+\/navegador\.ts$/.test(a) || a.startsWith('src/scripts/')));
    const malos = delNavegador.flatMap((inicio) =>
      [inicio, ...alcanza(inicio).flatMap((i) => (i.a ? [i.a] : []))]
        .filter((a, i, todos) => todos.indexOf(a) === i)
        .filter((a) => a.startsWith('src/modulos/ficha/') || (/\.(ts|tsx)$/.test(a) && /\bexpediente\b/.test(sinComentarios(a)) && !esFicha(a)))
        .map((a) => `${inicio} → ${a}`),
    );
    expect(malos).toEqual([]);
  });

  test('el servidor no usa lo del navegador ni lo de Astro, y las islas no usan astro.ts', () => {
    const delServidor = (a: string) => a.startsWith('worker/') || esServidor(a);
    const malos = TODAS.filter(
      (i) => i.a && PUERTA.test(i.a) && ((delServidor(i.de) && /\/(navegador|astro)\.ts$/.test(i.a)) || (i.de.endsWith('.tsx') && i.a.endsWith('/astro.ts'))),
    ).map(texto);
    expect(malos).toEqual([]);
  });
});

describe('las tres capas del servidor', () => {
  test('el SQL está solo en los repositorios', () => {
    const SQL = /\b(SELECT\s+[\w(*'?]|INSERT\s+(OR\s+\w+\s+)?INTO\b|UPDATE\s+\w+\s+SET\b|DELETE\s+FROM\b)|\.prepare\(/;
    const malos = [...SERVIDOR, ...WORKER].filter((a) => capaDe(a) !== 0 && SQL.test(sinComentarios(a)));
    expect(malos).toEqual([]);
  });

  test('la petición y la respuesta están solo en las rutas', () => {
    const HTTP = /\bnew (Request|Response|Headers|HTMLRewriter)\(|:\s*(Promise<)?(Request|Response)\b|\.formData\(\)/;
    const malos = SERVIDOR.filter((a) => moduloDe(a) !== 'base' && capaDe(a) !== 2 && HTTP.test(sinComentarios(a)));
    expect(malos).toEqual([]);
  });

  test('cada capa solo llama a la de abajo: rutas → servicio → repositorio', () => {
    const dentro = deModulos.filter((i) => !i.soloTipos && i.a && moduloDe(i.a) === moduloDe(i.de) && capaDe(i.de) >= 0 && capaDe(i.a) >= 0);
    const haciaArriba = dentro.filter((i) => capaDe(i.a!) > capaDe(i.de)).map(texto);
    const seSaltaElServicio = dentro.filter((i) => capaDe(i.de) === 2 && capaDe(i.a!) === 0).map(texto);
    expect([...haciaArriba, ...seSaltaElServicio]).toEqual([]);
  });

  test('cada tabla tiene un dueño, y solo su repositorio la toca', () => {
    const migraciones = readdirSync(join(RAIZ, 'migrations')).map((f) => leer(`migrations/${f}`));
    const tablas = new Set(migraciones.flatMap((sql) => [...sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(\w+)/g)].map((m) => m[1])));
    expect([...tablas].sort()).toEqual(Object.keys(DUENO_DE).sort());

    const prestadas = new Set<string>();
    for (const a of SERVIDOR) {
      for (const [, tabla] of sinComentarios(a).matchAll(/\b(?:FROM|JOIN|INTO|UPDATE)\s+([a-z_]+)\b/g))
        if (DUENO_DE[tabla] && DUENO_DE[tabla] !== moduloDe(a)) prestadas.add(`${moduloDe(a)}: ${tabla}`);
    }
    expect([...prestadas].sort()).toEqual(Object.keys(CONSULTAS_PRESTADAS).sort());
  });

  test('cada ruta del panel dice qué permiso pide', () => {
    const abiertas = RUTAS_DEL_PANEL.filter((r) => r.permisos === 'todo el equipo' || !r.permisos?.length).map((r) => `${r.metodo} ${r.camino}`);
    expect(abiertas.sort()).toEqual(Object.keys(PARA_TODO_EL_EQUIPO).sort());
  });
});

describe('piezas cortas', () => {
  test(`las funciones del servidor tienen ${LINEAS_POR_FUNCION} líneas como mucho`, () => {
    const largas: string[] = [];
    for (const a of [...SERVIDOR, ...WORKER]) {
      const fuente = ts.createSourceFile(a, leer(a), ts.ScriptTarget.Latest, true);
      const linea = (pos: number) => fuente.getLineAndCharacterOfPosition(pos).line + 1;
      const revisar = (n: ts.Node) => {
        if (ts.isFunctionLike(n) && 'body' in n && n.body) {
          const nombre = (n.name ?? (ts.isVariableDeclaration(n.parent) ? n.parent.name : undefined))?.getText() ?? `línea ${linea(n.getStart())}`;
          if (linea(n.getEnd()) - linea(n.getStart()) + 1 > LINEAS_POR_FUNCION) largas.push(`${a}: ${nombre}`);
        }
        ts.forEachChild(n, revisar);
      };
      revisar(fuente);
    }
    expect(largas.sort()).toEqual(Object.keys(FUNCIONES_LARGAS).sort());
  });

  test(`las pantallas tienen ${LINEAS_POR_PANTALLA} líneas como mucho`, () => {
    const largas = FUENTES.filter((a) => a.endsWith('.tsx') && leer(a).trimEnd().split('\n').length > LINEAS_POR_PANTALLA);
    expect(largas.sort()).toEqual(Object.keys(PANTALLAS_LARGAS).sort());
  });
});

describe('lo propio de la tienda está en la ficha', () => {
  /** Los módulos, el Worker, el panel, las islas, los scripts y la medición: lo que se reparte igual a todas las tiendas. */
  const compartido = (a: string) =>
    !esPrueba(a) &&
    (moduloDe(a) !== null || /^(worker|src\/(components\/(admin|islas)|scripts|directivas))\//.test(a) || a === 'src/components/Medicion.astro');

  /**
   * Palabras que el código común usa aunque estén en el nombre de una tienda: «la tienda muestra…», `enColombia`. No
   * cuentan, y tampoco la zona horaria `America/Bogota` (E2). El nombre completo de la tienda sí cuenta.
   */
  const COMUNES = new Set(['tienda', 'tiendas', 'muestra', 'colombia', 'store', 'shop']);
  const escapar = (p: string) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Cada palabra con mayúsculas o sin ellas, con tilde o sin ella, en singular o en plural, también dentro de un nombre (llevaPulpa). */
  const palabraDeLaTienda = (palabras: string[]) => {
    const limpias = [...new Set(palabras.map(sinTildes).filter((p) => p.length > 3 && !COMUNES.has(p)))];
    return (codigo: string) => {
      const sinZona = codigo.replace(/America\/Bogota/g, '');
      const partido = sinTildes(sinZona.replace(/([a-záéíóúñ])([A-ZÁÉÍÓÚÑ])/g, '$1 $2').replace(/_/g, ' '));
      return limpias.filter((p) => new RegExp(`(^|[^a-zñ0-9])${escapar(p)}s?([^a-zñ0-9]|$)`).test(partido));
    };
  };
  const sinTildes = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u0302\u0308]/g, '');

  test('ningún archivo compartido nombra la tienda, sus productos ni su lugar: los lee de la ficha', () => {
    const productos = readdirSync(join(RAIZ, 'src/content/productos')).map((f) => f.replace(/\.md$/, ''));
    const [municipio = '', departamento = ''] = negocio.vendedor.ciudad.split(',').map((x) => x.trim());
    const nombra = palabraDeLaTienda([
      ...productos,
      ...negocio.nombre.split(' '),
      ...municipio.split(' ').slice(-1),
      departamento,
      negocio.slug,
      negocio.instagram,
      negocio.buscadores.marca,
      negocio.whatsapp,
      negocio.dominio ? new URL(negocio.dominio).hostname.split('.')[0] : '',
    ]);
    const malos = FUENTES.filter(compartido).flatMap((a) => nombra(sinComentarios(a)).map((p) => `${a}: ${p}`));
    expect(malos).toEqual([]);
  });

  test('y la búsqueda sí encuentra una palabra escondida en el código', () => {
    const nombra = palabraDeLaTienda(['vino', 'pulpa', 'Leguízamo', 'camu', 'D. C.']);
    expect(nombra("const llevaPulpa = /vino/i.test(x); const PUERTO_LEGUIZAMO = 'Camú'")).toEqual(['vino', 'pulpa', 'leguizamo', 'camu']);
    expect(nombra('el cliente vinon pulpar camuflado')).toEqual([]);
  });

  test('las palabras comunes y la hora de Colombia no cuentan (E2)', () => {
    const nombra = palabraDeLaTienda(['Tienda', 'de', 'muestra', 'Bogotá', 'Colombia']);
    expect(nombra("const zona = 'America/Bogota'; // la tienda muestra los precios en Colombia")).toEqual([]);
    expect(nombra("const x = 'Bogotá'")).toEqual(['bogota']);
  });
});
