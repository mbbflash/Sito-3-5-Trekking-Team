// Classifica e riconoscimenti speciali, come nel quiz originale (Passo Svelto, Mai Fuori Sentiero,
// Passo Regolare, Spirito Terzo Tempo). Calcolati sempre dal server.
import type { Riconoscimento, RigaClassifica, StatoPartita } from './tipi';

// uno solo per tutti: crearlo a ogni confronto costa molto più del confronto
const alfabeto = new Intl.Collator('it');

/** `conta`: domande da contare (per il giocatore, solo quelle già svelate); senza, tutte. */
export function classifica(stato: StatoPartita, conta: (indice: number) => boolean = () => true): RigaClassifica[] {
  const righe = Object.values(stato.giocatori).map((g) => {
    let punti = 0;
    let corrette = 0;
    let risposte = 0;
    let tempoMs = 0;
    let corrente = 0;
    let serie = 0;
    for (let i = 0; i < stato.domande.length; i++) {
      const r = conta(i) ? stato.risposte[i]?.[g.id] : undefined;
      if (!r) {
        corrente = 0;
        continue;
      }
      risposte += 1;
      punti += r.punti;
      tempoMs += r.ms;
      if (r.giusta) {
        corrette += 1;
        corrente += 1;
        serie = Math.max(serie, corrente);
      } else corrente = 0;
    }
    return { id: g.id, nome: g.nome, avatar: g.avatar, punti, corrette, risposte, tempoMs, serie, posizione: 0 };
  });
  righe.sort(
    (a, b) => b.punti - a.punti || b.corrette - a.corrette || a.tempoMs - b.tempoMs || alfabeto.compare(a.nome, b.nome),
  );
  // a pari punti, corrette e tempo stessa posizione
  righe.forEach((r, i) => {
    const prima = righe[i - 1];
    r.posizione =
      prima && prima.punti === r.punti && prima.corrette === r.corrette && prima.tempoMs === r.tempoMs
        ? prima.posizione
        : i + 1;
  });
  return righe;
}

const secondi = (ms: number): string => (ms / 1000).toFixed(1).replace('.', ',');

export function riconoscimenti(stato: StatoPartita, righe = classifica(stato)): Riconoscimento[] {
  const attivi = righe.filter((r) => r.risposte > 0);
  const lista: Riconoscimento[] = [];
  const usati = new Set<string>();
  const media = (r: RigaClassifica) => r.tempoMs / r.risposte;
  const aggiungi = (r: RigaClassifica, ric: Omit<Riconoscimento, 'giocatore'>) => {
    lista.push({ ...ric, giocatore: r.id });
    usati.add(r.id);
  };
  if (attivi.length === 0) return lista;

  const veloce = attivi.filter((r) => r.corrette >= 1).sort((a, b) => media(a) - media(b))[0];
  if (veloce)
    aggiungi(veloce, {
      chiave: 'veloce',
      titolo: 'Passo Svelto',
      descrizione: `Media risposta più rapida (${secondi(media(veloce))} s)`,
    });

  const conSerie = attivi.filter((r) => r.serie >= 2);
  const candidatiSerie = conSerie.some((r) => !usati.has(r.id)) ? conSerie.filter((r) => !usati.has(r.id)) : [];
  const serie = candidatiSerie.sort((a, b) => b.serie - a.serie || b.punti - a.punti)[0];
  if (serie)
    aggiungi(serie, {
      chiave: 'serie',
      titolo: 'Mai Fuori Sentiero',
      descrizione: `${serie.serie} risposte esatte di fila`,
    });

  const regolare = attivi
    .filter((r) => r.corrette >= 1 && !usati.has(r.id))
    .sort((a, b) => b.corrette - a.corrette || media(b) - media(a))[0];
  if (regolare)
    aggiungi(regolare, {
      chiave: 'regolare',
      titolo: 'Passo Regolare',
      descrizione: `${regolare.corrette}/${stato.domande.length} esatte con calma e precisione`,
    });

  // l'ultimo tra chi ha giocato davvero: chi non ha mai risposto non "ha onorato la serata"
  const ultimo = attivi[attivi.length - 1];
  if (attivi.length >= 4 && ultimo && !usati.has(ultimo.id))
    aggiungi(ultimo, {
      chiave: 'terzo-tempo',
      titolo: 'Spirito Terzo Tempo',
      descrizione: "Ha onorato la serata fino all'ultima domanda",
    });

  return lista;
}

/** Quante volte è stata scelta ogni risposta della domanda `indice`. */
export function distribuzione(stato: StatoPartita, indice: number): number[] {
  const domanda = stato.domande[indice];
  const conti = (domanda?.opzioni ?? []).map(() => 0);
  for (const [id, r] of Object.entries(stato.risposte[indice] ?? {})) {
    if (stato.giocatori[id] && r.scelta >= 0 && r.scelta < conti.length) conti[r.scelta] = (conti[r.scelta] ?? 0) + 1;
  }
  return conti;
}
