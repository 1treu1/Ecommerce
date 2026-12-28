/** Búsqueda de municipios por nombre. No carga la lista: la usan el servidor y el navegador. */
export const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** No exige tildes ni mayúsculas. Primero los que empiezan por lo escrito. */
export function masParecidos<T extends { nombre: string; departamento: string }>(lista: T[], texto: string, maximo = 8): T[] {
  const buscado = normalizar(texto);
  if (!buscado) return [];
  const puntaje = ({ nombre, departamento }: T) => {
    const corto = normalizar(nombre);
    const completo = `${corto} ${normalizar(departamento)}`;
    if (corto === buscado || completo === buscado) return 0;
    if (completo.startsWith(buscado)) return 1;
    return ` ${completo}`.includes(` ${buscado}`) ? 2 : 9;
  };
  return lista
    .map((m) => [puntaje(m), m] as const)
    .filter(([p]) => p < 9)
    .sort(([a], [b]) => a - b)
    .slice(0, maximo)
    .map(([, m]) => m);
}
