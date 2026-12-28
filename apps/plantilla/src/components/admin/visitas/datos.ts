// Lo que llega de /admin/api/resumen y cómo se nombra cada cosa en el panel.
import type { Ciudad } from './MapaVisitas';

export interface Conteo {
  nombre: string;
  sesiones: number;
}
export interface Resumen {
  dias: number;
  desde: string;
  generado: number;
  totales: { vistas: number; sesiones: number; visitantes: number; duracion: number | null; scroll: number | null };
  porDia: { dia: string; vistas: number; visitantes: number }[];
  horas: { hora: number; vistas: number }[];
  ciudades: Ciudad[];
  paises: { pais: string; vistas: number }[];
  paginas: { ruta: string; vistas: number; duracion: number | null; scroll: number | null }[];
  fuentes: { fuente: string; sesiones: number }[];
  campanas: { campana: string; medio: string; sesiones: number }[];
  dispositivos: Conteo[];
  navegadores: Conteo[];
  sistemas: Conteo[];
  idiomas: Conteo[];
  clics: { etiqueta: string; veces: number }[];
  embudo: { sesiones: number; producto: number; carrito: number; pedido: number; whatsapp: number };
  ultimas: {
    t: number;
    ruta: string;
    ciudad: string | null;
    region: string | null;
    pais: string | null;
    dispositivo: string;
    navegador: string;
    duracion: number | null;
    scroll: number | null;
  }[];
}

export const DISPOSITIVOS: Record<string, string> = { movil: 'Celular', tableta: 'Tableta', escritorio: 'Computador' };
const paises = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['es'], { type: 'region' }) : null;
export const pais = (c: string | null) => {
  if (!c || c === '?' || c === 'XX' || c === 'T1') return 'Sin dato';
  try {
    return paises?.of(c) ?? c;
  } catch {
    return c;
  }
};

/** El nombre de cada página, para leer la lista sin adivinar rutas. */
export function pagina(ruta: string) {
  if (ruta === '/') return 'Inicio';
  if (ruta === '/pedido/') return 'Hacer el pedido';
  if (ruta === '/reclamos/') return 'Reclamos';
  const producto = ruta.match(/^\/producto\/([^/]+)\/$/);
  if (producto) return `Producto: ${producto[1]}`;
  const politica = ruta.match(/^\/politicas\/([^/]+)\/$/);
  if (politica) return `Política: ${politica[1]}`;
  return ruta;
}

export const diaCorto = (dia: string) => new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fechaHora = (t: number) =>
  new Date(t).toLocaleString('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
