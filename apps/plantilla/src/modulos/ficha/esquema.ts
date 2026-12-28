// La forma de la ficha: src/negocio.ts, src/data/envios.ts, src/data/marca.ts y cada producto de src/content/productos.
// De aquí salen los tipos que usa todo el proyecto. Lo que no pase este esquema está mal escrito y no se construye nunca;
// lo que está bien escrito pero falta (un texto vacío o «por confirmar») lo dice ./falta.ts.
import { z } from 'astro/zod';

const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Escribe la fecha así: 2026-12-16.');
const fechaSiHay = z.union([z.literal(''), fecha]);
const siNoSabe = z.enum(['si', 'no', 'por-confirmar']);
const clave = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Solo minúsculas sin tilde, números y guiones.');
const corto = (maximo: number, que: string) => z.string().trim().min(1, `Falta ${que}.`).max(maximo, `Para ${que} caben ${maximo} letras.`);

export const ESTADOS_DE_LA_TIENDA = ['prueba', 'vendiendo', 'abierta'] as const;

/** Lo que la tienda muestra y las reglas con que funciona. Todo esto puede llegar al navegador. */
export const esquemaNegocio = z.strictObject({
  slug: clave.regex(/^[a-z]/, 'El slug empieza por una letra.').max(40, 'El slug tiene 40 letras como mucho.'),
  nombre: corto(60, 'el nombre de la tienda'),
  descripcion: corto(155, 'la descripción'),
  buscadores: z.strictObject({ marca: corto(40, 'la marca para los buscadores'), tituloInicio: corto(70, 'el título del inicio') }),
  estado: z.enum(ESTADOS_DE_LA_TIENDA, 'El estado es prueba, vendiendo o abierta.'),
  dominio: z.union([z.literal(''), z.string().regex(/^https:\/\/[a-z0-9.-]+$/, 'El dominio va con https:// y sin barra al final.')]),
  whatsapp: z.union([z.literal(''), z.string().regex(/^57\d{10}$/, 'El WhatsApp va con el 57 y los 10 números del celular, sin espacios.')]),
  instagram: z.string().regex(/^[\w.]*$/, 'La cuenta de Instagram va sin @.'),
  vendedor: z.strictObject({
    /** 'por-confirmar' mientras no se sepa: frena «vendiendo». */
    tipo: z.enum(['persona', 'sociedad', 'sin-animo-de-lucro', 'por-confirmar']),
    nombre: z.string(),
    nit: z.string(),
    direccion: z.string(),
    ciudad: z.string(),
    correo: z.string(),
    /** Para notificaciones judiciales: 'las-mismas', u otra dirección y otro correo. */
    notificaciones: z.union([z.literal('las-mismas'), z.strictObject({ direccion: z.string(), correo: z.string() })]).optional(),
  }),
  pagos: z.strictObject({ formas: z.array(z.enum(['acordado', 'contra-entrega'])), medios: z.array(z.string()) }),
  datosPersonales: z.strictObject({ responsable: z.string(), correo: z.string() }),
  origen: z.strictObject({
    codigo: z.string().regex(/^\d{5}$/, 'El código del municipio (DIVIPOLA) tiene 5 números.'),
    nombre: corto(60, 'el nombre del municipio de donde sale'),
    lon: z.number(),
    lat: z.number(),
  }),
  frio: z
    .strictObject({ capacidadKg: z.number().positive(), precioTermo: z.number().min(0), taraKg: z.number().min(0), horas: z.number().positive() })
    .nullable(),
  inventario: z.strictObject({
    lotes: z.boolean(),
    umbral: z.number().int().min(0),
    mostrarUltimas: z.boolean(),
    venceProntoDias: z.number().int().min(1),
  }),
  medicion: z.strictObject({
    cloudflare: z.boolean(),
    googleTagManager: z.union([z.literal(''), z.string().regex(/^GTM-[A-Z0-9]+$/, 'El ID es como GTM-ABC1234.')]),
  }),
  modulos: z.strictObject({
    inventario: z.boolean(),
    medicion: z.boolean(),
    fotosDesdeElPanel: z.boolean(),
    promociones: z.boolean(),
    nosotros: z.boolean(),
    anuncios: z.boolean(),
  }),
});
export type Negocio = z.infer<typeof esquemaNegocio>;
export type EstadoDeLaTienda = Negocio['estado'];
export type Vendedor = Negocio['vendedor'];

/** Lo que respalda a la tienda y no se publica. Las islas no lo pueden importar, así que no llega al navegador. */
export const esquemaExpediente = z.strictObject({
  permisos: z.array(
    z.strictObject({
      id: clave,
      entidad: corto(80, 'la entidad que dio el permiso'),
      numero: corto(60, 'el número del permiso'),
      titular: z.string(),
      /** null si no vence. */
      vence: fecha.nullable(),
      /** Por producto: «todo» o las presentaciones que cubre, como se leen en la tienda: ['500 g', '1 kg']. */
      cubre: z.record(clave, z.union([z.literal('todo'), z.array(z.string()).min(1)])),
      /** El documento, o quién lo confirmó y qué día. */
      respaldo: z.string(),
    }),
  ),
  impuestos: z.strictObject({ iva: siNoSabe, factura: siNoSabe, activosDeMasDe100000Uvt: siNoSabe }),
  revisionLegal: z.strictObject({ abogado: z.string(), fecha: fechaSiHay }),
  fuentes: z.array(z.strictObject({ dato: z.string().min(1), valor: z.string().min(1), origen: z.string().min(1), fecha })),
});
export type Expediente = z.infer<typeof esquemaExpediente>;
export type Permiso = Expediente['permisos'][number];

// --- El envío

const municipio = z.strictObject({ codigo: z.string().regex(/^\d{5}$/), nombre: z.string(), departamento: z.string(), lon: z.number(), lat: z.number() });

export const esquemaZonas = z.record(clave, z.strictObject({ nombre: corto(120, 'el nombre de la zona'), departamentos: z.union([z.literal('los demás'), z.array(z.string().regex(/^\d{2}$/))]) }));

export const esquemaServicios = z.array(
  z.strictObject({
    id: clave,
    empresa: corto(60, 'el nombre de la empresa de envío'),
    medio: z.enum(['recoger', 'rio', 'avion', 'carretera']),
    cobertura: z.enum(['origen', 'puerta', 'aeropuerto']),
    detalle: corto(120, 'el detalle del servicio de envío'),
    estimada: z.boolean(),
    activo: z.boolean(),
    orden: z.number(),
    tarifas: z.array(
      z.strictObject({
        zona: clave,
        base: z.number().min(0),
        kilosIncluidos: z.number().min(0),
        kiloExtra: z.number().min(0),
        diasMin: z.number().int().min(0),
        diasMax: z.number().int().min(0),
        activa: z.boolean(),
      }),
    ),
    /** Solo si entrega en aeropuertos: en cuáles, y de dónde salió la lista. */
    aeropuertos: z.strictObject({ fuente: z.string().min(1), lista: z.array(municipio).min(1) }).optional(),
  }),
);

// --- La marca

const color = z.string().regex(/^#[0-9a-f]{6}$/i, 'Los colores van así: #1a2b3c.');
const letra = z.strictObject({
  /** El nombre en Google Fonts. */
  nombre: z.string().min(1),
  pesos: z.array(z.union([z.number(), z.string()])).min(1),
  respaldo: z.array(z.string()).min(1),
});

export const esquemaMarca = z.strictObject({
  colores: z.strictObject({
    background: color,
    foreground: color,
    card: color,
    'card-foreground': color,
    primary: color,
    'primary-foreground': color,
    secondary: color,
    'secondary-foreground': color,
    muted: color,
    'muted-foreground': color,
    accent: color,
    'accent-foreground': color,
    destructive: color,
    ring: color,
  }),
  letras: z.strictObject({ titulo: letra, texto: letra }),
  /** El espacio a los lados de la página, en CSS. */
  margen: z.string().min(1),
});
export type Marca = z.infer<typeof esquemaMarca>;

// --- Los productos

/** Por qué un producto no tiene retracto (Ley 1480, artículo 47). */
export const SIN_RETRACTO = ['perecedero', 'a-la-medida', 'uso-personal'] as const;

/** `imagen` es el esquema de las fotos: el de Astro al construir, o un texto cualquiera en el generador. */
export const esquemaProducto = <I extends z.ZodType>(imagen: I) =>
  z.strictObject({
    // Con lo que la gente escribe en Google.
    nombre: corto(60, 'el nombre del producto'),
    resumen: corto(140, 'el resumen del producto'),
    // Lo que Google muestra bajo el título y lo que leen los catálogos. Si falta, va el resumen.
    descripcion: z.string().min(110, 'La descripción tiene 110 letras o más.').max(160, 'La descripción tiene 160 letras como mucho.').optional(),
    // En qué sección de la página sale. La usa el diseño.
    seccion: z.string().default(''),
    orden: z.number().default(99),
    // El color de fondo de sus fotos en el carrito y en la galería. Si falta, el `secondary` de la marca.
    fondo: color.optional(),
    // Cada forma en que se vende. El peso incluye el empaque: con él se calcula el envío.
    presentaciones: z
      .array(
        z.strictObject({
          contenido: z.number().positive(),
          unidad: z.enum(['g', 'ml', 'unidad']),
          // «6 cajas», «Talla M». Si falta, sale del contenido: «500 g», «6 unidades».
          nombre: z.string().trim().min(1).max(40).optional(),
          precio: z.number().int().min(1000, 'El precio va en pesos, sin puntos: mínimo 1000.'),
          peso: z.number().int().positive('El peso va en gramos, con el empaque.'),
        }),
      )
      .min(1, 'Falta al menos una presentación, con su precio.'),
    // congelado viaja con frío y solo por rutas rápidas. alcohol es solo para mayores y no sale en el catálogo de Meta.
    conservacion: z.enum(['congelado', 'seco', 'alcohol']),
    // ¿Necesita un permiso para venderse (INVIMA, ICA…)? no-necesita, por-confirmar, o el id de uno de los permisos de src/negocio.ts.
    permiso: z.string().min(1, 'Escribe no-necesita, por-confirmar o el id de un permiso.'),
    // Si se decide venderlo sin su permiso, o en un tamaño que el permiso no nombra: quién lo decidió y qué día.
    ventaSinPermiso: z.strictObject({ decidio: z.string().min(1), fecha }).optional(),
    soloMayores: z.boolean().optional(),
    // true, o por qué no tiene retracto. Si falta: no, si es congelado; sí, en los demás.
    retracto: z.union([z.literal(true), z.enum(SIN_RETRACTO)]).optional(),
    // Para quien revende marcas. Si falta, la marca es la tienda y va sin código de barras.
    marca: z.string().min(1).optional(),
    codigoDeBarras: z.string().regex(/^\d{8,14}$/, 'El código de barras tiene entre 8 y 14 números.').optional(),
    // Las fotos reales, no los dibujos, son las que ven Google y Meta.
    fotos: z.array(z.strictObject({ src: imagen, alt: z.string().min(1, 'Cada foto dice qué muestra (alt).'), pie: z.string().optional() })).min(1),
    ficha: z.record(z.string(), z.string()),
    disponible: z.boolean().default(true),
    // true = producto inventado para ver el diseño. Con uno solo, la tienda no sale de prueba.
    muestra: z.boolean().default(false),
  });
