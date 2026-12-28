// Las piezas del núcleo para el diseño. Cada una trae por dentro las marcas que lee el servidor (specs/003-plantilla,
// sección 3): el diseño decide dónde van y cómo se ven, nunca escribe esas marcas a mano. `npm run revisar-diseno`
// revisa en lo construido que estén. La base de la página y la de las políticas están en src/layouts.
export { default as BotonCarrito } from './BotonCarrito.astro';
export { default as DatosParaGoogle } from './DatosParaGoogle.astro';
export { default as ElegirPresentacion } from './ElegirPresentacion.astro';
export { default as Galeria } from './Galeria.astro';
export { default as ListaPrecios } from './ListaPrecios.astro';
export { default as Precio } from './Precio.astro';
export { default as QuienVende } from './QuienVende.astro';
