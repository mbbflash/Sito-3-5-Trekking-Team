import { describe, expect, it } from 'vitest';
import {
  applica,
  avatarNormale,
  classifica,
  codificaAvatar,
  condiviso,
  AVATAR_BASE,
  avatarACaso,
  decodificaAvatar,
  daGiocatoreZ,
  daRegiaZ,
  leggi,
  nuovaPartita,
  punti,
  riconoscimenti,
  vistaGiocatore,
  vistaRegia,
  vistaSchermo,
  type Azione,
  type Domanda,
  type StatoPartita,
} from '../../src/shared/quiz';

// Spec quiz-serata, "Partita in diretta calcolata dal server" e "Giocatori senza account" (change quiz-annuale).
const DOMANDE: Domanda[] = [
  {
    categoria: 'Sentieri',
    testo: 'Quanto è alta la Pania della Croce?',
    opzioni: ['1859 m', '1500 m', '2100 m'],
    corretta: 0,
    nota: 'È la regina delle Apuane.',
  },
  { categoria: 'Natura', testo: 'Che animale è il camoscio?', opzioni: ['Bovide', 'Cervide'], corretta: 0, nota: '' },
  {
    categoria: 'Storia',
    testo: 'Anno di fondazione?',
    opzioni: ['2010', '2015', '2018', '2020'],
    corretta: 2,
    nota: '',
  },
];

const T0 = 1_000_000;
function giro(stato: StatoPartita, azioni: [Azione, number][]): StatoPartita {
  return azioni.reduce((s, [a, t]) => {
    const e = applica(s, a, t);
    expect(e.errore, `${a.tipo}: ${e.errore}`).toBeUndefined();
    return e.stato;
  }, stato);
}
const entra = (nome: string, n: number): Extract<Azione, { tipo: 'entra' }> => ({
  tipo: 'entra',
  nome,
  avatar: 'custom:m:2:short:0:none:sun:cap:1:2',
  nuovoId: `g${n}`,
  nuovoGettone: `${n}`.repeat(32).slice(0, 32),
});

describe('punti', () => {
  it('domanda da 20 secondi giusta dopo 5 secondi vale 1375', () => {
    expect(punti(true, 5000, 20)).toBe(1375);
  });
  it('sbagliata vale 0, giusta al limite vale 1000', () => {
    expect(punti(false, 1000, 20)).toBe(0);
    expect(punti(true, 20_500, 20)).toBe(1000);
  });
});

describe('partita in diretta', () => {
  const base = () =>
    giro(nuovaPartita(1, 'Cena 2026', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [entra('Marmotta', 2), T0],
      [{ tipo: 'lancia', indice: 0 }, T0 + 1000],
    ]);

  it('il server misura il tempo e calcola i punti', () => {
    const s = giro(base(), [[{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 6000]]);
    expect(s.risposte[0]?.g1).toEqual({ scelta: 0, ms: 5000, giusta: true, punti: 1375 });
  });

  it('una risposta dopo il tempo più la tolleranza è rifiutata', () => {
    const e = applica(base(), { tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 1000 + 21_001);
    expect(e.errore).toBe('Tempo scaduto.');
  });

  it('non si risponde due volte né a una domanda non aperta', () => {
    const s = giro(base(), [[{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 1 }, T0 + 2000]]);
    expect(applica(s, { tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 3000).errore).toBe(
      'Hai già risposto.',
    );
    expect(applica(s, { tipo: 'rispondi', giocatore: 'g2', domanda: 1, scelta: 0 }, T0 + 3000).errore).toBe(
      'Questa domanda non è aperta.',
    );
  });

  it('quando rispondono tutti la domanda si rivela da sola', () => {
    const s = giro(base(), [
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 2000],
      [{ tipo: 'rispondi', giocatore: 'g2', domanda: 0, scelta: 2 }, T0 + 3000],
    ]);
    expect(s.fase).toBe('rivelazione');
  });

  it('alla scadenza passa a rivelazione, non prima', () => {
    expect(applica(base(), { tipo: 'scadenza' }, T0 + 5000).stato.fase).toBe('domanda');
    expect(applica(base(), { tipo: 'scadenza' }, T0 + 21_000).stato.fase).toBe('rivelazione');
  });

  it('giocatori e proiettore non vedono la risposta giusta prima della rivelazione', () => {
    const s = base();
    const g = vistaGiocatore(s, 'g1', T0 + 2000);
    expect(g.domanda?.corretta).toBeUndefined();
    expect(g.domanda?.restaMs).toBe(19_000);
    expect(JSON.stringify(vistaSchermo(s, T0 + 2000))).not.toContain('regina');
    expect(vistaRegia(s, T0 + 2000).domanda?.corretta).toBe(0);
    const r = giro(s, [[{ tipo: 'rivela' }, T0 + 3000]]);
    expect(vistaGiocatore(r, 'g1', T0 + 3000).domanda).toMatchObject({
      corretta: 0,
      nota: 'È la regina delle Apuane.',
    });
  });

  it('nessuna vista contiene i gettoni', () => {
    const s = base();
    for (const v of [vistaGiocatore(s, 'g1', T0), vistaSchermo(s, T0), vistaRegia(s, T0)])
      expect(JSON.stringify(v)).not.toContain('1111111111');
  });
});

describe('giocatori senza account', () => {
  it('con il gettone si riprende lo stesso giocatore', () => {
    const s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [[entra('Camoscio', 1), T0]]);
    const e = applica(s, { ...entra('', 9), gettone: '1'.repeat(32) }, T0 + 10);
    expect(e.giocatore).toEqual({ id: 'g1', gettone: '1'.repeat(32) });
    expect(Object.keys(e.stato.giocatori)).toEqual(['g1']);
  });
  it('nome vuoto o già usato è rifiutato', () => {
    const s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [[entra('Camoscio', 1), T0]]);
    expect(applica(s, entra('  ', 2), T0).errore).toBeDefined();
    expect(applica(s, entra('camoscio', 2), T0).errore).toContain('già in gara');
  });
  it('un avatar rotto diventa quello di base', () => {
    expect(avatarNormale('<script>')).toBe(codificaAvatar(AVATAR_BASE));
    expect(avatarNormale('v2:m:99:afro:3:full:round:beanie:2:1:risata:grande:2:1:mappa:lago')).toBe(
      'v3:m:0:afro:3:full:round:beanie:2:1:risata:grande:2:1:mappa:lago:lunghi:0:0',
    );
  });
});

describe('modalità libera', () => {
  it('ognuno va avanti col suo tempo misurato dal server', () => {
    let s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [{ tipo: 'modalita', modalita: 'libera' }, T0 + 1000],
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 6000],
    ]);
    expect(s.risposte[0]?.g1?.punti).toBe(1375);
    expect(vistaGiocatore(s, 'g1', T0 + 6000).domanda?.corretta).toBe(0);
    expect(applica(s, { tipo: 'rispondi', giocatore: 'g1', domanda: 1, scelta: 0 }, T0 + 7000).errore).toBeDefined();
    s = giro(s, [
      [{ tipo: 'prossima', giocatore: 'g1' }, T0 + 7000],
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 1, scelta: 0 }, T0 + 9000],
      [{ tipo: 'prossima', giocatore: 'g1' }, T0 + 9500],
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 2, scelta: 2 }, T0 + 10_000],
      [{ tipo: 'prossima', giocatore: 'g1' }, T0 + 10_500],
    ]);
    expect(vistaGiocatore(s, 'g1', T0 + 11_000).io?.finito).toBe(true);
  });
});

describe('classifica e riconoscimenti', () => {
  it('ordina per punti e assegna i riconoscimenti del quiz originale', () => {
    let s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [entra('Marmotta', 2), T0],
      [entra('Stambecco', 3), T0],
      [entra('Scarpone', 4), T0],
    ]);
    // Camoscio sempre giusto e veloce, Marmotta sempre giusta ma lenta, Stambecco giusto solo alla prima,
    // Scarpone sempre sbagliato
    const giuste = [0, 0, 2];
    const sbagliate = [1, 1, 0];
    for (const [i, t] of [
      [0, 10_000],
      [1, 30_000],
      [2, 60_000],
    ] as const) {
      const g = giuste[i] ?? 0;
      const b = sbagliate[i] ?? 0;
      s = giro(s, [
        [{ tipo: 'lancia', indice: i }, T0 + t],
        [{ tipo: 'rispondi', giocatore: 'g1', domanda: i, scelta: g }, T0 + t + 1000],
        [{ tipo: 'rispondi', giocatore: 'g2', domanda: i, scelta: g }, T0 + t + 8000],
        [{ tipo: 'rispondi', giocatore: 'g3', domanda: i, scelta: i === 0 ? g : b }, T0 + t + 3000],
        [{ tipo: 'rispondi', giocatore: 'g4', domanda: i, scelta: b }, T0 + t + 2000],
      ]);
    }
    s = giro(s, [[{ tipo: 'podio' }, T0 + 90_000]]);
    const righe = classifica(s);
    expect(righe.map((r) => r.nome).slice(0, 2)).toEqual(['Camoscio', 'Marmotta']);
    const ric = riconoscimenti(s, righe);
    expect(ric.find((r) => r.chiave === 'veloce')?.giocatore).toBe('g1');
    expect(ric.find((r) => r.chiave === 'serie')?.giocatore).toBe('g2');
    expect(ric.find((r) => r.chiave === 'terzo-tempo')?.giocatore).toBe(righe[3]?.id);
    expect(vistaSchermo(s, T0 + 90_000).riconoscimenti).toHaveLength(ric.length);
  });
});

describe('messaggi', () => {
  it('accetta solo messaggi conformi', () => {
    expect(leggi(daGiocatoreZ, JSON.stringify({ tipo: 'rispondi', domanda: 2, scelta: 1 }))).toEqual({
      tipo: 'rispondi',
      domanda: 2,
      scelta: 1,
    });
    expect(leggi(daGiocatoreZ, JSON.stringify({ tipo: 'rispondi', domanda: 2, scelta: 7 }))).toBeNull();
    expect(leggi(daGiocatoreZ, '{rotto')).toBeNull();
    expect(leggi(daRegiaZ, JSON.stringify({ tipo: 'entra' }))).toBeNull();
    expect(leggi(daGiocatoreZ, JSON.stringify({ tipo: 'entra', nome: 'x'.repeat(99), avatar: 3 }))).toEqual({
      tipo: 'entra',
      nome: 'x'.repeat(40),
      avatar: '',
    });
  });
});

describe('gestione della stanza', () => {
  const stanza = () =>
    giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [entra('Marmotta', 2), T0],
      [{ tipo: 'lancia', indice: 0 }, T0 + 1000],
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 2000],
    ]);

  it('un giocatore tolto sparisce e il suo telefono non rientra', () => {
    const s = giro(stanza(), [[{ tipo: 'togli', giocatore: 'g1' }, T0 + 3000]]);
    expect(classifica(s).map((r) => r.nome)).toEqual(['Marmotta']);
    expect(applica(s, { ...entra('Camoscio', 9), gettone: '1'.repeat(32) }, T0 + 4000).errore).toBe(
      'Sei stato tolto da questa partita.',
    );
  });

  it('il nome cambiato resta con i suoi punti', () => {
    const s = giro(stanza(), [[{ tipo: 'rinomina', giocatore: 'g1', nome: '  Stambecco ' }, T0 + 3000]]);
    expect(classifica(s)[0]).toMatchObject({ nome: 'Stambecco', punti: 1475 });
    expect(applica(s, { tipo: 'rinomina', giocatore: 'g2', nome: 'stambecco' }, T0).errore).toBeDefined();
  });

  it('azzera tiene i giocatori, svuota li toglie tutti', () => {
    const a = giro(stanza(), [[{ tipo: 'azzera' }, T0 + 3000]]);
    expect(a.fase).toBe('attesa');
    expect(Object.keys(a.giocatori)).toEqual(['g1', 'g2']);
    expect(a.risposte).toEqual({});
    // anche i cambi di meta ripartono da capo
    const meta = giro(stanza(), [
      [{ tipo: 'meta', giocatore: 'g1', testo: 'Alpi Apuane' }, T0 + 3000],
      [{ tipo: 'azzera' }, T0 + 4000],
    ]);
    expect(meta.giocatori.g1).toMatchObject({ meta: '', cambiMeta: 0 });
    const v = giro(stanza(), [[{ tipo: 'svuota' }, T0 + 3000]]);
    expect(v.giocatori).toEqual({});
    expect(applica(v, { ...entra('Camoscio', 7), gettone: '1'.repeat(32) }, T0).errore).toBeUndefined();
  });

  it('la regia vede chi è collegato e chi ha risposto', () => {
    const r = vistaRegia(stanza(), T0 + 2500, new Set(['g2']));
    expect(r.presenti).toEqual([
      expect.objectContaining({ id: 'g1', collegato: false, rispostoOra: true }),
      expect.objectContaining({ id: 'g2', collegato: true, rispostoOra: false }),
    ]);
  });
});

describe('avatar', () => {
  it('legge il formato del quiz originale con le parti nuove di base', () => {
    expect(decodificaAvatar('custom:m:2:afro:3:full:round:beanie:2:1')).toMatchObject({
      genere: 'm',
      capelli: 'afro',
      cappello: 'beanie',
      zaino: AVATAR_BASE.zaino,
      sfondo: AVATAR_BASE.sfondo,
    });
  });
  it('una parte fuori elenco torna di base e le altre restano', () => {
    const a = decodificaAvatar('v2:m:9:short:0:none:sun:alpino:3:1:risata:grande:2:1:razzo:vetta');
    expect(a).toMatchObject({ pelle: AVATAR_BASE.pelle, cappello: 'alpino', accessorio: 'nessuno', sfondo: 'vetta' });
  });
  it('legge il formato v2 con pantaloni e scarponi di base', () => {
    expect(decodificaAvatar('v2:m:1:short:0:none:sun:alpino:0:1:risata:grande:2:1:mappa:vetta')).toMatchObject({
      cappello: 'alpino',
      sfondo: 'vetta',
      pantaloni: AVATAR_BASE.pantaloni,
      coloreScarponi: AVATAR_BASE.coloreScarponi,
    });
  });
  it('il formato v3 tiene pantaloni e scarponi e scarta i valori fuori elenco', () => {
    const v3 = 'v3:m:1:short:0:none:sun:alpino:0:1:risata:grande:2:1:mappa:vetta:zip:3:4';
    expect(avatarNormale(v3)).toBe(v3);
    expect(
      decodificaAvatar('v3:m:1:short:0:none:sun:alpino:0:1:risata:grande:2:1:mappa:vetta:gonna:9:2'),
    ).toMatchObject({
      pantaloni: AVATAR_BASE.pantaloni,
      colorePantaloni: AVATAR_BASE.colorePantaloni,
      coloreScarponi: 2,
    });
  });
  it('un avatar a caso è sempre valido', () => {
    let x = 0;
    const a = avatarACaso(() => (x = (x + 0.37) % 1));
    expect(decodificaAvatar(codificaAvatar(a))).toEqual(a);
  });
});

// change quiz-sicuro: la risposta non trapela prima del tempo, limiti per telefono e messaggi inutili
describe('quiz sicuro', () => {
  it('in libera la risposta giusta resta nascosta finché il server accetta ancora risposte', () => {
    const s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [{ tipo: 'modalita', modalita: 'libera' }, T0],
    ]);
    // tempo finito ma dentro la tolleranza di 1 secondo: niente soluzione, e la risposta vale ancora
    expect(vistaGiocatore(s, 'g1', T0 + 20_500).domanda?.corretta).toBeUndefined();
    expect(
      applica(s, { tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 20_500).errore,
    ).toBeUndefined();
    expect(vistaGiocatore(s, 'g1', T0 + 21_001).domanda?.corretta).toBe(0);
  });

  it('in diretta punti e posizione non contano la domanda ancora aperta', () => {
    const s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [entra('Marmotta', 2), T0],
      [{ tipo: 'lancia', indice: 0 }, T0],
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 1000],
    ]);
    expect(vistaGiocatore(s, 'g1', T0 + 2000).io?.punti).toBe(0);
    const svelata = giro(s, [[{ tipo: 'rivela' }, T0 + 3000]]);
    expect(vistaGiocatore(svelata, 'g1', T0 + 3000).io?.punti).toBeGreaterThan(1000);
  });

  it('dallo stesso telefono al massimo due giocatori, e chi è tolto non rientra con un altro nome', () => {
    const dal = (nome: string, n: number) => ({ ...entra(nome, n), dispositivo: 'tel1' });
    let s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [dal('Camoscio', 1), T0],
      [dal('Marmotta', 2), T0],
    ]);
    expect(applica(s, dal('Stambecco', 3), T0).errore).toBe('Da questo telefono sono già in gara 2 giocatori.');
    s = giro(s, [[{ tipo: 'togli', giocatore: 'g1' }, T0]]);
    expect(applica(s, dal('Lupo', 4), T0).errore).toBe('Sei stato tolto da questa partita.');
    expect(applica(s, entra('Lupo', 4), T0).errore).toBeUndefined();
  });

  it('la stessa meta non cambia lo stato, quindi non si salva', () => {
    const s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [{ tipo: 'meta', giocatore: 'g1', testo: 'Pania' }, T0],
    ]);
    expect(applica(s, { tipo: 'meta', giocatore: 'g1', testo: ' Pania ' }, T0).stato).toBe(s);
  });

  it('un doppio "Prossima domanda" non rilancia la domanda e non cancella le risposte', () => {
    const s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [entra('Marmotta', 2), T0],
      [{ tipo: 'lancia', indice: 0 }, T0],
      [{ tipo: 'rispondi', giocatore: 'g1', domanda: 0, scelta: 0 }, T0 + 1000],
    ]);
    const e = applica(s, { tipo: 'lancia', indice: 0 }, T0 + 1100);
    expect(e.errore).toBe('Questa domanda è già stata lanciata.');
    expect(e.stato.risposte[0]?.g1).toBeDefined();
  });

  it('"Spirito Terzo Tempo" va solo a chi ha risposto almeno una volta', () => {
    let s = giro(nuovaPartita(1, 'Cena', 20, DOMANDE), [
      ...[1, 2, 3, 4, 5].map((n): [Azione, number] => [entra(`G${n}`, n), T0]),
      [{ tipo: 'lancia', indice: 0 }, T0],
    ]);
    s = giro(
      s,
      [1, 2, 3, 4].map((n): [Azione, number] => [
        { tipo: 'rispondi', giocatore: `g${n}`, domanda: 0, scelta: n === 4 ? 1 : 0 },
        T0 + n * 1000,
      ]),
    );
    s = giro(s, [[{ tipo: 'rivela' }, T0 + 9000]]);
    const terzo = riconoscimenti(s).find((r) => r.chiave === 'terzo-tempo');
    expect(terzo?.giocatore).not.toBe('g5');
  });
});

// change quiz-robusto
describe('nomi e identificativi', () => {
  const base = () =>
    giro(nuovaPartita(1, 'Prova', 20, DOMANDE), [
      [entra('Camoscio', 1), T0],
      [entra('Volpe', 2), T0],
    ]);

  it('nomi che si leggono uguali contano come lo stesso', () => {
    for (const nome of [
      'Camo\u200bscio',
      'CAMOSCIO',
      '\u202eCamoscio',
      'Ｃａｍｏｓｃｉｏ',
      'Camoscio\u2800',
      'Camo\u00adscio\ufe0f',
    ])
      expect(applica(base(), entra(nome, 3), T0).errore, nome).toBe(
        'Questo nome è già in gara: aggiungi un soprannome.',
      );
    expect(applica(base(), { tipo: 'rinomina', giocatore: 'g2', nome: 'Camo\u200bscio' }, T0).errore).toBe(
      'Questo nome è già in gara.',
    );
    expect(applica(base(), entra('Camoscio 2', 3), T0).errore).toBeUndefined();
    expect(applica(base(), entra('Zoë 🏔️', 3), T0).stato.giocatori['g3']?.nome).toBe('Zoë 🏔️');
  });

  it('un nome fatto di caratteri invisibili è rifiutato', () => {
    for (const nome of ['\u200b\u200b', '\u3164', '\u2800'])
      expect(applica(base(), entra(nome, 3), T0).errore).toBe('Scrivi il tuo nome o un soprannome.');
  });

  it('la regia agisce solo su giocatori in partita', () => {
    for (const giocatore of ['__proto__', 'constructor', 'toString']) {
      expect(leggi(daRegiaZ, JSON.stringify({ tipo: 'rinomina', giocatore, nome: 'x' }))).toBeNull();
      for (const a of [{ tipo: 'rinomina', giocatore, nome: 'x' } as const, { tipo: 'togli', giocatore } as const])
        expect(applica(base(), a, T0).errore).toBe('Giocatore sconosciuto.');
    }
    expect(({} as { nome?: string }).nome).toBeUndefined();
  });

  it('chi rientra con il gettone non cambia lo stato', () => {
    const s = base();
    expect(applica(s, { ...entra('', 9), gettone: '1'.repeat(32) }, T0 + 10).stato).toBe(s);
  });

  it('la meta si cambia al massimo 20 volte', () => {
    let s = base();
    for (let i = 0; i < 20; i++) s = giro(s, [[{ tipo: 'meta', giocatore: 'g1', testo: `Cima ${i}` }, T0]]);
    expect(applica(s, { tipo: 'meta', giocatore: 'g1', testo: 'Altra' }, T0).errore).toBe(
      'Hai già cambiato la meta troppe volte.',
    );
    expect(s.giocatori['g1']?.meta).toBe('Cima 19');
  });
});

// Change quiz-sala-piena, spec quiz-serata "Sala piena".
describe('sala piena', () => {
  /** Lo stato di prima non si può toccare: se un'azione lo cambia sul posto, qui dà errore. */
  const congela = <T>(v: T): T => {
    if (v && typeof v === 'object' && !Object.isFrozen(v)) {
      Object.freeze(v);
      Object.values(v).forEach(congela);
    }
    return v;
  };
  const rispondi = (n: number, domanda: number, scelta: number): Azione => ({
    tipo: 'rispondi',
    giocatore: `g${n}`,
    domanda,
    scelta,
  });
  const DIRETTA: Azione[] = [
    entra('Camoscio', 1),
    entra('Marmotta', 2),
    entra('Aquila', 3),
    { tipo: 'meta', giocatore: 'g1', testo: 'Pania' },
    { tipo: 'rinomina', giocatore: 'g2', nome: 'Tasso' },
    { tipo: 'lancia', indice: 0 },
    rispondi(1, 0, 0),
    rispondi(2, 0, 1),
    { tipo: 'scadenza' },
    { tipo: 'rivela' },
    { tipo: 'classifica' },
    { tipo: 'lancia', indice: 1 },
    rispondi(2, 1, 0),
    { tipo: 'togli', giocatore: 'g3' },
    { tipo: 'podio' },
    { tipo: 'azzera' },
  ];
  const LIBERA: Azione[] = [
    entra('Camoscio', 1),
    entra('Marmotta', 2),
    entra('Aquila', 3),
    { tipo: 'modalita', modalita: 'libera' },
    rispondi(1, 0, 0),
    { tipo: 'prossima', giocatore: 'g1' },
    rispondi(1, 1, 1),
    rispondi(2, 0, 0),
    { tipo: 'prossima', giocatore: 'g2' },
    { tipo: 'classifica' },
    { tipo: 'attesa' },
    { tipo: 'svuota' },
  ];

  for (const [nome, azioni] of Object.entries({ diretta: DIRETTA, libera: LIBERA }))
    it(`${nome}: nessuna azione cambia lo stato di prima e le viste preparate insieme sono quelle di sempre`, () => {
      let s = congela(nuovaPartita(1, 'Cena 2026', 20, DOMANDE));
      azioni.forEach((a, i) => {
        const ora = T0 + i * 1000;
        s = congela(applica(s, a, ora).stato);
        const insieme = condiviso(s, ora);
        for (const id of [...Object.keys(s.giocatori), null])
          expect(vistaGiocatore(s, id, ora, insieme), `${a.tipo} ${id}`).toEqual(vistaGiocatore(s, id, ora));
      });
    });
});
