/**
 * Case study 7 — Bitcoin OTC trust network (directed, signed, timestamped):
 * the bootstrap month shipped with the app. Directed components, configured
 * signed/temporal motifs, and integrity diagnosis under fault injection.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildTypedMotifCountProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { buildStronglyConnectedComponentsProgram, buildWeaklyConnectedComponentsProgram } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { buildGraphIntegrityProgram, parseIntegrityViolations } from "../../src/lib/kliqueasp/graph/integrityTask.ts";
import { directedAdjacency, undirectedAdjacency, stronglyConnectedComponents, connectedComponents, partitionKey, countMotifMatches } from "../lib/references.mjs";
import { atoms, shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts } from "../lib/common.mjs";

const raw0 = JSON.parse(readFileSync(path.join(ROOT, "static/examples/bitcoin-otc-bootstrap.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/examples/bitcoin-otc.config.json"), "utf8"));
const active = new Set(raw0.edges.flatMap((e) => [String(e.source), String(e.target)]));
const raw = { nodes: raw0.nodes.filter((n) => active.has(String(n.id))), edges: raw0.edges };
const graph = normalizeGraphData(raw, config);
const bundle = facts(graph, undefined, { compact: true });
const rec = new Recorder("bitcoin-otc");
const ids = graph.nodes.map((n) => n.id);
rec.detail("dataset", { users_total: raw0.nodes.length, users_active: ids.length, rating_records: graph.links.length, direction: graph.direction, fact_bytes: bundle.facts.length });

// directed components
const sccRef = stronglyConnectedComponents(directedAdjacency(ids, graph.links));
const groupBy = (pairs) => { const m = new Map(); for (const [v, r] of pairs) { if (!m.has(r)) m.set(r, []); m.get(r).push(bundle.reverseIndex[Number(v)]); } return [...m.values()]; };
await rec.run({
  analysis: "components", variant: "strongly connected (mutual reach)", params: `n=${ids.length}`, timeoutMs: 300_000,
  program: `${bundle.facts}\n${buildStronglyConnectedComponentsProgram()}\n`,
  check: (run) => { const parts = groupBy(atoms(run.witnesses[0], "strong_component")); return { asp: `${parts.length} SCCs, largest ${Math.max(...parts.map((p) => p.length))}`, method: "Tarjan", reference: `${sccRef.length} SCCs, largest ${Math.max(...sccRef.map((p) => p.length))}`, agree: partitionKey(parts) === partitionKey(sccRef) }; }
});
const wccRef = connectedComponents(undirectedAdjacency(ids, graph.links));
await rec.run({
  analysis: "components", variant: "weakly connected", params: `n=${ids.length}`, timeoutMs: 300_000,
  program: `${bundle.facts}\n${buildWeaklyConnectedComponentsProgram()}\n`,
  check: (run) => { const parts = groupBy(atoms(run.witnesses[0], "weak_component")); return { asp: `${parts.length} WCCs, largest ${Math.max(...parts.map((p) => p.length))}`, method: "DFS on symmetrised graph", reference: `${wccRef.length} WCCs`, agree: partitionKey(parts) === partitionKey(wccRef) }; }
});

// configured motifs (signed, reciprocal, temporally ordered)
const nodesRef = graph.nodes.map((n) => ({ id: n.id, type: n.analysis?.type }));
const records = graph.links.map((l) => ({ source: l.source, target: l.target, type: l.analysis?.type, attributes: l.analysis?.attributes ?? {}, from: l.analysis?.validity?.from ?? null, to: l.analysis?.validity?.to ?? null }));
for (const template of config.graphAnalysis.motifs) {
  const ref = countMotifMatches(template, nodesRef, records, "directed");
  await rec.run({
    analysis: "typed-motif", variant: `#count (${template.temporal?.semantics ?? "static"})`, params: template.id, timeoutMs: 300_000,
    program: `${bundle.facts}\n${buildTypedMotifCountProgram(template, "directed", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
    check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking matcher (directed, signed, ordered)", reference: `${ref}`, agree: c === ref }; }
  });
}

// integrity: clean bootstrap, then injected faults
async function diagnose(rawData, label, expected) {
  const g = normalizeGraphData(rawData, config);
  const b = facts(g, undefined, { compact: true, includeRawTemporalValues: true });
  await rec.run({
    analysis: "integrity", variant: "diagnosis", params: label, timeoutMs: 300_000,
    program: `${b.facts}\n${buildGraphIntegrityProgram(config.graphIntegrity, g.direction)}\n`,
    check: (run) => {
      const v = parseIntegrityViolations(run.raw.Call?.[0]?.Witnesses, b.reverseSourceIndex, b.reverseEdgeIndex, b.temporalEncoding.decode);
      const subjects = new Set(v.map((x) => x.subjectId));
      const recall = expected.filter((s) => subjects.has(s)).length;
      const precision = [...subjects].filter((s) => expected.includes(s)).length;
      for (const x of v) rec.detail("integrity_violations", { scenario: label, kind: x.kind, subject: x.subjectId, attribute: x.attribute ?? "" });
      return { asp: `${v.length} violations on ${subjects.size} subjects; kinds {${[...new Set(v.map((x) => x.kind))].join(",")}}`, method: "fault injection ground truth", reference: `${expected.length} injected; recall ${recall}/${expected.length}; precision ${precision}/${subjects.size}`, agree: run.complete && recall === expected.length && precision === subjects.size };
    }
  });
}
await diagnose(raw, "bootstrap month (clean)", []);
const dirty = JSON.parse(JSON.stringify(raw));
const pick = (i) => dirty.edges[i * 97];
const injected = [];
pick(1).type = "neutral-rating"; injected.push(pick(1).id);
delete pick(2).validFrom; injected.push(pick(2).id);
delete pick(3).rating; injected.push(pick(3).id);
delete pick(4).sourceTimeSeconds; injected.push(pick(4).id);
pick(5).validTo = "not-a-time"; injected.push(pick(5).id);
dirty.nodes[7].type = "bot"; injected.push(String(dirty.nodes[7].id));
// a node of a disallowed type also breaks the endpoint domain of its incident ratings
for (const e of dirty.edges) if (String(e.source) === String(dirty.nodes[7].id) || String(e.target) === String(dirty.nodes[7].id)) injected.push(e.id);
await diagnose(dirty, "bootstrap + 6 injected faults", injected);

rec.save(path.join(RESULTS, "case-studies/bitcoin-otc"));
await shutdownSolver();
