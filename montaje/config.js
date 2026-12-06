// ============================================================
// MONTAJE — configurare acces (pagină publică, fără secrete)
//
// 1. googleClientId
//    ID-ul de client OAuth pentru aplicația web. Nu este o parolă:
//    stă în pagina publică și identifică doar proiectul Google.
//    Înlocuiește valoarea de mai jos cu ID-ul real, de forma
//    1234567890-abc.apps.googleusercontent.com
//
// 2. allowedEmails
//    Doar aceste adrese Google pot deschide secțiunea.
//    contactblinckybill@gmail.com este precompletat pentru că apare
//    pe factură și pe site — CONFIRMĂ că acesta este contul cu care
//    se conectează proprietarul. Poți adăuga și alte adrese.
//    Comparația nu ține cont de majuscule.
//
// Protecția reală nu este această listă (codul este public).
// Clienții, facturile și setările stau doar în Google Drive-ul
// contului conectat, cu domeniul îngust drive.file. Alt cont,
// chiar dacă modifică lista în browser, își vede doar propriile
// fișiere create de aplicație, nu pe ale proprietarului.
//
// Pași în Google Cloud Console:
//   https://console.cloud.google.com/
//   - Proiect nou, de exemplu „BlinckyBill Facturi”.
//   - API-uri și servicii → Bibliotecă → activează „Google Drive API”.
//   - Ecran de consimțământ OAuth: External. Numele aplicației,
//     e-mailul proprietarului, iar la utilizatori de test adaugă
//     aceeași adresă. Poți lăsa aplicația în modul Testing.
//     Domenii: openid, email și
//     https://www.googleapis.com/auth/drive.file
//   - Credențiale → Creare → ID client OAuth → Aplicație web.
//     Origini JavaScript autorizate:
//       https://blinckybillkeukens.nl
//     Nu e nevoie de URI de redirecționare (conectarea folosește
//     o fereastră Google, nu o redirecționare).
//   - Copiază Client ID aici, în googleClientId.
// ============================================================

window.MONTAJE_CONFIG = {
  googleClientId: 'INLOCUIESTE_CU_CLIENT_ID.apps.googleusercontent.com',

  // DE CONFIRMAT: adresa Google a proprietarului.
  allowedEmails: [
    'contactblinckybill@gmail.com',
  ],
};
