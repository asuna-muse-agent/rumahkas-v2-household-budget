// RumahKas 2 — hand-rolled SVG charts. No library, no network: every chart
// is a few lines of SVG built from the same numbers the tables show.
import { fmt } from "./state.js";

export function areaSVG(values, labels, width, height, colour) {
  const max = Math.max(...values) * 1.08 || 1;
  const padL = 34, padB = 18, padT = 8;
  const iw = width - padL - 6, ih = height - padT - padB;
  const pts = values.map((v, i) => {
    const x = padL + (i / (values.length - 1)) * iw;
    const y = padT + ih - (v / max) * ih;
    return [x, y];
  });
  const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const area = line + ` L${pts[pts.length - 1][0].toFixed(1)},${(padT + ih).toFixed(1)} L${pts[0][0].toFixed(1)},${(padT + ih).toFixed(1)} Z`;
  const dots = pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="${colour}" stroke="#fff" stroke-width="1.5"/>`).join("");
  const grid = [0.25, 0.5, 0.75].map((f) => {
    const y = padT + ih * (1 - f);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - 6}" y2="${y.toFixed(1)}" stroke="#e3e8e2" stroke-width="1"/>`;
  }).join("");
  const xlabels = labels.map((lb, i) => {
    const x = padL + (i / (labels.length - 1)) * iw;
    return `<text x="${x.toFixed(1)}" y="${height - 4}" text-anchor="middle" font-size="9.5" fill="#5b6b60">${lb}</text>`;
  }).join("");
  const top = `<text x="4" y="${(padT + 8).toFixed(1)}" font-size="9.5" fill="#5b6b60">${fmt(max / 1.08)}</text>`;
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Cash flow area chart">${grid}<path d="${area}" fill="${colour}" opacity="0.14"/><path d="${line}" fill="none" stroke="${colour}" stroke-width="2.5" stroke-linejoin="round"/>${dots}${xlabels}${top}</svg>`;
}

export function barsSVG(values, labels, width, height, colour) {
  const max = Math.max(...values) * 1.05 || 1;
  const bw = Math.min(34, (width - 10) / values.length - 8);
  const gap = (width - 10 - bw * values.length) / (values.length + 1);
  let out = "";
  values.forEach((v, i) => {
    const h = Math.max(2, (v / max) * (height - 34));
    const x = 5 + gap + i * (bw + gap);
    const y = height - 22 - h;
    out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="3" fill="${i === values.length - 1 ? "#b45309" : colour}"/>`;
    out += `<text x="${(x + bw / 2).toFixed(1)}" y="${(height - 8).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="#5b6b60">${labels[i]}</text>`;
    if (i % 3 === 0 || i === values.length - 1) out += `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#14201a">${fmt(v)}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Monthly comparison bar chart">${out}</svg>`;
}

