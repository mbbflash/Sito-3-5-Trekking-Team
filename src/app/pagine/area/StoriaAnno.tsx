// Storia animata "Il tuo anno con 3/5" a schermo intero, con il video da condividere (change anno-storia-animata,
// spec iscrizioni-uscite "Storia animata del proprio anno"). Si carica a parte, solo quando il socio la apre.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AnnoGruppo } from '../../../shared/gioco';
import { Icona } from '../../componenti/Icona';
import { Modale } from '../../componenti/Pagina';
import {
  DURATA_STORIA,
  FINE_ANIMAZIONI,
  H,
  W,
  nomeFileVideo,
  preparaStoria,
  registraVideo,
  schermate,
  tipoVideo,
  type DatiStoria,
} from '../../componenti/storia-anno';
import { scelta } from '../../aspetto';
import { apiSocio } from '../../pwa/area-offline';
import { ICONA_TRAGUARDO } from './Storico';
import './storia-anno.css';

const iconaTraguardo = (id: string) => (ICONA_TRAGUARDO as Record<string, string>)[id];
// ferma con "riduci movimento" del dispositivo e con "Animazioni: no" nell'aspetto del sito (change tema-stagionale)
const movimentoRidotto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !scelta('animazioni');

interface Video {
  url: string;
  blob: Blob;
  nome: string;
  webm: boolean;
}

export default function StoriaAnno({
  dati,
  chiudi,
  immagine,
}: {
  dati: Omit<DatiStoria, 'gruppo'>;
  chiudi: () => void;
  /** apre l'immagine 1080 × 1920 di sempre */
  immagine: () => void;
}) {
  const anno = dati.r.anno;
  const gruppo = useQuery({
    queryKey: ['anno-gruppo', anno],
    queryFn: () => apiSocio<AnnoGruppo>(`/api/mie/anno-gruppo?anno=${anno}`),
    retry: false,
  });
  const [pronta, setPronta] = useState(false);
  useEffect(() => {
    let vivo = true;
    void preparaStoria(Object.values(ICONA_TRAGUARDO)).then(() => vivo && setPronta(true));
    return () => {
      vivo = false;
    };
  }, []);
  const elenco = useMemo(
    () => (gruppo.isPending ? [] : schermate({ ...dati, gruppo: gruppo.data ?? null }, iconaTraguardo)),
    [dati, gruppo.isPending, gruppo.data],
  );

  return (
    <Modale chiudi={chiudi} classi={{ velo: 'storia-velo', finestra: 'storia' }} fuoco=".storia-avanti">
      <h2 className="solo-lettori">Il tuo {anno} con 3/5</h2>
      {pronta && elenco.length ? (
        <Lettore elenco={elenco} anno={anno} chiudi={chiudi} immagine={immagine} />
      ) : (
        <p className="storia-attesa" aria-live="polite">
          Preparo il tuo anno…
        </p>
      )}
    </Modale>
  );
}

function Lettore({
  elenco,
  anno,
  chiudi,
  immagine,
}: {
  elenco: ReturnType<typeof schermate>;
  anno: number;
  chiudi: () => void;
  immagine: () => void;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  const riempi = useRef<HTMLDivElement>(null);
  const [indice, setIndice] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [registra, setRegistra] = useState<{ indice: number; totale: number } | null>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const [errore, setErrore] = useState('');
  const tipo = useMemo(tipoVideo, []);
  const ultima = elenco.length - 1;
  const fermo = useRef({ pausa, nascosta: false, registra: false });
  fermo.current.pausa = pausa;
  fermo.current.registra = !!registra;

  const vai = useCallback((i: number) => setIndice(Math.max(0, Math.min(ultima, i))), [ultima]);

  // ciclo di disegno della storia: un fotogramma a ogni giro, fermo in pausa, a pagina nascosta e durante il video
  useEffect(() => {
    const ctx = tela.current?.getContext('2d');
    const s = elenco[indice];
    if (!ctx || !s) return;
    const ridotto = movimentoRidotto();
    let sec = ridotto ? FINE_ANIMAZIONI : 0;
    let prima = 0;
    let raf = 0;
    const giro = (ora: number) => {
      const dt = prima ? (ora - prima) / 1000 : 0;
      prima = ora;
      const f = fermo.current;
      if (f.registra) return;
      if (!f.pausa && !f.nascosta) sec += dt;
      // con movimento ridotto la storia resta ferma, già completa (spec "Storia con movimento ridotto")
      if (ridotto) sec = FINE_ANIMAZIONI;
      s.disegna(ctx, Math.min(sec, DURATA_STORIA));
      if (riempi.current)
        riempi.current.style.transform = `scaleX(${indice === ultima ? 1 : Math.min(1, sec / DURATA_STORIA)})`;
      if (!ridotto && sec >= DURATA_STORIA && indice < ultima) {
        setIndice(indice + 1);
        return;
      }
      raf = requestAnimationFrame(giro);
    };
    raf = requestAnimationFrame(giro);
    return () => cancelAnimationFrame(raf);
  }, [elenco, indice, ultima, registra]);

  useEffect(() => {
    const vis = () => {
      fermo.current.nascosta = document.hidden;
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);

  useEffect(() => {
    const tasti = (e: KeyboardEvent) => {
      if (fermo.current.registra || video) return;
      if (e.key === 'ArrowRight') vai(indice + 1);
      else if (e.key === 'ArrowLeft') vai(indice - 1);
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setPausa((p) => !p);
      } else return;
    };
    document.addEventListener('keydown', tasti);
    return () => document.removeEventListener('keydown', tasti);
  }, [indice, vai, video]);

  // il video si registra sullo stesso canvas della storia: chi lo guarda vede ciò che finisce nel file
  const annulla = useRef<AbortController | null>(null);
  useEffect(() => () => annulla.current?.abort(), []);
  const salvaVideo = async () => {
    const c = tela.current;
    if (!c || !tipo) return;
    setErrore('');
    annulla.current = new AbortController();
    setRegistra({ indice: 0, totale: 0 });
    try {
      const blob = await registraVideo(
        c,
        elenco,
        tipo,
        (i, totale) => setRegistra({ indice: i, totale }),
        annulla.current.signal,
      );
      const url = URL.createObjectURL(blob);
      setVideo({ url, blob, nome: nomeFileVideo(anno, tipo), webm: !tipo.startsWith('video/mp4') });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setErrore("Non sono riuscito a registrare il video. Prova con l'immagine.");
    } finally {
      setRegistra(null);
      setIndice(ultima);
    }
  };
  useEffect(() => () => void (video && URL.revokeObjectURL(video.url)), [video]);

  const s = elenco[indice];
  const pubbliche = elenco.filter((x) => !x.privata).length;
  return (
    <div className="storia-corpo">
      <div className="storia-quadro">
        <canvas ref={tela} width={W} height={H} className="storia-tela" aria-hidden="true" />
        {/* barre di avanzamento, una per schermata */}
        <div className="storia-barre" aria-hidden="true">
          {(registra ? Array.from({ length: pubbliche }) : elenco).map((_, i) => {
            const at = registra ? registra.indice : indice;
            return (
              <span key={i}>
                <span
                  ref={!registra && i === indice ? riempi : undefined}
                  style={{ transform: `scaleX(${i < at ? 1 : i > at || !registra ? 0 : 1})` }}
                />
              </span>
            );
          })}
        </div>
        <div className="storia-testa">
          <span className="storia-chi">
            <span className="storia-marchio">3/5</span>
            Il tuo anno · {anno}
          </span>
          {!registra && (
            <span className="storia-comandi">
              {indice < ultima && (
                <button
                  type="button"
                  className="storia-icona"
                  onClick={() => setPausa((p) => !p)}
                  aria-label={pausa ? 'Riprendi' : 'Metti in pausa'}
                  aria-pressed={pausa}
                >
                  <Icona nome={pausa ? 'play' : 'pausa'} />
                </button>
              )}
              <button type="button" className="storia-icona" onClick={chiudi} aria-label="Chiudi la storia">
                <Icona nome="chiudi" />
              </button>
            </span>
          )}
        </div>
        {/* il testo di ogni schermata, per i lettori di schermo */}
        <p className="solo-lettori" aria-live="polite">
          {registra ? 'Registro il video…' : `Schermata ${indice + 1} di ${elenco.length}. ${s?.testo ?? ''}`}
        </p>
        {!registra && !video && indice < ultima && (
          <>
            <button
              type="button"
              className="storia-tocco storia-indietro"
              onClick={() => vai(indice - 1)}
              aria-label="Schermata precedente"
              disabled={indice === 0}
            />
            <button
              type="button"
              className="storia-tocco storia-avanti"
              onClick={() => vai(indice + 1)}
              aria-label="Schermata successiva"
            />
          </>
        )}
        {registra && (
          <div className="storia-registra" role="status">
            <span className="storia-punto" aria-hidden="true" />
            Registro il video… {Math.round(registra.totale * 100)}%
            <button type="button" className="btn sec" onClick={() => annulla.current?.abort()}>
              Annulla
            </button>
          </div>
        )}
        {!registra && !video && indice === ultima && (
          <div className="storia-fine">
            {errore && <p role="alert">{errore}</p>}
            {tipo && (
              <button type="button" className="btn storia-primo" onClick={() => void salvaVideo()}>
                <Icona nome="video" /> Salva il video per le storie
              </button>
            )}
            <div className="storia-riga">
              <button type="button" className="btn sec" onClick={immagine}>
                Salva l&apos;immagine
              </button>
              <button type="button" className="btn sec" onClick={() => vai(0)}>
                Rivedi
              </button>
            </div>
          </div>
        )}
        {video && <VideoPronto v={video} anno={anno} chiudi={() => setVideo(null)} immagine={immagine} />}
      </div>
    </div>
  );
}

function VideoPronto({
  v,
  anno,
  chiudi,
  immagine,
}: {
  v: Video;
  anno: number;
  chiudi: () => void;
  immagine: () => void;
}) {
  const file = new File([v.blob], v.nome, { type: v.blob.type });
  const puoCondividere = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  const condividi = async () => {
    try {
      await navigator.share({ files: [file], title: `Il mio ${anno} con 3/5` });
    } catch {
      /* condivisione annullata */
    }
  };
  return (
    <div className="storia-video">
      <h3>Il tuo video è pronto</h3>
      <video
        src={v.url}
        controls
        playsInline
        muted
        loop
        autoPlay={!movimentoRidotto()}
        aria-label={`Il mio ${anno} con 3/5, video`}
      />
      {v.webm && (
        <p className="storia-nota">
          Questo browser sa registrare solo video WebM, che Instagram non accetta: per le storie usa l&apos;immagine.
        </p>
      )}
      <div className="storia-riga">
        <a className="btn" href={v.url} download={v.nome}>
          Scarica
        </a>
        {puoCondividere && (
          <button type="button" className="btn sec" onClick={() => void condividi()}>
            Condividi
          </button>
        )}
        {v.webm && (
          <button type="button" className="btn sec" onClick={immagine}>
            Salva l&apos;immagine
          </button>
        )}
        <button type="button" className="btn sec" onClick={chiudi}>
          Indietro
        </button>
      </div>
    </div>
  );
}
