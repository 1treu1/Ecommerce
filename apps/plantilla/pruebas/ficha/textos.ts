// Las frases que nombran lo que se vende o quién atiende. El código común las pide de aquí y no nombra ningún producto.
// Estas sirven para cualquier tienda. Si la tuya vende una sola cosa, cámbialas para que suenen a ella: «el helado aguanta
// 48 horas congelado». Van frases enteras, y no palabras sueltas, para que queden bien escritas.
//
// El código decide cuál usar por los atributos del producto, nunca por su nombre: `conservacion: congelado` viaja con frío;
// `soloMayores` pide confirmar los 18 años.
import { negocio } from './negocio';

export const delPedido = {
  /** Cuando todavía no hay nada en el carrito. */
  vacio: { invitacion: 'Escoge algo y vuelve aquí para pedirlo.', boton: 'Ver los productos', ruta: '/#productos' },
  ayudaDelMunicipio: 'Con el municipio calculamos cómo te llega y cuánto cuesta.',
};

/** Cuando ningún servicio llega a ese municipio. */
export const delEnvio = {
  noLlega: (destino: string) => `Por ahora no hacemos envíos a ${destino}.`,
  noLlegaPorQue: 'Escríbenos por WhatsApp y buscamos otra forma.',
};

/** Lo que viaja con frío. */
export const delFrio = {
  /** Junto al tamaño, en el carrito: «1 kg, viaja con frío». */
  enElCarrito: 'viaja con frío',
  /** El empaque, en el pedido y en la bodega: «2 termos de icopor». */
  empaque: (cuantos: number) => `${cuantos} ${cuantos === 1 ? 'termo' : 'termos'} de icopor`,
  /** Sigue a «Tarda hasta 4 días y …». */
  aguanta: (horas: number) => `lo congelado aguanta ${horas} horas`,
  noSeOfrece: 'Con algo congelado no te lo ofrecemos por:',
  noLlega: (destino: string) => `Lo congelado no llega bien a ${destino}.`,
  noLlegaPorQue: 'Todas las rutas tardan más de lo que aguanta el frío. Quítalo del pedido, o escríbenos y buscamos otra forma.',
};

/** Lo que es solo para mayores de edad. */
export const delAlcohol = {
  /** El texto exacto de la casilla: es el que se guarda como prueba. Si lo cambias, cambia lo que se guarda de ahí en adelante. */
  casilla: 'Tengo 18 años o más. El pedido lleva licor.',
  sinConfirmar: 'Para pedir licor debes confirmar que tienes 18 años o más.',
  paraAgregarlo: 'Confírmalo para poder agregarlo.',
  /** Quedan en el pedido como aviso para el equipo. */
  aviso: 'Lleva licor y el cliente no confirmó que es mayor de edad.',
  saleDelDepartamento: 'Lleva licor y sale del departamento: necesita tornaguía.',
  saleDelDepartamentoEnLaCasilla: 'Como sale del departamento, viaja con tornaguía.',
  /** En la política de envíos. */
  enLaPolitica: 'Si sale del departamento, viaja con tornaguía, el permiso para mover licor entre departamentos, que tramitamos antes de despacharlo.',
  alEmpacar: { titulo: 'Lleva licor:', nota: 'revisar la tornaguía si sale del departamento.' },
};

/** Los mensajes de promociones, si están encendidos en la ficha. */
export const deLasPromociones = {
  casilla: 'Quiero recibir novedades y promociones por WhatsApp (opcional).',
  /** Sigue a «trata tus datos para entregarte este pedido, atenderte y, si lo autorizas, …». */
  para: 'contarte de novedades y promociones',
};

/** Cómo le escribe el equipo al cliente. */
export const delEquipo = {
  /** Sigue a «Hola, Ana, …» y antes de «por tu pedido 261212-AB12.» */
  saludo: `te escribimos de ${negocio.nombre}`,
  gracias: '¡Gracias por tu compra!',
};

/** Con qué permiso se usa una foto de quien hace el producto. La clave queda guardada con cada foto: no la cambies si ya hay fotos. */
export const permisoDelProductor = { productor: 'De quien hace el producto, con su autorización' };

/** Los ejemplos y las notas del panel. */
export const delPanel = {
  fotoAlt: 'Canasto de fique sobre una mesa de madera',
  fotoOrigen: 'La tomó el equipo, en la bodega',
  fotoPie: 'El canasto grande, con asas.',
  fotoDerecho:
    'Confirmo que la tienda tiene derecho a usar esta foto: es suya, del equipo o de quien hace el producto, o tiene licencia abierta con el crédito en el pie. ' +
    'Si se ve una persona, ella autorizó que salga. Muestra el producto real.',
  entradas: 'Lo que llega a la bodega: una compra o una producción.',
  csv: 'Canasto tejido; 3 unidades; 120; L-2026-12; 30/06/2027',
};
