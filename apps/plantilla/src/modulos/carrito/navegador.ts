// Lo que el navegador recuerda entre páginas. Se comparte entre todas las islas de React.
import { persistentAtom } from '@nanostores/persistent';
import { atom } from 'nanostores';
import { negocio } from '../../negocio';
import type { Linea } from './carrito';
import type { Municipio } from '../envios';

function leer(texto: string): Linea[] {
  try {
    const lista = JSON.parse(texto);
    // Solo líneas con la forma de hoy: un carrito viejo con otra forma se descarta.
    return Array.isArray(lista) ? lista.filter((l) => typeof l?.presentacion === 'string' && typeof l?.pesoGramos === 'number') : [];
  } catch {
    return [];
  }
}

function leerMunicipio(texto: string): Municipio | null {
  try {
    const m = JSON.parse(texto);
    return typeof m?.codigo === 'string' && typeof m?.nombre === 'string' ? m : null;
  } catch {
    return null;
  }
}

export const $carrito = persistentAtom<Linea[]>(`${negocio.slug}-carrito`, [], { encode: JSON.stringify, decode: leer });
export const $abierto = atom(false);

/** El municipio que el cliente buscó. Se escribe una vez: en el inicio o en el pedido. */
export const $destino = persistentAtom<Municipio | null>(`${negocio.slug}-destino`, null, { encode: JSON.stringify, decode: leerMunicipio });

/** Ya confirmó que tiene 18 años o más: no se le vuelve a preguntar en cada producto. */
export const $mayor = persistentAtom<boolean>(`${negocio.slug}-mayor`, false, { encode: String, decode: (t) => t === 'true' });
