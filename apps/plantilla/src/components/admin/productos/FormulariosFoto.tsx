// Subir una foto nueva o corregir los datos de una que ya está.
import { useEffect, useState } from 'react';
import { delPanel } from '../../../data/textos';
import { pedir, textoError } from '../api';
import { achicar } from './achicar';

export interface Foto {
  id: string;
  alt: string;
  pie?: string | null;
  src: string;
  miniatura: string;
  dibujo?: boolean;
  deArchivo: boolean;
  origen?: string;
  permiso?: string;
  permisoNombre?: string;
}

const MAXIMO_ARCHIVO = 30 * 1024 * 1024;

function CamposFoto({
  valores,
  cambiar,
  permisos,
}: {
  valores: { alt: string; pie: string; origen: string; permiso: string };
  cambiar: (k: string, v: string) => void;
  permisos: Record<string, string>;
}) {
  return (
    <>
      <label>
        <span>Qué se ve en la foto (para quien no la ve)</span>
        <input value={valores.alt} onChange={(e) => cambiar('alt', e.target.value)} required minLength={5} maxLength={200} placeholder={delPanel.fotoAlt} />
      </label>
      <label>
        <span>Quién la tomó o de dónde salió</span>
        <input
          value={valores.origen}
          onChange={(e) => cambiar('origen', e.target.value)}
          required
          minLength={3}
          maxLength={200}
          placeholder={delPanel.fotoOrigen}
        />
      </label>
      <fieldset className="roles">
        <legend>Con qué permiso se usa</legend>
        {Object.entries(permisos).map(([k, v]) => (
          <label key={k} className="en-linea">
            <input type="radio" name="permiso" value={k} checked={valores.permiso === k} onChange={() => cambiar('permiso', k)} required /> {v}
          </label>
        ))}
      </fieldset>
      <label>
        <span>Pie de foto {valores.permiso === 'abierta' ? '(obligatorio: autor y licencia)' : '(opcional)'}</span>
        <input
          value={valores.pie}
          onChange={(e) => cambiar('pie', e.target.value)}
          maxLength={200}
          required={valores.permiso === 'abierta'}
          placeholder={delPanel.fotoPie}
        />
      </label>
    </>
  );
}

export function SubirFoto({
  slug,
  nombre,
  permisos,
  alListo,
}: {
  slug: string;
  nombre: string;
  permisos: Record<string, string>;
  alListo: (texto: string) => void;
}) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState('');
  const [v, setV] = useState({ alt: '', pie: '', origen: '', permiso: Object.keys(permisos)[0] });
  const [derecho, setDerecho] = useState(false);
  const [msg, setMsg] = useState<{ tipo: 'error' | 'enviando'; texto: string } | null>(null);

  useEffect(
    () => () => {
      if (vista) URL.revokeObjectURL(vista);
    },
    [vista],
  );

  return (
    <form
      className="formulario-panel subir-foto"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!archivo) return setMsg({ tipo: 'error', texto: 'Elige la foto.' });
        if (!derecho) return setMsg({ tipo: 'error', texto: 'Confirma que la tienda tiene derecho a usar la foto.' });
        setMsg({ tipo: 'enviando', texto: 'Achicando la foto…' });
        try {
          const r = await achicar(archivo);
          const f = new FormData();
          for (const [w, blob] of r.archivos) f.append(`foto-${w}`, blob, `foto-${w}.${r.tipo === 'image/jpeg' ? 'jpg' : 'webp'}`);
          Object.entries({ ...v, ancho: String(r.ancho), alto: String(r.alto), derecho: '1' }).forEach(([k, x]) => f.append(k, x));
          setMsg({ tipo: 'enviando', texto: 'Subiendo…' });
          const res = await fetch(`/admin/api/fotos/${slug}`, { method: 'POST', body: f });
          if (res.status === 401) return location.reload();
          const j = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(j.error ?? `Error ${res.status}`);
          alListo('Foto subida. Quedó de última; muévela si quieres. La ficha la muestra en menos de un minuto.');
        } catch (er) {
          setMsg({ tipo: 'error', texto: textoError(er) });
        }
      }}
    >
      <h4>Nueva foto para {nombre}</h4>
      <label>
        <span>La foto (JPG, PNG o WebP, hasta 30 MB)</span>
        <input
          type="file"
          accept="image/*"
          required
          onChange={(e) => {
            const a = e.target.files?.[0] ?? null;
            if (a && a.size > MAXIMO_ARCHIVO) {
              setMsg({ tipo: 'error', texto: 'Esa foto pesa más de 30 MB.' });
              e.target.value = '';
              return;
            }
            setArchivo(a);
            setVista(a ? URL.createObjectURL(a) : '');
          }}
        />
      </label>
      {vista && <img src={vista} alt="Vista previa de la foto elegida" className="vista-foto" />}
      <CamposFoto valores={v} cambiar={(k, x) => setV((y) => ({ ...y, [k]: x }))} permisos={permisos} />
      <label className="en-linea">
        <input type="checkbox" checked={derecho} onChange={(e) => setDerecho(e.target.checked)} required />
        <span>{delPanel.fotoDerecho}</span>
      </label>
      <div className="acciones">
        <button type="submit" className="boton-guardar" disabled={msg?.tipo === 'enviando'}>
          Subir la foto
        </button>
        <p className={`estado${msg?.tipo === 'error' ? ' mal' : ''}`} role="status" aria-live="polite">
          {msg?.texto}
        </p>
      </div>
    </form>
  );
}

export function EditarFoto({ slug, foto, permisos, alListo }: { slug: string; foto: Foto; permisos: Record<string, string>; alListo: () => void }) {
  const [v, setV] = useState({ alt: foto.alt, pie: foto.pie ?? '', origen: foto.origen ?? '', permiso: foto.permiso ?? Object.keys(permisos)[0] });
  const [error, setError] = useState('');
  return (
    <form
      className="formulario-panel editar-foto"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await pedir(`/admin/api/fotos/${slug}/${foto.id.replace(/^subida-/, '')}`, { metodo: 'PATCH', cuerpo: v });
          alListo();
        } catch (er) {
          setError(textoError(er));
        }
      }}
    >
      <CamposFoto valores={v} cambiar={(k, x) => setV((y) => ({ ...y, [k]: x }))} permisos={permisos} />
      <div className="acciones">
        <button type="submit" className="boton-guardar">
          Guardar
        </button>
        <p className="estado mal" role="status">
          {error}
        </p>
      </div>
    </form>
  );
}
