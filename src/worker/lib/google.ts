import { b64url, daB64url } from './firma';

// OpenID Connect con Google (change accesso-google, design punti 1 e 2): flusso "authorization code" con PKCE,
// verifica dell'id_token con le chiavi pubbliche di Google e Web Crypto, senza SDK.

export const AUTORIZZAZIONE = 'https://accounts.google.com/o/oauth2/v2/auth';
export const TOKEN = 'https://oauth2.googleapis.com/token';
export const CHIAVI = 'https://www.googleapis.com/oauth2/v3/certs';
const EMITTENTI = ['https://accounts.google.com', 'accounts.google.com'];

/** Identità ricevuta da Google, già verificata. */
export interface IdentitaGoogle {
  sub: string;
  email: string | null;
  email_verificata: boolean;
  /**
   * Google gestisce davvero quella casella (Gmail o Google Workspace, change login-robusto). Per le altre l'email è
   * stata verificata una volta sola e la casella può essere passata ad altri.
   */
  email_google: boolean;
  nome: string;
  cognome: string;
}

export const googleConfigurato = (env: Env): boolean => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

export const indirizzoRitorno = (url: string): string => new URL('/api/auth/google/callback', url).toString();

/** Valore casuale in base64url (32 byte). */
export const casualeUrl = (): string => b64url(crypto.getRandomValues(new Uint8Array(32)));

export async function sfidaPkce(verificatore: string): Promise<string> {
  return b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificatore)));
}

export async function urlAutorizzazione(
  env: Env,
  url: string,
  p: { state: string; nonce: string; verificatore: string },
): Promise<string> {
  const q = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID ?? '',
    redirect_uri: indirizzoRitorno(url),
    response_type: 'code',
    scope: 'openid email profile',
    state: p.state,
    nonce: p.nonce,
    code_challenge: await sfidaPkce(p.verificatore),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${AUTORIZZAZIONE}?${q.toString()}`;
}

/** Scambia il codice ricevuto con l'id_token; null se Google rifiuta. */
export async function scambiaCodice(
  env: Env,
  url: string,
  codice: string,
  verificatore: string,
): Promise<string | null> {
  const r = await fetch(TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: codice,
      client_id: env.GOOGLE_CLIENT_ID ?? '',
      client_secret: env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri: indirizzoRitorno(url),
      grant_type: 'authorization_code',
      code_verifier: verificatore,
    }).toString(),
  });
  if (!r.ok) return null;
  const d: { id_token?: unknown } = await r.json();
  return typeof d.id_token === 'string' ? d.id_token : null;
}

interface Jwk extends JsonWebKey {
  kid?: string;
}

// chiavi pubbliche di Google in memoria, per il tempo indicato da Google (cache-control max-age)
let cacheChiavi: { chiavi: Jwk[]; scade: number } | null = null;

/** Svuota la cache delle chiavi (per i test). */
export const svuotaCacheChiavi = (): void => {
  cacheChiavi = null;
};

async function chiavi(forza = false): Promise<Jwk[]> {
  if (!forza && cacheChiavi && cacheChiavi.scade > Date.now()) return cacheChiavi.chiavi;
  const r = await fetch(CHIAVI);
  if (!r.ok) throw new Error('Chiavi di Google non disponibili');
  const d: { keys?: Jwk[] } = await r.json();
  const eta = /max-age=(\d+)/.exec(r.headers.get('cache-control') ?? '');
  cacheChiavi = { chiavi: d.keys ?? [], scade: Date.now() + Number(eta?.[1] ?? 3600) * 1000 };
  return cacheChiavi.chiavi;
}

const json = (parte: string): Record<string, unknown> =>
  JSON.parse(new TextDecoder().decode(daB64url(parte))) as Record<string, unknown>;

/**
 * Verifica l'id_token: firma RS256 con le chiavi di Google, emittente, destinatario (client id),
 * scadenza e nonce. Restituisce l'identità oppure null.
 */
export async function verificaIdToken(env: Env, token: string, nonce: string): Promise<IdentitaGoogle | null> {
  const parti = token.split('.');
  if (parti.length !== 3) return null;
  const [testa, corpo, firma] = parti as [string, string, string];
  let h: Record<string, unknown>;
  let p: Record<string, unknown>;
  try {
    h = json(testa);
    p = json(corpo);
  } catch {
    return null;
  }
  if (h.alg !== 'RS256' || typeof h.kid !== 'string') return null;
  let jwk = (await chiavi()).find((k) => k.kid === h.kid);
  // Google ruota le chiavi: se il kid è nuovo si riscaricano una volta
  if (!jwk) jwk = (await chiavi(true)).find((k) => k.kid === h.kid);
  if (!jwk) return null;
  const chiave = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  let valida: boolean;
  try {
    valida = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      chiave,
      daB64url(firma),
      new TextEncoder().encode(`${testa}.${corpo}`),
    );
  } catch {
    return null;
  }
  if (!valida) return null;
  if (typeof p.iss !== 'string' || !EMITTENTI.includes(p.iss)) return null;
  if (p.aud !== env.GOOGLE_CLIENT_ID) return null;
  if (typeof p.exp !== 'number' || p.exp * 1000 < Date.now()) return null;
  if (p.nonce !== nonce) return null;
  if (typeof p.sub !== 'string' || !p.sub) return null;
  const email = typeof p.email === 'string' ? p.email.trim().toLowerCase() : null;
  const verificata = p.email_verified === true || p.email_verified === 'true';
  return {
    sub: p.sub,
    email,
    email_verificata: verificata,
    email_google: verificata && (!!email?.endsWith('@gmail.com') || (typeof p.hd === 'string' && p.hd !== '')),
    nome: typeof p.given_name === 'string' ? p.given_name.slice(0, 80) : '',
    cognome: typeof p.family_name === 'string' ? p.family_name.slice(0, 80) : '',
  };
}
