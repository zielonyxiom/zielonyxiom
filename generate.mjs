// Draws the profile page: an encyclopedia-style article inside an old terminal window, dark and light.
// Nothing moves and nothing loads from the web. Usage: node generate.mjs . [path/to/blockforge/docs]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] || import.meta.dirname;
const bfDocs = process.argv[3];

const MONO = process.env.PREVIEW_MONO || `'JetBrains Mono', Consolas, 'DejaVu Sans Mono', Menlo, monospace`;
const SERIF = process.env.PREVIEW_SERIF || `'Linux Libertine', Georgia, 'Times New Roman', 'DejaVu Serif', serif`;

const THEMES = {
  // light: encyclopedia paper
  light: {
    bg: "#ffffff", frame: "#a2a9b1", bar: "#eaecf0", text: "#202122", grey: "#54595d",
    faint: "#c8ccd1", box: "#f8f9fa", accent: "#3366cc", prompt: "#14866d", head: "#dfe3ea",
    scan: false, glitchA: "#d33", glitchB: "#36c",
  },
  // dark: old command line
  dark: {
    bg: "#09090b", frame: "#34313a", bar: "#141317", text: "#cfcad6", grey: "#7d7887",
    faint: "#25232a", box: "#100f13", accent: "#c08aa8", prompt: "#86b38a", head: "#1d1a22",
    scan: true, glitchA: "#ff2e63", glitchB: "#2ee6ff",
  },
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Greedy word wrap by character count. */
const wrap = (text, max) => {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if ((line + " " + word).trim().length > max) { lines.push(line); line = word; }
    else line = (line + " " + word).trim();
  }
  if (line) lines.push(line);
  return lines;
};

const t = (x, y, s, { font = MONO, size = 16, fill, weight, anchor, style, extra = "" } = {}) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}"${fill ? ` fill="${fill}"` : ""}${weight ? ` font-weight="${weight}"` : ""}${anchor ? ` text-anchor="${anchor}"` : ""}${style ? ` font-style="${style}"` : ""}${extra}>${s}</text>`;

/** A terminal window: title bar with ASCII buttons, thin frame. */
const windowFrame = (w, h, title, c, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="${c.bg}" stroke="${c.frame}"/>
  ${c.scan ? `<defs><pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#ffffff" opacity="0.025"/></pattern></defs><rect x="1" y="35" width="${w - 2}" height="${h - 36}" fill="url(#scan)"/>` : ""}
  <rect x="1" y="1" width="${w - 2}" height="33" fill="${c.bar}"/>
  <line x1="0" y1="34.5" x2="${w}" y2="34.5" stroke="${c.frame}"/>
  ${t(16, 23, esc(title), { size: 14, fill: c.grey })}
  ${t(w - 16, 23, "[_] [□] [x]", { size: 14, fill: c.grey, anchor: "end" })}
  ${body}
</svg>
`;

/** Wikipedia-style infobox drawn as a table. rows: [label, value | value[]] */
const infobox = (x, y, w, heading, rows, c) => {
  const lh = 24, labelW = 132;
  let body = "", yy = y + 44;
  for (const [label, value] of rows) {
    const vals = Array.isArray(value) ? value : [value];
    body += t(x + 14, yy, esc(label), { size: 14, fill: c.text, weight: "bold" });
    vals.forEach((v, i) => (body += t(x + labelW, yy + i * lh, esc(v), { size: 14, fill: c.text })));
    yy += vals.length * lh + 6;
    body += `<line x1="${x + 10}" y1="${yy - 17}" x2="${x + w - 10}" y2="${yy - 17}" stroke="${c.faint}"/>`;
  }
  const h = yy - y - 4;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.box}" stroke="${c.frame}"/>
  <rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="28" fill="${c.head}"/>
  ${t(x + w / 2, y + 20, esc(heading), { font: SERIF, size: 17, fill: c.text, weight: "bold", anchor: "middle" })}
  ${body}`;
};

/** Article heading: serif title with the thin rule under it. */
const heading = (x, y, w, s, size, c) =>
  `${t(x, y, esc(s), { font: SERIF, size, fill: c.text })}
  <line x1="${x}" y1="${y + 12}" x2="${x + w}" y2="${y + 12}" stroke="${c.frame}"/>`;

/** Title with a small red/cyan channel split, like a signal that did not quite arrive. */
const glitchTitle = (x, y, w, s, size, c) =>
  `${t(x - 2, y, esc(s), { font: SERIF, size, fill: c.glitchA, extra: ' opacity="0.45"' })}
  ${t(x + 2, y + 1, esc(s), { font: SERIF, size, fill: c.glitchB, extra: ' opacity="0.40"' })}
  <rect x="${x + size * 1.2}" y="${y - size * 0.42}" width="${size * 2.2}" height="3" fill="${c.bg}"/>
  ${heading(x, y, w, s, size, c)}
  <rect x="${x + size * 3.1}" y="${y - size * 0.18}" width="${size * 1.4}" height="2" fill="${c.bg}" opacity="0.9"/>`;

const para = (x, y, lines, c, size = 19, lh = 28, font = SERIF) =>
  lines.map((l, i) => t(x, y + i * lh, l, { font, size, fill: c.text })).join("\n  ");

// ── Hero ─────────────────────────────────────────────────────────────────────
const hero = (c) => {
  const lead = [
    `<tspan font-weight="bold">zielonyxiom</tspan> is a developer who builds games, tools and 3D models`,
    `for Roblox. Little else is known.`,
  ];
  const roles = ["Luau developer", "Python developer", "Video and photo editor", "Blender 3D modeler", "AI tools and agents"];
  const toc = ["1  Projects", "2  External links"];
  return windowFrame(1280, 440, "zielonyxiom@tty1: python3", c, `
  ${t(40, 72, `<tspan fill="${c.prompt}">&gt;&gt;&gt;</tspan> import zielonyxiom`, { size: 15, fill: c.text })}
  ${t(40, 94, `<tspan fill="${c.prompt}">&gt;&gt;&gt;</tspan> help(zielonyxiom)`, { size: 15, fill: c.text })}
  ${glitchTitle(40, 150, 760, "zielonyxiom", 46, c)}
  ${t(40, 186, "Help on user zielonyxiom:", { size: 14, fill: c.grey })}
  ${para(40, 222, lead, c)}
  ${t(40, 284, roles.map(esc).join(`<tspan fill="${c.grey}"> | </tspan>`), { size: 14, fill: c.text })}
  <rect x="40" y="320" width="190" height="66" fill="${c.box}" stroke="${c.frame}"/>
  ${t(52, 338, "Contents", { font: SERIF, size: 14, fill: c.text, weight: "bold" })}
  ${t(52, 358, toc[0], { size: 12, fill: c.accent })}
  ${t(52, 376, toc[1], { size: 12, fill: c.accent })}
  ${t(40, 418, `<tspan fill="${c.grey}">connection established.</tspan>  <tspan fill="${c.prompt}">&gt;&gt;&gt;</tspan> <tspan fill="${c.text}">█</tspan>`, { size: 14 })}
  ${infobox(880, 58, 360, "zielonyxiom", [
    ["Known as", "zielonyxiom"],
    ["Occupation", ["Luau / Python developer", "Editor, 3D modeler"]],
    ["Location", "████████"],
    ["Status", "online"],
    ["Notable work", "BlockForge"],
  ], c)}`);
};

// ── Project card: BlockForge ─────────────────────────────────────────────────
const blockforgeCard = (c, img) => {
  const lead = wrap(
    "A browser editor for block-built, stud-style 3D models. Start from a picture or a blank scene, build the model from parts, check it against the reference, and export it to Roblox Studio.",
    62,
  ).map(esc);
  const feats = ["'three.js editor',", "'AI build pass',", "'image-to-3D scan',", "'MCP server',", "'.rbxmx / GLB / OBJ']"];
  return windowFrame(1280, 400, "zielonyxiom@tty1: ~/blockforge", c, `
  ${t(40, 74, "1  Projects", { size: 14, fill: c.grey })}
  ${glitchTitle(40, 118, 620, "BlockForge", 38, c)}
  ${t(40, 154, "zielonyxiom/blockforge · JavaScript · MIT · v2.0.0", { size: 14, fill: c.grey })}
  ${para(40, 190, lead, c, 18, 26)}
  ${t(40, 312, `<tspan fill="${c.prompt}">&gt;&gt;&gt;</tspan> blockforge.features`, { size: 15, fill: c.text })}
  ${t(40, 336, "['browser block modeling',", { size: 15, fill: c.text })}
  ${t(40, 358, " " + feats.slice(0, 3).join(" "), { size: 15, fill: c.text })}
  ${t(40, 380, " " + feats.slice(3).join(" "), { size: 15, fill: c.text })}
  <rect x="${700 - 0.5}" y="${62 - 0.5}" width="${541}" height="${226}" fill="none" stroke="${c.frame}"/>
  ${img ? `<image x="700" y="62" width="540" height="225" preserveAspectRatio="xMidYMid slice" href="${img}"/>` : ""}
  ${t(970, 312, "Stud-style trees built with BlockForge, in Roblox Studio.", { font: SERIF, size: 14, fill: c.grey, style: "italic", anchor: "middle" })}
  ${t(1240, 380, "github.com/zielonyxiom/blockforge →", { size: 14, fill: c.accent, anchor: "end" })}`);
};

// ── BlockForge README banner ─────────────────────────────────────────────────
const blockforgeBanner = (c) => {
  const lead = wrap(
    "BlockForge is a local 3D modeling tool for block-built, stud-style models. Start from a picture or a blank scene, build the model from parts in the browser editor, check it against the reference, and export it to Roblox Studio or any 3D tool.",
    76,
  ).map((l) => esc(l).replace("BlockForge", `<tspan font-weight="bold">BlockForge</tspan>`));
  return windowFrame(1280, 340, "zielonyxiom@tty1: node server/server.js", c, `
  ${t(40, 74, `<tspan fill="${c.prompt}">$</tspan> npm start   <tspan fill="${c.grey}"># http://localhost:5177</tspan>`, { size: 16, fill: c.text })}
  ${glitchTitle(40, 128, 760, "BlockForge", 46, c)}
  ${t(40, 164, "From picture or blank scene to Roblox Studio", { size: 14, fill: c.grey })}
  ${para(40, 202, lead, c)}
  ${t(40, 318, `<tspan fill="${c.prompt}">$</tspan> <tspan fill="${c.text}">█</tspan>`, { size: 16 })}
  ${infobox(880, 58, 360, "BlockForge", [
    ["Type", "3D modeling tool"],
    ["Written in", ["JavaScript (Node 20+)", "three.js"]],
    ["Runs on", "Local server + browser"],
    ["Exports", ".rbxmx, GLB, OBJ"],
    ["Version", "2.0.0"],
    ["License", "MIT"],
  ], c)}`);
};

// ── Write ────────────────────────────────────────────────────────────────────
mkdirSync(join(out, "assets/cards"), { recursive: true });
const showcase = bfDocs && existsSync(join(bfDocs, "showcase-small.jpg"))
  ? `data:image/jpeg;base64,${readFileSync(join(bfDocs, "showcase-small.jpg")).toString("base64")}` : "";
for (const [name, c] of Object.entries(THEMES)) {
  writeFileSync(join(out, `assets/hero-${name}.svg`), hero(c));
  writeFileSync(join(out, `assets/cards/blockforge-${name}.svg`), blockforgeCard(c, showcase));
  if (bfDocs) writeFileSync(join(bfDocs, `banner-${name}.svg`), blockforgeBanner(c));
}
console.log("written to", out);
