// Pulls the numbers for the activity card from GitHub with the signed-in gh CLI
// and writes stats-data.js (window.STATS) for stats.html. It keeps only daily
// contribution counts and language totals: no repository names.
//
//   node stats-data.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const gql = (query, vars = {}) => {
  const args = ["api", "graphql", "-f", `query=${query}`];
  for (const [k, v] of Object.entries(vars)) args.push("-F", `${k}=${v}`);
  return JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 << 20 })).data;
};

const { viewer } = gql("query { viewer { login createdAt contributionsCollection { contributionYears } } }");

// Every day since the account opened, a year at a time (the API's limit).
const days = new Map();
for (const year of viewer.contributionsCollection.contributionYears) {
  const from = `${year}-01-01T00:00:00Z`, to = `${year}-12-31T23:59:59Z`;
  const data = gql(`query($from: DateTime!, $to: DateTime!) { viewer { contributionsCollection(from: $from, to: $to) {
    contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`, { from, to });
  for (const w of data.viewer.contributionsCollection.contributionCalendar.weeks)
    for (const d of w.contributionDays) days.set(d.date, d.contributionCount);
}
const today = new Date().toLocaleDateString("en-CA");   // local YYYY-MM-DD
const all = [...days.entries()].filter(([d]) => d <= today).sort(([a], [b]) => a.localeCompare(b));
const total = all.reduce((s, [, c]) => s + c, 0);

// Streaks. Today with nothing yet doesn't break the current streak.
let longest = { n: 0 }, run = { n: 0 };
for (const [date, c] of all) {
  if (c > 0) { run = run.n ? { ...run, n: run.n + 1, end: date } : { n: 1, start: date, end: date }; if (run.n > longest.n) longest = { ...run }; }
  else run = { n: 0 };
}
let current = { n: 0 };
for (let i = all.length - 1; i >= 0; i--) {
  const [date, c] = all[i];
  if (c > 0) current = { n: current.n + 1, start: date, end: current.end ?? date };
  else if (i === all.length - 1) continue;
  else break;
}

// This year so far, in Sunday-to-Saturday weeks, for the graph. Days before
// January 1 in the first week are null, and so are days after today.
const end = new Date(`${today}T00:00:00Z`);
const jan1 = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));
const start = new Date(jan1);
start.setUTCDate(start.getUTCDate() - jan1.getUTCDay());
const weeks = [];
for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
  const key = d.toISOString().slice(0, 10);
  if (d.getUTCDay() === 0) weeks.push([]);
  weeks[weeks.length - 1].push(d < jan1 ? null : days.get(key) ?? 0);
}
const year = weeks.flat().reduce((s, c) => s + (c ?? 0), 0);
// Month labels: the week each month starts in.
const months = [];
for (let m = 0; m <= end.getUTCMonth(); m++) {
  const first = new Date(Date.UTC(end.getUTCFullYear(), m, 1));
  months.push({ label: first.toLocaleString("en-US", { month: "short", timeZone: "UTC" }), week: Math.floor((first - start) / (7 * 864e5)) });
}
const best = all.reduce((b, [date, c]) => (c > b.c ? { date, c } : b), { c: 0 });

// Languages across the repositories you own (sizes only).
const langs = new Map();
let after = null;
do {
  const data = gql(`query($after: String) { viewer { repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false) {
    pageInfo { hasNextPage endCursor } nodes { languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } } } } } }`,
    after ? { after } : {});
  const repos = data.viewer.repositories;
  for (const r of repos.nodes) for (const e of r.languages.edges) {
    const l = langs.get(e.node.name) ?? { name: e.node.name, color: e.node.color, size: 0 };
    l.size += e.size; langs.set(e.node.name, l);
  }
  after = repos.pageInfo.hasNextPage ? repos.pageInfo.endCursor : null;
} while (after);
const langTotal = [...langs.values()].reduce((s, l) => s + l.size, 0);
const languages = [...langs.values()].sort((a, b) => b.size - a.size).slice(0, 6)
  .map((l) => ({ name: l.name, color: l.color, share: l.size / langTotal }));

const stats = { login: viewer.login, since: viewer.createdAt.slice(0, 10), today, total, year, current, longest, best, weeks, months, languages };
fs.writeFileSync(path.join(here, "stats-data.js"), `// Written by stats-data.mjs on ${today}.\nwindow.STATS = ${JSON.stringify(stats)};\n`);
console.log(`total ${total}, this year ${year}, current streak ${current.n}, longest ${longest.n} (${longest.start} to ${longest.end}), best day ${best.c} on ${best.date}`);
console.log("languages: " + languages.map((l) => `${l.name} ${(l.share * 100).toFixed(1)}%`).join(", "));
