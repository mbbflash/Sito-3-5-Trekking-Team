// Presenze in diretta al ritrovo (change presenze-in-diretta, spec gestione-direttivo "Arrivi al ritrovo in diretta",
// "Partiamo scrive il registro", "Arrivi solo per il giorno" e piattaforma-sicurezza "Collegamento in diretta
// protetto").
//
// Un Durable Object PresenzeUscita per uscita, nome "uscita-<id>". Tiene solo gli arrivi del giorno (id dell'iscrizione,
// arrivato o no, chi l'ha segnato, quando), mai nomi o contatti degli iscritti, e li cancella da solo la notte dopo.
// Il WebSocket serve solo a ricevere: ogni modifica arriva dal Worker con una chiamata RPC dopo i controlli di sessione,
// ruolo e origine delle rotte /api/admin/. I WebSocket usano l'ibernazione e il segnale di vita ha la risposta
// automatica del runtime: un telefono collegato e fermo non tiene sveglio l'oggetto.

import { DurableObject } from 'cloudflare:workers';
import {
  PING,
  PONG,
  applicaTocco,
  oraTocco,
  arrivati,
  nomeBreve,
  statoVuoto,
  type MessaggioDiretta,
  type StatoDiretta,
} from '../shared/diretta';
import { arrivoZ, partiamoZ } from '../shared/schemi';
import { oggiRoma } from '../shared/testo';
import type { PresenzeOggi } from '../shared/tipi';
import { idDa, leggi, type App, type Ctx } from './app';
import { funzioneAccesa } from './funzioni';
import { errore, json } from './lib/risposte';
import { improntaSessione, sessioneValida, type DatiSessione } from './lib/sessione';
import { voceRegistro } from './registro';

/** Intestazioni interne con chi si collega, impostate dal Worker dopo i controlli: il browser non può mandarle. */
export const INTESTAZIONE_UTENTE = 'x-diretta-utente';
export const INTESTAZIONE_NOME = 'x-diretta-nome';
export const INTESTAZIONE_SESSIONE = 'x-diretta-sessione';

interface Legame {
  utente: number;
  nome: string;
  /** impronta della sessione con cui si è collegato, com'è nel database (change iscrizioni-e-presenze-ferme) */
  sessione: string;
}

/** Ogni quanto si ricontrolla, prima di mandare lo stato, che chi è collegato possa ancora vederlo. */
const RICONTROLLO_MS = 60_000;

/** Ore dopo la mezzanotte UTC del giorno dopo l'uscita in cui gli arrivi si cancellano (le 3 o le 4 italiane). */
const ORA_PULIZIA_UTC = 2;

/** Istante della pulizia degli arrivi di `data` ("2026-12-19" -> 2026-12-20 02:00 UTC). */
export function pulizia(data: string): number {
  return Date.parse(`${data}T00:00:00Z`) + (24 + ORA_PULIZIA_UTC) * 3_600_000;
}

export class PresenzeUscita extends DurableObject<Env> {
  private s: StatoDiretta | null = null;
  /** Ultimo controllo riuscito degli accessi di tutti i collegati. */
  private controllati = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // il segnale di vita riceve risposta dal runtime, senza svegliare l'oggetto
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    void ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get<StatoDiretta>('stato')) ?? null;
    });
  }

  /** Stato del giorno: se quello salvato è di un altro giorno non vale più. */
  private del(data: string): StatoDiretta {
    return this.s?.data === data ? this.s : statoVuoto(data);
  }

  async stato(data: string): Promise<StatoDiretta> {
    return this.del(data);
  }

  /** Arrivo segnato (o tolto). `null` se il gruppo è già partito: da lì si corregge nel registro completo. */
  async segna(
    data: string,
    iscrizione: number,
    arrivato: boolean,
    da: string,
    quando: number,
  ): Promise<StatoDiretta | null> {
    const s = this.del(data);
    if (s.partiti) return null;
    const nuovo = applicaTocco(s, iscrizione, { arrivato, da, quando }, Date.now());
    if (nuovo !== s) await this.salva(nuovo);
    return nuovo;
  }

  /** "Partiamo": la prima volta segna chi e quando; restituisce gli arrivi, che da qui non cambiano più. */
  async parti(data: string, da: string, quando: number): Promise<{ stato: StatoDiretta; prima: boolean }> {
    const s = this.del(data);
    if (s.partiti) return { stato: s, prima: false };
    const nuovo = { ...s, partiti: { da, quando: oraTocco(quando, Date.now()) } };
    await this.salva(nuovo);
    return { stato: nuovo, prima: true };
  }

  override async fetch(richiesta: Request): Promise<Response> {
    const utente = Number(richiesta.headers.get(INTESTAZIONE_UTENTE));
    const nome = richiesta.headers.get(INTESTAZIONE_NOME) ?? '';
    const sessione = richiesta.headers.get(INTESTAZIONE_SESSIONE) ?? '';
    const data = new URL(richiesta.url).searchParams.get('data') ?? '';
    if (richiesta.headers.get('upgrade') !== 'websocket' || !(utente > 0) || !data)
      return new Response('Serve un WebSocket.', { status: 426 });
    const [cliente, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ utente, nome, sessione } satisfies Legame);
    // l'allarme chiude anche i collegamenti aperti senza che nessuno abbia segnato nulla
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(pulizia(data));
    if (this.s && this.s.data !== data) {
      this.s = null;
      await this.ctx.storage.delete('stato');
    }
    await this.diffondi(data);
    return new Response(null, { status: 101, webSocket: cliente });
  }

  /** Dal telefono arriva solo il segnale di vita, a cui risponde il runtime: il resto si ignora. */
  override async webSocketMessage(): Promise<void> {}

  override async webSocketClose(ws: WebSocket, codice: number): Promise<void> {
    try {
      ws.close(codice === 1005 ? 1000 : codice, 'Ciao');
    } catch {
      // già chiusa
    }
    // gli altri vedono subito chi non c'è più in "Con te ora"
    await this.diffondi(this.s?.data ?? null, ws);
  }

  /** La notte dopo l'uscita: via gli arrivi e chiusi i collegamenti. */
  override async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
    this.s = null;
    for (const ws of this.ctx.getWebSockets()) {
      try {
        ws.close(4000, 'Giornata finita');
      } catch {
        // già chiusa
      }
    }
  }

  private async salva(s: StatoDiretta): Promise<void> {
    this.s = s;
    await this.ctx.storage.put('stato', s);
    await this.ctx.storage.setAlarm(pulizia(s.data));
    await this.diffondi(s.data);
  }

  /** Nomi di chi è collegato, una volta per persona, in ordine alfabetico. */
  private collegati(tranne?: WebSocket): string[] {
    const visti = new Map<number, string>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === tranne || ws.readyState !== WebSocket.OPEN) continue;
      const l = ws.deserializeAttachment() as Legame;
      if (!visti.has(l.utente)) visti.set(l.utente, l.nome);
    }
    return [...visti.values()].sort((a, b) => a.localeCompare(b, 'it'));
  }

  /**
   * Chiude con 4003 chi è uscito, è stato disattivato o non è più del direttivo (change iscrizioni-e-presenze-ferme).
   * Al massimo una lettura al minuto; false se il database non risponde, e allora lo stato non parte.
   */
  private async ricontrolla(): Promise<boolean> {
    const ora = Date.now();
    const aperti = this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.OPEN);
    if (!aperti.length || ora - this.controllati < RICONTROLLO_MS) return true;
    try {
      const sessioni = [...new Set(aperti.map((ws) => (ws.deserializeAttachment() as Legame).sessione))];
      const { results } = await this.env.DB.prepare(
        `SELECT s.token, s.creata, s.ultimo_uso, s.scadenza FROM sessioni s JOIN utenti u ON u.id = s.utente_id
         WHERE s.token IN (SELECT value FROM json_each(?)) AND u.attivo = 1 AND u.ruolo = 'direttivo'`,
      )
        .bind(JSON.stringify(sessioni))
        .all<DatiSessione & { token: string }>();
      const valide = new Set(results.filter((r) => sessioneValida('direttivo', r, ora)).map((r) => r.token));
      for (const ws of aperti) {
        if (valide.has((ws.deserializeAttachment() as Legame).sessione)) continue;
        try {
          ws.close(4003, 'Accesso chiuso');
        } catch {
          // già chiusa
        }
      }
      this.controllati = ora;
      return true;
    } catch {
      return false;
    }
  }

  /** Stato completo a tutti: pochi KB al massimo, e chi si ricollega non perde nulla. */
  private async diffondi(data: string | null, tranne?: WebSocket): Promise<void> {
    if (!(await this.ricontrolla())) return;
    const stato = data ? this.del(data) : (this.s ?? statoVuoto(''));
    const testo = JSON.stringify({
      tipo: 'stato',
      stato,
      collegati: this.collegati(tranne),
    } satisfies MessaggioDiretta);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === tranne || ws.readyState !== WebSocket.OPEN) continue;
      try {
        ws.send(testo);
      } catch {
        // connessione caduta: la chiude il runtime
      }
    }
  }
}

// ----- rotte del direttivo, da registrare dopo il controllo del ruolo su /api/admin/* -----

const ID = ':id{[0-9]+}';

const oggetto = (env: Env, id: number) => env.PRESENZE.get(env.PRESENZE.idFromName(`uscita-${id}`));

/** Con "Uscita senza rete" e "Presenze in diretta" accese (la card in diretta è dentro quella del ritrovo). */
export async function direttaAccesa(db: D1Database): Promise<boolean> {
  const [offline, diretta] = await Promise.all([
    funzioneAccesa(db, 'uscita_offline'),
    funzioneAccesa(db, 'presenze_diretta'),
  ]);
  return offline && diretta;
}

/** Uscita di oggi, pubblicata e non annullata o rimandata. */
async function uscitaDiOggi(db: D1Database, id: number): Promise<{ titolo: string; data: string } | null> {
  return db
    .prepare("SELECT titolo, data FROM eventi WHERE id = ? AND data = ? AND bozza = 0 AND stato = ''")
    .bind(id, oggiRoma())
    .first<{ titolo: string; data: string }>();
}

/** Iscrizioni con il posto dell'uscita: non in coda e non disdette. */
async function iscrizioniValide(db: D1Database, evento: number): Promise<number[]> {
  const { results } = await db
    .prepare('SELECT id FROM iscrizioni WHERE evento_id = ? AND in_attesa = 0 AND disdetto IS NULL')
    .bind(evento)
    .all<{ id: number }>();
  return results.map((r) => r.id);
}

const nomeDi = (c: Ctx) => nomeBreve(c.var.io.nome, c.var.io.cognome);

/** Stato della diretta per le uscite di `presenze-oggi`; se l'oggetto non risponde la card resta senza diretta. */
export async function conDiretta(env: Env, uscite: PresenzeOggi[]): Promise<PresenzeOggi[]> {
  if (!uscite.length || !(await funzioneAccesa(env.DB, 'presenze_diretta'))) return uscite;
  const data = oggiRoma();
  return Promise.all(
    uscite.map(async (u) => {
      try {
        return { ...u, diretta: await oggetto(env, u.id).stato(data) };
      } catch {
        return u;
      }
    }),
  );
}

export function rottePresenzeDiretta(app: App): void {
  // WebSocket in sola ricezione: ruolo già controllato da /api/admin/*, qui origine, funzione e giorno
  app.get(`/api/admin/eventi/${ID}/diretta`, async (c) => {
    if (c.req.header('upgrade') !== 'websocket') return errore('Serve un WebSocket.', 426);
    // un WebSocket non ha CORS: senza questo controllo una pagina di un altro sito potrebbe aprirlo con i cookie
    const origine = c.req.header('origin');
    if (!origine || origine !== new URL(c.req.url).origin) return errore('Origine non valida', 403);
    if (!(await direttaAccesa(c.env.DB))) return errore('Non trovato.', 404);
    const id = idDa(c);
    const e = await uscitaDiOggi(c.env.DB, id);
    if (!e) return errore('Le presenze in diretta valgono solo il giorno dell’uscita.', 404);
    const url = new URL(c.req.url);
    url.search = `?data=${e.data}`;
    const headers = new Headers(c.req.raw.headers);
    // le intestazioni interne arrivano solo da qui, mai dal browser
    headers.set(INTESTAZIONE_UTENTE, String(c.var.io.id));
    headers.set(INTESTAZIONE_NOME, nomeDi(c));
    headers.set(INTESTAZIONE_SESSIONE, await improntaSessione(c.req.raw));
    return oggetto(c.env, id).fetch(new Request(url, { headers }));
  });

  app.post(`/api/admin/eventi/${ID}/arrivi`, async (c) => {
    if (!(await direttaAccesa(c.env.DB))) return errore('Non trovato.', 404);
    const id = idDa(c);
    const e = await uscitaDiOggi(c.env.DB, id);
    if (!e) return errore('Gli arrivi si segnano solo il giorno dell’uscita.');
    const b = await leggi(c, arrivoZ);
    if (!b.iscrizione) return errore('Iscritto mancante.');
    if (!(await iscrizioniValide(c.env.DB, id)).includes(b.iscrizione))
      return errore('Questo iscritto non ha il posto in questa uscita.');
    const s = await oggetto(c.env, id).segna(e.data, b.iscrizione, b.arrivato, nomeDi(c), b.quando ?? Date.now());
    if (!s) return errore('Siete già partiti: per correggere usa il registro completo.', 409);
    return json(s);
  });

  app.post(`/api/admin/eventi/${ID}/partiamo`, async (c) => {
    if (!(await direttaAccesa(c.env.DB))) return errore('Non trovato.', 404);
    const id = idDa(c);
    const e = await uscitaDiOggi(c.env.DB, id);
    if (!e) return errore('"Partiamo" vale solo il giorno dell’uscita.');
    const b = await leggi(c, partiamoZ);
    const { stato: s, prima } = await oggetto(c.env, id).parti(e.data, nomeDi(c), b.quando ?? Date.now());
    // gli arrivi sono congelati: ripetere la chiamata riscrive gli stessi valori, quindi un invio ripetuto dalla coda
    // completa un salvataggio rimasto a metà
    const validi = await iscrizioniValide(c.env.DB, id);
    const presenti = validi.filter((i) => s.arrivi[i]?.arrivato);
    const db = c.env.DB;
    await db.batch([
      db
        .prepare(
          `UPDATE iscrizioni SET assente = CASE WHEN id IN (SELECT value FROM json_each(?)) THEN 0 ELSE 1 END
           WHERE evento_id = ? AND in_attesa = 0 AND disdetto IS NULL`,
        )
        .bind(JSON.stringify(presenti), id),
      // da qui soci e ospiti non cambiano più la propria iscrizione (change iscrizioni-e-presenze-ferme)
      db.prepare('UPDATE eventi SET partiti = data WHERE id = ? AND data = ?').bind(id, e.data),
      ...(prima
        ? [
            voceRegistro(
              db,
              c.var.io.id,
              'presenze',
              `${e.titolo} ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`,
              `partiamo: ${arrivati(s.arrivi, validi)} su ${validi.length} arrivati`,
            ),
          ]
        : []),
    ]);
    return json(s);
  });
}
