import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Rotte del direttivo che nessun test chiamava (revisione del 16 dicembre, change test-affidabili): permessi,
// risposte senza configurazione ed effetto sul database. Solo dati inventati.

let direttivo = '';
let socio = '';
beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = (await creaSocio(direttivo, 'socio-rotte@esempio.it')).cookie;
});

const post = (percorso: string, cookie: string, body: unknown = {}) =>
  chiama(percorso, { method: 'POST', cookie, body });

describe('rotte del direttivo senza test', () => {
  it('sincronizza foglio soci: solo direttivo, errore chiaro senza secret', async () => {
    expect((await post('/api/admin/foglio-soci/sincronizza', socio)).status).toBe(403);
    const r = await post('/api/admin/foglio-soci/sincronizza', direttivo);
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toBe('Foglio soci non configurato: mancano i secret.');
  });

  it('conferma di un subentro: toglie la scadenza della conferma', async () => {
    const ev = await nuovoEvento({ titolo: 'Uscita di prova', data: traGiorni(10), posti: 5 });
    const utente = await env.DB.prepare("SELECT id FROM utenti WHERE email = 'socio-rotte@esempio.it'").first<number>(
      'id',
    );
    const isc = await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, utente_id, conferma_entro) VALUES (?, ?, datetime('now', '+1 day')) RETURNING id",
    )
      .bind(ev, utente)
      .first<number>('id');
    expect((await post(`/api/admin/iscrizioni/${isc}/conferma`, socio)).status).toBe(403);
    expect(
      await env.DB.prepare('SELECT conferma_entro FROM iscrizioni WHERE id = ?').bind(isc).first('conferma_entro'),
    ).not.toBeNull();
    const r = await post(`/api/admin/iscrizioni/${isc}/conferma`, direttivo);
    expect(r.status).toBe(200);
    expect(
      await env.DB.prepare('SELECT conferma_entro FROM iscrizioni WHERE id = ?').bind(isc).first('conferma_entro'),
    ).toBeNull();
  });

  it('continua le comunicazioni: dice quante email restano in coda', async () => {
    const ev = await nuovoEvento({ titolo: 'Uscita con avviso', data: traGiorni(10) });
    const isc = await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'Ospite', 'ospite-rotte@esempio.it') RETURNING id",
    )
      .bind(ev)
      .first<number>('id');
    const com = await env.DB.prepare(
      "INSERT INTO comunicazioni (evento_id, oggetto, testo) VALUES (?, 'Cambio orario', 'Si parte alle 8') RETURNING id",
    )
      .bind(ev)
      .first<number>('id');
    expect((await post(`/api/admin/eventi/${ev}/comunicazioni/continua`, socio)).status).toBe(403);
    const vuota = await post(`/api/admin/eventi/${ev}/comunicazioni/continua`, direttivo);
    expect(await vuota.json()).toEqual({ in_coda: 0 });
    await env.DB.prepare(
      "INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo, comunicazione_id) VALUES (?, ?, 'comunicazione', ?)",
    )
      .bind(isc, ev, com)
      .run();
    const piena = await post(`/api/admin/eventi/${ev}/comunicazioni/continua`, direttivo);
    expect(await piena.json()).toEqual({ in_coda: 1 });
  });

  it('importa lo storico delle presenze: solo direttivo, link obbligatorio e valido', async () => {
    expect((await post('/api/admin/storico-presenze/importa', socio, { link: 'x' })).status).toBe(403);
    const senza = await post('/api/admin/storico-presenze/importa', direttivo, { link: '' });
    expect(senza.status).toBe(400);
    expect((await senza.json<{ errore: string }>()).errore).toBe('Incolla il link del foglio.');
    const sbagliato = await post('/api/admin/storico-presenze/importa', direttivo, {
      link: 'https://example.com/non-un-foglio',
    });
    expect(sbagliato.status).toBe(502);
    expect((await sbagliato.json<{ errore: string }>()).errore).toContain('foglio Google');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni').first('n')).toBe(0);
  });

  it('anteprima della vecchia app: solo direttivo, errore chiaro senza secret', async () => {
    expect((await post('/api/admin/vecchia-app/anteprima', socio)).status).toBe(403);
    const r = await post('/api/admin/vecchia-app/anteprima', direttivo);
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toBe('Manca il secret FOGLIO_DIRETTIVO_ID.');
  });
});
