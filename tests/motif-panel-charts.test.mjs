import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSignedTriadScenarioBalanceItems,
  countSignedTriadsByType,
  groupSignedTriadStability,
  signedTriadSigns,
  signedTriadTypeId
} from "../src/lib/kliqueasp/graph/signedTriadCharts.ts";
import {
  buildMotifScenarioInstanceItems,
  buildNearMatchCoverageItems,
  scenarioPresenceShare
} from "../src/lib/kliqueasp/graph/motifResultCharts.ts";

test("signed triads are counted by sign configuration, balanced types first", () => {
  const counts = countSignedTriadsByType([
    { negativeDyadCount: 0 },
    { negativeDyadCount: 0 },
    { negativeDyadCount: 1 },
    { negativeDyadCount: 2 },
    { negativeDyadCount: 3 },
    { negativeDyadCount: 3 },
    { negativeDyadCount: 3 }
  ]);
  assert.deepEqual(counts.map(({ signs, count, balanced }) => [signs, count, balanced]), [
    ["+++", 2, true],
    ["+−−", 1, true],
    ["++−", 1, false],
    ["−−−", 3, false]
  ]);
});

test("every triad type is reported even without triads", () => {
  const counts = countSignedTriadsByType([]);
  assert.equal(counts.length, 4);
  assert.ok(counts.every(({ count }) => count === 0));
});

test("triad type ids and signs follow the number of negative ties", () => {
  assert.equal(signedTriadTypeId(0), "ppp");
  assert.equal(signedTriadTypeId(1), "ppn");
  assert.equal(signedTriadTypeId(2), "pnn");
  assert.equal(signedTriadTypeId(3), "nnn");
  assert.equal(signedTriadTypeId(4), undefined);
  assert.equal(signedTriadSigns(2), "+−−");
  assert.equal(signedTriadSigns(7), "");
});

test("scenario stability folds the three variable categories into one group and keeps all five", () => {
  const groups = groupSignedTriadStability([
    { stability: "stable-balanced" },
    { stability: "stable-balanced" },
    { stability: "stable-unbalanced" },
    { stability: "balance-varies" },
    { stability: "classification-varies" },
    { stability: "balance-and-classification-vary" }
  ]);
  assert.equal(groups.stableBalanced, 2);
  assert.equal(groups.stableUnbalanced, 1);
  assert.equal(groups.variable, 3);
  assert.equal(groups.byStability["balance-varies"], 1);
  assert.equal(groups.byStability["classification-varies"], 1);
  assert.equal(groups.byStability["balance-and-classification-vary"], 1);
});

test("per-scenario balance bars use percent values and n/a for empty scenarios", () => {
  const items = buildSignedTriadScenarioBalanceItems({
    scenarios: [
      { scenarioId: "a", scenarioLabel: "Scenario A", balancedShare: 0.625, balancedTriads: 5, classifiedTriads: 8 },
      { scenarioId: "b", scenarioLabel: "Scenario B", balancedShare: null, balancedTriads: 0, classifiedTriads: 0 }
    ]
  });
  assert.deepEqual(items.map(({ id, value, valueLabel }) => [id, value, valueLabel]), [
    ["a", 62.5, "62.5%"],
    ["b", 0, "n/a"]
  ]);
  assert.match(items[0].title, /5 balanced of 8 triads/);
  assert.match(items[1].title, /no classified triads/);
});

test("near-match meters report assigned roles out of the motif roles", () => {
  const items = buildNearMatchCoverageItems([
    { label: "A", roles: { x: {}, y: {} }, missingPatterns: [{}] },
    { label: "B", roles: { x: {}, y: {}, z: {} }, missingPatterns: [] }
  ], 3);
  assert.deepEqual(items.map(({ id, value, valueLabel, emphasis }) => [id, value, valueLabel, emphasis]), [
    ["0", 2, "2/3", false],
    ["1", 3, "3/3", true]
  ]);
  assert.match(items[0].label, /^1\. A$/);
  assert.match(items[0].title, /2 of 3 roles assigned · 1 missing relationship$/);
});

test("motif scenario bars count role assignments and emphasize the largest", () => {
  const items = buildMotifScenarioInstanceItems({
    scenarios: [
      { scenarioId: "s1", scenarioLabel: "One", distinctRoleAssignments: 2, nodesCount: 5, linksCount: 1 },
      { scenarioId: "s2", scenarioLabel: "Two", distinctRoleAssignments: 1200, nodesCount: 9, linksCount: 4 }
    ]
  });
  assert.deepEqual(items.map(({ id, value, valueLabel, emphasis }) => [id, value, valueLabel, emphasis]), [
    ["s1", 2, "2", false],
    ["s2", 1200, "1,200", true]
  ]);
  assert.match(items[0].title, /1 edge$/);
});

test("scenario presence share is bounded and safe without scenarios", () => {
  assert.equal(scenarioPresenceShare(2, 4), 0.5);
  assert.equal(scenarioPresenceShare(3, 0), 0);
  assert.equal(scenarioPresenceShare(5, 4), 1);
});
