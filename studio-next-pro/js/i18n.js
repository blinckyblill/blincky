// NL / EN / RO dictionary for Kitchen Studio Pro. Missing keys fall back to Dutch. No prices.

export const LANGS = ['nl', 'en', 'ro'];
const LANG_KEY = 'bbk-studio-pro-lang';

const ROWS = {
  'meta.title': { nl: 'Keukenplanner 3D | BlinckyBill Keukens', en: '3D kitchen planner | BlinckyBill Keukens', ro: 'Planificator de bucătărie 3D | BlinckyBill Keukens' },
  'meta.desc': {
    nl: 'Ontwerp je keuken in 3D, bekijk hem op ware grootte in VR of AR en vraag vrijblijvend een offerte aan bij BlinckyBill Keukens.',
    en: 'Design your kitchen in 3D, view it at real size in VR or AR, and request a no-obligation quote from BlinckyBill Keukens.',
    ro: 'Proiectează bucătăria în 3D, vezi-o la scară reală în VR sau AR și cere o ofertă fără obligații la BlinckyBill Keukens.',
  },
  'brand.sub': { nl: 'Keukenplanner 3D', en: '3D kitchen planner', ro: 'Planificator de bucătărie 3D' },
  'lang.label': { nl: 'Taal', en: 'Language', ro: 'Limbă' },

  'undo.aria': { nl: 'Ongedaan maken', en: 'Undo', ro: 'Anulează' },
  'undo.title': { nl: 'Ongedaan maken (Ctrl+Z)', en: 'Undo (Ctrl+Z)', ro: 'Anulează (Ctrl+Z)' },
  'redo.aria': { nl: 'Opnieuw', en: 'Redo', ro: 'Refă' },
  'redo.title': { nl: 'Opnieuw (Ctrl+Y)', en: 'Redo (Ctrl+Y)', ro: 'Refă (Ctrl+Y)' },
  'btn.new': { nl: 'Nieuw', en: 'New', ro: 'Nou' },
  'btn.open': { nl: 'Openen', en: 'Open', ro: 'Deschide' },
  'btn.save': { nl: 'Opslaan', en: 'Save', ro: 'Salvează' },
  'btn.share': { nl: 'Delen', en: 'Share', ro: 'Partajează' },
  'btn.quote': { nl: 'Offerte aanvragen', en: 'Request a quote', ro: 'Cere o ofertă' },

  'view.3d': { nl: '3D', en: '3D', ro: '3D' },
  'view.front': { nl: 'Vooraanzicht', en: 'Front view', ro: 'Vedere frontală' },
  'view.plan': { nl: 'Plattegrond', en: 'Floor plan', ro: 'Plan' },
  'dims': { nl: 'Maten', en: 'Dimensions', ro: 'Cote' },
  'no3d': { nl: '3D is op dit apparaat niet beschikbaar. Je kunt gewoon verder ontwerpen in de plattegrond.', en: '3D is not available on this device. You can keep designing on the floor plan.', ro: '3D nu este disponibil pe acest dispozitiv. Poți continua proiectarea pe plan.' },
  'xr.ar': { nl: 'Bekijk in AR', en: 'View in AR', ro: 'Vezi în AR' },
  'xr.vr': { nl: 'Bekijk in VR', en: 'View in VR', ro: 'Vezi în VR' },
  'xr.both': { nl: 'Bekijk in VR/AR', en: 'View in VR/AR', ro: 'Vezi în VR/AR' },

  'step.room': { nl: 'Ruimte', en: 'Room', ro: 'Încăpere' },
  'step.cabs': { nl: 'Kasten', en: 'Cabinets', ro: 'Corpuri' },
  'step.finish': { nl: 'Afwerking', en: 'Finish', ro: 'Finisaj' },
  'step.overview': { nl: 'Overzicht', en: 'Overview', ro: 'Prezentare' },

  'room.start': { nl: 'Begin met een indeling', en: 'Start with a layout', ro: 'Începe cu o amenajare' },
  'room.size': { nl: 'Afmetingen ruimte', en: 'Room dimensions', ro: 'Dimensiunile încăperii' },
  'room.w': { nl: 'Breedte', en: 'Width', ro: 'Lățime' },
  'room.d': { nl: 'Diepte', en: 'Depth', ro: 'Adâncime' },
  'room.h': { nl: 'Hoogte', en: 'Height', ro: 'Înălțime' },
  'room.against': { nl: 'Kasten tegen', en: 'Cabinets against', ro: 'Corpuri pe' },
  'room.island': { nl: 'Kookeiland', en: 'Island', ro: 'Insulă de gătit' },
  'room.islandLen': { nl: 'Eiland lengte', en: 'Island length', ro: 'Lungime insulă' },
  'room.fromBack': { nl: 'Vanaf achterwand', en: 'From the back wall', ro: 'De la peretele din spate' },
  'room.fromLeft': { nl: 'Vanaf links', en: 'From the left', ro: 'Din stânga' },
  'room.heights': { nl: 'Hoogtes', en: 'Heights', ro: 'Înălțimi' },
  'room.plinth': { nl: 'Plint', en: 'Plinth', ro: 'Plintă' },
  'room.top': { nl: 'Bovenlijn', en: 'Top line', ro: 'Linia superioară' },
  'room.worktop': { nl: 'Werkblad', en: 'Worktop', ro: 'Blat' },
  'room.workH': { nl: 'Werkhoogte:', en: 'Work height:', ro: 'Înălțime de lucru:' },
  'room.next': { nl: 'Verder naar kasten →', en: 'Continue to cabinets →', ro: 'Continuă la corpuri →' },

  'starter.recht': { nl: 'Rechte keuken', en: 'Straight kitchen', ro: 'Bucătărie dreaptă' },
  'starter.L': { nl: 'Keuken in L-vorm', en: 'L-shaped kitchen', ro: 'Bucătărie în formă de L' },
  'starter.U': { nl: 'Keuken in U-vorm', en: 'U-shaped kitchen', ro: 'Bucătărie în formă de U' },
  'starter.eiland': { nl: 'Keuken met kookeiland', en: 'Kitchen with island', ro: 'Bucătărie cu insulă' },
  'starter.leeg': { nl: 'Leeg beginnen', en: 'Start empty', ro: 'Începe gol' },
  'starter.raam': { nl: 'Keuken met raam', en: 'Kitchen with window', ro: 'Bucătărie cu fereastră' },

  'run.A': { nl: 'Achterwand', en: 'Back wall', ro: 'Peretele din spate' },
  'run.B': { nl: 'Linkerwand', en: 'Left wall', ro: 'Peretele din stânga' },
  'run.C': { nl: 'Rechterwand', en: 'Right wall', ro: 'Peretele din dreapta' },
  'run.I': { nl: 'Eiland', en: 'Island', ro: 'Insulă' },

  'cat.onder': { nl: 'Onderkasten', en: 'Base cabinets', ro: 'Corpuri bază' },
  'cat.boven': { nl: 'Bovenkasten', en: 'Wall cabinets', ro: 'Corpuri suspendate' },
  'cat.hoog': { nl: 'Hoge kasten', en: 'Tall cabinets', ro: 'Coloane' },
  'cat.apparaat': { nl: 'Apparatuur', en: 'Appliances', ro: 'Aparate' },
  'cat.overig': { nl: 'Hoek & passtukken', en: 'Corner and fillers', ro: 'Colț și completări' },

  'place.on': { nl: 'Plaatsen op', en: 'Place on', ro: 'Amplasare pe' },
  'search.ph': { nl: 'Zoek een kast of apparaat…', en: 'Search for a cabinet or appliance…', ro: 'Caută un corp sau un aparat…' },
  'search.aria': { nl: 'Zoeken', en: 'Search', ro: 'Căutare' },
  'search.empty': { nl: 'Niets gevonden.', en: 'Nothing found.', ro: 'Nu s-a găsit nimic.' },
  'selected': { nl: 'Geselecteerd', en: 'Selected', ro: 'Selectat' },
  'cabs.next': { nl: 'Verder naar afwerking →', en: 'Continue to finish →', ro: 'Continuă la finisaj →' },
  'addTo': { nl: 'Toevoegen aan {run}', en: 'Add to {run}', ro: 'Adaugă pe {run}' },

  'fam.base-door': { nl: 'Onderkast met deur', en: 'Base cabinet with door', ro: 'Corp bază cu ușă' },
  'fam.base-drawers': { nl: 'Ladekast, 3 laden', en: 'Drawer cabinet, 3 drawers', ro: 'Corp cu 3 sertare' },
  'fam.base-pan': { nl: 'Pannenlades, 2 laden', en: 'Pan drawers, 2 drawers', ro: 'Sertare pentru oale, 2 sertare' },
  'fam.base-sink': { nl: 'Spoelkast met spoelbak en kraan', en: 'Sink cabinet with basin and tap', ro: 'Corp chiuvetă cu bazin și baterie' },
  'fam.base-hob': { nl: 'Kookplaatkast', en: 'Hob cabinet', ro: 'Corp plită' },
  'fam.base-oven': { nl: 'Onderkast met oven', en: 'Base cabinet with oven', ro: 'Corp bază cu cuptor' },
  'fam.base-dw': { nl: 'Vaatwasser, volledig integreerbaar', en: 'Dishwasher, fully integrated', ro: 'Mașină de spălat vase, complet integrabilă' },
  'fam.base-blind': { nl: 'Blinde hoekkast', en: 'Blind corner cabinet', ro: 'Corp bază de colț orb' },
  'fam.base-open': { nl: 'Open onderkast', en: 'Open base cabinet', ro: 'Corp bază deschis' },
  'fam.filler': { nl: 'Passtuk onder', en: 'Base filler', ro: 'Panou de completare jos' },
  'fam.tall-filler': { nl: 'Passtuk hoog', en: 'Tall filler', ro: 'Panou de completare pentru coloană' },
  'fam.corner-fill-base': { nl: 'Hoekpasstuk onder, 2 delen', en: 'Corner filler base, 2 pieces', ro: 'Panou de colț jos, 2 piese' },
  'fam.corner-fill-wall': { nl: 'Hoekpasstuk boven, 2 delen', en: 'Corner filler wall, 2 pieces', ro: 'Panou de colț suspendat, 2 piese' },
  'fam.wall-door': { nl: 'Bovenkast met deur', en: 'Wall cabinet with door', ro: 'Corp suspendat cu ușă' },
  'fam.wall-flap': { nl: 'Klepkast', en: 'Flap cabinet', ro: 'Corp cu clapetă' },
  'fam.wall-hood': { nl: 'Afzuigkast met vlakscherm-kap', en: 'Extractor cabinet with flat hood', ro: 'Corp hotă cu ecran plat' },
  'fam.wall-open': { nl: 'Open wandkast', en: 'Open wall cabinet', ro: 'Corp suspendat deschis' },
  'fam.wall-shelf': { nl: 'Wandplank', en: 'Wall shelf', ro: 'Poliță de perete' },
  'fam.wall-filler': { nl: 'Passtuk boven', en: 'Wall filler', ro: 'Panou de completare sus' },
  'fam.tall-fridge': { nl: 'Hoge kast met inbouw koel-vriescombinatie', en: 'Tall cabinet with built-in fridge-freezer', ro: 'Coloană cu combină frigorifică încorporabilă' },
  'fam.tall-oven': { nl: 'Hoge kast met oven en combi-magnetron', en: 'Tall cabinet with oven and combi microwave', ro: 'Coloană cu cuptor și cuptor cu microunde' },
  'fam.tall-pantry': { nl: 'Hoge voorraadkast', en: 'Tall pantry', ro: 'Coloană de cămară' },
  'fam.tall-broom': { nl: 'Hoge kast met binnenlades', en: 'Tall cabinet with inner drawers', ro: 'Coloană cu sertare interioare' },
  'fam.base-corner': { nl: 'Hoekonderkast 90°', en: '90° corner base cabinet', ro: 'Corp bază de colț 90°' },
  'fam.wall-corner': { nl: 'Hoekbovenkast', en: 'Corner wall cabinet', ro: 'Corp suspendat de colț' },
  'fam.base-drawer-door': { nl: 'Onderkast met lade en deur', en: 'Base cabinet with drawer and door', ro: 'Corp bază cu sertar și ușă' },
  'fam.base-drawers4': { nl: 'Ladekast, 4 laden', en: 'Drawer cabinet, 4 drawers', ro: 'Corp cu 4 sertare' },
  'fam.base-pullout': { nl: 'Smalle uittrekkast', en: 'Narrow pull-out base', ro: 'Corp bază îngust extractibil' },
  'fam.base-waste': { nl: 'Afvalemmerkast', en: 'Waste-sorting base', ro: 'Corp pentru deșeuri' },
  'fam.base-sink-drawers': { nl: 'Spoelkast met lades', en: 'Sink base with drawers', ro: 'Corp chiuvetă cu sertare' },
  'fam.wall-glass': { nl: 'Bovenkast met glasdeur', en: 'Wall cabinet with glass door', ro: 'Corp suspendat cu ușă de sticlă' },
  'fam.wall-tall': { nl: 'Hoge bovenkast', en: 'Tall wall cabinet', ro: 'Corp suspendat înalt' },
  'fam.wall-micro': { nl: 'Bovenkast voor magnetron', en: 'Wall cabinet for a microwave', ro: 'Corp suspendat pentru cuptor cu microunde' },
  'fam.tall-oven-one': { nl: 'Hoge kast met oven', en: 'Tall cabinet with a single oven', ro: 'Coloană cu un singur cuptor' },
  'fam.tall-cooler': { nl: 'Hoge kast voor koelkast', en: 'Tall cabinet for a fridge', ro: 'Coloană pentru frigider' },
  'fam.tall-freezer': { nl: 'Hoge kast voor vriezer', en: 'Tall cabinet for a freezer', ro: 'Coloană pentru congelator' },
  'fam.tall-sbs': { nl: 'Nis voor Amerikaanse koelkast', en: 'American fridge niche', ro: 'Nișă pentru frigider american' },
  'fam.tall-glass': { nl: 'Hoge vitrinekast', en: 'Tall glass cabinet', ro: 'Coloană vitrină' },
  'fam.base-wine': { nl: 'Wijnrek', en: 'Wine rack', ro: 'Suport de vinuri' },
  'fam.panel-base': { nl: 'Zijpaneel onderkast', en: 'Base end panel', ro: 'Panou lateral corp bază' },
  'fam.panel-wall': { nl: 'Zijpaneel bovenkast', en: 'Wall end panel', ro: 'Panou lateral corp suspendat' },
  'fam.panel-tall': { nl: 'Zijpaneel hoge kast', en: 'Tall end panel', ro: 'Panou lateral coloană' },
  'fam.panel-island': { nl: 'Achterpaneel kookeiland', en: 'Island back panel', ro: 'Panou spate insulă' },
  'fam.wall-chimney': { nl: 'Schouwkap', en: 'Chimney hood', ro: 'Hotă decorativă' },
  'fam.base-washer': { nl: 'Nis voor wasmachine', en: 'Washing-machine niche', ro: 'Nișă pentru mașină de spălat' },
  'fam.tall-fridge-oven': { nl: 'Hoge kast met koelkast onder en oven boven', en: 'Tall cabinet with fridge below and oven above', ro: 'Coloană cu frigider jos și cuptor sus' },
  'fam.ceiling-panel': { nl: 'Passtuk plafond', en: 'Ceiling closing panel', ro: 'Panou de închidere până la tavan' },

  'prop.empty': {
    nl: 'Klik op een kast in 3D of in de plattegrond om hem aan te passen. Sleep om te verplaatsen; kasten klikken vanzelf tegen elkaar en tegen de wand.',
    en: 'Click a cabinet in 3D or on the floor plan to edit it. Drag to move; cabinets snap to each other and to the wall.',
    ro: 'Apasă pe un corp în 3D sau pe plan pentru a-l modifica. Trage pentru a muta; corpurile se aliniază singure între ele și de perete.',
  },
  'prop.width': { nl: 'Breedte', en: 'Width', ro: 'Lățime' },
  'prop.free': { nl: 'Breedte in mm (10–300)', en: 'Width in mm (10–300)', ro: 'Lățime în mm (10–300)' },
  'prop.wall': { nl: 'Wand', en: 'Wall', ro: 'Perete' },
  'prop.pos': { nl: 'Positie vanaf begin wand (mm)', en: 'Position from the start of the wall (mm)', ro: 'Poziție de la începutul peretelui (mm)' },
  'prop.hinge': { nl: 'Draairichting', en: 'Opening direction', ro: 'Sens de deschidere' },
  'prop.hingeL': { nl: 'Scharnier links', en: 'Hinge on the left', ro: 'Balamale pe stânga' },
  'prop.hingeR': { nl: 'Scharnier rechts', en: 'Hinge on the right', ro: 'Balamale pe dreapta' },
  'prop.interior': { nl: 'Inrichting hoek', en: 'Corner interior', ro: 'Interior colț' },
  'prop.hob': { nl: 'Kookplaat', en: 'Hob', ro: 'Plită' },
  'prop.hobNone': { nl: 'Geen', en: 'None', ro: 'Fără' },
  'prop.hobOn': { nl: 'Op het werkblad', en: 'On the worktop', ro: 'Pe blat' },
  'prop.hobKind': { nl: 'Type kookplaat', en: 'Hob type', ro: 'Tip plită' },
  'prop.hobInd': { nl: 'Inductie', en: 'Induction', ro: 'Inducție' },
  'prop.hobGas': { nl: 'Gas', en: 'Gas', ro: 'Gaz' },
  'prop.hobW': { nl: 'Breedte kookplaat', en: 'Hob width', ro: 'Lățime plită' },
  'opt.plateau': { nl: 'Draaiplateaus', en: 'Swivel shelves', ro: 'Polițe rotative' },
  'opt.shelf': { nl: 'Legplank', en: 'Fixed shelf', ro: 'Poliță fixă' },
  'opt.vent': { nl: 'Met ventilatierooster', en: 'With ventilation grille', ro: 'Cu grilă de ventilație' },
  'opt.plain': { nl: 'Gesloten', en: 'Plain', ro: 'Închis' },
  'prop.lift': { nl: 'Hoogte vanaf de vloer', en: 'Height from the floor', ro: 'Înălțime de la podea' },
  'prop.up': { nl: '10 mm omhoog', en: '10 mm up', ro: '10 mm în sus' },
  'prop.down': { nl: '10 mm omlaag', en: '10 mm down', ro: '10 mm în jos' },
  'prop.liftReset': { nl: 'Bovenlijn', en: 'Top line', ro: 'Linia de sus' },
  'prop.toLeft': { nl: 'Naar links', en: 'Move left', ro: 'La stânga' },
  'prop.toRight': { nl: 'Naar rechts', en: 'Move right', ro: 'La dreapta' },
  'prop.swapL': { nl: 'Wissel links', en: 'Swap left', ro: 'Schimbă stânga' },
  'prop.swapR': { nl: 'Wissel rechts', en: 'Swap right', ro: 'Schimbă dreapta' },
  'drag.trash': { nl: 'Loslaten verwijdert', en: 'Release to remove', ro: 'Eliberează pentru a șterge' },
  'prop.left': { nl: '10 mm naar links', en: '10 mm to the left', ro: '10 mm la stânga' },
  'prop.right': { nl: '10 mm naar rechts', en: '10 mm to the right', ro: '10 mm la dreapta' },
  'prop.dup': { nl: 'Dupliceren', en: 'Duplicate', ro: 'Duplică' },
  'prop.del': { nl: 'Verwijderen', en: 'Delete', ro: 'Șterge' },

  'finish.color': { nl: 'Frontkleur', en: 'Front colour', ro: 'Culoare front' },
  'finish.style': { nl: 'Frontmodel', en: 'Front style', ro: 'Model front' },
  'finish.handle': { nl: 'Greep', en: 'Handle', ro: 'Mâner' },
  'finish.top': { nl: 'Werkblad', en: 'Worktop', ro: 'Blat' },
  'finish.walls': { nl: 'Wanden en vloer', en: 'Walls and floor', ro: 'Pereți și pardoseală' },
  'finish.floor': { nl: 'Vloer', en: 'Floor', ro: 'Pardoseală' },
  'finish.next': { nl: 'Naar overzicht →', en: 'To the overview →', ro: 'La prezentare →' },

  'color.wit': { nl: 'Zijdemat wit', en: 'Silk-matt white', ro: 'Alb mat mătăsos' },
  'color.kasjmier': { nl: 'Kasjmier', en: 'Cashmere', ro: 'Cașmir' },
  'color.salie': { nl: 'Saliegroen', en: 'Sage green', ro: 'Verde salvie' },
  'color.nachtblauw': { nl: 'Nachtblauw', en: 'Midnight blue', ro: 'Albastru nocturn' },
  'color.antraciet': { nl: 'Antraciet', en: 'Anthracite', ro: 'Antracit' },
  'color.zwart': { nl: 'Mat zwart', en: 'Matt black', ro: 'Negru mat' },
  'color.eiken': { nl: 'Eiken naturel', en: 'Natural oak', ro: 'Stejar natural' },
  'color.noten': { nl: 'Notenhout', en: 'Walnut', ro: 'Lemn de nuc' },
  'style.vlak': { nl: 'Vlak (modern)', en: 'Flat (modern)', ro: 'Plat (modern)' },
  'style.shaker': { nl: 'Kader (landelijk)', en: 'Shaker (country)', ro: 'Ramă (rustic)' },
  'style.lamel': { nl: 'Verticale lamellen', en: 'Vertical slats', ro: 'Lamele verticale' },
  'handle.stang-zwart': { nl: 'Stang mat zwart', en: 'Matt black bar', ro: 'Bară negru mat' },
  'handle.stang-rvs': { nl: 'Stang RVS', en: 'Stainless bar', ro: 'Bară inox' },
  'handle.knop-messing': { nl: 'Knop messing', en: 'Brass knob', ro: 'Buton alamă' },
  'handle.greeploos': { nl: 'Greeploos (push-to-open)', en: 'Handleless (push-to-open)', ro: 'Fără mâner (push-to-open)' },
  'top.eiken': { nl: 'Massief eiken', en: 'Solid oak', ro: 'Stejar masiv' },
  'top.marmer': { nl: 'Wit marmerlook', en: 'White marble look', ro: 'Aspect marmură albă' },
  'top.beton': { nl: 'Betonlook', en: 'Concrete look', ro: 'Aspect beton' },
  'top.graniet': { nl: 'Zwart graniet', en: 'Black granite', ro: 'Granit negru' },
  'top.terrazzo': { nl: 'Terrazzo', en: 'Terrazzo', ro: 'Terrazzo' },
  'wall.warmwit': { nl: 'Warm wit', en: 'Warm white', ro: 'Alb cald' },
  'wall.grijs': { nl: 'Lichtgrijs', en: 'Light grey', ro: 'Gri deschis' },
  'wall.klei': { nl: 'Klei', en: 'Clay', ro: 'Lut' },
  'wall.groen': { nl: 'Diepgroen', en: 'Deep green', ro: 'Verde intens' },
  'floor.eiken': { nl: 'Eiken planken', en: 'Oak planks', ro: 'Scânduri de stejar' },
  'floor.tegel': { nl: 'Grijze tegel 60×60', en: 'Grey tile 60×60', ro: 'Gresie gri 60×60' },
  'floor.beton': { nl: 'Gietvloer', en: 'Poured floor', ro: 'Pardoseală turnată' },

  'sum.title': { nl: 'Jouw keuken', en: 'Your kitchen', ro: 'Bucătăria ta' },
  'sum.parts': { nl: 'Stuklijst', en: 'Parts list', ro: 'Listă de piese' },
  'sum.fronts': { nl: 'Fronten', en: 'Fronts', ro: 'Fronturi' },
  'sum.handle': { nl: 'Greep', en: 'Handle', ro: 'Mâner' },
  'sum.worktop': { nl: 'Werkblad', en: 'Worktop', ro: 'Blat' },
  'sum.workH': { nl: 'Werkhoogte', en: 'Work height', ro: 'Înălțime de lucru' },
  'sum.topLine': { nl: 'Bovenlijn kasten', en: 'Top line of cabinets', ro: 'Linia superioară a corpurilor' },
  'sum.room': { nl: 'Ruimte', en: 'Room', ro: 'Încăpere' },
  'sum.code': { nl: 'Code', en: 'Code', ro: 'Cod' },
  'sum.desc': { nl: 'Omschrijving', en: 'Description', ro: 'Descriere' },
  'sum.size': { nl: 'B × H × D (mm)', en: 'W × H × D (mm)', ro: 'L × Î × A (mm)' },
  'sum.qty': { nl: 'Aantal', en: 'Qty', ro: 'Buc.' },
  'part.worktop': { nl: 'Werkblad {mat} ({run})', en: 'Worktop {mat} ({run})', ro: 'Blat {mat} ({run})' },
  'part.plinth': { nl: 'Plint (zwart)', en: 'Plinth (black)', ro: 'Plintă (neagră)' },
  'part.plinthSize': { nl: 'totaal {n} mm × {h}', en: 'total {n} mm × {h}', ro: 'total {n} mm × {h}' },
  'part.hobInd': { nl: 'Inductiekookplaat {w} mm', en: 'Induction hob {w} mm', ro: 'Plită cu inducție {w} mm' },
  'part.hobGas': { nl: 'Gaskookplaat {w} mm', en: 'Gas hob {w} mm', ro: 'Plită pe gaz {w} mm' },
  'cta.body': {
    nl: '<b>Prijs op aanvraag.</b> Stuur ons je ontwerp; we komen inmeten en maken een vrijblijvende offerte op maat.',
    en: '<b>Price on request.</b> Send us your design; we come to measure and prepare a no-obligation quote.',
    ro: '<b>Preț la cerere.</b> Trimite-ne proiectul; venim la măsurători și facem o ofertă fără obligații.',
  },
  'cta.pdf': { nl: 'Download PDF', en: 'Download PDF', ro: 'Descarcă PDF' },
  'cta.copy': { nl: 'Kopieer deellink', en: 'Copy share link', ro: 'Copiază linkul' },
  'disclaimer': { nl: 'Indicatief ontwerp. Alle maten worden bij het inmeten gecontroleerd.', en: 'Indicative design. All dimensions are checked when we measure on site.', ro: 'Proiect orientativ. Toate cotele se verifică la măsurătorile la fața locului.' },

  'count.one': { nl: '{n} onderdeel', en: '{n} part', ro: '{n} piesă' },
  'count.other': { nl: '{n} onderdelen', en: '{n} parts', ro: '{n} piese' },
  'issues.one': { nl: '{n} aandachtspunt', en: '{n} point to check', ro: '{n} punct de atenție' },
  'issues.other': { nl: '{n} aandachtspunten', en: '{n} points to check', ro: '{n} puncte de atenție' },
  'issue.off': { nl: 'Kast staat op een wand die uit staat', en: 'A cabinet is on a wall that is switched off', ro: 'Un corp este pe un perete dezactivat' },
  'issue.out': { nl: 'Kast steekt buiten de wand', en: 'A cabinet extends past the wall', ro: 'Un corp depășește peretele' },
  'issue.overlap': { nl: 'Kasten overlappen', en: 'Cabinets overlap', ro: 'Corpurile se suprapun' },
  'issue.corner': { nl: 'Kasten overlappen in de hoek', en: 'Cabinets overlap in the corner', ro: 'Corpurile se suprapun în colț' },
  'issue.open': { nl: 'Kast staat over een opening', en: 'A cabinet covers an opening', ro: 'Un corp acoperă o deschidere' },
  'issue.low': { nl: 'Hangt lager dan 450 mm boven het werkblad', en: 'Lower than 450 mm above the worktop', ro: 'Mai jos de 450 mm deasupra blatului' },
  'room.shape': { nl: 'Kamervorm', en: 'Room shape', ro: 'Forma camerei' },
  'shape.rect': { nl: 'Rechthoek', en: 'Rectangle', ro: 'Dreptunghi' },
  'shape.L': { nl: 'L-vorm', en: 'L-shape', ro: 'Formă de L' },
  'shape.U': { nl: 'U-nis', en: 'U / niche', ro: 'Formă de U' },
  'shape.poly': { nl: 'Vrije vorm', en: 'Free polygon', ro: 'Formă liberă' },
  'room.walls': { nl: 'Wanden', en: 'Walls', ro: 'Pereți' },
  'room.len': { nl: 'Lengte', en: 'Length', ro: 'Lungime' },
  'room.angle': { nl: 'Hoek °', en: 'Angle °', ro: 'Unghi °' },
  'room.cabs': { nl: 'Kasten', en: 'Cabinets', ro: 'Corpuri' },
  'room.addWall': { nl: 'Wand toevoegen', en: 'Add a wall', ro: 'Adaugă un perete' },
  'room.openings': { nl: 'Openingen', en: 'Openings', ro: 'Deschideri' },
  'room.noOpen': { nl: 'Nog geen deuren, ramen of obstakels.', en: 'No doors, windows or obstacles yet.', ro: 'Încă nu sunt uși, ferestre sau obstacole.' },
  'room.onWall': { nl: 'Wand', en: 'Wall', ro: 'Perete' },
  'room.ow': { nl: 'Breedte', en: 'Width', ro: 'Lățime' },
  'room.oh': { nl: 'Hoogte', en: 'Height', ro: 'Înălțime' },
  'room.sill': { nl: 'Borstwering', en: 'Sill height', ro: 'Înălțime parapet' },
  'open.door': { nl: 'Deur', en: 'Door', ro: 'Ușă' },
  'open.window': { nl: 'Raam', en: 'Window', ro: 'Fereastră' },
  'open.pillar': { nl: 'Kolom', en: 'Pillar', ro: 'Stâlp' },
  'open.chimney': { nl: 'Schoorsteen', en: 'Chimney box', ro: 'Coș de fum' },
  'open.radiator': { nl: 'Radiator', en: 'Radiator', ro: 'Calorifer' },
  'scan.btn': { nl: 'Scan de kamer met Quest', en: 'Scan room with Quest', ro: 'Scanează camera cu Quest' },
  'scan.hint': { nl: 'Kijk langzaam rond. De scan wordt in de editor gezet.', en: 'Look slowly around the room. The scan is placed in the editor.', ro: 'Privește încet în jur. Scanarea ajunge în editor.' },
  'scan.fail': { nl: 'Voer eerst Ruimte-instelling uit op de Quest (Instellingen, Fysieke ruimte, Ruimte-instelling) en sta de toestemming toe wanneer de browser daarom vraagt.', en: 'Run Space Setup on the Quest first (Settings, Physical space, Space setup) and allow the permission when the browser asks.', ro: 'Rulează mai întâi configurarea spațiului pe Quest (Setări, Spațiu fizic, Configurare spațiu) și acceptă permisiunea când browserul o cere.' },
  'scan.none': { nl: 'Geen muren gevonden. Voer eerst Ruimte-instelling uit op de Quest en probeer opnieuw.', en: 'No walls found. Run Space Setup on the Quest first and try again.', ro: 'Nu s-au găsit pereți. Rulează configurarea spațiului pe Quest și încearcă din nou.' },
  'scan.ok': { nl: 'Kamer overgenomen. Pas de maten aan als dat nodig is.', en: 'Room imported. Correct the sizes if needed.', ro: 'Camera a fost preluată. Corectează dimensiunile dacă e nevoie.' },

  'toast.noRoom': { nl: 'Geen ruimte meer op de {run}. Kies een smallere kast of een andere wand.', en: 'No more room on the {run}. Choose a narrower cabinet or another wall.', ro: 'Nu mai este loc pe {run}. Alege un corp mai îngust sau alt perete.' },
  'toast.added': { nl: '{name} toegevoegd. Sleep om te verplaatsen.', en: '{name} added. Drag to move it.', ro: 'Adăugat: {name}. Trage pentru a muta.' },
  'toast.fit': { nl: 'Past niet op deze plek.', en: 'It does not fit here.', ro: 'Nu încape în acest loc.' },
  'toast.wall': { nl: 'Geen ruimte op die wand.', en: 'No room on that wall.', ro: 'Nu este loc pe acel perete.' },
  'toast.pos': { nl: 'Op die positie staat al iets.', en: 'Something is already in that position.', ro: 'În acea poziție este deja ceva.' },
  'toast.copy': { nl: 'Geen ruimte voor een kopie.', en: 'No room for a copy.', ro: 'Nu este loc pentru o copie.' },
  'toast.starter': { nl: 'Startontwerp geplaatst. Pas alles vrij aan.', en: 'Starter layout placed. Change anything you like.', ro: 'Amenajarea de start a fost plasată. Poți modifica totul.' },
  'toast.no3d': { nl: '3D is op dit apparaat niet beschikbaar.', en: '3D is not available on this device.', ro: '3D nu este disponibil pe acest dispozitiv.' },
  'toast.saved': { nl: 'Opgeslagen op dit apparaat als "{name}".', en: 'Saved on this device as "{name}".', ro: 'Salvat pe acest dispozitiv ca „{name}”.' },
  'toast.loaded': { nl: 'Ontwerp geladen.', en: 'Design loaded.', ro: 'Proiect încărcat.' },
  'toast.shared': { nl: 'Deellink gekopieerd. Iedereen met de link ziet dit ontwerp.', en: 'Share link copied. Anyone with the link sees this design.', ro: 'Linkul de partajare a fost copiat. Oricine are linkul vede acest proiect.' },
  'toast.opened': { nl: 'Gedeeld ontwerp geopend.', en: 'Shared design opened.', ro: 'Proiectul partajat a fost deschis.' },
  'toast.badLink': { nl: 'Deze deellink is ongeldig.', en: 'This share link is invalid.', ro: 'Acest link de partajare nu este valid.' },
  'save.prompt': { nl: 'Naam van dit ontwerp:', en: 'Name of this design:', ro: 'Numele acestui proiect:' },
  'save.default': { nl: 'Mijn keuken ', en: 'My kitchen ', ro: 'Bucătăria mea ' },
  'save.copyPrompt': { nl: 'Kopieer deze link:', en: 'Copy this link:', ro: 'Copiază acest link:' },
  'load.title': { nl: 'Opgeslagen ontwerpen', en: 'Saved designs', ro: 'Proiecte salvate' },
  'load.close': { nl: 'Sluiten', en: 'Close', ro: 'Închide' },
  'load.empty': { nl: 'Nog geen opgeslagen ontwerpen op dit apparaat.', en: 'No saved designs on this device yet.', ro: 'Încă nu există proiecte salvate pe acest dispozitiv.' },

  'xr.title': { nl: 'Bekijk je keuken op ware grootte', en: 'View your kitchen at real size', ro: 'Vezi bucătăria la scară reală' },
  'xr.s1': { nl: 'Klik op <b>Delen</b> en open de link in de browser van je <b>Meta Quest 3</b>.', en: 'Click <b>Share</b> and open the link in the browser on your <b>Meta Quest 3</b>.', ro: 'Apasă pe <b>Partajează</b> și deschide linkul în browserul de pe <b>Meta Quest 3</b>.' },
  'xr.s2': { nl: 'Tik daar op <b>Bekijk in AR</b> en kijk naar de vloer.', en: 'Tap <b>View in AR</b> there and look at the floor.', ro: 'Atinge acolo <b>Vezi în AR</b> și uită-te spre podea.' },
  'xr.s3': { nl: 'Knijp (of trigger) om de keuken neer te zetten. Daarna kun je eromheen lopen.', en: 'Squeeze (or use the trigger) to place the kitchen. Then you can walk around it.', ro: 'Strânge (sau apasă pe trăgaci) pentru a așeza bucătăria. Apoi poți merge în jurul ei.' },
  'xr.ok': { nl: 'Begrepen', en: 'Got it', ro: 'Am înțeles' },
  'xr.placed': { nl: 'Keuken geplaatst op ware grootte. Knijp en sleep om te verplaatsen, thumbstick om te draaien.', en: 'Kitchen placed at real size. Squeeze and drag to move it, thumbstick to rotate.', ro: 'Bucătăria a fost așezată la scară reală. Strânge și trage pentru a o muta, joystickul pentru rotire.' },
  'xr.need': { nl: 'VR/AR werkt in de browser van een Meta Quest of op een ander WebXR-apparaat.', en: 'VR/AR works in a Meta Quest browser or on another WebXR device.', ro: 'VR/AR funcționează în browserul unui Meta Quest sau pe un alt dispozitiv WebXR.' },
  'xr.fail': { nl: 'Kon de VR/AR-sessie niet starten.', en: 'Could not start the VR/AR session.', ro: 'Sesiunea VR/AR nu a putut fi pornită.' },

  'pdf.design': { nl: 'Keukenontwerp', en: 'Kitchen design', ro: 'Proiect de bucătărie' },
  'pdf.plan': { nl: 'Plattegrond', en: 'Floor plan', ro: 'Plan' },
  'pdf.sheet': { nl: 'Montageblad · {run} (maten vanaf begin wand)', en: 'Assembly sheet · {run} (dimensions from the start of the wall)', ro: 'Fișă de montaj · {run} (cote de la începutul peretelui)' },
  'pdf.parts': { nl: 'Stuklijst', en: 'Parts list', ro: 'Listă de piese' },
  'pdf.foot': {
    nl: 'Indicatief ontwerp. Maten, inbouwapparatuur, ventilatie en aansluitingen worden bij het inmeten gecontroleerd. Prijs op aanvraag.',
    en: 'Indicative design. Dimensions, built-in appliances, ventilation and connections are checked when we measure on site. Price on request.',
    ro: 'Proiect orientativ. Cotele, aparatele încorporabile, ventilația și racordurile se verifică la măsurători. Preț la cerere.',
  },
  'plan.total': { nl: 'Totaal {n}', en: 'Total {n}', ro: 'Total {n}' },
  'plan.caption': { nl: 'PLATTEGROND · MATEN IN MM', en: 'FLOOR PLAN · DIMENSIONS IN MM', ro: 'PLAN · COTE ÎN MM' },
};

const DICT = { nl: {}, en: {}, ro: {} };
for (const [key, row] of Object.entries(ROWS)) {
  for (const code of LANGS) DICT[code][key] = row[code] != null && String(row[code]).trim() !== '' ? row[code] : row.nl;
}

let lang = 'nl';
const listeners = new Set();

function fill(template, vars) {
  let s = template;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
  return s;
}

export function t(key, vars) {
  const table = DICT[lang] || DICT.nl;
  let s = table[key];
  if (s == null) s = DICT.nl[key];
  if (s == null) s = key;
  return fill(s, vars);
}

export function getLang() { return lang; }
export function locale() { return lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'nl-NL'; }
export function onLang(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function dictionaryCoverage() {
  const problems = [];
  const nlKeys = Object.keys(DICT.nl);
  for (const code of LANGS) {
    for (const key of nlKeys) if (DICT[code][key] == null || String(DICT[code][key]).trim() === '') problems.push(code + ' empty ' + key);
    for (const key of Object.keys(DICT[code])) if (DICT.nl[key] == null) problems.push('nl missing ' + key);
  }
  return problems;
}

export function knownKeys() { return Object.keys(DICT.nl); }

function browserLang() {
  const nav = typeof navigator === 'undefined' ? '' : (navigator.language || '');
  const code = String(nav).toLowerCase().split('-')[0];
  return code === 'en' || code === 'ro' ? code : 'nl';
}

const LANG_WORD = { nl: 'NL', en: 'EN', ro: 'RO' };

export function applyDom(root = typeof document === 'undefined' ? null : document) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-i18n]').forEach(el => {
    if (el.closest && el.closest('#langSwitch')) return;
    if (el.children && el.children.length) return;
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-html]').forEach(el => {
    if (el.closest && el.closest('#langSwitch')) return;
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  root.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => {
    if (el.closest && el.id !== 'langSwitch' && el.closest('#langSwitch')) return;
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
    document.title = t('meta.title');
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('meta.desc'));
    const group = document.getElementById('langSwitch');
    if (group) group.setAttribute('aria-label', t('lang.label'));
    document.querySelectorAll('#langSwitch [data-lang]').forEach(b => {
      const code = b.dataset.lang;
      const label = LANG_WORD[code] || code.toUpperCase();
      if (b.textContent !== label) b.textContent = label;
      const on = code === lang;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
}

export function setLang(next, { updateUrl = false } = {}) {
  next = String(next || '').trim().toLowerCase();
  if (!LANGS.includes(next)) next = 'nl';
  lang = next;
  try { localStorage.setItem(LANG_KEY, next); } catch { /* private mode */ }
  if (updateUrl && typeof location !== 'undefined' && typeof history !== 'undefined') {
    const u = new URL(location.href);
    u.searchParams.set('lang', next);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }
  applyDom();
  listeners.forEach(fn => fn(next));
}

export function initLang() {
  let q = '', saved = null;
  try { q = String(new URLSearchParams(location.search).get('lang') || '').trim().toLowerCase(); } catch { /* no location */ }
  try { saved = localStorage.getItem(LANG_KEY); } catch { /* private mode */ }
  const next = LANGS.includes(q) ? q : LANGS.includes(saved) ? saved : browserLang();
  lang = next;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ }
  applyDom();
}
