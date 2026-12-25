// Animations. Each one explains a project, runs only while it is on screen,
// and stops when the visitor presses "Pause animations" or asks for reduced motion.
const $ = id => document.getElementById(id);
const root = document.documentElement;
const INK = "#1c1747", POLY = "#cf1259", METAL = "#1c48d8", DIFF = "#0a7a4b", WELL = "#ffd84d";
let moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- One loop for every animation ---------- */
const scenes = [];
const seen = new IntersectionObserver(list => {
  for (const e of list) scenes.find(s => s.el === e.target).visible = e.isIntersecting;
});
function addScene(el, step) {
  const s = { el, step, visible: false, dirty: true };
  scenes.push(s);
  seen.observe(el);
  return s;
}
let last = 0;
requestAnimationFrame(function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  for (const s of scenes) {
    if (s.visible && (moving || s.dirty)) { s.step(moving ? dt : 0); s.dirty = false; }
  }
  requestAnimationFrame(loop);
});

// A canvas that stays sharp and hands its size to the drawing function
function canvasScene(id, draw) {
  const el = $(id), ctx = el.getContext("2d");
  let w = 0, h = 0;
  const scene = addScene(el, dt => { ctx.clearRect(0, 0, w, h); if (w) draw(ctx, w, h, dt); });
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = el.clientWidth; h = el.clientHeight;
    el.width = w * d; el.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    scene.dirty = true;
  }).observe(el);
  return scene;
}
const font = (ctx, size, weight = 600) => { ctx.font = `${weight} ${size}px Archivo, system-ui, sans-serif`; };

function setMotion(on) {
  moving = on;
  root.classList.toggle("still", !on);
  $("motion").textContent = on ? "Pause animations" : "Play animations";
  for (const s of scenes) s.dirty = true;
}
$("motion").addEventListener("click", () => setMotion(!moving));

/* ---------- Hero: a chip that wires itself up, and works as the menu ---------- */
(function chip() {
  const svg = $("chip");
  const pads = [90, 160, 230, 300, 370, 440, 510];
  const blocks = [
    { id: "clock", name: "Clock", x: 130, y: 130, w: 150, h: 190 },
    { id: "amplifier", name: "Amplifier", x: 310, y: 130, w: 160, h: 130 },
    { id: "code", name: "Code", x: 310, y: 290, w: 160, h: 180 },
    { id: "filter", name: "Filter", x: 130, y: 350, w: 150, h: 120 }
  ];
  // Wires: [where the pad is, where it enters the block, block]. Bends are at 45 degrees, as on a real chip.
  const top = [[160, 180, 0], [230, 210, 0], [300, 262, 0], [370, 350, 1], [440, 422, 1]];
  const left = [[160, 190, 0], [230, 220, 0], [300, 290, 0], [370, 392, 3], [440, 430, 3]];
  const right = [[160, 176, 1], [230, 216, 1], [300, 322, 2], [370, 356, 2], [440, 452, 2]];
  const bottom = [[160, 172, 3], [230, 214, 3], [300, 334, 2], [370, 390, 2], [440, 428, 2]];
  const bend = (a, b, from, to) => {      // along one axis from `from` to `to`, shifting sideways a -> b
    const dir = Math.sign(to - from), shift = Math.abs(b - a), start = from + dir * 4;
    return [[a, from], [a, start], [b, start + dir * shift], [b, to]];
  };
  const nets = [];
  const line = (pts, block, colour) => nets.push({ d: "M" + pts.map(p => p.join(" ")).join("L"), block, colour });
  for (const [a, b, k] of top) line(bend(a, b, 78, 130), k, METAL);
  for (const [a, b, k] of bottom) line(bend(a, b, 522, 470), k, METAL);
  for (const [a, b, k] of left) line(bend(a, b, 78, 130).map(p => [p[1], p[0]]), k, POLY);
  for (const [a, b, k] of right) line(bend(a, b, 522, 470).map(p => [p[1], p[0]]), k, POLY);
  for (const x of [165, 195, 245]) line([[x, 320], [x, 350]], 3, DIFF);
  for (const x of [340, 390, 440]) line([[x, 260], [x, 290]], 2, DIFF);
  for (const y of [165, 195, 225]) line([[280, y], [310, y]], 1, DIFF);
  line([[280, 305], [310, 305]], 2, DIFF);
  for (const y of [385, 415, 445]) line([[280, y], [310, y]], 2, DIFF);

  let s = `<rect class="die" x="42" y="42" width="516" height="516"/><rect class="ring" x="106" y="106" width="388" height="388"/>`;
  let n = 0;
  for (const p of pads) for (const [x, y] of [[p, 64], [p, 536], [64, p], [536, p]]) {
    if ((x === 64 || x === 536) && (p === 90 || p === 510)) continue;   // corners already have one
    s += `<rect class="pad" x="${x - 14}" y="${y - 14}" width="28" height="28" style="animation-delay:${(n++ * .018).toFixed(3)}s"/>`;
  }
  nets.forEach((t, i) => { s += `<path class="net" pathLength="1" d="${t.d}" stroke="${t.colour}" style="animation-delay:${(.9 + (i * 7 % nets.length) * .035).toFixed(3)}s"/>`; });
  for (let i = 0; i < 9; i++) s += `<circle class="pulse" r="7"/>`;

  const art = {
    clock: b => `<rect class="bar1" x="${b.x + 26}" y="${b.y + 24}" width="40" height="104"/><rect class="bar2" x="${b.x + 84}" y="${b.y + 24}" width="40" height="104"/>
      <path d="M${b.x + 20} ${b.y + 24}v104h52v-104M${b.x + 78} ${b.y + 24}v104h52v-104" fill="none" stroke="${INK}" stroke-width="3.5"/>`,
    amplifier: b => `<path class="wave" id="w-amp" stroke="${METAL}"/>`,
    filter: b => `<path class="wave" id="w-filter" stroke="${DIFF}"/>`,
    code: b => Array.from({ length: 24 }, (_, i) => `<rect class="cell" x="${b.x + 18 + i % 6 * 21.5}" y="${b.y + 22 + Math.floor(i / 6) * 25}" width="16" height="18" style="animation-delay:-${(i * 7 % 16) / 10}s"/>`).join("")
  };
  blocks.forEach((b, i) => {
    s += `<a href="#${b.id}" data-b="${i}" aria-label="${b.name} project"><g class="blk" style="animation-delay:${.45 + i * .1}s">
      <rect class="block" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>${art[b.id](b)}
      <text x="${b.x + b.w / 2}" y="${b.y + b.h - 16}" text-anchor="middle">${b.name}</text></g></a>`;
  });
  svg.innerHTML = s;

  // Signals travel in from the pads and light the block they reach
  const paths = [...svg.querySelectorAll(".net")], links = [...svg.querySelectorAll("a")];
  const pulses = [...svg.querySelectorAll(".pulse")].map((el, i) => ({ el, wait: 1.9 + i * .3, net: 0, at: 0 }));
  let t = 0;
  const wavePath = (b, y, f) => {
    let d = "";
    for (let i = 0; i <= 40; i++) d += `${i ? "L" : "M"}${(b.x + 14 + i / 40 * (b.w - 28)).toFixed(1)} ${(y + f(i / 40)).toFixed(1)}`;
    return d;
  };
  addScene(svg, dt => {
    t += dt;
    $("w-amp").setAttribute("d", wavePath(blocks[1], 180, u => (2 + 26 * u * u) * Math.sin(u * 22 - t * 5)));
    $("w-filter").setAttribute("d", wavePath(blocks[3], 392, u => 13 * Math.sin(u * 9 - t * 3) + 12 * Math.max(0, .55 - u) * 1.8 * Math.sin(u * 85 - t * 22)));
    for (const p of pulses) {
      if (p.wait > 0) {
        p.wait -= dt;
        if (p.wait <= 0) { p.net = Math.floor(Math.random() * paths.length); p.at = 0; }
        else continue;
      }
      const path = paths[p.net], len = p.len = path.getTotalLength();
      p.at += dt * 70;
      if (p.at >= len) {
        p.el.style.visibility = "hidden";
        p.wait = .3 + Math.random() * 1.4;
        const a = links[nets[p.net].block];
        a.classList.add("hit");
        setTimeout(() => a.classList.remove("hit"), 180);
      } else {
        const q = path.getPointAtLength(p.at);
        p.el.setAttribute("cx", q.x);
        p.el.setAttribute("cy", q.y);
        p.el.style.visibility = "visible";
      }
    }
  });
})();

/* ---------- Clock: two buckets that take turns ---------- */
(function clock() {
  const RATE = 1, WINDOW = 7;                 // buckets fill one unit a second; the strip shows seven seconds
  let flaw = 0, next = 0, half = 0, level = .55, drain = 0, t = 0;
  const edges = [];                           // times when the signal flipped
  for (let i = -8; i <= 0; i++) edges.push({ t: i - .55, up: i % 2 !== 0 });
  const target = () => half === 0 ? 1 + flaw : 1 - flaw;

  const scene = canvasScene("c-clock", (c, w, h, dt) => {
    t += dt;
    level += dt * RATE;
    drain = Math.max(0, drain - dt * 5);
    if (level >= target()) {
      const over = level - target();
      drain = 1;
      half = 1 - half;
      if (half === 0) flaw = next;            // a change waits for the next full cycle
      level = over;
      edges.push({ t: t - over, up: half === 1 });
      while (edges.length > 24) edges.shift();
    }
    const bw = Math.min(w * .32, 170), top = 30, bh = h * .5, full = bh / 1.55;
    const xs = [w * .27 - bw / 2, w * .73 - bw / 2], base = top + bh, colours = [POLY, METAL];
    for (let i = 0; i < 2; i++) {
      const x = xs[i], on = half === i, y = base - full * (i ? 1 - flaw : 1 + flaw);
      const lv = on ? level : drain * (i ? 1 - flaw : 1 + flaw);
      if (on) { c.fillStyle = colours[i]; c.fillRect(x + bw / 2 - 4, 0, 8, base - full * lv); }
      c.fillStyle = colours[i];
      c.beginPath();
      c.moveTo(x, base);
      const surf = base - full * lv;
      for (let k = 0; k <= 16; k++) c.lineTo(x + bw * k / 16, surf + (on ? 2.5 * Math.sin(k * .9 + t * 9) : 0));
      c.lineTo(x + bw, base);
      c.fill();
      c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, top + 8); c.lineTo(x, base); c.lineTo(x + bw, base); c.lineTo(x + bw, top + 8); c.stroke();
      c.lineWidth = 3; c.setLineDash([7, 5]);
      c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x + bw + 14, y); c.stroke(); c.setLineDash([]);
    }
    // The clock signal, newest on the right, with a mark at every full cycle
    const lo = h - 26, hi = h - 26 - h * .16, X = s => w - (t - s) / WINDOW * w;
    c.strokeStyle = DIFF; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath();
    let y = edges[0].up ? hi : lo;
    c.moveTo(X(edges[0].t), y);
    for (const e of edges.slice(1)) { const x = X(e.t); c.lineTo(x, y); y = e.up ? hi : lo; c.lineTo(x, y); }
    c.lineTo(w, y); c.stroke();
    c.fillStyle = INK;
    for (const e of edges) if (!e.up) { const x = X(e.t); c.beginPath(); c.moveTo(x, lo + 8); c.lineTo(x - 7, lo + 21); c.lineTo(x + 7, lo + 21); c.fill(); }
  });

  const say = () => {
    $("flaw").textContent = next ? "Remove the flaw" : "Add a flaw";
    $("flaw").setAttribute("aria-pressed", String(!!next));
    $("flaw-text").textContent = next ? "Now the buckets are uneven, but the ticks stay evenly spaced." : "Both buckets take the same time. The triangles mark each tick.";
  };
  $("flaw").addEventListener("click", () => {
    next = next ? 0 : .35;
    if (!moving) {                            // paused: show the result straight away
      flaw = next; half = 0; level = .55; drain = 0; edges.length = 0;
      for (let i = -5; i <= 0; i++) edges.push({ t: t - .55 + i * 2, up: false }, { t: t - .55 + i * 2 + 1 + flaw, up: true });
      edges.pop();
    }
    scene.dirty = true;
    say();
  });
  say();
})();

/* ---------- Amplifier: a flat-looking line becomes a big wave ---------- */
(function amp() {
  let t = 0, gain = 1000, shown = 1000;
  const wave = u => .62 * Math.sin(u) + .38 * Math.sin(u * 2.3 + 1);
  const scene = canvasScene("c-amp", (c, w, h, dt) => {
    t += dt;
    shown += (gain - shown) * (dt ? Math.min(1, dt * 9) : 1);
    const mid = h * .54, a = w * .43, b = w * .6, big = h * .4, k = 34 / Math.max(w, 420);
    const at = x => wave(x * k * .9 - t * 3.4);
    c.lineWidth = 4; c.lineJoin = "round";
    c.strokeStyle = "#fff";
    const plot = (x0, x1, amp, colour, step = 2) => {
      c.strokeStyle = colour; c.beginPath();
      for (let x = x0; x <= x1; x += step) c.lineTo(x, mid - amp * at(x));
      c.stroke();
    };
    plot(0, a, big / 1000, "#fff");
    c.lineWidth = 5;
    plot(b, w, big * shown / 1000, WELL);
    c.fillStyle = "#fff"; c.beginPath(); c.moveTo(a, mid - h * .17); c.lineTo(b, mid); c.lineTo(a, mid + h * .17); c.closePath(); c.fill();
    // Magnifying glass over the input
    const r = Math.min(w * .16, h * .26), cx = w * .2;
    c.lineWidth = 11; c.strokeStyle = INK;
    c.beginPath(); c.moveTo(cx - r * .72, mid + r * .72); c.lineTo(cx - r * 1.15, mid + r * 1.2); c.stroke();
    c.save();
    c.beginPath(); c.arc(cx, mid, r, 0, 7); c.fillStyle = "#e8edff"; c.fill(); c.clip();
    c.lineWidth = 4; plot(cx - r, cx + r, r * .62, METAL);
    c.restore();
    c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(cx, mid, r, 0, 7); c.stroke();
    c.fillStyle = "#fff"; font(c, 16);
    c.textAlign = "left"; c.fillText("Going in", 0, 18);
    c.textAlign = "right"; c.fillText("Coming out", w, 18);
  });
  $("gain").addEventListener("input", e => {
    gain = +e.target.value;
    $("gain-out").value = `${gain.toLocaleString("en")} ${gain === 1 ? "time" : "times"}`;
    scene.dirty = true;
  });
})();

/* ---------- Filter: a real 31-tap low-pass filter running on a demo signal ---------- */
(function filter() {
  const N = 320, TAPS = 31, raw = [], clean = [];
  const taps = Array.from({ length: TAPS }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * (i + 1) / (TAPS + 1)));
  const sum = taps.reduce((a, b) => a + b);
  let n = 0, on = true, mix = 1, carry = 0;
  const push = () => {
    const tone = .55 * Math.sin(n * .045) + .3 * Math.sin(n * .083 + 1);
    raw.push(tone + .32 * Math.sin(n * 1.9) + .38 * (Math.random() - .5));
    let y = 0;
    for (let i = 0; i < TAPS; i++) y += taps[i] * (raw[raw.length - 1 - i] || 0);
    clean.push(y / sum);
    if (raw.length > N + TAPS) { raw.shift(); clean.shift(); }
    n++;
  };
  for (let i = 0; i < N + TAPS; i++) push();
  const scene = canvasScene("c-filter", (c, w, h, dt) => {
    carry += dt * 95;
    while (carry >= 1) { push(); carry--; }
    mix += ((on ? 1 : 0) - mix) * (dt ? Math.min(1, dt * 7) : 1);
    const mid = h / 2, amp = h * .42, X = i => (i - TAPS - carry) / (N - 1) * w;
    const plot = f => { c.beginPath(); for (let i = TAPS - 1; i < raw.length; i++) c.lineTo(X(i), mid - amp * f(i)); c.stroke(); };
    c.lineJoin = "round";
    c.lineWidth = 2; c.strokeStyle = "#86bfa3"; plot(i => raw[i]);
    // Line the clean signal up with the noisy one it came from: the filter's delay is 15 samples
    const D = (TAPS - 1) / 2, late = i => clean[Math.min(i + D, clean.length - 1)];
    c.lineWidth = 3 + 3 * mix; c.strokeStyle = mix > .5 ? DIFF : INK;
    c.beginPath();
    for (let i = TAPS - 1; i < raw.length - D; i++) c.lineTo(X(i), mid - amp * (mix * late(i) + (1 - mix) * raw[i]));
    c.stroke();
  });
  $("filter-btn").addEventListener("click", e => {
    on = !on;
    e.target.textContent = on ? "Turn filter off" : "Turn filter on";
    e.target.setAttribute("aria-pressed", String(on));
    scene.dirty = true;
  });
})();

/* ---------- cosmOS: a small recreation of the real menus ---------- */
(function cosmos() {
  const el = $("term");
  const box = (title, rows) => {
    const inner = Math.max(title.length, ...rows.map(r => r.length)) + 2, edge = "*".repeat(inner + 2);
    return [edge, ...[title, ...rows].map(r => `* ${r.padEnd(inner - 1)}*`), edge].join("\n") + "\n";
  };
  const boot = box("Boot Menu:", ["1. Start OS", "2. Shutdown", "3. Restart", "4. Sleep"]) + "Enter your choice: ";
  const desk = box("Startup Menu:", ["1. Desktop", "2. File Explorer", "3. Notepad", "4. Games", "5. Date and Time", "6. Power"]);
  const shows = {
    0: [boot],
    1: ["Starting cosmOS...\n", 700, "Login successful!\n\n", 500, desk],
    2: ["Shutting Down", 250, ".", 250, ".", 250, ".", 500, "\n\nPress Restart to wake it up. "],
    3: ["Restarting ", 250, ".", 250, ".", 250, ".", 500, null, boot],
    4: ["Going to sleep mode ", 300, ".", 300, ".", 300, ".", 500, null, "\n\n\n       Sleep Mode\n\n       z z z "]
  };
  let text = "", run = 0;
  const paint = () => { el.textContent = text; const c = document.createElement("span"); c.className = "cur"; c.textContent = " "; el.append(c); };
  async function play(k) {
    const me = ++run, wait = ms => new Promise(r => setTimeout(r, ms));
    text = "";
    for (const part of shows[k]) {
      if (part === null) { text = ""; continue; }
      if (typeof part === "number") { if (moving) await wait(part); if (me !== run) return; continue; }
      if (!moving) { text += part; paint(); continue; }
      for (let i = 0; i < part.length; i += 3) {
        text += part.slice(i, i + 3);
        paint();
        await wait(16);
        if (me !== run) return;
      }
    }
  }
  $("keys").addEventListener("click", e => { if (e.target.dataset.k) play(e.target.dataset.k); });
  text = boot; paint();
  new IntersectionObserver((list, o) => { if (list[0].isIntersecting) { o.disconnect(); if (!run) play(0); } }, { threshold: .4 }).observe(el);
})();

/* ---------- Scroll story: a circuit diagram becomes a chip layout ---------- */
(function story() {
  const svg = $("inverter");
  const lay = (cls, colour, rects) => `<g class="lay ${cls}">${rects.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colour}"/>`).join("")}</g>`;
  svg.innerHTML =
    lay("l1", WELL, [[90, 72, 246, 126]]) +
    lay("l2", "#3fbf86", [[112, 102, 202, 76], [112, 268, 202, 56]]) +
    lay("l3", "#ef5a8f", [[199, 84, 28, 258], [96, 207, 104, 28]]) +
    lay("l4", "#6f8df5", [[62, 38, 296, 30], [62, 356, 296, 30], [128, 66, 28, 102], [128, 278, 28, 80], [268, 112, 28, 202], [294, 207, 70, 28]]) +
    lay("l5", INK, [[135, 112, 14, 14], [135, 146, 14, 14], [135, 289, 14, 14], [275, 122, 14, 14], [275, 146, 14, 14], [275, 289, 14, 14]]) +
    `<path class="wire" d="M62 53H358M62 371H358M254 53V112H214V168H254V268H214V324H254V371M198 114V166M198 270V322M178 140H134V296H198M134 221H72M254 221H350"/>
     <circle class="wire" cx="187" cy="140" r="8" style="fill:#fff"/>
     <g class="slow"><path d="M322 235V262M304 262H340M304 274H340M322 274V356"/></g>
     <g class="badge" id="b-in"><rect x="8" y="201" width="64" height="40"/><text x="40" y="228"></text></g>
     <g class="badge" id="b-out"><rect x="350" y="201" width="64" height="40"/><text x="382" y="228"></text></g>`;
  const set = (g, on) => { g.classList.toggle("on", on); g.lastElementChild.textContent = on ? "on" : "off"; };
  let on = true, clock = 0, late = 0;
  set($("b-in"), true); set($("b-out"), false);
  addScene(svg, dt => {
    clock += dt;
    if (clock > 1.3) { clock = 0; on = !on; set($("b-in"), on); late = svg.dataset.step === "4" ? .3 : .02; }
    if (late > 0 && (late -= dt) <= 0) set($("b-out"), !on);
  });
  const steps = [...document.querySelectorAll(".steps li")];
  steps[0].classList.add("now");
  const pick = () => {
    const line = innerHeight * (innerWidth < 768 ? .82 : .55);
    let cur = steps[0];
    for (const li of steps) if (li.getBoundingClientRect().top < line) cur = li;
    if (svg.dataset.step === cur.dataset.step) return;
    svg.dataset.step = cur.dataset.step;
    for (const li of steps) li.classList.toggle("now", li === cur);
  };
  addEventListener("scroll", pick, { passive: true });
  addEventListener("resize", pick);
  pick();
})();

/* ---------- Technical details: one switch, and a link that opens them (?technical) ---------- */
(function technical() {
  const all = [...document.querySelectorAll("#work .tech")], btn = $("tech-all");
  const label = () => {
    const open = all.every(d => d.open);
    btn.textContent = open ? "Close all technical details" : "Open all technical details";
    btn.setAttribute("aria-pressed", String(open));
  };
  btn.addEventListener("click", () => { const open = !all.every(d => d.open); for (const d of all) d.open = open; label(); });
  for (const d of all) d.addEventListener("toggle", label);
  if (new URLSearchParams(location.search).has("technical")) for (const d of document.querySelectorAll(".tech")) d.open = true;
  label();
})();

setMotion(moving);
