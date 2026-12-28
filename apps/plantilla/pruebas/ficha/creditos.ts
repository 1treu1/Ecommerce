// Las fotos de otros. La licencia obliga a dar el crédito mientras se usen.
// Muestran el mundo del producto, nunca el producto. Las fotos propias no van aquí.
export interface Credito {
  archivo: string;
  titulo: string;
  autor: string;
  /** Año de la foto: la Ley 23 de 1982 (art. 89) pide el nombre del autor y el año. */
  ano?: string;
  licencia: string;
  enlaceLicencia: string;
  pagina: string;
}

export const creditos: Credito[] = [];
