// Las claves del equipo, los códigos del segundo factor y el paso entre los dos. Solo WebCrypto.
import { aBytes, aHex, igualesBytes, sellar, selloValido } from '../../../base/servidor';

const deHex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((h) => parseInt(h, 16)));

// Cloudflare Workers acepta hasta 100.000 vueltas de PBKDF2.
const VUELTAS = 100_000;

async function derivar(clave: string, sal: Uint8Array<ArrayBuffer>, vueltas: number): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', aBytes(clave.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, k, 256));
}

/** "pbkdf2$100000$sal$huella" */
export async function guardarClave(clave: string): Promise<string> {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${VUELTAS}$${aHex(sal)}$${aHex(await derivar(clave, sal, VUELTAS))}`;
}

export async function claveCorrecta(clave: string, guardada: string | null | undefined): Promise<boolean> {
  const [tipo, vueltas, sal, huella] = String(guardada ?? '').split('$');
  if (tipo !== 'pbkdf2' || !sal || !huella) return false;
  return igualesBytes(await derivar(String(clave), deHex(sal), Number(vueltas)), deHex(huella));
}

/** Reglas mínimas para una clave nueva. Devuelve el problema o null. */
export function revisarClave(clave: unknown, correo = ''): string | null {
  if (typeof clave !== 'string' || clave.length < 10) return 'La clave debe tener al menos 10 caracteres.';
  if (clave.length > 200) return 'La clave es demasiado larga.';
  if (correo && clave.toLowerCase().includes(correo.split('@')[0].toLowerCase())) return 'La clave no puede contener tu correo.';
  if (/^(.)\1+$/.test(clave) || /^(0123456789|1234567890|abcdefghij)/i.test(clave)) return 'Esa clave es muy fácil de adivinar.';
  return null;
}

// --- Segundo factor: códigos de 6 números que cambian cada 30 segundos (RFC 6238), como Google Authenticator.

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function aBase32(b: Uint8Array): string {
  let bits = 0;
  let valor = 0;
  let salida = '';
  for (const x of b) {
    valor = (valor << 8) | x;
    bits += 8;
    while (bits >= 5) {
      salida += B32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) salida += B32[(valor << (5 - bits)) & 31];
  return salida;
}

export function deBase32(s: string): Uint8Array<ArrayBuffer> {
  const limpio = s.toUpperCase().replace(/[^A-Z2-7]/g, '');
  const salida: number[] = [];
  let bits = 0;
  let valor = 0;
  for (const c of limpio) {
    valor = (valor << 5) | B32.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      salida.push((valor >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(salida);
}

export const secretoNuevo = () => aBase32(crypto.getRandomValues(new Uint8Array(20)));

/** El código de 6 números para un paso de 30 segundos. */
export async function codigoTotp(secreto: string, paso: number): Promise<string> {
  const k = await crypto.subtle.importKey('raw', deBase32(secreto), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const contador = new Uint8Array(8);
  let n = paso;
  for (let i = 7; i >= 0; i--) {
    contador[i] = n & 255;
    n = Math.floor(n / 256);
  }
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', k, contador));
  const o = h[h.length - 1] & 15;
  const num = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(num % 1_000_000).padStart(6, '0');
}

const pasoDe = (ms: number) => Math.floor(ms / 30_000);

/**
 * Revisa un código aceptando el paso anterior y el siguiente (relojes un poco corridos).
 * Devuelve el paso que sirvió, o null. `ultimo` es el último paso usado: un código no sirve dos veces.
 */
export async function revisarTotp(secreto: string | null, codigo: unknown, ahora: number, ultimo = 0): Promise<number | null> {
  const c = String(codigo ?? '').replace(/\D/g, '');
  if (c.length !== 6 || !secreto) return null;
  const p = pasoDe(ahora);
  for (const paso of [p, p - 1, p + 1]) {
    if (paso <= ultimo) continue;
    if (igualesBytes(aBytes(await codigoTotp(secreto, paso)), aBytes(c))) return paso;
  }
  return null;
}

/** La dirección que leen las apps de autenticación (y el código QR). */
export const enlaceTotp = (secreto: string, correo: string, emisor: string) =>
  `otpauth://totp/${encodeURIComponent(`${emisor}:${correo}`)}?secret=${secreto}&issuer=${encodeURIComponent(emisor)}&algorithm=SHA1&digits=6&period=30`;

// --- El paso.

/** Un paso firmado y corto: "valor.vence.firma". Sirve entre la clave y el código del segundo factor. */
export const firmarPaso = async (valor: string, vence: number, secreto: string) => `${valor}.${vence}.${await sellar(`${valor}.${vence}`, secreto)}`;

export async function leerPaso(texto: string | null, secreto: string, ahora: number): Promise<string | null> {
  const [valor, vence, firma] = String(texto ?? '').split('.');
  if (!valor || !vence || !firma || !(Number(vence) > ahora)) return null;
  return (await selloValido(`${valor}.${vence}`, firma, secreto)) ? valor : null;
}
