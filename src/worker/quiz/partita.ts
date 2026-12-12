import { DurableObject } from 'cloudflare:workers';
import {
  applica,
  classifica,
  daGiocatoreZ,
  daRegiaZ,
  leggi,
  nuovaPartita,
  riconoscimenti,
  vistaGiocatore,
  vistaRegia,
  vistaSchermo,
  type Azione,
  type DalServer,
  type Domanda,
  type Riconoscimento,
  type RigaClassifica,
  type Ruolo,
  type StatoPartita,
} from '../../shared/quiz';

// Durable Object di una partita del quiz (change quiz-annuale, design "Durable Object PartitaQuiz").
// Un oggetto per partita, nome "partita-<id>". Tiene lo stato in memoria e nello storage, calcola tempi e punti
// con l'orologio del server e manda a ogni connessione la vista del suo ruolo dopo ogni cambio.
// I WebSocket usano l'ibernazione: chi è connesso non tiene sveglio l'oggetto tra un messaggio e l'altro.

interface Legame {
  ruolo: Ruolo;
  giocatore?: string;
}

export interface Risultati {
  classifica: RigaClassifica[];
  riconoscimenti: Riconoscimento[];
  mete: Record<string, string>;
}

/** Intestazione interna con il ruolo già verificato dal Worker: il browser non può impostarla. */
export const INTESTAZIONE_RUOLO = 'x-quiz-ruolo';

const esadecimale = (byte: number): string => {
  const b = crypto.getRandomValues(new Uint8Array(byte));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
};

export class PartitaQuiz extends DurableObject<Env> {
  private stato: StatoPartita | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void ctx.blockConcurrencyWhile(async () => {
      this.stato = (await ctx.storage.get<StatoPartita>('stato')) ?? null;
    });
  }

  /** Carica titolo, tempo e domande all'apertura. Se la partita era già avviata tiene giocatori e risposte. */
  async prepara(partitaId: number, titolo: string, secondi: number, domande: Domanda[]): Promise<void> {
    const s = this.stato;
    const avviata = s && s.partitaId === partitaId && (s.indice >= 0 || s.fase !== 'attesa');
    if (avviata) this.stato = { ...s, titolo };
    else {
      const nuovo = nuovaPartita(partitaId, titolo, secondi, domande);
      if (s?.partitaId === partitaId) nuovo.giocatori = s.giocatori;
      this.stato = nuovo;
    }
    await this.salva();
    this.diffondi();
  }

  /** Partita chiusa dall'area amministrativa: chiude le connessioni, lo stato resta per i risultati. */
  async chiudi(): Promise<void> {
    await this.ctx.storage.deleteAlarm();
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(4000, 'Partita chiusa');
      } catch {
        // già chiusa
      }
    }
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
    if (!this.stato) return new Response('Partita non pronta.', { status: 409 });
    const [cliente, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server, [ruolo]);
    server.serializeAttachment({ ruolo } satisfies Legame);
    this.manda(server, { tipo: 'stato', vista: this.vista({ ruolo }) });
    return new Response(null, { status: 101, webSocket: cliente });
  }

  override async webSocketMessage(ws: WebSocket, dati: string | ArrayBuffer): Promise<void> {
    const legame = ws.deserializeAttachment() as Legame;
    const s = this.stato;
    if (!s) return;
    const azione = this.azione(legame, dati);
    if (!azione) return this.manda(ws, { tipo: 'errore', testo: 'Messaggio non valido.' });
    const esito = applica(s, azione, Date.now());
    if (esito.errore) return this.manda(ws, { tipo: 'errore', testo: esito.errore });
    if (azione.tipo === 'entra' && esito.giocatore) {
      legame.giocatore = esito.giocatore.id;
      ws.serializeAttachment(legame);
      this.manda(ws, { tipo: 'benvenuto', giocatore: esito.giocatore.id, gettone: esito.giocatore.gettone });
    }
    if (azione.tipo === 'togli')
      this.chiudiGiocatori(azione.giocatore, 4001, "L'organizzazione ti ha tolto dalla partita.");
    if (azione.tipo === 'svuota')
      this.chiudiGiocatori(null, 4002, "L'organizzazione ha svuotato la stanza: rientra con nome e avatar.");
    if (esito.stato === s) return this.manda(ws, { tipo: 'stato', vista: this.vista(legame) });
    this.stato = esito.stato;
    await this.salva();
    this.diffondi();
  }

  override async webSocketClose(ws: WebSocket, codice: number): Promise<void> {
    try {
      ws.close(codice === 1005 ? 1000 : codice, 'Ciao');
    } catch {
      // già chiusa
    }
    // la regia vede subito chi si è scollegato
    if ((ws.deserializeAttachment() as Legame).ruolo === 'giocatore' && this.stato) {
      for (const regia of this.ctx.getWebSockets('regia'))
        this.manda(regia, { tipo: 'stato', vista: this.vista({ ruolo: 'regia' }) });
    }
  }

  /** Scadenza della domanda: passa da sola alla rivelazione. */
  override async alarm(): Promise<void> {
    if (!this.stato) return;
    const esito = applica(this.stato, { tipo: 'scadenza' }, Date.now());
    if (esito.stato === this.stato) {
      // allarme arrivato un attimo prima della scadenza: si riprogramma
      if (this.stato.fase === 'domanda' && this.stato.scadenza) await this.ctx.storage.setAlarm(this.stato.scadenza);
      return;
    }
    this.stato = esito.stato;
    await this.salva();
    this.diffondi();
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
      };
    }
    // le altre azioni valgono solo per chi è già entrato, e sempre a suo nome
    if (!legame.giocatore || !this.stato?.giocatori[legame.giocatore]) return null;
    return { ...m, giocatore: legame.giocatore };
  }

  /** Chiude le connessioni di un giocatore (o di tutti, con `id` null) con un messaggio. */
  private chiudiGiocatori(id: string | null, codice: number, testo: string): void {
    for (const ws of this.ctx.getWebSockets('giocatore')) {
      const legame = ws.deserializeAttachment() as Legame;
      if (id === null ? legame.giocatore !== undefined : legame.giocatore === id) {
        this.manda(ws, { tipo: 'errore', testo });
        try {
          ws.close(codice, 'Fuori dalla partita');
        } catch {
          // già chiusa
        }
      }
    }
  }

  private async salva(): Promise<void> {
    const s = this.stato;
    if (!s) return;
    await this.ctx.storage.put('stato', s);
    if (s.fase === 'domanda' && s.modalita === 'diretta' && s.scadenza) await this.ctx.storage.setAlarm(s.scadenza);
    else await this.ctx.storage.deleteAlarm();
  }

  private vista(legame: Legame) {
    const s = this.stato as StatoPartita;
    const adesso = Date.now();
    if (legame.ruolo === 'regia') return vistaRegia(s, adesso, this.collegati());
    if (legame.ruolo === 'schermo') return vistaSchermo(s, adesso);
    return vistaGiocatore(s, legame.giocatore ?? null, adesso);
  }

  private collegati(): Set<string> {
    const ids = new Set<string>();
    for (const ws of this.ctx.getWebSockets('giocatore')) {
      const g = (ws.deserializeAttachment() as Legame).giocatore;
      if (g && ws.readyState === WebSocket.OPEN) ids.add(g);
    }
    return ids;
  }

  private diffondi(): void {
    // schermo e regia hanno la stessa vista per tutti: si calcola una volta sola
    const comuni = new Map<Ruolo, string>();
    for (const ws of this.ctx.getWebSockets()) {
      const legame = ws.deserializeAttachment() as Legame;
      let testo = legame.ruolo === 'giocatore' ? undefined : comuni.get(legame.ruolo);
      if (!testo) {
        testo = JSON.stringify({ tipo: 'stato', vista: this.vista(legame) } satisfies DalServer);
        if (legame.ruolo !== 'giocatore') comuni.set(legame.ruolo, testo);
      }
      try {
        ws.send(testo);
      } catch {
        // connessione caduta: la chiude il runtime
      }
    }
  }

  private manda(ws: WebSocket, messaggio: DalServer): void {
    try {
      ws.send(JSON.stringify(messaggio));
    } catch {
      // connessione caduta
    }
  }
}
