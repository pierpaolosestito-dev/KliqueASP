import { getOwnRecordValue } from "./recordUtils.ts";

export interface StructuralEdgeEvidenceContext {
  sourceIdByNodeId: Record<string, string>;
  sourceIdByEdgeId: Record<string, string>;
  edgeSourceIdentityById: Record<string, { sourceId?: string; generatedRecordKey?: string; legacyEndpointPair?: [string, string] }>;
  edgeProvenanceById: Record<string, string>;
  edgeProvenanceReferencesBySourceId: Record<string, string[]>;
}

export interface EdgeProvenanceEntry {
  edgeId: string;
  label: string;
  provenance: string;
}

export interface StructuredEdgeEvidence {
  edge_id?: string;
  generated_record_key?: string;
  legacy_endpoint_pair?: string[];
  provenance_references: string[];
}

export interface StructuralEdgeEvidence {
  /** Declared sources of each edge record, one entry per reference. */
  provenanceEntries(edgeIds: string[]): EdgeProvenanceEntry[];
  /** "label: provenance | …" summary used in CSV exports. */
  provenanceSummary(edgeIds: string[]): string;
  /** Machine-readable evidence of each edge record for structured_witness_json. */
  structuredEvidence(edgeIds: string[]): StructuredEdgeEvidence[];
  /** Stable source identifiers of the records (legacy endpoint pairs are omitted). */
  structuredIds(edgeIds: string[]): string[];
  /** Human-readable description of one supporting record. */
  recordDescription(record: { edgeIdentity: string; edgeId?: string; edgeIdGenerated: boolean }): string;
}

/** Builds the edge evidence helpers shared by every structural result. */
export function createStructuralEdgeEvidence(context: StructuralEdgeEvidenceContext): StructuralEdgeEvidence {
  const { sourceIdByNodeId, sourceIdByEdgeId, edgeSourceIdentityById, edgeProvenanceById, edgeProvenanceReferencesBySourceId } = context;

  function recordLabel(edgeId: string): string {
    const identity = edgeSourceIdentityById[edgeId];
    return identity?.sourceId ?? (identity?.generatedRecordKey
      ? `generated local key: ${identity.generatedRecordKey}`
      : sourceIdByEdgeId[edgeId] ?? edgeId);
  }

  function structuredId(edgeId: string): string | undefined {
    const identity = edgeSourceIdentityById[edgeId];
    if (identity?.legacyEndpointPair) return undefined;
    return identity?.sourceId ?? identity?.generatedRecordKey ?? sourceIdByEdgeId[edgeId] ?? edgeId;
  }

  return {
    provenanceEntries(edgeIds) {
      return edgeIds.flatMap((edgeId) => {
        const identity = edgeSourceIdentityById[edgeId];
        const label = recordLabel(edgeId);
        const sourceId = identity?.sourceId ?? sourceIdByEdgeId[edgeId];
        const references = sourceId
          ? getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, sourceId) ?? []
          : [];
        if (references.length > 0) return references.map((provenance) => ({ edgeId, label, provenance }));
        const formattedProvenance = edgeProvenanceById[edgeId];
        return formattedProvenance ? [{ edgeId, label, provenance: formattedProvenance }] : [];
      });
    },
    provenanceSummary(edgeIds) {
      return edgeIds.flatMap((edgeId) => {
        const provenance = edgeProvenanceById[edgeId];
        return provenance ? [`${recordLabel(edgeId)}: ${provenance}`] : [];
      }).join(" | ");
    },
    structuredEvidence(edgeIds) {
      return edgeIds.map((edgeId) => {
        const identity = edgeSourceIdentityById[edgeId];
        const sourceId = identity?.sourceId ?? sourceIdByEdgeId[edgeId] ?? edgeId;
        const generatedRecordKey = identity?.generatedRecordKey;
        return generatedRecordKey
          ? { generated_record_key: generatedRecordKey, provenance_references: [] }
          : identity?.legacyEndpointPair
            ? { legacy_endpoint_pair: identity.legacyEndpointPair.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId), provenance_references: [] }
            : { edge_id: sourceId, provenance_references: getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, sourceId) ?? [] };
      });
    },
    structuredIds(edgeIds) {
      return edgeIds.flatMap((edgeId) => {
        const id = structuredId(edgeId);
        return id === undefined ? [] : [id];
      });
    },
    recordDescription(record) {
      const label = record.edgeId
        ? `${record.edgeIdGenerated ? "local record key" : "source edge ID"} ${record.edgeId}`
        : sourceIdByEdgeId[record.edgeIdentity] ?? "legacy endpoints";
      const provenance = edgeProvenanceById[record.edgeIdentity];
      return provenance ? `${label} (${readableProvenance(provenance)})` : label;
    }
  };
}

/**
 * On-screen wording of a record's provenance. Several references are stored as a JSON
 * array (kept for exports); here they are listed in words, e.g. "declared sources: a, b".
 */
function readableProvenance(provenance: string): string {
  if (provenance.startsWith("[")) {
    try {
      const references = JSON.parse(provenance);
      if (Array.isArray(references) && references.length > 1) return `declared sources: ${references.map(String).join(", ")}`;
    } catch {
      // Not a JSON list: a single reference that starts with "[".
    }
  }
  return `declared source: ${provenance}`;
}
