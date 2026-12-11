# BlinckyBill Kitchen Studio Next

**Etapa 1: previzualizare de dezvoltare, nu desen de fabricație.** Cod de verificat pe ramură separată. Versiunile `studio/`, `studio-beta/`, `studio-v07/` și site-ul comercial nu fac parte din modificare. Nu rula GitHub Pages de pe ramura de dezvoltare. Testează XR pe o adresă HTTPS izolată înainte de orice publicare.


## Nișe de aparat, actualizarea 4

În catalogul verificat poți plasa două coloane Bruynzeel 700/780 și un corp
inferior 780 pentru cuptor. În panoul **Nișe pentru electrocasnice**,
compară cotele din interiorul nișei cu fișa ETNA, inclusiv intervalele
de montaj. Cotele care lipsesc rămân necompletate; înălțimea din fișa corpului
e afișată ca nominală, nu măsurată. După ce introduci lățimea, adâncimea și poziția
verticală, se desenează un gol schematic; golurile suprapuse sunt refuzate.
Rezultatul nu confirmă ventilația, balamalele, racordurile sau montajul.

## De la cameră goală la proiect, actualizarea 3

- Introdu măsurile și golurile, apoi pornește cu o configurație generică **în L** sau **pe un perete**. Configurațiile caută o orientare care încape, păstrează golurile și lasă toate piesele editabile. Un proiect existent nu se înlocuiește fără confirmare.
- Planul de sus este ortografic. Selectează un corp în plan sau în listă și poziționează-l în milimetri (axul piesei măsurat din stânga/din spate); îl poți alinia și cu spatele la unul dintre cei patru pereți. Încadrarea și coliziunile sunt verificate înainte de mutare.
- Dacă browserul nu are WebGL, editorul pornește într-un plan 2D desenat cu Canvas. Catalogul, editarea, salvarea și exportul rămân disponibile; 3D și XR nu rulează în acest mod. CSV-ul este inventar, nu listă de debitare sau comandă.
- Verificare: `python3 studio-next/tests/browser_workflow.py` reproduce 4.200 × 3.200 mm cu ușă și fereastră, configurație L, selecție pe plan, coordonate exacte, aliniere, coliziune respinsă, CSV, salvare și import. Rulează de două ori, cu și fără WebGL. Vezi și testul de regresie `browser_smoke.py`.

### Probe anonime de referință

- [IKEA METOD Advanced Planning](https://kitchen.planner.ikea.com/nl/en/): am ales și aplicat un L și am adăugat un corp; lista de acțiuni și totalul s-au actualizat. Nu am validat aspectul 3D sau imprimarea în browserul cloud.
- [Planimity Kitchen Planner](https://www.planimity.com/kitchen-planner/): am ales un L la dimensiuni date, am adăugat/mutat un corp cu sertare și am declanșat un export CSV. Randarea 3D și conținutul exportului de referință nu au fost validate. Studio păstrează propriul catalog și propriul cod.

## Inventarul de proiectare, actualizarea 2

- **Ordine de lucru:** cameră → mobilier → electrocasnice → blaturi/finisaje → listă de piese. Ghidul [IKEA Kitchen Planner](https://www.ikea.com/be/en/planners/ikea-kitchen-planner-quick-guide-pub515d8bc0/) a servit ca reper pentru pași, iar [Cyncly Design Flex](https://www.cyncly.com/en-NL/products/design-flex/capabilities) pentru legătura dintre plan și lista de piese. Lista de verificare de aici rămâne orientativă și nu calculează coduri, cote de debitare sau prețuri.
- **Filtru și căutare în NL/RO:** grupe de corpuri inferioare, suspendate, coloane, electrocasnice, blaturi și panouri. Piesele generice rămân separate de dimensiunile documentate Bruynzeel.
- **Elemente de cameră:** uși și ferestre dimensionabile pe cei patru pereți; golurile trebuie să încapă și să nu se suprapună. Banda de 2 cm dinspre cameră împiedică ocuparea golului; nu este verificare de deschidere a foii ușii sau de lățime utilă a trecerii.
- **Elemente independente pe blat:** selectează un corp compatibil sau un blat separat. Poți alege chiuvetă simplă/dublă, plită și baterie (separat). Decupajele orientative se rotesc și se mută cu corpul; exportul JSON păstrează elementele și golurile.
- **Modele generice suplimentare:** corpuri deschise, corp cu sertar și ușă, aragaz independent, aparat de spălat/uscat, frigider sub blat, răcitor de vinuri, cuptor schematic și panou pentru insulă. Sunt gabarite orientative, nu coduri de comandă sau validare pentru racorduri, ventilație ori producție.
- Ușile/ferestrele se editează în browser. Modificările sunt vizibile în modelul VR; camera virtuală nu se afișează în AR peste pereții reali. Comportamentul imersiv nu a fost verificat pe casca fizică.


## Ce s-a schimbat

- Cod separat pe editor, traduceri, geometrie, generare de suprafețe, catalog și AR. Interfața rămâne NL/RO; fereastra 3D nu mai crește odată cu lista de corpuri.
- Cele 142 de tipuri generice v07 rămân independente de catalogul verificat. [Inventarul și sursele](CATALOG.md): 23 fișe Bruynzeel (11 modele schematice plasabile) și 5 referințe ETNA, inclusiv sisteme de bază 700/780 cu opțiunile documentate de soclu. Adâncimea corpului, adâncimea totală și nișa nu sunt interschimbabile. Detalii necunoscute nu sunt deduse.
- Coliziuni după amprentă și suprapunere verticală, alinierea spatelui corpului în patru orientări, validarea încadrării în cameră. Blatul/soclul se generează continuu pentru zone compatibile, fără a umple un gol real. Decupajele generice de chiuvetă și plită nu sunt șabloane CNC; grosimea și retragerile automate sunt valori de previzualizare, nu specificații Bruynzeel.
- Proiectul Next are o cheie locală separată. Butonul de copiere citește proiectul local v07 doar pe aceeași origine, fără a-l suprascrie. Importul/exportul JSON rămâne disponibil; nu importa un fișier cu tipuri noi într-un editor vechi.
- AR experimental: detectarea planurilor, solicitare Space Setup când browserul o permite, estimare din podea dreptunghiulară și patru pereți compatibili. Dimensiunile nu se aplică fără alegere explicită. Pentru amplasare, privește marcajul de pe podea; ancorarea de sesiune și cea persistentă depind de browser, dispozitiv și permisiuni. O singură poziție persistentă salvată pe dispozitiv pentru proiectul local; nu e inclusă în JSON. Calibrarea și dimensiunile manuale rămân disponibile. Fără detectarea deschiderilor sau afirmații de precizie de măsurare.

## Verificare

- `node --test studio-next/tests/*.test.mjs`: geometrie, catalog și WebXR cu date simulate. Node.js modern (versiunea 22+ recomandată).
- `python3 studio-next/tests/browser_smoke.py`: Python Playwright și Chromium (`python -m playwright install chromium`). Opțional: `BROWSER_BINARY` către o instalare Chromium și `THREE_NPM_PACKAGE` către pachetul oficial Three.js 0.180.0 dezarhivat pentru test fără CDN. Testele folosesc HTTP local; nu încearcă sesiuni imersive reale.
- Pentru test manual pe calculator: `python3 -m http.server 8000`, apoi `http://localhost:8000/studio-next/`.
- **Quest 3 este o poartă de lansare, nu un test efectuat:** HTTPS, Browser Meta și versiunea lui; start/ieșire VR; controlerul stâng/drept; AR cu permisiuni acceptate/refuzate; scanare în cameră completă și incompletă; compară 2 dimensiuni cu ruleta; aliniază cu pereții; recentrează, ieși/reintră și verifică ancora recuperată. Fără test fizic nu se garantează stabilitate sau precizie.

## Referințe și licențe

- Runtime existent și păstrat: [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) (Three și OrbitControls, 0.180.0, [MIT](https://github.com/mrdoob/three.js/blob/r180/LICENSE), notificare în [THREE-LICENSE.txt](THREE-LICENSE.txt)). Browserul încarcă importurile fixate din jsDelivr; nu sunt adăugate SDK-uri sau modele terțe. Playwright este doar un instrument de test, nu o dependență a site-ului.
- Benchmark de produs: [Cyncly Design Flex](https://www.cyncly.com/en-NL/products/design-flex/capabilities) pentru selecție bazată pe catalog și rapoarte; [Cabinet Vision](https://hexagon.com/products/cabinet-vision) pentru piese și fabricație; [IKEA Kreativ](https://www.ikea.com/us/en/customer-service/knowledge/articles/e86d70g6-3673-4306-b373-20f7cg7fd5ed.html) pentru diferența între scanare și planificarea de bucătării.
- Referințe open-source, fără cod copiat: [Blueprint3D (MIT)](https://github.com/furnishup/blueprint3d/blob/master/LICENSE.txt), [React Planner (MIT)](https://github.com/cvdlab/react-planner/blob/master/LICENSE), [Sweet Home 3D (GPL-2.0 sau ulterior)](https://www.sweethome3d.com/license/). Folosite pentru compararea fluxurilor, nu pentru integrare.
- XR: [Meta Browser Mixed Reality](https://developers.meta.com/vr/documentation/web/webxr-mixed-reality/), [Plane Detection](https://immersive-web.github.io/plane-detection/), [Hit Test](https://immersive-web.github.io/hit-test/), [Anchors](https://immersive-web.github.io/anchors/).
- Nicio imagine, descriere de produs, diagramă tehnică sau fișier CAD Bruynzeel reutilizat. Repo public nu înseamnă licență open-source pentru codul BlinckyBill; nu s-a adăugat o licență pentru codul propriu.

## Următoarele porți de lucru

1. Fișe verificate și modele dedicate pentru coloane, nișe, aparate, accesorii și colțuri, cu spații de instalare separate; nu completa valori necunoscute. Un catalog complet de fabrică depinde de acces la date și de drepturile de utilizare.
2. Goluri de ușă/geam, contur de cameră neregulat, treceri și mișcarea ușilor, îmbinări/decupaje parametrice și listă de piese verificabilă.
3. Preview HTTPS separat, test Quest 3, remedierea problemelor reale, apoi plan de lansare cu revenire la versiunea stabilă.

### Installer preview (straight base run)

Select a straight set of touching bases against a wall, then open **Parts → Centre run and installer sheet**.
Enter the limits of the measured clear span from the left-hand corner as viewed from inside, facing the wall.
Leave the left filler blank for equal centring (an odd millimetre goes right), or enter an explicit left width.
The synthetic example uses five 600 mm cabinets in 3,100 mm and does not include client data.
The operation rejects collisions before changing any cabinets. A manual edit can invalidate the saved elevation.
The two filler IDs are shared with the parts CSV; its filler depth is intentionally blank, not a cut size.
The checklist is project-wide. No billing rule, wiring, door-swing clearance or manufacturing tolerance is inferred.
The elevation shows this fitted base run only; it is not an elevation of the entire room.
The optional `installer` block in the existing JSON format preserves limits, IDs and checklist status.
Earlier Studio builds cannot import the new fitter piece type.

References for document structure only: [Bruynzeel installation preparation](https://www.bruynzeelkeukens.nl/voorbereiding)
and [public example showing separate elevation and installation sheets](https://www.nieuwbouw-denieuwedefensie.nl/media/uekgf4gn/dnd3b-recht-1-bnr-3-10-442-en-3-10-441-en-3-12-480.pdf#page=2).
No source drawing, catalogue image or installation prescriptions are embedded.

Acceptance: `node --test studio-next/tests/*.test.mjs`, and `python3 studio-next/tests/browser_installer.py` from repository root
(Playwright/Chromium as for the smoke test). Set `INSTALLER_PDF` to an output path to inspect the synthetic print.

### Appliance plinths

The generic start layout models the 60 cm fridge column and 45/60 cm dishwashers as integrated by default,
including saved projects that predate the optional `plinthSupport` field. The project keeps its original
cabinet coordinates and outer sizes. Select a supported appliance and toggle **Plint bij inbouwapparaat**
to change the preview; freestanding laundry and fridge models have no plinth by default.
End extensions align to a touching compatible run at the same plinth height; a real gap is not filled.
Tall cabinets get a plinth independently of countertop generation. This does not model door sweep,
ventilation openings, or particular appliance installation dimensions. Follow the actual cabinet/appliance
installation drawings, not the sketch, before fitting. Browser regression: `python3 studio-next/tests/browser_plinth.py`.

### Inner L-corner with trim panels

The generic catalog includes **Binnenhoek met passtukken**, and the two corresponding L examples
mirror the position and turn of cabinets in opposing corners. The inside notch remains open for
the room. Two perpendicular filler faces meet at the inside turn; the 3D carcass envelope, worktop
and plinth retain the existing collision/union geometry. The two widths are editable integers in
millimetres and are exported as child rows A and B. The initial 50 mm values are illustrative,
not taken from a photograph or a manufacturer's drawing. Thickness is visual only, omitted from
the CSV. This does not certify door or handle swing, identify internal corner hardware, or replace
site-measured dimensions. No client images or drawings are bundled.
Acceptance: `python3 studio-next/tests/browser_corner.py` (same Playwright setup as above).

### Save → technical drawings and 3D

**Save** stores the existing JSON project locally, then opens the plan and elevations of that
same design. The **Technische tekening** button also opens a preview from the current project.
The optional room height is stored in the project (default 2,650 mm; older JSON remains readable).
Views are from inside each named wall, using the finished floor as height zero. Parts within
30 mm of their facing wall enter its elevation; islands and off-wall pieces stay on the top view.
The drawing uses the actual model widths, mount levels and generated worktop/plinth geometry,
with schematic door/front details and no inferred wiring, cutting dimensions or hardware clearances.
The same project is framed with a separate 3D camera; JPG import/export of project data is not required.
Use **Print or save as PDF** for the plan, rendered image, and nonempty walls; **Download 3D image**
saves the JPG separately. A device without WebGL still gets the same vector drawings, without a false 3D screenshot.
Acceptance: `python3 studio-next/tests/browser_technical.py` (see Playwright setup above).

The technical views annotate cabinet IDs with width × height × depth (mm) when space permits;
the wall table includes the same dimensions, and **Kastmaten** lists every part once, including
an island or a corner appearing on multiple walls. The field height is the configured cabinet height,
not the elevation above the floor. If a verified overall depth differs from the carcass it is separate.
Filler geometry does not imply a known board thickness or cut depth. The dimensions table is in the PDF.

The generic 60 cm undercounter fridge now starts in built-in mode, with an automatic plinth and
countertop. Its illustrative default opening height is 840 mm to join the generic base run; any
user-entered sizes are unchanged. Toggle off for a freestanding fridge. A covering manually
placed worktop is not duplicated. Tall refrigerators do not get a worktop on top of the column.
Actual product installation height, air circulation and clearances require manufacturer data.

The overview top plan has separate lower/tall and upper overlays rather than stacked labels.
When space permits, the top plan shows the cabinet's width × depth (mm). A cabinet number links
to its full width, height and depth table entry. The PDF prints the lower plan with the 3D view
and adds a separate dimensioned upper plan only when upper components exist.
