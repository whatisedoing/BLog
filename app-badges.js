/* BeerLog — split out of index.html. Loaded after the main script,
   so it shares the same globals. Order matters: map, then places, then badges. */
/* ---------- badge gems, level history and sparkles ---------- */
/* the gem gains a facet with every level, so a glance tells you how far you are */
function gemSvg(level, levels, icon, size){
  const lv = Math.max(0, level || 0);
  const sides = Math.min(12, 3 + Math.max(0, lv - 1));
  const col = lv ? TIER_COLORS[Math.min(lv - 1, TIER_COLORS.length - 1)] : "#4a3b2c";
  const s = size || 46, c = s / 2, R = c - 2, r = R * 0.56;
  const pt = (rad, i, n, off) => {
    const a = -Math.PI / 2 + (i + (off || 0)) * 2 * Math.PI / n;
    return (c + rad * Math.cos(a)).toFixed(2) + "," + (c + rad * Math.sin(a)).toFixed(2);
  };
  const outer = [], inner = [], spokes = [];
  for (let i = 0; i < sides; i++){
    outer.push(pt(R, i, sides));
    inner.push(pt(r, i, sides, 0.5));
  }
  for (let i = 0; i < sides; i++){
    const a = -Math.PI / 2 + i * 2 * Math.PI / sides;
    spokes.push('<line x1="' + (c + r * 0.72 * Math.cos(a - Math.PI / sides)).toFixed(2) +
      '" y1="' + (c + r * 0.72 * Math.sin(a - Math.PI / sides)).toFixed(2) +
      '" x2="' + (c + R * Math.cos(a)).toFixed(2) + '" y2="' + (c + R * Math.sin(a)).toFixed(2) + '"/>');
  }
  const ico = (typeof ICON !== "undefined" && ICON[icon]) ? ICON[icon] : null;
  const k = s * 0.42 / 24, ox = c - s * 0.21, oy = c - s * 0.21;
  return '<svg class="gemsvg" viewBox="0 0 ' + s + ' ' + s + '" width="' + s + '" height="' + s +
    '" style="--c:' + col + '" aria-hidden="true">' +
    '<polygon points="' + outer.join(" ") + '" class="gface"/>' +
    (lv > 1 ? '<polygon points="' + inner.join(" ") + '" class="ginner"/>' : "") +
    (lv > 2 ? '<g class="gspokes">' + spokes.join("") + "</g>" : "") +
    (ico ? '<g transform="translate(' + ox.toFixed(2) + ',' + oy.toFixed(2) + ') scale(' + k.toFixed(4) +
      ')"><path d="' + ico + '" class="gico"/></g>' : "") +
    "</svg>";
}

/* a burst of sparks, bigger for a bigger milestone */
let fxCanvas = null, fxParts = [], fxRun = false;
function sparkle(level, levels){
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!fxCanvas){
    fxCanvas = document.createElement("canvas");
    fxCanvas.id = "fx";
    document.body.appendChild(fxCanvas);
  }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  fxCanvas.width = innerWidth * dpr; fxCanvas.height = innerHeight * dpr;
  fxCanvas.style.width = innerWidth + "px"; fxCanvas.style.height = innerHeight + "px";
  const ctx = fxCanvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const lv = Math.max(1, level || 1);
  /* level 1 is a polite twinkle; 5 and 10 are the ones worth a bang */
  const big = lv >= 10 ? 3 : lv >= 5 ? 2 : 1;
  const bursts = big === 3 ? 5 : big === 2 ? 3 : 1;
  const per = big === 3 ? 60 : big === 2 ? 42 : 26;
  const col = TIER_COLORS[Math.min(lv - 1, TIER_COLORS.length - 1)];
  const palette = [col, "#f0cf8e", "#ffffff", "#d1a049"];
  const cx = innerWidth / 2, cy = innerHeight * 0.42;

  for (let b = 0; b < bursts; b++){
    const bx = b === 0 ? cx : cx + (Math.random() - .5) * innerWidth * 0.55;
    const by = b === 0 ? cy : cy + (Math.random() - .5) * innerHeight * 0.3;
    const delay = b * 160;
    for (let i = 0; i < per; i++){
      const a = Math.random() * Math.PI * 2;
      const sp = (1.6 + Math.random() * 3.4) * (big === 1 ? .8 : 1.15);
      fxParts.push({ x: bx, y: by, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 0, max: 700 + Math.random() * 600, delay: delay,
        col: palette[(Math.random() * palette.length) | 0],
        r: 1.3 + Math.random() * (big === 3 ? 2.6 : 1.8) });
    }
  }
  buzz(big === 3 ? [18, 50, 18, 50, 26] : big === 2 ? [14, 60, 20] : 12);
  if (!fxRun){ fxRun = true; fxLast = performance.now(); requestAnimationFrame(fxStep); }
}
let fxLast = 0;
function fxStep(now){
  const dt = Math.min(48, now - fxLast); fxLast = now;
  const ctx = fxCanvas.getContext("2d");
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  let alive = 0;
  fxParts.forEach(p => {
    if (p.delay > 0){ p.delay -= dt; alive++; return; }
    p.life += dt;
    if (p.life >= p.max) return;
    alive++;
    p.x += p.vx * dt / 16; p.y += p.vy * dt / 16;
    p.vy += 0.055 * dt / 16;        /* gravity */
    p.vx *= 0.992; p.vy *= 0.992;
    const t = 1 - p.life / p.max;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + t * 0.6), 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  if (alive){ requestAnimationFrame(fxStep); }
  else { fxParts = []; fxRun = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}

/* ---------- every level of one badge ---------- */
function openBadgeLevels(b){
  let w = $("blv");
  if (!w){
    w = document.createElement("div");
    w.id = "blv"; w.className = "modal hidden";
    w.innerHTML = '<div class="panel blvp"><button id="blvX" class="x" type="button" aria-label="Close">✕</button>' +
      '<div class="blvhead"><div id="blvGem"></div><div><h2 id="blvName"></h2>' +
      '<div id="blvSub" class="meta"></div></div></div><div id="blvList"></div></div>';
    document.body.appendChild(w);
    $("blvX").addEventListener("click", () => back());
    w.addEventListener("click", e => { if (e.target === w) back(); });
  }
  w.classList.remove("hidden");
  $("blvGem").innerHTML = gemSvg(b.level, b.tiers.length, b.icon, 62);
  $("blvName").textContent = b.name;
  $("blvSub").textContent = (b.level ? "Level " + b.level + " of " + b.tiers.length : "Not started") +
    " · " + b.n + " " + b.unit;
  const list = $("blvList"); list.innerHTML = "";
  b.tiers.forEach((need, i) => {
    const lv = i + 1, got = b.level >= lv, when = b.dates && b.dates[i];
    const row = div("blvrow" + (got ? "" : " off"));
    /* a level you have not reached still shows its shape, so you can see the gem grow */
    const g = div("blvg"); g.innerHTML = gemSvg(lv, b.tiers.length, b.icon, 34);
    row.appendChild(g);
    const t = div("");
    t.appendChild(div("n", "Level " + lv));
    t.appendChild(div("meta", need + " " + b.unit + (got
      ? (when ? " · earned " + fmtDate(when) : " · earned")
      : " · " + Math.max(0, need - b.n) + " to go")));
    row.appendChild(t);
    list.appendChild(row);
  });
  pushState({ view: "overlay" });
}
function closeBadgeLevels(){ const w = $("blv"); if (w) w.classList.add("hidden"); }

/* ---------- a rotating nudge on the home page ---------- */
let promptList = null, promptAt = 0;
const MONTH_MS = 30 * 24 * 3600 * 1000;

function buildPrompts(){
  const out = [], now = Date.now();
  const byId = {}; beers.forEach(b => byId[b.id] = b);
  const rated = allCk.filter(c => c.rating != null);
  const overall = rated.length ? rated.reduce((t, c) => t + parseFloat(c.rating), 0) / rated.length : 0;
  const ago = ms => {
    const m = Math.round((now - ms) / MONTH_MS);
    if (m < 1) return "this month";
    if (m === 1) return "a month ago";
    if (m < 12) return m + " months ago";
    const y = Math.round(m / 12);
    return y === 1 ? "a year ago" : y + " years ago";
  };

  /* a style you rate well but have drifted away from */
  const fam = {};
  allCk.forEach(c => {
    const b = byId[c.beer_id]; if (!b) return;
    const f = b.style_family || (b.style ? familyOf(b.style) : "");
    if (!f) return;
    const t = fam[f] || (fam[f] = { n: 0, sum: 0, rated: 0, last: 0 });
    t.n++;
    if (c.rating != null){ t.sum += parseFloat(c.rating); t.rated++; }
    const ms = +new Date(c.checked_in_at);
    if (ms > t.last) t.last = ms;
  });
  Object.keys(fam).forEach(f => {
    const t = fam[f];
    if (t.rated < 4 || f === "Other") return;
    const avg = t.sum / t.rated;
    if (avg > overall + 0.1 && now - t.last > 3 * MONTH_MS){
      out.push({ t: "You rate " + f + " at " + avg.toFixed(2) + ", above your " + overall.toFixed(2) +
        " average, but your last one was " + ago(t.last) + ".", go: () => statsTo("tags") });
    }
  });

  /* a beer you loved and have not gone back to */
  const perBeer = {};
  allCk.forEach(c => {
    const t = perBeer[c.beer_id] || (perBeer[c.beer_id] = { n: 0, sum: 0, rated: 0, last: 0 });
    t.n++;
    if (c.rating != null){ t.sum += parseFloat(c.rating); t.rated++; }
    const ms = +new Date(c.checked_in_at);
    if (ms > t.last) t.last = ms;
  });
  Object.keys(perBeer).forEach(id => {
    const t = perBeer[id], b = byId[id];
    if (!b || !t.rated) return;
    const avg = t.sum / t.rated;
    if (avg >= 4.25 && now - t.last > 8 * MONTH_MS){
      out.push({ t: "You gave " + b.name + " " + avg.toFixed(2) + " and have not had one since " +
        fmtDate(new Date(t.last).toISOString()) + ".", go: () => goBeer(id, "home") });
    }
  });

  /* a flavour that beats your average */
  const fl = {};
  allCk.forEach(c => {
    if (c.rating == null) return;
    (c.flavour_tags || []).forEach(x => {
      const t = fl[x] || (fl[x] = { n: 0, sum: 0 });
      t.n++; t.sum += parseFloat(c.rating);
    });
  });
  Object.keys(fl).filter(k => fl[k].n >= 5)
    .map(k => ({ k: k, avg: fl[k].sum / fl[k].n, n: fl[k].n }))
    .filter(x => x.avg > overall + 0.3)
    .sort((a, b) => b.avg - a.avg).slice(0, 3)
    .forEach(x => out.push({ t: "Anything " + x.k.toLowerCase() + " tends to land well — " +
      x.avg.toFixed(2) + " across " + x.n + " check-ins, against your " + overall.toFixed(2) + ".",
      go: () => statsTo("flavour") }));

  /* the badge you are closest to */
  try {
    const close = computeBadges("all").filter(b => b.next)
      .map(b => ({ b: b, left: b.next - b.n }))
      .sort((a, b) => a.left - b.left)[0];
    if (close && close.left > 0 && close.left <= 12){
      out.push({ t: close.left + " more " + close.b.unit + " and " + close.b.name +
        " reaches level " + (close.b.level + 1) + ".", go: () => goView("badges") });
    }
  } catch (e){}

  /* a style family you have never logged at all */
  const missing = FAMILIES.filter(f => f && f !== "Other" && !fam[f]);
  if (missing.length){
    const pick = missing[(Math.random() * missing.length) | 0];
    out.push({ t: "You have never logged anything from " + pick + ". A gap worth filling.",
      go: () => statsTo("grid") });
  }

  /* a place you used to go */
  const vn = {};
  allCk.forEach(c => {
    const n = (c.venue_name || "").trim();
    if (!n || lcv(n) === "home") return;
    const t = vn[n] || (vn[n] = { n: 0, last: 0 });
    t.n++;
    const ms = +new Date(c.checked_in_at);
    if (ms > t.last) t.last = ms;
  });
  Object.keys(vn).filter(n => vn[n].n >= 4 && now - vn[n].last > 10 * MONTH_MS)
    .sort((a, b) => vn[b].n - vn[a].n).slice(0, 2)
    .forEach(n => out.push({ t: "You have " + countText(vn[n].n) + " at " + n +
      ", but nothing since " + fmtDate(new Date(vn[n].last).toISOString()) + ".",
      go: () => { setLogTab("venue"); goPlace("venue", n); } }));

  /* a Manitoba brewery from the index you have never had */
  try {
    const had = new Set(beers.map(b => lcv(b.brewery_name)));
    const local = (breweryIndex || []).filter(x => x.p === "Manitoba" && !had.has(lcv(x.n)));
    if (local.length){
      const pick = local[(Math.random() * local.length) | 0];
      out.push({ t: pick.n + (pick.c ? " in " + pick.c : "") + " is on your Canadian brewery list " +
        "and you have never logged one of theirs.", go: null });
    }
  } catch (e){}

  /* how this year is going */
  const y = new Date().getFullYear();
  const thisYear = allCk.filter(c => new Date(c.checked_in_at).getFullYear() === y);
  const lastYear = allCk.filter(c => new Date(c.checked_in_at).getFullYear() === y - 1);
  if (thisYear.length && lastYear.length){
    const d = thisYear.length - lastYear.length;
    out.push({ t: countText(thisYear.length) + " so far in " + y + ", " +
      (d === 0 ? "exactly level with" : Math.abs(d) + (d > 0 ? " ahead of " : " behind ")) +
      (d === 0 ? " " : "") + (y - 1) + ".", go: () => statsTo("overview") });
  }

  if (!out.length) out.push({ t: "Check a few more beers in and this corner will start suggesting things.", go: null });
  /* shuffle so the same one does not always lead */
  for (let i = out.length - 1; i > 0; i--){
    const j = (Math.random() * (i + 1)) | 0;
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

function statsTo(tab){
  if (window.statsGo) window.statsGo(tab); else goView("stats");
}

function renderPrompt(fresh){
  const box = $("hPrompt"); if (!box) return;
  if (fresh || !promptList || !promptList.length){ promptList = buildPrompts(); promptAt = 0; }
  const p = promptList[promptAt % promptList.length];
  $("hPromptText").textContent = p.t;
  box.classList.toggle("go", !!p.go);
  box._go = p.go || null;
}
function nextPrompt(){
  if (!promptList) return;
  promptAt = (promptAt + 1) % promptList.length;
  renderPrompt(false);
  buzz(6);
}

$("hPrompt").addEventListener("click", e => {
  if (e.target.closest("#hPromptNext")) { nextPrompt(); return; }
  const go = $("hPrompt")._go;
  if (go) go(); else nextPrompt();
});

/* everything is defined by now: start the app */
db.auth.getSession().then(({ data }) => show(data.session));
