// Cómo habla el panel con /admin/api: si la sesión venció, recarga (sale la entrada); si hay error, lo lanza
// con el texto que mandó el Worker para mostrarlo tal cual.
import type { Permiso } from '../../modulos/equipo';

export interface Yo {
  id: string;
  nombre: string;
  correo: string;
  rol: string;
  rolNombre: string;
  permisos: Permiso[];
}

export async function pedir<T = unknown>(url: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  const r = await fetch(url, {
    method: opciones.metodo ?? 'GET',
    cache: 'no-store',
    headers: opciones.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
  });
  if (r.status === 401) {
    location.reload();
    throw new Error('La sesión venció.');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
  return j as T;
}

export const textoError = (e: unknown) => String((e as Error)?.message ?? e);

export const cuando = (t: number) =>
  new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }).format(new Date(t));

export const dia = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('es-CO', { dateStyle: 'medium', timeZone: 'UTC' });

/** "3001234567" → "300 123 4567" */
export const celularLegible = (c: string | null) => (c ? c.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3') : '');

/** Enlace para escribirle a un cliente por WhatsApp desde el panel (abre la app del equipo). */
export const whatsappA = (celular: string, texto: string) => `https://wa.me/57${celular}?text=${encodeURIComponent(texto)}`;
