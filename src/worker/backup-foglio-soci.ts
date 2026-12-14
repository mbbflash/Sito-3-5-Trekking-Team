// Copie di sicurezza del foglio soci e delle risposte del modulo (change libro-soci-dal-sito, spec backup-foglio-soci).
// Prima di ogni giro di scritture il sito copia i file interi, con formule e formattazione, nella sottocartella
// "Foglio soci" della cartella Backup del Drive condiviso (BACKUP_CARTELLA, change copie-database). Senza copia non si
// scrive. Ogni notte si tengono tutte le copie degli ultimi 60 giorni e la più recente di ogni mese fino a 24 mesi.
// Nei nomi dei file e nei log non finiscono mai dati dei soci.

import { configBackupDrive, sottocartellaBackup } from './copie-database';
import { tokenGoogle } from './foglio';

export const SOTTOCARTELLA_FOGLIO = 'Foglio soci';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
// drive.file per creare le copie e vedere solo i file del sito; drive.readonly per leggere il file del Libro Soci,
// che non l'ha creato il sito ed è condiviso con l'account di servizio
const AMBITI_COPIA = ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive.readonly'];
const AMBITO_PULIZIA = 'https://www.googleapis.com/auth/drive.file';
/** Segno messo sulle copie, per riconoscerle in pulizia anche se qualcuno aggiunge file a mano nella cartella. */
const SEGNO = { chiave: 'sito', valore: 'backup-foglio-soci' };
export const GIORNI_TUTTE = 60;
export const MESI_MASSIMI = 24;

/** Errore del backup: il messaggio va nella modifica e la scrittura non parte. */
export class ErroreBackup extends Error {}

/** Data e ora di Roma nel nome della copia: "2027-01-15 18.05". */
export function marcaTempo(d: Date): string {
  const p = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${v('year')}-${v('month')}-${v('day')} ${v('hour')}.${v('minute')}`;
}

async function chiama(f: typeof fetch, token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const r = await f(url, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  if (!r.ok) throw new ErroreBackup(`backup non riuscito (Google Drive ${r.status})`);
  return r;
}

/**
 * Copia il foglio soci e, se è un altro file, quello delle risposte del modulo nella sottocartella "Foglio soci".
 * Lancia ErroreBackup se manca la configurazione o una copia non riesce.
 */
export async function backupFoglioSoci(env: Env, f: typeof fetch = fetch, ora = new Date()): Promise<number> {
  const cfg = configBackupDrive(env);
  if (!cfg) throw new ErroreBackup('backup non configurato: manca BACKUP_CARTELLA');
  const file = [...new Set([env.FOGLIO_SOCI_ID, env.FOGLIO_ISCRIZIONI_ID].filter((x): x is string => !!x?.trim()))];
  let token: string;
  try {
    token = await tokenGoogle(cfg, f, { scope: AMBITI_COPIA });
  } catch {
    throw new ErroreBackup('backup non riuscito: accesso a Google non riuscito');
  }
  let cartella: string;
  try {
    cartella = await sottocartellaBackup(f, token, cfg.cartella, SOTTOCARTELLA_FOGLIO);
  } catch {
    throw new ErroreBackup('backup non riuscito: cartella di backup non raggiungibile');
  }
  const marca = marcaTempo(ora);
  for (const id of file) {
    const info = await chiama(f, token, `${DRIVE}/${encodeURIComponent(id)}?fields=name&supportsAllDrives=true`);
    const { name } = (await info.json()) as { name?: string };
    await chiama(f, token, `${DRIVE}/${encodeURIComponent(id)}/copy?supportsAllDrives=true&fields=id`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: `${marca} - ${(name ?? 'foglio').slice(0, 150)}`,
        parents: [cartella],
        appProperties: { [SEGNO.chiave]: SEGNO.valore },
      }),
    });
  }
  return file.length;
}

export interface CopiaDrive {
  id: string;
  /** createdTime di Drive, ISO 8601. */
  creato: string;
}

/**
 * Copie da cestinare: si tengono tutte quelle degli ultimi GIORNI_TUTTE giorni e, più indietro fino a MESI_MASSIMI
 * mesi, la più recente di ogni mese di calendario.
 */
export function copieDaCestinare(copie: CopiaDrive[], ora: Date): string[] {
  const limiteTutte = ora.getTime() - GIORNI_TUTTE * 864e5;
  const massimo = new Date(ora);
  massimo.setUTCMonth(massimo.getUTCMonth() - MESI_MASSIMI);
  const ordinate = [...copie].sort((a, b) => (a.creato < b.creato ? 1 : a.creato > b.creato ? -1 : 0));
  const mesiTenuti = new Set<string>();
  const via: string[] = [];
  for (const c of ordinate) {
    const t = Date.parse(c.creato);
    if (Number.isNaN(t)) continue;
    if (t >= limiteTutte) continue;
    if (t < massimo.getTime()) {
      via.push(c.id);
      continue;
    }
    const mese = c.creato.slice(0, 7);
    if (mesiTenuti.has(mese)) via.push(c.id);
    else mesiTenuti.add(mese);
  }
  return via;
}

/** Pulizia notturna delle copie vecchie. Tocca solo le copie con il segno del sito. Restituisce quante ne ha cestinate. */
export async function pulisciBackupFoglioSoci(env: Env, f: typeof fetch = fetch, ora = new Date()): Promise<number> {
  const cfg = configBackupDrive(env);
  if (!cfg || !env.FOGLIO_SOCI_ID) return 0;
  const token = await tokenGoogle(cfg, f, { scope: AMBITO_PULIZIA });
  const cartella = await sottocartellaBackup(f, token, cfg.cartella, SOTTOCARTELLA_FOGLIO);
  const q = encodeURIComponent(
    `'${cartella.replace(/'/g, "\\'")}' in parents and trashed = false and ` +
      `appProperties has { key='${SEGNO.chiave}' and value='${SEGNO.valore}' }`,
  );
  const copie: CopiaDrive[] = [];
  let pagina: string | undefined;
  do {
    const r = await chiama(
      f,
      token,
      `${DRIVE}?q=${q}&fields=nextPageToken,files(id,createdTime)&pageSize=200&supportsAllDrives=true` +
        `&includeItemsFromAllDrives=true&corpora=allDrives${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ''}`,
    );
    const j = (await r.json()) as { files?: { id: string; createdTime: string }[]; nextPageToken?: string };
    for (const x of j.files ?? []) copie.push({ id: x.id, creato: x.createdTime });
    pagina = j.nextPageToken;
  } while (pagina);
  const via = copieDaCestinare(copie, ora);
  for (const id of via)
    await chiama(f, token, `${DRIVE}/${encodeURIComponent(id)}?supportsAllDrives=true&fields=id`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    });
  return via.length;
}
