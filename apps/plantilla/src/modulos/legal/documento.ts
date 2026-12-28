// El texto de una política, sacado de su página publicada. Lo usan el Worker (que guarda el texto exacto de la versión
// que cada persona aceptó), la construcción (que avisa si una política cambió sin cambiar su fecha) y npm run fechar.
// No usa nada de Astro, del navegador ni de Cloudflare: corre igual en los tres lados.

/** De la página publicada a solo texto. El documento va entre data-documento y <!--fin-documento-->. */
export function leerDocumento(html: string): { version: string; texto: string } | null {
  const inicio = html.search(/<[a-z]+[^>]*data-documento="/);
  const fin = html.indexOf('<!--fin-documento-->');
  if (inicio < 0 || fin < 0) return null;
  const version = html.slice(inicio).match(/data-version="([^"]+)"/)?.[1] ?? 'sin versión';
  const texto = html
    .slice(inicio, fin)
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<\/(p|li|h\d|dt|dd|tr)>/g, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
  return { version, texto };
}

/** El texto sin la línea «Versión vigente desde…»: lo que se compara para saber si la política cambió. */
export const sinLaVersion = (texto: string) => texto.replace(/^Versión vigente desde[^\n]*\n?/, '');
