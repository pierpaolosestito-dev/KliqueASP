/**
 * Pairs every clingo-WASM scaling row (evaluation/results/scaling) with its
 * native-clingo twin (evaluator_rq5/results/native-t1, and the multi-threaded
 * pass if present) and writes the RQ5 tables:
 *   results/paired_runs.csv        one row per query: both statuses, verdicts, grounding, time
 *   results/frontier_matrix.csv    task x size: outcome class per backend
 *   results/grounding_identity.csv same program => same ground program? (sanity of the pairing)
 *   results/modularity_frontier.csv WASM vs native (1 and N threads) on the exact-modularity instances
 * Usage: node evaluator_rq5/compare.mjs
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeCsv } from "../evaluation/lib/csv.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const OUT = path.join(HERE, "results");

function parseCsv(file) {
  if (!existsSync(file)) return [];
  const text = readFileSync(file, "utf8");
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

const key = (r) => `${r.analysis}\u0000${r.variant}\u0000${r.params}`;
/** Outcome class of one run: what the backend could establish. */
const outcome = (r) => {
  if (!r) return "not run";
  if (r.asp_status === "INPUT_LIMIT") return "input limit";
  if (r.asp_status === "ERROR") return "error";
  // only the native backend keeps the best model of an interrupted optimisation
  if (r.asp_status === "TIMEOUT") return r.incumbent_costs ? "timeout (incumbent)" : "timeout";
  if (r.agreement === "yes") return "solved";
  if (r.agreement === "NO") return "WRONG";
  return "solved (unchecked)";
};

const wasm = parseCsv(path.join(ROOT, "evaluation/results/scaling/summary.csv"));
const passes = readdirSync(OUT, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name.startsWith("native-t"))
  .map((d) => ({ name: d.name, rows: parseCsv(path.join(OUT, d.name, "summary.csv")) })).filter((p) => p.rows.length);
const native = passes.find((p) => p.name === "native-t1")?.rows ?? [];
const nativeByKey = new Map(native.map((r) => [key(r), r]));
const extra = passes.filter((p) => p.name !== "native-t1");

// ---------------------------------------------------------------- paired rows
const paired = [];
const seen = new Set();
for (const w of wasm) {
  const n = nativeByKey.get(key(w));
  seen.add(key(w));
  const row = {
    analysis: w.analysis, variant: w.variant, params: w.params, persons: Number(w.persons),
    program_bytes: Number(w.program_bytes) || Number(n?.program_bytes) || "",
    wasm_status: w.asp_status, native_status: n?.asp_status ?? "not run",
    wasm_outcome: outcome(w), native_outcome: outcome(n),
    wasm_agreement: w.agreement, native_agreement: n?.agreement ?? "",
    wasm_result: w.asp_result, native_result: n?.asp_result ?? "", reference: n?.reference_result || w.reference_result,
    native_incumbent_costs: n?.incumbent_costs ?? "",
    wasm_ground_atoms: w.ground_atoms, native_ground_atoms: n?.ground_atoms ?? "",
    wasm_ground_rules: w.ground_rules, native_ground_rules: n?.ground_rules ?? "",
    wasm_choices: w.choices, native_choices: n?.choices ?? "", wasm_conflicts: w.conflicts, native_conflicts: n?.conflicts ?? "",
    wasm_wall_ms: w.wall_ms, native_wall_ms: n?.wall_ms ?? ""
  };
  for (const p of extra) {
    const e = p.rows.find((r) => key(r) === key(w));
    if (!e) continue;
    row[`${p.name}_status`] = e.asp_status;
    row[`${p.name}_result`] = e.asp_result;
    row[`${p.name}_agreement`] = e.agreement;
    row[`${p.name}_wall_ms`] = e.wall_ms;
    row[`${p.name}_incumbent`] = e.incumbent_costs;
  }
  paired.push(row);
}
// sizes beyond the WASM run (native only)
for (const n of native) {
  if (seen.has(key(n))) continue;
  const row = {
    analysis: n.analysis, variant: n.variant, params: n.params, persons: Number(n.persons), program_bytes: Number(n.program_bytes),
    wasm_status: "not run", native_status: n.asp_status, wasm_outcome: "not run", native_outcome: outcome(n),
    wasm_agreement: "", native_agreement: n.agreement, wasm_result: "", native_result: n.asp_result, reference: n.reference_result,
    native_incumbent_costs: n.incumbent_costs, wasm_ground_atoms: "", native_ground_atoms: n.ground_atoms, wasm_ground_rules: "", native_ground_rules: n.ground_rules,
    wasm_choices: "", native_choices: n.choices, wasm_conflicts: "", native_conflicts: n.conflicts, wasm_wall_ms: "", native_wall_ms: n.wall_ms
  };
  for (const p of extra) {
    const e = p.rows.find((r) => key(r) === key(n));
    if (!e) continue;
    row[`${p.name}_status`] = e.asp_status;
    row[`${p.name}_result`] = e.asp_result;
    row[`${p.name}_agreement`] = e.agreement;
    row[`${p.name}_wall_ms`] = e.wall_ms;
    row[`${p.name}_incumbent`] = e.incumbent_costs;
  }
  paired.push(row);
}
paired.sort((a, b) => a.analysis.localeCompare(b.analysis) || a.variant.localeCompare(b.variant) || a.persons - b.persons || a.params.localeCompare(b.params));
writeCsv(path.join(OUT, "paired_runs.csv"), paired);

// ---------------------------------------------------------------- frontier matrix (task x size)
const groups = new Map();
for (const r of paired) {
  const k = `${r.analysis} | ${r.variant}\u0000${r.persons}`;
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(r);
}
const summarise = (rows, field) => {
  const counts = new Map();
  for (const r of rows) counts.set(r[field], (counts.get(r[field]) ?? 0) + 1);
  return [...counts].map(([o, c]) => (rows.length > 1 ? `${o} x${c}` : o)).join("; ");
};
const median = (xs) => { const v = xs.map(Number).filter((x) => Number.isFinite(x) && x > 0).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : ""; };
const matrix = [...groups].map(([k, rows]) => {
  const [task, persons] = k.split("\u0000");
  const out = {
    task, persons: Number(persons), queries: rows.length,
    max_program_bytes: Math.max(...rows.map((r) => Number(r.program_bytes) || 0)),
    wasm: summarise(rows, "wasm_outcome"), native_t1: summarise(rows, "native_outcome"),
    native_disagreements: rows.filter((r) => r.native_agreement === "NO").length,
    median_ground_atoms: median(rows.map((r) => r.native_ground_atoms || r.wasm_ground_atoms)),
    median_wasm_ms: median(rows.map((r) => r.wasm_wall_ms)), median_native_ms: median(rows.map((r) => r.native_wall_ms))
  };
  for (const p of extra) {
    const vals = rows.filter((r) => r[`${p.name}_status`]);
    if (vals.length) out[p.name] = summarise(vals.map((r) => ({ o: outcome({ asp_status: r[`${p.name}_status`], asp_result: r[`${p.name}_result`], agreement: r[`${p.name}_agreement`], incumbent_costs: r[`${p.name}_incumbent`] }) })), "o");
  }
  return out;
}).sort((a, b) => a.task.localeCompare(b.task) || a.persons - b.persons);
writeCsv(path.join(OUT, "frontier_matrix.csv"), matrix);

// ---------------------------------------------------------------- grounding identity
const both = paired.filter((r) => r.wasm_ground_atoms !== "" && r.native_ground_atoms !== "" && r.wasm_ground_atoms !== undefined);
const identity = both.map((r) => ({ analysis: r.analysis, variant: r.variant, params: r.params, wasm_atoms: r.wasm_ground_atoms, native_atoms: r.native_ground_atoms, wasm_rules: r.wasm_ground_rules, native_rules: r.native_ground_rules, identical: r.wasm_ground_atoms === r.native_ground_atoms && r.wasm_ground_rules === r.native_ground_rules ? "yes" : "no" }));
writeCsv(path.join(OUT, "grounding_identity.csv"), identity);

// ---------------------------------------------------------------- modularity frontier
const modWasm = [
  ...parseCsv(path.join(ROOT, "evaluation/results/scaling/modularity-frontier/summary.csv")).map((r) => ({ ...r, instance: r.params.replace(/^slice /, "synthetic slice ") })),
  ...parseCsv(path.join(ROOT, "evaluation/results/case-studies/karate/summary.csv")).filter((r) => r.analysis === "modularity").map((r) => ({ ...r, instance: `karate; ${r.params}` })),
  ...parseCsv(path.join(ROOT, "evaluation/results/case-studies/psychology/summary.csv")).filter((r) => r.analysis === "modularity").map((r) => ({ ...r, variant: "exact (community)", instance: `psychology ${r.params.replace(/^group=Filosofia/, "group=Filosofia")}` }))
];
const modPasses = readdirSync(OUT, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name.startsWith("modularity-frontier"))
  .map((d) => ({ name: d.name, rows: parseCsv(path.join(OUT, d.name, "summary.csv")).filter((r) => r.analysis === "modularity" && r.variant.startsWith("exact")) }));
const instKey = (s) => s.replace(/;\s*$/, "").replace(/\s+/g, " ").trim();
const modRows = new Map();
for (const p of modPasses) for (const r of p.rows) {
  const k = `${instKey(r.params)}\u0000${r.variant}`;
  if (!modRows.has(k)) modRows.set(k, { instance: instKey(r.params), encoding: r.variant.replace(/^exact \(|\)$/g, "") });
  const row = modRows.get(k);
  row[`${p.name}_status`] = r.asp_status;
  row[`${p.name}_result`] = r.asp_result;
  row[`${p.name}_wall_ms`] = r.wall_ms;
  row.reference = r.reference_result;
}
for (const w of modWasm) {
  const k = `${instKey(w.instance)}\u0000${w.variant}`;
  const row = modRows.get(k) ?? (modRows.set(k, { instance: instKey(w.instance), encoding: w.variant.replace(/^exact \(|\)$/g, "") }), modRows.get(k));
  row.wasm_status = w.asp_status;
  row.wasm_result = w.asp_result;
  row.wasm_wall_ms = w.wall_ms;
}
writeCsv(path.join(OUT, "modularity_frontier.csv"), [...modRows.values()].sort((a, b) => a.instance.localeCompare(b.instance) || a.encoding.localeCompare(b.encoding)));

console.log(`paired ${paired.length} queries (${both.length} with grounding on both backends; ${identity.filter((r) => r.identical === "no").length} differ), ${matrix.length} task x size cells, ${modRows.size} modularity rows; native passes: ${passes.map((p) => p.name).join(", ")}`);
console.log(`native disagreements: ${paired.filter((r) => r.native_agreement === "NO").length}`);
