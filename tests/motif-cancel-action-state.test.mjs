import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const panel = await readMotifPanelSource();

test("the motif-count cancel action is present only during an unfinished active count", () => {
  assert.match(panel, /\{#if motifCountProgress\.completed < motifCountProgress\.total && running\}\s*<button\s+type="button"\s+on:click=\{\(\) => dispatch\("cancelCount"\)\}\s+aria-describedby=\{motifCountNotice\.startsWith\("Cancellation"\) \? "motif-count-cancel-status" : undefined\}\s+disabled=\{motifCountNotice\.startsWith\("Cancellation"\)\}/);
  assert.match(panel, /motifCountNotice\.startsWith\("Cancellation"\) \? "Cancellation in progress…" : "Stop count"/);
  assert.match(panel, /id="motif-count-cancel-status" class="readiness" role="status">\{motifCountNotice\}/);
});
