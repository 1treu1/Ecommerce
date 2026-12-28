// Zonas, aeropuertos y distancias. No carga la lista de municipios: la recibe.
// Así el navegador solo la descarga cuando alguien busca su municipio.
import { zonas } from '../../data/envios';
import { negocio } from '../../negocio';
import { masParecidos } from './busqueda';
import type { Municipio, Zona, ZonaDeEnvio } from './tipos';

/** Los dos primeros números del código DIVIPOLA son el departamento. */
const departamentoDe = (codigo: string) => codigo.slice(0, 2);

export const esElOrigen = (codigo: string) => codigo === negocio.origen.codigo;

/** La lista como viene en `municipios.json`: nombres de departamento aparte, para que pese menos. */
export interface DatosMunicipios {
  departamentos: string[];
  municipios: [string, string, number, number, number][];
}

export function leerMunicipios(datos: DatosMunicipios): Municipio[] {
  return datos.municipios.map(([codigo, nombre, departamento, lon, lat]) => ({
    codigo,
    nombre,
    departamento: datos.departamentos[departamento],
    lon,
    lat,
  }));
}

export const buscarPorNombre = (lista: Municipio[], texto: string, maximo?: number) => masParecidos(lista, texto, maximo);

const ZONAS: [Zona, ZonaDeEnvio][] = Object.entries(zonas);
/** Si falta, la revisión de la ficha lo dice al construir; mientras tanto, esos municipios quedan sin zona. */
const ZONA_DE_LOS_DEMAS = ZONAS.find(([, z]) => z.departamentos === 'los demás')?.[0] ?? '';

export function zonaDe(codigo: string): Zona {
  if (esElOrigen(codigo)) return 'local';
  const suya = ZONAS.find(([, z]) => z.departamentos !== 'los demás' && z.departamentos.includes(departamentoDe(codigo)));
  return suya?.[0] ?? ZONA_DE_LOS_DEMAS;
}

/** ¿El pedido sale del departamento donde está la tienda? Lo que lleva alcohol necesita entonces una guía de transporte. */
export const saleDelDepartamento = (codigo: string) => departamentoDe(codigo) !== departamentoDe(negocio.origen.codigo);

export function distanciaKm(a: Pick<Municipio, 'lat' | 'lon'>, b: Pick<Municipio, 'lat' | 'lon'>): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** El aeropuerto más cercano de la lista del servicio, si queda a una distancia razonable por tierra. */
export function aeropuertoCercano(destino: Municipio, lista: Municipio[], maximoKm = 120): { aeropuerto: Municipio; km: number } | null {
  let mejor: { aeropuerto: Municipio; km: number } | null = null;
  for (const aeropuerto of lista) {
    const km = Math.round(distanciaKm(destino, aeropuerto));
    if (km <= maximoKm && (!mejor || km < mejor.km)) mejor = { aeropuerto, km };
  }
  return mejor;
}
