// Draws assets/activity.svg: the contribution graph and recent commits as a green-on-black command prompt.
// Runs in GitHub Actions every day (see .github/workflows/activity.yml). Needs GITHUB_TOKEN. Node 20+, no packages.
// Local test without network: node scripts/activity.mjs --data sample.json
import { readFileSync, writeFileSync } from "node:fs";

const USER = process.env.PROFILE_USER || "zielonyxiom";
// PROFILE_TOKEN (a personal token, read:user) also counts private contributions; GITHUB_TOKEN sees public ones only.
const TOKEN = process.env.PROFILE_TOKEN || process.env.GITHUB_TOKEN;
const OUT = new URL("../assets/activity.svg", import.meta.url);

const FONT = process.env.PREVIEW_MONO || `Consolas, 'Lucida Console', 'Courier New', monospace`;
const BG = "#000000", FG = "#33ff33", DIM = "#1a9c1a", OFF = "#0b3d0b";
const LEVELS = ["·", "░", "▒", "▓", "█"];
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
  for (const r of repos.slice(0, 10)) {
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

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const txt = (x, y, s, fill = FG, size = 16) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" xml:space="preserve">${esc(s)}</text>`;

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
  const out = [];
  const X = 28, LH = 22;
  let y = 34;
  out.push(txt(X, y, `C:\\Users\\${USER}> contributions --last-year`)); y += LH;
  out.push(txt(X, y, `${total} contributions in the last year`)); y += LH * 1.6;

  // graph: one character per day, 53 columns x 7 rows
  const gx = X + 48, px = 14.5, py = 17;
  let lastMonth = "", lastIdx = -9;
  weeks.forEach((w, i) => {
    const m = new Date(w[w.length - 1].date + "T00:00:00Z").toLocaleString("en", { month: "short", timeZone: "UTC" });
    if (m !== lastMonth) { if (i - lastIdx >= 3 && i < weeks.length - 2) { out.push(txt(gx + i * px, y, m, DIM, 13)); lastIdx = i; } lastMonth = m; }
  });
  y += 8;
  ["", "Mon", "", "Wed", "", "Fri", ""].forEach((d, r) => d && out.push(txt(X, y + (r + 1) * py, d, DIM, 13)));
  const firstDay = new Date(weeks[0][0].date + "T00:00:00Z").getUTCDay();
  weeks.forEach((w, i) =>
    w.forEach((d, k) => {
      const row = i === 0 ? k + firstDay : k;
      out.push(txt(gx + i * px, y + (row + 1) * py, LEVELS[d.level], d.level ? FG : OFF, 14));
    }));
  y += 8 * py + 6;
  out.push(txt(gx, y, "less", DIM, 13));
  LEVELS.forEach((c, i) => out.push(txt(gx + 40 + i * px, y, c, i ? FG : OFF, 14)));
  out.push(txt(gx + 48 + LEVELS.length * px, y, "more", DIM, 13));

  // summary box, right of the graph
  const box = [
    "+------------------------------+",
    "|            summary           |",
    "+------------------------------+",
    `| active days    ${String(s.active).padEnd(14)}|`,
    `| longest streak ${(s.best + " days").padEnd(14)}|`,
    `| current streak ${(s.current + " days").padEnd(14)}|`,
    `| busiest day    ${s.top.date.padEnd(14)}|`,
    "+------------------------------+",
  ];
  box.forEach((l, i) => out.push(txt(900, 34 + LH * 2.2 + i * LH, l)));

  // recent commits
  y += LH * 1.8;
  out.push(txt(X, y, `C:\\Users\\${USER}> git log --all-repos --oneline -${commits.length}`)); y += LH;
  for (const c of commits) {
    const msg = c.message.length > 70 ? c.message.slice(0, 67) + "..." : c.message;
    out.push(`<text x="${X}" y="${y}" font-size="16" xml:space="preserve"><tspan fill="${DIM}">${esc(c.date.slice(0, 10))}  ${esc(c.repo.padEnd(19))}</tspan><tspan fill="${FG}">${esc(msg)}</tspan></text>`);
    y += LH;
  }
  y += LH * 0.4;
  out.push(txt(X, y, `C:\\Users\\${USER}> █`));
  const h = Math.ceil(y + 18);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="${h}" viewBox="0 0 1280 ${h}" role="img" aria-label="${total} contributions in the last year">
<title>${total} contributions in the last year</title>
<rect width="1280" height="${h}" fill="${BG}"/>
<g font-family="${FONT}">
${out.join("\n")}
</g>
</svg>
`;
}

writeFileSync(OUT, render(await load()));
console.log("wrote assets/activity.svg");
