import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  annoQuota,
  colonne,
  dataFoglio,
  leggiImpostazioniSito,
  leggiRighe,
  lettera,
  sincronizzaSoci,
} from '../../src/worker/soci-foglio';
import { type CopiaFinta, rispostaDrive } from './drive-finto';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Spec sincronizzazione-soci (change sincronizzazione-soci). Dati inventati, Sheets API finta.
const segreti = env as unknown as Record<string, string | undefined>;
/** Copie di sicurezza fatte dal sito prima di scrivere (change libro-soci-dal-sito). */
let copie: CopiaFinta[] = [];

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
    const d = rispostaDrive(url, init, copie);
    if (d) return d;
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
  segreti.BACKUP_CARTELLA = 'BACKUP';
  copie = [];
});
afterEach(() => {
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  delete segreti.FOGLIO_SOCI_ID;
  delete segreti.FOGLIO_SOCI_SCHEDA;
  delete segreti.BACKUP_CARTELLA;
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

  it('chi è disattivato dal direttivo resta disattivato finché non lo riattiva il direttivo', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const valori = [INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it', '', '', '', '2025']];
    await sincronizzaSoci(env, foglioFinto(valori));
    const id = (await utente('mario@esempio.it'))?.id as number;
    const cambia = (attivo: number) =>
      chiama(`/api/admin/soci/${id}`, { method: 'POST', cookie: dir, body: { attivo } });
    expect((await cambia(0)).status).toBe(200);
    (valori[1] as string[])[6] = '2026';
    expect(await sincronizzaSoci(env, foglioFinto(valori))).toMatchObject({ aggiornati: 1 });
    expect(await utente('mario@esempio.it')).toMatchObject({
      attivo: 0,
      disattivato_da: 'direttivo',
      quota_anno: 2026,
    });
    // un altro giro non ha niente da cambiare
    expect(await sincronizzaSoci(env, foglioFinto(valori))).toMatchObject({ aggiornati: 0 });
    // cambiare un altro campo dal pannello non tocca il motivo
    await chiama(`/api/admin/soci/${id}`, { method: 'POST', cookie: dir, body: { tessera: 'sostenitore' } });
    expect(await utente('mario@esempio.it')).toMatchObject({ attivo: 0, disattivato_da: 'direttivo' });
    // riattivato: da qui in poi comanda di nuovo il foglio
    await cambia(1);
    expect(await utente('mario@esempio.it')).toMatchObject({ attivo: 1, disattivato_da: null, disattivato: null });
    const riga = valori.pop() as string[];
    valori.push(['Verdi', 'Ugo', 'ugo@esempio.it']);
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(await utente('mario@esempio.it')).toMatchObject({ attivo: 0, disattivato_da: 'foglio' });
    valori.push(riga);
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(await utente('mario@esempio.it')).toMatchObject({ attivo: 1, disattivato_da: null });
  });

  it('un membro del direttivo disattivato non torna attivo con il foglio', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const s = await creaSocio(dir, 'ex@esempio.it');
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { direttivo: true } });
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { attivo: 0 } });
    await sincronizzaSoci(env, foglioFinto([INTESTAZIONE, ['Socio', 'Mario', 'ex@esempio.it']]));
    expect((await utente('ex@esempio.it'))?.attivo).toBe(0);
    const login = await chiama('/api/login', {
      method: 'POST',
      body: { email: 'ex@esempio.it', password: s.password },
    });
    expect(login.status).toBe(401);
  });

  it('chi esce dal foglio perde le sessioni aperte', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const s = await creaSocio(dir, 'mario@esempio.it');
    const valori = [INTESTAZIONE, ['Socio', 'Mario', 'mario@esempio.it'], ['Verdi', 'Ugo', 'ugo@esempio.it']];
    await sincronizzaSoci(env, foglioFinto(valori));
    const io = async () => (await (await chiama('/api/me', { cookie: s.cookie })).json<{ utente: unknown }>()).utente;
    expect(await io()).not.toBeNull();
    await sincronizzaSoci(env, foglioFinto([INTESTAZIONE, ['Verdi', 'Ugo', 'ugo@esempio.it']]));
    await sincronizzaSoci(env, foglioFinto(valori));
    expect((await utente('mario@esempio.it'))?.attivo).toBe(1);
    expect(await io()).toBeNull();
  });

  it('foglio senza soci validi: niente disattivato, errore nel riepilogo', async () => {
    await sincronizzaSoci(env, foglioFinto([INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it']]));
    const r = await sincronizzaSoci(env, foglioFinto([INTESTAZIONE]));
    expect(r?.errore).toMatch(/nessun socio valido/);
    expect((await utente('mario@esempio.it'))?.attivo).toBe(1);
  });

  it('troppi soci spariti dal foglio: nessuno disattivato, errore e avviso al direttivo', async () => {
    const valori = [INTESTAZIONE];
    for (let i = 0; i < 20; i++) valori.push(['Socio', `N${i}`, `socio${i}@esempio.it`]);
    await sincronizzaSoci(env, foglioFinto(valori));
    // il foglio torna con 12 righe: 8 spariti su 20 attivi, sopra la soglia di 5
    const r = await sincronizzaSoci(env, foglioFinto(valori.slice(0, 13)));
    expect(r?.disattivati).toBe(0);
    expect(r?.errore).toMatch(/farebbe disattivare 8 soci su 20/);
    expect((await utente('socio19@esempio.it'))?.attivo).toBe(1);
    const avviso = await env.DB.prepare(
      "SELECT messaggio FROM errori_sito WHERE messaggio LIKE 'Foglio soci:%'",
    ).first();
    expect(avviso).not.toBeNull();
    // il direttivo ha controllato il foglio e conferma: "Disattiva comunque"
    const f = await sincronizzaSoci(env, foglioFinto(valori.slice(0, 13)), { forzaDisattivazioni: true });
    expect(f?.disattivati).toBe(8);
    expect(f?.errore).toBeUndefined();
    const u = await env.DB.prepare('SELECT attivo, disattivato FROM utenti WHERE email = ?')
      .bind('socio19@esempio.it')
      .first<{ attivo: number; disattivato: string | null }>();
    expect(u?.attivo).toBe(0);
    expect(u?.disattivato).not.toBeNull();
    // torna nel foglio: riattivato e senza data di disattivazione
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(
      await env.DB.prepare('SELECT attivo, disattivato FROM utenti WHERE email = ?').bind('socio19@esempio.it').first(),
    ).toEqual({ attivo: 1, disattivato: null });
  });

  it('pochi soci spariti restano sotto la soglia e vengono disattivati', async () => {
    const valori = [INTESTAZIONE];
    for (let i = 0; i < 20; i++) valori.push(['Socio', `N${i}`, `socio${i}@esempio.it`]);
    await sincronizzaSoci(env, foglioFinto(valori));
    const r = await sincronizzaSoci(env, foglioFinto(valori.slice(0, 16)));
    expect(r?.disattivati).toBe(5);
    expect(r?.errore).toBeUndefined();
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

  it('un socio nuovo disattivato dal direttivo entra nel foglio solo dopo la riattivazione', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const s = await creaSocio(dir, 'nuovo@esempio.it', { cambia: false });
    const cambia = (attivo: number) =>
      chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { attivo } });
    await cambia(0);
    const valori = [INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it']];
    expect(await sincronizzaSoci(env, foglioFinto(valori))).toMatchObject({ scritti: 0 });
    expect(valori).toHaveLength(2);
    expect((await utente('nuovo@esempio.it'))?.attivo).toBe(0);
    await cambia(1);
    expect(await sincronizzaSoci(env, foglioFinto(valori))).toMatchObject({ scritti: 1 });
    expect((await utente('nuovo@esempio.it'))?.attivo).toBe(1);
  });

  it('senza cartella di backup non scrive nulla e lo dice nella modifica (change libro-soci-dal-sito)', async () => {
    delete segreti.BACKUP_CARTELLA;
    const dir = await creaDirettivo('presidente@esempio.it');
    await creaSocio(dir, 'nuovo@esempio.it', { cambia: false });
    const valori = [INTESTAZIONE, ['Rossi', 'Mario', 'mario@esempio.it']];
    const r = await sincronizzaSoci(env, foglioFinto(valori));
    expect(r).toMatchObject({ scritti: 0, disattivati: 0 });
    expect(valori).toHaveLength(2);
    const el = await (
      await chiama('/api/admin/foglio-soci', { cookie: dir })
    ).json<{ modifiche: { stato: string; errore: string }[] }>();
    expect(el.modifiche).toEqual([
      expect.objectContaining({ stato: 'approvata', errore: expect.stringMatching(/backup non configurato/) }),
    ]);
    expect(copie).toEqual([]);
  });

  it("il telefono approvato va nella riga della persona, non nell'ultima con la stessa email", async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const valori = [
      INTESTAZIONE,
      ['Socio', 'Mario', 'casa@esempio.it', '333', '', 'Partecipante', '2025'],
      ['Socio', 'Mario', 'casa@esempio.it', '333', '', 'Partecipante', '2026'],
      ['Socia', 'Anna', 'casa@esempio.it', '777', '', 'Partecipante', '2026'],
    ];
    const s = await creaSocio(dir, 'casa@esempio.it');
    await sincronizzaSoci(env, foglioFinto(valori));
    const chiedi = (telefono: string) =>
      env.DB.prepare(
        "INSERT INTO modifiche_foglio (utente_id, campo, valore, stato) SELECT id, 'telefono', ?, 'approvata' FROM utenti WHERE email = 'casa@esempio.it'",
      )
        .bind(telefono)
        .run();
    expect(s.cookie).toBeTruthy();
    await chiedi('444');
    expect((await sincronizzaSoci(env, foglioFinto(valori)))?.scritti).toBe(1);
    expect(valori.slice(1).map((r) => r[3])).toEqual(['333', '444', '777']);

    // il nome nel foglio è cambiato: non si scrive finché non torna
    (valori[1] ?? [])[1] = (valori[2] ?? [])[1] = 'Luca';
    await chiedi('555');
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(valori.slice(1).map((r) => r[3])).toEqual(['333', '444', '777']);
    expect(
      await env.DB.prepare("SELECT errore FROM modifiche_foglio WHERE stato = 'approvata'").first('errore'),
    ).toMatch(/altro nome/);
  });

  // change dati-soci-coerenti: il foglio ha ancora il numero vecchio
  it('telefono approvato ma non ancora scritto nel foglio: il sito tiene quello approvato', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const valori = [INTESTAZIONE, ['Socio', 'Mario', 'socio@esempio.it', '333', '', 'Partecipante', '2025']];
    const s = await creaSocio(dir, 'socio@esempio.it');
    await sincronizzaSoci(env, foglioFinto(valori));
    await chiama('/api/profilo', { method: 'POST', cookie: s.cookie, body: { telefono: '444' } });
    const id = await env.DB.prepare("SELECT id FROM modifiche_foglio WHERE stato = 'in_attesa'").first('id');
    await chiama(`/api/admin/modifiche-foglio/${id}/approva`, { method: 'POST', cookie: dir });
    delete segreti.BACKUP_CARTELLA; // senza backup il sito non scrive
    (valori[1] ?? [])[6] = '2026';
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(valori[1]?.[3]).toBe('333');
    expect(await utente('socio@esempio.it')).toMatchObject({ telefono: '444', quota_anno: 2026 });
    segreti.BACKUP_CARTELLA = 'BACKUP';
    await sincronizzaSoci(env, foglioFinto(valori));
    expect(valori[1]?.[3]).toBe('444');
    expect((await utente('socio@esempio.it'))?.telefono).toBe('444');
  });

  it('se la riga per il foglio non si salva non nasce nemmeno il socio, e si può riprovare', async () => {
    const dir = await creaDirettivo('presidente@esempio.it');
    const aggiungi = () =>
      chiama('/api/admin/soci', {
        method: 'POST',
        cookie: dir,
        body: { nome: 'Nuovo', cognome: 'Socio', email: 'nuovo@esempio.it' },
      });
    await env.DB.prepare(
      "CREATE TRIGGER guasto BEFORE INSERT ON modifiche_foglio BEGIN SELECT RAISE(ABORT, 'guasto'); END",
    ).run();
    try {
      expect((await aggiungi()).status).toBe(500);
    } finally {
      await env.DB.prepare('DROP TRIGGER guasto').run();
    }
    expect(await utente('nuovo@esempio.it')).toBeNull();
    expect((await aggiungi()).status).toBe(200);
    expect(await env.DB.prepare("SELECT COUNT(*) AS n FROM modifiche_foglio WHERE campo = 'nuovo'").first('n')).toBe(1);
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
  // change dati-soci-coerenti: D1 accetta al massimo 100 parametri per istruzione
  it('funziona anche con più di 100 volontari', async () => {
    segreti.FOGLIO_VOLONTARI_SCHEDA = 'Libro Volontari';
    const righe = Array.from({ length: 120 }, (_, i) => [`Cognome${i}`, `Nome${i}`, `v${i}@esempio.it`]);
    const soci = foglioFinto([INTESTAZIONE, ...righe]);
    const f = (async (input: RequestInfo | URL, init?: RequestInit) =>
      decodeURIComponent(String(input)).includes("'Libro Volontari'!")
        ? Response.json({ values: [['Cognome', 'Nome', 'Email'], ...righe] })
        : soci(input, init)) as typeof fetch;
    const r = await sincronizzaSoci(env, f);
    delete segreti.FOGLIO_VOLONTARI_SCHEDA;
    expect(r).toMatchObject({ creati: 120, volontari: 120 });
    expect(r?.errore).toBeUndefined();
  });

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
  it('riconosce le colonne del Libro Soci: e-mail contatto, tipo tessera, data tesseramento, numero e scadenza', () => {
    expect(colonne(LIBRO)).toEqual({
      numero: 0,
      tessera: 1,
      cognome: 2,
      nome: 3,
      telefono: 4,
      email: 5,
      quota: 10,
      scadenza: 11,
    });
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
        scadenza: '2027-01-25',
        numero: '1',
      },
    ]);
  });

  // spec sincronizzazione-soci, change strumenti-direttivo
  it('legge le date del foglio in più formati e scarta quelle impossibili', () => {
    expect(dataFoglio('15/03/2027')).toBe('2027-03-15');
    expect(dataFoglio('5/3/27')).toBe('2027-03-05');
    expect(dataFoglio('2027-03-15')).toBe('2027-03-15');
    expect(dataFoglio('46461')).toBe('2027-03-15');
    expect(dataFoglio('31/02/2027')).toBeNull();
    expect(dataFoglio('mai')).toBeNull();
  });

  // change quota-in-regola: l'anno di tesseramento si legge come le date della scadenza
  it("anno di quota da date con anno a due cifre, numeri data e testo con l'anno", () => {
    expect(annoQuota('29/01/26')).toBe(2026);
    expect(annoQuota('29/01/2026')).toBe(2026);
    expect(annoQuota('46051')).toBe(2026);
    expect(annoQuota('2026')).toBe(2026);
    expect(annoQuota('quota 2025')).toBe(2025);
    expect(annoQuota('')).toBeNull();
    expect(annoQuota('pagata')).toBeNull();
    const { soci } = leggiRighe([
      LIBRO,
      Object.assign(rigaLibro('9', 'NERI', 'ELENA', '333', 'elena@esempio.it'), { 10: '29/01/26', 11: '28/01/2027' }),
    ]);
    expect(soci[0]?.quota).toBe(2026);
  });

  it('il tipo di tessera non prende mai la colonna del numero', () => {
    expect(colonne(['Tessera n°', 'Nome', 'Cognome', 'Email'])).toEqual({ numero: 0, nome: 1, cognome: 2, email: 3 });
  });

  it('rinnovo con un nuovo numero di tessera: vale il numero della quota più recente', () => {
    const { soci } = leggiRighe([
      LIBRO,
      Object.assign(rigaLibro('45', 'ROSSI', 'MARIO', '333', 'm@esempio.it'), { 10: '10/01/2025', 11: '09/01/2026' }),
      Object.assign(rigaLibro('112', 'ROSSI', 'MARIO', '333', 'm@esempio.it'), { 10: '12/01/2026', 11: '11/01/2027' }),
    ]);
    expect(soci.map((x) => [x.numero, x.scadenza])).toEqual([['112', '2027-01-11']]);
  });

  it('salva scadenza e numero; avvisa delle colonne mancanti e dei soci senza scadenza', async () => {
    const cookie = await creaDirettivo();
    const libro = [
      LIBRO,
      rigaLibro('7', 'BIANCHI', 'ANNA', '333', 'anna@esempio.it'),
      Object.assign(rigaLibro('8', 'VERDI', 'LUCA', '333', 'luca@esempio.it'), { 11: '' }),
      Object.assign(rigaLibro('10', 'GIALLI', 'SARA', '333', 'sara@esempio.it'), { 10: '' }),
    ];
    const rie = await sincronizzaSoci(env, foglioFinto(libro));
    expect(rie?.errore).toBeUndefined();
    const anna = await env.DB.prepare(
      "SELECT scadenza, numero_tessera FROM utenti WHERE email = 'anna@esempio.it'",
    ).first();
    expect(anna).toEqual({ scadenza: '2027-01-25', numero_tessera: '7' });
    const stato = (await (await chiama('/api/admin/foglio-soci', { cookie })).json()) as {
      avvisi: { colonneMancanti: string[]; senzaScadenza: string[]; senzaQuota: string[] };
    };
    expect(stato.avvisi.colonneMancanti).toEqual([]);
    // il direttivo creato a mano non è nel foglio e non ha scadenza: compare con il nome
    expect(stato.avvisi.senzaScadenza).toContain('n° 8');
    expect(stato.avvisi.senzaScadenza).not.toContain('n° 7');
    // data di tesseramento vuota: avviso con il numero di tessera (change quota-in-regola)
    expect(stato.avvisi.senzaQuota).toContain('n° 10');
    expect(stato.avvisi.senzaQuota).not.toContain('n° 7');

    // foglio senza le colonne di scadenza e numero: la sincronizzazione va avanti e lo segnala
    await sincronizzaSoci(
      env,
      foglioFinto([INTESTAZIONE, ['Bianchi', 'Anna', 'anna@esempio.it', '333', '', '', '2026']]),
    );
    const dopo = (await (await chiama('/api/admin/foglio-soci', { cookie })).json()) as {
      avvisi: { colonneMancanti: string[] };
    };
    expect(dopo.avvisi.colonneMancanti).toEqual(['Data scadenza', 'Tessera n°']);
    // la scadenza già letta resta se la colonna sparisce
    expect(await env.DB.prepare("SELECT scadenza FROM utenti WHERE email = 'anna@esempio.it'").first('scadenza')).toBe(
      '2027-01-25',
    );
  });

  /** Due fogli finti: il Libro Soci (con formule nella riga 2) e le risposte del modulo, dove va il telefono. */
  function fogliConFormule(libro: string[][], risposte: string[][]) {
    const scritture: string[] = [];
    const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = decodeURIComponent(String(input));
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      const d = rispostaDrive(url, init, copie);
      if (d) return d;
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
      // prima di scrivere, una copia di ciascuno dei due file (change libro-soci-dal-sito)
      expect(copie.map((c) => c.file)).toEqual(['FOGLIO', 'ISCR']);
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

// Change beta-avviso-costruzione: scheda "Sito" con l'interruttore dell'avviso della beta.
describe('scheda Sito del foglio soci', () => {
  it('legge Avviso o Protezione; tutto ciò che non è spento vale come acceso; la parola non si legge più', () => {
    expect(
      leggiImpostazioniSito([
        ['Avviso', 'OFF'],
        ['Parola segreta', ' Rifugio '],
      ]),
    ).toEqual({ protezione: false });
    for (const v of ['ON', 'on', 'Sì', 'ONN', ''])
      expect(leggiImpostazioniSito([['protezione', v]]).protezione, v).toBe(true);
    for (const v of ['off', 'No', '0']) expect(leggiImpostazioniSito([['AVVISO', v]]).protezione, v).toBe(false);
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

  it('copia l’interruttore e cancella l’impronta della vecchia parola', async () => {
    await env.DB.prepare("INSERT INTO impostazioni (chiave, valore) VALUES ('beta_parola', 'impronta vecchia')").run();
    await sincronizzaSoci(
      env,
      conScheda([
        ['Avviso', 'ON'],
        ['Parola segreta', 'Rifugio Segreto'],
      ]),
    );
    expect((await valore('beta_protezione'))?.valore).toBe('1');
    expect(await valore('beta_parola')).toBeNull();
    const tutto = await env.DB.prepare('SELECT valore FROM impostazioni').all<{ valore: string }>();
    expect(JSON.stringify(tutto.results).toLowerCase()).not.toContain('rifugio');
  });

  it('scheda assente: restano gli ultimi valori e i soci si sincronizzano lo stesso', async () => {
    await sincronizzaSoci(env, conScheda([['Protezione', 'OFF']]));
    const r = await sincronizzaSoci(env, conScheda(null));
    expect(r?.errore).toBeUndefined();
    expect(r?.letti).toBe(1);
    expect((await valore('beta_protezione'))?.valore).toBe('0');
  });
});
