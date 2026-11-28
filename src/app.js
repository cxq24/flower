import { activeSection, selectSection } from "./navigation.js";
import { headerLayout } from "./window-layout.js";
import { knowledgeFor } from "./floriography.js";
import {
  FLOWERS,
  WRAPS,
  UPGRADES,
  DECOR,
  byFlower,
  byWrap,
  byDecor,
} from "./data.js";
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
  setBouquet,
  removeStem,
  buyDecor,
  placeDecor,
  reorderStem,
  useDecor,
} from "./game.js";
import { platformStorage, SaveStore, clientVersion } from "./storage.js";
import { icon, bouquetArt, portrait, brandMark, stemTransform } from "./art.js";
import { storeArt, decorDrawing } from "./store-art.js";
import { makeLayout, SHAPES, clamp } from "./layout.js";
import {
  capacityFor,
  xpRequired,
  reputation,
  trafficFor,
  facilitiesFor,
} from "./progression.js";
import {
  loadRanking,
  submitRevenue,
  RevenueSync,
  personalRank,
} from "./ranking.js";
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
  marketTab = "decor",
  toastTimer = null,
  booting = false,
  renderedPage = null,
  selectedStem = -1,
  selectedDecor = "D01",
  grab = null,
  ranking = null,
  rankMessage = "",
  rankBusy = false,
  rankUnavailable = false;
let revenueSync = null,
  myRank = null;
let infoFlowerId = null,
  infoReturnFocus = null,
  previousBodyOverflow = "";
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
const locked = () => pending || saveIssue || busy;
const maxBranches = () => state.orders[state.orderIndex].maxBranches;
const minBranches = () => state.orders[state.orderIndex].minBranches;
function say(text) {
  announcer.textContent = "";
  setTimeout(() => (announcer.textContent = text), 0);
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
  toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}
function saveStateAttribute() {
  root.dataset.saveState = saveIssue ? "error" : pending ? "saving" : "saved";
}
function status() {
  return `<span class="save-status sr-only" role="status">${saveIssue ? "进度暂未保存" : pending ? "正在保存…" : ""}</span>`;
}
function header() {
  return `<header class="topbar"><div class="brand">${!state.ui.view && ["reception", "arrange", "preview"].includes(state.phase) ? button("navigate-back", icon("back", 21), "header-back", `aria-label="${state.phase === "reception" ? "返回首页" : state.phase === "arrange" ? "返回客人" : "返回配花台"}"`) : brandMark}<span>奇怪订单花店</span></div></header><div class="wallet-row"><span>Lv.${state.growth.level} · 第 ${state.day} 天 <small>已接 ${state.results.length}/${state.orders.length} 单</small></span><strong>${money(state.coins)}<small>金币</small></strong></div>${status()}`;
}
function bottomTabs() {
  const active = activeSection(state);
  return `<nav class="bottom-tabs" aria-label="主栏目">${[
    ["home", "首页", "home"],
    ["orders", "订单", "orders"],
    ["market", "花市", "bag"],
    ["mine", "我的", "user"],
  ]
    .map(
      ([id, label, img]) =>
        `<button data-action="section" data-section="${id}" aria-current="${active === id ? "page" : "false"}">${icon(img, 21)}<span>${label}</span></button>`,
    )
    .join("")}</nav>`;
}
function notice() {
  return `${saveIssue ? `<aside class="save-banner" role="alert"><p>${esc(saveIssue)}</p>${button("retry-save", "重试保存", "small")}</aside>` : ""}${recovery ? `<aside class="recovery-banner" role="status">${esc(recovery)}</aside>` : ""}`;
}
function growthBar() {
  const g = state.growth;
  return `<div class="growth-panel"><div><strong>Lv.${g.level} 花店</strong><span>经验 ${g.xp} / ${xpRequired(g.level)}</span></div><div class="xp-track"><i style="width:${(g.xp / xpRequired(g.level)) * 100}%"></i></div><p>接待上限 ${capacityFor(g.level)} 位 · ${g.totalOrders < 5 ? "试营业保护中" : `近期口碑 ${reputation(g).toFixed(1)} / 5`}</p><small class="growth-next">下一等级接待 ${capacityFor(g.level + 1)} 位 · 下个营业日预计 ${trafficFor(g).count} 位</small></div>`;
}
function home() {
  return `<main class="orders-hub screen">${heading("每一束，都从听懂开始", "今天的订单")}<div class="orders-hero">${bouquetArt(["F03", "F05", "F02", "F04", "F01"], "W01", "营业用花束插画")}</div><div class="day-slip"><span class="slip-number">${state.results.length} / ${state.orders.length}</span><div><strong>今日已完成 / 预计客人</strong><p>接待上限 ${state.dayCapacity} 位${state.dayTrafficRatio < 1 ? " · 近期口碑影响来客" : " · 随时暂停，接着做"}</p></div></div>${button(state.phase === "home" ? "open" : "resume", state.phase === "home" ? `开始营业 ${icon("arrow")}` : `继续当前订单 ${icon("arrow")}`, "primary")}<p class="quiet">配花预算由客人提供，不扣小店金币。</p></main>`;
}
function rules(o, compact = false) {
  return `<div class="order-rules ${compact ? "compact" : ""}"><div class="rule"><span>场合</span><strong>${esc(o.occasion)}</strong></div><div class="rule"><span>气质</span><strong>${esc(o.mood)}</strong></div><div class="rule wide"><span>禁忌</span><strong>${o.bans.length ? o.bans.map((b) => `<span class="ban">${esc(b)}</span>`).join("") : "没有特别禁忌"}</strong></div>${!compact ? `<div class="rule wide budget-rule"><span>预算 <small>含包装，不扣你的金币</small></span><strong>${money(o.budget)}</strong></div>` : ""}</div>`;
}
function reception() {
  const o = state.orders[state.orderIndex];
  return `<main class="reception screen">${heading(`第 ${state.orderIndex + 1} / ${state.orders.length} 位客人`, o.rare ? "夜深了，还有一束心事" : "叮铃，有客人来了。")}<div class="customer-intro">${portrait(o.id)}<div><h2>${esc(o.name)}</h2><p>${esc(o.look)}</p>${o.rare ? '<span class="rare-label">深夜订单</span>' : ""}</div></div><blockquote class="dialogue">“${esc(o.line)}”</blockquote><section class="order-note"><div class="note-top"><span>这一单的小心愿</span><span class="note-pin"></span></div>${rules(o)}</section><div class="bottom-action">${button("arrange", `去配一束花 ${icon("arrow")}`)}<p class="quiet">选择 ${o.minBranches}–${o.maxBranches} 枝花 · 预算内可交货</p></div></main>`;
}
function flowerShelf() {
  return `<div class="flower-grid" role="group" aria-label="花材货架">${FLOWERS.filter(
    (f) => state.unlocked.includes(f.id),
  )
    .map((f) => {
      const count = state.bouquet.filter((id) => id === f.id).length,
        cold = f.cold && !state.fridge;
      return `<div class="flower-item ${count ? "selected" : ""}"><button class="flower-info-button" data-action="info" data-id="${f.id}" aria-label="查看${f.name}花语"><img src="./flowers/${f.id}.svg" alt="" draggable="false"><span class="flower-info"><strong>${f.name}</strong><small>${cold ? "需冷藏柜" : `${f.price} 金币 · ${f.colors.join("/")}`}</small></span></button><div class="flower-stepper"><button data-action="subtract" data-id="${f.id}" aria-label="减少${f.name}" ${!count ? "disabled" : ""}>${icon("minus", 16)}</button><span aria-label="已选数量">${count}</span><button data-action="add" data-id="${f.id}" aria-label="添加${f.name}" ${cold || state.bouquet.length >= maxBranches() ? "disabled" : ""}>${icon("plus", 16)}</button></div></div>`;
    })
    .join("")}</div>`;
}
function wrapShelf() {
  return `<div class="wrap-grid" role="group" aria-label="包装货架">${WRAPS.filter(
    (w) => state.unlocked.includes(w.id),
  )
    .map(
      (w) =>
        `<button class="wrap-item ${state.wrap === w.id ? "selected" : ""}" data-action="wrap" data-id="${w.id}" aria-pressed="${state.wrap === w.id}"><span class="paper-swatch" style="background:${w.hex}">${state.wrap === w.id ? icon("check", 18) : ""}</span><strong>${w.name}</strong><small>${w.price} 金币 · ${w.colors[0]}</small></button>`,
    )
    .join("")}</div>`;
}
function layerList(compact = false) {
  return `<div class="${compact ? "picked" : "flower-layers"}" role="group" aria-label="花枝选择列表">${state.bouquet.length ? state.bouquet.map((id, i) => `<div class="picked-entry"><button class="picked-flower ${selectedStem === i ? "selected" : ""}" data-action="select-stem" data-index="${i}" aria-pressed="${selectedStem === i}" aria-label="选择第${i + 1}枝${byFlower(id).name}"><span>${i + 1}. ${byFlower(id).name}</span></button>${compact ? `<button class="remove-stem" data-action="remove" data-index="${i}" aria-label="移除第${i + 1}枝${byFlower(id).name}">${icon("minus", 12)}</button>` : ""}</div>`).join("") : '<span class="picked-empty">点花图看资料，加减号选花。</span>'}</div>`;
}
function layerActions(compact = false) {
  const i = selectedStem;
  return `<div class="${compact ? "stage-layer-controls" : "layer-actions"}"><span>${i >= 0 && i < state.bouquet.length ? `已选第 ${i + 1} 枝 · ${byFlower(state.bouquet[i]).name}` : "先点花枝名字选中"}</span>${button("front", "置于最前", "small", i < 0 ? "disabled" : "")}${button("back", "置于最后", "small", i < 0 ? "disabled" : "")}</div>`;
}
function arrange() {
  const o = state.orders[state.orderIndex],
    cost = total(state.bouquet, state.wrap),
    bad = violations(o, state.bouquet, state.wrap),
    invalid = legality(state),
    over = cost > o.budget;
  return `<main class="arrange screen"><div class="arrange-workspace"><section class="compact-note" aria-label="订单要求"><div class="compact-top"><strong>${esc(o.name)}的订单</strong><span>${state.orderIndex + 1} / ${state.orders.length}</span></div>${rules(o, true)}</section><section class="arrange-stage" aria-label="配花预览"><div class="budget ${over ? "over" : ""}"><span>总价 / 预算</span><strong>${cost}<small> / ${o.budget}</small></strong><div class="budget-track"><i style="width:${Math.min(100, (cost / o.budget) * 100)}%"></i></div><small>含包装 · 不扣金币</small></div>${bouquetArt(state.bouquet, state.wrap, "可直接拖动的当前花束", state.layout, true, selectedStem)}${state.bouquet.length ? layerActions(true) : ""}<span class="bouquet-count">${state.bouquet.length} / ${maxBranches()} 枝</span></section>${layerList(true)}<div class="arrange-message ${over ? "warning" : bad.length ? "caution" : ""}" role="status">${over ? `超预算 ${cost - o.budget} 金币，请减一点` : bad.length ? `未满足：${bad.map(esc).join("、")}，仍可交货` : invalid || "配好了。去看看成品，还能调整位置。"}</div><section class="shelf"><div class="shelf-tabs" role="tablist" aria-label="货架分类"><button id="tab-flowers" role="tab" aria-selected="${shelf === "flowers"}" aria-controls="shelf-panel" data-action="shelf" data-tab="flowers">花材 <small>${FLOWERS.filter((f) => state.unlocked.includes(f.id)).length}</small></button><button id="tab-wraps" role="tab" aria-selected="${shelf === "wraps"}" aria-controls="shelf-panel" data-action="shelf" data-tab="wraps">包装 <small>${WRAPS.filter((w) => state.unlocked.includes(w.id)).length}</small></button><button class="atlas-shortcut" data-action="view-atlas">花语图鉴</button></div><div class="shelf-content" id="shelf-panel" role="tabpanel" aria-labelledby="tab-${shelf}">${shelf === "flowers" ? flowerShelf() : wrapShelf()}</div></section></div><footer class="arrange-footer">${button("clear", `${icon("trash", 17)} 重配`, "secondary", state.bouquet.length ? "" : "disabled")}${button("preview", `看看成品 ${icon("arrow", 18)}`, "primary", invalid || locked() ? "disabled" : "")}<p>${invalid || "满束之后，还可以亲手摆一摆。"}</p></footer></main>`;
}
function preview() {
  if (selectedStem < 0 || selectedStem >= state.bouquet.length)
    selectedStem = state.bouquet.length - 1;
  const index =
    selectedStem >= 0 && selectedStem < state.bouquet.length
      ? selectedStem
      : state.bouquet.length - 1;
  return `<main class="preview screen">${heading("交货前，再看一眼", "这一束，由你定。", "拖动花朵调整位置，点名字也能选中被挡住的花，再置于最前。")}<div class="shape-controls" role="group" aria-label="花束束型">${SHAPES.map((x) => button("shape", x, "chip", `data-shape="${x}" aria-pressed="${state.shape === x}"`)).join("")}</div><div class="full-bouquet">${bouquetArt(state.bouquet, state.wrap, "可拖动调整位置的花束", state.layout, true, index)}</div>${layerList()}${layerActions()}<div class="stem-editor"><span>${index >= 0 ? `正在调整：第 ${index + 1} 枝 ${byFlower(state.bouquet[index]).name}` : "选一枝花再微调"}</span><div>${button("stem-left", "←", "icon-button", 'aria-label="花枝向左"')}${button("stem-right", "→", "icon-button", 'aria-label="花枝向右"')}${button("stem-up", "↑", "icon-button", 'aria-label="花枝向上"')}${button("stem-down", "↓", "icon-button", 'aria-label="花枝向下"')}${button("rotate-left", "↶", "icon-button", 'aria-label="花枝逆时针旋转"')}${button("rotate-right", "↷", "icon-button", 'aria-label="花枝顺时针旋转"')}</div></div><div class="preview-actions">${button("back-arrange", "继续选花", "secondary")}${button("deliver", `确认交货 ${icon("arrow", 18)}`, "primary", legality(state) || locked() ? "disabled" : "")}</div><p class="quiet">位置会随花束保存 · 摆放不影响订单评分</p></main>`;
}
function breakdown(r) {
  return `<details class="score-details"><summary>为什么是 ${r.stars} 星？${r.points} / 100 分</summary>${[
    ["taboo", "禁忌要求", 40],
    ["occasion", "场合花语", 25],
    ["mood", "气质匹配", 20],
    ["budget", "预算使用", 15],
  ]
    .map(
      ([id, name, max]) =>
        `<div><span>${name}</span><strong>${r.breakdown ? r.breakdown[id] : "—"} / ${max}</strong></div>`,
    )
    .join(
      "",
    )}<p>预算用到70%可得15分；50%–不足70%得5分。场合花语只看主花，冲突优先。气质按每枝及包装的标签投票，目标占至少一半得20分。道歉用红玫瑰另扣15分。</p><p>90分五星，75分四星，60分三星，40分二星，其余一星。收入：五星为预算×85%+8，四星×70%+4，三星×55%，二星×35%，一星×20%（乘积向下取整）；稀有单四星起另加20。</p></details>`;
}
function feedback() {
  const r = state.results[state.results.length - 1];
  return `<main class="feedback screen">${heading("这一束，已经送到", r.stars >= 4 ? "有些心意，被看见了。" : "花有花的想法。")}<div class="feedback-stage">${bouquetArt(r.bouquet, r.wrap, "交给客人的花束", r.layout)}</div><div class="stars" aria-label="${r.stars}星评价">${Array.from({ length: 5 }, (_, i) => `<span class="${i < r.stars ? "filled" : ""}">${icon("star", 24)}</span>`).join("")}</div><blockquote class="feedback-quote">“${esc(r.review)}”</blockquote><p class="review-author">—— ${esc(r.name)}</p><div class="income-slip"><span>收到金币与成长经验</span><strong>+ ${r.income} <small>金币 · +${r.xp || 0}经验</small></strong>${r.bonus ? "<small>含深夜订单奖励 +20</small>" : ""}</div>${breakdown(r)}<div class="bottom-action">${button("advance", `${state.orderIndex === state.orders.length - 1 ? "挂上打烊牌" : "接待下一位"} ${icon("arrow")}`, "primary", locked() ? "disabled" : "")}<p class="quiet">展开评分说明可停留查看 · 随时退出可恢复</p></div></main>`;
}
function result() {
  const s = state.lastSummary;
  return `<main class="result screen"><div class="result-heading"><p class="eyebrow">奇怪订单花店 · 第 ${s.day} 天</p><h1 tabindex="-1">今天的心事，<br>都包进花里了。</h1><span class="closing-stamp">今日<br>打烊</span></div><div class="result-stage">${bouquetArt(s.bouquet, s.wrap, "今日最高分花束", s.layout)}</div><div class="receipt"><div class="receipt-stats"><div><span>今日营业额</span><strong>${s.income}<small>金币</small></strong></div><div><span>口袋里的金币</span><strong>${state.coins}<small>金币</small></strong></div></div><div class="receipt-review"><span>今日最有个性的一句</span><blockquote>“${esc(s.review)}”</blockquote></div><div class="receipt-bottom"><span>今日 ${state.results.length} 单 · 五星 ${state.results.filter((r) => r.stars === 5).length} 单</span><span>Lv.${state.growth.level} · 口碑 ${reputation(state.growth)?.toFixed(1) || "新店"}</span></div></div><div class="result-actions">${button("view-store", `${icon("bag", 18)} 回到小店`, "secondary")}${button("next-day", `下一天 ${icon("arrow", 18)}`, "primary", locked() ? "disabled" : "")}</div><div class="result-extra">${button("view-market", "花市采购", "text")}${button("view-records", "看看经营记录", "text")}</div></main>`;
}
function viewBack(label = "返回营业") {
  return `<div class="view-back">${button("back-view", `${icon("back", 16)} ${label}`, "text")}</div>`;
}
function storeView() {
  const d = byDecor(selectedDecor),
    placed = state.store.placements.some((p) => p.id === selectedDecor);
  return `<main class="store-view screen">${heading("我的花店", "今天，也好好开店。")}<div class="store-stage">${storeArt(state, true, selectedDecor)}</div><div class="store-main-actions">${button("open-orders", state.phase === "home" ? "开始接单" : "继续营业", "primary")}${button("view-market", "去花市采购", "secondary")}</div><section class="decor-editor"><div class="section-title"><h2>装饰仓库 · ${state.store.owned.length} 件</h2><span>选好后，点“摆放”</span></div><div class="owned-decor">${state.store.owned
    .map((id) => {
      const inStore = state.store.placements.some((p) => p.id === id);
      return `<article class="decor-inventory-card ${selectedDecor === id ? "selected" : ""}"><button data-action="select-decor" data-id="${id}" class="decor-chip" aria-pressed="${selectedDecor === id}"><svg viewBox="-38 -62 76 88" aria-hidden="true">${decorDrawing(byDecor(id).type)}</svg><span>${byDecor(id).name}</span><small>${inStore ? "店内使用中" : "在仓库"}</small></button>${button("use-decor", inStore ? "调整位置" : "摆放到店里", "small", `data-id="${id}" ${locked() ? "disabled" : ""}`)}</article>`;
    })
    .join(
      "",
    )}</div>${d ? `<div class="decor-controls"><span>${placed ? "正在布置" : "仓库中"} · ${d.name}</span><div>${button("decor-left", "←", "icon-button", 'aria-label="装饰向左"')}${button("decor-right", "→", "icon-button", 'aria-label="装饰向右"')}${button("decor-up", "↑", "icon-button", 'aria-label="装饰向上"')}${button("decor-down", "↓", "icon-button", 'aria-label="装饰向下"')}${button(placed ? "store-away" : "place-decor", placed ? "收回仓库" : "摆放到店里", "small", locked() ? "disabled" : "")}</div><p>${placed ? "拖动店里的装饰，或用方向按钮微调位置。" : "点击上方“摆放到店里”，这件装饰就会出现在门店。"}</p></div>` : ""}</section><details class="facilities"><summary>小店等级与基础设施</summary>${growthBar()}${facilitiesFor(
    state.growth.level,
  )
    .map(
      (f) =>
        `<p>${icon("check", 14)} Lv.${f.level} · ${f.name}<small>已配置</small></p>`,
    )
    .join(
      "",
    )}<p class="quiet">升级新增的接待能力从下一天生效。</p></details></main>`;
}
function market() {
  const items =
    marketTab === "decor"
      ? DECOR.map((d) => ({ ...d, decor: true }))
      : marketTab === "flowers"
        ? UPGRADES.filter((u) => u.id.startsWith("F")).map((u) => ({
            ...u,
            ...byFlower(u.id),
            price: u.price,
          }))
        : marketTab === "wraps"
          ? UPGRADES.filter((u) => u.id.startsWith("W")).map((u) => ({
              ...u,
              ...byWrap(u.id),
              price: u.price,
            }))
          : [{ id: "fridge", name: "冷藏柜", price: 45 }];
  return `<main class="market screen">${viewBack("返回小店")}${heading("花市，每天都有一点新鲜", "给小店添点喜欢的。", "装饰只改变外观，基础设施随等级免费获得。")}<div class="market-tabs" role="tablist" aria-label="花市分类">${[
    ["decor", "装饰"],
    ["flowers", "花材"],
    ["wraps", "包装"],
    ["equipment", "设备"],
  ]
    .map(
      ([id, label]) =>
        `<button role="tab" data-action="market-tab" data-tab="${id}" aria-selected="${marketTab === id}">${label}</button>`,
    )
    .join("")}</div><div class="market-grid">${items
    .map((item) => {
      const owned = item.decor
          ? state.store.owned.includes(item.id)
          : item.id === "fridge"
            ? state.fridge
            : state.unlocked.includes(item.id),
        enough = state.coins >= item.price;
      return `<article class="market-item"><div class="market-art">${item.decor ? `<svg viewBox="-80 -65 160 100" aria-hidden="true">${decorDrawing(item.type)}</svg>` : item.id.startsWith("F") ? `<img src="./flowers/${item.id}.svg" alt="">` : item.id.startsWith("W") ? `<span class="paper-swatch" style="background:${item.hex}"></span>` : icon("snow", 40)}</div><h2>${item.name}</h2><p>${item.description || (item.cold ? "需要冷藏柜才能使用" : item.tags ? item.tags.join(" · ") : "铃兰、郁金香需要它")}</p>${button(item.decor && owned ? "use-decor" : item.decor ? "buy-decor" : "buy", item.decor && owned ? "摆放到店里" : owned ? "已拥有" : enough ? `${item.price} 金币` : `${item.price} 金币 · 还差 ${item.price - state.coins}`, "small", `data-id="${item.id}" ${(owned && !item.decor) || (!owned && !enough) || locked() ? "disabled" : ""}`)}</article>`;
    })
    .join("")}</div></main>`;
}
function flowerReference(f) {
  const k = knowledgeFor(f.id),
    label = k.meanings.length || f.main ? "花语" : "类型",
    meaning = k.meanings.length ? k.meanings[0] : f.main ? "无" : "配饰";
  return `<div class="flower-reference"><p class="reference-label">${label}</p><p class="atlas-meaning">${esc(meaning)}</p><dl><dt>气质</dt><dd>${f.tags.join("、")}</dd><dt>颜色</dt><dd>${f.colors.join("、")}</dd><dt>属性</dt><dd>${f.main ? "主花" : "配饰"}</dd><dt>价格</dt><dd>${f.price} 金币 / 枝</dd></dl></div>`;
}
function mountFlowerInfo() {
  if (!infoFlowerId || document.getElementById("flower-info-overlay")) return;
  const f = byFlower(infoFlowerId);
  if (!f) return;
  const overlay = document.createElement("div");
  overlay.id = "flower-info-overlay";
  overlay.className = "flower-info-overlay";
  overlay.innerHTML = `<section class="flower-info-dialog" role="dialog" aria-modal="true" aria-labelledby="flower-info-title"><div class="flower-info-heading"><img src="./flowers/${f.id}.svg" alt=""><div><p class="eyebrow">花材小札</p><h2 id="flower-info-title">${f.name}</h2></div>${button("close-info", "×", "info-close", 'aria-label="关闭花材资料"')}</div><div class="flower-info-scroll">${flowerReference(f)}</div></section>`;
  root.appendChild(overlay);
  overlay.querySelector("button").focus({ preventScroll: true });
}
function showFlowerInfo(id) {
  if (!byFlower(id)) return;
  infoReturnFocus = document.activeElement;
  infoFlowerId = id;
  previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  mountFlowerInfo();
}
function closeFlowerInfo() {
  infoFlowerId = null;
  document.getElementById("flower-info-overlay")?.remove();
  document.body.style.overflow = previousBodyOverflow;
  if (infoReturnFocus && infoReturnFocus.isConnected)
    infoReturnFocus.focus({ preventScroll: true });
  infoReturnFocus = null;
}
function atlas() {
  return `<main class="atlas screen">${viewBack("返回我的")}${heading("花与心意", "花语图鉴", `${FLOWERS.length} 种花材 · 点一朵，看看它的花语`)}<div class="atlas-grid">${FLOWERS.map((f) => `<button data-action="atlas-flower" data-id="${f.id}" aria-label="查看${f.name}花语"><img src="./flowers/${f.id}.svg" alt=""><strong>${f.name}</strong><small>${state.unlocked.includes(f.id) ? "已收集" : "待解锁"}</small></button>`).join("")}</div></main>`;
}
function mine() {
  return `<main class="mine screen">${heading("小店主理人", "我的")}<div class="profile-summary">${brandMark}<div><strong>Lv.${state.growth.level} 花店主理人</strong><p>累计完成 ${state.growth.totalOrders} 单 · 五星 ${state.growth.fiveStars} 单</p></div></div><nav class="mine-menu" aria-label="我的栏目">${[["atlas", "花语图鉴", "book", `已收集 ${FLOWERS.filter((f) => state.unlocked.includes(f.id)).length} / ${FLOWERS.length}`], ["achievements", "成长成就", "trophy", "看看小店的每一步"], ["records", "经营记录", "orders", "营业额、订单与口碑"], ...(!rankUnavailable ? [["ranking", "营业收入榜", "star", "看看大家的小店"]] : [])].map(([view, title, img, sub]) => `<button data-action="view-${view}">${icon(img, 24)}<span><strong>${title}</strong><small>${sub}</small></span>${icon("arrow", 17)}</button>`).join("")}</nav></main>`;
}
function achievements() {
  const g = state.growth;
  return `<main class="achievement-page screen">${viewBack("返回我的")}${heading("每一点成长，都值得记住", "成长成就")}<div class="achievements">${[
    [g.totalOrders >= 1, "第一束心意", "完成第一单"],
    [g.totalOrders >= 10, "熟悉的门铃", "累计完成10单"],
    [g.fiveStars >= 10, "刚好被看懂", "累计10份五星评价"],
    [state.store.owned.length >= 5, "小店有了模样", "收集5件装饰"],
  ]
    .map(
      ([yes, title, detail]) =>
        `<p class="${yes ? "earned" : ""}">${icon(yes ? "check" : "lock", 20)}<span><strong>${title}</strong><small>${detail}</small></span><em>${yes ? "已达成" : "未达成"}</em></p>`,
    )
    .join("")}</div></main>`;
}
function records() {
  const g = state.growth;
  return `<main class="records screen">${viewBack("返回我的")}${heading("一笔一笔，记下成长", "经营记录")}<div class="record-grid">${[
    ["累计接单", g.totalOrders, "单"],
    ["累计营业收入", g.lifetimeIncome, "金币"],
    ["最佳单日", g.bestDayIncome, "金币"],
    ["五星订单", g.fiveStars, "单"],
  ]
    .map(
      ([name, n, unit]) =>
        `<div><span>${name}</span><strong>${n}<small>${unit}</small></strong></div>`,
    )
    .join(
      "",
    )}</div>${growthBar()}<details class="score-details"><summary>经验、口碑和客流怎么计算？</summary><p>每单基础12经验，加星级×4，再按订单得分每满20分加1。后面的等级需要更多经验；金币用于购买花材、包装和装饰。</p><p>近期口碑取最近10单平均星级。前5单保护客流；之后4.5星起全量来客，4.0星起85%，3.5星起70%，更低60%，人数向上取整且至少3位。基础接待能力不降低，好评能逐渐恢复客流。</p><p>升级获得的接待能力在下一天生成订单时生效。当前已经到店的客人不会消失。</p></details></main>`;
}
function rankingView() {
  return `<main class="ranking-page screen">${viewBack("返回我的")}${heading("花店之间的一点小较量", "营业收入榜", "按累计营业收入排名，采购不会减少成绩。")}<section class="rank-section">${myRank ? `<div class="my-rank"><span>我的排名</span><strong>${myRank.status === "EXACT" ? `第 ${myRank.rank} 名` : myRank.status === "OVER_LIMIT" ? "500+" : "暂无成绩"}</strong></div>` : ""}${!rankUnavailable ? button("ranking", rankBusy ? "正在读取…" : "刷新排行榜", "secondary", rankBusy ? "disabled" : "") : ""}${rankMessage ? `<p role="status">${esc(rankMessage)}</p>` : ""}${ranking ? `<ol>${ranking.map((r) => `<li><span>${r.rank}. ${esc(r.nickname)}</span><strong>${r.score.toFixed(4)} 万金币</strong></li>`).join("")}</ol>` : ""}</section></main>`;
}
function levelDialog() {
  const p = state.growth.pendingLevel;
  if (!p) return "";
  return `<div class="modal-shade"><section class="level-dialog" role="dialog" aria-modal="true" aria-labelledby="level-title"><span class="level-flower">${brandMark}</span><p class="eyebrow">一步一步，小店长大了</p><h2 id="level-title" tabindex="-1">你的小店升级了！</h2><strong class="level-change">Lv.${p.from} <span>→</span> Lv.${p.to}</strong><div class="level-rewards"><p><span>每日接待上限</span><strong>${p.before} → ${p.after} 位</strong></p>${p.facilities.map((x) => `<p><span>免费基础建设</span><strong>${esc(x)}</strong></p>`).join("")}</div><p class="quiet">设施已经布置好，新增接待能力于下一营业日生效。</p>${button("ack-level", "收下成长，继续营业", "primary", locked() ? "disabled" : "")}</section></div>`;
}
function render(focus = false) {
  if (!state || grab) return;
  const page = state.ui.view || state.phase,
    old = root.querySelector(".shelf-content"),
    scroll = old ? old.scrollTop : 0,
    active = document.activeElement,
    action = active && active.dataset.action,
    id = active && active.dataset.id,
    activeIndex = active && active.dataset.index;
  const workspaceScroll =
    root.querySelector(".arrange-workspace")?.scrollTop || 0;
  const pageChanged = renderedPage !== page;
  root.classList.toggle("phase-enter", pageChanged);
  root.classList.toggle("is-demo", demo);
  saveStateAttribute();
  renderedPage = page;
  const views = {
    home,
    lobby: storeView,
    orders: home,
    mine,
    achievements,
    ranking: rankingView,
    reception,
    arrange,
    preview,
    feedback,
    result,
    shop: market,
    store: storeView,
    market,
    atlas,
    records,
  };
  root.innerHTML = `${demo ? '<div class="demo-strip">浏览器演示 · 仅保存于此浏览器</div>' : ""}${header()}${notice()}${views[page]()}${bottomTabs()}${levelDialog()}`;
  if (pageChanged) window.scrollTo(0, 0);
  const workspace = root.querySelector(".arrange-workspace");
  if (workspace) workspace.scrollTop = workspaceScroll;
  const panel = root.querySelector(".shelf-content");
  if (panel) panel.scrollTop = scroll;
  if (state.growth.pendingLevel) {
    const btn = root.querySelector('[data-action="ack-level"]');
    if (btn && !btn.disabled) btn.focus({ preventScroll: true });
  } else if (focus) {
    const h = root.querySelector("h1");
    if (h) h.focus({ preventScroll: true });
  } else if (action) {
    const target = Array.from(root.querySelectorAll("[data-action]")).find(
      (el) =>
        el.dataset.action === action &&
        el.dataset.id === id &&
        el.dataset.index === activeIndex,
    );
    if (target && !target.disabled) target.focus({ preventScroll: true });
  }
  if (infoFlowerId) mountFlowerInfo();
  clearTimeout(feedbackTimer);
  // Feedback is deliberately user-paced so scoring explanations stay readable.
}
function updateSaveStatus() {
  saveStateAttribute();
  const el = root.querySelector(".save-status");
  if (el) el.outerHTML = status();
}
async function persist(snapshot) {
  pending++;
  updateSaveStatus();
  try {
    await store.save(snapshot);
    saveIssue = "";
    revenueSync?.queue(snapshot.growth.lifetimeIncome);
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
  recovery = "";
  render(focus);
  return persist(clone(state));
}
function openView(view) {
  const n = clone(state);
  n.ui = { view, returnView: state.ui.view };
  const result = commit(n, true);
  if (view === "ranking")
    Promise.resolve(result).then(() => dispatch("ranking"));
  return result;
}
async function dispatch(action, data = {}) {
  if (action === "close-info") {
    closeFlowerInfo();
    return;
  }
  if (infoFlowerId) return;
  if (!state || busy || grab) return;
  if (action === "retry-save") {
    await persist(clone(state));
    return;
  }
  if (state.growth.pendingLevel && action !== "ack-level") return;
  if (locked()) {
    if (saveIssue) toast("请先重试保存，当前进度仍在页面中。");
    return;
  }
  let n;
  if (action === "section")
    return commit(selectSection(state, data.section), true);
  if (action === "open-orders") {
    if (state.phase === "home") {
      n = clone(state);
      n.phase = "reception";
      n.ui = { view: null, returnView: null };
      return commit(n, true);
    }
    return commit(selectSection(state, "orders"), true);
  }
  if (action === "use-decor") {
    const alreadyPlaced = state.store.placements.some((p) => p.id === data.id);
    n = useDecor(state, data.id);
    selectedDecor = data.id;
    await commit(n, true);
    root.querySelector(".store-stage")?.scrollIntoView({ block: "center" });
    toast(alreadyPlaced ? "已选中，拖动装饰调整位置" : "已摆放到店里");
    return;
  }
  if (action.startsWith("view-")) return openView(action.slice(5));
  if (action === "back-view") {
    if (["atlas", "records", "achievements", "ranking"].includes(state.ui.view))
      return commit(selectSection(state, "mine"), true);
    return commit(selectSection(state, "home"), true);
  }
  if (action === "ack-level") {
    n = clone(state);
    n.growth.pendingLevel = null;
    return commit(n, true);
  }
  if (action === "info") {
    showFlowerInfo(data.id);
    return;
  }
  if (action === "atlas-flower") {
    showFlowerInfo(data.id);
    return;
  }
  if (action === "ranking") {
    rankBusy = true;
    rankMessage = "";
    render();
    try {
      ranking = await loadRanking(state.growth.lifetimeIncome, window, false);
      try {
        myRank = await personalRank();
      } catch (_) {
        myRank = null;
      }
      if (!ranking.length) rankMessage = "榜单目前还没有记录。";
    } catch (e) {
      rankMessage = e.unavailable
        ? "排行榜暂未开放。"
        : "榜单暂时未能加载，请稍后再试。";
      rankUnavailable = !!e.unavailable;
    } finally {
      rankBusy = false;
      render();
    }
    return;
  }
  if (action === "market-tab") {
    marketTab = data.tab;
    render();
    return;
  }
  if (action === "buy-decor") {
    n = buyDecor(state, data.id);
    const changed = n !== state;
    await commit(n);
    if (changed) toast("已放入装饰仓库");
    return;
  }
  if (action === "select-decor") {
    selectedDecor = data.id;
    render();
    return;
  }
  if (action === "place-decor") {
    const d = byDecor(selectedDecor);
    return commit(placeDecor(state, d.id, d.x, d.y));
  }
  if (action === "store-away") {
    n = clone(state);
    n.store.placements = n.store.placements.filter(
      (p) => p.id !== selectedDecor,
    );
    return commit(n);
  }
  if (action.startsWith("decor-")) {
    const p = state.store.placements.find((p) => p.id === selectedDecor);
    if (!p) {
      toast("先把装饰摆进小店。");
      return;
    }
    return commit(
      placeDecor(
        state,
        p.id,
        p.x + (action === "decor-left" ? -8 : action === "decor-right" ? 8 : 0),
        p.y + (action === "decor-up" ? -8 : action === "decor-down" ? 8 : 0),
      ),
    );
  }
  if (
    [
      "stem-left",
      "stem-right",
      "stem-up",
      "stem-down",
      "rotate-left",
      "rotate-right",
      "front",
      "back",
    ].includes(action)
  ) {
    if (!["arrange", "preview"].includes(state.phase)) return;
    const i =
      selectedStem >= 0 && selectedStem < state.bouquet.length
        ? selectedStem
        : state.bouquet.length - 1;
    if (i < 0) return;
    n = clone(state);
    if (action === "front" || action === "back") {
      n = reorderStem(state, i, action === "front");
      selectedStem = action === "front" ? n.bouquet.length - 1 : 0;
    } else {
      const p = n.layout[i];
      p.x = clamp(
        p.x + (action === "stem-left" ? -5 : action === "stem-right" ? 5 : 0),
        65,
        295,
      );
      p.y = clamp(
        p.y + (action === "stem-up" ? -5 : action === "stem-down" ? 5 : 0),
        32,
        190,
      );
      p.r = clamp(
        p.r +
          (action === "rotate-left" ? -6 : action === "rotate-right" ? 6 : 0),
        -50,
        50,
      );
      selectedStem = i;
    }
    return commit(n);
  }
  if (action === "select-stem") {
    const index = Number(data.index);
    if (!Number.isInteger(index) || index < 0 || index >= state.bouquet.length)
      return;
    selectedStem = index;
    render();
    return;
  }
  if (action === "navigate-back") {
    if (state.phase === "reception")
      return commit(selectSection(state, "home"), true);
    n = clone(state);
    n.phase = state.phase === "preview" ? "arrange" : "reception";
    return commit(n, true);
  }
  if (action === "resume") {
    n = clone(state);
    n.ui = { view: null, returnView: null };
    return commit(n, true);
  }
  switch (action) {
    case "open":
      n = clone(state);
      if (n.phase !== "home") return;
      n.phase = "reception";
      n.ui = { view: null, returnView: null };
      return commit(n, true);
    case "arrange":
      if (state.phase !== "reception") return;
      n = clone(state);
      n.phase = "arrange";
      shelf = "flowers";
      return commit(n);
    case "add": {
      if (state.phase !== "arrange" || state.bouquet.length >= maxBranches())
        return;
      const f = byFlower(data.id);
      if (!f || !state.unlocked.includes(f.id) || (f.cold && !state.fridge))
        return;
      selectedStem = state.bouquet.length;
      return commit(setBouquet(state, state.bouquet.concat(data.id)));
    }
    case "subtract": {
      const i = state.bouquet.lastIndexOf(data.id);
      selectedStem = -1;
      return commit(removeStem(state, i));
    }
    case "remove":
      selectedStem = -1;
      return commit(removeStem(state, Number(data.index)));
    case "wrap":
      if (
        state.phase !== "arrange" ||
        !state.unlocked.includes(data.id) ||
        !byWrap(data.id)
      )
        return;
      n = clone(state);
      n.wrap = data.id;
      return commit(n);
    case "clear":
      if (state.phase !== "arrange") return;
      selectedStem = -1;
      return commit(setBouquet(state, []));
    case "shelf":
      shelf = data.tab === "wraps" ? "wraps" : "flowers";
      render();
      return;
    case "preview":
      if (state.phase !== "arrange" || legality(state)) return;
      n = clone(state);
      n.phase = "preview";
      selectedStem = n.bouquet.length - 1;
      return commit(n, true);
    case "back-arrange":
      if (state.phase !== "preview") return;
      n = clone(state);
      n.phase = "arrange";
      return commit(n, true);
    case "shape":
      if (state.phase !== "preview" || !SHAPES.includes(data.shape)) return;
      n = clone(state);
      n.shape = data.shape;
      n.layout = makeLayout(n.bouquet.length, n.shape);
      return commit(n);
    case "deliver":
      n = delivery(state);
      if (n === state) return;
      busy = true;
      try {
        await commit(n, true);
      } finally {
        busy = false;
        render();
      }
      return;
    case "advance":
      return commit(advance(state), true);
    case "buy":
      return commit(buy(state, data.id));
    case "next-day":
      return commit(nextDay(state), true);
  }
}
root.addEventListener("click", (e) => {
  if (e.target.id === "flower-info-overlay") {
    closeFlowerInfo();
    return;
  }
  const b = e.target.closest("button[data-action]");
  if (!b || b.disabled) return;
  if (b.dataset.action === "boot") {
    boot();
    return;
  }
  dispatch(b.dataset.action, b.dataset);
});
root.addEventListener("keydown", (e) => {
  const dialog = root.querySelector('[role="dialog"]');
  if (dialog && infoFlowerId && e.key === "Escape") {
    e.preventDefault();
    closeFlowerInfo();
    return;
  }
  if (dialog && e.key === "Tab") {
    const items = Array.from(
      dialog.querySelectorAll('button:not(:disabled),summary,[tabindex="0"]'),
    );
    if (items.length) {
      const index = items.indexOf(document.activeElement),
        next = (index + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      e.preventDefault();
      items[next].focus();
    }
    return;
  }
  const tab = e.target.closest('.shelf-tabs [role="tab"]');
  if (tab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    shelf =
      e.key === "Home"
        ? "flowers"
        : e.key === "End"
          ? "wraps"
          : shelf === "flowers"
            ? "wraps"
            : "flowers";
    render();
    root.querySelector(`#tab-${shelf}`).focus();
  }
  const stem = e.target.closest("[data-stem]"),
    decor = e.target.closest("[data-decor]");
  if (stem && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    selectedStem = Number(stem.dataset.stem);
    render();
  }
  if (decor && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    selectedDecor = decor.dataset.decor;
    render();
  }
});
function svgPoint(svg, e) {
  const p = svg.createSVGPoint();
  p.x = e.clientX;
  p.y = e.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
root.addEventListener("pointerdown", (e) => {
  if (
    !state ||
    infoFlowerId ||
    locked() ||
    state.growth.pendingLevel ||
    e.button > 0
  )
    return;
  const stem = e.target.closest(".editable-bouquet [data-stem]"),
    decor = e.target.closest(".editing-store [data-decor]");
  if (!stem && !decor) return;
  const el = stem || decor,
    svg = el.ownerSVGElement,
    p = svgPoint(svg, e);
  e.preventDefault();
  if (stem) {
    selectedStem = Number(stem.dataset.stem);
    root
      .querySelectorAll(".stem-selected")
      .forEach((x) => x.classList.remove("stem-selected"));
    stem.classList.add("stem-selected");
    grab = {
      kind: "stem",
      index: selectedStem,
      origin: clone(state.layout[selectedStem]),
    };
  } else {
    selectedDecor = decor.dataset.decor;
    root
      .querySelectorAll(".decor-selected")
      .forEach((x) => x.classList.remove("decor-selected"));
    decor.classList.add("decor-selected");
    grab = {
      kind: "decor",
      id: selectedDecor,
      origin: clone(state.store.placements.find((p) => p.id === selectedDecor)),
    };
  }
  grab.svg = svg;
  grab.element = el;
  grab.start = p;
  grab.last = clone(grab.origin);
  grab.pointerId = e.pointerId;
  svg.setPointerCapture(e.pointerId);
});
root.addEventListener("pointermove", (e) => {
  if (!grab || e.pointerId !== grab.pointerId) return;
  e.preventDefault();
  const p = svgPoint(grab.svg, e),
    stem = grab.kind === "stem";
  grab.last.x = clamp(
    grab.origin.x + p.x - grab.start.x,
    stem ? 65 : 25,
    stem ? 295 : 415,
  );
  grab.last.y = clamp(
    grab.origin.y + p.y - grab.start.y,
    stem ? 32 : 100,
    stem ? 190 : 310,
  );
  grab.element.setAttribute(
    "transform",
    stem
      ? stemTransform(grab.last)
      : `translate(${grab.last.x} ${grab.last.y})`,
  );
});
function finishDrag(e) {
  if (!grab || e.pointerId !== grab.pointerId) return;
  const g = grab;
  grab = null;
  if (g.kind === "stem") {
    const n = clone(state);
    n.layout[g.index] = {
      x: Math.round(g.last.x),
      y: Math.round(g.last.y),
      r: g.last.r,
    };
    commit(n);
  } else commit(placeDecor(state, g.id, g.last.x, g.last.y));
}
root.addEventListener("pointerup", finishDrag);
root.addEventListener("pointercancel", finishDrag);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearTimeout(feedbackTimer);
  else if (state && !infoFlowerId) {
    revenueSync?.queue(state.growth.lifetimeIncome);
    render();
  }
});
async function applySafeArea() {
  root.style.setProperty("--viewport-height", `${window.innerHeight}px`);
  const mini = window.xhs && window.xhs.miniTool,
    v = await clientVersion();
  if (
    v === null ||
    v < 9490 ||
    !mini ||
    typeof mini.getWindowInfo !== "function"
  )
    return;
  try {
    const r = await mini.getWindowInfo();
    if (!r || !r.safeArea || !r.windowHeight) return;
    const layout = headerLayout(r);
    for (const [key, value] of Object.entries({
      top: layout.top,
      "row-height": layout.height,
      left: layout.left,
      right: layout.right,
    }))
      root.style.setProperty(`--header-${key}`, `${value}px`);
    root.style.setProperty("--safe-bottom", `${layout.bottom}px`);
  } catch (_) {}
}
window.addEventListener("resize", applySafeArea);
async function boot() {
  if (booting) return;
  booting = true;
  try {
    store = new SaveStore(await platformStorage());
    const saved = await store.load();
    state = saved.state || freshState();
    if (!saved.state || saved.migrated) await store.save(state);
    if (saved.migrated)
      recovery = "旧版进度已保留，新增开店花材已补齐。新订单可搭配更多花枝。";
    else if (saved.recovered) recovery = "已从上一份有效记录恢复进度。";
    revenueSync?.dispose();
    revenueSync = new RevenueSync({
      submit: (income) => submitRevenue(income),
      onStatus: (result) => {
        if (result.available === false) {
          rankUnavailable = true;
          rankMessage = "排行榜暂未开放。";
        } else if (result.available) {
          rankUnavailable = false;
        }
        if (state && ["mine", "ranking"].includes(state.ui.view)) render();
      },
    });
    render();
    revenueSync.queue(state.growth.lifetimeIncome);
    applySafeArea();
  } catch (error) {
    state = null;
    root.innerHTML = `<main class="boot error-screen">${brandMark}<h1>先把进度安顿好。</h1><p role="alert">${esc(error.message || "暂时无法读取进度，请重试。")}</p><p class="quiet">不会自动清空或覆盖已有存档。</p>${button("boot", "重新读取进度")}</main>`;
  } finally {
    booting = false;
  }
}
boot();
