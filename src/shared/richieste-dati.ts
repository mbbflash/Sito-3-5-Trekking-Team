// Tipi delle richieste sui dati personali (change area-socio-arricchita, spec privacy "Richieste sui dati
// personali"): stessi nomi per il socio nel Profilo, per il direttivo nella scheda Richieste e nel registro.

export const TIPI_RICHIESTA = ['cancellazione', 'correzione', 'copia', 'altro'] as const;
export type TipoRichiesta = (typeof TIPI_RICHIESTA)[number];

export const NOME_TIPO: Record<TipoRichiesta, string> = {
  cancellazione: 'Cancellazione',
  correzione: 'Correzione',
  copia: 'Copia completa',
  altro: 'Altro',
};
