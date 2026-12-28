// En el navegador: la lista de municipios se descarga una sola vez, cuando alguien empieza a buscar.
import { leerMunicipios, type DatosMunicipios } from './geografia';
import type { Municipio } from './tipos';

let pedida: Promise<Municipio[]> | null = null;

export function cargarMunicipios(): Promise<Municipio[]> {
  pedida ??= fetch('/municipios.json')
    .then((r) => {
      if (!r.ok) throw new Error('No se pudo traer la lista de municipios');
      return r.json() as Promise<DatosMunicipios>;
    })
    .then(leerMunicipios)
    .catch((e) => {
      pedida = null; // que se pueda intentar otra vez
      throw e;
    });
  return pedida;
}
