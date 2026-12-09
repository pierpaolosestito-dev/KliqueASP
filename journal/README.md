# Journal version (JLC submission draft)

`main.tex` builds the paper. Each section is in its own file under `sections/`.

## Before compiling

* `main.tex` uses `\bibliography{sample-ceur,references}`. The CILC keys (e.g.
  `hogan2021knowledge`, `DBLP:journals/tplp/AlvianoRF25`) are in `sample-ceur.bib`; the keys
  of the journal version are in `references.bib`, including the related-work entries, whose
  metadata were checked against Crossref and the publishers' records (DOIs included).
* `python tools/check-bib.py` (from this folder) checks that every `\cite` key is defined
  exactly once across the two files.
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
| `fig:running-system` | 3 | screenshot of the running example in the system; 2D exports `running-graph`, `running-max-clique` (done) |
| `fig:temporal` | 5.3 | `coValid` vs `orderedByStart` timelines (diagram) |
| `fig:witness` | 6 | screenshots: 2-plex missing ties and completion, k-core why-not; 2D exports `witness-missing-ties`, `witness-counterfactual` (done) |
| `fig:worlds` | 7 | screenshot: provenance-scenario panel; 2D exports `worlds-survey`, `worlds-registry` (done) |
| `fig:ui` | 8 | screenshot: full interface |
| `fig:pipeline` | 8 | block diagram of the solving pipeline |
| `fig:psychology` | 9.1 | use case 1: cliques, why-not, s-plex, contextual clique, bridge/separator/core |
| `fig:invs` | 9.2 | use case 2: contact timeline, no-route, chosen hypothetical contact |
| `fig:synthetic` | 9.3 | use case 3: integrity + repair, teams, pair probes, constraint diagnosis |
| `fig:rq5-input` | 10 | program size vs KG size per task, 1 MB line (`evaluator_rq5/results/frontier_matrix.csv`) |

The 2D drawings in `figures/` (`.svg` and `.pdf`) are produced by the system's Export 2D
engine on the running example, with results computed by native clingo. To regenerate them
(needs `python -m clingo` and Chrome or Edge; set `CHROME_PATH` if needed), run from the
repository root:

```sh
node --experimental-strip-types journal/figures/render-2d.mjs
```

The link to the running example in the deployed system is the macro `\runningexampleurl` in
`main.tex` (a red placeholder for now). The page to link is
`<deployment>/Sandbox/?start=example&example=running-example`.

## Running example

The KG of Figure 1 is distributed with the system: the Sandbox example "Running example",
`src/lib/kliqueasp/data/examples/running-example.json` and `running-example.config.json`
(Examples `ex:running-data` and `ex:running-config` of the paper).
`running-example/examples.mjs` recomputes every Example of the paper from those files with
native clingo. Its output is in `examples.out.txt`. Run it from the repository root:

```sh
node --experimental-strip-types journal/running-example/examples.mjs
```

## Numbers

* Section 9 (use cases) comes from `evaluation/results/use-cases/steps.csv`, produced by
  `node --experimental-strip-types evaluation/use-cases/run-use-cases.mjs`.
* Section 10 (RQ1–RQ4) comes from `evaluation/results/`; see `evaluation/README.md`.
* RQ5 comes from `evaluator_rq5/results/`; see `evaluator_rq5/README.md`.
