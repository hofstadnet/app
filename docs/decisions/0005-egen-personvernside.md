# 0005: Appen har egen personvernside

- **Dato:** 1.1.2027
- **Status:** Vedtatt (eieren valgte «egen side for appen» 1.1.2027). Erstatter den felles personvernsiden på
  hofstad.net (beslutning 0013 i hofstadnet-web) for appen.

## Bakgrunn
Personvernet for Flylogg, Været, Status, Kunnskap og bloggen sto på én side på hofstad.net. Bloggen behandler nesten
ingenting om folk, mens appen har konto, flyspor, deling, KI og varsler. En pilot måtte lete i en side om en blogg for å
finne det som gjaldt dem, og teksten lå i et annet repo enn appen. Testpilotene skal kunne lese den før de logger inn.

## Beslutning
- Personvernet for hele appen står på `https://app.hofstad.net/personvern/`, åpent uten
  innlogging. Access står bare foran `/<del>/api` og `/api/konto`, så siden er åpen som forsiden.
- Teksten står i `src/personvern-tekst.js`, med de samme ankrene som før (`#felles`, `#flylogg`, `#vaeret`, `#luftrom`,
  `#status`, `#kunnskap`). Delene lenker dit også fra sine egne adresser.
- Endres det som lagres i en del, eller tjenestene en del bruker, endres teksten her i samme omgang, på norsk og engelsk.
  Teksten slås sammen først når endringen er i drift i delen.
- hofstad.net beholder en kort side om bloggen, med lenke hit. Gamle lenker til app-avsnittene der sendes hit.

- Siden er bare på norsk, som resten av appen (eieren 1.1.2027: «vente med engelsk personvern»). `/privacy/` sender til
  `/personvern/`. En engelsk utgave kommer når appen får engelsk.

## Konsekvenser
- Skallet lager én side selv (`src/personvern.js`), fra malen `public/personvern.html`, med samme CSP som resten.
- Adressen til personvernerklæringen i innloggingsappen hos Google må byttes til den nye siden.
- Røyktesten etter publisering sjekker at siden svarer med hele teksten.
- 1.1.2027: teksten er kortet ned til det GDPR artikkel 13 krever (hva, hvorfor, grunnlag, underleverandører med land og
  overføringsgrunnlag, hvor lenge, rettigheter og klage til Datatilsynet). Detaljer om enkeltfunksjoner tas bare med når
  de gjelder personopplysninger.

## Alternativer som ble vurdert
- **Beholde alt på hofstad.net:** én side, men bloggen og appen blandes, og teksten ligger langt fra koden. Forkastet.
- **Én side i hver del:** nær koden, men innlogging, konto og drift er felles og måtte stått flere steder. Forkastet.
