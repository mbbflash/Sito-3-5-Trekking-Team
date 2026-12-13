import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chiaveCacheGithub, datiGithubDa } from '../../src/worker/consumi-github';
import type { ConsumiGithub } from '../../src/shared/tipi';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Scenari dalla spec gestione-direttivo (Consumi di GitHub Actions), change consumi-github-actions.
// Il riepilogo di fatturazione di GitHub è simulato.

function riepilogo(minuti = 1500, spesa = 0) {
  return {
    timePeriod: { year: 2026, month: 12 },
    user: 'account-di-prova',
    usageItems: [
      { product: 'actions', sku: 'actions_linux', unitType: 'Minutes', grossQuantity: minuti - 100, netAmount: spesa },
      { product: 'actions', sku: 'actions_linux_arm', unitType: 'Minutes', grossQuantity: 100, netAmount: 0 },
      { product: 'actions', sku: 'actions_storage', unitType: 'GigabyteHours', grossQuantity: 12, netAmount: 0 },
      { product: 'packages', sku: 'packages_storage', unitType: 'GigabyteHours', grossQuantity: 3, netAmount: 0.5 },
    ],
  };
}

const segreti = env as unknown as { GH_BILLING_TOKEN?: string; GH_BILLING_UTENTE?: string };

function configura(risposta: unknown, status = 200) {
  segreti.GH_BILLING_TOKEN = 'token-di-prova';
  segreti.GH_BILLING_UTENTE = 'account-di-prova';
  const f = vi.fn(async () => new Response(JSON.stringify(risposta), { status }));
  vi.stubGlobal('fetch', f);
  return f;
}

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
  await caches.default.delete(chiaveCacheGithub(BASE));
});
afterEach(() => {
  delete segreti.GH_BILLING_TOKEN;
  delete segreti.GH_BILLING_UTENTE;
  vi.unstubAllGlobals();
});

describe('Consumi di GitHub Actions', () => {
  it('Secret GitHub mancanti: configurato false', async () => {
    const r = await chiama('/api/admin/consumi-github', { cookie: d });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ configurato: false });
  });

  it('Minuti letti: minuti e spesa del mese, token mai nella risposta', async () => {
    const f = configura(riepilogo(1500, 0));
    const r = await chiama('/api/admin/consumi-github', { cookie: d });
    const testo = await r.text();
    expect(testo).not.toContain('token-di-prova');
    const b = JSON.parse(testo) as ConsumiGithub;
    expect(b).toMatchObject({ configurato: true, minuti: 1500, spesa: 0 });
    expect('aggiornato' in b).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [URL, RequestInit];
    const u = new URL(String(url));
    expect(u.pathname).toBe('/users/account-di-prova/settings/billing/usage/summary');
    expect(u.searchParams.get('month')).toBe(String(new Date().getUTCMonth() + 1));
    const h = new Headers(init.headers);
    expect(h.get('authorization')).toBe('Bearer token-di-prova');
    expect(h.get('user-agent')).toBeTruthy();
  });

  it('riusa i dati per 15 minuti invece di chiederli di nuovo', async () => {
    const f = configura(riepilogo());
    await chiama('/api/admin/consumi-github', { cookie: d });
    await chiama('/api/admin/consumi-github', { cookie: d });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('Token scaduto: errore che lo dice', async () => {
    configura({ message: 'Bad credentials' }, 401);
    const b = await (await chiama('/api/admin/consumi-github', { cookie: d })).json<ConsumiGithub>();
    expect(b).toEqual({ configurato: true, errore: 'Token non valido, scaduto o senza il permesso Plan.' });
  });

  it('Socio semplice chiede i consumi GitHub: 403', async () => {
    const { cookie } = await creaSocio(d);
    const r = await chiama('/api/admin/consumi-github', { cookie });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
  });

  it('conta solo i minuti e la spesa di Actions', () => {
    expect(datiGithubDa(riepilogo(800, 1.2))).toEqual({ minuti: 800, spesa: 1.2 });
    expect(datiGithubDa({})).toEqual({ minuti: 0, spesa: 0 });
  });
});
