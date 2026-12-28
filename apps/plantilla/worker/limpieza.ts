// La limpieza de cada noche (triggers.crons en wrangler.jsonc, 3 a. m. de Colombia): borra o deja sin datos de la
// persona lo que ya cumplió su plazo (src/modulos/legal/plazos.ts). Cada módulo dice qué hay que borrar en sus tablas;
// aquí se junta en un solo lote, para que quede todo o nada.
import { borrarIntentosDeAntes } from '../src/modulos/conexiones/servidor';
import type { Base } from '../src/modulos/base/servidor';
import { anotar, limpiezaDeEquipo } from '../src/modulos/equipo/servidor';
import { CONSERVAR } from '../src/modulos/legal';
import { olvidarRetirosViejos } from '../src/modulos/legal/servidor';
import { limpiezaDePedidos, porLimpiar } from '../src/modulos/pedidos/servidor';
import { limpiezaDeSolicitudes } from '../src/modulos/solicitudes/servidor';

const DIA = 86400_000;
const ANO = 365 * DIA;

export async function limpiar(db: Base, ahora: number): Promise<void> {
  const pedidos = await porLimpiar(db, ahora);
  await db.batch([
    ...limpiezaDePedidos(db, ahora),
    ...limpiezaDeSolicitudes(db, ahora),
    olvidarRetirosViejos(db, ahora - CONSERVAR.retiroAnos * ANO),
    ...limpiezaDeEquipo(db, ahora, ahora - CONSERVAR.actividadAnos * ANO),
    borrarIntentosDeAntes(db, ahora - DIA),
    ...(pedidos.borrar || pedidos.anonimizar
      ? [anotar(db, null, 'tarea.limpieza', null, `${pedidos.borrar} pedidos borrados, ${pedidos.anonimizar} anonimizados`)]
      : []),
  ]);
}
