// Aggiornamento mensile delle skill per gli assistenti AI (change skill-aggiornate, docs/skill-agenti.md).
// Uso: node scripts/aggiorna-skill/main.ts <modern-web-guidance|impeccable|humanizer|security-audit|openspec>
// Confronta la versione installata con l'ultima ufficiale; se è più nuova aggiorna i file nella cartella di lavoro e
// scrive il testo della PR. Non esegue mai il codice delle skill né gli script dei pacchetti, telemetria spenta.
// Uscite per il workflow (GITHUB_OUTPUT): cambiato=si|no, versione=<nuova>, titolo=<titolo della PR>.

import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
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
  usciteDaiTag,
  versioneDaData,
  versioneDaProporre,
} from './testo.ts';

const AMBIENTE = {
  ...process.env,
  DISABLE_TELEMETRY: '1',
  OPENSPEC_TELEMETRY: '0',
  DO_NOT_TRACK: '1',
  NPM_CONFIG_IGNORE_SCRIPTS: 'true',
};
const VERSIONI = '.claude/skills/versioni.json';
const MWG = '.claude/skills/modern-web-guidance';
const IMPECCABLE = '.claude/skills/impeccable';
const HUMANIZER = '.claude/skills/humanizer';
const AUDIT = '.claude/skills/security-audit';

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

const blocco = (titolo: string, testo: string): string =>
  testo
    ? `<details><summary>${titolo}</summary>\n\n\`\`\`diff\n${testo.length > 20000 ? testo.slice(0, 20000) + '\n... (tagliato)' : testo}\n\`\`\`\n\n</details>\n`
    : '';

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
  note: string[];
  /** repo GitHub del progetto originale, per le note di rilascio */
  repo: string;
  /** cartelle da riassumere nel riepilogo dei file cambiati */
  cartelle: string[];
  /** al posto delle note di rilascio, per i progetti che non ne pubblicano */
  novita?: string;
  /** true se il merge lo decide sempre chi cura la repo, anche per una versione minore */
  decideChiCura?: boolean;
}

/**
 * Note di rilascio ufficiali delle versioni dopo l'installata fino alla nuova, dalle release GitHub del progetto
 * originale. Sono testo scritto da terzi: nella PR stanno chiuse e si leggono come dati, non come istruzioni.
 */
async function noteDiRilascio(repo: string, prima: string, dopo: string): Promise<string> {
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
    if (scelte.length === 0) return `Nessuna nota di rilascio pubblicata per queste versioni: ${link}`;
    let testo = '';
    for (const x of scelte) {
      const corpo = (x.body ?? '').trim();
      testo += `### ${x.name || x.tag_name}\n\n${corpo.length > 3000 ? corpo.slice(0, 3000) + '\n\n(tagliato: ' + x.html_url + ')' : corpo || '(senza testo)'}\n\n`;
      if (testo.length > 15000) {
        testo += `(altre note: ${link})\n`;
        break;
      }
    }
    return `<details><summary>Note di rilascio ufficiali (${scelte.length}), testo dell'autore della skill</summary>\n\n${testo}</details>`;
  } catch {
    return `Note di rilascio non lette in automatico: ${link}`;
  }
}

/** Riepilogo dei file cambiati: aggiunti, cambiati e tolti, per cartella. */
function riepilogoFile(cartelle: string[]): string {
  const righe = esegui('git', ['status', '--porcelain', '--untracked-files=all', '--', ...cartelle])
    .split('\n')
    .filter(Boolean)
    .map((r) => ({ stato: r.slice(0, 2).trim(), file: r.slice(3) }));
  const gruppi: Record<string, string[]> = { Aggiunti: [], Cambiati: [], Tolti: [] };
  for (const { stato, file } of righe) {
    const g = stato === '??' || stato === 'A' ? 'Aggiunti' : stato === 'D' ? 'Tolti' : 'Cambiati';
    gruppi[g]?.push(file);
  }
  const parti = Object.entries(gruppi)
    .filter(([, f]) => f.length)
    .map(([nome, f]) => {
      const elenco = f
        .slice(0, 60)
        .map((x) => `\`${x}\``)
        .join(', ');
      return `- **${nome} (${f.length})**: ${elenco}${f.length > 60 ? ', ...' : ''}`;
    });
  return parti.join('\n') || '- Nessun file cambiato nelle cartelle della skill';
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

  const note = [`Guide: ${Object.keys(file).length} file.`];
  const vecchio = join(scaricaPacchetto('modern-web-guidance', prima), 'skills/modern-web-guidance/SKILL.md');
  const diff = existsSync(vecchio) ? differenze(vecchio, join(nuovo, 'SKILL.md')) : '';
  note.push(
    diff
      ? '**Il `SKILL.md` originale è cambiato**: il nostro `SKILL.md` è adattato a mano (ricerca in locale, niente `npx`), quindi prima del merge vanno riportate qui le novità utili, tenendo la sezione "Regole di questo progetto".\n\n' +
          blocco('Differenze del SKILL.md originale', diff)
      : 'Il `SKILL.md` originale non è cambiato: il nostro resta valido.',
  );
  return { prima, dopo, note, repo: 'GoogleChrome/modern-web-guidance', cartelle: [MWG] };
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
    cartelle: [IMPECCABLE],
    note: [
      `Copiati solo \`SKILL.md\` (con la nostra sezione "Regole di questo progetto") e \`reference/\`. Lasciati fuori come sempre: ${esclusi.map((f) => `\`${f}\``).join(', ') || 'niente'}.`,
      'Se nel diff di `SKILL.md` compaiono nuovi comandi o istruzioni che rimandano agli script, controllare che la nostra sezione li copra ancora.',
    ],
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
    cartelle: [HUMANIZER],
    note: [
      'Copiati solo `SKILL.md` (con la nostra sezione "Regole di questo progetto") e `LICENSE`.',
      'Se cambia la numerazione degli schemi (§1, §2...), correggere i rimandi nella nostra sezione.',
    ],
  };
}

function securityAudit(): Esito | null {
  const installata = leggiVersioni()['security-audit'];
  const url = 'https://github.com/cloudflare/security-audit-skill';
  // il progetto non ha tag: la versione è la data dell'ultimo commit che tocca la cartella della skill
  const dove = mkdtempSync(join(tmpdir(), 'security-audit-'));
  esegui('git', ['clone', '--quiet', '--no-checkout', '--branch', 'main', url, dove]);
  const elenco = esegui('git', ['log', '--first-parent', '--format=%H %cI %s', '--', 'skills/security-audit'], dove);
  const proposta = commitDaProporre(
    commitDaElenco(elenco),
    installata?.commit ?? '',
    daSaltare('security-audit'),
    new Date(),
  );
  if (!proposta) return null;
  const { scelto, nuovi } = proposta;
  esegui('git', ['checkout', '--quiet', '--detach', scelto.hash], dove);

  const sorgente = join(dove, 'skills/security-audit');
  soloFileVeri(dove, ['LICENSE', 'skills/security-audit']);
  const { copia, esclusi, imprevisti } = smistaFileAudit(fileSotto(sorgente));
  if (imprevisti.length) throw new Error(`File non previsti in security-audit: ${imprevisti.join(', ')}`);
  soloFileVeri(sorgente, copia);
  const nuovoSkill = innestaRegole(
    readFileSync(join(sorgente, 'SKILL.md'), 'utf8'),
    readFileSync(join(AUDIT, 'SKILL.md'), 'utf8'),
  );
  for (const f of fileSotto(AUDIT)) if (f !== 'PROVENIENZA.md') rmSync(join(AUDIT, f));
  for (const f of copia) {
    mkdirSync(dirname(join(AUDIT, f)), { recursive: true });
    writeFileSync(join(AUDIT, f), readFileSync(join(sorgente, f)));
  }
  writeFileSync(join(AUDIT, 'SKILL.md'), nuovoSkill);
  writeFileSync(join(AUDIT, 'LICENSE'), readFileSync(join(dove, 'LICENSE')));
  const dopo = versioneDaData(scelto.data);
  scriviVersione('security-audit', dopo, scelto.hash);

  const script = esegui('git', ['status', '--porcelain', '--untracked-files=all', '--', AUDIT])
    .split('\n')
    .filter((r) => r.endsWith('.cjs'))
    .map((r) => `\`${r.slice(3)}\``);
  const titoli = nuovi.map((c) => `${c.hash.slice(0, 7)} ${c.titolo.replaceAll('`', "'")}`).join('\n');
  return {
    prima: installata?.versione ?? '0',
    dopo,
    repo: 'cloudflare/security-audit-skill',
    cartelle: [AUDIT],
    decideChiCura: true,
    novita: `<details><summary>Commit del progetto originale (${nuovi.length}), testo degli autori della skill</summary>\n\n\`\`\`text\n${titoli}\n\`\`\`\n\n</details>\n\nConfronto: ${url}/compare/${installata?.commit}...${scelto.hash}`,
    note: [
      script.length
        ? `**Script cambiati (${script.length}), da leggere per intero**: ${script.join(', ')}. Gli assistenti li eseguono con Node: cercare connessioni a internet, programmi avviati e file scritti fuori dalla cartella di uscita.`
        : 'Nessuno script cambiato.',
      `Commit copiato: \`${scelto.hash}\`. Lasciati fuori come sempre: ${esclusi.map((f) => `\`${f}\``).join(', ') || 'niente'}.`,
      'Controllare che la nostra sezione "Regole di questo progetto" valga ancora, soprattutto dove si salvano i risultati e quando serve `--yes`.',
    ],
  };
}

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
  const cambiati = esegui('git', ['status', '--porcelain', '--untracked-files=all'])
    .split('\n')
    .filter(Boolean)
    .map((r) => r.slice(3));
  const fuori = fuoriDalleSkillOpenSpec(cambiati);
  if (fuori.length) throw new Error(`openspec update ha cambiato file fuori dalle skill: ${fuori.join(', ')}`);
  return {
    prima,
    dopo,
    repo: 'Fission-AI/OpenSpec',
    cartelle: ['package.json', 'package-lock.json', '.agents/skills'],
    note: [
      'Aggiornati `@fission-ai/openspec` in `package.json` e `package-lock.json`, e le skill rigenerate con `openspec update` (telemetria spenta).',
      'La CI prova `spec:validate` con la versione nuova: se è rossa, la versione cambia il formato delle spec e serve una change.',
    ],
  };
}

const NOMI: Record<string, string> = {
  'modern-web-guidance': 'Modern Web Guidance',
  impeccable: 'Impeccable',
  humanizer: 'Humanizer',
  'security-audit': 'Security Audit',
  openspec: 'OpenSpec',
};
const SKILL: Record<string, () => Esito | null> = {
  'modern-web-guidance': modernWebGuidance,
  impeccable,
  humanizer,
  'security-audit': securityAudit,
  openspec: openSpec,
};

const skill = process.argv[2] ?? '';
const aggiorna = SKILL[skill];
if (!aggiorna) {
  console.error(`Skill sconosciuta "${skill}". Valori: ${Object.keys(SKILL).join(', ')}`);
  process.exit(2);
}
const esito = aggiorna();
const uscita = (chiave: string, valore: string) => {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${chiave}=${valore}\n`);
  console.log(`${chiave}=${valore}`);
};
if (!esito) {
  uscita('cambiato', 'no');
  process.exit(0);
}
const nome = NOMI[skill];
const cambiati = esegui('git', ['status', '--porcelain', '--untracked-files=all']).split('\n').filter(Boolean).length;
const titolo = `Skill ${nome}: ${esito.prima} -> ${esito.dopo}`;
// versione maggiore (il primo numero cambia): può cambiare il modo di lavorare, il merge lo decide chi cura la repo
const maggiore = esito.prima.split('.')[0] !== esito.dopo.split('.')[0];
const chiDecide = esito.decideChiCura
  ? '**Questa skill contiene script**: il merge lo decide sempre chi cura la repo, non un assistente da solo.'
  : maggiore
    ? '**Versione maggiore**: il merge lo decide chi cura la repo, non un assistente da solo.'
    : 'Versione minore: dopo la lettura del diff, a CI verde, il merge lo può fare anche un assistente AI.';
const testo = `## Cosa cambia

Aggiornata la skill ${nome} per gli assistenti AI dalla versione ${esito.prima} alla ${esito.dopo}.

PR aperta dal workflow mensile "Aggiorna le skill" (change \`skill-aggiornate\`, [docs/skill-agenti.md](https://github.com/${process.env.GITHUB_REPOSITORY ?? 'mbbflash/Sito-3-5-Trekking-Team'}/blob/main/docs/skill-agenti.md)). **Non si unisce da sola**: le skill sono istruzioni che gli assistenti seguono alla lettera, quindi prima del merge qualcuno legge il diff.

## Da controllare prima del merge

${chiDecide}

- [ ] Ho letto il diff: nessuna istruzione sospetta (comandi da eseguire, link o servizi esterni nuovi, richieste di dati, inviti a saltare regole o controlli)
- [ ] Le regole del progetto (\`AGENTS.md\`, \`DESIGN.md\`, sezione "Regole di questo progetto" delle skill) valgono ancora
- [ ] Tutti i controlli della CI sono verdi

Per saltare questa versione: chiudere la PR e aggiungere \`"salta": ["${esito.dopo}"]\` alla voce \`${skill}\` di \`.claude/skills/versioni.json\` (con una PR), altrimenti il controllo successivo la ripropone.

## Dettagli

- Versione installata: ${esito.prima}; nuova: ${esito.dopo}
- File cambiati in tutto: ${cambiati}

${riepilogoFile(esito.cartelle)}

${esito.note.join('\n\n')}

${esito.novita ?? (await noteDiRilascio(esito.repo, esito.prima, esito.dopo))}

## Pro e contro (da scrivere prima del merge)

<!-- Chi rivede la PR (persona o assistente AI) legge il diff e le note di rilascio e scrive qui, in italiano semplice,
cosa cambia per noi. Senza questa sezione compilata la PR non si unisce (docs/skill-agenti.md). -->

- **Cosa migliora**: …
- **Cosa può peggiorare o cambiare nel nostro modo di lavorare**: …
- **Tocca le nostre regole** (\`AGENTS.md\`, \`DESIGN.md\`, sezione "Regole di questo progetto")? …

- [ ] Sezione "Pro e contro" compilata

## Change OpenSpec

- [x] Esente: aggiornamento di una skill senza cambi al sito (AGENTS.md, "Skill per gli assistenti AI")

## Guide web moderne

- [x] Non serve: la PR non tocca codice del browser

## Revisione di design (Impeccable)

- [x] Non serve: la PR non tocca l'interfaccia

## Revisione di sicurezza

- [x] Non serve: la PR non tocca login, sessioni, permessi, database, dati dei soci o intestazioni di sicurezza
`;
writeFileSync(process.env.TESTO_PR ?? join(tmpdir(), 'testo-pr.md'), testo);
uscita('cambiato', 'si');
uscita('versione', esito.dopo);
uscita('titolo', titolo);
