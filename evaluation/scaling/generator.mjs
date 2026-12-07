/**
 * Parametric, seeded generator of synthetic research-collaboration KGs with the
 * same schema as src/lib/kliqueasp/data/examples/synthetic-graph.json, so the
 * shipped synthetic-graph.config.json (mapping, integrity rules, motifs,
 * contextual clique, signed triads) applies unchanged.
 *
 * Size is controlled by the number of cohorts (12 persons + 1 unit each);
 * every 3 cohorts share a project. Planted structure per cohort:
 *  - dense intra-cohort social ties (community structure, p_in)
 *  - sparse inter-cohort social ties (p_out scaled to keep ~constant expected degree)
 *  - a planted 5-clique in every fourth cohort
 *  - senior -> early mentoring, project collaborations
 *  - member-of (1, sometimes 2 units), participates-in
 *  - timed intervals, stable dyad polarity, provenance, weights, costs
 */
import { mulberry32 } from "../lib/references.mjs";

const pad = (v, w = 4) => String(v).padStart(w, "0");
const SOURCES = ["synthetic-fieldwork-2024", "synthetic-project-log-2025", "synthetic-interviews-2026"];

export function generateSyntheticKg({ cohorts, seed = 1, pIn = 0.3, interPerPerson = 1.2, peoplePerCohort = 12 }) {
  const rng = mulberry32(seed);
  const nodes = [];
  const edges = [];
  let seq = 0;
  const projects = Math.max(1, Math.ceil(cohorts / 3));
  const personId = (c, m) => `person-${pad(c * peoplePerCohort + m + 1)}`;
  const unitId = (c) => `unit-${pad(c + 1, 3)}`;
  const projectId = (p) => `project-${pad(p + 1, 3)}`;
  const year = () => 2018 + Math.floor(rng() * 7);
  const interval = () => { const from = year(); return { validFrom: from, validTo: from + 1 + Math.floor(rng() * 3) }; };
  const provenance = () => { const s = SOURCES.filter(() => rng() < 0.55); return s.length ? s : [SOURCES[Math.floor(rng() * 3)]]; };
  const polarity = (a, b) => ((Math.min(a, b) * 3 + Math.max(a, b) * 5) % 7 === 0 ? -1 : 1);
  const index = (id) => Number(id.split("-")[1]);
  const pairSeen = new Set();
  const social = (a, b) => {
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (a === b || pairSeen.has(key)) return;
    pairSeen.add(key);
    seq += 1;
    edges.push({ id: `edge-${pad(seq, 6)}`, source: a, target: b, type: "social-tie", polarity: polarity(index(a), index(b)), channel: rng() < 0.5 ? "survey" : "email", eventRef: `event-${pad(seq, 6)}`, weight: 1 + Math.floor(rng() * 3), cutCost: 1 + Math.floor(rng() * 4), confidence: Math.round((0.5 + rng() * 0.5) * 100) / 100, ...interval(), provenance: provenance() });
  };
  const typed = (type, a, b, extra = {}) => {
    seq += 1;
    edges.push({ id: `edge-${pad(seq, 6)}`, source: a, target: b, type, weight: 1, cutCost: 1 + Math.floor(rng() * 4), confidence: 0.9, ...interval(), provenance: provenance(), ...extra });
  };
  for (let p = 0; p < projects; p += 1) {
    nodes.push({ id: projectId(p), label: `Project ${p + 1}`, type: "project", roles: ["context", "project"], groups: [`project-${pad(p + 1, 3)}`], discipline: "mixed", careerStage: "not-applicable", qualityStatus: "verified", registryCode: `P-${pad(p + 1)}`, removalCost: 3 });
  }
  for (let c = 0; c < cohorts; c += 1) {
    const cohort = `cohort-${pad(c + 1, 3)}`;
    const discipline = ["logic", "sociology", "computing", "statistics"][c % 4];
    nodes.push({ id: unitId(c), label: `Unit ${c + 1}`, type: "unit", roles: ["context", "research-unit"], groups: [cohort], discipline, careerStage: "not-applicable", qualityStatus: "verified", registryCode: `U-${pad(c + 1)}`, removalCost: 4 + (c % 3) });
    for (let m = 0; m < peoplePerCohort; m += 1) {
      const g = c * peoplePerCohort + m;
      const stage = m < 3 ? "senior" : m < 7 ? "mid" : "early";
      nodes.push({ id: personId(c, m), label: `Researcher ${g + 1}`, type: "person", roles: ["researcher", stage], groups: [cohort, projectId(Math.floor(c / 3))], discipline, careerStage: stage, qualityStatus: "verified", registryCode: `R-${pad(g + 1, 6)}`, removalCost: 1 + (g % 5) });
    }
  }
  for (let c = 0; c < cohorts; c += 1) {
    const members = Array.from({ length: peoplePerCohort }, (_, m) => personId(c, m));
    for (let i = 0; i < members.length; i += 1) for (let j = i + 1; j < members.length; j += 1) if (rng() < pIn) social(members[i], members[j]);
    if (c % 4 === 0) { const planted = members.slice(5, 10); for (let i = 0; i < planted.length; i += 1) for (let j = i + 1; j < planted.length; j += 1) social(planted[i], planted[j]); }
    for (const a of members) {
      const k = Math.floor(interPerPerson) + (rng() < interPerPerson % 1 ? 1 : 0);
      for (let t = 0; t < k && cohorts > 1; t += 1) {
        let oc = Math.floor(rng() * cohorts);
        if (oc === c) oc = (oc + 1) % cohorts;
        social(a, personId(oc, Math.floor(rng() * peoplePerCohort)));
      }
    }
    for (let s = 0; s < 3; s += 1) for (let e = 7; e < peoplePerCohort; e += 1) if (rng() < 0.4) typed("mentoring", members[s], members[e], { polarity: 1 });
    for (let t = 0; t < 4; t += 1) { const [a, b] = [members[Math.floor(rng() * 12)], members[Math.floor(rng() * 12)]]; if (a !== b) typed("collaboration", a, b, { polarity: polarity(index(a), index(b)) }); } // stable dyad polarity: never conflicts with social ties
    for (const a of members) {
      typed("member-of", a, unitId(c));
      if (cohorts > 1 && rng() < 0.1) typed("member-of", a, unitId((c + 1) % cohorts));
      typed("participates-in", a, projectId(Math.floor(c / 3)));
    }
  }
  return { metadata: { generator: "evaluation/scaling/generator.mjs", cohorts, seed, pIn, interPerPerson }, nodes, edges };
}
