# 0004: Skallet spør Konto direkte

- **Dato:** 31.12.2026
- **Status:** Vedtatt (eieren sendte en ny uavhengig vurdering 31.12., funnet om at innloggingen gikk gjennom delene)

## Bakgrunn
Skallet hadde ingen binding til Konto. Fellespakken og `/api/konto/me` ble hentet gjennom delene etter tur, Været først,
og første ja gjaldt. En treg eller nede del gjorde forsiden treg, «Logg inn» gikk via innloggingen til første del i
lista, og forsideoppsettet ble lagret i Konto hos første del personen hadde, så det kunne forsvinne når tilgangen endret seg.

## Beslutning
- Skallet får bindingen `ACCOUNT` (entrypoint `AccountApi`) og kaller `handle()` med `site: 'app'`, uten e-post.
  Konto tar e-posten bare fra JWT-en fra Access (account beslutning 0007).
- Bare fellespakken, `/api/konto/me` og `/api/konto/prefs` går dit. Tokener, eksport og admin blir på delenes egne
  adresser (beslutning 0002).
- «Logg inn» går til `/api/konto/login`, som Access står foran, og tilbake til forsiden.
- Skallet tar ingen avgjørelser om tilgang: Konto sier hvem man er og hvilke deler man har, og delene avgjør resten selv.

## Konsekvenser
- Forsiden avhenger bare av Konto for innloggingen. Svarer ikke Konto, står den i tilstanden «ukjent» med «Prøv igjen»,
  som før når ingen del svarte.
- Konto må ha site `app` i drift før skallet publiseres med bindingen.

## Alternativer som ble vurdert
- **Spørre delene samtidig:** raskere, men samme avhengighet og samme rot med forsideoppsettet. Forkastet.
