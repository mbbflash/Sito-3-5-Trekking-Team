// Testi degli esiti dell'accesso con Google (change accesso-google), per il sito e per l'area del quiz.

/** Messaggi per il codice ?accesso= con cui il server torna al sito (mai dati personali nell'URL). */
export const MESSAGGI_ACCESSO: Record<string, { testo: string; ok?: boolean }> = {
  errore: { testo: 'Accesso con Google non riuscito. Riprova; se il problema continua entra con email e password.' },
  annullato: { testo: 'Accesso con Google annullato.' },
  negato: { testo: 'Questo account non è attivo. Per informazioni scrivi al direttivo.' },
  'in-attesa': {
    testo:
      'La tua richiesta di adesione è in attesa di approvazione del direttivo. Potrai entrare appena sarà approvata.',
  },
  'non-disponibile': { testo: "L'accesso con Google non è ancora attivo. Entra con email e password." },
  'altro-google': {
    testo:
      'Al tuo account è già collegato un altro account Google con questa email. Entra con quello, oppure con email e password, e controlla i collegamenti dal Profilo.',
  },
  'google-spento': {
    testo:
      'Per questo account il collegamento con Google è stato tolto. Entra con email e password, poi usa "Collega Google" nel Profilo.',
  },
  'google-da-collegare': {
    testo:
      'La tua email non è gestita da Google, quindi la prima volta il collegamento lo fai tu. Entra con email e password e usa "Collega Google" nel Profilo; se non hai una password, chiedi al direttivo il link di primo accesso.',
  },
  'google-troppi': {
    testo: 'Hai già collegato il numero massimo di account Google. Scollegali dal Profilo e ricollega quelli che usi.',
  },
  'non-socio': { testo: 'Questo account Google non è collegato a nessun socio. Entra con email e password.' },
  collegato: { testo: 'Il tuo account Google è stato collegato: da ora puoi entrare anche con Google.', ok: true },
  'google-collegato': { testo: 'Account Google collegato.', ok: true },
  riaccedi: {
    testo: 'Per sicurezza, prima di collegare un account Google esci e rientra nel sito, poi riprova entro 15 minuti.',
  },
  'invito-scaduto': {
    testo:
      'Il tempo per completare il primo accesso è finito oppure il link non vale più. Riapri il link dall’email; se è scaduto chiedine uno nuovo al direttivo.',
  },
  'google-gia-usato': {
    testo: 'Questo account Google è già collegato a un altro socio. Scegli un altro account o scrivi al direttivo.',
  },
};
