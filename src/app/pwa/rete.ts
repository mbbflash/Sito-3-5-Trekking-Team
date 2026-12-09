// Stato della connessione per disattivare le azioni che modificano dati (spec pwa, "Area soci offline").
import { useSyncExternalStore } from 'react';

const iscrivi = (f: () => void) => {
  addEventListener('online', f);
  addEventListener('offline', f);
  return () => {
    removeEventListener('online', f);
    removeEventListener('offline', f);
  };
};

export const useInLinea = (): boolean =>
  useSyncExternalStore(
    iscrivi,
    () => navigator.onLine,
    () => true,
  );
