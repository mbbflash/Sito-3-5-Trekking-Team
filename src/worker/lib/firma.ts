// Cookie temporanei firmati con HMAC-SHA256 (change accesso-google, design punto 1).
// Il contenuto è JSON in base64url, seguito da "." e dalla firma; la scadenza è dentro il contenuto firmato.

const testo = new TextEncoder();

export function b64url(dati: ArrayBuffer | Uint8Array): string {
  const byte = dati instanceof Uint8Array ? dati : new Uint8Array(dati);
  let s = '';
  for (const x of byte) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function daB64url(s: string): Uint8Array<ArrayBuffer> {
  const b = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}

/** Chiave di firma: SESSION_SECRET se impostato, altrimenti il client secret di Google. */
export function chiaveFirma(env: Env): string | null {
  return env.SESSION_SECRET || env.GOOGLE_CLIENT_SECRET || null;
}

const chiaveHmac = (segreto: string): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', testo.encode(segreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

/** Firma un oggetto che scade tra `secondi`. */
export async function firma(segreto: string, dati: Record<string, unknown>, secondi: number): Promise<string> {
  const corpo = b64url(testo.encode(JSON.stringify({ ...dati, scade: Date.now() + secondi * 1000 })));
  const sig = await crypto.subtle.sign('HMAC', await chiaveHmac(segreto), testo.encode(corpo));
  return `${corpo}.${b64url(sig)}`;
}

/** Contenuto di un valore firmato, oppure null se la firma non torna, è scaduto o è illeggibile. */
export async function verifica<T extends Record<string, unknown>>(
  segreto: string,
  valore: string | null | undefined,
): Promise<T | null> {
  if (!valore) return null;
  const [corpo, sig, resto] = valore.split('.');
  if (!corpo || !sig || resto !== undefined) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await chiaveHmac(segreto), daB64url(sig), testo.encode(corpo));
    if (!ok) return null;
    const dati = JSON.parse(new TextDecoder().decode(daB64url(corpo))) as T & { scade?: unknown };
    if (typeof dati.scade !== 'number' || dati.scade < Date.now()) return null;
    return dati;
  } catch {
    return null;
  }
}

/** Intestazione Set-Cookie per un cookie temporaneo HttpOnly. */
export const cookieTemporaneo = (nome: string, valore: string, secondi: number): string =>
  `${nome}=${valore}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${secondi}`;

export const cookieVia = (nome: string): string => `${nome}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
