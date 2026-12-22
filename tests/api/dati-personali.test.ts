import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { pulisciRichiesteDati } from '../../src/worker/dati-personali';
import { unisci } from '../../src/worker/persone';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalla spec privacy "Scarico dei propri dati", "Dati esclusi dallo scarico", "Richieste sui dati
// personali" e "Cancellazione automatica dei dati del profilo", dalla spec gestione-direttivo "Richieste sui dati
// personali nel pannello" e dalla spec registro-direttivo (change area-socio-arricchita). Solo dati inventati.

let direttivo = '';
let socio = { id: 0, cookie: '' };

const richiesta = (body: Record<string, unknown>, cookie = socio.cookie) =>
  chiama('/api/profilo/richiesta-dati', { method: 'POST', cookie, body });
const daGestire = async () =>
  (await chiama('/api/admin/richieste-dati', { cookie: direttivo })).json<
    { id: number; tipo: string; testo: string | null; stato: string; socio: string; gestita_da: string | null }[]
  >();

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo);
});

describe('Scarico dei propri dati', () => {
  it('senza login la risposta è 401', async () => {
    expect((await chiama('/api/profilo/dati')).status).toBe(401);
  });

  it('file JSON da scaricare con anagrafica, iscrizioni e preferenze, mai in cache', async () => {
    await chiama('/api/profilo/preferenze', {
      method: 'POST',
      cookie: socio.cookie,
      body: { auto: true, posti: 2, zona: 'Lucca centro' },
    });
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${ev}/iscrivi`, {
      method: 'POST',
      cookie: socio.cookie,
      body: { note: 'porto i bastoncini' },
    });
    await chiama('/api/proposte', {
      method: 'POST',
      cookie: socio.cookie,
      body: { titolo: 'Procinto', descrizione: 'Giro corto' },
    });
    const r = await chiama('/api/profilo/dati', { cookie: socio.cookie });
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(r.headers.get('content-disposition')).toMatch(
      /^attachment; filename="tre-quinti-miei-dati-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    const d = await r.json<Record<string, unknown>>();
    expect(d.anagrafica).toMatchObject({ email: 'socio@esempio.it', nome: 'Mario', cognome: 'Socio' });
    expect(d.profilo).toMatchObject({ auto_abituale: 1, posti_abituali: 2, zona_partenza: 'Lucca centro' });
    expect(d.iscrizioni).toEqual([expect.objectContaining({ titolo: 'Pania', note: 'porto i bastoncini' })]);
    expect(d.proposte).toEqual([expect.objectContaining({ titolo: 'Procinto' })]);
  });

  it('niente password, nota interna, conferma o nota del direttivo, né dati di altri', async () => {
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5) });
    await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: {} });
    await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: altro.cookie, body: {} });
    await chiama(`/api/admin/soci/${socio.id}/scheda`, {
      method: 'POST',
      cookie: direttivo,
      body: { nota: 'NOTA-INTERNA-SEGRETA', ritrovo_abituale: 'Bar della piazza' },
    });
    await env.DB.prepare("UPDATE iscrizioni SET assente = 1, nota_direttivo = 'NOTA-ISCRITTO' WHERE utente_id = ?")
      .bind(socio.id)
      .run();
    const testo = await (await chiama('/api/profilo/dati', { cookie: socio.cookie })).text();
    for (const vietato of ['NOTA-INTERNA-SEGRETA', 'NOTA-ISCRITTO', 'Bar della piazza', 'altro@esempio.it'])
      expect(testo).not.toContain(vietato);
    for (const campo of ['"hash"', '"salt"', 'assente', 'nota_direttivo', 'tessera_preparata', 'ruolo'])
      expect(testo).not.toContain(campo);
  });

  it("richieste di adesione fatte con un'email della persona, la ricevuta solo come sì/no", async () => {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO richieste (nome, cognome, email, privacy, ricevuta) VALUES ('Mario', 'Socio', 'SOCIO@esempio.it', 1, 'ricevute/x.pdf')",
      ),
      env.DB.prepare(
        "INSERT INTO richieste (nome, cognome, email, privacy) VALUES ('Altra', 'Persona', 'altra@esempio.it', 1)",
      ),
      // stessa email, scritta da un'altra persona (change limiti-moduli-pubblici)
      env.DB.prepare(
        "INSERT INTO richieste (nome, cognome, email, privacy) VALUES ('Altra', 'Persona', 'socio@esempio.it', 1)",
      ),
    ]);
    const d = await (
      await chiama('/api/profilo/dati', { cookie: socio.cookie })
    ).json<{
      richieste_di_adesione: Record<string, unknown>[];
    }>();
    expect(d.richieste_di_adesione).toHaveLength(1);
    expect(d.richieste_di_adesione[0]).toMatchObject({ nome: 'Mario', ricevuta_caricata: 1 });
    expect(JSON.stringify(d)).not.toContain('ricevute/x.pdf');
  });
});

describe('Richieste sui dati personali', () => {
  it('richiesta di cancellazione: il Profilo la mostra e il direttivo la vede', async () => {
    const r = await richiesta({ tipo: 'cancellazione', testo: 'Vorrei cancellare il mio account.' });
    expect(r.status).toBe(200);
    const p = await (await chiama('/api/profilo', { cookie: socio.cookie })).json<{ richieste: { tipo: string }[] }>();
    expect(p.richieste).toEqual([expect.objectContaining({ tipo: 'cancellazione' })]);
    expect(await daGestire()).toEqual([
      expect.objectContaining({
        tipo: 'cancellazione',
        testo: 'Vorrei cancellare il mio account.',
        stato: 'aperta',
        socio: 'Mario Socio',
      }),
    ]);
  });

  it('richiesta doppia dello stesso tipo rifiutata, tipo diverso accettato', async () => {
    await richiesta({ tipo: 'cancellazione' });
    const r = await richiesta({ tipo: 'cancellazione' });
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ errore: 'Hai già una richiesta di questo tipo in attesa.' });
    expect((await richiesta({ tipo: 'copia' })).status).toBe(200);
  });

  it('tipo mancante o sconosciuto rifiutato, testo tagliato a 1000 caratteri', async () => {
    expect((await richiesta({ tipo: 'tutto' })).status).toBe(400);
    expect((await richiesta({})).status).toBe(400);
    await richiesta({ tipo: 'altro', testo: 'x'.repeat(1500) });
    const riga = await env.DB.prepare('SELECT testo FROM richieste_dati').first<{ testo: string }>();
    expect(riga?.testo).toHaveLength(1000);
  });

  it('solo il direttivo vede e gestisce le richieste', async () => {
    await richiesta({ tipo: 'correzione' });
    expect((await chiama('/api/admin/richieste-dati', { cookie: socio.cookie })).status).toBe(403);
    const [x] = await daGestire();
    const r = await chiama(`/api/admin/richieste-dati/${x?.id}/gestita`, { method: 'POST', cookie: socio.cookie });
    expect(r.status).toBe(403);
  });

  it('richiesta gestita: sparisce dal Profilo, resta tra le gestite con chi, registro senza il testo', async () => {
    await richiesta({ tipo: 'cancellazione', testo: 'TESTO-RISERVATO' });
    const [x] = await daGestire();
    const r = await chiama(`/api/admin/richieste-dati/${x?.id}/gestita`, { method: 'POST', cookie: direttivo });
    expect(r.status).toBe(200);
    const p = await (await chiama('/api/profilo', { cookie: socio.cookie })).json<{ richieste: unknown[] }>();
    expect(p.richieste).toEqual([]);
    expect(await daGestire()).toEqual([expect.objectContaining({ stato: 'gestita', gestita_da: 'Anna Direttivo' })]);
    const reg = await env.DB.prepare('SELECT azione, oggetto, dettaglio FROM registro_direttivo').all();
    expect(reg.results).toEqual([{ azione: 'richiesta_dati', oggetto: 'Mario Socio', dettaglio: 'Cancellazione' }]);
    expect(JSON.stringify(reg.results)).not.toContain('TESTO-RISERVATO');
    // una seconda volta non c'è più nulla da gestire, e niente voce doppia nel registro
    const di = await chiama(`/api/admin/richieste-dati/${x?.id}/gestita`, { method: 'POST', cookie: direttivo });
    expect(di.status).toBe(404);
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM registro_direttivo').first<{ n: number }>())?.n).toBe(1);
    // gestita la prima, se ne può mandare un'altra dello stesso tipo
    expect((await richiesta({ tipo: 'cancellazione' })).status).toBe(200);
  });

  it('la campanella conta le nuove richieste, senza nomi né testo', async () => {
    const prima = await (await chiama('/api/admin/novita', { cookie: direttivo })).json<{ adesso: string }>();
    await env.DB.prepare(
      "INSERT INTO richieste_dati (utente_id, tipo, testo, creato) VALUES (?, 'cancellazione', 'TESTO', datetime('now', '+1 second'))",
    )
      .bind(socio.id)
      .run();
    const d = await chiama(`/api/admin/novita?dal=${encodeURIComponent(prima.adesso)}`, { cookie: direttivo });
    const testo = await d.text();
    expect(JSON.parse(testo)).toMatchObject({ dati: 1 });
    expect(testo).not.toContain('TESTO');
    expect(testo).not.toContain('Mario');
  });

  it('unione di due righe: le richieste passano alla persona che resta', async () => {
    const altro = await creaSocio(direttivo, 'mario.bis@esempio.it');
    await richiesta({ tipo: 'copia' }, altro.cookie);
    await unisci(env.DB, socio.id, altro.id);
    const p = await (await chiama('/api/profilo', { cookie: socio.cookie })).json<{ richieste: { tipo: string }[] }>();
    expect(p.richieste.map((r) => r.tipo)).toEqual(['copia']);
  });
});

describe('Pulizia delle richieste sui dati', () => {
  it('cancellate le gestite da più di 24 mesi, restano le recenti e quelle da gestire', async () => {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO richieste_dati (utente_id, tipo, stato, gestita) VALUES (?1, 'cancellazione', 'gestita', datetime('now', '-25 months')), (?1, 'copia', 'gestita', datetime('now', '-1 months')), (?1, 'altro', 'aperta', NULL)",
      ).bind(socio.id),
    ]);
    expect(await pulisciRichiesteDati(env.DB)).toEqual({ richieste_dati: 1 });
    const { results } = await env.DB.prepare('SELECT tipo FROM richieste_dati ORDER BY tipo').all();
    expect(results).toEqual([{ tipo: 'altro' }, { tipo: 'copia' }]);
  });
});
