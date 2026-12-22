// Richiesta di adesione all'associazione (change modulo-iscrizione-integrato).
// Stesse domande del modulo Google "Modulo Iscrizione Tre Quinti Trekking APS"; la richiesta viene salvata nel
// database e copiata nel foglio Google delle iscrizioni.
import { Hono } from 'hono';
import { direttivo, emailValida, errore, stessaOrigine, testo } from './comuni';
import { frenoR2 } from './consumi';
import { FUNZIONE_CONFERME, accodaConferma } from './conferme';
import { funzioneAccesa } from './funzioni';
import { emailConfigurata } from './lib/email';
import { copiaRichiesta } from './foglio';
import type { AppEnv } from './index';
import { chiaviVerifica, cookieVia, verifica } from './lib/firma';
import { CorpoTroppoGrande, leggiJson, leggiModulo } from './lib/corpo';
import { FINESTRA_MASSIMA, contaInvio, indirizzoDi, leggiCookie, reteDi } from './lib/sessione';
import { CAMPO_TURNSTILE, ERRORE_TURNSTILE, passaTurnstile } from './lib/turnstile';
import { COOKIE_ADESIONE, type DatiAdesione } from './rotte/google';
import { leggiRicevuta, rispostaRicevuta, salvaRicevuta } from './lib/ricevute';
import { impostazioniPagamenti, modoPagamento, pulisciRinnovi } from './rinnovi';
import { ERRORE_RICEVUTA } from '../shared/ricevute';
import { collegaRichiesta } from './amici';
import { codiceFiscaleValido } from '../shared/codice-fiscale';
import { corpoZ } from '../shared/schemi';
import { casella, nomeValido } from '../shared/testo';

export const PAGAMENTO = {
  intestatario: 'Tre Quinti Trekking APS',
  iban: 'IT28D0503470110000000001860',
  emailRicevute: 'trequintitrekking@gmail.com',
};

/** Mesi dopo i quali, a richiesta decisa, i dati anagrafici e la ricevuta vengono tolti dal sito. */
export const MESI_CONSERVAZIONE = 12;

/** Richieste di adesione accettate in un'ora dallo stesso indirizzo IP (change moduli-anti-robot). */
export const INVII_ADESIONE_ORA = 10;

export { codiceFiscaleValido } from '../shared/codice-fiscale';

const oggiRoma = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

/** Età compiuta alla data di oggi (ora italiana), da una data AAAA-MM-GG. */
export function eta(nascita: string, oggi = oggiRoma()): number {
  const [a, m, g] = nascita.split('-').map(Number) as [number, number, number];
  const [oa, om, og] = oggi.split('-').map(Number) as [number, number, number];
  return oa - a - (om < m || (om === m && og < g) ? 1 : 0);
}

function dataValida(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T12:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= '1900-01-01';
}

type Campi = Record<string, unknown>;
const vero = (v: unknown) => v === true || v === 'true' || v === 'on' || v === '1' || v === 1;

interface Controllo {
  dati?: Record<string, string | number>;
  errore?: string;
  campo?: string;
}

/** Controlla le risposte al modulo; restituisce i dati puliti oppure il primo errore con il campo da correggere. */
export function controllaRichiesta(b: Campi): Controllo {
  const t = (k: string, max = 120) => testo(b[k], max);
  const email = t('email', 200).toLowerCase();
  const tessera = t('tessera', 20);
  const nome = t('nome', 80);
  const cognome = t('cognome', 80);
  const luogo = t('luogo_nascita', 80);
  const nascita = t('data_nascita', 10);
  const indirizzo = t('indirizzo', 150);
  const cap = t('cap', 10);
  const comune = t('comune', 80);
  const provincia = t('provincia', 5).toUpperCase();
  const cf = t('codice_fiscale', 20).toUpperCase().replace(/\s+/g, '');
  const telefono = t('telefono', 30);
  const scelta = (k: string) => (b[k] === 'si' ? 1 : b[k] === 'no' ? 0 : null);

  if (!emailValida(email)) return { errore: 'Scrivi un indirizzo email valido.', campo: 'email' };
  if (!['partecipante', 'sostenitore'].includes(tessera))
    return { errore: 'Scegli il tipo di tessera.', campo: 'tessera' };
  if (!vero(b.maggiorenne))
    return {
      errore: 'Conferma di essere maggiorenne. Se sei minorenne scrivici a ' + PAGAMENTO.emailRicevute + '.',
      campo: 'maggiorenne',
    };
  if (!nome) return { errore: 'Scrivi il nome.', campo: 'nome' };
  if (!cognome) return { errore: 'Scrivi il cognome.', campo: 'cognome' };
  for (const [campo, v] of [
    ['nome', nome],
    ['cognome', cognome],
  ] as const)
    if (!nomeValido(v)) return { errore: `Nel ${campo} usa solo lettere, spazi, apostrofi, punti e trattini.`, campo };
  if (!luogo) return { errore: 'Scrivi la città di nascita.', campo: 'luogo_nascita' };
  if (!dataValida(nascita)) return { errore: 'Scrivi una data di nascita valida.', campo: 'data_nascita' };
  if (eta(nascita) < 18)
    return {
      errore: "Per i minorenni l'iscrizione segue una procedura diversa: scrivici a " + PAGAMENTO.emailRicevute + '.',
      campo: 'data_nascita',
    };
  if (!indirizzo) return { errore: "Scrivi l'indirizzo di residenza.", campo: 'indirizzo' };
  if (!/^\d{5}$/.test(cap)) return { errore: 'Il CAP deve avere 5 cifre.', campo: 'cap' };
  if (!comune) return { errore: 'Scrivi il comune di residenza.', campo: 'comune' };
  if (!/^[A-Z]{2}$/.test(provincia))
    return { errore: 'Scrivi la sigla della provincia (2 lettere, es. LU).', campo: 'provincia' };
  if (!codiceFiscaleValido(cf))
    return { errore: 'Il codice fiscale non è valido: controlla le 16 lettere e cifre.', campo: 'codice_fiscale' };
  if (!/^\+?[\d\s]{6,20}$/.test(telefono)) return { errore: 'Scrivi un numero di telefono valido.', campo: 'telefono' };
  if (!vero(b.accetta_condizioni))
    return {
      errore: 'Per iscriverti devi accettare statuto, regolamento e trattamento dei dati.',
      campo: 'accetta_condizioni',
    };
  const foto = scelta('foto_riprese');
  const pubbl = scelta('pubblicazione');
  if (foto === null) return { errore: 'Indica se autorizzi foto e riprese.', campo: 'foto_riprese' };
  if (pubbl === null)
    return { errore: 'Indica se autorizzi la pubblicazione su sito e social.', campo: 'pubblicazione' };
  if (!vero(b.bonifico_confermato))
    return { errore: 'Conferma il pagamento della quota.', campo: 'bonifico_confermato' };

  return {
    dati: {
      email,
      tessera,
      nome,
      cognome,
      luogo_nascita: luogo,
      data_nascita: nascita,
      indirizzo,
      cap,
      comune,
      provincia,
      codice_fiscale: cf,
      telefono: telefono.replace(/\s+/g, ''),
      foto_riprese: foto,
      pubblicazione: pubbl,
    },
  };
}

/**
 * Pulizia dei dati scaduti (change privacy-e-statuto, spec privacy e adesione-soci), una volta al giorno dal cron
 * e prima dell'elenco delle richieste del direttivo. Il periodo si cambia solo in MESI_CONSERVAZIONE.
 * - iscrizioni degli ospiti a uscite di più di MESI_CONSERVAZIONE mesi fa: cancellate (quelle dei soci restano);
 * - richieste rifiutate da più di MESI_CONSERVAZIONE mesi: cancellate, ricevuta in R2 compresa;
 * - richieste approvate da più di MESI_CONSERVAZIONE mesi e già copiate nel foglio Google: tolti dati anagrafici,
 *   telefono e ricevuta; restano nome, cognome, email, tessera e date. Se il foglio non è "ok" non si toccano.
 */
export async function pulisciDatiScaduti(
  env: Env,
): Promise<{ ospiti: number; rifiutate: number; svuotate: number; tentativi: number; rinnovi: number }> {
  const limite = `-${MESI_CONSERVAZIONE} months`;
  const ospiti = await env.DB.prepare(
    `DELETE FROM iscrizioni WHERE utente_id IS NULL
     AND evento_id IN (SELECT id FROM eventi WHERE data < date('now', ?))`,
  )
    .bind(limite)
    .run();

  const rifiutate = await env.DB.prepare(
    `SELECT id, ricevuta FROM richieste WHERE stato = 'rifiutata' AND deciso IS NOT NULL AND deciso < datetime('now', ?)`,
  )
    .bind(limite)
    .all<{ id: number; ricevuta: string | null }>();
  for (const r of rifiutate.results) {
    if (r.ricevuta) await env.FOTO.delete(r.ricevuta);
    await env.DB.prepare('DELETE FROM richieste WHERE id = ?').bind(r.id).run();
  }

  const approvate = await env.DB.prepare(
    `SELECT id, ricevuta FROM richieste WHERE stato = 'approvata' AND foglio_stato = 'ok'
     AND deciso IS NOT NULL AND deciso < datetime('now', ?)
     AND (luogo_nascita IS NOT NULL OR data_nascita IS NOT NULL OR indirizzo IS NOT NULL OR cap IS NOT NULL
          OR comune IS NOT NULL OR provincia IS NOT NULL OR codice_fiscale IS NOT NULL OR telefono IS NOT NULL
          OR ricevuta IS NOT NULL)`,
  )
    .bind(limite)
    .all<{ id: number; ricevuta: string | null }>();
  for (const r of approvate.results) {
    if (r.ricevuta) await env.FOTO.delete(r.ricevuta);
    await env.DB.prepare(
      `UPDATE richieste SET luogo_nascita = NULL, data_nascita = NULL, indirizzo = NULL, cap = NULL, comune = NULL,
       provincia = NULL, codice_fiscale = NULL, telefono = NULL, ricevuta = NULL WHERE id = ?`,
    )
      .bind(r.id)
      .run();
  }
  // contatori del limite tentativi fermi da più della finestra più lunga, un'ora (change rinforzi-sicurezza e
  // moduli-anti-robot): quelli del login durano 15 minuti, quelli dei moduli pubblici un'ora
  const tentativi = await env.DB.prepare('DELETE FROM tentativi_login WHERE dal < ?')
    .bind(Date.now() - FINESTRA_MASSIMA)
    .run();
  // ricevute di rinnovo decise da più di MESI_CONSERVAZIONE mesi (change rinnovo-con-ricevuta)
  const { rinnovi } = await pulisciRinnovi(env);
  return {
    rinnovi,
    tentativi: tentativi.meta.changes ?? 0,
    ospiti: ospiti.meta.changes ?? 0,
    rifiutate: rifiutate.results.length,
    svuotate: approvate.results.length,
  };
}

export const iscrizione = new Hono<AppEnv>();

iscrizione.post('/api/richiesta', async (c) => {
  if (!stessaOrigine(c)) return errore(c, 'Origine non valida', 403);
  // al massimo 10 richieste all'ora dalla stessa rete, contate prima di leggere il modulo (change moduli-anti-robot e
  // limiti-moduli-pubblici)
  if (!(await contaInvio(c.env, 'adesione|' + reteDi(c.req.raw), INVII_ADESIONE_ORA)))
    return errore(c, "Troppi invii da questa rete. Riprova tra un'ora.", 429);
  const tipo = c.req.header('content-type') ?? '';
  let b: Campi = {};
  let file: File | null = null;
  try {
    if (tipo.startsWith('multipart/form-data')) {
      const fd = await leggiModulo(c.req.raw);
      for (const [k, v] of fd.entries()) {
        if (typeof v === 'string') b[k] = v;
        else if (k === 'ricevuta' && v.size > 0) file = v;
      }
    } else b = corpoZ.parse(await leggiJson(c.req.raw));
  } catch (e) {
    if (e instanceof CorpoTroppoGrande) throw e;
    return errore(c, 'Richiesta non leggibile.');
  }
  if (testo(b.sito)) return c.json({ ok: true }); // campo trappola anti-spam

  const ctl = controllaRichiesta(b);
  if (!ctl.dati) return errore(c, ctl.errore ?? 'Dati non validi.', 400, ctl.campo);
  const d = ctl.dati;
  // richiesta avviata con "Continua con Google" (change accesso-google). L'account Google si collega solo se il modulo
  // dichiara di averlo mostrato e se l'email è quella verificata da Google: su un dispositivo condiviso il cookie può
  // essere di un'altra persona (change limiti-moduli-pubblici)
  const chiavi = chiaviVerifica(c.env);
  const google =
    vero(b.con_google) && chiavi.length
      ? await verifica<DatiAdesione>(chiavi, 'adesione', leggiCookie(c.req.raw, COOKIE_ADESIONE))
      : null;
  if (google?.email && google.email.toLowerCase() !== d.email)
    return errore(
      c,
      'L\'email non è quella dell\'account Google scelto. Ricarica la pagina e ricomincia, oppure usa "Non sono io" e compila a mano.',
      400,
      'email',
    );
  const conGoogle = google?.email ? google : null;
  // tipo, dimensione e primi byte del file (change rinnovo-con-ricevuta, spec piattaforma-sicurezza)
  const contenuto = file ? await leggiRicevuta(file) : null;
  if (file && !contenuto) return errore(c, ERRORE_RICEVUTA, 400, 'ricevuta');
  // Turnstile dopo il controllo dei campi, così un errore di battitura non consuma il token (change moduli-anti-robot)
  if (!(await passaTurnstile(c.env, b[CAMPO_TURNSTILE], indirizzoDi(c.req.raw))))
    return errore(c, ERRORE_TURNSTILE, 403);

  // freno su R2 (change controllo-consumi): oltre il 90% della quota gratuita la ricevuta non viene salvata e
  // con ricevuta_caricata: false il modulo chiede di mandarla per email
  if (file && (await frenoR2(c.env, c.req.url))) file = null;
  // PayPal solo se il direttivo l'ha acceso (change rinnovo-con-ricevuta)
  const pagamento = modoPagamento(b.pagamento, await impostazioniPagamenti(c.env.DB));

  const causale = `${d.tessera === 'sostenitore' ? 'Sostenitore' : 'Partecipante'} - ${d.nome} ${d.cognome}`;
  const risposta = { ok: true, causale, ...PAGAMENTO, ricevuta_caricata: !!file };

  // qualunque cosa ci sia già con questa email, la risposta è la stessa di una domanda nuova: chi scrive non ha provato
  // di essere il titolare. La prima domanda non si tocca mai e il direttivo vede "email ripetuta"
  // (change limiti-moduli-pubblici)
  if (leggiCookie(c.req.raw, COOKIE_ADESIONE)) c.header('set-cookie', cookieVia(COOKIE_ADESIONE));
  const conferma = emailConfigurata(c.env) && (await funzioneAccesa(c.env.DB, FUNZIONE_CONFERME));
  const esito = { ...risposta, ...(conferma ? { email: true } : {}) };
  // stesso modulo mandato due volte, senza una ricevuta da aggiungere: la domanda c'è già
  const uguale = await c.env.DB.prepare(
    `SELECT 1 FROM richieste WHERE email = ? AND nome = ? AND cognome = ? AND codice_fiscale = ? AND data_nascita = ?
       AND telefono = ? AND tessera = ? AND stato = 'nuova'`,
  )
    .bind(d.email, d.nome, d.cognome, d.codice_fiscale, d.data_nascita, d.telefono, d.tessera)
    .first();
  if (uguale && !file) return c.json(esito);
  // una sola email al giorno alla stessa casella, anche con dati diversi o con l'indirizzo scritto in un altro modo
  const { results: diOggi } = await c.env.DB.prepare(
    "SELECT email FROM richieste WHERE creato > datetime('now', '-1 day')",
  ).all<{ email: string }>();
  const stessa = casella(String(d.email));
  const giaScritto = diOggi.some((r) => casella(r.email) === stessa);

  const chiaveRicevuta = file && contenuto ? await salvaRicevuta(c.env.FOTO, 'ricevute/', file.type, contenuto) : null;
  const ins = await c.env.DB.prepare(
    `INSERT INTO richieste (nome, cognome, email, telefono, tessera, privacy, maggiorenne, luogo_nascita, data_nascita,
      indirizzo, cap, comune, provincia, codice_fiscale, accetta_condizioni, foto_riprese, pubblicazione,
      bonifico_confermato, ricevuta, google_sub, google_email) VALUES (?,?,?,?,?,1,1,?,?,?,?,?,?,?,1,?,?,1,?,?,?)`,
  )
    .bind(
      d.nome,
      d.cognome,
      d.email,
      d.telefono,
      d.tessera,
      d.luogo_nascita,
      d.data_nascita,
      d.indirizzo,
      d.cap,
      d.comune,
      d.provincia,
      d.codice_fiscale,
      d.foto_riprese,
      d.pubblicazione,
      chiaveRicevuta,
      conGoogle?.sub ?? null,
      conGoogle?.email ?? null,
    )
    .run();
  // la colonna arriva con la migrazione 0014: si scrive solo per PayPal, così il bonifico funziona anche prima
  if (pagamento === 'paypal')
    await c.env.DB.prepare('UPDATE richieste SET pagamento = ? WHERE id = ?')
      .bind(pagamento, ins.meta.last_row_id)
      .run();
  // domanda arrivata dal link "Porta un amico", o da un ospite portato da un socio (change area-soci-nuove-funzioni)
  await collegaRichiesta(c.env.DB, Number(ins.meta.last_row_id), String(d.email), b.amico);
  // email di ricevuta con i dati del bonifico (change email-conferme-iscrizioni); parte dopo la risposta
  if (!giaScritto)
    await accodaConferma(c.env, String(d.email), {
      tipo: 'adesione',
      dati: {
        nome: String(d.nome),
        tessera: d.tessera as 'partecipante' | 'sostenitore',
        causale,
        ricevuta: !!chiaveRicevuta,
      },
    });
  // La copia nel foglio non blocca la conferma: se fallisce, la richiesta resta "da copiare".
  await copiaRichiesta(c.env, Number(ins.meta.last_row_id));
  return c.json(esito);
});

// Nuovo tentativo di copia nel foglio, dal pannello del direttivo.
iscrizione.post('/api/admin/richieste/:id/foglio', async (c) => {
  if (!stessaOrigine(c)) return errore(c, 'Origine non valida', 403);
  if (!(await direttivo(c))) return errore(c, 'Riservato al direttivo.', 403);
  const r = await copiaRichiesta(c.env, Number(c.req.param('id')));
  if (!r.ok && r.errore === 'richiesta non trovata') return errore(c, 'Richiesta non trovata.', 404);
  return c.json(r);
});

// Ricevuta del bonifico: solo per il direttivo, mai con un indirizzo pubblico.
iscrizione.get('/api/admin/richieste/:id/ricevuta', async (c) => {
  if (!(await direttivo(c))) return errore(c, 'Riservato al direttivo.', 403);
  const r = await c.env.DB.prepare('SELECT ricevuta FROM richieste WHERE id = ?')
    .bind(Number(c.req.param('id')))
    .first<{ ricevuta: string | null }>();
  if (!r?.ricevuta) return errore(c, 'Nessuna ricevuta.', 404);
  return (await rispostaRicevuta(c.env.FOTO, r.ricevuta)) ?? errore(c, 'Ricevuta non trovata.', 404);
});

// Elenco richieste (rotta storica): prima toglie i dati scaduti, poi passa al Worker storico.
iscrizione.get('/api/admin/richieste', async (c, next) => {
  if (await direttivo(c)) await pulisciDatiScaduti(c.env);
  await next();
});
