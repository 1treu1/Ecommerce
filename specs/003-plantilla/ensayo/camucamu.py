"""Adaptar la portada de referencia a una copia local de la plantilla."""
from pathlib import Path
from shutil import copytree, ignore_patterns
import re
import sys

original = Path(sys.argv[1]) / 'src'
destino = Path('.ensayos/camu/apps/camucamu/src')
assert (destino / 'negocio.ts').is_file()
# Conservar la galería, los precios y las reglas de compra de la plantilla.
producto = 'pages/producto/[slug].astro'
antes = (original / producto).read_text(encoding='utf8')
actual = (Path('apps/plantilla/src') / producto).read_text(encoding='utf8')
imports = antes[antes.index('import Marco '):antes.index('import ElegirPresentacion ')]
detalle = antes[antes.index('<div class="como-es pt-5">'):antes.index('</section>', antes.index('<div class="como-es pt-5">'))]
actual = actual.replace('---\n', '---\n' + imports, 1)
actual = actual.replace('<div class="sube prosa pt-5" style="--i:1"><Content /></div>', detalle.strip())
actual = actual.replace('<style>', '''<style>
  .como-es { display: grid; gap: 2rem; }
  .como-es :global(.fruto) { max-width: 14rem; }
  @media (min-width: 40rem) {
    .como-es { grid-template-columns: minmax(0, 1fr) 12rem; align-items: start; }
    .como-es :global(.fruto) { max-width: none; }
  }''')
(destino / producto).write_text(actual, encoding='utf8')
for carpeta in ['components/rio', 'components/inicio', 'assets/marca', 'assets/dibujos', 'assets/fotos',
                'assets/fotos-asociacion', 'assets/recortes', 'assets/videos']:
    copytree(original / carpeta, destino / carpeta, dirs_exist_ok=True, ignore=ignore_patterns('*.test.ts'))
for archivo in ['pages/index.astro', 'data/paradas.ts', 'scripts/rio.ts', 'components/inicio/Parada.astro',
                'components/inicio/ElViaje.astro', 'components/inicio/Preguntas.astro']:
    s = (original / archivo).read_text(encoding='utf8')
    if 'negocio.frio' in s:
        s = s.replace("import { negocio } from '../../negocio';", "import { negocio } from '../../negocio';\nif (!negocio.frio) throw new Error('La pulpa necesita la configuración de frío');")
    s = s.replace('.data.parada', '.data.seccion')
    s = re.sub(r'import .*ldSitio.*', "import { DatosParaGoogle } from '../components/piezas';", s)
    s = re.sub(r'  <script slot="head".*\n  <script slot="head".*', '  <DatosParaGoogle slot="head" inicio />', s)
    s = re.sub(r'^.*(?:pedidoMinimo|rangoMinimo|¿Hay un pedido mínimo).*\n', '', s, flags=re.M)
    (destino / archivo).write_text(s, encoding='utf8')

css = (original / 'styles/global.css').read_text(encoding='utf8')
mapa = css[css.index('/* El mapa de la guía'):css.index('/* Texto corrido')]
estilos = Path('apps/plantilla/src/styles/global.css').read_text(encoding='utf8')
(destino / 'styles/global.css').write_text(estilos + '\n' + mapa, encoding='utf8')
for archivo in ['components/Encabezado.astro', 'components/Pie.astro', 'pages/nosotros.astro', 'pages/404.astro',
                'data/mapa.ts', 'data/muestras.ts', 'components/islas/guia.ts',
                'components/islas/MapaViaje.tsx', 'components/islas/Viaje.tsx']:
    s = (original / archivo).read_text(encoding='utf8')
    if archivo == 'pages/nosotros.astro':
        archivo = 'pages/[nosotros].astro'
        s = s.replace('conRegistro, ', '').replace('import { negocio }', 'import { negocio, expediente }')
        s = s.replace('const productos =', "export const getStaticPaths = () => negocio.modulos.nosotros ? [{params:{nosotros:'nosotros'}}] : [];\nconst productos =")
        s = re.sub(r'^for .*conRegistro.*$', """for (const permiso of expediente.permisos) {
  const cubiertos = productos.filter(p => p.data.permiso === permiso.id);
  if (cubiertos.length) permisos.set(permiso.numero, cubiertos.map(p => p.data.nombre));
}""", s, flags=re.M)
    if archivo.endswith('muestras.ts'):
        s = s[s.index('import type'):]
        s = re.sub(r'  /\*\*.*\n', '', s)
        s = s.replace('(minimo?: string)', '()').replace('(minimoKg: number)', '()')
        s = re.sub(r'    lleva: \(minimo\).*', "    lleva: () => 'una bolsa de pulpa de 1 kg',", s)
        s = s.replace('(minimoKg) =>', '() =>').replace('Math.round(minimoKg * BOLSA_1KG * 1000) / 1000', 'BOLSA_1KG')
    if archivo.endswith('guia.ts'):
        s = s.replace(', minimo: number', '').replace('.carga(minimo)', '.carga()')
    if archivo.endswith('Viaje.tsx'):
        s = s.replace(', minimoPara, rangoMinimo', '').replace(', destino ? minimoPara(destino) : rangoMinimo.desde', '')
        s = re.sub(r'^.*(?:import Minimo|const minimo =|<Minimo />).*\n', '', s, flags=re.M)
        s = s.replace(', muestra, minimo)', ', muestra)').replace('lleva(destino ? textoKilos(minimo) : undefined)', 'lleva()')
        s = s.replace("import { kilosDe, textoKilos } from '../../modulos/carrito';", '').replace('textoKilos(kilosDe(lineas))', "((carga.kilosSecos + carga.kilosCongelados).toLocaleString('es-CO') + ' kg')")
        s = s.replace("import { delFrio, delViaje } from '../../data/textos';", "const delViaje = { porTierra: 'Por río y carretera', enAvion: 'En avión' };")
        s = s.replace('{delFrio.sinCamino}', 'No hay una ruta disponible para esta carga.')
    (destino / archivo).write_text(s, encoding='utf8')
