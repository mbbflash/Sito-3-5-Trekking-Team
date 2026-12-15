import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  backupFoglioSoci,
  copieDaCestinare,
  marcaTempo,
  pulisciBackupFoglioSoci,
} from '../../src/worker/backup-foglio-soci';
import { type CopiaFinta, rispostaDrive } from './drive-finto';

// Spec backup-foglio-soci (change libro-soci-dal-sito). Drive finto, nessun dato dei soci.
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

beforeEach(async () => {
  segreti.GOOGLE_SA_EMAIL = 'sa@example.iam.gserviceaccount.com';
  segreti.GOOGLE_SA_KEY = await chiaveDiProva();
  segreti.FOGLIO_SOCI_ID = 'LIBRO';
  segreti.BACKUP_CARTELLA = 'BACKUP';
});
afterEach(() => {
  delete segreti.GOOGLE_SA_EMAIL;
  delete segreti.GOOGLE_SA_KEY;
  delete segreti.FOGLIO_SOCI_ID;
  delete segreti.FOGLIO_ISCRIZIONI_ID;
  delete segreti.BACKUP_CARTELLA;
});

describe('backup del foglio soci', () => {
  it('copia i due file una volta sola se coincidono, con data e ora di Roma nel nome e il segno del sito', async () => {
    const copie: CopiaFinta[] = [];
    const ambiti: string[] = [];
    const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = decodeURIComponent(String(input));
      if (url.startsWith('https://oauth2.googleapis.com/token')) {
        const jwt = new URLSearchParams(String(init?.body)).get('assertion') ?? '';
        const corpo = JSON.parse(atob((jwt.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'))) as {
          scope: string;
        };
        ambiti.push(corpo.scope);
        return Response.json({ access_token: 'tok' });
      }
      return rispostaDrive(url, init, copie) ?? new Response('?', { status: 404 });
    }) as unknown as typeof fetch;

    segreti.FOGLIO_ISCRIZIONI_ID = 'LIBRO';
    expect(await backupFoglioSoci(env, f, new Date('2027-07-01T16:05:00Z'))).toBe(1);
    expect(copie).toEqual([
      {
        file: 'LIBRO',
        nome: '2027-07-01 18.05 - File LIBRO',
        cartella: 'SOTTO',
        segno: { sito: 'backup-foglio-soci' },
      },
    ]);
    expect(ambiti[0]).toBe('https://www.googleapis.com/auth/drive');

    segreti.FOGLIO_ISCRIZIONI_ID = 'ISCR';
    expect(await backupFoglioSoci(env, f)).toBe(2);
  });

  it('senza BACKUP_CARTELLA o con Google che rifiuta la copia: errore chiaro', async () => {
    delete segreti.BACKUP_CARTELLA;
    await expect(backupFoglioSoci(env, vi.fn() as unknown as typeof fetch)).rejects.toThrow(/backup non configurato/);
    segreti.BACKUP_CARTELLA = 'BACKUP';
    const rifiuta = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      if (url.includes('?q=')) return Response.json({ files: [{ id: 'SOTTO', name: 'Foglio soci' }] });
      return new Response('no', { status: 403 });
    }) as unknown as typeof fetch;
    await expect(backupFoglioSoci(env, rifiuta)).rejects.toThrow(/backup non riuscito \(Google Drive 403\)/);
  });

  it('marca del tempo nel fuso di Roma', () => {
    expect(marcaTempo(new Date('2027-01-15T23:30:00Z'))).toBe('2027-01-16 00.30');
  });
});

describe('durata delle copie', () => {
  const ora = new Date('2027-06-15T12:00:00Z');
  it('tiene tutte quelle degli ultimi 60 giorni, poi la più recente di ogni mese fino a 24 mesi', () => {
    const copie = [
      { id: 'recente-1', creato: '2027-06-10T10:00:00Z' },
      { id: 'recente-2', creato: '2027-05-01T10:00:00Z' },
      { id: 'marzo-a', creato: '2027-03-02T10:00:00Z' },
      { id: 'marzo-b', creato: '2027-03-20T10:00:00Z' },
      { id: 'marzo-c', creato: '2027-03-28T10:00:00Z' },
      { id: 'marzo-d', creato: '2027-03-05T10:00:00Z' },
      { id: 'marzo-e', creato: '2027-03-11T10:00:00Z' },
      { id: 'febbraio', creato: '2027-02-11T10:00:00Z' },
      { id: 'vecchia-mese-tenuto', creato: '2025-07-01T10:00:00Z' },
      { id: 'troppo-vecchia', creato: '2025-06-01T10:00:00Z' },
    ];
    expect(copieDaCestinare(copie, ora).sort()).toEqual(['marzo-a', 'marzo-b', 'marzo-d', 'marzo-e', 'troppo-vecchia']);
  });

  it('la pulizia cerca solo le copie con il segno del sito e le mette nel cestino', async () => {
    const chiamate: { url: string; metodo: string; corpo?: string }[] = [];
    const f = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = decodeURIComponent(String(input));
      chiamate.push({ url, metodo: init?.method ?? 'GET', corpo: init?.body ? String(init.body) : undefined });
      if (url.startsWith('https://oauth2.googleapis.com/token')) return Response.json({ access_token: 'tok' });
      if (url.includes("in parents and name = 'Foglio soci'"))
        return Response.json({ files: [{ id: 'SOTTO', name: 'Foglio soci' }] });
      if (url.includes('?q='))
        return Response.json({
          files: [
            { id: 'a', createdTime: '2027-03-02T10:00:00Z' },
            { id: 'b', createdTime: '2027-03-20T10:00:00Z' },
          ],
        });
      return Response.json({ id: 'x' });
    }) as unknown as typeof fetch;
    expect(await pulisciBackupFoglioSoci(env, f, ora)).toBe(1);
    const elenco = chiamate.find((c) => c.url.includes("'SOTTO' in parents"));
    expect(elenco?.url).toContain("appProperties has { key='sito' and value='backup-foglio-soci' }");
    const cestino = chiamate.filter((c) => c.metodo === 'PATCH');
    expect(cestino).toEqual([expect.objectContaining({ corpo: JSON.stringify({ trashed: true }) })]);
    expect(cestino[0]?.url).toContain('/files/a?');
  });

  it('senza cartella di backup la pulizia non fa nulla', async () => {
    delete segreti.BACKUP_CARTELLA;
    const f = vi.fn();
    expect(await pulisciBackupFoglioSoci(env, f as unknown as typeof fetch)).toBe(0);
    expect(f).not.toHaveBeenCalled();
  });
});
