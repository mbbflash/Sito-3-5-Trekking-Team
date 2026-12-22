// Valori firmati con HMAC-SHA256 (change accesso-google, design punto 1): cookie temporanei dell'accesso Google,
// cookie dell'invito e del quiz, link di cancellazione nelle email. Tutti usano la stessa chiave, quindi ogni valore
// porta dentro il suo scopo e si accetta solo per quello (change accessi-robusti): un cookie nato per collegare
// Google non vale come "accesso Google recente".
// Il contenuto è JSON in base64url, seguito da "." e dalla firma; scadenza e scopo sono dentro il contenuto firmato.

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

/**
 * Fino a quando, dopo l'arrivo di SESSION_SECRET, un valore firmato con il client secret di Google resta valido
 * (change firme-con-chiave-propria): copre link "disdici", inviti e cookie già in giro al momento del cambio.
 * Passata la data si toglie il ripiego anche dal codice.
 */
export const CHIAVE_VECCHIA_FINO = Date.UTC(2027, 0, 31);

/** Il segreto legato all'ambiente: un valore firmato nell'anteprima non vale sul sito vero (change login-robusto). */
const perAmbiente = (env: Env, segreto: string): string => `${env.AMBIENTE}:${segreto}`;

/** Chiave con cui si firma: SESSION_SECRET; finché manca, il client secret di Google come prima. */
export function chiaveFirma(env: Env): string | null {
  const segreto = env.SESSION_SECRET || env.GOOGLE_CLIENT_SECRET;
  return segreto ? perAmbiente(env, segreto) : null;
}

function segreti(env: Env, ora: number): string[] {
  const nuova = env.SESSION_SECRET;
  const vecchia = env.GOOGLE_CLIENT_SECRET;
  if (!nuova) return vecchia ? [vecchia] : [];
  return vecchia && vecchia !== nuova && ora < CHIAVE_VECCHIA_FINO ? [nuova, vecchia] : [nuova];
}

/**
 * Chiavi con cui si verifica, la prima è quella di firma. Con SESSION_SECRET impostato il client secret di Google vale
 * ancora fino a CHIAVE_VECCHIA_FINO, poi solo la chiave propria (change firme-con-chiave-propria).
 */
export function chiaviVerifica(env: Env, ora = Date.now()): string[] {
  return segreti(env, ora).map((s) => perAmbiente(env, s));
}

/**
 * Come chiaviVerifica, ma fino a CHIAVE_VECCHIA_FINO accetta anche i valori firmati prima che la chiave fosse legata
 * all'ambiente. Solo per quelli che durano a lungo (link nelle email, cookie del quiz), mai per gli accessi.
 */
export function chiaviVerificaLunghe(env: Env, ora = Date.now()): string[] {
  return [...chiaviVerifica(env, ora), ...(ora < CHIAVE_VECCHIA_FINO ? segreti(env, ora) : [])];
}

const chiaveHmac = (segreto: string): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', testo.encode(segreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

/** A cosa serve un valore firmato: si verifica solo con lo stesso scopo. */
export type ScopoFirma = 'oauth' | 'recente' | 'adesione' | 'invito' | 'disdici' | 'quiz';

/** Firma un oggetto per uno scopo; scade tra `secondi`. */
export async function firma(
  segreto: string,
  scopo: ScopoFirma,
  dati: Record<string, unknown>,
  secondi: number,
): Promise<string> {
  const corpo = b64url(testo.encode(JSON.stringify({ ...dati, _s: scopo, scade: Date.now() + secondi * 1000 })));
  const sig = await crypto.subtle.sign('HMAC', await chiaveHmac(segreto), testo.encode(corpo));
  return `${corpo}.${b64url(sig)}`;
}

/**
 * Contenuto di un valore firmato, oppure null se la firma non torna, è scaduto, è illeggibile o è nato per un altro
 * scopo. `senzaScopo` accetta anche i valori firmati prima della change accessi-robusti, che non hanno lo scopo: serve
 * solo per quelli che durano a lungo (link di cancellazione già spediti, cookie del quiz di una serata in corso).
 */
export async function verifica<T extends Record<string, unknown>>(
  segreto: string | readonly string[],
  scopo: ScopoFirma,
  valore: string | null | undefined,
  opzioni: { senzaScopo?: boolean } = {},
): Promise<T | null> {
  if (!valore) return null;
  const [corpo, sig, resto] = valore.split('.');
  if (!corpo || !sig || resto !== undefined) return null;
  try {
    // più chiavi solo nel periodo di passaggio a SESSION_SECRET: basta che una torni
    let ok = false;
    for (const s of typeof segreto === 'string' ? [segreto] : segreto)
      if (await crypto.subtle.verify('HMAC', await chiaveHmac(s), daB64url(sig), testo.encode(corpo))) {
        ok = true;
        break;
      }
    if (!ok) return null;
    const dati = JSON.parse(new TextDecoder().decode(daB64url(corpo))) as T & { scade?: unknown; _s?: unknown };
    if (typeof dati.scade !== 'number' || dati.scade < Date.now()) return null;
    if (dati._s !== scopo && !(dati._s === undefined && opzioni.senzaScopo)) return null;
    delete dati._s;
    return dati;
  } catch {
    return null;
  }
}

/** Intestazione Set-Cookie per un cookie temporaneo HttpOnly. */
export const cookieTemporaneo = (nome: string, valore: string, secondi: number): string =>
  `${nome}=${valore}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${secondi}`;

export const cookieVia = (nome: string): string => `${nome}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
