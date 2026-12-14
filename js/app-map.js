/* BeerLog — split out of index.html. Loaded after the main script,
   so it shares the same globals. Order matters: map, then places, then badges. */
/* ---------- map tab ---------- */
let mapJumpTo = null;
let mapObj = null, mapLayer = null, mapMode = "drank", mapPts = [], mapSel = null,
    mapReady = false, mapLoading = null, mapMeMark = null, mapFitted = false;

function ensureLeaflet(){
  if (window.L) return Promise.resolve(true);
  if (mapLoading) return mapLoading;
  mapLoading = new Promise(resolve => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
    document.head.appendChild(css);
    const js = document.createElement("script");
    js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    js.onload = () => resolve(true);
    js.onerror = () => resolve(false);
    document.head.appendChild(js);
  });
  return mapLoading;
}

/* turn check-ins into one point per place */
function buildMapPoints(mode){
  const byName = {};
  venueRows.forEach(v => { if (v.lat != null && v.lng != null) byName[v.name.trim().toLowerCase()] = v; });
  const beerById = {};
  beers.forEach(b => beerById[b.id] = b);
  const places = new Map();
  function bump(row, ck, beer){
    const k = row.id || row.name.toLowerCase();
    const p = places.get(k) || { name: row.name, city: row.city || "", region: row.region || "",
      country: row.country || "", kind: row.kind || "venue", lat: +row.lat, lng: +row.lng,
      approx: !!row.approx, n: 0, sum: 0, rated: 0, last: null, photo: null, beers: {} };
    p.n++;
    if (ck.rating != null){ p.sum += parseFloat(ck.rating); p.rated++; }
    if (!p.last || ck.checked_in_at > p.last){ p.last = ck.checked_in_at; }
    if (ck.photo_url && (!p.photoAt || ck.checked_in_at > p.photoAt)){ p.photo = ck.photo_url; p.photoAt = ck.checked_in_at; }
    if (beer){
      const b = p.beers[beer.id] || (p.beers[beer.id] = { id: beer.id, name: beer.name,
        brewery: beer.brewery_name || "", n: 0, sum: 0, rated: 0 });
      b.n++; if (ck.rating != null){ b.sum += parseFloat(ck.rating); b.rated++; }
    }
    places.set(k, p);
  }
  allCk.forEach(ck => {
    const beer = beerById[ck.beer_id];
    if (mode === "drank"){
      const nm = (ck.venue_name || "").trim().toLowerCase();
      if (!nm) return;
      const row = byName[nm];
      if (row) bump(row, ck, beer);
    } else {
      if (!beer || !beer.brewery_name) return;
      const row = byName[beer.brewery_name.trim().toLowerCase()];
      if (row) bump(row, ck, beer);
      else if (beer.brewery_lat != null && beer.brewery_lng != null){
        bump({ name: beer.brewery_name, city: beer.brewery_city, region: beer.brewery_region,
          country: beer.brewery_country, kind: "brewery", lat: beer.brewery_lat,
          lng: beer.brewery_lng, approx: false }, ck, beer);
      }
    }
  });
  return [...places.values()].map(p => {
    p.avg = p.rated ? p.sum / p.rated : null;
    p.list = Object.values(p.beers).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
    return p;
  }).sort((a, b) => b.n - a.n);
}

/* group points that would overlap on screen, measured in pixels, not degrees */
function clusterPoints(pts, zoom){
  const cells = new Map();
  pts.forEach(p => {
    const pt = mapObj.project([p.lat, p.lng], zoom);
    const k = Math.round(pt.x / 78) + "," + Math.round(pt.y / 78);
    const c = cells.get(k) || { lat: 0, lng: 0, n: 0, kids: [] };
    c.kids.push(p); c.n += p.n; c.lat += p.lat * p.n; c.lng += p.lng * p.n;
    cells.set(k, c);
  });
  return [...cells.values()].map(c => {
    c.lat /= c.n; c.lng /= c.n;
    if (c.kids.length === 1){ c.single = c.kids[0]; c.lat = c.single.lat; c.lng = c.single.lng; }
    return c;
  });
}

function bubbleSize(n, max){
  const t = max <= 1 ? 1 : Math.sqrt(n) / Math.sqrt(max);
  return Math.round(26 + 30 * t);
}

function drawMapLayer(){
  if (!mapObj || !window.L) return;
  if (mapLayer) mapLayer.clearLayers();
  else mapLayer = L.layerGroup().addTo(mapObj);
  const zoom = mapObj.getZoom();
  const groups = clusterPoints(mapPts, zoom);
  const max = groups.reduce((m, g) => Math.max(m, g.n), 1);
  groups.forEach(g => {
    const size = bubbleSize(g.n, max);
    const p = g.single;
    const cls = ["bub"];
    if (!p) cls.push("grp");
    else if (p.approx) cls.push("approx");
    if (p && mapSel && mapSel.name === p.name) cls.push("sel");
    const icon = L.divIcon({ className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
      html: '<div class="' + cls.join(" ") + '" style="width:' + size + 'px;height:' + size + 'px">' +
            g.n + '</div>' });
    const m = L.marker([g.lat, g.lng], { icon: icon, keyboard: false }).addTo(mapLayer);
    m.on("click", () => {
      if (p) showMapSheet(p);
      else {
        /* opening a cluster must always go in, never out, however tight its members are */
        const b = L.latLngBounds(g.kids.map(k => [k.lat, k.lng]));
        const cur = mapObj.getZoom();
        let target = mapObj.getBoundsZoom(b.pad(0.35), false);
        if (!isFinite(target) || target == null) target = cur + 2;
        target = Math.min(mapObj.getMaxZoom() || 19, Math.max(cur + 1, target));
        mapObj.flyTo(b.getCenter(), target, { duration: .6 });
      }
    });
  });
  if (!mapPts.length){
    $("mapStat").innerHTML = "<span class='plate'>" + (mapMode === "drank"
      ? "No venues placed yet \u2014 run tools/places.html to put them on the map"
      : "No breweries placed yet \u2014 run tools/places.html to put them on the map") + "</span>";
    return;
  }
  const cities = new Set(mapPts.map(p => (p.city || "").toLowerCase()).filter(Boolean));
  const regions = new Set(mapPts.map(p => (p.region || "").toLowerCase()).filter(Boolean));
  const miss = mapPts.filter(p => p.approx).length;
  $("mapStat").innerHTML = "<span class='plate'>" + mapPts.length + (mapPts.length === 1 ? " place" : " places") +
    " · " + cities.size + (cities.size === 1 ? " city" : " cities") +
    " · " + regions.size + (regions.size === 1 ? " province" : " provinces") +
    (miss ? " · " + miss + " on a city centre" : "") + "</span>";
}

function showMapSheet(p){
  mapSel = p;
  const sh = $("mapSheet");
  sh.classList.remove("hidden");
  sh.innerHTML = "";
  const close = document.createElement("button");
  close.type = "button"; close.className = "mClose"; close.textContent = "✕";
  close.addEventListener("click", hideMapSheet);
  sh.appendChild(close);

  const head = div("mHead");
  const th = div("mTh"); th.innerHTML = GLASS_SIL;
  if (p.photo) th.dataset.path = p.photo;
  const txt = div("");
  const h = document.createElement("h3"); h.textContent = p.name; txt.appendChild(h);
  txt.appendChild(div("mSub", [p.kind === "brewery" ? "Brewery" : "Venue", p.city, p.region]
    .filter(Boolean).join(" · ") + (p.approx ? " · city centre only" : "")));
  const nums = div("mNums");
  const a = div(""); a.innerHTML = "<b>" + p.n + "</b> <span>check-ins</span>"; nums.appendChild(a);
  if (p.avg != null){ const b2 = div(""); b2.innerHTML = "<b>" + p.avg.toFixed(2) + "</b> <span>average</span>"; nums.appendChild(b2); }
  if (p.last){ const c2 = div(""); c2.innerHTML = "<b style='font-size:.95rem'>" + fmtDate(p.last) + "</b> <span>last</span>"; nums.appendChild(c2); }
  txt.appendChild(nums);
  head.appendChild(th); head.appendChild(txt);
  sh.appendChild(head);

  p.list.slice(0, 6).forEach(b => {
    const row = div("mBeer");
    const left = div(""); left.textContent = b.name;
    if (b.brewery && p.kind !== "brewery"){ const e = document.createElement("em"); e.textContent = " · " + b.brewery; left.appendChild(e); }
    const right = div("");
    right.innerHTML = "<em>" + b.n + "×" + (b.rated ? " · " + (b.sum / b.rated).toFixed(2) : "") + "</em>";
    row.appendChild(left); row.appendChild(right);
    row.addEventListener("click", () => { hideMapSheet(); goBeer(b.id, "map"); });
    sh.appendChild(row);
  });
  if (p.list.length > 6) sh.appendChild(div("meta", "and " + (p.list.length - 6) + " more"));

  const go = document.createElement("button");
  go.type = "button"; go.className = "quiet mGo"; go.textContent = "See every check-in here";
  go.addEventListener("click", () => {
    hideMapSheet();
    goApp();
    const f = $("logSearch");
    f.value = p.name;
    if (f._clrToggle) f._clrToggle();
    renderLogSearch();
    setTimeout(() => f.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  });
  sh.appendChild(go);
  fillThumbs(sh);
  drawMapLayer();
}
function hideMapSheet(){ mapSel = null; $("mapSheet").classList.add("hidden"); drawMapLayer(); }

/* "everything" zooms right out; the default view skips far-flung one-offs
   so you land on the places you actually drink */
function fitMap(all){
  if (!mapObj || !mapPts.length) return;
  let pts = mapPts;
  if (!all && mapPts.length > 4){
    const lats = mapPts.map(p => p.lat).sort((a, b) => a - b);
    const lngs = mapPts.map(p => p.lng).sort((a, b) => a - b);
    const q = (arr, f) => arr[Math.min(arr.length - 1, Math.max(0, Math.round((arr.length - 1) * f)))];
    const la1 = q(lats, .08), la2 = q(lats, .92), lo1 = q(lngs, .08), lo2 = q(lngs, .92);
    const inner = mapPts.filter(p => p.lat >= la1 && p.lat <= la2 && p.lng >= lo1 && p.lng <= lo2);
    if (inner.length >= 2) pts = inner;
  }
  const b = L.latLngBounds(pts.map(p => [p.lat, p.lng]));
  mapObj.fitBounds(b.pad(0.2), { maxZoom: 14, animate: false });
}

async function renderMap(){
  const ok = await ensureLeaflet();
  if (!ok){
    $("mapStat").innerHTML = "<span class='err'>Couldn't load the map library. Check your connection and try again.</span>";
    return;
  }
  if (!mapObj){
    mapObj = L.map("mapCanvas", { zoomControl: false, attributionControl: true })
      .setView([49.8951, -97.1384], 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(mapObj);
    mapObj.on("zoomend moveend", () => drawMapLayer());
    mapObj.on("click", () => { if (mapSel) hideMapSheet(); });
  }
  mapPts = buildMapPoints(mapMode);
  mapSel = null;
  $("mapSheet").classList.add("hidden");
  setTimeout(() => {
    mapObj.invalidateSize();
    if (mapJumpTo){
      const j = mapJumpTo; mapJumpTo = null;
      mapObj.setView([j.lat, j.lng], 15);
      const hit = mapPts.find(p => lcv(p.name) === lcv(j.name));
      mapFitted = true;
      drawMapLayer();
      if (hit) showMapSheet(hit);
      return;
    }
    drawMapLayer();
    if (!mapFitted && mapPts.length){ fitMap(); mapFitted = true; }
  }, 60);
}

document.querySelectorAll("#mapTop .mSeg button").forEach(b => b.addEventListener("click", () => {
  if (b.classList.contains("on")) return;
  document.querySelectorAll("#mapTop .mSeg button").forEach(x => x.classList.toggle("on", x === b));
  mapMode = b.dataset.mm;
  mapFitted = false;
  renderMap();
}));
$("mapFit").innerHTML = svgIcon("mdiFitToScreen");
$("mapMe").innerHTML = svgIcon("mdiCrosshairsGps");
$("mapFit").addEventListener("click", () => fitMap(true));
$("mapMe").addEventListener("click", () => {
  if (!navigator.geolocation || !mapObj) return;
  $("mapStat").textContent = "Finding you…";
  navigator.geolocation.getCurrentPosition(pos => {
    const ll = [pos.coords.latitude, pos.coords.longitude];
    if (mapMeMark) mapObj.removeLayer(mapMeMark);
    mapMeMark = L.circleMarker(ll, { radius: 7, color: "#7fc4b0", weight: 2,
      fillColor: "#7fc4b0", fillOpacity: .85 }).addTo(mapObj);
    mapObj.flyTo(ll, 14, { duration: .7 });
    setTimeout(drawMapLayer, 900);
  }, () => { drawMapLayer(); }, { enableHighAccuracy: true, timeout: 8000 });
});
