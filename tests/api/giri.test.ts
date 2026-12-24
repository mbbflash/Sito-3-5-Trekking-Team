import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CRON_AVVISI, CRON_FOGLI, giroAvvisi, giroFogli } from '../../src/worker/giri';
import { tokenGoogle } from '../../src/worker/foglio';
import { svuota } from './utenti';

// Spec piattaforma-sicurezza "Giri orari separati" e "Log e tracce del Worker" (change giro-orario-leggero).
const segreti = env as unknown as Record<string, string | undefined>;

async function chiaveDiProva(): Promise<string> {
  const k = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
  return btoa(Array.from(der, (x) => String.fromCharCode(x)).join(''));
}

/** Google finto: dà il token, il foglio soci risponde errore, il resto va bene. */
function googleFinto() {
  const token: string[] = [];
  const altre: string[] = [];
  const f = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('https://oauth2.googleapis.com/token')) {
      token.push(String(init?.body));
      return Promise.resolve(Response.json({ access_token: `tok${token.length}` }));
    }
    altre.push(url);
    return Promise.resolve(url.includes('/SOCI') ? new Response('no', { status: 500 }) : Response.json({ sheets: [] }));
  });
  return { f: f as unknown as typeof fetch, token, altre };
}

const NOMI = ['GOOGLE_SA_EMAIL', 'GOOGLE_SA_KEY', 'FOGLIO_SOCI_ID', 'FOGLIO_SOCI_SCHEDA', 'FOGLIO_DIRETTIVO_ID'];

beforeEach(async () => {
  await svuota();
  await env.DB.prepare("DELETE FROM impostazioni WHERE chiave LIKE 'copia_fogli_%'").run();
});
afterEach(() => {
  for (const n of NOMI) Reflect.deleteProperty(segreti, n);
  vi.restoreAllMocks();
});

describe('Giri orari', () => {
  it('i cron sono quelli di wrangler.jsonc, dentro i 5 del piano gratuito', () => {
    const elenchi = [...env.TEST_WRANGLER.matchAll(/"triggers": \{ "crons": (\[[^\]]*\]) \}/g)].map(
      (m) => JSON.parse(m[1] ?? '[]') as string[],
    );
    expect(elenchi).toHaveLength(2);
    expect(elenchi[0]).toEqual(['30 3 * * *', CRON_AVVISI, CRON_FOGLI]);
    expect(elenchi.flat().length).toBeLessThanOrEqual(5);
  });

  it('un foglio soci rotto non ferma la copia per la vecchia app, con un solo accesso a Google', async () => {
    segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
    segreti.GOOGLE_SA_KEY = await chiaveDiProva();
    segreti.FOGLIO_SOCI_ID = 'SOCI';
    segreti.FOGLIO_SOCI_SCHEDA = 'Soci';
    segreti.FOGLIO_DIRETTIVO_ID = 'VECCHIA';
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const g = googleFinto();
    const passi = await giroFogli(env, g.f);
    expect(passi.map((p) => [p.passo, p.esito])).toEqual([
      ['soci', 'errore'],
      ['uscite', 'ok'],
      ['vecchia app', 'ok'],
      ['wrapped', 'ok'],
    ]);
    expect(g.altre.some((u) => u.includes('/VECCHIA/values:batchUpdate'))).toBe(true);
    expect(g.token).toHaveLength(1);
    expect(log).toHaveBeenCalledWith({ messaggio: 'Giro fogli', giro: 'fogli', passi });
  });

  it('il giro degli avvisi non tocca i fogli e scrive una riga sola con i passi', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const rete = vi.spyOn(globalThis, 'fetch');
    const passi = await giroAvvisi(env);
    expect(passi.every((p) => p.esito === 'ok')).toBe(true);
    expect(passi.map((p) => p.passo)).toContain('conferme e avvisi');
    expect(rete).not.toHaveBeenCalled();
    expect(log.mock.calls.filter(([r]) => (r as { giro?: string }).giro === 'avvisi')).toHaveLength(1);
  });

  it("l'accesso a Google vale 50 minuti e solo per gli stessi permessi", async () => {
    const cfg = { email: 'sa@example.iam.gserviceaccount.com', chiave: await chiaveDiProva() };
    const g = googleFinto();
    expect(await tokenGoogle(cfg, g.f)).toBe('tok1');
    expect(await tokenGoogle(cfg, g.f)).toBe('tok1');
    expect(await tokenGoogle(cfg, g.f, { scope: 'https://www.googleapis.com/auth/drive' })).toBe('tok2');
    const adesso = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(adesso + 51 * 60_000);
    expect(await tokenGoogle(cfg, g.f)).toBe('tok3');
  });
});
