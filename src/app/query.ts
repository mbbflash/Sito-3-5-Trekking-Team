import type { StatoAvvisiTecnici } from '../shared/avvisi-tecnici';
import { FUNZIONI, type ChiaveFunzione } from '../shared/funzioni';
import { useQuery } from '@tanstack/react-query';
import { api, ErroreApi } from './api';
import { apiSocio } from './pwa/area-offline';
import type {
  EventoPubblico,
  Impostazioni,
  MiaIscrizione,
  Numeri,
  PaginaSito,
  PaginaUscita,
  VoceArchivio,
} from './tipi';

// Query delle API pubbliche, condivise tra le schermate (TanStack Query tiene la cache).

export const useEventi = () => useQuery({ queryKey: ['eventi'], queryFn: () => api<EventoPubblico[]>('/api/eventi') });
export const useArchivio = () =>
  useQuery({ queryKey: ['archivio'], queryFn: () => api<VoceArchivio[]>('/api/archivio') });
export const useNumeri = () => useQuery({ queryKey: ['numeri'], queryFn: () => api<Numeri>('/api/numeri') });
/** Pagina di un evento: l'id viene dall'indirizzo, quindi si accetta solo un numero (change dispositivo-pulito). */
export const usePagina = (id: string) =>
  useQuery({
    queryKey: ['pagina', id],
    queryFn: () =>
      /^[0-9]{1,9}$/.test(id)
        ? api<PaginaUscita>(`/api/eventi/${id}/pagina`)
        : Promise.reject(new ErroreApi('Pagina non trovata', 404)),
    retry: false,
  });
/** Pulsante "Quiz" acceso dal direttivo (change quiz-annuale). */
export const useImpostazioni = () =>
  useQuery({ queryKey: ['impostazioni'], queryFn: () => api<Impostazioni>('/api/impostazioni') });
/** Funzione non essenziale accesa dal direttivo (change funzioni-attivabili). Finché le impostazioni non arrivano,
 *  o se non rispondono, vale il valore predefinito. */
export const useFunzione = (chiave: ChiaveFunzione): boolean =>
  useImpostazioni().data?.funzioni?.[chiave] ?? FUNZIONI.find((f) => f.chiave === chiave)?.predefinita ?? false;
/** Pagina del sito a blocchi (change pagine-modificabili): `iniziale` = contenuto di partenza, mostrato in attesa. */
export const usePaginaSito = (slug: string, iniziale?: PaginaSito) =>
  useQuery({
    queryKey: ['pagina-sito', slug],
    queryFn: () => api<PaginaSito>(`/api/pagine/${encodeURIComponent(slug)}`),
    retry: false,
    placeholderData: iniziale,
  });
/** Chiavi in scadenza e destinatari degli avvisi tecnici, per la card e per il numero nel menu: solo per il direttivo
 *  (change avvisi-chiavi-in-scadenza). */
export const useAvvisiTecnici = (attivo: boolean) =>
  useQuery({
    queryKey: ['admin', 'avvisi-tecnici'],
    queryFn: () => api<StatoAvvisiTecnici>('/api/admin/avvisi-tecnici'),
    enabled: attivo,
  });
/** Rilegge dal server risposte che il browser tiene per un minuto (Cache-Control), dopo che il direttivo le ha
 *  cambiate: così chi pubblica vede subito la versione nuova. */
export const rinfresca = (...indirizzi: string[]) =>
  Promise.all(indirizzi.map((u) => fetch(u, { cache: 'reload' }).catch(() => undefined)));
/** Pagine nuove nel menu, dopo le voci fisse. */
export const useMenu = () =>
  useQuery({ queryKey: ['menu'], queryFn: () => api<{ slug: string; titolo: string }[]>('/api/menu') });

/** Iscrizioni del socio collegato (area soci e, per chi è entrato, pagine pubbliche delle uscite). */
export const useMie = (attiva = true) =>
  useQuery({ queryKey: ['mie'], queryFn: () => apiSocio<MiaIscrizione[]>('/api/mie'), enabled: attiva });
