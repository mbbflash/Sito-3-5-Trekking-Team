// Segreti e variabili impostati con `wrangler secret put` (non compaiono in wrangler.jsonc).
// Vedi docs/contributi-e-segreti.md e la change modulo-iscrizione-integrato.
declare namespace Cloudflare {
  interface Env {
    /** Email dell'account di servizio Google che può scrivere nel foglio delle iscrizioni. */
    GOOGLE_SA_EMAIL?: string;
    /** Chiave privata (PEM, PKCS#8) dell'account di servizio. */
    GOOGLE_SA_KEY?: string;
    /** ID del foglio Google delle iscrizioni (la parte dell'indirizzo dopo /d/). */
    FOGLIO_ISCRIZIONI_ID?: string;
    /** gid della scheda con le risposte (la parte dell'indirizzo dopo #gid=). */
    FOGLIO_ISCRIZIONI_GID?: string;
    /** ID dell'account Cloudflare, per la scheda Consumi (change controllo-consumi). */
    CF_ACCOUNT_ID?: string;
    /** Token con il solo permesso Account Analytics Read, per la scheda Consumi. */
    CF_ANALYTICS_TOKEN?: string;
    /** Fine-grained token GitHub con il solo permesso utente Plan: Read, per minuti e spesa di Actions (change consumi-github-actions). */
    GH_BILLING_TOKEN?: string;
    /** Account GitHub di cui leggere la fatturazione (il proprietario della repository). */
    GH_BILLING_UTENTE?: string;
    /** Vecchia parola segreta della beta: ora, se impostato, accende solo l'avviso "sito in costruzione" quando la scheda Sito non lo dice (change beta-avviso-costruzione). */
    BETA_PAROLA?: string;
    /** Password della vecchia protezione HTTP Basic (change beta-protetta): come BETA_PAROLA, accende solo l'avviso. */
    BETA_PASSWORD?: string;
    /** ID client OAuth di Google (change accesso-google). Senza, il pulsante "Continua con Google" non compare. */
    GOOGLE_CLIENT_ID?: string;
    /** Client secret OAuth di Google. */
    GOOGLE_CLIENT_SECRET?: string;
    /** Chiave HMAC di tutti i valori firmati (cookie dell'accesso Google, invito, quiz, link nelle email); se manca
     * si usa GOOGLE_CLIENT_SECRET, che con SESSION_SECRET resta valido in verifica fino al 31 gennaio 2027. */
    SESSION_SECRET?: string;
    /** ID del foglio Google dei soci (change sincronizzazione-soci). */
    FOGLIO_SOCI_ID?: string;
    /** Nome della scheda dei soci nel foglio. */
    FOGLIO_SOCI_SCHEDA?: string;
    /** Nome della scheda dei volontari nello stesso foglio (facoltativo). */
    FOGLIO_VOLONTARI_SCHEDA?: string;
    /** ID del foglio Google del quiz (change quiz-annuale). Senza, i pulsanti del foglio spiegano cosa manca. */
    QUIZ_FOGLIO_ID?: string;
    /** Utente Google Workspace da cui partono le email, per esempio noreply@trequintitrekking.it (change email-con-gmail). Senza, non parte nessuna email. */
    GMAIL_UTENTE?: string;
    /** Account di servizio dedicato alle email, con la delega a livello di dominio (senza, non parte nessuna email: niente ripiego su GOOGLE_SA_EMAIL). */
    GMAIL_SA_EMAIL?: string;
    /** Chiave privata (PEM, PKCS#8) dell'account di servizio dedicato alle email. */
    GMAIL_SA_KEY?: string;
    /** Mittente delle email (facoltativo; predefinito "Tre Quinti Trekking <GMAIL_UTENTE>", deve essere l'utente o un suo alias). */
    EMAIL_MITTENTE?: string;
    /** Casella che riceve le risposte dei soci (facoltativo; predefinita la casella dell'associazione). */
    EMAIL_RISPONDI_A?: string;
    /** destinatari degli avvisi tecnici, separati da virgola, finché il pannello non ne ha (change avvisi-chiavi-in-scadenza) */
    EMAIL_RIEPILOGO?: string;
    /** ID del foglio "Tre Quinti Wrapped" delle presenze, condiviso in modifica con l'account di servizio (change strumenti-direttivo). */
    FOGLIO_STATISTICHE_ID?: string;
    /** ID del foglio delle schede tecniche dei percorsi, condiviso in sola lettura (change strumenti-direttivo). */
    FOGLIO_SCHEDE_ID?: string;
    /** ID del foglio della vecchia app direttivo ("NON TOCCARE - DATABASE APP DI GESTIONE"), in modifica: copia nelle schede Sito_* (change strumenti-direttivo). */
    FOGLIO_DIRETTIVO_ID?: string;
    /** ID del Drive condiviso (o di una sua cartella) in cui il sito crea un foglio degli iscritti per ogni uscita (change fogli-iscritti-uscite). */
    FOGLI_USCITE_CARTELLA?: string;
    /** ID della cartella "Backup" del Drive condiviso: il sito ci crea le sottocartelle delle sue copie, per esempio "Copie database" (change copie-database). */
    BACKUP_CARTELLA?: string;
    /** Chiave del sito del widget Cloudflare Turnstile (change moduli-anti-robot). Con TURNSTILE_SECRET_KEY accende il controllo anti-robot dei moduli pubblici. */
    TURNSTILE_SITE_KEY?: string;
    /** Chiave segreta di Turnstile, per la verifica dei token con siteverify. */
    TURNSTILE_SECRET_KEY?: string;
  }
}

// Anche sull'Env globale usato dal Worker.
interface Env {
  /** Email dell'account di servizio Google che può scrivere nel foglio delle iscrizioni. */
  GOOGLE_SA_EMAIL?: string;
  /** Chiave privata (PEM, PKCS#8) dell'account di servizio. */
  GOOGLE_SA_KEY?: string;
  /** ID del foglio Google delle iscrizioni (la parte dell'indirizzo dopo /d/). */
  FOGLIO_ISCRIZIONI_ID?: string;
  /** gid della scheda con le risposte (la parte dell'indirizzo dopo #gid=). */
  FOGLIO_ISCRIZIONI_GID?: string;
  /** ID dell'account Cloudflare, per la scheda Consumi (change controllo-consumi). */
  CF_ACCOUNT_ID?: string;
  /** Token con il solo permesso Account Analytics Read, per la scheda Consumi. */
  CF_ANALYTICS_TOKEN?: string;
  /** Fine-grained token GitHub con il solo permesso utente Plan: Read, per minuti e spesa di Actions (change consumi-github-actions). */
  GH_BILLING_TOKEN?: string;
  /** Account GitHub di cui leggere la fatturazione (il proprietario della repository). */
  GH_BILLING_UTENTE?: string;
  /** Vecchia parola segreta della beta: ora, se impostato, accende solo l'avviso "sito in costruzione" quando la scheda Sito non lo dice (change beta-avviso-costruzione). */
  BETA_PAROLA?: string;
  /** Password della vecchia protezione HTTP Basic (change beta-protetta): come BETA_PAROLA, accende solo l'avviso. */
  BETA_PASSWORD?: string;
  /** ID client OAuth di Google (change accesso-google). Senza, il pulsante "Continua con Google" non compare. */
  GOOGLE_CLIENT_ID?: string;
  /** Client secret OAuth di Google. */
  GOOGLE_CLIENT_SECRET?: string;
  /** Chiave HMAC di tutti i valori firmati (cookie dell'accesso Google, invito, quiz, link nelle email); se manca
   * si usa GOOGLE_CLIENT_SECRET, che con SESSION_SECRET resta valido in verifica fino al 31 gennaio 2027. */
  SESSION_SECRET?: string;
  /** ID del foglio Google dei soci (change sincronizzazione-soci). */
  FOGLIO_SOCI_ID?: string;
  /** Nome della scheda dei soci nel foglio. */
  FOGLIO_SOCI_SCHEDA?: string;
  /** Nome della scheda dei volontari nello stesso foglio (facoltativo). */
  FOGLIO_VOLONTARI_SCHEDA?: string;
  /** ID del foglio Google del quiz (change quiz-annuale). Senza, i pulsanti del foglio spiegano cosa manca. */
  QUIZ_FOGLIO_ID?: string;
  /** Utente Google Workspace da cui partono le email, per esempio noreply@trequintitrekking.it (change email-con-gmail). Senza, non parte nessuna email. */
  GMAIL_UTENTE?: string;
  /** Account di servizio dedicato alle email, con la delega a livello di dominio (senza, non parte nessuna email: niente ripiego su GOOGLE_SA_EMAIL). */
  GMAIL_SA_EMAIL?: string;
  /** Chiave privata (PEM, PKCS#8) dell'account di servizio dedicato alle email. */
  GMAIL_SA_KEY?: string;
  /** Mittente delle email (facoltativo; predefinito "Tre Quinti Trekking <GMAIL_UTENTE>", deve essere l'utente o un suo alias). */
  EMAIL_MITTENTE?: string;
  /** Casella che riceve le risposte dei soci (facoltativo; predefinita la casella dell'associazione). */
  EMAIL_RISPONDI_A?: string;
  /** Destinatari degli avvisi tecnici, separati da virgola, finché il pannello non ne ha (change avvisi-chiavi-in-scadenza). */
  EMAIL_RIEPILOGO?: string;
  /** ID del foglio "Tre Quinti Wrapped" delle presenze, condiviso in modifica con l'account di servizio (change strumenti-direttivo). */
  FOGLIO_STATISTICHE_ID?: string;
  /** ID del foglio delle schede tecniche dei percorsi, condiviso in sola lettura (change strumenti-direttivo). */
  FOGLIO_SCHEDE_ID?: string;
  /** ID del foglio della vecchia app direttivo ("NON TOCCARE - DATABASE APP DI GESTIONE"), in modifica: copia nelle schede Sito_* (change strumenti-direttivo). */
  FOGLIO_DIRETTIVO_ID?: string;
  /** ID del Drive condiviso (o di una sua cartella) in cui il sito crea un foglio degli iscritti per ogni uscita (change fogli-iscritti-uscite). */
  FOGLI_USCITE_CARTELLA?: string;
  /** ID della cartella "Backup" del Drive condiviso: il sito ci crea le sottocartelle delle sue copie, per esempio "Copie database" (change copie-database). */
  BACKUP_CARTELLA?: string;
  /** Chiave del sito del widget Cloudflare Turnstile (change moduli-anti-robot). Con TURNSTILE_SECRET_KEY accende il controllo anti-robot dei moduli pubblici. */
  TURNSTILE_SITE_KEY?: string;
  /** Chiave segreta di Turnstile, per la verifica dei token con siteverify. */
  TURNSTILE_SECRET_KEY?: string;
}
