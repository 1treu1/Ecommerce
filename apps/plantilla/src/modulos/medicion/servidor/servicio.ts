import { diaHace, enColombia } from '../../base';
import { huella, navegadorYSistema, type Conexion, type Contexto } from '../../base/servidor';
import { salDeHoy } from '../../conexiones/servidor';
import * as repo from './repositorio';
import { dispositivo, referente, sumarPuntos, type Senal } from './senal';

/** Cuánto se guardan las visitas. Las más viejas se borran solas, una vez al día. */
const DIAS_GUARDADOS = 400;

/** La ubicación que estima Cloudflare por la conexión. */
export interface Lugar {
  country?: unknown;
  region?: unknown;
  city?: unknown;
  latitude?: unknown;
  longitude?: unknown;
}

const nombreODato = (v: unknown) => (typeof v === 'string' ? v : null);
const coordenada = (v: unknown) => (Number.isFinite(parseFloat(String(v))) ? Math.round(parseFloat(String(v)) * 100) / 100 : null);

/** Guarda una visita, o lo que se midió desde la última señal. No guarda la IP ni el texto del navegador. */
export async function registrarVisita(ctx: Contexto, senal: Senal, conexion: Conexion, lugar: Lugar) {
  const ahora = Date.now();
  const { dia, hora } = enColombia(ahora);
  const sal = await salDeHoy(ctx, dia, () => [repo.borrarVisitasDeAntes(ctx.db, diaHace(ahora, DIAS_GUARDADOS))]);
  const { ref, ...medido } = senal;
  await repo.guardarVisita(ctx.db, {
    ...medido,
    ...navegadorYSistema(conexion.navegador),
    visitante: (await huella(sal, conexion.ip ?? '', conexion.navegador)).slice(0, 16),
    t: ahora,
    dia,
    hora,
    referente: referente(ref, new URL(ctx.origen).hostname),
    pais: nombreODato(lugar.country),
    region: nombreODato(lugar.region),
    ciudad: nombreODato(lugar.city),
    lat: coordenada(lugar.latitude),
    lon: coordenada(lugar.longitude),
    dispositivo: dispositivo(senal.ancho),
  });
}

/** Todo lo que muestra el panel para los últimos `dias` días. */
export async function resumen(ctx: Contexto, dias: number) {
  const ahora = Date.now();
  const desde = diaHace(ahora, dias - 1);
  return { dias, desde, generado: ahora, ...(await repo.resumenDesde(ctx.db, desde)) };
}

const PANTALLAS = ['movil', 'tableta', 'escritorio'];

/** Dónde se mueve el mouse o se toca una página, sumado en una cuadrícula. */
export async function mapaDeCalor(ctx: Contexto, dias: number, ruta: string, pantalla: string | null, tipo: 'c' | 'm') {
  const disp = pantalla && PANTALLAS.includes(pantalla) ? pantalla : 'escritorio';
  const puntos = await repo.puntosDe(ctx.db, diaHace(Date.now(), dias - 1), ruta, disp);
  return { ruta, dispositivo: disp, tipo, visitas: puntos.length, celdas: sumarPuntos(puntos, tipo) };
}
