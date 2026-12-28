// La ficha de la tienda de muestra. La usan la plantilla, para verse completa, y las pruebas de todas las tiendas: así
// pasan igual en cualquiera. Todo es inventado. En una tienda de verdad, la ficha es src/negocio.ts y esta no se toca.
import type { Expediente, Negocio } from '../../src/modulos/ficha';

export const negocio: Negocio = {
  // Nombra el Worker, la base de datos, las fotos y lo que guarda el navegador. No se cambia después de publicar.
  slug: 'tienda-de-muestra',
  nombre: 'Tienda de muestra',
  // Lo que Google muestra bajo el título del inicio: 155 letras como mucho.
  descripcion: 'Una tienda inventada para probar la plantilla: cosas para la cocina, helado y cerveza. Nada de lo que ves aquí está a la venta.',
  // «marca» cierra el título de cada página: «Canasto tejido · Tienda de muestra».
  buscadores: { marca: 'Tienda de muestra', tituloInicio: 'Tienda de muestra: cosas para la cocina, helado y cerveza' },

  // prueba    = se ve todo, pero los pedidos no se envían y Google no la muestra.
  // vendiendo = recibe pedidos. Google todavía no.
  // abierta   = recibe pedidos y sale en Google.
  // Si a la tienda le falta algo para el estado que dice aquí, no se publica, y el mensaje dice qué.
  estado: 'prueba',

  // Con https:// y sin barra al final. Vacío = la dirección gratis de Cloudflare.
  dominio: '',
  // El que recibe los pedidos: 57 y los 10 números del celular.
  whatsapp: '',
  /** La cuenta de Instagram, sin @. Vacío = no sale. */
  instagram: '',

  // La ley pide mostrar estos datos en todo momento (Ley 1480 de 2011, artículo 50). Van como en el RUT o la Cámara de Comercio.
  vendedor: {
    tipo: 'sociedad',
    nombre: 'Comercial de Muestra S. A. S.',
    nit: '999999999-4',
    direccion: 'Calle 1 # 2-3, barrio de muestra',
    ciudad: 'Manizales, Caldas',
    correo: 'hola@tienda.example',
    notificaciones: 'las-mismas',
  },

  // Cómo se paga: 'acordado' (por WhatsApp), 'contra-entrega' o los dos. Y con qué.
  pagos: { formas: ['acordado'], medios: ['transferencia', 'efectivo'] },
  // Quién responde por los datos personales de los clientes.
  datosPersonales: { responsable: 'Por confirmar', correo: '' },

  // De dónde sale cada pedido: el código DIVIPOLA del municipio, su nombre y dónde queda.
  origen: { codigo: '17001', nombre: 'Manizales', lon: -75.491, lat: 5.058 },

  // Cómo viaja lo congelado. null si no se vende nada congelado.
  frio: {
    capacidadKg: 10, // kilos por termo
    precioTermo: 20000,
    taraKg: 1, // lo que pesa el termo vacío
    horas: 48, // las rutas que tardan más no se ofrecen
  },

  // Las reglas del inventario, si está encendido en `modulos`.
  inventario: {
    lotes: true, // pide lote y vencimiento en cada entrada
    umbral: 5, // el panel avisa cuando quedan esta cantidad o menos
    mostrarUltimas: false, // true = la tienda dice «Últimas unidades»
    venceProntoDias: 30, // el panel avisa los lotes que vencen en estos días
  },

  medicion: {
    cloudflare: true, // Cloudflare cuenta las visitas, sin cookies. Se ven en su panel
    googleTagManager: '', // GTM-XXXXXXX. Solo se usa con `modulos.anuncios` encendido
  },

  // Lo que está apagado no deja rastro: ni páginas, ni pestañas, ni permisos, ni frases en las políticas.
  modulos: {
    inventario: true,
    medicion: true, // las visitas, contadas por la propia tienda y sin cookies
    fotosDesdeElPanel: true, // necesita R2 en la cuenta de Cloudflare
    promociones: true, // solo si de verdad se van a escribir
    nosotros: true, // la página «Nosotros», con la fuente de cada frase
    anuncios: false, // Google y Meta, con su aviso de cookies
  },
};

/** Lo que respalda a la tienda y no se publica. No llega al navegador: ninguna isla lo puede importar. */
export const expediente: Expediente = {
  permisos: [
    {
      id: 'de-muestra',
      entidad: 'Entidad de muestra',
      numero: 'MUESTRA-0001',
      titular: 'Comercial de Muestra S. A. S.',
      vence: '2030-12-31', // null si no vence
      cubre: { helado: ['500 g', '1 kg'] }, // o 'todo'
      respaldo: 'Inventado para la plantilla.',
    },
  ],
  impuestos: { iva: 'por-confirmar', factura: 'por-confirmar', activosDeMasDe100000Uvt: 'por-confirmar' },
  revisionLegal: { abogado: '', fecha: '' },
  fuentes: [{ dato: 'Todos los datos', valor: 'Inventados', origen: 'La plantilla', fecha: '2026-12-16' }],
};
