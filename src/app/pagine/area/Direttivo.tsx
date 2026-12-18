// Pannello del direttivo (change migrazione-stack, fase 2, task 3.5), come sRichieste, sSoci, sGestUscite e
// sGestContenuti del sito storico. Le regole sui permessi restano nel Worker: qui c'è solo l'interfaccia.
// Una schermata per file in direttivo/ (change componenti-divisi); questo file le raccoglie, così main.tsx le carica
// tutte insieme in un solo pezzo a parte come prima.
import './area-soci-nuove.css';

export { Richieste } from './direttivo/Richieste';
export { Soci } from './direttivo/Soci';
export { prossimaUscita, GestioneUscite } from './direttivo/Uscite';
export { Contenuti } from './direttivo/Contenuti';
