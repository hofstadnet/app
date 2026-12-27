# 0002: Én adresse for hele produktet, med én tillitsgrense

- Dato: 27.12.2026
- Status: valgt av eieren («Vi prøver den retningen»)
- Erstatter: «prøve» i [0001](0001-tynt-skall.md). Skallet er nå selve produktet.

## Bakgrunn

Eieren vil at Flylogg, Været og Status blir én side og ett produkt på app.hofstad.net, med tjenestene som egne
moduler bak. Delene deler da opphav i nettleseren, og det må velges hvordan lagring (skriving) skal virke.

Alternativene var én adresse for alt, eller én underadresse per del (som i dag). Å slå sammen koden ble avvist
(modulære tjenester, ingen funksjon flere ganger).

## Valg

Alle delene ligger under app.hofstad.net og regnes som **én tillitsgrense**. Tjenestene skal godta skriving fra
app.hofstad.net når kallet kommer over bindingen fra skallet. Rekkverk:

- Det mest følsomme blir på tjenestenes egne verter og stoppes i skallet (`blocked` i `src/parts.js`): administrasjon
  i Konto, utstedelse av tokener, API og MCP med token, og mottak fra andre tjenester.
- Hver del har streng Content-Security-Policy uten innebygd kode, Trusted Types og ingen skript fra andre opphav.
  En del som ikke oppfyller det, tas ikke inn.
- Nøkler i nettleseren har prefiks per del, og service workere gjelder bare sin sti.
- status.hofstad.net blir stående som egen offentlig side, fordi den må virke når appen er nede.

## Følger

- Delene deler opphav og innlogging og stoler derfor på hverandre. Det er godtatt fordi all koden er vår egen og rekkverkene over
  gjelder alle delene.
- Lagrede valg flyttes én gang fra de gamle adressene, og de gamle service workerne avregistreres før de gamle
  adressene sender videre (rekkefølgen står i README, «Overgang»).
- Viser det seg at isolasjonen betyr mer, kan delene flyttes til egne underadresser uten å endre koden, fordi de
  bruker relative adresser.
