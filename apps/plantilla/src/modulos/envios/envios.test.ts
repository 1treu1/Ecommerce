// El cotizador con servicios inventados y, al final, con los de la tienda de muestra (pruebas/ficha/envios.ts).
// La tienda de muestra sale de Manizales y sus zonas son local, cerca, resto y lejos.
import { describe, expect, it } from 'vitest';
import { cotizar, precioTransporte, termosNecesarios, textoDias } from './cotizador';
import { aeropuertoCercano, buscarPorNombre, leerMunicipios, saleDelDepartamento, zonaDe, type DatosMunicipios } from './geografia';
import datos from './datos/municipios.json';
import { servicios } from '../../data/envios';
import { negocio } from '../../negocio';
import type { ReglasDeFrio, Servicio, Tarifa, Zona } from './tipos';

const municipios = leerMunicipios(datos as DatosMunicipios);
const buscarMunicipio = (codigo: string) => municipios.find((m) => m.codigo === codigo) ?? null;

const manizales = buscarMunicipio('17001')!;
const bogota = buscarMunicipio('11001')!;
const medellin = buscarMunicipio('05001')!;
const soacha = buscarMunicipio('25754')!;
const mitu = buscarMunicipio('97001')!;

const reglas: ReglasDeFrio = { capacidadKg: 15, precioTermo: 30000, taraKg: 1.5, horas: 48 };
const tarifa = (zona: Zona, base: number, dias: [number, number], extra = 1000, incluidos = 5): Tarifa => ({
  zona,
  base,
  kilosIncluidos: incluidos,
  kiloExtra: extra,
  diasMin: dias[0],
  diasMax: dias[1],
  activa: true,
});
const servicio = (id: string, cambios: Partial<Servicio>): Servicio => ({
  id,
  empresa: id,
  medio: 'carretera',
  cobertura: 'puerta',
  detalle: '',
  estimada: true,
  activo: true,
  orden: 1,
  tarifas: [],
  ...cambios,
});

const recoger = servicio('recoger', { medio: 'recoger', cobertura: 'origen', tarifas: [tarifa('local', 0, [0, 0])] });
const moto = servicio('moto', { tarifas: [tarifa('local', 8000, [1, 1])] });
const avion = servicio('avion', {
  medio: 'avion',
  cobertura: 'aeropuerto',
  tarifas: [tarifa('cerca', 35000, [1, 1]), tarifa('resto', 40000, [1, 2])],
  aeropuertos: { fuente: 'Prueba', lista: [bogota, medellin] },
});
const correo = servicio('correo', { tarifas: [tarifa('cerca', 14000, [5, 10]), tarifa('resto', 18000, [8, 15])] });
const todos = [recoger, moto, avion, correo];

describe('municipios', () => {
  it('tiene todos los de Colombia', () => {
    expect(municipios).toHaveLength(1122);
    expect(manizales.nombre).toBe('Manizales');
    expect(buscarMunicipio('99999')).toBeNull();
  });

  it('los encuentra sin tildes y con el departamento', () => {
    expect(buscarPorNombre(municipios, 'medellin')[0].codigo).toBe('05001');
    expect(buscarPorNombre(municipios, 'bogo')[0].nombre).toBe('Bogotá');
    expect(buscarPorNombre(municipios, 'armenia quindio')[0].departamento).toBe('Quindío');
    expect(buscarPorNombre(municipios, 'xyzw')).toEqual([]);
  });

  it('sabe en qué zona queda cada uno', () => {
    expect(zonaDe('17001')).toBe('local');
    expect(zonaDe('17174')).toBe('cerca'); // Chinchiná, en el mismo departamento
    expect(zonaDe('05001')).toBe('cerca');
    expect(zonaDe('11001')).toBe('resto');
    expect(zonaDe('97001')).toBe('lejos');
    expect(saleDelDepartamento('17174')).toBe(false);
    expect(saleDelDepartamento('11001')).toBe(true);
  });

  it('busca el aeropuerto más cercano de la lista y lo descarta si queda muy lejos', () => {
    const lista = [bogota, medellin];
    expect(aeropuertoCercano(bogota, lista)).toMatchObject({ km: 0 });
    expect(aeropuertoCercano(soacha, lista)!.aeropuerto.nombre).toBe('Bogotá');
    expect(aeropuertoCercano(bogota, lista, -1)).toBeNull();
    expect(aeropuertoCercano(mitu, lista)).toBeNull();
    expect(aeropuertoCercano(bogota, [])).toBeNull();
  });
});

describe('cotizador', () => {
  it('cobra el mínimo y luego cada kilo adicional, redondeando hacia arriba', () => {
    const t = tarifa('resto', 40000, [1, 2], 7000, 5);
    expect(precioTransporte(1, t)).toBe(40000);
    expect(precioTransporte(5, t)).toBe(40000);
    expect(precioTransporte(5.2, t)).toBe(47000);
  });

  it('calcula los termos, y sin reglas de frío no hay', () => {
    expect(termosNecesarios(0, reglas)).toBe(0);
    expect(termosNecesarios(1, reglas)).toBe(1);
    expect(termosNecesarios(15, reglas)).toBe(1);
    expect(termosNecesarios(15.1, reglas)).toBe(2);
    expect(termosNecesarios(15.1, null)).toBe(0);
  });

  it('lo seco admite todas las rutas que llegan, de la más barata a la más cara', () => {
    const r = cotizar(bogota, { kilosSecos: 1, kilosCongelados: 0 }, todos, reglas);
    expect(r.opciones.map((o) => o.empresa)).toEqual(['correo', 'avion']);
    expect(r.descartadas).toEqual([]);
    expect(r.opciones[0].empaque).toBe(0);
  });

  it('descarta para lo congelado las rutas más lentas que el frío y explica por qué', () => {
    const r = cotizar(bogota, { kilosSecos: 0, kilosCongelados: 2 }, todos, reglas);
    expect(r.opciones.map((o) => o.empresa)).toEqual(['avion']);
    expect(r.descartadas[0]).toMatchObject({ empresa: 'correo', motivo: expect.stringContaining('15 días') });
  });

  it('con más horas de frío aparecen más rutas', () => {
    const r = cotizar(bogota, { kilosSecos: 0, kilosCongelados: 2 }, todos, { ...reglas, horas: 15 * 24 });
    expect(r.opciones).toHaveLength(2);
  });

  it('sin reglas de frío no descarta ni cobra termos', () => {
    const r = cotizar(bogota, { kilosSecos: 0, kilosCongelados: 2 }, todos, null);
    expect(r.opciones.map((o) => [o.empresa, o.termos])).toEqual([
      ['correo', 0],
      ['avion', 0],
    ]);
  });

  it('suma los termos y su peso', () => {
    const [opcion] = cotizar(bogota, { kilosSecos: 1, kilosCongelados: 20 }, todos, reglas).opciones;
    expect(opcion.termos).toBe(2);
    expect(opcion.kilos).toBe(24);
    expect(opcion.empaque).toBe(60000);
    expect(opcion.transporte).toBe(40000 + 19 * 1000);
    expect(opcion.total).toBe(opcion.transporte + opcion.empaque);
  });

  it('en la ciudad de donde sale: recoger o domicilio, sin termo', () => {
    const r = cotizar(manizales, { kilosSecos: 0, kilosCongelados: 3 }, todos, reglas);
    expect(r.opciones.map((o) => [o.empresa, o.total, o.termos, o.cobertura])).toEqual([
      ['recoger', 0, 0, 'origen'],
      ['moto', 8000, 0, 'puerta'],
    ]);
  });

  it('el avión dice en qué aeropuerto se recoge y a cuántos kilómetros', () => {
    const [opcion] = cotizar(soacha, { kilosSecos: 1, kilosCongelados: 0 }, [avion], reglas).opciones;
    expect(opcion.cobertura).toBe('aeropuerto');
    expect(opcion.entrega).toMatch(/^Lo recoges en el aeropuerto de Bogotá, a unos \d+ km$/);
  });

  it('ignora los servicios apagados y las zonas sin tarifa', () => {
    const r = cotizar(medellin, { kilosSecos: 1, kilosCongelados: 0 }, [{ ...correo, activo: false }, avion, moto], reglas);
    expect(r.opciones.map((o) => o.empresa)).toEqual(['avion']);
  });

  it('dice los días en palabras', () => {
    expect(textoDias({ diasMin: 0, diasMax: 0 })).toBe('El mismo día');
    expect(textoDias({ diasMin: 1, diasMax: 1 })).toBe('1 día');
    expect(textoDias({ diasMin: 1, diasMax: 2 })).toBe('1 a 2 días');
  });
});

describe('con las tarifas de la tienda de muestra', () => {
  const frio = negocio.frio;
  const helado = { kilosSecos: 0, kilosCongelados: 1.15 };
  const canasto = { kilosSecos: 0.7, kilosCongelados: 0 };

  it('el helado a Bogotá solo va en avión', () => {
    const r = cotizar(bogota, helado, servicios, frio);
    expect(r.opciones.map((o) => o.servicioId)).toEqual(['carga-aerea']);
    expect(r.descartadas.map((d) => d.empresa)).toEqual(['Transportadora']);
  });

  it('en Manizales se recoge gratis o llega en moto', () => {
    const r = cotizar(manizales, helado, servicios, frio);
    expect(r.opciones.map((o) => o.servicioId)).toEqual(['recoger', 'domicilio']);
  });

  it('a una zona apartada lo congelado no llega, pero lo seco sí viaja', () => {
    expect(cotizar(mitu, helado, servicios, frio).opciones).toEqual([]);
    expect(cotizar(mitu, canasto, servicios, frio).opciones.map((o) => o.servicioId)).toEqual(['transportadora']);
  });
});
