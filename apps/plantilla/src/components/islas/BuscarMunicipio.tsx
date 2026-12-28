import { useEffect, useId, useRef, useState } from 'react';
import { buscarPorNombre, type Municipio } from '../../modulos/envios';
import { cargarMunicipios } from '../../modulos/envios/navegador';

interface Props {
  etiqueta: string;
  valor: Municipio | null;
  alElegir: (m: Municipio | null) => void;
  error?: string;
  ayuda?: string;
  claro?: boolean; // sobre un fondo de color, el campo va blanco
}

const nombreCompleto = (m: Municipio) => `${m.nombre}, ${m.departamento}`;

/** Campo para escribir el municipio. Sugiere mientras escribes, sin tildes ni mayúsculas. */
export default function BuscarMunicipio({ etiqueta, valor, alElegir, error, ayuda, claro }: Props) {
  const id = useId();
  const [texto, setTexto] = useState(valor ? nombreCompleto(valor) : '');
  const [lista, setLista] = useState<Municipio[] | null>(null);
  const [estado, setEstado] = useState<'quieto' | 'cargando' | 'fallo'>('quieto');
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(0);
  const campo = useRef<HTMLInputElement>(null);

  // Si el municipio llega de otra parte (lo que recordaba el navegador), se escribe en el campo.
  useEffect(() => {
    if (valor && document.activeElement !== campo.current) setTexto(nombreCompleto(valor));
  }, [valor]);

  const traer = () => {
    if (lista || estado === 'cargando') return;
    setEstado('cargando');
    cargarMunicipios()
      .then((l) => {
        setLista(l);
        setEstado('quieto');
      })
      .catch(() => setEstado('fallo'));
  };

  const sugeridos = lista && texto.trim().length >= 2 && (!valor || texto !== nombreCompleto(valor)) ? buscarPorNombre(lista, texto, 6) : [];
  const verLista = abierta && sugeridos.length > 0;

  const elegir = (m: Municipio) => {
    setTexto(nombreCompleto(m));
    setAbierta(false);
    alElegir(m);
  };

  const nota = error ?? (estado === 'fallo' ? 'No pudimos traer la lista de municipios. Revisa tu conexión y vuelve a tocar el campo.' : ayuda);

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {etiqueta}
      </label>
      <input
        ref={campo}
        id={id}
        className={claro ? 'campo-texto !bg-white' : 'campo-texto'}
        value={texto}
        placeholder="Escribe tu municipio"
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={verLista}
        aria-controls={id + 'l'}
        aria-activedescendant={verLista ? `${id}o${activa}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={nota ? id + 'n' : undefined}
        onFocus={traer}
        onChange={(e) => {
          setTexto(e.target.value);
          setAbierta(true);
          setActiva(0);
          if (valor) alElegir(null);
        }}
        onBlur={() => setTimeout(() => setAbierta(false), 120)}
        onKeyDown={(e) => {
          if (!verLista) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiva((a) => (a + 1) % sugeridos.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiva((a) => (a - 1 + sugeridos.length) % sugeridos.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            elegir(sugeridos[activa]);
          } else if (e.key === 'Escape') {
            setAbierta(false);
          }
        }}
      />
      {estado === 'cargando' && texto.trim().length >= 2 && <p className="text-chico">Buscando…</p>}
      <ul
        id={id + 'l'}
        role="listbox"
        aria-label="Municipios"
        hidden={!verLista}
        className="absolute inset-x-0 top-full z-20 mt-1 flex flex-col bg-card text-card-foreground shadow-[0_12px_32px_var(--sombra)]"
      >
        {sugeridos.map((m, i) => (
          <li
            key={m.codigo}
            id={`${id}o${i}`}
            role="option"
            aria-selected={i === activa}
            className="cursor-pointer px-4 py-3 leading-tight aria-selected:bg-foreground aria-selected:text-background"
            onMouseDown={(e) => {
              e.preventDefault(); // que el campo no pierda el foco antes de elegir
              elegir(m);
            }}
            onMouseEnter={() => setActiva(i)}
          >
            <span className="font-semibold">{m.nombre}</span>, {m.departamento}
          </li>
        ))}
      </ul>
      {nota && (
        <p id={id + 'n'} className={error ? 'text-chico font-semibold text-destructive' : 'text-chico'}>
          {nota}
        </p>
      )}
    </div>
  );
}
