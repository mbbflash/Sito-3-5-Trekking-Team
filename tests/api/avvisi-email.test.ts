import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { inviaAvvisi, pulisciAvvisi } from '../../src/worker/avvisi';
import { scadiConferme } from '../../src/worker/lista-attesa';
import { GMAIL_URL, emailContate24h, svuotaCacheToken } from '../../src/worker/lib/email';
import { LIMITE_24H } from '../../src/worker/inviti';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change avvisi-email-iscritti (spec iscrizioni-uscite "Email a chi subentra dalla lista d'attesa",
// "Email per uscite annullate, rimandate o cambiate", "Invio degli avvisi entro i limiti"; gestione-direttivo
// "Avvisi email nella finestra degli iscritti"; privacy "Avvisi email delle iscrizioni"). Solo dati inventati.
// Le richieste ai percorsi girano senza GMAIL_UTENTE: gli avvisi restano in coda e si spediscono a mano con
// inviaAvvisi, verso un Gmail finto che decodifica oggetto e testo.

const segreti = env as unknown as Record<string, string | undefined>;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface Inviata {
  a: string;
  oggetto: string;
  testo: string;
}
let inviate: Inviata[] = [];
let chiavePrivata = '';

const da64 = (s: string): Uint8Array =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
const testo64 = (s: string): string => new TextDecoder().decode(da64(s));
const intestazione = (testa: string, nome: string): string =>
  (
    new RegExp(`^${nome}: (.*)$`, 'mi').exec(testa.replace(/\r\n[ \t]+/g, ' ').replace(/\?= =\?/g, '?==?'))?.[1] ?? ''
  ).replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b: string) => testo64(b));
function leggi(raw: string): Inviata {
  const [testa = ''] = raw.split('\r\n\r\n');
  // la parte di testo, anche dentro un multipart/mixed con allegati (change email-conferme-iscrizioni)
  const parte =
    /Content-Type: text\/plain[^\r]*\r\nContent-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+?)\r\n--/.exec(
      raw,
    )?.[1];
  return {
    a: intestazione(testa, 'To'),
    oggetto: intestazione(testa, 'Subject'),
    testo: testo64(parte ?? '').replace(/\r\n/g, '\n'),
  };
}

beforeAll(async () => {
  const coppia = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  let b = '';
  for (const x of new Uint8Array((await crypto.subtle.exportKey('pkcs8', coppia.privateKey)) as ArrayBuffer))
    b += String.fromCharCode(x);
  chiavePrivata = `-----BEGIN PRIVATE KEY-----\n${btoa(b)}\n-----END PRIVATE KEY-----`;
});

let direttivo = '';
const soci: { id: number; cookie: string }[] = [];
const socio = (k: number) => {
  const s = soci[k];
  if (!s) throw new Error(`socio ${k} mancante`);
  return s;
};

beforeEach(async () => {
  await svuota();
  svuotaCacheToken();
  inviate = [];
  direttivo = await creaDirettivo();
  soci.length = 0;
  for (const n of [1, 2, 3]) soci.push(await creaSocio(direttivo, `socio${n}@esempio.it`));
  // qui si guardano solo gli avvisi: le conferme di iscrizione e disdetta (change email-conferme-iscrizioni) hanno
  // i loro test in email-conferme.test.ts e qui restano spente con il loro interruttore
  await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('funzione:email_conferme', '0')").run();
});
afterEach(() => {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  vi.unstubAllGlobals();
});

/** Accende il Gmail finto e spedisce la coda. */
async function spedisci(opz: { max?: number } = {}) {
  segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
  segreti.GOOGLE_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = chiavePrivata;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (u === TOKEN_URL) return Response.json({ access_token: 'accesso', expires_in: 3600 });
      if (u !== GMAIL_URL) return new Response('non previsto', { status: 500 });
      inviate.push(leggi(testo64((JSON.parse(String(init?.body)) as { raw: string }).raw)));
      return Response.json({ id: 'email-finta' });
    }),
  );
  return inviaAvvisi(env, { pausaMs: 0, ...opz });
}

const iscrivi = (k: number, id: number, attesa = true) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio(k).cookie, body: { attesa } });
const annulla = (k: number, id: number) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio(k).cookie });
const cambiaStato = (id: number, stato: string) =>
  chiama(`/api/admin/eventi/${id}/stato`, { method: 'POST', cookie: direttivo, body: { stato } });
const coda = async () =>
  (await env.DB.prepare('SELECT tipo, stato FROM avvisi_email ORDER BY id').all<{ tipo: string; stato: string }>())
    .results;

describe("email a chi subentra dalla lista d'attesa", () => {
  it('con conferma: il socio riceve scadenza e link per confermare', async () => {
    const id = await nuovoEvento({
      titolo: 'Pania della Croce',
      data: traGiorni(6),
      posti: 1,
      lista_attesa: 'soci',
      conferma_subentro: 1,
    });
    await iscrivi(0, id);
    await iscrivi(1, id);
    expect(await coda()).toEqual([]);
    await annulla(0, id);
    expect(await coda()).toEqual([{ tipo: 'subentro', stato: 'in_coda' }]);
    expect(await spedisci()).toMatchObject({ inviati: 1 });
    expect(inviate).toHaveLength(1);
    const m = inviate[0];
    expect(m?.a).toBe('socio2@esempio.it');
    expect(m?.oggetto).toBe('Si è liberato un posto per Pania della Croce');
    expect(m?.testo).toContain('Ciao Mario,');
    expect(m?.testo).toMatch(/confermalo entro \S+ \d+ \S+ alle \d\d:\d\d/);
    expect(m?.testo).toContain('https://trequintitrekking.it/area/uscite');
    expect(await coda()).toEqual([{ tipo: 'subentro', stato: 'inviato' }]);
  });

  it('ospite che subentra: nessuna conferma da dare', async () => {
    const id = await nuovoEvento({
      titolo: 'Cena sociale',
      tipo: 'evento',
      data: traGiorni(6),
      posti: 1,
      lista_attesa: 'tutti',
      aperto_non_soci: 1,
    });
    await iscrivi(0, id);
    const o = await chiama(`/api/eventi/${id}/ospite`, {
      method: 'POST',
      body: { nome: 'Lucia Ospite', email: 'ospite@esempio.it', privacy: true, attesa: true },
    });
    expect(o.status).toBe(200);
    await annulla(0, id);
    await spedisci();
    expect(inviate.map((x) => x.a)).toEqual(['ospite@esempio.it']);
    expect(inviate[0]?.testo).toContain('Ciao Lucia,');
    expect(inviate[0]?.testo).toContain('Non devi fare altro.');
    expect(inviate[0]?.testo).not.toContain('/area/');
  });

  it("se il subentro scade senza conferma, il suo avviso sparisce con l'iscrizione", async () => {
    const id = await nuovoEvento({
      titolo: 'Pania',
      data: traGiorni(6),
      posti: 1,
      lista_attesa: 'soci',
      conferma_subentro: 1,
    });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await iscrivi(2, id);
    await annulla(0, id);
    await env.DB.prepare("UPDATE iscrizioni SET conferma_entro = datetime('now', '-1 minute') WHERE utente_id = ?")
      .bind(socio(1).id)
      .run();
    expect(await scadiConferme(env.DB)).toBe(1);
    await spedisci();
    expect(inviate.map((x) => x.a)).toEqual(['socio3@esempio.it']);
  });
});

describe('email per uscite annullate, rimandate o cambiate', () => {
  it("annullata: iscritti e lista d'attesa, non i disdetti; il direttivo vede quanti", async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8), posti: 2, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await iscrivi(2, id);
    const r = await cambiaStato(id, 'annullata');
    expect(await r.json()).toEqual({ ok: true, stato: 'annullata', avvisati: 3 });
    await spedisci();
    expect(inviate.map((x) => x.a).sort()).toEqual(['socio1@esempio.it', 'socio2@esempio.it', 'socio3@esempio.it']);
    expect(inviate[0]?.oggetto).toMatch(/^Monte Forato di \S+ \d+ \S+ è annullata$/);
    const riepilogo = await chiama(`/api/admin/eventi/${id}/avvisi-email`, { cookie: direttivo });
    expect(await riepilogo.json()).toEqual({ configurato: true, inviati: 3, in_coda: 0, errori: 0 });
  });

  it("di nuovo in programma: solo a chi aveva ricevuto l'annullamento", async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    await iscrivi(0, id);
    await cambiaStato(id, 'annullata');
    await spedisci();
    await iscrivi(1, id).catch(() => undefined); // chiusa: non entra
    await cambiaStato(id, '');
    inviate = [];
    await spedisci();
    expect(inviate.map((x) => [x.a, x.oggetto])).toEqual([
      ['socio1@esempio.it', 'Monte Forato è di nuovo in programma'],
    ]);
  });

  it("ripensamento prima dell'invio: nessuna email", async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    await iscrivi(0, id);
    await cambiaStato(id, 'annullata');
    await cambiaStato(id, '');
    expect(await spedisci()).toMatchObject({ inviati: 0 });
    expect(inviate).toEqual([]);
  });

  it('cambio di ora e ritrovo: una sola email con i dati nuovi', async () => {
    const data = traGiorni(10);
    const id = await nuovoEvento({ titolo: 'Procinto', data, ora: '08:00', ritrovo: 'Piazzale Est' });
    await iscrivi(0, id);
    const salva = (campi: Record<string, string>) =>
      chiama('/api/admin/eventi', {
        method: 'POST',
        cookie: direttivo,
        body: { id, titolo: 'Procinto', data, ora: '08:00', ritrovo: 'Piazzale Est', ...campi },
      });
    expect(await (await salva({ titolo: 'Procinto' })).json()).toMatchObject({ avvisati: 0 });
    expect(await (await salva({ ora: '07:30' })).json()).toMatchObject({ avvisati: 1 });
    expect(await (await salva({ ora: '07:30', ritrovo: 'Stazione' })).json()).toMatchObject({ avvisati: 1 });
    await spedisci();
    expect(inviate).toHaveLength(1);
    expect(inviate[0]?.oggetto).toBe('Novità per Procinto');
    expect(inviate[0]?.testo).toContain('Ora: 07:30');
    expect(inviate[0]?.testo).toContain('Ritrovo: Stazione');
  });

  it('cambio di orario seguito da annullamento: parte solo l annullamento', async () => {
    const data = traGiorni(10);
    const id = await nuovoEvento({ titolo: 'Procinto', data, ora: '08:00', ritrovo: 'Piazzale Est' });
    await iscrivi(0, id);
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { id, titolo: 'Procinto', data, ora: '07:30', ritrovo: 'Piazzale Est' },
    });
    await cambiaStato(id, 'annullata');
    await spedisci();
    expect(inviate.map((x) => x.oggetto)).toEqual([expect.stringMatching(/è annullata$/)]);
    expect(await coda()).toEqual([
      { tipo: 'cambio', stato: 'saltato' },
      { tipo: 'annullata', stato: 'inviato' },
    ]);
  });

  it('uscite passate o in bozza non mandano email', async () => {
    const passata = await nuovoEvento({ titolo: 'Vecchia', data: traGiorni(-3) });
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)')
      .bind(passata, socio(0).id)
      .run();
    expect(await (await cambiaStato(passata, 'annullata')).json()).toMatchObject({ avvisati: 0 });
    const bozza = await nuovoEvento({ titolo: 'Bozza', data: traGiorni(9), bozza: 1 });
    expect(await (await cambiaStato(bozza, 'annullata')).json()).toMatchObject({ avvisati: 0 });
    expect(await coda()).toEqual([]);
  });
});

describe('limiti e privacy', () => {
  it('ogni email partita entra nel contatore delle 24 ore, anche quelle fuori dalle code', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    for (const k of [0, 1]) await iscrivi(k, id);
    await cambiaStato(id, 'rimandata');
    await spedisci();
    expect(await emailContate24h(env.DB)).toBe(2);
    // altre email partite nell'ora (riepiloghi, promemoria al direttivo): il limite giornaliero è raggiunto
    const ora = new Date().toISOString().slice(0, 13);
    await env.DB.prepare('UPDATE impostazioni SET valore = ? WHERE chiave = ?')
      .bind(String(LIMITE_24H), `email_inviate:${ora}`)
      .run();
    await iscrivi(2, id);
    await cambiaStato(id, 'annullata');
    expect(await spedisci()).toMatchObject({ inviati: 0 });
  });

  it('al massimo `max` email per giro, il resto resta in coda', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    for (const k of [0, 1, 2]) await iscrivi(k, id);
    await cambiaStato(id, 'rimandata');
    expect(await spedisci({ max: 2 })).toMatchObject({ inviati: 2 });
    expect((await coda()).filter((x) => x.stato === 'in_coda')).toHaveLength(1);
  });

  it('senza GMAIL_UTENTE nulla parte e il pannello lo dice', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    await iscrivi(0, id);
    await cambiaStato(id, 'annullata');
    expect(await inviaAvvisi(env)).toEqual({ inviati: 0, saltati: 0, errori: 0 });
    const r = await chiama(`/api/admin/eventi/${id}/avvisi-email`, { cookie: direttivo });
    expect(await r.json()).toEqual({ configurato: false, inviati: 0, in_coda: 1, errori: 0 });
    expect((await chiama(`/api/admin/eventi/${id}/avvisi-email`, { cookie: socio(0).cookie })).status).toBe(403);
  });

  it('la coda non contiene indirizzi e la pulizia toglie le righe con più di 30 giorni', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    await iscrivi(0, id);
    await cambiaStato(id, 'annullata');
    const riga = await env.DB.prepare('SELECT * FROM avvisi_email').first<Record<string, unknown>>();
    expect(JSON.stringify(riga)).not.toContain('@');
    await env.DB.prepare("UPDATE avvisi_email SET creato = datetime('now', '-31 days')").run();
    expect(await pulisciAvvisi(env)).toBe(1);
    expect(await coda()).toEqual([]);
  });
});
