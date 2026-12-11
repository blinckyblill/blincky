// Public webshop dimensions only, individually traceable. This is not a
// complete manufacturer catalog; no source imagery, CAD or prices are reused.
const website = 'https://webwinkel.bruynzeelkeukens.nl/';
const systemSource = website + 'verschil-assortiment-700-en-780';
export const bruynzeelLayouts = Object.freeze({
  700: Object.freeze({ carcassHeightMm: 700, plinthOptionsMm: Object.freeze([170, 220]), moduleHeightMm: null, source: systemSource }),
  780: Object.freeze({ carcassHeightMm: 780, plinthOptionsMm: Object.freeze([100, 130]), moduleHeightMm: 130, source: systemSource }),
});

function product(id, family, system, labels, size, path, extra = {}) {
  const { kind = null, overallDepthMm = null, detail = {}, dimensionsBasis = 'carcass' } = extra;
  return Object.freeze({
    id, family, system,
    labels: Object.freeze({
      nl: `Bruynzeel${system ? ' ' + system : ''} · ${labels[0]}`,
      ro: `Bruynzeel${system ? ' ' + system : ''} · ${labels[1]}`,
    }),
    dimensionsMm: Object.freeze({ width: size[0], height: size[1], depth: size[2] }),
    dimensionsBasis, overallDepthMm, kind,
    fidelity: kind ? 'approximate-preview' : 'inventory-only',
    sizing: 'source-bound',
    source: website + path,
    details: Object.freeze(detail),
  });
}

export const bruynzeelRecords = Object.freeze([
  product('bz780-base-door-600', 'base-door', 780, ['Onderkast met deur 60 cm', 'Corp inferior cu ușă 60 cm'], [600, 780, 566], 'onderkast-60-cm', { kind: 'door' }),
  product('bz780-base-two-doors-800', 'base-door', 780, ['Onderkast met twee deuren 80 cm', 'Corp inferior cu două uși 80 cm'], [800, 780, 566], 'onderkast-80-cm', { kind: 'door2', detail: { doorCount: 2 } }),
  product('bz780-base-drawers-800', 'base-drawers', 780, ['Voorraadladenkast 80 cm', 'Corp inferior cu sertare 80 cm'], [800, 780, 566], 'voorraadladenkast-80-cm', { kind: 'draw', detail: { drawerCount: 3, deepDrawerCount: 2 } }),
  product('bz780-base-drawer-door-600', 'base-drawer-door', 780, ['Onderkast met lade en deur 60 cm', 'Corp inferior cu sertar și ușă 60 cm'], [600, 780, 566], 'ladekast-60-cm', { kind: 'drawerDoor', detail: { drawerCount: 1, doorCount: 1 } }),
  product('bz700-base-drawer-door-600', 'base-drawer-door', 700, ['Onderkast met lade en deur 60 cm', 'Corp inferior cu sertar și ușă 60 cm'], [600, 700, 566], 'onderkast-60-cm-breed-met-lade-en-draaideur', { kind: 'drawerDoor', detail: { drawerCount: 1, doorCount: 1 } }),
  product('bz780-base-open-600', 'base-open', 780, ['Open onderkast 60 cm', 'Corp inferior deschis 60 cm'], [600, 780, 586], 'open-onderkast-60-cm', { kind: 'openBase', overallDepthMm: 586 }),
  product('bz700-sink-door-600', 'sink-housing', 700, ['Spoelkast met deur 60 cm', 'Corp pentru chiuvetă cu ușă 60 cm'], [600, 700, 566], 'gootsteenkast-60-cm-met-draaideur', { kind: 'door', detail: { sinkCutoutSpecified: false } }),
  product('bz780-oven-base-600', 'oven-housing', 780, ['Ovenkast 60 cm', 'Corp inferior pentru cuptor 60 cm'], [600, 780, 566], 'ovenkast-60-cm', { kind: 'nicheBase', overallDepthMm: 588, detail: { ovenNicheHeightMm: 600 } }),
  product('bz780-le-mans-1000', 'corner-base', 780, ['Hoekonderkast Le Mans, romp 100 cm', 'Corp inferior de colț Le Mans, carcasă 100 cm'], [1000, 780, 566], 'hoekonderkast-le-mans-deur-60cm', { detail: { doorWidthMm: 600 } }),
  product('bz-wall-door-600x650', 'wall-door', null, ['Bovenkast met deur 60 × 65 cm', 'Corp suspendat cu ușă 60 × 65 cm'], [600, 650, 340], 'bovenkast-60-x-65-cm', { kind: 'wall', detail: { assortment: 780 } }),
  product('bz-wall-open-600x650', 'wall-open', null, ['Open bovenkast 60 × 65 cm', 'Corp suspendat deschis 60 × 65 cm'], [600, 650, 360], 'open-bovenkast-60-x-65-cm', { kind: 'wallOpen', overallDepthMm: 360 }),
  product('bz-wall-flap-600x390', 'wall-flap', null, ['Klepkast 60 × 39 cm', 'Corp suspendat cu ușă rabatabilă 60 × 39 cm'], [600, 390, 340], 'klepkast-60-x-39-cm', { kind: 'wallLift' }),
  product('bz-wall-flap-600x350', 'wall-flap', null, ['Klepkast 60 × 35 cm', 'Corp suspendat cu ușă rabatabilă 60 × 35 cm'], [600, 350, 317], 'klepkast-60-cm-breed-35-cm-hoog', { kind: 'wallLift' }),
  product('bz-wall-hood-housing-600x390', 'wall-hood-housing', null, ['Klepkast voor afzuigkap 60 × 39 cm', 'Corp suspendat pentru hotă 60 × 39 cm'], [600, 390, 340], 'klepkast-t-b-v-afzuigkap-60-x-39-cm', { overallDepthMm: 362 }),
  product('bz-half-tall-pantry-450x1550', 'pantry', null, ['Halfhoge voorraadkast met 5 binnenladen 45 × 155 cm', 'Corp semiînalt cu 5 sertare interioare 45 × 155 cm'], [450, 1550, 566], 'halfhoge-voorraadkast-45-cm-breed-155-cm-hoog-met-5-laden', { detail: { internalDrawerCount: 5, assortment: 700 } }),
  product('bz-tall-pantry-600x2080', 'pantry', null, ['Voorraadkast met 3 binnenladen 60 × 208 cm', 'Corp înalt cu 3 sertare interioare 60 × 208 cm'], [600, 2080, 566], 'voorraadkast-met-3-interne-laden-208cm', { detail: { internalDrawerCount: 3 } }),
  product('bz-tall-crockery-600x2080', 'crockery', null, ['Servieskast 60 × 208 cm', 'Vitrină înaltă 60 × 208 cm'], [600, 2080, 566], 'servieskast-60-x-208-cm', { detail: { assortment: 780 } }),
  product('bz-tall-pantry-300x1950', 'pantry', null, ['Voorraadkast met 5 binnenladen 30 × 195 cm', 'Corp înalt cu 5 sertare interioare 30 × 195 cm'], [300, 1950, 566], 'voorraadkast-5-interne-laden-30-x-195-cm', { detail: { internalDrawerCount: 5 } }),
  product('bz-tall-combi-600x2080', 'tall-appliance-housing', null, ['Ombouwkast voor koelkast en combi-oven 60 × 208 cm', 'Corp pentru frigider și cuptor combi 60 × 208 cm'], [600, 2080, 566], 'ombouwkast-60-x-208-cm-voor-koelkast-88-cm-en-combi-45-cm', { kind: 'nicheTower', overallDepthMm: 588, detail: { refrigeratorNicheHeightMm: 880, combiNicheHeightMm: 450, assortment: 780 } }),
  product('bz-tall-combi-600x1900', 'tall-appliance-housing', null, ['Ombouwkast voor koelkast en combi-oven 60 × 190 cm', 'Corp pentru frigider și cuptor combi 60 × 190 cm'], [600, 1900, 566], 'voordeelset-etna-koelkast-102cm-en-combi-met-hoge-kast-190cm', { kind: 'nicheTower', detail: { refrigeratorNicheHeightMm: 1020, combiNicheHeightMm: 450, assortment: 700 } }),
  product('bz-laminate-custom-600x32', 'worktop', null, ['Kunststof werkblad op maat, 60 cm diep', 'Blat laminat la comandă, adâncime 60 cm'], [null, 32, 600], 'aanrechtbladen/kunststof-aanrechtbladen-op-maat', { dimensionsBasis: 'overall', overallDepthMm: 600, detail: { widthMeaning: 'custom-length' } }),
  product('bz-plinth-kit-3600x100', 'plinth', null, ['Plintpakket 360 × 10 cm', 'Set soclu 360 × 10 cm'], [3600, 100, null], 'plintpakket-360-x-10-cm', { dimensionsBasis: 'overall' }),
  product('bz-sink-liner-5675', 'accessory', null, ['Aluminium inlegbodem voor een spoelkast', 'Tavă de aluminiu pentru corpul de chiuvetă'], [567.5, null, 487], 'alubodem-gootsteenkast-60-cm', { dimensionsBasis: 'overall', overallDepthMm: 487, detail: { compatibleCarcassWidthMm: 600, compatibleCarcassDepthMm: 566 } }),
]);

// Exact manufacturer models in this particular Bruynzeel package, not all
// compatible equipment. Ranges remain ranges; neither fit nor cutout is inferred.
const appliancePackage = website + 'parallel-keuken-met-apparatuur-240-120-cm';
function appliance(model, family, nl, ro, dimensionsMm, installationMm, reference = appliancePackage) {
  return Object.freeze({
    model, family, labels: Object.freeze({ nl, ro }),
    dimensionsMm: Object.freeze(dimensionsMm),
    installationMm: Object.freeze(installationMm),
    source: 'https://etna.nl/keukenapparatuur/' + model.toLowerCase() + '/',
    bruynzeelReference: reference,
    fidelity: 'inventory-only',
  });
}
export const bruynzeelReferenceAppliances = Object.freeze([
  appliance('VW549M', 'dishwasher', 'Inbouwvaatwasser', 'Mașină de spălat vase încorporabilă',
    { width: 598, height: Object.freeze([815, 865]), depth: 555 }, { width: 600, height: Object.freeze([820, 880]), depth: 555 }),
  appliance('KI1160ZT', 'hob', 'Inductiekookplaat', 'Plită cu inducție',
    { width: 590, height: 60, depth: 520 }, { width: 560, height: 56, depth: 490 }),
  appliance('CM244RVS', 'combi', 'Combimagnetron', 'Cuptor cu microunde combi',
    { width: 595, height: 460, depth: 570 }, { width: 560, height: 450, depth: 550 }),
  appliance('AB260RVS', 'hood', 'Schouwkap', 'Hotă decorativă',
    { width: 598, height: Object.freeze([640, 1175]), depth: 450 }, {}),
  appliance('KKS5102', 'refrigerator', 'Inbouwkoelkast', 'Frigider încorporabil',
    { width: 540, height: 1020, depth: 545 },
    { width: Object.freeze([560, 570]), height: Object.freeze([1020, 1040]), depth: 550 },
    website + 'voordeelset-etna-koelkast-102cm-en-combi-met-hoge-kast-190cm'),
  // Manufacturer example for the nominal 88 cm niche; not a Bruynzeel bundle claim.
  appliance('KKS5088', 'refrigerator', 'Inbouwkoelkast', 'Frigider încorporabil',
    { width: 540, height: 875, depth: 545 },
    { width: Object.freeze([560, 570]), height: Object.freeze([875, 895]), depth: 550 }, null),
  appliance('KCS5178', 'refrigerator', 'Koel-vriescombinatie', 'Combină frigorifică',
    { width: 540, height: 1770, depth: 540 }, { width: Object.freeze([560, 570]), height: Object.freeze([1775, 1780]), depth: 560 }),
]);

export function validateBruynzeelCatalog(records = bruynzeelRecords) {
  const seen = new Set();
  for (const record of records) {
    const { id, family, system, labels, dimensionsMm, overallDepthMm, dimensionsBasis, kind, source, sizing, fidelity } = record;
    if (!/^bz[a-z0-9-]+$/.test(id) || seen.has(id)) throw new Error(`Invalid or duplicated catalog ID: ${id}`);
    seen.add(id);
    if (!family || !labels?.nl || !labels?.ro || (system !== null && !Object.hasOwn(bruynzeelLayouts, system))
      || sizing !== 'source-bound' || !['carcass', 'overall'].includes(dimensionsBasis)
      || typeof source !== 'string' || !source.startsWith(website)) throw new Error(`Missing catalog provenance: ${id}`);
    const sizes = [dimensionsMm.width, dimensionsMm.height, dimensionsMm.depth];
    if (sizes.some(v => v !== null && (!Number.isFinite(v) || v <= 0))
      || (overallDepthMm !== null && (!Number.isFinite(overallDepthMm) || overallDepthMm <= 0
        || (dimensionsMm.depth !== null && overallDepthMm < dimensionsMm.depth))))
      throw new Error(`Invalid catalog dimensions in mm: ${id}`);
    if (kind ? fidelity !== 'approximate-preview' || sizes.includes(null) : fidelity !== 'inventory-only')
      throw new Error(`Invalid catalog fidelity: ${id}`);
    if (system !== null && dimensionsMm.height !== bruynzeelLayouts[system].carcassHeightMm)
      throw new Error(`Base-system height mismatch: ${id}`);
  }
  return true;
}

validateBruynzeelCatalog();
export const bruynzeelById = Object.freeze(Object.fromEntries(bruynzeelRecords.map(record => [record.id, record])));
export const bruynzeelEntries = Object.freeze(Object.fromEntries(bruynzeelRecords.filter(record => record.kind).map(record => {
  const { width, height, depth } = record.dimensionsMm;
  return [record.id, Object.freeze([record.labels.nl, width / 1000, height / 1000, depth / 1000, record.kind])];
})));
