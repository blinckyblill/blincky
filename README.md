# BlinckyBill Keukens — website (GitHub Pages)

Statische website op **https://blinckybillkeukens.nl** (zie `CNAME`), gepubliceerd vanaf de `main`-branch, map `/ (root)`.

## Pagina's
- `index.html` — Home
- `diensten.html` — Diensten
- `keukens-kopen.html` — Keukens kopen
- `portfolio.html` — Projecten (galerij met filters en vergroting)
- `over-ons.html` — Over ons
- `badkamermeubels.html` — Badkamermeubels
- `contact.html` — Contact & offerteformulier (opent WhatsApp met ingevuld bericht)
- `privacyverklaring.html` — Privacyverklaring
- `404.html` — foutpagina

## Opmaak
- `styles.css` — basisopmaak en lay-out
- `premium.css` — premium thema (antraciet & metaalgoud), geladen ná `styles.css`
- `script.js` — menu, galerijfilters, foto-modal, WhatsApp-formulier
- `analytics-config.js` — GA4 Measurement ID (plak hier het echte Meet-ID, vorm `G-XXXXXXXXXX`)
- `cookie-consent.js` — cookiebanner en Google Consent Mode v2 (Analytics laadt pas ná toestemming)

## Google Analytics
1. Maak een GA4-property en webstream voor https://blinckybillkeukens.nl.
2. Kopieer het Meet-ID (Beheer → Gegevensstreams → Meet-ID).
3. Plak het in `analytics-config.js` in de constante `GA_MEASUREMENT_ID`, in plaats van de placeholder `G-XXXXXXXXXX`.
4. Merge deze wijziging naar `main` om hem live te zetten. Zonder een echt Meet-ID wordt Analytics niet geladen.

## Logo
- `blinckybill-premium-logo.png` — officieel logo (origineel, witte achtergrond)
- `logo-blinckybill-keukens.webp` — volledig logo, transparant (footer)
- `logo-emblem.webp` / `logo-emblem.png` — embleem (header)
- `favicon-32.png`, `apple-touch-icon.png`, `og-image.jpg` — icoon en deel-afbeelding
- `logo.jpg` — oud logo (bewaard als archief)

## Foto's toevoegen aan Projecten
1. Zet de foto als `.webp` (max. ca. 1400 px breed) in de root.
2. Kopieer in `portfolio.html` een bestaande `<button class="g-item" …>` en pas `data-tag`, `data-title`, `data-desc`, `data-image`, `src` en `alt` aan.

De originele foto's (`img01.png` … `img07.jpg`) blijven als bron bewaard; de site gebruikt geoptimaliseerde `.webp`-kopieën.

## Facturen (`/montaje`)

Afgeschermde pagina voor de beheerder, niet gekoppeld in het menu, met `noindex` en uitgesloten in `robots.txt`. De interface is Roemeens, de factuur zelf Nederlands. Klanten, producten, instellingen en pdf’s staan alleen in de Google Drive van het ingelogde account (map „BlinckyBill Facturi”), met het beperkte bereik `drive.file`. Er horen geen klantgegevens of geheimen in deze repository.

### Google-login aanzetten

1. Open [Google Cloud Console](https://console.cloud.google.com/) en maak een project, bijvoorbeeld „BlinckyBill Facturi”.
2. API’s en services → Bibliotheek → schakel **Google Drive API** in.
3. OAuth-toestemmingsscherm: External. Vul de app-naam en het e-mailadres van de eigenaar in. Voeg datzelfde adres toe als testgebruiker. De app mag op **Testing** blijven staan. Scopes: `openid`, `email` en `https://www.googleapis.com/auth/drive.file`.
4. Credentials → Create credentials → OAuth client ID → Web application.
   - Authorized JavaScript origins: `https://blinckybillkeukens.nl`
   - Een redirect-URI is niet nodig (het inloggen gebruikt een Google-venster).
5. Plak de Client ID in `montaje/config.js` bij `googleClientId`, in plaats van `INLOCUIESTE_CU_CLIENT_ID.apps.googleusercontent.com`.
6. Bevestig `allowedEmails`. Daar staat nu `contactblinckybill@gmail.com`, omdat dat adres op de factuur en op de site staat. Zet er het Google-account in waarmee de eigenaar écht inlogt, en gebruik datzelfde adres als testgebruiker.

Andere accounts zien „Acces interzis” en er wordt niets uit Drive gelezen. De lijst in `config.js` is openbaar; de echte afscherming is dat de bestanden in de eigen Drive van de ingelogde gebruiker staan.
