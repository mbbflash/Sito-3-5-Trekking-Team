import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  anteprimaStorico,
  chiaveNome,
  idFoglio,
  importaStorico,
  leggiSchede,
  raggruppa,
  titoloBase,
} from '../../src/worker/storico-presenze';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Spec gestione-direttivo "Importazione dello storico delle presenze", "Abbinamento delle escursioni agli eventi",
// "Abbinamento dei nomi ai soci" (change storico-presenze). Solo dati inventati, Sheets API finta.
const segreti = env as unknown as Record<string, string | undefined>;
const LINK = 'https://docs.google.com/spreadsheets/d/FOGLIO-STORICO-DI-PROVA-1234/edit#gid=0';
const INTEST = ['Socio', '', 'Data', 'NomeEscursione', 'Ore', 'Km', 'Dislivello'];

async function chiaveDiProva(): Promise<string> {
  const k = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
  let s = '';
  for (const x of der) s += String.fromCharCode(x);
  return `-----BEGIN PRIVATE KEY-----\n${btoa(s)}\n-----END PRIVATE KEY-----\n`;
}

function foglioFinto(schede: Record<string, unknown[][]>) {
  const f = vi.fn(async (input: RequestInfo | URL) => {
    const url = decodeURIComponent(String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    if (url.includes('fields=sheets.properties.title'))
      return Response.json({ sheets: Object.keys(schede).map((title) => ({ properties: { title } })) });
    if (url.includes('values:batchGet')) {
      const ranges = new URL(String(input)).searchParams.getAll('ranges');
      return Response.json({
        valueRanges: ranges.map((r) => ({ values: schede[/^'(.+)'!/.exec(r)?.[1] ?? ''] ?? [] })),
      });
    }
    return new Response('?', { status: 404 });
  });
  return f as unknown as typeof fetch;
}

/** Socio con nome e cognome scelti, creato dal pannello. */
async function socio(direttivo: string, email: string, nome: string, cognome: string, attivo = 1) {
  const s = await creaSocio(direttivo, email, { cambia: false });
  await env.DB.prepare('UPDATE utenti SET nome = ?, cognome = ?, attivo = ? WHERE id = ?')
    .bind(nome, cognome, attivo, s.id)
    .run();
  return s.id;
}

const riga = (nome: string, data: string, titolo: string, km = 10, disl = 500) => [
  nome,
  nome,
  data,
  titolo,
  5,
  km,
  disl,
];

let direttivo = '';
let idDir = 0;
beforeEach(async () => {
  await svuota();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  direttivo = await creaDirettivo();
  idDir = (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0;
});
afterEach(() => {
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
});

describe('lettura del foglio', () => {
  it("ricava l'id dal link e la chiave del nome in qualunque ordine", () => {
    expect(idFoglio(LINK)).toBe('FOGLIO-STORICO-DI-PROVA-1234');
    expect(idFoglio('non è un link')).toBeNull();
    expect(chiaveNome('Rossi Mario')).toBe(chiaveNome('MARIO  rossi'));
    expect(chiaveNome("Gian-Luca D'Àngelo")).toBe(chiaveNome('dangelo gian luca'));
  });

  it('legge solo le schede con Socio, Data e NomeEscursione; date come numero del foglio o gg/mm/aaaa', () => {
    const { righe, scartate } = leggiSchede([
      [
        ['Socio', 'Nome', 'Escursioni'],
        ['Mario Rossi', 'Mario Rossi', 3],
      ],
      [
        INTEST,
        ['Mario Rossi', '', 45669, 'Monte Prova', 5, 10.5, 600],
        ['Anna Bianchi', '', '12/01/2025', 'Monte Prova', 5, '10,5', 600],
        ['', '', 'x', '', '', '', ''],
      ],
    ]);
    expect(righe).toEqual([
      { nome: 'Mario Rossi', data: '2025-01-12', titolo: 'Monte Prova', km: 10.5, dislivello: 600 },
      { nome: 'Anna Bianchi', data: '2025-01-12', titolo: 'Monte Prova', km: 10.5, dislivello: 600 },
    ]);
    expect(scartate).toBe(1);
  });

  it('unisce i giorni consecutivi della stessa uscita, sommando km e dislivello', () => {
    const r = (data: string, titolo: string, km: number, disl: number) => ({
      nome: 'X Y',
      data,
      titolo,
      km,
      dislivello: disl,
    });
    const g = raggruppa([
      r('2025-07-19', 'Alta Via dei Parchi (Day 1)', 10, 470),
      r('2025-07-20', 'Alta Via dei Parchi (Day 2)', 12, 480),
      r('2025-07-27', 'Lago Prova', 8, 300),
    ]);
    expect(g.map((x) => [x.data, x.giorni.length, x.titolo, x.km, x.dislivello])).toEqual([
      ['2025-07-19', 2, 'Alta Via dei Parchi', 22, 950],
      ['2025-07-27', 1, 'Lago Prova', 8, 300],
    ]);
    expect(titoloBase('Prado e Cusna (Day 2)')).toBe('Prado e Cusna');
  });

  it('non unisce giorni consecutivi con una sola parola in comune; legge 12.5 km e 1.200 m', () => {
    const r = (data: string, titolo: string) => ({ nome: 'X Y', data, titolo, km: 5, dislivello: 100 });
    const g = raggruppa([r('2025-08-02', 'Pania della Croce'), r('2025-08-03', 'Pania Secca')]);
    expect(g.map((x) => x.titolo)).toEqual(['Pania della Croce', 'Pania Secca']);
    const { righe } = leggiSchede([[INTEST, ['Mario Rossi', '', '12/01/2025', 'Monte Prova', 5, '12.5', '1.200']]]);
    expect(righe[0]).toMatchObject({ km: 12.5, dislivello: 1200 });
  });

  it('con un nome non abbinato non segna assenti e lascia l’evento da controllare', async () => {
    const mario = await socio(direttivo, 'm@esempio.it', 'Mario', 'Rossi');
    const paola = await socio(direttivo, 'p@esempio.it', 'Paola', 'Bianchi');
    const ev = await nuovoEvento({ titolo: 'Giro del Monte Prova', data: '2025-03-16', tipo: 'escursione' });
    for (const u of [mario, paola])
      await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev, u).run();
    // "P. Bianchi" non si abbina: potrebbe essere Paola, quindi non risulta assente
    const f = foglioFinto({
      DatiEscursioni2025: [
        INTEST,
        riga('Rossi Mario', '16/03/2025', 'Monte Prova'),
        riga('P. Bianchi', '16/03/2025', 'Monte Prova'),
      ],
    });
    const esito = await importaStorico(env, LINK, {}, idDir, f);
    expect(esito).toMatchObject({ salvate: 0, giaPresenti: 1, daControllare: 1 });
    expect(
      await env.DB.prepare('SELECT assente FROM iscrizioni WHERE utente_id = ?').bind(paola).first<number>('assente'),
    ).toBe(0);
    expect(
      await env.DB.prepare('SELECT presenze_controllate FROM eventi WHERE id = ?')
        .bind(ev)
        .first('presenze_controllate'),
    ).toBeNull();
  });
});

describe('anteprima e importazione', () => {
  it('negli eventi importati chi era iscritto sul sito ma non è nel foglio risulta assente, e le presenze sono a posto', async () => {
    const mario = await socio(direttivo, 'm@esempio.it', 'Mario', 'Rossi');
    const paola = await socio(direttivo, 'p@esempio.it', 'Paola', 'Bianchi');
    const ev = await nuovoEvento({ titolo: 'Giro del Monte Prova', data: '2025-03-16', tipo: 'escursione' });
    for (const u of [mario, paola])
      await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev, u).run();
    await env.DB.prepare(
      "INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'Ospite Prova', 'ospite@esempio.it')",
    )
      .bind(ev)
      .run();
    const f = foglioFinto({ DatiEscursioni2025: [INTEST, riga('Rossi Mario', '16/03/2025', 'Monte Prova')] });
    await importaStorico(env, LINK, {}, idDir, f);
    const righe = await env.DB.prepare(
      'SELECT utente_id, assente FROM iscrizioni WHERE utente_id IS NOT NULL ORDER BY utente_id',
    ).all();
    expect(righe.results).toEqual(
      [
        { utente_id: mario, assente: 0 },
        { utente_id: paola, assente: 1 },
      ].sort((x, y) => x.utente_id - y.utente_id),
    );
    // l'ospite non è nel foglio dei soci: la sua presenza non si tocca
    expect(
      await env.DB.prepare('SELECT assente FROM iscrizioni WHERE utente_id IS NULL').first<number>('assente'),
    ).toBe(0);
    const e = await env.DB.prepare(
      'SELECT presenze_controllate IS NOT NULL AS a_posto, presenze_da, promemoria_presenze IS NOT NULL AS avvisato FROM eventi WHERE id = ?',
    )
      .bind(ev)
      .first();
    expect(e).toEqual({ a_posto: 1, presenze_da: idDir, avvisato: 1 });
  });

  it("abbina eventi per data e titolo, segnala omonimi e nomi sconosciuti, e l'anteprima non scrive nulla", async () => {
    const mario = await socio(direttivo, 'm@esempio.it', 'Mario', 'Rossi');
    await socio(direttivo, 'l1@esempio.it', 'Luca', 'Verdi');
    await socio(direttivo, 'l2@esempio.it', 'Luca', 'Verdi');
    const ex = await socio(direttivo, 'ex@esempio.it', 'Elena', 'Neri', 0);
    const archivio = await nuovoEvento({ titolo: 'Giro del Monte Prova', data: '2025-03-16', tipo: 'escursione' });
    await nuovoEvento({ titolo: 'Monte Altro e Monte Lontano', data: '2025-09-05', tipo: 'escursione' });
    const f = foglioFinto({
      DatiEscursioni2025: [
        INTEST,
        riga('Rossi Mario', '16/03/2025', 'Monte Prova'),
        riga('Luca Verdi', '16/03/2025', 'Monte Prova'),
        riga('Ospite Sconosciuto', '16/03/2025', 'Monte Prova'),
        riga('Elena Neri', '16/03/2025', 'Monte Prova'),
        riga('Mario Rossi', '05/09/2025', 'Prado e Cusna (Day 1)', 7, 500),
        riga('Mario Rossi', '06/09/2025', 'Prado e Cusna (Day 2)', 7.5, 400),
      ],
    });
    const a = await anteprimaStorico(env, LINK, f);
    expect(a.escursioni).toMatchObject([
      { data: '2025-03-16', evento: { id: archivio }, partecipanti: 4, abbinati: 2 },
      // stesso giorno ma nessuna parola in comune: non si abbina, si segnala
      {
        data: '2025-09-05',
        giorni: 2,
        titolo: 'Prado e Cusna',
        km: 14.5,
        evento: null,
        diverso: 'Monte Altro e Monte Lontano',
        abbinati: 1,
      },
    ]);
    expect(a.nuoviEventi).toBe(1);
    expect(a.daScegliere.map((n) => [n.nome, n.candidati.length])).toEqual([
      ['Luca Verdi', 2],
      ['Ospite Sconosciuto', 0],
    ]);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni').first<number>('n')).toBe(0);

    // import con la scelta di un omonimo e l'ospite saltato
    const luca = a.daScegliere[0]?.candidati[1]?.id ?? 0;
    const scelte = { [a.daScegliere[0]?.chiave ?? '']: luca, [a.daScegliere[1]?.chiave ?? '']: null };
    const esito = await importaStorico(env, LINK, scelte, idDir, f);
    // l'escursione con l'ospite saltato resta da controllare nel registro presenze
    expect(esito).toEqual({ salvate: 4, giaPresenti: 0, nuoviEventi: 1, saltati: 1, daControllare: 1 });
    const controllati = await env.DB.prepare(
      'SELECT titolo, presenze_controllate IS NOT NULL AS a_posto FROM eventi ORDER BY data, titolo',
    ).all();
    expect(controllati.results).toEqual([
      { titolo: 'Giro del Monte Prova', a_posto: 0 },
      { titolo: 'Monte Altro e Monte Lontano', a_posto: 0 },
      { titolo: 'Prado e Cusna', a_posto: 1 },
    ]);
    const iscr = await env.DB.prepare(
      'SELECT e.data, e.titolo, i.utente_id, i.confermato FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id ORDER BY e.data, i.utente_id',
    ).all();
    expect(iscr.results).toEqual(
      [
        { data: '2025-03-16', titolo: 'Giro del Monte Prova', utente_id: mario, confermato: 1 },
        { data: '2025-03-16', titolo: 'Giro del Monte Prova', utente_id: luca, confermato: 1 },
        { data: '2025-03-16', titolo: 'Giro del Monte Prova', utente_id: ex, confermato: 1 },
        // due giorni, una presenza sola
        { data: '2025-09-05', titolo: 'Prado e Cusna', utente_id: mario, confermato: 1 },
      ].sort((x, y) => x.data.localeCompare(y.data) || x.utente_id - y.utente_id),
    );
    const nuovo = await env.DB.prepare(
      "SELECT km, dislivello, bozza FROM eventi WHERE titolo = 'Prado e Cusna'",
    ).first();
    expect(nuovo).toEqual({ km: 14.5, dislivello: 900, bozza: 0 });

    // registro con i soli numeri
    const voce = await env.DB.prepare(
      "SELECT oggetto, dettaglio FROM registro_direttivo WHERE azione = 'importazione'",
    ).first<{ dettaglio: string }>();
    expect(voce?.dettaglio).toBe(
      '4 presenze salvate, 0 già presenti, 1 eventi nuovi, 1 eventi completati con km e dislivello',
    );
    expect(voce?.dettaglio).not.toContain('Rossi');

    // import ripetuto: niente doppioni e nessun evento nuovo
    expect(await importaStorico(env, LINK, scelte, idDir, f)).toEqual({
      salvate: 0,
      giaPresenti: 4,
      nuoviEventi: 0,
      saltati: 1,
      daControllare: 1,
    });
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM eventi').first<number>('n')).toBe(3);
  });

  it('le presenze importate contano in "I miei eventi"', async () => {
    const s = await creaSocio(direttivo, 'storico@esempio.it');
    await env.DB.prepare("UPDATE utenti SET nome = 'Sara', cognome = 'Prova' WHERE id = ?").bind(s.id).run();
    const f = foglioFinto({
      DatiEscursioni2025: [
        INTEST,
        riga('Sara Prova', '12/01/2025', 'Lago Uno'),
        riga('Sara Prova', '16/02/2025', 'Lago Due'),
      ],
    });
    await importaStorico(env, LINK, {}, idDir, f);
    const mie = await (await chiama('/api/mie', { cookie: s.cookie })).json<{ fatta: number; km: number }[]>();
    expect(mie.filter((x) => x.fatta === 1)).toHaveLength(2);
  });

  it('completa km e dislivello degli eventi abbinati che non li hanno, senza toccare quelli già scritti', async () => {
    const s = await creaSocio(direttivo, 'km@esempio.it');
    await env.DB.prepare("UPDATE utenti SET nome = 'Sara', cognome = 'Prova' WHERE id = ?").bind(s.id).run();
    const vuoto = await nuovoEvento({ titolo: 'Il Lago Uno', data: '2025-01-12', tipo: 'escursione' });
    const pieno = await nuovoEvento({
      titolo: 'Lago Due',
      data: '2025-02-16',
      tipo: 'escursione',
      km: 7,
      dislivello: 300,
    });
    const f = foglioFinto({
      DatiEscursioni2025: [
        INTEST,
        riga('Sara Prova', '12/01/2025', 'Lago Uno', 9, 480.4),
        riga('Sara Prova', '16/02/2025', 'Lago Due', 11, 650),
      ],
    });
    await importaStorico(env, LINK, {}, idDir, f);
    const km = async (id: number) => env.DB.prepare('SELECT km, dislivello FROM eventi WHERE id = ?').bind(id).first();
    expect(await km(vuoto)).toEqual({ km: 9, dislivello: 480 });
    expect(await km(pieno)).toEqual({ km: 7, dislivello: 300 });
    const mie = await (await chiama('/api/mie', { cookie: s.cookie })).json<{ fatta: number; km: number }[]>();
    expect(mie.filter((x) => x.fatta === 1).reduce((t, x) => t + (x.km ?? 0), 0)).toBe(16);
  });

  it('riservato al direttivo; senza link risponde con un errore', async () => {
    const s = await creaSocio(direttivo, 'curioso@esempio.it');
    const r = await chiama('/api/admin/storico-presenze/anteprima', {
      method: 'POST',
      cookie: s.cookie,
      body: { link: LINK },
    });
    expect(r.status).toBe(403);
    const vuoto = await chiama('/api/admin/storico-presenze/anteprima', {
      method: 'POST',
      cookie: direttivo,
      body: {},
    });
    expect(vuoto.status).toBe(400);
  });
});
