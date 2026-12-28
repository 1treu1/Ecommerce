---
name: nueva-tienda
description: Arma una tienda en línea nueva desde la plantilla de Ecommerce (apps/plantilla) con npm run nueva-tienda, la deja en prueba y la lleva a vender. Úsala cuando pidan crear, armar o montar una tienda nueva, publicar una tienda de un cliente, o comparar una tienda con la plantilla.
---

# Armar una tienda nueva

La plantilla ya trae el servidor, el panel, los pedidos, las cuentas, las PQR, las políticas y la limpieza. Una tienda nueva solo pone su ficha (datos, productos, envíos) y su diseño. **Si la tienda no pide algo nuevo, no se escribe nada del servidor.**

## Los pasos

1. **Los datos.** Pregunta lo que falte, o arma el archivo de datos con la forma de `herramientas/nueva-tienda/LEEME.md`. Lo que no se sabe no se escribe: queda «por confirmar». Nada inventado: ni el NIT, ni un permiso, ni una foto, ni testimonios, ni beneficios para la salud. Si un producto suele necesitar permiso (comida, bebidas, cosméticos, aseo, medicamentos, algo del campo), pregúntalo; no lo decidas.
2. **Armarla en el computador.** Desde Ecommerce:

   ```
   npm run nueva-tienda -- --datos <archivo.json> --sin-cloudflare
   ```

   Queda en `../<slug>`, con su git, sus documentos, su `CLAUDE.md` y las pruebas en verde. Si algo se corta, se vuelve a correr con `--destino ../<slug>` y sigue donde iba. Muestra al usuario los errores, los avisos y «Qué falta» tal como salen.
3. **El cuestionario.** `../<slug>/documentos/cuestionario.md` es lo que el dueño tiene que dar. Entrégaselo al usuario; cada respuesta va a la ficha con su fuente.
4. **El diseño.** Desde aquí se trabaja en la carpeta de la tienda, siguiendo su `CLAUDE.md`: los pasos, dónde va cada cosa, las reglas de la primera versión y las trampas. Al terminar, `npm run comparar -- ../<slug>` (desde Ecommerce) debe decir que el núcleo es igual al de la plantilla.
5. **Cloudflare, solo si el usuario dice que sí.**

   ```
   npm run nueva-tienda -- --destino ../<slug> --cloudflare
   ```

   Antes de crear algo muestra la cuenta y los nombres (`<slug>`, `<slug>-datos`, `<slug>-fotos`) y pregunta. Lleva esa pregunta al usuario tal cual: **no uses `--si-a-cloudflare` sin que él haya visto la cuenta y los nombres y dicho que sí.** Los secretos no se muestran; la clave de arranque queda en `apps/<slug>/CLAVE-ADMIN.txt`, que no se lee ni se imprime. La tienda queda en prueba: fuera de Google y sin pedidos a WhatsApp.
6. **La cuenta del Dueño la crea el dueño,** en `/admin/`, con la clave de arranque. La IA no la crea.
7. **Vender y abrir.** Con lo que falta resuelto, el estado pasa a `vendiendo` y luego a `abierta` en `src/negocio.ts`, y se publica con `npm run publicar`. Cada publicación, solo cuando el usuario la pida. Para abrirla a Google: `documentos/guia-google.md`.

## Lo que no se hace

- No publicar ni hacer commits sin que el usuario lo pida.
- No tocar un Worker, una base o un depósito que ya existan: si el generador dice que un nombre está ocupado, se le pregunta al usuario.
- No leer ni imprimir `.dev.vars` ni `CLAVE-ADMIN.txt`.
- Nadie reconocible sale en una foto sin su permiso firmado. Una foto de archivo nunca se presenta como producto del cliente.
- Los textos legales son un punto de partida, no asesoría jurídica: un abogado los lee antes de vender.

## Si algo falla

- **Un límite del plan gratis** (tareas programadas, bases, Workers): el generador dice cuál. En una cuenta de Cloudflare caben 5 tiendas; lo mejor es una cuenta por dueño.
- **La cuenta no tiene R2:** activarlo en el panel de Cloudflare, o apagar `fotosDesdeElPanel` en `src/negocio.ts`, y volver a correr.
- **Un cambio en el núcleo:** si sirve para todas las tiendas, se hace en `apps/plantilla` con su prueba y se lleva con `npm run comparar`.

Las pruebas del generador: `npm test` en Ecommerce. No tocan internet: usan un Wrangler de mentira.
