# ASP and Declarative/Logic-Based Systems for Graph and Knowledge Graph Analytics (related work for KliqueASP, JLC)

How the entries were checked: bibliographic data (authors, title, venue, year, DOI) come from the Crossref REST API (api.crossref.org, publisher-deposited metadata), queried on 2026-12-08. The DBLP web pages and API were blocked by bot protection (Anubis) during this session, so DBLP could not be used. Each DOI below resolves at https://doi.org/<DOI>. Crossref "year" is the year of first publication. For TPLP papers this can be the online-first year, one year earlier than the issue year (for example, Multi-shot clingo is online 2018, issue TPLP 19(1) 2019). This is flagged where it matters.

Status labels:
- **ALREADY CITED**: the bib key exists in `journal/references.bib` or is used in `11-related.tex`.
- **NEW**: not cited at present.

Important finding about the bib file: `11-related.tex` cites `DBLP:journals/tplp/CalimeriFGIKKLM20` and `DBLP:journals/tplp/AlvianoRF25`, but **neither key appears in `references.bib`** (the bib entry list contains no `DBLP:` keys). These citations will come out as "?" in the PDF unless they are defined somewhere else, such as a second .bib file.

---

## Q1. ASP systems and foundations (clingo/clasp/gringo, DLV, optimization, multi-shot, grounding bottleneck, lazy grounding/compilation, application surveys)

### Takeaway
KliqueASP builds on a mature ASP toolchain: clingo/clasp/gringo, DLV/DLV2/I-DLV and WASP. Optimization and multi-shot solving are standard features of these systems. The grounding bottleneck is an active research area, with three lines of work: lazy grounding (Alpha), compilation of constraints into propagators, and hybrid or body-decoupled grounding. These works support the claim in the paper that the cost of its encodings comes mainly from grounding (for example, all-pairs reachability, triads and the modularity encoding).

### Cited Findings
**Solvers and grounders (clingo / Potassco)**
- ALREADY CITED (GebserKKS19). Gebser, Kaminski, Kaufmann, Schaub. *Multi-shot ASP solving with clingo*. TPLP 19(1), 2019 (online 2018). DOI 10.1017/s1471068418000054. Relevance: the multi-shot API used for incremental and interactive solving. — [Crossref/CUP](https://doi.org/10.1017/s1471068418000054)
- ALREADY CITED (GebserKS12). Gebser, Kaufmann, Schaub. *Conflict-driven answer set solving: From theory to practice*. Artificial Intelligence 187–188, 2012. DOI 10.1016/j.artint.2012.04.001. Relevance: the clasp solving algorithm underlying clingo. — [Elsevier](https://doi.org/10.1016/j.artint.2012.04.001)
- NEW. Gebser, Kaufmann, Kaminski, Ostrowski, Schaub, Schneider. *Potassco: The Potsdam Answer Set Solving Collection*. AI Communications 24(2), 2011. DOI 10.3233/aic-2011-0491. Relevance: the standard citation for the clingo/clasp/gringo suite. — [IOS Press](https://doi.org/10.3233/aic-2011-0491)
- NEW. Gebser, Kaminski, Kaufmann, Lühne, Obermeier, Ostrowski, Romero, Schaub, Schellhorn, Wanko. *The Potsdam Answer Set Solving Collection 5.0*. KI – Künstliche Intelligenz 32, 2018. DOI 10.1007/s13218-018-0528-x. Relevance: describes clingo 5, the version line KliqueASP runs in the browser. — [Springer](https://doi.org/10.1007/s13218-018-0528-x)
- NEW. Gebser, Harrison, Kaminski, Lifschitz, Schaub. *Abstract Gringo*. TPLP 15(4–5), 2015. DOI 10.1017/s1471068415000150. Relevance: formal semantics of the gringo language (aggregates, conditional literals) used by the generated encodings. — [CUP](https://doi.org/10.1017/s1471068415000150)
- NEW. Kaminski, Schaub. *On the Foundations of Grounding in Answer Set Programming*. TPLP 2022 (online). DOI 10.1017/s1471068422000308. Relevance: theory of grounding, relevant to the grounding-size discussion in the evaluation. — [CUP](https://doi.org/10.1017/s1471068422000308)
- NEW. Janhunen, Kaminski, Ostrowski, Schellhorn, Wanko, Schaub. *Clingo goes linear constraints over reals and integers*. TPLP 17(5–6), 2017. DOI 10.1017/s1471068417000242. Relevance: hybrid ASP with numeric constraints, a possible alternative for costs and temporal intervals. — [CUP](https://doi.org/10.1017/s1471068417000242)
- ALREADY CITED: GebserKKS12 (the book *Answer Set Solving in Practice*), AndresKMS12 (unsatisfiability-based optimization in clasp), GebserKS09 (projected enumeration), FaberPL11 (aggregates), AlvianoDR14 (brave and cautious reasoning), GelfondL88 (stable models).

**DLV family and WASP (prior work by M. Alviano)**
- NEW. Leone, Pfeifer, Faber, Eiter, Gottlob, Perri, Scarcello. *The DLV system for knowledge representation and reasoning*. ACM TOCL 7(3), 2006. DOI 10.1145/1149114.1149117. Relevance: the foundational DLV paper. — [ACM](https://doi.org/10.1145/1149114.1149117)
- NEW. Alviano, Calimeri, Dodaro, Fuscà, Leone, Perri, Ricca, Veltri, Zangari. *The ASP System DLV2*. LPNMR 2017, LNCS 10377. DOI 10.1007/978-3-319-61660-5_19. Relevance: the alternative ASP system, co-authored by Alviano. — [Springer](https://doi.org/10.1007/978-3-319-61660-5_19)
- NEW. Calimeri, Fuscà, Perri, Zangari. *I-DLV: The new intelligent grounder of DLV*. Intelligenza Artificiale 11(1), 2017. DOI 10.3233/ia-170104. Relevance: a grounder that competes with gringo. — [IOS Press](https://doi.org/10.3233/ia-170104)
- NEW. Calimeri, Ianni, Pacenza, Perri, Zangari. *ASP-Based Multi-Shot Reasoning via DLV2 with Incremental Grounding*. TPLP 2025 (a conference version appeared at PPDP 2022, DOI 10.1145/3551357.3551371). DOI 10.1017/s1471068425000067. Relevance: incremental grounding for repeated queries, the same pattern as the interactive re-solving in KliqueASP. — [CUP](https://doi.org/10.1017/s1471068425000067)
- NEW. Alviano, Dodaro, Leone, Ricca. *Advances in WASP*. LPNMR 2015, LNCS 9345. DOI 10.1007/978-3-319-23264-5_5. Relevance: an ASP solver by Alviano with core-guided optimization and cautious reasoning. — [Springer](https://doi.org/10.1007/978-3-319-23264-5_5)
- NEW. Alviano, Dodaro. *Anytime answer set optimization via unsatisfiable core shrinking*. TPLP 16(5–6), 2016. DOI 10.1017/s147106841600020x (IJCAI 2017 version: 10.24963/ijcai.2017/666). Relevance: anytime optimization, which applies to costly tasks such as modularity and minimum-cost repairs. — [CUP](https://doi.org/10.1017/s147106841600020x)
- NEW. Alviano, Dodaro, Fiorentino, Previti, Ricca. *Enumeration of Minimal Models and MUSes in WASP*. LPNMR 2022, LNCS 13416. DOI 10.1007/978-3-031-15707-3_3. Relevance: MUS enumeration, connected to the explanations and why-not answers in KliqueASP. — [Springer](https://doi.org/10.1007/978-3-031-15707-3_3)
- NEW. Alviano, Faber. *Aggregates in Answer Set Programming*. KI 32, 2018. DOI 10.1007/s13218-018-0545-9. Relevance: a survey of the aggregates the encodings rely on (s-plex degree bounds, k-core, modularity sums). — [Springer](https://doi.org/10.1007/s13218-018-0545-9)
- NEW. Alviano, Faber, Gebser. *Rewriting recursive aggregates in answer set programming: back to monotonicity*. TPLP 15(4–5), 2015. DOI 10.1017/s1471068415000228. Relevance: recursive aggregates. — [CUP](https://doi.org/10.1017/s1471068415000228)
- NEW. Alviano, Dodaro, Fiorentino, Maratea. *AMO-aware Aggregates in Answer Set Programming*. IJCAI 2024. DOI 10.24963/ijcai.2024/356. Relevance: recent work on aggregate efficiency. — [IJCAI](https://doi.org/10.24963/ijcai.2024/356)

**Language standard and overviews**
- Status unclear: cited in the tex as `DBLP:journals/tplp/CalimeriFGIKKLM20` but missing from the bib. Calimeri, Faber, Gebser, Ianni, Kaminski, Krennwallner, Leone, Maratea, Ricca, Schaub. *ASP-Core-2 Input Language Format*. TPLP 20(2), 2020 (online 2019). DOI 10.1017/s1471068419000450. Note: this paper is the language standard, not a benchmark paper. The sentence "graph problems are standard ASP benchmarks" might be better supported by a competition report. — [CUP](https://doi.org/10.1017/s1471068419000450)
- NEW. Brewka, Eiter, Truszczyński. *Answer set programming at a glance*. CACM 54(12), 2011. DOI 10.1145/2043174.2043195. Relevance: the standard overview of ASP. — [ACM](https://doi.org/10.1145/2043174.2043195)
- NEW. Lifschitz. *Answer Set Programming*. Springer, 2019. DOI 10.1007/978-3-030-24658-7. Relevance: a textbook that uses clingo syntax. — [Springer](https://doi.org/10.1007/978-3-030-24658-7)
- NEW. Niemelä. *Logic programs with stable model semantics as a constraint programming paradigm*. Annals of Mathematics and AI 25, 1999. DOI 10.1023/a:1018930122475. Relevance: a founding paper of ASP whose examples include graph problems such as Hamiltonian cycles. — [Springer](https://doi.org/10.1023/a:1018930122475)
- NEW. Marek, Truszczyński. *Stable Models and an Alternative Logic Programming Paradigm*. In *The Logic Programming Paradigm*, Springer, 1999. DOI 10.1007/978-3-642-60085-2_17. Relevance: the other founding paper of ASP. — [Springer](https://doi.org/10.1007/978-3-642-60085-2_17)
- NEW. Erdem, Gelfond, Leone. *Applications of Answer Set Programming*. AI Magazine 37(3), 2016. DOI 10.1609/aimag.v37i3.2678. Relevance: an applications survey. — [AAAI](https://doi.org/10.1609/aimag.v37i3.2678)
- NEW. Falkner, Friedrich, Schekotihin, Taupe, Teppan. *Industrial Applications of Answer Set Programming*. KI 32, 2018. DOI 10.1007/s13218-018-0548-6. Relevance: an industrial-applications survey. — [Springer](https://doi.org/10.1007/s13218-018-0548-6)

**Grounding bottleneck: lazy grounding, compilation, hybrid grounding**
- NEW. Weinzierl. *Blending Lazy-Grounding and CDNL Search for Answer-Set Solving*. LPNMR 2017, LNCS 10377. DOI 10.1007/978-3-319-61660-5_17. Relevance: the Alpha lazy-grounding solver. — [Springer](https://doi.org/10.1007/978-3-319-61660-5_17)
- NEW. Bogaerts, Weinzierl. *Exploiting Justifications for Lazy Grounding of Answer Set Programs*. IJCAI 2018. DOI 10.24963/ijcai.2018/240. — [IJCAI](https://doi.org/10.24963/ijcai.2018/240)
- NEW. Bomanson, Janhunen, Weinzierl. *Enhancing Lazy Grounding with Lazy Normalization in Answer-Set Programming*. AAAI 2019. DOI 10.1609/aaai.v33i01.33012694. — [AAAI](https://doi.org/10.1609/aaai.v33i01.33012694)
- NEW. Eiter, Kaminski, Weinzierl. *Lazy-Grounding for Answer Set Programs with External Source Access*. IJCAI 2017. DOI 10.24963/ijcai.2017/141. — [IJCAI](https://doi.org/10.24963/ijcai.2017/141)
- NEW. Cuteri, Dodaro, Ricca, Schüller. *Partial Compilation of ASP Programs*. TPLP 19(5–6), 2019. DOI 10.1017/s1471068419000231. — [CUP](https://doi.org/10.1017/s1471068419000231)
- NEW. Cuteri, Dodaro, Ricca, Schüller. *Overcoming the Grounding Bottleneck Due to Constraints in ASP Solving: Constraints Become Propagators*. IJCAI 2020. DOI 10.24963/ijcai.2020/234. Relevance: KliqueASP has large constraint groundings (for example non-adjacency constraints in cliques and triad checks), which this technique targets. — [IJCAI](https://doi.org/10.24963/ijcai.2020/234)
- NEW. Dodaro, Mazzotta, Ricca. *Blending Grounding and Compilation for Efficient ASP Solving*. KR 2024. DOI 10.24963/kr.2024/30. — [KR](https://doi.org/10.24963/kr.2024/30)
- NEW. Beiser, Hecher, Unalan, Woltran. *Bypassing the ASP Bottleneck: Hybrid Grounding by Splitting and Rewriting*. IJCAI 2024. DOI 10.24963/ijcai.2024/360. — [IJCAI](https://doi.org/10.24963/ijcai.2024/360)
- NEW. Besin, Hecher, König, Woltran. *Body-decoupled grounding via reduction: A novel approach on the ASP bottleneck*. Artificial Intelligence, 2026. DOI 10.1016/j.artint.2026.104600. — [Elsevier](https://doi.org/10.1016/j.artint.2026.104600)
- NEW. Besin, Hecher, Woltran. *On the Structural Complexity of Grounding – Tackling the ASP Grounding Bottleneck via Epistemic Programs and Treewidth*. ECAI 2023 (FAIA). DOI 10.3233/faia230277. — [IOS Press](https://doi.org/10.3233/faia230277)

**Temporal and stream ASP (relevant to interval semantics)**
- NEW. Cabalar, Diéguez, Schaub, Schuhmann. *Towards Metric Temporal Answer Set Programming*. TPLP 20(5), 2020. DOI 10.1017/s1471068420000307. Relevance: temporal ASP with metric time; KliqueASP instead encodes time intervals as data. — [CUP](https://doi.org/10.1017/s1471068420000307)
- NEW. Beck, Dao-Tran, Eiter. *LARS: A Logic-based framework for Analytic Reasoning over Streams*. Artificial Intelligence 261, 2018. DOI 10.1016/j.artint.2018.04.003. Relevance: windowed temporal reasoning in an ASP style. — [Elsevier](https://doi.org/10.1016/j.artint.2018.04.003)

### Inferences
- In its "ASP for graph problems" paragraph, the paper could briefly position its grounding-size results (`evaluator_rq5`) against the grounding-bottleneck line (Cuteri et al. 2020; Beiser et al. 2024; Besin et al. 2026). This would show the bottleneck is known and that mitigation techniques exist, which the system does not yet use.
- Citing Potassco 5.0 or Abstract Gringo would justify the specific clingo language features (aggregates, conditional literals, `#minimize`) that the generated programs use.

### Gaps
- DBLP could not be accessed. Page ranges were not collected for most items.
- No published paper documents the clingo WebAssembly build itself. Its usual citation is the Potassco web page or ASP-Chef, which is already cited.

---

## Q2. ASP / logic programming applied to graph problems, network analysis, KGs, ontologies

### Takeaway
Graph problems such as coloring, Hamiltonian cycles and cliques are canonical ASP examples. ASP has been applied to social network analysis only rarely: information diffusion in multi-social networks and link prediction are the main examples. ASP combined with description logics and Datalog± underpins ontology reasoning. No ASP system was found that does interactive, multi-task analytics over typed temporal property graphs, which supports the novelty claim of KliqueASP.

### Cited Findings
- NEW. Marra, Nocera, Ricca, Terracina, Ursino. *Investigating Information Diffusion in a Multi-Social-Network Scenario via Answer Set Programming*. RR 2014, LNCS 8741. DOI 10.1007/978-3-319-11113-1_15. Relevance: ASP applied to social network analysis. — [Springer](https://doi.org/10.1007/978-3-319-11113-1_15)
- NEW. Marra, Ricca, Terracina, Ursino. *Exploiting Answer Set Programming for Handling Information Diffusion in a Multi-Social-Network Scenario*. JELIA 2014, LNCS 8761, pp. 618–627. DOI 10.1007/978-3-319-11558-0_45. A journal version reportedly appeared in Knowledge and Information Systems 48(3), 2016 (DOI not verified). — [Springer](https://doi.org/10.1007/978-3-319-11558-0_45)
- NEW. Güven, Atzmueller. *Applying Answer Set Programming for Knowledge-Based Link Prediction on Social Interaction Networks*. Frontiers in Big Data 2, 2019. DOI 10.3389/fdata.2019.00015. Relevance: ASP that combines network structure with domain knowledge, close in spirit to KliqueASP. — [Frontiers](https://doi.org/10.3389/fdata.2019.00015)
- ALREADY CITED: chu2023supplier and mofatteh2025smart (ASP combined with KGs for specific optimization applications), AhmetajDPS22 (SHACL repairs in ASP, ISWC 2022), the prior KliqueASP CILC paper alviano2026declarative, and DBLP:journals/tplp/AlvianoRF25 (ASP-Chef; this key is missing from the bib, see the top of this file).
- NEW. Eiter, Ianni, Lukasiewicz, Schindlauer, Tompits. *Combining answer set programming with description logics for the Semantic Web*. Artificial Intelligence 172(12–13), 2008. DOI 10.1016/j.artint.2008.04.002. Relevance: dl-programs, the classic way to combine ASP with ontologies. — [Elsevier](https://doi.org/10.1016/j.artint.2008.04.002)
- NEW. Calì, Gottlob, Lukasiewicz, Pieris. *Datalog±: A Family of Languages for Ontology Querying*. Datalog Reloaded 2010, LNCS 6702 (2011). DOI 10.1007/978-3-642-24206-9_20. Relevance: the foundation of Vadalog-style KG reasoning. — [Springer](https://doi.org/10.1007/978-3-642-24206-9_20)
- NEW. Yang, Ishay, Lee. *NeurASP: Embracing Neural Networks into Answer Set Programming*. IJCAI 2020. DOI 10.24963/ijcai.2020/243. Relevance: optional, for a neuro-symbolic outlook. — [IJCAI](https://doi.org/10.24963/ijcai.2020/243)
- NEW. Hogan et al. (18 authors). *Knowledge Graphs*. ACM Computing Surveys 54(4), 2021. DOI 10.1145/3447772. Relevance: the standard KG survey, covering deductive and inductive KG analytics and property graphs. — [ACM](https://doi.org/10.1145/3447772)

**Explanations in ASP (complements FandinnoS19, which is already cited)**
- NEW. Cabalar, Fandinno, Muñiz. *A System for Explainable Answer Set Programming* (xclingo). ICLP 2020 Technical Communications, EPTCS 325. DOI 10.4204/eptcs.325.19. — [EPTCS](https://doi.org/10.4204/eptcs.325.19)
- NEW. Pontelli, Son, Elkhatib. *Justifications for logic programs under answer set semantics*. TPLP 9(1), 2009. DOI 10.1017/s1471068408003633. — [CUP](https://doi.org/10.1017/s1471068408003633)
- NEW. Trieu, Son, Balduccini. *exp(ASPc): Explaining ASP Programs with Choice Atoms and Constraint Rules*. ICLP 2021 TC, EPTCS 345. DOI 10.4204/eptcs.345.28. — [EPTCS](https://doi.org/10.4204/eptcs.345.28)
- NEW. Arias, Carro, Chen, Gupta. *Justifications for Goal-Directed Constraint Answer Set Programming* (s(CASP)). ICLP 2020 TC, EPTCS 325. DOI 10.4204/eptcs.325.12. — [EPTCS](https://doi.org/10.4204/eptcs.325.12)
- NEW, same author. Alviano, Hahn, Sabuncu, Weichelt. *Answer Set Explanations via Preferred Unit-Provable Unsatisfiable Subsets*. LPNMR 2024, LNCS. DOI 10.1007/978-3-031-74209-5_15. Relevance: Alviano's own work on explaining answer sets, directly relevant to the explanation section. — [Springer](https://doi.org/10.1007/978-3-031-74209-5_15)
- NEW. Eiter, Geibinger. *A Sequent Calculus for Answer Set Entailment*. IJCAI 2025. DOI 10.24963/ijcai.2025/497. Relevance: certifying or explaining cautious consequences. — [IJCAI](https://doi.org/10.24963/ijcai.2025/497)

### Inferences
- The "ASP for graph problems" paragraph currently cites only benchmarks and textbooks. Adding Niemelä 1999 (graph problems as the origin of the ASP paradigm) and Marra et al. 2014 / Güven & Atzmueller 2019 (ASP for SNA) would show that SNA with ASP exists but has been limited to a single task.
- xclingo, exp(ASPc) and s(CASP) justifications are generic justification systems. KliqueASP's task-specific, certifying explanations can be set against them.

### Gaps
- No peer-reviewed work was found that does community detection or modularity maximization in ASP. A search returned only CP/ILP approaches. This supports a novelty claim for the exact modularity encoding, but the evidence is the absence of search results, not proof.
- No ASP work specific to s-plexes, k-cores or signed triads was found.

---

## Q3. Datalog-based KG reasoning and graph analytics engines

### Takeaway
Datalog engines support recursion and aggregates over graphs at scale: Vadalog (KG reasoning with Datalog±, including temporal and parallel versions), Soufflé, LogicBlox, BigDatalog/DeALS/RaSQL, SociaLite, Myria, RDFox, VLog, Nemo and RecStep. They target polynomial (mostly stratified) computations such as reachability, PageRank-style fixpoints and shortest paths. They do not provide the NP-hard search with optimization and brave/cautious reasoning that KliqueASP needs for cliques, s-plexes, modularity, repairs and counterfactuals. This is the main point of contrast.

### Cited Findings
- NEW. Bellomarini, Sallinger, Gottlob. *The Vadalog System: Datalog-based Reasoning for Knowledge Graphs*. PVLDB 11(9), 2018. DOI 10.14778/3213880.3213888. — [VLDB](https://doi.org/10.14778/3213880.3213888)
- NEW. Bellomarini, Gottlob, Pieris, Sallinger. *Swift Logic for Big Data and Knowledge Graphs*. IJCAI 2017. DOI 10.24963/ijcai.2017/1. Relevance: warded Datalog± as a KG language. — [IJCAI](https://doi.org/10.24963/ijcai.2017/1)
- NEW. Bellomarini, Blasi, Nissl, Sallinger. *The Temporal Vadalog System: Temporal Datalog-Based Reasoning*. TPLP 2025. DOI 10.1017/s1471068425000018. Relevance: temporal KG reasoning with DatalogMTL, the closest Datalog counterpart to KliqueASP's interval semantics. — [CUP](https://doi.org/10.1017/s1471068425000018)
- NEW. Bellomarini, Benedetto, Brandetti, Sallinger, Vlad. *The Vadalog Parallel System: Distributed Reasoning with Datalog+/-*. PVLDB 17, 2024. DOI 10.14778/3704965.3704970. — [VLDB](https://doi.org/10.14778/3704965.3704970)
- NEW. Bellomarini, Benedetti, Gentili, Magnanimi, Sallinger. *KG-Roar: Interactive Datalog-Based Reasoning on Virtual Knowledge Graphs*. PVLDB 16(12), 2023. DOI 10.14778/3611540.3611609. Relevance: interactive logic-based KG exploration, very close in goal to KliqueASP. — [VLDB](https://doi.org/10.14778/3611540.3611609)
- NEW. Jordan, Scholz, Subotić. *Soufflé: On Synthesis of Program Analyzers*. CAV 2016, LNCS 9780. DOI 10.1007/978-3-319-41540-6_23. — [Springer](https://doi.org/10.1007/978-3-319-41540-6_23)
- NEW. Aref, ten Cate, Green, Kimelfeld, Olteanu, Pasalic, Veldhuizen, Washburn. *Design and Implementation of the LogicBlox System*. SIGMOD 2015. DOI 10.1145/2723372.2742796. — [ACM](https://doi.org/10.1145/2723372.2742796)
- NEW. Shkapsky, Yang, Interlandi, Chiu, Condie, Zaniolo. *Big Data Analytics with Datalog Queries on Spark* (BigDatalog). SIGMOD 2016. DOI 10.1145/2882903.2915229. — [ACM](https://doi.org/10.1145/2882903.2915229)
- NEW. Shkapsky, Yang, Zaniolo. *Optimizing recursive queries with monotonic aggregates in DeALS*. ICDE 2015. DOI 10.1109/icde.2015.7113340. Relevance: aggregates in recursion for graph algorithms. — [IEEE](https://doi.org/10.1109/icde.2015.7113340)
- NEW. Gu, Watanabe, Mazza, Shkapsky, Yang, Ding, Zaniolo. *RaSQL: Greater Power and Performance for Big Data Analytics with Recursive-aggregate-SQL on Spark*. SIGMOD 2019. DOI 10.1145/3299869.3324959. — [ACM](https://doi.org/10.1145/3299869.3324959)
- NEW. Ross, Sagiv. *Monotonic Aggregation in Deductive Databases*. PODS 1992 (journal version JCSS 54(1), 1997, DOI 10.1006/jcss.1997.1453). DOI 10.1145/137097.137852. Relevance: the foundation for aggregates in recursion. — [ACM](https://doi.org/10.1145/137097.137852)
- NEW. Seo, Guo, Lam. *SociaLite: Datalog extensions for efficient social network analysis*. ICDE 2013. DOI 10.1109/icde.2013.6544832. Relevance: Datalog for SNA, the closest Datalog counterpart to KliqueASP's SNA tasks. — [IEEE](https://doi.org/10.1109/icde.2013.6544832)
- NEW. Seo, Guo, Lam. *SociaLite: An Efficient Graph Query Language Based on Datalog*. IEEE TKDE 27(7), 2015. DOI 10.1109/tkde.2015.2405562. — [IEEE](https://doi.org/10.1109/tkde.2015.2405562)
- NEW. Seo, Park, Shin, Lam. *Distributed SociaLite: A Datalog-Based Language for Large-Scale Graph Analysis*. PVLDB 6(14), 2013. DOI 10.14778/2556549.2556572. — [VLDB](https://doi.org/10.14778/2556549.2556572)
- NEW. Halperin et al. *Demonstration of the Myria big data management service*. SIGMOD 2014. DOI 10.1145/2588555.2594530. — [ACM](https://doi.org/10.1145/2588555.2594530)
- NEW. Moustafa, Papavasileiou, Yocum, Deutsch. *Datalography: Scaling Datalog Graph Analytics on Graph Processing Systems*. IEEE BigData 2016. DOI 10.1109/bigdata.2016.7840589. — [IEEE](https://doi.org/10.1109/bigdata.2016.7840589)
- NEW. Fan, Zhu, Zhang, Albarghouthi, Koutris, Patel. *Scaling-up in-memory Datalog processing: observations and techniques* (RecStep). PVLDB 12(6), 2019. DOI 10.14778/3311880.3311886. — [VLDB](https://doi.org/10.14778/3311880.3311886)
- NEW. Aberger, Tu, Olukotun, Ré. *EmptyHeaded: A Relational Engine for Graph Processing*. SIGMOD 2016 (also ACM TODS 2017, DOI 10.1145/3129246). DOI 10.1145/2882903.2915213. Relevance: Datalog-like graph pattern (motif) queries using worst-case optimal joins. — [ACM](https://doi.org/10.1145/2882903.2915213)
- NEW. Nenov, Piro, Motik, Horrocks, Wu, Banerjee. *RDFox: A Highly-Scalable RDF Store*. ISWC 2015, LNCS 9367. DOI 10.1007/978-3-319-25010-6_1. — [Springer](https://doi.org/10.1007/978-3-319-25010-6_1)
- NEW. Carral, Dragoste, González, Jacobs, Krötzsch, Urbani. *VLog: A Rule Engine for Knowledge Graphs*. ISWC 2019, LNCS 11779. DOI 10.1007/978-3-030-30796-7_2. — [Springer](https://doi.org/10.1007/978-3-030-30796-7_2)
- NEW. Ivliev, Gerlach, Meusel, Steinberg, Krötzsch. *Nemo: Your Friendly and Versatile Rule Reasoning Toolkit*. KR 2024. DOI 10.24963/kr.2024/70. Relevance: Nemo is a Datalog engine with a WebAssembly/browser version, which makes it a direct comparison for in-browser deployment. — [KR](https://doi.org/10.24963/kr.2024/70)
- NEW. Maier, Tekle, Kifer, Warren. *Datalog: concepts, history, and outlook*. In *Declarative Logic Programming*, ACM Books, 2018. DOI 10.1145/3191315.3191317. — [ACM](https://doi.org/10.1145/3191315.3191317)
- NEW. Wałęga, Cuenca Grau, Kaminski, Kostylev. *DatalogMTL: Computational Complexity and Expressive Power*. IJCAI 2019. DOI 10.24963/ijcai.2019/261. Relevance: temporal Datalog over intervals. — [IJCAI](https://doi.org/10.24963/ijcai.2019/261)
- NEW. Wałęga, Tena Cucala, Kostylev, Cuenca Grau. *DatalogMTL with Negation Under Stable Models Semantics*. KR 2021. DOI 10.24963/kr.2021/58. Relevance: combines temporal intervals with stable models, the theoretical meeting point of KliqueASP's temporal and ASP sides. — [KR](https://doi.org/10.24963/kr.2021/58)
- NEW. Hu, Urbani, Motik, Horrocks. *Datalog Reasoning over Compressed RDF Knowledge Bases*. CIKM 2019. DOI 10.1145/3357384.3358147. — [ACM](https://doi.org/10.1145/3357384.3358147)

### Inferences
- A short paragraph, "Datalog engines for graph and KG analytics", would contrast stratified Datalog with aggregates (SociaLite, BigDatalog, Vadalog, Nemo) against KliqueASP's need for guess-and-check, optimization and brave/cautious reasoning. That need justifies choosing ASP over Datalog.
- KG-Roar (interactive) and Temporal Vadalog (temporal) are the strongest "closest work" candidates from the Datalog side.

### Gaps
- Logica (Google's Datalog-to-SQL language) has no peer-reviewed system paper found in Crossref. The only hit was an AAMAS 2026 paper, *Logical Robots: Declarative Multi-Agent Programming in Logica* (DOI 10.65109/ukvj1021), which is not about graph analytics. If cited, Logica would need a URL citation to its GitHub or blog.
- No DLV-based graph analytics system for property graphs was found.

---

## Q4. Graph query languages, property-graph models, temporal graph models/QLs, Neo4j GDS

### Takeaway
The property-graph ecosystem is now standardized: Cypher, then G-CORE, then GQL and SQL/PGQ (ISO 2023/2024), with PG-Schema and PG-Keys for schemas and constraints. Temporal property-graph models exist, such as T-GQL over Neo4j, TGraph and the Temporal Graph Algebra, Gradoop's TPGM, and Temporal RPQs. These systems provide pattern matching and paths. None of them provides NP-hard cohesive-subgraph search, optimization, repairs or counterfactual explanations in one declarative layer.

### Cited Findings
- ALREADY CITED: MendelzonW95 (RPQs), AnglesABHRV17 (*Foundations of Modern Query Languages for Graph Databases*, ACM CSUR 50(5), 2017, DOI 10.1145/3104031), Angles18 (*The Property Graph Database Model*, AMW 2018), KnublauchK17 (SHACL).
- NEW. Francis, Green, Guagliardo, Libkin, Lindaaker, Marsault, Plantikow, Rydberg, Selmer, Taylor. *Cypher: An Evolving Query Language for Property Graphs*. SIGMOD 2018. DOI 10.1145/3183713.3190657. — [ACM](https://doi.org/10.1145/3183713.3190657)
- NEW. Angles, Arenas, Barceló, Boncz, Fletcher, Gutierrez, Lindaaker, Paradies, Plantikow, Sequeda, van Rest, Voigt. *G-CORE: A Core for Future Graph Query Languages*. SIGMOD 2018. DOI 10.1145/3183713.3190654. — [ACM](https://doi.org/10.1145/3183713.3190654)
- NEW. Deutsch, Francis, Green, Hare, Li, Libkin, Lindaaker, Marsault, Martens, Michels, Murlak, Plantikow, Selmer, van Rest, Voigt, Vrgoč, Wu, Zemke. *Graph Pattern Matching in GQL and SQL/PGQ*. SIGMOD 2022. DOI 10.1145/3514221.3526057. — [ACM](https://doi.org/10.1145/3514221.3526057)
- NEW. Angles, Bonifati, Dumbrava, Fletcher, Green, Hidders, Li, Libkin, Marsault, Martens, Murlak, Plantikow, Savković, Schmidt, Sequeda, Staworko, Tomaszuk, Voigt, Vrgoč, Wu, Živković. *PG-Schema: Schemas for Property Graphs*. Proc. ACM Manag. Data (SIGMOD) 1(2), 2023. DOI 10.1145/3589778. Relevance: a schema language for typed nodes and edges, the closest standard to KliqueASP's typed-node and edge-record schema. — [ACM](https://doi.org/10.1145/3589778)
- NEW. Angles et al. (17 authors). *PG-Keys: Keys for Property Graphs*. SIGMOD 2021. DOI 10.1145/3448016.3457561. Relevance: property-graph integrity constraints, to compare with KliqueASP's integrity layer (which follows SHACL). — [ACM](https://doi.org/10.1145/3448016.3457561)
- NEW. Bonifati, Fletcher, Voigt, Yakovets. *Querying Graphs*. Synthesis Lectures on Data Management, Morgan & Claypool/Springer, 2018. DOI 10.1007/978-3-031-01864-0. — [Springer](https://doi.org/10.1007/978-3-031-01864-0)
- NEW. Wood. *Query languages for graph databases*. SIGMOD Record 41(1), 2012. DOI 10.1145/2206869.2206879. — [ACM](https://doi.org/10.1145/2206869.2206879)
- NEW. Debrouvier, Parodi, Perazzo, Soliani, Vaisman. *A model and query language for temporal graph databases* (T-GQL). VLDB Journal 30(5):825–858, 2021. DOI 10.1007/s00778-021-00675-4. Relevance: interval-timestamped property graphs and temporal path semantics implemented on Neo4j, the most directly comparable temporal model. — [Springer](https://doi.org/10.1007/s00778-021-00675-4)
- NEW. Moffitt, Stoyanovich. *Temporal Graph Algebra*. DBPL 2017. DOI 10.1145/3122831.3122838. Relevance: TGraph and interval-based evolving property graphs. — [ACM](https://doi.org/10.1145/3122831.3122838)
- NEW. Arenas, Bahamondes, Aghasadeghi, Stoyanovich. *Temporal Regular Path Queries*. ICDE 2022. DOI 10.1109/icde53745.2022.00226. Relevance: a formal temporal path language, related to KliqueASP's temporal typed paths. — [IEEE](https://doi.org/10.1109/icde53745.2022.00226)
- NEW. Rost, Gomez, Täschner, Fritzsche, Schons, Christ, Adameit, Junghanns, Rahm. *Distributed temporal graph analytics with GRADOOP*. VLDB Journal 31, 2022 (online 2021). DOI 10.1007/s00778-021-00667-4. Relevance: the temporal property graph model (TPGM) with valid-time intervals and declarative operators. — [Springer](https://doi.org/10.1007/s00778-021-00667-4)
- NEW. Junghanns, Kießling, Teichmann, Gómez, Petermann, Rahm. *Declarative and distributed graph analytics with GRADOOP*. PVLDB 11(12), 2018. DOI 10.14778/3229863.3236246. — [VLDB](https://doi.org/10.14778/3229863.3236246)
- NEW. Hodler, Needham. *Graph Data Science Using Neo4j*. In *Massive Graph Analytics* (Bader, ed.), CRC/Chapman & Hall, 2022. DOI 10.1201/9781003033707-20. Relevance: a citable source for Neo4j GDS (Louvain, k-core, triangle counts and similar algorithms), which are procedural rather than declarative or explainable. — [CRC](https://doi.org/10.1201/9781003033707-20)
- NEW. Vrgoč et al. *MillenniumDB: A Multi-modal, Multi-model Graph Database*. SIGMOD Companion 2024. DOI: truncated in the Crossref output and not verified. Relevance: optional.

### Inferences
- The current "Graph queries and constraints" paragraph could add Cypher/GQL (Deutsch et al. 2022), PG-Schema and PG-Keys as the standards for typed property graphs and their constraints, and T-GQL, Gradoop TPGM and Temporal RPQs for temporal semantics. This would support the paper's claim that "path query engines do not provide temporal semantics and counterfactual edits": T-GQL and TRPQ do provide temporal paths but not counterfactuals or optimization, so the claim should be narrowed accordingly.

### Gaps
- The ISO GQL standard (ISO/IEC 39075:2024) and SQL/PGQ (ISO/IEC 9075-16:2023) were not verified on iso.org in this session.
- The Neo4j GDS documentation URL was not fetched.

---

## Q5. CP / ILP / SAT / MaxSAT as declarative engines for graph analytics

### Takeaway
CP, MaxSAT and ILP are established declarative alternatives for cliques, community detection and modularity. Examples are Régin's CP maximum clique, MaxSAT-based branch and bound for maximum clique, CP-based constrained community detection, and column generation for exact modularity (already cited). Unlike ASP, they have no built-in recursion or reachability, and no brave/cautious consequences.

### Cited Findings
- ALREADY CITED: AloiseCCPHP10 (*Column generation algorithms for exact modularity maximization in networks*, Phys. Rev. E 82, 2010, DOI 10.1103/physreve.82.046112), BrandesDGGHNW08, GrotschelW89.
- NEW. Régin. *Using Constraint Programming to Solve the Maximum Clique Problem*. CP 2003, LNCS 2833. DOI 10.1007/978-3-540-45193-8_43. — [Springer](https://doi.org/10.1007/978-3-540-45193-8_43)
- NEW. Li, Quan. *An Efficient Branch-and-Bound Algorithm Based on MaxSAT for the Maximum Clique Problem*. AAAI 2010. DOI 10.1609/aaai.v24i1.7536. — [AAAI](https://doi.org/10.1609/aaai.v24i1.7536)
- NEW. McCreesh, Prosser, Simpson, Trimble. *On Maximum Weight Clique Algorithms, and How They Are Evaluated*. CP 2017, LNCS 10416. DOI 10.1007/978-3-319-66158-2_14. Relevance: compares CP, MaxSAT and dedicated solvers for weighted clique. — [Springer](https://doi.org/10.1007/978-3-319-66158-2_14)
- NEW. Ganji, Bailey, Stuckey. *A Declarative Approach to Constrained Community Detection*. CP 2017, LNCS 10416. DOI 10.1007/978-3-319-66158-2_31. Relevance: the closest declarative (CP/MiniZinc) counterpart to KliqueASP's community and modularity tasks. — [Springer](https://doi.org/10.1007/978-3-319-66158-2_31)
- NEW. de Santiago, Lamb. *Exact computational solution of Modularity Density Maximization by effective column generation*. Computers & Operations Research 86, 2017. DOI 10.1016/j.cor.2017.04.013. — [Elsevier](https://doi.org/10.1016/j.cor.2017.04.013)
- NEW. Guns, Nijssen, De Raedt. *Itemset mining: A constraint programming perspective*. Artificial Intelligence 175(12–13), 2011. DOI 10.1016/j.artint.2011.05.002. Relevance: the declarative-mining paradigm that KliqueASP's motif and pattern tasks parallel. — [Elsevier](https://doi.org/10.1016/j.artint.2011.05.002)
- NEW. Guns. *Declarative pattern mining using constraint programming*. Constraints 20(4), 2015. DOI 10.1007/s10601-015-9220-z. — [Springer](https://doi.org/10.1007/s10601-015-9220-z)
- NEW. Eiter, Geibinger, Musliu, Oetsch, Kaminski. *ASP-FZN: A Translation-Based Constraint Answer Set Solver*. TPLP 2025. DOI 10.1017/s1471068425100264. Relevance: a bridge between ASP and CP/MiniZinc. — [CUP](https://doi.org/10.1017/s1471068425100264)

### Inferences
- One sentence would be enough: "CP, MaxSAT and ILP formulations exist for maximum clique (Régin 2003; Li & Quan 2010), community detection (Ganji et al. 2017) and modularity (Aloise et al. 2010). Each addresses one task, whereas the system uses a single ASP layer for search, recursion (reachability) and brave/cautious reasoning across tasks."

### Gaps
- No peer-reviewed SAT encoding paper specific to graph coloring was verified as a strong citation. The Crossref hits (Velev ICCAD 2007, DOI 10.1109/iccad.2007.4397256) are only marginal.

---

## Q6. Prior work by the authors (Alviano, Bilotta, Sestito)

### Takeaway
The only joint paper by all three authors found is the CILC predecessor, which is already cited. Alviano's ASP-Chef line (TPLP 2025, already cited, plus KR 2024 and IJCAI 2024 demos) and his work on explanations, optimization and aggregates are the relevant self-citations. Searches for Bilotta and Sestito returned no other KG/ASP publications.

### Cited Findings
- ALREADY CITED (alviano2026declarative). Alviano, Bilotta, Sestito. *A Declarative Framework for Constrained Clique Detection in Heterogeneous Knowledge Graphs via ASP*. CILC 2025, CEUR-WS Vol-4244, paper 16, 2026. Content: a browser-based framework for interactive 3D KG exploration with ASP clique detection, evaluated on a KG of the history of Italian psychology with 335 nodes and 1,365 edges. — [CEUR-WS](https://ceur-ws.org/Vol-4244/paper16.pdf). Note: the bib entry has no journal, booktitle or volume field, only a URL. Consider adding `booktitle` (CILC 2025), `series` (CEUR Workshop Proceedings) and `volume` (4244).
- ALREADY CITED (DBLP:journals/tplp/AlvianoRF25), but the key is **missing from references.bib**: ASP-Chef in TPLP 2025.
- NEW. Alviano, Rodriguez Reiners. *ASP Chef: Draw and Expand*. KR 2024. DOI 10.24963/kr.2024/68. Relevance: graph drawing and visualization in ASP-Chef, close to KliqueASP's graph view. — [KR](https://doi.org/10.24963/kr.2024/68)
- NEW. Alviano, Macrì, Rodriguez Reiners. *ASP Chef Chats with Large Language Models*. IJCAI 2024 (demo). DOI 10.24963/ijcai.2024/1247. — [IJCAI](https://doi.org/10.24963/ijcai.2024/1247)
- NEW. Alviano, Guarasci. *Symbolic Analysis and LLM-Guided Debugging of Digital Twin Models with ASP Chef and DTDL*. Information (MDPI) 17(5), 2026. DOI 10.3390/info17050506. Relevance: ASP analysis of typed graph-like models (DTDL), configured declaratively. — [MDPI](https://doi.org/10.3390/info17050506)
- NEW. Rodriguez Reiners, Tarzariol, Alviano, Borroto Santana, Schekotihin. *ALM–ASP: A Functional Agentic Architecture for Answer Set Programming*. KR 2026. DOI 10.24963/kr.2026/103. — [KR](https://doi.org/10.24963/kr.2026/103)
- NEW. Alviano, Hahn, Sabuncu, Weichelt. *Answer Set Explanations via Preferred Unit-Provable Unsatisfiable Subsets*. LPNMR 2024. DOI 10.1007/978-3-031-74209-5_15. — [Springer](https://doi.org/10.1007/978-3-031-74209-5_15)
- The WASP, DLV2, aggregates and optimization papers by Alviano are listed under Q1.
- Search result: Crossref and web searches for "Bilotta Sestito knowledge graph" and "Pierpaolo Sestito" returned no other relevant work. The only Bilotta hits were unrelated (chaos and Chua's circuit work). — [web search summary pointing to CEUR Vol-4244](https://ceur-ws.org/Vol-4244/paper16.pdf)

### Inferences
- *ASP Chef: Draw and Expand* (KR 2024) should probably sit next to the ASP-Chef TPLP citation in the "ASP in the browser" paragraph, because it already renders graphs from answer sets.

### Gaps
- Without DBLP, Bilotta's and Sestito's complete publication lists could not be checked. A manual DBLP check is recommended.
- The KAIS 2016 journal version of Marra et al. (Q2) does not have a verified DOI.
