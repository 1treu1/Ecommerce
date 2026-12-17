import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useStore } from '@nanostores/react';
import { Checkbox } from '@base-ui/react/checkbox';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Check } from 'lucide-react';
import { departamentos } from '../../data/departamentos';
import { reconciliar, subtotal, type Linea, type ProductoCatalogo } from '../../lib/carrito';
import { cop } from '../../lib/dinero';
import { $carrito } from '../../lib/estado';
import { hoyEnColombia } from '../../lib/fechas';
import { medir } from '../../lib/medir';
import {
  PAGOS, enlaceWhatsApp, mensaje, numeroDePedido, total, vacio, validar,
  type Datos, type Errores, type FormaDePago, type Pedido,
} from '../../lib/pedido';
import Lineas from './Lineas';

interface Props {
  negocio: string;
  whatsapp: string;
  envio: number;
  prueba: boolean; // en modo de prueba se muestra el mensaje, pero no se envía
}

function Campo({ nombre, error, ayuda, children }: { nombre: string; error?: string; ayuda?: string; children: (p: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId();
  const nota = error ?? ayuda;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {nombre}
      </label>
      {children({ id, ...(error && { 'aria-invalid': true as const }), ...(nota && { 'aria-describedby': id + 'n' }) })}
      {nota && (
        <p id={id + 'n'} className={error ? 'text-chico font-semibold text-destructive' : 'text-chico'}>
          {nota}
        </p>
      )}
    </div>
  );
}

function Casilla({ marcada, alCambiar, error, children }: { marcada: boolean; alCambiar: (v: boolean) => void; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className="flex items-start gap-3 py-1 leading-snug">
        <Checkbox.Root
          checked={marcada}
          onCheckedChange={alCambiar}
          aria-invalid={error ? true : undefined}
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center border-2 border-muted-foreground bg-card aria-invalid:border-destructive aria-invalid:bg-[#f6dfdc] data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground"
        >
          <Checkbox.Indicator className="flex">
            <Check size={18} strokeWidth={3} aria-hidden="true" />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <span>{children}</span>
      </label>
      {error && <p className="pl-9 text-chico font-semibold text-destructive">{error}</p>}
    </div>
  );
}

export default function HacerPedido({ negocio, whatsapp, envio, prueba }: Props) {
  const lineas = useStore($carrito);
  const [datos, setDatos] = useState<Datos>(vacio);
  const [errores, setErrores] = useState<Errores>({});
  const [avisos, setAvisos] = useState<string[]>([]);
  const [hecho, setHecho] = useState<{ texto: string; enlace: string; lineas: Linea[] } | null>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const final = useRef<HTMLHeadingElement>(null);

  // El carrito puede estar guardado hace días: se revisa contra los precios de hoy.
  useEffect(() => {
    if (!$carrito.get().length) return;
    fetch('/catalogo.json')
      .then((r) => r.json())
      .then((catalogo: ProductoCatalogo[]) => {
        const r = reconciliar($carrito.get(), catalogo);
        $carrito.set(r.lineas);
        setAvisos(r.avisos);
      })
      .catch(() => {}); // sin conexión se sigue con lo guardado: igual confirmamos por WhatsApp
  }, []);

  useEffect(() => final.current?.focus(), [hecho]);

  const poner = <K extends keyof Datos>(campo: K, valor: Datos[K]) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const enviar = () => {
    const malos = validar(datos);
    setErrores(malos);
    if (Object.keys(malos).length) {
      requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus());
      return;
    }
    const pedido: Pedido = {
      numero: numeroDePedido(hoyEnColombia()),
      lineas,
      datos,
      envio,
      autorizadoEl: new Date().toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'short', timeStyle: 'short' }),
    };
    const texto = mensaje(pedido);
    const enlace = enlaceWhatsApp(whatsapp, texto);
    if (!prueba) {
      window.open(enlace, '_blank', 'noopener');
      medir('generate_lead', total(pedido));
    }
    setHecho({ texto, enlace, lineas });
    $carrito.set([]);
  };

  const corregir = () => {
    $carrito.set(hecho!.lineas);
    setHecho(null);
  };

  if (hecho) {
    return (
      <div className="flex max-w-[46rem] flex-col gap-6">
        <h1 ref={final} tabIndex={-1} className="text-titulo outline-none">
          {prueba ? 'Así te llegaría el pedido' : 'Falta un toque: envíalo'}
        </h1>
        <p className="text-guia leading-snug">
          {prueba
            ? 'La tienda está en modo de prueba, así que no se envió nada. Cuando pongas tu número, esto se abre en WhatsApp.'
            : 'Se abrió WhatsApp con tu pedido escrito. Dale enviar y te respondemos para confirmarlo.'}
        </p>
        <pre className="bg-card p-5 font-sans whitespace-pre-wrap" data-mensaje>{hecho.texto}</pre>
        <div className="flex flex-wrap gap-3">
          {!prueba && (
            <a className="boton" href={hecho.enlace} target="_blank" rel="noopener">
              Abrir WhatsApp
            </a>
          )}
          <button type="button" className="boton bg-secondary text-foreground" onClick={() => navigator.clipboard?.writeText(hecho.texto)}>
            Copiar el pedido
          </button>
          <button type="button" className="boton bg-secondary text-foreground" onClick={corregir}>
            Corregir algo
          </button>
        </div>
      </div>
    );
  }

  if (!lineas.length) {
    return (
      <div className="flex max-w-[40rem] flex-col items-start gap-6">
        <h1 className="text-titulo">Tu pedido está vacío</h1>
        {avisos.map((a) => (
          <p key={a}>{a}</p>
        ))}
        <p className="text-guia leading-snug">Escoge algo de la casa y vuelve aquí para pedirlo.</p>
        <a className="boton" href="/#cocina">
          Ver los productos
        </a>
      </div>
    );
  }

  const sub = subtotal(lineas);
  const texto = (campo: 'nombre' | 'celular' | 'ciudad' | 'direccion' | 'indicaciones') => ({
    className: 'campo-texto',
    value: datos[campo],
    onChange: (e: { target: { value: string } }) => poner(campo, e.target.value),
  });

  return (
    <div className="grid gap-x-[clamp(2rem,6vw,6rem)] gap-y-14 lg:grid-cols-[7fr_5fr]">
      {/* El resumen va de primeras: la ley pide mostrarlo antes de pedir. */}
      <section className="flex flex-col gap-8 self-start lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1" aria-labelledby="resumen">
        <h1 id="resumen" className="text-titulo">
          Tu pedido
        </h1>
        {avisos.length > 0 && (
          <div role="status" className="bg-accent p-4 text-accent-foreground">
            {avisos.map((a) => (
              <p key={a}>{a}</p>
            ))}
          </div>
        )}
        <Lineas lineas={lineas} />
        <dl className="grid grid-cols-[1fr_auto] gap-y-2">
          <dt>Productos</dt>
          <dd className="text-right">{cop(sub)}</dd>
          <dt>Envío</dt>
          <dd className="text-right">{envio ? cop(envio) : 'Incluido'}</dd>
          <dt className="text-guia font-semibold">Total</dt>
          <dd className="text-right text-guia font-semibold">{cop(sub + envio)}</dd>
        </dl>
        <p className="text-chico">
          Precios finales. Tienes 5 días hábiles para devolverlo si te arrepientes.{' '}
          <a className="enlace" href="/politicas/cambios/" target="_blank">Cómo se hace</a>.
        </p>
      </section>

      <form
        ref={formulario}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
        className="flex flex-col gap-5 lg:col-start-1 lg:row-start-1"
      >
        <h2 className="pb-2 text-titulo">¿A dónde te lo llevamos?</h2>
        <Campo nombre="Nombre y apellido" error={errores.nombre}>
          {(p) => <input {...p} {...texto('nombre')} autoComplete="name" />}
        </Campo>
        <Campo nombre="Celular con WhatsApp" error={errores.celular} ayuda="Por aquí confirmamos el pedido.">
          {(p) => <input {...p} {...texto('celular')} type="tel" inputMode="tel" autoComplete="tel-national" />}
        </Campo>
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo nombre="Departamento" error={errores.departamento}>
            {(p) => (
              <select {...p} className="campo-texto" value={datos.departamento} onChange={(e) => poner('departamento', e.target.value)} autoComplete="address-level1">
                <option value="">Elige uno</option>
                {departamentos.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            )}
          </Campo>
          <Campo nombre="Ciudad o municipio" error={errores.ciudad}>
            {(p) => <input {...p} {...texto('ciudad')} autoComplete="address-level2" />}
          </Campo>
        </div>
        <Campo nombre="Dirección" error={errores.direccion} ayuda="Con torre, apartamento o casa.">
          {(p) => <input {...p} {...texto('direccion')} autoComplete="street-address" />}
        </Campo>
        <Campo nombre="Indicaciones para llegar (opcional)">
          {(p) => <input {...p} {...texto('indicaciones')} />}
        </Campo>

        <RadioGroup value={datos.pago} onValueChange={(v) => poner('pago', v as FormaDePago)} aria-label="Cómo pagas" className="grid gap-2 pt-3 sm:grid-cols-2">
          {(Object.keys(PAGOS) as FormaDePago[]).map((id) => (
            <label key={id} className="flex items-center gap-4 bg-card px-4 py-4 leading-tight transition-colors duration-200 has-data-checked:bg-foreground has-data-checked:text-background">
              <Radio.Root value={id} className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-muted-foreground bg-card data-checked:border-accent data-checked:bg-accent">
                <Radio.Indicator className="size-2.5 rounded-full bg-foreground" />
              </Radio.Root>
              <span>
                <span className="font-semibold">{PAGOS[id].titulo}</span>
                <span className="block pt-1 text-chico">{PAGOS[id].detalle}</span>
              </span>
            </label>
          ))}
        </RadioGroup>

        <div className="flex flex-col gap-2 pt-3">
          <Casilla marcada={datos.aceptaDatos} alCambiar={(v) => poner('aceptaDatos', v)} error={errores.aceptaDatos}>
            Autorizo a {negocio} a usar mis datos para entregarme este pedido y responderme por la garantía, y acepto los{' '}
            <a className="enlace" href="/politicas/terminos/" target="_blank">términos</a> y la{' '}
            <a className="enlace" href="/politicas/datos/" target="_blank">política de datos</a>.
          </Casilla>
          <Casilla marcada={datos.aceptaPromociones} alCambiar={(v) => poner('aceptaPromociones', v)}>
            Quiero recibir promociones por WhatsApp (opcional).
          </Casilla>
        </div>

        <p className="flex items-baseline justify-between pt-2 text-guia font-semibold lg:hidden">
          <span>Total</span>
          <span>{cop(sub + envio)}</span>
        </p>
        <button type="submit" className="boton mt-2 w-full text-guia">
          Pedir por WhatsApp
        </button>
      </form>
    </div>
  );
}
