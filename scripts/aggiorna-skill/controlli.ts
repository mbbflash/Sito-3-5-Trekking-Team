// Controlli sul lavoro preparato da main.ts prima che entri in una PR (change skill-aggiornate-isolate): parti pure,
// niente file, rete o processi. Chi prepara esegue anche un programma esterno (OpenSpec), quindi il passaggio che ha il
// token non si fida di nulla: percorsi, pacchetti, versioni e intestazioni si ricontrollano qui.

import { smistaFileAudit, smistaFileCloudflare } from './testo.ts';

/** Testo di un file nel pacco. Senza Buffer, che nei test (runtime dei Worker) non c'è. */
export const testoDaBase64 = (b: string) =>
  new TextDecoder('utf-8', { fatal: false, ignoreBOM: true }).decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));

export const NOMI: Record<string, string> = {
  'modern-web-guidance': 'Modern Web Guidance',
  impeccable: 'Impeccable',
  humanizer: 'Humanizer',
  ponytail: 'Ponytail',
  'security-audit': 'Security Audit',
  'workers-best-practices': 'Workers Best Practices',
  'durable-objects': 'Durable Objects',
  openspec: 'OpenSpec',
};

/** Le skill di Ponytail che copiamo, con una versione sola: le altre del progetto restano fuori (change skill-ponytail). */
export const CARTELLE_PONYTAIL = ['ponytail', 'ponytail-review', 'ponytail-audit', 'ponytail-debt'];

/** Un testo scritto da altri (note di rilascio, differenze, nomi di file), da mostrare nella PR come dato. */
export interface TestoEsterno {
  titolo: string;
  testo: string;
}

/** File cambiato: contenuto in base64, oppure null se è stato tolto. */
export interface FileCambiato {
  percorso: string;
  contenuto: string | null;
}

/** Quello che passa dal primo al secondo passaggio del workflow, in un solo file JSON. */
export interface Pacco {
  skill: string;
  prima: string;
  dopo: string;
  commit?: string | undefined;
  file: FileCambiato[];
  esterni: TestoEsterno[];
}

const VERSIONI = '.claude/skills/versioni.json';
const VERSIONE = /^\d+(\.\d+){0,3}$/;
/** Solo caratteri semplici, senza cartelle ".." o vuote: niente virgolette, spazi, a capo o caratteri invisibili. */
const percorsoSemplice = (p: string): boolean =>
  /^[A-Za-z0-9._/-]+$/.test(p) && p.split('/').every((x) => x !== '' && x !== '.' && x !== '..');

/** Elenco chiuso dei file che l'aggiornamento di una skill può toccare. */
export function percorsoPrevisto(skill: string, percorso: string): boolean {
  if (!percorsoSemplice(percorso)) return false;
  if (skill === 'openspec')
    return (
      ['package.json', 'package-lock.json', '.agents/skills/.openspec-target'].includes(percorso) ||
      /^\.agents\/skills\/openspec[a-z-]*\/.+\.md$/.test(percorso)
    );
  if (percorso === VERSIONI) return true;
  if (skill === 'ponytail')
    return (
      percorso === '.claude/skills/ponytail/LICENSE' ||
      CARTELLE_PONYTAIL.some((c) => percorso === `.claude/skills/${c}/SKILL.md`)
    );
  const base = `.claude/skills/${skill}/`;
  if (!Object.hasOwn(NOMI, skill) || !percorso.startsWith(base)) return false;
  const f = percorso.slice(base.length);
  if (f === 'PROVENIENZA.md') return false;
  if (skill === 'modern-web-guidance') return f === 'INDICE.md' || /^guides\/.+\.md$/.test(f);
  if (skill === 'impeccable') return f === 'SKILL.md' || /^reference\/.+\.md$/.test(f);
  if (skill === 'humanizer') return f === 'SKILL.md' || f === 'LICENSE';
  const smista = skill === 'security-audit' ? smistaFileAudit : smistaFileCloudflare;
  return f === 'LICENSE' || smista([f]).copia.length === 1;
}

const CHIAVI = new Set([
  'name',
  'description',
  'version',
  'license',
  'metadata',
  'compatibility',
  'user-invocable',
  'argument-hint',
]);

/**
 * Righe inattese nell'intestazione YAML di un SKILL.md. Chiavi come "hooks", "model" o "allowed-tools" cambiano cosa può
 * fare l'assistente senza chiedere: fuori dall'elenco si fermano. L'unico permesso accettato è quello di OpenSpec.
 */
export function intestazioneInattesa(testo: string): string[] {
  const blocco = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(testo);
  if (!blocco) return ["manca l'intestazione"];
  return (blocco[1] ?? '')
    .split(/\r?\n/)
    .filter((r) => r.trim() !== '' && !/^\s/.test(r))
    .filter((r) => {
      const chiave = /^([A-Za-z0-9_-]+):/.exec(r)?.[1];
      return !(chiave && CHIAVI.has(chiave)) && r !== 'allowed-tools: Bash(openspec:*)';
    })
    .map((r) => r.slice(0, 80));
}

type Json = Record<string, unknown>;
const oggetto = (x: unknown): Json => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Json) : {});
const senza = (o: unknown, chiave: string): Json =>
  Object.fromEntries(Object.entries(oggetto(o)).filter(([k]) => k !== chiave));
/** JSON con le chiavi in ordine, per confrontare due oggetti senza badare a come sono scritti. */
const stabile = (x: unknown): string =>
  JSON.stringify(x, (_, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).toSorted(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  );

const OPENSPEC = '@fission-ai/openspec';

/** In package.json può cambiare solo la versione di OpenSpec tra gli strumenti di sviluppo. */
export function pacchettoInatteso(prima: string, dopo: string): string[] {
  const a = JSON.parse(prima) as Json;
  const b = JSON.parse(dopo) as Json;
  const errori: string[] = [];
  if (stabile(senza(a, 'devDependencies')) !== stabile(senza(b, 'devDependencies')))
    errori.push('package.json cambia fuori da devDependencies');
  if (stabile(senza(a.devDependencies, OPENSPEC)) !== stabile(senza(b.devDependencies, OPENSPEC)))
    errori.push('package.json cambia altre dipendenze');
  const versione = oggetto(b.devDependencies)[OPENSPEC];
  if (typeof versione !== 'string' || !/^[\^~]?\d+\.\d+\.\d+$/.test(versione))
    errori.push('versione di OpenSpec non valida in package.json');
  return errori;
}

/**
 * Lockfile: ogni pacchetto nuovo o cambiato arriva dal registro npm con la sua impronta. Restituisce gli errori e
 * l'elenco dei pacchetti cambiati, da mostrare nella PR.
 */
export function lockfileInatteso(prima: string, dopo: string): { errori: string[]; cambiati: string[] } {
  const a = oggetto((JSON.parse(prima) as Json).packages);
  const b = oggetto((JSON.parse(dopo) as Json).packages);
  const errori: string[] = [];
  const cambiati: string[] = [];
  for (const nome of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (nome === '' || stabile(a[nome]) === stabile(b[nome])) continue;
    const v = oggetto(b[nome]);
    const era = oggetto(a[nome]).version;
    cambiati.push(
      `${nome.replace(/^node_modules\//, '')}: ${typeof era === 'string' ? era : 'nuovo'} -> ${typeof v.version === 'string' ? v.version : 'tolto'}${v.hasInstallScript ? ' (ha uno script di installazione)' : ''}`,
    );
    if (!(nome in b)) continue;
    if (typeof v.resolved !== 'string' || !v.resolved.startsWith('https://registry.npmjs.org/'))
      errori.push(`${nome} non arriva dal registro npm`);
    if (typeof v.integrity !== 'string' || !v.integrity.startsWith('sha512-')) errori.push(`${nome} è senza impronta`);
  }
  return { errori, cambiati };
}

/** In versioni.json può cambiare solo la voce della skill, e solo versione e commit. */
export function versioniInattese(prima: string, dopo: string, skill: string): string[] {
  const a = JSON.parse(prima) as Json;
  const b = JSON.parse(dopo) as Json;
  const errori: string[] = [];
  if (stabile(senza(a, skill)) !== stabile(senza(b, skill))) errori.push('versioni.json cambia altre skill');
  const fisse = (v: Json) => stabile(senza(senza(v[skill], 'versione'), 'commit'));
  if (fisse(a) !== fisse(b)) errori.push('versioni.json cambia più della versione');
  return errori;
}

/**
 * Tutti i motivi per rifiutare il lavoro preparato; vuoto se va bene. `leggi` dà il contenuto attuale di un file su main
 * (null se non c'è).
 */
export function controllaPacco(skill: string, pacco: Pacco, leggi: (percorso: string) => string | null): string[] {
  const errori: string[] = [];
  if (pacco.skill !== skill || !Object.hasOwn(NOMI, skill)) errori.push('skill diversa da quella richiesta');
  if (!VERSIONE.test(pacco.prima) || !VERSIONE.test(pacco.dopo)) errori.push('versioni non valide');
  if (pacco.commit !== undefined && !/^[0-9a-f]{40}$/.test(pacco.commit)) errori.push('commit non valido');
  if (!pacco.file.length) errori.push('nessun file cambiato');
  const visti = new Set<string>();
  for (const f of pacco.file) {
    const nome = JSON.stringify(f.percorso.slice(0, 200));
    if (visti.has(f.percorso)) errori.push(`file ripetuto: ${nome}`);
    visti.add(f.percorso);
    if (!percorsoPrevisto(skill, f.percorso)) {
      errori.push(`file non previsto: ${nome}`);
      continue;
    }
    if (f.contenuto === null) {
      if (/(^|\/)(package(-lock)?|versioni)\.json$/.test(f.percorso)) errori.push(`file da non togliere: ${nome}`);
      continue;
    }
    const attuale = leggi(f.percorso);
    try {
      const nuovo = testoDaBase64(f.contenuto);
      if (f.percorso.endsWith('/SKILL.md'))
        errori.push(...intestazioneInattesa(nuovo).map((r) => `intestazione inattesa in ${nome}: ${r}`));
      if (f.percorso === 'package.json') errori.push(...pacchettoInatteso(attuale ?? '{}', nuovo));
      if (f.percorso === 'package-lock.json') errori.push(...lockfileInatteso(attuale ?? '{}', nuovo).errori);
      if (f.percorso === VERSIONI) errori.push(...versioniInattese(attuale ?? '{}', nuovo, skill));
    } catch {
      errori.push(`file illeggibile: ${nome}`);
    }
  }
  return errori;
}

/** Righe di un file markdown che Claude Code esegue da solo quando carica la skill (sintassi !`comando`). */
export const comandiDaSoli = (testo: string): string[] =>
  testo.split(/\r?\n/).filter((r) => /(^|\s)!`[^`]+`/.test(r) || /^\s*```!/.test(r));

/** Testo di altri dentro un recinto più lungo di ogni sua fila di apici: non può chiuderlo né formattare la PR. */
export function recinto(testo: string, massimo = 15000): string {
  // via i caratteri di controllo e quelli che girano il verso del testo, che nasconderebbero parti del contenuto
  const pulito = testo.replace(/(?![\t\n])[\p{Cc}\p{Cf}]/gu, '');
  const corto = pulito.length > massimo ? `${pulito.slice(0, massimo)}\n... (tagliato)` : pulito;
  const piuLunga = Math.max(2, ...[...corto.matchAll(/`+/g)].map((m) => m[0].length));
  const segno = '`'.repeat(piuLunga + 1);
  return `${segno}text\n${corto}\n${segno}`;
}

/** File da un elenco "git status --porcelain -z", con lo stato e il nome esatto anche con spazi o accenti. */
export function fileDaStato(uscita: string): { stato: string; percorso: string }[] {
  const pezzi = uscita.split('\0');
  const righe: { stato: string; percorso: string }[] = [];
  for (let i = 0; i < pezzi.length; i++) {
    const p = pezzi[i] ?? '';
    if (!p) continue;
    const stato = p.slice(0, 2);
    righe.push({ stato: stato.trim(), percorso: p.slice(3) });
    // spostamento o copia: il pezzo dopo è il nome di prima
    if (/[RC]/.test(stato)) righe.push({ stato: 'D', percorso: pezzi[++i] ?? '' });
  }
  return righe;
}
