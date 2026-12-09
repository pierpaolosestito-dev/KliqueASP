# KliqueASP — Analisi di ricerca della componente ASP sui Knowledge Graph

> Documento di lavoro per la stesura del paper (estensione del contributo CILC'26 verso una rivista, es. JLC).
> Basato sulla lettura del codice in `src/lib/kliqueasp/` (snapshot del 2026-12-07, branch `main`, working tree con modifiche non committate).
> **Nessun test è stato eseguito** per redigere questo documento: le affermazioni sul comportamento derivano dalla lettura degli encoding e del codice TypeScript che li genera, verifica e interpreta. I numeri sperimentali citati provengono da `README.md` e `IDEA1.MD` e vanno ri-misurati prima di entrare nel paper.

---

## Indice

0. [Tesi in breve](#0-tesi-in-breve)
1. [Architettura: il KG come EDB di un programma ASP generato](#1-architettura-il-kg-come-edb-di-un-programma-asp-generato)
2. [Lo strato dei fatti: firma, scelte di rappresentazione, assunzioni](#2-lo-strato-dei-fatti)
3. [Catalogo dei task ASP (vista d'insieme)](#3-catalogo-dei-task-asp)
4. [Analisi per famiglia di problemi](#4-analisi-per-famiglia-di-problemi)
5. [Spiegazioni, why-not e certificati](#5-spiegazioni-why-not-e-certificati)
6. [Controfattuali: dal single-shot al loop a due livelli](#6-controfattuali)
7. [Ragionamento multi-mondo e su ottimi multipli (brave/cautious)](#7-ragionamento-multi-mondo-e-su-ottimi-multipli)
8. [Pattern metodologici trasversali (candidati a contributo)](#8-pattern-metodologici-trasversali)
9. [Mappa di complessità: dove ASP è necessario e dove è "solo" dichiarativo](#9-mappa-di-complessità)
10. [Limiti, criticità e minacce alla validità](#10-limiti-criticità-e-minacce-alla-validità)
11. [Agenda: cosa si può ancora fare con ASP su questo sistema](#11-agenda-di-ricerca)
12. [Proposta di struttura del paper e claim sostenibili](#12-proposta-per-il-paper)
13. [Appendice: vocabolario dei predicati e mappa dei file](#13-appendice)

---

## 0. Tesi in breve

KliqueASP non è "un risolutore di clique in ASP". Leggendo il codice, è un **compilatore data-driven da Knowledge Graph eterogenei (property graph JSON con mapping dichiarativo) a programmi ASP**, con:

1. uno **strato estensionale** (EDB) uniforme e tipato, generato da mapping JSONPath e controllato da un sistema di *capability* che fa da type-checker tra query e dati;
2. una **libreria di ~25 contratti di task** (`graphTaskContracts.ts`), ciascuno con semantica dichiarata, predicati di input, atomi del witness, modalità di enumerazione e versione dell'encoding;
3. un **linguaggio di template** (motivi tipati/temporali, vincoli d'integrità, vincoli di comunità, insiemi di modifiche ipotetiche) compilato in ASP: l'utente scrive JSON, il sistema genera regole;
4. una disciplina sistematica di **spiegazione** (witness positivi, certificati di why-not, near-match lessicografici) e di **controfattuali** (modifiche minime a costo su uno spazio di azioni dichiarato), inclusi problemi oltre NP risolti con un **loop selettore-ASP/oracolo-ASP**;
5. **ragionamento brave/cautious** su ottimi multipli e su mondi possibili finiti (scenari di provenienza), con assunzioni di mondo esplicite;
6. una politica **fail-closed**: nessun risultato è mostrato come ottimo/completo senza `OPTIMUM FOUND` e `Models.More = "no"`, e ogni answer set è **ri-verificato da un controllore indipendente** in TypeScript (calcolo certificante).

Tutto gira **nel browser** (clingo compilato in WASM, in un Web Worker), e questo vincolo (input ≤ 1 MB, interi a 32 bit, memoria lineare WASM) ha plasmato gli encoding in modi che sono essi stessi materiale da paper (compattazione dei fatti, compressione per rango del tempo, aritmetica esatta riscalata, partizionamento dei conteggi, fattorizzazione per componenti).

Il contributo scientifico difendibile, a mio giudizio, è la combinazione di (i) una **semantica dichiarata per query su KG tipati e temporali** con assunzioni di mondo esplicite, (ii) **encoding ASP modulari con argomenti di correttezza**, (iii) **un'architettura di spiegazione/controfattuale certificata**. Non un nuovo algoritmo per clique o modularità — il README stesso lo dice correttamente.

---

## 1. Architettura: il KG come EDB di un programma ASP generato

```
JSON grezzo ──(graphMapping JSONPath, schema v2)──▶ grafo normalizzato + capability + diagnostiche
      │                                                          │
      │                                   (proiezione estensionale: tipi, gruppi, grado,
      │                                    finestra temporale, soglia di confidenza,
      │                                    scenario di provenienza)
      ▼                                                          ▼
 config JSON (graphAnalysis, graphIntegrity) ──▶ builder del task ──▶ programma ASP (IDB + guess/check/opt)
                                                                 │
                                       fatti EDB (buildAspFactsFromGraph, opz. compact)
                                                                 ▼
                                   clingo-WASM (Web Worker, opzioni per task, timeout)
                                                                 ▼
                       parser + verificatore indipendente (fail-closed) ──▶ 3D / 2D / CSV
```

Punti chiave (file):

| Fase | File | Nota per il paper |
|---|---|---|
| Mapping dati → modello | `graph/graphModel.ts` (`normalizeGraphData`, `graphPathValues`) | sottoinsieme JSONPath; solo i campi dichiarati entrano in ASP (schema v2) |
| Capability / contratti | `graph/graphModel.ts` (`makeCapabilities`), `graph/graphTaskContracts.ts` | un task è eseguibile solo se i dati soddisfano i requisiti (es. `edgeIntervals` completi e nello stesso dominio temporale) |
| Proiezione | `temporalProjection.ts`, `confidenceProjection.ts`, `provenance.ts`, `visibleNodeProjection.ts` | la proiezione è **estensionale**: avviene *prima* della generazione dei fatti |
| Fatti ASP | `graphModel.ts` (`buildAspFactsFromGraph`, `compactAspFacts`, `createAspTemporalEncoding`) | reificazione degli archi, rank temporale, decimali esatti |
| Programmi | `structuralTasks.ts`, `motifTask.ts`, `integrityTask.ts`, `signedTriadTask.ts`, `contextualCliqueTask.ts`, `communityConstraintDiagnosis.ts`, … | stringhe generate, parametrizzate dal template |
| Solver | `clingoWorkerClient.ts`, `static/clingo/*` | limite `MAX_CLINGO_WASM_PROGRAM_BYTES = 1_000_000` |
| Verifica | `parse*` in ogni modulo | ricostruzione indipendente (es. missing ties del k-plex, peeling del k-core, costi dei controfattuali) |

**Osservazione di metodo.** Il ciclo "Explore → Filter → Project → Reason → Highlight → Inspect" del README corrisponde formalmente a: l'utente sceglie una *vista* σ(G) del KG (selezione relazionale), il sistema calcola AS(Π_task ∪ facts(σ(G))), e mappa gli atomi del witness su elementi di G. Questa separazione EDB/IDB è pulita e va enfatizzata: **lo stesso programma Π_task è riusato su qualunque dataset che soddisfi il contratto**.

---

## 2. Lo strato dei fatti

### 2.1 Firma dell'EDB (schema v2)

Da `buildAspFactsFromGraph` (`graphModel.ts:1213`):

| Predicato | Significato | Note |
|---|---|---|
| `node(I)` | nodo con indice intero denso | indici 1..n nell'ordine del dataset normalizzato |
| `node_type(I,"T")`, `node_role(I,"R")`, `node_group(I,"G")`, `group(I,"G")` | tipizzazione/gruppi | `group/2` è il predicato legacy v1 usato per restringere il dominio candidato |
| `node_attribute(I,"A",V)` | attributo mappato | V è intero, `decimal(N,D)`, `true/false` o stringa escapata |
| `node_removal_cost(I,C)` | costo intero positivo | per separatori a costo |
| `edge(U,V)` | adiacenza (simmetrizzata se non orientato) | livello "grafo semplice" |
| `edge_record(E)`, `edge_source(E,U)`, `edge_target(E,V)`, `edge_direction(E,D)` | **archi reificati** | livello "multigrafo"; consente archi paralleli con metadati distinti |
| `edge_id(E,"…")`, `edge_type(E,"T")` | identità e tipo | |
| `edge_valid_from(E,T)`, `edge_valid_to(E,T)` | intervallo chiuso di validità | T è un **rango** (vedi 2.3) |
| `edge_valid_from_invalid(E)`, `edge_valid_from_raw(E,"…")`, `…_raw_exact` | valori temporali non parsabili | permettono di *diagnosticare* dati sporchi invece di scartarli |
| `edge_weight(E,W)`, `edge_confidence(E,C)`, `edge_removal_cost(E,C)` | quantità | pesi/confidenze come termini esatti |
| `edge_provenance(E,"S")` | fonte | opzionale nel grounding (`includeEdgeProvenance`) |
| `edge_attribute(E,"A",V)` | attributo di arco | |
| `asp_time_metric("unit",T,M)` | lookup rango→tempo metrico | emesso solo se richiesto da `maximumSpan` e rappresentabile esattamente |

La doppia rappresentazione `edge/2` (proiezione semplice) + `edge_record/1` (reificazione) è una scelta importante: i task puramente strutturali lavorano sul grafo semplice, quelli semantici/temporali sui record. I witness possono così riportare **quale record** sostiene una coppia (es. `clique_edge_support(U,V,E)`), cosa cruciale nei multigrafi temporali (SocioPatterns: 9.827 record di contatto su 92 partecipanti).

### 2.2 Il KG come struttura formale

Per il paper propongo di fissare:

> Un **KG tipato e temporale** è una tupla 𝒢 = (N, R, src, tgt, τ_N, τ_R, α_N, α_R, ι, w, c, π, κ) con N nodi, R record di arco, src,tgt: R→N, τ tipi parziali, α attributi parziali a valori scalari, ι: R ⇀ 𝕀 intervalli chiusi su un dominio totalmente ordinato, w pesi, c costi, π: R ⇀ 2^Src provenienze, κ confidenze.

e definire facts(𝒢) come la sua traduzione canonica. Il fatto che i campi siano **parziali** e che l'assenza produca *non-fatti* (non valori nulli) è ciò che rende sensata la negazione per fallimento nei vincoli di integrità (§4.6).

### 2.3 Scelte di rappresentazione numerica e temporale (non banali)

- **Tempo come rango (order embedding).** `createAspTemporalEncoding` mappa tutti i valori temporali (date ISO o interi) su ranghi densi 1..k preservando l'ordine; se gli interi stanno già in 32 bit usa l'identità. Ne segue che ASP vede il tempo **solo come ordine** (confronti `<`, `<=`), che è esattamente ciò che serve per `coValid` e `orderedByStart`. Le *distanze* temporali (δ-window dei motivi) sono rese disponibili separatamente con `asp_time_metric/3` **solo se esattamente rappresentabili** nell'unità richiesta (`metricAvailable`): altrimenti il task è rifiutato. È un bell'esempio di "semantica onesta": niente arrotondamenti silenziosi.
- **Decimali esatti.** `aspNumericTerm` riduce ogni decimale finito a frazione irriducibile e lo serializza come intero o come termine `decimal(N,D)`. Attenzione: in ASP `decimal(N,D)` è un termine funzionale, quindi **ha semantica di uguaglianza, non di ordine numerico** (l'ordine sui termini composti è strutturale). Tutti gli usi attuali dei valori decimali sono test di uguaglianza (domini di attributi, attributi dei motivi), quindi corretti; dove serve aritmetica (pesi di modularità) i valori sono **riscalati a interi** in TypeScript (`scaleNonNegativeDecimalWeights`). Va scritto esplicitamente nel paper.
- **Stringhe.** `escapeAspString` è reversibile (marcatori `~xHHHH` per caratteri di controllo): l'identità dei valori dei dati sopravvive al round-trip ASP. Dettaglio ingegneristico ma rilevante per la riproducibilità.
- **Compattazione.** Con `compact: true` i fatti sono raggruppati in pool (`p(t1;t2;…)`, lotti da 256) e le relazioni ridondanti (`edge/2`, `edge_record/1`, `edge_source/2`, `edge_target/2`, `edge_direction/2`, tipo comune) sono **derivate da regole** a partire da un unico `klique_edge_endpoints/3`. Si scambia byte di input con lavoro del grounder: necessario per stare sotto il limite di 1 MB del canale WASM (il README riporta che l'intero InVS 2013 rientra).

### 2.4 Assunzioni di mondo esplicite

Il codice distingue con cura:

- **Open world di default per i pattern**: un motivo richiede la *presenza* di archi; l'assenza non è usata salvo dichiarazione.
- **Closed world locale e dichiarato**: `absentEdges` e `inducedEdgeTypes` nei motivi sono ammessi *solo* con `closedWorld: true` e *mai* nei template temporali ("absence requires explicit temporal semantics", `motifTask.ts:310-334`). È esattamente la distinzione OWA/CWA delle basi di conoscenza, resa locale per relazione (alla maniera dell'*autoepistemic/local closed world* di Etzioni et al.).
- **Integrità sotto CWA**: i vincoli (`missing_node_attribute`, cardinalità minima, …) usano negazione per fallimento: è la semantica di validazione di SHACL (validazione chiusa sui dati presenti).
- **Mondi finiti esaustivi**: negli scenari di provenienza, `worldAssumption: "finite-exhaustive-worlds"` deve essere dichiarato per poter parlare di cautious ("in tutti i mondi"); altrimenti gli scenari sono solo "proiezioni dichiarate" (`provenanceScenarioAnalysis.ts`, `ProvenanceScenarioWorldAssumption`).

Questo è un punto forte da mettere al centro: **ogni negazione usata ha un'assunzione di completezza dichiarata dall'utente**.

---

## 3. Catalogo dei task ASP

Contratti registrati in `graphTaskContracts.ts` (con sotto-query di supporto). Legenda pattern: **D** = programma deterministico/stratificato (risolto essenzialmente in grounding), **G&C** = guess & check, **OPT** = ottimizzazione (`#minimize/#maximize`), **ENUM** = enumerazione di answer set, **2L** = ciclo a due livelli orchestrato fuori dal solver.

| Famiglia | Task (contract id) | Pattern ASP | Modalità clingo | Witness principali |
|---|---|---|---|---|
| Gruppi coesi | `clique` (maximal / all / maximum) | G&C (+ maximality check) / OPT | default / `--opt-mode=enum` / `optN` | `in/1`, `clique_edge_support/2,3` |
| | `cliqueMaximumMembershipDiagnosis` | OPT con `:- not in(t).` | `opt` | gap rispetto all'ottimo globale |
| | `contextualClique` | G&C + OPT su proiezione per contesti calcolata in ASP | `opt`/`optN` | `contextual_pair_context/3` |
| | `kPlex` (massimo) | OPT **oppure** ricerca binaria su query di decisione | `opt`/`optN` | `missing_tie/2` |
| | `maximalKPlex` | G&C con certificato di massimalità | ENUM | `maximal_blocked_by_degree/2`, `maximal_blocked_by_member/3` |
| | `kCore` | OPT (+ peeling sincrono indicizzato nel tempo) | `opt` | `core_support/2`, `peeled_at/2`, `peel_support/3` |
| Connettività | `connectedComponents`, `weakComponents`, `strongComponents` | D (chiusura transitiva + `#min`) | — | `component/2` ecc. |
| Cammini | `path` (minimo per hop, con certificato) | D (BFS a strati) + choice sul DAG dei cammini minimi | — | `at/2`, `path_edge_support/2`, `path_shorter_reachable/2` |
| | `boundedPath` (no-route) | D | — | `path_no_route_reachable/2` |
| | `typedPath` (statico / `coValid` / `orderedByStart`) | G&C | — | `typed_path_node/2`, `typed_path_edge/2`, `typed_path_time/1` |
| | `typedPathTemporalNoRoute` | OPT lessicografica (profondità massima) | `opt` | `temporal_typed_path_depth/1` |
| Copertura/tagli | `dominatingSet` | G&C + OPT | `opt` + `--opt-strategy=usc` | `dominated_by/2` |
| | `minimumNodeSeparator`, `minimumCostNodeSeparator` | G&C + OPT (raggiungibilità sotto rimozione) | `opt`/`optN` | `removed/1`, `reachable/1` |
| | `minimumEdgeSeparator`, `minimumCostEdgeSeparator` | idem sui record | `opt`/`optN` | `removed_edge/1` |
| Pattern semantici | `typedMotif`, `temporalMotif` | G&C (subgraph isomorphism tipato) | ENUM | `motif_match/2`, `motif_edge_support/2`, `motif_ordered_support/3` |
| | `motifCount` | D: un solo `#count` valutato in grounding (+ partizioni) | — | `motif_count/1` |
| | `typedMotifNearMatch` (strutturale/temporale) | OPT lessicografica multi-livello | `opt` | `motif_role_unassigned/1`, `motif_edge_missing/1`, … |
| Partizioni | `communities` (modularità esatta, vincolata) | OPT su partizioni canoniche | `opt`/`optN` | `community/2`, `community_score/2` |
| | pair membership (always/sometimes/never) | 2–3 OPT (must-link / cannot-link) | `opt` | punteggi esatti |
| | constraint diagnosis | OPT su rilassamenti di vincoli | `opt` | `relax_constraint/1` |
| | topology counterfactual | 2L | `opt` ×(1+2 per candidato) | modifiche selezionate |
| Qualità dati | `graphIntegrity` | D (violazioni reificate) | ENUM completa | `violation/5` |
| | `minimumIntegrityRepair` | G&C + OPT pesata su azioni dichiarate | `opt` | `remove_edge/1`, `fill_*`, `replace_*` |
| Reti firmate | `signedTriads` | D | — | `signed_triad/7` |
| Controfattuali | completion k-plex / k-core / k-core membership / typed path / motif | G&C + OPT (min costo) | `opt`/`optN` (+ `--project`) | `cf_*_add_edge/1` |
| | why-not di completamento | D (certificati) | — | `cf_*_diag_*` |
| | `kPlexMaximumMembershipCounterfactual` | 2L | `opt` | |
| Multi-mondo | scenari di provenienza su clique, k-plex, k-core, componenti, dominating set, motivi, triadi | ENUM/OPT per mondo + aggregazione brave/cautious | | |

---

## 4. Analisi per famiglia di problemi

### 4.1 Clique: tre semantiche distinte, una sola base

`buildCliqueProgram` (`graphModel.ts:802`):

```prolog
{ in(V) : node(V) }.
:- in(U), in(V), U < V, not edge(U,V).
% maximal:
out(W) :- node(W), in(V), V != W, not edge(W,V).
:- node(W), not in(W), not out(W).
% maximum / all:
#maximize { 1,V : in(V) }.
```

- **Maximal**: ogni answer set è una clique *inclusion-maximal*; il vincolo `:- not in(W), not out(W)` è il classico "nessun nodo fuori è estendibile". L'enumerazione completa degli answer set coincide con l'insieme delle clique massimali (equivalente dichiarativo di Bron–Kerbosch). Nota: la massimalità è **relativa al dominio candidato** (`valid/1` quando si filtra per gruppo) — da dichiarare nella definizione formale.
- **All**: con `--opt-mode=enum` la direttiva di ottimizzazione è ignorata e si enumerano tutte le clique (anche non massimali). Il filtro `minimumCliqueSize` (default 3) è applicato **nel parser**, non in ASP (`parseWitnessCliqueResults`): spingerlo nel programma (`:- #count{V:in(V)} < m.`) ridurrebbe drasticamente l'enumerazione. Secondo la memoria di progetto, la modalità `all` è quella che riproduce le tabelle CSV del paper CILC: **il paper rivista deve chiarire quale delle tre semantiche producono i conteggi riportati** (192 vs 505 clique ecc.), come già annotato in `IDEA1.MD` WP0.
- **Maximum**: `optN` enumera tutti gli ottimi.
- **Gating**: il contratto richiede `undirectedAdjacency`; giusto, perché `U < V, not edge(U,V)` su un grafo orientato renderebbe la semantica dipendente dalla numerazione.

**Diagnosi di appartenenza** (`cliqueMembershipDiagnosis.ts`): aggiungere `:- not in(t).` e confrontare l'ottimo vincolato con l'ottimo globale. È la tecnica standard per decidere il **brave reasoning sugli answer set ottimi** con due chiamate di ottimizzazione (vedi §7).

### 4.2 Clique contestuale: proiezione one-mode calcolata in ASP

`contextualCliqueTask.ts:105`:

```prolog
contextual_incidence(F,C,E) :- contextual_eligible_focus(F), contextual_context_candidate(C), F != C,
    edge_record(E), edge_source(E,F), edge_target(E,C), edge_type(E,T), contextual_edge_type(T).
contextual_shared_pair(F1,F2) :- contextual_incidence(F1,C,_), contextual_incidence(F2,C,_), F1 < F2.
{ in(F) : contextual_eligible_focus(F) }.
:- in(F1), in(F2), F1 < F2, not contextual_shared_pair(F1,F2).
#maximize { 1,F : in(F) }.
```

È la clique massima nella **proiezione one-mode** del grafo bipartito focus–contesto, ma la proiezione è *derivata* in ASP e i testimoni (`contextual_pair_context/3`) restano tracciabili fino ai record. Questo implementa la semantica 1 di `IDEA1.MD` ("associazione pairwise"): coppie diverse possono avere contesti diversi. **La semantica 2 ("gruppo contemporaneo", contesto o tempo comune a tutti) non è implementata** e non c'è semantica temporale nella clique contestuale: è il gap più naturale per il paper (§11.3).

### 4.3 k-plex: ottimizzazione, decisione, massimalità

- **Massimo** (`buildMaximumKPlexProgram`): vincolo aggregato `:- in(V), #count{U : in(U), U != V, not edge(V,U)} >= s.` + `#maximize`. Il witness `missing_tie/2` esplicita i legami mancanti (spiegazione positiva della "rilassatezza").
- **Ricerca binaria** (`searchMaximumKPlexWithAsp`): invece di `#maximize`, query di decisione "esiste una s-plex di taglia ≥ m?" con
  - upper bound `min(|C|, degeneracy(C) + s)` (bound corretto: ogni membro di una s-plex di taglia q ha grado interno ≥ q − s, quindi q − s ≤ degenerazione);
  - **core pruning dentro il programma**: `candidate(V) :- degree(V,D), D >= m - s.` e `:- in(V), #count{U: in(U), edge(V,U)} < m - s.` (vincoli ridondanti che rinforzano la propagazione).
  Questa è una strategia LB/UB nota in MaxSAT/CP ma interessante da confrontare sperimentalmente con l'ottimizzazione nativa di clingo (`bb` vs `usc`): ottimo materiale per una sezione di valutazione.
- **Massimale** (`maximalKPlexCertificateRules`): enumerare k-plex *inclusion-maximal* è più sottile che per le clique, perché aggiungere X può violare il vincolo per un membro già saturo. L'encoding deriva `can_add(X)` quando X manca < s membri **e** nessun membro non adiacente a X ha già s − 1 non-vicini (`candidate_blocker_member`), e impone `:- can_add(X).` Il witness spiega *perché* ogni candidato non è aggiungibile (`maximal_blocked_by_degree/2` o `maximal_blocked_by_member/3`, con il bloccante canonico scelto via `#min`). È un **certificato di massimalità** locale verificabile in tempo polinomiale.
- **Ibrido greedy + verifica ASP**: `buildGreedyMaximalKPlexWitness` costruisce una k-plex massimale con euristiche deterministiche e la sottopone al programma-certificato (`buildMaximalKPlexCertificateProgram`, privo di choice). Pattern "*heuristic generate, declarative verify*" — da citare.

### 4.4 k-core: tre encoding e una osservazione di punto fisso

1. **Ottimizzazione** (`buildKCoreProgram`): scegliere `in/1` con grado interno ≥ k e massimizzare. Corretto perché l'unione di due insiemi con grado minimo ≥ k ha grado minimo ≥ k, quindi l'insieme massimo è unico ed è il k-core. Ma usa un solver di ottimizzazione per un problema lineare.
2. **Peeling sincrono indicizzato nel tempo**: `alive(V,T)`, `peeled_at(V,T+1)` con `#count` sugli alive al passo T; programma **localmente stratificato** su T, quindi deterministico. I vincoli `:- in(V), last(N), not alive(V,N).` / `:- alive(V,N), last(N), not in(V).` legano la soluzione ottima alla traccia di peeling: l'answer set *contiene la propria dimostrazione* (round di eliminazione + vicini sopravvissuti come supporto).
3. **Peeling a round batched** (`solveKCoreMembershipCompletionWhyNotByRounds`): orizzonti di 1..32 round per chiamata, con batching adattivo e verifica di ogni batch (unicità del witness, round contigui, supporti coerenti). Serve a scalare sotto i limiti WASM.

**Proposta (da verificare sperimentalmente).** Il complemento del k-core è il *minimo* punto fisso dell'operatore "rimuovi V se ha meno di k vicini non rimossi". Scritto con negazione dentro l'aggregato

```prolog
removed(V) :- node(V), #count { U : nb(V,U), not removed(U) } < k.
```

il programma ha in generale **più** answer set (ogni punto fisso è stabile: per k = 1 su un singolo arco sia ∅ sia {a,b} sono stabili), perché la negazione nel ridotto elimina il supporto positivo. Riformulandolo con un **aggregato monotono positivo**

```prolog
removed(V) :- deg(V,D), #count { U : nb(V,U), removed(U) } > D - k.
```

il programma è positivo con aggregati monotoni, ha **un unico answer set** (il minimo punto fisso, cioè il risultato del peeling) e grounding O(|E|) senza indice temporale né ottimizzazione. È un esempio didattico perfetto per un pubblico di logic programming (semantica degli aggregati ricorsivi, Faber–Pfeifer–Leone / Ferraris; minimo vs massimo punto fisso) e una probabile vittoria in prestazioni rispetto all'encoding con `#maximize`. Va confrontato con la versione temporizzata, che resta necessaria se si vuole il *round* di eliminazione come spiegazione.

**k-core orientato**: tre semantiche esplicite (`in`, `out`, `mutual`), obbligatorie per grafi orientati. Bene: evita l'ambiguità classica.

### 4.5 Connettività, cammini, tagli, copertura

- **Componenti** (connesse/deboli/forti): chiusura transitiva `reach/2` + rappresentante canonico `#min`. Corretto e deterministico, ma il **grounding è Θ(n·m)** nel caso peggiore (Θ(n²) atomi `reach`): è il primo candidato a collo di bottiglia sui grafi grandi. Per le SCC, la condizione `reach(U,V), reach(V,U)` è la definizione, non un algoritmo lineare. Nel paper va detto che questi task sono inclusi per **composizionalità** (gli stessi fatti e domini candidati degli altri task) e come base per gli scenari multi-mondo, non per efficienza.
- **Cammino minimo per hop** (`buildMinimumHopPathProgram`): BFS dichiarativa a strati (`path_reachable(V,D)` monotono in D, `path_shortest_distance` via `not path_reachable(V,D)` — stratificato), poi una choice `1{at(step,V) : shortest_path_arc(U,V), at(step-1,U)}1` vincolata al **DAG dei cammini minimi**: ogni answer set è un cammino minimo, l'enumerazione dà *tutti* i cammini minimi. Il **certificato di minimalità** opzionale ricalcola la raggiungibilità fino a L−1 e vieta il goal: l'answer set stesso attesta che non esiste un cammino più corto. Bound esplicito L ≤ 100.
- **No-route limitato**: programma deterministico che espone gli strati raggiungibili: certificato che la distanza > L.
- **Separatori di nodi/archi** (cardinalità o costo): choice su `removed/1` (o `removed_edge/1` sui *record*, quindi corretti nei multigrafi), raggiungibilità sotto rimozione, `:- goal_node(G), reachable(G).`, `#minimize`. Terminali non rimovibili; dominio rimovibile restringibile per gruppo; per il costo si richiede un costo per ogni candidato (capability `nodeRemovalCosts` controllata solo sul dominio effettivo — `checkNodeRemovalCostCapabilityForCandidates`).
- **Dominating set**: dominio dei dominatori e dominio dei dominati separati (gruppi candidato/obiettivo); su grafi orientati la dominazione segue la direzione `edge(U,V)` (out-dominazione) — da dichiarare. Usa `--opt-strategy=usc` (ottimizzazione core-guided), scelta sensata per obiettivi a pesi unitari. Il programma di fattibilità (`uncoverable_target/1`) è un certificato di impossibilità polinomiale.

### 4.6 Cammini tipizzati e temporali (RPQ a parola singola)

`buildTypedPathProgram`: dato una sequenza di tipi t₁…t_L, si cerca un **cammino semplice** il cui word di etichette è esattamente t₁…t_L:

```prolog
1 { typed_path_node(P,V) : candidate_node(V) } 1 :- typed_path_position(P).
:- typed_path_node(P,V), typed_path_node(Q,V), P < Q.            % semplicità
typed_path_edge(Step,E) :- typed_path_transition(Step,From,To), typed_path_node(From,U), typed_path_node(To,V),
    edge_record(E), edge_type(E,T), typed_path_required_type(Step,T), edge_source(E,U), edge_target(E,V).
:- typed_path_transition(Step,_,_), not typed_path_edge(Step,_).
```

In termini di basi di dati a grafo è una **regular path query con linguaggio singoletto sotto semantica di cammino semplice** — NP-completa in generale (Mendelzon–Wood), con L come parametro. Due semantiche temporali:

- **`coValid`**: esiste un istante comune a tutti gli archi del cammino. L'encoding considera come istanti candidati solo gli estremi degli intervalli selezionati e sceglie il **minimo** istante comune (witness canonico). La correttezza della restrizione ai candidati segue dalla **proprietà di Helly in dimensione 1**: una famiglia finita di intervalli chiusi ha intersezione non vuota sse il massimo degli inizi è ≤ del minimo delle fini, e allora il massimo degli inizi è un punto comune. (Questo argomento va nel paper: giustifica un grounding lineare nel numero di intervalli.)
- **`orderedByStart`** (stretto o no): un supporto per passo, con inizi non decrescenti (o crescenti) lungo il cammino: cammini *time-respecting* alla Kempe–Kleinberg–Kumar / Holme.

Why-not:
- statico: `buildTypedPathNoRouteProgram` calcola la raggiungibilità per **cammini non semplici (walk)** prefisso per prefisso. Se il goal non è raggiungibile come walk, non lo è come cammino semplice (certificato *sound*); se lo è come walk (`typed_path_no_route_goal_reachable`) il parser lo segnala distinguendo "ostacolo di semplicità" da "ostacolo di tipo". Corretto e onesto: va presentato come rilassamento con un lato solo di completezza.
- temporale: `buildTypedPathTemporalNoRouteProgram` massimizza lessicograficamente la profondità raggiunta (`@3`), poi il raggiungimento del goal (`@2`), poi minimizza l'istante comune (`@1`): restituisce il **prefisso temporale più lungo** e il bloccante.

### 4.7 Motivi tipati: un linguaggio di query compilato in ASP

`motifTask.ts` è, di fatto, un **compilatore da un linguaggio di pattern JSON a ASP**. Un template ha ruoli (tipi ammessi, test esatti su attributi), archi richiesti (tipo + test su attributi), archi assenti, tipi indotti, ruoli simmetrici, semantica temporale.

Semantica (per il paper):

- **Matching = omomorfismo iniettivo tipato** (sottografo non indotto): `1{motif_match(R,N) : motif_candidate(R,N)}1` + `:- motif_match(R1,N), motif_match(R2,N), R1 < R2.`
- **Archi assenti** (`absentEdges`) = **CQ con negazione sicura** sotto CWA dichiarata; **`inducedEdgeTypes`** = sottografo *indotto* rispetto a un vocabolario finito di relazioni (il compilatore espande in tutti gli archi-assenza mancanti). Con queste due primitive il linguaggio cattura **CQ¬ a variabili distinte** su KG tipati.
- **Rottura di simmetria** (`symmetricRoles`): per ogni gruppo di ruoli intercambiabili si emettono vincoli di ordine `N_i ≤ N_{i+1}`; prima il compilatore **verifica** che lo scambio di ogni coppia adiacente lasci invariato il template (archi presenti/assenti, attributi, e per `orderedByStart` l'ordine degli archi). Poiché le trasposizioni adiacenti generano il gruppo simmetrico, la verifica è completa: i vincoli rompono esattamente gli automorfismi dichiarati, senza perdere match. Argomento formale pulito da includere.
- **Temporale**: `coValid` (come sopra, con candidati = tutti gli inizi) e `orderedByStart` con `maximumSpan` = **δ-temporal motifs di Paranjape–Benson–Leskovec** (ordine per inizio, finestra δ sull'ampiezza totale misurata in unità metriche esatte).
- **Conteggio** (`buildTypedMotifCountProgram`): un'unica regola
  `motif_count(N) :- N = #count { N1,…,Nk[,E1,T1,…] : body }.`
  Poiché il corpo dipende solo da fatti e regole deterministiche, **gringo valuta l'aggregato in grounding**: il conteggio è un join calcolato dal grounder, senza enumerare modelli. Notare le **due semantiche di conteggio**: per motivi statici si contano assegnazioni di ruoli (livello nodi); per `orderedByStart` si contano tuple di (nodi, record, tempi), cioè **istanze temporali** come in Paranjape et al. Il **partizionamento disgiunto** (per primo record o primo nodo di ruolo, 1..16 per lotto) rende il conteggio esatto componibile sotto il limite di memoria. Va formalizzato come proprietà: le partizioni inducono una partizione dell'insieme delle istanze, quindi la somma è esatta.
- **Near-match** (why-not strutturale): `0{motif_match}1`, atomi di difetto (`motif_role_unassigned`, `motif_edge_missing`, `motif_absent_edge_violated`) e **ottimizzazione lessicografica**: prima minimizzare i ruoli non assegnati, poi gli archi mancanti/violati; nella variante temporale un livello ulteriore per le violazioni d'ordine/finestra. È un **rilassamento di query** alla maniera dei why-not provenance (Chapman–Jagadish, Herschel) con preferenze di Pareto rese lessicografiche.
- **Completamento controfattuale**: archi ipotetici dichiarati (con tipo, attributi e intervallo) entrano come `edge_record` derivati da una choice `{ cf_add_edge(E) }` e si minimizza il costo. Il punto elegante: **il programma del motivo non cambia**; si estende l'EDB con un "EDB ipotetico" guardato da atomi di scelta. Questo è un pattern generale (§8).

### 4.8 Comunità: modularità esatta in aritmetica intera

`buildMaximumModularityProgram` (`structuralTasks.ts:2993`). Con m peso totale, γ = P/Q risoluzione razionale, L_c peso interno e D_c volume della comunità:

Q(𝒞) = Σ_c [ L_c/m − γ (D_c/2m)² ] ⇒ 4m²Q·Q(𝒞) = Σ_c [ 4·m·Q·L_c − P·D_c² ]

per cui l'encoding massimizza `Score = 4*M*Q*L - P*D*D` per comunità: **obiettivo intero esatto**, nessun arrotondamento. La verifica dei range (`Number.MAX_SAFE_INTEGER`, 2⁶³ per clingo) è fatta prima di generare il programma.

Aspetti da ricercatore:

- **Rappresentazione canonica delle partizioni**: `1{community(V,C) : candidate(C), C <= V}1` + `:- community_used(C), not community(C,C).` ⇒ ogni comunità è etichettata dal suo **membro minimo**; ogni partizione ha esattamente una rappresentazione. Quindi `optN` enumera **partizioni distinte** ottime, non etichettature simmetriche. Questa è la rottura di simmetria standard per il *set partitioning* e va enunciata come lemma.
- **Vincoli**: must-link/cannot-link, numero di comunità [min,max], limiti per attributo per comunità, connettività delle comunità a volume positivo (raggiungibilità dal rappresentante positivo minimo). Modularità vincolata con semi-supervisione = *constrained clustering* esatto.
- **Encoding alternativi sperimentali**: (i) obiettivo **pairwise** (riscrittura quadratica: costante diagonale + coefficienti di coppia, cioè il *clique partitioning problem* di Grötschel–Wakabayashi), (ii) **incrementale** (contributo di ogni membro in ordine di indice, differenza discreta del quadrato del volume), (iii) **relazione di equivalenza** (`same_community/2` con transitività + rappresentante canonico derivato), (iv) **soglia** (decisione "esiste partizione con score ≥ θ" per ricerca esterna). Sono 4 formulazioni dello stesso problema: un confronto sistematico di grounding/solving è un contributo sperimentale da paper ASP (cfr. letteratura su encoding alternativi e *grounding bottleneck*).
- **Fattorizzazione esatta per componenti a peso positivo** (`factorModularityFactsByPositiveWeightComponents`): ogni sottoproblema mantiene m e γ globali, quindi gli ottimi si sommano. Corretto perché in una partizione ottima ogni comunità a volume positivo è connessa (Brandes et al. 2008); i nodi a volume zero sono neutrali e trattati a parte con attenzione all'enumerazione di *tutti* gli ottimi (commento a `structuralTasks.ts:2609-2617`). Il prodotto cartesiano degli ottimi per componente è limitato a 10.000.
- **Limite di scala dichiarato**: `MAX_PAIRWISE_MODULARITY_CANDIDATES = 18` per l'obiettivo pairwise. La modularità esatta resta NP-hard; il paper deve presentarla come **oracolo esatto su proiezioni piccole** (e come baseline per valutare Louvain/greedy, presenti in `scripts/modularity*Baseline.mjs`), non come metodo scalabile.

### 4.9 Integrità e riparazione: un frammento "SHACL-core" su property graph

`buildGraphIntegrityProgram` (`integrityTask.ts`) reifica le violazioni in `violation(Kind,Subject,A,B,C)`. Tipi di vincolo supportati:

| Vincolo config | Analogo SHACL/OWL | Regola (schema) |
|---|---|---|
| `allowedNodeTypes`, `allowedEdgeTypes` | `sh:class`/vocabolario chiuso | `not allowed_node_type(T)` |
| `requireNodeTypes/EdgeTypes` | `sh:minCount 1` su `rdf:type` | `not typed_node(N)` |
| `edgeTypeDomains` | `rdfs:domain`/`rdfs:range` come vincoli (non inferenze) | `not allowed_endpoint_type(R,TU,TV)` |
| `requiredNode/EdgeAttributes` | `sh:minCount 1` | `not node_attribute(N,A,_)` |
| `node/edgeAttributeDomains` | `sh:in` | `not allowed_node_attribute(T,A,V)` |
| `uniqueNode/EdgeAttributes` | `owl:hasKey` / chiave | coppie con stesso valore |
| `cardinalities` (any/source/target, min/max) | `sh:minCount`/`sh:maxCount` qualificati | `#count` sugli archi incidenti |
| `requiredEdgeIntervals`, intervalli invalidi/inversi | vincoli temporali di ben formatezza | `From > To`, valori non parsabili |

La **riparazione** (`buildMinimumIntegrityRepairProgram`) è una ricerca di **repair a costo minimo su uno spazio di azioni dichiarato**: rimozione di archi, riempimento di attributi mancanti, sostituzione di valori/tipi/intervalli (con precondizione sul valore atteso). La semantica di aggiornamento è scritta con **inerzia via negazione per fallimento**:

```prolog
effective_node_attribute(N,A,V) :- node_attribute(N,A,V), not replaced_node_attribute(N,A).
effective_node_attribute(N,A,V) :- replace_node_attribute(C), repair_node_attribute_replacement(C,N,A,_,V,_).
analysis_node_type(N,T) :- node_type(N,T), not replaced_node_type(N).
active_edge(E) :- edge_record(E), not remove_edge(E).
:- violation(_,_,_,_,_).
#minimize { Cost,edge,E : remove_edge(E), repair_candidate(E,Cost); … }.
```

Le violazioni sono ricalcolate sullo stato *effettivo*: il programma di integrità è riusato tale e quale sotto ipotesi di modifica. Mutua esclusione delle azioni sullo stesso slot via vincoli `C1 < C2`.

Posizionamento: questo è il paradigma dei **database repair** (Arenas–Bertossi–Chomicki; repair via ASP di Bravo–Bertossi, Eiter et al.) e più recentemente dei **repair SHACL in ASP** (Ahmetaj et al., KR 2021). Differenze da rivendicare: azioni con costo e precondizione, riparazioni temporali, uso su property graph con multigrafi reificati. Differenze da ammettere: niente *inserimento di archi* nelle azioni di repair (quindi `cardinality_min` è riparabile solo cambiando tipi), niente **consistent query answering** (risposte cautious su tutti i repair ottimi), niente vincoli ricorsivi (cammini/shape annidate).

### 4.10 Reti firmate

`buildSignedTriadProgram`: classificazione dei triangoli per parità delle diadi negative (bilanciamento strutturale di Heider/Cartwright–Harary). Programma deterministico; la preparazione TypeScript blocca le diadi con polarità discordanti negli archi paralleli (nessuna risoluzione implicita dei conflitti) e le polarità non riconosciute. Gli scenari di provenienza si applicano anche qui. Manca il problema globale (indice di frustrazione), vedi §11.2.

---

## 5. Spiegazioni, why-not e certificati

Il sistema implementa in modo sistematico tre tipi di spiegazione, che conviene classificare nel paper:

| Tipo | Domanda | Meccanismo ASP | Esempi |
|---|---|---|---|
| **Supporto positivo** | "perché questo è una soluzione?" | atomi `*_support` mostrati con il witness: i fatti dell'EDB che rendono vere le condizioni | `clique_edge_support/3`, `core_support/2`, `dominated_by/2`, `path_edge_support/2`, `motif_edge_support/2`, `contextual_pair_context/3`, `community_score/2` |
| **Certificato di ottimalità/massimalità** | "perché non si può fare meglio/di più?" | l'answer set contiene la propria prova (programma deterministico allegato) | `path_shorter_reachable/2` (nessun cammino più corto), `peeled_at/2`+`peel_support/3` (il k-core è chiuso), `maximal_blocked_by_*` (k-plex massimale) |
| **Why-not** | "perché X non è (in) una soluzione?" | (a) query vincolata + confronto con l'ottimo; (b) rilassamento lessicografico; (c) certificato di impossibilità basato su **monotonia** | membership in clique/k-plex massime (gap di taglia), near-match dei motivi, no-route, `uncoverable_target/1`, `cf_*_diag_*` |

**Il principio di monotonia (da rendere esplicito come lemma).** Molti certificati di impossibilità dei controfattuali sono corretti e completi perché la proprietà target è **monotona nell'insieme di archi**:

- k-core: aggiungere archi può solo ingrandire il k-core. Quindi *se il target non entra nel k-core neppure aggiungendo tutti i candidati, nessun sottoinsieme funziona* (`buildKCoreMembershipCompletionWhyNotProgram` calcola il peeling sul grafo con tutti i candidati e il parser lo confronta con un peeling indipendente).
- k-plex/k-core su coorte fissa: le coppie "non riempibili" (né adiacenti né candidate) sono invarianti; se un membro ha ≥ s coppie non riempibili (o grado potenziale < k), il completamento è impossibile — certificato polinomiale e completo.
- cammino tipizzato: la raggiungibilità per walk con tutti i candidati è un sovra-approssimazione.

Questo dà una teoria pulita: **why-not = valutazione deterministica della query sull'EDB massimale ammesso**, valida esattamente per le proprietà monotone. Per le proprietà *non* monotone (appartenenza a una k-plex **massima**, co-appartenenza ottima nella modularità) questo non vale, e infatti il sistema passa al loop a due livelli (§6).

---

## 6. Controfattuali

### 6.1 Single-shot: EDB ipotetico guardato da choice

Schema comune a tutti i completamenti (`buildKPlexCompletionCounterfactualProgram`, `buildKCoreCompletionCounterfactualProgram`, `buildTypedPathCompletionCounterfactualProgram`, `buildTypedMotifCompletionCounterfactualProgram`):

```prolog
{ cf_add_edge(E) } :- cf_candidate_edge(E,_,_,_,_).
edge_record(E)   :- cf_add_edge(E).
edge_source(E,U) :- cf_add_edge(E), cf_candidate_edge(E,U,_,_,_).
…                                   % tipo, attributi, intervallo del candidato
<programma del task invariato, come vincoli>
#minimize { Cost,E : cf_add_edge(E), cf_candidate_edge(E,_,_,_,Cost) }.
```

Proprietà: (i) lo **spazio delle modifiche è finito e dichiarato** dall'utente (niente invenzione di fatti); (ii) l'ottimo è un insieme di modifiche **a costo minimo** (non solo subset-minimal); (iii) con `optN` (e `--project` sulle sole azioni, come in `getKCoreMembershipCounterfactualSolverOptions`) si enumerano **tutti gli insiemi ottimi distinti** senza duplicati dovuti a witness diversi dello stesso insieme. La proiezione `#project cf_core_membership_add_edge/1.` è una scelta raffinata che vale la pena discutere (enumerazione proiettata, Gebser–Kaufmann–Schaub).

Nota di complessità: i completamenti su **coorte fissa** (k-plex, k-core) sono, a mio avviso, riducibili a un **b-edge cover a costo minimo** sul grafo dei candidati (ogni membro v deve ricevere almeno max(0, miss(v) − (s−1)) o max(0, k − deg(v)) archi candidati incidenti), quindi **polinomiali** (Edmonds/Schrijver). Se confermato, va detto: ASP qui è scelto per uniformità e per l'enumerazione degli ottimi, non per necessità. I completamenti per cammini tipizzati semplici e motivi restano NP-hard (generalizzano l'esistenza del pattern).

### 6.2 Due livelli: selettore ASP + oracolo di ottimalità

Per proprietà **non monotone** che coinvolgono un ottimo (appartenenza del target a *qualche* k-plex massima; relazione "sempre/talvolta/mai insieme" nelle partizioni modulari ottime), il sistema usa un ciclo (`searchMinimumCostKPlexMaximumMembershipCounterfactual`, `searchMinimumCostCommunityTopologyCounterfactual`):

```
loop:
  S := ottimo del programma selettore
       { add(E) : cand(E) }.  #minimize{cost}.  + nogood per ogni S' già scartato
       (UNSAT ⇒ nessuna soluzione)
  valuta G ⊕ S con 2 (o 3) query di ottimizzazione esatte
  se la proprietà vale ⇒ S è ottimo (ordine di costo non decrescente garantito)
  altrimenti aggiungi il nogood ":- add(e1),…, not add(ek)." per S
```

Formalmente: la verifica di un candidato è in Θ₂ᵖ (confronto di due ottimi NP), quindi il problema è in **NP^{Θ₂ᵖ} ⊆ Σ₂ᵖ**; il loop è un **CEGAR / guess-and-check a due livelli** esterno al solver, con nogood che escludono esattamente un insieme (non generalizzati). È corretto (l'ordine di costo è controllato a runtime e i duplicati sono rifiutati) ma **esponenziale nel numero di candidati**: infatti i candidati sono limitati a 8 (`MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES`, `MAX_COMMUNITY_TOPOLOGY_EDGE_EDITS`). Direzioni naturali (§11.5): multi-shot clingo con assunzioni, nogood generalizzati dal witness dell'oracolo, encoding a saturazione (disgiuntivo) o meta-programmazione per l'ottimizzazione annidata (metasp / Eiter–Polleres; `clingo[DL]`/`asprin` per le preferenze).

### 6.3 Diagnosi di vincoli infeasible

`buildCommunityConstraintRelaxationProgram`: ogni vincolo configurato ha un atomo `relax_constraint(ID)` con costo per categoria; si minimizza il costo di rilassamento mantenendo i fatti del grafo intatti. È il calcolo di una **minimum-cost correction set** (duale degli MUS; Reiter, Liffiton–Sakallah) in ASP. Nota: la diagnosi **non ottimizza la modularità** (`partition_score(0).`): la partizione restituita è solo un testimone di fattibilità, non una partizione buona. Va scritto così nel paper, oppure si aggiunge un secondo livello di priorità `#maximize{Score@0,…}` per ottenere "rilassamento minimo, poi miglior modularità".

---

## 7. Ragionamento multi-mondo e su ottimi multipli

Due assi ortogonali di incertezza sono gestiti in modo uniforme:

1. **Ottimi multipli dello stesso problema.** Con enumerazione completa provata (`hasCompleteOptimalModelEnumeration`) si calcola per ogni nodo/coppia se appartiene a *qualche* ottimo (**brave**) o a *tutti* (**cautious**): `summarizeMaximumKPlexMembershipAcrossOptima`, `summarizeCommunityCoassignment`. In alternativa all'enumerazione, la **co-appartenenza modulare** usa probe vincolati (`buildCommunityPairMembershipPrograms`): con Opt globale, Opt_together (must-link) e Opt_separate (cannot-link),
   - *sometimes together* (brave) ⇔ Opt_together = Opt;
   - *always together* (cautious) ⇔ Opt_separate < Opt (o infeasible);
   - *never* ⇔ Opt_together < Opt (o infeasible).
   È la tecnica corretta per brave/cautious su modelli ottimi con un numero costante di chiamate (in Θ₂ᵖ), molto più scalabile dell'enumerazione: da evidenziare.
2. **Mondi possibili da provenienza.** Uno scenario è un insieme di fonti; la proiezione dei record (`filterLinksByProvenanceScenario`, politiche `any`/`all` e trattamento esplicito dei record non attribuiti) genera un grafo per mondo; lo stesso task gira per ogni mondo; i risultati sono aggregati con stati `brave-and-cautious` / `brave-only` / `not-brave` (e `undefined-no-comparable-world` per i separatori). Il cautious "su tutti i mondi" è ammesso solo con `worldAssumption: "finite-exhaustive-worlds"`. Per clique/k-plex si combinano i due assi (supporto per mondo × conteggio degli answer set ottimi).

Questo è vicino alle semantiche dei **database incompleti/probabilistici** (possible worlds, certain/possible answers) e ai **multi-context systems**; il contributo è renderle operative su query di struttura (gruppi coesi, tagli, motivi) con assunzione di mondo dichiarata. Implementativamente l'aggregazione avviene in TypeScript, una chiamata clingo per mondo; non si usano `--enum-mode=brave|cautious` di clingo né un programma con il mondo come argomento (vedi §11.4).

---

## 8. Pattern metodologici trasversali

Candidati a sezioni/contributi del paper, perché generalizzano oltre il singolo task:

1. **Contratti di task come interfaccia tra dati e semantica.** Ogni task dichiara predicati di input, atomi del witness, capability richieste, modalità di enumerazione, versione dell'encoding. Il test del registro (riportato in `IDEA1.MD`) controlla nome/arità dei predicati e la presenza in `#show`. È una forma leggera di **tipizzazione dei programmi ASP** rispetto a uno schema dati — connessione con lavori su moduli ASP e interfacce (Oikarinen–Janhunen, modularità GL-equivalence) e con ASP-based KG pipelines.
2. **Compilazione di template dichiarativi** (motivi, vincoli d'integrità, vincoli di comunità, spazi di modifica). L'utente non scrive ASP: scrive un'istanza di un linguaggio di dominio; il compilatore genera regole **e** verifica proprietà semantiche statiche (simmetria valida, no doppia presenza/assenza della stessa relazione, assenze solo sotto CWA, `maximumSpan` solo se metrica esatta).
3. **EDB ipotetico guardato da choice + riuso del programma di task.** Il programma che definisce la proprietà è identico nel caso osservato, controfattuale e di repair; cambia solo l'EDB (con regole di inerzia per le sostituzioni). Questo è il pattern "*abduction over a declared hypothesis space*" (abduzione ASP: Eiter–Gottlob–Leone).
4. **Answer set come certificati + verifica indipendente (calcolo certificante, McConnell et al.).** Ogni witness è riletto e ricontrollato in TypeScript (es. `parseKplexOptimumWitnesses` ricalcola i missing ties e il grado mancante; il parser della selezione controfattuale ricalcola il costo e lo confronta con `Costs` di clingo; il peeling batched verifica contiguità e unicità). La completezza è dichiarata solo con `OPTIMUM FOUND` e `More = "no"`. È un punto di forza raro nei sistemi applicativi ASP e merita una sezione: **"trust but verify"** tra solver e UI.
5. **Rottura di simmetria canonica**: partizioni con rappresentante minimo; ruoli simmetrici con vincoli d'ordine verificati; coppie `U < V`. Garantisce che *enumerare answer set = enumerare oggetti distinti*, prerequisito per contare e per brave/cautious.
6. **Aritmetica esatta**: obiettivi interi riscalati (modularità con risoluzione razionale), costi interi sicuri, controlli di overflow prima della generazione.
7. **Ibridazione mirata**: greedy + certificato ASP (k-plex massimale), bound di degenerazione + ricerca binaria su query di decisione (k-plex massimo), fattorizzazione esatta per componenti (modularità), partizionamento disgiunto (conteggio motivi), peeling batched adattivo (why-not k-core). In ciascun caso la parte non-ASP **non decide la semantica**: o calcola bound/partizioni la cui correttezza è dimostrabile, o produce candidati che ASP verifica.
8. **Encoding guidati dal vincolo di deployment (WASM)**: 1 MB di input, interi a 32 bit per i termini temporali (rango), memoria lineare osservata (`wasm-memory-observer.js`). Interessante come caso di studio "ASP at the edge / in the browser": poco studiato in letteratura.

---

## 9. Mappa di complessità

Da usare per motivare *perché* ASP (onestà intellettuale: molti task sono in P).

| Problema (come implementato) | Complessità (decisione/ottimizzazione) | Ruolo di ASP |
|---|---|---|
| Componenti connesse/deboli/forti | lineare | composizionalità, witness uniformi; grounding Θ(n·m) |
| k-core (unico) | lineare (Batagelj–Zaversnik) | certificato di peeling; encoding attuale usa ottimizzazione non necessaria |
| Cammino minimo per hop, bounded no-route | lineare (BFS) | enumerazione di tutti i cammini minimi, certificato di minimalità |
| Separatori s–t di nodi/archi (anche pesati) | polinomiale (max-flow/min-cut, Menger) | domini rimovibili, costi, enumerazione di tutti i tagli minimi (output esponenziale), composizione con vincoli |
| Triadi firmate, controllo d'integrità | polinomiale (Datalog stratificato) | dichiaratività, violazioni reificate |
| Clique massima, s-plex massima | NP-hard | essenziale |
| Clique/k-plex massimali (enumerazione) | output-polinomiale/ #P per conteggio | enumerazione + certificato di massimalità |
| Dominating set minimo | NP-hard | essenziale |
| Cammino tipizzato semplice con L in input | NP-completo (Hamiltonian path come caso particolare) | essenziale; con L ≤ 100 costante è polinomiale ma con esponente L |
| Motivo tipato (template in input) | NP-completo (subgraph isomorphism) | essenziale; per template fisso polinomiale |
| Conteggio motivi | #P-hard in generale; polinomiale per template fisso | calcolato in grounding |
| Modularità massima (anche vincolata) | NP-hard (Brandes et al. 2008) | essenziale; scala piccola |
| Repair d'integrità a costo minimo | NP-hard in generale (hitting set sulle violazioni; cfr. Lopatenko–Bertossi 2007) | essenziale |
| Completamento coorte k-plex/k-core | probabilmente P (b-edge cover a costo minimo) — **da verificare** | uniformità + enumerazione ottimi |
| Completamento cammino tipizzato / motivo | NP-hard | essenziale |
| Appartenenza a clique/k-plex massima; co-appartenenza modulare always/sometimes/never | Θ₂ᵖ (confronto di ottimi) | 2–3 chiamate di ottimizzazione |
| Controfattuale di appartenenza a ottimo / di topologia comunitaria | in Σ₂ᵖ (hardness aperta) | loop a due livelli |

---

## 10. Limiti, criticità e minacce alla validità

Da affrontare esplicitamente nel paper (o da correggere prima):

1. **"Knowledge Graph" vs property graph.** L'input è JSON (nodi/archi con campi arbitrari mappati via JSONPath). Non c'è ingestione RDF, né ontologia, né inferenza terminologica (niente gerarchie di classi, niente `rdfs:subClassOf`, niente regole definite dall'utente). Il termine KG è difendibile (grafo eterogeneo tipato con metadati), ma un revisore di logica chiederà dov'è la *conoscenza intensionale*. Vedi §11.1.
2. **Proiezione estensionale.** Filtri temporali, di confidenza e di provenienza sono applicati in TypeScript prima del grounding. Pro: grounding più piccolo. Contro: non si può ragionare *sulle* proiezioni (es. "la soglia massima di confidenza per cui la clique esiste", "in quali finestre il motivo compare"). Inoltre la finestra temporale *mantiene* gli archi senza intervallo valido (`filterLinksByTemporalWindow` restituisce `true`): scelta da dichiarare.
3. **Semantica temporale puntuale.** Solo intervalli chiusi, solo `coValid` e `orderedByStart`; niente algebra di Allen, niente durate minime, niente persistenza/inerzia temporale tra eventi. Le assenze non sono ammesse nei template temporali (giusto, ma limita l'espressività).
4. **Scalabilità.** Limite di 1 MB sul programma; modularità pairwise ≤ 18 candidati; controfattuali a due livelli ≤ 8 candidati; componenti con grounding quadratico; clique `all` enumera anche sottoclique piccole prima del filtro. Le affermazioni di scalabilità vanno limitate alle proiezioni misurate.
5. **Valutazione dei moduli avanzati su dati sintetici.** Dalla configurazione degli esempi: scenari di provenienza, comunità vincolate, controfattuali e confidenza sono configurati **solo** sui grafi sintetici (`synthetic-graph*.config.json`); l'integrità anche su Bitcoin OTC; le triadi su Gahuku–Gama; i motivi temporali su SocioPatterns InVS; la Psychology History Graph non ha date né provenienza (lo dice il README). Il paper non deve presentare evidenza empirica di dominio per moduli esercitati solo su sintetici.
6. **Riproducibilità del solver.** Va fissata e riportata la versione di clingo compilata in `static/clingo/clingo.wasm` (non ricavabile dal codice letto) e le opzioni per task (es. `--opt-strategy=usc` solo per dominating set).
7. **Semantica delle tabelle CILC.** Le cifre 192/505 e 45/146 vanno ricondotte a una delle tre modalità di clique (vedi §4.1 e la decisione registrata in memoria: default `maximal`, `all` riproduce i CSV del paper).
8. **Repair incompleto rispetto ai vincoli**: niente inserimento di archi, quindi violazioni di cardinalità minima non riparabili per aggiunta; niente CQA.
9. **Brave/cautious implementati fuori dal solver** (enumerazione + aggregazione JS). Corretto se l'enumerazione è completa (e il codice lo esige), ma costoso; vedi §11.4.
10. **Attributi decimali solo con uguaglianza** (§2.3): da dichiarare come limite del linguaggio di template (nessun test `>`/`<` su attributi).

---

## 11. Agenda di ricerca

Cosa si può ancora fare con ASP su questo sistema, in ordine di rapporto valore/costo per un paper di logic programming. Gli encoding sono **schizzi** da validare.

### 11.1 Strato intensionale: regole utente e ontologia leggera
- **Gerarchie di tipi**: `subtype_of/2` dichiarato in config, `node_type_closure(N,T) :- node_type(N,S), subtype_star(S,T).` Tutti i task (motivi, integrità, contesti) userebbero la chiusura. È il passo minimo che giustifica "Knowledge Graph" in senso logico.
- **Relazioni derivate** (`derivedEdgeTypes` come regole Datalog non ricorsive o ricorsive stratificate): es. `co_affiliated(P,Q) :- affiliated(P,C), affiliated(Q,C), P != Q.` I task strutturali girerebbero su relazioni *derivate*, non solo osservate. Con un controllo di stratificazione e sicurezza lato compilatore, si apre il sistema a regole utente senza perdere le garanzie (i contratti restano validi perché l'EDB "vista" dal task è la stessa).
- **Import RDF/RDFS** come mapping alternativo al JSON (triple → `edge_record`), con un frammento RDFS in regole.

### 11.2 Nuovi problemi naturali per ASP
- **Bilanciamento globale / indice di frustrazione** (Harary): bipartizione dei nodi che minimizza gli archi frustrati. NP-hard, encoding immediato:
  ```prolog
  { side(V) } :- signed_candidate(V).
  frustrated(P) :- signed_pair(P,U,V,positive), side(U), not side(V).
  frustrated(P) :- signed_pair(P,U,V,positive), side(V), not side(U).
  frustrated(P) :- signed_pair(P,U,V,negative), side(U), side(V).
  frustrated(P) :- signed_pair(P,U,V,negative), not side(U), not side(V).
  #minimize { 1,P : frustrated(P) }.
  ```
  (con rottura di simmetria su un nodo). Riusa direttamente la preparazione delle diadi e gli scenari. Ottimo esempio di "triade locale → struttura globale".
- **Clique/k-plex temporali e contestuali "contemporanei"** (semantica 2 di `IDEA1.MD`): un istante (o finestra) comune in cui ogni coppia è attiva — per Helly in 1D, basta scegliere un istante tra gli inizi:
  ```prolog
  1 { at_time(T) : time_point(T) } 1.
  active_pair(U,V) :- at_time(T), edge_record(E), edge_source(E,U), edge_target(E,V),
                      edge_valid_from(E,F), edge_valid_to(E,G), F <= T, T <= G.
  :- in(U), in(V), U < V, not active_pair(U,V), not active_pair(V,U).
  ```
  Varianti: Δ-clique (Viard–Latapy–Magnien), gruppi persistenti per ≥ d istanti consecutivi.
- **RPQ con espressioni regolari** sui tipi di arco (non solo parole): prodotto con un automa dichiarato (`delta(Q,T,Q')`) e raggiungibilità sullo spazio prodotto; semantica walk (polinomiale) vs simple (NP); cammini tipizzati più corti; *shortest* RPQ. Estende §4.6 in modo canonico per la comunità graph DB.
- **Vincoli di integrità ricorsivi** (shape annidate/ricorsive SHACL, vincoli di raggiungibilità: "ogni persona deve essere collegata a un'istituzione entro 2 passi").
- **Centralità/ruoli esatti con vincoli**: structural holes, broker tra comunità, *k-club* (diametro ≤ k, NP-hard; encoding con raggiungibilità limitata dentro l'insieme scelto).

### 11.3 Ragionamento sulle proiezioni (portare i filtri dentro ASP)
- Rendere soglie e finestre **variabili** del programma: es. scegliere la massima soglia di confidenza per cui esiste una clique di taglia ≥ m (`#maximize` su livelli discretizzati), o enumerare le finestre temporali minimali in cui un motivo compare. Questo trasforma la UI esplorativa in **query parametriche** con risposte certificate.
- **Grafi incerti**: con confidenze interpretate come probabilità indipendenti, la clique "più probabile" massimizza Σ log p (pesi interi riscalati) — da proporre solo se la semantica probabilistica è giustificata dai dati (il codice oggi *non* attribuisce semantica alle confidenze, correttamente).

### 11.4 Brave/cautious e mondi nel solver
- Usare `--enum-mode=brave` / `cautious` di clingo (anche in combinazione con ottimizzazione: brave/cautious sui modelli ottimi richiedono prima la determinazione dell'ottimo) invece dell'enumerazione completa in JS: complessità e memoria molto migliori.
- **Mondi come argomento**: `in_world(W,E)`, un solo grounding condiviso; cautious su tutti i mondi come vincolo/aggregato; quantificazione esplicita "esiste un mondo"/"per ogni mondo" (quest'ultima richiede saturazione o loop).
- **Consistent query answering**: risposte cautious su tutti i repair ottimi d'integrità ("la clique è robusta a ogni riparazione minima dei dati?"). Collega §4.9 e §4.1 in un risultato nuovo e interessante.

### 11.5 Migliorare i loop a due livelli
- **Multi-shot clingo** (programma selettore persistente, nogood aggiunti incrementalmente, assunzioni) invece di ri-groundare a ogni iterazione.
- **Nogood generalizzati**: se l'oracolo mostra che il target non è in un ottimo, si può spesso escludere una famiglia di insiemi (es. tutti i sottoinsiemi del candidato quando la proprietà è monotona in quella direzione), non solo il singolo insieme.
- **Encoding monolitici** per confronto: saturazione disgiuntiva (Eiter–Gottlob) o meta-programmazione per l'ottimizzazione annidata; valutare se e quando battono il loop.

### 11.6 Spiegazioni generiche
- **UNSAT core** di clingo con assunzioni (una per vincolo/fatto dichiarato rilassabile) per ottenere why-not *generici* (MUS) su qualunque task, complementari ai certificati specifici già implementati. Collegamento con xASP / spiegazioni in ASP (Fandinno–Schulz; Alviano et al. su spiegazioni minimali).
- **Spiegazioni contrastive** ("perché A e non B?") come differenza tra due answer set vincolati.

### 11.7 Ingegneria degli encoding (sezione sperimentale)
- k-core con aggregato monotono positivo (§4.4) vs ottimizzazione vs peeling temporizzato.
- Componenti: label propagation con rappresentante canonico vs chiusura transitiva; misurare la crescita del grounding.
- Clique `all` con soglia di taglia in ASP.
- Modularità: 4 encoding (community-level, pairwise, incrementale, equivalenza) × strategie di ottimizzazione (`bb`, `usc`, `oll`) × dataset.
- k-plex: `#maximize` nativo vs ricerca binaria con bound di degenerazione.
- Misure: tempo di grounding/solving, atomi/regole ground, memoria WASM (già osservata dal worker), con e senza `compact`.

---

## 12. Proposta per il paper

**Titolo di lavoro**: *Declarative, Explainable and Certified Analysis of Typed Temporal Knowledge Graphs with Answer Set Programming* (o simile, con "data-driven" nel sottotitolo).

**Struttura suggerita**

1. Introduzione: esplorazione interattiva di KG + bisogno di semantica dichiarata, spiegabilità e assunzioni di mondo esplicite.
2. Preliminari: ASP (choice, aggregati, ottimizzazione, brave/cautious), KG tipati temporali (§2.2).
3. Dal KG ai fatti: firma, reificazione, rango temporale, aritmetica esatta, capability/contratti (§2, §8.1).
4. Famiglie di query con semantica formale ed encoding: gruppi coesi e contestuali; cammini tipizzati/temporali; motivi (CQ¬ tipate, simmetria, temporale, conteggio); partizioni modulari vincolate; integrità e repair. Per ciascuna: definizione, encoding, **proposizione di correttezza** (gli argomenti sono in §4: canonicità delle partizioni, Helly 1D, simmetria via trasposizioni, monotonia del k-core, riscalatura esatta della modularità, maximalità del k-plex).
5. Spiegazioni: supporti, certificati, why-not per monotonia, near-match lessicografici (§5).
6. Controfattuali: EDB ipotetico (§6.1) e loop a due livelli con analisi di complessità (§6.2, §9).
7. Incertezza: brave/cautious su ottimi e su mondi finiti (§7).
8. Architettura nel browser e verifica certificante (§1, §8.4, §8.8).
9. Valutazione: (a) correttezza contro riferimenti indipendenti (già presenti nei test), (b) prestazioni per encoding alternativi (§11.7), (c) caso di studio Psychology History Graph (strutturale) + InVS (temporale) + Davis (bipartito) + Gahuku–Gama/Bitcoin OTC (firmato/integrità); dichiarare cosa è solo sintetico.
10. Lavori correlati: ASP per grafi/clique/community; graph query languages (RPQ, Cypher/GQL); SHACL e repair in ASP; temporal motifs; explanation in ASP; abduzione/controfattuali in ASP; possible worlds/CQA; ASP nel browser (clingo-wasm).
11. Limiti e lavori futuri (§10, §11).

**Claim sostenibili oggi** (con il codice attuale):
- un insieme ampio e uniforme di query su KG tipati/temporali con semantica dichiarata ed encoding ASP espliciti;
- spiegazioni positive e why-not certificati per tutte le famiglie principali;
- controfattuali a costo minimo su spazi dichiarati, con enumerazione proiettata degli ottimi;
- brave/cautious su ottimi e mondi dichiarati;
- verifica indipendente di ogni witness mostrato e politica fail-closed sulla completezza;
- esecuzione interamente client-side.

**Claim che richiedono ancora evidenza o lavoro**:
- scalabilità oltre le proiezioni misurate;
- utilità interpretativa delle analisi temporali/provenienza sul caso Psicologia (dati non disponibili);
- qualunque confronto di prestazioni con strumenti specializzati (NetworkX, igraph, solver MIP per modularità) non ancora misurato con protocollo riproducibile;
- correttezza formale: gli argomenti sono identificati ma le dimostrazioni vanno scritte.

---

## 13. Appendice

### 13.1 Dove trovare ogni encoding

| Encoding | Funzione | File |
|---|---|---|
| Fatti EDB, rango temporale, compattazione | `buildAspFactsFromGraph`, `createAspTemporalEncoding`, `compactAspFacts` | `src/lib/kliqueasp/graph/graphModel.ts` |
| Clique (3 modalità) | `buildCliqueProgram` | `graphModel.ts` |
| Clique contestuale | `buildContextualCliqueProgram` | `graph/contextualCliqueTask.ts` |
| k-plex (massimo, massimale, certificato, decisione, ricerca binaria) | `buildMaximumKPlexProgram`, `buildMaximalKPlexProgram`, `buildMaximalKPlexCertificateProgram`, `buildKPlexAtLeastProgram`, `searchMaximumKPlexWithAsp` | `graph/structuralTasks.ts` |
| k-core (ottimo, peeling, round) | `buildKCoreProgram`, `buildKCorePeelingRoundProgram`, `solveKCoreMembershipCompletionWhyNotByRounds` | `structuralTasks.ts` |
| Componenti | `buildConnectedComponentsProgram`, `buildWeaklyConnectedComponentsProgram`, `buildStronglyConnectedComponentsProgram` | `structuralTasks.ts` |
| Dominating set | `buildMinimumDominatingSetProgram`, `buildDominatingSetFeasibilityProgram` | `structuralTasks.ts` |
| Separatori | `buildNodeSeparatorProgram`, `buildEdgeSeparatorProgram` | `structuralTasks.ts` |
| Cammini | `buildMinimumHopPathProgram`, `buildBoundedPathNoRouteProgram`, `buildTypedPathProgram`, `buildTypedPathNoRouteProgram`, `buildTypedPathTemporalNoRouteProgram` | `structuralTasks.ts` |
| Modularità (+ sperimentali) | `buildMaximumModularityProgram`, `buildCommunityPairMembershipPrograms`, `buildExperimental*ModularityProgram`, `factorModularityFactsByPositiveWeightComponents` | `structuralTasks.ts` |
| Diagnosi vincoli comunità | `buildCommunityConstraintRelaxationProgram` | `graph/communityConstraintDiagnosis.ts` |
| Controfattuale topologia comunità | `searchMinimumCostCommunityTopologyCounterfactual`, `buildMinimumCostCommunityEditSelectionProgram` | `graph/communityTopologyCounterfactual.ts` |
| Motivi (match, near-match, temporale, conteggio, completamento) | `buildTypedMotifProgram`, `buildTypedMotifCountProgram`, `buildTypedMotifCompletionCounterfactualProgram` | `graph/motifTask.ts`, `graph/motifCountTask.ts` |
| Integrità e repair | `buildGraphIntegrityProgram`, `buildMinimumIntegrityRepairProgram` | `graph/integrityTask.ts` |
| Triadi firmate | `prepareSignedTriads`, `buildSignedTriadProgram` | `graph/signedTriadTask.ts` |
| Controfattuali strutturali | `build*CompletionCounterfactualProgram`, `build*CompletionWhyNotProgram` | `structuralTasks.ts` |
| Controfattuale membership k-plex | `searchMinimumCostKPlexMaximumMembershipCounterfactual` | `graph/kplexMembershipCounterfactual.ts` |
| Brave/cautious | `summarizeMaximumKPlexMembershipAcrossOptima`, `classifyCommunityPairOptimumMembership`, `summarizeCommunityCoassignment`, `provenanceScenarioAnalysis.ts`, `motifScenarioAnalysis.ts`, `signedTriadScenarioAnalysis.ts` | `graph/` |
| Contratti dei task | registro | `graph/graphTaskContracts.ts` |
| Worker clingo | `ClingoWorkerClient`, `MAX_CLINGO_WASM_PROGRAM_BYTES` | `clingoWorkerClient.ts`, `static/clingo/` |

### 13.2 Dataset ed esercizio delle funzionalità (dagli esempi in `src/lib/kliqueasp/data/examples/`)

| Dataset | Natura | Funzionalità configurate |
|---|---|---|
| Psychology History Graph (`config/graph.config.json`) | KG storico, tipato, senza date/provenienza | clique (caso CILC), clique contestuale, motivi |
| Zachary Karate Club | non tipato, 34 nodi / 78 archi | k-core, k-plex (riferimenti esatti nei test) |
| Davis Southern Women | bipartito donne–eventi | motivo "evento condiviso" (322 istanze riportate) |
| SocioPatterns InVS 2013 (100 min / completo) | multigrafo temporale di contatti (92 partecipanti, 9.827 record) | motivi temporali `orderedByStart` stretti, conteggio partizionato, why-not temporale |
| Gahuku–Gama | rete firmata | triadi firmate |
| Bitcoin OTC | rete di fiducia pesata (shard) | integrità, motivi, pesi |
| Sintetici (orientato / non orientato) | generati (`scripts/generate-synthetic-graph.mjs`) | **tutto**: comunità vincolate, controfattuali, provenienza, confidenza, integrità/repair, triadi, conteggio |

### 13.3 Vocabolario dei witness (selezione)

`in/1`, `clique_edge_support/2,3`, `missing_tie/2`, `maximal_candidate/1`, `maximal_blocked_by_degree/2`, `maximal_blocked_by_member/3`, `core_support/2`, `peeled_at/2`, `peel_support/3`, `component/2`, `weak_component/2`, `strong_component/2`, `at/2`, `path_length/1`, `path_edge_support/2`, `path_shorter_reachable/2`, `path_no_route_reachable/2`, `typed_path_node/2`, `typed_path_edge/2`, `typed_path_time/1`, `typed_path_ordered_support/3`, `removed/1`, `removed_edge/1`, `reachable/1`, `dominated_by/2`, `uncoverable_target/1`, `motif_match/2`, `motif_edge_support/2`, `motif_ordered_support/3`, `motif_time/1`, `motif_count/1`, `motif_role_unassigned/1`, `motif_edge_missing/1`, `motif_absent_edge_violated/1`, `motif_order_violation/2`, `motif_temporal_span_violation/0`, `community/2`, `community_score/2`, `relax_constraint/1`, `violation/5`, `remove_edge/1`, `fill_node_attribute/1`, `replace_node_type/1`, `replace_edge_interval/1`, `signed_triad/7`, `cf_add_edge/1`, `cf_core_membership_add_edge/1`, `cf_plex_diag_blocker/1`, `cf_core_diag_blocker/1`, `cf_kcm_diag_peeled_at/2`.
