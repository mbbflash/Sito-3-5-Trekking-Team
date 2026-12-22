// CSV dell'elenco iscritti del direttivo (spec gestione-direttivo "Iscritti a un'uscita"), in un modulo senza JSX
// per poterlo provare nei test unitari.

import { cellaCsv } from '../../../shared/csv';
import type { Iscritto } from '../../tipi';

/** Stato (iscritto, in coda, disdetto...) come compare nel CSV. */
export const statoIscritto = (x: Iscritto): string =>
  x.disdetto
    ? 'disdetto'
    : x.in_attesa
      ? `in attesa (${x.posizione ?? ''})`
      : x.conferma_entro || x.da_verificare
        ? 'da confermare'
        : x.subentrato
          ? 'subentrato'
          : 'iscritto';

/** CSV dell'elenco iscritti (separatore `;`, BOM aggiunto al download). */
export function csvIscritti(tutti: Iscritto[]): string {
  return (
    'Nome;Email;Telefono;Ospite;Auto;Posti auto;Partenza;Note;Uscite fatte;Parto da;Contatto di emergenza;Telefono emergenza;Presente;Nota direttivo;Stato\n' +
    tutti
      .map((x) =>
        [
          x.nome,
          x.email,
          x.telefono,
          x.ospite ? 'sì' : 'no',
          x.auto ? 'sì' : 'no',
          x.posti_auto,
          x.partenza ? 'sì' : 'no',
          (x.note ?? '').replace(/\n/g, ' '),
          x.uscite_fatte ?? 0,
          x.zona_partenza ?? '',
          x.emergenza_nome ?? '',
          x.emergenza_telefono ?? '',
          x.assente ? 'no' : 'sì',
          (x.nota_direttivo ?? '').replace(/\n/g, ' '),
          statoIscritto(x),
        ]
          .map(cellaCsv)
          .join(';'),
      )
      .join('\n')
  );
}
