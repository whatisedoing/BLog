/* BeerLog statistics: Overview, Top rated, Year in review.
   Loaded after the main script in index.html. It reads the main script's
   beers / allCk lists and draws into #stBody. Nothing here changes your data. */
(function(){
"use strict";

const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MONL = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const DOWL = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const INF = 8.64e15;

const S = {
  tab: "overview",
  ov: { type: "12m", y: null, my: null, mm: null, from: "", to: "" },
  top: { type: "all", y: null, my: null, mm: null, from: "", to: "" },
  metric: "drinks", gran: "auto", brk: "family", brkAll: false,
  topSort: "rating", topN: 10,
  yir: null, yirTop: 5,
  tagDim: "brewery", tagVal: null, tagSort: "rating", tagQ: "", tagListSort: "n", tagN: 30, ckN: 25,
  recN: 10, flavMin: 3,
  gx: "ibu", gy: "srm", gScale: "abs", gZones: true, gSel: null, gZone: null, gZoom: null
};

/* ---------- tiny helpers ---------- */
function el(tag, cls, text){ const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function btn(cls, text, fn){ const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; }
const low = x => ((x == null ? "" : x) + "").trim().toLowerCase();
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const parseISO = s => { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); };
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

(function css(){
  if (document.getElementById("stCss")) return;
  const s = document.createElement("style"); s.id = "stCss";
  s.textContent = [
    ".st-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 4px}",
    ".st-tile{background:var(--leather);border:1px solid var(--line);border-radius:6px;padding:10px 12px}",
    ".st-tile .v{font-size:1.65rem;color:var(--brass);line-height:1.2}",
    ".st-tile .l{color:var(--parchment);font-size:.88rem}",
    ".st-tile .d{color:var(--muted);font-size:.78rem;margin-top:2px}",
    ".st-chart{display:flex;align-items:flex-end;gap:2px;margin-top:10px}",
    ".st-col{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;cursor:pointer}",
    ".st-bw{height:100px;width:100%;display:flex;align-items:flex-end}",
    ".st-col i{display:block;width:100%;background:#6b5230;border-radius:2px 2px 0 0}",
    ".st-col.max i{background:var(--brass)}",
    ".st-col.sel i{outline:2px solid var(--parchment);outline-offset:1px}",
    ".st-col small{font-size:.66rem;color:var(--muted);line-height:1.5;white-space:nowrap}",
    ".st-axis{display:flex;justify-content:space-between;color:var(--muted);font-size:.78rem;margin-top:4px}",
    ".st-cap{min-height:1.5em;margin-top:8px;font-size:.92rem}",
    ".st-sub{color:var(--muted);font-size:.88rem;margin:2px 0 4px}",
    ".st-h{font-size:1rem;color:var(--brass);margin:18px 0 2px;font-weight:normal;font-style:italic}",
    ".st-note{background:var(--leather);border:1px solid var(--line);border-radius:6px;padding:11px 12px;" +
      "margin-top:10px;font-size:.92rem;line-height:1.5}",
    ".st-note b{color:var(--brass);font-weight:normal}",
    ".trow{display:flex;gap:10px;align-items:baseline;padding:8px 0;border-top:1px solid rgba(74,56,38,.6)}",
    ".trow:first-child{border-top:none}",
    ".ty{width:42px;flex:none;color:var(--brass)}",
    ".tmix{display:flex;gap:6px;flex-wrap:wrap}",
    ".tpill{border:1px solid var(--line);border-radius:999px;padding:3px 10px;font-size:.78rem;" +
      "color:var(--parchment);cursor:pointer}",
    ".st-grp{margin:12px 0 0}",
    ".st-grp .lbl{margin:0 0 6px}",
    ".st-lrow{padding:7px 0}",
    ".st-lrow .t{display:flex;justify-content:space-between;gap:10px}",
    ".st-lrow .t span:last-child{color:var(--muted);white-space:nowrap}",
    ".st-r{display:flex;align-items:center;gap:8px;white-space:nowrap}",
    ".st-rn{color:var(--brass)}",
    ".st-hl{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--line)}",
    ".st-hl:last-child{border-bottom:none}",
    ".st-hl .k{color:var(--muted)}",
    ".st-hl .x{text-align:right}",
    ".st-more{margin-top:10px;width:100%}",
    ".st-big{font-size:1.05rem;margin:2px 0 8px}",
    "#stBody h2{margin-top:22px}",
    "#stBody select{margin-top:8px}",
    "#stTabs{overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none;-webkit-overflow-scrolling:touch}",
    "#stTabs::-webkit-scrollbar{display:none}",
    "#stTabs .tab{flex:0 0 auto;white-space:nowrap;padding:8px 13px}",
    ".st-tag{display:block;width:100%;margin:0 0 8px;padding:10px 13px;text-align:left;border:1px solid var(--line);",
    " border-radius:12px;background:var(--leather);color:inherit;font-size:1rem}",
    ".st-tag:hover{background:var(--leather2);border-color:rgba(209,160,73,.45)}",
    ".st-tag .t{display:flex;justify-content:space-between;gap:10px;align-items:baseline}",
    ".st-tag .t b{font-weight:normal;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".st-tag .t span{color:var(--brass);white-space:nowrap;font-size:.9rem;font-family:system-ui,sans-serif}",
    ".st-tag .st-cnt{margin-top:5px;font-size:.74rem;color:var(--muted);font-family:system-ui,sans-serif}",
    ".st-back{width:auto;margin:0 0 10px;padding:7px 13px;border-radius:999px;font-size:.85rem}",
    ".st-flav{padding:9px 0}",
    ".st-flav .t{display:flex;justify-content:space-between;gap:10px;align-items:baseline}",
    ".st-flav .t b{font-weight:normal}",
    ".st-flav .t span{white-space:nowrap;font-family:system-ui,sans-serif;font-size:.86rem;color:var(--brass)}",
    ".st-flav .t span i{font-style:normal;color:var(--muted);margin-left:6px}",
    ".st-up{color:#8fc0a4}",
    ".st-dn{color:#c98f8f}",
    ".st-mini{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}",
    ".st-mini span{border:1px solid rgba(209,160,73,.4);border-radius:999px;padding:3px 10px;font-size:.72rem;color:#cbb690;font-family:system-ui,sans-serif}",
    "#stBody input.st-find{margin-top:10px}"
  ].join("\n");
  document.head.appendChild(s);
})();

/* ---------- data ---------- */
function prep(){
  const byId = {}; beers.forEach(b => { byId[b.id] = b; });
  const list = allCk.map(c => {
    const d = new Date(c.checked_in_at);
    const r = c.rating == null ? null : parseFloat(c.rating);
    return { c: c, b: byId[c.beer_id] || {}, d: d, ms: d.getTime(), r: isNaN(r) ? null : r };
  }).filter(x => !isNaN(x.ms)).sort((a, b) => a.ms - b.ms || (a.c.id < b.c.id ? -1 : 1));
  const seen = new Set();
  list.forEach(x => { x.fresh = !seen.has(x.c.beer_id); seen.add(x.c.beer_id); });
  return list;
}
const inRange = (all, from, to) => all.filter(x => x.ms >= from && x.ms < to);

function summarize(items){
  const bs = new Set(), br = new Set(), st = new Set(); let sum = 0, rated = 0, fresh = 0;
  items.forEach(x => {
    bs.add(x.c.beer_id);
    if (low(x.b.brewery_name)) br.add(low(x.b.brewery_name));
    if (low(x.b.style)) st.add(low(x.b.style));
    if (x.r != null){ sum += x.r; rated++; }
    if (x.fresh) fresh++;
  });
  return { n: items.length, beers: bs.size, breweries: br.size, styles: st.size, avg: rated ? sum / rated : null, rated: rated, fresh: fresh };
}

function countBy(items, fn){
  const m = new Map(); let missing = 0;
  items.forEach(x => {
    let raw = fn(x);
    if (!Array.isArray(raw)) raw = [raw];
    const names = raw.map(v => (v == null ? "" : String(v)).trim()).filter(Boolean);
    if (!names.length){ missing++; return; }
    const seen = new Set();
    names.forEach(name => {
      const k = name.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      let t = m.get(k);
      if (!t){ t = { name: name, n: 0, rated: 0, sum: 0, beers: new Set(), last: 0 }; m.set(k, t); }
      t.n++;
      if (x.r != null){ t.rated++; t.sum += x.r; }
      t.beers.add(x.c.beer_id);
      if (x.ms > t.last) t.last = x.ms;
    });
  });
  const list = [...m.values()];
  list.forEach(t => { t.avg = t.rated ? t.sum / t.rated : null; t.nbeers = t.beers.size; });
  list.sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1));
  return { list: list, missing: missing };
}
function flavOf(x){ const f = x.c.flavour_tags; return Array.isArray(f) ? f : []; }

function topBeers(items, mode){
  const m = new Map();
  items.forEach(x => {
    let t = m.get(x.c.beer_id);
    if (!t){ t = { id: x.c.beer_id, beer: x.b, n: 0, rated: 0, sum: 0, last: 0 }; m.set(x.c.beer_id, t); }
    t.n++; if (x.r != null){ t.rated++; t.sum += x.r; }
    if (x.ms > t.last) t.last = x.ms;
  });
  let arr = [...m.values()];
  arr.forEach(t => { t.avg = t.rated ? t.sum / t.rated : null; });
  if (mode === "drunk"){
    arr.sort((a, b) => b.n - a.n || (b.avg == null ? -1 : b.avg) - (a.avg == null ? -1 : a.avg) || b.last - a.last);
  } else {
    arr = arr.filter(t => t.avg != null);
    arr.sort((a, b) => b.avg - a.avg || b.rated - a.rated || b.last - a.last);
  }
  return arr;
}

/* ---------- time ranges ---------- */
function bounds(R){
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), tom = addD(today, 1);
  const cy = now.getFullYear();
  const mk = (a, b) => ({ from: a.getTime(), to: b.getTime() });
  let from, to, label, prev = null, prevLabel = "";
  if (R.type === "all"){
    return { from: -INF, to: INF, label: "All time", prev: null, prevLabel: "" };
  } else if (R.type === "12m"){
    from = new Date(tom.getFullYear() - 1, tom.getMonth(), tom.getDate()); to = tom;
    label = "the past 12 months";
    prev = mk(new Date(from.getFullYear() - 1, from.getMonth(), from.getDate()), from); prevLabel = "the 12 months before";
  } else if (R.type === "30d"){
    from = addD(today, -29); to = tom; label = "the past 30 days";
    prev = mk(addD(from, -30), from); prevLabel = "the 30 days before";
  } else if (R.type === "ytd" || (R.type === "year" && R.y === cy)){
    from = new Date(cy, 0, 1); to = tom; label = cy + " so far";
    prev = mk(new Date(cy - 1, 0, 1), new Date(tom.getFullYear() - 1, tom.getMonth(), tom.getDate())); prevLabel = "same period in " + (cy - 1);
  } else if (R.type === "year"){
    from = new Date(R.y, 0, 1); to = new Date(R.y + 1, 0, 1); label = String(R.y);
    prev = mk(new Date(R.y - 1, 0, 1), from); prevLabel = String(R.y - 1);
  } else if (R.type === "lastmonth" || R.type === "month"){
    let y, m;
    if (R.type === "lastmonth"){ const p = new Date(now.getFullYear(), now.getMonth() - 1, 1); y = p.getFullYear(); m = p.getMonth(); }
    else { y = R.my; m = R.mm; }
    from = new Date(y, m, 1); to = new Date(y, m + 1, 1); label = MONL[m] + " " + y;
    const p = new Date(y, m - 1, 1);
    prev = mk(p, from); prevLabel = MONL[p.getMonth()] + " " + p.getFullYear();
  } else { // custom
    let a = R.from ? parseISO(R.from) : today, b = R.to ? parseISO(R.to) : today;
    if (b < a){ const t = a; a = b; b = t; }
    from = a; to = addD(b, 1);
    label = a.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) + " to " +
            b.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    const days = Math.round((to - from) / 864e5);
    prev = mk(addD(from, -days), from); prevLabel = "the period before";
  }
  return { from: from.getTime(), to: to.getTime(), label: label, prev: prev, prevLabel: prevLabel };
}

function ensure(R){
  const now = new Date();
  if (R.type === "year" && R.y == null) R.y = now.getFullYear();
  if (R.type === "month" && R.my == null){ const p = new Date(now.getFullYear(), now.getMonth() - 1, 1); R.my = p.getFullYear(); R.mm = p.getMonth(); }
  if (R.type === "custom" && !R.from){ R.from = iso(new Date(now.getFullYear(), 0, 1)); R.to = iso(now); }
}

function rangeUI(parent, R, all, onChange){
  const types = [["all","All time"],["12m","Past 12 months"],["30d","Past 30 days"],["ytd","This year"],["lastmonth","Last month"],
                 ["year","A year"],["month","A month"],["custom","Custom dates"]];
  const wrap = el("div", "st-grp"), chips = el("div", "chips");
  types.forEach(t => chips.appendChild(btn("chip" + (R.type === t[0] ? " on" : ""), t[1], () => { R.type = t[0]; ensure(R); onChange(); })));
  wrap.appendChild(chips);
  const firstY = all.length ? all[0].d.getFullYear() : new Date().getFullYear(), lastY = new Date().getFullYear();
  const yearSel = (val, set) => {
    const s = document.createElement("select"); s.setAttribute("aria-label", "Year");
    for (let y = lastY; y >= firstY; y--){ const o = document.createElement("option"); o.value = y; o.textContent = y; if (y === val) o.selected = true; s.appendChild(o); }
    s.addEventListener("change", () => { set(parseInt(s.value, 10)); onChange(); });
    return s;
  };
  if (R.type === "year"){
    wrap.appendChild(yearSel(R.y, v => { R.y = v; }));
  } else if (R.type === "month"){
    const g = el("div", "grid2"), ms = document.createElement("select"); ms.setAttribute("aria-label", "Month");
    MONL.forEach((n, i) => { const o = document.createElement("option"); o.value = i; o.textContent = n; if (i === R.mm) o.selected = true; ms.appendChild(o); });
    ms.addEventListener("change", () => { R.mm = parseInt(ms.value, 10); onChange(); });
    g.appendChild(ms); g.appendChild(yearSel(R.my, v => { R.my = v; }));
    wrap.appendChild(g);
  } else if (R.type === "custom"){
    const g = el("div", "grid2");
    [["from", "From"], ["to", "To"]].forEach(p => {
      const box = el("div"); const l = el("label", "", p[1]); const inp = document.createElement("input");
      inp.type = "date"; inp.value = R[p[0]] || "";
      inp.addEventListener("change", () => { if (inp.value){ R[p[0]] = inp.value; onChange(); } });
      box.appendChild(l); box.appendChild(inp); g.appendChild(box);
    });
    wrap.appendChild(g);
  }
  parent.appendChild(wrap);
}

/* ---------- reusable pieces ---------- */
function delta(cur, prev, label, dec){
  if (prev == null || cur == null) return "";
  let d = cur - prev; if (dec) d = +d.toFixed(dec);
  if (d === 0) return "no change vs " + label;
  return (d > 0 ? "+" : "−") + (dec ? Math.abs(d).toFixed(dec) : Math.abs(d)) + " vs " + label;
}

function tiles(parent, cur, prev, pl){
  const g = el("div", "st-tiles");
  [["Check-ins", cur.n, prev && prev.n, 0], ["Different beers", cur.beers, prev && prev.beers, 0],
   ["Breweries", cur.breweries, prev && prev.breweries, 0], ["Styles", cur.styles, prev && prev.styles, 0],
   ["Average rating", cur.avg, prev && prev.avg, 2], ["New to you", cur.fresh, prev && prev.fresh, 0]].forEach(r => {
    const t = el("div", "st-tile");
    t.appendChild(el("div", "v", r[1] == null ? "–" : (r[3] ? r[1].toFixed(r[3]) : String(r[1]))));
    t.appendChild(el("div", "l", r[0]));
    const d = prev ? delta(r[1], r[2], pl, r[3]) : "";
    if (d) t.appendChild(el("div", "d", d));
    g.appendChild(t);
  });
  parent.appendChild(g);
}

function barChart(parent, items, o){
  o = o || {};
  const vals = items.map(i => i.v).filter(v => v != null);
  const base = o.base || 0;
  const mx = (o.max || Math.max(1, ...vals)) - base;
  let top = -1, best = 0;
  items.forEach((it, i) => { if (it.v != null && it.v > best){ best = it.v; top = i; } });
  const chart = el("div", "st-chart"), cap = el("div", "st-cap");
  items.forEach((it, i) => {
    const col = el("div", "st-col" + (i === top ? " max" : ""));
    col.setAttribute("role", "img"); col.setAttribute("aria-label", it.tip);
    if (items.length <= 13) col.appendChild(el("small", "", it.v == null ? "" : (o.vfmt ? o.vfmt(it.v) : String(it.v))));
    const bw = el("div", "st-bw"), bar = document.createElement("i");
    bar.style.height = (it.v > base ? Math.max(2, Math.round((it.v - base) / mx * 100)) : 0) + "px";
    bw.appendChild(bar); col.appendChild(bw);
    if (items.length <= 14) col.appendChild(el("small", "", it.lab));
    col.addEventListener("click", () => {
      chart.querySelectorAll(".sel").forEach(x => x.classList.remove("sel"));
      col.classList.add("sel"); cap.textContent = it.tip;
    });
    chart.appendChild(col);
  });
  parent.appendChild(chart);
  if (items.length > 14){
    const ax = el("div", "st-axis");
    ax.appendChild(el("span", "", items[0].full)); ax.appendChild(el("span", "", items[Math.floor(items.length / 2)].full));
    ax.appendChild(el("span", "", items[items.length - 1].full));
    parent.appendChild(ax);
  }
  cap.textContent = top >= 0 ? "Highest: " + items[top].tip + ". Tap a bar to see another." : "Nothing to show yet.";
  parent.appendChild(cap);
}

function barList(parent, rows, total){
  const mx = Math.max(1, ...rows.map(r => r.n));
  rows.forEach(r => {
    const row = el("div", "st-lrow"), t = el("div", "t");
    t.appendChild(el("span", "", r.name)); t.appendChild(el("span", "", r.n));
    row.appendChild(t);
    const bar = el("div", "bar"), f = document.createElement("i"); f.style.width = (r.n / mx * 100) + "%";
    bar.appendChild(f); row.appendChild(bar); parent.appendChild(row);
  });
}

function h2(parent, text){ parent.appendChild(el("h2", "", text)); }
function card(parent){ const c = el("section", "card"); parent.appendChild(c); return c; }

function weekdayChart(parent, items){
  const n = [0, 0, 0, 0, 0, 0, 0];
  items.forEach(x => { n[x.d.getDay()]++; });
  barChart(parent, n.map((v, i) => ({ v: v, lab: DOW[i], full: DOW[i], tip: DOWL[i] + ": " + plural(v, "check-in", "check-ins") })));
}

function histogram(parent, items){
  const bins = new Array(20).fill(0); let rated = 0;
  items.forEach(x => { if (x.r == null) return; rated++; bins[Math.max(0, Math.min(19, Math.round(x.r * 4) - 1))]++; });
  if (!rated){ parent.appendChild(el("div", "empty", "No ratings in this period.")); return; }
  barChart(parent, bins.map((v, i) => {
    const s = ((i + 1) / 4).toFixed(2);
    return { v: v, lab: s, full: s, tip: s + " stars: " + plural(v, "check-in", "check-ins") };
  }));
}

function beerRow(rank, t){
  const row = el("div", "entry hit"), top = el("div", "top");
  top.appendChild(el("div", "name", rank + ". " + (t.beer.name || "Unknown beer")));
  if (t.avg != null){
    const r = el("div", "st-r"); r.appendChild(starsEl(t.avg)); r.appendChild(el("span", "st-rn", t.avg.toFixed(2))); top.appendChild(r);
  }
  row.appendChild(top);
  const sub = [t.beer.brewery_name, t.beer.style].filter(Boolean).join(", ");
  if (sub) row.appendChild(el("div", "sub", sub));
  row.appendChild(el("div", "sub", countText(t.n) + (t.rated !== t.n ? " (" + t.rated + " rated)" : "")));
  row.addEventListener("click", () => { window.statsScroll = window.scrollY; (typeof goBeer === "function" ? goBeer : openBeer)(t.id, "stats"); });
  return row;
}

function beerList(parent, arr, n, onMore, moreStep){
  if (!arr.length){ parent.appendChild(el("div", "empty", "No rated beers in this period.")); return; }
  arr.slice(0, n).forEach((t, i) => parent.appendChild(beerRow(i + 1, t)));
  if (arr.length > n) parent.appendChild(btn("quiet st-more", "Show more (" + Math.min(moreStep, arr.length - n) + " more)", onMore));
}

/* ---------- time chart ---------- */
const GRANS = ["day", "week", "month", "year"];
function bstart(d, g){
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  if (g === "day") return s;
  if (g === "week") return addD(s, -((s.getDay() + 6) % 7));
  if (g === "month") return new Date(d.getFullYear(), d.getMonth(), 1);
  return new Date(d.getFullYear(), 0, 1);
}
function bnext(d, g){
  if (g === "day") return addD(d, 1);
  if (g === "week") return addD(d, 7);
  if (g === "month") return new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return new Date(d.getFullYear() + 1, 0, 1);
}
function makeBuckets(startMs, endMs, g){
  const out = []; let d = bstart(new Date(startMs), g);
  while (d.getTime() < endMs && out.length < 5000){ out.push(d); d = bnext(d, g); }
  return out;
}
function blabel(d, g, n){
  if (g === "day") return n <= 14 ? String(d.getDate()) : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "2-digit" });
  if (g === "week") return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "2-digit" });
  if (g === "month") return n <= 14 ? MON[d.getMonth()] : MON[d.getMonth()] + " " + d.getFullYear();
  return String(d.getFullYear());
}
function btip(d, g){
  if (g === "day") return d.toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });
  if (g === "week") return "Week of " + d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  if (g === "month") return MONL[d.getMonth()] + " " + d.getFullYear();
  return String(d.getFullYear());
}

function timeChart(parent, items, bd){
  const startMs = bd.from <= 0 ? (items.length ? items[0].ms : Date.now()) : bd.from;
  const tomorrow = addD(new Date(), 1).getTime();
  const endMs = Math.min(bd.to, tomorrow);
  const spanDays = Math.max(1, (endMs - startMs) / 864e5);
  let g = S.gran === "auto" ? (spanDays <= 45 ? "day" : spanDays <= 200 ? "week" : spanDays <= 365 * 3 ? "month" : "year") : S.gran;
  let b = makeBuckets(startMs, endMs, g);
  while (b.length > 500 && GRANS.indexOf(g) < 3){ g = GRANS[GRANS.indexOf(g) + 1]; b = makeBuckets(startMs, endMs, g); }
  const idx = new Map(); b.forEach((d, i) => idx.set(d.getTime(), i));
  const agg = b.map(() => ({ n: 0, sum: 0, rated: 0, fresh: 0 }));
  items.forEach(x => {
    const i = idx.get(bstart(x.d, g).getTime()); if (i == null) return;
    const a = agg[i]; a.n++; if (x.r != null){ a.sum += x.r; a.rated++; } if (x.fresh) a.fresh++;
  });
  const m = S.metric;
  const rows = b.map((d, i) => {
    const a = agg[i];
    const v = m === "drinks" ? a.n : m === "new" ? a.fresh : (a.rated ? a.sum / a.rated : null);
    const txt = m === "drinks" ? plural(a.n, "check-in", "check-ins") : m === "new" ? plural(a.fresh, "new beer", "new beers")
              : (a.rated ? "average " + (a.sum / a.rated).toFixed(2) : "no ratings");
    return { v: v, lab: blabel(d, g, b.length), full: blabel(d, g, 99), tip: btip(d, g) + ": " + txt };
  });
  barChart(parent, rows, { max: m === "avg" ? 5 : null, vfmt: m === "avg" ? (v => v.toFixed(1)) : null });
  parent.appendChild(el("div", "st-sub", "Each bar is one " + g + "."));
}

/* ---------- Overview tab ---------- */
const DIMS = [
  ["brewery", "Brewery", x => x.b.brewery_name, "breweries"],
  ["style", "Style", x => x.b.style, "styles"],
  ["flavour", "Flavour", flavOf, "flavours"],
  ["family", "Style family", x => x.b.style_family, "style families"],
  ["serving", "Serving", x => (typeof SERVE_MAP !== "undefined" && SERVE_MAP[x.c.serving_style]) || x.c.serving_style, "servings"],
  ["venue", "Venue", x => x.c.venue_name, "venues"],
  ["country", "Country", x => x.b.brewery_country, "countries"],
  ["region", "Province or state", x => low(x.b.brewery_region) ? x.b.brewery_region.trim() + (low(x.b.brewery_country) ? ", " + x.b.brewery_country.trim() : "") : "", "provinces and states"]
];
const dimPlural = d => d[3] || (d[1].toLowerCase() + "s");

function chipRow(parent, opts, cur, set){
  const row = el("div", "chips st-grp");
  opts.forEach(o => row.appendChild(btn("chip" + (cur === o[0] ? " on" : ""), o[1], () => { set(o[0]); render(); })));
  parent.appendChild(row);
}

function overview(root, all){
  const R = S.ov; ensure(R);
  h2(root, "Period");
  rangeUI(root, R, all, render);
  const bd = bounds(R), items = inRange(all, bd.from, bd.to);
  root.appendChild(el("div", "st-sub", "Showing " + (R.type === "all" ? "all time" : bd.label) + ": " + plural(items.length, "check-in", "check-ins") + "."));
  if (!items.length){ root.appendChild(el("div", "empty", "No check-ins in this period.")); return; }
  const cur = summarize(items);
  let prev = null;
  if (bd.prev){ const p = summarize(inRange(all, bd.prev.from, bd.prev.to)); if (p.n) prev = p; }
  tiles(root, cur, prev, bd.prevLabel);

  h2(root, "Over time");
  let c = card(root);
  chipRow(c, [["drinks", "Check-ins"], ["avg", "Average rating"], ["new", "New beers"]], S.metric, v => { S.metric = v; });
  chipRow(c, [["auto", "Auto"], ["day", "Day"], ["week", "Week"], ["month", "Month"], ["year", "Year"]], S.gran, v => { S.gran = v; });
  timeChart(c, items, bd);

  h2(root, "By day of the week");
  c = card(root); weekdayChart(c, items);

  h2(root, "Breakdown");
  c = card(root);
  chipRow(c, DIMS.map(d => [d[0], d[1]]), S.brk, v => { S.brk = v; S.brkAll = false; });
  const dim = DIMS.find(d => d[0] === S.brk), res = countBy(items, dim[2]);
  const box = el("div", "st-grp");
  if (!res.list.length) box.appendChild(el("div", "empty", "Nothing recorded for this in the period."));
  else {
    box.appendChild(el("div", "st-sub", plural(res.list.length, "different value", "different values") + (res.missing ? "; " + plural(res.missing, "check-in", "check-ins") + " without one" : "") + "."));
    barList(box, S.brkAll ? res.list : res.list.slice(0, 10));
    if (res.list.length > 10) box.appendChild(btn("quiet st-more", S.brkAll ? "Show top 10" : "Show all " + res.list.length, () => { S.brkAll = !S.brkAll; render(); }));
  }
  c.appendChild(box);

  h2(root, "Ratings given");
  c = card(root);
  c.appendChild(el("div", "st-big", cur.avg == null ? "No ratings" : "Average " + cur.avg.toFixed(2) + " across " + plural(cur.rated, "rating", "ratings")));
  histogram(c, items);
}

/* ---------- Top rated tab ---------- */
function topTab(root, all){
  const R = S.top; ensure(R);
  h2(root, "Period");
  rangeUI(root, R, all, () => { S.topN = 10; render(); });
  const bd = bounds(R), items = inRange(all, bd.from, bd.to);
  chipRow(root, [["rating", "Highest rated"], ["drunk", "Most often"]], S.topSort, v => { S.topSort = v; S.topN = 10; });
  const arr = topBeers(items, S.topSort);
  root.appendChild(el("div", "st-sub", (R.type === "all" ? "All time" : bd.label.charAt(0).toUpperCase() + bd.label.slice(1)) + ": " +
    plural(items.length, "check-in", "check-ins") + ", " + plural(arr.length, "beer", "beers") + " listed. " +
    (S.topSort === "rating" ? "Beers are ranked by their average rating in this period; ties go to the beer rated more often, then the more recent one."
                            : "Beers are ranked by how many times you checked them in; ties go to the higher rating.")));
  const c = card(root);
  beerList(c, arr, S.topN, () => { S.topN += 15; render(); }, 15);
}

/* ---------- Year in review tab ---------- */
function highlight(parent, k, x){ const r = el("div", "st-hl"); r.appendChild(el("span", "k", k)); r.appendChild(el("span", "x", x)); parent.appendChild(r); }
function deltaSentence(n, prevN, pl){
  if (prevN == null) return "";
  const d = n - prevN;
  if (d === 0) return " That matches " + (/^same/.test(pl) ? "the " : "") + pl + ".";
  return " That is " + Math.abs(d) + (d > 0 ? " more" : " fewer") + " than " + (/^same/.test(pl) ? "the " : "") + pl + ".";
}

function yearTab(root, all){
  const counts = {}; all.forEach(x => { const y = x.d.getFullYear(); counts[y] = (counts[y] || 0) + 1; });
  const years = Object.keys(counts).map(Number).filter(y => counts[y] >= 5).sort((a, b) => b - a);
  if (!years.length){ root.appendChild(el("div", "empty", "A year shows up here once it has at least 5 check-ins.")); return; }
  if (years.indexOf(S.yir) < 0) S.yir = years[0];
  const Y = S.yir, curY = new Date().getFullYear();
  const chips = el("div", "chips st-grp");
  years.forEach(y => chips.appendChild(btn("chip" + (y === Y ? " on" : ""), String(y), () => { S.yir = y; S.yirTop = 5; render(); })));
  root.appendChild(chips);

  const bd = bounds({ type: "year", y: Y }), items = inRange(all, bd.from, bd.to);
  const pItems = bd.prev ? inRange(all, bd.prev.from, bd.prev.to) : [];
  const cur = summarize(items), prev = pItems.length ? summarize(pItems) : null, pl = bd.prevLabel;
  const so = Y === curY ? " so far" : "";
  h2(root, "Your " + Y + so);
  root.appendChild(el("div", "st-sub", plural(items.length, "check-in", "check-ins") + (so ? ", compared with the same stretch of " + (Y - 1) + "." : ".")));
  tiles(root, cur, prev, pl);

  h2(root, "Highlights");
  let c = card(root);
  const tb = countBy(items, x => x.b.brewery_name).list[0], ts = countBy(items, x => x.b.style).list[0],
        tf = countBy(items, x => x.b.style_family).list[0], tv = countBy(items, x => x.c.venue_name).list[0],
        tsv = countBy(items, x => (typeof SERVE_MAP !== "undefined" && SERVE_MAP[x.c.serving_style]) || x.c.serving_style).list[0],
        mb = topBeers(items, "drunk")[0];
  if (tb) highlight(c, "Top brewery", tb.name + " (" + tb.n + ")");
  if (ts) highlight(c, "Top style", ts.name + " (" + ts.n + ")");
  if (tf && (!ts || low(tf.name) !== low(ts.name))) highlight(c, "Top style family", tf.name + " (" + tf.n + ")");
  if (tsv) highlight(c, "Most common serving", tsv.name + " (" + tsv.n + ")");
  if (tv) highlight(c, "Top venue", tv.name + " (" + tv.n + ")");
  if (mb && mb.n > 1) highlight(c, "Most checked-in beer", (mb.beer.name || "Unknown beer") + " (" + mb.n + ")");

  h2(root, "Top rated beers");
  c = card(root);
  beerList(c, topBeers(items, "rating"), S.yirTop, () => { S.yirTop += 5; render(); }, 5);

  h2(root, "Check-ins by month");
  c = card(root);
  const mn = new Array(12).fill(0); items.forEach(x => { mn[x.d.getMonth()]++; });
  barChart(c, mn.map((v, i) => ({ v: v, lab: MON[i], full: MON[i], tip: MONL[i] + " " + Y + ": " + plural(v, "check-in", "check-ins") })));

  h2(root, "By day of the week");
  c = card(root); weekdayChart(c, items);

  h2(root, "Breweries");
  c = card(root);
  c.appendChild(el("div", "st-big", "You drank from " + plural(cur.breweries, "different brewery", "different breweries") + "." +
    deltaSentence(cur.breweries, prev ? prev.breweries : null, pl)));
  barList(c, countBy(items, x => x.b.brewery_name).list.slice(0, 5));

  h2(root, "Styles");
  c = card(root);
  c.appendChild(el("div", "st-big", "You tried " + plural(cur.styles, "different style", "different styles") + "." +
    deltaSentence(cur.styles, prev ? prev.styles : null, pl)));
  barList(c, countBy(items, x => x.b.style).list.slice(0, 5));

  const sv = countBy(items, x => (typeof SERVE_MAP !== "undefined" && SERVE_MAP[x.c.serving_style]) || x.c.serving_style).list;
  if (sv.length){ h2(root, "How you drank"); c = card(root); barList(c, sv); }
  const vn = countBy(items, x => x.c.venue_name).list;
  if (vn.length){ h2(root, "Venues"); c = card(root); c.appendChild(el("div", "st-sub", plural(vn.length, "different venue", "different venues") + ".")); barList(c, vn.slice(0, 5)); }

  h2(root, "Ratings given");
  c = card(root);
  c.appendChild(el("div", "st-big", cur.avg == null ? "No ratings" : "Average " + cur.avg.toFixed(2) + " across " + plural(cur.rated, "rating", "ratings")));
  histogram(c, items);

  const earned = [];
  try {
    computeBadges("all").forEach(b => {
      for (let i = 0; i < b.level; i++){
        const dt = b.dates[i] ? new Date(b.dates[i]).getTime() : NaN;
        if (dt >= bd.from && dt < bd.to) earned.push({ ms: dt, t: b.name + ", level " + (i + 1) });
      }
    });
  } catch (e) { /* badges are optional here */ }
  if (earned.length){
    earned.sort((a, b) => a.ms - b.ms);
    h2(root, "Badge levels earned");
    c = card(root);
    c.appendChild(el("div", "st-sub", plural(earned.length, "level", "levels") + " in " + Y + "."));
    earned.forEach(e => highlight(c, new Date(e.ms).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }), e.t));
  }
}


/* ---------- Tags: browse every check-in behind a brewery, style or flavour ---------- */
function ckRow(x){
  const row = el("div", "entry hit"), top = el("div", "top");
  top.appendChild(el("div", "name", x.b.name || "Unknown beer"));
  if (x.r != null){
    const r = el("div", "st-r"); r.appendChild(starsEl(x.r)); r.appendChild(el("span", "st-rn", x.r.toFixed(2)));
    top.appendChild(r);
  }
  row.appendChild(top);
  const a = [S.tagVal && S.tagDim === "brewery" ? "" : x.b.brewery_name, fmtDate(x.c.checked_in_at)].filter(Boolean);
  if (a.length) row.appendChild(el("div", "sub", a.join(" \u00b7 ")));
  const b = [x.c.serving_style, x.c.venue_name].filter(Boolean);
  if (b.length) row.appendChild(el("div", "sub", b.join(" \u00b7 ")));
  row.addEventListener("click", () => {
    window.statsScroll = window.scrollY;
    (typeof goBeer === "function" ? goBeer : openBeer)(x.c.beer_id, "stats");
  });
  return row;
}
function openTag(dim, val){
  S.tab = "tags"; S.tagDim = dim; S.tagVal = val; S.ckN = 25; S.tagSort = "rating";
  if (typeof pushState === "function") pushState({ view: "stats", tab: "tags", tagDim: dim, tagVal: val });
  render(); window.scrollTo(0, 0);
}
function matchesTag(x, dim, val){
  const d = DIMS.find(y => y[0] === dim); if (!d) return false;
  let raw = d[2](x); if (!Array.isArray(raw)) raw = [raw];
  return raw.some(v => low(v) === low(val));
}
function tagsTab(root, all){
  const dim = DIMS.find(d => d[0] === S.tagDim) || DIMS[0];
  if (S.tagVal){ tagDetail(root, all, dim); return; }
  h2(root, "Browse by");
  chipRow(root, DIMS.map(d => [d[0], d[1]]), S.tagDim, v => { S.tagDim = v; S.tagQ = ""; S.tagN = 30; });
  const res = countBy(all, dim[2]);
  if (!res.list.length){ root.appendChild(el("div", "empty", "Nothing recorded for this yet.")); return; }
  const c = card(root);
  if (res.list.length > 12){
    const inp = document.createElement("input");
    inp.className = "st-find"; inp.type = "search"; inp.autocomplete = "off";
    inp.placeholder = "Search " + dimPlural(dim); inp.value = S.tagQ;
    inp.addEventListener("input", () => { S.tagQ = inp.value; S.tagN = 30; draw(); });
    c.appendChild(inp);
  }
  chipRow(c, [["n", "Most check-ins"], ["rating", "Highest rated"], ["az", "A to Z"]], S.tagListSort,
    v => { S.tagListSort = v; S.tagN = 30; });
  const box = el("div", "st-grp"); c.appendChild(box);
  function draw(){
    box.innerHTML = "";
    const q = S.tagQ.trim().toLowerCase();
    let list = res.list.filter(t => !q || t.name.toLowerCase().indexOf(q) >= 0);
    if (S.tagListSort === "rating") list = list.slice().sort((a, b) => (b.avg == null ? -1 : b.avg) - (a.avg == null ? -1 : a.avg) || b.n - a.n);
    else if (S.tagListSort === "az") list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    box.appendChild(el("div", "st-sub", list.length + " " + (list.length === 1 ? dim[1].toLowerCase() : dimPlural(dim)) +
      (res.missing && !q ? "; " + plural(res.missing, "check-in", "check-ins") + " without one" : "")));
    if (!list.length){ box.appendChild(el("div", "empty", "Nothing matches that.")); return; }
    list.slice(0, S.tagN).forEach(t => {
      const b = btn("st-tag", "", () => openTag(S.tagDim, t.name));
      const row = el("div", "t");
      row.appendChild(el("b", "", t.name));
      const right = el("span");
      right.textContent = t.avg != null ? "\u2605 " + t.avg.toFixed(2) : "not rated";
      row.appendChild(right);
      b.appendChild(row);
      const mx = Math.max.apply(null, list.map(y => y.n));
      const bar = el("div", "bar"), f = document.createElement("i");
      f.style.width = (t.n / mx * 100) + "%"; bar.appendChild(f); b.appendChild(bar);
      b.appendChild(el("div", "st-cnt", plural(t.n, "check-in", "check-ins") +
        (S.tagDim === "brewery" || S.tagDim === "flavour" || S.tagDim === "style" ? " \u00b7 " + plural(t.nbeers, "beer", "beers") : "")));
      box.appendChild(b);
    });
    if (list.length > S.tagN) box.appendChild(btn("quiet st-more", "Show more (" + Math.min(30, list.length - S.tagN) + " more)", () => { S.tagN += 30; draw(); }));
  }
  draw();
}
function tagDetail(root, all, dim){
  root.appendChild(btn("quiet st-back", "\u2039 All " + dimPlural(dim), () => {
    S.tagVal = null;
    if (typeof pushState === "function") pushState({ view: "stats", tab: "tags", tagDim: S.tagDim });
    render(); window.scrollTo(0, 0);
  }));
  const items = all.filter(x => matchesTag(x, S.tagDim, S.tagVal));
  root.appendChild(el("h2", "", S.tagVal));
  root.appendChild(el("div", "st-sub", dim[1]));
  if (!items.length){ root.appendChild(el("div", "empty", "No check-ins here.")); return; }
  const sum = summarize(items);
  const g = el("div", "st-tiles");
  [["Check-ins", String(sum.n)], ["Different beers", String(sum.beers)],
   ["Average rating", sum.avg == null ? "\u2013" : sum.avg.toFixed(2)],
   ["Last one", fmtDate(items[items.length - 1].c.checked_in_at)]].forEach(r => {
    const t = el("div", "st-tile");
    t.appendChild(el("div", "v", r[1])); t.appendChild(el("div", "l", r[0]));
    g.appendChild(t);
  });
  root.appendChild(g);
  if (S.tagDim !== "brewery"){
    const br = countBy(items, x => x.b.brewery_name).list.slice(0, 3).map(t => t.name + " (" + t.n + ")").join(", ");
    if (br) root.appendChild(el("div", "st-sub", "Mostly from " + br + "."));
  }
  h2(root, "Check-ins");
  const c = card(root);
  chipRow(c, [["rating", "Highest rated"], ["recent", "Most recent"]], S.tagSort, v => { S.tagSort = v; S.ckN = 25; });
  const sorted = items.slice().sort(S.tagSort === "recent"
    ? (a, b) => b.ms - a.ms
    : (a, b) => (b.r == null ? -1 : b.r) - (a.r == null ? -1 : a.r) || b.ms - a.ms);
  const box = el("div", "st-grp"); c.appendChild(box);
  sorted.slice(0, S.ckN).forEach(x => box.appendChild(ckRow(x)));
  if (sorted.length > S.ckN)
    box.appendChild(btn("quiet st-more", "Show more (" + Math.min(25, sorted.length - S.ckN) + " more)", () => { S.ckN += 25; render(); }));
}

/* ---------- Flavours: which tasting notes go with your better ratings ---------- */
function flavTab(root, all){
  const rated = all.filter(x => x.r != null);
  if (!rated.length){ root.appendChild(el("div", "empty", "Rate a few check-ins and this fills in.")); return; }
  const overall = rated.reduce((t, x) => t + x.r, 0) / rated.length;
  const res = countBy(rated, flavOf);
  const enough = res.list.filter(t => t.rated >= S.flavMin).sort((a, b) => b.avg - a.avg);
  h2(root, "Flavours you rate highest");
  root.appendChild(el("div", "st-sub", "Your average across every rated check-in is " + overall.toFixed(2) +
    ". Each row shows that flavour's average, how far it sits from yours, and how many rated check-ins it covers. " +
    "A flavour appears once you have rated it " + S.flavMin + " times or more; tap one to see those check-ins."));
  if (!enough.length){
    root.appendChild(el("div", "empty", "Not enough rated check-ins carry the same flavour yet."));
    return;
  }
  function flavList(parent, list){
    list.forEach(t => {
      const row = el("div", "st-flav"), head = el("div", "t");
      head.appendChild(el("b", "", t.name));
      const d = t.avg - overall;
      const right = el("span", "", t.avg.toFixed(2));
      const dd = el("i", Math.abs(d) < 0.005 ? "" : (d > 0 ? "st-up" : "st-dn"),
        (d > 0 ? "+" : d < 0 ? "\u2212" : "\u00b1") + Math.abs(d).toFixed(2) + "  \u00b7  " + t.n);
      right.appendChild(dd); head.appendChild(right);
      row.appendChild(head);
      const bar = el("div", "bar"), f = document.createElement("i");
      f.style.width = (t.avg / 5 * 100) + "%";
      if (d < 0) f.style.background = "#8a6a4a";
      bar.appendChild(f); row.appendChild(bar);
      row.addEventListener("click", () => openTag("flavour", t.name));
      row.style.cursor = "pointer";
      parent.appendChild(row);
    });
  }
  let c = card(root);
  flavList(c, enough.slice(0, 8));
  if (enough.length > 10){
    h2(root, "Flavours you rate lowest");
    c = card(root);
    flavList(c, enough.slice(-5).reverse());
  }

  const best = enough.filter(t => t.avg > overall).slice(0, 8);
  h2(root, "Worth another round");
  if (!best.length){
    root.appendChild(el("div", "empty", "Nothing stands out above your average yet."));
    return;
  }
  const names = {}; best.forEach(t => { names[t.name.toLowerCase()] = t.name; });
  root.appendChild(el("div", "st-sub", "Beers you rate above your average that carry " +
    best.map(t => t.name).join(", ") + "."));
  const m = new Map();
  all.forEach(x => {
    let t = m.get(x.c.beer_id);
    if (!t){ t = { id: x.c.beer_id, beer: x.b, n: 0, rated: 0, sum: 0, last: 0, fl: new Set() }; m.set(x.c.beer_id, t); }
    t.n++; if (x.r != null){ t.rated++; t.sum += x.r; }
    if (x.ms > t.last) t.last = x.ms;
    flavOf(x).forEach(f => { const k = low(f); if (names[k]) t.fl.add(k); });
  });
  const picks = [...m.values()].filter(t => t.rated && t.fl.size);
  picks.forEach(t => { t.avg = t.sum / t.rated; });
  const good = picks.filter(t => t.avg >= overall)
    .sort((a, b) => b.avg - a.avg || b.fl.size - a.fl.size || b.last - a.last);
  if (!good.length){ root.appendChild(el("div", "empty", "No beers match those flavours yet.")); return; }
  c = card(root);
  good.slice(0, S.recN).forEach((t, i) => {
    const row = beerRow(i + 1, t);
    const chips = el("div", "st-mini");
    [...t.fl].forEach(k => chips.appendChild(el("span", "", names[k])));
    row.appendChild(chips);
    row.appendChild(el("div", "sub", "Last had " + fmtDate(new Date(t.last).toISOString())));
    c.appendChild(row);
  });
  if (good.length > S.recN)
    c.appendChild(btn("quiet st-more", "Show more (" + Math.min(10, good.length - S.recN) + " more)", () => { S.recN += 10; render(); }));
}

/* ---------- taste grid ---------- */
const SRM_COL = ["#FFE699","#FFE699","#FFD878","#FFCA5A","#FFBF42","#FBB123","#F8A733","#F39C00","#EA8F00",
  "#E58500","#DE7C00","#D77200","#CF6900","#CB6200","#C35900","#BB5100","#B54C00","#B04500","#A63E00",
  "#A13700","#9B3200","#952D00","#8E2900","#882300","#821E00","#7B1A00","#771900","#701400","#6A0E00",
  "#660D00","#5E0B00","#5A0A02","#560903","#520907","#4C0505","#470606","#440607","#3F0708","#3B0607",
  "#3A070B","#36080A"];
const srmCol = v => SRM_COL[Math.max(1, Math.min(40, Math.round(+v || 1)))];
const SRM_WORD = [[3,"straw"],[5,"gold"],[7,"deep gold"],[10,"amber"],[14,"copper"],[18,"red-brown"],
  [24,"brown"],[30,"dark brown"],[40,"black"]];
const srmWord = v => (SRM_WORD.find(w => v <= w[0]) || SRM_WORD[SRM_WORD.length - 1])[1];
/* venueRows and friends live in the main script's scope, not on window */
const vRows = () => (typeof venueRows !== "undefined" && venueRows) ? venueRows : [];

function gridCss(){
  if (document.getElementById("gdCss")) return;
  const s = document.createElement("style"); s.id = "gdCss";
  s.textContent = [
    ".gd-wrap{position:relative;margin-top:14px}",
    ".gd-plot{width:100%;display:block;background:#140f0a;border:1px solid var(--line);border-radius:8px;touch-action:none}",
    ".gd-ax{color:var(--muted);font-size:.78rem;display:flex;justify-content:space-between;margin-top:6px}",
    ".gd-up{color:var(--muted);font-size:.78rem;margin-top:14px}",
    ".gd-pick{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}",
    ".gd-pick label{margin:0 0 3px}",
    ".gd-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}",
    ".gd-chip{width:auto;margin:0;padding:6px 12px;font-size:.84rem;background:none;" +
      "border:1px solid var(--line);color:var(--muted);border-radius:999px}",
    ".gd-chip.on{border-color:var(--brass);color:var(--brass);background:rgba(209,160,73,.12)}",
    ".gd-cap{min-height:3.4em;margin-top:10px;background:var(--leather);border:1px solid var(--line);" +
      "border-radius:6px;padding:10px 12px}",
    ".gd-cap .n{font-size:1rem}",
    ".gd-cap .s{color:var(--muted);font-size:.84rem;margin-top:2px}",
    ".gd-cap button{width:auto;margin:8px 0 0;padding:7px 14px;font-size:.86rem}",
    ".gd-key{color:var(--muted);font-size:.78rem;margin-top:10px;line-height:1.7}",
    ".gd-key b{color:var(--parchment);font-weight:normal}",
    ".gd-miss{color:var(--muted);font-size:.8rem;margin-top:8px}"
  ].join("\n");
  document.head.appendChild(s);
}

/* how far a brewery is from the place you drink most */
let homePt = null;
function homePoint(){
  if (homePt) return homePt;
  const counts = {};
  allCk.forEach(c => { const n = low(c.venue_name); if (n) counts[n] = (counts[n] || 0) + 1; });
  let best = null, bestN = 0;
  (vRows()).forEach(v => {
    if (v.lat == null) return;
    /* a venue you actually call home wins outright */
    if (low(v.name) === "home"){ best = v; bestN = Infinity; return; }
    const n = counts[low(v.name)] || 0;
    if (n > bestN){ bestN = n; best = v; }
  });
  homePt = best ? { lat: +best.lat, lng: +best.lng, name: best.name }
                : { lat: 49.8951, lng: -97.1384, name: "Winnipeg" };
  return homePt;
}
function kmBetween(a, b){
  const R = 6371, t = Math.PI / 180;
  const dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
function breweryPoint(b){
  if (b.brewery_lat != null && b.brewery_lng != null) return { lat: +b.brewery_lat, lng: +b.brewery_lng };
  const v = (vRows()).find(x => low(x.name) === low(b.brewery_name) && x.lat != null);
  return v ? { lat: +v.lat, lng: +v.lng } : null;
}
function distOf(b){
  const p = breweryPoint(b);
  if (!p) return null;
  return Math.round(kmBetween(homePoint(), p));
}

/* A beer's bitterness or colour, falling back to the typical value for its style.
   The second item says whether the number is an estimate rather than something you entered. */
function beerVal(b, key){
  if (b[key] != null && b[key] !== "" && !isNaN(+b[key]))
    return [+b[key], (b.est_fields || []).indexOf(key) >= 0];
  const g = (typeof guessFor === "function") ? guessFor(b) : null;
  if (g && g[key] != null) return [+g[key], true];
  return [null, false];
}

const GM = {
  ibu: { label: "Bitterness", unit: "IBU", abs: [0, 100], lo: "Smooth", hi: "Bitter",
    get: e => beerVal(e.b, "ibu")[0], est: e => beerVal(e.b, "ibu")[1] },
  srm: { label: "Colour", unit: "", abs: [1, 40], lo: "Pale", hi: "Dark", flip: true,
    get: e => beerVal(e.b, "srm")[0], est: e => beerVal(e.b, "srm")[1],
    fmt: v => srmWord(v) + " (" + Math.round(v) + " of 40)" },
  abv: { label: "Strength", unit: "% ABV", abs: [0, 12], lo: "Light", hi: "Strong",
    get: e => e.b.abv != null ? +e.b.abv : null },
  rating: { label: "Your rating", unit: "", abs: [1, 5], lo: "Lower", hi: "Higher",
    get: e => e.avg, fmt: v => v.toFixed(2) + " stars" },
  count: { label: "Times you've had it", unit: "", abs: null, lo: "Once", hi: "Often",
    get: e => e.n, fmt: v => plural(v, "check-in", "check-ins") },
  dist: { label: "Brewery distance from home", unit: "km", abs: null, lo: "Near", hi: "Far",
    get: e => distOf(e.b), fmt: v => Math.round(v) + " km away" }
};
const GM_ORDER = ["ibu", "srm", "abv", "rating", "count", "dist"];

/* rough homes of the big style families (x = IBU, y = colour), and something to try if empty */
const STYLE_ZONES = [
  ["Pale lager & pilsner", 6, 42, 2, 7, "a Czech-style pilsner"],
  ["Wheat & blonde", 6, 26, 3, 8, "a hefeweizen or a witbier"],
  ["Sours", 2, 16, 3, 12, "a gose or a fruited kettle sour"],
  ["Pale ale & IPA", 30, 78, 5, 11, "a west coast IPA"],
  ["Amber & brown", 16, 42, 12, 23, "an amber ale or a nut brown"],
  ["Stout & porter", 24, 62, 28, 40, "an oatmeal stout or a porter"]
];

function gridBeers(all){
  const m = new Map();
  all.forEach(x => {
    if (!x.b || !x.b.id) return;
    const e = m.get(x.b.id) || { b: x.b, n: 0, sum: 0, rated: 0, last: 0 };
    e.n++;
    if (x.r != null){ e.sum += x.r; e.rated++; }
    if (x.ms > e.last) e.last = x.ms;
    m.set(x.b.id, e);
  });
  return [...m.values()].map(e => { e.avg = e.rated ? e.sum / e.rated : null; return e; });
}

function gridTab(root, all){
  gridCss();
  const xm = GM[S.gx], ym = GM[S.gy];
  const zonesFit = S.gx === "ibu" && S.gy === "srm";
  root.appendChild(el("div", "st-sub", "Every beer you have logged, placed by two measurements. " +
    "Tap a dot for the beer behind it, and pinch or drag to move around."));

  /* axis pickers */
  const pick = el("div", "gd-pick");
  [["Across", "gx"], ["Up and down", "gy"]].forEach(([lab, key]) => {
    const cell = el("div");
    cell.appendChild(el("label", null, lab));
    const sel = el("select");
    GM_ORDER.forEach(k => {
      const o = el("option", null, GM[k].label + (GM[k].unit ? " (" + GM[k].unit + ")" : ""));
      o.value = k; if (S[key] === k) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", () => {
      const other = key === "gx" ? "gy" : "gx";
      if (sel.value === S[other]) S[other] = S[key];   /* swap rather than double up */
      S[key] = sel.value; S.gSel = null; S.gZone = null; S.gZoom = null; render();
    });
    cell.appendChild(sel); pick.appendChild(cell);
  });
  root.appendChild(pick);

  /* toggles */
  const chips = el("div", "gd-chips");
  function chip(text, on, fn){ chips.appendChild(btn("gd-chip" + (on ? " on" : ""), text, fn)); }
  chip(S.gScale === "abs" ? "Full scale" : "Zoomed to your beers", true,
    () => { S.gScale = S.gScale === "abs" ? "rel" : "abs"; S.gZoom = null; render(); });
  if (zonesFit) chip("Style regions", S.gZones,
    () => { S.gZones = !S.gZones; S.gZone = null; render(); });
  if (S.gZoom) chip("Reset zoom", false, () => { S.gZoom = null; render(); });
  root.appendChild(chips);

  /* the data */
  const rows = gridBeers(all);
  const pts = [];
  let missing = 0;
  rows.forEach(e => {
    const x = xm.get(e), y = ym.get(e);
    if (x == null || y == null || isNaN(x) || isNaN(y)){ missing++; return; }
    pts.push({ e: e, x: x, y: y, est: !!((xm.est && xm.est(e)) || (ym.est && ym.est(e))) });
  });
  if (!pts.length){
    root.appendChild(el("div", "empty", "No beer has both of those recorded yet. " +
      "Fill in the gaps from the menu and they will appear here."));
    return;
  }

  function span(m, vals){
    if (S.gScale === "abs" && m.abs) return m.abs.slice();
    let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (hi - lo < 1e-6){ lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.08;
    return [lo - pad, hi + pad];
  }
  let xs = span(xm, pts.map(p => p.x)), ys = span(ym, pts.map(p => p.y));
  if (S.gZoom){ xs = [S.gZoom[0], S.gZoom[1]]; ys = [S.gZoom[2], S.gZoom[3]]; }

  /* draw */
  const W = 1000, H = 1000, PAD = 34;
  const sx = v => PAD + (v - xs[0]) / (xs[1] - xs[0]) * (W - PAD * 2);
  const sy = v => {
    const t = (v - ys[0]) / (ys[1] - ys[0]);
    return ym.flip ? PAD + t * (H - PAD * 2) : H - PAD - t * (H - PAD * 2);
  };
  const ix = u => xs[0] + (u - PAD) / (W - PAD * 2) * (xs[1] - xs[0]);
  const iy = u => {
    const t = (u - PAD) / (H - PAD * 2);
    return ys[0] + (ym.flip ? t : 1 - t) * (ys[1] - ys[0]);
  };
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("class", "gd-plot");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", xm.label + " against " + ym.label + " for " + pts.length + " beers");
  function mk(tag, attrs){
    const n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(k => n.setAttribute(k, attrs[k]));
    return n;
  }
  const g = document.createElementNS(NS, "g");
  svg.appendChild(g);

  /* which beers sit in each style region */
  const zoneStats = {};
  if (zonesFit){
    STYLE_ZONES.forEach(z => { zoneStats[z[0]] = { n: 0, sum: 0, rated: 0, best: null }; });
    pts.forEach(p => {
      STYLE_ZONES.forEach(z => {
        if (p.x >= z[1] && p.x <= z[2] && p.y >= z[3] && p.y <= z[4]){
          const t = zoneStats[z[0]];
          t.n += p.e.n;
          if (p.e.avg != null){
            t.sum += p.e.avg * p.e.n; t.rated += p.e.n;
            if (!t.best || p.e.avg > t.best.avg) t.best = p.e;
          }
        }
      });
    });
  }

  const zoneGlow = [];
  if (zonesFit && S.gZones){
    const defs = document.createElementNS(NS, "defs");
    const grad = document.createElementNS(NS, "radialGradient");
    grad.setAttribute("id", "gdGlow");
    [[0, .9], [45, .62], [72, .3], [100, 0]].forEach(([off, op]) => {
      const st = document.createElementNS(NS, "stop");
      st.setAttribute("offset", off + "%");
      st.setAttribute("stop-color", "#d1a049");
      st.setAttribute("stop-opacity", op);
      grad.appendChild(st);
    });
    defs.appendChild(grad);
    svg.appendChild(defs);
    STYLE_ZONES.forEach(z => {
      const [name, x1, x2, y1, y2] = z;
      const cx = sx((x1 + x2) / 2), cy = sy((y1 + y2) / 2);
      const rx = Math.abs(sx(x2) - sx(x1)) / 2 * 1.35, ry = Math.abs(sy(y2) - sy(y1)) / 2 * 1.35;
      if (!isFinite(rx) || !isFinite(ry) || rx < 2 || ry < 2) return;
      const on = S.gZone === name, empty = !zoneStats[name].n;
      /* somewhere you have never been glows fainter */
      const e = mk("ellipse", { cx: cx, cy: cy, rx: rx, ry: ry, fill: "url(#gdGlow)",
        opacity: on ? 0.42 : (empty ? 0.06 : 0.15) });
      e.style.cursor = "pointer";
      e.addEventListener("click", ev => { ev.stopPropagation(); S.gZone = on ? null : name; S.gSel = null; render(); });
      g.appendChild(e);
      zoneGlow.push(name);
    });
  }

  /* gridlines and ticks */
  const ticks = (lo, hi) => {
    const step = Math.pow(10, Math.floor(Math.log10(Math.abs(hi - lo) / 4 || 1)));
    const mult = [1, 2, 2.5, 5, 10].find(m => Math.abs(hi - lo) / (step * m) <= 5) || 10;
    const s2 = step * mult;
    const out = [];
    for (let v = Math.ceil(lo / s2) * s2; v <= hi; v += s2) out.push(+v.toFixed(6));
    return out;
  };
  ticks(xs[0], xs[1]).forEach(v => {
    g.appendChild(mk("line", { x1: sx(v), y1: PAD, x2: sx(v), y2: H - PAD, stroke: "#2b2016", "stroke-width": 2 }));
    const t = mk("text", { x: sx(v), y: H - 8, fill: "#7d6c54", "font-size": 22, "text-anchor": "middle" });
    t.textContent = v; g.appendChild(t);
  });
  ticks(Math.min(ys[0], ys[1]), Math.max(ys[0], ys[1])).forEach(v => {
    g.appendChild(mk("line", { x1: PAD, y1: sy(v), x2: W - PAD, y2: sy(v), stroke: "#2b2016", "stroke-width": 2 }));
    const t = mk("text", { x: 6, y: sy(v) - 6, fill: "#7d6c54", "font-size": 22 });
    t.textContent = v; g.appendChild(t);
  });

  /* the beers */
  const maxN = pts.reduce((m, p) => Math.max(m, p.e.n), 1);
  pts.sort((a, b2) => b2.e.n - a.e.n);
  pts.forEach(p => {
    const r = 9 + 15 * Math.sqrt(p.e.n / maxN);
    const fill = beerVal(p.e.b, "srm")[0] != null ? srmCol(beerVal(p.e.b, "srm")[0]) : "#c9a469";
    const c = mk("circle", { cx: sx(p.x), cy: sy(p.y), r: r,
      fill: p.est ? "none" : fill,
      stroke: p.est ? fill : "rgba(239,227,203,.55)",
      "stroke-width": p.est ? 1.5 : 1.5,
      "stroke-dasharray": "none",
      "vector-effect": "non-scaling-stroke" });
    c.style.cursor = "pointer";
    if (S.gSel === p.e.b.id){
      c.setAttribute("stroke", "#efe3cb"); c.setAttribute("stroke-width", 3);
    }
    c.addEventListener("click", ev => { ev.stopPropagation(); S.gSel = p.e.b.id; S.gZone = null; render(); });
    g.appendChild(c);
  });

  root.appendChild(el("div", "gd-up", ym.label + " — " +
    (ym.flip ? ym.lo.toLowerCase() + " at the top, " + ym.hi.toLowerCase() + " at the bottom"
             : ym.hi.toLowerCase() + " at the top, " + ym.lo.toLowerCase() + " at the bottom")));
  const wrap = el("div", "gd-wrap");
  wrap.appendChild(svg);
  root.appendChild(wrap);
  wireGridZoom(svg, g, W, H, ix, iy);

  const ax = el("div", "gd-ax");
  ax.appendChild(el("span", null, "← " + xm.lo));
  ax.appendChild(el("span", null, xm.label + (xm.unit ? " (" + xm.unit + ")" : "")));
  ax.appendChild(el("span", null, xm.hi + " →"));
  root.appendChild(ax);

  /* what you tapped */
  const cap = el("div", "gd-cap");
  const sel = S.gSel && pts.find(p => p.e.b.id === S.gSel);
  const zone = S.gZone && STYLE_ZONES.find(z => z[0] === S.gZone);
  if (sel){
    const b = sel.e.b;
    cap.appendChild(el("div", "n", b.name));
    const bits = [b.brewery_name, b.style].filter(Boolean);
    const fx = xm.fmt ? xm.fmt(sel.x) : sel.x + (xm.unit ? " " + xm.unit : "");
    const fy = ym.fmt ? ym.fmt(sel.y) : sel.y + (ym.unit ? " " + ym.unit : "");
    bits.push(xm.label.toLowerCase() + " " + fx, ym.label.toLowerCase() + " " + fy);
    bits.push(plural(sel.e.n, "check-in", "check-ins"));
    if (sel.e.avg != null) bits.push(sel.e.avg.toFixed(2) + " average");
    cap.appendChild(el("div", "s", bits.join(" · ")));
    if (sel.est) cap.appendChild(el("div", "s",
      "Hollow, because at least one of those is the typical value for the style rather than a number you entered."));
    cap.appendChild(btn("quiet", "Open this beer", () => { if (window.goBeer) goBeer(b.id, "stats"); }));
  } else if (zone){
    const t = zoneStats[zone[0]];
    cap.appendChild(el("div", "n", zone[0]));
    if (!t.n){
      cap.appendChild(el("div", "s", "Nothing here yet. This is a gap in what you have tried — " +
        zone[5] + " would land in this corner."));
    } else {
      const bits = [plural(t.n, "check-in", "check-ins")];
      if (t.rated) bits.push((t.sum / t.rated).toFixed(2) + " average");
      if (t.best) bits.push("best: " + t.best.b.name + " at " + t.best.avg.toFixed(2));
      cap.appendChild(el("div", "s", bits.join(" · ")));
      if (t.best) cap.appendChild(btn("quiet", "Open " + t.best.b.name,
        () => { if (window.goBeer) goBeer(t.best.b.id, "stats"); }));
    }
  } else {
    cap.appendChild(el("div", "s", zonesFit && S.gZones
      ? "Tap a dot for the beer behind it, or a region to see how much of it you have covered."
      : "Tap any dot for the beer behind it."));
  }
  root.appendChild(cap);

  if (zonesFit && S.gZones){
    const seen = STYLE_ZONES.filter(z => zoneStats[z[0]].n).length;
    const gaps = STYLE_ZONES.filter(z => !zoneStats[z[0]].n).map(z => z[0]);
    const line = el("div", "gd-key");
    line.innerHTML = "You have beers in <b>" + seen + " of " + STYLE_ZONES.length + "</b> regions." +
      (gaps.length ? " Still empty: " + gaps.join(", ") + "." : " Every corner covered.");
    root.appendChild(line);
  }

  const nEst = pts.filter(p => p.est).length;
  const key = el("div", "gd-key");
  key.innerHTML = "<b>Bigger dot</b> means more check-ins · <b>dot colour</b> is the beer's own colour · " +
    "<b>hollow dot</b> means the value is the typical one for that style." +
    (nEst ? " <b>" + nEst + " of " + pts.length + "</b> are estimated like that — fill those in from the menu " +
      "and they turn solid, and move to where they really belong." : "") +
    (S.gx === "dist" || S.gy === "dist" ? " Distance is measured from " + homePoint().name + "." : "");
  root.appendChild(key);

  if (missing){
    const m = el("div", "gd-miss");
    m.textContent = missing + (missing === 1 ? " beer is" : " beers are") +
      " missing one of those two and cannot be placed. Fill in the gaps from the menu to add them.";
    root.appendChild(m);
  }
}

/* drag to move, pinch to zoom. The gesture moves a single group for speed,
   then the view is committed and everything redrawn at the new scale. */
function wireGridZoom(svg, g, W, H, ix, iy){
  const pts = new Map();
  let k = 1, tx = 0, ty = 0, start = null, rect = null, u = 1, moved = false;
  const apply = () => g.setAttribute("transform", "translate(" + tx + "," + ty + ") scale(" + k + ")");
  /* a client point in the picture's own coordinates */
  const toVB = (cx, cy) => ({ x: (cx - rect.left) * u, y: (cy - rect.top) * u });
  const mid = () => {
    const a = [...pts.values()];
    return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2,
      d: Math.max(1, Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y)) };
  };
  function measure(){
    rect = svg.getBoundingClientRect();
    u = W / (rect.width || W);
  }
  svg.addEventListener("pointerdown", e => {
    measure();
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (svg.setPointerCapture) try { svg.setPointerCapture(e.pointerId); } catch (err){}
    moved = false;
    start = pts.size >= 2 ? { m: mid(), k: k, tx: tx, ty: ty }
                          : { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
  });
  svg.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size >= 2 && start.m){
      const m = mid();
      const nk = Math.max(0.5, Math.min(30, start.k * (m.d / start.m.d)));
      const pOld = toVB(start.m.x, start.m.y), pNew = toVB(m.x, m.y);
      /* hold the spot between the fingers under the fingers */
      tx = pNew.x - (pOld.x - start.tx) * (nk / start.k);
      ty = pNew.y - (pOld.y - start.ty) * (nk / start.k);
      k = nk; moved = true; apply();
    } else if (start.x != null){
      const dx = (e.clientX - start.x) * u, dy = (e.clientY - start.y) * u;
      if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      tx = start.tx + dx; ty = start.ty + dy;
      apply();
    }
  });
  function finish(e){
    pts.delete(e.pointerId);
    if (pts.size){ start = pts.size >= 2 ? { m: mid(), k: k, tx: tx, ty: ty } : null; return; }
    if (!moved){ k = 1; tx = 0; ty = 0; apply(); start = null; return; }
    const xa = ix((0 - tx) / k), xb = ix((W - tx) / k);
    const ya = iy((0 - ty) / k), yb = iy((H - ty) / k);
    start = null; k = 1; tx = 0; ty = 0;
    if ([xa, xb, ya, yb].some(v => !isFinite(v))){ apply(); return; }
    S.gZoom = [Math.min(xa, xb), Math.max(xa, xb), Math.min(ya, yb), Math.max(ya, yb)];
    render();
  }
  svg.addEventListener("pointerup", finish);
  svg.addEventListener("pointercancel", finish);
  svg.addEventListener("dblclick", () => { S.gZoom = null; render(); });
}


/* ---------- how your drinking has changed over the years ---------- */
function yearBuckets(all){
  const by = {};
  all.forEach(x => {
    const y = new Date(x.ms).getFullYear();
    const t = by[y] || (by[y] = { y: y, n: 0, sum: 0, rated: 0, abv: 0, abvN: 0,
      ibu: 0, ibuN: 0, beers: new Set(), fams: {}, seen: new Set() });
    t.n++;
    if (x.r != null){ t.sum += x.r; t.rated++; }
    const b = x.b || {};
    if (b.id) t.beers.add(b.id);
    if (b.abv != null && !isNaN(+b.abv)){ t.abv += +b.abv; t.abvN++; }
    if (b.ibu != null && !isNaN(+b.ibu)){ t.ibu += +b.ibu; t.ibuN++; }
    const f = b.style_family || (b.style ? familyOf(b.style) : "");
    if (f) t.fams[f] = (t.fams[f] || 0) + 1;
  });
  const years = Object.keys(by).map(Number).sort((a, b) => a - b);
  /* which beers were new that year, counted in order */
  const everSeen = new Set();
  years.forEach(y => {
    const t = by[y];
    t.fresh = 0;
    [...t.beers].forEach(id => { if (!everSeen.has(id)){ everSeen.add(id); t.fresh++; } });
    t.avg = t.rated ? t.sum / t.rated : null;
    t.abvAvg = t.abvN ? t.abv / t.abvN : null;
    t.ibuAvg = t.ibuN ? t.ibu / t.ibuN : null;
    t.topFam = Object.keys(t.fams).sort((a, b) => t.fams[b] - t.fams[a])[0] || "";
  });
  return years.map(y => by[y]);
}

function trendsTab(root, all){
  const rows = yearBuckets(all).filter(t => t.n >= 3);
  if (rows.length < 2){
    root.appendChild(el("div", "empty", "Once you have a couple of years logged, this is where the " +
      "changes show up."));
    return;
  }
  root.appendChild(el("div", "st-sub", "Each year of your log side by side. Tap a bar for its numbers."));

  /* the headline: has your rating drifted? */
  const first = rows.find(t => t.avg != null), last = [...rows].reverse().find(t => t.avg != null);
  if (first && last && first !== last){
    const d = last.avg - first.avg;
    const word = Math.abs(d) < 0.08 ? "held steady at about " + last.avg.toFixed(2)
      : (d > 0 ? "risen from " + first.avg.toFixed(2) + " to " + last.avg.toFixed(2)
               : "fallen from " + first.avg.toFixed(2) + " to " + last.avg.toFixed(2));
    const note = el("div", "st-note");
    note.innerHTML = "Your average rating has <b>" + word + "</b> between " + first.y + " and " + last.y + "." +
      (Math.abs(d) >= 0.08 ? (d > 0
        ? " Either the beer is getting better or you are getting kinder."
        : " Either the beer is getting worse or you are getting harder to please.") : "");
    root.appendChild(note);
  }

  function section(title, sub, items, o){
    root.appendChild(el("h3", "st-h", title));
    if (sub) root.appendChild(el("div", "st-sub", sub));
    const card = el("div", "card");
    barChart(card, items, o || {});
    root.appendChild(card);
  }

  section("Check-ins a year", "", rows.map(t => ({
    lab: String(t.y).slice(2), full: String(t.y), v: t.n,
    tip: t.y + ": " + plural(t.n, "check-in", "check-ins") + ", " + t.beers.size + " different beers"
  })));

  const ratedRows = rows.filter(t => t.avg != null);
  if (ratedRows.length > 1){
    const lo = Math.max(0, Math.floor(Math.min.apply(null, ratedRows.map(t => t.avg)) * 10) / 10 - 0.2);
    const hi = Math.min(5, Math.ceil(Math.max.apply(null, ratedRows.map(t => t.avg)) * 10) / 10 + 0.1);
    section("Average rating a year",
      "The scale runs from " + lo.toFixed(1) + " to " + hi.toFixed(1) + " rather than 0 to 5, " +
      "so the differences are visible. The exact figure is above each bar.",
      ratedRows.map(t => ({
        lab: String(t.y).slice(2), full: String(t.y), v: +t.avg.toFixed(2),
        tip: t.y + ": " + t.avg.toFixed(2) + " across " + plural(t.rated, "rated check-in", "rated check-ins")
      })), { max: hi, base: lo, vfmt: v => v.toFixed(2) });
  }

  section("New beers a year", "Beers you had never logged before that year.", rows.map(t => ({
    lab: String(t.y).slice(2), full: String(t.y), v: t.fresh,
    tip: t.y + ": " + t.fresh + " new, " + (t.n - t.fresh) + " repeats"
  })));

  const abvRows = rows.filter(t => t.abvAvg != null);
  if (abvRows.length > 1){
    section("Average strength a year", "", abvRows.map(t => ({
      lab: String(t.y).slice(2), full: String(t.y), v: +t.abvAvg.toFixed(1),
      tip: t.y + ": " + t.abvAvg.toFixed(1) + "% average ABV"
    })), { vfmt: v => v.toFixed(1) });
  }

  const ibuRows = rows.filter(t => t.ibuAvg != null && t.ibuN >= 3);
  if (ibuRows.length > 1){
    section("Average bitterness a year", "From the beers that have an IBU recorded.", ibuRows.map(t => ({
      lab: String(t.y).slice(2), full: String(t.y), v: Math.round(t.ibuAvg),
      tip: t.y + ": " + Math.round(t.ibuAvg) + " IBU across " + t.ibuN + " beers"
    })));
  }

  /* what you were drinking, year by year */
  root.appendChild(el("h3", "st-h", "What you were drinking"));
  root.appendChild(el("div", "st-sub", "The three styles you logged most each year."));
  const card = el("div", "card");
  rows.slice().reverse().forEach(t => {
    const top3 = Object.keys(t.fams).sort((a, b) => t.fams[b] - t.fams[a]).slice(0, 3);
    const r = el("div", "trow");
    r.appendChild(el("div", "ty", String(t.y)));
    const mix = el("div", "tmix");
    top3.forEach(f => {
      const pill = el("span", "tpill", f + " " + Math.round(t.fams[f] / t.n * 100) + "%");
      pill.addEventListener("click", () => { if (window.statsOpenTag) statsOpenTag("family", f); });
      mix.appendChild(pill);
    });
    if (!top3.length) mix.appendChild(el("span", "meta", "nothing with a style recorded"));
    r.appendChild(mix);
    card.appendChild(r);
  });
  root.appendChild(card);

  /* anything that arrived or vanished */
  const firstFams = new Set(Object.keys(rows[0].fams));
  const lastFams = Object.keys(rows[rows.length - 1].fams);
  const arrived = lastFams.filter(f => !firstFams.has(f));
  const gone = [...firstFams].filter(f => lastFams.indexOf(f) < 0);
  if (arrived.length || gone.length){
    const n = el("div", "st-note");
    const bits = [];
    if (arrived.length) bits.push("<b>" + arrived.slice(0, 3).join(", ") + "</b> showed up in your log since " + rows[0].y);
    if (gone.length) bits.push("<b>" + gone.slice(0, 3).join(", ") + "</b> dropped out of it");
    n.innerHTML = bits.join(", and ") + ".";
    root.appendChild(n);
  }
}

/* ---------- entry point ---------- */
function render(){
  const root = $("stBody"); if (!root) return;
  const tabs = $("stTabs");
  if (!tabs._wired){
    tabs._wired = true;
    tabs.addEventListener("click", e => {
      const t = e.target.closest(".tab"); if (!t) return;
      S.tab = t.dataset.st; render(); window.scrollTo(0, 0);
    });
  }
  tabs.querySelectorAll(".tab").forEach(b => b.classList.toggle("on", b.dataset.st === S.tab));
  root.innerHTML = "";
  const all = prep();
  if (!all.length){ root.appendChild(el("div", "empty", "Statistics will appear once you have some check-ins.")); return; }
  if (S.tab === "trends") trendsTab(root, all);
  else if (S.tab === "grid") gridTab(root, all);
  else if (S.tab === "tags") tagsTab(root, all);
  else if (S.tab === "flavour") flavTab(root, all);
  else if (S.tab === "top") topTab(root, all);
  else if (S.tab === "year") yearTab(root, all);
  else overview(root, all);
}

window.renderStats = render;
window.statsGo = function(tab){
  S.tab = tab || "overview";
  if (window.goView) goView("stats");
  render();
};
window.statsApply = function(st){
  if (!st) return;
  if (st.tab) S.tab = st.tab;
  if (st.tagDim) S.tagDim = st.tagDim;
  S.tagVal = st.tagVal || null;
  if (!$("stats").classList.contains("hidden")) render();
};
window.statsOpenTag = function(dim, val){
  S.tab = "tags"; S.tagDim = dim; S.tagVal = val; S.ckN = 25; S.tagSort = "rating";
};
})();
