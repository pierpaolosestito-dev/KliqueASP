# Journal version (JLC submission draft)

`main.tex` builds the paper. Each section is in its own file under `sections/`.

## Before compiling

* Copy `sample-ceur.bib` from the CILC paper sources into this folder. `main.tex` uses
  `\bibliography{sample-ceur,references}`. The CILC keys (e.g. `hogan2021knowledge`,
  `DBLP:journals/tplp/AlvianoRF25`) are defined there. The new keys are in `references.bib`.
  Check them against the publishers' records before submission.
* The class is plain `article`. For submission, switch to the OUP template of the
  *Journal of Logic and Computation*. The theorem environments, `\pred`, `\facts`, `\AS`, `\KG`
  and `\figplaceholder` macros, and the `asp`/`json` listings are defined in the preamble
  and carry over.
* `\pred{...}` prints ASP predicates verbatim through `\detokenize`. Do not put `#` or `%`
  inside it; use `\texttt{\#project}`.

## Figures

The `\figplaceholder{height}{description}` boxes stand in for figures that are not yet
produced. Each one already has its final caption, label and reference in the text. The
description inside the box says what the figure must show.

| label | section | content |
|---|---|---|
| `fig:running` | 3 | running example (TikZ, done) |
| `fig:temporal` | 5.3 | `coValid` vs `orderedByStart` timelines (diagram) |
| `fig:witness` | 6 | screenshots: 2-plex missing ties, k-core peeling rounds |
| `fig:worlds` | 7 | screenshot: provenance scenarios, brave/cautious colouring |
| `fig:ui` | 8 | screenshot: full interface |
| `fig:pipeline` | 8 | block diagram of the solving pipeline |
| `fig:psychology` | 9.1 | use case 1: cliques, why-not, s-plex, contextual clique, bridge/separator/core |
| `fig:invs` | 9.2 | use case 2: contact timeline, no-route, chosen hypothetical contact |
| `fig:synthetic` | 9.3 | use case 3: integrity + repair, teams, pair probes, constraint diagnosis |
| `fig:rq5-*` | 10 | plots from `evaluator_rq5/results/*.csv` |

## Running example

`running-example/` contains the KG of Figure 1 (`data.json`, `config.json`).
`examples.mjs` recomputes every Example of the paper with native clingo. Its output is
in `examples.out.txt`. Run it from the repository root:

```sh
node --experimental-strip-types journal/running-example/examples.mjs
```

## Numbers

* Section 9 (use cases) comes from `evaluation/results/use-cases/steps.csv`, produced by
  `node --experimental-strip-types evaluation/use-cases/run-use-cases.mjs`.
* Section 10 (RQ1–RQ4) comes from `evaluation/results/`; see `evaluation/README.md`.
* RQ5 comes from `evaluator_rq5/results/`; see `evaluator_rq5/README.md`.
