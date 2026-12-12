import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { azzeraCacheBeta, improntaParola, ritornoSicuro } from '../../src/worker/lib/beta';
import { BASE } from './helpers';
import { svuota } from './utenti';

// Spec piattaforma-sicurezza, requisito "Protezione con password durante la beta" (change beta-parola-segreta).
// Valori di prova inventati, non quelli veri del Worker.
const PAROLA = 'sentiero di prova';
const segreti = env as unknown as Record<string, string | undefined>;

const apri = (percorso: string, cookie?: string): Promise<Response> =>
  exports.default.fetch(new Request(BASE + percorso, { headers: cookie ? { cookie } : {}, redirect: 'manual' }));

function invia(parola: string, opz: { ritorno?: string; origin?: string; ip?: string } = {}): Promise<Response> {
  const corpo = new URLSearchParams({ parola, ritorno: opz.ritorno ?? '/' });
  const headers: Record<string, string> = { 'content-type': 'application/x-www-form-urlencoded' };
  if (opz.origin) headers.origin = opz.origin;
  if (opz.ip) headers['cf-connecting-ip'] = opz.ip;
  return exports.default.fetch(
    new Request(BASE + '/accesso-beta', { method: 'POST', headers, body: corpo, redirect: 'manual' }),
  );
}

/** Cookie di sblocco dalla risposta, pronto per l'intestazione Cookie. */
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

describe('protezione del sito in prova con la parola segreta', () => {
  it('spenta senza secret: pagine e API rispondono come prima', async () => {
    expect((await apri('/')).status).toBe(200);
    expect((await apri('/api/eventi')).status).toBe(200);
  });

  it('senza sblocco le pagine mostrano "Vetta in costruzione", senza il sito', async () => {
    segreti.BETA_PAROLA = PAROLA;
    for (const p of ['/', '/area', '/uscite?x=1']) {
      const r = await apri(p);
      expect(r.status, p).toBe(401);
      expect(r.headers.get('www-authenticate'), p).toBeNull();
      expect(r.headers.get('x-robots-tag'), p).toBe('noindex');
      expect(r.headers.get('cache-control'), p).toBe('no-store');
      const html = await r.text();
      expect(html, p).toContain('Vetta in costruzione');
      expect(html, p).toContain('action="/accesso-beta"');
      expect(html, p).not.toContain('/assets/');
    }
    expect(await (await apri('/uscite?x=1')).text()).toContain('name="ritorno" value="/uscite?x=1"');
  });

  it('senza sblocco API, calendario e file rispondono 401 senza contenuti', async () => {
    segreti.BETA_PAROLA = PAROLA;
    const api = await apri('/api/eventi');
    expect(api.status).toBe(401);
    expect(((await api.json()) as { errore: string }).errore).toContain('parola segreta');
    for (const p of ['/calendario.ics', '/sw.js', '/api/me']) {
      const r = await apri(p);
      expect(r.status, p).toBe(401);
      expect(await r.text(), p).not.toContain('<html');
    }
  });

  it('parola sbagliata: pagina con l’errore, nessun cookie', async () => {
    segreti.BETA_PAROLA = PAROLA;
    const r = await invia('cima sbagliata');
    expect(r.status).toBe(401);
    expect(r.headers.get('set-cookie')).toBeNull();
    const html = await r.text();
    expect(html).toContain('Non è la parola giusta');
    expect(html).toContain('aria-invalid="true"');
  });

  it('parola giusta, anche con maiuscole e spazi: cookie firmato e ritorno alla pagina chiesta', async () => {
    segreti.BETA_PAROLA = PAROLA;
    const r = await invia('  Sentiero  di Prova ', { ritorno: '/uscite?x=1' });
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/uscite?x=1');
    const c = r.headers.get('set-cookie') ?? '';
    expect(c).toMatch(/^tq_beta=/);
    for (const attr of ['HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/', `Max-Age=${30 * 24 * 3600}`])
      expect(c).toContain(attr);

    const cookie = cookieDa(r);
    const pagina = await apri('/', cookie);
    expect(pagina.status).toBe(200);
    expect(pagina.headers.get('x-robots-tag')).toBe('noindex');
    expect(await pagina.text()).not.toContain('Vetta in costruzione');
    expect((await apri('/api/eventi', cookie)).status).toBe(200);
    // /sw.js nasce dal build e nei test non c'è: si prova un altro file statico
    expect((await apri('/img/logo.png', cookie)).status).toBe(200);
  });

  it('un cookie falso o manomesso non sblocca', async () => {
    segreti.BETA_PAROLA = PAROLA;
    const buono = cookieDa(await invia(PAROLA));
    expect((await apri('/', 'tq_beta=abc.def')).status).toBe(401);
    expect((await apri('/', buono.slice(0, -2) + 'xx')).status).toBe(401);
  });

  it('ritorno solo verso indirizzi del sito', async () => {
    segreti.BETA_PAROLA = PAROLA;
    for (const r of ['https://altro.example/', '//altro.example/', '/\\altro.example', 'uscite', '/accesso-beta'])
      expect(ritornoSicuro(r), r).toBe('/');
    expect(ritornoSicuro('/area/profilo')).toBe('/area/profilo');
    expect((await invia(PAROLA, { ritorno: '//altro.example/' })).headers.get('location')).toBe('/');
  });

  it('invio da un altro sito: 403 senza cookie', async () => {
    segreti.BETA_PAROLA = PAROLA;
    const r = await invia(PAROLA, { origin: 'https://altro.example' });
    expect(r.status).toBe(403);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect((await invia(PAROLA, { origin: BASE })).status).toBe(303);
  });

  it('cambiare la parola fa scadere gli sblocchi già dati', async () => {
    segreti.BETA_PAROLA = PAROLA;
    const vecchio = cookieDa(await invia(PAROLA));
    expect((await apri('/', vecchio)).status).toBe(200);
    segreti.BETA_PAROLA = 'altra parola di prova';
    expect((await apri('/', vecchio)).status).toBe(401);
  });

  it('dopo 30 parole sbagliate dallo stesso IP risponde 429 e non controlla più', async () => {
    segreti.BETA_PAROLA = PAROLA;
    for (let i = 0; i < 30; i++) expect((await invia('no', { ip: '198.51.100.7' })).status).toBe(401);
    const r = await invia(PAROLA, { ip: '198.51.100.7' });
    expect(r.status).toBe(429);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect(await r.text()).toContain('Troppi tentativi');
    // un altro IP entra normalmente
    expect((await invia(PAROLA, { ip: '198.51.100.8' })).status).toBe(303);
  });

  it('senza BETA_PAROLA vale la password della vecchia protezione', async () => {
    segreti.BETA_PASSWORD = 'vecchia password di prova';
    expect((await apri('/')).status).toBe(401);
    expect((await invia('Vecchia password di prova')).status).toBe(303);
  });

  it('manifest, immagini e caratteri restano liberi', async () => {
    segreti.BETA_PAROLA = PAROLA;
    expect((await apri('/manifest.webmanifest')).status).toBe(200);
    expect((await apri('/fonts/caratteri.css')).status).toBe(200);
    expect((await apri('/img/inesistente.png')).status).not.toBe(401);
  });

  it('serve i file statici senza rotta anche a protezione spenta', async () => {
    expect((await apri('/img/logo.png')).status).toBe(200);
  });
});

describe('interruttore e parola dalla scheda Sito del foglio soci', () => {
  it('OFF nel foglio apre il sito anche con il secret impostato', async () => {
    segreti.BETA_PAROLA = PAROLA;
    await imposta('beta_protezione', '0');
    expect((await apri('/')).status).toBe(200);
    expect((await apri('/api/eventi')).status).toBe(200);
  });

  it('ON nel foglio con la sua parola: vale quella, non il secret', async () => {
    segreti.BETA_PAROLA = PAROLA;
    await imposta('beta_protezione', '1');
    await imposta('beta_parola', await improntaParola('Rifugio del foglio'));
    expect((await apri('/')).status).toBe(401);
    expect((await invia(PAROLA)).status).toBe(401);
    const cookie = cookieDa(await invia('rifugio del foglio'));
    expect((await apri('/', cookie)).status).toBe(200);
  });

  it('ON nel foglio senza nessun secret accende la protezione', async () => {
    await imposta('beta_protezione', '1');
    await imposta('beta_parola', await improntaParola('rifugio'));
    expect((await apri('/')).status).toBe(401);
    expect((await invia('rifugio')).status).toBe(303);
  });
});
