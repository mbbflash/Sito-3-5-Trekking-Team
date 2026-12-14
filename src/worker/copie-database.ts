// Copie settimanali del database (change copie-database, spec piattaforma-sicurezza "Copia settimanale del database").
// La copia la fa il workflow GitHub "Copia del database" con l'export di D1 e la salva in R2 sotto copie-database/:
// dentro il Worker un export completo supererebbe i 10 ms di CPU del piano gratuito. Qui, nella pulizia notturna,
// si tengono le ultime COPIE_DA_TENERE in R2 e, con BACKUP_CARTELLA, si porta l'ultima nel Drive condiviso
// (sottocartella "Copie database" della cartella Backup) passando i byte così come sono. Il sito non serve mai questo
// prefisso (la rotta /foto/ legge solo foto/).

import type { CopiaR2, EsitoDrive, StatoCopie } from '../shared/tipi';
import { dettaglioGoogle, tokenGoogle } from './foglio';

export const PREFISSO_COPIE = 'copie-database/';
export const COPIE_DA_TENERE = 8;
/** Oltre questi giorni senza una copia nuova la scheda Consumi avvisa che il workflow non parte più. */
export const GIORNI_AVVISO = 8;
const CHIAVE_ESITO = 'copie_database_drive';
/** Sottocartella della cartella Backup in cui vanno le copie del database. */
export const SOTTOCARTELLA_COPIE = 'Copie database';
const CARTELLA = 'application/vnd.google-apps.folder';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
// drive e non drive.file: con drive.file l'account di servizio non può creare file nella cartella Backup creata a mano
// dal direttivo. Senza delega di dominio vede comunque solo i Drive condivisi di cui è membro e i file condivisi con lui.
export const AMBITO_DRIVE = 'https://www.googleapis.com/auth/drive';

/** Cartella "Backup" del Drive condiviso (segreto BACKUP_CARTELLA), comune alle copie del sito: ogni copia ha la sua
 * sottocartella, creata dal sito se manca. */
export const configBackupDrive = (env: Env) =>
  env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && env.BACKUP_CARTELLA?.trim()
    ? { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, cartella: env.BACKUP_CARTELLA.trim() }
    : null;

const nomeFile = (chiave: string) => chiave.slice(PREFISSO_COPIE.length);

/** Copie in R2, dalla più recente (il nome contiene la data AAAA-MM-GG, quindi l'ordine dei nomi è quello delle date). */
export async function elencoCopie(bucket: R2Bucket | undefined): Promise<CopiaR2[]> {
  if (!bucket) return [];
  const copie: CopiaR2[] = [];
  let cursor: string | undefined;
  do {
    const r = await bucket.list({ prefix: PREFISSO_COPIE, cursor });
    for (const o of r.objects)
      if (o.key.length > PREFISSO_COPIE.length)
        copie.push({ nome: nomeFile(o.key), dimensione: o.size, data: o.uploaded.toISOString() });
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  return copie.sort((a, b) => (a.nome < b.nome ? 1 : a.nome > b.nome ? -1 : 0));
}

class ErroreDrive extends Error {}

async function chiama(f: typeof fetch, token: string, url: string, init: RequestInit = {}): Promise<Response> {
  const r = await f(url, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
  if (!r.ok)
    throw new ErroreDrive(
      `Google Drive: ${
        r.status === 404
          ? 'cartella non trovata (controlla BACKUP_CARTELLA)'
          : r.status === 403
            ? "permesso negato (l'account di servizio è nel Drive condiviso come Gestore contenuti?)"
            : `errore ${r.status}`
      }${await dettaglioGoogle(r)}`,
    );
  return r;
}

interface FileDrive {
  id: string;
  name: string;
}

async function cerca(f: typeof fetch, token: string, condizioni: string): Promise<FileDrive[]> {
  const q = encodeURIComponent(`${condizioni} and trashed = false`);
  const r = await chiama(
    f,
    token,
    `${DRIVE}?q=${q}&fields=files(id,name)&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true&corpora=allDrives`,
  );
  const { files } = (await r.json()) as { files?: FileDrive[] };
  return files ?? [];
}

const tra = (x: string) => `'${x.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/**
 * Id della sottocartella `nome` dentro la cartella Backup, creata se manca. Riusabile dalle altre copie.
 */
export async function sottocartellaBackup(
  f: typeof fetch,
  token: string,
  backup: string,
  nome: string,
): Promise<string> {
  const trovate = await cerca(
    f,
    token,
    `${tra(backup)} in parents and name = ${tra(nome)} and mimeType = '${CARTELLA}'`,
  );
  if (trovate[0]) return trovate[0].id;
  const r = await chiama(f, token, `${DRIVE}?supportsAllDrives=true&fields=id`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: nome, mimeType: CARTELLA, parents: [backup] }),
  });
  return ((await r.json()) as { id: string }).id;
}

const copieNellaCartella = async (f: typeof fetch, token: string, cartella: string) =>
  // con l'ambito drive si vedono anche i file messi a mano: si contano e si cestinano solo le copie del workflow
  (await cerca(f, token, `${tra(cartella)} in parents`)).filter((x) =>
    /^tre-quinti-db-\d{4}-\d{2}-\d{2}\.sql\.gz$/.test(x.name),
  );

/** Carica la copia con un upload "resumable": prima i dati del file, poi i byte, senza rielaborarli. */
async function carica(f: typeof fetch, token: string, cartella: string, nome: string, o: R2ObjectBody): Promise<void> {
  const avvio = await chiama(f, token, `${UPLOAD}?uploadType=resumable&supportsAllDrives=true&fields=id`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json; charset=UTF-8',
      'x-upload-content-type': 'application/gzip',
      'x-upload-content-length': String(o.size),
    },
    body: JSON.stringify({ name: nome, parents: [cartella], mimeType: 'application/gzip' }),
  });
  const sessione = avvio.headers.get('location');
  if (!sessione) throw new ErroreDrive('Google Drive: caricamento non avviato');
  await chiama(f, token, sessione, {
    method: 'PUT',
    headers: { 'content-type': 'application/gzip' },
    body: await o.arrayBuffer(),
  });
}

/** Nel cestino del Drive condiviso (che lo svuota dopo 30 giorni): il Gestore contenuti non può cancellare per sempre. */
const nelCestino = (f: typeof fetch, token: string, id: string) =>
  chiama(f, token, `${DRIVE}/${encodeURIComponent(id)}?supportsAllDrives=true&fields=id`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ trashed: true }),
  });

async function salvaEsito(db: D1Database, e: EsitoDrive): Promise<void> {
  await db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
    .bind(CHIAVE_ESITO, JSON.stringify(e))
    .run();
}

export async function leggiEsitoDrive(db: D1Database): Promise<EsitoDrive | null> {
  const v = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(CHIAVE_ESITO)
    .first<string>('valore');
  try {
    return v ? (JSON.parse(v) as EsitoDrive) : null;
  } catch {
    return null;
  }
}

export interface RisultatoCopie {
  copie: number;
  cancellate: number;
  drive: 'spento' | 'nessuna copia' | 'già presente' | 'caricata' | 'errore';
}

/** Pulizia notturna: ultime copie in R2 e, se configurato, l'ultima anche nel Drive condiviso. */
export async function sistemaCopie(env: Env, f: typeof fetch = fetch): Promise<RisultatoCopie> {
  const copie = await elencoCopie(env.FOTO);
  const vecchie = copie.slice(COPIE_DA_TENERE);
  if (vecchie.length && env.FOTO) await env.FOTO.delete(vecchie.map((c) => PREFISSO_COPIE + c.nome));
  const risultato: RisultatoCopie = {
    copie: copie.length - vecchie.length,
    cancellate: vecchie.length,
    drive: 'spento',
  };

  const cfg = configBackupDrive(env);
  if (!cfg) return risultato;
  const ultima = copie[0];
  if (!ultima || !env.FOTO) return { ...risultato, drive: 'nessuna copia' };
  try {
    const token = await tokenGoogle(cfg, f, { scope: AMBITO_DRIVE });
    const cartella = await sottocartellaBackup(f, token, cfg.cartella, SOTTOCARTELLA_COPIE);
    let presenti = await copieNellaCartella(f, token, cartella);
    if (presenti.some((x) => x.name === ultima.nome)) risultato.drive = 'già presente';
    else {
      const o = await env.FOTO.get(PREFISSO_COPIE + ultima.nome);
      if (!o) return { ...risultato, drive: 'nessuna copia' };
      await carica(f, token, cartella, ultima.nome, o);
      presenti = [...presenti, { id: '', name: ultima.nome }];
      risultato.drive = 'caricata';
    }
    const daTogliere = presenti
      .filter((x) => x.id)
      .sort((a, b) => (a.name < b.name ? 1 : a.name > b.name ? -1 : 0))
      .slice(risultato.drive === 'caricata' ? COPIE_DA_TENERE - 1 : COPIE_DA_TENERE);
    for (const x of daTogliere) await nelCestino(f, token, x.id);
    await salvaEsito(env.DB, { quando: new Date().toISOString(), file: ultima.nome });
  } catch (e) {
    const testo = e instanceof Error ? e.message : 'errore sconosciuto';
    // sul permesso negato si dice anche quale account di servizio va messo nel Drive condiviso
    const errore = testo.includes('permesso negato') ? `${testo} (account di servizio ${cfg.email})` : testo;
    console.error('Copia del database su Drive non riuscita', errore);
    await salvaEsito(env.DB, { quando: new Date().toISOString(), errore });
    risultato.drive = 'errore';
  }
  return risultato;
}

/** Stato per la scheda Consumi del direttivo. */
export async function statoCopie(env: Env, adesso = new Date()): Promise<StatoCopie> {
  const r2 = await elencoCopie(env.FOTO);
  const ultima = r2[0];
  const avviso = !ultima || adesso.getTime() - new Date(ultima.data).getTime() > GIORNI_AVVISO * 86_400_000;
  return {
    r2,
    drive: { configurato: !!configBackupDrive(env), esito: await leggiEsitoDrive(env.DB) },
    avviso,
  };
}
