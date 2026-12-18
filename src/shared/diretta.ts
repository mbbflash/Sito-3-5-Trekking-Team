// Presenze in diretta al ritrovo (change presenze-in-diretta): regole pure usate dal Durable Object dell'uscita e
// dalla card del direttivo. Per ogni iscritto vale il tocco fatto per ultimo, anche se arriva al server dopo un altro
// (spec pwa "Vince il tocco più recente").

/** Ultimo tocco su un iscritto: arrivato o no, nome di chi l'ha segnato, ora del tocco (millisecondi). */
export interface Arrivo {
  arrivato: boolean;
  da: string;
  quando: number;
}

/** Stato del giorno di un'uscita: arrivi per id dell'iscrizione e, dopo "Partiamo", chi l'ha premuto e quando. */
export interface StatoDiretta {
  data: string;
  arrivi: Record<string, Arrivo>;
  partiti: { da: string; quando: number } | null;
}

/** Messaggio del Durable Object a ogni telefono collegato: lo stato completo più chi del direttivo è collegato. */
export interface MessaggioDiretta {
  tipo: 'stato';
  stato: StatoDiretta;
  collegati: string[];
}

/** Segnale di vita del telefono e risposta del runtime, senza svegliare l'oggetto. */
export const PING = 'ping';
export const PONG = 'pong';

export const statoVuoto = (data: string): StatoDiretta => ({ data, arrivi: {}, partiti: null });

/** Ora del tocco accettata: mai nel futuro rispetto al server, mai prima della mezzanotte UTC del giorno prima. */
export function oraTocco(quando: number, adesso: number): number {
  if (!Number.isFinite(quando)) return adesso;
  return Math.max(Math.min(Math.round(quando), adesso), adesso - 2 * 86_400_000);
}

/**
 * Applica un tocco: lo stato cambia solo se il tocco è più recente di quello già registrato per lo stesso iscritto.
 * Restituisce lo stesso oggetto se il tocco è più vecchio (da ignorare).
 */
export function applicaTocco(s: StatoDiretta, iscrizione: number, tocco: Arrivo, adesso: number): StatoDiretta {
  const quando = oraTocco(tocco.quando, adesso);
  const prima = s.arrivi[iscrizione];
  if (prima && prima.quando > quando) return s;
  if (prima && prima.quando === quando && prima.arrivato === tocco.arrivato) return s;
  return { ...s, arrivi: { ...s.arrivi, [iscrizione]: { arrivato: tocco.arrivato, da: tocco.da, quando } } };
}

/** Quanti degli iscritti indicati risultano arrivati. */
export function arrivati(arrivi: Record<string, Arrivo>, iscritti: readonly number[]): number {
  return iscritti.filter((id) => arrivi[id]?.arrivato).length;
}

/** "Mario", "Mario e Giulia", "Mario, Giulia e Luca". */
export function elencoNomi(nomi: readonly string[]): string {
  if (nomi.length <= 1) return nomi[0] ?? '';
  return `${nomi.slice(0, -1).join(', ')} e ${nomi[nomi.length - 1]}`;
}

/** Nome breve di chi segna, per "segnato da Giulia S.": nome e iniziale del cognome, se c'è. */
export function nomeBreve(nome: string, cognome = ''): string {
  const n = nome.trim().split(/\s+/)[0] ?? '';
  const c = cognome.trim().charAt(0).toUpperCase();
  if (!n) return 'Direttivo';
  return c ? `${n} ${c}.` : n;
}
