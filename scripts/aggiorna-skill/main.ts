// Aggiornamento mensile delle skill per gli assistenti AI (change skill-aggiornate, docs/skill-agenti.md).
// Uso: node scripts/aggiorna-skill/main.ts <modern-web-guidance|impeccable|humanizer|ponytail|security-audit|
// workers-best-practices|durable-objects|openspec>
// Confronta la versione installata con l'ultima ufficiale; se è più nuova aggiorna i file nella cartella di lavoro e
// li raccoglie in un pacco. Non esegue mai il codice delle skill né gli script dei pacchetti, telemetria spenta; l'unico
// programma esterno è `openspec update`.
// Primo passaggio del workflow (change skill-aggiornate-isolate): gira senza token e scrive un solo file JSON (PACCO) con i
// file cambiati. Il secondo passaggio (applica.ts), con il token, lo ricontrolla e prepara la PR.

import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { CARTELLE_PONYTAIL, type FileCambiato, type Pacco, type TestoEsterno, fileDaStato } from './controlli.ts';
import {
  type Guida,
  collegamentiNei,
  commitDaElenco,
  commitDaProporre,
  confrontaVersioni,
  fuoriDalleSkillOpenSpec,
  generaIndice,
  innestaRegole,
  nonMarkdown,
  rimandiMancanti,
  smistaFileAudit,
  smistaFileCloudflare,
  usciteDaiTag,
  versioneDaData,
  versioneDaProporre,
} from './testo.ts';

// Ai programmi avviati qui passano solo le variabili che servono per funzionare: mai token o file del workflow.
const PASSANO =
  /^(PATH|HOME|TMPDIR|TEMP|TMP|LANG|LC_ALL|SSL_CERT_FILE|SSL_CERT_DIR|NODE_EXTRA_CA_CERTS|GIT_SSL_CAINFO|(https?|no)_proxy)$/i;
const AMBIENTE = {
  ...Object.fromEntries(Object.entries(process.env).filter(([nome]) => PASSANO.test(nome))),
  DISABLE_TELEMETRY: '1',
  OPENSPEC_TELEMETRY: '0',
  DO_NOT_TRACK: '1',
  NPM_CONFIG_IGNORE_SCRIPTS: 'true',
};
const VERSIONI = '.claude/skills/versioni.json';
const MWG = '.claude/skills/modern-web-guidance';
const IMPECCABLE = '.claude/skills/impeccable';
const HUMANIZER = '.claude/skills/humanizer';

const esegui = (comando: string, argomenti: string[], cwd?: string): string =>
  execFileSync(comando, argomenti, { cwd, env: AMBIENTE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

/** Tutti i file sotto una cartella, con il percorso relativo alla cartella. */
const fileSotto = (cartella: string): string[] =>
  readdirSync(cartella, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() || d.isSymbolicLink())
    .map((d) => relative(cartella, join(d.parentPath, d.name)).replaceAll('\\', '/'));

/** Si ferma se uno dei percorsi da copiare (relativi alla cartella scaricata) è o attraversa un collegamento simbolico. */
function soloFileVeri(cartella: string, percorsi: string[]): void {
  const trovati = collegamentiNei(
    percorsi,
    (p) => lstatSync(join(cartella, p), { throwIfNoEntry: false })?.isSymbolicLink() ?? false,
  );
  if (trovati.length) throw new Error(`Collegamenti simbolici tra i file da copiare: ${trovati.join(', ')}`);
}

// versione installata di ogni skill copiata e versioni da non proporre ("salta"), per esempio dopo una PR chiusa
const leggiVersioni = (): Record<string, { versione?: string; commit?: string; salta?: string[] }> =>
  JSON.parse(readFileSync(VERSIONI, 'utf8'));
const daSaltare = (skill: string): string[] => leggiVersioni()[skill]?.salta ?? [];
function scriviVersione(skill: string, versione: string, commit?: string): void {
  const v = leggiVersioni();
  v[skill] = { ...v[skill], versione, ...(commit ? { commit } : {}) };
  writeFileSync(VERSIONI, JSON.stringify(v, null, 2) + '\n');
}

/** Scarica un pacchetto npm in una cartella temporanea senza eseguirlo e restituisce la cartella "package". */
function scaricaPacchetto(nome: string, versione: string): string {
  const dove = mkdtempSync(join(tmpdir(), 'skill-'));
  const uscita = esegui('npm', [
    'pack',
    `${nome}@${versione}`,
    '--ignore-scripts',
    '--json',
    '--pack-destination',
    dove,
  ]);
  const filename = (JSON.parse(uscita) as { filename: string }[])[0]?.filename;
  if (!filename) throw new Error(`npm pack non ha scaricato ${nome}@${versione}`);
  esegui('tar', ['-xzf', join(dove, filename), '-C', dove]);
  return join(dove, 'package');
}

/** Differenze tra due file come testo unificato (vuoto se uguali). */
function differenze(a: string, b: string): string {
  try {
    execFileSync('git', ['diff', '--no-index', '--no-color', '--', a, b], { encoding: 'utf8', stdio: 'pipe' });
    return '';
  } catch (e) {
    return String((e as { stdout?: string }).stdout ?? '');
  }
}

/** File cambiati nella cartella di lavoro, con il nome esatto. */
const statoGit = () => fileDaStato(esegui('git', ['status', '--porcelain', '-z', '--untracked-files=all']));

/** Contenuto in base64 di un file vero (mai un collegamento simbolico). */
function contenutoVero(percorso: string): FileCambiato['contenuto'] {
  if (!lstatSync(percorso).isFile()) throw new Error(`Non è un file: ${percorso}`);
  return readFileSync(percorso).toString('base64');
}

/** Ultima versione npm uscita da almeno qualche giorno e più nuova dell'installata (quarantena in testo.ts). */
function ultimaMatura(pacchetto: string, installata: string, salta: string[]): string | null {
  const tempi = JSON.parse(esegui('npm', ['view', pacchetto, 'time', '--json'])) as Record<string, string>;
  const uscite = Object.entries(tempi)
    .filter(([v]) => v !== 'created' && v !== 'modified' && !salta.includes(v))
    .map(([versione, data]) => ({ versione, data }));
  return versioneDaProporre(uscite, installata, new Date());
}

interface Esito {
  prima: string;
  dopo: string;
  /** commit copiato, per le skill senza versioni */
  commit?: string;
  /** repo GitHub del progetto originale, se pubblica le note di rilascio */
  repo?: string;
  /** testi scritti da altri: nella PR stanno in fondo, chiusi, e si leggono come dati */
  esterni: TestoEsterno[];
}

/**
 * Note di rilascio ufficiali delle versioni dopo l'installata fino alla nuova, dalle release GitHub del progetto
 * originale. Sono testo scritto da terzi: nella PR stanno chiuse e si leggono come dati, non come istruzioni.
 */
async function noteDiRilascio(repo: string, prima: string, dopo: string): Promise<TestoEsterno> {
  const link = `https://github.com/${repo}/releases`;
  try {
    const intestazioni: Record<string, string> = { Accept: 'application/vnd.github+json' };
    if (process.env.GH_TOKEN) intestazioni.Authorization = `Bearer ${process.env.GH_TOKEN}`;
    const r = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers: intestazioni });
    if (!r.ok) throw new Error(String(r.status));
    const release = (await r.json()) as { tag_name: string; name?: string; body?: string; html_url: string }[];
    const scelte = release
      .map((x) => ({ ...x, versione: /(\d+(?:\.\d+)+)$/.exec(x.tag_name)?.[1] ?? '' }))
      .filter((x) => x.versione && confrontaVersioni(x.versione, prima) > 0 && confrontaVersioni(x.versione, dopo) <= 0)
      .toSorted((a, b) => confrontaVersioni(b.versione, a.versione));
    if (scelte.length === 0)
      return { titolo: 'Note di rilascio', testo: `Nessuna nota pubblicata per queste versioni: ${link}` };
    const testo = scelte
      .map((x) => {
        const corpo = (x.body ?? '').trim();
        return `### ${x.name || x.tag_name}\n\n${corpo.length > 3000 ? `${corpo.slice(0, 3000)}\n\n(tagliato: ${x.html_url})` : corpo || '(senza testo)'}`;
      })
      .join('\n\n');
    return { titolo: `Note di rilascio (${scelte.length})`, testo: `${link}\n\n${testo}` };
  } catch {
    return { titolo: 'Note di rilascio', testo: `Non lette in automatico: ${link}` };
  }
}

function modernWebGuidance(): Esito | null {
  const prima = leggiVersioni()['modern-web-guidance']?.versione ?? '0';
  const dopo = ultimaMatura('modern-web-guidance', prima, daSaltare('modern-web-guidance'));
  if (!dopo) return null;
  const pacchetto = scaricaPacchetto('modern-web-guidance', dopo);
  const nuovo = join(pacchetto, 'skills/modern-web-guidance');
  soloFileVeri(
    pacchetto,
    ['guides', 'gen/guides.json', 'SKILL.md'].map((f) => `skills/modern-web-guidance/${f}`),
  );
  soloFileVeri(join(nuovo, 'guides'), fileSotto(join(nuovo, 'guides')));
  const guide = join(nuovo, 'guides');
  const estranei = nonMarkdown(fileSotto(guide));
  if (estranei.length) throw new Error(`File che non sono markdown in guides/: ${estranei.join(', ')}`);
  rmSync(join(MWG, 'guides'), { recursive: true, force: true });
  cpSync(guide, join(MWG, 'guides'), { recursive: true });

  const file: Record<string, string> = {};
  const titoli: Record<string, string> = {};
  const testi: string[] = [];
  for (const f of fileSotto(join(MWG, 'guides'))) {
    const id = (f.split('/').pop() ?? f).replace(/\.md$/, '');
    if (file[id]) throw new Error(`Due guide con lo stesso id: ${id}`);
    file[id] = `guides/${f}`;
    const testo = readFileSync(join(MWG, 'guides', f), 'utf8');
    testi.push(testo);
    titoli[id] = /^#\s+(.+)$/m.exec(testo)?.[1]?.trim() ?? id;
  }
  const indice = JSON.parse(readFileSync(join(nuovo, 'gen/guides.json'), 'utf8')) as Guida[];
  writeFileSync(join(MWG, 'INDICE.md'), generaIndice(dopo, indice, file, titoli));
  const mancanti = rimandiMancanti(testi, new Set(Object.keys(file)));
  if (mancanti.length) throw new Error(`Rimandi a guide che non esistono: ${mancanti.join(', ')}`);
  scriviVersione('modern-web-guidance', dopo);

  const vecchio = join(scaricaPacchetto('modern-web-guidance', prima), 'skills/modern-web-guidance/SKILL.md');
  const diff = existsSync(vecchio) ? differenze(vecchio, join(nuovo, 'SKILL.md')) : '';
  return {
    prima,
    dopo,
    repo: 'GoogleChrome/modern-web-guidance',
    esterni: [
      { titolo: 'Differenze del SKILL.md originale', testo: diff || 'Nessuna: il nostro SKILL.md resta valido.' },
    ],
  };
}

/**
 * Per le skill copiate da una repo GitHub: la versione da proporre secondo i tag "<prefisso>1.2.3" e la cartella
 * temporanea con quel tag scaricato per intero. null se non c'è niente di nuovo.
 */
function versioneDaTag(
  skill: string,
  repo: string,
  prefisso: string,
  prima: string,
): { dopo: string; dove: string } | null {
  // solo la storia dei commit (niente file) per leggere tag e date, poi il tag scelto per intero
  const storia = mkdtempSync(join(tmpdir(), `${skill}-tag-`));
  esegui('git', ['clone', '--quiet', '--bare', '--filter=tree:0', repo, storia]);
  const elenco = esegui(
    'git',
    ['for-each-ref', '--format=%(refname:short) %(creatordate:iso-strict)', 'refs/tags'],
    storia,
  );
  const uscite = usciteDaiTag(elenco, prefisso).filter((u) => !daSaltare(skill).includes(u.versione));
  const dopo = versioneDaProporre(uscite, prima, new Date());
  if (!dopo) return null;
  const dove = mkdtempSync(join(tmpdir(), `${skill}-`));
  esegui('git', ['clone', '--quiet', '--depth', '1', '--branch', `${prefisso}${dopo}`, repo, dove]);
  return { dopo, dove };
}

function impeccable(): Esito | null {
  const prima = leggiVersioni().impeccable?.versione ?? '0';
  const scelta = versioneDaTag('impeccable', 'https://github.com/pbakaus/impeccable', 'skill-v', prima);
  if (!scelta) return null;
  const { dopo, dove } = scelta;
  const sorgente = join(dove, '.claude/skills/impeccable');
  soloFileVeri(dove, ['.claude/skills/impeccable/SKILL.md', '.claude/skills/impeccable/reference']);
  soloFileVeri(join(sorgente, 'reference'), fileSotto(join(sorgente, 'reference')));
  const estranei = nonMarkdown(fileSotto(join(sorgente, 'reference')));
  if (estranei.length) throw new Error(`File che non sono markdown in reference/: ${estranei.join(', ')}`);
  const nuovoSkill = innestaRegole(
    readFileSync(join(sorgente, 'SKILL.md'), 'utf8'),
    readFileSync(join(IMPECCABLE, 'SKILL.md'), 'utf8'),
  );
  rmSync(join(IMPECCABLE, 'reference'), { recursive: true, force: true });
  cpSync(join(sorgente, 'reference'), join(IMPECCABLE, 'reference'), { recursive: true });
  writeFileSync(join(IMPECCABLE, 'SKILL.md'), nuovoSkill);
  scriviVersione('impeccable', dopo);
  const esclusi = readdirSync(sorgente).filter((f) => !['SKILL.md', 'reference'].includes(f));
  return {
    prima,
    dopo,
    repo: 'pbakaus/impeccable',
    esterni: [{ titolo: 'File del progetto originale lasciati fuori', testo: esclusi.join('\n') || 'Nessuno.' }],
  };
}

function humanizer(): Esito | null {
  const prima = leggiVersioni().humanizer?.versione ?? '0';
  const scelta = versioneDaTag('humanizer', 'https://github.com/blader/humanizer', 'v', prima);
  if (!scelta) return null;
  const { dopo, dove } = scelta;
  soloFileVeri(dove, ['SKILL.md', 'LICENSE']);
  const nuovoSkill = innestaRegole(
    readFileSync(join(dove, 'SKILL.md'), 'utf8'),
    readFileSync(join(HUMANIZER, 'SKILL.md'), 'utf8'),
  );
  writeFileSync(join(HUMANIZER, 'SKILL.md'), nuovoSkill);
  writeFileSync(join(HUMANIZER, 'LICENSE'), readFileSync(join(dove, 'LICENSE'), 'utf8'));
  scriviVersione('humanizer', dopo);
  return {
    prima,
    dopo,
    repo: 'blader/humanizer',
    esterni: [],
  };
}

function ponytail(): Esito | null {
  const prima = leggiVersioni().ponytail?.versione ?? '0';
  const scelta = versioneDaTag('ponytail', 'https://github.com/DietrichGebert/ponytail', 'v', prima);
  if (!scelta) return null;
  const { dopo, dove } = scelta;
  soloFileVeri(dove, ['LICENSE', ...CARTELLE_PONYTAIL.map((c) => `skills/${c}/SKILL.md`)]);
  for (const c of CARTELLE_PONYTAIL) {
    const altri = fileSotto(join(dove, 'skills', c)).filter((f) => f !== 'SKILL.md');
    if (altri.length) throw new Error(`File non previsti in ${c}: ${altri.join(', ')}`);
    const nostro = `.claude/skills/${c}/SKILL.md`;
    writeFileSync(
      nostro,
      innestaRegole(readFileSync(join(dove, 'skills', c, 'SKILL.md'), 'utf8'), readFileSync(nostro, 'utf8')),
    );
  }
  writeFileSync('.claude/skills/ponytail/LICENSE', readFileSync(join(dove, 'LICENSE')));
  scriviVersione('ponytail', dopo);
  const escluse = readdirSync(join(dove, 'skills')).filter((c) => !CARTELLE_PONYTAIL.includes(c));
  return {
    prima,
    dopo,
    repo: 'DietrichGebert/ponytail',
    esterni: [{ titolo: 'Skill del progetto originale lasciate fuori', testo: escluse.join('\n') || 'Nessuna.' }],
  };
}

/**
 * Per le skill copiate da una repo GitHub senza tag: la versione è la data dell'ultimo commit che tocca la cartella.
 * `smista` divide i file tra quelli da copiare, quelli lasciati fuori e quelli imprevisti, che fermano tutto.
 */
function daCommit(
  skill: string,
  repo: string,
  smista: (percorsi: string[]) => { copia: string[]; esclusi: string[]; imprevisti: string[] },
): Esito | null {
  const installata = leggiVersioni()[skill];
  const nostra = `.claude/skills/${skill}`;
  const cartella = `skills/${skill}`;
  const dove = mkdtempSync(join(tmpdir(), `${skill}-`));
  esegui('git', ['clone', '--quiet', '--no-checkout', '--branch', 'main', repo, dove]);
  const elenco = esegui('git', ['log', '--first-parent', '--format=%H %cI %s', '--', cartella], dove);
  const proposta = commitDaProporre(commitDaElenco(elenco), installata?.commit ?? '', daSaltare(skill), new Date());
  if (!proposta) return null;
  const { scelto, nuovi } = proposta;
  esegui('git', ['checkout', '--quiet', '--detach', scelto.hash], dove);

  const sorgente = join(dove, cartella);
  soloFileVeri(dove, ['LICENSE', cartella]);
  const { copia, esclusi, imprevisti } = smista(fileSotto(sorgente));
  if (imprevisti.length) throw new Error(`File non previsti in ${skill}: ${imprevisti.join(', ')}`);
  soloFileVeri(sorgente, copia);
  const nuovoSkill = innestaRegole(
    readFileSync(join(sorgente, 'SKILL.md'), 'utf8'),
    readFileSync(join(nostra, 'SKILL.md'), 'utf8'),
  );
  for (const f of fileSotto(nostra)) if (f !== 'PROVENIENZA.md') rmSync(join(nostra, f));
  for (const f of copia) {
    mkdirSync(dirname(join(nostra, f)), { recursive: true });
    writeFileSync(join(nostra, f), readFileSync(join(sorgente, f)));
  }
  writeFileSync(join(nostra, 'SKILL.md'), nuovoSkill);
  writeFileSync(join(nostra, 'LICENSE'), readFileSync(join(dove, 'LICENSE')));
  const dopo = versioneDaData(scelto.data);
  scriviVersione(skill, dopo, scelto.hash);

  return {
    prima: installata?.versione ?? '0',
    dopo,
    commit: scelto.hash,
    esterni: [
      {
        titolo: `Commit del progetto originale (${nuovi.length})`,
        testo: nuovi.map((c) => `${c.hash.slice(0, 7)} ${c.titolo}`).join('\n'),
      },
      { titolo: 'File del progetto originale lasciati fuori', testo: esclusi.join('\n') || 'Nessuno.' },
    ],
  };
}

const securityAudit = () =>
  daCommit('security-audit', 'https://github.com/cloudflare/security-audit-skill', smistaFileAudit);
const cloudflare = (skill: string) => () =>
  daCommit(skill, 'https://github.com/cloudflare/skills', smistaFileCloudflare);

function openSpec(): Esito | null {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
    packages: Record<string, { version?: string }>;
  };
  const prima = lock.packages['node_modules/@fission-ai/openspec']?.version ?? '0';
  const dopo = ultimaMatura('@fission-ai/openspec', prima, daSaltare('openspec'));
  if (!dopo) return null;
  esegui('npm', [
    'install',
    '--save-dev',
    `@fission-ai/openspec@${dopo}`,
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
  ]);
  esegui('npx', ['--no-install', 'openspec', 'update']);
  const fuori = fuoriDalleSkillOpenSpec(statoGit().map((f) => f.percorso));
  if (fuori.length) throw new Error(`openspec update ha cambiato file fuori dalle skill: ${fuori.join(', ')}`);
  return { prima, dopo, repo: 'Fission-AI/OpenSpec', esterni: [] };
}

const SKILL: Record<string, () => Esito | null> = {
  'modern-web-guidance': modernWebGuidance,
  impeccable,
  humanizer,
  ponytail,
  'security-audit': securityAudit,
  'workers-best-practices': cloudflare('workers-best-practices'),
  'durable-objects': cloudflare('durable-objects'),
  openspec: openSpec,
};

const skill = process.argv[2] ?? '';
const aggiorna = SKILL[skill];
if (!aggiorna) {
  console.error(`Skill sconosciuta "${skill}". Valori: ${Object.keys(SKILL).join(', ')}`);
  process.exit(2);
}
const esito = aggiorna();
if (!esito) {
  console.log(`${skill}: nessuna versione nuova.`);
  process.exit(0);
}
if (esito.repo) esito.esterni.push(await noteDiRilascio(esito.repo, esito.prima, esito.dopo));
const pacco: Pacco = {
  skill,
  prima: esito.prima,
  dopo: esito.dopo,
  commit: esito.commit,
  file: statoGit().map(({ stato, percorso }) => ({
    percorso,
    contenuto: stato === 'D' ? null : contenutoVero(percorso),
  })),
  esterni: esito.esterni,
};
const destinazione = process.env.PACCO ?? join(tmpdir(), `pacco-${skill}.json`);
writeFileSync(destinazione, JSON.stringify(pacco));
console.log(
  `${skill}: ${esito.prima} -> ${esito.dopo}, ${pacco.file.length} file cambiati, scritti in ${destinazione}`,
);
