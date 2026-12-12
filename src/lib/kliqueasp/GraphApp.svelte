<script lang="ts">
  import { onMount, onDestroy, tick } from "svelte";
  import "./styles/tokens.css";
  type AnalysisPanelKind = "clique" | "structural" | "integrity" | "motif" | "provenance";
  import { base } from "$app/paths";
  import * as THREE from "three";
  import { displayMappedTimelineRange } from "./graph/temporalDisplay";
  import { forceManyBody, forceCenter, forceLink, forceCollide } from "d3-force-3d";
  import TimelineSlider from "./components/TimelineSlider.svelte";
  import ResultListPager from "./components/ResultListPager.svelte";
  import { deepMergeConfig } from "./config/deepMergeConfig";
  import { getUserFacingConfigurationError } from "./graph/configurationErrorCopy";
  import InfoPanel from "./components/InfoPanel.svelte";
  import HistoryPanel from "./components/HistoryPanel.svelte";
  import SolverPanel from "./components/SolverPanel.svelte";
  import StructuralAnalysisPanel from "./components/StructuralAnalysisPanel.svelte";
  import IntegrityPanel from "./components/IntegrityPanel.svelte";
  import IntegrityCheckPrompt from "./components/IntegrityCheckPrompt.svelte";
  import MotifAnalysisPanel from "./components/MotifAnalysisPanel.svelte";
  import Graph2DExportPanel from "./components/Graph2DExportPanel.svelte";
  import DownloadAnnouncement from "./components/DownloadAnnouncement.svelte";
  import {
    buildGraph2DAnalysisSummary,
    buildGraph2DAbsenceLinks,
    buildGraph2DCounterfactualEvidenceEdgeIdentities,
    buildGraph2DHypotheticalEdgeAnnotations,
    buildGraph2DHypotheticalLinks,
    buildGraph2DPathAnnotations,
    type Graph2DEdgeAnnotation,
    type Graph2DLinkInput,
    type Graph2DNodeInput
  } from "./graph/graph2dExport.ts";
  import { buildGraph2DCliqueResultLabel } from "./graph/graph2DCliqueSummary.ts";
  import { getCliqueTaskLabel } from "./graph/cliqueTaskCopy.ts";
  import { getMotifPanelHeading } from "./components/motifPanelHeading.ts";
  import {
    buildGraph2DOptimizationCompletionLabel,
    buildGraph2DStructuralCompletionLabel,
    buildGraph2DScenarioComparisonCompletionLabel,
    buildGraph2DInfeasibleAnalysisSummary,
    buildGraph2DIncompleteAnalysisSummary,
    getGraph2DActiveAnalysisError,
    selectGraph2DPanelSummary
  } from "./graph/graph2DAnalysisOutcome.ts";
  import { buildGraph2DStructuralResultLabel } from "./graph/graph2DStructuralSummary.ts";
  import { buildGraph2DDominatingSetCoverageOverlay } from "./graph/graph2DDominatingSet.ts";
  import {
    buildProvenanceScenarioCliqueMembershipGraph2DOverlay,
    buildProvenanceScenarioStructuralMembershipGraph2DAnnotation
  } from "./graph/provenanceScenarioGraph2D.ts";
  import { buildSeparatorGraph2DOverlay } from "./graph/separatorGraph2D.ts";
  import { buildGraphWitnessStatus } from "./graph/graphWitnessStatus.ts";
  import { getGraphLinkOpacity } from "./graph/graphLinkOpacity.ts";
  import { getGraphFitZoomFactor, getGraphMotionSettings, getGraphTransitionDuration, getInitialGraphCameraDistance } from "./graph/graphMotion.ts";
  import { getNonOverlappingGraphNodeLabelIds, getReadableGraphNodeLabelSize } from "./graph/nodeLabelLayout.ts";
  import { explainGraphDiagnostic } from "./graph/graphDiagnosticExplanation.ts";
  import { getGraphNodeHighlightScaleFactor, getGraphNodeHighlightState } from "./graph/nodeHighlightState.ts";
  import {
    getGraphNodeSearchMatchScore,
    getGraphSearchSuggestionId,
    getGraphSearchSuggestionLabel,
    getNextGraphSearchSuggestionIndex,
    normalizeGraphNodeSearchQuery
  } from "./graph/graphNodeSearch.ts";
  import GraphNodeDirectory from "./components/GraphNodeDirectory.svelte";
  import { buildGraphNodeDirectoryEntries } from "./graph/nodeDirectory.ts";
  import { getGraphExampleCatalog } from "./graph/exampleCatalog";
  import ProvenanceScenarioAnalysisPanel from "./components/ProvenanceScenarioAnalysisPanel.svelte";
  import {
    getClingoInvocationOptions,
    parseClingoInvocationStats,
    parseClingoInvocationTiming,
    type ClingoInvocationStats,
    type ClingoInvocationTiming,
    type WorkerWasmMemoryStats
  } from "./workerDiagnostics";
  import {
    clingoWorkerClient,
    getClingoWasmProgramSizeError,
    type ClingoWorkerLease
  } from "./clingoWorkerClient";
  import {
    filterLinksByMinimumConfidence,
    parseMinimumConfidenceThreshold
  } from "./graph/confidenceProjection";
  import {
    filterLinksByProvenanceScenario,
    normalizeProvenanceReferences
  } from "./graph/provenance";
  import { projectVisibleNodeIds } from "./graph/visibleNodeProjection";
  import { filterNodeIdsByDegree } from "./graph/nodeDegreeProjection.ts";
  import type { GraphViewFilterSnapshot } from "./graph/graphViewFilters.ts";
  import {
    buildGraphDisplayLinkCurves,
    formatGraphDisplayEdgeTypeTooltip,
    formatGraphDisplayLinkTooltip,
    getGraphDisplayEdgeTypeLegend,
    getGraphDisplayNodeTypeLegend,
    getGraphNodeTypeSummary,
    getGraphDisplayLinkColor,
    getGraphNeighborhoodNodeIds,
    graphDisplayLinkMatchesIdentities,
    prepareGraphDisplayLinks,
    type AggregatedGraphDisplayLink,
    type GraphDisplayLink,
    type NeighborhoodDirection
  } from "./graph/graphVisualization";
  import {
    filterLinksByTemporalWindow,
  isTimelineControlAvailable,
  resolveInitialTemporalWindow
  } from "./graph/temporalProjection";
  import {
    getDeclaredNodeTimelineConfig,
    getDeclaredNodeTypeConfig,
    isDeclaredNodeAlwaysVisible
  } from "./graph/configuredNodeSemantics";
  import { normalizeNodeTypeConfigStyles } from "./graph/nodeTypeConfig";
  import { describeCliqueAnalysisMenuBlocker, describeMissingRepairAttributeMappings, summarizeAnalysisReadiness } from "./graph/analysisReadiness";
  import { buildIntegrityViolationVisualization } from "./graph/integrityVisualization.ts";
  import { buildIntegrityRepairVisualization } from "./graph/integrityRepairVisualization.ts";
  import {
    analysisStateHasResult,
    filterWorkbenchHistoryForNodeIds,
    MAX_WORKBENCH_ANALYSIS_ARCHIVE_CHARS,
    MAX_WORKBENCH_HISTORY_ENTRIES,
    MAX_WORKBENCH_ANALYSIS_ARCHIVE_ENTRIES,
    type WorkbenchAnalysisArchiveEntry,
    type WorkbenchAnalysisArchiveSnapshot,
    type WorkbenchAnalysisSessionSnapshot,
    type WorkbenchHistoryEntry
  } from "./graph/workbenchSession.ts";
  import {
    getGraphTaskContract,
    resolveCliqueMode,
    resolveTaskEnumeration,
    GRAPH_CAPABILITY_IDS,
    GRAPH_CAPABILITY_LABELS
  } from "./graph/graphTaskContracts";
  import {
    getRemainingSolverBudgetMs,
    resolveSolverTaskTimeoutMs,
    runWithRemainingSolverBudget
  } from "./graph/solverBudget";
  import {
    summarizeProvenanceScenarioMaximumCliques,
    summarizeProvenanceScenarioMaximumKPlexes,
    summarizeProvenanceScenarioKCores,
    summarizeProvenanceScenarioComponents,
    summarizeProvenanceScenarioDominatingSets,
    buildProvenanceScenarioDominatingSetCsv,
    type ProvenanceScenarioCliqueComparison,
    type ProvenanceScenarioKPlexComparison,
    type ProvenanceScenarioKCoreComparison,
    type ProvenanceScenarioComponentComparison,
    type ProvenanceScenarioComponentTask,
    type ProvenanceScenarioDominatingSetComparison,
    type ScenarioMaximumCliqueInput,
    type ScenarioMaximumKPlexInput
  } from "./graph/provenanceScenarioAnalysis";
  import {
    buildAspFactsFromGraph,
    buildCliqueProgram,
    checkNodeRemovalCostCapabilityForCandidates,
    checkGraphTaskRequirements,
    createAspTemporalEncoding,
    getGraphTaskRequirements,
    getCliqueModeOptions,
    getGraphEndpointId,
    normalizeGraphData,
    normalizeGraphId,
    normalizeGraphLabel,
    DEFAULT_EDGE_CONFIDENCE_RANGE,
    parseWitnessCliqueResults,
    parseWitnessCliques,
    selectMaximumCliques,
    type CliqueMode,
    type CliqueSupportingEdge,
    type GraphCapabilities,
    type GraphDiagnostic,
    type GraphIntegrityConstraints,
    type GraphContextualCliqueConfig,
    type GraphMotifTemplate,
    type GraphTemporalMetricUnit,
    type AspTemporalEncoding
  } from "./graph/graphModel";
  import {
    buildCliqueRequiredNodeConstraint,
    parseCliqueMaximumMembershipDiagnosis,
    type CliqueMaximumMembershipDiagnosis,
    type CliqueMembershipEdgeRecord
  } from "./graph/cliqueMembershipDiagnosis";
  import {
    buildKPlexRequiredNodeConstraint,
    parseKPlexMaximumMembershipDiagnosis,
    type KPlexMaximumMembershipDiagnosis
  } from "./graph/kplexMembershipDiagnosis";
  import {
    MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES,
    searchMinimumCostKPlexMaximumMembershipCounterfactual,
    type KPlexMaximumMembershipCounterfactualSearchOutcome
  } from "./graph/kplexMembershipCounterfactual";
  import {
    buildCommunityConstraintRelaxationProgram,
    parseCommunityConstraintDiagnosisResult,
    type CommunityConstraintDiagnosis,
    type CommunityConstraintRelaxationSpec
  } from "./graph/communityConstraintDiagnosis";
  import {
    classifyCommunityPairOptimumMembership,
    type CommunityPairOptimumMembership
  } from "./graph/communityOptimumStability";
  import {
    searchMinimumCostCommunityTopologyCounterfactual,
    type CommunityTopologyCounterfactualResult,
    type CommunityTopologyEdgeEdit
  } from "./graph/communityTopologyCounterfactual";
  import { buildCommunityTopologyGraph2DOverlay } from "./graph/communityTopologyGraph2D.ts";
  import {
    buildMinimumIntegrityRepairProgram,
    buildGraphIntegrityProgram,
    validateGraphIntegrityAttributeMappings,
    parseIntegrityRepairProposal,
    parseIntegrityViolations,
    type IntegrityRepairProposal,
    type IntegrityViolation
  } from "./graph/integrityTask";
  import {
    buildTypedMotifCountProgram,
    buildTypedMotifProgram,
    buildTypedMotifNearMatchProgram,
    buildTypedMotifTemporalNearMatchProgram,
    buildTypedMotifCompletionCounterfactualProgram,
    parseTypedMotifMatches,
    parseTypedMotifCount,
    parseTypedMotifNearMatches,
    parseTypedMotifCompletionCounterfactuals,
    type TypedMotifMatch,
    type TypedMotifNearMatch,
    type TypedMotifEdgeAdditionCandidate,
    type TypedMotifCounterfactual
  } from "./graph/motifTask";
  import {
    buildTypedMotifGraph2DAnnotations,
    buildTypedMotifNearMatchGraph2DAnnotations
  } from "./graph/typedMotifGraph2D.ts";
  import {
    resolveTypedMotifCountPartitionDomain,
    resolveTypedMotifCountPartitionSettings,
    runTypedMotifCountPartitions,
    type TypedMotifCountPartitionProgress
  } from "./graph/motifCountTask";
  import {
    summarizeProvenanceScenarioMotifs,
    type ProvenanceMotifScenarioComparison,
    type ProvenanceMotifScenarioInput
  } from "./graph/motifScenarioAnalysis";
  import {
    buildSignedTriadProgram,
    parseSignedTriadResults,
    prepareSignedTriads,
    type SignedTriadPreparation,
    type SignedTriadResult
  } from "./graph/signedTriadTask";
  import {
    buildContextualCliqueIncidenceIndex,
    buildContextualCliqueProgram,
    parseContextualCliqueResults,
    validateContextualCliqueConfig,
    type ContextualCliqueResult
  } from "./graph/contextualCliqueTask";
  import { buildContextualCliqueGraph2DOverlay } from "./graph/contextualCliqueGraph2D";
  import {
    summarizeSignedTriadScenarios,
    type SignedTriadScenarioComparison,
    type SignedTriadScenarioInput
  } from "./graph/signedTriadScenarioAnalysis";
  import {
    buildConnectedComponentsProgram,
    buildWeaklyConnectedComponentsProgram,
    buildStronglyConnectedComponentsProgram,
    buildBoundedPathNoRouteProgram,
    buildKCoreProgram,
    buildKCorePeelingRoundProgram,
    buildKCorePeelingRoundFacts,
    computeKCoreNumbers,
    searchMaximumKPlexWithAsp,
    normalizeKPlexTimeoutResult,
    buildMinimumHopPathProgram,
    formatPathLengthBound,
    buildTypedPathProgram,
    buildTypedPathNoRouteProgram,
    buildTypedPathTemporalNoRouteProgram,
    buildTypedPathCompletionCounterfactualProgram,
    buildTypedPathCompletionWhyNotProgram,
    buildTypedPathTemporalCompletionWhyNotProgram,
    buildMinimumDominatingSetProgram,
    buildDominatingSetFeasibilityProgram,
    buildMinimumNodeSeparatorProgram,
    buildMinimumCostNodeSeparatorProgram,
    buildMinimumEdgeSeparatorFacts,
    buildEdgeProvenanceByIdentity,
    buildEdgeSourceIdentityByIdentity,
    buildEdgeProvenanceBySourceId,
    buildPathEdgeFacts,
    mapKCoreSupportPairsToRecords,
    mapKCorePeelingStepsToRecords,
    getKCoreInducedEdgeIdentities,
    mapDominatingSetSupportPairsToRecords,
    mapModularityContributionsToRecords,
    buildEdgeProvenanceReferencesBySourceId,
    buildMinimumEdgeSeparatorProgram,
    buildMinimumCostEdgeSeparatorProgram,
    buildMaximumKPlexProgram,
    buildMaximalKPlexProgram,
    buildMaximalKPlexCertificateProgram,
    buildGreedyMaximalKPlexWitness,
    buildKPlexCompletionCounterfactualProgram,
    buildKPlexCompletionWhyNotProgram,
    buildKCoreCompletionCounterfactualProgram,
    buildKCoreCompletionWhyNotProgram,
    buildKCoreMembershipCompletionCounterfactualProgram,
    solveKCoreMembershipCompletionWhyNotByRounds,
    parseKPlexCompletionCounterfactuals,
    parseKPlexCompletionWhyNot,
    parseKCoreCompletionCounterfactuals,
    parseKCoreCompletionWhyNot,
    parseKCoreMembershipCompletionCounterfactuals,
    validateKPlexCompletionCandidates,
    buildModularityFacts,
    solveModularityByPositiveWeightComponents,
    buildMaximumModularityProgram,
    buildCommunityPairMembershipPrograms,
    MAX_PAIRWISE_MODULARITY_CANDIDATES,
    validateCommunityConfiguration,
    resolveCommunityAttributeBounds,
    getStructuralEdgeIdentity,
    mapSourceEdgeIdsToStructuralIdentities,
    getStructuralSolverOptions,
    hasCompleteModelEnumeration,
    hasCompleteOptimalModelEnumeration,
    hasCompleteKCoreScenarioResult,
    getStructuralCounterfactualSolverOptions,
    getKCoreMembershipCounterfactualSolverOptions,
    parseWitnessComponents,
    parseWitnessWeakComponents,
    parseWitnessStrongComponents,
    parseWitnessDominatingSetExplanations,
    parseDominatingSetFeasibilityCertificate,
    verifyDominatingSetFeasibilityCertificate,
    parseWitnessKCoreExplanations,
    parseWitnessKCorePeelingRound,
    parseWitnessKPlexExplanations,
    parseWitnessMaximalKPlexExplanations,
    parseWitnessMinimumHopPathWitness,
    parseBoundedPathNoRouteCertificate,
    parseWitnessTypedPath,
    parseWitnessTemporalTypedPath,
    parseTypedPathNoRouteCertificate,
    parseTypedPathTemporalNoRouteCertificate,
    parseTypedPathCompletionCounterfactuals,
    parseTypedPathCompletionWhyNotCertificate,
    parseTypedPathTemporalCompletionWhyNotCertificate,
    mergeTypedPathEdgeTypes,
    parseWitnessRemovedNodeSetExplanations,
    parseWitnessRemovedEdgeSetExplanations,
    parseWitnessModularityPartitions,
    parseWitnessNodeSets,
    selectMaximumNodeSets,
    selectMaximumModularityPartitions,
    selectMinimumEdgeSets,
    selectMinimumCostEdgeSets,
    selectMinimumNodeSets,
    selectMinimumCostNodeSets,
    type StructuralTask,
    type DirectedKCoreMode,
    type KCoreSupportingPair,
    type KCorePeelingStep,
    type KCorePeelingCertificate,
    type DominatingSetCoverageWitness,
    type ModularityPartition,
    type ParsedModularityPartition,
    type ModularityCommunityOptions,
    type MinimumHopPathMinimalityCertificate,
    type BoundedPathNoRouteCertificate,
    type TypedPathNoRouteCertificate,
    type TypedPathTemporalNoRouteCertificate,
    type TypedPathOptions,
    type TypedPathTemporalEdgeRecord,
    type TypedPathTemporalSemantics,
    type TypedPathTemporalResult,
    type TypedPathCounterfactualProposal,
    type TypedPathCounterfactualWhyNot,
    type KPlexCompletionCandidate,
    type KPlexCompletionProposal,
    type KPlexCompletionWhyNot,
    type KCoreCompletionWhyNot,
    type KCoreMembershipCompletionWhyNot,
    type KCoreMembershipCompletionProposal,
    type MaximalKPlexWitnessExplanation,
    type StructuralEdgeCompletionCandidate
  } from "./graph/structuralTasks";
  import { deriveCommunityAttributeBoundCounts } from "./graph/communityAttributeCounts";

  export let graphConfig: any = {};
  export let graphData: any = {
    nodes: [],
    edges: []
  };
  export let datasetIsComplete = true;
  export let incrementalDatasetUpdates = false;
  export let forceEasterEgg: boolean = false;
  export let nodeLabelsVisible: boolean = true;
  export let workspaceNavigationHref = "";
  const graphExampleCatalog = getGraphExampleCatalog(base);
  let nodeLabelLayoutVisibleIds: Set<string> | null = null;
  let nodeLabelLayoutInterval: ReturnType<typeof setInterval> | null = null;
  let hoveredGraphNodeId: string | null = null;
  export let initialHistory: WorkbenchHistoryEntry[] = [];
  export let onHistoryChange: (entries: WorkbenchHistoryEntry[]) => void = () => {};
  export let sessionGraphKey = "";
  export let sessionRestored = false;
  /**
   * View-only positions that pin nodes in the 3D layout (used by the 404 example to keep
   * its digits readable). They are not part of the data or of the configuration.
   */
  export let pinnedNodePositions: Record<string, { x: number; y: number; z: number }> | null = null;
  export let initialAnalysisSession: WorkbenchAnalysisSessionSnapshot | null = null;
  export let onAnalysisSessionChange: (snapshot: WorkbenchAnalysisSessionSnapshot | null) => void = () => {};
  export let initialAnalysisArchive: WorkbenchAnalysisArchiveSnapshot | null = null;
  export let onAnalysisArchiveChange: (snapshot: WorkbenchAnalysisArchiveSnapshot | null) => void = () => {};
  let lastCapturedAnalysisSession: WorkbenchAnalysisSessionSnapshot | null = null;
  let analysisArchiveEntries: WorkbenchAnalysisArchiveEntry[] = initialAnalysisArchive?.graphKey === sessionGraphKey
    ? initialAnalysisArchive.entries.map((entry) => ({
        ...entry,
        label: analysisArchiveLabel(entry.state as Record<string, any>)
      }))
    : [];
  let activeAnalysisId: string | null = null;
  let activeAnalysisCreatedAt: string | null = null;
  const initialHistorySnapshot = initialHistory.slice();

  export let JsonEditor: any = null;
  export let jsonEditorProps: any = {};
  let jsonEditorComponent: { openProjectPicker?: () => void } | null = null;
  let jsonEditorFocusReturnTarget: HTMLElement | null = null;
  // ---------------------------------------------------------------------------
  // DEFAULT CONFIG
  // ---------------------------------------------------------------------------
  // Questo fallback permette all'app di funzionare anche se graph.config.json
  // è vuoto oppure contiene solo i mapping essenziali del dataset, ad esempio:
  //
  // {
  //   "nodeTypes": {
  //     "actor": {
  //       "timeline": {
  //         "startField": "$.data.active_from",
  //         "endField": "$.data.active_to"
  //       },
  //       "group": "$.data.affiliations[*].group"
  //     }
  //   }
  // }
  // ---------------------------------------------------------------------------

  const DEFAULT_GRAPH_CONFIG: any = {
    graph: {
      backgroundColor: "#050816",
      nodeOpacity: 0.95,
      linkOpacity: 0.4,
      linkWidth: 0.4
    },

    forces: {
      charge: -60,
      linkDistance: 70,
      linkStrength: 0.5
    },

    colors: {
      root: "#facc15",
      neighbor: "#60a5fa",
      preview: "#7dd3fc",
      default: "#64748b",
      clique: "#7dd3fc"
    },

    node: {
      iconSize: 14,
      ring: {
        innerRadius: 0.65,
        outerRadius: 0.85,
        segments: 32,
        scale: 8
      },
      label: {
        font: "bold 22px Arial, Helvetica, sans-serif",
        scale: [14, 6],
        offsetY: -10
      }
    },

    features: {
      filters: true,
      timeline: false,
      labelVisibilityToggle: true
    },

    timeline: {
      debounceMs: 140,
      start: 1776,
      end: 2017,
      mode: "simple"
    },

    solver: {
      enabled: true,
      // "maximal": clique non estendibili (default)
      // "all":     tutte le clique, incluse le sotto-clique (--opt-mode=enum)
      // "maximum": solo le clique di cardinalità massima (--opt-mode=optN)
      cliqueMode: "maximal",
      taskTimeoutMs: 20000,
      diagnostics: {
        aspTiming: false,
        aspStats: false
      },
      features: {
        groupFilter: true,
        minSize: true,
        topPerSize: true,
        onlyMaximum: true,
        showAll: true,
        filterBySelectedNode: true,
        downloadCSV: true,
        histogram: true,
        stats: true,
        selectedAnalysis: true
      }
    },

    ui: {
      timeline: {
        bottom: 20,
        width: "min(800px, 90vw)",
        padding: "16px 24px",
        borderRadius: 16,
        background: "rgba(255,255,255,0.9)",
        blur: 8,
        shadow: "0 10px 30px rgba(0,0,0,0.15)",
        zIndex: 25,

        label: {
          gap: 12,
          fontSize: 18,
          fontWeight: 600,
          marginBottom: 12
        },

        slider: {
          height: 40,
          trackHeight: 6,
          trackRadius: 6,
          trackColor: "#cbd5f5",
          thumbSize: 18,
          thumbColor: "#0ea5e9",
          thumbBorder: "2px solid white"
        }
      },

      infoPanel: {
        top: 10,
        right: 10,
        width: 260,
        maxHeight: 340,
        padding: 12,
        borderRadius: 8,
        background: "rgba(255,255,255,0.9)",
        zIndex: 10,

        title: {
          fontSize: 16
        },

        modal: {
          backdrop: "rgba(2,6,23,0.6)",
          zIndex: 999,

          cardWidth: "min(720px, 92vw)",
          cardMaxHeight: "85vh",
          cardBg: "#ffffff",
          cardRadius: 12,

          headerFontSize: 20,
          headerBorder: "1px solid rgba(0,0,0,0.1)",

          bodyPadding: 16,
          lineHeight: 1.6,

          footerPadding: "12px 16px",

          closeBg: "rgba(0,0,0,0.05)",
          closeColor: "#0f172a"
        }
      },

      solverPanel: {
        top: 20,
        right: 20,
        width: 420,
        maxHeight: "85vh",
        padding: 18,
        borderRadius: 14,
        background: "rgba(255,255,255,0.95)",
        shadow: "0 20px 40px rgba(0,0,0,0.15)",
        zIndex: 50,
        fontSize: 13,

        header: {
          titleSize: 16,
          closeColor: "#0f172a"
        },

        meta: {
          opacity: 0.85,
          gap: 4
        },

        selectedAnalysis: {
          background: "rgba(99,102,241,0.15)",
          padding: 10,
          radius: 8,
          marginTop: 10
        },

        controls: {
          gap: 6,
          marginTop: 14,
          marginBottom: 14,
          inputWidth: 70
        },

        cliques: {
          marginTop: 14,
          groupGap: 12,
          titleSize: 14,

          item: {
            padding: "6px 8px",
            marginBottom: 4,
            background: "rgba(14,165,233,0.15)",
            hover: "rgba(14,165,233,0.3)",
            radius: 6,
            fontSize: 12
          },

          badge: {
            bg: "#facc15",
            color: "#000",
            fontSize: 10,
            padding: "2px 4px",
            radius: 4
          }
        }
      },

      historyPanel: {
        left: 10,
        bottom: 10,
        maxWidth: "min(560px, 92vw)",
        padding: 10,
        borderRadius: 8,
        background: "rgba(255,255,255,0.95)",
        zIndex: 15,
        fontSize: 13,
        textColor: "#0f172a",

        header: {
          marginBottom: 8
        },

        clearButton: {
          background: "rgba(0,0,0,0.06)",
          radius: 6,
          size: 28
        },

        crumbs: {
          gap: 6
        },

        crumb: {
          background: "rgba(14,165,233,0.12)",
          hover: "rgba(14,165,233,0.22)",
          padding: "4px 8px",
          radius: 999,
          maxWidth: 220
        },

        separator: {
          opacity: 0.6
        }
      },

      body: {
        background: "#f8fafc",
        textColor: "#0f172a",
        fontFamily: "Arial, Helvetica, sans-serif"
      },

      toolbar: {
        spacing: 8,
        padding: "8px 10px",
        borderRadius: 8,
        top: 10,
        left: 10,
        background: "rgba(255, 255, 255, 0.9)",
        zIndex: 30
      },

      search: {
        width: 320,
        maxWidth: "56vw"
      },

      zoom: {
        gap: 4,
        marginLeft: 6
      },

      filterCard: {
        top: 64,
        left: 10,
        padding: 10,
        borderRadius: 8,
        fontSize: 13,
        background: "rgba(255, 255, 255, 0.9)",
        zIndex: 10,
        maxWidth: 280,
        maxHeight: "55vh"
      },

      autocomplete: {
        itemPadding: "6px 10px",
        fontSize: 13,
        background: "#ffffff",
        borderRadius: 8,
        shadow: "0 10px 24px rgba(0, 0, 0, 0.15)",
        zIndex: 20,
        offsetY: 6
      },

      filters: {
        titleColor: "#0284c7",
        accentColor: "#0ea5e9"
      }
    },

    filters: {
      enabled: true,
      types: true,
      groups: true
    },

    nodeTypes: {
      highlight: {
        root: "#facc15",
        neighbor: "#60a5fa",
        preview: "#7dd3fc",
        clique: "#7dd3fc"
      },

      default: {
        color: "#64748b",
        icon: "assets/PsychologyHistoryGraph/icon.png"
      },

      person: {
        color: "#38bdf8",
        icon: "assets/PsychologyHistoryGraph/icon.png",
        category: "temporal",
        timeline: {
          startField: "anno_nascita",
          endField: "anno_morte"
        },
        group: "roles[].group"
      },

      place: {
        color: "#22c55e",
        icon: "assets/PsychologyHistoryGraph/icon.png",
        category: "spatial",
        alwaysVisible: true
      }
    }
  };

  // ---------------------------------------------------------------------------
  // ALIAS LEGACY
  // ---------------------------------------------------------------------------
  // Prima del rename "macroArea" -> "group" il config usava altre chiavi.
  // Le traduciamo nelle chiavi correnti, senza sovrascrivere quelle nuove,
  // così i config già pubblicati (es. results/jsons/graph.config.json)
  // continuano a funzionare.
  // ---------------------------------------------------------------------------
  function applyLegacyConfigAliases(raw: any): any {
    if (!raw || typeof raw !== "object") return {};

    const cfg = JSON.parse(JSON.stringify(raw));

    for (const typeCfg of Object.values(cfg.nodeTypes ?? {}) as any[]) {
      if (typeCfg && typeof typeCfg === "object" && typeCfg.group === undefined && typeCfg.macroAreaField !== undefined) {
        typeCfg.group = typeCfg.macroAreaField;
      }
    }

    if (cfg.filters && cfg.filters.groups === undefined && cfg.filters.macroAreas !== undefined) {
      cfg.filters.groups = cfg.filters.macroAreas;
    }

    const solverFeatures = cfg.solver?.features;
    if (solverFeatures && solverFeatures.groupFilter === undefined && solverFeatures.macroFilter !== undefined) {
      solverFeatures.groupFilter = solverFeatures.macroFilter;
    }

    return cfg;
  }

  const RAW_CONFIG: any = applyLegacyConfigAliases(graphConfig);

  function hasOwnPath(obj: any, path: string): boolean {
    const parts = path.split(".");
    let cur = obj;

    for (const p of parts) {
      if (!cur || typeof cur !== "object" || !Object.prototype.hasOwnProperty.call(cur, p)) {
        return false;
      }
      cur = cur[p];
    }

    return true;
  }

  const GRAPH_CONFIG: any = deepMergeConfig(
    DEFAULT_GRAPH_CONFIG,
    RAW_CONFIG
  );

  function getConfiguredTimelineWindow() {
    return resolveInitialTemporalWindow(
      { start: Number(GRAPH_CONFIG.timeline.start), end: Number(GRAPH_CONFIG.timeline.end) },
      GRAPH_CONFIG.timeline.initialWindow
    );
  }

  GRAPH_CONFIG.nodeTypes = normalizeNodeTypeConfigStyles(GRAPH_CONFIG.nodeTypes);

  const UI = GRAPH_CONFIG.ui;
  const solverEnabled = GRAPH_CONFIG.solver?.enabled !== false;
  const showClingoTimingDiagnostics = GRAPH_CONFIG.solver?.diagnostics?.aspTiming === true;
  const showClingoSolverStatsDiagnostics = GRAPH_CONFIG.solver?.diagnostics?.aspStats === true;
  const labelVisibilityToggleEnabled = GRAPH_CONFIG.features?.labelVisibilityToggle === true;
  const aggregateParallelEdgesForDisplay = GRAPH_CONFIG.features?.aggregateParallelEdgesForDisplay === true;
  const edgeTypeColors = GRAPH_CONFIG.colors?.edgeTypes;
  const edgeTypeColorsConfigured = edgeTypeColors !== null && typeof edgeTypeColors === "object" &&
    !Array.isArray(edgeTypeColors) && Object.keys(edgeTypeColors).length > 0;
  // Adatta la rete al canvas per impostazione predefinita; le configurazioni
  // possono disabilitare esplicitamente il comportamento con `false`.
  const fitGraphToViewEnabled = GRAPH_CONFIG.features?.fitGraphToView !== false;
  const graphViewFitPadding = 32;
  // zoomToFit conservatively uses the full 3D bounds. A bounded screen-space
  // correction below uses spare canvas area while retaining room for labels.
  const integrityConfigured = Object.prototype.hasOwnProperty.call(RAW_CONFIG, "graphIntegrity");
  const motifTemplates: GraphMotifTemplate[] = Array.isArray(GRAPH_CONFIG.graphAnalysis?.motifs)
    ? GRAPH_CONFIG.graphAnalysis.motifs
    : [];
  const motifCountPartitionSettings = resolveTypedMotifCountPartitionSettings(
    GRAPH_CONFIG.graphAnalysis?.motifCount
  );
  const motifTemporalMetricUnits = [...new Set(motifTemplates.flatMap((template) => {
    const temporal = template.temporal;
    return temporal && "maximumSpan" in temporal && temporal.maximumSpan
      ? [temporal.maximumSpan.unit]
      : [];
  }))];
  const numericTimeUnit: GraphTemporalMetricUnit | undefined =
    GRAPH_CONFIG.graphMapping?.edge?.validity?.numericUnit;
  const signedTriadConfig = GRAPH_CONFIG.graphAnalysis?.signedTriads;
  const contextualCliqueConfig = GRAPH_CONFIG.graphAnalysis?.contextualClique as GraphContextualCliqueConfig | undefined;
  const provenanceScenarioConfig = GRAPH_CONFIG.graphAnalysis?.provenanceScenarios;
  const provenanceScenarios = (provenanceScenarioConfig?.unattributedEdges === "include" ||
    provenanceScenarioConfig?.unattributedEdges === "exclude") && Array.isArray(provenanceScenarioConfig?.scenarios)
    ? provenanceScenarioConfig.scenarios.filter((scenario: any) =>
      scenario && typeof scenario.id === "string" && scenario.id.trim() &&
      Array.isArray(scenario.sources) && normalizeProvenanceReferences(scenario.sources)?.length
    )
    : [];
  const motifCounterfactualEdgeAdditions = GRAPH_CONFIG.graphAnalysis?.counterfactuals?.edgeAdditions;
  const motifCounterfactualsConfigured = motifCounterfactualEdgeAdditions !== undefined;
  const configuredCommunityConstraints = GRAPH_CONFIG.graphAnalysis?.communities;
  const communityConfigurationError = validateCommunityConfiguration(
    configuredCommunityConstraints,
    new Set(Object.keys(GRAPH_CONFIG.graphMapping?.node?.attributes ?? {}))
  );
  const communityConstraintPairCount =
    (Array.isArray(configuredCommunityConstraints?.mustLink) ? configuredCommunityConstraints.mustLink.length : 0) +
    (Array.isArray(configuredCommunityConstraints?.cannotLink) ? configuredCommunityConstraints.cannotLink.length : 0);
  const communityAttributeBoundCount = Array.isArray(configuredCommunityConstraints?.attributeBounds)
    ? configuredCommunityConstraints.attributeBounds.length
    : 0;
  const repairSuggestionsConfigured =
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.removableEdges) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.removableEdges.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.nodeAttributeValues) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.nodeAttributeValues.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.edgeAttributeValues) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.edgeAttributeValues.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.nodeAttributeReplacements) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.nodeAttributeReplacements.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.edgeAttributeReplacements) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.edgeAttributeReplacements.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.nodeTypeReplacements) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.nodeTypeReplacements.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.edgeTypeReplacements) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.edgeTypeReplacements.length > 0) ||
    (Array.isArray(GRAPH_CONFIG.graphIntegrity?.repairSuggestions?.edgeIntervalReplacements) &&
      GRAPH_CONFIG.graphIntegrity.repairSuggestions.edgeIntervalReplacements.length > 0);

  let container: HTMLDivElement;
  let graph3D: any;
  let graphDisplayLinkCurves = new WeakMap<GraphDisplayLink, { curvature: number; rotation: number }>();
  let reducedMotionPreference = false;
  let motionPreferenceQuery: MediaQueryList | null = null;
  let motionPreferenceChangeHandler: (() => void) | null = null;
  let graphLayoutRunning = false;
  let fitOnEngineStop = false;
  let graphResizeObserver: ResizeObserver | null = null;
  let toolbarElement: HTMLDivElement;
  let toolbarResizeObserver: ResizeObserver | null = null;
  let toolbarHeight = 0;
  let clingoWorker: Worker | null = null;
  let clingoWorkerLease: ClingoWorkerLease | null = null;
  let clingoWorkerStatus: "initializing" | "ready" | "error" = "initializing";
  let workerWasmMemoryStats: WorkerWasmMemoryStats | null = null;
  let clingoInvocationTiming: ClingoInvocationTiming | null = null;
  let clingoInvocationStats: ClingoInvocationStats | null = null;

  // ---------------- STATE ----------------
  let data: any = null;
  $: graphNodeTypeLegend = getGraphDisplayNodeTypeLegend(data?.nodes ?? [], GRAPH_CONFIG.nodeTypes);
  $: graphNodeTypeSummary = getGraphNodeTypeSummary(data?.nodes ?? []);
  $: graphEdgeTypeLegend = getGraphDisplayEdgeTypeLegend(data?.links ?? [], edgeTypeColors);
  const GRAPH_EDGE_TYPE_LEGEND_PAGE_SIZE = 16;
  let previousGraphEdgeTypeLegend: typeof graphEdgeTypeLegend | null = null;
  let visibleGraphEdgeTypeLimit = GRAPH_EDGE_TYPE_LEGEND_PAGE_SIZE;
  $: if (graphEdgeTypeLegend !== previousGraphEdgeTypeLegend) {
    previousGraphEdgeTypeLegend = graphEdgeTypeLegend;
    visibleGraphEdgeTypeLimit = GRAPH_EDGE_TYPE_LEGEND_PAGE_SIZE;
  }
  $: visibleGraphEdgeTypeEntries = graphEdgeTypeLegend.slice(0, visibleGraphEdgeTypeLimit);
  let graphDisplayLinkCount = 0;
  let originalData: any = null;
  let lastIncrementalGraphData: any = null;
  let lastIncrementalDatasetComplete = datasetIsComplete;
  let incrementalGraphDatasetInitialized = false;
  let graphDiagnostics: GraphDiagnostic[] = [];
  // The graph-check panel is shown again whenever a new graph produces new diagnostics.
  let graphDiagnosticsDismissed = false;
  let dismissedGraphDiagnostics: GraphDiagnostic[] | null = null;
  $: if (graphDiagnostics !== dismissedGraphDiagnostics) graphDiagnosticsDismissed = false;
  $: explainedGraphDiagnostics = graphDiagnostics.map(explainGraphDiagnostic);
  $: graphDiagnosticsHaveError = graphDiagnostics.some((diagnostic) => diagnostic.severity === "error");

  function dismissGraphDiagnostics() {
    dismissedGraphDiagnostics = graphDiagnostics;
    graphDiagnosticsDismissed = true;
  }

  function openDataPanelFromGraphCheck() {
    dismissGraphDiagnostics();
    openDataPanel();
  }

  function handleGraphCheckKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    dismissGraphDiagnostics();
  }
  let graphDirection: "undirected" | "directed" = "undirected";
  let graphSchemaVersion = 1;
  let graphCapabilities: GraphCapabilities = {};
  let timelineControlEnabled = false;
  let showTimelineControl = true;
  $: timelineControlEnabled = datasetIsComplete && isTimelineControlAvailable(
      GRAPH_CONFIG.features?.timeline === true,
      Boolean(originalData?.nodes?.some((node: any) => hasTimelineConfig(node))),
      graphCapabilities.edgeIntervals?.available === true
    );
  $: if (incrementalDatasetUpdates && incrementalGraphDatasetInitialized &&
    (graphData !== lastIncrementalGraphData || datasetIsComplete !== lastIncrementalDatasetComplete)) {
    syncIncrementalGraphDataset();
  }
  $: cliqueDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("clique") ?? []
  );
  $: cliqueAnalysisMenuBlocker = describeCliqueAnalysisMenuBlocker({
    workerStatus: clingoWorkerStatus,
    dataAvailable: cliqueDataReadiness.available,
    dataReasons: cliqueDataReadiness.reasons
  });
  $: kPlexDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("kPlex") ?? []
  );
  $: kCoreDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("kCore", graphDirection) ?? []
  );
  $: componentsDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("connectedComponents") ?? []
  );
  $: strongComponentsDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("strongComponents") ?? []
  );
  $: weakComponentsDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("weakComponents") ?? []
  );
  $: dominatingSetDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("dominatingSet") ?? []
  );
  $: nodeSeparatorDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("minimumNodeSeparator") ?? []
  );
  $: costNodeSeparatorScopedCapabilities = {
    ...graphCapabilities,
    nodeRemovalCosts: checkNodeRemovalCostCapabilityForCandidates(
      graphCapabilities.nodeRemovalCosts,
      data?.nodes ?? [],
      selectedStructuralGroup,
      [selectedPathStartId, selectedPathGoalId],
      extractGroups
    )
  };
  $: costNodeSeparatorDataReadiness = checkGraphTaskRequirements(
    costNodeSeparatorScopedCapabilities,
    getGraphTaskRequirements("minimumCostNodeSeparator") ?? []
  );
  $: edgeSeparatorDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("minimumEdgeSeparator") ?? []
  );
  $: costEdgeSeparatorDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskRequirements("minimumCostEdgeSeparator") ?? []
  );
  $: communitiesDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskContract("communities", {
      useEdgeWeights: configuredCommunityConstraints?.useEdgeWeights === true
    })?.requiredCapabilities.slice() ?? []
  );
  $: integrityDataReadiness = (() => {
    const reasons: string[] = [];
    const constraints = GRAPH_CONFIG.graphIntegrity;
    if (graphSchemaVersion !== 2) {
      reasons.push("The check requires an updated graph configuration (schema 2) and the mapping of the fields used by the rules.");
    }
    if (!integrityConfigured) {
      reasons.push("Add at least one data-quality rule in the advanced JSON editor.");
    } else if (!constraints || typeof constraints !== "object" || Array.isArray(constraints)) {
      reasons.push("The data-quality rules configuration must be a valid JSON object.");
    } else {
      const ruleKeys = [
        "requireNodeTypes", "requireEdgeTypes", "allowedNodeTypes", "allowedEdgeTypes",
        "requiredEdgeIntervals", "edgeTypeDomains", "requiredNodeAttributes",
        "requiredEdgeAttributes", "uniqueNodeAttributes", "uniqueEdgeAttributes",
        "nodeAttributeDomains", "edgeAttributeDomains", "cardinalities"
      ];
      const hasRules = ruleKeys.some((key) => {
        const value = (constraints as Record<string, unknown>)[key];
        return typeof value === "boolean" ? value : Array.isArray(value) && value.length > 0;
      });
      if (!hasRules) reasons.push("Add at least one data-quality rule.");
      try {
        validateGraphIntegrityAttributeMappings(
          constraints,
          new Set(Object.keys(GRAPH_CONFIG.graphMapping?.node?.attributes ?? {})),
          new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {}))
        );
      } catch (error) {
        reasons.push(error instanceof Error ? error.message : String(error));
      }
    }
    if (!originalData?.nodes?.length) reasons.push("The imported graph must contain at least one node.");
    reasons.push(...graphDiagnostics
      .filter((diagnostic) => diagnostic.severity === "error")
      .map((diagnostic) => diagnostic.message));
    const uniqueReasons = [...new Set(reasons)];
    return { available: uniqueReasons.length === 0, reasons: uniqueReasons };
  })();
  $: typedPathStaticRequirements = getGraphTaskContract("typedPath", {
    direction: graphDirection,
    temporalSemantics: "static"
  })?.requiredCapabilities.slice() ?? [];
  $: typedPathTemporalRequirements = getGraphTaskContract("typedPath", {
    direction: graphDirection,
    temporalSemantics: "coValid"
  })?.requiredCapabilities.filter((capability) => !typedPathStaticRequirements.includes(capability)) ?? [];
  $: typedPathDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    typedPathStaticRequirements
  );
  $: typedPathTemporalDataReadiness = checkGraphTaskRequirements(graphCapabilities, typedPathTemporalRequirements);
  $: typedMotifDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskContract("typedMotif", { direction: graphDirection })?.requiredCapabilities.slice() ?? []
  );
  $: temporalMotifDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskContract("temporalMotif", { direction: graphDirection })?.requiredCapabilities.slice() ?? []
  );
  $: contextualCliqueDataReadiness = checkGraphTaskRequirements(
    graphCapabilities,
    getGraphTaskContract("contextualClique", { direction: graphDirection })?.requiredCapabilities.slice() ?? []
  );
  $: contextualCliqueTypeReadiness = (() => {
    if (!contextualCliqueConfig) return { missing: [] as string[], reasons: [] as string[] };
    let validatedConfig: ReturnType<typeof validateContextualCliqueConfig>;
    try {
      validatedConfig = validateContextualCliqueConfig(contextualCliqueConfig);
    } catch (error) {
      return {
        missing: ["invalid-config"],
        reasons: [error instanceof Error ? error.message : "The contextual group configuration is not valid."]
      };
    }
    const nodeTypes = new Set((data?.nodes ?? []).map((node: any) => node.analysis?.type).filter((type: unknown): type is string => typeof type === "string"));
    const edgeTypes = new Set((data?.links ?? []).map((link: any) => link.analysis?.type).filter((type: unknown): type is string => typeof type === "string"));
    const missingFocus = validatedConfig.focusNodeTypes.filter((type) => !nodeTypes.has(type));
    const missingContext = validatedConfig.contextNodeTypes.filter((type) => !nodeTypes.has(type));
    const missingEdges = validatedConfig.edgeTypes.filter((type) => !edgeTypes.has(type));
    const reasons = [
      ...(missingFocus.length ? [`Focal node types missing from the projection: ${missingFocus.join(", ")}.`] : []),
      ...(missingContext.length ? [`Context node types missing from the projection: ${missingContext.join(", ")}.`] : []),
      ...(missingEdges.length ? [`Edge types missing from the projection: ${missingEdges.join(", ")}.`] : [])
    ];
    return { missing: [...missingFocus, ...missingContext, ...missingEdges], reasons };
  })();
  $: contextualCliqueRequirementReasons = [
    ...(graphDirection !== "undirected" ? ["This query requires a graph direction explicitly set to undirected."] : []),
    ...contextualCliqueDataReadiness.reasons,
    ...contextualCliqueTypeReadiness.reasons,
    ...(graphDiagnostics.find((diagnostic) => diagnostic.severity === "error")?.message
      ? [graphDiagnostics.find((diagnostic) => diagnostic.severity === "error")!.message]
      : [])
  ];
  $: contextualCliqueAvailable = Boolean(contextualCliqueConfig) &&
    graphDirection === "undirected" && contextualCliqueDataReadiness.available &&
    contextualCliqueTypeReadiness.missing.length === 0 &&
    !graphDiagnostics.some((diagnostic) => diagnostic.severity === "error");
  $: structuralTaskReadiness = (() => {
    const contract = getGraphTaskContract(structuralTask, {
      direction: graphDirection,
      temporalSemantics: structuralPathTemporalSemantics,
      useEdgeWeights: configuredCommunityConstraints?.useEdgeWeights === true
    });
    if (!contract) return { available: true, reasons: [] as string[] };

    const capabilities = structuralTask === "minimumCostNodeSeparator"
      ? costNodeSeparatorScopedCapabilities
      : graphCapabilities;
    const readiness = checkGraphTaskRequirements(capabilities, contract.requiredCapabilities.slice());
    const blockingDiagnostics = graphDiagnostics
      .filter((diagnostic) => diagnostic.severity === "error")
      .map((diagnostic) => diagnostic.message);
    const configurationErrors = structuralTask === "communities" && communityConfigurationError
      ? [communityConfigurationError]
      : [];
    const reasons = [...readiness.reasons, ...configurationErrors, ...blockingDiagnostics];
    return { available: readiness.available && reasons.length === 0, reasons };
  })();
  $: motifAnalysisButtonLabel = [
    ...(motifTemplates.length > 0 ? ["Typed motifs"] : []),
    ...(signedTriadConfig ? ["signed triads"] : []),
    ...(contextualCliqueConfig ? ["contextual groups"] : [])
  ].join(", ") + " ASP";
  $: signedTriadPreparation = prepareSignedTriads(
    signedTriadConfig,
    graphSchemaVersion,
    graphDirection,
    data?.nodes ?? [],
    data?.links ?? [],
    new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {})),
    extractGroups,
    selectedSignedTriadGroup,
    typeof GRAPH_CONFIG.graphMapping?.edge?.typeField === "string" && GRAPH_CONFIG.graphMapping.edge.typeField.trim() !== ""
  ) as SignedTriadPreparation;
  $: capabilityRows = GRAPH_CAPABILITY_IDS.map((key) => [key, GRAPH_CAPABILITY_LABELS[key]] as const);
  $: activeCliqueMode = resolveCliqueMode(GRAPH_CONFIG.solver?.cliqueMode);
  $: activeCliqueTaskLabel = getCliqueTaskLabel(activeCliqueMode);
  $: motifAnalysisTitle = getMotifPanelHeading({
    activeAnalysisKind: "",
    hasMotifTemplates: motifTemplates.length > 0,
    signedTriadsEnabled: Boolean(signedTriadConfig),
    contextualCliqueConfigured: Boolean(contextualCliqueConfig)
  });
  $: analysisTaskRows = (() => {
    const rows: Array<{ label: string; available: boolean; reasons: string[] }> = [
      { label: activeCliqueTaskLabel, available: cliqueDataReadiness.available, reasons: cliqueDataReadiness.reasons },
      { label: "Maximum-cardinality s-plex", available: kPlexDataReadiness.available, reasons: kPlexDataReadiness.reasons },
      { label: "Inclusion-maximal s-plexes", available: kPlexDataReadiness.available, reasons: kPlexDataReadiness.reasons },
      { label: "k-core", available: kCoreDataReadiness.available, reasons: kCoreDataReadiness.reasons },
      { label: "Minimum dominating set", available: dominatingSetDataReadiness.available, reasons: dominatingSetDataReadiness.reasons },
      { label: "Minimum node separator", available: nodeSeparatorDataReadiness.available, reasons: nodeSeparatorDataReadiness.reasons },
      { label: "Minimum-cost node separator", available: costNodeSeparatorDataReadiness.available, reasons: costNodeSeparatorDataReadiness.reasons },
      { label: "Minimum edge cut", available: edgeSeparatorDataReadiness.available, reasons: edgeSeparatorDataReadiness.reasons },
      { label: "Minimum-cost edge cut", available: costEdgeSeparatorDataReadiness.available, reasons: costEdgeSeparatorDataReadiness.reasons },
      { label: "Communities by modularity", available: communitiesDataReadiness.available, reasons: communitiesDataReadiness.reasons },
      { label: "Integrity check", available: integrityDataReadiness.available, reasons: integrityDataReadiness.reasons }
    ];

    if (graphDirection === "directed") {
      rows.push(
        { label: "Weakly connected components", available: weakComponentsDataReadiness.available, reasons: weakComponentsDataReadiness.reasons },
        { label: "Strongly connected components", available: strongComponentsDataReadiness.available, reasons: strongComponentsDataReadiness.reasons }
      );
    } else {
      rows.push({ label: "Connected components", available: componentsDataReadiness.available, reasons: componentsDataReadiness.reasons });
    }

    if (motifTemplates.length > 0) rows.push({ label: "Typed motifs", available: typedMotifDataReadiness.available, reasons: typedMotifDataReadiness.reasons });
    if (motifTemplates.some((template) => template.temporal)) rows.push({ label: "Temporal motifs", available: temporalMotifDataReadiness.available, reasons: temporalMotifDataReadiness.reasons });
    if (signedTriadConfig) rows.push({ label: "Signed triads", available: signedTriadPreparation.available, reasons: signedTriadPreparation.reasons });
    if (contextualCliqueConfig) rows.push({ label: "Contextual clique", available: contextualCliqueAvailable, reasons: contextualCliqueRequirementReasons });
    return rows;
  })();
  $: structuralMenuReadiness = summarizeAnalysisReadiness(analysisTaskRows.filter((row) => [
    "Maximum-cardinality s-plex", "Inclusion-maximal s-plexes", "k-core", "Minimum dominating set",
    "Minimum node separator", "Minimum-cost node separator", "Minimum edge cut",
    "Minimum-cost edge cut", "Communities by modularity", "Connected components",
    "Weakly connected components", "Strongly connected components"
  ].includes(row.label)));
  $: motifMenuReadiness = summarizeAnalysisReadiness(analysisTaskRows.filter((row) => [
    "Typed motifs", "Temporal motifs", "Signed triads", "Contextual clique"
  ].includes(row.label)));
  $: integrityRepairDataReadiness = (() => {
    const reasons = [...integrityDataReadiness.reasons];
    if (!repairSuggestionsConfigured) {
      reasons.push("Add at least one candidate repair action in the advanced JSON editor.");
    } else {
      const suggestions = GRAPH_CONFIG.graphIntegrity?.repairSuggestions;
      const mapping = GRAPH_CONFIG.graphMapping;
      if (suggestions?.nodeTypeReplacements?.length && !mapping?.node?.typeField) {
        reasons.push("To replace node types, map a field to the type in the data mapping.");
      }
      if (suggestions?.edgeTypeReplacements?.length && !mapping?.edge?.typeField) {
        reasons.push("To replace edge types, map a field to the type in the data mapping.");
      }
      if (suggestions?.edgeIntervalReplacements?.length &&
        (!mapping?.edge?.validity?.fromField || !mapping?.edge?.validity?.toField)) {
        reasons.push("Interval replacements require the edges' validity fields.");
      }
      const mappedNodeAttributes = new Set(Object.keys(mapping?.node?.attributes ?? {}));
      const mappedEdgeAttributes = new Set(Object.keys(mapping?.edge?.attributes ?? {}));
      const nodeAttributeCandidates = [
        ...(suggestions?.nodeAttributeValues ?? []),
        ...(suggestions?.nodeAttributeReplacements ?? [])
      ];
      const edgeAttributeCandidates = [
        ...(suggestions?.edgeAttributeValues ?? []),
        ...(suggestions?.edgeAttributeReplacements ?? [])
      ];
      const missingNodeAttributes = [...new Set(nodeAttributeCandidates
        .map((candidate) => candidate.attribute)
        .filter((attribute) => typeof attribute === "string" && !mappedNodeAttributes.has(attribute)))];
      const missingEdgeAttributes = [...new Set(edgeAttributeCandidates
        .map((candidate) => candidate.attribute)
        .filter((attribute) => typeof attribute === "string" && !mappedEdgeAttributes.has(attribute)))];
      reasons.push(...describeMissingRepairAttributeMappings({
        nodeAttributes: missingNodeAttributes,
        edgeAttributes: missingEdgeAttributes
      }));
    }
    const uniqueReasons = [...new Set(reasons)];
    return { available: uniqueReasons.length === 0, reasons: uniqueReasons };
  })();
  let query = "";
  let currentStart = getConfiguredTimelineWindow().start;
  let currentEnd = getConfiguredTimelineWindow().end;
  $: currentTimelineLabel = displayMappedTimelineRange(currentStart, currentEnd);
  let timelineTimeout: any = null;

  let rootSelectedId: string | null = null;
  let selectedId: string | null = null;
  let selectedNode: any = null;
  let selectedDetails: any = null;

  let neighborMap: Map<string, Set<string>> = new Map();
  let highlightedNeighbors = new Set<string>();
  let cliqueNodes = new Set<string>();
  let highlightedEdgeIds = new Set<string>();
  let focusedSignedTriadEdgeIds: Set<string> | null = null;
  let focusedSignedTriadKey = "";
  let neighborhoodFocusNodeIds: Set<string> | null = null;
  $: graphDirectoryFocusNodeIds = focusedSignedTriadEdgeIds !== null
    ? cliqueNodes
    : neighborhoodFocusNodeIds;
  $: graphNodeDirectoryNodes = buildGraphNodeDirectoryEntries(
    data?.nodes ?? [],
    graphDirectoryFocusNodeIds
  );
  let neighborhoodFocusInfo: {
    rootNodeId: string;
    maxHops: number;
    direction: NeighborhoodDirection;
    nodeCount: number;
    recordCount: number;
    renderedLinkCount: number;
  } | null = null;

  function getCliqueSignature(nodeIds: string[]): string {
    return [...nodeIds].sort().join("\u0000");
  }

  function getNodeSetSignature(nodeIds: string[]): string {
    return [...nodeIds].sort().join("\u0000");
  }

  function getDominatingSetCoverageOverlay(nodeIds: string[], targetNodeId?: string) {
    const allCoverage = structuralDominatingSetSupportBySetKey[getNodeSetSignature(nodeIds)] ?? [];
    const coverage = targetNodeId
      ? allCoverage.filter((item) => item.targetNodeId === targetNodeId)
      : allCoverage;
    const labels = Object.fromEntries((data?.nodes ?? []).map((node: any) => [
      String(node.id),
      String(node.label ?? node.name ?? node.id)
    ]));
    return buildGraph2DDominatingSetCoverageOverlay(nodeIds, coverage, labels);
  }

  // ---------------- EASTER EGG STATE ----------------
  let easterEggMode = false;

  // ---------------- SOLVER STATE ----------------
  let showSolverPanel = false;
  let showStructuralPanel = false;
  let showIntegrityPanel = false;
  let showIntegrityCheckPrompt = false;
  let showMotifPanel = false;
  let showProvenanceScenarioAnalysisPanel = false;
  let lastAnalysisPanel: "clique" | "structural" | "integrity" | "motif" | "provenance" | null = null;
  let showGraph2DExportPanel = false;
  let graph2DOpenedFromResult = false;
  let graph2DDirectDownloadRequest: { format: "svg" | "png"; nonce: number } | null = null;

  /**
   * "2D" action of a selected analysis result. The result is already highlighted, so the
   * export uses the current highlight and overlay: SVG/PNG download it directly,
   * "customize" opens the export dialog on the selected result.
   */
  function exportSelectedResultIn2D(format: "svg" | "png" | "customize") {
    if (format === "customize") {
      graph2DOpenedFromResult = true;
      showGraph2DExportPanel = true;
      return;
    }
    graph2DDirectDownloadRequest = { format, nonce: (graph2DDirectDownloadRequest?.nonce ?? 0) + 1 };
  }

  function handleResultExport2D(event: CustomEvent<{ format?: unknown } | undefined>) {
    const format = event.detail?.format;
    exportSelectedResultIn2D(format === "svg" || format === "png" ? format : "customize");
  }
  let graph2DNodeAnnotations: Record<string, string> = {};
  let graph2DEdgeAnnotations: Record<string, Graph2DEdgeAnnotation> = {};
  let graph2DHypotheticalLinks: Graph2DLinkInput[] = [];
  let graph2DOverlayResultLabel = "";
  let graph2DOverlayCompletionLabel = "";
  let lastGraph2DAnalysisKind = "";
  let showProjectionControls = false;
  $: provenanceCliqueComparisonBlocker = provenanceScenarios.length < 2
    ? "Declare at least two scenarios to compare the maximum cliques."
    : graphDirection === "directed"
      ? "The clique comparison requires an undirected graph."
      : graphDiagnostics.find((diagnostic) => diagnostic.severity === "error")?.message ??
        (!originalData || !Array.isArray(originalData.nodes) || originalData.nodes.length === 0
          ? "The source graph contains no candidate nodes."
          : clingoWorkerStatus !== "ready"
            ? clingoWorkerStatus === "error" ? "Analysis engine unavailable." : "Analysis engine starting."
            : "");
  let analysisMenuElement: HTMLDetailsElement;
  let viewMenuElement: HTMLDetailsElement;
  let mobileMoreMenuElement: HTMLDetailsElement;
  let mobileViewMenuElement: HTMLDetailsElement;
  let mobileDataPanelFocusReturnTarget: HTMLElement | null = null;
  let integrityPromptFocusReturnTarget: HTMLElement | null = null;
  let analysisViewportQuery: MediaQueryList | null = null;
  let analysisViewportChangeHandler: (() => void) | null = null;
  let compactAnalysisViewport = false;
  let analysisPanelForFocusTracking: AnalysisPanelKind | null = null;
  let analysisPanelFocusReturnTarget: HTMLElement | null = null;
  let suppressAnalysisPanelFocusRestore = false;
  $: activeProjectionLabels = [
    ...(selectedTypes.size ? [`${selectedTypes.size} ${selectedTypes.size === 1 ? "type" : "types"}`] : []),
    ...(selectedGroupsFilter.size ? [`${selectedGroupsFilter.size} ${selectedGroupsFilter.size === 1 ? "group" : "groups"}`] : []),
    ...(Object.values(nodeDegreeFilters).some(Boolean)
      ? [`degree (${Object.values(nodeDegreeFilters).filter(Boolean).length})`]
      : []),
    ...(minimumEdgeConfidence !== getDefaultEdgeConfidenceThreshold() ? ["confidence"] : []),
    ...(selectedProvenanceScenarioId ? ["scenario"] : []),
    ...(timelineControlEnabled && (currentStart !== GRAPH_CONFIG.timeline.start || currentEnd !== GRAPH_CONFIG.timeline.end) ? ["time window"] : [])
  ];
  $: analysisResultsAvailable = Boolean(
    analysisStateHasResult(lastCapturedAnalysisSession?.state ?? {}) ||
    solverStats.completionLabel || solverStats.timeMs !== undefined || solverError || maximumCliques.length || allCliques.length ||
    structuralStats || structuralOutcomeMessage || structuralError ||
    integrityHasRun || integrityError || integrityRepairError || integrityRepairOutcomeMessage || integrityRepairProposal ||
    motifHasRun || motifError || motifCountHasRun || motifCountError || motifNearMatchHasRun || motifNearMatchError ||
    motifCounterfactualHasRun || motifCounterfactualError || motifScenarioComparison || motifScenarioComparisonError ||
    signedTriadHasRun || signedTriadError || signedTriadScenarioComparison || signedTriadScenarioComparisonError ||
    contextualCliqueHasRun || contextualCliqueError || provenanceScenarioComparison || provenanceScenarioAnalysisError ||
    provenanceKCoreScenarioComparison || provenanceKCoreScenarioComparisonError ||
    provenanceKPlexScenarioComparison || provenanceKPlexScenarioComparisonError ||
    provenanceComponentScenarioComparison || provenanceComponentScenarioComparisonError ||
    provenanceDominatingSetScenarioComparison || provenanceDominatingSetScenarioComparisonError
  );
  $: graph2DScopeLabel = activeProjectionLabels.length
    ? `Current projection · ${activeProjectionLabels.join(", ")}`
    : "Full dataset projection";
  let solverRunning = false;
  $: graph2DActiveAnalysisError = getGraph2DActiveAnalysisError(
    showSolverPanel ? "clique"
      : showStructuralPanel ? "structural"
        : showIntegrityPanel ? "integrity"
          : showMotifPanel ? "motif"
            : showProvenanceScenarioAnalysisPanel ? "provenance" : null,
    lastGraph2DAnalysisKind,
    {
      clique: solverError,
      structural: structuralError,
      integrity: integrityError,
      integrityRepair: integrityRepairError,
      motif: motifError,
      motifCount: motifCountError || (lastGraph2DAnalysisKind === "motifCount" ? motifCountNotice : ""),
      motifCounterfactual: motifCounterfactualError,
      motifNearMatch: motifNearMatchError,
      motifScenarioComparison: motifScenarioComparisonError,
      signedTriads: signedTriadError,
      signedTriadScenarioComparison: signedTriadScenarioComparisonError,
      contextualClique: contextualCliqueError,
      provenanceClique: provenanceScenarioAnalysisError,
      provenanceKCore: provenanceKCoreScenarioComparisonError,
      provenanceKPlex: provenanceKPlexScenarioComparisonError,
      provenanceComponent: provenanceComponentScenarioComparisonError,
      provenanceDominatingSet: provenanceDominatingSetScenarioComparisonError
    }
  );
  $: graph2DIncompleteSummary = buildGraph2DIncompleteAnalysisSummary(
    graph2DActiveAnalysisError,
    graph2DOverlayCompletionLabel.startsWith("Infeasibility proven ·")
  );
  $: graph2DAggregateSummary = (() => {
    if (showIntegrityPanel && lastGraph2DAnalysisKind === "integrityRepair") {
      if (integrityRepairOutcomeMessage) {
        return buildGraph2DInfeasibleAnalysisSummary(
          "Integrity repair",
          "no authorized action produces a graph that satisfies the constraints"
        );
      }
      if (integrityRepairProposal) {
        return buildGraph2DAnalysisSummary({
          analysisLabel: "Minimum integrity repair",
          resultSummary: `total cost ${integrityRepairProposal.cost}`,
          completionLabel: "Cost optimum proven · proposal not applied",
          kind: "collection"
        });
      }
    }
    if (showIntegrityPanel && lastGraph2DAnalysisKind === "integrity" && integrityHasRun) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Graph integrity",
        resultSummary: `${integrityResults.length} violations detected`,
        completionLabel: `Complete enumeration · ${integrityResults.length} violations`,
        kind: "aggregate"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "motifCount" && motifCountHasRun && motifCount !== undefined) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: motifTemplates[Number(selectedMotifTemplateIndex)]?.label ?? "Typed motif",
        resultSummary: `${motifCount} instances`,
        completionLabel: "Complete count",
        kind: "aggregate"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "motifCounterfactual" && motifCounterfactualHasRun) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Motif completion",
        resultSummary: motifCounterfactuals.length
          ? `${motifCounterfactuals.length} minimum proposals · minimum cost ${motifCounterfactuals[0].totalCost}`
          : "no completion among the authorized candidates",
        completionLabel: buildGraph2DOptimizationCompletionLabel({
          optimizationProven: true,
          hasSolution: motifCounterfactuals.length > 0,
          enumerateAllOptima: false
        }),
        kind: motifCounterfactuals.length ? "collection" : "aggregate"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "motifNearMatch" && motifNearMatchHasRun) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Closest motif match",
        resultSummary: `${motifNearMatches.length} best configurations shown`,
        completionLabel: "Best score proven · ties not all enumerated",
        kind: "collection"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "signedTriads" && signedTriadHasRun) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Signed triads",
        resultSummary: `${signedTriadResults.length} triads classified`,
        completionLabel: `Complete enumeration · ${signedTriadResults.length} triads`,
        kind: "collection"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "contextualClique" && contextualCliqueHasRun) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Contextual groups",
        resultSummary: contextualCliqueResults.length === 1
          ? "1 optimal group"
          : contextualCliqueResults.length > 1
            ? `${contextualCliqueResults.length} optimal groups`
            : "no feasible group",
        completionLabel: buildGraph2DOptimizationCompletionLabel({
          optimizationProven: contextualCliqueHasRun,
          hasSolution: contextualCliqueResults.length > 0,
          enumerateAllOptima: contextualCliqueEnumerateAllOptima,
          allOptimaEnumerationComplete: contextualCliqueHasRun
        }),
        kind: contextualCliqueResults.length ? "collection" : "aggregate"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "typedMotif" && motifHasRun) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: motifTemplates[Number(selectedMotifTemplateIndex)]?.label ?? "Typed motif",
        resultSummary: `${motifMatches.length} instances`,
        completionLabel: `Complete enumeration · ${motifMatches.length} instances`,
        kind: "collection"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "motifScenarioComparison" && motifScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: `${motifScenarioComparison.templateLabel} · scenarios`,
        resultSummary: `${motifScenarioComparison.memberships.length} instances in at least one scenario`,
        completionLabel: `Complete comparison · ${motifScenarioComparison.scenarios.length} scenarios`,
        kind: "aggregate"
      });
    }
    if (showMotifPanel && lastGraph2DAnalysisKind === "signedTriadScenarioComparison" && signedTriadScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Signed triads · scenarios",
        resultSummary: `${signedTriadScenarioComparison.memberships.length} triads classified in at least one scenario`,
        completionLabel: `Complete comparison · ${signedTriadScenarioComparison.scenarios.length} scenarios`,
        kind: "aggregate"
      });
    }
    if (showProvenanceScenarioAnalysisPanel && lastGraph2DAnalysisKind === "provenanceClique" && provenanceScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Maximum cliques · scenarios",
        resultSummary: `${provenanceScenarioComparison.memberships.length} nodes with presence evaluated`,
        completionLabel: `Complete enumeration · ${provenanceScenarioComparison.totalOptimalAnswerSetCount} optima in ${provenanceScenarioComparison.scenarioCount} scenarios`,
        kind: "aggregate"
      });
    }
    if (showStructuralPanel && lastGraph2DAnalysisKind === "provenanceKCore" && provenanceKCoreScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "k-core · scenarios",
        resultSummary: `${provenanceKCoreScenarioComparison.memberships.length} nodes compared`,
        completionLabel: `Complete comparison · ${provenanceKCoreScenarioComparison.scenarioCount} scenarios`,
        kind: "aggregate"
      });
    }
    if (showStructuralPanel && lastGraph2DAnalysisKind === "provenanceKPlex" && provenanceKPlexScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Maximum s-plexes · scenarios",
        resultSummary: `${provenanceKPlexScenarioComparison.memberships.length} nodes compared`,
        completionLabel: `Complete enumeration · ${provenanceKPlexScenarioComparison.totalOptimalAnswerSetCount} optima in ${provenanceKPlexScenarioComparison.scenarioCount} scenarios`,
        kind: "aggregate"
      });
    }
    if (showStructuralPanel && lastGraph2DAnalysisKind === "provenanceComponent" && provenanceComponentScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Components · scenarios",
        resultSummary: `${provenanceComponentScenarioComparison.memberships.length} nodes compared`,
        completionLabel: `Complete comparison · ${provenanceComponentScenarioComparison.scenarioCount} scenarios`,
        kind: "aggregate"
      });
    }
    if (showStructuralPanel && lastGraph2DAnalysisKind === "provenanceDominatingSet" && provenanceDominatingSetScenarioComparison) {
      return buildGraph2DAnalysisSummary({
        analysisLabel: "Minimum coverings · scenarios",
        resultSummary: `${provenanceDominatingSetScenarioComparison.memberships.length} nodes compared`,
        completionLabel: `Complete comparison · ${provenanceDominatingSetScenarioComparison.scenarioCount} scenarios`,
        kind: "aggregate"
      });
    }
    return null;
  })();
  $: graph2DCliqueSummaryLabel = showSolverPanel && solverStats.completionLabel && !solverError && !solverRunning
    ? buildGraph2DCliqueResultLabel({
        mode: solverStats.cliqueMode,
        highlightedNodeCount: cliqueNodes.size,
        resultCount: solverStats.totalCliques,
        group: solverStats.selectedGroup
      })
    : null;
  $: graph2DPanelSummary = selectGraph2DPanelSummary({
    panel: showSolverPanel ? "clique"
      : showStructuralPanel ? "structural"
        : showIntegrityPanel ? "integrity"
          : showMotifPanel ? "motif"
            : showProvenanceScenarioAnalysisPanel ? "provenance" : null,
    incomplete: graph2DIncompleteSummary,
    overlay: graph2DOverlayResultLabel
      ? {
          resultLabel: graph2DOverlayResultLabel,
          completionLabel: graph2DOverlayCompletionLabel,
          ...(graph2DOverlayResultLabel.startsWith("Node presence ") ||
            graph2DOverlayResultLabel.startsWith("Component relationship ") ||
            graph2DOverlayResultLabel.startsWith("Node selection ")
            ? { kind: "aggregate" as const }
            : {})
        }
      : null,
    aggregate: graph2DAggregateSummary,
    clique: graph2DCliqueSummaryLabel
      ? { resultLabel: graph2DCliqueSummaryLabel, completionLabel: solverStats.completionLabel }
      : null,
    structural: structuralStats
      ? {
          resultLabel: buildGraph2DStructuralResultLabel({
            task: structuralStats.task,
            parameter: structuralStats.parameter,
            highlightedNodeCount: cliqueNodes.size,
            highlightedEdgeCount: highlightedEdgeIds.size,
            group: selectedStructuralGroup,
            targetGroup: selectedStructuralTargetGroup,
            minimumCutCost: structuralStats.minimumCutCost,
            minimumNodeRemovalCost: structuralStats.minimumNodeRemovalCost,
            hasKCoreProfile: Boolean(structuralKCoreNumbers),
            communityCount: structuralCommunityPartitions[Math.max(0, graph2DCommunityPartitionIndex)]?.communities.length ?? 0,
            communityPartitionIndex: graph2DCommunityPartitionIndex,
            communityIndex: graph2DCommunityIndex,
            modularity: structuralStats.modularity,
            modularityResolution: structuralStats.modularityResolution,
            weightedModularity: structuralStats.weightedModularity
          }) ?? "",
          completionLabel: structuralStats.completionLabel ?? ""
        }
      : null,
    hasHighlightedElements: cliqueNodes.size > 0 || highlightedEdgeIds.size > 0
  });
  $: graph2DResultLabel = graph2DPanelSummary.resultLabel;
  $: graph2DCompletionLabel = graph2DPanelSummary.completionLabel ?? "";
  let solverError = "";
  let provenanceScenarioAnalysisError = "";
  let provenanceScenarioAnalysisProgress = "";
  let provenanceScenarioComparison: ProvenanceScenarioCliqueComparison | null = null;
  let provenanceScenarioSelectedGroup = "";
  let provenanceScenarioConfidenceThreshold: number | null = null;
  let provenanceScenarioTimelineWindow = "";
  let provenanceScenarioViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  let provenanceKCoreScenarioComparison: ProvenanceScenarioKCoreComparison | null = null;
  let provenanceKCoreScenarioComparisonProgress = "";
  let provenanceKCoreScenarioComparisonError = "";
  let provenanceKCoreScenarioSelectedGroup = "";
  let provenanceKCoreScenarioConfidenceThreshold: number | null = null;
  let provenanceKCoreScenarioTimelineWindow = "";
  let provenanceKCoreScenarioViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  let provenanceKPlexScenarioComparison: ProvenanceScenarioKPlexComparison | null = null;
  let provenanceKPlexScenarioComparisonProgress = "";
  let provenanceKPlexScenarioComparisonError = "";
  let provenanceKPlexScenarioSelectedGroup = "";
  let provenanceKPlexScenarioConfidenceThreshold: number | null = null;
  let provenanceKPlexScenarioTimelineWindow = "";
  let provenanceKPlexScenarioViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  let provenanceComponentScenarioComparison: ProvenanceScenarioComponentComparison | null = null;
  let provenanceComponentScenarioComparisonProgress = "";
  let provenanceComponentScenarioComparisonError = "";
  let provenanceComponentScenarioSelectedGroup = "";
  let provenanceComponentScenarioTargetNodeId = "";
  let provenanceComponentScenarioConfidenceThreshold: number | null = null;
  let provenanceComponentScenarioTimelineWindow = "";
  let provenanceComponentScenarioViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  let provenanceDominatingSetScenarioComparison: ProvenanceScenarioDominatingSetComparison | null = null;
  let provenanceDominatingSetScenarioComparisonProgress = "";
  let provenanceDominatingSetScenarioComparisonError = "";
  let provenanceDominatingSetScenarioCandidateGroup = "";
  let provenanceDominatingSetScenarioTargetGroup = "";
  let provenanceDominatingSetScenarioConfidenceThreshold: number | null = null;
  let provenanceDominatingSetScenarioTimelineWindow = "";
  let provenanceDominatingSetScenarioViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  let provenanceDominatingSetScenarioWhyNot: {
    scenarioId: string;
    scenarioLabel: string;
    scenarioSources: string[];
    uncoverableTargetNodeIds: string[];
    candidateGroup: string;
    targetGroup: string;
    confidenceThreshold: number | null;
    timelineWindow: string;
    viewFilters: GraphViewFilterSnapshot;
  } | null = null;
  let structuralError = "";
  let structuralOutcomeMessage = "";
  let structuralTask: StructuralTask = "kPlex";
  let graph2DCommunityPartitionIndex = -1;
  let graph2DCommunityIndex = -1;
  let structuralParameter = 2;
  let structuralKCoreMode: DirectedKCoreMode | "" = "";
  let structuralIncludeKCoreNumbers = false;
  let structuralKCoreNumbers: Record<string, number> | null = null;
  let structuralKCoreProfileTimeMs: number | undefined;
  let structuralEnumerateAllOptima = false;
  let structuralEnumerateAllMaximalKPlex = false;
  let selectedStructuralGroup = "";
  let selectedStructuralTargetGroup = "";
  let structuralResults: string[][] = [];
  let structuralKPlexCounterfactuals: KPlexCompletionProposal[] = [];
  let structuralKPlexCounterfactualWhyNot: KPlexCompletionWhyNot | null = null;
  let structuralKPlexCounterfactualWhyNotMessage = "";
  let structuralKPlexCounterfactualHasRun = false;
  let structuralKPlexCounterfactualError = "";
  let structuralKPlexCounterfactualTimeMs: number | undefined;
  let structuralKPlexCounterfactualExcludedCandidateCount = 0;
  let structuralKCoreCounterfactuals: KPlexCompletionProposal[] = [];
  let structuralKCoreCounterfactualWhyNot: KCoreCompletionWhyNot | null = null;
  let structuralKCoreCounterfactualWhyNotMessage = "";
  let structuralKCoreCounterfactualHasRun = false;
  let structuralKCoreCounterfactualError = "";
  let structuralKCoreCounterfactualTimeMs: number | undefined;
  let structuralKCoreCounterfactualExcludedCandidateCount = 0;
  let structuralKCoreMembershipCounterfactuals: KCoreMembershipCompletionProposal[] = [];
  let structuralKCoreMembershipCounterfactualWhyNot: KCoreMembershipCompletionWhyNot | null = null;
  let structuralKCoreMembershipCounterfactualWhyNotMessage = "";
  let structuralKCoreMembershipCounterfactualHasRun = false;
  let structuralKCoreMembershipCounterfactualError = "";
  let structuralKCoreMembershipCounterfactualTimeMs: number | undefined;
  let structuralKCoreMembershipCounterfactualExcludedCandidateCount = 0;
  let structuralKPlexMissingPairsBySetKey: Record<string, Array<[string, string]>> = {};
  let structuralKPlexMaximalityBySetKey: Record<string, MaximalKPlexWitnessExplanation> = {};
  let structuralKPlexMembershipDiagnosis: KPlexMaximumMembershipDiagnosis | null = null;
  let structuralKPlexMembershipDiagnosisTargetNodeId = "";
  let structuralKPlexMembershipDiagnosisRunning = false;
  let structuralKPlexMembershipDiagnosisError = "";
  let structuralKPlexMembershipDiagnosisTimeMs: number | undefined;
  let structuralKPlexMembershipCounterfactual: KPlexMaximumMembershipCounterfactualSearchOutcome | null = null;
  let structuralKPlexMembershipCounterfactualRunning = false;
  let structuralKPlexMembershipCounterfactualError = "";
  let structuralKPlexMembershipCounterfactualTimeMs: number | undefined;
  let structuralKPlexMembershipCounterfactualCandidateCount = 0;
  let structuralKPlexMembershipCounterfactualRequestId = 0;
  let structuralKCoreSupportBySetKey: Record<string, KCoreSupportingPair[]> = {};
  let structuralKCorePeelingBySetKey: Record<string, KCorePeelingCertificate[]> = {};
  let structuralExplainKCoreExclusions = false;
  let structuralExplainCommunityContributions = false;
  let structuralExplainPathMinimality = false;
  let structuralExplainTypedPathNoRoute = false;
  let structuralDominatingSetSupportBySetKey: Record<string, DominatingSetCoverageWitness[]> = {};
  let structuralDominatingSetUncoverableTargetNodeIds: string[] = [];
  let structuralSeparatorReachableBySetKey: Record<string, string[]> = {};
  let structuralPathEdgeTypeSequence: string[] = [];
  let structuralPathEdgeIdsByStep: string[][] = [];
  let structuralPathTemporalSemantics: "static" | TypedPathTemporalSemantics = "static";
  let structuralPathStrictTemporalOrder = false;
  let structuralPathCommonTimeValue: number | undefined;
  let structuralPathStartTimeValuesByStep: number[] = [];
  let structuralPathMinimality: MinimumHopPathMinimalityCertificate | undefined;
  let structuralPathNoRouteCertificate: BoundedPathNoRouteCertificate | undefined;
  let structuralTypedPathNoRouteCertificate: TypedPathNoRouteCertificate | TypedPathTemporalNoRouteCertificate | undefined;
  let structuralTypedPathCounterfactuals: TypedPathCounterfactualProposal[] = [];
  let structuralTypedPathCounterfactualWhyNot: TypedPathCounterfactualWhyNot | undefined;
  let structuralTypedPathCounterfactualWhyNotError = "";
  let structuralTypedPathCounterfactualHasRun = false;
  let structuralTypedPathCounterfactualError = "";
  let structuralTypedPathCounterfactualTimeMs: number | undefined;
  let structuralTypedPathCounterfactualExcludedCandidateCount = 0;
  let structuralCommunityPartitions: ModularityPartition[] = [];
  let structuralCommunityPairMembership: CommunityPairOptimumMembership | null = null;
  let structuralCommunityPairMembershipError = "";
  let structuralCommunityPairMembershipRunning = false;
  let structuralCommunityPairMembershipTimeMs: number | undefined;
  let structuralCommunityTopologyCounterfactual: CommunityTopologyCounterfactualResult | null = null;
  let structuralCommunityTopologyCounterfactualError = "";
  let structuralCommunityTopologyCounterfactualRunning = false;
  let structuralCommunityTopologyCounterfactualTimeMs: number | undefined;
  let communityPairMembershipContext: {
    baseFacts: string;
    graphFacts: string;
    options: ModularityCommunityOptions;
    reverseIndex: Record<number, string>;
    indexByNodeId: Map<string, number>;
    candidateNodeIds: Set<string>;
    globalScaledScore: number;
    communityEdgeRecords: Array<{
      identity: string;
      sourceNodeId: string;
      targetNodeId: string;
      sourceIndex: number;
      targetIndex: number;
      sourceId?: string;
      sourceIdGenerated: boolean;
      weight?: number | string;
    }>;
    candidateIndexes: number[];
    resolution: number;
  } | null = null;
  let structuralCommunityConstraintDiagnoses: CommunityConstraintDiagnosis[] = [];
  let structuralCommunityConstraintDiagnosisError = "";
  let structuralCommunityConstraintDiagnosesAllEnumerated = false;
  let structuralExplainCommunityInfeasibility = false;
  let structuralCommunityMinCount = Number.isInteger(configuredCommunityConstraints?.minCount)
    ? configuredCommunityConstraints.minCount
    : 0;
  let structuralCommunityMaxCount = Number.isInteger(configuredCommunityConstraints?.maxCount)
    ? configuredCommunityConstraints.maxCount
    : 0;
  let structuralEdgeSourceIdById: Record<string, string> = {};
  /** Removal cost of each node or edge, used by the separator result chart. */
  let structuralSeparatorRemovalCostById: Record<string, number> = {};
  let structuralEdgeSourceIdentityById: Record<string, { sourceId?: string; generatedRecordKey?: string; legacyEndpointPair?: [string, string] }> = {};
  let structuralEdgeProvenanceById: Record<string, string> = {};
  let edgeProvenanceBySourceId: Record<string, string> = {};
  let edgeProvenanceReferencesBySourceId: Record<string, string[]> = {};
  $: structuralEdgeProvenanceById = buildEdgeProvenanceByIdentity(originalData?.links ?? []);
  $: structuralEdgeSourceIdentityById = buildEdgeSourceIdentityByIdentity(originalData?.links ?? []);
  $: edgeProvenanceBySourceId = buildEdgeProvenanceBySourceId(originalData?.links ?? []);
  $: edgeProvenanceReferencesBySourceId = buildEdgeProvenanceReferencesBySourceId(originalData?.links ?? []);
  let integrityError = "";
  let integrityResults: IntegrityViolation[] = [];
  let integrityHasRun = false;
  let integrityTimeMs: number | undefined;
  let integrityRepairRunning = false;
  let integrityRepairError = "";
  let integrityRepairOutcomeMessage = "";
  let integrityRepairProposal: IntegrityRepairProposal | null = null;
  let selectedMotifTemplateIndex = "0";
  let selectedMotifGroup = "";
  let selectedSignedTriadGroup = "";
  let contextualCliqueGroup = "";
  let contextualCliqueEnumerateAllOptima = false;
  let contextualCliqueResults: ContextualCliqueResult[] = [];
  let contextualCliqueHasRun = false;
  let contextualCliqueError = "";
  let contextualCliqueTimeMs: number | undefined;
  let signedTriadResults: SignedTriadResult[] = [];
  let signedTriadHasRun = false;
  let signedTriadError = "";
  let signedTriadTimeMs: number | undefined;
  let signedTriadScenarioComparison: SignedTriadScenarioComparison | null = null;
  let signedTriadScenarioComparisonError = "";
  let signedTriadScenarioComparisonProgress = "";
  let signedTriadScenarioComparisonTimeMs: number | undefined;
  let motifError = "";
  let motifMatches: TypedMotifMatch[] = [];
  let motifHasRun = false;
  let motifTimeMs: number | undefined;
  let motifScenarioComparison: ProvenanceMotifScenarioComparison | null = null;
  let motifScenarioComparisonError = "";
  let motifScenarioComparisonProgress = "";
  let motifScenarioComparisonTimeMs: number | undefined;
  let motifCount: string | undefined;
  let motifCountHasRun = false;
  let motifCountError = "";
  let motifCountTimeMs: number | undefined;
  let motifCountPartitionCount: number | undefined;
  let motifCountProgress: TypedMotifCountPartitionProgress | undefined;
  let motifCountNotice = "";
  let motifCountAbortController: AbortController | undefined;
  let motifNearMatches: TypedMotifNearMatch[] = [];
  let motifNearMatchHasRun = false;
  let motifNearMatchError = "";
  let motifNearMatchTimeMs: number | undefined;
  let motifCounterfactuals: TypedMotifCounterfactual[] = [];
  let motifCounterfactualHasRun = false;
  let motifCounterfactualError = "";
  let motifCounterfactualTimeMs: number | undefined;
  let motifCounterfactualExcludedCandidateCount = 0;
  let structuralStats: {
    task: StructuralTask;
    parameter: number;
    timeMs?: number;
    nodesCount?: number;
    linksCount?: number;
    targetCount?: number;
    targetGroup?: string;
    modularity?: number;
    modularityResolution?: string;
    modularityResolutionNumerator?: number;
    modularityResolutionDenominator?: number;
    communityCount?: number;
    edgeCount?: number;
    scaledTotalEdgeWeight?: number;
    displayTotalEdgeWeight?: string;
    edgeWeightScaleFactor?: number;
    weightedModularity?: boolean;
    minimumCutCost?: number;
    minimumNodeRemovalCost?: number;
    completionLabel?: string;
  } | null = null;

  let maximumCliques: string[][] = [];
  let maximumCliqueMembershipCliques: string[][] = [];
  let allCliques: string[][] = [];
  let cliqueSupportingEdgesByKey: Record<string, CliqueSupportingEdge[]> = {};
  let cliqueMembershipDiagnosis: CliqueMaximumMembershipDiagnosis | null = null;
  let cliqueMembershipDiagnosisTargetNodeId: string | null = null;
  let cliqueMembershipDiagnosisRunning = false;
  let cliqueMembershipDiagnosisError = "";

  let solverStats = {
    totalCliques: 0,
    maxSize: 0,
    histogram: new Map<number, number>(),
    timeMs: undefined as number | undefined,
    nodesCount: undefined as number | undefined,
    linksCount: undefined as number | undefined,
    periodLabel: undefined as string | undefined,
    cliqueMode: undefined as string | undefined,
    completionLabel: undefined as string | undefined,
    selectedGroup: ""
  };

  let minCliqueSize = 3;
  let topPerSize = 10;

  // ---------------- FILTERS ----------------
  const filtersEnabled =
    GRAPH_CONFIG.features?.filters !== false &&
    GRAPH_CONFIG.filters?.enabled !== false;
  const typeFiltersEnabled = GRAPH_CONFIG.filters?.types ?? true;
  const groupFiltersEnabled = GRAPH_CONFIG.filters?.groups ?? false;
  const groupFilterPageSize = 15;
  const typeFilterPageSize = 15;

  let availableTypes: string[] = [];
  let availableTypeCounts: Record<string, number> = {};
  let availableGroups: string[] = [];
  let typeFilterSearch = "";
  let visibleTypeFilterLimit = typeFilterPageSize;
  let previousAvailableTypes = availableTypes;
  let previousTypeFilterSearch = typeFilterSearch;
  $: if (availableTypes !== previousAvailableTypes) {
    previousAvailableTypes = availableTypes;
    typeFilterSearch = "";
    visibleTypeFilterLimit = typeFilterPageSize;
  }
  $: if (typeFilterSearch !== previousTypeFilterSearch) {
    previousTypeFilterSearch = typeFilterSearch;
    visibleTypeFilterLimit = typeFilterPageSize;
  }
  $: matchingTypeFilters = availableTypes.filter((type) =>
    type.toLowerCase().includes(typeFilterSearch.trim().toLowerCase())
  );
  $: visibleTypeFilters = matchingTypeFilters.slice(0, visibleTypeFilterLimit);
  let groupFilterSearch = "";
  let visibleGroupFilterLimit = groupFilterPageSize;
  let previousAvailableGroups = availableGroups;
  let previousGroupFilterSearch = groupFilterSearch;
  $: if (availableGroups !== previousAvailableGroups) {
    previousAvailableGroups = availableGroups;
    groupFilterSearch = "";
    visibleGroupFilterLimit = groupFilterPageSize;
  }
  $: if (groupFilterSearch !== previousGroupFilterSearch) {
    previousGroupFilterSearch = groupFilterSearch;
    visibleGroupFilterLimit = groupFilterPageSize;
  }
  $: matchingGroupFilters = availableGroups.filter((group) =>
    group.toLowerCase().includes(groupFilterSearch.trim().toLowerCase())
  );
  $: visibleGroupFilters = matchingGroupFilters.slice(0, visibleGroupFilterLimit);
  let selectedPathStartId = "";
  let selectedPathGoalId = "";
  $: selectedStructuralGroupNodeCount = selectedStructuralGroup
    ? (data?.nodes ?? []).filter((node: any) => extractGroups(node).includes(selectedStructuralGroup)).length
    : undefined;
  $: typedPathCandidateNodeIds = new Set((data?.nodes ?? [])
    .filter((node: any) => !selectedStructuralGroup || extractGroups(node).includes(selectedStructuralGroup))
    .map((node: any) => normalizeGraphId(node.id)));
  $: availableStructuralEdgeTypes = mergeTypedPathEdgeTypes((data?.links ?? [])
    .filter((link: any) => typedPathCandidateNodeIds.has(normalizeGraphId(getGraphEndpointId(link.source))) &&
      typedPathCandidateNodeIds.has(normalizeGraphId(getGraphEndpointId(link.target))))
    .map((link: any) => link.analysis?.type),
    Array.isArray(motifCounterfactualEdgeAdditions)
      ? motifCounterfactualEdgeAdditions.map((candidate: any) => candidate?.edgeType)
      : []
  );
  $: availablePathNodes = (data?.nodes ?? []).map((node: any) => ({
    id: node.id,
    label: node.label ?? node.id
  }));
  $: availableKPlexMembershipNodes = (data?.nodes ?? [])
    .filter((node: any) => !selectedStructuralGroup || extractGroups(node).includes(selectedStructuralGroup))
    .map((node: any) => ({ id: String(node.id), label: String(node.label ?? node.id) }));
  $: sourceIdByNodeId = Object.assign(Object.create(null), Object.fromEntries((originalData?.nodes ?? []).map((node: any) => [
    node.id,
    String(node.sourceId ?? node.id)
  ])));
  $: nodeLabelById = Object.assign(Object.create(null), Object.fromEntries((originalData?.nodes ?? []).map((node: any) => [
    String(node.id),
    String(node.label ?? node.id)
  ])));

  let selectedTypes = new Set<string>();
  let selectedGroupsFilter = new Set<string>();
  let nodeDegreeFilters = {
    excludeIsolated: false,
    excludeWithoutIncoming: false,
    excludeWithoutOutgoing: false
  };
  let minimumEdgeConfidence = 0;
  let confidenceExcludedLinkCount = 0;
  let selectedProvenanceScenarioId = "";
  let provenanceExcludedLinkCount = 0;

  $: analysisProjectionScope = {
    direction: graphDirection,
    viewTypes: typeFiltersEnabled ? [...selectedTypes].sort() : [],
    viewGroups: groupFiltersEnabled ? [...selectedGroupsFilter].sort() : [],
    viewDegreeFilters: { ...nodeDegreeFilters },
    periodLabel: timelineControlEnabled ? currentTimelineLabel : "",
    confidenceThreshold: graphCapabilities.edgeConfidence?.available === true ? minimumEdgeConfidence : null,
    provenanceScenarioAvailable: provenanceScenarios.length > 0,
    provenanceScenarioLabel: provenanceScenarios.find((scenario: any) => scenario.id === selectedProvenanceScenarioId)?.label ?? selectedProvenanceScenarioId,
    usesVisibleProjection: true
  };
  $: integrityAnalysisScope = { ...analysisProjectionScope, usesVisibleProjection: false };

  // ---------------- SOLVER GROUP FILTER ----------------
  let selectedGroup: string = "";

  // ---------------- HELPERS ----------------
  function atomize(s: string) {
    return normalizeGraphId(s);
  }

  function normalizeName(s: string) {
    return normalizeGraphLabel(s);
  }

  function getLinkEndId(end: any): string {
    return getGraphEndpointId(end) as string;
  }

  function getCommunityPairConstraintLabel(kind: "together" | "separate"): string {
    return kind === "together" ? "co-membership constraint" : "separation constraint";
  }

  function getNodeById(id: string, nodes = data?.nodes ?? []): any | null {
    return nodes.find((n: any) => n.id === id) ?? null;
  }

  function buildUiDetails(node: any) {
    if (!node) return null;

    return {
      tipo: node.type ?? "unspecified",
      titolo: node.label,
      ...node.data
    };
  }

  function updateSelectedDetails(id: string) {
    const node = getNodeById(id);
    selectedDetails = buildUiDetails(node);
  }

  // ---------------------------------------------------------------------------
  // JSONPATH-LIKE FIELD EXTRACTION
  // ---------------------------------------------------------------------------
  // Supporta una forma leggera di JSONPath sufficiente per i mapping del grafo:
  //
  // - "roles[].group"
  // - "roles[*].group"
  // - "data.roles[].group"
  // - "$.data.roles[*].group"
  //
  // Se il path non inizia con "$" o "data.", viene interpretato come relativo
  // a node.data. Quindi "roles[].group" equivale a
  // "$.data.roles[*].group".
  // ---------------------------------------------------------------------------

  function normalizeJsonPathExpression(path: string): string {
    let expr = (path ?? "").trim();

    if (!expr) return "";

    if (expr.startsWith("$.")) {
      expr = expr.slice(2);
    } else if (expr.startsWith("$")) {
      expr = expr.slice(1).replace(/^\./, "");
    } else if (!expr.startsWith("data.")) {
      expr = `data.${expr}`;
    }

    expr = expr
      .replace(/\[\*\]/g, "[]")
      .replace(/\[\]/g, "[]");

    return expr;
  }

  function jsonPathValues(root: any, path: string): any[] {
    const expr = normalizeJsonPathExpression(path);
    if (!expr) return [];

    const segments = expr.split(".").filter(Boolean);
    let current: any[] = [root];

    for (const rawSegment of segments) {
      const isArrayExpansion = rawSegment.endsWith("[]");
      const key = isArrayExpansion
        ? rawSegment.slice(0, -2)
        : rawSegment;

      const next: any[] = [];

      for (const item of current) {
        if (item == null) continue;

        const value = item[key];

        if (isArrayExpansion) {
          if (Array.isArray(value)) {
            next.push(...value);
          }
        } else {
          if (Array.isArray(value)) {
            next.push(...value);
          } else if (value !== undefined && value !== null) {
            next.push(value);
          }
        }
      }

      current = next;
    }

    return current
      .flat(Infinity)
      .filter((v) => v !== undefined && v !== null);
  }

  function getTimelineValue(node: any, fieldOrPath: string, fallback: number): number {
    if (!fieldOrPath) return fallback;

    const direct = node.data?.[fieldOrPath];
    if (direct !== undefined && direct !== null) {
      const n = Number(direct);
      return Number.isFinite(n) ? n : fallback;
    }

    const values = jsonPathValues(node, fieldOrPath);
    const first = values[0];

    if (first === undefined || first === null) return fallback;

    const n = Number(first);
    return Number.isFinite(n) ? n : fallback;
  }

  function hasTimelineConfig(node: any): boolean {
    return getDeclaredNodeTimelineConfig(RAW_CONFIG.nodeTypes, node?.type) !== null;
  }

  function getNodeTimelineConfig(node: any) {
    return getDeclaredNodeTimelineConfig(RAW_CONFIG.nodeTypes, node?.type);
  }

  function getMappedEdgeTemporalInterval(link: any) {
    const validity = link?.analysis?.validity;
    const start = Number(validity?.from);
    const end = Number(validity?.to);
    return Number.isFinite(start) && Number.isFinite(end) && start <= end
      ? { start, end }
      : null;
  }

  function getTimelineQualifiedLinks(links: any[]) {
    if (GRAPH_CONFIG.features?.timeline !== true || graphCapabilities.edgeIntervals?.available !== true) {
      return links;
    }
    return filterLinksByTemporalWindow(links, getMappedEdgeTemporalInterval, currentStart, currentEnd);
  }

  function isTemporalNode(node: any): boolean {
    const config = getDeclaredNodeTypeConfig(RAW_CONFIG.nodeTypes, node?.type);

    // Compatibilità con il vecchio config completo:
    // category: "temporal" continua a funzionare.
    if (config?.category === "temporal") return true;

    // Compatibilità con il config minimale:
    // se un tipo dichiara una timeline, è trattato come temporale.
    return hasTimelineConfig(node);
  }

  function updateTimelineBoundsFromDataIfNeeded() {
    const userProvidedStart = hasOwnPath(RAW_CONFIG, "timeline.start");
    const userProvidedEnd = hasOwnPath(RAW_CONFIG, "timeline.end");

    // Se l'utente ha specificato esplicitamente start/end, non li tocchiamo.
    if (userProvidedStart && userProvidedEnd) {
      const initialWindow = getConfiguredTimelineWindow();
      currentStart = initialWindow.start;
      currentEnd = initialWindow.end;
      return;
    }

    if (!originalData?.nodes?.length && graphCapabilities.edgeIntervals?.available !== true) return;

    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;

    for (const node of originalData?.nodes ?? []) {
      const timelineConfig = getNodeTimelineConfig(node);
      if (!timelineConfig) continue;

      const start = getTimelineValue(node, timelineConfig.startField, Number.NaN);
      const end = getTimelineValue(node, timelineConfig.endField, Number.NaN);

      if (Number.isFinite(start)) min = Math.min(min, start);
      if (Number.isFinite(end)) max = Math.max(max, end);
    }

    if (graphCapabilities.edgeIntervals?.available === true) {
      for (const link of originalData?.links ?? []) {
        const interval = getMappedEdgeTemporalInterval(link);
        if (!interval) continue;
        min = Math.min(min, interval.start);
        max = Math.max(max, interval.end);
      }
    }

    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      const initialWindow = getConfiguredTimelineWindow();
      currentStart = initialWindow.start;
      currentEnd = initialWindow.end;
      return;
    }

    if (!userProvidedStart) GRAPH_CONFIG.timeline.start = min;
    if (!userProvidedEnd) GRAPH_CONFIG.timeline.end = max;

    const initialWindow = getConfiguredTimelineWindow();
    currentStart = initialWindow.start;
    currentEnd = initialWindow.end;
  }

  // ---------------- DATASET ----------------
  function computeDynamicFilters() {
    if (!originalData?.nodes) {
      availableTypes = [];
      availableTypeCounts = {};
      availableGroups = [];
      return;
    }

    const typeSet = new Set<string>();
    const typeCounts = new Map<string, number>();
    const groupSet = new Set<string>();

    for (const node of originalData.nodes) {
      if (node.type) {
        const type = String(node.type);
        typeSet.add(type);
        typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
      }

      const groups = extractGroups(node);
      groups.forEach(g => groupSet.add(g));
    }

    availableTypes = Array.from(typeSet).sort();
    availableTypeCounts = Object.fromEntries(typeCounts);
    availableGroups = Array.from(groupSet).sort();
  }

  function getKliqueAspEasterEggGraph() {
    const raw = "KLIQUEASP";

    const nodes: any[] = [];
    const edges: any[] = [];

    const spacingX = 24;
    const spacingY = 16;
    const startX = -((raw.length - 1) * spacingX) / 2;

    raw.split("").forEach((char, i) => {
      const id = `kliqueasp_${i}_${char.toLowerCase()}`;
      const x = startX + i * spacingX;

      nodes.push({
        id,
        label: char,
        type: "logo",
        fx: x,
        fy: 0,
        fz: 0,
        data: {
          description: "KliqueASP easter egg node",
          letter: char
        }
      });

      if (i > 0) {
        edges.push({
          source: `kliqueasp_${i - 1}_${raw[i - 1].toLowerCase()}`,
          target: id,
          type: "logo_link"
        });
      }
    });

    nodes.push({
      id: "kliqueasp_core",
      label: "ASP",
      type: "logo",
      fx: 0,
      fy: -spacingY,
      fz: 0,
      data: {
        description: "Reasoning core"
      }
    });

    for (const node of nodes) {
      if (node.id !== "kliqueasp_core") {
        edges.push({
          source: "kliqueasp_core",
          target: node.id,
          type: "reasoning_link"
        });
      }
    }

    return {
      nodes,
      edges
    };
  }

  function nodePassesTypeFilters(node: any) {
    if (!typeFiltersEnabled || selectedTypes.size === 0) return true;
    return selectedTypes.has(node.type);
  }

  function extractGroups(node: any): string[] {
    const config = getDeclaredNodeTypeConfig(RAW_CONFIG.nodeTypes, node?.type);

    const configuredGroups = typeof config?.group === "string" && config.group
      ? jsonPathValues(node, config.group)
      .map((value) => String(value).trim())
      .filter(Boolean)
      : [];
    const mappedGroups = Array.isArray(node.analysis?.groups)
      ? node.analysis.groups.map((value: unknown) => String(value).trim()).filter(Boolean)
      : [];

    return [...new Set([...configuredGroups, ...mappedGroups])];
  }

  $: visibleAnalysisGroups = Array.from(new Set<string>(
    (data?.nodes ?? []).flatMap((node: any): string[] => extractGroups(node))
  )).sort();
  $: if (selectedGroup && !visibleAnalysisGroups.includes(selectedGroup)) selectedGroup = "";

  function resolveCommunityConstraintPairs(
    configuredPairs: unknown,
    candidateNodes: any[],
    indexByNodeId: Map<string, number>
  ): Array<[number, number]> {
    if (configuredPairs === undefined) return [];
    if (!Array.isArray(configuredPairs)) {
      throw new Error("Community constraints must contain pairs of nodes.");
    }
    return configuredPairs.map((pair, index) => {
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new Error(`Pair ${index + 1} of the community constraints must contain two nodes.`);
      }
      const resolveNode = (rawId: unknown) => {
        const requestedId = String(rawId ?? "");
        return candidateNodes.find((node) => String(node.sourceId ?? "") === requestedId) ??
          candidateNodes.find((node) => String(node.id) === requestedId) ??
          candidateNodes.find((node) => node.id === normalizeGraphId(requestedId));
      };
      const left = resolveNode(pair[0]);
      const right = resolveNode(pair[1]);
      const leftIndex = left ? indexByNodeId.get(left.id) : undefined;
      const rightIndex = right ? indexByNodeId.get(right.id) : undefined;
      if (!leftIndex || !rightIndex) {
        throw new Error(`Pair ${index + 1} of the community constraints contains a node that is absent from the projection or the selected group.`);
      }
      if (leftIndex === rightIndex) {
        throw new Error(`Pair ${index + 1} of the community constraints must refer to two distinct nodes.`);
      }
      return [leftIndex, rightIndex];
    });
  }

  function nodePassesGroupFilters(node: any) {
    if (!groupFiltersEnabled || selectedGroupsFilter.size === 0) return true;

    return extractGroups(node).some((g) =>
      selectedGroupsFilter.has(g)
    );
  }

  function nodePassesTimeline(node: any) {
    const timelineConfig = getNodeTimelineConfig(node);

    if (!timelineConfig) return true;

    const start = getTimelineValue(
      node,
      timelineConfig.startField,
      0
    );

    const end = getTimelineValue(
      node,
      timelineConfig.endField,
      9999
    );

    return start <= currentEnd && end >= currentStart;
  }

  function clearAnalysisResultsForProjectionChange() {
    onAnalysisSessionChange(null);
    lastCapturedAnalysisSession = null;
    lastAnalysisPanel = null;
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    solverError = "";
    lastGraph2DAnalysisKind = "";
    cliqueMembershipDiagnosis = null;
    cliqueMembershipDiagnosisTargetNodeId = null;
    cliqueMembershipDiagnosisRunning = false;
    cliqueMembershipDiagnosisError = "";
    provenanceScenarioAnalysisError = "";
    provenanceScenarioAnalysisProgress = "";
    provenanceScenarioComparison = null;
    provenanceScenarioSelectedGroup = "";
    provenanceScenarioConfidenceThreshold = null;
    provenanceScenarioTimelineWindow = "";
    provenanceScenarioViewFilters = { types: [], groups: [] };
    clearProvenanceKCoreScenarioComparison();
    clearProvenanceKPlexScenarioComparison();
    clearProvenanceComponentScenarioComparison();
    clearProvenanceDominatingSetScenarioComparison();
    maximumCliques = [];
    maximumCliqueMembershipCliques = [];
    allCliques = [];
    cliqueSupportingEdgesByKey = {};
    solverStats = {
      totalCliques: 0,
      maxSize: 0,
      histogram: new Map<number, number>(),
      timeMs: undefined,
      nodesCount: undefined,
      linksCount: undefined,
      periodLabel: undefined,
      cliqueMode: undefined,
      completionLabel: undefined,
      selectedGroup: ""
    };
    cliqueNodes = new Set();
    highlightedEdgeIds = new Set();
    focusedSignedTriadEdgeIds = null;
    focusedSignedTriadKey = "";
    clearStructuralTaskResult();
    integrityResults = [];
    integrityHasRun = false;
    integrityError = "";
    integrityTimeMs = undefined;
    integrityRepairError = "";
    integrityRepairOutcomeMessage = "";
    integrityRepairProposal = null;
    clearMotifAnalysis();
    clearContextualCliqueAnalysis();
    clearSignedTriadAnalysis();
  }

  function clearAnalysisResultsFromToolbar() {
    if (solverRunning || !analysisResultsAvailable) return;
    clearAnalysisResultsForProjectionChange();
    closeToolbarMenus();
    refreshLinkVisuals();
    refreshNodeVisuals();
    const focusTarget = window.matchMedia("(max-width: 900px)").matches
      ? document.querySelector<HTMLElement>('.toolbar input[aria-label="Search for a node by name or ID"]')
      : viewMenuElement?.querySelector("summary");
    focusTarget?.focus();
  }

  function getEdgeConfidenceRange() {
    return graphCapabilities.edgeConfidence?.range ?? DEFAULT_EDGE_CONFIDENCE_RANGE;
  }

  function getDefaultEdgeConfidenceThreshold() {
    return getEdgeConfidenceRange().min;
  }

  function getEdgeConfidenceStep() {
    const range = getEdgeConfidenceRange();
    const step = (range.max - range.min) / 100;
    return Number.isFinite(step) && step > 0 ? step : "any";
  }

  function setMinimumEdgeConfidence(rawValue: unknown, inputElement?: HTMLInputElement) {
    const restoreCurrentValue = () => {
      if (inputElement) inputElement.value = String(minimumEdgeConfidence);
    };
    if (solverRunning || graphCapabilities.edgeConfidence?.available !== true) {
      restoreCurrentValue();
      return;
    }

    const next = parseMinimumConfidenceThreshold(rawValue, getEdgeConfidenceRange());
    if (next === null) {
      restoreCurrentValue();
      return;
    }
    if (inputElement) inputElement.value = String(next);
    if (next === minimumEdgeConfidence) return;

    clearAnalysisResultsForProjectionChange();
    minimumEdgeConfidence = next;
    recomputeGraphData();
    refreshLinkVisuals();
  }

  function setProvenanceScenario(rawValue: unknown) {
    if (solverRunning) return;
    const next = typeof rawValue === "string" &&
      (rawValue === "" || provenanceScenarios.some((scenario: any) => scenario.id === rawValue))
      ? rawValue
      : "";
    if (next === selectedProvenanceScenarioId) return;

    clearAnalysisResultsForProjectionChange();
    selectedProvenanceScenarioId = next;
    recomputeGraphData();
    refreshLinkVisuals();
  }

  function getProvenanceProjectedData() {
    if (!originalData) return null;
    const selectedScenario = provenanceScenarios.find(
      (scenario: any) => scenario.id === selectedProvenanceScenarioId
    );
    const links: any[] = filterLinksByProvenanceScenario(
      originalData.links,
      selectedScenario
        ? {
          sources: selectedScenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        }
        : undefined
    );
    provenanceExcludedLinkCount = originalData.links.length - links.length;
    return { ...originalData, links };
  }

  function projectVisibleNodeIdsForLinks(links: any[]) {
    if (!originalData) return new Set<string>();

    const timelineConfig = GRAPH_CONFIG.timeline ?? {};
    const mode = easterEggMode ? "simple" : (timelineConfig.mode ?? "simple");
    const timelineQualifiedLinks = getTimelineQualifiedLinks(links);

    const visibleNodeIds = projectVisibleNodeIds({
      nodes: originalData.nodes,
      links: timelineQualifiedLinks,
      mode,
      currentStart,
      currentEnd,
      getNodeId: (node: any) => String(node.id),
      getLinkEndpoints: (link: any) => [getLinkEndId(link.source), getLinkEndId(link.target)],
      getTimelineInterval: (node: any) => {
        if (!isTemporalNode(node)) return null;
        const config = getNodeTimelineConfig(node);
        if (!config) return null;
        return {
          start: getTimelineValue(node, config.startField, 0),
          end: getTimelineValue(node, config.endField, 9999)
        };
      },
      isAlwaysVisible: (node: any) => isDeclaredNodeAlwaysVisible(RAW_CONFIG.nodeTypes, node?.type),
      passesTypeFilter: nodePassesTypeFilters,
      passesGroupFilter: nodePassesGroupFilters,
      passesTimeline: nodePassesTimeline
    });
    const hasDegreeFilter = filtersEnabled && (
      nodeDegreeFilters.excludeIsolated ||
      (graphDirection === "directed" && (
        nodeDegreeFilters.excludeWithoutIncoming || nodeDegreeFilters.excludeWithoutOutgoing
      ))
    );
    if (!hasDegreeFilter) return visibleNodeIds;

    const candidateNodes = originalData.nodes.filter((node: any) => visibleNodeIds.has(String(node.id)));
    const candidateNodeIds = new Set(candidateNodes.map((node: any) => String(node.id)));
    const candidateLinks = timelineQualifiedLinks.filter((link: any) =>
      candidateNodeIds.has(getLinkEndId(link.source)) && candidateNodeIds.has(getLinkEndId(link.target))
    );
    return filterNodeIdsByDegree(candidateNodes, candidateLinks, {
      direction: graphDirection,
      ...nodeDegreeFilters,
      getNodeId: (node: any) => String(node.id),
      getLinkEndpoints: (link: any) => [getLinkEndId(link.source), getLinkEndId(link.target)]
    });
  }

  function getScenarioViewFilterSnapshot() {
    return {
      types: [...selectedTypes].sort(),
      groups: [...selectedGroupsFilter].sort(),
      degreeFilters: { ...nodeDegreeFilters }
    };
  }

  function refreshRenderedGraphData() {
    const focusNodeIds = neighborhoodFocusNodeIds;
    const displayNodes = focusNodeIds === null
      ? data.nodes
      : data.nodes.filter((node: any) => focusNodeIds.has(String(node.id)));
    const recordLinks = focusNodeIds === null
      ? data.links
      : data.links.filter((link: any) => focusNodeIds.has(String(getLinkEndId(link.source))) &&
        focusNodeIds.has(String(getLinkEndId(link.target))));
    const displayLinks = aggregateParallelEdgesForDisplay
      ? prepareGraphDisplayLinks(recordLinks, {
        aggregateParallelEdges: true,
        defaultDirection: data.direction === "directed" ? "directed" : "undirected",
        getIdentity: (link: GraphDisplayLink) => getStructuralEdgeIdentity(link)
      })
      : recordLinks;
    graphDisplayLinkCurves = buildGraphDisplayLinkCurves(displayLinks);

    graphDisplayLinkCount = displayLinks.length;
    if (neighborhoodFocusInfo) {
      neighborhoodFocusInfo = {
        ...neighborhoodFocusInfo,
        nodeCount: displayNodes.length,
        recordCount: recordLinks.length,
        renderedLinkCount: displayLinks.length
      };
    }
    graph3D?.linkOpacity(getGraphLinkOpacity({
      configuredOpacity: GRAPH_CONFIG.graph.linkOpacity,
      nodeCount: displayNodes.length,
      linkCount: displayLinks.length,
      directed: data.direction === "directed",
      hasHighlightedLinks: highlightedEdgeIds.size > 0
    }));
    const motionSettings = getGraphMotionSettings(reducedMotionPreference, displayNodes.length);
    graph3D
      ?.warmupTicks(motionSettings.warmupTicks)
      .cooldownTicks(motionSettings.cooldownTicks)
      .cooldownTime(motionSettings.cooldownTime);
    graph3D
      ?.linkCurvature((link: GraphDisplayLink) => graphDisplayLinkCurves.get(link)?.curvature ?? 0)
      .linkCurveRotation((link: GraphDisplayLink) => graphDisplayLinkCurves.get(link)?.rotation ?? 0);
    if (pinnedNodePositions) {
      for (const node of displayNodes) {
        const position = pinnedNodePositions[String(node.id)];
        if (position) Object.assign(node, { fx: position.x, fy: position.y, fz: position.z });
      }
    }
    graph3D?.graphData({ ...data, nodes: displayNodes, links: displayLinks });
  }

  function recomputeGraphData() {
    if (!originalData) return;
    // The focus is derived from the current projection and is only a display filter.
    neighborhoodFocusNodeIds = null;
    neighborhoodFocusInfo = null;
    communityPairMembershipContext = null;
    structuralCommunityPairMembership = null;
    structuralCommunityPairMembershipError = "";
    structuralCommunityPairMembershipTimeMs = undefined;
    structuralCommunityTopologyCounterfactual = null;
    structuralCommunityTopologyCounterfactualError = "";
    structuralCommunityTopologyCounterfactualRunning = false;
    structuralCommunityTopologyCounterfactualTimeMs = undefined;

    const provenanceProjectedData = getProvenanceProjectedData();
    const sourceQualifiedLinks: any[] = provenanceProjectedData?.links ?? [];
    const timelineQualifiedLinks = getTimelineQualifiedLinks(sourceQualifiedLinks);

    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
      timelineQualifiedLinks,
      confidenceThreshold,
      confidenceRange
    );

    const visibleNodes = projectVisibleNodeIdsForLinks(confidenceQualifiedLinks);

    // =========================================================
    // 🔹 LINK FILTERING
    // =========================================================
    const linksInsideVisibleNodes = timelineQualifiedLinks.filter((l: any) => {
      const s = getLinkEndId(l.source);
      const t = getLinkEndId(l.target);
      return visibleNodes.has(s) && visibleNodes.has(t);
    });
    const filteredLinks = filterLinksByMinimumConfidence(linksInsideVisibleNodes, confidenceThreshold, confidenceRange);
    confidenceExcludedLinkCount = linksInsideVisibleNodes.length - filteredLinks.length;

    const filteredNodes = originalData.nodes.filter((n: any) =>
      visibleNodes.has(n.id)
    );

    data = {
      nodes: filteredNodes,
      links: filteredLinks,
      schemaVersion: originalData.schemaVersion,
      direction: originalData.direction,
      identity: originalData.identity,
      capabilities: originalData.capabilities
    };

    // =========================================================
    // 🔹 rebuild neighbor map
    // =========================================================
    buildNeighborMap();

    // =========================================================
    // 🔹 reset selection se non più valida
    // =========================================================
    if (selectedId && !visibleNodes.has(selectedId)) {
      selectedId = null;
      rootSelectedId = null;
      selectedNode = null;
      selectedDetails = null;
      highlightedNeighbors = new Set();
    }

    // =========================================================
    // 🔹 update graph
    // =========================================================
    refreshRenderedGraphData();
    refreshNodeVisuals();
  }

  function loadDataset() {
    clearGraph2DOverlay();
    const initialWindow = getConfiguredTimelineWindow();
    currentStart = initialWindow.start;
    currentEnd = initialWindow.end;
    minimumEdgeConfidence = 0;
    confidenceExcludedLinkCount = 0;
    selectedProvenanceScenarioId = "";
    provenanceExcludedLinkCount = 0;

    rootSelectedId = null;
    selectedId = null;
    selectedNode = null;
    selectedDetails = null;
    highlightedNeighbors = new Set();
    cliqueNodes = new Set();
    highlightedEdgeIds = new Set();
    focusedSignedTriadEdgeIds = null;
    focusedSignedTriadKey = "";
    clearHistory();

    let graph = graphData;

    if (forceEasterEgg) {
      console.info("Loading of the KliqueASP demo graph explicitly requested.");
      easterEggMode = true;
      graph = getKliqueAspEasterEggGraph();
    } else {
      easterEggMode = false;
    }

    const normalizedGraph = normalizeGraphData(graph, RAW_CONFIG);
    graphDiagnostics = normalizedGraph.diagnostics;
    graphDirection = normalizedGraph.direction;
    graphSchemaVersion = normalizedGraph.schemaVersion;
    graphCapabilities = normalizedGraph.capabilities;
    minimumEdgeConfidence = getDefaultEdgeConfidenceThreshold();
    structuralResults = [];
    structuralPathEdgeTypeSequence = [];
    structuralPathEdgeIdsByStep = [];
    structuralPathTemporalSemantics = "static";
    structuralPathStrictTemporalOrder = false;
    structuralPathCommonTimeValue = undefined;
    structuralPathStartTimeValuesByStep = [];
    structuralPathMinimality = undefined;
    structuralPathNoRouteCertificate = undefined;
    structuralTypedPathNoRouteCertificate = undefined;
    structuralCommunityPartitions = [];
    graph2DCommunityPartitionIndex = -1;
    graph2DCommunityIndex = -1;
    communityPairMembershipContext = null;
    structuralCommunityPairMembership = null;
    structuralCommunityPairMembershipError = "";
    structuralCommunityPairMembershipRunning = false;
    structuralCommunityPairMembershipTimeMs = undefined;
    structuralCommunityTopologyCounterfactual = null;
    structuralCommunityTopologyCounterfactualError = "";
    structuralCommunityTopologyCounterfactualRunning = false;
    structuralCommunityTopologyCounterfactualTimeMs = undefined;
    structuralCommunityConstraintDiagnoses = [];
    structuralCommunityConstraintDiagnosisError = "";
    structuralCommunityConstraintDiagnosesAllEnumerated = false;
    structuralError = "";
    structuralStats = null;
    selectedStructuralGroup = "";
    selectedStructuralTargetGroup = "";
    selectedPathStartId = "";
    selectedPathGoalId = "";
    integrityResults = [];
    integrityHasRun = false;
    integrityError = "";
    integrityTimeMs = undefined;
    integrityRepairError = "";
    integrityRepairOutcomeMessage = "";
    integrityRepairProposal = null;
    motifCountAbortController?.abort();
    motifMatches = [];
    motifHasRun = false;
    motifError = "";
    motifTimeMs = undefined;
    motifCount = undefined;
    motifCountHasRun = false;
    motifCountError = "";
    motifCountTimeMs = undefined;
    motifCountPartitionCount = undefined;
    motifCountProgress = undefined;
    motifCountNotice = "";
    motifCountAbortController = undefined;
    motifNearMatches = [];
    motifNearMatchHasRun = false;
    motifNearMatchError = "";
    motifNearMatchTimeMs = undefined;
    resetMotifCounterfactual();
    clearSignedTriadAnalysis();
    if (!normalizedGraph.valid) {
      console.error("[GRAPH] Data or mapping validation failed:", graphDiagnostics);
    }

    originalData = {
      nodes: normalizedGraph.nodes,
      links: normalizedGraph.links,
      schemaVersion: normalizedGraph.schemaVersion,
      direction: normalizedGraph.direction,
      identity: normalizedGraph.identity,
      capabilities: normalizedGraph.capabilities
    };
    restoreInitialHistoryForGraph();

    updateTimelineBoundsFromDataIfNeeded();
    buildSearchIndexFromNodes(originalData.nodes);
    computeDynamicFilters();
    fitOnEngineStop = fitGraphToViewEnabled;
    recomputeGraphData();

    graph3D?.cameraPosition(
      { x: 0, y: 0, z: getInitialGraphCameraDistance(originalData.nodes.length) },
      { x: 0, y: 0, z: 0 },
      graphTransitionDuration(800)
    );
    lastIncrementalGraphData = graphData;
    lastIncrementalDatasetComplete = datasetIsComplete;
    incrementalGraphDatasetInitialized = true;
  }

  function syncIncrementalGraphDataset() {
    lastIncrementalGraphData = graphData;
    lastIncrementalDatasetComplete = datasetIsComplete;
    const normalizedGraph = normalizeGraphData(graphData, RAW_CONFIG);
    graphDiagnostics = normalizedGraph.diagnostics;
    graphDirection = normalizedGraph.direction;
    graphSchemaVersion = normalizedGraph.schemaVersion;
    graphCapabilities = normalizedGraph.capabilities;
    originalData = {
      nodes: normalizedGraph.nodes,
      links: normalizedGraph.links,
      schemaVersion: normalizedGraph.schemaVersion,
      direction: normalizedGraph.direction,
      identity: normalizedGraph.identity,
      capabilities: normalizedGraph.capabilities
    };
    if (!normalizedGraph.valid) {
      console.error("[GRAPH] Incremental data validation failed:", graphDiagnostics);
    }
    // The bootstrap already contains every record in the active initial window.
    // Keep that exact visible projection stable until the archive is complete.
    if (datasetIsComplete) updateTimelineBoundsFromDataIfNeeded();
  }

  function activeAnalysisPanel(): AnalysisPanelKind | null {
    if (showSolverPanel) return "clique";
    if (showStructuralPanel) return "structural";
    if (showIntegrityPanel) return "integrity";
    if (showMotifPanel) return "motif";
    if (showProvenanceScenarioAnalysisPanel) return "provenance";
    return null;
  }

  function isolateModalBackground(root: HTMLElement) {
    const documentForRoot = root.ownerDocument;
    const previouslyInert = new Map<HTMLElement, boolean>();

    function updateBackgroundIsolation() {
      const hasNativeModal = documentForRoot.querySelector("dialog:modal") !== null;
      const modal = hasNativeModal
        ? null
        : root.querySelector<HTMLElement>('dialog[aria-modal="true"], [role="dialog"][aria-modal="true"]');
      const nextInert = new Set<HTMLElement>();

      if (modal) {
        let branch: HTMLElement | null = modal;
        while (branch && branch !== documentForRoot.body) {
          const parent: HTMLElement | null = branch.parentElement;
          if (!parent) break;
          for (const sibling of Array.from(parent.children)) {
            if (sibling instanceof HTMLElement && sibling !== branch) nextInert.add(sibling);
          }
          branch = parent;
        }
      }

      for (const [element, wasInert] of previouslyInert) {
        if (nextInert.has(element)) continue;
        element.inert = wasInert;
        previouslyInert.delete(element);
      }
      for (const element of nextInert) {
        if (!previouslyInert.has(element)) previouslyInert.set(element, element.inert);
        element.inert = true;
      }
    }

    const observer = new MutationObserver((records) => {
      if (records.some((record) => record.type === "attributes" || record.target === root)) {
        queueMicrotask(updateBackgroundIsolation);
      }
    });
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["aria-modal"],
      childList: true,
      subtree: true
    });
    updateBackgroundIsolation();

    return {
      destroy() {
        observer.disconnect();
        for (const [element, wasInert] of previouslyInert) element.inert = wasInert;
        previouslyInert.clear();
      }
    };
  }

  const analysisPanelRootSelector = [
    ".solver-panel",
    ".structural-panel",
    ".integrity-panel",
    ".motif-panel",
    ".scenario-comparison-panel"
  ].join(", ");

  const analysisPanelSelectorByKind: Record<AnalysisPanelKind, string> = {
    clique: ".solver-panel",
    structural: ".structural-panel",
    integrity: ".integrity-panel",
    motif: ".motif-panel",
    provenance: ".scenario-comparison-panel"
  };

  function captureAnalysisPanelFocusReturnTarget() {
    if (typeof document === "undefined") return;
    const activeElement = document.activeElement;
    if (
      activeElement instanceof HTMLElement &&
      activeElement !== document.body &&
      !activeElement.closest(analysisPanelRootSelector)
    ) {
      analysisPanelFocusReturnTarget = activeElement;
    }
  }

  function isVisibleAnalysisFocusTarget(element: HTMLElement | null): element is HTMLElement {
    if (!element?.isConnected || element.getClientRects().length === 0) {
      return false;
    }
    const closedDetails = element.closest("details:not([open])");
    if (closedDetails && element.parentElement !== closedDetails) return false;

    for (let current: HTMLElement | null = element; current; current = current.parentElement) {
      const style = getComputedStyle(current);
      if (
        current.hidden || current.inert || current.getAttribute("aria-hidden") === "true" ||
        style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0
      ) {
        return false;
      }
    }
    return true;
  }

  async function restoreAnalysisPanelFocus() {
    const target = analysisPanelFocusReturnTarget;
    analysisPanelFocusReturnTarget = null;
    await tick();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (isVisibleAnalysisFocusTarget(target)) {
      target.focus({ preventScroll: true });
      return;
    }

    const analysisSummary =
      document.querySelector<HTMLElement>('.toolbar summary[aria-labelledby="analysis-menu-label"]') ??
      analysisMenuElement?.querySelector<HTMLElement>("summary");
    if (isVisibleAnalysisFocusTarget(analysisSummary)) {
      analysisSummary.focus({ preventScroll: true });
      return;
    }

    const toolbarRecoveryTarget = [...document.querySelectorAll<HTMLElement>(
      ".app-root .toolbar summary, .app-root .toolbar input:not([disabled]), .app-root .toolbar button:not([disabled])"
    )].find((element) => isVisibleAnalysisFocusTarget(element));
    toolbarRecoveryTarget?.focus({ preventScroll: true });
  }

  function synchronizeAnalysisPanelFocus(panel: AnalysisPanelKind | null) {
    if (typeof document === "undefined") {
      analysisPanelForFocusTracking = panel;
      return;
    }
    if (panel === analysisPanelForFocusTracking) return;
    const previousPanel = analysisPanelForFocusTracking;
    analysisPanelForFocusTracking = panel;

    if (panel) {
      if (!previousPanel && !analysisPanelFocusReturnTarget) captureAnalysisPanelFocusReturnTarget();
      void tick().then(() => {
        if (activeAnalysisPanel() === panel) {
          document.querySelector<HTMLElement>(analysisPanelSelectorByKind[panel])?.focus({ preventScroll: true });
        }
      });
      return;
    }

    if (!previousPanel) return;
    if (suppressAnalysisPanelFocusRestore) {
      suppressAnalysisPanelFocusRestore = false;
      analysisPanelFocusReturnTarget = null;
      return;
    }
    void restoreAnalysisPanelFocus();
  }

  function isVisibleAnalysisTabStop(element: HTMLElement): boolean {
    if (!element.isConnected || element.getClientRects().length === 0 || element.closest("details:not([open])")) {
      return false;
    }
    for (let current: HTMLElement | null = element; current; current = current.parentElement) {
      const style = getComputedStyle(current);
      if (
        current.hidden || current.inert || current.getAttribute("aria-hidden") === "true" ||
        style.display === "none" || style.visibility === "hidden"
      ) {
        return false;
      }
    }
    return element.tabIndex >= 0;
  }

  function closeOpenToolbarMenuOnEscape(event: KeyboardEvent): boolean {
    if (
      event.key !== "Escape" ||
      event.defaultPrevented ||
      (event.target instanceof Element && event.target.closest("dialog[open]")) ||
      !toolbarElement
    ) {
      return false;
    }

    const focusedMenu = event.target instanceof Element
      ? event.target.closest<HTMLDetailsElement>("details[open]")
      : null;
    if (event.target instanceof Node && toolbarElement.contains(event.target) && !focusedMenu) {
      return false;
    }
    const openMenus = [...toolbarElement.querySelectorAll<HTMLDetailsElement>("details[open]")];
    const menu = focusedMenu && toolbarElement.contains(focusedMenu)
      ? focusedMenu
      : openMenus.at(-1);
    if (!menu) return false;

    event.preventDefault();
    menu.open = false;
    menu.querySelector<HTMLElement>(":scope > summary")?.focus({ preventScroll: true });
    return true;
  }

  function handleAnalysisPanelKeydown(event: KeyboardEvent) {
    if (closeOpenToolbarMenuOnEscape(event)) return;
    if (!compactAnalysisViewport) return;
    if (event.target instanceof Element && event.target.closest("dialog[open]")) return;

    const panel = activeAnalysisPanel();
    if (!panel) return;
    const panelElement = document.querySelector<HTMLElement>(analysisPanelSelectorByKind[panel]);
    if (!isVisibleAnalysisFocusTarget(panelElement)) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeAnalysisPanel(panel);
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = [...panelElement.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    )].filter(isVisibleAnalysisTabStop);
    if (focusable.length === 0) {
      event.preventDefault();
      panelElement.focus({ preventScroll: true });
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const activeElement = document.activeElement;
    if (!panelElement.contains(activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (activeElement === panelElement) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  $: synchronizeAnalysisPanelFocus(
    showSolverPanel
      ? "clique"
      : showStructuralPanel
        ? "structural"
        : showIntegrityPanel
          ? "integrity"
          : showMotifPanel
            ? "motif"
            : showProvenanceScenarioAnalysisPanel
              ? "provenance"
              : null
  );

  function captureAnalysisSessionState(): Record<string, unknown> {
    const panel = activeAnalysisPanel();
    const resultPanel = panel ?? lastAnalysisPanel;
    const state: Record<string, unknown> = {
      panel,
      resultPanel,
      lastGraph2DAnalysisKind,
      projection: {
        types: [...selectedTypes],
        groups: [...selectedGroupsFilter],
        degreeFilters: { ...nodeDegreeFilters },
        minimumEdgeConfidence,
        provenanceScenarioId: selectedProvenanceScenarioId,
        start: currentStart,
        end: currentEnd
      },
      focus: {
        selectedNodeId: selectedId,
        showNodeDetails: selectedNode !== null,
        nodeIds: [...cliqueNodes],
        edgeIds: [...highlightedEdgeIds]
      },
      clique: {
        maximumCliques,
        maximumCliqueMembershipCliques,
        allCliques,
        supportingEdgesByClique: cliqueSupportingEdgesByKey,
        stats: { ...solverStats, histogram: [...solverStats.histogram.entries()] },
        error: solverError,
        minSize: minCliqueSize,
        topPerSize,
        selectedGroup,
        membershipDiagnosis: cliqueMembershipDiagnosis,
        membershipDiagnosisTargetNodeId: cliqueMembershipDiagnosisTargetNodeId,
        membershipDiagnosisError: cliqueMembershipDiagnosisError
      },
      structural: {
        task: structuralTask,
        parameter: structuralParameter,
        kCoreMode: structuralKCoreMode,
        includeKCoreNumbers: structuralIncludeKCoreNumbers,
        enumerateAllOptima: structuralEnumerateAllOptima,
        enumerateAllMaximalKPlex: structuralEnumerateAllMaximalKPlex,
        group: selectedStructuralGroup,
        targetGroup: selectedStructuralTargetGroup,
        results: structuralResults,
        stats: structuralStats,
        error: structuralError,
        kCoreNumbers: structuralKCoreNumbers,
        kCoreProfileTimeMs: structuralKCoreProfileTimeMs,
        communityPartitions: structuralCommunityPartitions,
        communityPairMembership: structuralCommunityPairMembership,
        communityPairMembershipError: structuralCommunityPairMembershipError,
        communityPairMembershipTimeMs: structuralCommunityPairMembershipTimeMs,
        communityTopologyCounterfactual: structuralCommunityTopologyCounterfactual,
        communityTopologyCounterfactualError: structuralCommunityTopologyCounterfactualError,
        communityTopologyCounterfactualTimeMs: structuralCommunityTopologyCounterfactualTimeMs,
        communityConstraintDiagnoses: structuralCommunityConstraintDiagnoses,
        communityConstraintDiagnosisError: structuralCommunityConstraintDiagnosisError,
        communityConstraintDiagnosesAllEnumerated: structuralCommunityConstraintDiagnosesAllEnumerated,
        kPlexCounterfactuals: structuralKPlexCounterfactuals,
        kPlexCounterfactualWhyNot: structuralKPlexCounterfactualWhyNot,
        kPlexCounterfactualWhyNotMessage: structuralKPlexCounterfactualWhyNotMessage,
        kPlexCounterfactualHasRun: structuralKPlexCounterfactualHasRun,
        kPlexCounterfactualError: structuralKPlexCounterfactualError,
        kPlexCounterfactualTimeMs: structuralKPlexCounterfactualTimeMs,
        kPlexCounterfactualExcludedCandidateCount: structuralKPlexCounterfactualExcludedCandidateCount,
        kCoreCounterfactuals: structuralKCoreCounterfactuals,
        kCoreCounterfactualWhyNot: structuralKCoreCounterfactualWhyNot,
        kCoreCounterfactualWhyNotMessage: structuralKCoreCounterfactualWhyNotMessage,
        kCoreCounterfactualHasRun: structuralKCoreCounterfactualHasRun,
        kCoreCounterfactualError: structuralKCoreCounterfactualError,
        kCoreCounterfactualTimeMs: structuralKCoreCounterfactualTimeMs,
        kCoreCounterfactualExcludedCandidateCount: structuralKCoreCounterfactualExcludedCandidateCount,
        kCoreMembershipCounterfactuals: structuralKCoreMembershipCounterfactuals,
        kCoreMembershipCounterfactualWhyNot: structuralKCoreMembershipCounterfactualWhyNot,
        kCoreMembershipCounterfactualWhyNotMessage: structuralKCoreMembershipCounterfactualWhyNotMessage,
        kCoreMembershipCounterfactualHasRun: structuralKCoreMembershipCounterfactualHasRun,
        kCoreMembershipCounterfactualError: structuralKCoreMembershipCounterfactualError,
        kCoreMembershipCounterfactualTimeMs: structuralKCoreMembershipCounterfactualTimeMs,
        kCoreMembershipCounterfactualExcludedCandidateCount: structuralKCoreMembershipCounterfactualExcludedCandidateCount,
        kPlexMissingPairsBySetKey: structuralKPlexMissingPairsBySetKey,
        kPlexMaximalityBySetKey: structuralKPlexMaximalityBySetKey,
        kPlexMembershipDiagnosis: structuralKPlexMembershipDiagnosis,
        kPlexMembershipDiagnosisTargetNodeId: structuralKPlexMembershipDiagnosisTargetNodeId,
        kPlexMembershipDiagnosisError: structuralKPlexMembershipDiagnosisError,
        kPlexMembershipDiagnosisTimeMs: structuralKPlexMembershipDiagnosisTimeMs,
        kPlexMembershipCounterfactual: structuralKPlexMembershipCounterfactual,
        kPlexMembershipCounterfactualError: structuralKPlexMembershipCounterfactualError,
        kPlexMembershipCounterfactualTimeMs: structuralKPlexMembershipCounterfactualTimeMs,
        kPlexMembershipCounterfactualCandidateCount: structuralKPlexMembershipCounterfactualCandidateCount,
        kCoreSupportBySetKey: structuralKCoreSupportBySetKey,
        kCorePeelingBySetKey: structuralKCorePeelingBySetKey,
        explainKCoreExclusions: structuralExplainKCoreExclusions,
        explainCommunityContributions: structuralExplainCommunityContributions,
        explainCommunityInfeasibility: structuralExplainCommunityInfeasibility,
        explainPathMinimality: structuralExplainPathMinimality,
        explainTypedPathNoRoute: structuralExplainTypedPathNoRoute,
        dominatingSetSupportBySetKey: structuralDominatingSetSupportBySetKey,
        dominatingSetUncoverableTargetNodeIds: structuralDominatingSetUncoverableTargetNodeIds,
        separatorReachableBySetKey: structuralSeparatorReachableBySetKey,
        pathEdgeTypeSequence: structuralPathEdgeTypeSequence,
        pathEdgeIdsByStep: structuralPathEdgeIdsByStep,
        pathTemporalSemantics: structuralPathTemporalSemantics,
        pathStrictTemporalOrder: structuralPathStrictTemporalOrder,
        pathCommonTimeValue: structuralPathCommonTimeValue,
        pathStartTimeValuesByStep: structuralPathStartTimeValuesByStep,
        pathMinimality: structuralPathMinimality,
        pathNoRouteCertificate: structuralPathNoRouteCertificate,
        typedPathNoRouteCertificate: structuralTypedPathNoRouteCertificate,
        typedPathCounterfactuals: structuralTypedPathCounterfactuals,
        typedPathCounterfactualWhyNot: structuralTypedPathCounterfactualWhyNot,
        typedPathCounterfactualWhyNotError: structuralTypedPathCounterfactualWhyNotError,
        typedPathCounterfactualHasRun: structuralTypedPathCounterfactualHasRun,
        typedPathCounterfactualError: structuralTypedPathCounterfactualError,
        typedPathCounterfactualTimeMs: structuralTypedPathCounterfactualTimeMs,
        typedPathCounterfactualExcludedCandidateCount: structuralTypedPathCounterfactualExcludedCandidateCount,
        selectedPathStartId,
        selectedPathGoalId
      },
      integrity: {
        results: integrityResults,
        hasRun: integrityHasRun,
        timeMs: integrityTimeMs,
        error: integrityError,
        repairProposal: integrityRepairProposal,
        repairError: integrityRepairError,
        repairOutcomeMessage: integrityRepairOutcomeMessage
      },
      motif: {
        selectedTemplateIndex: selectedMotifTemplateIndex,
        selectedGroup: selectedMotifGroup,
        error: motifError,
        matches: motifMatches,
        hasRun: motifHasRun,
        timeMs: motifTimeMs,
        count: motifCount,
        countHasRun: motifCountHasRun,
        countError: motifCountError,
        countNotice: motifCountNotice,
        countTimeMs: motifCountTimeMs,
        countPartitionCount: motifCountPartitionCount,
        scenarioComparison: motifScenarioComparison,
        scenarioComparisonError: motifScenarioComparisonError,
        scenarioComparisonTimeMs: motifScenarioComparisonTimeMs,
        nearMatches: motifNearMatches,
        nearMatchHasRun: motifNearMatchHasRun,
        nearMatchError: motifNearMatchError,
        nearMatchTimeMs: motifNearMatchTimeMs,
        counterfactuals: motifCounterfactuals,
        counterfactualHasRun: motifCounterfactualHasRun,
        counterfactualError: motifCounterfactualError,
        counterfactualTimeMs: motifCounterfactualTimeMs,
        counterfactualExcludedCandidateCount: motifCounterfactualExcludedCandidateCount,
        signedTriadGroup: selectedSignedTriadGroup,
        signedTriadResults,
        signedTriadHasRun,
        signedTriadError,
        signedTriadTimeMs,
        signedTriadScenarioComparison,
        signedTriadScenarioComparisonError,
        signedTriadScenarioComparisonTimeMs,
        signedTriadFocusedKey: focusedSignedTriadKey,
        contextualCliqueGroup,
        contextualCliqueEnumerateAllOptima,
        contextualCliqueResults,
        contextualCliqueHasRun,
        contextualCliqueError,
        contextualCliqueTimeMs,
        lastGraph2DAnalysisKind
      },
      provenance: {
        cliqueComparison: provenanceScenarioComparison,
        cliqueComparisonError: provenanceScenarioAnalysisError,
        cliqueSelectedGroup: provenanceScenarioSelectedGroup,
        cliqueConfidenceThreshold: provenanceScenarioConfidenceThreshold,
        cliqueTimelineWindow: provenanceScenarioTimelineWindow,
        cliqueViewFilters: provenanceScenarioViewFilters,
        kCoreComparison: provenanceKCoreScenarioComparison,
        kCoreComparisonError: provenanceKCoreScenarioComparisonError,
        kCoreSelectedGroup: provenanceKCoreScenarioSelectedGroup,
        kCoreConfidenceThreshold: provenanceKCoreScenarioConfidenceThreshold,
        kCoreTimelineWindow: provenanceKCoreScenarioTimelineWindow,
        kCoreViewFilters: provenanceKCoreScenarioViewFilters,
        kPlexComparison: provenanceKPlexScenarioComparison,
        kPlexComparisonError: provenanceKPlexScenarioComparisonError,
        kPlexSelectedGroup: provenanceKPlexScenarioSelectedGroup,
        kPlexConfidenceThreshold: provenanceKPlexScenarioConfidenceThreshold,
        kPlexTimelineWindow: provenanceKPlexScenarioTimelineWindow,
        kPlexViewFilters: provenanceKPlexScenarioViewFilters,
        componentComparison: provenanceComponentScenarioComparison,
        componentComparisonError: provenanceComponentScenarioComparisonError,
        componentSelectedGroup: provenanceComponentScenarioSelectedGroup,
        componentTargetNodeId: provenanceComponentScenarioTargetNodeId,
        componentConfidenceThreshold: provenanceComponentScenarioConfidenceThreshold,
        componentTimelineWindow: provenanceComponentScenarioTimelineWindow,
        componentViewFilters: provenanceComponentScenarioViewFilters,
        dominatingSetComparison: provenanceDominatingSetScenarioComparison,
        dominatingSetComparisonError: provenanceDominatingSetScenarioComparisonError,
        dominatingSetCandidateGroup: provenanceDominatingSetScenarioCandidateGroup,
        dominatingSetTargetGroup: provenanceDominatingSetScenarioTargetGroup,
        dominatingSetConfidenceThreshold: provenanceDominatingSetScenarioConfidenceThreshold,
        dominatingSetTimelineWindow: provenanceDominatingSetScenarioTimelineWindow,
        dominatingSetViewFilters: provenanceDominatingSetScenarioViewFilters,
        dominatingSetWhyNot: provenanceDominatingSetScenarioWhyNot
      },
      graph2D: {
        nodeAnnotations: graph2DNodeAnnotations,
        edgeAnnotations: graph2DEdgeAnnotations,
        hypotheticalLinks: graph2DHypotheticalLinks,
        overlayResultLabel: graph2DOverlayResultLabel,
        overlayCompletionLabel: graph2DOverlayCompletionLabel,
        communityPartitionIndex: graph2DCommunityPartitionIndex,
        communityIndex: graph2DCommunityIndex
      }
    };
    if (resultPanel !== "clique") delete state.clique;
    if (resultPanel !== "structural") delete state.structural;
    if (resultPanel !== "integrity") delete state.integrity;
    if (resultPanel !== "motif") delete state.motif;
    if (!["provenance", "structural", "motif"].includes(String(resultPanel))) delete state.provenance;
    return JSON.parse(JSON.stringify(state));
  }

  function createAnalysisArchiveId(): string {
    const randomId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
    return `analysis-${Date.now().toString(36)}-${randomId}`;
  }

  function analysisArchiveLabel(state: Record<string, any>): string {
    const panel = state.resultPanel ?? state.panel;
    if (panel === "clique") {
      const group = state.clique?.selectedGroup;
      const taskLabel = getCliqueTaskLabel(state.clique?.stats?.cliqueMode);
      return typeof group === "string" && group ? `${taskLabel} · ${group}` : taskLabel;
    }
    if (panel === "structural") {
      const task = state.structural?.task;
      const taskLabels: Record<string, string> = {
        kPlex: "Maximum-cardinality s-plex",
        maximalKPlex: "Inclusion-maximal s-plexes",
        kCore: "k-core",
        components: "Connected components",
        weakComponents: "Weakly connected components",
        strongComponents: "Strongly connected components",
        path: "Constrained shortest path",
        typedPath: "Path with an edge-type sequence",
        dominatingSet: "Minimum dominating set",
        minimumNodeSeparator: "Minimum node separator",
        minimumCostNodeSeparator: "Minimum-cost node separator",
        minimumEdgeSeparator: "Minimum edge cut",
        minimumCostEdgeSeparator: "Minimum-cost edge cut",
        communities: "Communities by modularity"
      };
      const label = typeof task === "string" && task
        ? taskLabels[task] ?? task.replaceAll(/[-_]/g, " ")
        : "Structural analysis";
      const parameter = Number(state.structural?.parameter);
      const parameterLabel = Number.isFinite(parameter) && (task === "kPlex" || task === "maximalKPlex")
        ? ` · s=${parameter}`
        : Number.isFinite(parameter) && task === "kCore"
          ? ` · k=${parameter}`
          : "";
      return `${label}${parameterLabel}`;
    }
    if (panel === "integrity") return "Integrity check and repair";
    if (panel === "motif") {
      if (state.motif?.signedTriadHasRun) return "Signed triads";
      if (state.motif?.contextualCliqueHasRun) return "Contextual clique";
      const template = state.motif?.selectedTemplateIndex;
      return Number.isInteger(template) ? `Relational motif · configuration ${template + 1}` : "Relational motifs";
    }
    if (panel === "provenance") return "Maximum clique comparison";
    return "Graph analysis";
  }

  function analysisArchiveEntry(snapshot: WorkbenchAnalysisSessionSnapshot | null): WorkbenchAnalysisArchiveEntry | null {
    if (!snapshot || snapshot.graphKey !== sessionGraphKey || !snapshot.state || typeof snapshot.state !== "object") return null;
    const state = snapshot.state as Record<string, any>;
    if (!analysisStateHasResult(state)) return null;
    const savedAt = typeof state.analysisCreatedAt === "string" && Number.isFinite(Date.parse(state.analysisCreatedAt))
      ? state.analysisCreatedAt
      : new Date().toISOString();
    const id = typeof state.analysisId === "string" && state.analysisId ? state.analysisId : createAnalysisArchiveId();
    return {
      id,
      label: analysisArchiveLabel(state),
      savedAt,
      state: { ...state, analysisId: id, analysisCreatedAt: savedAt }
    };
  }

  function publishAnalysisArchive(entries: WorkbenchAnalysisArchiveEntry[]) {
    const seen = new Set<string>();
    const boundedEntries: WorkbenchAnalysisArchiveEntry[] = [];
    let usedChars = 0;
    for (const entry of entries) {
      if (seen.has(entry.id)) continue;
      seen.add(entry.id);
      if (boundedEntries.length >= MAX_WORKBENCH_ANALYSIS_ARCHIVE_ENTRIES) break;
      const entryChars = JSON.stringify(entry).length;
      if (usedChars + entryChars > MAX_WORKBENCH_ANALYSIS_ARCHIVE_CHARS) continue;
      boundedEntries.push(entry);
      usedChars += entryChars;
    }
    analysisArchiveEntries = boundedEntries;
    onAnalysisArchiveChange(analysisArchiveEntries.length > 0
      ? { version: 1, graphKey: sessionGraphKey, entries: analysisArchiveEntries }
      : null);
  }

  function persistCurrentAnalysisSession(selectionOnly = false, archivePrevious = false) {
    if (!originalData || !sessionGraphKey) return;
    try {
      lastAnalysisPanel = activeAnalysisPanel() ?? lastAnalysisPanel;
      if (selectionOnly && lastCapturedAnalysisSession?.graphKey === sessionGraphKey) {
        const previousState = lastCapturedAnalysisSession.state;
        const previousFocus = previousState.focus && typeof previousState.focus === "object" && !Array.isArray(previousState.focus)
          ? previousState.focus as Record<string, unknown>
          : {};
        lastCapturedAnalysisSession = {
          ...lastCapturedAnalysisSession,
          state: {
            ...previousState,
            focus: {
              ...previousFocus,
              selectedNodeId: selectedId,
              showNodeDetails: selectedNode !== null,
              nodeIds: [...cliqueNodes],
              edgeIds: [...highlightedEdgeIds]
            }
          }
        };
        onAnalysisSessionChange(lastCapturedAnalysisSession);
        return;
      }
      const previousEntry = archivePrevious ? analysisArchiveEntry(lastCapturedAnalysisSession) : null;
      if (previousEntry) {
        publishAnalysisArchive([
          previousEntry,
          ...analysisArchiveEntries.filter((entry) => entry.id !== previousEntry.id)
        ]);
      }
      const state = captureAnalysisSessionState();
      const hasResult = analysisStateHasResult(state);
      if (archivePrevious || (hasResult && !activeAnalysisId)) {
        activeAnalysisId = hasResult ? createAnalysisArchiveId() : null;
        activeAnalysisCreatedAt = hasResult ? new Date().toISOString() : null;
      } else if (!hasResult) {
        activeAnalysisId = null;
        activeAnalysisCreatedAt = null;
      }
      if (activeAnalysisId) state.analysisId = activeAnalysisId;
      if (activeAnalysisCreatedAt) state.analysisCreatedAt = activeAnalysisCreatedAt;
      const snapshot: WorkbenchAnalysisSessionSnapshot = {
        version: 1,
        graphKey: sessionGraphKey,
        state
      };
      lastCapturedAnalysisSession = snapshot;
      onAnalysisSessionChange(snapshot);
    } catch (error) {
      console.warn("[SESSION] The current analysis cannot be saved:", error);
    }
  }

  function restoreAnalysisSession(snapshot = initialAnalysisSession) {
    if (!snapshot || snapshot.graphKey !== sessionGraphKey || !originalData) return;
    lastCapturedAnalysisSession = snapshot;
    const state = snapshot.state as Record<string, any>;
    activeAnalysisId = typeof state.analysisId === "string" && state.analysisId ? state.analysisId : null;
    activeAnalysisCreatedAt = typeof state.analysisCreatedAt === "string" && Number.isFinite(Date.parse(state.analysisCreatedAt))
      ? state.analysisCreatedAt
      : null;
    const existingNodeIds = new Set<string>((originalData.nodes ?? []).map((node: any) => String(node.id)));
    const validNodeSet = (value: unknown): string[] | null => {
      if (!Array.isArray(value) || !value.every((id) => typeof id === "string" && existingNodeIds.has(id))) return null;
      return [...value];
    };
    const validNodeSets = (value: unknown): string[][] | null => {
      if (!Array.isArray(value)) return null;
      const sets = value.map(validNodeSet);
      return sets.every((set) => set !== null) ? sets as string[][] : null;
    };
    const isRecord = (value: unknown): value is Record<string, any> =>
      Boolean(value) && typeof value === "object" && !Array.isArray(value);
    const panel = ["clique", "structural", "integrity", "motif", "provenance"].includes(state.panel)
      ? state.panel
      : null;
    const resultPanel = ["clique", "structural", "integrity", "motif", "provenance"].includes(state.resultPanel)
      ? state.resultPanel
      : panel;
    lastGraph2DAnalysisKind = typeof state.lastGraph2DAnalysisKind === "string" ? state.lastGraph2DAnalysisKind : "";

    if (isRecord(state.projection)) {
      selectedTypes = new Set(Array.isArray(state.projection.types)
        ? state.projection.types.filter((type: unknown) => typeof type === "string" && availableTypes.includes(type))
        : []);
      selectedGroupsFilter = new Set(Array.isArray(state.projection.groups)
        ? state.projection.groups.filter((group: unknown) => typeof group === "string" && availableGroups.includes(group))
        : []);
      const degreeFilters = isRecord(state.projection.degreeFilters) ? state.projection.degreeFilters : {};
      nodeDegreeFilters = {
        excludeIsolated: degreeFilters.excludeIsolated === true,
        excludeWithoutIncoming: graphDirection === "directed" && degreeFilters.excludeWithoutIncoming === true,
        excludeWithoutOutgoing: graphDirection === "directed" && degreeFilters.excludeWithoutOutgoing === true
      };
      const confidenceRange = getEdgeConfidenceRange();
      const confidence = Number(state.projection.minimumEdgeConfidence);
      minimumEdgeConfidence = graphCapabilities.edgeConfidence?.available === true && Number.isFinite(confidence)
        ? Math.max(confidenceRange.min, Math.min(confidenceRange.max, confidence))
        : getDefaultEdgeConfidenceThreshold();
      const scenarioId = state.projection.provenanceScenarioId;
      selectedProvenanceScenarioId = typeof scenarioId === "string" &&
        provenanceScenarios.some((scenario: any) => scenario.id === scenarioId)
        ? scenarioId
        : "";
      const start = Number(state.projection.start);
      const end = Number(state.projection.end);
      if (timelineControlEnabled && Number.isFinite(start) && Number.isFinite(end) && start <= end) {
        currentStart = start;
        currentEnd = end;
      }
      recomputeGraphData();
    }

    if (isRecord(state.clique)) {
      const clique = state.clique;
      const savedMaximumCliques = validNodeSets(clique.maximumCliques);
      const membershipCliques = validNodeSets(clique.maximumCliqueMembershipCliques);
      const savedAllCliques = validNodeSets(clique.allCliques);
      if (savedMaximumCliques) {
        maximumCliques = savedMaximumCliques;
        maximumCliqueMembershipCliques = membershipCliques ?? savedMaximumCliques;
        allCliques = savedAllCliques ?? savedMaximumCliques;
      }
      if (isRecord(clique.supportingEdgesByClique)) cliqueSupportingEdgesByKey = clique.supportingEdgesByClique;
      if (isRecord(clique.stats)) {
        const histogram = Array.isArray(clique.stats.histogram)
          ? clique.stats.histogram.filter((entry: unknown) => Array.isArray(entry) && entry.length === 2 &&
            Number.isInteger(entry[0]) && entry[0] >= 0 && Number.isInteger(entry[1]) && entry[1] >= 0)
          : [];
        solverStats = {
          totalCliques: Number.isFinite(clique.stats.totalCliques) ? clique.stats.totalCliques : 0,
          maxSize: Number.isFinite(clique.stats.maxSize) ? clique.stats.maxSize : 0,
          histogram: new Map(histogram as Array<[number, number]>),
          timeMs: Number.isFinite(clique.stats.timeMs) ? clique.stats.timeMs : undefined,
          nodesCount: Number.isFinite(clique.stats.nodesCount) ? clique.stats.nodesCount : undefined,
          linksCount: Number.isFinite(clique.stats.linksCount) ? clique.stats.linksCount : undefined,
          periodLabel: typeof clique.stats.periodLabel === "string" ? clique.stats.periodLabel : undefined,
          cliqueMode: typeof clique.stats.cliqueMode === "string" ? clique.stats.cliqueMode : undefined,
          completionLabel: typeof clique.stats.completionLabel === "string" ? clique.stats.completionLabel : undefined,
          selectedGroup: typeof clique.stats.selectedGroup === "string" ? clique.stats.selectedGroup : ""
        };
      }
      solverError = typeof clique.error === "string" ? clique.error : "";
      minCliqueSize = Number.isInteger(clique.minSize) ? Math.max(3, clique.minSize) : minCliqueSize;
      topPerSize = Number.isInteger(clique.topPerSize) ? clique.topPerSize : topPerSize;
      selectedGroup = typeof clique.selectedGroup === "string" && availableGroups.includes(clique.selectedGroup) ? clique.selectedGroup : "";
      if (isRecord(clique.membershipDiagnosis)) cliqueMembershipDiagnosis = clique.membershipDiagnosis as any;
      cliqueMembershipDiagnosisTargetNodeId = typeof clique.membershipDiagnosisTargetNodeId === "string" && existingNodeIds.has(clique.membershipDiagnosisTargetNodeId)
        ? clique.membershipDiagnosisTargetNodeId
        : null;
      cliqueMembershipDiagnosisError = typeof clique.membershipDiagnosisError === "string" ? clique.membershipDiagnosisError : "";
    }

    if (isRecord(state.structural)) {
      const structural = state.structural;
      const tasks: StructuralTask[] = ["kPlex", "maximalKPlex", "kCore", "components", "weakComponents", "strongComponents", "path", "typedPath", "dominatingSet", "minimumNodeSeparator", "minimumCostNodeSeparator", "minimumEdgeSeparator", "minimumCostEdgeSeparator", "communities"];
      if (tasks.includes(structural.task)) structuralTask = structural.task;
      if (Number.isInteger(structural.parameter)) structuralParameter = structural.parameter;
      if (["", "in", "out", "mutual"].includes(structural.kCoreMode)) structuralKCoreMode = structural.kCoreMode;
      structuralIncludeKCoreNumbers = structural.includeKCoreNumbers === true;
      structuralEnumerateAllOptima = structural.enumerateAllOptima === true;
      structuralEnumerateAllMaximalKPlex = structural.enumerateAllMaximalKPlex === true;
      selectedStructuralGroup = typeof structural.group === "string" && availableGroups.includes(structural.group) ? structural.group : "";
      selectedStructuralTargetGroup = typeof structural.targetGroup === "string" && availableGroups.includes(structural.targetGroup) ? structural.targetGroup : "";
      structuralResults = validNodeSets(structural.results) ?? [];
      if (isRecord(structural.stats) && tasks.includes(structural.stats.task)) {
        const restoredStats = { ...structural.stats };
        if (restoredStats.task === "kPlex" && structuralResults.length > 0) {
          restoredStats.completionLabel = buildGraph2DOptimizationCompletionLabel({
            optimizationProven: true,
            hasSolution: true,
            enumerateAllOptima: structural.enumerateAllOptima === true,
            allOptimaEnumerationComplete: structural.enumerateAllOptima === true
          });
        } else if (restoredStats.task === "kCore") {
          restoredStats.completionLabel = buildGraph2DStructuralCompletionLabel({
            task: "kCore",
            resultStatus: "OPTIMUM FOUND",
            completeModelEnumeration: false,
            hasSolution: true,
            enumerateAllOptima: false
          });
        } else if (restoredStats.task === "components" || restoredStats.task === "weakComponents" ||
          restoredStats.task === "strongComponents") {
          restoredStats.completionLabel = buildGraph2DStructuralCompletionLabel({
            task: restoredStats.task as StructuralTask,
            resultStatus: "SATISFIABLE",
            completeModelEnumeration: true,
            hasSolution: true,
            enumerateAllOptima: false
          });
        } else if (structuralResults.length > 0 &&
          (restoredStats.task === "maximalKPlex" || restoredStats.task === "path" || restoredStats.task === "typedPath")) {
          restoredStats.completionLabel = buildGraph2DStructuralCompletionLabel({
            task: restoredStats.task as StructuralTask,
            resultStatus: "SATISFIABLE",
            completeModelEnumeration: structural.enumerateAllMaximalKPlex === true,
            hasSolution: true,
            enumerateAllOptima: structural.enumerateAllOptima === true,
            enumerateAllMaximalKPlex: structural.enumerateAllMaximalKPlex === true
          });
        }
        structuralStats = restoredStats as any;
      }
      structuralError = typeof structural.error === "string" ? structural.error : "";
      structuralKCoreNumbers = isRecord(structural.kCoreNumbers) ? structural.kCoreNumbers : null;
      structuralKCoreProfileTimeMs = Number.isFinite(structural.kCoreProfileTimeMs) ? structural.kCoreProfileTimeMs : undefined;
      structuralCommunityPartitions = Array.isArray(structural.communityPartitions) ? structural.communityPartitions : [];
      structuralCommunityPairMembership = isRecord(structural.communityPairMembership) ? structural.communityPairMembership as any : null;
      structuralCommunityPairMembershipError = typeof structural.communityPairMembershipError === "string" ? structural.communityPairMembershipError : "";
      structuralCommunityPairMembershipTimeMs = Number.isFinite(structural.communityPairMembershipTimeMs) ? structural.communityPairMembershipTimeMs : undefined;
      structuralCommunityTopologyCounterfactual = isRecord(structural.communityTopologyCounterfactual) ? structural.communityTopologyCounterfactual as any : null;
      structuralCommunityTopologyCounterfactualError = typeof structural.communityTopologyCounterfactualError === "string" ? structural.communityTopologyCounterfactualError : "";
      structuralCommunityTopologyCounterfactualTimeMs = Number.isFinite(structural.communityTopologyCounterfactualTimeMs) ? structural.communityTopologyCounterfactualTimeMs : undefined;
      structuralCommunityConstraintDiagnoses = Array.isArray(structural.communityConstraintDiagnoses) ? structural.communityConstraintDiagnoses : [];
      structuralCommunityConstraintDiagnosisError = typeof structural.communityConstraintDiagnosisError === "string" ? structural.communityConstraintDiagnosisError : "";
      structuralCommunityConstraintDiagnosesAllEnumerated = structural.communityConstraintDiagnosesAllEnumerated === true;
      structuralKPlexCounterfactuals = Array.isArray(structural.kPlexCounterfactuals) ? structural.kPlexCounterfactuals : [];
      structuralKPlexCounterfactualWhyNot = isRecord(structural.kPlexCounterfactualWhyNot) ? structural.kPlexCounterfactualWhyNot as any : null;
      structuralKPlexCounterfactualWhyNotMessage = typeof structural.kPlexCounterfactualWhyNotMessage === "string" ? structural.kPlexCounterfactualWhyNotMessage : "";
      structuralKPlexCounterfactualHasRun = structural.kPlexCounterfactualHasRun === true;
      structuralKPlexCounterfactualError = typeof structural.kPlexCounterfactualError === "string" ? structural.kPlexCounterfactualError : "";
      structuralKPlexCounterfactualTimeMs = Number.isFinite(structural.kPlexCounterfactualTimeMs) ? structural.kPlexCounterfactualTimeMs : undefined;
      structuralKPlexCounterfactualExcludedCandidateCount = Number.isInteger(structural.kPlexCounterfactualExcludedCandidateCount) ? structural.kPlexCounterfactualExcludedCandidateCount : 0;
      structuralKCoreCounterfactuals = Array.isArray(structural.kCoreCounterfactuals) ? structural.kCoreCounterfactuals : [];
      structuralKCoreCounterfactualWhyNot = isRecord(structural.kCoreCounterfactualWhyNot) ? structural.kCoreCounterfactualWhyNot as any : null;
      structuralKCoreCounterfactualWhyNotMessage = typeof structural.kCoreCounterfactualWhyNotMessage === "string" ? structural.kCoreCounterfactualWhyNotMessage : "";
      structuralKCoreCounterfactualHasRun = structural.kCoreCounterfactualHasRun === true;
      structuralKCoreCounterfactualError = typeof structural.kCoreCounterfactualError === "string" ? structural.kCoreCounterfactualError : "";
      structuralKCoreCounterfactualTimeMs = Number.isFinite(structural.kCoreCounterfactualTimeMs) ? structural.kCoreCounterfactualTimeMs : undefined;
      structuralKCoreCounterfactualExcludedCandidateCount = Number.isInteger(structural.kCoreCounterfactualExcludedCandidateCount) ? structural.kCoreCounterfactualExcludedCandidateCount : 0;
      structuralKCoreMembershipCounterfactuals = Array.isArray(structural.kCoreMembershipCounterfactuals) ? structural.kCoreMembershipCounterfactuals : [];
      structuralKCoreMembershipCounterfactualWhyNot = isRecord(structural.kCoreMembershipCounterfactualWhyNot) ? structural.kCoreMembershipCounterfactualWhyNot as any : null;
      structuralKCoreMembershipCounterfactualWhyNotMessage = typeof structural.kCoreMembershipCounterfactualWhyNotMessage === "string" ? structural.kCoreMembershipCounterfactualWhyNotMessage : "";
      structuralKCoreMembershipCounterfactualHasRun = structural.kCoreMembershipCounterfactualHasRun === true;
      structuralKCoreMembershipCounterfactualError = typeof structural.kCoreMembershipCounterfactualError === "string" ? structural.kCoreMembershipCounterfactualError : "";
      structuralKCoreMembershipCounterfactualTimeMs = Number.isFinite(structural.kCoreMembershipCounterfactualTimeMs) ? structural.kCoreMembershipCounterfactualTimeMs : undefined;
      structuralKCoreMembershipCounterfactualExcludedCandidateCount = Number.isInteger(structural.kCoreMembershipCounterfactualExcludedCandidateCount) ? structural.kCoreMembershipCounterfactualExcludedCandidateCount : 0;
      structuralKPlexMissingPairsBySetKey = isRecord(structural.kPlexMissingPairsBySetKey) ? structural.kPlexMissingPairsBySetKey : {};
      structuralKPlexMaximalityBySetKey = isRecord(structural.kPlexMaximalityBySetKey) ? structural.kPlexMaximalityBySetKey : {};
      structuralKPlexMembershipDiagnosis = isRecord(structural.kPlexMembershipDiagnosis) ? structural.kPlexMembershipDiagnosis as any : null;
      structuralKPlexMembershipDiagnosisTargetNodeId = typeof structural.kPlexMembershipDiagnosisTargetNodeId === "string" && existingNodeIds.has(structural.kPlexMembershipDiagnosisTargetNodeId) ? structural.kPlexMembershipDiagnosisTargetNodeId : "";
      structuralKPlexMembershipDiagnosisError = typeof structural.kPlexMembershipDiagnosisError === "string" ? structural.kPlexMembershipDiagnosisError : "";
      structuralKPlexMembershipDiagnosisTimeMs = Number.isFinite(structural.kPlexMembershipDiagnosisTimeMs) ? structural.kPlexMembershipDiagnosisTimeMs : undefined;
      structuralKPlexMembershipCounterfactual = isRecord(structural.kPlexMembershipCounterfactual) ? structural.kPlexMembershipCounterfactual as any : null;
      structuralKPlexMembershipCounterfactualError = typeof structural.kPlexMembershipCounterfactualError === "string" ? structural.kPlexMembershipCounterfactualError : "";
      structuralKPlexMembershipCounterfactualTimeMs = Number.isFinite(structural.kPlexMembershipCounterfactualTimeMs) ? structural.kPlexMembershipCounterfactualTimeMs : undefined;
      structuralKPlexMembershipCounterfactualCandidateCount = Number.isInteger(structural.kPlexMembershipCounterfactualCandidateCount) ? structural.kPlexMembershipCounterfactualCandidateCount : 0;
      structuralKCoreSupportBySetKey = isRecord(structural.kCoreSupportBySetKey) ? structural.kCoreSupportBySetKey : {};
      structuralKCorePeelingBySetKey = isRecord(structural.kCorePeelingBySetKey) ? structural.kCorePeelingBySetKey : {};
      structuralExplainKCoreExclusions = structural.explainKCoreExclusions === true;
      structuralExplainCommunityContributions = structural.explainCommunityContributions === true;
      structuralExplainCommunityInfeasibility = structural.explainCommunityInfeasibility === true;
      structuralExplainPathMinimality = structural.explainPathMinimality === true;
      structuralExplainTypedPathNoRoute = structural.explainTypedPathNoRoute === true;
      structuralDominatingSetSupportBySetKey = isRecord(structural.dominatingSetSupportBySetKey) ? structural.dominatingSetSupportBySetKey : {};
      structuralDominatingSetUncoverableTargetNodeIds = validNodeSet(structural.dominatingSetUncoverableTargetNodeIds) ?? [];
      structuralSeparatorReachableBySetKey = isRecord(structural.separatorReachableBySetKey) ? structural.separatorReachableBySetKey : {};
      structuralPathEdgeTypeSequence = Array.isArray(structural.pathEdgeTypeSequence) ? structural.pathEdgeTypeSequence.filter((value: unknown) => typeof value === "string") : [];
      structuralPathEdgeIdsByStep = Array.isArray(structural.pathEdgeIdsByStep) ? structural.pathEdgeIdsByStep : [];
      structuralPathTemporalSemantics = ["static", "commonTime", "orderedByStart"].includes(structural.pathTemporalSemantics) ? structural.pathTemporalSemantics : "static";
      structuralPathStrictTemporalOrder = structural.pathStrictTemporalOrder === true;
      structuralPathCommonTimeValue = Number.isFinite(structural.pathCommonTimeValue) ? structural.pathCommonTimeValue : undefined;
      structuralPathStartTimeValuesByStep = Array.isArray(structural.pathStartTimeValuesByStep) ? structural.pathStartTimeValuesByStep : [];
      structuralPathMinimality = isRecord(structural.pathMinimality) ? structural.pathMinimality as any : undefined;
      structuralPathNoRouteCertificate = isRecord(structural.pathNoRouteCertificate) ? structural.pathNoRouteCertificate as any : undefined;
      structuralTypedPathNoRouteCertificate = isRecord(structural.typedPathNoRouteCertificate) ? structural.typedPathNoRouteCertificate as any : undefined;
      structuralTypedPathCounterfactuals = Array.isArray(structural.typedPathCounterfactuals) ? structural.typedPathCounterfactuals : [];
      structuralTypedPathCounterfactualWhyNot = isRecord(structural.typedPathCounterfactualWhyNot) ? structural.typedPathCounterfactualWhyNot as any : undefined;
      structuralTypedPathCounterfactualWhyNotError = typeof structural.typedPathCounterfactualWhyNotError === "string" ? structural.typedPathCounterfactualWhyNotError : "";
      structuralTypedPathCounterfactualHasRun = structural.typedPathCounterfactualHasRun === true;
      structuralTypedPathCounterfactualError = typeof structural.typedPathCounterfactualError === "string" ? structural.typedPathCounterfactualError : "";
      structuralTypedPathCounterfactualTimeMs = Number.isFinite(structural.typedPathCounterfactualTimeMs) ? structural.typedPathCounterfactualTimeMs : undefined;
      structuralTypedPathCounterfactualExcludedCandidateCount = Number.isInteger(structural.typedPathCounterfactualExcludedCandidateCount) ? structural.typedPathCounterfactualExcludedCandidateCount : 0;
      selectedPathStartId = typeof structural.selectedPathStartId === "string" && existingNodeIds.has(structural.selectedPathStartId) ? structural.selectedPathStartId : "";
      selectedPathGoalId = typeof structural.selectedPathGoalId === "string" && existingNodeIds.has(structural.selectedPathGoalId) ? structural.selectedPathGoalId : "";
    }

    if (isRecord(state.integrity)) {
      integrityResults = Array.isArray(state.integrity.results) ? state.integrity.results : [];
      integrityHasRun = state.integrity.hasRun === true;
      integrityTimeMs = Number.isFinite(state.integrity.timeMs) ? state.integrity.timeMs : undefined;
      integrityError = typeof state.integrity.error === "string" ? state.integrity.error : "";
      integrityRepairProposal = isRecord(state.integrity.repairProposal) ? state.integrity.repairProposal as any : null;
      integrityRepairError = typeof state.integrity.repairError === "string" ? state.integrity.repairError : "";
      integrityRepairOutcomeMessage = typeof state.integrity.repairOutcomeMessage === "string"
        ? state.integrity.repairOutcomeMessage
        : "";
    }

    if (isRecord(state.motif)) {
      const motif = state.motif;
      selectedMotifTemplateIndex = typeof motif.selectedTemplateIndex === "string" && motifTemplates[Number(motif.selectedTemplateIndex)] ? motif.selectedTemplateIndex : "0";
      selectedMotifGroup = typeof motif.selectedGroup === "string" && availableGroups.includes(motif.selectedGroup) ? motif.selectedGroup : "";
      motifError = typeof motif.error === "string" ? motif.error : "";
      motifMatches = Array.isArray(motif.matches) ? motif.matches : [];
      motifHasRun = motif.hasRun === true;
      motifTimeMs = Number.isFinite(motif.timeMs) ? motif.timeMs : undefined;
      motifCount = typeof motif.count === "string" ? motif.count : undefined;
      motifCountHasRun = motif.countHasRun === true;
      motifCountError = typeof motif.countError === "string" ? motif.countError : "";
      motifCountNotice = typeof motif.countNotice === "string" ? motif.countNotice : "";
      motifCountTimeMs = Number.isFinite(motif.countTimeMs) ? motif.countTimeMs : undefined;
      motifCountPartitionCount = Number.isInteger(motif.countPartitionCount) ? motif.countPartitionCount : undefined;
      motifScenarioComparison = isRecord(motif.scenarioComparison) ? motif.scenarioComparison as any : null;
      motifScenarioComparisonError = typeof motif.scenarioComparisonError === "string" ? motif.scenarioComparisonError : "";
      motifScenarioComparisonTimeMs = Number.isFinite(motif.scenarioComparisonTimeMs) ? motif.scenarioComparisonTimeMs : undefined;
      motifNearMatches = Array.isArray(motif.nearMatches) ? motif.nearMatches : [];
      motifNearMatchHasRun = motif.nearMatchHasRun === true;
      motifNearMatchError = typeof motif.nearMatchError === "string" ? motif.nearMatchError : "";
      motifNearMatchTimeMs = Number.isFinite(motif.nearMatchTimeMs) ? motif.nearMatchTimeMs : undefined;
      motifCounterfactuals = Array.isArray(motif.counterfactuals) ? motif.counterfactuals : [];
      motifCounterfactualHasRun = motif.counterfactualHasRun === true;
      motifCounterfactualError = typeof motif.counterfactualError === "string" ? motif.counterfactualError : "";
      motifCounterfactualTimeMs = Number.isFinite(motif.counterfactualTimeMs) ? motif.counterfactualTimeMs : undefined;
      motifCounterfactualExcludedCandidateCount = Number.isInteger(motif.counterfactualExcludedCandidateCount) ? motif.counterfactualExcludedCandidateCount : 0;
      selectedSignedTriadGroup = typeof motif.signedTriadGroup === "string" && availableGroups.includes(motif.signedTriadGroup) ? motif.signedTriadGroup : "";
      signedTriadResults = Array.isArray(motif.signedTriadResults) ? motif.signedTriadResults : [];
      signedTriadHasRun = motif.signedTriadHasRun === true;
      signedTriadError = typeof motif.signedTriadError === "string" ? motif.signedTriadError : "";
      signedTriadTimeMs = Number.isFinite(motif.signedTriadTimeMs) ? motif.signedTriadTimeMs : undefined;
      signedTriadScenarioComparison = isRecord(motif.signedTriadScenarioComparison) ? motif.signedTriadScenarioComparison as any : null;
      signedTriadScenarioComparisonError = typeof motif.signedTriadScenarioComparisonError === "string" ? motif.signedTriadScenarioComparisonError : "";
      signedTriadScenarioComparisonTimeMs = Number.isFinite(motif.signedTriadScenarioComparisonTimeMs) ? motif.signedTriadScenarioComparisonTimeMs : undefined;
      focusedSignedTriadKey = typeof motif.signedTriadFocusedKey === "string" ? motif.signedTriadFocusedKey : "";
      contextualCliqueGroup = typeof motif.contextualCliqueGroup === "string" && availableGroups.includes(motif.contextualCliqueGroup) ? motif.contextualCliqueGroup : "";
      contextualCliqueEnumerateAllOptima = motif.contextualCliqueEnumerateAllOptima === true;
      contextualCliqueResults = Array.isArray(motif.contextualCliqueResults) ? motif.contextualCliqueResults : [];
      contextualCliqueHasRun = motif.contextualCliqueHasRun === true;
      contextualCliqueError = typeof motif.contextualCliqueError === "string" ? motif.contextualCliqueError : "";
      contextualCliqueTimeMs = Number.isFinite(motif.contextualCliqueTimeMs) ? motif.contextualCliqueTimeMs : undefined;
      lastGraph2DAnalysisKind = typeof motif.lastGraph2DAnalysisKind === "string" ? motif.lastGraph2DAnalysisKind : "";
    }

    if (isRecord(state.provenance)) {
      const provenance = state.provenance;
      provenanceScenarioComparison = isRecord(provenance.cliqueComparison) ? provenance.cliqueComparison as any : null;
      provenanceScenarioAnalysisError = typeof provenance.cliqueComparisonError === "string" ? provenance.cliqueComparisonError : "";
      provenanceScenarioSelectedGroup = typeof provenance.cliqueSelectedGroup === "string" ? provenance.cliqueSelectedGroup : "";
      provenanceScenarioConfidenceThreshold = Number.isFinite(provenance.cliqueConfidenceThreshold) ? provenance.cliqueConfidenceThreshold : null;
      provenanceScenarioTimelineWindow = typeof provenance.cliqueTimelineWindow === "string" ? provenance.cliqueTimelineWindow : "";
      provenanceScenarioViewFilters = (isRecord(provenance.cliqueViewFilters) ? provenance.cliqueViewFilters : { types: [], groups: [] }) as any;
      provenanceKCoreScenarioComparison = isRecord(provenance.kCoreComparison) ? provenance.kCoreComparison as any : null;
      provenanceKCoreScenarioComparisonError = typeof provenance.kCoreComparisonError === "string" ? provenance.kCoreComparisonError : "";
      provenanceKCoreScenarioSelectedGroup = typeof provenance.kCoreSelectedGroup === "string" ? provenance.kCoreSelectedGroup : "";
      provenanceKCoreScenarioConfidenceThreshold = Number.isFinite(provenance.kCoreConfidenceThreshold) ? provenance.kCoreConfidenceThreshold : null;
      provenanceKCoreScenarioTimelineWindow = typeof provenance.kCoreTimelineWindow === "string" ? provenance.kCoreTimelineWindow : "";
      provenanceKCoreScenarioViewFilters = (isRecord(provenance.kCoreViewFilters) ? provenance.kCoreViewFilters : { types: [], groups: [] }) as any;
      provenanceKPlexScenarioComparison = isRecord(provenance.kPlexComparison) ? provenance.kPlexComparison as any : null;
      provenanceKPlexScenarioComparisonError = typeof provenance.kPlexComparisonError === "string" ? provenance.kPlexComparisonError : "";
      provenanceKPlexScenarioSelectedGroup = typeof provenance.kPlexSelectedGroup === "string" ? provenance.kPlexSelectedGroup : "";
      provenanceKPlexScenarioConfidenceThreshold = Number.isFinite(provenance.kPlexConfidenceThreshold) ? provenance.kPlexConfidenceThreshold : null;
      provenanceKPlexScenarioTimelineWindow = typeof provenance.kPlexTimelineWindow === "string" ? provenance.kPlexTimelineWindow : "";
      provenanceKPlexScenarioViewFilters = (isRecord(provenance.kPlexViewFilters) ? provenance.kPlexViewFilters : { types: [], groups: [] }) as any;
      provenanceComponentScenarioComparison = isRecord(provenance.componentComparison) ? provenance.componentComparison as any : null;
      provenanceComponentScenarioComparisonError = typeof provenance.componentComparisonError === "string" ? provenance.componentComparisonError : "";
      provenanceComponentScenarioSelectedGroup = typeof provenance.componentSelectedGroup === "string" ? provenance.componentSelectedGroup : "";
      provenanceComponentScenarioTargetNodeId = typeof provenance.componentTargetNodeId === "string" && existingNodeIds.has(provenance.componentTargetNodeId) ? provenance.componentTargetNodeId : "";
      provenanceComponentScenarioConfidenceThreshold = Number.isFinite(provenance.componentConfidenceThreshold) ? provenance.componentConfidenceThreshold : null;
      provenanceComponentScenarioTimelineWindow = typeof provenance.componentTimelineWindow === "string" ? provenance.componentTimelineWindow : "";
      provenanceComponentScenarioViewFilters = (isRecord(provenance.componentViewFilters) ? provenance.componentViewFilters : { types: [], groups: [] }) as any;
      provenanceDominatingSetScenarioComparison = isRecord(provenance.dominatingSetComparison) ? provenance.dominatingSetComparison as any : null;
      provenanceDominatingSetScenarioComparisonError = typeof provenance.dominatingSetComparisonError === "string" ? provenance.dominatingSetComparisonError : "";
      provenanceDominatingSetScenarioCandidateGroup = typeof provenance.dominatingSetCandidateGroup === "string" ? provenance.dominatingSetCandidateGroup : "";
      provenanceDominatingSetScenarioTargetGroup = typeof provenance.dominatingSetTargetGroup === "string" ? provenance.dominatingSetTargetGroup : "";
      provenanceDominatingSetScenarioConfidenceThreshold = Number.isFinite(provenance.dominatingSetConfidenceThreshold) ? provenance.dominatingSetConfidenceThreshold : null;
      provenanceDominatingSetScenarioTimelineWindow = typeof provenance.dominatingSetTimelineWindow === "string" ? provenance.dominatingSetTimelineWindow : "";
      provenanceDominatingSetScenarioViewFilters = (isRecord(provenance.dominatingSetViewFilters) ? provenance.dominatingSetViewFilters : { types: [], groups: [] }) as any;
      provenanceDominatingSetScenarioWhyNot = isRecord(provenance.dominatingSetWhyNot) ? provenance.dominatingSetWhyNot as any : null;
    }

    if (isRecord(state.graph2D)) {
      graph2DNodeAnnotations = isRecord(state.graph2D.nodeAnnotations) ? state.graph2D.nodeAnnotations : {};
      graph2DEdgeAnnotations = isRecord(state.graph2D.edgeAnnotations) ? state.graph2D.edgeAnnotations : {};
      graph2DHypotheticalLinks = Array.isArray(state.graph2D.hypotheticalLinks) ? state.graph2D.hypotheticalLinks : [];
      graph2DOverlayResultLabel = typeof state.graph2D.overlayResultLabel === "string" ? state.graph2D.overlayResultLabel : "";
      graph2DOverlayCompletionLabel = typeof state.graph2D.overlayCompletionLabel === "string" ? state.graph2D.overlayCompletionLabel : "";
      graph2DCommunityPartitionIndex = Number.isInteger(state.graph2D.communityPartitionIndex) ? state.graph2D.communityPartitionIndex : -1;
      graph2DCommunityIndex = Number.isInteger(state.graph2D.communityIndex) ? state.graph2D.communityIndex : -1;
    }

    const focus = isRecord(state.focus) ? state.focus : {};
    const nodeIds = validNodeSet(focus.nodeIds) ?? [];
    const edgeIds = new Set((originalData.links ?? []).map((link: any) => getStructuralEdgeIdentity(link)));
    const selectedEdgeIds = Array.isArray(focus.edgeIds)
      ? focus.edgeIds.filter((id: unknown) => typeof id === "string" && edgeIds.has(id))
      : [];
    cliqueNodes = new Set(nodeIds);
    highlightedEdgeIds = new Set(selectedEdgeIds);
    const selectedNodeId = focus.selectedNodeId;
    if (typeof selectedNodeId === "string" && existingNodeIds.has(selectedNodeId)) {
      selectedId = selectedNodeId;
      rootSelectedId = selectedNodeId;
      if (focus.showNodeDetails !== false) {
        selectedNode = getNodeById(selectedNodeId, originalData.nodes);
        selectedDetails = buildUiDetails(selectedNode);
      } else {
        selectedNode = null;
        selectedDetails = null;
      }
    }
    showSolverPanel = panel === "clique";
    showStructuralPanel = panel === "structural";
    showIntegrityPanel = panel === "integrity";
    showMotifPanel = panel === "motif";
    showProvenanceScenarioAnalysisPanel = panel === "provenance";
    lastAnalysisPanel = resultPanel;
    refreshLinkVisuals();
    refreshNodeVisuals();
  }

  function restoreArchivedAnalysis(id: string) {
    const archivedIndex = analysisArchiveEntries.findIndex((entry) => entry.id === id);
    if (archivedIndex < 0) return;
    const archived = analysisArchiveEntries[archivedIndex];
    const currentEntry = analysisArchiveEntry(lastCapturedAnalysisSession);
    const nextEntries = analysisArchiveEntries.filter((entry) => entry.id !== id);
    if (currentEntry && currentEntry.id !== archived.id) nextEntries.unshift(currentEntry);
    publishAnalysisArchive(nextEntries);
    activeAnalysisId = archived.id;
    activeAnalysisCreatedAt = archived.savedAt;
    const archivedState = {
      ...archived.state,
      panel: archived.state.resultPanel ?? archived.state.panel,
      analysisId: archived.id,
      analysisCreatedAt: archived.savedAt
    };
    const snapshot: WorkbenchAnalysisSessionSnapshot = {
      version: 1,
      graphKey: sessionGraphKey,
      state: archivedState
    };
    restoreAnalysisSession(snapshot);
    persistCurrentAnalysisSession();
  }

  function clearAnalysisArchive() {
    publishAnalysisArchive([]);
  }

  // ---------------- HISTORY ----------------
  let history: WorkbenchHistoryEntry[] = [];
  let showHistoryPanel = true;
  let historyRestoredForGraph = false;

  function updateHistory(entries: WorkbenchHistoryEntry[]) {
    history = entries.slice(-MAX_WORKBENCH_HISTORY_ENTRIES);
    onHistoryChange(history);
  }

  function restoreInitialHistoryForGraph() {
    if (historyRestoredForGraph) return;
    const nodeIds = new Set<string>((originalData?.nodes ?? []).map((node: any) => String(node.id)));
    history = filterWorkbenchHistoryForNodeIds(initialHistorySnapshot, nodeIds);
    historyRestoredForGraph = true;
    onHistoryChange(history);
  }

  // The history is the trail of every node visited on this graph. Going back
  // to an entry only moves the current position: no visited node is dropped.
  let currentHistoryIndex = -1;

  function pushHistory(id: string, label: string) {
    if (history[history.length - 1]?.id === id) {
      currentHistoryIndex = history.length - 1;
      return;
    }
    updateHistory([...history, { id, label }]);
    currentHistoryIndex = history.length - 1;
  }

  function clearHistory() {
    currentHistoryIndex = -1;
    if (!historyRestoredForGraph) {
      history = [];
      return;
    }
    updateHistory([]);
  }

  function toggleHistoryPanel() {
    showHistoryPanel = !showHistoryPanel;
    closeToolbarMenusAndRestoreFocus();
  }

  function dismissHistoryPanel() {
    showHistoryPanel = false;
    requestAnimationFrame(() => {
      const focusTarget = window.matchMedia("(max-width: 900px)").matches
        ? document.querySelector<HTMLElement>('.toolbar input[aria-label="Search for a node by name or ID"]')
        : viewMenuElement?.querySelector("summary");
      focusTarget?.focus();
    });
  }

  function dismissTimelineControl() {
    showTimelineControl = false;
    closeToolbarMenusAndRestoreFocus();
  }

  function clearHistoryFromViewMenu() {
    clearHistory();
    closeToolbarMenusAndRestoreFocus();
  }

  // ---------------- AUTOCOMPLETE ----------------
  let searchIndex: { id: string; label: string; normalizedId: string; normalizedLabel: string }[] = [];
  let suggestions: { id: string; label: string }[] = [];
  let showSuggestions = false;
  let activeSearchSuggestionIndex = -1;
  let searchMessage = "";

  function buildSearchIndexFromNodes(nodes: any[]) {
    searchIndex = nodes.map((n) => ({
      id: String(n.id ?? ""),
      label: String(n.label ?? n.id ?? ""),
      normalizedId: String(n.id ?? "").toLowerCase(),
      normalizedLabel: String(n.label ?? n.id ?? "").toLowerCase(),
    }));

    suggestions = [];
    showSuggestions = false;
    activeSearchSuggestionIndex = -1;
  }

  function rankCandidates(q: string) {
    const text = normalizeGraphNodeSearchQuery(q);
    if (text.length < 2) {
      suggestions = [];
      showSuggestions = false;
      activeSearchSuggestionIndex = -1;
      return;
    }

    const ranked = searchIndex
      .map((item) => {
        return { id: item.id, label: item.label, score: getGraphNodeSearchMatchScore(item, text) };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.label.length - b.label.length || a.id.localeCompare(b.id))
      .slice(0, 7)
      .map(({ id, label }) => ({ id, label }));

    suggestions = ranked;
    showSuggestions = ranked.length > 0;
    activeSearchSuggestionIndex = -1;
  }

  function chooseSuggestion(s: { id: string; label: string }) {
    query = s.label;
    showSuggestions = false;
    activeSearchSuggestionIndex = -1;
    selectSearchResult(getNodeById(s.id, originalData?.nodes ?? []));
  }

  function handleGraphNodeSearchKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!showSuggestions && query.trim().length >= 2) rankCandidates(query);
      if (suggestions.length === 0) return;
      event.preventDefault();
      showSuggestions = true;
      activeSearchSuggestionIndex = getNextGraphSearchSuggestionIndex(
        activeSearchSuggestionIndex,
        suggestions.length,
        event.key === "ArrowDown" ? 1 : -1
      );
      return;
    }

    if (event.key === "Enter") {
      const activeSuggestion = showSuggestions ? suggestions[activeSearchSuggestionIndex] : undefined;
      if (activeSuggestion) {
        event.preventDefault();
        chooseSuggestion(activeSuggestion);
        return;
      }
      showSuggestions = false;
      activeSearchSuggestionIndex = -1;
      searchNode(query);
      return;
    }

    if (event.key === "Escape" && showSuggestions) {
      event.preventDefault();
      showSuggestions = false;
      activeSearchSuggestionIndex = -1;
    }
  }

  // ---------------- NODE STYLE ----------------
  function getNodeType(node: any): string {
    return node.type || "default";
  }

  function getNodeStyle(node: any) {
    const type = getNodeType(node);
    const defaultStyle = GRAPH_CONFIG.nodeTypes.default ?? {};
    const typeStyle = GRAPH_CONFIG.nodeTypes[type] ?? {};

    return {
      ...defaultStyle,
      ...typeStyle
    };
  }

  // I colori di highlight possono arrivare da nodeTypes.highlight oppure dal
  // blocco "colors" del config; i valori espliciti dell'utente vincono sui default.
  const H = {
    ...DEFAULT_GRAPH_CONFIG.nodeTypes.highlight,
    ...(RAW_CONFIG.colors ?? {}),
    ...(RAW_CONFIG.nodeTypes?.highlight ?? {})
  };

  const emptyNodeIds = new Set<string>();

  function getCurrentGraphNodeHighlightState(nodeId: string) {
    return getGraphNodeHighlightState(nodeId, {
      selectedNodeId: selectedId,
      witnessNodeIds: cliqueNodes,
      highlightedNeighborIds: highlightedNeighbors,
      selectedNodeNeighborIds: selectedId ? neighborMap.get(selectedId) ?? emptyNodeIds : emptyNodeIds
    });
  }

  const colorAccessor = (node: any) => {
    const highlightState = getCurrentGraphNodeHighlightState(String(node.id));
    if (highlightState === "selected") return H.root;
    if (highlightState === "witness") return H.clique;
    if (highlightState === "preview") return H.preview;
    if (highlightState === "neighbor") return H.neighbor;
    if (highlightState === "muted") return GRAPH_CONFIG.colors?.default ?? "#64748b";
    return getNodeStyle(node).color ?? GRAPH_CONFIG.colors?.default ?? "#64748b";
  };

  function opacityForNode(nodeId: string) {
    const highlightState = getCurrentGraphNodeHighlightState(nodeId);
    if (highlightState === "muted") return cliqueNodes.size > 0 ? 0.12 : 0.22;
    if (highlightState === "neighbor") return 0.95;
    return 1;
  }
  function isGraphDisplayNodeVisible(node: any): boolean {
    if (focusedSignedTriadEdgeIds !== null) return cliqueNodes.has(String(node.id));
    return neighborhoodFocusNodeIds === null || neighborhoodFocusNodeIds.has(String(node.id));
  }

  function isGraphDisplayLinkVisible(link: any): boolean {
    if (focusedSignedTriadEdgeIds !== null) {
      return graphDisplayLinkMatchesIdentities(
        link as GraphDisplayLink,
        focusedSignedTriadEdgeIds,
        (edge: GraphDisplayLink) => getStructuralEdgeIdentity(edge)
      );
    }
    if (neighborhoodFocusNodeIds === null) return true;
    const sourceId = String(getLinkEndId(link.source));
    const targetId = String(getLinkEndId(link.target));
    return neighborhoodFocusNodeIds.has(sourceId) && neighborhoodFocusNodeIds.has(targetId);
  }

  function getDisplayLinkColor(link: any): string {
    if (highlightedEdgeIds.size > 0) {
      return graphDisplayLinkMatchesIdentities(
        link as GraphDisplayLink,
        highlightedEdgeIds,
        (edge: GraphDisplayLink) => getStructuralEdgeIdentity(edge)
      ) ? H.clique : "#334155";
    }
    return getGraphDisplayLinkColor(link as GraphDisplayLink, edgeTypeColors);
  }

  function getDisplayLinkLabel(link: any): HTMLElement {
    const label = document.createElement("span");
    const typeDetails = formatGraphDisplayEdgeTypeTooltip(
      link as GraphDisplayLink,
      data?.direction === "directed" ? "directed" : "undirected"
    );
    if (aggregateParallelEdgesForDisplay) {
      const aggregateDetails = formatGraphDisplayLinkTooltip(link as AggregatedGraphDisplayLink);
      label.textContent = edgeTypeColorsConfigured
        ? `${typeDetails}; ${aggregateDetails}`
        : aggregateDetails;
    } else {
      label.textContent = typeDetails;
    }
    return label;
  }

  function refreshLinkVisuals() {
    if (!graph3D) return;
    if (focusedSignedTriadEdgeIds !== null && (
      focusedSignedTriadKey === "" ||
      focusedSignedTriadEdgeIds.size !== highlightedEdgeIds.size ||
      [...focusedSignedTriadEdgeIds].some((edgeId) => !highlightedEdgeIds.has(edgeId))
    )) {
      focusedSignedTriadEdgeIds = null;
      focusedSignedTriadKey = "";
    }
    const displayedNodeCount = neighborhoodFocusInfo?.nodeCount ?? data?.nodes?.length ?? 0;
    const displayedLinkCount = neighborhoodFocusInfo ? graphDisplayLinkCount : data?.links?.length ?? 0;
    graph3D
      .nodeVisibility(isGraphDisplayNodeVisible)
      .linkVisibility(isGraphDisplayLinkVisible)
      .linkColor(getDisplayLinkColor)
      .linkOpacity(getGraphLinkOpacity({
        configuredOpacity: GRAPH_CONFIG.graph.linkOpacity,
        nodeCount: displayedNodeCount,
        linkCount: displayedLinkCount,
        directed: data?.direction === "directed",
        hasHighlightedLinks: highlightedEdgeIds.size > 0
      }))
      .linkWidth((link: any) => {
        const baseWidth = Number(GRAPH_CONFIG.graph.linkWidth) || 0.4;
        if (highlightedEdgeIds.size === 0) return baseWidth;
        return graphDisplayLinkMatchesIdentities(link, highlightedEdgeIds, (edge: GraphDisplayLink) => getStructuralEdgeIdentity(edge))
          ? Math.max(baseWidth * 4, 1.5)
          : Math.max(baseWidth * 0.5, 0.2);
      });
  }

  // ---------------- ICON + RING ----------------
  const AUTO_FALLBACK_PALETTE = [
    "#38bdf8",
    "#22c55e",
    "#f59e0b",
    "#a78bfa",
    "#ef4444",
    "#14b8a6",
    "#f97316",
    "#e879f9",
    "#84cc16",
    "#06b6d4"
  ];

  function hashString(value: string): number {
    let h = 0;

    for (let i = 0; i < value.length; i++) {
      h = ((h << 5) - h) + value.charCodeAt(i);
      h |= 0;
    }

    return Math.abs(h);
  }

  function getDeterministicFallbackColor(node: any): string {
    const type = getNodeType(node);
    const typeStyle = GRAPH_CONFIG.nodeTypes?.[type];

    if (typeStyle?.color) return typeStyle.color;

    const key = `${node.type ?? "default"}:${node.label ?? node.id ?? ""}`;

    return AUTO_FALLBACK_PALETTE[
      hashString(key) % AUTO_FALLBACK_PALETTE.length
    ];
  }

  function getConfiguredNodeIcon(node: any): string | null {
    const type = getNodeType(node);

    if (type === "logo") return null;

    const rawTypeIcon = RAW_CONFIG?.nodeTypes?.[type]?.icon;
    if (rawTypeIcon !== undefined) return rawTypeIcon;

    // Icons come only from the loaded configuration: a dataset that declares
    // none is drawn with the fallback balls, never with another dataset's icons.
    const rawDefaultIcon = RAW_CONFIG?.nodeTypes?.default?.icon;
    if (rawDefaultIcon !== undefined) return rawDefaultIcon;

    return null;
  }

  // Path delle icone che hanno fallito il caricamento: per questi nodi si usa
  // la pallina di fallback invece di uno sprite vuoto.
  const failedIconPaths = new Set<string>();

  function getExplicitNodeIcon(node: any): string | null {
    const path = normalizeAssetPath(getConfiguredNodeIcon(node));
    if (!path || failedIconPaths.has(path)) return null;
    return path;
  }

  const textureLoader = new THREE.TextureLoader();
  const textureCache = new Map<string, THREE.Texture>();

  function normalizeAssetPath(path: string | undefined | null): string | null {
    if (!path || typeof path !== "string") return null;

    const value = path.trim();
    if (!value) return null;

    // URL assoluti esterni, data URL e blob URL restano invariati
    if (/^(https?:\/\/|data:image\/|blob:)/i.test(value)) {
      return value;
    }

    // Path locali: sono relativi alla cartella static/ e vanno serviti sotto
    // il base path dell'app ("" in dev, "/KliqueASP" su GitHub Pages).
    const relative = value.replace(/^\/+/, "");
    const baseNoSlash = base.replace(/^\/+/, "");

    // Compatibilità con config che includono già il base path
    // (es. "KliqueASP/assets/...").
    if (baseNoSlash && relative.startsWith(`${baseNoSlash}/`)) {
      return `/${relative}`;
    }

    return `${base}/${relative}`;
  }

  function getTexture(safePath: string) {
    if (!textureCache.has(safePath)) {
      const tex = textureLoader.load(
        safePath,
        undefined,
        undefined,
        (err) => {
          console.warn("❌ Texture could not be loaded:", safePath, err);
          failedIconPaths.add(safePath);
          textureCache.delete(safePath);
          rebuildNodeObjects();
        }
      );

      tex.colorSpace = THREE.SRGBColorSpace;
      textureCache.set(safePath, tex);
    }

    return textureCache.get(safePath) ?? null;
  }

  const R = GRAPH_CONFIG.node.ring;
  const ringGeometry = new THREE.RingGeometry(R.innerRadius, R.outerRadius, R.segments);

  // Geometrie condivise della pallina di fallback.
  const ballGlowGeometry = new THREE.SphereGeometry(4.1, 24, 24);
  const ballCoreGeometry = new THREE.SphereGeometry(2.65, 32, 32);
  const ballHighlightGeometry = new THREE.SphereGeometry(0.75, 16, 16);

  function makeIconSprite(tex: THREE.Texture, size = 14) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false
      })
    );

    sprite.scale.set(size, size, 1);
    return sprite;
  }

  function makeFallbackNodeBall(node: any) {
    const group = new THREE.Group();
    const color = new THREE.Color(getDeterministicFallbackColor(node));

    const glow = new THREE.Mesh(
      ballGlowGeometry,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false
      })
    );

    const core = new THREE.Mesh(
      ballCoreGeometry,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true
      })
    );

    const highlight = new THREE.Mesh(
      ballHighlightGeometry,
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        depthWrite: false
      })
    );

    highlight.position.set(-0.85, 0.95, 1.9);

    group.add(glow);
    group.add(core);
    group.add(highlight);

    return { group, glow, core, highlight };
  }

  function makeRing() {
    const ring = new THREE.Mesh(
      ringGeometry,
      new THREE.MeshBasicMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.rotation.x = Math.PI / 2;
    const s = GRAPH_CONFIG.node.ring.scale;
    ring.scale.set(s, s, s);
    return ring;
  }

  // Le texture delle label dipendono solo dal testo: le riusiamo.
  const labelTextureCache = new Map<string, THREE.CanvasTexture>();

  function getLabelTexture(text: string) {
    let texture = labelTextureCache.get(text);
    if (texture) return texture;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const L = GRAPH_CONFIG.node.label;

    // Draw at a higher resolution than the configured font: the sprite's on-screen
    // size comes from its scale, so extra texture pixels only make the label sharper
    // (zoomed views, high-DPI screens, exported screenshots). The aspect ratio is kept.
    const resolution = 4;
    ctx.font = L.font;
    canvas.width = Math.ceil((ctx.measureText(text).width + 20) * resolution);
    canvas.height = 36 * resolution;

    ctx.scale(resolution, resolution);
    ctx.font = L.font;
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(2, 6, 23, 0.85)";
    ctx.strokeText(text, 10, 26);
    ctx.fillStyle = "white";
    ctx.fillText(text, 10, 26);

    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    labelTextureCache.set(text, texture);

    return texture;
  }

  function refreshNodeLabelLayout() {
    if (!graph3D || !nodeLabelsVisible || !Array.isArray(data?.nodes)) return;
    const viewportHeight = graph3D.height();
    if (!Number.isFinite(viewportHeight) || viewportHeight <= 0) return;

    const camera: any = graph3D.camera();
    const fieldOfView = Number(camera?.getEffectiveFOV?.() ?? camera?.fov ?? 50);
    const worldHeightAtUnitDistance = 2 * Math.tan((fieldOfView * Math.PI) / 360);
    const labelScale = GRAPH_CONFIG.node.label.scale;
    const labelWidth = Number(labelScale?.[0]) || 12;
    const labelHeight = Number(labelScale?.[1]) || 5;
    const candidates = (graph3D.graphData()?.nodes ?? data.nodes)
      .filter((node: any) => isGraphDisplayNodeVisible(node))
      .filter((node: any) => [node.x, node.y, node.z].every((coordinate) => Number.isFinite(Number(coordinate))))
      .map((node: any) => {
        const labelY = Number(node.y) + (Number(GRAPH_CONFIG.node.label.offsetY) || 0);
        const screen = graph3D.graph2ScreenCoords(Number(node.x), labelY, Number(node.z));
        const distance = Math.max(1, Math.hypot(
          Number(camera?.position?.x ?? 0) - Number(node.x),
          Number(camera?.position?.y ?? 0) - labelY,
          Number(camera?.position?.z ?? 0) - Number(node.z)
        ));
        const pixelsPerWorldUnit = viewportHeight / (distance * worldHeightAtUnitDistance);
        const nodeId = String(node.id);
        const labelTexture = getLabelTexture(String(node.label ?? ""));
        const textureAspect = Number(labelTexture.image?.width) / Number(labelTexture.image?.height);
        const labelSize = getReadableGraphNodeLabelSize(
          labelWidth,
          labelHeight,
          textureAspect,
          pixelsPerWorldUnit
        );
        const label = node.__threeObj?.userData?.kq?.label;
        if (label && (
          Math.abs(label.scale.x - labelSize.width) > 0.01 ||
          Math.abs(label.scale.y - labelSize.height) > 0.01
        )) {
          label.scale.set(labelSize.width, labelSize.height, 1);
        }
        const degree = neighborMap.get(nodeId)?.size ?? 0;
        const priority = (nodeId === selectedId ? 1_000_000 : 0) +
          (nodeId === hoveredGraphNodeId ? 500_000 : 0) +
          (cliqueNodes.has(nodeId) ? 250_000 : 0) + degree;

        return {
          id: nodeId,
          x: screen.x,
          y: screen.y,
          // The texture already pads the text by 10px on each side, so the box needs no
          // extra horizontal inflation (it would hide labels that do not actually touch).
          width: labelSize.width * pixelsPerWorldUnit,
          height: labelSize.height * pixelsPerWorldUnit * 1.2,
          priority
        };
      });

    const visibleIds = getNonOverlappingGraphNodeLabelIds(
      candidates,
      7,
      48,
      getGraphNodeLabelReservedAreas(viewportHeight)
    );
    const previousIds = nodeLabelLayoutVisibleIds;
    if (previousIds && previousIds.size === visibleIds.size && [...previousIds].every((id) => visibleIds.has(id))) return;

    nodeLabelLayoutVisibleIds = visibleIds;
    // Apply the layout to the rendered node objects (the same ones the candidates came
    // from): after a projection the rendered nodes are not the objects in data.nodes.
    for (const node of graph3D.graphData()?.nodes ?? data.nodes) {
      const label = node.__threeObj?.userData?.kq?.label;
      if (label) label.visible = nodeLabelsVisible && visibleIds.has(String(node.id));
    }
  }

  function getGraphNodeLabelReservedAreas(viewportHeight: number) {
    const graphRect = container.getBoundingClientRect();
    const selectors = [
      ".graph-status-bar",
      ".workspace-navigation",
      ".scene-nav-info",
      ".graph-visualization-note",
      ".timeline-container",
      ".filter-card",
      ".solver-panel",
      ".structural-panel",
      ".integrity-panel",
      ".motif-panel",
      ".provenance-panel",
      ".json-editor-panel",
      ".info-panel",
      ".history-panel",
      ".node-directory",
      ".graph2d-export-panel",
      "[role=dialog]"
    ];
    const overlays = new Set<HTMLElement>([
      toolbarElement,
      ...Array.from(document.querySelectorAll<HTMLElement>(selectors.join(",")))
    ].filter((element): element is HTMLElement => Boolean(element)));

    return [...overlays].flatMap((element, index) => {
      if (element === container || element.closest("[hidden]")) return [];
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return [];
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0 || rect.bottom <= graphRect.top || rect.top >= graphRect.top + viewportHeight) return [];
      return [{
        id: `ui-overlay-${index}`,
        x: rect.left - graphRect.left + rect.width / 2,
        y: rect.top - graphRect.top + rect.height / 2,
        width: rect.width,
        height: rect.height
      }];
    });
  }

  function makeLabel(text: string) {
    const L = GRAPH_CONFIG.node.label;
    const texture = getLabelTexture(text);
    const labelSize = getReadableGraphNodeLabelSize(
      Number(L.scale?.[0]) || 12,
      Number(L.scale?.[1]) || 5,
      Number(texture.image?.width) / Number(texture.image?.height),
      0
    );

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        // Labels chosen by the anti-overlap layout are drawn over the scene: rings and
        // edges in front of a node must not hide its name.
        depthTest: false
      })
    );

    sprite.renderOrder = 10;
    sprite.scale.set(labelSize.width, labelSize.height, 1);
    return sprite;
  }

  function makeNodeObject(node: any) {
    const group = new THREE.Group();

    const iconPath = getExplicitNodeIcon(node);
    const tex = iconPath ? getTexture(iconPath) : null;

    let icon: THREE.Sprite | null = null;
    let ball: ReturnType<typeof makeFallbackNodeBall> | null = null;

    // 🔹 ICONA se disponibile/configurata
    if (tex) {
      icon = makeIconSprite(tex, GRAPH_CONFIG.node.iconSize);
      group.add(icon);
    } else {
      // 🔹 fallback visiva node-like: pallina 3D pulita, senza iniziali
      ball = makeFallbackNodeBall(node);
      group.add(ball.group);
    }

    // 🔹 ring sempre
    const ring = makeRing();
    group.add(ring);

    // 🔹 label
    const label = makeLabel(node.label);
    label.position.y = GRAPH_CONFIG.node.label.offsetY;
    group.add(label);

    group.userData.kq = { icon, ball, ring, label };
    applyNodeVisual(node, group);

    return group;
  }

  // Aggiorna colore/opacità di un oggetto già creato, senza ricostruirlo.
  function applyNodeVisual(node: any, obj: any) {
    const kq = obj?.userData?.kq;
    if (!kq) return;

    const highlightState = getCurrentGraphNodeHighlightState(String(node.id));
    const o = opacityForNode(node.id);
    const baseRingScale = Number(GRAPH_CONFIG.node.ring.scale) || 1;
    const ringScale = baseRingScale * getGraphNodeHighlightScaleFactor(highlightState);

    kq.ring.material.color.set(colorAccessor(node));
    kq.ring.material.opacity = Math.min(0.95, o);
    kq.ring.scale.set(ringScale, ringScale, ringScale);

    if (kq.icon) kq.icon.material.opacity = o;

    if (kq.ball) {
      kq.ball.glow.material.opacity = Math.min(0.18, o * 0.18);
      kq.ball.core.material.opacity = Math.min(1, o);
      kq.ball.highlight.material.opacity = Math.min(0.55, o * 0.55);
    }

    kq.label.visible = nodeLabelsVisible && (
      nodeLabelLayoutVisibleIds === null || nodeLabelLayoutVisibleIds.has(String(node.id))
    );
    kq.label.material.opacity = Math.max(0.18, o);
  }

  function refreshNodeVisuals() {
    for (const node of data?.nodes ?? []) {
      applyNodeVisual(node, node.__threeObj);
    }
  }

  function closeToolbarMenus(preserveMobileMoreMenu = false) {
    if (analysisMenuElement) analysisMenuElement.open = false;
    if (viewMenuElement) viewMenuElement.open = false;
    if (mobileMoreMenuElement && !preserveMobileMoreMenu) mobileMoreMenuElement.open = false;
    if (mobileViewMenuElement) mobileViewMenuElement.open = false;
  }

  // Toolbar menus are exclusive: opening one closes any other open menu, except
  // the menu it sits in (the mobile View menu lives inside More).
  function closeOtherToolbarMenus(event: Event) {
    const opened = event.target;
    if (!(opened instanceof HTMLDetailsElement) || !opened.open || !opened.classList.contains("toolbar-menu")) return;
    for (const menu of toolbarElement?.querySelectorAll<HTMLDetailsElement>("details.toolbar-menu[open]") ?? []) {
      if (menu !== opened && !menu.contains(opened) && !opened.contains(menu)) menu.open = false;
    }
  }

  function closeToolbarMenusAndRestoreFocus() {
    closeToolbarMenus();
    const focusTarget = window.matchMedia("(max-width: 900px)").matches
      ? document.querySelector<HTMLElement>('.toolbar input[aria-label="Search for a node by name or ID"]')
      : viewMenuElement?.querySelector("summary");
    focusTarget?.focus();
  }

  function toggleProjectionControlsFromToolbar() {
    closeToolbarMenus();
    showProjectionControls = !showProjectionControls;
    if (window.matchMedia("(max-width: 900px)").matches) {
      document.querySelector<HTMLElement>('.toolbar input[aria-label="Search for a node by name or ID"]')?.focus();
    } else {
      document.querySelector<HTMLElement>(".projection-action")?.focus();
    }
  }

  function openGraph2DExportFromMobileMenu() {
    if (mobileViewMenuElement) mobileViewMenuElement.open = false;
    showGraph2DExportPanel = true;
  }

  function closeAnalysisPanels() {
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
  }

  function openDataPanel() {
    const activeElement = document.activeElement;
    jsonEditorFocusReturnTarget = mobileDataPanelFocusReturnTarget ?? (
      activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null
    );
    mobileDataPanelFocusReturnTarget = null;
    suppressAnalysisPanelFocusRestore = activeAnalysisPanel() !== null;
    closeToolbarMenus();
    closeAnalysisPanels();
    jsonEditorProps?.onOpen?.();
  }

  function openDataPanelFromMobileMenu() {
    mobileDataPanelFocusReturnTarget = mobileMoreMenuElement?.querySelector("summary") ?? null;
    openDataPanel();
  }

  function openIntegrityEntryPrompt() {
    const activeElement = document.activeElement;
    integrityPromptFocusReturnTarget = activeElement instanceof HTMLElement ? activeElement : null;
    showIntegrityCheckPrompt = true;
  }

  async function continueToIntegrityPanel() {
    const focusTarget = integrityPromptFocusReturnTarget;
    showIntegrityCheckPrompt = false;
    await tick();
    focusTarget?.focus({ preventScroll: true });
    integrityPromptFocusReturnTarget = null;
    openAnalysisPanel("integrity");
  }

  async function openDataFromIntegrityPrompt() {
    const focusTarget = integrityPromptFocusReturnTarget;
    showIntegrityCheckPrompt = false;
    await tick();
    integrityPromptFocusReturnTarget = null;
    mobileDataPanelFocusReturnTarget = focusTarget;
    openDataPanel();
  }

  async function openProjectPickerFromEmptyState() {
    openDataPanel();
    await tick();
    jsonEditorComponent?.openProjectPicker?.();
  }

  function openAnalysisPanel(panel: "clique" | "structural" | "integrity" | "motif" | "provenance") {
    captureAnalysisPanelFocusReturnTarget();
    const previousPanel = activeAnalysisPanel();
    if (previousPanel && previousPanel !== panel && analysisStateHasResult(lastCapturedAnalysisSession?.state ?? {})) {
      persistCurrentAnalysisSession(false, true);
    }
    clearGraph2DOverlay();
    showSolverPanel = panel === "clique";
    showStructuralPanel = panel === "structural";
    showIntegrityPanel = panel === "integrity";
    showMotifPanel = panel === "motif";
    showProvenanceScenarioAnalysisPanel = panel === "provenance";
    jsonEditorProps?.onClose?.();
    if (panel === "structural") {
      structuralError = "";
      lastGraph2DAnalysisKind = "structural";
    }
    if (panel === "integrity") integrityError = "";
    if (panel === "motif") motifError = "";
    if (panel === "provenance") lastGraph2DAnalysisKind = "provenanceClique";
    closeToolbarMenus();
    persistCurrentAnalysisSession();
  }

  function closeAnalysisPanel(panel: "clique" | "structural" | "integrity" | "motif" | "provenance") {
    if (
      activeAnalysisPanel() === panel &&
      graph2DPanelSummary.resultLabel.trim() &&
      graph2DPanelSummary.resultLabel !== "Current projection"
    ) {
      graph2DOverlayResultLabel = graph2DPanelSummary.resultLabel;
      graph2DOverlayCompletionLabel = graph2DPanelSummary.completionLabel ?? "";
    }
    if (panel === "clique") showSolverPanel = false;
    if (panel === "structural") showStructuralPanel = false;
    if (panel === "integrity") showIntegrityPanel = false;
    if (panel === "motif") showMotifPanel = false;
    if (panel === "provenance") showProvenanceScenarioAnalysisPanel = false;
    persistCurrentAnalysisSession();
  }

  function launchMaximumCliqueOrRestart() {
    captureAnalysisPanelFocusReturnTarget();
    clearGraph2DOverlay();
    closeToolbarMenus();
    if (clingoWorkerStatus === "error") restartClingoWorker();
    else runMaximumClique();
  }

  function toggleNodeLabels() {
    nodeLabelsVisible = !nodeLabelsVisible;
    refreshNodeVisuals();
    if (nodeLabelsVisible) refreshNodeLabelLayout();
  }

  // Ricostruzione completa (solo quando cambia la scelta icona/fallback).
  function rebuildNodeObjects() {
    graph3D?.nodeThreeObject((node: any) => makeNodeObject(node));
  }

  // ---------------- GRAPH HELPERS ----------------
  function buildNeighborMap() {
    neighborMap = new Map();

    data.links.forEach((l: any) => {
      const s = getLinkEndId(l.source);
      const t = getLinkEndId(l.target);

      if (!neighborMap.has(s)) neighborMap.set(s, new Set());
      if (!neighborMap.has(t)) neighborMap.set(t, new Set());

      neighborMap.get(s)!.add(t);
      neighborMap.get(t)!.add(s);
    });
  }

  // ---------------- FILTER ACTIONS ----------------
  function toggleTypeFilter(type: string, checked: boolean) {
    if (solverRunning) return;
    const next = new Set(selectedTypes);
    if (checked) next.add(type);
    else next.delete(type);
    if (next.size === selectedTypes.size && [...next].every((value) => selectedTypes.has(value))) return;
    clearAnalysisResultsForProjectionChange();
    selectedTypes = next;
    recomputeGraphData();
    refreshLinkVisuals();
  }

  function clearTypeFilters() {
    if (solverRunning || selectedTypes.size === 0) return;
    clearAnalysisResultsForProjectionChange();
    selectedTypes = new Set();
    recomputeGraphData();
    refreshLinkVisuals();
  }

  function setNodeDegreeFilter(
    filter: keyof typeof nodeDegreeFilters,
    checked: boolean
  ) {
    if (solverRunning || !filtersEnabled) return;
    if (filter !== "excludeIsolated" && graphDirection !== "directed") return;
    if (nodeDegreeFilters[filter] === checked) return;
    clearAnalysisResultsForProjectionChange();
    nodeDegreeFilters = { ...nodeDegreeFilters, [filter]: checked };
    recomputeGraphData();
    refreshLinkVisuals();
  }

  function toggleGroupFilter(group: string, checked: boolean) {
    if (solverRunning) return;
    const next = new Set(selectedGroupsFilter);
    if (checked) next.add(group);
    else next.delete(group);
    if (next.size === selectedGroupsFilter.size && [...next].every((value) => selectedGroupsFilter.has(value))) return;
    clearAnalysisResultsForProjectionChange();
    selectedGroupsFilter = next;
    recomputeGraphData();
    refreshLinkVisuals();
  }

  // ---------------- TIMELINE ----------------
  function applyTimelineFilter() {
    if (solverRunning || !originalData) return;
    clearAnalysisResultsForProjectionChange();
    console.log("[TL] applyTimelineFilter", {
      currentStart,
      currentEnd,
      nodes: originalData?.nodes?.length
    });

    recomputeGraphData();
    refreshLinkVisuals();

    console.log("[TL] filteredNodes:", data.nodes.length);
    console.log("[TL] filteredLinks:", data.links.length);
  }

  // ---------------- INTERACTIONS ----------------
  function focusNode(id: string) {
    const node = data.nodes.find((n: any) => n.id === id);

    console.log("🎯 FOCUS NODE:", node);

    if (!node) {
      console.warn("❌ Node not present in the filtered graph");
      return;
    }

    console.log("📍 POS:", node.x, node.y, node.z);

    if (node.x == null) {
      console.warn("❌ Node WITHOUT coordinates (simulation not ready)");
      return;
    }

    graph3D.cameraPosition(
      { x: node.x * 2, y: node.y * 2, z: node.z * 2 + 40 },
      { x: node.x, y: node.y, z: node.z },
      graphTransitionDuration(900)
    );
  }

  function selectNode(id: string) {
    const node = data.nodes.find((n: any) => n.id === id);
    if (!node) return;

    const degree = neighborMap.get(id)?.size ?? 0;

    selectedNode = { ...node, degree };
    updateSelectedDetails(id);
  }

  function focusGraphNeighborhood(rootNodeId: string, maxHops: number, direction: NeighborhoodDirection) {
    const visibleNodeIds = data.nodes.map((node: any) => String(node.id));
    const focusNodeIds = getGraphNeighborhoodNodeIds(
      visibleNodeIds,
      data.links,
      rootNodeId,
      { maxHops, direction, defaultGraphDirection: graphDirection }
    );
    neighborhoodFocusNodeIds = focusNodeIds;
    neighborhoodFocusInfo = {
      rootNodeId,
      maxHops,
      direction,
      nodeCount: focusNodeIds.size,
      recordCount: 0,
      renderedLinkCount: 0
    };
    focusedSignedTriadEdgeIds = null;
    focusedSignedTriadKey = "";
    refreshRenderedGraphData();
    refreshLinkVisuals();
    graph3D?.zoomToFit(graphTransitionDuration(500), 100, (node: any) => focusNodeIds.has(String(node.id)));
  }

  function clearGraphNeighborhoodFocus() {
    if (neighborhoodFocusNodeIds === null) return;
    neighborhoodFocusNodeIds = null;
    neighborhoodFocusInfo = null;
    refreshRenderedGraphData();
    refreshLinkVisuals();
    graph3D?.zoomToFit(graphTransitionDuration(500), 100);
  }

  function viewNeighbor(id: string) {
    highlightedNeighbors = new Set([id]);
    focusNode(id);
    selectNode(id);
    refreshNodeVisuals();
  }

  function commitNeighbor(id: string, label: string = "") {
    rootSelectedId = id;
    selectedId = id;
    highlightedNeighbors = new Set();

    const node = getNodeById(id);
    pushHistory(id, node?.label ?? label ?? id);

    focusNode(id);
    selectNode(id);
    refreshNodeVisuals();
  }

  // Closing the node details returns to the overview of the whole graph: no
  // node is selected and an isolated neighborhood is shown again in context.
  // Filters, analysis results and the history are kept.
  function closeNodeDetails() {
    rootSelectedId = null;
    selectedId = null;
    selectedNode = null;
    selectedDetails = null;
    highlightedNeighbors = new Set();
    currentHistoryIndex = -1;
    if (neighborhoodFocusNodeIds !== null) {
      neighborhoodFocusNodeIds = null;
      neighborhoodFocusInfo = null;
      refreshRenderedGraphData();
      refreshLinkVisuals();
    }
    refreshNodeVisuals();
    graph3D?.zoomToFit(graphTransitionDuration(600), graphViewFitPadding);
    persistCurrentAnalysisSession(true);
  }

  function backToRoot() {
    if (!rootSelectedId) return;
    highlightedNeighbors = new Set();
    focusNode(rootSelectedId);
    selectNode(rootSelectedId);
    refreshNodeVisuals();
  }

  // Seleziona id come nuovo nodo radice (click, ricerca, history, clique).
  // "visit" appends the node to the history; "revisit" reopens an entry of the
  // history (historyIndex) and leaves the history as it is.
  function selectRoot(id: string, historyMode: "visit" | "revisit" = "visit", moveCameraToNode = true, historyIndex = -1) {
    const node = getNodeById(id);
    if (!node) return;

    rootSelectedId = id;
    selectedId = id;
    highlightedNeighbors = new Set();

    if (historyMode === "visit") pushHistory(node.id, node.label);
    else currentHistoryIndex = historyIndex;

    if (moveCameraToNode) focusNode(id);
    selectNode(id);
    refreshNodeVisuals();
    persistCurrentAnalysisSession(true);
  }

  function selectGraphDirectoryNode(id: string) {
    selectRoot(id);
    closeToolbarMenus();
  }

  function selectWitnessRoot(nodeIds: string[]) {
    const visibleNodeIds = [...new Set(nodeIds.map(String))].filter((id) => getNodeById(id));
    const rootId = visibleNodeIds[0];
    if (!rootId) return;

    selectRoot(rootId, "visit", false);
    // Selecting an analysis witness should keep the analysis panel in control;
    // the node details card would otherwise sit underneath it on the same side.
    selectedNode = null;
    selectedDetails = null;
    persistCurrentAnalysisSession(true);
    if (visibleNodeIds.length > 1) {
      const witnessNodeIds = new Set(visibleNodeIds);
      graph3D?.zoomToFit(
        graphTransitionDuration(500),
        graphViewFitPadding,
        (node: any) => witnessNodeIds.has(String(node.id))
      );
    } else {
      focusNode(rootId);
    }
  }

  function selectSearchResult(node: any) {
    if (!node) {
      searchMessage = "No node found";
      return;
    }

    // Un nodo nascosto da filtri/timeline non può essere selezionato:
    // lo segnaliamo invece di lasciare una selezione invisibile.
    if (!getNodeById(node.id)) {
      searchMessage = `"${node.label}" is hidden by the current filters or timeline`;
      return;
    }

    searchMessage = "";
    selectRoot(node.id);
  }

  function searchNode(q: string) {
    const text = normalizeGraphNodeSearchQuery(q);
    if (!text || !originalData) return;
    activeSearchSuggestionIndex = -1;

    // Priorità: match esatto > prefisso > sottostringa; a parità, nodi visibili.
    const visibleNodeIds = new Set((data?.nodes ?? []).map((node: any) => String(node.id)));
    let best: { id: string; label: string; normalizedId: string; normalizedLabel: string } | null = null;
    let bestScore = 0;

    for (const candidate of searchIndex) {
      const score = getGraphNodeSearchMatchScore(candidate, text) * 2 + (visibleNodeIds.has(candidate.id) ? 1 : 0);
      if (score > bestScore) {
        best = candidate;
        bestScore = score;
      }
    }

    selectSearchResult(best && bestScore > 0 ? getNodeById(best.id, originalData.nodes) : null);
  }

  function resetView() {
    const initialWindow = getConfiguredTimelineWindow();
    const projectionChanged = selectedTypes.size > 0 || selectedGroupsFilter.size > 0 ||
      Object.values(nodeDegreeFilters).some(Boolean) ||
      minimumEdgeConfidence !== getDefaultEdgeConfidenceThreshold() || currentStart !== initialWindow.start ||
      currentEnd !== initialWindow.end || selectedProvenanceScenarioId !== "";
    if (projectionChanged) clearAnalysisResultsForProjectionChange();

    rootSelectedId = null;
    selectedId = null;
    selectedNode = null;
    selectedDetails = null;
    highlightedNeighbors = new Set();
    cliqueNodes = new Set();
    highlightedEdgeIds = new Set();
    suggestions = [];
    showSuggestions = false;
    activeSearchSuggestionIndex = -1;
    searchMessage = "";

    selectedTypes = new Set();
    selectedGroupsFilter = new Set();
    typeFilterSearch = "";
    visibleTypeFilterLimit = typeFilterPageSize;
    groupFilterSearch = "";
    visibleGroupFilterLimit = groupFilterPageSize;
    nodeDegreeFilters = {
      excludeIsolated: false,
      excludeWithoutIncoming: false,
      excludeWithoutOutgoing: false
    };
    minimumEdgeConfidence = getDefaultEdgeConfidenceThreshold();
    selectedProvenanceScenarioId = "";

    currentStart = initialWindow.start;
    currentEnd = initialWindow.end;

    recomputeGraphData();
    refreshLinkVisuals();
    refreshNodeVisuals();
    graph3D.cameraPosition(
      { x: 0, y: 0, z: getInitialGraphCameraDistance(originalData.nodes.length) },
      { x: 0, y: 0, z: 0 },
      graphTransitionDuration(800)
    );
    persistCurrentAnalysisSession();
  }

  function clearClique() {
    cliqueNodes = new Set();
    highlightedEdgeIds = new Set();
    refreshLinkVisuals();
    refreshNodeVisuals();
    persistCurrentAnalysisSession(true);
  }

  function zoomIn() {
    const cam = graph3D.camera();
    graph3D.cameraPosition(
      { x: cam.position.x, y: cam.position.y, z: cam.position.length() * 0.75 },
      undefined,
      graphTransitionDuration(300)
    );
  }

  function zoomOut() {
    const cam = graph3D.camera();
    graph3D.cameraPosition(
      { x: cam.position.x, y: cam.position.y, z: cam.position.length() * 1.3 },
      undefined,
      graphTransitionDuration(300)
    );
  }

  function graphTransitionDuration(durationMs: number): number {
    return getGraphTransitionDuration(durationMs, reducedMotionPreference);
  }

  function fitGraphToView() {
    if (!graph3D) return;
    graph3D.zoomToFit(graphTransitionDuration(0), graphViewFitPadding);
    if (data?.nodes?.length) {
      const graphNodes = graph3D.graphData()?.nodes ?? [];
      const camera = graph3D.camera();
      camera.updateMatrixWorld(true);
      let maxAbsScreenX = 0;
      let maxAbsScreenY = 0;
      for (const node of graphNodes) {
        if (!isGraphDisplayNodeVisible(node)) continue;
        const x = Number(node.x);
        const y = Number(node.y);
        const z = Number(node.z);
        if (![x, y, z].every(Number.isFinite)) continue;
        const projected = new THREE.Vector3(x, y, z).project(camera);
        if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y)) continue;
        maxAbsScreenX = Math.max(maxAbsScreenX, Math.abs(projected.x));
        maxAbsScreenY = Math.max(maxAbsScreenY, Math.abs(projected.y));
      }

      const zoomFactor = getGraphFitZoomFactor(maxAbsScreenX, maxAbsScreenY);
      if (zoomFactor > 1) {
        const cameraPosition = camera.position;
        graph3D.cameraPosition(
          {
            x: cameraPosition.x / zoomFactor,
            y: cameraPosition.y / zoomFactor,
            z: cameraPosition.z / zoomFactor
          },
          { x: 0, y: 0, z: 0 },
          graphTransitionDuration(500)
        );
      }
    }
    fitOnEngineStop = graphLayoutRunning;
  }

  // ---------------- ASP ----------------
  // Modalità di enumerazione (solver.cliqueMode):
  // - "maximal": tutte le clique massimali (non estendibili) -> default
  // - "all":     tutte le clique, incluse le sotto-clique (--opt-mode=enum);
  //              è il comportamento con cui sono stati prodotti i CSV in results/
  // - "maximum": solo le clique di cardinalità massima (--opt-mode=optN)
  // Il registro del contratto decide quali valori di solver.cliqueMode sono validi.
  function getCliqueMode(): CliqueMode {
    return resolveCliqueMode(GRAPH_CONFIG.solver?.cliqueMode);
  }

  function buildAppAspFactsFromGraph(
    graphInput: unknown,
    additionalTemporalValues: readonly unknown[] = [],
    options: { includeRawTemporalValues?: boolean } = {}
  ) {
    return buildAspFactsFromGraph(graphInput, extractGroups, {
      compact: true,
      includeEdgeProvenance: false,
      additionalTemporalValues,
      temporalMetricUnits: motifTemporalMetricUnits,
      numericTimeUnit,
      ...options
    });
  }

  function buildAspFactsFromCurrentData(additionalTemporalValues: readonly unknown[] = []) {
    if (!data) return {
      facts: "",
      reverseIndex: {},
      reverseSourceIndex: {},
      reverseEdgeIndex: {},
      reverseGeneratedEdgeIndex: {},
      indexByNodeId: new Map<string, number>(),
      temporalEncoding: createAspTemporalEncoding(additionalTemporalValues, numericTimeUnit)
    };
    const { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, indexByNodeId, temporalEncoding } =
      buildAppAspFactsFromGraph(data, additionalTemporalValues);
    return { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, indexByNodeId, temporalEncoding };
  }

  async function runProvenanceScenarioCliqueComparison() {
    if (solverRunning || !clingoWorker) return;

    closeToolbarMenus();
    clearGraphAnalysisFocus();
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = true;
    lastGraph2DAnalysisKind = "provenanceClique";
    provenanceScenarioAnalysisError = "";
    provenanceScenarioAnalysisProgress = "";
    provenanceScenarioComparison = null;
    provenanceScenarioSelectedGroup = "";
    provenanceScenarioConfidenceThreshold = null;
    provenanceScenarioTimelineWindow = "";
    provenanceScenarioViewFilters = { types: [], groups: [] };

    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      provenanceScenarioAnalysisError = blockingDiagnostic.message;
      return;
    }
    if (graphDirection !== "undirected") {
      provenanceScenarioAnalysisError = "The clique comparison requires an undirected graph.";
      return;
    }
    if (!originalData || !Array.isArray(originalData.nodes) || originalData.nodes.length === 0) {
      provenanceScenarioAnalysisError = "The source graph contains no candidate nodes to compare.";
      return;
    }
    if (provenanceScenarios.length < 2) {
      provenanceScenarioAnalysisError = "Declare at least two provenance scenarios to compare the maximum cliques.";
      return;
    }

    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const scenarioInputs: ScenarioMaximumCliqueInput[] = [];
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    let activeScenarioLabel = "";

    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        provenanceScenarioAnalysisProgress = `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;

        const sourceLinks = filterLinksByProvenanceScenario(originalData.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const candidateNodes = originalData.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const eligibleNodes = selectedGroup
          ? candidateNodes.filter((node: any) => extractGroups(node).includes(selectedGroup))
          : candidateNodes;
        if (eligibleNodes.length === 0) {
          throw new Error(selectedGroup
            ? `The group '${selectedGroup}' contains no visible nodes in this scenario with the current time window and filters.`
            : "This scenario produces no visible nodes with the current time window and filters.");
        }

        const candidateNodeIds = new Set(candidateNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );
        const graphForScenario = {
          ...originalData,
          nodes: candidateNodes,
          links: scenarioLinks
        };
        const { facts, reverseIndex } = buildAppAspFactsFromGraph(graphForScenario);
        const program = buildCliqueProgram("maximum", selectedGroup);
        const fullProgram = `${facts.trim()}\n\n${program.trim()}\n`;
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${timeoutMs} ms has expired`);
        const startedAt = performance.now();
        const result = await callClingo(fullProgram, getCliqueModeOptions("maximum"), remainingMs);
        const timeMs = performance.now() - startedAt;

        if (result?.Result === "ERROR") {
          throw new Error(result.Error || "clingo returned an error");
        }
        if (!hasCompleteOptimalModelEnumeration(result)) {
          throw new Error(`clingo did not prove and complete the enumeration of all optima (${result?.Result ?? "empty response"})`);
        }

        const witnessedCliques = parseWitnessCliques(result?.Call?.[0]?.Witnesses, reverseIndex, 1);
        const maximumCliques = selectMaximumCliques(witnessedCliques);
        if (maximumCliques.length === 0) {
          throw new Error("clingo did not return complete witnesses of optimal cliques");
        }

        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          nodesCount: candidateNodes.length,
          linksCount: scenarioLinks.length,
          timeMs,
          candidateNodeIds: eligibleNodes.map((node: any) => String(node.id)),
          maximumCliques
        });
      }

      provenanceScenarioComparison = summarizeProvenanceScenarioMaximumCliques(
        scenarioInputs,
        provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds"
          ? "finite-exhaustive-worlds"
          : "declared-projections"
      );
      provenanceScenarioSelectedGroup = selectedGroup;
      provenanceScenarioConfidenceThreshold = confidenceThreshold;
      provenanceScenarioTimelineWindow = timelineControlEnabled
        ? currentTimelineLabel
        : "";
      provenanceScenarioViewFilters = getScenarioViewFilterSnapshot();
    } catch (error) {
      provenanceScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      provenanceScenarioAnalysisError =
        `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      provenanceScenarioAnalysisProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runProvenanceScenarioKCoreComparison(request: {
    k: number;
    degreeMode: "undirected" | DirectedKCoreMode;
    group: string;
  }) {
    if (solverRunning || !clingoWorker) return;

    showSolverPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showStructuralPanel = true;
    lastGraph2DAnalysisKind = "provenanceKCore";
    clearStructuralTaskResult();
    clearGraph2DOverlay();
    provenanceKCoreScenarioComparisonError = "";
    provenanceKCoreScenarioComparisonProgress = "";
    provenanceKCoreScenarioComparison = null;

    if (!Number.isSafeInteger(request.k) || request.k < 0) {
      provenanceKCoreScenarioComparisonError = "The value k must be a non-negative integer.";
      return;
    }
    if (provenanceScenarios.length < 2) {
      provenanceKCoreScenarioComparisonError = "The comparison requires at least two declared provenance scenarios.";
      return;
    }
    const requiredCapabilities = getGraphTaskRequirements("kCore", graphDirection) ?? [];
    const requirements = checkGraphTaskRequirements(graphCapabilities, requiredCapabilities);
    if (!requirements.available) {
      provenanceKCoreScenarioComparisonError = requirements.reasons.join("; ");
      return;
    }
    if (graphDirection === "directed" && request.degreeMode !== "in" &&
      request.degreeMode !== "out" && request.degreeMode !== "mutual") {
      provenanceKCoreScenarioComparisonError = "For a directed graph, explicitly choose incoming, outgoing, or mutual degree.";
      return;
    }
    if (graphDirection === "undirected" && request.degreeMode !== "undirected") {
      provenanceKCoreScenarioComparisonError = "An undirected graph requires the undirected k-core mode.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      provenanceKCoreScenarioComparisonError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes?.length) {
      provenanceKCoreScenarioComparisonError = "The source graph contains no candidate nodes to compare.";
      return;
    }

    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const scenarioInputs: Array<{
      scenarioId: string;
      scenarioLabel: string;
      nodesCount: number;
      linksCount: number;
      timeMs: number;
      candidateNodeIds: string[];
      coreNodeIds: string[];
    }> = [];
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    let activeScenarioLabel = "";

    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        provenanceKCoreScenarioComparisonProgress = `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;

        const sourceLinks = filterLinksByProvenanceScenario(originalData.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const candidateNodes = originalData.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const eligibleNodes = request.group
          ? candidateNodes.filter((node: any) => extractGroups(node).includes(request.group))
          : candidateNodes;
        const candidateNodeIds = new Set(candidateNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );
        const graphForScenario = {
          ...originalData,
          nodes: candidateNodes,
          links: scenarioLinks
        };
        const { facts, reverseIndex } = buildAppAspFactsFromGraph(graphForScenario);
        const program = `${facts.trim()}\n\n${buildKCoreProgram(
          request.k,
          request.group,
          false,
          graphDirection,
          graphDirection === "directed" ? request.degreeMode as DirectedKCoreMode : undefined
        )}\n`;
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${timeoutMs} ms has expired`);
        const startedAt = performance.now();
        const result = await callClingo(program, getStructuralSolverOptions("kCore"), remainingMs);
        const timeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          throw new Error(result.Error || "clingo returned an error");
        }
        if (!hasCompleteKCoreScenarioResult(result, eligibleNodes.length)) {
          throw new Error(`clingo did not prove and complete the enumeration of the k-core optimum; status: ${result?.Result ?? "empty response"}`);
        }
        const maximumCoreSets = selectMaximumNodeSets(
          parseWitnessNodeSets(result?.Call?.[0]?.Witnesses, reverseIndex)
        );
        if (maximumCoreSets.length !== 1) {
          throw new Error("The solver did not return the expected unique witness for the k-core.");
        }
        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          nodesCount: candidateNodes.length,
          linksCount: scenarioLinks.length,
          timeMs,
          candidateNodeIds: eligibleNodes.map((node: any) => String(node.id)),
          coreNodeIds: maximumCoreSets[0]
        });
      }

      provenanceKCoreScenarioComparison = summarizeProvenanceScenarioKCores(
        scenarioInputs,
        request.k,
        request.degreeMode,
        provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds"
          ? "finite-exhaustive-worlds"
          : "declared-projections"
      );
      provenanceKCoreScenarioSelectedGroup = request.group;
      provenanceKCoreScenarioConfidenceThreshold = confidenceThreshold;
      provenanceKCoreScenarioTimelineWindow = timelineControlEnabled
        ? currentTimelineLabel
        : "";
      provenanceKCoreScenarioViewFilters = getScenarioViewFilterSnapshot();
    } catch (error) {
      provenanceKCoreScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      provenanceKCoreScenarioComparisonError =
        `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      provenanceKCoreScenarioComparisonProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runProvenanceScenarioKPlexComparison(request: {
    s: number;
    group: string;
    enumerateAllOptima: boolean;
  }) {
    if (solverRunning || !clingoWorker) return;

    showSolverPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showStructuralPanel = true;
    lastGraph2DAnalysisKind = "provenanceKPlex";
    clearStructuralTaskResult();
    clearGraph2DOverlay();
    provenanceKPlexScenarioComparisonError = "";
    provenanceKPlexScenarioComparisonProgress = "";
    provenanceKPlexScenarioComparison = null;

    if (!Number.isSafeInteger(request.s) || request.s < 1) {
      provenanceKPlexScenarioComparisonError = "The value s must be an integer greater than or equal to 1.";
      return;
    }
    if (request.enumerateAllOptima !== true) {
      provenanceKPlexScenarioComparisonError = "To compare node membership, enable the enumeration of all maximum-cardinality s-plexes.";
      return;
    }
    if (provenanceScenarios.length < 2) {
      provenanceKPlexScenarioComparisonError = "The comparison requires at least two declared provenance scenarios.";
      return;
    }
    const requirements = checkGraphTaskRequirements(
      graphCapabilities,
      getGraphTaskRequirements("kPlex") ?? []
    );
    if (!requirements.available) {
      provenanceKPlexScenarioComparisonError = requirements.reasons.join("; ");
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      provenanceKPlexScenarioComparisonError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes?.length) {
      provenanceKPlexScenarioComparisonError = "The source graph contains no candidate nodes to compare.";
      return;
    }

    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const scenarioInputs: ScenarioMaximumKPlexInput[] = [];
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    let activeScenarioLabel = "";

    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        provenanceKPlexScenarioComparisonProgress = `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;

        const sourceLinks = filterLinksByProvenanceScenario(originalData.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const candidateNodes = originalData.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const eligibleNodes = request.group
          ? candidateNodes.filter((node: any) => extractGroups(node).includes(request.group))
          : candidateNodes;
        if (eligibleNodes.length === 0) {
          throw new Error(request.group
            ? `Group '${request.group}' contains no visible nodes in the scenario with the current time window and filters.`
            : "The scenario produces no visible nodes with the current time window and filters.");
        }

        const candidateNodeIds = new Set(candidateNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );
        const graphForScenario = {
          ...originalData,
          nodes: candidateNodes,
          links: scenarioLinks
        };
        const { facts, reverseIndex } = buildAppAspFactsFromGraph(graphForScenario);
        if (!facts.trim()) {
          throw new Error("No ASP facts were generated from the scenario projection.");
        }

        const startedAt = performance.now();
        const search = await searchMaximumKPlexWithAsp(
          request.s,
          eligibleNodes.map((node: any) => String(node.id)),
          scenarioLinks.map((link: any) => ({ source: link.source, target: link.target })),
          request.group,
          true,
          async (plexProgram, modelLimit) => {
            const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
            if (remainingMs <= 0) return { Result: "TIMEOUT" };
            const fullProgram = `${facts.trim()}\n\n${plexProgram.trim()}\n`;
            return normalizeKPlexTimeoutResult(
              await callClingo(fullProgram, [], remainingMs, modelLimit)
            );
          }
        );
        const timeMs = performance.now() - startedAt;
        if (!search.complete || !search.result || search.maximumSize < 1) {
          throw new Error(`clingo did not prove the maximum s-plex within the overall budget; status: ${search.solverStatus ?? "no witness"}`);
        }
        const result = search.result as {
          Models?: { More?: string };
          Call?: Array<{ Witnesses?: unknown }>;
        } | undefined;
        if (result?.Models?.More !== "no") {
          throw new Error("clingo does not confirm that the enumeration of all optimal s-plexes is complete");
        }
        const maximumKPlexes = selectMaximumNodeSets(
          parseWitnessKPlexExplanations(result.Call?.[0]?.Witnesses, reverseIndex)
            .map((witness) => witness.nodeIds)
        );
        if (maximumKPlexes.length === 0 || maximumKPlexes.some((nodeIds) => nodeIds.length !== search.maximumSize)) {
          throw new Error("The ASP proof does not contain all s-plex witnesses at the expected maximum cardinality.");
        }

        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          nodesCount: candidateNodes.length,
          linksCount: scenarioLinks.length,
          timeMs,
          candidateNodeIds: eligibleNodes.map((node: any) => String(node.id)),
          maximumKPlexes
        });
      }

      provenanceKPlexScenarioComparison = summarizeProvenanceScenarioMaximumKPlexes(
        scenarioInputs,
        request.s,
        provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds"
          ? "finite-exhaustive-worlds"
          : "declared-projections"
      );
      provenanceKPlexScenarioSelectedGroup = request.group;
      provenanceKPlexScenarioConfidenceThreshold = confidenceThreshold;
      provenanceKPlexScenarioTimelineWindow = timelineControlEnabled
        ? currentTimelineLabel
        : "";
      provenanceKPlexScenarioViewFilters = getScenarioViewFilterSnapshot();
    } catch (error) {
      provenanceKPlexScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      provenanceKPlexScenarioComparisonError =
        `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      provenanceKPlexScenarioComparisonProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runProvenanceScenarioComponentComparison(request: {
    task: ProvenanceScenarioComponentTask;
    targetNodeId: string;
    group: string;
  }) {
    if (solverRunning || !clingoWorker) return;

    showSolverPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showStructuralPanel = true;
    lastGraph2DAnalysisKind = "provenanceComponent";
    clearStructuralTaskResult();
    clearGraph2DOverlay();
    provenanceComponentScenarioComparisonError = "";
    provenanceComponentScenarioComparisonProgress = "";
    provenanceComponentScenarioComparison = null;

    const allowedTasks: ProvenanceScenarioComponentTask[] = ["components", "weakComponents", "strongComponents"];
    if (!allowedTasks.includes(request.task)) {
      provenanceComponentScenarioComparisonError = "The comparison requires a valid components task.";
      return;
    }
    const targetNodeId = typeof request.targetNodeId === "string" ? normalizeGraphId(request.targetNodeId) : "";
    if (!targetNodeId || !originalData?.nodes?.some((node: any) => normalizeGraphId(String(node.id)) === targetNodeId)) {
      provenanceComponentScenarioComparisonError = "Choose a reference node present in the imported graph.";
      return;
    }
    if (provenanceScenarios.length < 2) {
      provenanceComponentScenarioComparisonError = "The comparison requires at least two declared provenance scenarios.";
      return;
    }

    const requirementName = request.task === "components" ? "connectedComponents" : request.task;
    const requirements = checkGraphTaskRequirements(
      graphCapabilities,
      getGraphTaskRequirements(requirementName) ?? []
    );
    if (!requirements.available) {
      provenanceComponentScenarioComparisonError = requirements.reasons.join("; ");
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      provenanceComponentScenarioComparisonError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes?.length) {
      provenanceComponentScenarioComparisonError = "The source graph contains no nodes to compare.";
      return;
    }

    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const scenarioInputs: Array<{
      scenarioId: string;
      scenarioLabel: string;
      projectedNodeCount: number;
      linksCount: number;
      timeMs: number;
      candidateNodeIds: string[];
      components: string[][];
    }> = [];
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    let activeScenarioLabel = "";

    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        provenanceComponentScenarioComparisonProgress =
          `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;

        const sourceLinks = filterLinksByProvenanceScenario(originalData.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const projectedNodes = originalData.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const eligibleNodes = request.group
          ? projectedNodes.filter((node: any) => extractGroups(node).includes(request.group))
          : projectedNodes;
        const projectedNodeIds = new Set(projectedNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          projectedNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          projectedNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );
        const graphForScenario = {
          ...originalData,
          nodes: projectedNodes,
          links: scenarioLinks
        };
        const { facts, reverseIndex } = buildAppAspFactsFromGraph(graphForScenario);
        const program = request.task === "components"
          ? buildConnectedComponentsProgram(request.group)
          : request.task === "weakComponents"
            ? buildWeaklyConnectedComponentsProgram(request.group)
            : buildStronglyConnectedComponentsProgram(request.group);
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${timeoutMs} ms has expired`);
        const startedAt = performance.now();
        const result = await callClingo(
          `${facts.trim()}\n\n${program}\n`,
          getStructuralSolverOptions(request.task),
          remainingMs
        );
        const timeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          throw new Error(result.Error || "clingo returned an error");
        }
        if (result?.Result !== "SATISFIABLE" || !hasCompleteModelEnumeration(result)) {
          throw new Error(`clingo did not complete the partition enumeration; status: ${result?.Result ?? "empty response"}`);
        }
        const witnesses = result?.Call?.[0]?.Witnesses;
        const components = request.task === "components"
          ? parseWitnessComponents(witnesses, reverseIndex)
          : request.task === "weakComponents"
            ? parseWitnessWeakComponents(witnesses, reverseIndex)
            : parseWitnessStrongComponents(witnesses, reverseIndex);
        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          projectedNodeCount: projectedNodes.length,
          linksCount: scenarioLinks.length,
          timeMs,
          candidateNodeIds: eligibleNodes.map((node: any) => String(node.id)),
          components
        });
      }

      provenanceComponentScenarioComparison = summarizeProvenanceScenarioComponents(
        scenarioInputs,
        request.task,
        targetNodeId,
        provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds"
          ? "finite-exhaustive-worlds"
          : "declared-projections"
      );
      provenanceComponentScenarioSelectedGroup = request.group;
      provenanceComponentScenarioTargetNodeId = targetNodeId;
      provenanceComponentScenarioConfidenceThreshold = confidenceThreshold;
      provenanceComponentScenarioTimelineWindow = timelineControlEnabled
        ? currentTimelineLabel
        : "";
      provenanceComponentScenarioViewFilters = getScenarioViewFilterSnapshot();
    } catch (error) {
      provenanceComponentScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      provenanceComponentScenarioComparisonError =
        `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      provenanceComponentScenarioComparisonProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runProvenanceScenarioDominatingSetComparison(request: {
    candidateGroup: string;
    targetGroup: string;
  }) {
    if (solverRunning || !clingoWorker) return;

    showSolverPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showStructuralPanel = true;
    lastGraph2DAnalysisKind = "provenanceDominatingSet";
    clearStructuralTaskResult();
    clearGraph2DOverlay();
    provenanceDominatingSetScenarioComparisonError = "";
    provenanceDominatingSetScenarioComparisonProgress = "";
    provenanceDominatingSetScenarioComparison = null;
    provenanceDominatingSetScenarioWhyNot = null;

    if (provenanceScenarios.length < 2) {
      provenanceDominatingSetScenarioComparisonError = "The comparison requires at least two declared provenance scenarios.";
      return;
    }
    const requirements = checkGraphTaskRequirements(
      graphCapabilities,
      getGraphTaskRequirements("dominatingSet") ?? []
    );
    if (!requirements.available) {
      provenanceDominatingSetScenarioComparisonError = requirements.reasons.join("; ");
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      provenanceDominatingSetScenarioComparisonError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes?.length) {
      provenanceDominatingSetScenarioComparisonError = "The source graph contains no nodes to compare.";
      return;
    }

    const candidateGroup = typeof request.candidateGroup === "string" ? request.candidateGroup : "";
    const targetGroup = typeof request.targetGroup === "string" ? request.targetGroup : "";
    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const scenarioInputs: Array<{
      scenarioId: string;
      scenarioLabel: string;
      projectedNodeCount: number;
      projectedNodeIds: string[];
      candidateNodeIds: string[];
      targetNodeIds: string[];
      linksCount: number;
      timeMs: number;
      minimumDominatingSets: string[][];
    }> = [];
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    let activeScenarioLabel = "";

    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        provenanceDominatingSetScenarioComparisonProgress =
          `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;

        const sourceLinks = filterLinksByProvenanceScenario(originalData.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const projectedNodes = originalData.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const projectedNodeIds = new Set(projectedNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          projectedNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          projectedNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );
        const candidateNodes = candidateGroup
          ? projectedNodes.filter((node: any) => extractGroups(node).includes(candidateGroup))
          : projectedNodes;
        const targetNodes = targetGroup
          ? projectedNodes.filter((node: any) => extractGroups(node).includes(targetGroup))
          : projectedNodes;
        const graphForScenario = { ...originalData, nodes: projectedNodes, links: scenarioLinks };
        const { facts, reverseIndex } = buildAppAspFactsFromGraph(graphForScenario);
        const program = buildMinimumDominatingSetProgram(candidateGroup, targetGroup);
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${timeoutMs} ms has expired`);
        const startedAt = performance.now();
        const result = await callClingo(
          `${facts.trim()}\n\n${program}\n`,
          getStructuralSolverOptions("dominatingSet", true),
          remainingMs
        );
        const timeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          throw new Error(result.Error || "clingo returned an error");
        }
        if (result?.Result === "UNSATISFIABLE") {
          const remainingWhyNotMs = getRemainingSolverBudgetMs(deadline, performance.now());
          if (remainingWhyNotMs <= 0) {
            throw new Error("coverage is impossible, but the shared budget ran out before the why-not certificate");
          }
          const whyNotProgram = buildDominatingSetFeasibilityProgram(candidateGroup, targetGroup);
          const whyNotResult = await callClingo(
            `${facts.trim()}\n\n${whyNotProgram}\n`,
            [],
            remainingWhyNotMs
          );
          if (whyNotResult?.Result !== "SATISFIABLE") {
            throw new Error(`coverage is impossible, but the why-not certificate was not completed (${whyNotResult?.Result ?? "empty response"})`);
          }
          const certificate = parseDominatingSetFeasibilityCertificate(
            whyNotResult?.Call?.[0]?.Witnesses,
            reverseIndex
          );
          if (!certificate) {
            throw new Error("coverage is impossible, but the solver returned no interpretable why-not certificate");
          }

          const expectedUncoverableTargetIds = verifyDominatingSetFeasibilityCertificate(
            certificate,
            candidateNodes.map((node: any) => String(normalizeGraphId(node.id))),
            targetNodes.map((node: any) => String(normalizeGraphId(node.id))),
            scenarioLinks.map((link: any) => [
              String(normalizeGraphId(getLinkEndId(link.source))),
              String(normalizeGraphId(getLinkEndId(link.target)))
            ] as [string, string])
          );
          if (!expectedUncoverableTargetIds) {
            throw new Error("the ASP why-not certificate does not match the independent scenario check and was discarded");
          }

          provenanceDominatingSetScenarioWhyNot = {
            scenarioId: String(scenario.id),
            scenarioLabel: activeScenarioLabel,
            scenarioSources: Array.isArray(scenario.sources) ? scenario.sources.map(String) : [],
            uncoverableTargetNodeIds: expectedUncoverableTargetIds,
            candidateGroup,
            targetGroup,
            confidenceThreshold,
            timelineWindow: timelineControlEnabled ? currentTimelineLabel : "",
            viewFilters: getScenarioViewFilterSnapshot()
          };
          throw new Error(`the combination of candidates and target nodes admits no complete coverage; ${expectedUncoverableTargetIds.length} target nodes cannot be covered in the scenario`);
        }
        if (result?.Result !== "OPTIMUM FOUND") {
          throw new Error(`clingo did not prove all optima; status: ${result?.Result ?? "empty response"}`);
        }
        if (result?.Models?.More !== "no") {
          throw new Error("the enumeration of optimal dominating sets is incomplete");
        }
        const explanations = parseWitnessDominatingSetExplanations(result?.Call?.[0]?.Witnesses, reverseIndex);
        const minimumDominatingSets = selectMinimumNodeSets(explanations.map(({ nodeIds }) => nodeIds));
        if (minimumDominatingSets.length === 0) {
          throw new Error("clingo returned no interpretable optimal-coverage witnesses");
        }

        const candidateNodeIds = new Set<string>(candidateNodes.map((node: any) => normalizeGraphId(node.id)));
        const targetNodeIds = new Set<string>(targetNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinkPairs = scenarioLinks.map((link: any) => [
          normalizeGraphId(getLinkEndId(link.source)),
          normalizeGraphId(getLinkEndId(link.target))
        ] as [string, string]);
        const areAdjacent = (left: string, right: string) => scenarioLinkPairs.some(([source, target]) =>
          (source === left && target === right) || (source === right && target === left)
        );
        for (const explanation of explanations) {
          const selected = new Set(explanation.nodeIds);
          if ([...selected].some((nodeId) => !candidateNodeIds.has(nodeId))) {
            throw new Error("an ASP witness contains nodes outside the candidate domain");
          }
          const coveredTargets = new Set<string>();
          for (const [targetId, coveringId] of explanation.coveragePairs) {
            if (!targetNodeIds.has(targetId) || !selected.has(coveringId) ||
              (targetId !== coveringId && !areAdjacent(targetId, coveringId))) {
              throw new Error("an ASP witness contains a coverage pair that is invalid in the projection");
            }
            coveredTargets.add(targetId);
          }
          if (coveredTargets.size !== targetNodeIds.size ||
            [...targetNodeIds].some((nodeId) => !coveredTargets.has(nodeId))) {
            throw new Error("an ASP witness does not exactly cover all target nodes");
          }
        }

        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          projectedNodeCount: projectedNodes.length,
          projectedNodeIds: projectedNodes.map((node: any) => normalizeGraphId(node.id)),
          candidateNodeIds: candidateNodes.map((node: any) => normalizeGraphId(node.id)),
          targetNodeIds: targetNodes.map((node: any) => normalizeGraphId(node.id)),
          linksCount: scenarioLinks.length,
          timeMs,
          minimumDominatingSets
        });
      }

      provenanceDominatingSetScenarioComparison = summarizeProvenanceScenarioDominatingSets(
        scenarioInputs,
        candidateGroup,
        targetGroup,
        provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds"
          ? "finite-exhaustive-worlds"
          : "declared-projections"
      );
      provenanceDominatingSetScenarioCandidateGroup = candidateGroup;
      provenanceDominatingSetScenarioTargetGroup = targetGroup;
      provenanceDominatingSetScenarioConfidenceThreshold = confidenceThreshold;
      provenanceDominatingSetScenarioTimelineWindow = timelineControlEnabled
        ? currentTimelineLabel
        : "";
      provenanceDominatingSetScenarioViewFilters = getScenarioViewFilterSnapshot();
    } catch (error) {
      provenanceDominatingSetScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      provenanceDominatingSetScenarioComparisonError =
        `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      provenanceDominatingSetScenarioComparisonProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  function initializeClingoWorker() {
    if (!solverEnabled) return;
    clingoWorkerLease?.release();
    clingoWorkerLease = clingoWorkerClient.acquire(
      `${base}/clingo/clingo-memory.worker.js`,
      `${base}/clingo/clingo.wasm`,
      (status) => {
        clingoWorkerStatus = status;
      }
    );
    clingoWorker = clingoWorkerLease.worker;
  }

  function restartClingoWorker() {
    clingoInvocationTiming = null;
    clingoInvocationStats = null;
    if (!clingoWorkerLease) {
      initializeClingoWorker();
      return;
    }
    clingoWorkerLease.restart();
    clingoWorker = clingoWorkerLease.worker;
  }

  // Invia un programma al worker e attende il risultato JSON di clingo.
  // Le task combinatorie usano un limite esterno che può terminare il worker WASM.
  function callClingo(
    program: string,
    options: string[],
    timeoutMs = 0,
    modelLimit = 0,
    signal?: AbortSignal
  ): Promise<any> {
    if (signal?.aborted) return Promise.resolve({ Result: "CANCELLED" });
    if (showClingoTimingDiagnostics) clingoInvocationTiming = null;
    if (showClingoSolverStatsDiagnostics) clingoInvocationStats = null;
    const programSizeError = getClingoWasmProgramSizeError(program);
    if (programSizeError) {
      return Promise.resolve({ Result: "ERROR", Error: programSizeError });
    }
    return new Promise((resolve) => {
      const worker = clingoWorkerLease?.worker ?? clingoWorker;
      const readiness = clingoWorkerLease?.readiness;
      if (!worker) {
        resolve({ Result: "ERROR", Error: "Clingo worker not initialized." });
        return;
      }
      if (!readiness) {
        resolve({ Result: "ERROR", Error: "Clingo worker not initialized." });
        return;
      }

      let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
      let settled = false;
      const cleanup = () => {
        worker.removeEventListener("message", onMessage);
        worker.removeEventListener("error", onError);
        signal?.removeEventListener("abort", onAbort);
        if (timeoutHandle) clearTimeout(timeoutHandle);
      };
      const finish = (result: any) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(result);
      };

      const postRunRequest = () => {
        if (settled) return;
        if (clingoWorker !== worker || !readiness.isReady()) {
          finish({ Result: "ERROR", Error: "Clingo worker not ready or initialization failed." });
          return;
        }
        try {
          worker.postMessage({
            type: "run",
            args: [program, modelLimit, getClingoInvocationOptions(options, showClingoSolverStatsDiagnostics)]
          });
        } catch (error) {
          finish({
            Result: "ERROR",
            Error: error instanceof Error ? error.message : String(error)
          });
        }
      };

      const onMessage = (e: MessageEvent) => {
        const msg = e.data;

        // La risposta a "init" è null: non è il risultato di questo run.
        if (!msg || typeof msg !== "object" || !("Result" in msg)) return;

        clingoInvocationTiming = showClingoTimingDiagnostics
          ? parseClingoInvocationTiming(msg)
          : null;
        clingoInvocationStats = showClingoSolverStatsDiagnostics
          ? parseClingoInvocationStats(msg)
          : null;

        const reportedMemory = msg.KliqueDiagnostics?.wasmLinearMemory;
        workerWasmMemoryStats = reportedMemory &&
          Number.isSafeInteger(reportedMemory.currentBytes) && reportedMemory.currentBytes >= 0 &&
          Number.isSafeInteger(reportedMemory.peakBytes) && reportedMemory.peakBytes >= reportedMemory.currentBytes &&
          typeof reportedMemory.peakReliable === "boolean"
          ? {
              currentBytes: reportedMemory.currentBytes,
              peakBytes: reportedMemory.peakBytes,
              peakReliable: reportedMemory.peakReliable
            }
          : null;

        finish(msg);
        if (msg.Result === "ERROR" && clingoWorker === worker) {
          // A WASM trap can arrive as a normal ERROR result without a Worker error event.
          restartClingoWorker();
        }
      };

      const onError = (e: ErrorEvent) => {
        finish({ Result: "ERROR", Error: e.message || "clingo worker error." });
        if (clingoWorker === worker) {
          restartClingoWorker();
        }
      };

      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        if (clingoWorker === worker) restartClingoWorker();
        resolve({ Result: "CANCELLED" });
      };

      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", onError);
      signal?.addEventListener("abort", onAbort, { once: true });
      if (signal?.aborted) {
        onAbort();
        return;
      }

      if (timeoutMs > 0) {
        timeoutHandle = setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          if (clingoWorker === worker) {
            restartClingoWorker();
          }
          resolve({
            Result: "ERROR",
            Error: `Time limit exceeded (${Math.ceil(timeoutMs / 1000)} s): the computation was stopped before the complete result. Reduce the graph or raise the time limit in the advanced options.`
          });
        }, timeoutMs);
      }

      void readiness.waitUntilSettled().then(postRunRequest);
    });
  }

  async function runMaximumClique() {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    clearStructuralTaskResult();
    solverStats = { ...solverStats, completionLabel: undefined };

    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      solverError = blockingDiagnostic.message;
      showSolverPanel = true;
      return;
    }

    highlightedEdgeIds = new Set();
    cliqueSupportingEdgesByKey = {};
    refreshLinkVisuals();

    if (graphDirection === "directed") {
      solverError = "The current clique search requires an undirected graph. Declare an explicit undirected projection before starting the solver.";
      showSolverPanel = true;
      return;
    }

    if (!data || !data.nodes?.length) {
      console.warn("⚠️ No visible nodes. Aborting clique computation.");
      return;
    }

    if (selectedGroup && !data.nodes.some((node: any) => extractGroups(node).includes(selectedGroup))) {
      solverError = "The selected group contains no nodes in the current projection. Change the projection filters or choose a visible group.";
      showSolverPanel = true;
      return;
    }

    const { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, reverseGeneratedEdgeIndex } = buildAspFactsFromCurrentData();

    if (!facts.trim()) {
      console.warn("⚠️ No facts generated. Aborting.");
      return;
    }

    const mode = getCliqueMode();
    const explainCliqueSupports = GRAPH_CONFIG.solver?.explainCliqueSupports === true;
    const program = buildCliqueProgram(mode, selectedGroup, {
      enabled: explainCliqueSupports,
      includeEdgeRecords: graphSchemaVersion === 2
    });
    const fullProgram = facts.trim() + "\n\n" + program.trim() + "\n";
    const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);

    cliqueMembershipDiagnosis = null;
    cliqueMembershipDiagnosisTargetNodeId = null;
    cliqueMembershipDiagnosisError = "";
    solverRunning = true;
    solverError = "";

    const t0 = performance.now();
    const result = await callClingo(fullProgram, getCliqueModeOptions(mode), taskTimeoutMs);
    const t1 = performance.now();

    solverRunning = false;

    const enumerationComplete = mode === "maximum"
      ? hasCompleteOptimalModelEnumeration(result)
      : hasCompleteModelEnumeration(result);
    if (!enumerationComplete) {
      const status = result?.Result ?? "empty response";
      const modelCompleteness = result?.Models?.More === "yes"
        ? "clingo reports further models that were not returned"
        : "clingo does not confirm that the models are exhausted";
      solverError = result?.Result === "ERROR"
        ? result.Error || "clingo error"
        : mode === "maximum"
          ? `The maximum clique search is not complete (${status}; ${modelCompleteness}). Partial results are not shown as the list of optima.`
          : `The clique enumeration is not complete (${status}; ${modelCompleteness}). Partial results are not shown.`;
      maximumCliques = [];
      maximumCliqueMembershipCliques = [];
      allCliques = [];
      cliqueSupportingEdgesByKey = {};
      solverStats = {
        totalCliques: 0,
        maxSize: 0,
        histogram: new Map<number, number>(),
        timeMs: t1 - t0,
        nodesCount: data.nodes.length,
        linksCount: data.links.length,
        periodLabel: timelineControlEnabled ? currentTimelineLabel : undefined,
        cliqueMode: mode,
        completionLabel: undefined,
        selectedGroup
      };
      cliqueNodes = new Set();
      refreshNodeVisuals();
      showSolverPanel = true;
      persistCurrentAnalysisSession(false, true);
      return;
    }

    let foundCliques: string[][] = [];
    let allCliqueWitnesses: string[][] = [];

    if (result?.Result === "ERROR") {
      console.error("❌ CLINGO ERROR:", result.Error);
      solverError = result.Error || "clingo worker error.";
    } else if (!explainCliqueSupports) {
      allCliqueWitnesses = parseWitnessCliques(result?.Call?.[0]?.Witnesses, reverseIndex, 1);
      foundCliques = allCliqueWitnesses.filter((clique) => clique.length >= 3);
    } else {
      const cliqueResults = parseWitnessCliqueResults(
        result?.Call?.[0]?.Witnesses,
        reverseIndex,
        reverseSourceIndex,
        reverseEdgeIndex,
        reverseGeneratedEdgeIndex,
        1
      );
      allCliqueWitnesses = cliqueResults.map((clique) => clique.nodeIds);
      foundCliques = allCliqueWitnesses.filter((clique) => clique.length >= 3);
      cliqueSupportingEdgesByKey = Object.fromEntries(cliqueResults.map((clique) => [
        getCliqueSignature(clique.nodeIds),
        clique.supportingEdges
      ]));
    }

    allCliqueWitnesses.sort((a, b) => b.length - a.length);
    foundCliques.sort((a, b) => b.length - a.length);
    const maxCliqueMembership = selectMaximumCliques(allCliqueWitnesses);
    const maxCliques = selectMaximumCliques(foundCliques);
    const maxSize = maxCliqueMembership[0]?.length ?? 0;

    // In modalità "maximum" clingo stampa anche i modelli intermedi non ottimi.
    if (mode === "maximum") {
      foundCliques = maxCliques;
    }

    const hist = new Map<number, number>();
    for (const c of foundCliques) {
      hist.set(c.length, (hist.get(c.length) ?? 0) + 1);
    }

    console.log(
      `🟢 [CLIQUE] mode=${mode}${selectedGroup ? ` group=${selectedGroup}` : ""}: ` +
      `${foundCliques.length} cliques, max size ${maxSize}, ${(t1 - t0).toFixed(1)} ms`
    );

    maximumCliques = maxCliques;
    maximumCliqueMembershipCliques = maxCliqueMembership;
    allCliques = foundCliques;

    solverStats = {
      totalCliques: foundCliques.length,
      maxSize,
      histogram: hist,
      timeMs: t1 - t0,
      nodesCount: data.nodes.length,
      linksCount: data.links.length,
      periodLabel: timelineControlEnabled ? currentTimelineLabel : undefined,
      cliqueMode: mode,
      completionLabel: mode === "maximum"
        ? "Optimum proven · all maximum cliques enumerated"
        : mode === "maximal"
          ? "Complete enumeration · maximal cliques"
          : "Complete enumeration · all cliques",
      selectedGroup
    };

    showSolverPanel = true;
    highlightCliqueResult(maxCliques[0] ?? []);
    persistCurrentAnalysisSession(false, true);
  }

  /** Highlight a clique with its supporting edges; used for the first result and for clicks. */
  function highlightCliqueResult(clique: string[]) {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const supportingEdges = cliqueSupportingEdgesByKey[getCliqueSignature(clique)] ?? [];
    highlightedEdgeIds = new Set(supportingEdges.map((edge) => getStructuralEdgeIdentity({
      source: edge.sourceNodeId,
      target: edge.targetNodeId,
      sourceId: edge.edgeId
    })));
    refreshLinkVisuals();
    cliqueNodes = new Set(clique);
    if (clique.length > 0) selectWitnessRoot(clique);
    refreshNodeVisuals();
  }

  async function explainMaximumCliqueMembership(targetNodeId: string) {
    if (solverRunning || !clingoWorker || !data || !targetNodeId || solverStats.maxSize < 1) return;
    clearGraph2DOverlay();
    cliqueMembershipDiagnosisTargetNodeId = targetNodeId;
    cliqueMembershipDiagnosis = null;
    cliqueMembershipDiagnosisError = "";
    if (graphDirection === "directed") {
      cliqueMembershipDiagnosisError = "The clique diagnosis requires an undirected projection.";
      return;
    }

    const analyzedGroup = solverStats.selectedGroup;
    const asp = buildAspFactsFromCurrentData();
    const targetIndex = asp.indexByNodeId.get(targetNodeId);
    const candidateNodeIds = data.nodes
      .filter((node: any) => !analyzedGroup || extractGroups(node).includes(analyzedGroup))
      .map((node: any) => String(node.id));
    if (targetIndex === undefined || !candidateNodeIds.includes(targetNodeId)) {
      cliqueMembershipDiagnosisError = "The selected node does not belong to the analyzed group.";
      return;
    }

    const edgeRecords: CliqueMembershipEdgeRecord[] = data.links.flatMap((link: any) => {
      const sourceNodeId = normalizeGraphId(getGraphEndpointId(link.source));
      const targetNodeId = normalizeGraphId(getGraphEndpointId(link.target));
      if (!candidateNodeIds.includes(sourceNodeId) || !candidateNodeIds.includes(targetNodeId)) return [];
      const edgeId = String(link.sourceId ?? link.analysis?.id ?? "").trim();
      return [{
        sourceNodeId,
        targetNodeId,
        ...(edgeId ? { edgeId } : {}),
        ...(edgeId && link.sourceIdGenerated === true ? { edgeIdGenerated: true } : {})
      }];
    });

    const program = [
      asp.facts.trim(),
      buildCliqueProgram("maximum", analyzedGroup),
      buildCliqueRequiredNodeConstraint(targetIndex)
    ].filter(Boolean).join("\n\n") + "\n";

    cliqueMembershipDiagnosisRunning = true;
    solverRunning = true;
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    try {
      const result = await callClingo(program, ["--opt-mode=opt"], timeoutMs);
      if (result?.Result === "ERROR") {
        throw new Error(result.Error || "clingo error during the clique diagnosis.");
      }
      cliqueMembershipDiagnosis = parseCliqueMaximumMembershipDiagnosis(result, {
        reverseIndex: asp.reverseIndex,
        candidateNodeIds,
        edgeRecords,
        targetNodeId,
        globalMaximumSize: solverStats.maxSize
      });
    } catch (error) {
      cliqueMembershipDiagnosisError = error instanceof Error
        ? error.message
        : "The ASP clique diagnosis is not available.";
    } finally {
      cliqueMembershipDiagnosisRunning = false;
      solverRunning = false;
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function explainMaximumKPlexMembership(targetNodeId: string) {
    if (solverRunning || !clingoWorker || !data || structuralStats?.task !== "kPlex" ||
      structuralResults.length === 0 || !targetNodeId) return;

    clearGraph2DOverlay();
    structuralKPlexMembershipDiagnosis = null;
    structuralKPlexMembershipDiagnosisTargetNodeId = targetNodeId;
    structuralKPlexMembershipDiagnosisError = "";
    structuralKPlexMembershipDiagnosisTimeMs = undefined;

    if (graphDirection !== "undirected") {
      structuralKPlexMembershipDiagnosisError = "The maximum s-plex diagnosis requires an undirected projection.";
      return;
    }
    if (!Number.isSafeInteger(structuralParameter) || structuralParameter < 1) {
      structuralKPlexMembershipDiagnosisError = "The s-plex parameter s is not valid.";
      return;
    }

    const candidateNodeIds = data.nodes
      .filter((node: any) => !selectedStructuralGroup || extractGroups(node).includes(selectedStructuralGroup))
      .map((node: any) => String(node.id));
    if (!candidateNodeIds.includes(targetNodeId)) {
      structuralKPlexMembershipDiagnosisError = "The selected node does not belong to the analyzed projection or group.";
      return;
    }

    const asp = buildAspFactsFromCurrentData();
    const targetIndex = asp.indexByNodeId.get(targetNodeId);
    const globalMaximumSize = Math.max(...structuralResults.map((nodeIds) => nodeIds.length));
    if (targetIndex === undefined || globalMaximumSize < 1 || structuralStats.parameter !== structuralParameter) {
      structuralKPlexMembershipDiagnosisError = "The current maximum result does not match the selected criteria.";
      return;
    }
    const candidateSet = new Set(candidateNodeIds);
    const edgeRecords = data.links.flatMap((link: any) => {
      const sourceNodeId = normalizeGraphId(getGraphEndpointId(link.source));
      const targetNodeId = normalizeGraphId(getGraphEndpointId(link.target));
      return candidateSet.has(sourceNodeId) && candidateSet.has(targetNodeId)
        ? [{ sourceNodeId, targetNodeId }]
        : [];
    });
    const program = [
      asp.facts.trim(),
      buildMaximumKPlexProgram(structuralParameter, selectedStructuralGroup),
      buildKPlexRequiredNodeConstraint(targetIndex)
    ].filter(Boolean).join("\n\n") + "\n";

    const startedAt = performance.now();
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    structuralKPlexMembershipDiagnosisRunning = true;
    solverRunning = true;
    try {
      const result = await callClingo(program, ["--opt-mode=opt"], timeoutMs);
      if (result?.Result === "ERROR") {
        throw new Error(result.Error || "clingo error during the s-plex membership diagnosis.");
      }
      structuralKPlexMembershipDiagnosis = parseKPlexMaximumMembershipDiagnosis(result, {
        reverseIndex: asp.reverseIndex,
        candidateNodeIds,
        edgeRecords,
        targetNodeId,
        s: structuralParameter,
        globalMaximumSize
      });
      structuralKPlexMembershipDiagnosisTimeMs = performance.now() - startedAt;
    } catch (error) {
      structuralKPlexMembershipDiagnosisError = error instanceof Error
        ? error.message
        : "The ASP s-plex membership diagnosis is not available.";
    } finally {
      structuralKPlexMembershipDiagnosisRunning = false;
      solverRunning = false;
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function searchKPlexMaximumMembershipCounterfactual(targetNodeId: string) {
    if (solverRunning || !clingoWorker || !data || structuralStats?.task !== "kPlex" || !targetNodeId) return;
    clearGraph2DOverlay();
    const requestId = ++structuralKPlexMembershipCounterfactualRequestId;
    const requestedParameter = structuralParameter;
    const requestedGroup = selectedStructuralGroup;
    structuralKPlexMembershipCounterfactual = null;
    structuralKPlexMembershipCounterfactualError = "";
    structuralKPlexMembershipCounterfactualTimeMs = undefined;
    structuralKPlexMembershipCounterfactualCandidateCount = 0;

    if (graphDirection !== "undirected") {
      structuralKPlexMembershipCounterfactualError = "The counterfactual membership analysis requires an undirected projection.";
      return;
    }
    if (!Number.isSafeInteger(structuralParameter) || structuralParameter < 1 ||
      structuralStats.parameter !== structuralParameter) {
      structuralKPlexMembershipCounterfactualError = "The s-plex parameter s does not match the current analysis.";
      return;
    }
    if (!Array.isArray(motifCounterfactualEdgeAdditions) || motifCounterfactualEdgeAdditions.length === 0) {
      structuralKPlexMembershipCounterfactualError = "Add candidate edges with source, target and cost in Data and configuration.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      structuralKPlexMembershipCounterfactualError = blockingDiagnostic.message;
      return;
    }

    const candidateNodeIds = data.nodes
      .filter((node: any) => !selectedStructuralGroup || extractGroups(node).includes(selectedStructuralGroup))
      .map((node: any) => String(node.id));
    if (!candidateNodeIds.includes(targetNodeId)) {
      structuralKPlexMembershipCounterfactualError = "The selected node does not belong to the analyzed projection or group.";
      return;
    }

    structuralKPlexMembershipCounterfactualRunning = true;
    solverRunning = true;
    const startedAt = performance.now();
    try {
      const { facts, reverseEdgeIndex, reverseIndex, indexByNodeId } = buildAspFactsFromCurrentData();
      if (!facts.trim()) throw new Error("The current projection produced no ASP facts.");
      const targetIndex = indexByNodeId.get(targetNodeId);
      if (targetIndex === undefined) throw new Error("The selected node is not recognized in the current projection.");
      const { candidatesForCohort, excludedCandidateCount } = resolveStructuralCounterfactualCandidates(
        candidateNodeIds,
        reverseEdgeIndex,
        indexByNodeId
      );
      structuralKPlexMembershipCounterfactualCandidateCount = candidatesForCohort.length;
      if (candidatesForCohort.length > MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES) {
        throw new RangeError(
          `${candidatesForCohort.length} candidate edges are eligible (${excludedCandidateCount} excluded from the projection); the current limit is ${MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES}. Reduce the number of candidates or filter the graph.`
        );
      }

      const candidateSet = new Set(candidateNodeIds);
      const observedEdgeRecords = (data.links as any[]).flatMap((link) => {
        const sourceNodeId = normalizeGraphId(getGraphEndpointId(link.source));
        const targetNodeId = normalizeGraphId(getGraphEndpointId(link.target));
        return candidateSet.has(sourceNodeId) && candidateSet.has(targetNodeId)
          ? [{ sourceNodeId, targetNodeId }]
          : [];
      });
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      const deadline = performance.now() + taskTimeoutMs;
      const runWithinBudget = async (program: string, options: string[] = []) => {
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) {
          throw new Error(`the overall budget of ${taskTimeoutMs} ms has expired; the partial result was discarded.`);
        }
        const result = await callClingo(program, options, remainingMs);
        if (result?.Result === "ERROR") throw new Error(result.Error || "clingo worker error.");
        if (result?.Result === "CANCELLED" || result?.Result === "UNKNOWN") {
          throw new Error(`the solver stopped in state ${result.Result}; no partial result was kept.`);
        }
        return result;
      };

      const outcome = await searchMinimumCostKPlexMaximumMembershipCounterfactual({
        s: requestedParameter,
        targetNodeId,
        candidates: candidatesForCohort,
        solveSelection: (program) => runWithinBudget(program, ["--opt-mode=opt"]),
        evaluateGraph: async (selectedCandidates) => {
          const additionFacts = selectedCandidates.flatMap(({ sourceNode, targetNode }) => [
            `edge(${sourceNode},${targetNode}).`,
            `edge(${targetNode},${sourceNode}).`
          ]).join("\n");
          const graphFacts = [facts.trim(), additionFacts].filter(Boolean).join("\n\n");
          const maximumProgram = buildMaximumKPlexProgram(requestedParameter, requestedGroup);
          const globalResult = await runWithinBudget(`${graphFacts}\n\n${maximumProgram}\n`, ["--opt-mode=opt"]);
          const targetResult = await runWithinBudget(
            `${graphFacts}\n\n${maximumProgram}\n${buildKPlexRequiredNodeConstraint(targetIndex)}\n`,
            ["--opt-mode=opt"]
          );
          return {
            globalResult,
            targetResult,
            reverseIndex,
            candidateNodeIds,
            edgeRecords: [
              ...observedEdgeRecords,
              ...selectedCandidates.map(({ sourceNodeId, targetNodeId: targetEndpointId }) => ({
                sourceNodeId,
                targetNodeId: targetEndpointId
              }))
            ]
          };
        }
      });
      if (requestId === structuralKPlexMembershipCounterfactualRequestId) {
        structuralKPlexMembershipCounterfactual = outcome;
        structuralKPlexMembershipCounterfactualTimeMs = performance.now() - startedAt;
      }
    } catch (error) {
      if (requestId === structuralKPlexMembershipCounterfactualRequestId) {
        structuralKPlexMembershipCounterfactual = null;
      structuralKPlexMembershipCounterfactualError = getUserFacingConfigurationError(
        error,
        "The candidate-edge configuration is not valid. In Data and configuration, check the ID, linked nodes, type and cost."
      ) || "The s-plex membership search is not available.";
        structuralKPlexMembershipCounterfactualTimeMs = performance.now() - startedAt;
      }
    } finally {
      if (requestId === structuralKPlexMembershipCounterfactualRequestId) {
        structuralKPlexMembershipCounterfactualRunning = false;
      }
      solverRunning = false;
      persistCurrentAnalysisSession(false, true);
    }
  }

  function clearStructuralTaskResult() {
    clearProvenanceKCoreScenarioComparison();
    clearProvenanceKPlexScenarioComparison();
    clearProvenanceComponentScenarioComparison();
    structuralError = "";
    structuralOutcomeMessage = "";
    structuralResults = [];
    clearKPlexCounterfactual();
    clearKCoreCounterfactual();
    clearKCoreMembershipCounterfactual();
    clearTypedPathCounterfactual();
    structuralKPlexMissingPairsBySetKey = {};
    structuralKPlexMaximalityBySetKey = {};
    structuralKPlexMembershipDiagnosisTargetNodeId = "";
    structuralKCoreSupportBySetKey = {};
    structuralKCorePeelingBySetKey = {};
    structuralKCoreNumbers = null;
    structuralKCoreProfileTimeMs = undefined;
    structuralDominatingSetSupportBySetKey = {};
    structuralDominatingSetUncoverableTargetNodeIds = [];
    structuralSeparatorReachableBySetKey = {};
    structuralSeparatorRemovalCostById = {};
    structuralPathEdgeIdsByStep = [];
    structuralPathCommonTimeValue = undefined;
    structuralPathStartTimeValuesByStep = [];
    structuralPathMinimality = undefined;
    structuralPathNoRouteCertificate = undefined;
    structuralTypedPathNoRouteCertificate = undefined;
    structuralCommunityPartitions = [];
    structuralCommunityTopologyCounterfactual = null;
    structuralCommunityTopologyCounterfactualError = "";
    structuralCommunityTopologyCounterfactualRunning = false;
    structuralCommunityTopologyCounterfactualTimeMs = undefined;
    structuralCommunityConstraintDiagnoses = [];
    structuralCommunityConstraintDiagnosisError = "";
    structuralCommunityConstraintDiagnosesAllEnumerated = false;
    structuralEdgeSourceIdById = {};
    structuralEdgeSourceIdentityById = buildEdgeSourceIdentityByIdentity(originalData?.links ?? []);
    structuralStats = null;
    highlightedEdgeIds = new Set();
    cliqueNodes = new Set();
    clearKPlexMaximumMembershipDiagnosis();
    refreshLinkVisuals();
    refreshNodeVisuals();
  }

  function clearKPlexMaximumMembershipDiagnosis() {
    structuralKPlexMembershipCounterfactualRequestId += 1;
    structuralKPlexMembershipDiagnosis = null;
    structuralKPlexMembershipDiagnosisRunning = false;
    structuralKPlexMembershipDiagnosisError = "";
    structuralKPlexMembershipDiagnosisTimeMs = undefined;
    structuralKPlexMembershipCounterfactual = null;
    structuralKPlexMembershipCounterfactualRunning = false;
    structuralKPlexMembershipCounterfactualError = "";
    structuralKPlexMembershipCounterfactualTimeMs = undefined;
    structuralKPlexMembershipCounterfactualCandidateCount = 0;
  }

  function clearProvenanceKCoreScenarioComparison() {
    provenanceKCoreScenarioComparison = null;
    provenanceKCoreScenarioComparisonProgress = "";
    provenanceKCoreScenarioComparisonError = "";
    provenanceKCoreScenarioSelectedGroup = "";
    provenanceKCoreScenarioConfidenceThreshold = null;
    provenanceKCoreScenarioTimelineWindow = "";
    provenanceKCoreScenarioViewFilters = { types: [], groups: [] };
  }

  function clearProvenanceKPlexScenarioComparison() {
    provenanceKPlexScenarioComparison = null;
    provenanceKPlexScenarioComparisonProgress = "";
    provenanceKPlexScenarioComparisonError = "";
    provenanceKPlexScenarioSelectedGroup = "";
    provenanceKPlexScenarioConfidenceThreshold = null;
    provenanceKPlexScenarioTimelineWindow = "";
    provenanceKPlexScenarioViewFilters = { types: [], groups: [] };
  }

  function clearProvenanceComponentScenarioComparison() {
    provenanceComponentScenarioComparison = null;
    provenanceComponentScenarioComparisonProgress = "";
    provenanceComponentScenarioComparisonError = "";
    provenanceComponentScenarioSelectedGroup = "";
    provenanceComponentScenarioConfidenceThreshold = null;
    provenanceComponentScenarioTimelineWindow = "";
    provenanceComponentScenarioViewFilters = { types: [], groups: [] };
  }

  function clearProvenanceDominatingSetScenarioComparison() {
    provenanceDominatingSetScenarioComparison = null;
    provenanceDominatingSetScenarioComparisonProgress = "";
    provenanceDominatingSetScenarioComparisonError = "";
    provenanceDominatingSetScenarioWhyNot = null;
    provenanceDominatingSetScenarioCandidateGroup = "";
    provenanceDominatingSetScenarioTargetGroup = "";
    provenanceDominatingSetScenarioConfidenceThreshold = null;
    provenanceDominatingSetScenarioTimelineWindow = "";
    provenanceDominatingSetScenarioViewFilters = { types: [], groups: [] };
  }

  function clearKPlexCounterfactual() {
    structuralKPlexCounterfactuals = [];
    structuralKPlexCounterfactualWhyNot = null;
    structuralKPlexCounterfactualWhyNotMessage = "";
    structuralKPlexCounterfactualHasRun = false;
    structuralKPlexCounterfactualError = "";
    structuralKPlexCounterfactualTimeMs = undefined;
    structuralKPlexCounterfactualExcludedCandidateCount = 0;
  }

  function clearKCoreCounterfactual() {
    structuralKCoreCounterfactuals = [];
    structuralKCoreCounterfactualWhyNot = null;
    structuralKCoreCounterfactualWhyNotMessage = "";
    structuralKCoreCounterfactualHasRun = false;
    structuralKCoreCounterfactualError = "";
    structuralKCoreCounterfactualTimeMs = undefined;
    structuralKCoreCounterfactualExcludedCandidateCount = 0;
  }

  function clearKCoreMembershipCounterfactual() {
    structuralKCoreMembershipCounterfactuals = [];
    structuralKCoreMembershipCounterfactualWhyNot = null;
    structuralKCoreMembershipCounterfactualWhyNotMessage = "";
    structuralKCoreMembershipCounterfactualHasRun = false;
    structuralKCoreMembershipCounterfactualError = "";
    structuralKCoreMembershipCounterfactualTimeMs = undefined;
    structuralKCoreMembershipCounterfactualExcludedCandidateCount = 0;
  }

  function clearTypedPathCounterfactual() {
    structuralTypedPathCounterfactuals = [];
    structuralTypedPathCounterfactualWhyNot = undefined;
    structuralTypedPathCounterfactualWhyNotError = "";
    structuralTypedPathCounterfactualHasRun = false;
    structuralTypedPathCounterfactualError = "";
    structuralTypedPathCounterfactualTimeMs = undefined;
    structuralTypedPathCounterfactualExcludedCandidateCount = 0;
  }

  function resolveStructuralCounterfactualCandidates(
    cohortNodeIds: string[],
    reverseEdgeIndex: Record<number, string>,
    indexByNodeId: Map<string, number>
  ): { candidatesForCohort: StructuralEdgeCompletionCandidate[]; excludedCandidateCount: number } {
    if (!Array.isArray(motifCounterfactualEdgeAdditions)) {
      throw new TypeError("Configure graphAnalysis.counterfactuals.edgeAdditions with explicit candidates and costs.");
    }
    if (motifCounterfactualEdgeAdditions.length === 0) {
      throw new TypeError("The edgeAdditions configuration contains no candidates.");
    }
    const actualEdgeIds = new Set<string>((originalData.links as any[]).map((link) =>
      String(link.sourceId ?? link.analysis?.id ?? "").trim()
    ).filter(Boolean));
    const resolveConfiguredNode = (value: unknown, path: string) => {
      if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") {
        throw new TypeError(`${path} must give a string or numeric node ID.`);
      }
      const requestedId = String(value).trim();
      const exact = (originalData.nodes as any[]).filter((node) =>
        String(node.sourceId ?? "") === requestedId || String(node.id) === requestedId
      );
      const matches = exact.length > 0
        ? exact
        : (originalData.nodes as any[]).filter((node) => node.id === normalizeGraphId(requestedId));
      const unique = [...new Map(matches.map((node) => [node.id, node])).values()];
      if (unique.length === 0) throw new TypeError(`${path} refers to a nonexistent node: '${requestedId}'.`);
      if (unique.length > 1) throw new TypeError(`${path} is ambiguous: '${requestedId}' identifies multiple nodes.`);
      return unique[0];
    };

    const firstSyntheticRecord = Math.max(0, ...Object.keys(reverseEdgeIndex).map(Number)) + 1;
    const configuredIds = new Set<string>();
    const resolved = motifCounterfactualEdgeAdditions.map((candidate: any, index: number) => {
      if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
        throw new TypeError(`edgeAdditions[${index}] must be an object.`);
      }
      const id = typeof candidate.id === "string" ? candidate.id.trim() : "";
      if (!id) throw new TypeError(`edgeAdditions[${index}].id must be a non-empty string.`);
      if (configuredIds.has(id)) throw new TypeError(`edgeAdditions contains the duplicate ID '${id}'.`);
      if (actualEdgeIds.has(id)) throw new TypeError(`Candidate ID '${id}' is already used by an observed edge.`);
      configuredIds.add(id);
      const source = resolveConfiguredNode(candidate.sourceNodeId, `edgeAdditions[${index}].sourceNodeId`);
      const target = resolveConfiguredNode(candidate.targetNodeId, `edgeAdditions[${index}].targetNodeId`);
      if (source.id === target.id) throw new TypeError(`edgeAdditions[${index}] cannot be a self-loop.`);
      return { candidate, id, source, target, recordIndex: firstSyntheticRecord + index };
    });
    const candidates = validateKPlexCompletionCandidates(resolved.map(({ candidate, id, source, target, recordIndex }) => ({
      ...candidate,
      id,
      sourceNodeId: String(source.id),
      targetNodeId: String(target.id),
      sourceNode: 1,
      targetNode: 2,
      recordIndex
    })));

    const cohort = new Set(cohortNodeIds);
    const visible = new Set<string>((data.nodes as any[]).map((node) => String(node.id)));
    const nodePairKey = (source: string, target: string) => [source, target].sort().join("\u0000");
    const observedPairs = new Set<string>();
    for (const link of data.links as any[]) {
      const source = normalizeGraphId(getGraphEndpointId(link.source));
      const target = normalizeGraphId(getGraphEndpointId(link.target));
      if (source && target && source !== target) observedPairs.add(nodePairKey(source, target));
    }
    let excludedCandidateCount = 0;
    const candidatesForCohort: StructuralEdgeCompletionCandidate[] = [];
    for (const [index, entry] of resolved.entries()) {
      const sourceId = String(entry.source.id);
      const targetId = String(entry.target.id);
      if (!visible.has(sourceId) || !visible.has(targetId) || !cohort.has(sourceId) || !cohort.has(targetId) ||
        observedPairs.has(nodePairKey(sourceId, targetId))) {
        excludedCandidateCount += 1;
        continue;
      }
      const sourceNode = indexByNodeId.get(sourceId);
      const targetNode = indexByNodeId.get(targetId);
      if (sourceNode === undefined || targetNode === undefined) {
        excludedCandidateCount += 1;
        continue;
      }
      candidatesForCohort.push({ ...candidates[index], sourceNode, targetNode });
    }
    return { candidatesForCohort, excludedCandidateCount };
  }

  async function runTypedPathCounterfactual(request: {
    startNodeId: string;
    goalNodeId: string;
    edgeTypeSequence: string[];
    group: string;
    enumerateAllOptima?: boolean;
    temporalSemantics?: "static" | TypedPathTemporalSemantics;
    strictTemporalOrder?: boolean;
  }) {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    clearTypedPathCounterfactual();
    if (!typedPathDataReadiness.available) {
      structuralTypedPathCounterfactualError = typedPathDataReadiness.reasons.join("; ");
      return;
    }
    if (!Array.isArray(motifCounterfactualEdgeAdditions) || motifCounterfactualEdgeAdditions.length === 0) {
      structuralTypedPathCounterfactualError = "Add candidate edges with source, target and cost in Data and configuration.";
      return;
    }
    if (!request.startNodeId || !request.goalNodeId || request.startNodeId === request.goalNodeId ||
      !Array.isArray(request.edgeTypeSequence) || request.edgeTypeSequence.length === 0 ||
      request.edgeTypeSequence.some((type) => typeof type !== "string" || type.trim() === "")) {
      structuralTypedPathCounterfactualError = "Choose two distinct terminals and a non-empty sequence of edge types.";
      return;
    }
    if (request.edgeTypeSequence.length > 100 || request.edgeTypeSequence.some((type) =>
      !availableStructuralEdgeTypes.includes(type.trim()))) {
      structuralTypedPathCounterfactualError = "The sequence must contain at most 100 steps and use edge types available in the projection.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      structuralTypedPathCounterfactualError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length || !originalData?.nodes?.length) {
      structuralTypedPathCounterfactualError = "The current projection contains no nodes to analyze.";
      return;
    }

    const temporalSemantics = request.temporalSemantics ?? "static";
    if (temporalSemantics !== "static" && temporalSemantics !== "coValid" && temporalSemantics !== "orderedByStart") {
      structuralTypedPathCounterfactualError = "Choose a valid temporal semantics for the path.";
      return;
    }
    if (temporalSemantics !== "static" && !typedPathTemporalDataReadiness.available) {
      structuralTypedPathCounterfactualError = typedPathTemporalDataReadiness.reasons.join("; ");
      return;
    }

    try {
      const candidateTemporalValues = temporalSemantics === "static" || !Array.isArray(motifCounterfactualEdgeAdditions)
        ? []
        : motifCounterfactualEdgeAdditions.flatMap((candidate: any) => [
          candidate?.validity?.from,
          candidate?.validity?.to
        ]);
      const { facts, reverseIndex, reverseEdgeIndex, indexByNodeId, temporalEncoding } =
        buildAspFactsFromCurrentData(candidateTemporalValues);
      if (!facts.trim()) throw new Error("No ASP facts were generated from the current projection.");
      const visibleNodeIds = new Set<string>((data.nodes as any[]).map((node) => String(node.id)));
      const nodesInGroup = new Set<string>((data.nodes as any[])
        .filter((node) => !request.group || extractGroups(node).includes(request.group))
        .map((node) => String(node.id)));
      if (!nodesInGroup.has(request.startNodeId) || !nodesInGroup.has(request.goalNodeId)) {
        throw new Error("The selected terminals must belong to the candidate group chosen for the path.");
      }
      if (request.edgeTypeSequence.length + 1 > nodesInGroup.size) {
        throw new Error("The sequence requires more distinct nodes than the selected group contains.");
      }
      const actualEdgeIds = new Set<string>((originalData.links as any[]).map((link) =>
        String(link.sourceId ?? link.analysis?.id ?? "").trim()
      ).filter(Boolean));
      const resolveConfiguredNode = (value: unknown, path: string) => {
        if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") {
          throw new TypeError(`${path} must give a string or numeric node ID.`);
        }
        const requestedId = String(value).trim();
        const exact = (originalData.nodes as any[]).filter((node) =>
          String(node.sourceId ?? "") === requestedId || String(node.id) === requestedId
        );
        const matches = exact.length > 0
          ? exact
          : (originalData.nodes as any[]).filter((node) => node.id === normalizeGraphId(requestedId));
        const unique = [...new Map(matches.map((node) => [node.id, node])).values()];
        if (unique.length === 0) throw new TypeError(`${path} refers to a nonexistent node: '${requestedId}'.`);
        if (unique.length > 1) throw new TypeError(`${path} is ambiguous: '${requestedId}' identifies multiple nodes.`);
        return unique[0];
      };

      const firstSyntheticRecord = Math.max(0, ...Object.keys(reverseEdgeIndex).map(Number)) + 1;
      const candidateIds = new Set<string>();
      const resolved = motifCounterfactualEdgeAdditions.map((candidate: any, index: number) => {
        if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
          throw new TypeError(`edgeAdditions[${index}] must be an object.`);
        }
        const id = typeof candidate.id === "string" ? candidate.id.trim() : "";
        if (!id) throw new TypeError(`edgeAdditions[${index}].id must be a non-empty string.`);
        if (candidateIds.has(id)) throw new TypeError(`edgeAdditions contains the duplicate ID '${id}'.`);
        if (actualEdgeIds.has(id)) throw new TypeError(`Candidate ID '${id}' is already used by an observed edge.`);
        candidateIds.add(id);
        const source = resolveConfiguredNode(candidate.sourceNodeId, `edgeAdditions[${index}].sourceNodeId`);
        const target = resolveConfiguredNode(candidate.targetNodeId, `edgeAdditions[${index}].targetNodeId`);
        if (source.id === target.id) throw new TypeError(`edgeAdditions[${index}] cannot be a self-loop.`);
        return { candidate, id, source, target, recordIndex: firstSyntheticRecord + index };
      });
      const validationCandidates = resolved.map(({ candidate, id, source, target, recordIndex }) => ({
        ...candidate,
        id,
        sourceNodeId: String(source.sourceId ?? source.id),
        targetNodeId: String(target.sourceId ?? target.id),
        sourceNode: 1,
        targetNode: 2,
        recordIndex
      }));
      const validated = validateKPlexCompletionCandidates(validationCandidates);
      const typedPathOptions = {
        startNode: indexByNodeId.get(request.startNodeId) ?? 1,
        goalNode: indexByNodeId.get(request.goalNodeId) ?? 2,
        edgeTypeSequence: request.edgeTypeSequence,
        direction: graphDirection,
        group: request.group,
        ...(temporalSemantics !== "static" ? { temporalSemantics } : {}),
        ...(temporalSemantics === "orderedByStart"
          ? { strictTemporalOrder: request.strictTemporalOrder === true }
          : {})
      };
      buildTypedPathCompletionCounterfactualProgram(typedPathOptions, validationCandidates, temporalEncoding);

      const nodePairKey = (source: string, target: string) => graphDirection === "undirected"
        ? [source, target].sort().join("\u0000")
        : `${source}\u0000${target}`;
      const observedTypedEdges = new Set<string>();
      for (const link of data.links as any[]) {
        const source = normalizeGraphId(getGraphEndpointId(link.source));
        const target = normalizeGraphId(getGraphEndpointId(link.target));
        const type = typeof link.analysis?.type === "string" ? link.analysis.type.trim() : "";
        if (source && target && source !== target && type) observedTypedEdges.add(`${type}\u0000${nodePairKey(source, target)}`);
      }
      let excludedCandidateCount = 0;
      const candidates = resolved.flatMap(({ candidate, id, source, target, recordIndex }, index) => {
        const sourceId = String(source.id);
        const targetId = String(target.id);
        const edgeType = String(candidate.edgeType).trim();
        const sourceNode = indexByNodeId.get(sourceId);
        const targetNode = indexByNodeId.get(targetId);
        const edgeAlreadyObserved = observedTypedEdges.has(`${edgeType}\u0000${nodePairKey(sourceId, targetId)}`);
        if (!visibleNodeIds.has(sourceId) || !nodesInGroup.has(sourceId) || !visibleNodeIds.has(targetId) ||
          !nodesInGroup.has(targetId) || !request.edgeTypeSequence.some((type) => type.trim() === edgeType) ||
          temporalSemantics === "static" && edgeAlreadyObserved || sourceNode === undefined || targetNode === undefined) {
          excludedCandidateCount += 1;
          return [];
        }
        return [{
          ...validated[index],
          ...(temporalSemantics !== "static" && candidate.validity !== undefined
            ? { validity: candidate.validity }
            : {}),
          sourceNode,
          targetNode,
          recordIndex
        }];
      });
      structuralTypedPathCounterfactualExcludedCandidateCount = excludedCandidateCount;

      const compiled = buildTypedPathCompletionCounterfactualProgram(typedPathOptions, candidates, temporalEncoding);
      const edgeIdentityFacts = buildMinimumEdgeSeparatorFacts(
        data.links,
        indexByNodeId,
        new Map<string, string>((data.nodes as any[]).map((node) => [String(node.id), String(node.label ?? node.id)]))
      );
      structuralEdgeSourceIdById = edgeIdentityFacts.displayIdByEdgeId;
      const observedEdges = (data.links as any[]).flatMap((link, index) => {
        const source = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.source)));
        const target = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.target)));
        const edgeType = typeof link.analysis?.type === "string" ? link.analysis.type.trim() : "";
        return source && target && edgeType
          ? [{ recordIndex: index + 1, sourceNode: source, targetNode: target, edgeType }]
          : [];
      });
      const temporalEdgeRecords: TypedPathTemporalEdgeRecord[] = temporalSemantics === "static" ? [] :
        (data.links as any[]).flatMap((link, index) => {
          const sourceNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.source)));
          const targetNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.target)));
          const validityFrom = temporalEncoding.encode(link.analysis?.validity?.from);
          const validityTo = temporalEncoding.encode(link.analysis?.validity?.to);
          if (!sourceNode || !targetNode || validityFrom === null || validityTo === null) return [];
          return [{
            recordIndex: index + 1,
            sourceNode,
            targetNode,
            edgeType: String(link.analysis?.type ?? ""),
            validityFrom,
            validityTo
          }];
        });
      const fullProgram = `${facts.trim()}\n\n${compiled.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      const deadline = performance.now() + taskTimeoutMs;
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${taskTimeoutMs} ms has expired`);
        const result = await callClingo(
          fullProgram,
          getStructuralCounterfactualSolverOptions(request.enumerateAllOptima === true),
          remainingMs
        );
        structuralTypedPathCounterfactualTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          structuralTypedPathCounterfactualError = result.Error || "clingo worker error.";
          return;
        }
        if (request.enumerateAllOptima === true && result?.Result !== "UNSATISFIABLE" &&
          !hasCompleteModelEnumeration(result)) {
          structuralTypedPathCounterfactualError = "clingo does not confirm that all optimal proposals were enumerated; the partial result was discarded.";
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          structuralTypedPathCounterfactualHasRun = true;
          try {
            const whyNot = temporalSemantics === "static"
              ? buildTypedPathCompletionWhyNotProgram(typedPathOptions, compiled.candidates)
              : buildTypedPathTemporalCompletionWhyNotProgram(
                typedPathOptions as TypedPathOptions & { temporalSemantics: TypedPathTemporalSemantics },
                candidates,
                temporalEncoding
              );
            const whyNotProgram = `${facts.trim()}\n\n${whyNot.program}\n`;
            const whyNotBudgetMs = getRemainingSolverBudgetMs(deadline, performance.now());
            if (whyNotBudgetMs <= 0) {
              structuralTypedPathCounterfactualWhyNotError = `The overall budget of ${taskTimeoutMs} ms was exhausted before the prefix diagnosis.`;
            } else {
              const whyNotResult = await callClingo(
                whyNotProgram,
                temporalSemantics === "static" ? [] : getStructuralCounterfactualSolverOptions(),
                whyNotBudgetMs
              );
              structuralTypedPathCounterfactualTimeMs = performance.now() - startedAt;
              if (temporalSemantics === "static" && whyNotResult?.Result === "SATISFIABLE" ||
                temporalSemantics !== "static" && whyNotResult?.Result === "OPTIMUM FOUND") {
                structuralTypedPathCounterfactualWhyNot = temporalSemantics === "static"
                  ? parseTypedPathCompletionWhyNotCertificate(
                    whyNotResult?.Call?.[0]?.Witnesses,
                    typedPathOptions,
                    whyNot.candidates,
                    observedEdges,
                    [...nodesInGroup],
                    reverseIndex
                  ) ?? undefined
                  : parseTypedPathTemporalCompletionWhyNotCertificate(
                    whyNotResult?.Call?.[0]?.Witnesses,
                    typedPathOptions as TypedPathOptions & { temporalSemantics: TypedPathTemporalSemantics },
                    whyNot.candidates,
                    temporalEdgeRecords,
                    [...nodesInGroup],
                    reverseIndex,
                    edgeIdentityFacts.reverseEdgeIndex,
                    temporalEncoding.decode
                  ) ?? undefined;
                if (!structuralTypedPathCounterfactualWhyNot) {
                  structuralTypedPathCounterfactualWhyNotError = "The ASP prefix witness does not match the independent recomputation.";
                }
              } else {
                const failureDetail = typeof whyNotResult?.Error === "string" ? whyNotResult.Error.trim() : "";
                structuralTypedPathCounterfactualWhyNotError =
                  `The why-not diagnosis was not completed (${whyNotResult?.Result ?? "empty response"})${failureDetail ? `: ${failureDetail}` : "."}`;
              }
            }
          } catch (whyNotError) {
            structuralTypedPathCounterfactualWhyNotError =
              `The why-not diagnosis is not available: ${whyNotError instanceof Error ? whyNotError.message : String(whyNotError)}`;
          }
          return;
        }
        const emptyCandidateFeasibility = compiled.candidates.length === 0 && result?.Result === "SATISFIABLE";
        if (result?.Result !== "OPTIMUM FOUND" && !emptyCandidateFeasibility) {
          structuralTypedPathCounterfactualError = `The solver did not prove an optimal proposal (${result?.Result ?? "empty response"}).`;
          return;
        }
        structuralTypedPathCounterfactuals = parseTypedPathCompletionCounterfactuals(
          result?.Call?.[0]?.Witnesses,
          typedPathOptions,
          compiled.candidates,
          observedEdges,
          reverseIndex,
          edgeIdentityFacts.reverseEdgeIndex,
          temporalSemantics === "static" ? undefined : {
            edgeRecords: temporalEdgeRecords,
            decodeTemporalValue: temporalEncoding.decode
          }
        );
        if (structuralTypedPathCounterfactuals.length === 0) {
          structuralTypedPathCounterfactualError = "The solver found an optimum, but the path witness failed verification.";
          return;
        }
        structuralTypedPathCounterfactualHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      structuralTypedPathCounterfactualError = getUserFacingConfigurationError(
        error,
        "The candidate-edge configuration is not valid. In Data and configuration, check the ID, linked nodes, type and cost."
      );
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function runKPlexCompletionCounterfactual(request: {
    targetS: number;
    cohortNodeIds: string[];
    enumerateAllOptima?: boolean;
  }) {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    clearKPlexCounterfactual();
    if (graphDirection !== "undirected") {
      structuralKPlexCounterfactualError = "The s-plex completion requires the undirected projection.";
      return;
    }
    if (!Number.isSafeInteger(request.targetS) || request.targetS < 1) {
      structuralKPlexCounterfactualError = "The s-plex parameter s must be a positive integer.";
      return;
    }
    if (!Array.isArray(motifCounterfactualEdgeAdditions)) {
      structuralKPlexCounterfactualError = "Add candidate edges with source, target and cost in Data and configuration.";
      return;
    }
    if (motifCounterfactualEdgeAdditions.length === 0) {
      structuralKPlexCounterfactualError = "No candidate edges were declared. Add them in Data and configuration.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      structuralKPlexCounterfactualError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length || !originalData?.nodes?.length) {
      structuralKPlexCounterfactualError = "The current visible projection contains no nodes to analyze.";
      return;
    }
    if (!Array.isArray(request.cohortNodeIds)) {
      structuralKPlexCounterfactualError = "The s-plex witness must be a list of nodes.";
      return;
    }
    const cohortNodeIds = [...new Set(request.cohortNodeIds.map(String))];
    if (cohortNodeIds.length === 0 || cohortNodeIds.length !== request.cohortNodeIds.length) {
      structuralKPlexCounterfactualError = "Select a non-empty s-plex witness with no duplicate nodes.";
      return;
    }
    const visibleNodeIds = new Set<string>((data.nodes as any[]).map((node) => String(node.id)));
    if (cohortNodeIds.some((nodeId) => !visibleNodeIds.has(nodeId))) {
      structuralKPlexCounterfactualError = "The selected witness no longer belongs to the current visible projection.";
      return;
    }

    try {
      const { facts, reverseEdgeIndex, indexByNodeId } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        structuralKPlexCounterfactualError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const cohortNodeIndices = cohortNodeIds.map((nodeId) => indexByNodeId.get(nodeId));
      if (cohortNodeIndices.some((index) => index === undefined)) {
        structuralKPlexCounterfactualError = "Not all witness nodes can be mapped to ASP.";
        return;
      }

      const { candidatesForCohort, excludedCandidateCount } = resolveStructuralCounterfactualCandidates(
        cohortNodeIds,
        reverseEdgeIndex,
        indexByNodeId
      );
      structuralKPlexCounterfactualExcludedCandidateCount = excludedCandidateCount;
      const compiled = buildKPlexCompletionCounterfactualProgram(
        request.targetS,
        cohortNodeIndices as number[],
        candidatesForCohort
      );
      const fullProgram = `${facts.trim()}\n\n${compiled.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      const deadline = performance.now() + taskTimeoutMs;
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${taskTimeoutMs} ms has expired`);
        const result = await callClingo(
          fullProgram,
          getStructuralSolverOptions("kPlex", request.enumerateAllOptima === true),
          remainingMs
        );
        if (result?.Result === "ERROR") {
          structuralKPlexCounterfactualError = result.Error || "clingo worker error.";
          return;
        }
        if (request.enumerateAllOptima === true && result?.Result !== "UNSATISFIABLE" &&
          !hasCompleteModelEnumeration(result)) {
          structuralKPlexCounterfactualError = "clingo does not confirm that all optimal completions were enumerated; the partial result was discarded.";
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          structuralKPlexCounterfactualHasRun = true;
          const whyNotRemainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
          if (whyNotRemainingMs <= 0) {
            structuralKPlexCounterfactualWhyNotMessage = "No feasible completion with the configured candidates. Time ran out before the nodes blocking it could be identified.";
          } else {
            try {
              const diagnostic = buildKPlexCompletionWhyNotProgram(
                request.targetS,
                cohortNodeIndices as number[],
                candidatesForCohort
              );
              const diagnosticResult = await callClingo(
                `${facts.trim()}\n\n${diagnostic.program}\n`,
                [],
                whyNotRemainingMs
              );
              if (diagnosticResult?.Result !== "SATISFIABLE" || diagnosticResult?.Models?.More !== "no") {
                structuralKPlexCounterfactualWhyNotMessage = diagnosticResult?.Result === "ERROR"
                  ? "No feasible completion with the configured candidates. The identification of the nodes blocking it could not be completed."
                  : "No feasible completion with the configured candidates. The verification of the nodes blocking it was not completed.";
              } else {
                const observedEdges = (data.links as any[]).flatMap((link) => {
                  const sourceNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.source)));
                  const targetNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.target)));
                  return sourceNode !== undefined && targetNode !== undefined
                    ? [{ sourceNode, targetNode }]
                    : [];
                });
                const nodeIdByIndex = new Map<number, string>(
                  [...indexByNodeId.entries()].map(([nodeId, nodeIndex]) => [nodeIndex, nodeId])
                );
                structuralKPlexCounterfactualWhyNot = parseKPlexCompletionWhyNot(
                  diagnosticResult?.Call?.[0]?.Witnesses,
                  request.targetS,
                  cohortNodeIndices as number[],
                  observedEdges,
                  diagnostic.candidates,
                  nodeIdByIndex
                );
              }
            } catch (error) {
              structuralKPlexCounterfactualWhyNotMessage = "No feasible completion with the configured candidates. The verification of the nodes blocking it failed.";
            }
          }
          structuralKPlexCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        structuralKPlexCounterfactualTimeMs = performance.now() - startedAt;
        const emptyCandidateOptimum = result?.Result === "SATISFIABLE" && compiled.candidates.length === 0;
        if (result?.Result !== "OPTIMUM FOUND" && !emptyCandidateOptimum) {
          structuralKPlexCounterfactualError = `The solver did not prove an optimal proposal (${result?.Result ?? "empty response"}).`;
          return;
        }
        structuralKPlexCounterfactuals = parseKPlexCompletionCounterfactuals(
          result?.Call?.[0]?.Witnesses,
          compiled.candidates
        );
        if (structuralKPlexCounterfactuals.length === 0) {
          structuralKPlexCounterfactualError = "The result is not interpretable and was not shown.";
          return;
        }
        structuralKPlexCounterfactualHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      structuralKPlexCounterfactualError = getUserFacingConfigurationError(
        error,
        "The candidate-edge configuration is not valid. In Data and configuration, check the ID, linked nodes, type and cost."
      );
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function runKCoreCompletionCounterfactual(request: {
    targetK: number;
    cohortNodeIds: string[];
    enumerateAllOptima?: boolean;
  }) {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    clearKCoreCounterfactual();
    if (graphDirection !== "undirected") {
      structuralKCoreCounterfactualError = "The k-core completion is defined here only for the undirected projection.";
      return;
    }
    if (!Number.isSafeInteger(request.targetK) || request.targetK < Number(structuralParameter)) {
      structuralKCoreCounterfactualError = `The threshold k must be an integer greater than or equal to ${structuralParameter}.`;
      return;
    }
    if (!Array.isArray(motifCounterfactualEdgeAdditions) || motifCounterfactualEdgeAdditions.length === 0) {
      structuralKCoreCounterfactualError = "Add candidate edges with source, target and cost in Data and configuration.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      structuralKCoreCounterfactualError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length || !originalData?.nodes?.length) {
      structuralKCoreCounterfactualError = "The current visible projection contains no nodes to analyze.";
      return;
    }
    if (!Array.isArray(request.cohortNodeIds)) {
      structuralKCoreCounterfactualError = "The k-core witness must be a list of nodes.";
      return;
    }
    const cohortNodeIds = [...new Set(request.cohortNodeIds.map(String))];
    if (cohortNodeIds.length === 0 || cohortNodeIds.length !== request.cohortNodeIds.length) {
      structuralKCoreCounterfactualError = "Select a non-empty k-core witness with no duplicate nodes.";
      return;
    }
    const visibleNodeIds = new Set<string>((data.nodes as any[]).map((node) => String(node.id)));
    if (cohortNodeIds.some((nodeId) => !visibleNodeIds.has(nodeId))) {
      structuralKCoreCounterfactualError = "The selected witness no longer belongs to the current visible projection.";
      return;
    }

    try {
      const { facts, reverseEdgeIndex, indexByNodeId } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        structuralKCoreCounterfactualError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const cohortNodeIndices = cohortNodeIds.map((nodeId) => indexByNodeId.get(nodeId));
      if (cohortNodeIndices.some((index) => index === undefined)) {
        structuralKCoreCounterfactualError = "Not all witness nodes can be mapped to ASP.";
        return;
      }
      const { candidatesForCohort, excludedCandidateCount } = resolveStructuralCounterfactualCandidates(
        cohortNodeIds,
        reverseEdgeIndex,
        indexByNodeId
      );
      structuralKCoreCounterfactualExcludedCandidateCount = excludedCandidateCount;
      const compiled = buildKCoreCompletionCounterfactualProgram(
        request.targetK,
        cohortNodeIndices as number[],
        candidatesForCohort
      );
      const fullProgram = `${facts.trim()}\n\n${compiled.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      const deadline = performance.now() + taskTimeoutMs;
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${taskTimeoutMs} ms has expired`);
        const result = await callClingo(
          fullProgram,
          getStructuralCounterfactualSolverOptions(request.enumerateAllOptima === true),
          remainingMs
        );
        if (result?.Result === "ERROR") {
          structuralKCoreCounterfactualError = result.Error || "clingo worker error.";
          structuralKCoreCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        if (request.enumerateAllOptima === true && result?.Result !== "UNSATISFIABLE" &&
          !hasCompleteModelEnumeration(result)) {
          structuralKCoreCounterfactualError = "clingo does not confirm that all optimal k-core completions were enumerated; the partial result was discarded.";
          structuralKCoreCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          structuralKCoreCounterfactualHasRun = true;
          const whyNotRemainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
          if (whyNotRemainingMs <= 0) {
            structuralKCoreCounterfactualWhyNotMessage = "No feasible completion with the configured candidates. Time ran out before the nodes blocking it could be identified.";
          } else {
            try {
              const diagnostic = buildKCoreCompletionWhyNotProgram(
                request.targetK,
                cohortNodeIndices as number[],
                candidatesForCohort
              );
              const diagnosticResult = await callClingo(
                `${facts.trim()}\n\n${diagnostic.program}\n`,
                [],
                whyNotRemainingMs
              );
              if (diagnosticResult?.Result !== "SATISFIABLE" || diagnosticResult?.Models?.More !== "no") {
                structuralKCoreCounterfactualWhyNotMessage = diagnosticResult?.Result === "ERROR"
                  ? "No feasible completion with the configured candidates. The identification of the nodes blocking it could not be completed."
                  : "No feasible completion with the configured candidates. The verification of the nodes blocking it was not completed.";
              } else {
                const observedEdges = (data.links as any[]).flatMap((link) => {
                  const sourceNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.source)));
                  const targetNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.target)));
                  return sourceNode !== undefined && targetNode !== undefined
                    ? [{ sourceNode, targetNode }]
                    : [];
                });
                const nodeIdByIndex = new Map<number, string>(
                  [...indexByNodeId.entries()].map(([nodeId, nodeIndex]) => [nodeIndex, nodeId])
                );
                structuralKCoreCounterfactualWhyNot = parseKCoreCompletionWhyNot(
                  diagnosticResult?.Call?.[0]?.Witnesses,
                  request.targetK,
                  cohortNodeIndices as number[],
                  observedEdges,
                  diagnostic.candidates,
                  nodeIdByIndex
                );
              }
            } catch (error) {
              structuralKCoreCounterfactualWhyNotMessage = "No feasible completion with the configured candidates. The verification of the nodes blocking it failed.";
            }
          }
          structuralKCoreCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        structuralKCoreCounterfactualTimeMs = performance.now() - startedAt;
        const emptyCandidateOptimum = result?.Result === "SATISFIABLE" && compiled.candidates.length === 0;
        if (result?.Result !== "OPTIMUM FOUND" && !emptyCandidateOptimum) {
          structuralKCoreCounterfactualError = `The solver did not prove an optimal proposal (${result?.Result ?? "empty response"}).`;
          return;
        }
        structuralKCoreCounterfactuals = parseKCoreCompletionCounterfactuals(
          result?.Call?.[0]?.Witnesses,
          compiled.candidates
        );
        if (structuralKCoreCounterfactuals.length === 0) {
          structuralKCoreCounterfactualError = "The result is not interpretable and was not shown.";
          return;
        }
        structuralKCoreCounterfactualHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      structuralKCoreCounterfactualError = getUserFacingConfigurationError(
        error,
        "The candidate-edge configuration is not valid. In Data and configuration, check the ID, linked nodes, type and cost."
      );
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function runKCoreMembershipCompletionCounterfactual(request: {
    targetK: number;
    targetNodeId: string;
    candidateNodeIds: string[];
    enumerateAllOptima?: boolean;
  }) {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    clearKCoreMembershipCounterfactual();
    if (graphDirection !== "undirected") {
      structuralKCoreMembershipCounterfactualError = "The counterfactual k-core membership requires an undirected projection.";
      return;
    }
    if (!Number.isSafeInteger(request.targetK) || request.targetK < Number(structuralParameter)) {
      structuralKCoreMembershipCounterfactualError = `The threshold k must be an integer greater than or equal to ${structuralParameter}.`;
      return;
    }
    if (!Array.isArray(motifCounterfactualEdgeAdditions) || motifCounterfactualEdgeAdditions.length === 0) {
      structuralKCoreMembershipCounterfactualError = "Add candidate edges with source, target and cost in Data and configuration.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      structuralKCoreMembershipCounterfactualError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length || !originalData?.nodes?.length) {
      structuralKCoreMembershipCounterfactualError = "The current visible projection contains no nodes to analyze.";
      return;
    }
    if (!Array.isArray(request.candidateNodeIds)) {
      structuralKCoreMembershipCounterfactualError = "The candidate domain must be a list of nodes.";
      return;
    }
    const candidateNodeIds = [...new Set(request.candidateNodeIds.map(String))];
    if (candidateNodeIds.length === 0 || candidateNodeIds.length !== request.candidateNodeIds.length) {
      structuralKCoreMembershipCounterfactualError = "The candidate domain must contain unique visible nodes.";
      return;
    }
    const visibleNodeIds = new Set<string>((data.nodes as any[]).map((node) => String(node.id)));
    if (candidateNodeIds.some((nodeId) => !visibleNodeIds.has(nodeId))) {
      structuralKCoreMembershipCounterfactualError = "The candidate domain no longer belongs to the current visible projection.";
      return;
    }
    const targetNodeId = String(request.targetNodeId ?? "");
    if (!candidateNodeIds.includes(targetNodeId)) {
      structuralKCoreMembershipCounterfactualError = "Select a target node belonging to the current candidate domain.";
      return;
    }

    try {
      const { facts, reverseEdgeIndex, indexByNodeId } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        structuralKCoreMembershipCounterfactualError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const candidateNodeIndices = candidateNodeIds.map((nodeId) => indexByNodeId.get(nodeId));
      const targetNodeIndex = indexByNodeId.get(targetNodeId);
      if (targetNodeIndex === undefined || candidateNodeIndices.some((index) => index === undefined)) {
        structuralKCoreMembershipCounterfactualError = "The target node or the candidate domain cannot be fully mapped to ASP.";
        return;
      }
      const { candidatesForCohort, excludedCandidateCount } = resolveStructuralCounterfactualCandidates(
        candidateNodeIds,
        reverseEdgeIndex,
        indexByNodeId
      );
      structuralKCoreMembershipCounterfactualExcludedCandidateCount = excludedCandidateCount;
      const compiled = buildKCoreMembershipCompletionCounterfactualProgram(
        request.targetK,
        targetNodeIndex,
        candidateNodeIndices as number[],
        candidatesForCohort
      );
      const nodeIdByIndex = new Map([...indexByNodeId].map(([nodeId, index]) => [index, nodeId]));
      const fullProgram = `${facts.trim()}\n\n${compiled.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      const deadline = performance.now() + taskTimeoutMs;
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${taskTimeoutMs} ms has expired`);
        const result = await callClingo(
          fullProgram,
          getKCoreMembershipCounterfactualSolverOptions(request.enumerateAllOptima === true),
          remainingMs
        );
        if (result?.Result === "ERROR") {
          structuralKCoreMembershipCounterfactualError = result.Error || "clingo worker error.";
          structuralKCoreMembershipCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        if (request.enumerateAllOptima === true && result?.Result !== "UNSATISFIABLE" &&
          !hasCompleteModelEnumeration(result)) {
          structuralKCoreMembershipCounterfactualError = "Could not verify all minimum-cost changes to include the selected node in the k-core; partial results are not shown.";
          structuralKCoreMembershipCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          structuralKCoreMembershipCounterfactualHasRun = true;
          const whyNotRemainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
          if (whyNotRemainingMs <= 0) {
            structuralKCoreMembershipCounterfactualWhyNotMessage = "The selected node cannot enter the k-core with the configured candidates. Time ran out before the nodes blocking it could be identified.";
          } else {
            try {
              const observedEdges = (data.links as any[]).flatMap((link) => {
                const sourceNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.source)));
                const targetNode = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.target)));
                return sourceNode !== undefined && targetNode !== undefined
                  ? [{ sourceNode, targetNode }]
                  : [];
              });
              structuralKCoreMembershipCounterfactualWhyNot = await solveKCoreMembershipCompletionWhyNotByRounds(
                request.targetK,
                targetNodeIndex,
                candidateNodeIndices as number[],
                observedEdges,
                candidatesForCohort,
                nodeIdByIndex,
                async (roundProgram) => {
                  const remainingRoundMs = getRemainingSolverBudgetMs(deadline, performance.now());
                  if (remainingRoundMs <= 0) {
                    throw new Error(`the overall limit of ${taskTimeoutMs} ms has expired`);
                  }
                  return await callClingo(roundProgram, [], remainingRoundMs);
                },
                { stopAfterTargetRemoval: true, maxRoundsPerQuery: 4, adaptiveBatching: true }
              );
            } catch (error) {
              structuralKCoreMembershipCounterfactualWhyNotMessage = "The selected node cannot enter the k-core with the configured candidates. The verification of the nodes blocking it failed.";
            }
          }
          structuralKCoreMembershipCounterfactualTimeMs = performance.now() - startedAt;
          return;
        }
        structuralKCoreMembershipCounterfactualTimeMs = performance.now() - startedAt;
        const emptyCandidateOptimum = result?.Result === "SATISFIABLE" && compiled.candidates.length === 0;
        if (result?.Result !== "OPTIMUM FOUND" && !emptyCandidateOptimum) {
          structuralKCoreMembershipCounterfactualError = `The solver did not prove an optimal completion (${result?.Result ?? "empty response"}).`;
          return;
        }
        structuralKCoreMembershipCounterfactuals = parseKCoreMembershipCompletionCounterfactuals(
          result?.Call?.[0]?.Witnesses,
          compiled.candidates,
          nodeIdByIndex,
          targetNodeId
        );
        if (structuralKCoreMembershipCounterfactuals.length === 0) {
          structuralKCoreMembershipCounterfactualError = "The proposal was not verified and was not shown.";
          return;
        }
        structuralKCoreMembershipCounterfactualHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      structuralKCoreMembershipCounterfactualError = getUserFacingConfigurationError(
        error,
        "The candidate-edge configuration is not valid. In Data and configuration, check the ID, linked nodes, type and cost."
      );
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function runStructuralAnalysis(request: {
    task: StructuralTask;
    parameter: number;
    kCoreMode?: DirectedKCoreMode | "";
    includeKCoreNumbers?: boolean;
    group: string;
    pathEdgeTypeSequence?: string[];
    pathTemporalSemantics?: "static" | TypedPathTemporalSemantics;
    strictTemporalOrder?: boolean;
    enumerateAllOptima?: boolean;
    enumerateAllMaximalKPlex?: boolean;
    startNodeId?: string;
    goalNodeId?: string;
    targetGroup?: string;
    minimumCommunityCount?: number;
    maximumCommunityCount?: number;
    explainKCoreExclusions?: boolean;
    explainCommunityContributions?: boolean;
    explainCommunityInfeasibility?: boolean;
    explainPathMinimality?: boolean;
    explainTypedPathNoRoute?: boolean;
  }) {
    if (solverRunning || !clingoWorker) return;
    showSolverPanel = false;
    showIntegrityPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showStructuralPanel = true;
    lastGraph2DAnalysisKind = "structural";
    clearStructuralTaskResult();
    clearGraph2DOverlay();

    const taskContract = getGraphTaskContract(request.task, {
      direction: graphDirection,
      temporalSemantics: request.pathTemporalSemantics ?? "static",
      useEdgeWeights: request.task === "communities" && configuredCommunityConstraints?.useEdgeWeights === true
    });
    if (!taskContract) {
      structuralError = `Task '${request.task}' has no registered contract.`;
      return;
    }
    const enumeration = resolveTaskEnumeration(request.task, {
      enumerateAllOptima: request.enumerateAllOptima,
      enumerateAllMaximalKPlex: request.enumerateAllMaximalKPlex
    });
    if (!enumeration) {
      structuralError = `The enumeration mode requested for '${request.task}' is not declared in the ASP contract.`;
      return;
    }
    const requiredCapabilities = taskContract.requiredCapabilities.slice();
    const capabilitiesForRequest = request.task === "minimumCostNodeSeparator"
      ? {
          ...graphCapabilities,
          nodeRemovalCosts: checkNodeRemovalCostCapabilityForCandidates(
            graphCapabilities.nodeRemovalCosts,
            data?.nodes ?? [],
            request.group,
            [request.startNodeId, request.goalNodeId],
            extractGroups
          )
        }
      : graphCapabilities;
    const requirements = checkGraphTaskRequirements(capabilitiesForRequest, requiredCapabilities);
    if (!requirements.available) {
      structuralError = requirements.reasons.join("; ");
      return;
    }

    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      structuralError = blockingDiagnostic.message;
      return;
    }
    if (!data || !data.nodes?.length) {
      structuralError = "The current projection contains no visible nodes.";
      return;
    }
    if ((request.task === "kPlex" || request.task === "maximalKPlex") && request.group &&
      !data.nodes.some((node: any) => extractGroups(node).includes(request.group))) {
      structuralError = "The selected group contains no nodes in the current visible projection.";
      return;
    }
    const kPlexTask = request.task === "kPlex" || request.task === "maximalKPlex";
    const parameterizedTask = kPlexTask || request.task === "kCore" || request.task === "path";
    if (parameterizedTask &&
      (!Number.isInteger(request.parameter) || request.parameter < (kPlexTask ? 1 : 0))) {
      structuralError = kPlexTask
        ? "The s-plex parameter s must be an integer greater than or equal to 1."
        : "The k-core parameter k must be an integer greater than or equal to 0.";
      return;
    }
    if (request.task === "kCore" && graphDirection === "directed" &&
      request.kCoreMode !== "in" && request.kCoreMode !== "out" && request.kCoreMode !== "mutual") {
      structuralError = "For the directed k-core, explicitly choose in-degree, out-degree or mutual neighborhood.";
      return;
    }

    const { facts, reverseIndex, indexByNodeId, temporalEncoding } = buildAspFactsFromCurrentData();
    if (!facts.trim()) {
      structuralError = "No ASP facts were generated from the current projection.";
      return;
    }

    const edgeSeparatorTask = request.task === "minimumEdgeSeparator" || request.task === "minimumCostEdgeSeparator";
    const nodeSeparatorTask = request.task === "minimumNodeSeparator" || request.task === "minimumCostNodeSeparator";
    const terminalTask = request.task === "path" || request.task === "typedPath" || nodeSeparatorTask || edgeSeparatorTask;
    const startIndex = terminalTask && request.startNodeId
      ? indexByNodeId.get(request.startNodeId)
      : undefined;
    const goalIndex = terminalTask && request.goalNodeId
      ? indexByNodeId.get(request.goalNodeId)
      : undefined;
    if (terminalTask && (!startIndex || !goalIndex)) {
      structuralError = "Choose two nodes present in the current visible projection.";
      return;
    }
    if (request.task === "path" && request.group) {
      const candidateIds = new Set(data.nodes
        .filter((node: any) => extractGroups(node).includes(request.group))
        .map((node: any) => node.id));
      if (!candidateIds.has(request.startNodeId) || !candidateIds.has(request.goalNodeId)) {
        structuralError = "The selected terminals must belong to the candidate group chosen for the path.";
        return;
      }
    }
    if ((request.task === "typedPath" || nodeSeparatorTask || edgeSeparatorTask) && startIndex === goalIndex) {
      structuralError = request.task === "typedPath"
        ? "Choose distinct start and end nodes for the typed path."
        : "Choose two distinct terminal nodes to separate.";
      return;
    }
    const edgeSeparatorFacts = edgeSeparatorTask
      ? buildMinimumEdgeSeparatorFacts(
        data.links,
        indexByNodeId,
        new Map(data.nodes.map((node: any) => [node.id, String(node.label ?? node.id)]))
      )
      : null;
    const typedPathEdgeIdentityFacts = request.task === "typedPath"
      ? buildMinimumEdgeSeparatorFacts(
        data.links,
        indexByNodeId,
        new Map(data.nodes.map((node: any) => [node.id, String(node.label ?? node.id)]))
      )
      : null;
    let communityEdgeLinks: any[] = [];
    let communityEdgeRecords: NonNullable<typeof communityPairMembershipContext>["communityEdgeRecords"] = [];
    let communityEdgeIdentityFacts: ReturnType<typeof buildMinimumEdgeSeparatorFacts> | null = null;
    const pathEdgeWitnessFacts = request.task === "path"
      ? buildPathEdgeFacts(
        data.links,
        indexByNodeId,
        new Map<string, string>(data.nodes.map((node: any) => [
          String(node.id),
          String(node.label ?? node.id)
        ] as [string, string]))
      )
      : null;
    let typedPathProgram = "";
    let temporalTypedPathEdgeRecords: TypedPathTemporalEdgeRecord[] = [];
    if (request.task === "typedPath") {
      try {
        const edgeTypeSequence = request.pathEdgeTypeSequence ?? [];
        const pathCandidateNodes = request.group
          ? data.nodes.filter((node: any) => extractGroups(node).includes(request.group))
          : data.nodes;
        const pathCandidateNodeIds = new Set(pathCandidateNodes.map((node: any) => node.id));
        if (!pathCandidateNodeIds.has(request.startNodeId) || !pathCandidateNodeIds.has(request.goalNodeId)) {
          throw new Error("The start and end nodes must belong to the selected group.");
        }
        if (edgeTypeSequence.length + 1 > pathCandidateNodes.length && request.explainTypedPathNoRoute !== true) {
          throw new Error("The sequence requires more distinct nodes than the selected group contains.");
        }
        if (edgeTypeSequence.some((edgeType) => !availableStructuralEdgeTypes.includes(edgeType))) {
          throw new Error("Each step of the path must use an edge type available in the current projection.");
        }
        const temporalSemantics = request.pathTemporalSemantics ?? "static";
        if (temporalSemantics !== "static") {
          let recordIndex = 0;
          for (const link of data.links) {
            const sourceId = normalizeGraphId(getGraphEndpointId(link.source));
            const targetId = normalizeGraphId(getGraphEndpointId(link.target));
            const sourceNode = indexByNodeId.get(sourceId);
            const targetNode = indexByNodeId.get(targetId);
            if (!sourceNode || !targetNode) continue;
            recordIndex += 1;
            const validityFrom = temporalEncoding.encode(link.analysis?.validity?.from);
            const validityTo = temporalEncoding.encode(link.analysis?.validity?.to);
            if (validityFrom === null || validityTo === null) {
              throw new Error("Each edge of the projection must have a valid, mapped time interval.");
            }
            temporalTypedPathEdgeRecords.push({
              recordIndex,
              sourceNode,
              targetNode,
              edgeType: String(link.analysis?.type ?? ""),
              validityFrom,
              validityTo
            });
          }
        }
        typedPathProgram = buildTypedPathProgram({
          startNode: startIndex!,
          goalNode: goalIndex!,
          edgeTypeSequence,
          direction: graphDirection,
          group: request.group,
          ...(temporalSemantics !== "static" ? { temporalSemantics } : {}),
          ...(temporalSemantics === "orderedByStart"
            ? { strictTemporalOrder: request.strictTemporalOrder === true }
            : {})
        });
      } catch (error) {
        structuralError = error instanceof Error ? error.message : String(error);
        return;
      }
    }
    let communityFacts: ReturnType<typeof buildModularityFacts> | null = null;
    let factoredCommunityPartitions: ParsedModularityPartition[] | null = null;
    let communityPairwiseObjectiveFacts = "";
    let communityComponentFacts = "";
    let communityProgram = "";
    let communityConstraintDiagnosisProgram = "";
    let communityConstraintDiagnosisSpecs: CommunityConstraintRelaxationSpec[] = [];
    let communityOptions: ModularityCommunityOptions | null = null;
    let communityDomainCount = 0;
    let communityCandidateNodes: any[] = [];
    let communityCandidateIndexes: number[] = [];
    let communityCandidateReverseIndex: Record<number, string> = {};
    if (request.task === "communities") {
      try {
        if (communityConfigurationError) throw new Error(communityConfigurationError);
        const requestedMinimum = request.minimumCommunityCount ?? 0;
        const requestedMaximum = request.maximumCommunityCount ?? 0;
        if (!Number.isInteger(requestedMinimum) || requestedMinimum < 0 ||
          !Number.isInteger(requestedMaximum) || requestedMaximum < 0) {
          throw new Error("The minimum and maximum number of communities must be non-negative integers.");
        }
        if (requestedMinimum > 0 && requestedMaximum > 0 && requestedMinimum > requestedMaximum) {
          throw new Error("The minimum number of communities cannot exceed the maximum.");
        }
        const candidateNodes = request.group
          ? data.nodes.filter((node: any) => extractGroups(node).includes(request.group))
          : data.nodes;
        communityCandidateNodes = candidateNodes;
        if (candidateNodes.length === 0) {
          structuralError = "The selected group contains no candidate nodes in the visible projection.";
          return;
        }
        const candidateNodeIds = new Set(candidateNodes.map((node: any) => node.id));
        const candidateIndexes: number[] = [];
        for (const node of candidateNodes) {
          const candidateIndex = indexByNodeId.get(node.id);
          if (candidateIndex !== undefined) candidateIndexes.push(candidateIndex);
        }
        communityCandidateIndexes = [...candidateIndexes];
        const candidateReverseIndex: Record<number, string> = {};
        for (const candidateIndex of candidateIndexes) {
          const candidateId = (reverseIndex as Record<number, string>)[candidateIndex];
          if (candidateId) candidateReverseIndex[candidateIndex] = candidateId;
        }
        communityCandidateReverseIndex = candidateReverseIndex;
        communityEdgeLinks = [];
        communityEdgeRecords = [];
        const communityEdges = data.links.flatMap((link: any) => {
          const sourceId = normalizeGraphId(getGraphEndpointId(link.source));
          const targetId = normalizeGraphId(getGraphEndpointId(link.target));
          if (!candidateNodeIds.has(sourceId) || !candidateNodeIds.has(targetId)) return [];
          const source = indexByNodeId.get(sourceId);
          const target = indexByNodeId.get(targetId);
          if (source !== undefined && target !== undefined) {
            const mappedSourceId = link.sourceId ?? link.analysis?.id;
            communityEdgeRecords.push({
              identity: getStructuralEdgeIdentity(link),
              sourceNodeId: sourceId,
              targetNodeId: targetId,
              sourceIndex: source,
              targetIndex: target,
              ...(mappedSourceId === undefined || mappedSourceId === null ? {} : { sourceId: String(mappedSourceId) }),
              sourceIdGenerated: link.sourceIdGenerated === true,
              ...(configuredCommunityConstraints?.useEdgeWeights === true
                ? { weight: link.analysis?.weight as number | string }
                : {})
            });
          }
          if (source && target && request.explainCommunityContributions === true) communityEdgeLinks.push(link);
          return source && target ? [{
            source,
            target,
            ...(configuredCommunityConstraints?.useEdgeWeights === true
              ? { weight: link.analysis?.weight as number | string }
              : {})
          }] : [];
        });
        communityFacts = buildModularityFacts(candidateIndexes, communityEdges, {
          weighted: configuredCommunityConstraints?.useEdgeWeights === true,
          resolution: configuredCommunityConstraints?.resolution ?? 1,
          includePairwiseObjective: candidateIndexes.length <= MAX_PAIRWISE_MODULARITY_CANDIDATES
        });
        communityPairwiseObjectiveFacts = communityFacts.pairwiseObjectiveFacts ?? "";
        if (request.explainCommunityContributions === true) {
          communityEdgeIdentityFacts = buildMinimumEdgeSeparatorFacts(
            communityEdgeLinks,
            indexByNodeId,
            new Map<string, string>(data.nodes.map((node: any) => [
              String(node.id),
              String(node.label ?? node.id)
            ] as [string, string]))
          );
          structuralEdgeSourceIdById = communityEdgeIdentityFacts.displayIdByEdgeId;
        }
        communityDomainCount = communityFacts.candidateCount;
        if (communityFacts.edgeCount === 0) {
          structuralError = "Modularity is not defined for a projection without edges; select a group with at least one edge.";
          return;
        }
        if (communityFacts.totalWeight === 0) {
          structuralError = "Weighted modularity is not defined when the total weight of the selected projection is zero.";
          return;
        }

        const mustLinkPairs = resolveCommunityConstraintPairs(
          configuredCommunityConstraints?.mustLink,
          candidateNodes,
          indexByNodeId
        );
        const cannotLinkPairs = resolveCommunityConstraintPairs(
          configuredCommunityConstraints?.cannotLink,
          candidateNodes,
          indexByNodeId
        );
        const attributeBounds = resolveCommunityAttributeBounds(
          configuredCommunityConstraints?.attributeBounds,
          candidateNodes,
          indexByNodeId,
          request.explainCommunityInfeasibility === true,
          request.explainCommunityInfeasibility === true
        );
        const minCount = requestedMinimum > 0
          ? requestedMinimum
          : undefined;
        const maxCount = requestedMaximum > 0
          ? requestedMaximum
          : undefined;
        // With gamma > 0, merging positive-volume communities from disconnected
        // components strictly lowers modularity; global constraints can require that merge.
        const separateDisconnectedComponents = communityFacts.connectedComponentCount > 1 &&
          minCount === undefined &&
          maxCount === undefined &&
          mustLinkPairs.length === 0 &&
          cannotLinkPairs.length === 0 &&
          attributeBounds.length === 0;
        if (separateDisconnectedComponents) {
          communityComponentFacts = communityFacts.connectedComponentFacts;
        }
        communityOptions = {
          weighted: configuredCommunityConstraints?.useEdgeWeights === true,
          separateDisconnectedComponents,
          minCount,
          maxCount,
          mustLinkPairs,
          cannotLinkPairs,
          attributeBounds,
          includeContributions: request.explainCommunityContributions === true,
          ...(communityPairwiseObjectiveFacts && communityFacts.pairwiseObjectiveOffset !== undefined
            ? { pairwiseObjectiveOffset: communityFacts.pairwiseObjectiveOffset }
            : {})
        };
        communityProgram = buildMaximumModularityProgram(communityOptions);
        if (request.explainCommunityInfeasibility === true) {
          const builtDiagnosis = buildCommunityConstraintRelaxationProgram({
            ...communityOptions,
            diagnosisCosts: configuredCommunityConstraints?.diagnosisCosts
          });
          communityConstraintDiagnosisProgram = builtDiagnosis.program;
          communityConstraintDiagnosisSpecs = builtDiagnosis.constraints;
        }
      } catch (error) {
        structuralError = error instanceof Error ? error.message : String(error);
        return;
      }
    }
    const greedyMaximalKPlexFacts = request.task === "maximalKPlex" && request.enumerateAllMaximalKPlex !== true
      ? buildGreedyMaximalKPlexWitness(
        request.parameter,
        (request.group
          ? data.nodes.filter((node: any) => extractGroups(node).includes(request.group))
          : data.nodes
        ).map((node: any) => String(node.id)),
        data.links
      ).map((nodeId) => {
        const nodeIndex = indexByNodeId.get(nodeId);
        return nodeIndex === undefined ? "" : `in(${nodeIndex}).`;
      }).filter(Boolean).join("\n")
      : "";
    const program = request.task === "kPlex"
      ? ""
      : request.task === "maximalKPlex"
        ? request.enumerateAllMaximalKPlex === true
          ? buildMaximalKPlexProgram(request.parameter, request.group)
          : [greedyMaximalKPlexFacts, buildMaximalKPlexCertificateProgram(request.parameter, request.group)]
            .filter(Boolean).join("\n\n")
      : request.task === "kCore"
        ? buildKCoreProgram(
          request.parameter,
          request.group,
          false,
          graphDirection,
          graphDirection === "directed" ? request.kCoreMode as DirectedKCoreMode : undefined
        )
        : request.task === "components"
          ? buildConnectedComponentsProgram(request.group)
          : request.task === "weakComponents"
            ? buildWeaklyConnectedComponentsProgram(request.group)
          : request.task === "strongComponents"
            ? buildStronglyConnectedComponentsProgram(request.group)
          : request.task === "dominatingSet"
            ? buildMinimumDominatingSetProgram(request.group, request.targetGroup)
              : request.task === "minimumNodeSeparator"
              ? buildMinimumNodeSeparatorProgram(startIndex!, goalIndex!, request.group)
                : request.task === "minimumCostNodeSeparator"
                  ? buildMinimumCostNodeSeparatorProgram(startIndex!, goalIndex!, request.group)
              : request.task === "minimumEdgeSeparator"
                ? buildMinimumEdgeSeparatorProgram(startIndex!, goalIndex!, graphDirection)
                : request.task === "minimumCostEdgeSeparator"
                  ? buildMinimumCostEdgeSeparatorProgram(startIndex!, goalIndex!, graphDirection)
                : request.task === "communities"
                  ? communityProgram
                  : request.task === "typedPath"
                    ? typedPathProgram
                : buildMinimumHopPathProgram(
                  startIndex!, goalIndex!, request.parameter, request.group, graphDirection,
                  request.explainPathMinimality === true
                );
    const fullProgram = [facts.trim(), edgeSeparatorFacts?.facts.trim(), pathEdgeWitnessFacts?.facts.trim(), communityFacts?.facts.trim(), communityComponentFacts.trim(), communityPairwiseObjectiveFacts.trim(), program.trim()].filter(Boolean).join("\n\n") + "\n";
    const solverOptions = getStructuralSolverOptions(request.task, request.enumerateAllOptima);
    const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    solverRunning = true;
    const startedAt = performance.now();
    const deadline = startedAt + taskTimeoutMs;
    const runClingoWithinTaskBudget = (
      program: string,
      options: string[],
      modelLimit = 0
    ) => runWithRemainingSolverBudget(
      deadline,
      performance.now(),
      {
        Result: "ERROR",
        Error: `Time limit exceeded (${taskTimeoutMs} ms): the task budget is exhausted.`
      },
      (remainingMs) => callClingo(program, options, remainingMs, modelLimit)
    );
    let iterativeKCorePeeling: KCorePeelingStep[] | null = null;

    try {
      let result: any;
      let kPlexSearchComplete = false;
      let kPlexMaximumSize: number | undefined;
      if (request.task === "kPlex") {
        const candidateNodes = request.group
          ? data.nodes.filter((node: any) => extractGroups(node).includes(request.group))
          : data.nodes;
        const search = await searchMaximumKPlexWithAsp(
          request.parameter,
          candidateNodes.map((node: any) => String(node.id)),
          data.links,
          request.group,
          request.enumerateAllOptima === true,
          async (plexProgram, modelLimit) => {
            const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
            if (remainingMs === 0) return { Result: "TIMEOUT" };
            const queryProgram = [facts.trim(), plexProgram.trim()].filter(Boolean).join("\n\n") + "\n";
            return normalizeKPlexTimeoutResult(
              await callClingo(queryProgram, [], remainingMs, modelLimit)
            );
          }
        );
        if (!search.complete || !search.result || search.maximumSize < 1) {
          structuralError = `The solver did not prove the maximum s-plex cardinality within the overall limit (${taskTimeoutMs} ms); status: ${search.solverStatus ?? "no witness"}. A partial result is not shown as optimal.`;
          return;
        }
        result = search.result;
        kPlexSearchComplete = true;
        kPlexMaximumSize = search.maximumSize;
      } else if (request.task === "communities" && communityFacts && communityOptions &&
        communityFacts.candidateCount > MAX_PAIRWISE_MODULARITY_CANDIDATES &&
        communityOptions?.minCount === undefined && communityOptions?.maxCount === undefined &&
        (communityOptions?.mustLinkPairs?.length ?? 0) === 0 &&
        (communityOptions?.cannotLinkPairs?.length ?? 0) === 0 &&
        (communityOptions?.attributeBounds?.length ?? 0) === 0) {
        const factored = await solveModularityByPositiveWeightComponents(
          communityFacts,
          communityCandidateReverseIndex,
          {
            enumerateAllOptima: request.enumerateAllOptima === true,
            includeContributions: communityOptions.includeContributions,
            solve: (componentProgram, componentSolverOptions) =>
              runClingoWithinTaskBudget(componentProgram, componentSolverOptions)
          }
        );
        if (factored) {
          factoredCommunityPartitions = factored.partitions;
          result = factored.result;
        } else {
          result = await runClingoWithinTaskBudget(fullProgram, solverOptions);
        }

      } else {
        result = await runClingoWithinTaskBudget(
          fullProgram,
          solverOptions,
          (request.task === "typedPath" || request.task === "path")
            ? 1
            : request.task === "maximalKPlex"
              ? request.enumerateAllMaximalKPlex === true ? 0 : 1
              : 0
        );
      }
      if (result?.Result === "ERROR") {
        structuralError = result.Error || "clingo worker error.";
        return;
      }
      if (request.enumerateAllOptima === true && result?.Result !== "UNSATISFIABLE" &&
        !(request.task === "communities"
          ? hasCompleteOptimalModelEnumeration(result)
          : hasCompleteModelEnumeration(result))) {
        structuralError = request.task === "communities"
          ? "The modularity optimum was proven, but clingo does not confirm that all optima were enumerated. The co-membership summary is not available."
          : "clingo does not confirm that all requested optima were enumerated; the partial result was discarded.";
        return;
      }
      if (request.task === "maximalKPlex" && request.enumerateAllMaximalKPlex === true &&
        (result?.Result !== "SATISFIABLE" || !hasCompleteModelEnumeration(result))) {
        structuralError = `clingo does not confirm that all maximal s-plexes were enumerated (${result?.Result ?? "empty response"}); the partial list was discarded.`;
        return;
      }
      if (request.task === "kCore" && request.explainKCoreExclusions === true) {
        if (result?.Result !== "OPTIMUM FOUND") {
          structuralError = `The solver did not prove the k-core before generating the peeling certificate; status: ${result?.Result ?? "empty response"}.`;
          return;
        }
        const coreNodeIds = selectMaximumNodeSets(
          parseWitnessKCoreExplanations(result?.Call?.[0]?.Witnesses, reverseIndex).map((item) => item.nodeIds)
        )[0];
        if (!coreNodeIds) {
          structuralError = "The solver returned no readable k-core witness to verify the peeling certificate.";
          return;
        }
        const candidateNodes = request.group
          ? data.nodes.filter((node: any) => extractGroups(node).includes(request.group))
          : data.nodes;
        const activeNodeIds = new Set<string>(candidateNodes.map((node: any) => String(node.id)));
        const sortedCoreNodeIds = [...coreNodeIds].sort((left, right) => left.localeCompare(right));
        const peelingGroupsByIndex = new Map<number, string[]>();
        for (const node of data.nodes) {
          const nodeIndex = indexByNodeId.get(String(node.id));
          if (nodeIndex !== undefined) peelingGroupsByIndex.set(nodeIndex, extractGroups(node));
        }
        const peelingEdgeIndexPairs: Array<[number, number]> = [];
        for (const link of data.links) {
          const sourceIndex = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.source)));
          const targetIndex = indexByNodeId.get(normalizeGraphId(getGraphEndpointId(link.target)));
          if (sourceIndex !== undefined && targetIndex !== undefined) {
            peelingEdgeIndexPairs.push([sourceIndex, targetIndex]);
          }
        }
        const peelingSteps: KCorePeelingStep[] = [];
        let round = 0;
        while (true) {
          const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
          if (remainingMs <= 0) {
            structuralError = `Time limit exceeded during the ASP peeling certificate (${taskTimeoutMs} ms overall); the result is not complete.`;
            return;
          }
          const activeNodeIndices = [...activeNodeIds].map((nodeId) => indexByNodeId.get(nodeId));
          if (activeNodeIndices.some((index) => index === undefined)) {
            structuralError = "The active peeling domain does not match the ASP indices of the current projection.";
            return;
          }
          const roundProgram = buildKCorePeelingRoundProgram(
            request.parameter,
            activeNodeIndices as number[],
            request.group,
            graphDirection,
            graphDirection === "directed" ? request.kCoreMode as DirectedKCoreMode : undefined
          );
          const roundFacts = buildKCorePeelingRoundFacts(
            activeNodeIndices as number[],
            peelingEdgeIndexPairs,
            peelingGroupsByIndex,
            graphDirection
          );
          const roundResult = await callClingo(
            `${roundFacts}\n\n${roundProgram}\n`,
            [],
            remainingMs
          );
          if (roundResult?.Result === "ERROR") {
            structuralError = `The ASP peeling certificate was not completed: ${roundResult.Error || "clingo worker error"}`;
            return;
          }
          if (roundResult?.Result !== "SATISFIABLE") {
            structuralError = `The ASP peeling certificate returned ${roundResult?.Result ?? "an empty response"}.`;
            return;
          }
          round += 1;
          const roundSteps = parseWitnessKCorePeelingRound(
            roundResult?.Call?.[0]?.Witnesses,
            reverseIndex,
            round
          );
          if (!roundSteps) {
            structuralError = `The solver returned no readable witness for peeling round ${round}.`;
            return;
          }
          if (roundSteps.length === 0) break;
          const activeAtRoundStart = new Set(activeNodeIds);
          for (const step of roundSteps) {
            if (!activeAtRoundStart.has(step.nodeId) || step.survivingNeighborIds.some((neighborId) => !activeAtRoundStart.has(neighborId))) {
              structuralError = `The ASP witness of round ${round} includes nodes outside the active domain.`;
              return;
            }
            if (step.survivingNeighborIds.length >= request.parameter) {
              structuralError = `The ASP witness of round ${round} does not justify excluding ${step.nodeId} at the required degree.`;
              return;
            }
            peelingSteps.push(step);
          }
          for (const step of roundSteps) activeNodeIds.delete(step.nodeId);
          if (round > candidateNodes.length) {
            structuralError = "The ASP peeling certificate did not reach a fixed point within the number of candidate nodes.";
            return;
          }
        }
        if ([...activeNodeIds].sort((left, right) => left.localeCompare(right)).join("\u0000") !== sortedCoreNodeIds.join("\u0000")) {
          structuralError = "The core derived from the ASP rounds does not match the optimal k-core of the main query.";
          return;
        }
        iterativeKCorePeeling = peelingSteps;
      }
      const elapsed = performance.now() - startedAt;
      if ((request.task === "components" || request.task === "weakComponents" || request.task === "strongComponents") && result?.Result !== "SATISFIABLE") {
        structuralError = `The solver returned no partition: ${result?.Result ?? "empty response"}.`;
        return;
      }
      if (request.task === "path" && result?.Result === "UNSATISFIABLE") {
        structuralOutcomeMessage = `No simple path connects the chosen nodes within ${formatPathLengthBound(request.parameter)} in the selected projection and group.`;
        setGraph2DProvenInfeasibility("Shortest path", "no path satisfies the terminals and the length limit");
        if (request.explainPathMinimality === true) {
          const noRouteProgram = buildBoundedPathNoRouteProgram(
            startIndex!, goalIndex!, request.parameter, request.group, graphDirection
          );
          const noRouteResult = await runClingoWithinTaskBudget(
            [facts.trim(), pathEdgeWitnessFacts?.facts.trim(), noRouteProgram.trim()].filter(Boolean).join("\n\n") + "\n",
            []
          );
          if (noRouteResult?.Result === "SATISFIABLE") {
            const certificate = parseBoundedPathNoRouteCertificate(
              noRouteResult?.Call?.[0]?.Witnesses,
              reverseIndex,
              request.parameter,
              request.goalNodeId ?? ""
            );
            if (certificate) {
              structuralPathNoRouteCertificate = certificate;
            } else {
              structuralError = "The path is impossible, but the diagnosis was not verified: no complete bounded-reachability certificate was returned.";
            }
          } else {
            const failureDetail = typeof noRouteResult?.Error === "string" ? noRouteResult.Error.trim() : "";
            structuralError = `The path is impossible, but the diagnosis was not verified: the bounded-reachability certificate was not completed (${noRouteResult?.Result ?? "empty response"})${failureDetail ? `: ${failureDetail}` : "."}`;
          }
        }
        return;
      }
      if (request.task === "typedPath" && result?.Result === "UNSATISFIABLE") {
        structuralOutcomeMessage = request.pathTemporalSemantics === "coValid"
          ? "No simple path follows the typed sequence with all edges valid at the same instant."
          : request.pathTemporalSemantics === "orderedByStart"
            ? `No simple path follows the typed sequence with validity starts that are ${request.strictTemporalOrder === true ? "strictly increasing" : "non-decreasing"}.`
            : "No simple path connects the chosen nodes following the exact sequence of edge types in the selected projection and group.";
        setGraph2DProvenInfeasibility("Typed path", "no path satisfies the terminals and the configured constraints");
        if (request.explainTypedPathNoRoute === true) {
          const edgeTypeSequence = request.pathEdgeTypeSequence ?? [];
          const temporalSemantics = request.pathTemporalSemantics ?? "static";
          const noRouteOptions = {
            startNode: startIndex!,
            goalNode: goalIndex!,
            edgeTypeSequence,
            direction: graphDirection,
            group: request.group
          };
          if (temporalSemantics === "static") {
            const noRouteProgram = buildTypedPathNoRouteProgram(noRouteOptions);
            const noRouteResult = await runClingoWithinTaskBudget(
              `${facts.trim()}\n\n${noRouteProgram}\n`,
              []
            );
            if (noRouteResult?.Result === "SATISFIABLE") {
              structuralTypedPathNoRouteCertificate = parseTypedPathNoRouteCertificate(
                noRouteResult?.Call?.[0]?.Witnesses,
                reverseIndex,
                edgeTypeSequence
              ) ?? undefined;
              if (!structuralTypedPathNoRouteCertificate) {
                structuralError = "The path is impossible, but the diagnosis was not verified: no complete reachable-prefix certificate was returned.";
              }
            } else {
              const failureDetail = typeof noRouteResult?.Error === "string" ? noRouteResult.Error.trim() : "";
              structuralError = `The path is impossible, but the diagnosis was not verified: the reachable-prefix certificate was not completed (${noRouteResult?.Result ?? "empty response"})${failureDetail ? `: ${failureDetail}` : "."}`;
            }
          } else {
            const temporalOptions = {
              ...noRouteOptions,
              temporalSemantics,
              ...(temporalSemantics === "orderedByStart"
                ? { strictTemporalOrder: request.strictTemporalOrder === true }
                : {})
            } as TypedPathOptions & { temporalSemantics: TypedPathTemporalSemantics };
            const noRouteProgram = buildTypedPathTemporalNoRouteProgram(temporalOptions);
            const noRouteResult = await runClingoWithinTaskBudget(
              `${facts.trim()}\n\n${noRouteProgram}\n`,
              getStructuralCounterfactualSolverOptions(),
              0
            );
            if (noRouteResult?.Result === "OPTIMUM FOUND") {
              const candidateNodeIds = (request.group
                ? data.nodes.filter((node: any) => extractGroups(node).includes(request.group))
                : data.nodes).map((node: any) => String(node.id));
              structuralTypedPathNoRouteCertificate = parseTypedPathTemporalNoRouteCertificate(
                noRouteResult?.Call?.[0]?.Witnesses,
                temporalOptions,
                temporalTypedPathEdgeRecords,
                candidateNodeIds,
                reverseIndex,
                typedPathEdgeIdentityFacts?.reverseEdgeIndex ?? {},
                temporalEncoding.decode
              ) ?? undefined;
              if (!structuralTypedPathNoRouteCertificate) {
                structuralError = "The path is impossible, but the diagnosis was not verified: the temporal certificate does not match the independent reachability check.";
              }
            } else {
              const failureDetail = typeof noRouteResult?.Error === "string" ? noRouteResult.Error.trim() : "";
              structuralError = `The path is impossible, but the diagnosis was not verified: the temporal certificate was not completed (${noRouteResult?.Result ?? "empty response"})${failureDetail ? `: ${failureDetail}` : "."}`;
            }
          }
        }
        return;
      }
      if (request.task === "dominatingSet" && result?.Result === "UNSATISFIABLE") {
        structuralError = "";
        structuralOutcomeMessage = "No set of the selected candidates covers all target nodes.";
        setGraph2DProvenInfeasibility(
          "Minimum coverage",
          "no candidate node set covers all selected target nodes"
        );
        const feasibilityProgram = buildDominatingSetFeasibilityProgram(
          request.group,
          request.targetGroup ?? ""
        );
        const feasibilityResult = await runClingoWithinTaskBudget(
          `${facts.trim()}\n\n${feasibilityProgram}\n`,
          []
        );
        if (feasibilityResult?.Result !== "SATISFIABLE") {
          const failureDetail = typeof feasibilityResult?.Error === "string"
            ? feasibilityResult.Error.trim()
            : "";
          structuralError = `Coverage is impossible, but the verification of the uncovered nodes was not completed (status: ${feasibilityResult?.Result ?? "empty response"})${failureDetail ? `: ${failureDetail}` : "."}`;
          return;
        }

        const certificate = parseDominatingSetFeasibilityCertificate(
          feasibilityResult?.Call?.[0]?.Witnesses,
          reverseIndex
        );
        if (!certificate) {
          structuralError = "Coverage is impossible, but the verification of the uncovered nodes produced no readable result.";
          return;
        }

        const candidateIds: string[] = data.nodes
          .filter((node: any) => !request.group || extractGroups(node).includes(request.group))
          .map((node: any) => String(normalizeGraphId(node.id)));
        const targetIds: string[] = data.nodes
          .filter((node: any) => !request.targetGroup || extractGroups(node).includes(request.targetGroup))
          .map((node: any) => String(normalizeGraphId(node.id)));
        const expectedUncoverableIds = verifyDominatingSetFeasibilityCertificate(
          certificate,
          candidateIds,
          targetIds,
          data.links.map((link: any) => [
            String(normalizeGraphId(getLinkEndId(link.source))),
            String(normalizeGraphId(getLinkEndId(link.target)))
          ] as [string, string])
        );
        if (!expectedUncoverableIds) {
          structuralError = "Coverage is impossible, but the verification of the uncovered nodes failed the independent check on the current graph.";
          return;
        }

        structuralDominatingSetUncoverableTargetNodeIds = expectedUncoverableIds;
        setGraph2DProvenInfeasibility("Minimum coverage", "the uncovered nodes are verified on the current projection");
        return;
      }
      if (request.task === "minimumNodeSeparator" && result?.Result === "UNSATISFIABLE") {
        structuralOutcomeMessage = "No separator exists using only the selected removable nodes; for example, a directed edge between the terminals cannot be cut by removing intermediate nodes.";
        setGraph2DProvenInfeasibility("Node separator", "no permitted set separates the terminals");
        return;
      }
      if (request.task === "minimumCostNodeSeparator" && result?.Result === "UNSATISFIABLE") {
        structuralOutcomeMessage = "No node separator exists with the configured costs and removable group; a directed edge between protected terminals cannot be cut.";
        setGraph2DProvenInfeasibility("Minimum-cost node separator", "no permitted set separates the terminals");
        return;
      }
      if (request.task === "communities" && result?.Result === "UNSATISFIABLE") {
        structuralOutcomeMessage = "The configured community constraints admit no partition of the selected group.";
        setGraph2DProvenInfeasibility("Communities", "the configured constraints admit no partition");
        if (request.explainCommunityInfeasibility !== true) return;
        if (!communityConstraintDiagnosisProgram || communityConstraintDiagnosisSpecs.length === 0) {
          structuralCommunityConstraintDiagnosisError = "There are no relaxable configuration constraints in the query: check the projection, attributes and task prerequisites.";
          return;
        }
        const diagnosisProgram = [communityFacts?.facts.trim(), communityConstraintDiagnosisProgram]
          .filter(Boolean)
          .join("\n\n") + "\n";
        const diagnosisResult = await runClingoWithinTaskBudget(
          diagnosisProgram,
          getStructuralSolverOptions("communities", request.enumerateAllOptima === true),
          0
        );
        if (diagnosisResult?.Result !== "OPTIMUM FOUND") {
          structuralCommunityConstraintDiagnosisError = diagnosisResult?.Error ??
            `The diagnosis did not prove the minimum relaxation within the remaining budget (${diagnosisResult?.Result ?? "empty response"}).`;
          return;
        }
        try {
          structuralCommunityConstraintDiagnoses = parseCommunityConstraintDiagnosisResult(
            diagnosisResult,
            communityCandidateReverseIndex,
            communityConstraintDiagnosisSpecs,
            { requireAllOptima: request.enumerateAllOptima === true }
          );
          if (structuralCommunityConstraintDiagnoses.length === 0) {
            structuralCommunityConstraintDiagnosisError = "The solver returned no verifiable minimal diagnosis.";
          } else {
            structuralCommunityConstraintDiagnosesAllEnumerated = request.enumerateAllOptima === true;
          }
        } catch (error) {
          structuralCommunityConstraintDiagnosisError = error instanceof Error ? error.message : String(error);
        }
        return;
      }
      const emptyEdgeCutIsTrivial = edgeSeparatorTask &&
        Object.keys(edgeSeparatorFacts?.reverseEdgeIndex ?? {}).length === 0 &&
        result?.Result === "SATISFIABLE";
      const typedPathHasWitness = request.task === "typedPath" && result?.Result === "SATISFIABLE";
      const shortestPathHasWitness = request.task === "path" && result?.Result === "SATISFIABLE";
      const kPlexHasWitness = request.task === "kPlex" && kPlexSearchComplete && result?.Result === "SATISFIABLE";
      const maximalKPlexHasWitness = request.task === "maximalKPlex" && result?.Result === "SATISFIABLE";
      const componentTask = request.task === "components" || request.task === "weakComponents" || request.task === "strongComponents";
      if (!componentTask && !shortestPathHasWitness && !typedPathHasWitness && !kPlexHasWitness && !maximalKPlexHasWitness && !String(result?.Result ?? "").includes("OPTIMUM") && !emptyEdgeCutIsTrivial) {
        structuralError = request.task === "maximalKPlex"
          ? request.enumerateAllMaximalKPlex === true
            ? `The solver did not complete the enumeration of inclusion-maximal s-plexes: ${result?.Result ?? "empty response"}.`
            : `The solver did not certify the maximal witness built by the greedy strategy: ${result?.Result ?? "empty response"}.`
          : `The solver did not prove an optimum: ${result?.Result ?? "empty response"}.`;
        return;
      }

      if (request.task === "components") {
        structuralResults = parseWitnessComponents(result?.Call?.[0]?.Witnesses, reverseIndex);
      } else if (request.task === "weakComponents") {
        structuralResults = parseWitnessWeakComponents(result?.Call?.[0]?.Witnesses, reverseIndex);
      } else if (request.task === "strongComponents") {
        structuralResults = parseWitnessStrongComponents(result?.Call?.[0]?.Witnesses, reverseIndex);
      } else if (request.task === "path") {
        const path = parseWitnessMinimumHopPathWitness(
          result?.Call?.[0]?.Witnesses,
          reverseIndex,
          pathEdgeWitnessFacts?.reverseEdgeIndex ?? {},
          true
        );
        if (!path) {
          structuralError = "The solver returned no readable path with a witness record for each step.";
          return;
        }
        if (request.explainPathMinimality === true && !path.minimalityCertificate) {
          structuralError = "The solver did not return the required ASP minimality certificate.";
          return;
        }
        structuralResults = [path.nodeIds];
        structuralPathEdgeIdsByStep = path.edgeIdsByStep;
        structuralPathMinimality = path.minimalityCertificate;
        structuralEdgeSourceIdById = pathEdgeWitnessFacts?.displayIdByEdgeId ?? {};
      } else if (request.task === "typedPath") {
        const typedPath = request.pathTemporalSemantics && request.pathTemporalSemantics !== "static"
          ? parseWitnessTemporalTypedPath(
            result?.Call?.[0]?.Witnesses,
            reverseIndex,
            typedPathEdgeIdentityFacts?.reverseEdgeIndex ?? {},
            temporalTypedPathEdgeRecords,
            {
              startNode: startIndex!,
              goalNode: goalIndex!,
              edgeTypeSequence: request.pathEdgeTypeSequence ?? [],
              direction: graphDirection,
              group: request.group,
              temporalSemantics: request.pathTemporalSemantics,
              ...(request.pathTemporalSemantics === "orderedByStart"
                ? { strictTemporalOrder: request.strictTemporalOrder === true }
                : {})
            },
            temporalEncoding.decode
          )
          : parseWitnessTypedPath(
            result?.Call?.[0]?.Witnesses,
            reverseIndex,
            typedPathEdgeIdentityFacts?.reverseEdgeIndex ?? {},
            request.pathEdgeTypeSequence?.length ?? 0
          );
        if (!typedPath) {
          structuralError = "The solver returned no readable, verifiable typed path for every step and selected semantics.";
          return;
        }
        structuralResults = [typedPath.nodeIds];
        structuralPathEdgeIdsByStep = typedPath.edgeIdsByStep;
        structuralPathTemporalSemantics = request.pathTemporalSemantics ?? "static";
        if (request.pathTemporalSemantics && request.pathTemporalSemantics !== "static") {
          const temporalPath = typedPath as TypedPathTemporalResult;
          structuralPathCommonTimeValue = temporalPath.commonTimeValue;
          structuralPathStartTimeValuesByStep = temporalPath.startTimeValuesByStep ?? [];
        }
        structuralEdgeSourceIdById = typedPathEdgeIdentityFacts?.displayIdByEdgeId ?? {};
      } else if (request.task === "dominatingSet") {
        const explanations = parseWitnessDominatingSetExplanations(
          result?.Call?.[0]?.Witnesses,
          reverseIndex
        );
        structuralResults = selectMinimumNodeSets(explanations.map((item) => item.nodeIds));
        const selectedKeys = new Set(structuralResults.map(getNodeSetSignature));
        structuralDominatingSetSupportBySetKey = Object.fromEntries(explanations
          .filter((item) => selectedKeys.has(getNodeSetSignature(item.nodeIds)))
          .map((item) => [
            getNodeSetSignature(item.nodeIds),
            mapDominatingSetSupportPairsToRecords(item.coveragePairs, data.links)
          ]));
      } else if (nodeSeparatorTask) {
        const explanations = parseWitnessRemovedNodeSetExplanations(result?.Call?.[0]?.Witnesses, reverseIndex);
        const removedNodeWitnesses = explanations.map((item) => item.removedIds);
        const removalCostByNodeId = Object.fromEntries(data.nodes.flatMap((node: any) => {
          const cost = Number(node.analysis?.removalCost);
          return Number.isSafeInteger(cost) && cost > 0 ? [[node.id, cost]] : [];
        }));
        structuralSeparatorRemovalCostById = request.task === "minimumCostNodeSeparator" ? removalCostByNodeId : {};
        structuralResults = request.task === "minimumCostNodeSeparator"
          ? selectMinimumCostNodeSets(removedNodeWitnesses, removalCostByNodeId)
          : selectMinimumNodeSets(removedNodeWitnesses);
        const optimalKeys = new Set(structuralResults.map(getNodeSetSignature));
        structuralSeparatorReachableBySetKey = Object.fromEntries(explanations
          .filter((item) => optimalKeys.has(getNodeSetSignature(item.removedIds)))
          .map((item) => [getNodeSetSignature(item.removedIds), item.reachableNodeIds]));
      } else if (edgeSeparatorTask) {
        const explanations = parseWitnessRemovedEdgeSetExplanations(
          result?.Call?.[0]?.Witnesses,
          edgeSeparatorFacts?.reverseEdgeIndex ?? {},
          reverseIndex
        );
        const removedEdgeWitnesses = explanations.map((item) => item.removedIds);
        structuralSeparatorRemovalCostById = request.task === "minimumCostEdgeSeparator" ? { ...(edgeSeparatorFacts?.removalCostByEdgeId ?? {}) } : {};
        structuralResults = request.task === "minimumCostEdgeSeparator"
          ? selectMinimumCostEdgeSets(removedEdgeWitnesses, edgeSeparatorFacts?.removalCostByEdgeId ?? {})
          : selectMinimumEdgeSets(removedEdgeWitnesses);
        const optimalKeys = new Set(structuralResults.map(getNodeSetSignature));
        structuralSeparatorReachableBySetKey = Object.fromEntries(explanations
          .filter((item) => optimalKeys.has(getNodeSetSignature(item.removedIds)))
          .map((item) => [getNodeSetSignature(item.removedIds), item.reachableNodeIds]));
        structuralEdgeSourceIdById = edgeSeparatorFacts?.displayIdByEdgeId ?? {};
      } else if (request.task === "communities") {
        if (result?.Result === "UNSATISFIABLE") {
          structuralError = communityAttributeBoundCount > 0
            ? "No partition satisfies all configured community constraints on the candidate projection."
            : "No partition satisfies the configured community constraints.";
          return;
        }
        structuralCommunityPartitions = deriveCommunityAttributeBoundCounts(
          selectMaximumModularityPartitions(
            factoredCommunityPartitions ??
              parseWitnessModularityPartitions(result?.Call?.[0]?.Witnesses, reverseIndex)
          ),
          communityCandidateNodes,
          configuredCommunityConstraints?.attributeBounds
        );
        if (request.explainCommunityContributions === true && communityEdgeIdentityFacts) {
          structuralCommunityPartitions = structuralCommunityPartitions.map((partition) => ({
            ...partition,
            communityContributions: mapModularityContributionsToRecords(
              partition.communityContributions ?? [],
              communityEdgeLinks
            )
          }));
          structuralEdgeSourceIdById = communityEdgeIdentityFacts.displayIdByEdgeId;
        }
        if (structuralCommunityPartitions.length === 0) {
          structuralError = "The solver returned no readable community partition.";
          return;
        }
        if (result?.Result === "OPTIMUM FOUND" && communityFacts && communityOptions) {
          communityPairMembershipContext = {
            baseFacts: [
              facts.trim(),
              communityFacts.facts.trim(),
              communityComponentFacts.trim(),
              communityPairwiseObjectiveFacts.trim()
            ].filter(Boolean).join("\n\n") + "\n",
            graphFacts: facts.trim(),
            options: communityOptions,
            reverseIndex: communityCandidateReverseIndex,
            indexByNodeId: new Map(communityCandidateNodes.flatMap((node: any) => {
              const nodeId = String(node.id);
              const index = indexByNodeId.get(nodeId);
              return index === undefined ? [] : [[nodeId, index] as [string, number]];
            })),
            candidateNodeIds: new Set(communityCandidateNodes.map((node: any) => String(node.id))),
            globalScaledScore: structuralCommunityPartitions[0].scaledScore,
            communityEdgeRecords: [...communityEdgeRecords],
            candidateIndexes: [...communityCandidateIndexes],
            resolution: configuredCommunityConstraints?.resolution ?? 1
          };
        }
      } else if (request.task === "kPlex" || request.task === "maximalKPlex") {
        const maximalExplanations = request.task === "maximalKPlex"
          ? parseWitnessMaximalKPlexExplanations(result?.Call?.[0]?.Witnesses, reverseIndex)
          : [];
        const explanations = request.task === "maximalKPlex"
          ? maximalExplanations
          : parseWitnessKPlexExplanations(result?.Call?.[0]?.Witnesses, reverseIndex);
        if (request.task === "kPlex") {
          structuralResults = selectMaximumNodeSets(explanations.map((item) => item.nodeIds));
          if (structuralResults.length === 0 || structuralResults.some((nodeIds) => nodeIds.length !== kPlexMaximumSize)) {
            structuralError = "The ASP proof of the maximum cardinality does not contain a complete witness of the expected size.";
            return;
          }
        } else {
          structuralResults = explanations
            .map((item) => item.nodeIds)
            .sort((left, right) => getNodeSetSignature(left).localeCompare(getNodeSetSignature(right)));
          if (structuralResults.length === 0 || structuralResults.some((nodeIds) => nodeIds.length === 0)) {
            structuralError = "The solver returned no readable maximal s-plexes in the candidate domain.";
            return;
          }
        }
        const selectedKeys = new Set(structuralResults.map(getNodeSetSignature));
        structuralKPlexMissingPairsBySetKey = Object.fromEntries(explanations
          .filter((item) => selectedKeys.has(getNodeSetSignature(item.nodeIds)))
          .map((item) => [getNodeSetSignature(item.nodeIds), item.missingTiePairs]));
        structuralKPlexMaximalityBySetKey = Object.fromEntries(maximalExplanations
          .filter((item) => selectedKeys.has(getNodeSetSignature(item.nodeIds)))
          .map((item) => [getNodeSetSignature(item.nodeIds), item]));
      } else if (request.task === "kCore") {
        const explanations = parseWitnessKCoreExplanations(
          result?.Call?.[0]?.Witnesses,
          reverseIndex
        );
        structuralResults = selectMaximumNodeSets(explanations.map((item) => item.nodeIds));
        const selectedKeys = new Set(structuralResults.map(getNodeSetSignature));
        structuralKCoreSupportBySetKey = Object.fromEntries(explanations
          .filter((item) => selectedKeys.has(getNodeSetSignature(item.nodeIds)))
          .map((item) => [
            getNodeSetSignature(item.nodeIds),
            mapKCoreSupportPairsToRecords(
              item.supportPairs,
              data.links,
              graphDirection === "directed" ? request.kCoreMode as DirectedKCoreMode : "undirected"
            )
          ]));
        structuralKCorePeelingBySetKey = request.explainKCoreExclusions === true
          ? Object.fromEntries(explanations
            .filter((item) => selectedKeys.has(getNodeSetSignature(item.nodeIds)))
            .map((item) => [
              getNodeSetSignature(item.nodeIds),
              mapKCorePeelingStepsToRecords(
                iterativeKCorePeeling ?? item.peeling,
                data.links,
                graphDirection === "directed" ? request.kCoreMode as DirectedKCoreMode : "undirected"
              )
            ]))
          : {};
        if (request.includeKCoreNumbers === true) {
          const profileNodes = data.nodes.filter((node: any) =>
            !request.group || extractGroups(node).includes(request.group)
          );
          const profileStartedAt = performance.now();
          structuralKCoreNumbers = Object.fromEntries(computeKCoreNumbers(
            profileNodes.map((node: any) => String(node.id)),
            data.links,
            graphDirection,
            graphDirection === "directed" ? request.kCoreMode as DirectedKCoreMode : undefined
          ));
          structuralKCoreProfileTimeMs = performance.now() - profileStartedAt;
        }
        const labels = new Map<string, string>(data.nodes.map((node: any) => [
          String(node.id),
          String(node.label ?? node.id)
        ] as [string, string]));
        structuralEdgeSourceIdById = buildMinimumEdgeSeparatorFacts(
          data.links,
          indexByNodeId,
          labels
        ).displayIdByEdgeId;
      } else {
        structuralResults = selectMaximumNodeSets(parseWitnessNodeSets(result?.Call?.[0]?.Witnesses, reverseIndex));
      }
      structuralStats = {
        task: request.task,
        parameter: request.parameter,
        timeMs: elapsed,
        completionLabel: buildGraph2DStructuralCompletionLabel({
          task: request.task,
          resultStatus: result?.Result,
          completeModelEnumeration: hasCompleteModelEnumeration(result),
          maximumKPlexSearchComplete: kPlexSearchComplete,
          hasSolution: structuralResults.length > 0,
          enumerateAllOptima: request.enumerateAllOptima === true,
          enumerateAllMaximalKPlex: request.enumerateAllMaximalKPlex === true
        }),
        nodesCount: request.task === "communities" ? communityDomainCount : data.nodes.length,
        linksCount: request.task === "communities" ? communityFacts?.edgeCount ?? 0 : data.links.length,
        targetCount: request.task === "dominatingSet"
          ? request.targetGroup
            ? data.nodes.filter((node: any) => extractGroups(node).includes(request.targetGroup ?? "")).length
            : data.nodes.length
          : undefined,
        targetGroup: request.targetGroup,
        modularity: request.task === "communities" && communityFacts
          ? structuralCommunityPartitions[0].scaledScore /
            (4 * communityFacts.totalWeight * communityFacts.totalWeight * communityFacts.resolutionDenominator)
          : undefined,
        modularityResolution: request.task === "communities" ? communityFacts?.displayResolution : undefined,
        modularityResolutionNumerator: request.task === "communities" ? communityFacts?.resolutionNumerator : undefined,
        modularityResolutionDenominator: request.task === "communities" ? communityFacts?.resolutionDenominator : undefined,
        communityCount: request.task === "communities" ? structuralCommunityPartitions[0]?.communities.length : undefined,
        edgeCount: request.task === "communities" ? communityFacts?.edgeCount : undefined,
        scaledTotalEdgeWeight: request.task === "communities" ? communityFacts?.totalWeight : undefined,
        displayTotalEdgeWeight: request.task === "communities" ? communityFacts?.displayTotalWeight : undefined,
        edgeWeightScaleFactor: request.task === "communities" ? communityFacts?.weightScaleFactor : undefined,
        weightedModularity: request.task === "communities" ? communityFacts?.weighted : undefined,
        minimumCutCost: request.task === "minimumCostEdgeSeparator"
          ? (structuralResults[0] ?? []).reduce(
            (sum, edgeId) => sum + (edgeSeparatorFacts?.removalCostByEdgeId[edgeId] ?? 0),
            0
          )
          : undefined,
        minimumNodeRemovalCost: request.task === "minimumCostNodeSeparator"
          ? (structuralResults[0] ?? []).reduce((sum, nodeId) => {
            const node = data.nodes.find((candidate: any) => candidate.id === nodeId);
            return sum + Number(node?.analysis?.removalCost ?? 0);
          }, 0)
          : undefined
      };
      clearGraphNeighborhoodFocus();
      clearGraph2DOverlay();
      const firstWitnessIds = structuralResults[0] ?? [];
      if (request.task === "minimumNodeSeparator" || request.task === "minimumCostNodeSeparator") {
        graph2DNodeAnnotations = Object.fromEntries(firstWitnessIds.map((nodeId) => [
          nodeId,
          "Removed node · separator"
        ]));
      } else if (request.task === "minimumEdgeSeparator" || request.task === "minimumCostEdgeSeparator") {
        graph2DEdgeAnnotations = Object.fromEntries(firstWitnessIds.map((edgeId) => [
          edgeId,
          { label: "Removed edge", color: "#b4233c", dashPattern: "dotted" }
        ]));
      }
      if (edgeSeparatorTask) {
        highlightedEdgeIds = new Set(structuralResults[0] ?? []);
        cliqueNodes = new Set();
        refreshLinkVisuals();
      } else if (request.task === "path" || request.task === "typedPath") {
        highlightedEdgeIds = new Set(structuralPathEdgeIdsByStep.flat());
        cliqueNodes = new Set(structuralResults[0] ?? []);
        refreshLinkVisuals();
      } else if (request.task === "communities") {
        highlightedEdgeIds = new Set();
        cliqueNodes = new Set();
        refreshLinkVisuals();
      } else {
        const dominatingSetOverlay = request.task === "dominatingSet"
          ? getDominatingSetCoverageOverlay(firstWitnessIds)
          : null;
        highlightedEdgeIds = new Set(dominatingSetOverlay?.edgeIds ?? []);
        if (dominatingSetOverlay) graph2DEdgeAnnotations = dominatingSetOverlay.edgeAnnotations;
        cliqueNodes = new Set(structuralResults[0] ?? []);
        refreshLinkVisuals();
      }
      refreshNodeVisuals();
    } catch (error) {
      structuralError = error instanceof Error ? error.message : String(error);
    } finally {
      solverRunning = false;
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function probeCommunityPairOptimumMembership(pair: [string, string]) {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    structuralCommunityPairMembership = null;
    structuralCommunityPairMembershipError = "";
    structuralCommunityPairMembershipTimeMs = undefined;
    const context = communityPairMembershipContext;
    if (!context) {
      structuralCommunityPairMembershipError = "Recompute the modularity first: the reference optimum is no longer available for the current projection.";
      return;
    }
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some((nodeId) => typeof nodeId !== "string" || !nodeId)) {
      structuralCommunityPairMembershipError = "Choose two distinct candidate nodes.";
      return;
    }
    const [leftNodeId, rightNodeId] = pair;
    if (leftNodeId === rightNodeId) {
      structuralCommunityPairMembershipError = "Choose two different nodes.";
      return;
    }
    if (!context.candidateNodeIds.has(leftNodeId) || !context.candidateNodeIds.has(rightNodeId)) {
      structuralCommunityPairMembershipError = "Both nodes must belong to the candidate domain of the modularity analysis.";
      return;
    }
    const leftNode = context.indexByNodeId.get(leftNodeId);
    const rightNode = context.indexByNodeId.get(rightNodeId);
    if (leftNode === undefined || rightNode === undefined) {
      structuralCommunityPairMembershipError = "The selected pair cannot be mapped in the current ASP domain.";
      return;
    }

    try {
      const programs = buildCommunityPairMembershipPrograms(context.options, [leftNode, rightNode]);
      const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      const deadline = performance.now() + timeoutMs;
      const startedAt = performance.now();
      solverRunning = true;
      structuralCommunityPairMembershipRunning = true;
      const probe = async (kind: "together" | "separate", program: string): Promise<number | null> => {
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`overall budget exhausted before the query with the ${getCommunityPairConstraintLabel(kind)}`);
        const result = await callClingo(
          `${context.baseFacts}\n${program}\n`,
          getStructuralSolverOptions("communities"),
          remainingMs
        );
        if (result?.Result === "ERROR") {
          throw new Error(result.Error || `clingo worker error in query ${kind}.`);
        }
        if (result?.Result === "UNSATISFIABLE") return null;
        if (result?.Result !== "OPTIMUM FOUND") {
          throw new Error(`clingo did not prove the optimum of the query with the ${getCommunityPairConstraintLabel(kind)} (${result?.Result ?? "empty response"}).`);
        }
        const optimumPartitions = selectMaximumModularityPartitions(
          parseWitnessModularityPartitions(result?.Call?.[0]?.Witnesses, context.reverseIndex)
        );
        if (optimumPartitions.length === 0) {
      throw new Error(`Query ${kind} returned no readable modularity score.`);
        }
        const selectedPartition = optimumPartitions[0];
        const pairIsTogether = selectedPartition.communities.some((community) =>
          community.includes(leftNodeId) && community.includes(rightNodeId)
        );
        if ((kind === "together" && !pairIsTogether) || (kind === "separate" && pairIsTogether)) {
          throw new Error(`The optimal witness of query ${kind} does not satisfy the required pair constraint.`);
        }
        return selectedPartition.scaledScore;
      };
      const togetherScore = await probe("together", programs.together);
      const separateScore = await probe("separate", programs.separate);
      structuralCommunityPairMembership = classifyCommunityPairOptimumMembership(
        pair,
        context.globalScaledScore,
        togetherScore,
        separateScore
      );
      structuralCommunityPairMembershipTimeMs = performance.now() - startedAt;
    } catch (error) {
      structuralCommunityPairMembershipError = error instanceof Error
        ? `Classification discarded: ${error.message}`
        : `Classification discarded: ${String(error)}`;
      structuralCommunityPairMembershipTimeMs = undefined;
    } finally {
      structuralCommunityPairMembershipRunning = false;
      solverRunning = false;
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runCommunityTopologyCounterfactual(request: {
    pair: [string, string];
    relation: "always" | "sometimes" | "never";
  }) {
    if (solverRunning || !clingoWorker) return;
    clearGraph2DOverlay();
    structuralCommunityTopologyCounterfactual = null;
    structuralCommunityTopologyCounterfactualError = "";
    structuralCommunityTopologyCounterfactualTimeMs = undefined;
    const context = communityPairMembershipContext;
    if (!context) {
      structuralCommunityTopologyCounterfactualError = "Recompute the modularity first on the current projection.";
      return;
    }
    if (!Array.isArray(request?.pair) || request.pair.length !== 2 ||
      request.pair.some((nodeId) => typeof nodeId !== "string" || !nodeId) ||
      request.pair[0] === request.pair[1] ||
      !["always", "sometimes", "never"].includes(request.relation)) {
      structuralCommunityTopologyCounterfactualError = "Select a distinct pair and a valid target relation.";
      return;
    }
    if (request.pair.some((nodeId) => !context.candidateNodeIds.has(nodeId))) {
      structuralCommunityTopologyCounterfactualError = "The pair must belong to the candidate domain of the current analysis.";
      return;
    }

    const configuredEdits = configuredCommunityConstraints?.topologyCounterfactuals?.edgeEdits ?? [];
    const projectedNodeBySourceId = new Map<string, string>();
    for (const node of originalData?.nodes ?? []) {
      const nodeId = String(node.id);
      if (!context.candidateNodeIds.has(nodeId)) continue;
      const sourceId = normalizeGraphId(node.sourceId ?? node.id);
      if (projectedNodeBySourceId.has(sourceId) && projectedNodeBySourceId.get(sourceId) !== nodeId) {
        structuralCommunityTopologyCounterfactualError = `The source node ID '${sourceId}' does not identify a unique node in the projection.`;
        return;
      }
      projectedNodeBySourceId.set(sourceId, nodeId);
    }

    const availableEdits: CommunityTopologyEdgeEdit[] = [];
    const removedEdgeByEditId = new Map<string, string>();
    const addedEndpointByEditId = new Map<string, [string, string]>();
    for (const edit of configuredEdits as CommunityTopologyEdgeEdit[]) {
      if (edit.action === "add") {
        const sourceNodeId = projectedNodeBySourceId.get(normalizeGraphId(edit.sourceNodeId));
        const targetNodeId = projectedNodeBySourceId.get(normalizeGraphId(edit.targetNodeId));
        if (!sourceNodeId || !targetNodeId) continue;
        availableEdits.push(edit);
        addedEndpointByEditId.set(edit.id, [sourceNodeId, targetNodeId]);
        continue;
      }
      const matchingRecords = context.communityEdgeRecords.filter((edge) =>
        edge.sourceIdGenerated !== true && edge.sourceId === String(edit.edgeId)
      );
      if (matchingRecords.length !== 1) continue;
      availableEdits.push(edit);
      removedEdgeByEditId.set(edit.id, matchingRecords[0].identity);
    }
    if (availableEdits.length === 0) {
      structuralCommunityTopologyCounterfactualError = "No configured edge change is applicable to the current group and visible projection.";
      return;
    }

    const pairIndexes = request.pair.map((nodeId) => context.indexByNodeId.get(nodeId));
    if (pairIndexes.some((index) => index === undefined)) {
      structuralCommunityTopologyCounterfactualError = "The selected pair cannot be mapped in the current ASP domain.";
      return;
    }

    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    const startedAt = performance.now();
    solverRunning = true;
    structuralCommunityTopologyCounterfactualRunning = true;
    const runAsp = async (program: string, options: string[], phase: string) => {
      const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
      if (remainingMs <= 0) throw new Error(`overall budget exhausted before phase ${phase}`);
      const result = await callClingo(program, options, remainingMs);
      if (result?.Result === "ERROR") throw new Error(result.Error || `clingo worker error in phase ${phase}.`);
      return result;
    };

    try {
      const outcome = await searchMinimumCostCommunityTopologyCounterfactual({
        edits: availableEdits,
        nodeIds: request.pair,
        requestedRelation: request.relation,
        solveSelection: async (selectionProgram) => {
          const result = await runAsp(
            selectionProgram,
            getStructuralCounterfactualSolverOptions(),
            "edit selection"
          );
          return result;
        },
        evaluateGraph: async (editIndexes) => {
          const removedIdentities = new Set(editIndexes.flatMap((editIndex) => {
            const edit = availableEdits[editIndex];
            const edgeIdentity = removedEdgeByEditId.get(edit.id);
            return edgeIdentity ? [edgeIdentity] : [];
          }));
          const edgeRecords = context.communityEdgeRecords
            .filter((edge) => !removedIdentities.has(edge.identity))
            .map((edge) => ({
              source: edge.sourceIndex,
              target: edge.targetIndex,
              ...(context.options.weighted ? { weight: edge.weight } : {})
            }));
          for (const editIndex of editIndexes) {
            const edit = availableEdits[editIndex];
            if (edit.action !== "add") continue;
            const endpoints = addedEndpointByEditId.get(edit.id);
            if (!endpoints) throw new Error(`Missing endpoints for edit '${edit.id}'.`);
            const source = context.indexByNodeId.get(endpoints[0]);
            const target = context.indexByNodeId.get(endpoints[1]);
            if (source === undefined || target === undefined) throw new Error(`Endpoints that cannot be mapped for edit '${edit.id}'.`);
            edgeRecords.push({
              source,
              target,
              ...(context.options.weighted ? { weight: edit.weight } : {})
            });
          }
          const modularityFacts = buildModularityFacts(context.candidateIndexes, edgeRecords, {
            weighted: context.options.weighted === true,
            resolution: context.resolution,
            includePairwiseObjective: context.candidateIndexes.length <= MAX_PAIRWISE_MODULARITY_CANDIDATES
          });
          if (modularityFacts.edgeCount === 0 || modularityFacts.totalWeight === 0) return null;

          const {
            pairwiseObjectiveOffset: _basePairwiseObjectiveOffset,
            separateDisconnectedComponents: _baseComponentPruning,
            includeContributions: _baseContributions,
            ...semanticOptions
          } = context.options;
          const options: ModularityCommunityOptions = {
            ...semanticOptions,
            weighted: modularityFacts.weighted,
            includeContributions: false,
            ...(modularityFacts.pairwiseObjectiveFacts && modularityFacts.pairwiseObjectiveOffset !== undefined
              ? { pairwiseObjectiveOffset: modularityFacts.pairwiseObjectiveOffset }
              : {})
          };
          const programs = buildCommunityPairMembershipPrograms(
            options,
            pairIndexes as [number, number]
          );
          const factsForVariant = [
            context.graphFacts,
            modularityFacts.facts.trim(),
            modularityFacts.pairwiseObjectiveFacts?.trim() ?? ""
          ].filter(Boolean).join("\n\n");
          const probe = async (kind: "together" | "separate", program: string): Promise<number | null> => {
            const result = await runAsp(
              `${factsForVariant}\n\n${program}\n`,
              getStructuralSolverOptions("communities"),
              `optimum with the ${getCommunityPairConstraintLabel(kind)}`
            );
            if (result?.Result === "UNSATISFIABLE") return null;
            if (result?.Result !== "OPTIMUM FOUND") {
              throw new Error(`clingo did not prove the optimum with the ${getCommunityPairConstraintLabel(kind)} (${result?.Result ?? "empty response"}).`);
            }
            const optima = selectMaximumModularityPartitions(
              parseWitnessModularityPartitions(result?.Call?.[0]?.Witnesses, context.reverseIndex)
            );
            if (optima.length === 0) throw new Error(`Score of optimum ${kind} is missing or unreadable.`);
            const witnessHasRequiredRelation = optima[0].communities.some((community) =>
              community.includes(request.pair[0]) && community.includes(request.pair[1])
            );
            if ((kind === "together" && !witnessHasRequiredRelation) ||
              (kind === "separate" && witnessHasRequiredRelation)) {
              throw new Error(`The optimal witness ${kind} does not satisfy the queried constraint.`);
            }
            return optima[0].scaledScore;
          };
          const togetherScaledScore = await probe("together", programs.together);
          const separateScaledScore = await probe("separate", programs.separate);
          if (togetherScaledScore === null && separateScaledScore === null) return null;
          const modularityDenominator = 4n * BigInt(modularityFacts.totalWeight) ** 2n * BigInt(modularityFacts.resolutionDenominator);
          return {
            togetherScaledScore,
            separateScaledScore,
            modularityDenominator: String(modularityDenominator)
          };
        }
      });
      if (outcome.status === "not-found") {
        structuralCommunityTopologyCounterfactualError = `No subset of the ${outcome.candidateCount} candidates reaches the requested relation after ${outcome.testedEditSets} modified graphs examined; the search is complete.`;
        return;
      }
      structuralCommunityTopologyCounterfactual = outcome.result;
      structuralCommunityTopologyCounterfactualTimeMs = performance.now() - startedAt;
    } catch (error) {
      structuralCommunityTopologyCounterfactualError = error instanceof Error
        ? `Search without a minimality certificate: ${error.message}`
        : `Search without a minimality certificate: ${String(error)}`;
      structuralCommunityTopologyCounterfactualTimeMs = undefined;
    } finally {
      structuralCommunityTopologyCounterfactualRunning = false;
      solverRunning = false;
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runIntegrityAnalysis() {
    if (solverRunning || !clingoWorker) return;
    lastGraph2DAnalysisKind = "integrity";
    clearGraphAnalysisFocus();
    showSolverPanel = false;
    showStructuralPanel = false;
    showMotifPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showIntegrityPanel = true;
    integrityError = "";
    integrityResults = [];
    integrityHasRun = false;
    integrityRepairError = "";
    integrityRepairOutcomeMessage = "";
    integrityRepairProposal = null;

    if (graphSchemaVersion !== 2) {
      integrityError = "The ASP diagnosis requires schemaVersion: 2 and explicit semantic mappings.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      integrityError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes?.length) {
      integrityError = "The imported graph contains no nodes to check.";
      return;
    }

    try {
      const provenanceProjectedData = getProvenanceProjectedData();
      const { facts, reverseSourceIndex, reverseEdgeIndex, temporalEncoding } =
        buildAppAspFactsFromGraph(provenanceProjectedData);
      if (!facts.trim()) {
        integrityError = "No ASP facts were generated from the imported graph.";
        return;
      }
      const constraints = GRAPH_CONFIG.graphIntegrity as GraphIntegrityConstraints;
      validateGraphIntegrityAttributeMappings(
        constraints,
        new Set(Object.keys(GRAPH_CONFIG.graphMapping?.node?.attributes ?? {})),
        new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {}))
      );
      const program = `${facts.trim()}\n\n${buildGraphIntegrityProgram(constraints, graphDirection)}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const result = await callClingo(program, [], taskTimeoutMs);
        integrityTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          integrityError = result.Error || "clingo worker error.";
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          integrityError = "Clingo returned no diagnostic model. The absence of models does not prove that the graph has no violations.";
          return;
        }
        if (!hasCompleteModelEnumeration(result)) {
          integrityError = `clingo does not confirm that the violation enumeration is complete (${result?.Result ?? "empty response"}).`;
          return;
        }
        if (!["SATISFIABLE", "OPTIMUM FOUND"].includes(String(result?.Result))) {
          integrityError = `The solver returned no diagnostic model: ${result?.Result ?? "empty response"}.`;
          return;
        }
        integrityResults = parseIntegrityViolations(
          result?.Call?.[0]?.Witnesses,
          reverseSourceIndex,
          reverseEdgeIndex,
          temporalEncoding.decode
        );
        integrityHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      integrityError = error instanceof Error ? error.message : String(error);
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function runTypedMotifAnalysis(request: { templateIndex: number; group: string }) {
    if (solverRunning || !clingoWorker) return;
    lastGraph2DAnalysisKind = "typedMotif";
    clearGraphAnalysisFocus();
    clearMotifScenarioAnalysis();
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showMotifPanel = true;
    motifError = "";
    motifMatches = [];
    motifHasRun = false;
    motifTimeMs = undefined;
    motifCount = undefined;
    motifCountHasRun = false;
    motifCountError = "";
    motifCountTimeMs = undefined;
    motifCountPartitionCount = undefined;
    motifCountProgress = undefined;
    motifCountNotice = "";
    motifCountAbortController = undefined;
    motifNearMatches = [];
    motifNearMatchHasRun = false;
    motifNearMatchError = "";
    motifNearMatchTimeMs = undefined;
    resetMotifCounterfactual();

    if (!Number.isInteger(request.templateIndex) || !motifTemplates[request.templateIndex]) {
      motifError = "The selected motif is not available. Choose one in Data → Configuration.";
      return;
    }
    if (!typedMotifDataReadiness.available) {
      motifError = typedMotifDataReadiness.reasons.join("; ");
      return;
    }
    if (motifTemplates[request.templateIndex].temporal &&
      !temporalMotifDataReadiness.available) {
      motifError = temporalMotifDataReadiness.reasons.join("; ");
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      motifError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length) {
      motifError = "The current visible projection contains no nodes to analyze.";
      return;
    }

    try {
      const { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, temporalEncoding } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        motifError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const template = buildTypedMotifProgram(
        motifTemplates[request.templateIndex],
        graphDirection,
        request.group,
        false,
        false,
        temporalEncoding
      );
      const fullProgram = `${facts.trim()}\n\n${template.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const result = await callClingo(fullProgram, [], taskTimeoutMs);
        motifTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          motifError = result.Error || "clingo worker error.";
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          motifMatches = [];
          motifHasRun = true;
          return;
        }
        if (result?.Result !== "SATISFIABLE" || !hasCompleteModelEnumeration(result)) {
          motifError = `The solver did not complete the enumeration: ${result?.Result ?? "empty response"}.`;
          return;
        }
        motifMatches = parseTypedMotifMatches(
          result?.Call?.[0]?.Witnesses,
          template,
          reverseIndex,
          reverseSourceIndex,
          reverseEdgeIndex,
          new Set(),
          temporalEncoding.decode
        );
        motifHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      motifError = error instanceof Error ? error.message : String(error);
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function compareProvenanceScenarioMotifs(request: { templateIndex: number; group: string }) {
    if (solverRunning || !clingoWorker) return;
    clearMotifAnalysis();
    motifScenarioComparison = null;
    motifScenarioComparisonError = "";
    motifScenarioComparisonProgress = "";
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showMotifPanel = true;
    lastGraph2DAnalysisKind = "motifScenarioComparison";

    if (provenanceScenarioConfig?.worldAssumption !== "finite-exhaustive-worlds") {
      motifScenarioComparisonError = "To compare scenarios, declare them as a finite, exhaustive set in the network configuration.";
      return;
    }
    if (!Array.isArray(provenanceScenarios) || provenanceScenarios.length === 0) {
      motifScenarioComparisonError = "The configuration declares no valid provenance scenarios.";
      return;
    }
    if (!Number.isInteger(request.templateIndex) || !motifTemplates[request.templateIndex]) {
      motifScenarioComparisonError = "The selected motif is not available. Choose one in Data → Configuration.";
      return;
    }
    const templateInput = motifTemplates[request.templateIndex];
    if (!typedMotifDataReadiness.available) {
      motifScenarioComparisonError = typedMotifDataReadiness.reasons.join("; ");
      return;
    }
    if (templateInput.temporal && !temporalMotifDataReadiness.available) {
      motifScenarioComparisonError = temporalMotifDataReadiness.reasons.join("; ");
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      motifScenarioComparisonError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes?.length) {
      motifScenarioComparisonError = "The source graph contains no nodes to compare.";
      return;
    }
    const sourceGraph = originalData;
    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;

    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    const scenarioInputs: ProvenanceMotifScenarioInput[] = [];
    let activeScenarioLabel = "";
    let totalTimeMs = 0;
    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        motifScenarioComparisonProgress = `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;
        const sourceLinks = filterLinksByProvenanceScenario(sourceGraph.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const candidateNodes = sourceGraph.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const candidateNodeIds = new Set(candidateNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );
        const graphForScenario = { ...sourceGraph, nodes: candidateNodes, links: scenarioLinks };
        const { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, temporalEncoding } =
          buildAppAspFactsFromGraph(graphForScenario);
        const compiledTemplate = buildTypedMotifProgram(
          templateInput,
          graphDirection,
          request.group,
          false,
          false,
          temporalEncoding
        );
        const fullProgram = `${facts.trim()}\n\n${compiledTemplate.program}\n`;
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${timeoutMs} ms has expired`);
        const startedAt = performance.now();
        const result = await callClingo(fullProgram, [], remainingMs);
        const timeMs = performance.now() - startedAt;
        totalTimeMs += timeMs;
        if (result?.Result === "ERROR") throw new Error(result.Error || "clingo returned an error");
        let matches: TypedMotifMatch[] = [];
        if (result?.Result !== "UNSATISFIABLE") {
          if (result?.Result !== "SATISFIABLE" || !hasCompleteModelEnumeration(result)) {
            throw new Error(`clingo did not complete the motif enumeration (${result?.Result ?? "empty response"})`);
          }
          matches = parseTypedMotifMatches(
            result?.Call?.[0]?.Witnesses,
            compiledTemplate,
            reverseIndex,
            reverseSourceIndex,
            reverseEdgeIndex,
            new Set(),
            temporalEncoding.decode
          );
        }
        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          nodesCount: candidateNodes.length,
          linksCount: scenarioLinks.length,
          timeMs,
          enumerationComplete: true,
          matches
        });
      }

      motifScenarioComparison = summarizeProvenanceScenarioMotifs(
        templateInput.id,
        templateInput.label ?? templateInput.id,
        Object.keys(templateInput.roles),
        scenarioInputs,
        {
          selectedGroup: request.group,
          graphDirection,
          timelineWindow: timelineControlEnabled ? currentTimelineLabel : "",
          minimumEdgeConfidence: confidenceThreshold,
          viewFilters: getScenarioViewFilterSnapshot()
        }
      );
      motifScenarioComparisonTimeMs = totalTimeMs;
    } catch (error) {
      motifScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      motifScenarioComparisonError = `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      motifScenarioComparisonProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function countTypedMotifMatches(request: { templateIndex: number; group: string }) {
    if (solverRunning || !clingoWorker) return;
    lastGraph2DAnalysisKind = "motifCount";
    clearGraphAnalysisFocus();
    clearMotifScenarioAnalysis();
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showMotifPanel = true;
    motifError = "";
    motifMatches = [];
    motifHasRun = false;
    motifTimeMs = undefined;
    motifCount = undefined;
    motifCountHasRun = false;
    motifCountError = "";
    motifCountTimeMs = undefined;
    motifCountPartitionCount = undefined;
    motifCountProgress = undefined;
    motifCountNotice = "";
    motifCountAbortController = undefined;
    motifNearMatches = [];
    motifNearMatchHasRun = false;
    motifNearMatchError = "";
    motifNearMatchTimeMs = undefined;
    resetMotifCounterfactual();

    if (!Number.isInteger(request.templateIndex) || !motifTemplates[request.templateIndex]) {
      motifCountError = "The selected motif is not available. Choose one in Data → Configuration.";
      return;
    }
    const selectedTemplate = motifTemplates[request.templateIndex];
    const motifCountContract = getGraphTaskContract("motifCount", {
      direction: graphDirection,
      temporalSemantics: selectedTemplate.temporal?.semantics ?? "static"
    });
    const motifCountRequirements = checkGraphTaskRequirements(
      graphCapabilities,
      motifCountContract?.requiredCapabilities.slice() ?? []
    );
    if (!motifCountContract || !motifCountRequirements.available) {
      motifCountError = motifCountRequirements.reasons.join("; ") || "The motif count has no valid ASP contract.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      motifCountError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length) {
      motifCountError = "The current visible projection contains no nodes to analyze.";
      return;
    }
    if (!motifCountPartitionSettings.enabled && motifCountPartitionSettings.error) {
      motifCountError = motifCountPartitionSettings.error;
      return;
    }

    try {
      const { facts, temporalEncoding } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        motifCountError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        if (motifCountPartitionSettings.enabled) {
          const controller = new AbortController();
          motifCountAbortController = controller;
          const partitionDomain = resolveTypedMotifCountPartitionDomain(selectedTemplate);
          const partitioned = await runTypedMotifCountPartitions({
            edgeCount: data.links?.length ?? 0,
            roleNodeCount: data.nodes.length,
            partitionDomain,
            settings: motifCountPartitionSettings.settings,
            perPartitionTimeoutMs: taskTimeoutMs,
            signal: controller.signal,
            onProgress: (progress) => {
              motifCountProgress = progress;
            },
            runPartition: async (partitionIndexes, timeoutMs, signal) => {
              const counted = buildTypedMotifCountProgram(
                selectedTemplate,
                graphDirection,
                request.group,
                {
                  temporalEncoding,
                  ...(partitionDomain === "firstPatternEdge"
                    ? { firstPatternEdgeIndexes: partitionIndexes }
                    : { firstRoleNodeIndexes: partitionIndexes })
                }
              );
              const fullProgram = `${facts.trim()}\n\n${counted.program}\n`;
              return callClingo(fullProgram, [], timeoutMs, 1, signal);
            }
          });
          motifCountTimeMs = performance.now() - startedAt;
          if (partitioned.status === "complete") {
            motifCount = partitioned.count;
            motifCountPartitionCount = partitioned.partitionCount;
            motifCountHasRun = true;
          } else if (partitioned.status === "cancelled") {
            motifCountNotice = "Count cancelled; the partial total was not published.";
          } else if (partitioned.status === "timeout") {
            motifCountError = `Time limit of ${motifCountPartitionSettings.settings.maxDurationMs.toLocaleString("en-US")} ms reached after ${partitioned.completedPartitions}/${partitioned.partitionCount} passes; a partial total is not shown.`;
          } else {
            motifCountError = partitioned.message;
          }
        } else {
          const counted = buildTypedMotifCountProgram(
            selectedTemplate,
            graphDirection,
            request.group,
            { temporalEncoding }
          );
          const fullProgram = `${facts.trim()}\n\n${counted.program}\n`;
          const result = await callClingo(fullProgram, [], taskTimeoutMs, 1);
          motifCountTimeMs = performance.now() - startedAt;
          if (result?.Result === "ERROR") {
            motifCountError = result.Error || "clingo worker error.";
            return;
          }
          if (result?.Result !== "SATISFIABLE" || result?.Models?.More !== "no") {
            motifCountError = `The solver returned no complete aggregate count: ${result?.Result ?? "empty response"}.`;
            return;
          }
          const count = parseTypedMotifCount(result?.Call?.[0]?.Witnesses);
          if (count === undefined) {
            motifCountError = "The solver returned no single valid count value.";
            return;
          }
          motifCount = count;
          motifCountHasRun = true;
        }
      } finally {
        solverRunning = false;
        motifCountProgress = undefined;
        motifCountAbortController = undefined;
      }
    } catch (error) {
      solverRunning = false;
      motifCountProgress = undefined;
      motifCountAbortController = undefined;
      motifCountError = error instanceof Error ? error.message : String(error);
    }
    persistCurrentAnalysisSession(false, true);
  }

  function cancelTypedMotifCount() {
    if (!motifCountAbortController) return;
    motifCountNotice = "Cancellation in progress; the partial total will be discarded.";
    motifCountAbortController.abort();
  }

  async function runSignedTriadAnalysis(request: { group: string }) {
    if (solverRunning || !clingoWorker) return;
    lastGraph2DAnalysisKind = "signedTriads";
    clearGraphAnalysisFocus();
    clearSignedTriadScenarioAnalysis();
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showMotifPanel = true;
    signedTriadError = "";
    signedTriadResults = [];
    signedTriadHasRun = false;
    signedTriadTimeMs = undefined;
    selectedSignedTriadGroup = request.group;

    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      signedTriadError = blockingDiagnostic.message;
      return;
    }
    const readiness = prepareSignedTriads(
      signedTriadConfig,
      graphSchemaVersion,
      graphDirection,
      data?.nodes ?? [],
      data?.links ?? [],
      new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {})),
      extractGroups,
      request.group,
      typeof GRAPH_CONFIG.graphMapping?.edge?.typeField === "string" && GRAPH_CONFIG.graphMapping.edge.typeField.trim() !== ""
    );
    if (!readiness.available) {
      signedTriadError = readiness.reasons.join(" ");
      return;
    }
    if (!data?.nodes?.length) {
      signedTriadError = "The current visible projection contains no nodes to analyze.";
      return;
    }

    try {
      const { facts, reverseIndex } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        signedTriadError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const program = `${facts.trim()}\n\n${buildSignedTriadProgram(readiness)}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const result = await callClingo(program, [], taskTimeoutMs);
        signedTriadTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          signedTriadError = result.Error || "clingo worker error.";
          return;
        }
        if (result?.Result !== "SATISFIABLE") {
          signedTriadError = `The solver did not complete the classification: ${result?.Result ?? "empty response"}.`;
          return;
        }
        if (!hasCompleteModelEnumeration(result)) {
          signedTriadError = "clingo does not confirm that all triads were classified; the partial result was discarded.";
          return;
        }
        signedTriadResults = parseSignedTriadResults(
          result?.Call?.[0]?.Witnesses,
          reverseIndex,
          readiness.dyads
        );
        signedTriadHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      signedTriadError = error instanceof Error ? error.message : String(error);
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function compareSignedTriadScenarios(request: { group: string }) {
    if (solverRunning || !clingoWorker) return;
    clearSignedTriadAnalysis();
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showMotifPanel = true;
    lastGraph2DAnalysisKind = "signedTriadScenarioComparison";
    selectedSignedTriadGroup = request.group;

    if (!signedTriadConfig) {
      signedTriadScenarioComparisonError = "Configure the positive and negative relation types in Data and configuration.";
      return;
    }
    if (provenanceScenarioConfig?.worldAssumption !== "finite-exhaustive-worlds") {
      signedTriadScenarioComparisonError = "To compare triads, declare the scenarios as a finite, exhaustive set in the network configuration.";
      return;
    }
    if (!Array.isArray(provenanceScenarios) || provenanceScenarios.length < 2) {
      signedTriadScenarioComparisonError = "Configure at least two valid provenance scenarios.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      signedTriadScenarioComparisonError = blockingDiagnostic.message;
      return;
    }
    if (!originalData?.nodes) {
      signedTriadScenarioComparisonError = "The source graph is not available.";
      return;
    }

    const sourceGraph = originalData;
    const confidenceRange = getEdgeConfidenceRange();
    const confidenceThreshold = graphCapabilities.edgeConfidence?.available === true
      ? minimumEdgeConfidence
      : null;
    const timeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
    const deadline = performance.now() + timeoutMs;
    const scenarioInputs: SignedTriadScenarioInput[] = [];
    let activeScenarioLabel = "";
    let totalTimeMs = 0;
    solverRunning = true;
    try {
      for (let index = 0; index < provenanceScenarios.length; index += 1) {
        const scenario = provenanceScenarios[index];
        activeScenarioLabel = String(scenario.label ?? scenario.id);
        signedTriadScenarioComparisonProgress = `Scenario ${index + 1}/${provenanceScenarios.length}: ${activeScenarioLabel}`;
        const sourceLinks = filterLinksByProvenanceScenario(sourceGraph.links ?? [], {
          sources: scenario.sources,
          unattributedEdges: provenanceScenarioConfig.unattributedEdges,
          referenceMatching: provenanceScenarioConfig.referenceMatching ?? "any"
        });
        const confidenceQualifiedLinks = filterLinksByMinimumConfidence(
          sourceLinks,
          confidenceThreshold,
          confidenceRange
        );
        const timelineQualifiedLinks = getTimelineQualifiedLinks(confidenceQualifiedLinks);
        const scenarioVisibleNodeIds = projectVisibleNodeIdsForLinks(timelineQualifiedLinks);
        const candidateNodes = sourceGraph.nodes.filter((node: any) =>
          scenarioVisibleNodeIds.has(String(node.id))
        );
        const candidateNodeIds = new Set(candidateNodes.map((node: any) => normalizeGraphId(node.id)));
        const scenarioLinks = timelineQualifiedLinks.filter((link: any) =>
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.source))) &&
          candidateNodeIds.has(normalizeGraphId(getLinkEndId(link.target)))
        );

        const candidateGroupNodes = request.group
          ? candidateNodes.filter((node: any) => extractGroups(node).map((group) => String(group).trim()).includes(request.group))
          : candidateNodes;
        if (candidateNodes.length === 0 || candidateGroupNodes.length === 0) {
          scenarioInputs.push({
            scenarioId: scenario.id,
            scenarioLabel: scenario.label ?? scenario.id,
            nodesCount: candidateNodes.length,
            linksCount: scenarioLinks.length,
            timeMs: 0,
            enumerationComplete: true,
            triads: []
          });
          continue;
        }

        const graphForScenario = { ...sourceGraph, nodes: candidateNodes, links: scenarioLinks };
        const preparation = prepareSignedTriads(
          signedTriadConfig,
          graphForScenario.schemaVersion,
          graphForScenario.direction,
          graphForScenario.nodes,
          graphForScenario.links,
          new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {})),
          extractGroups,
          request.group,
          typeof GRAPH_CONFIG.graphMapping?.edge?.typeField === "string" && GRAPH_CONFIG.graphMapping.edge.typeField.trim() !== ""
        );
        if (!preparation.available) {
          throw new Error(preparation.reasons.join(" "));
        }
        const { facts, reverseIndex } = buildAppAspFactsFromGraph(graphForScenario);
        if (!facts.trim()) throw new Error("No ASP facts were generated for the scenario.");
        const remainingMs = getRemainingSolverBudgetMs(deadline, performance.now());
        if (remainingMs <= 0) throw new Error(`the overall limit of ${timeoutMs} ms has expired`);
        const startedAt = performance.now();
        const result = await callClingo(
          `${facts.trim()}\n\n${buildSignedTriadProgram(preparation)}\n`,
          [],
          remainingMs
        );
        const timeMs = performance.now() - startedAt;
        totalTimeMs += timeMs;
        if (result?.Result === "ERROR") throw new Error(result.Error || "clingo returned an error");
        if (result?.Result !== "SATISFIABLE" || !hasCompleteModelEnumeration(result)) {
          throw new Error(`clingo did not complete the classification in scenario '${activeScenarioLabel}' (${result?.Result ?? "empty response"}).`);
        }
        scenarioInputs.push({
          scenarioId: scenario.id,
          scenarioLabel: scenario.label ?? scenario.id,
          nodesCount: candidateNodes.length,
          linksCount: scenarioLinks.length,
          timeMs,
          enumerationComplete: true,
          triads: parseSignedTriadResults(
            result?.Call?.[0]?.Witnesses,
            reverseIndex,
            preparation.dyads
          )
        });
      }

      signedTriadScenarioComparison = summarizeSignedTriadScenarios(scenarioInputs, {
        attribute: signedTriadConfig.attribute,
        positiveValues: signedTriadConfig.positiveValues,
        negativeValues: signedTriadConfig.negativeValues,
        edgeTypes: Array.isArray(signedTriadConfig.edgeTypes) ? signedTriadConfig.edgeTypes : [],
        selectedGroup: request.group,
        timelineWindow: timelineControlEnabled ? currentTimelineLabel : "",
        minimumEdgeConfidence: confidenceThreshold,
        viewFilters: getScenarioViewFilterSnapshot()
      });
      signedTriadScenarioComparisonTimeMs = totalTimeMs;
    } catch (error) {
      signedTriadScenarioComparison = null;
      const message = error instanceof Error ? error.message : String(error);
      signedTriadScenarioComparisonError = `Comparison interrupted in scenario '${activeScenarioLabel}'. No partial result was presented. ${message}`;
    } finally {
      solverRunning = false;
      signedTriadScenarioComparisonProgress = "";
      persistCurrentAnalysisSession(false, true);
    }
  }

  async function runTypedMotifNearMatch(request: { templateIndex: number; group: string }) {
    if (solverRunning || !clingoWorker) return;
    lastGraph2DAnalysisKind = "motifNearMatch";
    clearGraphAnalysisFocus();
    clearMotifScenarioAnalysis();
    motifNearMatches = [];
    motifNearMatchHasRun = false;
    motifNearMatchError = "";
    motifNearMatchTimeMs = undefined;
    if (!Number.isInteger(request.templateIndex) || !motifTemplates[request.templateIndex]) {
      motifNearMatchError = "The selected motif is not available. Choose one in Data → Configuration.";
      return;
    }
    const selectedTemplate = motifTemplates[request.templateIndex];
    const nearMatchContract = getGraphTaskContract("typedMotifNearMatch", {
      direction: graphDirection,
      temporalSemantics: selectedTemplate.temporal?.semantics ?? "static"
    });
    const nearMatchRequirements = checkGraphTaskRequirements(
      graphCapabilities,
      nearMatchContract?.requiredCapabilities.slice() ?? []
    );
    if (!nearMatchContract || !nearMatchRequirements.available) {
      motifNearMatchError = nearMatchRequirements.reasons.join("; ") || "The near-match has no valid ASP contract.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      motifNearMatchError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length) {
      motifNearMatchError = "The current visible projection contains no nodes to analyze.";
      return;
    }
    try {
      const { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, temporalEncoding } = buildAspFactsFromCurrentData();
      if (!facts.trim()) {
        motifNearMatchError = "No ASP facts were generated from the current visible projection.";
        return;
      }
      const template = selectedTemplate.temporal
        ? buildTypedMotifTemporalNearMatchProgram(selectedTemplate, graphDirection, request.group, temporalEncoding)
        : buildTypedMotifNearMatchProgram(selectedTemplate, graphDirection, request.group, temporalEncoding);
      const fullProgram = `${facts.trim()}\n\n${template.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const result = await callClingo(fullProgram, ["--opt-mode=opt"], taskTimeoutMs);
        motifNearMatchTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          motifNearMatchError = result.Error || "clingo worker error.";
          return;
        }
        if (result?.Result !== "OPTIMUM FOUND") {
          motifNearMatchError = `The diagnostics did not prove an optimal near-match (${result?.Result ?? "empty response"}).`;
          return;
        }
        motifNearMatches = parseTypedMotifNearMatches(
          result?.Call?.[0]?.Witnesses,
          template,
          reverseIndex,
          reverseSourceIndex,
          reverseEdgeIndex,
          temporalEncoding.decode
        );
        if (motifNearMatches.length === 0) {
          motifNearMatchError = "The solver returned no readable near-match.";
          return;
        }
        motifNearMatchHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      motifNearMatchError = error instanceof Error ? error.message : String(error);
    }
    persistCurrentAnalysisSession(false, true);
  }

  async function runTypedMotifCompletionCounterfactual(request: { templateIndex: number; group: string }) {
    if (solverRunning || !clingoWorker) return;
    lastGraph2DAnalysisKind = "motifCounterfactual";
    clearGraphAnalysisFocus();
    clearMotifScenarioAnalysis();
    resetMotifCounterfactual();
    if (!motifHasRun || motifMatches.length > 0) {
      motifCounterfactualError = "Run the selected motif first and check that it has no instances.";
      return;
    }
    if (!Number.isInteger(request.templateIndex) || !motifTemplates[request.templateIndex]) {
      motifCounterfactualError = "The selected motif is not available. Choose one in Data → Configuration.";
      return;
    }
    if (!motifCounterfactualsConfigured) {
      motifCounterfactualError = "Add candidate edges with source, target and cost in Data and configuration.";
      return;
    }
    const templateInput = motifTemplates[request.templateIndex];
    const completionContract = getGraphTaskContract("motifCompletionCounterfactual", {
      direction: graphDirection,
      temporalSemantics: templateInput.temporal?.semantics ?? "static"
    });
    const completionRequirements = checkGraphTaskRequirements(
      graphCapabilities,
      completionContract?.requiredCapabilities.slice() ?? []
    );
    if (!completionContract || !completionRequirements.available) {
      motifCounterfactualError = completionRequirements.reasons.join("; ") || "The motif counterfactual has no valid ASP contract.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      motifCounterfactualError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length || !originalData?.nodes?.length) {
      motifCounterfactualError = "The current visible projection contains no nodes to analyze.";
      return;
    }

    try {
      if (!Array.isArray(motifCounterfactualEdgeAdditions)) {
        throw new TypeError("The candidate-edge configuration must be a list.");
      }
      const additionalTemporalValues = templateInput.temporal
        ? motifCounterfactualEdgeAdditions.flatMap((candidate: any) => [
          candidate?.validity?.from,
          candidate?.validity?.to
        ])
        : [];
      const { facts, reverseIndex, reverseSourceIndex, reverseEdgeIndex, indexByNodeId, temporalEncoding } =
        buildAspFactsFromCurrentData(additionalTemporalValues);
      if (!facts.trim()) {
        motifCounterfactualError = "No ASP facts were generated from the current visible projection.";
        return;
      }

      const candidateIds = new Set<string>();
      const actualEdgeIds = new Set<string>((originalData.links ?? []).map((link: any) =>
        String(link.sourceId ?? link.analysis?.id ?? "").trim()
      ).filter(Boolean));
      const visibleNodeIds = new Set<string>((data.nodes ?? []).map((node: any) => node.id));
      const visibleInRequestedGroup = (node: any) =>
        visibleNodeIds.has(node.id) && (!request.group || extractGroups(node).includes(request.group));
      const resolveConfiguredNode = (value: unknown, path: string) => {
        if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") {
          throw new TypeError(`${path} must give a string or numeric node ID.`);
        }
        const requestedId = String(value).trim();
        const exact = (originalData.nodes as any[]).filter((node) =>
          String(node.sourceId ?? "") === requestedId || String(node.id) === requestedId
        );
        const matches = exact.length > 0
          ? exact
          : (originalData.nodes as any[]).filter((node) => node.id === normalizeGraphId(requestedId));
        const unique = [...new Map(matches.map((node) => [node.id, node])).values()];
        if (unique.length === 0) throw new TypeError(`${path} refers to a nonexistent node: '${requestedId}'.`);
        if (unique.length > 1) throw new TypeError(`${path} is ambiguous: '${requestedId}' identifies multiple nodes.`);
        return unique[0];
      };

      let excludedCandidateCount = 0;
      const firstSyntheticRecord = Math.max(0, ...Object.keys(reverseEdgeIndex).map(Number)) + 1;
      const resolvedCandidates = motifCounterfactualEdgeAdditions.map((candidate: any, index: number) => {
        if (candidate === null || typeof candidate !== "object" || Array.isArray(candidate)) {
          throw new TypeError(`edgeAdditions[${index}] must be an object.`);
        }
        const id = typeof candidate.id === "string" ? candidate.id.trim() : "";
        if (!id) throw new TypeError(`edgeAdditions[${index}].id must be a non-empty string.`);
        if (candidateIds.has(id)) throw new TypeError(`edgeAdditions contains the duplicate ID '${id}'.`);
        if (actualEdgeIds.has(id)) throw new TypeError(`Candidate ID '${id}' is already used by an observed edge.`);
        candidateIds.add(id);

        const source = resolveConfiguredNode(candidate.sourceNodeId, `edgeAdditions[${index}].sourceNodeId`);
        const target = resolveConfiguredNode(candidate.targetNodeId, `edgeAdditions[${index}].targetNodeId`);
        if (source.id === target.id) throw new TypeError(`edgeAdditions[${index}] cannot be a self-loop.`);
        return { candidate, id, source, target, recordIndex: firstSyntheticRecord + index };
      });
      // Validate every configured candidate, including those outside the current view, so
      // projection filtering cannot hide malformed costs, types, IDs, or temporal intervals.
      const validationCandidates = resolvedCandidates.map(({ candidate, id, source, target, recordIndex }) => ({
        ...candidate,
        id,
        sourceNodeId: String(source.sourceId ?? source.id),
        targetNodeId: String(target.sourceId ?? target.id),
        sourceNode: 1,
        targetNode: 2,
        recordIndex
      }));
      buildTypedMotifCompletionCounterfactualProgram(
        templateInput,
        graphDirection,
        request.group,
        validationCandidates,
        temporalEncoding
      );

      const candidates = resolvedCandidates.map(({ candidate, id, source, target, recordIndex }) => {
        if (!visibleInRequestedGroup(source) || !visibleInRequestedGroup(target)) {
          excludedCandidateCount += 1;
          motifCounterfactualExcludedCandidateCount = excludedCandidateCount;
          return null;
        }
        const sourceNode = indexByNodeId.get(source.id);
        const targetNode = indexByNodeId.get(target.id);
        if (!sourceNode || !targetNode) {
          excludedCandidateCount += 1;
          motifCounterfactualExcludedCandidateCount = excludedCandidateCount;
          return null;
        }
        return {
          ...candidate,
          id,
          sourceNodeId: String(source.sourceId ?? source.id),
          targetNodeId: String(target.sourceId ?? target.id),
          sourceNode,
          targetNode,
          recordIndex
        };
      }).filter((candidate: unknown) => candidate !== null);
      motifCounterfactualExcludedCandidateCount = excludedCandidateCount;
      if (candidates.length === 0) {
        motifCounterfactualError = excludedCandidateCount > 0
          ? "All authorized candidates are outside the visible projection or the selected group."
          : "There are no usable candidate edges in the configuration.";
        return;
      }

      const compiled = buildTypedMotifCompletionCounterfactualProgram(
        templateInput,
        graphDirection,
        request.group,
        candidates,
        temporalEncoding
      );
      const fullProgram = `${facts.trim()}\n\n${compiled.program}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const result = await callClingo(fullProgram, ["--opt-mode=opt"], taskTimeoutMs);
        motifCounterfactualTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          motifCounterfactualError = result.Error || "clingo worker error.";
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          motifCounterfactualHasRun = true;
          return;
        }
        if (result?.Result !== "OPTIMUM FOUND") {
          motifCounterfactualError = `The solver did not prove an optimal proposal (${result?.Result ?? "empty response"}).`;
          return;
        }
        motifCounterfactuals = parseTypedMotifCompletionCounterfactuals(
          result?.Call?.[0]?.Witnesses,
          compiled.template,
          compiled.candidates,
          reverseIndex,
          reverseSourceIndex,
          reverseEdgeIndex,
          temporalEncoding.decode
        );
        if (motifCounterfactuals.length === 0) {
          motifCounterfactualError = "The solver found an optimum, but the witness could not be mapped in a verifiable way.";
          return;
        }
        motifCounterfactualHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      motifCounterfactualError = getUserFacingConfigurationError(
        error,
        "The candidate-edge configuration is not valid. In Data and configuration, check the ID, linked nodes, type and cost."
      );
    }
    persistCurrentAnalysisSession(false, true);
  }

  function resetMotifCounterfactual() {
    motifCounterfactuals = [];
    motifCounterfactualHasRun = false;
    motifCounterfactualError = "";
    motifCounterfactualTimeMs = undefined;
    motifCounterfactualExcludedCandidateCount = 0;
  }

  function clearMotifAnalysis() {
    clearGraph2DOverlay();
    motifMatches = [];
    motifHasRun = false;
    motifError = "";
    motifTimeMs = undefined;
    motifCount = undefined;
    motifCountHasRun = false;
    motifCountError = "";
    motifCountTimeMs = undefined;
    motifCountPartitionCount = undefined;
    motifCountProgress = undefined;
    motifCountNotice = "";
    motifCountAbortController = undefined;
    motifNearMatches = [];
    motifNearMatchHasRun = false;
    motifNearMatchError = "";
    motifNearMatchTimeMs = undefined;
    clearMotifScenarioAnalysis();
    resetMotifCounterfactual();
  }

  function clearMotifScenarioAnalysis() {
    motifScenarioComparison = null;
    motifScenarioComparisonError = "";
    motifScenarioComparisonProgress = "";
    motifScenarioComparisonTimeMs = undefined;
  }

  function clearSignedTriadAnalysis() {
    clearGraph2DOverlay();
    const wasFocused = focusedSignedTriadEdgeIds !== null;
    signedTriadResults = [];
    signedTriadHasRun = false;
    signedTriadError = "";
    signedTriadTimeMs = undefined;
    clearSignedTriadScenarioAnalysis();
    focusedSignedTriadEdgeIds = null;
    focusedSignedTriadKey = "";
    refreshLinkVisuals();
    refreshNodeVisuals();
    if (wasFocused) graph3D?.zoomToFit(graphTransitionDuration(500), 100);
  }

  function clearSignedTriadScenarioAnalysis() {
    signedTriadScenarioComparison = null;
    signedTriadScenarioComparisonError = "";
    signedTriadScenarioComparisonProgress = "";
    signedTriadScenarioComparisonTimeMs = undefined;
  }

  function clearContextualCliqueAnalysis() {
    contextualCliqueResults = [];
    contextualCliqueHasRun = false;
    contextualCliqueError = "";
    contextualCliqueTimeMs = undefined;
  }

  function clearContextualCliqueResultAndFocus() {
    clearContextualCliqueAnalysis();
    clearGraphAnalysisFocus();
  }

  async function runContextualClique(request: { selectedGroup: string; enumerateAllOptima: boolean }) {
    if (solverRunning) return;
    lastGraph2DAnalysisKind = "contextualClique";
    clearGraphAnalysisFocus();
    clearContextualCliqueAnalysis();
    showSolverPanel = false;
    showStructuralPanel = false;
    showIntegrityPanel = false;
    showProvenanceScenarioAnalysisPanel = false;
    showMotifPanel = true;
    contextualCliqueGroup = typeof request?.selectedGroup === "string" ? request.selectedGroup : "";
    contextualCliqueEnumerateAllOptima = request?.enumerateAllOptima === true;

    if (!contextualCliqueConfig) {
      contextualCliqueError = "Configure the contextual group criteria in Data and configuration.";
      return;
    }
    if (!clingoWorker) {
      contextualCliqueError = "The clingo worker is not available.";
      return;
    }
    if (!contextualCliqueAvailable) {
      contextualCliqueError = contextualCliqueRequirementReasons.join(" ") || "The task prerequisites are not met.";
      return;
    }
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      contextualCliqueError = blockingDiagnostic.message;
      return;
    }
    if (!data?.nodes?.length) {
      contextualCliqueError = "The current visible projection contains no nodes to analyze.";
      return;
    }

    try {
      const enumeration = resolveTaskEnumeration("contextualClique", {
        enumerateAllOptima: contextualCliqueEnumerateAllOptima
      });
      if (!enumeration) throw new Error("The task contract defines no enumeration protocol.");
      const { facts, reverseIndex, reverseSourceIndex, indexByNodeId } = buildAspFactsFromCurrentData();
      if (!facts.trim()) throw new Error("No ASP facts were generated from the current visible projection.");

      const program = buildContextualCliqueProgram(contextualCliqueConfig, graphDirection, {
        selectedGroup: contextualCliqueGroup
      });
      const incidenceIndex = buildContextualCliqueIncidenceIndex(data, contextualCliqueConfig, indexByNodeId);
      const fullProgram = `${facts.trim()}\n\n${program}\n`;
      const options = [enumeration === "all-maximum" ? "--opt-mode=optN" : "--opt-mode=opt"];
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      const startedAt = performance.now();
      try {
        const result = await callClingo(fullProgram, options, taskTimeoutMs);
        contextualCliqueTimeMs = performance.now() - startedAt;
        if (result?.Result === "ERROR") {
          contextualCliqueError = result.Error || "clingo worker error.";
          return;
        }
        if (result?.Result === "UNSATISFIABLE") {
          contextualCliqueResults = [];
          contextualCliqueHasRun = true;
          return;
        }
        if (!hasCompleteOptimalModelEnumeration(result)) {
          contextualCliqueError = `clingo did not prove the optimum and complete the requested enumeration (${result?.Result ?? "empty response"}).`;
          return;
        }
        const parsed = parseContextualCliqueResults(
          result?.Call?.[0]?.Witnesses,
          reverseIndex,
          reverseSourceIndex,
          incidenceIndex,
          contextualCliqueConfig.minimumSize ?? 3
        );
        if (parsed.length === 0) {
          contextualCliqueError = "clingo proved an optimum, but the witness contains no verifiable contextual supports; the results were discarded.";
          return;
        }
        const optimumSize = parsed[0].nodeIds.length;
        if (parsed.some((group) => group.nodeIds.length !== optimumSize)) {
          contextualCliqueError = "clingo returned groups of different cardinalities in the same optima enumeration; the results were discarded.";
          return;
        }
        contextualCliqueResults = parsed;
        contextualCliqueHasRun = true;
      } finally {
        solverRunning = false;
      }
    } catch (error) {
      solverRunning = false;
      contextualCliqueResults = [];
      contextualCliqueError = error instanceof Error ? error.message : String(error);
    }
    persistCurrentAnalysisSession(false, true);
  }

  function highlightContextualClique(result: ContextualCliqueResult) {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const overlay = buildContextualCliqueGraph2DOverlay(result, data?.links ?? []);
    const nodeIds = new Set(overlay.nodeIds);
    highlightedEdgeIds = overlay.edgeIds;
    graph2DNodeAnnotations = overlay.nodeAnnotations;
    graph2DEdgeAnnotations = overlay.edgeAnnotations;
    graph2DOverlayResultLabel = overlay.resultLabel;
    graph2DOverlayCompletionLabel = contextualCliqueEnumerateAllOptima
      ? "Optimum proven · complete enumeration of optima"
      : "Optimum proven";
    refreshLinkVisuals();
    cliqueNodes = nodeIds;
    selectWitnessRoot([...nodeIds]);
    refreshNodeVisuals();
  }

  function showSignedTriadInGraph(triad: SignedTriadResult, isolateOtherEdges = false, completionLabel?: string) {
    const edgeIdentities = new Set(triad.dyads.flatMap((dyad) =>
      dyad.edgeRecords.map((record) => getStructuralEdgeIdentity({
        source: "",
        target: "",
        sourceId: record.id
      }))
    ));
    neighborhoodFocusNodeIds = null;
    neighborhoodFocusInfo = null;
    focusedSignedTriadEdgeIds = isolateOtherEdges ? edgeIdentities : null;
    focusedSignedTriadKey = isolateOtherEdges ? triad.nodeIds.join("\u0000") : "";
    refreshRenderedGraphData();
    cliqueNodes = new Set(triad.nodeIds);
    highlightedEdgeIds = edgeIdentities;
    graph2DNodeAnnotations = Object.fromEntries(triad.nodeIds.map((nodeId, index) => [
      nodeId,
      `Node ${index + 1} · ${triad.balanced ? "balanced triad" : "unbalanced triad"}`
    ]));
    graph2DEdgeAnnotations = Object.fromEntries(triad.dyads.flatMap((dyad) => dyad.edgeRecords.map((record) => [
      `source:${record.id}`,
      dyad.polarity === "positive"
        ? { label: "Positive", description: "Positive polarity of the dyad", color: "#16834a" }
        : { label: "Negative", description: "Negative polarity of the dyad", color: "#b4233c", dashPattern: "dashed" }
    ])));
    graph2DHypotheticalLinks = [];
    graph2DOverlayResultLabel = triad.balanced
      ? "Balanced signed triad · nodes and polarities highlighted"
      : "Unbalanced signed triad · nodes and polarities highlighted";
    graph2DOverlayCompletionLabel = completionLabel ?? `Complete enumeration · ${signedTriadResults.length} triads classified`;
    refreshLinkVisuals();
    selectWitnessRoot(triad.nodeIds);
    refreshNodeVisuals();
  }

  function clearSignedTriadGraphFocus() {
    focusedSignedTriadEdgeIds = null;
    focusedSignedTriadKey = "";
    refreshLinkVisuals();
    refreshNodeVisuals();
    graph3D?.zoomToFit(graphTransitionDuration(500), 100);
  }

  function highlightTypedMotifCounterfactual(counterfactual: TypedMotifCounterfactual) {
    highlightTypedMotif(counterfactual.match);
    const addedEdges = counterfactual.addedEdges.map((edge) => ({
      ...edge,
      description: edge.patternIndexes.length
        ? `Relations required by the motif: ${edge.patternIndexes.join(", ")}`
        : "Relation required by the motif"
    }));
    graph2DHypotheticalLinks = buildGraph2DHypotheticalLinks("typed-motif", addedEdges, graphDirection);
    graph2DEdgeAnnotations = buildGraph2DHypotheticalEdgeAnnotations("typed-motif", addedEdges);
    graph2DOverlayResultLabel = `Motif counterfactual · ${counterfactual.label} · total cost ${counterfactual.totalCost}`;
    graph2DOverlayCompletionLabel = buildGraph2DOptimizationCompletionLabel({
      optimizationProven: true,
      hasSolution: true,
      enumerateAllOptima: false
    });
  }

  function clearGraph2DOverlay() {
    graph2DNodeAnnotations = {};
    graph2DEdgeAnnotations = {};
    graph2DHypotheticalLinks = [];
    graph2DOverlayResultLabel = "";
    graph2DOverlayCompletionLabel = "";
    graph2DCommunityPartitionIndex = -1;
    graph2DCommunityIndex = -1;
  }

  function highlightProvenanceStructuralScenarioMembership(selection: {
    kind: "kCore" | "kPlex" | "component" | "dominatingSet";
    nodeId: string;
  }) {
    if (typeof selection?.nodeId !== "string" || !getNodeById(selection.nodeId)) return;

    let overlay: ReturnType<typeof buildProvenanceScenarioStructuralMembershipGraph2DAnnotation> | null = null;
    if (selection.kind === "kCore" && provenanceKCoreScenarioComparison) {
      const membership = provenanceKCoreScenarioComparison.memberships.find(({ nodeId }) => nodeId === selection.nodeId);
      if (membership) overlay = buildProvenanceScenarioStructuralMembershipGraph2DAnnotation({
        kind: "kCore",
        membership,
        comparison: provenanceKCoreScenarioComparison
      });
    } else if (selection.kind === "kPlex" && provenanceKPlexScenarioComparison) {
      const membership = provenanceKPlexScenarioComparison.memberships.find(({ nodeId }) => nodeId === selection.nodeId);
      if (membership) overlay = buildProvenanceScenarioStructuralMembershipGraph2DAnnotation({
        kind: "kPlex",
        membership,
        comparison: provenanceKPlexScenarioComparison
      });
    } else if (selection.kind === "component" && provenanceComponentScenarioComparison) {
      const membership = provenanceComponentScenarioComparison.memberships.find(({ nodeId }) => nodeId === selection.nodeId);
      if (membership) overlay = buildProvenanceScenarioStructuralMembershipGraph2DAnnotation({
        kind: "component",
        membership,
        comparison: provenanceComponentScenarioComparison
      });
    } else if (selection.kind === "dominatingSet" && provenanceDominatingSetScenarioComparison) {
      const membership = provenanceDominatingSetScenarioComparison.memberships.find(({ nodeId }) => nodeId === selection.nodeId);
      if (membership) overlay = buildProvenanceScenarioStructuralMembershipGraph2DAnnotation({
        kind: "dominatingSet",
        membership,
        comparison: provenanceDominatingSetScenarioComparison
      });
    }
    if (!overlay) return;

    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    graph2DNodeAnnotations = overlay.nodeAnnotations;
    graph2DOverlayResultLabel = overlay.resultLabel;
    graph2DOverlayCompletionLabel = overlay.completionLabel;
    highlightedEdgeIds = new Set();
    cliqueNodes = new Set(overlay.nodeIds);
    refreshLinkVisuals();
    selectWitnessRoot(overlay.nodeIds);
    refreshNodeVisuals();
  }

  function setGraph2DProvenInfeasibility(analysisLabel: string, reason: string) {
    clearGraph2DOverlay();
    const summary = buildGraph2DInfeasibleAnalysisSummary(analysisLabel, reason);
    graph2DOverlayResultLabel = summary.resultLabel;
    graph2DOverlayCompletionLabel = summary.completionLabel;
  }

  function clearGraphAnalysisFocus() {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    highlightedEdgeIds = new Set();
    cliqueNodes = new Set();
    refreshLinkVisuals();
    refreshNodeVisuals();
  }

  function highlightKPlexWitness(witness: {
    nodeIds: string[];
    missingTiePairs: Array<[string, string]>;
    parameter: number;
    task: "kPlex" | "maximalKPlex";
  }) {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const nodeIds = [...new Set(witness.nodeIds.map(String))].filter((nodeId) => getNodeById(nodeId));
    const nodeSet = new Set(nodeIds);
    const observedLinks = (data?.links ?? []).filter((link: GraphDisplayLink) => {
      const source = getLinkEndId(link.source);
      const target = getLinkEndId(link.target);
      return source !== target && nodeSet.has(source) && nodeSet.has(target);
    });
    const missingTiePairs = witness.missingTiePairs.filter(([source, target]) =>
      nodeSet.has(String(source)) && nodeSet.has(String(target))
    );

    highlightedEdgeIds = new Set(observedLinks.map((link: GraphDisplayLink) => getStructuralEdgeIdentity(link)));
    graph2DHypotheticalLinks = buildGraph2DAbsenceLinks(missingTiePairs, {
      scope: `k-plex-s${witness.parameter}`,
      description: `Relation absent from the analyzed projection; pair allowed by a ${witness.parameter}-plex.`,
      reservedSourceIds: (data?.links ?? []).flatMap((link: GraphDisplayLink) => [link.sourceId, link.analysis?.id])
        .filter((id: unknown) => id !== undefined && id !== null)
    });
    cliqueNodes = nodeSet;
    graph2DNodeAnnotations = Object.fromEntries(nodeIds.map((nodeId) => [nodeId, "s-plex member"]));
    graph2DOverlayResultLabel = witness.task === "maximalKPlex"
      ? `Maximal s-plex selected · s=${witness.parameter} · ${nodeIds.length} nodes`
      : `Maximum-cardinality s-plex selected · s=${witness.parameter} · ${nodeIds.length} nodes`;
    graph2DOverlayCompletionLabel = structuralStats?.completionLabel ?? "";
    refreshLinkVisuals();
    selectWitnessRoot(nodeIds);
    refreshNodeVisuals();
  }

  function highlightTypedMotif(match: TypedMotifMatch, completionLabel?: string) {
    clearGraphNeighborhoodFocus();
    highlightedEdgeIds = mapSourceEdgeIdsToStructuralIdentities(
      match.supportingEdges.flatMap((edge) => edge.edgeIds),
      data?.links ?? []
    );
    refreshLinkVisuals();
    cliqueNodes = new Set(match.nodeIds);
    const graph2DAnnotations = buildTypedMotifGraph2DAnnotations(match);
    graph2DNodeAnnotations = graph2DAnnotations.nodeAnnotations;
    graph2DEdgeAnnotations = mapTypedMotifGraph2DEdgeAnnotations(graph2DAnnotations.edgeAnnotations);
    graph2DOverlayCompletionLabel = "";
    graph2DHypotheticalLinks = [];
    graph2DOverlayResultLabel = "Typed motif · roles on nodes";
    if (completionLabel) {
      graph2DOverlayCompletionLabel = completionLabel;
    } else if (motifHasRun) {
      graph2DOverlayCompletionLabel = `Complete enumeration · ${motifMatches.length} instances`;
    }
    selectWitnessRoot(match.nodeIds);
    refreshNodeVisuals();
  }

  function mapTypedMotifGraph2DEdgeAnnotations(
    sourceAnnotations: Record<string, Graph2DEdgeAnnotation>
  ): Record<string, Graph2DEdgeAnnotation> {
    return Object.fromEntries(Object.entries(sourceAnnotations).flatMap(([sourceEdgeId, annotation]) =>
      [...mapSourceEdgeIdsToStructuralIdentities([sourceEdgeId], data?.links ?? [])]
        .map((identity) => [identity, annotation])
    ));
  }

  function inspectProvenanceMotifWitness(request: { scenarioId: string; match: TypedMotifMatch }) {
    if (solverRunning || !request || !provenanceScenarios.some((scenario: any) => scenario.id === request.scenarioId) ||
      !request.match || !Array.isArray(request.match.supportingEdges)) return;
    const completionLabel = buildGraph2DScenarioComparisonCompletionLabel({
      analysisLabel: "scenarios",
      scenarioCount: motifScenarioComparison?.scenarios.length ?? 0,
      error: motifScenarioComparisonError
    });
    setProvenanceScenario(request.scenarioId);
    showMotifPanel = false;
    highlightTypedMotif(request.match, completionLabel);
  }

  function inspectSignedTriadScenarioWitness(request: { scenarioId: string; triad: SignedTriadResult }) {
    if (solverRunning || !request || !provenanceScenarios.some((scenario: any) => scenario.id === request.scenarioId) ||
      !request.triad || !Array.isArray(request.triad.dyads) || request.triad.dyads.length !== 3) return;
    const completionLabel = buildGraph2DScenarioComparisonCompletionLabel({
      analysisLabel: "scenarios",
      scenarioCount: signedTriadScenarioComparison?.scenarios.length ?? 0,
      error: signedTriadScenarioComparisonError
    });
    setProvenanceScenario(request.scenarioId);
    showMotifPanel = false;
    showSignedTriadInGraph(request.triad, false, completionLabel);
  }

  function highlightTypedMotifNearMatch(match: TypedMotifNearMatch) {
    clearGraphNeighborhoodFocus();
    const nodeIds = Object.values(match.roles).map((role) => role.nodeId);
    highlightedEdgeIds = mapSourceEdgeIdsToStructuralIdentities([
      ...match.supportingEdges.flatMap((edge) => edge.edgeIds),
      ...match.violatedAbsencePatterns.flatMap((pattern) => pattern.edgeIds)
    ], data?.links ?? []);
    refreshLinkVisuals();
    cliqueNodes = new Set(nodeIds);
    const graph2DAnnotations = buildTypedMotifNearMatchGraph2DAnnotations(match);
    graph2DNodeAnnotations = graph2DAnnotations.nodeAnnotations;
    graph2DEdgeAnnotations = mapTypedMotifGraph2DEdgeAnnotations(graph2DAnnotations.edgeAnnotations);
    graph2DOverlayCompletionLabel = "";
    graph2DHypotheticalLinks = match.missingPatterns.flatMap((pattern) => {
      const source = match.roles[pattern.sourceRole]?.nodeId;
      const target = match.roles[pattern.targetRole]?.nodeId;
      if (!source || !target) return [];
      const id = `hypothetical:${match.templateId}:${pattern.index}:${source}:${target}`;
      return [{
        source,
        target,
        sourceId: id,
        type: pattern.edgeType,
        hypothetical: true,
        analysis: { id, type: pattern.edgeType, direction: graphDirection, hypothetical: true }
      }];
    });
    graph2DOverlayResultLabel = graph2DHypotheticalLinks.length
      ? match.temporalEvidence
        ? "Incomplete temporal motif · dashed lines = missing relations"
        : "Incomplete motif · dashed lines = missing relations"
      : match.temporalEvidence
        ? match.temporalEvidence.semantics === "orderedByStart"
          ? "Near-matching temporal motif · starts and order annotated"
          : "Near-matching temporal motif · examined instant annotated"
        : "Near-matching motif · roles on nodes";
    graph2DOverlayCompletionLabel = "Lexicographic optimum proven · one solution among any tied";
    selectWitnessRoot(nodeIds);
    refreshNodeVisuals();
  }

  function highlightIntegrityViolation(violation: IntegrityViolation) {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const sourceNodes = Array.isArray(originalData?.nodes) ? originalData.nodes : [];
    const sourceLinks = Array.isArray(originalData?.links) ? originalData.links : [];
    const visualization = buildIntegrityViolationVisualization(violation, sourceNodes, sourceLinks, edgeProvenanceBySourceId);
    graph2DNodeAnnotations = visualization.nodeAnnotations;
    graph2DEdgeAnnotations = visualization.edgeAnnotations;
    graph2DOverlayResultLabel = visualization.resultLabel;
    graph2DOverlayCompletionLabel = `Complete enumeration · ${integrityResults.length} violations`;
    highlightedEdgeIds = new Set(visualization.edgeIds);
    refreshLinkVisuals();
    const nodeIds = visualization.nodeIds;
    cliqueNodes = new Set(nodeIds);
    selectWitnessRoot(nodeIds);
    refreshNodeVisuals();
  }

  function highlightIntegrityRepairProposal(proposal: IntegrityRepairProposal) {
    if (!proposal) return;
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const visualization = buildIntegrityRepairVisualization(
      proposal,
      data?.nodes ?? [],
      data?.links ?? [],
      edgeProvenanceBySourceId
    );
    graph2DNodeAnnotations = visualization.nodeAnnotations;
    graph2DEdgeAnnotations = visualization.edgeAnnotations;
    graph2DOverlayResultLabel = visualization.resultLabel;
    graph2DOverlayCompletionLabel = visualization.completionLabel;
    highlightedEdgeIds = new Set(visualization.edgeIds);
    cliqueNodes = new Set(visualization.nodeIds);
    selectWitnessRoot(visualization.nodeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }

  function highlightStructuralCounterfactual(request: {
    proposal: { totalCost: number; addedEdges?: Array<{ id: string; sourceNodeId: string; targetNodeId: string; edgeType?: string; cost?: number }>; path?: { edgeIdsByStep?: string[][] } };
    nodeIds: string[];
    title: string;
    completionLabel?: string;
  }) {
    if (!request || !Array.isArray(request.nodeIds)) return;
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const nodeIds = [...new Set(request.nodeIds.map(String))].filter((nodeId) => getNodeById(nodeId));
    const addedEdges = Array.isArray(request.proposal?.addedEdges) ? request.proposal.addedEdges : [];
    const analysisId = request.title.toLowerCase().includes("typed path") ? "typed-path" : "structural-completion";
    graph2DHypotheticalLinks = buildGraph2DHypotheticalLinks(analysisId, addedEdges, graphDirection);
    graph2DEdgeAnnotations = buildGraph2DHypotheticalEdgeAnnotations(analysisId, addedEdges);
    const pathEdgeIds = request.proposal?.path?.edgeIdsByStep?.flat() ?? [];
    const observedEvidenceEdgeIdentities = buildGraph2DCounterfactualEvidenceEdgeIdentities(
      data?.links ?? [],
      nodeIds,
      request.proposal?.path ? pathEdgeIds : undefined
    );
    for (const edgeIdentity of observedEvidenceEdgeIdentities) {
      graph2DEdgeAnnotations[edgeIdentity] = {
        label: request.proposal?.path ? "Observed path edge" : "Observed edge in the group",
        color: "#2563eb"
      };
    }
    graph2DNodeAnnotations = Object.fromEntries(nodeIds.map((nodeId, index) => [
      nodeId,
      request.title.toLowerCase().includes("typed path") ? `Path step ${index + 1}` : "Counterfactual witness node"
    ]));
    graph2DOverlayResultLabel = `${request.title} · minimum cost ${request.proposal.totalCost}`;
    graph2DOverlayCompletionLabel = request.completionLabel?.trim() || buildGraph2DOptimizationCompletionLabel({
      optimizationProven: true,
      hasSolution: true,
      enumerateAllOptima: false
    });
    highlightedEdgeIds = observedEvidenceEdgeIdentities;
    cliqueNodes = new Set(nodeIds);
    selectWitnessRoot(nodeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }

  function highlightCommunityTopologyCounterfactual(result: CommunityTopologyCounterfactualResult) {
    if (!result || !Array.isArray(result.selectedEdits) || !Array.isArray(result.nodeIds)) return;
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const overlay = buildCommunityTopologyGraph2DOverlay(
      result,
      (data?.nodes ?? []) as Graph2DNodeInput[],
      (data?.links ?? []) as Graph2DLinkInput[]
    );
    graph2DHypotheticalLinks = overlay.hypotheticalLinks;
    graph2DEdgeAnnotations = overlay.edgeAnnotations;
    graph2DNodeAnnotations = overlay.nodeAnnotations;
    graph2DOverlayResultLabel = overlay.resultLabel;
    graph2DOverlayCompletionLabel = overlay.completionLabel;
    highlightedEdgeIds = overlay.edgeIds;
    cliqueNodes = new Set(overlay.nodeIds);
    selectWitnessRoot(overlay.nodeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }
  async function runIntegrityRepair() {
    if (solverRunning || !clingoWorker || !integrityHasRun || integrityResults.length === 0) return;
    lastGraph2DAnalysisKind = "integrityRepair";
    clearGraph2DOverlay();
    integrityRepairError = "";
    integrityRepairOutcomeMessage = "";
    integrityRepairProposal = null;
    const blockingDiagnostic = graphDiagnostics.find((diagnostic) => diagnostic.severity === "error");
    if (blockingDiagnostic) {
      integrityRepairError = blockingDiagnostic.message;
      persistCurrentAnalysisSession(false, true);
      return;
    }

    try {
      const repairSuggestions = GRAPH_CONFIG.graphIntegrity?.repairSuggestions;
      const edgeIntervalReplacements = Array.isArray(repairSuggestions?.edgeIntervalReplacements)
        ? repairSuggestions.edgeIntervalReplacements
        : [];
      const additionalTemporalValues = edgeIntervalReplacements.flatMap((candidate: any) => [
        candidate?.expectedFrom,
        candidate?.expectedTo,
        candidate?.from,
        candidate?.to
      ]);
      const provenanceProjectedData = getProvenanceProjectedData();
      const { facts, reverseEdgeIndex, reverseSourceIndex, indexByNodeId, temporalEncoding } =
        buildAppAspFactsFromGraph(provenanceProjectedData, additionalTemporalValues, {
          includeRawTemporalValues: edgeIntervalReplacements.length > 0
        });
      if (repairSuggestions?.nodeTypeReplacements?.length && !GRAPH_CONFIG.graphMapping?.node?.typeField) {
        throw new TypeError("To replace node types, map a field to the type in the data mapping.");
      }
      if (repairSuggestions?.edgeTypeReplacements?.length && !GRAPH_CONFIG.graphMapping?.edge?.typeField) {
        throw new TypeError("To replace edge types, map a field to the type in the data mapping.");
      }
      if (repairSuggestions?.edgeIntervalReplacements?.length &&
        (!GRAPH_CONFIG.graphMapping?.edge?.validity?.fromField || !GRAPH_CONFIG.graphMapping?.edge?.validity?.toField)) {
        throw new TypeError("To replace the edge intervals, map the validity start and end fields.");
      }
      validateGraphIntegrityAttributeMappings(
        GRAPH_CONFIG.graphIntegrity as GraphIntegrityConstraints,
        new Set(Object.keys(GRAPH_CONFIG.graphMapping?.node?.attributes ?? {})),
        new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {}))
      );
      const {
        program,
        costByEdgeId,
        attributeCandidateById,
        edgeAttributeCandidateById,
        nodeAttributeReplacementById,
        edgeAttributeReplacementById,
        nodeTypeReplacementById,
        edgeTypeReplacementById,
        edgeIntervalReplacementById
      } = buildMinimumIntegrityRepairProgram(
        GRAPH_CONFIG.graphIntegrity as GraphIntegrityConstraints,
        graphDirection,
        reverseEdgeIndex,
        indexByNodeId,
        reverseSourceIndex,
        new Set(Object.keys(GRAPH_CONFIG.graphMapping?.node?.attributes ?? {})),
        new Set(Object.keys(GRAPH_CONFIG.graphMapping?.edge?.attributes ?? {})),
        temporalEncoding
      );
      const fullProgram = `${facts.trim()}\n\n${program.trim()}\n`;
      const taskTimeoutMs = resolveSolverTaskTimeoutMs(GRAPH_CONFIG.solver?.taskTimeoutMs);
      solverRunning = true;
      integrityRepairRunning = true;
      const result = await callClingo(fullProgram, ["--opt-mode=opt"], taskTimeoutMs);
      if (result?.Result === "ERROR") {
        integrityRepairError = result.Error || "clingo worker error.";
        return;
      }
      if (result?.Result === "UNSATISFIABLE") {
        integrityRepairOutcomeMessage = "None of the authorized actions satisfies all integrity constraints.";
        return;
      }
      if (result?.Result !== "OPTIMUM FOUND") {
        integrityRepairError = `The solver did not prove a minimal proposal: ${result?.Result ?? "empty response"}.`;
        return;
      }
      integrityRepairProposal = parseIntegrityRepairProposal(
        result?.Call?.[0]?.Witnesses,
        reverseEdgeIndex,
        costByEdgeId,
        attributeCandidateById,
        edgeAttributeCandidateById,
        nodeAttributeReplacementById,
        edgeAttributeReplacementById,
        nodeTypeReplacementById,
        edgeTypeReplacementById,
        edgeIntervalReplacementById
      );
      if (!integrityRepairProposal) {
        integrityRepairError = "The solver returned no readable repair proposal.";
      }
    } catch (error) {
      integrityRepairError = getUserFacingConfigurationError(
        error,
        "The configuration of the checks or repair actions is not valid. Check fields, attributes and types in the data mapping."
      );
    } finally {
      solverRunning = false;
      integrityRepairRunning = false;
      persistCurrentAnalysisSession(false, true);
    }
  }

  // ---------------- LIFECYCLE ----------------
  let destroyed = false;

  onMount(() => {
    analysisViewportQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(max-width: 900px)")
      : null;
    analysisViewportChangeHandler = () => {
      compactAnalysisViewport = analysisViewportQuery?.matches === true;
    };
    analysisViewportChangeHandler();
    analysisViewportQuery?.addEventListener("change", analysisViewportChangeHandler);

    if (!sessionRestored && GRAPH_CONFIG.features?.nodeLabelsVisibleByDefault !== undefined) {
      nodeLabelsVisible = GRAPH_CONFIG.features.nodeLabelsVisibleByDefault !== false;
    }
    motionPreferenceQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    motionPreferenceChangeHandler = () => {
      reducedMotionPreference = motionPreferenceQuery?.matches === true;
      const motionSettings = getGraphMotionSettings(reducedMotionPreference, data?.nodes?.length ?? 0);
      graph3D
        ?.warmupTicks(motionSettings.warmupTicks)
        .cooldownTicks(motionSettings.cooldownTicks)
        .cooldownTime(motionSettings.cooldownTime);
    };
    motionPreferenceChangeHandler();
    motionPreferenceQuery?.addEventListener("change", motionPreferenceChangeHandler);

    toolbarHeight = toolbarElement?.offsetHeight ?? 0;
    toolbarResizeObserver = new ResizeObserver(() => {
      toolbarHeight = toolbarElement?.offsetHeight ?? 0;
    });
    if (toolbarElement) toolbarResizeObserver.observe(toolbarElement);

    (async () => {
      const ForceGraph3D = (await import("3d-force-graph")).default;

      // Il componente può essere smontato prima che l'import termini
      // (es. "Apply JSON" ripetuto nella Sandbox).
      if (destroyed) return;

      if (solverEnabled) initializeClingoWorker();

      const motionSettings = getGraphMotionSettings(reducedMotionPreference, data?.nodes?.length ?? 0);
      graph3D = new ForceGraph3D(container)
        .nodeId("id")
        .nodeLabel("label")
        .nodeVisibility(isGraphDisplayNodeVisible)
        .backgroundColor(GRAPH_CONFIG.graph.backgroundColor)
        .nodeOpacity(GRAPH_CONFIG.graph.nodeOpacity)
        .linkOpacity(GRAPH_CONFIG.graph.linkOpacity)
        .linkVisibility(isGraphDisplayLinkVisible)
        .linkColor(getDisplayLinkColor)
        .linkWidth((link: any) => {
          const baseWidth = Number(GRAPH_CONFIG.graph.linkWidth) || 0.4;
          if (highlightedEdgeIds.size === 0) return baseWidth;
          return graphDisplayLinkMatchesIdentities(link, highlightedEdgeIds, (edge: GraphDisplayLink) => getStructuralEdgeIdentity(edge))
            ? Math.max(baseWidth * 4, 1.5)
            : Math.max(baseWidth * 0.5, 0.2);
        })
        .linkDirectionalArrowLength((link: any) =>
          link.analysis?.direction === "directed" ? 4 : 0
        )
        .linkDirectionalArrowRelPos(0.96)
        .warmupTicks(motionSettings.warmupTicks)
        .cooldownTicks(motionSettings.cooldownTicks)
        .cooldownTime(motionSettings.cooldownTime);

      const graphNavigationInfo = container.querySelector<HTMLElement>(".scene-nav-info");
      if (graphNavigationInfo) {
        graphNavigationInfo.textContent = "Drag to rotate · Use View to zoom";
        graphNavigationInfo.lang = "en";
      }

      if (aggregateParallelEdgesForDisplay || edgeTypeColorsConfigured) {
        graph3D.linkLabel(getDisplayLinkLabel);
      }

      graphResizeObserver = new ResizeObserver(() => {
        if (!graph3D || !container) return;
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (width > 0 && height > 0) graph3D.width(width).height(height);
      });
      graphResizeObserver.observe(container);

      graph3D.nodeThreeObjectExtend(false);
      rebuildNodeObjects();

      graph3D.onNodeClick((node: any) => {
        showSuggestions = false;
        activeSearchSuggestionIndex = -1;
        selectRoot(node.id);
      });
      graph3D.onNodeHover((node: any) => {
        hoveredGraphNodeId = node ? String(node.id) : null;
        refreshNodeLabelLayout();
      });
      nodeLabelLayoutInterval = setInterval(refreshNodeLabelLayout, 160);

      const F = GRAPH_CONFIG.forces;
      graph3D
        .forceEngine("d3")
        .d3Force("charge", forceManyBody().strength(F.charge))
        .d3Force("center", forceCenter())
        .d3Force("link", forceLink().distance(F.linkDistance).strength(F.linkStrength));

      const nodeCollisionRadius = Number(F.nodeCollisionRadius);
      if (Number.isFinite(nodeCollisionRadius) && nodeCollisionRadius > 0) {
        graph3D.d3Force(
          "collision",
          forceCollide(nodeCollisionRadius).strength(1).iterations(2)
        );
      }

      if (fitGraphToViewEnabled) {
        graph3D
          .onEngineTick(() => {
            graphLayoutRunning = true;
          })
          .onEngineStop(() => {
            graphLayoutRunning = false;
            if (fitOnEngineStop) {
              fitOnEngineStop = false;
              fitGraphToView();
            }
          });
      }

      loadDataset();
      restoreAnalysisSession();
    })();
  });

  onDestroy(() => {
    destroyed = true;
    if (analysisViewportQuery && analysisViewportChangeHandler) {
      analysisViewportQuery.removeEventListener("change", analysisViewportChangeHandler);
    }
    if (motionPreferenceQuery && motionPreferenceChangeHandler) {
      motionPreferenceQuery.removeEventListener("change", motionPreferenceChangeHandler);
    }
    graphResizeObserver?.disconnect();
    toolbarResizeObserver?.disconnect();
    if (nodeLabelLayoutInterval !== null) clearInterval(nodeLabelLayoutInterval);
    nodeLabelLayoutInterval = null;
    graph3D?._destructor?.();
    clingoWorkerLease?.release();
    clingoWorkerLease = null;
    clingoWorker = null;
  });
</script>

<svelte:window on:keydown={handleAnalysisPanelKeydown} />

<div
  class:with-json-editor={JsonEditor && jsonEditorProps?.open}
  class:projection-controls-open={showProjectionControls}
  class:analysis-panel-open={Boolean(activeAnalysisPanel())}
  class:timeline-enabled={timelineControlEnabled && showTimelineControl}
  class="app-root"
  use:isolateModalBackground
  style="
  --info-top: {UI.infoPanel.top}px;
--info-right: {UI.infoPanel.right}px;
--info-width: {UI.infoPanel.width}px;
--info-max-height: {UI.infoPanel.maxHeight}px;
--info-padding: {UI.infoPanel.padding}px;
--info-radius: {UI.infoPanel.borderRadius}px;
--info-bg: {UI.infoPanel.background};
--info-z: {UI.infoPanel.zIndex};

--info-title-size: {UI.infoPanel.title.fontSize}px;

--modal-backdrop: {UI.infoPanel.modal.backdrop};
--modal-z: {UI.infoPanel.modal.zIndex};

--modal-card-width: {UI.infoPanel.modal.cardWidth};
--modal-card-max-height: {UI.infoPanel.modal.cardMaxHeight};
--modal-card-bg: {UI.infoPanel.modal.cardBg};
--modal-card-radius: {UI.infoPanel.modal.cardRadius}px;

--modal-header-size: {UI.infoPanel.modal.headerFontSize}px;
--modal-header-border: {UI.infoPanel.modal.headerBorder};

--modal-body-padding: {UI.infoPanel.modal.bodyPadding}px;
--modal-line-height: {UI.infoPanel.modal.lineHeight};

--modal-footer-padding: {UI.infoPanel.modal.footerPadding};

--modal-close-bg: {UI.infoPanel.modal.closeBg};
--modal-close-color: {UI.infoPanel.modal.closeColor};
--solver-top: {UI.solverPanel.top}px;
--solver-right: {UI.solverPanel.right}px;
--solver-width: {UI.solverPanel.width}px;
--solver-max-height: {UI.solverPanel.maxHeight};
--mobile-status-reserve: 48px;
--mobile-filter-timeline-reserve: {timelineControlEnabled && showTimelineControl ? "176px" : "0px"};
--desktop-timeline-reserve: {timelineControlEnabled && showTimelineControl ? "132px" : "0px"};
--solver-padding: {UI.solverPanel.padding}px;
--solver-radius: {UI.solverPanel.borderRadius}px;
--solver-bg: {UI.solverPanel.background};
--solver-shadow: {UI.solverPanel.shadow};
--solver-z: {UI.solverPanel.zIndex};
--solver-font-size: {UI.solverPanel.fontSize}px;

--solver-close-color: {UI.solverPanel.header.closeColor};

--solver-meta-opacity: {UI.solverPanel.meta.opacity};
--solver-meta-gap: {UI.solverPanel.meta.gap}px;

--solver-selected-bg: {UI.solverPanel.selectedAnalysis.background};
--solver-selected-padding: {UI.solverPanel.selectedAnalysis.padding}px;
--solver-selected-radius: {UI.solverPanel.selectedAnalysis.radius}px;
--solver-selected-mt: {UI.solverPanel.selectedAnalysis.marginTop}px;

--solver-controls-gap: {UI.solverPanel.controls.gap}px;
--solver-controls-mt: {UI.solverPanel.controls.marginTop}px;
--solver-controls-mb: {UI.solverPanel.controls.marginBottom}px;
--solver-input-width: {UI.solverPanel.controls.inputWidth}px;

--solver-cliques-mt: {UI.solverPanel.cliques.marginTop}px;
--solver-group-gap: {UI.solverPanel.cliques.groupGap}px;

--solver-item-padding: {UI.solverPanel.cliques.item.padding};
--solver-item-mb: {UI.solverPanel.cliques.item.marginBottom}px;
--solver-item-bg: {UI.solverPanel.cliques.item.background};
--solver-item-hover: {UI.solverPanel.cliques.item.hover};
--solver-item-radius: {UI.solverPanel.cliques.item.radius}px;
--solver-item-font: {UI.solverPanel.cliques.item.fontSize}px;

--solver-badge-bg: {UI.solverPanel.cliques.badge.bg};
--solver-badge-color: {UI.solverPanel.cliques.badge.color};
--solver-badge-font: {UI.solverPanel.cliques.badge.fontSize}px;
--solver-badge-padding: {UI.solverPanel.cliques.badge.padding};
--solver-badge-radius: {UI.solverPanel.cliques.badge.radius}px;
--history-left: {UI.historyPanel.left}px;
--history-bottom: {UI.historyPanel.bottom}px;
--history-max-width: {UI.historyPanel.maxWidth};
--history-padding: {UI.historyPanel.padding}px;
--history-radius: {UI.historyPanel.borderRadius}px;
--history-bg: {UI.historyPanel.background};
--history-z: {UI.historyPanel.zIndex};
--history-font: {UI.historyPanel.fontSize}px;
--history-color: {UI.historyPanel.textColor};

--history-header-mb: {UI.historyPanel.header.marginBottom}px;

--history-clear-bg: {UI.historyPanel.clearButton.background};
--history-clear-radius: {UI.historyPanel.clearButton.radius}px;
--history-clear-size: {UI.historyPanel.clearButton.size}px;

--history-gap: {UI.historyPanel.crumbs.gap}px;

--history-crumb-bg: {UI.historyPanel.crumb.background};
--history-crumb-hover: {UI.historyPanel.crumb.hover};
--history-crumb-padding: {UI.historyPanel.crumb.padding};
--history-crumb-radius: {UI.historyPanel.crumb.radius}px;
--history-crumb-max: {UI.historyPanel.crumb.maxWidth}px;

--history-sep-opacity: {UI.historyPanel.separator.opacity};
  --body-bg: {UI.body.background};
--body-color: {UI.body.textColor};
--body-font: {UI.body.fontFamily};
--graph-background: {GRAPH_CONFIG.graph.backgroundColor};

--toolbar-bg: {UI.toolbar.background};
--toolbar-z: {UI.toolbar.zIndex};

--zoom-margin-left: {UI.zoom.marginLeft}px;

--filter-bg: {UI.filterCard.background};
--filter-z: {UI.filterCard.zIndex};
--filter-max-width: {UI.filterCard.maxWidth}px;
--filter-max-height: {UI.filterCard.maxHeight};

--autocomplete-bg: {UI.autocomplete.background};
--autocomplete-radius: {UI.autocomplete.borderRadius}px;
--autocomplete-shadow: {UI.autocomplete.shadow};
--autocomplete-z: {UI.autocomplete.zIndex};
--autocomplete-offset-y: {UI.autocomplete.offsetY}px;
    --toolbar-top: {UI.toolbar.top}px;
    --toolbar-left: {UI.toolbar.left}px;
--toolbar-height: {toolbarHeight}px;
    --toolbar-gap: {UI.toolbar.spacing}px;
    --toolbar-padding: {UI.toolbar.padding};
    --toolbar-radius: {UI.toolbar.borderRadius}px;

    --search-width: {UI.search.width}px;
    --search-max-width: {UI.search.maxWidth};

    --zoom-gap: {UI.zoom.gap}px;

    --filter-top: {UI.filterCard.top}px;
    --filter-left: {UI.filterCard.left}px;
    --filter-padding: {UI.filterCard.padding}px;
    --filter-radius: {UI.filterCard.borderRadius}px;
    --filter-font-size: {UI.filterCard.fontSize}px;

    --autocomplete-item-padding: {UI.autocomplete.itemPadding};
    --autocomplete-font-size: {UI.autocomplete.fontSize}px;
  "
>
  {#if graphDiagnostics.length > 0 && !graphDiagnosticsDismissed}
    <!-- Centred above the toolbar, so that it is never hidden behind it; Escape or Dismiss closes it. -->
    <div class="graph-check-backdrop" role="presentation" on:click|self={dismissGraphDiagnostics}>
      <div
        class="graph-data-diagnostics"
        class:error={graphDiagnosticsHaveError}
        role="alertdialog"
        aria-modal="false"
        aria-labelledby="graph-check-title"
        aria-describedby="graph-check-intro"
        tabindex="-1"
        on:keydown={handleGraphCheckKeydown}
      >
        <header class="graph-check-header">
          <strong id="graph-check-title">Graph check</strong>
          <span class="graph-check-count">
            {graphDiagnostics.length} {graphDiagnosticsHaveError ? (graphDiagnostics.length === 1 ? "issue" : "issues") : (graphDiagnostics.length === 1 ? "warning" : "warnings")}
          </span>
        </header>
        <p id="graph-check-intro" class="graph-check-intro">
          {graphDiagnosticsHaveError
            ? "The data could not be translated into ASP facts as they are."
            : "The graph was loaded and translated into ASP facts; the check found the following."}
          This check is not an ASP program: the loader validates the JSON data against the mapping while it builds the facts, before any analysis runs.
        </p>
        <ul class="graph-check-list">
          {#each explainedGraphDiagnostics as diagnostic}
            <li class:error={diagnostic.severity === "error"}>
              <p class="graph-check-summary">{diagnostic.summary}</p>
              <p class="graph-check-explanation"><span>Why:</span> {diagnostic.explanation}</p>
              {#if diagnostic.action}<p class="graph-check-explanation"><span>What to do:</span> {diagnostic.action}</p>{/if}
            </li>
          {/each}
        </ul>
        <div class="graph-check-actions">
          {#if JsonEditor}
            <button class="diagnostics-action" type="button" on:click={openDataPanelFromGraphCheck}>Open Data and configuration</button>
          {/if}
          <button class="diagnostics-action diagnostics-dismiss" type="button" on:click={dismissGraphDiagnostics}>Dismiss</button>
        </div>
      </div>
    </div>
  {/if}

  <details class="graph-capabilities">
    <summary>Available analyses</summary>
    <div class="capability-content">
      <p>The analyses below depend on the fields recognized in this graph. To add a missing field, open <strong>Data</strong> and update the mapping.</p>
      <ul class="analysis-readiness-list" aria-label="Prerequisite status by analysis">
        {#each analysisTaskRows as row (row.label)}
          <li class:available={row.available}>
            <strong>{row.label}</strong>
            <span>{row.available ? "Ready" : "Needs configuration"}</span>
            {#if !row.available && row.reasons.length > 0}<small>{row.reasons.join(" ")}</small>{/if}
          </li>
        {/each}
      </ul>
      {#if analysisTaskRows.some((row) => !row.available) && JsonEditor}
        <button class="diagnostics-action" type="button" on:click={openDataPanel}>Open Data and configuration</button>
      {/if}
      <details class="capability-details">
        <summary>Field and relation details</summary>
        <ul class="capability-list">
          {#each capabilityRows as [key, label]}
            {@const status = graphCapabilities[key]}
            <li class:available={status?.available}>
              <span>{label}: {status?.available ? "available" : "not available"}</span>
              {#if !status?.available && status?.reason}
                <small>{status.reason}</small>
              {/if}
            </li>
          {/each}
        </ul>
        <div class="future-task-readiness">
          <p>Typed motifs: {typedMotifDataReadiness.available ? "required fields available" : "the indicated fields must be mapped"}</p>
          {#if !typedMotifDataReadiness.available}
            <ul class="task-readiness">
              {#each typedMotifDataReadiness.reasons as reason}<li>{reason}</li>{/each}
            </ul>
          {/if}
          <p>Temporal motifs: {temporalMotifDataReadiness.available ? "required fields available" : "valid time intervals must be mapped"}</p>
          {#if !temporalMotifDataReadiness.available}
            <ul class="task-readiness">
              {#each temporalMotifDataReadiness.reasons as reason}<li>{reason}</li>{/each}
            </ul>
          {/if}
        </div>
      </details>
    </div>
  </details>

  {#if JsonEditor}
    <svelte:component
      this={JsonEditor}
      bind:this={jsonEditorComponent}
      {...jsonEditorProps}
      focusReturnTarget={jsonEditorFocusReturnTarget}
    />
  {/if}
  <div bind:this={container} class="graph"></div>

  {#if JsonEditor && (data?.nodes?.length ?? 0) === 0}
    <section class="empty-graph-state" aria-labelledby="empty-graph-title">
      <div class="empty-graph-card">
        <p class="empty-graph-eyebrow">KliqueASP · Network analysis</p>
        <h1 id="empty-graph-title">Open a network to begin</h1>
        <p>Load the graph data from a JSON file or open a project; check the recognized fields and apply the network.</p>
        <div class="empty-graph-actions">
          <button type="button" class="empty-graph-primary" on:click={openDataPanel}>Load my data</button>
          <button type="button" on:click={openProjectPickerFromEmptyState}>Open a project</button>
          {#if jsonEditorProps?.onReset}
            <button type="button" class="empty-graph-example" on:click={() => jsonEditorProps.onReset()}>Try an example</button>
          {/if}
        </div>
        <small>Quick mapping recognizes the most common IDs and endpoints. Advanced options remain available in the Data panel.</small>
      </div>
    </section>
  {/if}

  {#if aggregateParallelEdgesForDisplay || edgeTypeColorsConfigured || neighborhoodFocusInfo}
    <div class="graph-visualization-note" role="status" aria-live="polite">
      {#if neighborhoodFocusInfo}
        {#if neighborhoodFocusInfo.nodeCount >= (data?.nodes?.length ?? 0)}
          The focus includes all {neighborhoodFocusInfo.nodeCount} filtered nodes: no node excluded. {neighborhoodFocusInfo.recordCount} records in {neighborhoodFocusInfo.renderedLinkCount} lines. Analyses and exports use the entire filtered projection.
        {:else}
          Isolated neighborhood: {neighborhoodFocusInfo.recordCount} records in {neighborhoodFocusInfo.renderedLinkCount} lines, out of {data?.links?.length ?? 0} filtered records. Analyses and exports use the entire filtered projection.
        {/if}
      {:else if aggregateParallelEdgesForDisplay}
        Aggregated view: {data?.links?.length ?? 0} contact records in {graphDisplayLinkCount} lines. Analyses keep the records distinct; hover over a line to see the IDs.
      {:else if edgeTypeColorsConfigured}
        Edge colors follow the relation types declared in the legend.
      {/if}
      {#if graphEdgeTypeLegend.length > 0}
        <div class="graph-legend-section" role="group" aria-label="Edge types">
          <p class="graph-legend-heading">Edge types</p>
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (the scrollable legend must accept keyboard focus so users can scroll it) -->
          <ul class="graph-edge-type-legend" aria-label="Edge type legend" tabindex="0">
            {#each visibleGraphEdgeTypeEntries as entry (entry.type)}
              <li>
                <span class="graph-edge-type-swatch" style={`background-color: ${entry.color};`}></span>
                <span>{entry.type}</span>
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={graphEdgeTypeLegend.length}
            visible={visibleGraphEdgeTypeEntries.length}
            pageSize={GRAPH_EDGE_TYPE_LEGEND_PAGE_SIZE}
            label="edge types"
            showMore={() => visibleGraphEdgeTypeLimit += GRAPH_EDGE_TYPE_LEGEND_PAGE_SIZE}
          />
        </div>
      {/if}
    </div>
  {/if}

{#if solverRunning}
  <span id="analysis-in-progress-status" class="visually-hidden-analysis-status" role="status" aria-live="polite" aria-atomic="true">
    A computation is in progress. Wait for it to finish before changing the criteria or the time interval, starting another one or clearing the results.
  </span>
{/if}

<!-- TOOLBAR -->
<div bind:this={toolbarElement} class="toolbar" on:toggle|capture={closeOtherToolbarMenus}>
  {#if JsonEditor}
    <span class="project-name-control desktop-toolbar-control" title={jsonEditorProps?.projectName?.trim() || "Untitled project"}>
      <span class="project-name-caption">{jsonEditorProps?.projectName?.trim() || "Untitled project"}</span>
    </span>
    <button class="toolbar-button desktop-toolbar-control" type="button" on:click={openDataPanel} title="Load data, open a project or edit the mapping">
      Data
    </button>
  {:else if workspaceNavigationHref}
    <a class="toolbar-button desktop-toolbar-control workspace-toolbar-action" href={workspaceNavigationHref} title="Open the area for analyzing your data">My data</a>
  {/if}

  <details class="toolbar-menu examples-toolbar-menu desktop-toolbar-control">
    <summary>Examples <span class="menu-chevron" aria-hidden="true"></span></summary>
    <div class="menu-content" role="group" aria-label="Open an example in a new tab">
      {#each graphExampleCatalog as example (example.id)}
        <a class="toolbar-example-link" href={example.href} target="_blank" rel="noopener">
          <strong>{example.title}</strong>
          <small>{example.description}</small>
        </a>
      {/each}
    </div>
  </details>

  {#if solverEnabled}
    <details class="toolbar-menu" bind:this={analysisMenuElement}>
      <summary aria-labelledby="analysis-menu-label"><span id="analysis-menu-label">Analysis</span> <span class="menu-chevron" aria-hidden="true"></span></summary>
      <div class="menu-content" role="group" aria-label="Choose an analysis">
        {#if solverRunning}
          <p class="menu-readiness blocked">Computation in progress. The other analyses will be available when it finishes.</p>
        {/if}
        <div class="menu-group">
          <span>Cliques and structure</span>
          <button type="button" class="menu-primary" aria-labelledby="analysis-clique-label" aria-describedby={solverRunning ? "analysis-in-progress-status" : cliqueAnalysisMenuBlocker ? "clique-analysis-menu-blocker" : undefined} disabled={solverRunning || clingoWorkerStatus === "initializing" || (clingoWorkerStatus !== "error" && !cliqueDataReadiness.available)} on:click={launchMaximumCliqueOrRestart}>
            <span id="analysis-clique-label">{solverRunning ? "Computing…" : clingoWorkerStatus === "error" ? "Restart analysis" : activeCliqueTaskLabel}</span>
          </button>
          {#if cliqueAnalysisMenuBlocker}
            <p id="clique-analysis-menu-blocker" class="menu-requirement" role="status" aria-live="polite">{cliqueAnalysisMenuBlocker}</p>
          {/if}
          {#if !cliqueDataReadiness.available && clingoWorkerStatus !== "error"}
            {#if JsonEditor}
              <button type="button" class="menu-data-action" aria-label="Open Data and configuration" on:click={openDataPanel}>Open Data and configuration</button>
            {/if}
          {:else if clingoWorkerStatus === "ready"}
            <p class="menu-readiness available">Prerequisites available</p>
          {/if}
          <button type="button" aria-label="Structural analysis…" aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined} disabled={solverRunning} on:click={() => openAnalysisPanel("structural")}>
            Structural analysis…
          </button>
          <p class="menu-readiness" class:available={structuralMenuReadiness.blockedCount === 0} class:blocked={structuralMenuReadiness.blockedCount > 0}>
            {structuralMenuReadiness.availableCount}/{structuralMenuReadiness.totalCount} analyses ready
            {#if structuralMenuReadiness.blockedCount > 0} · {structuralMenuReadiness.blockedCount} need configuration{/if}
          </p>
          {#if structuralMenuReadiness.blockedCount > 0}
            <details class="menu-blockers">
              <summary aria-label="Missing requirements">Missing requirements</summary>
              <ul>
                {#each structuralMenuReadiness.blockedTasks as task (task.label)}
                  <li><strong>{task.label}</strong><span>{task.reasons.join(" ") || "Check the parameters in the panel."}</span></li>
                {/each}
              </ul>
            </details>
            {#if JsonEditor}
              <button type="button" class="menu-data-action" aria-label="Open Data and configuration" on:click={openDataPanel}>Open Data and configuration</button>
            {/if}
          {/if}
        </div>
        {#if motifTemplates.length > 0 || signedTriadConfig || contextualCliqueConfig}
          <div class="menu-group">
            <span>Motifs and relations</span>
            <button type="button" aria-label={`${motifAnalysisTitle}…`} aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined} disabled={solverRunning} on:click={() => openAnalysisPanel("motif")}>
              {`${motifAnalysisTitle}…`}
            </button>
            <p class="menu-readiness" class:available={motifMenuReadiness.blockedCount === 0} class:blocked={motifMenuReadiness.blockedCount > 0}>
              {motifMenuReadiness.availableCount}/{motifMenuReadiness.totalCount} analyses ready
              {#if motifMenuReadiness.blockedCount > 0} · {motifMenuReadiness.blockedCount} need configuration{/if}
            </p>
            {#if motifMenuReadiness.blockedCount > 0}
              <details class="menu-blockers">
              <summary aria-label="Missing requirements">Missing requirements</summary>
                <ul>
                  {#each motifMenuReadiness.blockedTasks as task (task.label)}
                    <li><strong>{task.label}</strong><span>{task.reasons.join(" ") || "Check the parameters in the panel."}</span></li>
                  {/each}
                </ul>
              </details>
              {#if JsonEditor}
              <button type="button" class="menu-data-action" aria-label="Open Data and configuration" on:click={openDataPanel}>Open Data and configuration</button>
              {/if}
            {/if}
          </div>
        {/if}
        {#if integrityConfigured}
          <div class="menu-group">
            <span>Data quality</span>
            <button type="button" aria-label="Integrity check and repair…" aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined} disabled={solverRunning} on:click={openIntegrityEntryPrompt}>
              Integrity check and repair…
            </button>
            <p class="menu-readiness" class:available={integrityDataReadiness.available} class:blocked={!integrityDataReadiness.available}>
              Check: {integrityDataReadiness.available ? "ready" : "to be configured"}
            </p>
            {#if !integrityDataReadiness.available}
              <p class="menu-requirement">{integrityDataReadiness.reasons[0]}</p>
            {/if}
            <p class="menu-readiness" class:available={integrityRepairDataReadiness.available} class:blocked={!integrityRepairDataReadiness.available}>
              Repair: {integrityRepairDataReadiness.available ? "configured; after the violation check" : "to be configured"}
            </p>
            {#if !integrityRepairDataReadiness.available}
              <details class="menu-blockers">
              <summary aria-label="Repair requirements">Repair requirements</summary>
                <ul>{#each integrityRepairDataReadiness.reasons as reason}<li><span>{reason}</span></li>{/each}</ul>
              </details>
              {#if JsonEditor}
              <button type="button" class="menu-data-action" aria-label="Open Data and configuration" on:click={openDataPanel}>Open Data and configuration</button>
              {/if}
            {/if}
          </div>
        {/if}
        {#if provenanceScenarios.length > 0}
          <div class="menu-group">
            <span>Scenarios</span>
            <button
              type="button"
              aria-label={solverRunning && lastGraph2DAnalysisKind === "provenanceClique" ? "Comparing…" : "Compare maximum cliques"}
              aria-describedby={[
                solverRunning ? "analysis-in-progress-status" : "",
                provenanceCliqueComparisonBlocker && provenanceScenarios.length > 1
                  ? "provenance-clique-comparison-menu-blocker"
                  : provenanceScenarios.length < 2 ? "provenance-clique-comparison-menu-readiness" : ""
              ].filter(Boolean).join(" ") || undefined}
              disabled={solverRunning || provenanceCliqueComparisonBlocker !== ""}
              class:running={solverRunning && lastGraph2DAnalysisKind === "provenanceClique"}
              on:click={runProvenanceScenarioCliqueComparison}
            >
              {solverRunning && lastGraph2DAnalysisKind === "provenanceClique" ? "Comparing…" : "Compare maximum cliques"}
            </button>
            {#if provenanceCliqueComparisonBlocker && provenanceScenarios.length > 1}
              <p id="provenance-clique-comparison-menu-blocker" class="menu-requirement">{provenanceCliqueComparisonBlocker}</p>
            {/if}
            <p id="provenance-clique-comparison-menu-readiness" class="menu-readiness" class:available={provenanceScenarios.length > 1} class:blocked={provenanceScenarios.length < 2}>
              {provenanceScenarios.length} scenarios declared · {provenanceScenarios.length > 1 ? "structural comparisons ready" : "add a second scenario to compare"}
            </p>
            <p class="menu-readiness" class:available={provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds"} class:blocked={provenanceScenarioConfig?.worldAssumption !== "finite-exhaustive-worlds"}>
              Presence in all results: {provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds" ? "all scenarios are included" : "indicate whether the listed scenarios are all those to consider"}
            </p>
            {#if (provenanceScenarioConfig?.worldAssumption !== "finite-exhaustive-worlds" || provenanceScenarios.length < 2) && JsonEditor}
              <button type="button" class="menu-data-action" aria-label="Open Data and configuration" on:click={openDataPanel}>Open Data and configuration</button>
            {/if}
          </div>
        {:else if JsonEditor}
          <div class="menu-group">
            <span>Scenarios</span>
            <p class="menu-readiness blocked">Configure scenarios to compare the network across declared projections.</p>
            <button type="button" class="menu-data-action" aria-label="Configure scenarios" on:click={openDataPanel}>Configure scenarios</button>
          </div>
        {/if}
      </div>
    </details>
    {#if clingoWorkerStatus === "error"}
      <span class="solver-worker-status desktop-toolbar-control" role="status">Analysis engine not available</span>
    {/if}
  {/if}

  {#if filtersEnabled || provenanceScenarios.length > 0}
    <button class="toolbar-button projection-action desktop-toolbar-control" class:active={showProjectionControls} type="button" aria-expanded={showProjectionControls} on:click={toggleProjectionControlsFromToolbar}>
      Projection{#if activeProjectionLabels.length}<span class="active-count">{activeProjectionLabels.length}</span>{/if}
    </button>
  {/if}

  <div class="search-wrap">
    <input
      type="text"
      aria-label="Search for a node by name or ID"
      placeholder="Node name or ID…"
      bind:value={query}
      on:input={() => {
        searchMessage = "";
        rankCandidates(query);
      }}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={showSuggestions}
      aria-controls="graph-node-search-options"
      aria-activedescendant={showSuggestions ? getGraphSearchSuggestionId(activeSearchSuggestionIndex) : undefined}
      aria-describedby="graph-node-search-keyboard-hint"
      on:keydown={handleGraphNodeSearchKeydown}
      on:focus={() => {
        if (suggestions.length > 0 && query.trim().length >= 2) showSuggestions = true;
      }}
      on:blur={() => setTimeout(() => {
        showSuggestions = false;
        activeSearchSuggestionIndex = -1;
      }, 120)}
    />

    <span id="graph-node-search-keyboard-hint" class="visually-hidden-search-hint">Search by name or ID. Type at least two characters; use the arrow keys to choose a node and Enter to select it.</span>
    <p class="visually-hidden-search-hint" role="status" aria-live="polite" aria-atomic="true">
      {#if showSuggestions}{suggestions.length} {suggestions.length === 1 ? "node suggested" : "nodes suggested"}. Use the arrow keys to scroll the list.{/if}
    </p>
    <div id="graph-node-search-options" class="autocomplete" role="listbox" aria-label="Node suggestions" hidden={!showSuggestions}>
        {#if showSuggestions}
        {#each suggestions as s, index (s.id)}
          <button
            type="button"
            id={getGraphSearchSuggestionId(index)}
            role="option"
            aria-selected={activeSearchSuggestionIndex === index}
            tabindex="-1"
            class="autocomplete-item"
            class:active={activeSearchSuggestionIndex === index}
            on:mousedown|preventDefault
            on:click={() => chooseSuggestion(s)}
          >{getGraphSearchSuggestionLabel(s)}</button>
        {/each}
        {/if}
    </div>
    {#if !showSuggestions && searchMessage}
      <div class="search-message" role="status">{searchMessage}</div>
    {/if}
  </div>

  <button class="toolbar-button search-action" type="button" aria-label="Search" on:click={() => { closeToolbarMenus(); showSuggestions = false; activeSearchSuggestionIndex = -1; searchNode(query); }}><span class="search-action-label">Search</span><svg class="search-action-icon" aria-hidden="true" viewBox="0 0 20 20" focusable="false"><circle cx="8.7" cy="8.7" r="5.7" fill="none" stroke="currentColor" stroke-width="1.8"></circle><path d="m13 13 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"></path></svg></button>

  <details class="toolbar-menu desktop-toolbar-control" bind:this={viewMenuElement}>
    <summary>View <span class="menu-chevron" aria-hidden="true"></span></summary>
    <div class="menu-content view-menu" role="group" aria-label="View controls">
      {#if solverRunning && analysisResultsAvailable}
        <p class="menu-readiness blocked">Wait for the computation to finish before clearing the results.</p>
      {/if}
      {#if labelVisibilityToggleEnabled}
        <button type="button" on:click={() => { toggleNodeLabels(); closeToolbarMenus(); }}>{nodeLabelsVisible ? "Hide labels" : "Show labels"}</button>
      {/if}
      {#if timelineControlEnabled}
        <button type="button" aria-pressed={showTimelineControl} on:click={() => { showTimelineControl = !showTimelineControl; closeToolbarMenus(); }}>
          {showTimelineControl ? "Hide timeline" : `Show timeline · ${currentTimelineLabel}`}
        </button>
      {/if}
      {#if fitGraphToViewEnabled}
        <button type="button" on:click={() => { fitGraphToView(); closeToolbarMenus(); }}>Fit to network</button>
      {/if}
      <div class="zoom-menu-row" aria-label="Zoom">
        <button type="button" aria-label="Zoom out" title="Zoom out" on:click={() => { zoomOut(); closeToolbarMenus(); }}>−</button>
        <span>Zoom</span>
        <button type="button" aria-label="Zoom in" title="Zoom in" on:click={() => { zoomIn(); closeToolbarMenus(); }}>+</button>
      </div>
      {#if cliqueNodes.size || highlightedEdgeIds.size}
        <button type="button" on:click={() => { clearClique(); closeToolbarMenus(); }}>Remove highlighting</button>
      {/if}
      {#if analysisResultsAvailable}
        <button
          type="button"
          aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
          disabled={solverRunning}
          title="Clear the current results and keep the network, filters, view and history."
          on:click={clearAnalysisResultsFromToolbar}
        >Clear current results</button>
      {/if}
      <button type="button" on:click={() => { resetView(); closeToolbarMenus(); }}>Reset filters and view</button>
      {#if history.length > 0 || analysisArchiveEntries.length > 0}
        <div class="menu-group">
          <span>History</span>
          <button type="button" aria-expanded={showHistoryPanel} aria-controls="history-panel" on:click={toggleHistoryPanel}>
            {showHistoryPanel ? "Hide history" : "Show history"}
          </button>
          {#if history.length > 0}
            <button type="button" on:click={clearHistoryFromViewMenu}>Clear history</button>
          {/if}
        </div>
      {/if}
    </div>
  </details>

  {#if (data?.nodes?.length ?? 0) > 0}
    <details class="toolbar-menu graph-node-directory node-directory-menu desktop-toolbar-control">
      <summary>Nodes · {graphNodeDirectoryNodes.length}</summary>
      <div class="menu-content node-directory-content" role="group" aria-label="Node list">
        <GraphNodeDirectory
          nodes={graphNodeDirectoryNodes}
          selectedNodeId={selectedId}
          onSelect={selectGraphDirectoryNode}
        />
      </div>
    </details>
  {/if}

  <button class="toolbar-button export-action desktop-toolbar-control" class:result-ready={analysisResultsAvailable} type="button" aria-label={analysisResultsAvailable ? "Export the 2D graph with the current result" : "Export the graph projection in 2D"} title={analysisResultsAvailable ? "Export the 2D graph with the current result." : "Export the current graph projection in 2D."} on:click={() => { closeToolbarMenus(); showGraph2DExportPanel = true; }}>Export 2D</button>

  <details class="toolbar-menu mobile-toolbar-more" bind:this={mobileMoreMenuElement}>
    <summary aria-label="More actions">More <span class="menu-chevron" aria-hidden="true"></span></summary>
    <div class="menu-content mobile-more-menu" role="group" aria-label="More actions">
      {#if workspaceNavigationHref}
        <a class="workspace-route-action" href={workspaceNavigationHref}>Analyze your data</a>
      {/if}
      <details class="toolbar-example-submenu">
        <summary>Available examples · {graphExampleCatalog.length}</summary>
        <div class="toolbar-example-list">
          {#each graphExampleCatalog as example (example.id)}
            <a class="toolbar-example-link" href={example.href} target="_blank" rel="noopener">
              <strong>{example.title}</strong>
              <small>{example.description}</small>
            </a>
          {/each}
        </div>
      </details>
      {#if solverRunning && analysisResultsAvailable}
        <p class="menu-readiness blocked">Wait for the computation to finish before clearing the results.</p>
      {/if}
      {#if JsonEditor}
        <span class="mobile-project-name" title={jsonEditorProps?.projectName?.trim() || "Untitled project"}>Project · {jsonEditorProps?.projectName?.trim() || "Untitled project"}</span>
        <button type="button" on:click={openDataPanelFromMobileMenu}>Data and mapping</button>
      {/if}
      {#if filtersEnabled || provenanceScenarios.length > 0}
        <button type="button" aria-expanded={showProjectionControls} class:active={showProjectionControls} on:click={toggleProjectionControlsFromToolbar}>
          Projection{#if activeProjectionLabels.length}<span class="active-count">{activeProjectionLabels.length}</span>{/if}
        </button>
      {/if}
      <details class="toolbar-menu mobile-view-menu" bind:this={mobileViewMenuElement}>
        <summary>View</summary>
        <div class="menu-content view-menu" role="group" aria-label="View controls">
          {#if labelVisibilityToggleEnabled}
            <button type="button" on:click={() => { toggleNodeLabels(); closeToolbarMenusAndRestoreFocus(); }}>{nodeLabelsVisible ? "Hide labels" : "Show labels"}</button>
          {/if}
          {#if timelineControlEnabled}
            <button type="button" aria-pressed={showTimelineControl} on:click={() => { showTimelineControl = !showTimelineControl; closeToolbarMenusAndRestoreFocus(); }}>
              {showTimelineControl ? "Hide timeline" : `Show timeline · ${currentTimelineLabel}`}
            </button>
          {/if}
          {#if fitGraphToViewEnabled}
            <button type="button" on:click={() => { fitGraphToView(); closeToolbarMenusAndRestoreFocus(); }}>Fit to network</button>
          {/if}
          <div class="zoom-menu-row" aria-label="Zoom">
            <button type="button" aria-label="Zoom out" title="Zoom out" on:click={() => { zoomOut(); closeToolbarMenusAndRestoreFocus(); }}>−</button>
            <span>Zoom</span>
            <button type="button" aria-label="Zoom in" title="Zoom in" on:click={() => { zoomIn(); closeToolbarMenusAndRestoreFocus(); }}>+</button>
          </div>
          {#if cliqueNodes.size || highlightedEdgeIds.size}
            <button type="button" on:click={() => { clearClique(); closeToolbarMenusAndRestoreFocus(); }}>Remove highlighting</button>
          {/if}
          {#if analysisResultsAvailable}
            <button
              type="button"
              aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
              disabled={solverRunning}
              title="Clear the current results and keep the network, filters, view and history."
              on:click={clearAnalysisResultsFromToolbar}
            >Clear current results</button>
          {/if}
          <button type="button" on:click={() => { resetView(); closeToolbarMenusAndRestoreFocus(); }}>Reset filters and view</button>
          {#if history.length > 0 || analysisArchiveEntries.length > 0}
            <div class="menu-group">
              <span>History</span>
              <button type="button" aria-expanded={showHistoryPanel} aria-controls="history-panel" on:click={toggleHistoryPanel}>
                {showHistoryPanel ? "Hide history" : "Show history"}
              </button>
              {#if history.length > 0}
                <button type="button" on:click={clearHistoryFromViewMenu}>Clear history</button>
              {/if}
            </div>
          {/if}
        </div>
      </details>
      {#if (data?.nodes?.length ?? 0) > 0}
        <details class="graph-node-directory mobile-node-directory">
          <summary>Nodes · {graphNodeDirectoryNodes.length}</summary>
          <GraphNodeDirectory
            nodes={graphNodeDirectoryNodes}
            selectedNodeId={selectedId}
            onSelect={(nodeId) => { selectGraphDirectoryNode(nodeId); closeToolbarMenusAndRestoreFocus(); }}
            searchInputId="mobile-graph-node-directory-search"
          />
        </details>
      {/if}
      {#if clingoWorkerStatus === "error"}
        <span class="solver-worker-status mobile-worker-status" role="status">Analysis engine not available</span>
      {/if}
      <button class="export-action" class:result-ready={analysisResultsAvailable} type="button" aria-label={analysisResultsAvailable ? "Export the 2D graph with the current result" : "Export the graph projection in 2D"} title={analysisResultsAvailable ? "Export the 2D graph with the current result." : "Export the current graph projection in 2D."} on:click={openGraph2DExportFromMobileMenu}>Export 2D</button>
    </div>
  </details>
</div>

<div class="graph-status-bar" role="status" aria-live="polite">
  <span><strong>{data?.nodes?.length ?? 0}</strong> nodes</span>
  <span><strong>{data?.links?.length ?? 0}</strong> edges</span>
  {#if graphNodeTypeSummary.length > 0}
    <span class="node-type-summary" aria-label={`Node types: ${graphNodeTypeSummary.map((entry) => `${entry.label}, ${entry.count}`).join("; ")}`}>
      {#each graphNodeTypeSummary.slice(0, 3) as entry (entry.type)}
        <span class="node-type-chip" title={`${entry.label}: ${entry.count} nodes`}>
          <i aria-hidden="true" style:background-color={graphNodeTypeLegend.find((legend) => legend.type === entry.type)?.color ?? "#94a3b8"}></i>
          <span>{entry.label}</span> <strong>{entry.count}</strong>
        </span>
      {/each}
      {#if graphNodeTypeSummary.length > 3}<span class="node-type-overflow">+{graphNodeTypeSummary.length - 3} types</span>{/if}
    </span>
  {/if}
  {#if timelineControlEnabled && !showTimelineControl}
    <span class="timeline-collapsed-state">Timeline hidden · period {currentTimelineLabel}</span>
  {/if}
  {#if activeProjectionLabels.length}
    <span class="projection-state"><span class="status-dot"></span>Projection · {activeProjectionLabels.join(", ")}</span>
  {:else}
    <span class="projection-state">Full network</span>
  {/if}
  {#if cliqueNodes.size > 0 || highlightedEdgeIds.size > 0}
    <span class="witness-state">{buildGraphWitnessStatus(cliqueNodes.size, highlightedEdgeIds.size)}</span>
  {/if}
</div>

{#if showProjectionControls && (filtersEnabled || provenanceScenarios.length > 0)}
  <div class="filter-card">
    <strong>Projection</strong>

    {#if filtersEnabled}

    {#if typeFiltersEnabled}
      <div class="filter-section">
        <div class="filter-section-heading">
          <span class="filter-title">Node types</span>
          {#if selectedTypes.size > 0}
            <button
              class="filter-reset"
              type="button"
              disabled={solverRunning}
              aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
              on:click={clearTypeFilters}
            >All</button>
          {/if}
        </div>
        {#if availableTypes.length > 0}
          <label class="group-filter-search-label">
            <input
              class="group-filter-search"
              type="search"
              bind:value={typeFilterSearch}
              aria-label="Search for a node type in the projection filter"
              placeholder="Search type…"
              disabled={solverRunning}
              aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
            />
          </label>
          <div class="group-filter-list">
            {#each visibleTypeFilters as type (type)}
              <label class="type-filter-option">
                <input
                  type="checkbox"
                  checked={selectedTypes.has(type)}
                  disabled={solverRunning}
                  aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
                  on:change={(e) => toggleTypeFilter(type, (e.currentTarget as HTMLInputElement).checked)}
                />
                <span>{type}</span>
                <small>{availableTypeCounts[type] ?? 0}</small>
              </label>
            {/each}
            {#if matchingTypeFilters.length === 0}
              <small>No type matches the search.</small>
            {/if}
          </div>
          <ResultListPager
            total={matchingTypeFilters.length}
            visible={visibleTypeFilters.length}
            pageSize={typeFilterPageSize}
            label="available types"
            showMore={() => visibleTypeFilterLimit += typeFilterPageSize}
          />
          <small>No selection includes all types; select one or more types to narrow the graph.</small>
        {:else}
          <small>No node type available in the graph.</small>
        {/if}
      </div>
    {/if}

    {#if groupFiltersEnabled}
      <div class="filter-section">
        <span class="filter-title">Groups</span>
        {#if availableGroups.length > 0}
          <label class="group-filter-search-label">
            <input
              class="group-filter-search"
              type="search"
              bind:value={groupFilterSearch}
              aria-label="Search for a group in the projection filter"
              placeholder="Search group…"
              disabled={solverRunning}
              aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
            />
          </label>
          <div class="group-filter-list">
            {#each visibleGroupFilters as group (group)}
              <label>
                <input
                  type="checkbox"
                  checked={selectedGroupsFilter.has(group)}
                  disabled={solverRunning}
                  aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
                  on:change={(e) => toggleGroupFilter(group, (e.currentTarget as HTMLInputElement).checked)}
                />
                {group}
              </label>
            {/each}
            {#if matchingGroupFilters.length === 0}
              <small>No group matches the search.</small>
            {/if}
          </div>
          <ResultListPager
            total={matchingGroupFilters.length}
            visible={visibleGroupFilters.length}
            pageSize={groupFilterPageSize}
            label="available groups"
            showMore={() => visibleGroupFilterLimit += groupFilterPageSize}
          />
        {:else}
          <small>No group available in the graph.</small>
        {/if}
      </div>
    {/if}

    <div class="filter-section degree-filter-section">
      <span class="filter-title">Node degree</span>
      <label>
        <input
          type="checkbox"
          checked={nodeDegreeFilters.excludeIsolated}
          disabled={solverRunning}
          aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
          on:change={(event) => setNodeDegreeFilter("excludeIsolated", (event.currentTarget as HTMLInputElement).checked)}
        />
        Exclude isolated nodes
      </label>
      {#if graphDirection === "directed"}
        <label>
          <input
            type="checkbox"
            checked={nodeDegreeFilters.excludeWithoutIncoming}
            disabled={solverRunning}
            aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
            on:change={(event) => setNodeDegreeFilter("excludeWithoutIncoming", (event.currentTarget as HTMLInputElement).checked)}
          />
          Exclude nodes with no incoming edges
        </label>
        <label>
          <input
            type="checkbox"
            checked={nodeDegreeFilters.excludeWithoutOutgoing}
            disabled={solverRunning}
            aria-describedby={solverRunning ? "analysis-in-progress-status" : undefined}
            on:change={(event) => setNodeDegreeFilter("excludeWithoutOutgoing", (event.currentTarget as HTMLInputElement).checked)}
          />
          Exclude nodes with no outgoing edges
        </label>
      {/if}
      <small>Degree is measured after the other filters and before these exclusions, which combine with one another.</small>
    </div>

    {#if graphCapabilities.edgeConfidence?.available}
      <div class="filter-section confidence-filter">
        <label class="filter-title" for="edge-confidence-threshold">Minimum confidence threshold</label>
        <div class="confidence-filter-control">
          <input
            id="edge-confidence-threshold"
            type="range"
            min={getEdgeConfidenceRange().min}
            max={getEdgeConfidenceRange().max}
            step={getEdgeConfidenceStep()}
            value={minimumEdgeConfidence}
            disabled={solverRunning}
            aria-describedby="edge-confidence-help"
            on:change={(event) => setMinimumEdgeConfidence((event.currentTarget as HTMLInputElement).value)}
          />
          <label class="confidence-exact-threshold" for="edge-confidence-threshold-exact">
            Value
            <input
              id="edge-confidence-threshold-exact"
              type="number"
              min={getEdgeConfidenceRange().min}
              max={getEdgeConfidenceRange().max}
              step="any"
              value={minimumEdgeConfidence}
              disabled={solverRunning}
              aria-label="Exact value of the minimum confidence threshold"
              aria-describedby="edge-confidence-help"
              on:change={(event) => setMinimumEdgeConfidence(
                (event.currentTarget as HTMLInputElement).value,
                event.currentTarget as HTMLInputElement
              )}
            />
          </label>
        </div>
        <small id="edge-confidence-help">
          Includes edges with mapped value ≥ threshold; visible nodes stay in the graph even if isolated.
          The value is not interpreted as a probability.
        </small>
        <small>{confidenceExcludedLinkCount} edges excluded from the current projection.</small>
        <small>Changing the threshold removes the previous results: rerun the analysis on the new projection.</small>
      </div>
    {/if}

    {/if}

    {#if provenanceScenarios.length > 0}
      <div class="filter-section provenance-scenario-section">
        <label class="filter-title" for="provenance-scenario">Provenance scenario</label>
        <select
          id="provenance-scenario"
          value={selectedProvenanceScenarioId}
          disabled={solverRunning}
          aria-describedby="provenance-scenario-help"
          on:change={(event) => setProvenanceScenario((event.currentTarget as HTMLSelectElement).value)}
        >
          <option value="">All sources (no projection)</option>
          {#each provenanceScenarios as scenario (scenario.id)}
            <option value={scenario.id}>{scenario.label ?? scenario.id}</option>
          {/each}
        </select>
        <small id="provenance-scenario-help">
          {provenanceScenarioConfig.referenceMatching === "all"
            ? "An edge is included only if all references belong to the scenario."
            : "An edge with multiple references is included if at least one belongs to the scenario."}
          Edges with no source are
          {provenanceScenarioConfig.unattributedEdges === "include" ? " included." : " excluded."}
        </small>
        <small>{provenanceExcludedLinkCount} edges excluded by the selected scenario.</small>
        <small>Changing scenario updates the analyzed network and removes the previous results.</small>
        {#if solverEnabled}
          <button
            type="button"
            class="provenance-analysis-run"
            class:running={solverRunning}
            aria-describedby={[
              solverRunning ? "analysis-in-progress-status" : "",
              provenanceCliqueComparisonBlocker ? "provenance-clique-comparison-blocker" : ""
            ].filter(Boolean).join(" ") || undefined}
            disabled={solverRunning || provenanceCliqueComparisonBlocker !== ""}
            on:click={runProvenanceScenarioCliqueComparison}
          >
            {solverRunning && lastGraph2DAnalysisKind === "provenanceClique" ? "Comparing…" : "Compare maximum cliques"}
          </button>
          {#if provenanceCliqueComparisonBlocker}
            <small id="provenance-clique-comparison-blocker" class="menu-requirement" role="status" aria-live="polite">
              {provenanceCliqueComparisonBlocker}
            </small>
          {/if}
          <small>Compares the maximum-cardinality cliques of each scenario; shows only complete comparisons.</small>
          <details class="clique-comparison-details">
            <summary>Comparison details</summary>
            <p>Uses the same time window, the same filters and the confidence threshold. The computation limit is shared; if time runs out, the comparison stops without showing partial results.</p>
          </details>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<InfoPanel
  {selectedNode}
  {selectedDetails}
  {rootSelectedId}
  directedGraph={graphDirection === "directed"}
  neighborhoodFocus={neighborhoodFocusInfo}
  totalGraphNodeCount={data?.nodes?.length ?? 0}
  onFocusNeighborhood={focusGraphNeighborhood}
  onClearNeighborhoodFocus={clearGraphNeighborhoodFocus}
  neighborIds={
  Array.from(neighborMap.get(rootSelectedId ?? "") ?? [])
    .map(id => {
      const node = getNodeById(id);
      return {
        id,
        label: node?.label ?? id
      };
    })
}
  {highlightedNeighbors}
  onBackToRoot={backToRoot}
  onViewNeighbor={viewNeighbor}
  onOpenData={openDataPanel}
  onClose={closeNodeDetails}
  onCommitNeighbor={(id) => {
  const node = getNodeById(id);
  commitNeighbor(id, node?.label ?? id);
}}
/>

<div id="history-panel" hidden={!showHistoryPanel}>
  <HistoryPanel
    {history}
    analysisArchive={analysisArchiveEntries}
    onDismiss={dismissHistoryPanel}
    onClearAnalysisArchive={clearAnalysisArchive}
    onRestoreAnalysis={restoreArchivedAnalysis}
    currentIndex={currentHistoryIndex}
    onJumpTo={(id, index) => selectRoot(id, "revisit", true, index)}
  />
</div>

{#if timelineControlEnabled && showTimelineControl}
<TimelineSlider
  uiConfig={UI.timeline}
  min={GRAPH_CONFIG.timeline.start}
  max={GRAPH_CONFIG.timeline.end}
  start={currentStart}
  end={currentEnd}
  disabled={solverRunning}
  on:change={(e) => {
    currentStart = e.detail.start;
    currentEnd = e.detail.end;

    clearTimeout(timelineTimeout);
    timelineTimeout = setTimeout(() => {
      applyTimelineFilter();
      graph3D?.d3ReheatSimulation?.();
    }, GRAPH_CONFIG.timeline.debounceMs);
  }}
  on:dismiss={dismissTimelineControl}
/>
{/if}

{#if solverEnabled}
<SolverPanel
  on:export2D={handleResultExport2D}
  title={activeCliqueTaskLabel}
  config={GRAPH_CONFIG.solver}
  open={showSolverPanel}
  compactModal={compactAnalysisViewport}
  running={solverRunning}
  analysisScope={analysisProjectionScope}
  stats={solverStats}
  completionLabel={graph2DPanelSummary.completionLabel ?? ""}
  error={solverError}
  maximumCliques={maximumCliques}
  maximumCliquesForMembership={maximumCliqueMembershipCliques}
  allCliques={allCliques}
  supportingEdgesByClique={cliqueSupportingEdgesByKey}
  {edgeProvenanceBySourceId}
  {edgeProvenanceReferencesBySourceId}
  {workerWasmMemoryStats}
  clingoTiming={clingoInvocationTiming}
  showClingoTiming={showClingoTimingDiagnostics}
  clingoStats={clingoInvocationStats}
  showClingoStats={showClingoSolverStatsDiagnostics}
  selectedNodeId={selectedId}
  {nodeLabelById}
  {sourceIdByNodeId}
  {cliqueMembershipDiagnosis}
  {cliqueMembershipDiagnosisTargetNodeId}
  {cliqueMembershipDiagnosisRunning}
  {cliqueMembershipDiagnosisError}
  bind:minSize={minCliqueSize}
  bind:topPerSize={topPerSize}
  bind:selectedGroup
  availableGroups={visibleAnalysisGroups}
  on:close={() => closeAnalysisPanel("clique")}
  on:openStructuralAnalysis={() => openAnalysisPanel("structural")}
  on:rerun={() => runMaximumClique()}
  on:diagnoseMaximumMembership={(e) => explainMaximumCliqueMembership(String(e.detail ?? ""))}
  on:highlight={(e) => highlightCliqueResult(e.detail as string[])}
  on:highlightMembershipWitness={(e) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const diagnosis = e.detail as CliqueMaximumMembershipDiagnosis;
    highlightedEdgeIds = new Set(diagnosis.supportingEdges.map((edge) => getStructuralEdgeIdentity({
      source: edge.sourceNodeId,
      target: edge.targetNodeId,
      ...(edge.edgeId ? { sourceId: edge.edgeId } : {})
    })));
    refreshLinkVisuals();
    cliqueNodes = new Set(diagnosis.witnessNodeIds);
    selectWitnessRoot(diagnosis.witnessNodeIds);
    refreshNodeVisuals();
  }}
/>

<ProvenanceScenarioAnalysisPanel
  comparisonRunning={solverRunning && lastGraph2DAnalysisKind === "provenanceClique"}
  blocker={provenanceCliqueComparisonBlocker}
  on:export2D={handleResultExport2D}
  open={showProvenanceScenarioAnalysisPanel}
  compactModal={compactAnalysisViewport}
  running={solverRunning}
  completionLabel={graph2DPanelSummary.completionLabel ?? ""}
  progress={provenanceScenarioAnalysisProgress}
  error={provenanceScenarioAnalysisError}
  comparison={provenanceScenarioComparison}
  nodeLabels={Object.fromEntries((data?.nodes ?? []).map((node: any) => [node.id, node.label ?? node.id]))}
  {sourceIdByNodeId}
  highlightedNodeIds={[...cliqueNodes]}
  selectedGroup={provenanceScenarioSelectedGroup}
  confidenceThreshold={provenanceScenarioConfidenceThreshold}
  timelineWindow={provenanceScenarioTimelineWindow}
  viewFilters={provenanceScenarioViewFilters}
  on:close={() => closeAnalysisPanel("provenance")}
  on:run={() => runProvenanceScenarioCliqueComparison()}
  on:openData={openDataPanel}
  on:highlight={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const nodeIds = event.detail as string[];
    const membership = provenanceScenarioComparison?.memberships.find(({ nodeId }) => nodeId === nodeIds[0]);
    const membershipOverlay = membership && provenanceScenarioComparison
      ? buildProvenanceScenarioCliqueMembershipGraph2DOverlay(membership, provenanceScenarioComparison)
      : null;
    highlightedEdgeIds = new Set();
    cliqueNodes = new Set(membershipOverlay?.nodeIds ?? nodeIds);
    if (membershipOverlay) {
      graph2DNodeAnnotations = membershipOverlay.nodeAnnotations;
      graph2DOverlayResultLabel = membershipOverlay.resultLabel;
      graph2DOverlayCompletionLabel = membershipOverlay.completionLabel;
    }
    refreshLinkVisuals();
    selectWitnessRoot(membershipOverlay?.nodeIds ?? nodeIds);
    refreshNodeVisuals();
  }}
/>

<StructuralAnalysisPanel
  separatorRemovalCostById={structuralSeparatorRemovalCostById}
  on:export2D={handleResultExport2D}
  open={showStructuralPanel}
  compactModal={compactAnalysisViewport}
  running={solverRunning}
  analysisScope={analysisProjectionScope}
  error={structuralError}
  outcomeMessage={structuralOutcomeMessage}
  completionLabel={graph2DPanelSummary.completionLabel ?? ""}
  bind:task={structuralTask}
  bind:parameter={structuralParameter}
  bind:kCoreMode={structuralKCoreMode}
  bind:includeKCoreNumbers={structuralIncludeKCoreNumbers}
  bind:enumerateAllOptima={structuralEnumerateAllOptima}
  bind:enumerateAllMaximalKPlex={structuralEnumerateAllMaximalKPlex}
  bind:explainCommunityContributions={structuralExplainCommunityContributions}
  bind:explainCommunityInfeasibility={structuralExplainCommunityInfeasibility}
  bind:minimumCommunityCount={structuralCommunityMinCount}
  bind:maximumCommunityCount={structuralCommunityMaxCount}
  bind:selectedGroup={selectedStructuralGroup}
  bind:selectedTargetGroup={selectedStructuralTargetGroup}
  bind:startNodeId={selectedPathStartId}
  bind:goalNodeId={selectedPathGoalId}
  bind:pathEdgeTypeSequence={structuralPathEdgeTypeSequence}
  bind:pathTemporalSemantics={structuralPathTemporalSemantics}
  bind:pathStrictTemporalOrder={structuralPathStrictTemporalOrder}
  {availableGroups}
  availableNodes={availablePathNodes}
  componentScenarioNodes={(originalData?.nodes ?? []).map((node: any) => ({
    id: String(node.id),
    label: String(node.label ?? node.id)
  }))}
  bind:componentScenarioTargetNodeId={provenanceComponentScenarioTargetNodeId}
  connectedComponentsAvailable={graphCapabilities.undirectedAdjacency?.available === true}
  {nodeLabelById}
  provenanceScenarioCount={provenanceScenarios.length}
  provenanceKCoreComparison={provenanceKCoreScenarioComparison}
  provenanceKCoreComparisonRunning={solverRunning && provenanceKCoreScenarioComparisonProgress !== ""}
  provenanceKCoreComparisonProgress={provenanceKCoreScenarioComparisonProgress}
  provenanceKCoreComparisonError={provenanceKCoreScenarioComparisonError}
  provenanceKCoreSelectedGroup={provenanceKCoreScenarioSelectedGroup}
  provenanceKCoreConfidenceThreshold={provenanceKCoreScenarioConfidenceThreshold}
  provenanceKCoreTimelineWindow={provenanceKCoreScenarioTimelineWindow}
  provenanceKCoreViewFilters={provenanceKCoreScenarioViewFilters}
  provenanceKPlexComparison={provenanceKPlexScenarioComparison}
  provenanceKPlexComparisonRunning={solverRunning && provenanceKPlexScenarioComparisonProgress !== ""}
  provenanceKPlexComparisonProgress={provenanceKPlexScenarioComparisonProgress}
  provenanceKPlexComparisonError={provenanceKPlexScenarioComparisonError}
  provenanceKPlexSelectedGroup={provenanceKPlexScenarioSelectedGroup}
  provenanceKPlexConfidenceThreshold={provenanceKPlexScenarioConfidenceThreshold}
  provenanceKPlexTimelineWindow={provenanceKPlexScenarioTimelineWindow}
  provenanceKPlexViewFilters={provenanceKPlexScenarioViewFilters}
  provenanceComponentComparison={provenanceComponentScenarioComparison}
  provenanceComponentComparisonRunning={solverRunning && provenanceComponentScenarioComparisonProgress !== ""}
  provenanceComponentComparisonProgress={provenanceComponentScenarioComparisonProgress}
  provenanceComponentComparisonError={provenanceComponentScenarioComparisonError}
  provenanceComponentSelectedGroup={provenanceComponentScenarioSelectedGroup}
  provenanceComponentConfidenceThreshold={provenanceComponentScenarioConfidenceThreshold}
  provenanceComponentTimelineWindow={provenanceComponentScenarioTimelineWindow}
  provenanceComponentViewFilters={provenanceComponentScenarioViewFilters}
  provenanceDominatingSetComparison={provenanceDominatingSetScenarioComparison}
  provenanceDominatingSetComparisonRunning={solverRunning && provenanceDominatingSetScenarioComparisonProgress !== ""}
  provenanceDominatingSetComparisonProgress={provenanceDominatingSetScenarioComparisonProgress}
  provenanceDominatingSetComparisonError={provenanceDominatingSetScenarioComparisonError}
  provenanceDominatingSetScenarioWhyNot={provenanceDominatingSetScenarioWhyNot}
  provenanceDominatingSetCandidateGroup={provenanceDominatingSetScenarioCandidateGroup}
  provenanceDominatingSetTargetGroup={provenanceDominatingSetScenarioTargetGroup}
  provenanceDominatingSetConfidenceThreshold={provenanceDominatingSetScenarioConfidenceThreshold}
  provenanceDominatingSetTimelineWindow={provenanceDominatingSetScenarioTimelineWindow}
  provenanceDominatingSetViewFilters={provenanceDominatingSetScenarioViewFilters}
  directedGraph={graphDirection === "directed"}
  weakComponentsAvailable={weakComponentsDataReadiness.available}
  strongComponentsAvailable={strongComponentsDataReadiness.available}
  weakComponentsRequirementReasons={weakComponentsDataReadiness.reasons}
  strongComponentsRequirementReasons={strongComponentsDataReadiness.reasons}
  taskRequirementsAvailable={structuralTaskReadiness.available}
  taskRequirementReasons={structuralTaskReadiness.reasons}
  availableEdgeTypes={availableStructuralEdgeTypes}
  typedPathRequirementsAvailable={typedPathDataReadiness.available}
  typedPathTemporalRequirementsAvailable={typedPathTemporalDataReadiness.available}
  typedPathTemporalRequirementReasons={typedPathTemporalDataReadiness.reasons}
  costEdgeSeparatorRequirementsAvailable={costEdgeSeparatorDataReadiness.available}
  costNodeSeparatorRequirementsAvailable={costNodeSeparatorDataReadiness.available}
  {sourceIdByNodeId}
  sourceIdByEdgeId={structuralEdgeSourceIdById}
  edgeSourceIdentityById={structuralEdgeSourceIdentityById}
  edgeProvenanceById={structuralEdgeProvenanceById}
  {edgeProvenanceReferencesBySourceId}
  resultSets={structuralResults}
  highlightedNodeIds={[...cliqueNodes]}
  kPlexMembershipNodes={availableKPlexMembershipNodes}
  bind:kPlexMembershipTargetNodeId={structuralKPlexMembershipDiagnosisTargetNodeId}
  kPlexMembershipDiagnosis={structuralKPlexMembershipDiagnosis}
  kPlexMembershipDiagnosisRunning={structuralKPlexMembershipDiagnosisRunning}
  kPlexMembershipDiagnosisError={structuralKPlexMembershipDiagnosisError}
  kPlexMembershipDiagnosisTimeMs={structuralKPlexMembershipDiagnosisTimeMs}
  kPlexMembershipCounterfactualEnabled={Array.isArray(motifCounterfactualEdgeAdditions) && motifCounterfactualEdgeAdditions.length > 0}
  kPlexMembershipCounterfactualConfiguredCount={Array.isArray(motifCounterfactualEdgeAdditions) ? motifCounterfactualEdgeAdditions.length : 0}
  kPlexMembershipCounterfactualCandidateCount={structuralKPlexMembershipCounterfactualCandidateCount}
  kPlexMembershipCounterfactual={structuralKPlexMembershipCounterfactual}
  kPlexMembershipCounterfactualRunning={structuralKPlexMembershipCounterfactualRunning}
  kPlexMembershipCounterfactualError={structuralKPlexMembershipCounterfactualError}
  kPlexMembershipCounterfactualTimeMs={structuralKPlexMembershipCounterfactualTimeMs}
  separatorReachableBySet={structuralSeparatorReachableBySetKey}
  kPlexMissingPairsBySet={structuralKPlexMissingPairsBySetKey}
  kPlexMaximalityBySet={structuralKPlexMaximalityBySetKey}
  kPlexCounterfactualEnabled={Array.isArray(motifCounterfactualEdgeAdditions) && motifCounterfactualEdgeAdditions.length > 0}
  kPlexCounterfactualCandidateCount={Array.isArray(motifCounterfactualEdgeAdditions) ? motifCounterfactualEdgeAdditions.length : 0}
  kPlexCounterfactualProposals={structuralKPlexCounterfactuals}
  kPlexCounterfactualWhyNot={structuralKPlexCounterfactualWhyNot}
  kPlexCounterfactualWhyNotMessage={structuralKPlexCounterfactualWhyNotMessage}
  kPlexCounterfactualHasRun={structuralKPlexCounterfactualHasRun}
  kPlexCounterfactualError={structuralKPlexCounterfactualError}
  kPlexCounterfactualTimeMs={structuralKPlexCounterfactualTimeMs}
  kPlexCounterfactualExcludedCandidateCount={structuralKPlexCounterfactualExcludedCandidateCount}
  kCoreCounterfactualEnabled={Array.isArray(motifCounterfactualEdgeAdditions) && motifCounterfactualEdgeAdditions.length > 0}
  kCoreCounterfactualUnavailableReason={graphDirection === "directed" ? "The k-core counterfactual is defined here only for undirected graphs." : ""}
  kCoreCounterfactualCandidateCount={Array.isArray(motifCounterfactualEdgeAdditions) ? motifCounterfactualEdgeAdditions.length : 0}
  kCoreCounterfactualProposals={structuralKCoreCounterfactuals}
  kCoreCounterfactualWhyNot={structuralKCoreCounterfactualWhyNot}
  kCoreCounterfactualWhyNotMessage={structuralKCoreCounterfactualWhyNotMessage}
  kCoreCounterfactualHasRun={structuralKCoreCounterfactualHasRun}
  kCoreCounterfactualError={structuralKCoreCounterfactualError}
  kCoreCounterfactualTimeMs={structuralKCoreCounterfactualTimeMs}
  kCoreCounterfactualExcludedCandidateCount={structuralKCoreCounterfactualExcludedCandidateCount}
  kCoreMembershipCandidateNodeIds={[...typedPathCandidateNodeIds].map(String)}
  kCoreMembershipCounterfactualProposals={structuralKCoreMembershipCounterfactuals}
  kCoreMembershipCounterfactualWhyNot={structuralKCoreMembershipCounterfactualWhyNot}
  kCoreMembershipCounterfactualWhyNotMessage={structuralKCoreMembershipCounterfactualWhyNotMessage}
  kCoreMembershipCounterfactualHasRun={structuralKCoreMembershipCounterfactualHasRun}
  kCoreMembershipCounterfactualError={structuralKCoreMembershipCounterfactualError}
  kCoreMembershipCounterfactualTimeMs={structuralKCoreMembershipCounterfactualTimeMs}
  kCoreMembershipCounterfactualExcludedCandidateCount={structuralKCoreMembershipCounterfactualExcludedCandidateCount}
  kCoreSupportBySet={structuralKCoreSupportBySetKey}
  kCorePeelingBySet={structuralKCorePeelingBySetKey}
  kCoreNumbers={structuralKCoreNumbers}
  kCoreProfileTimeMs={structuralKCoreProfileTimeMs}
  bind:explainKCoreExclusions={structuralExplainKCoreExclusions}
  dominatingSetSupportBySet={structuralDominatingSetSupportBySetKey}
  dominatingSetUncoverableTargetNodeIds={structuralDominatingSetUncoverableTargetNodeIds}
  communityPartitions={structuralCommunityPartitions}
  communityPairMembershipEnabled={communityPairMembershipContext !== null}
  communityPairMembershipResult={structuralCommunityPairMembership}
  communityPairMembershipError={structuralCommunityPairMembershipError}
  communityPairMembershipRunning={structuralCommunityPairMembershipRunning}
  communityPairMembershipTimeMs={structuralCommunityPairMembershipTimeMs}
  communityTopologyCounterfactualEnabled={communityPairMembershipContext !== null &&
    (configuredCommunityConstraints?.topologyCounterfactuals?.edgeEdits?.length ?? 0) > 0}
  communityTopologyEdgeEdits={configuredCommunityConstraints?.topologyCounterfactuals?.edgeEdits ?? []}
  communityTopologyCounterfactualResult={structuralCommunityTopologyCounterfactual}
  communityTopologyCounterfactualError={structuralCommunityTopologyCounterfactualError}
  communityTopologyCounterfactualRunning={structuralCommunityTopologyCounterfactualRunning}
  communityTopologyCounterfactualTimeMs={structuralCommunityTopologyCounterfactualTimeMs}
  communityConstraintDiagnoses={structuralCommunityConstraintDiagnoses}
  communityConstraintDiagnosisError={structuralCommunityConstraintDiagnosisError}
  communityConstraintDiagnosesAllEnumerated={structuralCommunityConstraintDiagnosesAllEnumerated}
  pathEdgeIdsByStep={structuralPathEdgeIdsByStep}
  pathCommonTimeValue={structuralPathCommonTimeValue}
  pathStartTimeValuesByStep={structuralPathStartTimeValuesByStep}
  pathMinimality={structuralPathMinimality}
  pathNoRouteCertificate={structuralPathNoRouteCertificate}
  typedPathNoRouteCertificate={structuralTypedPathNoRouteCertificate}
  typedPathCounterfactualEnabled={Array.isArray(motifCounterfactualEdgeAdditions) && motifCounterfactualEdgeAdditions.length > 0}
  typedPathCounterfactualRequirementReasons={typedPathDataReadiness.available ? [] : typedPathDataReadiness.reasons}
  typedPathCounterfactualCandidateCount={Array.isArray(motifCounterfactualEdgeAdditions) ? motifCounterfactualEdgeAdditions.length : 0}
  typedPathCounterfactualExcludedCandidateCount={structuralTypedPathCounterfactualExcludedCandidateCount}
  typedPathCounterfactualProposals={structuralTypedPathCounterfactuals}
  typedPathCounterfactualWhyNot={structuralTypedPathCounterfactualWhyNot}
  typedPathCounterfactualWhyNotError={structuralTypedPathCounterfactualWhyNotError}
  typedPathCounterfactualHasRun={structuralTypedPathCounterfactualHasRun}
  typedPathCounterfactualError={structuralTypedPathCounterfactualError}
  typedPathCounterfactualTimeMs={structuralTypedPathCounterfactualTimeMs}
  bind:explainPathMinimality={structuralExplainPathMinimality}
  bind:explainTypedPathNoRoute={structuralExplainTypedPathNoRoute}
  modularity={structuralStats?.modularity}
  communityScaledTotalWeight={structuralStats?.scaledTotalEdgeWeight}
  communityDisplayTotalWeight={structuralStats?.displayTotalEdgeWeight}
  communityWeightScaleFactor={structuralStats?.edgeWeightScaleFactor}
  communityUsesEdgeWeights={configuredCommunityConstraints?.useEdgeWeights === true}
  communityResolution={configuredCommunityConstraints?.resolution ?? 1}
  communityResolutionNumerator={structuralStats?.modularityResolutionNumerator ?? 1}
  communityResolutionDenominator={structuralStats?.modularityResolutionDenominator ?? 1}
  configuredCommunityPairCount={communityConstraintPairCount}
  configuredCommunityAttributeBoundCount={communityAttributeBoundCount}
  {communityConfigurationError}
  timeMs={structuralStats?.timeMs}
  graphNodesCount={data?.nodes?.length ?? 0}
  graphLinksCount={data?.links?.length ?? 0}
  selectedGroupNodeCount={selectedStructuralGroupNodeCount}
  {workerWasmMemoryStats}
  clingoTiming={clingoInvocationTiming}
  showClingoTiming={showClingoTimingDiagnostics}
  clingoStats={clingoInvocationStats}
  showClingoStats={showClingoSolverStatsDiagnostics}
  coverageTargetCount={structuralStats?.targetCount}
  minimumCutCost={structuralStats?.minimumCutCost}
  minimumNodeRemovalCost={structuralStats?.minimumNodeRemovalCost}
  on:run={(event) => runStructuralAnalysis(event.detail)}
  on:probeCommunityPairMembership={(event) => probeCommunityPairOptimumMembership(event.detail)}
  on:searchCommunityTopologyCounterfactual={(event) => runCommunityTopologyCounterfactual(event.detail)}
  on:highlightCommunityTopologyCounterfactual={(event) => highlightCommunityTopologyCounterfactual(event.detail as CommunityTopologyCounterfactualResult)}
  on:clearCommunityPairMembership={() => {
    structuralCommunityPairMembership = null;
    structuralCommunityPairMembershipError = "";
    structuralCommunityPairMembershipTimeMs = undefined;
    structuralCommunityTopologyCounterfactual = null;
    structuralCommunityTopologyCounterfactualError = "";
    structuralCommunityTopologyCounterfactualTimeMs = undefined;
  }}
  on:compareScenarios={(event) => runProvenanceScenarioKCoreComparison(event.detail)}
  on:compareKPlexScenarios={(event) => runProvenanceScenarioKPlexComparison(event.detail)}
  on:compareComponentScenarios={(event) => runProvenanceScenarioComponentComparison(event.detail)}
  on:compareDominatingSetScenarios={(event) => runProvenanceScenarioDominatingSetComparison(event.detail)}
  on:kPlexCompletion={(event) => runKPlexCompletionCounterfactual(event.detail)}
  on:kPlexCohortChange={clearKPlexCounterfactual}
  on:diagnoseKPlexMaximumMembership={(event) => explainMaximumKPlexMembership(String(event.detail ?? ""))}
  on:searchKPlexMaximumMembershipCounterfactual={(event) => searchKPlexMaximumMembershipCounterfactual(String(event.detail ?? ""))}
  on:clearKPlexMembershipDiagnosis={clearKPlexMaximumMembershipDiagnosis}
  on:kCoreCompletion={(event) => runKCoreCompletionCounterfactual(event.detail)}
  on:kCoreCohortChange={clearKCoreCounterfactual}
  on:kCoreMembershipCompletion={(event) => runKCoreMembershipCompletionCounterfactual(event.detail)}
  on:kCoreMembershipCriteriaChange={clearKCoreMembershipCounterfactual}
  on:typedPathCompletion={(event) => runTypedPathCounterfactual(event.detail)}
  on:typedPathCompletionCriteriaChange={clearTypedPathCounterfactual}
  on:criteriaChange={() => {
    clearStructuralTaskResult();
    clearGraph2DOverlay();
  }}
  on:close={() => closeAnalysisPanel("structural")}
  on:openData={() => {
    openDataPanel();
  }}
  on:highlight={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const selectedNodes = event.detail as string[];
    if (structuralTask === "minimumNodeSeparator" || structuralTask === "minimumCostNodeSeparator") {
      const overlay = buildSeparatorGraph2DOverlay({
        kind: "removed-nodes",
        ids: selectedNodes,
        ...(structuralTask === "minimumCostNodeSeparator" && Number.isFinite(structuralStats?.minimumNodeRemovalCost)
          ? { removalCost: structuralStats?.minimumNodeRemovalCost }
          : {})
      });
      graph2DNodeAnnotations = overlay.nodeAnnotations;
      graph2DOverlayResultLabel = overlay.resultLabel;
      graph2DOverlayCompletionLabel = structuralStats?.completionLabel ?? "";
    }
    const dominatingSetOverlay = structuralTask === "dominatingSet"
      ? getDominatingSetCoverageOverlay(selectedNodes)
      : null;
    highlightedEdgeIds = new Set(dominatingSetOverlay?.edgeIds ?? []);
    if (dominatingSetOverlay) graph2DEdgeAnnotations = dominatingSetOverlay.edgeAnnotations;
    refreshLinkVisuals();
    cliqueNodes = new Set(selectedNodes);
    selectWitnessRoot(selectedNodes);
    refreshNodeVisuals();
  }}
  on:highlightScenarioMembership={(event) => highlightProvenanceStructuralScenarioMembership(event.detail)}
  on:highlightKPlexWitness={(event) => highlightKPlexWitness(event.detail)}
  on:highlightCounterfactual={(event) => highlightStructuralCounterfactual(event.detail)}
  on:highlightEdges={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const selectedEdges = event.detail as string[];
    if (structuralTask === "minimumEdgeSeparator" || structuralTask === "minimumCostEdgeSeparator") {
      const overlay = buildSeparatorGraph2DOverlay({
        kind: "removed-edges",
        ids: selectedEdges,
        ...(structuralTask === "minimumCostEdgeSeparator" && Number.isFinite(structuralStats?.minimumCutCost)
          ? { removalCost: structuralStats?.minimumCutCost }
          : {})
      });
      graph2DEdgeAnnotations = overlay.edgeAnnotations;
      graph2DOverlayResultLabel = overlay.resultLabel;
      graph2DOverlayCompletionLabel = structuralStats?.completionLabel ?? "";
    }
    highlightedEdgeIds = new Set(selectedEdges);
    cliqueNodes = new Set();
    const endpointNodeIds = (data?.links ?? [])
      .filter((link: any) => selectedEdges.includes(getStructuralEdgeIdentity(link)))
      .flatMap((link: any) => [getLinkEndId(link.source), getLinkEndId(link.target)]);
    selectWitnessRoot(endpointNodeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }}
  on:highlightSeparatorSide={(event) => {
    clearGraphNeighborhoodFocus();
    const reachableNodes = event.detail as string[];
    clearGraph2DOverlay();
    const overlay = buildSeparatorGraph2DOverlay({
      kind: "reachable-side",
      ids: reachableNodes,
      ...(structuralTask === "minimumCostNodeSeparator" && Number.isFinite(structuralStats?.minimumNodeRemovalCost)
        ? { removalCost: structuralStats?.minimumNodeRemovalCost }
        : structuralTask === "minimumCostEdgeSeparator" && Number.isFinite(structuralStats?.minimumCutCost)
          ? { removalCost: structuralStats?.minimumCutCost }
          : {})
    });
    graph2DNodeAnnotations = overlay.nodeAnnotations;
    graph2DOverlayResultLabel = overlay.resultLabel;
    graph2DOverlayCompletionLabel = structuralStats?.completionLabel ?? "";
    highlightedEdgeIds = new Set();
    cliqueNodes = new Set(reachableNodes);
    refreshLinkVisuals();
    selectWitnessRoot(reachableNodes);
    refreshNodeVisuals();
  }}
  on:highlightCommunity={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const witness = event.detail as { nodeIds: string[]; edgeIds: string[]; partitionIndex?: number; communityIndex?: number };
    graph2DCommunityPartitionIndex = witness.partitionIndex ?? 0;
    graph2DCommunityIndex = witness.communityIndex ?? -1;
    cliqueNodes = new Set(witness.nodeIds);
    highlightedEdgeIds = new Set(witness.edgeIds);
    refreshLinkVisuals();
    selectWitnessRoot(witness.nodeIds);
    refreshNodeVisuals();
  }}
  on:highlightKCore={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const witness = event.detail as { nodeIds: string[]; edgeIds: string[] };
    cliqueNodes = new Set(witness.nodeIds);
    highlightedEdgeIds = new Set(witness.edgeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }}
  on:highlightKCoreProfile={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const nodeIds = event.detail as string[];
    const directedMode = structuralKCoreMode === "in" || structuralKCoreMode === "out" || structuralKCoreMode === "mutual"
      ? structuralKCoreMode as DirectedKCoreMode
      : undefined;
    cliqueNodes = new Set(nodeIds);
    highlightedEdgeIds = new Set(graphDirection === "directed"
      ? directedMode
        ? getKCoreInducedEdgeIdentities(nodeIds, data.links, "directed", directedMode)
        : []
      : getKCoreInducedEdgeIdentities(nodeIds, data.links, "undirected"));
    refreshLinkVisuals();
    selectWitnessRoot(nodeIds);
    refreshNodeVisuals();
  }}
  on:highlightKCorePeeling={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const witness = event.detail as { nodeIds: string[]; edgeIds: string[] };
    cliqueNodes = new Set(witness.nodeIds);
    highlightedEdgeIds = new Set(witness.edgeIds);
    selectWitnessRoot(witness.nodeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }}
  on:highlightDominatingSet={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const witness = event.detail as { nodeIds: string[]; targetNodeId?: string };
    cliqueNodes = new Set(witness.nodeIds);
    const coverageOverlay = getDominatingSetCoverageOverlay(witness.nodeIds, witness.targetNodeId);
    highlightedEdgeIds = new Set(coverageOverlay.edgeIds);
    graph2DEdgeAnnotations = coverageOverlay.edgeAnnotations;
    if (witness.targetNodeId) {
      const targetLabel = String(data?.nodes?.find((node: any) => String(node.id) === witness.targetNodeId)?.label ?? witness.targetNodeId);
      graph2DOverlayResultLabel = `Coverage of ${targetLabel} · ${witness.nodeIds.length} ${witness.nodeIds.length === 1 ? "node selected" : "nodes selected"} · ${coverageOverlay.edgeIds.length} ${coverageOverlay.edgeIds.length === 1 ? "supporting edge" : "supporting edges"}`;
      graph2DOverlayCompletionLabel = structuralStats?.completionLabel ?? "";
    }
    refreshLinkVisuals();
    selectWitnessRoot(witness.nodeIds);
    refreshNodeVisuals();
  }}
  on:highlightTypedPath={(event) => {
    clearGraphNeighborhoodFocus();
    clearGraph2DOverlay();
    const path = event.detail as {
      nodeIds: string[];
      edgeIds: string[];
      edgeIdsByStep?: string[][];
      resultLabel?: string;
      completionLabel?: string;
    };
    const annotations = buildGraph2DPathAnnotations(path.nodeIds, path.edgeIdsByStep ?? []);
    graph2DNodeAnnotations = annotations.nodeAnnotations;
    graph2DEdgeAnnotations = annotations.edgeAnnotations;
    graph2DOverlayResultLabel = path.resultLabel?.trim() ?? "";
    graph2DOverlayCompletionLabel = path.completionLabel?.trim() ?? "";
    highlightedEdgeIds = new Set(path.edgeIds);
    cliqueNodes = new Set(path.nodeIds);
    selectWitnessRoot(path.nodeIds);
    refreshLinkVisuals();
    refreshNodeVisuals();
  }}
/>

{#if showIntegrityCheckPrompt}
  <IntegrityCheckPrompt
    on:openData={openDataFromIntegrityPrompt}
    on:continue={continueToIntegrityPanel}
  />
{/if}

<IntegrityPanel
  on:export2D={handleResultExport2D}
  open={showIntegrityPanel}
  compactModal={compactAnalysisViewport}
  running={solverRunning}
  analysisScope={integrityAnalysisScope}
  completionLabel={graph2DPanelSummary.completionLabel ?? ""}
  requirementsAvailable={integrityDataReadiness.available}
  requirementReasons={integrityDataReadiness.reasons}
  onOpenData={openDataPanel}
  error={integrityError}
  hasRun={integrityHasRun}
  violations={integrityResults}
  timeMs={integrityTimeMs}
  {workerWasmMemoryStats}
  clingoTiming={clingoInvocationTiming}
  showClingoTiming={showClingoTimingDiagnostics}
  clingoStats={clingoInvocationStats}
  showClingoStats={showClingoSolverStatsDiagnostics}
  repairEnabled={repairSuggestionsConfigured}
  repairRequirementsAvailable={integrityRepairDataReadiness.available}
  repairRequirementReasons={integrityRepairDataReadiness.reasons}
  repairRunning={integrityRepairRunning}
  repairError={integrityRepairError}
  repairOutcomeMessage={integrityRepairOutcomeMessage}
  repairProposal={integrityRepairProposal}
  {nodeLabelById}
  {sourceIdByNodeId}
  {edgeProvenanceBySourceId}
  {edgeProvenanceReferencesBySourceId}
  on:run={runIntegrityAnalysis}
  on:repair={runIntegrityRepair}
  on:highlightRepairProposal={(event) => highlightIntegrityRepairProposal(event.detail as IntegrityRepairProposal)}
  on:close={() => closeAnalysisPanel("integrity")}
  on:highlight={(event) => highlightIntegrityViolation(event.detail as IntegrityViolation)}
/>

{#if motifTemplates.length > 0 || signedTriadConfig || contextualCliqueConfig}
<MotifAnalysisPanel
  on:export2D={handleResultExport2D}
  open={showMotifPanel}
  compactModal={compactAnalysisViewport}
  activeAnalysisKind={lastGraph2DAnalysisKind}
  running={solverRunning}
  analysisScope={analysisProjectionScope}
  completionLabel={graph2DPanelSummary.completionLabel ?? ""}
  error={motifError}
  hasRun={motifHasRun}
  templates={motifTemplates}
  bind:selectedTemplateIndex={selectedMotifTemplateIndex}
  bind:selectedGroup={selectedMotifGroup}
  {availableGroups}
  matches={motifMatches}
  scenarioComparisonAvailable={provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds" && provenanceScenarios.length > 0}
  provenanceScenarioCount={provenanceScenarios.length}
  scenarioComparisonRequirementReason={provenanceScenarioConfig?.worldAssumption !== "finite-exhaustive-worlds"
    ? "In the Data panel, indicate that the listed scenarios are all those to consider."
    : "Select an available motif and check the data requirements above."}
  scenarioComparison={motifScenarioComparison}
  scenarioComparisonError={motifScenarioComparisonError}
  scenarioComparisonProgress={motifScenarioComparisonProgress}
  scenarioComparisonTimeMs={motifScenarioComparisonTimeMs}
  nearMatches={motifNearMatches}
  nearMatchHasRun={motifNearMatchHasRun}
  nearMatchError={motifNearMatchError}
  nearMatchTimeMs={motifNearMatchTimeMs}
  counterfactualEnabled={motifCounterfactualsConfigured}
  counterfactuals={motifCounterfactuals}
  counterfactualHasRun={motifCounterfactualHasRun}
  counterfactualError={motifCounterfactualError}
  counterfactualTimeMs={motifCounterfactualTimeMs}
  counterfactualExcludedCandidateCount={motifCounterfactualExcludedCandidateCount}
  counterfactualCandidateCount={motifCounterfactualEdgeAdditions?.length ?? 0}
  {edgeProvenanceBySourceId}
  {edgeProvenanceReferencesBySourceId}
  signedTriadsEnabled={Boolean(signedTriadConfig)}
  signedTriadAttribute={signedTriadConfig?.attribute ?? ""}
  signedTriadPositiveValues={Array.isArray(signedTriadConfig?.positiveValues) ? signedTriadConfig.positiveValues : []}
  signedTriadNegativeValues={Array.isArray(signedTriadConfig?.negativeValues) ? signedTriadConfig.negativeValues : []}
  signedTriadEdgeTypes={Array.isArray(signedTriadConfig?.edgeTypes) ? signedTriadConfig.edgeTypes : []}
  signedTriadRequirementsAvailable={signedTriadPreparation.available}
  signedTriadRequirementReasons={signedTriadPreparation.reasons}
  bind:signedTriadGroup={selectedSignedTriadGroup}
  signedTriadResults={signedTriadResults}
  signedTriadHasRun={signedTriadHasRun}
  signedTriadError={signedTriadError}
  signedTriadTimeMs={signedTriadTimeMs}
  signedTriadFocusedKey={focusedSignedTriadKey}
  signedTriadScenarioComparisonAvailable={Boolean(signedTriadConfig) && provenanceScenarioConfig?.worldAssumption === "finite-exhaustive-worlds" && provenanceScenarios.length > 1}
  signedTriadScenarioComparisonRequirementReason={provenanceScenarioConfig?.worldAssumption !== "finite-exhaustive-worlds"
    ? "In the Data panel, indicate that the listed scenarios are all those to consider."
    : "The triad comparison requires at least two declared scenarios."}
  {signedTriadScenarioComparison}
  signedTriadScenarioComparisonError={signedTriadScenarioComparisonError}
  signedTriadScenarioComparisonProgress={signedTriadScenarioComparisonProgress}
  signedTriadScenarioComparisonTimeMs={signedTriadScenarioComparisonTimeMs}
  contextualCliqueConfig={contextualCliqueConfig}
  contextualCliqueAvailable={contextualCliqueAvailable}
  contextualCliqueRequirementReasons={contextualCliqueRequirementReasons}
  bind:contextualCliqueGroup
  bind:contextualCliqueEnumerateAllOptima
  contextualCliqueResults={contextualCliqueResults}
  contextualCliqueHasRun={contextualCliqueHasRun}
  contextualCliqueError={contextualCliqueError}
  contextualCliqueTimeMs={contextualCliqueTimeMs}
  {sourceIdByNodeId}
  {nodeLabelById}
  timeMs={motifTimeMs}
  {motifCount}
  motifCountHasRun={motifCountHasRun}
  motifCountError={motifCountError}
  motifCountTimeMs={motifCountTimeMs}
  motifCountMaxDurationMs={motifCountPartitionSettings.enabled ? motifCountPartitionSettings.settings.maxDurationMs : undefined}
  {motifCountProgress}
  {motifCountNotice}
  {workerWasmMemoryStats}
  clingoTiming={clingoInvocationTiming}
  showClingoTiming={showClingoTimingDiagnostics}
  clingoStats={clingoInvocationStats}
  showClingoStats={showClingoSolverStatsDiagnostics}
  requirementsAvailable={typedMotifDataReadiness.available}
  requirementReasons={typedMotifDataReadiness.reasons}
  temporalRequirementsAvailable={temporalMotifDataReadiness.available}
  temporalRequirementReasons={temporalMotifDataReadiness.reasons}
  graphNodesCount={data?.nodes?.length ?? 0}
  graphEdgesCount={data?.links?.length ?? 0}
  on:run={(event) => runTypedMotifAnalysis(event.detail)}
  on:compareScenarios={(event) => compareProvenanceScenarioMotifs(event.detail)}
  on:inspectScenarioMatch={(event) => inspectProvenanceMotifWitness(event.detail)}
  on:count={(event) => countTypedMotifMatches(event.detail)}
  on:cancelCount={cancelTypedMotifCount}
  on:diagnose={(event) => runTypedMotifNearMatch(event.detail)}
  on:counterfactual={(event) => runTypedMotifCompletionCounterfactual(event.detail)}
  on:clear={clearMotifAnalysis}
  on:close={() => closeAnalysisPanel("motif")}
  on:openData={() => {
    openDataPanel();
  }}
  on:highlight={(event) => highlightTypedMotif(event.detail as TypedMotifMatch)}
  on:highlightNearMatch={(event) => highlightTypedMotifNearMatch(event.detail as TypedMotifNearMatch)}
  on:highlightCounterfactual={(event) => highlightTypedMotifCounterfactual(event.detail as TypedMotifCounterfactual)}
  on:runSignedTriads={(event) => runSignedTriadAnalysis(event.detail)}
  on:compareSignedTriadScenarios={(event) => compareSignedTriadScenarios(event.detail)}
  on:inspectSignedTriadScenarioWitness={(event) => inspectSignedTriadScenarioWitness(event.detail)}
  on:clearSignedTriads={clearSignedTriadAnalysis}
  on:highlightSignedTriad={(event) => showSignedTriadInGraph(event.detail as SignedTriadResult)}
  on:focusSignedTriad={(event) => showSignedTriadInGraph(event.detail as SignedTriadResult, true)}
  on:clearSignedTriadFocus={clearSignedTriadGraphFocus}
  on:runContextualClique={(event) => runContextualClique(event.detail)}
  on:clearContextualClique={clearContextualCliqueResultAndFocus}
  on:highlightContextualClique={(event) => highlightContextualClique(event.detail as ContextualCliqueResult)}
/>
{/if}
{/if}
<Graph2DExportPanel
  open={showGraph2DExportPanel}
  nodes={data?.nodes ?? []}
  links={[...(data?.links ?? []), ...graph2DHypotheticalLinks]}
  highlightedNodeIds={[...cliqueNodes]}
  highlightedEdgeIds={[...highlightedEdgeIds]}
  nodeAnnotations={graph2DNodeAnnotations}
  edgeAnnotations={graph2DEdgeAnnotations}
  communityPartitions={!graph2DOverlayResultLabel && showStructuralPanel && structuralStats?.task === "communities" ? structuralCommunityPartitions.map((partition) => partition.communities) : []}
  componentPartition={!graph2DOverlayResultLabel && showStructuralPanel && ["components", "weakComponents", "strongComponents"].includes(structuralStats?.task ?? "") ? structuralResults : []}
  componentGroupLabel={structuralStats?.task === "strongComponents" ? "Strong component" : structuralStats?.task === "weakComponents" ? "Weak component" : "Component"}
  componentLegendTitle={structuralStats?.task === "strongComponents" ? "STRONG COMPONENTS" : structuralStats?.task === "weakComponents" ? "WEAK COMPONENTS" : "CONNECTED COMPONENTS"}
  componentPartitionLabel={structuralStats?.task === "strongComponents" ? "Partition into strong components" : structuralStats?.task === "weakComponents" ? "Partition into weak components" : "Partition into connected components"}
  highlightedCommunityPartitionIndex={graph2DCommunityPartitionIndex}
  coreNumbers={!graph2DOverlayResultLabel && showStructuralPanel && structuralStats?.task === "kCore" ? structuralKCoreNumbers : null}
  orderedNodeIds={!graph2DOverlayResultLabel && showStructuralPanel && (structuralStats?.task === "path" || structuralStats?.task === "typedPath") ? structuralResults[0] ?? [] : []}
  resultLabel={graph2DResultLabel}
  completionLabel={graph2DCompletionLabel}
  resultKind={graph2DPanelSummary.kind}
  {graphDirection}
  edgeColors={edgeTypeColors}
  nodeTypeStyles={GRAPH_CONFIG.nodeTypes}
  scopeLabel={graph2DScopeLabel}
  allowSampledProjectionPreview={graphData?.datasetMetadata?.id === "bitcoin-otc"}
  openInWitnessMode={graph2DOpenedFromResult}
  directDownloadRequest={graph2DDirectDownloadRequest}
  onClose={() => { showGraph2DExportPanel = false; graph2DOpenedFromResult = false; }}
/>
<DownloadAnnouncement />
</div>

<style>
  :global(body) {
    margin: 0;
    overflow: hidden;
    background: var(--body-bg);
    font-family: var(--body-font);
    color: var(--body-color);
  }

  .graph {
    width: 100vw;
    height: 100vh;
  }

  :global(.app-root .scene-container .scene-nav-info) {
    left: 0;
    right: 0;
    width: fit-content;
    max-width: calc(100vw - 24px);
    box-sizing: border-box;
    margin: 0 auto;
    padding: 5px 9px;
    transform: none;
    border: 1px solid rgba(203, 213, 225, 0.4);
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.94);
    color: #f8fafc;
    opacity: 1;
  }

  @media (min-width: 601px) {
    .app-root.timeline-enabled .graph {
      height: calc(100vh - var(--desktop-timeline-reserve, 0px));
    }

    .app-root.timeline-enabled .graph-visualization-note {
      bottom: calc(12px + var(--desktop-timeline-reserve, 0px));
    }
  }

  @media (max-width: 600px) {
    .app-root.timeline-enabled .graph {
      height: calc(100vh - var(--mobile-filter-timeline-reserve, 0px));
    }
  }

  .graph-visualization-note {
    position: fixed;
    right: 12px;
    bottom: 12px;
    z-index: 32;
    max-width: min(520px, calc(100vw - 24px));
    box-sizing: border-box;
    padding: 8px 11px;
    border: 1px solid rgba(148, 163, 184, 0.8);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.95);
    color: #0f172a;
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.16);
    font: 12px/1.4 Arial, Helvetica, sans-serif;
  }

  .graph-legend-heading {
    margin: 6px 0 0;
    color: #475569;
    font-size: 11px;
    font-weight: 700;
  }

  .graph-legend-section { margin-top: 2px; }

  .graph-edge-type-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    max-height: 96px;
    overflow-y: auto;
    margin: 6px 0 0;
    padding: 6px 0 0;
    border-top: 1px solid rgba(148, 163, 184, 0.45);
    list-style: none;
  }

  .graph-edge-type-legend li {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .graph-edge-type-swatch {
    flex: 0 0 10px;
    width: 10px;
    height: 10px;
    border: 1px solid rgba(15, 23, 42, 0.4);
    border-radius: 50%;
  }

  @media (max-width: 600px) {
    :global(.app-root .scene-container .scene-nav-info) {
      top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + var(--mobile-status-reserve, 48px) + 5px);
      bottom: auto;
      left: 8px;
      right: auto;
      max-width: min(240px, calc(100vw - 160px));
      transform: none;
      white-space: normal;
    }

    .graph-visualization-note {
      left: auto;
      right: 12px;
      bottom: calc(12px + max(var(--mobile-status-reserve, 48px), var(--mobile-filter-timeline-reserve, 0px)));
      width: min(220px, calc(58vw - 32px));
      max-width: none;
      max-height: min(42vh, 300px);
      overflow: auto;
      box-sizing: border-box;
      padding: 8px 9px;
      font-size: 11px;
    }

    .graph-legend-section {
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr);
      align-items: start;
      gap: 4px 8px;
      margin-top: 4px;
    }

    .graph-legend-heading {
      grid-column: 1;
      margin: 3px 0 0;
      font-size: 10px;
    }

    .graph-edge-type-legend {
      grid-column: 2;
      gap: 3px 7px;
      max-height: none;
      overflow: visible;
      margin: 0;
      padding: 0;
      border-top: 0;
      font-size: 10px;
    }

    :global(.graph-legend-section .result-list-pager) {
      grid-column: 1 / -1;
      gap: 4px;
      margin: 0;
      font-size: 10px;
    }
  }

  @media (max-width: 600px) and (max-height: 420px) {
    .app-root { --mobile-status-reserve: 0px; }
    .graph-status-bar { max-width: min(780px, calc(100vw - 166px)); }
    .graph-visualization-note {
      left: 8px;
      right: auto;
      top: calc(var(--toolbar-top, 10px) + var(--toolbar-height, 48px) + 52px);
      bottom: auto;
      width: min(154px, calc(100vw - 166px));
      max-height: min(70px, calc(100dvh - var(--toolbar-top, 10px) - var(--toolbar-height, 48px) - 52px - 128px));
      padding: 6px 7px;
      font-size: 10px;
    }
    :global(.app-root .scene-container .scene-nav-info) { display: none; }
    .graph-capabilities { display: none; }
  }

  @media (min-width: 601px) and (max-width: 1023px) {
    :global(.app-root .scene-container .scene-nav-info) {
      top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + var(--mobile-status-reserve, 48px) + 5px);
      bottom: auto;
      left: 8px;
      right: auto;
      max-width: min(240px, calc(100vw - 160px));
      transform: none;
      white-space: normal;
    }
  }

  /* The graph check is centred in the viewport and drawn above the toolbar, the legend and the
     other floating panels (z-index up to 80), but below modal dialogs (--modal-z), so that it is
     never covered; the backdrop only dims the scene. */
  .graph-check-backdrop {
    position: fixed;
    inset: 0;
    z-index: calc(var(--modal-z, 999) - 99);
    display: grid;
    place-items: center;
    box-sizing: border-box;
    padding: 24px 16px;
    background: rgba(2, 6, 23, 0.45);
  }

  .graph-data-diagnostics {
    width: min(640px, 100%);
    max-height: min(78vh, 680px);
    overflow: auto;
    box-sizing: border-box;
    padding: 16px 18px 14px;
    border: 1px solid #f59e0b;
    border-radius: 10px;
    background: #fffbeb;
    color: #78350f;
    box-shadow: 0 18px 48px rgba(15, 23, 42, 0.38);
    font: 13px/1.45 Arial, Helvetica, sans-serif;
  }

  .graph-data-diagnostics:focus {
    outline: none;
  }

  .graph-data-diagnostics.error {
    border-color: #f87171;
    background: #fef2f2;
    color: #7f1d1d;
  }

  .graph-check-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .graph-check-header strong {
    font-size: 15px;
  }

  .graph-check-count {
    font-size: 12px;
    font-weight: 700;
    opacity: 0.85;
  }

  .graph-check-intro {
    margin: 4px 0 0;
  }

  .graph-check-list {
    display: grid;
    gap: 8px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }

  .graph-check-list li {
    padding: 9px 11px;
    border: 1px solid rgba(217, 119, 6, 0.35);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.7);
  }

  .graph-check-list li.error {
    border-color: rgba(220, 38, 38, 0.35);
  }

  .graph-check-summary {
    margin: 0;
    font-weight: 700;
  }

  .graph-check-explanation {
    margin: 5px 0 0;
    color: #44403c;
    font-size: 12.5px;
  }

  .graph-check-explanation span {
    font-weight: 700;
  }

  .graph-check-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }

  .diagnostics-action {
    margin-top: 12px;
    min-height: 32px;
    padding: 6px 10px;
    border: 1px solid currentColor;
    border-radius: 7px;
    background: #fff;
    color: inherit;
    font: 650 12px/1 Arial, Helvetica, sans-serif;
    cursor: pointer;
  }

  .diagnostics-action:focus-visible {
    outline: 3px solid rgba(20, 126, 113, .35);
    outline-offset: 2px;
  }

  .graph-capabilities {
    position: fixed;
    left: 12px;
    bottom: 12px;
    z-index: 35;
    width: min(380px, calc(100vw - 24px));
    color: #0f172a;
    font: 12px/1.4 Arial, Helvetica, sans-serif;
  }

  .graph-capabilities summary {
    width: fit-content;
    max-width: 100%;
    padding: 8px 11px;
    border: 1px solid rgba(148, 163, 184, 0.8);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 4px 14px rgba(15, 23, 42, 0.16);
    cursor: pointer;
    font-weight: 650;
    list-style-position: inside;
  }

  .capability-content {
    max-height: min(60vh, 480px);
    overflow: auto;
    margin-top: 6px;
    padding: 10px 12px;
    border: 1px solid rgba(148, 163, 184, 0.8);
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.97);
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
  }

  .capability-content p {
    margin: 0 0 8px;
  }

  .analysis-readiness-list {
    display: grid;
    gap: 6px;
    margin: 8px 0;
    padding: 0;
    list-style: none;
  }

  .analysis-readiness-list > li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 3px 8px;
    padding: 7px 8px;
    border: 1px solid #f0d6a8;
    border-radius: 7px;
    background: #fffbeb;
    font-size: 11px;
  }

  .analysis-readiness-list > li.available {
    border-color: #b8dccb;
    background: #f0fdf4;
  }

  .analysis-readiness-list strong { color: #243244; }
  .analysis-readiness-list span { color: #8a4b13; font-weight: 700; }
  .analysis-readiness-list .available span { color: #166534; }
  .analysis-readiness-list small { grid-column: 1 / -1; color: #66543a; line-height: 1.4; }

  .capability-list,
  .task-readiness {
    margin: 0;
    padding-left: 18px;
  }

  .capability-list > li {
    margin: 6px 0;
  }

  .capability-list > li.available > span {
    color: #166534;
  }

  .capability-list small {
    display: block;
    color: #64748b;
  }

  .future-task-readiness {
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px solid #e2e8f0;
  }

  .toolbar {
    position: absolute;
    top: var(--toolbar-top);
    left: var(--toolbar-left);
    right: auto;
    width: max-content;
    max-width: calc(100vw - var(--toolbar-left) - 24px);
    display: flex;
    gap: var(--toolbar-gap);
    align-items: center;
    background: var(--toolbar-bg);
    padding: var(--toolbar-padding);
    border-radius: var(--toolbar-radius);
    z-index: var(--toolbar-z);
  }

  .toolbar:has(.toolbar-menu[open]) {
    z-index: 80;
  }

  .search-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }

  .search-wrap input {
    width: var(--search-width);
    max-width: var(--search-max-width);
  }

  .autocomplete {
    position: absolute;
    top: calc(100% + var(--autocomplete-offset-y));
    left: 0;
    width: var(--search-width);
    max-width: var(--search-max-width);
    background: var(--autocomplete-bg);
    border-radius: var(--autocomplete-radius);
    overflow: hidden;
    z-index: var(--autocomplete-z);
    box-shadow: var(--autocomplete-shadow);
  }

  .autocomplete-item {
    display: block;
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    border-radius: 0;
    color: inherit;
    font-family: inherit;
    padding: var(--autocomplete-item-padding);
    cursor: pointer;
    font-size: var(--autocomplete-font-size);
    line-height: 1.2;
    border-top: 1px solid rgba(148, 163, 184, 0.08);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .autocomplete-item:first-child {
    border-top: none;
  }

  .autocomplete-item:hover,
  .autocomplete-item:focus-visible,
  .autocomplete-item.active {
    background: var(--autocomplete-hover, rgba(56, 189, 248, 0.2));
  }

  .search-message {
    position: absolute;
    top: calc(100% + var(--autocomplete-offset-y));
    left: 0;
    width: var(--search-width);
    max-width: var(--search-max-width);
    box-sizing: border-box;
    padding: var(--autocomplete-item-padding);
    font-size: var(--autocomplete-font-size);
    background: var(--autocomplete-bg);
    border-radius: var(--autocomplete-radius);
    box-shadow: var(--autocomplete-shadow);
    z-index: var(--autocomplete-z);
  }

  .filter-card {
    position: absolute;
    top: var(--filter-top);
    left: var(--filter-left);
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: var(--filter-bg);
    padding: var(--filter-padding);
    border-radius: var(--filter-radius);
    z-index: var(--filter-z);
    font-size: var(--filter-font-size);
    max-width: var(--filter-max-width);
    max-height: var(--filter-max-height);
    overflow-y: auto;
  }

  .filter-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .filter-section-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .filter-reset {
    padding: 2px 6px;
    border: 1px solid rgba(148, 163, 184, 0.55);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.82);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .filter-reset:disabled { opacity: 0.55; cursor: not-allowed; }

  .filter-title {
    font-weight: 600;
    color: var(--filter-title-color, #7dd3fc);
  }

  .group-filter-search-label { cursor: text !important; }
  .group-filter-search {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 5px 7px;
    border: 1px solid rgba(148, 163, 184, 0.65);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.96);
    color: #0f172a;
    font: inherit;
  }

  .group-filter-list {
    display: grid;
    max-height: 15rem;
    overflow: auto;
    gap: 5px;
  }

  .group-filter-list > label { overflow-wrap: anywhere; }
  .type-filter-option > span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .type-filter-option > small { flex: 0 0 auto; color: var(--text-muted, #64748b); font-variant-numeric: tabular-nums; }
  .degree-filter-section > small { color: var(--text-muted, #64748b); font-size: 0.78em; line-height: 1.35; }

  .filter-card label {
    display: flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }

  .filter-card input[type="checkbox"] {
    accent-color: var(--filter-accent-color, #38bdf8);
  }

  .provenance-scenario-section select {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 5px 7px;
    border: 1px solid rgba(148, 163, 184, 0.65);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.96);
    color: #0f172a;
    font: inherit;
  }

  .provenance-scenario-section small {
    color: var(--text-muted, #536171);
    font-size: 0.78em;
    line-height: 1.35;
  }

  .provenance-scenario-section .clique-comparison-details {
    color: var(--text-muted, #536171);
    font-size: 0.78em;
    line-height: 1.35;
  }

  .clique-comparison-details summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .clique-comparison-details summary:focus-visible {
    border-radius: 2px;
    outline: 2px solid #0284c7;
    outline-offset: 2px;
  }

  .clique-comparison-details p {
    margin: 5px 0 0;
  }

  .provenance-analysis-run {
    width: 100%;
    min-height: 36px;
    padding: 8px 11px;
    border: 1px solid #1e645d;
    border-radius: 8px;
    background: #1e645d;
    color: #fff;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .provenance-analysis-run:hover:not(:disabled) {
    border-color: #174d47;
    background: #174d47;
  }

  .provenance-analysis-run:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .provenance-analysis-run.running:disabled { cursor: wait; }

  .confidence-filter-control {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .confidence-filter-control input[type="range"] {
    flex: 1;
    min-width: 0;
    accent-color: var(--filter-accent-color, #38bdf8);
  }

  .confidence-exact-threshold {
    flex: 0 0 auto;
    gap: 5px;
    color: var(--text-muted, #536171);
    font-size: 0.78em;
    white-space: nowrap;
  }

  .confidence-exact-threshold input[type="number"] {
    box-sizing: border-box;
    width: 9ch;
    min-width: 0;
    padding: 4px 5px;
    border: 1px solid rgba(148, 163, 184, 0.65);
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.92);
    color: #0f172a;
    font: inherit;
    font-variant-numeric: tabular-nums;
  }

  .confidence-filter small {
    color: var(--text-muted, #536171);
    font-size: 0.78em;
    line-height: 1.35;
  }

  @media (min-width: 901px) {
    .app-root.analysis-panel-open:not(.with-json-editor) .graph {
      width: max(0px, calc(100vw - 464px));
    }
  }

  .app-root.with-json-editor .graph {
    margin-left: 420px;
    width: calc(100vw - 420px);
  }

  .app-root.with-json-editor .toolbar {
    left: calc(var(--toolbar-left) + 420px);
  }

  .app-root.with-json-editor .filter-card {
    left: calc(var(--filter-left) + 420px);
  }

  @media (max-width: 900px) {
    .app-root.analysis-panel-open .graph {
      margin-left: 0;
      width: 100vw;
    }

    .app-root.with-json-editor .graph {
      margin-left: 0;
      width: 100vw;
    }

    .app-root.with-json-editor .toolbar {
      left: var(--toolbar-left);
      display: none;
    }

    .app-root.with-json-editor .filter-card {
      left: var(--filter-left);
    }
  }

  @media (max-width: 1280px) {
    .toolbar {
      right: auto;
      width: min(800px, calc(100vw - 20px));
      max-width: calc(100vw - 20px);
      box-sizing: border-box;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      align-items: stretch;
    }

    .toolbar > button {
      min-width: 0;
      white-space: normal;
    }

    .toolbar .search-wrap {
      grid-column: span 2;
      min-width: 0;
    }

    .toolbar .search-wrap input {
      width: 100%;
      max-width: none;
      box-sizing: border-box;
    }

    .filter-card {
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: min(
        var(--filter-max-height),
        calc(
          100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px -
          var(--mobile-status-reserve, 48px) - var(--mobile-filter-timeline-reserve, 0px)
        )
      );
    }
  }

  @media (min-width: 901px) and (max-width: 1280px) {
    .app-root.with-json-editor .toolbar {
      width: min(800px, calc(100vw - 440px));
      max-width: min(800px, calc(100vw - 440px));
    }
  }

  @media (max-width: 600px) {
    .toolbar {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .toolbar .search-wrap {
      grid-column: 1 / -1;
    }
  }

  .app-root {
    position: relative;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    background: var(--graph-background, #050816);
    font-family: var(--body-font, Arial, Helvetica, sans-serif);
    --toolbar-top: 12px;
    --toolbar-left: 12px;
  }

  .empty-graph-state {
    position: absolute;
    inset: 108px 18px 54px;
    z-index: 20;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .empty-graph-card {
    width: min(620px, 100%);
    box-sizing: border-box;
    padding: clamp(22px, 4vw, 38px);
    border: 1px solid #dbe4ec;
    border-radius: 18px;
    background: rgba(255, 255, 255, .97);
    box-shadow: 0 20px 60px rgba(15, 23, 42, .18);
    color: #172033;
    pointer-events: auto;
  }

  .empty-graph-eyebrow {
    margin: 0 0 10px;
    color: #54736e;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: .14em;
  }

  .empty-graph-card h1 {
    margin: 0;
    color: #172033;
    font-size: clamp(22px, 3vw, 31px);
    line-height: 1.15;
  }

  .empty-graph-card > p:not(.empty-graph-eyebrow) {
    max-width: 48ch;
    margin: 10px 0 0;
    color: #536273;
    font-size: 14px;
    line-height: 1.55;
  }

  .empty-graph-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 22px;
  }

  .empty-graph-actions button {
    min-height: 40px;
    padding: 9px 13px;
    border: 1px solid #cbd5e1;
    border-radius: 9px;
    background: #fff;
    color: #263548;
    font: 650 12px/1.2 Arial, Helvetica, sans-serif;
    cursor: pointer;
  }

  .empty-graph-actions .empty-graph-primary {
    border-color: #1d6a61;
    background: #1d6a61;
    color: #fff;
  }

  .empty-graph-actions .empty-graph-primary:hover { background: #185b53; }
  .empty-graph-actions .empty-graph-example { background: #f4f8f7; }
  .empty-graph-actions button:focus-visible { outline: 3px solid #0284c7; outline-offset: 3px; }

  .empty-graph-card > small {
    display: block;
    margin-top: 18px;
    color: #66758a;
    font-size: 11px;
    line-height: 1.5;
  }

  .toolbar {
    right: auto;
    width: max-content;
    max-width: calc(100vw - var(--toolbar-left) - 24px);
    min-height: 48px;
    box-sizing: border-box;
    flex-wrap: nowrap;
    gap: 7px;
    padding: 7px;
    border: 1px solid rgba(203, 213, 225, .88);
    border-radius: 12px;
    background: rgba(255, 255, 255, .94);
    box-shadow: 0 7px 24px rgba(15, 23, 42, .12);
    backdrop-filter: blur(14px);
  }

  .toolbar button,
  .toolbar summary {
    color: #253449;
    font: 600 12px/1.1 Arial, Helvetica, sans-serif;
  }

  .toolbar .toolbar-button,
  .toolbar-menu > summary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 36px;
    box-sizing: border-box;
    padding: 8px 11px;
    border: 1px solid #d8e0e9;
    border-radius: 9px;
    background: #fff;
    cursor: pointer;
    white-space: nowrap;
    list-style: none;
    transition: border-color .15s ease, background .15s ease, box-shadow .15s ease;
  }

  .toolbar-menu > summary::-webkit-details-marker { display: none; }
  .toolbar .toolbar-button:hover,
  .toolbar-menu > summary:hover { border-color: #9db9b4; background: #f7fbfa; }
  .toolbar .toolbar-button.active,
  .toolbar-menu[open] > summary { border-color: #8db8b0; background: #edf7f5; color: #155d55; }
  .toolbar .toolbar-button:focus-visible,
  .toolbar-menu > summary:focus-visible,
  .toolbar-menu button:focus-visible,
  .toolbar .search-wrap input:focus-visible { outline: 3px solid rgba(20, 126, 113, .25); outline-offset: 2px; }
  .menu-chevron { display: inline-block; width: 7px; height: 7px; margin: 0 1px 3px 2px; transform: rotate(45deg); border-right: 1.6px solid #718096; border-bottom: 1.6px solid #718096; transition: transform .14s ease, margin .14s ease; }
  .toolbar-menu[open] > summary .menu-chevron { margin-bottom: -1px; transform: rotate(225deg); }
  .active-count { display: inline-grid; min-width: 17px; height: 17px; place-items: center; padding: 0 3px; border-radius: 999px; background: #d6ebe7; color: #175c55; font-size: 10px; }

  .toolbar-menu { position: relative; }
  .mobile-toolbar-more { display: none; }
  .search-action-icon { display: none; width: 17px; height: 17px; }
  .mobile-project-name { display: block; margin: 4px 7px; overflow: hidden; color: #536174; font: 650 11px/1.4 Arial, Helvetica, sans-serif; text-overflow: ellipsis; white-space: nowrap; }
  .mobile-worker-status { display: block; margin: 4px 7px; }
  .toolbar-menu:not([open]) > .menu-content { display: none; }
  .toolbar-menu .menu-content {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    z-index: 70;
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 264px;
    max-height: min(72vh, 560px);
    overflow: auto;
    box-sizing: border-box;
    padding: 8px;
    border: 1px solid #dbe3ec;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 14px 38px rgba(15, 23, 42, .18);
  }

  .toolbar-menu .menu-group { display: flex; flex-direction: column; gap: 3px; padding: 5px 0 8px; border-bottom: 1px solid #edf1f5; }
  .toolbar-menu .menu-group:last-child { padding-bottom: 3px; border-bottom: 0; }
  .toolbar-menu .menu-group > span { padding: 4px 8px; color: #7b8796; font: 600 10px/1.3 Arial, Helvetica, sans-serif; letter-spacing: .01em; }
  .toolbar-menu .menu-requirement { margin: 0; padding: 6px 9px; color: #75542d; font: 10px/1.4 Arial, Helvetica, sans-serif; }
  .toolbar-menu .menu-readiness { margin: 0; padding: 4px 9px; color: #596779; font: 11px/1.4 Arial, Helvetica, sans-serif; }
  .toolbar-menu .menu-readiness.available { color: #176458; }
  .toolbar-menu .menu-readiness.blocked { color: #75542d; }
  .toolbar-menu .menu-blockers { margin: 2px 8px; padding: 5px 7px; border: 1px solid #e6ebf0; border-radius: 7px; background: #fafbfd; color: #526173; font: 11px/1.4 Arial, Helvetica, sans-serif; }
  .toolbar-menu .menu-blockers summary { cursor: pointer; color: #536174; font-weight: 650; }
  .toolbar-menu .menu-blockers ul { display: grid; gap: 6px; margin: 7px 0 2px; padding: 0 0 0 15px; }
  .toolbar-menu .menu-blockers li strong,
  .toolbar-menu .menu-blockers li span { display: block; }
  .toolbar-menu .menu-blockers li strong { color: #334155; }
  .toolbar-menu .menu-group > button.menu-data-action { padding: 6px 9px; color: #155d55; font-size: 10px; font-weight: 700; }
  .toolbar-menu .menu-content > button,
  .toolbar-menu .menu-group > button {
    display: block;
    width: 100%;
    padding: 9px 10px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #334155;
    cursor: pointer;
    font: 550 12px/1.25 Arial, Helvetica, sans-serif;
    text-align: left;
  }
  .toolbar-menu .menu-content > a {
    display: none;
    width: 100%;
    box-sizing: border-box;
    padding: 9px 10px;
    border-radius: 7px;
    color: #334155;
    font: 550 12px/1.25 Arial, Helvetica, sans-serif;
    text-decoration: none;
  }
  .toolbar-menu .menu-content > a:hover { background: #f1f6f5; color: #155d55; }
  .toolbar-menu .menu-content > a:focus-visible { outline: 3px solid rgba(20, 126, 113, .35); outline-offset: 2px; }
  .toolbar-menu .menu-content button:hover:not(:disabled) { background: #f1f6f5; color: #155d55; }
  .toolbar-menu .menu-content button.active { background: #edf7f5; color: #155d55; }
  .toolbar-menu .menu-content button:disabled { color: #94a3b8; cursor: not-allowed; }
  .toolbar-menu .menu-group > button.menu-primary { background: #1d6a61; color: #fff; font-weight: 700; }
  .toolbar-menu .menu-group > button.menu-primary:hover:not(:disabled) { background: #185b53; color: #fff; }
  .toolbar-menu .menu-group > button.menu-primary:disabled { background: #dbe5e3; color: #72827f; }
  .toolbar-menu .view-menu { width: 220px; }
  .graph-node-directory { margin: 2px 0; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; }
  .graph-node-directory > summary { padding: 8px 9px; border-radius: 7px; color: #334155; cursor: pointer; font-size: 11px; list-style-position: inside; }
  .graph-node-directory[open] > summary { border-bottom: 1px solid #e2e8f0; border-radius: 7px 7px 0 0; background: #f8fafc; }
  .node-directory-menu > .node-directory-content { right: 0; left: auto; width: min(340px, calc(100vw - 24px)); }
  .node-directory-content :global(.node-directory) { width: 100%; max-height: 60vh; }
  .toolbar-example-link { display: flex; flex-direction: column; gap: 3px; padding: 8px 9px; border-radius: 7px; color: #334155; text-decoration: none; }
  .toolbar-example-link:hover { background: #f1f6f5; color: #155d55; }
  .toolbar-example-link:focus-visible { outline: 3px solid rgba(20, 126, 113, .35); outline-offset: 2px; }
  .toolbar-example-link strong { font-size: 11px; font-weight: 700; }
  .toolbar-example-link small { color: #64748b; font-size: 10px; line-height: 1.35; }
  .examples-toolbar-menu .menu-content > .toolbar-example-link { display: flex; }
  .toolbar-example-submenu { padding: 3px 0; border-bottom: 1px solid #edf1f5; }
  .toolbar-example-submenu > summary { padding: 8px 9px; border-radius: 7px; color: #334155; cursor: pointer; font-size: 11px; font-weight: 650; }
  .toolbar-example-list { display: flex; flex-direction: column; gap: 2px; padding: 3px 0 4px 6px; }
  .toolbar-example-list .toolbar-example-link { padding: 7px 8px; }
  .toolbar-menu .zoom-menu-row { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px; color: #64748b; font-size: 11px; }
  .toolbar-menu .zoom-menu-row button { display: grid; width: 32px; height: 30px; place-items: center; border: 1px solid #d8e0e9; border-radius: 7px; background: #fff; font-size: 17px; cursor: pointer; }
  .toolbar .search-wrap { flex: 1 1 190px; min-width: 150px; max-width: 290px; }
  .toolbar .search-wrap input { width: 100%; max-width: none; min-height: 36px; box-sizing: border-box; padding: 8px 11px; border: 1px solid #d8e0e9; border-radius: 9px; background: #fff; color: #172033; font: 12px/1.2 Arial, Helvetica, sans-serif; }
  .toolbar .search-action { min-width: 56px; }
  .toolbar .export-action { border-color: #b8cbc7; background: #f8fbfa; color: #245d55; }
  .toolbar .export-action:hover { border-color: #82aaa2; background: #edf7f5; color: #155d55; }
  .toolbar .export-action.result-ready { border-color: #1d6a61; background: #1d6a61; color: #fff; box-shadow: 0 0 0 2px rgba(29, 106, 97, .12); }
  .toolbar .export-action.result-ready:hover { border-color: #185b53; background: #185b53; color: #fff; }
  .toolbar .project-name-control { display: flex; max-width: 190px; min-height: 36px; box-sizing: border-box; align-items: center; padding: 7px 10px; border: 1px solid #dce5e2; border-radius: 9px; background: #f2f6f5; color: #52656a; font: 650 11px/1.2 Arial, Helvetica, sans-serif; }
  .project-name-caption { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .solver-worker-status { padding: 4px 7px; border-radius: 6px; background: #fff3ed; color: #9a3412; font-size: 10px; }
  .visually-hidden-analysis-status,
  .visually-hidden-search-hint { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

  .graph-status-bar {
    position: absolute;
    top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + 7px);
    left: 16px;
    z-index: 28;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px 13px;
    max-width: min(780px, calc(100vw - 32px));
    box-sizing: border-box;
    padding: 6px 10px;
    border: 1px solid rgba(203, 213, 225, .84);
    border-radius: 8px;
    background: rgba(255, 255, 255, .88);
    color: #334155;
    box-shadow: 0 3px 12px rgba(15, 23, 42, .07);
    font: 10px/1.3 Arial, Helvetica, sans-serif;
    pointer-events: none;
  }
  .graph-status-bar strong { color: #26384c; font-weight: 750; }
  .graph-status-bar .projection-state { padding-left: 9px; border-left: 1px solid #d7dfe8; }
  .graph-status-bar .timeline-collapsed-state { padding-left: 9px; border-left: 1px solid #d7dfe8; color: #586b79; }
  .node-type-summary { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 4px; }
  .node-type-chip { display: inline-flex; max-width: 140px; align-items: center; gap: 4px; padding: 2px 5px; border: 1px solid #e1e7ed; border-radius: 999px; background: rgba(248, 250, 252, .92); }
  .node-type-chip > i { flex: 0 0 6px; width: 6px; height: 6px; border-radius: 50%; }
  .node-type-chip > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .node-type-chip > strong { font-size: 9px; }
  .node-type-overflow { color: #64748b; white-space: nowrap; }
  .status-dot { display: inline-block; width: 6px; height: 6px; margin: 0 5px 1px 0; border-radius: 50%; background: #cf8731; }
  .witness-state { color: #85510b; }
  .filter-card { top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + 39px); left: 12px; border: 1px solid rgba(203, 213, 225, .9); border-radius: 12px; background: rgba(255, 255, 255, .96); color: #263449; box-shadow: 0 12px 34px rgba(15, 23, 42, .14); backdrop-filter: blur(10px); }

  .toolbar .workspace-toolbar-action { color: #155d55; text-decoration: none; }
  .toolbar .workspace-toolbar-action:hover { color: #155d55; text-decoration: none; }

  .app-root.with-json-editor .toolbar {
    left: calc(var(--toolbar-left) + 432px);
    right: auto;
    width: max-content;
    max-width: calc(100vw - var(--toolbar-left) - 456px);
  }
  .app-root.with-json-editor .graph-status-bar { left: 438px; }

  @media (max-width: 1280px) {
    .toolbar {
      right: auto;
      width: max-content;
      max-width: calc(100vw - var(--toolbar-left) - 20px);
      display: flex;
      grid-template-columns: none;
      align-items: center;
      flex-wrap: nowrap;
    }
    .app-root.with-json-editor .toolbar {
      right: auto;
      width: max-content;
      max-width: calc(100vw - var(--toolbar-left) - 456px);
      flex-wrap: wrap;
    }
    .toolbar > button { min-width: 0; white-space: nowrap; }
    .toolbar .project-name-control { max-width: 132px; }
    .toolbar .toolbar-button,
    .toolbar-menu > summary { gap: 5px; padding-right: 8px; padding-left: 8px; }
    .toolbar .search-wrap { flex: 1 1 132px; min-width: 88px; max-width: 220px; grid-column: auto; }
    .toolbar .search-wrap input { width: 100%; max-width: none; }
    .toolbar .search-action { min-width: 36px; width: 36px; padding-right: 8px; padding-left: 8px; }
  }

  @media (min-width: 901px) and (max-width: 1100px) {
    .toolbar .search-action-label { display: none; }
    .toolbar .search-action-icon { display: block; }
    .toolbar .search-action { min-width: 36px; width: 36px; padding-right: 8px; padding-left: 8px; }
  }

  @media (max-width: 900px) {
    .toolbar { right: 8px; left: 8px; gap: 6px; padding: 6px; }
    .toolbar .search-wrap { flex: 1 1 100%; max-width: none; order: 20; }
    .toolbar .search-action { order: 21; }
    .graph-status-bar { left: 8px; max-width: min(780px, calc(100vw - 150px)); gap: 5px 9px; }
    .filter-card { top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + 39px); left: 8px; max-width: min(360px, calc(100vw - 16px)); max-height: min(55vh, calc(100dvh - var(--toolbar-height, 48px) - 95px)); }
    .app-root.with-json-editor .toolbar { display: none; }
    .app-root.with-json-editor .graph-status-bar { display: none; }
  }

  @media (max-width: 900px) {
    .toolbar {
      right: 8px;
      left: 8px;
      width: auto;
      max-width: none;
      display: flex;
      flex-wrap: nowrap;
      gap: 4px;
      padding: 5px;
    }
    .toolbar > .desktop-toolbar-control { display: none; }
    .toolbar > details.toolbar-menu:not(.mobile-toolbar-more) { flex: 0 0 auto; order: 1; }
    .toolbar > .search-wrap { flex: 1 1 auto; order: 2; width: auto; min-width: 0; max-width: none; }
    .toolbar > .search-wrap input { min-width: 0; min-height: 34px; padding: 7px 8px; font-size: 11px; }
    .toolbar > .search-action { flex: 0 0 34px; order: 3; width: 34px; min-width: 34px; min-height: 34px; padding: 6px; }
    .search-action-label { display: none; }
    .search-action-icon { display: block; }
    .toolbar > .mobile-toolbar-more { display: block; flex: 0 0 auto; order: 4; }
    .toolbar .toolbar-button,
    .toolbar-menu > summary { min-height: 34px; padding: 6px 8px; font-size: 11px; }
    .toolbar > .toolbar-menu:not(.mobile-toolbar-more) > .menu-content,
    .toolbar > .mobile-toolbar-more > .menu-content {
      position: fixed;
      top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + 44px);
      right: 12px;
      left: auto;
      max-height: min(72dvh, calc(100dvh - var(--toolbar-top) - var(--toolbar-height, 48px) - 62px));
    }
    .toolbar .mobile-toolbar-more > .menu-content { width: min(264px, calc(100vw - 24px)); }
    .toolbar .mobile-toolbar-more .workspace-route-action { display: block; }
    .toolbar .mobile-view-menu { width: 100%; }
    .toolbar .mobile-view-menu > summary { min-height: 36px; padding: 9px 10px; }
    .toolbar .mobile-view-menu[open] > .menu-content {
      position: static;
      width: auto;
      max-height: none;
      overflow: visible;
      padding: 4px 0 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
    }
    .toolbar .mobile-view-menu .view-menu { width: auto; }
    .toolbar .mobile-toolbar-more > .menu-content > .export-action {
      display: block;
      width: 100%;
      margin-top: 4px;
      padding: 9px 10px;
      border: 1px solid #b8cbc7;
      border-radius: 7px;
      background: #f8fbfa;
      color: #245d55;
      cursor: pointer;
      font: 650 12px/1.25 Arial, Helvetica, sans-serif;
      text-align: left;
    }
    .toolbar .mobile-toolbar-more > .menu-content > .export-action.result-ready { border-color: #1d6a61; background: #1d6a61; color: #fff; }
    .toolbar .mobile-toolbar-more > .menu-content > .export-action:hover { background: #edf7f5; }
    .toolbar .mobile-toolbar-more > .menu-content > .export-action.result-ready:hover { background: #185b53; }
    .toolbar .mobile-toolbar-more > .menu-content > .export-action:focus-visible { outline: 3px solid rgba(20, 126, 113, .35); outline-offset: 2px; }
  }

  @media (max-width: 520px) {
    .empty-graph-state { inset: calc(var(--toolbar-top) + 54px) 10px 28px; }
    .empty-graph-actions { display: grid; grid-template-columns: 1fr; margin-top: 17px; }
    .empty-graph-actions button { width: 100%; }
    .toolbar { gap: 4px; }
    .toolbar-menu:not(.mobile-toolbar-more) > summary { padding-right: 7px; padding-left: 7px; }
    .toolbar .menu-content { width: min(264px, calc(100vw - 24px)); }
    .graph-status-bar { top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + 5px); padding: 5px 8px; }
  }

  .app-root :global(.solver-panel),
  .app-root :global(.structural-panel),
  .app-root :global(.integrity-panel),
  .app-root :global(.motif-panel),
  .app-root :global(.scenario-comparison-panel) {
    top: calc(var(--toolbar-top) + var(--toolbar-height, 48px) + 42px);
    right: 12px;
    width: min(480px, calc(100vw - 24px));
    max-height: calc(100dvh - var(--toolbar-height, 48px) - 78px - var(--desktop-timeline-reserve, 0px));
    box-sizing: border-box;
    overflow: auto;
    overscroll-behavior: contain;
    border: 1px solid #d7e0e9;
    border-radius: 14px;
    background: rgba(255, 255, 255, .98);
    box-shadow: 0 18px 52px rgba(15, 23, 42, .19);
    color: #172033;
  }

  .app-root :global(.analysis-panel-expanded) {
    width: min(720px, calc(100vw - 24px));
  }

  @media (max-width: 900px) {
    .app-root {
      --mobile-analysis-panel-timeline-reserve: min(
        var(--mobile-filter-timeline-reserve, 0px),
        max(0px, calc(100dvh - var(--toolbar-height, 48px) - 244px))
      );
    }

    .app-root.projection-controls-open :global(.solver-panel),
    .app-root.projection-controls-open :global(.structural-panel),
    .app-root.projection-controls-open :global(.integrity-panel),
    .app-root.projection-controls-open :global(.motif-panel),
    .app-root.projection-controls-open :global(.scenario-comparison-panel) {
      display: none !important;
    }

    .app-root :global(.solver-panel),
    .app-root :global(.structural-panel),
    .app-root :global(.integrity-panel),
    .app-root :global(.motif-panel),
    .app-root :global(.scenario-comparison-panel) {
      top: auto;
      right: 8px;
      bottom: calc(12px + var(--mobile-analysis-panel-timeline-reserve, var(--mobile-filter-timeline-reserve, 0px)));
      left: 8px;
      width: auto;
      max-height: calc(100dvh - var(--toolbar-height, 48px) - 88px - var(--mobile-analysis-panel-timeline-reserve, var(--mobile-filter-timeline-reserve, 0px)));
      border-radius: 14px 14px 8px 8px;
    }
  }
</style>
