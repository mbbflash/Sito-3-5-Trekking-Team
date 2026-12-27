// Testi delle ricevute (change ricevute-direttivo, spec ricevute). Ogni frase fiscale ha accanto il suo riferimento:
// se la legge cambia si cambia qui con una PR piccola. Mai l'art. 148 del TUIR, che dal 2026 non vale più per gli ETS,
// e mai percentuali diverse dal 30% per le APS.
//
// Riferimenti verificati il 20 dicembre 2026:
// - art. 83 D.Lgs. 117/2017: detrazione 30% fino a 30.000 € oppure deduzione nel limite del 10% del reddito, solo con
//   versamenti tracciabili; eccedenza della deduzione riportabile fino al quarto periodo d'imposta;
// - art. 8 D.Lgs. 117/2017: destinazione del patrimonio alle attività statutarie;
// - art. 79, comma 6, D.Lgs. 117/2017: le quote associative non concorrono a formare il reddito;
// - art. 82, comma 5, D.Lgs. 117/2017: esenzione dall'imposta di bollo.

import {
  ENTE,
  MEZZO_IN_FRASE,
  NOME_MEZZO,
  dataBreve,
  dataLunga,
  euro,
  importoInLettere,
  numeroRicevuta,
  tracciabile,
  type DatiRicevuta,
} from './ricevute-doc';

/** Pezzo di testo, in grassetto se `b`. */
export interface Segmento {
  t: string;
  b?: boolean;
}
export type Paragrafo = Segmento[];

export interface CellaRiquadro {
  etichetta: string;
  valore: string;
  nota: string;
}

/** Tutto il testo di una ricevuta, nell'ordine in cui il PDF lo impagina. */
export interface ModelloRicevuta {
  titolo: string;
  /** "N. 01/27-D · Lucca, 22 gennaio 2027" */
  intestazione: string;
  luogoData: string;
  chi: string;
  /** prima riga il nome, in grassetto */
  persona: string[];
  riquadro: [CellaRiquadro, CellaRiquadro, CellaRiquadro];
  paragrafi: Paragrafo[];
  fisco: { etichetta: string | null; blocchi: { punto: boolean; testo: Paragrafo }[] };
  firma: { etichetta: string; nome: string };
  piede: [string, string];
  /** scritta di traverso sulla pagina */
  timbro: 'ANTEPRIMA' | 'ANNULLATA' | null;
}

export const BOLLO = 'Esente da imposta di bollo ai sensi dell’art. 82, comma 5, D.Lgs. 117/2017.';

const p = (...pezzi: (string | [string])[]): Paragrafo =>
  pezzi.map((x) => (typeof x === 'string' ? { t: x } : { t: x[0], b: true }));

const NOME_TESSERA = { partecipante: 'socio partecipante', sostenitore: 'socio sostenitore' } as const;

function donazione(
  d: DatiRicevuta,
): Pick<ModelloRicevuta, 'titolo' | 'chi' | 'persona' | 'riquadro' | 'paragrafi' | 'fisco' | 'firma'> {
  const chi = `${d.nome} ${d.cognome}`.trim();
  const importo = `${euro(d.importo_cent)} (${importoInLettere(d.importo_cent)})`;
  const fisco: ModelloRicevuta['fisco'] = tracciabile(d.mezzo)
    ? {
        etichetta: 'Agevolazioni fiscali · art. 83 D.Lgs. 117/2017',
        blocchi: [
          {
            punto: false,
            testo: p(
              'L’erogazione è stata fatta con un mezzo di pagamento tracciabile a favore di un ente del Terzo settore iscritto al RUNTS.',
            ),
          },
          {
            punto: true,
            testo: p(
              ['Persone fisiche'],
              ', in alternativa tra loro: detrazione dall’imposta lorda del ',
              ['30%'],
              ' dell’importo, su erogazioni fino a 30.000 € l’anno; oppure deduzione dal reddito complessivo nel limite del ',
              ['10%'],
              ' del reddito dichiarato.',
            ),
          },
          {
            punto: true,
            testo: p(['Enti e società'], ': deduzione nel limite del 10% del reddito complessivo dichiarato.'),
          },
          {
            punto: true,
            testo: p(
              'Se la deduzione supera il reddito complessivo dichiarato, al netto di tutte le deduzioni, l’eccedenza si può dedurre nei periodi d’imposta successivi, non oltre il quarto.',
            ),
          },
          {
            punto: false,
            testo: p(
              'Conserva questa ricevuta insieme alla prova del pagamento (contabile del bonifico, estratto conto o copia dell’assegno).',
            ),
          },
        ],
      }
    : {
        etichetta: 'Agevolazioni fiscali',
        blocchi: [
          {
            punto: false,
            testo: p(
              'L’erogazione è stata ricevuta in contanti: ',
              ['non dà diritto alle detrazioni e deduzioni previste dall’art. 83 D.Lgs. 117/2017'],
              ', che valgono solo per i versamenti con bonifico, carta di pagamento o assegno.',
            ),
          },
        ],
      };
  return {
    titolo: 'Ricevuta per erogazione liberale',
    chi: 'Donatore',
    persona: [chi, ...(d.codice_fiscale ? [`C.F. ${d.codice_fiscale}`] : []), ...(d.indirizzo ? [d.indirizzo] : [])],
    riquadro: [
      { etichetta: 'Importo ricevuto', valore: euro(d.importo_cent), nota: importoInLettere(d.importo_cent) },
      { etichetta: 'Ricevuto il', valore: dataBreve(d.versamento), nota: '' },
      {
        etichetta: 'Mezzo di pagamento',
        valore: NOME_MEZZO[d.mezzo],
        nota: tracciabile(d.mezzo) ? 'tracciabile' : 'non tracciabile',
      },
    ],
    paragrafi: [
      p(
        [ENTE.nome],
        `, nella persona del legale rappresentante ${d.presidente}, dichiara di aver ricevuto da `,
        [chi],
        ' la somma di ',
        [importo],
        ` il ${dataBreve(d.versamento)} ${MEZZO_IN_FRASE[d.mezzo]}, `,
        ['a titolo di erogazione liberale, senza alcuna controprestazione'],
        ' a favore di chi dona.',
      ),
      // art. 8 D.Lgs. 117/2017
      p(
        'La somma sarà utilizzata per lo svolgimento delle attività statutarie, per l’esclusivo perseguimento di finalità civiche, solidaristiche e di utilità sociale (art. 8 D.Lgs. 117/2017).',
      ),
    ],
    fisco,
    firma: { etichetta: 'Il presidente e legale rappresentante', nome: d.presidente },
  };
}

function quota(
  d: DatiRicevuta,
): Pick<ModelloRicevuta, 'titolo' | 'chi' | 'persona' | 'riquadro' | 'paragrafi' | 'fisco' | 'firma'> {
  const chi = `${d.nome} ${d.cognome}`.trim();
  const importo = `${euro(d.importo_cent)} (${importoInLettere(d.importo_cent)})`;
  const tessera = d.tessera ? NOME_TESSERA[d.tessera] : null;
  const anno = d.anno_sociale ?? '';
  const piuSoci = d.altri_soci.length > 0;
  const elenco = [{ nome: chi, tessera: d.numero_tessera ?? '' }, ...d.altri_soci]
    .map((s) => (s.tessera ? `${s.nome} (tessera n. ${s.tessera})` : s.nome))
    .join(', ');
  const paragrafi: Paragrafo[] = [
    piuSoci
      ? p(
          [ENTE.nome],
          ' dichiara di aver ricevuto da ',
          [chi],
          ' la somma di ',
          [importo],
          ' come ',
          ['quota associativa'],
          ` per l’anno sociale ${anno} dei soci ${elenco}.`,
        )
      : p(
          [ENTE.nome],
          ' dichiara di aver ricevuto da ',
          [chi],
          ' la somma di ',
          [importo],
          ' come ',
          ['quota associativa'],
          ` per l’anno sociale ${anno}${tessera ? `, in qualità di ${tessera}` : ''}.`,
        ),
  ];
  if (d.delibera)
    paragrafi.push(
      p(`L’importo delle quote associative è stato deliberato dal Consiglio direttivo il ${dataBreve(d.delibera)}.`),
    );
  return {
    titolo: 'Ricevuta quota associativa',
    chi: 'Socio',
    persona: [
      chi,
      ...(d.codice_fiscale ? [`C.F. ${d.codice_fiscale}`] : []),
      ...(d.numero_tessera ? [`Tessera n. ${d.numero_tessera}`] : []),
    ],
    riquadro: [
      { etichetta: 'Quota versata', valore: euro(d.importo_cent), nota: importoInLettere(d.importo_cent) },
      {
        etichetta: 'Anno sociale',
        valore: anno,
        nota: piuSoci ? `${d.altri_soci.length + 1} soci` : (tessera ?? ''),
      },
      {
        etichetta: 'Pagata il',
        valore: dataBreve(d.versamento),
        nota: MEZZO_IN_FRASE[d.mezzo].replace('tramite', 'con'),
      },
    ],
    paragrafi,
    // art. 79, comma 6, D.Lgs. 117/2017
    fisco: {
      etichetta: null,
      blocchi: [
        {
          punto: false,
          testo: p(
            'La quota associativa non è un’erogazione liberale: ',
            ['non dà diritto a detrazioni o deduzioni fiscali'],
            '. Le quote associative non concorrono a formare il reddito dell’associazione (art. 79, comma 6, D.Lgs. 117/2017).',
          ),
        },
      ],
    },
    firma: { etichetta: 'Il presidente', nome: d.presidente },
  };
}

/** Testi completi di una ricevuta; `anno` è quello della data di emissione. */
export function modelloRicevuta(d: DatiRicevuta, anteprima = false): ModelloRicevuta {
  const parte = d.tipo === 'donazione' ? donazione(d) : quota(d);
  const luogoData = `${ENTE.luogo}, ${dataLunga(d.emessa)}`;
  const numero = d.numero === null ? 'N. --' : `N. ${numeroRicevuta(d.numero, Number(d.emessa.slice(0, 4)), d.tipo)}`;
  return {
    ...parte,
    intestazione: `${numero} · ${luogoData}`,
    luogoData,
    piede: [BOLLO, ENTE.sito],
    timbro: d.annullata ? 'ANNULLATA' : anteprima || d.numero === null ? 'ANTEPRIMA' : null,
  };
}

/** Tutto il testo del modello in una riga: per i test e per cercare parole. */
export function testoModello(m: ModelloRicevuta): string {
  const par = (x: Paragrafo) => x.map((s) => s.t).join('');
  return [
    m.titolo,
    m.intestazione,
    m.chi,
    ...m.persona,
    ...m.riquadro.flatMap((c) => [c.etichetta, c.valore, c.nota]),
    ...m.paragrafi.map(par),
    m.fisco.etichetta ?? '',
    ...m.fisco.blocchi.map((b) => par(b.testo)),
    m.firma.etichetta,
    m.firma.nome,
    ...m.piede,
    m.timbro ?? '',
  ].join(' ');
}
