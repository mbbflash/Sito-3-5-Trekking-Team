import { sulCrinale } from './comune';
import './montagna.css';

// Giornata internazionale della montagna, 11 dicembre (change tema-stagionale): bandierina segnavia sulla cima più
// alta, ferma.

export default function Montagna() {
  return (
    <svg className="st bandiera" viewBox="0 0 30 40" style={sulCrinale(700, -1)}>
      <path className="asta" d="M3 40V2" />
      <path className="rosso" d="M4 3h24v6H4zM4 15h24v6H4z" />
      <path className="bianco" d="M4 9h24v6H4z" />
    </svg>
  );
}
