// Stato delle uscite, avvisi e testi per i partecipanti (change strumenti-direttivo, spec gestione-direttivo).

import { statoTessera } from './tessera';

export type StatoUscita = '' | 'rimandata' | 'annullata';
export const NOME_STATO_USCITA: Record<Exclude<StatoUscita, ''>, string> = {
  rimandata: 'Rimandata',
  annullata: 'Annullata',
};

/** Uscita ferma: annullata o rimandata, quindi da non presentare come in programma (change uscite-annullate-chiare). */
export const ferma = (e: { stato?: string | null }): boolean => e.stato === 'annullata' || e.stato === 'rimandata';

/**
 * Eventi da mettere in cima alla home (change uscite-annullate-chiare): `prossima` è il primo evento non fermo,
 * `ferme` le uscite annullate o rimandate che lo precedono. Se nessun evento è valido `prossima` manca e `ferme`
 * sono tutti gli eventi. Gli eventi arrivano già in ordine di data.
 */
export function inEvidenza<T extends { stato?: string | null }>(eventi: readonly T[]): { prossima?: T; ferme: T[] } {
  const k = eventi.findIndex((e) => !ferma(e));
  return k < 0 ? { ferme: [...eventi] } : { prossima: eventi[k], ferme: eventi.slice(0, k) };
}

const dataIt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Iscritto come lo vede il calcolo degli avvisi (solo iscritti non in coda e non disdetti). */
export interface IscrittoAvvisi {
  id: number;
  nome: string;
  /** null per gli ospiti */
  utente_id: number | null;
  email: string | null;
  /** soci: 0 se la persona non è nel Libro Soci */
  socio: number | null;
  scadenza: string | null;
  quota_anno: number | null;
  tessera_consegnata: number | null;
  /** ospiti: la loro email è di un socio; 1 attivo, 0 disattivato, null nessuno */
  email_di_socio: number | null;
}

export interface AvvisoUscita {
  iscrizione_id: number;
  nome: string;
  testo: string;
}

/** Avvisi dell'elenco iscritti: tessere scadute o che scadono prima dell'uscita, ospiti che sono soci, senza email. */
export function avvisiUscita(iscritti: IscrittoAvvisi[], dataUscita: string, oggi: string): AvvisoUscita[] {
  const avvisi: AvvisoUscita[] = [];
  const di = (x: IscrittoAvvisi, testo: string) => avvisi.push({ iscrizione_id: x.id, nome: x.nome, testo });
  for (const x of iscritti) {
    if (x.utente_id === null) {
      if (!x.email) di(x, 'iscritto senza email');
      else if (x.email_di_socio === 1) di(x, 'è socio, ma si è iscritto come ospite');
      else if (x.email_di_socio === 0) di(x, 'ex socio, iscritto come ospite');
      continue;
    }
    if (x.socio === 0) {
      di(x, 'non risulta nel Libro Soci');
      continue;
    }
    const t = statoTessera(x, oggi);
    if (t.stato === 'scaduta') di(x, 'tessera scaduta');
    else if (t.scadenza && t.scadenza < dataUscita) di(x, `la tessera scade prima dell'uscita (${dataIt(t.scadenza)})`);
    if (!x.tessera_consegnata) di(x, 'tessera cartacea non ancora consegnata');
  }
  return avvisi;
}

interface UscitaTesti {
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  difficolta?: string | null;
  km?: number | null;
  dislivello?: number | null;
}

const FIRMA = ['', 'Il direttivo Tre Quinti Trekking APS'];

/** Modelli di testo per i partecipanti, da modificare prima di copiarli. */
export function modelliComunicazione(e: UscitaTesti): { nome: string; oggetto: string; testo: string }[] {
  const quando = `del ${dataIt(e.data)}`;
  const dati = [
    e.difficolta && `difficoltà ${e.difficolta}`,
    e.km && `${e.km} km`,
    e.dislivello && `${e.dislivello} m di dislivello`,
  ]
    .filter(Boolean)
    .join(', ');
  return [
    {
      nome: 'Annullamento',
      oggetto: `Annullata: ${e.titolo} ${quando}`,
      testo: [
        'Ciao a tutti,',
        '',
        `purtroppo l'uscita "${e.titolo}" ${quando} è annullata.`,
        'Ci dispiace per il cambio di programma; vi aggiorneremo appena possibile sulla prossima occasione.',
        ...FIRMA,
      ].join('\n'),
    },
    {
      nome: 'Informazioni utili',
      oggetto: `Informazioni per ${e.titolo} ${quando}`,
      testo: [
        'Ciao a tutti!',
        '',
        `Ecco qualche informazione per l'uscita "${e.titolo}" ${quando}.`,
        `Ritrovo${e.ritrovo ? ` ${e.ritrovo}` : ''}${e.ora ? ` alle ${e.ora}` : ''}.`,
        ...(dati ? [`Percorso; ${dati}.`] : []),
        'Portate scarponi, acqua, pranzo al sacco e una giacca antivento.',
        'Per qualsiasi dubbio rispondete pure a questo messaggio.',
        ...FIRMA,
      ].join('\n'),
    },
  ];
}

/**
 * Il testo di una comunicazione parla di un annullamento o di un rinvio dell'uscita? Serve solo a proporre al direttivo
 * di cambiare anche lo stato (change annullamento-che-annulla): "annullare l'iscrizione" non conta, "è annullata" sì.
 */
export function parlaDiAnnullamento(testo: string): 'annullata' | 'rimandata' | null {
  const t = testo.toLowerCase();
  if (/\b(annullat[aoie]|annullament[oi]|annulliamo|cancellat[aoie])\b/.test(t)) return 'annullata';
  if (/\b(rimandat[aoie]|rinviat[aoie]|rinvio|rimandiamo|rinviamo|posticipat[aoie]|posticipiamo)\b/.test(t))
    return 'rimandata';
  return null;
}

/** Email di disdetta per un iscritto: oggetto e testo da aprire nella posta. */
export function testoDisdetta(nome: string, e: UscitaTesti): { oggetto: string; testo: string } {
  const primo = nome.trim().split(/\s+/)[0] ?? nome;
  return {
    oggetto: `Disdetta: ${e.titolo} del ${dataIt(e.data)}`,
    testo: [
      `Ciao ${primo},`,
      '',
      `abbiamo registrato la tua disdetta per l'uscita "${e.titolo}" del ${dataIt(e.data)}.`,
      'Grazie per averci avvisato, speriamo di vederti presto sui sentieri!',
      ...FIRMA,
    ].join('\n'),
  };
}
