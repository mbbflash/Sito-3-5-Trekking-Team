// Conto dell'associazione per quote e donazioni (change sostienici-donazioni): un solo posto, nel codice e non nelle
// impostazioni, così nessuno lo cambia per sbaglio da una pagina. Se cambia il conto si cambia qui con una PR.

/** IBAN dell'associazione, senza spazi. */
export const IBAN = 'IT28D0503470110000000001860';
export const INTESTATARIO = 'Tre Quinti Trekking APS';

/** IBAN a gruppi di quattro, più facile da leggere e da ricopiare a mano. */
export const ibanAGruppi = (iban: string): string => iban.replace(/(.{4})(?=.)/g, '$1 ');
