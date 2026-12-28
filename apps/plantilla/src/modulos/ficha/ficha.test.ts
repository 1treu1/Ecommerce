// La ficha: su forma, lo que se contradice, lo que falta y qué frena cada estado. Con la tienda de muestra.
import { describe, expect, it } from 'vitest';
import { z } from 'astro/zod';
import { servicios, zonas } from '../../data/envios';
import { marca } from '../../data/marca';
import { expediente, negocio } from '../../negocio';
import {
  contraste,
  conPermisoVencido,
  digitoDelNit,
  esquemaProducto,
  estaListo,
  loQueFaltaDicho,
  malEscrito,
  motivoDelFreno,
  revisar,
  situacionDelPermiso,
  textosQueNoSeLeen,
  vigente,
  type FichaEntera,
  type ProductoParaRevisar,
} from '.';

const HOY = '2026-12-17';

const producto = (x: Partial<ProductoParaRevisar> = {}): ProductoParaRevisar => ({
  id: 'canasto',
  nombre: 'Canasto tejido a mano',
  permiso: 'no-necesita',
  muestra: false,
  fotoReal: true,
  conservacion: 'seco',
  soloMayores: false,
  etiquetas: ['1 unidad', '3 unidades'],
  ventaSinPermiso: false,
  ...x,
});

// Los cuatro de muestra, como los lee la construcción.
const deMuestra = [
  producto({ muestra: true, fotoReal: false }),
  producto({ id: 'delantal', nombre: 'Delantal de cocina en lona', muestra: true, fotoReal: false, etiquetas: ['Talla S', 'Talla M', 'Talla L'] }),
  producto({ id: 'helado', nombre: 'Helado artesanal de vainilla', permiso: 'de-muestra', muestra: true, fotoReal: false, conservacion: 'congelado', etiquetas: ['500 g', '1 kg'] }),
  producto({ id: 'cerveza', nombre: 'Cerveza artesanal rubia', permiso: 'por-confirmar', muestra: true, fotoReal: false, conservacion: 'alcohol', soloMayores: true, etiquetas: ['330 ml', '6 botellas de 330 ml'] }),
];

const ficha = (cambios: Partial<FichaEntera> = {}): FichaEntera => ({ negocio, expediente, zonas, servicios, marca, productos: deMuestra, ...cambios });
const conEstado = (estado: typeof negocio.estado, cambios: Partial<FichaEntera> = {}) => ficha({ negocio: { ...negocio, estado }, ...cambios });
const claves = (lista: { clave: string }[]) => lista.map((p) => p.clave);

describe('la tienda de muestra', () => {
  const r = revisar(ficha(), HOY);

  it('está bien escrita y, en prueba, nada la frena', () => {
    expect(r.errores).toEqual([]);
    expect(r.frenan).toEqual([]);
    expect(motivoDelFreno(r, 'prueba')).toBeNull();
  });

  it('dice lo que le falta, primero lo que frena', () => {
    expect(claves(r.falta)).toEqual(['whatsapp', 'productos', 'dominio', 'productoListo', 'datosPersonales', 'impuestos', 'revisionLegal']);
  });

  it('para vender le faltan el WhatsApp y los productos reales', () => {
    const vendiendo = revisar(conEstado('vendiendo'), HOY);
    expect(claves(vendiendo.frenan)).toEqual(['whatsapp', 'productos']);
    const motivo = motivoDelFreno(vendiendo, 'vendiendo')!;
    expect(motivo).toContain('La tienda no puede estar en «vendiendo» todavía:');
    expect(motivo).toContain('Falta el número de WhatsApp.');
    expect(motivo).toContain('Faltan los productos reales.');
  });

  it('para abrirse a Google, además el dominio propio y un producto listo', () => {
    expect(claves(revisar(conEstado('abierta'), HOY).frenan)).toEqual(['whatsapp', 'productos', 'dominio', 'productoListo']);
  });

  it('con lo que frena completo, puede vender', () => {
    const lista = ficha({
      negocio: { ...negocio, estado: 'vendiendo', whatsapp: '573001234567' },
      productos: deMuestra.map((p) => ({ ...p, muestra: false })),
    });
    expect(revisar(lista, HOY).frenan).toEqual([]);
  });
});

describe('el tipo de vendedor', () => {
  it('si no se sabe, queda por confirmar y frena «vendiendo»', () => {
    const vendedor = { ...negocio.vendedor, tipo: 'por-confirmar' as const };
    const r = revisar(conEstado('vendiendo', { negocio: { ...negocio, estado: 'vendiendo', vendedor } }), HOY);
    expect(r.errores).toEqual([]);
    expect(claves(r.frenan)).toContain('vendedor.tipo');
    expect(claves(revisar(ficha(), HOY).falta)).not.toContain('vendedor.tipo');
  });
});

describe('el dominio para abrirse a Google', () => {
  const falta = (dominio: string) => claves(revisar(ficha({ negocio: { ...negocio, dominio } }), HOY).falta).includes('dominio');
  it('tiene que ser propio', () => {
    expect(falta('')).toBe(true);
    expect(falta('https://mi-tienda.cuenta.workers.dev')).toBe(true);
    expect(falta('https://tienda-de-muestra.example')).toBe(true);
    expect(falta('https://mitienda.com.co')).toBe(false);
  });
});

describe('los permisos', () => {
  const permiso = expediente.permisos[0];

  it('uno sin fecha no vence; uno con fecha vale hasta ese día, incluido', () => {
    expect(vigente({ vence: null }, HOY)).toBe(true);
    expect(vigente({ vence: HOY }, HOY)).toBe(true);
    expect(vigente({ vence: '2026-12-16' }, HOY)).toBe(false);
  });

  it('la situación de cada producto', () => {
    expect(situacionDelPermiso({ id: 'canasto', permiso: 'no-necesita' }, [permiso], HOY)).toBe('no-necesita');
    expect(situacionDelPermiso({ id: 'helado', permiso: 'de-muestra' }, [permiso], HOY)).toBe('vigente');
    expect(situacionDelPermiso({ id: 'helado', permiso: 'de-muestra' }, [permiso], '2031-01-01')).toBe('vencido');
    expect(situacionDelPermiso({ id: 'cerveza', permiso: 'por-confirmar' }, [permiso], HOY)).toBe('falta');
    // Un permiso que no lo cubre es como no tenerlo.
    expect(situacionDelPermiso({ id: 'cerveza', permiso: 'de-muestra' }, [permiso], HOY)).toBe('falta');
  });

  it('el servidor sabe qué productos tienen el permiso vencido', () => {
    expect(conPermisoVencido([permiso], HOY)).toEqual([]);
    expect(conPermisoVencido([permiso], '2031-01-01')).toEqual(['helado']);
    // Si otro permiso vigente lo cubre, no está vencido.
    expect(conPermisoVencido([permiso, { ...permiso, id: 'nuevo', vence: '2035-01-01' }], '2031-01-01')).toEqual([]);
  });

  it('listo para Google: real, con foto real y con su permiso al día', () => {
    expect(estaListo(producto(), [permiso], HOY)).toBe(true);
    expect(estaListo(producto({ muestra: true }), [permiso], HOY)).toBe(false);
    expect(estaListo(producto({ fotoReal: false }), [permiso], HOY)).toBe(false);
    expect(estaListo(producto({ id: 'helado', permiso: 'de-muestra' }), [permiso], HOY)).toBe(true);
    expect(estaListo(producto({ id: 'helado', permiso: 'de-muestra' }), [permiso], '2031-01-01')).toBe(false);
    expect(estaListo(producto({ id: 'cerveza', permiso: 'por-confirmar' }), [permiso], HOY)).toBe(false);
  });

  it('sin su permiso se puede pedir, pero vendiendo hay que anotar quién lo decidió y qué día (decisión 12)', () => {
    const real = deMuestra.map((p) => ({ ...p, muestra: false, fotoReal: true }));
    const vendiendo = revisar(conEstado('vendiendo', { productos: real }), HOY);
    expect(claves(vendiendo.falta)).toContain('permiso.cerveza');
    expect(claves(vendiendo.falta)).toContain('permiso.cerveza.decision');
    expect(claves(vendiendo.frenan)).not.toContain('permiso.cerveza');
    const decidido = real.map((p) => (p.id === 'cerveza' ? { ...p, ventaSinPermiso: true } : p));
    expect(claves(revisar(conEstado('vendiendo', { productos: decidido }), HOY).falta)).not.toContain('permiso.cerveza.decision');
  });

  it('un tamaño que el permiso no nombra se decide aparte', () => {
    const conOtro = producto({ id: 'helado', permiso: 'de-muestra', etiquetas: ['500 g', '1 kg', '2 kg'] });
    const r = revisar(ficha({ productos: [conOtro] }), HOY);
    expect(r.falta.find((p) => p.clave === 'permiso.helado.tamanos')?.falta).toContain('2 kg');
  });
});

describe('lo mal escrito no se construye', () => {
  it('el NIT con su número de verificación', () => {
    expect(digitoDelNit('999999999')).toBe(4);
    expect(digitoDelNit('900373913')).toBe(4);
    const mal = malEscrito(ficha({ negocio: { ...negocio, vendedor: { ...negocio.vendedor, nit: '999999999-5' } } }));
    expect(mal.join('\n')).toContain('el último debería ser 4');
  });

  it('el municipio de donde sale tiene que existir y llamarse así', () => {
    expect(malEscrito(ficha({ negocio: { ...negocio, origen: { ...negocio.origen, codigo: '99999' } } })).join('\n')).toContain('No hay ningún municipio');
    expect(malEscrito(ficha({ negocio: { ...negocio, origen: { ...negocio.origen, nombre: 'Pereira' } } })).join('\n')).toContain('es Manizales, no Pereira');
  });

  it('dos presentaciones con el mismo nombre, licor para todos o un permiso que no existe', () => {
    const mal = malEscrito(
      ficha({
        productos: [
          producto({ etiquetas: ['Talla M', 'Talla M'] }),
          producto({ id: 'licor', nombre: 'Licor', conservacion: 'alcohol', soloMayores: false }),
          producto({ id: 'queso', nombre: 'Queso', permiso: 'no-existe' }),
        ],
      }),
    ).join('\n');
    expect(mal).toContain('dos presentaciones que se llaman «Talla M»');
    expect(mal).toContain('«Licor» lleva alcohol');
    expect(mal).toContain('pide el permiso «no-existe»');
  });

  it('lo congelado necesita las reglas del frío', () => {
    expect(malEscrito(ficha({ negocio: { ...negocio, frio: null } })).join('\n')).toContain('falta decir cómo viajan');
  });

  it('las zonas y los servicios tienen que cuadrar', () => {
    const sinLocal = Object.fromEntries(Object.entries(zonas).filter(([k]) => k !== 'local'));
    expect(malEscrito(ficha({ zonas: sinLocal })).join('\n')).toContain('Falta la zona `local`');
    const avionSinLista = servicios.map((s) => (s.cobertura === 'aeropuerto' ? { ...s, aeropuertos: undefined } : s));
    expect(malEscrito(ficha({ servicios: avionSinLista })).join('\n')).toContain('falta decir en cuáles');
  });

  it('un color de letra que no se lee sobre su fondo', () => {
    const gris = { ...marca, colores: { ...marca.colores, 'muted-foreground': '#b0b0b0' } };
    expect(textosQueNoSeLeen(marca)).toEqual([]);
    expect(textosQueNoSeLeen(gris).map((x) => `${x.texto} sobre ${x.fondo}`)).toContain('muted-foreground sobre background');
    expect(malEscrito(ficha({ marca: gris })).join('\n')).toContain('no se lee bien');
  });
});

describe('el contraste', () => {
  it('va de 1 a 21', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contraste('#1d5c4f', '#1d5c4f')).toBe(1);
  });
});

describe('el archivo de cada producto', () => {
  const esquema = esquemaProducto(z.string());
  const bien = {
    nombre: 'Canasto',
    resumen: 'Un canasto.',
    presentaciones: [{ contenido: 1, unidad: 'unidad', precio: 45000, peso: 700 }],
    conservacion: 'seco',
    permiso: 'no-necesita',
    fotos: [{ src: 'canasto.jpg', alt: 'Un canasto' }],
    ficha: {},
  };

  it('se lee con lo mínimo, y lo demás toma su valor de siempre', () => {
    const r = esquema.parse(bien);
    expect(r).toMatchObject({ seccion: '', orden: 99, disponible: true });
  });

  it('el precio va en pesos y el código de barras, en números', () => {
    const errores = (x: object) => esquema.safeParse({ ...bien, ...x }).error?.issues.map((i) => i.message) ?? [];
    expect(errores({ presentaciones: [{ contenido: 1, unidad: 'unidad', precio: 45, peso: 700 }] })).toContain('El precio va en pesos, sin puntos: mínimo 1000.');
    expect(errores({ codigoDeBarras: '77012345678AB' })).toContain('El código de barras tiene entre 8 y 14 números.');
    expect(errores({ fotos: [{ src: 'x.jpg', alt: '' }] })).toContain('Cada foto dice qué muestra (alt).');
    expect(errores({ otroCampo: 1 }).length).toBeGreaterThan(0);
  });
});

it('«Falta» o «Faltan», según lo que falta', () => {
  expect(loQueFaltaDicho('el dominio propio')).toBe('Falta el dominio propio');
  expect(loQueFaltaDicho('los productos reales')).toBe('Faltan los productos reales');
  expect(loQueFaltaDicho('las fotos')).toBe('Faltan las fotos');
});
