import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE, chiama } from './helpers';
import { richiestaValida, svuotaCache } from './utenti';

// Scenari dalle spec sito-pubblico e piattaforma-sicurezza.
// Questi test girano oggi sul Worker storico e devono restare verdi dopo il porting in Hono (fase 1).

const oggi = () => new Date().toISOString().slice(0, 10);
const traGiorni = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

beforeEach(async () => {
  await env.DB.exec('DELETE FROM iscrizioni; DELETE FROM eventi;');
  await svuotaCache();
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

  it('dice da che anno partono escursioni e presenze (change numeri-dal-anno)', async () => {
    await env.DB.prepare(
      "INSERT INTO eventi (titolo, data, tipo) VALUES ('Vecchia', '2023-03-11', 'escursione'), ('Con presenze', '2025-01-12', 'escursione')",
    ).run();
    const ev = await env.DB.prepare("SELECT id FROM eventi WHERE titolo = 'Con presenze'").first<{ id: number }>();
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite Prova')")
      .bind(ev?.id)
      .run();
    const n = await (await chiama('/api/numeri')).json<{ uscite_dal: string; presenze_dal: string }>();
    expect(n.uscite_dal).toBe('2023');
    expect(n.presenze_dal).toBe('2025');
  });

  it('senza uscite passate non indica nessun anno', async () => {
    const n = await (await chiama('/api/numeri')).json<{ uscite_dal: string | null; presenze_dal: string | null }>();
    expect(n.uscite_dal).toBeNull();
    expect(n.presenze_dal).toBeNull();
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

  it('si può tenere in cache per 5 minuti (change foto-leggere)', async () => {
    const r = await chiama('/api/archivio');
    expect(r.headers.get('cache-control')).toBe('public, max-age=300');
    expect(r.headers.get('x-offline')).toBe('si');
  });
});

describe('Pagina e calendario', () => {
  it('serve la SPA su / con CSP e X-Frame-Options', async () => {
    const r = await chiama('/');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/html');
    expect(r.headers.get('x-frame-options')).toBe('DENY');
    expect(r.headers.get('content-security-policy')).toContain("default-src 'self'");
    // change privacy-senza-terzi: nessuna immagine da altri domini
    expect(r.headers.get('content-security-policy')).toContain("img-src 'self' data: blob:");
    expect(r.headers.get('content-security-policy')).not.toMatch(/img-src[^;]*https:/);
    expect(await r.text()).toContain('Tre Quinti Trekking');
  });

  // change trusted-types-osservazione: Trusted Types solo in osservazione, la CSP vera non cambia
  it('Trusted Types in sola osservazione sulle pagine del sito', async () => {
    const r = await chiama('/eventi');
    expect(r.headers.get('content-security-policy-report-only')).toBe("require-trusted-types-for 'script'");
    expect(r.headers.get('content-security-policy')).not.toContain('trusted-types');
  });

  // change statistiche-cloudflare e moduli-anti-robot: origini esterne solo Cloudflare Web Analytics e Turnstile
  it('la CSP permette solo Cloudflare Web Analytics e Turnstile come origini esterne', async () => {
    const csp = (await chiama('/eventi')).headers.get('content-security-policy') ?? '';
    const direttiva = (nome: string) => new RegExp(`${nome} ([^;]*)`).exec(csp)?.[1]?.split(' ') ?? [];
    // nei test il Worker gira come in `vite dev`, che aggiunge 'unsafe-inline' agli script: si guardano le origini
    expect(direttiva('script-src').filter((x) => x !== "'unsafe-inline'")).toEqual([
      "'self'",
      'https://static.cloudflareinsights.com',
      'https://challenges.cloudflare.com',
    ]);
    expect(direttiva('frame-src')).toEqual(["'self'", 'https://challenges.cloudflare.com']);
    expect(direttiva('connect-src')).toEqual(["'self'", 'https://cloudflareinsights.com']);
    expect(direttiva('style-src')).not.toContainEqual(expect.stringContaining('https:'));
    expect(direttiva('font-src')).toEqual(["'self'"]);
  });

  // change rinforzi-sicurezza: intestazioni su pagine, API, errori e file serviti dal Worker
  it('mette HSTS, nosniff e Referrer-Policy su ogni risposta', async () => {
    for (const p of ['/', '/api/eventi', '/api/non-esiste', '/qualcosa.txt', '/calendario.ics']) {
      const r = await chiama(p);
      expect(r.headers.get('strict-transport-security'), p).toBe('max-age=31536000');
      expect(r.headers.get('x-content-type-options'), p).toBe('nosniff');
      expect(r.headers.get('referrer-policy'), p).toBe('strict-origin-when-cross-origin');
    }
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

  it('tiene il feed 5 minuti in cache, qualunque siano i parametri (change rifiniture-backend)', async () => {
    const prima = await chiama('/calendario.ics');
    expect(prima.headers.get('cache-control')).toBe('public, max-age=300');
    expect(await prima.text()).not.toContain('Appena creato');
    await env.DB.prepare("INSERT INTO eventi (titolo, data) VALUES ('Appena creato', ?)").bind(oggi()).run();
    await vi.waitFor(async () => {
      const r = await chiama('/calendario.ics?t=1');
      expect(r.headers.get('content-type')).toContain('text/calendar');
      expect(r.headers.get('x-content-type-options')).toBe('nosniff');
      expect(await r.text()).not.toContain('Appena creato');
    });
    await svuotaCache();
    expect(await (await chiama('/calendario.ics')).text()).toContain('Appena creato');
  });

  // in produzione Cloudflare restituiva dalla cache una durata di 4 ore, quella impostata sul dominio
  it('la durata per i browser resta 5 minuti anche quando la cache ne restituisce una più lunga', async () => {
    await caches.default.put(
      BASE + '/calendario.ics',
      new Response('BEGIN:VCALENDAR', { headers: { 'cache-control': 'public, max-age=14400' } }),
    );
    const r = await chiama('/calendario.ics');
    expect(await r.text()).toBe('BEGIN:VCALENDAR');
    expect(r.headers.get('cache-control')).toBe('public, max-age=300');
  });

  // change pagina-evento-strumenti: file .ics di un solo evento, link alla pagina, annullate
  it('serve il file .ics di un solo evento con il link alla sua pagina', async () => {
    await env.DB.prepare(
      "INSERT INTO eventi (id, titolo, data, ritrovo) VALUES (8, 'Monte Uno', ?1, 'Piazzale, Lucca'), (9, 'Monte Due', ?1, NULL)",
    )
      .bind(oggi())
      .run();
    const r = await chiama('/eventi/8.ics');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/calendar');
    expect(r.headers.get('content-disposition')).toContain('evento-8.ics');
    const testo = await r.text();
    expect(testo).toContain('UID:evento-8@trequinti');
    expect(testo).not.toContain('evento-9@');
    expect(testo).toContain('LOCATION:Piazzale\\, Lucca');
    expect(testo).toMatch(/URL:https?:\/\/[^\r]+\/eventi\/8/);
    expect(testo).toMatch(/DTSTART;VALUE=DATE:\d{8}/);
  });

  it('non serve il file .ics di un evento in bozza o inesistente', async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, bozza) VALUES (10, 'Bozza', ?, 1)").bind(oggi()).run();
    expect((await chiama('/eventi/10.ics')).status).toBe(404);
    expect((await chiama('/eventi/999.ics')).status).toBe(404);
  });

  it("segna come annullata nel feed un'uscita annullata", async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, stato) VALUES (11, 'Annullata', ?, 'annullata')")
      .bind(oggi())
      .run();
    const testo = await (await chiama('/calendario.ics')).text();
    const blocco = testo.slice(testo.indexOf('UID:evento-11@'));
    expect(blocco.slice(0, blocco.indexOf('END:VEVENT'))).toContain('STATUS:CANCELLED');
    expect(blocco.slice(0, blocco.indexOf('END:VEVENT'))).toContain('SUMMARY:Annullata: Annullata');
  });

  it("mette lo stato nel titolo e segna come provvisoria un'uscita rimandata (change uscite-annullate-chiare)", async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, stato) VALUES (12, 'Monte Forato', ?, 'rimandata')")
      .bind(oggi())
      .run();
    const testo = await (await chiama('/calendario.ics')).text();
    const blocco = testo.slice(testo.indexOf('UID:evento-12@'));
    const vevent = blocco.slice(0, blocco.indexOf('END:VEVENT'));
    expect(vevent).toContain('SUMMARY:Rimandata: Monte Forato');
    expect(vevent).toContain('STATUS:TENTATIVE');
    expect(vevent).not.toContain('STATUS:CANCELLED');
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

describe('Richiesta di adesione', () => {
  beforeEach(async () => {
    await env.DB.exec('DELETE FROM richieste;');
  });

  it('salva la richiesta con stato nuova e ignora i doppioni', async () => {
    const corpo = richiestaValida({ nome: 'Luca', cognome: 'Bianchi', email: 'LUCA@esempio.it' });
    expect((await chiama('/api/richiesta', { method: 'POST', body: corpo })).status).toBe(200);
    expect(await (await chiama('/api/richiesta', { method: 'POST', body: corpo })).json()).toMatchObject({ ok: true });
    const { results } = await env.DB.prepare('SELECT email, tessera, stato FROM richieste').all();
    expect(results).toEqual([{ email: 'luca@esempio.it', tessera: 'partecipante', stato: 'nuova' }]);
  });

  it('senza privacy risponde errore e non salva', async () => {
    const r = await chiama('/api/richiesta', { method: 'POST', body: { nome: 'L', cognome: 'B', email: 'l@b.it' } });
    expect(r.status).toBe(400);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM richieste').first()).toEqual({ n: 0 });
  });

  it('il campo trappola risponde ok ma non salva', async () => {
    const r = await chiama('/api/richiesta', {
      method: 'POST',
      body: { nome: 'L', cognome: 'B', email: 'l@b.it', privacy: true, sito: 'spam' },
    });
    expect(await r.json()).toEqual({ ok: true });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM richieste').first()).toEqual({ n: 0 });
  });
});

describe('Iscrizione ospite', () => {
  const ospite = { nome: 'Ospite', email: 'o@esempio.it', telefono: '1', privacy: true };

  it("iscrive un ospite a un'uscita aperta e rifiuta la stessa email due volte", async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, aperto_non_soci) VALUES (20, 'Aperta', ?, 1)")
      .bind(traGiorni(4))
      .run();
    expect((await chiama('/api/eventi/20/ospite', { method: 'POST', body: ospite })).status).toBe(200);
    expect(await (await chiama('/api/eventi/20/ospite', { method: 'POST', body: ospite })).json()).toEqual({
      errore: 'Risulti già iscritto a questa uscita.',
    });
  });

  it('rifiuta uscite solo soci, chiuse o piene', async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data) VALUES (21, 'Soci', ?)").bind(traGiorni(4)).run();
    const r = await chiama('/api/eventi/21/ospite', { method: 'POST', body: ospite });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Questa uscita è riservata ai soci.' });
    await env.DB.prepare(
      "INSERT INTO eventi (id, titolo, data, aperto_non_soci, scadenza) VALUES (22, 'Chiusa', ?, 1, ?)",
    )
      .bind(traGiorni(4), traGiorni(-1))
      .run();
    expect(await (await chiama('/api/eventi/22/ospite', { method: 'POST', body: ospite })).json()).toEqual({
      errore: 'Le iscrizioni sono chiuse.',
    });
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, aperto_non_soci, posti) VALUES (23, 'Piena', ?, 1, 1)")
      .bind(traGiorni(4))
      .run();
    await chiama('/api/eventi/23/ospite', { method: 'POST', body: { ...ospite, email: 'a@a.it' } });
    expect(await (await chiama('/api/eventi/23/ospite', { method: 'POST', body: ospite })).json()).toEqual({
      errore: 'Posti esauriti.',
    });
  });

  it('rifiuta le uscite già passate, come per i soci', async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, aperto_non_soci) VALUES (25, 'Ieri', ?, 1)")
      .bind(traGiorni(-1))
      .run();
    expect(await (await chiama('/api/eventi/25/ospite', { method: 'POST', body: ospite })).json()).toEqual({
      errore: 'Uscita già passata.',
    });
    const { results } = await env.DB.prepare('SELECT id FROM iscrizioni WHERE evento_id = 25').all();
    expect(results).toEqual([]);
  });

  it('chiede nome, email valida e privacy', async () => {
    await env.DB.prepare("INSERT INTO eventi (id, titolo, data, aperto_non_soci) VALUES (24, 'Aperta', ?, 1)")
      .bind(traGiorni(4))
      .run();
    const r = await chiama('/api/eventi/24/ospite', {
      method: 'POST',
      body: { nome: 'X', email: 'non-email', privacy: true },
    });
    expect(await r.json()).toEqual({ errore: 'Compila nome, email e accetta la privacy.' });
  });
});

describe('Rotte sconosciute', () => {
  // spec sito-pubblico, "Applicazione a pagina singola": la pagina "non trovata" la mostra il frontend, con stato 404
  // per gli indirizzi che non esistono ("Pagine che non esistono", change anteprima-link-e-ricerca)
  it('un indirizzo fuori da /api riceve il frontend, che mostra "Pagina non trovata"', async () => {
    for (const [p, stato] of [
      ['/qualcosa', 404],
      ['/eventi/12', 404],
      ['/eventi', 200],
      ['/area/direttivo/soci', 200],
      ['/nuovo/uscite', 404],
    ] as const) {
      const r = await chiama(p);
      expect(r.status, p).toBe(stato);
      expect(r.headers.get('content-security-policy'), p).toContain("default-src 'self'");
      expect(r.headers.get('x-frame-options'), p).toBe('DENY');
      expect(await r.text(), p).toContain('<div id="radice">');
    }
  });

  // spec sito-pubblico, "Rimando dai vecchi indirizzi delle uscite" (change uscite-diventano-eventi)
  it('i vecchi indirizzi /uscite rimandano con 301 a /eventi, query compresa', async () => {
    for (const [da, a] of [
      ['/uscite', '/eventi'],
      ['/uscite?vista=archivio', '/eventi?vista=archivio'],
      ['/uscite/12', '/eventi/12'],
      ['/uscite/12?vista=mese', '/eventi/12?vista=mese'],
    ] as const) {
      const r = await chiama(da);
      expect(r.status, da).toBe(301);
      expect(r.headers.get('location'), da).toBe(a);
    }
  });

  it('un file inesistente risponde 404 e non con la pagina', async () => {
    const r = await chiama('/qualcosa.txt');
    expect(r.status).toBe(404);
    expect(await r.text()).not.toContain('<div id="radice">');
  });

  it('le richieste diverse da GET fuori da /api non ricevono la pagina', async () => {
    const r = await chiama('/area', { method: 'POST' });
    expect(await r.text()).not.toContain('<div id="radice">');
  });

  it('una API inesistente risponde con un errore JSON e non con la pagina', async () => {
    // senza accesso le API non pubbliche rispondono 401 prima di arrivare al 404
    const r = await chiama('/api/qualcosa-che-non-esiste');
    expect(r.headers.get('content-type')).toContain('application/json');
    expect(await r.json()).toHaveProperty('errore');
  });
});
