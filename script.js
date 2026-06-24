// Modelo eléctrico: rectificador de onda completa (puente de 4 diodos)
// con carga puramente resistiva R. Sin filtro capacitivo.
//
//   Vin(t)  = Vm * sin(2*pi*f*t)
//   Vout(t) = max(|Vin(t)| - 2*Vd, 0)        (dos diodos en conducción por semiciclo)
//   i(t)    = Vout(t) / R

const els = {
  vrms: document.getElementById("vrms"),
  vrmsOut: document.getElementById("vrmsOut"),
  freq: document.getElementById("freq"),
  resist: document.getElementById("resist"),
  resistOut: document.getElementById("resistOut"),
  vd: document.getElementById("vd"),
  vdOut: document.getElementById("vdOut"),
  voltageCanvas: document.getElementById("voltageCanvas"),
  currentCanvas: document.getElementById("currentCanvas"),
};

const resultIds = [
  "r-vm",
  "r-vdc-ideal", "r-vdc-real",
  "r-vrms-ideal", "r-vrms-real",
  "r-idc-ideal", "r-idc-real",
  "r-ripple-ideal", "r-ripple-real",
  "r-p-ideal", "r-p-real",
  "r-eff-ideal", "r-eff-real",
  "r-piv",
];
const resultEls = {};
resultIds.forEach((id) => (resultEls[id] = document.getElementById(id)));

function vin(t, Vm, f) {
  return Vm * Math.sin(2 * Math.PI * f * t);
}

function vout(t, Vm, f, Vd) {
  const v = Math.abs(vin(t, Vm, f)) - 2 * Vd;
  return v > 0 ? v : 0;
}

// Integra Vout y Vout^2 sobre un periodo completo de red (= 2 periodos de salida)
// para obtener Vdc y Vrms reales sin asumir las fórmulas ideales.
function integrateMetrics(Vm, f, Vd, R) {
  const T = 1 / f;
  const N = 4000;
  const dt = T / N;
  let sumV = 0;
  let sumV2 = 0;
  for (let i = 0; i < N; i++) {
    const t = i * dt;
    const v = vout(t, Vm, f, Vd);
    sumV += v * dt;
    sumV2 += v * v * dt;
  }
  const Vdc = sumV / T;
  const Vrms = Math.sqrt(sumV2 / T);
  const Idc = Vdc / R;
  const Irms = Vrms / R;
  const P = Irms * Irms * R;
  const ripple = Vdc > 0 ? Math.sqrt(Math.max((Vrms / Vdc) ** 2 - 1, 0)) : 0;
  const eff = Irms > 0 ? (Idc / Irms) ** 2 * 100 : 0;
  return { Vdc, Vrms, Idc, Irms, P, ripple, eff };
}

function fmt(x, unit, digits = 2) {
  return `${x.toFixed(digits)} ${unit}`;
}

function drawAxes(ctx, w, h, padL, padR, padT, padB, xMaxMs, yMax, yLabel, xLabel) {
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#2a3a4a";
  ctx.fillStyle = "#93a3b3";
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.lineWidth = 1;

  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  // horizontal grid (y)
  const yDivs = 5;
  for (let i = 0; i <= yDivs; i++) {
    const y = padT + (plotH * i) / yDivs;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    const val = yMax - (yMax * 2 * i) / yDivs;
    ctx.fillText(val.toFixed(1), 4, y + 3);
  }

  // vertical grid (x)
  const xDivs = 6;
  for (let i = 0; i <= xDivs; i++) {
    const x = padL + (plotW * i) / xDivs;
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, h - padB);
    ctx.stroke();
    const val = (xMaxMs * i) / xDivs;
    ctx.fillText(val.toFixed(1), x - 10, h - 4);
  }

  ctx.fillText(yLabel, 4, 12);
  ctx.fillText(xLabel, w - padR - 30, h - 4);

  return { plotW, plotH, padL, padT };
}

function toXY(t, v, tMax, yMax, geo) {
  const x = geo.padL + (t / tMax) * geo.plotW;
  const y = geo.padT + geo.plotH / 2 - (v / yMax) * (geo.plotH / 2);
  return [x, y];
}

function drawCurve(ctx, fn, tMax, yMax, geo, color, dash, samples = 600) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.setLineDash(dash || []);
  for (let i = 0; i <= samples; i++) {
    const t = (tMax * i) / samples;
    const v = fn(t);
    const [x, y] = toXY(t, v, tMax, yMax, geo);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

function render() {
  const Vrms = parseFloat(els.vrms.value);
  const f = parseFloat(els.freq.value);
  const R = parseFloat(els.resist.value);
  const Vd = parseFloat(els.vd.value);

  els.vrmsOut.textContent = `${Vrms.toFixed(0)} V`;
  els.resistOut.textContent = `${R.toFixed(0)} Ω`;
  els.vdOut.textContent = `${Vd.toFixed(2)} V`;

  const Vm = Vrms * Math.SQRT2;

  const ideal = integrateMetrics(Vm, f, 0, R);
  const real = integrateMetrics(Vm, f, Vd, R);
  const PIV = Vm;

  resultEls["r-vm"].textContent = fmt(Vm, "V");
  resultEls["r-vdc-ideal"].textContent = fmt(ideal.Vdc, "V");
  resultEls["r-vdc-real"].textContent = fmt(real.Vdc, "V");
  resultEls["r-vrms-ideal"].textContent = fmt(ideal.Vrms, "V");
  resultEls["r-vrms-real"].textContent = fmt(real.Vrms, "V");
  resultEls["r-idc-ideal"].textContent = fmt(ideal.Idc, "A");
  resultEls["r-idc-real"].textContent = fmt(real.Idc, "A");
  resultEls["r-ripple-ideal"].textContent = ideal.ripple.toFixed(3);
  resultEls["r-ripple-real"].textContent = real.ripple.toFixed(3);
  resultEls["r-p-ideal"].textContent = fmt(ideal.P, "W");
  resultEls["r-p-real"].textContent = fmt(real.P, "W");
  resultEls["r-eff-ideal"].textContent = fmt(ideal.eff, "%", 1);
  resultEls["r-eff-real"].textContent = fmt(real.eff, "%", 1);
  resultEls["r-piv"].textContent = fmt(PIV, "V");

  // --- waveform plots: muestra 3 periodos de la red ---
  const T = 1 / f;
  const tMax = 3 * T;
  const yMaxV = Vm * 1.15;

  const vCtx = els.voltageCanvas.getContext("2d");
  const vW = els.voltageCanvas.width;
  const vH = els.voltageCanvas.height;
  const vGeo = drawAxes(vCtx, vW, vH, 38, 10, 14, 20, tMax * 1000, yMaxV, "V", "ms");
  drawCurve(vCtx, (t) => vin(t, Vm, f), tMax, yMaxV, vGeo, "#7c8a99", [5, 4]);
  drawCurve(vCtx, (t) => vout(t, Vm, f, Vd), tMax, yMaxV, vGeo, "#ff8a3d", []);

  const yMaxI = (Vm / R) * 1.15;
  const cCtx = els.currentCanvas.getContext("2d");
  const cW = els.currentCanvas.width;
  const cH = els.currentCanvas.height;
  const cGeo = drawAxes(cCtx, cW, cH, 38, 10, 14, 20, tMax * 1000, yMaxI, "A", "ms");
  drawCurve(cCtx, (t) => vout(t, Vm, f, Vd) / R, tMax, yMaxI, cGeo, "#4dd0a8", []);
  drawCurve(cCtx, () => real.Idc, tMax, yMaxI, cGeo, "#4dd0a8", [4, 4]);
}

[els.vrms, els.freq, els.resist, els.vd].forEach((el) =>
  el.addEventListener("input", render)
);

render();
