import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Blocco } from '../../src/shared/blocchi';
import { GUIDA_PARTENZA, type ImpostazioniGuida } from '../../src/shared/guida';
import { blocchiPredefiniti } from '../../src/shared/pagine-predefinite';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Scenari della spec guida-prima-uscita (change guida-prima-uscita). Solo dati inventati.

const SITO = 'https://trequintitrekking.it';
type StatoGuida = { impostazioni: ImpostazioniGuida; online: string; oggi: string };
type Pagina = { titolo: string; versione: string; blocchi: Blocco[] };

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
});

const salvaGuida = (corpo: unknown, cookie = d) => chiama('/api/admin/guida', { method: 'PUT', cookie, body: corpo });
const tuttoLAnno = { attiva: true, dal: '01-01', al: '12-31' };

describe('Guida per la prima uscita', () => {
  it('di partenza: generale online, contenuto del codice', async () => {
    const r = await chiama('/api/pagine/prima-uscita');
    expect(r.status).toBe(200);
    const p = await r.json<Pagina>();
    expect(p.titolo).toBe('La tua prima uscita');
    expect(p.versione).toBe('generale');
    expect(p.blocchi).toEqual(blocchiPredefiniti('prima-uscita'));
    const s = await (await chiama('/api/admin/guida', { cookie: d })).json<StatoGuida>();
    expect(s.impostazioni).toEqual(GUIDA_PARTENZA);
    expect(s.online).toBe('generale');
  });

  it('le versioni di stagione non hanno un indirizzo pubblico', async () => {
    expect((await chiama('/api/pagine/prima-uscita-estate')).status).toBe(404);
    expect((await chiama(`${SITO}/prima-uscita-estate`)).status).toBe(404);
    const xml = await (await chiama(`${SITO}/sitemap.xml`)).text();
    expect(xml).toContain(`<loc>${SITO}/prima-uscita</loc>`);
    expect(xml).not.toContain('prima-uscita-');
  });

  it('stagione accesa nel periodo di oggi: online quella versione', async () => {
    const r = await salvaGuida({ ...GUIDA_PARTENZA, stagioni: { ...GUIDA_PARTENZA.stagioni, inverno: tuttoLAnno } });
    expect(r.status).toBe(200);
    expect((await r.json<StatoGuida>()).online).toBe('inverno');
    const p = await (await chiama('/api/pagine/prima-uscita')).json<Pagina>();
    expect(p.versione).toBe('inverno');
    expect(p.blocchi).toEqual(blocchiPredefiniti('prima-uscita-inverno'));
  });

  it('versione fissa e modifica pubblicata dal direttivo', async () => {
    await salvaGuida({ ...GUIDA_PARTENZA, modo: 'fissa', fissa: 'autunno' });
    const b = await (
      await chiama('/api/admin/pagine-sito/prima-uscita-autunno/bozza', { cookie: d })
    ).json<{ blocchi: Blocco[]; versione: number }>();
    const blocchi = b.blocchi.map((x) => (x.tipo === 'intestazione' ? { ...x, titolo: 'Benvenuto in autunno' } : x));
    const s = await chiama('/api/admin/pagine-sito/prima-uscita-autunno/bozza', {
      method: 'PUT',
      cookie: d,
      body: { blocchi, versione: b.versione },
    });
    const { versione } = await s.json<{ versione: number }>();
    expect(
      (
        await chiama('/api/admin/pagine-sito/prima-uscita-autunno/pubblica', {
          method: 'POST',
          cookie: d,
          body: { versione },
        })
      ).status,
    ).toBe(200);
    const p = await (await chiama('/api/pagine/prima-uscita')).json<Pagina>();
    expect(p.versione).toBe('autunno');
    expect(p.blocchi[0]).toMatchObject({ titolo: 'Benvenuto in autunno' });
    const html = await (await chiama(`${SITO}/prima-uscita`)).text();
    expect(html).toContain('<title>La tua prima uscita');
  });

  it('spenta dal direttivo: la pagina non esiste e il link sparisce', async () => {
    const prima = await (await chiama('/api/impostazioni')).json<{ funzioni: Record<string, boolean> }>();
    expect(prima.funzioni.guida_prima_uscita).toBe(true);
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: d,
      body: { chiave: 'guida_prima_uscita', acceso: false },
    });
    expect((await chiama('/api/pagine/prima-uscita')).status).toBe(404);
    expect((await chiama(`${SITO}/prima-uscita`)).status).toBe(404);
    expect(await (await chiama(`${SITO}/sitemap.xml`)).text()).not.toContain('prima-uscita');
    const dopo = await (await chiama('/api/impostazioni')).json<{ funzioni: Record<string, boolean> }>();
    expect(dopo.funzioni.guida_prima_uscita).toBe(false);
  });

  it('periodo non valido: rifiutato, impostazioni invariate', async () => {
    const r = await salvaGuida({
      ...GUIDA_PARTENZA,
      stagioni: { ...GUIDA_PARTENZA.stagioni, estate: { attiva: true, dal: '02-31', al: '09-22' } },
    });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('estate');
    const s = await (await chiama('/api/admin/guida', { cookie: d })).json<StatoGuida>();
    expect(s.impostazioni).toEqual(GUIDA_PARTENZA);
  });

  it('socio senza ruolo direttivo: errore di permessi', async () => {
    const socio = await creaSocio(d);
    const r = await salvaGuida({ ...GUIDA_PARTENZA, modo: 'fissa' }, socio.cookie);
    expect(r.status).toBe(403);
  });

  it('il cambio finisce nel registro del direttivo', async () => {
    await salvaGuida({ ...GUIDA_PARTENZA, modo: 'fissa', fissa: 'estate' });
    const { results } = await env.DB.prepare(
      'SELECT azione, oggetto, dettaglio FROM registro_direttivo ORDER BY id',
    ).all<{ azione: string; oggetto: string; dettaglio: string }>();
    expect(results).toContainEqual({
      azione: 'pagina',
      oggetto: 'La tua prima uscita',
      dettaglio: 'versioni della guida cambiate',
    });
  });

  it('le versioni stanno fuori dal menu', async () => {
    const elenco = await (
      await chiama('/api/admin/pagine-sito', { cookie: d })
    ).json<{ slug: string; nel_menu: boolean }[]>();
    expect(elenco.filter((p) => p.slug.startsWith('prima-uscita')).every((p) => !p.nel_menu)).toBe(true);
  });
});
