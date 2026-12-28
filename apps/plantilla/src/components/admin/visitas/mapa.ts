// El mapa de Colombia del panel de visitas. Sale del contorno de Natural Earth (dominio público) y los municipios de DIVIPOLA (DANE). El dibujo está en src/assets/mapa-colombia.svg y mide ANCHO × ALTO.
export const ANCHO = 590;
export const ALTO = 814;

/** Posición en el mapa de una coordenada geográfica: 48 puntos por grado. San Andrés va en la esquina. */
export const proyectar = (lon: number, lat: number): [number, number] =>
  lon < -79.1 ? [26, 40] : [Math.round((lon - -79.1) * 48), Math.round((12.6 - lat) * 48)];
