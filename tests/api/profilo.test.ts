import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { unisci } from '../../src/worker/persone';
import { datiProfilo, pulisciProfili } from '../../src/worker/profilo';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalla spec area-soci "Preferenze per le auto", "Contatto di emergenza", "Chi vede il contatto di
// emergenza", dalla spec gestione-direttivo "Iscritti a un'uscita" e dalla spec privacy "Cancellazione automatica
// dei dati del profilo" (change area-socio-arricchita). Solo dati inventati.

const segreti = env as unknown as Record<string, string | undefined>;
let direttivo = '';
let socio = { id: 0, cookie: '' };

const profilo = async (cookie = socio.cookie) =>
  (await chiama('/api/profilo', { cookie })).json<{
    auto_abituale: number;
    posti_abituali: number | null;
    zona_partenza: string | null;
    emergenza_nome: string | null;
    emergenza_telefono: string | null;
  }>();
const preferenze = (body: Record<string, unknown>, cookie = socio.cookie) =>
  chiama('/api/profilo/preferenze', { method: 'POST', cookie, body });
const emergenza = (body: Record<string, unknown>, cookie = socio.cookie) =>
  chiama('/api/profilo/emergenza', { method: 'POST', cookie, body });

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo);
});
const FOGLIO = ['GOOGLE_SA_EMAIL', 'GOOGLE_SA_KEY', 'FOGLIO_SOCI_ID', 'FOGLIO_SOCI_SCHEDA'];
afterEach(() => {
  for (const k of FOGLIO) segreti[k] = undefined;
});

describe('Preferenze per le auto', () => {
  it('senza preferenze: niente auto, posti mai indicati', async () => {
    expect(await profilo()).toMatchObject({ auto_abituale: 0, posti_abituali: null, zona_partenza: null });
  });

  it('salva auto, posti e zona, e /api/me li dà al modulo di iscrizione', async () => {
    expect((await preferenze({ auto: true, posti: 3, zona: 'Lucca centro' })).status).toBe(200);
    expect(await profilo()).toMatchObject({ auto_abituale: 1, posti_abituali: 3, zona_partenza: 'Lucca centro' });
    const me = await (await chiama('/api/me', { cookie: socio.cookie })).json<{ utente: Record<string, unknown> }>();
    expect(me.utente).toMatchObject({ auto_abituale: 1, posti_abituali: 3 });
    // la zona non serve al modulo: resta fuori da /api/me
    expect(me.utente).not.toHaveProperty('zona_partenza');
  });

  it('posti tra 0 e 8, zona tagliata a 60 caratteri, senza auto i posti non contano', async () => {
    await preferenze({ auto: true, posti: 20, zona: 'x'.repeat(100) });
    const p = await profilo();
    expect(p.posti_abituali).toBe(8);
    expect(p.zona_partenza).toHaveLength(60);
    await preferenze({ auto: false, posti: 5, zona: '' });
    expect(await profilo()).toMatchObject({ auto_abituale: 0, posti_abituali: null, zona_partenza: null });
  });

  it('con il foglio soci collegato vale subito, senza approvazione del direttivo', async () => {
    for (const k of FOGLIO) segreti[k] = 'finto';
    // con il foglio collegato il telefono diventa una proposta per il direttivo: le preferenze no
    expect(
      await (await chiama('/api/profilo', { method: 'POST', cookie: socio.cookie, body: { telefono: '3' } })).json(),
    ).toEqual({
      ok: true,
      in_attesa: true,
    });
    await preferenze({ auto: true, posti: 3 });
    expect((await profilo()).auto_abituale).toBe(1);
    const proposte = await env.DB.prepare('SELECT campo FROM modifiche_foglio').all();
    expect(proposte.results).toEqual([{ campo: 'telefono' }]);
  });

  it("l'iscrizione cambiata per una sola uscita non tocca le preferenze", async () => {
    await preferenze({ auto: true, posti: 3 });
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: { auto: false } });
    expect((await profilo()).auto_abituale).toBe(1);
  });
});

// change dati-soci-coerenti: con i valori vuoti il socio crederebbe di averli persi, e salvando li perderebbe davvero
it('se il database non risponde il Profilo dà errore, non dati vuoti', async () => {
  const rotto = { prepare: () => ({ bind: () => ({ first: () => Promise.reject(new Error('D1 fermo')) }) }) };
  await expect(datiProfilo(rotto as unknown as D1Database, 1)).rejects.toThrow('D1 fermo');
});

describe('Contatto di emergenza', () => {
  it('salva nome e telefono, e il direttivo li vede nell’elenco iscritti e nella scheda', async () => {
    expect((await emergenza({ nome: 'Anna Familiare', telefono: '333 1234567' })).status).toBe(200);
    expect(await profilo()).toMatchObject({ emergenza_nome: 'Anna Familiare', emergenza_telefono: '333 1234567' });
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: {} });
    await preferenze({ auto: false, zona: 'Capannori' });
    const elenco = await (
      await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: direttivo })
    ).json<Record<string, unknown>[]>();
    expect(elenco.find((x) => x.utente_id === socio.id)).toMatchObject({
      emergenza_nome: 'Anna Familiare',
      emergenza_telefono: '333 1234567',
      zona_partenza: 'Capannori',
    });
    const scheda = await (
      await chiama(`/api/admin/soci/${socio.id}/curriculum`, { cookie: direttivo })
    ).json<{
      emergenza: unknown;
    }>();
    expect(scheda.emergenza).toEqual({ nome: 'Anna Familiare', telefono: '333 1234567' });
  });

  it('il nome senza telefono si rifiuta; il solo telefono va bene', async () => {
    const r = await emergenza({ nome: 'Anna Familiare', telefono: '' });
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ errore: 'Scrivi anche il telefono del contatto di emergenza.' });
    expect((await emergenza({ nome: '', telefono: '333 1234567' })).status).toBe(200);
    expect(await profilo()).toMatchObject({ emergenza_nome: null, emergenza_telefono: '333 1234567' });
  });

  it('limiti di lunghezza: 80 caratteri il nome, 30 il telefono', async () => {
    await emergenza({ nome: 'n'.repeat(120), telefono: '3'.repeat(50) });
    const p = await profilo();
    expect(p.emergenza_nome).toHaveLength(80);
    expect(p.emergenza_telefono).toHaveLength(30);
  });

  it('svuotando nome e telefono il contatto sparisce anche per il direttivo', async () => {
    await emergenza({ nome: 'Anna Familiare', telefono: '333 1234567' });
    await emergenza({ nome: '', telefono: '' });
    expect(await profilo()).toMatchObject({ emergenza_nome: null, emergenza_telefono: null });
    const scheda = await (
      await chiama(`/api/admin/soci/${socio.id}/curriculum`, { cookie: direttivo })
    ).json<{
      emergenza: unknown;
    }>();
    expect(scheda.emergenza).toBeNull();
  });

  it('un socio riceve solo il proprio contatto, mai quello di altri soci', async () => {
    await emergenza({ nome: 'Anna Familiare', telefono: '333 1234567' });
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: {} });
    expect((await profilo(altro.cookie)).emergenza_nome).toBeNull();
    for (const url of ['/api/me', '/api/profilo', '/api/eventi', '/api/mie', '/api/mie/compagni']) {
      const testo = await (await chiama(url, { cookie: altro.cookie })).text();
      expect(testo, url).not.toContain('Anna Familiare');
    }
    expect((await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: altro.cookie })).status).toBe(403);
  });

  it('senza accesso le API del Profilo non rispondono', async () => {
    expect((await chiama('/api/profilo')).status).toBe(401);
    expect((await chiama('/api/profilo/emergenza', { method: 'POST', body: { telefono: '1' } })).status).toBe(401);
    expect((await chiama('/api/profilo/preferenze', { method: 'POST', body: { auto: true } })).status).toBe(401);
  });
});

describe('Pulizia e unione', () => {
  it('chi è stato disattivato da meno di 30 giorni tiene il contatto di emergenza', async () => {
    await emergenza({ nome: 'Anna Familiare', telefono: '333 1234567' });
    await env.DB.prepare("UPDATE utenti SET attivo = 0, disattivato = datetime('now', '-29 days') WHERE id = ?")
      .bind(socio.id)
      .run();
    expect(await pulisciProfili(env.DB)).toEqual({ emergenze: 0 });
    await env.DB.prepare("UPDATE utenti SET disattivato = datetime('now', '-31 days') WHERE id = ?")
      .bind(socio.id)
      .run();
    expect(await pulisciProfili(env.DB)).toEqual({ emergenze: 1 });
  });

  it('la pulizia giornaliera cancella il contatto di emergenza di chi non è più attivo', async () => {
    await emergenza({ nome: 'Anna Familiare', telefono: '333 1234567' });
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    await emergenza({ nome: 'Bruno Familiare', telefono: '333 7654321' }, altro.cookie);
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(socio.id).run();
    expect(await pulisciProfili(env.DB)).toEqual({ emergenze: 1 });
    const righe = await env.DB.prepare('SELECT id, emergenza_nome FROM utenti WHERE id IN (?, ?) ORDER BY id')
      .bind(socio.id, altro.id)
      .all();
    expect(righe.results).toEqual([
      { id: socio.id, emergenza_nome: null },
      { id: altro.id, emergenza_nome: 'Bruno Familiare' },
    ]);
  });

  it('unendo due righe restano le scelte sulle email, il ritrovo, il passaggio e la tessera', async () => {
    const doppia = await creaSocio(direttivo, 'doppia@esempio.it');
    const autista = await creaSocio(direttivo, 'autista@esempio.it');
    await env.DB.batch([
      env.DB.prepare(
        `UPDATE utenti SET email_promemoria = 0, email_novita = 1, ritrovo_abituale = 'Lucca stadio',
           passaggio_abituale = ?, scadenza = '2027-05-01', numero_tessera = '77' WHERE id = ?`,
      ).bind(autista.id, doppia.id),
      // una riga viaggiava con l'altra: dopo l'unione non resta un passaggio con se stessa
      env.DB.prepare("UPDATE utenti SET passaggio_abituale = ?, scadenza = '2026-05-01' WHERE id = ?").bind(
        doppia.id,
        socio.id,
      ),
    ]);
    expect(await unisci(env.DB, socio.id, doppia.id)).toBe(true);
    expect(
      await env.DB.prepare(
        `SELECT email_promemoria, email_novita, ritrovo_abituale, passaggio_abituale, scadenza, numero_tessera
         FROM utenti WHERE id = ?`,
      )
        .bind(socio.id)
        .first(),
    ).toEqual({
      email_promemoria: 0,
      email_novita: 1,
      ritrovo_abituale: 'Lucca stadio',
      passaggio_abituale: autista.id,
      scadenza: '2027-05-01',
      numero_tessera: '77',
    });
  });

  it('unendo due righe restano preferenze e contatto della principale o, se mancano, dell’altra', async () => {
    const doppia = await creaSocio(direttivo, 'doppia@esempio.it');
    await preferenze({ auto: true, posti: 2, zona: 'Altopascio' }, doppia.cookie);
    await emergenza({ nome: 'Anna Familiare', telefono: '333 1234567' }, doppia.cookie);
    await preferenze({ auto: false, zona: 'Lucca' });
    expect(await unisci(env.DB, socio.id, doppia.id)).toBe(true);
    const u = await env.DB.prepare(
      'SELECT auto_abituale, posti_abituali, zona_partenza, emergenza_nome, emergenza_telefono FROM utenti WHERE id = ?',
    )
      .bind(socio.id)
      .first();
    expect(u).toEqual({
      auto_abituale: 1,
      posti_abituali: 2,
      zona_partenza: 'Lucca',
      emergenza_nome: 'Anna Familiare',
      emergenza_telefono: '333 1234567',
    });
  });
});
