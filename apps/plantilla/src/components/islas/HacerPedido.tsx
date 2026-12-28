// La página del pedido: se calcula el envío, se piden los datos, se guarda en la tienda y se abre WhatsApp con el mensaje escrito.
// Las partes (el resumen, las casillas, el recibo) están en ./pedido.
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@nanostores/react';
import { servicios } from '../../data/envios';
import { delPedido } from '../../data/textos';
import { cop, enlaceWhatsApp, hoyEnColombia } from '../../modulos/base';
import { cargaDe, reconciliar, type ProductoCatalogo } from '../../modulos/carrito';
import { $carrito, $destino, $mayor } from '../../modulos/carrito/navegador';
import { cotizar } from '../../modulos/envios';
import { medir } from '../../modulos/medicion/navegador';
import {
  codigoDeSeguimiento,
  enlaceDeSeguimiento,
  mensaje,
  numeroDePedido,
  pago,
  pideDireccion,
  total,
  vacio,
  validar,
  type Datos,
  type Errores,
  type Pedido,
} from '../../modulos/pedidos';
import { negocio } from '../../negocio';
import IconoWhatsApp from '../IconoWhatsApp';
import BuscarMunicipio from './BuscarMunicipio';
import Opciones from './Opciones';
import { Campo } from './pedido/campos';
import { Casillas } from './pedido/Casillas';
import { guardarPedido, type Guardado } from './pedido/guardar';
import { Recibo, type Hecho } from './pedido/Recibo';
import { Resumen, totalDe } from './pedido/Resumen';

interface Props {
  whatsapp: string;
  prueba: boolean; // en modo de prueba se muestra el mensaje, pero no se envía
}

export default function HacerPedido({ whatsapp, prueba }: Props) {
  const lineas = useStore($carrito);
  const destino = useStore($destino);
  const [datos, setDatos] = useState<Datos>(() => ({ ...vacio, mayorDeEdad: $mayor.get() }));
  const [envioId, setEnvioId] = useState<string | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [avisos, setAvisos] = useState<string[]>([]);
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const [guardado, setGuardado] = useState<Guardado>('guardando');
  const formulario = useRef<HTMLFormElement>(null);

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

  const carga = cargaDe(lineas);
  const cotizacion = destino && lineas.length ? cotizar(destino, carga, servicios, negocio.frio) : null;
  const opciones = cotizacion?.opciones ?? [];
  // Si lo elegido ya no está (cambió el municipio o el carrito), se toma la opción más barata.
  const envio = opciones.find((o) => o.servicioId === envioId) ?? opciones[0] ?? null;

  const poner = <K extends keyof Datos>(campo: K, valor: Datos[K]) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };

  const enviar = () => {
    const malos = validar(datos, { lineas, destino, envio, hayOpciones: opciones.length > 0 });
    setErrores(malos);
    if (Object.keys(malos).length) {
      requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid], [data-error]')?.focus());
      return;
    }
    const numero = numeroDePedido(hoyEnColombia());
    const codigo = codigoDeSeguimiento();
    const pedido: Pedido = {
      numero,
      lineas,
      datos,
      destino: destino!,
      envio: envio!,
      autorizadoEl: new Date().toLocaleString('es-CO', { timeZone: 'America/Bogota', dateStyle: 'short', timeStyle: 'short' }),
      seguimiento: enlaceDeSeguimiento(location.origin, numero, codigo),
    };
    const texto = mensaje(pedido);
    const enlace = enlaceWhatsApp(whatsapp, texto);
    // Primero se manda a guardar (sin esperar) y enseguida se abre WhatsApp, dentro del mismo toque:
    // si la tienda tarda o falla, el pedido igual sale por WhatsApp como siempre.
    setGuardado('guardando');
    guardarPedido(pedido, codigo, prueba).then(setGuardado);
    if (!prueba) {
      window.open(enlace, '_blank', 'noopener');
      medir('generate_lead', total(pedido));
    }
    setHecho({ texto, enlace, pedido });
    $carrito.set([]);
  };

  const corregir = () => {
    $carrito.set(hecho!.pedido.lineas);
    setHecho(null);
  };

  if (hecho) return <Recibo {...hecho} guardado={guardado} prueba={prueba} alCorregir={corregir} />;

  if (!lineas.length) {
    return (
      <div className="flex max-w-[40rem] flex-col items-start gap-6">
        <h1 className="text-titulo">Tu pedido está vacío</h1>
        {avisos.map((a) => (
          <p key={a}>{a}</p>
        ))}
        <p className="text-guia leading-snug">{delPedido.vacio.invitacion}</p>
        <a className="boton" href={delPedido.vacio.ruta}>
          {delPedido.vacio.boton}
        </a>
      </div>
    );
  }

  const texto = (campo: 'nombre' | 'celular' | 'direccion' | 'indicaciones') => ({
    className: 'campo-texto',
    value: datos[campo],
    onChange: (e: { target: { value: string } }) => poner(campo, e.target.value),
  });

  return (
    <div className="grid gap-x-[clamp(2rem,6vw,6rem)] gap-y-14 lg:grid-cols-[7fr_5fr]">
      <Resumen lineas={lineas} envio={envio} avisos={avisos} />

      <form
        ref={formulario}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
        className="flex flex-col gap-5 lg:col-start-1 lg:row-start-1"
      >
        <h2 className="pb-2 text-titulo">¿A dónde va?</h2>
        <BuscarMunicipio
          etiqueta="Municipio"
          valor={destino}
          alElegir={(m) => {
            $destino.set(m);
            setErrores((e) => ({ ...e, destino: undefined, envio: undefined }));
          }}
          error={errores.destino}
          ayuda={delPedido.ayudaDelMunicipio}
        />

        {cotizacion && (
          <div className="flex flex-col gap-2" data-error={errores.envio ? true : undefined} tabIndex={errores.envio ? -1 : undefined}>
            <p className="font-semibold">Cómo te llega</p>
            <Opciones
              cotizacion={cotizacion}
              congelado={carga.kilosCongelados > 0}
              elegida={envio?.servicioId}
              alElegir={(id) => {
                setEnvioId(id);
                setErrores((e) => ({ ...e, envio: undefined }));
              }}
            />
            {errores.envio && <p className="text-chico font-semibold text-destructive">{errores.envio}</p>}
          </div>
        )}

        <h2 className="pt-6 pb-2 text-titulo">¿Quién lo recibe?</h2>
        <Campo nombre="Nombre y apellido" error={errores.nombre}>
          {(p) => <input {...p} {...texto('nombre')} autoComplete="name" />}
        </Campo>
        <Campo nombre="Celular con WhatsApp" error={errores.celular} ayuda="Por aquí confirmamos el envío y el pago.">
          {(p) => <input {...p} {...texto('celular')} type="tel" inputMode="tel" autoComplete="tel-national" />}
        </Campo>
        {(pideDireccion(envio) || datos.direccion) && (
          <Campo nombre="Dirección" error={errores.direccion} ayuda="Con barrio, torre, apartamento o casa.">
            {(p) => <input {...p} {...texto('direccion')} autoComplete="street-address" />}
          </Campo>
        )}
        <Campo nombre="Algo más que debamos saber (opcional)">{(p) => <input {...p} {...texto('indicaciones')} />}</Campo>

        <Casillas lineas={lineas} destino={destino} datos={datos} errores={errores} poner={poner} />

        <p className="flex items-baseline justify-between pt-2 text-guia font-semibold lg:hidden">
          <span>Total{envio?.estimada === false ? '' : ' estimado'}</span>
          <span>{cop(totalDe(lineas, envio))}</span>
        </p>
        <button type="submit" className="boton boton-whatsapp mt-2 w-full text-guia">
          <IconoWhatsApp />
          Pedir por WhatsApp
        </button>
        <p className="text-chico">{pago.enElCarrito}</p>
      </form>
    </div>
  );
}
