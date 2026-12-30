// Invio delle email con l'API Gmail del Google Workspace dell'associazione (change email-con-gmail).
// Il Worker firma un JWT con la chiave dell'account di servizio (delega a livello di dominio, solo scope gmail.send),
// impersona l'utente GMAIL_UTENTE e chiama users.messages.send con il messaggio MIME: nessuna libreria.

import { ErroreChiaveGoogle, ErroreTokenGoogle, tokenGoogle } from '../foglio';
import { NOME_MITTENTE, escHtml, giornoUscita, impagina, type Corpo } from './email-layout';

export { NOME_MITTENTE, giornoUscita };

export const GMAIL_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
export const SCOPE_GMAIL = 'https://www.googleapis.com/auth/gmail.send';
/** Casella dell'associazione che riceve le risposte dei soci (non un indirizzo personale). */
export const RISPONDI_A_PREDEFINITO = 'trequintitrekking@gmail.com';

interface ConfigGmail {
  utente: string;
  email: string;
  chiave: string;
}

/**
 * Utente Workspace e account di servizio dedicato alle email. Niente ripiego sull'account dei fogli: quella chiave ha
 * già accesso a Drive e Libro Soci e non deve poter mandare email a nome del dominio (change firme-con-chiave-propria).
 */
export function configGmail(env: Env): ConfigGmail | null {
  const utente = env.GMAIL_UTENTE?.trim();
  const email = env.GMAIL_SA_EMAIL;
  const chiave = env.GMAIL_SA_KEY;
  if (!utente || !email || !chiave) return null;
  return { utente, email, chiave };
}

/** Vera solo con GMAIL_UTENTE: la coppia dei fogli da sola non basta, perché la delega va attivata a parte. */
export const emailConfigurata = (env: Env): boolean => configGmail(env) !== null;

/** File allegato, per esempio l'uscita da aggiungere al calendario (change email-conferme-iscrizioni). */
export interface Allegato {
  nome: string;
  tipo: string;
  contenuto: string;
}

export interface Messaggio {
  a: string;
  oggetto: string;
  testo: string;
  html: string;
  allegati?: Allegato[];
  /** l'ha avviata chi non ha ancora un account (iscrizione da ospite, domanda di adesione): ha un tetto suo */
  daEstraneo?: boolean;
}

/** ok, oppure un codice tecnico da salvare (mai indirizzi o nomi); `riprova` ferma il giro e aspetta il successivo. */
export type EsitoInvio = { ok: true } | { ok: false; codice: string; riprova: boolean; dettaglio?: string };

/** Messaggio di errore della risposta JSON di Gmail, se c'è (change email-di-prova). */
async function dettaglioGmail(r: Response): Promise<string> {
  try {
    const j = await r.json<{ error?: { message?: unknown } }>();
    return typeof j.error?.message === 'string' ? j.error.message.slice(0, 300) : '';
  } catch {
    return '';
  }
}

// token in memoria per l'isolate: vale un'ora, si rinnova 5 minuti prima
let cacheToken: { chiave: string; token: string; scade: number } | null = null;

/** Svuota il token in memoria (per i test). */
export const svuotaCacheToken = (): void => {
  cacheToken = null;
};

async function token(cfg: ConfigGmail): Promise<string> {
  const chiave = `${cfg.email}|${cfg.utente}`;
  if (cacheToken && cacheToken.chiave === chiave && cacheToken.scade > Date.now()) return cacheToken.token;
  const t = await tokenGoogle(cfg, fetch, { scope: SCOPE_GMAIL, sub: cfg.utente });
  cacheToken = { chiave, token: t, scade: Date.now() + 55 * 60_000 };
  return t;
}

const PREFISSO_CONTATORE = 'email_inviate:';
/** Tra quelle contate sopra, le email avviate da chi non ha un account (change limiti-moduli-pubblici). */
const PREFISSO_ESTRANEI = 'email_estranei:';
/** Ora UTC "AAAA-MM-GGTHH" di `ore` ore fa, per le chiavi del contatore. */
const oraContatore = (ore = 0): string => new Date(Date.now() - ore * 3_600_000).toISOString().slice(0, 13);

/**
 * Conta ogni email partita, di qualunque tipo, in una riga di `impostazioni` per ora (change coda-email-ordinata):
 * il limite giornaliero di Gmail vale per tutte, comprese quelle che non stanno in una coda (promemoria delle
 * presenze, avviso degli errori, riepilogo settimanale, email di prova). Un errore qui non ferma l'invio.
 */
async function contaEmail(db: D1Database, prefisso = PREFISSO_CONTATORE): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, '1', datetime('now'))
         ON CONFLICT(chiave) DO UPDATE SET valore = CAST(impostazioni.valore AS INTEGER) + 1, aggiornato = datetime('now')`,
      )
      .bind(prefisso + oraContatore())
      .run();
  } catch (e) {
    console.error('Contatore email non aggiornato', e instanceof Error ? e.message : 'errore sconosciuto');
  }
}

/** Email partite nelle ultime 24 ore secondo il contatore (l'ora in corso e le 23 prima). */
export const emailContate24h = (db: D1Database): Promise<number> => contate24h(db, PREFISSO_CONTATORE);
/** Come sopra, solo quelle avviate da chi non ha un account. */
export const emailEstranei24h = (db: D1Database): Promise<number> => contate24h(db, PREFISSO_ESTRANEI);

async function contate24h(db: D1Database, prefisso: string): Promise<number> {
  const r = await db
    .prepare('SELECT SUM(CAST(valore AS INTEGER)) AS n FROM impostazioni WHERE chiave >= ? AND chiave <= ?')
    .bind(prefisso + oraContatore(23), prefisso + oraContatore())
    .first<{ n: number | null }>();
  return r?.n ?? 0;
}

/** Pulizia giornaliera: via le ore del contatore più vecchie di due giorni. */
export async function pulisciContatoreEmail(db: D1Database): Promise<number> {
  let tolte = 0;
  for (const p of [PREFISSO_CONTATORE, PREFISSO_ESTRANEI]) {
    const r = await db
      .prepare('DELETE FROM impostazioni WHERE chiave >= ? AND chiave < ?')
      .bind(p, p + oraContatore(48))
      .run();
    tolte += r.meta.changes ?? 0;
  }
  return tolte;
}

export async function inviaEmail(env: Env, m: Messaggio): Promise<EsitoInvio> {
  const r = await spedisciEmail(env, m);
  if (r.ok) {
    await contaEmail(env.DB);
    if (m.daEstraneo) await contaEmail(env.DB, PREFISSO_ESTRANEI);
  }
  return r;
}

async function spedisciEmail(env: Env, m: Messaggio): Promise<EsitoInvio> {
  const cfg = configGmail(env);
  if (!cfg) return { ok: false, codice: 'non-configurato', riprova: false };
  let accesso: string;
  try {
    accesso = await token(cfg);
  } catch (e) {
    // delega mancante, chiave sbagliata o utente inesistente: inutile provare le altre email di questo giro
    if (e instanceof ErroreTokenGoogle)
      return { ok: false, codice: `token-${e.stato}`, riprova: true, dettaglio: e.dettaglio };
    // chiave nel secret non leggibile: il sito non arriva nemmeno a chiamare Google
    if (e instanceof ErroreChiaveGoogle) return { ok: false, codice: 'chiave', riprova: true, dettaglio: e.motivo };
    return { ok: false, codice: 'rete', riprova: true, dettaglio: e instanceof Error ? e.message.slice(0, 300) : '' };
  }
  const mittente = env.EMAIL_MITTENTE?.trim() || `${NOME_MITTENTE} <${cfg.utente}>`;
  const rispondiA = env.EMAIL_RISPONDI_A?.trim() || RISPONDI_A_PREDEFINITO;
  const corpo = conNotaAutomatica(m, rispondiA);
  const raw = messaggioMime({
    da: mittente,
    a: m.a,
    rispondiA,
    oggetto: m.oggetto,
    testo: corpo.testo,
    html: corpo.html,
    allegati: m.allegati,
  });
  let r: Response;
  try {
    r = await fetch(GMAIL_URL, {
      method: 'POST',
      headers: { authorization: `Bearer ${accesso}`, 'content-type': 'application/json' },
      body: JSON.stringify({ raw: base64url(raw) }),
    });
  } catch {
    return { ok: false, codice: 'rete', riprova: true };
  }
  if (r.ok) return { ok: true };
  // token revocato nel frattempo: al prossimo tentativo se ne chiede uno nuovo
  if (r.status === 401) cacheToken = null;
  return {
    ok: false,
    codice: `http-${r.status}`,
    // 403 = limite di invii superato, API spenta o utente senza Gmail: riguarda la casella, mai la singola email
    riprova: [401, 403, 429].includes(r.status) || r.status >= 500,
    dettaglio: await dettaglioGmail(r),
  };
}

// --- Messaggio MIME (RFC 5322 e 2047) ---

const byte = (s: string): string => {
  let b = '';
  for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x);
  return b;
};
const base64 = (s: string): string => btoa(byte(s));
const base64url = (s: string): string => base64(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Corpo in base64 a righe di 76 caratteri. */
const corpo64 = (s: string): string => (base64(s).match(/.{1,76}/g) ?? []).join('\r\n');
/** Niente a capo nelle intestazioni: un valore non può aggiungerne altre. */
const riga = (s: string): string => s.replace(/[\r\n]+/g, ' ').trim();
/**
 * Testo di intestazione: ASCII stampabile così com'è, altrimenti codificato RFC 2047 in parole di al massimo 75
 * caratteri (45 byte di testo ciascuna, senza spezzare le lettere accentate), una per riga piegata.
 */
export function parola(s: string): string {
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const pezzi: string[] = [];
  let corrente = '';
  for (const ch of s) {
    if (new TextEncoder().encode(corrente + ch).length > 45) {
      pezzi.push(corrente);
      corrente = '';
    }
    corrente += ch;
  }
  pezzi.push(corrente);
  return pezzi.map((p) => `=?UTF-8?B?${base64(p)}?=`).join('\r\n ');
}

/** "Nome <indirizzo>" con il nome codificato se serve; un indirizzo da solo resta com'è. */
function indirizzo(s: string): string {
  const m = /^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/.exec(riga(s));
  if (!m) return riga(s);
  const nome = (m[1] ?? '').replace(/^"|"$/g, '');
  if (!nome) return `<${m[2]}>`;
  return `${/^[\w .-]+$/.test(nome) ? nome : parola(nome)} <${m[2]}>`;
}

const dominio = (s: string): string => /@([^>\s]+)>?$/.exec(riga(s))?.[1] ?? 'trequintitrekking.it';

export function messaggioMime(p: {
  da: string;
  a: string;
  rispondiA: string;
  oggetto: string;
  testo: string;
  html: string;
  allegati?: Allegato[];
}): string {
  const confine = `tq-${crypto.randomUUID()}`;
  const parte = (tipo: string, contenuto: string) =>
    [
      `--${confine}`,
      `Content-Type: ${tipo}; charset=UTF-8`,
      'Content-Transfer-Encoding: base64',
      '',
      corpo64(contenuto.replace(/\r?\n/g, '\r\n')),
    ].join('\r\n');
  const alternative = [parte('text/plain', p.testo), parte('text/html', p.html), `--${confine}--`];
  const testa = [
    `From: ${indirizzo(p.da)}`,
    `To: ${indirizzo(p.a)}`,
    `Reply-To: ${indirizzo(p.rispondiA)}`,
    `Subject: ${parola(riga(p.oggetto))}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${dominio(p.da)}>`,
    'MIME-Version: 1.0',
  ];
  // con allegati: multipart/mixed con dentro la parte alternativa (testo e HTML) e i file
  if (p.allegati?.length) {
    const esterno = `tq-${crypto.randomUUID()}`;
    const nomeFile = (n: string) => riga(n).replace(/["\\]/g, '');
    return [
      ...testa,
      `Content-Type: multipart/mixed; boundary="${esterno}"`,
      '',
      `--${esterno}`,
      `Content-Type: multipart/alternative; boundary="${confine}"`,
      '',
      ...alternative,
      ...p.allegati.map((a) =>
        [
          `--${esterno}`,
          `Content-Type: ${a.tipo}; charset=UTF-8; name="${nomeFile(a.nome)}"`,
          `Content-Disposition: attachment; filename="${nomeFile(a.nome)}"`,
          'Content-Transfer-Encoding: base64',
          '',
          corpo64(a.contenuto),
        ].join('\r\n'),
      ),
      `--${esterno}--`,
      '',
    ].join('\r\n');
  }
  return [...testa, `Content-Type: multipart/alternative; boundary="${confine}"`, '', ...alternative, ''].join('\r\n');
}

/** Solo l'indirizzo di "Nome <indirizzo>". */
const soloIndirizzo = (s: string): string => /<([^<>\s]+)>/.exec(s)?.[1] ?? riga(s);

/**
 * Nota in fondo a ogni email (change email-automatiche): è automatica, non rispondere, per domande la casella
 * dell'associazione. Il Reply-To resta: se qualcuno risponde lo stesso, la risposta non va persa.
 */
export function notaAutomatica(rispondiA: string): string {
  return `Questa è un'email automatica, non serve rispondere. Per qualsiasi domanda scrivi a ${soloIndirizzo(rispondiA)}.`;
}

function conNotaAutomatica(m: Messaggio, rispondiA: string): { testo: string; html: string } {
  const nota = notaAutomatica(rispondiA);
  const p = `<p style="font-size:12px;line-height:1.5;color:#777;margin:24px 0 0;padding-top:16px;border-top:1px solid #e3dcdc">${escHtml(nota)}</p>`;
  const fine = '</div></body></html>';
  // le email impaginate con email-layout hanno il posto per la nota dentro il riquadro bianco
  const html = m.html.includes('<!--nota-->')
    ? m.html.replace('<!--nota-->', p)
    : m.html.includes(fine)
      ? m.html.replace(fine, `${p}\n${fine}`)
      : `${m.html}\n${p}`;
  return { testo: `${m.testo}\n\n--\n${nota}`, html };
}

/** Testo dell'email di primo accesso: solo il nome del socio, il link e la scadenza. */
export function emailPrimoAccesso(nome: string, link: string, giorni: number): Omit<Messaggio, 'a'> {
  const oggetto = `Il tuo accesso all'area soci di ${NOME_MITTENTE}`;
  const saluto = nome ? `Ciao ${nome},` : 'Ciao,';
  const testo = [
    saluto,
    '',
    `nell'area soci del sito di ${NOME_MITTENTE} trovi le uscite riservate ai soci, le iscrizioni, la bacheca e il tuo profilo.`,
    'Per entrare la prima volta apri questo link e scegli se usare il tuo account Google o una password:',
    '',
    link,
    '',
    `Il link vale ${giorni} giorni e si può usare una volta sola. Se scade, chiedine uno nuovo al direttivo.`,
    '',
    `Se non sei socio di ${NOME_MITTENTE} o non ti aspettavi questa email, ignorala.`,
    '',
    'A presto sui sentieri!',
    NOME_MITTENTE,
  ].join('\n');
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
<p style="font-size:16px;margin:0 0 16px">${escHtml(saluto)}</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 16px">nell'area soci del sito di ${NOME_MITTENTE} trovi le uscite riservate ai soci, le iscrizioni, la bacheca e il tuo profilo.</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 24px">Per entrare la prima volta scegli se usare il tuo account Google o una password:</p>
<p style="text-align:center;margin:0 0 24px"><a href="${escHtml(link)}" style="display:inline-block;background:#730B2D;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:6px">Crea il tuo accesso</a></p>
<p style="font-size:14px;line-height:1.5;color:#555;margin:0 0 16px">Il link vale ${giorni} giorni e si può usare una volta sola. Se scade, chiedine uno nuovo al direttivo.</p>
<p style="font-size:13px;line-height:1.5;color:#777;margin:0 0 16px">Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all">${escHtml(link)}</span></p>
<p style="font-size:13px;line-height:1.5;color:#777;margin:0">Se non sei socio di ${NOME_MITTENTE} o non ti aspettavi questa email, ignorala.</p>
</div></body></html>`;
  return { oggetto, testo, html };
}

/** Email di prova dal pannello del direttivo (change email-di-prova): nessun dato di chi la manda. */
export function emailDiProva(quando: Date): Omit<Messaggio, 'a'> {
  const ora = quando.toLocaleString('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'long', timeStyle: 'short' });
  const oggetto = `Email di prova dal sito ${NOME_MITTENTE}`;
  const righe = [
    `Questa è una email di prova mandata dal pannello del direttivo del sito di ${NOME_MITTENTE}.`,
    `Se la stai leggendo, l'invio delle email funziona. Inviata il ${ora}.`,
  ];
  const testo = [...righe, '', NOME_MITTENTE].join('\n');
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
${righe.map((r) => `<p style="font-size:16px;line-height:1.5;margin:0 0 16px">${escHtml(r)}</p>`).join('\n')}
<p style="font-size:14px;color:#555;margin:0">${NOME_MITTENTE}</p>
</div></body></html>`;
  return { oggetto, testo, html };
}

// --- Comunicazioni del direttivo ai partecipanti (change comunicazioni-dal-sito) ---

/** Email com'è stata scritta dal direttivo: oggetto e testo senza saluti aggiunti, paragrafi separati da righe vuote. */
export function emailComunicazione(oggetto: string, testo: string): Omit<Messaggio, 'a'> {
  const paragrafi = testo
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
${paragrafi.map((p) => `<p style="font-size:16px;line-height:1.5;margin:0 0 16px">${p.split('\n').map(escHtml).join('<br>')}</p>`).join('\n')}
</div></body></html>`;
  return { oggetto: riga(oggetto), testo: testo.replace(/\r\n?/g, '\n').trim(), html };
}

// --- Avvisi e conferme agli iscritti delle uscite (change avvisi-email-iscritti e email-conferme-iscrizioni) ---

export type TipoAvviso =
  'subentro' | 'annullata' | 'rimandata' | 'in_programma' | 'cambio' | 'iscrizione' | 'modifica' | 'promemoria';

export interface DatiAvviso {
  tipo: TipoAvviso;
  /** nome del socio, o nome e cognome dell'ospite */
  nome: string;
  socio: boolean;
  inAttesa: boolean;
  /** scadenza della conferma del subentro (UTC, formato SQLite), null se il posto è già confermato */
  confermaEntro: string | null;
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  /** origine del sito per i link, per esempio https://trequintitrekking.it */
  sito: string;
  eventoId?: number;
  /** posizione in lista d'attesa, da 1 */
  posizione?: number | null;
  /** escursione (con la scelta del ritrovo) o evento */
  escursione?: boolean;
  /** true = va direttamente alla partenza */
  partenza?: boolean;
  auto?: boolean;
  postiAuto?: number;
  note?: string | null;
  difficolta?: string | null;
  km?: number | null;
  dislivello?: number | null;
  /** link personale dell'ospite per cancellare l'iscrizione, null se non si può firmare */
  linkCancella?: string | null;
  /** true se l'email porta il file per il calendario */
  conCalendario?: boolean;
}

/** "lunedì 21 dicembre alle 18:30" da un istante UTC nel formato di SQLite, in ora italiana. */
function quandoRoma(utc: string): string {
  const d = new Date(utc.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return utc;
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('it-IT', {
      timeZone: 'Europe/Rome',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  ) as Record<string, string>;
  return `${p.weekday} ${p.day} ${p.month} alle ${p.hour}:${p.minute}`;
}

const primoNome = (nome: string): string => nome.trim().split(/\s+/)[0] ?? '';
export const salutoA = (nome: string): string => (primoNome(nome) ? `Ciao ${primoNome(nome)},` : 'Ciao,');

/** Righe del riquadro: data, ora e ritrovo dell'uscita. */
function datiUscita(d: DatiAvviso): [string, string][] {
  return [
    ['Quando', giornoUscita(d.data)],
    ...(d.ora ? ([['Ora', d.ora]] as [string, string][]) : []),
    ...(d.ritrovo ? ([['Ritrovo', d.ritrovo]] as [string, string][]) : []),
  ];
}

/** Le scelte della persona: ritrovo o partenza, auto e posti (solo soci), note. */
function datiScelte(d: DatiAvviso, noteVuote: boolean): [string, string][] {
  const r: [string, string][] = [];
  if (d.escursione) r.push(['Ci vai', d.partenza ? 'direttamente alla partenza' : 'al punto di ritrovo']);
  if (d.socio) {
    const posti = d.postiAuto ?? 0;
    r.push([
      'Auto',
      d.auto ? (posti ? `sì, offri ${posti} ${posti === 1 ? 'posto' : 'posti'}` : 'sì, senza posti liberi') : 'no',
    ]);
  }
  // le note dell'ospite restano al direttivo: chi conferma il posto potrebbe non averle scritte lui
  if (d.note && d.socio) r.push(['Note', d.note]);
  else if (noteVuote) r.push(['Note', 'nessuna']);
  return r;
}

function difficolta(d: DatiAvviso): [string, string][] {
  const parti = [d.difficolta, d.km ? `${d.km} km` : '', d.dislivello ? `${d.dislivello} m di dislivello` : ''].filter(
    Boolean,
  );
  return parti.length ? [['Difficoltà', parti.join(', ')]] : [];
}

/** Testo dell'avviso o della conferma: solo nome, uscita e dati utili, niente altro dell'iscrizione. */
export function emailAvviso(d: DatiAvviso): Omit<Messaggio, 'a'> {
  const quando = giornoUscita(d.data);
  const uscita = `${d.titolo} di ${quando}`;
  const mie = { testo: 'Vedi le tue uscite', url: `${d.sito}/area/mie` };
  const cancella = d.linkCancella ? { testo: 'Cancella iscrizione', url: d.linkCancella, secondario: true } : null;
  const pagina = d.eventoId ? { testo: "Apri la pagina dell'uscita", url: `${d.sito}/eventi/${d.eventoId}` } : null;
  const posizione = d.posizione ? `al ${d.posizione}° posto` : '';
  const codaAttesa = d.inAttesa ? ["Sei in lista d'attesa e se si libera un posto ti scriviamo."] : [];
  const calendario = d.conCalendario ? "Nell'allegato trovi l'uscita da aggiungere al calendario del telefono." : '';
  // come può cancellarsi chi non può più venire
  const comeCancellarsi = d.socio
    ? "Se cambi idea puoi modificare o cancellare l'iscrizione dall'area soci."
    : d.linkCancella
      ? "Se non puoi più venire cancella l'iscrizione da qui, così il posto va a qualcun altro."
      : 'Se non puoi più venire scrivici, così il posto va a qualcun altro.';
  let oggetto: string;
  const c: Corpo = { saluto: salutoA(d.nome), paragrafi: [], evidenzia: [d.titolo] };
  switch (d.tipo) {
    case 'iscrizione':
      if (d.inAttesa) {
        oggetto = `Sei in lista d'attesa per ${d.titolo}`;
        c.etichetta = { testo: "In lista d'attesa", tono: 'attesa' };
        c.paragrafi = [
          `i posti per ${d.titolo} sono finiti e sei in lista d'attesa${posizione ? `, ${posizione}` : ''}.`,
        ];
        c.dati = datiUscita(d);
        c.dopo = ['Se si libera un posto ti scriviamo subito.'];
        if (!d.socio && d.linkCancella) c.dopo.push("Se non ti interessa più cancella l'iscrizione da qui.");
      } else {
        oggetto = `Iscrizione confermata per ${d.titolo}`;
        c.etichetta = { testo: 'Iscrizione confermata', tono: 'ok' };
        c.paragrafi = [`ti confermiamo l'iscrizione a ${d.titolo}. Ecco il riepilogo.`];
        c.dati = [...datiUscita(d), ...datiScelte(d, false)];
        c.dopo = [[calendario, comeCancellarsi].filter(Boolean).join(' ')];
      }
      c.pulsanti = d.socio ? [mie] : cancella ? [cancella] : [];
      break;
    case 'modifica':
      oggetto = `Iscrizione aggiornata per ${d.titolo}`;
      c.etichetta = { testo: 'Iscrizione aggiornata', tono: 'info' };
      c.paragrafi = [`abbiamo aggiornato la tua iscrizione a ${d.titolo}. Ecco come risulta adesso.`];
      c.dati = [...datiUscita(d), ...datiScelte(d, true)];
      if (d.inAttesa) c.dopo = [`Sei sempre in lista d'attesa${posizione ? `, ${posizione}` : ''}.`];
      c.pulsanti = d.socio ? [mie] : [];
      break;
    case 'promemoria': {
      oggetto = d.ora ? `Domani ${d.titolo}, ci vediamo alle ${d.ora}` : `Domani ${d.titolo}`;
      c.etichetta = { testo: 'Promemoria per domani', tono: 'info' };
      const cosa = d.ora && d.ritrovo ? 'ora e ritrovo' : d.ora ? "l'ora" : d.ritrovo ? 'il ritrovo' : 'i dettagli';
      c.paragrafi = [`domani c'è ${d.titolo}. Ti ricordiamo ${cosa}.`];
      c.dati = [...datiUscita(d), ...(d.escursione ? datiScelte({ ...d, socio: false, note: null }, false) : [])];
      if (d.escursione) c.dati.push(...difficolta(d));
      const dove = d.socio ? " dall'area soci" : d.linkCancella ? ' con il pulsante qui sotto' : '';
      c.dopo = [
        [
          d.escursione ? 'Controlla scarponi, acqua e giacca.' : '',
          d.socio || d.linkCancella
            ? `Se all'ultimo non puoi più venire cancella l'iscrizione${dove}, così chi è in lista d'attesa può prendere il posto.`
            : "Se all'ultimo non puoi più venire scrivici, così chi è in lista d'attesa può prendere il posto.",
        ]
          .filter(Boolean)
          .join(' '),
      ];
      c.pulsanti = [...(pagina ? [pagina] : []), ...(!d.socio && cancella ? [cancella] : [])];
      break;
    }
    case 'subentro':
      oggetto = `Si è liberato un posto per ${d.titolo}`;
      c.etichetta = { testo: 'Posto libero per te', tono: 'ok' };
      c.dati = datiUscita(d);
      if (d.socio && d.confermaEntro) {
        c.paragrafi = [
          `si è liberato un posto per ${uscita} e adesso è tuo.`,
          `Per tenerlo confermalo entro ${quandoRoma(d.confermaEntro)} dalla pagina delle uscite dell'area soci, altrimenti passa a chi viene dopo in lista.`,
        ];
        c.pulsanti = [{ testo: 'Conferma il posto', url: `${d.sito}/area/uscite` }];
      } else if (d.socio) {
        c.paragrafi = [
          `si è liberato un posto per ${uscita} e adesso sei tra gli iscritti. Non devi fare altro.`,
          "Se non puoi più venire cancella l'iscrizione dall'area soci, così il posto va a qualcun altro.",
        ];
        c.pulsanti = [mie];
      } else {
        c.paragrafi = [
          `si è liberato un posto per ${uscita} e adesso sei tra gli iscritti. Non devi fare altro.`,
          d.linkCancella
            ? "Se non puoi più venire cancella l'iscrizione da qui, così il posto va a qualcun altro."
            : 'Se non puoi più venire scrivici, così il posto va a qualcun altro.',
        ];
        c.pulsanti = cancella ? [cancella] : [];
      }
      if (calendario) c.dopo = [calendario];
      break;
    case 'annullata':
      oggetto = `${d.titolo} di ${quando} è annullata`;
      c.etichetta = { testo: 'Uscita annullata', tono: 'spento' };
      c.paragrafi = [
        `ti scriviamo perché l'uscita ${uscita} è stata annullata.`,
        'Ci dispiace, ti aspettiamo alla prossima.',
      ];
      c.pulsanti = [{ testo: 'Guarda i prossimi eventi', url: `${d.sito}/eventi` }];
      break;
    case 'rimandata':
      oggetto = `${d.titolo} di ${quando} è rimandata`;
      c.etichetta = { testo: 'Uscita rimandata', tono: 'attesa' };
      c.paragrafi = [
        `ti scriviamo perché l'uscita ${uscita} è stata rimandata.`,
        'Quando ci sarà la nuova data la troverai nel calendario e ti scriveremo di nuovo.',
      ];
      c.pulsanti = [{ testo: 'Apri il calendario', url: `${d.sito}/eventi` }];
      break;
    case 'in_programma':
      oggetto = `${d.titolo} è di nuovo in programma`;
      c.etichetta = { testo: 'Di nuovo in programma', tono: 'ok' };
      c.paragrafi = [`buone notizie, l'uscita ${uscita} è di nuovo in programma.`, ...codaAttesa];
      if (!d.inAttesa) c.paragrafi.push('La tua iscrizione resta valida.');
      c.dati = datiUscita(d);
      break;
    case 'cambio':
      oggetto = `Novità per ${d.titolo}`;
      c.etichetta = { testo: 'Uscita aggiornata', tono: 'info' };
      c.paragrafi = [
        d.inAttesa
          ? `il direttivo ha aggiornato l'uscita ${d.titolo}. Ecco come sono adesso i dati.`
          : `il direttivo ha aggiornato l'uscita ${d.titolo} a cui sei iscritto. Ecco come sono adesso i dati.`,
        ...codaAttesa,
      ];
      c.dati = datiUscita(d);
      break;
  }
  return { oggetto, ...impagina(c) };
}

export interface DatiVerificaOspite {
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  inAttesa: boolean;
  /** scadenza per confermare (UTC, formato SQLite) */
  entro: string;
  /** null se il link non si può firmare */
  linkConferma: string | null;
  linkCancella: string | null;
}

/**
 * Prima email all'ospite (change ospite-conferma-posto): chi la riceve potrebbe non essere chi ha compilato il modulo,
 * quindi non riporta niente di quello che è stato scritto lì, nemmeno il nome.
 */
export function emailVerificaOspite(d: DatiVerificaOspite): Omit<Messaggio, 'a'> {
  const cosa = d.inAttesa ? "il posto in lista d'attesa" : 'il posto';
  const c: Corpo = {
    saluto: 'Ciao,',
    etichetta: { testo: 'Da confermare', tono: 'attesa' },
    paragrafi: [
      `abbiamo ricevuto un'iscrizione a ${d.titolo} con questo indirizzo email.`,
      d.linkConferma
        ? `Se l'hai mandata tu conferma ${cosa} entro ${quandoRoma(d.entro)}, altrimenti può passare a un'altra persona.`
        : 'Se l’hai mandata tu rispondi a questa email per confermare.',
    ],
    evidenzia: [d.titolo],
    dati: [
      ['Quando', giornoUscita(d.data)],
      ...(d.ora ? ([['Ora', d.ora]] as [string, string][]) : []),
      ...(d.ritrovo ? ([['Ritrovo', d.ritrovo]] as [string, string][]) : []),
    ],
    dopo: [
      d.linkCancella
        ? "Se non sei stato tu, o hai cambiato idea, puoi cancellare l'iscrizione oppure ignorare questa email."
        : 'Se non sei stato tu puoi ignorare questa email.',
    ],
    pulsanti: [
      ...(d.linkConferma ? [{ testo: 'Conferma il posto', url: d.linkConferma }] : []),
      ...(d.linkCancella ? [{ testo: 'Cancella iscrizione', url: d.linkCancella, secondario: true }] : []),
    ],
  };
  return { oggetto: `Conferma il posto per ${d.titolo}`, ...impagina(c) };
}

// --- Conferme senza iscrizione: disdetta e ricevuta della richiesta di adesione (change email-conferme-iscrizioni) ---

export interface DatiDisdetta {
  nome: string;
  titolo: string;
  data: string;
  inAttesa: boolean;
  /** il posto lasciato è passato a chi era in lista d'attesa */
  subentro: boolean;
  /** disdetta di un ospite dal link dell'email: conta nel tetto di chi non ha un account */
  ospite?: boolean;
}

export function emailDisdetta(d: DatiDisdetta, sito: string): Omit<Messaggio, 'a'> {
  const quando = giornoUscita(d.data);
  const prima = d.inAttesa
    ? `ti confermiamo che hai cancellato l'iscrizione a ${d.titolo} di ${quando} e non sei più in lista d'attesa.`
    : `ti confermiamo che hai cancellato l'iscrizione a ${d.titolo} di ${quando}.`;
  return {
    oggetto: `Iscrizione cancellata per ${d.titolo}`,
    ...impagina({
      saluto: salutoA(d.nome),
      etichetta: { testo: 'Iscrizione cancellata', tono: 'spento' },
      paragrafi: [d.subentro ? `${prima} Il tuo posto passa a chi era in lista d'attesa.` : prima],
      dopo: [
        d.inAttesa
          ? 'Se è stato un errore puoi iscriverti di nuovo.'
          : "Se è stato un errore puoi iscriverti di nuovo finché ci sono posti. Se avevi aggiunto l'uscita al calendario, toglila a mano.",
      ],
      pulsanti: [{ testo: 'Guarda i prossimi eventi', url: `${sito}/eventi`, secondario: true }],
      evidenzia: [d.titolo],
    }),
  };
}

export interface DatiAdesione {
  nome: string;
  tessera: 'partecipante' | 'sostenitore';
  causale: string;
  ricevuta: boolean;
}

/** IBAN a gruppi di quattro, più facile da copiare a mano. */
const ibanLeggibile = (iban: string): string => (iban.replace(/\s+/g, '').match(/.{1,4}/g) ?? []).join(' ');

export function emailAdesione(
  d: DatiAdesione,
  pagamento: { intestatario: string; iban: string; emailRicevute: string },
): Omit<Messaggio, 'a'> {
  return {
    oggetto: 'Abbiamo ricevuto la tua richiesta di adesione',
    ...impagina({
      saluto: salutoA(d.nome),
      etichetta: { testo: 'Richiesta ricevuta', tono: 'info' },
      paragrafi: [
        `grazie, abbiamo ricevuto la tua richiesta di adesione a ${NOME_MITTENTE} con la tessera ${d.tessera}.`,
        "Ecco i dati del bonifico della quota, se non l'hai ancora fatto.",
      ],
      dati: [
        ['Intestatario', pagamento.intestatario],
        ['IBAN', ibanLeggibile(pagamento.iban)],
        ['Causale', d.causale],
        ['Ricevuta', d.ricevuta ? 'arrivata, grazie' : `mandala a ${pagamento.emailRicevute}`],
      ],
      dopo: [
        "Il direttivo controlla la richiesta e il pagamento. Quando è approvata ricevi un'altra email con il link per entrare nell'area soci.",
      ],
      evidenzia: [`tessera ${d.tessera}`],
    }),
  };
}

// --- Avviso all'apertura delle iscrizioni (change avvisami-iscrizioni) ---

export interface DatiAvvisami {
  nome: string;
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  /** apertura delle iscrizioni, istante UTC nel formato di SQLite */
  apertura: string;
  /** true se al momento dell'invio l'apertura è già passata */
  aperte: boolean;
  /** link per iscriversi dall'area soci */
  link: string;
  sito: string;
}

export function emailAvvisami(d: DatiAvvisami): Omit<Messaggio, 'a'> {
  const ora = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(d.apertura.replace(' ', 'T') + 'Z'));
  const quando = quandoRoma(d.apertura);
  return {
    // nell'oggetto anche il giorno: l'avviso può arrivare giorni prima dell'apertura (revisione del 16 dicembre)
    oggetto: d.aperte
      ? `Iscrizioni aperte: ${d.titolo}`
      : `${quando.charAt(0).toUpperCase()}${quando.slice(1)} si aprono le iscrizioni: ${d.titolo}`,
    ...impagina({
      saluto: salutoA(d.nome),
      etichetta: d.aperte ? { testo: 'Iscrizioni aperte', tono: 'ok' } : { testo: `Aprono alle ${ora}`, tono: 'info' },
      paragrafi: [
        d.aperte
          ? `come avevi chiesto, ti avvisiamo che le iscrizioni a ${d.titolo} sono aperte.`
          : `come avevi chiesto, ti avvisiamo che le iscrizioni a ${d.titolo} si aprono ${quando}. Da quell'ora puoi iscriverti dal pulsante qui sotto.`,
      ],
      dati: [
        ['Quando', giornoUscita(d.data)],
        ...(d.ora ? ([['Ora', d.ora]] as [string, string][]) : []),
        ...(d.ritrovo ? ([['Ritrovo', d.ritrovo]] as [string, string][]) : []),
      ],
      dopo: ['I posti sono limitati: se finiscono puoi metterti in lista d’attesa, quando è attiva.'],
      pulsanti: [{ testo: 'Iscriviti', url: d.link }],
      evidenzia: [d.titolo],
    }),
  };
}

// Riepilogo "Nuovi eventi" del lunedì (change area-soci-nuove-funzioni, spec iscrizioni-uscite "Riepilogo
// settimanale Nuovi eventi"): solo per chi l'ha chiesto nel Profilo, con il modo per spegnerlo.
export interface EventoNovita {
  data: string;
  titolo: string;
  difficolta: string | null;
}
export interface DatiNovita {
  nome: string;
  eventi: EventoNovita[];
}
/** Eventi elencati per intero nell'email; gli altri si contano. */
export const MAX_EVENTI_NOVITA = 12;

export function emailNovita(d: DatiNovita, sito: string): Omit<Messaggio, 'a'> {
  const n = d.eventi.length;
  const elenco = d.eventi.slice(0, MAX_EVENTI_NOVITA);
  const altri = n - elenco.length;
  return {
    oggetto: n === 1 ? `Nuovo evento: ${d.eventi[0]?.titolo ?? ''}` : `${n} nuovi eventi in programma`,
    ...impagina({
      saluto: salutoA(d.nome),
      etichetta: { testo: 'Nuovi eventi', tono: 'info' },
      paragrafi: [
        n === 1
          ? 'questa settimana è arrivato un nuovo evento in programma.'
          : `questa settimana sono arrivati ${n} nuovi eventi in programma.`,
      ],
      dati: elenco.map((e) => [giornoUscita(e.data), e.difficolta ? `${e.titolo} (${e.difficolta})` : e.titolo]),
      dopo: [
        ...(altri > 0 ? [`E ${altri === 1 ? 'un altro' : `altri ${altri}`} nel calendario del sito.`] : []),
        `Ricevi questa email perché l'hai chiesta. Per non riceverla più spegni "Nuovi eventi, il lunedì" nel tuo Profilo: ${sito}/area/profilo`,
      ],
      pulsanti: [{ testo: 'Guarda gli eventi e iscriviti', url: `${sito}/eventi` }],
    }),
  };
}
