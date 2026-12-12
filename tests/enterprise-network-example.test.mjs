import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import { filterLinksByProvenanceScenario } from "../src/lib/kliqueasp/graph/provenance.ts";

const load = async (name) => JSON.parse(await readFile(new URL(`../src/lib/kliqueasp/data/examples/${name}`, import.meta.url), "utf8"));
const [data, config] = await Promise.all([load("enterprise-network.json"), load("enterprise-network.config.json")]);
const graph = normalizeGraphData(data, config);
const sandbox = await readFile(new URL("../src/routes/Sandbox/+page.svelte", import.meta.url), "utf8");

const world = (id) => filterLinksByProvenanceScenario(graph.links, {
  ...config.graphAnalysis.provenanceScenarios.scenarios.find((s) => s.id === id),
  referenceMatching: config.graphAnalysis.provenanceScenarios.referenceMatching,
  unattributedEdges: config.graphAnalysis.provenanceScenarios.unattributedEdges
});
const ids = (links) => new Set(links.map((link) => link.sourceId));
const reachable = (links, from) => {
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const current = queue.pop();
    for (const link of links) {
      const next = link.source === current ? link.target : link.target === current ? link.source : null;
      if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return seen;
};

test("the enterprise network loads cleanly and every analysis input is mapped", () => {
  assert.equal(graph.valid, true);
  assert.deepEqual(graph.diagnostics, []);
  assert.equal(graph.nodes.length, 59);
  assert.equal(graph.links.length, 66);
  // Identifiers are stored in canonical form, so the configuration's references match them as written.
  for (const node of data.nodes) assert.equal(node.id, node.label.replace(/-/g, "_"));
  const nodeIds = new Set(graph.nodes.map((node) => node.id));
  for (const addition of config.graphAnalysis.counterfactuals.edgeAdditions) {
    assert.ok(nodeIds.has(addition.sourceNodeId) && nodeIds.has(addition.targetNodeId), addition.id);
  }
  assert.match(sandbox, /case "enterprise-network":\s*loadEnterpriseNetworkExample\(\)/);
});

test("the inventory and the scan disagree exactly on the planted links", () => {
  const cmdb = ids(world("cmdb"));
  const scan = ids(world("scan"));
  assert.deepEqual([...scan].filter((id) => !cmdb.has(id)).sort(), ["devtest-access", "rogue-access", "rogue-wan"]);
  assert.deepEqual([...cmdb].filter((id) => !scan.has(id)).sort(), ["legacy-ftp-access", "officeb-uplink-2"]);
});

test("only the observed network lets an office host reach the Internet without a firewall", () => {
  const firewalls = new Set(graph.nodes.filter((node) => node.type === "firewall").map((node) => node.id));
  const withoutFirewalls = (links) => links.filter((link) => !firewalls.has(link.source) && !firewalls.has(link.target));
  assert.equal(reachable(withoutFirewalls(world("cmdb")), "ws_b07").has("isp_a"), false);
  assert.equal(reachable(withoutFirewalls(world("cmdb")), "ws_b07").has("isp_mobile"), false);
  assert.equal(reachable(withoutFirewalls(world("scan")), "ws_b07").has("isp_mobile"), true);
  // ...and from ws-b07 the bypass reaches the data centre too, since office B hangs off the core.
  assert.equal(reachable(withoutFirewalls(world("scan")), "isp_mobile").has("db_1"), true);
});

test("the planted data-quality faults are present for the integrity check", () => {
  const byHost = new Map(data.nodes.map((node) => [node.label, node]));
  assert.equal(byHost.get("ws-a05").ipAddress, byHost.get("ws-b03").ipAddress);
  assert.equal(byHost.get("dev-test").owner, undefined);
  assert.equal(byHost.get("rtr-4g").managedBy, undefined);
  assert.equal(byHost.get("legacy-ftp").criticality, "unknown");
  const access = data.edges.filter((edge) => edge.type === "access" && edge.source === "ws_b07").map((edge) => edge.target).sort();
  assert.deepEqual(access, ["rtr_4g", "sw_office_b"]);
});
