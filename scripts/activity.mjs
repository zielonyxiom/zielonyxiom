// Draws assets/profile.svg: the fixed header (scripts/header.svg, made by generate.py) plus the contribution graph.
// Runs in GitHub Actions every day (see .github/workflows/activity.yml). Needs GITHUB_TOKEN. Node 20+, no packages.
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

const q = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date weekday contributionLevel}}}}}}`;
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
const h = Math.ceil(TOP + 78 + 7 * cell + 72);
writeFileSync(new URL("../assets/profile.svg", import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="${h}" viewBox="0 0 1280 ${h}" role="img" aria-label="${label}">
<title>${label}</title>
<rect width="1280" height="${h}" rx="20" fill="#ffffff"/>
${header}
<g font-family="'Segoe UI Variable Display', 'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif">
<text x="${X}" y="${TOP}" font-size="30" font-weight="600" fill="#171717">${count}</text>
<g font-size="24" fill="#666666">${months.join("")}</g>
</g>
${days.join("\n")}
</svg>
`);
console.log("wrote assets/profile.svg");
