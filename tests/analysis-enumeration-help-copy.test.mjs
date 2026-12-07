import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const contextualCliquePanel = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");
const typedPathCounterfactualPanel = await readFile(new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url), "utf8");

test("contextual-clique enumeration distinguishes one optimum from all maximum groups", () => {
  assert.match(contextualCliquePanel, /Show all maximum groups/);
  assert.match(contextualCliquePanel, /id="contextual-clique-enumeration-help" class="all-optima-help">Turn on to list all groups with the same maximum size\./);
  assert.match(contextualCliquePanel, /aria-describedby=\{running \? "contextual-clique-enumeration-help analysis-in-progress-status" : "contextual-clique-enumeration-help"\} disabled=\{running\}/);
});

test("typed-path counterfactual explains when all minimum-cost ties are enumerated", () => {
  assert.match(typedPathCounterfactualPanel, /All minimum proposals/);
  assert.match(typedPathCounterfactualPanel, /id="typed-path-counterfactual-enumeration-help">By default a single minimum proposal is shown; turn on the option to list all minimum-cost ties\./);
  assert.match(typedPathCounterfactualPanel, /aria-describedby=\{running \? "typed-path-counterfactual-enumeration-help analysis-in-progress-status" : "typed-path-counterfactual-enumeration-help"\} disabled=\{running\}/);
});
