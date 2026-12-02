// Draws the profile as a plain green-on-black command prompt session. One theme, no effects.
// Usage: node generate.mjs <outDir> [path/to/blockforge/docs]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] || ".";
const bfDocs = process.argv[3];
const FONT = process.env.PREVIEW_MONO || `Consolas, 'Lucida Console', 'Courier New', monospace`;
const BG = "#000000", FG = "#33ff33", DIM = "#1a9c1a";
const SIZE = 16, LH = 22, PADX = 28, PADY = 34;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// A line is a string; prefix "~" draws it dim. "{{x}}" inside a line draws x dim.
const line = (x, y, s) => {
  let fill = FG;
  if (s.startsWith("~")) { fill = DIM; s = s.slice(1); }
  const body = esc(s).replace(/\{\{(.*?)\}\}/g, `<tspan fill="${DIM}">$1</tspan>`);
  return `<text x="${x}" y="${y}" fill="${fill}" xml:space="preserve">${body}</text>`;
};

const screen = (w, rows, label, extra = "", minRows = 0) => {
  const h = PADY + Math.max(rows.length, minRows) * LH + 12;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<rect width="${w}" height="${h}" fill="${BG}"/>
<g font-family="${FONT}" font-size="${SIZE}">
${rows.map((r, i) => line(PADX, PADY + i * LH, r)).join("\n")}
${extra}
</g>
</svg>
`;
};

const box = (title, rows, width) => {
  const bar = "+" + "-".repeat(width) + "+";
  const pad = (s) => "| " + s.padEnd(width - 2) + " |";
  return [bar, "|" + title.padStart(Math.floor((width + title.length) / 2)).padEnd(width) + "|", bar, ...rows.map(pad), bar];
};

// ── Profile hero ─────────────────────────────────────────────────────────────
const hero = () => {
  const left = [
    "C:\\Users\\zielonyxiom> python",
    "~Type \"help\", \"copyright\", \"credits\" or \"license\" for more information.",
    ">>> import zielonyxiom",
    ">>> help(zielonyxiom)",
    "Help on user zielonyxiom:",
    "",
    "NAME",
    "    zielonyxiom",
    "",
    "DESCRIPTION",
    "    Builds games, tools and 3D models for Roblox.",
    "",
    "ROLES",
    "    Luau developer",
    "    Python developer",
    "    Video and photo editor",
    "    Blender 3D modeler",
    "    AI tools and agents",
    "",
    "PROJECTS",
    "    blockforge  {{browser editor for stud-style 3D models}}",
    "",
    ">>> █",
  ];
  const right = box("zielonyxiom", [
    "known as    zielonyxiom",
    "occupation  developer",
    "location    ########",
    "status      online",
    "notable     blockforge",
  ], 32);
  const extra = right.map((r, i) => line(860, PADY + (i + 6) * LH, r)).join("\n");
  return screen(1280, left, "zielonyxiom: Luau developer, Python developer, video and photo editor, Blender 3D modeler, AI tools and agents", extra);
};

// ── BlockForge card (profile) ────────────────────────────────────────────────
const card = (img) => {
  const rows = [
    "C:\\Users\\zielonyxiom> cd blockforge",
    "C:\\Users\\zielonyxiom\\blockforge> type info.txt",
    "",
    "BLOCKFORGE",
    "",
    "  Browser editor for block-built, stud-style",
    "  3D models. Start from a picture or a blank",
    "  scene, build it from parts, check it against",
    "  the reference, export it to Roblox Studio.",
    "",
    "  language   JavaScript (Node 20+), three.js",
    "  exports    .rbxmx  GLB  OBJ",
    "  extras     AI build pass, image-to-3D scan,",
    "             MCP server",
    "  license    MIT",
    "",
    "C:\\Users\\zielonyxiom\\blockforge> █",
  ];
  const extra = img
    ? `<rect x="679.5" y="17.5" width="573" height="241" fill="none" stroke="${DIM}"/>
<image x="684" y="22" width="564" height="232" preserveAspectRatio="xMidYMid slice" href="${img}"/>
${line(684, 286, "~ fig. 1  trees built with blockforge")}`
    : "";
  return screen(1280, rows, "BlockForge: a browser editor for block-built, stud-style 3D models, with export to Roblox Studio.", extra);
};

// ── BlockForge README banner ─────────────────────────────────────────────────
const banner = () => {
  const rows = [
    "C:\\Users\\you\\blockforge> npm start",
    "",
    "  BlockForge running ->  http://localhost:5177",
    "",
    "BLOCKFORGE",
    "",
    "  Local 3D modeling tool for block-built, stud-style models.",
    "  Start from a picture or a blank scene, build the model from parts",
    "  in the browser editor, check it against the reference, and export",
    "  it to Roblox Studio or any 3D tool.",
    "",
    "C:\\Users\\you\\blockforge> █",
  ];
  const right = box("blockforge", [
    "type         3D modeling tool",
    "written in   JavaScript, three.js",
    "runs on      local server, browser",
    "exports      .rbxmx  GLB  OBJ",
    "version      2.0.0",
    "license      MIT",
  ], 38);
  const extra = right.map((r, i) => line(840, PADY + i * LH, r)).join("\n");
  return screen(1280, rows, "BlockForge: a local 3D modeling tool for block-built, stud-style models.", extra, right.length);
};

mkdirSync(join(out, "assets"), { recursive: true });
const greenPath = bfDocs && join(bfDocs, "showcase-green.jpg");
const img = greenPath && existsSync(greenPath) ? `data:image/jpeg;base64,${readFileSync(greenPath).toString("base64")}` : "";
writeFileSync(join(out, "assets/hero.svg"), hero());
writeFileSync(join(out, "assets/blockforge.svg"), card(img));
if (bfDocs) writeFileSync(join(bfDocs, "banner.svg"), banner());
console.log("ok");
