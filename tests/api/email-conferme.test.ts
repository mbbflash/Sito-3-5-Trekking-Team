import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFERME_SOCIO_GIORNO, accodaAvvisi, accodaPromemoria, segnalaInvio } from '../../src/worker/avvisi';
import { inviaEmailInCoda, pulisciConferme } from '../../src/worker/conferme';
import { LIMITE_ESTRANEI_24H } from '../../src/worker/inviti';
import { GMAIL_URL, svuotaCacheToken } from '../../src/worker/lib/email';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, richiestaValida, svuota, traGiorni } from './utenti';

// Scenari della change email-conferme-iscrizioni (spec iscrizioni-uscite "Email di conferma dell'iscrizione",
// "... della modifica", "... della disdetta", "Disdetta dell'ospite con il link", "Promemoria la sera prima";
// adesione-soci "Email di ricevuta della richiesta di adesione"; gestione-direttivo "Interruttori delle email di
// conferma"; privacy "Email di conferma e promemoria"). Solo dati inventati.

const segreti = env as unknown as Record<string, string | undefined>;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

interface Inviata {
  a: string;
  oggetto: string;
  testo: string;
  html: string;
  calendario: string | null;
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
const parte = (raw: string, tipo: string): string | null => {
  const m = new RegExp(
    `Content-Type: ${tipo}[^\\r]*\\r\\n(?:Content-Disposition[^\\r]*\\r\\n)?Content-Transfer-Encoding: base64\\r\\n\\r\\n([A-Za-z0-9+/=\\r\\n]+?)\\r\\n--`,
  ).exec(raw);
  return m?.[1] ? testo64(m[1]).replace(/\r\n/g, '\n') : null;
};
function leggi(raw: string): Inviata {
  const [testa = ''] = raw.split('\r\n\r\n');
  return {
    a: intestazione(testa, 'To'),
    oggetto: intestazione(testa, 'Subject'),
    testo: parte(raw, 'text\\/plain') ?? '',
    html: parte(raw, 'text\\/html') ?? '',
    calendario: parte(raw, 'text\\/calendar'),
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
  segreti.SESSION_SECRET = 'segreto-di-prova-per-i-link';
  direttivo = await creaDirettivo();
  soci.length = 0;
  for (const n of [1, 2]) soci.push(await creaSocio(direttivo, `socio${n}@esempio.it`));
});
afterEach(() => {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GMAIL_SA_EMAIL;
  delete segreti.GMAIL_SA_KEY;
  delete segreti.SESSION_SECRET;
  vi.unstubAllGlobals();
});

/** Accende il Gmail finto e spedisce le due code. */
async function spedisci(max = 50) {
  segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
  segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GMAIL_SA_KEY = chiavePrivata;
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
  await inviaEmailInCoda(env, { pausaMs: 0, max });
  // spento di nuovo: le richieste successive del test lasciano le email in coda invece di spedirle da sole
  delete segreti.GMAIL_UTENTE;
}

const iscrivi = (k: number, id: number, corpo: Record<string, unknown> = {}) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio(k).cookie, body: { attesa: true, ...corpo } });
const annulla = (k: number, id: number) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio(k).cookie });
const ospite = (id: number, nome: string, email: string) =>
  chiama(`/api/eventi/${id}/ospite`, { method: 'POST', body: { nome, email, privacy: true, attesa: true } });
const spegni = (chiave: string) =>
  env.DB.prepare('INSERT INTO impostazioni (chiave, valore) VALUES (?, ?)').bind(`funzione:${chiave}`, '0').run();
const linkDi = (m: Inviata | undefined) => /\/disdici\?t=([^\s]+)/.exec(m?.testo ?? '')?.[1] ?? '';

describe('ordine della coda', () => {
  // change coda-email-ordinata: il riepilogo "Nuovi eventi" a tutti i soci non fa slittare gli avvisi urgenti
  it('il riepilogo Nuovi eventi parte dopo gli avvisi agli iscritti', async () => {
    await spegni('email_conferme');
    await env.DB.prepare(
      `INSERT INTO email_conferme (tipo, destinatario, dati) VALUES ('novita', 'socio2@esempio.it', ?)`,
    )
      .bind(JSON.stringify({ nome: 'Anna', eventi: [{ data: traGiorni(9), titolo: 'Pania', difficolta: 'E' }] }))
      .run();
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    await iscrivi(0, id);
    await chiama(`/api/admin/eventi/${id}/stato`, { method: 'POST', cookie: direttivo, body: { stato: 'annullata' } });
    await spedisci(1);
    expect(inviate.map((x) => x.a)).toEqual(['socio1@esempio.it']);
    await spedisci(1);
    expect(inviate.map((x) => x.a)).toEqual(['socio1@esempio.it', 'socio2@esempio.it']);
  });
});

// change code-email-affidabili (spec iscrizioni-uscite "Email in coda con Gmail fermo")
describe('Gmail fermo', () => {
  /** Gmail che risponde `stato` agli indirizzi scelti. */
  function gmail(stato: (a: string) => number) {
    segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
    segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
    segreti.GMAIL_SA_KEY = chiavePrivata;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url === TOKEN_URL) return Response.json({ access_token: 'accesso', expires_in: 3600 });
        const m = leggi(testo64((JSON.parse(String(init?.body)) as { raw: string }).raw));
        if (stato(m.a) !== 200) return new Response('{}', { status: stato(m.a) });
        inviate.push(m);
        return Response.json({ id: 'finta' });
      }),
    );
  }
  const accoda = async () => {
    for (const a of ['uno@esempio.it', 'due@esempio.it'])
      await env.DB.prepare("INSERT INTO email_conferme (tipo, destinatario, dati) VALUES ('novita', ?, ?)")
        .bind(a, JSON.stringify({ nome: 'Anna', eventi: [{ data: traGiorni(9), titolo: 'Pania', difficolta: 'E' }] }))
        .run();
  };
  const giro = () => inviaEmailInCoda(env, { pausaMs: 0 });

  it('dopo più di 3 giri a vuoto le email restano in coda con il destinatario e poi partono', async () => {
    await accoda();
    gmail(() => 503);
    for (let i = 0; i < 8; i++) await giro();
    expect((await env.DB.prepare('SELECT DISTINCT stato, errore FROM email_conferme').all()).results).toEqual([
      { stato: 'in_coda', errore: 'http-503' },
    ]);
    gmail(() => 200);
    await giro();
    expect(inviate.map((x) => x.a).sort()).toEqual(['due@esempio.it', 'uno@esempio.it']);
  });

  it("un'email che Gmail non riesce mai a prendere non ferma le altre", async () => {
    await accoda();
    gmail((a) => (a === 'uno@esempio.it' ? 500 : 200));
    await giro();
    await giro();
    expect(inviate.map((x) => x.a)).toEqual(['due@esempio.it']);
  });

  it("un'email rifiutata va in errore dopo 3 tentativi, senza più indirizzo e testo", async () => {
    await accoda();
    gmail((a) => (a === 'uno@esempio.it' ? 400 : 200));
    for (let i = 0; i < 3; i++) await giro();
    expect(
      await env.DB.prepare('SELECT stato, tentativi, destinatario, dati FROM email_conferme ORDER BY id').first(),
    ).toEqual({ stato: 'errore', tentativi: 3, destinatario: null, dati: null });
  });
});

// change limiti-moduli-pubblici (spec iscrizioni-uscite "Email di chi non ha un account entro un tetto")
describe('limiti delle email', () => {
  const contaEstranei = (n: number) =>
    env.DB.prepare('INSERT INTO impostazioni (chiave, valore) VALUES (?, ?)')
      .bind('email_estranei:' + new Date().toISOString().slice(0, 13), String(n))
      .run();

  it('oltre 150 email avviate da chi non ha un account le altre aspettano, quelle ai soci partono', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8), aperto_non_soci: 1 });
    await contaEstranei(LIMITE_ESTRANEI_24H - 1);
    await ospite(id, 'Lucia', 'lucia@esempio.it');
    await ospite(id, 'Bruno', 'bruno@esempio.it');
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida() });
    await iscrivi(0, id);
    await spedisci();
    // un solo posto rimasto nel tetto: lo prende la prima coda (le conferme), gli ospiti restano in coda
    expect(inviate.map((x) => x.oggetto)).toEqual([
      'Abbiamo ricevuto la tua richiesta di adesione',
      expect.stringContaining('Monte Forato'),
    ]);
    expect(inviate[1]?.a).toBe('socio1@esempio.it');
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM avvisi_email WHERE stato = 'in_coda'").first('n')).toBe(2);
    // passate le 24 ore ripartono da sole
    await env.DB.prepare("DELETE FROM impostazioni WHERE chiave LIKE 'email_estranei:%'").run();
    await spedisci();
    expect(inviate.slice(2).map((x) => x.a)).toEqual(['lucia@esempio.it', 'bruno@esempio.it']);
  });

  it('interruttore spento con le email già in coda: quelle conferme si segnano saltate e non partono', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    await iscrivi(0, id);
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida() });
    await spegni('email_conferme');
    await spedisci();
    expect(inviate).toEqual([]);
    expect(await env.DB.prepare('SELECT stato FROM avvisi_email').first('stato')).toBe('saltato');
    expect(await env.DB.prepare('SELECT stato, destinatario, dati FROM email_conferme').first()).toEqual({
      stato: 'saltato',
      destinatario: null,
      dati: null,
    });
  });

  it('un socio che ripete iscrizione e disdetta riceve al massimo 20 conferme al giorno, ma le azioni riescono', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8) });
    for (let i = 0; i < 12; i++) {
      expect((await iscrivi(0, id)).status).toBe(200);
      expect((await annulla(0, id)).status).toBe(200);
    }
    const n = await env.DB.prepare("SELECT conteggio FROM tentativi_login WHERE chiave LIKE 'conferme-socio|%'").first(
      'conteggio',
    );
    expect(n).toBe(24);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM email_conferme').first('n')).toBe(CONFERME_SOCIO_GIORNO / 2);
  });

  it('due domande diverse con la stessa email in un giorno: una sola email', async () => {
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida() });
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida({ telefono: '3339999999' }) });
    // la stessa casella scritta in un altro modo
    const [nome, dominio] = String(richiestaValida().email).split('@');
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida({ email: `${nome}+altra@${dominio}` }) });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM richieste').first('n')).toBe(3);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM email_conferme').first('n')).toBe(1);
  });
});

describe("email di conferma dell'iscrizione", () => {
  it('socio iscritto: riepilogo, link alle sue uscite e file per il calendario', async () => {
    const id = await nuovoEvento({
      titolo: 'Monte Forato',
      tipo: 'escursione',
      data: traGiorni(8),
      ora: '07:30',
      ritrovo: 'Piazzale di prova',
    });
    const r = await iscrivi(0, id, { auto: true, posti_auto: 3, note: 'porto i bastoncini' });
    expect(r.status).toBe(200);
    await spedisci();
    expect(inviate).toHaveLength(1);
    const m = inviate[0];
    expect(m?.a).toBe('socio1@esempio.it');
    expect(m?.oggetto).toBe('Iscrizione confermata per Monte Forato');
    expect(m?.testo).toContain('Ciao Mario,');
    expect(m?.testo).toContain('Ritrovo: Piazzale di prova');
    expect(m?.testo).toContain('Ci vai: al punto di ritrovo');
    expect(m?.testo).toContain('Auto: sì, offri 3 posti');
    expect(m?.testo).toContain('Note: porto i bastoncini');
    expect(m?.testo).toContain('https://trequintitrekking.it/area/mie');
    expect(m?.testo).not.toContain('—');
    expect(m?.html).toContain('Iscrizione confermata');
    expect(m?.html).toContain('email automatica');
    expect(m?.calendario).toContain('BEGIN:VCALENDAR');
    expect(m?.calendario).toContain(`UID:evento-${id}@trequinti`);
    expect(m?.calendario).toContain('SUMMARY:Monte Forato');
  });

  it("ospite in lista d'attesa: posizione, link per cancellare e nessun allegato", async () => {
    const id = await nuovoEvento({
      titolo: 'Cena sociale',
      tipo: 'evento',
      data: traGiorni(8),
      posti: 1,
      lista_attesa: 'tutti',
      aperto_non_soci: 1,
    });
    await iscrivi(0, id);
    const r = await ospite(id, 'Lucia Ospite', 'ospite@esempio.it');
    expect(await r.json()).toMatchObject({ in_attesa: true, posizione: 1 });
    await spedisci();
    const m = inviate.find((x) => x.a === 'ospite@esempio.it');
    expect(m?.oggetto).toBe("Sei in lista d'attesa per Cena sociale");
    expect(m?.testo).toContain('al 1° posto');
    expect(m?.testo).toContain('Ciao Lucia,');
    expect(m?.testo).not.toContain('/area/');
    expect(linkDi(m)).not.toBe('');
    expect(m?.calendario).toBeNull();
  });

  it("chi cancella prima dell'invio riceve solo la conferma della disdetta", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(8) });
    await iscrivi(0, id);
    await annulla(0, id);
    await spedisci();
    expect(inviate.map((x) => x.oggetto)).toEqual(['Iscrizione cancellata per Pania']);
  });

  it('con il file per il calendario spento le conferme partono senza allegato', async () => {
    await spegni('email_calendario');
    const id = await nuovoEvento({ titolo: 'Procinto', data: traGiorni(8) });
    await iscrivi(0, id);
    await spedisci();
    expect(inviate).toHaveLength(1);
    expect(inviate[0]?.calendario).toBeNull();
    expect(inviate[0]?.testo).not.toContain('allegato');
  });

  it('con le conferme spente non parte nessuna email di conferma', async () => {
    await spegni('email_conferme');
    const id = await nuovoEvento({ titolo: 'Procinto', data: traGiorni(8) });
    expect(await (await iscrivi(0, id)).json()).toEqual({ ok: true });
    await annulla(0, id);
    await spedisci();
    expect(inviate).toEqual([]);
  });
});

describe('email di conferma della modifica', () => {
  it('una sola email con le scelte nuove, e niente se non cambia nulla', async () => {
    const id = await nuovoEvento({ titolo: 'Pizzo d’Uccello', tipo: 'escursione', data: traGiorni(8) });
    await iscrivi(0, id);
    await spedisci();
    inviate = [];
    await iscrivi(0, id); // uguale: nessuna email
    await iscrivi(0, id, { auto: true, posti_auto: 2 });
    await iscrivi(0, id, { auto: true, posti_auto: 3, partenza: true });
    await spedisci();
    expect(inviate).toHaveLength(1);
    expect(inviate[0]?.oggetto).toBe('Iscrizione aggiornata per Pizzo d’Uccello');
    expect(inviate[0]?.testo).toContain('Auto: sì, offri 3 posti');
    expect(inviate[0]?.testo).toContain('Ci vai: direttamente alla partenza');
    expect(inviate[0]?.testo).toContain('Note: nessuna');
  });

  it("una modifica prima che parta la conferma non manda un'email in più", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(8) });
    await iscrivi(0, id);
    await iscrivi(0, id, { auto: true, posti_auto: 1 });
    await spedisci();
    expect(inviate.map((x) => x.oggetto)).toEqual(['Iscrizione confermata per Pania']);
    expect(inviate[0]?.testo).toContain('Auto: sì, offri 1 posto');
  });
});

describe('email di conferma della disdetta', () => {
  it('il socio che cancella riceve la conferma e i suoi dati spariscono dopo l’invio', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(8), posti: 1, lista_attesa: 'soci' });
    await iscrivi(0, id);
    await iscrivi(1, id);
    await spedisci();
    inviate = [];
    await annulla(0, id);
    await spedisci();
    const disdetta = inviate.find((x) => x.a === 'socio1@esempio.it');
    expect(disdetta?.oggetto).toBe('Iscrizione cancellata per Monte Forato');
    expect(disdetta?.testo).toContain("Il tuo posto passa a chi era in lista d'attesa.");
    // e chi era in coda riceve il subentro
    expect(inviate.find((x) => x.a === 'socio2@esempio.it')?.oggetto).toBe('Si è liberato un posto per Monte Forato');
    const righe = await env.DB.prepare('SELECT destinatario, dati, stato FROM email_conferme').all();
    expect(righe.results).toEqual([{ destinatario: null, dati: null, stato: 'inviato' }]);
    await env.DB.prepare("UPDATE email_conferme SET creato = datetime('now', '-31 days')").run();
    expect(await pulisciConferme(env)).toBe(1);
  });

  it('nessuna email per un’uscita già passata', async () => {
    const id = await nuovoEvento({ titolo: 'Vecchia', data: traGiorni(-3) });
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(id, socio(0).id).run();
    await annulla(0, id);
    await spedisci();
    expect(inviate).toEqual([]);
  });
});

describe("disdetta dell'ospite con il link", () => {
  it('il link mostra l’uscita, la GET non cancella, il pulsante sì e il primo in coda subentra', async () => {
    const id = await nuovoEvento({
      titolo: 'Cena sociale',
      tipo: 'evento',
      data: traGiorni(8),
      posti: 1,
      lista_attesa: 'tutti',
      aperto_non_soci: 1,
    });
    await ospite(id, 'Lucia Ospite', 'ospite@esempio.it');
    await iscrivi(0, id);
    await spedisci();
    const t = decodeURIComponent(linkDi(inviate.find((x) => x.a === 'ospite@esempio.it')));
    expect(t).not.toBe('');
    inviate = [];
    const g = await chiama(`/api/ospite/iscrizione?t=${encodeURIComponent(t)}`);
    expect(await g.json()).toMatchObject({ titolo: 'Cena sociale', nome: 'Lucia', in_attesa: false });
    expect(
      (await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?').bind(id).first('n')) as number,
    ).toBe(2);
    const p = await chiama('/api/ospite/disdici', { method: 'POST', body: { t } });
    expect(p.status).toBe(200);
    const restano = await env.DB.prepare('SELECT utente_id, in_attesa FROM iscrizioni WHERE evento_id = ?')
      .bind(id)
      .all();
    expect(restano.results).toEqual([{ utente_id: socio(0).id, in_attesa: 0 }]);
    await spedisci();
    expect(inviate.find((x) => x.a === 'ospite@esempio.it')?.oggetto).toBe('Iscrizione cancellata per Cena sociale');
    expect(inviate.find((x) => x.a === 'socio1@esempio.it')?.oggetto).toBe('Si è liberato un posto per Cena sociale');
    // il link usato non vale più
    expect((await chiama('/api/ospite/disdici', { method: 'POST', body: { t } })).status).toBe(404);
  });

  it('un link manomesso non cambia nulla', async () => {
    const id = await nuovoEvento({ titolo: 'Cena', tipo: 'evento', data: traGiorni(8), aperto_non_soci: 1 });
    await ospite(id, 'Lucia Ospite', 'ospite@esempio.it');
    await spedisci();
    const t = decodeURIComponent(linkDi(inviate[0]));
    const [corpo = '', firma = ''] = t.split('.');
    const falso = `${corpo.slice(0, -2)}xx.${firma}`;
    expect((await chiama(`/api/ospite/iscrizione?t=${encodeURIComponent(falso)}`)).status).toBe(404);
    expect((await chiama('/api/ospite/disdici', { method: 'POST', body: { t: falso } })).status).toBe(404);
    expect((await chiama('/api/ospite/disdici', { method: 'POST', body: {} })).status).toBe(404);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni').first<number>('n');
    expect(n).toBe(1);
  });
});

describe('promemoria la sera prima', () => {
  /** Le 18 di oggi a Roma (16 o 17 UTC): sempre dopo le 17 italiane. */
  const sera = () => new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })}T17:30:00Z`);
  const mattina = () => new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })}T08:00:00Z`);
  const domani = () => {
    const d = new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };

  it('solo agli iscritti, uno a testa, dalle 17', async () => {
    const id = await nuovoEvento({
      titolo: 'Monte Forato',
      tipo: 'escursione',
      data: domani(),
      ora: '07:30',
      ritrovo: 'Piazzale di prova',
      posti: 1,
      lista_attesa: 'soci',
    });
    await spegni('email_conferme');
    await iscrivi(0, id);
    await iscrivi(1, id); // in coda
    expect(await accodaPromemoria(env, mattina())).toBe(0);
    expect(await accodaPromemoria(env, sera())).toBe(1);
    expect(await accodaPromemoria(env, sera())).toBe(0);
    await spedisci();
    expect(inviate).toHaveLength(1);
    expect(inviate[0]?.a).toBe('socio1@esempio.it');
    expect(inviate[0]?.oggetto).toBe('Domani Monte Forato, ci vediamo alle 07:30');
    expect(inviate[0]?.testo).toContain(`https://trequintitrekking.it/eventi/${id}`);
  });

  it('niente promemoria con l’interruttore spento o se l’uscita viene annullata', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: domani() });
    await spegni('email_conferme');
    await iscrivi(0, id);
    await spegni('email_promemoria');
    expect(await accodaPromemoria(env, sera())).toBe(0);
    await env.DB.prepare("DELETE FROM impostazioni WHERE chiave = 'funzione:email_promemoria'").run();
    expect(await accodaPromemoria(env, sera())).toBe(1);
    await env.DB.prepare("UPDATE eventi SET stato = 'annullata' WHERE id = ?").bind(id).run();
    await spedisci();
    expect(inviate).toEqual([]);
  });
});

describe('email di ricevuta della richiesta di adesione', () => {
  it('tessera, dati del bonifico e ricevuta mancante; nessuna seconda email per la stessa richiesta', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: richiestaValida() });
    expect(r.status).toBe(200);
    await chiama('/api/richiesta', { method: 'POST', body: richiestaValida() });
    await spedisci();
    expect(inviate).toHaveLength(1);
    const m = inviate[0];
    expect(m?.a).toBe('mario.rossi@esempio.it');
    expect(m?.oggetto).toBe('Abbiamo ricevuto la tua richiesta di adesione');
    expect(m?.testo).toContain('tessera partecipante');
    expect(m?.testo).toContain('Causale: Partecipante - Mario Rossi');
    expect(m?.testo).toMatch(/IBAN: IT\d\d [A-Z0-9 ]+/);
    expect(m?.testo).toContain('Ricevuta: mandala a ');
  });
});

// change rifiniture-backend, spec iscrizioni-uscite "Avvisi della propria richiesta"
describe('invio subito dopo la richiesta', () => {
  it("l'email parte dalla richiesta che l'ha accodata", async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(6) });
    await spedisci(); // prepara il Gmail finto
    segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
    // una lettura senza niente da spedire non fa partire niente
    await chiama('/api/eventi');
    expect((await iscrivi(0, id)).status).toBe(200);
    await vi.waitFor(() => expect(inviate).toHaveLength(1));
    expect(inviate[0]?.a).toBe('socio1@esempio.it');
  });

  it('due richieste servite insieme non si scambiano il segnale, e fuori da una richiesta non succede niente', async () => {
    const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
    segnalaInvio();
    const esiti = await Promise.all([
      accodaAvvisi(async () => {
        await pausa(5);
        segnalaInvio();
        await pausa(20);
      }),
      accodaAvvisi(() => pausa(10).then(() => undefined)),
    ]);
    expect(esiti).toEqual([true, false]);
  });
});
