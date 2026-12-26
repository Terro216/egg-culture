import { Resvg } from "@resvg/resvg-js";
import { resolve } from "node:path";
import type { SocialCard } from "../shared/social.ts";
import { generatePuzzle, BOARD_SIZE } from "../features/EggUntangle/engine.ts";
import { createTrackForSpec } from "../features/EggRoad/trackSpec.ts";
import { parseRoadCode } from "../features/EggRoad/seed.ts";

const font = {
  fontFiles: ["PlayfairDisplay-SemiBold.ttf", "Lora-Regular.ttf", "Lora-Italic.ttf"].map(name => resolve(process.cwd(), "src/shared/assets/fonts", name)),
  loadSystemFonts: false,
  defaultFontFamily: "Lora",
};
const ink = "#80600f", muted = "#655f50", gold = "#d4af37";
const escape = (text: string) => text.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

function width(text: string, size: number, heading = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="120"><text y="90" font-family="${heading ? "Playfair Display" : "Lora"}" font-size="${size}" font-weight="${heading ? 600 : 400}">${escape(text)}</text></svg>`;
  return new Resvg(svg, { font }).innerBBox()?.width ?? 0;
}

function wrap(text: string, size: number, maxWidth: number, heading = false) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const candidate = line ? `${line} ${word}` : word;
    if (width(candidate, size, heading) <= maxWidth) { line = candidate; continue; }
    if (line) { lines.push(line); line = ""; }
    if (width(word, size, heading) <= maxWidth) { line = word; continue; }
    for (const char of word) {
      if (width(line + char, size, heading) > maxWidth && line) { lines.push(line); line = ""; }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fit(text: string, maxSize: number, minSize: number, maxLines: number, heading = false) {
  let size = maxSize, lines = wrap(text, size, 550, heading);
  while (lines.length > maxLines && size > minSize) lines = wrap(text, --size, 550, heading);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines.at(-1)!;
    while (last && width(`${last}…`, size, heading) > 550) last = [...last].slice(0, -1).join("");
    lines[lines.length - 1] = `${last}…`;
  }
  return { lines, size };
}

function eggMark(section: string) {
  const rings = ["prophecy", "tools", "egg-type", "incubator"].includes(section)
    ? `<circle cx="290" cy="315" r="185" fill="none" stroke="${gold}" stroke-width="2"/><circle cx="290" cy="315" r="160" fill="none" stroke="${gold}" stroke-width="1"/>` : "";
  const book = ["manifesto", "guide", "blog", "tasting-sheet", "kladka", "commission"].includes(section)
    ? `<path d="M100 175 Q195 140 290 175 Q385 140 480 175 V475 Q385 440 290 475 Q195 440 100 475 Z M290 175 V475" fill="none" stroke="${ink}" stroke-width="3"/>` : "";
  // The site's existing shell-and-yolk mark, scaled as a brand emblem.
  return `${rings}${book}<g transform="translate(98 123) scale(3)"><path d="M64 11 C85 11 96 40 96 69 C96 96 81.5 115 64 115 C46.5 115 32 96 32 69 C32 40 43 11 64 11 Z" fill="${gold}"/><path d="M64 17 C82 17 91 43 91 68.5 C91 92.5 78.5 109 64 109 C49.5 109 37 92.5 37 68.5 C37 43 46 17 64 17 Z" fill="#f0ead6"/><circle cx="64" cy="72" r="17" fill="${gold}"/></g>`;
}

function motif(card: SocialCard) {
  if (card.section === "untangle" && card.seed) {
    const puzzle = generatePuzzle(card.seed);
    const points = puzzle.initial.map(p => ({ x: 105 + p.x / BOARD_SIZE * 370, y: 130 + p.y / BOARD_SIZE * 370 }));
    return puzzle.edges.map(([a, b]) => `<line x1="${points[a].x}" y1="${points[a].y}" x2="${points[b].x}" y2="${points[b].y}" stroke="${ink}" stroke-width="3"/>`).join("")
      + points.map(p => `<circle cx="${p.x}" cy="${p.y}" r="9" fill="#f0ead6" stroke="${gold}" stroke-width="4"/>`).join("");
  }
  if (card.section === "play" && card.seed) {
    const spec = parseRoadCode(card.seed)!;
    const samples = createTrackForSpec(spec).samples;
    // A fixed isometric projection preserves the road, including vertical loops.
    const points = samples.filter((_, i) => i % 4 === 0 || i === samples.length - 1).map(s => ({ x: s.position.x - s.position.z * .45, y: -s.position.y + s.position.z * .35 }));
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const minX = Math.min(...xs), minY = Math.min(...ys), spanX = Math.max(...xs) - minX, spanY = Math.max(...ys) - minY;
    const scale = Math.min(370 / Math.max(1, spanX), 370 / Math.max(1, spanY));
    const mapped = points.map(p => ({ x: 290 + (p.x - minX - spanX / 2) * scale, y: 315 + (p.y - minY - spanY / 2) * scale }));
    return `<polyline points="${mapped.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${mapped[0].x}" cy="${mapped[0].y}" r="13" fill="${gold}" stroke="#f0ead6" stroke-width="3"/><circle cx="${mapped.at(-1)!.x}" cy="${mapped.at(-1)!.y}" r="9" fill="#f0ead6" stroke="${ink}" stroke-width="3"/>`;
  }
  return eggMark(card.section);
}

export function socialCardSvg(card: SocialCard) {
  const heading = fit(card.title, 56, 36, 3, true);
  const body = fit(card.description, 28, 24, 4);
  const firstY = heading.lines.length === 3 ? 200 : 225;
  const bodyY = firstY + (heading.lines.length - 1) * (heading.size + 8) + 64;
  const lines = (values: string[], y: number, size: number, heading = false) => values.map((line, i) => `<text x="850" y="${y + i * (size + (heading ? 8 : 9))}" text-anchor="middle" font-family="${heading ? "Playfair Display" : "Lora"}" font-weight="${heading ? 600 : 400}" font-size="${size}" fill="${heading ? ink : "#2b2b2b"}">${escape(line)}</text>`).join("");
  const detail = fit(card.detail ?? (card.lang === "ru" ? "Яичная Культура" : "Egg Culture"), 21, 18, 1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="#f0ead6"/>
    <rect x="28" y="28" width="1144" height="574" fill="none" stroke="${gold}" stroke-width="4"/>
    <rect x="44" y="44" width="1112" height="542" fill="none" stroke="${gold}" stroke-width="1.5"/>
    ${motif(card)}
    <text x="850" y="112" text-anchor="middle" font-family="Playfair Display" font-weight="600" font-size="26" fill="${ink}">EGG CULTURE</text>
    ${lines(heading.lines, firstY, heading.size, true)}
    ${lines(body.lines, bodyY, body.size)}
    <text x="850" y="561" text-anchor="middle" font-family="Lora" font-size="${detail.size}" fill="${muted}">${escape(detail.lines[0] ?? "")}</text>
  </svg>`;
}

export function renderSocialCard(card: SocialCard) {
  return Buffer.from(new Resvg(socialCardSvg(card), { font }).render().asPng());
}
