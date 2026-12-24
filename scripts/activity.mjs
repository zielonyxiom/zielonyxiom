// Draws assets/profile.svg: the fixed header (scripts/header.svg, made by generate.py), the contribution graph and the
// newest work in public projects. Also puts the current NekoKit banner into assets/nekokit.svg (scripts/card.svg).
// Runs in GitHub Actions every 6 hours (see .github/workflows/activity.yml). Needs GITHUB_TOKEN. Node 20+, no packages.
import assert from "node:assert";
import { readFileSync, writeFileSync } from "node:fs";

const USER = process.env.PROFILE_USER || "zielonyxiom";
// PROFILE_TOKEN (a personal token, read:user) also counts private contributions; GITHUB_TOKEN sees public ones only.
const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN;
const LEVEL = { NONE: "#f0f0f0", FIRST_QUARTILE: "#b4e3c0", SECOND_QUARTILE: "#6fcb88", THIRD_QUARTILE: "#2ea44f", FOURTH_QUARTILE: "#1a6b32" };
const X = 96, WIDTH = 1088, TOP = 584;

const api = async (path, body) => {
  const res = await fetch(`https://api.github.com${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `bearer ${TOKEN}`, "user-agent": "profile-activity", accept: "application/vnd.github+json" },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

// privacy:PUBLIC keeps private repos out even when PROFILE_TOKEN can see them.
const q = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date weekday contributionLevel}}}}
  repositories(first:20,privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER){nodes{name isArchived stargazerCount
  latestRelease{tagName} defaultBranchRef{target{... on Commit{history(first:50){nodes{message committedDate author{name}}}}}}}}}}`;
const { data } = await api("/graphql", { query: q, variables: { login: USER } });
const { totalContributions: total, weeks } = data.user.contributionsCollection.contributionCalendar;

const cell = WIDTH / weeks.length, size = (cell - 4).toFixed(1);
const months = [], days = [];
let last = "", lastIdx = -9;
weeks.forEach(({ contributionDays: w }, i) => {
  const x = (X + i * cell).toFixed(1);
  const m = new Date(w.at(-1).date + "T00:00:00Z").toLocaleString("en", { month: "short", timeZone: "UTC" });
  if (m !== last && i - lastIdx >= 3 && i < weeks.length - 2) { months.push(`<text x="${x}" y="${TOP + 60}">${m}</text>`); lastIdx = i; }
  last = m;
  for (const d of w)
    days.push(`<rect x="${x}" y="${(TOP + 78 + d.weekday * cell).toFixed(1)}" width="${size}" height="${size}" rx="3" fill="${LEVEL[d.contributionLevel]}"/>`);
});

const count = `${total} contribution${total === 1 ? "" : "s"} in the last year`;
const label = `zielonyxiom. Games, tools and 3D models for Roblox. Luau, Python, Blender, photo and video, AI tools and agents. ${count}.`;
const header = readFileSync(new URL("./header.svg", import.meta.url), "utf8").replace(/<\/?svg[^>]*>/g, "").trim();

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/[\x00-\x1f]/g, " ");
const fit = (s, max) => (s.length <= max ? s : s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…");
assert.equal(esc(fit("Fix <b> & more words", 14)), "Fix &#60;b&#62; &#38;…");
const day = (iso) => new Date(iso).toLocaleString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// The newest change a person made, so automatic commits never show up as work.
const projects = data.user.repositories.nodes
  .filter((r) => r.name !== USER && !r.isArchived)
  .map((r) => ({ ...r, commit: r.defaultBranchRef?.target.history.nodes.find((c) => !c.author.name?.endsWith("[bot]")) }))
  .filter((r) => r.commit)
  .sort((a, b) => b.commit.committedDate.localeCompare(a.commit.committedDate))
  .slice(0, 4);
const LIST = Math.ceil(TOP + 78 + 7 * cell + 76), ROW = 128;
const rows = projects.map((r, i) => {
  const y = LIST + 28 + i * ROW;
  const info = [r.latestRelease?.tagName, r.stargazerCount > 1 && `${r.stargazerCount} stars`, day(r.commit.committedDate)].filter(Boolean);
  return `<path d="M${X} ${y}H${X + WIDTH}" stroke="#ebebeb" stroke-width="2"/>
<text x="${X}" y="${y + 52}" font-size="32" font-weight="600" fill="#171717">${esc(r.name)}</text>
<text x="${X + WIDTH}" y="${y + 52}" font-size="26" text-anchor="end" fill="#666666">${esc(info.join(", "))}</text>
<text x="${X}" y="${y + 94}" font-size="28" fill="#4d4d4d">${esc(fit(r.commit.message.split("\n")[0], 72))}</text>`;
});
const list = rows.length ? `<text x="${X}" y="${LIST}" font-size="30" font-weight="600" fill="#171717">Latest work</text>\n${rows.join("\n")}` : "";
const h = rows.length ? LIST + 28 + rows.length * ROW + 48 : LIST - 4;
writeFileSync(new URL("../assets/profile.svg", import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="${h}" viewBox="0 0 1280 ${h}" role="img" aria-label="${label}">
<title>${label}</title>
<rect width="1280" height="${h}" rx="20" fill="#ffffff"/>
${header}
<g font-family="'Segoe UI Variable Display', 'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif">
<text x="${X}" y="${TOP}" font-size="30" font-weight="600" fill="#171717">${count}</text>
<g font-size="24" fill="#666666">${months.join("")}</g>
${list}
</g>
${days.join("\n")}
</svg>
`);
console.log("wrote assets/profile.svg");

// The banner of the NekoKit repo. If it is missing, the card keeps the last one.
const res = await fetch(`https://raw.githubusercontent.com/${USER}/NekoKit/main/brand/banner.webp`);
const banner = Buffer.from(await res.arrayBuffer());
if (res.ok && banner.toString("latin1", 8, 12) === "WEBP") {
  const card = readFileSync(new URL("./card.svg", import.meta.url), "utf8");
  writeFileSync(new URL("../assets/nekokit.svg", import.meta.url), card.replace("{banner}", banner.toString("base64")));
  console.log("wrote assets/nekokit.svg");
} else console.log(`::warning::NekoKit banner not found (${res.status}), kept the old card`);
