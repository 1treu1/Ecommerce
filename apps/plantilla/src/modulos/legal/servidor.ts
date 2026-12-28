// Legal, lo del servidor: guarda la prueba de cada autorización, con su sello, y las versiones de las políticas.
export {
  borrarConsentimientos,
  consentimientosDe,
  consentimientosDelCelular,
  olvidarRetirosViejos,
  quitarPersona,
  quitarPersonaDelCelular,
  textosPorHuella,
  type FilaConsentimiento,
} from './servidor/repositorio';
export { rutasDeLegal } from './servidor/rutas';
export * from './servidor/servicio';
