// Invio delle email con l'API Gmail del Google Workspace dell'associazione (change email-con-gmail).
// Il Worker firma un JWT con la chiave dell'account di servizio (delega a livello di dominio, solo scope gmail.send),
// impersona l'utente GMAIL_UTENTE e chiama users.messages.send con il messaggio MIME: nessuna libreria.

import { ErroreChiaveGoogle, ErroreTokenGoogle, tokenGoogle } from '../foglio';

export const GMAIL_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
export const SCOPE_GMAIL = 'https://www.googleapis.com/auth/gmail.send';
/** Nome visibile del mittente e firma di tutte le email (change email-automatiche). */
export const NOME_MITTENTE = '3/5 Trekking Team';
/** Casella dell'associazione che riceve le risposte dei soci (non un indirizzo personale). */
export const RISPONDI_A_PREDEFINITO = 'trequintitrekking@gmail.com';

interface ConfigGmail {
  utente: string;
  email: string;
  chiave: string;
}

/** Utente Workspace e account di servizio: quello dedicato alle email se c'è, altrimenti quello dei fogli. */
function configGmail(env: Env): ConfigGmail | null {
  const utente = env.GMAIL_UTENTE?.trim();
  const dedicato = env.GMAIL_SA_EMAIL && env.GMAIL_SA_KEY;
  const email = dedicato ? env.GMAIL_SA_EMAIL : env.GOOGLE_SA_EMAIL;
  const chiave = dedicato ? env.GMAIL_SA_KEY : env.GOOGLE_SA_KEY;
  if (!utente || !email || !chiave) return null;
  return { utente, email, chiave };
}

/** Vera solo con GMAIL_UTENTE: la coppia dei fogli da sola non basta, perché la delega va attivata a parte. */
export const emailConfigurata = (env: Env): boolean => configGmail(env) !== null;

export interface Messaggio {
  a: string;
  oggetto: string;
  testo: string;
  html: string;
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

export async function inviaEmail(env: Env, m: Messaggio): Promise<EsitoInvio> {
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
    riprova: r.status === 401 || r.status === 429 || r.status >= 500,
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
/** Testo di intestazione: ASCII stampabile così com'è, altrimenti codificato RFC 2047. */
const parola = (s: string): string => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${base64(s)}?=`);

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
  return [
    `From: ${indirizzo(p.da)}`,
    `To: ${indirizzo(p.a)}`,
    `Reply-To: ${indirizzo(p.rispondiA)}`,
    `Subject: ${parola(riga(p.oggetto))}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${dominio(p.da)}>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${confine}"`,
    '',
    parte('text/plain', p.testo),
    parte('text/html', p.html),
    `--${confine}--`,
    '',
  ].join('\r\n');
}

export const escHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);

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
  const html = m.html.includes(fine) ? m.html.replace(fine, `${p}\n${fine}`) : `${m.html}\n${p}`;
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

// --- Avvisi agli iscritti delle uscite (change avvisi-email-iscritti) ---

export type TipoAvviso = 'subentro' | 'annullata' | 'rimandata' | 'in_programma' | 'cambio';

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
}

const MESI_LUNGHI = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];
const GIORNI_LUNGHI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

/** "domenica 20 dicembre" da "2026-12-20". */
export function giornoUscita(s: string): string {
  const [a, m, g] = s.split('-').map(Number);
  if (!a || !m || !g) return s;
  return `${GIORNI_LUNGHI[new Date(Date.UTC(a, m - 1, g)).getUTCDay()]} ${g} ${MESI_LUNGHI[m - 1]}`;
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

/** Testo dell'avviso: solo nome, uscita e dati utili, niente altro dell'iscrizione. */
export function emailAvviso(d: DatiAvviso): Omit<Messaggio, 'a'> {
  const quando = giornoUscita(d.data);
  const uscita = `${d.titolo} di ${quando}`;
  const dati = [
    `Data: ${quando}`,
    ...(d.ora ? [`Ora: ${d.ora}`] : []),
    ...(d.ritrovo ? [`Ritrovo: ${d.ritrovo}`] : []),
  ];
  const codaAttesa = d.inAttesa ? ["Sei in lista d'attesa e se si libera un posto ti scriviamo."] : [];
  let oggetto: string;
  let righe: string[];
  let pulsante: { testo: string; url: string } | null = null;
  let conDati = true;
  switch (d.tipo) {
    case 'subentro':
      oggetto = `Si è liberato un posto per ${d.titolo}`;
      if (d.socio && d.confermaEntro) {
        righe = [
          `si è liberato un posto per ${uscita} e adesso è tuo.`,
          `Per tenerlo confermalo entro ${quandoRoma(d.confermaEntro)} dalla pagina delle uscite dell'area soci, altrimenti passa a chi viene dopo in lista.`,
        ];
        pulsante = { testo: 'Conferma il posto', url: `${d.sito}/area/uscite` };
      } else if (d.socio) {
        righe = [
          `si è liberato un posto per ${uscita} e adesso sei tra gli iscritti. Non devi fare altro.`,
          "Se non puoi più venire togli l'iscrizione dall'area soci, così il posto va a qualcun altro.",
        ];
        pulsante = { testo: 'Vedi le tue uscite', url: `${d.sito}/area/mie` };
      } else {
        righe = [
          `si è liberato un posto per ${uscita} e adesso sei tra gli iscritti. Non devi fare altro.`,
          'Se non puoi più venire scrivici, così il posto va a qualcun altro.',
        ];
      }
      break;
    case 'annullata':
      oggetto = `${d.titolo} di ${quando} è annullata`;
      righe = [
        `ti scriviamo perché l'uscita ${uscita} è stata annullata.`,
        'Ci dispiace, ti aspettiamo alla prossima.',
      ];
      pulsante = { testo: 'Guarda i prossimi eventi', url: `${d.sito}/eventi` };
      conDati = false;
      break;
    case 'rimandata':
      oggetto = `${d.titolo} di ${quando} è rimandata`;
      righe = [
        `ti scriviamo perché l'uscita ${uscita} è stata rimandata.`,
        'Quando ci sarà la nuova data la troverai nel calendario e ti scriveremo di nuovo.',
      ];
      pulsante = { testo: 'Apri il calendario', url: `${d.sito}/eventi` };
      conDati = false;
      break;
    case 'in_programma':
      oggetto = `${d.titolo} è di nuovo in programma`;
      righe = [`buone notizie, l'uscita ${uscita} è di nuovo in programma.`, ...codaAttesa];
      if (!d.inAttesa) righe.push('La tua iscrizione resta valida.');
      break;
    case 'cambio':
      oggetto = `Novità per ${d.titolo}`;
      righe = [`il direttivo ha aggiornato l'uscita ${d.titolo} a cui sei iscritto. Ecco come sono adesso i dati.`];
      if (d.inAttesa) righe[0] = `il direttivo ha aggiornato l'uscita ${d.titolo}. Ecco come sono adesso i dati.`;
      righe.push(...codaAttesa);
      break;
  }
  const saluto = d.nome ? `Ciao ${d.nome.split(' ')[0]},` : 'Ciao,';
  const testo = [
    saluto,
    '',
    ...righe.flatMap((r) => [r, '']),
    ...(conDati ? [...dati, ''] : []),
    ...(pulsante ? [`${pulsante.testo}: ${pulsante.url}`, ''] : []),
    'A presto sui sentieri!',
    NOME_MITTENTE,
  ].join('\n');
  const p = (t: string, stile = 'font-size:16px;line-height:1.5;margin:0 0 16px') =>
    `<p style="${stile}">${escHtml(t)}</p>`;
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
${p(saluto)}
${righe.map((r) => p(r)).join('\n')}
${conDati ? `<p style="font-size:15px;line-height:1.7;margin:0 0 20px;padding:12px 16px;background:#f6f3ef;border-radius:6px">${dati.map(escHtml).join('<br>')}</p>` : ''}
${pulsante ? `<p style="text-align:center;margin:0 0 24px"><a href="${escHtml(pulsante.url)}" style="display:inline-block;background:#730B2D;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:6px">${escHtml(pulsante.testo)}</a></p>` : ''}
${p('A presto sui sentieri!', 'font-size:14px;color:#555;margin:0')}
</div></body></html>`;
  return { oggetto, testo, html };
}
