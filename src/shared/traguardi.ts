// Storico e traguardi personali di "Le mie uscite" (change area-socio-arricchita, spec iscrizioni-uscite
// "Le mie uscite", "Traguardi personali", "Traguardo delle quattro stagioni"). Funzione pura: si calcola nel
// browser dalla risposta di /api/mie, anche dalla copia offline. Niente classifiche né confronti tra soci.

import { migliaia } from './formatta';

/** Numero con il punto delle migliaia anche sotto 10.000 ("3.500"), come scrivono i traguardi ("1.000 m"). */
export { migliaia };

/** Quanto serve di un'iscrizione di /api/mie. */
export interface UscitaStorico {
  data: string;
  tipo?: string | null;
  difficolta?: string | null;
  km?: number | null;
  dislivello?: number | null;
  auto?: number | null;
  posti_auto?: number | null;
  /** 1 = va direttamente alla partenza */
  partenza?: number | null;
  /** 1 = conta come uscita fatta (regola del direttivo, calcolata dal server) */
  fatta?: number | null;
}

export type IdTraguardo = 'prima' | 'dieci' | 'venticinque' | 'cento-km' | 'mille' | 'ee' | 'stagioni' | 'auto';

export interface Traguardo {
  id: IdTraguardo;
  nome: string;
  /** cosa serve per raggiungerlo */
  regola: string;
  raggiunto: boolean;
  /** quanto manca, solo se non raggiunto e se si può dire ("ancora 3", "manca l'autunno") */
  manca: string | null;
}

export interface Storico {
  /** uscite fatte, di ogni tipo */
  fatte: number;
  /** km delle escursioni fatte che li indicano, arrotondati */
  km: number;
  /** metri di salita delle escursioni fatte che li indicano */
  salita: number;
  /** quante volte l'Everest (8.849 m) fa la salita, con un decimale */
  everest: number;
  /** uscite fatte per anno, dal più vecchio */
  perAnno: { anno: number; uscite: number }[];
  /** numeri sulle auto, senza nomi di altri soci */
  auto: StatisticheAuto;
  traguardi: Traguardo[];
}

export interface StatisticheAuto {
  /** uscite fatte con la propria auto */
  guidate: number;
  /** posti liberi offerti in quelle uscite */
  posti: number;
  /** escursioni fatte senza la propria auto, partendo dal ritrovo */
  passeggero: number;
  /** escursioni fatte andando direttamente alla partenza */
  partenza: number;
}

export const EVEREST_M = 8849;

export type Stagione = 'inverno' | 'primavera' | 'estate' | 'autunno';
export const STAGIONI: Stagione[] = ['inverno', 'primavera', 'estate', 'autunno'];

/** Stagione della data AAAA-MM-GG: inverno dicembre-febbraio, primavera marzo-maggio, e così via. */
export function stagioneDi(data: string): Stagione {
  const mese = Number(data.slice(5, 7));
  if (mese === 12 || mese <= 2) return 'inverno';
  if (mese <= 5) return 'primavera';
  if (mese <= 8) return 'estate';
  return 'autunno';
}

/** Escursione che vale per "Prima EE": le uscite del sito dicono "Difficile", l'archivio anche "EE" (scelta del direttivo). */
export const eEE = (x: Pick<UscitaStorico, 'difficolta'>): boolean =>
  ['ee', 'difficile'].includes((x.difficolta ?? '').trim().toLowerCase());

const ancora = (n: number, unita = '') => `ancora ${migliaia(n)}${unita}`;

const NOME_STAGIONE: Record<Stagione, string> = {
  inverno: "l'inverno",
  primavera: 'la primavera',
  estate: "l'estate",
  autunno: "l'autunno",
};

/** "manca l'autunno", "mancano l'estate e l'autunno". */
function mancanoStagioni(mancanti: Stagione[]): string {
  const nomi = mancanti.map((s) => NOME_STAGIONE[s]);
  if (nomi.length === 1) return `manca ${nomi[0]}`;
  return `mancano ${nomi.slice(0, -1).join(', ')} e ${nomi[nomi.length - 1]}`;
}

/** Totali, uscite per anno e gli otto traguardi dalle iscrizioni del socio. */
export function calcolaStorico(iscrizioni: UscitaStorico[]): Storico {
  const fatte = iscrizioni.filter((x) => x.fatta === 1);
  const escursioni = fatte.filter((x) => (x.tipo ?? 'escursione') === 'escursione');
  const km = Math.round(escursioni.reduce((t, x) => t + (x.km && x.km > 0 ? x.km : 0), 0));
  const salita = escursioni.reduce((t, x) => t + (x.dislivello && x.dislivello > 0 ? x.dislivello : 0), 0);
  const maxSalita = escursioni.reduce((m, x) => Math.max(m, x.dislivello ?? 0), 0);
  const conAuto = fatte.filter((x) => x.auto).length;
  const auto: StatisticheAuto = {
    guidate: conAuto,
    posti: fatte.reduce((t, x) => t + (x.auto ? Math.max(0, x.posti_auto ?? 0) : 0), 0),
    passeggero: escursioni.filter((x) => !x.auto && !x.partenza).length,
    partenza: escursioni.filter((x) => !x.auto && x.partenza).length,
  };
  const stagioni = new Set(escursioni.map((x) => stagioneDi(x.data)));
  const mancanti = STAGIONI.filter((s) => !stagioni.has(s));

  const anni = new Map<number, number>();
  for (const x of fatte) {
    const a = Number(x.data.slice(0, 4));
    anni.set(a, (anni.get(a) ?? 0) + 1);
  }
  const perAnno = [...anni.entries()].sort((a, b) => a[0] - b[0]).map(([anno, uscite]) => ({ anno, uscite }));

  const conta = (id: IdTraguardo, nome: string, regola: string, valore: number, soglia: number, unita = '') => ({
    id,
    nome,
    regola,
    raggiunto: valore >= soglia,
    manca: valore >= soglia ? null : ancora(Math.ceil(soglia - valore), unita),
  });

  const traguardi: Traguardo[] = [
    conta('prima', 'Primo evento', 'Il primo evento con noi', fatte.length, 1),
    conta('dieci', '10 eventi', '10 eventi fatti', fatte.length, 10),
    conta('venticinque', '25 eventi', '25 eventi fatti', fatte.length, 25),
    conta('cento-km', '100 km', '100 km a piedi in totale', km, 100, ' km'),
    {
      id: 'mille',
      nome: '1.000 m in un giorno',
      regola: "Un'escursione con almeno 1.000 m di dislivello",
      raggiunto: maxSalita >= 1000,
      manca: maxSalita >= 1000 || maxSalita <= 0 ? null : `la più alta: ${migliaia(maxSalita)} m`,
    },
    {
      id: 'ee',
      nome: 'Prima EE',
      regola: "Un'escursione difficile, per escursionisti esperti (EE)",
      raggiunto: escursioni.some(eEE),
      manca: null,
    },
    {
      id: 'stagioni',
      nome: 'Quattro stagioni',
      regola: 'Escursioni in inverno, primavera, estate e autunno',
      raggiunto: mancanti.length === 0,
      manca: mancanti.length ? mancanoStagioni(mancanti) : null,
    },
    conta('auto', "5 volte con l'auto", '5 eventi con la tua auto', conAuto, 5),
  ];

  return {
    fatte: fatte.length,
    km,
    salita,
    everest: Math.floor((salita / EVEREST_M) * 10) / 10,
    perAnno,
    auto,
    traguardi,
  };
}
