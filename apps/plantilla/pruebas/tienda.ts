// El banco de pruebas: levanta el Worker de verdad en el motor de Cloudflare (Miniflare), con una base D1 y un
// depósito R2 vacíos, las migraciones del proyecto, secretos inventados y los archivos de ./archivos.ts.
// No lee .dev.vars ni toca nada de la tienda publicada.
//
// El reloj y el azar los ponen las pruebas: cada petición avanza un segundo y el azar sale de esa hora. Con las
// mismas peticiones, dos versiones del código tienen que responder lo mismo, letra por letra:
//   GRABAR=carpeta npx vitest run pruebas     guarda cada petición, su respuesta y cómo quedó la base
//   WORKER=archivo npx vitest run pruebas     corre las pruebas contra otra versión del Worker
import { createHmac } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { convertV4MiniflareOptions, Miniflare, Response as RespuestaLocal } from 'miniflare';
import { afterAll, expect, vi } from 'vitest';
import type { Rol } from '../src/modulos/equipo';
import { ARCHIVOS } from './archivos';
import { deLaMuestra } from './muestra';

// Guardar una clave tarda a propósito (PBKDF2), y todas las tiendas de prueba corren a la vez.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENTRADA = process.env.WORKER ? resolve(process.env.WORKER) : join(RAIZ, 'worker/index.ts');

export const TIENDA = 'https://tienda.example';
export const SECRETOS = {
  CLAVE_ADMIN: 'clave de arranque de prueba',
  FIRMA_ADMIN: 'firma-inventada-para-las-pruebas',
  SELLO: 'sello-inventado-para-las-pruebas',
};
const CELULAR = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';

// Va delante del Worker solo en las pruebas: fija la hora y el azar de cada petición.
const conReloj = (entrada: string) => `
import tienda from ${JSON.stringify(entrada)};
const Real = globalThis.Date;
let ahora = 0;
let azar = 1;
globalThis.Date = class extends Real {
  constructor(...a) { if (a.length) super(...a); else super(ahora || Real.now()); }
  static now() { return ahora || Real.now(); }
};
const siguiente = () => { azar = (Math.imul(azar ^ (azar >>> 15), 2246822507) + 0x9e3779b9) | 0; return (azar >>> 8) & 255; };
const texto = (n) => Array.from({ length: n }, () => siguiente().toString(16).padStart(2, '0')).join('');
Object.defineProperty(crypto, 'getRandomValues', { value: (b) => { for (let i = 0; i < b.length; i++) b[i] = siguiente(); return b; } });
Object.defineProperty(crypto, 'randomUUID', { value: () => [4, 2, 2, 2, 6].map(texto).join('-') });
const poner = (t) => { ahora = Number(t); azar = Math.floor(ahora / 1000) | 0 || 1; };
export default {
  fetch(request, env, ctx) { poner(request.headers.get('x-ahora')); return tienda.fetch(request, env, ctx); },
  scheduled(evento, env, ctx) { poner(evento.scheduledTime); return tienda.scheduled(evento, env, ctx); },
};`;

// Las pruebas del núcleo son de una tienda que ya vende: las de una en prueba lo cambian en su línea de la ficha.
const VENDIENDO = "negocio.estado = 'vendiendo';";

async function armarWorker(ficha: string, deVerdad: boolean) {
  const r = await build({
    stdin: { contents: conReloj(ENTRADA), resolveDir: RAIZ, loader: 'js' },
    bundle: true,
    format: 'esm',
    target: 'esnext',
    platform: 'neutral',
    conditions: ['workerd', 'worker', 'browser'],
    mainFields: ['module', 'main'],
    nodePaths: [join(RAIZ, 'node_modules')],
    write: false,
    logLevel: 'error',
    plugins: [
      {
        // La ficha de la tienda de muestra en vez de la de esta tienda (pruebas/muestra.ts), y lo que cambie la prueba,
        // agregado al final de su negocio.ts. Con `deVerdad`, la ficha de esta tienda, tal cual.
        name: 'ficha-de-prueba',
        setup(b) {
          if (deVerdad) return;
          b.onResolve({ filter: /negocio|data/ }, (a) => {
            const muestra = a.path.startsWith('.') ? deLaMuestra(resolve(a.resolveDir, a.path)) : null;
            return muestra ? { path: muestra } : undefined;
          });
          b.onLoad({ filter: /pruebas[\\/]ficha[\\/]negocio\.ts$/ }, ({ path }) => ({
            contents: `${readFileSync(path, 'utf8')}\n${VENDIENDO}\n${ficha}`,
            loader: 'ts',
          }));
        },
      },
    ],
  });
  return r.outputFiles[0].text;
}

/** Las migraciones de verdad, en orden y por sentencias (los triggers llevan punto y coma por dentro). */
function migraciones(): string[] {
  const carpeta = join(RAIZ, 'migrations');
  const sentencias: string[] = [];
  for (const archivo of readdirSync(carpeta)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    const sql = readFileSync(join(carpeta, archivo), 'utf8');
    let actual = '';
    let enTexto = false;
    for (let i = 0; i < sql.length; i++) {
      if (!enTexto && sql.startsWith('--', i)) {
        while (i < sql.length && sql[i] !== '\n') i++;
      }
      const c = sql[i] ?? '';
      if (c === "'") enTexto = !enTexto;
      actual += c;
      if (c !== ';' || enTexto) continue;
      if (/^\s*CREATE TRIGGER/i.test(actual) && !/END\s*;$/i.test(actual)) continue;
      sentencias.push(actual.trim());
      actual = '';
    }
  }
  return sentencias;
}

export interface Persona {
  id: string;
  nombre: string;
  correo: string;
  cookie: string;
}

interface Opciones {
  metodo?: string;
  /** Se manda como JSON, salvo que sea texto o un formulario. */
  cuerpo?: unknown;
  como?: Persona | null;
  ip?: string;
  cabeceras?: Record<string, string>;
  /** Como si la petición saliera de otra página de internet. */
  desdeOtroSitio?: boolean;
  /** Lo que Cloudflare sabe de la conexión: país, ciudad… */
  cf?: Record<string, unknown>;
}

export interface Respuesta {
  estado: number;
  cabeceras: Record<string, string>;
  cookies: string[];
  texto: string;
  /** El JSON de la respuesta, o null si no es JSON. */
  cuerpo: any;
  bytes: Uint8Array;
}

const sha256 = async (t: string) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))).toString('hex');
const SIN_GRABAR = ['date', 'set-cookie', 'transfer-encoding', 'connection', 'keep-alive'];

/**
 * `ficha`: una línea de código que cambia la ficha de muestra, por ejemplo `negocio.modulos.inventario = false`.
 * `sinConfigurar`: el Worker recién creado, sin base, sin depósito de fotos y sin secretos.
 * `alAzar`: lo que pasa a la vez no se graba, porque cualquiera de los dos puede ganar.
 * `deVerdad`: con la ficha de esta tienda y no con la de muestra (pruebas/mi-tienda.test.ts).
 * `archivos`: lo publicado que ve el Worker; si no se dice, el de ./archivos.ts.
 */
export async function abrirTienda(
  ficha = '',
  { sinConfigurar = false, alAzar = false, deVerdad = false, archivos = ARCHIVOS }: { sinConfigurar?: boolean; alAzar?: boolean; deVerdad?: boolean; archivos?: typeof ARCHIVOS } = {},
) {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: await armarWorker(ficha, deVerdad),
      compatibilityDate: '2026-12-01',
      ...(sinConfigurar ? {} : { d1Databases: ['BASE'], r2Buckets: ['FOTOS'], bindings: SECRETOS }),
      serviceBindings: {
        ASSETS(request) {
          const archivo = archivos[new URL(request.url).pathname];
          if (!archivo) return new RespuestaLocal('No encontrado', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          const headers = { 'Content-Type': archivo[0], ETag: '"de-dist"', 'Cache-Control': 'public, max-age=0, must-revalidate' };
          if (request.headers.get('if-none-match') === '"de-dist"') return new RespuestaLocal(null, { status: 304, headers });
          return new RespuestaLocal(archivo[1], { headers });
        },
      },
    }),
  );
  const db = sinConfigurar ? (null as never) : await mf.getD1Database('BASE');
  if (!sinConfigurar) await db.batch(migraciones().map((s) => db.prepare(s)));

  // Las 10 de la mañana del 16 de diciembre de 2026 en Colombia.
  let ahora = Date.UTC(2026, 11, 16, 15, 0, 0);
  const grabacion: string[] = [];

  const tienda = {
    mf,
    db,
    get ahora() {
      return ahora;
    },
    /** Adelanta el reloj: milisegundos. */
    pasar(ms: number) {
      ahora += ms;
    },

    async pedir(ruta: string, o: Opciones = {}): Promise<Respuesta> {
      ahora += 1000;
      const metodo = o.metodo ?? (o.cuerpo === undefined ? 'GET' : 'POST');
      const formulario = o.cuerpo instanceof FormData || o.cuerpo instanceof URLSearchParams ? o.cuerpo : null;
      // El formulario se arma aquí: el de Node y el del simulador no se entienden entre sí.
      const armado = formulario && new Response(formulario);
      const cuerpo = armado
        ? new Uint8Array(await armado.arrayBuffer())
        : o.cuerpo === undefined || typeof o.cuerpo === 'string'
          ? o.cuerpo
          : JSON.stringify(o.cuerpo);
      const propio: Record<string, string> = metodo === 'GET' ? {} : { origin: TIENDA, 'sec-fetch-site': 'same-origin' };
      const headers: Record<string, string> = {
        'x-ahora': String(ahora),
        'user-agent': CELULAR,
        'cf-connecting-ip': o.ip ?? '190.0.0.1',
        ...(o.como ? { cookie: `sesion=${o.como.cookie}` } : {}),
        ...(o.desdeOtroSitio ? { origin: 'https://otro.example', 'sec-fetch-site': 'cross-site' } : propio),
        ...(typeof cuerpo === 'string' ? { 'content-type': 'application/json' } : {}),
        ...(armado ? { 'content-type': armado.headers.get('content-type')! } : {}),
        ...o.cabeceras,
      };
      const r = await mf.dispatchFetch(ruta.startsWith('http') ? ruta : TIENDA + ruta, {
        method: metodo,
        headers,
        body: cuerpo,
        redirect: 'manual',
        ...(o.cf ? { cf: o.cf as never } : {}),
      });
      const bytes = new Uint8Array(await r.arrayBuffer());
      const texto = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes);
      const cabeceras = Object.fromEntries([...r.headers].filter(([k]) => !SIN_GRABAR.includes(k)));
      const cookies = r.headers.getSetCookie();
      let json: unknown = null;
      try {
        json = JSON.parse(texto);
      } catch {
        // no todas las respuestas son JSON
      }
      const enviado = formulario ? [...formulario].map(([k, v]) => [k, typeof v === 'string' ? v : 'archivo']) : cuerpo;
      grabacion.push(
        JSON.stringify({ metodo, ruta, quien: o.como?.correo ?? null, otroSitio: !!o.desdeOtroSitio, enviado, estado: r.status, cabeceras, cookies, texto }),
      );
      return { estado: r.status, cabeceras, cookies, texto, cuerpo: json, bytes };
    },

    /** Alguien del equipo con la sesión abierta, sin pasar por la entrada (esa tiene sus propias pruebas). */
    async persona(rol: Rol, datos: { precios?: boolean } = {}): Promise<Persona> {
      const id = `id-${rol}${datos.precios ? '-precios' : ''}`;
      const p = { id, nombre: `Persona ${rol}`, correo: `${id}@ejemplo.co`, cookie: `sesion-de-prueba-de-${id}` };
      await db.batch([
        db
          .prepare("INSERT INTO personas (id, correo, nombre, rol, precios, activo, clave, totp, creado) VALUES (?, ?, ?, ?, ?, 1, 'x', 'ABCDEFGH', ?)")
          .bind(id, p.correo, p.nombre, rol, datos.precios ? 1 : 0, ahora),
        db
          .prepare("INSERT INTO sesiones (id, persona, creada, vence, navegador) VALUES (?, ?, ?, ?, 'Prueba')")
          .bind(await sha256(p.cookie), id, ahora, ahora + 4000 * 86400_000),
      ]);
      return p;
    },

    async filas<T = Record<string, any>>(sql: string, ...args: unknown[]): Promise<T[]> {
      return (
        await db
          .prepare(sql)
          .bind(...args)
          .all<T>()
      ).results;
    },

    /** La limpieza de cada noche, a la hora del reloj. */
    async limpieza() {
      ahora += 1000;
      const w = await mf.getWorker();
      const r = await w.scheduled({ scheduledTime: new Date(ahora), cron: '0 8 * * *' });
      expect(r.outcome).toBe('ok');
    },

    /** Cómo quedó toda la base, tabla por tabla. */
    async base() {
      const tablas = await tienda.filas<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name",
      );
      const salida: Record<string, unknown[]> = {};
      for (const { name } of tablas) salida[name] = await tienda.filas(`SELECT * FROM ${name} ORDER BY rowid`);
      return salida;
    },

    async cerrar() {
      if (process.env.GRABAR && !sinConfigurar && !alAzar) {
        for (const [tabla, filas] of Object.entries(await tienda.base())) for (const fila of filas) grabacion.push(JSON.stringify({ tabla, fila }));
        const fotos = await (await mf.getR2Bucket('FOTOS')).list();
        grabacion.push(JSON.stringify({ fotos: fotos.objects.map((x) => [x.key, x.size]) }));
      }
      if (process.env.GRABAR && !alAzar) {
        mkdirSync(process.env.GRABAR, { recursive: true });
        const nombre = basename(expect.getState().testPath ?? 'prueba').replace(/\.test\.ts$/, '');
        writeFileSync(join(process.env.GRABAR, `${nombre}.jsonl`), grabacion.join('\n'));
      }
      await mf.dispose();
    },
  };
  afterAll(() => tienda.cerrar());
  return tienda;
}

export type Tienda = Awaited<ReturnType<typeof abrirTienda>>;

// --- Lo que se repite en las pruebas.

/** El código de la app de autenticación (RFC 6238) para la hora de la prueba. */
export function codigoDelCelular(secreto: string, ahora: number) {
  let bits = '';
  for (const c of secreto) bits += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0');
  const llave = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(Math.floor(ahora / 30_000)));
  const h = createHmac('sha1', llave).update(contador).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

let consecutivo = 0;
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const cuatroLetras = () => {
  let n = consecutivo++;
  let fin = '';
  for (let i = 0; i < 4; i++) {
    fin = LETRAS[n % LETRAS.length] + fin;
    n = Math.floor(n / LETRAS.length);
  }
  return fin;
};

/** Un pedido bien hecho, como lo manda la tienda: 50 kg en avión a Bogotá. */
export function pedidoDe(cambios: Record<string, unknown> = {}, datos: Record<string, unknown> = {}) {
  const numero = `261216-${cuatroLetras()}`;
  return {
    numero,
    codigo: `codigo-de-seguimiento-${numero}`,
    lineas: [{ slug: 'fruta', presentacion: '1 kg', cantidad: 50, precio: 13500 }],
    destino: '11001',
    envio: 'carga-aerea',
    datos: {
      nombre: 'Ana Prueba',
      celular: '300 123 4567',
      direccion: 'Calle 1 # 2-3',
      indicaciones: 'Timbre',
      aceptaTerminos: true,
      aceptaDatos: true,
      ...datos,
    },
    ...cambios,
  };
}

/** Una PQR bien hecha, como la manda la página de reclamos. */
export function solicitudDe(cambios: Record<string, unknown> = {}) {
  const radicado = `P-261216-${cuatroLetras()}`;
  return {
    radicado,
    codigo: `codigo${radicado}`.padEnd(24, 'x'),
    tipo: 'peticion',
    nombre: 'Ana Prueba',
    celular: '300 123 4567',
    mensaje: 'Quiero saber cuándo llega más.',
    aceptaDatos: true,
    ...cambios,
  };
}
