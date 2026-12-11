const toMm = (n) => (Number.isFinite(n) ? Math.round(n * 10000) / 10 : null);

// Use dimensions in the cabinet's own axes, independent of room rotation,
// plinth, elevation cropping, or which wall displays this cabinet.
export function cabinetMeasures(
  [width, height, depth],
  { kind, overallDepthMm } = {},
) {
  const d = kind === "filler" ? null : toMm(depth);
  return {
    w: toMm(width),
    h: toMm(height),
    d,
    overallDepth:
      d !== null && Number.isFinite(overallDepthMm) && overallDepthMm > d
        ? overallDepthMm
        : null,
  };
}
export function dimensionText(m, separator = " × ") {
  return m ? [m.w, m.h, m.d].map((n) => n ?? "—").join(separator) : "";
}
