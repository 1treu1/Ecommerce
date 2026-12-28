// Las casillas que acepta el cliente, con su texto exacto. La página las muestra con este texto y el
// Worker guarda este mismo texto como prueba del consentimiento: los dos salen de aquí.
// Si cambias un texto, cambia lo que queda guardado de ahí en adelante; lo anterior sigue como estaba.
import { delAlcohol, deLasPromociones } from '../../data/textos';
import { negocio as tienda } from '../../negocio';
import { falta, oPorConfirmar } from '../base';

export type Documento = 'terminos' | 'datos' | 'promociones' | 'mayor-de-edad';

/** Las políticas que tienen versión y dónde están. La versión se escribe en la página (Texto.astro). */
export const POLITICAS = {
  terminos: { ruta: '/politicas/terminos/', nombre: 'términos y condiciones' },
  datos: { ruta: '/politicas/datos/', nombre: 'política de datos' },
} as const;
export type Politica = keyof typeof POLITICAS;

/** Todas las políticas con versión: el servidor archiva cada una que se publica, la acepte alguien o no (Ley 1480, art. 50 lit. d). */
export const DOCUMENTOS = {
  ...POLITICAS,
  cambios: { ruta: '/politicas/cambios/', nombre: 'cambios, devoluciones y retracto' },
  envios: { ruta: '/politicas/envios/', nombre: 'envíos' },
  cookies: { ruta: '/politicas/cookies/', nombre: 'cookies' },
} as const;
export type DocumentoPublicado = keyof typeof DOCUMENTOS;

/** El documento al que se refiere cada casilla (para guardar su versión). */
export const POLITICA_DE: Record<Documento, Politica | null> = {
  terminos: 'terminos',
  datos: 'datos',
  promociones: 'datos',
  'mayor-de-edad': null,
};

/** `negocio` es el nombre del vendedor. Mientras falte, las casillas dicen «la tienda». */
export const casillas = (negocio: string) => {
  const quien = falta(negocio) ? 'la tienda' : negocio.trim();
  return {
    terminos: 'Acepto los términos y condiciones de la tienda.',
    datos: `Autorizo a ${quien} a tratar mis datos (nombre, celular y dirección) para entregarme este pedido y responderme por él, según la política de datos.`,
    promociones: deLasPromociones.casilla,
    'mayor-de-edad': delAlcohol.casilla,
    solicitud: `Autorizo a ${quien} a tratar mis datos para responder esta solicitud, según la política de datos.`,
  };
};

/**
 * El aviso de privacidad que va junto a las casillas (Ley 1581 art. 12; Decreto 1074 art. 2.2.2.25.3.3): quién
 * responde y cómo contactarlo, para qué se usan los datos, los derechos y dónde está la política. Sale de la
 * matriz legal (documentos/matriz-legal.md, en la carpeta de la tienda). Termina en «política de datos», que
 * la página convierte en enlace.
 */
export const avisoDePrivacidad = (v: { nombre: string; nit: string; correo: string }, whatsapp: string, para: 'pedido' | 'solicitud' = 'pedido') =>
  `${oPorConfirmar(v.nombre)} (NIT ${oPorConfirmar(v.nit)}; ${oPorConfirmar(v.correo)}; WhatsApp ${whatsapp ? '+' + whatsapp : 'por confirmar'}) trata tus datos para ` +
  (para === 'pedido'
    ? `entregarte este pedido y atenderte${tienda.modulos.promociones ? ` y, si lo autorizas, ${deLasPromociones.para}` : ''}. `
    : 'responder tu solicitud. ') +
  'También guarda la prueba de lo que aceptas, con la fecha, la IP y el navegador. Puedes conocer, corregir y borrar tus datos, ' +
  'pedir la prueba de tu autorización y quejarte ante la Superintendencia de Industria y Comercio. Cómo hacerlo y los cambios ' +
  'están en la política de datos';
