// Versione del sito e CHANGELOG.md (change versioni-semantiche). Non installa nulla.
//   npm run versione               prepara la prossima versione: PR nuove, numero, data, tabella del README
//   npm run versione -- grande     come sopra, ma alza il primo numero (cambio grosso, deciso da una persona)
//   npm run versione -- quiz-grande   come sopra, ma alza il primo numero del quiz
//   npm run versione -- pubblica   lo usa il workflow "Pubblica in produzione": controlla e scrive la versione
//   npm run versione -- note       testo della release della versione in cima, per il commit attuale
// "pubblica" e "note" usano solo git e i file della repo; la preparazione legge le PR con gh.

import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import {
  DA_ORDINARE,
  type Versione,
  aggiornaReadme,
  autoreDellaPr,
  commitOrigine,
  haNovita,
  leggi,
  noteRelease,
  prCitate,
  problemi,
  prossimoNumero,
  prossimoQuiz,
  quizAttuale,
  scrivi,
  soloDocumenti,
  toccaQuiz,
  voceDaPr,
} from './regole.ts';

const git = (...a: string[]) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();

function ferma(...righe: string[]): never {
  const inCi = process.env.GITHUB_ACTIONS === 'true';
  console.error(inCi ? `::error title=Versione da sistemare::${righe.join('%0A')}` : righe.join('\n'));
  process.exit(1);
}

/** Commit da cui è uscita una versione: il suo tag, o quello scritto nel changelog per le versioni ricostruite. */
function pubblicataDa(v: Versione | undefined): string | undefined {
  if (!v?.numero) return undefined;
  if (git('tag', '--list', `v${v.numero}`)) return `refs/tags/v${v.numero}`;
  return commitOrigine(v);
}

interface Commit {
  commit: string;
  titolo: string;
  /** undefined se il titolo non ha il numero della PR */
  pr: number | undefined;
  quiz: boolean;
}

/** Commit con codice da `da` a `a`. */
function conCodice(da: string, a: string): Commit[] {
  const righe = git('log', '--first-parent', '--reverse', '--format=%h%x09%s', `${da}..${a}`)
    .split('\n')
    .filter(Boolean);
  return righe.flatMap((riga) => {
    const [commit = '', titolo = ''] = riga.split('\t');
    const file = git('diff', '--name-only', '--no-renames', `${commit}^`, commit).split('\n').filter(Boolean);
    const pr = /\(#(\d+)\)$/.exec(titolo)?.[1];
    return soloDocumenti(file) ? [] : [{ commit, titolo, pr: pr ? Number(pr) : undefined, quiz: toccaQuiz(file) }];
  });
}

const { testa, versioni } = leggi(readFileSync('CHANGELOG.md', 'utf8'));
const comando = process.argv[2] ?? 'prepara';
const [cima, precedente] = versioni;
if (!cima) ferma('CHANGELOG.md non contiene versioni.');

if (comando === 'pubblica') pubblica(cima, precedente);
else if (comando === 'note') console.log(noteRelease(cima, git('rev-parse', 'HEAD')));
else if (['prepara', 'grande', 'quiz-grande'].includes(comando))
  prepara(comando === 'grande', comando === 'quiz-grande');
else ferma(`Comando sconosciuto: ${comando}. Si usa npm run versione, con grande, quiz-grande, pubblica o note.`);

function pubblica(attuale: Versione, prima: Versione | undefined) {
  const errori = problemi(versioni);
  const readme = readFileSync('README.md', 'utf8');
  if (aggiornaReadme(readme, versioni) !== readme)
    errori.push('La tabella delle versioni nel README non è aggiornata.');
  if (errori.length) ferma(...errori, 'Per rimediare: npm run versione, poi una PR.');

  const uscita = pubblicataDa(attuale);
  const base = uscita ?? pubblicataDa(prima);
  if (!base)
    ferma(
      `Manca la release v${prima?.numero}: la sua pubblicazione non è finita.`,
      'Apri quella run in Actions, premi "Re-run failed jobs" e poi ripubblica.',
    );
  const citate = prCitate(attuale);
  const mancanti = conCodice(base, 'HEAD').filter((c) => uscita || !c.pr || !citate.has(c.pr));
  if (mancanti.length)
    ferma(
      uscita
        ? `La ${attuale.numero} è già uscita e ci sono modifiche nuove:`
        : `Nella ${attuale.numero} del changelog mancano queste modifiche:`,
      ...mancanti.map((c) => `- ${c.commit} ${c.titolo}`),
      'Lancia npm run versione, unisci la PR e ripubblica. Oppure chiedi a un assistente AI: "prepara la versione e pubblica".',
    );

  const nuova = uscita ? 'no' : 'si';
  console.log(`Versione ${attuale.numero} (${uscita ? 'già uscita, stesso codice: niente release' : 'nuova'}).`);
  const quiz = quizAttuale(versioni);
  if (quiz) console.log(`Quiz ${quiz.numero} del ${quiz.data}.`);
  if (process.env.GITHUB_OUTPUT)
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `versione=${attuale.numero}\nnuova=${nuova}\nquiz=${quiz?.numero ?? ''}\ndata_quiz=${quiz?.data ?? ''}\n`,
    );
}

function prepara(grande: boolean, quizGrande: boolean) {
  git('fetch', '--quiet', '--tags', 'origin', 'main');
  if (pubblicataDa(versioni[0]))
    versioni.unshift({ numero: null, data: '', quiz: null, riassunto: '', origine: '', gruppi: new Map() });
  const [nuova, ultima] = versioni;
  const base = pubblicataDa(ultima);
  if (!nuova || !ultima?.numero || !base) ferma(`Manca la release v${ultima?.numero}: rilancia il suo job da Actions.`);

  const citate = prCitate(nuova);
  for (const { commit, titolo, pr, quiz } of conCodice(base, 'origin/main')) {
    if (!pr) ferma(`Il commit ${commit} "${titolo}" non ha il numero della PR nel titolo: non so chi l'ha fatto.`);
    if (citate.has(pr)) continue;
    const dati = JSON.parse(
      execFileSync('gh', ['api', `repos/mbbflash/Sito-3-5-Trekking-Team/pulls/${pr}`], { encoding: 'utf8' }),
    ) as { title: string; body: string | null; user: { login: string } };
    const voci = nuova.gruppi.get(DA_ORDINARE) ?? [];
    voci.push(voceDaPr({ numero: pr, titolo: dati.title, autore: autoreDellaPr(dati.user.login, dati.body) }, quiz));
    nuova.gruppi.set(DA_ORDINARE, voci);
  }
  if (![...nuova.gruppi.values()].flat().length) {
    console.log(`Niente di nuovo dopo la ${ultima.numero}.`);
    return;
  }

  // il numero si assegna solo quando il resto è a posto; prima la sezione resta "Prossima versione"
  // il primo numero alzato a mano resta alzato anche se il comando viene rilanciato
  const giaGrande = nuova.numero === prossimoNumero(ultima.numero, false, true);
  nuova.numero = prossimoNumero(ultima.numero, haNovita(nuova), grande || giaGrande);
  const precedenti = versioni.slice(1);
  const quizGiaGrande = nuova.quiz !== null && nuova.quiz === prossimoQuiz(nuova, precedenti, true);
  nuova.quiz = prossimoQuiz(nuova, precedenti, quizGrande || quizGiaGrande);
  if (quizGrande && !nuova.quiz) ferma('In questa versione non ci sono voci del quiz: il suo numero non cambia.');
  nuova.data = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'Europe/Rome' }).format(new Date());
  const resta = problemi(versioni);
  if (resta.length) nuova.numero = null;
  writeFileSync('CHANGELOG.md', scrivi(testa, versioni));
  if (resta.length) {
    console.log(['Scritto CHANGELOG.md. Prima del numero resta da fare:', ...resta.map((r) => `- ${r}`)].join('\n'));
    console.log(
      `Sposta le voci da "${DA_ORDINARE}" al gruppo giusto, rendile leggibili, scrivi il riassunto e rilancia npm run versione.`,
    );
    return;
  }
  writeFileSync('README.md', aggiornaReadme(readFileSync('README.md', 'utf8'), versioni));
  const conQuiz = nuova.quiz ? `, con il quiz ${nuova.quiz}` : '';
  console.log(
    `Pronta la versione ${nuova.numero}${conQuiz}. Ora la PR; il sito si pubblica dopo il merge, solo su richiesta.`,
  );
}
