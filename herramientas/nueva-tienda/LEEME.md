# El generador de tiendas

`npm run nueva-tienda` arma una tienda nueva desde `apps/plantilla`, en una carpeta al lado de Ecommerce, con su propio git. La deja en prueba: completa, pero fuera de Google y sin que los pedidos lleguen a WhatsApp. Lo que hace, paso a paso, está en la sección 6 de [la spec](../../specs/003-plantilla/spec.md).

```
npm run nueva-tienda                               pregunta los datos en la pantalla
npm run nueva-tienda -- --datos tienda.json        los lee de un archivo (abajo está su forma)
npm run nueva-tienda -- --destino ../mi-tienda     sigue donde iba, si algo se cortó
npm run comparar -- ../mi-tienda                   en qué archivos del núcleo difiere de la plantilla
npm test                                           las pruebas del generador
```

Las demás opciones (`--commit`, `--cloudflare`, `--hasta`…) están al comienzo de [`index.mjs`](index.mjs).

## El archivo de datos

Es un JSON con lo que se sabe de la tienda. **Lo que no se sabe no se escribe:** queda «por confirmar», sale en «Qué falta» y la tienda se arma igual, en prueba. Nada se inventa: ni el NIT, ni un permiso, ni una foto.

Un ejemplo completo, inventado, está en [`pruebas/organizadores.json`](pruebas/organizadores.json).

### La tienda

| Campo | Qué es | Si no está |
|---|---|---|
| `nombre` | El nombre de la tienda | Error |
| `slug` | El nombre corto para las direcciones y para Cloudflare: minúsculas, sin tildes, con guiones. No se cambia después | Sale del nombre |
| `descripcion` | Una frase para Google, de 155 letras como mucho | Falta |
| `buscadores` | `{ marca, tituloInicio }`. El título del inicio, mejor con lo que la gente busca: «Nombre: qué vende en dónde» | El nombre |
| `origen` | De qué municipio salen los pedidos: `"Bogotá"`, `"La Unión, Nariño"`, el código DIVIPOLA `"11001"` o `{ "codigo": "11001", "nombre": "Bogotá" }` | Error |
| `whatsapp` | El celular que recibe los pedidos: `"300 123 4567"` | Falta: frena «vendiendo» |
| `instagram` | La cuenta, con o sin `@` | No sale |
| `dominio` | `"https://mitienda.com"`, sin barra al final | Vive en la dirección gratis de Cloudflare |

### Quién vende

`vendedor`: `{ tipo, nombre, nit, direccion, ciudad, correo, notificaciones }`.

- `tipo`: `"persona"`, `"sociedad"` (S. A. S., Ltda.) o `"sin-animo-de-lucro"` (asociación, fundación, cooperativa). Si no se sabe, no se escribe.
- `nit`: con el dígito de verificación, `"900123456-7"`. Una persona puede poner su cédula.
- `notificaciones`: `"las-mismas"`, o `{ "direccion": "…", "correo": "…" }` si las notificaciones judiciales van a otro lado.

`datosPersonales`: `{ responsable, correo }`, quién atiende lo de los datos personales y en qué correo.

`pagos`: `{ formas, medios }`. `formas` es `["contra-entrega"]`, `["acordado"]` (se acuerda por WhatsApp) o las dos. `medios`, lo que recibe: `["efectivo", "Nequi"]`.

### Los envíos

La forma corta sirve para la mayoría:

```json
"envios": {
  "recoger": true,
  "domicilio": { "empresa": "Domicilio", "detalle": "Dentro de Bogotá", "precio": 8000, "dias": [1, 1] },
  "nacional": { "empresa": "Servientrega", "precio": 15000, "kilos": 1, "kiloExtra": 3000, "dias": [3, 5] }
}
```

- `recoger`: en el municipio de origen, sin costo. `true` o `{ "detalle": "…" }`.
- `domicilio`: dentro del municipio de origen.
- `nacional`: al resto del país. Si cobra algo, el precio sale como aproximado (`"estimada": false` para quitarlo).
- Tiene que haber algo que salga del municipio: la tienda se prueba con un pedido a otra ciudad.

Para zonas por departamento, aeropuertos o varias empresas, se escriben `zonas` y `servicios` completos, con la forma de `src/data/envios.ts` de la plantilla.

Si algo va congelado, `frio`: `{ capacidadKg, precioTermo, taraKg, horas }` (cuánto cabe en un termo, cuánto cuesta, cuánto pesa vacío y cuántas horas aguanta).

### Los productos

`productos`: una lista. Cada uno:

| Campo | Qué es |
|---|---|
| `id` | El nombre del archivo y de la dirección: `especiero`. Si no está, sale del nombre |
| `nombre`, `resumen` | Cómo se llama y una o dos frases de qué es |
| `descripcion` | Para Google, de 110 a 160 letras. Opcional |
| `presentaciones` | `[{ "contenido": 500, "unidad": "g", "precio": 25000, "peso": 550 }]`. `unidad` es `g`, `ml` o `unidad`; `nombre` sirve para tallas («Talla M»). El precio va en pesos sin puntos y el peso en gramos, con el empaque |
| `conservacion` | `"seco"`, `"congelado"` o `"alcohol"`. Si no está, queda «seco» y lo avisa |
| `permiso` | `"no-necesita"`, `"por-confirmar"` o el `id` de un permiso de `permisos`. Si no está, queda «por confirmar». Suelen necesitarlo la comida, las bebidas, los cosméticos, el aseo y los medicamentos (INVIMA), y algunos del campo (ICA) |
| `ventaSinPermiso` | `{ "decidio": "quién", "fecha": "2026-12-17" }`: se vende sin el permiso porque alguien lo decidió. Sale de Google |
| `retracto` | Si no tiene derecho de retracto: `"perecedero"`, `"a-la-medida"` o `"uso-personal"`. Lo congelado ya es perecedero |
| `soloMayores` | `true` si solo lo pueden pedir mayores de 18. Lo de alcohol ya lo es |
| `fotos` | `[{ "archivo": "fotos/especiero.jpg", "alt": "qué se ve", "pie": "opcional", "de": "quién la tomó", "licencia": "con qué permiso" }]`. La ruta va desde el archivo de datos. `de` y `licencia` no salen en la página: van a `documentos/imagenes.md`. Sin fotos, sale un recuadro con el nombre |
| `ficha` | Datos sueltos para la tabla del producto: `{ "Alto": "22 cm" }` |
| `texto` | El texto largo de la página del producto |
| `seccion`, `orden`, `fondo`, `marca`, `codigoDeBarras`, `disponible` | Opcionales |

### Lo demás

- `permisos`: `[{ id, entidad, numero, titular, vence, cubre, respaldo }]`. `vence` es una fecha o `null`; `cubre`, por producto, `"todo"` o las presentaciones: `{ "pulpa": ["500 g", "1 kg"] }`; `respaldo`, el documento o quién lo confirmó y qué día.
- `fuentes`: `[{ dato, valor, origen, fecha }]`, de dónde salió cada dato. Van al expediente y a los documentos.
- `nosotros`: `{ titulo, resumen, parrafos: [{ texto, fuente }] }`. Sin párrafos con su fuente, la página «Nosotros» queda apagada.
- `modulos`: para cambiar cómo nacen los interruptores: `{ inventario, medicion, fotosDesdeElPanel, promociones, nosotros, anuncios }`. Nacen con la medición y las fotos desde el panel encendidas, y lo demás apagado.
- `inventario`, `medicion`, `impuestos`, `revisionLegal`, `marca`, `creditos`: con la forma de `src/negocio.ts` y `src/data/` de la plantilla. Si no están, nacen vacíos o con el diseño neutro.

La tienda siempre nace en `prueba`. Pasa a `vendiendo` y a `abierta` cambiando `estado` en su `src/negocio.ts`, cuando tenga lo que le falta.

## Los archivos

| Archivo | Qué hace |
|---|---|
| `index.mjs` | Los pasos, en orden, y `.nueva-tienda.json` con los que ya se hicieron |
| `preguntas.mjs` | Las preguntas en la pantalla |
| `datos.mjs` | Del archivo de datos a la ficha, y su revisión con el esquema de la plantilla |
| `ficha.mjs` | Escribe `negocio.ts`, `data/`, los productos y `wrangler.jsonc` |
| `documentos.mjs` | Llena los modelos de `modelos/`: README, matriz legal, manual de datos, imágenes, «Nosotros» y Google |
| `cuestionario.mjs` | Lo que el dueño tiene que dar |
| `cloudflare.mjs` | Llama a Wrangler. Es lo único que sale a internet, y solo después de tu «sí» |
| `comparar.mjs` | En qué archivos del núcleo difiere una tienda de la plantilla |
| `pruebas/` | Las pruebas, con un Wrangler de mentira: no tocan internet |
