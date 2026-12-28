// El cálculo del envío, sin base de datos: las zonas y las tarifas están en src/data/envios.ts; el lugar de donde sale
// y las reglas del frío, en src/negocio.ts. La lista de municipios en el navegador (se descarga al buscar) está en ./navegador;
// los datos, en ./datos.
export * from './tipos';
export * from './cotizador';
export { aeropuertoCercano, distanciaKm, buscarPorNombre, leerMunicipios, saleDelDepartamento, zonaDe, type DatosMunicipios } from './geografia';
