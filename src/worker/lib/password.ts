// Hash delle password (PBKDF2-SHA256, 100.000 iterazioni) e password temporanee.
// Formato identico al Worker storico: gli hash già nel database restano validi.

const ITERAZIONI = 100000;

export const b64 = (buf: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));

export const casuale = (n: number): Uint8Array<ArrayBuffer> => crypto.getRandomValues(new Uint8Array(n));

export async function hashPassword(password: string, saltB64?: string): Promise<{ hash: string; salt: string }> {
  const salt = saltB64 ? Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0)) : casuale(16);
  const chiave = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERAZIONI, hash: 'SHA-256' },
    chiave,
    256,
  );
  return { hash: b64(bits), salt: b64(salt) };
}

/** Confronto a tempo costante tra due stringhe della stessa lunghezza. */
export function confrontoSicuro(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Password temporanea leggibile, formato xxxx-xxxx-xxxx senza caratteri ambigui. */
export function passwordTemporanea(): string {
  const alfabeto = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let p = '';
  for (const x of casuale(12)) p += alfabeto[x % alfabeto.length];
  return p.slice(0, 4) + '-' + p.slice(4, 8) + '-' + p.slice(8);
}

/** Token di sessione casuale (32 byte, solo caratteri alfanumerici). */
export const nuovoToken = (): string => b64(casuale(32)).replace(/[+/=]/g, '');
