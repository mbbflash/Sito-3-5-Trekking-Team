import { pulisciBlocchi, type Blocco, type TipoBlocco } from '../../../../shared/blocchi';

// Blocchi che il direttivo può aggiungere dal pannello "Aggiungi un blocco" (change pagine-modificabili),
// divisi per tipo come nella proposta grafica. `sito` = solo pagine del sito, `uscita` = solo pagine delle uscite.

export type Categoria = 'Testo e foto' | 'Sentiero e uscite' | 'Associazione' | 'Si aggiornano da soli';
export const CATEGORIE: Categoria[] = ['Testo e foto', 'Sentiero e uscite', 'Associazione', 'Si aggiornano da soli'];

export type VoceCatalogo = {
  chiave: string;
  tipo: TipoBlocco;
  nome: string;
  cat: Categoria;
  /** parole per la ricerca, oltre al nome */
  parole: string;
  dove?: 'sito' | 'uscita';
  base: Record<string, unknown>;
};

export const CATALOGO: VoceCatalogo[] = [
  {
    chiave: 'testo',
    tipo: 'testo',
    nome: 'Testo',
    cat: 'Testo e foto',
    parole: 'paragrafo scrivere',
    base: { testo: '' },
  },
  {
    chiave: 'titolo',
    tipo: 'titolo',
    nome: 'Titolo',
    cat: 'Testo e foto',
    parole: 'sezione intestazione',
    base: { testo: '' },
  },
  {
    chiave: 'foto',
    tipo: 'foto',
    nome: 'Foto',
    cat: 'Testo e foto',
    parole: 'immagine',
    base: { url: '', didascalia: '' },
  },
  {
    chiave: 'affiancati',
    tipo: 'affiancati',
    nome: 'Testo e foto',
    cat: 'Testo e foto',
    parole: 'immagine affiancata colonne',
    base: { titolo: '', testo: '', foto: '', didascalia: '' },
  },
  {
    chiave: 'galleria',
    tipo: 'galleria',
    nome: 'Galleria',
    cat: 'Testo e foto',
    parole: 'foto immagini album',
    base: { foto: [] },
  },
  {
    chiave: 'punti',
    tipo: 'punti',
    nome: 'Punti con icona',
    cat: 'Testo e foto',
    parole: 'elenco vantaggi icone',
    base: {
      punti: [
        { icona: 'scarpone', titolo: 'Primo punto', testo: '' },
        { icona: 'calendario', titolo: 'Secondo punto', testo: '' },
        { icona: 'idea', titolo: 'Terzo punto', testo: '' },
      ],
    },
  },
  {
    chiave: 'riquadro',
    tipo: 'riquadro',
    nome: 'Riquadro',
    cat: 'Testo e foto',
    parole: 'avviso attenzione consiglio',
    base: { stile: 'attenzione', icona: 'attenzione', testo: '' },
  },
  {
    chiave: 'pulsante',
    tipo: 'pulsante',
    nome: 'Pulsante',
    cat: 'Testo e foto',
    parole: 'link bottone mappa traccia video',
    base: { testo: 'Apri', url: '' },
  },
  {
    chiave: 'intestazione',
    tipo: 'intestazione',
    nome: 'Intestazione con foto',
    cat: 'Testo e foto',
    parole: 'copertina hero in alto',
    dove: 'sito',
    base: { titolo: 'Titolo della pagina', testo: '', foto: '/img/fascia-crinale.jpg', fuoco: '40% 45%', pulsanti: [] },
  },
  {
    chiave: 'fascia',
    tipo: 'fascia',
    nome: 'Fascia fotografica',
    cat: 'Testo e foto',
    parole: 'foto larga banda',
    dove: 'sito',
    base: { foto: '/img/fascia-valle.jpg', fuoco: '45% 62%', testo: '' },
  },
  {
    chiave: 'separatore',
    tipo: 'separatore',
    nome: 'Separatore',
    cat: 'Testo e foto',
    parole: 'linea riga',
    base: {},
  },
  {
    chiave: 'grafica',
    tipo: 'grafica',
    nome: 'Grafica',
    cat: 'Sentiero e uscite',
    parole: 'montagne sentiero bosco segnavia disegno',
    base: { nome: 'montagne' },
  },
  {
    chiave: 'dati',
    tipo: 'dati',
    nome: 'Dati tecnici',
    cat: 'Sentiero e uscite',
    parole: 'durata quota difficoltà dislivello',
    dove: 'uscita',
    base: { durata: '', quota_max: '', quota_min: '' },
  },
  {
    chiave: 'traccia',
    tipo: 'traccia',
    nome: 'Traccia GPX',
    cat: 'Sentiero e uscite',
    parole: 'gpx percorso profilo altimetrico mappa dislivello',
    dove: 'uscita',
    base: { file: '', nome_file: '', profilo: [] },
  },
  {
    chiave: 'persone',
    tipo: 'persone',
    nome: 'Persone',
    cat: 'Associazione',
    parole: 'direttivo membri presidente',
    dove: 'sito',
    base: { titolo: 'Comitato direttivo', persone: [{ nome: 'Nome Cognome', ruolo: 'Ruolo', foto: '' }] },
  },
  {
    chiave: 'domande',
    tipo: 'domande',
    nome: 'Domande',
    cat: 'Associazione',
    parole: 'faq risposte',
    dove: 'sito',
    base: { domande: [{ d: 'Nuova domanda?', r: '' }] },
  },
  {
    chiave: 'convenzioni',
    tipo: 'convenzioni',
    nome: 'Convenzioni',
    cat: 'Associazione',
    parole: 'sconti partner negozi',
    dove: 'sito',
    base: { schede: [{ nome: 'Nome del partner', offerta: '', come: 'Mostra la tessera.' }] },
  },
  {
    chiave: 'contatti',
    tipo: 'contatti',
    nome: 'Contatti',
    cat: 'Associazione',
    parole: 'email telefono social canali',
    dove: 'sito',
    base: { email: 'trequintitrekking@gmail.com', canali: [] },
  },
  {
    chiave: 'invito',
    tipo: 'invito',
    nome: 'Invito socio',
    cat: 'Associazione',
    parole: 'diventa socio iscriviti tessera',
    dove: 'sito',
    base: {
      titolo: 'Cammina con noi',
      testo: 'La tessera comprende l’assicurazione per tutte le escursioni.',
      pulsante: 'Diventa socio',
      url: '/associazione#adesione',
    },
  },
  {
    // change sostienici-donazioni
    chiave: 'donazione',
    tipo: 'donazione',
    nome: 'Donazione',
    cat: 'Associazione',
    parole: 'dona bonifico iban causale sostienici',
    dove: 'sito',
    base: { causale: 'Donazione liberale Tre Quinti Trekking APS - tuo codice fiscale', nota: '' },
  },
  {
    chiave: 'prossima',
    tipo: 'automatico',
    nome: 'Prossima uscita',
    cat: 'Si aggiornano da soli',
    parole: 'cartello calendario',
    dove: 'sito',
    base: { cosa: 'prossima', titolo: 'La prossima uscita' },
  },
  {
    chiave: 'successive',
    tipo: 'automatico',
    nome: 'Uscite successive',
    cat: 'Si aggiornano da soli',
    parole: 'calendario programma',
    dove: 'sito',
    base: { cosa: 'successive', titolo: 'Gli eventi successivi' },
  },
  {
    chiave: 'ultima',
    tipo: 'automatico',
    nome: 'Ultima escursione',
    cat: 'Si aggiornano da soli',
    parole: 'archivio passata',
    dove: 'sito',
    base: { cosa: 'ultima', titolo: 'Ultima escursione' },
  },
  {
    chiave: 'numeri',
    tipo: 'automatico',
    nome: 'Numeri',
    cat: 'Si aggiornano da soli',
    parole: 'soci presenze anni statistiche',
    dove: 'sito',
    base: { cosa: 'numeri', titolo: '' },
  },
];

/** Voci del pannello per il tipo di pagina, filtrate dalla ricerca. */
export function vociPer(sito: boolean, cerca = ''): VoceCatalogo[] {
  const q = cerca.trim().toLowerCase();
  return CATALOGO.filter((v) => !v.dove || v.dove === (sito ? 'sito' : 'uscita')).filter(
    (v) => !q || (v.nome + ' ' + v.parole).toLowerCase().includes(q),
  );
}

export const nuovoDa = (v: VoceCatalogo, sito: boolean): Blocco =>
  pulisciBlocchi([{ tipo: v.tipo, ...structuredClone(v.base) }], sito)[0] as Blocco;

/** Nome del blocco nell'etichetta sopra il blocco scelto e nel pannello Impostazioni. */
export function nomeBlocco(b: Blocco): string {
  if (b.tipo === 'automatico') return CATALOGO.find((v) => v.chiave === b.cosa)?.nome ?? 'Automatico';
  if (b.tipo === 'adesione') return 'Modulo di adesione';
  return CATALOGO.find((v) => v.tipo === b.tipo)?.nome ?? b.tipo;
}
