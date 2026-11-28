import { makeLayout } from "./layout.js";
import { byWrap, byFlower } from "./data.js";
export const brandMark =
  '<span class="brand-mark"><svg aria-hidden="true" width="32" height="38" viewBox="0 0 32 38" fill="none"><path d="M16 18C-1-1 4 30 16 18C29 2 30 32 16 18C-2 13 28-3 16 18M16 18C18 24 17 30 13 36M16 28C9 21 5 26 16 28" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
export const icon = (name, size = 20) => {
  const paths = {
    home: "M3 11 12 3l9 8M5 10v11h14V10M9 21v-7h6v7",
    orders: "M6 3h12v18H6V3Zm3 5h6m-6 4h6m-6 4h4",
    user: "M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M4 21v-3a8 8 0 0 1 16 0v3",
    book: "M12 5Q7 2 2 4v16q5-2 10 1 5-3 10-1V4q-5-2-10 1v16",
    trophy:
      "M7 3h10v7a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4M12 15v5m-4 1h8",

    arrow: "M5 12h14M13 6l6 6-6 6",
    back: "M19 12H5m6-6-6 6 6 6",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    coin: "M12 8v8m-2-7h3a2 2 0 0 1 0 4h-2a2 2 0 0 0 0 4h3",
    check: "m5 12 4 4L19 6",
    leaf: "M5 20C2 8 10 3 21 3c0 10-5 18-16 17Zm1-2L16 8",
    bag: "M5 8h14l1 13H4L5 8Zm3 0V6a4 4 0 0 1 8 0v2",
    clock: "M12 6v6l4 2",
    alert:
      "M12 8v5m0 3h.01M10.3 3.7 2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z",
    lock: "M6 10h12v11H6V10Zm3 0V6a3 3 0 0 1 6 0v4",
    star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z",
    snow: "M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1",
    trash: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",
  };
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${name === "coin" || name === "clock" ? '<circle cx="12" cy="12" r="9"/>' : ""}<path d="${paths[name] || paths.leaf}"/></svg>`;
};
export function stemTransform(p) {
  return `translate(${p.x} ${p.y}) rotate(${p.r}) scale(1.12) translate(-65 -56)`;
}
export function bouquetArt(
  ids,
  wrap = "W01",
  label = "你亲手搭配的花束",
  layout = null,
  editable = false,
  selected = -1,
) {
  const color = byWrap(wrap)?.hex || "#d8b68d",
    positions =
      layout && layout.length === ids.length ? layout : makeLayout(ids.length);
  const flowers = ids
    .map(
      (id, i) =>
        `<g class="bouquet-stem ${selected === i ? "stem-selected" : ""}" data-stem="${i}" transform="${stemTransform(positions[i])}" ${editable ? `tabindex="0" role="button" aria-label="调整第${i + 1}枝${byFlower(id).name}"` : ""}><image href="./flowers/${id}.svg" xlink:href="./flowers/${id}.svg" width="130" height="190"/>${editable ? '<circle class="stem-handle" cx="65" cy="56" r="19" fill="transparent" stroke="currentColor" stroke-dasharray="3 3"/>' : ""}</g>`,
    )
    .join("");
  return `<svg class="bouquet-art ${editable ? "editable-bouquet" : ""}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 360 360" role="${editable ? "group" : "img"}" aria-label="${label}"><defs><filter id="bouquet-shadow"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".1"/></filter></defs><ellipse cx="180" cy="343" rx="77" ry="8" fill="#2c4937" opacity=".07"/><path d="M68 170 176 142 292 170 230 329 144 329Z" fill="${color}" opacity=".7"/>${flowers}<g class="paper-front"><path d="M68 170 184 236 292 170 230 329 144 329Z" fill="${color}"/><path d="M68 170 184 236 144 329M292 170 184 236 230 329M184 236 195 329" stroke="#685a43" stroke-opacity=".16" fill="none"/><path d="m120 264 119 1-5 14-109-1Z" fill="#476654"/><path d="M181 271Q140 239 144 263Q149 281 181 271Q217 244 220 265Q219 284 181 271M181 273 163 300M182 273 202 300" fill="none" stroke="#476654" stroke-width="6" stroke-linecap="round"/></g>${!ids.length ? '<text x="180" y="110" text-anchor="middle" fill="#758071" font-size="14">从一枝花开始</text>' : ""}</svg>`;
}
export function portrait(index = 0) {
  const colors = ["#d7b9a7", "#b0bdb0", "#c7b5cb", "#b6c3d1", "#d7c08c"];
  const bg = colors[index % 5];
  return `<svg class="portrait" viewBox="0 0 120 130" role="img" aria-label="客人插画"><path d="M14 130V103Q20 80 60 80t46 23v27" fill="${bg}"/><path d="M38 63 42 91q18 12 36 0l3-28" fill="#e8c8ad"/><ellipse cx="60" cy="48" rx="29" ry="34" fill="#efd3ba"/><path d="M30 49Q19 7 57 8q40-4 35 46L80 32Q60 44 39 29l-9 20" fill="#524b44"/><path d="M33 48q-11-3-7 10l9 7m52-17q11-3 7 10l-9 7" fill="#efd3ba"/><path d="M46 53h1m26 0h1" stroke="#55483f" stroke-width="3" stroke-linecap="round"/><path d="M57 68q5 4 10-1" stroke="#af746b" stroke-width="1.5" fill="none"/><path d="m42 89 18 17 18-17M60 106v24" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/></svg>`;
}
