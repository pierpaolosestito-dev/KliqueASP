/**
 * Case study 3 — Davis Southern Women (18 women, 14 events, 89 attendances):
 * a typed bipartite KG. Typed motifs, contextual cliques (women sharing events),
 * typed paths, and the structural battery on the bipartite graph.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildTypedMotifProgram, buildTypedMotifCountProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { buildTypedPathProgram, buildPathEdgeFacts } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { countMotifMatches, maximumCliques, typedSimplePathCount, mulberry32, setKey } from "../lib/references.mjs";
import { atoms, shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts, sample } from "../lib/common.mjs";
import { kcoreChecks, componentChecks, separatorChecks, dominatingChecks, kplexChecks } from "../lib/battery.mjs";

const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
const raw = JSON.parse(readFileSync(path.join(base, "davis-southern-women.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(base, "davis-southern-women.config.json"), "utf8"));
const graph = normalizeGraphData(raw, config);
const bundle = facts(graph);
const rec = new Recorder("davis");
const rng = mulberry32(1941);
const typeOf = new Map(graph.nodes.map((n) => [n.id, n.analysis?.type]));
const women = graph.nodes.filter((n) => typeOf.get(n.id) === "woman").map((n) => n.id);
const records = graph.links.map((l) => ({ source: l.source, target: l.target, type: l.analysis?.type }));
const refNodes = graph.nodes.map((n) => ({ id: n.id, type: typeOf.get(n.id) }));

// typed motif: two women attending the same event (symmetric roles)
const template = config.graphAnalysis.motifs[0];
const refCount = countMotifMatches(template, refNodes, records, "undirected");
await rec.run({
  analysis: "typed-motif", variant: "enumeration", params: template.id,
  program: `${bundle.facts}\n${buildTypedMotifProgram(template, "undirected", "", false, false, bundle.temporalEncoding).program}\n`,
  check: (run) => ({ asp: `${run.witnesses.length} matches`, method: "backtracking typed matcher", reference: `${refCount}`, agree: run.complete && run.witnesses.length === refCount })
});
await rec.run({
  analysis: "typed-motif", variant: "#count aggregate", params: template.id,
  program: `${bundle.facts}\n${buildTypedMotifCountProgram(template, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
  check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking typed matcher", reference: `${refCount}`, agree: c === refCount, note: `choices=${run.choices}` }; }
});
// symmetry breaking ablation: without symmetricRoles each unordered pair is counted twice
const asym = { ...template, id: "shared-event-no-symmetry", symmetricRoles: [] };
const refAsym = countMotifMatches(asym, refNodes, records, "undirected");
await rec.run({
  analysis: "typed-motif", variant: "#count without symmetry breaking", params: asym.id,
  program: `${bundle.facts}\n${buildTypedMotifCountProgram(asym, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
  check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking typed matcher", reference: `${refAsym} (= 2 x ${refCount})`, agree: c === refAsym && c === 2 * refCount }; }
});
// three women at one event (larger template)
const triple = {
  id: "three-women-one-event",
  roles: { a: { nodeTypes: ["woman"] }, b: { nodeTypes: ["woman"] }, c: { nodeTypes: ["woman"] }, e: { nodeTypes: ["event"] } },
  edges: [{ sourceRole: "a", targetRole: "e", edgeType: "attendance" }, { sourceRole: "b", targetRole: "e", edgeType: "attendance" }, { sourceRole: "c", targetRole: "e", edgeType: "attendance" }],
  symmetricRoles: [["a", "b", "c"]]
};
const refTriple = countMotifMatches(triple, refNodes, records, "undirected");
await rec.run({
  analysis: "typed-motif", variant: "#count aggregate", params: triple.id,
  program: `${bundle.facts}\n${buildTypedMotifCountProgram(triple, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
  check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking typed matcher", reference: `${refTriple}`, agree: c === refTriple }; }
});

// contextual clique: women pairwise sharing at least one event
const placesOf = new Map(women.map((w) => [w, new Set()]));
for (const r of records) {
  if (placesOf.has(r.source) && typeOf.get(r.target) === "event") placesOf.get(r.source).add(r.target);
  if (placesOf.has(r.target) && typeOf.get(r.source) === "event") placesOf.get(r.target).add(r.source);
}
const co = new Map(women.map((w) => [w, new Set()]));
for (const a of women) for (const b of women) if (a !== b && [...placesOf.get(a)].some((e) => placesOf.get(b).has(e))) co.get(a).add(b);
const ref = maximumCliques(co, women);
const task = { focusNodeTypes: ["woman"], contextNodeTypes: ["event"], edgeTypes: ["attendance"], minimumSize: 3 };
await rec.run({
  analysis: "contextual-clique", variant: "optN", params: "woman/event/attendance", timeoutMs: 300_000,
  program: `${bundle.facts}\n${buildContextualCliqueProgram(task, "undirected")}\n`, options: ["--opt-mode=optN"],
  check: (run) => {
    const sets = run.optimalWitnesses.map((w) => atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]));
    const distinct = new Set(sets.map(setKey)).size;
    const size = Math.max(0, ...sets.map((s) => s.length));
    return { asp: `size ${size}, ${distinct} optima`, method: "one-mode projection + Bron–Kerbosch", reference: `size ${ref.size}, ${ref.cliques.length} optima`, agree: run.optimumProven && run.complete && size === ref.size && distinct === ref.cliques.length };
  }
});

// typed paths woman -attendance- event -attendance- woman (-attendance- event -attendance- woman)
const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
for (const seq of [["attendance", "attendance"], ["attendance", "attendance", "attendance", "attendance"]]) {
  for (let i = 0; i < 6; i += 1) {
    const [s, t] = sample(women, 2, rng);
    const refPaths = typedSimplePathCount(records, s, t, seq, "undirected");
    await rec.run({
      analysis: "typed-path", variant: `enumerate all (length ${seq.length})`, params: `${s} -> ${t}`, timeoutMs: 120_000,
      program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathProgram({ startNode: bundle.indexByNodeId.get(s), goalNode: bundle.indexByNodeId.get(t), edgeTypeSequence: seq, direction: "undirected" })}\n`,
      check: (run) => {
        const distinct = new Set(run.witnesses.map((w) => atoms(w, "typed_path_node").sort((a, b) => a[0] - b[0]).map(([, v]) => v).join("-"))).size;
        return { asp: `${distinct} typed simple paths (${run.status})`, method: "DFS over typed simple paths", reference: `${refPaths}`, agree: run.complete && distinct === refPaths };
      }
    });
  }
}

// structural battery on the bipartite graph
await componentChecks(rec, graph, bundle);
await kcoreChecks(rec, graph, bundle);
await kplexChecks(rec, graph, bundle, { ss: [1, 2, 3] });
await dominatingChecks(rec, graph, bundle);
await separatorChecks(rec, graph, bundle, rng, { count: 6 });

rec.save(path.join(RESULTS, "case-studies/davis"));
await shutdownSolver();
