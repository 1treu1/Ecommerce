// El carrito guardado en el navegador. Se comparte entre todas las islas de React.
import { persistentAtom } from '@nanostores/persistent';
import { atom } from 'nanostores';
import type { Linea } from './carrito';

function leer(texto: string): Linea[] {
  try {
    const lista = JSON.parse(texto);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export const $carrito = persistentAtom<Linea[]>('carrito', [], { encode: JSON.stringify, decode: leer });
export const $abierto = atom(false);
