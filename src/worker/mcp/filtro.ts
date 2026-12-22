// Filtro delle risposte del connettore (change connettore-piu-stretto, spec connettore-mcp "Contatti solo su
// richiesta" e "Campi ammessi nelle risposte"): una lista bianca. Ogni campo che esce verso l'assistente è
// classificato qui; quello che non è classificato non esce, e la risposta dice quali campi sono stati omessi, così
// chi lo nota sa che va aggiunto a questo elenco. Lo strumento "contatti" è l'unico che lascia passare i contatti; i
// segreti non escono mai.

type Classe = 'sicuro' | 'contatto' | 'segreto' | 'contenuto';

/** contatti e dati anagrafici: escono solo dallo strumento "contatti" */
const CONTATTI = [
  'email',
  'telefono',
  'email_ospite',
  'telefono_ospite',
  'email_altre',
  'google_email',
  'emergenza',
  'emergenza_nome',
  'emergenza_telefono',
  'luogo_nascita',
  'data_nascita',
  'indirizzo',
  'cap',
  'comune',
  'provincia',
  'codice_fiscale',
  'zona_partenza',
  'zona',
  'destinatario',
];

/** segreti e credenziali: non escono mai dal connettore */
const SEGRETI = [
  'password',
  'hash',
  'salt',
  'google_sub',
  'calendario_token',
  'codice_amico',
  'codice_porta_un_amico',
  'codice',
  'token',
];

/**
 * Contenuti del sito con chiavi libere (blocchi delle pagine, liste dello zaino, stagioni della guida, righe dei
 * fogli, interruttori delle funzioni): dentro non si controlla la lista bianca, ma contatti e segreti, per nome o per forma, restano fuori.
 */
const CONTENUTI = ['blocchi', 'pubblicati', 'liste', 'stagioni', 'righe', 'funzioni'];

/** campi senza dati personali delicati, raccolti dalle rotte che il catalogo chiama */
const SICURI = `
acceso adesso aggiornati aggiornato aics al allinea altre anni anno aperto_non_soci arrivi assegnati assente attiva
attivo auto auto_abituale autore autunno avatar avvisati avvisi avviso azione badge badge_id bozza calendario
cambio_password campo candidati caricata chiave cognome colonneMancanti conferma_entro conferma_subentro configurato
contatto_giorno controllate creati creato da da_invitare da_verificare dal data dati deciso deciso_da_nome decorazione descrizione
destinatari dettaglio di_base didascalia differenze difficolta dim dimensione diretta disattivati disattivato_da disdetto disl
dislivello drive durata errore errori esito estate evento_id file fissa foglio foglio_errore foglio_id foto
foto_riprese gestita gestita_da google ha_pagina ha_password icona id impostazioni in_attesa in_coda in_modifica
inverno inviate inviati inviati_24h invito_data invito_stato iscritti iscrizione_id iscrizioni iscrizioni_dal km
letti limite lista_attesa margine media mesi minuti modificata modificata_da modifiche modo motivo nel_menu nome nota
nota_direttivo note numero_tessera obiettivo oggetto oggi ok online ora ordine ore ospite pagamento pagina
pagina_pubblicata partecipanti partenza partiti passaggio_abituale passaggio_id per_invio percentuale percorso_dati
periodo posizione posti posti_abituali posti_auto precedente presente presenti prezzo primavera proposte pubblicata
pubblicata_da pubblicata_il pubblicati pubblicazione punti quando quanti quota_anno quota_max quota_min r2 ricevuta
richieste riga rinnovi ritrovo ritrovo_abituale ruolo salvate scadenza scartate schede scritti senzaQuota
senzaScadenza sito slug socio sollecito_autore sollecito_canale sollecito_data spazio spesa statistiche stato stile
subentrato tentativo tessera tessera_consegnata tessera_preparata testo tipo titolo totale totali ultima
ultimo_accesso ultimo_metodo unita url uscite uscite_fatte uso utente_id validi valore verifica_entro versione voci volontari
volontario volontario_foglio voti wrapped
accetta_condizioni altro amico_di canale categoria chiesto_il con_auto confermato conteggio corretta creata da_cognome
da_nome direttamente_alla_partenza email_inviata_il email_novita email_promemoria escursioni fatta giorno idea
in_lista_attesa in_modifica_da in_modifica_dal iscritto_il maggiorenne mese messaggio metodo modificata_da_nome n
nascondi_compagni nome_ospite opzioni pagina_bozza partecipante paypal persone pieno presenze presenze_controllate
presenze_da privacy promemoria_sera_prima pubblicata_da_nome quizPulsante richiesta_id ricevuta_caricata riconoscimenti
riepilogo_nuovi_eventi salita saltate secondi senza_quota senza_scadenza stagione stato_uscita tentativi tipo_uscita
ultimo ultimo_uso valido volontario_origine volte votata_il voto
annullata annullata_da_nome delibera emessa emessa_da_nome firma importo_cent mezzo numero presidente ricevute
`;

const CAMPI = new Map<string, Classe>([
  ...SICURI.split(/\s+/)
    .filter(Boolean)
    .map((k) => [k, 'sicuro'] as const),
  ...CONTENUTI.map((k) => [k, 'contenuto'] as const),
  ...CONTATTI.map((k) => [k, 'contatto'] as const),
  ...SEGRETI.map((k) => [k, 'segreto'] as const),
]);

/** nomi che hanno la forma di un contatto o di un segreto, anche se nessuno li ha ancora classificati */
const FORMA_CONTATTO = /mail|telefon|cellular|nascita|indirizzo|fiscale|^cap$|^iban$/i;
const FORMA_SEGRETO = /password|token|segret|^hash$|^salt$|^codice_amico$|_sub$/i;

/** chiavi che sono valori e non nomi di campo (anni, date, numeri) in mappe come {"2026": 12} */
const CHIAVE_VALORE = /^[0-9][0-9-]*$/;

/** La classe di un campo: quella dell'elenco, altrimenti dalla forma del nome; null se nessuno l'ha classificato. */
export function classe(k: string): Classe | null {
  const c = CAMPI.get(k);
  if (c) return c;
  if (FORMA_SEGRETO.test(k)) return 'segreto';
  if (FORMA_CONTATTO.test(k) || k.includes('@')) return 'contatto';
  return CHIAVE_VALORE.test(k) ? 'sicuro' : null;
}

/** righe massime di ogni elenco: oltre, l'assistente riceve le prime e un avviso */
export const MAX_RIGHE = 200;

export interface Filtrato {
  dati: unknown;
  /** campi non classificati, tolti dalla risposta */
  omessi: string[];
}

export function filtra(dati: unknown, conContatti = false): Filtrato {
  const omessi = new Set<string>();
  const giro = (d: unknown, libero: boolean): unknown => {
    if (Array.isArray(d)) {
      const righe = d.slice(0, MAX_RIGHE).map((x) => giro(x, libero));
      return d.length > MAX_RIGHE
        ? { righe, nota: `Elenco tagliato: ${MAX_RIGHE} righe su ${d.length}. Restringi la richiesta.` }
        : righe;
    }
    if (d && typeof d === 'object') {
      const fuori: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(d)) {
        const c = classe(k);
        if (c === 'segreto' || (c === 'contatto' && !conContatti)) continue;
        if (c === null && !libero) {
          omessi.add(k);
          continue;
        }
        fuori[k] = giro(v, libero || c === 'contenuto');
      }
      return fuori;
    }
    return d;
  };
  const fuori = giro(dati, false);
  return { dati: fuori, omessi: [...omessi].sort() };
}
