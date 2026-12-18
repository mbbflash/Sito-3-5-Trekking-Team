// Aiuti comuni alle schede dei soci: errori, stato di caricamento, avviso senza rete.
// Diviso da Schede.tsx senza cambiare nulla (change componenti-divisi).
import { ErroreApi } from '../../../api';
import { Messaggio } from '../../../componenti/Pagina';

export const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

/** Senza rete le azioni che modificano dati restano disattivate (spec pwa, "Area soci offline"). */
export function SenzaRete({ cosa }: { cosa: string }) {
  return <p className="meta senza-rete">Serve la connessione a internet per {cosa}.</p>;
}

export function Stato({ q }: { q: { isPending: boolean; isError: boolean; error: Error | null } }) {
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error?.message ?? 'Errore'} />;
  return null;
}
