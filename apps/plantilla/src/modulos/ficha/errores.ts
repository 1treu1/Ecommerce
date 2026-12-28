// Lo que está mal escrito en la ficha: datos que se contradicen o que no existen. No se construye hasta arreglarlo.
// Lo que todavía no se sabe no es un error: eso va en ./falta.ts.
import type { Servicio, ZonaDeEnvio } from '../envios';
import municipios from '../envios/datos/municipios.json';
import { textosQueNoSeLeen } from './contraste';
import type { Marca, Negocio } from './esquema';
import type { LoQueSeRevisa, ProductoParaRevisar } from './falta';

export interface FichaEntera extends LoQueSeRevisa {
  zonas: Record<string, ZonaDeEnvio>;
  marca: Marca;
}

/** El número de verificación de un NIT (DIAN, Orden Administrativa 4 de 1989). */
export function digitoDelNit(numero: string): number {
  const PESOS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];
  const suma = [...numero].reverse().reduce((s, d, i) => s + Number(d) * PESOS[i], 0);
  const resto = suma % 11;
  return resto > 1 ? 11 - resto : resto;
}

function delNit(nit: string): string[] {
  const [, numero, digito] = nit.replace(/[.\s]/g, '').match(/^(\d{6,10})-(\d)$/) ?? [];
  if (!numero || digitoDelNit(numero) === Number(digito)) return [];
  return [`El NIT ${nit} no cuadra: con ese número, el último debería ser ${digitoDelNit(numero)}. Revísalo en el RUT (\`vendedor.nit\`, en \`src/negocio.ts\`).`];
}

function delOrigen({ origen }: Negocio): string[] {
  const real = municipios.municipios.find(([codigo]) => codigo === origen.codigo);
  if (!real) return [`No hay ningún municipio con el código ${origen.codigo} (\`origen.codigo\`, en \`src/negocio.ts\`).`];
  // «Cali» vale por «Santiago de Cali».
  const limpio = (t: unknown) => String(t).toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '');
  return limpio(real[1]).includes(limpio(origen.nombre)) ? [] : [`El municipio ${origen.codigo} es ${real[1]}, no ${origen.nombre} (\`origen\`, en \`src/negocio.ts\`).`];
}

function delEnvio(zonas: FichaEntera['zonas'], servicios: Servicio[]): string[] {
  const en = '(`src/data/envios.ts`)';
  const lista: string[] = [];
  if (!zonas.local) lista.push(`Falta la zona \`local\`, que es el municipio de donde sale el pedido ${en}.`);
  const losDemas = Object.values(zonas).filter((z) => z.departamentos === 'los demás').length;
  if (losDemas !== 1) lista.push(`Una zona, y solo una, recoge a «los demás» departamentos: hay ${losDemas} ${en}.`);
  const departamentos = Object.values(zonas).flatMap((z) => (z.departamentos === 'los demás' ? [] : z.departamentos));
  for (const d of new Set(departamentos.filter((x, i) => departamentos.indexOf(x) !== i))) lista.push(`El departamento ${d} está en dos zonas ${en}.`);
  for (const s of servicios) {
    if (servicios.filter((x) => x.id === s.id).length > 1) lista.push(`Hay dos servicios de envío con el id «${s.id}» ${en}.`);
    for (const t of s.tarifas) {
      if (!zonas[t.zona]) lista.push(`${s.empresa} cobra en la zona «${t.zona}», que no existe ${en}.`);
      if (t.diasMin > t.diasMax) lista.push(`${s.empresa}, en la zona «${t.zona}»: el mínimo de días es mayor que el máximo ${en}.`);
    }
    if (s.cobertura === 'aeropuerto' && !s.aeropuertos) lista.push(`${s.empresa} entrega en aeropuertos: falta decir en cuáles ${en}.`);
  }
  return [...new Set(lista)];
}

function delProducto(p: ProductoParaRevisar, { expediente }: LoQueSeRevisa): string[] {
  const en = `(\`src/content/productos/${p.id}.md\`)`;
  const lista: string[] = [];
  const repetida = p.etiquetas.find((x, i) => p.etiquetas.indexOf(x) !== i);
  if (repetida) lista.push(`«${p.nombre}» tiene dos presentaciones que se llaman «${repetida}» ${en}.`);
  if (p.conservacion === 'alcohol' && !p.soloMayores) lista.push(`«${p.nombre}» lleva alcohol: solo se vende a mayores de edad ${en}.`);
  if (!['no-necesita', 'por-confirmar'].includes(p.permiso) && !expediente.permisos.some((x) => x.id === p.permiso))
    lista.push(`«${p.nombre}» pide el permiso «${p.permiso}», que no está en \`expediente.permisos\` ${en}.`);
  return lista;
}

function deLosPermisos({ expediente, productos }: LoQueSeRevisa): string[] {
  return expediente.permisos.flatMap((permiso) =>
    Object.entries(permiso.cubre).flatMap(([id, tamanos]) => {
      const en = `(\`expediente.permisos\`, en \`src/negocio.ts\`)`;
      const producto = productos.find((p) => p.id === id);
      if (!producto) return [`El permiso «${permiso.id}» cubre «${id}», y no hay un producto con ese nombre ${en}.`];
      const raro = tamanos === 'todo' ? undefined : tamanos.find((t) => !producto.etiquetas.includes(t));
      return raro ? [`El permiso «${permiso.id}» cubre «${producto.nombre}» en «${raro}», y esa presentación no existe ${en}.`] : [];
    }),
  );
}

export function malEscrito(f: FichaEntera): string[] {
  const congelados = f.productos.some((p) => p.conservacion === 'congelado');
  return [
    ...delNit(f.negocio.vendedor.nit),
    ...delOrigen(f.negocio),
    ...delEnvio(f.zonas, f.servicios),
    ...(congelados && !f.negocio.frio ? ['Hay productos congelados y falta decir cómo viajan: llena `frio` en `src/negocio.ts`.'] : []),
    ...f.productos.flatMap((p) => delProducto(p, f)),
    ...deLosPermisos(f),
    ...textosQueNoSeLeen(f.marca).map(
      (x) =>
        `El texto \`${x.texto}\` no se lee bien sobre \`${x.fondo}\`: tiene un contraste de ${x.contraste.toFixed(1).replace('.', ',')} a 1 y necesita 4,5 (\`src/data/marca.ts\`).`,
    ),
  ];
}
