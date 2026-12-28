// La foto se achica en el navegador antes de subirla (1600, 800 y 200 px, en WebP): viaja liviana y sin los datos
// ocultos de la cámara (como la ubicación del celular).

const ANCHOS = [1600, 800, 200];

async function enBlob(lienzo: HTMLCanvasElement, tipo: string): Promise<Blob> {
  return new Promise((listo, mal) => lienzo.toBlob((b) => (b ? listo(b) : mal(new Error('No se pudo convertir la foto.'))), tipo, 0.82));
}

/** La foto en los tamaños que usa la tienda. Si el navegador no sabe hacer WebP, van en JPEG. */
export async function achicar(archivo: File) {
  const imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('El navegador no pudo abrir esa foto. Prueba con una JPG o PNG.');
  });
  // Una sola copia por tamaño real: una foto de 500 px no se agranda a 800 ni a 1600.
  const claves = ANCHOS.filter((w, i) => ANCHOS.findIndex((x) => Math.min(x, imagen.width) === Math.min(w, imagen.width)) === i);
  let tipo = 'image/webp';
  const salida: [number, Blob][] = [];
  for (const clave of claves) {
    const w = Math.min(clave, imagen.width);
    const h = Math.round((imagen.height * w) / imagen.width);
    const lienzo = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = lienzo.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagen, 0, 0, w, h);
    let blob = await enBlob(lienzo, tipo);
    if (blob.type !== tipo) {
      tipo = 'image/jpeg';
      blob = await enBlob(lienzo, tipo);
    }
    salida.push([clave, blob]);
  }
  // Si a mitad de camino hubo que pasar a JPEG, todas deben quedar iguales.
  if (salida.some(([, b]) => b.type !== tipo)) return achicarComo(imagen, claves, 'image/jpeg');
  return { archivos: salida, ancho: imagen.width, alto: imagen.height, tipo };
}

async function achicarComo(imagen: ImageBitmap, claves: number[], tipo: string) {
  const archivos: [number, Blob][] = [];
  for (const clave of claves) {
    const w = Math.min(clave, imagen.width);
    const lienzo = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((imagen.height * w) / imagen.width) });
    lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    archivos.push([clave, await enBlob(lienzo, tipo)]);
  }
  return { archivos, ancho: imagen.width, alto: imagen.height, tipo };
}
