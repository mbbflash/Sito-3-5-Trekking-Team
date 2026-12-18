// Aiuti comuni alla finestra degli iscritti.
// Diviso da IscrittiDirettivo.tsx senza cambiare nulla (change componenti-divisi).
import { ErroreApi } from '../../../api';

export const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
