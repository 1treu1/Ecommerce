// Huellas, azar y sellos. Solo WebCrypto: se prueba con vitest y corre igual en Cloudflare.
// Las claves del equipo y el segundo factor están en src/modulos/equipo/servidor/entrada/claves.ts.

const enc = new TextEncoder();
export const aBytes = (t: string) => enc.encode(t);
export const aHex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

/** Un código al azar, bueno para cookies y enlaces (por defecto 32 bytes). */
export const alAzar = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));

/** SHA-256 en hexadecimal. */
export const sha256 = async (texto: string) => aHex(await crypto.subtle.digest('SHA-256', enc.encode(texto)));

/** La huella de varias partes juntas. */
export const huella = (...partes: string[]) => sha256(partes.join('|'));

/** Compara sin dar pistas por el tiempo. */
export function igualesBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/** Compara dos textos sin dar pistas por el tiempo, aunque tengan largos distintos. */
export async function iguales(a: string, b: string): Promise<boolean> {
  return igualesBytes(enc.encode(await sha256(a)), enc.encode(await sha256(b)));
}

// --- Sellos: HMAC con un secreto del Worker. Quien no tiene el secreto no puede cambiar una fila sin que se note.

export async function sellar(datos: unknown, secreto: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(String(secreto)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', k, enc.encode(typeof datos === 'string' ? datos : JSON.stringify(datos))));
}

export const selloValido = async (datos: unknown, sello: string, secreto: string) =>
  igualesBytes(enc.encode(await sellar(datos, secreto)), enc.encode(String(sello)));
