/**
 * Independent reference algorithms used to validate the ASP answer sets.
 * None of these functions calls clingo or reuses the system's task builders:
 * they are classic graph algorithms written directly over adjacency maps.
 */

export function endpoint(value) {
  return value !== null && typeof value === "object" ? value.id : value;
}

/** Undirected simple adjacency (self-loops and parallel records collapsed). */
export function undirectedAdjacency(nodeIds, links) {
  const adj = new Map(nodeIds.map((id) => [id, new Set()]));
  for (const link of links) {
    const s = endpoint(link.source), t = endpoint(link.target);
    if (s === t || !adj.has(s) || !adj.has(t)) continue;
    adj.get(s).add(t);
    adj.get(t).add(s);
  }
  return adj;
}

export function directedAdjacency(nodeIds, links) {
  const out = new Map(nodeIds.map((id) => [id, new Set()]));
  for (const link of links) {
    const s = endpoint(link.source), t = endpoint(link.target);
    if (!out.has(s) || !out.has(t) || s === t) continue;
    out.get(s).add(t);
  }
  return out;
}

export const setKey = (ids) => [...ids].sort().join("\u0000");

// ---------------------------------------------------------------- cliques

/** Bron–Kerbosch with Tomita pivoting; returns every maximal clique restricted to `domain`. */
export function maximalCliques(adj, domain = [...adj.keys()]) {
  const dom = new Set(domain);
  const result = [];
  const nb = (v) => [...adj.get(v)].filter((u) => dom.has(u));
  const rec = (R, P, X) => {
    if (P.size === 0 && X.size === 0) { result.push([...R]); return; }
    let pivot = null, best = -1;
    for (const u of [...P, ...X]) {
      const c = nb(u).filter((w) => P.has(w)).length;
      if (c > best) { best = c; pivot = u; }
    }
    const pivotN = new Set(nb(pivot));
    for (const v of [...P].filter((w) => !pivotN.has(w))) {
      const Nv = new Set(nb(v));
      rec([...R, v], new Set([...P].filter((w) => Nv.has(w))), new Set([...X].filter((w) => Nv.has(w))));
      P.delete(v); X.add(v);
    }
  };
  rec([], new Set(dom), new Set());
  return result;
}

/** Counts every clique (not only maximal ones) with size >= minSize, up to `limit`. */
export function countAllCliques(adj, domain, minSize = 1, limit = Infinity) {
  const order = [...domain].sort();
  const pos = new Map(order.map((v, i) => [v, i]));
  let count = 0;
  const rec = (size, candidates) => {
    if (size >= minSize) count += 1;
    if (count > limit) return;
    for (const v of candidates) {
      const next = candidates.filter((w) => pos.get(w) > pos.get(v) && adj.get(v).has(w));
      rec(size + 1, next);
      if (count > limit) return;
    }
  };
  for (const v of order) {
    rec(1, order.filter((w) => pos.get(w) > pos.get(v) && adj.get(v).has(w)));
    if (count > limit) break;
  }
  return count > limit ? null : count;
}

export function maximumCliques(adj, domain) {
  const all = maximalCliques(adj, domain);
  const size = Math.max(0, ...all.map((c) => c.length));
  return { size, cliques: all.filter((c) => c.length === size) };
}

export function isClique(adj, ids) {
  for (let i = 0; i < ids.length; i += 1)
    for (let j = i + 1; j < ids.length; j += 1) if (!adj.get(ids[i])?.has(ids[j])) return false;
  return true;
}

export function isSPlex(adj, ids, s) {
  const set = new Set(ids);
  return ids.every((v) => ids.filter((u) => u !== v && !adj.get(v).has(u)).length <= s - 1) && set.size === ids.length;
}

// ---------------------------------------------------------------- cores

/** Batagelj–Zaversnik core numbers on an undirected adjacency. */
export function coreNumbers(adj) {
  const degree = new Map([...adj].map(([v, n]) => [v, n.size]));
  const core = new Map();
  const alive = new Set(adj.keys());
  let k = 0;
  while (alive.size > 0) {
    let v = null, min = Infinity;
    for (const u of alive) { const d = degree.get(u); if (d < min) { min = d; v = u; } }
    k = Math.max(k, min);
    core.set(v, k);
    alive.delete(v);
    for (const u of adj.get(v)) if (alive.has(u)) degree.set(u, degree.get(u) - 1);
  }
  return core;
}

export function kCore(adj, k, domain = [...adj.keys()]) {
  const alive = new Set(domain);
  let changed = true;
  while (changed) {
    changed = false;
    for (const v of [...alive]) {
      const d = [...adj.get(v)].filter((u) => alive.has(u)).length;
      if (d < k) { alive.delete(v); changed = true; }
    }
  }
  return [...alive].sort();
}

/** Synchronous peeling rounds (all nodes below k removed together each round). */
export function kCorePeelingRounds(adj, k, domain = [...adj.keys()]) {
  const alive = new Set(domain);
  const roundOf = new Map();
  for (let round = 1; ; round += 1) {
    const wave = [...alive].filter((v) => [...adj.get(v)].filter((u) => alive.has(u)).length < k);
    if (wave.length === 0) break;
    for (const v of wave) { alive.delete(v); roundOf.set(v, round); }
  }
  return roundOf;
}

// ---------------------------------------------------------------- connectivity

export function connectedComponents(adj) {
  const seen = new Set();
  const comps = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const comp = [];
    const stack = [start];
    seen.add(start);
    while (stack.length) {
      const v = stack.pop(); comp.push(v);
      for (const u of adj.get(v)) if (!seen.has(u)) { seen.add(u); stack.push(u); }
    }
    comps.push(comp.sort());
  }
  return comps;
}

/** Iterative Tarjan SCC. */
export function stronglyConnectedComponents(out) {
  let index = 0;
  const idx = new Map(), low = new Map(), onStack = new Set(), stack = [], comps = [];
  for (const root of out.keys()) {
    if (idx.has(root)) continue;
    const work = [[root, [...out.get(root)], 0]];
    idx.set(root, index); low.set(root, index); index += 1; stack.push(root); onStack.add(root);
    while (work.length) {
      const frame = work[work.length - 1];
      const [v, succ] = frame;
      if (frame[2] < succ.length) {
        const w = succ[frame[2]++];
        if (!idx.has(w)) {
          idx.set(w, index); low.set(w, index); index += 1; stack.push(w); onStack.add(w);
          work.push([w, [...out.get(w)], 0]);
        } else if (onStack.has(w)) low.set(v, Math.min(low.get(v), idx.get(w)));
      } else {
        work.pop();
        if (work.length) { const p = work[work.length - 1][0]; low.set(p, Math.min(low.get(p), low.get(v))); }
        if (low.get(v) === idx.get(v)) {
          const comp = [];
          let w;
          do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
          comps.push(comp.sort());
        }
      }
    }
  }
  return comps;
}

export function partitionKey(parts) {
  return parts.map((p) => [...p].sort().join(",")).sort().join(" / ");
}

// ---------------------------------------------------------------- paths

/** BFS distance and number of shortest node sequences from s to t (within `domain`). */
export function shortestPathCount(adjOut, s, t, domain = null) {
  const allowed = domain ? new Set(domain) : null;
  const dist = new Map([[s, 0]]);
  const count = new Map([[s, 1n]]);
  const queue = [s];
  for (let i = 0; i < queue.length; i += 1) {
    const v = queue[i];
    for (const u of adjOut.get(v) ?? []) {
      if (allowed && !allowed.has(u)) continue;
      if (!dist.has(u)) { dist.set(u, dist.get(v) + 1); count.set(u, 0n); queue.push(u); }
      if (dist.get(u) === dist.get(v) + 1) count.set(u, count.get(u) + count.get(v));
    }
  }
  return dist.has(t) ? { distance: dist.get(t), paths: count.get(t) } : { distance: null, paths: 0n };
}

/**
 * Enumerates simple node sequences s=v0..vL=t whose step i is supported by at least one
 * edge record of type seq[i] (in either direction if undirected). Returns the count.
 */
export function typedSimplePathCount(records, s, t, seq, direction, limit = 1e7) {
  const byStep = new Map();
  for (const r of records) {
    const add = (u, v) => {
      const key = `${u}\u0000${r.type}`;
      if (!byStep.has(key)) byStep.set(key, new Set());
      byStep.get(key).add(v);
    };
    add(r.source, r.target);
    if (direction === "undirected") add(r.target, r.source);
  }
  let count = 0;
  const visited = new Set([s]);
  const rec = (v, step) => {
    if (count > limit) return;
    if (step === seq.length) { if (v === t) count += 1; return; }
    for (const u of byStep.get(`${v}\u0000${seq[step]}`) ?? []) {
      if (visited.has(u)) continue;
      if (step < seq.length - 1 && u === t) continue;
      visited.add(u); rec(u, step + 1); visited.delete(u);
    }
  };
  rec(s, 0);
  return count;
}

// ---------------------------------------------------------------- domination

/** Exact minimum dominating set by branching on an undominated vertex (closed neighbourhood). */
export function minimumDominatingSet(adj, candidates = [...adj.keys()], targets = [...adj.keys()], budget = 2e7) {
  const cand = new Set(candidates);
  const coverers = new Map(targets.map((t) => [t, [t, ...adj.get(t)].filter((u) => cand.has(u))]));
  const covers = new Map([...cand].map((c) => [c, new Set([c, ...adj.get(c)])]));
  if ([...coverers.values()].some((list) => list.length === 0)) return { size: null, infeasible: true, complete: true };
  let best = Infinity, bestSet = null, steps = 0, complete = true;
  const targetList = [...targets];
  const rec = (chosen, dominatedCount, dominated) => {
    if (++steps > budget) { complete = false; return; }
    if (dominatedCount === targetList.length) { if (chosen.length < best) { best = chosen.length; bestSet = [...chosen]; } return; }
    const maxCover = Math.max(...[...cand].map((c) => [...covers.get(c)].filter((x) => coverers.has(x) && !dominated.has(x)).length));
    if (chosen.length + Math.ceil((targetList.length - dominatedCount) / Math.max(1, maxCover)) >= best) return;
    let pick = null, pickLen = Infinity;
    for (const tgt of targetList) if (!dominated.has(tgt) && coverers.get(tgt).length < pickLen) { pick = tgt; pickLen = coverers.get(tgt).length; }
    for (const c of coverers.get(pick)) {
      const newly = [...covers.get(c)].filter((x) => coverers.has(x) && !dominated.has(x));
      for (const x of newly) dominated.add(x);
      chosen.push(c);
      rec(chosen, dominatedCount + newly.length, dominated);
      chosen.pop();
      for (const x of newly) dominated.delete(x);
      if (!complete) return;
    }
  };
  rec([], 0, new Set());
  return { size: complete ? best : null, set: bestSet, complete };
}

// ---------------------------------------------------------------- modularity

/** Newman–Girvan modularity (float) with multi-record edges counted separately. */
export function modularity(nodeIds, edges, communityOf, gamma = 1) {
  const deg = new Map(nodeIds.map((v) => [v, 0]));
  let m = 0;
  const internal = new Map();
  for (const { source, target, weight = 1 } of edges) {
    m += weight;
    deg.set(source, deg.get(source) + weight);
    deg.set(target, deg.get(target) + weight);
    if (communityOf.get(source) === communityOf.get(target)) {
      const c = communityOf.get(source);
      internal.set(c, (internal.get(c) ?? 0) + weight);
    }
  }
  const vol = new Map();
  for (const v of nodeIds) vol.set(communityOf.get(v), (vol.get(communityOf.get(v)) ?? 0) + deg.get(v));
  let q = 0;
  for (const [c, d] of vol) q += (internal.get(c) ?? 0) / m - gamma * (d / (2 * m)) ** 2;
  return q;
}

/** Exhaustive optimum over all set partitions (Bell number), for tiny graphs only. */
export function bruteForceModularity(nodeIds, edges, gamma = 1) {
  let best = -Infinity, count = 0;
  const assign = new Map();
  const rec = (i, blocks) => {
    if (i === nodeIds.length) {
      const q = modularity(nodeIds, edges, assign, gamma);
      if (q > best + 1e-12) { best = q; count = 1; } else if (Math.abs(q - best) <= 1e-12) count += 1;
      return;
    }
    for (let b = 0; b <= blocks; b += 1) { assign.set(nodeIds[i], b); rec(i + 1, Math.max(blocks, b + 1)); }
  };
  rec(0, 0);
  return { best, optimalPartitions: count };
}

// ---------------------------------------------------------------- signed triads

export function signedTriads(dyads) {
  const sign = new Map();
  const adj = new Map();
  for (const { u, v, polarity } of dyads) {
    const [a, b] = u < v ? [u, v] : [v, u];
    sign.set(`${a}\u0000${b}`, polarity);
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a).add(b); adj.get(b).add(a);
  }
  const get = (x, y) => sign.get(x < y ? `${x}\u0000${y}` : `${y}\u0000${x}`);
  let balanced = 0, unbalanced = 0;
  const byPattern = {};
  const nodes = [...adj.keys()].sort();
  for (const a of nodes) for (const b of adj.get(a)) {
    if (b <= a) continue;
    for (const c of adj.get(b)) {
      if (c <= b || !adj.get(a).has(c)) continue;
      const negatives = [get(a, b), get(a, c), get(b, c)].filter((p) => p === "negative").length;
      if (negatives % 2 === 0) balanced += 1; else unbalanced += 1;
      byPattern[negatives] = (byPattern[negatives] ?? 0) + 1;
    }
  }
  return { balanced, unbalanced, byNegativeCount: byPattern };
}

// ---------------------------------------------------------------- typed motifs

/**
 * Generic backtracking matcher for the system's motif templates over normalized
 * records. Returns the number of matches under the same counting semantics as the
 * ASP count encoding: distinct role assignments (static/coValid) or distinct
 * (roles, edge record, start time) tuples (orderedByStart).
 */
export function countMotifMatches(template, nodes, records, direction, options = {}) {
  const roles = Object.entries(template.roles);
  const roleIndex = new Map(roles.map(([name], i) => [name, i]));
  const typeOf = new Map(nodes.map((n) => [n.id, n.type]));
  const attrOf = new Map(nodes.map((n) => [n.id, n.attributes ?? {}]));
  const candidates = roles.map(([, role]) => nodes
    .filter((n) => role.nodeTypes.includes(n.type))
    .filter((n) => Object.entries(role.attributes ?? {}).every(([a, v]) => attrOf.get(n.id)[a] === v))
    .map((n) => n.id));
  const relation = new Map();
  for (const r of records) {
    const push = (u, v) => {
      const key = `${u}\u0000${v}\u0000${r.type}`;
      if (!relation.has(key)) relation.set(key, []);
      relation.get(key).push(r);
    };
    push(r.source, r.target);
    if (direction === "undirected") push(r.target, r.source);
  }
  const symmetric = [];
  for (const group of template.symmetricRoles ?? [])
    for (let i = 0; i < group.length - 1; i += 1) symmetric.push([roleIndex.get(group[i]), roleIndex.get(group[i + 1])]);
  const absent = template.absentEdges ?? [];
  const temporal = template.temporal?.semantics ?? null;
  const strict = template.temporal?.strict === true;
  const span = template.temporal?.maximumSpan ?? null;
  const unitMs = { milliseconds: 1, seconds: 1e3, minutes: 6e4, hours: 3.6e6, days: 8.64e7 };
  const toMs = options.toMs ?? ((value) => value);
  let count = 0;
  const assignment = new Array(roles.length);
  const used = new Set();
  const finish = () => {
    for (const [a, b] of symmetric) if (assignment[a] > assignment[b]) return;
    for (const e of absent) {
      if ((relation.get(`${assignment[roleIndex.get(e.sourceRole)]}\u0000${assignment[roleIndex.get(e.targetRole)]}\u0000${e.edgeType}`) ?? []).length) return;
    }
    const options = template.edges.map((e) => (relation.get(`${assignment[roleIndex.get(e.sourceRole)]}\u0000${assignment[roleIndex.get(e.targetRole)]}\u0000${e.edgeType}`) ?? [])
      .filter((r) => Object.entries(e.attributes ?? {}).every(([a, v]) => (r.attributes ?? {})[a] === v)));
    if (options.some((o) => o.length === 0)) return;
    if (temporal === null) { count += 1; return; }
    if (temporal === "coValid") {
      const valid = options.map((o) => o.filter((r) => r.from !== null && r.to !== null && r.from <= r.to));
      const times = new Set(records.filter((r) => r.from !== null).map((r) => r.from));
      for (const tm of times) {
        if (valid.every((o) => o.some((r) => r.from <= tm && tm <= r.to))) { count += 1; return; }
      }
      return;
    }
    // orderedByStart: count tuples of one record per pattern with ordered starts
    const rec = (i, prev, first) => {
      if (i === options.length) { count += 1; return; }
      for (const r of options[i]) {
        if (r.from === null || r.to === null || r.from > r.to) continue;
        if (prev !== null && (strict ? r.from <= prev : r.from < prev)) continue;
        if (span && first !== null && (toMs(r.from) - toMs(first)) > span.value * unitMs[span.unit]) continue;
        rec(i + 1, r.from, first ?? r.from);
      }
    };
    rec(0, null, null);
  };
  const assign = (i) => {
    if (i === roles.length) { finish(); return; }
    for (const id of candidates[i]) {
      if (used.has(id)) continue;
      assignment[i] = id; used.add(id);
      assign(i + 1);
      used.delete(id);
    }
  };
  assign(0);
  return count;
}

// ---------------------------------------------------------------- subsets

/** Minimum-cost subset of candidates satisfying `ok(subset)`; exhaustive (2^n). */
export function minimumCostSubset(candidates, ok) {
  let best = null;
  const n = candidates.length;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const subset = candidates.filter((_, i) => mask & (1 << i));
    const cost = subset.reduce((s, c) => s + c.cost, 0);
    if (best && cost >= best.cost) continue;
    if (ok(subset)) best = { cost, subset };
  }
  return best;
}

// ---------------------------------------------------------------- RNG

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
