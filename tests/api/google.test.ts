import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { b64url, firma, verifica } from '../../src/worker/lib/firma';
import { CHIAVI, TOKEN, svuotaCacheChiavi } from '../../src/worker/lib/google';
import { hashToken } from '../../src/worker/lib/sessione';
import { chiama } from './helpers';
import { cookieDa, creaDirettivo, creaSocio, entra, richiestaValida, svuota } from './utenti';

// Scenari dalle spec autenticazione, adesione-soci, area-soci e gestione-direttivo (change accesso-google).
// Google è simulato: chiavi RSA generate nel test, endpoint del token e delle chiavi sostituiti da un fetch finto.

const CLIENT = 'client-di-prova.apps.googleusercontent.com';
const segreti = env as unknown as { GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string };

let chiavePrivata: CryptoKey;
let chiaveEstranea: CryptoKey;
let jwkPubblica: JsonWebKey & { kid: string };

const generaRsa = () =>
  crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  ) as Promise<CryptoKeyPair>;

beforeAll(async () => {
  const k = await generaRsa();
  chiavePrivata = k.privateKey;
  jwkPubblica = { ...((await crypto.subtle.exportKey('jwk', k.publicKey)) as JsonWebKey), kid: 'k1' };
  chiaveEstranea = (await generaRsa()).privateKey;
});

async function idToken(claims: Record<string, unknown>, chiave = chiavePrivata): Promise<string> {
  const enc = (o: unknown) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const testa = enc({ alg: 'RS256', kid: 'k1', typ: 'JWT' });
  const corpo = enc(claims);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chiave, new TextEncoder().encode(`${testa}.${corpo}`));
  return `${testa}.${corpo}.${b64url(sig)}`;
}

/** Il token che il finto Google restituirà al prossimo scambio del codice. */
let prossimoToken = '';
let tokenRifiutato = false;

beforeEach(async () => {
  await svuota();
  svuotaCacheChiavi();
  segreti.GOOGLE_CLIENT_ID = CLIENT;
  segreti.GOOGLE_CLIENT_SECRET = 'segreto-di-prova';
  tokenRifiutato = false;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (u === TOKEN)
        return tokenRifiutato
          ? new Response('{"error":"invalid_grant"}', { status: 400 })
          : Response.json({ id_token: prossimoToken });
      if (u === CHIAVI) return Response.json({ keys: [jwkPubblica] }, { headers: { 'cache-control': 'max-age=600' } });
      return new Response('non previsto', { status: 500 });
    }),
  );
});
afterEach(() => {
  delete segreti.GOOGLE_CLIENT_ID;
  delete segreti.GOOGLE_CLIENT_SECRET;
  vi.unstubAllGlobals();
});

const cookieDi = (r: Response, nome: string): string | null => {
  for (const c of r.headers.getSetCookie()) {
    const m = new RegExp(`^${nome}=([^;]*)`).exec(c);
    if (m) return m[1] ? `${nome}=${m[1]}` : null;
  }
  return null;
};

interface Persona {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
}

/**
 * Percorso completo: avvio, conferma su Google e ritorno al sito. `altera` permette di modificare
 * i claim o lo state per simulare risposte manomesse.
 */
async function conGoogle(
  persona: Persona,
  opz: {
    scopo?: string;
    cookie?: string;
    claims?: Record<string, unknown>;
    state?: string;
    chiave?: CryptoKey;
    /** Indirizzo del sito, per provare il dominio del quiz. */
    base?: string;
  } = {},
): Promise<Response> {
  const base = opz.base ?? '';
  const avvio = await chiama(`${base}/api/auth/google?scopo=${opz.scopo ?? 'login'}`, { cookie: opz.cookie });
  expect(avvio.status).toBe(302);
  const dove = new URL(avvio.headers.get('location') ?? '');
  const oauth = cookieDi(avvio, 'tq_oauth') ?? '';
  const ora = Math.floor(Date.now() / 1000);
  prossimoToken = await idToken(
    {
      iss: 'https://accounts.google.com',
      aud: CLIENT,
      exp: ora + 300,
      iat: ora,
      nonce: dove.searchParams.get('nonce'),
      sub: persona.sub ?? 'g-123',
      email: persona.email ?? 'mario@gmail.com',
      email_verified: persona.email_verified ?? true,
      given_name: persona.given_name ?? 'Mario',
      family_name: persona.family_name ?? 'Rossi',
      ...opz.claims,
    },
    opz.chiave,
  );
  const state = opz.state ?? dove.searchParams.get('state') ?? '';
  return chiama(`${base}/api/auth/google/callback?code=codice-finto&state=${state}`, {
    cookie: [oauth, opz.cookie].filter(Boolean).join('; '),
  });
}

const destinazione = (r: Response) => {
  const u = new URL(r.headers.get('location') ?? '');
  return u.pathname + u.search + u.hash;
};

async function collegaGoogle(utenteId: number, sub: string, email: string) {
  await env.DB.prepare("INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', ?, ?)")
    .bind(utenteId, sub, email)
    .run();
}

describe('Avvio del flusso', () => {
  it('reindirizza a Google con state, nonce e PKCE e salva lo stato in un cookie firmato', async () => {
    const r = await chiama('/api/auth/google');
    expect(r.status).toBe(302);
    const u = new URL(r.headers.get('location') ?? '');
    expect(u.origin + u.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(u.searchParams.get('client_id')).toBe(CLIENT);
    expect(u.searchParams.get('redirect_uri')).toBe('https://trequinti.test/api/auth/google/callback');
    expect(u.searchParams.get('scope')).toBe('openid email profile');
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(u.searchParams.get('code_challenge')).toMatch(/^[\w-]{43}$/);
    expect(u.searchParams.get('state')).toMatch(/^[\w-]{43}$/);
    expect(u.searchParams.get('nonce')).toMatch(/^[\w-]{43}$/);
    const c = r.headers.getSetCookie().join('\n');
    expect(c).toMatch(/tq_oauth=[^;]+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=600/);
  });

  it('senza configurazione Google torna al sito e /api/me lo segnala', async () => {
    delete segreti.GOOGLE_CLIENT_ID;
    const r = await chiama('/api/auth/google');
    expect(destinazione(r)).toBe('/area?accesso=non-disponibile');
    expect(await (await chiama('/api/me')).json()).toMatchObject({ google: false });
    segreti.GOOGLE_CLIENT_ID = CLIENT;
    expect(await (await chiama('/api/me')).json()).toMatchObject({ google: true });
  });
});

describe('Accesso con Google', () => {
  it('socio con Google collegato: torna al sito già dentro l area soci', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'lavoro@esempio.it');
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    const r = await conGoogle({});
    expect(destinazione(r)).toBe('/area');
    const sessione = cookieDi(r, '__Host-tq_sessione') ?? '';
    expect(r.headers.getSetCookie().join('\n')).toMatch(
      /__Host-tq_sessione=[A-Za-z0-9]+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000/,
    );
    const me = await (
      await chiama('/api/me', { cookie: sessione })
    ).json<{
      utente: { email: string };
      accesso: unknown;
    }>();
    expect(me.utente.email).toBe('lavoro@esempio.it');
    expect(me.accesso).toEqual({
      password: true,
      google: 'mario@gmail.com',
      google_tutti: ['mario@gmail.com'],
      google_elenco: [{ id: expect.any(Number) as number, email: 'mario@gmail.com' }],
      email_altre: [],
    });
    const u = await env.DB.prepare('SELECT ultimo_accesso, ultimo_metodo FROM utenti WHERE id = ?')
      .bind(s.id)
      .first<{ ultimo_accesso: string | null; ultimo_metodo: string | null }>();
    expect(u?.ultimo_metodo).toBe('google');
    expect(u?.ultimo_accesso).not.toBeNull();
  });

  it('risposta manomessa: state diverso, nessuna sessione', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    const r = await conGoogle({}, { state: 'state-di-un-altro-browser' });
    expect(destinazione(r)).toBe('/area?accesso=errore');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
  });

  it('senza il cookie di avvio il ritorno è rifiutato', async () => {
    const r = await chiama('/api/auth/google/callback?code=x&state=y');
    expect(destinazione(r)).toBe('/area?accesso=errore');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
  });

  it.each([
    ['destinatario errato', { aud: 'altro-client' }],
    ['scaduto', { exp: Math.floor(Date.now() / 1000) - 10 }],
    ['nonce errato', { nonce: 'altro' }],
    ['emittente errato', { iss: 'https://example.com' }],
  ])('identità con %s: rifiutata', async (_n, claims) => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    const r = await conGoogle({}, { claims });
    expect(destinazione(r)).toBe('/area?accesso=errore');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
  });

  it('identità firmata con una chiave non di Google: rifiutata', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    const r = await conGoogle({}, { chiave: chiaveEstranea });
    expect(destinazione(r)).toBe('/area?accesso=errore');
  });

  it('Google rifiuta il codice: nessuna sessione', async () => {
    tokenRifiutato = true;
    const r = await conGoogle({});
    expect(destinazione(r)).toBe('/area?accesso=errore');
  });

  it('annullato su Google: torna con il messaggio', async () => {
    const avvio = await chiama('/api/auth/google');
    const r = await chiama('/api/auth/google/callback?error=access_denied', {
      cookie: cookieDi(avvio, 'tq_oauth') ?? '',
    });
    expect(destinazione(r)).toBe('/area?accesso=annullato');
  });

  it('socio disattivato: accesso negato come per la password', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(s.id).run();
    const r = await conGoogle({});
    expect(destinazione(r)).toBe('/area?accesso=negato');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
  });
});

const idDi = async (email: string): Promise<number> =>
  (await env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(email).first<{ id: number }>())?.id ?? 0;

describe('Area amministrativa del quiz (change quiz-annuale)', () => {
  const QUIZ = 'https://quiz.trequinti.test';
  it('dal dominio del quiz torna su /admin già dentro, con l indirizzo di ritorno del quiz', async () => {
    await creaDirettivo('presidente@esempio.it');
    await collegaGoogle(await idDi('presidente@esempio.it'), 'g-123', 'mario@gmail.com');
    const avvio = await chiama(`${QUIZ}/api/auth/google?scopo=quiz`);
    expect(new URL(avvio.headers.get('location') ?? '').searchParams.get('redirect_uri')).toBe(
      `${QUIZ}/api/auth/google/callback`,
    );
    const r = await conGoogle({}, { scopo: 'quiz', base: QUIZ });
    expect(r.headers.get('location')).toBe(`${QUIZ}/admin`);
    const sessione = cookieDi(r, '__Host-tq_sessione') ?? '';
    const io = await chiama(`${QUIZ}/api/quiz/admin/io`, { cookie: sessione });
    expect(io.status).toBe(200);
  });
  it('sugli altri indirizzi torna su /quiz/admin', async () => {
    await creaDirettivo('presidente@esempio.it');
    await collegaGoogle(await idDi('presidente@esempio.it'), 'g-123', 'mario@gmail.com');
    expect(destinazione(await conGoogle({}, { scopo: 'quiz' }))).toBe('/quiz/admin');
  });
  it('account Google di nessun socio: torna all area del quiz, niente modulo di adesione', async () => {
    const r = await conGoogle({ email: 'sconosciuto@gmail.com' }, { scopo: 'quiz', base: QUIZ });
    expect(r.headers.get('location')).toBe(`${QUIZ}/admin?accesso=non-socio`);
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
  });
});

describe('Collegamento automatico per email verificata', () => {
  it('stessa email (senza distinzione di maiuscole): collega e fa entrare', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'mario@gmail.com');
    const r = await conGoogle({ email: 'Mario@Gmail.com' });
    expect(destinazione(r)).toBe('/area?accesso=collegato');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeTruthy();
    const a = await env.DB.prepare('SELECT utente_id, soggetto FROM accessi_esterni').first();
    expect(a).toEqual({ utente_id: s.id, soggetto: 'g-123' });
  });

  it('casella non gestita da Google: la prima volta il collegamento si fa dal Profilo (change login-robusto)', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'mario@esempio.it');
    const r = await conGoogle({ email: 'mario@esempio.it' });
    expect(destinazione(r)).toBe('/area?accesso=google-da-collegare');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni').first('n')).toBe(0);
    // collegato dal Profilo, poi entra come tutti
    const c = await conGoogle({ email: 'mario@esempio.it' }, { scopo: 'collega', cookie: s.cookie });
    expect(destinazione(c)).toBe('/area/profilo?accesso=google-collegato');
    expect(cookieDi(await conGoogle({ email: 'mario@esempio.it' }), '__Host-tq_sessione')).toBeTruthy();
  });

  it('casella di Google Workspace: si collega da sola (change login-robusto)', async () => {
    const d = await creaDirettivo();
    await creaSocio(d, 'mario@esempio.it');
    const r = await conGoogle({ email: 'mario@esempio.it' }, { claims: { hd: 'esempio.it' } });
    expect(destinazione(r)).toBe('/area?accesso=collegato');
  });

  it('email non verificata: non collega nulla', async () => {
    const d = await creaDirettivo();
    await creaSocio(d, 'mario@gmail.com');
    const r = await conGoogle({ email_verified: false });
    expect(destinazione(r)).toBe('/associazione?accesso=non-socio#adesione');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni').first('n')).toBe(0);
  });

  it('email diversa: non collega nulla e propone le due possibilità con il modulo precompilato', async () => {
    const d = await creaDirettivo();
    await creaSocio(d, 'lavoro@esempio.it');
    const r = await conGoogle({});
    expect(destinazione(r)).toBe('/associazione?accesso=non-socio#adesione');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni').first('n')).toBe(0);
    const adesione = cookieDi(r, 'tq_google_adesione') ?? '';
    const dati = await (await chiama('/api/auth/google/adesione', { cookie: adesione })).json();
    expect(dati).toEqual({ dati: { nome: 'Mario', cognome: 'Rossi', email: 'mario@gmail.com' } });
  });

  it('password temporanea mai usata: entra con Google senza doverla cambiare', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'mario@gmail.com', { cambia: false });
    const r = await conGoogle({});
    expect(destinazione(r)).toBe('/area?accesso=collegato');
    const cookie = [cookieDi(r, '__Host-tq_sessione'), cookieDi(r, 'tq_google_recente')].join('; ');
    const me = await (
      await chiama('/api/me', { cookie })
    ).json<{
      utente: { cambio_password: number };
      accesso: unknown;
    }>();
    expect(me.utente.cambio_password).toBe(0);
    expect(me.accesso).toEqual({
      password: false,
      google: 'mario@gmail.com',
      google_tutti: ['mario@gmail.com'],
      google_elenco: [{ id: expect.any(Number) as number, email: 'mario@gmail.com' }],
      email_altre: [],
    });
    // le API dell'area soci non chiedono più il cambio della temporanea, che non vale più
    expect((await chiama('/api/mie', { cookie })).status).toBe(200);
    const vecchia = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'mario@gmail.com', password: s.password },
    });
    expect(vecchia.status).toBe(401);
    // dal Profilo imposta una password sua
    const p = await chiama('/api/password', { method: 'POST', cookie, body: { nuova: 'la-mia-password' } });
    expect(p.status).toBe(200);
  });

  it('il socio ha già un altro Google con la stessa email: non collega il secondo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'mario@gmail.com');
    await collegaGoogle(s.id, 'g-vecchio', 'mario@gmail.com');
    const r = await conGoogle({});
    expect(destinazione(r)).toBe('/area?accesso=altro-google');
  });

  it('secondo account Google con una email secondaria: collegato alla stessa persona (persone-email-ruoli)', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'mario@associazione.it');
    await collegaGoogle(s.id, 'g-lavoro', 'mario@associazione.it');
    await env.DB.prepare("INSERT INTO email_utenti (email, utente_id) VALUES ('mario@gmail.com', ?)").bind(s.id).run();
    const r = await conGoogle({ sub: 'g-personale', email: 'mario@gmail.com' });
    expect(destinazione(r)).toBe('/area?accesso=collegato');
    const g = await env.DB.prepare('SELECT soggetto FROM accessi_esterni WHERE utente_id = ? ORDER BY id')
      .bind(s.id)
      .all<{ soggetto: string }>();
    expect(g.results.map((x) => x.soggetto)).toEqual(['g-lavoro', 'g-personale']);
    const me = await (
      await chiama('/api/me', { cookie: cookieDi(r, '__Host-tq_sessione') ?? '' })
    ).json<{ accesso: unknown }>();
    expect(me.accesso).toEqual({
      password: true,
      google: 'mario@associazione.it',
      google_tutti: ['mario@associazione.it', 'mario@gmail.com'],
      google_elenco: [
        { id: expect.any(Number) as number, email: 'mario@associazione.it' },
        { id: expect.any(Number) as number, email: 'mario@gmail.com' },
      ],
      email_altre: ['mario@gmail.com'],
    });
  });
});

describe('Collegamento e scollegamento dal Profilo', () => {
  it('collega un Google con email diversa', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'lavoro@esempio.it');
    const r = await conGoogle({}, { scopo: 'collega', cookie: s.cookie });
    expect(destinazione(r)).toBe('/area/profilo?accesso=google-collegato');
    const me = await (await chiama('/api/me', { cookie: s.cookie })).json<{ accesso: unknown }>();
    expect(me.accesso).toEqual({
      password: true,
      google: 'mario@gmail.com',
      google_tutti: ['mario@gmail.com'],
      google_elenco: [{ id: expect.any(Number) as number, email: 'mario@gmail.com' }],
      email_altre: [],
    });
  });

  it('Google già usato da un altro socio: rifiutato con un messaggio chiaro', async () => {
    const d = await creaDirettivo();
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    await collegaGoogle(a.id, 'g-123', 'mario@gmail.com');
    const r = await conGoogle({}, { scopo: 'collega', cookie: b.cookie });
    expect(destinazione(r)).toBe('/area/profilo?accesso=google-gia-usato');
    expect(await env.DB.prepare('SELECT utente_id FROM accessi_esterni').first('utente_id')).toBe(a.id);
  });

  it('collega senza sessione: rifiutato', async () => {
    const r = await chiama('/api/auth/google?scopo=collega');
    expect(destinazione(r)).toBe('/area?accesso=errore');
  });

  it('scollega se resta la password', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    const r = await chiama('/api/collegamenti/google', { method: 'DELETE', cookie: s.cookie });
    expect(r.status).toBe(200);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni').first('n')).toBe(0);
  });
});

/** Richiesta di adesione avviata con Google e approvata: restituisce id del socio e cookie della sessione Google. */
async function socioSoloGoogle(d: string) {
  const r = await conGoogle({}, { scopo: 'adesione' });
  expect(destinazione(r)).toBe('/associazione?accesso=google#adesione');
  const adesione = cookieDi(r, 'tq_google_adesione') ?? '';
  const inv = await chiama('/api/richiesta', {
    method: 'POST',
    cookie: adesione,
    body: richiestaValida({ email: 'mario@gmail.com', con_google: '1' }),
  });
  expect(inv.status).toBe(200);
  const id = await env.DB.prepare('SELECT id FROM richieste').first<number>('id');
  const ap = await chiama(`/api/admin/richieste/${id}/approva`, { method: 'POST', cookie: d });
  expect(ap.status).toBe(200);
  const dentro = await conGoogle({});
  expect(destinazione(dentro)).toBe('/area');
  const cookie = [cookieDi(dentro, '__Host-tq_sessione'), cookieDi(dentro, 'tq_google_recente')].join('; ');
  const uid = await env.DB.prepare("SELECT id FROM utenti WHERE email = 'mario@gmail.com'").first<number>('id');
  return { uid: uid ?? 0, cookie, approvazione: await ap.json() };
}

describe('Adesione e approvazione con Google', () => {
  it('la richiesta tiene l email di Google e l account; in attesa finché il direttivo non approva', async () => {
    await creaDirettivo();
    const r = await conGoogle({}, { scopo: 'adesione' });
    const adesione = cookieDi(r, 'tq_google_adesione') ?? '';
    const inv = await chiama('/api/richiesta', {
      method: 'POST',
      cookie: adesione,
      body: richiestaValida({ email: 'mario@gmail.com', con_google: '1' }),
    });
    expect(inv.status).toBe(200);
    expect(inv.headers.get('set-cookie')).toMatch(/^tq_google_adesione=;.*Max-Age=0/);
    const riga = await env.DB.prepare('SELECT email, google_sub, google_email FROM richieste').first();
    expect(riga).toEqual({ email: 'mario@gmail.com', google_sub: 'g-123', google_email: 'mario@gmail.com' });
    const di_nuovo = await conGoogle({});
    expect(destinazione(di_nuovo)).toBe('/area?accesso=in-attesa');
    expect(cookieDi(di_nuovo, '__Host-tq_sessione')).toBeNull();
  });

  // change limiti-moduli-pubblici: su un dispositivo condiviso il cookie può essere di un'altra persona
  it('modulo compilato a mano con il cookie Google di un altro: resta la sua email e nessun account collegato', async () => {
    const r = await conGoogle({}, { scopo: 'adesione' });
    const inv = await chiama('/api/richiesta', {
      method: 'POST',
      cookie: cookieDi(r, 'tq_google_adesione') ?? '',
      body: richiestaValida({ email: 'lucia@esempio.it' }),
    });
    expect(inv.status).toBe(200);
    expect(inv.headers.get('set-cookie')).toMatch(/^tq_google_adesione=;.*Max-Age=0/);
    expect(await env.DB.prepare('SELECT email, google_sub, google_email FROM richieste').first()).toEqual({
      email: 'lucia@esempio.it',
      google_sub: null,
      google_email: null,
    });
  });

  it('modulo con Google e un’email diversa da quella verificata: errore sul campo, nulla salvato', async () => {
    const r = await conGoogle({}, { scopo: 'adesione' });
    const inv = await chiama('/api/richiesta', {
      method: 'POST',
      cookie: cookieDi(r, 'tq_google_adesione') ?? '',
      body: richiestaValida({ email: 'lucia@esempio.it', con_google: '1' }),
    });
    expect(inv.status).toBe(400);
    expect((await inv.json<{ campo: string }>()).campo).toBe('email');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM richieste').first('n')).toBe(0);
  });

  it('email non verificata da Google: la domanda non si collega a quell’account', async () => {
    const r = await conGoogle({ email_verified: false }, { scopo: 'adesione' });
    const inv = await chiama('/api/richiesta', {
      method: 'POST',
      cookie: cookieDi(r, 'tq_google_adesione') ?? '',
      body: richiestaValida({ email: 'lucia@esempio.it', con_google: '1' }),
    });
    expect(inv.status).toBe(200);
    expect(await env.DB.prepare('SELECT google_sub FROM richieste').first('google_sub')).toBeNull();
  });

  it('"Non sono io" toglie i dati di Google dal browser', async () => {
    const r = await chiama('/api/auth/google/adesione', { method: 'DELETE' });
    expect(r.status).toBe(200);
    expect(r.headers.get('set-cookie')).toMatch(/^tq_google_adesione=;.*Max-Age=0/);
  });

  it('approvazione: collega Google, nessuna password temporanea', async () => {
    const d = await creaDirettivo();
    const { approvazione, cookie } = await socioSoloGoogle(d);
    expect(approvazione).toEqual({ ok: true, email: 'mario@gmail.com', nome: 'Mario', google: true });
    const me = await (
      await chiama('/api/me', { cookie })
    ).json<{ utente: { cambio_password: number }; accesso: unknown }>();
    expect(me.utente.cambio_password).toBe(0);
    expect(me.accesso).toEqual({
      password: false,
      google: 'mario@gmail.com',
      google_tutti: ['mario@gmail.com'],
      google_elenco: [{ id: expect.any(Number) as number, email: 'mario@gmail.com' }],
      email_altre: [],
    });
  });

  it('approvazione rifiutata se l account Google è già di un altro socio', async () => {
    const d = await creaDirettivo();
    const r = await conGoogle({}, { scopo: 'adesione' });
    await chiama('/api/richiesta', {
      method: 'POST',
      cookie: cookieDi(r, 'tq_google_adesione') ?? '',
      body: richiestaValida({ email: 'mario@gmail.com', con_google: '1' }),
    });
    const s = await creaSocio(d, 'altro@esempio.it');
    await collegaGoogle(s.id, 'g-123', 'mario@gmail.com');
    const id = await env.DB.prepare('SELECT id FROM richieste').first<number>('id');
    const ap = await chiama(`/api/admin/richieste/${id}/approva`, { method: 'POST', cookie: d });
    expect(ap.status).toBe(400);
  });
});

describe('Account senza password', () => {
  it('il login con password fallisce come per credenziali errate', async () => {
    const d = await creaDirettivo();
    await socioSoloGoogle(d);
    const r = await chiama('/api/login', { method: 'POST', body: { email: 'mario@gmail.com', password: 'qualsiasi' } });
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ errore: 'Email o password non corretti.' });
  });

  it('impostare la prima password entro 10 minuti da un accesso Google', async () => {
    const d = await creaDirettivo();
    const { cookie } = await socioSoloGoogle(d);
    const r = await chiama('/api/password', { method: 'POST', cookie, body: { nuova: 'la-mia-password' } });
    expect(r.status).toBe(200);
    const login = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'mario@gmail.com', password: 'la-mia-password' },
    });
    expect(login.status).toBe(200);
    expect(cookieDa(login)).toBeTruthy();
  });

  it('senza un accesso Google recente la prima password non si imposta', async () => {
    const d = await creaDirettivo();
    const { cookie } = await socioSoloGoogle(d);
    const soloSessione = cookie.split('; ')[0] ?? '';
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: soloSessione,
      body: { nuova: 'la-mia-password' },
    });
    expect(r.status).toBe(403);
    // un cookie di un altro utente non vale
    const altro = await firma('produzione:segreto-di-prova', 'recente', { uid: 999 }, 600);
    const r2 = await chiama('/api/password', {
      method: 'POST',
      cookie: `${soloSessione}; tq_google_recente=${altro}`,
      body: { nuova: 'la-mia-password' },
    });
    expect(r2.status).toBe(403);
  });

  it('ultimo metodo: scollegare Google è rifiutato', async () => {
    const d = await creaDirettivo();
    const { cookie } = await socioSoloGoogle(d);
    const r = await chiama('/api/collegamenti/google', { method: 'DELETE', cookie });
    expect(r.status).toBe(400);
    expect(await r.json<{ errore: string }>()).toMatchObject({
      errore: expect.stringMatching(/imposta prima una password/),
    });
  });
});

describe('Metodi di accesso nel pannello del direttivo', () => {
  it('l elenco soci indica password e Google', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await collegaGoogle(s.id, 'g-9', 'socio@gmail.com');
    const lista = await (
      await chiama('/api/admin/soci', { cookie: d })
    ).json<{ id: number; ha_password: number; google: number; google_email: string | null }[]>();
    expect(lista.find((x) => x.id === s.id)).toMatchObject({
      ha_password: 1,
      google: 1,
      google_email: 'socio@gmail.com',
    });
  });

  it('telefono perso: sessioni chiuse e password temporanea se il socio non ne ha una', async () => {
    const d = await creaDirettivo();
    const { uid, cookie } = await socioSoloGoogle(d);
    const r = await chiama(`/api/admin/soci/${uid}/collegamenti/google`, { method: 'DELETE', cookie: d });
    expect(r.status).toBe(200);
    const cred = await r.json<{ password: string }>();
    expect(cred.password).toMatch(/^[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}-[a-zA-Z2-9]{4}$/);
    expect(await (await chiama('/api/me', { cookie })).json()).toMatchObject({ utente: null });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni').first('n')).toBe(0);
    const login = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'mario@gmail.com', password: cred.password },
    });
    expect(login.status).toBe(200);
  });

  it('rimozione per un socio con password: la vecchia smette di valere e Google non si ricollega da solo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'mario@gmail.com');
    expect(destinazione(await conGoogle({}))).toBe('/area?accesso=collegato');
    const r = await chiama(`/api/admin/soci/${s.id}/collegamenti/google`, { method: 'DELETE', cookie: d });
    const { password } = await r.json<{ password: string }>();
    expect(password).toMatch(/^[a-zA-Z2-9]{4}-/);
    expect(await (await chiama('/api/me', { cookie: s.cookie })).json()).toMatchObject({ utente: null });
    const vecchia = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'mario@gmail.com', password: s.password },
    });
    expect(vecchia.status).toBe(401);
    const ancora = await conGoogle({});
    expect(destinazione(ancora)).toBe('/area?accesso=google-spento');
    expect(cookieDi(ancora, '__Host-tq_sessione')).toBeNull();
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni').first('n')).toBe(0);
    // dal Profilo, dopo aver scelto una password, Google si ricollega e torna quello di prima
    let cookie = await entra('mario@gmail.com', password);
    await chiama('/api/password', { method: 'POST', cookie, body: { vecchia: password, nuova: 'nuova-password-1' } });
    cookie = await entra('mario@gmail.com', 'nuova-password-1');
    expect(destinazione(await conGoogle({}, { scopo: 'collega', cookie }))).toBe(
      '/area/profilo?accesso=google-collegato',
    );
    expect(await env.DB.prepare('SELECT google_auto FROM utenti WHERE id = ?').bind(s.id).first('google_auto')).toBe(1);
  });

  it('"Nuova password" funziona anche per chi ha solo Google', async () => {
    const d = await creaDirettivo();
    const { uid } = await socioSoloGoogle(d);
    const r = await chiama(`/api/admin/soci/${uid}/reset`, { method: 'POST', cookie: d });
    const { password } = await r.json<{ password: string }>();
    const login = await chiama('/api/login', { method: 'POST', body: { email: 'mario@gmail.com', password } });
    expect(login.status).toBe(200);
  });
});

describe('Primo accesso con Google dal link dell email (change email-primo-accesso)', () => {
  /** Socio mai entrato con un invito già inviato; restituisce id e cookie tq_invito lasciato dalla verifica. */
  async function invitato(email = 'lavoro@esempio.it'): Promise<{ id: number; invito: string; token: string }> {
    const d = await creaDirettivo();
    const s = await creaSocio(d, email, { cambia: false });
    const token = 'token-di-prova-'.padEnd(43, 'x');
    await env.DB.prepare(
      "INSERT INTO inviti (utente_id, stato, token_hash, origine, inviato, scade) VALUES (?, 'inviato', ?, 'https://trequinti.test', datetime('now'), datetime('now', '+7 days'))",
    )
      .bind(s.id, await hashToken(token))
      .run();
    const v = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } });
    expect(await v.json()).toMatchObject({ ok: true, google: true });
    return { id: s.id, invito: cookieDi(v, 'tq_invito') ?? '', token };
  }

  it('Google con email diversa: collegato al socio dell invito, che entra', async () => {
    const { id, invito, token } = await invitato();
    const r = await conGoogle({ sub: 'g-777', email: 'mario@gmail.com' }, { scopo: 'invito', cookie: invito });
    expect(destinazione(r)).toBe('/area?accesso=collegato');
    const cookie = cookieDi(r, '__Host-tq_sessione') ?? '';
    const me = await (await chiama('/api/me', { cookie })).json<{ utente: { id: number; cambio_password: number } }>();
    expect(me.utente).toMatchObject({ id, cambio_password: 0 });
    expect(await env.DB.prepare('SELECT stato FROM inviti').first('stato')).toBe('usato');
    // il link non vale più
    const di_nuovo = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } });
    expect(await di_nuovo.json()).toMatchObject({ codice: 'usato' });
    // da ora entra anche dal login normale con Google
    expect(destinazione(await conGoogle({ sub: 'g-777', email: 'mario@gmail.com' }))).toBe('/area');
  });

  it('Google già di un altro socio: rifiutato e il link resta valido', async () => {
    const { invito, token } = await invitato();
    const altro = await env.DB.prepare('SELECT id FROM utenti WHERE ruolo = ?')
      .bind('direttivo')
      .first<{ id: number }>();
    await collegaGoogle(altro?.id ?? 0, 'g-altro', 'altro@gmail.com');
    const r = await conGoogle({ sub: 'g-altro', email: 'altro@gmail.com' }, { scopo: 'invito', cookie: invito });
    expect(destinazione(r)).toBe('/primo-accesso?accesso=google-gia-usato');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
    expect((await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } })).status).toBe(200);
  });

  it('senza il cookie dell invito non parte nulla', async () => {
    const r = await chiama('/api/auth/google?scopo=invito');
    expect(destinazione(r)).toBe('/primo-accesso?accesso=invito-scaduto');
  });

  it('invito scaduto nel frattempo: nessuna sessione', async () => {
    const { invito } = await invitato();
    await env.DB.prepare("UPDATE inviti SET scade = datetime('now', '-1 minute')").run();
    const r = await conGoogle({ sub: 'g-777' }, { scopo: 'invito', cookie: invito });
    expect(destinazione(r)).toBe('/primo-accesso?accesso=invito-scaduto');
    expect(cookieDi(r, '__Host-tq_sessione')).toBeNull();
  });
});

describe('Cookie firmati', () => {
  it('rifiuta firme manomesse e valori scaduti', async () => {
    const v = await firma('k', 'oauth', { a: 1 }, 60);
    expect(await verifica('k', 'oauth', v)).toEqual({ a: 1, scade: expect.any(Number) });
    expect(await verifica('altra', 'oauth', v)).toBeNull();
    const [corpo, sig] = v.split('.');
    const finto = b64url(new TextEncoder().encode(JSON.stringify({ a: 2, _s: 'oauth', scade: Date.now() + 6e4 })));
    expect(await verifica('k', 'oauth', `${finto}.${sig}`)).toBeNull();
    expect(await verifica('k', 'oauth', `${corpo}`)).toBeNull();
    expect(await verifica('k', 'oauth', await firma('k', 'oauth', { a: 1 }, -1))).toBeNull();
  });

  // change accessi-robusti: un valore firmato vale solo per il suo scopo
  it('un valore firmato per uno scopo non vale per un altro', async () => {
    const v = await firma('k', 'oauth', { uid: 7 }, 60);
    expect(await verifica('k', 'recente', v)).toBeNull();
    expect(await verifica('k', 'recente', v, { senzaScopo: true })).toBeNull();
  });

  it('i valori senza scopo valgono solo dove sono ammessi', async () => {
    const corpo = b64url(new TextEncoder().encode(JSON.stringify({ i: 1, e: 'a@b.it', scade: Date.now() + 6e4 })));
    const chiave = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode('k'),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const vecchio = `${corpo}.${b64url(await crypto.subtle.sign('HMAC', chiave, new TextEncoder().encode(corpo)))}`;
    expect(await verifica('k', 'disdici', vecchio)).toBeNull();
    expect(await verifica('k', 'disdici', vecchio, { senzaScopo: true })).toMatchObject({ i: 1, e: 'a@b.it' });
  });
});

describe('Accesso Google recente e collegamento (change accessi-robusti)', () => {
  it('il cookie per collegare Google non vale come accesso Google recente', async () => {
    const d = await creaDirettivo();
    const { cookie } = await socioSoloGoogle(d);
    const soloSessione = cookie.split('; ')[0] ?? '';
    const avvio = await chiama('/api/auth/google?scopo=collega', { cookie: soloSessione });
    const oauth = (cookieDi(avvio, 'tq_oauth') ?? '').replace('tq_oauth=', '');
    expect(oauth).not.toBe('');
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: `${soloSessione}; tq_google_recente=${oauth}`,
      body: { nuova: 'una-password-mia' },
    });
    expect(r.status).toBe(403);
  });

  it('collegare Google chiede un accesso fatto negli ultimi 15 minuti', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'lavoro@esempio.it');
    await env.DB.prepare('UPDATE sessioni SET creata = ? WHERE utente_id = ?')
      .bind(Date.now() - 20 * 60 * 1000, s.id)
      .run();
    const r = await chiama('/api/auth/google?scopo=collega', { cookie: s.cookie });
    expect(destinazione(r)).toBe('/area/profilo?accesso=riaccedi');
    expect(cookieDi(r, 'tq_oauth')).toBeNull();
  });

  it('con la password temporanea non si collega Google', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'lavoro@esempio.it');
    await env.DB.prepare('UPDATE utenti SET cambio_password = 1 WHERE id = ?').bind(s.id).run();
    const r = await chiama('/api/auth/google?scopo=collega', { cookie: s.cookie });
    expect(destinazione(r)).toBe('/area?accesso=errore');
  });
});
