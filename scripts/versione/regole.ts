// Versioni del sito e changelog (change versioni-semantiche): parti pure, provate in tests/unit/changelog.test.ts.
// main.ts legge i file, git e GitHub. Il quiz ha un numero suo, ricavato dalle voci "Quiz: ..." (change versione-del-quiz).

export const REPO = 'https://github.com/mbbflash/Sito-3-5-Trekking-Team';
export const PROSSIMA = 'Prossima versione';
export const DA_ORDINARE = 'Da ordinare';
export const NOVITA = 'Novità';
export const GRUPPI = [NOVITA, 'Correzioni e miglioramenti', 'Dietro le quinte'];
const RIASSUNTO_DA_SCRIVERE = '_Riassunto da scrivere._';
const NEL_README = 5;
const QUIZ = 'Quiz: ';
/** Prima versione del quiz; la 1.0.0 arriva con la prima serata giocata (npm run versione -- quiz-grande). */
const PRIMA_DEL_QUIZ = '0.1.0';

export interface Versione {
  /** null per la sezione "Prossima versione", ancora senza numero */
  numero: string | null;
  data: string;
  /** versione del quiz uscita con questa versione del sito; null se il quiz non è cambiato */
  quiz: string | null;
  riassunto: string;
  /** solo nelle versioni ricostruite: nome di allora e commit pubblicato */
  origine: string;
  gruppi: Map<string, string[]>;
}

export interface Pr {
  numero: number;
  titolo: string;
  autore: string;
}

const TITOLO = /^## (?:(\d+\.\d+\.\d+) \((.+)\)|Prossima versione)$/;
const RIGA_QUIZ = /^Con il quiz (\d+\.\d+\.\d+)\.$/;

/** Divide il changelog in intestazione, versioni (dalla più recente) e link agli autori in fondo. */
export function leggi(testo: string): { testa: string; versioni: Versione[]; coda: string } {
  const [corpo = '', ...link] = testo.split(/^(?=\[[^\]]+\]: )/m);
  const [testa = '', ...sezioni] = corpo.split(/^(?=## )/m);
  return { testa, versioni: sezioni.map(leggiVersione), coda: link.join('') };
}

function leggiVersione(sezione: string): Versione {
  const righe = sezione.split('\n').map((r) => r.trimEnd());
  const titolo = TITOLO.exec(righe[0] ?? '');
  if (!titolo) throw new Error(`Titolo di versione non riconosciuto: "${righe[0]}"`);
  const v: Versione = {
    numero: titolo[1] ?? null,
    data: titolo[2] ?? '',
    quiz: null,
    riassunto: '',
    origine: '',
    gruppi: new Map(),
  };
  let voci: string[] | undefined;
  for (const riga of righe.slice(1).filter(Boolean)) {
    if (riga.startsWith('### ')) v.gruppi.set(riga.slice(4), (voci = []));
    else if (riga.startsWith('- ') && voci) voci.push(riga.slice(2));
    else if (voci) throw new Error(`Riga fuori posto nella versione ${v.numero ?? PROSSIMA}: "${riga}"`);
    else if (RIGA_QUIZ.test(riga)) v.quiz = RIGA_QUIZ.exec(riga)?.[1] ?? null;
    else if (riga.startsWith('Pubblicata come ')) v.origine = riga;
    else v.riassunto = `${v.riassunto} ${riga}`.trim();
  }
  return v;
}

export function scriviVersione(v: Versione): string {
  const pezzi = [v.numero ? `## ${v.numero} (${v.data})` : `## ${PROSSIMA}`, v.riassunto || RIASSUNTO_DA_SCRIVERE];
  if (v.quiz) pezzi.push(`Con il quiz ${v.quiz}.`);
  if (v.origine) pezzi.push(v.origine);
  const ordine = [DA_ORDINARE, ...GRUPPI];
  for (const [gruppo, voci] of [...v.gruppi].sort(([a], [b]) => ordine.indexOf(a) - ordine.indexOf(b)))
    if (voci.length) pezzi.push(`### ${gruppo}`, voci.map((x) => `- ${x}`).join('\n'));
  return pezzi.join('\n\n') + '\n\n';
}

/** Rimette insieme il changelog; in fondo c'è un link al profilo per ogni autore citato. */
export function scrivi(testa: string, versioni: Versione[]): string {
  return testa + versioni.map(scriviVersione).join('') + linkAutori(versioni);
}

const tutteLeVoci = (v: Versione) => [...v.gruppi.values()].flat();

/** Autori di una versione, nell'ordine in cui compaiono: sono in fondo a ogni voce, "· [nome]". */
export function autori(v: Versione): string[] {
  return [...new Set(tutteLeVoci(v).flatMap((voce) => /· \[([\w-]+)\]$/.exec(voce)?.[1] ?? []))];
}

export function linkAutori(versioni: Versione[]): string {
  const nomi = [...new Set(versioni.flatMap(autori))].sort();
  return nomi.map((n) => `[${n}]: https://github.com/${n}\n`).join('');
}

export function prCitate(v: Versione): Set<number> {
  const numeri = tutteLeVoci(v).flatMap((voce) => [...voce.matchAll(/\[#(\d+)\]\(/g)].map((m) => Number(m[1])));
  return new Set(numeri);
}

/** Commit pubblicato di una versione ricostruita, che non ha un tag `vX.Y.Z`. */
export const commitOrigine = (v: Versione) => /commit `([0-9a-f]{7,40})`/.exec(v.origine)?.[1];

export const haNovita = (v: Versione) => Boolean(v.gruppi.get(NOVITA)?.length);

export function prossimoNumero(precedente: string, novita: boolean, grande = false): string {
  const [x = 0, y = 0, z = 0] = precedente.split('.').map(Number);
  if (grande) return `${x + 1}.0.0`;
  return novita ? `${x}.${y + 1}.0` : `${x}.${y}.${z + 1}`;
}

const vociQuiz = (voci: string[] | undefined) => (voci ?? []).filter((x) => x.startsWith(QUIZ));

/** L'ultima versione del quiz tra quelle date, con la data in cui è uscita. */
export function quizAttuale(versioni: Versione[]): { numero: string; data: string } | null {
  const v = versioni.find((x) => x.quiz);
  return v?.quiz ? { numero: v.quiz, data: v.data } : null;
}

/** Numero del quiz per una versione, con le regole del sito applicate alle sole voci del quiz; null se non ne ha. */
export function prossimoQuiz(v: Versione, precedenti: Versione[], grande = false): string | null {
  if (!vociQuiz(tutteLeVoci(v)).length) return null;
  const prima = quizAttuale(precedenti);
  return prima ? prossimoNumero(prima.numero, vociQuiz(v.gruppi.get(NOVITA)).length > 0, grande) : PRIMA_DEL_QUIZ;
}

/** Problemi del changelog: numeri fuori regola, voci da ordinare o senza PR e autore, PR ripetute. Vuoto se è a posto. */
export function problemi(versioni: Versione[]): string[] {
  const trovati: string[] = [];
  const viste = new Map<number, string>();
  versioni.forEach((v, i) => {
    const nome = v.numero ?? PROSSIMA;
    if (!v.numero)
      trovati.push(`"${PROSSIMA}" non ha ancora un numero: completa la sezione e rilancia npm run versione.`);
    if (!v.riassunto || v.riassunto === RIASSUNTO_DA_SCRIVERE) trovati.push(`${nome}: manca il riassunto.`);
    for (const gruppo of v.gruppi.keys())
      if (!GRUPPI.includes(gruppo)) trovati.push(`${nome}: il gruppo "${gruppo}" non è tra ${GRUPPI.join(', ')}.`);
    const voci = tutteLeVoci(v);
    if (!voci.length) trovati.push(`${nome}: non ha voci.`);
    for (const voce of voci)
      if (!/ \(\[(?:#\d+|[0-9a-f]{7})\]\(https:[^)]+\).*\) · (?:\[[\w-]+\]|automatico)$/.test(voce))
        trovati.push(`${nome}: la voce "${voce}" deve finire con il link alla PR e l'autore.`);
    for (const pr of prCitate(v)) {
      if (viste.has(pr)) trovati.push(`La PR ${pr} compare sia nella ${viste.get(pr)} sia nella ${nome}.`);
      viste.set(pr, nome);
    }
    if (v.numero) {
      const precedenti = versioni.slice(i + 1);
      const quiz = prossimoQuiz(v, precedenti);
      if (v.quiz !== quiz && v.quiz !== prossimoQuiz(v, precedenti, true))
        trovati.push(
          quiz
            ? `${nome}: ha voci del quiz, ci si aspetta la riga "Con il quiz ${quiz}."`
            : `${nome}: indica il quiz ${v.quiz} ma non ha voci che iniziano con "${QUIZ.trim()}".`,
        );
    }
    const prima = versioni[i + 1]?.numero;
    if (!v.numero || !prima) return;
    const ammessi = [prossimoNumero(prima, haNovita(v)), prossimoNumero(prima, false, true)];
    if (!ammessi.includes(v.numero))
      trovati.push(
        `${nome}: dopo la ${prima} ci si aspetta ${ammessi.join(' o ')} (il secondo numero sale solo con una novità).`,
      );
  });
  return trovati;
}

const pulito = (t: string) =>
  t
    .replace(/\s*\(#\d+\)\s*$/, '')
    .replace(/\s*\(change [^)]*\)\s*$/, '')
    .replace(/[<>[\]@`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export function voceDaPr(pr: Pr, quiz = false): string {
  const titolo = pulito(pr.titolo);
  const autore = pr.autore.endsWith('[bot]') ? 'automatico' : `[${pr.autore}]`;
  return `${quiz && !titolo.startsWith(QUIZ) ? QUIZ : ''}${titolo} ([#${pr.numero}](${REPO}/pull/${pr.numero})) · ${autore}`;
}

/** Autore di una PR: il login scritto nel commento di attribuzione, se c'è, altrimenti chi l'ha aperta. */
export function autoreDellaPr(login: string, corpo: string | null): string {
  const m = /<!-- claude-projects-attribution: \{"github_login": *"([A-Za-z0-9-]+)"\} -->/.exec(corpo ?? '');
  return m?.[1] ?? login;
}

/** Stessa regola della CI: una PR di soli documenti non cambia il sito e non richiede una versione. */
export const soloDocumenti = (file: string[]) => file.every((f) => /\.md$|^docs\/|^openspec\//.test(f));

/** Una PR riguarda il quiz se cambia i suoi file; il codice in comune con il sito non conta. */
export const toccaQuiz = (file: string[]) =>
  file.some((f) => /^(?:quiz\.html$|src\/quiz\/|src\/(?:shared|worker)\/quiz\/)/.test(f));

const INIZIO = '<!-- versioni: inizio, scritto da npm run versione -->';
const FINE = '<!-- versioni: fine -->';

function tabella(versioni: Versione[]): string {
  const righe = versioni.map((v) => {
    const chi = autori(v).map((a) => `[${a}](https://github.com/${a})`);
    return `| ${v.numero} | ${v.data} | ${v.riassunto.replaceAll('|', '\\|')} | ${chi.join(', ')} |`;
  });
  return ['| Versione | Data | In breve | Di |', '|---|---|---|---|', ...righe].join('\n');
}

/** Versioni del quiz: il riassunto sono le sue voci, senza link. */
function tabellaQuiz(versioni: Versione[]): string {
  const righe = versioni.map((v) => {
    const voci = vociQuiz(tutteLeVoci(v));
    const breve = voci.map((x) => x.slice(QUIZ.length).replace(/ \(\[.*$/, '')).join('; ');
    const chi = autori({ ...v, gruppi: new Map([[NOVITA, voci]]) }).map((a) => `[${a}](https://github.com/${a})`);
    return `| ${v.quiz} | ${v.data} | ${v.numero} | ${(breve.charAt(0).toUpperCase() + breve.slice(1)).replaceAll('|', '\\|')} | ${chi.join(', ')} |`;
  });
  return ['| Quiz | Data | Uscito con il sito | Cosa è cambiato | Di |', '|---|---|---|---|---|', ...righe].join('\n');
}

/** README con le tabelle delle versioni rifatte dal changelog: le ultime in vista, le altre in un riquadro chiuso. */
export function aggiornaReadme(readme: string, versioni: Versione[]): string {
  const da = readme.indexOf(INIZIO);
  const a = readme.indexOf(FINE);
  if (da < 0 || a < da) throw new Error('Nel README mancano i segni "versioni: inizio" e "versioni: fine".');
  const uscite = versioni.filter((v) => v.numero);
  const prime = uscite.slice(NEL_README);
  // le più vecchie restano nel README, ma chiuse: si aprono con un clic
  const chiuse = `<details>\n<summary>Le ${prime.length} versioni precedenti</summary>\n\n${tabella(prime)}\n\n</details>`;
  const conQuiz = uscite.filter((v) => v.quiz);
  const quiz = `Il quiz della serata ha un numero suo, che sale solo quando cambia il quiz. Ora è alla ${conQuiz[0]?.quiz}.

<details>\n<summary>Le versioni del quiz</summary>\n\n${tabellaQuiz(conQuiz)}\n\n</details>`;
  const testo = [
    tabella(uscite.slice(0, NEL_README)),
    ...(prime.length ? [chiuse] : []),
    ...(conQuiz.length ? [quiz] : []),
  ].join('\n\n');
  return `${readme.slice(0, da + INIZIO.length)}\n\n${testo}\n\n${readme.slice(a)}`;
}

/** Testo della release: la voce del changelog senza il titolo, con il commit pubblicato. */
export function noteRelease(v: Versione, commit: string): string {
  const [, ...corpo] = scriviVersione(v).split('\n');
  return `${corpo.join('\n').trim()}

Commit pubblicato: ${commit}. Storia completa in [CHANGELOG.md](${REPO}/blob/main/CHANGELOG.md).

${linkAutori([v])}`;
}
