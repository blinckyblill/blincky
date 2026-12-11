import { cornerLegDepth } from "./geometry.js";

export const TRIMMED_CORNER_TYPE = "cornerInset90";
export const DEFAULT_CORNER_TRIM = Object.freeze({ a: 50, b: 50 }); // Editable schematic widths, not fitting specs.

export function cornerTrim(item, [w, h, d]) {
  if (item?.type !== TRIMMED_CORNER_TYPE) return null;
  const measures = item.cornerTrim ?? DEFAULT_CORNER_TRIM;
  if (
    !measures ||
    Object.keys(measures).length !== 2 ||
    ![measures.a, measures.b].every((v) => Number.isInteger(v) && v >= 25)
  )
    return null;
  const leg = cornerLegDepth(w, d);
  const a = measures.a / 1000,
    b = measures.b / 1000;
  if (w - leg - a < 0.039999 || d - leg - b < 0.039999) return null;
  return { a, b, leg, doorA: w - leg - a, doorB: d - leg - b, height: h };
}

export function validCornerTrim(item, dims) {
  if (item.type !== TRIMMED_CORNER_TYPE) return item.cornerTrim === undefined;
  if (item.cornerTrim === null) return false;
  return !!cornerTrim(item, dims);
}

// Two matching-height panels butt together inside the notch. The B face is
// shortened by the visual board thickness at the joint (the combined outline
// still keeps the intended width). No sharp diagonal panel or seam overlaps.
export function cornerTrimFaces(fit, [w, h, d]) {
  const { leg, a, b, doorA, doorB } = fit;
  const face = 0.022; // Generic 3D only; not a measured or exported thickness.
  const x = leg - w / 2,
    z = leg - d / 2,
    gap = 0.003;
  return {
    a: { w: a, d: face, x: x + a / 2, z: z + face / 2 },
    b: { w: face, d: b - face, x: x + face / 2, z: z + (face + b) / 2 },
    doorA: {
      w: doorA - 2 * gap,
      d: face,
      x: x + a + doorA / 2,
      z: z + face / 2,
      turn: 0,
      span: doorA,
    },
    doorB: {
      w: face,
      d: doorB - 2 * gap,
      x: x + face / 2,
      z: z + b + doorB / 2,
      turn: 1,
      span: doorB,
    },
  };
}
