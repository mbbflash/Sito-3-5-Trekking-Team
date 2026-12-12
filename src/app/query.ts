import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { EventoPubblico, Impostazioni, Numeri, PaginaUscita, VoceArchivio } from './tipi';

// Query delle API pubbliche, condivise tra le schermate (TanStack Query tiene la cache).

export const useEventi = () => useQuery({ queryKey: ['eventi'], queryFn: () => api<EventoPubblico[]>('/api/eventi') });
export const useArchivio = () =>
  useQuery({ queryKey: ['archivio'], queryFn: () => api<VoceArchivio[]>('/api/archivio') });
export const useNumeri = () => useQuery({ queryKey: ['numeri'], queryFn: () => api<Numeri>('/api/numeri') });
export const usePagina = (id: string) =>
  useQuery({ queryKey: ['pagina', id], queryFn: () => api<PaginaUscita>(`/api/eventi/${id}/pagina`), retry: false });
/** Pulsante "Quiz" acceso dal direttivo (change quiz-annuale). */
export const useImpostazioni = () =>
  useQuery({ queryKey: ['impostazioni'], queryFn: () => api<Impostazioni>('/api/impostazioni') });
