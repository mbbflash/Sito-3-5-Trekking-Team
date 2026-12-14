import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Calendario personale del socio (change calendario-personale, spec calendario-ics e area-soci).

type Url = { url: string | null };
const percorso = (url: string) => new URL(url).pathname;

async function preparaSocio() {
  const direttivo = await creaDirettivo();
  const socio = await creaSocio(direttivo);
  const uno = await nuovoEvento({ titolo: 'Monte Uno', data: traGiorni(5) });
  const due = await nuovoEvento({ titolo: 'Monte Due', data: traGiorni(9), ora: '07:45' });
  const tre = await nuovoEvento({ titolo: 'Monte Tre', data: traGiorni(12) });
  const altro = await nuovoEvento({ titolo: 'Monte Altro', data: traGiorni(6) });
  const disdetto = await nuovoEvento({ titolo: 'Monte Disdetto', data: traGiorni(7) });
  const ins = env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, in_attesa, disdetto) VALUES (?, ?, ?, ?)');
  await env.DB.batch([
    ins.bind(uno, socio.id, 0, null),
    ins.bind(due, socio.id, 0, null),
    ins.bind(tre, socio.id, 1, null),
    ins.bind(disdetto, socio.id, 0, '2026-12-01'),
  ]);
  return { direttivo, socio, altro };
}

describe('Calendario personale', () => {
  beforeEach(svuota);

  it('senza link creato non c’è calendario; creato contiene solo le proprie uscite', async () => {
    const { socio } = await preparaSocio();
    const r0 = await chiama('/api/calendario-personale', { cookie: socio.cookie });
    const prima = await r0.json<Url>();
    expect(prima.url).toBeNull();
    const r = await chiama('/api/calendario-personale', { method: 'POST', cookie: socio.cookie });
    const { url } = await r.json<Url>();
    expect(url).toMatch(/\/calendario\/[A-Za-z0-9_-]{43}\.ics$/);
    const cal = await chiama(percorso(url ?? ''));
    expect(cal.status).toBe(200);
    expect(cal.headers.get('content-type')).toContain('text/calendar');
    const testo = await cal.text();
    expect(testo).toContain('X-WR-CALNAME:Tre Quinti Trekking - I miei eventi');
    expect(testo).toContain('SUMMARY:Monte Uno');
    expect(testo).toContain('SUMMARY:Monte Due');
    expect(testo).toContain("SUMMARY:In lista d'attesa: Monte Tre");
    expect(testo).not.toContain('Monte Altro');
    expect(testo).not.toContain('Monte Disdetto');
  });

  it('cambiando il link il vecchio smette di funzionare; disattivato nessuno funziona', async () => {
    const { socio } = await preparaSocio();
    const primo = (
      await (await chiama('/api/calendario-personale', { method: 'POST', cookie: socio.cookie })).json<Url>()
    ).url as string;
    const secondo = (
      await (await chiama('/api/calendario-personale', { method: 'POST', cookie: socio.cookie })).json<Url>()
    ).url as string;
    expect(secondo).not.toBe(primo);
    expect((await chiama(percorso(primo))).status).toBe(404);
    expect((await chiama(percorso(secondo))).status).toBe(200);
    await chiama('/api/calendario-personale', { method: 'DELETE', cookie: socio.cookie });
    expect((await chiama(percorso(secondo))).status).toBe(404);
  });

  it('un socio disattivato o la funzione spenta danno 404', async () => {
    const { socio, direttivo } = await preparaSocio();
    const url = (
      await (await chiama('/api/calendario-personale', { method: 'POST', cookie: socio.cookie })).json<Url>()
    ).url as string;
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'calendario_personale', acceso: false },
    });
    expect((await chiama(percorso(url))).status).toBe(404);
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie: direttivo,
      body: { chiave: 'calendario_personale', acceso: true },
    });
    expect((await chiama(percorso(url))).status).toBe(200);
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(socio.id).run();
    expect((await chiama(percorso(url))).status).toBe(404);
  });

  it('le API del calendario personale richiedono l’accesso', async () => {
    expect((await chiama('/api/calendario-personale')).status).toBe(401);
    expect((await chiama('/calendario/' + 'a'.repeat(43) + '.ics')).status).toBe(404);
  });
});
