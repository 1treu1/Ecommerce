// Con quién salió el pedido y su guía.
import type { Guia, Hacer } from './comunes';
import { CamposGuia } from './Guia';

export const Envio = ({ guia, setGuia, hacer }: { guia: Guia; setGuia: (g: Guia) => void; hacer: Hacer }) => (
  <section className="tarjeta" aria-labelledby="envio">
    <h3 id="envio">Envío</h3>
    <form
      className="formulario-panel"
      onSubmit={(e) => {
        e.preventDefault();
        hacer('envio', guia, 'Envío guardado.');
      }}
    >
      <CamposGuia guia={guia} setGuia={setGuia} />
      <div className="acciones">
        <button type="submit" className="boton-guardar">
          Guardar el envío
        </button>
      </div>
    </form>
  </section>
);
