// Dueño de la tabla `visitas`.
import type { Base, Sentencia } from '../../base/servidor';
import type { Senal } from './senal';

export interface Visita extends Omit<Senal, 'ref'> {
  visitante: string;
  t: number;
  dia: string;
  hora: number;
  referente: string | null;
  pais: string | null;
  region: string | null;
  ciudad: string | null;
  lat: number | null;
  lon: number | null;
  dispositivo: string;
  navegador: string;
  sistema: string;
}

const listaONada = (v: unknown[]) => (v.length ? JSON.stringify(v) : null);

/**
 * La primera señal crea la fila; las siguientes (al salir o cambiar de pestaña) actualizan lo que se mide mientras
 * la página está abierta. Así, si la última señal se pierde, la visita igual queda contada.
 */
export const guardarVisita = (db: Base, v: Visita) =>
  db
    .prepare(
      `INSERT INTO visitas (id, sesion, visitante, t, dia, hora, ruta, referente, utm_fuente, utm_medio, utm_campana,
         pais, region, ciudad, lat, lon, dispositivo, navegador, sistema, idioma, ancho, alto, duracion, scroll, clics, puntos, eventos)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25, ?26, ?27)
       ON CONFLICT (id) DO UPDATE SET
         duracion = MAX(COALESCE(visitas.duracion, 0), COALESCE(excluded.duracion, 0)),
         scroll = MAX(COALESCE(visitas.scroll, 0), COALESCE(excluded.scroll, 0)),
         clics = COALESCE(excluded.clics, visitas.clics),
         puntos = COALESCE(excluded.puntos, visitas.puntos),
         eventos = COALESCE(excluded.eventos, visitas.eventos)
       WHERE visitas.sesion = excluded.sesion`,
    )
    .bind(
      ...[v.id, v.sesion, v.visitante, v.t, v.dia, v.hora, v.ruta, v.referente, v.utm_fuente, v.utm_medio, v.utm_campana],
      ...[v.pais, v.region, v.ciudad, v.lat, v.lon, v.dispositivo, v.navegador, v.sistema, v.idioma, v.ancho, v.alto, v.duracion, v.scroll],
      ...[listaONada(v.clics), listaONada(v.puntos), listaONada(v.eventos)],
    )
    .run();

export const borrarVisitasDeAntes = (db: Base, dia: string): Sentencia => db.prepare('DELETE FROM visitas WHERE dia < ?').bind(dia);

/** Cuántas sesiones hubo desde un momento: { sesiones }. */
export const contarSesiones = (db: Base, desde: number): Sentencia =>
  db.prepare('SELECT COUNT(DISTINCT sesion) AS sesiones FROM visitas WHERE t >= ?1').bind(desde);

/** Los puntos del mapa de calor de una página, de las últimas 3.000 visitas. */
export async function puntosDe(db: Base, desde: string, ruta: string, dispositivo: string): Promise<string[]> {
  const { results } = await db
    .prepare('SELECT puntos FROM visitas WHERE dia >= ? AND ruta = ? AND dispositivo = ? AND puntos IS NOT NULL ORDER BY t DESC LIMIT 3000')
    .bind(desde, ruta, dispositivo)
    .all<{ puntos: string }>();
  return results.map((r) => r.puntos);
}

/** Las consultas del resumen. Todas reciben el primer día en ?1. */
const RESUMEN = {
  totales: `SELECT COUNT(*) AS vistas, COUNT(DISTINCT sesion) AS sesiones, COUNT(DISTINCT visitante || dia) AS visitantes,
              ROUND(AVG(NULLIF(duracion, 0))) AS duracion, ROUND(AVG(scroll)) AS scroll FROM visitas WHERE dia >= ?1`,
  porDia: `SELECT dia, COUNT(*) AS vistas, COUNT(DISTINCT visitante) AS visitantes FROM visitas WHERE dia >= ?1 GROUP BY dia ORDER BY dia`,
  horas: `SELECT hora, COUNT(*) AS vistas FROM visitas WHERE dia >= ?1 GROUP BY hora ORDER BY hora`,
  ciudades: `SELECT pais, region, ciudad, ROUND(AVG(lat), 2) AS lat, ROUND(AVG(lon), 2) AS lon, COUNT(*) AS vistas,
               COUNT(DISTINCT visitante || dia) AS visitantes FROM visitas WHERE dia >= ?1
             GROUP BY pais, region, ciudad ORDER BY vistas DESC LIMIT 300`,
  paises: `SELECT COALESCE(pais, '?') AS pais, COUNT(*) AS vistas FROM visitas WHERE dia >= ?1 GROUP BY pais ORDER BY vistas DESC LIMIT 30`,
  paginas: `SELECT ruta, COUNT(*) AS vistas, ROUND(AVG(NULLIF(duracion, 0))) AS duracion, ROUND(AVG(scroll)) AS scroll
            FROM visitas WHERE dia >= ?1 GROUP BY ruta ORDER BY vistas DESC LIMIT 40`,
  fuentes: `SELECT COALESCE(utm_fuente, referente, 'Directo o sin dato') AS fuente, COUNT(DISTINCT sesion) AS sesiones
            FROM visitas WHERE dia >= ?1 GROUP BY fuente ORDER BY sesiones DESC LIMIT 25`,
  campanas: `SELECT utm_campana AS campana, COALESCE(utm_medio, '') AS medio, COUNT(DISTINCT sesion) AS sesiones
             FROM visitas WHERE dia >= ?1 AND utm_campana IS NOT NULL GROUP BY campana, medio ORDER BY sesiones DESC LIMIT 25`,
  dispositivos: `SELECT dispositivo AS nombre, COUNT(DISTINCT sesion) AS sesiones FROM visitas WHERE dia >= ?1 GROUP BY nombre ORDER BY sesiones DESC`,
  navegadores: `SELECT navegador AS nombre, COUNT(DISTINCT sesion) AS sesiones FROM visitas WHERE dia >= ?1 GROUP BY nombre ORDER BY sesiones DESC`,
  sistemas: `SELECT sistema AS nombre, COUNT(DISTINCT sesion) AS sesiones FROM visitas WHERE dia >= ?1 GROUP BY nombre ORDER BY sesiones DESC`,
  idiomas: `SELECT COALESCE(substr(idioma, 1, 2), '?') AS nombre, COUNT(DISTINCT sesion) AS sesiones FROM visitas WHERE dia >= ?1 GROUP BY nombre ORDER BY sesiones DESC LIMIT 10`,
  clics: `SELECT json_extract(c.value, '$[0]') AS etiqueta, SUM(json_extract(c.value, '$[1]')) AS veces
          FROM visitas v, json_each(v.clics) c WHERE v.dia >= ?1 AND v.clics IS NOT NULL GROUP BY etiqueta ORDER BY veces DESC LIMIT 25`,
  embudo: `SELECT COUNT(DISTINCT sesion) AS sesiones,
             COUNT(DISTINCT CASE WHEN ruta LIKE '/producto/%' THEN sesion END) AS producto,
             COUNT(DISTINCT CASE WHEN eventos LIKE '%"add_to_cart"%' THEN sesion END) AS carrito,
             COUNT(DISTINCT CASE WHEN ruta = '/pedido/' THEN sesion END) AS pedido,
             COUNT(DISTINCT CASE WHEN eventos LIKE '%"generate_lead"%' THEN sesion END) AS whatsapp
           FROM visitas WHERE dia >= ?1`,
  ultimas: `SELECT t, ruta, ciudad, region, pais, dispositivo, navegador, duracion, scroll FROM visitas WHERE dia >= ?1 ORDER BY t DESC LIMIT 30`,
};

/** Todo lo que muestra el panel desde un día, en una sola ida a la base. */
export async function resumenDesde(db: Base, dia: string) {
  const resultados = await db.batch(Object.values(RESUMEN).map((sql) => db.prepare(sql).bind(dia)));
  const filas = Object.fromEntries(Object.keys(RESUMEN).map((k, i) => [k, resultados[i].results])) as Record<keyof typeof RESUMEN, unknown[]>;
  return { ...filas, totales: filas.totales[0], embudo: filas.embudo[0] };
}
