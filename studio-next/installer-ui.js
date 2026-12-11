import { CHECKS, CHECK_STATES } from "./installer.js";
const checkLabel = {
  handles: "Grepen",
  fillers: "Passtukken nameten",
  seal: "Afdichting onder plint",
  led: "Ledlengte en voeding",
  hood: "Mdf rond afzuigkap",
  services: "Water, afvoer en elektra controleren",
};
const statusLabel = {
  todo: "Te controleren",
  checked: "Gecontroleerd",
  na: "Niet van toepassing",
};
const el = (tag, text, into) => {
  const node = document.createElement(tag);
  if (text !== null) node.textContent = text;
  into.append(node);
  return node;
};
const svgEl = (tag, attrs, into, text = null) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== null) node.textContent = text;
  into.append(node);
  return node;
};

export function renderChecks(container, checks, callback, t) {
  container.replaceChildren();
  for (const key of CHECKS) {
    const label = el("label", null, container);
    el("span", t(checkLabel[key]), label);
    const select = el("select", null, label);
    select.dataset.check = key;
    for (const k of CHECK_STATES)
      el("option", t(statusLabel[k]), select).value = k;
    select.value = checks[key] ?? "todo";
    select.onchange = () => callback(key, select.value);
  }
}

export function renderInstallerSheet(
  root,
  { run, desc, wallName, checks, label, t },
) {
  root.replaceChildren();
  el("p", "BlinckyBill Kitchen Studio", root).className = "sheet-brand";
  el("h1", t("Montageblad") + " · " + wallName, root);
  el(
    "p",
    t("Revisie") +
      " " +
      run.revision +
      "  |  " +
      t("Alle maten in mm. Vooraanzicht, gezien vanuit de ruimte."),
    root,
  );
  el(
    "p",
    t("Vanaf de linkerhoek") +
      ": " +
      run.from +
      "–" +
      run.to +
      " mm  |  " +
      t("Gemeten vrije breedte") +
      ": " +
      (run.to - run.from) +
      " mm",
    root,
  );
  el(
    "p",
    t("Links") +
      ": " +
      desc.left +
      " mm  |  " +
      t("Kastenrij") +
      ": " +
      desc.total +
      " mm  |  " +
      t("Rechts") +
      ": " +
      desc.right +
      " mm",
    root,
  );
  const sx = 700 / (run.to - run.from);
  const height = Math.max(
    244,
    92 + Math.max(...desc.rows.map((r) => r.h + r.y)) * sx,
  );
  const sy = sx;
  const svg = svgEl(
    "svg",
    {
      viewBox: "0 0 760 " + height,
      role: "img",
      "aria-label": t("Bemaat vooraanzicht"),
    },
    root,
  );
  const line = (x1, y1, x2, y2, stroke = "#263747") =>
    svgEl(
      "line",
      {
        x1,
        y1,
        x2,
        y2,
        stroke,
        "stroke-width": 1,
        "vector-effect": "non-scaling-stroke",
      },
      svg,
    );
  const text = (x, y, n) =>
    svgEl(
      "text",
      { x, y, "font-size": 13, "text-anchor": "middle", fill: "#162831" },
      svg,
      n,
    );
  const floor = height - 33;
  line(20, floor, 740, floor);
  line(30, 27, 730, 27);
  line(30, 21, 30, floor, "#a4a8a9");
  line(730, 21, 730, floor, "#a4a8a9");
  text(380, 19, run.to - run.from + " mm");
  text(380, floor + 21, t("Afgewerkte vloer") + " = 0");
  for (const r of desc.rows) {
    const x = 30 + (r.x - run.from) * sx,
      w = r.w * sx,
      y = floor - (r.y + r.h) * sy;
    const filler = r.type === "fitFiller";
    svgEl(
      "rect",
      {
        x,
        y,
        width: w,
        height: r.h * sy,
        fill: filler ? "#d5a35b" : "#edf2f2",
        stroke: "#263747",
        "stroke-width": 1,
        "vector-effect": "non-scaling-stroke",
        "data-part-id": r.id,
      },
      svg,
    );
    if (filler) {
      const centre = x + w / 2,
        tx = r.x === run.from ? 96 : 664;
      line(centre, y, centre, y - 18);
      line(centre, y - 18, tx, y - 26);
      text(tx, y - 31, "#" + r.id + " · " + r.w + " mm");
    } else if (w >= 34)
      text(x + w / 2, y + Math.min(18, (r.h * sy) / 2), "#" + r.id);
  }
  const table = el("table", null, root);
  const terms = [
    "Pos.",
    "Onderdeel",
    "Van (mm)",
    "Tot (mm)",
    "Breedte (mm)",
    "Onderkant (mm)",
    "Bovenkant (mm)",
  ];
  const head = el("tr", null, el("thead", null, table));
  for (const v of terms) el("th", t(v), head).scope = "col";
  const body = el("tbody", null, table);
  for (const r of desc.rows) {
    const row = el("tr", null, body);
    row.dataset.partId = r.id;
    for (const v of [r.id, label(r.type), r.x, r.x + r.w, r.w, r.y, r.y + r.h])
      el("td", v, row);
  }
  el("h2", t("Controle vóór montage"), root);
  const list = el("ul", null, root);
  for (const key of CHECKS)
    el(
      "li",
      t(checkLabel[key]) + ": " + t(statusLabel[checks[key] ?? "todo"]),
      list,
    );
  el(
    "p",
    t(
      "Ontwerpmaten, geen zaaglijst of installatieadvies. Meet vóór bestelling en montage opnieuw na.",
    ),
    root,
  ).className = "sheet-note";
}
