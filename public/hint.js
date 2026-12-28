// Står hintet hn_innlogget=1 (sidene setter det når man er innlogget, sso.js i delene), er man trolig innlogget. Da
// skjules landingssiden med innloggingen til app.js vet svaret fra Konto, så et bytte til «I dag» ikke viser
// innloggingssiden et øyeblikk først. Lastes i <head> uten defer, så det gjelder fra første bilde. Hintet gir aldri
// tilgang. Svarer ikke app.js innen 6 sekunder, vises landingssiden likevel.
(function () {
  'use strict';
  var root = document.documentElement;
  if (String(document.cookie || '').split(/;\s*/).indexOf('hn_innlogget=1') === -1) return;
  root.classList.add('hn-hint');
  setTimeout(function () { root.classList.add('hn-known'); }, 6000);
})();
