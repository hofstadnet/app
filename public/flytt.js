// Tar imot lagrede valg fra en gammel adresse (public/move.js, docs/flytting.md), fjerner dem fra adressefeltet og går
// videre til delen. Ingenting sendes til serveren.
import { parseMove, applyMove } from './move.js';

const got = parseMove(location.hash);
history.replaceState(null, '', location.pathname);
if (got) {
  try { applyMove(localStorage, got.entries); } catch { /* uten lagring går vi bare videre */ }
  location.replace(`/${got.part}/`);
} else {
  location.replace('/');
}
