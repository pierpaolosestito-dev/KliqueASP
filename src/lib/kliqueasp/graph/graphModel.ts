import { scaleNonNegativeDecimalWeights } from "./exactDecimal.ts";
import {
  validateCommunityTopologyCounterfactualConfig,
  type CommunityTopologyCounterfactualConfig
} from "./communityTopologyCounterfactual.ts";
import { normalizeProvenanceReferences } from "./provenance.ts";
import { parseGraphTemporalValue } from "./temporalValue.ts";
import {
  getGraphTaskRequirements as resolveGraphTaskRequirements,
  type GraphCapabilityId
} from "./graphTaskContracts.ts";

export { isValidGraphCalendarDate, parseGraphTemporalValue, parseGraphTimeValue } from "./temporalValue.ts";

export type GraphDirection = "undirected" | "directed";
export type EdgeIdentity = "simple" | "multigraph";
export type GraphTemporalMetricUnit = "milliseconds" | "seconds" | "minutes" | "hours" | "days";

const GRAPH_TEMPORAL_METRIC_UNITS: ReadonlySet<string> = new Set([
  "milliseconds",
  "seconds",
  "minutes",
  "hours",
  "days"
]);

function isGraphTemporalMetricUnit(value: unknown): value is GraphTemporalMetricUnit {
  return typeof value === "string" && GRAPH_TEMPORAL_METRIC_UNITS.has(value);
}

export const MIN_GRAPH_MOTIF_COUNT_PARTITION_SIZE = 1;
export const MAX_GRAPH_MOTIF_COUNT_PARTITION_SIZE = 16;
export const MIN_GRAPH_MOTIF_COUNT_DURATION_MS = 1_000;
export const DEFAULT_GRAPH_MOTIF_COUNT_DURATION_MS = 30 * 60 * 1_000;
export const MAX_GRAPH_MOTIF_COUNT_DURATION_MS = 30 * 60 * 1_000;

export interface GraphNumericRange {
  min: number;
  max: number;
}

export const DEFAULT_EDGE_CONFIDENCE_RANGE: GraphNumericRange = Object.freeze({ min: 0, max: 1 });

export interface GraphDiagnostic {
  code: string;
  severity: "error" | "warning";
  message: string;
  recordIndex?: number;
  /** For incomplete capabilities: the capability that is mapped but not complete. */
  capability?: string;
  /** For incomplete capabilities: the nodes or edges that lack a valid value (at most 50). */
  incompleteElements?: string[];
  /** For incomplete capabilities: how many nodes or edges lack a valid value, and out of how many. */
  incompleteCount?: number;
  elementCount?: number;
}

export interface CapabilityStatus {
  available: boolean;
  configured: boolean;
  reason?: string;
  range?: GraphNumericRange;
}

export type GraphCapabilities = Partial<Record<GraphCapabilityId, CapabilityStatus>>;

export interface GraphFieldMapping {
  idField?: string;
  labelField?: string;
  typeField?: string;
  roleField?: string;
  groupFields?: string[];
  attributes?: Record<string, string>;
  sourceField?: string;
  targetField?: string;
  direction?: GraphDirection;
  identity?: EdgeIdentity;
  validity?: {
    fromField?: string;
    toField?: string;
    /** Unit used by integer/numeric validity values; ISO dates keep their calendar unit. */
    numericUnit?: GraphTemporalMetricUnit;
  };
  weightField?: string;
  removalCostField?: string;
  confidenceField?: string;
  confidenceRange?: GraphNumericRange;
  provenanceField?: string;
}

export interface GraphMappingConfig {
  schemaVersion?: number;
  graphIntegrity?: GraphIntegrityConstraints;
  graphAnalysis?: GraphAnalysisConfig;
  graphMapping?: {
    node?: GraphFieldMapping;
    edge?: GraphFieldMapping;
  };
}

export interface GraphIntegrityConstraints {
  requireNodeTypes?: boolean;
  requireEdgeTypes?: boolean;
  allowedNodeTypes?: string[];
  allowedEdgeTypes?: string[];
  requiredEdgeIntervals?: string[];
  edgeTypeDomains?: Array<{
    edgeType: string;
    sourceNodeTypes: string[];
    targetNodeTypes: string[];
  }>;
  requiredNodeAttributes?: Array<{ nodeType: string; attributes: string[] }>;
  requiredEdgeAttributes?: Array<{ edgeType: string; attributes: string[] }>;
  nodeAttributeDomains?: Array<{
    nodeType: string;
    attribute: string;
    allowedValues: Array<string | number | boolean>;
  }>;
  edgeAttributeDomains?: Array<{
    edgeType: string;
    attribute: string;
    allowedValues: Array<string | number | boolean>;
  }>;
  uniqueNodeAttributes?: Array<{ nodeType: string; attribute: string }>;
  uniqueEdgeAttributes?: Array<{ edgeType: string; attribute: string }>;
  repairSuggestions?: {
    removableEdges?: Array<{ edgeId: string; cost?: number }>;
    nodeAttributeValues?: Array<{
      nodeId: string | number;
      attribute: string;
      value: string | number | boolean;
      cost?: number;
    }>;
    edgeAttributeValues?: Array<{
      edgeId: string;
      attribute: string;
      value: string | number | boolean;
      cost?: number;
    }>;
    nodeAttributeReplacements?: Array<{
      nodeId: string | number;
      attribute: string;
      expectedValue: string | number | boolean;
      value: string | number | boolean;
      cost?: number;
    }>;
    edgeAttributeReplacements?: Array<{
      edgeId: string;
      attribute: string;
      expectedValue: string | number | boolean;
      value: string | number | boolean;
      cost?: number;
    }>;
    nodeTypeReplacements?: Array<{
      nodeId: string | number;
      expectedType: string;
      newType: string;
      cost?: number;
    }>;
    edgeTypeReplacements?: Array<{
      edgeId: string;
      expectedType: string;
      newType: string;
      cost?: number;
    }>;
    edgeIntervalReplacements?: Array<{
      edgeId: string;
      expectedFrom?: string | number | boolean | null;
      expectedTo?: string | number | boolean | null;
      from: string | number;
      to: string | number;
      cost?: number;
    }>;
  };
  cardinalities?: Array<{
    nodeType: string;
    edgeType: string;
    incidence?: "any" | "source" | "target";
    min?: number;
    max?: number;
  }>;
}

export interface GraphMotifTemplate {
  id: string;
  label?: string;
  roles: Record<string, {
    nodeTypes: string[];
    /** Exact JSON-scalar tests over aliases declared in graphMapping.node.attributes. */
    attributes?: Record<string, GraphJsonScalar>;
  }>;
  edges: Array<{
    sourceRole: string;
    targetRole: string;
    edgeType: string;
    /** Exact JSON-scalar tests over aliases declared in graphMapping.edge.attributes. */
    attributes?: Record<string, GraphJsonScalar>;
  }>;
  /** Typed relationships required to be absent under an explicit closed-world assumption. */
  absentEdges?: Array<{ sourceRole: string; targetRole: string; edgeType: string }>;
  /** Finite relation vocabulary over which the role assignment must be an induced subgraph. */
  inducedEdgeTypes?: string[];
  closedWorld?: boolean;
  symmetricRoles?: string[][];
  temporal?:
    | { semantics: "coValid" }
    | {
        semantics: "orderedByStart";
        strict?: boolean;
        /** Maximum elapsed time from the first to last edge start, in the declared unit. */
        maximumSpan?: { value: number; unit: GraphTemporalMetricUnit };
      };
}

export interface GraphCommunityConstraints {
  useEdgeWeights?: boolean;
  /** Positive exact rational resolution parameter used by modularity communities; defaults to 1. */
  resolution?: number;
  minCount?: number;
  maxCount?: number;
  /** Positive integer cost used only by the opt-in infeasibility diagnosis; omitted categories cost 1. */
  diagnosisCosts?: Partial<Record<
    "minimumCommunityCount" | "maximumCommunityCount" | "mustLink" | "cannotLink" | "attributeBound",
    number
  >>;
  mustLink?: Array<[string, string]>;
  cannotLink?: Array<[string, string]>;
  /** Per-community bounds over a value in the mapped node attributes. */
  attributeBounds?: Array<{
    attribute: string;
    value: string | number | boolean;
    minPerCommunity?: number;
    maxPerCommunity?: number;
  }>;
  /** Optional finite candidate edge edits for exact pair co-assignment counterfactuals. */
  topologyCounterfactuals?: CommunityTopologyCounterfactualConfig;
}

export interface GraphProvenanceScenario {
  id: string;
  label?: string;
  sources: Array<string | number | boolean>;
}

export interface GraphProvenanceScenarioConfig {
  scenarios: GraphProvenanceScenario[];
  unattributedEdges: "include" | "exclude";
  referenceMatching?: "any" | "all";
  /** Explicitly treats the configured finite scenario list as exhaustive possible graph worlds. */
  worldAssumption?: "finite-exhaustive-worlds";
}

export type GraphJsonScalar = string | number | boolean;

export interface GraphSignedTriadConfig {
  /** Alias declared in graphMapping.edge.attributes. */
  attribute: string;
  positiveValues: GraphJsonScalar[];
  negativeValues: GraphJsonScalar[];
  /** Optional exact edge type subset; omitted means every edge type is in scope. */
  edgeTypes?: string[];
}

export interface GraphContextualCliqueConfig {
  /** Mapped node types allowed in the returned focus group. */
  focusNodeTypes: string[];
  /** Mapped node types that may witness pairwise focus-node relations. */
  contextNodeTypes: string[];
  /** Exact mapped edge types allowed between focus and context nodes. */
  edgeTypes: string[];
  /** Minimum focus-group size; defaults to 3. */
  minimumSize?: number;
}

export interface GraphMotifCountConfig {
  /** Opts the exact motif counter into disjoint batches of this size (1–16). */
  partitionSize: number;
  /** Total wall-clock budget for the complete partitioned count; defaults to 30 minutes. */
  maxDurationMs?: number;
}

export interface GraphCounterfactualEdgeAddition {
  id: string;
  sourceNodeId: string | number;
  targetNodeId: string | number;
  edgeType: string;
  cost: number;
  /** Optional mapped metadata for candidate edges used by attribute-constrained motifs. */
  attributes?: Record<string, GraphJsonScalar>;
  validity?: { from: number | string; to: number | string };
}

export interface GraphCounterfactualConstraints {
  edgeAdditions?: GraphCounterfactualEdgeAddition[];
}

export interface GraphAnalysisConfig {
  motifs?: GraphMotifTemplate[];
  motifCount?: GraphMotifCountConfig;
  contextualClique?: GraphContextualCliqueConfig;
  communities?: GraphCommunityConstraints;
  counterfactuals?: GraphCounterfactualConstraints;
  provenanceScenarios?: GraphProvenanceScenarioConfig;
  signedTriads?: GraphSignedTriadConfig;
}

export interface NormalizedGraphNode extends Record<string, unknown> {
  id: string;
  sourceId?: string;
  label: string;
  type?: string;
  analysis?: Record<string, unknown>;
}

export interface NormalizedGraphLink extends Record<string, unknown> {
  source: string;
  target: string;
  sourceId?: string;
  sourceIdGenerated?: boolean;
  type?: unknown;
  analysis?: Record<string, unknown>;
}

export interface NormalizedGraph {
  nodes: NormalizedGraphNode[];
  links: NormalizedGraphLink[];
  schemaVersion: number;
  direction: GraphDirection;
  identity: EdgeIdentity;
  /** Explicit source unit for integer/numeric validity values, when the data declares one. */
  temporalNumericUnit?: GraphTemporalMetricUnit;
  capabilities: GraphCapabilities;
  diagnostics: GraphDiagnostic[];
  valid: boolean;
}

const SUPPORTED_SCHEMA_VERSIONS = new Set([1, 2]);
function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function canonicalJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalJsonValue);
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.keys(value).sort().map((key) => [key, canonicalJsonValue(value[key])])
  );
}

function edgeMetadataSignature(analysis: Record<string, unknown>): string {
  const metadata = { ...analysis };
  delete metadata.id;
  return JSON.stringify(canonicalJsonValue(metadata));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isGraphIdentifierScalar(value: unknown): boolean {
  return typeof value === "string" || typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
}

export function normalizeGraphId(value: unknown): string {
  return String(value ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function normalizeGraphLabel(value: unknown): string {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

export function getGraphEndpointId(endpoint: unknown): unknown {
  return endpoint !== null && typeof endpoint === "object"
    ? (endpoint as Record<string, unknown>).id
    : endpoint;
}

function jsonPathTokens(pathExpression: string): string[] {
  const expression = pathExpression.trim();
  if (!expression || expression === "$") return [];

  const withoutRoot = expression.startsWith("$")
    ? expression.slice(1).replace(/^\./, "")
    : expression;
  const tokens = withoutRoot.match(/[^.[\]]+|\[[^\]]*\]/g) ?? [];

  return tokens.map((token) => {
    if (!token.startsWith("[")) return token;
    const value = token.slice(1, -1).trim();
    if (value === "" || value === "*") return "*";
    if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
      return value.slice(1, -1);
    }
    return value;
  });
}

/** Resolves the JSONPath subset used by graph mappings. */
export function graphPathValues(root: unknown, pathExpression: string): unknown[] {
  const expression = pathExpression.trim();
  if (!expression) return [];
  if (expression === "$") return [root];

  let current: unknown[] = [root];

  for (const token of jsonPathTokens(expression)) {
    const next: unknown[] = [];

    for (const item of current) {
      if (token === "*") {
        if (Array.isArray(item)) next.push(...item);
        else if (item !== undefined && item !== null) next.push(item);
        continue;
      }

      if (/^\d+$/.test(token) && Array.isArray(item)) {
        const value = item[Number(token)];
        if (value !== undefined && value !== null) next.push(value);
        continue;
      }

      const candidates = Array.isArray(item) ? item : [item];
      for (const candidate of candidates) {
        if (candidate === null || typeof candidate !== "object") continue;
        if (!Object.prototype.hasOwnProperty.call(candidate, token)) continue;
        const value = (candidate as Record<string, unknown>)[token];
        if (Array.isArray(value)) next.push(...value);
        else if (value !== undefined && value !== null) next.push(value);
      }
    }

    current = next;
  }

  return current.flat(Infinity).filter((value) => value !== undefined && value !== null);
}

function firstMappedValue(
  record: unknown,
  fieldPath: string | undefined,
  fallback: unknown
): unknown {
  if (!fieldPath) return fallback;
  return graphPathValues(record, fieldPath)[0];
}

function mappedStrings(record: unknown, paths: string[] | undefined): string[] {
  if (!Array.isArray(paths)) return [];

  return [...new Set(paths.flatMap((path) => graphPathValues(record, path))
    .map((value) => String(value).trim())
    .filter(Boolean))];
}

function capability(
  configured: boolean,
  present: boolean,
  reasonWhenMissing: string
): CapabilityStatus {
  if (!configured) {
    return { available: false, configured: false, reason: reasonWhenMissing };
  }
  if (!present) {
    return { available: false, configured: true, reason: reasonWhenMissing };
  }
  return { available: true, configured: true };
}

function isFiniteScalar(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string" || value.trim() === "") return false;
  const numericValue = Number(value);
  return Number.isFinite(numericValue);
}

const MAX_ASP_INTEGER = 9_223_372_036_854_775_807n;

/** Encodes finite decimal values exactly because ASP numeric terms are integers. */
function aspNumericTerm(value: unknown): string | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const text = String(value).trim();
  const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(text);
  if (!match) return null;

  const sign = match[1] === "-" ? -1n : 1n;
  const fraction = match[3] ?? match[4] ?? "";
  const exponent = Number(match[5] ?? 0);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 1000) return null;

  let numerator = sign * BigInt(`${match[2] ?? "0"}${fraction}` || "0");
  let denominator = 10n ** BigInt(fraction.length);
  if (exponent > 0) numerator *= 10n ** BigInt(exponent);
  if (exponent < 0) denominator *= 10n ** BigInt(-exponent);

  const absNumerator = numerator < 0n ? -numerator : numerator;
  let left = absNumerator;
  let right = denominator;
  while (right !== 0n) [left, right] = [right, left % right];
  const divisor = left || 1n;
  numerator /= divisor;
  denominator /= divisor;

  if (numerator > MAX_ASP_INTEGER || numerator < -MAX_ASP_INTEGER || denominator > MAX_ASP_INTEGER) {
    return null;
  }
  return denominator === 1n
    ? String(numerator)
    : `decimal(${numerator},${denominator})`;
}

function unorderedPairKey(source: string, target: string): string {
  return source < target
    ? `${source}\u0000${target}`
    : `${target}\u0000${source}`;
}

function orderedPairKey(source: string, target: string): string {
  return `${source}\u0000${target}`;
}

function positiveSafeInteger(value: unknown): number | null {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0 ? value : null;
  if (typeof value !== "string" || !/^\+?\d+$/.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Checks the costs actually needed by a node-separator query's removable domain. */
export function checkNodeRemovalCostCapabilityForCandidates(
  configuredCapability: CapabilityStatus | undefined,
  nodes: readonly NormalizedGraphNode[],
  group = "",
  protectedNodeIds: readonly (string | undefined)[] = [],
  getGroups: (node: NormalizedGraphNode) => readonly string[] = (node) =>
    Array.isArray(node.analysis?.groups) ? node.analysis.groups.map(String) : []
): CapabilityStatus {
  if (!configuredCapability?.configured) {
    return configuredCapability ?? {
      available: false,
      configured: false,
      reason: "In Data → Optional fields and attributes, map a removal cost to the candidate nodes."
    };
  }

  const protectedIds = new Set(protectedNodeIds.filter(Boolean).map(String));
  const candidates = nodes.filter((node) =>
    !protectedIds.has(node.id) &&
    (!group || getGroups(node).some((candidateGroup) => String(candidateGroup).trim() === group))
  );
  const invalidCostIds: string[] = [];
  let totalCost = 0;
  let totalCostIsSafe = true;

  for (const node of candidates) {
    const cost = positiveSafeInteger(node.analysis?.removalCost);
    if (cost === null) {
      invalidCostIds.push(node.id);
      continue;
    }
    if (!Number.isSafeInteger(totalCost + cost)) {
      totalCostIsSafe = false;
      break;
    }
    totalCost += cost;
  }

  const reasons: string[] = [];
  if (invalidCostIds.length > 0) {
    reasons.push(`map a positive integer cost for every removable candidate node (${invalidCostIds.join(", ")})`);
  }
  if (!totalCostIsSafe) {
    reasons.push("the sum of the costs of the removable candidate nodes must fall within the safe integer range");
  }

  return {
    available: reasons.length === 0,
    configured: true,
    ...(reasons.length > 0 ? { reason: reasons.join("; ") } : {})
  };
}

/**
 * Lists the nodes or edges that lack a valid value for a mapped capability, so that the
 * warning can name them. Returns null for capabilities that are not checked element by element.
 */
function findIncompleteCapabilityElements(
  capability: string,
  nodes: NormalizedGraphNode[],
  rawEdges: unknown[],
  edgeMapping: GraphFieldMapping
): { ids: string[]; total: number } | null {
  const nodeName = (node: NormalizedGraphNode) => String(node.label ?? node.id);
  const nodeCheck: Record<string, (node: NormalizedGraphNode) => boolean> = {
    nodeTypes: (node) => Boolean(node.analysis?.type),
    nodeRoles: (node) => Array.isArray(node.analysis?.roles) && (node.analysis?.roles as unknown[]).length > 0,
    nodeGroups: (node) => Array.isArray(node.analysis?.groups) && (node.analysis?.groups as unknown[]).length > 0,
    nodeRemovalCosts: (node) => positiveSafeInteger(node.analysis?.removalCost) !== null
  };
  if (nodeCheck[capability]) {
    return { ids: nodes.filter((node) => !nodeCheck[capability](node)).map(nodeName), total: nodes.length };
  }
  const edgeName = (edge: unknown, index: number) => {
    const values = edgeMapping.idField ? graphPathValues(edge, edgeMapping.idField) : [];
    return values.length === 1 && isGraphIdentifierScalar(values[0]) ? String(values[0]) : `edge ${index + 1}`;
  };
  const fromField = edgeMapping.validity?.fromField;
  const toField = edgeMapping.validity?.toField;
  const edgeCheck: Record<string, (edge: unknown) => boolean> = {
    edgeTypes: (edge) => String(firstMappedValue(edge, edgeMapping.typeField, undefined) ?? "").trim() !== "",
    edgeIntervals: (edge) => {
      const from = parseGraphTemporalValue(firstMappedValue(edge, fromField, undefined));
      const to = parseGraphTemporalValue(firstMappedValue(edge, toField, undefined));
      return from !== null && to !== null && from.domain === to.domain && from.value <= to.value;
    },
    edgeWeights: (edge) => aspNumericTerm(firstMappedValue(edge, edgeMapping.weightField, undefined)) !== null,
    edgeProvenance: (edge) =>
      (normalizeProvenanceReferences(graphPathValues(edge, edgeMapping.provenanceField ?? ""))?.length ?? 0) > 0
  };
  if (edgeCheck[capability]) {
    return {
      ids: rawEdges.flatMap((edge, index) => edgeCheck[capability](edge) ? [] : [edgeName(edge, index)]),
      total: rawEdges.length
    };
  }
  return null;
}

function makeCapabilities(
  schemaVersion: number,
  nodeMapping: GraphFieldMapping,
  edgeMapping: GraphFieldMapping,
  nodes: NormalizedGraphNode[],
  rawEdges: unknown[],
  links: NormalizedGraphLink[],
  edgeDirection: GraphDirection,
  edgeIdentity: EdgeIdentity,
  weightedCommunitiesRequested: boolean
): GraphCapabilities {
  const nodeTypesComplete = nodes.length > 0 && nodes.every((node) => Boolean(node.analysis?.type));
  const nodeRolesComplete = nodes.length > 0 && nodes.every((node) => {
    const roles = node.analysis?.roles;
    return Array.isArray(roles) && roles.length > 0;
  });
  const nodeGroupsComplete = nodes.length > 0 && nodes.every((node) => {
    const groups = node.analysis?.groups;
    return Array.isArray(groups) && groups.length > 0;
  });
  let totalMappedNodeRemovalCost = 0;
  const nodeRemovalCostsComplete = Boolean(nodeMapping.removalCostField) && nodes.length > 0 && nodes.every((node) => {
    const cost = positiveSafeInteger(node.analysis?.removalCost);
    if (cost === null || !Number.isSafeInteger(totalMappedNodeRemovalCost + cost)) return false;
    totalMappedNodeRemovalCost += cost;
    return true;
  });

  const edgeTypes = rawEdges.map((edge) => firstMappedValue(edge, edgeMapping.typeField, undefined));
  const edgeTypesComplete = edgeTypes.length > 0 && edgeTypes.every((value) => String(value ?? "").trim() !== "");
  const fromField = edgeMapping.validity?.fromField;
  const toField = edgeMapping.validity?.toField;
  const intervalDomains = new Set<"integer" | "date">();
  const intervalsComplete = Boolean(fromField && toField) && rawEdges.length > 0 && rawEdges.every((edge) => {
    const from = parseGraphTemporalValue(firstMappedValue(edge, fromField, undefined));
    const to = parseGraphTemporalValue(firstMappedValue(edge, toField, undefined));
    if (from === null || to === null || from.domain !== to.domain || from.value > to.value) return false;
    intervalDomains.add(from.domain);
    return true;
  }) && intervalDomains.size === 1;
  const weightsComplete = Boolean(edgeMapping.weightField) && rawEdges.length > 0 && rawEdges.every((edge) =>
    aspNumericTerm(firstMappedValue(edge, edgeMapping.weightField, undefined)) !== null
  );
  let totalMappedRemovalCost = 0;
  const removalCostsComplete = Boolean(edgeMapping.removalCostField) && links.length > 0 && links.every((link) => {
    const cost = positiveSafeInteger(link.analysis?.removalCost);
    if (cost === null || !Number.isSafeInteger(totalMappedRemovalCost + cost)) return false;
    totalMappedRemovalCost += cost;
    return true;
  });
  const confidenceRange = edgeMapping.confidenceRange ?? DEFAULT_EDGE_CONFIDENCE_RANGE;
  const confidenceComplete = Boolean(edgeMapping.confidenceField) && rawEdges.length > 0 && rawEdges.every((edge) => {
    const rawValue = firstMappedValue(edge, edgeMapping.confidenceField, Number.NaN);
    const value = Number(rawValue);
    return aspNumericTerm(rawValue) !== null && Number.isFinite(value) &&
      value >= confidenceRange.min && value <= confidenceRange.max;
  });
  const provenanceComplete = Boolean(edgeMapping.provenanceField) && rawEdges.length > 0 && rawEdges.every((edge) =>
    (normalizeProvenanceReferences(graphPathValues(edge, edgeMapping.provenanceField ?? ""))?.length ?? 0) > 0
  );
  const edgeIds = links.map((link) => asRecord(link.analysis).id);
  const mappedEdgeIdsComplete = Boolean(edgeMapping.idField) && rawEdges.length > 0 && rawEdges.every((edge) => {
    const values = graphPathValues(edge, edgeMapping.idField!);
    return values.length === 1 && isGraphIdentifierScalar(values[0]) && String(values[0]).trim() !== "";
  });
  const mappedEdgeIdsUnique = new Set(edgeIds.map((value) => String(value ?? ""))).size === edgeIds.length;

  return {
    undirectedAdjacency: capability(
      edgeDirection === "undirected",
      edgeDirection === "undirected",
      "Set «Direction» to «Undirected» in Data → Quick mapping."
    ),
    directedEdges: capability(
      schemaVersion === 2 && edgeMapping.direction === "directed",
      schemaVersion === 2 && edgeDirection === "directed",
      "In Data → Quick mapping, declare the edges as directed."
    ),
    nodeTypes: capability(
      schemaVersion === 2 && Boolean(nodeMapping.typeField),
      nodeTypesComplete,
      "In Data → Quick mapping, map the field that contains the type of each node."
    ),
    nodeRoles: capability(
      schemaVersion === 2 && Boolean(nodeMapping.roleField),
      nodeRolesComplete,
      "In Data → Optional fields and attributes, map the field that contains the role of each node."
    ),
    nodeGroups: capability(
      schemaVersion === 2 && Boolean(nodeMapping.groupFields?.length),
      nodeGroupsComplete,
      "In Data → Quick mapping, map the field that contains the group of each node."
    ),
    nodeAttributes: capability(
      schemaVersion === 2 && Boolean(Object.keys(nodeMapping.attributes ?? {}).length),
      schemaVersion === 2 && Boolean(Object.keys(nodeMapping.attributes ?? {}).length),
      "In Data → Optional fields and attributes, add the node attributes required by the analysis."
    ),
    nodeRemovalCosts: capability(
      schemaVersion === 2 && Boolean(nodeMapping.removalCostField),
      nodeRemovalCostsComplete,
      "In Data → Optional fields and attributes, map a positive integer removal cost to every node required by the cut."
    ),
    edgeTypes: capability(
      schemaVersion === 2 && Boolean(edgeMapping.typeField),
      edgeTypesComplete,
      "In Data → Quick mapping, map the field that contains the type of each edge."
    ),
    edgeAttributes: capability(
      schemaVersion === 2 && Boolean(Object.keys(edgeMapping.attributes ?? {}).length),
      schemaVersion === 2 && Boolean(Object.keys(edgeMapping.attributes ?? {}).length),
      "In Data → Optional fields and attributes, add the edge attributes required by the analysis."
    ),
    edgeIntervals: capability(
      schemaVersion === 2 && Boolean(fromField && toField),
      intervalsComplete,
      "In Data → Optional fields and attributes, map the start and end of each edge; the intervals must be valid and use the same time domain."
    ),
    edgeWeights: capability(
      schemaVersion === 2 && Boolean(edgeMapping.weightField),
      weightsComplete,
      "In Data → Optional fields and attributes, map a numeric weight value to each edge."
    ),
    modularityWeights: capability(
      weightedCommunitiesRequested && schemaVersion === 2 && Boolean(edgeMapping.weightField),
      (() => {
        if (!edgeMapping.weightField || links.length === 0) return false;
        const scaled = scaleNonNegativeDecimalWeights(links.map((link) => link.analysis?.weight));
        return scaled.ok && scaled.value.total > 0;
      })(),
      "For weighted modularity, map non-negative weights to the edges: the total must be positive and exactly normalizable."
    ),
    edgeRemovalCosts: capability(
      schemaVersion === 2 && Boolean(edgeMapping.removalCostField),
      removalCostsComplete,
      "In Data → Optional fields and attributes, map a positive integer removal cost to each edge."
    ),
    edgeConfidence: {
      ...capability(
        schemaVersion === 2 && Boolean(edgeMapping.confidenceField),
        confidenceComplete,
        "In Data → Optional fields and attributes, map a numeric confidence within the configured range to each edge (0 to 1 if not specified)."
      ),
      range: confidenceRange
    },
    edgeProvenance: capability(
      schemaVersion === 2 && Boolean(edgeMapping.provenanceField),
      provenanceComplete,
      "In Data → Optional fields and attributes, map at least one source to each edge."
    ),
    edgeIdentity: capability(
      schemaVersion === 2 && edgeIdentity === "multigraph" && Boolean(edgeMapping.idField),
      schemaVersion === 2 && edgeIdentity === "multigraph" && mappedEdgeIdsComplete && mappedEdgeIdsUnique,
      "To preserve parallel edges, choose «Keep every record» and map a unique ID to each edge in Data → Quick mapping."
    )
  };
}

export function checkGraphTaskRequirements(
  capabilities: GraphCapabilities,
  requiredCapabilities: GraphCapabilityId[]
): { available: boolean; missing: GraphCapabilityId[]; reasons: string[] } {
  const missing = requiredCapabilities.filter((name) => !capabilities[name]?.available);
  const reasons = missing.map((name) => capabilities[name]?.reason ?? `unknown capability: ${name}`);
  return { available: missing.length === 0, missing, reasons };
}

export function getGraphTaskRequirements(task: string, direction?: GraphDirection): GraphCapabilityId[] | null {
  return resolveGraphTaskRequirements(task, { direction });
}

/** Decodes the reversible marker encoding used for control characters inside ASP strings. */
export function decodeAspStringPayload(value: string): string {
  let decoded = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== "~" || index + 1 >= value.length) {
      decoded += value[index];
      continue;
    }

    if (value[index + 1] === "~") {
      decoded += "~";
      index += 1;
      continue;
    }

    const encodedControl = /^x([0-9a-fA-F]{4})$/.exec(value.slice(index + 1, index + 6));
    if (encodedControl) {
      decoded += String.fromCharCode(Number.parseInt(encodedControl[1], 16));
      index += 5;
      continue;
    }

    decoded += value[index];
  }
  return decoded;
}

/** Serializes strings for clingo and encodes control characters without losing distinctions. */
export function escapeAspString(value: unknown): string {
  let escaped = "";
  for (const character of String(value ?? "")) {
    const code = character.charCodeAt(0);
    if (character === "~") escaped += "~~";
    else if (character === "\\") escaped += "\\\\";
    else if (character === '"') escaped += '\\"';
    else if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
      escaped += `~x${code.toString(16).toUpperCase().padStart(4, "0")}`;
    } else escaped += character;
  }

  return `"${escaped}"`;
}

export type CliqueMode = "maximal" | "all" | "maximum";

export function buildCliqueProgram(
  mode: CliqueMode,
  group: string,
  explanation: { enabled?: boolean; includeEdgeRecords?: boolean } = {}
): string {
  const domain = group ? "valid" : "node";
  const lines: string[] = [];

  if (group) lines.push(`valid(V) :- node(V), group(V, ${escapeAspString(group)}).`, "");

  lines.push(
    `{ in(V) : ${domain}(V) }.`,
    "",
    ":- in(U), in(V), U < V, not edge(U,V)."
  );

  if (mode === "maximal") {
    lines.push(
      "",
      `out(W) :- ${domain}(W), in(V), V != W, not edge(W,V).`,
      `:- ${domain}(W), not in(W), not out(W).`
    );
  } else {
    lines.push("", "#maximize { 1,V : in(V) }.");
  }

  lines.push("");
  if (explanation.enabled) {
    if (explanation.includeEdgeRecords) {
      lines.push(
        "clique_edge_support(U,V,E) :- in(U), in(V), U < V, edge_record(E), edge_source(E,U), edge_target(E,V).",
        "clique_edge_support(U,V,E) :- in(U), in(V), U < V, edge_record(E), edge_source(E,V), edge_target(E,U).",
        "#show clique_edge_support/3."
      );
    } else {
      lines.push(
        "clique_edge_support(U,V) :- in(U), in(V), U < V, edge(U,V).",
        "#show clique_edge_support/2."
      );
    }
  }
  lines.push("#show in/1.");
  return lines.join("\n");
}

export function getCliqueModeOptions(mode: CliqueMode): string[] {
  if (mode === "all") return ["--opt-mode=enum"];
  if (mode === "maximum") return ["--opt-mode=optN"];
  return [];
}

export function parseWitnessCliques(
  witnesses: unknown,
  reverseIndex: Record<number, string>,
  minimumCliqueSize = 3
): string[][] {
  return parseWitnessCliqueResults(witnesses, reverseIndex, reverseIndex, {}, {}, minimumCliqueSize)
    .map((result) => result.nodeIds);
}

export interface CliqueSupportingEdge {
  sourceNodeId: string;
  targetNodeId: string;
  edgeId?: string;
  edgeIdGenerated?: boolean;
}

export interface CliqueWitnessResult {
  nodeIds: string[];
  supportingEdges: CliqueSupportingEdge[];
}

/** Parses each clique with the ASP edge records that witness its pairwise adjacency. */
export function parseWitnessCliqueResults(
  witnesses: unknown,
  reverseIndex: Record<number, string>,
  reverseSourceIndex: Record<number, string> = reverseIndex,
  reverseEdgeIndex: Record<number, string> = {},
  reverseGeneratedEdgeIndex: Record<number, boolean> = {},
  minimumCliqueSize = 3
): CliqueWitnessResult[] {
  const seen = new Set<string>();
  const cliques: CliqueWitnessResult[] = [];

  for (const witness of Array.isArray(witnesses) ? witnesses : []) {
    const value = asRecord(witness).Value;
    const atoms = (Array.isArray(value) ? value : [])
      .filter((atom): atom is string => typeof atom === "string");
    const members = atoms
      .map((atom) => /^in\((\d+)\)$/.exec(atom))
      .filter((match): match is RegExpExecArray => Boolean(match))
      .map((match) => reverseIndex[Number(match[1])])
      .filter((id): id is string => Boolean(id));

    if (!Number.isSafeInteger(minimumCliqueSize) || minimumCliqueSize < 0 || members.length < minimumCliqueSize) continue;
    const key = [...members].sort().join("\u0000");
    if (seen.has(key)) continue;
    seen.add(key);

    const supportingEdges: CliqueSupportingEdge[] = [];
    const seenEdges = new Set<string>();
    for (const atom of atoms) {
      const mappedRecord = /^clique_edge_support\((\d+),(\d+),(\d+)\)$/.exec(atom);
      const mappedPair = /^clique_edge_support\((\d+),(\d+)\)$/.exec(atom);
      const match = mappedRecord ?? mappedPair;
      if (!match) continue;
      const sourceIndex = Number(match[1]);
      const targetIndex = Number(match[2]);
      const sourceNodeId = reverseSourceIndex[sourceIndex] ?? reverseIndex[sourceIndex];
      const targetNodeId = reverseSourceIndex[targetIndex] ?? reverseIndex[targetIndex];
      if (!sourceNodeId || !targetNodeId) continue;
      const edgeId = mappedRecord ? reverseEdgeIndex[Number(mappedRecord[3])] : undefined;
      const edgeKey = `${sourceNodeId}\u0000${targetNodeId}\u0000${edgeId ?? ""}`;
      if (seenEdges.has(edgeKey)) continue;
      seenEdges.add(edgeKey);
      supportingEdges.push({
        sourceNodeId,
        targetNodeId,
        ...(edgeId ? {
          edgeId,
          ...(reverseGeneratedEdgeIndex[Number(mappedRecord?.[3])] === true ? { edgeIdGenerated: true } : {})
        } : {})
      });
    }
    supportingEdges.sort((left, right) =>
      left.sourceNodeId.localeCompare(right.sourceNodeId) ||
      left.targetNodeId.localeCompare(right.targetNodeId) ||
      (left.edgeId ?? "").localeCompare(right.edgeId ?? "")
    );
    cliques.push({ nodeIds: members, supportingEdges });
  }

  return cliques;
}

export function selectMaximumCliques(cliques: string[][]): string[][] {
  if (cliques.length === 0) return [];
  const maximumSize = Math.max(...cliques.map((clique) => clique.length));
  return cliques.filter((clique) => clique.length === maximumSize);
}

function aspValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "true" : "false";
  const numericTerm = aspNumericTerm(value);
  if (numericTerm !== null) return numericTerm;
  return escapeAspString(value);
}

/** Serializes a configured primitive repair value using the graph fact conventions. */
export function serializeAspRepairValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("The candidate value must be a finite number");
    const numericTerm = aspNumericTerm(value);
    if (numericTerm === null) throw new TypeError("The candidate numeric value cannot be represented in ASP");
    return numericTerm;
  }
  if (typeof value === "string") return aspValue(value);
  throw new TypeError("The candidate value must be a string, a finite number or a boolean");
}

/**
 * ASP time values are order/equality tokens, not quantities. Compact ranks keep
 * ISO dates and large integer timelines inside clingo's signed 32-bit range.
 */
export interface AspTemporalEncoding {
  /** Common graph-time domain. Null means no usable values or mixed integer/date domains. */
  domain: "integer" | "date" | null;
  encode(value: unknown): number | null;
  decode(value: number): number | undefined;
  /** Encodes elapsed time from the earliest mapped value without losing differences. */
  encodeMetric(value: unknown, unit: GraphTemporalMetricUnit): number | null;
  /** True only if every mapped time can be represented exactly in the requested unit. */
  metricAvailable(unit: GraphTemporalMetricUnit): boolean;
  /** Unit declared for integer/numeric values; undefined means their physical unit is unknown. */
  numericUnit: GraphTemporalMetricUnit | undefined;
}

function temporalEncodingKey(value: { value: number; domain: "integer" | "date" }): string {
  return `${value.domain}:${value.value}`;
}

export function createAspTemporalEncoding(
  values: readonly unknown[],
  numericUnit?: GraphTemporalMetricUnit
): AspTemporalEncoding {
  if (numericUnit !== undefined && !isGraphTemporalMetricUnit(numericUnit)) {
    throw new TypeError("The numeric time unit must be milliseconds, seconds, minutes, hours or days");
  }
  const unique = new Map<string, { value: number; domain: "integer" | "date" }>();
  for (const value of values) {
    const parsed = parseGraphTemporalValue(value);
    if (parsed) unique.set(temporalEncodingKey(parsed), parsed);
  }

  const ordered = [...unique.values()].sort((left, right) =>
    left.domain === right.domain
      ? left.value - right.value
      : left.domain.localeCompare(right.domain)
  );
  if (ordered.length > 2_147_483_647) {
    throw new RangeError("The graph contains too many distinct time values for the clingo ASP encoding");
  }

  const encodedByKey = new Map<string, number>();
  const decodedByRank = new Map<number, number>();
  const domains = new Set([...unique.values()].map((value) => value.domain));
  const domain = domains.size === 1 ? [...domains][0] : null;
  const identityIntegerEncoding = ordered.length > 0 && ordered.every((value) =>
    value.domain === "integer" && value.value >= -2_147_483_648 && value.value <= 2_147_483_647
  );
  const metricUnitFactor: Record<GraphTemporalMetricUnit, bigint> = {
    milliseconds: 1n,
    seconds: 1_000n,
    minutes: 60_000n,
    hours: 3_600_000n,
    days: 86_400_000n
  };
  const encodeParsedMetric = (
    parsed: { value: number; domain: "integer" | "date" },
    unit: GraphTemporalMetricUnit
  ): number | null => {
    if (!parsed || domain === null || parsed.domain !== domain) return null;
    const origin = ordered[0]?.value;
    if (origin === undefined) return null;
    const difference = parsed.value - origin;
    if (!Number.isSafeInteger(difference) || difference < 0) return null;
    if (domain === "integer" && numericUnit === undefined) return null;
    const sourceFactor = domain === "date" ? 1n : metricUnitFactor[numericUnit!];
    const scaledDifference = BigInt(difference) * sourceFactor;
    const targetFactor = metricUnitFactor[unit];
    if (scaledDifference % targetFactor !== 0n) return null;
    const metric = scaledDifference / targetFactor;
    return metric >= 0n && metric <= 2_147_483_647n ? Number(metric) : null;
  };
  const encodeMetric = (value: unknown, unit: GraphTemporalMetricUnit): number | null => {
    const parsed = parseGraphTemporalValue(value);
    return parsed ? encodeParsedMetric(parsed, unit) : null;
  };
  ordered.forEach((parsed, index) => {
    const rank = index + 1;
    encodedByKey.set(temporalEncodingKey(parsed), rank);
    decodedByRank.set(rank, parsed.value);
  });

  return {
    domain,
    encode(value: unknown): number | null {
      const parsed = parseGraphTemporalValue(value);
      if (!parsed) return null;
      if (identityIntegerEncoding) return parsed.domain === "integer" ? parsed.value : null;
      return encodedByKey.get(temporalEncodingKey(parsed)) ?? null;
    },
    decode(value: number): number | undefined {
      if (identityIntegerEncoding) return Number.isInteger(value) ? value : undefined;
      return decodedByRank.get(value);
    },
    encodeMetric,
    numericUnit,
    metricAvailable(unit: GraphTemporalMetricUnit): boolean {
      return ordered.length > 0 && ordered.every((value) => encodeParsedMetric(value, unit) !== null);
    }
  };
}

export interface AspFactBundle {
  facts: string;
  reverseIndex: Record<number, string>;
  reverseSourceIndex: Record<number, string>;
  reverseEdgeIndex: Record<number, string>;
  reverseGeneratedEdgeIndex: Record<number, boolean>;
  indexByNodeId: Map<string, number>;
  temporalEncoding: AspTemporalEncoding;
}

export interface AspFactSerializationOptions {
  /** Provenance is descriptive in current tasks and can be omitted from runtime grounding. */
  includeEdgeProvenance?: boolean;
  /** Exact invalid temporal scalars are needed only by opt-in interval repair candidates. */
  includeRawTemporalValues?: boolean;
  /** Extra valid times that must share ranks with graph times, such as repair candidates. */
  additionalTemporalValues?: readonly unknown[];
  /** Reuse one encoding when graph facts and candidate facts are compiled together. */
  temporalEncoding?: AspTemporalEncoding;
  /** Emits compact metric-time lookup facts only for units used by configured span queries. */
  temporalMetricUnits?: readonly GraphTemporalMetricUnit[];
  /** Declares the source unit for integer/numeric validity values. */
  numericTimeUnit?: GraphTemporalMetricUnit;
  /** Groups ground atoms and derives redundant edge relations to reduce the WASM input. */
  compact?: boolean;
}

const COMPACT_ASP_FACT_BATCH_SIZE = 256;

function splitAspFactArguments(value: string): string[] {
  const argumentsList: string[] = [];
  let argumentStart = 0;
  let quoted = false;
  let escaped = false;
  let nestedDepth = 0;

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (quoted) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') quoted = false;
      continue;
    }
    if (character === '"') quoted = true;
    else if (character === "(") nestedDepth += 1;
    else if (character === ")") nestedDepth -= 1;
    else if (character === "," && nestedDepth === 0) {
      argumentsList.push(value.slice(argumentStart, index));
      argumentStart = index + 1;
    }
  }

  argumentsList.push(value.slice(argumentStart));
  return argumentsList;
}

function compactAspFacts(
  lines: string[],
  graphDirection: "directed" | "undirected",
  includeMappedEdgeRelations: boolean
): string[] {
  const groups = new Map<string, { predicate: string; tuples: string[] }>();
  const renderGroups = () => [...groups.values()].flatMap(({ predicate, tuples }) => {
    const statements: string[] = [];
    for (let index = 0; index < tuples.length; index += COMPACT_ASP_FACT_BATCH_SIZE) {
      statements.push(`${predicate}(${tuples.slice(index, index + COMPACT_ASP_FACT_BATCH_SIZE).join(";")}).`);
    }
    return statements;
  });

  if (!includeMappedEdgeRelations) {
    for (const line of lines) {
      const match = /^([a-z][a-z_0-9]*)\((.*)\)\.$/.exec(line);
      if (!match) throw new TypeError("The ASP serializer produced a non-compact fact");
      const [, predicate, tuple] = match;
      const key = `${predicate}/${splitAspFactArguments(tuple).length}`;
      const group = groups.get(key) ?? { predicate, tuples: [] };
      group.tuples.push(tuple);
      groups.set(key, group);
    }
    return renderGroups();
  }

  const sources = new Map<string, string>();
  const targets = new Map<string, string>();
  const edgeTypes: string[] = [];

  const add = (predicate: string, tuple: string) => {
    const arity = splitAspFactArguments(tuple).length;
    const key = `${predicate}/${arity}`;
    const group = groups.get(key) ?? { predicate, tuples: [] };
    group.tuples.push(tuple);
    groups.set(key, group);
  };

  for (const line of lines) {
    const match = /^([a-z][a-z_0-9]*)\((.*)\)\.$/.exec(line);
    if (!match) throw new TypeError("The ASP serializer produced a non-compact fact");
    const [, predicate, tuple] = match;
    const args = splitAspFactArguments(tuple);
    if (predicate === "edge_source") {
      sources.set(args[0], args[1]);
    } else if (predicate === "edge_target") {
      targets.set(args[0], args[1]);
    } else if (["edge", "edge_record", "edge_direction"].includes(predicate)) {
      continue;
    } else if (predicate === "edge_type") {
      edgeTypes.push(args[1]);
      add(predicate, tuple);
    } else {
      add(predicate, tuple);
    }
  }

  for (const [record, source] of sources) {
    const target = targets.get(record);
    if (target === undefined) {
      throw new TypeError(`The fact edge_source(${record},_) has no matching edge_target fact`);
    }
    add("klique_edge_endpoints", `${record},${source},${target}`);
  }
  if (sources.size !== targets.size) {
    throw new TypeError("The edge_source and edge_target facts do not have the same number of edges");
  }

  const records = new Set(sources.keys());
  const distinctEdgeTypes = new Set(edgeTypes);
  const commonEdgeType = edgeTypes.length === records.size && distinctEdgeTypes.size === 1
    ? edgeTypes[0]
    : undefined;
  if (commonEdgeType !== undefined) groups.delete("edge_type/2");

  return [
    ...renderGroups(),
    "edge_record(E) :- klique_edge_endpoints(E,_,_).",
    "edge_source(E,U) :- klique_edge_endpoints(E,U,_).",
    "edge_target(E,V) :- klique_edge_endpoints(E,_,V).",
    "edge(U,V) :- klique_edge_endpoints(_,U,V).",
    ...(graphDirection === "undirected" ? ["edge(V,U) :- klique_edge_endpoints(_,U,V)."] : []),
    `edge_direction(E,${graphDirection}) :- edge_record(E).`,
    ...(commonEdgeType === undefined ? [] : [`edge_type(E,${commonEdgeType}) :- edge_record(E).`])
  ];
}

/** Serializes normalized graph data to the legacy facts plus explicitly mapped v2 facts. */
export function buildAspFactsFromGraph(
  graphInput: unknown,
  groupExtractor: (node: NormalizedGraphNode) => string[] = (node) =>
    Array.isArray(node.analysis?.groups) ? node.analysis.groups as string[] : [],
  options: AspFactSerializationOptions = {}
): AspFactBundle {
  const graph = asRecord(graphInput);
  const nodes = Array.isArray(graph.nodes) ? graph.nodes as NormalizedGraphNode[] : [];
  const links = Array.isArray(graph.links) ? graph.links as NormalizedGraphLink[] : [];
  const isVersion2 = graph.schemaVersion === 2;
  const graphDirection = graph.direction === "directed" ? "directed" : "undirected";
  const graphTemporalValues = links.flatMap((link) => {
    const validity = asRecord(asRecord(link.analysis).validity);
    return [validity.from, validity.to];
  });
  const declaredNumericUnit = options.numericTimeUnit ?? graph.temporalNumericUnit;
  const temporalEncoding = options.temporalEncoding ?? createAspTemporalEncoding([
    ...graphTemporalValues,
    ...(options.additionalTemporalValues ?? [])
  ], declaredNumericUnit as GraphTemporalMetricUnit | undefined);
  const indexByNodeId = new Map<string, number>();
  const reverseIndex: Record<number, string> = {};
  const reverseSourceIndex: Record<number, string> = {};
  const reverseEdgeIndex: Record<number, string> = {};
  const reverseGeneratedEdgeIndex: Record<number, boolean> = {};

  nodes.forEach((node, index) => {
    indexByNodeId.set(node.id, index + 1);
    reverseIndex[index + 1] = node.id;
    reverseSourceIndex[index + 1] = String(node.sourceId ?? node.id);
  });

  const lines: string[] = [];
  for (const index of indexByNodeId.values()) lines.push(`node(${index}).`);

  if (isVersion2) {
    for (const node of nodes) {
      const index = indexByNodeId.get(node.id);
      if (!index) continue;
      const analysis = asRecord(node.analysis);

      if (typeof analysis.type === "string" && analysis.type !== "") {
        lines.push(`node_type(${index},${escapeAspString(analysis.type)}).`);
      }
      if (Array.isArray(analysis.roles)) {
        for (const role of new Set(analysis.roles.map((value) => String(value).trim()).filter(Boolean))) {
          lines.push(`node_role(${index},${escapeAspString(role)}).`);
        }
      }
      const removalCost = positiveSafeInteger(analysis.removalCost);
      if (removalCost !== null) lines.push(`node_removal_cost(${index},${removalCost}).`);
      if (isRecord(analysis.attributes)) {
        for (const [name, value] of Object.entries(analysis.attributes)) {
          lines.push(`node_attribute(${index},${escapeAspString(name)},${aspValue(value)}).`);
        }
      }
    }
  }

  for (const node of nodes) {
    const index = indexByNodeId.get(node.id);
    if (!index) continue;
    const groups = [...new Set(groupExtractor(node).map((value) => String(value).trim()).filter(Boolean))];

    for (const group of groups) {
      lines.push(`group(${index},${escapeAspString(group)}).`);
      if (isVersion2) lines.push(`node_group(${index},${escapeAspString(group)}).`);
    }
  }

  let edgeRecordIndex = 0;
  for (const link of links) {
    const sourceId = normalizeGraphId(getGraphEndpointId(link.source));
    const targetId = normalizeGraphId(getGraphEndpointId(link.target));
    const source = indexByNodeId.get(sourceId);
    const target = indexByNodeId.get(targetId);
    if (!source || !target) continue;

    edgeRecordIndex += 1;
    if (graphDirection === "undirected") {
      lines.push(`edge(${source},${target}).`);
      lines.push(`edge(${target},${source}).`);
    } else {
      lines.push(`edge(${source},${target}).`);
    }

    if (!isVersion2) continue;

    const edge = asRecord(link.analysis);
    const record = edgeRecordIndex;
    reverseEdgeIndex[record] = String(link.sourceId ?? edge.id ?? `edge_${record}`);
    reverseGeneratedEdgeIndex[record] = link.sourceIdGenerated === true;
    lines.push(`edge_record(${record}).`);
    lines.push(`edge_source(${record},${source}).`);
    lines.push(`edge_target(${record},${target}).`);
    lines.push(`edge_direction(${record},${graphDirection}).`);

    if (edge.id !== undefined && String(edge.id).trim() !== "") {
      lines.push(`edge_id(${record},${escapeAspString(edge.id)}).`);
    }
    if (typeof edge.type === "string" && edge.type !== "") {
      lines.push(`edge_type(${record},${escapeAspString(edge.type)}).`);
    }

    const validity = asRecord(edge.validity);
    if (validity.from !== undefined) {
      const parsed = parseGraphTemporalValue(validity.from);
      const normalized = parsed ? temporalEncoding.encode(validity.from) : null;
      if (parsed && normalized === null) {
        throw new RangeError("The ASP temporal encoding does not contain a graph interval endpoint");
      }
      if (normalized === null) {
        lines.push(`edge_valid_from_invalid(${record}).`);
        lines.push(`edge_valid_from_raw(${record},${escapeAspString(validity.from)}).`);
        if (options.includeRawTemporalValues === true) {
          lines.push(`edge_valid_from_raw_exact(${record},${escapeAspString(JSON.stringify(validity.from))}).`);
        }
      } else {
        lines.push(`edge_valid_from(${record},${normalized}).`);
      }
    }
    if (validity.to !== undefined) {
      const parsed = parseGraphTemporalValue(validity.to);
      const normalized = parsed ? temporalEncoding.encode(validity.to) : null;
      if (parsed && normalized === null) {
        throw new RangeError("The ASP temporal encoding does not contain a graph interval endpoint");
      }
      if (normalized === null) {
        lines.push(`edge_valid_to_invalid(${record}).`);
        lines.push(`edge_valid_to_raw(${record},${escapeAspString(validity.to)}).`);
        if (options.includeRawTemporalValues === true) {
          lines.push(`edge_valid_to_raw_exact(${record},${escapeAspString(JSON.stringify(validity.to))}).`);
        }
      } else {
        lines.push(`edge_valid_to(${record},${normalized}).`);
      }
    }
    if (edge.weight !== undefined) lines.push(`edge_weight(${record},${aspValue(edge.weight)}).`);
    const removalCost = positiveSafeInteger(edge.removalCost);
    if (removalCost !== null) lines.push(`edge_removal_cost(${record},${removalCost}).`);
    if (edge.confidence !== undefined) lines.push(`edge_confidence(${record},${aspValue(edge.confidence)}).`);
    const provenanceValues = Array.isArray(edge.provenance)
      ? normalizeProvenanceReferences(edge.provenance) ?? []
      : edge.provenance !== undefined && String(edge.provenance).trim() !== ""
        ? [edge.provenance]
        : [];
    if (options.includeEdgeProvenance !== false) {
      for (const provenance of provenanceValues) {
        lines.push("edge_provenance(" + record + "," + escapeAspString(provenance) + ").");
      }
    }
    if (isRecord(edge.attributes)) {
      for (const [name, value] of Object.entries(edge.attributes)) {
        lines.push(`edge_attribute(${record},${escapeAspString(name)},${aspValue(value)}).`);
      }
    }
  }

  const temporalMetricUnits = [...new Set(options.temporalMetricUnits ?? [])];
  if (temporalMetricUnits.length > 0) {
    const metricFacts = new Set<string>();
    for (const value of [...graphTemporalValues, ...(options.additionalTemporalValues ?? [])]) {
      const timeIndex = temporalEncoding.encode(value);
      if (timeIndex === null) continue;
      for (const unit of temporalMetricUnits) {
        const metricValue = temporalEncoding.encodeMetric(value, unit);
        if (metricValue !== null) {
          metricFacts.add(`asp_time_metric(${escapeAspString(unit)},${timeIndex},${metricValue}).`);
        }
      }
    }
    lines.push(...metricFacts);
  }

  return {
    facts: lines.length > 0
      ? `${(options.compact ? compactAspFacts(lines, graphDirection, isVersion2) : lines).join("\n")}\n`
      : "",
    reverseIndex,
    reverseSourceIndex,
    reverseEdgeIndex,
    reverseGeneratedEdgeIndex,
    indexByNodeId,
    temporalEncoding
  };
}

/**
 * Normalizes the legacy nodes/edges input and, when schemaVersion 2 is explicit,
 * retains only those optional semantic fields declared in graphMapping.
 */
export function normalizeGraphData(
  graphInput: unknown,
  configInput: GraphMappingConfig | unknown = {}
): NormalizedGraph {
  const graph = asRecord(graphInput);
  const config = asRecord(configInput) as GraphMappingConfig & Record<string, unknown>;
  const diagnostics: GraphDiagnostic[] = [];
  const suppliedMapping = asRecord(config.graphMapping);
  const rawVersion = config.schemaVersion;
  const schemaVersion = rawVersion === undefined
    ? 1
    : typeof rawVersion === "number" ? rawVersion : Number.NaN;
  let valid = true;
  const rejectUnknownGraphProperties = (
    record: Record<string, unknown>,
    allowed: string[],
    location: string,
    code = "unknown-graph-mapping-property"
  ) => {
    const allowedProperties = new Set(allowed);
    for (const property of Object.keys(record)) {
      if (allowedProperties.has(property)) continue;
      valid = false;
      diagnostics.push({
        code,
        severity: "error",
        message: `${location}.${property} is not supported by schemaVersion 2; allowed properties: ${allowed.join(", ")}`
      });
    }
  };
  const inspectConfigRecord = (value: unknown, allowed: string[], location: string) => {
    if (isRecord(value)) {
      rejectUnknownGraphProperties(value, allowed, location, "unknown-graph-config-property");
    }
  };
  const inspectConfigRecordArray = (value: unknown, allowed: string[], location: string) => {
    if (!Array.isArray(value)) return;
    value.forEach((item, index) => {
      inspectConfigRecord(item, allowed, `${location}[${index}]`);
    });
  };

  if (!Number.isInteger(schemaVersion) || !SUPPORTED_SCHEMA_VERSIONS.has(schemaVersion)) {
    valid = false;
    diagnostics.push({
      code: "unsupported-schema-version",
      severity: "error",
      message: `schemaVersion ${String(rawVersion)} is not supported; available versions: 1 and 2`
    });
  }

  if (rawVersion === undefined && Object.keys(suppliedMapping).length > 0) {
    valid = false;
    diagnostics.push({
      code: "schema-version-required",
      severity: "error",
      message: "graphMapping requires schemaVersion: 2; the mapping was not applied"
    });
  }

  if (schemaVersion !== 2 && asRecord(config.graphAnalysis).provenanceScenarios !== undefined) {
    valid = false;
    diagnostics.push({
      code: "invalid-graph-config-value",
      severity: "error",
      message: "graphAnalysis.provenanceScenarios requires schemaVersion: 2"
    });
  }

  if (schemaVersion !== 2 && asRecord(config.graphAnalysis).signedTriads !== undefined) {
    valid = false;
    diagnostics.push({
      code: "invalid-graph-config-value",
      severity: "error",
      message: "graphAnalysis.signedTriads requires schemaVersion: 2"
    });
  }

  if (schemaVersion !== 2 && asRecord(config.graphAnalysis).motifCount !== undefined) {
    valid = false;
    diagnostics.push({
      code: "invalid-graph-config-value",
      severity: "error",
      message: "graphAnalysis.motifCount requires schemaVersion: 2"
    });
  }

  const mappingEnabled = schemaVersion === 2 && valid;
  if (mappingEnabled && config.graphMapping !== undefined && !isRecord(config.graphMapping)) {
    valid = false;
    diagnostics.push({
      code: "invalid-graph-mapping",
      severity: "error",
      message: "graphMapping must be a JSON object"
    });
  }

  const graphMapping = mappingEnabled ? suppliedMapping : {};
  const rawNodeMapping = asRecord(graphMapping.node);
  const rawEdgeMapping = asRecord(graphMapping.edge);

  if (mappingEnabled) {
    rejectUnknownGraphProperties(graphMapping, ["node", "edge"], "graphMapping");
    rejectUnknownGraphProperties(
      rawNodeMapping,
      ["idField", "labelField", "typeField", "roleField", "groupFields", "attributes", "removalCostField"],
      "graphMapping.node"
    );
    rejectUnknownGraphProperties(
      rawEdgeMapping,
      ["idField", "typeField", "sourceField", "targetField", "direction", "identity", "validity", "weightField", "removalCostField", "confidenceField", "confidenceRange", "provenanceField", "attributes"],
      "graphMapping.edge"
    );

    if (rawEdgeMapping.confidenceRange !== undefined) {
      if (!isRecord(rawEdgeMapping.confidenceRange)) {
        valid = false;
        diagnostics.push({
          code: "invalid-edge-confidence-range",
          severity: "error",
          message: "graphMapping.edge.confidenceRange must contain numeric min and max"
        });
      } else {
        const rawConfidenceRange = rawEdgeMapping.confidenceRange;
        rejectUnknownGraphProperties(rawConfidenceRange, ["min", "max"], "graphMapping.edge.confidenceRange", "unknown-graph-config-property");
        const min = rawConfidenceRange.min;
        const max = rawConfidenceRange.max;
        if (typeof min !== "number" || !Number.isFinite(min) ||
          typeof max !== "number" || !Number.isFinite(max) ||
          !(max > min) || !Number.isFinite(max - min)) {
          valid = false;
          diagnostics.push({
            code: "invalid-edge-confidence-range",
            severity: "error",
            message: "graphMapping.edge.confidenceRange requires finite min and max with min < max"
          });
        }
        if (typeof rawEdgeMapping.confidenceField !== "string" || rawEdgeMapping.confidenceField.trim() === "") {
          valid = false;
          diagnostics.push({
            code: "invalid-edge-confidence-range",
            severity: "error",
            message: "graphMapping.edge.confidenceRange requires confidenceField"
          });
        }
      }
    }

    if (config.graphIntegrity !== undefined && !isRecord(config.graphIntegrity)) {
      valid = false;
      diagnostics.push({
        code: "invalid-graph-integrity-config",
        severity: "error",
        message: "graphIntegrity must be a JSON object"
      });
    }
    if (config.graphAnalysis !== undefined && !isRecord(config.graphAnalysis)) {
      valid = false;
      diagnostics.push({
        code: "invalid-graph-analysis-config",
        severity: "error",
        message: "graphAnalysis must be a JSON object"
      });
    }

    const graphIntegrity = asRecord(config.graphIntegrity);
    inspectConfigRecord(graphIntegrity, [
      "requireNodeTypes", "requireEdgeTypes", "allowedNodeTypes", "allowedEdgeTypes", "requiredEdgeIntervals",
      "edgeTypeDomains", "requiredNodeAttributes", "requiredEdgeAttributes", "nodeAttributeDomains",
      "edgeAttributeDomains", "uniqueNodeAttributes", "uniqueEdgeAttributes", "repairSuggestions", "cardinalities"
    ], "graphIntegrity");
    inspectConfigRecordArray(graphIntegrity.edgeTypeDomains, ["edgeType", "sourceNodeTypes", "targetNodeTypes"], "graphIntegrity.edgeTypeDomains");
    inspectConfigRecordArray(graphIntegrity.requiredNodeAttributes, ["nodeType", "attributes"], "graphIntegrity.requiredNodeAttributes");
    inspectConfigRecordArray(graphIntegrity.requiredEdgeAttributes, ["edgeType", "attributes"], "graphIntegrity.requiredEdgeAttributes");
    inspectConfigRecordArray(graphIntegrity.nodeAttributeDomains, ["nodeType", "attribute", "allowedValues"], "graphIntegrity.nodeAttributeDomains");
    inspectConfigRecordArray(graphIntegrity.edgeAttributeDomains, ["edgeType", "attribute", "allowedValues"], "graphIntegrity.edgeAttributeDomains");
    inspectConfigRecordArray(graphIntegrity.uniqueNodeAttributes, ["nodeType", "attribute"], "graphIntegrity.uniqueNodeAttributes");
    inspectConfigRecordArray(graphIntegrity.uniqueEdgeAttributes, ["edgeType", "attribute"], "graphIntegrity.uniqueEdgeAttributes");
    inspectConfigRecordArray(graphIntegrity.cardinalities, ["nodeType", "edgeType", "incidence", "min", "max"], "graphIntegrity.cardinalities");

    const repairSuggestions = asRecord(graphIntegrity.repairSuggestions);
    inspectConfigRecord(repairSuggestions, [
      "removableEdges", "nodeAttributeValues", "edgeAttributeValues", "nodeAttributeReplacements",
      "edgeAttributeReplacements", "nodeTypeReplacements", "edgeTypeReplacements", "edgeIntervalReplacements"
    ], "graphIntegrity.repairSuggestions");
    inspectConfigRecordArray(repairSuggestions.removableEdges, ["edgeId", "cost"], "graphIntegrity.repairSuggestions.removableEdges");
    inspectConfigRecordArray(repairSuggestions.nodeAttributeValues, ["nodeId", "attribute", "value", "cost"], "graphIntegrity.repairSuggestions.nodeAttributeValues");
    inspectConfigRecordArray(repairSuggestions.edgeAttributeValues, ["edgeId", "attribute", "value", "cost"], "graphIntegrity.repairSuggestions.edgeAttributeValues");
    inspectConfigRecordArray(repairSuggestions.nodeAttributeReplacements, ["nodeId", "attribute", "expectedValue", "value", "cost"], "graphIntegrity.repairSuggestions.nodeAttributeReplacements");
    inspectConfigRecordArray(repairSuggestions.edgeAttributeReplacements, ["edgeId", "attribute", "expectedValue", "value", "cost"], "graphIntegrity.repairSuggestions.edgeAttributeReplacements");
    inspectConfigRecordArray(repairSuggestions.nodeTypeReplacements, ["nodeId", "expectedType", "newType", "cost"], "graphIntegrity.repairSuggestions.nodeTypeReplacements");
    inspectConfigRecordArray(repairSuggestions.edgeTypeReplacements, ["edgeId", "expectedType", "newType", "cost"], "graphIntegrity.repairSuggestions.edgeTypeReplacements");
    inspectConfigRecordArray(repairSuggestions.edgeIntervalReplacements, ["edgeId", "expectedFrom", "expectedTo", "from", "to", "cost"], "graphIntegrity.repairSuggestions.edgeIntervalReplacements");

    const graphAnalysis = asRecord(config.graphAnalysis);
    inspectConfigRecord(graphAnalysis, ["motifs", "motifCount", "contextualClique", "communities", "counterfactuals", "provenanceScenarios", "signedTriads"], "graphAnalysis");
    const mappedNodeAttributeAliases = new Set(Object.keys(asRecord(rawNodeMapping.attributes)));
    const mappedEdgeAttributeAliases = new Set(Object.keys(asRecord(rawEdgeMapping.attributes)));
    if (graphAnalysis.contextualClique !== undefined) {
      const path = "graphAnalysis.contextualClique";
      const contextualClique = asRecord(graphAnalysis.contextualClique);
      if (!isRecord(graphAnalysis.contextualClique)) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: `${path} must be an object`
        });
      } else {
        inspectConfigRecord(contextualClique, ["focusNodeTypes", "contextNodeTypes", "edgeTypes", "minimumSize"], path);
        if (schemaVersion !== 2) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path} requires schemaVersion: 2`
          });
        }
        if (typeof rawNodeMapping.typeField !== "string" || rawNodeMapping.typeField.trim() === "") {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path} requires graphMapping.node.typeField`
          });
        }
        if (typeof rawEdgeMapping.typeField !== "string" || rawEdgeMapping.typeField.trim() === "") {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path} requires graphMapping.edge.typeField`
          });
        }
        if (rawEdgeMapping.direction !== "undirected") {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path} requires graphMapping.edge.direction: 'undirected'`
          });
        }
        for (const key of ["focusNodeTypes", "contextNodeTypes", "edgeTypes"] as const) {
          const values = contextualClique[key];
          if (!Array.isArray(values) || values.length === 0 ||
            values.some((value) => typeof value !== "string" || value.trim() === "") ||
            new Set(values.map((value) => (value as string).trim())).size !== values.length) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path}.${key} must contain non-empty strings without duplicates`
            });
          }
        }
        if (contextualClique.minimumSize !== undefined &&
          (!Number.isSafeInteger(contextualClique.minimumSize) || (contextualClique.minimumSize as number) < 2)) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.minimumSize must be a safe integer greater than or equal to 2`
          });
        }
      }
    }
    const validateNodeAttributeConstraints = (value: unknown, path: string) => {
      if (!isRecord(value) || Object.keys(value).length === 0) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: `${path} must be a non-empty object of aliases and scalar values`
        });
        return;
      }
      for (const [alias, attributeValue] of Object.entries(value)) {
        if (!mappedNodeAttributeAliases.has(alias)) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.${alias} requires an alias declared in graphMapping.node.attributes`
          });
        }
        if (!(typeof attributeValue === "string" || typeof attributeValue === "boolean" ||
          (typeof attributeValue === "number" && Number.isFinite(attributeValue)))) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.${alias} must be a string, a finite number or a boolean`
          });
        }
      }
    };
    const validateEdgeAttributeConstraints = (value: unknown, path: string) => {
      if (!isRecord(value) || Object.keys(value).length === 0) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: `${path} must be a non-empty object of aliases and scalar values`
        });
        return;
      }
      for (const [alias, attributeValue] of Object.entries(value)) {
        if (!mappedEdgeAttributeAliases.has(alias)) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.${alias} requires an alias declared in graphMapping.edge.attributes`
          });
        }
        if (!(typeof attributeValue === "string" || typeof attributeValue === "boolean" ||
          (typeof attributeValue === "number" && Number.isFinite(attributeValue)))) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.${alias} must be a string, a finite number or a boolean`
          });
        }
      }
    };
    if (graphAnalysis.motifCount !== undefined) {
      const motifCount = asRecord(graphAnalysis.motifCount);
      if (!isRecord(graphAnalysis.motifCount)) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.motifCount must be an object"
        });
      }
      inspectConfigRecord(motifCount, ["partitionSize", "maxDurationMs"], "graphAnalysis.motifCount");

      const partitionSize = motifCount.partitionSize;
      if (!Number.isInteger(partitionSize) ||
        Number(partitionSize) < MIN_GRAPH_MOTIF_COUNT_PARTITION_SIZE ||
        Number(partitionSize) > MAX_GRAPH_MOTIF_COUNT_PARTITION_SIZE) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: `graphAnalysis.motifCount.partitionSize must be an integer between ${MIN_GRAPH_MOTIF_COUNT_PARTITION_SIZE} and ${MAX_GRAPH_MOTIF_COUNT_PARTITION_SIZE}`
        });
      }

      const maxDurationMs = motifCount.maxDurationMs;
      if (maxDurationMs !== undefined &&
        (!Number.isInteger(maxDurationMs) ||
          Number(maxDurationMs) < MIN_GRAPH_MOTIF_COUNT_DURATION_MS ||
          Number(maxDurationMs) > MAX_GRAPH_MOTIF_COUNT_DURATION_MS)) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: `graphAnalysis.motifCount.maxDurationMs must be an integer between ${MIN_GRAPH_MOTIF_COUNT_DURATION_MS} and ${MAX_GRAPH_MOTIF_COUNT_DURATION_MS}`
        });
      }
    }
    if (graphAnalysis.signedTriads !== undefined) {
      const signedTriads = asRecord(graphAnalysis.signedTriads);
      if (!isRecord(graphAnalysis.signedTriads)) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.signedTriads must be an object"
        });
      }
      inspectConfigRecord(signedTriads, ["attribute", "positiveValues", "negativeValues", "edgeTypes"], "graphAnalysis.signedTriads");

      const attribute = typeof signedTriads.attribute === "string" ? signedTriads.attribute : "";
      if (!attribute.trim()) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.signedTriads.attribute must specify a non-empty alias"
        });
      } else if (!isRecord(rawEdgeMapping.attributes) ||
        typeof rawEdgeMapping.attributes[attribute] !== "string" ||
        rawEdgeMapping.attributes[attribute].trim() === "") {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: `graphAnalysis.signedTriads.attribute '${attribute}' must be mapped in graphMapping.edge.attributes`
        });
      }

      if (rawEdgeMapping.direction !== "undirected") {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.signedTriads requires an explicit graphMapping.edge.direction: 'undirected'"
        });
      }

      if (signedTriads.edgeTypes !== undefined) {
        const edgeTypes = signedTriads.edgeTypes;
        if (typeof rawEdgeMapping.typeField !== "string" || rawEdgeMapping.typeField.trim() === "") {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: "graphAnalysis.signedTriads.edgeTypes requires graphMapping.edge.typeField"
          });
        }
        if (!Array.isArray(edgeTypes) || edgeTypes.length === 0 ||
          edgeTypes.some((value) => typeof value !== "string" || value.trim() === "")) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: "graphAnalysis.signedTriads.edgeTypes must contain non-empty strings"
          });
        } else if (new Set(edgeTypes.map((value) => value.trim())).size !== edgeTypes.length) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: "graphAnalysis.signedTriads.edgeTypes must not contain duplicates"
          });
        }
      }

      const readPolarityValues = (key: "positiveValues" | "negativeValues"): GraphJsonScalar[] => {
        const value = signedTriads[key];
        if (!Array.isArray(value) || value.length === 0) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `graphAnalysis.signedTriads.${key} must contain at least one scalar value`
          });
          return [];
        }
        const seen = new Set<string>();
        const values: GraphJsonScalar[] = [];
        value.forEach((candidate, index) => {
          const path = `graphAnalysis.signedTriads.${key}[${index}]`;
          if (!(typeof candidate === "string" && candidate.trim() !== "") &&
            !(typeof candidate === "number" && Number.isFinite(candidate)) &&
            typeof candidate !== "boolean") {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path} must be a non-empty string, a finite number or a boolean`
            });
            return;
          }
          const signature = `${typeof candidate}:${JSON.stringify(candidate)}`;
          if (seen.has(signature)) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `graphAnalysis.signedTriads.${key} must not contain duplicate values`
            });
            return;
          }
          seen.add(signature);
          values.push(candidate);
        });
        return values;
      };
      const positiveValues = readPolarityValues("positiveValues");
      const negativeValues = readPolarityValues("negativeValues");
      const positiveSignatures = new Set(positiveValues.map((value) => `${typeof value}:${JSON.stringify(value)}`));
      if (negativeValues.some((value) => positiveSignatures.has(`${typeof value}:${JSON.stringify(value)}`))) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.signedTriads.positiveValues and negativeValues must be disjoint"
        });
      }
    }
    if (graphAnalysis.provenanceScenarios !== undefined) {
      const provenanceScenarios = asRecord(graphAnalysis.provenanceScenarios);
      if (!isRecord(graphAnalysis.provenanceScenarios)) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.provenanceScenarios must be an object"
        });
      }
      inspectConfigRecord(provenanceScenarios, ["scenarios", "unattributedEdges", "referenceMatching", "worldAssumption"], "graphAnalysis.provenanceScenarios");
      if (!Array.isArray(provenanceScenarios.scenarios) || provenanceScenarios.scenarios.length === 0) {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.provenanceScenarios.scenarios must contain at least one scenario"
        });
      }
      if (provenanceScenarios.unattributedEdges !== "include" && provenanceScenarios.unattributedEdges !== "exclude") {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.provenanceScenarios.unattributedEdges must be 'include' or 'exclude'"
        });
      }
      if (provenanceScenarios.referenceMatching !== undefined &&
        provenanceScenarios.referenceMatching !== "any" && provenanceScenarios.referenceMatching !== "all") {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.provenanceScenarios.referenceMatching must be 'any' or 'all'"
        });
      }
      if (provenanceScenarios.worldAssumption !== undefined &&
        provenanceScenarios.worldAssumption !== "finite-exhaustive-worlds") {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.provenanceScenarios.worldAssumption must be 'finite-exhaustive-worlds'"
        });
      }
      if (typeof rawEdgeMapping.provenanceField !== "string" || rawEdgeMapping.provenanceField.trim() === "") {
        valid = false;
        diagnostics.push({
          code: "invalid-graph-config-value",
          severity: "error",
          message: "graphAnalysis.provenanceScenarios requires graphMapping.edge.provenanceField"
        });
      }

      const scenarioIds = new Set<string>();
      if (Array.isArray(provenanceScenarios.scenarios)) {
        provenanceScenarios.scenarios.forEach((scenario, index) => {
          const path = `graphAnalysis.provenanceScenarios.scenarios[${index}]`;
          const scenarioRecord = asRecord(scenario);
          inspectConfigRecord(scenarioRecord, ["id", "label", "sources"], path);
          const id = typeof scenarioRecord.id === "string" ? scenarioRecord.id.trim() : "";
          if (!id || scenarioIds.has(id)) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path}.id must be a unique non-empty string`
            });
          } else {
            scenarioIds.add(id);
          }
          if (scenarioRecord.label !== undefined &&
            (typeof scenarioRecord.label !== "string" || scenarioRecord.label.trim() === "")) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path}.label must be a non-empty string`
            });
          }
          const references = normalizeProvenanceReferences(scenarioRecord.sources);
          if (!Array.isArray(scenarioRecord.sources) || !references?.length ||
            references.length !== scenarioRecord.sources.length) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path}.sources must contain non-empty scalar references without duplicates`
            });
          }
        });
      }
    }
    if (Array.isArray(graphAnalysis.motifs)) {
      graphAnalysis.motifs.forEach((motif, index) => {
        const path = `graphAnalysis.motifs[${index}]`;
        inspectConfigRecord(motif, ["id", "label", "roles", "edges", "absentEdges", "inducedEdgeTypes", "closedWorld", "symmetricRoles", "temporal"], path);
        const motifRecord = asRecord(motif);
        if (motifRecord.closedWorld !== undefined && typeof motifRecord.closedWorld !== "boolean") {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.closedWorld must be a boolean`
          });
        }
        if (motifRecord.absentEdges !== undefined && !Array.isArray(motifRecord.absentEdges)) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.absentEdges must be an array`
          });
        }
        if (motifRecord.inducedEdgeTypes !== undefined && !Array.isArray(motifRecord.inducedEdgeTypes)) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.inducedEdgeTypes must be an array of edge types`
          });
        }
        if (Array.isArray(motifRecord.absentEdges) && motifRecord.absentEdges.length === 0) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.absentEdges must contain at least one relation`
          });
        }
        if (Array.isArray(motifRecord.inducedEdgeTypes) && motifRecord.inducedEdgeTypes.length === 0) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.inducedEdgeTypes must contain at least one edge type`
          });
        }
        const hasNegativeMotifSemantics =
          (Array.isArray(motifRecord.absentEdges) && motifRecord.absentEdges.length > 0) ||
          (Array.isArray(motifRecord.inducedEdgeTypes) && motifRecord.inducedEdgeTypes.length > 0);
        if (hasNegativeMotifSemantics && motifRecord.closedWorld !== true) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.absentEdges/inducedEdgeTypes requires closedWorld: true`
          });
        }
        if (hasNegativeMotifSemantics && motifRecord.temporal !== undefined) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.absentEdges/inducedEdgeTypes is not currently allowed with motif.temporal`
          });
        }
        if (motifRecord.closedWorld === true && !hasNegativeMotifSemantics) {
          valid = false;
          diagnostics.push({
            code: "invalid-graph-config-value",
            severity: "error",
            message: `${path}.closedWorld: true requires motif.absentEdges or motif.inducedEdgeTypes`
          });
        }
        const roles = asRecord(motifRecord.roles);
        for (const [role, roleConfig] of Object.entries(roles)) {
          inspectConfigRecord(roleConfig, ["nodeTypes", "attributes"], `${path}.roles.${role}`);
          const roleRecord = asRecord(roleConfig);
          if (roleRecord.attributes !== undefined) {
            validateNodeAttributeConstraints(roleRecord.attributes, `${path}.roles.${role}.attributes`);
          }
        }
        inspectConfigRecordArray(motifRecord.edges, ["sourceRole", "targetRole", "edgeType", "attributes"], `${path}.edges`);
        inspectConfigRecordArray(motifRecord.absentEdges, ["sourceRole", "targetRole", "edgeType"], `${path}.absentEdges`);
        if (Array.isArray(motifRecord.edges)) {
          motifRecord.edges.forEach((edge, edgeIndex) => {
            const edgeRecord = asRecord(edge);
            if (edgeRecord.attributes !== undefined) {
              validateEdgeAttributeConstraints(edgeRecord.attributes, `${path}.edges[${edgeIndex}].attributes`);
            }
          });
        }
        if (Array.isArray(motifRecord.inducedEdgeTypes)) {
          motifRecord.inducedEdgeTypes.forEach((edgeType, edgeTypeIndex) => {
            if (typeof edgeType !== "string" || edgeType.trim() === "") {
              valid = false;
              diagnostics.push({
                code: "invalid-graph-config-value",
                severity: "error",
                message: `${path}.inducedEdgeTypes[${edgeTypeIndex}] must be a non-empty string`
              });
            }
          });
          const normalizedInducedTypes = motifRecord.inducedEdgeTypes
            .filter((edgeType): edgeType is string => typeof edgeType === "string")
            .map((edgeType) => edgeType.trim());
          if (new Set(normalizedInducedTypes).size !== normalizedInducedTypes.length) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path}.inducedEdgeTypes must not contain duplicate types`
            });
          }
        }
        inspectConfigRecord(motifRecord.temporal, ["semantics", "strict", "maximumSpan"], `${path}.temporal`);
        const motifTemporal = asRecord(motifRecord.temporal);
        if (motifTemporal.maximumSpan !== undefined) {
          const maximumSpan = asRecord(motifTemporal.maximumSpan);
          inspectConfigRecord(motifTemporal.maximumSpan, ["value", "unit"], `${path}.temporal.maximumSpan`);
          if (motifTemporal.semantics !== "orderedByStart" ||
            typeof maximumSpan.value !== "number" || !Number.isSafeInteger(maximumSpan.value) ||
            maximumSpan.value < 0 || maximumSpan.value > 2_147_483_647 ||
            !isGraphTemporalMetricUnit(maximumSpan.unit)) {
            valid = false;
            diagnostics.push({
              code: "invalid-graph-config-value",
              severity: "error",
              message: `${path}.temporal.maximumSpan requires semantics: 'orderedByStart', a non-negative integer value and a unit among milliseconds/seconds/minutes/hours/days`
            });
          }
        }
      });
    }
    const communityConfig = asRecord(graphAnalysis.communities);
    inspectConfigRecord(communityConfig, ["useEdgeWeights", "resolution", "minCount", "maxCount", "diagnosisCosts", "mustLink", "cannotLink", "attributeBounds", "topologyCounterfactuals"], "graphAnalysis.communities");
    inspectConfigRecord(
      asRecord(communityConfig.diagnosisCosts),
      ["minimumCommunityCount", "maximumCommunityCount", "mustLink", "cannotLink", "attributeBound"],
      "graphAnalysis.communities.diagnosisCosts"
    );
    const communityAttributeBounds = communityConfig.attributeBounds;
    if (Array.isArray(communityAttributeBounds)) {
      communityAttributeBounds.forEach((bound: unknown, index: number) => {
        inspectConfigRecord(
          bound,
          ["attribute", "value", "minPerCommunity", "maxPerCommunity"],
          `graphAnalysis.communities.attributeBounds[${index}]`
        );
      });
    }
    const topologyCounterfactuals = asRecord(communityConfig.topologyCounterfactuals);
    inspectConfigRecord(topologyCounterfactuals, ["edgeEdits"], "graphAnalysis.communities.topologyCounterfactuals");
    if (Array.isArray(topologyCounterfactuals.edgeEdits)) {
      topologyCounterfactuals.edgeEdits.forEach((edit: unknown, index: number) => {
        if (!isRecord(edit)) return;
        inspectConfigRecord(edit, edit.action === "add"
          ? ["id", "action", "sourceNodeId", "targetNodeId", "cost", "weight"]
          : ["id", "action", "edgeId", "cost"],
        `graphAnalysis.communities.topologyCounterfactuals.edgeEdits[${index}]`);
      });
    }
    const topologyError = validateCommunityTopologyCounterfactualConfig(
      communityConfig.topologyCounterfactuals,
      communityConfig.useEdgeWeights === true
    );
    if (topologyError) {
      valid = false;
      diagnostics.push({
        code: "invalid-graph-config-value",
        severity: "error",
        message: topologyError
      });
    }
    const counterfactuals = asRecord(graphAnalysis.counterfactuals);
    inspectConfigRecord(counterfactuals, ["edgeAdditions"], "graphAnalysis.counterfactuals");
    if (Array.isArray(counterfactuals.edgeAdditions)) {
      counterfactuals.edgeAdditions.forEach((candidate, index) => {
        const path = `graphAnalysis.counterfactuals.edgeAdditions[${index}]`;
        inspectConfigRecord(candidate, ["id", "sourceNodeId", "targetNodeId", "edgeType", "cost", "attributes", "validity"], path);
        if (isRecord(candidate) && candidate.attributes !== undefined) {
          validateEdgeAttributeConstraints(candidate.attributes, `${path}.attributes`);
        }
        inspectConfigRecord(asRecord(candidate).validity, ["from", "to"], `${path}.validity`);
      });
    }
  }

  if (mappingEnabled && graphMapping.node !== undefined && !isRecord(graphMapping.node)) {
    valid = false;
    diagnostics.push({
      code: "invalid-node-mapping",
      severity: "error",
      message: "graphMapping.node must be a JSON object"
    });
  }
  if (mappingEnabled && graphMapping.edge !== undefined && !isRecord(graphMapping.edge)) {
    valid = false;
    diagnostics.push({
      code: "invalid-edge-mapping",
      severity: "error",
      message: "graphMapping.edge must be a JSON object"
    });
  }

  const readPath = (
    record: Record<string, unknown>,
    key: string,
    location: string
  ): string | undefined => {
    const value = record[key];
    if (value === undefined) return undefined;
    if (typeof value !== "string" || value.trim() === "") {
      valid = false;
      diagnostics.push({
        code: "invalid-field-path",
        severity: "error",
        message: `${location} must be a non-empty JSON path`
      });
      return undefined;
    }
    return value.trim();
  };

  const readPathList = (
    record: Record<string, unknown>,
    key: string,
    location: string
  ): string[] | undefined => {
    const value = record[key];
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) {
      valid = false;
      diagnostics.push({
        code: "invalid-field-path-list",
        severity: "error",
        message: `${location} must be an array of JSON paths`
      });
      return undefined;
    }
    return value.flatMap((entry, index) => {
      if (typeof entry !== "string" || entry.trim() === "") {
        valid = false;
        diagnostics.push({
          code: "invalid-field-path",
          severity: "error",
          message: `${location}[${index}] must be a non-empty JSON path`
        });
        return [];
      }
      return [entry.trim()];
    });
  };

  const nodeMapping: GraphFieldMapping = {
    idField: readPath(rawNodeMapping, "idField", "graphMapping.node.idField"),
    labelField: readPath(rawNodeMapping, "labelField", "graphMapping.node.labelField"),
    typeField: readPath(rawNodeMapping, "typeField", "graphMapping.node.typeField"),
    roleField: readPath(rawNodeMapping, "roleField", "graphMapping.node.roleField"),
    groupFields: readPathList(rawNodeMapping, "groupFields", "graphMapping.node.groupFields")
  };
  nodeMapping.removalCostField = readPath(rawNodeMapping, "removalCostField", "graphMapping.node.removalCostField");

  if (rawNodeMapping.attributes !== undefined) {
    if (!isRecord(rawNodeMapping.attributes)) {
      valid = false;
      diagnostics.push({
        code: "invalid-node-attributes-mapping",
        severity: "error",
        message: "graphMapping.node.attributes must map names to JSON paths"
      });
    } else {
      const attributeMappings: Array<[string, string]> = [];
      for (const [name, value] of Object.entries(rawNodeMapping.attributes)) {
        if (typeof value !== "string" || value.trim() === "") {
          valid = false;
          diagnostics.push({
            code: "invalid-field-path",
            severity: "error",
            message: `graphMapping.node.attributes.${name} must be a non-empty JSON path`
          });
          continue;
        }
        attributeMappings.push([name, value.trim()]);
      }
      nodeMapping.attributes = Object.fromEntries(attributeMappings);
    }
  }

  const edgeMapping: GraphFieldMapping = {
    idField: readPath(rawEdgeMapping, "idField", "graphMapping.edge.idField"),
    typeField: readPath(rawEdgeMapping, "typeField", "graphMapping.edge.typeField"),
    sourceField: readPath(rawEdgeMapping, "sourceField", "graphMapping.edge.sourceField"),
    targetField: readPath(rawEdgeMapping, "targetField", "graphMapping.edge.targetField"),
    weightField: readPath(rawEdgeMapping, "weightField", "graphMapping.edge.weightField"),
    removalCostField: readPath(rawEdgeMapping, "removalCostField", "graphMapping.edge.removalCostField"),
    confidenceField: readPath(rawEdgeMapping, "confidenceField", "graphMapping.edge.confidenceField"),
    confidenceRange: isRecord(rawEdgeMapping.confidenceRange) &&
      typeof rawEdgeMapping.confidenceRange.min === "number" &&
      typeof rawEdgeMapping.confidenceRange.max === "number"
      ? { min: rawEdgeMapping.confidenceRange.min, max: rawEdgeMapping.confidenceRange.max }
      : undefined,
    provenanceField: readPath(rawEdgeMapping, "provenanceField", "graphMapping.edge.provenanceField")
  };

  if (rawEdgeMapping.attributes !== undefined) {
    if (!isRecord(rawEdgeMapping.attributes)) {
      valid = false;
      diagnostics.push({
        code: "invalid-edge-attributes-mapping",
        severity: "error",
        message: "graphMapping.edge.attributes must map names to JSON paths"
      });
    } else {
      const attributeMappings: Array<[string, string]> = [];
      for (const [name, value] of Object.entries(rawEdgeMapping.attributes)) {
        if (typeof value !== "string" || value.trim() === "") {
          valid = false;
          diagnostics.push({
            code: "invalid-field-path",
            severity: "error",
            message: `graphMapping.edge.attributes.${name} must be a non-empty JSON path`
          });
          continue;
        }
        attributeMappings.push([name, value.trim()]);
      }
      edgeMapping.attributes = Object.fromEntries(attributeMappings);
    }
  }

  if (Boolean(edgeMapping.sourceField) !== Boolean(edgeMapping.targetField)) {
    valid = false;
    diagnostics.push({
      code: "incomplete-edge-endpoint-mapping",
      severity: "error",
      message: "sourceField and targetField must be configured together"
    });
  }

  if (rawEdgeMapping.validity !== undefined) {
    if (!isRecord(rawEdgeMapping.validity)) {
      valid = false;
      diagnostics.push({
        code: "invalid-edge-validity-mapping",
        severity: "error",
        message: "graphMapping.edge.validity must contain fromField and toField"
      });
    } else {
      if (mappingEnabled) {
        rejectUnknownGraphProperties(
          asRecord(rawEdgeMapping.validity),
          ["fromField", "toField", "numericUnit"],
          "graphMapping.edge.validity"
        );
      }
      if (rawEdgeMapping.validity.numericUnit !== undefined &&
        !isGraphTemporalMetricUnit(rawEdgeMapping.validity.numericUnit)) {
        valid = false;
        diagnostics.push({
          code: "invalid-edge-validity-mapping",
          severity: "error",
          message: "graphMapping.edge.validity.numericUnit must be milliseconds, seconds, minutes, hours or days"
        });
      }
      edgeMapping.validity = {
        fromField: readPath(rawEdgeMapping.validity, "fromField", "graphMapping.edge.validity.fromField"),
        toField: readPath(rawEdgeMapping.validity, "toField", "graphMapping.edge.validity.toField"),
        ...(rawEdgeMapping.validity.numericUnit !== undefined &&
          isGraphTemporalMetricUnit(rawEdgeMapping.validity.numericUnit)
          ? { numericUnit: rawEdgeMapping.validity.numericUnit as GraphTemporalMetricUnit }
          : {})
      };
      if (!edgeMapping.validity.fromField || !edgeMapping.validity.toField) {
        valid = false;
        diagnostics.push({
          code: "incomplete-edge-validity-mapping",
          severity: "error",
          message: "graphMapping.edge.validity requires both fromField and toField"
        });
      }
    }
  }

  if (rawEdgeMapping.direction !== undefined) edgeMapping.direction = rawEdgeMapping.direction as GraphDirection;
  if (rawEdgeMapping.identity !== undefined) edgeMapping.identity = rawEdgeMapping.identity as EdgeIdentity;
  const directionValue = mappingEnabled ? (edgeMapping.direction ?? "undirected") : "undirected";
  const identityValue = mappingEnabled ? (edgeMapping.identity ?? "simple") : "simple";

  let direction: GraphDirection = "undirected";
  if (directionValue === "directed" || directionValue === "undirected") direction = directionValue;
  else {
    valid = false;
    diagnostics.push({
      code: "invalid-edge-direction",
      severity: "error",
      message: "graphMapping.edge.direction must be 'directed' or 'undirected'"
    });
  }

  let identity: EdgeIdentity = "simple";
  if (identityValue === "simple" || identityValue === "multigraph") identity = identityValue;
  else {
    valid = false;
    diagnostics.push({
      code: "invalid-edge-identity",
      severity: "error",
      message: "graphMapping.edge.identity must be 'simple' or 'multigraph'"
    });
  }

  if (!Array.isArray(graph.nodes)) {
    valid = false;
    diagnostics.push({
      code: "invalid-node-collection",
      severity: "error",
      message: "the graph must contain a nodes collection of type array"
    });
  }
  if (graph.edges !== undefined && graph.edges !== null && !Array.isArray(graph.edges)) {
    valid = false;
    diagnostics.push({
      code: "invalid-edge-collection",
      severity: "error",
      message: "edges must be an array when present"
    });
  }
  if (graph.links !== undefined && graph.links !== null && !Array.isArray(graph.links)) {
    valid = false;
    diagnostics.push({
      code: "invalid-link-collection",
      severity: "error",
      message: "links must be an array when present"
    });
  }

  const rawNodes = Array.isArray(graph.nodes) ? graph.nodes : [];
  const rawEdges = Array.isArray(graph.edges)
    ? graph.edges
    : Array.isArray(graph.links)
      ? graph.links
      : [];
  const mappedEdgeIds = new Set<string>();
  if (mappingEnabled && edgeMapping.idField) {
    for (const rawEdge of rawEdges) {
      const mappedIds = graphPathValues(asRecord(rawEdge), edgeMapping.idField);
      if (mappedIds.length === 1 && isGraphIdentifierScalar(mappedIds[0]) && String(mappedIds[0]).trim() !== "") {
        mappedEdgeIds.add(String(mappedIds[0]).trim());
      }
    }
  }
  const nodes: NormalizedGraphNode[] = [];
  const nodeIdCounts = new Map<string, number>();

  rawNodes.forEach((rawNode, index) => {
    const node = asRecord(rawNode);
    const labelValue = firstMappedValue(node, mappingEnabled ? nodeMapping.labelField : undefined, node.label);
    const label = normalizeGraphLabel(labelValue);
    const legacyIdValue = node.id === 0 ? 0 : node.id || label;
    const hasMappedNodeId = mappingEnabled && Boolean(nodeMapping.idField);
    const mappedNodeIds = hasMappedNodeId ? graphPathValues(node, nodeMapping.idField!) : [];
    const idValue = hasMappedNodeId ? mappedNodeIds[0] : legacyIdValue;
    let id = "";

    if (hasMappedNodeId && mappedNodeIds.length > 1) {
      valid = false;
      diagnostics.push({
        code: "ambiguous-node-id",
        severity: "error",
        message: `node ${index + 1}: graphMapping.node.idField must resolve to a single identifier, found ${mappedNodeIds.length}`,
        recordIndex: index
      });
      id = `invalid_node_${index + 1}`;
    } else if (hasMappedNodeId && mappedNodeIds.length === 1 && !isGraphIdentifierScalar(idValue)) {
      valid = false;
      diagnostics.push({
        code: "invalid-node-id-value",
        severity: "error",
        message: `node ${index + 1}: graphMapping.node.idField must resolve to a scalar identifier (string, finite number or boolean)`,
        recordIndex: index
      });
      id = `invalid_node_${index + 1}`;
    } else {
      id = normalizeGraphId(idValue);
    }

    if (!id) {
      id = `invalid_node_${index + 1}`;
      diagnostics.push({
        code: "missing-node-id",
        severity: "error",
        message: `node ${index + 1}: missing or invalid ID after applying the mapping`,
        recordIndex: index
      });
    }

    nodeIdCounts.set(id, (nodeIdCounts.get(id) ?? 0) + 1);

    const mappedType = mappingEnabled
      ? firstMappedValue(node, nodeMapping.typeField, undefined)
      : node.type;
    const type = mappedType === undefined || mappedType === null || String(mappedType).trim() === ""
      ? undefined
      : String(mappedType).trim();
    const mappedRoles = mappingEnabled && nodeMapping.roleField
      ? graphPathValues(node, nodeMapping.roleField).map((value) => String(value).trim()).filter(Boolean)
      : [];
    const mappedGroups = mappingEnabled
      ? mappedStrings(node, nodeMapping.groupFields)
      : [];
    const mappedAttributeEntries: Array<[string, unknown]> = [];

    const mappedRemovalCost = mappingEnabled
      ? firstMappedValue(node, nodeMapping.removalCostField, undefined)
      : undefined;

    if (mappingEnabled && nodeMapping.attributes) {
      for (const [name, fieldPath] of Object.entries(nodeMapping.attributes)) {
        const value = firstMappedValue(node, fieldPath, undefined);
        if (value !== undefined) mappedAttributeEntries.push([name, value]);
      }
    }
    const mappedAttributes: Record<string, unknown> = Object.fromEntries(mappedAttributeEntries);

    const analysis: Record<string, unknown> = {};
    if (mappingEnabled && nodeMapping.typeField) analysis.type = type;
    if (mappingEnabled && nodeMapping.roleField) analysis.roles = [...new Set(mappedRoles)];
    if (mappingEnabled && nodeMapping.groupFields?.length) analysis.groups = mappedGroups;
    if (mappedRemovalCost !== undefined) {
      analysis.removalCost = positiveSafeInteger(mappedRemovalCost) ?? mappedRemovalCost;
    }
    if (Object.keys(mappedAttributes).length > 0) analysis.attributes = mappedAttributes;

    nodes.push({
      ...node,
      label,
      id,
      ...(mappingEnabled ? {
        sourceId: hasMappedNodeId
          ? mappedNodeIds.length === 1 && isGraphIdentifierScalar(idValue) ? String(idValue) : id
          : idValue === undefined || idValue === null ? id : String(idValue)
      } : {}),
      ...(type ? { type } : mappingEnabled && nodeMapping.typeField ? { type: undefined } : {}),
      ...(Object.keys(analysis).length > 0
        ? { analysis: { ...asRecord(node.analysis), ...analysis } }
        : {})
    });
  });

  for (const [id, count] of nodeIdCounts) {
    if (count > 1) {
      valid = false;
      diagnostics.push({
        code: "duplicate-node-id",
        severity: "error",
        message: `Duplicate node ID after normalization: '${id}' (${count} nodes)`
      });
    }
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  const links: NormalizedGraphLink[] = [];
  const seenSimpleEdges = new Map<string, { link: NormalizedGraphLink; hasMappedIdentity: boolean }>();
  const seenSimpleIds = new Map<string, {
    source: string;
    target: string;
    metadataSignature: string;
  }>();
  const seenMultigraphIds = new Map<string, {
    source: string;
    target: string;
    analysis: Record<string, unknown>;
  }>();

  rawEdges.forEach((rawEdge, index) => {
    const edge = asRecord(rawEdge);
    const mappedSources = mappingEnabled && edgeMapping.sourceField
      ? graphPathValues(edge, edgeMapping.sourceField)
      : [];
    const mappedTargets = mappingEnabled && edgeMapping.targetField
      ? graphPathValues(edge, edgeMapping.targetField)
      : [];
    const sourceValue = mappingEnabled && edgeMapping.sourceField ? mappedSources[0] : edge.source;
    const targetValue = mappingEnabled && edgeMapping.targetField ? mappedTargets[0] : edge.target;
    const sourceEndpointId = getGraphEndpointId(sourceValue);
    const targetEndpointId = getGraphEndpointId(targetValue);
    const sourceEndpointAmbiguous = Boolean(mappingEnabled && edgeMapping.sourceField) && mappedSources.length > 1;
    const targetEndpointAmbiguous = Boolean(mappingEnabled && edgeMapping.targetField) && mappedTargets.length > 1;
    const sourceEndpointInvalid = sourceEndpointAmbiguous ||
      (sourceEndpointId !== undefined && sourceEndpointId !== null && !isGraphIdentifierScalar(sourceEndpointId));
    const targetEndpointInvalid = targetEndpointAmbiguous ||
      (targetEndpointId !== undefined && targetEndpointId !== null && !isGraphIdentifierScalar(targetEndpointId));
    const source = sourceEndpointInvalid ? "" : normalizeGraphId(sourceEndpointId);
    const target = targetEndpointInvalid ? "" : normalizeGraphId(targetEndpointId);

    if (sourceEndpointAmbiguous) {
      valid = false;
      diagnostics.push({
        code: "ambiguous-edge-endpoint",
        severity: "error",
        message: `edge ${index + 1}: graphMapping.edge.sourceField must resolve to a single endpoint, found ${mappedSources.length}`,
        recordIndex: index
      });
    } else if (sourceEndpointId !== undefined && sourceEndpointId !== null && !isGraphIdentifierScalar(sourceEndpointId)) {
      valid = false;
      diagnostics.push({
        code: "invalid-edge-endpoint-id",
        severity: "error",
        message: `edge ${index + 1}: the source endpoint ID must be scalar`,
        recordIndex: index
      });
    }
    if (targetEndpointAmbiguous) {
      valid = false;
      diagnostics.push({
        code: "ambiguous-edge-endpoint",
        severity: "error",
        message: `edge ${index + 1}: graphMapping.edge.targetField must resolve to a single endpoint, found ${mappedTargets.length}`,
        recordIndex: index
      });
    } else if (targetEndpointId !== undefined && targetEndpointId !== null && !isGraphIdentifierScalar(targetEndpointId)) {
      valid = false;
      diagnostics.push({
        code: "invalid-edge-endpoint-id",
        severity: "error",
        message: `edge ${index + 1}: the target endpoint ID must be scalar`,
        recordIndex: index
      });
    }

    if ((!sourceEndpointInvalid && !nodeIds.has(source)) || (!targetEndpointInvalid && !nodeIds.has(target))) {
      diagnostics.push({
        code: "unknown-edge-endpoint",
        severity: "error",
        message: `edge ${index + 1}: one or both endpoints do not match a normalized node ID`,
        recordIndex: index
      });
    }

    const hasMappedEdgeId = Boolean(mappingEnabled && edgeMapping.idField);
    const mappedEdgeIdValues = hasMappedEdgeId ? graphPathValues(edge, edgeMapping.idField!) : [];
    const mappedId = mappedEdgeIdValues[0];
    const mappedIdAmbiguous = hasMappedEdgeId && mappedEdgeIdValues.length > 1;
    const mappedIdInvalid = hasMappedEdgeId && mappedEdgeIdValues.length === 1 && !isGraphIdentifierScalar(mappedId);
    if (mappedIdAmbiguous) {
      valid = false;
      diagnostics.push({
        code: "ambiguous-edge-id",
        severity: "error",
        message: `edge ${index + 1}: graphMapping.edge.idField must resolve to a single identifier, found ${mappedEdgeIdValues.length}`,
        recordIndex: index
      });
    } else if (mappedIdInvalid) {
      valid = false;
      diagnostics.push({
        code: "invalid-edge-id-value",
        severity: "error",
        message: `edge ${index + 1}: graphMapping.edge.idField must resolve to a scalar identifier (string, finite number or boolean)`,
        recordIndex: index
      });
    }
    const mappedIdPresent = mappedEdgeIdValues.length === 1 && isGraphIdentifierScalar(mappedId) && String(mappedId).trim() !== "";
    const rawType = edge.type;
    const mappedType = mappingEnabled
      ? firstMappedValue(edge, edgeMapping.typeField, undefined)
      : undefined;
    const semanticType = mappedType === undefined || mappedType === null || String(mappedType).trim() === ""
      ? undefined
      : String(mappedType).trim();
    let generatedId = `edge_${index + 1}`;
    if (!mappedIdPresent && mappingEnabled && mappedEdgeIds.has(generatedId)) {
      const baseId = generatedId;
      let suffix = 1;
      while (mappedEdgeIds.has(`${baseId}_generated_${suffix}`)) suffix += 1;
      generatedId = `${baseId}_generated_${suffix}`;
      diagnostics.push({
        code: "generated-edge-id-collision",
        severity: "warning",
        message: `edge ${index + 1}: the local ID '${baseId}' collides with a mapped ID; assigned '${generatedId}'`,
        recordIndex: index
      });
    }
    const sourceEdgeId = mappedIdPresent ? String(mappedId) : generatedId;
    const sourceIdGenerated = !mappedIdPresent;
    const normalizedId = sourceEdgeId.trim() || generatedId;
    const analysis: Record<string, unknown> = {};

    if (mappingEnabled) {
      analysis.id = normalizedId;
      analysis.direction = direction;
      if (edgeMapping.typeField) analysis.type = semanticType;

      if (edgeMapping.validity?.fromField || edgeMapping.validity?.toField) {
        const from = firstMappedValue(edge, edgeMapping.validity.fromField, undefined);
        const to = firstMappedValue(edge, edgeMapping.validity.toField, undefined);
        analysis.validity = {
          ...(from !== undefined ? { from } : {}),
          ...(to !== undefined ? { to } : {})
        };
      }

      for (const [mappingField, outputField] of [
        [edgeMapping.weightField, "weight"],
        [edgeMapping.removalCostField, "removalCost"],
        [edgeMapping.confidenceField, "confidence"]
      ] as Array<[string | undefined, string]>) {
        const value = firstMappedValue(edge, mappingField, undefined);
        if (value !== undefined) {
          analysis[outputField] = outputField === "removalCost"
            ? positiveSafeInteger(value) ?? value
            : value;
        }
      }

      const provenanceValues = edgeMapping.provenanceField
        ? graphPathValues(edge, edgeMapping.provenanceField)
        : [];
      const isEmptyScalarProvenance = provenanceValues.length === 1 &&
        typeof provenanceValues[0] === "string" && provenanceValues[0].trim() === "";
      if (provenanceValues.length > 0 && !isEmptyScalarProvenance) {
        const provenanceReferences = normalizeProvenanceReferences(provenanceValues);
        if (!provenanceReferences?.length) {
          valid = false;
          diagnostics.push({
            code: "invalid-edge-provenance",
            severity: "error",
            message: "edge " + (index + 1) + ": provenance must be a non-empty scalar reference or a list of string/finite numeric references",
            recordIndex: index
          });
        } else if (provenanceReferences.length === 1) {
          analysis.provenance = provenanceValues.length === 1
            ? provenanceValues[0]
            : provenanceReferences[0];
        } else {
          analysis.provenance = provenanceReferences;
        }
      }

      if (edgeMapping.attributes) {
        const mappedAttributeEntries: Array<[string, unknown]> = [];
        for (const [name, fieldPath] of Object.entries(edgeMapping.attributes)) {
          const value = firstMappedValue(edge, fieldPath, undefined);
          if (value !== undefined) mappedAttributeEntries.push([name, value]);
        }
        const mappedAttributes: Record<string, unknown> = Object.fromEntries(mappedAttributeEntries);
        if (Object.keys(mappedAttributes).length > 0) analysis.attributes = mappedAttributes;
      }
    }

    const link: NormalizedGraphLink = {
      source,
      target,
      ...(mappingEnabled ? { sourceId: sourceEdgeId } : {}),
      ...(mappingEnabled ? { sourceIdGenerated } : {}),
      ...(rawType !== undefined ? { type: rawType } : {}),
      ...(mappingEnabled ? { analysis } : {})
    };

    if (identity === "multigraph") {
      const hasMappedIdentity = mappedIdPresent;
      if (hasMappedIdentity) {
        const existing = seenMultigraphIds.get(normalizedId);
        if (existing) {
          const sameEndpoints = direction === "undirected"
            ? unorderedPairKey(existing.source, existing.target) === unorderedPairKey(source, target)
            : existing.source === source && existing.target === target;
          const sameMetadata = edgeMetadataSignature(existing.analysis) === edgeMetadataSignature(analysis);
          if (!sameEndpoints || !sameMetadata) {
            valid = false;
            diagnostics.push({
              code: "conflicting-edge-id",
              severity: "error",
              message: `Edge ID '${normalizedId}' is reused for records with different endpoints or metadata`,
              recordIndex: index
            });
          }
          return;
        }
        seenMultigraphIds.set(normalizedId, { source, target, analysis });
      } else {
        if (!mappedIdAmbiguous && !mappedIdInvalid) {
          diagnostics.push({
            code: "generated-edge-id",
            severity: "warning",
            message: `edge ${index + 1}: no mapped ID; assigned local ID '${generatedId}'`,
            recordIndex: index
          });
        }
      }
      links.push(link);
      return;
    }

    const hasMappedIdentity = mappingEnabled && Boolean(edgeMapping.idField) && mappedIdPresent;
    const metadataSignature = edgeMetadataSignature(analysis);

    if (hasMappedIdentity) {
      const existingId = seenSimpleIds.get(normalizedId);
      if (existingId) {
        const sameEndpoints = direction === "undirected"
          ? unorderedPairKey(existingId.source, existingId.target) === unorderedPairKey(source, target)
          : existingId.source === source && existingId.target === target;
        if (!sameEndpoints || existingId.metadataSignature !== metadataSignature) {
          valid = false;
          diagnostics.push({
            code: "conflicting-edge-id",
            severity: "error",
            message: `Edge ID '${normalizedId}' is reused for records with different endpoints or metadata`,
            recordIndex: index
          });
        }
        return;
      }
      seenSimpleIds.set(normalizedId, { source, target, metadataSignature });
    }

    const key = direction === "directed"
      ? orderedPairKey(source, target)
      : unorderedPairKey(source, target);
    const existing = seenSimpleEdges.get(key);

    if (existing) {
      const existingType = asRecord(existing.link.analysis).type;
      if (mappingEnabled && edgeMapping.typeField && existingType !== semanticType) {
        valid = false;
        diagnostics.push({
          code: "conflicting-simple-edge-types",
          severity: "error",
          message: `multiple edge types (${String(existingType)} and ${String(semanticType)}) on the same pair; configure identity: 'multigraph' to preserve them`,
          recordIndex: index
        });
      } else if (mappingEnabled && edgeMetadataSignature(asRecord(existing.link.analysis)) !== metadataSignature) {
        valid = false;
        diagnostics.push({
          code: "conflicting-simple-edge-metadata",
          severity: "error",
          message: `different metadata on edges with the same pair of endpoints; configure identity: 'multigraph' to preserve them`,
          recordIndex: index
        });
      } else if (
        mappingEnabled &&
        edgeMapping.idField &&
        hasMappedIdentity &&
        existing.hasMappedIdentity &&
        asRecord(existing.link.analysis).id !== normalizedId
      ) {
        diagnostics.push({
          code: "collapsed-distinct-edge-identities",
          severity: "warning",
          message: `edge '${normalizedId}' shares its endpoints with another ID; identity: 'simple' collapsed it, use 'multigraph' if the records are distinct`,
          recordIndex: index
        });
      }
      return;
    }

    seenSimpleEdges.set(key, { link, hasMappedIdentity });
    links.push(link);
  });

  const capabilities = makeCapabilities(
    mappingEnabled ? 2 : 1,
    nodeMapping,
    edgeMapping,
    nodes,
    rawEdges,
    links,
    direction,
    identity,
    asRecord(asRecord(config.graphAnalysis).communities).useEdgeWeights === true
  );

  for (const [name, status] of Object.entries(capabilities)) {
    if (!status.configured || status.available || !status.reason) continue;
    const incomplete = findIncompleteCapabilityElements(name, nodes, rawEdges, edgeMapping);
    diagnostics.push({
      code: `incomplete-capability-${name}`,
      severity: "warning",
      message: status.reason,
      capability: name,
      ...(incomplete
        ? {
          incompleteElements: incomplete.ids.slice(0, 50),
          incompleteCount: incomplete.ids.length,
          elementCount: incomplete.total
        }
        : {})
    });
  }

  return {
    nodes,
    links,
    schemaVersion: mappingEnabled ? 2 : 1,
    direction,
    identity,
    ...(edgeMapping.validity?.numericUnit
      ? { temporalNumericUnit: edgeMapping.validity.numericUnit }
      : {}),
    capabilities,
    diagnostics,
    valid: valid && !diagnostics.some((diagnostic) => diagnostic.severity === "error")
  };
}
