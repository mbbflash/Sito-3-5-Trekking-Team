import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { ZAINO_PREDEFINITO } from '../../src/shared/zaino';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalle spec gestione-direttivo "Contatto per il giorno dell'uscita" e "Liste dello zaino", area-soci
// "Lista dello zaino" (change giorno-uscita-zaino). Solo dati inventati.

let direttivo = '';
let io = { id: 0, cookie: '' };

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  io = await creaSocio(direttivo);
});

const salva = (corpo: Record<string, unknown>) =>
  chiama('/api/admin/eventi', { method: 'POST', cookie: direttivo, body: corpo });

describe("Contatto per il giorno dell'uscita", () => {
  it('si salva, lo vede chi è iscritto e non l’elenco pubblico', async () => {
    const r = await salva({ titolo: 'Monte Prana', data: traGiorni(1), contatto_giorno: 'Marco 333 000 0000' });
    expect(r.status).toBe(200);
    const { id } = await r.json<{ id: number }>();
    const admin = await (await chiama('/api/admin/eventi', { cookie: direttivo })).json<Record<string, unknown>[]>();
    expect(admin.find((e) => e.id === id)?.contatto_giorno).toBe('Marco 333 000 0000');
    const pubblico = await (await chiama('/api/eventi')).text();
    expect(pubblico).not.toContain('333 000 0000');
    // chi non è iscritto non lo riceve; chi si iscrive sì
    expect(await (await chiama('/api/mie', { cookie: io.cookie })).text()).not.toContain('333 000 0000');
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(id, io.id).run();
    const mie = await (await chiama('/api/mie', { cookie: io.cookie })).json<Record<string, unknown>[]>();
    expect(mie[0]?.contatto_giorno).toBe('Marco 333 000 0000');
  });

  it('un salvataggio senza il campo lo lascia com’era, uno vuoto lo cancella', async () => {
    const id = await nuovoEvento({ titolo: 'Prana', data: traGiorni(3), contatto_giorno: 'Anna 347 000 0000' });
    expect((await salva({ id, titolo: 'Prana', data: traGiorni(3) })).status).toBe(200);
    const leggi = () =>
      env.DB.prepare('SELECT contatto_giorno AS c FROM eventi WHERE id = ?').bind(id).first<{ c: string | null }>();
    expect((await leggi())?.c).toBe('Anna 347 000 0000');
    await salva({ id, titolo: 'Prana', data: traGiorni(3), contatto_giorno: '' });
    expect((await leggi())?.c).toBeNull();
  });
});

describe('Liste dello zaino', () => {
  it('senza salvataggi valgono le liste di partenza', async () => {
    const r = await (await chiama('/api/admin/zaino', { cookie: direttivo })).json<{ salvate: boolean }>();
    expect(r).toEqual({ liste: ZAINO_PREDEFINITO, salvate: false });
    const s = await (await chiama('/api/zaino', { cookie: io.cookie })).json<{ attivo: boolean; liste: unknown }>();
    expect(s).toEqual({ attivo: true, liste: ZAINO_PREDEFINITO });
  });

  it('il direttivo cambia una lista e i soci la vedono, con la voce nel registro', async () => {
    const r = await chiama('/api/admin/zaino', {
      method: 'PUT',
      cookie: direttivo,
      body: { liste: { inverno: ['Ciaspole', '  ciaspole ', '', 'Thermos'] } },
    });
    expect(r.status).toBe(200);
    const s = await (
      await chiama('/api/zaino', { cookie: io.cookie })
    ).json<{
      liste: { inverno: string[]; estate: string[] };
    }>();
    expect(s.liste.inverno).toEqual(['Ciaspole', 'Thermos']);
    expect(s.liste.estate).toEqual(ZAINO_PREDEFINITO.estate);
    const reg = await env.DB.prepare("SELECT oggetto FROM registro_direttivo WHERE azione = 'pagina'").all();
    expect(reg.results).toEqual([{ oggetto: 'Lista dello zaino' }]);
  });

  it('solo il direttivo le cambia, e a funzione spenta i soci non le ricevono', async () => {
    expect((await chiama('/api/admin/zaino', { method: 'PUT', cookie: io.cookie, body: {} })).status).toBe(403);
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'zaino', acceso: false },
    });
    const s = await (await chiama('/api/zaino', { cookie: io.cookie })).json<{ attivo: boolean; liste: unknown }>();
    expect(s).toEqual({ attivo: false, liste: { inverno: [], primavera: [], estate: [], autunno: [] } });
    expect((await chiama('/api/zaino')).status).toBe(401);
  });
});

describe('Contatto del giorno fuori dalle pagine pubbliche', () => {
  it('la pagina pubblica dell’evento non lo contiene', async () => {
    const id = await nuovoEvento({
      titolo: 'Prana con pagina',
      data: traGiorni(3),
      pagina: '[]',
      pagina_pubblicata: 1,
      contatto_giorno: 'Anna 347 000 0000',
    });
    const r = await chiama(`/api/eventi/${id}/pagina`);
    expect(r.status).toBe(200);
    expect(await r.text()).not.toContain('347 000 0000');
  });
});

describe('Bozza e campi interni fuori dalla pagina pubblica', () => {
  // spec pagine-uscite, "Pubblicazione": le modifiche non pubblicate restano al direttivo
  it('la pagina pubblica non restituisce la bozza né i campi del direttivo', async () => {
    const id = await nuovoEvento({
      titolo: 'Pagina con bozza',
      data: traGiorni(3),
      pagina: '[]',
      pagina_pubblicata: 1,
      pagina_bozza: JSON.stringify([{ tipo: 'testo', testo: 'Ritrovo segreto non pubblicato' }]),
      in_modifica_dal: '2026-01-01 10:00:00',
      auto_salvate: '2026-01-01 10:00:00',
    });
    const r = await chiama(`/api/eventi/${id}/pagina`);
    expect(r.status).toBe(200);
    const testo = await r.text();
    expect(testo).not.toContain('Ritrovo segreto');
    const { evento } = JSON.parse(testo) as { evento: Record<string, unknown> };
    for (const campo of [
      'pagina_bozza',
      'in_modifica_da',
      'in_modifica_dal',
      'auto_salvate',
      'presenze_da',
      'contatto_giorno',
    ])
      expect(evento).not.toHaveProperty(campo);
    expect(evento).toMatchObject({ id, titolo: 'Pagina con bozza', pagina_pubblicata: 1, ha_pagina: 1 });
  });
});
