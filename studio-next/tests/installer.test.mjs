import test from "node:test";
import assert from "node:assert/strict";
import {
  fitWall,
  wallRun,
  describeWall,
  validInstaller,
} from "../installer.js";
const room = { w: 3.5, d: 3.5 };
const pieces = Array.from({ length: 5 }, (_, i) => ({
  id: i + 1,
  type: "base60",
  w: 0.6,
  h: 0.72,
  d: 0.56,
  y: 0.12,
  endSupport: true,
  x: (300 + i * 600) / 1000 - room.w / 2,
  z: -room.d / 2 + 0.28,
  r: 0,
}));
test("3100–3000 creates two distinct 50mm fillers", () => {
  const result = fitWall(room, "back", pieces, 0, 3100);
  assert.deepEqual(
    result.ends.map((p) => p.size),
    [
      [0.05, 0.72, 0.56],
      [0.05, 0.72, 0.56],
    ],
  );
  assert.ok(Math.abs(result.moves[0].x + 1.4) < 1e-8);
  assert.ok(Math.abs(result.moves[4].x - 1) < 1e-8);
});
test("odd millimetre deterministic; no phantom panels for exact fit", () => {
  assert.equal(fitWall(room, "back", pieces, 0, 3101).right, 51);
  assert.equal(fitWall(room, "back", pieces, 0, 3101).left, 50);
  assert.deepEqual(fitWall(room, "back", pieces, 0, 3000).ends, [null, null]);
});
test("custom start and asymmetric fillers reject impossible bounds and width", () => {
  const p = fitWall(room, "back", pieces, 125, 3225, 30);
  assert.equal(p.left, 30);
  assert.equal(p.right, 70);
  assert.equal(fitWall(room, "back", pieces, 0, 3100, 101).error, "offset");
  assert.equal(fitWall(room, "back", pieces, 0, 2999).error, "short");
  assert.equal(fitWall(room, "back", pieces, 0, 3501).error, "bounds");
  assert.equal(fitWall(room, "back", pieces, 0, 3100.4).error, "bounds");
});
test("all four walls project inside-facing left-to-right correctly", () => {
  for (const [wall, r] of [
    ["back", 0],
    ["left", 1],
    ["front", 2],
    ["right", 3],
  ]) {
    const fit = fitWall(room, wall, pieces, 0, 3100);
    const fitted = pieces.map((p, i) => ({ ...p, ...fit.moves[i] }));
    assert.deepEqual(
      wallRun(room, wall, fitted, 3).map((p) => p.id),
      [1, 2, 3, 4, 5],
    );
    assert.ok(fitted.every((p) => p.r === r));
  }
});
test("only touches within a millimetre; island or unrelated separated row are not moved", () => {
  const disconnected = pieces.map((p) => (p.id === 2 ? { ...p, z: 0 } : p));
  assert.deepEqual(
    wallRun(room, "back", disconnected, 1).map((p) => p.id),
    [1],
  );
  assert.deepEqual(
    wallRun(room, "back", disconnected, 4).map((p) => p.id),
    [3, 4, 5],
  );
  assert.equal(wallRun(room, "back", disconnected, 2).length, 0);
  const c = [{ ...pieces[0], endSupport: false }, ...pieces.slice(1)];
  assert.equal(fitWall(room, "back", c, 0, 3100).error, "run");
});
test("installer uses exact geometry and stable part IDs; detects stale moved pieces", () => {
  const fit = fitWall(room, "back", pieces, 0, 3100);
  const moved = pieces.map((p, i) => ({ ...p, ...fit.moves[i] }));
  const models = [
    ...moved,
    ...fit.ends.map((p, i) => ({ ...p, type: "fitFiller", id: 10 + i })),
  ];
  const run = {
    from: 0,
    to: 3100,
    left: 50,
    ids: pieces.map((p) => p.id),
    ends: [10, 11],
    revision: 1,
  };
  const data = {
    runs: { back: run },
    checks: { hood: "todo", handles: "checked" },
  };
  assert.ok(validInstaller(data));
  assert.equal(
    validInstaller({ runs: { back: run, left: run }, checks: {} }),
    false,
  );
  assert.equal(validInstaller({ runs: {}, checks: { hood: "done?" } }), false);
  const sheet = describeWall(room, "back", run, models, moved);
  assert.deepEqual(
    sheet.rows.map((r) => [r.id, r.x, r.w]),
    [
      [10, 0, 50],
      [1, 50, 600],
      [2, 650, 600],
      [3, 1250, 600],
      [4, 1850, 600],
      [5, 2450, 600],
      [11, 3050, 50],
    ],
  );
  assert.equal(
    describeWall(
      room,
      "back",
      run,
      models.filter((p) => p.id !== 11),
      moved,
    ),
    null,
  );
  models[0].x += 0.001;
  assert.equal(describeWall(room, "back", run, models, moved), null);
});
