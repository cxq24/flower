// Native rectangles are container coordinates. Align beside the capsule, never below it twice.
export function headerLayout(info) {
  const width = Number.isFinite(info.windowWidth) ? info.windowWidth : 390;
  const safeTop = Math.max(0, Number(info.safeArea && info.safeArea.top) || 0),
    menu = info.menuButtons || {};
  const valid = (r) =>
    r &&
    [r.left, r.top, r.right, r.bottom, r.width, r.height].every(
      Number.isFinite,
    ) &&
    r.width > 0 &&
    r.height > 0;
  const rects = valid(menu.capsule)
    ? [menu.capsule]
    : [menu.back, menu.me, menu.share].filter(valid);
  const align = rects.find((r) => r.left >= width / 2) || rects[0];
  const height = align ? Math.max(36, Math.min(44, align.height)) : 44;
  const top = align
    ? Math.max(safeTop, align.top + (align.height - height) / 2)
    : safeTop;
  const left = rects
    .filter((r) => r.left < width / 2)
    .reduce((n, r) => Math.max(n, r.right + 8), 16);
  const right = rects
    .filter((r) => r.left >= width / 2)
    .reduce((n, r) => Math.max(n, width - r.left + 8), 16);
  return {
    top,
    height,
    left,
    right,
    bottom: Math.max(
      0,
      (info.windowHeight || 0) -
        ((info.safeArea && info.safeArea.bottom) || info.windowHeight || 0),
    ),
  };
}
