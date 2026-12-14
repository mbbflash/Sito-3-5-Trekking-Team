import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import listaAttesa from '../../src/worker/lista-attesa.ts?raw';
import pagine from '../../src/worker/rotte/pagine.ts?raw';
import pubbliche from '../../src/worker/rotte/pubbliche.ts?raw';
import soci from '../../src/worker/rotte/soci.ts?raw';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change uscite-guidate (spec gestione-direttivo, "Uscita in bozza"). Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

interface Riga {
  id: number;
  titolo: string;
  bozza?: number;
}

const nuova = (d: string, body: Record<string, unknown>) =>
  chiama('/api/admin/eventi', { method: 'POST', cookie: d, body: { tipo: 'escursione', ...body } });

describe('uscita in bozza', () => {
  it('nasce dal pannello con la pagina e resta nascosta a pubblico e soci', async () => {
    const d = await creaDirettivo();
    const socio = await creaSocio(d);
    const r = await nuova(d, {
      titolo: 'Pania della Croce',
      data: traGiorni(12),
      bozza: true,
      pagina: [
        { tipo: 'testo', testo: 'Si parte da Piglionico.' },
        { tipo: 'script', testo: 'no' },
      ],
    });
    expect(r.status).toBe(200);
    const { id } = await r.json<{ id: number }>();
    expect(id).toBeGreaterThan(0);

    // pubblico: calendario, archivio, pagina, ICS, numeri
    const pubblici = await (await chiama('/api/eventi')).json<Riga[]>();
    expect(pubblici.find((e) => e.id === id)).toBeUndefined();
    expect((await chiama(`/api/eventi/${id}/pagina`)).status).toBe(404);
    expect(await (await chiama('/calendario.ics')).text()).not.toContain('Pania della Croce');

    // socio: niente iscrizione, come un'uscita inesistente
    const isc = await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: {} });
    expect(isc.status).toBe(404);

    // direttivo: la vede nel pannello con l'etichetta e può aprirne la pagina
    const pannello = await (await chiama('/api/admin/eventi', { cookie: d })).json<Riga[]>();
    expect(pannello.find((e) => e.id === id)?.bozza).toBe(1);
    const pag = await chiama(`/api/eventi/${id}/pagina`, { cookie: d });
    expect(pag.status).toBe(200);
    const { blocchi } = await pag.json<{ blocchi: { tipo: string }[] }>();
    expect(blocchi.map((b) => b.tipo)).toEqual(['testo']);
  });

  it("un'uscita in bozza nel passato non entra in archivio né nei numeri", async () => {
    const d = await creaDirettivo();
    await nuovoEvento({ titolo: 'Vecchia bozza', data: traGiorni(-20), tipo: 'escursione', bozza: 1 });
    await nuovoEvento({ titolo: 'Fatta davvero', data: traGiorni(-10), tipo: 'escursione' });
    const archivio = await (await chiama('/api/archivio')).json<Riga[]>();
    expect(archivio.map((e) => e.titolo)).toEqual(['Fatta davvero']);
    const numeri = await (await chiama('/api/numeri')).json<{ uscite: number }>();
    expect(numeri.uscite).toBe(1);
    const tutte = await (await chiama('/api/admin/eventi?passate=1', { cookie: d })).json<Riga[]>();
    expect(tutte.map((e) => e.titolo).sort()).toEqual(['Fatta davvero', 'Vecchia bozza']);
  });

  it('pubblicata, compare nel calendario e accetta iscrizioni', async () => {
    const d = await creaDirettivo();
    const socio = await creaSocio(d);
    const id = await nuovoEvento({ titolo: 'Monte Forato', data: traGiorni(9), tipo: 'escursione', bozza: 1 });
    const r = await chiama(`/api/admin/eventi/${id}/pubblica`, { method: 'POST', cookie: d });
    expect(r.status).toBe(200);
    const pubblici = await (await chiama('/api/eventi')).json<Riga[]>();
    expect(pubblici.find((e) => e.id === id)?.titolo).toBe('Monte Forato');
    const isc = await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: {} });
    expect(isc.status).toBe(200);
  });

  it('una nuova uscita senza scelta nasce pubblicata; la modifica senza scelta non cambia lo stato', async () => {
    const d = await creaDirettivo();
    const { id } = await (await nuova(d, { titolo: 'Procinto', data: traGiorni(15) })).json<{ id: number }>();
    expect((await (await chiama('/api/eventi')).json<Riga[]>()).some((e) => e.id === id)).toBe(true);
    const bozza = await nuovoEvento({ titolo: 'Bozza', data: traGiorni(16), tipo: 'escursione', bozza: 1 });
    await nuova(d, { id: bozza, titolo: 'Bozza rinominata', data: traGiorni(16) });
    const riga = await env.DB.prepare('SELECT titolo, bozza FROM eventi WHERE id = ?')
      .bind(bozza)
      .first<{ titolo: string; bozza: number }>();
    expect(riga).toEqual({ titolo: 'Bozza rinominata', bozza: 1 });
  });

  it('con iscritti non può tornare bozza', async () => {
    const d = await creaDirettivo();
    const socio = await creaSocio(d);
    const id = await nuovoEvento({ titolo: 'Corchia', data: traGiorni(8), tipo: 'escursione' });
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(id, socio.id).run();
    const r = await nuova(d, { id, titolo: 'Corchia', data: traGiorni(8), bozza: true });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toBe("L'uscita ha già degli iscritti: non può tornare bozza.");
  });

  it('pubblicare e vedere le bozze è riservato al direttivo', async () => {
    const d = await creaDirettivo();
    const socio = await creaSocio(d);
    const id = await nuovoEvento({ titolo: 'Bozza', data: traGiorni(9), tipo: 'escursione', bozza: 1 });
    expect((await chiama(`/api/admin/eventi/${id}/pubblica`, { method: 'POST', cookie: socio.cookie })).status).toBe(
      403,
    );
    expect((await chiama('/api/admin/eventi', { cookie: socio.cookie })).status).toBe(403);
  });
});

describe('query pubbliche sulle uscite', () => {
  // Fuori dal pannello del direttivo le uscite si leggono dalla vista eventi_pubblicati: una query su eventi
  // mostrerebbe anche le bozze. L'unica eccezione dichiarata è la pagina dell'uscita, controllata a mano.
  it('pubbliche, soci, lista d attesa e pagine del sito leggono la vista eventi_pubblicati', () => {
    for (const [file, codice] of Object.entries({ pubbliche, soci, listaAttesa, pagine })) {
      const dirette = codice
        .split('\n')
        .filter((r) => /\b(FROM|JOIN)\s+eventi\b(?!_)/.test(r) && !r.includes('solo per il direttivo'));
      expect(dirette, file).toEqual([]);
    }
  });
});
