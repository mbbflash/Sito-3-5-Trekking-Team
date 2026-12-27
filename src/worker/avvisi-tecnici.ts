// Avvisi tecnici per email (change avvisi-chiavi-in-scadenza, spec gestione-direttivo e piattaforma-sicurezza): chi li
// riceve, l'invio comune a scadenze, errori e riepilogo, e gli avvisi prima che scada una chiave del sito.

import {
  controllaAvvisiTecnici,
  GUIDA_CHIAVI,
  giorniA,
  PRIMO_AVVISO,
  quandoScade,
  SECONDO_AVVISO,
  type AvvisiTecnici,
  type StatoAvvisiTecnici,
} from '../shared/avvisi-tecnici';
import { esc } from '../shared/formatta';
import { dataIt } from '../shared/solleciti';
import { oggiRoma } from '../shared/testo';
import { corpoGrezzo, type App } from './app';
import { funzioneAccesa } from './funzioni';
import { inviatiUltime24h, LIMITE_24H } from './inviti';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { emailConfigurata, inviaEmail, NOME_MITTENTE, RISPONDI_A_PREDEFINITO } from './lib/email';
import { leggiImpostazione, salvaImpostazione } from './lib/impostazioni';
import { errore, json } from './lib/risposte';

const CHIAVE_AVVISI = 'avvisi_tecnici';
/** Segno di un avviso già mandato: `scadenza_avviso:<soglia>|<data>|<nome>`. Una data nuova dà un segno nuovo. */
const SEGNO = 'scadenza_avviso:';
const segno = (soglia: number, k: { nome: string; scade: string }) => `${SEGNO}${soglia}|${k.scade}|${k.nome}`;

const PANNELLO = `${DOMINIO_PRINCIPALE}/area/direttivo/impostazioni`;
const GUIDA = `${GUIDA_CHIAVI}#chiavi-che-scadono`;

async function leggiAvvisiTecnici(db: D1Database): Promise<AvvisiTecnici> {
  const v = await leggiImpostazione(db, CHIAVE_AVVISI);
  const vuoti: AvvisiTecnici = { chiavi: [], destinatari: [], senzaScadenza: [], impostazioniSegrete: [] };
  return { ...vuoti, ...(v ? (JSON.parse(v) as Partial<AvvisiTecnici>) : {}) };
}

/** Finché il pannello non ha indirizzi: EMAIL_RIEPILOGO (separati da virgola) o la casella che riceve le risposte. */
function destinatariDiRiserva(env: Env): string[] {
  const elenco = (env.EMAIL_RIEPILOGO ?? '')
    .split(/[,;\s]+/)
    .map((x) => x.trim())
    .filter((x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));
  if (elenco.length) return elenco.slice(0, 5);
  return [env.EMAIL_RISPONDI_A?.trim() || RISPONDI_A_PREDEFINITO];
}

export async function destinatariAvvisi(env: Env): Promise<string[]> {
  const { destinatari } = await leggiAvvisiTecnici(env.DB);
  return destinatari.length ? destinatari : destinatariDiRiserva(env);
}

/** Dopo il controllo del ruolo direttivo su /api/admin/*. */
export function rotteAvvisiTecnici(app: App): void {
  const stato = (env: Env, d: AvvisiTecnici): StatoAvvisiTecnici => ({
    ...d,
    oggi: oggiRoma(),
    riserva: destinatariDiRiserva(env),
  });

  app.get('/api/admin/avvisi-tecnici', async (c) => json(stato(c.env, await leggiAvvisiTecnici(c.env.DB))));

  app.put('/api/admin/avvisi-tecnici', async (c) => {
    const r = controllaAvvisiTecnici(await corpoGrezzo(c));
    if ('errore' in r) return errore(r.errore);
    const validi = r.dati.chiavi.flatMap((k) => [segno(PRIMO_AVVISO, k), segno(SECONDO_AVVISO, k)]);
    await c.env.DB.batch([
      salvaImpostazione(c.env.DB, CHIAVE_AVVISI, JSON.stringify(r.dati)),
      // segni delle chiavi tolte o rinnovate: ';' è il carattere dopo ':'
      c.env.DB.prepare(
        `DELETE FROM impostazioni WHERE chiave >= 'scadenza_avviso:' AND chiave < 'scadenza_avviso;'
           AND chiave NOT IN (SELECT value FROM json_each(?))`,
      ).bind(JSON.stringify(validi)),
    ]);
    return json(stato(c.env, r.dati));
  });
}

/**
 * Manda la stessa email a tutti i destinatari degli avvisi tecnici, se c'è margine nelle 24 ore. Restituisce quante sono
 * partite. Se la posta è ferma per tutti si ferma alla prima.
 */
export async function spedisci(env: Env, oggetto: string, righe: string[], html: string): Promise<number> {
  if (!emailConfigurata(env)) return 0;
  const destinatari = await destinatariAvvisi(env);
  if ((await inviatiUltime24h(env)) + destinatari.length > LIMITE_24H) return 0;
  let n = 0;
  for (const a of destinatari) {
    const r = await inviaEmail(env, { a, oggetto, testo: righe.join('\n'), html });
    if (r.ok) n++;
    else {
      console.error('Avviso tecnico non partito:', r.codice);
      if (r.riprova) break;
    }
  }
  return n;
}

export const pagina = (titolo: string, corpo: string): string =>
  `<!DOCTYPE html><html lang="it"><body style="margin:0;padding:24px;background:#f6f3ef;font-family:Barlow,Arial,sans-serif;color:#2b2b2b">
<div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:8px;padding:28px;border-top:6px solid #730B2D">
<h1 style="font-size:20px;margin:0 0 16px">${esc(titolo)}</h1>
${corpo}
</div></body></html>`;

export const sezione = (titolo: string, voci: string[]): string =>
  `<h2 style="font-size:16px;margin:20px 0 8px;color:#730B2D">${esc(titolo)}</h2>
<ul style="margin:0;padding-left:20px;font-size:14px;line-height:1.5;overflow-wrap:anywhere">${voci.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>`;

/**
 * Al giro orario, dalle 8 ora italiana: un'email con le chiavi a cui mancano 30 giorni o meno e una quando ne mancano 7 o
 * meno, una volta sola per chiave, data e soglia. "O meno" recupera da solo i giri saltati.
 */
export async function avvisaScadenze(env: Env, adesso = new Date()): Promise<number> {
  const ora = Number(adesso.toLocaleString('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }));
  if (ora < 8) return 0;
  const oggi = oggiRoma(adesso);
  const vicine = new Map(
    (await leggiAvvisiTecnici(env.DB)).chiavi.flatMap((k) => {
      const giorni = giorniA(k.scade, oggi);
      if (giorni > PRIMO_AVVISO) return [];
      return [[segno(giorni <= SECONDO_AVVISO ? SECONDO_AVVISO : PRIMO_AVVISO, k), { ...k, giorni }] as const];
    }),
  );
  if (!vicine.size || !(await funzioneAccesa(env.DB, 'avvisi_scadenze'))) return 0;
  // il segno si mette prima dell'invio con un solo comando, così due giri insieme non mandano due email
  const { results } = await env.DB.prepare(
    `INSERT INTO impostazioni (chiave, valore, aggiornato) SELECT value, '1', datetime('now') FROM json_each(?) WHERE true
     ON CONFLICT(chiave) DO NOTHING RETURNING chiave`,
  )
    .bind(JSON.stringify([...vicine.keys()]))
    .all<{ chiave: string }>();
  const segnati = new Set(results.map((r) => r.chiave));
  const voci = [...vicine]
    .filter(([s]) => segnati.has(s))
    .map(([, k]) => `${k.nome}: ${quandoScade(k.giorni)} (${dataIt(k.scade)})`);
  if (!voci.length) return 0;

  const oggetto = `Chiavi in scadenza del sito ${NOME_MITTENTE}`;
  const intro = 'Queste chiavi vanno rinnovate. Quando una scade, la parte del sito che la usa si ferma.';
  const righe = [
    intro,
    '',
    ...voci.map((v) => `- ${v}`),
    '',
    `Come si rinnovano: ${GUIDA}`,
    `Dopo il rinnovo scrivi la data nuova in Impostazioni, Avvisi tecnici: ${PANNELLO}`,
  ];
  const p = (x: string) => `<p style="font-size:15px;line-height:1.5">${x}</p>`;
  const html = pagina(
    oggetto,
    p(esc(intro)) +
      sezione('Chiavi', voci) +
      p(
        `<a href="${GUIDA}" style="color:#730B2D">Come si rinnovano</a><br>Dopo il rinnovo scrivi la data nuova in <a href="${PANNELLO}" style="color:#730B2D">Impostazioni, Avvisi tecnici</a>.`,
      ),
  );
  let inviate = 0;
  try {
    inviate = await spedisci(env, oggetto, righe, html);
  } finally {
    // non è arrivata a nessuno: si toglie il segno e il giro dopo riprova
    if (!inviate)
      await env.DB.prepare('DELETE FROM impostazioni WHERE chiave IN (SELECT value FROM json_each(?))')
        .bind(JSON.stringify([...segnati]))
        .run();
  }
  return inviate;
}
