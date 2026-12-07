export type KliqueAspProject = {
  format: "kliqueasp-project";
  version: 1;
  name?: string;
  graphConfig: Record<string, unknown>;
  graphData: Record<string, unknown> & {
    nodes: unknown[];
    edges?: unknown[];
    links?: unknown[];
  };
};

export const DEFAULT_KLIQUEASP_PROJECT_NAME = "Untitled project";
export const MAX_KLIQUEASP_PROJECT_NAME_LENGTH = 100;

export function normalizeKliqueAspProjectName(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_KLIQUEASP_PROJECT_NAME;
  const normalized = Array.from(
    value.normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(/\s+/gu, " ").trim()
  ).slice(0, MAX_KLIQUEASP_PROJECT_NAME_LENGTH).join("").trim();
  return normalized || DEFAULT_KLIQUEASP_PROJECT_NAME;
}

export function createKliqueAspProjectFilename(name: unknown, date = new Date()): string {
  const slug = normalizeKliqueAspProjectName(name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "") || "project";
  const datePart = date.toISOString().slice(0, 10);
  return `kliqueasp-${slug}-${datePart}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function validateGraphDataset(value: unknown): asserts value is Record<string, unknown> & {
  nodes: unknown[];
  edges?: unknown[];
  links?: unknown[];
} {
  if (!isRecord(value)) throw new TypeError("The dataset must contain a JSON object.");
  if (!Array.isArray(value.nodes) || (!Array.isArray(value.edges) && !Array.isArray(value.links))) {
    throw new TypeError("The dataset must contain a 'nodes' array and an 'edges' or 'links' array.");
  }
}

export function buildKliqueAspProject(graphConfig: unknown, graphData: unknown, name?: unknown): KliqueAspProject {
  if (!isRecord(graphConfig)) throw new TypeError("The configuration must contain a JSON object.");
  validateGraphDataset(graphData);
  return {
    format: "kliqueasp-project",
    version: 1,
    ...(name !== undefined ? { name: normalizeKliqueAspProjectName(name) } : {}),
    graphConfig,
    graphData
  };
}

export function parseKliqueAspProject(value: unknown): KliqueAspProject {
  if (!isRecord(value)) throw new TypeError("The project file must contain a JSON object.");
  if (value.format !== "kliqueasp-project" || value.version !== 1) {
    throw new TypeError("Project format not recognized. Use a file exported from KliqueASP.");
  }
  if (!isRecord(value.graphConfig)) throw new TypeError("The project is missing 'graphConfig'.");
  validateGraphDataset(value.graphData);
  return {
    ...value,
    ...(value.name !== undefined ? { name: normalizeKliqueAspProjectName(value.name) } : {})
  } as KliqueAspProject;
}
