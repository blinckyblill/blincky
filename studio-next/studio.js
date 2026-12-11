import * as T from "three";
import { cabinetMeasures } from "./cabinet-measures.js";
import { technicalData } from "./technical-geometry.js";
import { renderTechnical } from "./technical-ui.js";
import { projectImage } from "./project-image.js";
import {
  cornerTrim,
  validCornerTrim,
  cornerTrimFaces,
  TRIMMED_CORNER_TYPE,
} from "./corner-trim.js";
import { wallRun, fitWall, describeWall, validInstaller } from "./installer.js";
import { renderChecks, renderInstallerSheet } from "./installer-ui.js";
import {
  nicheSlots,
  nicheModels,
  compareNiche,
  validNichePlan,
  nichePreviewParts,
} from "./niches.js";
import { starterCandidates } from "./layouts.js";
import {
  atRoomCoordinates,
  toRoomMillimetres,
  againstWall,
} from "./position.js";
import { createPlanRenderer } from "./plan-view.js";
import {
  FIXTURES,
  withFixture,
  validFixtures,
  fixtureCutout,
  fixtureParts,
} from "./fixtures.js";
import {
  WALLS,
  ROOM_HEIGHT,
  OPENING_DEFAULTS,
  wallLength,
  validateOpenings,
  wallTiles,
  openingBlocker,
} from "./openings.js";
import {
  buildSurfaces,
  applianceToeKick,
  applianceToeKickChoice,
  underCounterTop,
} from "./surfaces.js";
import {
  scanPlanes,
  floorCandidate,
  createARPlacement,
  measureRectangularRoom,
} from "./ar.js";
import {
  backAligned,
  cornerLegDepth,
  rotatedExtent,
  itemFootprints,
  verticalOverlap,
  footprintsOverlap,
  footprintParts,
  tiles,
} from "./geometry.js";
import {
  bruynzeelById,
  bruynzeelLayouts,
  bruynzeelEntries,
  bruynzeelRecords,
  bruynzeelReferenceAppliances,
} from "./catalog-bruynzeel.js";
const PROJECT_KEY = "blinckybill-studio-next";
const LEGACY_KEY = "blinckybill-studio-v07";
const WORKTOP_THICKNESS = 0.038;
const itemRecord = (a) => a && bruynzeelById[a.type];
const catalogLabel = (id, fallback = catalog[id]?.[0]) =>
  bruynzeelById[id]?.labels[document.documentElement.lang] ?? t(fallback);
function plinthOptions(a) {
  const rec = itemRecord(a);
  const family =
    rec?.system ?? (rec?.kind === "nicheTower" ? rec.details.assortment : null);
  return bruynzeelLayouts[family]?.plinthOptionsMm ?? null;
}
function assortment(rec) {
  return rec?.system ?? rec?.details?.assortment ?? null;
}
function clearanceDimensions(a) {
  const dims = dimensions(a),
    rec = itemRecord(a);
  return rec?.kind?.startsWith("niche") && rec.overallDepthMm
    ? [dims[0], dims[1], Math.max(dims[2], rec.overallDepthMm / 1000)]
    : dims;
}

function plinthHeight(a) {
  if (a.type === "fitFiller") return a.kick / 1000;
  const options = plinthOptions(a);
  return options ? (a.plinth ?? options[0]) / 1000 : 0.12;
}
const cornerLeg = (a) => cornerLegDepth(dimensions(a)[0], dimensions(a)[2]);
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const t = window.studioT;
let currentView = "persp",
  statusKey = "Klaar om te ontwerpen.",
  statusDetail = "";
const $ = (id) => document.getElementById(id);
const catalog = {
  base15: ["Onderkast 15", 0.15, 0.72, 0.56, "door"],
  pull15: ["Uittrekkast 15", 0.15, 0.72, 0.56, "door"],
  base20: ["Onderkast 20", 0.2, 0.72, 0.56, "door"],
  pull20: ["Uittrekkast 20", 0.2, 0.72, 0.56, "door"],
  base25: ["Onderkast 25", 0.25, 0.72, 0.56, "door"],
  draw30: ["Ladekast 30", 0.3, 0.72, 0.56, "draw"],
  twoDraw30: ["2 laden 30", 0.3, 0.72, 0.56, "draw"],
  fourDraw30: ["4 laden 30", 0.3, 0.72, 0.56, "draw"],
  wallShort30: ["Korte bovenkast 30", 0.3, 0.36, 0.32, "wall"],
  wallHigh30: ["Hoge bovenkast 30", 0.3, 0.9, 0.32, "wall"],
  lift30: ["Klepkast 30", 0.3, 0.36, 0.32, "wallLift"],
  pull30: ["Uittrekkast 30", 0.3, 0.72, 0.56, "door"],
  base40: ["Onderkast 40", 0.4, 0.72, 0.56, "door"],
  twoDraw40: ["2 laden 40", 0.4, 0.72, 0.56, "draw"],
  fourDraw40: ["4 laden 40", 0.4, 0.72, 0.56, "draw"],
  wall40: ["Bovenkast 40", 0.4, 0.72, 0.32, "wall"],
  wallShort40: ["Korte bovenkast 40", 0.4, 0.36, 0.32, "wall"],
  wallHigh40: ["Hoge bovenkast 40", 0.4, 0.9, 0.32, "wall"],
  lift40: ["Klepkast 40", 0.4, 0.36, 0.32, "wallLift"],
  pull40: ["Uittrekkast 40", 0.4, 0.72, 0.56, "door"],
  draw45: ["Ladekast 45", 0.45, 0.72, 0.56, "draw"],
  twoDraw45: ["2 laden 45", 0.45, 0.72, 0.56, "draw"],
  fourDraw45: ["4 laden 45", 0.45, 0.72, 0.56, "draw"],
  wallShort45: ["Korte bovenkast 45", 0.45, 0.36, 0.32, "wall"],
  wallHigh45: ["Hoge bovenkast 45", 0.45, 0.9, 0.32, "wall"],
  lift45: ["Klepkast 45", 0.45, 0.36, 0.32, "wallLift"],
  pull45: ["Uittrekkast 45", 0.45, 0.72, 0.56, "door"],
  base50: ["Onderkast 50", 0.5, 0.72, 0.56, "door"],
  draw50: ["Ladekast 50", 0.5, 0.72, 0.56, "draw"],
  twoDraw50: ["2 laden 50", 0.5, 0.72, 0.56, "draw"],
  fourDraw50: ["4 laden 50", 0.5, 0.72, 0.56, "draw"],
  wall50: ["Bovenkast 50", 0.5, 0.72, 0.32, "wall"],
  wallShort50: ["Korte bovenkast 50", 0.5, 0.36, 0.32, "wall"],
  wallHigh50: ["Hoge bovenkast 50", 0.5, 0.9, 0.32, "wall"],
  lift50: ["Klepkast 50", 0.5, 0.36, 0.32, "wallLift"],
  twoDraw60: ["2 laden 60", 0.6, 0.72, 0.56, "draw"],
  fourDraw60: ["4 laden 60", 0.6, 0.72, 0.56, "draw"],
  wallShort60: ["Korte bovenkast 60", 0.6, 0.36, 0.32, "wall"],
  wallHigh60: ["Hoge bovenkast 60", 0.6, 0.9, 0.32, "wall"],
  lift60: ["Klepkast 60", 0.6, 0.36, 0.32, "wallLift"],
  draw80: ["Ladekast 80", 0.8, 0.72, 0.56, "draw"],
  twoDraw80: ["2 laden 80", 0.8, 0.72, 0.56, "draw"],
  fourDraw80: ["4 laden 80", 0.8, 0.72, 0.56, "draw"],
  wallShort80: ["Korte bovenkast 80", 0.8, 0.36, 0.32, "wall2"],
  wallHigh80: ["Hoge bovenkast 80", 0.8, 0.9, 0.32, "wall2"],
  lift80: ["Klepkast 80", 0.8, 0.36, 0.32, "wallLift"],
  base90: ["Onderkast 90", 0.9, 0.72, 0.56, "door2"],
  twoDraw90: ["2 laden 90", 0.9, 0.72, 0.56, "draw"],
  fourDraw90: ["4 laden 90", 0.9, 0.72, 0.56, "draw"],
  wallShort90: ["Korte bovenkast 90", 0.9, 0.36, 0.32, "wall2"],
  wallHigh90: ["Hoge bovenkast 90", 0.9, 0.9, 0.32, "wall2"],
  lift90: ["Klepkast 90", 0.9, 0.36, 0.32, "wallLift"],
  base100: ["Onderkast 100", 1, 0.72, 0.56, "door2"],
  draw100: ["Ladekast 100", 1, 0.72, 0.56, "draw"],
  twoDraw100: ["2 laden 100", 1, 0.72, 0.56, "draw"],
  fourDraw100: ["4 laden 100", 1, 0.72, 0.56, "draw"],
  wall100: ["Bovenkast 100", 1, 0.72, 0.32, "wall2"],
  wallShort100: ["Korte bovenkast 100", 1, 0.36, 0.32, "wall2"],
  wallHigh100: ["Hoge bovenkast 100", 1, 0.9, 0.32, "wall2"],
  lift100: ["Klepkast 100", 1, 0.36, 0.32, "wallLift"],
  base120: ["Onderkast 120", 1.2, 0.72, 0.56, "door2"],
  draw120: ["Ladekast 120", 1.2, 0.72, 0.56, "draw"],
  twoDraw120: ["2 laden 120", 1.2, 0.72, 0.56, "draw"],
  fourDraw120: ["4 laden 120", 1.2, 0.72, 0.56, "draw"],
  wall120: ["Bovenkast 120", 1.2, 0.72, 0.32, "wall2"],
  wallShort120: ["Korte bovenkast 120", 1.2, 0.36, 0.32, "wall2"],
  wallHigh120: ["Hoge bovenkast 120", 1.2, 0.9, 0.32, "wall2"],
  lift120: ["Klepkast 120", 1.2, 0.36, 0.32, "wallLift"],
  sink45: ["Spoelkast 45", 0.45, 0.72, 0.56, "sink"],
  sink50: ["Spoelkast 50", 0.5, 0.72, 0.56, "sink"],
  sink80: ["Spoelkast 80", 0.8, 0.72, 0.56, "sink"],
  sink90: ["Spoelkast 90", 0.9, 0.72, 0.56, "sink"],
  sink100: ["Spoelkast 100", 1, 0.72, 0.56, "sink"],
  sink120: ["Spoelkast 120", 1.2, 0.72, 0.56, "sink"],
  tall45: ["Hoge voorraadkast 45", 0.45, 2.1, 0.56, "tall"],
  tall50: ["Hoge voorraadkast 50", 0.5, 2.1, 0.56, "tall"],
  tall80: ["Hoge voorraadkast 80", 0.8, 2.1, 0.56, "tall"],
  tall90: ["Hoge voorraadkast 90", 0.9, 2.1, 0.56, "tall"],
  corner100: ["Hoekkast L 100", 1, 0.72, 1, "corner"],
  corner120: ["Hoekkast L 120", 1.2, 0.72, 1.2, "corner"],
  blind90: ["Blinde hoekkast 90", 0.9, 0.72, 0.56, "blind"],
  blind100: ["Blinde hoekkast 100", 1, 0.72, 0.56, "blind"],
  blind120: ["Blinde hoekkast 120", 1.2, 0.72, 0.56, "blind"],
  blind130: ["Blinde hoekkast 130", 1.3, 0.72, 0.56, "blind"],
  fill2: ["Passtuk 2", 0.02, 0.72, 0.56, "filler"],
  fill3: ["Passtuk 3", 0.03, 0.72, 0.56, "filler"],
  fill7: ["Passtuk 7", 0.07, 0.72, 0.56, "filler"],
  fill20: ["Passtuk 20", 0.2, 0.72, 0.56, "filler"],
  fill30: ["Passtuk 30", 0.3, 0.72, 0.56, "filler"],
  wallFill5: ["Boven passtuk 5", 0.05, 0.72, 0.32, "wall"],
  tallFill5: ["Hoog passtuk 5", 0.05, 2.22, 0.022, "side"],
  wallFill10: ["Boven passtuk 10", 0.1, 0.72, 0.32, "wall"],
  tallFill10: ["Hoog passtuk 10", 0.1, 2.22, 0.022, "side"],
  wallFill15: ["Boven passtuk 15", 0.15, 0.72, 0.32, "wall"],
  tallFill15: ["Hoog passtuk 15", 0.15, 2.22, 0.022, "side"],
  islandDeep60: ["Diepe eilandkast 60", 0.6, 0.72, 0.9, "draw"],
  islandDeep80: ["Diepe eilandkast 80", 0.8, 0.72, 0.9, "draw"],
  islandDeep100: ["Diepe eilandkast 100", 1, 0.72, 0.9, "draw"],
  islandDeep120: ["Diepe eilandkast 120", 1.2, 0.72, 0.9, "draw"],
  towerOven: ["Hoge ovenkast", 0.6, 2.1, 0.56, "tall"],
  towerCombi: ["Oven en magnetronkast", 0.6, 2.1, 0.56, "tall"],
  towerFridge: ["Inbouwkoelkast", 0.6, 2.1, 0.56, "tall"],
  hood80: ["Afzuigkap 80", 0.8, 0.65, 0.48, "wallHood"],
  fridge90: ["Amerikaanse koelkast", 0.9, 1.85, 0.72, "fridge"],
  wallShelf: ["Open wandplank", 0.8, 0.038, 0.3, "wallShelf"],
  backPanel: ["Achterwand", 1.2, 0.6, 0.018, "wallBack"],
  plinthOnly: ["Losse plint", 1.2, 0.12, 0.018, "side"],
  base30: ["Onderkast 30", 0.3, 0.72, 0.56, "door"],
  base45: ["Onderkast 45", 0.45, 0.72, 0.56, "door"],
  draw40: ["Ladekast 40", 0.4, 0.72, 0.56, "draw"],
  wall30: ["Bovenkast 30", 0.3, 0.72, 0.32, "wall"],
  wall45: ["Bovenkast 45", 0.45, 0.72, 0.32, "wall"],
  wall90: ["Bovenkast 90", 0.9, 0.72, 0.32, "wall2"],
  wallLift: ["Klepkast 60", 0.6, 0.36, 0.32, "wallLift"],
  hood60: ["Afzuigkap 60", 0.6, 0.65, 0.48, "wallHood"],
  hood90: ["Afzuigkap 90", 0.9, 0.65, 0.48, "wallHood"],
  hoodIntegrated: ["Inbouwafzuigkap 60", 0.6, 0.36, 0.32, "wallHoodIn"],
  hoodIsland: ["Eilandafzuigkap 90", 0.9, 0.75, 0.55, "wallHoodIsland"],
  hob60: ["Kookkast 60", 0.6, 0.72, 0.56, "hob"],
  hob90: ["Kookkast 90", 0.9, 0.72, 0.56, "hob"],
  dish60: ["Vaatwasser 60", 0.6, 0.84, 0.56, "dish"],
  dish45: ["Vaatwasser 45", 0.45, 0.84, 0.56, "dish"],
  fridge60: ["Koelkast 60", 0.6, 1.9, 0.6, "fridge"],
  microwave: ["Magnetronkast 60", 0.6, 0.45, 0.35, "wallMicro"],
  sidePanel: ["Zijpaneel", 0.018, 0.84, 0.6, "side"],
  tallPanel: ["Hoog zijpaneel", 0.018, 2.22, 0.6, "side"],
  worktopOnly: ["Los werkblad", 1.2, 0.038, 0.605, "worktop"],
  base60: ["Onderkast 60", 0.6, 0.72, 0.56, "door"],
  base80: ["Onderkast 80", 0.8, 0.72, 0.56, "door2"],
  draw60: ["Ladekast 60", 0.6, 0.72, 0.56, "draw"],
  draw90: ["Ladekast 90", 0.9, 0.72, 0.56, "draw"],
  sink60: ["Spoelkast 60", 0.6, 0.72, 0.56, "sink"],
  oven60: ["Ovenkast 60", 0.6, 0.72, 0.56, "oven"],
  wall60: ["Bovenkast 60", 0.6, 0.72, 0.32, "wall"],
  wall80: ["Bovenkast 80", 0.8, 0.72, 0.32, "wall2"],
  tall60: ["Hoge kast 60", 0.6, 2.1, 0.56, "tall"],
  island90: ["Eilandkast 90", 0.9, 0.72, 0.56, "draw"],
  corner90: ["Hoekkast L 90", 0.9, 0.72, 0.9, "corner"],
  [TRIMMED_CORNER_TYPE]: [
    "Binnenhoek met passtukken",
    0.9,
    0.72,
    0.9,
    "corner",
  ],
  blind110: ["Blinde hoekkast 110", 1.1, 0.72, 0.56, "blind"],
  fitFiller: ["Passtuk wandrij", 0.05, 0.72, 0.56, "filler"],
  fill5: ["Passtuk 5", 0.05, 0.72, 0.56, "filler"],
  fill10: ["Passtuk 10", 0.1, 0.72, 0.56, "filler"],
  fill15: ["Passtuk 15", 0.15, 0.72, 0.56, "filler"],
};
// These are editable planning presets, not specifications for real products.
Object.assign(
  catalog,
  {
    baseOpen60: ["Open onderkast 60", 0.6, 0.72, 0.56, "openBase"],
    baseDrawerDoor60: [
      "Onderkast lade en deur 60",
      0.6,
      0.72,
      0.56,
      "drawerDoor",
    ],
    wallOpen60: ["Open bovenkast 60", 0.6, 0.72, 0.32, "wallOpen"],
    range60: ["Vrijstaand fornuis 60", 0.6, 0.9, 0.6, "range"],
    range90: ["Vrijstaand fornuis 90", 0.9, 0.9, 0.6, "range"],
    washer60: ["Wasmachine 60", 0.6, 0.85, 0.58, "laundry"],
    dryer60: ["Droger 60", 0.6, 0.85, 0.6, "laundry"],
    underCool60: ["Tafelmodel koelkast 60", 0.6, 0.84, 0.57, "fridge"],
    dispenser60: ["Wijnkoeler 60", 0.6, 0.82, 0.56, "wine"],
    wallOven60: ["Inbouwoven 60 (maatblok)", 0.6, 0.6, 0.55, "wallOven"],
    islandBack120: ["Eiland achterpaneel 120", 1.2, 0.84, 0.022, "side"],
  },
  bruynzeelEntries,
);
const FLOOR_APPLIANCES = ["dish", "fridge", "range", "laundry", "wine"];
const roomWalls = new Map();
let openingSelection = "";
const palette = [
  ["Cashmere", "#d5c9b6"],
  ["Wit", "#f4f2e9"],
  ["Grafiet", "#343a3b"],
  ["Zwart", "#202320"],
  ["Salie", "#849184"],
  ["Zand", "#b9a58b"],
  ["Eiken-look", "#ac845c"],
  ["Blauw", "#455b70"],
];
const tops = {
    oak: "#aa8258",
    black: "#222323",
    marble: "#e9e7df",
    concrete: "#969a99",
  },
  metals = {
    black: "#171918",
    gold: "#b88d42",
    steel: "#b6c0c5",
    knob: "#222222",
  };
let state = { w: 4.8, d: 3.6, items: [], openings: [] },
  selected = null,
  scope = "all",
  finish = { color: palette[0][1], top: "oak", handle: "black" },
  serial = 0;
let renderer, scene, camera, topCamera, controls, room, models, rig;
let softwarePlan = false;
let generated = null,
  detectedPlanes = [],
  lastScan = -Infinity;
let arReticle,
  arQueued = null,
  roomEstimate = null;
const meshes = new Map();
const ray = new T.Raycaster();
const pointer = new T.Vector2();
let outline = null,
  deleted = [],
  xrMode = null,
  xrPanel = null,
  xrCanvas = null,
  xrTexture = null,
  xrButtons = [],
  xrPage = "main",
  placement = null;
const stage = $("stage");
function msg(s, detail = "") {
  statusKey = s;
  statusDetail = detail;
  $("status").textContent = t(s) + t(detail);
  $("actionStatus").textContent =
    s === "Klaar om te ontwerpen." ? "" : t(s) + t(detail);
}
function material(color, metal = 0) {
  return new T.MeshStandardMaterial({
    color,
    roughness: 0.65,
    metalness: metal,
  });
}
function box(parent, w, h, d, x, y, z, color, metal = 0) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), material(color, metal));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
function dispose(o) {
  o.traverse((n) => {
    if (n.geometry) n.geometry.dispose();
    if (n.material) n.material.dispose();
  });
}
function clearGroup(g) {
  for (const c of [...g.children]) {
    g.remove(c);
    dispose(c);
  }
}
function init() {
  const surface = document.createElement("canvas");
  const opts = { antialias: true, alpha: true, preserveDrawingBuffer: true };
  const context = surface.getContext("webgl2", opts);
  if (context) {
    try {
      renderer = new T.WebGLRenderer({ canvas: surface, context, ...opts });
    } catch (error) {
      console.warn("Switching to the drawing canvas:", error.message);
    }
  }
  if (!renderer) {
    softwarePlan = true;
    renderer = createPlanRenderer(planData);
    currentView = "top";
    ["persp", "front"].forEach((id) => ($(id).disabled = true));
    $("planFallbackNotice").hidden = false;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.xr.enabled = true;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  stage.prepend(renderer.domElement);
  scene = new T.Scene();
  scene.background = new T.Color("#dedbd4");
  scene.add(new T.HemisphereLight("#fff8e9", "#777c84", 2.2));
  const light = new T.DirectionalLight("#fff5df", 2.5);
  light.position.set(3, 5, 4);
  scene.add(light);
  room = new T.Group();
  models = new T.Group();
  scene.add(room, models);
  generated = new T.Group();
  models.add(generated);
  rig = new T.Group();
  scene.add(rig);
  camera = new T.PerspectiveCamera(48, 1, 0.04, 70);
  rig.add(camera);
  topCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 60);
  topCamera.position.set(0, 20, 0);
  topCamera.up.set(0, 0, -1);
  topCamera.lookAt(0, 0, 0);
  topCamera.updateMatrixWorld(true);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2 - 0.025;
  controls.minDistance = 1;
  controls.maxDistance = 20;
  resize();
  new ResizeObserver(resize).observe(stage);
  arReticle = new T.Mesh(
    new T.RingGeometry(0.105, 0.13, 32),
    new T.MeshBasicMaterial({
      color: 0x72ffa0,
      side: T.DoubleSide,
      depthTest: false,
    }),
  );
  arReticle.rotation.x = -Math.PI / 2;
  arReticle.visible = false;
  scene.add(arReticle);
  if (!softwarePlan) setupXR();
  setupPointerDrag();
  renderer.setAnimationLoop((time, frame) => {
    if (!renderer.xr.isPresenting && currentView !== "top") controls.update();
    if (renderer.xr.isPresenting) {
      if (xrMode === "immersive-ar" && frame) updateRoomAR(frame, time);
      if (xrPanel && xrPanel.userData.needsPlace) {
        positionPanel();
        xrPanel.userData.needsPlace = false;
      }
      updateDirectXR(frame);
      updateXRDrag();
    }
    toggleRoomWalls();
    renderer.render(scene, displayCamera());
  });
}
function displayCamera() {
  return !renderer.xr.isPresenting && currentView === "top"
    ? topCamera
    : camera;
}
function fitTopView() {
  const aspect = stage.clientWidth / stage.clientHeight;
  if (!Number.isFinite(aspect) || aspect <= 0) return;
  const halfD = Math.max(state.d / 2 + 0.24, (state.w / 2 + 0.24) / aspect);
  const halfW = halfD * aspect;
  topCamera.left = -halfW;
  topCamera.right = halfW;
  topCamera.top = halfD;
  topCamera.bottom = -halfD;
  topCamera.updateProjectionMatrix();
  renderer.mark?.();
}
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  fitTopView();
}
function view(mode) {
  if (softwarePlan) mode = "top";
  const extent = Math.max(state.w, state.d);
  currentView = mode;
  if (mode === "top") {
    fitTopView();
  } else if (mode === "front") {
    camera.position.set(0, 1.6, extent * 1.1);
    controls.target.set(0, 1.1, -state.d / 2);
  } else {
    camera.position.set(extent * 0.95, extent * 0.75, extent * 0.95);
    controls.target.set(0, 0.8, -state.d * 0.18);
  }
  controls.enabled = mode !== "top" && !renderer.xr.isPresenting;
  if (mode !== "top") controls.update();
  updateViewLabel();
  renderer.mark?.();
}
function planData() {
  const lines = state.openings.map((o) => {
    const side = o.wall === "left" || o.wall === "right";
    const length = side ? state.d : state.w;
    const x = o.offset - length / 2;
    const wall =
      ((o.wall === "left" || o.wall === "back" ? -1 : 1) *
        (side ? state.w : state.d)) /
      2;
    return {
      type: o.type,
      points: side
        ? [wall, x, wall, x + o.width]
        : [x, wall, x + o.width, wall],
    };
  });
  return {
    state,
    selected,
    lines,
    footprints,
    camera: topCamera,
    above: isUpper,
    label: (a) => catalogLabel(a.type).replace(/\s+\d+$/, ""),
  };
}
function updateViewLabel() {
  $("viewLabel").textContent = t(
    currentView === "top"
      ? "2D · bovenaanzicht"
      : currentView === "front"
        ? "3D · vooraanzicht"
        : "3D · perspectief",
  );
}
function roomBuild() {
  fitTopView();
  clearGroup(room);
  box(room, state.w, 0.08, state.d, 0, -0.045, 0, "#bba992");
  roomWalls.clear();
  const wallThickness = 0.09;
  for (const name of WALLS) {
    const group = new T.Group();
    const markers = new T.Group();
    const side = name === "left" || name === "right";
    const sign = name === "left" || name === "back" ? -1 : 1;
    const length = wallLength(state, name);
    const inner = (sign * (side ? state.w : state.d)) / 2;
    const axis = inner + (sign * wallThickness) / 2;
    const color = side ? "#e6e2d9" : "#f1ede4";
    const segment = (
      parent,
      offset,
      width,
      sill,
      height,
      thickness,
      color,
      at = axis,
    ) => {
      const u = -length / 2 + offset + width / 2,
        y = sill + height / 2;
      return side
        ? box(parent, thickness, height, width, at, y, u, color)
        : box(parent, width, height, thickness, u, y, at, color);
    };
    for (const tile of wallTiles(state, name, state.openings))
      segment(
        group,
        tile.offset,
        tile.width,
        tile.sill,
        tile.height,
        wallThickness,
        color,
      );
    segment(markers, 0, length, 0.001, 0.005, 0.012, "#ae9a7a", inner);
    for (const o of state.openings.filter((o) => o.wall === name)) {
      const frame = Math.min(0.025, o.width / 4, o.height / 4);
      const c = o.type === "door" ? "#9c7354" : "#60929d";
      for (const x of [o.offset, o.offset + o.width - frame])
        segment(group, x, frame, o.sill, o.height, 0.045, c, inner);
      segment(
        group,
        o.offset,
        o.width,
        o.sill + o.height - frame,
        frame,
        0.045,
        c,
        inner,
      );
      segment(markers, o.offset, o.width, 0.004, 0.014, 0.025, c, inner);
      if (o.type === "window") {
        segment(group, o.offset, o.width, o.sill, frame, 0.045, c, inner);
        const glass = segment(
          group,
          o.offset + frame,
          o.width - 2 * frame,
          o.sill + frame,
          o.height - 2 * frame,
          0.01,
          "#98c9d6",
          inner,
        );
        glass.material.transparent = true;
        glass.material.opacity = 0.3;
        glass.material.depthWrite = false;
      }
    }
    room.add(group, markers);
    roomWalls.set(name, group);
  }
  toggleRoomWalls();
  const pts = [];
  for (let x = -state.w / 2; x <= state.w / 2 + 0.001; x += 0.1)
    pts.push(
      new T.Vector3(x, 0.003, -state.d / 2),
      new T.Vector3(x, 0.003, state.d / 2),
    );
  for (let z = -state.d / 2; z <= state.d / 2 + 0.001; z += 0.1)
    pts.push(
      new T.Vector3(-state.w / 2, 0.003, z),
      new T.Vector3(state.w / 2, 0.003, z),
    );
  room.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({
        color: 0xb2a28f,
        transparent: true,
        opacity: 0.19,
      }),
    ),
  );
}
const cameraPosition = new T.Vector3();
function toggleRoomWalls() {
  if (!room.visible || !camera || roomWalls.size !== 4) return;
  const inXR = renderer.xr.isPresenting;
  (inXR ? renderer.xr.getCamera() : camera).getWorldPosition(cameraPosition);
  const { x, z } = cameraPosition;
  const active = inXR || currentView !== "top";
  roomWalls.get("left").visible = active && (inXR || x >= -0.01);
  roomWalls.get("right").visible = active && (inXR || x < -0.01);
  roomWalls.get("back").visible = active && (inXR || z >= -0.01);
  roomWalls.get("front").visible = active && (inXR || z < -0.01);
}
function handle(g, x, y, z, w, style, vertical = false) {
  if (style === "none") return;
  const c = metals[style];
  if (style === "knob") {
    box(g, 0.027, 0.027, 0.03, x, y, z + 0.014, c, 0.6);
    return;
  }
  const length = Math.min(0.18, w * 0.48);
  if (vertical) {
    box(g, 0.013, length, 0.018, x, y, z + 0.025, c, 0.65);
    for (const n of [-1, 1])
      box(g, 0.013, 0.013, 0.024, x, y + n * length * 0.38, z + 0.012, c, 0.65);
  } else {
    box(g, length, 0.013, 0.018, x, y, z + 0.025, c, 0.65);
    for (const n of [-1, 1])
      box(g, 0.013, 0.013, 0.024, x + n * length * 0.38, y, z + 0.012, c, 0.65);
  }
}
function supportsHinge(a) {
  return (
    !!a &&
    ["door", "drawerDoor", "sink", "wall", "tall", "blind"].includes(
      catalog[a.type]?.[4],
    )
  );
}
function hingeSide(a) {
  return a?.hinge === "right" ? "right" : "left";
}
function setHinge(side) {
  const a = selectedItem();
  if (!supportsHinge(a) || !["left", "right"].includes(side)) return;
  a.hinge = side;
  scope = "one";
  msg("Scharnierzijde aangepast.");
  rebuild();
}
function mount(a) {
  const k = catalog[a.type][4];
  return (
    a.mount ??
    (k === "wallOven"
      ? 1.08
      : k.startsWith("wallHood")
        ? 1.55
        : k === "worktop"
          ? 0.84
          : k.startsWith("wall")
            ? 1.45
            : 0)
  );
}
function isUpper(a) {
  return catalog[a.type][4].startsWith("wall");
}
function mountable(a) {
  return isUpper(a) || catalog[a.type][4] === "worktop";
}
function setMount(v) {
  const a = selectedItem();
  if (
    !a ||
    !mountable(a) ||
    !Number.isFinite(v) ||
    v < 0 ||
    v + dimensions(a)[1] > 3.5
  )
    return;
  const next = { ...a, mount: Math.round(v * 1000) / 1000 };
  if (collide(next)) {
    msg("Kasten overlappen; wijziging geweigerd.");
    return;
  }
  Object.assign(a, next);
  msg("Montagehoogte aangepast.");
  rebuild();
}
function alignedAbove(a, b) {
  return { ...a, ...backAligned(a, b, dimensions(a), dimensions(b)) };
}
function alignUpper() {
  const a = selectedItem();
  if (!a || !isUpper(a)) return;
  const bases = state.items
    .filter(
      (b) =>
        !isUpper(b) &&
        !["tall", "side", "worktop", "filler", ...FLOOR_APPLIANCES].includes(
          catalog[b.type][4],
        ),
    )
    .sort(
      (b, c) =>
        Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(a.x - c.x, a.z - c.z),
    );
  for (const b of bases) {
    const q = alignedAbove(a, b);
    if (!inside(q) || collide(q)) continue;
    Object.assign(a, q);
    msg("Positie aangepast.");
    rebuild();
    return;
  }
  msg("Geen passende onderkast.");
}
function inside(a, bounds = state) {
  const [w, d] = extent(a);
  return (
    w <= bounds.w + 1e-8 &&
    d <= bounds.d + 1e-8 &&
    Math.abs(a.x) <= bounds.w / 2 - w / 2 + 0.00001 &&
    Math.abs(a.z) <= bounds.d / 2 - d / 2 + 0.00001
  );
}
function dimensions(a) {
  return a.size ?? catalog[a.type].slice(1, 4);
}
function limits(a) {
  if (itemRecord(a)) return catalog[a.type].slice(1, 4).map((n) => [n, n]);
  const k = catalog[a.type][4];
  // Adjustable ranges for generic preview objects, not supplier specifications.
  if (a.type === "fitFiller")
    return [
      [0.001, 0.6],
      [0.25, 1.5],
      [0.15, 1.2],
    ];
  if (a.type === "islandBack120")
    return [
      [0.15, 4],
      [0.1, 2.8],
      [0.01, 0.1],
    ];
  if (a.type === "plinthOnly")
    return [
      [0.15, 4],
      [0.05, 0.25],
      [0.01, 0.05],
    ];
  if (a.type.startsWith("tallFill"))
    return [
      [0.01, 0.6],
      [0.8, 2.8],
      [0.01, 0.1],
    ];
  if (FLOOR_APPLIANCES.includes(k))
    return [
      [0.4, 1.4],
      [0.7, 2.4],
      [0.4, 1.2],
    ];
  return k === "wallShelf"
    ? [
        [0.15, 2.5],
        [0.018, 0.15],
        [0.1, 0.6],
      ]
    : k === "wallBack"
      ? [
          [0.15, 4],
          [0.1, 1.5],
          [0.01, 0.1],
        ]
      : a.type.startsWith("wallFill")
        ? [
            [0.01, 0.6],
            [0.1, 1.5],
            [0.02, 0.6],
          ]
        : k === "side"
          ? [
              [0.01, 0.1],
              [0.1, 2.8],
              [0.15, 1.2],
            ]
          : k === "worktop"
            ? [
                [0.15, 4],
                [0.012, 0.12],
                [0.15, 1.5],
              ]
            : k === "corner"
              ? [
                  [0.65, 2.5],
                  [0.25, 1.5],
                  [0.65, 2.5],
                ]
              : k === "blind"
                ? [
                    [0.6, 2.5],
                    [0.25, 1.5],
                    [0.15, 1.2],
                  ]
                : k === "oven"
                  ? [
                      [0.55, 0.9],
                      [0.65, 1.5],
                      [0.45, 1.2],
                    ]
                  : k === "tall"
                    ? [
                        [0.15, 2.5],
                        [0.8, 2.8],
                        [0.15, 1.2],
                      ]
                    : k === "filler"
                      ? [
                          [0.01, 0.6],
                          [0.1, 2.8],
                          [0.02, 1.2],
                        ]
                      : [
                          [0.15, 2.5],
                          [0.25, 1.5],
                          [0.15, 1.2],
                        ];
}
function validDimensions(a, sz) {
  return (
    Array.isArray(sz) &&
    sz.length === 3 &&
    sz.every(
      (v, i) =>
        Number.isFinite(v) &&
        v >= limits(a)[i][0] - 0.00001 &&
        v <= limits(a)[i][1] + 0.00001,
    )
  );
}
function sizeText(a) {
  return (
    dimensions(a)
      .map((v) => Math.round(v * 1000) / 10)
      .join(" × ") + " cm"
  );
}
function itemLabel(a) {
  return catalogLabel(a.type).replace(/\s+\d+$/, "") + " · " + sizeText(a);
}
function setSize(sz) {
  const a = selectedItem();
  if (!a) return;
  if (itemRecord(a)) {
    msg("Catalogusmaten zijn vast.");
    return;
  }
  sz = sz.map((v) => Math.round(v * 1000) / 1000);
  if (!validDimensions(a, sz)) {
    msg("Ongeldige kastmaat.");
    updateUI();
    drawXR();
    return;
  }
  const next = { ...a, size: sz };
  if (!validCornerTrim(next, sz)) {
    msg("Passtukken passen niet bij deze hoekmaat.");
    updateUI();
    return;
  }
  if (!validFixtures(next, sz, catalog[next.type][4])) {
    msg("Het element past niet op deze maat.");
    updateUI();
    return;
  }
  if (!inside(next) || collide(next)) {
    msg("Kasten overlappen; wijziging geweigerd.");
    updateUI();
    drawXR();
    return;
  }
  Object.assign(a, next);
  msg("Kastmaten aangepast.");
  rebuild();
}
function stepSize(i, n) {
  const a = selectedItem();
  if (!a) return;
  const sz = [...dimensions(a)];
  sz[i] += n / 100;
  setSize(sz);
}
function cabinet(a) {
  const [w, height, d] = dimensions(a),
    appliancePlinth = applianceToeKick(a) ? plinthHeight(a) : 0,
    h = height - appliancePlinth,
    kind = catalog[a.type][4];
  const wall = kind.startsWith("wall"),
    tall = kind === "tall",
    y =
      wall || kind === "worktop"
        ? mount(a)
        : [...FLOOR_APPLIANCES, "side"].includes(kind)
          ? appliancePlinth
          : plinthHeight(a);
  const g = new T.Group();
  g.userData.id = a.id;
  g.position.set(a.x, y, a.z);
  g.rotation.y = (a.r * Math.PI) / 2;
  if (
    kind === "wallShelf" ||
    kind === "wallBack" ||
    a.type.startsWith("wallFill")
  ) {
    box(g, w, h, d, 0, h / 2, 0, a.color);
    return g;
  }
  if (kind === "nicheBase" || kind === "nicheTower") {
    drawNicheCabinet(g, a, [w, h, d]);
    return g;
  }
  if (kind === "worktop") {
    const hole = fixtureCutout(a, [w, h, d], kind);
    if (hole) {
      const mm = (n) => Math.round(n * 1000);
      for (const tile of tiles(
        [{ x0: mm(-w / 2), x1: mm(w / 2), z0: mm(-d / 2), z1: mm(d / 2) }],
        [
          {
            x0: mm(hole.x - hole.w / 2),
            x1: mm(hole.x + hole.w / 2),
            z0: mm(hole.z - hole.d / 2),
            z1: mm(hole.z + hole.d / 2),
          },
        ],
      ))
        box(
          g,
          (tile.x1 - tile.x0) / 1000,
          h,
          (tile.z1 - tile.z0) / 1000,
          (tile.x1 + tile.x0) / 2000,
          h / 2,
          (tile.z1 + tile.z0) / 2000,
          tops[a.top],
        );
    } else box(g, w, h, d, 0, h / 2, 0, tops[a.top]);
    addFixtureMeshes(g, a, [w, h, d], kind, h);
    return g;
  }
  if (kind === "side") {
    box(g, w, h, d, 0, h / 2, 0, a.color);
    return g;
  }
  if (["range", "laundry", "wine", "wallOven"].includes(kind)) {
    const dark = "#252b30";
    box(g, w - 0.006, h, d, 0, h / 2, 0, "#858e92", 0.38);
    box(g, w - 0.019, h * 0.78, 0.018, 0, h * 0.46, d / 2 + 0.006, dark, 0.24);
    if (kind === "laundry") {
      const drum = new T.Mesh(
        new T.CylinderGeometry(
          Math.min(w, h) * 0.31,
          Math.min(w, h) * 0.31,
          0.026,
          40,
        ),
        material("#b6c0c5", 0.65),
      );
      drum.rotation.x = Math.PI / 2;
      drum.position.set(0, h * 0.48, d / 2 + 0.022);
      g.add(drum);
      const glass = new T.Mesh(
        new T.CylinderGeometry(
          Math.min(w, h) * 0.26,
          Math.min(w, h) * 0.26,
          0.012,
          40,
        ),
        material("#35424a", 0.35),
      );
      glass.rotation.x = Math.PI / 2;
      glass.position.set(0, h * 0.48, d / 2 + 0.038);
      g.add(glass);
    } else if (kind === "wine") {
      for (let i = 1; i <= 5; i++)
        box(
          g,
          w * 0.75,
          0.009,
          0.009,
          0,
          h * 0.15 + i * h * 0.11,
          d / 2 + 0.019,
          "#736159",
        );
    } else {
      box(
        g,
        w * 0.82,
        h * 0.38,
        0.015,
        0,
        h * 0.48,
        d / 2 + 0.021,
        "#15191d",
        0.35,
      );
      box(
        g,
        w * 0.72,
        0.018,
        0.025,
        0,
        h * 0.73,
        d / 2 + 0.026,
        "#a5a9a9",
        0.62,
      );
      if (kind === "range") {
        box(g, w - 0.008, 0.01, d - 0.008, 0, h - 0.006, 0, "#151519", 0.3);
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            const ring = new T.Mesh(
              new T.RingGeometry(
                Math.min(w, d) * 0.108,
                Math.min(w, d) * 0.116,
                32,
              ),
              new T.MeshBasicMaterial({ color: 0x929292, side: T.DoubleSide }),
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(x * w * 0.23, h + 0.001, z * d * 0.23);
            g.add(ring);
          }
      }
    }
    const indicator = kind === "wine" ? "#bca472" : "#7896a3";
    box(
      g,
      w * 0.19,
      0.017,
      0.007,
      w * 0.24,
      h * 0.905,
      d / 2 + 0.012,
      indicator,
      0.2,
    );
    return g;
  }
  if (kind === "fridge" || kind === "dish") {
    box(g, w - 0.005, h, d, 0, h / 2, 0, "#a9afb2", 0.35);
    box(g, w - 0.012, h - 0.012, 0.022, 0, h / 2, d / 2 + 0.011, a.color);
    if (kind === "fridge") {
      box(g, w - 0.012, 0.005, 0.025, 0, h * 0.3, d / 2 + 0.013, "#222222");
      handle(g, w * 0.35, h * 0.65, d / 2 + 0.022, w, a.handle, true);
    } else {
      box(g, w - 0.04, 0.035, 0.025, 0, h - 0.06, d / 2 + 0.015, "#242424");
      handle(g, 0, h - 0.12, d / 2 + 0.022, w, a.handle);
    }
    return g;
  }
  if (kind.startsWith("wallHood")) {
    const canopy = kind === "wallHoodIn" ? h : Math.min(0.1, h * 0.25);
    box(g, w, canopy, d, 0, canopy / 2, 0, "#aeb4b6", 0.55);
    if (h > canopy) {
      box(
        g,
        w * 0.42,
        h - canopy,
        d * 0.55,
        0,
        (h + canopy) / 2,
        -d * 0.13,
        "#aeb4b6",
        0.55,
      );
    }
    box(g, w * 0.8, 0.008, d * 0.8, 0, 0.005, 0, "#414544");
    return g;
  }
  if (kind === "wallMicro") {
    box(g, w, h, d, 0, h / 2, 0, "#26292b");
    box(
      g,
      w * 0.72,
      h * 0.76,
      0.025,
      -w * 0.06,
      h / 2,
      d / 2 + 0.012,
      "#171b20",
      0.3,
    );
    box(g, w * 0.12, h * 0.76, 0.025, w * 0.4, h / 2, d / 2 + 0.012, "#a5a9aa");
    return g;
  }
  if (kind === "filler") {
    const thickness = 0.022; // Only a visual front in this preview, not a cut dimension.
    box(
      g,
      w,
      h,
      thickness,
      0,
      h / 2,
      d / 2 - (a.type === "fitFiller" ? thickness / 2 : 0),
      a.color,
    );
    return g;
  }
  if (kind === "corner") {
    const leg = cornerLeg(a);
    for (const [x, z, width, depth] of footprintParts(w, d, kind, leg))
      box(g, width, h, depth, x, h / 2, z, "#ded9ce");
    const trim = cornerTrim(a, [w, h, d]);
    if (trim) {
      const faces = cornerTrimFaces(trim, [w, h, d]);
      for (const [part, p] of Object.entries(faces)) {
        const door = part.startsWith("door");
        const plate = box(
          g,
          p.w,
          door ? h - 0.008 : h,
          p.d,
          p.x,
          h / 2,
          p.z,
          a.color,
        );
        plate.userData.cornerPart = part;
        if (door) {
          const hinge = new T.Group();
          hinge.position.set(p.x, h * 0.75, p.z);
          hinge.rotation.y = (p.turn * Math.PI) / 2;
          g.add(hinge);
          handle(hinge, 0, 0, 0.011, p.span, a.handle);
        }
      }
      return g;
    }
    if (w - leg <= 0.006 || d - leg <= 0.006) return g;
    box(
      g,
      w - leg - 0.006,
      h - 0.008,
      0.022,
      leg / 2,
      h / 2,
      leg - d / 2 + 0.011,
      a.color,
    );
    box(
      g,
      0.022,
      h - 0.008,
      d - leg - 0.006,
      leg - w / 2 + 0.011,
      h / 2,
      leg / 2,
      a.color,
    );
    handle(g, leg / 2, h * 0.75, leg - d / 2 + 0.022, w - leg, a.handle);
    const q = new T.Group();
    q.position.set(leg - w / 2 + 0.011, h * 0.75, leg / 2);
    q.rotation.y = Math.PI / 2;
    g.add(q);
    handle(q, 0, 0, 0.011, d - leg, a.handle);
    return g;
  }
  if (kind === "openBase" || kind === "wallOpen") {
    // Preview only: model the open shell, not undocumented board thickness/holes.
    const board = Math.min(0.018, w / 8, h / 8, d / 8);
    box(g, board, h, d, -(w - board) / 2, h / 2, 0, a.color);
    box(g, board, h, d, (w - board) / 2, h / 2, 0, a.color);
    box(g, w - 2 * board, board, d, 0, board / 2, 0, a.color);
    if (!a.fixtures?.primary)
      box(g, w - 2 * board, board, d, 0, h - board / 2, 0, a.color);
    box(
      g,
      w - 2 * board,
      h - 2 * board,
      board,
      0,
      h / 2,
      -(d - board) / 2,
      "#ded9ce",
    );
    addFixtureMeshes(g, a, [w, h, d], kind, h + WORKTOP_THICKNESS);
    return g;
  }
  if (a.fixtures?.primary) {
    // Leave the cabinet top open so the bowl/cutout is visually accessible.
    const board = Math.min(0.018, w / 8, h / 8, d / 8);
    box(g, board, h, d, -(w - board) / 2, h / 2, 0, "#ded9ce");
    box(g, board, h, d, (w - board) / 2, h / 2, 0, "#ded9ce");
    box(g, w - 2 * board, board, d, 0, board / 2, 0, "#ded9ce");
    box(
      g,
      w - 2 * board,
      h - 2 * board,
      board,
      0,
      h / 2,
      -(d - board) / 2,
      "#ded9ce",
    );
  } else box(g, w - 0.007, h, d, 0, h / 2, 0, "#ded9ce");
  const frontZ = d / 2 + 0.011;
  function panel(
    pw,
    ph,
    x,
    py,
    style = a.handle,
    vertical = false,
    side = hingeSide(a),
  ) {
    box(g, pw, ph, 0.022, x, py, frontZ, a.color);
    handle(
      g,
      vertical ? x + pw * 0.35 * (side === "left" ? 1 : -1) : x,
      vertical ? py : py + ph * 0.28,
      frontZ + 0.011,
      pw,
      style,
      vertical,
    );
  }
  if (kind === "blind") {
    const sign = hingeSide(a) === "left" ? 1 : -1;
    panel(0.55, h - 0.008, sign * (w / 2 - 0.275), h / 2, a.handle, true);
    box(
      g,
      w - 0.55 - 0.01,
      h - 0.008,
      0.022,
      -sign * 0.275,
      h / 2,
      frontZ,
      a.color,
    );
  } else if (kind === "drawerDoor") {
    // Verified drawer/door counts, illustrative partition (not vendor dimensions).
    const drawerH = h * 0.2,
      doorH = h - drawerH;
    panel(w - 0.012, doorH - 0.007, 0, doorH / 2, a.handle, true);
    panel(w - 0.012, drawerH - 0.007, 0, doorH + drawerH / 2);
  } else if (kind === "draw" || kind === "hob") {
    const count = a.type.startsWith("twoDraw")
      ? 2
      : a.type.startsWith("fourDraw")
        ? 4
        : 3;
    for (let i = 0; i < count; i++)
      panel(w - 0.012, h / count - 0.007, 0, (h * (i + 0.5)) / count);
  } else if (kind === "door2" || kind === "wall2") {
    for (let i of [-1, 1])
      panel(
        w / 2 - 0.009,
        h - 0.008,
        (i * w) / 4,
        h / 2,
        a.handle,
        true,
        i === -1 ? "left" : "right",
      );
  } else if (kind === "oven") {
    box(g, w - 0.022, 0.48, 0.024, 0, 0.37, frontZ, "#222527", 0.3);
    box(g, w * 0.82, 0.29, 0.006, 0, 0.34, frontZ + 0.016, "#41494b", 0.4);
    box(g, w * 0.7, 0.02, 0.025, 0, 0.54, frontZ + 0.03, "#999999", 0.6);
    panel(w - 0.014, 0.12, 0, 0.065);
  } else if (tall) {
    if (a.type === "towerOven" || a.type === "towerCombi") {
      const bottom = h * 0.4,
        ovenH = Math.min(0.6, h * 0.35),
        microH = a.type === "towerCombi" ? Math.min(0.38, h * 0.2) : 0;
      panel(w - 0.013, bottom - 0.008, 0, bottom / 2, a.handle, true);
      box(
        g,
        w - 0.02,
        ovenH - 0.006,
        0.025,
        0,
        bottom + ovenH / 2,
        frontZ,
        "#242729",
        0.3,
      );
      box(
        g,
        w * 0.75,
        ovenH * 0.58,
        0.008,
        0,
        bottom + ovenH * 0.48,
        frontZ + 0.016,
        "#41494b",
      );
      if (microH)
        box(
          g,
          w - 0.02,
          microH - 0.006,
          0.025,
          0,
          bottom + ovenH + microH / 2,
          frontZ,
          "#242729",
        );
      const rem = h - bottom - ovenH - microH;
      if (rem > 0.01)
        panel(w - 0.013, rem - 0.008, 0, h - rem / 2, a.handle, true);
    } else {
      panel(w - 0.013, 0.7, 0, 0.35, a.handle, true);
      panel(w - 0.013, h - 0.71, 0, 0.71 + (h - 0.71) / 2, a.handle, true);
    }
  } else panel(w - 0.012, h - 0.008, 0, h / 2, a.handle, true);
  if (!wall) {
    if (!tall) {
      if (kind === "hob") {
        box(g, w * 0.9, 0.008, d * 0.76, 0, h + 0.042, 0.01, "#16191b", 0.25);
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            const ring = new T.Mesh(
              new T.RingGeometry(
                Math.min(w, d) * 0.11,
                Math.min(w, d) * 0.115,
                40,
              ),
              new T.MeshBasicMaterial({ color: 0x777777, side: T.DoubleSide }),
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(x * w * 0.22, h + 0.047, z * d * 0.18);
            g.add(ring);
          }
      }
      if (kind === "sink") {
        const sw = w * 0.54,
          sd = d * 0.46;
        box(
          g,
          w * 0.67,
          0.009,
          (d * 0.62 - sd) / 2,
          0,
          h + 0.04,
          0.02 + (d * 0.62 + sd) / 4,
          "#a4a8a9",
          0.65,
        );
        box(
          g,
          w * 0.67,
          0.009,
          (d * 0.62 - sd) / 2,
          0,
          h + 0.04,
          0.02 - (d * 0.62 + sd) / 4,
          "#a4a8a9",
          0.65,
        );
        for (const n of [-1, 1])
          box(
            g,
            (w * 0.67 - sw) / 2,
            0.009,
            sd,
            (n * (w * 0.67 + sw)) / 4,
            h + 0.04,
            0.02,
            "#a4a8a9",
            0.65,
          );
        box(g, sw, 0.008, sd, 0, h - 0.1, 0.02, "#454e52", 0.45);
        box(g, 0.025, 0.17, 0.025, 0.12, h + 0.12, -0.15, "#a4a8a9", 0.8);
        box(g, 0.025, 0.025, 0.11, 0.12, h + 0.195, -0.105, "#a4a8a9", 0.8);
      }
    }
  }
  addFixtureMeshes(g, a, [w, h, d], kind, h + WORKTOP_THICKNESS);
  return g;
}
function drawNicheCabinet(g, a, [w, h, d]) {
  const extraDepth = clearanceDimensions(a)[2] - d;
  const rec = itemRecord(a);
  const apertures = nichePreviewParts(a, rec);
  // A center-aligned schematic: vertical positions and niche sizes come from the project.
  // The manufacturer's exact shelf/bracket configuration is not modeled here.
  const front = (d + extraDepth) / 2;
  const outer = [{ x0: -w * 500, x1: w * 500, z0: 0, z1: h * 1000 }];
  const holes = apertures.map((k) => ({
    x0: -k.width / 2,
    x1: k.width / 2,
    z0: k.bottom,
    z1: k.bottom + k.height,
  }));
  for (const tile of tiles(outer, holes)) {
    const width = (tile.x1 - tile.x0) / 1000,
      height = (tile.z1 - tile.z0) / 1000;
    const x = (tile.x0 + tile.x1) / 2000,
      y = (tile.z0 + tile.z1) / 2000;
    box(g, width, height, d, x, y, -extraDepth / 2, "#d8d1c5");
    box(
      g,
      width,
      height,
      Math.max(extraDepth, 0.006),
      x,
      y,
      front - Math.max(extraDepth, 0.006) / 2,
      a.color,
    );
  }
  for (const k of apertures) {
    const inset = Math.min(0.01, k.depth / 2000),
      w = k.width / 1000,
      y = (k.bottom + k.height / 2) / 1000;
    box(
      g,
      w,
      k.height / 1000,
      inset,
      0,
      y,
      front - k.depth / 1000 + inset / 2,
      "#454543",
    );
    box(
      g,
      w,
      0.006,
      k.depth / 1000,
      0,
      k.bottom / 1000 + 0.003,
      front - k.depth / 2000,
      "#77736d",
    );
  }
}
function addFixtureMeshes(g, a, dims, kind, top) {
  for (const p of fixtureParts(a, dims, kind))
    box(g, p.w, p.h, p.d, p.x, top + p.y, p.z, p.color, p.metal ?? 0);
}
function refreshSurfaces() {
  renderer.mark?.();
  if (!generated) return;
  clearGroup(generated);
  buildSurfaces(
    state.items,
    dimensions,
    catalog,
    tops,
    (w, h, d, x, y, z, color) => {
      const m = box(generated, w, h, d, x, y, z, color);
      m.raycast = () => {};
    },
    {
      plinthHeight,
      cornerLeg,
      plinthDepth: (a) => clearanceDimensions(a)[2],
      worktopMount: mount,
      worktopThickness: WORKTOP_THICKNESS,
    },
  );
}
function rebuild() {
  if (outline) {
    scene.remove(outline);
    dispose(outline);
    outline = null;
  }
  clearGroup(models);
  generated = new T.Group();
  models.add(generated);
  meshes.clear();
  for (const a of state.items) {
    const m = cabinet(a);
    models.add(m);
    meshes.set(a.id, m);
  }
  refreshSurfaces();
  scene.updateMatrixWorld(true);
  if (meshes.has(selected)) {
    outline = new T.BoxHelper(meshes.get(selected), 0xc69843);
    scene.add(outline);
    outline.visible = true;
  }
  updateUI();
  drawXR();
}
function extent(a) {
  return rotatedExtent(a, clearanceDimensions(a));
}
function clamp(a) {
  const [w, d] = extent(a);
  if (w > state.w + 1e-8 || d > state.d + 1e-8) return false;
  a.x = Math.max(-state.w / 2 + w / 2, Math.min(state.w / 2 - w / 2, a.x));
  a.z = Math.max(-state.d / 2 + d / 2, Math.min(state.d / 2 - d / 2, a.z));
  return inside(a);
}
function footprints(a) {
  return itemFootprints(
    a,
    clearanceDimensions(a),
    catalog[a.type][4],
    cornerLeg(a),
  );
}
function verticalRange(a) {
  const k = catalog[a.type][4],
    h = dimensions(a)[1];
  if (mountable(a)) return [mount(a), mount(a) + h];
  if ([...FLOOR_APPLIANCES, "side"].includes(k)) return [0, h];
  return [
    0,
    plinthHeight(a) +
      h +
      (k === "tall" ||
      k === "nicheTower" ||
      (k === "filler" && a.type !== "fitFiller")
        ? 0
        : WORKTOP_THICKNESS),
  ];
}
function sameLevel(a, b) {
  return verticalOverlap(verticalRange(a), verticalRange(b));
}
function collide(a) {
  const range = verticalRange(a),
    footprint = footprints(a);
  if (
    state.openings.some((o) => {
      const b = openingBlocker(state, o);
      return (
        verticalOverlap(range, b.vertical) &&
        footprintsOverlap(footprint, [b.footprint])
      );
    })
  )
    return true;
  return state.items.some(
    (b) =>
      a.id !== b.id &&
      verticalOverlap(range, verticalRange(b)) &&
      footprintsOverlap(footprint, footprints(b)),
  );
}
let snapEnabled = true,
  catalogPage = 0,
  catalogCategory = null;
function snapPosition(a) {
  if (!snapEnabled) return;
  if (isUpper(a)) {
    let best = null,
      dist = 0.12;
    for (const b of state.items) {
      if (
        isUpper(b) ||
        ["tall", "side", "worktop", "filler", ...FLOOR_APPLIANCES].includes(
          catalog[b.type][4],
        ) ||
        a.r !== b.r
      )
        continue;
      const q = alignedAbove(a, b),
        dd = Math.hypot(q.x - a.x, q.z - a.z);
      if (dd < dist && inside(q) && !collide(q)) {
        best = q;
        dist = dd;
      }
    }
    if (best) {
      Object.assign(a, best);
      return;
    }
  }
  const original = { ...a },
    candidates = [];
  const [w, d] = extent(a);
  function offer(x, z) {
    const dist = Math.hypot(x - original.x, z - original.z);
    if (dist > 0.045) return;
    const q = { ...original, x, z };
    if (
      Math.abs(x) > state.w / 2 - w / 2 + 0.0001 ||
      Math.abs(z) > state.d / 2 - d / 2 + 0.0001 ||
      collide(q)
    )
      return;
    candidates.push({ x, z, dist });
  }
  for (const b of state.items) {
    if (b.id === a.id || !sameLevel(a, b)) continue;
    for (const p of footprints(original))
      for (const q of footprints(b)) {
        for (const sign of [-1, 1]) {
          const dx = q.x + (sign * (p.w + q.w)) / 2 - p.x,
            dz = q.z + (sign * (p.d + q.d)) / 2 - p.z;
          if (Math.abs(p.z - q.z) < (p.d + q.d) / 2 + 0.045) {
            offer(original.x + dx, original.z);
            for (const off of [
              q.z - p.z,
              q.z - q.d / 2 - (p.z - p.d / 2),
              q.z + q.d / 2 - (p.z + p.d / 2),
            ])
              offer(original.x + dx, original.z + off);
          }
          if (Math.abs(p.x - q.x) < (p.w + q.w) / 2 + 0.045) {
            offer(original.x, original.z + dz);
            for (const off of [
              q.x - p.x,
              q.x - q.w / 2 - (p.x - p.w / 2),
              q.x + q.w / 2 - (p.x + p.w / 2),
            ])
              offer(original.x + off, original.z + dz);
          }
        }
      }
  }
  if (candidates.length) {
    candidates.sort((a, b) => a.dist - b.dist);
    Object.assign(a, { x: candidates[0].x, z: candidates[0].z });
  }
}
function free(a) {
  if (!clamp(a)) return false;
  if (!collide(a)) return true;
  const [w, d] = extent(a);
  for (
    let z = -state.d / 2 + d / 2;
    z <= state.d / 2 - d / 2 + 0.001;
    z += 0.1
  ) {
    for (
      let x = -state.w / 2 + w / 2;
      x <= state.w / 2 - w / 2 + 0.001;
      x += 0.05
    ) {
      a.x = x;
      a.z = z;
      if (!collide(a)) return true;
    }
  }
  return false;
}
function add(type, px, pz) {
  if (!Object.hasOwn(catalog, type) || state.items.length >= 200) return;
  const [, w, , d] = catalog[type];
  const a = {
    id: ++serial,
    type,
    x: px ?? -state.w / 2 + w / 2,
    z: pz ?? -state.d / 2 + d / 2,
    r: 0,
    ...finish,
    hinge: "left",
  };
  const prev = selectedItem();
  if (
    isUpper(a) &&
    prev &&
    !isUpper(prev) &&
    !["tall", "side", "worktop", "filler", ...FLOOR_APPLIANCES].includes(
      catalog[prev.type][4],
    )
  ) {
    const q = alignedAbove(a, prev);
    if (inside(q) && !collide(q)) Object.assign(a, q);
  }
  if (!free(a)) {
    msg("Geen vrije ruimte voor deze kast.");
    return;
  }
  state.items.push(a);
  selected = a.id;
  scope = "one";
  rebuild();
  msg("Kast toegevoegd.");
}
function selectedItem() {
  return state.items.find((a) => a.id === selected);
}
function change(key, value) {
  if (scope === "one" && !selectedItem()) {
    msg("Selecteer eerst een kast.");
    return;
  }
  finish[key] = value;
  for (const a of state.items)
    if (scope === "all" || a.id === selected) a[key] = value;
  rebuild();
}
function updateUI() {
  const a = selectedItem();
  $("selection").textContent = a ? itemLabel(a) : t("Klik op een kast.");
  $("count").textContent =
    `${state.items.length} ${t(state.items.length === 1 ? "kast" : "kasten")}`;
  for (const id of [
    "left",
    "right",
    "back",
    "forward",
    "rotate",
    "duplicate",
    "remove",
  ])
    $(id).disabled = !a;
  $("all").classList.toggle("primary", scope === "all");
  $("one").classList.toggle("primary", scope === "one");
  const f = scope === "one" && a ? a : finish;
  $("custom").value = f.color;
  $("worktop").value = f.top;
  $("handle").value = f.handle;
  for (const b of $("colors").children)
    b.classList.toggle("active", b.dataset.color === f.color);
  $("list").replaceChildren();
  for (const item of state.items) {
    const b = document.createElement("button");
    b.className = "item" + (item.id === selected ? " active" : "");
    b.textContent = itemLabel(item);
    b.onclick = () => {
      selected = item.id;
      scope = "one";
      $("context").hidden = false;
      rebuild();
    };
    $("list").append(b);
  }
  $("undoDelete").disabled = !deleted.length;
  $("hingeField").hidden = !supportsHinge(a);
  $("hinge").value = hingeSide(a);
  renderCatalogDetails(a);
  renderPositionTools(a);
  renderNicheTools(a);
  const trim = a && cornerTrim(a, dimensions(a));
  $("cornerTrimTool").hidden = !trim;
  if (trim) {
    $("cornerA").value = Math.round(trim.a * 1000);
    $("cornerB").value = Math.round(trim.b * 1000);
  }
  $("appliancePlinthField").hidden = !a || !applianceToeKickChoice(a.type);
  $("appliancePlinth").checked = !!a && applianceToeKick(a);
  $("appliancePlinthLabel").textContent = t(
    a?.type === "underCool60"
      ? "Onderbouw: blad en plint"
      : "Plint bij inbouwapparaat",
  );
  renderExtraParts();
  refreshInstaller(a);
  renderFixtureControls(a);
  renderOpeningList();
  syncContext();
}
function move(dx, dz, dr = 0) {
  const a = selectedItem();
  if (!a) return;
  const old = { ...a };
  a.x += dx;
  a.z += dz;
  a.r = (a.r + dr + 4) % 4;
  if (!clamp(a) || collide(a)) {
    Object.assign(a, old);
    msg("Kasten overlappen; wijziging geweigerd.");
  } else msg("Positie aangepast.");
  rebuild();
}
let pointerDrag = null,
  backgroundDown = null,
  xrDrag = null;
function owner(o) {
  while (o && !o.userData.id) o = o.parent;
  return o?.userData.id;
}
function pointerRay(e) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(
    ((e.clientX - r.left) / r.width) * 2 - 1,
    (-(e.clientY - r.top) / r.height) * 2 + 1,
  );
  scene.updateMatrixWorld(true);
  ray.setFromCamera(pointer, displayCamera());
}
function controllerRay(c) {
  c.updateWorldMatrix(true, false);
  ray.set(
    c.getWorldPosition(new T.Vector3()),
    new T.Vector3(0, 0, -1).applyQuaternion(
      c.getWorldQuaternion(new T.Quaternion()),
    ),
  );
}
function makeDrag(hit) {
  const a = state.items.find((i) => i.id === owner(hit.object));
  if (!a) return null;
  return {
    id: a.id,
    x: a.x,
    z: a.z,
    r: a.r,
    plane: new T.Plane(new T.Vector3(0, 1, 0), -hit.point.y),
    origin: models.worldToLocal(hit.point.clone()),
    distance: hit.distance,
    moved: false,
    blocked: false,
  };
}
function dragPoint(d) {
  const p = ray.ray.intersectPlane(d.plane, new T.Vector3());
  if (!p || p.distanceTo(ray.ray.origin) > 40) return null;
  return models.worldToLocal(p);
}
function updateDrag(d, p) {
  const a = state.items.find((i) => i.id === d.id);
  if (!a || !p) return;
  const next = {
    ...a,
    x: d.x + Math.round((p.x - d.origin.x) * 1000) / 1000,
    z: d.z + Math.round((p.z - d.origin.z) * 1000) / 1000,
  };
  if (!clamp(next)) {
    d.blocked = true;
    return;
  }
  snapPosition(next);
  d.blocked = !inside(next) || collide(next);
  if (d.blocked) return;
  Object.assign(a, next);
  const m = meshes.get(a.id);
  if (m) {
    m.position.x = a.x;
    m.position.z = a.z;
    m.updateMatrixWorld(true);
    outline?.update();
    refreshSurfaces();
  }
}
function restoreDrag(d) {
  const a = state.items.find((i) => i.id === d.id);
  if (a) {
    a.x = d.x;
    a.z = d.z;
    a.r = d.r;
  }
}
function setupPointerDrag() {
  const canvas = renderer.domElement;
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  const stop = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (pointerDrag) {
        stop(e);
        return;
      }
      if (!e.isPrimary) {
        backgroundDown = null;
        return;
      }
      if (e.button !== 0) return;
      pointerRay(e);
      const hit = ray.intersectObjects(models.children, true)[0];
      if (!hit) {
        backgroundDown = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      const d = makeDrag(hit);
      if (!d) return;
      stop(e);
      backgroundDown = null;
      pointerDrag = {
        ...d,
        pointerId: e.pointerId,
        sx: e.clientX,
        sy: e.clientY,
      };
      selected = d.id;
      scope = "one";
      $("context").hidden = true;
      controls.enabled = false;
      canvas.setPointerCapture(e.pointerId);
      rebuild();
    },
    true,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const d = pointerDrag;
      if (!d || d.pointerId !== e.pointerId) return;
      stop(e);
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5)
        return;
      d.moved = true;
      canvas.style.cursor = "grabbing";
      pointerRay(e);
      updateDrag(d, dragPoint(d));
    },
    true,
  );
  function finish(e, cancel = false) {
    const d = pointerDrag;
    if (!d || d.pointerId !== e.pointerId) return false;
    stop(e);
    pointerDrag = null;
    controls.enabled = currentView !== "top";
    canvas.style.cursor = "grab";
    if (cancel) restoreDrag(d);
    else if (!d.moved) $("context").hidden = false;
    if (canvas.hasPointerCapture(e.pointerId))
      canvas.releasePointerCapture(e.pointerId);
    if (cancel) msg("Verplaatsen geannuleerd.");
    else if (d.moved)
      msg(
        d.blocked
          ? "Kasten overlappen; wijziging geweigerd."
          : "Positie aangepast.",
      );
    rebuild();
    return true;
  }
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (finish(e)) return;
      const b = backgroundDown;
      backgroundDown = null;
      if (
        b &&
        b.id === e.pointerId &&
        Math.hypot(e.clientX - b.x, e.clientY - b.y) < 7
      ) {
        $("context").hidden = true;
        selected = null;
        rebuild();
      }
    },
    true,
  );
  canvas.addEventListener(
    "pointercancel",
    (e) => {
      backgroundDown = null;
      finish(e, true);
    },
    true,
  );
  canvas.addEventListener("lostpointercapture", (e) => {
    if (pointerDrag?.pointerId === e.pointerId) finish(e, true);
  });
}
function xrStart(c) {
  if (xrDrag || placement) return;
  controllerRay(c);
  if (xrPanel.visible && ray.intersectObject(xrPanel)[0]) return;
  const hit = ray.intersectObjects(models.children, true)[0];
  if (!hit) return;
  const d = makeDrag(hit);
  if (!d) return;
  xrDrag = { ...d, controller: c };
  selected = d.id;
  scope = "one";
  xrPage = "main";
  msg("Houd de trigger vast en beweeg de kast.");
  rebuild();
}
function updateXRDrag() {
  const d = xrDrag;
  if (!d) return;
  controllerRay(d.controller);
  const p = dragPoint(d);
  if (!p) return;
  if (!d.moved && Math.hypot(p.x - d.origin.x, p.z - d.origin.z) < 0.025)
    return;
  d.moved = true;
  updateDrag(d, p);
}
function xrEnd(c) {
  if (xrDrag) {
    if (xrDrag.controller !== c) return;
    updateXRDrag();
    const d = xrDrag;
    xrDrag = null;
    msg(
      d.moved
        ? d.blocked
          ? "Kasten overlappen; wijziging geweigerd."
          : "Positie aangepast."
        : "Klik en sleep een kast om te verplaatsen.",
    );
    rebuild();
    return;
  }
  xrSelect(c);
}

function demo() {
  deleted = [];
  $("context").hidden = true;
  state = { w: 4.8, d: 3.6, items: [], openings: [] };
  resetInstallerInputs();
  openingSelection = "";
  serial = 0;
  selected = null;
  for (const type of [
    "tall60",
    "base60",
    "sink60",
    "draw90",
    "oven60",
    "base80",
    "wall60",
    "wall80",
    "wall60",
  ])
    add(type);
  add("island90", 0.2, 0.65);
  const island = selectedItem();
  if (island) {
    const fixture = withFixture(
      island,
      "primary",
      "hob",
      dimensions(island),
      catalog[island.type][4],
    );
    if (fixture) Object.assign(island, fixture);
  }
  const openings = [
    {
      id: 1,
      type: "window",
      wall: "right",
      offset: 0.8,
      width: 1.2,
      height: 1,
      sill: 1.1,
    },
    {
      id: 2,
      type: "door",
      wall: "front",
      offset: 0.45,
      width: 0.9,
      height: 2.1,
      sill: 0,
    },
  ];
  if (!validateOpenings(state, openings)) state.openings = openings;
  selected = null;
  $("roomW").value = 480;
  $("roomD").value = 360;
  $("roomH").value = ROOM_HEIGHT * 100;
  closeTechnical(false);
  roomBuild();
  rebuild();
  view("persp");
  msg("Voorbeeldkeuken geladen.");
}
function snapshot() {
  return {
    version: 1,
    w: state.w,
    d: state.d,
    ...(state.height !== undefined ? { height: state.height } : {}),
    items: state.items,
    openings: state.openings,
    ...(state.installer ? { installer: state.installer } : {}),
    finish,
  };
}
function validate(s) {
  if (
    !s ||
    s.version !== 1 ||
    !Number.isFinite(s.w) ||
    !Number.isFinite(s.d) ||
    s.w < 2 ||
    s.w > 10 ||
    s.d < 2 ||
    s.d > 10 ||
    (s.height !== undefined &&
      (!Number.isFinite(s.height) || s.height < 1.8 || s.height > 4.5)) ||
    !Array.isArray(s.items) ||
    s.items.length > 200
  )
    throw Error("Ongeldig project");
  if (
    s.openings !== undefined &&
    (!Array.isArray(s.openings) ||
      s.openings.length > 64 ||
      s.openings.some((o) => !Number.isSafeInteger(o?.id) || o.id < 1) ||
      validateOpenings(s, s.openings))
  )
    throw Error("Ongeldige muuropeningen.");
  if (!validInstaller(s.installer)) throw Error("Ongeldig montageblad.");
  const validColor = (c) => typeof c === "string" && /^#[a-f0-9]{6}$/i.test(c);
  const ids = new Set();
  for (const a of s.items) {
    if (
      !a ||
      !Object.hasOwn(catalog, a.type) ||
      !Number.isSafeInteger(a.id) ||
      a.id < 1 ||
      ids.has(a.id) ||
      ![a.x, a.z].every(Number.isFinite) ||
      !Number.isInteger(a.r) ||
      a.r < 0 ||
      a.r > 3 ||
      (a.hinge !== undefined && !["left", "right"].includes(a.hinge)) ||
      !validColor(a.color) ||
      !Object.hasOwn(tops, a.top) ||
      !(a.handle === "none" || Object.hasOwn(metals, a.handle))
    )
      throw Error("Ongeldige kast");
    if (
      a.type === "fitFiller" &&
      (!Array.isArray(a.size) ||
        !Number.isInteger(a.kick) ||
        a.kick < 0 ||
        a.kick > 250)
    )
      throw Error("Ongeldig montageblad.");
    if (
      a.plinthSupport !== undefined &&
      (typeof a.plinthSupport !== "boolean" || !applianceToeKickChoice(a.type))
    )
      throw Error("Ongeldige apparaatplint.");
    if (a.size !== undefined && !validDimensions(a, a.size))
      throw Error("Ongeldige kastmaat.");
    if (!validCornerTrim(a, dimensions(a)))
      throw Error("Passtukken passen niet bij deze hoekmaat.");
    if (
      a.mount !== undefined &&
      (!mountable(a) ||
        !Number.isFinite(a.mount) ||
        a.mount < 0 ||
        a.mount + dimensions(a)[1] > 3.5)
    )
      throw Error("Ongeldige kast");
    if (a.plinth !== undefined && !plinthOptions(a)?.includes(a.plinth))
      throw Error("Ongeldige plinthoogte.");

    if (!validNichePlan(a, itemRecord(a))) throw Error("Ongeldige nismaten.");
    if (!validFixtures(a, dimensions(a), catalog[a.type][4]))
      throw Error("Het element past niet op deze maat.");
    ids.add(a.id);
    if (!inside(a, s)) throw Error("Kast buiten de ruimte");
  }
  return s;
}
function restore(s) {
  validate(s);
  const next = {
    w: s.w,
    d: s.d,
    ...(s.height !== undefined ? { height: s.height } : {}),
    ...(s.installer ? { installer: s.installer } : {}),
    items: s.items.map((a) => ({ ...a, hinge: hingeSide(a) })),
    openings: (s.openings ?? []).map((o) => ({
      id: o.id,
      type: o.type,
      wall: o.wall,
      offset: o.offset,
      width: o.width,
      height: o.height,
      sill: o.sill,
    })),
  };
  const previous = state;
  state = next;
  if (state.items.some(collide)) {
    state = previous;
    throw Error("Overlappende kasten");
  }
  openingSelection = "";
  serial = Math.max(
    0,
    ...state.items.map((a) => a.id),
    ...Object.values(state.installer?.runs ?? {}).flatMap((run) => [
      ...run.ids,
      ...run.ends.filter((v) => v !== null),
    ]),
  );
  resetInstallerInputs();
  selected = null;
  deleted = [];
  $("context").hidden = true;
  if (
    s.finish &&
    /^#[a-f0-9]{6}$/i.test(s.finish.color) &&
    Object.hasOwn(tops, s.finish.top) &&
    (s.finish.handle === "none" || Object.hasOwn(metals, s.finish.handle))
  )
    finish = { ...s.finish };
  $("roomW").value = state.w * 100;
  $("roomD").value = state.d * 100;
  $("roomH").value = (state.height ?? ROOM_HEIGHT) * 100;
  closeTechnical(false);
  roomBuild();
  rebuild();
  view("persp");
  msg("Project geladen.");
}
function download(name, data, type) {
  const u = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

function removeSelected() {
  const a = selectedItem();
  if (!a) return;
  deleted.push({ ...a });
  state.items = state.items.filter((b) => b.id !== a.id);
  selected = null;
  $("context").hidden = true;
  msg("Kast verwijderd.");
  rebuild();
}
function undoDelete() {
  const a = deleted.at(-1);
  if (!a) return;
  const [w, d] = extent(a);
  if (
    Math.abs(a.x) > state.w / 2 - w / 2 + 0.001 ||
    Math.abs(a.z) > state.d / 2 - d / 2 + 0.001 ||
    collide(a)
  ) {
    msg("Geen herstel mogelijk.");
    return;
  }
  deleted.pop();
  state.items.push(a);
  selected = a.id;
  scope = "one";
  msg("Kast hersteld.");
  rebuild();
}
function syncContext() {
  const a = selectedItem();
  if (!a) {
    $("context").hidden = true;
    return;
  }
  $("ctxName").textContent = itemLabel(a);
  $("mountField").hidden = !mountable(a);
  $("mountValue").value = Math.round(mount(a) * 100);
  $("alignUpper").hidden = !isUpper(a);
  $("ctxSizeApply").disabled = !!itemRecord(a);
  dimensions(a).forEach((v, i) => {
    $("ctxSize" + i).readOnly = !!itemRecord(a);
    $("ctxSize" + i).value = Math.round(v * 1000) / 10;
    $("ctxSize" + i).min = Math.round(limits(a)[i][0] * 100);
    $("ctxSize" + i).max = Math.round(limits(a)[i][1] * 100);
  });
  $("ctxColor").value = a.color;
  $("ctxHandle").value = a.handle;
  $("ctxTop").value = a.top;
  $("ctxHingeField").hidden = !supportsHinge(a);
  $("ctxHinge").value = hingeSide(a);
}
function wireContext() {
  $("mountValue").onchange = (e) => setMount(Number(e.target.value) / 100);
  $("alignUpper").onclick = alignUpper;
  $("ctxSizeApply").onclick = () =>
    setSize([0, 1, 2].map((i) => Number($("ctxSize" + i).value) / 100));
  $("ctxHinge").onchange = (e) => setHinge(e.target.value);
  $("hinge").onchange = (e) => setHinge(e.target.value);
  for (const [id, orig] of [
    ["ctxHandle", "handle"],
    ["ctxTop", "worktop"],
  ])
    $(id).innerHTML = $(orig).innerHTML;
  for (const [id, orig] of Object.entries({
    ctxLeft: "left",
    ctxRight: "right",
    ctxBack: "back",
    ctxForward: "forward",
    ctxRotate: "rotate",
    ctxCopy: "duplicate",
    ctxDelete: "remove",
  }))
    $(id).onclick = () => $(orig).click();
  $("ctxClose").onclick = () => ($("context").hidden = true);
  for (const [id, key] of [
    ["ctxColor", "color"],
    ["ctxHandle", "handle"],
    ["ctxTop", "top"],
  ])
    $(id).onchange = (e) => {
      scope = "one";
      change(key, e.target.value);
    };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("context").hidden = true;
  });
}
const xrChecks = {};
let xrPending = false,
  xrNotice = null;
const xrText = (nl, ro) => (document.documentElement.lang === "ro" ? ro : nl);
function xrReport() {
  const d = $("xrDiag");
  if (!d) return;
  const local = location.protocol === "file:";
  const framed = window.self !== window.top;
  const line = (mode) =>
    xrChecks[mode] === true
      ? "OK"
      : xrChecks[mode] === false
        ? xrText("niet ondersteund", "incompatibil")
        : typeof xrChecks[mode] === "string"
          ? xrChecks[mode]
          : "…";
  d.textContent =
    (xrNotice ? xrText(...xrNotice) + "\n" : "") +
    `WebXR: ${navigator.xr ? "OK" : xrText("niet beschikbaar", "indisponibil")} | HTTPS: ${location.protocol === "https:" ? "OK" : xrText("nee", "nu")} | VR: ${line("immersive-vr")} | AR: ${line("immersive-ar")}` +
    (local
      ? "\n" +
        xrText(
          "Lokaal bestand: publiceer via HTTPS en open direct in Quest Browser.",
          "Fișier local: publică prin HTTPS și deschide direct în Quest Browser.",
        )
      : "") +
    (framed
      ? "\n" +
        xrText(
          "Ingesloten pagina: open de link direct in een nieuw tabblad.",
          "Pagină încorporată: deschide linkul direct într-o filă nouă.",
        )
      : "");
}
function xrSay(nl, ro) {
  xrNotice = [nl, ro];
  xrReport();
}
async function probeXR() {
  for (const mode of ["immersive-vr", "immersive-ar"]) {
    try {
      xrChecks[mode] =
        !!navigator.xr && (await navigator.xr.isSessionSupported(mode));
    } catch (e) {
      xrChecks[mode] = e.name || "Error";
    }
    xrReport();
  }
}
function setupXR() {
  renderer.xr.setReferenceSpaceType("local-floor");
  for (const [mode, label] of [
    ["immersive-vr", "Start VR"],
    ["immersive-ar", "Camera echt (AR)"],
  ]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.i18n = label;
    b.textContent = t(label);
    b.onclick = async () => {
      if (xrPending) return;
      if (renderer.xr.isPresenting) {
        await renderer.xr.getSession().end();
        return;
      }
      if (!navigator.xr || !window.isSecureContext) {
        xrSay(
          "Open deze pagina direct via HTTPS in Quest Browser.",
          "Deschide această pagină direct prin HTTPS în Quest Browser.",
        );
        return;
      }
      if (xrChecks[mode] === false) {
        xrSay(
          "Deze modus wordt niet ondersteund door de browser of het apparaat.",
          "Browserul sau dispozitivul nu acceptă acest mod.",
        );
        return;
      }
      xrPending = true;
      let session;
      xrMode = mode;
      xrSay(
        "XR wordt gestart. Accepteer de toestemming in de headset.",
        "Pornesc XR. Acceptă permisiunea în ochelari.",
      );
      try {
        session = await navigator.xr.requestSession(mode, {
          requiredFeatures: ["local-floor"],
          optionalFeatures:
            mode === "immersive-ar"
              ? ["hand-tracking", "plane-detection", "hit-test", "anchors"]
              : ["hand-tracking"],
        });
        await renderer.xr.setSession(session);
        xrSay("XR gestart.", "XR pornit.");
      } catch (e) {
        if (session)
          try {
            await session.end();
          } catch {}
        xrMode = null;
        const detail = (e.name || "Error") + ": " + (e.message || "");
        xrSay("XR mislukt: " + detail, "XR a eșuat: " + detail);
        console.error(e);
      } finally {
        xrPending = false;
      }
    };
    $("vrSlot").append(b);
  }
  xrReport();
  probeXR();
  window.addEventListener("studio-language", xrReport);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !renderer.xr.isPresenting) probeXR();
  });
  xrCanvas = document.createElement("canvas");
  xrCanvas.width = 900;
  xrCanvas.height = 1000;
  xrTexture = new T.CanvasTexture(xrCanvas);
  xrTexture.colorSpace = T.SRGBColorSpace;
  xrPanel = new T.Mesh(
    new T.PlaneGeometry(0.86, 0.95),
    new T.MeshBasicMaterial({
      map: xrTexture,
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
    }),
  );
  xrPanel.renderOrder = 100;
  xrPanel.visible = false;
  scene.add(xrPanel);
  renderer.xr.addEventListener("sessionstart", () => {
    controls.enabled = false;
    rig.position.set(0, 0, 0);
    if (xrMode === "immersive-ar") {
      scene.background = null;
      renderer.setClearColor(0x000000, 0);
      room.visible = false;
      models.position.set(0, 0, -1.2);
      models.rotation.y = 0;
      detectedPlanes = [];
      lastScan = -Infinity;
      roomEstimate = null;
      arQueued = null;
      void arPlacement.start(
        renderer.xr.getSession(),
        renderer.xr.getReferenceSpace(),
      );
    } else {
      rig.position.set(0, 0, Math.min(state.d / 2 - 0.3, 1.5));
    }
    xrPage = "main";
    placement = null;
    xrPanel.visible = true;
    xrPanel.userData.needsPlace = true;
    installDirectXR(renderer.xr.getSession());
    rebuild();
  });
  renderer.xr.addEventListener("sessionend", () => {
    xrSay("XR gestopt.", "XR oprit.");
    clearDirectXR();
    arPlacement.stop();
    arQueued = null;
    arReticle.visible = false;
    detectedPlanes = [];
    roomEstimate = null;
    xrDrag = null;
    xrMode = null;
    placement = null;
    xrPanel.visible = false;
    rig.position.set(0, 0, 0);
    models.position.set(0, 0, 0);
    models.rotation.y = 0;
    room.visible = true;
    scene.background = new T.Color("#dedbd4");
    renderer.setClearColor("#dedbd4", 1);
    controls.enabled = true;
    view("persp");
    rebuild();
  });
}
const directInputs = new Map();
let xrHover = null,
  xrInputCount = 0,
  xrTriggerCount = 0,
  panelGrab = null;
function clearDirectXR() {
  panelGrab = null;
  for (const d of directInputs.values()) {
    rig.remove(d.c);
    d.beam.geometry.dispose();
    d.beam.material.dispose();
  }
  directInputs.clear();
  xrHover = null;
  xrInputCount = 0;
  xrTriggerCount = 0;
}
function directInput(source) {
  let d = directInputs.get(source);
  if (d) return d;
  const c = new T.Group();
  const beam = new T.Line(
    new T.BufferGeometry().setFromPoints([
      new T.Vector3(),
      new T.Vector3(0, 0, -1),
    ]),
    new T.LineBasicMaterial({ color: 0xe9bb65, depthTest: false }),
  );
  beam.scale.z = 5;
  beam.renderOrder = 110;
  c.add(beam);
  c.visible = false;
  rig.add(c);
  d = {
    c,
    beam,
    down: false,
    gpDown: false,
    gripDown: false,
    stickClick: false,
    stickLatch: 0,
    menu: false,
    last: 0,
  };
  directInputs.set(source, d);
  return d;
}
function directPose(source, frame) {
  const d = directInput(source);
  let p;
  try {
    const ref = renderer.xr.getReferenceSpace();
    if (frame && ref) p = frame.getPose(source.targetRaySpace, ref);
  } catch {}
  if (!p) return null;
  const q = p.transform.orientation,
    v = p.transform.position;
  d.floorY = v.y;
  try {
    const ref = renderer.xr.getReferenceSpace();
    const gripPose = source.gripSpace && frame.getPose(source.gripSpace, ref);
    if (gripPose) d.floorY = gripPose.transform.position.y;
  } catch {}
  d.c.position.set(v.x, v.y, v.z);
  d.c.quaternion.set(q.x, q.y, q.z, q.w);
  d.c.visible = true;
  d.c.updateWorldMatrix(true, false);
  return d;
}
function directHit(c) {
  if (!xrPanel?.visible) return null;
  xrPanel.updateWorldMatrix(true, false);
  controllerRay(c);
  return ray.intersectObject(xrPanel, false)[0] || null;
}
function buttonAt(hit) {
  if (!hit?.uv) return null;
  const x = hit.uv.x * 900,
    y = (1 - hit.uv.y) * 1000;
  return (
    xrButtons.find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
    ) || null
  );
}
function isPanelHeader(hit) {
  return !!hit?.uv && (1 - hit.uv.y) * 1000 < 150;
}
function grabPanel(d, hit, kind) {
  if (panelGrab || xrDrag || !hit) return false;
  d.c.updateWorldMatrix(true, false);
  panelGrab = {
    d,
    kind,
    anchor: d.c.worldToLocal(hit.point.clone()),
    offset: xrPanel.position.clone().sub(hit.point),
  };
  xrHover = "header";
  drawXR();
  return true;
}
function moveGrabbedPanel(d) {
  if (panelGrab?.d !== d) return;
  d.c.updateWorldMatrix(true, false);
  xrPanel.position
    .copy(d.c.localToWorld(panelGrab.anchor.clone()))
    .add(panelGrab.offset);
  xrPanel.updateWorldMatrix(true, false);
}
function releasePanel(d, kind) {
  if (panelGrab?.d !== d || panelGrab.kind !== kind) return false;
  moveGrabbedPanel(d);
  panelGrab = null;
  xrHover = null;
  drawXR();
  return true;
}
const arMessages = {
  unsupported: "AR-vloermarkering niet beschikbaar. Kalibreer handmatig.",
  "no-hit": "Geen horizontaal raakpunt. Kijk naar een vrije vloer.",
  unanchored: "Geplaatst zonder gevolgd anker.",
  session: "Anker actief voor deze sessie.",
  persistent: "Ruimtelijk anker bewaard op dit apparaat.",
  "anchor-unavailable": "Geplaatst zonder gevolgd anker.",
  "persistence-unavailable":
    "Anker kan niet worden bewaard of geladen op dit apparaat.",
  "tracking-lost": "Anker tijdelijk niet gevolgd.",
  restoring: "Bewaard anker geladen; wacht op tracking.",
  "restore-failed": "Anker niet gevonden in deze ruimte.",
  "no-saved-anchor": "Geen bewaard anker voor dit apparaat.",
  "capture-unsupported":
    "Ruimtescan niet beschikbaar. Gebruik handmatige maten.",
  "capture-already-requested": "Ruimtescan is al aangevraagd in deze sessie.",
  "capture-waiting": "Wachten op ruimtegegevens.",
  "capture-existing": "Ruimtegegevens beschikbaar. Kies Ruimte schatten.",
  "capture-requested": "Volg Space Setup in je headset.",
  "capture-failed": "Ruimtescan niet beschikbaar. Gebruik handmatige maten.",
};
const arPlacement = createARPlacement({
  onPose(transform) {
    const p = transform.position,
      q = transform.orientation;
    models.position.set(p.x, p.y, p.z);
    models.quaternion.set(q.x, q.y, q.z, q.w);
    models.updateMatrixWorld(true);
    outline?.update();
  },
  onStatus(code) {
    const key = arMessages[code];
    if (key) {
      msg(key);
      drawXR();
    }
  },
});
function updateRoomAR(frame, time) {
  const hit = arPlacement.update(frame);
  const aiming = placement === "ar-place" || placement === "ar-save";
  arReticle.visible = !!hit && aiming;
  if (arReticle.visible)
    arReticle.position.set(
      hit.position.x,
      hit.position.y + 0.006,
      hit.position.z,
    );
  if (arQueued && aiming) {
    const { persist } = arQueued;
    arQueued = null;
    void arPlacement
      .place(frame, { yaw: models.rotation.y, persist })
      .then((placed) => {
        if (placed && (placement === "ar-place" || placement === "ar-save")) {
          placement = null;
          drawXR();
        }
      });
  }
  if (time - lastScan > 400) {
    lastScan = time;
    detectedPlanes = scanPlanes(frame, renderer.xr.getReferenceSpace());
  }
}
function aimAR(persist) {
  placement = persist ? "ar-save" : "ar-place";
  xrPage = "main";
  msg("Kijk naar de vloermarkering en druk de trigger.");
  drawXR();
}
function estimateRoom() {
  const eye = renderer.xr.getCamera().getWorldPosition(new T.Vector3()).y;
  roomEstimate = measureRectangularRoom(detectedPlanes, eye);
  if (roomEstimate) {
    const { width, depth } = roomEstimate;
    msg(
      "Ruimteschatting: ",
      Math.round(width * 100) + " × " + Math.round(depth * 100) + " cm",
    );
  } else msg("Geen betrouwbare rechthoekige ruimte. Gebruik handmatige maten.");
  drawXR();
}
function applyRoomEstimate() {
  if (!roomEstimate) return;
  if (applyRoomSize(roomEstimate.width, roomEstimate.depth, true)) {
    roomEstimate = null;
    msg("Geschatte maten toegepast. Meet na voor montage.");
  }
  drawXR();
}
function applyRoomSize(
  w,
  d,
  preserve = false,
  height = state.height ?? ROOM_HEIGHT,
) {
  if (![w, d].every((n) => Number.isFinite(n) && n >= 2 && n <= 10)) {
    msg("Kies 200–1000 cm.");
    return false;
  }
  if (!Number.isFinite(height) || height < 1.8 || height > 4.5) {
    msg("Kies een kamerhoogte van 180–450 cm.");
    return false;
  }
  const next = {
    ...state,
    w: Math.round(w * 1000) / 1000,
    d: Math.round(d * 1000) / 1000,
    height: Math.round(height * 1000) / 1000,
    items: state.items.map((a) => ({ ...a })),
  };
  if (next.height === ROOM_HEIGHT) delete next.height;
  if (validateOpenings(next, next.openings)) {
    $("roomW").value = state.w * 100;
    $("roomD").value = state.d * 100;
    $("roomH").value = (state.height ?? ROOM_HEIGHT) * 100;
    msg("De opening past niet op de muur.");
    return false;
  }
  const old = state;
  state = next;
  if (
    next.items.some((a) => (preserve ? !inside(a) : !clamp(a))) ||
    next.items.some(collide)
  ) {
    state = old;
    $("roomW").value = state.w * 100;
    $("roomD").value = state.d * 100;
    $("roomH").value = (state.height ?? ROOM_HEIGHT) * 100;
    msg("Ruimte te klein voor huidige kasten.");
    return false;
  }
  $("roomW").value = Math.round(state.w * 1000) / 10;
  $("roomD").value = Math.round(state.d * 1000) / 10;
  $("roomH").value = Math.round((state.height ?? ROOM_HEIGHT) * 1000) / 10;
  roomBuild();
  rebuild();
  if (!renderer.xr.isPresenting) view("persp");
  return true;
}
function autoFloor() {
  const eye = renderer.xr.getCamera().getWorldPosition(new T.Vector3()).y;
  const p = floorCandidate(detectedPlanes, eye);
  if (p) setFloorHeight(p.y);
  else msg("Geen vloer gedetecteerd; gebruik handmatige kalibratie.");
  drawXR();
}
function setFloorHeight(y) {
  if (xrMode !== "immersive-ar" || !Number.isFinite(y) || Math.abs(y) > 3)
    return;
  arPlacement.resetPlacement();
  models.position.y = Math.round(y * 100) / 100;
  models.updateMatrixWorld(true);
  placement = null;
  msg("Vloerhoogte aangepast.");
  rebuild();
}
function pressDirect(d) {
  if (d.down) return;
  d.down = true;
  d.last = performance.now();
  xrTriggerCount++;
  const hit = directHit(d.c);
  if (
    (placement === "ar-place" || placement === "ar-save") &&
    !hit &&
    !panelGrab
  ) {
    d.menu = true;
    arQueued = { persist: placement === "ar-save" };
    return;
  }
  if (placement === "floor" && !hit && !panelGrab) {
    d.menu = true;
    setFloorHeight(d.floorY ?? d.c.getWorldPosition(new T.Vector3()).y);
    return;
  }
  d.menu = !!hit || !!panelGrab;
  if (panelGrab) {
    drawXR();
    return;
  }
  if (hit) {
    if (isPanelHeader(hit)) {
      grabPanel(d, hit, "trigger");
      return;
    }
    const b = buttonAt(hit);
    if (b) {
      xrHover = null;
      b.fn();
    }
    drawXR();
  } else {
    xrStart(d.c);
    drawXR();
  }
}
function releaseDirect(d) {
  if (!d.down) return;
  d.down = false;
  d.last = performance.now();
  if (releasePanel(d, "trigger")) {
    d.menu = false;
    return;
  }
  if (!d.menu && !panelGrab) xrEnd(d.c);
  d.menu = false;
  drawXR();
}
function installDirectXR(session) {
  clearDirectXR();
  if (!session) return;
  session.addEventListener("selectstart", (e) => {
    const d = directPose(e.inputSource, e.frame);
    if (d) pressDirect(d);
  });
  session.addEventListener("selectend", (e) => {
    const d =
      directPose(e.inputSource, e.frame) || directInputs.get(e.inputSource);
    if (d) releaseDirect(d);
  });
  session.addEventListener("select", (e) => {
    const d = directPose(e.inputSource, e.frame);
    if (d && !d.down && performance.now() - d.last > 220) {
      pressDirect(d);
      releaseDirect(d);
    }
  });
  session.addEventListener("inputsourceschange", (e) => {
    for (const source of e.removed) {
      const d = directInputs.get(source);
      if (!d) continue;
      if (panelGrab?.d === d) {
        panelGrab = null;
        xrHover = null;
        drawXR();
      }
      if (xrDrag?.controller === d.c) {
        restoreDrag(xrDrag);
        xrDrag = null;
        rebuild();
      }
      rig.remove(d.c);
      d.beam.geometry.dispose();
      d.beam.material.dispose();
      directInputs.delete(source);
    }
  });
}
function rotateHeld(d, step) {
  const drag = xrDrag;
  if (!drag || drag.controller !== d.c) return;
  const a = state.items.find((i) => i.id === drag.id);
  if (!a) return;
  const next = { ...a, r: (a.r + step + 4) % 4 };
  if (!clamp(next) || collide(next)) {
    msg("Kasten overlappen; wijziging geweigerd.");
    drawXR();
    return;
  }
  Object.assign(a, next);
  drag.moved = true;
  drag.blocked = false;
  msg("Positie aangepast.");
  rebuild();
}
function updateDirectXR(frame) {
  const session = renderer.xr.getSession();
  if (!frame || !session) return;
  let hover = null,
    count = 0;
  for (const source of session.inputSources) {
    const d = directPose(source, frame);
    if (!d) {
      const old = directInputs.get(source);
      if (old) old.c.visible = false;
      continue;
    }
    count++;
    moveGrabbedPanel(d);
    const hit = directHit(d.c),
      b = buttonAt(hit),
      header = isPanelHeader(hit);
    d.beam.scale.z = hit ? hit.distance : 5;
    d.beam.material.color.set(
      b || header || panelGrab?.d === d ? 0x65ff99 : 0xe9bb65,
    );
    if (!hover && (b || header)) hover = header ? "header" : b.x + ":" + b.y;
    const gp =
      source.gamepad?.mapping === "xr-standard" ? source.gamepad : null;
    const grip = gp?.buttons[1],
      gripped = !!grip && (grip.pressed || grip.value > 0.75);
    if (gripped !== d.gripDown) {
      d.gripDown = gripped;
      if (gripped) {
        if (!d.down && hit) grabPanel(d, hit, "grip");
      } else releasePanel(d, "grip");
    }
    const trigger = gp?.buttons[0];
    const down = !!trigger && (trigger.pressed || trigger.value > 0.75);
    if (down !== d.gpDown) {
      d.gpDown = down;
      if (down) pressDirect(d);
      else releaseDirect(d);
    }
    const axis = gp?.axes?.[2] ?? 0;
    if (Math.abs(axis) < 0.3) d.stickLatch = 0;
    else if (Math.abs(axis) > 0.7 && !d.stickLatch) {
      d.stickLatch = axis > 0 ? 1 : -1;
      if (xrDrag?.controller === d.c) rotateHeld(d, d.stickLatch);
    }
    const stick = !!gp?.buttons[3]?.pressed;
    if (stick && !d.stickClick && !xrDrag && !panelGrab) {
      xrPage = "main";
      positionPanel();
      drawXR();
    }
    d.stickClick = stick;
  }
  if (panelGrab) hover = "header";
  if (hover !== xrHover || count !== xrInputCount) {
    xrHover = hover;
    xrInputCount = count;
    drawXR();
  }
}
function positionPanel() {
  panelGrab = null;
  const cam = renderer.xr.getCamera();
  cam.updateMatrixWorld(true);
  const pos = cam.getWorldPosition(new T.Vector3()),
    dir = cam.getWorldDirection(new T.Vector3());
  dir.y = 0;
  if (dir.lengthSq() < 0.01) dir.set(0, 0, -1);
  dir.normalize();
  const right = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0));
  xrPanel.position
    .copy(pos)
    .addScaledVector(dir, 1.35)
    .addScaledVector(right, -0.36);
  xrPanel.position.y = pos.y - 0.12;
  xrPanel.lookAt(pos);
}
function xrSelect(c) {
  const q = c.getWorldQuaternion(new T.Quaternion());
  ray.set(
    c.getWorldPosition(new T.Vector3()),
    new T.Vector3(0, 0, -1).applyQuaternion(q),
  );
  const panelHit = ray.intersectObject(xrPanel)[0];
  if (panelHit) {
    const x = panelHit.uv.x * 900,
      y = (1 - panelHit.uv.y) * 1000;
    const b = xrButtons.find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
    );
    if (b) {
      b.fn();
      drawXR();
    }
    return;
  }
  if (placement) {
    const point = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -models.position.y),
      new T.Vector3(),
    );
    if (!point) return;
    if (placement === "origin") {
      arPlacement.resetPlacement();
      models.position.set(point.x, models.position.y, point.z);
      msg("Projectpositie aangepast.");
      placement = null;
      rebuild();
      return;
    }
    const a = selectedItem();
    if (!a) {
      placement = null;
      drawXR();
      return;
    }
    models.updateMatrixWorld(true);
    const p = models.worldToLocal(point);
    const next = {
      ...a,
      x: Math.round(p.x * 100) / 100,
      z: Math.round(p.z * 100) / 100,
    };
    const [w, d] = extent(next);
    if (
      Math.abs(next.x) > state.w / 2 - w / 2 + 0.001 ||
      Math.abs(next.z) > state.d / 2 - d / 2 + 0.001 ||
      collide(next)
    ) {
      msg("Plaats buiten de ruimte of bezet.");
      drawXR();
      return;
    }
    Object.assign(a, next);
    placement = null;
    msg("Positie aangepast.");
    rebuild();
    return;
  }
  const hit = ray.intersectObjects(models.children, true)[0];
  if (hit) {
    selected = owner(hit.object);
    scope = "one";
    xrPage = "main";
    rebuild();
  } else {
    selected = null;
    rebuild();
  }
}
function cycle(key, values) {
  const a = selectedItem();
  if (!a) return;
  scope = "one";
  change(key, values[(values.indexOf(a[key]) + 1) % values.length]);
}
function category(k, id = "") {
  if (
    id.startsWith("wallFill") ||
    ["filler", "side", "worktop", "wallBack", "wallShelf"].includes(k)
  )
    return 4;
  if (
    k.startsWith("wallHood") ||
    ["hob", "oven", "wallOven", "wallMicro", ...FLOOR_APPLIANCES].includes(k) ||
    id.startsWith("tower")
  )
    return 3;
  if (k === "tall" || k === "nicheTower") return 2;
  if (k === "nicheBase") return 3;
  if (k.startsWith("wall")) return 1;
  return 0;
}
function drawXR() {
  if (!xrCanvas || !xrPanel.visible) return;
  const ctx = xrCanvas.getContext("2d");
  ctx.clearRect(0, 0, 900, 1000);
  ctx.fillStyle = "#242824";
  ctx.fillRect(0, 0, 900, 1000);
  ctx.fillStyle = panelGrab
    ? "#386e4c"
    : xrHover === "header"
      ? "#4c5d4e"
      : "#343e35";
  ctx.fillRect(0, 0, 900, 150);
  ctx.fillStyle = "#d9b677";
  ctx.font = "bold 39px sans-serif";
  ctx.fillText("BlinckyBill Studio Next · preview", 28, 48);
  ctx.font = "22px sans-serif";
  ctx.fillText(
    panelGrab
      ? xrText("Loslaten om vast te zetten", "Eliberează pentru fixare")
      : xrText("↔ Pak hier vast en sleep", "↔ Apucă aici și mută meniul"),
    28,
    79,
  );
  ctx.fillStyle = "#fff";
  ctx.font = "22px sans-serif";
  const a = selectedItem();
  ctx.fillText(
    (a ? itemLabel(a) : t("Geen kast geselecteerd")).slice(0, 44),
    28,
    107,
  );
  ctx.font = "19px sans-serif";
  ctx.fillText(
    (placement === "floor"
      ? t("Houd controller bij de vloer en druk de trigger.")
      : placement === "ar-place" || placement === "ar-save"
        ? t("Kijk naar de vloermarkering en druk de trigger.")
        : placement
          ? t("Kies vloerpositie met de trigger.")
          : t(statusKey) + t(statusDetail)
    ).slice(0, 65),
    28,
    134,
  );
  xrButtons = [];
  let n = 0;
  function b(label, fn, enabled = true) {
    const x = 24 + (n % 3) * 288,
      y = 160 + Math.floor(n / 3) * 91,
      w = 276,
      h = 79;
    n++;
    ctx.fillStyle = enabled
      ? xrHover === x + ":" + y
        ? "#386e4c"
        : "#414942"
      : "#30352f";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = enabled ? "#fff" : "#949994";
    ctx.font = "25px sans-serif";
    const words = (
      label.endsWith(" ✓") ? t(label.slice(0, -2)) + " ✓" : t(label)
    ).split(" ");
    let line = "",
      lines = [];
    for (const word of words) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > w - 16 && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
    lines
      .slice(0, 2)
      .forEach((l, i) =>
        ctx.fillText(
          l,
          x + 9,
          y + (lines.length === 1 ? 48 : 32) + i * 29,
          w - 18,
        ),
      );
    if (enabled) xrButtons.push({ x, y, w, h, fn });
  }
  if (xrPage === "fixtures") {
    for (const [id, rec] of Object.entries(FIXTURES)) {
      const slot = id === "tap" ? "faucet" : "primary";
      b(
        rec[document.documentElement.lang] ?? rec.nl,
        () => selectFixture(slot, id),
        !!a && !!withFixture(a, slot, id, dimensions(a), catalog[a.type][4]),
      );
    }
    b(
      "Verwijder bladapparaat",
      () => selectFixture("primary", null),
      !!a?.fixtures?.primary,
    );
    b(
      "Verwijder kraan",
      () => selectFixture("faucet", null),
      !!a?.fixtures?.faucet,
    );
    b("Terug", () => (xrPage = "main"));
  } else if (xrPage === "settings") {
    b(
      xrText(
        "Magnetisch " + (snapEnabled ? "AAN" : "UIT"),
        "Magnet " + (snapEnabled ? "PORNIT" : "OPRIT"),
      ),
      () => {
        snapEnabled = !snapEnabled;
        drawXR();
      },
    );
    b(
      xrText("Vloer detecteren", "Detectează podeaua"),
      autoFloor,
      xrMode === "immersive-ar",
    );
    b(
      xrText("Vlakken", "Suprafețe") + ": " + detectedPlanes.length,
      () => {},
      false,
    );
    if (xrMode === "immersive-ar") {
      b("Ruimte scannen", () => void arPlacement.captureRoom());
      b("Ruimte schatten", estimateRoom);
      b("Schatting gebruiken", applyRoomEstimate, !!roomEstimate);
      b("Plaatsen met anker", () => aimAR(false));
      b("Plaatsen en anker bewaren", () => aimAR(true));
      b("Bewaard anker laden", () => void arPlacement.restore());
    }
    b("Terug", () => (xrPage = "main"));
  } else if (xrPage === "size" && a) {
    const sz = dimensions(a),
      freeSize = !itemRecord(a);
    for (const [i, nl, ro] of [
      [0, "Breedte", "Lățime"],
      [1, "Hoogte", "Înălțime"],
      [2, "Diepte", "Adâncime"],
    ]) {
      const label = xrText(nl, ro);
      b(label + " −1 mm", () => stepSize(i, -0.1), freeSize);
      b(label + " " + Math.round(sz[i] * 1000) + " mm", () => {}, false);
      b(label + " +1 mm", () => stepSize(i, 0.1), freeSize);
      b("−5 cm", () => stepSize(i, -5), freeSize);
      b("−10 cm", () => stepSize(i, -10), freeSize);
      b("+5 cm", () => stepSize(i, 5), freeSize);
    }
    if (mountable(a)) {
      b(xrText("Montage −1 cm", "Montaj −1 cm"), () =>
        setMount(mount(a) - 0.01),
      );
      b(
        xrText("Montage", "Montaj") + " " + Math.round(mount(a) * 100) + " cm",
        () => {},
        false,
      );
      b(xrText("Montage +1 cm", "Montaj +1 cm"), () =>
        setMount(mount(a) + 0.01),
      );
    }
    if (isUpper(a)) b("Uitlijnen boven onderkast", alignUpper);
    b("Standaardmaten", () => setSize(catalog[a.type].slice(1, 4)));
    b("Terug", () => (xrPage = "main"));
  } else if (xrPage === "catalog") {
    if (catalogCategory === null) {
      for (const [i, nl, ro] of [
        [0, "Onderkasten", "Corpuri inferioare"],
        [1, "Bovenkasten", "Suspendate"],
        [2, "Hoge kasten", "Coloane"],
        [3, "Apparaten", "Electrocasnice"],
        [4, "Afwerking", "Finisaje"],
      ])
        b(xrText(nl, ro), () => {
          catalogCategory = i;
          catalogPage = 0;
        });
      b("Terug", () => (xrPage = "main"));
    } else {
      const items = Object.entries(catalog).filter(
        ([id, v]) =>
          id !== "fitFiller" && category(v[4], id) === catalogCategory,
      );
      const pages = Math.ceil(items.length / 18);
      catalogPage = Math.min(catalogPage, pages - 1);
      for (const [id, [label]] of items.slice(
        catalogPage * 18,
        catalogPage * 18 + 18,
      ))
        b(catalogLabel(id, label), () => {
          add(id);
          xrPage = "main";
        });
      b(
        "Vorige",
        () => {
          catalogPage--;
        },
        catalogPage > 0,
      );
      b(catalogPage + 1 + " / " + pages, () => {}, false);
      b(
        "Volgende",
        () => {
          catalogPage++;
        },
        catalogPage < pages - 1,
      );
      b("Terug", () => {
        catalogCategory = null;
        catalogPage = 0;
      });
    }
  } else {
    b("Catalogus", () => {
      xrPage = "catalog";
      catalogCategory = null;
      catalogPage = 0;
      placement = null;
    });
    b("Menu verplaatsen", positionPanel);
    b("Stop XR", () => renderer.xr.getSession().end());
    b("Plaats op vloer", () => (placement = "item"), !!a);
    b("Roteer", () => move(0, 0, 1), !!a);
    b("Kopieer", () => $("duplicate").click(), !!a);
    b("← 5 cm", () => move(-0.05, 0), !!a);
    b("↑ 5 cm", () => move(0, -0.05), !!a);
    b("5 cm →", () => move(0.05, 0), !!a);
    b("↓ 5 cm", () => move(0, 0.05), !!a);
    b(
      "Volgende kleur",
      () =>
        cycle(
          "color",
          palette.map((p) => p[1]),
        ),
      !!a,
    );
    b(
      "Volgende greep",
      () => cycle("handle", [...Object.keys(metals), "none"]),
      !!a,
    );
    b("Volgend blad", () => cycle("top", Object.keys(tops)), !!a);
    b(
      "Scharnier links" +
        (supportsHinge(a) && hingeSide(a) === "left" ? " ✓" : ""),
      () => setHinge("left"),
      supportsHinge(a),
    );
    b(
      "Scharnier rechts" +
        (supportsHinge(a) && hingeSide(a) === "right" ? " ✓" : ""),
      () => setHinge("right"),
      supportsHinge(a),
    );
    b("Wissen", removeSelected, !!a);
    b("Ongedaan maken", undoDelete, !!deleted.length);
    b(
      "Project verplaatsen",
      () => (placement = "origin"),
      xrMode === "immersive-ar",
    );
    b(
      "Annuleren",
      () => {
        placement = null;
        arQueued = null;
        msg("Plaatsing geannuleerd.");
      },
      !!placement,
    );
    b("Opslaan", () => $("save").click());
    b(
      "Vloer kalibreren",
      () => {
        placement = "floor";
        drawXR();
      },
      xrMode === "immersive-ar",
    );
    b(
      "Vloer − 1 cm",
      () => setFloorHeight(models.position.y - 0.01),
      xrMode === "immersive-ar",
    );
    b(
      "Vloer + 1 cm",
      () => setFloorHeight(models.position.y + 0.01),
      xrMode === "immersive-ar",
    );
    b(
      "Maten",
      () => {
        xrPage = "size";
        placement = null;
      },
      !!a,
    );
    b(
      "Werkbladelementen",
      () => {
        xrPage = "fixtures";
        placement = null;
      },
      !!a,
    );
    b(xrText("Instellingen", "Setări"), () => {
      xrPage = "settings";
      placement = null;
    });
  }
  ctx.fillStyle = "#d9b677";
  ctx.font = "19px sans-serif";
  ctx.fillText(
    xrText(
      "Trigger + joystick ↔: draai 90° | joystick indrukken: menu",
      "Trăgaci + joystick ↔: rotește 90° | apasă joystick: meniu",
    ),
    28,
    950,
    844,
  );
  ctx.fillText(
    "XR inputs: " +
      xrInputCount +
      " | trigger: " +
      xrTriggerCount +
      " | " +
      xrText("Vloer", "Podea") +
      ": " +
      Math.round(models.position.y * 100) +
      " cm",
    28,
    975,
  );
  xrTexture.needsUpdate = true;
}

function renderCatalog() {
  const filter = $("catalogFilter").value,
    container = $("catalog");
  const categoryFilter = $("categoryFilter").value;
  const normalize = (value) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .trim();
  const query = normalize($("catalogSearch").value);
  container.replaceChildren();
  for (const [id, [label, w, , , kind]] of Object.entries(catalog)) {
    if (id === "fitFiller") continue;
    if (
      categoryFilter !== "all" &&
      String(category(kind, id)) !== categoryFilter
    )
      continue;
    if (
      query &&
      !normalize(catalogLabel(id, label) + " " + label + " " + id).includes(
        query,
      )
    )
      continue;
    const rec = bruynzeelById[id];
    if (
      filter === "generic"
        ? rec
        : !rec || (filter !== "verified" && String(assortment(rec)) !== filter)
    )
      continue;
    const b = document.createElement("button"),
      title = document.createElement("b"),
      small = document.createElement("small");
    b.type = "button";
    b.dataset.catalogId = id;
    title.textContent = catalogLabel(id, label);
    small.textContent = rec
      ? rec.dimensionsMm.width + " mm"
      : Math.round(w * 100) + " cm";
    b.append(title, small);
    b.onclick = () => add(id);
    container.append(b);
  }
  $("catalogNotice").textContent =
    filter === "generic"
      ? t("Vrije modellen, geen fabrikantmaten.")
      : t("Geverifieerde catalogusmaten. Modellen zijn schematisch.") +
        " " +
        t("Openbare catalogus: geen volledig fabrieksassortiment.");
  $("catalogEmpty").hidden = container.childElementCount > 0;
  renderCatalogInventory();
}
function renderCatalogInventory() {
  const body = $("catalogInventoryRows");
  body.replaceChildren();
  const filter = $("catalogFilter").value;
  if (filter === "generic") {
    $("catalogInventory").hidden = true;
    return;
  }
  const visible = bruynzeelRecords.filter(
    (rec) => filter === "verified" || String(assortment(rec)) === filter,
  );
  if (filter === "verified") visible.push(...bruynzeelReferenceAppliances);
  $("catalogInventory").hidden = !visible.length;
  for (const rec of visible) {
    const li = document.createElement("li"),
      a = document.createElement("a");
    a.href = rec.source;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = rec.model
      ? rec.model + " · " + rec.labels[document.documentElement.lang]
      : catalogLabel(rec.id, rec.labels.nl);
    const dims = rec.dimensionsMm;
    const widthDepth = [dims.width, dims.height, dims.depth]
      .map((n) => n ?? "—")
      .join(" × ");
    li.append(
      a,
      " · " +
        widthDepth +
        " mm · " +
        t(
          Object.hasOwn(bruynzeelEntries, rec.id)
            ? "Schematisch model"
            : "Alleen inventaris",
        ),
    );
    body.append(li);
  }
}
function renderCatalogDetails(a) {
  const rec = itemRecord(a),
    panel = $("sourceDetails");
  panel.hidden = !rec;
  if (!rec) return;
  $("sourceProduct").href = rec.source;
  const d = rec.dimensionsMm;
  $("sourceMeasures").textContent =
    [d.width, d.height, d.depth].join(" × ") +
    " mm · " +
    t(rec.dimensionsBasis === "overall" ? "Totale diepte" : "Korpusdiepte");
  const options = plinthOptions(a);
  $("sourcePlinthLabel").hidden = !options;
  if (!options) return;
  const select = $("sourcePlinth");
  select.replaceChildren(
    ...options.map((v) => new Option(v + " mm", String(v))),
  );
  select.value = String(a.plinth ?? options[0]);
  select.onchange = () => {
    const next = { ...a, plinth: Number(select.value) };
    if (!options.includes(next.plinth) || collide(next)) {
      msg("Kasten overlappen; wijziging geweigerd.");
      updateUI();
      return;
    }
    Object.assign(a, next);
    rebuild();
    msg("Plinthoogte aangepast.");
  };
}

function selectFixture(slot, id) {
  const a = selectedItem();
  if (!a) return;
  const next = withFixture(a, slot, id, dimensions(a), catalog[a.type][4]);
  if (!next) {
    msg("Het element past niet op deze maat.");
    renderFixtureControls(a);
    return;
  }
  // An empty slot may remove the property, which Object.assign alone cannot do.
  if (next.fixtures) a.fixtures = next.fixtures;
  else delete a.fixtures;
  rebuild();
  msg("Werkbladelement bijgewerkt.");
  drawXR();
}
function renderFixtureControls(a) {
  const host = $("fixtureHost");
  host.textContent = a
    ? itemLabel(a)
    : t("Selecteer een kast of los werkblad.");
  const lang = document.documentElement.lang;
  for (const [slot, id] of [
    ["primary", "fixturePrimary"],
    ["faucet", "fixtureFaucet"],
  ]) {
    const select = $(id);
    select.replaceChildren(new Option(t("Geen"), ""));
    let count = 0;
    for (const [key, f] of Object.entries(FIXTURES)) {
      if ((key === "tap" ? "faucet" : "primary") !== slot) continue;
      const option = new Option(f[lang] ?? f.nl ?? key, key);
      option.disabled =
        !a || !withFixture(a, slot, key, dimensions(a), catalog[a.type][4]);
      if (!option.disabled) count++;
      select.append(option);
    }
    select.value = a?.fixtures?.[slot] ?? "";
    select.disabled = !a || (!count && !select.value);
  }
}
function openingName(o) {
  const key = { door: "Deur", window: "Raam" }[o.type];
  const wall = {
    back: "Achtermuur",
    front: "Voormuur",
    left: "Linkermuur",
    right: "Rechtermuur",
  }[o.wall];
  return (
    t(key) + " · " + t(wall) + " · " + Math.round(o.offset * 1000) / 10 + " cm"
  );
}
function renderOpeningList() {
  const select = $("openingSelect");
  select.replaceChildren(
    new Option(t("Nieuwe opening"), ""),
    ...state.openings.map((o) => new Option(openingName(o), String(o.id))),
  );
  select.value = openingSelection;
  $("openingDelete").disabled = !openingSelection;
}
function fillOpening(o) {
  const type = o?.type ?? $("openingType").value;
  const base = o ?? OPENING_DEFAULTS[type];
  $("openingType").value = type;
  $("openingWall").value = o?.wall ?? $("openingWall").value;
  $("openingOffset").value = Math.round((base.offset ?? 0.4) * 1000) / 10;
  $("openingWidth").value = Math.round(base.width * 1000) / 10;
  $("openingHeight").value = Math.round(base.height * 1000) / 10;
  $("openingSill").value = Math.round(base.sill * 1000) / 10;
  $("openingSill").disabled = type === "door";
}
function applyOpening() {
  const type = $("openingType").value;
  const fromCm = (id) =>
    $(id).value === "" ? NaN : Math.round(Number($(id).value) * 10) / 1000;
  const newId = Math.max(0, ...state.openings.map((o) => o.id)) + 1;
  if (
    !openingSelection &&
    (state.openings.length >= 64 || !Number.isSafeInteger(newId))
  ) {
    msg("Te veel muuropeningen.");
    return;
  }
  const candidate = {
    id: openingSelection ? Number(openingSelection) : newId,
    type,
    wall: $("openingWall").value,
    offset: fromCm("openingOffset"),
    width: fromCm("openingWidth"),
    height: fromCm("openingHeight"),
    sill: type === "door" ? 0 : fromCm("openingSill"),
  };
  const prev = state.openings;
  const openings = [...prev.filter((o) => o.id !== candidate.id), candidate];
  const error = validateOpenings(state, openings);
  if (error) {
    msg(
      error === "overlap"
        ? "Muuropeningen overlappen."
        : "De opening past niet op de muur.",
    );
    return;
  }
  state.openings = openings;
  if (state.items.some(collide)) {
    state.openings = prev;
    msg("Een kast blokkeert de opening.");
    return;
  }
  openingSelection = String(candidate.id);
  roomBuild();
  rebuild();
  msg("Muuropening opgeslagen.");
}
function renderExtraParts() {
  const output = $("extraParts"),
    counts = new Map();
  const push = (key) => counts.set(key, (counts.get(key) ?? 0) + 1);
  for (const a of state.items)
    for (const id of Object.values(a.fixtures ?? {})) {
      const rec = FIXTURES[id];
      if (rec) push(rec[document.documentElement.lang] ?? rec.nl);
    }
  for (const o of state.openings) push(t(o.type === "door" ? "Deur" : "Raam"));
  output.replaceChildren();
  for (const [label, n] of counts) {
    const li = document.createElement("li");
    li.textContent = n + " × " + label;
    output.append(li);
  }
  output.hidden = !counts.size;
}
function goToStep(step) {
  const targets = {
    room: "roomHeading",
    cabinets: "catalogHeading",
    appliances: "catalogHeading",
    finishes: "finishHeading",
    parts: "partHeading",
  };
  if (step === "cabinets" || step === "appliances") {
    $("catalogSearch").value = "";
    $("categoryFilter").value = step === "cabinets" ? "0" : "3";
    if (step === "appliances") $("catalogFilter").value = "generic";
    renderCatalog();
  }
  $(targets[step])?.scrollIntoView({ block: "start", behavior: "auto" });
}
function renderPositionTools(a) {
  const panel = $("positionTools");
  panel.hidden = !a;
  if (!a) return;
  const where = toRoomMillimetres(a, state);
  $("positionX").value = where.x;
  $("positionZ").value = where.z;
  $("positionR").value = String(a.r);
}
function applyPosition(next) {
  const a = selectedItem();
  if (!a || !next) return false;
  if (!inside(next) || collide(next)) {
    msg("Positie niet vrij of buiten de ruimte.");
    return false;
  }
  Object.assign(a, next);
  rebuild();
  msg("Positie aangepast.");
  return true;
}
function starterFits(items) {
  const prev = state;
  try {
    state = { ...state, items };
    return items.every(
      (a) =>
        inside(a) &&
        validFixtures(a, dimensions(a), catalog[a.type][4]) &&
        !collide(a),
    );
  } finally {
    state = prev;
  }
}
function applyStarter() {
  const mode = $("starterPreset").value;
  const candidates = starterCandidates(mode, state, catalog, finish, serial);
  const chosen = candidates.find(starterFits);
  if (!chosen) {
    msg("Dit startontwerp past niet met de huidige maten of openingen.");
    return;
  }
  if (
    state.items.length &&
    !confirm(t("Startontwerp laden en bestaande kasten vervangen?"))
  )
    return;
  state.items = chosen;
  delete state.installer;
  resetInstallerInputs();
  serial = Math.max(serial, ...chosen.map((a) => a.id));
  selected = null;
  deleted = [];
  $("context").hidden = true;
  roomBuild();
  rebuild();
  view("top");
  msg("Startontwerp toegevoegd. Alle onderdelen blijven bewerkbaar.");
}
const nicheKey = { oven: "Ovennis", fridge: "Koelkastnis", combi: "Combinis" };
const dimensionKey = {
  width: "Breedte (mm)",
  height: "Hoogte (mm)",
  depth: "Diepte (mm)",
};
const nicheFields = {
  width: "nicheWidth",
  height: "nicheHeight",
  depth: "nicheDepth",
  bottom: "nicheBottom",
};
function renderNicheTools(a) {
  const rec = itemRecord(a),
    slots = nicheSlots(rec),
    panel = $("nicheTools");
  panel.hidden = !slots.length;
  if (!slots.length) return;
  const picker = $("nicheSlot"),
    old = picker.value;
  picker.replaceChildren(
    ...slots.map((s) => new Option(t(nicheKey[s.id]), s.id)),
  );
  picker.value = slots.some((s) => s.id === old) ? old : slots[0].id;
  populateNicheInputs();
}
function selectedSlot() {
  return nicheSlots(itemRecord(selectedItem())).find(
    (s) => s.id === $("nicheSlot").value,
  );
}
function populateNicheInputs() {
  const a = selectedItem(),
    slot = selectedSlot();
  if (!a || !slot) return;
  const entry = a.nichePlan?.[slot.id] ?? {};
  for (const [key, id] of Object.entries(nicheFields))
    $(id).value = entry[key] ?? "";
  $("nicheNominal").textContent =
    t("Nominale hoogte uit de kastfiche: ") + slot.heightMm + " mm";
  $("nicheHeight").placeholder = String(slot.heightMm);
  $("nicheModel").replaceChildren(
    new Option(t("Geen apparaat gekozen."), ""),
    ...nicheModels(slot).map((x) => new Option(x.model, x.model)),
  );
  $("nicheModel").value = entry.model ?? "";
  showNicheComparison();
}
function readNiche() {
  const data = {};
  for (const [key, id] of Object.entries(nicheFields))
    if ($(id).value !== "") data[key] = Number($(id).value);
  if ($("nicheModel").value) data.model = $("nicheModel").value;
  return data;
}
function showNicheComparison() {
  const slot = selectedSlot(),
    a = selectedItem();
  if (!a || !slot) return;
  const values = readNiche();
  const models = nicheModels(slot),
    model = models.find((x) => x.model === values.model);
  const result = compareNiche(slot, values, model);
  $("nicheSource").hidden = !model;
  if (model) $("nicheSource").href = model.source;
  const key =
    result.status === "matches"
      ? "De maten komen overeen met de fiche. Geen montagecontrole."
      : result.status === "out-of-range"
        ? "De maten komen niet overeen met de apparaatfiche."
        : !models.length
          ? "Geen geverifieerd apparaat voor deze nis."
          : "Kies een apparaat en vul de ontbrekende maten in.";
  $("nicheResult").textContent = t(key);
  $("nicheResult").dataset.result = result.status;
  const axes = $("nicheAxes");
  axes.replaceChildren();
  if (!model) return;
  for (const [key, axis] of Object.entries(result.axes ?? {})) {
    const li = document.createElement("li"),
      req = axis.requiredMm;
    const reqText = Array.isArray(req) ? req.join("–") : (req ?? "—");
    li.textContent =
      t(dimensionKey[key]) +
      ": " +
      (axis.actualMm ?? "—") +
      (axis.source === "nominal" ? " (" + t("nominaal") + ")" : "") +
      " / " +
      reqText;
    li.dataset.axis = key;
    li.dataset.result = axis.status;
    axes.append(li);
  }
}
function saveNiche() {
  const a = selectedItem(),
    slot = selectedSlot();
  if (!a || !slot) return;
  const plan = { ...a.nichePlan },
    data = readNiche();
  if (Object.keys(data).length) plan[slot.id] = data;
  else delete plan[slot.id];
  const next = { ...a, nichePlan: plan };
  if (!validNichePlan(next, itemRecord(a))) {
    msg("Ongeldige nismaten.");
    return;
  }
  if (Object.keys(plan).length) a.nichePlan = plan;
  else delete a.nichePlan;
  rebuild();
  msg("Nisgegevens opgeslagen.");
}
function wireLayoutTools() {
  $("nicheSlot").onchange = populateNicheInputs;
  $("nicheModel").onchange = showNicheComparison;
  for (const id of Object.values(nicheFields))
    $(id).oninput = showNicheComparison;
  $("nicheSave").onclick = saveNiche;

  $("starterApply").onclick = applyStarter;
  $("positionApply").onclick = () => {
    const a = selectedItem();
    if (!a) return;
    const input = (id) => ($(id).value === "" ? NaN : Number($(id).value));
    const next = atRoomCoordinates(
      a,
      state,
      input("positionX"),
      input("positionZ"),
      input("positionR"),
    );
    if (!next) {
      msg("Vul geldige maten in.");
      return;
    }
    applyPosition(next);
  };
  $("wallAlign").onclick = () => {
    const a = selectedItem();
    if (!a) return;
    const next = againstWall(
      a,
      state,
      clearanceDimensions(a),
      $("positionWall").value,
    );
    if (!next) {
      msg("Positie niet vrij of buiten de ruimte.");
      return;
    }
    applyPosition(next);
  };

  for (const b of document.querySelectorAll("[data-studio-step]")) {
    b.onclick = () => goToStep(b.dataset.studioStep);
  }

  $("cornerApply").onclick = () => {
    const a = selectedItem();
    if (a?.type !== TRIMMED_CORNER_TYPE) return;
    const cornerTrim = {
      a: $("cornerA").valueAsNumber,
      b: $("cornerB").valueAsNumber,
    };
    if (!validCornerTrim({ ...a, cornerTrim }, dimensions(a))) {
      msg("Passtukken passen niet bij deze hoekmaat.");
      return;
    }
    a.cornerTrim = cornerTrim;
    rebuild();
    msg("Passtukken van de binnenhoek aangepast.");
  };
  $("appliancePlinth").onchange = (e) => {
    const a = selectedItem();
    if (!a || !applianceToeKickChoice(a.type)) return;
    a.plinthSupport = e.target.checked;
    rebuild();
    msg(
      a.type === "underCool60"
        ? a.plinthSupport
          ? "Blad en plint bij koelkast aan."
          : "Blad en plint bij koelkast uit."
        : a.plinthSupport
          ? "Apparaatplint zichtbaar."
          : "Apparaatplint verborgen.",
    );
  };
  $("fixturePrimary").onchange = (e) =>
    selectFixture("primary", e.target.value || null);
  $("fixtureFaucet").onchange = (e) =>
    selectFixture("faucet", e.target.value || null);
  $("openingSelect").onchange = (e) => {
    openingSelection = e.target.value;
    fillOpening(state.openings.find((o) => String(o.id) === openingSelection));
    $("openingDelete").disabled = !openingSelection;
  };
  $("openingType").onchange = () => {
    const existing = state.openings.find(
      (o) => String(o.id) === openingSelection,
    );
    fillOpening(
      existing
        ? {
            ...existing,
            ...OPENING_DEFAULTS[$("openingType").value],
            type: $("openingType").value,
          }
        : null,
    );
  };
  $("openingApply").onclick = applyOpening;
  $("openingDelete").onclick = () => {
    if (!openingSelection) return;
    state.openings = state.openings.filter(
      (o) => String(o.id) !== openingSelection,
    );
    openingSelection = "";
    fillOpening();
    roomBuild();
    rebuild();
    msg("Muuropening verwijderd.");
  };
  fillOpening();
}

const wallLabel = {
  back: "Kamerwand achter",
  front: "Kamerwand voor",
  left: "Kamerwand links",
  right: "Kamerwand rechts",
};
const fitKinds = new Set([
  "door",
  "door2",
  "draw",
  "drawerDoor",
  "sink",
  "oven",
  "hob",
  "openBase",
  "dish",
  "nicheBase",
]);
const fitError = {
  bounds: "Geef een geldig bereik op in hele millimeters.",
  short: "De rij is breder dan de opgegeven vrije maat.",
  run: "Selecteer een rechte rij met een onderkast aan beide uiteinden.",
  offset: "Het linker passtuk past niet in de resterende maat.",
  large:
    "De vrije maat vraagt een passtuk groter dan 600 mm. Voeg een kast toe of pas de vrije maat aan.",
  blocked:
    "Rij niet verplaatst: een kast, opening of kamergrens zit in de weg.",
};
let lastFitSelection = null,
  lastFitWall = null,
  fitNotice = null;
const installerData = () => (state.installer ??= { runs: {}, checks: {} });
function installerPiece(a) {
  if (!a || !fitKinds.has(catalog[a.type][4])) return null;
  const [w, h, d] = dimensions(a);
  // A single straight elevation does not rotate or move corner or tall furniture.
  // Exclude models that have distinct clearance and visual depths for now.
  if (Math.abs(clearanceDimensions(a)[2] - d) > 0.00001) return null;
  const isDish = catalog[a.type][4] === "dish";
  const appliancePlinth = isDish && applianceToeKick(a) ? plinthHeight(a) : 0;
  return {
    ...a,
    w,
    h: h - appliancePlinth,
    d,
    y: isDish ? appliancePlinth : plinthHeight(a),
    endSupport: !isDish,
  };
}
function fittedDescription(wall) {
  const run = state.installer?.runs[wall];
  if (!run) return null;
  const byId = new Map(state.items.map((a) => [a.id, a]));
  return describeWall(
    state,
    wall,
    run,
    state.items,
    run.ids.map((id) => installerPiece(byId.get(id))),
  );
}
function selectFitWall(wall) {
  $("fitWall").value = wall;
  const run = state.installer?.runs[wall];
  $("fitFrom").value = run?.from ?? 0;
  $("fitTo").value = run?.to ?? Math.round(wallLength(state, wall) * 1000);
  $("fitLeft").value = run?.left ?? "";
  lastFitWall = wall;
  fitNotice = null;
}
function resetInstallerInputs() {
  lastFitSelection = null;
  selectFitWall("back");
  $("installerSheet").hidden = true;
  document.dispatchEvent(new Event("installer-loaded"));
}
function showInstallerSheet(scroll = false) {
  const wall = $("fitWall").value,
    desc = fittedDescription(wall);
  const el = $("installerSheet");
  el.hidden = !desc;
  if (!desc) return false;
  renderInstallerSheet(el, {
    run: state.installer.runs[wall],
    desc,
    wallName: t(wallLabel[wall]),
    checks: state.installer.checks,
    label: catalogLabel,
    t,
  });
  if (scroll) el.scrollIntoView({ block: "start" });
  return true;
}
function refreshInstaller(a) {
  if (a?.id !== lastFitSelection) {
    lastFitSelection = a?.id;
    const matched =
      a &&
      WALLS.find(
        (wall) =>
          wallRun(state, wall, [installerPiece(a)].filter(Boolean), a.id)
            .length > 0,
      );
    if (matched && matched !== $("fitWall").value) {
      selectFitWall(matched);
      $("installerSheet").hidden = true;
    }
  }
  if (!lastFitWall) selectFitWall($("fitWall").value);
  const wall = $("fitWall").value,
    desc = fittedDescription(wall),
    saved = state.installer?.runs[wall];
  $("sheetShow").disabled = $("sheetPrint").disabled = !desc;
  $("fitReset").hidden = !saved;
  $("fitStatus").textContent = fitNotice
    ? t(fitNotice)
    : desc
      ? t("Links") +
        " " +
        desc.left +
        " mm · " +
        t("Kastenrij") +
        " " +
        desc.total +
        " mm · " +
        t("Rechts") +
        " " +
        desc.right +
        " mm."
      : t(
          saved
            ? "De rij is gewijzigd. Maak de rij opnieuw passend vóór het printen."
            : "Nog geen passend gemaakte rij op deze wand.",
        );
  if (!$("installerSheet").hidden) showInstallerSheet();
}
function applyFit() {
  const wall = $("fitWall").value,
    a = selectedItem();
  const fail = (key) => {
    fitNotice = fitError[key];
    refreshInstaller(a);
  };
  const items = state.items.map(installerPiece).filter(Boolean);
  const row = wallRun(state, wall, items, a?.id);
  if (!row.length) return fail("run");
  const from = $("fitFrom").valueAsNumber,
    to = $("fitTo").valueAsNumber;
  const override =
    $("fitLeft").value === "" ? null : $("fitLeft").valueAsNumber;
  const fit = fitWall(state, wall, row, from, to, override);
  if (fit.error) return fail(fit.error);
  const existing = state.installer?.runs[wall],
    rowIds = row.map((p) => p.id);
  // Do not change membership of another wall silently after a manual move.
  if (
    Object.entries(state.installer?.runs ?? {}).some(
      ([k, r]) => k !== wall && r.ids.some((id) => rowIds.includes(id)),
    )
  )
    return fail("blocked");
  const oldFiller = (id) =>
    state.items.find((b) => b.id === id && b.type === "fitFiller");
  let nextSerial = serial;
  const ends = fit.ends.map((p, i) => {
    const source = i ? row.at(-1) : row[0];
    return (
      p && {
        ...p,
        id: oldFiller(existing?.ends[i])?.id ?? ++nextSerial,
        type: "fitFiller",
        top: source.top,
        color: source.color,
        handle: "none",
        hinge: "left",
      }
    );
  });
  const grouped = new Map(fit.moves.map((pos) => [pos.id, pos]));
  const proposed = state.items
    .filter((b) => b.type !== "fitFiller" || !existing?.ends.includes(b.id))
    .map((b) => (grouped.has(b.id) ? { ...b, ...grouped.get(b.id) } : b))
    .concat(ends.filter(Boolean));
  if (
    proposed.length > 200 ||
    !Number.isSafeInteger(nextSerial) ||
    !starterFits(proposed)
  )
    return fail("blocked");
  const run = {
    from,
    to,
    left: fit.left,
    ids: rowIds,
    ends: ends.map((p) => p?.id ?? null),
    revision: (existing?.revision ?? 0) + 1,
  };
  if (!Number.isSafeInteger(run.revision)) return fail("blocked");
  installerData().runs[wall] = run;
  state.items = proposed;
  serial = nextSerial;
  fitNotice = null;
  rebuild();
  view("top");
}
function wireInstaller() {
  $("fitWall").onchange = () => {
    selectFitWall($("fitWall").value);
    $("installerSheet").hidden = true;
    refreshInstaller(selectedItem());
  };
  $("fitApply").onclick = applyFit;
  $("fitReset").onclick = () => {
    const wall = $("fitWall").value,
      run = state.installer?.runs[wall];
    if (!run) return;
    state.items = state.items.filter(
      (a) => a.type !== "fitFiller" || !run.ends.includes(a.id),
    );
    delete state.installer.runs[wall];
    selectFitWall(wall);
    rebuild();
  };
  $("fitExample").onclick = () => {
    if (
      (state.items.length || state.openings.length || state.installer) &&
      !confirm(t("Voorbeeld laden? Huidige ontwerp wordt vervangen."))
    )
      return;
    state = { w: 3.1, d: 3, openings: [], items: [] };
    serial = 0;
    deleted = [];
    openingSelection = "";
    $("context").hidden = true;
    for (let i = 0; i < 5; i++)
      state.items.push({
        id: ++serial,
        type: "base60",
        x: (300 + i * 600) / 1000 - state.w / 2,
        z: -state.d / 2 + 0.28,
        r: 0,
        ...finish,
        hinge: "left",
      });
    selected = 1;
    scope = "one";
    $("roomW").value = 310;
    $("roomD").value = 300;
    $("roomH").value = ROOM_HEIGHT * 100;
    closeTechnical(false);
    resetInstallerInputs();
    roomBuild();
    applyFit();
  };
  $("sheetShow").onclick = () => showInstallerSheet(true);
  $("sheetPrint").onclick = () => {
    if (!showInstallerSheet()) return;
    document.body.classList.add("print-installer");
    try {
      window.print();
    } finally {
      document.body.classList.remove("print-installer");
    }
  };
  const refreshChecks = () =>
    renderChecks(
      $("installerChecks"),
      state.installer?.checks ?? {},
      (key, value) => {
        installerData().checks[key] = value;
        if (!$("installerSheet").hidden) showInstallerSheet();
      },
      t,
    );
  refreshChecks();
  window.addEventListener("studio-language", refreshChecks);
  document.addEventListener("installer-loaded", refreshChecks);
}

function exportParts() {
  const heading = [
    "Pos.",
    "Onderdeel",
    "Breedte (mm)",
    "Hoogte (mm)",
    "Diepte (mm)",
    "Aantal",
  ].map(t);
  const rows = [heading];
  const fmt = (n) => (Number.isFinite(n) ? Math.round(n * 10000) / 10 : "");
  for (const a of state.items) {
    const size = dimensions(a).map(fmt);
    if (a.type === "fitFiller") size[2] = ""; // No fabricated depth in a parts export.
    rows.push([a.id, catalogLabel(a.type), ...size, 1]);
    const trim = cornerTrim(a, dimensions(a));
    if (trim) {
      for (const side of ["a", "b"])
        rows.push([
          String(a.id) + "-" + side.toUpperCase(),
          t("Hoekpasstuk") + " " + side.toUpperCase(),
          fmt(trim[side]),
          fmt(trim.height),
          "",
          1,
        ]);
    }
    for (const id of Object.values(a.fixtures ?? {})) {
      const f = FIXTURES[id];
      if (f)
        rows.push([
          a.id,
          f[document.documentElement.lang] ?? f.nl,
          fmt(f.width),
          "",
          fmt(f.depth),
          1,
        ]);
    }
  }
  for (const o of state.openings)
    rows.push(["", openingName(o), fmt(o.width), fmt(o.height), "", 1]);
  const cell = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const content =
    "\ufeff" + rows.map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n";
  download(
    "blinckybill-piese-orientativ.csv",
    content,
    "text/csv;charset=utf-8",
  );
}
let currentTechnical = null;
function projectDrawing() {
  const parts = state.items.map((a) => {
    const [width, h, depth] = dimensions(a),
      kind = catalog[a.type][4];
    const isAppliance = FLOOR_APPLIANCES.includes(kind);
    const applianceKick =
      isAppliance && applianceToeKick(a) ? plinthHeight(a) : 0;
    const bottom = mountable(a)
      ? mount(a)
      : isAppliance
        ? applianceKick
        : kind === "side"
          ? 0
          : plinthHeight(a);
    const frontRows =
      kind === "draw" || kind === "hob"
        ? a.type.startsWith("twoDraw")
          ? 2
          : a.type.startsWith("fourDraw")
            ? 4
            : 3
        : ["drawerDoor", "fridge", "tall"].includes(kind)
          ? 2
          : 1;
    return {
      id: a.id,
      type: a.type,
      kind,
      color: a.color,
      r: a.r,
      x: a.x,
      z: a.z,
      width,
      depth,
      bottom,
      height: h - applianceKick,
      measures: cabinetMeasures([width, h, depth], {
        kind,
        overallDepthMm: itemRecord(a)?.overallDepthMm,
      }),
      footprints: footprints(a),
      attachDepth: clearanceDimensions(a)[2],
      handle: a.handle,
      hinge: hingeSide(a),
      frontRows,
      double: ["door2", "wall2"].includes(kind),
      ...(a.plinthSupport !== undefined
        ? { plinthSupport: a.plinthSupport }
        : {}),
      ...(underCounterTop(a) ? { surfaceSupport: true } : {}),
    };
  });
  const surfaces = [];
  buildSurfaces(
    state.items,
    dimensions,
    catalog,
    tops,
    (w, h, d, x, y, z, color, meta) => {
      surfaces.push({
        w,
        h,
        d,
        x,
        y,
        z,
        kind: meta.kind,
        boundsMm: meta.boundsMm,
      });
    },
    {
      plinthHeight,
      cornerLeg,
      plinthDepth: (a) => clearanceDimensions(a)[2],
      worktopMount: mount,
      worktopThickness: WORKTOP_THICKNESS,
    },
  );
  return technicalData(state, parts, surfaces);
}
function displayTechnical(scroll = false) {
  const report = $("technicalReport");
  report.hidden = false;
  const root = $("technicalBody");
  renderTechnical(root, {
    ...currentTechnical,
    t,
    names: wallLabel,
    label: catalogLabel,
    preferredWall: root.dataset.wall,
  });
  $("technicalImage").disabled = !currentTechnical.image;
  if (scroll) {
    report.scrollIntoView({ block: "start" });
    $("technicalPrint").focus({ preventScroll: true });
  }
}
function openTechnical(saved) {
  try {
    const data = projectDrawing();
    let image = null;
    try {
      image = projectImage({
        renderer,
        scene,
        models,
        room: state,
        wallMeshes: roomWalls,
        outline,
        reticle: arReticle,
      });
    } catch {
      /* An unavailable WebGL image never blocks the vector drawing. */
    }
    const previous = $("technicalBody").dataset.wall;
    if (
      !data.walls.some(
        (w) => w.wall === previous && (w.parts.length || w.openings.length),
      )
    )
      delete $("technicalBody").dataset.wall;
    currentTechnical = { data, image, saved };
    displayTechnical(!renderer.xr.isPresenting);
  } catch (e) {
    console.error(e);
    closeTechnical(false);
    msg("Tekening niet beschikbaar. Het ontwerp blijft behouden.");
  }
}
function closeTechnical(scroll = true) {
  currentTechnical = null;
  $("technicalReport").hidden = true;
  $("technicalBody").replaceChildren();
  if (scroll) {
    $("technicalOpen").focus({ preventScroll: true });
    $("technicalOpen").scrollIntoView({ block: "center" });
  }
}
function wireTechnical() {
  $("technicalOpen").onclick = () => openTechnical(false);
  $("technicalClose").onclick = () => closeTechnical();
  $("technicalDimensions").onclick = () => {
    const target = $("technicalMeasurements");
    if (!target) return;
    target.scrollIntoView({ block: "start" });
    target.focus({ preventScroll: true });
  };
  $("technicalPrint").onclick = () => {
    if (!currentTechnical) return;
    document.body.classList.add("print-technical");
    try {
      window.print();
    } finally {
      document.body.classList.remove("print-technical");
    }
  };
  $("technicalImage").onclick = () => {
    if (!currentTechnical?.image) return;
    const dl = document.createElement("a");
    dl.href = currentTechnical.image;
    dl.download = "blinckybill-keuken-3d.jpg";
    dl.click();
  };
}
function wire() {
  wireContext();
  $("catalogFilter").onchange = renderCatalog;
  $("categoryFilter").onchange = renderCatalog;
  $("catalogSearch").oninput = renderCatalog;
  wireLayoutTools();
  wireInstaller();
  wireTechnical();
  $("copyLegacy").onclick = () => {
    try {
      const saved = localStorage.getItem(LEGACY_KEY);
      if (!saved) {
        msg("Geen lokaal v07-project gevonden.");
        return;
      }
      if (
        state.items.length &&
        !confirm(t("Voorbeeld laden? Huidige ontwerp wordt vervangen."))
      )
        return;
      restore(JSON.parse(saved));
    } catch {
      msg("v07-project niet overgenomen. Gebruik JSON import.");
    }
  };
  renderCatalog();
  for (const [name, c] of palette) {
    const b = document.createElement("button");
    b.className = "swatch";
    b.style.background = c;
    b.dataset.color = c;
    b.dataset.name = name;
    b.title = t(name);
    b.setAttribute("aria-label", t(name));
    b.onclick = () => change("color", c);
    $("colors").append(b);
  }
  for (const [id, fn] of Object.entries({
    all: () => {
      scope = "all";
      updateUI();
    },
    one: () => {
      scope = "one";
      updateUI();
    },
    left: () => move(-0.05, 0),
    right: () => move(0.05, 0),
    back: () => move(0, -0.05),
    forward: () => move(0, 0.05),
    rotate: () => move(0, 0, 1),
    duplicate: () => {
      const a = selectedItem();
      if (!a) return;
      const b = { ...a, id: ++serial, x: a.x + extent(a)[0] };
      if (!free(b)) {
        msg("Geen ruimte voor kopie.");
        return;
      }
      state.items.push(b);
      selected = b.id;
      rebuild();
    },
    remove: removeSelected,
    undoDelete: undoDelete,
    demo: () => {
      if (confirm(t("Voorbeeld laden? Huidige ontwerp wordt vervangen.")))
        demo();
    },
    clear: () => {
      if (confirm(t("Alle kasten verwijderen?"))) {
        state.items = [];
        delete state.installer;
        resetInstallerInputs();
        selected = null;
        deleted = [];
        rebuild();
      }
    },
    save: () => {
      try {
        localStorage.setItem(PROJECT_KEY, JSON.stringify(snapshot()));
      } catch {
        msg("Opslaan niet beschikbaar. Gebruik JSON export.");
        return;
      }
      msg("Project lokaal opgeslagen.");
      openTechnical(true);
    },
    export: () =>
      download(
        "blinckybill-project.json",
        JSON.stringify(snapshot(), null, 2),
        "application/json",
      ),
    import: () => $("loadFile").click(),
    partsCsv: exportParts,
    persp: () => view("persp"),
    top: () => view("top"),
    front: () => view("front"),
    resetView: () => view("persp"),
    shot: () => {
      renderer.render(scene, displayCamera());
      renderer.domElement.toBlob((b) => {
        if (b) download("blinckybill-keuken.png", b, "image/png");
      });
    },
    roomApply: () =>
      applyRoomSize(
        Number($("roomW").value) / 100,
        Number($("roomD").value) / 100,
        false,
        Number($("roomH").value) / 100,
      ),
  }))
    $(id).onclick = fn;
  $("custom").oninput = (e) => change("color", e.target.value);
  $("worktop").onchange = (e) => change("top", e.target.value);
  $("handle").onchange = (e) => change("handle", e.target.value);
  $("loadFile").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 1000000) throw Error("Bestand te groot");
      restore(JSON.parse(await f.text()));
    } catch (err) {
      msg(
        "Import mislukt: ",
        err instanceof SyntaxError ? "Ongeldig JSON-bestand" : err.message,
      );
    } finally {
      e.target.value = "";
    }
  };
}
window.addEventListener("studio-language", () => {
  renderCatalog();
  for (const b of $("colors").children) {
    b.title = t(b.dataset.name);
    b.setAttribute("aria-label", t(b.dataset.name));
  }
  updateViewLabel();
  msg(statusKey, statusDetail);
  updateUI();
  drawXR();
  if (currentTechnical) displayTechnical();
});
try {
  init();
  wire();
  let loaded = false;
  try {
    const s = localStorage.getItem(PROJECT_KEY);
    if (s) {
      restore(JSON.parse(s));
      loaded = true;
    }
  } catch {}
  if (!loaded) {
    roomBuild();
    rebuild();
    view("persp");
    msg("Klaar om te ontwerpen.");
  }
} catch (e) {
  console.error(e);
  $("error").style.display = "block";
}
