# Ensayos del 17 y 27 de diciembre de 2026

## Orden en Casa

La [demo](https://orden-en-casa.luisherneymedinajimenez.workers.dev) usa el Worker orden-en-casa, D1 orden-en-casa-datos y R2 orden-en-casa-fotos. La carpeta local es .ensayos/orden. Conservar el estado del generador y la clave inicial fuera de Git. Los productos y el vendedor son ficticios.

## Criterios de la sección 10

| Criterio | Evidencia y alcance |
|---|---|
| Tiempo | 130,9 s de generación local y 83,4 s en Cloudflare. Se reutilizaron las dependencias de la plantilla. Los tiempos no incluyen la personalización ni la revisión manual. |
| Núcleo | El comparador confirmó igualdad en ambas copias iniciales antes de configurar Cloudflare y de adaptar la portada del río. El ensayo de Camucamu añade componentes, un script y GSAP. No hay medición fiable de tokens. |
| Organizadores | Contra entrega, inventario apagado. Pasaron 531 pruebas comunes y 7 específicas, incluido el pedido en Bogotá. Una prueba común omitida. Ninguna coincidencia visible del análisis de palabras. Quedan 31 coincidencias de vocabulario genérico en seis archivos JS, por ejemplo edad y frío. |
| Camucamu | Comparación parcial detallada abajo. |
| Estados | Se verificaron franja, noindex y mapa en tres construcciones aisladas de Orden en Casa con datos sintéticos. Las tres pruebas locales del servidor verifican las marcas de pedido y PQR para prueba, vendiendo y abierta. En vivo solo se probó el estado de prueba. |
| Pedido y políticas | El pedido en vivo guardó términos y datos sellados. Sin comprobar en vivo plazos de PQR, limpieza programada ni archivo histórico. |
| Permisos | Panel sin sesión rechazado en vivo. Pruebas locales del núcleo en ambas copias. No se crearon cuentas reales. |
| Módulos | La suite incluye todo-apagado. El ensayo publicado habilita fotos y medición propia. |
| Inventario | Cubierto por la suite local. Está apagado en la demo. |
| Arquitectura | Incluida en la suite local. |
| Diseño | 42 capturas de la primera publicación en .ensayos/capturas, 14 páginas públicas a 360, 768 y 1440 px, sin desbordes. |
| Cookies | Segunda visita con Edge sin cookies. Se comprobó el carrito. Los 404 restantes son Nosotros desactivado y seguimiento de un número inexistente. |
| Lighthouse | Portada móvil inicial 76 y 92 en rendimiento, 100 y 100 en accesibilidad. Se estaban tomando capturas en paralelo. El 27 de diciembre, en dos ejecuciones consecutivas sin capturas, la portada pública obtuvo 99 y 100 en rendimiento y 100 en accesibilidad en ambas. |
| Fuentes | Datos ficticios declarados en organizadores.json. Las ilustraciones son SVG creados para el ensayo. No utilizar la ficha para vender. |

## Diferencias con camucamu

La generación local duró 101,8 s. Pasaron 531 pruebas comunes y 8 específicas, con una prueba común omitida. La comparación SHA-256 de la referencia local de D:/ensayo-plantilla/camucamu-original y el ensayo figura en [camucamu-dist.csv](camucamu-dist.csv). Hay 64 archivos idénticos, 23 modificados, 98 exclusivos del original y 67 exclusivos del ensayo. De los 98 exclusivos por ruta, 47 reaparecen en la copia con otro nombre y el mismo SHA-256. El CSV clasifica las diferencias por tipo y ruta. Esta clasificación no prueba que cada cambio sea únicamente visual.

- La ficha se reconstruyó con los datos del ensayo previo. Se recuperaron la escena del río, las paradas, las fotos y los videos. El mapa es estático y la portada muestra tarifas por zona. El cálculo por municipio está en el carrito. Encabezado, pie y páginas interiores mantienen el diseño de la plantilla. La equivalencia visual es parcial.
- La imagen para compartir pasa de JPG a PNG y el icono se genera desde la marca. Los recursos compilados se identifican por su contenido y cambian al modificar los componentes.
- La copia permanece en prueba. El estado afecta a las páginas, los catálogos y los buscadores. No se generaron los dos mapas del sitio.
- La plantilla elimina el mínimo de pedido por decisión A3. Se compararon 14 grabaciones con la suite común usando la ficha de muestra. Coinciden los 933 métodos, rutas y estados HTTP de referencia. Hay dos solicitudes adicionales sin inventario. Los cuerpos y datos almacenados difieren, por lo que la coincidencia de estados no demuestra equivalencia completa. Ver [desglose](servidor.csv).


## Repetición local

Usar Node 24. El 27 de diciembre pasaron 82 pruebas del generador y 534 del núcleo. La prueba de pantallas pasó por separado en Edge con 78 pasos registrados en .ensayos/pantallas-final, incluidos pedidos, fotos, inventario, roles y seguimiento. Se usaron los archivos locales de la tienda de muestra y servicios simulados. La ficha real de Camucamu frenó correctamente el paso a venta por faltar el tipo de vendedor. No se modificó ninguna tienda publicada.

Con las copias de ensayo ya generadas en .ensayos/orden y .ensayos/camu, ejecutar desde Ecommerce. GSAP se instala solo en el ensayo para la animación original. La referencia contiene camucamu-original/apps/camucamu y antes. La variable GRABAR debe apuntar a .ensayos/grabaciones mediante una ruta absoluta al correr las pruebas del núcleo para generar las trazas.

```powershell
npm.cmd install --prefix .ensayos/camu gsap@3.15.1 --ignore-scripts
python specs/003-plantilla/ensayo/camucamu.py D:/ensayo-plantilla/camucamu-original/apps/camucamu
npm.cmd --prefix .ensayos/camu/apps/camucamu run build
npm.cmd --prefix .ensayos/camu/apps/camucamu run probar-tienda
python specs/003-plantilla/ensayo/comparar.py D:/ensayo-plantilla
node specs/003-plantilla/ensayo/estados.mjs
```
