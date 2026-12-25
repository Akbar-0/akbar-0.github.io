// Offset-cancelling relaxation oscillator, from the report's timing equations:
//   first half  = (I2*R + Vos) * C1 / I1
//   second half = (I1*R - Vos) * C2 / I2
const R = 5e6, C = 4e-12, I = 30e-9;      // ohms, farads, amps: 150 mV swing, 20 us per half
const byId = id => document.getElementById(id);

function halves(vos, mismatch) {
  const m = mismatch / 2;                 // total mismatch split between capacitors and currents
  const c1 = C * (1 + m), c2 = C * (1 - m), i1 = I * (1 - m), i2 = I * (1 + m);
  return { a: (i2 * R + vos) * c1 / i1, b: (i1 * R - vos) * c2 / i2, hold1: i1 * R, hold2: i2 * R,
    peak1: i2 * R + vos, peak2: i1 * R - vos };
}

const LEFT = 44, RIGHT = 712, SPAN = 100e-6;   // the scope shows 2.5 cycles
const x = t => LEFT + (RIGHT - LEFT) * t / SPAN;
const rows = [{ base: 102, name: "V1", c: "--poly" }, { base: 206, name: "V2", c: "--metal" }, { base: 296, name: "φ", c: "--diff" }];
const volts = v => v / 0.2 * 82;               // 82 px for 200 mV

function drawFrame() {
  let grid = "", labels = "";
  for (let n = 0; n <= 2; n++) {
    const gx = x(n * 2 * R * C);
    grid += `<line x1="${gx}" x2="${gx}" y1="12" y2="302" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 5"/>`;
    labels += `<text x="${gx}" y="328" font-size="17" text-anchor="${n ? "middle" : "start"}">${n * 40} µs</text>`;
  }
  for (const r of rows) labels += `<text x="4" y="${r.base - 22}" font-size="21" font-weight="700" style="fill:var(${r.c})">${r.name}</text>`;
  byId("grid").innerHTML = grid;
  byId("labels").innerHTML = labels;
}

function drawTraces(h) {
  const top = v => rows[0].base - volts(v), low = v => rows[1].base - volts(v);
  let p1 = "", p2 = "", p3 = "", t = 0, first = true;
  const pt = (px, y) => `${px.toFixed(1)} ${y.toFixed(1)}`;
  // Cut a ramp off cleanly at the right edge
  const seg = (t0, t1, v0, v1) => {
    const end = Math.min(t1, SPAN);
    return [x(t0), x(end), v0, v0 + (v1 - v0) * (end - t0) / (t1 - t0)];
  };
  while (t < SPAN) {
    for (const half of ["a", "b"]) {
      if (t >= SPAN) break;
      const end = t + h[half], up = half === "a";
      const s1 = up ? seg(t, end, 0, h.peak1) : seg(t, end, h.hold1, h.hold1);
      const s2 = up ? seg(t, end, h.hold2, h.hold2) : seg(t, end, 0, h.peak2);
      const y3 = rows[2].base - (up ? 0 : 58), cmd = first ? "M" : "L";
      p1 += `${cmd}${pt(s1[0], top(s1[2]))}L${pt(s1[1], top(s1[3]))}`;
      p2 += `${cmd}${pt(s2[0], low(s2[2]))}L${pt(s2[1], low(s2[3]))}`;
      p3 += `${cmd}${pt(s1[0], y3)}L${pt(s1[1], y3)}`;
      first = false;
      t = end;
    }
  }
  byId("v1").setAttribute("d", p1);
  byId("v2").setAttribute("d", p2);
  byId("phi").setAttribute("d", p3);
}

function update() {
  const mv = +byId("offset").value, mm = +byId("mismatch").value;
  const h = halves(mv / 1000, mm / 100), clean = halves(0, mm / 100);
  const us = s => (s * 1e6).toFixed(2) + " µs";
  const pct = p => (Math.abs(p) < 0.005 ? "0.00" : (p > 0 ? "+" : "−") + Math.abs(p).toFixed(2)) + "%";
  byId("offset-out").value = `${mv < 0 ? "−" : ""}${Math.abs(mv)} mV`;
  byId("mismatch-out").value = mm.toFixed(1) + "%";
  byId("r-a").textContent = us(h.a);
  byId("r-b").textContent = us(h.b);
  byId("r-t").textContent = us(h.a + h.b);
  byId("r-raw").textContent = pct((h.a / clean.a - 1) * 100);
  byId("r-err").textContent = pct(((h.a + h.b) / (clean.a + clean.b) - 1) * 100);
  drawTraces(h);
}

// Simulated supply sweep at 27 °C, typical corner
function drawSupply() {
  const data = [[1, 24.82], [.9, 24.73], [.8, 24.61], [.7, 24.01], [.65, 23.25], [.6, 21.97], [.55, 19.85], [.5, 16.7]];
  const px = v => 52 + (v - .5) / .5 * 560, py = f => 240 - f / 30 * 220;
  let s = "";
  for (const f of [0, 10, 20, 30]) s += `<line x1="52" x2="624" y1="${py(f)}" y2="${py(f)}" stroke="#cfcbe3"/><text x="42" y="${py(f) + 6}" font-size="17" text-anchor="end">${f}</text>`;
  for (const v of [.5, .6, .7, .8, .9, 1]) s += `<text x="${px(v)}" y="268" font-size="17" text-anchor="middle">${v.toFixed(1)}</text>`;
  s += `<text x="58" y="${py(30) + 27}" font-size="17">Frequency (kHz)</text><text x="624" y="302" font-size="17" text-anchor="end">Supply voltage (V)</text>`;
  s += `<path class="trace t3" d="M${data.map(([v, f]) => `${px(v)} ${py(f)}`).join("L")}"/>`;
  for (const [v, f] of data) s += `<circle cx="${px(v)}" cy="${py(f)}" r="5" fill="var(--diff)"><title>${v.toFixed(2)} V: ${f} kHz</title></circle>`;
  byId("supply").innerHTML = s;
}

drawFrame();
drawSupply();
byId("offset").addEventListener("input", update);
byId("mismatch").addEventListener("input", update);
update();
