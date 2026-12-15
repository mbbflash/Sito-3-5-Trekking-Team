import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import worker from '../../src/worker/index';
import { pulisciDatiScaduti } from '../../src/worker/iscrizione';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalle spec privacy e adesione-soci (change privacy-e-statuto): pulizia giornaliera dei dati scaduti.
// Date di confine: 11 mesi (si conserva) e 13 mesi (si pulisce). Solo dati inventati.

const MESE = 30.5;
const mesiFa = (m: number) => new Date(Date.now() - m * MESE * 864e5).toISOString().replace('T', ' ').slice(0, 19);

beforeEach(async () => {
  await svuota();
});

async function richiesta(campi: { stato: string; deciso: string; foglio: string; ricevuta?: string | null }) {
  const r = await env.DB.prepare(
    `INSERT INTO richieste (nome, cognome, email, telefono, tessera, privacy, stato, luogo_nascita, data_nascita,
       indirizzo, cap, comune, provincia, codice_fiscale, ricevuta, foglio_stato, deciso)
     VALUES ('Mario', 'Rossi', ?, '3331234567', 'partecipante', 1, ?, 'Lucca', '1985-12-10', 'Via Roma 1', '55100',
       'Lucca', 'LU', 'RSSMRA85T10A562S', ?, ?, ?) RETURNING id`,
  )
    .bind(`r${Math.random()}@esempio.it`, campi.stato, campi.ricevuta ?? null, campi.foglio, campi.deciso)
    .first<{ id: number }>();
  if (campi.ricevuta) await env.FOTO.put(campi.ricevuta, 'ricevuta finta');
  return r?.id ?? 0;
}
const riga = (id: number) => env.DB.prepare('SELECT * FROM richieste WHERE id = ?').bind(id).first();

describe('Iscrizioni degli ospiti', () => {
  it("cancella gli ospiti di un'uscita di 13 mesi fa e tiene i soci e le uscite recenti", async () => {
    const d = await creaDirettivo();
    const socio = await creaSocio(d);
    const vecchia = await nuovoEvento({ titolo: 'Vecchia', data: traGiorni(-13 * MESE), aperto_non_soci: 1 });
    const recente = await nuovoEvento({ titolo: 'Recente', data: traGiorni(-11 * MESE), aperto_non_soci: 1 });
    for (const ev of [vecchia, recente]) {
      await env.DB.prepare(
        "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite) VALUES (?, 'Ospite', 'o@esempio.it', '333')",
      )
        .bind(ev)
        .run();
      await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev, socio.id).run();
    }
    const n = await pulisciDatiScaduti(env);
    expect(n.ospiti).toBe(1);
    const restano = await env.DB.prepare(
      'SELECT evento_id, utente_id IS NULL AS ospite FROM iscrizioni ORDER BY evento_id, ospite',
    ).all();
    expect(restano.results).toEqual([
      { evento_id: vecchia, ospite: 0 },
      { evento_id: recente, ospite: 0 },
      { evento_id: recente, ospite: 1 },
    ]);
  });
});

describe('Richieste di adesione', () => {
  it('cancella una richiesta rifiutata da 13 mesi con la sua ricevuta e tiene quella di 11 mesi', async () => {
    const vecchia = await richiesta({
      stato: 'rifiutata',
      deciso: mesiFa(13),
      foglio: 'ok',
      ricevuta: 'ricevute/vecchia.pdf',
    });
    const recente = await richiesta({ stato: 'rifiutata', deciso: mesiFa(11), foglio: 'ok' });
    await pulisciDatiScaduti(env);
    expect(await riga(vecchia)).toBeNull();
    expect(await env.FOTO.get('ricevute/vecchia.pdf')).toBeNull();
    expect(await riga(recente)).toMatchObject({ codice_fiscale: 'RSSMRA85T10A562S' });
  });

  it('svuota una richiesta approvata da 13 mesi e copiata nel foglio, lasciando nome, email e tessera', async () => {
    const id = await richiesta({ stato: 'approvata', deciso: mesiFa(13), foglio: 'ok', ricevuta: 'ricevute/ok.pdf' });
    const n = await pulisciDatiScaduti(env);
    expect(n.svuotate).toBe(1);
    expect(await riga(id)).toMatchObject({
      nome: 'Mario',
      cognome: 'Rossi',
      tessera: 'partecipante',
      stato: 'approvata',
      luogo_nascita: null,
      data_nascita: null,
      indirizzo: null,
      cap: null,
      comune: null,
      provincia: null,
      codice_fiscale: null,
      telefono: null,
      ricevuta: null,
    });
    expect(await env.FOTO.get('ricevute/ok.pdf')).toBeNull();
    // la seconda pulizia non trova più niente da fare
    expect((await pulisciDatiScaduti(env)).svuotate).toBe(0);
  });

  it('non tocca una richiesta approvata da 13 mesi con la copia nel foglio in errore, né una di 11 mesi', async () => {
    const errore = await richiesta({
      stato: 'approvata',
      deciso: mesiFa(13),
      foglio: 'errore',
      ricevuta: 'ricevute/errore.pdf',
    });
    const recente = await richiesta({ stato: 'approvata', deciso: mesiFa(11), foglio: 'ok' });
    await pulisciDatiScaduti(env);
    expect(await riga(errore)).toMatchObject({ codice_fiscale: 'RSSMRA85T10A562S', ricevuta: 'ricevute/errore.pdf' });
    expect(await env.FOTO.get('ricevute/errore.pdf')).not.toBeNull();
    expect(await riga(recente)).toMatchObject({ telefono: '3331234567' });
  });

  it('non tocca le richieste ancora da decidere', async () => {
    const id = await richiesta({ stato: 'nuova', deciso: mesiFa(13), foglio: 'ok' });
    await pulisciDatiScaduti(env);
    expect(await riga(id)).toMatchObject({ codice_fiscale: 'RSSMRA85T10A562S' });
  });
});

it('il Worker ha il gestore della pulizia giornaliera', () => {
  expect(typeof worker.scheduled).toBe('function');
});

describe('Contatori del limite tentativi', () => {
  // change rinforzi-sicurezza e moduli-anti-robot, spec autenticazione "Limite tentativi": la finestra più lunga
  // (moduli pubblici) è di un'ora, quindi un contatore del login fermo da 16 minuti resta fino alla pulizia successiva
  it("cancella i contatori fermi da più di un'ora e lascia quelli recenti", async () => {
    const ora = Date.now();
    await env.DB.prepare('INSERT INTO tentativi_login (chiave, conteggio, dal) VALUES (?, 3, ?), (?, 2, ?)')
      .bind('1.2.3.4|vecchio@esempio.it', ora - 61 * 60 * 1000, '1.2.3.4|recente@esempio.it', ora - 16 * 60 * 1000)
      .run();
    const n = await pulisciDatiScaduti(env);
    expect(n.tentativi).toBe(1);
    const restano = await env.DB.prepare('SELECT chiave FROM tentativi_login').all<{ chiave: string }>();
    expect(restano.results.map((r) => r.chiave)).toEqual(['1.2.3.4|recente@esempio.it']);
  });
});
