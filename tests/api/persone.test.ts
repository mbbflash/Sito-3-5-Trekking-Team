import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sincronizzaSoci } from '../../src/worker/soci-foglio';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, entra, nuovoEvento, svuota, traGiorni } from './utenti';

// Change persone-email-ruoli: scenari delle delta spec gestione-direttivo, autenticazione e sincronizzazione-soci.
// Solo dati inventati.

let d = '';
let io = 0;
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
  io =
    (await env.DB.prepare("SELECT id FROM utenti WHERE email = 'presidente@esempio.it'").first<{ id: number }>())?.id ??
    0;
});

const riga = (id: number) =>
  env.DB.prepare('SELECT * FROM utenti WHERE id = ?').bind(id).first<{
    email: string;
    ruolo: string;
    socio: number;
    quota_anno: number | null;
    tessera: string;
    attivo: number;
    ha_password: number;
  }>();

const elenco = async () =>
  (await chiama('/api/admin/soci', { cookie: d })).json<
    { id: number; email: string; email_altre: string[]; socio: number; volontario: number; volontario_foglio: number }[]
  >();

const aggiungiEmail = (id: number, email: string) =>
  chiama(`/api/admin/soci/${id}/email`, { method: 'POST', cookie: d, body: { email } });

describe('Più email per persona', () => {
  it('aggiunge una email secondaria, con cui si entra con la stessa password', async () => {
    const s = await creaSocio(d, 'mario@esempio.it');
    expect((await aggiungiEmail(s.id, 'Mario@Gmail.com')).status).toBe(200);
    const x = (await elenco()).find((u) => u.id === s.id);
    expect(x?.email_altre).toEqual(['mario@gmail.com']);
    await entra('mario@gmail.com', s.password);
    const r = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'mario@gmail.com', password: 'sbagliata-123' },
    });
    expect(r.status).toBe(401);
  });

  it("rifiuta un'email già di un'altra persona, principale o secondaria", async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    await aggiungiEmail(a.id, 'anna@gmail.com');
    expect(await (await aggiungiEmail(b.id, 'anna@esempio.it')).json()).toEqual({
      errore: "Questa email è già di un'altra persona: se è la stessa, usa Unisci.",
    });
    expect((await aggiungiEmail(b.id, 'anna@gmail.com')).status).toBe(400);
    // e non si crea un socio nuovo con una email secondaria di un altro
    const r = await chiama('/api/admin/soci', {
      method: 'POST',
      cookie: d,
      body: { email: 'anna@gmail.com', nome: 'Anna', cognome: 'Doppia', telefono: '' },
    });
    expect(await r.json()).toEqual({ errore: 'Esiste già un socio con questa email.' });
  });

  it('rende principale una secondaria e toglie una secondaria', async () => {
    const s = await creaSocio(d, 'mario@associazione.it');
    await aggiungiEmail(s.id, 'mario@gmail.com');
    const p = await chiama(`/api/admin/soci/${s.id}/email/principale`, {
      method: 'POST',
      cookie: d,
      body: { email: 'mario@gmail.com' },
    });
    expect(p.status).toBe(200);
    expect((await riga(s.id))?.email).toBe('mario@gmail.com');
    expect((await elenco()).find((u) => u.id === s.id)?.email_altre).toEqual(['mario@associazione.it']);
    // la principale non si toglie direttamente
    const no = await chiama(`/api/admin/soci/${s.id}/email`, {
      method: 'DELETE',
      cookie: d,
      body: { email: 'mario@gmail.com' },
    });
    expect(no.status).toBe(404);
    const si = await chiama(`/api/admin/soci/${s.id}/email`, {
      method: 'DELETE',
      cookie: d,
      body: { email: 'mario@associazione.it' },
    });
    expect(si.status).toBe(200);
    expect((await elenco()).find((u) => u.id === s.id)?.email_altre).toEqual([]);
  });

  it('riservato al direttivo', async () => {
    const s = await creaSocio(d);
    const r = await chiama(`/api/admin/soci/${s.id}/email`, {
      method: 'POST',
      cookie: s.cookie,
      body: { email: 'x@y.it' },
    });
    expect(r.status).toBe(403);
  });
});

describe('Ruoli combinabili', () => {
  const cambia = (id: number, body: Record<string, unknown>, cookie = d) =>
    chiama(`/api/admin/soci/${id}`, { method: 'POST', cookie, body });

  it('socio e direttivo insieme: una riga, conta tra i soci e usa il pannello', async () => {
    const s = await creaSocio(d);
    expect((await cambia(s.id, { socio: true, direttivo: true })).status).toBe(200);
    expect(await riga(s.id)).toMatchObject({ ruolo: 'direttivo', socio: 1 });
    // chi entra nel direttivo deve rientrare una volta (change accessi-chiusi-insieme)
    expect((await chiama('/api/admin/soci', { cookie: s.cookie })).status).toBe(401);
    const dentro = await entra('socio@esempio.it', s.password);
    expect((await chiama('/api/admin/soci', { cookie: dentro })).status).toBe(200);
    // togliere Socio lascia il direttivo
    await cambia(s.id, { socio: false });
    expect(await riga(s.id)).toMatchObject({ ruolo: 'direttivo', socio: 0 });
  });

  it('nessun ruolo: rifiutato', async () => {
    const s = await creaSocio(d);
    expect(await (await cambia(s.id, { socio: false })).json()).toEqual({ errore: 'Serve almeno un ruolo.' });
    expect((await riga(s.id))?.socio).toBe(1);
  });

  it('volontario dal sito si toglie, dal foglio no', async () => {
    const s = await creaSocio(d);
    await cambia(s.id, { volontario: true });
    expect((await elenco()).find((u) => u.id === s.id)).toMatchObject({ volontario: 1, volontario_foglio: 0 });
    await cambia(s.id, { volontario: false });
    expect((await elenco()).find((u) => u.id === s.id)?.volontario).toBe(0);
    await env.DB.prepare("INSERT INTO volontari (utente_id, origine) VALUES (?, 'foglio')").bind(s.id).run();
    const r = await cambia(s.id, { volontario: false });
    expect(r.status).toBe(400);
    expect((await elenco()).find((u) => u.id === s.id)).toMatchObject({ volontario: 1, volontario_foglio: 1 });
  });

  it('il direttivo non toglie a se stesso la casella Direttivo; il vecchio campo ruolo vale ancora', async () => {
    expect(await (await cambia(io, { direttivo: false })).json()).toEqual({
      errore: 'Non puoi togliere a te stesso il ruolo o disattivarti.',
    });
    expect((await cambia(io, { ruolo: 'socio' })).status).toBe(400);
    const s = await creaSocio(d);
    await cambia(s.id, { ruolo: 'direttivo' });
    expect((await riga(s.id))?.ruolo).toBe('direttivo');
  });
});

describe('Unione di due persone', () => {
  const unisci = (id: number, altro: number) =>
    chiama(`/api/admin/soci/${id}/unisci`, { method: 'POST', cookie: d, body: { altro } });

  it('porta tutto sulla riga principale e cancella l’altra', async () => {
    const dir = await creaSocio(d, 'mario@associazione.it');
    const soc = await creaSocio(d, 'mario@gmail.com', { cambia: false });
    await env.DB.batch([
      env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo', socio = 0, quota_anno = NULL WHERE id = ?").bind(dir.id),
      env.DB.prepare('UPDATE utenti SET quota_anno = 2026, tessera = ? WHERE id = ?').bind('sostenitore', soc.id),
      env.DB.prepare(
        "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', 'g1', 'mario@associazione.it')",
      ).bind(dir.id),
      env.DB.prepare(
        "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?, 'google', 'g2', 'mario@gmail.com')",
      ).bind(soc.id),
      env.DB.prepare("INSERT INTO volontari (utente_id, origine) VALUES (?, 'foglio')").bind(soc.id),
    ]);
    const ev = await nuovoEvento({ titolo: 'Giro', data: traGiorni(10) });
    const ev2 = await nuovoEvento({ titolo: 'Altro giro', data: traGiorni(12) });
    await env.DB.batch([
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev, dir.id),
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev, soc.id),
      env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev2, soc.id),
    ]);
    // si tiene la riga con l'email personale
    expect((await unisci(soc.id, dir.id)).status).toBe(200);
    expect(await riga(dir.id)).toBeNull();
    const u = await riga(soc.id);
    expect(u).toMatchObject({
      email: 'mario@gmail.com',
      ruolo: 'direttivo',
      socio: 1,
      quota_anno: 2026,
      tessera: 'sostenitore',
    });
    // la password scelta dalla persona vince su quella temporanea
    expect((await riga(soc.id))?.ha_password).toBe(1);
    await entra('mario@associazione.it', dir.password);
    const x = (await elenco()).find((r) => r.id === soc.id);
    expect(x).toMatchObject({ email_altre: ['mario@associazione.it'], volontario: 1, volontario_foglio: 1 });
    const g = await env.DB.prepare('SELECT COUNT(*) AS n FROM accessi_esterni WHERE utente_id = ?')
      .bind(soc.id)
      .first<{ n: number }>();
    expect(g?.n).toBe(2);
    const isc = await env.DB.prepare('SELECT evento_id FROM iscrizioni WHERE utente_id = ? ORDER BY evento_id')
      .bind(soc.id)
      .all<{ evento_id: number }>();
    expect(isc.results.map((r) => r.evento_id)).toEqual([ev, ev2]);
    // le sessioni dell'altra riga si chiudono: si rientra con i permessi della riga unita (change accessi-robusti)
    const me = await (await chiama('/api/me', { cookie: dir.cookie })).json<{ utente: unknown }>();
    expect(me.utente).toBeNull();
    // e nel registro resta chi ha unito le due righe
    expect(
      await env.DB.prepare("SELECT dettaglio FROM registro_direttivo WHERE azione = 'account'").first('dettaglio'),
    ).toBe('unita la riga di Mario Socio');
  });

  it('il ruolo Direttivo passa solo da una riga attiva', async () => {
    const socio = await creaSocio(d, 'mario@gmail.com', { cambia: false });
    const ex = await creaSocio(d, 'mario@associazione.it', { cambia: false });
    await chiama(`/api/admin/soci/${ex.id}`, { method: 'POST', cookie: d, body: { direttivo: true } });
    await chiama(`/api/admin/soci/${ex.id}`, { method: 'POST', cookie: d, body: { attivo: 0 } });
    // anche tenendo la riga disattivata
    expect((await unisci(ex.id, socio.id)).status).toBe(200);
    expect(await riga(ex.id)).toMatchObject({ ruolo: 'socio', attivo: 1, disattivato: null, disattivato_da: null });
  });

  it('due righe disattivate restano disattivate, dal direttivo se lo era una delle due', async () => {
    const a = await creaSocio(d, 'mario@gmail.com', { cambia: false });
    const b = await creaSocio(d, 'mario@esempio.it', { cambia: false });
    await env.DB.prepare("UPDATE utenti SET attivo = 0, disattivato_da = 'foglio' WHERE id = ?").bind(a.id).run();
    await chiama(`/api/admin/soci/${b.id}`, { method: 'POST', cookie: d, body: { attivo: 0 } });
    expect((await unisci(a.id, b.id)).status).toBe(200);
    expect(await riga(a.id)).toMatchObject({ attivo: 0, disattivato_da: 'direttivo' });
  });

  it('rinnovi, solleciti e diario dell’altra riga passano alla persona unita', async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'anna@gmail.com', { cambia: false });
    const ev = await nuovoEvento({ titolo: 'Giro', data: traGiorni(-3) });
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO rinnovi (utente_id, tessera, pagamento, stato) VALUES (?, 'partecipante', 'bonifico', 'da_controllare')",
      ).bind(b.id),
      env.DB.prepare("INSERT INTO solleciti (utente_id, canale) VALUES (?, 'email')").bind(b.id),
      env.DB.prepare("INSERT INTO diario (utente_id, evento_id, testo) VALUES (?, ?, 'bella giornata')").bind(b.id, ev),
    ]);
    expect((await unisci(a.id, b.id)).status).toBe(200);
    for (const t of ['rinnovi', 'solleciti', 'diario'])
      expect(await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE utente_id = ?`).bind(a.id).first('n')).toBe(1);
  });

  it('non fa sparire la riga con cui si è collegati, né unisce una riga con se stessa', async () => {
    const s = await creaSocio(d);
    expect((await unisci(s.id, io)).status).toBe(400);
    expect((await unisci(s.id, s.id)).status).toBe(400);
    expect((await unisci(io, 99999)).status).toBe(404);
  });
});

describe('Foglio soci con più email', () => {
  const segreti = env as unknown as Record<string, string | undefined>;
  beforeEach(async () => {
    const k = (await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    )) as CryptoKeyPair;
    const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
    let b = '';
    for (const x of der) b += String.fromCharCode(x);
    segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
    segreti.GOOGLE_SA_KEY = `-----BEGIN PRIVATE KEY-----\n${btoa(b)}\n-----END PRIVATE KEY-----\n`;
    segreti.FOGLIO_SOCI_ID = 'FOGLIO';
    segreti.FOGLIO_SOCI_SCHEDA = 'Soci';
  });
  afterEach(() => {
    delete segreti.GOOGLE_SA_EMAIL;
    delete segreti.GOOGLE_SA_KEY;
    delete segreti.FOGLIO_SOCI_ID;
    delete segreti.FOGLIO_SOCI_SCHEDA;
    delete segreti.FOGLIO_VOLONTARI_SCHEDA;
  });
  const finto = (soci: string[][], volontari: string[][] = []) =>
    vi.fn(async (input: RequestInfo | URL) => {
      const url = decodeURIComponent(String(input));
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      if (url.includes("'Volontari'!")) return Response.json({ values: volontari });
      if (url.includes("'Soci'!")) return Response.json({ values: soci });
      return new Response('?', { status: 404 });
    }) as unknown as typeof fetch;
  const INT = ['Cognome', 'Nome', 'E-mail', 'Ultimo anno pagato'];

  it('riconosce la persona dalla email secondaria: niente account doppio, quota più recente, segnata socio', async () => {
    const s = await creaSocio(d, 'mario@associazione.it');
    await env.DB.prepare('UPDATE utenti SET socio = 0, quota_anno = NULL WHERE id = ?').bind(s.id).run();
    await aggiungiEmail(s.id, 'mario@gmail.com');
    const r = await sincronizzaSoci(
      env,
      finto([INT, ['Rossi', 'Mario', 'mario@associazione.it', '2025'], ['Rossi', 'Mario', 'mario@gmail.com', '2026']]),
    );
    expect(r).toMatchObject({ creati: 0, aggiornati: 1, disattivati: 0 });
    expect(await riga(s.id)).toMatchObject({ socio: 1, quota_anno: 2026, attivo: 1 });
    // solo la secondaria nel foglio: resta attivo
    const r2 = await sincronizzaSoci(env, finto([INT, ['Rossi', 'Mario', 'mario@gmail.com', '2026']]));
    expect(r2).toMatchObject({ creati: 0, disattivati: 0 });
    expect((await riga(s.id))?.attivo).toBe(1);
  });

  // change foglio-soci-email-tolte
  const togli = (id: number, email: string) =>
    chiama(`/api/admin/soci/${id}/email`, { method: 'DELETE', cookie: d, body: { email } });
  const quanti = () => env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first<number>('n');

  it('email tolta dal pannello ma ancora nel foglio: niente account nuovo, i dati vanno alla persona di prima', async () => {
    const s = await creaSocio(d, 'mario@esempio.it');
    await sincronizzaSoci(env, finto([INT, ['Rossi', 'Mario', 'mario@esempio.it', '2025']]));
    await aggiungiEmail(s.id, 'sbagliata@esempio.it');
    expect((await togli(s.id, 'sbagliata@esempio.it')).status).toBe(200);
    const prima = await quanti();
    const r = await sincronizzaSoci(env, finto([INT, ['ROSSI', 'MARIO', 'sbagliata@esempio.it', '2026']]));
    expect(r).toMatchObject({ creati: 0, disattivati: 0 });
    expect(r?.scartate).toEqual([{ riga: 2, motivo: expect.stringMatching(/email tolta dal pannello: correggila/) }]);
    expect(await quanti()).toBe(prima);
    expect(await riga(s.id)).toMatchObject({ email: 'mario@esempio.it', quota_anno: 2026, attivo: 1 });
    expect((await elenco()).find((u) => u.id === s.id)?.email_altre).toEqual([]);

    // con un altro nome non si crea, non si aggiorna e non si disattiva nessuno
    const r2 = await sincronizzaSoci(env, finto([INT, ['Bianchi', 'Lucia', 'sbagliata@esempio.it', '2027']]));
    expect(r2).toMatchObject({ creati: 0, disattivati: 0 });
    expect(r2?.scartate).toEqual([{ riga: 2, motivo: expect.stringMatching(/nome diverso/) }]);
    expect(await riga(s.id)).toMatchObject({ quota_anno: 2026, attivo: 1 });
  });

  it("un'email tolta e rimessa a mano torna a valere, anche per un'altra persona", async () => {
    const s = await creaSocio(d, 'mario@esempio.it');
    await aggiungiEmail(s.id, 'famiglia@esempio.it');
    await togli(s.id, 'famiglia@esempio.it');
    await chiama('/api/admin/soci', {
      method: 'POST',
      cookie: d,
      body: { email: 'famiglia@esempio.it', nome: 'Lucia', cognome: 'Bianchi', telefono: '' },
    });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM email_tolte').first('n')).toBe(0);
    const r = await sincronizzaSoci(env, finto([INT, ['Bianchi', 'Lucia', 'famiglia@esempio.it', '2026']]));
    expect(r).toMatchObject({ creati: 0, scartate: [] });
  });

  it("l'unione non rimette tra le email una di quelle tolte", async () => {
    const a = await creaSocio(d, 'mario@esempio.it');
    const b = await creaSocio(d, 'doppio@esempio.it');
    await env.DB.prepare("INSERT INTO email_tolte (email, utente_id, tolta_da) VALUES ('doppio@esempio.it', ?, ?)")
      .bind(b.id, io)
      .run();
    await chiama(`/api/admin/soci/${a.id}/unisci`, { method: 'POST', cookie: d, body: { altro: b.id } });
    expect((await elenco()).find((u) => u.id === a.id)?.email_altre).toEqual([]);
    expect(await env.DB.prepare('SELECT utente_id FROM email_tolte').first('utente_id')).toBe(a.id);
  });

  it('volontari: email secondaria riconosciuta, spuntati dal sito non tolti', async () => {
    segreti.FOGLIO_VOLONTARI_SCHEDA = 'Volontari';
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    await aggiungiEmail(a.id, 'anna@gmail.com');
    await env.DB.prepare("INSERT INTO volontari (utente_id, origine) VALUES (?, 'sito')").bind(b.id).run();
    const soci = [INT, ['A', 'Anna', 'anna@esempio.it', '2026'], ['B', 'Bruno', 'bruno@esempio.it', '2026']];
    await sincronizzaSoci(env, finto(soci, [['Email'], ['anna@gmail.com']]));
    const v = await env.DB.prepare('SELECT utente_id, origine FROM volontari ORDER BY utente_id').all();
    expect(v.results).toEqual([
      { utente_id: a.id, origine: 'foglio' },
      { utente_id: b.id, origine: 'sito' },
    ]);
    await sincronizzaSoci(env, finto(soci, [['Email']]));
    const v2 = await env.DB.prepare('SELECT utente_id FROM volontari').all();
    expect(v2.results).toEqual([{ utente_id: b.id }]);
  });
});

// Change doppioni-scartati: scenari della delta spec gestione-direttivo.
describe('Doppioni scartati', () => {
  const scartati = async () =>
    (await chiama('/api/admin/doppioni-scartati', { cookie: d })).json<{ a: number; b: number }[]>();
  const scarta = (ids: unknown[], cookie = d) =>
    chiama('/api/admin/doppioni-scartati', { method: 'POST', cookie, body: { ids } });

  it('salva tutte le coppie del gruppo, una volta sola e con l’id più piccolo prima', async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    const c = await creaSocio(d, 'carla@esempio.it');
    expect((await scarta([c.id, a.id, b.id])).status).toBe(200);
    expect((await scarta([b.id, a.id])).status).toBe(200);
    expect(await scartati()).toEqual([
      { a: a.id, b: b.id },
      { a: a.id, b: c.id },
      { a: b.id, b: c.id },
    ]);
    const autore = await env.DB.prepare('SELECT DISTINCT autore_id FROM doppioni_scartati').all();
    expect(autore.results).toEqual([{ autore_id: io }]);
  });

  it('rifiuta meno di due righe diverse e righe che non esistono', async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    expect(await (await scarta([a.id, a.id])).json()).toEqual({ errore: 'Scegli almeno due righe diverse.' });
    expect((await scarta(['x'])).status).toBe(400);
    expect((await scarta([a.id, 999999])).status).toBe(404);
    expect(await scartati()).toEqual([]);
  });

  it('Mostrale di nuovo cancella tutte le coppie', async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    await scarta([a.id, b.id]);
    expect((await chiama('/api/admin/doppioni-scartati', { method: 'DELETE', cookie: d })).status).toBe(200);
    expect(await scartati()).toEqual([]);
  });

  it('le coppie spariscono con la riga unita', async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    const c = await creaSocio(d, 'carla@esempio.it');
    await scarta([a.id, b.id, c.id]);
    const r = await chiama(`/api/admin/soci/${a.id}/unisci`, { method: 'POST', cookie: d, body: { altro: c.id } });
    expect(r.status).toBe(200);
    expect(await scartati()).toEqual([{ a: a.id, b: b.id }]);
  });

  it('un socio semplice non può scartare', async () => {
    const a = await creaSocio(d, 'anna@esempio.it');
    const b = await creaSocio(d, 'bruno@esempio.it');
    const r = await scarta([a.id, b.id], a.cookie);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
  });
});
