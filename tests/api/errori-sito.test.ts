import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  avvisaErroriNuovi,
  pulisciErrori,
  registraErrore,
  RIGHE_AL_GIORNO,
  riepilogoSettimanale,
  SEGNALAZIONI_ORA,
} from '../../src/worker/errori';
import { destinatariAvvisi } from '../../src/worker/avvisi-tecnici';
import { RISPONDI_A_PREDEFINITO, svuotaCacheToken } from '../../src/worker/lib/email';
import { pulisciMessaggio, pulisciPagina } from '../../src/shared/errori';
import { accendiGmail, spegniGmail, type EmailLetta } from './google-finto';
import { BASE, chiama } from './helpers';
import { creaDirettivo, svuota } from './utenti';

// Scenari della change errori-e-riepilogo (spec piattaforma-sicurezza "Registro degli errori del sito",
// "Segnalazioni degli errori limitate", "Avviso degli errori nuovi", "Riepilogo settimanale"; gestione-direttivo
// "Interruttori del registro errori e del riepilogo"). Solo dati inventati.

const segreti = env as unknown as Record<string, string | undefined>;
let inviate: EmailLetta[] = [];

beforeEach(async () => {
  await svuota();
  await env.DB.exec('DELETE FROM errori_sito;');
  svuotaCacheToken();
  inviate = [];
});
afterEach(() => {
  spegniGmail();
  delete segreti.EMAIL_RIEPILOGO;
});

/** Accende il Gmail finto: le email partite finiscono in `inviate`. */
async function gmailFinto() {
  await accendiGmail((e) => inviate.push({ ...e, testo: `${e.testo}\n${e.html}` }));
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
    // change avvisi-errori-chiari: quando manca solo la rete non è un errore del sito
    await segnala({ messaggio: 'Serve la connessione a internet per questa operazione.', pagina: '/' });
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
    await gmailFinto();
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
    await gmailFinto();
    expect(await avvisaErroriNuovi(env, ora + 1000)).toBe(0);
    expect(inviate).toHaveLength(0);
  });

  // change limiti-moduli-pubblici
  it('dal browser solo tipo, pagina e conteggio: niente testo scritto da chi segnala', async () => {
    await registraErrore(env, 'browser', 'TypeError: leggi www.esempio.it', '/eventi/12');
    await registraErrore(env, 'browser', 'TypeError: altro www.esempio.it', '/eventi/13');
    await registraErrore(env, 'browser', 'Vai su www.esempio.it', '/vai-su-esempio');
    await registraErrore(env, 'server', 'Error: chiamata a https://api.esempio.it fallita', '/api/eventi/3');
    await gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(1);
    const testo = inviate[0]?.testo ?? '';
    expect(testo).toContain('Browser, /eventi: TypeError (2 volte)');
    expect(testo).toContain('Browser, altra pagina: errore non riconosciuto (1 volta)');
    expect(testo).toContain('Server, /api/eventi: Error: chiamata a https : // api. esempio. it fallita (1 volta)');
    expect(testo).not.toContain('www.esempio.it');
    expect(testo).not.toContain('vai-su-esempio');
  });

  // change avvisi-errori-chiari
  it('un errore del browser riconosciuto ha la spiegazione, mai il testo ricevuto', async () => {
    await registraErrore(env, 'browser', "TypeError: Cannot read properties of undefined (reading 'nome')", '/eventi');
    await registraErrore(env, 'browser', 'Scrivi a www.esempio.it is not a function', '/');
    await gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(1);
    const testo = inviate[0]?.testo ?? '';
    expect(testo).toContain('Browser, /eventi: TypeError, il codice cercava un dato che non c’era (1 volta)');
    expect(testo).toContain('Browser, home: il codice ha chiamato una funzione che non esiste (1 volta)');
    expect(testo).not.toContain('esempio.it');
    expect(testo).not.toContain('Cannot read');
  });

  it('un avviso per segnalazioni dal browser non ferma quello per un errore del server', async () => {
    await gmailFinto();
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
    await gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(0);
  });
});

describe('riepilogo settimanale', () => {
  // lunedì 14 dicembre 2026 alle 8:10 ora italiana (7:10 UTC)
  const lunedi = new Date('2026-12-14T07:10:00Z');

  it('Lunedì mattina: parte una sola email "Riepilogo settimanale del sito" nella giornata', async () => {
    await registraErrore(env, 'browser', 'x is not a function', '/eventi');
    await gmailFinto();
    expect(await riepilogoSettimanale(env, lunedi)).toBe(1);
    expect(inviate[0]?.oggetto).toContain('Riepilogo settimanale del sito');
    expect(await riepilogoSettimanale(env, new Date('2026-12-14T07:50:00Z'))).toBe(0);
    expect(inviate).toHaveLength(1);
  });

  it('negli altri giorni e prima delle 8 non parte nulla', async () => {
    await gmailFinto();
    expect(await riepilogoSettimanale(env, new Date('2026-12-14T06:10:00Z'))).toBe(0);
    expect(await riepilogoSettimanale(env, new Date('2026-12-15T07:10:00Z'))).toBe(0);
    expect(inviate).toHaveLength(0);
  });

  it('se il giro delle 8 salta parte con quello dopo, e due giri insieme mandano una sola email', async () => {
    await gmailFinto();
    const dopo = new Date('2026-12-14T09:10:00Z');
    const esiti = await Promise.all([riepilogoSettimanale(env, dopo), riepilogoSettimanale(env, dopo)]);
    expect(esiti.sort()).toEqual([0, 1]);
    expect(inviate).toHaveLength(1);
  });

  it('Riepilogo spento: il lunedì non parte, mentre l avviso degli errori continua', async () => {
    await spegni('riepilogo_settimanale');
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    await gmailFinto();
    expect(await riepilogoSettimanale(env, lunedi)).toBe(0);
    expect(await avvisaErroriNuovi(env)).toBe(1);
  });

  it('Destinatario: senza EMAIL_RIEPILOGO va alla casella dell associazione, altrimenti agli indirizzi indicati', async () => {
    expect(await destinatariAvvisi(env)).toEqual([RISPONDI_A_PREDEFINITO]);
    segreti.EMAIL_RIEPILOGO = 'presidente@esempio.it, segreteria@esempio.it';
    expect(await destinatariAvvisi(env)).toEqual(['presidente@esempio.it', 'segreteria@esempio.it']);
  });

  it('Destinatari dal pannello: errori e riepilogo vanno a quegli indirizzi e non a quelli del secret', async () => {
    segreti.EMAIL_RIEPILOGO = 'segreto@esempio.it';
    const cookie = await creaDirettivo();
    const r = await chiama('/api/admin/avvisi-tecnici', {
      method: 'PUT',
      cookie,
      body: {
        chiavi: [],
        destinatari: ['uno@esempio.it', 'due@esempio.it'],
        senzaScadenza: [],
        impostazioniSegrete: [],
      },
    });
    expect(r.status).toBe(200);
    await registraErrore(env, 'server', 'TypeError: boom', '/api/eventi');
    await gmailFinto();
    expect(await avvisaErroriNuovi(env)).toBe(2);
    expect(await riepilogoSettimanale(env, lunedi)).toBe(2);
    expect(inviate.map((e) => e.a)).toEqual(['uno@esempio.it', 'due@esempio.it', 'uno@esempio.it', 'due@esempio.it']);
  });
});
