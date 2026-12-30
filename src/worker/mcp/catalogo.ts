import { LETTURE } from './letture';
import { SCRITTURE } from './scritture';
import { del, get, ID, post, put, type Esclusa, type Strumento } from './tipi';

export type { Annulla, Area, Chiamata, Esclusa, Lettore, Livello, Strumento } from './tipi';

// Catalogo unico del connettore per assistenti AI (change connettore-mcp-direttivo, design decisione 2).
// Ogni rotta del pannello del direttivo (/api/admin/*) sta qui: o dentro uno strumento, con il suo livello, o tra le
// escluse con il motivo. Il test tests/unit/connettore-catalogo.test.ts confronta questo elenco con le rotte vere
// dell'app: una rotta nuova del pannello senza una riga qui fa fallire `npm run check`.
//
// Come aggiungere una rotta nuova del pannello:
// 1. se è una lettura, aggiungila a uno strumento della sua area in letture.ts (o a uno nuovo) con `richiesta`;
// 2. se è una scrittura, mettila in scritture.ts con il livello giusto (vedi `Livello` in tipi.ts): una scrittura
//    dice come si annulla (`annulla`, o `annulla: { no: motivo }`), un'importante o un'irreversibile ha il
//    `riepilogo` di cosa succederà;
// 3. se non deve passare dal connettore, mettila in `ESCLUSE` qui sotto con il motivo.
// La documentazione che l'assistente legge (guide.ts) si costruisce da questo stesso elenco.

export const STRUMENTI: readonly Strumento[] = [...LETTURE, ...SCRITTURE];

/** Rotte del pannello che il connettore non usa mai, con il motivo (spec connettore-mcp "Azioni escluse"). */
export const ESCLUSE: readonly Esclusa[] = [
  { ...post(`/soci/${ID}/reset`), motivo: 'password: solo dal pannello' },
  { ...del(`/soci/${ID}/collegamenti/google`), motivo: 'collegamento Google: solo dal pannello' },
  { ...post('/email-prova'), motivo: "manda un'email a un indirizzo qualsiasi: solo dal pannello" },
  { ...get(`/eventi/${ID}/diretta`), motivo: 'collegamento in diretta (WebSocket) del telefono al ritrovo' },
  { ...get('/richieste/:id/ricevuta'), motivo: 'file della ricevuta: si apre dal pannello' },
  { ...get(`/rinnovi/${ID}/ricevuta`), motivo: 'file della ricevuta: si apre dal pannello' },
  { ...post('/foto'), motivo: 'caricamento di un file: dal pannello' },
  { ...post('/tracce'), motivo: 'caricamento di un file: dal pannello' },
  {
    ...post(`/eventi/${ID}/pagina`),
    motivo: "salvataggio diretto dell'editor: dal connettore si passa da bozza e pubblica",
  },
  { ...get('/connettore'), motivo: 'card del connettore stesso: solo dal sito' },
  {
    ...post(`/connettore/modifiche/${ID}/annulla`),
    motivo: 'pulsante Annulla della card; l’assistente usa annulla_modifica',
  },
  { ...del('/connettore/collegamenti'), motivo: 'scollegare gli assistenti: solo dal sito' },
  // ricevute (change ricevute-direttivo, spec ricevute "Ricevute e connettore per assistenti AI")
  {
    ...get(`/ricevute/socio/${ID}`),
    motivo: 'codice fiscale e indirizzo dal Libro Soci: solo nel modulo del pannello',
  },
  { ...post('/ricevute/anteprima'), motivo: 'PDF della ricevuta: si guarda dal pannello' },
  { ...post('/ricevute'), motivo: 'emissione di una ricevuta fiscale: solo dal pannello, dopo l’anteprima' },
  { ...get(`/ricevute/${ID}/pdf`), motivo: 'PDF con codice fiscale e firma: si scarica dal pannello' },
  { ...post(`/ricevute/${ID}/annulla`), motivo: 'annullamento di una ricevuta: solo dal pannello' },
  { ...get('/ricevute/impostazioni'), motivo: 'firma e presidente: solo dal pannello' },
  { ...put('/ricevute/impostazioni'), motivo: 'firma e presidente: solo dal pannello' },
  { ...get('/ricevute/firma'), motivo: 'immagine della firma del presidente: mai dal connettore' },
  { ...put('/ricevute/firma'), motivo: 'immagine della firma del presidente: mai dal connettore' },
  { ...del('/ricevute/firma'), motivo: 'immagine della firma del presidente: mai dal connettore' },
  // change avvisi-chiavi-in-scadenza
  { ...get('/avvisi-tecnici'), motivo: 'indirizzi email di chi riceve gli avvisi tecnici: solo dal pannello' },
  { ...put('/avvisi-tecnici'), motivo: 'chi riceve gli avvisi e quando scadono le chiavi: solo dal pannello' },
  // change calendario-direttivo
  { ...get('/calendario-direttivo'), motivo: 'indirizzi email di chi è invitato alle uscite: solo dal pannello' },
  { ...put('/calendario-direttivo'), motivo: 'chi è invitato alle uscite e in quale calendario: solo dal pannello' },
  { ...get('/impostazioni/email'), motivo: 'limite di invio della casella del sito: solo dal pannello' },
  { ...put('/impostazioni/email'), motivo: 'limite di invio della casella del sito: solo dal pannello' },
];

/** Strumenti che il connettore espone oggi: quelli con `richiesta`. */
export const strumentiAttivi = (): Strumento[] => STRUMENTI.filter((x) => x.richiesta);
