/** Merges every summary.csv under results/ into overview tables. */
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { RESULTS } from "./lib/common.mjs";
import { writeCsv } from "./lib/csv.mjs";

function parseCsv(text) {
  const rows = [];
  let field = "", row = [], quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 1; } else if (c === '"') quoted = false; else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i += 1; row.push(field); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

const summaries = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name === "summary.csv") summaries.push(p);
  }
};
walk(RESULTS);
// Verdict normalisation (same rules as lib/common.mjs, also applied to rows written by earlier harness versions):
// a run that did not finish cannot disagree; an oversized program hits the clingo-WASM input limit;
// a reference that hit its own enumeration cap is not a reference.
const normalise = (r) => {
  if (r.asp_status === "ERROR" && Number(r.program_bytes) > 1_000_000) {
    r.asp_status = "INPUT_LIMIT";
    r.note = [r.note, "program exceeds the clingo-WASM input limit"].filter(Boolean).join("; ");
  }
  if (["TIMEOUT", "ERROR", "INPUT_LIMIT"].includes(r.asp_status) && r.agreement === "NO") r.agreement = "n/a";
  if (r.reference_result === "null" && r.agreement === "NO") {
    r.agreement = "n/a";
    r.note = [r.note, "reference enumeration capped"].filter(Boolean).join("; ");
  }
  return r;
};
const rel = (file) => path.relative(RESULTS, file).replace(/\\/g, "/");
const all = summaries.flatMap((file) => parseCsv(readFileSync(file, "utf8")).map((r) => normalise({ source: rel(file), ...r })));
for (const file of summaries) writeCsv(file, all.filter((r) => r.source === rel(file)).map(({ source, ...r }) => r));
writeCsv(path.join(RESULTS, "all_runs.csv"), all);

// scaling matrix: one row per task x size
const scaling = all.filter((r) => r.case_study === "scaling");
if (scaling.length) {
  const groups = new Map();
  for (const r of scaling) {
    const key = `${r.analysis} | ${r.variant}\u0000${r.persons}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const matrix = [...groups.entries()].map(([key, rows]) => {
    const [task, persons] = key.split("\u0000");
    const avg = (f) => { const v = rows.filter((r) => r[f] !== "" && r[f] !== undefined).map((r) => Number(r[f])).filter(Number.isFinite); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : ""; };
    const count = (st) => rows.filter((r) => r.asp_status === st).length;
    return {
      task, persons: Number(persons), runs: rows.length,
      agree: rows.filter((r) => r.agreement === "yes").length, disagree: rows.filter((r) => r.agreement === "NO").length,
      undecided: rows.filter((r) => r.agreement === "n/a").length,
      proven_or_complete: rows.filter((r) => r.asp_optimum_proven === "true" || r.asp_complete === "true").length,
      timeouts: count("TIMEOUT"), input_limit: count("INPUT_LIMIT"), errors: count("ERROR"),
      avg_ground_atoms: avg("ground_atoms"), avg_ground_rules: avg("ground_rules"), avg_choices: avg("choices"),
      avg_conflicts: avg("conflicts"), avg_program_bytes: avg("program_bytes"), avg_wall_ms: avg("wall_ms")
    };
  }).sort((a, b) => a.task.localeCompare(b.task) || a.persons - b.persons);
  writeCsv(path.join(RESULTS, "scaling", "scaling_matrix.csv"), matrix);
}

const overview = new Map();
for (const r of all) {
  const key = `${r.case_study}\u0000${r.analysis}`;
  if (!overview.has(key)) overview.set(key, { case_study: r.case_study, analysis: r.analysis, runs: 0, agree: 0, disagree: 0, undecided: 0, unchecked: 0, optimum_proven: 0, complete: 0, timeouts: 0, max_ground_atoms: 0, max_choices: 0, max_conflicts: 0 });
  const o = overview.get(key);
  o.runs += 1;
  if (r.agreement === "yes") o.agree += 1; else if (r.agreement === "NO") o.disagree += 1; else if (r.agreement === "n/a") o.undecided += 1; else o.unchecked += 1;
  if (r.asp_optimum_proven === "true") o.optimum_proven += 1;
  if (r.asp_complete === "true") o.complete += 1;
  if (r.asp_status === "TIMEOUT") o.timeouts += 1;
  for (const [f, k] of [["ground_atoms", "max_ground_atoms"], ["choices", "max_choices"], ["conflicts", "max_conflicts"]]) {
    const v = Number(r[f]);
    if (Number.isFinite(v)) o[k] = Math.max(o[k], v);
  }
}
const rows = [...overview.values()].sort((a, b) => a.case_study.localeCompare(b.case_study) || a.analysis.localeCompare(b.analysis));
writeCsv(path.join(RESULTS, "overview.csv"), rows);
const tot = rows.reduce((a, r) => ({ runs: a.runs + r.runs, agree: a.agree + r.agree, disagree: a.disagree + r.disagree, undecided: a.undecided + r.undecided }), { runs: 0, agree: 0, disagree: 0, undecided: 0 });
console.log(`${summaries.length} summary files, ${tot.runs} rows: ${tot.agree} agree, ${tot.disagree} disagree, ${tot.undecided} undecided`);
for (const r of rows.filter((x) => x.disagree > 0)) console.log(`DISAGREEMENT: ${r.case_study} / ${r.analysis}: ${r.disagree}`);
if (!existsSync(RESULTS)) process.exit(1);
