import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPIE_DA_TENERE, PREFISSO_COPIE, sistemaCopie, statoCopie } from '../../src/worker/copie-database';
import type { StatoCopie } from '../../src/shared/tipi';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Scenari dalle spec piattaforma-sicurezza "Copia settimanale del database" e gestione-direttivo "Copie del
// database nella scheda Consumi" (change copie-database). R2 è quello di Miniflare, Google Drive è finto.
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

const nome = (giorno: string) => `tre-quinti-db-${giorno}.sql.gz`;
/** Le domeniche di dicembre e novembre 2026, dalla più recente. */
const DOMENICHE = [
  '2026-12-13',
  '2026-12-06',
  '2026-11-29',
  '2026-11-22',
  '2026-11-15',
  '2026-11-08',
  '2026-11-01',
  '2026-10-25',
  '2026-10-18',
  '2026-10-11',
];

async function copieInR2(giorni: string[]): Promise<void> {
  for (const g of giorni) await env.FOTO.put(PREFISSO_COPIE + nome(g), `copia del ${g}`);
}

async function chiaviR2(): Promise<string[]> {
  return (await env.FOTO.list({ prefix: PREFISSO_COPIE })).objects.map((o) => o.key).sort();
}

/** Drive finto: cartella Backup con la sottocartella delle copie (già creata o no), upload resumable e cestino. */
function driveFinto(iniziali: string[] = [], opz: { errore?: number; senzaSottocartella?: boolean } = {}) {
  const file = new Map<string, { nome: string; cestino: boolean; byte?: string }>();
  iniziali.forEach((n, i) => file.set(`f${i}`, { nome: n, cestino: false }));
  let sottocartella = !opz.senzaSottocartella;
  let caricato = '';
  const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const metodo = init?.method ?? 'GET';
    if (url.href.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
    if (opz.errore) return new Response('no', { status: opz.errore });
    if (url.pathname === '/drive/v3/files' && metodo === 'GET' && url.searchParams.get('q')?.includes('folder')) {
      expect(url.searchParams.get('q')).toContain("'CARTELLA-BACKUP' in parents and name = 'Copie database'");
      return Response.json({ files: sottocartella ? [{ id: 'CARTELLA-COPIE', name: 'Copie database' }] : [] });
    }
    if (url.pathname === '/drive/v3/files' && metodo === 'POST') {
      expect(JSON.parse(String(init?.body))).toMatchObject({ name: 'Copie database', parents: ['CARTELLA-BACKUP'] });
      sottocartella = true;
      return Response.json({ id: 'CARTELLA-COPIE' });
    }
    if (url.pathname === '/drive/v3/files' && metodo === 'GET') {
      expect(url.searchParams.get('q')).toContain("'CARTELLA-COPIE' in parents");
      return Response.json({
        files: [...file].filter(([, v]) => !v.cestino).map(([id, v]) => ({ id, name: v.nome })),
      });
    }
    if (url.pathname === '/upload/drive/v3/files' && metodo === 'POST') {
      const dati = JSON.parse(String(init?.body)) as { name: string; parents: string[] };
      expect(dati.parents).toEqual(['CARTELLA-COPIE']);
      caricato = dati.name;
      return new Response(null, { status: 200, headers: { location: 'https://www.googleapis.com/upload/sessione-1' } });
    }
    if (url.href === 'https://www.googleapis.com/upload/sessione-1' && metodo === 'PUT') {
      file.set(`f${file.size}`, {
        nome: caricato,
        cestino: false,
        byte: new TextDecoder().decode(init?.body as ArrayBuffer),
      });
      return Response.json({ id: 'nuovo' });
    }
    const cestino = /^\/drive\/v3\/files\/(.+)$/.exec(url.pathname);
    if (cestino && metodo === 'PATCH') {
      const v = file.get(decodeURIComponent(cestino[1] ?? ''));
      if (v) v.cestino = JSON.parse(String(init?.body)).trashed === true;
      return Response.json({ id: cestino[1] });
    }
    return new Response('chiamata inattesa ' + metodo + ' ' + url.href, { status: 500 });
  });
  const creata = () => sottocartella;
  const visibili = () =>
    [...file.values()]
      .filter((v) => !v.cestino)
      .map((v) => v.nome)
      .sort();
  return { f: f as unknown as typeof fetch, file, visibili, creata, chiamate: f };
}

async function configuraDrive(): Promise<void> {
  segreti.GOOGLE_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.BACKUP_CARTELLA = 'CARTELLA-BACKUP';
}

beforeEach(async () => {
  await svuota();
  const vecchie = await env.FOTO.list({ prefix: PREFISSO_COPIE });
  if (vecchie.objects.length) await env.FOTO.delete(vecchie.objects.map((o) => o.key));
});
afterEach(() => {
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  delete segreti.BACKUP_CARTELLA;
  vi.unstubAllGlobals();
});

describe('Copia settimanale del database', () => {
  it('nona copia: in R2 restano le 8 più recenti', async () => {
    await copieInR2(DOMENICHE.slice(0, 9));
    const r = await sistemaCopie(env);
    expect(r).toMatchObject({ copie: COPIE_DA_TENERE, cancellate: 1, drive: 'spento' });
    const chiavi = await chiaviR2();
    expect(chiavi).toHaveLength(8);
    expect(chiavi).not.toContain(PREFISSO_COPIE + nome('2026-10-18'));
    expect(chiavi).toContain(PREFISSO_COPIE + nome('2026-12-13'));
  });

  it('senza BACKUP_CARTELLA non chiama Google Drive', async () => {
    await copieInR2(DOMENICHE.slice(0, 2));
    const finto = vi.fn(async () => new Response('no', { status: 500 }));
    vi.stubGlobal('fetch', finto);
    expect((await sistemaCopie(env)).drive).toBe('spento');
    expect(finto).not.toHaveBeenCalled();
  });

  it("copia su Drive: carica l'ultima con lo stesso nome e i byte di R2", async () => {
    await configuraDrive();
    await copieInR2(DOMENICHE.slice(0, 3));
    const d = driveFinto([nome('2026-12-06')]);
    expect((await sistemaCopie(env, d.f)).drive).toBe('caricata');
    expect(d.visibili()).toEqual([nome('2026-12-06'), nome('2026-12-13')]);
    expect([...d.file.values()].find((v) => v.nome === nome('2026-12-13'))?.byte).toBe('copia del 2026-12-13');
    const stato = await statoCopie(env, new Date('2026-12-15T10:00:00Z'));
    expect(stato.drive).toMatchObject({ configurato: true, esito: { file: nome('2026-12-13') } });
  });

  it('sottocartella "Copie database" creata dal sito se manca', async () => {
    await configuraDrive();
    await copieInR2(DOMENICHE.slice(0, 1));
    const d = driveFinto([], { senzaSottocartella: true });
    expect((await sistemaCopie(env, d.f)).drive).toBe('caricata');
    expect(d.creata()).toBe(true);
    expect(d.visibili()).toEqual([nome('2026-12-13')]);
  });

  it('copia già presente: nessun nuovo caricamento', async () => {
    await configuraDrive();
    await copieInR2(DOMENICHE.slice(0, 1));
    const d = driveFinto([nome('2026-12-13')]);
    expect((await sistemaCopie(env, d.f)).drive).toBe('già presente');
    expect(d.chiamate.mock.calls.some(([u]) => String(u).includes('/upload/'))).toBe(false);
  });

  it('sul Drive restano le 8 più recenti, le altre vanno nel cestino', async () => {
    await configuraDrive();
    await copieInR2(DOMENICHE.slice(0, 1));
    const d = driveFinto(DOMENICHE.slice(1, 10).map(nome));
    expect((await sistemaCopie(env, d.f)).drive).toBe('caricata');
    expect(d.visibili()).toEqual(DOMENICHE.slice(0, 8).map(nome).sort());
  });

  it('Drive non risponde: la copia su R2 resta e l’errore diventa l’esito', async () => {
    await configuraDrive();
    await copieInR2(DOMENICHE.slice(0, 1));
    const d = driveFinto([], { errore: 403 });
    expect((await sistemaCopie(env, d.f)).drive).toBe('errore');
    expect(await chiaviR2()).toEqual([PREFISSO_COPIE + nome('2026-12-13')]);
    const stato = await statoCopie(env);
    expect(stato.drive.esito?.errore).toContain('permesso negato');
    expect(stato.drive.esito?.errore).toContain('(account di servizio ');
  });

  it('le copie non si raggiungono dal sito', async () => {
    await copieInR2(DOMENICHE.slice(0, 1));
    for (const p of [
      `/foto/${nome('2026-12-13')}`,
      `/foto/..%2F${PREFISSO_COPIE}${nome('2026-12-13')}`,
      `/${PREFISSO_COPIE}${nome('2026-12-13')}`,
    ]) {
      const r = await chiama(p);
      expect(await r.text()).not.toContain('copia del');
    }
  });
});

describe('Copie del database nella scheda Consumi', () => {
  it('copie regolari: ultima copia senza avviso', async () => {
    const d = await creaDirettivo();
    await copieInR2(DOMENICHE.slice(0, 2));
    const r = await chiama('/api/admin/copie-database', { cookie: d });
    expect(r.status).toBe(200);
    const stato = await r.json<StatoCopie>();
    expect(stato.r2.map((c) => c.nome)).toEqual([nome('2026-12-13'), nome('2026-12-06')]);
    expect(stato.avviso).toBe(false);
    expect(stato.drive).toEqual({ configurato: false, esito: null });
  });

  it('workflow fermo o nessuna copia: avviso', async () => {
    expect((await statoCopie(env)).avviso).toBe(true);
    await copieInR2(DOMENICHE.slice(0, 1));
    const fra10giorni = new Date(Date.now() + 10 * 86_400_000);
    expect((await statoCopie(env, fra10giorni)).avviso).toBe(true);
  });

  it('socio semplice: 403', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const r = await chiama('/api/admin/copie-database', { cookie: s.cookie });
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ errore: 'Riservato al direttivo.' });
  });
});
