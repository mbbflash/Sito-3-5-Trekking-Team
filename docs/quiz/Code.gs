// Copia dello script del foglio del quiz (change quiz-annuale). Lo script vero vive nell'editor Apps Script del foglio:
// questa copia serve come riferimento e non contiene il PIN (resta CAMBIAMI). Domande di esempio senza nomi di soci.

/**
 * QUIZ ANNUALE 3/5 - Collegamento Google Sheet (Apps Script)
 *
 * Il gioco live gira su Firebase. Questo script serve per:
 *  - verificare il PIN organizzatori (il PIN sta SOLO qui nel foglio, non nel sito pubblico)
 *  - caricare / salvare le domande dalla scheda "Domande"
 *  - salvare classifica finale e mete 2027 nella scheda "Risultati"
 *
 * Installazione: vedi README.md (Estensioni > Apps Script, esegui setup, distribuisci come App web).
 */

// ======================================================================
// PIN ORGANIZZATORI: scrivilo qui sotto al posto di CAMBIAMI (tra apici).
// Deve essere uguale ad adminPin su Firebase. Non salvarlo su GitHub.
var PIN = 'CAMBIAMI';
// ======================================================================

var LETTERS = ['A', 'B', 'C', 'D'];

// ID del Google Sheet usato come archivio (dall'URL del foglio, tra /d/ e /edit).
// Così lo script funziona anche se non è stato creato dentro quel foglio.
var SPREADSHEET_ID = '1KfMQ7rBEVwIf_1U1R5OAh7y59-za-hPy1ZOID_cp0kA';

function ss_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

var SEED_QUESTIONS = [
  [
    'Storia',
    'In che anno è nata la community di Tre Quinti Trekking?',
    '2016',
    '2018',
    '2020',
    '2021',
    'B',
    'Dal 2018 condividiamo sentieri, fatica e risate, creando legami che sono diventati vere amicizie!',
  ],
  [
    'Escursioni 2026',
    "Qual è stata l'ultima escursione in calendario a novembre 2026 prima della cena?",
    'Monte Sagro',
    'Monte Fiocca (21/11/2026)',
    'Monte Forato',
    'Monte Matanna',
    'B',
    "Il 21 novembre 2026 il gruppo ha salutato l'autunno sulle pendici del Monte Fiocca nelle Alpi Apuane!",
  ],
  [
    'Vita Associativa',
    'Quanto costa la tessera annuale di Socio Partecipante (comprensiva di assicurazione)?',
    '10 €',
    '15 €',
    '20 €',
    '25 €',
    'B',
    "Le escursioni sono sempre gratuite: l'unico costo annuale è la tessera partecipante da 15 €, mentre quella sostenitore costa 10 €.",
  ],
  [
    'Associazione',
    "Quale ente fornisce l'assicurazione RC e Infortuni ai soci tramite l'affiliazione di Tre Quinti?",
    'CAI',
    'FIE',
    'AICS',
    'UISP',
    'C',
    "Grazie all'affiliazione con AICS (Associazione Italiana Cultura Sport) ogni socio partecipante ha assicurazione RC, infortuni e sconti dedicati.",
  ],
  [
    'Filosofia',
    'Chi è l\'autore della celebre citazione in home page tratta dal libro "Tre lune nelle scarpe"?',
    'Paolo Cognetti',
    'Mauro Corona',
    'Marco Saverio Lo Perfido',
    'Reinhold Messner',
    'C',
    "Un inno ai viaggi fatti insieme agli amici e al legame ancestrale con l'ambiente naturale che ci circonda.",
  ],
  [
    'Alpi Apuane 2026',
    'Quale grande vetta delle Alpi Apuane è stata conquistata dal gruppo il 31 maggio 2026?',
    'Monte Tambura',
    'Pania della Croce',
    'Monte Altissimo',
    'Monte Procinto',
    'B',
    "La 'Regina delle Apuane' ha regalato panorami spettacolari nell'uscita di fine maggio 2026!",
  ],
  [
    'Regolamento',
    'In quanti livelli di difficoltà vengono classificate le escursioni sul sito di Tre Quinti?',
    '2 livelli',
    '3 livelli (Facile, Media, Difficile)',
    '4 livelli',
    '5 livelli',
    'B',
    'Facile, Media e Difficile: così chiunque può scegliere il percorso adatto al proprio passo e iniziare in sicurezza.',
  ],
  [
    'Organizzazione',
    'Come vengono organizzati i punti di ritrovo e i passaggi auto dopo la chiusura del form Google?',
    'Solo via email',
    'Sulla chat Telegram o privatamente',
    'Con sorteggio alla partenza',
    'Tramite autobus privato',
    'B',
    'Condividiamo i posti auto dalle principali città per includere tutti, anche chi non è automunito!',
  ],
  [
    'Appennino 2026',
    "Il 21 giugno 2026 l'escursione tra Foce di Campolino ha portato il gruppo fino a quale lago appenninico?",
    'Lago Santo',
    'Lago Scaffaiolo',
    'Lago Nero',
    'Lago della Ninfa',
    'C',
    "Un grande classico dell'Appennino pistoiese: Foce di Campolino e il suggestivo Lago Nero!",
  ],
  [
    'Chi Siamo',
    'Qual è lo spirito dichiarato di Tre Quinti Trekking nella pagina Associazione?',
    'Agenzia di guide alpine professioniste',
    'Accompagnatori che credono in un approccio sociale della montagna',
    'Club competitivo di skyrunning',
    'Associazione di soli alpinisti esperti',
    'B',
    'Non siamo guide ambientali o alpine, ma compagni di viaggio mossi dalla curiosità, dalla lentezza e dal piacere di camminare insieme.',
  ],
  [
    'Tre Quinti',
    "Quante persone in totale hanno partecipato quest'anno alle nostre escursioni?",
    '47',
    '94',
    '55',
    '64',
    'A',
    'DA VERIFICARE: imposta la risposta giusta in colonna G',
  ],
  [
    'Tre Quinti',
    "Qual è l'ultima parola che dice chi guida il gruppo a fine escursione?",
    'Via!',
    'A presto',
    'Mai più',
    'È stato bello',
    'A',
    'DA VERIFICARE: imposta la risposta giusta in colonna G',
  ],
  [
    'Tre Quinti',
    "Quanti amici a 4 zampe abbiamo avuto quest'anno nelle nostre escursioni?",
    '4',
    '3',
    '5',
    '2',
    'A',
    'DA VERIFICARE: imposta la risposta giusta in colonna G',
  ],
];

function setup() {
  var ss = ss_();
  var q = ensureSheet_(ss, 'Domande', [
    'categoria',
    'domanda',
    'A',
    'B',
    'C',
    'D',
    'corretta (A-D)',
    'nota "Lo sapevi?"',
  ]);
  if (q.getLastRow() < 2) q.getRange(2, 1, SEED_QUESTIONS.length, 8).setValues(SEED_QUESTIONS);
  ensureSheet_(ss, 'Risultati', [
    'data',
    'evento',
    'posizione',
    'socio',
    'punteggio',
    'corrette',
    'risposte date',
    'riconoscimento',
    'meta 2027',
  ]);
  var f1 = ss.getSheetByName('Foglio1');
  if (f1 && f1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(f1);
}

function ensureSheet_(ss, name, headers) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function doGet() {
  return json_({
    ok: true,
    service: 'quiz-annuale-3-5',
    version: 5,
    sheet: ss_().getName(),
    pinConfigured: pinConfigured_(),
  });
}

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var pinCheck = checkPin_(b.pin);
    if (!pinCheck.ok) {
      Utilities.sleep(800); // rallenta i tentativi a caso
      return json_(pinCheck);
    }
    switch (b.action) {
      case 'checkPin':
        return json_({ ok: true });
      case 'getQuestions':
        return json_({ ok: true, questions: readQuestions_() });
      case 'saveQuestions':
        return json_(saveQuestions_(b.questions || []));
      case 'saveResults':
        return json_(saveResults_(b));
    }
    return json_({ ok: false, error: 'Azione sconosciuta' });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function pinConfigured_() {
  var placeholder = ['CAMBI', 'AMI'].join(''); // scritto a pezzi apposta: non sostituirlo
  return String(PIN).trim() !== '' && String(PIN).trim() !== placeholder;
}

function checkPin_(pin) {
  if (!pinConfigured_())
    return { ok: false, error: 'PIN non impostato: scrivilo nella variabile PIN in cima allo script' };
  if (String(pin || '').trim() !== String(PIN).trim()) return { ok: false, error: 'PIN errato' };
  return { ok: true };
}

function readQuestions_() {
  var vals = ss_().getSheetByName('Domande').getDataRange().getValues();
  var out = [];
  for (var i = 1; i < vals.length; i++) {
    var r = vals[i];
    if (String(r[1]).trim() === '') continue;
    var c = LETTERS.indexOf(String(r[6]).trim().toUpperCase());
    out.push({
      category: String(r[0] || 'Tre Quinti'),
      text: String(r[1]).trim(),
      options: [String(r[2]), String(r[3]), String(r[4]), String(r[5])],
      correctIndex: c < 0 ? 0 : c,
      note: String(r[7] || ''),
    });
  }
  return out;
}

function saveQuestions_(list) {
  if (!list.length) return { ok: false, error: 'Nessuna domanda' };
  var sh = ss_().getSheetByName('Domande');
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 8).clearContent();
  var rows = list.map(function (q) {
    var o = (q.options || []).concat(['', '', '', '']).slice(0, 4);
    return [
      q.category || 'Tre Quinti',
      q.text || '',
      o[0],
      o[1],
      o[2],
      o[3],
      LETTERS[Number(q.correctIndex) || 0],
      q.note || '',
    ];
  });
  sh.getRange(2, 1, rows.length, 8).setValues(rows);
  return { ok: true };
}

function saveResults_(b) {
  var rows = (b.rows || []).map(function (r) {
    return [new Date(), String(b.eventTitle || '')].concat(r.slice(0, 7));
  });
  if (!rows.length) return { ok: false, error: 'Nessun risultato' };
  var sh = ss_().getSheetByName('Risultati');
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 9).setValues(rows);
  return { ok: true, saved: rows.length };
}
