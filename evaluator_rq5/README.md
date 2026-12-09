# RQ5: clingo-WASM vs native clingo

This folder holds the native baseline for RQ5 of the journal paper. It reruns the
`evaluation/` scaling battery and the exact-modularity instances with **native clingo 5.8**
(the Python package, `python -m clingo`) instead of the WASM build used by the app. The
encodings, facts, seeds, references and agreement checks are the same. Only the solver
backend changes, so any difference between the two passes comes from the deployment
(WASM input channel, linear memory, no `--time-limit`) and not from the encodings.

Requirements: Node ≥ 22, Python with `pip install clingo==5.8.0`.

## How the backend is swapped

`lib/nativeSolver.mjs` exports the same API as `evaluation/lib/solver.mjs` (`solve`,
`atoms`, `summarize`, `aspColumns`, …). `lib/hooks.mjs` is a Node module-resolution
hook, installed by `lib/register.mjs`. It redirects every import of
`evaluation/lib/solver.mjs` to the native module, so the evaluation scripts run
unchanged.

The differences from the WASM harness are:

* There is no input limit (`MAX_PROGRAM_BYTES = Infinity`). The column `within_wasm_limit`
  records whether the same program would have been accepted by the app (≤ 1,000,000 bytes).
* `--time-limit` is honoured. An interrupted optimisation is reported as `TIMEOUT` but
  keeps its best model (`incumbent_costs`). A watchdog kills clingo at `2·timeout + 30 s`,
  in case grounding does not return.
* `--parallel-mode=N` is used with `--threads=N` (`threads` column).
* Extra columns: `solve_s`, `cpu_s`, `incumbent_costs`, `threads`.

## Scripts

All scripts are run from the repository root.

```sh
# scaling battery, same sizes/seeds as evaluation/scaling (4..256 cohorts = 48..3,072 persons)
node --experimental-strip-types --import ./evaluator_rq5/lib/register.mjs \
     evaluator_rq5/run-rq5.mjs [--sizes=4,8,16,32,64,128,256] [--threads=1] [--only=all|hard] [--timeout=120]
#   -> results/native-t{threads}/summary.csv, graph_sizes.csv

# exact modularity: synthetic slices (12-48 persons), Karate, Psychology/Filosofia
node --experimental-strip-types --import ./evaluator_rq5/lib/register.mjs \
     evaluator_rq5/run-frontier.mjs [--threads=1] [--timeout=300] [--encodings=community,connected,incremental,equivalence]
#   -> results/modularity-frontier-t{threads}-{timeout}s/summary.csv

# WASM counterpart for the modularity encodings that evaluation/ does not run on WASM
# (incremental, equivalence); no register hook
node --experimental-strip-types evaluator_rq5/run-frontier-wasm.mjs      --instances=slices,filosofia --slices=1,2 --encodings=incremental,equivalence
#   -> results/modularity-frontier-wasm-300s/summary.csv

# k-core as the least model of a positive aggregate program (paper, RQ2 remark)
node --experimental-strip-types evaluator_rq5/kcore-positive.mjs
#   -> results/kcore_positive_aggregate.csv

# pair WASM and native rows and build the RQ5 tables
node evaluator_rq5/compare.mjs
#   -> results/paired_runs.csv, frontier_matrix.csv, grounding_identity.csv, modularity_frontier.csv
```

`--only=hard` restricts the battery to the tasks that time out on WASM (maximum k-plex,
minimum dominating set). It is meant for the multi-threaded pass.

## Output tables

| file | content |
|---|---|
| `paired_runs.csv` | one row per query (`analysis`, `variant`, `params`): WASM and native status, verdict, ground atoms, time |
| `frontier_matrix.csv` | task × size: outcome class per backend (solved / timeout / timeout (incumbent) / input limit / WRONG / not run) |
| `grounding_identity.csv` | for pairs solved by both backends: same ground atoms and rules (sanity check of the pairing) |
| `modularity_frontier.csv` | exact modularity per instance and encoding: WASM vs native, proven Q or incumbent Q, gap to Louvain/literature |
