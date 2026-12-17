// El catálogo que leen Meta (Facebook e Instagram) y Google.

export interface Articulo {
  id: string;
  grupo: string;
  titulo: string;
  descripcion: string;
  enlace: string;
  imagen: string;
  precio: number;
  disponible: boolean;
  marca: string;
}

const escapar = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

/** Las etiquetas que piden Meta y Google para cada producto. */
export function etiquetas(a: Articulo): string {
  const campos: Record<string, string> = {
    id: a.id,
    item_group_id: a.grupo,
    title: a.titulo,
    description: a.descripcion,
    link: a.enlace,
    image_link: a.imagen,
    price: `${a.precio} COP`,
    availability: a.disponible ? 'in_stock' : 'out_of_stock',
    condition: 'new',
    brand: a.marca,
  };
  return Object.entries(campos)
    .map(([campo, valor]) => `<g:${campo}>${escapar(valor)}</g:${campo}>`)
    .join('');
}
