// El archivo de datos → la ficha, revisada con el esquema de la plantilla (R12). Lo que falta queda por confirmar (R16),
// y de cada producto se pregunta si necesita permiso, sin decidirlo (R7).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buscarMunicipio, leerArchivoDeDatos, listaDeMunicipios, revisarDatos, slugDe, SUELEN_NECESITAR_PERMISO, whatsappDe } from '../datos.mjs';
import { moduloFicha, PLANTILLA } from '../plantilla.mjs';

const HOY = '2026-12-17';
const { datos: ORGANIZADORES, carpeta: AQUI } = leerArchivoDeDatos(fileURLToPath(new URL('./organizadores.json', import.meta.url)));
const copia = () => structuredClone(ORGANIZADORES);
const claves = (lista) => lista.map((p) => p.clave);

let m;
let carpeta;
before(async () => {
  m = await moduloFicha();
  carpeta = mkdtempSync(join(tmpdir(), 'nueva-tienda-datos-'));
});
after(() => rmSync(carpeta, { recursive: true, force: true }));

describe('los organizadores del ensayo', () => {
  it('pasan el esquema de la plantilla, sin errores', () => {
    const r = revisarDatos(copia(), m, AQUI, HOY);
    assert.deepEqual(r.errores, []);
    assert.equal(r.ficha.negocio.estado, 'prueba');
    // El nombre que escribió la tienda; el lugar, el de la lista de municipios.
    assert.deepEqual(r.ficha.negocio.origen, { codigo: '11001', nombre: 'Bogotá', lon: -74.107, lat: 4.649 });
  });

  it('nacen con los interruptores de la spec: inventario, promociones, «Nosotros» y anuncios apagados', () => {
    const { modulos } = revisarDatos(copia(), m, AQUI, HOY).ficha.negocio;
    assert.deepEqual(modulos, { inventario: false, medicion: true, fotosDesdeElPanel: true, promociones: false, nosotros: false, anuncios: false });
  });

  it('Bogotá entrega en Bogotá, y la transportadora llega al resto del país', () => {
    const { zonas, servicios } = revisarDatos(copia(), m, AQUI, HOY).ficha;
    assert.deepEqual(Object.keys(zonas), ['local', 'resto']);
    assert.equal(zonas.resto.departamentos, 'los demás');
    assert.deepEqual(
      servicios.map((s) => [s.id, s.tarifas.map((t) => `${t.zona} $${t.base} ${t.diasMin}-${t.diasMax}`)]),
      [
        ['domicilio', ['local $0 2-4']],
        ['transportadora', ['resto $0 3-5']],
      ],
    );
  });

  it('dicen lo que falta, con la pregunta para el dueño', () => {
    const { falta } = revisarDatos(copia(), m, AQUI, HOY);
    assert.deepEqual(claves(falta), ['whatsapp', 'productos', 'dominio', 'productoListo', 'impuestos', 'revisionLegal']);
    assert.ok(falta.every((p) => p.pregunta.endsWith('?') || p.pregunta.endsWith('.')));
  });

  it('sin fotos, cada producto lleva un recuadro con su nombre, que no cuenta como foto real', () => {
    const [especiero] = revisarDatos(copia(), m, AQUI, HOY).ficha.productos;
    assert.equal(especiero.dibujo, true);
    assert.deepEqual(especiero.datos.fotos, [
      { src: '../../assets/productos/especiero.svg', alt: 'Recuadro con el nombre «Especiero giratorio»: su foto todavía no ha llegado' },
    ]);
    assert.equal(especiero.paraRevisar.fotoReal, false);
    assert.deepEqual(especiero.paraRevisar.etiquetas, ['1 unidad', '2 unidades']);
  });
});

describe('lo que no se sabe', () => {
  it('queda por confirmar, nunca inventado', () => {
    const d = copia();
    delete d.vendedor;
    delete d.datosPersonales;
    const r = revisarDatos(d, m, AQUI, HOY);
    assert.deepEqual(r.errores, []);
    assert.equal(r.ficha.negocio.vendedor.tipo, 'por-confirmar');
    assert.equal(r.ficha.negocio.vendedor.nit, '');
    for (const clave of ['vendedor.tipo', 'vendedor.nombre', 'vendedor.nit', 'vendedor.direccion', 'vendedor.ciudad', 'vendedor.correo', 'datosPersonales'])
      assert.ok(claves(r.falta).includes(clave), clave);
    assert.deepEqual(r.ficha.expediente.impuestos, { iva: 'por-confirmar', factura: 'por-confirmar', activosDeMasDe100000Uvt: 'por-confirmar' });
  });

  it('si no se dice si un producto necesita permiso, queda por confirmar y se recuerda quiénes suelen necesitarlo (R7)', () => {
    const d = copia();
    delete d.productos[0].permiso;
    const r = revisarDatos(d, m, AQUI, HOY);
    assert.equal(r.ficha.productos[0].datos.permiso, 'por-confirmar');
    assert.ok(r.avisos.some((a) => a.includes('«Especiero giratorio» necesita un permiso') && a.includes(SUELEN_NECESITAR_PERMISO)));
    assert.ok(SUELEN_NECESITAR_PERMISO.includes('la comida, las bebidas, los cosméticos, los productos de aseo y los medicamentos'));
  });

  it('«Nosotros» sin párrafos con su fuente queda apagada', () => {
    const d = { ...copia(), modulos: { nosotros: true } };
    const r = revisarDatos(d, m, AQUI, HOY);
    assert.equal(r.ficha.negocio.modulos.nosotros, false);
    assert.ok(r.avisos.some((a) => a.includes('«Nosotros» quedó apagada')));
  });

  it('la tienda nace en prueba, diga lo que diga el archivo', () => {
    const r = revisarDatos({ ...copia(), estado: 'abierta' }, m, AQUI, HOY);
    assert.equal(r.ficha.negocio.estado, 'prueba');
    assert.ok(r.avisos.some((a) => a.includes('nace en «prueba»')));
  });
});

describe('lo que impide armarla', () => {
  const errores = (cambiar) => {
    const d = copia();
    cambiar(d);
    return revisarDatos(d, m, AQUI, HOY).errores;
  };

  it('un municipio que no existe, o que puede ser varios', () => {
    assert.match(errores((d) => (d.origen = 'Gotham')).join('\n'), /No encuentro el municipio «Gotham»/);
    const varios = errores((d) => (d.origen = 'La Unión')).join('\n');
    assert.match(varios, /«La Unión» puede ser/);
    assert.match(varios, /Nariño/);
  });

  it('sin envíos, o con envíos que no salen de la ciudad', () => {
    assert.match(errores((d) => delete d.envios).join('\n'), /Falta cómo se entregan los pedidos/);
    assert.match(errores((d) => (d.envios = { recoger: true })).join('\n'), /nada sale de Bogotá/);
  });

  it('sin productos, con dos del mismo nombre, o con una foto que no está', () => {
    assert.match(errores((d) => (d.productos = [])).join('\n'), /Falta al menos un producto/);
    assert.match(errores((d) => (d.productos[1].id = 'especiero')).join('\n'), /dos productos con el mismo nombre de archivo, «especiero»/);
    assert.match(errores((d) => (d.productos[0].fotos = [{ archivo: 'no-esta.jpg', alt: 'x' }])).join('\n'), /No encuentro la foto 1 de «Especiero giratorio»/);
  });

  it('lo que el esquema de la plantilla no deja pasar, con el dato y el archivo', () => {
    assert.match(errores((d) => (d.whatsapp = '12345')).join('\n'), /El WhatsApp va con el 57 .*`negocio\.whatsapp`, en `src\/negocio\.ts`/);
    assert.match(errores((d) => (d.vendedor.nit = '999999990-1')).join('\n'), /El NIT 999999990-1 no cuadra/);
    assert.match(errores((d) => (d.productos[0].presentaciones[0].precio = 899)).join('\n'), /El precio va en pesos.*`especiero\.presentaciones\.0\.precio`/);
    assert.match(errores((d) => (d.slug = 'tienda-de-muestra')).join('\n'), /es el slug de la tienda de muestra/);
  });

  it('una foto de verdad se copia a src/assets y cuenta como real', async () => {
    const sharp = createRequire(join(PLANTILLA, 'package.json'))('sharp');
    await sharp({ create: { width: 40, height: 40, channels: 3, background: '#808080' } })
      .jpeg()
      .toFile(join(carpeta, 'especiero.jpeg'));
    const d = copia();
    d.productos[0].fotos = [{ archivo: 'especiero.jpeg', alt: 'El especiero sobre el mesón', de: 'Foto propia de la tienda', licencia: 'Toda la tienda' }];
    const r = revisarDatos(d, m, carpeta, HOY);
    assert.deepEqual(r.errores, []);
    const [p] = r.ficha.productos;
    // De quién es la foto y con qué permiso no salen en la página: van a documentos/imagenes.md.
    assert.deepEqual(p.archivos, [
      { origen: join(carpeta, 'especiero.jpeg'), destino: 'src/assets/productos/especiero/1.jpg', de: 'Foto propia de la tienda', licencia: 'Toda la tienda' },
    ]);
    assert.deepEqual(p.datos.fotos, [{ src: '../../assets/productos/especiero/1.jpg', alt: 'El especiero sobre el mesón' }]);
    assert.equal(p.paraRevisar.fotoReal, true);
  });
});

describe('las ayudas', () => {
  it('el slug sale del nombre', () => {
    assert.equal(slugDe('Orden en Casa'), 'orden-en-casa');
    assert.equal(slugDe('  Café & Té: Señor Ñandú  '), 'cafe-te-senor-nandu');
    assert.equal(slugDe('2 Hermanos'), 'hermanos');
  });

  it('el WhatsApp se escribe con el 57', () => {
    assert.equal(whatsappDe('300 123 4567'), '573001234567');
    assert.equal(whatsappDe('+57 300 1234567'), '573001234567');
    assert.equal(whatsappDe(''), '');
    assert.equal(whatsappDe('12345'), '12345');
  });

  it('el municipio se encuentra por su nombre, por palabras enteras', () => {
    const lista = listaDeMunicipios(m.datosMunicipios);
    assert.deepEqual(
      buscarMunicipio('Cali', lista).map((x) => x.codigo),
      ['76001'],
    );
    assert.equal(buscarMunicipio('bogota', lista)[0].codigo, '11001');
    assert.equal(buscarMunicipio('17001', lista)[0].nombre, 'Manizales');
    assert.equal(buscarMunicipio('La Unión, Nariño', lista).length, 1);
  });
});
