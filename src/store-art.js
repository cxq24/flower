import { DECOR, byDecor } from "./data.js";
export function decorDrawing(type) {
  const leaves =
    '<path d="M0 0V-44M0-12-14-29M0-20 13-36" fill="none" stroke="#6d8b70" stroke-width="2"/><ellipse cx="-11" cy="-32" rx="10" ry="5" fill="#91a68a" transform="rotate(30 -11 -32)"/><ellipse cx="11" cy="-38" rx="10" ry="5" fill="#7e9b80" transform="rotate(-35 11 -38)"/><ellipse cx="0" cy="-47" rx="6" ry="10" fill="#a1b394"/>';
  const shapes = {
    plant: `${leaves}<path d="M-15-12h30L11 8h-22Z" fill="#c89579"/><path d="M-16-13h32v5h-32Z" fill="#d8af93"/>`,
    frame:
      '<rect x="-25" y="-38" width="50" height="52" rx="2" fill="#c5a17d"/><rect x="-20" y="-33" width="40" height="42" fill="#faf6e8"/><path d="M0-1V-22M0-10-8-17M0-16 8-25" stroke="#769278" stroke-width="2"/><circle cx="0" cy="-24" r="6" fill="#d7a4ab"/>',
    rug: '<ellipse cy="-3" rx="52" ry="16" fill="#cda991"/><ellipse cy="-3" rx="43" ry="11" fill="none" stroke="#e7cbb2" stroke-width="2"/><path d="M-40-3h80" stroke="#b88f73" stroke-dasharray="3 5"/>',
    lights:
      '<path d="M-72-24Q0 15 72-24" fill="none" stroke="#8d8c71"/><g fill="#e8c772" stroke="#c6a466"><circle cx="-52" cy="-14" r="4"/><circle cx="-27" cy="-5" r="4"/><circle cx="0" cy="-3" r="4"/><circle cx="27" cy="-5" r="4"/><circle cx="52" cy="-14" r="4"/></g>',
    chair:
      '<path d="M-19-8V-42q19-12 38 0v34M-18-9l-5 24M18-9l5 24" stroke="#a78260" stroke-width="5" fill="none"/><path d="M-23-8h46v8h-46Z" fill="#b49d7c"/><path d="M-13-37v22m13-25v25m13-22v22" stroke="#cbb697" stroke-width="3"/>',
    vase: `<g transform="scale(.7)">${leaves}</g><path d="M-8-13h16q-2 8 5 16q3 12-13 13q-16-1-13-13q7-8 5-16" fill="#b6c7c1" fill-opacity=".85" stroke="#8ba9a0"/><circle cx="-8" cy="-26" r="7" fill="#dfb0b6"/>`,
    sign: '<path d="m-18-45-6 62m42-62 6 62" stroke="#a68762" stroke-width="5"/><rect x="-24" y="-47" width="48" height="53" rx="3" fill="#456352" stroke="#b59870" stroke-width="4"/><text x="0" y="-25" font-size="9" text-anchor="middle" fill="#f1edcf">今日有花</text><path d="M-13-13h26m-21 6h16" stroke="#e7e7cb"/>',
    basket:
      '<path d="M-17-15Q-20-48 0-48t17 33" fill="none" stroke="#a48c64" stroke-width="3"/><path d="M-25-16h50L19 11h-38Z" fill="#c5ad83"/><path d="M-18-9h36m-33 7h30m-27 7h24" stroke="#e0cba9" stroke-width="2"/><circle cx="-11" cy="-24" r="9" fill="#d7a0ad"/><circle cx="9" cy="-28" r="10" fill="#e6cd81"/>',
    clock:
      '<circle cy="-13" r="25" fill="#d7c6a8"/><circle cy="-13" r="21" fill="#f6f0df"/><path d="M0-28v15l10 6" stroke="#5a6d5a" stroke-width="2" fill="none"/><path d="M0-32v3m19 16h-3M0 6V3m-19-16h3" stroke="#9ba58e"/>',
    shelf:
      '<path d="M-26 15V-65h52v80M-26-38h52m-52 27h52m-52 26h52" stroke="#ad9170" stroke-width="4" fill="none"/><g transform="translate(-10 -48) scale(.36)">' +
      leaves +
      '</g><path d="M-18-48h17l-2 9h-13Z" fill="#d3ac91"/><circle cx="13" cy="-20" r="7" fill="#bcb2cd"/><path d="M8-14h10v4H8" fill="#b4c3ba"/><path d="M-15 0h29v12h-29Z" fill="#d6c9ae"/>',
    cat: '<path d="M-14-15-18-34l14 7q5-2 10 0l13-7-4 20q12 29-15 29t-14-30" fill="#d2bba1" stroke="#b79c80"/><path d="M-6-11h1m11 0h1m-3 6-3 3-3-3M12 13Q35 12 26-2" stroke="#7c7561" stroke-width="2" fill="none"/>',
    garland:
      '<path d="M-30-40Q13-22 25 11M-9-25Q-21-2-16 21" stroke="#799774" stroke-width="2" fill="none"/><g fill="#97ad88"><ellipse cx="-22" cy="-34" rx="12" ry="6"/><ellipse cx="-5" cy="-23" rx="11" ry="6"/><ellipse cx="14" cy="-12" rx="11" ry="6" transform="rotate(35 14 -12)"/><ellipse cx="24" cy="5" rx="7" ry="11"/><ellipse cx="-15" cy="4" rx="7" ry="12"/></g>',
  };
  return shapes[type] || shapes.plant;
}
export function storeArt(state, editing = false, selected = null) {
  const level = state.growth.level;
  const props = state.store.placements
    .slice()
    .sort((a, b) => a.y - b.y)
    .map(
      (p) =>
        `<g class="decor-prop ${selected === p.id ? "decor-selected" : ""}" data-decor="${p.id}" transform="translate(${p.x} ${p.y})" ${editing ? `tabindex="0" role="button" aria-label="移动${byDecor(p.id).name}"` : ""}>${editing ? '<rect class="decor-hit" x="-28" y="-55" width="56" height="72" rx="4" fill="transparent"/>' : ""}${decorDrawing(byDecor(p.id).type)}</g>`,
    )
    .join("");
  return `<svg class="store-art ${editing ? "editing-store" : ""}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 350" role="${editing ? "group" : "img"}" aria-label="你的花店，等级${level}"><ellipse cx="222" cy="330" rx="190" ry="12" fill="#42583e" opacity=".08"/><path d="M26 107 225 52 414 108v201H26Z" fill="#e5ddc9"/><path d="M35 112h370v189H35Z" fill="#eee9d9"/><path d="M35 301h370v15H35Z" fill="#bfa584"/><path d="M35 282h370v19H35Z" fill="#d4c0a0"/><path d="M35 282 77 260h282l46 22" fill="#e2d4b9"/><rect x="56" y="130" width="190" height="112" fill="#adc3b4" stroke="#9c9f82" stroke-width="7"/><path d="M151 133v105M59 185h185" stroke="#e6e7d5" stroke-width="4"/><path d="m67 141 71 0-71 57m97-57h60l-60 56" fill="#f1f3de" opacity=".3"/><rect x="276" y="127" width="101" height="154" rx="2" fill="#7d9984" stroke="#9c9f82" stroke-width="6"/><rect x="286" y="137" width="81" height="94" fill="#c2d0bf"/><path d="M294 143v78" stroke="#e9edda" stroke-width="3"/><circle cx="361" cy="249" r="3" fill="#d9bb7c"/><path d="M81 244h151v15H81Zm10 15h8v22h-8m117-22h8v22h-8" fill="#ab8e6d"/><path d="M45 109h350" stroke="#c3b092" stroke-width="4"/>${level >= 2 ? '<path d="M43 105h354l15 34H28Z" fill="#7e9a7a"/><path d="M60 105 48 139h29l9-34m43 0-4 34h30l1-34m43 0 3 34h30l-6-34m44 0 10 34h30l-13-34m44 0 16 34h27l-18-34" fill="#e9e5cf"/><path d="M28 139h384v9q-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-30 0-15 14-24 0Z" fill="#819b7c"/>' : ""}<rect x="148" y="66" width="144" height="35" rx="3" fill="${level >= 3 ? "#496b53" : "#d2bea0"}"/><text x="220" y="89" text-anchor="middle" fill="${level >= 3 ? "#f7f0d8" : "#5e7159"}" font-family="serif" font-size="14" letter-spacing="3">奇怪订单花店</text>${level >= 5 ? '<path d="M47 211h35v5H47m4 0v48m27-48v48m-27-24h27" stroke="#957e60" stroke-width="3"/>' : ""}${level >= 8 ? '<rect x="387" y="164" width="15" height="79" fill="#b3c8b9" stroke="#a3a78b" stroke-width="3"/>' : ""}${level >= 12 ? '<path d="M81 240h151v9H81" fill="#c2a981"/>' : ""}${state.fridge ? '<rect x="237" y="214" width="29" height="58" rx="2" fill="#b8c7c0" stroke="#8daba0"/><path d="M240 235h23m-18-12v7" stroke="#eef2e7"/>' : ""}${props}</svg>`;
}
