import {
  escapeAspString,
  parseGraphTimeValue,
  type AspTemporalEncoding,
  type GraphDirection,
  type GraphJsonScalar,
  type GraphMotifTemplate,
  type GraphTemporalMetricUnit,
  serializeAspRepairValue
} from "./graphModel.ts";

export interface CompiledMotifTemplate {
  id: string;
  label: string;
  temporal: boolean;
  temporalSemantics?: "coValid" | "orderedByStart";
  strictTemporalOrder?: boolean;
  maximumSpan?: { value: number; unit: GraphTemporalMetricUnit };
  metricTimeDomain?: "integer" | "date";
  metricNumericTimeUnit?: GraphTemporalMetricUnit;
  nearMatch: boolean;
  nearMatchTemporal?: boolean;
  roles: Array<{ name: string; nodeTypes: string[]; attributes?: Record<string, GraphJsonScalar> }>;
  edges: Array<{ sourceRole: string; targetRole: string; edgeType: string; attributes?: Record<string, GraphJsonScalar> }>;
  absentEdges: Array<{ sourceRole: string; targetRole: string; edgeType: string }>;
  inducedEdgeTypes: string[];
  closedWorld: boolean;
  program: string;
}

export interface TypedMotifMatch {
  templateId: string;
  label: string;
  timeValue?: number;
  maximumSpan?: { value: number; unit: GraphTemporalMetricUnit };
  roles: Record<string, { nodeId: string; sourceId: string; requiredAttributes?: Record<string, GraphJsonScalar> }>;
  nodeIds: string[];
  supportingEdges: Array<{
    sourceRole: string;
    targetRole: string;
    edgeType: string;
    attributes?: Record<string, GraphJsonScalar>;
    edgeIds: string[];
    startTimeValue?: number;
  }>;
  /** Absence conditions verified against the explicitly closed visible projection. */
  absenceConditions?: Array<{ sourceRole: string; targetRole: string; edgeType: string }>;
  inducedEdgeTypes?: string[];
}

export interface TypedMotifNearMatch {
  templateId: string;
  label: string;
  roles: Record<string, { nodeId: string; sourceId: string; requiredAttributes?: Record<string, GraphJsonScalar> }>;
  missingRoles: string[];
  missingPatterns: Array<{ index: number; sourceRole: string; targetRole: string; edgeType: string; attributes?: Record<string, GraphJsonScalar> }>;
  unresolvedPatterns: Array<{ index: number; sourceRole: string; targetRole: string; edgeType: string; attributes?: Record<string, GraphJsonScalar> }>;
  violatedAbsencePatterns: Array<{ index: number; sourceRole: string; targetRole: string; edgeType: string; edgeIds: string[] }>;
  unresolvedAbsencePatterns: Array<{ index: number; sourceRole: string; targetRole: string; edgeType: string }>;
  supportingEdges: Array<{
    index: number;
    sourceRole: string;
    targetRole: string;
    edgeType: string;
    attributes?: Record<string, GraphJsonScalar>;
    edgeIds: string[];
  }>;
  temporalEvidence?: {
    semantics: "coValid" | "orderedByStart";
    maximumSpan?: { value: number; unit: GraphTemporalMetricUnit };
    spanViolation?: boolean;
    timeValue?: number;
    unavailablePatterns: Array<{ index: number; sourceRole: string; targetRole: string; edgeType: string }>;
    inactivePatterns: Array<{ index: number; sourceRole: string; targetRole: string; edgeType: string }>;
    orderViolations: Array<{ firstIndex: number; secondIndex: number }>;
    supportingEdges: Array<{
      index: number;
      sourceRole: string;
      targetRole: string;
      edgeType: string;
      attributes?: Record<string, GraphJsonScalar>;
      edgeIds: string[];
      startTimeValue?: number;
    }>;
  };
}

export interface TypedMotifEdgeAdditionCandidate {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  sourceNode: number;
  targetNode: number;
  edgeType: string;
  attributes?: Record<string, GraphJsonScalar>;
  cost: number;
  recordIndex: number;
  validity?: { from: number; to: number };
}

export interface TypedMotifCounterfactual {
  templateId: string;
  label: string;
  totalCost: number;
  match: TypedMotifMatch;
  addedEdges: Array<{
    id: string;
    sourceNodeId: string;
    targetNodeId: string;
    edgeType: string;
    attributes?: Record<string, GraphJsonScalar>;
    cost: number;
    patternIndexes: number[];
    validity?: { from: number; to: number };
  }>;
}

function parseCounterfactualTime(value: unknown, path: string): number {
  const normalized = parseGraphTimeValue(value);
  if (normalized !== null) return normalized;
  throw new TypeError(`${path} must be a safe integer or a valid ISO date`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function requireName(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${path} must be a non-empty string`);
  }
  return value.trim();
}

function requireNames(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${path} must be a non-empty array`);
  }
  const names = value.map((name, index) => requireName(name, `${path}[${index}]`));
  if (new Set(names).size !== names.length) throw new TypeError(`${path} must not contain duplicates`);
  return names;
}

function requireScalarAttributes(value: unknown, path: string): Record<string, GraphJsonScalar> | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value) || Object.keys(value).length === 0) {
    throw new TypeError(`${path} must be a non-empty object of aliases and scalar values`);
  }
  const attributes: Array<[string, GraphJsonScalar]> = [];
  for (const alias of Object.keys(value).sort()) {
    requireName(alias, `${path}.<alias>`);
    const attributeValue = value[alias];
    if (!(typeof attributeValue === "string" || typeof attributeValue === "boolean" ||
      (typeof attributeValue === "number" && Number.isFinite(attributeValue)))) {
      throw new TypeError(`${path}.${alias} must be a string, a finite number, or a boolean`);
    }
    attributes.push([alias, attributeValue]);
  }
  return Object.fromEntries(attributes);
}

function motifEdgeAttributeBody(attributes: Record<string, GraphJsonScalar> | undefined, edgeVariable: string): string[] {
  return Object.entries(attributes ?? {}).map(([alias, value]) =>
    `edge_attribute(${edgeVariable},${escapeAspString(alias)},${serializeAspRepairValue(value)})`
  );
}

function motifNodeAttributeBody(attributes: Record<string, GraphJsonScalar> | undefined, nodeVariable: string): string[] {
  return Object.entries(attributes ?? {}).map(([alias, value]) =>
    `node_attribute(${nodeVariable},${escapeAspString(alias)},${serializeAspRepairValue(value)})`
  );
}

function motifCandidateRules(
  roles: Array<{ name: string; nodeTypes: string[]; attributes?: Record<string, GraphJsonScalar> }>
): string[] {
  return roles.flatMap((role, index) => {
    const roleId = index + 1;
    const attributeConditions = motifNodeAttributeBody(role.attributes, "N")
      .map((condition) => `, ${condition}`)
      .join("");
    return [
      `motif_candidate(${roleId},N) :- motif_role_type(${roleId},T), node_type(N,T), candidate_node(N)${attributeConditions}.`
    ];
  });
}

/** Compiles a typed role-based motif with positive edges and optional closed-world absences. */
export function buildTypedMotifProgram(
  templateInput: GraphMotifTemplate | unknown,
  direction: GraphDirection,
  group = "",
  nearMatch = false,
  nearMatchTemporal = false,
  temporalEncoding?: AspTemporalEncoding
): CompiledMotifTemplate {
  if (nearMatchTemporal && !nearMatch) {
    throw new TypeError("The temporal why-not requires near-match mode");
  }
  if (direction !== "directed" && direction !== "undirected") {
    throw new TypeError("The graph direction must be 'directed' or 'undirected'");
  }
  if (!isRecord(templateInput)) throw new TypeError("The motif template must be a JSON object");
  const id = requireName(templateInput.id, "motif.id");
  const label = templateInput.label === undefined
    ? id
    : requireName(templateInput.label, "motif.label");
  const temporalInput = templateInput.temporal;
  let temporal = false;
  let temporalSemantics: CompiledMotifTemplate["temporalSemantics"];
  let strictTemporalOrder = false;
  let maximumSpan: CompiledMotifTemplate["maximumSpan"];
  if (temporalInput !== undefined) {
    if (!isRecord(temporalInput)) {
      throw new TypeError("motif.temporal must be a JSON object");
    }
    if (temporalInput.semantics === "coValid") {
      if (Object.hasOwn(temporalInput, "strict")) {
        throw new TypeError("motif.temporal.strict is allowed only with semantics: 'orderedByStart'");
      }
      temporalSemantics = "coValid";
    } else if (temporalInput.semantics === "orderedByStart") {
      if (temporalInput.strict !== undefined && typeof temporalInput.strict !== "boolean") {
        throw new TypeError("motif.temporal.strict must be a boolean");
      }
      if (temporalInput.maximumSpan !== undefined) {
        if (!isRecord(temporalInput.maximumSpan)) {
          throw new TypeError("motif.temporal.maximumSpan must be an object with value and unit");
        }
        const value = temporalInput.maximumSpan.value;
        const unit = temporalInput.maximumSpan.unit;
        if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > 2_147_483_647 ||
          !["milliseconds", "seconds", "minutes", "hours", "days"].includes(String(unit))) {
          throw new TypeError("motif.temporal.maximumSpan requires a non-negative integer value and a unit among milliseconds/seconds/minutes/hours/days");
        }
        maximumSpan = { value, unit: unit as GraphTemporalMetricUnit };
      }
      temporalSemantics = "orderedByStart";
      strictTemporalOrder = temporalInput.strict === true;
    } else {
      throw new TypeError("motif.temporal.semantics must be 'coValid' or 'orderedByStart'");
    }
    if (temporalInput.maximumSpan !== undefined && temporalInput.semantics !== "orderedByStart") {
      throw new TypeError("motif.temporal.maximumSpan applies only to semantics: 'orderedByStart'");
    }
    temporal = true;
  }
  if (maximumSpan && !temporalEncoding?.metricAvailable(maximumSpan.unit)) {
    const numericUnitHint = temporalEncoding?.domain === "integer" && !temporalEncoding.numericUnit
      ? "; dichiarare graphMapping.edge.validity.numericUnit per i timestamp numerici"
      : "";
    throw new RangeError(`motif.temporal.maximumSpan is not applicable: the graph times cannot be represented exactly in ${maximumSpan.unit}${numericUnitHint}`);
  }
  if (maximumSpan && nearMatch && !nearMatchTemporal) {
    throw new TypeError("A motif with maximumSpan requires the temporal why-not diagnosis");
  }
  if (nearMatchTemporal && !temporal) {
    throw new TypeError("The temporal why-not requires a template with temporal semantics");
  }
  if (!isRecord(templateInput.roles) || Object.keys(templateInput.roles).length < 2) {
    throw new TypeError("motif.roles must declare at least two roles");
  }

  const roles = Object.entries(templateInput.roles).map(([name, roleInput]) => {
    const roleName = requireName(name, "motif.roles.<role>");
    if (!isRecord(roleInput)) throw new TypeError(`motif.roles.${roleName} must be an object`);
    const attributes = requireScalarAttributes(roleInput.attributes, `motif.roles.${roleName}.attributes`);
    return {
      name: roleName,
      nodeTypes: requireNames(roleInput.nodeTypes, `motif.roles.${roleName}.nodeTypes`),
      ...(attributes ? { attributes } : {})
    };
  });
  if (new Set(roles.map((role) => role.name)).size !== roles.length) {
    throw new TypeError("motif.roles must not contain duplicate names after normalization");
  }
  const roleIndex = new Map(roles.map((role, index) => [role.name, index + 1]));

  if (!Array.isArray(templateInput.edges) || templateInput.edges.length === 0) {
    throw new TypeError("motif.edges must contain at least one relation");
  }
  const edges = templateInput.edges.map((edgeInput, index) => {
    if (!isRecord(edgeInput)) throw new TypeError(`motif.edges[${index}] must be an object`);
    const sourceRole = requireName(edgeInput.sourceRole, `motif.edges[${index}].sourceRole`);
    const targetRole = requireName(edgeInput.targetRole, `motif.edges[${index}].targetRole`);
    const edgeType = requireName(edgeInput.edgeType, `motif.edges[${index}].edgeType`);
    if (!roleIndex.has(sourceRole) || !roleIndex.has(targetRole)) {
      throw new TypeError(`motif.edges[${index}] references an undeclared role`);
    }
    const attributes = requireScalarAttributes(edgeInput.attributes, `motif.edges[${index}].attributes`);
    return {
      sourceRole,
      targetRole,
      edgeType,
      ...(attributes ? { attributes } : {})
    };
  });
  if (templateInput.closedWorld !== undefined && typeof templateInput.closedWorld !== "boolean") {
    throw new TypeError("motif.closedWorld must be a boolean");
  }
  const absentEdgesInput = templateInput.absentEdges;
  let absentEdges: Array<{ sourceRole: string; targetRole: string; edgeType: string }> = [];
  if (absentEdgesInput !== undefined) {
    if (!Array.isArray(absentEdgesInput) || absentEdgesInput.length === 0) {
      throw new TypeError("motif.absentEdges must contain at least one relation to verify as absent");
    }
    if (templateInput.closedWorld !== true) {
      throw new TypeError("motif.absentEdges requires closedWorld: true to declare that the visible data is complete");
    }
    if (temporal) {
      throw new TypeError("motif.absentEdges is not allowed in temporal templates: absence requires explicit temporal semantics");
    }
    absentEdges = absentEdgesInput.map((edgeInput, index) => {
      if (!isRecord(edgeInput)) throw new TypeError(`motif.absentEdges[${index}] must be an object`);
      const sourceRole = requireName(edgeInput.sourceRole, `motif.absentEdges[${index}].sourceRole`);
      const targetRole = requireName(edgeInput.targetRole, `motif.absentEdges[${index}].targetRole`);
      const edgeType = requireName(edgeInput.edgeType, `motif.absentEdges[${index}].edgeType`);
      if (!roleIndex.has(sourceRole) || !roleIndex.has(targetRole)) {
        throw new TypeError(`motif.absentEdges[${index}] references an undeclared role`);
      }
      return { sourceRole, targetRole, edgeType };
    });
  }

  const inducedEdgeTypes = templateInput.inducedEdgeTypes === undefined
    ? []
    : requireNames(templateInput.inducedEdgeTypes, "motif.inducedEdgeTypes");
  const hasNegativeSemantics = absentEdges.length > 0 || inducedEdgeTypes.length > 0;
  if (hasNegativeSemantics && templateInput.closedWorld !== true) {
    throw new TypeError("motif.absentEdges and motif.inducedEdgeTypes require closedWorld: true to declare that the visible data is complete");
  }
  if (hasNegativeSemantics && temporal) {
    throw new TypeError("motif.absentEdges and motif.inducedEdgeTypes are not allowed in temporal templates: absence requires explicit temporal semantics");
  }
  if (templateInput.closedWorld === true && !hasNegativeSemantics) {
    throw new TypeError("motif.closedWorld: true requires at least one relation in motif.absentEdges or a type in motif.inducedEdgeTypes");
  }

  const edgeSignature = (sourceRole: string, targetRole: string, edgeType: string) => {
    const endpoints = direction === "undirected"
      ? [sourceRole, targetRole].sort()
      : [sourceRole, targetRole];
    return JSON.stringify([...endpoints, edgeType]);
  };
  const edgeConditionSignature = (sourceRole: string, targetRole: string, edgeType: string, attributes?: Record<string, GraphJsonScalar>) =>
    JSON.stringify([edgeSignature(sourceRole, targetRole, edgeType), attributes ?? {}]);
  const edgeSignatures = edges.map((edge) => edgeSignature(edge.sourceRole, edge.targetRole, edge.edgeType));
  if (new Set(edgeSignatures).size !== edgeSignatures.length) {
    throw new TypeError("motif.edges contains duplicate relations; explicitly declare a multiplicity semantics");
  }
  const absentEdgeSignatures = absentEdges.map((edge) => edgeSignature(edge.sourceRole, edge.targetRole, edge.edgeType));
  if (new Set(absentEdgeSignatures).size !== absentEdgeSignatures.length) {
    throw new TypeError("motif.absentEdges contains duplicate relations");
  }
  if (absentEdgeSignatures.some((signature) => edgeSignatures.includes(signature))) {
    throw new TypeError("The same typed relation cannot be required both present and absent in the same template");
  }

  if (inducedEdgeTypes.length > 0) {
    const knownAbsenceSignatures = new Set(absentEdgeSignatures);
    for (let sourceIndex = 0; sourceIndex < roles.length; sourceIndex += 1) {
      const firstTargetIndex = direction === "directed" ? 0 : sourceIndex;
      for (let targetIndex = firstTargetIndex; targetIndex < roles.length; targetIndex += 1) {
        const sourceRole = roles[sourceIndex].name;
        const targetRole = roles[targetIndex].name;
        for (const edgeType of inducedEdgeTypes) {
          const signature = edgeSignature(sourceRole, targetRole, edgeType);
          if (edgeSignatures.includes(signature) || knownAbsenceSignatures.has(signature)) continue;
          absentEdges.push({ sourceRole, targetRole, edgeType });
          absentEdgeSignatures.push(signature);
          knownAbsenceSignatures.add(signature);
        }
      }
    }
  }

  const symmetricRolesInput = templateInput.symmetricRoles ?? [];
  if (!Array.isArray(symmetricRolesInput)) throw new TypeError("motif.symmetricRoles must be an array");
  const usedSymmetryRoles = new Set<string>();
  const symmetricRolePairs: Array<[string, string]> = [];
  for (const [groupIndex, roleGroupInput] of symmetricRolesInput.entries()) {
    const roleGroup = requireNames(roleGroupInput, `motif.symmetricRoles[${groupIndex}]`);
    if (roleGroup.length < 2) throw new TypeError(`motif.symmetricRoles[${groupIndex}] requires at least two roles`);
    const firstRole = roles.find((role) => role.name === roleGroup[0]);
    if (!firstRole) throw new TypeError(`Undeclared symmetric role: ${roleGroup[0]}`);
    const firstTypes = [...firstRole.nodeTypes].sort().join("\u0000");
    const firstAttributes = JSON.stringify(firstRole.attributes ?? {});
    for (const roleName of roleGroup) {
      const role = roles.find((candidate) => candidate.name === roleName);
      if (!role) throw new TypeError(`Undeclared symmetric role: ${roleName}`);
      if ([...role.nodeTypes].sort().join("\u0000") !== firstTypes) {
        throw new TypeError(`Symmetric roles must allow the same node types (${roleName})`);
      }
      if (JSON.stringify(role.attributes ?? {}) !== firstAttributes) {
        throw new TypeError(`Symmetric roles must require the same node attributes (${roleName})`);
      }
      if (usedSymmetryRoles.has(roleName)) {
        throw new TypeError(`The role '${roleName}' appears in more than one symmetry group`);
      }
      usedSymmetryRoles.add(roleName);
    }
    for (let index = 0; index < roleGroup.length - 1; index += 1) {
      const [firstRole, secondRole] = [roleGroup[index], roleGroup[index + 1]];
      const swapRole = (roleName: string) => roleName === firstRole
        ? secondRole
        : roleName === secondRole
          ? firstRole
          : roleName;
      const swappedSignaturesInOrder = edges.map((edge) => {
        return edgeConditionSignature(
          swapRole(edge.sourceRole), swapRole(edge.targetRole), edge.edgeType, edge.attributes
        );
      });
      const swappedAbsentSignatures = absentEdges.map((edge) =>
        edgeSignature(swapRole(edge.sourceRole), swapRole(edge.targetRole), edge.edgeType)
      );
      const swappedSignatures = temporalSemantics === "orderedByStart"
        ? swappedSignaturesInOrder
        : [
            ...swappedSignaturesInOrder.map((signature) => `present:${signature}`),
            ...swappedAbsentSignatures.map((signature) => `absent:${signature}`)
          ].sort();
      const actualSignatures = temporalSemantics === "orderedByStart"
        ? edges.map((edge) => edgeConditionSignature(edge.sourceRole, edge.targetRole, edge.edgeType, edge.attributes))
        : [
            ...edges.map((edge) => `present:${edgeConditionSignature(edge.sourceRole, edge.targetRole, edge.edgeType, edge.attributes)}`),
            ...absentEdgeSignatures.map((signature) => `absent:${signature}`)
          ].sort();
      if (JSON.stringify(actualSignatures) !== JSON.stringify(swappedSignatures)) {
        throw new TypeError(`The roles '${firstRole}' and '${secondRole}' are not symmetric in the template structure`);
      }
      symmetricRolePairs.push([firstRole, secondRole]);
    }
  }

  const facts: string[] = [];
  roles.forEach((role, index) => {
    const roleId = index + 1;
    facts.push(`motif_role(${roleId}).`);
    for (const nodeType of role.nodeTypes) {
      facts.push(`motif_role_type(${roleId},${escapeAspString(nodeType)}).`);
    }
  });
  edges.forEach((edge, index) => {
    facts.push(
      `motif_edge(${index + 1},${roleIndex.get(edge.sourceRole)},${roleIndex.get(edge.targetRole)},${escapeAspString(edge.edgeType)}).`
    );
  });
  absentEdges.forEach((edge, index) => {
    facts.push(
      `motif_absent_edge(${index + 1},${roleIndex.get(edge.sourceRole)},${roleIndex.get(edge.targetRole)},${escapeAspString(edge.edgeType)}).`
    );
  });

  const domainRules = group
    ? [`candidate_node(N) :- node(N), group(N, ${escapeAspString(group)}).`]
    : ["candidate_node(N) :- node(N)."];
  const symmetryRules = symmetricRolePairs.map(([firstRole, secondRole]) =>
    `:- motif_match(${roleIndex.get(firstRole)},N1), motif_match(${roleIndex.get(secondRole)},N2), N1 > N2.`
  );
  const nearMatchSymmetryRules = nearMatch
    ? symmetricRolePairs.map(([firstRole, secondRole]) =>
      `:- motif_match(${roleIndex.get(secondRole)},_), not motif_match(${roleIndex.get(firstRole)},_).`
    )
    : [];
  const directionRules = direction === "undirected"
    ? ["motif_edge_relation(E,U,V,T) :- edge_type(E,T), edge_source(E,U), edge_target(E,V).", "motif_edge_relation(E,U,V,T) :- edge_type(E,T), edge_source(E,V), edge_target(E,U)."]
    : ["motif_edge_relation(E,U,V,T) :- edge_type(E,T), edge_source(E,U), edge_target(E,V)."];
  const motifRules = nearMatch
    ? [
      "0 { motif_match(R,N) : motif_candidate(R,N) } 1 :- motif_role(R).",
      "motif_role_unassigned(R) :- motif_role(R), not motif_match(R,_).",
      "motif_edge_missing(I) :- motif_edge(I,R1,R2,_), motif_match(R1,_), motif_match(R2,_), not motif_edge_satisfied(I).",
      "motif_edge_unresolved(I) :- motif_edge(I,R1,R2,_), not motif_match(R1,_).",
      "motif_edge_unresolved(I) :- motif_edge(I,R1,R2,_), not motif_match(R2,_).",
      "motif_absent_edge_unresolved(I) :- motif_absent_edge(I,R1,R2,_), not motif_match(R1,_).",
      "motif_absent_edge_unresolved(I) :- motif_absent_edge(I,R1,R2,_), not motif_match(R2,_)."
    ]
    : [
      "1 { motif_match(R,N) : motif_candidate(R,N) } 1 :- motif_role(R)."
    ];
  const temporalRules = !nearMatch && temporalSemantics === "coValid"
    ? [
      "motif_candidate_time(T) :- edge_valid_from(_,T).",
      "motif_edge_active(I,E,T) :- motif_edge_witness(I,E), edge_valid_from(E,From), edge_valid_to(E,To), motif_candidate_time(T), From <= T, T <= To.",
      "motif_pattern_active(I,T) :- motif_edge_active(I,_,T).",
      "motif_pattern_missing(T) :- motif_candidate_time(T), motif_edge(I,_,_,_), not motif_pattern_active(I,T).",
      "motif_time_valid(T) :- motif_candidate_time(T), not motif_pattern_missing(T).",
      "1 { motif_time(T) : motif_time_valid(T) } 1.",
      ":- motif_time(T), motif_time_valid(S), S < T.",
      "motif_edge_support(I,E) :- motif_edge_active(I,E,T), motif_time(T).",
      "#show motif_time/1.",
      "#show motif_edge_support/2."
    ]
    : !nearMatch && temporalSemantics === "orderedByStart"
      ? [
        "1 { motif_ordered_support(I,E,T) : motif_edge_witness(I,E), edge_valid_from(E,T), edge_valid_to(E,To), T <= To } 1 :- motif_edge(I,_,_,_).",
        `:- motif_ordered_support(I,_,T), motif_ordered_support(J,_,S), I < J, T ${strictTemporalOrder ? ">=" : ">"} S.`,
        "#show motif_ordered_support/3."
      ]
      : nearMatch
        ? []
        : ["motif_edge_support(I,E) :- motif_edge_witness(I,E).", "#show motif_edge_support/2."];
  const temporalNearMatchRules = nearMatchTemporal && temporalSemantics === "coValid"
    ? [
      "motif_temporal_interval(I,E,From,To) :- motif_edge_witness(I,E), edge_valid_from(E,From), edge_valid_to(E,To), From <= To.",
      "motif_temporal_valid(I) :- motif_temporal_interval(I,_,_,_).",
      "motif_temporal_unavailable(I) :- motif_edge_satisfied(I), not motif_temporal_valid(I).",
      "motif_candidate_time(From) :- motif_temporal_interval(_,_,From,_).",
      "motif_candidate_time(To) :- motif_temporal_interval(_,_,_,To).",
      "motif_pattern_active(I,T) :- motif_temporal_interval(I,_,From,To), motif_candidate_time(T), From <= T, T <= To.",
      "1 { motif_diagnostic_time(T) : motif_candidate_time(T) } 1 :- motif_candidate_time(_).",
      "motif_temporal_inactive(I) :- motif_temporal_valid(I), motif_diagnostic_time(T), not motif_pattern_active(I,T).",
      "motif_diagnostic_active(I,E) :- motif_temporal_interval(I,E,From,To), motif_diagnostic_time(T), From <= T, T <= To.",
      "#minimize { 1@1,I : motif_temporal_unavailable(I); 1@1,I : motif_temporal_inactive(I) }.",
      "#show motif_diagnostic_time/1.",
      "#show motif_diagnostic_active/2.",
      "#show motif_temporal_unavailable/1.",
      "#show motif_temporal_inactive/1."
    ]
    : nearMatchTemporal && temporalSemantics === "orderedByStart"
      ? [
        "motif_temporal_interval(I,E,T) :- motif_edge_witness(I,E), edge_valid_from(E,T), edge_valid_to(E,To), T <= To.",
        "motif_temporal_valid(I) :- motif_temporal_interval(I,_,_).",
        "motif_temporal_unavailable(I) :- motif_edge_satisfied(I), not motif_temporal_valid(I).",
        "1 { motif_diagnostic_support(I,E,T) : motif_temporal_interval(I,E,T) } 1 :- motif_temporal_valid(I).",
        ...edges.slice(0, -1).map((_, index) => `motif_adjacent(${index + 1},${index + 2}).`),
        `motif_order_violation(I,J) :- motif_adjacent(I,J), motif_diagnostic_support(I,_,T), motif_diagnostic_support(J,_,S), T ${strictTemporalOrder ? ">=" : ">"} S.`,
        "#minimize { 1@1,I,J : motif_order_violation(I,J); 1@1,I : motif_temporal_unavailable(I) }.",
        ...(maximumSpan ? [
          `motif_temporal_span_violation :- motif_diagnostic_support(1,E1,_), motif_diagnostic_support(${edges.length},E2,_), edge_valid_from_metric(E1,${escapeAspString(maximumSpan.unit)},M1), edge_valid_from_metric(E2,${escapeAspString(maximumSpan.unit)},M2), M2 - M1 > ${maximumSpan.value}.`,
          "#minimize { 1@1,span : motif_temporal_span_violation }.",
          "#show motif_temporal_span_violation/0."
        ] : []),
        "#show motif_diagnostic_support/3.",
        "#show motif_temporal_unavailable/1.",
        "#show motif_order_violation/2."
      ]
      : [];
  const temporalMetricRules = maximumSpan
    ? [
      `edge_valid_from_metric(E,${escapeAspString(maximumSpan.unit)},M) :- edge_valid_from(E,T), asp_time_metric(${escapeAspString(maximumSpan.unit)},T,M).`,
      ...(nearMatchTemporal ? [] : [
        `:- motif_ordered_support(1,E1,_), motif_ordered_support(${edges.length},E2,_), edge_valid_from_metric(E1,${escapeAspString(maximumSpan.unit)},M1), edge_valid_from_metric(E2,${escapeAspString(maximumSpan.unit)},M2), M2 - M1 > ${maximumSpan.value}.`
      ])
    ]
    : [];
  const rules = [
    ...domainRules,
    ...motifCandidateRules(roles),
    ...motifRules,
    ":- motif_match(R1,N), motif_match(R2,N), R1 < R2.",
    ...symmetryRules,
    ...nearMatchSymmetryRules,
    ...directionRules,
    ...edges.map((edge, index) =>
      `motif_edge_witness(${index + 1},E) :- motif_edge(${index + 1},${roleIndex.get(edge.sourceRole)},${roleIndex.get(edge.targetRole)},${escapeAspString(edge.edgeType)}), motif_match(${roleIndex.get(edge.sourceRole)},U), motif_match(${roleIndex.get(edge.targetRole)},V), motif_edge_relation(E,U,V,${escapeAspString(edge.edgeType)})${motifEdgeAttributeBody(edge.attributes, "E").map((condition) => `, ${condition}`).join("")}.`
    ),
    "motif_edge_satisfied(I) :- motif_edge_witness(I,_).",
    "motif_absent_edge_violation_witness(I,E) :- motif_absent_edge(I,R1,R2,T), motif_match(R1,U), motif_match(R2,V), motif_edge_relation(E,U,V,T).",
    "motif_absent_edge_violated(I) :- motif_absent_edge_violation_witness(I,_).",
    ...(nearMatch
      ? [
        `#minimize { 1@${nearMatchTemporal ? 3 : 2},R : motif_role_unassigned(R) }.`,
        `#minimize { 1@${nearMatchTemporal ? 2 : 1},missing,I : motif_edge_missing(I); 1@${nearMatchTemporal ? 2 : 1},forbidden,I : motif_absent_edge_violated(I) }.`,
        "#show motif_role_unassigned/1.",
        "#show motif_edge_missing/1.",
        "#show motif_edge_unresolved/1.",
        "#show motif_absent_edge_violated/1.",
        "#show motif_absent_edge_unresolved/1.",
        "#show motif_absent_edge_violation_witness/2.",
        "#show motif_edge_witness/2."
      ]
      : [
        ":- motif_edge(I,_,_,_), not motif_edge_satisfied(I).",
        ":- motif_absent_edge_violated(I)."
      ]),
    "#show motif_match/2.",
    ...temporalRules,
    ...temporalNearMatchRules,
    ...temporalMetricRules
  ];

  return {
    id,
    label,
    temporal,
    temporalSemantics,
    strictTemporalOrder,
    maximumSpan,
    ...(maximumSpan && temporalEncoding?.domain
      ? { metricTimeDomain: temporalEncoding.domain }
      : {}),
    ...(maximumSpan && temporalEncoding?.numericUnit
      ? { metricNumericTimeUnit: temporalEncoding.numericUnit }
      : {}),
    nearMatch,
    nearMatchTemporal,
    roles,
    edges,
    absentEdges,
    inducedEdgeTypes,
    closedWorld: absentEdges.length > 0,
    program: [...facts, ...rules].join("\n")
  };
}

/** Builds an exact aggregate query without returning one solver model per motif instance. */
export interface TypedMotifCountProgramOptions {
  /** Restricts the first ordered pattern to these ASP-encoded valid-from values for disjoint batching. */
  firstPatternStartValues?: readonly number[];
  /** Restricts the first ordered pattern to these ASP edge-record indexes for disjoint batching. */
  firstPatternEdgeIndexes?: readonly number[];
  /** Restricts the first role to these ASP node indexes for disjoint batching. */
  firstRoleNodeIndexes?: readonly number[];
  /** Metric encoding shared with the serialized graph facts. */
  temporalEncoding?: AspTemporalEncoding;
}

export function buildTypedMotifCountProgram(
  templateInput: GraphMotifTemplate | unknown,
  direction: GraphDirection,
  group = "",
  options: TypedMotifCountProgramOptions = {}
): { template: CompiledMotifTemplate; program: string } {
  const template = buildTypedMotifProgram(templateInput, direction, group, false, false, options.temporalEncoding);
  const firstPatternStartValues = options.firstPatternStartValues === undefined
    ? undefined
    : [...new Set(options.firstPatternStartValues)];
  const firstPatternEdgeIndexes = options.firstPatternEdgeIndexes === undefined
    ? undefined
    : [...new Set(options.firstPatternEdgeIndexes)];
  const firstRoleNodeIndexes = options.firstRoleNodeIndexes === undefined
    ? undefined
    : [...new Set(options.firstRoleNodeIndexes)];
  if (firstPatternStartValues !== undefined) {
    if (template.temporalSemantics !== "orderedByStart") {
      throw new TypeError("Count partitioning requires temporal.semantics: 'orderedByStart'");
    }
    if (firstPatternStartValues.length === 0 || firstPatternStartValues.some((value) =>
      !Number.isSafeInteger(value) || value < -2_147_483_648 || value > 2_147_483_647
    )) {
      throw new TypeError("firstPatternStartValues must contain valid, non-empty integer ASP values");
    }
  }
  if (firstPatternEdgeIndexes !== undefined) {
    if (template.temporalSemantics !== "orderedByStart") {
      throw new TypeError("Per-record count partitioning requires temporal.semantics: 'orderedByStart'");
    }
    if (firstPatternEdgeIndexes.length === 0 || firstPatternEdgeIndexes.some((value) =>
      !Number.isSafeInteger(value) || value < 1 || value > 2_147_483_647
    )) {
      throw new TypeError("firstPatternEdgeIndexes must contain valid, non-empty ASP edge indexes");
    }
  }
  if (firstRoleNodeIndexes !== undefined && (firstRoleNodeIndexes.length === 0 || firstRoleNodeIndexes.some((value) =>
    !Number.isSafeInteger(value) || value < 1 || value > 2_147_483_647
  ))) {
    throw new TypeError("firstRoleNodeIndexes must contain valid, non-empty ASP node indexes");
  }
  const roleIndex = new Map(template.roles.map((role, index) => [role.name, index + 1]));
  const roleVariables = template.roles.map((_, index) => `N${index + 1}`);
  const facts: string[] = [];
  template.roles.forEach((role, index) => {
    const roleId = index + 1;
    facts.push(`motif_role(${roleId}).`);
    for (const nodeType of role.nodeTypes) {
      facts.push(`motif_role_type(${roleId},${escapeAspString(nodeType)}).`);
    }
  });
  template.edges.forEach((edge, index) => {
    facts.push(`motif_edge(${index + 1},${roleIndex.get(edge.sourceRole)},${roleIndex.get(edge.targetRole)},${escapeAspString(edge.edgeType)}).`);
  });
  template.absentEdges.forEach((edge, index) => {
    facts.push(`motif_absent_edge(${index + 1},${roleIndex.get(edge.sourceRole)},${roleIndex.get(edge.targetRole)},${escapeAspString(edge.edgeType)}).`);
  });
  for (const value of firstPatternStartValues ?? []) {
    facts.push(`motif_count_first_start(${value}).`);
  }
  for (const edgeIndex of firstPatternEdgeIndexes ?? []) {
    facts.push(`motif_count_first_edge(${edgeIndex}).`);
  }
  for (const nodeIndex of firstRoleNodeIndexes ?? []) {
    facts.push(`motif_count_first_role(${nodeIndex}).`);
  }

  const body = [
    ...template.roles.flatMap((_, index) => [
      `motif_candidate(${index + 1},${roleVariables[index]})`,
      ...(index === 0 && firstRoleNodeIndexes !== undefined
        ? [`motif_count_first_role(${roleVariables[index]})`]
        : [])
    ]),
    ...roleVariables.flatMap((first, index) => roleVariables.slice(index + 1).map((second) => `${first} != ${second}`))
  ];

  // Reuse the canonical ordering constraints already validated by the normal template compiler.
  for (const line of template.program.split("\n")) {
    const symmetryMatch = /^:- motif_match\((\d+),N1\), motif_match\((\d+),N2\), N1 > N2\.$/.exec(line);
    if (symmetryMatch) {
      body.push(`N${symmetryMatch[1]} <= N${symmetryMatch[2]}`);
    }
  }

  const edgeVariables = template.edges.map((_, index) => `E${index + 1}`);
  const timeVariables = template.edges.map((_, index) => `T${index + 1}`);
  if (firstPatternStartValues !== undefined) {
    body.push(`motif_count_first_start(${timeVariables[0]})`);
  }
  if (firstPatternEdgeIndexes !== undefined) {
    body.push(`motif_count_first_edge(${edgeVariables[0]})`);
  }
  const temporalDomainRules: string[] = [];
  if (template.temporalSemantics === "coValid") {
    temporalDomainRules.push("motif_candidate_time(T) :- edge_valid_from(_,T).");
    body.push("motif_candidate_time(T)");
  }
  template.edges.forEach((edge, index) => {
    const source = `N${roleIndex.get(edge.sourceRole)}`;
    const target = `N${roleIndex.get(edge.targetRole)}`;
    body.push(`motif_edge_relation(${edgeVariables[index]},${source},${target},${escapeAspString(edge.edgeType)})`);
    body.push(...motifEdgeAttributeBody(edge.attributes, edgeVariables[index]));
    if (template.temporalSemantics === "coValid") {
      body.push(`edge_valid_from(${edgeVariables[index]},From${index + 1})`);
      body.push(`edge_valid_to(${edgeVariables[index]},To${index + 1})`);
      body.push(`From${index + 1} <= T`);
      body.push(`T <= To${index + 1}`);
    } else if (template.temporalSemantics === "orderedByStart") {
      body.push(`edge_valid_from(${edgeVariables[index]},${timeVariables[index]})`);
      body.push(`edge_valid_to(${edgeVariables[index]},To${index + 1})`);
      body.push(`${timeVariables[index]} <= To${index + 1}`);
    }
  });
  if (template.maximumSpan) {
    const unit = escapeAspString(template.maximumSpan.unit);
    body.push(`edge_valid_from_metric(E1,${unit},MetricFirst)`);
    body.push(`edge_valid_from_metric(E${template.edges.length},${unit},MetricLast)`);
    body.push(`MetricLast - MetricFirst <= ${template.maximumSpan.value}`);
  }
  for (const edge of template.absentEdges) {
    const source = `N${roleIndex.get(edge.sourceRole)}`;
    const target = `N${roleIndex.get(edge.targetRole)}`;
    body.push(`not motif_edge_relation(_,${source},${target},${escapeAspString(edge.edgeType)})`);
  }
  if (template.temporalSemantics === "orderedByStart") {
    for (let first = 0; first < timeVariables.length; first += 1) {
      for (let second = first + 1; second < timeVariables.length; second += 1) {
        const operator = template.strictTemporalOrder ? "<" : "<=";
        body.push(`${timeVariables[first]} ${operator} ${timeVariables[second]}`);
      }
    }
  }

  const countedTuple = template.temporalSemantics === "orderedByStart"
    ? [...roleVariables, ...edgeVariables.flatMap((edge, index) => [edge, timeVariables[index]])]
    : roleVariables;
  const commonProgram = [
    ...facts,
    ...(group
      ? [`candidate_node(N) :- node(N), group(N, ${escapeAspString(group)}).`]
      : ["candidate_node(N) :- node(N)."]),
    ...motifCandidateRules(template.roles),
    ...(direction === "undirected"
      ? [
          "motif_edge_relation(E,U,V,T) :- edge_type(E,T), edge_source(E,U), edge_target(E,V).",
          "motif_edge_relation(E,U,V,T) :- edge_type(E,T), edge_source(E,V), edge_target(E,U)."
        ]
      : ["motif_edge_relation(E,U,V,T) :- edge_type(E,T), edge_source(E,U), edge_target(E,V)."]),
    ...(template.maximumSpan
      ? [`edge_valid_from_metric(E,${escapeAspString(template.maximumSpan.unit)},M) :- edge_valid_from(E,T), asp_time_metric(${escapeAspString(template.maximumSpan.unit)},T,M).`]
      : [])
  ];

  const program = [
    ...commonProgram,
    ...temporalDomainRules,
    `motif_count(N) :- N = #count { ${countedTuple.join(",")} : ${body.join(", ")} }.`,
    "#show motif_count/1."
  ].join("\n");
  return { template, program };
}

/** Parses the single exact count emitted by buildTypedMotifCountProgram. */
export function parseTypedMotifCount(witnesses: unknown): string | undefined {
  const counts = new Set<string>();
  for (const witness of Array.isArray(witnesses) ? witnesses : []) {
    const value = witness !== null && typeof witness === "object"
      ? (witness as Record<string, unknown>).Value
      : undefined;
    for (const atom of Array.isArray(value) ? value : []) {
      if (typeof atom !== "string") continue;
      const match = /^motif_count\((\d+)\)$/.exec(atom);
      if (match) counts.add(match[1]);
    }
  }
  return counts.size === 1 ? [...counts][0] : undefined;
}

/** Finds one lexicographically best partial role assignment and its missing structural patterns. */
export function buildTypedMotifNearMatchProgram(
  templateInput: GraphMotifTemplate | unknown,
  direction: GraphDirection,
  group = "",
  temporalEncoding?: AspTemporalEncoding
): CompiledMotifTemplate {
  return buildTypedMotifProgram(templateInput, direction, group, true, false, temporalEncoding);
}

/** Finds the best partial temporal motif match and reports the chosen temporal witnesses or blockers. */
export function buildTypedMotifTemporalNearMatchProgram(
  templateInput: GraphMotifTemplate | unknown,
  direction: GraphDirection,
  group = "",
  temporalEncoding?: AspTemporalEncoding
): CompiledMotifTemplate {
  return buildTypedMotifProgram(templateInput, direction, group, true, true, temporalEncoding);
}

/** Finds a minimum-cost set of explicitly authorized hypothetical edge additions that satisfies a motif. */
export function buildTypedMotifCompletionCounterfactualProgram(
  templateInput: GraphMotifTemplate | unknown,
  direction: GraphDirection,
  group: string,
  candidatesInput: unknown,
  temporalEncoding?: AspTemporalEncoding
): { template: CompiledMotifTemplate; candidates: TypedMotifEdgeAdditionCandidate[]; program: string } {
  const template = buildTypedMotifProgram(templateInput, direction, group, false, false, temporalEncoding);
  if (!Array.isArray(candidatesInput) || candidatesInput.length === 0) {
    throw new TypeError("graphAnalysis.counterfactuals.edgeAdditions must list at least one candidate edge");
  }
  const seenIds = new Set<string>();
  const seenRecordIndexes = new Set<number>();
  const aspValidityByRecord = new Map<number, { from: number; to: number }>();
  let maximumPossibleCost = 0;
  const candidates = candidatesInput.map((input, index): TypedMotifEdgeAdditionCandidate => {
    if (!isRecord(input)) {
      throw new TypeError(`edgeAdditions[${index}] must be an object`);
    }
    const id = requireName(input.id, `edgeAdditions[${index}].id`);
    const sourceNodeId = requireName(input.sourceNodeId, `edgeAdditions[${index}].sourceNodeId`);
    const targetNodeId = requireName(input.targetNodeId, `edgeAdditions[${index}].targetNodeId`);
    const edgeType = requireName(input.edgeType, `edgeAdditions[${index}].edgeType`);
    const attributes = requireScalarAttributes(input.attributes, `edgeAdditions[${index}].attributes`);
    const sourceNode = input.sourceNode;
    const targetNode = input.targetNode;
    const cost = input.cost;
    const recordIndex = input.recordIndex;
    if (typeof sourceNode !== "number" || !Number.isSafeInteger(sourceNode) || sourceNode < 1 ||
      typeof targetNode !== "number" || !Number.isSafeInteger(targetNode) || targetNode < 1) {
      throw new TypeError(`edgeAdditions[${index}] must refer to two valid ASP nodes`);
    }
    if (sourceNode === targetNode) throw new TypeError(`edgeAdditions[${index}] cannot be a self-loop`);
    if (typeof cost !== "number" || !Number.isSafeInteger(cost) || cost < 1) {
      throw new TypeError(`edgeAdditions[${index}].cost must be a positive safe integer`);
    }
    if (typeof recordIndex !== "number" || !Number.isSafeInteger(recordIndex) || recordIndex < 1 || seenRecordIndexes.has(recordIndex)) {
      throw new TypeError(`edgeAdditions[${index}].recordIndex must be a unique positive ASP index`);
    }
    if (seenIds.has(id)) throw new TypeError(`edgeAdditions contains the duplicate ID '${id}'`);
    seenIds.add(id);
    seenRecordIndexes.add(recordIndex);
    maximumPossibleCost += cost;
    if (!Number.isSafeInteger(maximumPossibleCost)) {
      throw new TypeError("The sum of candidate costs exceeds the JavaScript safe integer");
    }

    let validity: TypedMotifEdgeAdditionCandidate["validity"];
    if (template.temporal) {
      if (!isRecord(input.validity) || input.validity.from === undefined || input.validity.to === undefined) {
        throw new TypeError(`edgeAdditions[${index}].validity must declare from and to for a temporal motif`);
      }
      validity = {
        from: parseCounterfactualTime(input.validity.from, `edgeAdditions[${index}].validity.from`),
        to: parseCounterfactualTime(input.validity.to, `edgeAdditions[${index}].validity.to`)
      };
      if (validity.from > validity.to) {
        throw new TypeError(`edgeAdditions[${index}].validity.from must be less than or equal to to`);
      }
      const aspFrom = temporalEncoding ? temporalEncoding.encode(input.validity.from) : validity.from;
      const aspTo = temporalEncoding ? temporalEncoding.encode(input.validity.to) : validity.to;
      if (aspFrom === null || aspTo === null) {
        throw new RangeError(`edgeAdditions[${index}].validity is not included in the graph's ASP temporal encoding`);
      }
      aspValidityByRecord.set(recordIndex, { from: aspFrom, to: aspTo });
    }

    return {
      id,
      sourceNodeId,
      targetNodeId,
      sourceNode,
      targetNode,
      edgeType,
      ...(attributes ? { attributes } : {}),
      cost,
      recordIndex,
      ...(validity ? { validity } : {})
    };
  });

  const candidateFacts = candidates.flatMap((candidate) => [
    `cf_candidate_edge(${candidate.recordIndex},${candidate.sourceNode},${candidate.targetNode},${escapeAspString(candidate.edgeType)},${candidate.cost}).`,
    ...Object.entries(candidate.attributes ?? {}).map(([alias, value]) =>
      `cf_candidate_attribute(${candidate.recordIndex},${escapeAspString(alias)},${serializeAspRepairValue(value)}).`
    ),
    ...(candidate.validity
      ? (() => {
        const encoded = aspValidityByRecord.get(candidate.recordIndex);
        if (!encoded) throw new RangeError(`edgeAdditions.${candidate.id}.validity was not encoded for ASP`);
        return [`cf_candidate_interval(${candidate.recordIndex},${encoded.from},${encoded.to}).`];
      })()
      : [])
  ]);
  const candidateRules = [
    "{ cf_add_edge(E) } :- cf_candidate_edge(E,_,_,_,_).",
    "edge_record(E) :- cf_add_edge(E).",
    "edge_source(E,U) :- cf_add_edge(E), cf_candidate_edge(E,U,_,_,_).",
    "edge_target(E,V) :- cf_add_edge(E), cf_candidate_edge(E,_,V,_,_).",
    "edge_type(E,T) :- cf_add_edge(E), cf_candidate_edge(E,_,_,T,_).",
    "edge_attribute(E,A,V) :- cf_add_edge(E), cf_candidate_attribute(E,A,V).",
    "edge_valid_from(E,From) :- cf_add_edge(E), cf_candidate_interval(E,From,_).",
    "edge_valid_to(E,To) :- cf_add_edge(E), cf_candidate_interval(E,_,To).",
    "#minimize { Cost,E : cf_add_edge(E), cf_candidate_edge(E,_,_,_,Cost) }.",
    "#show cf_add_edge/1."
  ];
  return {
    template,
    candidates,
    program: [template.program, ...candidateFacts, ...candidateRules].join("\n")
  };
}

function metricSpanFromValues(
  first: number,
  last: number,
  unit: GraphTemporalMetricUnit,
  domain: "integer" | "date" | undefined,
  numericUnit: GraphTemporalMetricUnit | undefined
): number | null {
  const difference = last - first;
  if (!Number.isSafeInteger(difference) || difference < 0 || !domain) return null;
  const factor: Record<GraphTemporalMetricUnit, bigint> = {
    milliseconds: 1n,
    seconds: 1_000n,
    minutes: 60_000n,
    hours: 3_600_000n,
    days: 86_400_000n
  };
  if (domain === "integer" && numericUnit === undefined) return null;
  const sourceFactor = domain === "date" ? 1n : factor[numericUnit!];
  const scaledDifference = BigInt(difference) * sourceFactor;
  if (scaledDifference % factor[unit] !== 0n) return null;
  const span = scaledDifference / factor[unit];
  return span <= 2_147_483_647n ? Number(span) : null;
}

/** Maps role assignments and supporting edge records back to source IDs. */
export function parseTypedMotifMatches(
  witnesses: unknown,
  template: CompiledMotifTemplate,
  reverseNodeIndex: Record<number, string>,
  reverseSourceNodeIndex: Record<number, string>,
  reverseEdgeIndex: Record<number, string>,
  syntheticSupportIndices: ReadonlySet<number> = new Set(),
  decodeTemporalValue?: (value: number) => number | undefined
): TypedMotifMatch[] {
  const seen = new Set<string>();
  const matches: TypedMotifMatch[] = [];
  for (const witness of Array.isArray(witnesses) ? witnesses : []) {
    const value = witness !== null && typeof witness === "object"
      ? (witness as Record<string, unknown>).Value
      : undefined;
    const roleNodeIndices = new Map<number, number>();
    const supportIndices = new Map<number, number[]>();
    const orderedSupportIndices = new Map<number, Array<{ edgeIndex: number; startTimeValue?: number }>>();
    let timeValue: number | undefined;
    for (const atom of Array.isArray(value) ? value : []) {
      if (typeof atom !== "string") continue;
      const roleMatch = /^motif_match\((\d+),(\d+)\)$/.exec(atom);
      if (roleMatch) {
        roleNodeIndices.set(Number(roleMatch[1]), Number(roleMatch[2]));
        continue;
      }
      const supportMatch = /^motif_edge_support\((\d+),(\d+)\)$/.exec(atom);
      if (supportMatch) {
        const patternIndex = Number(supportMatch[1]);
        const edgeIndices = supportIndices.get(patternIndex) ?? [];
        edgeIndices.push(Number(supportMatch[2]));
        supportIndices.set(patternIndex, edgeIndices);
        continue;
      }
      const orderedSupportMatch = /^motif_ordered_support\((\d+),(\d+),(-?\d+)\)$/.exec(atom);
      if (orderedSupportMatch) {
        const patternIndex = Number(orderedSupportMatch[1]);
        const supportRecords = orderedSupportIndices.get(patternIndex) ?? [];
        const rawTime = Number(orderedSupportMatch[3]);
        const startTimeValue = decodeTemporalValue ? decodeTemporalValue(rawTime) : rawTime;
        supportRecords.push({
          edgeIndex: Number(orderedSupportMatch[2]),
          ...(startTimeValue === undefined ? {} : { startTimeValue })
        });
        orderedSupportIndices.set(patternIndex, supportRecords);
        continue;
      }
      const timeMatch = /^motif_time\((-?\d+)\)$/.exec(atom);
      if (timeMatch) {
        const rawTime = Number(timeMatch[1]);
        timeValue = decodeTemporalValue ? decodeTemporalValue(rawTime) : rawTime;
      }
    }

    if (roleNodeIndices.size !== template.roles.length) continue;
    const roleEntries: Array<[string, TypedMotifMatch["roles"][string]]> = [];
    const nodeIds: string[] = [];
    let valid = true;
    template.roles.forEach((role, index) => {
      const nodeIndex = roleNodeIndices.get(index + 1);
      const nodeId = nodeIndex === undefined ? undefined : reverseNodeIndex[nodeIndex];
      const sourceId = nodeIndex === undefined ? undefined : reverseSourceNodeIndex[nodeIndex];
      if (!nodeId || !sourceId) {
        valid = false;
        return;
      }
      roleEntries.push([role.name, {
        nodeId,
        sourceId,
        ...(role.attributes ? { requiredAttributes: role.attributes } : {})
      }]);
      nodeIds.push(nodeId);
    });
    if (!valid) continue;
    const roles = Object.fromEntries(roleEntries) as TypedMotifMatch["roles"];

    if (template.temporalSemantics === "orderedByStart") {
      const hasOneMappedWitnessPerPattern = template.edges.every((_, index) => {
        const support = orderedSupportIndices.get(index + 1) ?? [];
        return support.length === 1 &&
          (Boolean(reverseEdgeIndex[support[0].edgeIndex]) || syntheticSupportIndices.has(support[0].edgeIndex));
      });
      if (!hasOneMappedWitnessPerPattern) continue;
    }

    if (template.maximumSpan) {
      const firstStart = orderedSupportIndices.get(1)?.[0]?.startTimeValue;
      const lastStart = orderedSupportIndices.get(template.edges.length)?.[0]?.startTimeValue;
      if (firstStart === undefined || lastStart === undefined) continue;
      const observedSpan = metricSpanFromValues(
        firstStart,
        lastStart,
        template.maximumSpan.unit,
        template.metricTimeDomain,
        template.metricNumericTimeUnit
      );
      if (observedSpan === null || observedSpan > template.maximumSpan.value) continue;
    }

    const roleKey = template.roles.map((role) => roles[role.name].nodeId).join("\u0000");
    const orderedSupportKey = template.temporalSemantics === "orderedByStart"
      ? template.edges.map((_, index) => (orderedSupportIndices.get(index + 1) ?? [])
          .map((support) => `${support.edgeIndex}@${support.startTimeValue}`)
          .sort()
          .join(",")).join("\u0000")
      : "";
    const key = `${roleKey}\u0001${orderedSupportKey}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const supportingEdges = template.edges.map((edge, index) => ({
      ...edge,
      edgeIds: template.temporalSemantics === "orderedByStart"
        ? [...new Set((orderedSupportIndices.get(index + 1) ?? [])
            .map((support) => reverseEdgeIndex[support.edgeIndex])
            .filter((edgeId): edgeId is string => Boolean(edgeId)))].sort()
        : [...new Set((supportIndices.get(index + 1) ?? [])
            .map((edgeIndex) => reverseEdgeIndex[edgeIndex])
            .filter((edgeId): edgeId is string => Boolean(edgeId)))].sort(),
      ...(template.temporalSemantics === "orderedByStart"
        ? { startTimeValue: orderedSupportIndices.get(index + 1)?.[0]?.startTimeValue }
        : {})
    }));
    matches.push({
      templateId: template.id,
      label: template.label,
      ...(template.maximumSpan ? { maximumSpan: template.maximumSpan } : {}),
      timeValue,
      roles,
      nodeIds,
      supportingEdges,
      ...(template.inducedEdgeTypes.length > 0
        ? { inducedEdgeTypes: [...template.inducedEdgeTypes] }
        : {}),
      ...(template.closedWorld
        ? { absenceConditions: template.absentEdges.map((edge) => ({ ...edge })) }
        : {})
    });
  }
  return matches;
}

/** Maps one minimum-cost completion model to observed and hypothetical edge records. */
export function parseTypedMotifCompletionCounterfactuals(
  witnesses: unknown,
  template: CompiledMotifTemplate,
  candidates: TypedMotifEdgeAdditionCandidate[],
  reverseNodeIndex: Record<number, string>,
  reverseSourceNodeIndex: Record<number, string>,
  reverseEdgeIndex: Record<number, string>,
  decodeTemporalValue?: (value: number) => number | undefined
): TypedMotifCounterfactual[] {
  const candidateByRecord = new Map(candidates.map((candidate) => [candidate.recordIndex, candidate]));
  const syntheticSupportIndices = new Set(candidateByRecord.keys());
  const allWitnesses = Array.isArray(witnesses)
    ? witnesses.filter((witness) => witness !== null && typeof witness === "object")
    : [];
  const costsOf = (witness: unknown): number[] => {
    const costs = (witness as Record<string, unknown>).Costs;
    return Array.isArray(costs) && costs.every((cost) => typeof cost === "number")
      ? costs as number[]
      : [];
  };
  const compareCosts = (left: number[], right: number[]): number => {
    for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
      const difference = (left[index] ?? 0) - (right[index] ?? 0);
      if (difference !== 0) return difference;
    }
    return 0;
  };
  let bestCosts: number[] | undefined;
  for (const witness of allWitnesses) {
    const costs = costsOf(witness);
    if (costs.length > 0 && (!bestCosts || compareCosts(costs, bestCosts) < 0)) bestCosts = costs;
  }
  if (!bestCosts) return [];

  const results: TypedMotifCounterfactual[] = [];
  const seen = new Set<string>();
  const optimalWitnesses = allWitnesses.filter((witness) => compareCosts(costsOf(witness), bestCosts!) === 0);
  for (const witness of optimalWitnesses) {
    const value = (witness as Record<string, unknown>).Value;
    const atoms = (Array.isArray(value) ? value : []).filter((atom): atom is string => typeof atom === "string");
    const addedRecordIndexes = atoms
      .map((atom) => /^cf_add_edge\((\d+)\)$/.exec(atom))
      .filter((match): match is RegExpExecArray => Boolean(match))
      .map((match) => Number(match[1]));
    const selectedCandidates = addedRecordIndexes
      .map((recordIndex) => candidateByRecord.get(recordIndex))
      .filter((candidate): candidate is TypedMotifEdgeAdditionCandidate => Boolean(candidate));
    if (selectedCandidates.length !== addedRecordIndexes.length) continue;
    const supportsByCandidate = new Map<number, Set<number>>();
    for (const atom of atoms) {
      const support = /^motif_edge_support\((\d+),(\d+)\)$/.exec(atom) ??
        /^motif_ordered_support\((\d+),(\d+),-?\d+\)$/.exec(atom);
      if (!support) continue;
      const patternIndex = Number(support[1]);
      const recordIndex = Number(support[2]);
      if (!candidateByRecord.has(recordIndex)) continue;
      const indexes = supportsByCandidate.get(recordIndex) ?? new Set<number>();
      indexes.add(patternIndex);
      supportsByCandidate.set(recordIndex, indexes);
    }
    if (selectedCandidates.some((candidate) => !supportsByCandidate.get(candidate.recordIndex)?.size)) continue;
    const matches = parseTypedMotifMatches(
      [witness],
      template,
      reverseNodeIndex,
      reverseSourceNodeIndex,
      reverseEdgeIndex,
      syntheticSupportIndices,
      decodeTemporalValue
    );
    const match = matches[0];
    if (!match) continue;
    const addedEdges = selectedCandidates.map((candidate) => ({
      id: candidate.id,
      sourceNodeId: candidate.sourceNodeId,
      targetNodeId: candidate.targetNodeId,
      edgeType: candidate.edgeType,
      ...(candidate.attributes ? { attributes: candidate.attributes } : {}),
      cost: candidate.cost,
      patternIndexes: [...(supportsByCandidate.get(candidate.recordIndex) ?? [])].sort((left, right) => left - right),
      ...(candidate.validity ? { validity: candidate.validity } : {})
    }));
    const totalCost = addedEdges.reduce((sum, edge) => sum + edge.cost, 0);
    if (!Number.isSafeInteger(totalCost) || compareCosts([totalCost], bestCosts) !== 0) continue;
    const key = `${template.roles.map((role) => match.roles[role.name]?.nodeId ?? "").join("\u0000")}\u0001${addedEdges.map((edge) => edge.id).sort().join("\u0000")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({ templateId: template.id, label: template.label, totalCost, match, addedEdges });
  }
  return results;
}

/** Parses the best structural near-match and reports violated or unresolved absence conditions. */
export function parseTypedMotifNearMatches(
  witnesses: unknown,
  template: CompiledMotifTemplate,
  reverseNodeIndex: Record<number, string>,
  reverseSourceNodeIndex: Record<number, string>,
  reverseEdgeIndex: Record<number, string>,
  decodeTemporalValue?: (value: number) => number | undefined
): TypedMotifNearMatch[] {
  const results: TypedMotifNearMatch[] = [];
  const seenDiagnostics = new Set<string>();
  const canonicalize = (item: unknown): unknown => {
    if (Array.isArray(item)) {
      return item.map(canonicalize).sort((left, right) => {
        const leftKey = JSON.stringify(left);
        const rightKey = JSON.stringify(right);
        return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
      });
    }
    if (item !== null && typeof item === "object") {
      return Object.fromEntries(Object.entries(item)
        .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
        .map(([key, value]) => [key, canonicalize(value)]));
    }
    return item;
  };
  const candidates = Array.isArray(witnesses)
    ? witnesses.filter((witness) => witness !== null && typeof witness === "object")
    : [];
  const costsOf = (witness: unknown): number[] => {
    const costs = (witness as Record<string, unknown>).Costs;
    return Array.isArray(costs) && costs.every((cost) => typeof cost === "number")
      ? costs as number[]
      : [];
  };
  const compareCosts = (left: number[], right: number[]): number => {
    for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
      const difference = (left[index] ?? 0) - (right[index] ?? 0);
      if (difference !== 0) return difference;
    }
    return 0;
  };
  let bestCosts: number[] | undefined;
  for (const witness of candidates) {
    const costs = costsOf(witness);
    if (costs.length > 0 && (!bestCosts || compareCosts(costs, bestCosts) < 0)) bestCosts = costs;
  }
  const selectedWitnesses = bestCosts
    ? candidates.filter((witness) => compareCosts(costsOf(witness), bestCosts!) === 0)
    : [];
  for (const witness of selectedWitnesses) {
    const value = witness !== null && typeof witness === "object"
      ? (witness as Record<string, unknown>).Value
      : undefined;
    const roleNodeIndices = new Map<number, number>();
    const missingRoleIndices = new Set<number>();
    const missingPatternIndices = new Set<number>();
    const unresolvedPatternIndices = new Set<number>();
    const violatedAbsenceIndices = new Set<number>();
    const unresolvedAbsenceIndices = new Set<number>();
    const absenceViolationWitnessIndices = new Map<number, number[]>();
    const edgeWitnessIndices = new Map<number, number[]>();
    const temporalUnavailableIndices = new Set<number>();
    const temporalInactiveIndices = new Set<number>();
    const temporalSupportIndices = new Map<number, Array<{ edgeIndex: number; startTimeValue?: number }>>();
    const orderViolationPairs = new Set<string>();
    let temporalSpanViolation = false;
    let temporalTimeValue: number | undefined;
    for (const atom of Array.isArray(value) ? value : []) {
      if (typeof atom !== "string") continue;
      const roleMatch = /^motif_match\((\d+),(\d+)\)$/.exec(atom);
      if (roleMatch) {
        roleNodeIndices.set(Number(roleMatch[1]), Number(roleMatch[2]));
        continue;
      }
      const missingRoleMatch = /^motif_role_unassigned\((\d+)\)$/.exec(atom);
      if (missingRoleMatch) {
        missingRoleIndices.add(Number(missingRoleMatch[1]));
        continue;
      }
      const missingPatternMatch = /^motif_edge_missing\((\d+)\)$/.exec(atom);
      if (missingPatternMatch) {
        missingPatternIndices.add(Number(missingPatternMatch[1]));
        continue;
      }
      const unresolvedPatternMatch = /^motif_edge_unresolved\((\d+)\)$/.exec(atom);
      if (unresolvedPatternMatch) {
        unresolvedPatternIndices.add(Number(unresolvedPatternMatch[1]));
        continue;
      }
      const violatedAbsenceMatch = /^motif_absent_edge_violated\((\d+)\)$/.exec(atom);
      if (violatedAbsenceMatch) {
        violatedAbsenceIndices.add(Number(violatedAbsenceMatch[1]));
        continue;
      }
      const unresolvedAbsenceMatch = /^motif_absent_edge_unresolved\((\d+)\)$/.exec(atom);
      if (unresolvedAbsenceMatch) {
        unresolvedAbsenceIndices.add(Number(unresolvedAbsenceMatch[1]));
        continue;
      }
      const absenceViolationWitnessMatch = /^motif_absent_edge_violation_witness\((\d+),(\d+)\)$/.exec(atom);
      if (absenceViolationWitnessMatch) {
        const index = Number(absenceViolationWitnessMatch[1]);
        const edgeIndices = absenceViolationWitnessIndices.get(index) ?? [];
        edgeIndices.push(Number(absenceViolationWitnessMatch[2]));
        absenceViolationWitnessIndices.set(index, edgeIndices);
        continue;
      }
      const edgeMatch = /^motif_edge_witness\((\d+),(\d+)\)$/.exec(atom);
      if (edgeMatch) {
        const index = Number(edgeMatch[1]);
        const edgeIndices = edgeWitnessIndices.get(index) ?? [];
        edgeIndices.push(Number(edgeMatch[2]));
        edgeWitnessIndices.set(index, edgeIndices);
        continue;
      }
      const temporalTimeMatch = /^motif_diagnostic_time\((-?\d+)\)$/.exec(atom);
      if (temporalTimeMatch) {
        const rawTime = Number(temporalTimeMatch[1]);
        temporalTimeValue = decodeTemporalValue ? decodeTemporalValue(rawTime) : rawTime;
        continue;
      }
      const temporalSupportMatch = /^motif_diagnostic_(?:active|support)\((\d+),(\d+)(?:,(-?\d+))?\)$/.exec(atom);
      if (temporalSupportMatch) {
        const index = Number(temporalSupportMatch[1]);
        const records = temporalSupportIndices.get(index) ?? [];
        const rawTime = temporalSupportMatch[3] === undefined ? undefined : Number(temporalSupportMatch[3]);
        const startTimeValue = rawTime === undefined
          ? undefined
          : decodeTemporalValue ? decodeTemporalValue(rawTime) : rawTime;
        records.push({
          edgeIndex: Number(temporalSupportMatch[2]),
          ...(startTimeValue === undefined ? {} : { startTimeValue })
        });
        temporalSupportIndices.set(index, records);
        continue;
      }
      const temporalUnavailableMatch = /^motif_temporal_unavailable\((\d+)\)$/.exec(atom);
      if (temporalUnavailableMatch) {
        temporalUnavailableIndices.add(Number(temporalUnavailableMatch[1]));
        continue;
      }
      const temporalInactiveMatch = /^motif_temporal_inactive\((\d+)\)$/.exec(atom);
      if (temporalInactiveMatch) {
        temporalInactiveIndices.add(Number(temporalInactiveMatch[1]));
        continue;
      }
      const orderViolationMatch = /^motif_order_violation\((\d+),(\d+)\)$/.exec(atom);
      if (orderViolationMatch) {
        orderViolationPairs.add(`${Number(orderViolationMatch[1])}:${Number(orderViolationMatch[2])}`);
        continue;
      }
      if (atom === "motif_temporal_span_violation") temporalSpanViolation = true;
    }

    const roleEntries: Array<[string, TypedMotifNearMatch["roles"][string]]> = [];
    let valid = true;
    template.roles.forEach((role, index) => {
      const nodeIndex = roleNodeIndices.get(index + 1);
      if (nodeIndex === undefined) return;
      const nodeId = reverseNodeIndex[nodeIndex];
      const sourceId = reverseSourceNodeIndex[nodeIndex];
      if (!nodeId || !sourceId) {
        valid = false;
        return;
      }
      roleEntries.push([role.name, {
        nodeId,
        sourceId,
        ...(role.attributes ? { requiredAttributes: role.attributes } : {})
      }]);
    });
    if (!valid || template.roles.some((_, index) => {
      const isMapped = roleNodeIndices.has(index + 1);
      return isMapped === missingRoleIndices.has(index + 1);
    })) continue;
    const roles = Object.fromEntries(roleEntries) as TypedMotifNearMatch["roles"];

    const patterns = template.edges.map((edge, index) => ({ index: index + 1, ...edge }));
    const absencePatterns = template.absentEdges.map((edge, index) => ({ index: index + 1, ...edge }));
    const temporalPatterns = patterns;
    const temporalEvidence = template.nearMatchTemporal && template.temporalSemantics
      ? {
        semantics: template.temporalSemantics,
        ...(template.maximumSpan ? { maximumSpan: template.maximumSpan, spanViolation: temporalSpanViolation } : {}),
        ...(temporalTimeValue === undefined ? {} : { timeValue: temporalTimeValue }),
        unavailablePatterns: temporalPatterns.filter((pattern) => temporalUnavailableIndices.has(pattern.index)),
        inactivePatterns: temporalPatterns.filter((pattern) => temporalInactiveIndices.has(pattern.index)),
        orderViolations: [...orderViolationPairs].map((pair) => {
          const [firstIndex, secondIndex] = pair.split(":").map(Number);
          return { firstIndex, secondIndex };
        }).sort((left, right) => left.firstIndex - right.firstIndex || left.secondIndex - right.secondIndex),
        supportingEdges: temporalPatterns.map((pattern) => ({
          ...pattern,
          edgeIds: [...new Set((temporalSupportIndices.get(pattern.index) ?? [])
            .map((support) => reverseEdgeIndex[support.edgeIndex])
            .filter((edgeId): edgeId is string => Boolean(edgeId)))].sort(),
          ...((temporalSupportIndices.get(pattern.index) ?? []).length === 1 &&
            temporalSupportIndices.get(pattern.index)?.[0]?.startTimeValue !== undefined
            ? { startTimeValue: temporalSupportIndices.get(pattern.index)?.[0]?.startTimeValue }
            : {})
        }))
      }
      : undefined;
    const nearMatch: TypedMotifNearMatch = {
      templateId: template.id,
      label: template.label,
      roles,
      missingRoles: template.roles.flatMap((role, index) => missingRoleIndices.has(index + 1) ? [role.name] : []),
      missingPatterns: patterns.filter((pattern) => missingPatternIndices.has(pattern.index)),
      unresolvedPatterns: patterns.filter((pattern) => unresolvedPatternIndices.has(pattern.index)),
      violatedAbsencePatterns: absencePatterns
        .filter((pattern) => violatedAbsenceIndices.has(pattern.index))
        .map((pattern) => ({
          ...pattern,
          edgeIds: [...new Set((absenceViolationWitnessIndices.get(pattern.index) ?? [])
            .map((edgeIndex) => reverseEdgeIndex[edgeIndex])
            .filter((edgeId): edgeId is string => Boolean(edgeId)))].sort()
        })),
      unresolvedAbsencePatterns: absencePatterns.filter((pattern) => unresolvedAbsenceIndices.has(pattern.index)),
      supportingEdges: patterns.map((pattern) => ({
        ...pattern,
        edgeIds: [...new Set((edgeWitnessIndices.get(pattern.index) ?? [])
          .map((edgeIndex) => reverseEdgeIndex[edgeIndex])
          .filter((edgeId): edgeId is string => Boolean(edgeId)))].sort()
      })),
      ...(temporalEvidence ? { temporalEvidence } : {})
    };
    const signature = JSON.stringify(canonicalize(nearMatch));
    if (seenDiagnostics.has(signature)) continue;
    seenDiagnostics.add(signature);
    results.push(nearMatch);
  }
  return results;
}

