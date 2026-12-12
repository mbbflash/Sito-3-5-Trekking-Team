import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { improntaParola } from '../../src/worker/lib/beta';
import { colonne, leggiImpostazioniSito, leggiRighe, lettera, sincronizzaSoci } from '../../src/worker/soci-foglio';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Spec sincronizzazione-soci (change sincronizzazione-soci). Dati inventati, Sheets API finta.
const segreti = env as unknown as Record<string, string | undefined>;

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

/** Foglio finto in memoria: lettura dei valori, aggiunta in fondo e scrittura di una cella. */
function foglioFinto(valori: string[][]) {
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = decodeURIComponent(String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    if (url.includes(':append')) {
      const corpo = JSON.parse(String(init?.body)) as { values: string[][] };
      valori.push(...corpo.values.map((r) => r.map((x) => x.replace(/^'/, ''))));
      return Response.json({});
    }
    if (init?.method === 'PUT') {
      const m = /!([A-Z]+)(\d+)\?/.exec(url);
      const corpo = JSON.parse(String(init.body)) as { values: string[][] };
      const col = (m?.[1] ?? 'A').charCodeAt(0) - 65;
      const riga = valori[Number(m?.[2]) - 1] ?? [];
      riga[col] = (corpo.values[0]?.[0] ?? '').replace(/^'/, '');
      return Response.json({});
    }
    if (url.includes('/values/')) return Response.json({ values: valori });
    return new Response('?', { status: 404 });
  });
  return f as unknown as typeof fetch;
}

const INTESTAZIONE = ['Cognome', 'Nome', 'E-mail', 'Cellulare', 'Codice fiscale', 'Tipo tessera', 'Ultimo anno pagato'];

beforeEach(async () => {
  await svuota();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLIO_SOCI_ID = 'FOGLIO';
  segreti.FOGLIO_SOCI_SCHEDA = 'Soci';
});
afterEach(() => {
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  delete segreti.FOGLIO_SOCI_ID;
  delete segreti.FOGLIO_SOCI_SCHEDA;
});

const utente = (email: string) =>
  env.DB.prepare('SELECT * FROM utenti WHERE email = ?').bind(email).first<{
    id: number;
    nome: string;
    telefono: string | null;
    tessera: string;
    quota_anno: number;
    attivo: number;
  }>();

describe('lettura del foglio soci', () => {
  it('riconosce le colonne dal titolo, senza badare a maiuscole e accenti', () => {
    expect(colonne(INTESTAZIONE)).toEqual({ cognome: 0, nome: 1, email: 2, telefono: 3, tessera: 5, quota: 6 });
    expect(colonne(['NOME ', 'Cognome', 'Indirizzo email']).email).toBe(2);
  });

  it('scarta righe senza email valida o senza cognome, ignora le vuote, non legge altre colonne', () => {
    const { soci, scartate } = leggiRighe([
      INTESTAZIONE,
      ['Rossi', 'Mario', 'Mario@Esempio.it', "'333 1", 'RSSMRA00A00A000A', 'Sostenitore', '2026'],
      ['', '', '', '', '', '', ''],
      ['Bianchi', 'Anna', 'non-email', '', '', '', ''],
      ['', 'Luca', 'luca@esempio.it', '', '', '', ''],
      ['Rossi', 'Mario', 'mario@esempio.it', '', '', '', ''],
    ]);
    expect(soci).toEqual([
      {
        riga: 2,
        email: 'mario@esempio.it',
        nome: 'Mario',
        cognome: 'Rossi',
        telefono: '333 1',
        tessera: 'sostenitore',
        quota: 2026,
      },
    ]);
    expect(scartate.map((s) => s.riga)).toEqual([4, 5]);
    expect(JSON.stringify(soci)).not.toContain('RSSMRA');
  });

  it('rinnovo sulla stessa email: vale la riga più recente; email condivisa da due persone: segnalata', () => {
    const { soci, scartate } = leggiRighe([
      INTESTAZIONE,
      ['Rossi', 'Mario', 'mario@esempio.it', '333', '', 'Partecipante', '2024'],
      ['Verdi', 'Anna', 'famiglia@esempio.it', '', '', 'Partecipante', '2025'],
      ['ROSSI', 'MARIO', 'MARIO@esempio.it', '444', '', 'Sostenitore', '2026'],
      ['Verdi', 'Luca', 'famiglia@esempio.it', '', '', 'Partecipante', '2025'],
    ]);
    expect(soci.map((x) => [x.email, x.riga, x.quota, x.telefono, x.tessera])).toEqual([
      ['mario@esempio.it', 4, 2026, '444', 'sostenitore'],
      ['famiglia@esempio.it', 3, 2025, null, 'partecipante'],
    ]);
    expect(scartate).toEqual([{ riga: 5, motivo: "email già usata da un'altra persona in una riga precedente" }]);
  });

  it('lettere delle colonne', () => {
    expect([lettera(0), lettera(25), lettera(26), lettera(27)]).toEqual(['A', 'Z', 'AA', 'AB']);
  });
});

describe('sincronizzazione', () => {
  it('senza secret non fa nulla', async () => {
    delete segreti.FOGLIO_SOCI_ID;
    expect(await sincronizzaSoci(env, foglioFinto([]))).toBeNull();
  });

  it('crea i soci nuovi senza password utilizzabile e aggiorna quelli cambiati', async () => {
    const valori = [INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it', '333', '', 'Partecipante', '2025']];
    const r = await sincronizzaSoci(env, foglioFinto(valori));
    expect(r).toMatchObject({ letti: 1, creati: 1, aggiornati: 0, disattivati: 0 });
    const u = await utente('mario@esempio.it');
    expect(u).toMatchObject({ nome: 'Mario', telefono: '333', tessera: 'partecipante', quota_anno: 2025, attivo: 1 });
    const login = await chiama('/api/login', { method: 'POST', body: { email: 'mario@esempio.it', password: '' } });
    expect(login.status).not.toBe(200);

    (valori[1] as string[])[6] = '2026';
    const r2 = await sincronizzaSoci(env, foglioFinto(valori));
    expect(r2).toMatchObject({ creati: 0, aggiornati: 1 });
    expect((await utente('mario@esempio.it'))?.quota_anno).toBe(2026);
  });

  it('disattiva chi sparisce dal foglio, mai il direttivo, e lo riattiva se torna', async () => {
    await creaDirettivo('presidente@esempio.it');
    const valori = [
      INTESTAZIONE,
      ['Rossi', 'Mario', 'mario@esempio.it', '', '', '', ''],
      ['Verdi', 'Ugo', 'ugo@esempio.it'],
    ];
    await sincronizzaSoci(env, foglioFinto(valori));
    valori.pop();
    const r = await sincronizzaSoci(env, foglioFinto(valori));
    expect(r?.disattivati).toBe(1);
    expect((await utente('ugo@esempio.it'))?.attivo).toBe(0);
    expect((await utente('presidente@esempio.it'))?.attivo).toBe(1);
    valori.push(['Verdi', 'Ugo', 'ugo@esempio.it']);
    await sincronizzaSoci(env, foglioFinto(valori));
    expect((await utente('ugo@esempio.it'))?.attivo).toBe(1);
  });

  it('foglio senza soci validi: niente disattivato, errore nel riepilogo', async () => {
    await sincronizzaSoci(env, foglioFinto([INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it']]));
    const r = await sincronizzaSoci(env, foglioFinto([INTESTAZIONE]));
    expect(r?.errore).toMatch(/nessun socio valido/);
    expect((await utente('mario@esempio.it'))?.attivo).toBe(1);
  });

  it('colonne obbligatorie mancanti: si ferma e lo dice', async () => {
    const r = await sincronizzaSoci(
      env,
      foglioFinto([
        ['Nome', 'Telefono'],
        ['Mario', '1'],
      ]),
    );
    expect(r?.errore).toMatch(/mancano le colonne: cognome, email/);
  });
});

describe('modifiche dal sito al foglio', () => {
  it('il socio creato dal direttivo finisce nel foglio e non viene disattivato prima', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    await creaSocio(dir, 'nuovo@esempio.it', { cambia: false });
    const valori = [INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it']];
    const r = await sincronizzaSoci(env, foglioFinto(valori));
    expect(r).toMatchObject({ scritti: 1, disattivati: 0 });
    expect(valori.some((riga) => riga.includes('nuovo@esempio.it'))).toBe(true);
    expect((await utente('nuovo@esempio.it'))?.attivo).toBe(1);
  });

  it('il telefono cambiato dal Profilo aspetta il direttivo; approvato va nel foglio, rifiutato no', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const valori = [INTESTAZIONE, ['Socio', 'Mario', 'socio@esempio.it', '333']];
    const s = await creaSocio(dir, 'socio@esempio.it');
    await sincronizzaSoci(env, foglioFinto(valori));

    const p = await chiama('/api/profilo', { method: 'POST', cookie: s.cookie, body: { telefono: '444' } });
    expect(await p.json()).toEqual({ ok: true, in_attesa: true });
    expect((await utente('socio@esempio.it'))?.telefono).toBe('333');
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(valori[1]?.[3]).toBe('333');

    const elenco = await (
      await chiama('/api/admin/foglio-soci', { cookie: dir })
    ).json<{
      modifiche: { id: number; campo: string; valore: string }[];
    }>();
    const m = elenco.modifiche.find((x) => x.campo === 'telefono');
    expect(m?.valore).toBe('444');
    const ok = await chiama(`/api/admin/modifiche-foglio/${m?.id}/approva`, {
      method: 'POST',
      cookie: dir,
      origin: 'https://trequinti.test',
    });
    expect(ok.status).toBe(200);
    expect((await utente('socio@esempio.it'))?.telefono).toBe('444');
    const r = await sincronizzaSoci(env, foglioFinto(valori));
    expect(r?.scritti).toBe(1);
    expect(valori[1]?.[3]).toBe('444');

    await chiama('/api/profilo', { method: 'POST', cookie: s.cookie, body: { telefono: '555' } });
    const e2 = await (await chiama('/api/admin/foglio-soci', { cookie: dir })).json<{ modifiche: { id: number }[] }>();
    await chiama(`/api/admin/modifiche-foglio/${e2.modifiche[0]?.id}/rifiuta`, { method: 'POST', cookie: dir });
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(valori[1]?.[3]).toBe('444');
    expect((await utente('socio@esempio.it'))?.telefono).toBe('444');
  });

  it('senza foglio collegato il Profilo salva subito come prima', async () => {
    delete segreti.FOGLIO_SOCI_ID;
    const dir = await creaDirettivo('presidente@esempio.it');
    const s = await creaSocio(dir, 'socio@esempio.it');
    const p = await chiama('/api/profilo', { method: 'POST', cookie: s.cookie, body: { telefono: '444' } });
    expect(await p.json()).toEqual({ ok: true });
    expect((await utente('socio@esempio.it'))?.telefono).toBe('444');
  });
});

describe('scheda dei volontari', () => {
  it('segna volontari i soci presenti nella scheda, toglie gli altri, segnala chi non è socio', async () => {
    segreti.FOGLIO_VOLONTARI_SCHEDA = 'Libro Volontari';
    const soci = [INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it'], ['Verdi', 'Ugo', 'ugo@esempio.it']];
    const volontari = [
      ['Nome', 'Cognome', 'Email'],
      ['Mario', 'Rossi', 'MARIO@esempio.it'],
      ['Zoe', 'X', 'zoe@esempio.it'],
    ];
    const f = vi.fn(async (input: RequestInfo | URL) => {
      const url = decodeURIComponent(String(input));
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      if (url.includes("'Libro Volontari'!")) return Response.json({ values: volontari });
      return Response.json({ values: soci });
    }) as unknown as typeof fetch;
    const r = await sincronizzaSoci(env, f);
    expect(r).toMatchObject({ volontari: 1 });
    expect(r?.scartate).toEqual([{ riga: 3, motivo: 'volontari: email non presente tra i soci' }]);
    const v = await env.DB.prepare('SELECT u.email FROM volontari JOIN utenti u ON u.id = utente_id').all();
    expect(v.results).toEqual([{ email: 'mario@esempio.it' }]);

    volontari.splice(1, 1);
    await sincronizzaSoci(env, f);
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM volontari').first<{ n: number }>())?.n).toBe(0);
    delete segreti.FOGLIO_VOLONTARI_SCHEDA;
  });
});

// Struttura del Libro Soci dell'associazione (dati inventati): colonne B–N calcolate con VLOOKUP sulle risposte
// del modulo di iscrizione, chiave il numero di tessera in colonna A.
const LIBRO = [
  'TESSERA n°',
  'TIPO TESSERA',
  'COGNOME',
  'NOME',
  'CELLULARE',
  'E-MAIL CONTATTO',
  'LUOGO DI NASCITA',
  'DATA DI NASCITA',
  'ANNI',
  'CODICE FISCALE',
  'DATA TESSERAMENTO',
  'DATA SCADENZA',
  'STATO TESSERA',
  'MAIL RINNOVO',
  'GG',
];
const rigaLibro = (
  n: string,
  cognome: string,
  nome: string,
  tel: string,
  email: string,
  tessera = 'TESSERA PARTECIPANTE (PER ESCURSIONI)',
) => [
  n,
  tessera,
  cognome,
  nome,
  tel,
  email,
  'LUCCA',
  '01/01/1990',
  '36',
  'XXXXXX90A01E715X',
  '26/01/2026',
  '25/01/2027',
  '',
  'FALSE',
  '-47',
];

describe('Libro Soci con formule', () => {
  it('riconosce le colonne del Libro Soci: e-mail contatto, tipo tessera, data tesseramento', () => {
    expect(colonne(LIBRO)).toEqual({ tessera: 1, cognome: 2, nome: 3, telefono: 4, email: 5, quota: 10 });
  });

  it("nomi in maiuscolo diventano leggibili, quota dall'anno del tesseramento, righe con sole formule ignorate", () => {
    const vuota = ['', '', '', '', '', '', '', '', '124', '', '', '', '', 'FALSE', '45999'];
    const { soci, scartate } = leggiRighe([
      LIBRO,
      rigaLibro(
        '1',
        'DEL PRETE',
        "GIAN-LUCA D'ANGELO",
        '333',
        'GIAN@ESEMPIO.IT',
        'TESSERA SOSTENITORE (PER SOSTENERCI)',
      ),
      vuota,
    ]);
    expect(scartate).toEqual([]);
    expect(soci).toEqual([
      {
        riga: 2,
        email: 'gian@esempio.it',
        nome: "Gian-Luca D'Angelo",
        cognome: 'Del Prete',
        telefono: '333',
        tessera: 'sostenitore',
        quota: 2026,
      },
    ]);
  });

  /** Due fogli finti: il Libro Soci (con formule nella riga 2) e le risposte del modulo, dove va il telefono. */
  function fogliConFormule(libro: string[][], risposte: string[][]) {
    const scritture: string[] = [];
    const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = decodeURIComponent(String(input));
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      const iscr = url.includes('/spreadsheets/ISCR');
      if (iscr && url.includes('?fields=sheets'))
        return Response.json({ sheets: [{ properties: { sheetId: 7, title: 'Risposte del modulo 1' } }] });
      if (init?.method === 'PUT' || url.includes(':append')) {
        scritture.push((iscr ? 'ISCR ' : 'LIBRO ') + url.replace(/^.*\/values\//, '').replace(/\?.*$/, ''));
        if (iscr) {
          const m = /!([A-Z]+)(\d+)/.exec(url);
          const riga = risposte[Number(m?.[2]) - 1] ?? [];
          riga[(m?.[1] ?? 'A').charCodeAt(0) - 65] =
            (JSON.parse(String(init?.body)) as { values: string[][] }).values[0]?.[0]?.replace(/^'/, '') ?? '';
        }
        return Response.json({});
      }
      if (iscr) return Response.json({ values: risposte });
      if (url.includes('valueRenderOption=FORMULA'))
        return Response.json({ values: [libro[1]?.map((v, i) => (i >= 1 && i <= 9 ? '=VLOOKUP($A2;X;2;FALSE)' : v))] });
      return Response.json({ values: libro });
    });
    return { f: f as unknown as typeof fetch, scritture };
  }

  it('non scrive mai sopra le formule: il telefono approvato va nelle risposte del modulo, il socio nuovo aspetta la tessera', async () => {
    segreti.FOGLIO_ISCRIZIONI_ID = 'ISCR';
    segreti.FOGLIO_ISCRIZIONI_GID = '7';
    try {
      const dir = await creaDirettivo('presidente@esempio.it');
      const libro = [LIBRO, rigaLibro('5', 'SOCIO', 'MARIO', '333', 'SOCIO@ESEMPIO.IT')];
      const risposte = [
        [
          '',
          'Metodo',
          'Pagamento',
          'Consegnata',
          'AICS',
          'Informazioni cronologiche',
          'Indirizzo email',
          'Tessera',
          'Nome',
          'Cognome',
          'Città',
          'Data',
          'Indirizzo',
          'CAP',
          'Comune',
          'Provincia',
          'Codice Fiscale',
          'Numero di Telefono',
        ],
        [
          '5',
          'Bonifico',
          'TRUE',
          'TRUE',
          '',
          '',
          'socio@esempio.it',
          '',
          'Mario',
          'Socio',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '333',
        ],
      ];
      const s = await creaSocio(dir, 'socio@esempio.it');
      const { f, scritture } = fogliConFormule(libro, risposte);
      await sincronizzaSoci(env, f);
      await creaSocio(dir, 'nuovo@esempio.it', { cambia: false });

      await chiama('/api/profilo', { method: 'POST', cookie: s.cookie, body: { telefono: '444' } });
      const el = await (
        await chiama('/api/admin/foglio-soci', { cookie: dir })
      ).json<{ modifiche: { id: number; campo: string }[] }>();
      for (const m of el.modifiche)
        await chiama(`/api/admin/modifiche-foglio/${m.id}/approva`, {
          method: 'POST',
          cookie: dir,
          origin: 'https://trequinti.test',
        });

      const r = await sincronizzaSoci(env, f);
      expect(scritture).toEqual(["ISCR 'Risposte del modulo 1'!R2"]);
      expect(risposte[1]?.[17]).toBe('444');
      expect(r?.scritti).toBe(1);
      const aperte = await (
        await chiama('/api/admin/foglio-soci', { cookie: dir })
      ).json<{ modifiche: { campo: string; stato: string; errore: string }[] }>();
      expect(aperte.modifiche).toEqual([
        expect.objectContaining({
          campo: 'nuovo',
          stato: 'approvata',
          errore: expect.stringMatching(/numero di tessera/),
        }),
      ]);

      // il direttivo assegna la tessera: il socio compare nel Libro Soci e la modifica si chiude da sola
      libro.push(rigaLibro('6', 'NUOVO', 'SOCIO', '', 'NUOVO@ESEMPIO.IT'));
      await sincronizzaSoci(env, f);
      const fine = await (await chiama('/api/admin/foglio-soci', { cookie: dir })).json<{ modifiche: unknown[] }>();
      expect(fine.modifiche).toEqual([]);
      expect(scritture).toHaveLength(1);
    } finally {
      delete segreti.FOGLIO_ISCRIZIONI_ID;
      delete segreti.FOGLIO_ISCRIZIONI_GID;
    }
  });
});

// Change beta-parola-segreta: scheda "Sito" con interruttore e parola segreta della beta.
describe('scheda Sito del foglio soci', () => {
  it('legge Protezione e Parola segreta; tutto ciò che non è spento vale come acceso', () => {
    expect(
      leggiImpostazioniSito([
        ['Protezione', 'OFF'],
        ['Parola segreta', ' Rifugio '],
      ]),
    ).toEqual({
      protezione: false,
      parola: 'Rifugio',
    });
    for (const v of ['ON', 'on', 'Sì', 'ONN', ''])
      expect(leggiImpostazioniSito([['protezione', v]]).protezione, v).toBe(true);
    for (const v of ['off', 'No', '0']) expect(leggiImpostazioniSito([['PROTEZIONE', v]]).protezione, v).toBe(false);
    expect(leggiImpostazioniSito([['Altro', 'x']])).toEqual({});
  });

  /** Foglio soci finto con anche la scheda Sito; null = scheda assente (Sheets risponde 400). */
  function conScheda(sito: string[][] | null) {
    const soci = foglioFinto([INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it', '', '', 'Partecipante', '2026']]);
    return (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (decodeURIComponent(String(input)).includes("'Sito'!"))
        return sito ? Response.json({ values: sito }) : new Response('{}', { status: 400 });
      return soci(input, init);
    }) as typeof fetch;
  }
  const valore = (chiave: string) =>
    env.DB.prepare('SELECT valore FROM impostazioni WHERE chiave = ?').bind(chiave).first<{ valore: string }>();

  it('copia interruttore e impronta della parola, mai la parola in chiaro', async () => {
    await sincronizzaSoci(
      env,
      conScheda([
        ['Protezione', 'ON'],
        ['Parola segreta', 'Rifugio Segreto'],
      ]),
    );
    expect((await valore('beta_protezione'))?.valore).toBe('1');
    expect((await valore('beta_parola'))?.valore).toBe(await improntaParola('rifugio segreto'));
    const tutto = await env.DB.prepare('SELECT valore FROM impostazioni').all<{ valore: string }>();
    expect(JSON.stringify(tutto.results).toLowerCase()).not.toContain('rifugio');
  });

  it('scheda assente: restano gli ultimi valori e i soci si sincronizzano lo stesso', async () => {
    await sincronizzaSoci(
      env,
      conScheda([
        ['Protezione', 'OFF'],
        ['Parola segreta', 'rifugio'],
      ]),
    );
    const r = await sincronizzaSoci(env, conScheda(null));
    expect(r?.errore).toBeUndefined();
    expect(r?.letti).toBe(1);
    expect((await valore('beta_protezione'))?.valore).toBe('0');
    expect(await valore('beta_parola')).not.toBeNull();
  });

  it('parola cancellata dal foglio: torna a valere il secret del Worker', async () => {
    await sincronizzaSoci(env, conScheda([['Parola segreta', 'rifugio']]));
    await sincronizzaSoci(env, conScheda([['Parola segreta', '']]));
    expect(await valore('beta_parola')).toBeNull();
  });
});
