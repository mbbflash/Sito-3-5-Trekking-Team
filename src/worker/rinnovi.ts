// Rinnovo della tessera con la ricevuta caricata dal socio e pagamento con PayPal (change rinnovo-con-ricevuta,
// spec area-soci, gestione-direttivo, privacy e piattaforma-sicurezza).
// La ricevuta sta nel bucket privato (ricevute/rinnovi/...) e la apre solo il direttivo; la scadenza nel Libro Soci
// la aggiorna il direttivo a mano, il sito non la scrive.
import { CorpoTroppoGrande, leggiModulo } from './lib/corpo';
import { MESI_CONSERVAZIONE } from './iscrizione';
import { frenoR2 } from './consumi';
import { leggiRicevuta, rispostaRicevuta, salvaRicevuta } from './lib/ricevute';
import { errore, json } from './lib/risposte';
import { voceRegistro } from './registro';
import { idDa, type App } from './app';
import { leggiFunzioni } from './funzioni';
import {
  ERRORE_RICEVUTA,
  nomePaypal,
  type MioRinnovo,
  type ModoPagamento,
  type RinnovoDirettivo,
  type StatoRinnovo,
} from '../shared/ricevute';
import type { Tessera } from '../shared/tipi';

const ID = ':id{[0-9]+}';
const PREFISSO = 'ricevute/rinnovi/';
/** Giorni per cui i rinnovi già decisi restano nell'elenco del direttivo. */
const GIORNI_DECISI = 60;

/** Nome paypal.me nella tabella impostazioni; gli interruttori stanno nel registro delle funzioni. */
export const CHIAVE_PAYPAL_NOME = 'paypal_nome';

export interface ImpostazioniPagamenti {
  /** funzione "rinnovo" (accesa salvo diversa scelta del direttivo) */
  rinnovo: boolean;
  /** funzione "paypal" (spenta salvo diversa scelta del direttivo) */
  paypalAttivo: boolean;
  /** nome paypal.me salvato, anche con PayPal spento */
  paypalNome: string | null;
  /** nome da usare nelle pagine: solo con PayPal acceso e un nome valido */
  paypal: string | null;
}

/** Interruttori del rinnovo e di PayPal (change funzioni-attivabili) e nome paypal.me. */
export async function impostazioniPagamenti(db: D1Database): Promise<ImpostazioniPagamenti> {
  const [funzioni, riga] = await Promise.all([
    leggiFunzioni(db),
    db.prepare('SELECT valore FROM impostazioni WHERE chiave = ?').bind(CHIAVE_PAYPAL_NOME).first<{ valore: string }>(),
  ]);
  const paypalNome = nomePaypal(riga?.valore ?? '');
  return {
    rinnovo: funzioni.rinnovo,
    paypalAttivo: funzioni.paypal,
    paypalNome,
    paypal: funzioni.paypal ? paypalNome : null,
  };
}

/** Modo di pagamento accettato: PayPal solo se attivo, altrimenti bonifico. */
export const modoPagamento = (scelta: unknown, imp: ImpostazioniPagamenti): ModoPagamento =>
  scelta === 'paypal' && imp.paypal ? 'paypal' : 'bonifico';

/**
 * Pulizia giornaliera (spec privacy "Conservazione delle ricevute di rinnovo"): rinnovi decisi da più di 12 mesi e
 * mai decisi inviati da più di 12 mesi, con il file in R2. Prima della migrazione la tabella non c'è: nessun errore.
 */
export async function pulisciRinnovi(env: Env): Promise<{ rinnovi: number }> {
  const limite = `-${MESI_CONSERVAZIONE} months`;
  try {
    const { results } = await env.DB.prepare(
      `SELECT id, ricevuta FROM rinnovi
       WHERE (deciso IS NOT NULL AND deciso < datetime('now', ?)) OR (deciso IS NULL AND creato < datetime('now', ?))`,
    )
      .bind(limite, limite)
      .all<{ id: number; ricevuta: string | null }>();
    for (const r of results) {
      if (r.ricevuta) await env.FOTO.delete(r.ricevuta);
      await env.DB.prepare('DELETE FROM rinnovi WHERE id = ?').bind(r.id).run();
    }
    return { rinnovi: results.length };
  } catch {
    return { rinnovi: 0 };
  }
}

/** Rinnovi del socio per "Scarica i miei dati": niente chiave del file, solo sì/no. */
export async function rinnoviDelSocio(db: D1Database, utenteId: number): Promise<Record<string, unknown>[]> {
  try {
    const { results } = await db
      .prepare(
        `SELECT creato, tessera, pagamento, stato, deciso,
                CASE WHEN ricevuta IS NULL THEN 0 ELSE 1 END AS ricevuta_caricata
         FROM rinnovi WHERE utente_id = ? ORDER BY creato`,
      )
      .bind(utenteId)
      .all<Record<string, unknown>>();
    return results.map((r) => ({ ...r, ricevuta_caricata: r.ricevuta_caricata === 1 }));
  } catch {
    return [];
  }
}

async function ultimoRinnovo(db: D1Database, utenteId: number): Promise<MioRinnovo | null> {
  const r = await db
    .prepare(
      `SELECT creato, tessera, pagamento, stato, CASE WHEN ricevuta IS NULL THEN 0 ELSE 1 END AS ricevuta
       FROM rinnovi WHERE utente_id = ? ORDER BY creato DESC, id DESC LIMIT 1`,
    )
    .bind(utenteId)
    .first<{ creato: string; tessera: Tessera; pagamento: ModoPagamento; stato: StatoRinnovo; ricevuta: number }>();
  if (!r) return null;
  return {
    creato: r.creato,
    tessera: r.tessera,
    pagamento: r.pagamento,
    stato: r.stato,
    ricevuta_caricata: r.ricevuta === 1,
  };
}

/** Rotte del socio collegato: da registrare dopo il login obbligatorio e prima del blocco del direttivo. */
export function rotteRinnoviSoci(app: App): void {
  app.get('/api/rinnovo', async (c) => {
    // prima della migrazione (anteprima di una PR) la tabella non c'è: il Profilo mostra il modulo vuoto
    const rinnovo = await ultimoRinnovo(c.env.DB, c.var.io.id).catch(() => null);
    return json({ rinnovo });
  });

  app.post('/api/rinnovo', async (c) => {
    const io = c.var.io;
    const imp = await impostazioniPagamenti(c.env.DB);
    if (!imp.rinnovo) return errore('Il rinnovo dal sito è sospeso: scrivi al direttivo.', 403);
    const u = await c.env.DB.prepare('SELECT socio FROM utenti WHERE id = ?').bind(io.id).first<{ socio: number }>();
    if (!u?.socio) return errore('Il rinnovo della tessera è riservato ai soci.', 403);

    let fd: FormData;
    try {
      fd = await leggiModulo(c.req.raw);
    } catch (e) {
      if (e instanceof CorpoTroppoGrande) throw e;
      return errore('Richiesta non leggibile.');
    }
    const tessera = fd.get('tessera');
    if (tessera !== 'partecipante' && tessera !== 'sostenitore')
      return json({ errore: 'Scegli il tipo di tessera.', campo: 'tessera' }, 400);
    const file = fd.get('ricevuta');
    if (!(file instanceof File) || file.size === 0)
      return json({ errore: 'Carica la ricevuta del pagamento.', campo: 'ricevuta' }, 400);
    const dati = await leggiRicevuta(file);
    if (!dati) return json({ errore: ERRORE_RICEVUTA, campo: 'ricevuta' }, 400);

    // freno su R2 (spec piattaforma-sicurezza): oltre il 90% della quota gratuita il rinnovo si registra senza file
    const chiave = (await frenoR2(c.env, c.req.url))
      ? null
      : await salvaRicevuta(c.env.FOTO, PREFISSO, file.type, dati);
    // un solo rinnovo da controllare per socio: il nuovo sostituisce il precedente, file compreso. Le ricevute da
    // cancellare sono quelle delle righe tolte davvero (RETURNING), così due invii insieme non lasciano file orfani
    const [tolti] = await c.env.DB.batch<{ ricevuta: string | null }>([
      c.env.DB.prepare("DELETE FROM rinnovi WHERE utente_id = ? AND stato = 'da_controllare' RETURNING ricevuta").bind(
        io.id,
      ),
      c.env.DB.prepare('INSERT INTO rinnovi (utente_id, tessera, pagamento, ricevuta) VALUES (?, ?, ?, ?)').bind(
        io.id,
        tessera,
        modoPagamento(fd.get('pagamento'), imp),
        chiave,
      ),
    ]);
    for (const v of tolti?.results ?? []) if (v.ricevuta) await c.env.FOTO.delete(v.ricevuta);
    return json({ ok: true, ricevuta_caricata: chiave !== null, rinnovo: await ultimoRinnovo(c.env.DB, io.id) });
  });
}

/** Rotte del direttivo: da registrare dopo il controllo del ruolo. */
export function rotteRinnoviDirettivo(app: App): void {
  app.get('/api/admin/rinnovi', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT r.id, r.utente_id, u.nome, u.cognome, u.numero_tessera, u.scadenza, u.quota_anno, r.tessera,
              r.pagamento, r.stato, CASE WHEN r.ricevuta IS NULL THEN 0 ELSE 1 END AS ricevuta, r.creato, r.deciso,
              CASE WHEN d.id IS NULL THEN NULL ELSE d.nome || ' ' || d.cognome END AS deciso_da_nome
       FROM rinnovi r JOIN utenti u ON u.id = r.utente_id LEFT JOIN utenti d ON d.id = r.deciso_da
       WHERE r.stato = 'da_controllare' OR r.deciso > datetime('now', ?)
       ORDER BY r.stato = 'da_controllare' DESC, r.creato DESC LIMIT 200`,
    )
      .bind(`-${GIORNI_DECISI} days`)
      .all<Omit<RinnovoDirettivo, 'ricevuta'> & { ricevuta: number }>()
      .catch(() => ({ results: [] }));
    const lista: RinnovoDirettivo[] = results.map((r) => ({ ...r, ricevuta: r.ricevuta === 1 }));
    return json(lista);
  });

  app.post(`/api/admin/rinnovi/${ID}`, async (c) => {
    let stato: unknown;
    try {
      stato = (await c.req.json<{ stato?: unknown }>()).stato;
    } catch {
      stato = undefined;
    }
    if (stato !== 'registrato' && stato !== 'scartato') return errore('Scegli Registrato o Scarta.');
    const r = await c.env.DB.prepare(
      `SELECT r.stato, u.nome, u.cognome FROM rinnovi r JOIN utenti u ON u.id = r.utente_id WHERE r.id = ?`,
    )
      .bind(idDa(c))
      .first<{ stato: StatoRinnovo; nome: string; cognome: string }>();
    if (!r) return errore('Rinnovo non trovato.', 404);
    if (r.stato !== 'da_controllare') return errore('Questo rinnovo è già stato deciso.');
    await c.env.DB.batch([
      c.env.DB.prepare(
        "UPDATE rinnovi SET stato = ?, deciso = datetime('now'), deciso_da = ? WHERE id = ? AND stato = 'da_controllare'",
      ).bind(stato, c.var.io.id, idDa(c)),
      voceRegistro(c.env.DB, c.var.io.id, 'rinnovo', `${r.nome} ${r.cognome}`, stato),
    ]);
    return json({ ok: true });
  });

  // ricevuta di rinnovo: solo per il direttivo, mai con un indirizzo pubblico
  app.get(`/api/admin/rinnovi/${ID}/ricevuta`, async (c) => {
    const r = await c.env.DB.prepare('SELECT ricevuta FROM rinnovi WHERE id = ?')
      .bind(idDa(c))
      .first<{ ricevuta: string | null }>();
    if (!r?.ricevuta) return errore('Nessuna ricevuta.', 404);
    return (await rispostaRicevuta(c.env.FOTO, r.ricevuta)) ?? errore('Ricevuta non trovata.', 404);
  });

  // nome paypal.me dell'associazione: l'interruttore sta tra le funzioni del sito
  app.get('/api/admin/impostazioni/paypal', async (c) => {
    const imp = await impostazioniPagamenti(c.env.DB);
    return json({ nome: imp.paypalNome, attivo: imp.paypalAttivo });
  });

  app.put('/api/admin/impostazioni/paypal', async (c) => {
    let testo: unknown;
    try {
      testo = (await c.req.json<{ nome?: unknown }>()).nome;
    } catch {
      testo = undefined;
    }
    const grezzo = typeof testo === 'string' ? testo.trim().slice(0, 200) : '';
    const nome = grezzo ? nomePaypal(grezzo) : '';
    if (nome === null)
      return errore('Il nome paypal.me può avere solo lettere e numeri, fino a 20 (oppure incolla il link).');
    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
         ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
      ).bind(CHIAVE_PAYPAL_NOME, nome),
      voceRegistro(c.env.DB, c.var.io.id, 'paypal', 'Conto PayPal', nome ? `paypal.me/${nome}` : 'tolto'),
    ]);
    return json({ nome: nome || null });
  });
}
