/**
 * Runs the shipped clingo-WASM worker (the same binary the browser app uses)
 * inside a terminable worker thread, so that every query has a hard wall-clock
 * budget. Each call returns the raw clingo JSON plus normalized ASP statistics.
 */
import { Worker } from "node:worker_threads";
import { performance } from "node:perf_hooks";

const workerUrl = new URL("./solverWorker.mjs", import.meta.url);
let worker = null;
let ready = null;
let nextId = 1;

function startWorker() {
  worker = new Worker(workerUrl);
  ready = new Promise((resolve, reject) => {
    const onMessage = (message) => {
      if (message?.type === "ready") { worker.off("message", onMessage); resolve(); }
    };
    worker.on("message", onMessage);
    worker.once("error", reject);
  });
  return ready;
}

export async function shutdownSolver() {
  if (worker) await worker.terminate();
  worker = null;
}

export const MAX_PROGRAM_BYTES = 1_000_000;

/** Runs one ASP program. Always adds --stats=2 to collect grounding/search statistics. */
export async function solve(program, options = [], settings = {}) {
  const first = await solveOnce(program, options, settings);
  if (first.status !== "ERROR") return first;
  // A failed call can leave the WASM instance in a corrupted state (every later
  // call then returns unparsable output): restart the worker and retry once.
  await shutdownSolver();
  const second = await solveOnce(program, options, settings);
  if (second.status === "ERROR") await shutdownSolver();
  return { ...second, retried: true };
}

async function solveOnce(program, options = [], { modelLimit = 0, timeoutMs = 60_000 } = {}) {
  if (!worker) await startWorker();
  await ready;
  const bytes = Buffer.byteLength(program, "utf8");
  const id = nextId++;
  const startedAt = performance.now();
  const opts = [...options.filter((o) => !o.startsWith("--stats")), "--stats=2"];
  const current = worker;
  const result = await new Promise((resolve) => {
    const timer = setTimeout(async () => {
      current.off("message", onMessage);
      await current.terminate();
      if (worker === current) { worker = null; ready = null; }
      resolve({ Result: "TIMEOUT" });
    }, timeoutMs);
    const onMessage = (message) => {
      if (message?.type !== "result" || message.id !== id) return;
      clearTimeout(timer);
      current.off("message", onMessage);
      resolve(message.result);
    };
    current.on("message", onMessage);
    current.postMessage({ id, program, options: opts, modelLimit });
  });
  const wallMs = performance.now() - startedAt;
  return { raw: result, ...summarize(result), programBytes: bytes, wallMs };
}

function counter(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function summarize(result) {
  const stats = result?.Stats ?? {};
  const lp = stats.LP ?? {};
  const witnesses = (result?.Call ?? []).flatMap((call) => call?.Witnesses ?? []);
  const status = result?.Result ?? "EMPTY";
  const optimizing = Array.isArray(result?.Models?.Costs);
  const complete = (status === "SATISFIABLE" || status === "OPTIMUM FOUND") && result?.Models?.More === "no";
  const optimumProven = status === "OPTIMUM FOUND";
  let optimalWitnesses = witnesses;
  if (optimizing) {
    const best = JSON.stringify(result.Models.Costs);
    // optN reports the first optimum twice (once while optimising, once while enumerating): dedupe by atom set
    const seen = new Set();
    optimalWitnesses = witnesses.filter((w) => {
      if (JSON.stringify(w.Costs) !== best) return false;
      const key = [...(w.Value ?? [])].sort().join(" ");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  return {
    status,
    complete: status === "UNSATISFIABLE" ? true : complete,
    optimumProven,
    costs: optimizing ? result.Models.Costs : null,
    witnesses,
    optimalWitnesses,
    models: counter(result?.Models?.Number),
    optimalModels: counter(result?.Models?.Optimal),
    groundAtoms: counter(lp.Atoms),
    groundRules: counter(lp.Rules?.Original),
    groundRulesFinal: counter(lp.Rules?.Final),
    tight: lp.Tight ?? null,
    solverVariables: counter(stats.Problem?.Variables),
    constraints: counter(stats.Problem?.Constraints),
    choices: counter(stats.Core?.Choices),
    conflicts: counter(stats.Core?.Conflicts),
    restarts: counter(stats.Core?.Restarts),
    error: result?.Error ?? null
  };
}

/** Extracts atoms with a given predicate name from one witness. */
export function atoms(witness, predicate) {
  const out = [];
  const re = new RegExp(`^${predicate}\\((.*)\\)$`);
  for (const atom of witness?.Value ?? []) {
    if (typeof atom !== "string") continue;
    if (atom === predicate) { out.push([]); continue; }
    const m = re.exec(atom);
    if (m) out.push(splitArgs(m[1]));
  }
  return out;
}

export function splitArgs(text) {
  const args = [];
  let depth = 0, quoted = false, start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) { if (c === "\\") i += 1; else if (c === '"') quoted = false; continue; }
    if (c === '"') quoted = true;
    else if (c === "(") depth += 1;
    else if (c === ")") depth -= 1;
    else if (c === "," && depth === 0) { args.push(text.slice(start, i)); start = i + 1; }
  }
  args.push(text.slice(start));
  return args.map((a) => a.trim());
}

/** Common ASP metrics block written in every summary row. */
export function aspColumns(run) {
  return {
    asp_status: run.status,
    asp_complete: run.complete,
    asp_optimum_proven: run.optimumProven,
    models_found: run.models,
    optimal_models: run.optimalModels,
    ground_atoms: run.groundAtoms,
    ground_rules: run.groundRules,
    tight: run.tight,
    solver_variables: run.solverVariables,
    choices: run.choices,
    conflicts: run.conflicts,
    program_bytes: run.programBytes,
    wall_ms: Math.round(run.wallMs)
  };
}
