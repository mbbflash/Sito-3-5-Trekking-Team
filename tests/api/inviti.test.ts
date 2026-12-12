import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { inviaCoda, LIMITE_24H, pulisciInviti } from '../../src/worker/inviti';
import { RESEND_URL } from '../../src/worker/lib/email';
import { chiama } from './helpers';
import { cookieDa, creaDirettivo, creaSocio, entra, svuota } from './utenti';

// Scenari dalle spec autenticazione (primo accesso da link d'invito), gestione-direttivo (email di primo accesso)
// e privacy (pulizia), change email-primo-accesso. Resend è simulato con un fetch finto.

const segreti = env as unknown as Record<string, string | undefined>;

interface EmailInviata {
  to: string[];
  from: string;
  reply_to: string;
  subject: string;
  text: string;
  html: string;
  chiave: string | null;
}
let inviate: EmailInviata[] = [];
let rispostaResend: () => Response = () => Response.json({ id: 'email-finta' });

beforeEach(async () => {
  await svuota();
  inviate = [];
  rispostaResend = () => Response.json({ id: 'email-finta' });
  segreti.RESEND_API_KEY = 're_prova';
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (u !== RESEND_URL) return new Response('non previsto', { status: 500 });
      const corpo = JSON.parse(String(init?.body)) as Omit<EmailInviata, 'chiave'>;
      const h = new Headers(init?.headers);
      expect(h.get('authorization')).toBe('Bearer re_prova');
      const r = rispostaResend();
      if (r.ok) inviate.push({ ...corpo, chiave: h.get('idempotency-key') });
      return r;
    }),
  );
});
afterEach(() => {
  delete segreti.RESEND_API_KEY;
  delete segreti.EMAIL_MITTENTE;
  delete segreti.EMAIL_RISPONDI_A;
  vi.unstubAllGlobals();
});

/** Socio "Mai entrato": password temporanea mai cambiata, come quelli creati dal foglio soci. */
async function socioMaiEntrato(direttivo: string, email = 'nuovo@esempio.it', quota = new Date().getFullYear()) {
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
    expect(e?.from).toBe('Tre Quinti Trekking <noreply@trequintitrekking.it>');
    expect(e?.reply_to).toBe('trequintitrekking@gmail.com');
    expect(e?.subject).toMatch(/area soci/);
    expect(e?.text).toContain('https://trequinti.test/primo-accesso?t=');
    expect(e?.text).toContain('Ciao Mario');
    expect(e?.chiave).toMatch(/^invito-\d+-0$/);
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
  });

  it('senza la chiave di Resend non parte nulla e il pannello lo sa', async () => {
    delete segreti.RESEND_API_KEY;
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

  it('Resend risponde con un errore: riprova fino a 3 volte, poi errore', async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    rispostaResend = () => new Response('{}', { status: 422 });
    expect(await (await invita(d, id)).json()).toEqual({ ok: true, stato: 'in_coda' });
    await inviaCoda(env, { pausaMs: 0 });
    await inviaCoda(env, { pausaMs: 0 });
    const riga = await env.DB.prepare('SELECT stato, tentativi, errore, token_hash FROM inviti').first<
      Record<string, unknown>
    >();
    expect(riga).toEqual({ stato: 'errore', tentativi: 3, errore: 'http-422', token_hash: null });
    expect(await (await chiama('/api/admin/inviti', { cookie: d })).json()).toMatchObject({ errori: 1, in_coda: 0 });
  });
});

describe('Email di primo accesso a tutti i soci in regola mai entrati', () => {
  it('conta, chiede conferma e invia solo ai soci giusti', async () => {
    const d = await creaDirettivo();
    const anno = new Date().getFullYear();
    await socioMaiEntrato(d, 'a@esempio.it');
    await socioMaiEntrato(d, 'b@esempio.it');
    await socioMaiEntrato(d, 'scaduto@esempio.it', anno - 1);
    await creaSocio(d, 'entrato@esempio.it');
    const disattivato = await socioMaiEntrato(d, 'via@esempio.it');
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(disattivato).run();

    const conta = await (await chiama('/api/admin/inviti/tutti', { cookie: d })).json();
    expect(conta).toEqual({ quanti: 2, oggi: 2, configurato: true });
    expect(inviate).toHaveLength(0);

    const r = await chiama('/api/admin/inviti/tutti', { method: 'POST', cookie: d });
    expect(await r.json()).toEqual({ ok: true, in_coda: 2 });
    // le email partono in sottofondo, senza far aspettare il pannello
    await vi.waitFor(() => expect(inviate.map((e) => e.to[0]).sort()).toEqual(['a@esempio.it', 'b@esempio.it']), {
      timeout: 5000,
    });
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

  it(`limite: al massimo ${LIMITE_24H} email in 24 ore, le altre restano in coda`, async () => {
    const d = await creaDirettivo();
    const id = await socioMaiEntrato(d);
    // simula le email già partite nelle ultime 24 ore
    const gia = Array.from({ length: LIMITE_24H }, () =>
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
      expect(await r.json()).toEqual({ ok: true, nome: 'Mario', email: 'nuovo@esempio.it', google: false });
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
