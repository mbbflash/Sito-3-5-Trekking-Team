import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  allineaCoda,
  allineaTutte,
  allineaUscita,
  INTESTAZIONE,
  piano,
  rigaIscritto,
  prendiDaAllineare,
  usciteDaAllineare,
  type IscrittoFoglio,
} from '../../src/worker/fogli-uscite';
import { oggiRoma } from '../../src/shared/testo';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Spec fogli-iscritti-uscite (change fogli-iscritti-uscite). Dati inventati, API di Drive e Fogli finte.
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

interface FileFinto {
  nome: string;
  cartella: string;
  titolo: string;
  righe: string[][];
  barrate: Set<number>;
  grassetto: boolean;
  bloccate: number;
  bande?: boolean;
  filtro?: boolean;
  cestino?: boolean;
}

const colonna = (l: string) => l.charCodeAt(0) - 65;

/** Drive condiviso e Fogli finti: tengono i file in memoria come li terrebbe Google. */
const ambitiChiesti: string[] = [];
function googleFinto(opz: { rotto?: boolean; vietato?: boolean } = {}) {
  const file = new Map<string, FileFinto>();
  const corpi: string[] = [];
  let n = 0;
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const metodo = init?.method ?? 'GET';
    if (url.href.startsWith('https://oauth2.googleapis.com/token')) {
      const ambiti = new URLSearchParams(String(init?.body)).get('assertion')?.split('.')[1] ?? '';
      ambitiChiesti.push(String(JSON.parse(atob(ambiti.replace(/-/g, '+').replace(/_/g, '/'))).scope));
      return Response.json({ access_token: 'tok' });
    }
    if (init?.body) corpi.push(String(init.body));
    if (opz.vietato)
      return Response.json(
        {
          error: {
            code: 403,
            message: 'Insufficient permissions for the specified parent.',
            errors: [{ reason: 'insufficientFilePermissions' }],
          },
        },
        { status: 403 },
      );
    if (opz.rotto) return new Response('errore', { status: 503 });
    const corpo = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
    if (url.pathname === '/drive/v3/files' && metodo === 'POST') {
      expect(url.searchParams.get('supportsAllDrives')).toBe('true');
      const id = `FILE${++n}`;
      file.set(id, {
        nome: String(corpo.name),
        cartella: (corpo.parents as string[])[0] ?? '',
        titolo: 'Foglio1',
        righe: [],
        barrate: new Set(),
        grassetto: false,
        bloccate: 0,
      });
      return Response.json({ id });
    }
    const drive = /^\/drive\/v3\/files\/([^/]+)$/.exec(url.pathname);
    if (drive && metodo === 'GET') {
      const x = file.get(drive[1] ?? '');
      return x ? Response.json({ trashed: !!x.cestino }) : new Response('', { status: 404 });
    }
    if (drive && metodo === 'PATCH') {
      const x = file.get(drive[1] ?? '');
      if (!x) return new Response('', { status: 404 });
      x.nome = String(corpo.name);
      return Response.json({ id: drive[1] });
    }
    const m = /^\/v4\/spreadsheets\/([^/:]+)(.*)$/.exec(url.pathname);
    const x = file.get(m?.[1] ?? '');
    if (!m || !x) return new Response('', { status: 404 });
    const resto = decodeURIComponent(m[2] ?? '');
    if (resto === '' && metodo === 'GET')
      return Response.json({ sheets: [{ properties: { sheetId: 0, title: x.titolo, index: 0 } }] });
    if (resto.startsWith('/values/')) {
      const righe = x.righe.map((r) => r.slice(0, 15));
      while (righe.length && righe[righe.length - 1]?.every((c) => c === '')) righe.pop();
      return Response.json({ values: righe.map((r) => (r.length ? r : [])) });
    }
    if (resto === '/values:batchUpdate') {
      expect(corpo.valueInputOption).toBe('RAW');
      for (const d of corpo.data as { range: string; values: unknown[][] }[]) {
        const [, col = 'A', riga = '1'] = /!([A-Z])(\d+)$/.exec(d.range) ?? [];
        d.values.forEach((valori, i) => {
          const r = Number(riga) - 1 + i;
          while (x.righe.length <= r) x.righe.push([]);
          const dest = x.righe[r] ?? [];
          valori.forEach((v, c) => {
            const k = colonna(col) + c;
            while (dest.length <= k) dest.push('');
            dest[k] = String(v);
          });
          x.righe[r] = dest;
        });
      }
      return Response.json({});
    }
    if (resto === ':batchUpdate') {
      interface Richiesta {
        repeatCell?: {
          fields: string;
          range: { startRowIndex: number };
          cell: { userEnteredFormat: { textFormat: { strikethrough?: boolean } } };
        };
        updateSheetProperties?: { properties: { title: string; gridProperties: { frozenRowCount: number } } };
        addBanding?: unknown;
        setBasicFilter?: unknown;
      }
      for (const q of corpo.requests as Richiesta[]) {
        if (q.repeatCell?.fields === 'userEnteredFormat.textFormat.strikethrough') {
          const r = q.repeatCell.range.startRowIndex;
          if (q.repeatCell.cell.userEnteredFormat.textFormat.strikethrough) x.barrate.add(r + 1);
          else x.barrate.delete(r + 1);
        }
        if (q.repeatCell?.fields.includes('textFormat.bold')) x.grassetto = true;
        if (q.addBanding) x.bande = true;
        if (q.setBasicFilter) x.filtro = true;
        if (q.updateSheetProperties) {
          x.titolo = q.updateSheetProperties.properties.title;
          x.bloccate = q.updateSheetProperties.properties.gridProperties.frozenRowCount;
        }
      }
      return Response.json({});
    }
    return new Response('', { status: 400 });
  });
  return { f: f as unknown as typeof fetch, file, corpi, chiamate: f };
}

const unico = (g: ReturnType<typeof googleFinto>): FileFinto => {
  expect(g.file.size).toBe(1);
  return [...g.file.values()][0] as FileFinto;
};
const riga = (x: FileFinto, chiave: string) => x.righe.findIndex((r) => r[14] === chiave) + 1;

beforeEach(async () => {
  await svuota();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLI_USCITE_CARTELLA = 'DRIVE-CONDIVISO';
});
afterEach(() => {
  delete segreti.FOGLI_USCITE_CARTELLA;
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  vi.unstubAllGlobals();
});

const uscita = (campi: Record<string, string | number | null> = {}) =>
  nuovoEvento({ titolo: 'Monte Prova', data: traGiorni(10), ...campi });

async function iscriviOspite(evento: number, nome: string, email: string): Promise<number> {
  const r = await env.DB.prepare(
    'INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite, note) VALUES (?,?,?,?,?) RETURNING id',
  )
    .bind(evento, nome, email, '3330000000', 'arrivo tardi')
    .first<{ id: number }>();
  return r?.id ?? 0;
}

const base: IscrittoFoglio = {
  id: 1,
  creato: '2027-01-10 08:05:00',
  partecipante: 'Mario Socio',
  ospite: 0,
  tesserato: 1,
  zona: 'Lucca',
  telefono: '333',
  email: 'socio@esempio.it',
  partenza: 0,
  auto: 1,
  posti_auto: 3,
  in_attesa: 0,
  note: null,
  disdetto: null,
};

const testi = (i: IscrittoFoglio) => rigaIscritto(i).map(String);

describe('piano di allineamento', () => {
  it('scrive A–J come le risposte del vecchio modulo e K–O del sito', () => {
    expect(rigaIscritto(base)).toEqual([
      '10/01/2027 9.05.00',
      'socio@esempio.it',
      'SI',
      'Mario Socio',
      'Lucca',
      'SI',
      'SI',
      '',
      '333',
      'Confermo',
      3,
      'NO',
      '',
      'Iscritto',
      'sito:1',
    ]);
    const ospite = rigaIscritto({ ...base, ospite: 1, tesserato: 0, zona: null, auto: 0, partenza: 1, in_attesa: 1 });
    expect(ospite.slice(2, 8)).toEqual(['NO', 'Mario Socio', '', 'NO', '', 'Vado direttamente alla partenza']);
    expect(ospite[11]).toBe('SI');
    expect(rigaIscritto({ ...base, posti_auto: 0 })[6]).toBe('NO');
  });

  it('aggiunge in coda, aggiorna per chiave, barra i disiscritti e lascia stare il resto', () => {
    const vecchia = testi({ ...base, id: 9 });
    const cambiata = testi({ ...base, posti_auto: 0 });
    const disiscritta = [
      ...testi({ ...base, id: 7 }).slice(0, 13),
      'Disiscritto (visto il 01/01/2027 10.00.00)',
      'sito:7',
    ];
    const righe = [INTESTAZIONE, vecchia, cambiata, disiscritta];
    const p = piano(righe, [base, { ...base, id: 2, partecipante: 'Anna Nuova' }], '2027-01-11 10:00:00');
    expect(p.daRiga).toBe(5);
    expect(p.nuove.map((r) => r[14])).toEqual(['sito:2']);
    expect(p.aggiorna).toEqual([
      { riga: 3, da: 'A', valori: rigaIscritto(base) },
      { riga: 2, da: 'N', valori: ['Disiscritto (visto il 11/01/2027 11.00.00)'] },
    ]);
    expect(p.barrato).toEqual([{ riga: 2, si: true }]);
  });

  it('barra e toglie il barrato a chi il direttivo segna o non segna più disdetto', () => {
    const iscritto = testi(base);
    const disdetto = piano(
      [INTESTAZIONE, iscritto],
      [{ ...base, disdetto: '2027-01-11 10:00:00' }],
      '2027-01-11 10:00:00',
    );
    expect(disdetto.barrato).toEqual([{ riga: 2, si: true }]);
    const tornato = piano(
      [INTESTAZIONE, [...iscritto.slice(0, 13), 'Disdetto', 'sito:1']],
      [base],
      '2027-01-11 10:00:00',
    );
    expect(tornato.barrato).toEqual([{ riga: 2, si: false }]);
    expect(tornato.aggiorna[0]?.valori[13]).toBe('Iscritto');
  });
});

describe('foglio di ogni uscita', () => {
  it('crea il file nel Drive condiviso con intestazione, nome e iscritti, senza contatto di emergenza', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await env.DB.prepare(
      "UPDATE utenti SET emergenza_nome = 'Zia Contatto', emergenza_telefono = '3999999999', zona_partenza = 'Lucca centro', scadenza = ? WHERE id = ?",
    )
      .bind(traGiorni(200), s.id)
      .run();
    const ev = await uscita();
    await env.DB.prepare(
      'INSERT INTO iscrizioni (evento_id, utente_id, auto, posti_auto, nota_direttivo) VALUES (?,?,1,2,?)',
    )
      .bind(ev, s.id, 'nota riservata')
      .run();
    await iscriviOspite(ev, 'Ospite Luca', 'luca@esempio.it');
    const g = googleFinto();
    expect(await allineaUscita(env, ev, { f: g.f })).toEqual({ ok: true });
    const x = unico(g);
    expect(x.cartella).toBe('DRIVE-CONDIVISO');
    expect(x.nome).toBe(`Iscrizioni ${traGiorni(10).replace(/-/g, '.')} - Monte Prova (Risposte)`);
    expect(x.titolo).toBe('Risposte');
    expect(x.grassetto && x.bloccate === 1 && x.bande && x.filtro).toBe(true);
    expect(x.righe[0]).toEqual(INTESTAZIONE);
    expect(x.righe.slice(1).map((r) => [r[2], r[3], r[4], r[5], r[6], r[9], r[10], r[13]])).toEqual([
      ['SI', 'Mario Socio', 'Lucca centro', 'SI', 'SI', 'Confermo', '2', 'Iscritto'],
      ['NO', 'Ospite Luca', '', 'NO', '', 'Confermo', '0', 'Iscritto'],
    ]);
    const tutto = g.corpi.join(' ');
    for (const vietato of ['Zia Contatto', '3999999999', 'nota riservata']) expect(tutto).not.toContain(vietato);
    const f = await env.DB.prepare('SELECT file_id, errore, aggiornato FROM fogli_uscite WHERE evento_id = ?')
      .bind(ev)
      .first<{ file_id: string; errore: string | null; aggiornato: string | null }>();
    expect(f).toMatchObject({ file_id: 'FILE1', errore: null });
    expect(f?.aggiornato).toBeTruthy();
  });

  it('disiscritto barrato, modifiche sulla stessa riga, colonne del direttivo intatte anche dopo un riordino', async () => {
    const ev = await uscita();
    const a = await iscriviOspite(ev, 'Ospite Uno', 'uno@esempio.it');
    const b = await iscriviOspite(ev, 'Ospite Due', 'due@esempio.it');
    const g = googleFinto();
    await allineaUscita(env, ev, { f: g.f });
    const x = unico(g);
    // il direttivo annota in M e mette la seconda riga in cima
    x.righe = [x.righe[0] ?? [], x.righe[2] ?? [], x.righe[1] ?? []];
    for (const r of x.righe.slice(1)) {
      while (r.length < 15) r.push('');
      r.push(`annotazione ${r[3] ?? ''}`);
    }
    await env.DB.prepare('DELETE FROM iscrizioni WHERE id = ?').bind(a).run();
    await env.DB.prepare('UPDATE iscrizioni SET auto = 1, posti_auto = 3 WHERE id = ?').bind(b).run();
    await allineaUscita(env, ev, { f: g.f });
    const ra = riga(x, `sito:${a}`);
    const rb = riga(x, `sito:${b}`);
    expect(ra).toBe(3);
    expect(x.righe[ra - 1]?.[13]).toMatch(/^Disiscritto \(visto il \d{2}\/\d{2}\/\d{4} /);
    expect(x.barrate.has(ra)).toBe(true);
    expect([x.righe[rb - 1]?.[5], x.righe[rb - 1]?.[6], x.righe[rb - 1]?.[10]]).toEqual(['SI', 'SI', '3']);
    expect(x.barrate.has(rb)).toBe(false);
    expect(x.righe[ra - 1]?.[15]).toBe('annotazione Ospite Uno');
    expect(x.righe[rb - 1]?.[15]).toBe('annotazione Ospite Due');
    expect(x.righe).toHaveLength(3);
    // nuova iscrizione dopo: in coda
    const c = await iscriviOspite(ev, 'Ospite Tre', 'tre@esempio.it');
    await allineaUscita(env, ev, { f: g.f });
    expect(riga(x, `sito:${c}`)).toBe(4);
  });

  it('rinomina il file se l’uscita viene annullata', async () => {
    const ev = await uscita();
    const g = googleFinto();
    await allineaUscita(env, ev, { f: g.f });
    await env.DB.prepare("UPDATE eventi SET stato = 'annullata' WHERE id = ?").bind(ev).run();
    await allineaUscita(env, ev, { f: g.f });
    expect(unico(g).nome).toBe(`Iscrizioni ${traGiorni(10).replace(/-/g, '.')} - Monte Prova (ANNULLATA) (Risposte)`);
  });

  it('un foglio nel formato precedente diventa "(vecchio formato)" e se ne crea uno nuovo', async () => {
    const ev = await uscita();
    const a = await iscriviOspite(ev, 'Ospite Uno', 'uno@esempio.it');
    const g = googleFinto();
    await allineaUscita(env, ev, { f: g.f });
    // simula il file creato dalla prima versione: 12 colonne con la chiave in L e il vecchio nome
    const prima = unico(g);
    const vecchiaIntestazione = [
      'Iscritto il',
      'Partecipante',
      'Socio/Ospite',
      'Telefono',
      'Email',
      'Ritrovo',
      'Auto',
      'Posti offerti',
      "Lista d'attesa",
      'Note',
      'Stato (sito)',
      'Chiave (sito)',
    ];
    prima.righe = [
      vecchiaIntestazione,
      ['x', 'Ospite Uno', 'Ospite', '', '', '', '', '', '', '', 'Iscritto', `sito:${a}`],
    ];
    prima.nome = `Iscritti - ${traGiorni(10)} Monte Prova`;
    await env.DB.prepare('UPDATE fogli_uscite SET nome = ? WHERE evento_id = ?').bind(prima.nome, ev).run();
    await allineaUscita(env, ev, { f: g.f });
    expect(g.file.size).toBe(2);
    const [vecchio, nuovo] = [...g.file.values()] as [FileFinto, FileFinto];
    expect(vecchio.nome).toBe(`Iscritti - ${traGiorni(10)} Monte Prova (vecchio formato)`);
    expect(vecchio.righe[1]?.[1]).toBe('Ospite Uno');
    expect(nuovo.nome).toBe(`Iscrizioni ${traGiorni(10).replace(/-/g, '.')} - Monte Prova (Risposte)`);
    expect(nuovo.righe[0]).toEqual(INTESTAZIONE);
    expect(riga(nuovo, `sito:${a}`)).toBe(2);
    expect(await env.DB.prepare('SELECT file_id FROM fogli_uscite WHERE evento_id = ?').bind(ev).first('file_id')).toBe(
      'FILE2',
    );
  });

  it('Google che non risponde: errore salvato, nessuna eccezione', async () => {
    const ev = await uscita();
    const g = googleFinto({ rotto: true });
    const r = await allineaUscita(env, ev, { f: g.f });
    expect(r.ok).toBe(false);
    const e = await env.DB.prepare('SELECT errore, occupato_fino FROM fogli_uscite WHERE evento_id = ?')
      .bind(ev)
      .first<{ errore: string; occupato_fino: string | null }>();
    expect(e?.errore).toContain('Google Drive');
    expect(e?.occupato_fino).toBeNull();
  });

  it('permesso negato: motivo di Google e account di servizio nel messaggio, ambito drive', async () => {
    const ev = await uscita();
    const g = googleFinto({ vietato: true });
    const r = await allineaUscita(env, ev, { f: g.f });
    expect(r.ok).toBe(false);
    expect(r.errore).toContain('Google Drive: permesso negato');
    expect(r.errore).toContain(
      '[Google: insufficientFilePermissions - Insufficient permissions for the specified parent.]',
    );
    expect(r.errore).toContain('(account di servizio sa@example.iam.gserviceaccount.com)');
    expect(ambitiChiesti.at(-1)).toBe(
      'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive',
    );
  });

  it('un aggiornamento in corso fa solo segnare da rifare', async () => {
    const ev = await uscita();
    await env.DB.prepare(
      "INSERT INTO fogli_uscite (evento_id, occupato_fino) VALUES (?, datetime('now', '+30 seconds'))",
    )
      .bind(ev)
      .run();
    const g = googleFinto();
    expect(await allineaUscita(env, ev, { f: g.f })).toEqual({ ok: true });
    expect(g.file.size).toBe(0);
    expect(
      await env.DB.prepare('SELECT da_rifare FROM fogli_uscite WHERE evento_id = ?').bind(ev).first('da_rifare'),
    ).toBe(1);
  });

  it('funzione spenta senza FOGLI_USCITE_CARTELLA', async () => {
    delete segreti.FOGLI_USCITE_CARTELLA;
    const ev = await uscita();
    const g = googleFinto();
    expect((await allineaUscita(env, ev, { f: g.f })).ok).toBe(false);
    await allineaTutte(env, g.f);
    expect(g.chiamate).not.toHaveBeenCalled();
  });

  it('solo uscite pubblicate, da 7 giorni fa in poi', async () => {
    const futura = await uscita();
    const recente = await uscita({ data: traGiorni(-6) });
    await uscita({ data: traGiorni(-9) });
    await uscita({ bozza: 1 });
    const ids = await usciteDaAllineare(env.DB, oggiRoma());
    expect(ids.sort()).toEqual([futura, recente].sort());
    const g = googleFinto();
    await allineaTutte(env, g.f);
    expect(g.file.size).toBe(2);
  });

  it('al massimo poche uscite per giro, a turno: prima le mai allineate, poi le più vecchie', async () => {
    const ids: number[] = [];
    for (let i = 1; i <= 5; i++) ids.push(await uscita({ data: traGiorni(i) }));
    const g = googleFinto();
    await allineaTutte(env, g.f, 2);
    expect(g.file.size).toBe(2);
    await allineaTutte(env, g.f, 2);
    expect(g.file.size).toBe(4);
    // la quinta, mai allineata, passa davanti alle altre
    expect(await usciteDaAllineare(env.DB, oggiRoma(), 1)).toEqual([ids[4]]);
    await allineaTutte(env, g.f, 2);
    expect(g.file.size).toBe(5);
  });
});

it('il giro di controllo rifà il foglio finito nel cestino', async () => {
  const ev = await uscita();
  const g = googleFinto();
  await allineaTutte(env, g.f);
  unico(g).cestino = true;
  await allineaTutte(env, g.f);
  expect([...g.file.values()].map((x) => !!x.cestino)).toEqual([true, false]);
  expect(await env.DB.prepare('SELECT file_id, errore FROM fogli_uscite WHERE evento_id = ?').bind(ev).first()).toEqual(
    {
      file_id: 'FILE2',
      errore: null,
    },
  );
});

describe('quando parte', () => {
  const coda = async () =>
    (
      await env.DB.prepare('SELECT evento_id FROM fogli_da_allineare ORDER BY evento_id').all<{ evento_id: number }>()
    ).results.map((r) => r.evento_id);
  const svuotaCoda = () => env.DB.prepare('DELETE FROM fogli_da_allineare').run();

  it('i trigger del database segnano solo le uscite con un dato del foglio cambiato (change fogli-da-allineare)', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const a = await uscita();
    const b = await uscita({ titolo: 'Altra' });
    await svuotaCoda();
    const i = await iscriviOspite(a, 'Ospite Coda', 'coda@esempio.it');
    expect(await coda()).toEqual([a]);
    await svuotaCoda();
    // presenze e note del direttivo non finiscono nel foglio
    await env.DB.prepare("UPDATE iscrizioni SET assente = 1, nota_direttivo = 'x' WHERE id = ?").bind(i).run();
    expect(await coda()).toEqual([]);
    await env.DB.prepare("UPDATE iscrizioni SET note = 'cambiata' WHERE id = ?").bind(i).run();
    expect(await coda()).toEqual([a]);
    await svuotaCoda();
    // il telefono di un socio cambia nei fogli di tutte le sue uscite, non nelle altre
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(b, s.id).run();
    await svuotaCoda();
    await env.DB.prepare("UPDATE utenti SET telefono = '3339999999' WHERE id = ?").bind(s.id).run();
    expect(await coda()).toEqual([b]);
    await svuotaCoda();
    await env.DB.prepare("UPDATE utenti SET ultimo_accesso = datetime('now') WHERE id = ?").bind(s.id).run();
    expect(await coda()).toEqual([]);
    // titolo o stato dell'uscita cambiano il nome del file; la descrizione no
    await env.DB.prepare("UPDATE eventi SET descrizione = 'nuova' WHERE id = ?").bind(a).run();
    expect(await coda()).toEqual([]);
    await env.DB.prepare("UPDATE eventi SET stato = 'annullata' WHERE id = ?").bind(a).run();
    expect(await coda()).toEqual([a]);
    await svuotaCoda();
    await env.DB.prepare('DELETE FROM iscrizioni WHERE id = ?').bind(i).run();
    expect(await coda()).toEqual([a]);
  });

  it('la coda si prende una volta sola e tiene solo le uscite della finestra', async () => {
    const futura = await uscita();
    const vecchia = await uscita({ data: traGiorni(-30) });
    const bozza = await uscita({ bozza: 1 });
    const conFoglio = await uscita({ data: traGiorni(-40) });
    await env.DB.prepare("INSERT INTO fogli_uscite (evento_id, file_id) VALUES (?, 'FILE-VECCHIO')")
      .bind(conFoglio)
      .run();
    await svuotaCoda();
    for (const id of [futura, vecchia, bozza, conFoglio, 999999])
      await env.DB.prepare('INSERT INTO fogli_da_allineare (evento_id) VALUES (?)').bind(id).run();
    // le vecchie senza foglio non ne hanno uno nuovo; quelle che lo hanno già si aggiornano
    expect(await prendiDaAllineare(env.DB)).toEqual([conFoglio, futura]);
    expect(await coda()).toEqual([]);
    expect(await prendiDaAllineare(env.DB)).toEqual([]);
  });

  it('una modifica del direttivo aggiorna il foglio di quella uscita e non le altre', async () => {
    const d = await creaDirettivo();
    const a = await uscita();
    await uscita({ titolo: 'Altra' });
    const i = await iscriviOspite(a, 'Ospite Uno', 'uno@esempio.it');
    await svuotaCoda();
    const g = googleFinto();
    vi.stubGlobal('fetch', g.f);
    const r = await chiama(`/api/admin/iscrizioni/${i}/direttivo`, {
      method: 'POST',
      cookie: d,
      body: { disdetto: true },
    });
    expect(r.status).toBe(200);
    await vi.waitFor(() => expect(g.file.size).toBe(1), { timeout: 5000 });
    expect(await coda()).toEqual([]);
  });

  it('senza FOGLI_USCITE_CARTELLA la coda si svuota e basta', async () => {
    await uscita();
    delete segreti.FOGLI_USCITE_CARTELLA;
    expect(await allineaCoda(env)).toBe(0);
    expect(await coda()).toEqual([]);
  });

  it('l’iscrizione del socio aggiorna subito il foglio e riesce anche se Google non risponde', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const ev = await uscita();
    const g = googleFinto();
    vi.stubGlobal('fetch', g.f);
    const r = await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: s.cookie, body: { auto: false } });
    expect(r.status).toBe(200);
    await vi.waitFor(() => expect(unico(g).righe).toHaveLength(2), { timeout: 5000 });
    const rotto = googleFinto({ rotto: true });
    vi.stubGlobal('fetch', rotto.f);
    const ev2 = await uscita({ titolo: 'Altra' });
    const r2 = await chiama(`/api/eventi/${ev2}/iscrivi`, { method: 'POST', cookie: s.cookie, body: { auto: false } });
    expect(r2.status).toBe(200);
    await vi.waitFor(
      async () =>
        expect(
          await env.DB.prepare('SELECT errore FROM fogli_uscite WHERE evento_id = ?').bind(ev2).first('errore'),
        ).toBeTruthy(),
      { timeout: 5000 },
    );
  });

  it('"Crea foglio iscritti" per un\'uscita vecchia: iscritti in ordine di arrivo, disiscritti barrati, id nella risposta', async () => {
    const d = await creaDirettivo();
    const ev = await uscita({ data: traGiorni(-30) });
    const primo = await iscriviOspite(ev, 'Ospite Primo', 'primo@esempio.it');
    const secondo = await iscriviOspite(ev, 'Ospite Secondo', 'secondo@esempio.it');
    const terzo = await iscriviOspite(ev, 'Ospite Terzo', 'terzo@esempio.it');
    // ordine di arrivo diverso dall'ordine degli id; il secondo si è disiscritto
    const quando = [
      [primo, '2026-01-02 09:00:00'],
      [secondo, '2026-01-03 09:00:00'],
      [terzo, '2026-01-01 09:00:00'],
    ] as const;
    for (const [id, creato] of quando)
      await env.DB.prepare('UPDATE iscrizioni SET creato = ? WHERE id = ?').bind(creato, id).run();
    await env.DB.prepare("UPDATE iscrizioni SET disdetto = '2026-01-04 09:00:00' WHERE id = ?").bind(secondo).run();
    // fuori dalla finestra del giro automatico
    expect(await usciteDaAllineare(env.DB)).not.toContain(ev);
    const g = googleFinto();
    vi.stubGlobal('fetch', g.f);
    const r = await chiama(`/api/admin/eventi/${ev}/foglio`, { method: 'POST', cookie: d });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, foglio_id: 'FILE1' });
    const x = unico(g);
    expect(x.righe.slice(1).map((q) => [q[3], q[13]])).toEqual([
      ['Ospite Terzo', 'Iscritto'],
      ['Ospite Primo', 'Iscritto'],
      ['Ospite Secondo', 'Disdetto'],
    ]);
    expect([...x.barrate]).toEqual([4]);
  });

  it('niente foglio per una bozza', async () => {
    const d = await creaDirettivo();
    const ev = await uscita({ bozza: 1 });
    const g = googleFinto();
    vi.stubGlobal('fetch', g.f);
    const r = await chiama(`/api/admin/eventi/${ev}/foglio`, { method: 'POST', cookie: d });
    expect(r.status).toBe(400);
    expect(((await r.json()) as { errore: string }).errore).toContain("Pubblica prima l'uscita");
    expect(g.file.size).toBe(0);
  });

  it('il pannello del direttivo vede link ed errore, e può riprovare', async () => {
    const d = await creaDirettivo();
    const ev = await uscita();
    await env.DB.prepare(
      "INSERT INTO fogli_uscite (evento_id, file_id, errore) VALUES (?, 'FILEX', 'Google Fogli: errore 500')",
    )
      .bind(ev)
      .run();
    const elenco = await (await chiama('/api/admin/eventi', { cookie: d })).json<Record<string, unknown>[]>();
    expect(elenco.find((e) => e.id === ev)).toMatchObject({
      foglio_id: 'FILEX',
      foglio_errore: 'Google Fogli: errore 500',
    });
    const g = googleFinto();
    vi.stubGlobal('fetch', g.f);
    const r = await chiama(`/api/admin/eventi/${ev}/foglio`, { method: 'POST', cookie: d });
    // FILEX non esiste nel Drive finto: il sito ne crea uno nuovo
    expect(r.status).toBe(200);
    expect(
      await env.DB.prepare('SELECT errore FROM fogli_uscite WHERE evento_id = ?').bind(ev).first('errore'),
    ).toBeNull();
    const s = await creaSocio(d, 'altro@esempio.it');
    const vietato = await chiama(`/api/admin/eventi/${ev}/foglio`, { method: 'POST', cookie: s.cookie });
    expect(vietato.status).toBe(403);
  });
});
