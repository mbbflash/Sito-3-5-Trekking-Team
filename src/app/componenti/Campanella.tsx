import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { notificaNovita, type Novita } from '../../shared/novita';
import { CHIAVE_NOVITA } from '../pwa/dispositivo';
import { Icona } from './Icona';

// Campanella del direttivo (change strumenti-direttivo, spec registro-direttivo). Al primo clic chiede il permesso;
// con le notifiche attive controlla le novità all'apertura e poi ogni 3 minuti, anche con la scheda in background.
// Sul dispositivo resta solo l'istante dell'ultimo controllo (cancellato da Esci).

const OGNI = 3 * 60_000;

type Stato = NotificationPermission | 'assente';

const permesso = (): Stato => (typeof Notification === 'undefined' ? 'assente' : Notification.permission);

const leggi = () => {
  try {
    return localStorage.getItem(CHIAVE_NOVITA);
  } catch {
    return null;
  }
};
const salva = (t: string) => {
  try {
    localStorage.setItem(CHIAVE_NOVITA, t);
  } catch {
    // modalità privata: si riparte da adesso alla prossima apertura
  }
};

/** Mostra la notifica dal service worker se c'è (serve su Android), altrimenti dalla pagina. */
async function mostra(titolo: string, corpo: string): Promise<void> {
  const opzioni: NotificationOptions = {
    body: corpo,
    icon: '/img/icona-192.png',
    tag: 'tq-novita',
    data: '/area/direttivo/richieste',
  };
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (reg) await reg.showNotification(titolo, opzioni);
  else new Notification(titolo, opzioni);
}

/** Controlla le novità dall'ultimo controllo; la prima volta su questo dispositivo parte da adesso senza avvisare. */
export async function controllaNovita(): Promise<void> {
  const dal = leggi();
  const d = await api<Novita>(`/api/admin/novita${dal ? `?dal=${encodeURIComponent(dal)}` : ''}`);
  salva(d.adesso);
  if (!dal) return;
  const n = notificaNovita(d);
  if (n) await mostra(n.titolo, n.corpo);
}

export function Campanella() {
  const [stato, setStato] = useState<Stato>(permesso);
  const [aperta, setAperta] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stato !== 'granted') return;
    const vai = () => void controllaNovita().catch(() => undefined);
    vai();
    const t = setInterval(vai, OGNI);
    return () => clearInterval(t);
  }, [stato]);

  useEffect(() => {
    if (!aperta) return;
    const fuori = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setAperta(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAperta(false);
    document.addEventListener('click', fuori);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('click', fuori);
      document.removeEventListener('keydown', esc);
    };
  }, [aperta]);

  const clic = async () => {
    if (stato === 'default') {
      const p = await Notification.requestPermission();
      setStato(p);
      setAperta(p !== 'granted');
      return;
    }
    setAperta(!aperta);
  };

  const testo =
    stato === 'granted'
      ? 'Notifiche attive: nuove iscrizioni, richieste di adesione e proposte arrivano su questo dispositivo finché il sito è aperto, e alla riapertura trovi un riepilogo.'
      : stato === 'denied'
        ? 'Le notifiche sono bloccate per questo sito. Per riattivarle tocca il lucchetto accanto all’indirizzo (su iPhone: Impostazioni, Notifiche, Tre Quinti), consenti le notifiche e ricarica la pagina.'
        : stato === 'assente'
          ? 'Questo browser non supporta le notifiche. Su iPhone servono iOS 16.4 o successivo e il sito aggiunto alla schermata Home.'
          : 'Tocca la campanella per ricevere le notifiche delle novità.';

  return (
    <div className="campanella" ref={box}>
      <button
        type="button"
        className={`btn-tondo${stato === 'granted' ? ' attiva' : ''}`}
        aria-label={`Notifiche del direttivo: ${stato === 'granted' ? 'attive' : stato === 'denied' ? 'bloccate' : 'spente'}`}
        aria-expanded={aperta}
        data-testid="campanella"
        onClick={() => void clic()}
      >
        <Icona nome="campanella" />
      </button>
      {aperta && (
        <div className="campanella-testo" role="status">
          {testo}
        </div>
      )}
    </div>
  );
}
