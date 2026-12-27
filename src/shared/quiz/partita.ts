// Riduttore puro della partita (change quiz-annuale, design "Logica di gioco condivisa").
// Il Durable Object lo chiama per ogni messaggio; l'anteprima con dati finti usa lo stesso codice.
// Niente casualità e niente orologio qui dentro: id, gettoni e ora arrivano dall'esterno.
import { avatarNormale } from './avatar';
import { inTempo, punti } from './punti';
import {
  CAMBI_META_MAX,
  MAX_GIOCATORI,
  MAX_PER_DISPOSITIVO,
  META_MAX,
  NOME_MAX,
  SECONDI_MAX,
  SECONDI_MIN,
  type Domanda,
  type Giocatore,
  type Modalita,
  type StatoPartita,
} from './tipi';

export type Azione =
  | {
      tipo: 'entra';
      nome: string;
      avatar: string;
      gettone?: string | undefined;
      nuovoId: string;
      nuovoGettone: string;
      /** dal cookie del codice, verificato dal Worker */
      dispositivo?: string | undefined;
    }
  | { tipo: 'rispondi'; giocatore: string; domanda: number; scelta: number }
  | { tipo: 'prossima'; giocatore: string }
  | { tipo: 'meta'; giocatore: string; testo: string }
  | { tipo: 'attesa' }
  | { tipo: 'lancia'; indice: number }
  | { tipo: 'rivela' }
  | { tipo: 'classifica' }
  | { tipo: 'podio' }
  | { tipo: 'modalita'; modalita: Modalita }
  | { tipo: 'togli'; giocatore: string }
  | { tipo: 'rinomina'; giocatore: string; nome: string }
  | { tipo: 'azzera' }
  | { tipo: 'svuota' }
  | { tipo: 'scadenza' };

export interface Esito {
  stato: StatoPartita;
  errore?: string;
  /** Per `entra`: il giocatore entrato o ripreso. */
  giocatore?: { id: string; gettone: string };
}

export const limitaSecondi = (s: number): number =>
  Math.min(SECONDI_MAX, Math.max(SECONDI_MIN, Math.round(Number.isFinite(s) ? s : 25)));

export function nuovaPartita(partitaId: number, titolo: string, secondi: number, domande: Domanda[]): StatoPartita {
  return {
    partitaId,
    titolo,
    secondi: limitaSecondi(secondi),
    domande,
    fase: 'attesa',
    modalita: 'diretta',
    indice: -1,
    apertaIl: null,
    scadenza: null,
    giocatori: {},
    risposte: {},
    bloccati: [],
  };
}

const pulisciNome = (nome: string): string => nome.trim().replace(/\s+/g, ' ').slice(0, NOME_MAX);
/**
 * Nome come lo legge una persona, per il confronto (change quiz-robusto): varianti dello stesso carattere unificate, senza
 * caratteri invisibili (il braille vuoto non è tra quelli dichiarati invisibili da Unicode).
 */
const comeSiLegge = (nome: string): string =>
  nome
    .normalize('NFKC')
    .replace(/[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Cc}\u2800]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('it');
const nomeUsato = (s: StatoPartita, nome: string, tranne?: string): boolean => {
  const letto = comeSiLegge(nome);
  return Object.values(s.giocatori).some((g) => g.id !== tranne && comeSiLegge(g.nome) === letto);
};

/** Il giocatore con quell'id, solo se è davvero in partita. */
const giocatoreDi = (s: StatoPartita, id: string): Giocatore | undefined =>
  Object.hasOwn(s.giocatori, id) ? s.giocatori[id] : undefined;

const no = (stato: StatoPartita, errore: string): Esito => ({ stato, errore });

/** Tutti i giocatori hanno risposto alla domanda corrente (diretta). */
const tuttiRisposto = (s: StatoPartita): boolean => {
  const ids = Object.keys(s.giocatori);
  const date = s.risposte[s.indice] ?? {};
  return ids.length > 0 && ids.every((id) => date[id]);
};

const apri = (s: StatoPartita, indice: number, adesso: number) => {
  s.fase = 'domanda';
  s.indice = indice;
  s.apertaIl = adesso;
  s.scadenza = adesso + s.secondi * 1000;
  s.risposte[indice] = {};
};

const chiudi = (s: StatoPartita) => {
  s.fase = 'rivelazione';
  s.scadenza = null;
};

/**
 * Copia dello stato da modificare: i giocatori e l'elenco delle risposte sono nuovi, domande e risposte già date restano
 * le stesse perché nessuna azione le cambia sul posto (un test lo controlla con uno stato congelato). Una copia completa a
 * ogni messaggio, con la sala piena, costava più dell'azione (change quiz-sala-piena).
 */
const copia = (s: StatoPartita): StatoPartita => ({
  ...s,
  giocatori: Object.fromEntries(Object.entries(s.giocatori).map(([id, g]) => [id, { ...g }])),
  risposte: { ...s.risposte },
  bloccati: [...s.bloccati],
});

export function applica(stato: StatoPartita, azione: Azione, adesso: number): Esito {
  const s = copia(stato);
  switch (azione.tipo) {
    case 'entra': {
      const esistente = azione.gettone
        ? Object.values(s.giocatori).find((g) => g.gettone === azione.gettone)
        : undefined;
      // niente da salvare: chi rientra ritrova il suo giocatore com'era
      if (esistente) return { stato, giocatore: { id: esistente.id, gettone: esistente.gettone } };
      const segnoDispositivo = azione.dispositivo ? 'disp:' + azione.dispositivo : null;
      if (
        (azione.gettone && s.bloccati.includes(azione.gettone)) ||
        (segnoDispositivo && s.bloccati.includes(segnoDispositivo))
      )
        return no(stato, 'Sei stato tolto da questa partita.');
      const nome = pulisciNome(azione.nome);
      if (!comeSiLegge(nome)) return no(stato, 'Scrivi il tuo nome o un soprannome.');
      if (s.fase === 'podio') return no(stato, 'La partita è finita.');
      if (Object.keys(s.giocatori).length >= MAX_GIOCATORI) return no(stato, 'La partita è al completo.');
      if (nomeUsato(s, nome)) return no(stato, 'Questo nome è già in gara: aggiungi un soprannome.');
      if (
        azione.dispositivo &&
        Object.values(s.giocatori).filter((g) => g.dispositivo === azione.dispositivo).length >= MAX_PER_DISPOSITIVO
      )
        return no(stato, `Da questo telefono sono già in gara ${MAX_PER_DISPOSITIVO} giocatori.`);
      s.giocatori[azione.nuovoId] = {
        id: azione.nuovoId,
        gettone: azione.nuovoGettone,
        ...(azione.dispositivo ? { dispositivo: azione.dispositivo } : {}),
        nome,
        avatar: avatarNormale(azione.avatar),
        entrato: adesso,
        meta: '',
        indiceLibero: 0,
        apertaLibera: s.modalita === 'libera' && s.fase === 'domanda' ? adesso : null,
      };
      return { stato: s, giocatore: { id: azione.nuovoId, gettone: azione.nuovoGettone } };
    }

    case 'rispondi': {
      const g = giocatoreDi(s, azione.giocatore);
      if (!g) return no(stato, 'Giocatore sconosciuto.');
      const domanda = s.domande[azione.domanda];
      if (!domanda || azione.scelta < 0 || azione.scelta >= domanda.opzioni.length)
        return no(stato, 'Risposta non valida.');
      if (s.fase !== 'domanda') return no(stato, 'La domanda è chiusa.');
      const aperta = s.modalita === 'libera' ? g.apertaLibera : s.apertaIl;
      const corrente = s.modalita === 'libera' ? g.indiceLibero : s.indice;
      if (azione.domanda !== corrente || aperta === null) return no(stato, 'Questa domanda non è aperta.');
      if (s.risposte[azione.domanda]?.[g.id]) return no(stato, 'Hai già risposto.');
      const ms = adesso - aperta;
      if (!inTempo(ms, s.secondi)) return no(stato, 'Tempo scaduto.');
      const giusta = azione.scelta === domanda.corretta;
      s.risposte[azione.domanda] = {
        ...s.risposte[azione.domanda],
        [g.id]: { scelta: azione.scelta, ms, giusta, punti: punti(giusta, ms, s.secondi) },
      };
      if (s.modalita === 'diretta' && tuttiRisposto(s)) chiudi(s);
      return { stato: s };
    }

    case 'prossima': {
      const g = giocatoreDi(s, azione.giocatore);
      if (!g || s.modalita !== 'libera' || s.fase !== 'domanda') return no(stato, 'Non puoi andare avanti adesso.');
      const aperta = g.apertaLibera;
      const scaduta = aperta !== null && !inTempo(adesso - aperta, s.secondi);
      if (!s.risposte[g.indiceLibero]?.[g.id] && !scaduta) return no(stato, 'Rispondi prima di andare avanti.');
      g.indiceLibero += 1;
      g.apertaLibera = g.indiceLibero < s.domande.length ? adesso : null;
      return { stato: s };
    }

    case 'meta': {
      const g = giocatoreDi(s, azione.giocatore);
      if (!g) return no(stato, 'Giocatore sconosciuto.');
      const meta = azione.testo.trim().slice(0, META_MAX);
      // stesso testo: niente da salvare (ogni salvataggio è una scrittura nello storage)
      if (meta === g.meta) return { stato };
      if ((g.cambiMeta ?? 0) >= CAMBI_META_MAX) return no(stato, 'Hai già cambiato la meta troppe volte.');
      g.meta = meta;
      g.cambiMeta = (g.cambiMeta ?? 0) + 1;
      return { stato: s };
    }

    case 'attesa':
      s.fase = 'attesa';
      s.scadenza = null;
      return { stato: s };

    case 'lancia': {
      if (s.modalita !== 'diretta') return no(stato, 'In modalità libera ogni giocatore va avanti da solo.');
      if (!s.domande[azione.indice]) return no(stato, 'Domanda inesistente.');
      // un doppio "Prossima domanda" non rilancia la domanda cancellando le risposte già date
      if (s.risposte[azione.indice]) return no(stato, 'Questa domanda è già stata lanciata.');
      apri(s, azione.indice, adesso);
      return { stato: s };
    }

    case 'rivela':
      if (s.fase !== 'domanda' || s.modalita !== 'diretta') return no(stato, 'Nessuna domanda aperta.');
      chiudi(s);
      return { stato: s };

    case 'scadenza':
      if (s.fase !== 'domanda' || s.modalita !== 'diretta' || s.scadenza === null || adesso < s.scadenza)
        return { stato };
      chiudi(s);
      return { stato: s };

    case 'classifica':
      if (s.indice < 0 && s.modalita === 'diretta') return no(stato, 'La partita non è ancora iniziata.');
      s.fase = 'classifica';
      s.scadenza = null;
      return { stato: s };

    case 'podio':
      s.fase = 'podio';
      s.scadenza = null;
      for (const g of Object.values(s.giocatori)) g.apertaLibera = null;
      return { stato: s };

    case 'modalita': {
      if (s.fase !== 'attesa') return no(stato, 'La modalità si cambia solo in attesa.');
      s.modalita = azione.modalita;
      if (azione.modalita === 'libera') {
        // in libera la partita parte subito: ognuno apre la sua prima domanda adesso
        s.fase = 'domanda';
        s.indice = -1;
        s.scadenza = null;
        for (const g of Object.values(s.giocatori)) {
          g.apertaLibera = g.indiceLibero < s.domande.length ? adesso : null;
        }
      }
      return { stato: s };
    }

    case 'togli': {
      const tolto = giocatoreDi(s, azione.giocatore);
      if (!tolto) return no(stato, 'Giocatore sconosciuto.');
      s.bloccati.push(tolto.gettone);
      // anche il telefono: non rientra subito con un altro nome
      if (tolto.dispositivo) s.bloccati.push('disp:' + tolto.dispositivo);
      const senza = <T>(o: Record<string, T>) =>
        Object.fromEntries(Object.entries(o).filter(([id]) => id !== azione.giocatore));
      s.giocatori = senza(s.giocatori);
      s.risposte = Object.fromEntries(Object.entries(s.risposte).map(([i, r]) => [i, senza(r)]));
      if (s.modalita === 'diretta' && s.fase === 'domanda' && tuttiRisposto(s)) chiudi(s);
      return { stato: s };
    }

    case 'rinomina': {
      const g = giocatoreDi(s, azione.giocatore);
      if (!g) return no(stato, 'Giocatore sconosciuto.');
      const nome = pulisciNome(azione.nome);
      if (!comeSiLegge(nome)) return no(stato, 'Scrivi il nuovo nome.');
      if (nomeUsato(s, nome, g.id)) return no(stato, 'Questo nome è già in gara.');
      g.nome = nome;
      return { stato: s };
    }

    case 'azzera': {
      const pulita = nuovaPartita(s.partitaId, s.titolo, s.secondi, s.domande);
      pulita.bloccati = s.bloccati;
      for (const g of Object.values(s.giocatori))
        pulita.giocatori[g.id] = { ...g, meta: '', cambiMeta: 0, indiceLibero: 0, apertaLibera: null };
      return { stato: pulita };
    }

    case 'svuota': {
      const vuota = nuovaPartita(s.partitaId, s.titolo, s.secondi, s.domande);
      vuota.bloccati = s.bloccati;
      return { stato: vuota };
    }
  }
}
