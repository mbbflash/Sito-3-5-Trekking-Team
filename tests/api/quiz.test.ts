import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BASE } from './helpers';

// Spec quiz-serata e piattaforma-sicurezza "Dominio del quiz senza basic auth" (change quiz-annuale).
// Valori di prova inventati, non quelli veri del Worker.
const QUIZ = 'https://quiz.trequinti.test';
const PASSWORD = 'password-di-prova-della-serata';
const segreti = env as unknown as Record<string, string | undefined>;

function apri(
  indirizzo: string,
  opz: { method?: string; body?: unknown; cookie?: string; origin?: string; ip?: string; auth?: string } = {},
): Promise<Response> {
  const headers = new Headers();
  if (opz.body !== undefined) headers.set('content-type', 'application/json');
  if (opz.cookie) headers.set('cookie', opz.cookie);
  if (opz.origin) headers.set('origin', opz.origin);
  if (opz.auth) headers.set('authorization', opz.auth);
  headers.set('cf-connecting-ip', opz.ip ?? '203.0.113.7');
  return exports.default.fetch(
    new Request(indirizzo, {
      method: opz.method ?? 'GET',
      headers,
      body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
    }),
  );
}

const accedi = (password: string, ip?: string, base = QUIZ): Promise<Response> =>
  apri(base + '/api/quiz/accesso', { method: 'POST', body: { password }, ip });

/** Cookie tq_quiz=... della risposta, pronto per l'intestazione Cookie. */
function cookieDa(r: Response): string {
  const c = r.headers.get('set-cookie') ?? '';
  return c.split(';')[0] ?? '';
}

beforeEach(() => {
  segreti.QUIZ_PASSWORD = PASSWORD;
});

afterEach(() => {
  delete segreti.QUIZ_PASSWORD;
  delete segreti.BETA_UTENTE;
  delete segreti.BETA_PASSWORD;
});

describe('accesso con la password della serata', () => {
  it('prima visita: schermata di accesso e file del gioco chiusi', async () => {
    const r = await apri(QUIZ + '/');
    expect(r.status).toBe(200);
    const html = await r.text();
    expect(html).toContain('Password della serata');
    expect(html).not.toContain('quiz-file/quiz.js');
    expect(r.headers.get('content-security-policy')).toContain("script-src 'self' https://*.firebasedatabase.app");
    expect(r.headers.get('x-frame-options')).toBe('DENY');
    expect((await apri(QUIZ + '/quiz-file/quiz.js')).status).toBe(401);
  });

  it('password giusta: cookie firmato e pagina del quiz', async () => {
    const r = await accedi(PASSWORD);
    expect(r.status).toBe(200);
    const intestazione = r.headers.get('set-cookie') ?? '';
    expect(intestazione).toMatch(/^tq_quiz=[^;]+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400$/);
    const cookie = cookieDa(r);
    const pagina = await apri(QUIZ + '/', { cookie });
    const html = await pagina.text();
    expect(html).toContain('quiz-file/quiz.js');
    expect(html).not.toContain('Password della serata');
    const gioco = await apri(QUIZ + '/quiz-file/quiz.js', { cookie });
    expect(gioco.status).toBe(200);
    expect(await gioco.text()).toContain('getCleanParticipantUrl');
  });

  it('password sbagliata: 401 e nessun cookie', async () => {
    const r = await accedi('sbagliata');
    expect(r.status).toBe(401);
    expect(r.headers.get('set-cookie')).toBeNull();
    expect((await accedi('')).status).toBe(401);
  });

  it('password cambiata: i cookie già dati non valgono più', async () => {
    const cookie = cookieDa(await accedi(PASSWORD));
    segreti.QUIZ_PASSWORD = 'nuova-password-di-prova';
    expect(await (await apri(QUIZ + '/', { cookie })).text()).toContain('Password della serata');
    expect((await apri(QUIZ + '/quiz-file/quiz.js', { cookie })).status).toBe(401);
  });

  it('cookie contraffatto non vale', async () => {
    const cookie = 'tq_quiz=eyJxdWl6IjoxLCJzY2FkZSI6OTk5OTk5OTk5OTk5OX0.firma-finta';
    expect((await apri(QUIZ + '/quiz-file/quiz.js', { cookie })).status).toBe(401);
  });

  it('quiz non configurato: accesso 503', async () => {
    delete segreti.QUIZ_PASSWORD;
    expect((await accedi(PASSWORD)).status).toBe(503);
  });

  it('dopo 30 errori dallo stesso IP risponde 429, gli altri IP no', async () => {
    for (let i = 0; i < 30; i++) expect((await accedi('no', '198.51.100.9')).status).toBe(401);
    expect((await accedi(PASSWORD, '198.51.100.9')).status).toBe(429);
    expect((await accedi(PASSWORD, '198.51.100.10')).status).toBe(200);
  });

  it('richiesta da un altro sito: 403', async () => {
    const r = await apri(QUIZ + '/api/quiz/accesso', {
      method: 'POST',
      body: { password: PASSWORD },
      origin: 'https://esempio.it',
    });
    expect(r.status).toBe(403);
  });

  it('uscita: cancella il cookie', async () => {
    const r = await apri(QUIZ + '/api/quiz/uscita', { method: 'POST' });
    expect(r.headers.get('set-cookie')).toContain('tq_quiz=; Path=/');
  });
});

describe('indirizzo del quiz', () => {
  it('sul dominio del quiz le pagine e le API del sito rispondono 404', async () => {
    for (const p of ['/api/eventi', '/area', '/uscite', '/calendario.ics', '/api/quiz/altro']) {
      expect((await apri(QUIZ + p)).status, p).toBe(404);
    }
  });

  it('sugli altri indirizzi il quiz è su /quiz e il sito resta com’è', async () => {
    const r = await apri(BASE + '/quiz');
    expect(await r.text()).toContain('Password della serata');
    const cookie = cookieDa(await accedi(PASSWORD, undefined, BASE));
    expect(await (await apri(BASE + '/quiz', { cookie })).text()).toContain('quiz-file/quiz.js');
    expect((await apri(BASE + '/api/eventi')).status).toBe(200);
  });
});

describe('dominio del quiz senza basic auth', () => {
  it('con la protezione beta attiva il dominio del quiz mostra la sua schermata', async () => {
    segreti.BETA_UTENTE = 'prova-beta';
    segreti.BETA_PASSWORD = 'una-password-di-prova-lunga';
    const r = await apri(QUIZ + '/');
    expect(r.status).toBe(200);
    expect(r.headers.get('www-authenticate')).toBeNull();
    expect((await accedi(PASSWORD)).status).toBe(200);
  });

  it('con la protezione beta attiva /quiz sugli altri indirizzi chiede la basic auth', async () => {
    segreti.BETA_UTENTE = 'prova-beta';
    segreti.BETA_PASSWORD = 'una-password-di-prova-lunga';
    const r = await apri(BASE + '/quiz');
    expect(r.status).toBe(401);
    expect(r.headers.get('www-authenticate')).toMatch(/^Basic realm=/);
  });
});
