# Bruynzeel catalog evidence and limits

The planner keeps independently modelled generic items separate from the
[Bruynzeel public catalog](https://webwinkel.bruynzeelkeukens.nl/kasten).
The normalized module is a **verified subset**, not a whole range or a
manufacturing specification. The webshop covers the online assortment;
use the actual customer order number and dealer documentation to verify
individual configurations, connectors, fillers and replacement fronts.

## Units and variant rules

- The [700/780 guide](https://webwinkel.bruynzeelkeukens.nl/verschil-assortiment-700-en-780)
  measures base carcass height between the top of the plinth and the
  underside of the worktop. Base 700 has 170/220 mm plinth options; base
  780 has 100/130 mm. The reported grid for the newer line is 130 mm.
- Base carcass heights do not set upper or tall cabinet heights. Compatible
  tall/wall items can use different heights. A separately verified
  assortment affiliation is recorded in `details.assortment` where known.
- Cabinet depths are carcass depths unless stated. A listed overall depth is
  stored separately; a missing overall depth is **unknown**, never inferred
  by adding the thickness of a front. A verified plan envelope does not
  imply a fit once fronts, trims, handles and service gaps are included.
- Use integer or decimal **millimetres** in the source records. Meters in
  the preview adapter are unit conversion only. Fixed dimensions should not
  be edited while keeping the verified item identity. Customize a generic
  item instead.
- No vendor assets, product photos, prices, CAD, or manufacturing diagrams
  are stored in this catalog. The catalog does not establish a license
  for reuse of vendor media or imply authorization or affiliation.

## Implementation and outstanding work

| Family | Verified coverage in this milestone | Remaining before a production fit/design feature |
|---|---|---|
| Base cabinets | Source rows for single-door, two-door, drawers, drawer+door, open, sink and Le Mans corner | Check structured fronts, true hinge/door sizes and swing, corner clearance, shelf hardware and fixtures; add further widths and item-level variants |
| Upper cabinets | Door, open, flap and hood housing reference rows | Need reviewed dimensions and geometry for hardware setbacks, corner upper footprint, regalen and fillers |
| Tall cabinets | Pantry, crockery, half-height and refrigerator/combi housings | Model each niche and ventilation path; no assumption that a fridge or combi freely fits a similarly named housing |
| Appliances | Seven ETNA references, with exterior and installation dimensions kept separate | Installation diagrams, compatibility, door-panel/ventilation envelopes and exact clearance checks |
| Worktops | One made-to-order laminate family, 600 mm deep and 32 mm thick | Other materials, exact cutouts, seams, support, field tolerances and fabrication validation |
| Plinths and accessories | One 3600 × 100 mm plinth kit and one sink liner | Additional sizes, trims, brackets, side strips, hardware and compatibility rules |

Fourteen rows with a supported preview `kind` are placeable, including open boxes, flaps, drawer/door combinations and three appliance housings. Even those are
approximate visuals, not vendor CAD. A sink cabinet is shown as a door
cabinet, with no manufactured hole or sink automatically implied. The
drawer preview shows the verified number of visible fronts but does not
claim their exact heights. Le Mans does not use a generic 90° L shape: its
stock row specifies a 1000 mm body and a 600 mm door, and stays inventory-only.
The remaining inventory rows and the ETNA references are not treated as
fit-verified models. Use the source URLs attached to individual rows.

## Niche checks in the editor

Three Bruynzeel housings can be placed as dimensioned, schematic shells.
The [780 oven base](https://webwinkel.bruynzeelkeukens.nl/ovenkast-60-cm)
lists a nominal oven niche of 600 mm. The [780 tall unit](https://webwinkel.bruynzeelkeukens.nl/ombouwkast-60-x-208-cm-voor-koelkast-88-cm-en-combi-45-cm)
lists 880 mm for the refrigerator and 450 mm for a combi. The
[700 package](https://webwinkel.bruynzeelkeukens.nl/voordeelset-etna-koelkast-102cm-en-combi-met-hoge-kast-190cm)
lists 1020 mm and 450 mm, and expressly pairs ETNA KKS5102 and CM244RVS.
The cabinet width/depth are not the clear internal width/depth. Vertical offsets
are unknown until entered. The shell uses the stated overall depth where available
for plan clearances and keeps the carcass dimensions separate.

The editor compares actual entered dimensions to the installation sheet and
marks any source-based height as nominal. Explicit ranges are inclusive; a
single published value is compared to that exact nominal figure, not treated
as a minimum. An opening is drawn only once width, depth and bottom offset
are provided; the vertical opening is centered horizontally as a schematic, not
a manufacturer detail. This is **dimensional comparison, not approval** for
ventilation, fixing, door movement or installation.

ETNA: [CM244RVS](https://etna.nl/keukenapparatuur/cm244rvs/)
has its own installation dimensions distinct from its external front;
[KKS5102](https://etna.nl/keukenapparatuur/kks5102/) is the model named in
the 700 package; [KKS5088](https://etna.nl/keukenapparatuur/kks5088/) is a
manufacturer reference for comparison, not a confirmed bundle with the 780 unit.


References: [Bruynzeel 780 details](https://webwinkel.bruynzeelkeukens.nl/assortiment-780),
[example package naming the five ETNA appliance models](https://webwinkel.bruynzeelkeukens.nl/parallel-keuken-met-apparatuur-240-120-cm).
