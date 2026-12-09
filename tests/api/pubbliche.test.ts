import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';

// Scenari dalle spec sito-pubblico e piattaforma-sicurezza.
// Questi test girano oggi sul Worker storico e devono restare verdi dopo il porting in Hono (fase 1).

const oggi = () => new Date().toISOString().slice(0, 10);
const traGiorni = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

beforeEach(async () => {
  await env.DB.exec('DELETE FROM iscrizioni; DELETE FROM eventi;');
});

describe('GET /api/eventi', () => {
  it('elenca solo le uscite da oggi in poi, in ordine di data', async () => {
    await env.DB.prepare('INSERT INTO eventi (titolo, data) VALUES (?, ?), (?, ?), (?, ?)')
      .bind('Passata', traGiorni(-3), 'Dopo', traGiorni(10), 'Prima', traGiorni(2))
      .run();
    const r = await chiama('/api/eventi');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-store');
    const dati = await r.json<{ titolo: string; iscritti: number }[]>();
    expect(dati.map((e) => e.titolo)).toEqual(['Prima', 'Dopo']);
    expect(dati[0]?.iscritti).toBe(0);
  });

  it('marca la risposta come conservabile offline (spec pwa)', async () => {
    const r = await chiama('/api/eventi');
    expect(r.headers.get('x-offline')).toBe('si');
  });
});

describe('GET /api/numeri', () => {
  it('restituisce soci, uscite passate e presenze con cache pubblica di 10 minuti', async () => {
    await env.DB.prepare("INSERT INTO eventi (titolo, data, tipo) VALUES ('Fatta', ?, 'escursione')")
      .bind(traGiorni(-7))
      .run();
    const r = await chiama('/api/numeri');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('public, max-age=600');
    const n = await r.json<{ soci: number; uscite: number; presenze: number }>();
    expect(n.uscite).toBe(1);
    expect(n.presenze).toBe(0);
  });
});

describe('GET /api/archivio', () => {
  it('elenca le uscite passate dalla più recente', async () => {
    await env.DB.prepare('INSERT INTO eventi (titolo, data) VALUES (?, ?), (?, ?), (?, ?)')
      .bind('Vecchia', traGiorni(-30), 'Recente', traGiorni(-2), 'Futura', traGiorni(5))
      .run();
    const dati = await (await chiama('/api/archivio')).json<{ titolo: string }[]>();
    expect(dati.map((e) => e.titolo)).toEqual(['Recente', 'Vecchia']);
  });
});

describe('Pagina e calendario', () => {
  it('serve la SPA su / con CSP e X-Frame-Options', async () => {
    const r = await chiama('/');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/html');
    expect(r.headers.get('x-frame-options')).toBe('DENY');
    expect(r.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(await r.text()).toContain('Tre Quinti Trekking');
  });

  it('genera il feed .ics con UID stabile e fuso Europe/Rome', async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, ora) VALUES (7, 'Monte Prova', ?, '08:30')")
      .bind(oggi())
      .run();
    const r = await chiama('/calendario.ics');
    const testo = await r.text();
    expect(r.headers.get('content-type')).toContain('text/calendar');
    expect(testo).toContain('X-WR-TIMEZONE:Europe/Rome');
    expect(testo).toContain('UID:evento-7@trequinti');
    expect(testo).toMatch(/DTSTART;TZID=Europe\/Rome:\d{8}T083000/);
    expect(testo).toMatch(/DTEND;TZID=Europe\/Rome:\d{8}T163000/);
  });
});

describe('Sicurezza', () => {
  it('rifiuta le richieste di modifica da un altro sito (CSRF)', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: {}, origin: 'https://sito-cattivo.example' });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Origine non valida' });
  });

  it('chiede il login per le API riservate', async () => {
    const r = await chiama('/api/mie');
    expect(r.status).toBe(401);
  });
});
