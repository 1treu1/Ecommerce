import { delFrio } from '../../data/textos';
import { ESTRATEGIAS } from './estrategias';
import { zonaDe } from './geografia';
import type { Carga, Cotizacion, Descartada, Municipio, Opcion, ReglasDeFrio, Servicio, Tarifa } from './tipos';

export function termosNecesarios(kilosCongelados: number, reglas: ReglasDeFrio | null): number {
  return reglas && kilosCongelados > 0 ? Math.ceil(kilosCongelados / reglas.capacidadKg) : 0;
}

export function precioTransporte(kilos: number, tarifa: Tarifa): number {
  return tarifa.base + Math.max(0, Math.ceil(kilos) - tarifa.kilosIncluidos) * tarifa.kiloExtra;
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function textoDias({ diasMin, diasMax }: { diasMin: number; diasMax: number }): string {
  if (diasMax <= 0) return 'El mismo día';
  return diasMin === diasMax ? plural(diasMax, 'día', 'días') : `${diasMin} a ${diasMax} días`;
}

/**
 * Compara todos los servicios activos y descarta los que no conservan el frío. Sin reglas de frío (la tienda no vende
 * nada congelado) no hay termos ni descartes. En el municipio de donde sale tampoco: el pedido no viaja.
 */
export function cotizar(destino: Municipio, carga: Carga, servicios: Servicio[], reglas: ReglasDeFrio | null): Cotizacion {
  const opciones: Opcion[] = [];
  const descartadas: Descartada[] = [];
  const local = zonaDe(destino.codigo) === 'local';
  const termos = local ? 0 : termosNecesarios(carga.kilosCongelados, reglas);
  const kilos = Math.round((carga.kilosSecos + carga.kilosCongelados + termos * (reglas?.taraKg ?? 0)) * 10) / 10;

  for (const servicio of servicios.filter((s) => s.activo)) {
    const alcance = ESTRATEGIAS[servicio.cobertura](servicio, destino);
    if (!alcance) continue;
    const { tarifa, entrega } = alcance;

    if (reglas && !local && carga.kilosCongelados > 0 && tarifa.diasMax * 24 > reglas.horas) {
      descartadas.push({
        empresa: servicio.empresa,
        medio: servicio.medio,
        motivo: `Tarda hasta ${plural(tarifa.diasMax, 'día', 'días')} y ${delFrio.aguanta(reglas.horas)}.`,
      });
      continue;
    }

    const transporte = precioTransporte(kilos, tarifa);
    const empaque = termos * (reglas?.precioTermo ?? 0);
    opciones.push({
      servicioId: servicio.id,
      empresa: servicio.empresa,
      medio: servicio.medio,
      cobertura: servicio.cobertura,
      detalle: servicio.detalle,
      entrega,
      kilos,
      termos,
      transporte,
      empaque,
      total: transporte + empaque,
      diasMin: tarifa.diasMin,
      diasMax: tarifa.diasMax,
      estimada: servicio.estimada,
    });
  }

  opciones.sort((a, b) => a.total - b.total || a.diasMax - b.diasMax);
  return { destino, opciones, descartadas };
}
