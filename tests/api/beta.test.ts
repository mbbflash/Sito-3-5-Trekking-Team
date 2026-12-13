import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { azzeraCacheBeta, ritornoSicuro } from '../../src/worker/lib/beta';
import { BASE } from './helpers';
import { svuota } from './utenti';

// Spec piattaforma-sicurezza, requisiti "Avviso sito in costruzione" e "Interruttore dell'avviso dal foglio soci"
// (change beta-avviso-costruzione). Il secret di prova accende solo l'avviso: è un valore inventato.
const segreti = env as unknown as Record<string, string | undefined>;
const ACCESO = 'valore di prova';

const apri = (percorso: string, cookie?: string): Promise<Response> =>
  exports.default.fetch(new Request(BASE + percorso, { headers: cookie ? { cookie } : {}, redirect: 'manual' }));

/** Pulsante OK della pagina: lo stesso modulo che manda il browser. */
function ok(opz: { ritorno?: string; origin?: string } = {}): Promise<Response> {
  const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
  if (opz.origin) headers.origin = opz.origin;
  return exports.default.fetch(
    new Request(BASE + '/accesso-beta', {
      method: 'POST',
      headers,
      body: new URLSearchParams({ ritorno: opz.ritorno ?? '/' }),
      redirect: 'manual',
    }),
  );
}

/** Cookie dalla risposta, pronto per l'intestazione Cookie. */
function cookieDa(r: Response): string {
  const m = /tq_beta=([^;]*)/.exec(r.headers.get('set-cookie') ?? '');
  expect(m?.[1]).toBeTruthy();
  return `tq_beta=${m?.[1] ?? ''}`;
}

async function imposta(chiave: string, valore: string): Promise<void> {
  await env.DB.prepare('INSERT OR REPLACE INTO impostazioni (chiave, valore) VALUES (?, ?)').bind(chiave, valore).run();
  azzeraCacheBeta();
}

beforeEach(async () => {
  await svuota();
  azzeraCacheBeta();
});
afterEach(() => {
  delete segreti.BETA_PAROLA;
  delete segreti.BETA_PASSWORD;
  azzeraCacheBeta();
});

describe('avviso "sito in costruzione" con il pulsante OK', () => {
  it('spento senza secret né foglio: pagine e API rispondono come prima', async () => {
    const r = await apri('/');
    expect(r.status).toBe(200);
    expect(await r.text()).not.toContain('Vetta in costruzione');
    expect((await apri('/api/eventi')).status).toBe(200);
  });

  it('prima visita: pagina "Vetta in costruzione" con OK e nessun campo per la parola', async () => {
    segreti.BETA_PAROLA = ACCESO;
    for (const p of ['/', '/area', '/uscite?x=1']) {
      const r = await apri(p);
      expect(r.status, p).toBe(200);
      expect(r.headers.get('x-robots-tag'), p).toBe('noindex');
      expect(r.headers.get('cache-control'), p).toBe('no-store');
      const html = await r.text();
      expect(html, p).toContain('Vetta in costruzione');
      expect(html, p).toContain('action="/accesso-beta"');
      expect(html, p).toContain('OK, entra');
      expect(html, p).not.toContain('name="parola"');
      expect(html, p).not.toContain('/assets/');
    }
    expect(await (await apri('/uscite?x=1')).text()).toContain('name="ritorno" value="/uscite?x=1"');
  });

  it('OK lascia il cookie e riporta alla pagina chiesta; dopo il sito si apre', async () => {
    segreti.BETA_PAROLA = ACCESO;
    const r = await ok({ ritorno: '/uscite?x=1' });
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/uscite?x=1');
    const c = r.headers.get('set-cookie') ?? '';
    expect(c).toMatch(/^tq_beta=/);
    for (const attr of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', `Max-Age=${30 * 24 * 3600}`])
      expect(c).toContain(attr);

    const pagina = await apri('/', cookieDa(r));
    expect(pagina.status).toBe(200);
    expect(pagina.headers.get('x-robots-tag')).toBe('noindex');
    expect(await pagina.text()).not.toContain('Vetta in costruzione');
  });

  it('il cookie della vecchia parola segreta vale come avviso già visto', async () => {
    segreti.BETA_PAROLA = ACCESO;
    const r = await apri('/', 'tq_beta=abc.def');
    expect(await r.text()).not.toContain('Vetta in costruzione');
  });

  it('API e file rispondono senza avviso, con noindex', async () => {
    segreti.BETA_PAROLA = ACCESO;
    const api = await apri('/api/eventi');
    expect(api.status).toBe(200);
    expect(api.headers.get('x-robots-tag')).toBe('noindex');
    expect((await apri('/api/me')).status).not.toBe(401);
    expect(await (await apri('/calendario.ics')).text()).not.toContain('Vetta in costruzione');
    expect((await apri('/img/logo.png')).status).toBe(200);
    expect((await apri('/manifest.webmanifest')).status).toBe(200);
    expect((await apri('/fonts/caratteri.css')).status).toBe(200);
  });

  it('ritorno solo verso indirizzi del sito', async () => {
    segreti.BETA_PAROLA = ACCESO;
    for (const r of ['https://altro.example/', '//altro.example/', '/\\altro.example', 'uscite', '/accesso-beta'])
      expect(ritornoSicuro(r), r).toBe('/');
    expect(ritornoSicuro('/area/profilo')).toBe('/area/profilo');
    expect((await ok({ ritorno: '//altro.example/' })).headers.get('location')).toBe('/');
  });

  it('OK da un altro sito: 403 senza cookie', async () => {
    segreti.BETA_PAROLA = ACCESO;
    const r = await ok({ origin: 'https://altro.example' });
    expect(r.status).toBe(403);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect((await ok({ origin: BASE })).status).toBe(303);
  });

  it('anche la vecchia BETA_PASSWORD accende l’avviso', async () => {
    segreti.BETA_PASSWORD = ACCESO;
    expect(await (await apri('/')).text()).toContain('Vetta in costruzione');
  });
});

describe('interruttore dalla scheda Sito del foglio soci', () => {
  it('OFF nel foglio: niente avviso anche con il secret impostato', async () => {
    segreti.BETA_PAROLA = ACCESO;
    await imposta('beta_protezione', '0');
    const r = await apri('/');
    expect(await r.text()).not.toContain('Vetta in costruzione');
    expect(r.headers.get('x-robots-tag')).toBeNull();
  });

  it('ON nel foglio senza nessun secret accende l’avviso', async () => {
    await imposta('beta_protezione', '1');
    expect(await (await apri('/')).text()).toContain('Vetta in costruzione');
    expect((await ok()).status).toBe(303);
  });
});
