// Equipaggi delle auto di un'uscita (change strumenti-direttivo, spec gestione-direttivo "Equipaggi automatici").
// Funzione pura: il risultato non si salva, si ricalcola a ogni apertura e segue iscrizioni e disdette.

/** Passeggeri al massimo per auto: auto da 5 posti. */
export const MAX_PASSEGGERI = 4;

export interface PersonaAuto {
  /** id dell'iscrizione */
  id: number;
  nome: string;
  /** id del socio, null per gli ospiti */
  utente_id: number | null;
  auto: number;
  posti_auto: number;
  /** 1 = va direttamente alla partenza */
  partenza: number;
  /** iscrizione dell'autista scelta solo per questa uscita */
  passaggio_id: number | null;
  /** socio con cui viaggia di solito */
  passaggio_abituale: number | null;
}

export interface Equipaggio<P extends PersonaAuto = PersonaAuto> {
  autista: P;
  posti: number;
  passeggeri: P[];
}

export interface Equipaggi<P extends PersonaAuto = PersonaAuto> {
  /** chi va direttamente alla partenza (se guida, la sua auto parte da lì) */
  partenza: P[];
  auto: Equipaggio<P>[];
  /** chi resta senza posto */
  senza: P[];
}

/**
 * Forma le auto: prima i passaggi scelti per l'uscita, poi quelli abituali, se l'autista c'è e ha posto; gli altri
 * vanno per primi nelle auto meno piene, nell'ordine in cui arrivano (ordine di iscrizione).
 */
export function formaEquipaggi<P extends PersonaAuto>(iscritti: P[]): Equipaggi<P> {
  const partenza = iscritti.filter((x) => x.partenza);
  const qui = iscritti.filter((x) => !x.partenza);
  const auto: Equipaggio<P>[] = qui
    .filter((x) => x.auto)
    .map((x) => ({ autista: x, posti: Math.max(0, Math.min(MAX_PASSEGGERI, x.posti_auto)), passeggeri: [] }));
  const passeggeri = qui.filter((x) => !x.auto);
  const libera = (a: Equipaggio<P> | undefined) => !!a && a.passeggeri.length < a.posti;
  const restano: P[] = [];
  // 1) passaggio scelto per questa uscita
  for (const p of passeggeri) {
    const a = auto.find((x) => x.autista.id === p.passaggio_id);
    if (p.passaggio_id && libera(a)) a?.passeggeri.push(p);
    else restano.push(p);
  }
  // 2) passaggio abituale
  const ancora: P[] = [];
  for (const p of restano) {
    const a = auto.find((x) => x.autista.utente_id !== null && x.autista.utente_id === p.passaggio_abituale);
    if (p.passaggio_abituale && libera(a)) a?.passeggeri.push(p);
    else ancora.push(p);
  }
  // 3) gli altri nell'auto meno piena (a parità, la prima)
  const senza: P[] = [];
  for (const p of ancora) {
    let meglio: Equipaggio<P> | undefined;
    for (const a of auto) if (libera(a) && (!meglio || a.passeggeri.length < meglio.passeggeri.length)) meglio = a;
    if (meglio) meglio.passeggeri.push(p);
    else senza.push(p);
  }
  return { partenza, auto, senza };
}

/** "Mario Rossi" diventa "Mario R.": nel testo per il gruppo bastano nome e iniziale. */
export const nomeBreve = (nome: string): string => {
  const [primo, ...resto] = nome.trim().split(/\s+/);
  const ultimo = resto[resto.length - 1];
  return ultimo ? `${primo} ${ultimo[0]?.toUpperCase()}.` : (primo ?? '');
};

/** Testo semplice da incollare nel gruppo dell'uscita: ritrovo, ora e auto, senza numeri di telefono. */
export function testoPerGruppo(
  e: { titolo: string; data: string; ora: string | null; ritrovo: string | null },
  eq: Equipaggi,
): string {
  const d = `${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`;
  const righe = [`${e.titolo}, ${d}`];
  if (e.ritrovo || e.ora) righe.push(`Ritrovo${e.ritrovo ? ` ${e.ritrovo}` : ''}${e.ora ? ` alle ${e.ora}` : ''}`);
  righe.push('');
  eq.auto.forEach((a, n) => {
    const chi = a.passeggeri.map((p) => nomeBreve(p.nome)).join(', ');
    righe.push(`Auto ${n + 1} di ${nomeBreve(a.autista.nome)}${chi ? `; con ${chi}` : ''}`);
  });
  if (eq.partenza.length)
    righe.push(`Direttamente alla partenza; ${eq.partenza.map((p) => nomeBreve(p.nome)).join(', ')}`);
  if (eq.senza.length) righe.push(`Ancora senza passaggio; ${eq.senza.map((p) => nomeBreve(p.nome)).join(', ')}`);
  return righe.join('\n');
}
