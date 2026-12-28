// Lo que comparten las partes de la pestaña «Inventario».
import { dia } from '../api';

interface Lote {
  lote: string | null;
  vence: string | null;
  cantidad: number;
}
export interface Presentacion {
  slug: string;
  nombre: string;
  etiqueta: string;
  controlada: boolean;
  activa: boolean;
  umbral: number | null;
  existencias: number;
  reservado: number;
  disponible: number;
  estado: 'sin-control' | 'bien' | 'bajo' | 'agotado' | 'negativo';
  lotes: Lote[];
  costo: number | null;
  valor: number | null;
}

/** Guarda algo, recarga y dice si salió bien (para limpiar el formulario). */
export type Hacer = <T>(ruta: string, cuerpo: unknown, listo: (r: T) => string) => Promise<boolean>;

export const clave = (p: { slug: string; etiqueta: string }) => `${p.slug}|${p.etiqueta}`;
export const separar = (k: string) => {
  const [slug, etiqueta] = k.split('|');
  return { slug, etiqueta };
};
export const numero = (s: string) => Number(s.replace(/[^\d-]/g, ''));
export const textoLote = (l: Lote) => `${l.lote ?? 'Sin lote'}: ${l.cantidad}${l.vence ? ` · vence ${dia(l.vence)}` : ''}`;

/** Elegir una presentación de la tienda. */
export function ElegirPresentacion({ lista, valor, alCambiar, id }: { lista: Presentacion[]; valor: string; alCambiar: (v: string) => void; id: string }) {
  return (
    <select id={id} value={valor} onChange={(e) => alCambiar(e.target.value)} required>
      <option value="">Elige…</option>
      {lista.map((p) => (
        <option key={clave(p)} value={clave(p)}>
          {p.nombre}, {p.etiqueta}
        </option>
      ))}
    </select>
  );
}
