// Draws assets/activity.svg: the contribution graph as a stud baseplate, plus recent commits. The look is in DESIGN.md.
// Runs in GitHub Actions every day (see .github/workflows/activity.yml). Needs GITHUB_TOKEN. Node 20+, no packages.
// Local test without network: node scripts/activity.mjs --data sample.json
import { readFileSync, writeFileSync } from "node:fs";
import { C, SANS, brick, esc, shade, svg } from "./studs.mjs";

const USER = process.env.PROFILE_USER || "zielonyxiom";
// PROFILE_TOKEN (a personal token, read:user) also counts private contributions; GITHUB_TOKEN sees public ones only.
const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN;
const OUT = new URL("../assets/activity.svg", import.meta.url);

const LEVELS = [null, "#93d8a4", "#5fc97a", "#35a855", "#1f7d3c"];
const LEVEL_OF = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

const api = async (path, body) => {
  const res = await fetch(`https://api.github.com${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `bearer ${TOKEN}`, "user-agent": "profile-activity", accept: "application/vnd.github+json" },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res.json();
};

async function load() {
  const i = process.argv.indexOf("--data");
  if (i > 0) return JSON.parse(readFileSync(process.argv[i + 1], "utf8"));

  const q = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  const g = await api("/graphql", { query: q, variables: { login: USER } });
  const cal = g.data.user.contributionsCollection.contributionCalendar;

  const repos = await api(`/users/${USER}/repos?type=owner&sort=pushed&per_page=30`);
  const commits = [];
  for (const r of repos.filter((r) => !r.fork).slice(0, 10)) {
    const list = await api(`/repos/${r.full_name}/commits?author=${USER}&per_page=6`).catch(() => []);
    for (const c of list.filter((c) => !c.commit.message.startsWith("Merge ")))
      commits.push({ repo: r.name, date: c.commit.author.date, message: c.commit.message.split("\n")[0] });
  }
  commits.sort((a, b) => b.date.localeCompare(a.date));
  return {
    total: cal.totalContributions,
    weeks: cal.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: LEVEL_OF[d.contributionLevel] ?? 0 }))),
    commits: commits.slice(0, 6),
  };
}

const txt = (x, y, s, size = 26, weight = 400, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}"${extra}>${esc(s)}</text>`;
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const day = (iso) => new Date(iso.slice(0, 10) + "T00:00:00Z").toLocaleString("en", { month: "short", day: "numeric", timeZone: "UTC" });

function stats(weeks) {
  const days = weeks.flat();
  let best = 0, run = 0;
  for (const d of days) { run = d.count ? run + 1 : 0; best = Math.max(best, run); }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count) current++;
    else if (i < days.length - 1) break; // today may still be empty
  }
  const top = days.reduce((a, d) => (d.count > a.count ? d : a), { count: 0, date: "-" });
  const active = days.filter((d) => d.count).length;
  return { best, current, top, active };
}

function render({ total, weeks, commits }) {
  const s = stats(weeks);
  const title = `${plural(total, "contribution")} in the last year`;
  const X = 48, cell = 1184 / weeks.length, size = cell - 2;
  const out = [txt(X, 84, title, 44, 700)];
  out.push(txt(X, 126, `${plural(s.active, "active day")}, longest streak ${plural(s.best, "day")}` + (s.current ? `, current streak ${plural(s.current, "day")}` : "")));

  let y = 184, lastMonth = "", lastIdx = -9;
  weeks.forEach((w, i) => {
    const m = new Date(w[w.length - 1].date + "T00:00:00Z").toLocaleString("en", { month: "short", timeZone: "UTC" });
    if (m !== lastMonth && i - lastIdx >= 3 && i < weeks.length - 2) { out.push(txt(+(X + i * cell).toFixed(1), y, m, 22)); lastIdx = i; }
    lastMonth = m;
  });
  y += 14;
  const firstDay = new Date(weeks[0][0].date + "T00:00:00Z").getUTCDay();
  weeks.forEach((w, i) => w.forEach((d, k) =>
    out.push(brick(X + i * cell, y + (i === 0 ? k + firstDay : k) * cell, size, LEVELS[d.level] ?? shade(C.mint, 0.45)))));
  y += 7 * cell + 56;

  const recent = commits.slice(0, 4);
  if (recent.length) out.push(txt(X, y, "Latest commits", 28, 700));
  for (const c of recent) {
    y += 42;
    out.push(txt(X, y, day(c.date)), txt(X + 110, y, clip(c.repo, 18), 26, 700), txt(X + 370, y, clip(c.message, 58)));
  }
  const h = Math.ceil(y + 48);
  return svg(1280, h, title, `<rect width="1280" height="${h}" rx="40" fill="${C.mint}"/>\n<g font-family="${SANS}" fill="${C.ink}">\n${out.join("\n")}\n</g>`);
}

writeFileSync(OUT, render(await load()));
console.log("wrote assets/activity.svg");
