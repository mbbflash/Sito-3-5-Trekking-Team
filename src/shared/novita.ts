// Testo delle notifiche della campanella del direttivo (change strumenti-direttivo, spec registro-direttivo).
// Solo titolo dell'uscita, nome breve e totali: niente email, telefoni o note.

export interface IscrizioneNuova {
  titolo: string;
  nome: string | null;
  in_attesa: number;
  totale: number;
}

export interface Novita {
  adesso: string;
  iscrizioni: IscrizioneNuova[];
  richieste: number;
  proposte: number;
  /** nuove richieste sui dati personali, solo il numero (change area-socio-arricchita) */
  dati?: number;
  /** rinnovi della tessera con ricevuta da controllare, solo il numero (change rinnovo-con-ricevuta) */
  rinnovi?: number;
}

const plurale = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;

/** Righe delle novità, una per iscrizione più le richieste e le proposte. */
export function righeNovita(d: Novita): string[] {
  const righe = d.iscrizioni.map((i) =>
    i.in_attesa
      ? `${i.titolo}: ${i.nome ?? 'qualcuno'} in lista d'attesa`
      : `${i.titolo}: ${i.nome ?? 'qualcuno'} si è iscritto, ${plurale(i.totale, 'iscritto', 'iscritti')}`,
  );
  if (d.richieste) righe.push(plurale(d.richieste, 'nuova richiesta di adesione', 'nuove richieste di adesione'));
  if (d.proposte) righe.push(plurale(d.proposte, 'nuova proposta di uscita', 'nuove proposte di uscita'));
  if (d.rinnovi) righe.push(plurale(d.rinnovi, 'nuovo rinnovo da controllare', 'nuovi rinnovi da controllare'));
  if (d.dati) righe.push(plurale(d.dati, 'nuova richiesta sui dati personali', 'nuove richieste sui dati personali'));
  return righe;
}

/** Una sola notifica per controllo: con una novità il titolo è l'uscita, con più novità il conteggio. */
export function notificaNovita(d: Novita): { titolo: string; corpo: string } | null {
  const righe = righeNovita(d);
  if (!righe.length) return null;
  const sola = d.iscrizioni.length === 1 && righe.length === 1 ? d.iscrizioni[0] : undefined;
  if (sola) return { titolo: sola.titolo, corpo: righe[0]?.slice(sola.titolo.length + 2) ?? '' };
  if (righe.length === 1) return { titolo: 'Tre Quinti, direttivo', corpo: righe[0] ?? '' };
  return { titolo: `Tre Quinti: ${righe.length} novità`, corpo: righe.slice(0, 8).join('\n') };
}
