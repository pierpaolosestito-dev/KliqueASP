import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";

/**
 * The structural-analysis panel is split into a shell (StructuralAnalysisPanel) and one result
 * component per task family under components/structural/. Source contracts read it as one
 * component: scripts first, then the markup of every file in panel order, then the styles, so
 * "</script>" and "<style>" still delimit markup.
 */
export const structuralPanelFiles = [
  "StructuralAnalysisPanel.svelte",
  "structural/KPlexResult.svelte",
  "structural/KPlexMembershipAnalysis.svelte",
  "structural/KCoreResult.svelte",
  "structural/KCorePeelingCertificate.svelte",
  "structural/ComponentResult.svelte",
  "structural/PathResult.svelte",
  "structural/SeparatorResult.svelte",
  "structural/SeparatorReachableSide.svelte",
  "structural/DominatingResult.svelte",
  "structural/CommunityResult.svelte",
  "structural/CommunityGoFurther.svelte",
  "structural/ScenarioComparisonResult.svelte"
];

function componentUrl(file) {
  return new URL(`../../src/lib/kliqueasp/components/${file}`, import.meta.url);
}

function splitComponent(source) {
  const scriptEnd = source.indexOf("</script>");
  const styleStart = source.indexOf("<style>");
  const styleEnd = source.lastIndexOf("</style>");
  return {
    script: scriptEnd >= 0 ? source.slice(0, scriptEnd) : "",
    markup: source.slice(scriptEnd >= 0 ? scriptEnd + "</script>".length : 0, styleStart >= 0 ? styleStart : undefined),
    style: styleStart >= 0 ? source.slice(styleStart + "<style>".length, styleEnd >= 0 ? styleEnd : undefined) : ""
  };
}

function joinComponents(sources) {
  const parts = sources.map(splitComponent);
  return [
    parts.map(({ script }) => script).join("\n"),
    "</script>",
    parts.map(({ markup }) => markup).join("\n"),
    "<style>",
    parts.map(({ style }) => style).join("\n"),
    "</style>\n"
  ].join("\n");
}

export async function readStructuralPanelSource() {
  return joinComponents(await Promise.all(structuralPanelFiles.map((file) => readFile(componentUrl(file), "utf8"))));
}

export function readStructuralPanelSourceSync() {
  return joinComponents(structuralPanelFiles.map((file) => readFileSync(componentUrl(file), "utf8")));
}
