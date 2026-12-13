import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aggiungiPresenze, leggiSchedeTecniche, leggiStatistiche } from '../../src/worker/statistiche';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Spec statistiche-uscite e assistente-uscite (change strumenti-direttivo, gruppo 4). Dati inventati, Sheets API finta.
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

/** Foglio Wrapped finto: schede per anno, lettura in blocco, lettura della colonna A e scrittura di righe. */
function wrappedFinto(schede: Record<string, unknown[][]>) {
  const scritture: { range: string; values: unknown[][] }[] = [];
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = decodeURIComponent(String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    if (url.includes('fields=sheets.properties.title'))
      return Response.json({ sheets: Object.keys(schede).map((title) => ({ properties: { title } })) });
    if (url.includes('fields=properties.title')) return Response.json({ properties: { title: 'Schede Tecniche' } });
    if (url.includes('values:batchGet')) {
      const ranges = new URL(String(input)).searchParams.getAll('ranges');
      return Response.json({
        valueRanges: ranges.map((r) => ({ values: schede[/^'(.+)'!/.exec(r)?.[1] ?? ''] ?? [] })),
      });
    }
    if (init?.method === 'PUT') {
      const corpo = JSON.parse(String(init.body)) as { range: string; values: unknown[][] };
      scritture.push(corpo);
      return Response.json({});
    }
    if (url.includes('!A1:A')) {
      const t = /'(.+)'!A1:A/.exec(url)?.[1] ?? '';
      return Response.json({ values: (schede[t] ?? []).map((r) => [r[0]]) });
    }
    if (url.includes('/values/A1:K'))
      return Response.json({
        values: [
          ['Anno', 'Escursione', 'Difficoltà', 'Durata', 'Quota max'],
          ['2024', 'Monte Prova', 'Medio', '5h30', '1200 m'],
          ['2025', 'Monte Prova', 'Medio', '5h30', '1200 m'],
        ],
      });
    return new Response('?', { status: 404 });
  });
  return { f: f as unknown as typeof fetch, scritture };
}

const INTESTAZIONE = ['Socio', '', 'Data', 'NomeEscursione', 'Ore', 'Km', 'Dislivello'];

beforeEach(async () => {
  await svuota();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLIO_STATISTICHE_ID = 'WRAPPED';
  segreti.FOGLIO_SCHEDE_ID = 'SCHEDE';
});
afterEach(() => {
  delete segreti.FOGLIO_STATISTICHE_ID;
  delete segreti.FOGLIO_SCHEDE_ID;
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
});

describe('lettura del foglio statistiche', () => {
  it('schede per anno, numeri con la virgola, date del foglio', async () => {
    const { f } = wrappedFinto({
      DatiEscursioni2025: [
        INTESTAZIONE,
        ['Anna Prova', 'ANNA PROVA', '12/01/2025', 'Monte Prova', '5,5', '12,5', '850'],
        ['', '', '', '', '', '', ''],
      ],
      Riepilogo: [['x']],
    });
    const s = await leggiStatistiche(env, true, f);
    expect(s.anni).toEqual([2025]);
    expect(s.righe).toEqual([
      { anno: 2025, socio: 'Anna Prova', data: '2025-01-12', nome: 'Monte Prova', ore: 5.5, km: 12.5, disl: 850 },
    ]);
  });

  it('senza secret la scheda spiega cosa manca, senza errori', async () => {
    delete segreti.FOGLIO_STATISTICHE_ID;
    const d = await creaDirettivo();
    const r = await chiama('/api/admin/statistiche', { cookie: d });
    expect(r.status).toBe(200);
    const s = await r.json<{ configurato: boolean; messaggio: string }>();
    expect(s.configurato).toBe(false);
    expect(s.messaggio).toContain('FOGLIO_STATISTICHE_ID');
    const a = await (await chiama('/api/admin/assistente', { cookie: d })).json<{ statistiche: boolean }>();
    expect(a.statistiche).toBe(false);
  });

  it('riservato al direttivo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    for (const p of ['/api/admin/statistiche', '/api/admin/statistiche/mancanti', '/api/admin/assistente'])
      expect((await chiama(p, { cookie: s.cookie })).status).toBe(403);
  });
});

describe('aggiunta al foglio', () => {
  it('scrive nella scheda dell anno nello stesso formato, dopo l ultima riga', async () => {
    const { f, scritture } = wrappedFinto({
      DatiEscursioni2026: [INTESTAZIONE, ['Mario Rossi', '=UPPER(A2)', '01/02/2026', 'Pania', 5, 11, 900]],
    });
    const r = await aggiungiPresenze(
      env,
      { data: '2026-03-15', nome: 'Monte Prova' },
      [{ socio: 'Anna Prova', ore: 5, km: 12.5, disl: 800 }],
      f,
    );
    expect(r).toEqual({ ok: true, scritte: 1 });
    expect(scritture[0]?.range).toBe("'DatiEscursioni2026'!A3:G3");
    expect(scritture[0]?.values).toEqual([['Anna Prova', '=UPPER(A3)', '15/03/2026', 'Monte Prova', 5, 12.5, 800]]);
  });

  it('senza la scheda dell anno lo dice e non scrive', async () => {
    const { f, scritture } = wrappedFinto({ DatiEscursioni2026: [INTESTAZIONE] });
    const r = await aggiungiPresenze(
      env,
      { data: '2027-01-10', nome: 'Pania' },
      [{ socio: 'A', ore: 1, km: 1, disl: 1 }],
      f,
    );
    expect(r).toEqual({ ok: false, errore: 'Nel foglio manca la scheda DatiEscursioni2027: creala e riprova.' });
    expect(scritture).toEqual([]);
  });

  it('uscite rimandate o annullate non si aggiungono', async () => {
    const d = await creaDirettivo();
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(-3), stato: 'rimandata' });
    const r = await chiama('/api/admin/statistiche/aggiungi', {
      method: 'POST',
      cookie: d,
      body: { evento_id: ev, righe: [{ socio: 'Anna Prova', ore: 5 }] },
    });
    expect(r.status).toBe(400);
  });
});

describe('schede tecniche', () => {
  it('righe con intestazione; senza secret spiega cosa manca', async () => {
    const { f } = wrappedFinto({});
    const s = await leggiSchedeTecniche(env, true, f);
    expect(s.titolo).toBe('Schede Tecniche');
    expect(s.righe[0]).toMatchObject({ Escursione: 'Monte Prova', Durata: '5h30' });
    delete segreti.FOGLIO_SCHEDE_ID;
    expect((await leggiSchedeTecniche(env)).messaggio).toContain('FOGLIO_SCHEDE_ID');
  });
});
