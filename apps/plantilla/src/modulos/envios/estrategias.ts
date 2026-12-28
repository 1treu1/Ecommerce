import { negocio } from '../../negocio';
import { aeropuertoCercano, esElOrigen, zonaDe } from './geografia';
import type { Cobertura, Municipio, Servicio, Tarifa, Zona } from './tipos';

/** Hasta dónde llega un servicio y con qué tarifa. `null` si no llega a ese municipio. */
export interface Alcance {
  tarifa: Tarifa;
  entrega: string;
}

/**
 * Patrón Strategy: cada cobertura resuelve a su manera si llega y dónde entrega.
 * Para agregar una forma de envío nueva se agrega una función aquí; el cotizador no cambia.
 */
export type Estrategia = (servicio: Servicio, destino: Municipio) => Alcance | null;

const tarifaPara = (servicio: Servicio, zona: Zona) => servicio.tarifas.find((t) => t.zona === zona && t.activa);

const recogerEnOrigen: Estrategia = (servicio, destino) => {
  const tarifa = tarifaPara(servicio, 'local');
  return esElOrigen(destino.codigo) && tarifa ? { tarifa, entrega: `Lo recoges con nosotros en ${negocio.origen.nombre}` } : null;
};

/** También en el municipio de donde sale: un domicilio lleva su tarifa en la zona `local`. */
const hastaLaPuerta: Estrategia = (servicio, destino) => {
  const tarifa = tarifaPara(servicio, zonaDe(destino.codigo));
  return tarifa ? { tarifa, entrega: 'Llega a tu dirección' } : null;
};

const hastaElAeropuerto: Estrategia = (servicio, destino) => {
  if (esElOrigen(destino.codigo)) return null;
  const cercano = aeropuertoCercano(destino, servicio.aeropuertos?.lista ?? []);
  if (!cercano) return null;
  const tarifa = tarifaPara(servicio, zonaDe(cercano.aeropuerto.codigo));
  if (!tarifa) return null;
  const donde = `Lo recoges en el aeropuerto de ${cercano.aeropuerto.nombre}`;
  return { tarifa, entrega: cercano.km > 5 ? `${donde}, a unos ${cercano.km} km` : donde };
};

export const ESTRATEGIAS: Record<Cobertura, Estrategia> = {
  origen: recogerEnOrigen,
  puerta: hastaLaPuerta,
  aeropuerto: hastaElAeropuerto,
};
