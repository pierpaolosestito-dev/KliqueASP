import { csvCell } from "../csvExport.ts";
import type { StructuralEdgeEvidence } from "./structuralEdgeEvidence.ts";
import type {
  BoundedPathNoRouteCertificate,
  KCorePeelingCertificate,
  ModularityPartition,
  StructuralTask,
  TypedPathNoRouteCertificate,
  TypedPathTemporalSemantics
} from "./structuralTasks.ts";

/** CSV text and the file name it is downloaded as. */
export interface StructuralCsvFile {
  filename: string;
  csv: string;
}

function row(values: unknown[]): string {
  return values.map(csvCell).join(",");
}

export interface ResultSetsCsvOptions {
  task: StructuralTask;
  parameter: number | string;
  resultSets: string[][];
  selectedGroup: string;
  selectedTargetGroup: string;
  directedGraph: boolean;
  kCoreMode: string;
  minimumCutCost?: number;
  minimumNodeRemovalCost?: number;
  sourceIdByNodeId: Record<string, string>;
  sourceIdByEdgeId: Record<string, string>;
  evidence: StructuralEdgeEvidence;
}

/** One row per result set (k-plexes, k-core, components, shortest path, dominating sets, separators). */
export function buildStructuralResultSetsCsv(options: ResultSetsCsvOptions): StructuralCsvFile | null {
  const { task, parameter, resultSets, selectedGroup, selectedTargetGroup, directedGraph, kCoreMode } = options;
  if (!resultSets.length) return null;
  const edgeTask = task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator";
  const costAwareTask = task === "minimumCostEdgeSeparator" || task === "minimumCostNodeSeparator";
  const kPlexTask = task === "kPlex" || task === "maximalKPlex";
  const parameterizedTask = kPlexTask || task === "kCore" || task === "path";
  const header = kPlexTask
    ? "task,parameter,plex_semantics,eligible_group,size,nodes"
    : edgeTask
      ? task === "minimumCostEdgeSeparator"
        ? "task,parameter,eligible_group,target_group,size,total_removal_cost,edges,edge_provenance"
        : "task,parameter,eligible_group,target_group,size,edges,edge_provenance"
      : task === "kCore"
        ? "task,parameter,k_core_mode,eligible_group,size,nodes"
        : costAwareTask
          ? "task,parameter,eligible_group,target_group,size,total_removal_cost,nodes"
          : "task,parameter,eligible_group,target_group,size,nodes";
  const rows = [`${header},structured_witness_json`];
  for (const nodeSet of resultSets) {
    const taskParameter = parameterizedTask ? parameter : "";
    const sourceIds = nodeSet.map((id) => edgeTask
      ? options.sourceIdByEdgeId[id] ?? id
      : options.sourceIdByNodeId[id] ?? id);
    const values: unknown[] = kPlexTask
      ? [task, taskParameter, task === "kPlex" ? "maximum_cardinality" : "inclusion_maximal", selectedGroup, nodeSet.length, sourceIds.join(" | ")]
      : task === "kCore"
        ? [task, taskParameter, directedGraph ? kCoreMode : "undirected", selectedGroup, nodeSet.length, sourceIds.join(" | ")]
        : [task, taskParameter, selectedGroup, task === "dominatingSet" ? selectedTargetGroup : "", nodeSet.length,
          ...(task === "minimumCostEdgeSeparator" ? [options.minimumCutCost ?? ""] : []),
          ...(task === "minimumCostNodeSeparator" ? [options.minimumNodeRemovalCost ?? ""] : []),
          sourceIds.join(" | ")];
    if (edgeTask) values.push(options.evidence.provenanceSummary(nodeSet));
    values.push(JSON.stringify({
      element_ids: sourceIds,
      ...(edgeTask ? { supporting_edge_evidence: options.evidence.structuredEvidence(nodeSet) } : {})
    }));
    rows.push(row(values));
  }
  const filename = task === "components"
    ? "connected_components.csv"
    : task === "weakComponents"
      ? "weakly_connected_components.csv"
      : task === "strongComponents"
        ? "strongly_connected_components.csv"
        : task === "path"
          ? `shortest_path_max_${parameter}_edges.csv`
          : task === "dominatingSet"
            ? "minimum_dominating_set.csv"
            : task === "minimumNodeSeparator"
              ? "minimum_node_separator.csv"
              : task === "minimumCostNodeSeparator"
                ? "minimum_cost_node_separator.csv"
                : task === "minimumEdgeSeparator"
                  ? "minimum_edge_separator.csv"
                  : task === "minimumCostEdgeSeparator"
                    ? "minimum_cost_edge_separator.csv"
                    : `${task === "kPlex" ? "maximum_k_plex" : task === "maximalKPlex" ? "maximal_k_plex" : "k_core"}_${parameter}.csv`;
  return { filename, csv: rows.join("\n") };
}

export interface TypedPathCsvOptions {
  path: string[];
  edgeTypeSequence: string[];
  edgeIdsByStep: string[][];
  temporalSemantics: "static" | TypedPathTemporalSemantics;
  commonTimeValue?: number;
  startTimeValuesByStep: number[];
  sourceIdByNodeId: Record<string, string>;
  evidence: StructuralEdgeEvidence;
}

/** One row per step of a typed path (static or temporal). */
export function buildTypedPathCsv(options: TypedPathCsvOptions): StructuralCsvFile | null {
  const { path, edgeTypeSequence, edgeIdsByStep, temporalSemantics, sourceIdByNodeId, evidence } = options;
  if (!path.length || edgeIdsByStep.length !== edgeTypeSequence.length) return null;
  const temporal = temporalSemantics !== "static";
  const rows = [temporal
    ? "step,edge_type,from_node,to_node,temporal_semantics,common_time_value,step_start_time_value,supporting_edge_ids,supporting_edge_provenance,structured_witness_json"
    : "step,edge_type,from_node,to_node,supporting_edge_ids,supporting_edge_provenance,structured_witness_json"];
  edgeTypeSequence.forEach((edgeType, index) => {
    const sourceNode = sourceIdByNodeId[path[index]] ?? path[index];
    const targetNode = sourceIdByNodeId[path[index + 1]] ?? path[index + 1];
    const edgeIds = evidence.structuredIds(edgeIdsByStep[index]);
    if (temporal) {
      const startTimeValue = options.startTimeValuesByStep[index];
      rows.push(row([
        index + 1, edgeType, sourceNode, targetNode, temporalSemantics,
        options.commonTimeValue ?? "", startTimeValue ?? "",
        edgeIds.join(" | "),
        evidence.provenanceSummary(edgeIdsByStep[index]),
        JSON.stringify({
          step: index + 1,
          edge_type: edgeType,
          from_node: sourceNode,
          to_node: targetNode,
          temporal_semantics: temporalSemantics,
          ...(options.commonTimeValue !== undefined ? { common_time_value: options.commonTimeValue } : {}),
          ...(startTimeValue !== undefined ? { step_start_time_value: startTimeValue } : {}),
          supporting_edge_ids: edgeIds,
          supporting_edge_evidence: evidence.structuredEvidence(edgeIdsByStep[index])
        })
      ]));
      return;
    }
    rows.push(row([
      index + 1, edgeType, sourceNode, targetNode,
      edgeIds.join(" | "),
      evidence.provenanceSummary(edgeIdsByStep[index]),
      JSON.stringify({
        step: index + 1,
        edge_type: edgeType,
        from_node: sourceNode,
        to_node: targetNode,
        supporting_edge_ids: edgeIds,
        supporting_edge_evidence: evidence.structuredEvidence(edgeIdsByStep[index])
      })
    ]));
  });
  return { filename: temporal ? "typed_path_temporal.csv" : "typed_path.csv", csv: rows.join("\n") };
}

export interface PathWitnessCsvOptions {
  path: string[];
  edgeIdsByStep: string[][];
  sourceIdByNodeId: Record<string, string>;
  sourceIdByEdgeId: Record<string, string>;
  evidence: StructuralEdgeEvidence;
}

/** Edge records supporting each step of a shortest path. */
export function buildPathWitnessCsv(options: PathWitnessCsvOptions): StructuralCsvFile | null {
  const { path, edgeIdsByStep, sourceIdByNodeId, sourceIdByEdgeId, evidence } = options;
  if (!path.length || edgeIdsByStep.length !== path.length - 1) return null;
  const rows = [row(["step", "from_node", "to_node", "supporting_edge_records", "supporting_edge_provenance", "structured_witness_json"])];
  edgeIdsByStep.forEach((edgeIds, step) => {
    rows.push(row([
      step + 1,
      sourceIdByNodeId[path[step]] ?? path[step],
      sourceIdByNodeId[path[step + 1]] ?? path[step + 1],
      edgeIds.map((edgeId) => sourceIdByEdgeId[edgeId] ?? edgeId).join(" | "),
      evidence.provenanceSummary(edgeIds),
      JSON.stringify({
        supporting_edge_ids: evidence.structuredIds(edgeIds),
        supporting_edge_evidence: evidence.structuredEvidence(edgeIds)
      })
    ]));
  });
  return { filename: "shortest_path_witnesses.csv", csv: rows.join("\n") };
}

/** Nodes reachable within each bound when no path exists within the limit. */
export function buildBoundedPathNoRouteCsv(
  certificate: BoundedPathNoRouteCertificate,
  sourceIdByNodeId: Record<string, string>
): StructuralCsvFile {
  const rows = [row(["maximum_path_length", "reachable_with_at_most", "node_id"])];
  for (const layer of certificate.reachableByDepth) {
    for (const nodeId of layer.nodeIds) {
      rows.push(row([certificate.maximumLength, layer.depth, sourceIdByNodeId[nodeId] ?? nodeId]));
    }
  }
  return { filename: "bounded_path_why_not_certificate.csv", csv: rows.join("\n") };
}

/** Nodes reachable after each prefix of the type sequence when no simple typed path exists. */
export function buildTypedPathStaticNoRouteCsv(
  certificate: TypedPathNoRouteCertificate,
  sourceIdByNodeId: Record<string, string>
): StructuralCsvFile {
  const rows = [row(["prefix_length", "next_edge_type", "reachable_node_ids", "goal_reachable_as_walk", "structured_witness_json"])];
  for (const layer of certificate.reachableByStep) {
    rows.push(row([
      layer.step,
      layer.step === 0 ? "" : certificate.edgeTypeSequence[layer.step - 1],
      layer.nodeIds.map((id) => sourceIdByNodeId[id] ?? id).join(" | "),
      certificate.goalReachableAsWalk,
      JSON.stringify({ reachable_node_ids: layer.nodeIds.map((id) => sourceIdByNodeId[id] ?? id) })
    ]));
  }
  return { filename: "typed_path_why_not_certificate.csv", csv: rows.join("\n") };
}

export interface CommunitiesCsvOptions {
  partitions: ModularityPartition[];
  modularity?: number;
  resolution: number | string;
  resolutionNumerator: number;
  resolutionDenominator: number;
  sourceIdByNodeId: Record<string, string>;
}

/** One row per community of every optimal partition. */
export function buildCommunitiesCsv(options: CommunitiesCsvOptions): StructuralCsvFile | null {
  const { partitions, sourceIdByNodeId } = options;
  if (!partitions.length) return null;
  const hasNonDefaultResolution = options.resolutionNumerator !== options.resolutionDenominator;
  const rows = [hasNonDefaultResolution
    ? "solution,community,size,nodes,modularity_Q_gamma,structured_witness_json,resolution_gamma,resolution_numerator_p,resolution_denominator_q"
    : "solution,community,size,nodes,modularity,structured_witness_json"];
  partitions.forEach((partition, partitionIndex) => {
    partition.communities.forEach((community, communityIndex) => {
      const bounds = (partition.attributeBoundCounts ?? []).filter((bound) => community.includes(bound.communityId));
      rows.push(row([
        partitionIndex + 1,
        communityIndex + 1,
        community.length,
        community.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId).join(" | "),
        options.modularity?.toFixed(6) ?? "",
        JSON.stringify({
          node_ids: community.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId),
          ...(hasNonDefaultResolution
            ? { modularity_resolution: {
              gamma: options.resolution,
              numerator: options.resolutionNumerator,
              denominator: options.resolutionDenominator
            } }
            : {}),
          attribute_bound_counts: bounds.map((bound) => ({
            community_id: sourceIdByNodeId[bound.communityId] ?? bound.communityId,
            attribute: bound.attribute,
            value: bound.value,
            count: bound.count,
            ...(bound.minimum !== undefined ? { minimum_per_community: bound.minimum } : {}),
            ...(bound.maximum !== undefined ? { maximum_per_community: bound.maximum } : {})
          }))
        }),
        ...(hasNonDefaultResolution
          ? [options.resolution, options.resolutionNumerator, options.resolutionDenominator]
          : [])
      ]));
    });
  });
  return { filename: "modularity_communities.csv", csv: rows.join("\n") };
}

/** Core number of every candidate node, lowest first. */
export function buildKCoreNumbersCsv(options: {
  coreNumbers: Record<string, number>;
  kCoreMode: string;
  selectedGroup: string;
  sourceIdByNodeId: Record<string, string>;
}): StructuralCsvFile {
  const rows = [row(["node_id", "core_number", "k_core_mode", "eligible_group"])];
  for (const [nodeId, coreNumber] of Object.entries(options.coreNumbers)
    .sort((left, right) => left[1] - right[1] || left[0].localeCompare(right[0]))) {
    rows.push(row([options.sourceIdByNodeId[nodeId] ?? nodeId, coreNumber, options.kCoreMode, options.selectedGroup]));
  }
  return { filename: "k_core_numbers.csv", csv: rows.join("\n") };
}

/** Removal rounds of the nodes outside the k-core, with the neighbors still active at removal. */
export function buildKCorePeelingCsv(options: {
  peeling: KCorePeelingCertificate[];
  parameter: number | string;
  kCoreMode: string;
  sourceIdByNodeId: Record<string, string>;
  evidence: StructuralEdgeEvidence;
}): StructuralCsvFile {
  const { sourceIdByNodeId, evidence } = options;
  const rows = [row([
    "excluded_node", "peel_round", "k_core_mode", "required_k", "degree_before_removal", "surviving_neighbors",
    "source_edge_ids", "source_edge_provenance", "generated_record_keys", "legacy_endpoint_pairs", "structured_witness_json"
  ])];
  for (const step of options.peeling) {
    const records = step.supportingPairs.flatMap((pair) => pair.supportingRecords);
    const sourceEdgeIds = [...new Set(records.filter((record) => record.edgeId && !record.edgeIdGenerated).map((record) => record.edgeId!))];
    const generatedKeys = [...new Set(records.filter((record) => record.edgeId && record.edgeIdGenerated).map((record) => record.edgeId!))];
    const legacyPairs = step.supportingPairs
      .filter((pair) => pair.supportingRecords.length === 0 || pair.supportingRecords.some((record) => !record.edgeId));
    rows.push(row([
      sourceIdByNodeId[step.nodeId] ?? step.nodeId,
      step.round,
      options.kCoreMode,
      options.parameter,
      step.survivingNeighborIds.length,
      step.survivingNeighborIds.map((id) => sourceIdByNodeId[id] ?? id).join(" | "),
      sourceEdgeIds.join(" | "),
      evidence.provenanceSummary(records.map((record) => record.edgeIdentity)),
      generatedKeys.join(" | "),
      [...new Set(legacyPairs.map((pair) => `${sourceIdByNodeId[pair.sourceNodeId] ?? pair.sourceNodeId} — ${sourceIdByNodeId[pair.targetNodeId] ?? pair.targetNodeId}`))].join(" | "),
      JSON.stringify({
        surviving_neighbor_ids: step.survivingNeighborIds.map((id) => sourceIdByNodeId[id] ?? id),
        source_edge_ids: sourceEdgeIds,
        generated_record_keys: generatedKeys,
        legacy_endpoint_pairs: legacyPairs.map((pair) => [sourceIdByNodeId[pair.sourceNodeId] ?? pair.sourceNodeId, sourceIdByNodeId[pair.targetNodeId] ?? pair.targetNodeId]),
        supporting_edge_evidence: evidence.structuredEvidence(records.map((record) => record.edgeIdentity))
      })
    ]));
  }
  return { filename: `k_core_${options.parameter}_peeling_witnesses.csv`, csv: rows.join("\n") };
}
