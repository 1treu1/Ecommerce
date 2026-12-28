// Las pantallas de entrada al panel: HTML sencillo, sin JavaScript. Los colores salen de la marca de la tienda.
import { renderSVG } from 'uqr';
import { marca } from '../../../../data/marca';
import { escapar } from '../../../base/servidor';

const c = marca.colores;

/** Una pantalla completa. `mensaje` sale arriba, en rojo. */
export const pantalla = (
  titulo: string,
  cuerpo: string,
  mensaje = '',
) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${escapar(titulo)} · Panel</title><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  *{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:${c.background};color:${c.foreground};font:17px/1.5 system-ui,sans-serif;padding:1rem}
  main{width:min(26rem,100%);display:flex;flex-direction:column;gap:.9rem;background:${c.card};color:${c['card-foreground']};padding:2rem}
  form{display:flex;flex-direction:column;gap:.9rem}
  h1{margin:0 0 .25rem;font-size:1.6rem;line-height:1.15}label{font-weight:700}
  input{font:inherit;color:inherit;padding:.7rem .8rem;border:0;border-bottom:2px solid ${c.primary};background:${c.background};width:100%}
  input:focus,button:focus,a:focus{outline:3px solid ${c.ring};outline-offset:2px}
  button{font:inherit;font-weight:700;padding:.8rem;border:0;background:${c.primary};color:${c['primary-foreground']};cursor:pointer;min-height:2.9rem}
  .alerta{margin:0;color:${c.destructive};font-weight:700}.nota{margin:0;font-size:.9rem;color:${c['muted-foreground']}}
  .qr{background:#fff;padding:.75rem;align-self:center}.qr svg{display:block;width:13rem;height:13rem}
  code{font-size:.95rem;word-break:break-all;background:${c.muted};padding:.15rem .35rem}
  a{color:${c.primary};font-weight:700}ol{margin:0;padding-left:1.2rem}li{margin:.2rem 0}
</style></head><body><main>
<h1>${escapar(titulo)}</h1>
${mensaje ? `<p class="alerta" role="alert">${escapar(mensaje)}</p>` : ''}
${cuerpo}
</main></body></html>`;

const formClaveNueva = (accion: string, extra: string) => `
<form method="post" action="${accion}">
  ${extra}
  <label for="clave">Clave nueva (mínimo 10 caracteres)</label>
  <input id="clave" name="clave" type="password" autocomplete="new-password" minlength="10" required>
  <label for="repetir">Repítela</label>
  <input id="repetir" name="repetir" type="password" autocomplete="new-password" minlength="10" required>
  <button type="submit">Seguir</button>
</form>
<p class="nota">Una frase de varias palabras es fácil de recordar y difícil de adivinar.</p>`;

export const entrada = (correo = '', mensaje = '') =>
  pantalla(
    'Panel de la tienda',
    `
<form method="post" action="/admin/entrar">
  <label for="correo">Correo</label>
  <input id="correo" name="correo" type="email" autocomplete="username" required value="${escapar(correo)}" ${correo ? '' : 'autofocus'}>
  <label for="clave">Clave</label>
  <input id="clave" name="clave" type="password" autocomplete="current-password" required ${correo ? 'autofocus' : ''}>
  <button type="submit">Seguir</button>
</form>
<p class="nota">¿No tienes cuenta o perdiste el celular? Pídele al Dueño de la tienda un enlace nuevo.</p>`,
    mensaje,
  );

export const codigo = (mensaje = '') =>
  pantalla(
    'Tu código',
    `
<form method="post" action="/admin/codigo">
  <label for="codigo">Código de 6 números de tu app de autenticación</label>
  <input id="codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required autofocus>
  <button type="submit">Entrar</button>
</form>
<p class="nota"><a href="/admin/">Volver</a></p>`,
    mensaje,
  );

export const primeraCuenta = (datos = { nombre: '', correo: '' }, mensaje = '') =>
  pantalla(
    'Crear la primera cuenta',
    `<p class="nota">Todavía nadie tiene cuenta. La primera es la del Dueño y se crea con la clave de arranque (el secreto CLAVE_ADMIN que se guardó al instalar la tienda). Después, esa clave ya no abre nada.</p>
${formClaveNueva(
  '/admin/primera',
  `<label for="vieja">Clave de arranque</label>
  <input id="vieja" name="vieja" type="password" autocomplete="off" required>
  <label for="nombre">Tu nombre</label>
  <input id="nombre" name="nombre" autocomplete="name" required minlength="3" value="${escapar(datos.nombre)}">
  <label for="correo">Tu correo</label>
  <input id="correo" name="correo" type="email" autocomplete="username" required value="${escapar(datos.correo)}">`,
)}`,
    mensaje,
  );

export const enlaceVencido = () => pantalla('Enlace vencido', '<p>Este enlace ya no sirve: venció, ya se usó o el Dueño lo cambió. Pídele uno nuevo.</p>');

export const crearClave = (p: { nombre: string; correo: string }, token: string, mensaje = '') =>
  pantalla(
    'Crea tu clave',
    `<p class="nota">Hola, ${escapar(p.nombre)}. Vas a entrar al panel con el correo <strong>${escapar(p.correo)}</strong>.</p>` +
      formClaveNueva('/admin/invitacion', `<input type="hidden" name="t" value="${escapar(token)}">`),
    mensaje,
  );

/** `enlace`: lo que lee la app de autenticación (otpauth://…). */
export const segundoFactor = (secreto: string, enlace: string, mensaje = '') =>
  pantalla(
    'Protege tu cuenta',
    `
<ol>
  <li>En tu celular, abre una app de autenticación: Google Authenticator, Microsoft Authenticator o la que uses (son gratis).</li>
  <li>Toca «agregar» y escanea este código:</li>
</ol>
<div class="qr" role="img" aria-label="Código QR para la app de autenticación">${renderSVG(enlace, { border: 1, pixelSize: 6, blackColor: '#000000', whiteColor: '#ffffff' })}</div>
<p class="nota">Si no puedes escanearlo, escribe esta clave en la app: <code>${secreto.replace(/(.{4})/g, '$1 ').trim()}</code></p>
<form method="post" action="/admin/segundo-factor">
  <label for="codigo">3. Escribe el código de 6 números que muestra la app</label>
  <input id="codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required autofocus>
  <button type="submit">Activar y entrar</button>
</form>`,
    mensaje,
  );
