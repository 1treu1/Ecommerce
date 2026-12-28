"""Desde Ecommerce, ejecutar con la ruta de la carpeta de referencia de los ensayos."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import csv
import json
import sys

base = Path(sys.argv[1])
salida = Path(__file__).parent


def inventario(raiz):
    if not (raiz / 'index.html').is_file():
        raise FileNotFoundError(raiz)
    return {p.relative_to(raiz).as_posix(): sha256(p.read_bytes()).hexdigest()
            for p in raiz.rglob('*') if p.is_file()}


a = inventario(base / 'camucamu-original/apps/camucamu/dist')
b = inventario(Path('.ensayos/camu/apps/camucamu/dist'))
conteo = Counter()


def diferencia(ruta, estado):
    if estado == 'igual':
        return ''
    for origen, otro in [(a, b), (b, a)]:
        if ruta in origen and ruta not in otro:
            for equivalente, huella in otro.items():
                if origen[ruta] == huella:
                    return 'Mismo contenido en ' + equivalente
    if ruta.startswith(('sitemap-', 'robots.', 'catalogo.xml')):
        return 'La copia de prueba excluye la indexación pública'
    if ruta.startswith(('compartir.', 'favicon.', '_astro/logo')):
        return 'Identidad generada desde la ficha en lugar de la marca original'
    if ruta.startswith(('catalogo.json', 'galerias.', 'llms.')):
        return 'Datos generados desde el catálogo reconstruido y sus rutas de recursos'
    if ruta.endswith('.html'):
        return 'Diseño adaptado, aviso de prueba y referencias de recursos compilados'
    if ruta.endswith('.js'):
        return 'Paquetes compilados con diferentes componentes y dependencias'
    return 'Recurso visual sin equivalente binario en la otra construcción'


with (salida / 'camucamu-dist.csv').open('w', newline='', encoding='utf8') as archivo:
    tabla = csv.writer(archivo, lineterminator='\n')
    tabla.writerow(['archivo', 'resultado', 'original_sha256', 'ensayo_sha256', 'clasificacion'])
    for ruta in sorted(a.keys() | b.keys()):
        estado = ('igual' if a.get(ruta) == b.get(ruta) else 'solo ensayo' if ruta not in a
                  else 'solo original' if ruta not in b else 'modificado')
        conteo[estado] += 1
        tabla.writerow([ruta, estado, a.get(ruta, ''), b.get(ruta, ''), diferencia(ruta, estado)])
print(conteo)


def leer(ruta):
    return [json.loads(linea) for linea in ruta.read_text(encoding='utf8').splitlines()]


def respuestas(filas):
    return Counter((x['metodo'], x['ruta'], x['estado']) for x in filas if 'metodo' in x)


def registros(filas):
    return Counter(json.dumps(x, sort_keys=True) for x in filas)


originales = sorted((base / 'antes').glob('*.jsonl'))
if not originales:
    raise FileNotFoundError(base / 'antes')
with (salida / 'servidor.csv').open('w', newline='', encoding='utf8') as archivo:
    tabla = csv.writer(archivo, lineterminator='\n')
    tabla.writerow(['grupo', 'registros_original', 'registros_plantilla', 'identicos',
                    'http_original', 'http_plantilla', 'mismo_metodo_ruta_estado'])
    for original in originales:
        anterior = leer(original)
        actual = leer(Path('.ensayos/grabaciones') / original.name)
        x, y = respuestas(anterior), respuestas(actual)
        tabla.writerow([original.stem, len(anterior), len(actual),
                        (registros(anterior) & registros(actual)).total(),
                        x.total(), y.total(), (x & y).total()])
