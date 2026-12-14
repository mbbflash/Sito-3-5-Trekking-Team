// Ricevute del pagamento della quota e pagamento con PayPal (change rinnovo-con-ricevuta).
// Regole comuni a modulo di adesione, rinnovo dal Profilo e Worker.

import type { Tessera } from './tipi';

/** Dimensione massima di una ricevuta. */
export const MAX_RICEVUTA = 5 * 1024 * 1024;

/** Tipi ammessi e loro estensione nel bucket. */
export const TIPI_RICEVUTA: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const ERRORE_RICEVUTA = 'La ricevuta deve essere un PDF, JPG, PNG o WebP fino a 5 MB.';

/** Quota annuale per tipo di tessera, in euro. */
export const IMPORTI: Record<Tessera, number> = { partecipante: 15, sostenitore: 10 };

export type ModoPagamento = 'bonifico' | 'paypal';
export type StatoRinnovo = 'da_controllare' | 'registrato' | 'scartato';

/** Causale del bonifico o nota del pagamento PayPal. */
export const causale = (tessera: Tessera, nome: string, cognome: string): string =>
  `${tessera === 'sostenitore' ? 'Sostenitore' : 'Partecipante'} - ${nome} ${cognome}`;

/**
 * Nome paypal.me dal testo scritto dal direttivo: il nome da solo oppure il link incollato
 * (paypal.me/nome, www.paypal.com/paypalme/nome, con o senza importo). null se non è valido.
 */
export function nomePaypal(testo: string): string | null {
  let t = testo.trim();
  const link = t.match(/^(?:https?:\/\/)?(?:www\.)?(?:paypal\.me|paypal\.com\/paypalme)\/([^/?#\s]+)/i);
  if (link) t = link[1] ?? '';
  else t = t.replace(/^@/, '');
  return /^[A-Za-z0-9]{1,20}$/.test(t) ? t : null;
}

/** Link paypal.me con l'importo della tessera già scritto. */
export const linkPaypal = (nome: string, tessera: Tessera): string =>
  `https://paypal.me/${nome}/${IMPORTI[tessera]}EUR`;

/** Ultimo rinnovo del socio, come lo vede lui nel Profilo. */
export interface MioRinnovo {
  creato: string;
  tessera: Tessera;
  pagamento: ModoPagamento;
  stato: StatoRinnovo;
  ricevuta_caricata: boolean;
}

/** Rinnovo nell'elenco del direttivo. */
export interface RinnovoDirettivo {
  id: number;
  utente_id: number;
  nome: string;
  cognome: string;
  numero_tessera: string | null;
  scadenza: string | null;
  quota_anno: number | null;
  tessera: Tessera;
  pagamento: ModoPagamento;
  stato: StatoRinnovo;
  ricevuta: boolean;
  creato: string;
  deciso: string | null;
  deciso_da_nome: string | null;
}
