/** Graph statistics of the CILC projections: JSON edge records vs distinct undirected adjacencies (the published table counted records). */
import { readFileSync } from "node:fs";
import * as gm from "../../src/lib/kliqueasp/graph/graphModel.ts";
import path from "node:path";
import { ROOT, RESULTS } from "../lib/common.mjs";
import { writeCsv } from "../lib/csv.mjs";
const rows = [];
const raw = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/my-dataset.json"), "utf8"));
const legacy = gm.normalizeGraphData(raw);
const byId = new Map(raw.nodes.map(n=>[gm.normalizeGraphId(n.id ?? n.label), n]));
const groupsOf = id => { const n = byId.get(id); return [...new Set(n.type==="person" ? (n.data?.roles??[]).map(r=>r.macro_area).filter(Boolean) : [n.data?.macro_area].filter(Boolean))]; };
const ep = v => typeof v === "object" ? v.id : v;
console.log("raw edges", raw.edges.length, "links", legacy.links.length, "nodes", legacy.nodes.length);
for (const proj of ["person","personplace"]) for (const g of ["ALL","Medicina","Psicologia","Accademia","Filosofia","Scienze Sociali","Arti & Cultura"]) {
  const ids = new Set(legacy.nodes.filter(n => (proj==="personplace" || byId.get(n.id)?.type==="person") && (g==="ALL" || groupsOf(n.id).includes(g))).map(n=>n.id));
  const recs = legacy.links.filter(l => ids.has(ep(l.source)) && ids.has(ep(l.target)) && ep(l.source)!==ep(l.target));
  const rawRecs = raw.edges.filter(e => ids.has(gm.normalizeGraphId(e.source)) && ids.has(gm.normalizeGraphId(e.target)));
  const pairs = new Set(recs.map(l => [ep(l.source),ep(l.target)].sort().join("|")));
  const adj = new Map([...ids].map(i=>[i,new Set()])); for (const p of pairs){const [a,b]=p.split("|");adj.get(a).add(b);adj.get(b).add(a);}
  let comp=0; const seen=new Set(); for(const v of ids){ if(seen.has(v))continue; comp++; const st=[v]; seen.add(v); while(st.length){const x=st.pop(); for(const y of adj.get(x)) if(!seen.has(y)){seen.add(y);st.push(y);}}}
  rows.push({ projection: proj, group: g, nodes: ids.size, json_edge_records: rawRecs.length, distinct_adjacencies: pairs.size, components: comp });
}
writeCsv(path.join(RESULTS, "case-studies/psychology/projection_statistics.csv"), rows);
console.table(rows);
