// Schede dei soci, come sAvvisi, sUscite, sMie, sProponi, sDocumenti e sProfilo del sito storico.
// Una scheda per file in schede/ (change componenti-divisi); questo file le raccoglie, così main.tsx le carica
// tutte insieme in un solo pezzo a parte come prima.

export { SenzaRete } from './schede/comuni';
export { Bacheca } from './schede/Bacheca';
export { UsciteSoci } from './schede/Uscite';
export { MieUscite, Traguardi } from './schede/MieUscite';
export { Proponi } from './schede/Proponi';
export { Profilo } from './schede/Profilo';
