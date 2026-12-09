import { env, exports } from 'cloudflare:workers';
import { afterEach, describe, expect, it } from 'vitest';
import { BASE } from './helpers';

// Spec piattaforma-sicurezza, requisito "Protezione con password durante la beta" (change beta-protetta).
// Valori di prova inventati, non quelli veri del Worker.
const UTENTE = 'prova-beta';
const PASSWORD = 'una-password-di-prova-lunga';
const segreti = env as unknown as Record<string, string | undefined>;

const basic = (u: string, p: string): string => 'Basic ' + btoa(`${u}:${p}`);
const apri = (percorso: string, auth?: string): Promise<Response> =>
  exports.default.fetch(new Request(BASE + percorso, { headers: auth ? { authorization: auth } : {} }));

function accendi(): void {
  segreti.BETA_UTENTE = UTENTE;
  segreti.BETA_PASSWORD = PASSWORD;
}

afterEach(() => {
  delete segreti.BETA_UTENTE;
  delete segreti.BETA_PASSWORD;
});

describe('protezione con password durante la beta', () => {
  it('spenta senza secret: pagine e API rispondono come prima', async () => {
    expect((await apri('/')).status).toBe(200);
    expect((await apri('/api/eventi')).status).toBe(200);
  });

  it('senza credenziali risponde 401 con WWW-Authenticate, anche su API e calendario', async () => {
    accendi();
    for (const p of ['/', '/nuovo/', '/api/eventi', '/calendario.ics', '/sw.js']) {
      const r = await apri(p);
      expect(r.status, p).toBe(401);
      expect(r.headers.get('www-authenticate'), p).toMatch(/^Basic realm=/);
      expect(await r.text(), p).not.toContain('<html');
    }
  });

  it('con credenziali sbagliate risponde 401', async () => {
    accendi();
    expect((await apri('/', basic(UTENTE, 'sbagliata'))).status).toBe(401);
    expect((await apri('/', basic('altro', PASSWORD))).status).toBe(401);
    expect(await apri('/', 'Basic non-base64!')).toHaveProperty('status', 401);
    expect((await apri('/', 'Bearer x')).status).toBe(401);
  });

  it('con credenziali giuste prosegue e chiede di non indicizzare', async () => {
    accendi();
    const r = await apri('/', basic(UTENTE, PASSWORD));
    expect(r.status).toBe(200);
    expect(r.headers.get('x-robots-tag')).toBe('noindex');
    expect((await apri('/api/eventi', basic(UTENTE, PASSWORD))).status).toBe(200);
    // /sw.js nasce dal build (vite-plugin-pwa) e nei test non c'è: si prova un altro file statico
    expect((await apri('/img/logo.png', basic(UTENTE, PASSWORD))).status).toBe(200);
  });

  it('manifest, immagini e caratteri restano liberi', async () => {
    accendi();
    expect((await apri('/manifest.webmanifest')).status).toBe(200);
    expect((await apri('/fonts/caratteri.css')).status).toBe(200);
    expect((await apri('/img/inesistente.png')).status).not.toBe(401);
  });

  it('serve i file statici senza rotta anche a protezione spenta', async () => {
    expect((await apri('/img/logo.png')).status).toBe(200);
  });
});
