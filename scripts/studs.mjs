// Shared drawing kit: palette, stud lettering and small isometric block characters. No packages.
export const C = {
  ink: "#000000", white: "#ffffff",
  lime: "#dceeb1", lilac: "#c5b0f4", cream: "#f4ecd6", pink: "#efd4d4", mint: "#c8e6cd", coral: "#f3c9b6",
  leaf: "#3fbf5f", blush: "#ff7aa8",
};
export const SANS = `ui-rounded, 'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif`;

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r = (n) => +n.toFixed(1);

// amt > 0 mixes toward white, amt < 0 toward black
export const shade = (hex, amt) => {
  const to = amt > 0 ? 255 : 0, k = Math.abs(amt);
  return "#" + [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(v + (to - v) * k).toString(16).padStart(2, "0");
  }).join("");
};

export const svg = (w, h, label, body, style = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>${style && `\n<style>${style}</style>`}
${body}
</svg>
`;

// ── Lettering: every filled cell is one stud brick seen from above ───────────
const FONT = {
  b: ["#....", "#....", "####.", "#...#", "#...#", "#...#", "####."],
  c: [".....", ".....", ".####", "#....", "#....", "#....", ".####"],
  e: [".....", ".....", ".###.", "#...#", "#####", "#....", ".####"],
  f: ["..##", ".#..", "####", ".#..", ".#..", ".#..", ".#.."],
  g: [".....", ".....", ".####", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  i: ["#", ".", "#", "#", "#", "#", "#"],
  k: ["#...", "#...", "#..#", "#.#.", "##..", "#.#.", "#..#"],
  l: ["#.", "#.", "#.", "#.", "#.", "#.", "##"],
  m: [".......", ".......", "######.", "#..#..#", "#..#..#", "#..#..#", "#..#..#"],
  n: [".....", ".....", "####.", "#...#", "#...#", "#...#", "#...#"],
  o: [".....", ".....", ".###.", "#...#", "#...#", "#...#", ".###."],
  r: ["....", "....", "#.##", "##..", "#...", "#...", "#..."],
  x: [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  y: [".....", ".....", "#...#", "#...#", "#...#", "#...#", ".####", "....#", ".###."],
  z: [".....", ".....", "#####", "...#.", "..#..", ".#...", "#####"],
};

export const brick = (x, y, s, color) =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(s)}" height="${r(s)}" rx="${r(s * 0.14)}" fill="${color}"/>` +
  `<circle cx="${r(x + s / 2)}" cy="${r(y + s * 0.56)}" r="${r(s * 0.29)}" fill="${shade(color, -0.2)}"/>` +
  `<circle cx="${r(x + s / 2)}" cy="${r(y + s * 0.47)}" r="${r(s * 0.29)}" fill="${shade(color, 0.25)}"/>`;

export const wordWidth = (word) => [...word].reduce((n, ch) => n + FONT[ch][0].length + 1, -1);

export function word(text, x, y, s, color) {
  const side = [], top = [], d = s * 0.42;
  let col = 0;
  for (const ch of text) {
    FONT[ch].forEach((row, j) => [...row].forEach((on, i) => {
      if (on !== "#") return;
      const px = x + (col + i) * s, py = y + j * s;
      side.push(`<rect x="${r(px)}" y="${r(py + d)}" width="${r(s)}" height="${r(s)}" rx="${r(s * 0.14)}"/>`);
      // three close tones, picked by position so the picture is the same every time
      top.push(brick(px, py, s, shade(color, [0, 0.07, -0.06][((col + i) * 7 + j * 5) % 3])));
    }));
    col += FONT[ch][0].length + 1;
  }
  return `<g fill="${shade(color, -0.42)}">${side.join("")}</g>${top.join("")}`;
}

// ── Isometric voxels ─────────────────────────────────────────────────────────
const K = Math.cos(Math.PI / 6);

export class Voxels {
  constructor() { this.m = new Map(); }
  // keep(i,j,k) can carve the box; i, j, k count from its own corner
  box(x, y, z, w, d, h, color, keep = () => true) {
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (let k = 0; k < h; k++)
      if (keep(i, j, k)) this.m.set([x + i, y + j, z + k].join(), { x: x + i, y: y + j, z: z + k, color });
    return this;
  }
  // box with its vertical edges and its top and bottom rims cut, so it reads as a soft blob
  blob(x, y, z, w, d, h, color) {
    return this.box(x, y, z, w, d, h, color, (i, j, k) =>
      (i === 0 || i === w - 1) + (j === 0 || j === d - 1) + (k === 0 || k === h - 1) < 2);
  }
  has(x, y, z) { return this.m.has([x, y, z].join()); }
  // (cx, cy) is where the ground point (0,0,0) lands
  draw(cx, cy, u, studs = true) {
    const P = (x, y, z) => `${r(cx + (x - y) * K * u)},${r(cy + (x + y) * 0.5 * u - z * u)}`;
    const face = (pts, f) => `<path d="M${pts.join("L")}Z" fill="${f}" stroke="${f}" stroke-width=".8" stroke-linejoin="round"/>`;
    return [...this.m.values()].sort((a, b) => a.x + a.y + a.z - (b.x + b.y + b.z)).map(({ x, y, z, color }) => {
      let s = "";
      if (!this.has(x, y + 1, z)) s += face([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], color);
      if (!this.has(x + 1, y, z)) s += face([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], shade(color, -0.2));
      if (!this.has(x, y, z + 1)) {
        s += face([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], shade(color, 0.28));
        if (studs) {
          const [sx, sy] = P(x + 0.5, y + 0.5, z + 1).split(",").map(Number);
          const e = (dy, f) => `<ellipse cx="${r(sx)}" cy="${r(sy - dy)}" rx="${r(u * 0.34)}" ry="${r(u * 0.2)}" fill="${f}"/>`;
          s += e(0, shade(color, -0.08)) + e(u * 0.14, shade(color, 0.42));
        }
      }
      return s;
    }).join("");
  }
}

// Draws on the front-left side of a model: 1 unit = 1 voxel, origin at voxel corner (x, z) of the plane y.
export const onFront = (cx, cy, u, x, y, z, body) =>
  `<g transform="matrix(${r(K * u * 10) / 10} ${r(u * 5) / 10} 0 ${u} ${r(cx + (x - y) * K * u)} ${r(cy + (x + y) * 0.5 * u - z * u)})">${body}</g>`;

// Big shiny eyes, blush, tiny smile. Centered on 0,0; gap is half the distance between the eyes.
export const smile = (gap = 1.15, eye = "#1d1b2e", mouth = true) => {
  const one = (x) => `<g class="eye"><ellipse cx="${x}" cy="0" rx=".42" ry=".62" fill="${eye}"/><circle cx="${x + 0.13}" cy="-.24" r=".18" fill="#fff"/><circle cx="${x - 0.14}" cy=".26" r=".09" fill="#fff"/></g>`;
  const pink = (x) => `<ellipse cx="${x}" cy=".72" rx=".42" ry=".2" fill="${C.blush}" opacity=".8"/>`;
  return one(-gap) + one(gap) + pink(-gap - 0.55) + pink(gap + 0.55) +
    (mouth ? `<path d="M-.32 .5Q0 .95 .32 .5" fill="none" stroke="${eye}" stroke-width=".16" stroke-linecap="round"/>` : "");
};
