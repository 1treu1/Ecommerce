// La página «Nosotros» (/nosotros/). Solo sale con negocio.modulos.nosotros. Cada párrafo dice de dónde salió:
// lo que contó el dueño, un documento, una página. Nada de testimonios, premios ni cifras que no estén escritas en algún lado.
export interface Parrafo {
  texto: string;
  /** De dónde salió: «Lo contó el dueño el 2026-12-16», «Cámara de comercio, 2026». No se publica. */
  fuente: string;
}

export const nosotros: { titulo: string; resumen: string; parrafos: Parrafo[] } = {
  titulo: 'Quiénes somos',
  resumen: 'Una tienda de muestra para ver cómo se ve la plantilla antes de poner la tuya.',
  parrafos: [
    {
      texto:
        'Esta es una tienda de muestra. Aquí va la historia de quien vende: quién hace los productos, desde cuándo y en qué lugar, contada con sus palabras.',
      fuente: 'Inventado por la plantilla, 2026-12-16',
    },
    {
      texto:
        'Un buen párrafo cuenta algo que solo esta tienda puede decir: el taller, la finca, la receta, el barrio. Si un dato no está confirmado, no va.',
      fuente: 'Inventado por la plantilla, 2026-12-16',
    },
  ],
};
