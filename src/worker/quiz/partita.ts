import { DurableObject } from 'cloudflare:workers';
import {
  applica,
  classifica,
  condiviso,
  daGiocatoreZ,
  daRegiaZ,
  leggi,
  limitaSecondi,
  MESSAGGIO_MAX,
  nuovaPartita,
  riconoscimenti,
  vistaGiocatore,
  vistaRegia,
  vistaSchermo,
  type Azione,
  type Condiviso,
  type DalServer,
  type Domanda,
  type Riconoscimento,
  type RigaClassifica,
  type Ruolo,
  type StatoPartita,
  type Vista,
} from '../../shared/quiz';
import { sessioneValida, type DatiSessione } from '../lib/sessione';

// Durable Object di una partita del quiz (change quiz-annuale, design "Durable Object PartitaQuiz").
// Un oggetto per partita, nome "partita-<id>". Tiene lo stato in memoria e nello storage, calcola tempi e punti
// con l'orologio del server e manda a ogni connessione la vista del suo ruolo dopo ogni cambio.
// I WebSocket usano l'ibernazione: chi è connesso non tiene sveglio l'oggetto tra un messaggio e l'altro.

interface Legame {
  ruolo: Ruolo;
  giocatore?: string;
  /** giocatore: telefono dal cookie del codice; regia: utente del sito (change quiz-sicuro) */
  dispositivo?: string;
  utente?: number;
  /** regia: impronta della sessione con cui si è collegata, com'è nel database (change quiz-robusto) */
  sessione?: string;
  /** quando si è collegato */
  dal?: number;
}

export interface Risultati {
  classifica: RigaClassifica[];
  riconoscimenti: Riconoscimento[];
  mete: Record<string, string>;
}

/** Intestazione interna con il ruolo già verificato dal Worker: il browser non può impostarla. */
export const INTESTAZIONE_RUOLO = 'x-quiz-ruolo';
/** Intestazioni interne, impostate dal Worker dopo i controlli: telefono e codice del giocatore, utente e sessione della regia. */
export const INTESTAZIONE_DISPOSITIVO = 'x-quiz-dispositivo';
export const INTESTAZIONE_CODICE = 'x-quiz-codice';
export const INTESTAZIONE_UTENTE = 'x-quiz-utente';
export const INTESTAZIONE_SESSIONE = 'x-quiz-sessione';

/** Messaggi accettati da un telefono in un secondo, tra tutte le sue connessioni: oltre si ignorano. */
const MESSAGGI_AL_SECONDO = 10;
/** Tetti alle connessioni (change quiz-robusto): per telefono, di giocatori e proiettori insieme, di soli proiettori. */
export const CONNESSIONI_PER_TELEFONO = 6;
const CONNESSIONI = 250;
const PROIETTORI = 20;
/** Ogni quanto si rilegge dal database che chi conduce possa ancora farlo. */
export const RICONTROLLO_MS = 30_000;
/**
 * Risposte, ingressi e mete non cambiano la schermata degli altri, solo i conteggi: a tutti arrivano al massimo due volte al
 * secondo, chi ha fatto la mossa la vede subito (change quiz-sala-piena).
 */
export const RITMO_CONTEGGI_MS = 500;
const SOLO_CONTEGGI = new Set<Azione['tipo']>(['entra', 'rispondi', 'prossima', 'meta']);
/** Dopo la chiusura della partita giocatori, mete e risposte restano solo per salvare i risultati, poi si cancellano. */
export const GIORNI_DOPO_CHIUSURA = 30;

const esadecimale = (byte: number): string => {
  const b = crypto.getRandomValues(new Uint8Array(byte));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
};

const legameDi = (ws: WebSocket): Legame => ws.deserializeAttachment() as Legame;

const testoStato = (vista: Vista): string => JSON.stringify({ tipo: 'stato', vista } satisfies DalServer);

function chiudiWs(ws: WebSocket, codice: number, motivo: string): void {
  try {
    ws.close(codice, motivo);
  } catch {
    // già chiusa
  }
}

export class PartitaQuiz extends DurableObject<Env> {
  private stato: StatoPartita | null = null;
  /** Partita chiusa: quando cancellare i dati. Finché c'è, niente connessioni né messaggi (change quiz-robusto). */
  private cancellaDopo: number | null = null;
  /** Impronta del codice della serata: chi arriva con un'altra non entra. */
  private codice: string | null = null;
  /** Messaggi recenti per telefono, solo in memoria: con l'ibernazione si riparte da zero, va bene così. */
  private ritmo = new Map<string, { dal: number; n: number }>();
  /** Ultimo controllo riuscito dei permessi delle regie collegate. */
  private controllate = 0;
  /** Ultimo invio a tutti, e quello dei conteggi già in programma. Solo in memoria: ogni invio porta lo stato intero. */
  private diffuso = 0;
  private inArrivo: ReturnType<typeof setTimeout> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      const dati = await ctx.storage.get(['stato', 'cancellaDopo', 'codice']);
      this.stato = (dati.get('stato') as StatoPartita | undefined) ?? null;
      this.cancellaDopo = (dati.get('cancellaDopo') as number | undefined) ?? null;
      this.codice = (dati.get('codice') as string | undefined) ?? null;
    });
  }

  /**
   * Carica titolo, tempo e domande all'apertura. Se la partita era già avviata tiene giocatori, risposte, domande e
   * tempo di prima (cambia solo il titolo): domande e tempo nuovi valgono dopo "Azzera" o "Svuota" (change quiz-sicuro).
   * Con un codice diverso da prima giocatori e proiettori escono e rimettono quello nuovo (change quiz-robusto).
   */
  async prepara(
    partitaId: number,
    titolo: string,
    secondi: number,
    domande: Domanda[],
    codice: string,
  ): Promise<{ avviata: boolean }> {
    // partita riaperta: niente cancellazione programmata
    this.cancellaDopo = null;
    const cambiato = this.codice !== codice;
    this.codice = codice;
    if (cambiato)
      for (const ws of this.ctx.getWebSockets())
        if (legameDi(ws).ruolo !== 'regia') chiudiWs(ws, 4004, 'Codice cambiato');
    const s = this.stato;
    const avviata = s && s.partitaId === partitaId && (s.indice >= 0 || s.fase !== 'attesa');
    if (avviata) this.stato = { ...s, titolo };
    else {
      const nuovo = nuovaPartita(partitaId, titolo, secondi, domande);
      if (s?.partitaId === partitaId) {
        nuovo.giocatori = s.giocatori;
        nuovo.bloccati = s.bloccati;
      }
      this.stato = nuovo;
    }
    await Promise.all([this.ctx.storage.delete('cancellaDopo'), this.salva({ codice })]);
    await this.diffondi();
    return { avviata: !!avviata };
  }

  /**
   * Partita chiusa dall'area amministrativa: chiude le connessioni; lo stato resta per salvare i risultati e si
   * cancella da solo dopo GIORNI_DOPO_CHIUSURA giorni (informativa del quiz).
   */
  async chiudi(): Promise<void> {
    const quando = Date.now() + GIORNI_DOPO_CHIUSURA * 86_400_000;
    // il segno per primo: un messaggio che sta aspettando il database lo trova e si ferma
    this.cancellaDopo = quando;
    for (const ws of this.ctx.getWebSockets()) chiudiWs(ws, 4000, 'Partita chiusa');
    // insieme: il segno senza l'allarme lascerebbe i dati lì per sempre
    await Promise.all([this.ctx.storage.put('cancellaDopo', quando), this.ctx.storage.setAlarm(quando)]);
  }

  /** Partita cancellata dall'area amministrativa: via tutto, subito. */
  async cancella(): Promise<void> {
    this.stato = null;
    await this.chiudi();
    await this.svuotaStorage();
  }

  /** Organizzatore tolto: le sue regie aperte si chiudono. */
  async chiudiRegia(utente: number): Promise<void> {
    for (const ws of this.ctx.getWebSockets('regia'))
      if (legameDi(ws).utente === utente) chiudiWs(ws, 4003, 'Non sei più tra gli organizzatori');
  }

  async risultati(): Promise<Risultati | null> {
    const s = this.stato;
    if (!s) return null;
    const righe = classifica(s);
    const mete = Object.fromEntries(Object.values(s.giocatori).map((g) => [g.id, g.meta]));
    return { classifica: righe, riconoscimenti: riconoscimenti(s, righe), mete };
  }

  override async fetch(richiesta: Request): Promise<Response> {
    const ruolo = richiesta.headers.get(INTESTAZIONE_RUOLO) as Ruolo | null;
    if (
      richiesta.headers.get('upgrade') !== 'websocket' ||
      !ruolo ||
      !['giocatore', 'schermo', 'regia'].includes(ruolo)
    )
      return new Response('Serve un WebSocket.', { status: 426 });
    const legame: Legame = { ruolo, dal: Date.now() };
    if (ruolo === 'regia') {
      legame.utente = Number(richiesta.headers.get(INTESTAZIONE_UTENTE));
      legame.sessione = richiesta.headers.get(INTESTAZIONE_SESSIONE) ?? '';
      // si rilegge anche se il Worker l'ha appena fatto: nel frattempo il permesso può essere stato tolto
      const valide = await this.sessioniValide([legame.sessione]);
      if (!valide) return new Response('Riprova tra poco.', { status: 503 });
      if (!valide.has(legame.sessione)) return new Response('Accesso chiuso.', { status: 403 });
    } else {
      legame.dispositivo = richiesta.headers.get(INTESTAZIONE_DISPOSITIVO) ?? '';
      if (this.codice && richiesta.headers.get(INTESTAZIONE_CODICE) !== this.codice)
        return new Response('Serve il codice della serata.', { status: 401 });
    }
    // da qui in poi nessuna attesa: niente può cambiare tra i controlli e l'ingresso
    if (!this.stato || this.cancellaDopo !== null) return new Response('Partita non pronta.', { status: 409 });
    if (ruolo !== 'regia' && !this.faiPosto(ruolo, legame.dispositivo ?? ''))
      return new Response('Troppi collegamenti, riprova tra poco.', { status: 503 });
    const [cliente, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server, [ruolo]);
    server.serializeAttachment(legame);
    this.manda(server, { tipo: 'stato', vista: this.vista({ ruolo }) });
    return new Response(null, { status: 101, webSocket: cliente });
  }

  /**
   * Fa posto a una nuova connessione di giocatore o proiettore. Lo stesso telefono perde la sua più vecchia; a tetto
   * raggiunto esce il telefono che da più tempo è collegato senza essere in gara. False se non c'è nessuno da far uscire.
   */
  private faiPosto(ruolo: Ruolo, dispositivo: string): boolean {
    const aperti = this.ctx
      .getWebSockets()
      .filter((ws) => ws.readyState === WebSocket.OPEN)
      .map((ws) => ({ ws, l: legameDi(ws) }))
      .filter(({ l }) => l.ruolo !== 'regia')
      .sort((a, b) => (a.l.dal ?? 0) - (b.l.dal ?? 0));
    const suoi = aperti.filter(({ l }) => l.dispositivo === dispositivo);
    const via = suoi.slice(0, Math.max(0, suoi.length - CONNESSIONI_PER_TELEFONO + 1));
    for (const { ws } of via) chiudiWs(ws, 4005, 'Quiz aperto troppe volte da questo telefono');
    const restano = aperti.filter((x) => !via.includes(x));
    if (ruolo === 'schermo' && restano.filter(({ l }) => l.ruolo === 'schermo').length >= PROIETTORI) return false;
    if (restano.length < CONNESSIONI) return true;
    const fermo = restano.find(({ l }) => l.ruolo === 'giocatore' && !l.giocatore);
    if (!fermo) return false;
    chiudiWs(fermo.ws, 1013, 'Riprova tra poco');
    return true;
  }

  override async webSocketMessage(ws: WebSocket, dati: string | ArrayBuffer): Promise<void> {
    // un messaggio partito prima della chiusura non conta più
    if (ws.readyState !== WebSocket.OPEN) return;
    const legame = legameDi(ws);
    if ((typeof dati === 'string' ? dati.length : dati.byteLength) > MESSAGGIO_MAX)
      return chiudiWs(ws, 1009, 'Messaggio troppo lungo');
    if (this.troppi(legame)) return;
    if (!this.stato || this.cancellaDopo !== null) return;
    const azione = this.azione(legame, dati);
    if (!azione) return this.manda(ws, { tipo: 'errore', testo: 'Messaggio non valido.' });
    if (legame.ruolo === 'regia' && !(await this.controllaRegie()))
      return this.manda(ws, { tipo: 'errore', testo: 'Il comando non è partito, riprova tra poco.' });
    // Azzera e Svuota ripartono da domande e tempo salvati, anche se sono stati cambiati a partita avviata
    const salvate =
      azione.tipo === 'azzera' || azione.tipo === 'svuota' ? await this.domandeSalvate(this.stato.partitaId) : null;
    // le attese sono finite: si riparte da com'è la partita adesso
    const s = this.stato as StatoPartita | null;
    if (!s || this.cancellaDopo !== null || (ws.readyState as number) !== WebSocket.OPEN) return;
    // una connessione, un giocatore: un secondo "entra" non crea altri giocatori
    if (azione.tipo === 'entra' && legame.giocatore && s.giocatori[legame.giocatore])
      return this.manda(ws, { tipo: 'errore', testo: 'Sei già in gara.' });
    const esito = applica(s, azione, Date.now());
    if (esito.errore) return this.manda(ws, { tipo: 'errore', testo: esito.errore });
    if (salvate) esito.stato = { ...esito.stato, ...salvate };
    if (azione.tipo === 'entra' && esito.giocatore) {
      legame.giocatore = esito.giocatore.id;
      ws.serializeAttachment(legame);
      this.manda(ws, { tipo: 'benvenuto', giocatore: esito.giocatore.id, gettone: esito.giocatore.gettone });
    }
    if (azione.tipo === 'togli')
      this.chiudiGiocatori(azione.giocatore, 4001, "L'organizzazione ti ha tolto dalla partita.");
    if (azione.tipo === 'svuota')
      this.chiudiGiocatori(null, 4002, "L'organizzazione ha svuotato la stanza: rientra con nome e avatar.");
    if (esito.stato === s) {
      this.manda(ws, { tipo: 'stato', vista: this.vista(legame) });
      // chi è rientrato torna "collegato" nella regia
      if (azione.tipo === 'entra') await this.diffondiRegie();
      return;
    }
    this.stato = esito.stato;
    await this.salva();
    if (SOLO_CONTEGGI.has(azione.tipo) && esito.stato.fase === s.fase) await this.diffondiConteggi(ws);
    else await this.diffondi();
  }

  override async webSocketClose(ws: WebSocket, codice: number): Promise<void> {
    try {
      ws.close(codice === 1005 ? 1000 : codice, 'Ciao');
    } catch {
      // già chiusa
    }
    // la regia vede subito chi si è scollegato
    if (legameDi(ws).ruolo === 'giocatore') await this.diffondiRegie();
  }

  /** Scadenza della domanda: passa da sola alla rivelazione. Dopo la chiusura, cancellazione dei dati. */
  override async alarm(): Promise<void> {
    if (this.cancellaDopo !== null) {
      if (Date.now() >= this.cancellaDopo) await this.svuotaStorage();
      else await this.ctx.storage.setAlarm(this.cancellaDopo);
      return;
    }
    if (!this.stato) return;
    const esito = applica(this.stato, { tipo: 'scadenza' }, Date.now());
    if (esito.stato === this.stato) {
      // allarme arrivato un attimo prima della scadenza: si riprogramma
      if (this.stato.fase === 'domanda' && this.stato.scadenza) await this.ctx.storage.setAlarm(this.stato.scadenza);
      return;
    }
    this.stato = esito.stato;
    await this.salva();
    await this.diffondi();
  }

  private async svuotaStorage(): Promise<void> {
    this.stato = null;
    await Promise.all([this.ctx.storage.deleteAlarm(), this.ctx.storage.deleteAll()]);
    this.cancellaDopo = null;
    this.codice = null;
  }

  private azione(legame: Legame, dati: string | ArrayBuffer): Azione | null {
    if (legame.ruolo === 'regia') {
      const m = leggi(daRegiaZ, dati);
      if (!m) return null;
      return m.tipo === 'modalita' ? { tipo: 'modalita', modalita: m.modalita } : m;
    }
    if (legame.ruolo !== 'giocatore') return null;
    const m = leggi(daGiocatoreZ, dati);
    if (!m) return null;
    if (m.tipo === 'entra') {
      return {
        tipo: 'entra',
        nome: m.nome,
        avatar: m.avatar,
        gettone: m.gettone,
        nuovoId: esadecimale(6),
        nuovoGettone: esadecimale(16),
        dispositivo: legame.dispositivo,
      };
    }
    // le altre azioni valgono solo per chi è già entrato, e sempre a suo nome
    if (!legame.giocatore || !this.stato?.giocatori[legame.giocatore]) return null;
    return { ...m, giocatore: legame.giocatore };
  }

  /** Chiude le connessioni di un giocatore (o di tutti, con `id` null) con un messaggio. */
  private chiudiGiocatori(id: string | null, codice: number, testo: string): void {
    for (const ws of this.ctx.getWebSockets('giocatore')) {
      const legame = legameDi(ws);
      if (id === null ? legame.giocatore !== undefined : legame.giocatore === id) {
        this.manda(ws, { tipo: 'errore', testo });
        chiudiWs(ws, codice, 'Fuori dalla partita');
      }
    }
  }

  /** Troppi messaggi da questo telefono (o da chi conduce) nell'ultimo secondo. */
  private troppi(legame: Legame): boolean {
    const ora = Date.now();
    const chi = legame.ruolo === 'regia' ? `regia:${legame.utente}` : (legame.dispositivo ?? '');
    const r = this.ritmo.get(chi);
    if (r && ora - r.dal < 1000) {
      r.n += 1;
      return r.n > MESSAGGI_AL_SECONDO;
    }
    if (this.ritmo.size >= CONNESSIONI) for (const [k, v] of this.ritmo) if (ora - v.dal >= 1000) this.ritmo.delete(k);
    this.ritmo.set(chi, { dal: ora, n: 1 });
    return false;
  }

  /** Quali di queste sessioni possono condurre adesso (direttivo o organizzatore attivo); null se il database non risponde. */
  private async sessioniValide(sessioni: string[]): Promise<Set<string> | null> {
    try {
      const { results } = await this.env.DB.prepare(
        `SELECT s.token, s.creata, s.ultimo_uso, s.scadenza, u.ruolo FROM sessioni s JOIN utenti u ON u.id = s.utente_id
         WHERE s.token IN (SELECT value FROM json_each(?)) AND u.attivo = 1 AND u.cambio_password = 0
           AND (u.ruolo = 'direttivo' OR EXISTS (SELECT 1 FROM quiz_organizzatori o WHERE o.utente_id = u.id))`,
      )
        .bind(JSON.stringify(sessioni))
        .all<DatiSessione & { token: string; ruolo: string }>();
      return new Set(results.filter((r) => sessioneValida(r.ruolo, r)).map((r) => r.token));
    } catch {
      return null;
    }
  }

  /** Chiude le regie di chi non può più condurre, al massimo una lettura ogni 30 secondi. False se non si è potuto sapere. */
  private async controllaRegie(): Promise<boolean> {
    const ora = Date.now();
    const regie = this.ctx.getWebSockets('regia').filter((ws) => ws.readyState === WebSocket.OPEN);
    if (!regie.length || ora - this.controllate < RICONTROLLO_MS) return true;
    const valide = await this.sessioniValide([...new Set(regie.map((ws) => legameDi(ws).sessione ?? ''))]);
    if (!valide) return false;
    for (const ws of regie) if (!valide.has(legameDi(ws).sessione ?? '')) chiudiWs(ws, 4003, 'Accesso chiuso');
    this.controllate = ora;
    return true;
  }

  /** Domande e tempo come sono ora nel database; null se la partita non ne ha più. */
  private async domandeSalvate(partitaId: number): Promise<Pick<StatoPartita, 'secondi' | 'domande'> | null> {
    const [p, { results }] = await Promise.all([
      this.env.DB.prepare('SELECT secondi FROM quiz_partite WHERE id = ?').bind(partitaId).first<{ secondi: number }>(),
      this.env.DB.prepare(
        'SELECT categoria, testo, opzioni, corretta, nota FROM quiz_domande WHERE partita_id = ? ORDER BY ordine',
      )
        .bind(partitaId)
        .all<{ categoria: string; testo: string; opzioni: string; corretta: number; nota: string }>(),
    ]);
    if (!p || results.length === 0) return null;
    return {
      secondi: limitaSecondi(p.secondi),
      domande: results.map((d) => ({ ...d, opzioni: JSON.parse(d.opzioni) as string[] })),
    };
  }

  /** Stato e allarme partono insieme, senza attese in mezzo: nello storage arrivano tutti e due o nessuno. */
  private async salva(altro: { codice?: string } = {}): Promise<void> {
    const s = this.stato;
    if (!s) return;
    // a partita chiusa l'allarme è quello della cancellazione, e resta
    const allarme =
      this.cancellaDopo ?? (s.fase === 'domanda' && s.modalita === 'diretta' && s.scadenza ? s.scadenza : null);
    await Promise.all([
      this.ctx.storage.put({ stato: s, ...altro }),
      allarme === null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(allarme),
    ]);
  }

  private vista(legame: Legame, adesso = Date.now(), insieme?: Condiviso): Vista {
    const s = this.stato as StatoPartita;
    if (legame.ruolo === 'regia') return vistaRegia(s, adesso, this.collegati());
    if (legame.ruolo === 'schermo') return vistaSchermo(s, adesso);
    return vistaGiocatore(s, legame.giocatore ?? null, adesso, insieme);
  }

  private collegati(): Set<string> {
    const ids = new Set<string>();
    for (const ws of this.ctx.getWebSockets('giocatore')) {
      const g = legameDi(ws).giocatore;
      if (g && ws.readyState === WebSocket.OPEN) ids.add(g);
    }
    return ids;
  }

  /** Dopo una mossa che cambia solo i conteggi: subito a chi l'ha fatta, agli altri al massimo due volte al secondo. */
  private async diffondiConteggi(ws: WebSocket): Promise<void> {
    const attesa = this.diffuso + RITMO_CONTEGGI_MS - Date.now();
    if (attesa <= 0 && !this.inArrivo) return this.diffondi();
    this.manda(ws, { tipo: 'stato', vista: this.vista(legameDi(ws)) });
    // se l'oggetto si ferma prima, il conteggio arriva con l'invio successivo: lo stato è già salvato
    this.inArrivo ??= setTimeout(() => void this.diffondi().catch(() => undefined), Math.max(0, attesa));
  }

  /** Lo stato a tutti: giocatori e proiettori subito, la regia dopo il controllo dei permessi. */
  private async diffondi(): Promise<void> {
    if (this.inArrivo) clearTimeout(this.inArrivo);
    this.inArrivo = null;
    if (!this.stato || this.cancellaDopo !== null) return;
    const adesso = Date.now();
    this.diffuso = adesso;
    const insieme = condiviso(this.stato, adesso);
    // il proiettore ha la stessa vista per tutti: si calcola una volta sola
    let schermo: string | undefined;
    for (const ws of this.ctx.getWebSockets()) {
      const legame = legameDi(ws);
      if (legame.ruolo === 'regia' || ws.readyState !== WebSocket.OPEN) continue;
      if (legame.ruolo === 'giocatore') this.manda(ws, { tipo: 'stato', vista: this.vista(legame, adesso, insieme) });
      else this.spedisci(ws, (schermo ??= testoStato(this.vista(legame, adesso))));
    }
    await this.diffondiRegie();
  }

  /** La vista della regia, solo a chi può ancora condurre. */
  private async diffondiRegie(): Promise<void> {
    if (!(await this.controllaRegie()) || !this.stato) return;
    const regie = this.ctx.getWebSockets('regia').filter((ws) => ws.readyState === WebSocket.OPEN);
    if (!regie.length) return;
    const testo = testoStato(this.vista({ ruolo: 'regia' }));
    for (const ws of regie) this.spedisci(ws, testo);
  }

  private manda(ws: WebSocket, messaggio: DalServer): void {
    this.spedisci(ws, JSON.stringify(messaggio));
  }

  private spedisci(ws: WebSocket, testo: string): void {
    try {
      ws.send(testo);
    } catch {
      // connessione caduta: la chiude il runtime
    }
  }
}
