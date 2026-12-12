import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");

test("opening a toolbar menu closes the other open menus", () => {
  assert.match(graphApp, /<div bind:this=\{toolbarElement\} class="toolbar" on:toggle\|capture=\{closeOtherToolbarMenus\}>/);
  const handler = graphApp.slice(graphApp.indexOf("function closeOtherToolbarMenus"), graphApp.indexOf("function closeToolbarMenusAndRestoreFocus"));
  assert.match(handler, /!opened\.open/);
  assert.match(handler, /details\.toolbar-menu\[open\]/);
  // A menu nested in another (mobile View inside More) keeps its parent open.
  assert.match(handler, /!menu\.contains\(opened\) && !opened\.contains\(menu\)/);
});
