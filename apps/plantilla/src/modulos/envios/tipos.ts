/** El nombre de una de las zonas de `src/data/envios.ts`. La zona `local` es el municipio de donde sale el pedido. */
export type Zona = string;

/** Una zona de tarifas: los departamentos que la forman, o «los demás» en la que recoge a los que no están en ninguna. */
export interface ZonaDeEnvio {
  nombre: string;
  departamentos: string[] | 'los demás';
}

export type Medio = 'recoger' | 'rio' | 'avion' | 'carretera';

/** Hasta dónde lleva el pedido cada servicio. Cada una es una estrategia en `estrategias.ts`. */
export type Cobertura = 'origen' | 'puerta' | 'aeropuerto';

export interface Municipio {
  codigo: string;
  nombre: string;
  departamento: string;
  lon: number;
  lat: number;
}

export interface Tarifa {
  zona: Zona;
  /** Lo mínimo que se cobra; cubre los primeros `kilosIncluidos`. */
  base: number;
  kilosIncluidos: number;
  kiloExtra: number;
  diasMin: number;
  diasMax: number;
  activa: boolean;
}

export interface Servicio {
  id: string;
  empresa: string;
  medio: Medio;
  cobertura: Cobertura;
  detalle: string;
  estimada: boolean;
  activo: boolean;
  orden: number;
  tarifas: Tarifa[];
  /** Solo para la cobertura `aeropuerto`: dónde se recoge, y de dónde salió la lista. */
  aeropuertos?: { fuente: string; lista: Municipio[] };
}

/** Cómo viaja lo congelado. Se cambia en `src/negocio.ts` (`frio: null` si la tienda no vende nada congelado). */
export interface ReglasDeFrio {
  capacidadKg: number;
  precioTermo: number;
  taraKg: number;
  horas: number;
}

export interface Carga {
  kilosSecos: number;
  kilosCongelados: number;
}

export interface Opcion {
  servicioId: string;
  empresa: string;
  medio: Medio;
  cobertura: Cobertura;
  detalle: string;
  entrega: string;
  kilos: number;
  termos: number;
  transporte: number;
  empaque: number;
  total: number;
  diasMin: number;
  diasMax: number;
  estimada: boolean;
}

export interface Descartada {
  empresa: string;
  medio: Medio;
  motivo: string;
}

export interface Cotizacion {
  destino: Municipio;
  opciones: Opcion[];
  descartadas: Descartada[];
}
