import assert from "node:assert/strict";
import test from "node:test";

import { describeKPlexMissingTieAllowance } from "../src/lib/kliqueasp/graph/kplexMissingTieSummary.ts";

test("describes the clique boundary and singular/plural non-adjacency limits clearly", () => {
  assert.equal(
    describeKPlexMissingTieAllowance(1),
    "Every member must be adjacent to all the others."
  );
  assert.equal(
    describeKPlexMissingTieAllowance(2),
    "Each member may have at most 1 other non-adjacent member."
  );
  assert.equal(
    describeKPlexMissingTieAllowance(4),
    "Each member may have at most 3 other non-adjacent members."
  );
});

test("rejects an invalid s-plex parameter instead of displaying a misleading bound", () => {
  for (const value of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(() => describeKPlexMissingTieAllowance(value), RangeError);
  }
});
