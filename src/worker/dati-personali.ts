// I miei dati e richieste sui dati personali (change area-socio-arricchita, spec privacy "Scarico dei propri dati",
// "Dati esclusi dallo scarico" e "Richieste sui dati personali").
// Lo scarico contiene solo quello che il socio ha fornito o generato sul sito: mai impronta e sale della password,
// sessioni, tentativi di accesso, dati di altre persone o dati di gestione del direttivo (note, conferme, nota e
// disdetta sugli iscritti, tessera cartacea, solleciti, ritrovo e passaggio abituali, registro, email tolte dal pannello,
// che possono essere di un'altra persona).

import { normalizza } from '../shared/filtri-eventi';
import type { TipoRichiesta } from '../shared/richieste-dati';
import { MESI_REGISTRO } from './registro';
import { rinnoviDelSocio } from './rinnovi';
import { ricevuteDelSocio } from './rotte/ricevute';

export interface RichiestaAperta {
  id: number;
  tipo: TipoRichiesta;
  creato: string;
}

/**
 * Richieste del socio ancora da gestire, per il Profilo. Se la tabella non c'è ancora (anteprima di una PR prima
 * della migrazione) si risponde con l'elenco vuoto, come per gli altri dati del Profilo.
 */
export async function richiesteAperte(db: D1Database, id: number): Promise<RichiestaAperta[]> {
  try {
    const { results } = await db
      .prepare("SELECT id, tipo, creato FROM richieste_dati WHERE utente_id = ? AND stato = 'aperta' ORDER BY creato")
      .bind(id)
      .all<RichiestaAperta>();
    return results;
  } catch {
    return [];
  }
}

/**
 * Registra una richiesta, se non ce n'è già una dello stesso tipo da gestire (controllo e inserimento nella stessa
 * istruzione). Restituisce false per la richiesta doppia.
 */
export async function nuovaRichiesta(db: D1Database, id: number, tipo: TipoRichiesta, testo: string): Promise<boolean> {
  const r = await db
    .prepare(
      `INSERT INTO richieste_dati (utente_id, tipo, testo) SELECT ?1, ?2, ?3
       WHERE NOT EXISTS (SELECT 1 FROM richieste_dati WHERE utente_id = ?1 AND tipo = ?2 AND stato = 'aperta')`,
    )
    .bind(id, tipo, testo || null)
    .run();
  return (r.meta.changes ?? 0) > 0;
}

type Riga = Record<string, unknown>;

/** Tutti i dati del socio da scaricare, con colonne scelte una per una (mai SELECT *). */
export async function datiPersonali(db: D1Database, id: number): Promise<Record<string, unknown>> {
  const u = await db
    .prepare(
      `SELECT email, nome, cognome, telefono, socio, tessera, quota_anno, scadenza, numero_tessera, attivo, creato,
              ha_password, ultimo_accesso, ultimo_metodo
       FROM utenti WHERE id = ?`,
    )
    .bind(id)
    .first<Riga>();
  const profilo = await db
    .prepare(
      `SELECT avatar, auto_abituale, posti_abituali, zona_partenza, emergenza_nome, emergenza_telefono, nascondi_compagni
       FROM utenti WHERE id = ?`,
    )
    .bind(id)
    .first<Riga>()
    .catch(() => null);
  const tutte = (sql: string, ...valori: unknown[]) =>
    db
      .prepare(sql)
      .bind(...valori)
      .all<Riga>()
      .then((r) => r.results)
      .catch(() => [] as Riga[]);
  const [
    email,
    esterni,
    iscrizioni,
    proposte,
    modifiche,
    richieste,
    gradimenti,
    riconoscimenti,
    diario,
    voti,
    avvisami,
  ] = await Promise.all([
    tutte('SELECT email, creato FROM email_utenti WHERE utente_id = ? ORDER BY email', id),
    tutte('SELECT provider, email, creato FROM accessi_esterni WHERE utente_id = ? ORDER BY creato', id),
    tutte(
      `SELECT e.data, e.titolo, i.creato AS iscritto_il, i.in_attesa AS in_lista_attesa, i.auto AS con_auto, i.posti_auto,
              i.partenza AS direttamente_alla_partenza, i.note
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id WHERE i.utente_id = ? ORDER BY e.data DESC`,
      id,
    ),
    tutte('SELECT creato, titolo, periodo, descrizione, stato FROM proposte WHERE utente_id = ? ORDER BY creato', id),
    tutte(
      'SELECT creato, campo, valore, precedente, stato, deciso FROM modifiche_foglio WHERE utente_id = ? ORDER BY creato',
      id,
    ),
    tutte('SELECT creato, tipo, testo, stato, gestita FROM richieste_dati WHERE utente_id = ? ORDER BY creato', id),
    // voti ancora collegati: dopo 30 giorni dall'uscita diventano anonimi (change gradimento-uscite)
    tutte(
      `SELECT e.data, e.titolo, g.voto, g.nota FROM gradimenti g JOIN eventi e ON e.id = g.evento_id
       WHERE g.utente_id = ? ORDER BY e.data DESC`,
      id,
    ),
    // badge speciali e punti dati dal direttivo, con il motivo che il socio vede già (change livelli-badge-sfide)
    tutte(
      `SELECT r.creato, b.nome AS badge, r.punti, r.motivo FROM riconoscimenti r
       LEFT JOIN badge_speciali b ON b.id = r.badge_id WHERE r.utente_id = ? ORDER BY r.creato`,
      id,
    ),
    // diario privato e voti alle idee dei soci (change area-soci-nuove-funzioni)
    tutte(
      `SELECT e.data, e.titolo, d.testo, d.aggiornato FROM diario d JOIN eventi e ON e.id = d.evento_id
       WHERE d.utente_id = ? ORDER BY e.data DESC`,
      id,
    ),
    tutte(
      `SELECT p.titolo AS idea, v.creato AS votata_il FROM voti_idee v JOIN proposte p ON p.id = v.proposta_id
       WHERE v.utente_id = ? ORDER BY v.creato`,
      id,
    ),
    // richieste "Avvisami" all'apertura delle iscrizioni (change avvisami-iscrizioni)
    tutte(
      `SELECT e.data, e.titolo, a.creato AS chiesto_il, a.inviato AS email_inviata_il FROM avvisami a
       JOIN eventi e ON e.id = a.evento_id WHERE a.utente_id = ? ORDER BY e.data`,
      id,
    ),
  ]);
  // preferenze email e amici portati: solo numeri, mai chi sono (change area-soci-nuove-funzioni)
  const scelte = await db
    .prepare(
      `SELECT email_promemoria AS promemoria_sera_prima, email_novita AS riepilogo_nuovi_eventi,
              codice_amico AS codice_porta_un_amico,
              (SELECT COUNT(DISTINCT lower(email_ospite)) FROM iscrizioni
                WHERE amico_di = ?1 AND da_verificare = 0) AS amici_iscritti,
              (SELECT COUNT(*) FROM richieste WHERE amico_di = ?1 AND stato = 'approvata') AS amici_diventati_soci
       FROM utenti WHERE id = ?1`,
    )
    .bind(id)
    .first<Riga>()
    .catch(() => null);
  // richieste di adesione fatte con una delle email della persona e con il suo nome: un'altra persona può aver scritto
  // la stessa email (change limiti-moduli-pubblici); la ricevuta resta su R2, qui solo sì/no
  const indirizzi = [String(u?.email ?? '').toLowerCase(), ...email.map((e) => String(e.email))].filter(Boolean);
  const nome = (r: Riga | null) => normalizza(`${String(r?.nome ?? '')} ${String(r?.cognome ?? '')}`);
  const conLaStessaEmail = indirizzi.length
    ? await tutte(
        `SELECT creato, nome, cognome, email, telefono, tessera, note, privacy, maggiorenne, luogo_nascita, data_nascita,
                indirizzo, cap, comune, provincia, codice_fiscale, accetta_condizioni, foto_riprese, pubblicazione,
                CASE WHEN ricevuta IS NULL THEN 0 ELSE 1 END AS ricevuta_caricata, google_email, stato, deciso
         FROM richieste WHERE lower(email) IN (SELECT value FROM json_each(?)) ORDER BY creato`,
        JSON.stringify(indirizzi),
      )
    : [];
  const adesioni = conLaStessaEmail.filter((r) => nome(r) === nome(u));
  // rinnovi della tessera con ricevuta (change rinnovo-con-ricevuta): il file resta su R2, qui solo sì/no
  const rinnovi = await rinnoviDelSocio(db, id);
  // ricevute di donazione e di quota intestate al socio (change ricevute-direttivo)
  const ricevute = await ricevuteDelSocio(db, id);
  return {
    scaricato: new Date().toISOString(),
    nota:
      'Dati che il sito di Tre Quinti Trekking conserva su di te e che hai fornito o generato. Note e decisioni del ' +
      'direttivo non sono comprese: puoi chiederle con una richiesta sui dati personali dal Profilo.',
    anagrafica: u,
    altre_email: email,
    account_collegati: esterni,
    profilo,
    iscrizioni,
    proposte,
    richieste_di_adesione: adesioni,
    rinnovi_della_tessera: rinnovi,
    ricevute_emesse: ricevute,
    richieste_di_modifica: modifiche,
    richieste_sui_dati: richieste,
    voti_di_gradimento: gradimenti,
    badge_e_punti_dal_direttivo: riconoscimenti,
    diario,
    voti_alle_idee: voti,
    email_e_amici: scelte,
    avvisi_apertura_iscrizioni: avvisami,
  };
}

/** Pulizia giornaliera: richieste gestite da più di 24 mesi, come il registro (spec privacy). */
export async function pulisciRichiesteDati(db: D1Database): Promise<{ richieste_dati: number }> {
  try {
    const r = await db
      .prepare("DELETE FROM richieste_dati WHERE stato = 'gestita' AND gestita < datetime('now', ?)")
      .bind(`-${MESI_REGISTRO} months`)
      .run();
    return { richieste_dati: r.meta.changes ?? 0 };
  } catch {
    return { richieste_dati: 0 };
  }
}
