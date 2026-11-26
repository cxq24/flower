import { FLOWERS, WRAPS, UPGRADES, byFlower, byWrap } from "./data.js";
import {
  clone,
  freshState,
  total,
  violations,
  legality,
  delivery,
  advance,
  nextDay,
  buy,
} from "./game.js";
import { platformStorage, SaveStore, clientVersion } from "./storage.js";
import { icon, bouquetArt, portrait, brandMark } from "./art.js";
const root = document.getElementById("app"),
  announcer = document.getElementById("announcer");
let state,
  store,
  busy = false,
  pending = 0,
  saveIssue = "",
  recovery = "",
  feedbackTimer = null,
  shelf = "flowers",
  toastTimer = null,
  booting = false;
let renderedPhase = null;
const demo = !!window.__FLORIST_DEMO__;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const button = (action, text, kind = "primary", extra = "") =>
  `<button class="button ${kind}" data-action="${action}" ${extra}>${text}</button>`;
const money = (n) =>
  `<span class="money">${icon("coin", 17)}<span>${n}</span></span>`;
const heading = (eyebrow, title, sub = "") =>
  `<div class="page-heading"><p class="eyebrow">${eyebrow}</p><h1 tabindex="-1">${title}</h1>${sub ? `<p class="subtitle">${sub}</p>` : ""}</div>`;
function say(text) {
  announcer.textContent = "";
  setTimeout(() => {
    announcer.textContent = text;
  }, 0);
}
function toast(text) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2100);
}
function status() {
  return `<div class="save-status ${saveIssue ? "save-failed" : ""}" role="status">${saveIssue ? icon("alert", 12) : pending ? '<span class="saving-dot"></span>' : icon("check", 12)}<span>${saveIssue ? "尚未保存" : pending ? "正在保存…" : "进度已保存"}</span></div>`;
}
function header() {
  return `<header class="topbar"><div class="brand">${brandMark}<span>奇怪订单花店<small>第 ${state.day} 天 · ${state.phase === "home" ? "准备营业" : state.phase === "result" || state.phase === "shop" ? "今日打烊" : "营业中"}</small></span></div><div class="header-right">${money(state.coins)}${status()}</div></header>`;
}
function notice() {
  return `${saveIssue ? `<aside class="save-banner" role="alert"><p>${esc(saveIssue)}</p>${button("retry-save", "重试保存", "small")}</aside>` : ""}${recovery ? `<aside class="recovery-banner" role="status">${esc(recovery)}</aside>` : ""}`;
}
function home() {
  return `<main class="home screen">${heading("今日开门，照常接住小心事", "今天，会遇到<br>什么奇怪订单？")}<div class="home-stage"><span class="stage-seal">花不多<br>心意刚好</span>${bouquetArt(["F02", "F03", "F05", "F01", "F04"], "W01", "花店的一束原创插画花束")}<span class="stage-scribble">给没说出口的话<br>找一点颜色。</span></div><div class="day-slip"><span class="slip-number">${String(state.day).padStart(2, "0")}</span><div><strong>第 ${state.day} 天的营业</strong><p>${state.orders.length} 位客人，几束花，一点小故事。</p></div>${icon("leaf", 27)}</div><div class="home-bottom">${button("open", `把门打开 ${icon("arrow")}`)}<p class="quiet">一局约两分钟 · 不着急，慢慢配</p></div></main>`;
}
function rules(order, compact = false) {
  return `<div class="order-rules ${compact ? "compact" : ""}"><div class="rule"><span>场合</span><strong>${esc(order.occasion)}</strong></div><div class="rule"><span>气质</span><strong>${esc(order.mood)}</strong></div><div class="rule wide"><span>禁忌</span><strong>${order.bans.length ? order.bans.map((b) => `<span class="ban">${esc(b)}</span>`).join("") : "没有特别禁忌"}</strong></div>${!compact ? `<div class="rule wide budget-rule"><span>预算 <small>含包装</small></span><strong>${money(order.budget)}</strong></div>` : ""}</div>`;
}
function reception() {
  const o = state.orders[state.orderIndex];
  return `<main class="reception screen">${heading(`第 ${state.orderIndex + 1} / ${state.orders.length} 位客人`, o.rare ? "这么晚，还有一位客人" : "叮铃，有客人来了。")}<div class="customer-intro">${portrait(o.id)}<div><h2>${esc(o.name)}</h2><p>${esc(o.look)}</p>${o.rare ? '<span class="rare-label">深夜订单</span>' : ""}</div></div><blockquote class="dialogue">“${esc(o.line)}”</blockquote><section class="order-note"><div class="note-top"><span>这一单的小心愿</span><span class="note-pin"></span></div>${rules(o)}</section><div class="bottom-action">${button("arrange", `去配一束花 ${icon("arrow")}`)}<p class="quiet">${state.day === 1 && state.orderIndex === 0 ? "点选 3–5 枝花，预算内就能交货。" : "限制会留在配花台上，不用背下来。"}</p></div></main>`;
}
function flowerShelf() {
  return `<div class="flower-grid" role="group" aria-label="花材货架">${FLOWERS.filter(
    (f) => state.unlocked.includes(f.id),
  )
    .map((f) => {
      const count = state.bouquet.filter((id) => id === f.id).length,
        cold = f.cold && !state.fridge;
      return `<button class="flower-item ${count ? "selected" : ""}" data-action="add" data-id="${f.id}" aria-label="添加${f.name}，${f.price}金币${cold ? "，需冷藏柜" : ""}" ${cold || state.bouquet.length === 5 ? "disabled" : ""}><img src="./flowers/${f.id}.svg" alt="" draggable="false"><span class="flower-info"><strong>${f.name}</strong><small>${cold ? "需冷藏柜" : `${f.price} 金币`}</small></span><span class="flower-add">${cold ? icon("lock", 14) : count ? `<span>${count}</span>` : icon("plus", 15)}</span></button>`;
    })
    .join("")}</div>`;
}
function wrapShelf() {
  return `<div class="wrap-grid" role="group" aria-label="包装货架">${WRAPS.filter(
    (w) => state.unlocked.includes(w.id),
  )
    .map(
      (w) =>
        `<button class="wrap-item ${state.wrap === w.id ? "selected" : ""}" data-action="wrap" data-id="${w.id}" aria-pressed="${state.wrap === w.id}"><span class="paper-swatch" style="background:${w.hex}">${state.wrap === w.id ? icon("check", 18) : ""}</span><strong>${w.name}</strong><small>${w.price} 金币</small></button>`,
    )
    .join("")}</div>`;
}
function arrange() {
  const o = state.orders[state.orderIndex],
    cost = total(state.bouquet, state.wrap),
    bad = violations(o, state.bouquet, state.wrap),
    invalid = legality(state),
    over = cost > o.budget;
  return `<main class="arrange screen"><section class="compact-note" aria-label="订单要求"><div class="compact-top"><strong>${esc(o.name)}的订单</strong><span>${state.orderIndex + 1} / ${state.orders.length}</span></div>${rules(o, true)}</section><section class="arrange-stage" aria-label="配花预览"><div class="budget ${over ? "over" : ""}"><span>总价 / 预算</span><strong>${cost}<small> / ${o.budget}</small></strong><div class="budget-track"><i style="width:${Math.min(100, (cost / o.budget) * 100)}%"></i></div><small>已含${esc(byWrap(state.wrap).name)}</small></div>${bouquetArt(state.bouquet, state.wrap)}<span class="bouquet-count">${state.bouquet.length} / 5 枝</span></section><div class="picked" aria-label="已选花枝">${state.bouquet.length ? state.bouquet.map((id, i) => `<button class="picked-flower" data-action="remove" data-index="${i}" aria-label="移除第${i + 1}枝${byFlower(id).name}"><span>${byFlower(id).name}</span>${icon("minus", 12)}</button>`).join("") : '<span class="picked-empty">从下面挑花，可以选重复的花材。</span>'}</div><div class="arrange-message ${over ? "warning" : bad.length ? "caution" : ""}" role="status">${over ? `${icon("alert", 14)} 超预算 ${cost - o.budget} 金币，请减一点` : bad.length ? `${icon("alert", 14)} 未满足：${bad.map(esc).join("、")}，仍可交货` : state.bouquet.length === 5 ? "花束满啦，想换花可点上方单枝移除。" : state.bouquet.length < 3 ? `再挑 ${3 - state.bouquet.length} 枝，就可以交货了。` : "这束花可以交货了，也可以再添一点。"}</div><section class="shelf"><div class="shelf-tabs" role="tablist" aria-label="货架分类"><button id="tab-flowers" role="tab" aria-selected="${shelf === "flowers"}" aria-controls="shelf-panel" data-action="shelf" data-tab="flowers">花材 <small>${FLOWERS.filter((f) => state.unlocked.includes(f.id)).length}</small></button><button id="tab-wraps" role="tab" aria-selected="${shelf === "wraps"}" aria-controls="shelf-panel" data-action="shelf" data-tab="wraps">包装 <small>${WRAPS.filter((w) => state.unlocked.includes(w.id)).length}</small></button><span>每一枝，都算心意</span></div><div class="shelf-content" id="shelf-panel" role="tabpanel" aria-labelledby="tab-${shelf}">${shelf === "flowers" ? flowerShelf() : wrapShelf()}</div></section><footer class="arrange-footer">${button("clear", `${icon("trash", 17)} 重配`, "secondary", state.bouquet.length ? "" : "disabled")}${button("deliver", `${busy ? "正在交货…" : "交给客人"} ${icon("arrow", 19)}`, "primary", invalid || busy || pending || saveIssue ? "disabled" : "")}<p>${invalid || "花束已准备好，让客人看看吧。"}</p></footer></main>`;
}
function feedback() {
  const r = state.results[state.results.length - 1];
  return `<main class="feedback screen">${heading("这一束，已经送到", r.stars >= 4 ? "有些心意，被看见了。" : "花有花的想法。")}<div class="feedback-stage">${bouquetArt(r.bouquet, r.wrap)}</div><div class="stars" aria-label="${r.stars}星评价">${Array.from({ length: 5 }, (_, i) => `<span class="${i < r.stars ? "filled" : ""}">${icon("star", 24)}</span>`).join("")}</div><blockquote class="feedback-quote">“${esc(r.review)}”</blockquote><p class="review-author">—— ${esc(r.name)}</p><div class="income-slip"><span>这一单收到</span><strong>+ ${r.income} <small>金币</small></strong>${r.bonus ? "<small>含深夜订单奖励 +20</small>" : ""}</div><div class="bottom-action">${button("advance", `${state.orderIndex === state.orders.length - 1 ? "挂上打烊牌" : "接待下一位"} ${icon("arrow")}`, "primary", pending || saveIssue ? "disabled" : "")}<p class="quiet">稍后自动继续 · 进度已随订单保存</p></div></main>`;
}
function result() {
  const s = state.lastSummary;
  return `<main class="result screen"><div class="result-heading"><p class="eyebrow">奇怪订单花店 · 第 ${s.day} 天</p><h1 tabindex="-1">今天的心事，<br>都包进花里了。</h1><span class="closing-stamp">今日<br>打烊</span></div><div class="result-stage">${bouquetArt(s.bouquet, s.wrap, "今天得分最高的完整花束")}</div><div class="receipt"><div class="receipt-stats"><div><span>今日营业额</span><strong>${s.income}<small>金币</small></strong></div><div><span>口袋里的金币</span><strong>${state.coins}<small>金币</small></strong></div></div><div class="receipt-review"><span>今日最有个性的一句</span><blockquote>“${esc(s.review)}”</blockquote>${s.rare ? '<small class="rare-label">今晚还接住了一份深夜订单</small>' : ""}</div><div class="receipt-bottom"><span>${state.results.length} 束花 · ${state.results.length} 份小心事</span><span>明天见，主理人。</span></div></div><div class="result-actions">${button("shop", `${icon("bag", 18)} 升级小店`, "secondary")}${button("next-day", `下一天 ${icon("arrow", 18)}`)}</div></main>`;
}
function shop() {
  return `<main class="shop screen"><div class="shop-heading">${button("back-result", `${icon("back", 17)} 返回`, "text")}${heading("让小店，多一点可能", "添一点新的心意。", "解锁立即生效，不消耗营业天数。")}</div><div class="shop-list">${[
    "flowers",
    "wraps",
    "fridge",
  ]
    .map((category) => {
      const items = UPGRADES.filter((u) =>
        category === "flowers"
          ? u.id.startsWith("F")
          : category === "wraps"
            ? u.id.startsWith("W")
            : u.id === "fridge",
      );
      return `<section><h2>${category === "flowers" ? "花材上新" : category === "wraps" ? "包装小柜" : "店内设备"}</h2>${items
        .map((u) => {
          const item = byFlower(u.id) || byWrap(u.id),
            owned =
              u.id === "fridge" ? state.fridge : state.unlocked.includes(u.id),
            enough = state.coins >= u.price;
          return `<div class="shop-row"><div class="shop-thumb">${u.id === "fridge" ? icon("snow", 32) : u.id.startsWith("F") ? `<img src="./flowers/${u.id}.svg" alt="">` : `<span class="paper-swatch" style="background:${item.hex}"></span>`}</div><div class="shop-info"><strong>${item ? item.name : "冷藏柜"}</strong><small>${u.id === "fridge" ? "让铃兰和郁金香随时可用" : item.cold ? "解锁后，还需冷藏柜" : u.id.startsWith("F") ? item.tags.join(" · ") : item.tags.join(" · ")}</small></div><button class="buy-button ${owned ? "owned" : ""}" data-action="buy" data-id="${u.id}" ${owned || !enough || pending || saveIssue ? "disabled" : ""} aria-label="${owned ? "已解锁" : `购买${item ? item.name : "冷藏柜"}，${u.price}金币`}">${owned ? `${icon("check", 15)} 已解锁` : enough ? `${u.price} ${icon("coin", 15)}` : `${u.price} 金币<small>还差 ${u.price - state.coins}</small>`}</button></div>`;
        })
        .join("")}</section>`;
    })
    .join(
      "",
    )}</div><div class="shop-footer">${button("next-day", `准备下一天 ${icon("arrow")}`, "primary", pending || saveIssue ? "disabled" : "")}</div></main>`;
}
function render(focus = false) {
  if (!state) return;
  root.classList.toggle("phase-enter", renderedPhase !== state.phase);
  renderedPhase = state.phase;
  const old = root.querySelector(".shelf-content"),
    scroll = old ? old.scrollTop : 0,
    active = document.activeElement,
    action = active && active.dataset.action,
    id = active && active.dataset.id,
    index = active && active.dataset.index;
  root.innerHTML = `${demo ? '<div class="demo-strip">浏览器演示 · 仅保存于此浏览器</div>' : ""}${header()}${notice()}${{ home, reception, arrange, feedback, result, shop }[state.phase]()}`;
  const panel = root.querySelector(".shelf-content");
  if (panel) panel.scrollTop = scroll;
  if (focus) {
    const h = root.querySelector("h1");
    if (h) h.focus({ preventScroll: true });
  } else if (action) {
    const candidates = Array.from(root.querySelectorAll("[data-action]"));
    const target = candidates.find(
      (el) =>
        el.dataset.action === action &&
        el.dataset.id === id &&
        el.dataset.index === index,
    );
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }
  clearTimeout(feedbackTimer);
  if (state.phase === "feedback" && !pending && !saveIssue)
    feedbackTimer = setTimeout(() => dispatch("advance"), 2800);
}
function updateSaveStatus() {
  const el = root.querySelector(".save-status");
  if (el) el.outerHTML = status();
}
async function persist(snapshot) {
  pending++;
  updateSaveStatus();
  try {
    await store.save(snapshot);
    saveIssue = "";
  } catch (error) {
    saveIssue = error.message || "进度未能保存，请重试。";
    say(saveIssue);
  } finally {
    pending--;
    render();
  }
}
function commit(next, focus = false) {
  if (next === state) return;
  state = next;
  saveIssue = "";
  recovery = "";
  render(focus);
  return persist(clone(state));
}
async function dispatch(action, data = {}) {
  if (!state || busy) return;
  if (action === "retry-save") {
    await persist(clone(state));
    return;
  }
  if (
    [
      "deliver",
      "advance",
      "next-day",
      "buy",
      "open",
      "arrange",
      "shop",
      "back-result",
    ].includes(action) &&
    (pending || saveIssue)
  ) {
    if (saveIssue) toast("请先重试保存，当前进度仍保留在页面中。");
    return;
  }
  let n;
  switch (action) {
    case "open":
      n = clone(state);
      if (n.phase !== "home") return;
      n.phase = "reception";
      await commit(n, true);
      break;
    case "arrange":
      if (state.phase !== "reception") return;
      n = clone(state);
      n.phase = "arrange";
      shelf = "flowers";
      await commit(n);
      break;
    case "add": {
      if (state.phase !== "arrange" || state.bouquet.length >= 5) return;
      const f = byFlower(data.id);
      if (!f || !state.unlocked.includes(f.id) || (f.cold && !state.fridge))
        return;
      n = clone(state);
      n.bouquet.push(data.id);
      say(`已加入${f.name}，共${n.bouquet.length}枝`);
      await commit(n);
      break;
    }
    case "remove":
      if (state.phase !== "arrange") return;
      n = clone(state);
      n.bouquet.splice(Number(data.index), 1);
      await commit(n);
      break;
    case "wrap":
      if (
        state.phase !== "arrange" ||
        !state.unlocked.includes(data.id) ||
        !byWrap(data.id)
      )
        return;
      n = clone(state);
      n.wrap = data.id;
      await commit(n);
      break;
    case "clear":
      if (state.phase !== "arrange") return;
      n = clone(state);
      n.bouquet = [];
      n.wrap = "W01";
      await commit(n);
      break;
    case "shelf":
      shelf = data.tab === "wraps" ? "wraps" : "flowers";
      render();
      break;
    case "deliver": {
      n = delivery(state);
      if (n === state) return;
      busy = true;
      try {
        await commit(n, true);
      } finally {
        busy = false;
        render();
      }
      break;
    }
    case "advance":
      await commit(advance(state), true);
      break;
    case "shop":
      if (state.phase !== "result") return;
      n = clone(state);
      n.phase = "shop";
      await commit(n, true);
      break;
    case "back-result":
      if (state.phase !== "shop") return;
      n = clone(state);
      n.phase = "result";
      await commit(n, true);
      break;
    case "buy": {
      n = buy(state, data.id);
      if (n === state) return;
      await commit(n);
      toast(
        `已解锁${data.id === "fridge" ? "冷藏柜" : (byFlower(data.id) || byWrap(data.id)).name}`,
      );
      break;
    }
    case "next-day":
      await commit(nextDay(state), true);
      break;
  }
}
root.addEventListener("click", (event) => {
  const b = event.target.closest("button[data-action]");
  if (!b || b.disabled) return;
  if (b.dataset.action === "boot") {
    boot();
    return;
  }
  dispatch(b.dataset.action, b.dataset);
});
root.addEventListener("keydown", (event) => {
  const tab = event.target.closest('[role="tab"]');
  if (tab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
    event.preventDefault();
    shelf =
      event.key === "Home"
        ? "flowers"
        : event.key === "End"
          ? "wraps"
          : shelf === "flowers"
            ? "wraps"
            : "flowers";
    render();
    root.querySelector(`#tab-${shelf}`).focus();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearTimeout(feedbackTimer);
  else if (state) render();
});
async function applySafeArea() {
  root.style.setProperty("--viewport-height", `${window.innerHeight}px`);
  const mini = window.xhs && window.xhs.miniTool,
    version = await clientVersion();
  if (
    version === null ||
    version < 9490 ||
    !mini ||
    typeof mini.getWindowInfo !== "function"
  )
    return;
  try {
    const r = await mini.getWindowInfo();
    if (!r || !r.safeArea || !r.windowHeight) return;
    const menu = r.menuButtons || {},
      visible = (rect) => rect && rect.width > 0 && rect.height > 0;
    const rects = visible(menu.capsule)
      ? [menu.capsule]
      : [menu.back, menu.me, menu.share].filter(visible);
    const top = rects.reduce(
      (n, rect) => Math.max(n, rect.bottom),
      Math.max(0, r.safeArea.top || 0),
    );
    root.style.setProperty("--safe-top", `${top + (rects.length ? 8 : 0)}px`);
    root.style.setProperty(
      "--safe-bottom",
      `${Math.max(0, r.windowHeight - r.safeArea.bottom || 0)}px`,
    );
  } catch (_) {
    /* CSS safe-area fallback */
  }
}
window.addEventListener("resize", applySafeArea);
async function boot() {
  if (booting) return;
  booting = true;
  try {
    store = new SaveStore(await platformStorage());
    const saved = await store.load();
    state = saved.state || freshState();
    if (!saved.state) {
      await store.save(state);
    } else if (saved.recovered) recovery = "已从上一份有效记录恢复进度。";
    render();
    applySafeArea();
  } catch (error) {
    state = null;
    root.innerHTML = `<main class="boot error-screen">${brandMark}<h1>先把进度安顿好。</h1><p role="alert">${esc(error.message || "暂时无法读取进度，请重试。")}</p><p class="quiet">不会自动清空或覆盖已有存档。</p>${button("boot", "重新读取进度")}${!window.xhs ? "<small>请在小红书里打开正式小工具。</small>" : ""}</main>`;
  } finally {
    booting = false;
  }
}
boot();
