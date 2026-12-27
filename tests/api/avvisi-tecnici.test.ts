import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { avvisaScadenze } from '../../src/worker/avvisi-tecnici';
import { RISPONDI_A_PREDEFINITO, svuotaCacheToken } from '../../src/worker/lib/email';
import { CHE_SCADONO, IMPOSTAZIONI, SENZA_SCADENZA, testiDiPartenza } from '../../src/app/chiavi-sito';
import {
  giorniA,
  inScadenza,
  MAX_NOME_CHIAVE,
  MAX_TESTO_CHIAVE,
  quandoScade,
  sembraValore,
  type StatoAvvisiTecnici,
} from '../../src/shared/avvisi-tecnici';
import { accendiGmail, spegniGmail, type EmailLetta } from './google-finto';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Scenari della change avvisi-chiavi-in-scadenza (spec gestione-direttivo e piattaforma-sicurezza). Solo dati inventati.

let inviate: EmailLetta[] = [];
let cookie = '';

beforeEach(async () => {
  await svuota();
  svuotaCacheToken();
  inviate = [];
  cookie = await creaDirettivo();
});
afterEach(spegniGmail);

const gmailFinto = (rispondi?: (e: EmailLetta) => Response | undefined) =>
  accendiGmail((e) => {
    const r = rispondi?.(e);
    if (!r) inviate.push(e);
    return r;
  });
const salva = (chiavi: unknown, destinatari: unknown = ['uno@esempio.it'], altri: object = {}) =>
  chiama('/api/admin/avvisi-tecnici', { method: 'PUT', cookie, body: { chiavi, destinatari, ...altri } });
const leggi = async () => (await chiama('/api/admin/avvisi-tecnici', { cookie })).json<StatoAvvisiTecnici>();
/** Le 8:00 in Italia (ora solare) del giorno dato. */
const alle8 = (giorno: string) => new Date(`${giorno}T07:00:00Z`);

describe('elenco delle chiavi e dei destinatari', () => {
  it('salva, ordina dalla scadenza più vicina e mostra la data nuova dopo un rinnovo', async () => {
    const r = await salva([
      { nome: 'CHIAVE_B', scade: '2031-03-10' },
      { nome: '  CHIAVE_A ', scade: '2031-01-10' },
    ]);
    expect(r.status).toBe(200);
    expect((await leggi()).chiavi).toEqual([
      { nome: 'CHIAVE_A', scade: '2031-01-10' },
      { nome: 'CHIAVE_B', scade: '2031-03-10' },
    ]);
    await salva([
      { nome: 'CHIAVE_A', scade: '2032-01-10' },
      { nome: 'CHIAVE_B', scade: '2031-03-10' },
    ]);
    expect((await leggi()).chiavi.map((k) => k.nome)).toEqual(['CHIAVE_B', 'CHIAVE_A']);
  });

  const testi = { serve: 'Mappe', dove: '', senza: '', rinnovo: 'https://esempio.it/passi' };

  it('Spiegazione cambiata: resta scritta, tagliata a 300 caratteri; chi non l ha cambiata non ne salva una', async () => {
    await salva([
      { nome: 'CHIAVE_A', scade: '2031-01-10', testi: { serve: ' Mappe ', rinnovo: testi.rinnovo, altro: 'no' } },
      { nome: 'CHIAVE_B', scade: '2031-01-11' },
      { nome: 'CHIAVE_C', scade: '2031-01-12', testi: { ...testi, dove: 'x '.repeat(300) } },
    ]);
    const { chiavi } = await leggi();
    expect(chiavi.slice(0, 2)).toEqual([
      { nome: 'CHIAVE_A', scade: '2031-01-10', testi },
      { nome: 'CHIAVE_B', scade: '2031-01-11' },
    ]);
    expect(chiavi[2]?.testi?.dove).toHaveLength(299);
  });

  it('Altri secret: voce nuova e voce di partenza tolta restano; una riga di prima vale senza i due elenchi', async () => {
    await salva([]);
    expect(await leggi()).not.toHaveProperty('fisse');
    const fisse = { voci: [{ nome: 'ALTRA_CHIAVE', testi }], tolte: ['SETUP_CODE'] };
    const impostazioni = { voci: [{ nome: 'FOGLIO_A, FOGLIO_B' }], tolte: [] };
    const r = await salva([], [], { fisse, impostazioni });
    expect(r.status).toBe(200);
    expect(await leggi()).toMatchObject({ fisse, impostazioni });
  });

  // valori inventati: solo la forma è quella delle chiavi vere, spezzata per non far scattare i controlli dei segreti
  const TOKEN = 'ghp_' + 'finto'.repeat(3);
  it.each([
    ['nella spiegazione', { nome: 'ALTRA', testi: { ...testi, serve: `Vale ${TOKEN}` } }, 'ALTRA'],
    ['nel nome', { nome: 'aB3'.repeat(9) }, 'Un nome'],
  ])('Token incollato per sbaglio %s: non salva e non lo ripete', async (_, voce, detto) => {
    const r = await salva([], [], { fisse: { voci: [voce], tolte: [] } });
    expect(r.status).toBe(400);
    const { errore } = await r.json<{ errore: string }>();
    expect(errore).toContain(detto);
    expect(errore).not.toMatch(/finto|aB3/);
    expect(await leggi()).not.toHaveProperty('fisse');
  });

  it.each([
    [{ voci: 'no', tolte: [] }, 'non validi'],
    [{ voci: [] }, 'non validi'],
    [null, 'non validi'],
    [{ voci: [{ nome: '' }], tolte: [] }, 'nome'],
    [{ voci: [{ nome: 'A' }, { nome: 'a' }], tolte: [] }, 'due volte'],
    [{ voci: Array.from({ length: 31 }, (_, i) => ({ nome: `K${i}` })), tolte: [] }, '30'],
  ])('elenco senza date %j rifiutato', async (fisse, detto) => {
    const r = await salva([], [], { fisse });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain(detto);
  });

  it.each([
    [[{ nome: 'CHIAVE_A', scade: '2031-02-30' }], ['uno@esempio.it'], 'CHIAVE_A'],
    [[{ nome: 'CHIAVE_A', scade: '' }], ['uno@esempio.it'], 'CHIAVE_A'],
    [[{ nome: ' ', scade: '2031-01-10' }], ['uno@esempio.it'], 'nome'],
    [[null], ['uno@esempio.it'], 'nome'],
    [
      [
        { nome: 'CHIAVE_A', scade: '2031-01-10' },
        { nome: 'chiave_a', scade: '2031-01-11' },
      ],
      ['uno@esempio.it'],
      'due volte',
    ],
    [[], ['uno@esempio.it', 'non-valido@'], 'non-valido@'],
    [[], Array.from({ length: 11 }, (_, i) => `n${i}@esempio.it`), '10'],
    [Array.from({ length: 31 }, (_, i) => ({ nome: `K${i}`, scade: '2031-01-10' })), [], '30'],
    ['no', [], 'non validi'],
  ])('rifiuta %j con %j senza cambiare quello salvato', async (chiavi, destinatari, detto) => {
    await salva([{ nome: 'PRIMA', scade: '2031-01-10' }], ['prima@esempio.it']);
    const r = await salva(chiavi, destinatari);
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain(detto);
    const d = await leggi();
    expect(d.chiavi).toEqual([{ nome: 'PRIMA', scade: '2031-01-10' }]);
    expect(d.destinatari).toEqual(['prima@esempio.it']);
  });

  it('un indirizzo ripetuto si salva una volta; senza indirizzi il pannello dice chi riceve', async () => {
    await salva([], ['Uno@esempio.it', 'uno@esempio.it', '']);
    expect((await leggi()).destinatari).toEqual(['uno@esempio.it']);
    await salva([], []);
    expect(await leggi()).toMatchObject({ destinatari: [], riserva: [RISPONDI_A_PREDEFINITO] });
  });

  it('Socio semplice: 403 in lettura e in scrittura', async () => {
    cookie = (await creaSocio(cookie)).cookie;
    for (const r of [await chiama('/api/admin/avvisi-tecnici', { cookie }), await salva([])]) {
      expect(r.status).toBe(403);
      expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
    }
  });
});

describe('avvisi prima della scadenza', () => {
  const chiave = (scade: string, nome = 'CHIAVE_FINTA') => ({ nome, scade });

  it('Un mese prima e una settimana prima: un avviso ciascuno a ogni destinatario, dalle 8', async () => {
    await salva([chiave('2031-02-09')], ['uno@esempio.it', 'due@esempio.it']);
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-01-09'))).toBe(0);
    expect(await avvisaScadenze(env, new Date('2031-01-10T06:59:00Z'))).toBe(0);
    expect(await avvisaScadenze(env, alle8('2031-01-10'))).toBe(2);
    expect(inviate.map((e) => e.a)).toEqual(['uno@esempio.it', 'due@esempio.it']);
    for (const parte of [inviate[0]?.testo, inviate[0]?.html]) {
      expect(parte).toContain('CHIAVE_FINTA: scade tra 30 giorni (09/02/2031)');
      expect(parte).toContain('#chiavi-che-scadono');
      expect(parte).toContain('https://trequintitrekking.it/area/direttivo/impostazioni');
    }
    expect(await avvisaScadenze(env, alle8('2031-01-11'))).toBe(0);
    expect(await avvisaScadenze(env, alle8('2031-02-01'))).toBe(0);
    expect(await avvisaScadenze(env, alle8('2031-02-02'))).toBe(2);
    expect(inviate[2]?.testo).toContain('scade tra 7 giorni');
    expect(await avvisaScadenze(env, alle8('2031-02-03'))).toBe(0);
    expect(await avvisaScadenze(env, alle8('2031-02-12'))).toBe(0);
  });

  it('Chiave scritta quando manca poco: solo l avviso dei 7 giorni', async () => {
    await salva([chiave('2031-02-09')]);
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-02-04'))).toBe(1);
    expect(await avvisaScadenze(env, alle8('2031-02-05'))).toBe(0);
  });

  it('Chiave rinnovata: i due avvisi ripartono per la data nuova', async () => {
    await salva([chiave('2031-02-09')]);
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-01-10'))).toBe(1);
    await salva([chiave('2032-02-09')]);
    expect(await avvisaScadenze(env, alle8('2031-02-02'))).toBe(0);
    expect(await avvisaScadenze(env, alle8('2032-01-10'))).toBe(1);
    // i segni della data vecchia non restano nel database
    const { results } = await env.DB.prepare(
      "SELECT chiave FROM impostazioni WHERE chiave LIKE 'scadenza_avviso:%'",
    ).all();
    expect(results).toEqual([{ chiave: 'scadenza_avviso:30|2032-02-09|CHIAVE_FINTA' }]);
  });

  it('salvare senza cambiare la data non fa ripartire un avviso già mandato', async () => {
    await salva([chiave('2031-02-09')]);
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-01-10'))).toBe(1);
    await salva([chiave('2031-02-09'), chiave('2033-01-01', 'ALTRA')]);
    expect(await avvisaScadenze(env, alle8('2031-01-11'))).toBe(0);
  });

  it('Due chiavi con la stessa scadenza: una sola email che le elenca, con il nome reso innocuo', async () => {
    await salva([chiave('2031-02-09', 'PRIMA'), chiave('2031-02-09', '<b>SECONDA</b>')]);
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-01-10'))).toBe(1);
    expect(inviate[0]?.html).toContain('PRIMA');
    expect(inviate[0]?.html).toContain('&lt;b&gt;SECONDA&lt;/b&gt;');
  });

  it('Due giri insieme: una sola email', async () => {
    await salva([chiave('2031-02-09')]);
    await gmailFinto();
    const ora = alle8('2031-01-10');
    const esiti = await Promise.all([avvisaScadenze(env, ora), avvisaScadenze(env, ora)]);
    expect(esiti.sort()).toEqual([0, 1]);
    expect(inviate).toHaveLength(1);
  });

  it('Giro saltato: l avviso parte con il primo giro utile', async () => {
    await salva([chiave('2031-02-09')]);
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-01-14'))).toBe(1);
    expect(inviate[0]?.testo).toContain('scade tra 26 giorni');
  });

  it('Posta ferma: si ferma alla prima email e il giro dopo riprova', async () => {
    await salva([chiave('2031-02-09')], ['uno@esempio.it', 'due@esempio.it']);
    let prove = 0;
    await gmailFinto(() => {
      prove++;
      return new Response('{}', { status: 503 });
    });
    expect(await avvisaScadenze(env, alle8('2031-01-10'))).toBe(0);
    expect(prove).toBe(1);
    spegniGmail();
    await gmailFinto();
    expect(await avvisaScadenze(env, new Date('2031-01-10T08:00:00Z'))).toBe(2);
  });

  it('un indirizzo rifiutato non fa ripetere l email agli altri', async () => {
    await salva([chiave('2031-02-09')], ['rotto@esempio.it', 'due@esempio.it']);
    await gmailFinto((e) => (e.a.includes('rotto') ? new Response('{}', { status: 400 }) : undefined));
    expect(await avvisaScadenze(env, alle8('2031-01-10'))).toBe(1);
    expect(await avvisaScadenze(env, alle8('2031-01-11'))).toBe(0);
  });

  it('Avvisi spenti: nessuna email, la chiave resta tra quelle in scadenza', async () => {
    await salva([chiave('2031-02-09')]);
    await chiama('/api/admin/impostazioni/funzioni', {
      method: 'PUT',
      cookie,
      body: { chiave: 'avvisi_scadenze', acceso: false },
    });
    await gmailFinto();
    expect(await avvisaScadenze(env, alle8('2031-02-02'))).toBe(0);
    expect(inScadenza({ chiavi: (await leggi()).chiavi, oggi: '2031-02-02' })).toBe(1);
  });
});

it('giorni alla scadenza, anche a cavallo del cambio dell ora, e come si dicono', () => {
  expect(giorniA('2031-04-05', '2031-03-25')).toBe(11);
  expect([30, 1, 0, -1, -3].map(quandoScade)).toEqual([
    'scade tra 30 giorni',
    'scade tra 1 giorno',
    'scade oggi',
    'scaduta da 1 giorno',
    'scaduta da 3 giorni',
  ]);
  const chiavi = ['2031-01-31', '2031-01-30', '2030-12-30'].map((scade) => ({ nome: scade, scade }));
  expect(inScadenza({ chiavi, oggi: '2030-12-31' })).toBe(2);
});

it('freno sui valori: riconosce le forme delle chiavi, lascia passare tutti i testi di partenza', () => {
  for (const valore of [
    'GOCSPX-' + 'finto',
    'AIza' + 'finto',
    '-----BEGIN PRIVATE KEY-----',
    '0123456789abcdef'.repeat(2),
    `https://esempio.it/d/${'aB3-'.repeat(8)}/edit`,
  ])
    expect(sembraValore(valore), valore).toBe(true);
  for (const { nome } of [...CHE_SCADONO, ...SENZA_SCADENZA, ...IMPOSTAZIONI]) {
    expect(nome.length).toBeLessThanOrEqual(MAX_NOME_CHIAVE);
    for (const t of [nome, ...Object.values(testiDiPartenza(nome) ?? { manca: 'x'.repeat(999) })]) {
      expect(sembraValore(t), t).toBe(false);
      expect(t.length).toBeLessThanOrEqual(MAX_TESTO_CHIAVE);
    }
  }
});
