// Lo que el cliente acepta, cada cosa en su casilla y sin marcar. El texto es el mismo que se guarda como prueba (src/modulos/legal).
import { delAlcohol } from '../../../data/textos';
import { llevaAlcohol, type Linea } from '../../../modulos/carrito';
import { $mayor } from '../../../modulos/carrito/navegador';
import type { Municipio } from '../../../modulos/envios';
import { avisoDePrivacidad, casillas, POLITICAS } from '../../../modulos/legal';
import { requiereTornaguia, type Datos, type Errores } from '../../../modulos/pedidos';
import { negocio } from '../../../negocio';
import { Casilla, conEnlace } from './campos';

const textos = casillas(negocio.vendedor.nombre);

interface Props {
  lineas: Linea[];
  destino: Municipio | null;
  datos: Datos;
  errores: Errores;
  poner: <K extends keyof Datos>(campo: K, valor: Datos[K]) => void;
}

export function Casillas({ lineas, destino, datos, errores, poner }: Props) {
  return (
    <div className="flex flex-col gap-2 pt-3">
      {llevaAlcohol(lineas) && (
        <Casilla
          marcada={datos.mayorDeEdad}
          alCambiar={(v) => {
            poner('mayorDeEdad', v);
            $mayor.set(v);
          }}
          error={errores.mayorDeEdad}
        >
          {textos['mayor-de-edad']}
          {destino && requiereTornaguia({ lineas, destino }) && ` ${delAlcohol.saleDelDepartamentoEnLaCasilla}`}
        </Casilla>
      )}
      {/* Dos casillas aparte, sin marcar: aceptar los términos no es lo mismo que autorizar los datos. */}
      <Casilla marcada={datos.aceptaTerminos} alCambiar={(v) => poner('aceptaTerminos', v)} error={errores.aceptaTerminos}>
        {conEnlace(textos.terminos, 'términos y condiciones', POLITICAS.terminos.ruta)}
      </Casilla>
      <Casilla marcada={datos.aceptaDatos} alCambiar={(v) => poner('aceptaDatos', v)} error={errores.aceptaDatos}>
        {conEnlace(textos.datos, 'política de datos', POLITICAS.datos.ruta)}
      </Casilla>
      {negocio.modulos.promociones && (
        <Casilla marcada={datos.aceptaPromociones} alCambiar={(v) => poner('aceptaPromociones', v)}>
          {textos.promociones}
        </Casilla>
      )}
      <p className="pl-9 text-chico">
        {conEnlace(avisoDePrivacidad(negocio.vendedor, negocio.whatsapp), 'política de datos', POLITICAS.datos.ruta)}. Lo que guarda tu navegador está en{' '}
        <a className="enlace" href="/politicas/cookies/" target="_blank">
          Cookies
        </a>
        .
      </p>
    </div>
  );
}
