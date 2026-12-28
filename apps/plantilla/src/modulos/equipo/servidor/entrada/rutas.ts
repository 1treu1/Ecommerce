// Las páginas de entrada: /admin/entrar, /admin/codigo, /admin/primera, /admin/invitacion, /admin/segundo-factor y
// /admin/salir. Son formularios: se usan sin sesión, así que no están en la tabla de rutas del panel.
import { negocio } from '../../../../negocio';
import { conexionDe, esProblema, ir, leerCookie, mismoSitio, PRIVADO, type Llegada } from '../../../base/servidor';
import { enlaceTotp } from './claves';
import * as ver from './pantallas';
import * as servicio from './servicio';

const galleta = (nombre: string, valor: string, segundos: number) => `${nombre}=${valor}; Path=/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${segundos}`;
const BORRAR_VIEJAS = [galleta('pase', '', 0), galleta('paso', '', 0)];

const pagina = (html: string, estado = 200) => new Response(html, { status: estado, headers: { ...PRIVADO, 'Content-Type': 'text/html; charset=utf-8' } });
const alPanel = (sesion: string) => ir('/admin/', [galleta('sesion', sesion, servicio.HORAS_DE_SESION * 3600), ...BORRAR_VIEJAS]);
const conPaso = (a: string, paso: string) => ir(a, [galleta('paso', paso, servicio.MINUTOS_DE_PASO * 60)]);

/** Un campo del formulario, como texto. */
const campos = async (peticion: Request) => {
  const f = await peticion.formData();
  return (nombre: string) => String(f.get(nombre) ?? '');
};

async function salir({ peticion, ctx }: Llegada) {
  await servicio.salir(ctx, leerCookie(peticion, 'sesion'));
  return ir('/admin/', [galleta('sesion', '', 0), ...BORRAR_VIEJAS]);
}

async function entrar({ peticion, ctx }: Llegada) {
  const campo = await campos(peticion);
  const correo = servicio.correoLimpio(campo('correo'));
  const r = await servicio.entrar(ctx, conexionDe(peticion), correo, campo('clave'));
  if (esProblema(r)) return pagina(ver.entrada(r.estado === 429 ? '' : correo, r.error), r.estado);
  return conPaso(r.para === 'codigo' ? '/admin/codigo' : '/admin/segundo-factor', r.paso);
}

async function codigo({ peticion, ctx }: Llegada, post: boolean) {
  const id = await servicio.personaDelPaso(ctx, 'codigo', leerCookie(peticion, 'paso'));
  if (!id) return ir('/admin/');
  if (!post) return pagina(ver.codigo());
  const r = await servicio.entrarConCodigo(ctx, conexionDe(peticion), id, (await campos(peticion))('codigo'));
  return esProblema(r) ? pagina(ver.codigo(r.error), r.estado) : alPanel(r.sesion);
}

async function primera({ peticion, ctx }: Llegada, post: boolean) {
  if (await servicio.hayDueno(ctx)) return ir('/admin/');
  if (!post) return pagina(ver.primeraCuenta());
  const campo = await campos(peticion);
  const datos = { nombre: campo('nombre').trim().slice(0, 80), correo: servicio.correoLimpio(campo('correo')) };
  const r = await servicio.crearPrimera(ctx, conexionDe(peticion), { ...datos, vieja: campo('vieja'), clave: campo('clave'), repetir: campo('repetir') });
  if (esProblema(r)) return pagina(ver.primeraCuenta(r.estado === 429 ? undefined : datos, r.error), r.estado);
  return conPaso('/admin/segundo-factor', r.paso);
}

async function invitacion({ peticion, url, ctx }: Llegada, post: boolean) {
  const campo = post ? await campos(peticion) : (nombre: string) => url.searchParams.get(nombre) ?? '';
  const token = campo('t');
  const persona = await servicio.invitada(ctx, token);
  if (!persona) return pagina(ver.enlaceVencido(), 410);
  if (!post) return pagina(ver.crearClave(persona, token));
  const r = await servicio.aceptarInvitacion(ctx, persona, campo('clave'), campo('repetir'));
  return esProblema(r) ? pagina(ver.crearClave(persona, token, r.error), r.estado) : conPaso('/admin/segundo-factor', r.paso);
}

async function segundoFactor({ peticion, ctx }: Llegada, post: boolean) {
  const id = await servicio.personaDelPaso(ctx, 'configurar', leerCookie(peticion, 'paso'));
  const por = id && (await servicio.porConfigurar(ctx, id));
  if (!por) return ir('/admin/');
  const { persona, secreto } = por;
  const enlace = enlaceTotp(secreto, persona.correo, negocio.nombre);
  if (!post) return pagina(ver.segundoFactor(secreto, enlace));
  const r = await servicio.activarSegundoFactor(ctx, conexionDe(peticion), persona, secreto, (await campos(peticion))('codigo'));
  return esProblema(r) ? pagina(ver.segundoFactor(secreto, enlace, r.error), r.estado) : alPanel(r.sesion);
}

type Atender = (l: Llegada, post: boolean) => Promise<Response>;
const PAGINAS: Record<string, Atender> = {
  '/admin/codigo': codigo,
  '/admin/primera': primera,
  '/admin/invitacion': invitacion,
  '/admin/segundo-factor': segundoFactor,
};
const SOLO_FORMULARIO: Record<string, Atender> = { '/admin/entrar': entrar, '/admin/salir': salir };

/** null si la dirección no es de la entrada. */
export async function atenderEntrada(l: Llegada): Promise<Response | null> {
  const post = l.peticion.method === 'POST';
  if (post && !mismoSitio(l.peticion, l.url)) return pagina(ver.pantalla('Panel de la tienda', '', 'Esta acción solo se puede hacer desde el panel.'), 403);
  const atender = PAGINAS[l.url.pathname] ?? (post ? SOLO_FORMULARIO[l.url.pathname] : undefined);
  return atender ? atender(l, post) : null;
}

/** Lo que se ve en /admin sin sesión: la entrada o, si nadie tiene cuenta, la creación de la primera. */
export async function pantallaDeEntrada({ url, ctx }: Llegada): Promise<Response> {
  return pagina((await servicio.hayDueno(ctx)) ? ver.entrada(url.searchParams.get('correo') ?? '') : ver.primeraCuenta());
}
