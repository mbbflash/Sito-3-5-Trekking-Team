import { rotteGiocoDirettivo, rotteGiocoPubbliche, rotteGiocoSoci } from './gioco';
import { rotteIdeeDirettivo, rotteIdeeSoci } from './idee';
import { rotteDiario } from './diario';
import { rotteAmici } from './amici';
import { accodaNovita } from './novita';
import { pulisciBackupFoglioSoci } from './backup-foglio-soci';
import { rotteCalendarioPersonale, rotteCalendarioPubblico } from './calendario-personale';
import { rotteFunzioni } from './funzioni';
import { rotteStagioni } from './stagioni';
import { nuovaApp } from './app';
import { iscrizione, pulisciDatiScaduti } from './iscrizione';
import { rotteRinnoviDirettivo, rotteRinnoviSoci } from './rinnovi';
import { pulisciRicevute, rotteRicevute } from './rotte/ricevute';
import { scadiConferme } from './lista-attesa';
import { pulisciRegistro } from './registro';
import { copiaConfigurata, copiaSuiFogli } from './copia-fogli';
import { sincronizzaSoci } from './soci-foglio';
import { allineaCoda, allineaTutte, configFogliUscite, USCITE_PER_GIRO } from './fogli-uscite';
import { salvaAutoUscite } from './viaggi-auto';
import { pulisciProfili } from './profilo';
import { pulisciRichiesteDati } from './dati-personali';
import { protezioneBeta } from './lib/beta';
import { CorpoTroppoGrande } from './lib/corpo';
import { dominioPrincipale } from './lib/dominio';
import { errore } from './lib/risposte';
import { stessaOrigine } from './comuni';
import { utenteCorrente } from './lib/sessione';
import { richiediLogin, rotteAccesso } from './rotte/autenticazione';
import { rotteDirettivo } from './rotte/direttivo';
import { rotteGoogle } from './rotte/google';
import { rotteInviti, rottePrimoAccesso } from './rotte/inviti';
import { contaChiamate, emailNelGiro, inviaCoda, pulisciInviti } from './inviti';
import { pulisciContatoreEmail } from './lib/email';
import { accodaPromemoria, avvisiDaSpedire, pulisciAvvisi, scadiOspiti } from './avvisi';
import { inviaEmailInCoda, pulisciConferme } from './conferme';
import { inviaAvvisami, pulisciAvvisami } from './avvisami';
import { pulisciComunicazioni } from './comunicazioni';
import { anonimizzaGradimenti } from './gradimento';
import { avvisaErroriNuovi, pulisciErrori, registraErrore, riepilogoSettimanale, rotteErrori } from './errori';
import { rottePagineDirettivo, rottePaginePubbliche } from './rotte/pagine';
import { rottePagineUscite } from './rotte/pagine-uscite';
import { rotteStorico } from './rotte/storico';
import { pulisciVersioni } from './versioni';
import { rottePubbliche } from './rotte/pubbliche';
import { rotteSoci } from './rotte/soci';
import { contaDifferenzeWrapped, pulisciIgnorate, riprovaWrapped } from './wrapped';
import { rotteStatistiche } from './rotte/statistiche';
import { rotteStrumenti } from './rotte/strumenti';
import { inviaPromemoriaPresenze, rottePresenze } from './presenze';
import { rottePresenzeDiretta } from './presenze-diretta';
import { dominioQuiz, rotteImpostazioniQuiz, rotteQuiz } from './quiz/rotte';
import { pulisciRisultatiQuiz } from './quiz/foglio';
import { sistemaCopie } from './copie-database';
import { conMeta, metaPerIndirizzo } from './meta-pagine';
import { mappaDelSito } from './sitemap';
import { contenutoPerIndirizzo, htmlContenuto, llmsFullTxt, llmsTxt, pagineDelSito } from './contenuti-pubblici';
import { conArchivio, spostaArchivio } from './archivio';
import { impostaApp } from './mcp/sito';
import { impostaGestoreMcp } from './mcp/oauth';
import { rotteCollegamento, rotteConnettoreDirettivo, rotteConnettorePubbliche } from './mcp/rotte';
import { serviMcp } from './mcp/server';
import { pulisciConnettore } from './mcp/pulizia';

export { PartitaQuiz } from './quiz/partita';
// arrivi al ritrovo in diretta (change presenze-in-diretta)
export { PresenzeUscita } from './presenze-diretta';

export type { AppEnv } from './app';

// Worker del sito: API in Hono (fase 1 della change migrazione-stack).
// L'ordine di registrazione conta: Hono esegue rotte e middleware nell'ordine in cui sono dichiarati,
// e la prima rotta che risponde ferma la catena. Lo schema è lo stesso del Worker storico:
// rotte pubbliche, poi login obbligatorio, poi cambio password obbligatorio, poi soci, poi direttivo.

// Il frontend non ha script inline; solo `vite dev` ne aggiunge uno per il ricaricamento a caldo.
// Origini esterne: Cloudflare Web Analytics, che Cloudflare aggiunge da solo alle pagine e che manda i dati
// anonimi di visita a /cdn-cgi/rum del sito o a cloudflareinsights.com (change statistiche-cloudflare), e il controllo
// anti-robot Turnstile dei moduli pubblici, con script e riquadro da challenges.cloudflare.com (change moduli-anti-robot).
// base-uri, form-action, object-src e frame-ancestors chiudono gli ultimi spiragli (change sessioni-protette).
const CSP = `default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://challenges.cloudflare.com${
  import.meta.env.DEV ? " 'unsafe-inline'" : ''
}; frame-src 'self' https://challenges.cloudflare.com; connect-src 'self' https://cloudflareinsights.com; img-src 'self' data: blob:; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'`;

// Trusted Types in sola osservazione (change trusted-types-osservazione): il browser non blocca nulla ma segnala le
// scritture di HTML e di indirizzi di script fatte senza la politica "tq" di src/app/fidato.ts; il frontend le porta nel
// registro degli errori. Quando saranno a zero si potrà spostare la regola nella CSP vera.
const CSP_OSSERVAZIONE = "require-trusted-types-for 'script'";

const app = nuovaApp();

// Gli errori del server finiscono anche nel registro degli errori, senza far aspettare la risposta (change errori-e-riepilogo).
app.onError((e, c) => {
  // non è un errore del sito: niente registro (change limiti-moduli-pubblici)
  if (e instanceof CorpoTroppoGrande) return errore('Quello che hai inviato è troppo grande.', 413);
  console.error(e);
  try {
    c.executionCtx.waitUntil(registraErrore(c.env, 'server', e instanceof Error ? e.message : e, c.req.path));
  } catch {
    // senza contesto di esecuzione (test) l'errore resta solo nel log
  }
  return errore('Errore del server.', 500);
});

// Intestazioni di sicurezza su ogni risposta del Worker, comprese protezione beta ed errori (change rinforzi-sicurezza).
// Niente includeSubDomains: gli altri sottodomini di trequintitrekking.it non dipendono da questo sito.
const INTESTAZIONI_SICUREZZA = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};
app.use('*', async (c, next) => {
  await next();
  // un WebSocket accettato (101) non ha intestazioni da aggiungere e non si può ricreare
  if (c.res.status === 101) return;
  // le risposte di ASSETS.fetch hanno intestazioni immutabili: in quel caso si ricrea la risposta
  try {
    for (const [k, v] of Object.entries(INTESTAZIONI_SICUREZZA)) c.res.headers.set(k, v);
  } catch {
    const r = new Response(c.res.body, c.res);
    for (const [k, v] of Object.entries(INTESTAZIONI_SICUREZZA)) r.headers.set(k, v);
    c.res = r;
  }
});

// www. e beta. rimandano al dominio principale, i vecchi indirizzi di Google Sites alle pagine nuove
// (change dominio-principale): prima del quiz, dell'avviso e di ogni rotta.
app.use('*', dominioPrincipale);

// Sul dominio del quiz (change quiz-annuale) passano solo quiz e login del sito, senza basic auth.
app.use('*', dominioQuiz);

// Poi: avviso "Vetta in costruzione" con il pulsante OK davanti al sito in prova (change beta-avviso-costruzione).
app.use('*', protezioneBeta);

// protezione CSRF: si rifiutano le richieste che modificano con un Origin diverso o con Sec-Fetch-Site che dice un altro
// sito; senza nessuna delle due intestazioni (client che non sono browser) passano (vedi stessaOrigine)
app.use('/api/*', async (c, next) => {
  if (c.req.method !== 'GET' && !stessaOrigine(c)) return errore('Origine non valida', 403);
  await next();
});

// Pannello del direttivo: un solo controllo per tutte le rotte /api/admin/*, registrato prima di ogni rotta, così vale
// ovunque la rotta sia registrata più sotto (change permessi-direttivo-in-cima). Copre anche le chiamate interne del
// connettore per assistenti AI. L'utente resta in c.var.io e il login obbligatorio non rilegge la sessione.
app.use('/api/admin/*', async (c, next) => {
  const io = await utenteCorrente(c.req.raw, c.env);
  if (!io) return errore('Accesso richiesto.', 401);
  if (io.cambio_password) return errore('Prima di continuare cambia la password temporanea.', 403);
  if (io.ruolo !== 'direttivo') return errore('Riservato al direttivo.', 403);
  c.set('io', io);
  await next();
});

// dopo ogni modifica riuscita del direttivo, copia sui Fogli della vecchia app senza far aspettare la risposta
// (change strumenti-direttivo); senza FOGLIO_DIRETTIVO_ID non fa nulla
// Il salvataggio automatico delle bozze delle pagine (ogni pochi secondi, change pagine-modificabili) non cambia
// nulla di quello che finisce sui Fogli: non fa ripartire la copia.
// Nemmeno gli arrivi al ritrovo, che vivono solo nel Durable Object dell'uscita (change presenze-in-diretta).
const SENZA_COPIA =
  /^\/api\/admin\/(copia-fogli$|pagine-sito\/[a-z0-9-]+\/bozza$|eventi\/\d+\/pagina\/bozza$|eventi\/\d+\/arrivi$)/;
app.use('/api/admin/*', async (c, next) => {
  await next();
  if (c.req.method !== 'GET' && c.res.ok && !SENZA_COPIA.test(c.req.path) && copiaConfigurata(c.env))
    c.executionCtx.waitUntil(copiaSuiFogli(c.env).catch(() => undefined));
});

// dopo ogni richiesta che scrive aggiorna i fogli Google delle uscite segnate dai trigger del database, senza far
// aspettare la risposta (change fogli-iscritti-uscite e fogli-da-allineare); senza FOGLI_USCITE_CARTELLA non fa nulla
app.use('/api/*', async (c, next) => {
  await next();
  if (c.req.method === 'GET' || c.req.method === 'HEAD' || !configFogliUscite(c.env)) return;
  c.executionCtx.waitUntil(allineaCoda(c.env).catch(() => 0));
});

// avvisi e conferme email appena accodati (subentri, uscite annullate o cambiate, iscrizioni, modifiche, disdette,
// richieste di adesione): partono a risposta pronta, i restanti al giro orario (change avvisi-email-iscritti e
// email-conferme-iscrizioni)
app.use('/api/*', async (c, next) => {
  await next();
  if (avvisiDaSpedire()) c.executionCtx.waitUntil(inviaEmailInCoda(c.env).catch(() => undefined));
});

// Modulo d'iscrizione (change modulo-iscrizione-integrato): POST /api/richiesta, foglio e ricevute.
// Le sue rotte fanno da sole i controlli di origine e ruolo; GET /api/admin/richieste pulisce i dati scaduti e passa avanti.
// Quiz della serata: pagine /quiz, /api/quiz/* con la sua area amministrativa, /api/impostazioni (change quiz-annuale).
rotteQuiz(app);

// connettore per assistenti AI (change connettore-mcp-direttivo): OAuth e /mcp, pubblici e protetti dal token
rotteConnettorePubbliche(app);

app.route('/', iscrizione);

rottePubbliche(app);
rotteGiocoPubbliche(app);
// segnalazioni degli errori dal browser, prima del login (change errori-e-riepilogo)
rotteErrori(app);
rotteCalendarioPubblico(app);
rottePaginePubbliche(app);
rotteAccesso(app);
rotteGoogle(app);
// pagina /primo-accesso dal link dell'email (change email-primo-accesso): pubblica, prima del login obbligatorio
rottePrimoAccesso(app);
richiediLogin(app);
// prima di rotteSoci, che chiude le API dei soci (oltre solo il direttivo)
rotteCalendarioPersonale(app);
// rinnovo della tessera con ricevuta (change rinnovo-con-ricevuta): prima del blocco del direttivo in rotteSoci
rotteRinnoviSoci(app);
// badge speciali e punti del socio (change livelli-badge-sfide): prima della chiusura delle API dei soci
rotteGiocoSoci(app);
// idee votabili, diario e "Porta un amico" (change area-soci-nuove-funzioni): prima della chiusura delle API dei soci
rotteIdeeSoci(app);
rotteDiario(app);
rotteAmici(app);
// collegamento degli assistenti AI e "Dispositivi collegati" (change connettore-mcp-direttivo): solo direttivo
rotteCollegamento(app);
rotteSoci(app);
rotteDirettivo(app);
rotteRinnoviDirettivo(app);
// ricevute di donazione e di quota emesse a mano (change ricevute-direttivo), dietro il loro interruttore
rotteRicevute(app);
rottePagineDirettivo(app);
rottePagineUscite(app);
rotteStorico(app);
rotteStrumenti(app);
rottePresenze(app);
rottePresenzeDiretta(app);
rotteStatistiche(app);
rotteInviti(app);
rotteImpostazioniQuiz(app);
rotteFunzioni(app);
rotteStagioni(app);
rotteGiocoDirettivo(app);
rotteIdeeDirettivo(app);
rotteConnettoreDirettivo(app);

// Il calendario si chiama Eventi: i vecchi indirizzi /uscite e /uscite/<id> rimandano lì con la stessa query
// (change uscite-diventano-eventi). Le schede dell'area soci restano su /area/uscite.
app.on(['GET', 'HEAD'], ['/uscite', '/uscite/*'], (c) => {
  const u = new URL(c.req.url);
  return c.redirect(u.pathname.replace(/^\/uscite/, '/eventi') + u.search, 301);
});

// Mappa del sito per i motori di ricerca, dal database (change anteprima-link-e-ricerca).
app.get('/sitemap.xml', (c) => mappaDelSito(c.env, c.req.url));

// Indice e testo completo per gli assistenti AI, dal database (change sito-leggibile-ai).
app.get('/llms.txt', (c) => llmsTxt(c.env, c.req.url));
app.get('/llms-full.txt', (c) => llmsFullTxt(c.env, c.req.url));

// Fuori da /api/ gli indirizzi senza rotta sono file statici (sw.js, img, assets/...) e li servono gli assets,
// oppure pagine del frontend React (/uscite, /area/...), che ricevono index.html (change migrazione-stack, fase 4).
app.notFound((c) => {
  if (c.req.path.startsWith('/api/')) return errore('Non trovato', 404);
  const pagina =
    (c.req.method === 'GET' || c.req.method === 'HEAD') &&
    !/\.[a-z0-9]+$/i.test(c.req.path) &&
    // in `vite dev` i moduli interni di Vite (/@vite/client, /@react-refresh, ...) non hanno estensione
    !(import.meta.env.DEV && c.req.path.startsWith('/@'));
  return pagina ? paginaApp(c.env, c.req.url) : c.env.ASSETS.fetch(c.req.raw);
});

/**
 * index.html del build con le intestazioni di sicurezza, per qualunque indirizzo del frontend. Titolo, descrizione,
 * anteprima dei link, dati strutturati e stato (404 per le pagine che non esistono) dipendono dall'indirizzo
 * (change anteprima-link-e-ricerca); se il database non risponde parte la pagina semplice.
 */
async function paginaApp(env: Env, indirizzo: string): Promise<Response> {
  // si chiede "/" e non "/index.html", che gli assets reindirizzerebbero a "/"
  const r = await env.ASSETS.fetch(new URL('/', indirizzo));
  const headers = {
    'content-type': 'text/html; charset=utf-8',
    'content-security-policy': CSP,
    'content-security-policy-report-only': CSP_OSSERVAZIONE,
    'x-frame-options': 'DENY',
  };
  if (!r.ok) return new Response(r.body, { status: r.status, headers });
  const m = await metaPerIndirizzo(env, indirizzo).catch((e: unknown) => {
    console.error('metadati della pagina', e);
    return null;
  });
  if (!m) return new Response(r.body, { status: r.status, headers });
  const pagina = conMeta(new Response(r.body, { status: m.stato, headers }), m, indirizzo);
  // testo della pagina per chi non esegue JavaScript, come i lettori AI (change sito-leggibile-ai): solo pagine pubbliche
  if (m.stato !== 200 || m.noindex) return pagina;
  const testo = await Promise.all([contenutoPerIndirizzo(env, indirizzo), pagineDelSito(env)])
    .then(([c, pagine]) => (c ? htmlContenuto(c, pagine) : null))
    .catch((e: unknown) => {
      console.error('testo della pagina', e);
      return null;
    });
  if (!testo) return pagina;
  return new HTMLRewriter()
    .on('#radice', {
      element(e) {
        e.setInnerContent(testo, { html: true });
      },
    })
    .transform(pagina);
}

// il connettore per assistenti AI chiama le rotte del pannello dentro il Worker (change connettore-mcp-direttivo)
impostaApp(app);
impostaGestoreMcp(serviMcp);

/** Deve coincidere con il secondo cron di triggers.crons in wrangler.jsonc. */
const CRON_SOCI = '0 * * * *';

/** Chiamate esterne del riepilogo settimanale oltre alle email (consumi Cloudflare e GitHub, copie, token). */
const LETTURE_RIEPILOGO = 10;

/**
 * Giro orario. Prima i fogli Google (soci, uscite dopo i subentri scaduti dalla lista d'attesa, vecchia app), poi le
 * email in coda (primo accesso, poi conferme e avvisi agli iscritti) con quello che resta delle 50 sottorichieste
 * dell'esecuzione: con tante uscite da allineare partono meno email e le altre aspettano il giro dopo.
 */
async function giroOrario(env: Env): Promise<void> {
  const conta = contaChiamate();
  const [, , , , direttivo] = await Promise.allSettled([
    sincronizzaSoci(env, conta.f),
    // i fogli delle uscite dopo i subentri scaduti dalla lista d'attesa (change fogli-iscritti-uscite): prima la coda
    // dei cambiamenti, poi a turno le altre con quel che resta delle uscite per giro (change fogli-da-allineare)
    scadiConferme(env.DB)
      // prima si liberano anche i posti degli ospiti che non hanno confermato (change ospite-conferma-posto)
      .then(() => scadiOspiti(env))
      .then(() => allineaCoda(env, conta.f))
      .then((n) => allineaTutte(env, conta.f, USCITE_PER_GIRO - n)),
    copiaSuiFogli(env, { subito: true, f: conta.f }),
    // presenze non ancora finite nel foglio Wrapped, una uscita per giro (change wrapped-dal-sito)
    riprovaWrapped(env, conta.f).catch((e: unknown) => {
      console.error('Foglio Wrapped non scritto', e instanceof Error ? e.message : 'errore sconosciuto');
      return 0;
    }),
    // avviso degli errori nuovi e, il lunedì alle 8, riepilogo settimanale (change errori-e-riepilogo): le loro
    // chiamate non passano dal contatore, si contano le email partite più le letture del riepilogo
    avvisaErroriNuovi(env)
      .then(async (n) => {
        const r = await riepilogoSettimanale(env);
        return n + (r > 0 ? r + LETTURE_RIEPILOGO : 0);
      })
      .catch((e: unknown) => {
        console.error('Avviso errori o riepilogo non inviato', e instanceof Error ? e.message : 'errore sconosciuto');
        return LETTURE_RIEPILOGO;
      }),
  ]);
  const altre = direttivo.status === 'fulfilled' ? direttivo.value : LETTURE_RIEPILOGO;
  const max = emailNelGiro(conta.usate() + altre);
  const r = await inviaCoda(env, { max });
  // promemoria delle presenze al direttivo, la mattina dopo le uscite (change registro-presenze)
  const resto = max - r.inviati - r.errori;
  const p = await inviaPromemoriaPresenze(env, { max: resto }).catch((e: unknown) => {
    console.error('Promemoria presenze non inviato', e);
    return { inviati: 0, errori: 0 };
  });
  // avviso all'apertura delle iscrizioni, nell'ora prima (change avvisami-iscrizioni)
  const a = await inviaAvvisami(env, { max: resto - p.inviati - p.errori }).catch((e: unknown) => {
    console.error('Avvisi di apertura non inviati', e);
    return { inviati: 0, errori: 0 };
  });
  // promemoria della sera prima, dalle 17 (change email-conferme-iscrizioni), poi conferme e avvisi agli iscritti
  // rimasti in coda (change avvisi-email-iscritti)
  await accodaPromemoria(env).catch((e: unknown) => console.error('Promemoria non accodati', e));
  // riepilogo "Nuovi eventi" del lunedì per chi l'ha chiesto (change area-soci-nuove-funzioni)
  await accodaNovita(env).catch((e: unknown) => console.error('Riepilogo nuovi eventi non accodato', e));
  await inviaEmailInCoda(env, { max: resto - p.inviati - p.errori - a.inviati - a.errori });
}

/**
 * Pulizia giornaliera dei dati scaduti. Ogni compito va per conto suo (change coda-email-ordinata): l'errore di uno
 * non nasconde gli esiti degli altri e finisce nel registro errori del sito.
 */
async function puliziaGiornaliera(env: Env): Promise<void> {
  const compiti: Record<string, Promise<unknown>> = {
    dati: pulisciDatiScaduti(env),
    inviti: pulisciInviti(env),
    // risultati del quiz tenuti 2 anni nel database (change privacy-senza-terzi)
    quiz: pulisciRisultatiQuiz(env),
    // solleciti e registro del direttivo tenuti 24 mesi (change strumenti-direttivo)
    registro: pulisciRegistro(env.DB),
    // versioni delle pagine: 24 mesi, sempre le ultime 10 di ogni pagina (change storico-pagine)
    versioni: pulisciVersioni(env.DB),
    // auto delle uscite passate salvate per i compagni di viaggio (change area-socio-arricchita)
    auto: salvaAutoUscite(env.DB),
    // contatto di emergenza di chi non è più attivo da 30 giorni (change area-socio-arricchita, soglia-foglio-soci)
    profili: pulisciProfili(env.DB),
    // richieste sui dati personali gestite da più di 24 mesi (change area-socio-arricchita)
    richiesteDati: pulisciRichiesteDati(env.DB),
    // ultime 8 copie settimanali del database in R2 e nel Drive condiviso (change copie-database)
    copie: sistemaCopie(env),
    // copie di sicurezza del foglio soci: tutte per 60 giorni, poi una al mese fino a 24 mesi (change libro-soci-dal-sito)
    backupSoci: pulisciBackupFoglioSoci(env),
    // avvisi email agli iscritti creati da più di 30 giorni (change avvisi-email-iscritti)
    avvisi: pulisciAvvisi(env),
    // richieste di avviso delle uscite passate (change avvisami-iscrizioni)
    avvisami: pulisciAvvisami(env),
    // conferme di disdetta e di adesione create da più di 30 giorni (change email-conferme-iscrizioni)
    conferme: pulisciConferme(env),
    // ore del contatore delle email più vecchie di due giorni (change coda-email-ordinata)
    contatoreEmail: pulisciContatoreEmail(env.DB),
    // voti di gradimento senza più il socio 30 giorni dopo l'uscita (change gradimento-uscite)
    gradimenti: anonimizzaGradimenti(env.DB),
    // registro degli errori del sito: 90 giorni (change errori-e-riepilogo)
    errori: pulisciErrori(env.DB),
    // comunicazioni del direttivo inviate dal sito da più di 30 giorni (change comunicazioni-dal-sito)
    comunicazioni: pulisciComunicazioni(env),
    // differenze del foglio Wrapped per la card della scheda Uscite, ignorate tenute 24 mesi (change wrapped-dal-sito)
    wrapped: contaDifferenzeWrapped(env),
    wrappedIgnorate: pulisciIgnorate(env.DB),
    // registro del connettore per assistenti AI 12 mesi, conferme scadute, collegamenti oltre 30 giorni
    // (change connettore-mcp-direttivo)
    connettore: pulisciConnettore(env),
    // ricevute oltre i 10 anni e firme del presidente non più usate (change ricevute-direttivo)
    ricevute: pulisciRicevute(env),
  };
  const nomi = Object.keys(compiti);
  const esiti = await Promise.allSettled(Object.values(compiti));
  const riepilogo: Record<string, unknown> = {};
  for (const [i, e] of esiti.entries()) {
    const nome = nomi[i] ?? String(i);
    if (e.status === 'fulfilled') riepilogo[nome] = e.value;
    else {
      const messaggio = e.reason instanceof Error ? e.reason.message : 'errore sconosciuto';
      riepilogo[nome] = 'errore';
      console.error(`Pulizia giornaliera: ${nome} non riuscito`, messaggio);
      await registraErrore(env, 'server', `Pulizia giornaliera, ${nome}: ${messaggio}`, '').catch(() => false);
    }
  }
  console.log('Pulizia dati scaduti', JSON.stringify(riepilogo));
}

/** Copia dei file nel bucket europeo, finché ne mancano (change archivio-in-ue). */
async function spostaFile(env: Env): Promise<void> {
  if (!env.FOTO_PRECEDENTE) return;
  const r = await spostaArchivio(env.DB, env.FOTO, env.FOTO_PRECEDENTE);
  if (r.copiati) console.log('Archivio dei file', JSON.stringify(r));
}

export default {
  // le rotte vedono un archivio solo anche durante il passaggio al bucket europeo (change archivio-in-ue)
  fetch: (richiesta, env, ctx) => app.fetch(richiesta, conArchivio(env), ctx),
  // pulizia giornaliera dei dati scaduti (triggers.crons in wrangler.jsonc, change privacy-e-statuto)
  // sincronizzazione oraria con il foglio soci (change sincronizzazione-soci): non fa nulla senza i secret
  scheduled(controllo, env, ctx) {
    // ogni ora scadono anche le conferme dei subentri dalla lista d'attesa (change lista-attesa)
    // e partono le email di primo accesso rimaste in coda (change email-primo-accesso)
    if (controllo.cron === CRON_SOCI) {
      ctx.waitUntil(giroOrario(conArchivio(env)));
      ctx.waitUntil(
        spostaFile(env).catch((e: unknown) =>
          console.error('Archivio dei file non copiato', e instanceof Error ? e.message : 'errore sconosciuto'),
        ),
      );
    } else ctx.waitUntil(puliziaGiornaliera(conArchivio(env)));
  },
} satisfies ExportedHandler<Env>;
