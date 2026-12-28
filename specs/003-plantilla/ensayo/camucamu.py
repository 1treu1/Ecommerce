"""Adaptar la portada de referencia a una copia local de la plantilla."""
from pathlib import Path
from shutil import copytree, ignore_patterns
import re
import sys

original = Path(sys.argv[1]) / 'src'
destino = Path('.ensayos/camu/apps/camucamu/src')
assert (destino / 'negocio.ts').is_file()
for carpeta in ['components/rio', 'components/inicio', 'assets/dibujos', 'assets/fotos',
                'assets/fotos-asociacion', 'assets/recortes', 'assets/videos']:
    copytree(original / carpeta, destino / carpeta, dirs_exist_ok=True, ignore=ignore_patterns('*.test.ts'))
for archivo in ['pages/index.astro', 'data/paradas.ts', 'scripts/rio.ts', 'components/inicio/Parada.astro',
                'components/inicio/ElViaje.astro', 'components/inicio/Preguntas.astro']:
    s = (original / archivo).read_text(encoding='utf8')
    if 'negocio.frio' in s:
        s = s.replace("import { negocio } from '../../negocio';", "import { negocio } from '../../negocio';\nif (!negocio.frio) throw new Error('La pulpa necesita la configuración de frío');")
    s = s.replace('.data.parada', '.data.seccion').replace(' claro />', ' />')
    s = re.sub(r'import .*ldSitio.*', "import { DatosParaGoogle } from '../components/piezas';", s)
    s = re.sub(r'  <script slot="head".*\n  <script slot="head".*', '  <DatosParaGoogle slot="head" inicio />', s)
    s = re.sub(r'^.*(?:pedidoMinimo|rangoMinimo|¿Hay un pedido mínimo|import Viaje |import MapaViaje ).*\n', '', s, flags=re.M)
    s = re.sub(r'<Viaje client:visible>.*?</Viaje>', '', s, flags=re.S)
    s = s.replace('<noscript>', '<div class="overflow-x-auto">').replace('</noscript>', '</div>')
    s = s.replace('Sin JavaScript no podemos calcular tu municipio. ', '').replace('Escribe tu municipio', 'Escribe tu municipio en el carrito')
    s = s.replace('<MapaViaje client:visible mapa={mapa.src} />', '<img src={mapa.src} alt="Mapa de Colombia" width={mapa.width} height={mapa.height} />')
    (destino / archivo).write_text(s, encoding='utf8')
