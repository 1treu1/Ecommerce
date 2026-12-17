// Enciende una isla cuando la página ya se ve completa. Así no le quita velocidad a las fotos.
import type { ClientDirective } from 'astro';

const calma: ClientDirective = (cargar) => {
  const encender = async () => {
    const hidratar = await cargar();
    await hidratar();
  };
  if (document.readyState === 'complete') encender();
  else addEventListener('load', encender, { once: true });
};

export default calma;
