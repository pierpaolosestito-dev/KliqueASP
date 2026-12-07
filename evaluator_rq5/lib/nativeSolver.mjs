/**
 * Native clingo backend with the same API as evaluation/lib/solver.mjs.
 *
 * It runs the clingo 5.8.0 application shipped with the `clingo` Python
 * package (`python -m clingo`), i.e. the same solver version as the clingo-WASM
 * build used by the browser app, compiled natively. Differences that matter for
 * RQ5 and that this module makes explicit:
 *   - no input-size limit (the WASM build rejects programs above ~1.05 MB);
 *   - `--time-limit` is honoured, so an interrupted optimisation still reports
 *     its best model (the incumbent) and the solver statistics;
 *   - optional multi-threading (`-t N`, clasp's competition portfolio).
 * Programs are passed through stdin, exactly as the app hands them to clingo.
 */
import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
import { summarize, atoms, splitArgs } from "../../evaluation/lib/solver.mjs";

export { atoms, splitArgs, summarize };
/** Kept for API compatibility: the native binary has no input limit. */
export const MAX_PROGRAM_BYTES = Number.POSITIVE_INFINITY;

const settings = { python: process.env.RQ5_PYTHON ?? "python", threads: 1 };

/** Sets the number of solver threads used by every later call (1 = sequential clasp). */
export function configureNativeSolver({ threads = 1, python } = {}) {
  settings.threads = threads;
  if (python) settings.python = python;
}

export function nativeSolverSettings() {
  return { ...settings };
}

export async function shutdownSolver() {}

/**
 * Runs one program. `timeoutMs` becomes clingo's --time-limit; a watchdog kills
 * the process if grounding alone exceeds twice the budget (grounding cannot be
 * interrupted by --time-limit).
 */
export async function solve(program, options = [], { modelLimit = 0, timeoutMs = 60_000 } = {}) {
  const bytes = Buffer.byteLength(program, "utf8");
  const seconds = Math.max(1, Math.round(timeoutMs / 1000));
  const args = [
    "-m", "clingo", "--outf=2", "--stats=2", `--time-limit=${seconds}`, `--models=${modelLimit}`,
    ...(settings.threads > 1 ? [`--parallel-mode=${settings.threads}`] : []),
    ...options.filter((o) => !o.startsWith("--stats"))
  ];
  const startedAt = performance.now();
  const { stdout, stderr, killed, code } = await new Promise((resolve) => {
    const child = spawn(settings.python, args, { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    const out = [], err = [];
    let killedByWatchdog = false;
    const watchdog = setTimeout(() => { killedByWatchdog = true; child.kill("SIGKILL"); }, 2 * timeoutMs + 30_000);
    child.stdout.on("data", (d) => out.push(d));
    child.stderr.on("data", (d) => err.push(d));
    child.on("close", (exitCode) => {
      clearTimeout(watchdog);
      resolve({ stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8"), killed: killedByWatchdog, code: exitCode });
    });
    child.stdin.on("error", () => {});
    child.stdin.end(program);
  });
  const wallMs = performance.now() - startedAt;

  let raw;
  if (killed) raw = { Result: "TIMEOUT", Error: "grounding exceeded the watchdog budget" };
  else {
    try {
      raw = JSON.parse(stdout);
    } catch {
      raw = { Result: "ERROR", Error: (stderr.match(/\*\*\* ERROR[^\n]*/g) ?? [stderr.slice(-400) || `exit code ${code}`]).join(" ") };
    }
  }
  const timeLimitHit = Boolean(raw["TIME LIMIT"]) || killed;
  const incumbentCosts = timeLimitHit && Array.isArray(raw?.Models?.Costs) ? raw.Models.Costs : null;
  // an interrupted run is reported as TIMEOUT (as in the WASM harness), but keeps its models and statistics
  if (timeLimitHit) raw.Result = "TIMEOUT";
  const summary = summarize(raw);
  if (timeLimitHit) summary.complete = false;
  return {
    raw, ...summary, programBytes: bytes, wallMs, timeLimitHit, incumbentCosts,
    groundSeconds: raw?.Stats?.Time?.Ground ?? raw?.Time?.Total ?? null,
    solveSeconds: raw?.Time?.Solve ?? null,
    cpuSeconds: raw?.Time?.CPU ?? null
  };
}

/** Common ASP metrics block, extended with the native-only fields. */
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
    wall_ms: Math.round(run.wallMs),
    solve_s: run.solveSeconds ?? "",
    cpu_s: run.cpuSeconds ?? "",
    incumbent_costs: run.incumbentCosts ? run.incumbentCosts.join(" ") : "",
    threads: settings.threads
  };
}
