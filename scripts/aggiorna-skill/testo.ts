// Parti pure dell'aggiornamento mensile delle skill (change skill-aggiornate): niente file, rete o processi,
// così si provano nei test unitari. Il lavoro con file e comandi è in main.ts.

/** Confronta due versioni "1.2.3": negativo se a < b, zero se uguali, positivo se a > b. */
export function confrontaVersioni(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** La versione stabile più alta di un elenco (scarta le anteprime come "2.0.0-beta.1"); null se non ce ne sono. */
export function ultimaVersione(versioni: string[]): string | null {
  const stabili = versioni.filter((v) => /^\d+(\.\d+)*$/.test(v));
  if (stabili.length === 0) return null;
  return stabili.reduce((max, v) => (confrontaVersioni(v, max) > 0 ? v : max));
}

export const GIORNI_QUARANTENA = 3;

/**
 * La versione da proporre: la più alta tra quelle stabili, più nuove dell'installata e uscite da almeno `giorni`
 * giorni (quarantena: le versioni sbagliate o malevole di solito vengono ritirate nei primi giorni). null se nessuna.
 */
export function versioneDaProporre(
  uscite: { versione: string; data: string }[],
  installata: string,
  adesso: Date,
  giorni = GIORNI_QUARANTENA,
): string | null {
  const limite = adesso.getTime() - giorni * 24 * 60 * 60 * 1000;
  const mature = uscite
    .filter((u) => Date.parse(u.data) <= limite && confrontaVersioni(u.versione, installata) > 0)
    .map((u) => u.versione);
  return ultimaVersione(mature);
}

/** Versioni e date da un elenco di tag git "<prefisso>1.2.3 <data>"; gli altri tag (anteprime, altri prefissi) si ignorano. */
export function usciteDaiTag(elenco: string, prefisso: string): { versione: string; data: string }[] {
  return elenco
    .split('\n')
    .map((r) => r.trim())
    .filter((r) => r.startsWith(prefisso))
    .map((r) => /^(\d+(?:\.\d+)*) (\S+)$/.exec(r.slice(prefisso.length)))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ versione: m[1] ?? '', data: m[2] ?? '' }));
}

/** Percorsi che non sono testo markdown: nelle cartelle delle skill non ne devono arrivare. */
export function nonMarkdown(percorsi: string[]): string[] {
  return percorsi.filter((p) => !p.toLowerCase().endsWith('.md'));
}

/**
 * Collegamenti simbolici incontrati lungo i percorsi indicati, cartelle comprese. Nelle skill si copiano solo file veri:
 * un collegamento non è testo, quindi ferma l'aggiornamento come ogni altro file inatteso.
 */
export function collegamentiNei(percorsi: string[], eCollegamento: (percorso: string) => boolean): string[] {
  const tratti = percorsi.flatMap((p) => {
    const parti = p.split('/');
    return parti.map((_, i) => parti.slice(0, i + 1).join('/'));
  });
  return [...new Set(tratti)].filter(eCollegamento);
}

/** Un commit del progetto originale; `data` è la data del commit in formato ISO. */
export interface Commit {
  hash: string;
  data: string;
  titolo: string;
}

/** Commit da un elenco "<hash> <data ISO> <titolo>", dal più nuovo al più vecchio (git log). */
export function commitDaElenco(elenco: string): Commit[] {
  return elenco
    .split('\n')
    .map((r) => /^([0-9a-f]{40}) (\S+) (.*)$/.exec(r.trim()))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ hash: m[1] ?? '', data: m[2] ?? '', titolo: m[3] ?? '' }));
}

/** Versione di una skill senza tag: la data del commit in UTC, per esempio "2026.12.17". */
export const versioneDaData = (data: string): string => new Date(data).toISOString().slice(0, 10).replaceAll('-', '.');

/**
 * Per le skill senza tag: il commit più recente dopo quello installato, uscito da almeno `giorni` giorni e non tra le
 * versioni saltate, con tutti i commit nuovi fino a quello. null se non c'è niente di nuovo. Si ferma se il commit
 * installato non è più nella storia: vuol dire che il progetto originale l'ha riscritta.
 */
export function commitDaProporre(
  commit: Commit[],
  installato: string,
  salta: string[],
  adesso: Date,
  giorni = GIORNI_QUARANTENA,
): { scelto: Commit; nuovi: Commit[] } | null {
  const posizione = commit.findIndex((c) => c.hash === installato);
  if (posizione < 0) throw new Error(`Il commit installato ${installato} non è nella storia del progetto originale`);
  const limite = adesso.getTime() - giorni * 24 * 60 * 60 * 1000;
  const dopo = commit.slice(0, posizione);
  const primo = dopo.findIndex((c) => Date.parse(c.data) <= limite && !salta.includes(versioneDaData(c.data)));
  const scelto = dopo[primo];
  return scelto ? { scelto, nuovi: dopo.slice(primo) } : null;
}

/**
 * Elenco chiuso dei file della skill security-audit (change skill-audit-sicurezza): guide, script .cjs e due schemi.
 * Test, esempi e lettore per Oh My Pi si lasciano fuori; tutto il resto è imprevisto e ferma l'aggiornamento.
 */
export function smistaFileAudit(percorsi: string[]): { copia: string[]; esclusi: string[]; imprevisti: string[] } {
  const esito = { copia: [] as string[], esclusi: [] as string[], imprevisti: [] as string[] };
  for (const p of percorsi) {
    if (p.endsWith('.test.cjs') || /(^|\/)examples\//.test(p) || /^delegate\/omp-[^/]+$/.test(p)) esito.esclusi.push(p);
    else if (/\.(md|cjs)$/.test(p) || p === 'report-schema.json' || p === 'diff-review/review-schema.json')
      esito.copia.push(p);
    else esito.imprevisti.push(p);
  }
  return esito;
}

/**
 * Elenco chiuso dei file delle due skill di Cloudflare (change skill-cloudflare): SKILL.md e le guide in references/. La
 * guida per mandare segnalazioni apre issue pubbliche, quindi resta fuori; tutto il resto ferma l'aggiornamento.
 */
export function smistaFileCloudflare(percorsi: string[]): {
  copia: string[];
  esclusi: string[];
  imprevisti: string[];
} {
  const esito = { copia: [] as string[], esclusi: [] as string[], imprevisti: [] as string[] };
  for (const p of percorsi) {
    if (p === 'references/skill-feedback.md') esito.esclusi.push(p);
    else if (p === 'SKILL.md' || /^references\/[^/]+\.md$/.test(p)) esito.copia.push(p);
    else esito.imprevisti.push(p);
  }
  return esito;
}

export interface Guida {
  id: string;
  description: string;
  category: string;
}

const CATEGORIE: Record<string, string> = {
  accessibility: 'Accessibilità',
  'built-in-ai': 'AI nel browser',
  css: 'CSS',
  forms: 'Moduli',
  html: 'HTML e web component',
  js: 'JavaScript',
  performance: 'Prestazioni',
  privacy: 'Privacy',
  pwa: 'PWA (app installabile)',
  security: 'Sicurezza',
  'ui-atoms': "Elementi base dell'interfaccia",
  'ui-behaviors': "Comportamenti dell'interfaccia",
  'ui-components': "Componenti dell'interfaccia",
  'user-experience': "Esperienza d'uso",
  'visual-design': 'Aspetto visivo',
  wasm: 'WebAssembly',
  webmcp: 'WebMCP',
};

/**
 * INDICE.md di Modern Web Guidance: una riga per guida (id, file, descrizione originale), raggruppate per categoria.
 * `file` dà il percorso di ogni guida ("guides/<categoria>/<id>.md"); le guide con un file ma senza voce in
 * guides.json si aggiungono con il loro primo titolo (`titoli`).
 */
export function generaIndice(
  versione: string,
  guide: Guida[],
  file: Record<string, string>,
  titoli: Record<string, string>,
): string {
  const tutte: Guida[] = [...guide];
  const conVoce = new Set(guide.map((g) => g.id));
  for (const [id, percorso] of Object.entries(file)) {
    if (conVoce.has(id)) continue;
    const categoria = percorso.split('/')[1] ?? 'altro';
    const titolo = titoli[id] ?? id;
    tutte.push({ id, category: categoria, description: `${titolo}. Not listed in the original index.` });
  }
  const perCategoria = new Map<string, Guida[]>();
  for (const g of tutte) {
    if (!file[g.id]) throw new Error(`La guida "${g.id}" è nell'indice originale ma non ha un file`);
    perCategoria.set(g.category, [...(perCategoria.get(g.category) ?? []), g]);
  }
  const righe = [
    '# Indice delle guide',
    '',
    `Generato da \`gen/guides.json\` del pacchetto \`modern-web-guidance\` ${versione} da \`scripts/aggiorna-skill/\`: non modificarlo a mano.`,
    'Una riga per guida: id, file da leggere, descrizione originale in inglese. Si cerca con parole inglesi',
    '(`grep -i "dialog" .claude/skills/modern-web-guidance/INDICE.md`) e poi si apre il file indicato.',
    "Le guide generali di ogni disciplina hanno l'id uguale alla categoria (`html`, `css`, `js`, `forms`,",
    '`accessibility`, `performance`, `security`) o un nome generale (`color`, `typography`, `motion`, `dark-mode`).',
    '',
  ];
  for (const categoria of [...perCategoria.keys()].sort()) {
    righe.push(`## ${CATEGORIE[categoria] ?? categoria} (\`${categoria}\`)`, '');
    const elenco = (perCategoria.get(categoria) ?? []).toSorted((a, b) => a.id.localeCompare(b.id));
    for (const g of elenco) {
      const descrizione = g.description.split(/\s+/).join(' ').trim().replaceAll('|', '\\|');
      righe.push(`- **${g.id}** ([${file[g.id]}](${file[g.id]})): ${descrizione}`);
    }
    righe.push('');
  }
  return righe.join('\n');
}

/** Id delle guide citate con `retrieve "<id>"` che non hanno un file. */
export function rimandiMancanti(testi: string[], ids: Set<string>): string[] {
  const mancanti = new Set<string>();
  for (const t of testi)
    for (const m of t.matchAll(/retrieve "([^"]+)"/g)) if (m[1] && !ids.has(m[1])) mancanti.add(m[1]);
  return [...mancanti].sort();
}

export const INIZIO_REGOLE = '<!-- regole del progetto: inizio -->';
export const FINE_REGOLE = '<!-- regole del progetto: fine -->';

/**
 * Nuovo SKILL.md di Impeccable, Humanizer o Ponytail: quello originale con la nostra sezione "Regole di questo progetto" (presa tra le
 * marcature del SKILL.md attuale) rimessa subito dopo l'intestazione YAML.
 */
export function innestaRegole(originale: string, attuale: string): string {
  const inizio = attuale.indexOf(INIZIO_REGOLE);
  const fine = attuale.indexOf(FINE_REGOLE);
  if (inizio < 0 || fine < inizio) throw new Error('Marcature delle regole del progetto mancanti nel SKILL.md attuale');
  const regole = attuale.slice(inizio, fine + FINE_REGOLE.length);
  const intestazione = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(originale);
  if (!intestazione) throw new Error("Il nuovo SKILL.md non ha l'intestazione YAML");
  const corpo = originale.slice(intestazione[0].length).replace(/^\s*\n/, '');
  return `${intestazione[0]}\n${regole}\n\n${corpo}`;
}

/** File che `openspec update` non deve toccare: tutto ciò che non è pacchetto, lockfile o skill. */
export function fuoriDalleSkillOpenSpec(cambiati: string[]): string[] {
  return cambiati.filter(
    (f) => !['package.json', 'package-lock.json'].includes(f) && !/^\.(agents|claude)\/skills\//.test(f),
  );
}
