// Informativa privacy del quiz della serata (change privacy-senza-terzi): separata da quella del sito, per scelta di
// Matteo, perché il quiz è attivo poche volte l'anno e tratta dati diversi. Testi fissi scritti da noi, in HTML.

export const INFORMATIVA_QUIZ_AGGIORNATA = '16 dicembre 2026';
export const INFORMATIVA_QUIZ: [string, string[]][] = [
  [
    'Chi tratta i tuoi dati',
    [
      'Titolare del trattamento è <b>Tre Quinti Trekking APS</b>, 55100 Lucca, C.F. 92073950468. Per qualsiasi domanda sui tuoi dati scrivi a <a href="mailto:trequintitrekking@gmail.com">trequintitrekking@gmail.com</a> oppure alla PEC <a href="mailto:trequintitrekking@pec.it">trequintitrekking@pec.it</a>.',
    ],
  ],
  [
    'Quali dati e perché',
    [
      "Il quiz si gioca solo durante le serate dell'associazione, con il codice dato in sala. Per giocare scegli un nome, che può benissimo essere un soprannome, e un avatar; a fine partita, se vuoi, scrivi dove vorresti camminare il prossimo anno (la meta). Il sito registra le tue risposte e calcola punteggio e classifica.",
      'Servono solo a far funzionare il gioco a cui scegli di partecipare (art. 6.1.b del GDPR). Non ti chiediamo email, telefono né altri dati, e non usiamo i dati del quiz per pubblicità o profilazione.',
    ],
  ],
  [
    'Dove finiscono e per quanto',
    [
      'A fine partita la classifica (nome in gioco, punteggio, risposte giuste ed eventuale riconoscimento) viene salvata nel database del sito e copiata nel foglio Google del quiz, che possono aprire solo gli organizzatori.',
      'Durante la partita nome, avatar, meta e risposte stanno nel server del gioco; dopo la chiusura della partita restano lì al massimo <b>30 giorni</b>, il tempo per salvare la classifica, poi si cancellano da soli (subito, se la partita viene cancellata).',
      'Nel database del sito i risultati, meta compresa, restano <b>2 anni</b>, poi la pulizia automatica li cancella. Dal foglio Google li cancellano a mano gli organizzatori entro lo stesso termine.',
    ],
  ],
  [
    'Cookie e dati sul telefono',
    [
      "Il quiz usa solo il cookie tecnico <b>tq_quiz</b>, valido 24 ore, che ricorda che hai inserito il codice della serata e contiene un numero casuale del telefono, che serve solo a limitare i giocatori per telefono. Sul telefono salva il gettone della partita, l'avatar e la scelta di tenere l'audio acceso o spento, così puoi rientrare se chiudi la pagina. Non ci sono cookie di profilazione né servizi di terzi: caratteri, immagini e suoni arrivano dal sito stesso.",
    ],
  ],
  [
    'A chi affidiamo i dati',
    [
      "<b>Cloudflare</b> ospita il quiz e il database come responsabile del trattamento, con clausole contrattuali standard per gli eventuali trasferimenti fuori dall'Unione europea. <b>Google</b> ospita il foglio dei risultati. I dati non vengono venduti né ceduti ad altri.",
    ],
  ],
  [
    'I tuoi diritti',
    [
      "Puoi chiedere in ogni momento di vedere i tuoi dati, correggerli, cancellarli, limitarne l'uso o opporti al trattamento. Basta scrivere a uno degli indirizzi qui sopra.",
      'Se ritieni che i tuoi dati non siano trattati correttamente puoi presentare reclamo al Garante per la protezione dei dati personali (<a href="https://www.garanteprivacy.it" target="_blank" rel="noopener">garanteprivacy.it</a>).',
    ],
  ],
];
