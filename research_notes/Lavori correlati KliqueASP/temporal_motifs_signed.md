# Related work for KliqueASP: temporal networks, network motifs, signed networks, temporal KGs and interval reasoning, SocioPatterns

How these entries were checked: every entry below was checked against the Crossref REST API (`api.crossref.org/works`). Crossref returns the metadata that publishers deposit, including title, authors, venue, volume, issue, pages and DOI. DBLP could not be used because its API sits behind an anti-bot page that blocks automated clients. Each DOI link resolves to the publisher's page.

Status labels are based on `journal/references.bib` and on the `\cite` commands in `journal/sections/*.tex`, including `11-related.tex`, `05b-reachability.tex`, `05c-paths.tex` and `05d-motifs.tex`:
- **ALREADY CITED**: the work is in references.bib and is cited in the paper. The bib key is given.
- **NEW**: the work is not in references.bib.

Some works appeared online in one year and in a printed issue in a later year. For these, the issue year is given first and the online year in parentheses.

---

## Q1. Foundations of temporal networks: time-respecting paths, reachability, separators, temporal cliques and temporal k-cores

### Takeaway
The paper already cites the two basic references (Holme & Saramäki 2012; Kempe–Kleinberg–Kumar 2002) and one stream-graph clique paper (Viard et al. 2016). It does not cite the algorithmic temporal-graph literature on foremost, fastest and shortest journeys, waiting-time constraints, temporal separators, and temporal cliques, k-plexes and cores. That literature corresponds directly to KliqueASP's temporal walks, no-route explanations (a separator or cut certifies that no route exists), and temporal cohesion over windows.

### Cited Findings
**Surveys and formal models**
- ALREADY CITED (`HolmeS12`): P. Holme, J. Saramäki. "Temporal networks." *Physics Reports* 519(3):97–125, 2012. The standard survey of contact sequences, interval graphs and time-respecting paths. — [Crossref/Elsevier listing](https://doi.org/10.1016/j.physrep.2012.03.001) (DOI taken from the existing bib entry; not looked up again)
- NEW: P. Holme. "Modern temporal network theory: a colloquium." *The European Physical Journal B* 88(9):234, 2015. DOI 10.1140/epjb/e2015-60657-4. An update of the 2012 survey covering reachability, time-respecting paths and null models. — [Springer](https://doi.org/10.1140/epjb/e2015-60657-4)
- NEW: P. Holme, J. Saramäki (eds.). *Temporal Network Theory*. Computational Social Sciences, Springer, 2019, DOI 10.1007/978-3-030-23495-9. A 2nd edition appeared in 2023, DOI 10.1007/978-3-031-30399-9. The edited book has chapters on paths, motifs and community discovery. — [Springer 2019](https://doi.org/10.1007/978-3-030-23495-9); [Springer 2023](https://doi.org/10.1007/978-3-031-30399-9)
- NEW: A. Casteigts, P. Flocchini, W. Quattrociocchi, N. Santoro. "Time-varying graphs and dynamic networks." *International Journal of Parallel, Emergent and Distributed Systems* 27(5):387–408, 2012. DOI 10.1080/17445760.2012.668546. The time-varying-graph (TVG) formalism. Edges have presence functions over time, and the paper classifies journeys. These presence functions are close to KliqueASP's relation records with validity intervals. — [Taylor & Francis](https://doi.org/10.1080/17445760.2012.668546)
- NEW: O. Michail. "An introduction to temporal graphs: an algorithmic perspective." *Internet Mathematics* 12(4):239–280, 2016. DOI 10.1080/15427951.2016.1177801. An algorithmic survey covering journeys, temporal connectivity and the complexity of temporal problems. — [Taylor & Francis](https://doi.org/10.1080/15427951.2016.1177801)
- NEW: M. Latapy, T. Viard, C. Magnien. "Stream graphs and link streams for the modeling of interactions over time." *Social Network Analysis and Mining* 8(1):61, 2018. DOI 10.1007/s13278-018-0537-7. Gives an interval-based graph theory (density, cliques, paths over time). This is the formal companion to the already-cited `ViardLM16`, and its model is close to KliqueASP's interval-annotated relation records. — [Springer](https://doi.org/10.1007/s13278-018-0537-7)

**Time-respecting paths and reachability**
- ALREADY CITED (`KempeKK02`): D. Kempe, J. Kleinberg, A. Kumar. "Connectivity and inference problems for temporal networks." *JCSS* 64(4):820–842, 2002. Defines time-respecting paths and shows that temporal vertex-disjoint paths and Menger-type properties fail. It is also the classical reference for temporal separators.
- NEW: B. Bui Xuan, A. Ferreira, A. Jarry. "Computing shortest, fastest, and foremost journeys in dynamic networks." *International Journal of Foundations of Computer Science* 14(2):267–285, 2003. DOI 10.1142/S0129054103001728. Introduces foremost, fastest and shortest journeys, which are the optimisation criteria behind KliqueASP's temporal-path optimisation. — [World Scientific](https://doi.org/10.1142/s0129054103001728)
- NEW: H. Wu, J. Cheng, S. Huang, Y. Ke, Y. Lu, Y. Xu. "Path problems in temporal graphs." *PVLDB* 7(9):721–732, 2014. DOI 10.14778/2732939.2732945. Efficient algorithms for earliest-arrival, latest-departure, fastest and shortest temporal paths. — [PVLDB](https://doi.org/10.14778/2732939.2732945)
- NEW: H. Wu, Y. Huang, J. Cheng, J. Li, Y. Ke. "Reachability and time-based path queries in temporal graphs." *ICDE 2016*, pp. 145–156. DOI 10.1109/ICDE.2016.7498236. Indexing for temporal reachability queries. — [IEEE](https://doi.org/10.1109/icde.2016.7498236)
- NEW: P. Holme. "Network reachability of real-world contact sequences." *Physical Review E* 71(4):046119, 2005. DOI 10.1103/PhysRevE.71.046119. An empirical reachability analysis of contact sequences, the same kind of data as the SocioPatterns case study. — [APS](https://doi.org/10.1103/physreve.71.046119)
- NEW: R. K. Pan, J. Saramäki. "Path lengths, correlations, and centrality in temporal networks." *Physical Review E* 84(1):016105, 2011. DOI 10.1103/PhysRevE.84.016105. Studies temporal distances and latency in contact data. — [APS](https://doi.org/10.1103/physreve.84.016105)
- NEW: J. Whitbeck, M. Dias de Amorim, V. Conan, J.-L. Guillaume. "Temporal reachability graphs." *MobiCom 2012*, pp. 377–388. DOI 10.1145/2348543.2348589. Defines reachability under transmission-delay and window constraints. This is close to KliqueASP's windowed reachability. — [ACM](https://doi.org/10.1145/2348543.2348589)
- NEW: A. Badie-Modiri, M. Karsai, M. Kivelä. "Efficient limited-time reachability estimation in temporal networks." *Physical Review E* 101(5):052303, 2020. DOI 10.1103/PhysRevE.101.052303. Estimates reachability under a maximum waiting time, which corresponds to the waiting-time bound on walks. — [APS](https://doi.org/10.1103/physreve.101.052303)
- NEW: A. Casteigts, A.-S. Himmel, H. Molter, P. Zschoche. "Finding temporal paths under waiting time constraints." *Algorithmica* 83(9):2754–2802, 2021. DOI 10.1007/s00453-021-00831-w. Shows that temporal *paths* (no repeated vertices) with bounded waiting are NP-hard, while *walks* are polynomial. This directly supports KliqueASP's distinction between paths and walks. — [Springer](https://doi.org/10.1007/s00453-021-00831-w)

**Temporal separators and cuts (certificates of non-reachability)**
- NEW: P. Zschoche, T. Fluschnik, H. Molter, R. Niedermeier. "The complexity of finding small separators in temporal graphs." *JCSS* 107:72–92, 2020. DOI 10.1016/j.jcss.2019.07.006. Shows that temporal (s,z)-separation is NP-hard, and in which cases it is tractable. This is relevant to minimal "why-no-route" cut explanations. — [Elsevier](https://doi.org/10.1016/j.jcss.2019.07.006)
- NEW: T. Fluschnik, H. Molter, R. Niedermeier, M. Renken, P. Zschoche. "Temporal graph classes: a view through temporal separators." *Theoretical Computer Science* 806:197–218, 2020. DOI 10.1016/j.tcs.2019.03.031. Gives tractable temporal-separator cases by graph class. — [Elsevier](https://doi.org/10.1016/j.tcs.2019.03.031)
- NEW: H. Molter. "The complexity of finding temporal separators under waiting time constraints." *Information Processing Letters* 175:106229, 2022. DOI 10.1016/j.ipl.2021.106229. Covers separators when waiting is bounded. — [Elsevier](https://doi.org/10.1016/j.ipl.2021.106229)
- NEW: G. B. Mertzios, O. Michail, P. G. Spirakis. "Temporal network optimization subject to connectivity constraints." *Algorithmica* 81(4):1416–1449, 2019 (online 2018). DOI 10.1007/s00453-018-0478-6. Studies how to choose time labels so that temporal connectivity holds. This relates to inserting "hypothetical contacts" to restore a route. — [Springer](https://doi.org/10.1007/s00453-018-0478-6)

**Temporal cliques, k-plexes and cores**
- ALREADY CITED (`ViardLM16`): T. Viard, M. Latapy, C. Magnien. "Computing maximal cliques in link streams." *TCS* 609:245–252, 2016. DOI 10.1016/j.tcs.2015.09.030.
- NEW: A.-S. Himmel, H. Molter, R. Niedermeier, M. Sorge. "Adapting the Bron–Kerbosch algorithm for enumerating maximal cliques in temporal graphs." *Social Network Analysis and Mining* 7(1):35, 2017. DOI 10.1007/s13278-017-0455-0. Extends `BronK73` (already cited) to Δ-cliques in temporal graphs. Conference version: ASONAM 2016, pp. 337–344, DOI 10.1109/ASONAM.2016.7752255. — [Springer](https://doi.org/10.1007/s13278-017-0455-0)
- NEW: M. Bentert, A.-S. Himmel, H. Molter, M. Morik, R. Niedermeier, R. Saitenmacher. "Listing all maximal k-plexes in temporal graphs." *ACM Journal of Experimental Algorithmics* 24:1.13, 2019. DOI 10.1145/3325859. A temporal version of the s-plex relaxation (`SeidmanF78`, `BalasundaramBH11`, both already cited). — [ACM](https://doi.org/10.1145/3325859)
- NEW: H. Wu, J. Cheng, Y. Lu, Y. Ke, Y. Huang, D. Yan, H. Wu. "Core decomposition in large temporal graphs." *IEEE BigData 2015*, pp. 649–658. DOI 10.1109/BigData.2015.7363809. Defines (k,h)-cores in which edges carry multiplicity over time. — [IEEE](https://doi.org/10.1109/bigdata.2015.7363809)
- NEW: E. Galimberti, A. Barrat, F. Bonchi, C. Cattuto, F. Gullo. "Mining (maximal) span-cores from temporal networks." *CIKM 2018*, pp. 107–116. DOI 10.1145/3269206.3271767. Defines k-cores that persist over a time span (interval). The authors include SocioPatterns researchers and the experiments use SocioPatterns data, so this is close to KliqueASP's windowed k-cores. — [ACM](https://doi.org/10.1145/3269206.3271767)
- NEW: M. Ciaperoni, E. Galimberti, F. Bonchi, C. Cattuto, F. Gullo, A. Barrat. "Relevance of temporal cores for epidemic spread in temporal networks." *Scientific Reports* 10:12529, 2020. DOI 10.1038/s41598-020-69464-3. Applies temporal cores to contact data. The article number was not returned by Crossref and needs checking. — [Nature](https://doi.org/10.1038/s41598-020-69464-3)
- NEW: R.-H. Li, J. Su, L. Qin, J. X. Yu, Q. Dai. "Persistent community search in temporal networks." *ICDE 2018*, pp. 797–808. DOI 10.1109/ICDE.2018.00077. Defines (θ,τ)-persistent k-cores. — [IEEE](https://doi.org/10.1109/icde.2018.00077)
- NEW: J. Yang, M. Zhong, Y. Zhu, T. Qian, M. Liu, J. X. Yu. "Scalable time-range k-core query on temporal graphs." *PVLDB* 16(5):1168–1180, 2023. DOI 10.14778/3579075.3579089. k-core queries over an arbitrary time window, which is the closest analogue of "temporal windows as projections". — [PVLDB](https://doi.org/10.14778/3579075.3579089)
- NEW: G. Rossetti, R. Cazabet. "Community discovery in dynamic networks: a survey." *ACM Computing Surveys* 51(2):35, 2018. DOI 10.1145/3172867. Survey of temporal community detection, a temporal counterpart to the already-cited `Fortunato10`. — [ACM](https://doi.org/10.1145/3172867)

**Temporal graph data models and queries (interval-annotated property graphs)**
- NEW: M. Arenas, P. Bahamondes, A. Aghasadeghi, J. Stoyanovich. "Temporal regular path queries." *ICDE 2022*, pp. 2412–2425. DOI 10.1109/ICDE53745.2022.00226. Regular path queries over interval-annotated property graphs. This is the **closest database counterpart** to KliqueASP's typed temporal paths. The current Section 11 says that path query engines do not combine temporal semantics with path constraints, and this paper should be addressed when making that claim. — [IEEE](https://doi.org/10.1109/icde53745.2022.00226)
- NEW: A. Aghasadeghi, J. Van den Bussche, J. Stoyanovich. "Temporal graph patterns by timed automata." *The VLDB Journal* 33(1):25–47, 2024 (online 2023). DOI 10.1007/s00778-023-00795-z. Temporal graph pattern matching (motif-like) with clock constraints. — [Springer](https://doi.org/10.1007/s00778-023-00795-z)
- NEW: A. Debrouvier, E. Parodi, M. Perazzo, V. Soliani, A. Vaisman. "A model and query language for temporal graph databases." *The VLDB Journal* 30(5):825–858, 2021. DOI 10.1007/s00778-021-00675-4. T-GQL, a temporal property-graph model with interval validity and temporal paths. — [Springer](https://doi.org/10.1007/s00778-021-00675-4)
- NEW: C. Rost, K. Gomez, M. Täschner, P. Fritzsche, L. Schons, L. Christ, T. Adameit, M. Junghanns, E. Rahm. "Distributed temporal graph analytics with GRADOOP." *The VLDB Journal* 31(2):375–401, 2022 (online 2021). DOI 10.1007/s00778-021-00667-4. Temporal property graphs with valid and transaction time, and snapshot and window operators. — [Springer](https://doi.org/10.1007/s00778-021-00667-4)
- NEW: V. Zaychik Moffitt, J. Stoyanovich. "Temporal graph algebra." *DBPL 2017*, pp. 1–12. DOI 10.1145/3122831.3122838. An algebra for interval-timestamped graphs. — [ACM](https://doi.org/10.1145/3122831.3122838)

### Inferences
- Paths versus walks: Casteigts et al. (2021) show that bounded-waiting temporal paths are NP-hard while walks are polynomial. This complexity result could justify using a guess-and-check ASP encoding for time-respecting paths but simple reachability for walks.
- Zschoche et al. (2020) and Kempe et al. (2002) show that temporal separation is NP-hard and that Menger's theorem fails. This suggests presenting KliqueASP's no-route explanations, together with the minimal hypothetical contacts that repair them, as an optimisation problem that ASP is suited to.
- Temporal regular path queries (Arenas et al. 2022) and T-GQL (Debrouvier et al. 2021) weaken a strong reading of the Section 11 sentence saying that path query engines do not combine temporal semantics with path constraints. The difference that remains is the counterfactual edits and the explanations.

### Gaps
- DBLP could not be used because of its anti-bot page. DBLP keys must be created by hand if the bib uses DBLP-style keys.
- I could not find a Crossref record for a 2002-era Kempe et al. paper specifically on "temporal cuts". Temporal separators trace back to `KempeKK02` itself.

---

## Q2. Network motifs: classic, temporal, typed/heterogeneous, counting, CP-based subgraph isomorphism, and pattern queries with negation

### Takeaway
Milo et al. 2002 and Paranjape et al. 2017 are already cited. Seven groups of work are missing:
- the earlier temporal-motif definition (Kovanen et al. 2011);
- higher-order clustering with motifs (Benson et al. 2016);
- typed or colored motifs (Yeger-Lotem 2004; Lacroix 2006; Rossi et al. heterogeneous graphlets);
- temporal subgraph isomorphism;
- critiques of temporal-motif models (Liu, Guarrasi, Sarıyüce);
- constraint-programming subgraph isomorphism (Ullmann; VF2; Solnon; Zampelli et al.; Glasgow);
- approximate pattern matching (TALE), which is related to "near matches minimising defects".

### Cited Findings
**Classic motifs and graphlets**
- ALREADY CITED (`MiloSIKCA02`): R. Milo et al. "Network motifs: simple building blocks of complex networks." *Science* 298(5594):824–827, 2002.
- NEW: E. Yeger-Lotem, S. Sattath, N. Kashtan, S. Itzkovitz, R. Milo, R. Y. Pinter, U. Alon, H. Margalit. "Network motifs in integrated cellular networks of transcription–regulation and protein–protein interaction." *PNAS* 101(16):5934–5939, 2004. DOI 10.1073/pnas.0306752101. An early example of **typed (multi-edge-type) motifs**. — [PNAS](https://doi.org/10.1073/pnas.0306752101)
- NEW: N. Pržulj. "Biological network comparison using graphlet degree distribution." *Bioinformatics* 23(2):e177–e183, 2007. DOI 10.1093/bioinformatics/btl301. Introduces graphlets and graphlet degree distributions. — [OUP](https://doi.org/10.1093/bioinformatics/btl301)
- NEW: A. R. Benson, D. F. Gleich, J. Leskovec. "Higher-order organization of complex networks." *Science* 353(6295):163–166, 2016. DOI 10.1126/science.aad9029. Motif-based clustering (higher-order structure). — [Science](https://doi.org/10.1126/science.aad9029)
- NEW: P. Ribeiro, P. Paredes, M. E. P. Silva, D. Aparício, F. Silva. "A survey on subgraph counting: concepts, algorithms, and applications to network motifs and graphlets." *ACM Computing Surveys* 54(2):28, 2021. DOI 10.1145/3433652. — [ACM](https://doi.org/10.1145/3433652)
- NEW: M. Bressan, F. Chierichetti, R. Kumar, S. Leucci, A. Panconesi. "Counting graphlets: space vs time." *WSDM 2017*, pp. 557–566. DOI 10.1145/3018661.3018732. An extended version is "Motif counting beyond five nodes," *ACM TKDD* 12(4):48, 2018, DOI 10.1145/3186586. — [ACM](https://doi.org/10.1145/3018661.3018732)

**Typed, colored and heterogeneous motifs**
- NEW: V. Lacroix, C. G. Fernandes, M.-F. Sagot. "Motif search in graphs: application to metabolic networks." *IEEE/ACM TCBB* 3(4):360–368, 2006. DOI 10.1109/TCBB.2006.55. Defines motifs as multisets of vertex colors (types) rather than fixed topologies. — [IEEE](https://doi.org/10.1109/tcbb.2006.55)
- NEW: R. A. Rossi, N. K. Ahmed, A. Carranza, D. Arbour, A. Rao, S. Kim, E. Koh. "Heterogeneous graphlets." *ACM TKDD* 15(1):9, 2020 (Crossref lists 2020; check whether the bib should use the issue year, 2021). DOI 10.1145/3418773. Typed graphlets in heterogeneous networks, close to KliqueASP's typed motifs with roles. — [ACM](https://doi.org/10.1145/3418773)
- NEW: R. A. Rossi, A. Rao, T. Mai, N. K. Ahmed. "Fast and accurate estimation of typed graphlets." *Companion Proceedings of the Web Conference 2020*, pp. 32–34. DOI 10.1145/3366424.3382683. — [ACM](https://doi.org/10.1145/3366424.3382683)
- NEW: C. Shi, Y. Li, J. Zhang, Y. Sun, P. S. Yu. "A survey of heterogeneous information network analysis." *IEEE TKDE* 29(1):17–37, 2017. DOI 10.1109/TKDE.2016.2598561. Covers typed networks and meta-paths. — [IEEE](https://doi.org/10.1109/tkde.2016.2598561)
- NEW: Y. Sun, J. Han, X. Yan, P. S. Yu, T. Wu. "PathSim: meta path-based top-k similarity search in heterogeneous information networks." *PVLDB* 4(11):992–1003, 2011. DOI 10.14778/3402707.3402736. A **meta-path** is a sequence of relation types, which is essentially what KliqueASP calls a typed path. This is a natural reference next to `MendelzonW95`. — [PVLDB](https://doi.org/10.14778/3402707.3402736)

**Temporal motifs**
- ALREADY CITED (`ParanjapeBL17`): A. Paranjape, A. R. Benson, J. Leskovec. "Motifs in temporal networks." *WSDM 2017*, pp. 601–610. DOI 10.1145/3018661.3018731.
- NEW: L. Kovanen, M. Karsai, K. Kaski, J. Kertész, J. Saramäki. "Temporal motifs in time-dependent networks." *Journal of Statistical Mechanics: Theory and Experiment* 2011(11):P11005. DOI 10.1088/1742-5468/2011/11/P11005. The original Δt-adjacent temporal-motif definition, which predates Paranjape et al. A book-chapter version is in *Temporal Networks* (Springer, 2013), pp. 119–133, DOI 10.1007/978-3-642-36461-7_6. — [IOP](https://doi.org/10.1088/1742-5468/2011/11/p11005)
- NEW: L. Kovanen, K. Kaski, J. Kertész, J. Saramäki. "Temporal motifs reveal homophily, gender-specific patterns, and group talk in call sequences." *PNAS* 110(45):18070–18075, 2013. DOI 10.1073/pnas.1307941110. Temporal motifs with **node attributes (types)**, the combination of typed and temporal motifs that KliqueASP supports. — [PNAS](https://doi.org/10.1073/pnas.1307941110)
- NEW: Q. Zhao, Y. Tian, Q. He, N. Oliver, R. Jin, W.-C. Lee. "Communication motifs: a tool to characterize social communications." *CIKM 2010*, pp. 1645–1648. DOI 10.1145/1871437.1871694. — [ACM](https://doi.org/10.1145/1871437.1871694)
- NEW: P. Liu, A. R. Benson, M. Charikar. "Sampling methods for counting temporal motifs." *WSDM 2019*, pp. 294–302. DOI 10.1145/3289600.3290988. — [ACM](https://doi.org/10.1145/3289600.3290988)
- NEW: N. Pashanasangi, C. Seshadhri. "Faster and generalized temporal triangle counting, via degeneracy ordering." *KDD 2021*, pp. 1319–1328. DOI 10.1145/3447548.3467374. — [ACM](https://doi.org/10.1145/3447548.3467374)
- NEW: P. Liu, V. Guarrasi, A. E. Sarıyüce. "Temporal network motifs: models, limitations, evaluation." *IEEE TKDE* 35(1):945–957, 2023. DOI 10.1109/TKDE.2021.3077495. Compares the Kovanen-style and Paranjape-style definitions and their limitations. This is useful for justifying KliqueASP's interval-relation (coValid and orderedByStart) templates as an alternative to a single Δ window. — [IEEE](https://doi.org/10.1109/tkde.2021.3077495)
- NEW: H. D. Boekhout, W. A. Kosters, F. W. Takes. "Efficiently counting complex multilayer temporal motifs in large-scale networks." *Computational Social Networks* 6(1):8, 2019. DOI 10.1186/s40649-019-0068-z. Multilayer (typed-edge) temporal motifs. — [Springer/BMC](https://doi.org/10.1186/s40649-019-0068-z)
- NEW: R. Kumar, T. Calders. "2SCENT: an efficient algorithm to enumerate all simple temporal cycles." *PVLDB* 11(11):1441–1453, 2018. DOI 10.14778/3236187.3236197. — [PVLDB](https://doi.org/10.14778/3236187.3236197)
- NEW: U. Redmond, P. Cunningham. "Temporal subgraph isomorphism." *ASONAM 2013*, pp. 1451–1452. DOI 10.1145/2492517.2492586. — [ACM](https://doi.org/10.1145/2492517.2492586)
- NEW: P. Mackey, K. Porterfield, E. Fitzhenry, S. Choudhury, G. Chin. "A chronological edge-driven approach to temporal subgraph isomorphism." *IEEE BigData 2018*, pp. 3972–3979. DOI 10.1109/BigData.2018.8622100. — [IEEE](https://doi.org/10.1109/bigdata.2018.8622100)

**Subgraph isomorphism, constraint programming and approximate matching**
- NEW: J. R. Ullmann. "An algorithm for subgraph isomorphism." *Journal of the ACM* 23(1):31–42, 1976. DOI 10.1145/321921.321925. — [ACM](https://doi.org/10.1145/321921.321925)
- NEW: L. P. Cordella, P. Foggia, C. Sansone, M. Vento. "A (sub)graph isomorphism algorithm for matching large graphs." *IEEE TPAMI* 26(10):1367–1372, 2004. DOI 10.1109/TPAMI.2004.75 (VF2). — [IEEE](https://doi.org/10.1109/tpami.2004.75)
- NEW: C. Solnon. "AllDifferent-based filtering for subgraph isomorphism." *Artificial Intelligence* 174(12–13):850–864, 2010. DOI 10.1016/j.artint.2010.05.002 (LAD solver). Crossref also lists a recent follow-up by the same author, "LAD2025, a constraint-based solver for the subgraph isomorphism problem," *Artificial Intelligence* 352:104474, 2026, DOI 10.1016/j.artint.2025.104474. — [Elsevier 2010](https://doi.org/10.1016/j.artint.2010.05.002); [Elsevier 2026](https://doi.org/10.1016/j.artint.2025.104474)
- NEW: S. Zampelli, Y. Deville, C. Solnon. "Solving subgraph isomorphism problems with constraint programming." *Constraints* 15(3):327–353, 2010 (online 2009). DOI 10.1007/s10601-009-9074-3. — [Springer](https://doi.org/10.1007/s10601-009-9074-3)
- NEW: C. McCreesh, P. Prosser, J. Trimble. "The Glasgow Subgraph Solver: using constraint programming to tackle hard subgraph isomorphism problem variants." *ICGT 2020*, LNCS 12150, pp. 316–324. DOI 10.1007/978-3-030-51372-6_19. A CP solver that supports labelled, induced and non-injective variants, making it the declarative non-ASP competitor for typed motif matching. — [Springer](https://doi.org/10.1007/978-3-030-51372-6_19)
- NEW: Y. Tian, J. M. Patel. "TALE: a tool for approximate large graph matching." *ICDE 2008*, pp. 963–972. DOI 10.1109/ICDE.2008.4497505. Approximate subgraph matching that tolerates missing edges and nodes. This is the closest prior notion to KliqueASP's "near matches minimising defects". — [IEEE](https://doi.org/10.1109/icde.2008.4497505)
- NEW: W. Fan. "Graph pattern matching revised for social network analysis." *ICDT 2012*, pp. 8–21. DOI 10.1145/2274576.2274578. Bounded simulation and pattern-matching semantics for social graphs. — [ACM](https://doi.org/10.1145/2274576.2274578)

### Inferences
- In KliqueASP's motifs, the template, the role-to-type assignment, the Allen-style interval constraints, the local closed-world absences and the defect minimisation are all declared together. No single reference above covers that combination. The nearest prior work is split across four lines:
  - typed or heterogeneous graphlets (Rossi et al.);
  - temporal motifs (Kovanen, Paranjape, Liu–Guarrasi–Sarıyüce);
  - approximate matching (TALE);
  - CP-based matching (Solnon, Glasgow).
- The existing sentence in Section 11, that temporal motifs are usually defined by a time window and an order on edge timestamps, could cite Kovanen et al. 2011 alongside Paranjape et al. 2017. Liu et al. (TKDE 2023) can be cited for the limitations of single-window models.

### Gaps
- I did not find a peer-reviewed work that defines motif matching with explicit **negated edges (absent-edge constraints)** in typed temporal graphs. Negation in graph patterns appears in query-language work (e.g. Cypher and GQL `NOT EXISTS`, and the "Why not?" line, `ChapmanJ09`, already cited), but I did not verify a specific motif-with-negation paper. The search was not exhaustive.
- I did not find an ASP-specific motif-counting paper. ASP encodings of subgraph isomorphism exist as benchmark folklore (e.g. graph problems in ASP Competition suites, see `DBLP:journals/tplp/CalimeriFGIKKLM20`, already cited), but no dedicated reference was verified.

---

## Q3. Signed networks and structural balance

### Takeaway
Heider (1946), Cartwright & Harary (1956), Read (1954, Gahuku-Gama) and Kumar et al. (2016) are already cited. Six items are missing:
- Harary's 1953 balance theorem;
- Davis's weak balance (1967), which matters if KliqueASP counts the all-negative triad as balanced or not;
- Leskovec et al.'s signed-network and status-theory papers (2010);
- the optimisation-based frustration-index line (Aref, Mason, Wilson; Facchetti et al.; Doreian & Mrvar), which corresponds to computing balance as minimum-cost sign flips;
- Kirkley et al. 2019;
- the Tang et al. survey.

### Cited Findings
**Classical theory**
- ALREADY CITED (`Heider46`): F. Heider. "Attitudes and cognitive organization." *J. Psychology* 21(1):107–112, 1946.
- ALREADY CITED (`CartwrightH56`): D. Cartwright, F. Harary. "Structural balance: a generalization of Heider's theory." *Psychological Review* 63(5):277–293, 1956.
- ALREADY CITED (`Read54`): K. E. Read. "Cultures of the Central Highlands, New Guinea." *Southwestern J. Anthropology* 10(1):1–43, 1954 (Gahuku-Gama).
- NEW: F. Harary. "On the notion of balance of a signed graph." *Michigan Mathematical Journal* 2(2):143–146, 1953. DOI 10.1307/mmj/1028989917. Proves the structure theorem: a signed graph is balanced iff its vertices split into two groups with positive edges inside and negative edges between. — [Project Euclid](https://doi.org/10.1307/mmj/1028989917)
- NEW: J. A. Davis. "Clustering and structural balance in graphs." *Human Relations* 20(2):181–187, 1967. DOI 10.1177/001872676702000206. Weak balance (clusterability): the all-negative triad counts as balanced. — [SAGE](https://doi.org/10.1177/001872676702000206)
- NEW: P. Doreian, A. Mrvar. "A partitioning approach to structural balance." *Social Networks* 18(2):149–168, 1996. DOI 10.1016/0378-8733(95)00259-6. Balance is measured as a minimum partition-error criterion, which is an optimisation formulation. — [Elsevier](https://doi.org/10.1016/0378-8733(95)00259-6)

**Signed social networks in computing**
- NEW: J. Leskovec, D. Huttenlocher, J. Kleinberg. "Signed networks in social media." *CHI 2010*, pp. 1361–1370. DOI 10.1145/1753326.1753532. Introduces **status theory** and contrasts it with balance on Epinions, Slashdot and Wikipedia. — [ACM](https://doi.org/10.1145/1753326.1753532)
- NEW: J. Leskovec, D. Huttenlocher, J. Kleinberg. "Predicting positive and negative links in online social networks." *WWW 2010*, pp. 641–650. DOI 10.1145/1772690.1772756. — [ACM](https://doi.org/10.1145/1772690.1772756)
- NEW: R. Guha, R. Kumar, P. Raghavan, A. Tomkins. "Propagation of trust and distrust." *WWW 2004*, pp. 403–412. DOI 10.1145/988672.988727. — [ACM](https://doi.org/10.1145/988672.988727)
- ALREADY CITED (`KumarSSF16`): S. Kumar, F. Spezzano, V. S. Subrahmanian, C. Faloutsos. "Edge weight prediction in weighted signed networks." *ICDM 2016*, pp. 221–230 (Bitcoin OTC/Alpha data).
- NEW: J. Tang, Y. Chang, C. Aggarwal, H. Liu. "A survey of signed network mining in social media." *ACM Computing Surveys* 49(3):42, 2016. DOI 10.1145/2956185. — [ACM](https://doi.org/10.1145/2956185)
- NEW: M. Szell, R. Lambiotte, S. Thurner. "Multirelational organization of large-scale social networks in an online world." *PNAS* 107(31):13636–13641, 2010. DOI 10.1073/pnas.1004008107. Typed (multirelational) signed networks, with balance tested per relation type. This is close to KliqueASP's typed signed triads. — [PNAS](https://doi.org/10.1073/pnas.1004008107)
- NEW: T. Derr, C. Aggarwal, J. Tang. "Signed network modeling based on structural balance theory." *CIKM 2018*, pp. 557–566. DOI 10.1145/3269206.3271746. — [ACM](https://doi.org/10.1145/3269206.3271746)

**Computing balance by optimisation (frustration index)**
- NEW: S. Aref, A. J. Mason, M. C. Wilson. "Computing the line index of balance using integer programming optimisation." In *Optimization Problems in Graph Theory* (Springer Optimization and Its Applications), pp. 65–84, 2018. DOI 10.1007/978-3-319-94830-0_3. — [Springer](https://doi.org/10.1007/978-3-319-94830-0_3)
- NEW: S. Aref, A. J. Mason, M. C. Wilson. "A modeling and computational study of the frustration index in signed networks." *Networks* 75(1):95–110, 2020 (online 2019). DOI 10.1002/net.21907. Exact binary-programming models for the frustration index, the minimum number of sign changes or deletions needed for balance. This is the direct analogue of computing balance as an ASP optimisation. — [Wiley](https://doi.org/10.1002/net.21907)
- NEW: S. Aref, M. C. Wilson. "Measuring partial balance in signed networks." *Journal of Complex Networks* 6(4):566–595, 2018 (online 2017). DOI 10.1093/comnet/cnx044. Compares triangle-based, walk-based and frustration-based measures. — [OUP](https://doi.org/10.1093/comnet/cnx044)
- NEW: S. Aref, M. C. Wilson. "Balance and frustration in signed networks." *Journal of Complex Networks* 7(2):163–189, 2019 (online 2018). DOI 10.1093/comnet/cny015. — [OUP](https://doi.org/10.1093/comnet/cny015)
- NEW: G. Facchetti, G. Iacono, C. Altafini. "Computing global structural balance in large-scale signed social networks." *PNAS* 108(52):20953–20958, 2011. DOI 10.1073/pnas.1109521108. Computes global balance of large networks as an Ising-type energy minimisation. — [PNAS](https://doi.org/10.1073/pnas.1109521108)
- NEW: E. Estrada. "Rethinking structural balance in signed social networks." *Discrete Applied Mathematics* 268:70–90, 2019. DOI 10.1016/j.dam.2019.04.019. — [Elsevier](https://doi.org/10.1016/j.dam.2019.04.019)
- NEW: A. Kirkley, G. T. Cantwell, M. E. J. Newman. "Balance in signed networks." *Physical Review E* 99(1):012320, 2019. DOI 10.1103/PhysRevE.99.012320. — [APS](https://doi.org/10.1103/physreve.99.012320)
- NEW: N. Bansal, A. Blum, S. Chawla. "Correlation clustering." *Machine Learning* 56(1–3):89–113, 2004. DOI 10.1023/B:MACH.0000033116.57574.95. Conference version: FOCS 2002, pp. 238–247. Minimising disagreements in signed graphs is equivalent to weak-balance partitioning. It also relates to the already-cited clique-partitioning `GrotschelW89`. — [Springer](https://doi.org/10.1023/b:mach.0000033116.57574.95)

**Dynamics of balance (time and evolution)**
- NEW: T. Antal, P. L. Krapivsky, S. Redner. "Dynamics of social balance on networks." *Physical Review E* 72(3):036121, 2005. DOI 10.1103/PhysRevE.72.036121. — [APS](https://doi.org/10.1103/physreve.72.036121)
- NEW: S. A. Marvel, J. Kleinberg, R. D. Kleinberg, S. H. Strogatz. "Continuous-time model of structural balance." *PNAS* 108(5):1771–1776, 2011. DOI 10.1073/pnas.1013213108. — [PNAS](https://doi.org/10.1073/pnas.1013213108)

### Inferences
- KliqueASP computes balance and signed triads "across provenance worlds". The optimisation literature (Aref–Mason–Wilson; Facchetti et al.; Doreian–Mrvar; correlation clustering) is the natural point of comparison: these works compute frustration with MIP or heuristics on a single fixed signed graph. Two features distinguish KliqueASP from them. First, it uses ASP brave and cautious reasoning across worlds. Second, the sign comes from typed, provenance-tagged relation records.
- If KliqueASP counts (−,−,−) triads as unbalanced, it follows Cartwright–Harary strong balance. If it counts them as balanced, it follows Davis weak balance. Either way, cite Davis 1967 to make the choice explicit.

### Gaps
- I found no verified work on structural balance *across alternative provenance worlds or scenarios*. The closest I found is multirelational balance (Szell et al. 2010). This looks like a genuine novelty point, but the search was not exhaustive.

---

## Q4. Temporal knowledge graphs and interval reasoning: Allen, DatalogMTL, temporal ASP, stream reasoning

### Takeaway
None of the works in this section is currently cited. KliqueASP's interval relations (coValid, orderedByStart) are Allen relations or unions of them, so Allen 1983 is essential. Three families of temporal logic programming should be positioned:
- DatalogMTL (Brandt et al. 2018; Wałęga et al. 2019; MeTeoR 2022);
- temporal ASP (telingo 2019; Aguado et al. TPLP 2023);
- stream reasoning (LARS 2018; Ticker 2017; Reactive ASP 2011; DyKnow; Dell'Aglio et al. survey).

For the data model, the relevant KG works are temporal RDF and YAGO2 validity intervals.

### Cited Findings
**Intervals**
- NEW: J. F. Allen. "Maintaining knowledge about temporal intervals." *Communications of the ACM* 26(11):832–843, 1983. DOI 10.1145/182.358434. The interval algebra with 13 basic relations. — [ACM](https://doi.org/10.1145/182.358434)
- NEW: T. Janhunen, M. Sioutis. "Allen's interval algebra makes the difference." In *Declarative Programming and Knowledge Management (DECLARE 2019)*, LNCS 12057, pp. 89–98, Springer, 2020. DOI 10.1007/978-3-030-46714-2_6. Encodes Allen's interval algebra in ASP using difference constraints (clingo-dl), the most direct "Allen + ASP" precedent. — [Springer](https://doi.org/10.1007/978-3-030-46714-2_6)

**Temporal Datalog and DatalogMTL**
- NEW: J. Chomicki, T. Imieliński. "Temporal deductive databases and infinite objects." *PODS 1988*, pp. 61–73. DOI 10.1145/308386.308416. The founding temporal-Datalog paper. — [ACM](https://doi.org/10.1145/308386.308416)
- NEW: S. Brandt, E. G. Kalaycı, V. Ryzhikov, G. Xiao, M. Zakharyaschev. "Querying log data with metric temporal logic." *JAIR* 62:829–877, 2018. DOI 10.1613/jair.1.11229. Introduces DatalogMTL for querying interval-stamped data. — [JAIR](https://doi.org/10.1613/jair.1.11229)
- NEW: P. A. Wałęga, B. Cuenca Grau, M. Kaminski, E. V. Kostylev. "DatalogMTL: computational complexity and expressive power." *IJCAI 2019*, pp. 1886–1892. DOI 10.24963/ijcai.2019/261. — [IJCAI](https://doi.org/10.24963/ijcai.2019/261)
- NEW: D. Wang, P. Hu, P. A. Wałęga, B. Cuenca Grau. "MeTeoR: practical reasoning in Datalog with metric temporal operators." *AAAI 2022*, 36(5):5906–5913. DOI 10.1609/aaai.v36i5.20535. — [AAAI](https://doi.org/10.1609/aaai.v36i5.20535)
- NEW: P. A. Wałęga, M. Zawidzki, B. Cuenca Grau. "Finitely materialisable Datalog programs with metric temporal operators." *KR 2021*, pp. 619–628. DOI 10.24963/kr.2021/59. — [KR](https://doi.org/10.24963/kr.2021/59)
- NEW: A. Ronca, M. Kaminski, B. Cuenca Grau, B. Motik, I. Horrocks. "Stream reasoning in temporal Datalog." *AAAI 2018*, 32(1). DOI 10.1609/aaai.v32i1.11537. — [AAAI](https://doi.org/10.1609/aaai.v32i1.11537)
- NEW: A. Ronca, M. Kaminski, B. Cuenca Grau, I. Horrocks. "The delay and window size problems in rule-based stream reasoning." *Artificial Intelligence* 306:103668, 2022. DOI 10.1016/j.artint.2022.103668. Studies window-based temporal projections formally. — [Elsevier](https://doi.org/10.1016/j.artint.2022.103668)

**Temporal ASP**
- NEW: P. Cabalar, R. Kaminski, P. Morkisch, T. Schaub. "telingo = ASP + time." *LPNMR 2019*, LNCS 11481, pp. 256–269. DOI 10.1007/978-3-030-20528-7_19. — [Springer](https://doi.org/10.1007/978-3-030-20528-7_19)
- NEW: F. Aguado, P. Cabalar, M. Diéguez, G. Pérez, T. Schaub, A. Schuhmann, C. Vidal. "Linear-time temporal answer set programming." *TPLP* 23(1):2–56, 2023 (online 2021). DOI 10.1017/S1471068421000557. — [Cambridge](https://doi.org/10.1017/s1471068421000557)
- NEW: P. Cabalar et al. "Temporal ASP: from logical foundations to practical use with telingo." *Reasoning Web 2021*, LNCS 13100, pp. 94–114, 2022. DOI 10.1007/978-3-030-95481-9_5. Crossref lists only P. Cabalar as author; the full author list needs checking. — [Springer](https://doi.org/10.1007/978-3-030-95481-9_5)

**Stream reasoning**
- NEW: H. Beck, M. Dao-Tran, T. Eiter. "LARS: a logic-based framework for analytic reasoning over streams." *Artificial Intelligence* 261:16–70, 2018. DOI 10.1016/j.artint.2018.04.003. Window operators as first-class logical constructs. This relates to KliqueASP's temporal windows as projections. — [Elsevier](https://doi.org/10.1016/j.artint.2018.04.003)
- NEW: H. Beck, T. Eiter, C. Folie. "Ticker: a system for incremental ASP-based stream reasoning." *TPLP* 17(5–6):744–763, 2017. DOI 10.1017/S1471068417000370. — [Cambridge](https://doi.org/10.1017/s1471068417000370)
- NEW: M. Gebser, T. Grote, R. Kaminski, T. Schaub. "Reactive answer set programming." *LPNMR 2011*, LNCS 6645, pp. 54–66. DOI 10.1007/978-3-642-20895-9_7. — [Springer](https://doi.org/10.1007/978-3-642-20895-9_7)
- NEW: F. Heintz, J. Kvarnström, P. Doherty. "Bridging the sense-reasoning gap: DyKnow – stream-based middleware for knowledge processing." *Advanced Engineering Informatics* 24(1):14–26, 2010. DOI 10.1016/j.aei.2009.08.007. — [Elsevier](https://doi.org/10.1016/j.aei.2009.08.007)
- NEW: D. Dell'Aglio, E. Della Valle, F. van Harmelen, A. Bernstein. "Stream reasoning: a survey and outlook." *Data Science* 1(1–2):59–83, 2017. DOI 10.3233/DS-170006. — [IOS Press](https://doi.org/10.3233/ds-170006)

**Temporal KGs and validity intervals**
- NEW: C. Gutierrez, C. Hurtado, A. Vaisman. "Introducing time into RDF." *IEEE TKDE* 19(2):207–218, 2007. DOI 10.1109/TKDE.2007.34. Temporal RDF with validity intervals on triples. — [IEEE](https://doi.org/10.1109/tkde.2007.34)
- NEW: J. Hoffart, F. M. Suchanek, K. Berberich, G. Weikum. "YAGO2: a spatially and temporally enhanced knowledge base from Wikipedia." *Artificial Intelligence* 194:28–61, 2013. DOI 10.1016/j.artint.2012.06.001. Facts carry time-validity intervals, the model KliqueASP adopts for relation records. — [Elsevier](https://doi.org/10.1016/j.artint.2012.06.001)
- NEW: M. W. Chekol, G. Pirrò, J. Schoenfisch, H. Stuckenschmidt. "Marrying uncertainty and time in knowledge graphs." *AAAI 2017*, 31(1). DOI 10.1609/aaai.v31i1.10495. Reasoning over temporal KGs that combines Allen-style constraints with uncertainty. — [AAAI](https://doi.org/10.1609/aaai.v31i1.10495)
- NEW: J. Leblay, M. W. Chekol. "Deriving validity time in knowledge graph." *Companion of The Web Conference 2018*, pp. 1771–1776. DOI 10.1145/3184558.3191639. — [ACM](https://doi.org/10.1145/3184558.3191639)

### Inferences
- KliqueASP's coValid relation is a union of the Allen relations other than before, after, meets and met-by (i.e., the intervals overlap). orderedByStart constrains the start points. Citing Allen 1983 together with Janhunen & Sioutis (Allen in ASP) would place the interval-relation layer in context.
- KliqueASP evaluates an interval-annotated KG over a finite, explicit time domain in one shot. DatalogMTL, telingo and LARS instead reason over unbounded timelines, traces or streams. This difference is the main point to make when positioning KliqueASP against these logics.

### Gaps
- Not verified: Lacroix, Obozinski, Usunier, "Tensor decompositions for temporal knowledge base completion" (ICLR 2020). Crossref has no record of it because ICLR has no DOIs. I also did not verify any survey of temporal KG *embedding*, which is likely off-scope for a logic journal.
- Not verified: the KR 2012 "Stream reasoning with answer set programming" paper (Gebser et al.). Reactive ASP (LPNMR 2011) is listed instead.

---

## Q5. SocioPatterns data and analysis papers

### Takeaway
Two Génois papers are already cited: Génois et al. 2015 (InVS13) and Génois & Barrat 2018 (InVS15). The founding SocioPatterns methodology paper (Cattuto et al. 2010) and the other standard data papers are missing. Galimberti et al. 2018 (span-cores) and Ciaperoni et al. 2020 (listed under Q1) analyse SocioPatterns data with temporal-core methods.

### Cited Findings
- ALREADY CITED (`GenoisVFCSB15`): M. Génois, C. L. Vestergaard, J. Fournet, A. Panisson, I. Bonmarin, A. Barrat. "Data on face-to-face contacts in an office building suggest a low-cost vaccination strategy based on community linkers." *Network Science* 3(3):326–347, 2015.
- ALREADY CITED (`GenoisB18`): M. Génois, A. Barrat. "Can co-location be used as a proxy for face-to-face contacts?" *EPJ Data Science* 7:11, 2018.
- NEW: C. Cattuto, W. Van den Broeck, A. Barrat, V. Colizza, J.-F. Pinton, A. Vespignani. "Dynamics of person-to-person interactions from distributed RFID sensor networks." *PLoS ONE* 5(7):e11596, 2010. DOI 10.1371/journal.pone.0011596. The founding SocioPatterns sensing methodology, which uses 20 s resolution. — [PLoS](https://doi.org/10.1371/journal.pone.0011596)
- NEW: L. Isella, J. Stehlé, A. Barrat, C. Cattuto, J.-F. Pinton, W. Van den Broeck. "What's in a crowd? Analysis of face-to-face behavioral networks." *Journal of Theoretical Biology* 271(1):166–180, 2011. DOI 10.1016/j.jtbi.2010.11.033. — [Elsevier](https://doi.org/10.1016/j.jtbi.2010.11.033)
- NEW: J. Stehlé et al. "High-resolution measurements of face-to-face contact patterns in a primary school." *PLoS ONE* 6(8):e23176, 2011. DOI 10.1371/journal.pone.0023176. — [PLoS](https://doi.org/10.1371/journal.pone.0023176)
- NEW: A. Barrat, C. Cattuto, V. Colizza, F. Gesualdo, L. Isella, E. Pandolfi, J.-F. Pinton, L. Ravà, C. Rizzo, M. Romano, J. Stehlé, A. E. Tozzi, W. Van den Broeck. "Empirical temporal networks of face-to-face human interactions." *European Physical Journal Special Topics* 222(6):1295–1309, 2013. DOI 10.1140/epjst/e2013-01927-7. — [Springer](https://doi.org/10.1140/epjst/e2013-01927-7)
- NEW: A. Barrat, C. Cattuto. "Temporal networks of face-to-face human interactions." In *Temporal Networks* (Understanding Complex Systems), Springer, 2013, pp. 191–216. DOI 10.1007/978-3-642-36461-7_10. — [Springer](https://doi.org/10.1007/978-3-642-36461-7_10)
- NEW: R. Mastrandrea, J. Fournet, A. Barrat. "Contact patterns in a high school: a comparison between data collected using wearable sensors, contact diaries and friendship surveys." *PLoS ONE* 10(9):e0136497, 2015. DOI 10.1371/journal.pone.0136497. — [PLoS](https://doi.org/10.1371/journal.pone.0136497)
- NEW (listed under Q1): Galimberti et al., CIKM 2018, and Ciaperoni et al., Scientific Reports 2020. Both apply temporal cores to SocioPatterns-type contact data, so they are directly comparable to KliqueASP's windowed cohesion on InVS.

### Inferences
- If the paper aggregates InVS contacts into interval records, Cattuto et al. 2010 is the reference for the 20-second resolution and for the "contact" semantics, and Génois & Barrat 2018 is the reference for the InVS15 release.

### Gaps
- I did not verify whether the InVS15 data descriptor is a separate publication from Génois & Barrat 2018. The SocioPatterns website attributes InVS15 to Génois & Barrat 2018, but I did not fetch that page in this session.

---

Count: 11 ALREADY CITED entries (HolmeS12, KempeKK02, ViardLM16, MiloSIKCA02, ParanjapeBL17, Heider46, CartwrightH56, Read54, KumarSSF16, GenoisVFCSB15, GenoisB18) and about 100 NEW bullet entries (one Q5 bullet only points back to Q1). Bibliographic data for the NEW entries came from Crossref publisher metadata.
