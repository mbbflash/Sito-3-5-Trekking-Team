import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  avvisaErroriNuovi,
  destinatariRiepilogo,
  pulisciErrori,
  registraErrore,
  RIGHE_AL_GIORNO,
  riepilogoSettimanale,
  SEGNALAZIONI_ORA,
} from '../../src/worker/errori';
import { GMAIL_URL, svuotaCacheToken } from '../../src/worker/lib/email';
import { pulisciMessaggio, pulisciPagina } from '../../src/shared/errori';
import { BASE } from './helpers';
import { svuota } from './utenti';

// Scenari della change errori-e-riepilogo (spec piattaforma-sicurezza "Registro degli errori del sito",
// "Segnalazioni degli errori limitate", "Avviso degli errori nuovi", "Riepilogo settimanale"; gestione-direttivo
// "Interruttori del registro errori e del riepilogo"). Solo dati inventati.

const segreti = env as unknown as Record<string, string | undefined>;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
let inviate: { a: string; oggetto: string; testo: string }[] = [];
let chiavePrivata = '';

const da64 = (s: string): Uint8Array =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
const testo64 = (s: string): string => new TextDecoder().decode(da64(s));
const intestazione = (testa: string, nome: string): string =>
  (
    new RegExp(`^${nome}: (.*)$`, 'mi').exec(testa.replace(/\r\n[ \t]+/g, ' ').replace(/\?= =\?/g, '?==?'))?.[1] ?? ''
  ).replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b: string) => testo64(b));

beforeAll(async () => {
  const coppia = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  let b = '';
  for (const x of new Uint8Array((await crypto.subtle.exportKey('pkcs8', coppia.privateKey)) as ArrayBuffer))
    b += String.fromCharCode(x);
  chiavePrivata = `-----BEGIN PRIVATE KEY-----\n${btoa(b)}\n-----END PRIVATE KEY-----`;
});

beforeEach(async () => {
  await svuota();
  await env.DB.exec('DELETE FROM errori_sito;');
  svuotaCacheToken();
  inviate = [];
});
afterEach(() => {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GMAIL_SA_EMAIL;
  delete segreti.GMAIL_SA_KEY;
  delete segreti.EMAIL_RIEPILOGO;
  vi.unstubAllGlobals();
});

/** Accende il Gmail finto: le email partite finiscono in `inviate`. */
function gmailFinto() {
  segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
  segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GMAIL_SA_KEY = chiavePrivata;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (u === TOKEN_URL) return Response.json({ access_token: 'accesso', expires_in: 3600 });
      if (u !== GMAIL_URL) return new Response('non previsto', { status: 500 });
      const raw = testo64((JSON.parse(String(init?.body)) as { raw: string }).raw);
      const [testa = ''] = raw.split('\r\n\r\n');
      const testo = [...raw.matchAll(/Content-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+?)\r\n--/g)]
        .map((m) => testo64(m[1] ?? ''))
        .join('\n');
      inviate.push({ a: intestazione(testa, 'To'), oggetto: intestazione(testa, 'Subject'), testo });
      return Response.json({ id: 'email-finta' });
    }),
  );
}

const segnala = (body: unknown, ip = '198.51.100.9') =>
  exports.default.fetch(
    new Request(BASE + '/api/errori', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip },
      body: JSON.stringify(body),
    }),
  );

const righe = async () =>
  (
    await env.DB.prepare('SELECT origine, messaggio, pagina, volte FROM errori_sito ORDER BY messaggio').all<{
      origine: string;
      messaggio: string;
      pagina: string;
      volte: number;
    }>()
  ).results;

const spegni = (chiave: string) =>
  env.DB.prepare('INSERT OR REPLACE INTO impostazioni (chiave, valore) VALUES (?, ?)')
    .bind('funzione:' + chiave, '0')
    .run();

describe('registro degli errori del sito', () => {
  it('Errore nel browser: due volte lo stesso errore su /eventi fa una riga con 2 volte', async () => {
    for (let i = 0; i < 2; i++) {
      const r = await segnala({ messaggio: 'x is not a function', pagina: '/eventi?da=home#lista' });
      expect(r.status).toBe(204);
    }
    expect(await righe()).toEqual([
      { origine: 'browser', messaggio: 'x is not a function', pagina: '/eventi', volte: 2 },
    ]);
  });

  it('Dati personali nel messaggio: email e numeri lunghi diventano segnaposto', async () => {
    await segnala({ messaggio: 'Utente mario@esempio.it con telefono 3331234567 non trovato', pagina: '/area' });
    const [r] = await righe();
    expect(r?.messaggio).toBe('Utente <email> con telefono <numero> non trovato');
    expect(pulisciPagina('https://trequintitrekking.it/eventi/12?token=abc')).toBe('/eventi/12');
    expect(pulisciMessaggio('a'.repeat(500))).toHaveLength(300);
  });

  it('Errore del Worker: la riga ha origine server con messaggio e percorso', async () => {
    expect(await registraErrore(env, 'server', 'D1_ERROR: no such column', '/api/eventi')).toBe(true);
    expect(await righe()).toEqual([
      { origine: 'server', messaggio: 'D1_ERROR: no such column', pagina: '/api/eventi', volte: 1 },
    ]);
  });

  it('i rumori del browser e le segnalazioni vuote non si registrano', async () => {
    await segnala({ messaggio: 'ResizeObserver loop completed with undelivered notifications.', pagina: '/' });
    await segnala({ messaggio: 'Script error.', pagina: '/' });
    await segnala({ pagina: '/' });
    expect(await righe()).toEqual([]);
  });

  it('pulizia: le righe più vecchie di 90 giorni spariscono', async () => {
    await env.DB.prepare(
      "INSERT INTO errori_sito (giorno, origine, messaggio, pagina, volte, primo, ultimo) VALUES (date('now', '-91 days'), 'browser', 'vecchio', '/', 1, 0, 0), (date('now', '-10 days'), 'browser', 'recente', '/', 1, 0, 0)",
    ).run();
    expect(await pulisciErrori(env.DB)).toBe(1);
    expect((await righe()).map((r) => r.messaggio)).toEqual(['recente']);
  });
});

describe('segnalazioni degli errori limitate', () => {
  it('Troppe segnalazioni: la trentunesima riceve 204 e non viene registrata', async () => {
    for (let i = 0; i < SEGNALAZIONI_ORA; i++) await segnala({ messaggio: 'errore ripetuto', pagina: '/' });
    const r = await segnala({ messaggio: 'errore ripetuto', pagina: '/' });
    expect(r.status).toBe(204);
    expect((await righe())[0]?.volte).toBe(SEGNALAZIONI_ORA);
    // un altro indirizzo passa ancora
    await segnala({ messaggio: 'errore ripetuto', pagina: '/' }, '198.51.100.10');
    expect((await righe())[0]?.volte).toBe(SEGNALAZIONI_ORA + 1);
  });

  it('tetto giornaliero: oltre 300 righe nuove al giorno, gli errori nuovi non si registrano', async () => {
    const giorno = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    const valori = Array.from({ length: 300 }, (_, i) => `('${giorno}', 'browser', 'e${i}', '/', 1, 0, 0)`).join(',');
    await env.DB.prepare(
      `INSERT INTO errori_sito (giorno, origine, messaggio, pagina, volte, primo, ultimo) VALUES ${valori}`,
    ).run();
    expect(await registraErrore(env, 'browser', 'errore nuovo', '/')).toBe(false);
    expect(await registraErrore(env, 'browser', 'e1', '/')).toBe(true);
  });

  it('Interruttore spento: 204 e registro com era', async () => {
    await spegni('errori_sito');
    const r = await segnala({ messaggio: 'x is not a function', pagina: '/' });
    expect(r.status).toBe(204);
    expect(await righe()).toEqual([]);
  });
});

describe('avviso degli errori nuovi', () => {
  it('Errore mai visto: parte un email "Errori nuovi sul sito", poi non più per 6 ore', async () => {
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(1);
    expect(inviate).toHaveLength(1);
    expect(inviate[0]?.oggetto).toContain('Errori nuovi sul sito');
    expect(inviate[0]?.a).toContain('trequintitrekking@gmail.com');
    await registraErrore(env, 'server', 'TypeError: altro', '/api/eventi');
    expect(await avvisaErroriNuovi(env)).toBe(0);
  });

  it('Errore già noto: se si ripete un errore di tre giorni fa non parte nessun avviso', async () => {
    const ora = Date.now();
    const treGiorni = ora - 3 * 864e5;
    await env.DB.prepare(
      "INSERT INTO errori_sito (giorno, origine, messaggio, pagina, volte, primo, ultimo) VALUES (date('now', '-3 days'), 'server', 'TypeError: boom', '/api/eventi', 1, ?, ?)",
    )
      .bind(treGiorni, treGiorni)
      .run();
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    gmailFinto();
    expect(await avvisaErroriNuovi(env, ora + 1000)).toBe(0);
    expect(inviate).toHaveLength(0);
  });

  // change limiti-moduli-pubblici
  it('dal browser solo tipo, pagina e conteggio: niente testo scritto da chi segnala', async () => {
    await registraErrore(env, 'browser', 'TypeError: leggi www.esempio.it', '/eventi/12');
    await registraErrore(env, 'browser', 'TypeError: altro www.esempio.it', '/eventi/13');
    await registraErrore(env, 'browser', 'Vai su www.esempio.it', '/vai-su-esempio');
    await registraErrore(env, 'server', 'Error: chiamata a https://api.esempio.it fallita', '/api/eventi/3');
    gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(1);
    const testo = inviate[0]?.testo ?? '';
    expect(testo).toContain('Browser, /eventi: TypeError (2 volte)');
    expect(testo).toContain('Browser, altra pagina: errore (1 volta)');
    expect(testo).toContain('Server, /api/eventi: Error: chiamata a https : // api. esempio. it fallita (1 volta)');
    expect(testo).not.toContain('www.esempio.it');
    expect(testo).not.toContain('vai-su-esempio');
  });

  it('un avviso per segnalazioni dal browser non ferma quello per un errore del server', async () => {
    gmailFinto();
    await registraErrore(env, 'browser', 'finto', '/');
    expect(await avvisaErroriNuovi(env)).toBe(1);
    await registraErrore(env, 'browser', 'finto due', '/');
    expect(await avvisaErroriNuovi(env)).toBe(0);
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    expect(await avvisaErroriNuovi(env)).toBe(1);
    expect(inviate[1]?.testo).toContain('TypeError: boom');
  });

  it('il tetto giornaliero delle righe nuove è separato per browser e server', async () => {
    await env.DB.prepare(
      `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < ?1)
       INSERT INTO errori_sito (giorno, origine, messaggio, pagina, volte, primo, ultimo)
       SELECT ?2, 'browser', 'finto ' || i, '/', 1, 1, 1 FROM n`,
    )
      .bind(RIGHE_AL_GIORNO, new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }))
      .run();
    expect(await registraErrore(env, 'browser', 'uno in più', '/')).toBe(false);
    expect(await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi')).toBe(true);
  });

  it('con il registro spento non parte nessun avviso', async () => {
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    await spegni('errori_sito');
    gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(0);
  });
});

describe('riepilogo settimanale', () => {
  // lunedì 14 dicembre 2026 alle 8:10 ora italiana (7:10 UTC)
  const lunedi = new Date('2026-12-14T07:10:00Z');

  it('Lunedì mattina: parte una sola email "Riepilogo settimanale del sito" nella giornata', async () => {
    await registraErrore(env, 'browser', 'x is not a function', '/eventi');
    gmailFinto();
    expect(await riepilogoSettimanale(env, lunedi)).toBe(1);
    expect(inviate[0]?.oggetto).toContain('Riepilogo settimanale del sito');
    expect(await riepilogoSettimanale(env, new Date('2026-12-14T07:50:00Z'))).toBe(0);
    expect(inviate).toHaveLength(1);
  });

  it('negli altri giorni e prima delle 8 non parte nulla', async () => {
    gmailFinto();
    expect(await riepilogoSettimanale(env, new Date('2026-12-14T06:10:00Z'))).toBe(0);
    expect(await riepilogoSettimanale(env, new Date('2026-12-15T07:10:00Z'))).toBe(0);
    expect(inviate).toHaveLength(0);
  });

  it('se il giro delle 8 salta parte con quello dopo, e due giri insieme mandano una sola email', async () => {
    gmailFinto();
    const dopo = new Date('2026-12-14T09:10:00Z');
    const esiti = await Promise.all([riepilogoSettimanale(env, dopo), riepilogoSettimanale(env, dopo)]);
    expect(esiti.sort()).toEqual([0, 1]);
    expect(inviate).toHaveLength(1);
  });

  it('Riepilogo spento: il lunedì non parte, mentre l avviso degli errori continua', async () => {
    await spegni('riepilogo_settimanale');
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    gmailFinto();
    expect(await riepilogoSettimanale(env, lunedi)).toBe(0);
    expect(await avvisaErroriNuovi(env)).toBe(1);
  });

  it('Destinatario: senza EMAIL_RIEPILOGO va alla casella dell associazione, altrimenti agli indirizzi indicati', () => {
    expect(destinatariRiepilogo(env)).toEqual(['trequintitrekking@gmail.com']);
    segreti.EMAIL_RIEPILOGO = 'presidente@esempio.it, segreteria@esempio.it';
    expect(destinatariRiepilogo(env)).toEqual(['presidente@esempio.it', 'segreteria@esempio.it']);
  });
});
