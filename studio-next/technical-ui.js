import { dimensionText } from "./cabinet-measures.js";

const SVG = "http://www.w3.org/2000/svg";
const INK = "#213946",
  LINE = "#607780",
  LIGHT = "#e9eff0";

const elt = (name, parent, text = null) => {
  const e = document.createElement(name);
  if (text !== null) e.textContent = text;
  parent.append(e);
  return e;
};
const svgElt = (name, parent, attrs, text = null) => {
  const e = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== null) e.textContent = text;
  parent.append(e);
  return e;
};
const plot = (parent, height, label) =>
  svgElt("svg", parent, {
    viewBox: `0 0 920 ${height}`,
    role: "img",
    "aria-label": label,
  });
const rule = (g, x1, y1, x2, y2, stroke = LINE, extra = {}) =>
  svgElt("line", g, {
    x1,
    y1,
    x2,
    y2,
    stroke,
    "stroke-width": 1,
    "vector-effect": "non-scaling-stroke",
    ...extra,
  });
const word = (g, x, y, s, extra = {}) =>
  svgElt(
    "text",
    g,
    {
      x,
      y,
      "text-anchor": "middle",
      fill: INK,
      "font-size": 15,
      "font-family": "ui-sans-serif,system-ui",
      ...extra,
    },
    s,
  );
const block = (g, x, y, width, height, fill = LIGHT, extra = {}) =>
  svgElt("rect", g, {
    x,
    y,
    width,
    height,
    fill,
    stroke: INK,
    "vector-effect": "non-scaling-stroke",
    "stroke-width": 1,
    ...extra,
  });
const n = (v) => String(Math.round(v * 10) / 10);
const upper = (p) => p.kind.startsWith("wall") && p.kind !== "wallBack";
const fName = (type, t) => t(type === "plinth" ? "Plint" : "Werkblad");
const startMark = (x, y, g) => rule(g, x - 4, y + 4, x + 4, y - 4);
function hDim(g, from, to, y, s, drawText = true) {
  rule(g, from, y, to, y);
  startMark(from, y, g);
  startMark(to, y, g);
  if (drawText) word(g, (from + to) / 2, y - 6, s, { "font-size": 13 });
}
function vDim(g, x, top, bottom, s, showText = true) {
  rule(g, x, top, x, bottom);
  startMark(x, top, g);
  startMark(x, bottom, g);
  if (showText)
    word(g, x - 9, (top + bottom) / 2, s, {
      transform: `rotate(-90 ${x - 9} ${(top + bottom) / 2})`,
      "font-size": 13,
    });
}
function dimChain(g, items, width, scale, origin, y) {
  const points = [
    ...new Set([0, width, ...items.flatMap((p) => [p.from, p.to])]),
  ].sort((a, b) => a - b);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (b > a)
      hDim(
        g,
        origin + a * scale,
        origin + b * scale,
        y,
        n(b - a),
        (b - a) * scale > 34,
      );
  }
}
const planNames = { floor: "Onderkasten en hoge kasten", upper: "Bovenkasten" };
function plan(parent, data, names, t, layer) {
  const s = Math.min(740 / data.w, 455 / data.d),
    height = data.d * s + 132,
    x0 = (920 - data.w * s) / 2,
    z0 = 57;
  const g = plot(
    parent,
    height,
    t("Plattegrond met maten") + " · " + t(planNames[layer]),
  );
  g.dataset.planLayer = layer;
  const x = (mm) => x0 + mm * s,
    z = (mm) => z0 + mm * s;
  block(g, x(0), z(0), data.w * s, data.d * s, "#fbfcfc");
  hDim(g, x(0), x(data.w), 27, n(data.w) + " mm");
  vDim(g, x0 - 33, z(0), z(data.d), n(data.d) + " mm");
  word(g, x(data.w / 2), z(0) - 7, t(names.back), { "font-size": 13 });
  word(g, x(data.w / 2), z(data.d) + 27, t(names.front), { "font-size": 13 });
  for (const [wall, at, sgn] of [
    ["left", x(0), -1],
    ["right", x(data.w), 1],
  ]) {
    const px = at + sgn * 15,
      pz = z(data.d / 2);
    word(g, px, pz, t(names[wall]), {
      transform: `rotate(${sgn * 90} ${px} ${pz})`,
      "font-size": 12,
    });
  }
  for (const w of data.walls) {
    for (const o of w.openings) {
      const col = o.type === "door" ? "#a3642f" : "#1c798b";
      const r = { "stroke-width": 4 };
      if (w.wall === "back") rule(g, x(o.from), z(0), x(o.to), z(0), col, r);
      if (w.wall === "front")
        rule(
          g,
          x(data.w - o.to),
          z(data.d),
          x(data.w - o.from),
          z(data.d),
          col,
          r,
        );
      if (w.wall === "left")
        rule(g, x(0), z(data.d - o.to), x(0), z(data.d - o.from), col, r);
      if (w.wall === "right")
        rule(g, x(data.w), z(o.from), x(data.w), z(o.to), col, r);
    }
  }
  const visible = data.plan
    .filter((p) => upper(p) === (layer === "upper"))
    .sort(
      (a, b) => Number(a.kind === "worktop") - Number(b.kind === "worktop"),
    );
  for (const p of visible) {
    const m = p.measures,
      dim = m ? [m.w, m.d].map((n) => n ?? "—").join("×") : "";
    const manual = p.kind === "worktop";
    const link = svgElt("a", g, {
      href: "#technical-measure-" + p.id,
      "aria-label": "#" + p.id + (dim ? " · " + dim + " mm" : ""),
      class: "technical-part-link",
    });
    svgElt("title", link, {}, "#" + p.id + (dim ? " · " + dim + " mm" : ""));
    const attrs = { "data-part-id": p.id };
    if (manual) attrs["stroke-dasharray"] = "5 3";
    for (const r of p.rects)
      block(
        link,
        x(r.x0),
        z(r.z0),
        (r.x1 - r.x0) * s,
        (r.z1 - r.z0) * s,
        manual ? "none" : layer === "upper" ? "#cee4e6" : "#dce7e7",
        attrs,
      );
    const r = [...p.rects].sort(
      (a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0),
    )[0];
    if (!r || manual) continue;
    const rw = (r.x1 - r.x0) * s,
      rh = (r.z1 - r.z0) * s;
    const cx = x((r.x0 + r.x1) / 2),
      cz = z((r.z0 + r.z1) / 2);
    const withSize = dim && rw >= dim.length * 7 + 6 && rh >= 35;
    if (rw >= 17 && rh >= 15)
      word(link, cx, cz + (withSize ? -1 : 4), "#" + p.id, {
        "font-size": 15,
        "font-weight": 680,
      });
    if (withSize)
      word(link, cx, cz + 16, dim, {
        "font-size": 13,
        "font-weight": 650,
        "data-plan-dims": p.id,
      });
  }
}

function layerPlan(figure, root, { data, names, t }) {
  const hasUpper = data.plan.some(upper);
  const hasLower = data.plan.some((p) => !upper(p));
  const controls = elt("nav", figure);
  controls.className = "technical-plan-tabs";
  controls.setAttribute("aria-label", t("Kastlaag kiezen"));
  controls.hidden = !hasUpper;
  const panels = new Map(),
    buttons = new Map();
  function activate(key) {
    for (const [k, panel] of panels) panel.dataset.active = String(k === key);
    for (const [k, b] of buttons)
      b.setAttribute("aria-pressed", String(k === key));
    root.dataset.planLayer = key;
  }
  for (const key of hasUpper ? ["floor", "upper"] : ["floor"]) {
    const button = elt("button", controls, t(planNames[key]));
    button.type = "button";
    button.dataset.layer = key;
    button.onclick = () => activate(key);
    buttons.set(key, button);
    const panel = elt("div", figure);
    panel.className = "technical-plan-layer";
    panel.dataset.layer = key;
    panels.set(key, panel);
    plan(panel, data, names, t, key);
  }
  activate(
    hasUpper && (root.dataset.planLayer === "upper" || !hasLower)
      ? "upper"
      : "floor",
  );
  elt(
    "small",
    figure,
    t(
      "Op het plan: kastbreedte × diepte in mm. Kies een kastnummer voor alle maten.",
    ),
  );
  return hasUpper;
}

function elevation(parent, wall, t) {
  const maxY = Math.max(
    wall.height,
    ...wall.parts.map((p) => p.top),
    ...wall.surfaces.map((p) => p.top),
  );
  const s = Math.min(745 / wall.width, 470 / maxY),
    chartWidth = wall.width * s,
    ox = (920 - chartWidth) / 2 + 15;
  const bottom = maxY * s + 99,
    height = bottom + 94;
  const g = plot(parent, height, t("Wandaanzicht met maten"));
  const X = (mm) => ox + mm * s,
    Y = (mm) => bottom - mm * s;
  block(g, X(0), Y(wall.height), chartWidth, s * wall.height, "#fbfdfd");
  rule(g, X(0) - 14, Y(0), X(wall.width) + 10, Y(0), INK);
  vDim(g, X(0) - 53, Y(wall.height), Y(0), n(wall.height) + " mm");
  rule(g, X(0) - 62, Y(0), X(0), Y(0));
  rule(g, X(0) - 62, Y(wall.height), X(0), Y(wall.height));
  hDim(g, X(0), X(wall.width), 35, n(wall.width) + " mm");
  const tops = wall.parts.filter(upper),
    bases = wall.parts.filter((p) => !upper(p));
  const levels = [
    ...new Set([
      0,
      wall.height,
      ...wall.parts.flatMap((p) => [p.bottom, p.top]),
      ...wall.surfaces.flatMap((p) => [p.bottom, p.top]),
    ]),
  ].sort((a, b) => a - b);
  if (levels.length > 2)
    for (let i = 1; i < levels.length; i++) {
      const a = levels[i - 1],
        b = levels[i];
      vDim(g, X(0) - 20, Y(b), Y(a), n(b - a), (b - a) * s > 26);
    }
  if (tops.length) dimChain(g, tops, wall.width, s, ox, 66);
  if (bases.length) dimChain(g, bases, wall.width, s, ox, bottom + 35);
  word(g, X(wall.width / 2), bottom + 65, t("Afgewerkte vloer") + " = 0", {
    "font-size": 13,
  });
  for (const o of wall.openings) {
    const fill = o.type === "door" ? "#f5eee7" : "#e6f4f7";
    const attrs = {
      stroke: o.type === "door" ? "#a3642f" : "#1c798b",
      "stroke-dasharray": "4 3",
      "data-opening-id": o.id,
    };
    block(
      g,
      X(o.from),
      Y(o.top),
      (o.to - o.from) * s,
      (o.top - o.bottom) * s,
      fill,
      attrs,
    );
    if ((o.to - o.from) * s > 28)
      word(
        g,
        X((o.from + o.to) / 2),
        Y(o.top) + 17,
        t(o.type === "door" ? "Deur" : "Raam"),
        { "font-size": 12 },
      );
  }
  const ordered = [...wall.parts].sort(
    (a, b) => a.bottom - b.bottom || a.from - b.from,
  );
  for (const p of ordered) {
    const x = X(p.from),
      y = Y(p.top),
      w = (p.to - p.from) * s,
      h = (p.top - p.bottom) * s;
    const dark = /^(oven|wallOven|wallHood|nicheBase)/.test(p.kind);
    block(g, x, y, w, h, dark ? "#dce6e8" : "#eff3f2", {
      "data-part-id": p.id,
    });
    const rows = p.frontRows || 0;
    for (let i = 1; i < rows; i++)
      rule(g, x, y + (h * i) / rows, x + w, y + (h * i) / rows, LINE);
    if (p.double) rule(g, x + w / 2, y, x + w / 2, y + h, LINE);
    if (
      p.handle !== "none" &&
      h > 24 &&
      w > 28 &&
      p.kind !== "filler" &&
      p.kind !== "worktop" &&
      !p.kind.startsWith("wallHood") &&
      !p.kind.includes("open")
    ) {
      if (rows > 1) {
        for (let i = 0; i < rows; i++)
          rule(
            g,
            x + w * 0.35,
            y + (h * (i + 0.22)) / rows,
            x + w * 0.65,
            y + (h * (i + 0.22)) / rows,
            INK,
            { "stroke-width": 2 },
          );
      } else {
        const hx = x + (p.hinge === "left" ? 0.82 : 0.18) * w;
        rule(g, hx, y + h * 0.68, hx, y + h * 0.84, INK, { "stroke-width": 2 });
      }
    }
    if (w > 30 && h > 19) {
      const centre = x + w / 2;
      const dimensions = dimensionText(p.measures, "×");
      const showSize =
        dimensions && w >= dimensions.length * 6.15 + 9 && h >= 51;
      const marker = svgElt("a", g, {
        href: "#technical-measure-" + p.id,
        "aria-label":
          "#" + p.id + (dimensions ? " · " + dimensions + " mm" : ""),
        class: "technical-part-link",
      });
      word(marker, centre, y + h / 2 + (showSize ? -2 : 5), "#" + p.id, {
        stroke: "#fbfcfc",
        "stroke-width": 3,
        "paint-order": "stroke",
        "font-size": 14,
      });
      if (showSize)
        word(marker, centre, y + h / 2 + 15, dimensions, {
          stroke: "#fbfcfc",
          "stroke-width": 3,
          "paint-order": "stroke",
          "font-size": 12.5,
          "font-weight": 650,
          "data-part-dims": p.id,
        });
    }
  }
  for (const p of wall.surfaces)
    block(
      g,
      X(p.from),
      Y(p.top),
      (p.to - p.from) * s,
      (p.top - p.bottom) * s,
      p.kind === "plinth" ? "#809399" : "#c3d5d9",
      { "data-surface-kind": p.kind },
    );
  const unique = [
    ...new Set(wall.surfaces.flatMap((p) => [p.bottom, p.top])),
  ].sort((a, b) => a - b);
  // Model-derived reference levels. Thin worktops use short ticks and exact values in the table.
  let previous = -Infinity;
  for (const mm of unique) {
    if (mm <= 0 || Math.abs(Y(mm) - previous) < 15) continue;
    const y = Y(mm);
    previous = y;
    rule(g, X(wall.width), y, X(wall.width) + 15, y);
    word(g, X(wall.width) + 18, y + 4, "+" + n(mm), {
      "font-size": 11,
      "text-anchor": "start",
    });
  }
  return ordered;
}

function table(section, t, headers, rows, rowId = null) {
  const scroll = elt("div", section);
  scroll.className = "technical-table-wrap";
  const tb = elt("table", scroll);
  const tr = elt("tr", elt("thead", tb));
  for (const h of headers) elt("th", tr, t(h)).scope = "col";
  const body = elt("tbody", tb);
  for (const row of rows) {
    const tr = elt("tr", body);
    if (rowId) tr.id = rowId(row);
    for (const value of row) elt("td", tr, value);
  }
}
const safe = (v) => n(v);

export function renderTechnical(
  root,
  { data, image, saved, t, names, label, preferredWall },
) {
  root.replaceChildren();
  const cover = elt("section", root);
  cover.className = "technical-cover";
  elt("div", cover, "BLINCKYBILL / STUDIO NEXT").className = "technical-kicker";
  elt("h2", cover, t("Technische tekening"));
  elt(
    "p",
    cover,
    t(
      saved
        ? "Van het opgeslagen ontwerp"
        : "Voorbeeld van het huidige ontwerp",
    ),
  );
  elt(
    "p",
    cover,
    `${n(data.w)} × ${n(data.d)} × ${n(data.h)} mm  ·  ${t("Breedte × diepte × hoogte")}`,
  ).className = "technical-measure";
  const grid = elt("div", cover);
  grid.className = "technical-grid";
  const floor = elt("figure", grid);
  elt("figcaption", floor, t("Plattegrond met maten"));
  const hasUpper = layerPlan(floor, root, { data, names, t });
  const perspective = elt("figure", grid);
  elt("figcaption", perspective, t("3D-weergave"));
  if (image) {
    const img = elt("img", perspective);
    img.alt = t("3D-weergave van dit ontwerp");
    img.src = image;
  } else
    elt(
      "p",
      perspective,
      t("3D-opname niet beschikbaar. De 2D-tekening blijft bruikbaar."),
    );
  if (data.unassigned.length)
    elt(
      "p",
      cover,
      t("Niet tegen een wand; zie plattegrond") +
        ": " +
        data.unassigned.map((id) => "#" + id).join(", ") +
        ".",
    );
  if (
    data.plan.some((p) => p.aboveCeiling) ||
    data.walls.some((w) => w.surfaces.some((p) => p.top > w.height))
  )
    elt(
      "p",
      cover,
      t("Let op: een onderdeel komt boven de ingestelde kamerhoogte."),
    ).className = "technical-warning";
  elt(
    "p",
    cover,
    t(
      "Ontwerpmaten, geen zaaglijst of installatieadvies. Meet vóór bestelling en montage opnieuw na.",
    ),
  );
  if (hasUpper) {
    const sheet = elt("section", root);
    sheet.className = "technical-upper-print";
    elt("h3", sheet, t("Plattegrond met maten") + " · " + t(planNames.upper));
    elt(
      "p",
      sheet,
      t(
        "Op het plan: kastbreedte × diepte in mm. Kies een kastnummer voor alle maten.",
      ),
    );
    plan(sheet, data, names, t, "upper");
  }
  const tabs = elt("nav", root);
  tabs.className = "technical-tabs";
  tabs.setAttribute("aria-label", t("Wand kiezen"));
  const filled = (w) => w.parts.length || w.openings.length;
  const active =
    preferredWall ?? data.walls.find(filled)?.wall ?? data.walls[0].wall;
  const views = new Map(),
    buttons = new Map();
  function activate(key) {
    for (const [w, view] of views) view.dataset.active = String(w === key);
    for (const [w, b] of buttons)
      b.setAttribute("aria-pressed", String(w === key));
    root.dataset.wall = key;
  }
  for (const w of data.walls) {
    const b = elt("button", tabs, t(names[w.wall]));
    b.type = "button";
    b.dataset.wall = w.wall;
    buttons.set(w.wall, b);
    b.onclick = () => activate(w.wall);
    const section = elt("section", root);
    section.className = "technical-elevation";
    section.dataset.wall = w.wall;
    section.dataset.filled = String(!!filled(w));
    views.set(w.wall, section);
    elt("h3", section, t("Wandaanzicht met maten") + " · " + t(names[w.wall]));
    const cabinetRows = elevation(section, w, t);
    if (cabinetRows.length)
      elt(
        "p",
        section,
        t(
          "Kastlabels: breedte × hoogte × diepte in mm. Smalle delen staan in de maattabel.",
        ),
      );
    const rows = cabinetRows.map((p) => [
      "#" + p.id,
      label(p.type),
      dimensionText(p.measures),
      safe(p.from),
      safe(p.to - p.from),
      safe(p.top - p.bottom),
      safe(p.bottom),
      safe(p.top),
    ]);
    for (const p of w.surfaces)
      rows.push([
        "",
        fName(p.kind, t),
        "—",
        safe(p.from),
        safe(p.to - p.from),
        safe(p.top - p.bottom),
        safe(p.bottom),
        safe(p.top),
      ]);
    for (const o of w.openings)
      rows.push([
        "G" + o.id,
        t(o.type === "door" ? "Deur" : "Raam"),
        "—",
        safe(o.from),
        safe(o.to - o.from),
        safe(o.top - o.bottom),
        safe(o.bottom),
        safe(o.top),
      ]);
    if (rows.length)
      table(
        section,
        t,
        [
          "Pos.",
          "Onderdeel",
          "B × H × D (mm)",
          "Van (mm)",
          "Breedte (mm)",
          "Hoogte (mm)",
          "Onderkant (mm)",
          "Bovenkant (mm)",
        ],
        rows,
      );
    else elt("p", section, t("Geen onderdelen tegen deze wand."));
  }
  const measures = elt("section", root);
  measures.id = "technicalMeasurements";
  measures.className = "technical-measurements";
  measures.tabIndex = -1;
  elt("h3", measures, t("Kastmaten"));
  elt(
    "p",
    measures,
    t(
      "Afmetingen van het onderdeel zelf, niet de hoogte vanaf de vloer. — = geen stukmaat bekend.",
    ),
  );
  if (data.plan.length) {
    const haveTotal = data.plan.some(
      (p) =>
        p.measures?.overallDepth !== null &&
        p.measures?.overallDepth !== undefined,
    );
    let columns = [
      "Pos.",
      "Onderdeel",
      "Breedte (mm)",
      "Hoogte (mm)",
      "Diepte (mm)",
    ];
    if (haveTotal) columns.push("Totale diepte (mm)");
    const rows = [...data.plan]
      .sort((a, b) => a.id - b.id)
      .map((p) => {
        let row = [
          "#" + p.id,
          label(p.type),
          p.measures?.w ?? "—",
          p.measures?.h ?? "—",
          p.measures?.d ?? "—",
        ];
        if (haveTotal) row.push(p.measures?.overallDepth ?? "—");
        return row;
      });
    table(
      measures,
      t,
      columns,
      rows,
      (row) => "technical-measure-" + row[0].slice(1),
    );
  } else elt("p", measures, t("Nog geen onderdelen in het ontwerp."));
  activate(active);
}
