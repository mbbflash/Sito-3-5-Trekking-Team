import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { inviaAvvisami, pulisciAvvisami } from '../../src/worker/avvisami';
import { GMAIL_URL, svuotaCacheToken } from '../../src/worker/lib/email';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change avvisami-iscrizioni (spec iscrizioni-uscite "Ora di apertura delle iscrizioni" e "Avvisami
// all'apertura delle iscrizioni", gestione-direttivo "Apertura delle iscrizioni nel percorso dell'uscita", privacy
// "Richieste di avviso all'apertura"). Solo dati inventati; Gmail finto come in avvisi-email.test.ts.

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
let io = { id: 0, cookie: '' };

beforeEach(async () => {
  await svuota();
  svuotaCacheToken();
  inviate = [];
  direttivo = await creaDirettivo();
  io = await creaSocio(direttivo);
  await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('funzione:email_conferme', '0')").run();
});
afterEach(() => {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  vi.unstubAllGlobals();
});

async function spedisci(adesso: Date, max = 30) {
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
  return inviaAvvisami(env, { max, adesso, pausaMs: 0 });
}

/** Istante UTC nel formato di SQLite, tra `ore` ore da adesso. */
const traOre = (ore: number) => new Date(Date.now() + ore * 3600_000).toISOString().slice(0, 19).replace('T', ' ');
const nuova = (apre: string | null, campi: Record<string, string | number | null> = {}) =>
  nuovoEvento({ titolo: 'Monte Prana', data: traGiorni(10), iscrizioni_dal: apre, ...campi });
const iscrivi = (id: number) => chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: io.cookie, body: {} });
const avvisami = (id: number, method = 'POST') => chiama(`/api/eventi/${id}/avvisami`, { method, cookie: io.cookie });
const mie = async () => (await chiama('/api/mie/avvisami', { cookie: io.cookie })).json<number[]>();

describe('Ora di apertura delle iscrizioni', () => {
  it('prima dell’apertura si rifiuta, dopo si accetta', async () => {
    const chiusa = await nuova(traOre(2));
    const r = await iscrivi(chiusa);
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toMatch(/^Le iscrizioni aprono .+ alle \d\d:\d\d\.$/);
    const aperta = await nuova(traOre(-1));
    expect((await iscrivi(aperta)).status).toBe(200);
    expect((await iscrivi(await nuova(null))).status).toBe(200);
  });

  it('vale anche per gli ospiti', async () => {
    const id = await nuova(traOre(2), { aperto_non_soci: 1 });
    const r = await chiama(`/api/eventi/${id}/ospite`, {
      method: 'POST',
      body: { nome: 'Ospite Prova', email: 'ospite@esempio.it', privacy: true },
    });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toMatch(/Le iscrizioni aprono/);
  });

  it('l’elenco pubblico dice quando aprono', async () => {
    const apre = traOre(5);
    const id = await nuova(apre);
    const eventi = await (await chiama('/api/eventi')).json<{ id: number; iscrizioni_dal: string }[]>();
    expect(eventi.find((e) => e.id === id)?.iscrizioni_dal).toBe(apre);
  });

  it('il direttivo la scrive in ora italiana; senza il campo resta, vuota la toglie', async () => {
    const r = await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { titolo: 'Prana', data: '2030-01-20', iscrizioni_dal: '2030-01-10T20:00' },
    });
    const { id } = await r.json<{ id: number }>();
    const leggi = async () =>
      (await env.DB.prepare('SELECT iscrizioni_dal AS v FROM eventi WHERE id = ?').bind(id).first<{ v: string }>())?.v;
    expect(await leggi()).toBe('2030-01-10 19:00:00');
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { id, titolo: 'Prana', data: '2030-01-20' },
    });
    expect(await leggi()).toBe('2030-01-10 19:00:00');
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { id, titolo: 'Prana', data: '2030-01-20', iscrizioni_dal: '' },
    });
    expect(await leggi()).toBeNull();
  });
});

describe('Avvisami', () => {
  it('si chiede, si vede e si toglie; non per uscite già aperte', async () => {
    const id = await nuova(traOre(5));
    expect((await avvisami(id)).status).toBe(200);
    expect((await avvisami(id)).status).toBe(200);
    expect(await mie()).toEqual([id]);
    expect((await avvisami(id, 'DELETE')).status).toBe(200);
    expect(await mie()).toEqual([]);
    expect((await avvisami(await nuova(traOre(-1)))).status).toBe(400);
    expect((await avvisami(await nuova(null))).status).toBe(400);
  });

  it('una sola email nell’ora prima, niente tre ore prima', async () => {
    const apre = new Date(Date.now() + 3 * 3600_000);
    const id = await nuova(apre.toISOString().slice(0, 19).replace('T', ' '));
    await avvisami(id);
    expect(await spedisci(new Date())).toEqual({ inviati: 0, errori: 0 });
    const prima = new Date(apre.getTime() - 30 * 60_000);
    expect(await spedisci(prima)).toEqual({ inviati: 1, errori: 0 });
    expect(inviate).toHaveLength(1);
    expect(inviate[0]?.a).toBe('socio@esempio.it');
    expect(inviate[0]?.oggetto).toMatch(/^[A-Z]\S+ \d{1,2} \S+ alle \d\d:\d\d si aprono le iscrizioni: Monte Prana$/);
    expect(inviate[0]?.testo).toContain(`/area/uscite?iscrivi=${id}`);
    expect(await spedisci(prima)).toEqual({ inviati: 0, errori: 0 });
    // dopo l'apertura, se il giro era saltato, l'email dice che sono aperte
    const altra = await nuova(traOre(-1), { titolo: 'Procinto' });
    await env.DB.prepare('INSERT INTO avvisami (evento_id, utente_id) VALUES (?, ?)').bind(altra, io.id).run();
    inviate = [];
    await spedisci(new Date());
    expect(inviate[0]?.oggetto).toBe('Iscrizioni aperte: Procinto');
  });

  it('apertura spostata più avanti: nuova email per la nuova ora', async () => {
    const id = await nuova(traOre(0.5));
    await avvisami(id);
    await spedisci(new Date());
    expect(inviate).toHaveLength(1);
    await chiama('/api/admin/eventi', {
      method: 'POST',
      cookie: direttivo,
      body: { id, titolo: 'Monte Prana', data: traGiorni(10), iscrizioni_dal: `${traGiorni(5)}T20:00` },
    });
    const r = await env.DB.prepare('SELECT stato FROM avvisami WHERE evento_id = ?')
      .bind(id)
      .first<{ stato: string }>();
    expect(r?.stato).toBe('in_coda');
  });

  it('funzione spenta: niente pulsante, niente richieste, niente email', async () => {
    const id = await nuova(traOre(0.5));
    await avvisami(id);
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'avvisami', acceso: false },
    });
    expect(await mie()).toEqual([]);
    expect((await avvisami(await nuova(traOre(5)))).status).toBe(403);
    expect(await spedisci(new Date())).toEqual({ inviati: 0, errori: 0 });
  });

  it('la pulizia toglie le richieste delle uscite passate e lo scarico dei dati le elenca', async () => {
    const futura = await nuova(traOre(5));
    await avvisami(futura);
    const passata = await nuovoEvento({ titolo: 'Passata', data: traGiorni(-2) });
    await env.DB.prepare('INSERT INTO avvisami (evento_id, utente_id) VALUES (?, ?)').bind(passata, io.id).run();
    const dati = await (
      await chiama('/api/profilo/dati', { cookie: io.cookie })
    ).json<{
      avvisi_apertura_iscrizioni: unknown[];
    }>();
    expect(dati.avvisi_apertura_iscrizioni).toHaveLength(2);
    expect(await pulisciAvvisami(env)).toBe(1);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM avvisami').first<{ n: number }>();
    expect(n?.n).toBe(1);
  });
});
