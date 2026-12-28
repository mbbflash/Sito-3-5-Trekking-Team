import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { emailNelGiro, inviaCoda, PER_GIRO, pulisciInviti } from '../../src/worker/inviti';
import { GMAIL_URL, SCOPE_GMAIL, svuotaCacheToken } from '../../src/worker/lib/email';
import { annoRoma } from '../../src/shared/testo';
import { chiama } from './helpers';
import { cookieDa, creaDirettivo, creaSocio, entra, svuota, traGiorni } from './utenti';

// Scenari dalle spec autenticazione (primo accesso da link d'invito), gestione-direttivo (email di primo accesso,
// invio con Gmail) e privacy (pulizia), change email-primo-accesso ed email-con-gmail. Il token di Google e l'API
// Gmail sono simulati con un fetch finto, che controlla la firma del JWT e decodifica il messaggio MIME.

const segreti = env as unknown as Record<string, string | undefined>;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface EmailInviata {
  to: string[];
  from: string;
  reply_to: string;
  subject: string;
  text: string;
  html: string;
  /** Account di servizio (iss) e utente impersonato (sub) del token usato. */
  iss: string;
  sub: string;
}
let inviate: EmailInviata[] = [];
let rispostaGmail: () => Response = () => Response.json({ id: 'email-finta' });
let rispostaToken: (() => Response) | null = null;
let richiesteToken = 0;

const da64 = (s: string): Uint8Array =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const testo64 = (s: string): string => new TextDecoder().decode(da64(s.replace(/\s+/g, '')));
const pem = (der: ArrayBuffer): string => {
  let b = '';
  for (const x of new Uint8Array(der)) b += String.fromCharCode(x);
  return `-----BEGIN PRIVATE KEY-----\n${btoa(b)}\n-----END PRIVATE KEY-----`;
};

/** Intestazione decodificata (RFC 2047 in base64, come la scrive il sito). */
const intestazione = (testa: string, nome: string): string => {
  const v =
    new RegExp(`^${nome}: (.*)$`, 'mi').exec(testa.replace(/\r\n[ \t]+/g, ' ').replace(/\?= =\?/g, '?==?'))?.[1] ?? '';
  return v.replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b: string) => testo64(b));
};

/** Decodifica il messaggio MIME mandato a Gmail: intestazioni e parti testo e HTML. */
function leggiMime(raw: string, iss: string, sub: string): EmailInviata {
  const [testa = '', ...resto] = raw.split('\r\n\r\n');
  const confine = /boundary="([^"]+)"/.exec(testa)?.[1] ?? '';
  const parti = resto.join('\r\n\r\n').split(`--${confine}`);
  const parte = (tipo: string): string => {
    const p = parti.find((x) => x.includes(`Content-Type: ${tipo}`)) ?? '';
    return testo64(p.split('\r\n\r\n')[1] ?? '').replace(/\r\n/g, '\n');
  };
  return {
    to: [intestazione(testa, 'To')],
    from: intestazione(testa, 'From'),
    reply_to: intestazione(testa, 'Reply-To'),
    subject: intestazione(testa, 'Subject'),
    text: parte('text/plain'),
    html: parte('text/html'),
    iss,
    sub,
  };
}

let chiavePubblica: CryptoKey;
let chiavePrivata = '';

beforeAll(async () => {
  const coppia = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  chiavePubblica = coppia.publicKey;
  chiavePrivata = pem((await crypto.subtle.exportKey('pkcs8', coppia.privateKey)) as ArrayBuffer);
});

beforeEach(async () => {
  await svuota();
  svuotaCacheToken();
  inviate = [];
  richiesteToken = 0;
  rispostaGmail = () => Response.json({ id: 'email-finta' });
  rispostaToken = null;
  segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
  segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GMAIL_SA_KEY = chiavePrivata;
  // token rilasciati dal finto Google: access token -> (iss, sub)
  const rilasciati = new Map<string, { iss: string; sub: string }>();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (u === TOKEN_URL) {
        richiesteToken++;
        const jwt = new URLSearchParams(String(init?.body)).get('assertion') ?? '';
        const [h = '', c = '', f = ''] = jwt.split('.');
        const valida = await crypto.subtle.verify(
          'RSASSA-PKCS1-v1_5',
          chiavePubblica,
          da64(f),
          new TextEncoder().encode(`${h}.${c}`),
        );
        expect(valida).toBe(true);
        const corpo = JSON.parse(testo64(c)) as { iss: string; sub: string; scope: string };
        expect(corpo.scope).toBe(SCOPE_GMAIL);
        if (rispostaToken) return rispostaToken();
        const accesso = `accesso-${richiesteToken}`;
        rilasciati.set(accesso, { iss: corpo.iss, sub: corpo.sub });
        return Response.json({ access_token: accesso, expires_in: 3600 });
      }
      if (u !== GMAIL_URL) return new Response('non previsto', { status: 500 });
      const chi = rilasciati.get(new Headers(init?.headers).get('authorization')?.replace('Bearer ', '') ?? '');
      expect(chi).toBeTruthy();
      const r = rispostaGmail();
      const { raw } = JSON.parse(String(init?.body)) as { raw: string };
      if (r.ok) inviate.push(leggiMime(testo64(raw), chi?.iss ?? '', chi?.sub ?? ''));
      return r;
    }),
  );
});
afterEach(() => {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GMAIL_SA_EMAIL;
  delete segreti.GMAIL_SA_KEY;
  delete segreti.EMAIL_MITTENTE;
  delete segreti.EMAIL_RISPONDI_A;
  vi.unstubAllGlobals();
});

/** Socio "Mai entrato": password temporanea mai cambiata, come quelli creati dal foglio soci. */
async function socioMaiEntrato(direttivo: string, email = 'nuovo@esempio.it', quota: number | null = annoRoma()) {
  const s = await creaSocio(direttivo, email, { cambia: false });
  await env.DB.prepare('UPDATE utenti SET quota_anno = ? WHERE id = ?').bind(quota, s.id).run();
  return s.id;
}

const tokenDa = (e: EmailInviata | undefined): string => {
  const m = /\/primo-accesso\?t=([\w-]+)/.exec(e?.text ?? '');
  expect(m?.[1]).toBeTruthy();
  return m?.[1] ?? '';
};

const invita = (direttivo: string, id: number) =>
  chiama(`/api/admin/soci/${id}/invito`, { method: 'POST', cookie: direttivo });

describe('Email di primo accesso al singolo socio', () => {
  it('invia l email con il link e l elenco mostra "inviato"', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    const r = await invita(d, id);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, stato: 'inviato' });
    expect(inviate).toHaveLength(1);
    const e = inviate[0];
    expect(e?.to).toEqual(['nuovo@esempio.it']);
    expect(e?.from).toBe('3/5 Trekking Team <noreply@trequintitrekking.it>');
    expect(e?.reply_to).toBe('trequintitrekking@gmail.com');
    expect(e?.subject).toBe("Il tuo accesso all'area soci di 3/5 Trekking Team");
    // nota dell'email automatica in fondo, nel testo e nell'HTML (change email-automatiche)
    const nota =
      "Questa è un'email automatica, non serve rispondere. Per qualsiasi domanda scrivi a trequintitrekking@gmail.com.";
    expect(e?.text.trimEnd().endsWith(nota)).toBe(true);
    expect(e?.html).toContain(nota.replace("'", '&#39;'));
    expect(e?.text).not.toContain('rispondendo a questa email');
    expect(e?.text).toContain('https://trequinti.test/primo-accesso?t=');
    expect(e?.text).toContain('Ciao Mario');
    expect(e?.html).toContain('Crea il tuo accesso');
    // spedita a nome dell'utente Workspace, con l'account di servizio dei fogli
    expect(e).toMatchObject({ iss: 'sito@progetto.iam.gserviceaccount.com', sub: 'noreply@trequintitrekking.it' });
    // nel database c'è solo l'impronta del token, non il token
    const riga = await env.DB.prepare('SELECT token_hash, stato, scade FROM inviti').first<Record<string, string>>();
    expect(riga?.stato).toBe('inviato');
    expect(riga?.token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(riga?.token_hash).not.toContain(tokenDa(e));
    const elenco = await (await chiama('/api/admin/soci', { cookie: d })).json<Record<string, unknown>[]>();
    expect(elenco.find((s) => s.id === id)).toMatchObject({ invito_stato: 'inviato' });
  });

  it('mittente e risposte si cambiano con i secret', async () => {
    segreti.EMAIL_MITTENTE = 'Prova <prova@esempio.it>';
    segreti.EMAIL_RISPONDI_A = 'risposte@esempio.it';
    const d = await creaDirettivo();
    await invita(d, await socioMaiEntrato(d));
    expect(inviate[0]).toMatchObject({ from: 'Prova <prova@esempio.it>', reply_to: 'risposte@esempio.it' });
    expect(inviate[0]?.text).toContain('Per qualsiasi domanda scrivi a risposte@esempio.it.');
  });

  it('accenti e nomi nel messaggio arrivano intatti', async () => {
    segreti.EMAIL_MITTENTE = 'Tre Quinti è Trekking <noreply@trequintitrekking.it>';
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    await env.DB.prepare("UPDATE utenti SET nome = 'Niccolò' WHERE id = ?").bind(id).run();
    await invita(d, id);
    expect(inviate[0]?.from).toBe('Tre Quinti è Trekking <noreply@trequintitrekking.it>');
    expect(inviate[0]?.text).toContain('Ciao Niccolò,');
    expect(inviate[0]?.text).toContain('si può usare una volta sola');
  });

  it("senza l'account di servizio delle email non parte nulla, anche con quello dei fogli", async () => {
    // niente ripiego sulla chiave dei fogli (change firme-con-chiave-propria)
    delete segreti.GMAIL_SA_EMAIL;
    delete segreti.GMAIL_SA_KEY;
    segreti.GOOGLE_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
    segreti.GOOGLE_SA_KEY = chiavePrivata;
    try {
      const d = await creaDirettivo();
      const r = await invita(d, await socioMaiEntrato(d));
      expect(r.status).toBe(503);
      expect(inviate).toHaveLength(0);
    } finally {
      delete segreti.GOOGLE_SA_EMAIL;
      delete segreti.GOOGLE_SA_KEY;
    }
  });

  it('account di servizio dedicato alle email: è quello che firma', async () => {
    segreti.GMAIL_SA_EMAIL = 'email@progetto.iam.gserviceaccount.com';
    segreti.GMAIL_SA_KEY = chiavePrivata;
    segreti.GMAIL_UTENTE = 'invii@trequintitrekking.it';
    const d = await creaDirettivo();
    await invita(d, await socioMaiEntrato(d));
    expect(inviate[0]).toMatchObject({
      iss: 'email@progetto.iam.gserviceaccount.com',
      sub: 'invii@trequintitrekking.it',
      from: '3/5 Trekking Team <invii@trequintitrekking.it>',
    });
  });

  it('un solo token per più email', async () => {
    const d = await creaDirettivo();
    await invita(d, await socioMaiEntrato(d, 'a@esempio.it'));
    await invita(d, await socioMaiEntrato(d, 'b@esempio.it'));
    expect(inviate).toHaveLength(2);
    expect(richiesteToken).toBe(1);
  });

  it('senza GMAIL_UTENTE non parte nulla e il pannello lo sa, anche con l account dei fogli', async () => {
    delete segreti.GMAIL_UTENTE;
    const d = await creaDirettivo();
    const r = await invita(d, await socioMaiEntrato(d));
    expect(r.status).toBe(503);
    expect(inviate).toHaveLength(0);
    expect(await (await chiama('/api/admin/inviti', { cookie: d })).json()).toMatchObject({ configurato: false });
  });

  it('reinvio: vale solo il link nuovo', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    await invita(d, id);
    await invita(d, id);
    expect(inviate).toHaveLength(2);
    const vecchio = await chiama('/api/primo-accesso/verifica', {
      method: 'POST',
      body: { token: tokenDa(inviate[0]) },
    });
    expect(vecchio.status).toBe(400);
    expect(await vecchio.json()).toMatchObject({ codice: 'non-valido' });
    const nuovo = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token: tokenDa(inviate[1]) } });
    expect(nuovo.status).toBe(200);
  });

  it('socio che ha già un accesso: rifiutato, nessuna email', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'gia@esempio.it');
    const r = await invita(d, s.id);
    expect(r.status).toBe(409);
    expect(inviate).toHaveLength(0);
  });

  it('socio con Google collegato: rifiutato', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    await env.DB.prepare(
      "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', 'g-1', 'x@gmail.com')",
    )
      .bind(id)
      .run();
    expect((await invita(d, id)).status).toBe(409);
  });

  it('riservato al direttivo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'socio@esempio.it');
    const id = await socioMaiEntrato(d);
    expect((await invita(s.cookie, id)).status).toBe(403);
    expect((await chiama('/api/admin/inviti/tutti', { method: 'POST', cookie: s.cookie })).status).toBe(403);
  });

  // change code-email-affidabili: con Google fermo o la delega mancante l'invito aspetta, non si perde
  it("delega non attiva: l'invito resta in coda e parte da solo quando Google accetta", async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    rispostaToken = () => Response.json({ error: 'unauthorized_client' }, { status: 401 });
    expect(await (await invita(d, id)).json()).toEqual({ ok: true, stato: 'in_coda' });
    for (let i = 0; i < 4; i++) await inviaCoda(env, { pausaMs: 0 });
    const riga = await env.DB.prepare('SELECT stato, tentativi, errore FROM inviti').first<Record<string, unknown>>();
    expect(riga).toEqual({ stato: 'in_coda', tentativi: 5, errore: 'token-401' });
    expect(inviate).toHaveLength(0);
    rispostaToken = null;
    expect(await inviaCoda(env, { pausaMs: 0 })).toEqual({ inviati: 1, errori: 0 });
    expect(inviate).toHaveLength(1);
  });

  it("limite di invii superato: Gmail risponde 403 e l'invito resta in coda", async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    rispostaGmail = () =>
      Response.json({ error: { code: 403, message: 'User-rate limit exceeded.' } }, { status: 403 });
    await invita(d, id);
    for (let i = 0; i < 4; i++) await inviaCoda(env, { pausaMs: 0 });
    expect(await env.DB.prepare('SELECT stato, errore FROM inviti').first()).toEqual({
      stato: 'in_coda',
      errore: 'http-403',
    });
  });

  it('Gmail risponde con un errore: riprova fino a 3 volte, poi errore', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    rispostaGmail = () => new Response('{}', { status: 400 });
    expect(await (await invita(d, id)).json()).toEqual({ ok: true, stato: 'in_coda' });
    await inviaCoda(env, { pausaMs: 0 });
    await inviaCoda(env, { pausaMs: 0 });
    const riga = await env.DB.prepare('SELECT stato, tentativi, errore, token_hash FROM inviti').first<
      Record<string, unknown>
    >();
    expect(riga).toEqual({ stato: 'errore', tentativi: 3, errore: 'http-400', token_hash: null });
    expect(await (await chiama('/api/admin/inviti', { cookie: d })).json()).toMatchObject({ errori: 1, in_coda: 0 });
  });
});

describe('Email di primo accesso a tutti i soci in regola mai entrati', () => {
  it('conta, chiede conferma e invia solo ai soci giusti', async () => {
    const d = await creaDirettivo();
    const anno = annoRoma();
    await socioMaiEntrato(d, 'a@esempio.it');
    await socioMaiEntrato(d, 'b@esempio.it');
    await socioMaiEntrato(d, 'scaduto@esempio.it', anno - 1);
    // change quota-in-regola: conta la scadenza della tessera, non l'anno di quota
    const valida = await socioMaiEntrato(d, 'valida@esempio.it', null);
    await env.DB.prepare('UPDATE utenti SET scadenza = ? WHERE id = ?').bind(traGiorni(60), valida).run();
    const finita = await socioMaiEntrato(d, 'finita@esempio.it');
    await env.DB.prepare('UPDATE utenti SET scadenza = ? WHERE id = ?').bind(traGiorni(-7), finita).run();
    await creaSocio(d, 'entrato@esempio.it');
    const disattivato = await socioMaiEntrato(d, 'via@esempio.it');
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(disattivato).run();

    const conta = await (await chiama('/api/admin/inviti/tutti', { cookie: d })).json();
    expect(conta).toEqual({ quanti: 3, oggi: 3, configurato: true });
    expect(inviate).toHaveLength(0);

    const r = await chiama('/api/admin/inviti/tutti', { method: 'POST', cookie: d });
    expect(await r.json()).toEqual({ ok: true, in_coda: 3 });
    // le email partono in sottofondo, senza far aspettare il pannello
    await vi.waitFor(
      () => expect(inviate.map((e) => e.to[0]).sort()).toEqual(['a@esempio.it', 'b@esempio.it', 'valida@esempio.it']),
      {
        timeout: 5000,
      },
    );
  });

  it('doppio clic: ogni socio riceve una sola email', async () => {
    const d = await creaDirettivo();
    await socioMaiEntrato(d, 'a@esempio.it');
    const primo = await chiama('/api/admin/inviti/tutti', { method: 'POST', cookie: d });
    const secondo = await chiama('/api/admin/inviti/tutti', { method: 'POST', cookie: d });
    expect(await primo.json()).toMatchObject({ in_coda: 1 });
    expect(await secondo.json()).toMatchObject({ in_coda: 0 });
    await vi.waitFor(() => expect(inviate).toHaveLength(1));
    await inviaCoda(env, { pausaMs: 0 });
    expect(inviate).toHaveLength(1);
  });

  it('limite: di partenza 400, il direttivo lo cambia, i valori fuori misura e i soci no', async () => {
    const d = await creaDirettivo();
    const url = '/api/admin/impostazioni/email';
    const salva = (limite: unknown, cookie = d) => chiama(url, { method: 'PUT', cookie, body: { limite } });
    expect(await (await chiama(url, { cookie: d })).json()).toEqual({ limite: 400, inviate_24h: 0, in_coda: 0 });
    for (const no of [199, 1801, 2500, 300.5, -300, '', 'tante', null, '1.00'])
      expect((await salva(no)).status, String(no)).toBe(400);
    expect(await (await salva(1801)).json()).toEqual({ errore: 'Scrivi un numero intero da 200 a 1.800.' });
    const socio = (await creaSocio(d)).cookie;
    expect((await salva(500, socio)).status).toBe(403);
    expect((await chiama(url, { cookie: socio })).status).toBe(403);
    expect(await (await chiama(url, { cookie: d })).json()).toMatchObject({ limite: 400 });
    expect(await (await salva('1.200')).json()).toMatchObject({ limite: 1200 });
    expect(await (await chiama('/api/admin/inviti', { cookie: d })).json()).toMatchObject({ limite: 1200 });
  });

  it('inviti a tutti: oggi non ne partono più di quante ne manda il giro orario', async () => {
    const d = await creaDirettivo();
    await env.DB.prepare(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 900)
       INSERT INTO utenti (email, hash, salt, nome, cognome, cambio_password, scadenza)
       SELECT 'socio' || i || '@esempio.it', '', '', 'Socio', 'Prova', 1, '2099-12-31' FROM n`,
    ).run();
    await chiama('/api/admin/impostazioni/email', { method: 'PUT', cookie: d, body: { limite: 1000 } });
    expect(await (await chiama('/api/admin/inviti/tutti', { cookie: d })).json()).toMatchObject({
      quanti: 900,
      oggi: 24 * PER_GIRO,
    });
  });

  it('limite abbassato dal pannello: oltre, le email restano in coda', async () => {
    const d = await creaDirettivo();
    const limite = 200;
    await chiama('/api/admin/impostazioni/email', { method: 'PUT', cookie: d, body: { limite } });
    const id = await socioMaiEntrato(d);
    // simula le email già partite nelle ultime 24 ore
    const gia = Array.from({ length: limite }, () =>
      env.DB.prepare(
        "INSERT INTO inviti (utente_id, stato, origine, inviato, scade) VALUES (?, 'annullato', 'https://x', datetime('now', '-1 hour'), datetime('now'))",
      ).bind(id),
    );
    await env.DB.batch(gia);
    expect(await (await chiama('/api/admin/inviti/tutti', { cookie: d })).json()).toMatchObject({ quanti: 1, oggi: 0 });
    expect(await (await invita(d, id)).json()).toEqual({ ok: true, stato: 'in_coda' });
    expect(inviate).toHaveLength(0);
    // il giorno dopo la coda riparte
    await env.DB.prepare("UPDATE inviti SET inviato = datetime('now', '-25 hours') WHERE stato = 'annullato'").run();
    await inviaCoda(env, { pausaMs: 0 });
    expect(inviate).toHaveLength(1);
  });

  it('giro orario: le email restano dentro le 50 sottorichieste, dopo quelle dei fogli', async () => {
    expect(PER_GIRO).toBe(30);
    expect(emailNelGiro(0)).toBe(30);
    expect(emailNelGiro(17)).toBe(30);
    expect(emailNelGiro(27)).toBe(20);
    expect(emailNelGiro(60)).toBe(0);
  });

  it('giro orario: con un margine ridotto parte solo una parte della coda', async () => {
    const d = await creaDirettivo();
    const a = await socioMaiEntrato(d, 'a@esempio.it');
    const b = await socioMaiEntrato(d, 'b@esempio.it');
    await env.DB.batch(
      [a, b].map((id) =>
        env.DB.prepare("INSERT INTO inviti (utente_id, stato, origine) VALUES (?, 'in_coda', 'https://x')").bind(id),
      ),
    );
    expect(await inviaCoda(env, { pausaMs: 0, max: 0 })).toEqual({ inviati: 0, errori: 0 });
    expect(inviate).toHaveLength(0);
    expect(await inviaCoda(env, { pausaMs: 0, max: 1 })).toEqual({ inviati: 1, errori: 0 });
    expect(inviate).toHaveLength(1);
    await inviaCoda(env, { pausaMs: 0 });
    expect(inviate).toHaveLength(2);
  });

  it('socio entrato nel frattempo: l invito in coda si annulla', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    // in coda senza passare dalla rotta, che farebbe partire subito l'invio
    await env.DB.prepare("INSERT INTO inviti (utente_id, origine) VALUES (?, 'https://trequinti.test')").bind(id).run();
    await env.DB.prepare('UPDATE utenti SET cambio_password = 0 WHERE id = ?').bind(id).run();
    await inviaCoda(env, { pausaMs: 0 });
    expect(inviate).toHaveLength(0);
    expect(await env.DB.prepare('SELECT stato FROM inviti').first('stato')).toBe('annullato');
  });
});

describe('Primo accesso dal link', () => {
  async function link(): Promise<{ id: number; token: string; d: string }> {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    await invita(d, id);
    return { id, token: tokenDa(inviate.at(-1)), d };
  }

  it('verifica: nome ed email del socio, senza consumare il link', async () => {
    const { token } = await link();
    for (let i = 0; i < 2; i++) {
      const r = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } });
      expect(r.status).toBe(200);
      expect(await r.json()).toEqual({
        ok: true,
        nome: 'Mario',
        email: 'nuovo@esempio.it',
        google: false,
        password_minima: 10,
      });
    }
  });

  it('password scelta dal link: entra subito e poi entra con email e password', async () => {
    const { token } = await link();
    const r = await chiama('/api/primo-accesso', { method: 'POST', body: { token, password: 'password-mia-1' } });
    expect(r.status).toBe(200);
    const cookie = cookieDa(r);
    const me = await (await chiama('/api/me', { cookie })).json<{ utente: { cambio_password: number } }>();
    expect(me.utente.cambio_password).toBe(0);
    expect((await chiama('/api/avvisi', { cookie })).status).toBe(200);
    await entra('nuovo@esempio.it', 'password-mia-1');
  });

  it('la password temporanea di prima smette di valere', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'nuovo@esempio.it', { cambia: false });
    await invita(d, s.id);
    await chiama('/api/primo-accesso', {
      method: 'POST',
      body: { token: tokenDa(inviate[0]), password: 'password-mia-1' },
    });
    const vecchia = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'nuovo@esempio.it', password: s.password },
    });
    expect(vecchia.status).toBe(401);
  });

  it('link già usato: non vale più e nessuna sessione', async () => {
    const { token } = await link();
    await chiama('/api/primo-accesso', { method: 'POST', body: { token, password: 'password-mia-1' } });
    const r = await chiama('/api/primo-accesso', { method: 'POST', body: { token, password: 'altra-password-2' } });
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ codice: 'usato' });
    expect(r.headers.get('set-cookie')).toBeNull();
    const v = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } });
    expect(await v.json()).toMatchObject({ codice: 'usato' });
  });

  it('link scaduto dopo 7 giorni', async () => {
    const { token } = await link();
    await env.DB.prepare(
      "UPDATE inviti SET inviato = datetime('now', '-8 days'), scade = datetime('now', '-1 day')",
    ).run();
    const r = await chiama('/api/primo-accesso', { method: 'POST', body: { token, password: 'password-mia-1' } });
    expect(r.status).toBe(400);
    expect(await r.json()).toMatchObject({ codice: 'scaduto' });
  });

  it('socio disattivato: link non valido', async () => {
    const { token, id } = await link();
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(id).run();
    const r = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } });
    expect(await r.json()).toMatchObject({ codice: 'non-valido' });
  });

  it('socio entrato nel frattempo con Google: il link non serve più', async () => {
    const { token, id } = await link();
    await env.DB.prepare(
      "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', 'g-9', 'x@gmail.com')",
    )
      .bind(id)
      .run();
    const r = await chiama('/api/primo-accesso', { method: 'POST', body: { token, password: 'password-mia-1' } });
    expect(await r.json()).toMatchObject({ codice: 'ha-gia-accesso' });
  });

  it('password corta: errore e link ancora valido', async () => {
    const { token } = await link();
    const r = await chiama('/api/primo-accesso', { method: 'POST', body: { token, password: 'corta' } });
    expect(r.status).toBe(400);
    expect((await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token } })).status).toBe(200);
  });

  it('token inventati: dopo 20 tentativi dallo stesso indirizzo risponde 429', async () => {
    for (let i = 0; i < 20; i++)
      await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token: 'x'.repeat(43) } });
    const r = await chiama('/api/primo-accesso/verifica', { method: 'POST', body: { token: 'x'.repeat(43) } });
    expect(r.status).toBe(429);
  });
});

describe('Pulizia degli inviti', () => {
  it('cancella gli inviti chiusi creati da più di 12 mesi', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO inviti (utente_id, stato, origine, creato) VALUES (?, 'usato', 'https://x', datetime('now', '-13 months'))",
      ).bind(id),
      env.DB.prepare(
        "INSERT INTO inviti (utente_id, stato, origine, creato) VALUES (?, 'usato', 'https://x', datetime('now', '-11 months'))",
      ).bind(id),
    ]);
    expect(await pulisciInviti(env)).toBe(1);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM inviti').first('n')).toBe(1);
  });
});

// Spec gestione-direttivo: email di prova ed errore preciso (change email-di-prova).
describe('Email di prova', () => {
  const prova = (cookie: string, a: unknown) =>
    chiama('/api/admin/email-prova', { method: 'POST', cookie, body: { a } });

  it('parte subito verso l’indirizzo scelto, con mittente e risposta delle email vere, fuori dalla coda', async () => {
    const d = await creaDirettivo();
    expect(await (await prova(d, 'presidente@esempio.it')).json()).toEqual({ ok: true });
    expect(await (await prova(d, 'altra.casella@esempio.it')).json()).toEqual({ ok: true });
    expect(inviate.map((e) => e.to[0])).toEqual(['presidente@esempio.it', 'altra.casella@esempio.it']);
    const e = inviate[0];
    expect(e?.from).toBe('3/5 Trekking Team <noreply@trequintitrekking.it>');
    expect(e?.reply_to).toBe('trequintitrekking@gmail.com');
    expect(e?.subject).toBe('Email di prova dal sito 3/5 Trekking Team');
    expect(e?.text).toContain('non serve rispondere');
    expect(e?.text).toContain("l'invio delle email funziona");
    expect(e?.sub).toBe('noreply@trequintitrekking.it');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM inviti').first('n')).toBe(0);
  });

  it('delega mancante: mostra il passo, il codice, il messaggio di Google e un suggerimento', async () => {
    const d = await creaDirettivo();
    rispostaToken = () =>
      Response.json(
        { error: 'unauthorized_client', error_description: 'Client is unauthorized to retrieve access tokens.' },
        { status: 401 },
      );
    const r = await (await prova(d, 'presidente@esempio.it')).json<Record<string, string>>();
    expect(r).toMatchObject({
      ok: false,
      passo: 'token',
      codice: 'token-401',
      dettaglio: 'unauthorized_client: Client is unauthorized to retrieve access tokens.',
    });
    expect(r.suggerimento).toContain('Delega a livello di dominio');
    expect(r.suggerimento).toContain('gmail.send');
    expect(inviate).toHaveLength(0);
  });

  it('limite di invii superato (403): il suggerimento dice di aspettare', async () => {
    const d = await creaDirettivo();
    rispostaGmail = () =>
      Response.json({ error: { code: 403, message: 'User-rate limit exceeded.' } }, { status: 403 });
    const r = await (await prova(d, 'presidente@esempio.it')).json<Record<string, string>>();
    expect(r.suggerimento).toContain('troppe richieste');
  });

  it('Gmail rifiuta l’invio: mostra codice HTTP e messaggio di Gmail', async () => {
    const d = await creaDirettivo();
    rispostaGmail = () =>
      Response.json({ error: { code: 400, message: 'Precondition check failed.' } }, { status: 400 });
    const r = await (await prova(d, 'presidente@esempio.it')).json<Record<string, string>>();
    expect(r).toMatchObject({ ok: false, passo: 'gmail', codice: 'http-400', dettaglio: 'Precondition check failed.' });
    expect(r.suggerimento).toContain('API Gmail');
  });

  it('invio non configurato o indirizzo non valido: nessuna email', async () => {
    const d = await creaDirettivo();
    expect((await prova(d, 'non-una-email')).status).toBe(400);
    delete segreti.GMAIL_UTENTE;
    expect((await prova(d, 'presidente@esempio.it')).status).toBe(503);
    expect(richiesteToken).toBe(0);
  });

  it('al massimo 10 prove ogni 15 minuti', async () => {
    const d = await creaDirettivo();
    for (let i = 0; i < 10; i++) expect((await prova(d, 'presidente@esempio.it')).status).toBe(200);
    const r = await prova(d, 'presidente@esempio.it');
    expect(r.status).toBe(429);
    expect(inviate).toHaveLength(10);
  });

  it('chiave non leggibile: lo dice, con il motivo, senza chiamare Google', async () => {
    const d = await creaDirettivo();
    segreti.GMAIL_SA_KEY = '"' + chiavePrivata.replace('-----END PRIVATE KEY-----', '') + '"';
    const r = await (await prova(d, 'presidente@esempio.it')).json<Record<string, string>>();
    expect(r).toMatchObject({ ok: false, passo: 'chiave', codice: 'chiave' });
    expect(r.dettaglio).toContain('tagliata');
    expect(r.suggerimento).toContain('private_key');
    segreti.GMAIL_SA_KEY = 'non-una-chiave!';
    expect(await (await prova(d, 'presidente@esempio.it')).json()).toMatchObject({ passo: 'chiave' });
    expect(richiesteToken).toBe(0);
  });

  it('accetta la chiave tra virgolette, con i \\n letterali o dentro il file JSON intero', async () => {
    const d = await creaDirettivo();
    const conBarre = chiavePrivata.replace(/\n/g, '\\n');
    for (const k of [
      `"${conBarre}"`,
      JSON.stringify({ type: 'service_account', private_key: chiavePrivata, client_email: 'x@y.z' }),
    ]) {
      segreti.GMAIL_SA_KEY = k;
      svuotaCacheToken();
      expect(await (await prova(d, 'presidente@esempio.it')).json()).toEqual({ ok: true });
    }
    expect(inviate).toHaveLength(2);
  });

  it('riservata al direttivo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d, 'socio@esempio.it');
    expect((await prova(s.cookie, 'socio@esempio.it')).status).toBe(403);
    expect(inviate).toHaveLength(0);
  });
});
