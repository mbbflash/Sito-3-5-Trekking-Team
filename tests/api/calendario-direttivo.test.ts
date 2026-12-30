import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { allineaCalendario, pulisciCalendario, SCOPE_CALENDARIO } from '../../src/worker/calendario-direttivo';
import { datiRiepilogo } from '../../src/worker/errori';
import type { StatoCalendarioDirettivo } from '../../src/shared/calendario-direttivo';
import { chiama } from './helpers';
import { accendiGmail, spegniGmail, testo64, TOKEN_URL } from './google-finto';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change calendario-direttivo con un Google Calendar finto. Solo dati inventati.

const CAL = 'prova@group.calendar.google.com';
const API = 'https://www.googleapis.com/calendar/v3/calendars/';

interface Evento {
  id: string;
  summary: string;
  status: string;
  location: string;
  description: string;
  start: Record<string, string>;
  end: Record<string, string>;
  attendees: { email: string; responseStatus?: string }[];
}
interface Chiamata {
  metodo: string;
  id: string;
  avvisi: string | null;
}

/** Calendari finti in memoria: come Google, un evento tolto resta "cancelled" e il suo ID resta occupato. */
let calendari: Record<string, Map<string, Evento>> = {};
let chiamate: Chiamata[] = [];
let scope: string[] = [];
/** risponde al posto di Google; `dopo` = l'evento si scrive ma la risposta si perde */
let guasto: ((c: Chiamata) => Response | undefined) | null = null;
let perdiRisposta = false;
let direttivo = '';

const googleFinto = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
  const u = String(url);
  if (u === TOKEN_URL) {
    const jwt = String((init?.body as URLSearchParams).get('assertion')).split('.')[1] ?? '';
    scope.push((JSON.parse(testo64(jwt)) as { scope: string }).scope);
    return Response.json({ access_token: 'accesso' });
  }
  if (!u.startsWith(API)) return new Response('non previsto', { status: 500 });
  const [percorso = '', query = ''] = u.slice(API.length).split('?');
  const [cal = '', , id = ''] = percorso.split('/').map(decodeURIComponent);
  const corpo = init?.body ? (JSON.parse(String(init.body)) as Evento) : null;
  const c = {
    metodo: init?.method ?? 'GET',
    id: id || (corpo?.id ?? ''),
    avvisi: new URLSearchParams(query).get('sendUpdates'),
  };
  chiamate.push(c);
  const g = guasto?.(c);
  if (g) return g;
  const eventi = calendari[cal];
  if (!eventi) return Response.json({ error: { message: 'Not Found' } }, { status: 404 });
  const c0 = eventi.get(c.id);
  if (c.metodo === 'POST') {
    if (c0) return Response.json({ error: { message: 'exists' } }, { status: 409 });
    eventi.set(c.id, corpo as Evento);
    if (perdiRisposta) throw new Error('rete');
    return Response.json(corpo);
  }
  if (!c0) return new Response('', { status: 404 });
  if (c.metodo === 'GET') return Response.json(c0);
  if (c.metodo === 'DELETE') {
    if (c0.status === 'cancelled') return new Response('', { status: 410 });
    c0.status = 'cancelled';
    return new Response(null, { status: 204 });
  }
  eventi.set(c.id, corpo as Evento);
  return Response.json(corpo);
});

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  calendari = { [CAL]: new Map() };
  chiamate = [];
  scope = [];
  guasto = null;
  perdiRisposta = false;
  await accendiGmail(() => undefined);
  vi.stubGlobal('fetch', googleFinto);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  spegniGmail();
  vi.restoreAllMocks();
});

const imposta = (invitati: unknown = ['uno@esempio.it', 'due@esempio.it'], calendario = CAL, cookie = direttivo) =>
  chiama('/api/admin/calendario-direttivo', { method: 'PUT', cookie, body: { calendario, invitati } });
const leggi = async () =>
  (await chiama('/api/admin/calendario-direttivo', { cookie: direttivo })).json<StatoCalendarioDirettivo>();
const evento = (id: number, cal = CAL) => calendari[cal]?.get(`trequinti${id}`);
const cambia = (id: number, sql: string, ...v: unknown[]) =>
  env.DB.prepare(`UPDATE eventi SET ${sql} WHERE id = ?`)
    .bind(...v, id)
    .run();
const metodi = () => chiamate.map((c) => c.metodo);
const giorno = traGiorni(20);
const uscita = (campi: Record<string, string | number | null> = {}) =>
  nuovoEvento({ titolo: 'Monte Prana', data: giorno, ora: '08:30', ritrovo: 'Piazza di prova', km: 9, ...campi });
/** Il lavoro dopo la risposta (waitUntil) finisce poco dopo. */
const aspetta = (vero: () => boolean) => vi.waitFor(() => expect(vero()).toBe(true));

describe('evento in calendario', () => {
  it('Uscita pubblicata: nasce con titolo, orari, ritrovo, link e inviti; la bozza prima no', async () => {
    await imposta();
    const id = await uscita({ bozza: 1 });
    await allineaCalendario(env);
    expect(chiamate).toEqual([]);
    const r = await chiama(`/api/admin/eventi/${id}/pubblica`, { method: 'POST', cookie: direttivo });
    expect(r.status).toBe(200);
    await aspetta(() => !!evento(id));
    expect(evento(id)).toEqual({
      id: `trequinti${id}`,
      summary: 'Monte Prana - 3/5 Trekking',
      location: 'Piazza di prova',
      status: 'confirmed',
      start: { dateTime: `${giorno}T08:30:00`, timeZone: 'Europe/Rome' },
      end: { dateTime: `${giorno}T16:30:00`, timeZone: 'Europe/Rome' },
      description: `9 km\nhttps://trequintitrekking.it/eventi/${id}`,
      attendees: [{ email: 'due@esempio.it' }, { email: 'uno@esempio.it' }],
    });
    expect(chiamate).toEqual([{ metodo: 'POST', id: `trequinti${id}`, avvisi: 'all' }]);
    // solo il permesso del calendario, chiesto a parte da quello della posta
    expect(new Set(scope)).toEqual(new Set([SCOPE_CALENDARIO]));
  });

  it('Uscita senza ora: tutto il giorno; quelle passate restano fuori', async () => {
    await imposta();
    const id = await uscita({ ora: null });
    const vecchia = await uscita({ data: traGiorni(-3) });
    await allineaCalendario(env);
    expect(evento(id)?.start).toEqual({ date: giorno });
    expect(evento(id)?.end).toEqual({ date: traGiorni(21) });
    expect(evento(vecchia)).toBeUndefined();
  });

  it('senza calendario, senza account di Google o con l interruttore spento non parte niente', async () => {
    await uscita();
    expect(await allineaCalendario(env)).toBe(0);
    await env.DB.prepare(
      "INSERT INTO impostazioni (chiave, valore) VALUES ('funzione:calendario_direttivo', '0')",
    ).run();
    await imposta();
    expect(chiamate).toEqual([]);
    await env.DB.prepare("DELETE FROM impostazioni WHERE chiave = 'funzione:calendario_direttivo'").run();
    spegniGmail();
    vi.stubGlobal('fetch', googleFinto);
    expect(await allineaCalendario(env)).toBe(0);
    expect((await leggi()).configurato).toBe(false);
  });
});

describe('evento allineato', () => {
  let id = 0;
  beforeEach(async () => {
    id = await uscita();
    await imposta();
    chiamate = [];
  });

  it('niente di cambiato: nessuna chiamata', async () => {
    expect(await allineaCalendario(env)).toBe(0);
  });

  it('Cambia il ritrovo: stesso evento, avviso, risposte e persone aggiunte a mano conservate', async () => {
    const e = evento(id);
    if (e?.attendees[0]) e.attendees[0].responseStatus = 'accepted';
    e?.attendees.push({ email: 'amico@esempio.it' });
    await cambia(id, 'ritrovo = ?', 'Altra piazza');
    await allineaCalendario(env);
    expect(chiamate.map((c) => [c.metodo, c.avvisi])).toEqual([
      ['GET', null],
      ['PUT', 'all'],
    ]);
    expect(evento(id)?.location).toBe('Altra piazza');
    expect(evento(id)?.attendees).toEqual([
      { email: 'due@esempio.it', responseStatus: 'accepted' },
      { email: 'uno@esempio.it' },
      { email: 'amico@esempio.it' },
    ]);
  });

  it('Cambia la descrizione: aggiornata senza email', async () => {
    await cambia(id, 'descrizione = ?', 'Portare acqua');
    await allineaCalendario(env);
    expect(chiamate.at(-1)).toMatchObject({ metodo: 'PUT', avvisi: 'none' });
    expect(evento(id)?.description).toContain('Portare acqua');
  });

  it('Rimandata resta con il prefisso; annullata sparisce; di nuovo in programma ricompare senza doppioni', async () => {
    await cambia(id, "stato = 'rimandata'");
    await allineaCalendario(env);
    expect(evento(id)).toMatchObject({ summary: 'Rimandata: Monte Prana - 3/5 Trekking', status: 'tentative' });
    await cambia(id, "stato = 'annullata'");
    await allineaCalendario(env);
    expect(chiamate.at(-1)).toMatchObject({ metodo: 'DELETE', avvisi: 'all' });
    expect(evento(id)?.status).toBe('cancelled');
    chiamate = [];
    await cambia(id, "stato = ''");
    await allineaCalendario(env);
    expect(metodi()).toEqual(['POST', 'GET', 'PUT']);
    expect(chiamate.at(-1)?.avvisi).toBe('all');
    expect(evento(id)).toMatchObject({ summary: 'Monte Prana - 3/5 Trekking', status: 'confirmed' });
    expect(calendari[CAL]?.size).toBe(1);
  });

  it('Uscita eliminata dal pannello: via anche dal calendario', async () => {
    const r = await chiama(`/api/admin/eventi/${id}`, { method: 'DELETE', cookie: direttivo });
    expect(r.status).toBe(200);
    await aspetta(() => evento(id)?.status === 'cancelled');
  });

  it('Indirizzi cambiati: chi entra è invitato, chi esce no, gli altri tengono la risposta', async () => {
    const e = evento(id);
    if (e?.attendees[1]) e.attendees[1].responseStatus = 'declined';
    await imposta(['uno@esempio.it', 'tre@esempio.it']);
    expect(chiamate.at(-1)?.avvisi).toBe('all');
    expect(evento(id)?.attendees).toEqual([
      { email: 'uno@esempio.it', responseStatus: 'declined' },
      { email: 'tre@esempio.it' },
    ]);
  });

  it('Calendario cambiato: passa in quello nuovo e sparisce dal vecchio', async () => {
    const nuovo = 'nuovo@group.calendar.google.com';
    calendari[nuovo] = new Map();
    const s = await (await imposta(undefined, nuovo)).json<StatoCalendarioDirettivo>();
    expect(evento(id)?.status).toBe('cancelled');
    expect(evento(id, nuovo)?.attendees).toHaveLength(2);
    expect(s).toMatchObject({ calendario: nuovo, uscite: 1, in_calendario: 1, errore: null });
  });

  it('due giri insieme: una sola modifica', async () => {
    await cambia(id, 'ritrovo = ?', 'Altra piazza');
    await Promise.all([allineaCalendario(env), allineaCalendario(env)]);
    expect(metodi().filter((m) => m === 'PUT')).toHaveLength(1);
  });

  it('pulizia notturna: via le righe 30 giorni dopo', async () => {
    await env.DB.prepare('UPDATE calendario_direttivo SET data = ?').bind(traGiorni(-29)).run();
    expect(await pulisciCalendario(env.DB)).toBe(0);
    await env.DB.prepare('UPDATE calendario_direttivo SET data = ?').bind(traGiorni(-32)).run();
    expect(await pulisciCalendario(env.DB)).toBe(1);
  });
});

describe('errori di Google', () => {
  it('Google non risponde: l uscita è pubblicata, l errore si vede e il giro dopo la recupera', async () => {
    await imposta();
    const id = await uscita({ bozza: 1 });
    guasto = () => new Response('', { status: 503 });
    const r = await chiama(`/api/admin/eventi/${id}/pubblica`, { method: 'POST', cookie: direttivo });
    expect(r.status).toBe(200);
    await vi.waitFor(async () => expect((await leggi()).errore).toBe('Google Calendar: errore 503'));
    expect((await datiRiepilogo(env)).calendario).toBe(1);
    guasto = null;
    await allineaCalendario(env);
    expect(evento(id)).toBeDefined();
    expect(await leggi()).toMatchObject({ uscite: 1, in_calendario: 1, errore: null });
    expect((await datiRiepilogo(env)).calendario).toBe(0);
  });

  it('Risposta persa: al tentativo dopo aggiorna lo stesso evento', async () => {
    const id = await uscita();
    perdiRisposta = true;
    await imposta();
    expect((await leggi()).errore).toBe('Google Calendar non risponde');
    perdiRisposta = false;
    chiamate = [];
    await allineaCalendario(env);
    expect(metodi()).toEqual(['POST', 'GET', 'PUT']);
    expect(calendari[CAL]?.size).toBe(1);
    expect(evento(id)?.attendees).toHaveLength(2);
  });

  it('un errore generale ferma il giro, quello di una sola uscita no; al massimo 4 uscite per volta', async () => {
    const ids: number[] = [];
    for (let i = 0; i < 6; i++) ids.push(await uscita({ data: traGiorni(10 + i) }));
    guasto = () => new Response('', { status: 403 });
    await imposta();
    expect(chiamate).toHaveLength(1);
    expect((await leggi()).errore).toContain('permesso negato');
    chiamate = [];
    guasto = (c) => (c.id === `trequinti${ids[1]}` ? new Response('', { status: 400 }) : undefined);
    await allineaCalendario(env);
    expect(metodi()).toEqual(['POST', 'POST', 'POST', 'POST']);
    await allineaCalendario(env);
    expect((await leggi()).in_calendario).toBe(5);
  });

  it('delega senza il permesso del calendario: il pannello dice quale manca', async () => {
    await uscita();
    vi.stubGlobal('fetch', () =>
      Promise.resolve(Response.json({ error: 'unauthorized_client', error_description: 'x' }, { status: 401 })),
    );
    await imposta();
    expect((await leggi()).errore).toContain(SCOPE_CALENDARIO);
  });
});

describe('impostazioni', () => {
  it('Indirizzo non valido o ID sbagliato: non salva nulla', async () => {
    const r = await imposta(['uno@esempio.it', 'sbagliato']);
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('"sbagliato"');
    expect((await imposta([], 'calendario')).status).toBe(400);
    expect((await imposta('uno@esempio.it')).status).toBe(400);
    expect((await imposta(Array.from({ length: 21 }, (_, i) => `n${i}@esempio.it`))).status).toBe(400);
    expect(await leggi()).toMatchObject({ calendario: '', invitati: [] });
  });

  it('Socio: rifiutato', async () => {
    const { cookie } = await creaSocio(direttivo);
    expect((await imposta([], CAL, cookie)).status).toBe(403);
    expect((await chiama('/api/admin/calendario-direttivo', { cookie })).status).toBe(403);
    expect((await chiama('/api/admin/calendario-direttivo')).status).toBe(401);
  });
});
