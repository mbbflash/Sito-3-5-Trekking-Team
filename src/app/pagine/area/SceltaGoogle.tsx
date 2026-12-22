import { useMe } from '../../componenti/Google';

/**
 * Account Google collegati, con la spunta su quelli da togliere (change accessi-chiusi-insieme): chi conosceva la
 * vecchia password poteva averne collegato uno suo. Senza account collegati non mostra niente.
 */
export function SceltaGoogle({ scelti, cambia }: { scelti: number[]; cambia: (ids: number[]) => void }) {
  const me = useMe();
  const elenco = me.data?.accesso?.google_elenco ?? [];
  if (!elenco.length) return null;
  return (
    <fieldset className="scelta-unione">
      <legend>Togli gli account Google che non riconosci</legend>
      {elenco.map((g) => (
        <label key={g.id}>
          <input
            type="checkbox"
            name="scollega"
            value={g.id}
            checked={scelti.includes(g.id)}
            onChange={(e) => cambia(e.currentTarget.checked ? [...scelti, g.id] : scelti.filter((x) => x !== g.id))}
          />
          <span>{g.email || 'Account senza email'}</span>
        </label>
      ))}
    </fieldset>
  );
}
