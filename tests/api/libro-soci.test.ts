import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dataOraFoglio, INTESTAZIONE_ATTESA } from '../../src/worker/foglio';
import { accodaNuovoSocio, sincronizzaSoci } from '../../src/worker/soci-foglio';
import { type CopiaFinta, rispostaDrive } from './drive-finto';
import { chiama } from './helpers';
import { creaDirettivo, svuota } from './utenti';

// Change libro-soci-dal-sito, spec sincronizzazione-soci ("Numero di tessera ai soci nuovi", "Riga nuova nel Libro Soci
// a formule", "Scrittura subito dopo l'approvazione") e backup-foglio-soci. Dati inventati; il Libro Soci finto ha la
// stessa forma di quello vero: numero in A, colonne calcolate con CERCA.VERT sulle risposte, date e caselle scritte a mano.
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

type Cella = string | boolean;
const LIBRO_INTEST = [
  'TESSERA n°',
  'TIPO TESSERA',
  'COGNOME',
  'NOME',
  'CELLULARE',
  'E-MAIL CONTATTO',
  'DATA TESSERAMENTO',
  'DATA SCADENZA',
  'STATO TESSERA',
  'MAIL RINNOVO',
  'NOTE',
];
/** Colonna delle risposte (1 = A) letta da ogni colonna calcolata del Libro Soci. */
const CERCA: Record<number, number> = { 1: 8, 2: 10, 3: 9, 4: 18, 5: 7 };
const formula = (riga: number, c: number): string =>
  c === 8 ? `=IF(H${riga}<TODAY(),"SCADUTA","")` : `=UPPER(VLOOKUP($A${riga},RISPOSTE,${CERCA[c]},FALSE))`;
const rigaLibro = (riga: number, numero: string, data: string, scadenza: string): Cella[] => [
  numero,
  ...[1, 2, 3, 4, 5].map((c) => formula(riga, c)),
  data,
  scadenza,
  formula(riga, 8),
  false,
  '',
];

const RISP_INTEST = ['', 'Metodo', 'Pagamento', 'Consegnata', 'AICS', ...INTESTAZIONE_ATTESA];
const rigaRisposte = (numero: string, quando: string, email: string, nome: string, cognome: string): string[] => [
  numero,
  'Bonifico',
  'TRUE',
  '',
  '',
  quando,
  email,
  'Tessera Partecipante (per escursioni)',
  nome,
  cognome,
  '',
  '',
  '',
  '',
  '',
  '',
  '',
  '3330000000',
];

const lettereIndice = (l: string) => [...l].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/** Libro Soci (file LIBRO) e risposte del modulo (file ISCR) finti, con le formule calcolate alla lettura. */
function fogliFinti() {
  const stato = {
    libro: [
      LIBRO_INTEST as Cella[],
      rigaLibro(2, '213', '10/01/2026', '09/01/2027'),
      rigaLibro(3, '214', '12/02/2026', '11/02/2027'),
    ],
    righeGriglia: 3,
    risposte: [
      RISP_INTEST,
      rigaRisposte('213', '09/01/2026 10.00.00', 'primo@esempio.it', 'Primo', 'Socio'),
      rigaRisposte('214', '11/02/2026 11.00.00', 'secondo@esempio.it', 'Seconda', 'Socia'),
    ],
    richiesteBatch: [] as { pasteType?: string; appendDimension?: unknown }[],
    scritture: [] as string[],
    copie: [] as CopiaFinta[],
  };
  const calcola = (riga: Cella[]): string[] =>
    riga.map((v) => {
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      const m = /^=UPPER\(VLOOKUP\(\$A(\d+),RISPOSTE,(\d+),FALSE\)\)$/.exec(v);
      if (!m) return v.startsWith('=') ? '' : v;
      const chiave = String(riga[0] ?? '');
      const r = stato.risposte.find((x, k) => k > 0 && chiave && x[0] === chiave);
      return (r?.[Number(m[2]) - 1] ?? '').toUpperCase();
    });
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = decodeURIComponent(String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    const d = rispostaDrive(url, init, stato.copie);
    if (d) return d;
    const iscr = url.includes('/spreadsheets/ISCR');
    if (iscr) {
      if (url.includes('?fields=sheets'))
        return Response.json({ sheets: [{ properties: { sheetId: 7, title: 'Risposte del modulo 1' } }] });
      if (init?.method === 'PUT') {
        const m = /!([A-Z]+)(\d+)\?/.exec(url);
        stato.scritture.push(`ISCR ${m?.[1]}${m?.[2]}`);
        const riga = stato.risposte[Number(m?.[2]) - 1] ?? [];
        riga[lettereIndice(m?.[1] ?? 'A')] =
          (JSON.parse(String(init.body)) as { values: string[][] }).values[0]?.[0] ?? '';
        return Response.json({});
      }
      if (url.includes(':append')) {
        const valori = (JSON.parse(String(init?.body)) as { values: string[][] }).values[0] ?? [];
        stato.scritture.push('ISCR append');
        stato.risposte.push(['', '', '', '', '', ...valori.map((x) => x.replace(/^'/, ''))]);
        return Response.json({});
      }
      if (url.includes('!F1:W1')) return Response.json({ values: [RISP_INTEST.slice(5)] });
      return Response.json({ values: stato.risposte });
    }
    if (url.includes("'Sito'!")) return new Response('?', { status: 400 });
    if (url.includes('?fields=sheets.properties(sheetId,title,gridProperties'))
      return Response.json({
        sheets: [{ properties: { sheetId: 0, title: 'Libro Soci', gridProperties: { rowCount: stato.righeGriglia } } }],
      });
    if (url.endsWith(':batchUpdate') && !url.includes('/values:')) {
      const { requests } = JSON.parse(String(init?.body)) as {
        requests: {
          appendDimension?: { length: number };
          copyPaste?: {
            source: { startRowIndex: number; startColumnIndex: number; endColumnIndex: number };
            destination: { startRowIndex: number };
            pasteType: string;
          };
        }[];
      };
      for (const r of requests) {
        if (r.appendDimension) {
          stato.righeGriglia += r.appendDimension.length;
          stato.richiesteBatch.push({ appendDimension: r.appendDimension });
        }
        const cp = r.copyPaste;
        if (!cp) continue;
        stato.richiesteBatch.push({ pasteType: cp.pasteType });
        if (cp.pasteType !== 'PASTE_FORMULA') continue;
        const da = cp.source.startRowIndex;
        const a = cp.destination.startRowIndex;
        const dest = (stato.libro[a] ??= new Array<Cella>(LIBRO_INTEST.length).fill(''));
        for (let c = cp.source.startColumnIndex; c < cp.source.endColumnIndex; c++)
          dest[c] = String(stato.libro[da]?.[c] ?? '').replace(new RegExp(`([A-Z])${da + 1}\\b`, 'g'), `$1${a + 1}`);
      }
      return Response.json({});
    }
    if (url.includes('/values:batchUpdate')) {
      const { data } = JSON.parse(String(init?.body)) as { data: { range: string; values: string[][] }[] };
      for (const x of data) {
        const m = /!([A-Z]+)(\d+)$/.exec(x.range);
        stato.scritture.push(`LIBRO ${m?.[1]}${m?.[2]}`);
        const i = Number(m?.[2]) - 1;
        const riga = (stato.libro[i] ??= new Array<Cella>(LIBRO_INTEST.length).fill(''));
        riga[lettereIndice(m?.[1] ?? 'A')] = x.values[0]?.[0] ?? '';
      }
      return Response.json({});
    }
    if (url.includes(':append') || init?.method === 'PUT') {
      stato.scritture.push('LIBRO non previsto');
      return Response.json({});
    }
    // letture del Libro Soci: tutto, una riga, oppure un intervallo con le formule
    const m = /!A(\d+):[A-Z]+(\d+)?/.exec(url);
    const da = Number(m?.[1] ?? 1) - 1;
    const a = m?.[2] ? Number(m[2]) : stato.libro.length;
    const righe = stato.libro.slice(da, a);
    if (url.includes('valueRenderOption=FORMULA')) return Response.json({ values: righe });
    return Response.json({ values: righe.map(calcola) });
  });
  return { f: f as unknown as typeof fetch, stato };
}

/** Richiesta già approvata con il suo account, come dopo "Approva" (i dati sono inventati). */
async function richiestaApprovata(email: string, creato: string, foglio = 'ok'): Promise<number> {
  const r = await env.DB.prepare(
    `INSERT INTO richieste (nome, cognome, email, privacy, stato, creato, deciso, foglio_stato, maggiorenne, accetta_condizioni)
     VALUES ('Nuovo', 'Socio', ?, 1, 'approvata', ?, '2027-01-15 09:30:00', ?, 1, 1) RETURNING id`,
  )
    .bind(email, creato, foglio)
    .first<{ id: number }>();
  await env.DB.prepare("INSERT INTO utenti (email, nome, cognome, hash, salt) VALUES (?, 'Nuovo', 'Socio', 'x', 'y')")
    .bind(email)
    .run();
  return r?.id ?? 0;
}

const modifiche = () =>
  env.DB.prepare("SELECT stato, errore FROM modifiche_foglio WHERE campo = 'nuovo' ORDER BY id").all<{
    stato: string;
    errore: string | null;
  }>();

beforeEach(async () => {
  await svuota();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLIO_SOCI_ID = 'LIBRO';
  segreti.FOGLIO_SOCI_SCHEDA = 'Libro Soci';
  segreti.FOGLIO_ISCRIZIONI_ID = 'ISCR';
  segreti.FOGLIO_ISCRIZIONI_GID = '7';
  segreti.BACKUP_CARTELLA = 'BACKUP';
});
afterEach(() => {
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  delete segreti.FOGLIO_SOCI_ID;
  delete segreti.FOGLIO_SOCI_SCHEDA;
  delete segreti.FOGLIO_ISCRIZIONI_ID;
  delete segreti.FOGLIO_ISCRIZIONI_GID;
  delete segreti.BACKUP_CARTELLA;
  vi.restoreAllMocks();
});

/** Riga nuova per il foglio, come quando il direttivo approva un socio. */
const accoda = (...a: Parameters<typeof accodaNuovoSocio>) => env.DB.batch(accodaNuovoSocio(...a));

describe('socio nuovo nel Libro Soci a formule', () => {
  it('assegna il numero successivo, lo scrive nelle risposte e aggiunge la riga con formule e data, dopo il backup', async () => {
    const { f, stato } = fogliFinti();
    const creato = '2027-01-14 18:00:00';
    stato.risposte.push(rigaRisposte('', dataOraFoglio(creato), 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    const id = await richiestaApprovata('nuovo@esempio.it', creato);
    await accoda(env, 'nuovo@esempio.it', id);

    const r = await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(r?.errore).toBeUndefined();
    expect(r?.scritti).toBe(1);
    // backup dei due file prima di scrivere, nella sottocartella del sito, senza dati dei soci nel nome
    expect(stato.copie.map((c) => [c.file, c.cartella])).toEqual([
      ['LIBRO', 'SOTTO'],
      ['ISCR', 'SOTTO'],
    ]);
    expect(stato.copie[0]?.nome).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}\.\d{2} - File LIBRO$/);
    expect(stato.risposte[3]?.[0]).toBe('215');
    expect(stato.scritture).toEqual(['ISCR A4', 'LIBRO A4', 'LIBRO G4']);
    const nuova = stato.libro[3] ?? [];
    expect(nuova[0]).toBe('215');
    expect(nuova[5]).toBe('=UPPER(VLOOKUP($A4,RISPOSTE,7,FALSE))');
    expect(nuova[6]).toBe('15/01/2027');
    expect(nuova[7] ?? '').toBe('');
    // formato e caselle copiati dalla riga sopra; una riga in più nella griglia
    expect(stato.richiesteBatch.slice(0, 3)).toEqual([
      { appendDimension: expect.objectContaining({ length: 1 }) },
      { pasteType: 'PASTE_FORMAT' },
      { pasteType: 'PASTE_DATA_VALIDATION' },
    ]);
    expect((await modifiche()).results).toEqual([{ stato: 'scritta', errore: null }]);
    const u = await env.DB.prepare('SELECT numero_tessera, attivo FROM utenti WHERE email = ?')
      .bind('nuovo@esempio.it')
      .first();
    expect(u).toEqual({ numero_tessera: '215', attivo: 1 });

    // il giro dopo non scrive più nulla e non fa altre copie
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.scritture).toHaveLength(3);
    expect(stato.copie).toHaveLength(2);
  });

  it("due richieste nello stesso giro: i numeri seguono l'ordine di invio, non quello di approvazione", async () => {
    const { f, stato } = fogliFinti();
    const tardi = '2027-01-10 12:00:00';
    const presto = '2027-01-03 12:00:00';
    stato.risposte.push(rigaRisposte('', dataOraFoglio(presto), 'presto@esempio.it', 'Nuovo', 'Socio'));
    stato.risposte.push(rigaRisposte('', dataOraFoglio(tardi), 'tardi@esempio.it', 'Nuovo', 'Socio'));
    const idTardi = await richiestaApprovata('tardi@esempio.it', tardi);
    const idPresto = await richiestaApprovata('presto@esempio.it', presto);
    await accoda(env, 'tardi@esempio.it', idTardi);
    await accoda(env, 'presto@esempio.it', idPresto);

    const r = await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(r?.scritti).toBe(2);
    expect(stato.risposte[3]?.[0]).toBe('215');
    expect(stato.risposte[4]?.[0]).toBe('216');
    expect(stato.libro.slice(3).map((x) => x[0])).toEqual(['215', '216']);
    expect(stato.copie).toHaveLength(2);
  });

  it('usa il numero già messo dal direttivo e copia la richiesta che non era ancora nelle risposte', async () => {
    const { f, stato } = fogliFinti();
    const creato = '2027-01-12 08:00:00';
    stato.risposte.push(rigaRisposte('220', dataOraFoglio(creato), 'scelto@esempio.it', 'Nuovo', 'Socio'));
    const scelto = await richiestaApprovata('scelto@esempio.it', creato);
    const mancante = await richiestaApprovata('mancante@esempio.it', '2027-01-13 08:00:00', 'errore');
    await accoda(env, 'scelto@esempio.it', scelto);
    await accoda(env, 'mancante@esempio.it', mancante);

    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.libro.slice(3).map((x) => x[0])).toEqual(['220', '221']);
    // la richiesta mancante è stata copiata in fondo alle risposte e ha preso il numero dopo il 220
    expect(stato.scritture).toContain('ISCR append');
    expect(stato.risposte.at(-1)?.[6]).toBe('mancante@esempio.it');
    expect(stato.risposte.at(-1)?.[0]).toBe('221');
    expect((await modifiche()).results.map((m) => m.stato)).toEqual(['scritta', 'scritta']);
  });

  it('mai la riga di una richiesta diversa con la stessa email (change foglio-soci-email-tolte)', async () => {
    const { f, stato } = fogliFinti();
    const creato = '2027-01-14 18:00:00';
    const altra = '2027-01-15 08:00:00';
    // la richiesta approvata non è ancora nelle risposte; c'è solo quella rifiutata, con la stessa email e lo stesso nome
    stato.risposte.push(rigaRisposte('', dataOraFoglio(altra), 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    await env.DB.prepare(
      `INSERT INTO richieste (nome, cognome, email, privacy, stato, creato, foglio_stato, maggiorenne, accetta_condizioni)
       VALUES ('Nuovo', 'Socio', 'nuovo@esempio.it', 1, 'rifiutata', ?, 'ok', 1, 1)`,
    )
      .bind(altra)
      .run();
    await accoda(env, 'nuovo@esempio.it', await richiestaApprovata('nuovo@esempio.it', creato, 'errore'));
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.scritture[0]).toBe('ISCR append');
    expect(stato.risposte[3]?.[0]).toBe('');
    expect(stato.risposte[4]?.[0]).toBe('215');
    expect((await modifiche()).results).toEqual([{ stato: 'scritta', errore: null }]);
  });

  it('data cambiata a mano nelle risposte: vale la sola riga con email e nome, con due righe non si sceglie', async () => {
    const { f, stato } = fogliFinti();
    stato.risposte.push(rigaRisposte('', '01/01/2027 00.00.00', 'nuovo@esempio.it', 'Altra', 'Persona'));
    stato.risposte.push(rigaRisposte('', '02/01/2027 00.00.00', 'nuovo@esempio.it', 'NUOVO', 'SOCIO'));
    stato.risposte.push(rigaRisposte('', '03/01/2027 00.00.00', 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    await accoda(env, 'nuovo@esempio.it', await richiestaApprovata('nuovo@esempio.it', '2027-01-14 18:00:00'));
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.scritture).toEqual([]);
    expect((await modifiche()).results).toEqual([
      { stato: 'approvata', errore: expect.stringMatching(/più righe possibili/) },
    ]);
    stato.risposte.pop();
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.risposte.slice(3).map((r) => r[0])).toEqual(['', '215']);
  });

  it('riga sotto l’ultimo socio occupata: non scrive nel Libro e lascia il motivo', async () => {
    const { f, stato } = fogliFinti();
    stato.libro.push(['', '', '', '', '', '', '', '', '', false, 'appunto scritto a mano']);
    stato.righeGriglia = 4;
    const creato = '2027-01-14 18:00:00';
    stato.risposte.push(rigaRisposte('', dataOraFoglio(creato), 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    await accoda(env, 'nuovo@esempio.it', await richiestaApprovata('nuovo@esempio.it', creato));

    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.scritture.filter((x) => x.startsWith('LIBRO'))).toEqual([]);
    expect((await modifiche()).results).toEqual([
      { stato: 'approvata', errore: expect.stringMatching(/riga 4 del Libro Soci.*non è vuota/) },
    ]);
  });

  it('formule che non trovano il socio: modifica aperta, e il giro dopo non aggiunge un’altra riga', async () => {
    const { f, stato } = fogliFinti();
    const creato = '2027-01-14 18:00:00';
    stato.risposte.push(rigaRisposte('', dataOraFoglio(creato), 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    await accoda(env, 'nuovo@esempio.it', await richiestaApprovata('nuovo@esempio.it', creato));
    // il direttivo cambia a mano l'email nelle risposte subito dopo il numero: le formule non mostrano più quella giusta
    const originale = f;
    const finto = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const r = await originale(input, init);
      if (decodeURIComponent(String(input)).includes('/spreadsheets/ISCR') && init?.method === 'PUT')
        (stato.risposte[3] ?? [])[6] = 'cambiata@esempio.it';
      return r;
    }) as unknown as typeof fetch;

    await sincronizzaSoci(env, finto, { attesaMs: 0 });
    expect((await modifiche()).results).toEqual([
      {
        stato: 'approvata',
        errore: expect.stringMatching(/controlla la riga nel Libro Soci: la riga 4 \(tessera 215\)/),
      },
    ]);
    const righe = stato.libro.length;
    await sincronizzaSoci(env, finto, { attesaMs: 0 });
    expect(stato.libro).toHaveLength(righe);
    expect(stato.scritture.filter((x) => x.startsWith('LIBRO A'))).toHaveLength(1);
  });

  it('socio aggiunto a mano dal pannello: resta da completare come prima', async () => {
    const { f, stato } = fogliFinti();
    await env.DB.prepare(
      "INSERT INTO utenti (email, nome, cognome, hash, salt) VALUES ('mano@esempio.it', 'A', 'B', 'x', 'y')",
    ).run();
    await accoda(env, 'mano@esempio.it');
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.scritture).toEqual([]);
    expect(stato.copie).toEqual([]);
    expect((await modifiche()).results).toEqual([
      { stato: 'approvata', errore: expect.stringMatching(/da completare nel foglio/) },
    ]);
  });

  it("con il blocco preso da un'altra scrittura non scrive e non consuma numeri", async () => {
    const { f, stato } = fogliFinti();
    const creato = '2027-01-14 18:00:00';
    stato.risposte.push(rigaRisposte('', dataOraFoglio(creato), 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    await accoda(env, 'nuovo@esempio.it', await richiestaApprovata('nuovo@esempio.it', creato));
    await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('libro_soci_blocco', ?)")
      .bind(String(Date.now() + 60_000))
      .run();
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.scritture).toEqual([]);
    expect((await modifiche()).results.map((m) => m.stato)).toEqual(['approvata']);

    // blocco scaduto (Worker interrotto): il giro dopo scrive
    await env.DB.prepare("UPDATE impostazioni SET valore = '1' WHERE chiave = 'libro_soci_blocco'").run();
    await sincronizzaSoci(env, f, { attesaMs: 0 });
    expect(stato.risposte[3]?.[0]).toBe('215');
    const blocco = await env.DB.prepare("SELECT valore FROM impostazioni WHERE chiave = 'libro_soci_blocco'").first();
    expect(blocco).toBeNull();
  });

  it("l'approvazione dal pannello scrive subito nel Libro Soci, senza aspettare la sincronizzazione", async () => {
    const { f, stato } = fogliFinti();
    vi.spyOn(globalThis, 'fetch').mockImplementation(f);
    const dir = await creaDirettivo('presidente@esempio.it');
    const creato = '2027-01-14 18:00:00';
    stato.risposte.push(rigaRisposte('', dataOraFoglio(creato), 'nuovo@esempio.it', 'Nuovo', 'Socio'));
    const r = await env.DB.prepare(
      `INSERT INTO richieste (nome, cognome, email, privacy, creato, foglio_stato, maggiorenne, accetta_condizioni)
       VALUES ('Nuovo', 'Socio', 'nuovo@esempio.it', 1, ?, 'ok', 1, 1) RETURNING id`,
    )
      .bind(creato)
      .first<{ id: number }>();
    const ok = await chiama(`/api/admin/richieste/${r?.id}/approva`, {
      method: 'POST',
      cookie: dir,
      origin: 'https://trequinti.test',
    });
    expect(ok.status).toBe(200);
    await vi.waitFor(
      async () => {
        expect((await modifiche()).results).toEqual([{ stato: 'scritta', errore: null }]);
      },
      { timeout: 4000, interval: 50 },
    );
    expect(stato.libro[3]?.[0]).toBe('215');
    const m = await env.DB.prepare("SELECT valore FROM modifiche_foglio WHERE campo = 'nuovo'").first<{
      valore: string;
    }>();
    expect(m?.valore).toBe(`richiesta:${r?.id}`);
  });
});
