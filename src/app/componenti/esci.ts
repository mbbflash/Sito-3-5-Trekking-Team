// "Esci", uguale nell'area soci e nella gestione del quiz (change dispositivo-pulito, spec pwa "Cancellazione dei dati al
// logout"): prima si inviano le modifiche fatte senza rete, poi si chiede conferma per ciò che si perderebbe, infine si
// chiude l'accesso e si pulisce il dispositivo.
import { useConferma } from './Conferma';
import { dimenticaSocio } from '../pwa/area-offline';
import { chiudiSessione, quantiTesti } from '../pwa/dispositivo';

/** Cosa si perde uscendo adesso: modifiche fatte senza rete e testi non ancora salvati sul sito. */
function cosaSiPerde(modifiche: number, testi: number): string {
  const frasi: string[] = [];
  if (modifiche === 1) frasi.push('C’è 1 modifica fatta senza rete che non è ancora partita: se esci adesso si perde.');
  if (modifiche > 1)
    frasi.push(
      `Ci sono ${modifiche} modifiche fatte senza rete che non sono ancora partite: se esci adesso si perdono.`,
    );
  if (testi === 1) frasi.push('C’è un lavoro lasciato a metà su questo dispositivo: se esci adesso si perde.');
  if (testi > 1)
    frasi.push(`Ci sono ${testi} lavori lasciati a metà su questo dispositivo: se esci adesso si perdono.`);
  return frasi.join(' ');
}

/**
 * Esce anche senza rete. Risponde "no" se la persona ci ripensa, "chiusa" se l'accesso è chiuso anche sul sito, "sospesa" se
 * il sito non ha risposto: in quel caso si chiude alla prima occasione.
 */
export function useUscita(): () => Promise<'no' | 'chiusa' | 'sospesa'> {
  const chiedi = useConferma();
  return async () => {
    const coda = await import('../pwa/coda');
    if (navigator.onLine) await coda.invia().catch(() => undefined);
    const modifiche = (await coda.azioni()).filter((a) => !a.errore).length;
    const testi = quantiTesti();
    if (
      (modifiche || testi) &&
      !(await chiedi({
        titolo: modifiche ? 'Uscire senza inviare le modifiche?' : 'Uscire senza salvare?',
        testo: cosaSiPerde(modifiche, testi),
        conferma: 'Esci lo stesso',
        pericolo: true,
        spunta: false,
      }))
    )
      return 'no';
    const chiusa = await chiudiSessione();
    await dimenticaSocio();
    return chiusa ? 'chiusa' : 'sospesa';
  };
}
