// La marca de la tienda de muestra: sus colores, sus letras y el espacio a los lados. Es neutra a propósito:
// cada tienda pone la suya en src/data/marca.ts. Los nombres de los colores son los de shadcn/ui.
import type { Marca } from '../../src/modulos/ficha';

export const marca: Marca = {
  colores: {
    background: '#f6f6f4', // el fondo de la página
    foreground: '#1f2421', // el texto
    card: '#ffffff', // las tarjetas y los cuadros
    'card-foreground': '#1f2421',
    primary: '#1d5c4f', // los botones, los enlaces y lo que se elige
    'primary-foreground': '#ffffff',
    secondary: '#e4e7e1', // los fondos suaves y el fondo de las fotos
    'secondary-foreground': '#1f2421',
    muted: '#eceee9', // lo apagado: notas, campos sin elegir
    'muted-foreground': '#565e57',
    accent: '#f2c14e', // lo que llama la atención: avisos, «quedan pocas»
    'accent-foreground': '#1f2421',
    destructive: '#b3261e', // los errores
    ring: '#1d5c4f', // el borde del foco del teclado
  },
  letras: {
    titulo: { nombre: 'Bricolage Grotesque', pesos: [700], respaldo: ['system-ui', 'sans-serif'] },
    texto: { nombre: 'Figtree', pesos: ['400 700'], respaldo: ['system-ui', 'sans-serif'] },
  },
  margen: 'clamp(1rem, 2.2vw, 2rem)',
};
