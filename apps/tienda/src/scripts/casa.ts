import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cuartos, idsCuartos } from '../data/cuartos';

gsap.registerPlugin(ScrollTrigger);

export function abrir() {
  const fija = document.querySelector<HTMLElement>('.fija')!;
  const puerta = document.querySelector<HTMLElement>('.puerta')!;
  const casa = fija.querySelector<SVGSVGElement>('.casa')!;
  const [izquierda, derecha] = puerta.querySelectorAll<HTMLElement>('.hoja');

  // La puerta se queda quieta delante de la casa mientras se abre.
  fija.append(puerta);

  gsap
    .timeline({
      scrollTrigger: { trigger: '.portada', start: 'top top', end: 'bottom 30%', scrub: true },
      defaults: { ease: 'power1.in' },
    })
    .fromTo(izquierda, { transformPerspective: 1800, rotateY: 0 }, { rotateY: 89 }, 0)
    .fromTo(derecha, { transformPerspective: 1800, rotateY: 0 }, { rotateY: -89 }, 0)
    .fromTo(casa, { scale: 1.14 }, { scale: 1, ease: 'none' }, 0)
    .to('.cartel', { scale: 0.93, transformOrigin: '50% 100%', ease: 'none' }, 0)
    .set(puerta, { autoAlpha: 0 });

  // La cámara va al cuarto que se está leyendo y los demás apagan la luz.
  const entera = casa.getAttribute('viewBox')!;
  const ir = (vista: string, luz?: string) => {
    if (luz) casa.dataset.luz = luz;
    else delete casa.dataset.luz;
    gsap.to(casa, { attr: { viewBox: vista }, duration: 1.1, ease: 'power3.inOut', overwrite: 'auto' });
  };

  for (const id of idsCuartos) {
    ScrollTrigger.create({
      trigger: '#' + id,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: ({ isActive, direction }) => {
        if (isActive) ir(cuartos[id].vista.join(' '), id);
        else if (direction < 0 && id === idsCuartos[0]) ir(entera);
      },
    });
  }
}
