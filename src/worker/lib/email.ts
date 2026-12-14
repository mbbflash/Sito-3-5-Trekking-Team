// Invio delle email con l'API Gmail del Google Workspace dell'associazione (change email-con-gmail).
// Il Worker firma un JWT con la chiave dell'account di servizio (delega a livello di dominio, solo scope gmail.send),
// impersona l'utente GMAIL_UTENTE e chiama users.messages.send con il messaggio MIME: nessuna libreria.

import { ErroreChiaveGoogle, ErroreTokenGoogle, tokenGoogle } from '../foglio';

export const GMAIL_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
export const SCOPE_GMAIL = 'https://www.googleapis.com/auth/gmail.send';
export const NOME_MITTENTE = 'Tre Quinti Trekking';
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
  const raw = messaggioMime({
    da: mittente,
    a: m.a,
    rispondiA: env.EMAIL_RISPONDI_A?.trim() || RISPONDI_A_PREDEFINITO,
    oggetto: m.oggetto,
    testo: m.testo,
    html: m.html,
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

const escHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);

/** Testo dell'email di primo accesso: solo il nome del socio, il link e la scadenza. */
export function emailPrimoAccesso(nome: string, link: string, giorni: number): Omit<Messaggio, 'a'> {
  const oggetto = "Il tuo accesso all'area soci di Tre Quinti Trekking";
  const saluto = nome ? `Ciao ${nome},` : 'Ciao,';
  const testo = [
    saluto,
    '',
    "nell'area soci del sito di Tre Quinti Trekking trovi le uscite riservate ai soci, le iscrizioni, la bacheca e il tuo profilo.",
    'Per entrare la prima volta apri questo link e scegli se usare il tuo account Google o una password:',
    '',
    link,
    '',
    `Il link vale ${giorni} giorni e si può usare una volta sola. Se scade, chiedine uno nuovo al direttivo rispondendo a questa email.`,
    '',
    'Se non sei socio di Tre Quinti Trekking o non ti aspettavi questa email, ignorala.',
    '',
    'A presto sui sentieri!',
    'Tre Quinti Trekking',
  ].join('\n');
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
<p style="font-size:16px;margin:0 0 16px">${escHtml(saluto)}</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 16px">nell'area soci del sito di Tre Quinti Trekking trovi le uscite riservate ai soci, le iscrizioni, la bacheca e il tuo profilo.</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 24px">Per entrare la prima volta scegli se usare il tuo account Google o una password:</p>
<p style="text-align:center;margin:0 0 24px"><a href="${escHtml(link)}" style="display:inline-block;background:#730B2D;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:6px">Crea il tuo accesso</a></p>
<p style="font-size:14px;line-height:1.5;color:#555;margin:0 0 16px">Il link vale ${giorni} giorni e si può usare una volta sola. Se scade, chiedine uno nuovo al direttivo rispondendo a questa email.</p>
<p style="font-size:13px;line-height:1.5;color:#777;margin:0 0 16px">Se il pulsante non funziona, copia questo indirizzo nel browser:<br><span style="word-break:break-all">${escHtml(link)}</span></p>
<p style="font-size:13px;line-height:1.5;color:#777;margin:0">Se non sei socio di Tre Quinti Trekking o non ti aspettavi questa email, ignorala.</p>
</div></body></html>`;
  return { oggetto, testo, html };
}

/** Email di prova dal pannello del direttivo (change email-di-prova): nessun dato di chi la manda. */
export function emailDiProva(quando: Date): Omit<Messaggio, 'a'> {
  const ora = quando.toLocaleString('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'long', timeStyle: 'short' });
  const oggetto = 'Email di prova dal sito Tre Quinti Trekking';
  const righe = [
    'Questa è una email di prova mandata dal pannello del direttivo del sito di Tre Quinti Trekking.',
    `Se la stai leggendo, l'invio delle email funziona. Inviata il ${ora}.`,
    'Non serve rispondere.',
  ];
  const testo = [...righe, '', 'Tre Quinti Trekking'].join('\n');
  const html = `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
${righe.map((r) => `<p style="font-size:16px;line-height:1.5;margin:0 0 16px">${escHtml(r)}</p>`).join('\n')}
<p style="font-size:14px;color:#555;margin:0">Tre Quinti Trekking</p>
</div></body></html>`;
  return { oggetto, testo, html };
}
