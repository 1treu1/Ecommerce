// Equipo, lo del servidor: la entrada al panel, las cuentas, quién puede usar cada ruta y la actividad.
export { anotar, limpiezaDeEquipo, olvidarDetalle } from './servidor/repositorio';
export { rutasDeCuentas } from './servidor/cuentas/rutas';
export { atenderPanel, type LlegadaAlPanel, type RutaDelPanel } from './servidor/panel/rutas';
export type { PersonaConSesion } from './servidor/entrada/servicio';
