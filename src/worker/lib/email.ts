// Invio delle email con Resend (change email-primo-accesso): una chiamata HTTPS, nessuna dipendenza.
// Il servizio email di Cloudflare scrive a indirizzi qualsiasi solo con il piano a pagamento, quindi non si usa.

export const RESEND_URL = 'https://api.resend.com/emails';
export const MITTENTE_PREDEFINITO = 'Tre Quinti Trekking <noreply@trequintitrekking.it>';
/** Casella dell'associazione che riceve le risposte dei soci (non un indirizzo personale). */
export const RISPONDI_A_PREDEFINITO = 'trequintitrekking@gmail.com';

export const emailConfigurata = (env: Env): boolean => !!env.RESEND_API_KEY;

export interface Messaggio {
  a: string;
  oggetto: string;
  testo: string;
  html: string;
  /** Resend non spedisce due volte la stessa email se la richiesta si ripete con la stessa chiave. */
  idempotenza: string;
}

/** ok, oppure un codice tecnico da salvare (mai indirizzi o nomi); `riprova` per i limiti di frequenza. */
export type EsitoInvio = { ok: true } | { ok: false; codice: string; riprova: boolean };

export async function inviaEmail(env: Env, m: Messaggio): Promise<EsitoInvio> {
  if (!env.RESEND_API_KEY) return { ok: false, codice: 'non-configurato', riprova: false };
  let r: Response;
  try {
    r = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        'content-type': 'application/json',
        'idempotency-key': m.idempotenza,
      },
      body: JSON.stringify({
        from: env.EMAIL_MITTENTE || MITTENTE_PREDEFINITO,
        to: [m.a],
        reply_to: env.EMAIL_RISPONDI_A || RISPONDI_A_PREDEFINITO,
        subject: m.oggetto,
        text: m.testo,
        html: m.html,
      }),
    });
  } catch {
    return { ok: false, codice: 'rete', riprova: true };
  }
  if (r.ok) return { ok: true };
  return { ok: false, codice: `http-${r.status}`, riprova: r.status === 429 || r.status >= 500 };
}

const escHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] ?? ch);

/** Testo dell'email di primo accesso: solo il nome del socio, il link e la scadenza. */
export function emailPrimoAccesso(nome: string, link: string, giorni: number): Omit<Messaggio, 'a' | 'idempotenza'> {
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
