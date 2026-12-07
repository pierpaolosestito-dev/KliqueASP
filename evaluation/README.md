# KliqueASP — ASP evaluation suite

This folder evaluates the **Answer Set Programming layer** of KliqueASP on the
case studies shipped with the system, and on synthetic knowledge graphs of growing size.
Every task is solved with the system's **own ASP builders** (`src/lib/kliqueasp/graph/*.ts`)
and the same clingo 5.8 WASM build the web app uses (`static/clingo`). Each answer is
checked against an **independent reference** written outside the ASP stack: Bron–Kerbosch,
peeling, Tarjan, BFS path counting, Dinic max-flow, branch-and-bound, exhaustive subset
search, and Bell-number partition enumeration.

Time and memory are recorded but are secondary. The primary metrics are about ASP:

| column | meaning |
|---|---|
| `asp_status` | clingo result: SATISFIABLE / UNSATISFIABLE / OPTIMUM FOUND / TIMEOUT |
| `asp_complete` | the enumeration is exhaustive (`Models.More = no`) |
| `asp_optimum_proven` | optimality proven by clingo (not just the best model found) |
| `models_found`, `optimal_models` | answer sets / distinct optimal answer sets |
| `ground_atoms`, `ground_rules`, `tight` | grounding size and tightness (`--stats=2`) |
| `solver_variables`, `choices`, `conflicts` | search effort |
| `program_bytes` | size of facts + encoding (the web app accepts ≤ 1,000,000 bytes) |
| `asp_result` / `reference_result` | what ASP returned vs what the reference computed |
| `agreement` | `yes` = equal; `NO` = disagreement; `n/a` = the reference or ASP did not finish |

## Layout

```
evaluation/
  lib/solver.mjs        clingo WASM in a killable worker (timeouts), stats extraction, atom parser
  lib/references.mjs    independent reference algorithms
  lib/battery.mjs       reusable structural checks (cliques, k-core, k-plex, paths, separators,
                        dominating set, exact modularity + reformulations, pair probes)
  lib/common.mjs        Recorder (uniform CSV rows), graph projection helpers
  case-studies/*.mjs    one script per case study
  scaling/generator.mjs seeded synthetic-KG generator (same schema as the shipped synthetic graph)
  scaling/run-scaling.mjs
  results/              CSV outputs (summary.csv + detail tables per case study, scaling matrices)
```

Run any script with `node --experimental-strip-types <script>` (Node ≥ 22).

## Case studies

| script | dataset | what is evaluated |
|---|---|---|
| `psychology.mjs` | Psychology History Graph (CILC'26) | exact reproduction of the paper's clique tables (set equality with the historical CSVs) under the three clique semantics; k-plex (opt vs binary search over decision queries vs B&B), maximal k-plex with blocker certificates; k-core with peeling-round certificates; contextual (person–place–person) cliques; typed motifs (enumeration vs `#count`); components; shortest paths with minimality certificates and bounded no-route proofs; node/edge separators; clique-membership why-not; dominating sets and exact modularity on macro areas |
| `karate.mjs` | Zachary Karate Club | exact modularity vs the literature optimum (Q = 0.419790), four encodings cross-checked, threshold decision queries at Q* and Q*+1, pair co-membership probes; full structural battery |
| `davis.mjs` | Davis Southern Women | typed motifs (with and without symmetry breaking), contextual cliques, typed simple paths, structural battery on a bipartite graph |
| `gahuku-gama.mjs` | Gahuku–Gama signed network | signed triads (balance census by number of negative edges), per-layer cliques/k-plexes/components, modularity of the alliance layer |
| `sociopatterns.mjs` | SocioPatterns InVS, 100-minute window | temporal semantics ablation of one 4-chain motif (static, coValid, orderedByStart strict/non-strict, maximum span), enumeration vs count, temporal why-not near matches, temporally ordered typed paths |
| `bitcoin-otc.mjs` | Bitcoin OTC bootstrap month | SCC / weak components on a directed multigraph, signed / reciprocal / ordered motifs, integrity diagnosis under fault injection |
| `synthetic-showcase.mjs` | shipped synthetic KG (162 nodes) | integrity diagnosis (documented anomalies + injected faults, recall/precision), minimum-cost repair vs exhaustive search, motif counts, signed triads, contextual clique, min-cost counterfactual edge additions (k-plex, k-core, typed path, motif) vs exhaustive subsets, brave/cautious reasoning over provenance scenarios, constrained modularity vs brute force, weighted separators vs Dinic |

## Use cases

`use-cases/run-use-cases.mjs` runs the three end-to-end analyst workflows of the journal paper
(Psychology KG, SocioPatterns InVS, synthetic showcase). Each step is a solver call checked
against a reference, like the case studies. It writes `results/use-cases/summary.csv` and
`steps.csv` (question and answer of every step).

## Scaling

`scaling/run-scaling.mjs [cohorts...]` generates KGs of 4, 8, … 128 cohorts
(12 persons + 1 unit per cohort, 48 → 1,536 persons) and runs the same battery on each.
It writes `results/scaling/summary.csv` (every run), `scaling_matrix.csv`
(task × size, aggregated) and `graph_sizes.csv`. The generated graphs are saved next to
them. Exact modularity is measured separately on growing slices of the smallest graph
(`results/scaling/modularity-frontier/`).

## Usage notes found while building the suite

These are API preconditions. They matter when reusing the builders outside the app:

* **Clique `all` mode** returns the empty clique as one of its answer sets.
* **`optN` repeats the first optimum** (once while optimising, once while enumerating). Count
  distinct optimal answer sets, not witnesses. `lib/solver.mjs` removes the duplicates.
* **Span-bounded temporal motifs** need facts built with
  `temporalMetricUnits: [unit]`. Without them, `asp_time_metric/3` is missing and the count
  is silently 0 instead of an error. Spans must also be expressed in a unit that represents the
  data exactly (InVS timestamps are in seconds, so a span in minutes is rejected).
* **Counterfactual edge candidates** become `edge_record/1` atoms. Their `recordIndex` must
  not collide with existing record ids, or the candidate's endpoints are attached to a real record.
* **Signed triads** refuse the whole task if any pair has parallel records with conflicting
  signs, instead of dropping that pair.
* **Uniqueness violations** are reported on one representative node of the duplicated pair.
