/**
 * Runs every example of the paper on the running example (Figure 1) with the
 * system's own builders and native clingo, and prints the decoded answer sets.
 * Usage (repository root): node --experimental-strip-types journal-2/running-example/examples.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { normalizeGraphData, buildAspFactsFromGraph, buildCliqueProgram, getCliqueModeOptions } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import {
  buildMaximumKPlexProgram, buildMaximalKPlexProgram, buildKCoreProgram, buildMinimumHopPathProgram, buildPathEdgeFacts,
  buildMinimumNodeSeparatorProgram, buildMinimumEdgeSeparatorProgram, buildMinimumEdgeSeparatorFacts, buildTypedPathProgram,
  buildModularityFacts, buildMaximumModularityProgram, buildKPlexCompletionCounterfactualProgram, buildMinimumDominatingSetProgram
} from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { buildTypedMotifCountProgram, buildTypedMotifProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { buildGraphIntegrityProgram } from "../../src/lib/kliqueasp/graph/integrityTask.ts";

// The running example is distributed with the system (Sandbox: "Running example").
const examples = new URL("../../src/lib/kliqueasp/data/examples/", import.meta.url);
const graph = normalizeGraphData(JSON.parse(readFileSync(new URL("running-example.json", examples), "utf8")), JSON.parse(readFileSync(new URL("running-example.config.json", examples), "utf8")));
const b = buildAspFactsFromGraph(graph, undefined, { includeEdgeProvenance: false });
const name = (i) => b.reverseIndex[Number(i)];
const persons = project(graph, (n) => n.analysis?.type === "person");
const pb = buildAspFactsFromGraph(persons, undefined, { includeEdgeProvenance: false });
function project(g, keep) { const nodes = g.nodes.filter(keep); const ids = new Set(nodes.map((n) => n.id)); return { ...g, nodes, links: g.links.filter((l) => ids.has(l.source) && ids.has(l.target)) }; }

function run(title, program, options = [], models = 0) {
  const r = spawnSync("python", ["-m", "clingo", "--outf=2", `--models=${models}`, ...options], { input: program, maxBuffer: 1 << 26 });
  const out = JSON.parse(r.stdout.toString());
  const ws = out.Call.flatMap((c) => c.Witnesses ?? []);
  const best = Array.isArray(out.Models?.Costs) ? JSON.stringify(out.Models.Costs) : null;
  const shown = (best ? ws.filter((w) => JSON.stringify(w.Costs) === best) : ws).map((w) => [...w.Value].sort().join(" "));
  const distinct = [...new Set(shown)];
  console.log(`\n## ${title}  [${out.Result}${best ? `, cost ${best}` : ""}, ${distinct.length} answer set(s)]`);
  for (const s of distinct.slice(0, 12)) console.log("  " + s.replace(/\b(in|removed|at|peeled_at|community)\((\d+)/g, (m, p, i) => `${p}(${name(i)}`));
  return out;
}
const F = b.facts;
run("clique maximal (all nodes)", `${F}\n${buildCliqueProgram("maximal", "")}`, getCliqueModeOptions("maximal"));
run("clique maximum (all nodes)", `${F}\n${buildCliqueProgram("maximum", "")}`, getCliqueModeOptions("maximum"));
run("clique maximal, domain group=lab", `${F}\n${buildCliqueProgram("maximal", "lab")}`, getCliqueModeOptions("maximal"));
run("clique maximal, person projection", `${pb.facts}\n${buildCliqueProgram("maximal", "")}`, getCliqueModeOptions("maximal"));
run("contextual clique person/unit/member-of, min 2", `${F}\n${buildContextualCliqueProgram({ focusNodeTypes: ["person"], contextNodeTypes: ["unit"], edgeTypes: ["member-of"], minimumSize: 2 }, "undirected")}`, ["--opt-mode=optN"]);
run("maximum 2-plex", `${F}\n${buildMaximumKPlexProgram(2)}`, ["--opt-mode=optN"]);
run("maximal 2-plexes", `${F}\n${buildMaximalKPlexProgram(2)}`);
run("2-core with peeling certificate", `${F}\n${buildKCoreProgram(2, "", true)}`, ["--opt-mode=optN"]);
const pf = buildPathEdgeFacts(graph.links, b.indexByNodeId).facts;
run("all shortest paths b -> u", `${F}\n${pf}\n${buildMinimumHopPathProgram(2, 5, 4, "", "undirected", true)}`);
run("node separator b | u", `${F}\n${buildMinimumNodeSeparatorProgram(2, 5)}`, ["--opt-mode=optN"]);
const cf = buildMinimumEdgeSeparatorFacts(graph.links, b.indexByNodeId).facts;
run("edge-record separator a | b", `${F}\n${cf}\n${buildMinimumEdgeSeparatorProgram(1, 2)}`, ["--opt-mode=optN"]);
run("dominating set", `${F}\n${buildMinimumDominatingSetProgram()}`, ["--opt-mode=optN"]);
const tp = (s, t, sem, strict) => buildTypedPathProgram({ startNode: s, goalNode: t, edgeTypeSequence: ["social-tie", "social-tie"], direction: "undirected", temporalSemantics: sem, ...(strict ? { strictTemporalOrder: true } : {}) });
run("typed path a -> c static", `${F}\n${tp(1, 3, "static")}`);
run("typed path a -> c coValid", `${F}\n${tp(1, 3, "coValid")}`);
run("typed path a -> c orderedByStart strict", `${F}\n${tp(1, 3, "orderedByStart", true)}`);
run("typed path c -> a orderedByStart strict", `${F}\n${tp(3, 1, "orderedByStart", true)}`);
const mentoring = { id: "mentoring-pair", roles: { mentor: { nodeTypes: ["person"], attributes: { careerStage: "senior" } }, mentee: { nodeTypes: ["person"], attributes: { careerStage: "early" } } }, edges: [{ sourceRole: "mentor", targetRole: "mentee", edgeType: "mentoring" }] };
const chain = (temporal) => ({ id: "chain", roles: { first: { nodeTypes: ["person"] }, middle: { nodeTypes: ["person"] }, last: { nodeTypes: ["person"] } }, edges: [{ sourceRole: "first", targetRole: "middle", edgeType: "social-tie" }, { sourceRole: "middle", targetRole: "last", edgeType: "social-tie" }], ...(temporal ? { temporal } : {}) });
const symChain = { ...chain(), id: "chain-sym", symmetricRoles: [["first", "last"]] };
run("motif count mentoring-pair", `${F}\n${buildTypedMotifCountProgram(mentoring, "undirected", "").program}`);
run("motif count chain static", `${F}\n${buildTypedMotifCountProgram(chain(), "undirected", "").program}`);
run("motif count chain static, symmetric first/last", `${F}\n${buildTypedMotifCountProgram(symChain, "undirected", "").program}`);
run("motif count chain orderedByStart strict", `${F}\n${buildTypedMotifCountProgram(chain({ semantics: "orderedByStart", strict: true }), "undirected", "", { temporalEncoding: b.temporalEncoding }).program}`);
run("motif count chain coValid", `${F}\n${buildTypedMotifCountProgram(chain({ semantics: "coValid" }), "undirected", "", { temporalEncoding: b.temporalEncoding }).program}`);
const ids = graph.nodes.map((n) => n.id);
const mf = buildModularityFacts(ids.map((id) => b.indexByNodeId.get(id)), graph.links.map((l) => ({ source: b.indexByNodeId.get(l.source), target: b.indexByNodeId.get(l.target) })));
const modOut = run("exact modularity", `${F}\n${mf.facts}\n${buildMaximumModularityProgram({})}`, ["--opt-mode=optN"]);
console.log(`  m=${mf.totalWeight}; Q* = ${-modOut.Models.Costs[0] / (4 * mf.totalWeight * mf.totalWeight)}`);
const cands = [["b", "d", 1], ["c", "d", 2]].map(([u, v, cost], i) => ({ id: `x${i}`, sourceNodeId: u, targetNodeId: v, sourceNode: b.indexByNodeId.get(u), targetNode: b.indexByNodeId.get(v), edgeType: "social-tie", cost, recordIndex: 100 + i }));
run("2-plex completion of {a,b,c,d}", `${F}\n${buildKPlexCompletionCounterfactualProgram(2, ["a", "b", "c", "d"].map((x) => b.indexByNodeId.get(x)), cands).program}`, ["--opt-mode=optN"]);
const integ = { requiredNodeAttributes: [{ nodeType: "person", attributes: ["careerStage"] }], cardinalities: [{ nodeType: "person", edgeType: "member-of", incidence: "any", min: 1, max: 2 }], requiredEdgeIntervals: ["social-tie"] };
run("integrity: every person member of 1..2 units", `${F}\n${buildGraphIntegrityProgram(integ, "undirected")}`);
