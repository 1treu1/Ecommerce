// Lee wrangler.jsonc: JSON con comentarios y comas al final. Lo usan la prueba de los nombres (R32) y el generador.

/** @param {string} texto @returns {any} */
export function leerJsonc(texto) {
  let salida = '';
  let enTexto = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enTexto) {
      salida += c;
      if (c === '\\') salida += texto[++i];
      else if (c === '"') enTexto = false;
    } else if (c === '"') {
      enTexto = true;
      salida += c;
    } else if (c === '/' && texto[i + 1] === '/') {
      while (i + 1 < texto.length && texto[i + 1] !== '\n') i++;
    } else if (c === '/' && texto[i + 1] === '*') {
      i = texto.indexOf('*/', i + 2) + 1;
    } else salida += c;
  }
  return JSON.parse(salida.replace(/,(\s*[}\]])/g, '$1'));
}
