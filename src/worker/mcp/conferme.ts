import { LIMITE_24H, inviatiUltime24h } from '../inviti';
import { DOMINIO_PRINCIPALE } from '../lib/dominio';
import { emailConfigurata, inviaEmail } from '../lib/email';
import { impagina } from '../lib/email-layout';
import { STRUMENTI, type Strumento } from './catalogo';
import { chiama, lettore, messaggio, oltreIlTetto, registra, sha256, type Giro } from './esecuzione';
import { ErroreRotta } from './tipi';

// Conferma nel sito delle azioni irreversibili preparate da un assistente (change connettore-mcp-direttivo, spec
// connettore-mcp "Conferma nel sito per le azioni irreversibili", "Validità del link di conferma" e "Avviso al
// direttivo sulle azioni irreversibili"). Lo strumento salva la richiesta (esecuzione.ts, chiediConferma); qui la
// pagina /area/conferma/:codice la legge, la persona conferma o annulla, e l'assistente chiede l'esito.

/** Il codice del link: 22 caratteri base64url (128 bit). */
export const CODICE_CONFERMA = /^[A-Za-z0-9_-]{22}$/;

interface RigaConferma {
  utente_id: number;
  strumento: string;
  parametri: string;
  riepilogo: string;
  stato: 'attesa' | 'eseguita' | 'annullata' | 'errore';
  esito: string | null;
  scade: number;
}

interface Parametri {
  argomenti: Record<string, unknown>;
  client: string;
  oggetto: string;
}

/** Quello che la pagina di conferma mostra: solo alla persona che ha chiesto l'azione. */
export interface VistaConferma {
  titolo: string;
  riepilogo: string;
  client: string;
  scade: number;
}

export type Esito<T> = { ok: true; dati: T } | { ok: false; stato: number; messaggio: string };

const titoloDi = (nome: string) => STRUMENTI.find((x) => x.nome === nome)?.titolo ?? nome;

async function riga(env: Env, codice: string): Promise<RigaConferma | null> {
  if (!CODICE_CONFERMA.test(codice)) return null;
  return env.DB.prepare(
    `SELECT utente_id, strumento, parametri, riepilogo, stato, esito, scade FROM conferme_connettore
     WHERE codice = ? AND tipo = 'sito'`,
  )
    .bind(await sha256(codice))
    .first<RigaConferma>();
}

/** Perché un link non vale più, in parole semplici. */
function nonValePiu(r: RigaConferma, ora: number): string | null {
  if (r.stato === 'eseguita')
    return `Il link non vale più: questa azione è già stata confermata${r.esito ? ` (${r.esito})` : ''}.`;
  if (r.stato === 'errore')
    return `Il link non vale più: questa azione è già stata confermata, ma non è riuscita${r.esito ? `: ${r.esito}` : ''}.`;
  if (r.stato === 'annullata') return 'Il link non vale più: questa azione è stata annullata e non è partito nulla.';
  if (r.scade <= ora)
    return 'Il link non vale più: sono passati più di 10 minuti. Se serve ancora, chiedi all’assistente di prepararla di nuovo.';
  return null;
}

/** Controlli comuni alla lettura e alla decisione: link esistente, della stessa persona, ancora valido. */
async function controlla(env: Env, codice: string, uid: number): Promise<Esito<RigaConferma>> {
  const r = await riga(env, codice);
  if (!r)
    return {
      ok: false,
      stato: 404,
      messaggio: 'Link di conferma non valido. Se serve, chiedi all’assistente di preparare di nuovo l’azione.',
    };
  if (r.utente_id !== uid)
    return {
      ok: false,
      stato: 403,
      messaggio:
        'Questa conferma non è tua: l’ha preparata l’assistente di un altro membro del direttivo e solo quella persona può confermarla.',
    };
  const no = nonValePiu(r, Date.now());
  return no ? { ok: false, stato: 410, messaggio: no } : { ok: true, dati: r };
}

/** GET della pagina di conferma: il riepilogo, solo per chi ha chiesto l'azione e finché il link vale. */
export async function leggiConferma(env: Env, codice: string, uid: number): Promise<Esito<VistaConferma>> {
  const c = await controlla(env, codice, uid);
  if (!c.ok) return c;
  const p = JSON.parse(c.dati.parametri) as Parametri;
  return {
    ok: true,
    dati: { titolo: titoloDi(c.dati.strumento), riepilogo: c.dati.riepilogo, client: p.client, scade: c.dati.scade },
  };
}

export interface Decisione {
  messaggio: string;
  /** rotta da richiamare finché ci sono email in coda (comunicazioni) */
  continua?: string;
}

/**
 * "Conferma" o "Annulla" nella pagina del sito, con la sessione della persona (`g.chi.uid`). Il codice si segna usato
 * nella stessa istruzione che lo controlla, poi l'azione parte con i parametri salvati dallo strumento.
 */
export async function decidiConferma(
  g: Giro,
  codice: string,
  azione: 'conferma' | 'annulla',
): Promise<Esito<Decisione>> {
  const { env } = g;
  const c = await controlla(env, codice, g.chi.uid);
  if (!c.ok) return c;
  const p = JSON.parse(c.dati.parametri) as Parametri;
  const s = STRUMENTI.find((x) => x.nome === c.dati.strumento);
  if (!s?.richiesta) return { ok: false, stato: 400, messaggio: 'Questa azione non si fa più dal connettore.' };
  // nel registro l'azione resta dell'assistente che l'ha preparata, con il suo nome
  const chi = { uid: g.chi.uid, client: p.client };
  const hash = await sha256(codice);
  const prendi = (stato: string) =>
    env.DB.prepare(
      `UPDATE conferme_connettore SET stato = ? WHERE codice = ? AND tipo = 'sito' AND utente_id = ?
         AND stato = 'attesa' AND scade > ? RETURNING codice`,
    )
      .bind(stato, hash, g.chi.uid, Date.now())
      .first();
  const giaUsato: Esito<Decisione> = {
    ok: false,
    stato: 410,
    messaggio: 'Il link non vale più: è appena stato usato o è scaduto.',
  };

  if (azione === 'annulla') {
    if (!(await prendi('annullata'))) return giaUsato;
    await registra(env, chi, s, p.argomenti, 'annullata nel sito', null);
    return { ok: true, dati: { messaggio: 'Annullata: non è partito nulla.' } };
  }

  // i tetti si ricontrollano qui: due invii preparati insieme non partono entrambi in 10 minuti
  const no = await oltreIlTetto(env, chi, s);
  if (no) return { ok: false, stato: 429, messaggio: no };
  if (!(await prendi('eseguita'))) return giaUsato;

  let stato: number;
  let dati: unknown;
  try {
    const r = await chiama(g, await s.richiesta(p.argomenti, lettore(g)));
    ({ stato, dati } = r);
  } catch (e) {
    if (!(e instanceof ErroreRotta)) throw e;
    stato = e.stato;
    dati = { errore: e.message };
  }
  const ok = stato < 400;
  const esito = ok ? fatto(dati) : messaggio(dati, stato);
  await env.DB.prepare('UPDATE conferme_connettore SET stato = ?, esito = ? WHERE codice = ?')
    .bind(ok ? 'eseguita' : 'errore', esito.slice(0, 300), hash)
    .run();
  await registra(env, chi, s, p.argomenti, ok ? 'ok' : 'errore', stato);
  if (!ok) return { ok: false, stato, messaggio: `Non riuscita: ${esito}` };
  g.ctx.waitUntil(
    avvisaDirettivo(env, g.chi.uid, s, p).catch((e: unknown) =>
      console.error('Avviso al direttivo non inviato', e instanceof Error ? e.message : 'errore sconosciuto'),
    ),
  );
  return { ok: true, dati: { messaggio: esito, ...(s.continua ? { continua: s.continua(p.argomenti) } : {}) } };
}

/** Esito breve dalla risposta della rotta del pannello. */
function fatto(dati: unknown): string {
  const d = (dati ?? {}) as Record<string, unknown>;
  const n = (k: string) => (typeof d[k] === 'number' ? d[k] : null);
  const email = (x: number) => `${x} email`;
  if (n('destinatari') !== null) return `Fatto: ${email(n('destinatari') ?? 0)} in partenza.`;
  if (n('in_coda') !== null) return `Fatto: ${email(n('in_coda') ?? 0)} in coda.`;
  if (n('avvisati')) return `Fatto: ${email(n('avvisati') ?? 0)} di avviso in partenza.`;
  if (d.stato === 'inviato') return 'Fatto: email inviata.';
  if (d.stato === 'in_coda') return 'Fatto: email in coda, parte a breve.';
  if (d.stato === 'errore') return 'Fatto, ma l’email non è partita: riprova dal pannello.';
  return 'Fatto.';
}

/** Ora italiana, per le persone. */
const oraIt = (ms: number) =>
  new Date(ms).toLocaleString('it-IT', {
    timeZone: 'Europe/Rome',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Email breve agli altri del direttivo dopo una conferma riuscita: chi, quale azione, su cosa, quando. Mai contatti né
 * testi delle comunicazioni. Parte solo se c'è posto per tutti nel limite giornaliero delle email.
 */
export async function avvisaDirettivo(env: Env, uid: number, s: Strumento, p: Parametri): Promise<number> {
  if (!emailConfigurata(env)) return 0;
  const io = await env.DB.prepare('SELECT nome, cognome FROM utenti WHERE id = ?')
    .bind(uid)
    .first<{ nome: string; cognome: string }>();
  const { results: altri } = await env.DB.prepare(
    `SELECT email, nome FROM utenti WHERE ruolo = 'direttivo' AND attivo = 1 AND id != ? AND COALESCE(email, '') <> ''`,
  )
    .bind(uid)
    .all<{ email: string; nome: string | null }>();
  if (!altri.length || altri.length > LIMITE_24H - (await inviatiUltime24h(env))) return 0;
  let inviate = 0;
  for (const d of altri) {
    const r = await inviaEmail(env, {
      a: d.email,
      ...emailAvviso(d.nome ?? '', `${io?.nome ?? ''} ${io?.cognome ?? ''}`.trim(), s, p, Date.now()),
    });
    if (r.ok) inviate++;
    else if (r.riprova) break;
  }
  return inviate;
}

export function emailAvviso(
  destinatario: string,
  chi: string,
  s: Pick<Strumento, 'titolo'>,
  p: Pick<Parametri, 'client' | 'oggetto'>,
  quando: number,
): { oggetto: string; testo: string; html: string } {
  const primo = destinatario.trim().split(/\s+/)[0] ?? '';
  const corpo = impagina({
    saluto: primo ? `Ciao ${primo},` : 'Ciao,',
    etichetta: { testo: 'Connettore per assistenti AI', tono: 'info' },
    paragrafi: [
      `${chi || 'Un membro del direttivo'} ha confermato nel sito un’azione preparata dal suo assistente (${p.client}).`,
    ],
    dati: [
      ['Azione', s.titolo],
      ...(p.oggetto ? ([['Su', p.oggetto]] as [string, string][]) : []),
      ['Quando', oraIt(quando)],
    ],
    dopo: [
      'Ti scriviamo per ogni azione irreversibile fatta tramite un assistente AI. Non serve fare nulla: il registro del connettore è nel pannello del direttivo, in Impostazioni.',
    ],
    pulsanti: [{ testo: 'Apri il registro', url: `${DOMINIO_PRINCIPALE}/area/direttivo/impostazioni` }],
  });
  return { oggetto: `Connettore AI: ${s.titolo}`, ...corpo };
}

/** Lo stato di una richiesta di conferma per l'assistente (strumento esito_conferma). */
export async function esitoConferma(env: Env, uid: number, link: string | undefined): Promise<string> {
  const codice = link?.trim().split('/').pop() ?? '';
  const r = await (
    codice
      ? env.DB.prepare(
          `SELECT utente_id, strumento, parametri, riepilogo, stato, esito, scade FROM conferme_connettore
           WHERE codice = ? AND tipo = 'sito' AND utente_id = ?`,
        ).bind(CODICE_CONFERMA.test(codice) ? await sha256(codice) : '', uid)
      : env.DB.prepare(
          `SELECT utente_id, strumento, parametri, riepilogo, stato, esito, scade FROM conferme_connettore
           WHERE tipo = 'sito' AND utente_id = ? ORDER BY scade DESC LIMIT 1`,
        ).bind(uid)
  ).first<RigaConferma>();
  if (!r) return 'Nessuna richiesta di conferma trovata per questo link tra le tue degli ultimi giorni.';
  const t = `"${titoloDi(r.strumento)}": `;
  if (r.stato === 'eseguita') return t + `confermata nel sito ed eseguita. ${r.esito ?? ''}`.trim();
  if (r.stato === 'errore') return t + `confermata nel sito ma non riuscita: ${r.esito ?? 'errore'}.`;
  if (r.stato === 'annullata') return t + 'annullata dalla persona nel sito, non è partito nulla.';
  if (r.scade <= Date.now()) return t + 'scaduta senza conferma, non è partito nulla.';
  return t + `in attesa: la persona non ha ancora confermato. Il link vale fino alle ${oraIt(r.scade).slice(-5)}.`;
}
