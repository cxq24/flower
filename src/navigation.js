export const UI_VIEWS = [
  null,
  "lobby",
  "store",
  "market",
  "atlas",
  "records",
  "orders",
  "mine",
  "achievements",
  "ranking",
];
export function activeSection(state) {
  const view = state.ui.view;
  if (["store", "lobby"].includes(view)) return "home";
  if (view === "market" || (state.phase === "shop" && !view)) return "market";
  if (["mine", "atlas", "records", "achievements", "ranking"].includes(view))
    return "mine";
  return "orders";
}
export function selectSection(state, section) {
  if (!["home", "orders", "market", "mine"].includes(section)) return state;
  const n = JSON.parse(JSON.stringify(state));
  n.ui = {
    view:
      section === "home"
        ? "store"
        : section === "orders"
          ? state.phase === "home"
            ? "orders"
            : null
          : section,
    returnView: null,
  };
  return n;
}
export function normalizeNavigation(state) {
  if (
    state.ui.view === "lobby" ||
    (state.phase === "home" && state.ui.view === null)
  )
    state.ui = { view: "store", returnView: null };
  return state;
}
