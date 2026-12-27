import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copiaSuiFogli, leggiEsito, scriviCopia } from '../../src/worker/copia-fogli';
import { voceRegistro } from '../../src/worker/registro';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Spec registro-direttivo, "Copia sui Fogli Google" (change strumenti-direttivo,
// gruppo 6). Dati inventati, Sheets API finta.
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

/** Foglio della vecchia app finto: schede esistenti, richieste ricevute, valori scritti. */
function foglioFinto(schede: Record<string, unknown[][]>, opz: { rotto?: boolean; righe?: number } = {}) {
  const richieste: { url: string; corpo?: unknown }[] = [];
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = decodeURIComponent(String(input));
    if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    const corpo: unknown = init?.body ? JSON.parse(String(init.body)) : undefined;
    richieste.push({ url, corpo });
    if (opz.rotto) return new Response('errore', { status: 500 });
    if (url.includes('fields=sheets.properties'))
      return Response.json({
        sheets: Object.keys(schede).map((title) => ({
          properties: { title, gridProperties: { rowCount: opz.righe ?? 1000, columnCount: 26 } },
        })),
      });
    if (url.includes('values:batchGet')) {
      const ranges = new URL(String(input)).searchParams.getAll('ranges');
      return Response.json({
        valueRanges: ranges.map((r) => ({ values: schede[/^'(.+)'!/.exec(r)?.[1] ?? ''] ?? [] })),
      });
    }
    return Response.json({});
  });
  return { f: f as unknown as typeof fetch, richieste };
}

const VECCHIE = {
  Tessere: [['chiave', 'tessera', 'socio', 'preparata', 'consegnata', 'aggiornato_il', 'aggiornato_da']],
  Note: [['chiave', 'tessera', 'socio', 'nota', 'aggiornato_il', 'aggiornato_da']],
  Solleciti: [['chiave', 'tessera', 'socio', 'canale', 'data_sollecito', 'aggiornato_il', 'aggiornato_da']],
  Log: [['quando', 'chi', 'tipo', 'chiave', 'valore']],
};

beforeEach(async () => {
  await svuota();
  await env.DB.prepare("DELETE FROM impostazioni WHERE chiave LIKE 'copia_fogli_%'").run();
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLIO_DIRETTIVO_ID = 'VECCHIA';
});
afterEach(() => {
  delete segreti.FOGLIO_DIRETTIVO_ID;
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
});

const idDirettivo = async () =>
  (await env.DB.prepare("SELECT id FROM utenti WHERE ruolo = 'direttivo'").first<number>('id')) ?? 0;

describe('copia sui Fogli', () => {
  it('crea solo le schede Sito_ che mancano, svuota e riscrive solo quelle, in RAW, con nota e chi', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const io = await idDirettivo();
    await env.DB.batch([
      env.DB.prepare("UPDATE utenti SET numero_tessera = '42' WHERE id = ?").bind(s.id),
      env.DB.prepare(
        'INSERT INTO schede_soci (utente_id, tessera_preparata, tessera_consegnata, nota, aggiornato_da) VALUES (?, 1, 0, ?, ?)',
      ).bind(s.id, 'Chiamare la sera', io),
      env.DB.prepare(
        "INSERT INTO solleciti (utente_id, canale, autore_id, creato) VALUES (?, 'whatsapp', ?, '2026-11-02 10:00:00')",
      ).bind(s.id, io),
      voceRegistro(env.DB, io, 'nota', 'Mario Socio'),
    ]);
    const { f, richieste } = foglioFinto({ ...VECCHIE, Sito_Tessere: [] });
    await scriviCopia(env, f, '2026-12-13 10:00:00');

    const aggiunte = richieste.find((r) => r.url.endsWith(':batchUpdate'))?.corpo as {
      requests: { addSheet: { properties: { title: string } } }[];
    };
    const titoli = aggiunte.requests.map((r) => r.addSheet.properties.title);
    expect(titoli).not.toContain('Sito_Tessere');
    expect(titoli).toContain('Sito_Note');
    expect(titoli.every((t) => t.startsWith('Sito_'))).toBe(true);

    // prima si scrive, poi si svuota solo quello che avanza nelle schede che c'erano già
    const ordine = richieste.map((r) => r.url).filter((u) => /values:batch(Update|Clear)/.test(u));
    expect(ordine.map((u) => (u.includes('Clear') ? 'svuota' : 'scrivi'))).toEqual(['scrivi', 'svuota']);
    const svuotate = (richieste.find((r) => r.url.includes('values:batchClear'))?.corpo as { ranges: string[] }).ranges;
    expect(svuotate.every((r) => r.startsWith("'Sito_Tessere'!"))).toBe(true);
    expect(svuotate).toContain("'Sito_Tessere'!A3:Z1000");

    const scritte = richieste.find((r) => r.url.includes('values:batchUpdate'))?.corpo as {
      valueInputOption: string;
      data: { range: string; values: unknown[][] }[];
    };
    expect(scritte.valueInputOption).toBe('RAW');
    const scheda = (n: string) => scritte.data.find((x) => x.range === `'${n}'!A1`)?.values ?? [];
    expect(scheda('Sito_Note')[0]).toEqual(['chiave', 'tessera', 'socio', 'nota', 'aggiornato_il', 'aggiornato_da']);
    expect(scheda('Sito_Note')[1]?.slice(1, 4)).toEqual(['42', 'Socio Mario', 'Chiamare la sera']);
    expect(scheda('Sito_Note')[1]?.[5]).toBeTruthy();
    expect(scheda('Sito_Tessere')[1]?.slice(3, 5)).toEqual(['SI', 'NO']);
    expect(scheda('Sito_Solleciti')[1]?.slice(3, 5)).toEqual(['whatsapp', '02/11/2026']);
    expect(JSON.stringify(scheda('Sito_Log'))).not.toContain('Chiamare');
  });

  // spec privacy "Dati del profilo fuori dai Fogli Google" (change area-socio-arricchita)
  it('le schede Sito_ non contengono contatto di emergenza, zona di partenza, avatar né richieste sui dati', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await env.DB.prepare(
      `UPDATE utenti SET numero_tessera = '42', emergenza_nome = 'Zia Emergenza', emergenza_telefono = '3330009999',
       zona_partenza = 'Borgo Inventato', avatar = 'v3:f:2:curly:3:none:sun:cap:1:2:risata:piccolo:3:1:borraccia:vetta:corti:2:1'
       WHERE id = ?`,
    )
      .bind(s.id)
      .run();
    await env.DB.prepare('INSERT INTO schede_soci (utente_id, tessera_preparata, nota) VALUES (?, 1, ?)')
      .bind(s.id, 'Nota qualsiasi')
      .run();
    // richiesta sui dati gestita: né la richiesta né la sua voce di registro vanno sui fogli
    await chiama('/api/profilo/richiesta-dati', {
      method: 'POST',
      cookie: s.cookie,
      body: { tipo: 'correzione', testo: 'Testo Richiesta Inventato' },
    });
    const rd = await env.DB.prepare('SELECT id FROM richieste_dati').first<{ id: number }>();
    await chiama(`/api/admin/richieste-dati/${rd?.id}/gestita`, { method: 'POST', cookie: d });
    const { f, richieste } = foglioFinto({ ...VECCHIE });
    await scriviCopia(env, f, '2026-12-13 10:00:00');
    const tutto = JSON.stringify(richieste.map((r) => r.corpo));
    expect(tutto).toContain('Nota qualsiasi');
    for (const dato of [
      'Zia Emergenza',
      '3330009999',
      'Borgo Inventato',
      'v3:f:2:curly',
      'Testo Richiesta',
      'Correzione',
    ])
      expect(tutto).not.toContain(dato);
  });

  it('se Google non risponde la nota resta e resta l’ora dell’ultima copia riuscita', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    await env.DB.prepare('INSERT INTO schede_soci (utente_id, nota) VALUES (?, ?)').bind(s.id, 'Nota').run();
    expect((await copiaSuiFogli(env, { subito: true, f: foglioFinto(VECCHIE).f })).errore).toBeUndefined();
    const prima = await leggiEsito(env.DB);
    const e = await copiaSuiFogli(env, { subito: true, f: foglioFinto(VECCHIE, { rotto: true }).f });
    expect(e.errore).toContain('500');
    expect(e.ultima).toBe(prima.ultima);
    expect(await env.DB.prepare('SELECT nota FROM schede_soci').first('nota')).toBe('Nota');
  });

  it('dopo un salvataggio non copia due volte nello stesso minuto: segna che ne serve un’altra', async () => {
    await creaDirettivo();
    const { f, richieste } = foglioFinto(VECCHIE);
    await copiaSuiFogli(env, { f });
    const n = richieste.length;
    expect((await copiaSuiFogli(env, { f })).sospesa).toBe(true);
    expect(richieste.length).toBe(n);
  });

  it('al giro orario riscrive solo se i dati sono cambiati, dopo un errore o dopo quasi un giorno', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const giro = async (rotto = false) => {
      const g = foglioFinto(VECCHIE, { rotto });
      const e = await copiaSuiFogli(env, { subito: true, seCambiata: true, f: g.f });
      return { e, chiamate: g.richieste.length };
    };
    const prima = await giro();
    expect(prima.chiamate).toBeGreaterThan(0);
    expect(await giro()).toEqual({ e: prima.e, chiamate: 0 });
    // il pulsante Copia ora riscrive sempre
    const { f, richieste } = foglioFinto(VECCHIE);
    await copiaSuiFogli(env, { subito: true, f });
    expect(richieste.length).toBeGreaterThan(0);

    await env.DB.prepare('INSERT INTO schede_soci (utente_id, nota) VALUES (?, ?)').bind(s.id, 'Nota').run();
    expect((await giro(true)).e.errore).toContain('500');
    // la copia fallita si rifà anche se i dati tornano quelli dell'ultima riuscita
    await env.DB.prepare('DELETE FROM schede_soci').run();
    expect((await giro()).chiamate).toBeGreaterThan(0);
    expect((await giro()).chiamate).toBe(0);

    await env.DB.prepare(
      "UPDATE impostazioni SET aggiornato = datetime('now', '-24 hours') WHERE chiave = 'copia_fogli_impronta'",
    ).run();
    expect((await giro()).chiamate).toBeGreaterThan(0);
  });

  it('senza secret la copia è spenta; i soci ricevono 403', async () => {
    delete segreti.FOGLIO_DIRETTIVO_ID;
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    // toMatchObject e non toEqual: una copia in background di un test precedente (waitUntil) può finire dopo il
    // beforeEach e lasciare "errore" e "tentativo" dell'ultimo giro; qui conta che la copia risulti spenta.
    expect(await (await chiama('/api/admin/copia-fogli', { cookie: d })).json()).toMatchObject({ configurato: false });
    expect((await chiama('/api/admin/copia-fogli', { method: 'POST', cookie: d })).status).toBe(400);
    expect((await chiama('/api/admin/copia-fogli', { cookie: s.cookie })).status).toBe(403);
  });
});
