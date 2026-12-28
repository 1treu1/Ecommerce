import { enColombia } from '../../base';
import { huella, type Base, type Contexto, type Sentencia } from '../../base/servidor';
import * as repo from './repositorio';

const DIA = 86400_000;

/**
 * La sal de hoy. Si no existe, la crea al azar y olvida las de días anteriores. `alEstrenar` da lo que otro
 * módulo quiera borrar también una vez al día.
 */
export async function salDeHoy(ctx: Contexto, dia: string, alEstrenar: () => Sentencia[]): Promise<string> {
  const guardada = await repo.salDe(ctx.db, dia);
  if (guardada) return guardada;
  const sal = crypto.randomUUID() + crypto.randomUUID();
  await repo.guardarSal(ctx.db, dia, sal);
  ctx.despues(ctx.db.batch([...repo.sentenciasParaOlvidar(ctx.db, dia, Date.now() - DIA), ...alEstrenar()]));
  // Si dos visitas crearon la sal al mismo tiempo, vale la que quedó guardada.
  return (await repo.salDe(ctx.db, dia)) ?? sal;
}

/** Con qué se cuentan los intentos de una conexión: su IP mezclada con la sal del día. La IP no se guarda. */
export async function huellaDeHoy(db: Base, ip: string | null): Promise<string> {
  const sal = (await repo.salDe(db, enColombia(Date.now()).dia)) ?? 'sin-sal';
  return (await huella(sal, ip ?? '')).slice(0, 16);
}

/** true si esta conexión ya hizo `maximo` veces esto en la última hora. Si no, cuenta esta vez. */
export async function pasoElLimite(db: Base, ip: string | null, que: string, maximo: number): Promise<boolean> {
  const quien = `${que}:${await huellaDeHoy(db, ip)}`;
  if ((await repo.contarIntentos(db, quien, Date.now() - 3600_000)) >= maximo) return true;
  await repo.anotarIntento(db, quien, Date.now());
  return false;
}

/** Los intentos fallidos de entrar al panel, por conexión. */
export const fallosDesde = (db: Base, quien: string, desde: number) => repo.contarIntentos(db, quien, desde);
export const anotarFallo = (db: Base, quien: string) => repo.anotarIntento(db, quien, Date.now());
