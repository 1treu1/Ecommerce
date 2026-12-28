// La limpieza de cada noche: qué pedidos se borran y cuáles quedan sin los datos de la persona, según los plazos de
// src/modulos/legal/plazos.ts.
import type { Base, Sentencia } from '../../../base/servidor';
import { borrarDePedidos } from '../../../inventario/servidor';
import { CONSERVAR } from '../../../legal';
import { borrarConsentimientos, quitarPersona } from '../../../legal/servidor';
import * as repo from '../repositorio';

const DIA = 86400_000;
const ANO = 365 * DIA;

const cuales = (ahora: number) => ({
  borrar: repo.paraBorrar(ahora - CONSERVAR.pruebaDias * DIA, ahora - CONSERVAR.pedidoSinConfirmarDias * DIA),
  anonimizar: repo.paraAnonimizar(ahora - CONSERVAR.canceladoAnos * ANO, ahora - CONSERVAR.ventaAnos * ANO),
});

/** Cuántos tocan hoy, para dejarlo en la actividad. */
export async function porLimpiar(db: Base, ahora: number) {
  const { borrar, anonimizar } = cuales(ahora);
  return { borrar: await repo.cuantos(db, borrar), anonimizar: await repo.cuantos(db, anonimizar) };
}

/** El pedido va de último: mientras está, dice cuáles son sus filas en las otras tablas. */
export function limpiezaDePedidos(db: Base, ahora: number): Sentencia[] {
  const { borrar, anonimizar } = cuales(ahora);
  return [
    repo.borrarHistorial(db, borrar),
    borrarConsentimientos(db, 'pedido', borrar),
    // Lo que apartó o sacó un pedido de prueba no debe quedar en el inventario.
    borrarDePedidos(db, borrar),
    repo.borrar(db, borrar),
    quitarPersona(db, 'pedido', anonimizar),
    repo.anonimizar(db, anonimizar),
  ];
}
