// Pulls the numbers for the activity card from GitHub with the signed-in gh CLI
// and writes stats-data.js (window.STATS) for stats.html. It keeps only how many
// contributions each week had, and the best day and streak.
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

// The last 12 months, the way GitHub counts them, in Sunday-to-Saturday weeks. Every number on the card is from these.
const end = new Date(`${today}T00:00:00Z`);
const first = new Date(end);
first.setUTCFullYear(first.getUTCFullYear() - 1);
const year = all.filter(([d]) => d >= first.toISOString().slice(0, 10));
const weeks = [];
for (const [date, c] of year) {
  if (!weeks.length || new Date(`${date}T00:00:00Z`).getUTCDay() === 0) weeks.push({ from: date, n: 0 });
  weeks.at(-1).n += c;
}
const best = year.reduce((b, [date, c]) => (c > b.c ? { date, c } : b), { c: 0 });
let streak = 0, run = 0;
for (const [, c] of year) { run = c > 0 ? run + 1 : 0; streak = Math.max(streak, run); }

const stats = { login: viewer.login, today, total: year.reduce((n, [, c]) => n + c, 0), streak, best, weeks };
// Written only when a number on the card changed, so a quiet night leaves nothing to commit.
const file = path.join(here, "stats-data.js");
const shown = (s) => JSON.stringify([s.total, s.streak, s.best, s.weeks.map((w) => w.n)]);
const before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8").match(/window\.STATS = (.*);/)[1]) : null;
if (!before || shown(before) !== shown(stats)) fs.writeFileSync(file, `// Written by stats-data.mjs on ${today}.\nwindow.STATS = ${JSON.stringify(stats)};\n`);
console.log(`last 12 months: ${stats.total}, best streak ${streak}, best day ${best.c} on ${best.date}, ${weeks.length} weeks`);
