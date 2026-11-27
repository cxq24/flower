export const SHAPES = ["自然散束", "圆形花束", "高低错落"];
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export function makeLayout(count, shape = "自然散束") {
  const natural = [
    [140, 72, -15],
    [217, 76, 16],
    [179, 51, -2],
    [109, 113, -24],
    [248, 112, 23],
    [150, 120, -10],
    [210, 125, 11],
    [181, 95, 0],
    [181, 153, 0],
  ];
  const round = [
    [133, 83, -16],
    [225, 83, 17],
    [180, 57, 0],
    [111, 126, -24],
    [250, 126, 24],
    [145, 135, -12],
    [217, 139, 12],
    [180, 103, 0],
    [180, 158, 0],
  ];
  const tall = [
    [165, 42, -6],
    [215, 76, 16],
    [128, 92, -18],
    [181, 104, 0],
    [244, 124, 24],
    [110, 139, -22],
    [151, 147, -10],
    [210, 154, 11],
    [180, 174, 0],
  ];
  const points =
    shape === "圆形花束" ? round : shape === "高低错落" ? tall : natural;
  const result = points
    .slice(0, Math.min(count, points.length))
    .map(([x, y, r]) => ({ x, y, r }));
  for (let i = points.length; i < count; i++) {
    const j = i - points.length,
      a = j * 2.3999632297,
      ring = 42 + (j % 3) * 16;
    result.push({
      x: clamp(Math.round(180 + Math.cos(a) * ring), 80, 280),
      y: clamp(
        Math.round(
          (shape === "高低错落" ? 100 : 105) + Math.sin(a) * ring * 0.7,
        ),
        40,
        185,
      ),
      r: Math.round(Math.cos(a) * 18),
    });
  }
  return result;
}
export function validLayout(layout, count) {
  return (
    Array.isArray(layout) &&
    layout.length === count &&
    layout.every(
      (p) =>
        p &&
        Number.isFinite(p.x) &&
        p.x >= 65 &&
        p.x <= 295 &&
        Number.isFinite(p.y) &&
        p.y >= 32 &&
        p.y <= 190 &&
        Number.isFinite(p.r) &&
        Math.abs(p.r) <= 50,
    )
  );
}
