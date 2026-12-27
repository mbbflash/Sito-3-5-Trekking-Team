import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { accodaPromemoria, inviaAvvisi } from '../../src/worker/avvisi';
import { pulisciComunicazioni } from '../../src/worker/comunicazioni';
import { svuotaCacheToken } from '../../src/worker/lib/email';
import type { StatoComunicazioni } from '../../src/shared/tipi';
import { accendiGmail, spegniGmail, type EmailLetta } from './google-finto';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change comunicazioni-dal-sito (spec gestione-direttivo "Invio dal sito delle comunicazioni" e
// "Storico delle comunicazioni inviate"; privacy "Comunicazioni del direttivo inviate dal sito"). Solo dati inventati.
// Come in avvisi-email.test.ts le richieste girano senza GMAIL_UTENTE: le email restano in coda e si spediscono a
// mano verso un Gmail finto.

let inviate: EmailLetta[] = [];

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
  // le conferme di iscrizione (change email-conferme-iscrizioni) qui restano spente: si contano solo le comunicazioni
  await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('funzione:email_conferme', '0')").run();
});
afterEach(() => {
  spegniGmail();
});

/** Accende il Gmail finto e spedisce la coda. */
async function spedisci(opz: { max?: number } = {}) {
  await accendiGmail((e) => inviate.push(e));
  return inviaAvvisi(env, { pausaMs: 0, ...opz });
}

const iscrivi = (k: number, id: number, attesa = true) =>
  chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio(k).cookie, body: { attesa } });
const URL_COM = (id: number) => `/api/admin/eventi/${id}/comunicazioni`;
const invia = (id: number, oggetto = 'Informazioni per Monte Forato', testo = 'Ciao a tutti,\n\nritrovo alle 8.') =>
  chiama(URL_COM(id), { method: 'POST', cookie: direttivo, body: { oggetto, testo } });
const stato = async (id: number) => (await chiama(URL_COM(id), { cookie: direttivo })).json<StatoComunicazioni>();

/** Uscita con i 3 soci iscritti, l'ultimo in lista d'attesa, e un ospite con la stessa email del primo socio. */
async function uscitaConIscritti(): Promise<number> {
  const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(5), posti: 2, lista_attesa: 'soci' });
  for (const k of [0, 1, 2]) expect((await iscrivi(k, id)).status).toBe(200);
  await env.DB.prepare(
    "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'Ospite Doppio', 'SOCIO1@esempio.it')",
  )
    .bind(id)
    .run();
  return id;
}

describe('invio dal sito delle comunicazioni', () => {
  it("un'email per indirizzo agli iscritti con il posto, testo del direttivo com'è scritto", async () => {
    const id = await uscitaConIscritti();
    const prima = await stato(id);
    expect(prima.attiva).toBe(true);
    expect(prima.destinatari.map((d) => d.nome)).toEqual(['Mario Socio', 'Mario Socio']);
    const r = await invia(id);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, destinatari: 2 });
    expect(await spedisci()).toMatchObject({ inviati: 2 });
    expect(inviate.map((m) => m.a).sort()).toEqual(['socio1@esempio.it', 'socio2@esempio.it']);
    expect(inviate[0]?.oggetto).toBe('Informazioni per Monte Forato');
    expect(inviate[0]?.testo).toContain('Ciao a tutti,\n\nritrovo alle 8.');
    expect(inviate[0]?.testo).toContain('trequintitrekking@gmail.com');
  });

  it("lo storico mostra data, oggetto, chi l'ha inviata e i conteggi", async () => {
    const id = await uscitaConIscritti();
    await invia(id);
    expect((await stato(id)).inviate).toEqual([
      expect.objectContaining({ oggetto: 'Informazioni per Monte Forato', autore: 'Anna Direttivo', in_coda: 2 }),
    ]);
    await spedisci();
    expect((await stato(id)).inviate[0]).toMatchObject({ inviate: 2, in_coda: 0, errori: 0 });
  });

  it('la stessa comunicazione entro 10 minuti non riparte', async () => {
    const id = await uscitaConIscritti();
    expect((await invia(id)).status).toBe(200);
    const r = await invia(id);
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ errore: expect.stringContaining('appena') });
    // un testo diverso invece parte
    expect((await invia(id, 'Cambio ritrovo', 'Ci vediamo alle 9.')).status).toBe(200);
    expect((await stato(id)).inviate).toHaveLength(2);
  });

  // change dati-soci-coerenti
  it('due invii nello stesso istante: ne parte uno solo', async () => {
    const id = await uscitaConIscritti();
    const esiti = await Promise.all([invia(id), invia(id)]);
    expect(esiti.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await stato(id)).inviate).toHaveLength(1);
    expect(await spedisci()).toMatchObject({ inviati: 2 });
  });

  it('se le email non entrano in coda la comunicazione non risulta inviata e si può riprovare', async () => {
    const id = await uscitaConIscritti();
    await env.DB.prepare(
      "CREATE TRIGGER guasto BEFORE INSERT ON avvisi_email BEGIN SELECT RAISE(ABORT, 'guasto'); END",
    ).run();
    try {
      expect((await invia(id)).status).toBe(500);
    } finally {
      await env.DB.prepare('DROP TRIGGER guasto').run();
    }
    expect((await stato(id)).inviate).toHaveLength(0);
    expect((await invia(id)).status).toBe(200);
  });

  it('chi disdice dopo la richiesta non riceve nulla', async () => {
    const id = await uscitaConIscritti();
    await invia(id);
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio(1).cookie });
    await spedisci();
    expect(inviate.map((m) => m.a)).not.toContain('socio2@esempio.it');
  });

  it('testo vuoto, uscita senza iscritti, funzione spenta e socio senza permessi', async () => {
    const id = await uscitaConIscritti();
    expect((await invia(id, 'Oggetto', '   ')).status).toBe(400);
    const vuota = await nuovoEvento({ titolo: 'Senza nessuno', data: traGiorni(5) });
    expect((await invia(vuota)).status).toBe(400);
    expect((await invia(99999)).status).toBe(404);
    const socioPost = await chiama(URL_COM(id), {
      method: 'POST',
      cookie: socio(0).cookie,
      body: { oggetto: 'x', testo: 'y' },
    });
    expect(socioPost.status).toBe(403);
    await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('funzione:comunicazioni_sito', '0')").run();
    expect((await stato(id)).attiva).toBe(false);
    expect((await invia(id)).status).toBe(403);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM comunicazioni').first('n')).toBe(0);
  });

  it('oggetto o testo troppo lunghi sono rifiutati, non tagliati', async () => {
    const id = await uscitaConIscritti();
    expect((await invia(id, 'x'.repeat(151))).status).toBe(400);
    expect((await invia(id, 'Oggetto', 'x'.repeat(5001))).status).toBe(400);
  });

  it('continua fa partire un altro giro finché ci sono email in coda', async () => {
    const id = await uscitaConIscritti();
    await invia(id);
    const r = await chiama(`${URL_COM(id)}/continua`, { method: 'POST', cookie: direttivo });
    expect(await r.json()).toEqual({ in_coda: 2 });
    await spedisci();
    const dopo = await chiama(`${URL_COM(id)}/continua`, { method: 'POST', cookie: direttivo });
    expect(await dopo.json()).toEqual({ in_coda: 0 });
  });

  it('dopo 30 giorni testo e coda della comunicazione si cancellano', async () => {
    const id = await uscitaConIscritti();
    await invia(id);
    await env.DB.prepare("UPDATE comunicazioni SET creato = datetime('now', '-31 days')").run();
    expect(await pulisciComunicazioni(env)).toBe(1);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM comunicazioni').first('n')).toBe(0);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM avvisi_email').first('n')).toBe(0);
  });
});

// change annullamento-che-annulla (spec gestione-direttivo "Annullamento inviato dal sito"): il modello Annullamento
// mandato dal sito annulla anche l'uscita, così il promemoria della sera prima non parte.
describe('annullamento inviato dal sito', () => {
  const sera = () => new Date(`${new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' })}T17:30:00Z`);
  const annulla = (id: number) =>
    chiama(URL_COM(id), {
      method: 'POST',
      cookie: direttivo,
      body: { oggetto: 'Annullata: Monte Forato', testo: "Ciao a tutti,\n\nl'uscita è annullata.", segna: 'annullata' },
    });
  const statoUscita = (id: number) => env.DB.prepare('SELECT stato FROM eventi WHERE id = ?').bind(id).first('stato');
  const avvisi = async (id: number) =>
    (
      await env.DB.prepare(
        `SELECT a.tipo, COALESCE(u.email, i.email_ospite) AS email FROM avvisi_email a
         JOIN iscrizioni i ON i.id = a.iscrizione_id LEFT JOIN utenti u ON u.id = i.utente_id
         WHERE a.evento_id = ? ORDER BY a.tipo, email`,
      )
        .bind(id)
        .all<{ tipo: string; email: string }>()
    ).results.map((r) => `${r.tipo} ${r.email.toLowerCase()}`);

  async function uscitaDomani(): Promise<number> {
    // domani in Italia, come sera(): tra mezzanotte e l'una il giorno UTC è ancora quello prima
    const domani = new Date(sera().getTime() + 864e5).toISOString().slice(0, 10);
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: domani, posti: 2, lista_attesa: 'soci' });
    for (const k of [0, 1, 2]) expect((await iscrivi(k, id)).status).toBe(200);
    return id;
  }

  it("segna l'uscita Annullata, scrive il registro e il promemoria non parte", async () => {
    const id = await uscitaDomani();
    const r = await annulla(id);
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, destinatari: 2, stato_uscita: 'annullata' });
    expect(await statoUscita(id)).toBe('annullata');
    const voce = await env.DB.prepare(
      "SELECT oggetto, dettaglio FROM registro_direttivo WHERE azione = 'stato_uscita'",
    ).first<{ oggetto: string; dettaglio: string }>();
    expect(voce?.dettaglio).toBe('annullata');
    expect(voce?.oggetto).toContain('Monte Forato');
    // il testo del direttivo a chi ha il posto, l'email automatica solo a chi è in lista d'attesa
    expect(await avvisi(id)).toEqual([
      'annullata socio3@esempio.it',
      'comunicazione socio1@esempio.it',
      'comunicazione socio2@esempio.it',
    ]);
    expect(await accodaPromemoria(env, sera())).toBe(0);
    await spedisci();
    expect(inviate.map((m) => `${m.a} ${m.oggetto.startsWith('Annullata:') ? 'testo' : 'automatica'}`).sort()).toEqual([
      'socio1@esempio.it testo',
      'socio2@esempio.it testo',
      'socio3@esempio.it automatica',
    ]);
  });

  it("rimandata: stato e avviso automatico di rinvio solo alla lista d'attesa", async () => {
    const id = await uscitaDomani();
    const r = await chiama(URL_COM(id), {
      method: 'POST',
      cookie: direttivo,
      body: {
        oggetto: 'Rinviata: Monte Forato',
        testo: 'Ciao a tutti,\n\nci rivediamo più avanti.',
        segna: 'rimandata',
      },
    });
    expect(await r.json()).toMatchObject({ ok: true, stato_uscita: 'rimandata' });
    expect(await statoUscita(id)).toBe('rimandata');
    expect(await avvisi(id)).toEqual([
      'comunicazione socio1@esempio.it',
      'comunicazione socio2@esempio.it',
      'rimandata socio3@esempio.it',
    ]);
    expect(await accodaPromemoria(env, sera())).toBe(0);
  });

  it('un valore diverso da annullata o rimandata è rifiutato', async () => {
    const id = await uscitaDomani();
    const r = await chiama(URL_COM(id), {
      method: 'POST',
      cookie: direttivo,
      body: { oggetto: 'x', testo: 'y', segna: 'cancellata' },
    });
    expect(await r.json()).toMatchObject({ ok: true, stato_uscita: null });
    expect(await statoUscita(id)).toBe('');
  });

  it("senza segna l'uscita resta in programma (anche col testo di annullamento)", async () => {
    const id = await uscitaDomani();
    expect((await invia(id, 'Annullata: Monte Forato', "Ciao a tutti,\n\nl'uscita è annullata.")).status).toBe(200);
    expect(await statoUscita(id)).toBe('');
    expect(await accodaPromemoria(env, sera())).toBe(2);
  });

  it("con l'uscita già annullata parte solo la comunicazione, senza un secondo cambio di stato", async () => {
    const id = await uscitaDomani();
    expect(
      (
        await chiama(`/api/admin/eventi/${id}/stato`, {
          method: 'POST',
          cookie: direttivo,
          body: { stato: 'annullata' },
        })
      ).status,
    ).toBe(200);
    const prima = await avvisi(id);
    const r = await annulla(id);
    expect(await r.json()).toMatchObject({ ok: true, stato_uscita: null });
    expect(await statoUscita(id)).toBe('annullata');
    expect(
      await env.DB.prepare("SELECT COUNT(*) AS n FROM registro_direttivo WHERE azione = 'stato_uscita'").first('n'),
    ).toBe(1);
    const dopo = await avvisi(id);
    expect(dopo.filter((a) => a.startsWith('annullata'))).toEqual(prima.filter((a) => a.startsWith('annullata')));
    expect(dopo.filter((a) => a.startsWith('comunicazione'))).toHaveLength(2);
  });
});
