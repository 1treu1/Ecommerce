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
  /** El GTIN: EAN-13, UPC… Sin él, se dice que el producto no tiene identificador (identifier_exists: no). */
  codigoDeBarras?: string;
  /** Dónde de Google no debe salir (excluded_destination): ver src/pages/catalogo.xml.ts. Meta no lo lee. */
  excluirDe?: string[];
}

const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

/** Las etiquetas que piden Meta y Google para cada producto. */
export function etiquetas(a: Articulo): string {
  const campos: [string, string][] = [
    ['id', a.id],
    ['item_group_id', a.grupo],
    ['title', a.titulo],
    ['description', a.descripcion],
    ['link', a.enlace],
    ['image_link', a.imagen],
    ['price', `${a.precio} COP`],
    ['availability', a.disponible ? 'in_stock' : 'out_of_stock'],
    ['condition', 'new'],
    ['brand', a.marca],
    // Lo hecho por la tienda no trae código de barras (GTIN): se dice que no tiene. Lo de otras marcas lo trae.
    a.codigoDeBarras ? ['gtin', a.codigoDeBarras] : ['identifier_exists', 'no'],
    ...(a.excluirDe ?? []).map((destino): [string, string] => ['excluded_destination', destino]),
  ];
  return campos.map(([campo, valor]) => `<g:${campo}>${escapar(valor)}</g:${campo}>`).join('');
}
