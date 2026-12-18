import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chiaveCache, vociDa } from '../../src/worker/consumi';
import type { Consumi } from '../../src/shared/tipi';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, richiestaValida, svuota } from './utenti';

// Scenari dalle spec gestione-direttivo (Consumi) e piattaforma-sicurezza (Freno sui file in R2),
// change controllo-consumi. La GraphQL Analytics API di Cloudflare è simulata.

const GB = 1e9;

/** Risposta GraphQL finta con i valori indicati. */
function graphql(v: { r2Byte?: number; classeA?: number; righeLette?: number; kvScritte?: number } = {}) {
  return {
    data: {
      viewer: {
        accounts: [
          {
            workers: [{ sum: { requests: 1200 } }, { sum: { requests: 300 } }],
            d1: [{ sum: { rowsRead: v.righeLette ?? 40_000, rowsWritten: 500 } }],
            d1Spazio: [{ max: { databaseSizeBytes: 2_000_000 } }, { max: { databaseSizeBytes: 1_000_000 } }],
            r2Spazio: [{ max: { payloadSize: v.r2Byte ?? 1 * GB, metadataSize: 1000 } }],
            r2Operazioni: [
              { sum: { requests: v.classeA ?? 2000 }, dimensions: { actionType: 'PutObject' } },
              { sum: { requests: 50 }, dimensions: { actionType: 'ListObjects' } },
              { sum: { requests: 9000 }, dimensions: { actionType: 'GetObject' } },
              { sum: { requests: 70 }, dimensions: { actionType: 'DeleteObject' } },
            ],
            kv: [
              { sum: { requests: 3000 }, dimensions: { actionType: 'read' } },
              { sum: { requests: v.kvScritte ?? 40 }, dimensions: { actionType: 'write' } },
              { sum: { requests: 5 }, dimensions: { actionType: 'delete' } },
              { sum: { requests: 2 }, dimensions: { actionType: 'list' } },
            ],
            kvSpazio: [{ max: { byteCount: 20_000 } }, { max: { byteCount: 1_000 } }],
          },
        ],
      },
    },
    errors: null,
  };
}

const segreti = env as unknown as { CF_ACCOUNT_ID?: string; CF_ANALYTICS_TOKEN?: string };

function configura(risposta: unknown, status = 200) {
  segreti.CF_ACCOUNT_ID = 'account-di-prova';
  segreti.CF_ANALYTICS_TOKEN = 'token-di-prova';
  const f = vi.fn(async () => new Response(JSON.stringify(risposta), { status }));
  vi.stubGlobal('fetch', f);
  return f;
}

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
  await caches.default.delete(chiaveCache(BASE));
});
afterEach(() => {
  delete segreti.CF_ACCOUNT_ID;
  delete segreti.CF_ANALYTICS_TOKEN;
  vi.unstubAllGlobals();
});

describe('Consumi rispetto ai limiti gratuiti', () => {
  it("Scritture KV del connettore: 850 su 1.000 è all'85%", () => {
    const v = vociDa(graphql({ kvScritte: 850 }))?.find((x) => x.chiave === 'kv_scritte');
    expect(v).toMatchObject({ uso: 850, limite: 1000, percentuale: 85 });
  });

  it('Secret mancanti: configurato false', async () => {
    const r = await chiama('/api/admin/consumi', { cookie: d });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ configurato: false });
  });

  it('Consumi letti: voci con uso, quota e percentuale, token mai nella risposta', async () => {
    const f = configura(graphql());
    const r = await chiama('/api/admin/consumi', { cookie: d });
    const testo = await r.text();
    expect(testo).not.toContain('token-di-prova');
    const b = JSON.parse(testo) as Consumi;
    if (!('voci' in b)) throw new Error('voci mancanti');
    const v = Object.fromEntries(b.voci.map((x) => [x.chiave, x]));
    expect(v.workers).toMatchObject({ uso: 1500, limite: 100_000, periodo: 'oggi', percentuale: 1.5 });
    expect(v.d1_lette).toMatchObject({ uso: 40_000, limite: 5_000_000 });
    expect(v.d1_spazio).toMatchObject({ uso: 3_000_000, unita: 'byte' });
    expect(v.r2_spazio?.uso).toBe(GB + 1000);
    expect(v.r2_classe_a).toMatchObject({ uso: 2050, limite: 1_000_000, periodo: 'mese' });
    expect(v.r2_classe_b).toMatchObject({ uso: 9000, limite: 10_000_000 });
    // spazio KV del connettore per assistenti AI (change connettore-mcp-direttivo)
    expect(v.kv_lette).toMatchObject({ uso: 3000, limite: 100_000, periodo: 'oggi' });
    expect(v.kv_scritte).toMatchObject({ uso: 40, limite: 1000, periodo: 'oggi' });
    expect(v.kv_cancellate).toMatchObject({ uso: 5, limite: 1000 });
    expect(v.kv_elenchi).toMatchObject({ uso: 2, limite: 1000 });
    expect(v.kv_spazio).toMatchObject({ uso: 21_000, limite: GB, unita: 'byte' });
    // la richiesta usa il token come Bearer
    const init = (f.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer token-di-prova');
  });

  it('riusa i consumi per 15 minuti invece di chiederli di nuovo', async () => {
    const f = configura(graphql());
    await chiama('/api/admin/consumi', { cookie: d });
    await chiama('/api/admin/consumi', { cookie: d });
    // con la Cache API attiva la seconda lettura non chiama Cloudflare
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('Cloudflare non risponde: errore leggibile', async () => {
    configura({ data: null, errors: [{ message: 'unknown field' }] });
    const b = await (await chiama('/api/admin/consumi', { cookie: d })).json<Consumi>();
    expect(b).toEqual({ configurato: true, errore: 'Cloudflare: unknown field' });
  });

  it('Token senza permessi: errore che lo dice', async () => {
    configura({}, 403);
    const b = await (await chiama('/api/admin/consumi', { cookie: d })).json<{ errore: string }>();
    expect(b.errore).toContain('Account Analytics Read');
  });

  it('Socio semplice: 403', async () => {
    const { cookie } = await creaSocio(d);
    const r = await chiama('/api/admin/consumi', { cookie });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
  });

  it('percentuale arrotondata a un decimale', () => {
    const v = vociDa(graphql({ righeLette: 4_500_000 }));
    expect(v?.find((x) => x.chiave === 'd1_lette')?.percentuale).toBe(90);
  });
});

async function inviaConRicevuta(): Promise<Response> {
  const fd = new FormData();
  for (const [k, v] of Object.entries(richiestaValida())) fd.set(k, String(v));
  fd.set('ricevuta', new File(['%PDF-1.4 prova'], 'ricevuta.pdf', { type: 'application/pdf' }));
  return exports.default.fetch(new Request(BASE + '/api/richiesta', { method: 'POST', body: fd }));
}

describe('Freno sui file in R2', () => {
  it('Ricevuta con freno attivo: richiesta registrata senza ricevuta', async () => {
    configura(graphql({ r2Byte: 9.5 * GB }));
    const r = await inviaConRicevuta();
    const b = await r.json<{ ok: boolean; ricevuta_caricata: boolean; errore?: string }>();
    expect(b.errore).toBeUndefined();
    expect(b).toMatchObject({ ok: true, ricevuta_caricata: false });
    const riga = await env.DB.prepare('SELECT ricevuta FROM richieste').first<{ ricevuta: string | null }>();
    expect(riga).toEqual({ ricevuta: null });
  });

  it('Foto con freno attivo: errore e nessun file salvato', async () => {
    configura(graphql({ classeA: 950_000 }));
    const r = await exports.default.fetch(
      new Request(BASE + '/api/admin/foto', {
        method: 'POST',
        headers: { cookie: d, 'content-type': 'image/png' },
        body: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      }),
    );
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({
      errore: 'Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita.',
    });
    expect((await env.FOTO.list({ prefix: 'foto/' })).objects).toHaveLength(0);
  });

  it('Consumi non disponibili: la ricevuta viene salvata come prima', async () => {
    const r = await inviaConRicevuta();
    expect(await r.json()).toMatchObject({ ok: true, ricevuta_caricata: true });
  });

  it('Cloudflare in errore: il freno resta spento', async () => {
    configura({ errors: [{ message: 'giù' }] });
    const r = await inviaConRicevuta();
    expect(await r.json()).toMatchObject({ ok: true, ricevuta_caricata: true });
  });
});
