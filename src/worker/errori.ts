// Registro degli errori del sito, avviso degli errori nuovi e riepilogo settimanale per email
// (change errori-e-riepilogo, spec piattaforma-sicurezza). Solo numeri e testi tecnici, mai nomi o contatti dei soci.

import { daIgnorare, pulisciMessaggio, pulisciPagina, tipoErrore } from '../shared/errori';
import { esc } from '../shared/formatta';
import type { App } from './app';
import { corpoGrezzo } from './app';
import { leggiConsumi } from './consumi';
import { leggiConsumiGithub } from './consumi-github';
import { statoCopie } from './copie-database';
import { funzioneAccesa } from './funzioni';
import { inviatiUltime24h, LIMITE_24H } from './inviti';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { emailConfigurata, inviaEmail, NOME_MITTENTE, RISPONDI_A_PREDEFINITO } from './lib/email';
import { contaInvio, reteDi } from './lib/sessione';

export type OrigineErrore = 'browser' | 'server';

/** Segnalazioni dal browser accettate in un'ora dallo stesso indirizzo IP. */
export const SEGNALAZIONI_ORA = 30;
/**
 * Righe nuove al giorno per ciascuna origine: oltre, un errore nuovo non si registra (quelli già presenti continuano a
 * contare). Le segnalazioni dal browser, che può mandare chiunque, non tolgono posto agli errori del server.
 */
export const RIGHE_AL_GIORNO = 200;
export const GIORNI_ERRORI = 90;
/** Al massimo un avviso ogni 6 ore per ciascuna origine. */
export const PAUSA_AVVISO = 6 * 60 * 60 * 1000;
const ORA = 60 * 60 * 1000;

const giornoRoma = (d = new Date()): string => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

/** Registra un errore, se il registro è acceso. Non lancia mai: un errore del registro non deve farne altri. */
export async function registraErrore(
  env: Env,
  origine: OrigineErrore,
  messaggio: unknown,
  pagina: unknown,
): Promise<boolean> {
  try {
    const m = pulisciMessaggio(messaggio);
    if (!m || daIgnorare(m)) return false;
    if (!(await funzioneAccesa(env.DB, 'errori_sito'))) return false;
    const giorno = giornoRoma();
    const p = pulisciPagina(pagina);
    const ora = Date.now();
    // la riga nuova si crea solo sotto il tetto giornaliero; quella già presente conta sempre
    const r = await env.DB.prepare(
      `INSERT INTO errori_sito (giorno, origine, messaggio, pagina, volte, primo, ultimo)
       SELECT ?1, ?2, ?3, ?4, 1, ?5, ?5
       WHERE EXISTS (SELECT 1 FROM errori_sito WHERE giorno = ?1 AND origine = ?2 AND messaggio = ?3 AND pagina = ?4)
          OR (SELECT COUNT(*) FROM errori_sito WHERE giorno = ?1 AND origine = ?2) < ?6
       ON CONFLICT (giorno, origine, messaggio, pagina) DO UPDATE SET volte = volte + 1, ultimo = ?5`,
    )
      .bind(giorno, origine, m, p, ora, RIGHE_AL_GIORNO)
      .run();
    return (r.meta.changes ?? 0) > 0;
  } catch (e) {
    console.error('Registro errori non scritto:', e instanceof Error ? e.message : 'errore sconosciuto');
    return false;
  }
}

/** POST /api/errori, pubblica e prima del login: risponde sempre 204. */
export function rotteErrori(app: App): void {
  app.post('/api/errori', async (c) => {
    const b = await corpoGrezzo(c);
    if (
      typeof b.messaggio === 'string' &&
      b.messaggio &&
      (await contaInvio(c.env, 'errori|' + reteDi(c.req.raw), SEGNALAZIONI_ORA))
    )
      await registraErrore(c.env, 'browser', b.messaggio, b.pagina);
    return c.body(null, 204);
  });
}

export async function pulisciErrori(db: D1Database): Promise<number> {
  const r = await db
    .prepare("DELETE FROM errori_sito WHERE giorno < date('now', ?)")
    .bind(`-${GIORNI_ERRORI} days`)
    .run();
  return r.meta.changes ?? 0;
}

// --- Destinatari ed email ---

/** EMAIL_RIEPILOGO (indirizzi separati da virgola) oppure la casella che riceve le risposte dei soci. */
export function destinatariRiepilogo(env: Env): string[] {
  const elenco = (env.EMAIL_RIEPILOGO ?? '')
    .split(/[,;\s]+/)
    .map((x) => x.trim())
    .filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  if (elenco.length) return elenco.slice(0, 5);
  return [env.EMAIL_RISPONDI_A?.trim() || RISPONDI_A_PREDEFINITO];
}

async function leggiImpostazione(db: D1Database, chiave: string): Promise<string | null> {
  const r = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(chiave)
    .first<{ valore: string }>();
  return r?.valore ?? null;
}

async function scriviImpostazione(db: D1Database, chiave: string, valore: string): Promise<void> {
  await db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
    .bind(chiave, valore)
    .run();
}

/** Manda la stessa email a tutti i destinatari, se c'è margine nelle 24 ore. Restituisce quante sono partite. */
async function spedisci(env: Env, oggetto: string, righe: string[], html: string): Promise<number> {
  if (!emailConfigurata(env)) return 0;
  const destinatari = destinatariRiepilogo(env);
  if ((await inviatiUltime24h(env)) + destinatari.length > LIMITE_24H) return 0;
  let n = 0;
  for (const a of destinatari) {
    const r = await inviaEmail(env, { a, oggetto, testo: righe.join('\n'), html });
    if (r.ok) n++;
    else console.error('Email del registro errori non partita:', r.codice);
  }
  return n;
}

const pagina = (titolo: string, corpo: string): string =>
  `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
<h1 style="font-size:20px;margin:0 0 16px">${esc(titolo)}</h1>
${corpo}
</div></body></html>`;

const sezione = (titolo: string, voci: string[]): string =>
  `<h2 style="font-size:16px;margin:20px 0 8px;color:#730B2D">${esc(titolo)}</h2>
<ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.5">${voci.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>`;

// --- Avviso degli errori nuovi ---

interface RigaErrore {
  origine: string;
  messaggio: string;
  pagina: string;
  volte: number;
}

/** Errori comparsi nell'ultima ora e mai visti (stessa origine e messaggio) nei 7 giorni prima. */
export async function erroriNuovi(
  db: D1Database,
  ora = Date.now(),
  origini: OrigineErrore[] = ['server', 'browser'],
): Promise<RigaErrore[]> {
  const { results } = await db
    .prepare(
      `SELECT e.origine, e.messaggio, e.pagina, e.volte FROM errori_sito e
       WHERE e.primo >= ?1 AND e.origine IN (SELECT value FROM json_each(?3)) AND NOT EXISTS (
         SELECT 1 FROM errori_sito v WHERE v.origine = e.origine AND v.messaggio = e.messaggio
           AND v.primo < ?1 AND v.primo >= ?2)
       ORDER BY e.origine = 'server' DESC, e.volte DESC LIMIT 10`,
    )
    .bind(ora - ORA, ora - ORA - 7 * 864e5, JSON.stringify(origini))
    .all<RigaErrore>();
  return results;
}

/** Prime parti degli indirizzi del sito che si scrivono nelle email; le altre le sceglie chi manda la segnalazione. */
const SEZIONI = new Set(
  'api area associazione conferma-posto contatti convenzioni disdici eventi faq primo-accesso privacy quiz statuto uscite'.split(
    ' ',
  ),
);

function paginaPerEmail(p: string): string {
  const [prima = '', seconda = ''] = p.split('/').slice(1);
  if (!prima) return 'home';
  if (!SEZIONI.has(prima)) return 'altra pagina';
  return prima === 'api' && /^[a-z]{2,20}$/.test(seconda) ? `/api/${seconda}` : `/${prima}`;
}

/**
 * Righe per le email. Le segnalazioni dal browser le può scrivere chiunque: solo tipo, pagina e conteggio (change
 * limiti-moduli-pubblici). Gli errori del server li scrive il sito e tengono il testo, senza niente che un programma di
 * posta trasformi in un link. Il messaggio completo resta nella tabella `errori_sito`.
 */
function vociErrori(righe: RigaErrore[]): string[] {
  const conta = new Map<string, number>();
  for (const e of righe) {
    const testo =
      e.origine === 'server'
        ? e.messaggio.replaceAll('://', ' : // ').replace(/\.(?=[^\s.])/g, '. ')
        : (tipoErrore(e.messaggio) ?? 'errore');
    const voce = `${e.origine === 'server' ? 'Server' : 'Browser'}, ${paginaPerEmail(e.pagina)}: ${testo}`;
    conta.set(voce, (conta.get(voce) ?? 0) + e.volte);
  }
  return [...conta].map(([voce, n]) => `${voce} (${n} ${n === 1 ? 'volta' : 'volte'})`);
}

/** Quando è partito l'ultimo avviso per ciascuna origine: segnalazioni finte non fanno tacere gli errori del server. */
const CHIAVE_AVVISO: Record<OrigineErrore, string> = {
  server: 'errori:ultimo_avviso',
  browser: 'errori:ultimo_avviso_browser',
};

/** Al giro orario: avviso per email se ci sono errori nuovi di un'origine e il suo ultimo avviso è di più di 6 ore fa. */
export async function avvisaErroriNuovi(env: Env, ora = Date.now()): Promise<number> {
  if (!(await funzioneAccesa(env.DB, 'errori_sito'))) return 0;
  const origini: OrigineErrore[] = [];
  for (const o of ['server', 'browser'] as const)
    if (ora - Number((await leggiImpostazione(env.DB, CHIAVE_AVVISO[o])) ?? 0) >= PAUSA_AVVISO) origini.push(o);
  if (!origini.length) return 0;
  const nuovi = await erroriNuovi(env.DB, ora, origini);
  if (!nuovi.length) return 0;
  const voci = vociErrori(nuovi);
  const oggetto = `Errori nuovi sul sito ${NOME_MITTENTE}`;
  const intro =
    "Nell'ultima ora sul sito sono comparsi errori mai visti nella settimana. Il testo completo è nella tabella errori_sito del database e, per il server, nel log del Worker su Cloudflare.";
  const righe = [intro, '', ...voci.map((v) => `- ${v}`)];
  const html = pagina(oggetto, `<p style="font-size:15px;line-height:1.5">${esc(intro)}</p>${sezione('Errori', voci)}`);
  const inviate = await spedisci(env, oggetto, righe, html);
  if (inviate)
    for (const o of new Set(nuovi.map((e) => e.origine as OrigineErrore)))
      await scriviImpostazione(env.DB, CHIAVE_AVVISO[o], String(ora));
  return inviate;
}

// --- Riepilogo settimanale ---

/** Change OpenSpec aperte, lette al build (le archiviate stanno in openspec/changes/archive/ e restano fuori). */
const CHANGE_APERTE = Object.keys(
  import.meta.glob('../../openspec/changes/*/.openspec.yaml', { query: '?raw', import: 'default', eager: true }),
)
  .map((p) => /changes\/([^/]+)\//.exec(p)?.[1] ?? '')
  .filter(Boolean)
  .sort();

export interface DatiRiepilogo {
  errori: { browser: number; server: number; principali: RigaErrore[] };
  email: { avvisi: number; conferme: number; inviti: number };
  fogli: { richieste: number; sincronizzazioni: number };
  richieste_in_attesa: number;
  copie: string;
  consumi: string[];
  change: string[];
}

const numero = async (db: D1Database, sql: string, ...v: unknown[]): Promise<number> =>
  (
    await db
      .prepare(sql)
      .bind(...v)
      .first<{ n: number | null }>()
  )?.n ?? 0;

export async function datiRiepilogo(env: Env, adesso = new Date()): Promise<DatiRiepilogo> {
  const db = env.DB;
  const dal = giornoRoma(new Date(adesso.getTime() - 7 * 864e5));
  const [browser, server, principali] = await Promise.all([
    numero(db, "SELECT SUM(volte) AS n FROM errori_sito WHERE origine = 'browser' AND giorno >= ?", dal),
    numero(db, "SELECT SUM(volte) AS n FROM errori_sito WHERE origine = 'server' AND giorno >= ?", dal),
    db
      .prepare(
        `SELECT origine, messaggio, pagina, SUM(volte) AS volte FROM errori_sito WHERE giorno >= ?
         GROUP BY origine, messaggio, pagina ORDER BY volte DESC LIMIT 10`,
      )
      .bind(dal)
      .all<RigaErrore>(),
  ]);
  const [avvisi, conferme, inviti, richieste, sincronizzazioni, inAttesa] = await Promise.all([
    numero(
      db,
      "SELECT COUNT(*) AS n FROM avvisi_email WHERE stato = 'errore' AND creato >= datetime('now', '-7 days')",
    ),
    numero(
      db,
      "SELECT COUNT(*) AS n FROM email_conferme WHERE stato = 'errore' AND creato >= datetime('now', '-7 days')",
    ),
    numero(db, "SELECT COUNT(*) AS n FROM inviti WHERE stato = 'errore' AND creato >= datetime('now', '-7 days')"),
    numero(db, "SELECT COUNT(*) AS n FROM richieste WHERE foglio_stato = 'errore'"),
    numero(
      db,
      "SELECT COUNT(*) AS n FROM sincronizzazioni WHERE errore IS NOT NULL AND quando >= datetime('now', '-7 days')",
    ),
    numero(db, "SELECT COUNT(*) AS n FROM richieste WHERE stato = 'nuova'"),
  ]);
  let copie = 'non disponibili';
  try {
    const s = await statoCopie(env, adesso);
    const ultima = s.r2[0];
    copie = ultima
      ? `ultima copia del ${giornoRoma(new Date(ultima.data))}${s.avviso ? ', più vecchia di 8 giorni: da controllare' : ''}`
      : 'nessuna copia trovata: da controllare';
  } catch {
    // R2 non raggiungibile: resta "non disponibili"
  }
  const consumi: string[] = [];
  try {
    const cf = await leggiConsumi(env, DOMINIO_PRINCIPALE);
    if (cf.configurato && 'voci' in cf)
      for (const v of cf.voci.filter((x) => x.percentuale >= 50))
        consumi.push(`Cloudflare, ${v.nome}: ${Math.round(v.percentuale)}% del gratuito`);
    else if (cf.configurato) consumi.push('Cloudflare: lettura non riuscita');
  } catch {
    consumi.push('Cloudflare: lettura non riuscita');
  }
  try {
    const gh = await leggiConsumiGithub(env, DOMINIO_PRINCIPALE);
    if (gh.configurato && 'minuti' in gh)
      consumi.push(`GitHub Actions: ${gh.minuti} minuti nel mese, spesa ${gh.spesa.toFixed(2)} $`);
    else if (gh.configurato) consumi.push('GitHub Actions: lettura non riuscita');
  } catch {
    consumi.push('GitHub Actions: lettura non riuscita');
  }
  return {
    errori: { browser, server, principali: principali.results },
    email: { avvisi, conferme, inviti },
    fogli: { richieste, sincronizzazioni },
    richieste_in_attesa: inAttesa,
    copie,
    consumi,
    change: CHANGE_APERTE,
  };
}

export function emailRiepilogo(d: DatiRiepilogo): { oggetto: string; testo: string; html: string } {
  const oggetto = `Riepilogo settimanale del sito ${NOME_MITTENTE}`;
  const sezioni: [string, string[]][] = [
    [
      'Errori degli ultimi 7 giorni',
      [`Nel browser: ${d.errori.browser}, sul server: ${d.errori.server}`, ...vociErrori(d.errori.principali)],
    ],
    [
      'Email',
      [
        `Avvisi, conferme e promemoria agli iscritti non partiti: ${d.email.avvisi}`,
        `Conferme di cancellazione e di adesione non partite: ${d.email.conferme}`,
        `Inviti di primo accesso non partiti: ${d.email.inviti}`,
      ],
    ],
    [
      'Fogli Google',
      [
        `Richieste di adesione non copiate nel foglio: ${d.fogli.richieste}`,
        `Sincronizzazioni del foglio soci con errore: ${d.fogli.sincronizzazioni}`,
      ],
    ],
    ['Direttivo', [`Richieste di adesione in attesa: ${d.richieste_in_attesa}`]],
    ['Copie del database', [d.copie]],
    ['Consumi', d.consumi.length ? d.consumi : ['Tutto sotto la metà dei limiti, oppure consumi non configurati']],
    ['Change OpenSpec aperte', d.change.length ? d.change : ['Nessuna']],
  ];
  const testo = sezioni.flatMap(([t, v]) => [t, ...v.map((x) => `- ${x}`), '']).join('\n');
  const html = pagina(oggetto, sezioni.map(([t, v]) => sezione(t, v)).join('\n'));
  return { oggetto, testo, html };
}

/**
 * Al giro orario: il lunedì dalle 8 ora italiana, una volta sola, se l'interruttore è acceso. Se il giro delle 8 salta
 * parte con quello dopo; il giorno si segna prima dell'invio con un solo comando, così due giri insieme non mandano
 * due email (revisione del 16 dicembre).
 */
export async function riepilogoSettimanale(env: Env, adesso = new Date()): Promise<number> {
  const parti = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome',
    weekday: 'short',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(adesso);
  const giorno = parti.find((p) => p.type === 'weekday')?.value;
  const ora = Number(parti.find((p) => p.type === 'hour')?.value);
  if (giorno !== 'Mon' || ora < 8) return 0;
  if (!(await funzioneAccesa(env.DB, 'riepilogo_settimanale'))) return 0;
  const oggi = giornoRoma(adesso);
  // anche se l'email non parte (Gmail non configurato) il giorno resta segnato: niente tentativi ogni ora
  const segnato = await env.DB.prepare(
    `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES ('riepilogo:ultimo', ?, datetime('now'))
     ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato
     WHERE impostazioni.valore <> excluded.valore
     RETURNING chiave`,
  )
    .bind(oggi)
    .first();
  if (!segnato) return 0;
  const e = emailRiepilogo(await datiRiepilogo(env, adesso));
  return spedisci(env, e.oggetto, e.testo.split('\n'), e.html);
}
