// Foglio Google del quiz con l'account di servizio (change quiz-annuale, design "Google Sheet").
// Stesse colonne dello script del quiz originale, ma nelle schede nuove Domandev2 e Risultativ2: Domande e Risultati
// restano all'app vecchia (vedi SCHEDA_DOMANDE e SCHEDA_RISULTATI).
import type { Domanda, Riconoscimento, RigaClassifica } from '../../shared/quiz';
import { tokenGoogle } from '../foglio';

const LETTERE = ['A', 'B', 'C', 'D'];

export interface ConfigFoglioQuiz {
  email: string;
  chiave: string;
  foglioId: string;
}

export function configFoglioQuiz(env: Env): ConfigFoglioQuiz | null {
  if (!env.GOOGLE_SA_EMAIL || !env.GOOGLE_SA_KEY || !env.QUIZ_FOGLIO_ID) return null;
  return { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, foglioId: env.QUIZ_FOGLIO_ID };
}

/** Righe della scheda Domandev2 (senza intestazione) → domande; le righe senza testo si saltano. */
export function domandeDaRighe(righe: unknown[][]): Domanda[] {
  const cella = (r: unknown[], i: number, max: number) =>
    String(r[i] ?? '')
      .trim()
      .slice(0, max);
  const out: Domanda[] = [];
  for (const r of righe) {
    const testo = cella(r, 1, 300);
    if (!testo) continue;
    const opzioni = [2, 3, 4, 5].map((i) => cella(r, i, 120));
    while (opzioni.length > 0 && !opzioni[opzioni.length - 1]) opzioni.pop();
    const corretta = LETTERE.indexOf(cella(r, 6, 3).toUpperCase());
    out.push({
      categoria: cella(r, 0, 60) || 'Tre Quinti',
      testo,
      opzioni,
      // lettera vuota o sbagliata ("B)"): -1, e il controllo delle domande lo dice invece di prendere la A
      corretta,
      nota: cella(r, 7, 400),
    });
  }
  return out;
}

export const righeDaDomande = (domande: Domanda[]): string[][] =>
  domande.map((d) => {
    const o = [...d.opzioni, '', '', '', ''].slice(0, 4);
    return [d.categoria, d.testo, ...o, LETTERE[d.corretta] ?? '', d.nota];
  });

/** Righe per la scheda Risultativ2: data, evento, posizione, socio, punteggio, corrette, risposte, riconoscimento, meta. */
export function righeRisultati(
  data: string,
  evento: string,
  classifica: RigaClassifica[],
  riconoscimenti: Riconoscimento[],
  mete: Record<string, string>,
): (string | number)[][] {
  return classifica.map((r) => [
    data,
    evento,
    r.posizione,
    r.nome,
    r.punti,
    r.corrette,
    r.risposte,
    riconoscimenti.find((x) => x.giocatore === r.id)?.titolo ?? '',
    mete[r.id] ?? '',
  ]);
}

async function chiamaFoglio(cfg: ConfigFoglioQuiz, percorso: string, init: RequestInit, f: typeof fetch) {
  const token = await tokenGoogle(cfg, f);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.foglioId)}`;
  const r = await f(base + percorso, {
    ...init,
    headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
  });
  if (r.status === 403 || r.status === 404)
    throw new Error("foglio non raggiungibile: condividilo come Editor con l'email dell'account di servizio");
  if (!r.ok) throw new Error('il foglio non ha risposto');
  return r;
}

/** Schede del quiz nuovo: le schede Domande e Risultati senza v2 restano all'app vecchia. */
export const SCHEDA_DOMANDE = 'Domandev2';
export const SCHEDA_RISULTATI = 'Risultativ2';

const intervallo = (scheda: string, celle: string) => encodeURIComponent(`'${scheda}'!${celle}`);

export async function leggiDomande(cfg: ConfigFoglioQuiz, f: typeof fetch = fetch): Promise<Domanda[]> {
  const r = await chiamaFoglio(cfg, `/values/${intervallo(SCHEDA_DOMANDE, 'A2:H')}`, { method: 'GET' }, f);
  return domandeDaRighe((await r.json<{ values?: unknown[][] }>()).values ?? []);
}

export async function scriviDomande(cfg: ConfigFoglioQuiz, domande: Domanda[], f: typeof fetch = fetch): Promise<void> {
  const celle = `/values/${intervallo(SCHEDA_DOMANDE, 'A2:H')}`;
  const r = await chiamaFoglio(cfg, celle, { method: 'GET' }, f);
  const vecchie = (await r.json<{ values?: unknown[][] }>()).values?.length ?? 0;
  // una scrittura sola, con righe vuote su quelle in più di prima: svuotando il foglio in un passo a parte, un errore
  // a metà lo lascerebbe vuoto
  const values = righeDaDomande(domande);
  while (values.length < vecchie) values.push(Array<string>(8).fill(''));
  if (values.length === 0) return;
  await chiamaFoglio(
    cfg,
    `${celle}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ majorDimension: 'ROWS', values }) },
    f,
  );
}

export async function aggiungiRisultati(
  cfg: ConfigFoglioQuiz,
  righe: (string | number)[][],
  f: typeof fetch = fetch,
): Promise<void> {
  if (righe.length === 0) return;
  await chiamaFoglio(
    cfg,
    `/values/${intervallo(SCHEDA_RISULTATI, 'A:I')}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ majorDimension: 'ROWS', values: righe }) },
    f,
  );
}

/** Mesi di conservazione dei risultati del quiz nel database (change privacy-senza-terzi, scelta di Matteo).
 * Il foglio Google lo gestiscono a mano gli organizzatori. */
export const MESI_RISULTATI = 24;

/** Pulizia giornaliera: cancella i risultati del quiz salvati da più di MESI_RISULTATI mesi. Partite e domande restano. */
export async function pulisciRisultatiQuiz(env: Env): Promise<{ quiz: number }> {
  const r = await env.DB.prepare("DELETE FROM quiz_risultati WHERE salvato < datetime('now', ?)")
    .bind(`-${MESI_RISULTATI} months`)
    .run();
  return { quiz: r.meta.changes ?? 0 };
}
