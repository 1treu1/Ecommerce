// Cómo salen los pedidos de la tienda de muestra. Las tarifas son inventadas.
// Precio = base (cubre los primeros kilos) + cada kilo de más. Los días son hábiles.
import type { Servicio, Tarifa, ZonaDeEnvio } from '../../src/modulos/envios';
import aeropuertos from './aeropuertos.json';

/** Las zonas son grupos de departamentos (los dos primeros números del DIVIPOLA). `local` es el municipio de donde sale. */
export const zonas = {
  local: { nombre: 'Manizales', departamentos: [] },
  cerca: { nombre: 'Caldas, Antioquia, Quindío, Risaralda, Tolima y Valle del Cauca', departamentos: ['05', '17', '63', '66', '73', '76'] },
  resto: { nombre: 'El resto del país', departamentos: 'los demás' },
  lejos: {
    nombre: 'Amazonas, Arauca, Chocó, Guainía, Guaviare, San Andrés, Vaupés y Vichada',
    departamentos: ['27', '81', '88', '91', '94', '95', '97', '99'],
  },
} satisfies Record<string, ZonaDeEnvio>;

type Fila = [zona: keyof typeof zonas, base: number, kilosIncluidos: number, kiloExtra: number, diasMin: number, diasMax: number];
const tarifas = (filas: Fila[]): Tarifa[] =>
  filas.map(([zona, base, kilosIncluidos, kiloExtra, diasMin, diasMax]) => ({ zona, base, kilosIncluidos, kiloExtra, diasMin, diasMax, activa: true }));

export const servicios: Servicio[] = [
  {
    id: 'recoger',
    empresa: 'Recoger en Manizales',
    medio: 'recoger',
    cobertura: 'origen',
    detalle: 'Acordamos la hora por WhatsApp',
    estimada: false,
    activo: true,
    orden: 1,
    tarifas: tarifas([['local', 0, 1, 0, 0, 0]]),
  },
  {
    id: 'domicilio',
    empresa: 'Domicilio',
    medio: 'carretera',
    cobertura: 'puerta',
    detalle: 'En moto, dentro de la ciudad',
    estimada: false,
    activo: true,
    orden: 2,
    tarifas: tarifas([['local', 8000, 10, 1000, 1, 1]]),
  },
  {
    id: 'carga-aerea',
    empresa: 'Carga aérea',
    medio: 'avion',
    cobertura: 'aeropuerto',
    detalle: 'En avión, de aeropuerto a aeropuerto',
    estimada: true,
    activo: true,
    orden: 3,
    tarifas: tarifas([
      ['cerca', 35000, 5, 5000, 1, 1],
      ['resto', 40000, 5, 7000, 1, 2],
      ['lejos', 50000, 5, 9000, 2, 4],
    ]),
    aeropuertos,
  },
  {
    id: 'transportadora',
    empresa: 'Transportadora',
    medio: 'carretera',
    cobertura: 'puerta',
    detalle: 'Por carretera',
    estimada: true,
    activo: true,
    orden: 4,
    tarifas: tarifas([
      ['cerca', 12000, 5, 1500, 1, 2],
      ['resto', 18000, 5, 3000, 2, 4],
      ['lejos', 40000, 1, 9000, 7, 12],
    ]),
  },
];
