import { byWrap } from "./data.js";
export const brandMark =
  '<span class="brand-mark"><svg aria-hidden="true" width="32" height="38" viewBox="0 0 32 38" fill="none"><path d="M16 18C-1-1 4 30 16 18C29 2 30 32 16 18C-2 13 28-3 16 18M16 18C18 24 17 30 13 36M16 28C9 21 5 26 16 28" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
export const icon = (name, size = 20) => {
  const paths = {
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
export function bouquetArt(ids, wrap = "W01", label = "你亲手搭配的花束") {
  const color = byWrap(wrap)?.hex || "#d8b68d";
  const slots = [
    [-26, -22, -28],
    [24, -16, 26],
    [-16, -45, -12],
    [17, -39, 12],
    [0, -16, 0],
  ];
  const flowers = ids
    .map((id, i) => {
      const [dx, dy, r] = slots[i];
      return `<g transform="translate(${180 + dx} ${225 + dy}) rotate(${r}) scale(1.05) translate(-65 -174)"><image href="./flowers/${id}.svg" xlink:href="./flowers/${id}.svg" width="130" height="190"/></g>`;
    })
    .join("");
  return `<svg class="bouquet-art${ids.length ? "" : " empty-art"}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 360 330" role="img" aria-label="${label}"><ellipse cx="180" cy="312" rx="76" ry="8" fill="#2c4937" opacity=".06"/><path d="M78 139 173 118 281 143 227 296 156 299Z" fill="${color}" opacity=".72"/><path d="M87 143 172 130 267 145" stroke="#fff" opacity=".5" fill="none"/>${flowers}<path d="M78 143 182 212 281 143 226 298 157 298Z" fill="${color}"/><path d="M78 143 182 212 157 298M281 143 182 212 226 298" stroke="#574c3d" opacity=".13" fill="none"/><path d="M182 212 194 298" stroke="#fff" opacity=".2"/><path d="m129 233 103 1-5 14-94-1Z" fill="#476654"/><path d="M179 241Q139 212 144 236Q150 251 179 241Q211 216 216 235Q218 251 179 241" fill="none" stroke="#476654" stroke-width="6" stroke-linecap="round"/><path d="m180 240-19 29m20-27 15 25" stroke="#476654" stroke-width="6" stroke-linecap="round"/>${!ids.length ? '<path d="M161 97q19-24 38 0m-35-7 16-25 17 25" stroke="#a3b1a0" stroke-width="2" stroke-dasharray="4 5" fill="none"/><text x="180" y="127" text-anchor="middle" fill="#758071" font-size="13">等一束你的花</text>' : ""}</svg>`;
}
export function portrait(index = 0) {
  const colors = ["#d7b9a7", "#b0bdb0", "#c7b5cb", "#b6c3d1", "#d7c08c"];
  const bg = colors[index % 5];
  return `<svg class="portrait" viewBox="0 0 120 130" role="img" aria-label="客人插画"><path d="M14 130V103Q20 80 60 80t46 23v27" fill="${bg}"/><path d="M38 63 42 91q18 12 36 0l3-28" fill="#e8c8ad"/><ellipse cx="60" cy="48" rx="29" ry="34" fill="#efd3ba"/><path d="M30 49Q19 7 57 8q40-4 35 46L80 32Q60 44 39 29l-9 20" fill="#524b44"/><path d="M33 48q-11-3-7 10l9 7m52-17q11-3 7 10l-9 7" fill="#efd3ba"/><path d="M46 53h1m26 0h1" stroke="#55483f" stroke-width="3" stroke-linecap="round"/><path d="M57 68q5 4 10-1" stroke="#af746b" stroke-width="1.5" fill="none"/><path d="m42 89 18 17 18-17M60 106v24" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/></svg>`;
}
