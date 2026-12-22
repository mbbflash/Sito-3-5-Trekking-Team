import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { avvisaDirettivo, emailAvviso } from '../../src/worker/mcp/conferme';
import { GMAIL_URL, svuotaCacheToken } from '../../src/worker/lib/email';
import { STRUMENTI } from '../../src/worker/mcp/catalogo';
import { chiama } from './helpers';
import { accendi, collega, strumento } from './connettore-aiuti';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Azioni irreversibili del connettore (change connettore-mcp-direttivo, PR 3): l'assistente prepara, la persona
// conferma nel sito con la sua sessione; link solo suo, 10 minuti, una volta. Solo dati inventati.

let direttivo = '';
let token = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  expect((await accendi(direttivo)).status).toBe(200);
  token = (await collega(direttivo, 'modifiche')).token;
});

/** Uscita con un socio iscritto (con email): restituisce l'id dell'evento. */
async function uscita(titolo = 'Anello di prova') {
  const socio = await creaSocio(direttivo, `iscritto-${titolo.length}@esempio.it`, { cambia: false });
  const evento = await nuovoEvento({ titolo, data: traGiorni(5), ora: '08:00' });
  await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(evento, socio.id).run();
  return evento;
}

/** Il codice dal link nel testo dello strumento. */
const codiceDa = (t: string) => /\/area\/conferma\/([A-Za-z0-9_-]{22})/.exec(t)?.[1] ?? '';

const percorso = (codice: string) => `/api/conferme-connettore/${codice}`;
const decidi = (codice: string, azione: 'conferma' | 'annulla', cookie = direttivo) =>
  chiama(percorso(codice), { method: 'POST', cookie, body: { azione } });

const comunicazioni = () => env.DB.prepare('SELECT COUNT(*) AS n FROM comunicazioni').first<number>('n');

async function prepara(evento: number, testo = 'Si parte alle 8 in punto.') {
  const r = await strumento(token, 'invia_comunicazione', { evento_id: evento, oggetto: 'Ritrovo', testo });
  expect(r.errore, r.testo).toBe(false);
  return { ...r, codice: codiceDa(r.testo) };
}

/** Un secondo membro del direttivo, già entrato. */
async function altroDirettivo() {
  const vice = await creaSocio(direttivo, 'vice@esempio.it');
  await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(vice.id).run();
  return vice;
}

describe('Conferma nel sito per le azioni irreversibili', () => {
  it("l'assistente riceve riepilogo e link, e nessuna email parte", async () => {
    const evento = await uscita();
    const r = await prepara(evento);
    expect(r.codice).toHaveLength(22);
    expect(r.testo).toContain('Email a 1 persona');
    expect(r.testo).toContain('Oggetto: Ritrovo');
    expect(r.testo).toContain('Non è ancora successo nulla');
    expect(await comunicazioni()).toBe(0);
    const riga = await env.DB.prepare('SELECT codice, stato, tipo FROM conferme_connettore').first<{
      codice: string;
      stato: string;
      tipo: string;
    }>();
    // il codice è salvato solo come hash
    expect(riga).toMatchObject({ stato: 'attesa', tipo: 'sito' });
    expect(riga?.codice).not.toBe(r.codice);
    const reg = await env.DB.prepare(
      "SELECT esito, livello FROM registro_connettore WHERE strumento = 'invia_comunicazione'",
    ).first();
    expect(reg).toMatchObject({ esito: 'attesa conferma', livello: 'irreversibile' });
  });

  it('la persona apre il link, rilegge e conferma: parte con i parametri salvati', async () => {
    const evento = await uscita();
    const { codice } = await prepara(evento);
    const g = await chiama(percorso(codice), { cookie: direttivo });
    expect(g.status).toBe(200);
    const v = await g.json<{ titolo: string; riepilogo: string; client: string }>();
    expect(v.titolo).toBe('Invia una comunicazione agli iscritti');
    expect(v.riepilogo).toContain('Si parte alle 8 in punto.');
    expect(v.client).toBe('Claude');
    const c = await decidi(codice, 'conferma');
    expect(c.status).toBe(200);
    const d = await c.json<{ messaggio: string; continua?: string }>();
    expect(d.messaggio).toBe('Fatto: 1 email in partenza.');
    expect(d.continua).toBe(`/api/admin/eventi/${evento}/comunicazioni/continua`);
    const com = await env.DB.prepare('SELECT oggetto, testo FROM comunicazioni').first();
    expect(com).toEqual({ oggetto: 'Ritrovo', testo: 'Si parte alle 8 in punto.' });
    const reg = await env.DB.prepare(
      "SELECT esito, livello, client FROM registro_connettore WHERE strumento = 'invia_comunicazione' ORDER BY id DESC",
    ).first();
    expect(reg).toEqual({ esito: 'ok', livello: 'irreversibile', client: 'Claude' });
    const esito = await strumento(token, 'esito_conferma', {});
    expect(esito.testo).toContain('confermata nel sito ed eseguita');
  });

  it("l'assistente non può confermare: senza la sessione del sito non parte nulla", async () => {
    const evento = await uscita();
    const { codice } = await prepara(evento);
    const r = await chiama(percorso(codice), { method: 'POST', body: { azione: 'conferma' } });
    expect(r.status).toBe(401);
    expect(await comunicazioni()).toBe(0);
    // lo strumento non ha un codice da passare: richiamarlo prepara solo un'altra richiesta
    expect(STRUMENTI.find((s) => s.nome === 'invia_comunicazione')?.input.shape).not.toHaveProperty('codice');
  });
});

describe('Validità del link di conferma', () => {
  it("un altro membro del direttivo vede che non è sua e l'azione non parte", async () => {
    const evento = await uscita();
    const { codice } = await prepara(evento);
    const vice = await altroDirettivo();
    const g = await chiama(percorso(codice), { cookie: vice.cookie });
    expect(g.status).toBe(403);
    const e = await g.json<{ errore: string; riepilogo?: string }>();
    expect(e.errore).toContain('non è tua');
    expect(e.riepilogo).toBeUndefined();
    expect((await decidi(codice, 'conferma', vice.cookie)).status).toBe(403);
    expect(await comunicazioni()).toBe(0);
    // resta valida per chi l'ha chiesta
    expect((await decidi(codice, 'conferma')).status).toBe(200);
  });

  it('dopo 10 minuti il link non vale più', async () => {
    const evento = await uscita();
    const { codice } = await prepara(evento);
    await env.DB.prepare('UPDATE conferme_connettore SET scade = ?')
      .bind(Date.now() - 1)
      .run();
    const g = await chiama(percorso(codice), { cookie: direttivo });
    expect(g.status).toBe(410);
    expect((await g.json<{ errore: string }>()).errore).toContain('più di 10 minuti');
    expect((await decidi(codice, 'conferma')).status).toBe(410);
    expect(await comunicazioni()).toBe(0);
    expect((await strumento(token, 'esito_conferma', {})).testo).toContain('scaduta senza conferma');
  });

  it('una volta confermato, il link non vale più', async () => {
    const evento = await uscita();
    const { codice } = await prepara(evento);
    expect((await decidi(codice, 'conferma')).status).toBe(200);
    expect((await decidi(codice, 'conferma')).status).toBe(410);
    const g = await chiama(percorso(codice), { cookie: direttivo });
    expect(g.status).toBe(410);
    expect((await g.json<{ errore: string }>()).errore).toContain('già stata confermata');
    expect(await comunicazioni()).toBe(1);
  });

  it('Annulla nella pagina butta via la richiesta e lo dice all assistente', async () => {
    const evento = await uscita();
    const { codice, testo } = await prepara(evento);
    expect((await decidi(codice, 'annulla')).status).toBe(200);
    expect((await decidi(codice, 'conferma')).status).toBe(410);
    expect(await comunicazioni()).toBe(0);
    const link = /https?:\/\/\S+\/area\/conferma\/\S+/.exec(testo)?.[0];
    expect((await strumento(token, 'esito_conferma', { link })).testo).toContain('annullata dalla persona nel sito');
  });

  it('a funzione spenta la pagina non mostra né esegue nulla', async () => {
    const evento = await uscita();
    const { codice } = await prepara(evento);
    expect((await accendi(direttivo, false)).status).toBe(200);
    expect((await chiama(percorso(codice), { cookie: direttivo })).status).toBe(403);
    expect((await decidi(codice, 'conferma')).status).toBe(403);
    expect(await comunicazioni()).toBe(0);
  });

  it('un link inventato non vale', async () => {
    const r = await chiama(percorso('A'.repeat(22)), { cookie: direttivo });
    expect(r.status).toBe(404);
  });
});

describe('Paletti delle irreversibili', () => {
  it('in sola lettura non si prepara nemmeno la richiesta', async () => {
    const sola = (await collega(direttivo, 'lettura')).token;
    const evento = await uscita();
    const r = await strumento(sola, 'elimina_evento', { id: evento });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('sola lettura');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM conferme_connettore').first('n')).toBe(0);
  });

  it('un secondo invio di gruppo nei 10 minuti si ferma anche se preparato prima', async () => {
    const a = await prepara(await uscita('Prima uscita'));
    const b = await prepara(await uscita('Seconda uscita lunga'));
    expect((await decidi(a.codice, 'conferma')).status).toBe(200);
    const r = await decidi(b.codice, 'conferma');
    expect(r.status).toBe(429);
    expect(await comunicazioni()).toBe(1);
  });

  it("elimina_evento: dopo la conferma l'evento non c'è più", async () => {
    const evento = await uscita();
    const r = await strumento(token, 'elimina_evento', { id: evento });
    expect(r.testo).toContain('Elimina "Anello di prova"');
    expect(r.testo).toContain('con 1 iscrizione');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM eventi').first('n')).toBe(1);
    expect((await decidi(codiceDa(r.testo), 'conferma')).status).toBe(200);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM eventi').first('n')).toBe(0);
  });

  it("un evento che non c'è si scopre subito, senza link", async () => {
    const r = await strumento(token, 'annulla_evento', { id: 9999 });
    expect(r.errore).toBe(true);
    expect(r.testo).toContain('Evento non trovato');
  });
});

describe('Avviso al direttivo sulle azioni irreversibili', () => {
  const segreti = env as unknown as Record<string, string | undefined>;
  afterEach(() => {
    delete segreti.GMAIL_UTENTE;
    delete segreti.GMAIL_SA_EMAIL;
    delete segreti.GMAIL_SA_KEY;
    vi.unstubAllGlobals();
  });

  it("l'email dice chi, quale azione e su quale uscita, senza il testo della comunicazione", () => {
    const m = emailAvviso(
      'Bruno Vice',
      'Anna Direttivo',
      { titolo: 'Invia una comunicazione agli iscritti' },
      { client: 'Claude', oggetto: '"Anello di prova" del 20/12/2026' },
      Date.UTC(2026, 11, 18, 9, 30),
    );
    expect(m.oggetto).toBe('Connettore AI: Invia una comunicazione agli iscritti');
    expect(m.testo).toContain('Ciao Bruno,');
    expect(m.testo).toContain('Anna Direttivo ha confermato nel sito');
    expect(m.testo).toContain('(Claude)');
    expect(m.testo).toContain('Su: "Anello di prova" del 20/12/2026');
    expect(m.testo).toContain('Quando: 18/12, 10:30');
  });

  // change limiti-moduli-pubblici: il nome nella domanda e il titolo della proposta li scrive chi non è nel direttivo
  it('domande di adesione e proposte compaiono solo con il numero', () => {
    for (const [nome, atteso] of [
      ['rifiuta_adesione', "richiesta d'adesione n. 12"],
      ['elimina_proposta', 'proposta n. 12'],
    ])
      expect(STRUMENTI.find((s) => s.nome === nome)?.nellEmail?.({ id: 12 })).toBe(atteso);
  });

  it('parte solo agli altri membri attivi del direttivo', async () => {
    const vice = await altroDirettivo();
    const chiave = (await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    )) as CryptoKeyPair;
    let b = '';
    for (const x of new Uint8Array((await crypto.subtle.exportKey('pkcs8', chiave.privateKey)) as ArrayBuffer))
      b += String.fromCharCode(x);
    svuotaCacheToken();
    segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
    segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
    segreti.GMAIL_SA_KEY = `-----BEGIN PRIVATE KEY-----\n${btoa(b)}\n-----END PRIVATE KEY-----`;
    const a: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
        if (u !== GMAIL_URL) return Response.json({ access_token: 'accesso', expires_in: 3600 });
        const raw = (JSON.parse(String(init?.body)) as { raw: string }).raw;
        a.push(
          atob(raw.replace(/-/g, '+').replace(/_/g, '/'))
            .split('\r\n')
            .find((r) => r.startsWith('To:')) ?? '',
        );
        return Response.json({ id: 'email-finta' });
      }),
    );
    const io = await env.DB.prepare("SELECT id FROM utenti WHERE email = 'presidente@esempio.it'").first<number>('id');
    const s = STRUMENTI.find((x) => x.nome === 'elimina_evento');
    if (!s || !io) throw new Error('dati di prova mancanti');
    const n = await avvisaDirettivo(env, io, s, { argomenti: {}, client: 'Claude', oggetto: 'prova' });
    expect(n).toBe(1);
    expect(a).toHaveLength(1);
    expect(a[0]).toContain('vice@esempio.it');
    expect(vice.id).toBeGreaterThan(0);
  });
});
