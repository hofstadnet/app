// Teksten på personvernsiden til app.hofstad.net (/personvern/), lagd av src/personvern.js. Den gjelder hele appen:
// Flylogg, Været, Status og Kunnskap, også på de egne adressene. Bare norsk, som resten av appen: en engelsk utgave
// kommer når appen får engelsk. Ankrene (#felles, #flylogg, #vaeret, #luftrom, #status,
// #kunnskap) er lenket til fra delene og endres ikke. Endres det som lagres, eller tjenestene en del bruker, endres
// teksten her i samme omgang (beslutning 0005). Ingen navn på kilder uten åpent API.
const S = (heading, text) => ({ heading, text });
export const NB = {
  title: 'Personvern',
  description: 'Hva app.hofstad.net med Flylogg, Været, Status og Kunnskap lagrer om deg, hvorfor, og hvilke rettigheter du har.',
  summary: 'Personvernet for app.hofstad.net: Flylogg, Været, Status og Kunnskap, også på de egne adressene flights.hofstad.net, wx.hofstad.net og status.hofstad.net. Siden lagrer bare det den trenger for å virke. Du kan lese dette uten å logge inn.',
  contents: 'Innhold',
  updated: 'Sist endret 2. januar 2027.',
  sites: [
    { id: 'felles', heading: 'Felles for hele appen', sections: [
      S('Hvem som står bak', 'Appen drives privat av Kristoffer D. Hofstad, som en tjeneste for pilotene jeg gir tilgang. Jeg er ansvarlig for det som lagres. Spørsmål og ønsker om innsyn, retting eller sletting sender du til personvern@hofstad.net, også uten å være innlogget, eller med «Meld fra» i menyen. Ingenting selges, og det er ingen annonser eller sporing. Bloggen på hofstad.net har sin egen personvernside.'),
      S('Grunnlaget', 'Opplysningene om deg behandles for å levere tjenesten du har bedt om tilgang til (GDPR artikkel 6 nr. 1 b). Drift, sikkerhet, feilretting og turene som er hentet fra andre flylogger, bygger på berettiget interesse (artikkel 6 nr. 1 f): å holde tjenesten trygg og la klubben se flyaktiviteten. Varsler sendes bare når du har slått dem på. Ingen avgjørelser om deg tas automatisk.'),
      S('Innlogging og konto', 'Du logger inn med Google gjennom Cloudflare Access. Bare adresser jeg har gitt tilgang, slipper inn. Access logger innlogginger med tid, e-postadresse og IP-adresse, og setter informasjonskapsler som holder deg innlogget i 24 timer. Den felles kontoen lagrer ikke e-postadressen, bare en sjekksum av den og en forkortet adresse, i tillegg til navnet, nivået, tilgangene, tokener (bare som sjekksum), favoritter og valg for forsiden, og når du sist var innom. Endringer i tilganger logges i ett år.'),
      S('Meld fra', 'Meldinger om feil og forslag lagres med teksten, siden du sto på, skjermstørrelse, visning, en kort beskrivelse av nettleseren og hvem du er. Et skjermbilde følger med bare hvis du vil, og du ser det før du sender. Bare administratorene leser meldingene. Skjermbildet slettes etter 90 dager og meldingen etter ett år.'),
      S('I nettleseren', 'Informasjonskapslene er bare de som trengs: innloggingen, hn_innlogget=1 (at du er innlogget, i ett døgn, uten noe om deg) og hn_visning (lys eller mørk visning, i ett år). Sidene lagrer også valg og en kopi av egne data i nettleseren, så de åpner raskt og virker uten nett. Det slettes når du logger ut.'),
      S('Logger', 'Loggene har aldri IP-adresse, nettleserinfo, søkeord eller innholdet du sender inn, bare intern id og status. Cloudflare tar vare på dem i 7 dager.'),
      S('Underleverandører', 'Cloudflare leverer sidene og lagrer databasene i Vest-Europa. Google står for innloggingen. Backblaze i Nederland har en kryptert kopi av sikkerhetskopiene, som bare jeg kan lese. Anthropic i USA leverer språkmodellen bak «Spør om turene», «Dagen forklart» og beskrivelsen av kamerabilder, og sletter forespørslene vanligvis innen 30 dager. Varsler i nettleseren går gjennom varseltjenesten til nettleseren din (Google, Apple, Mozilla eller Microsoft), uten innhold. GitHub har kildekoden og reservesiden for Status. Cloudflare, Google, Anthropic, GitHub og varseltjenestene er amerikanske selskaper. Overføringen til USA bygger på EU–USA-rammeverket for personvern der selskapet er sertifisert, og ellers på EU-kommisjonens standardavtaler.'),
      S('Hvor lenge', 'Det du lagrer, står til du eller jeg sletter det, eller du fjernes fra kontoen. Sikkerhetskopiene hos Cloudflare har det som er slettet i høyst fem uker, og kopien hos Backblaze i høyst ti uker.'),
      S('Rettighetene dine', 'Du kan be om innsyn i, retting og sletting av opplysningene om deg, be om at behandlingen begrenses, og protestere mot det som bygger på berettiget interesse. Under Konto › Innstillinger kan du laste ned alt sidene har om deg i én fil. Mener du at opplysningene behandles feil, kan du klage til Datatilsynet (datatilsynet.no).'),
    ] },
    { id: 'flylogg', heading: 'Flylogg', sections: [
      S('Hva som lagres', 'Turene du logger med sporfilen, utstyret og loggen over det, egne startsteder, oppgaver, samlinger, innstillinger og profilen din (sertifikater, en kort tekst og et profilbilde hvis du laster opp et). Bilder lagres uten skjult informasjon som posisjon og kamera. Nøkler til API-et lagres bare som sjekksum, og koblinger til andre flylogger kryptert.'),
      S('Hvem som ser hva', 'Du velger om hver tur er privat, for klubben eller for alle brukerne. Nye turer er synlige for alle brukerne hvis du ikke velger noe annet. De som ser en tur, ser vingen og sporet. Notatene og vurderingene dine ser bare du. Piloter i samme klubb ser navnene til hverandre.'),
      S('Turer fra andre flylogger', 'Jeg kan hente inn offentlige turer fra andre flylogger for piloter i klubbene og for dem som fløy fra samme startsted samme dag: navn, klubb, tider, vinge, startsted og spor. De vises bare for meg og dem med nivået VIP eller Admin, som bare kan lese dem, og aldri gjennom API-et. Tall per startsted og dag, uten navn, går til Været. Vil du ikke være med, sier du fra, så fjernes du.'),
      S('Spør om turene', 'For VIP og Admin. Spørsmålet og treffene (dato, startsted, vinge og tall, aldri notater eller navn på piloter) sendes til språkmodellen hos Anthropic, som tolker spørsmålet og skriver svaret. Stedsnavn slås opp hos Kartverket. Spørsmålene lagres ikke hos oss, bare antallet per måned.'),
      S('Kart og tjenester i nettleseren', 'Kart, flyfoto, terreng og vær hentes av nettleseren din fra Kartverket, Geonorge, OpenStreetMap, Esri, Amazon Web Services og Open-Meteo. De ser IP-adressen din og området du ser på.'),
    ] },
    { id: 'vaeret', heading: 'Været', sections: [
      S('Hva som lagres', 'Været lagrer målinger og varsler, ikke opplysninger om deg. Kart, målinger og bilder hentes av serveren, så nettleseren din kontakter bare Været. Favorittene og området du velger på Flyvær lagres i den felles kontoen.'),
      S('Webkameraer', 'Bildene vises bare for innloggede og lagres i høyst 30 dager. Folk kan være med langt unna: si fra, så slettes bildet. Som en prøve sendes noen bilder i dagslys til bildemodellen hos Anthropic, som beskriver skyer og sikt. Vi tar bare vare på beskrivelsen.'),
      S('Dagen forklart', 'Teksten på Flyvær skrives av språkmodellen hos Anthropic ut fra tallene i varselet og navnene på startstedene. Ingenting om deg sendes dit. Teksten lagres i høyst 14 dager.'),
      S('Posisjon', 'Nærmest og «Min posisjon» på kartet på I dag bruker posisjonen bare i nettleseren, og nettleseren spør først. «Nær meg» på Flyvær sender den avrundet til omtrent én kilometer og lagrer den ikke.'),
      S('Varsel kvelden før', 'Slår du på varsel, lagres valget og grensene dine i kontoen, og adressen nettleseren gir til varsler. Adressen slettes når du slår varselet av, og varslene slettes dagen etter.'),
    ] },
    { id: 'luftrom', heading: 'Luftrom', sections: [
      S('Den felles luftromstjenesten', 'Flylogg og Været får luftrom og NOTAM fra en felles tjeneste. Den får bare området som skal vises, aldri hvem som spør, og lagrer ingenting om deg.'),
    ] },
    { id: 'status', heading: 'Status', sections: [
      S('Den åpne og den avanserte delen', 'Status viser om sidene er oppe og lagrer ingenting om deg. Den avanserte delen er bare for meg og har driftstall og en logg over hendelser uten navn på brukere, i 30 dager. Reservesiden på GitHub Pages følger personvernreglene til GitHub.'),
    ] },
    { id: 'kunnskap', heading: 'Kunnskap', sections: [
      S('Hva som lagres', 'Kunnskap lagrer ingenting om deg, heller ikke hva du har lest eller svart. Eksempeldagene har spor fra ekte turer der de andre pilotene bare heter «Pilot 2» og så videre. Vil du ikke at turen din skal være med, sier du fra.'),
    ] },
  ],
  blog: 'Personvernet for bloggen på hofstad.net står på',
  blogLink: 'hofstad.net/personvern',
  lang: 'nb',
};
