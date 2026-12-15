import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { anonimizzaGradimenti } from '../../src/worker/gradimento';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalla spec iscrizioni-uscite "Gradimento dopo l'uscita", statistiche-uscite "Gradimento delle uscite" e
// privacy "Gradimento anonimo" (change gradimento-uscite). Solo dati inventati.

let direttivo = '';
let io = { id: 0, cookie: '' };

const iscrivi = (evento: number, utente: number, campi = '') =>
  env.DB.prepare(
    `INSERT INTO iscrizioni (evento_id, utente_id${campi ? ', ' + campi : ''}) VALUES (?, ?${campi ? ', 1' : ''})`,
  )
    .bind(evento, utente)
    .run();

const domande = async (cookie = io.cookie) =>
  (await chiama('/api/mie/gradimento', { cookie })).json<{ id: number; titolo: string }[]>();

const vota = (evento: number, voto: number, nota = '', cookie = io.cookie) =>
  chiama(`/api/eventi/${evento}/gradimento`, { method: 'POST', cookie, body: { voto, nota } });

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  io = await creaSocio(direttivo);
});

describe("Gradimento dopo l'uscita", () => {
  it('il giorno dopo chi c era vota e la domanda sparisce', async () => {
    const e = await nuovoEvento({ titolo: 'Pania della Croce', data: traGiorni(-2) });
    await iscrivi(e, io.id);
    expect((await domande()).map((d) => d.titolo)).toEqual(['Pania della Croce']);
    const r = await vota(e, 4, 'Bel percorso, ritrovo un po’ lontano');
    expect(r.status).toBe(200);
    expect(await domande()).toEqual([]);
    const g = await env.DB.prepare('SELECT voto, nota, utente_id FROM gradimenti').all();
    expect(g.results).toEqual([{ voto: 4, nota: 'Bel percorso, ritrovo un po’ lontano', utente_id: io.id }]);
  });

  it('chi non c era non può votare', async () => {
    const e = await nuovoEvento({ titolo: 'Procinto', data: traGiorni(-2) });
    await iscrivi(e, io.id, 'in_attesa');
    expect(await domande()).toEqual([]);
    const r = await vota(e, 5);
    expect(r.status).toBe(400);
    const altra = await nuovoEvento({ titolo: 'Forato', data: traGiorni(-2) });
    expect((await vota(altra, 5)).status).toBe(400);
  });

  it("fuori dalla finestra di 14 giorni e prima dell'uscita non si vota", async () => {
    const vecchia = await nuovoEvento({ titolo: 'Vecchia', data: traGiorni(-20) });
    const futura = await nuovoEvento({ titolo: 'Futura', data: traGiorni(3) });
    await iscrivi(vecchia, io.id);
    await iscrivi(futura, io.id);
    expect(await domande()).toEqual([]);
    expect((await vota(vecchia, 3)).status).toBe(400);
    expect((await vota(futura, 3)).status).toBe(400);
  });

  it('un secondo voto sostituisce il primo', async () => {
    const e = await nuovoEvento({ titolo: 'Matanna', data: traGiorni(-3) });
    await iscrivi(e, io.id);
    await vota(e, 2);
    await vota(e, 5, 'Ripensandoci, splendida');
    const g = await env.DB.prepare('SELECT voto, nota FROM gradimenti').all();
    expect(g.results).toEqual([{ voto: 5, nota: 'Ripensandoci, splendida' }]);
  });

  it('un voto fuori scala viene rifiutato', async () => {
    const e = await nuovoEvento({ titolo: 'Matanna', data: traGiorni(-3) });
    await iscrivi(e, io.id);
    expect((await vota(e, 6)).status).toBe(400);
    expect((await vota(e, 0)).status).toBe(400);
  });

  it('con la funzione spenta niente domanda e il voto è rifiutato', async () => {
    const e = await nuovoEvento({ titolo: 'Pania', data: traGiorni(-2) });
    await iscrivi(e, io.id);
    const r = await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'gradimento', acceso: false },
    });
    expect(r.status).toBe(200);
    expect(await domande()).toEqual([]);
    expect((await vota(e, 4)).status).toBe(403);
  });

  it('senza accesso non risponde', async () => {
    expect((await chiama('/api/mie/gradimento')).status).toBe(401);
  });
});

describe('Gradimento delle uscite (direttivo)', () => {
  it('media, numero di voti e note senza nomi', async () => {
    const e = await nuovoEvento({ titolo: 'Monte Gabberi', data: traGiorni(-2) });
    const soci = [io, await creaSocio(direttivo, 'b@esempio.it'), await creaSocio(direttivo, 'c@esempio.it')];
    for (const s of soci) await iscrivi(e, s.id);
    await vota(e, 5, '', soci[0]?.cookie);
    await vota(e, 4, 'Zaino pesante ma ne valeva la pena', soci[1]?.cookie);
    await vota(e, 4, 'Avrei voluto più soste', soci[2]?.cookie);
    const r = await chiama('/api/admin/gradimento', { cookie: direttivo });
    const testo = await r.text();
    expect(JSON.parse(testo)).toEqual([
      {
        id: e,
        titolo: 'Monte Gabberi',
        data: traGiorni(-2),
        media: 4.3,
        voti: 3,
        note: ['Avrei voluto più soste', 'Zaino pesante ma ne valeva la pena'],
      },
    ]);
    expect(testo).not.toContain('utente');
    expect(testo).not.toContain('esempio.it');
    // un socio non lo vede
    expect((await chiama('/api/admin/gradimento', { cookie: io.cookie })).status).toBe(403);
  });
});

describe('Gradimento anonimo', () => {
  it('31 giorni dopo l uscita il voto resta ma senza socio', async () => {
    const vecchia = await nuovoEvento({ titolo: 'Vecchia', data: traGiorni(-31) });
    const recente = await nuovoEvento({ titolo: 'Recente', data: traGiorni(-3) });
    await env.DB.prepare('INSERT INTO gradimenti (evento_id, utente_id, voto, nota) VALUES (?, ?, 4, ?), (?, ?, 5, ?)')
      .bind(vecchia, io.id, 'nota vecchia', recente, io.id, '')
      .run();
    expect(await anonimizzaGradimenti(env.DB)).toEqual({ gradimenti_anonimi: 1 });
    const g = await env.DB.prepare('SELECT evento_id, utente_id, voto, nota FROM gradimenti ORDER BY evento_id').all();
    expect(g.results).toEqual([
      { evento_id: vecchia, utente_id: null, voto: 4, nota: 'nota vecchia' },
      { evento_id: recente, utente_id: io.id, voto: 5, nota: '' },
    ]);
    // nello scarico dei propri dati solo il voto ancora collegato
    const dati = await (
      await chiama('/api/profilo/dati', { cookie: io.cookie })
    ).json<{
      voti_di_gradimento: { titolo: string }[];
    }>();
    expect(dati.voti_di_gradimento.map((v) => v.titolo)).toEqual(['Recente']);
  });
});
