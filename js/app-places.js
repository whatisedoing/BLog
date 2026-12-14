/* BeerLog — split out of index.html. Loaded after the main script,
   so it shares the same globals. Order matters: map, then places, then badges. */
/* ---------- fill in the gaps ---------- */
/* beer colour on the SRM scale, 1 (straw) to 40 (black) */
const SRM_HEX = ["#FFE699","#FFE699","#FFD878","#FFCA5A","#FFBF42","#FBB123","#F8A733","#F39C00","#EA8F00",
  "#E58500","#DE7C00","#D77200","#CF6900","#CB6200","#C35900","#BB5100","#B54C00","#B04500","#A63E00",
  "#A13700","#9B3200","#952D00","#8E2900","#882300","#821E00","#7B1A00","#771900","#701400","#6A0E00",
  "#660D00","#5E0B00","#5A0A02","#560903","#520907","#4C0505","#470606","#440607","#3F0708","#3B0607",
  "#3A070B","#36080A"];
function srmHex(v){
  const n = Math.max(1, Math.min(40, Math.round(+v || 1)));
  return SRM_HEX[n];
}
const SRM_PICKS = [2, 3, 4, 6, 8, 10, 13, 17, 20, 25, 30, 35, 40];

/* what a style usually measures, for the one-tap estimate */
const FAM_REF = { "IPA": [55, 7], "Pale Ale": [38, 7], "Stout & Porter": [38, 34], "Lager": [20, 6],
  "Pilsner": [35, 4], "Sour": [9, 6], "Wheat": [13, 5], "Belgian & Farmhouse": [25, 8],
  "Amber & Red": [28, 14], "Brown Ale": [25, 20], "Blonde & Golden": [20, 5],
  "Strong Ale": [48, 18], "Other": [20, 8] };
const STYLE_REF = [
  [/imperial stout|russian imperial|pastry stout/, 60, 40], [/milk stout|sweet stout|oatmeal stout/, 28, 35],
  [/dry stout|irish stout/, 40, 38], [/baltic porter/, 32, 32],
  [/triple ipa|tipa/, 90, 8], [/double ipa|imperial ipa|dipa/, 72, 8],
  [/hazy|new england|neipa|juicy/, 45, 6], [/milkshake/, 30, 6],
  [/session ipa/, 40, 6], [/black ipa/, 65, 32], [/white ipa/, 45, 5], [/brut ipa/, 35, 4],
  [/west coast/, 68, 7],
  [/gose|berliner/, 8, 4], [/lambic|gueuze/, 10, 7], [/fruit(ed)? sour|smoothie sour|slushy/, 8, 8],
  [/kettle sour/, 8, 6],
  [/doppelbock/, 24, 26], [/bock/, 23, 16], [/dunkel/, 20, 18], [/schwarz/, 25, 28],
  [/m[aä]rzen|oktoberfest/, 23, 12], [/vienna/, 24, 12], [/helles/, 18, 4],
  [/k[oö]lsch/, 22, 4], [/cream ale/, 17, 4],
  [/witbier|blanche/, 13, 4], [/hefeweizen|weissbier|weizen/, 13, 5], [/dunkelweizen/, 15, 18],
  [/tripel/, 30, 7], [/dubbel/, 20, 18], [/quad|belgian dark strong/, 25, 24], [/saison/, 25, 7],
  [/barley ?wine/, 65, 18], [/wee heavy|scotch ale/, 25, 20], [/old ale/, 45, 17],
  [/shandy|radler/, 8, 4], [/cider/, 5, 3], [/fruit beer/, 12, 6], [/pumpkin/, 18, 14],
  [/brown ale/, 25, 20], [/mild/, 16, 17], [/red ale|irish red/, 25, 13], [/amber/, 30, 14],
  [/pale lager|light lager|lager - pale/, 12, 4], [/pilsner|pils\b/, 35, 4]
];
function guessFor(beer){
  const st = (beer.style || "").toLowerCase();
  for (const [re, ibu, srm] of STYLE_REF) if (re.test(st)) return { ibu: ibu, srm: srm };
  const fam = beer.style_family || familyOf(beer.style || "");
  const r = FAM_REF[fam];
  return r ? { ibu: r[0], srm: r[1] } : null;
}

const FILL_FIELDS = [["abv", "ABV"], ["ibu", "IBU"], ["srm", "Colour"], ["style", "Style"]];
function missingOf(b){
  return FILL_FIELDS.filter(([k]) => b[k] == null || b[k] === "").map(([, label]) => label);
}
let fillTab = "beers", fillOpen = null;

function renderFill(){
  document.querySelectorAll("#fillTabs .tab").forEach(t => t.classList.toggle("on", t.dataset.fl === fillTab));
  let dl = $("flStyles");
  if (!dl){ dl = document.createElement("datalist"); dl.id = "flStyles"; document.body.appendChild(dl); }
  dl.innerHTML = "";
  [...new Set(beers.map(b => b.style).filter(Boolean))].sort().forEach(v => {
    const o = document.createElement("option"); o.value = v; dl.appendChild(o);
  });
  const box = $("fillBody"); box.innerHTML = "";
  if (fillTab === "beers") renderFillBeers(box); else renderFillPlaces(box);
}

function renderFillBeers(box){
  $("fillWhy").textContent = "The taste grid needs a bitterness and a colour for every beer. " +
    "These are the ones still missing something, most-drunk first.";
  const rows = beers.map(b => ({ beer: b, n: (stats[b.id] || {}).n || 0, gaps: missingOf(b) }))
    .filter(r => r.gaps.length)
    .sort((a, b2) => b2.n - a.n || a.beer.name.localeCompare(b2.beer.name));
  const done = beers.length - rows.length;
  $("fillBar").firstElementChild.style.width = (beers.length ? done / beers.length * 100 : 0) + "%";
  $("fillSum").innerHTML = "<b>" + done + "</b> of " + beers.length + " beers complete · " +
    rows.length + " to go";
  if (!rows.length){
    box.appendChild(div("empty", "Every beer has its details. Nothing to fill in."));
    return;
  }
  const bulk = document.createElement("button");
  bulk.type = "button"; bulk.className = "quiet";
  bulk.textContent = "Estimate all " + rows.length + " from their style";
  bulk.addEventListener("click", () => estimateAll(rows));
  box.appendChild(bulk);
  box.appendChild(div("meta", "Estimates are worked out from the style and show as hollow dots on the " +
    "taste grid, so you can always tell them from numbers you entered yourself."));

  const list = div("card"); list.style.marginTop = "12px";
  rows.slice(0, 60).forEach(r => list.appendChild(fillRow(r)));
  box.appendChild(list);
  if (rows.length > 60) box.appendChild(div("meta", "Showing the first 60. Fill these in and the rest move up."));
}

function fillRow(r){
  const b = r.beer;
  const row = div("fRow");
  const top = div("fTop");
  const nm = div("fName"); nm.textContent = b.name;
  if (b.brewery_name){ const e = document.createElement("em"); e.textContent = " · " + b.brewery_name; nm.appendChild(e); }
  top.appendChild(nm);
  top.appendChild(div("fCount", countText(r.n)));
  row.appendChild(top);
  const gaps = div("fGaps");
  FILL_FIELDS.forEach(([k, label]) => {
    const g = div("fGap" + (b[k] == null || b[k] === "" ? "" : " ok"), label);
    gaps.appendChild(g);
  });
  row.appendChild(gaps);
  top.addEventListener("click", () => {
    const open = row.querySelector(".fEdit");
    if (open){ open.remove(); fillOpen = null; return; }
    document.querySelectorAll("#fillBody .fEdit").forEach(e => e.remove());
    fillOpen = b.id;
    row.appendChild(fillEditor(b, row));
  });
  gaps.addEventListener("click", () => top.click());
  if (fillOpen === b.id) row.appendChild(fillEditor(b, row));
  return row;
}

function fillEditor(b, row){
  const wrap = div("fEdit");
  const grid = div("fGrid");
  function field(label, id, attrs, value, full){
    const cell = div(full ? "fFull" : "");
    const l = document.createElement("label"); l.textContent = label; l.setAttribute("for", id);
    const i = document.createElement("input"); i.id = id;
    Object.keys(attrs).forEach(k => i.setAttribute(k, attrs[k]));
    if (value != null) i.value = value;
    cell.appendChild(l); cell.appendChild(i); grid.appendChild(cell);
    return i;
  }
  const style = field("Style", "fl_style_" + b.id, { list: "flStyles", autocomplete: "off" }, b.style || "", true);
  const abv = field("ABV %", "fl_abv_" + b.id, { type: "number", step: "0.1", min: "0", max: "30", inputmode: "decimal" }, b.abv != null ? b.abv : "");
  const ibu = field("IBU", "fl_ibu_" + b.id, { type: "number", step: "1", min: "0", max: "150", inputmode: "numeric" }, b.ibu != null ? b.ibu : "");
  wrap.appendChild(grid);

  const cl = document.createElement("label"); cl.textContent = "Colour"; wrap.appendChild(cl);
  const colr = div("fColr");
  const chip = div("fChip");
  const sw = div("fSwatches");
  let srmVal = b.srm != null ? +b.srm : null;
  function paint(){
    chip.style.background = srmVal == null ? "transparent" : srmHex(srmVal);
    chip.textContent = "";
    if (srmVal == null){ chip.style.border = "1px dashed var(--line)"; }
    else chip.style.border = "1px solid var(--line)";
    sw.querySelectorAll(".fSw").forEach(x => x.classList.toggle("on", +x.dataset.srm === srmVal));
  }
  SRM_PICKS.forEach(v => {
    const s = document.createElement("button");
    s.type = "button"; s.className = "fSw"; s.dataset.srm = v;
    s.style.background = srmHex(v);
    s.setAttribute("aria-label", "Colour " + v);
    s.addEventListener("click", () => { srmVal = v; paint(); });
    sw.appendChild(s);
  });
  colr.appendChild(chip); wrap.appendChild(colr); wrap.appendChild(sw);
  paint();

  const msg = div("msg meta");
  const btns = div("fBtns");
  const guess = document.createElement("button");
  guess.type = "button"; guess.className = "fGuess"; guess.textContent = "Use typical values";
  guess.addEventListener("click", () => {
    const g = guessFor(b);
    if (!g){ msg.textContent = "Give it a style first and I can estimate the rest."; return; }
    if (!ibu.value) ibu.value = g.ibu;
    if (srmVal == null){ srmVal = g.srm; paint(); }
    msg.textContent = "Typical for " + (b.style || b.style_family || "this style") + ". Adjust anything that looks wrong.";
  });
  const save = document.createElement("button");
  save.type = "button"; save.textContent = "Save";
  save.addEventListener("click", async () => {
    save.disabled = true; msg.textContent = "Saving…";
    const patch = {};
    const est = (b.est_fields || []).filter(f => f !== "ibu" && f !== "srm");
    const g = guessFor(b);
    if (style.value.trim() !== (b.style || "")){
      patch.style = style.value.trim() || null;
      patch.style_family = patch.style ? familyOf(patch.style) : null;
    }
    if (abv.value !== "") patch.abv = parseFloat(abv.value);
    if (ibu.value !== ""){
      patch.ibu = parseInt(ibu.value, 10);
      if (g && patch.ibu === g.ibu && (b.ibu == null)) est.push("ibu");
    }
    if (srmVal != null){
      patch.srm = srmVal;
      if (g && srmVal === g.srm && b.srm == null) est.push("srm");
    }
    patch.est_fields = est;
    const r = await db.from("beers").update(patch).eq("id", b.id);
    save.disabled = false;
    if (r.error){ msg.textContent = "Could not save: " + r.error.message; msg.className = "msg err"; return; }
    Object.assign(b, patch);
    fillOpen = null;
    renderFill();
  });
  btns.appendChild(guess); btns.appendChild(save);
  wrap.appendChild(btns); wrap.appendChild(msg);
  return wrap;
}

async function estimateAll(rows){
  const box = $("fillBody");
  const note = div("meta", "Estimating…");
  box.prepend(note);
  let n = 0, skipped = 0, failed = 0;
  const jobs = [];
  rows.forEach(r => {
    const b = r.beer;
    const g = guessFor(b);
    if (!g){ skipped++; return; }
    const patch = {}, est = (b.est_fields || []).slice();
    if (b.ibu == null){ patch.ibu = g.ibu; if (est.indexOf("ibu") < 0) est.push("ibu"); }
    if (b.srm == null){ patch.srm = g.srm; if (est.indexOf("srm") < 0) est.push("srm"); }
    if (!Object.keys(patch).length) return;
    patch.est_fields = est;
    jobs.push({ beer: b, patch: patch });
  });
  /* a few at a time, so several hundred beers don't mean several hundred waits */
  let next = 0;
  async function worker(){
    while (next < jobs.length){
      const j = jobs[next++];
      try {
        const res = await db.from("beers").update(j.patch).eq("id", j.beer.id);
        if (res.error) failed++; else { Object.assign(j.beer, j.patch); n++; }
      } catch (e){ failed++; }
      note.textContent = "Estimating… " + (n + failed) + " of " + jobs.length;
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, jobs.length) }, worker));
  note.remove();
  renderFill();
  $("fillSum").innerHTML += " · <span class='ok'>estimated " + n + "</span>" +
    (skipped ? " · " + skipped + " need a style first" : "") +
    (failed ? " · <span class='err'>" + failed + " wouldn't save</span>" : "");
}

/* ---------- places that still need a pin ---------- */
function renderFillPlaces(box){
  $("fillWhy").textContent = "Every brewery and venue you have used that is not pinned exactly \u2014 " +
    "never looked up, or only placed on its city centre. Most check-ins first.";
  /* everything you have actually used, not only what is already in the venues table */
  const all = placeIndex("venue").map(p => ({ p: p, kind: "venue" }))
    .concat(placeIndex("brewery").map(p => ({ p: p, kind: "brewery" })));
  const rows = all.filter(x => x.p.pin !== "exact").sort((a, b) => b.p.n - a.p.n ||
    a.p.name.localeCompare(b.p.name));
  const placed = all.length - rows.length;
  $("fillBar").firstElementChild.style.width = (all.length ? placed / all.length * 100 : 0) + "%";
  $("fillSum").innerHTML = "<b>" + placed + "</b> of " + all.length + " places pinned exactly \u00b7 " +
    rows.length + " to go";
  if (!rows.length){
    box.appendChild(div("empty", all.length
      ? "Every place has a precise pin."
      : "No places yet. Check in somewhere and it will appear here."));
    return;
  }
  const list = div("card");
  rows.slice(0, 80).forEach(x => {
    const row = div("fPin");
    const t = div("");
    const nm = div("fName"); nm.textContent = x.p.name;
    t.appendChild(nm);
    t.appendChild(div("fCount", [x.kind === "brewery" ? "Brewery" : "Venue",
      x.p.pin === "none" ? "not placed" : "city centre only", x.p.city].filter(Boolean).join(" \u00b7 ") +
      (x.p.n ? " \u00b7 " + countText(x.p.n) : "")));
    row.appendChild(t);
    const b = document.createElement("button");
    b.type = "button"; b.textContent = x.p.pin === "none" ? "Place it" : "Move pin";
    b.addEventListener("click", async () => {
      placeKey = { kind: x.kind, name: x.p.name };
      await placePin();
    });
    row.appendChild(b);
    list.appendChild(row);
  });
  box.appendChild(list);
  if (rows.length > 80) box.appendChild(div("meta", "Showing the first 80 of " + rows.length + "."));
}

function countAtPlace(name){
  const k = (name || "").toLowerCase();
  let n = 0;
  allCk.forEach(c => { if ((c.venue_name || "").toLowerCase() === k) n++; });
  if (n) return n;
  const ids = beers.filter(b => (b.brewery_name || "").toLowerCase() === k).map(b => b.id);
  if (!ids.length) return 0;
  allCk.forEach(c => { if (ids.indexOf(c.beer_id) >= 0) n++; });
  return n;
}

let pinMap = null, pinMarker = null, pinTarget = null;
async function openPin(v){
  const ok = await ensureLeaflet();
  if (!ok){ alert("Couldn't load the map. Check your connection and try again."); return; }
  pinTarget = v;
  let wrap = $("pinWrap");
  if (!wrap){
    wrap = document.createElement("div"); wrap.id = "pinWrap"; wrap.className = "hidden";
    wrap.innerHTML = '<div class="pinCard"><h3 id="pinName"></h3>' +
      '<div class="meta">Tap the map or drag the pin. Search to jump somewhere first.</div>' +
      '<div class="pinSearch" style="margin-top:10px"><input id="pinQ" placeholder="Search an address or place">' +
      '<button type="button" id="pinGo" class="quiet">Find</button></div>' +
      '<div id="pinMap"></div><div class="meta" id="pinPos" style="margin-top:8px"></div>' +
      '<div class="pinRow"><button type="button" class="quiet" id="pinCancel">Cancel</button>' +
      '<button type="button" id="pinSave">Save this spot</button></div></div>';
    document.body.appendChild(wrap);
    $("pinCancel").addEventListener("click", closePin);
    wrap.addEventListener("click", e => { if (e.target === wrap) closePin(); });
    $("pinGo").addEventListener("click", pinSearch);
    $("pinQ").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); pinSearch(); } });
    $("pinSave").addEventListener("click", savePin);
    wireClears(wrap);
  }
  wrap.classList.remove("hidden");
  $("pinName").textContent = v.name;
  $("pinQ").value = v.name + (v.city ? ", " + v.city : "");
  if ($("pinQ")._clrToggle) $("pinQ")._clrToggle();
  const lat = v.lat != null ? +v.lat : 49.8951, lng = v.lng != null ? +v.lng : -97.1384;
  if (!pinMap){
    pinMap = L.map("pinMap", { zoomControl: true }).setView([lat, lng], v.lat != null ? 15 : 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(pinMap);
    const pinIcon = L.divIcon({ className: "", iconSize: [26, 34], iconAnchor: [13, 33],
      html: '<svg viewBox="0 0 24 32" width="26" height="34" aria-hidden="true">' +
            '<path d="M12,1A9,9 0 0,0 3,10C3,17 12,31 12,31C12,31 21,17 21,10A9,9 0 0,0 12,1Z" ' +
            'fill="#d1a049" stroke="#f0cf8e" stroke-width="1.6"/>' +
            '<circle cx="12" cy="10" r="3.4" fill="#1b1209"/></svg>' });
    pinMarker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(pinMap);
    pinMarker.on("dragend", showPinPos);
    pinMap.on("click", e => { pinMarker.setLatLng(e.latlng); showPinPos(); });
  } else {
    pinMap.setView([lat, lng], v.lat != null ? 15 : 12);
    pinMarker.setLatLng([lat, lng]);
  }
  showPinPos();
  setTimeout(() => pinMap.invalidateSize(), 80);
}
function showPinPos(){
  const p = pinMarker.getLatLng();
  $("pinPos").textContent = p.lat.toFixed(5) + ", " + p.lng.toFixed(5);
}
function closePin(){ const w = $("pinWrap"); if (w) w.classList.add("hidden"); pinTarget = null; }
async function pinSearch(){
  const q = $("pinQ").value.trim();
  if (!q) return;
  $("pinPos").textContent = "Searching…";
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" +
      encodeURIComponent(q), { headers: { "Accept": "application/json" } });
    const d = await r.json();
    if (!d.length){ $("pinPos").textContent = "Nothing found — drag the pin instead."; return; }
    const ll = [parseFloat(d[0].lat), parseFloat(d[0].lon)];
    pinMap.setView(ll, 16);
    pinMarker.setLatLng(ll);
    showPinPos();
  } catch (e){ $("pinPos").textContent = "Couldn't reach OpenStreetMap just now."; }
}
async function savePin(){
  if (!pinTarget) return;
  const p = pinMarker.getLatLng();
  $("pinSave").disabled = true;
  $("pinPos").textContent = "Saving…";
  const row = { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6), approx: false };
  const r = await db.from("venues").update(row).eq("id", pinTarget.id);
  $("pinSave").disabled = false;
  if (r.error){ $("pinPos").textContent = "Could not save: " + r.error.message; return; }
  Object.assign(pinTarget, row);
  rememberVenueGeo(pinTarget.name, row.lat, row.lng, pinTarget.city, pinTarget.region,
    pinTarget.country, pinTarget.kind, pinTarget.osm_id);
  closePin();
  mapFitted = false;
  if (currentView === "place") renderPlace();
  else renderFill();
}

document.querySelectorAll("#fillTabs .tab").forEach(t => t.addEventListener("click", () => {
  fillTab = t.dataset.fl; fillOpen = null; renderFill();
}));
$("fillBtn").addEventListener("click", () => { back(); setTimeout(() => goView("fill"), 60); });

/* ---------- Log sub-tabs: beers, breweries, venues ---------- */
let logTab = "beers", plSort = "n", plQ = "", plN = 40, plTimer = null;
let placeKey = null, plEditing = false, plMergeTarget = null, plCkSort = "recent";
let plMapObj = null, plMapMark = null;

/* the same place can be stored under several spellings; a write must cover them all */
function rawNames(kind, name){
  const k = lcv(name), out = new Set();
  if (kind === "brewery") beers.forEach(b => { if (lcv(b.brewery_name) === k) out.add(b.brewery_name); });
  else allCk.forEach(c => { if (lcv(c.venue_name) === k) out.add(c.venue_name); });
  return [...out];
}
function venueRowFor(name){
  const k = lcv(name);
  return venueRows.find(v => lcv(v.name) === k) || null;
}

/* every brewery or venue you have used, with its totals */
function placeIndex(kind){
  const out = new Map();
  function slot(name, city, region, country){
    const k = lcv(name);
    if (!k) return null;
    let p = out.get(k);
    if (!p){
      p = { name: name.trim(), city: city || "", region: region || "", country: country || "",
        n: 0, sum: 0, rated: 0, beers: new Set(), last: null, first: null, top: null };
      out.set(k, p);
    }
    if (!p.city && city) p.city = city;
    if (!p.region && region) p.region = region;
    if (!p.country && country) p.country = country;
    return p;
  }
  const byId = {}; beers.forEach(b => byId[b.id] = b);
  allCk.forEach(c => {
    const b = byId[c.beer_id];
    const p = kind === "brewery"
      ? (b && b.brewery_name ? slot(b.brewery_name, b.brewery_city, b.brewery_region, b.brewery_country) : null)
      : (c.venue_name ? slot(c.venue_name, c.venue_city) : null);
    if (!p) return;
    p.n++;
    if (b) p.beers.add(b.id);
    const r = c.rating == null ? null : parseFloat(c.rating);
    if (r != null && !isNaN(r)){
      p.sum += r; p.rated++;
      if (!p.top || r > p.top.r) p.top = { r: r, beer: b };
    }
    if (!p.last || c.checked_in_at > p.last) p.last = c.checked_in_at;
    if (!p.first || c.checked_in_at < p.first) p.first = c.checked_in_at;
  });
  /* a brewery you have in the index but never drunk still deserves a row */
  if (kind === "brewery"){
    beers.forEach(b => { if (b.brewery_name) slot(b.brewery_name, b.brewery_city, b.brewery_region, b.brewery_country); });
  }
  return [...out.values()].map(p => {
    p.avg = p.rated ? p.sum / p.rated : null;
    p.nBeers = p.beers.size;
    const v = venueRowFor(p.name);
    p.pin = v && v.lat != null ? (v.approx ? "approx" : "exact") : "none";
    p.row = v;
    return p;
  });
}

function setLogTab(t){
  logTab = t;
  document.querySelectorAll("#logTabs .tab").forEach(b => b.classList.toggle("on", b.dataset.lg === t));
  $("logBeers").classList.toggle("hidden", t !== "beers");
  $("logPlaces").classList.toggle("hidden", t === "beers");
  if (t !== "beers"){ plN = 40; renderPlaces(); }
}

function renderPlaces(){
  const kind = logTab;
  $("plSearch").placeholder = kind === "brewery" ? "Search breweries" : "Search venues";
  const sortBox = $("plSort"); sortBox.innerHTML = "";
  [["n", "Most visited"], ["rating", "Highest rated"], ["recent", "Most recent"], ["name", "By name"]]
    .forEach(o => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip" + (plSort === o[0] ? " on" : ""); b.textContent = o[1];
      b.addEventListener("click", () => { plSort = o[0]; plN = 40; renderPlaces(); });
      sortBox.appendChild(b);
    });
  let list = placeIndex(kind);
  const q = lcv(plQ);
  if (q) list = list.filter(p => lcv(p.name).indexOf(q) >= 0 || lcv(p.city).indexOf(q) >= 0);
  list.sort(plSort === "rating" ? (a, b) => (b.avg == null ? -1 : b.avg) - (a.avg == null ? -1 : a.avg) || b.n - a.n
    : plSort === "recent" ? (a, b) => (b.last || "").localeCompare(a.last || "")
    : plSort === "name" ? (a, b) => a.name.localeCompare(b.name)
    : (a, b) => b.n - a.n || a.name.localeCompare(b.name));

  const noPin = list.filter(p => p.pin !== "exact").length;
  $("plSum").textContent = list.length + (kind === "brewery"
    ? (list.length === 1 ? " brewery" : " breweries") : (list.length === 1 ? " venue" : " venues")) +
    (noPin ? " · " + noPin + " without an exact pin" : "");

  const box = $("plList"); box.innerHTML = "";
  if (!list.length){
    box.appendChild(div("empty", q ? "Nothing matches “" + plQ + "”."
      : "Nothing here yet."));
    return;
  }
  list.slice(0, plN).forEach(p => {
    const row = div("plRow");
    const left = div("");
    left.appendChild(div("n", p.name));
    left.appendChild(div("w", [p.city, p.region,
      p.pin === "exact" ? null : (p.pin === "approx" ? "city centre only" : "no pin")]
      .filter(Boolean).join(" · ")));
    const right = div("r");
    right.innerHTML = "<b>" + (p.avg != null ? p.avg.toFixed(2) : "–") + "</b><br>" +
      countText(p.n);
    row.appendChild(left); row.appendChild(right);
    row.addEventListener("click", () => goPlace(logTab, p.name));
    box.appendChild(row);
  });
  if (list.length > plN){
    const b = document.createElement("button");
    b.type = "button"; b.className = "quiet";
    b.textContent = "Show more (" + Math.min(40, list.length - plN) + " more)";
    b.addEventListener("click", () => { plN += 40; renderPlaces(); });
    box.appendChild(b);
  }
}

function goPlace(kind, name){
  placeKey = { kind: kind, name: name };
  plEditing = false; plMergeTarget = null;
  pushState({ view: "place", pkind: kind, pname: name });
  setView("place");
  window.scrollTo(0, 0);
}

function renderPlace(){
  if (!placeKey) return;
  const kind = placeKey.kind;
  const p = placeIndex(kind).find(x => lcv(x.name) === lcv(placeKey.name));
  if (!p){ showApp(); return; }
  placeKey.name = p.name;
  $("plName").textContent = p.name;
  $("plWhere").textContent = [kind === "brewery" ? "Brewery" : "Venue", p.city, p.region, p.country]
    .filter(Boolean).join(" · ") +
    (p.pin === "exact" ? "" : p.pin === "approx" ? " · pin on the city centre only" : " · not on the map yet");

  const nums = $("plNums"); nums.innerHTML = "";
  function num(v, l){ const d = div(""); d.innerHTML = "<b>" + v + "</b> <span>" + l + "</span>"; nums.appendChild(d); }
  num(p.n, "check-ins");
  num(p.nBeers, p.nBeers === 1 ? "beer" : "beers");
  if (p.avg != null) num(p.avg.toFixed(2), "average");
  $("plTop").textContent = p.top && p.top.beer
    ? "Best here: " + p.top.beer.name + " at " + p.top.r.toFixed(2) +
      (p.first ? " · first visit " + fmtDate(p.first) : "")
    : (p.first ? "First visit " + fmtDate(p.first) : "");

  $("plEdit").classList.toggle("hidden", !plEditing);
  if (plEditing) buildPlaceEdit(p, kind);
  placePreview(p);

  /* the check-ins */
  const byId = {}; beers.forEach(b => byId[b.id] = b);
  const k = lcv(p.name);
  const hits = allCk.filter(c => {
    const b = byId[c.beer_id];
    return kind === "brewery" ? (b && lcv(b.brewery_name) === k) : lcv(c.venue_name) === k;
  });
  const sortBox = $("plCkSort"); sortBox.innerHTML = "";
  [["recent", "Most recent"], ["rating", "Highest rated"], ["name", "By beer"],
   ["style", "By style"]].forEach(o => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip" + (plCkSort === o[0] ? " on" : ""); b.textContent = o[1];
    b.addEventListener("click", () => { plCkSort = o[0]; renderPlace(); });
    sortBox.appendChild(b);
  });
  const rat = c => c.rating == null ? -1 : parseFloat(c.rating);
  const nm = c => (byId[c.beer_id] || {}).name || "";
  const sty = c => (byId[c.beer_id] || {}).style || "";
  hits.sort(plCkSort === "rating" ? (a, b) => rat(b) - rat(a) || (b.checked_in_at || "").localeCompare(a.checked_in_at || "")
    : plCkSort === "name" ? (a, b) => nm(a).localeCompare(nm(b))
    : plCkSort === "style" ? (a, b) => sty(a).localeCompare(sty(b)) || nm(a).localeCompare(nm(b))
    : (a, b) => (b.checked_in_at || "").localeCompare(a.checked_in_at || ""));
  const box = $("plCk"); box.innerHTML = "";
  if (!hits.length){ box.appendChild(div("empty", "No check-ins here yet.")); return; }
  hits.slice(0, 60).forEach(c => {
    const b = byId[c.beer_id] || {};
    const row = div("entry hit lrow"), top = div("top");
    top.appendChild(div("name", b.name || "Unknown beer"));
    if (c.rating != null){
      const r = div("st-r"); r.appendChild(starsEl(parseFloat(c.rating)));
      r.appendChild(div("when", parseFloat(c.rating).toFixed(2)));
      top.appendChild(r);
    }
    row.appendChild(top);
    row.appendChild(div("sub", (kind === "brewery" ? [b.style] : [b.brewery_name, b.style])
      .concat([fmtDate(c.checked_in_at), c.serving_style]).filter(Boolean).join(" · ")));
    if (c.notes) row.appendChild(div("note", c.notes));
    row.addEventListener("click", () => goBeer(c.beer_id, "place"));
    addCkThumb(row, c.photo_url);
    addCkEdit(row, c.id);
    box.appendChild(row);
  });
  fillCkThumbs(box);
  if (hits.length > 60) box.appendChild(div("meta", "Showing the 60 most recent of " + hits.length + "."));
}

/* a small still map of the place, which hands you over to the Map tab */
async function placePreview(p){
  const wrap = $("plMapWrap");
  const v = p.row;
  if (!v || v.lat == null){ wrap.classList.add("hidden"); return; }
  wrap.classList.remove("hidden");
  const ok = await ensureLeaflet();
  if (!ok){ wrap.classList.add("hidden"); return; }
  const ll = [+v.lat, +v.lng];
  if (!plMapObj){
    plMapObj = L.map("plMap", { zoomControl: false, attributionControl: false,
      dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false,
      touchZoom: false, keyboard: false, tap: false }).setView(ll, 14);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(plMapObj);
    plMapMark = L.marker(ll, { icon: L.divIcon({ className: "", iconSize: [22, 22], iconAnchor: [11, 11],
      html: '<div style="width:22px;height:22px;border-radius:50%;background:rgba(209,160,73,.85);' +
            'border:2px solid #f0cf8e;box-shadow:0 2px 8px rgba(0,0,0,.6)"></div>' }) }).addTo(plMapObj);
  } else {
    plMapObj.setView(ll, v.approx ? 11 : 14);
    plMapMark.setLatLng(ll);
  }
  wrap.querySelector(".plMapTap").textContent = v.approx
    ? "City centre only \u00b7 open on the map" : "Open on the map";
  setTimeout(() => plMapObj.invalidateSize(), 80);
}

function buildPlaceEdit(p, kind){
  const box = $("plFields"); box.innerHTML = "";
  const fields = kind === "brewery"
    ? [["Name", "pf_name", p.name], ["City", "pf_city", p.city], ["Province or state", "pf_region", p.region],
       ["Country", "pf_country", p.country]]
    : [["Name", "pf_name", p.name], ["City", "pf_city", p.city]];
  fields.forEach(([lab, id, val]) => {
    const l = document.createElement("label"); l.textContent = lab; l.setAttribute("for", id);
    const i = document.createElement("input"); i.id = id; i.value = val || ""; i.autocomplete = "off";
    box.appendChild(l); box.appendChild(i);
  });
  wireClears(box);
  $("plMsg").textContent = ""; $("plMsg").className = "msg";
  $("plMerge").value = ""; plMergeTarget = null;
  if ($("plMerge")._clrToggle) $("plMerge")._clrToggle();
  $("plMergeHits").classList.add("hidden");
  $("plPinBtn").textContent = p.pin === "none" ? "Put this on the map" : "Move the pin";
}

/* renaming touches every check-in or beer that used the old name */
async function savePlace(){
  const kind = placeKey.kind, old = placeKey.name;
  const msg = $("plMsg");
  const name = $("pf_name").value.trim();
  if (!name){ msg.textContent = "A name is needed."; msg.className = "msg err"; return; }
  const city = $("pf_city").value.trim();
  $("plSave").disabled = true; msg.textContent = "Saving…"; msg.className = "msg";
  try {
    if (kind === "brewery"){
      const patch = { brewery_name: name, brewery_city: city || null,
        brewery_region: $("pf_region").value.trim() || null,
        brewery_country: $("pf_country").value.trim() || null };
      const r = await db.from("beers").update(patch).in("brewery_name", rawNames(kind, old));
      if (r.error) throw r.error;
      beers.forEach(b => { if (lcv(b.brewery_name) === lcv(old)) Object.assign(b, patch); });
    } else {
      const patch = { venue_name: name, venue_city: city || null };
      const r = await db.from("checkins").update(patch).in("venue_name", rawNames(kind, old));
      if (r.error) throw r.error;
      allCk.forEach(c => { if (lcv(c.venue_name) === lcv(old)) Object.assign(c, patch); });
    }
    const vr = venueRowFor(old);
    if (vr && lcv(name) !== lcv(old)){
      const r2 = await db.from("venues").update({ name: name, city: city || null }).eq("id", vr.id);
      if (!r2.error){ vr.name = name; vr.city = city || null; }
    }
    placeKey.name = name;
    plEditing = false;
    mapFitted = false;
    renderPlace();
    renderPlaces();
  } catch (e){
    msg.textContent = "Could not save: " + (e.message || e);
    msg.className = "msg err";
  }
  $("plSave").disabled = false;
}

function placeMergeSearch(){
  const q = lcv($("plMerge").value);
  const hits = $("plMergeHits");
  hits.innerHTML = "";
  if (q.length < 2){ hits.classList.add("hidden"); return; }
  const list = placeIndex(placeKey.kind)
    .filter(x => lcv(x.name) !== lcv(placeKey.name) && lcv(x.name).indexOf(q) >= 0)
    .sort((a, b) => b.n - a.n).slice(0, 6);
  if (!list.length){ hits.classList.add("hidden"); return; }
  list.forEach(x => {
    const d = div("hit");
    d.appendChild(div("", x.name));
    d.appendChild(div("meta", [x.city, countText(x.n)].filter(Boolean).join(" · ")));
    d.addEventListener("click", () => {
      plMergeTarget = x;
      $("plMerge").value = x.name;
      if ($("plMerge")._clrToggle) $("plMerge")._clrToggle();
      hits.classList.add("hidden");
      confirmMerge(x);
    });
    hits.appendChild(d);
  });
  hits.classList.remove("hidden");
}

function confirmMerge(target){
  const msg = $("plMsg");
  msg.innerHTML = "";
  msg.className = "msg";
  msg.appendChild(div("", "Move all " + countText(placeIndex(placeKey.kind)
    .find(x => lcv(x.name) === lcv(placeKey.name)).n) + " from “" + placeKey.name +
    "” into “" + target.name + "”?"));
  const row = div("btnrow");
  const go = document.createElement("button");
  go.type = "button"; go.textContent = "Yes, combine them";
  go.addEventListener("click", () => doMerge(target));
  const no = document.createElement("button");
  no.type = "button"; no.className = "quiet"; no.textContent = "Cancel";
  no.addEventListener("click", () => { msg.textContent = ""; plMergeTarget = null; $("plMerge").value = ""; });
  row.appendChild(go); row.appendChild(no);
  msg.appendChild(row);
}

async function doMerge(target){
  const kind = placeKey.kind, old = placeKey.name;
  const msg = $("plMsg");
  msg.textContent = "Combining…"; msg.className = "msg";
  try {
    if (kind === "brewery"){
      const patch = { brewery_name: target.name, brewery_city: target.city || null,
        brewery_region: target.region || null, brewery_country: target.country || null };
      const r = await db.from("beers").update(patch).in("brewery_name", rawNames(kind, old));
      if (r.error) throw r.error;
      beers.forEach(b => { if (lcv(b.brewery_name) === lcv(old)) Object.assign(b, patch); });
    } else {
      const patch = { venue_name: target.name, venue_city: target.city || null };
      const r = await db.from("checkins").update(patch).in("venue_name", rawNames(kind, old));
      if (r.error) throw r.error;
      allCk.forEach(c => { if (lcv(c.venue_name) === lcv(old)) Object.assign(c, patch); });
    }
    /* the leftover venues row has nothing pointing at it any more */
    const vr = venueRowFor(old);
    if (vr){
      await db.from("venues").delete().eq("id", vr.id);
      venueRows = venueRows.filter(v => v.id !== vr.id);
      delete venueGeo[lcv(old)];
    }
    mapFitted = false;
    placeKey = { kind: kind, name: target.name };
    plEditing = false;
    try { history.replaceState({ view: "place", pkind: kind, pname: target.name }, ""); } catch (e){}
    renderPlace();
    renderPlaces();
  } catch (e){
    msg.textContent = "Could not combine them: " + (e.message || e);
    msg.className = "msg err";
  }
}

/* put a place on the map, making it a saved venue first if it isn't one */
async function placePin(){
  const p = placeIndex(placeKey.kind).find(x => lcv(x.name) === lcv(placeKey.name));
  if (!p) return;
  let row = p.row;
  if (!row){
    $("plMsg").textContent = "Adding it…"; $("plMsg").className = "msg";
    const r = await db.from("venues").insert({ name: p.name, city: p.city || null,
      region: p.region || null, country: p.country || null, kind: placeKey.kind,
      approx: false }).select().single();
    if (r.error){ $("plMsg").textContent = "Could not add it: " + r.error.message; $("plMsg").className = "msg err"; return; }
    row = r.data; venueRows.push(row);
    $("plMsg").textContent = "";
  }
  openPin(row);
}

document.querySelectorAll("#logTabs .tab").forEach(t =>
  t.addEventListener("click", () => setLogTab(t.dataset.lg)));
$("plSearch").addEventListener("input", () => {
  clearTimeout(plTimer);
  plTimer = setTimeout(() => requestAnimationFrame(() => {
    plQ = $("plSearch").value.trim(); plN = 40; renderPlaces();
  }), 170);
});
$("plBack").addEventListener("click", () => back());
$("homeLogo").addEventListener("click", () => goHome());
$("plMapWrap").addEventListener("click", () => {
  if (!placeKey) return;
  const p = placeIndex(placeKey.kind).find(x => lcv(x.name) === lcv(placeKey.name));
  if (!p || !p.row || p.row.lat == null) return;
  mapMode = placeKey.kind === "brewery" ? "from" : "drank";
  document.querySelectorAll("#mapTop .mSeg button").forEach(x => x.classList.toggle("on", x.dataset.mm === mapMode));
  mapJumpTo = { lat: +p.row.lat, lng: +p.row.lng, name: p.name };
  goView("map");
});
$("plEditBtn").innerHTML = svgIcon("mdiPencil");
$("plEditBtn").addEventListener("click", () => { plEditing = !plEditing; renderPlace(); });
$("plCancel").addEventListener("click", () => { plEditing = false; renderPlace(); });
$("plSave").addEventListener("click", savePlace);
$("plPinBtn").addEventListener("click", placePin);
$("plMerge").addEventListener("input", () => { clearTimeout(plTimer); plTimer = setTimeout(placeMergeSearch, 140); });
wireClears($("place"));
