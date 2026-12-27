import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FUNZIONI } from '../../src/shared/funzioni';
import type { DifferenzeWrapped, StatoPresenze } from '../../src/shared/tipi';
import { svuotaCacheStatistiche } from '../../src/worker/statistiche';
import { contaDifferenzeWrapped, riprovaWrapped } from '../../src/worker/wrapped';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change wrapped-dal-sito (spec statistiche-uscite: scrittura automatica, niente doppioni, scheda
// dell'anno e nuovi tentativi, controllo del foglio, differenze applicate o ignorate). Solo dati inventati,
// Sheets API finta con le righe tenute in memoria.
const segreti = env as unknown as Record<string, string | undefined>;

async function chiaveDiProva(): Promise<string> {
  const k = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
  let s = '';
  for (const x of der) s += String.fromCharCode(x);
  return `-----BEGIN PRIVATE KEY-----\n${btoa(s)}\n-----END PRIVATE KEY-----\n`;
}

const INTESTAZIONE = ['Socio', '', 'Data', 'NomeEscursione', 'Ore', 'Km', 'Dislivello'];
/** Colonna B delle righe scritte dal sito: il nome in maiuscolo della propria riga. */
const UPPER = '=UPPER(INDIRECT("A"&ROW()))';

/** Foglio Wrapped finto: legge e scrive davvero nelle schede in memoria; `guasto` fa rispondere 500 a Google. */
function wrappedFinto(schede: Record<string, unknown[][]>) {
  const stato = { guasto: false, soloLettura: false, chiamate: 0, aggiunte: [] as unknown[][][] };
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = decodeURIComponent(String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    stato.chiamate++;
    if (stato.guasto) return new Response('guasto', { status: 500 });
    if (url.includes('fields=sheets.properties.title'))
      return Response.json({ sheets: Object.keys(schede).map((title) => ({ properties: { title } })) });
    if (url.includes('values:batchGet')) {
      const ranges = new URL(String(input)).searchParams.getAll('ranges');
      return Response.json({
        valueRanges: ranges.map((r) => ({ values: schede[/^'(.+)'!/.exec(r)?.[1] ?? ''] ?? [] })),
      });
    }
    if (url.includes(':batchUpdate')) {
      const corpo = JSON.parse(String(init?.body)) as { requests: { addSheet: { properties: { title: string } } }[] };
      for (const r of corpo.requests) schede[r.addSheet.properties.title] = [];
      return Response.json({});
    }
    if (stato.soloLettura) return new Response('guasto', { status: 503 });
    if (init?.method === 'PUT') {
      const corpo = JSON.parse(String(init.body)) as { range: string; values: unknown[][] };
      const [, t = '', da = '1'] = /^'(.+)'!A(\d+):G\d+$/.exec(corpo.range) ?? [];
      const righe = (schede[t] ??= []);
      corpo.values.forEach((v, i) => (righe[Number(da) - 1 + i] = v));
      return Response.json({});
    }
    if (url.includes(':append')) {
      // come Fogli: aggiunge in fondo e l'apostrofo iniziale rende testo il valore senza comparire
      const corpo = JSON.parse(String(init?.body)) as { values: unknown[][] };
      const t = /'(.+)'!A:G:append/.exec(url)?.[1] ?? '';
      (schede[t] ??= []).push(
        ...corpo.values.map((r) => r.map((v) => (typeof v === 'string' ? v.replace(/^'/, '') : v))),
      );
      stato.aggiunte.push(corpo.values);
      return Response.json({});
    }
    return new Response('?', { status: 404 });
  });
  vi.stubGlobal('fetch', f);
  return { f: f as unknown as typeof fetch, stato, schede };
}

/** Data del foglio (gg/mm/aaaa) di una data ISO. */
const delFoglio = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const scheda = (iso: string) => `DatiEscursioni${iso.slice(0, 4)}`;

async function accendi(cookie: string, acceso = true): Promise<void> {
  const r = await chiama('/api/admin/impostazioni/funzioni', {
    method: 'PUT',
    cookie,
    body: { chiave: 'wrapped', acceso },
  });
  expect(r.status).toBe(200);
}

async function socio(d: string, email: string, nome: string, cognome: string): Promise<number> {
  const s = await creaSocio(d, email, { cambia: false });
  await env.DB.prepare('UPDATE utenti SET nome = ?, cognome = ? WHERE id = ?').bind(nome, cognome, s.id).run();
  return s.id;
}

const iscrivi = (evento: number, utente: number, assente = 0) =>
  env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, assente) VALUES (?, ?, ?)')
    .bind(evento, utente, assente)
    .run();

const aPosto = async (cookie: string, evento: number, extra: Record<string, unknown> = {}) => {
  const r = await chiama(`/api/admin/eventi/${evento}/presenze`, {
    method: 'POST',
    cookie,
    body: { a_posto: true, ...extra },
  });
  expect(r.status).toBe(200);
  return r.json<StatoPresenze>();
};

const scritto = async (evento: number) =>
  (await env.DB.prepare('SELECT wrapped_scritto, ore FROM eventi WHERE id = ?')
    .bind(evento)
    .first<{ wrapped_scritto: string | null; ore: number | null }>()) ?? { wrapped_scritto: null, ore: null };

beforeEach(async () => {
  await svuota();
  await svuotaCacheStatistiche();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLIO_STATISTICHE_ID = 'WRAPPED';
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete segreti.FOGLIO_STATISTICHE_ID;
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
});

describe('scrittura automatica nel foglio Wrapped', () => {
  it('funzione spenta di base: "Presenze a posto" non tocca il foglio', async () => {
    expect(FUNZIONI.find((x) => x.chiave === 'wrapped')?.predefinita).toBe(false);
    const { stato } = wrappedFinto({});
    const d = await creaDirettivo();
    const ev = await nuovoEvento({ titolo: 'Monte Prova', data: traGiorni(-3) });
    await iscrivi(ev, await socio(d, 'a@esempio.it', 'Anna', 'Prova'));
    const s = await aPosto(d, ev);
    expect(s.foglio).toBeNull();
    expect(s.wrapped).toBe(false);
    expect(stato.chiamate).toBe(0);
  });

  it('scrive i soci presenti con la grafia del foglio, senza doppioni, assenti e ospiti', async () => {
    const data = traGiorni(-3);
    const { schede } = wrappedFinto({
      [scheda(data)]: [
        INTESTAZIONE,
        ['socio mario', '=UPPER(A2)', '01/01/2020', 'Vecchia uscita', 4, 8, 500],
        ['Prova Anna', '=UPPER(A3)', delFoglio(data), 'Scritta a mano', '', '', ''],
      ],
    });
    const d = await creaDirettivo();
    await accendi(d);
    const ev = await nuovoEvento({ titolo: 'Monte Prova', data, km: 12.5, dislivello: 850 });
    await iscrivi(ev, await socio(d, 'm@esempio.it', 'Mario', 'Socio'));
    await iscrivi(ev, await socio(d, 'a@esempio.it', 'Anna', 'Prova'));
    await iscrivi(ev, await socio(d, 'l@esempio.it', 'Luca', 'Assente'), 1);
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite Prova')").bind(ev).run();
    const s = await aPosto(d, ev, { ore: '5,5' });
    expect(s.foglio).toEqual({ scritte: 1 });
    expect(schede[scheda(data)]?.[3]).toEqual(['socio mario', UPPER, delFoglio(data), 'Monte Prova', 5.5, 12.5, 850]);
    expect(schede[scheda(data)]).toHaveLength(4);
    expect(await scritto(ev)).toMatchObject({ ore: 5.5 });
    expect((await scritto(ev)).wrapped_scritto).not.toBeNull();
    // di nuovo "Presenze a posto": il foglio ha già tutti, nessuna riga in più
    expect((await aPosto(d, ev)).foglio).toEqual({ scritte: 0 });
    expect(schede[scheda(data)]).toHaveLength(4);
    const reg = await env.DB.prepare(
      "SELECT dettaglio FROM registro_direttivo WHERE azione = 'foglio_statistiche'",
    ).all<{
      dettaglio: string;
    }>();
    expect(reg.results.map((r) => r.dettaglio)).toEqual(['1 righe scritte nel foglio Wrapped']);
  });

  it('crea la scheda dell anno con l intestazione se manca', async () => {
    const data = traGiorni(-2);
    const { schede } = wrappedFinto({ DatiEscursioni2020: [INTESTAZIONE] });
    const d = await creaDirettivo();
    await accendi(d);
    const ev = await nuovoEvento({ titolo: 'Pania', data });
    await iscrivi(ev, await socio(d, 'a@esempio.it', 'Anna', 'Prova'));
    expect((await aPosto(d, ev)).foglio).toEqual({ scritte: 1 });
    expect(schede[scheda(data)]).toEqual([INTESTAZIONE, ['Anna Prova', UPPER, delFoglio(data), 'Pania', '', '', '']]);
  });

  it('nome e titolo scritti come testo: niente formule dal modulo pubblico', async () => {
    const data = traGiorni(-2);
    const { stato } = wrappedFinto({ [scheda(data)]: [INTESTAZIONE] });
    const d = await creaDirettivo();
    await accendi(d);
    const ev = await nuovoEvento({ titolo: '=HYPERLINK("x")', data });
    await iscrivi(ev, await socio(d, 'a@esempio.it', '=IMPORTRANGE("y"', '+Prova'));
    expect((await aPosto(d, ev)).foglio).toEqual({ scritte: 1 });
    const riga = stato.aggiunte[0]?.[0] ?? [];
    expect(riga[0]).toMatch(/^'/);
    expect(riga[3]).toBe('\'=HYPERLINK("x")');
    expect(riga[1]).toBe(UPPER);
  });

  it('Google non risponde: rimandato, poi il giro orario riprova una volta', async () => {
    const data = traGiorni(-1);
    const { stato, schede, f } = wrappedFinto({ [scheda(data)]: [INTESTAZIONE] });
    stato.guasto = true;
    const d = await creaDirettivo();
    await accendi(d);
    const ev = await nuovoEvento({ titolo: 'Procinto', data });
    await iscrivi(ev, await socio(d, 'a@esempio.it', 'Anna', 'Prova'));
    const s = await aPosto(d, ev);
    expect(s.foglio).toMatchObject({ rimandato: true });
    expect((await scritto(ev)).wrapped_scritto).toBeNull();
    stato.guasto = false;
    await svuotaCacheStatistiche();
    expect(await riprovaWrapped(env, f)).toBe(1);
    expect(schede[scheda(data)]).toHaveLength(2);
    expect((await scritto(ev)).wrapped_scritto).not.toBeNull();
    expect(await riprovaWrapped(env, f)).toBe(0);
  });
});

describe('controllo del foglio Wrapped', () => {
  it('trova i tre tipi di differenza e le applica', async () => {
    const data = traGiorni(-10);
    const senzaUscita = traGiorni(-20);
    const { schede } = wrappedFinto({
      [scheda(data)]: [
        INTESTAZIONE,
        ['Anna Prova', '', delFoglio(data), 'Monte Prova', 5, 14, 800],
        ['Luca Nuovo', '', delFoglio(data), 'Monte Prova', 5, 14, 800],
        ['Anna Prova', '', delFoglio(senzaUscita), 'Uscita a mano', 3, 6, 300],
      ],
    });
    const d = await creaDirettivo();
    const anna = await socio(d, 'a@esempio.it', 'Anna', 'Prova');
    const luca = await socio(d, 'l@esempio.it', 'Luca', 'Nuovo');
    const mario = await socio(d, 'm@esempio.it', 'Mario', 'Socio');
    const ev = await nuovoEvento({
      titolo: 'Monte Prova',
      data,
      km: 12,
      dislivello: 800,
      ore: 5,
      presenze_controllate: '2026-01-01 10:00:00',
    });
    await iscrivi(ev, anna);
    await iscrivi(ev, mario);
    // funzione spenta: nessun controllo
    expect(
      (await (await chiama('/api/admin/wrapped/differenze', { cookie: d })).json<DifferenzeWrapped>()).attivo,
    ).toBe(false);
    await accendi(d);
    const r = await chiama('/api/admin/wrapped/differenze?aggiorna=1', { cookie: d });
    const dd = await r.json<DifferenzeWrapped>();
    expect(dd.attivo).toBe(true);
    const tipi = dd.differenze.map((x) => [x.tipo, x.nome ?? x.campo]);
    expect(tipi).toEqual(
      expect.arrayContaining([
        ['solo_foglio', 'Luca Nuovo'],
        ['solo_foglio', 'Anna Prova'],
        ['solo_sito', 'Mario Socio'],
        ['numeri', 'km'],
      ]),
    );
    expect(dd.differenze).toHaveLength(4);
    expect(await (await chiama('/api/admin/wrapped/avviso', { cookie: d })).json()).toEqual({ differenze: 4 });

    const chiave = (tipo: string, nome: string) =>
      dd.differenze.find((x) => x.tipo === tipo && (x.nome ?? x.campo) === nome)?.chiave ?? '';
    const p = await chiama('/api/admin/wrapped/differenze', {
      method: 'POST',
      cookie: d,
      body: {
        scelte: [
          { chiave: chiave('solo_foglio', 'Luca Nuovo'), azione: 'porta_sul_sito' },
          { chiave: chiave('solo_foglio', 'Anna Prova'), azione: 'porta_sul_sito' },
          { chiave: chiave('solo_sito', 'Mario Socio'), azione: 'segna_assente' },
          { chiave: chiave('numeri', 'km'), azione: 'aggiorna_evento' },
        ],
      },
    });
    expect(p.status).toBe(200);
    const esito = await p.json<DifferenzeWrapped & { applicate: number; ignorate: number }>();
    expect(esito).toMatchObject({ applicate: 4, ignorate: 0, differenze: [] });
    expect(await (await chiama('/api/admin/wrapped/avviso', { cookie: d })).json()).toEqual({ differenze: 0 });
    // il foglio non è stato toccato; sul sito: Luca presente, Mario assente, km dal foglio, uscita a mano creata
    expect(schede[scheda(data)]).toHaveLength(4);
    const iscr = await env.DB.prepare(
      'SELECT utente_id, assente FROM iscrizioni WHERE evento_id = ? ORDER BY utente_id',
    )
      .bind(ev)
      .all<{ utente_id: number; assente: number }>();
    expect(iscr.results).toEqual([
      { utente_id: anna, assente: 0 },
      { utente_id: luca, assente: 0 },
      { utente_id: mario, assente: 1 },
    ]);
    expect(await env.DB.prepare('SELECT km FROM eventi WHERE id = ?').bind(ev).first('km')).toBe(14);
    const nuova = await env.DB.prepare(
      'SELECT titolo, ore, km, dislivello, presenze_controllate, wrapped_scritto FROM eventi WHERE data = ?',
    )
      .bind(senzaUscita)
      .first<{ titolo: string; presenze_controllate: string | null; wrapped_scritto: string | null }>();
    expect(nuova).toMatchObject({ titolo: 'Uscita a mano', ore: 3, km: 6, dislivello: 300 });
    expect(nuova?.presenze_controllate).not.toBeNull();
    expect(nuova?.wrapped_scritto).not.toBeNull();
  });

  it('due escursioni solo nel foglio nello stesso giorno diventano due eventi', async () => {
    const data = traGiorni(-15);
    wrappedFinto({
      [scheda(data)]: [
        INTESTAZIONE,
        ['Anna Prova', '', delFoglio(data), 'Giro corto', 2, 5, 200],
        ['Luca Nuovo', '', delFoglio(data), 'Giro lungo', 6, 18, 1100],
      ],
    });
    const d = await creaDirettivo();
    await socio(d, 'a@esempio.it', 'Anna', 'Prova');
    await socio(d, 'l@esempio.it', 'Luca', 'Nuovo');
    await accendi(d);
    const dd = await (
      await chiama('/api/admin/wrapped/differenze?aggiorna=1', { cookie: d })
    ).json<DifferenzeWrapped>();
    const scelte = dd.differenze.map((x) => ({ chiave: x.chiave, azione: 'porta_sul_sito' }));
    expect(scelte).toHaveLength(2);
    const p = await chiama('/api/admin/wrapped/differenze', { method: 'POST', cookie: d, body: { scelte } });
    expect(await p.json()).toMatchObject({ applicate: 2 });
    const eventi = await env.DB.prepare('SELECT titolo, km FROM eventi WHERE data = ? ORDER BY titolo')
      .bind(data)
      .all();
    expect(eventi.results).toEqual([
      { titolo: 'Giro corto', km: 5 },
      { titolo: 'Giro lungo', km: 18 },
    ]);
  });

  it('se una scrittura non riesce non resta niente a metà (change rifiniture-backend)', async () => {
    const data = traGiorni(-15);
    wrappedFinto({
      [scheda(data)]: [
        INTESTAZIONE,
        ['Anna Prova', '', delFoglio(data), 'Giro corto', 2, 5, 200],
        ['Ospite Sconosciuto', '', delFoglio(data), 'Giro corto', 2, 5, 200],
      ],
    });
    const d = await creaDirettivo();
    await socio(d, 'a@esempio.it', 'Anna', 'Prova');
    await accendi(d);
    const dd = await (
      await chiama('/api/admin/wrapped/differenze?aggiorna=1', { cookie: d })
    ).json<DifferenzeWrapped>();
    const scelte = dd.differenze.map((x) => ({
      chiave: x.chiave,
      azione: x.nome === 'Anna Prova' ? 'porta_sul_sito' : 'ignora',
    }));
    const applica = () => chiama('/api/admin/wrapped/differenze', { method: 'POST', cookie: d, body: { scelte } });
    const quanti = async (tabella: string) => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${tabella}`).first<number>('n');
    await env.DB.prepare(
      "CREATE TRIGGER ferma BEFORE INSERT ON iscrizioni BEGIN SELECT RAISE(ABORT, 'prova'); END",
    ).run();
    try {
      expect((await applica()).status).toBe(400);
    } finally {
      await env.DB.prepare('DROP TRIGGER ferma').run();
    }
    expect([await quanti('eventi'), await quanti('wrapped_ignorate')]).toEqual([0, 0]);
    expect(await (await applica()).json()).toMatchObject({ applicate: 1, ignorate: 1, differenze: [] });
    expect([await quanti('eventi'), await quanti('iscrizioni'), await quanti('wrapped_ignorate')]).toEqual([1, 1, 1]);
  });

  it('scrive nel foglio le presenze che mancano e non mostra più le differenze ignorate', async () => {
    const data = traGiorni(-10);
    const { schede } = wrappedFinto({
      [scheda(data)]: [
        INTESTAZIONE,
        ['Anna Prova', '', delFoglio(data), 'Monte Prova', '', '', ''],
        ['Ospite Sconosciuto', '', delFoglio(data), 'Monte Prova', '', '', ''],
      ],
    });
    const d = await creaDirettivo();
    await accendi(d);
    const ev = await nuovoEvento({ titolo: 'Monte Prova', data, presenze_controllate: '2026-01-01 10:00:00' });
    await iscrivi(ev, await socio(d, 'a@esempio.it', 'Anna', 'Prova'));
    await iscrivi(ev, await socio(d, 'm@esempio.it', 'Mario', 'Socio'));
    const dd = await (
      await chiama('/api/admin/wrapped/differenze?aggiorna=1', { cookie: d })
    ).json<DifferenzeWrapped>();
    expect(dd.differenze.map((x) => [x.tipo, x.nome, x.candidati])).toEqual([
      ['solo_foglio', 'Ospite Sconosciuto', []],
      ['solo_sito', 'Mario Socio', undefined],
    ]);
    const p = await chiama('/api/admin/wrapped/differenze', {
      method: 'POST',
      cookie: d,
      body: {
        scelte: [
          { chiave: dd.differenze[0]?.chiave, azione: 'ignora' },
          { chiave: dd.differenze[1]?.chiave, azione: 'scrivi_nel_foglio' },
        ],
      },
    });
    expect(await p.json()).toMatchObject({ applicate: 1, ignorate: 1, differenze: [] });
    expect(schede[scheda(data)]?.[3]?.[0]).toBe('Mario Socio');
    // anche il giro notturno non trova più nulla
    expect(await contaDifferenzeWrapped(env)).toBe(0);
  });

  it('Google si ferma mentre scrive: quello già salvato resta e si dice cosa rifare', async () => {
    const data = traGiorni(-10);
    const { stato } = wrappedFinto({
      [scheda(data)]: [
        INTESTAZIONE,
        ['Anna Prova', '', delFoglio(data), 'Monte Prova', '', '', ''],
        ['Ospite Sconosciuto', '', delFoglio(data), 'Monte Prova', '', '', ''],
      ],
    });
    const d = await creaDirettivo();
    await accendi(d);
    const ev = await nuovoEvento({ titolo: 'Monte Prova', data, presenze_controllate: '2026-01-01 10:00:00' });
    await iscrivi(ev, await socio(d, 'a@esempio.it', 'Anna', 'Prova'));
    await iscrivi(ev, await socio(d, 'm@esempio.it', 'Mario', 'Socio'));
    const dd = await (
      await chiama('/api/admin/wrapped/differenze?aggiorna=1', { cookie: d })
    ).json<DifferenzeWrapped>();
    stato.soloLettura = true;
    const applica = (scelte: unknown[]) =>
      chiama('/api/admin/wrapped/differenze', { method: 'POST', cookie: d, body: { scelte } });
    const daScrivere = { chiave: dd.differenze[1]?.chiave, azione: 'scrivi_nel_foglio' };
    const r = await applica([{ chiave: dd.differenze[0]?.chiave, azione: 'ignora' }, daScrivere]);
    expect(await r.json()).toMatchObject({ applicate: 0, ignorate: 1, saltate: 1 });
    expect(
      await env.DB.prepare(
        "SELECT dettaglio FROM registro_direttivo WHERE oggetto = 'Differenze del foglio Wrapped'",
      ).first('dettaglio'),
    ).toBe('0 applicate, 1 ignorate');
    // se non è andato a buon fine niente, resta l'errore
    expect((await applica([daScrivere])).status).toBeGreaterThanOrEqual(400);
  });

  it('scelte non valide per il tipo di differenza vengono saltate', async () => {
    const data = traGiorni(-10);
    wrappedFinto({
      [scheda(data)]: [INTESTAZIONE, ['Ospite Sconosciuto', '', delFoglio(data), 'Monte Prova', '', '', '']],
    });
    const d = await creaDirettivo();
    await accendi(d);
    await nuovoEvento({ titolo: 'Monte Prova', data });
    const dd = await (
      await chiama('/api/admin/wrapped/differenze?aggiorna=1', { cookie: d })
    ).json<DifferenzeWrapped>();
    expect(dd.differenze).toHaveLength(1);
    const k = dd.differenze[0]?.chiave;
    const p = await chiama('/api/admin/wrapped/differenze', {
      method: 'POST',
      cookie: d,
      body: {
        scelte: [
          { chiave: k, azione: 'segna_assente' },
          { chiave: k, azione: 'porta_sul_sito' },
        ],
      },
    });
    expect(await p.json()).toMatchObject({ applicate: 0, saltate: 2 });
  });
});
