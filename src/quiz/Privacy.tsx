import { useEffect, useRef, useState } from 'react';
import { useBloccaScorrimento } from '../app/componenti/bloccaScorrimento';
import { VERSIONE_QUIZ } from '../shared/versione';
import { INFORMATIVA_QUIZ, INFORMATIVA_QUIZ_AGGIORNATA } from './informativa';

// Riferimenti legali nel quiz (change privacy-senza-terzi): nome, codice fiscale e informativa del quiz, che è
// separata da quella del sito e si apre dentro il quiz senza contattare altri domini.
// I testi sono costanti fisse scritte da noi (src/quiz/informativa.ts), non input degli utenti.

export function PiedeLegale() {
  const [aperta, setAperta] = useState(false);
  return (
    <footer className="px-5 pb-6 text-center text-xs text-stone-500">
      Tre Quinti Trekking APS · C.F. 92073950468 ·{' '}
      <button type="button" onClick={() => setAperta(true)} className="font-semibold text-bordeaux underline">
        Privacy
      </button>
      <p className="mt-1">{VERSIONE_QUIZ}</p>
      {aperta && <Informativa chiudi={() => setAperta(false)} />}
    </footer>
  );
}

function Informativa({ chiudi }: { chiudi: () => void }) {
  const finestra = useRef<HTMLDialogElement>(null);
  // la pagina del quiz sotto l'informativa resta ferma (change pagina-ferma-con-finestre)
  useBloccaScorrimento();
  useEffect(() => {
    finestra.current?.showModal();
  }, []);
  return (
    <dialog
      ref={finestra}
      onClose={chiudi}
      aria-labelledby="titolo-privacy"
      className="m-0 size-full overscroll-contain max-h-none max-w-none bg-white p-0 text-left text-base text-inchiostro"
    >
      <div className="mx-auto grid max-w-2xl gap-4 px-5 py-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="titolo-privacy" className="font-display text-2xl font-bold">
              Informativa privacy del quiz
            </h2>
            <p className="text-sm text-stone-500">Ultimo aggiornamento: {INFORMATIVA_QUIZ_AGGIORNATA}</p>
          </div>
          <button
            type="button"
            onClick={() => finestra.current?.close()}
            className="min-h-11 rounded-xl bg-bordeaux px-4 font-semibold text-white"
          >
            Chiudi
          </button>
        </div>
        {INFORMATIVA_QUIZ.map(([titolo, paragrafi]) => (
          <section key={titolo} className="grid gap-2">
            <h3 className="font-display text-lg font-bold">{titolo}</h3>
            {paragrafi.map((p) => (
              <p
                key={p}
                className="leading-relaxed [&_a]:text-bordeaux [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: p }}
              />
            ))}
          </section>
        ))}
      </div>
    </dialog>
  );
}
