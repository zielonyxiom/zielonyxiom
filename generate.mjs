// Draws the profile pictures into assets/. The look is written down in DESIGN.md.
// Usage: node generate.mjs path/to/blockforge/docs/showcase.jpg
import { readFileSync, writeFileSync } from "node:fs";
import { C, SANS, Voxels, onFront, smile, svg, word, wordWidth } from "./scripts/studs.mjs";

const save = (name, body) => writeFileSync(new URL(`./assets/${name}`, import.meta.url), body);
const WOOD = "#8a5a3c";

const tree = (leaf) => new Voxels()
  .box(2, 2, 0, 3, 3, 3, WOOD)
  .blob(0, 0, 3, 7, 7, 5, leaf)
  .blob(1, 1, 7, 5, 5, 3, leaf);

// ── Hero: the name in studs, with the tree standing on it ────────────────────
{
  const s = 21, x = 62, y = 196, u = 16;
  const cx = x + 25 * s, cy = y + 2 * s - 5.6 * u;
  const blink = `@media (prefers-reduced-motion:no-preference){.eye{transform-box:fill-box;transform-origin:center;animation:b 5s infinite}}@keyframes b{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}`;
  save("hero.svg", svg(1280, 400, "zielonyxiom, spelled in green studs, with a small smiling block tree standing on the letter n",
    word("zielonyxiom", x, y, s, C.leaf) + tree(C.leaf).draw(cx, cy, u) + onFront(cx, cy, u, 3.5, 7, 5.6, smile()), blink));
}

// ── One tile per thing I do ──────────────────────────────────────────────────
const tile = (name, label, bg, u, cy, model, face, dx = 0) => {
  const cx = 160 + dx;
  save(`${name}.svg`, svg(320, 380, label,
    `<rect width="320" height="380" rx="32" fill="${bg}"/>${model.draw(cx, cy, u)}${face(cx, cy, u)}` +
    `<text x="160" y="346" text-anchor="middle" font-family="${SANS}" font-size="34" font-weight="700" fill="${C.ink}">${label}</text>`));
};

// Lua is Portuguese for moon
const moon = tree("#6f7be0").box(3, 3, 11, 1, 1, 1, "#ffd45e").box(2, 3, 12, 1, 1, 3, "#ffd45e").box(3, 3, 15, 1, 1, 1, "#ffd45e").box(3, 3, 12, 1, 1, 1, "#ffd45e").box(3, 3, 14, 1, 1, 1, "#ffd45e").box(4, 3, 11, 1, 1, 1, "#ffd45e").box(4, 3, 15, 1, 1, 1, "#ffd45e");
tile("luau", "Luau", C.lilac, 14, 212, moon, (a, b, u) => onFront(a, b, u, 3.5, 7, 5.6, smile()));

const ring = (w) => (i, j) => (i === 0 || i === w - 1) !== (j === 0 || j === w - 1) || (i > 0 && j > 0 && i < w - 1 && j < w - 1);
const snake = new Voxels()
  .box(0, 0, 0, 8, 8, 2, "#4b8fd6", ring(8))
  .box(1, 1, 2, 6, 6, 2, "#ffd45e", ring(6))
  .box(2, 2, 4, 4, 4, 1, "#4b8fd6")
  .box(1, 1, 5, 5, 5, 4, "#4b8fd6");
tile("python", "Python", C.cream, 15, 186, snake, (a, b, u) => onFront(a, b, u, 3.5, 6, 7.2, smile(1.05)));

tile("blender", "3D models", C.pink, 17, 192, tree("#f58fc0"), (a, b, u) => onFront(a, b, u, 3.5, 7, 5.6, smile()));

const camera = new Voxels().box(0, 0, 0, 8, 4, 5, "#4a4763").box(0, 0, 5, 8, 4, 1, "#f2f0fa").box(1, 1, 6, 2, 2, 1, "#ff6b5a").box(4, 1, 6, 3, 2, 1, "#4a4763");
tile("editing", "Photo + video", C.coral, 18, 190, camera, (a, b, u) => onFront(a, b, u, 4, 4, 2.6,
  `<circle r="1.55" fill="#f2f0fa"/><circle r="1.2" fill="#1d1b2e"/><circle r=".75" fill="#4b8fd6"/><circle cx=".35" cy="-.4" r=".28" fill="#fff"/>` +
  `<g transform="translate(0 -.3)">${smile(2.5, "#ffffff", false).replace(/fill="#fff"/g, 'fill="#4a4763"')}</g>`), -30);

const robot = new Voxels()
  .box(1, 1, 0, 2, 4, 1, "#8f8ca8").box(4, 1, 0, 2, 4, 1, "#8f8ca8")
  .box(1, 1, 1, 5, 4, 3, "#f2f0fa")
  .box(0, 0, 4, 7, 6, 5, "#f2f0fa")
  .box(3, 3, 9, 1, 1, 2, "#8f8ca8").box(3, 3, 11, 1, 1, 1, "#ff7aa8");
tile("ai", "AI tools", C.mint, 16, 206, robot, (a, b, u) => onFront(a, b, u, 3.5, 6, 6.6,
  `<rect x="-2.9" y="-1.7" width="5.8" height="3.5" rx=".6" fill="#1d1b2e"/>` + smile(1.1, "#7ff0c8")), -6);

// ── BlockForge ───────────────────────────────────────────────────────────────
{
  const s = 14, w = wordWidth("blockforge") * s;
  const photo = `data:image/jpeg;base64,${readFileSync(process.argv[2]).toString("base64")}`;
  save("blockforge.svg", svg(1280, 690, "BlockForge, with five stud-style models built in it: an oak, a pyramid, a pagoda, a lighthouse and a kraken",
    `<rect width="1280" height="690" rx="40" fill="${C.lime}"/>${word("blockforge", (1280 - w) / 2, 44, s, "#4a4763")}` +
    `<clipPath id="p"><rect x="40" y="204" width="1200" height="446" rx="24"/></clipPath>` +
    `<image x="40" y="180" width="1200" height="500" clip-path="url(#p)" preserveAspectRatio="xMidYMid slice" href="${photo}"/>`));
}
