// A cosa servono le chiavi e le impostazioni segrete del sito, per la card "Avvisi tecnici" (change spiegazione-chiavi).
// Sono i testi di partenza: quelli scritti dal pannello prevalgono (change secret-modificabili). Sono le tabelle di
// docs/contributi-e-segreti.md con le stesse parole: scripts/chiavi-guida.ts, dentro `npm run lint`, si ferma se non
// coincidono. Mai valori, date o identificativi.

import type { TestiChiave } from '../shared/avvisi-tecnici';

export const GUIDA_CHIAVI = 'https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/main/docs/contributi-e-segreti.md';

/** `rinnovo` è `#titolo` della guida con i passi, oppure come si rinnova in poche parole. */
export type ChiaveSpiegata = { nome: string } & TestiChiave;

export const CHE_SCADONO: ChiaveSpiegata[] = [
  {
    nome: 'CLOUDFLARE_API_TOKEN',
    serve:
      'Token di Cloudflare per pubblicare il sito, con le migrazioni e la copia settimanale del database di produzione',
    dove: 'GitHub, ambiente produzione',
    senza: 'Si fermano i workflow Pubblica in produzione e Copia del database; il sito resta online',
    rinnovo: '#rinnovare-un-token-cloudflare',
  },
  {
    nome: 'CLOUDFLARE_API_TOKEN_ANTEPRIMA',
    serve: 'Token di Cloudflare per pubblicare e cancellare le anteprime delle PR',
    dove: 'GitHub, repository secret',
    senza: 'Si fermano le anteprime',
    rinnovo: '#rinnovare-un-token-cloudflare',
  },
  {
    nome: 'CLOUDFLARE_API_TOKEN_D1',
    serve: 'Token di Cloudflare per le migrazioni e i dati finti del database di anteprima',
    dove: 'GitHub, ambiente anteprima',
    senza: "Il job database su main è rosso e l'anteprima di main non si aggiorna",
    rinnovo: '#rinnovare-un-token-cloudflare',
  },
  {
    nome: 'CF_ANALYTICS_TOKEN',
    serve: 'Token di Cloudflare per leggere i consumi; può essere senza scadenza',
    dove: 'Cloudflare, Worker di produzione',
    senza: 'Si fermano la scheda Consumi e il freno automatico su ricevute e foto',
    rinnovo: '#rinnovare-un-token-cloudflare',
  },
  {
    nome: 'GH_SKILL_TOKEN',
    serve: 'Token di GitHub per aprire le PR mensili delle skill',
    dove: 'GitHub, ambiente skill',
    senza: 'Si ferma il workflow Aggiorna le skill',
    rinnovo: '#rinnovare-un-token-github',
  },
  {
    nome: 'GH_BILLING_TOKEN',
    serve: 'Token di GitHub per leggere minuti e spesa di Actions',
    dove: 'Cloudflare, Worker di produzione',
    senza: 'Si ferma la sezione GitHub Actions della scheda Consumi',
    rinnovo: '#rinnovare-un-token-github',
  },
];

export const SENZA_SCADENZA: ChiaveSpiegata[] = [
  {
    nome: 'GOOGLE_SA_EMAIL, GOOGLE_SA_KEY',
    serve: 'Account di servizio che legge e scrive fogli e Drive',
    dove: 'Cloudflare, Worker di produzione',
    senza: 'Si fermano foglio soci, fogli delle uscite, Wrapped, quiz e copie nel Drive; i dati restano nel sito',
    rinnovo: '#rinnovare-la-chiave-di-un-account-di-servizio-google',
  },
  {
    nome: 'GMAIL_SA_EMAIL, GMAIL_SA_KEY',
    serve: 'Account di servizio che spedisce le email',
    dove: 'Cloudflare, Worker di produzione',
    senza: 'Non parte nessuna email, restano in coda',
    rinnovo: '#rinnovare-la-chiave-di-un-account-di-servizio-google',
  },
  {
    nome: 'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET',
    serve: 'Pulsante "Continua con Google"',
    dove: 'Cloudflare, Worker di produzione',
    senza: "Si ferma l'accesso con Google; restano le password",
    rinnovo: '#rinnovare-il-client-secret-di-google',
  },
  {
    nome: 'SESSION_SECRET',
    serve: 'Firma di cookie temporanei e link nelle email; senza si usa GOOGLE_CLIENT_SECRET',
    dove: 'Cloudflare, Worker di produzione',
    senza: 'Se cambia, scadono i link già spediti nelle email',
    rinnovo: 'Una frase lunga a caso, generata dal gestore password',
  },
  {
    nome: 'TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY',
    serve: 'Controllo anti-robot dei moduli pubblici',
    dove: 'Cloudflare, Worker di produzione',
    senza: 'Se ne manca una il controllo si spegne; se la secret è sbagliata i moduli rifiutano tutti',
    rinnovo: '#rinnovare-la-secret-key-di-turnstile',
  },
  {
    nome: 'SETUP_CODE_PRODUZIONE',
    serve: 'Codice del primo avvio, copiato nel SETUP_CODE del Worker a ogni pubblicazione',
    dove: 'GitHub, ambiente produzione',
    senza: 'Non succede niente, con il direttivo già creato; la pubblicazione lascia un avviso',
    rinnovo: 'Una frase lunga a caso, poi una pubblicazione',
  },
  {
    nome: 'SETUP_CODE',
    serve: 'Codice del primo avvio, letto dal sito',
    dove: 'Cloudflare, Worker di produzione e, facoltativo, di anteprima',
    senza: 'Non succede niente, con il direttivo già creato',
    rinnovo: 'In produzione lo scrive la pubblicazione',
  },
];

/** Non sono chiavi: ID, nomi e caselle salvati come secret. */
export const IMPOSTAZIONI: { nome: string; serve: string }[] = [
  {
    nome: 'CLOUDFLARE_ACCOUNT_ID',
    serve:
      "ID dell'account Cloudflare; sta sia nell'ambiente produzione sia tra i repository secrets, per le anteprime",
  },
  { nome: 'CF_ACCOUNT_ID', serve: "ID dell'account Cloudflare, per la scheda Consumi" },
  { nome: 'GH_BILLING_UTENTE', serve: 'Account GitHub proprietario della repo, per la scheda Consumi' },
  {
    nome: 'FOGLIO_SOCI_ID, FOGLIO_SOCI_SCHEDA, FOGLIO_VOLONTARI_SCHEDA',
    serve: 'Foglio soci e nomi delle sue schede',
  },
  {
    nome: 'FOGLIO_ISCRIZIONI_ID, FOGLIO_ISCRIZIONI_GID',
    serve: 'Foglio delle domande di adesione e la sua scheda',
  },
  {
    nome: 'FOGLIO_STATISTICHE_ID',
    serve: 'Foglio "Tre Quinti Wrapped", condiviso in modifica con l\'account di servizio',
  },
  { nome: 'FOGLIO_SCHEDE_ID', serve: 'Foglio delle schede tecniche, condiviso in sola lettura' },
  {
    nome: 'FOGLIO_DIRETTIVO_ID',
    serve:
      'Foglio della vecchia app del direttivo, condiviso in modifica: copia nelle schede Sito_* e importazione una tantum',
  },
  { nome: 'QUIZ_FOGLIO_ID', serve: 'Foglio delle domande del quiz' },
  { nome: 'FOGLI_USCITE_CARTELLA', serve: 'Cartella del Drive condiviso con un foglio degli iscritti per uscita' },
  {
    nome: 'BACKUP_CARTELLA',
    serve:
      'Cartella "Backup" del Drive condiviso, per le copie del database e del foglio soci; senza, il sito non scrive nel foglio soci',
  },
  { nome: 'GMAIL_UTENTE', serve: 'Casella da cui partono le email; senza, non ne parte nessuna' },
  {
    nome: 'EMAIL_MITTENTE, EMAIL_RISPONDI_A, EMAIL_RIEPILOGO',
    serve:
      'Facoltativi: mittente, casella delle risposte, destinatari degli avvisi tecnici finché non si scrivono nel pannello',
  },
  {
    nome: 'BETA_PAROLA, BETA_PASSWORD',
    serve:
      'Vecchi: accendono solo l\'avviso "sito in costruzione" se la scheda Sito del foglio soci non dice nulla; si possono cancellare',
  },
];

const DI_PARTENZA = new Map(
  [...CHE_SCADONO, ...SENZA_SCADENZA, ...IMPOSTAZIONI].map((voce) => {
    const { nome, ...testi } = { dove: '', senza: '', rinnovo: '', ...voce };
    return [nome, { ...testi, rinnovo: testi.rinnovo.replace(/^#/, `${GUIDA_CHIAVI}#`) }];
  }),
);
/** La spiegazione che il sito ha per questo nome, con l'indirizzo intero dei passi per il rinnovo. */
export const testiDiPartenza = (nome: string): TestiChiave | undefined => DI_PARTENZA.get(nome.trim().toUpperCase());
