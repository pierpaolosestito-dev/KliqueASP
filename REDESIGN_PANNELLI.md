# Redesign dei pannelli di analisi e risultati ASP: piano

Riguarda questi pannelli:
- SolverPanel (cliques);
- StructuralAnalysisPanel (k-plex, k-core, componenti, cammini, separatori, dominating set, comunità);
- MotifAnalysisPanel, che contiene anche motivi, triadi firmate e ContextualCliquePanel;
- IntegrityPanel;
- ProvenanceScenarioAnalysisPanel;
- Graph2DExportPanel.

## 1. Cosa non funziona oggi (sintesi dell'audit)

**Ordine sbagliato.** In tutti i pannelli i risultati compaiono dopo configurazione, readiness, contratti tecnici e note.
- Nel pannello strutturale l'ordine è: config, run, counterfactual, scenari, diagnosi, poi summary e lista. Le spiegazioni della riga cliccata appaiono sotto tutta la lista (50 righe dopo).
- Nel pannello motivi il risultato di "Run motif" è sotto count, confronto scenari e counterfactual.
- Nel pannello integrità l'esito della riparazione è sopra le violazioni a cui si riferisce, e la proposta è chiusa di default.

**Nessuna visualizzazione dei dati.** L'unico grafico è l'istogramma delle taglie delle clique. Tutto il resto è testo con `<strong>`: k-core per livello, taglie e contributi delle comunità, frazioni a/b sugli scenari, triadi bilanciate/sbilanciate, violazioni per tipo.

**Riempitivo e gergo.** Disclaimer ripetuti ovunque ("not causal", "not a probability", "does not modify the graph"). A questi si aggiungono:
- il contratto ASP (predicati, encoding, parser) esposto prima del run;
- formule grezze, come `4·M·q·L(C) − p·D(C)²` e frazioni intere scalate;
- "projection", "focal nodes", "pair-context witnesses", "Lexicographic optimum".

**Highlight e 2D incoerenti.**
- Il clic su un risultato apre automaticamente il dialog 2D per contextual clique, counterfactual, riparazione integrità, counterfactual strutturale e topologia delle comunità.
- Per clique, motivi, triadi, violazioni e confronto scenari non lo apre.
- Nessuna riga di risultato ha un'azione esplicita "scarica in 2D". Il solo punto d'accesso è il bottone globale "Export 2D" della toolbar.
- Il primo highlight automatico dopo il run delle clique non evidenzia gli archi e non centra la camera. Il clic su una clique, invece, lo fa.

**Stati poco chiari.**
- Non c'è uno stato "non ancora eseguito".
- Durante l'esecuzione cambia solo l'etichetta del bottone.
- In motivi e integrità le liste restano visibili anche con un errore.
- Il pannello confronto clique, se aperto senza risultato, mostra solo l'header.

**Stile frammentato.**
- Colori esadecimali scritti a mano in ogni file: teal #1e645d, slate, e un indaco isolato per il nodo selezionato.
- Font fisso a 13px Arial.
- Ogni pannello ridefinisce bottoni, `details` ed etichette.
- Nessun token condiviso.

**Bug e incoerenze trovati.**
- SolverPanel:
  - l'input "Minimum size" ha `min=3`, ma il reset imposta 1;
  - "Cliques of at least 3 nodes found" ignora la soglia scelta;
  - mostra l'ID grezzo del nodo selezionato invece dell'etichetta.
- StructuralAnalysisPanel:
  - il certificato di minimalità del path sta dentro l'`{#each}` e si ripeterebbe per ogni witness;
  - il blocco peeling del k-core e il blocco del lato raggiungibile dei separatori sono duplicati.
- Motivi: il confronto scenari chiede "almeno 1 scenario", le triadi "almeno 2".
- ContextualCliquePanel: intestazione, Export e Clear compaiono anche con 0 risultati.
- Il testo dice "n/d", la guida "n/a".
- L'overlay 2D del confronto scenari dice "maximal", il pannello "maximum".
- Numeri in formato italiano (`formatItalianNumber`, virgola decimale) in una UI inglese.
- Doppi spazi visibili in diverse stringhe.

## 2. Principi

1. **Il risultato prima di tutto.** Dopo il run, la prima cosa visibile è la risposta: un numero, un grafico, la lista.
2. **Una sola anatomia per tutti i pannelli**, così chi impara un pannello li sa leggere tutti.
3. **Ogni risultato è un oggetto con azioni**:
   - evidenzia nel grafo;
   - scarica in 2D;
   - mostra evidenze;
   - esporta CSV.
4. **Un grafico solo se risponde a una domanda dell'analista**, cioè confrontare grandezze, vedere una distribuzione o leggere una quota. Niente grafici decorativi: se il dato è un solo numero, si usa un riquadro numerico (stat tile).
5. **Le spiegazioni tecniche esistono ma stanno in fondo**, in un unico blocco "Method".

## 3. Anatomia comune del pannello

```
┌ Header ─────────────────────────────────────────┐
│ Titolo (= voce di menu) · domanda in 1 riga · ×  │
├ 1 Configure ────────────────────────────────────┤
│ Solo i parametri del task; opzioni avanzate      │
│ in "More options". Readiness solo se manca       │
│ qualcosa (1 riga + azione "Open Data").          │
│ [ Run ]  (sempre in fondo alla sezione)          │
├ 2 Result ───────────────────────────────────────┤
│ Stato: not run / running (progress + Stop) /     │
│        error (nasconde risultati vecchi) /       │
│        empty (perché + 1 azione) / done          │
│ KPI row: 2–4 stat tile                           │
│ Chart (se pertinente, vedi §5)                   │
│ Lista risultati: righe selezionabili             │
│   └ riga selezionata si espande in place:        │
│     evidenze · spiegazione · azioni              │
│     [Highlight] [2D ▾ SVG/PNG] [CSV]             │
├ 3 Go further ───────────────────────────────────┤
│ Analisi successive del task, in ordine logico:   │
│ diagnosi (why / why-not) → counterfactual →      │
│ confronto tra scenari. Card compatte, ognuna con │
│ il proprio run e il proprio risultato sotto.     │
├ Method (collassato) ────────────────────────────┤
│ Semantica in 2–3 frasi, encoding/predicati,      │
│ statistiche del solver, CSV completo.            │
└─────────────────────────────────────────────────┘
```

**Regole:**
- Il risultato di ogni azione appare subito sotto la sua azione, mai altrove.
- Le spiegazioni della riga selezionata si espandono dentro la riga, non sotto la lista.
- Un solo indicatore di stato per sezione.

## 4. Highlight e "scarica il risultato in 2D"

**Comportamento uniforme per tutti i task** (clique, k-plex, k-core, componenti, cammini, separatori, dominating set, comunità, motivi, near-match, counterfactual, triadi, contextual clique, violazioni, riparazioni, confronto scenari):

1. **Clic sulla riga = highlight nel grafo 3D:**
   - nodi del witness;
   - archi di supporto;
   - zoom-to-fit.
   È lo stesso comportamento anche per il primo risultato selezionato automaticamente dopo il run. Non apre più il dialog 2D da solo: oggi lo fanno 5 handler in GraphApp, e questa apertura viene rimossa.
2. **Azione "2D" sulla riga selezionata.** È un menu con:
   - **Download SVG / Download PNG:** scaricano subito il witness, con titolo e legenda del task, usando lo stesso motore `buildGraph2DScene` / `buildGraph2DSvg`;
   - **Customize…:** apre Graph2DExportPanel già in modalità "Selected result only", con etichetta e annotazioni di quel risultato.
3. **Il file contiene il contesto:**
   - titolo, cioè task e risultato i di N;
   - parametri, ad esempio s, k, gruppo e scenario;
   - legenda delle annotazioni (ruoli, segni, archi ipotetici, lato del separatore, comunità).
   Il nome del file segue lo schema `buildGraph2DDownloadFilename` (es. `maximal-cliques_result-3.svg`).
4. **Implementazione:**
   - un helper `exportResultIn2D(resultRef, format)` in GraphApp;
   - riusa gli overlay builder esistenti: `contextualCliqueGraph2D`, `typedMotifGraph2D`, `separatorGraph2D`, `communityTopologyGraph2D`, `graph2DDominatingSet`, `provenanceScenarioGraph2D` e simili;
   - i pannelli emettono un solo evento `export2D { kind, index, format }`;
   - mancano gli overlay per clique e k-plex (archi di supporto e coppie non adiacenti), k-core, path e triadi: vanno aggiunti, riusando le annotazioni già calcolate per il 3D.
5. **Lista con selezione multipla (fase successiva, opzionale):** "Export all N results" produce uno ZIP di SVG oppure una tavola a griglia. Da valutare dopo il pilota.

## 5. Grafici: dove sì, quale forma, perché

Le scelte seguono queste regole:
- grafici in SVG/HTML scritti a mano, senza dipendenze;
- una sola tinta sequenziale e un colore di enfasi per l'elemento selezionato o ottimo;
- tooltip al passaggio del mouse;
- un clic sulla barra evidenzia il sottoinsieme nel grafo;
- vista "tabella" alternativa per accessibilità;
- la larghezza di 440px impone barre orizzontali compatte (meter list).

| Task | Visualizzazione | Domanda a cui risponde |
|---|---|---|
| Cliques | KPI: max size · # massime · # trovate · tempo. **Istogramma taglie** (esiste) con la barra della taglia massima in enfasi; clic = filtra la lista. **Top nodi per numero di clique** (barre ordinate, top 10) | Quanto è densa la rete? Quali nodi stanno al centro dei gruppi? |
| k-core | **Distribuzione del core number** (barre per livello c); clic = evidenzia il c-core. Sostituisce il `details` testuale nel summary | Quanto è stratificata la rete? Dove sta il nucleo? |
| Componenti (weak/strong) | **Taglie delle componenti**, barre ordinate (top 10 + "Other") | C'è una componente gigante o la rete è frammentata? |
| Comunità | KPI Qγ (formato 0.4123), # comunità. **Taglie per comunità** + **contributo alla modularità per comunità** (barre divergenti attorno a 0, perché il contributo può essere negativo). Stabilità della co-membership: meter list "a/b ottimi" | Quali comunità reggono la partizione? Quali sono fragili? |
| Cammino / cammino tipato | **Sequenza visuale**: chip nodo → tipo arco → chip nodo. Certificato di minimalità: barre "nodi raggiungibili entro d passi" | Qual è il percorso? Perché non ne esiste uno più corto? |
| Separatori (nodi/archi, con costo) | KPI: dimensione, costo totale, # ottimi. Con costo: barre del costo per elemento rimosso | Quanto costa disconnettere s da t e dove? |
| Dominating set | KPI + **meter "target coperti / totali"**; per il nodo selezionato: barre "target coperti da ciascun nodo scelto" | Quanti nodi bastano? Chi copre cosa? |
| k-plex (max / maximal) | KPI. Diagnosi membership: due stat tile (ottimo globale vs massimo con il nodo) e differenza. **Nessun grafico** | — |
| Motivi | KPI: # istanze, count esatto. Confronto scenari: **barre istanze per scenario** + meter "presente in k/n scenari" per assegnazione. Near-match: meter "ruoli assegnati / totali" per candidato | In quali scenari compare il motivo? Quanto è vicina la struttura mancante? |
| Triadi firmate | **Barra segmentata** bilanciate / sbilanciate con percentuale. **Barre per tipo** (+++, +−−, ++−, −−−: 0–3 diadi negative). Scenari: **barre impilate per scenario** + segmenti "stabile bilanciata / stabile sbilanciata / variabile" | La rete è bilanciata? Quale configurazione domina? Cambia tra scenari? |
| Contextual clique | KPI: taglia ottima, # gruppi massimi. **Nessun grafico**: tutti i gruppi hanno la stessa taglia | — |
| Integrità | **Violazioni per tipo di vincolo** (barre ordinate; clic = filtra la lista). Riparazione: KPI costo e # azioni, barre "azioni per tipo" | Quali vincoli sono violati di più? Cosa costa sistemarli? |
| Confronto clique tra scenari | **Barra segmentata** stabili / variabili / mai selezionati. **Taglia massima e # ottimi per scenario** (barre). **Matrice nodo × scenario** (heat strip presente/assente, ordinata per presenza) | Quali nodi sono robusti al cambiare dello scenario? |

**Componenti condivisi da creare** (in `components/charts/`):
- `StatTile` / `KpiRow`;
- `BarList`, barre orizzontali ordinate o per categoria, con hover e clic;
- `SegmentedBar`;
- `DivergingBarList`;
- `PresenceMatrix`;
- `PathSequence`.

La palette va validata con lo script del dataviz skill (modalità chiara e scura).

## 6. Contenuti e linguaggio

- Un solo **"How to read"** per pannello, nel blocco Method: 2–3 frasi. Vi confluiscono tutti i disclaimer sparsi:
  - "not causal";
  - "not a probability";
  - "does not modify the graph";
  - "scenarios are exhaustive".
- Contratto ASP (predicati, encoding, versione, parser) e `SolverDiagnosticsDetails`: solo nel Method, mai prima del run.
- Formule e frazioni intere scalate: diventano valori decimali leggibili. La formula resta nel Method.
- Glossario uniforme:
  - "result" al posto di witness/solution/instance mescolati;
  - "triad" ovunque (non triangle/dyad in UI, tranne nelle evidenze);
  - "maximum" vs "maximal" coerente con il task;
  - "selected nodes" invece di "focal nodes";
  - "filtered graph" invece di "projection".
- Bottoni di export con un'unica forma: "CSV", "SVG", "PNG". Niente "Export the counterfactual CSV" o "Export compact CSV (v2)": il v2 diventa il formato unico, il legacy va nel Method.
- Numeri: `Intl.NumberFormat("en-US")`. Sostituisce `formatItalianNumber`, che viene rinominato in `formatNumber`; 58 usi.
- Doppi spazi e stringhe "3D" improprie ("Highlight witness in 3D", "Highlight in 3D and open the 2D view") diventano "Highlight" e "2D".

## 7. Ordine delle analisi (menu e pannelli)

- **Menu Analysis.** Resta raggruppato per domanda dell'analista:
  - Cliques and structure;
  - Motifs and relations;
  - Data quality;
  - Scenarios.
  Il nome di ogni voce è identico al titolo del pannello (già fatto).
- **Pannello strutturale.** Il selettore dei task resta, ma come lista con descrizione di 1 riga ("Find the densest group tolerating s missing ties…"). Le sezioni "Go further" di ogni task seguono l'ordine fisso diagnosi → counterfactual → scenari.
- **Pannello motivi, triadi e contextual.** Tre tab interne (Motifs · Signed triads · Contextual clique), invece di tre sezioni impilate. Il titolo del pannello resta quello basato sulla configurazione.
- **Confronto clique tra scenari.** Aggiunge il proprio bottone "Compare" e uno stato iniziale, così non dipende solo dal menu.

## 8. Fondamenta tecniche

- **Token CSS**, in `src/lib/kliqueasp/styles/tokens.css`:
  - colori: testo, superficie, bordo, accento, enfasi, stati;
  - spaziature;
  - raggi;
  - font (stack di sistema invece di Arial 13px).
  Applicati a tutti i pannelli, al posto degli esadecimali.
- **Componenti shell condivisi:**
  - `AnalysisPanelShell` (header, sezioni, Method);
  - `ResultState` (not run, running, error, empty);
  - `ResultRow` (selezionabile, espandibile, con azioni);
  - `ExportMenu` (CSV/SVG/PNG).
- **StructuralAnalysisPanel (5048 righe):** viene diviso in un componente risultato per famiglia di task:
  - `KPlexResult`, `KCoreResult`, `PathResult`, `SeparatorResult`, `DominatingResult`, `CommunityResult`, `ComponentResult`;
  - la shell e la configurazione restano nel pannello.
  Elimina i blocchi duplicati (peeling, lato raggiungibile).
- **GraphApp:**
  - un solo handler `highlightResult` + `export2D`;
  - rimossa l'apertura automatica del dialog 2D;
  - primo highlight automatico identico al clic.

## 9. Fasi

| Fase | Contenuto | Verifica |
|---|---|---|
| 0. Fondamenta | Token, shell, `ResultState`, `ResultRow`, chart components, `exportResultIn2D`, formato numeri inglese | Test unitari dei builder; `npm run check` |
| 1. Pilota: Cliques | SolverPanel rifatto con anatomia completa, istogramma + top nodi, azione 2D SVG/PNG per clique, fix dei bug di §1 | **Revisione tua prima di proseguire**; screenshot app |
| 2. Strutturale | Split in componenti per task, grafici k-core/componenti/comunità/cammini, 2D per ogni task | Test di contratto aggiornati |
| 3. Motivi, triadi, contextual | Tab, grafici triadi/scenari, near-match meter, 2D uniforme | idem |
| 4. Integrità + confronto scenari | Violazioni per tipo, riparazione in chiaro, matrice nodo × scenario, run nel pannello | idem |
| 5. Rifinitura | Mobile (bottom sheet), dark mode, accessibilità dei grafici (vista tabella, aria), estensione del test lingua | suite completa |

**Test.** Molti test leggono il sorgente dei pannelli (regex su testo e markup), quindi ogni fase richiede di aggiornare i contratti corrispondenti. La regola è aggiornarli insieme al codice, mantenendo il comportamento verificato (accessibilità, nomi, eventi) e non il markup esatto.

## 10. Decisioni aperte

1. **Azione 2D:** download diretto SVG/PNG più "Customize…" (consigliato), oppure apertura sempre del dialog di export.
2. **Larghezza pannelli:** oggi 440px fluttuanti sopra il 3D. Per i grafici suggerisco 480px, più un'opzione "espandi" a ~720px per liste e matrici.
3. **Pilota sulle clique prima di procedere** (consigliato), oppure tutte le fondamenta più tutti i pannelli in un unico giro.
4. **Tab nel pannello motivi**, oppure sezioni impilate come oggi.
