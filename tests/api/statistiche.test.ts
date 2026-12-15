import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leggiSchedeTecniche, leggiStatistiche } from '../../src/worker/statistiche';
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

  it('statistiche e assistente dal database anche senza il foglio', async () => {
    delete segreti.FOGLIO_STATISTICHE_ID;
    const d = await creaDirettivo();
    const socio = await creaSocio(d);
    const fatta = await nuovoEvento({ titolo: 'Monte Prova', data: traGiorni(-10), km: 12, dislivello: 800, ore: 5 });
    const annullata = await nuovoEvento({ titolo: 'Pania', data: traGiorni(-5), stato: 'annullata' });
    const altra = await nuovoEvento({ titolo: 'Procinto', data: traGiorni(-3) });
    for (const e of [fatta, annullata, altra])
      await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(e, socio.id).run();
    await env.DB.prepare('UPDATE iscrizioni SET assente = 1 WHERE evento_id = ?').bind(altra).run();
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite Prova')")
      .bind(fatta)
      .run();
    const r = await chiama('/api/admin/statistiche', { cookie: d });
    expect(r.status).toBe(200);
    const s = await r.json<{
      configurato: boolean;
      righe: { socio: string; nome: string; km: number; ore: number }[];
    }>();
    expect(s.configurato).toBe(true);
    expect(s.righe).toEqual([expect.objectContaining({ socio: 'Mario Socio', nome: 'Monte Prova', km: 12, ore: 5 })]);
    const a = await (await chiama('/api/admin/assistente', { cookie: d })).json<{ statistiche: boolean }>();
    expect(a.statistiche).toBe(true);
  });

  it('riservato al direttivo', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    for (const p of [
      '/api/admin/statistiche',
      '/api/admin/wrapped/differenze',
      '/api/admin/wrapped/avviso',
      '/api/admin/assistente',
    ])
      expect((await chiama(p, { cookie: s.cookie })).status).toBe(403);
    const post = await chiama('/api/admin/wrapped/differenze', {
      method: 'POST',
      cookie: s.cookie,
      body: { scelte: [{ chiave: 'x', azione: 'ignora' }] },
    });
    expect(post.status).toBe(403);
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
