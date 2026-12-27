import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BASE, chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';
import { codiceFiscaleNumericoValido } from '../../src/shared/codice-fiscale';
import type { RicevutaElenco } from '../../src/shared/ricevute-doc';
import { oggiRoma } from '../../src/shared/testo';
import { controllaModulo, pulisciRicevute } from '../../src/worker/rotte/ricevute';
import { datiFiscaliDaRighe } from '../../src/worker/soci-foglio';
import { IMMAGINI } from '../../src/worker/pdf/risorse';

// Scenari della spec ricevute (change ricevute-direttivo). Solo dati inventati: nessun socio vero.

const esportaDati = async (cookie: string) =>
  (await chiama('/api/profilo/dati', { cookie })).json<Record<string, unknown>>();

const segreti = env as unknown as Record<string, string | undefined>;
const ANNO = oggiRoma().slice(2, 4);
const OGGI = oggiRoma();

beforeEach(svuota);

const accendi = (cookie: string, acceso = true) =>
  chiama('/api/admin/impostazioni/funzioni', { method: 'PUT', cookie, body: { chiave: 'ricevute', acceso } });

async function pronto(): Promise<string> {
  const dir = await creaDirettivo();
  expect((await accendi(dir)).status).toBe(200);
  const r = await chiama('/api/admin/ricevute/impostazioni', {
    method: 'PUT',
    cookie: dir,
    body: { presidente: 'Presidente Uno', delibera: '2023-12-21' },
  });
  expect(r.status).toBe(200);
  return dir;
}

const donazione = (extra: Record<string, unknown> = {}) => ({
  tipo: 'donazione',
  nome: 'Mario',
  cognome: 'Rossi',
  codice_fiscale: 'RSSMRA80A01H501U',
  indirizzo: 'Via Roma 1, 55100 Lucca (LU)',
  versamento: OGGI,
  importo_cent: 5000,
  mezzo: 'bonifico',
  ...extra,
});

const quota = (extra: Record<string, unknown> = {}) => ({
  tipo: 'quota',
  nome: 'Mario',
  cognome: 'Rossi',
  numero_tessera: '123',
  tessera: 'partecipante',
  anno_sociale: '2026/27',
  versamento: OGGI,
  importo_cent: 1500,
  mezzo: 'bonifico',
  ...extra,
});

async function emetti(cookie: string, body: unknown): Promise<RicevutaElenco> {
  const r = await chiama('/api/admin/ricevute', { method: 'POST', cookie, body });
  expect(r.status).toBe(200);
  return (await r.json<{ ricevuta: RicevutaElenco }>()).ricevuta;
}

const testoPdf = async (r: Response) =>
  [...new TextDecoder('latin1').decode(await r.arrayBuffer()).matchAll(/<([0-9a-f]+)> Tj/g)]
    .map((m) => (m[1]?.match(/../g) ?? []).map((h) => String.fromCharCode(parseInt(h, 16))).join(''))
    .join(' ');

describe('interruttore e permessi', () => {
  it('Interruttore mai toccato: 404', async () => {
    const dir = await creaDirettivo();
    expect((await chiama('/api/admin/ricevute', { cookie: dir })).status).toBe(404);
    expect((await chiama('/api/admin/ricevute/impostazioni', { cookie: dir })).status).toBe(404);
  });

  it('Socio senza permessi: 403 con l’interruttore acceso', async () => {
    const dir = await pronto();
    const { cookie } = await creaSocio(dir);
    const r = await chiama('/api/admin/ricevute', { cookie });
    expect(r.status).toBe(403);
  });
});

describe('emissione e numeri', () => {
  it('Prima donazione dell’anno e serie separate', async () => {
    const dir = await pronto();
    expect((await emetti(dir, donazione())).numero).toBe(`01/${ANNO}-D`);
    expect((await emetti(dir, quota())).numero).toBe(`01/${ANNO}-A`);
    expect((await emetti(dir, quota())).numero).toBe(`02/${ANNO}-A`);
    expect((await emetti(dir, donazione())).numero).toBe(`02/${ANNO}-D`);
  });

  it('Doppia emissione nello stesso istante: numeri diversi', async () => {
    const dir = await pronto();
    const [a, b] = await Promise.all([emetti(dir, donazione()), emetti(dir, donazione())]);
    expect(new Set([a.numero, b.numero])).toEqual(new Set([`01/${ANNO}-D`, `02/${ANNO}-D`]));
  });

  it('Anteprima: nessun numero usato e registro invariato', async () => {
    const dir = await pronto();
    const r = await chiama('/api/admin/ricevute/anteprima', { method: 'POST', cookie: dir, body: donazione() });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/pdf');
    expect(await testoPdf(r)).toContain('ANTEPRIMA');
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM ricevute').first('n')).toBe(0);
    expect(
      await env.DB.prepare("SELECT COUNT(*) AS n FROM registro_direttivo WHERE azione = 'ricevuta'").first('n'),
    ).toBe(0);
    expect((await emetti(dir, donazione())).numero).toBe(`01/${ANNO}-D`);
  });

  it('Senza presidente non si emette', async () => {
    const dir = await creaDirettivo();
    await accendi(dir);
    const r = await chiama('/api/admin/ricevute', { method: 'POST', cookie: dir, body: donazione() });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('presidente');
  });

  it('Donatore che non è socio, con il codice fiscale scritto a mano', async () => {
    const dir = await pronto();
    const n = await emetti(dir, donazione({ utente_id: null }));
    expect(n.nome).toBe('Mario');
    const riga = await env.DB.prepare('SELECT utente_id, codice_fiscale FROM ricevute').first();
    expect(riga).toEqual({ utente_id: null, codice_fiscale: 'RSSMRA80A01H501U' });
  });
});

describe('codice fiscale', () => {
  it('Codice fiscale mancante per una donazione con bonifico', async () => {
    const dir = await pronto();
    const r = await chiama('/api/admin/ricevute', {
      method: 'POST',
      cookie: dir,
      body: donazione({ codice_fiscale: '' }),
    });
    expect(r.status).toBe(400);
    expect((await r.json<{ campo: string }>()).campo).toBe('codice_fiscale');
  });

  it('Codice fiscale sbagliato', async () => {
    const dir = await pronto();
    const r = await chiama('/api/admin/ricevute', {
      method: 'POST',
      cookie: dir,
      body: donazione({ codice_fiscale: 'RSSMRA80A01H501X' }),
    });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toBe('Il codice fiscale non è valido');
  });

  it('Contanti senza codice fiscale ed enti con codice numerico', () => {
    expect('ok' in controllaModulo(donazione({ mezzo: 'contanti', codice_fiscale: '' }), OGGI)).toBe(true);
    expect(codiceFiscaleNumericoValido('92073950468')).toBe(true);
    expect('ok' in controllaModulo(donazione({ cognome: '', codice_fiscale: '92073950468' }), OGGI)).toBe(true);
    expect('ok' in controllaModulo(donazione({ cognome: '' }), OGGI)).toBe(false);
  });

  it('Importi, date e tessera controllati', () => {
    const e = (x: Record<string, unknown>) => {
      const r = controllaModulo(x, OGGI);
      return 'campo' in r ? r.campo : 'ok';
    };
    expect(e(donazione({ importo_cent: 0 }))).toBe('importo');
    expect(e(donazione({ importo_cent: 10_000_001 }))).toBe('importo');
    expect(e(donazione({ versamento: '2999-01-01' }))).toBe('versamento');
    expect(e(donazione({ versamento: '2027-02-30' }))).toBe('versamento');
    expect(e(quota({ tessera: 'volontario' }))).toBe('tessera');
    expect(e(quota({ anno_sociale: 'x' }))).toBe('anno_sociale');
    expect(e(donazione({ mezzo: 'paypal' }))).toBe('mezzo');
  });
});

describe('PDF, registro e annullamento', () => {
  it('Donazione con bonifico: PDF da scaricare con i testi della spec', async () => {
    const dir = await pronto();
    const n = await emetti(dir, donazione());
    const r = await chiama(`/api/admin/ricevute/${n.id}/pdf`, { cookie: dir });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-disposition')).toBe(`attachment; filename="Ricevuta 01-${ANNO}-D.pdf"`);
    expect(r.headers.get('cache-control')).toContain('no-store');
    const t = await testoPdf(r);
    expect(t).toContain('cinquanta/00 euro');
    expect(t).toContain('Presidente Uno');
  });

  it('Emissione registrata senza codice fiscale né importo', async () => {
    const dir = await pronto();
    await emetti(dir, quota());
    const v = await env.DB.prepare(
      "SELECT oggetto, dettaglio FROM registro_direttivo WHERE azione = 'ricevuta'",
    ).first<{ oggetto: string; dettaglio: string }>();
    expect(v).toEqual({ oggetto: `Ricevuta 01/${ANNO}-A`, dettaglio: 'emessa' });
  });

  it('Ricevuta sbagliata: annullata resta, la nuova prende il numero dopo', async () => {
    const dir = await pronto();
    await emetti(dir, donazione());
    await emetti(dir, donazione());
    const terza = await emetti(dir, donazione());
    expect(
      (await chiama(`/api/admin/ricevute/${terza.id}/annulla`, { method: 'POST', cookie: dir, body: { motivo: '' } }))
        .status,
    ).toBe(400);
    const a = await chiama(`/api/admin/ricevute/${terza.id}/annulla`, {
      method: 'POST',
      cookie: dir,
      body: { motivo: 'importo sbagliato' },
    });
    expect(a.status).toBe(200);
    expect((await emetti(dir, donazione())).numero).toBe(`04/${ANNO}-D`);
    const elenco = await (await chiama('/api/admin/ricevute', { cookie: dir })).json<{ ricevute: RicevutaElenco[] }>();
    const annullata = elenco.ricevute.find((x) => x.id === terza.id);
    expect(annullata?.annullata).toBeTruthy();
    expect(annullata?.motivo).toBe('importo sbagliato');
    expect(JSON.stringify(elenco)).not.toContain('RSSMRA80A01H501U');
    const pdf = await chiama(`/api/admin/ricevute/${terza.id}/pdf`, { cookie: dir });
    expect(await testoPdf(pdf)).toContain('ANNULLATA');
    const di = await env.DB.prepare(
      "SELECT oggetto FROM registro_direttivo WHERE azione = 'ricevuta' AND dettaglio = 'annullata'",
    ).first('oggetto');
    expect(di).toBe(`Ricevuta 03/${ANNO}-D`);
    const seconda = await chiama(`/api/admin/ricevute/${terza.id}/annulla`, {
      method: 'POST',
      cookie: dir,
      body: { motivo: 'di nuovo' },
    });
    expect(seconda.status).toBe(400);
  });
});

describe('firma e presidente', () => {
  const caricaFirma = (cookie: string, dati: Uint8Array) =>
    exports.default.fetch(
      new Request(BASE + '/api/admin/ricevute/firma', {
        method: 'PUT',
        body: dati,
        headers: { cookie, 'content-type': 'image/jpeg' },
      }),
    );
  const jpeg = () => Uint8Array.from(atob(IMMAGINI.fascia.file), (x) => x.charCodeAt(0));

  it('Firma non impostata: riga vuota con il nome', async () => {
    const dir = await pronto();
    const n = await emetti(dir, donazione());
    const pdf = new TextDecoder('latin1').decode(
      await (await chiama(`/api/admin/ricevute/${n.id}/pdf`, { cookie: dir })).arrayBuffer(),
    );
    expect(pdf).not.toContain('/Im2');
  });

  it('Solo JPEG fino a 1 MB, in uno spazio privato', async () => {
    const dir = await pronto();
    expect((await caricaFirma(dir, new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).status).toBe(400);
    expect((await caricaFirma(dir, new Uint8Array(1024 * 1024 + 1))).status).toBe(400);
    expect((await caricaFirma(dir, jpeg())).status).toBe(200);
    const chiave = await env.DB.prepare(
      "SELECT valore FROM impostazioni WHERE chiave = 'ricevute_firma'",
    ).first<string>('valore');
    expect(chiave).toMatch(/^firme\/[0-9a-f]{64}\.jpg$/);
    expect((await chiama('/' + (chiave ?? ''))).status).not.toBe(200);
    const { cookie } = await creaSocio(dir);
    expect((await chiama('/api/admin/ricevute/firma', { cookie })).status).toBe(403);
    expect((await chiama('/api/admin/ricevute/firma', { cookie: dir })).status).toBe(200);
  });

  it('Cambio di presidente: le ricevute già emesse restano uguali', async () => {
    const dir = await pronto();
    await caricaFirma(dir, jpeg());
    const vecchia = await emetti(dir, donazione());
    const prima = await (await chiama(`/api/admin/ricevute/${vecchia.id}/pdf`, { cookie: dir })).arrayBuffer();
    await chiama('/api/admin/ricevute/impostazioni', {
      method: 'PUT',
      cookie: dir,
      body: { presidente: 'Presidente Due' },
    });
    await chiama('/api/admin/ricevute/firma', { method: 'DELETE', cookie: dir });
    const dopo = await chiama(`/api/admin/ricevute/${vecchia.id}/pdf`, { cookie: dir });
    expect(new Uint8Array(await dopo.arrayBuffer())).toEqual(new Uint8Array(prima));
    const nuova = await emetti(dir, donazione());
    const t = await testoPdf(await chiama(`/api/admin/ricevute/${nuova.id}/pdf`, { cookie: dir }));
    expect(t).toContain('Presidente Due');
  });
});

describe('pulizia ed esportazione', () => {
  it('Ricevuta di 10 anni fa cancellata, firme non usate tolte', async () => {
    const dir = await pronto();
    const n = await emetti(dir, donazione());
    await env.DB.prepare(
      "UPDATE ricevute SET emessa = date('now', '-10 years', '-1 day'), firma = 'firme/vecchia.jpg' WHERE id = ?",
    )
      .bind(n.id)
      .run();
    await emetti(dir, donazione());
    await env.FOTO.put('firme/vecchia.jpg', 'x');
    await env.FOTO.put('firme/attuale.jpg', 'x');
    await env.DB.prepare(
      "INSERT OR REPLACE INTO impostazioni (chiave, valore) VALUES ('ricevute_firma', 'firme/attuale.jpg')",
    ).run();
    const esito = await pulisciRicevute(env);
    expect(esito.ricevute).toBe(1);
    expect(await env.DB.prepare('SELECT COUNT(*) AS n FROM ricevute').first('n')).toBe(1);
    expect(await env.FOTO.get('firme/vecchia.jpg')).toBeNull();
    expect(await env.FOTO.get('firme/attuale.jpg')).not.toBeNull();
  });

  it('Scarica i miei dati: le ricevute intestate al socio', async () => {
    const dir = await pronto();
    const socio = await creaSocio(dir);
    await emetti(dir, quota({ utente_id: socio.id }));
    const dati = await esportaDati(socio.cookie);
    expect(dati.ricevute_emesse).toEqual([expect.objectContaining({ numero: `01/${ANNO}-A`, importo_cent: 1500 })]);
  });
});

describe('dati dal Libro Soci', () => {
  const LIBRO = [
    ['TESSERA n°', 'COGNOME', 'NOME', 'INDIRIZZO', 'CAP', 'COMUNE', 'PROV', 'CODICE FISCALE'],
    ['122', 'BIANCHI', 'ANNA', 'VIA VERDI 2', '55100', 'LUCCA', 'lu', 'BNCNNA90A41E715X'],
    ['123', 'ROSSI', 'MARIO', 'VIA ROMA 1', '55100', 'LUCCA', 'LU', 'rssmra80a01h501u'],
  ];

  it('righe del foglio: riga trovata, colonne mancanti, tessera assente', () => {
    expect(datiFiscaliDaRighe(LIBRO, '123')).toEqual({
      trovato: true,
      codice_fiscale: 'RSSMRA80A01H501U',
      indirizzo: 'Via Roma 1, 55100 Lucca (LU)',
    });
    expect(datiFiscaliDaRighe(LIBRO, '999').trovato).toBe(false);
    expect(
      datiFiscaliDaRighe(
        [
          ['TESSERA n°', 'NOME'],
          ['123', 'MARIO'],
        ],
        '123',
      ),
    ).toEqual({
      trovato: true,
      codice_fiscale: null,
      indirizzo: null,
    });
    expect(datiFiscaliDaRighe([['NOME'], ['MARIO']], '123').trovato).toBe(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete segreti.GOOGLE_SA_EMAIL;
    delete segreti.GOOGLE_SA_KEY;
    delete segreti.FOGLIO_SOCI_ID;
    delete segreti.FOGLIO_SOCI_SCHEDA;
  });

  it('Socio dal Libro Soci: dati proposti senza scrivere nel foglio', async () => {
    const dir = await pronto();
    const socio = await creaSocio(dir);
    await env.DB.prepare("UPDATE utenti SET numero_tessera = '123' WHERE id = ?").bind(socio.id).run();
    // foglio non collegato
    let d = await (await chiama(`/api/admin/ricevute/socio/${socio.id}`, { cookie: dir })).json<{ avviso: string }>();
    expect(d.avviso).toContain('non è collegato');
    // foglio collegato
    const k = (await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true,
      ['sign', 'verify'],
    )) as CryptoKeyPair;
    const der = new Uint8Array((await crypto.subtle.exportKey('pkcs8', k.privateKey)) as ArrayBuffer);
    segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
    segreti.GOOGLE_SA_KEY = `-----BEGIN PRIVATE KEY-----\n${btoa(String.fromCharCode(...der))}\n-----END PRIVATE KEY-----\n`;
    segreti.FOGLIO_SOCI_ID = 'LIBRO';
    segreti.FOGLIO_SOCI_SCHEDA = 'Libro Soci';
    const metodi: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        metodi.push(init?.method ?? 'GET');
        if (String(input).startsWith('https://oauth2.googleapis.com/token'))
          return Response.json({ access_token: 'tok' });
        return Response.json({ values: LIBRO });
      }),
    );
    d = await (await chiama(`/api/admin/ricevute/socio/${socio.id}`, { cookie: dir })).json();
    expect(d).toMatchObject({
      nome: 'Mario',
      numero_tessera: '123',
      codice_fiscale: 'RSSMRA80A01H501U',
      indirizzo: 'Via Roma 1, 55100 Lucca (LU)',
      avviso: null,
    });
    // solo il token (POST) e una lettura: nessuna scrittura nel foglio
    expect(metodi.filter((m) => m !== 'GET')).toHaveLength(1);
  });
});
