# Related work: reasoning across optimal solutions, possible worlds and provenance scenarios (KliqueASP, JLC)

Method note: the paper's current citations were taken from `journal/references.bib` and `journal/sections/11-related.tex` / `07-worlds.tex`. DBLP could not be queried (the site sent a bot-check page to automated requests), so the bibliographic data below was checked against the **Crossref API** (publisher metadata). Each DOI link resolves to the publisher page. Two entries (ProbLog 2007, LP^MLN 2016) have no Crossref DOI and are marked **UNVERIFIED** (written from memory, check before use).
Status: **ALREADY CITED** = key present in references.bib; **NEW** = not in the bib.

## Q1. Brave/cautious reasoning, optimal answer sets, enumeration, navigation, counting

### Takeaway
The paper cites only AlvianoDR14 (cautious consequences), GebserKS09 (projected enumeration) and AndresKMS12 (core-guided optimisation). It lacks the source of weak constraints and of the Delta_2^p/Theta_2^p complexity results that its "Theta_2^p computation" claim rests on (Buccafurri-Leone-Rullo; Krentel; Wagner; Dantsin et al.). It also lacks the newer cautious-reasoning algorithms (Alviano et al. 2018, 2023) and the work on diverse solutions, answer-set navigation and counting, which are the nearest alternatives to the paper's union/intersection-of-optima and pair-probe approach.

### Cited Findings
- **ALREADY CITED** - M. Alviano, C. Dodaro, F. Ricca. "Anytime Computation of Cautious Consequences in Answer Set Programming." TPLP 14(4-5), 2014 (key AlvianoDR14). Basis for brave/cautious terminology. (in bib)
- **ALREADY CITED** - M. Gebser, B. Kaufmann, T. Schaub. "Solution Enumeration for Projected Boolean Search Problems." CPAIOR 2009 (key GebserKS09). This is #project. (in bib)
- **ALREADY CITED** - B. Andres, B. Kaufmann, O. Matheis, T. Schaub. "Unsatisfiability-based optimization in clasp." ICLP TC 2012 (AndresKMS12). (in bib)
- **ALREADY CITED** - T. Eiter, G. Gottlob. "On the computational cost of disjunctive logic programming: Propositional case." AMAI 1995 (EiterG95). (in bib)
- **NEW** - F. Buccafurri, N. Leone, P. Rullo. "Enhancing Disjunctive Datalog by Constraints." IEEE TKDE 12(5):845-860, 2000. DOI 10.1109/69.877512. Introduces weak constraints and gives the complexity of brave/cautious reasoning over optimal models (Delta_2^p / Delta_3^p levels). This is the reference for the optimality-aware brave/cautious notions the paper uses. — [Crossref/IEEE](https://doi.org/10.1109/69.877512)
- **NEW** - F. Buccafurri, N. Leone, P. Rullo. "Strong and Weak Constraints in Disjunctive Datalog." LPNMR 1997, LNCS 1265, pp. 2-17. DOI 10.1007/3-540-63255-7_2. The conference precursor of the TKDE paper. — [Springer](https://doi.org/10.1007/3-540-63255-7_2)
- **NEW** - E. Dantsin, T. Eiter, G. Gottlob, A. Voronkov. "Complexity and Expressive Power of Logic Programming." ACM Computing Surveys 33(3):374-425, 2001. DOI 10.1145/502807.502810. The standard survey of complexity results for brave/cautious reasoning. — [ACM](https://doi.org/10.1145/502807.502810)
- **NEW** - M. W. Krentel. "The Complexity of Optimization Problems." STOC 1986, pp. 69-76. DOI 10.1145/12130.12138. Places optimisation-value problems in FP^NP[log]. It supports the claim that three optimisation calls decide the pair status. — [ACM](https://doi.org/10.1145/12130.12138)
- **NEW** - K. W. Wagner. "Bounded Query Classes." SIAM J. Computing 19(5):833-846, 1990. DOI 10.1137/0219058. The standard reference for Theta_2^p = P^NP[log]. — [SIAM](https://doi.org/10.1137/0219058)
- **NEW** - N. Leone, G. Pfeifer, W. Faber, T. Eiter, G. Gottlob, S. Perri, F. Scarcello. "The DLV System for Knowledge Representation and Reasoning." ACM TOCL 7(3):499-562, 2006. DOI 10.1145/1149114.1149117. Covers weak constraints and brave/cautious query modes in DLV. — [ACM](https://doi.org/10.1145/1149114.1149117)
- **NEW** - M. Alviano, C. Dodaro, M. Jarvisalo, M. Maratea, A. Previti. "Cautious Reasoning in ASP via Minimal Models and Unsatisfiable Cores." TPLP 18(3-4):319-336, 2018. DOI 10.1017/S1471068418000145. A successor of AlvianoDR14 for cautious consequences. — [CUP](https://doi.org/10.1017/s1471068418000145)
- **NEW** - M. Alviano, C. Dodaro, S. Fiorentino, A. Previti, F. Ricca. "ASP and Subset Minimality: Enumeration, Cautious Reasoning and MUSes." Artificial Intelligence 320:103931, 2023. DOI 10.1016/j.artint.2023.103931. Recent work on enumeration and cautious reasoning. — [Elsevier](https://doi.org/10.1016/j.artint.2023.103931)
- **NEW** - M. Alviano, C. Dodaro. "Unsatisfiable Core Analysis and Aggregates for Optimum Stable Model Search." Fundamenta Informaticae 176(3-4):271-297, 2020. DOI 10.3233/FI-2020-1974. Covers optimum search, which the probes call three times. — [IOS](https://doi.org/10.3233/fi-2020-1974)
- **NEW** - T. Eiter, E. Erdem, H. Erdogan, M. Fink. "Finding Similar/Diverse Solutions in Answer Set Programming." TPLP 13(3):303-359, 2013 (Crossref issue date; first online 2011). DOI 10.1017/S1471068411000548. Conference version: ICLP 2009, LNCS 5649, pp. 342-356, DOI 10.1007/978-3-642-02846-5_29. Diverse solutions are an alternative to full enumeration of optima. — [CUP](https://doi.org/10.1017/s1471068411000548)
- **NEW** - G. Brewka, J. Delgrande, J. Romero, T. Schaub. "asprin: Customizing Answer Set Preferences without a Headache." AAAI 2015. DOI 10.1609/aaai.v29i1.9398. Extended version: "A General Framework for Preferences in Answer Set Programming." AIJ 325:104023, 2023, DOI 10.1016/j.artint.2023.104023. Optimal-model enumeration under general preferences. — [AAAI](https://doi.org/10.1609/aaai.v29i1.9398), [Elsevier](https://doi.org/10.1016/j.artint.2023.104023)
- **NEW** - J. K. Fichte, S. A. Gaggl, D. Rusovac. "Rushing and Strolling among Answer Sets - Navigation Made Easy." AAAI 2022, 36(5):5651-5659. DOI 10.1609/aaai.v36i5.20506. Faceted navigation, where facets are brave-but-not-cautious atoms. This matches the paper's "brave only" category. — [AAAI](https://doi.org/10.1609/aaai.v36i5.20506)
- **NEW** - C. Alrabbaa, S. Rudolph, L. Schweizer. "Faceted Answer-Set Navigation." RuleML+RR 2018, LNCS 11092, pp. 211-225. DOI 10.1007/978-3-319-99906-7_14. The origin of the faceted navigation idea based on brave and cautious consequences. — [Springer](https://doi.org/10.1007/978-3-319-99906-7_14)
- **NEW** - J. K. Fichte, S. A. Gaggl, M. Hecher, D. Rusovac. "IASCAR: Incremental Answer Set Counting by Anytime Refinement." TPLP 24(3):505-532, 2024. DOI 10.1017/S1471068424000036. LPNMR 2022 version: DOI 10.1007/978-3-031-15707-3_17. Counting under facets. — [CUP](https://doi.org/10.1017/s1471068424000036)
- **NEW** - J. K. Fichte, M. Hecher, M. A. Nadeem. "Plausibility Reasoning via Projected Answer Set Counting - A Hybrid Approach." IJCAI 2022, pp. 2620-2626. DOI 10.24963/ijcai.2022/363. Grades atoms by the fraction of answer sets containing them, a quantitative refinement of the brave/cautious classification. — [IJCAI](https://doi.org/10.24963/ijcai.2022/363)
- **NEW** - J. K. Fichte, M. Hecher. "Treewidth and Counting Projected Answer Sets." LPNMR 2019, LNCS 11481, pp. 105-119. DOI 10.1007/978-3-030-20528-7_9. — [Springer](https://doi.org/10.1007/978-3-030-20528-7_9)
- **NEW** - M. Kabir, F. Everardo, A. Shukla, M. Hecher, J. K. Fichte, K. S. Meel. "ApproxASP - a Scalable Approximate Answer Set Counter." AAAI 2022, 36(5):5755-5764. DOI 10.1609/aaai.v36i5.20518. — [AAAI](https://doi.org/10.1609/aaai.v36i5.20518)
- **NEW (optional, background)** - G. Brewka, T. Eiter, M. Truszczynski. "Answer Set Programming at a Glance." CACM 54(12):92-103, 2011. DOI 10.1145/2043174.2043195. — [ACM](https://doi.org/10.1145/2043174.2043195)
- **NEW (optional, background)** - T. Eiter, G. Ianni, T. Krennwallner. "Answer Set Programming: A Primer." Reasoning Web 2009, LNCS 5689, pp. 40-110. DOI 10.1007/978-3-642-03754-2_2. Defines brave and cautious reasoning. — [Springer](https://doi.org/10.1007/978-3-642-03754-2_2)
- **NEW (related)** - Y.-D. Shen, T. Eiter. "Evaluating Epistemic Negation in Answer Set Programming." AIJ 237:115-135, 2016. DOI 10.1016/j.artint.2016.04.004. World views quantify over all answer sets ("K"/"M" operators), an object-level analogue of cautious/brave reasoning. — [Elsevier](https://doi.org/10.1016/j.artint.2016.04.004)

### Inferences
- The Theta_2^p claim in 07-worlds.tex currently has no citation. Wagner 1990, Krentel 1986, Buccafurri et al. 2000 and Dantsin et al. 2001 are the natural anchors. Must-link/cannot-link probes are the same idea as deciding brave/cautious membership under weak constraints by comparing optimum costs.
- The "brave-only" class corresponds to the "facets" of Alrabbaa et al. and Fichte et al. Counting-based plausibility (Fichte et al. 2022) is a quantitative extension the paper could mention as future work.

### Gaps
- I could not find a primary paper stating that the pair problem "is u,v together in some/every optimum" is Theta_2^p-complete for modularity. The upper bound follows from the three calls; no hardness reference was found.
- A dedicated reference for clasp's `--enum-mode=brave/cautious` (beyond Gebser et al.'s clasp papers already in the bib, GebserKS12 / GebserKKS12) was not located separately.
- Romero, Schaub, Wanko "Computing diverse optimal stable models" (ICLP TC 2016): Crossref did not return it. Not verified.

## Q2. Incomplete, uncertain and probabilistic databases/KGs; probabilistic logic programming

### Takeaway
Only Imielinski-Lipski 1984 is cited. The "finite exhaustive worlds" assumption is an explicit finite set of possible worlds. The closest formal analogues are or-sets/possible-world sets (Abiteboul-Kanellakis-Grahne), certain answers (Libkin; Fagin et al. for data exchange), x-relations/ULDBs, and probabilistic databases (where cautious = probability 1 and brave = probability > 0). The probabilistic-ASP line (P-log, LP^MLN, plingo, credal semantics) is the natural next step if scenarios received weights.

### Cited Findings
- **ALREADY CITED** - T. Imielinski, W. Lipski Jr. "Incomplete Information in Relational Databases." JACM 31(4), 1984 (ImielinskiL84). (in bib)
- **ALREADY CITED (related)** - M. Arenas, L. Bertossi, J. Chomicki, PODS 1999 (ArenasBC99), and Bertossi 2011 (Bertossi11). Consistent query answering is a certain-answer semantics over repairs. (in bib)
- **NEW** - S. Abiteboul, P. Kanellakis, G. Grahne. "On the Representation and Querying of Sets of Possible Worlds." SIGMOD 1987 (SIGMOD Record 16(3):34-48), DOI 10.1145/38714.38724; journal version TCS 78(1):159-187, 1991, DOI 10.1016/0304-3975(91)90007-2 (Crossref returned "(51)" in the DOI string, which looks like a metadata typo; check it). An explicit finite set of worlds, as in the paper. — [ACM](https://doi.org/10.1145/38714.38724)
- **NEW** - L. Libkin. "Incomplete Data: What Went Wrong, and How to Fix It." PODS 2014, pp. 1-13. DOI 10.1145/2594538.2594561. A survey of certain answers. — [ACM](https://doi.org/10.1145/2594538.2594561)
- **NEW** - L. Libkin. "Certain Answers as Objects and Knowledge." Artificial Intelligence 232:1-19, 2016. DOI 10.1016/j.artint.2015.11.004. Discusses CWA versus OWA readings of certain answers, which bears on the paper's world-assumption switch. — [Elsevier](https://doi.org/10.1016/j.artint.2015.11.004)
- **NEW** - E. Toussaint, P. Guagliardo, L. Libkin. "Knowledge-Preserving Certain Answers for SQL-like Queries." KR 2020, pp. 758-767. DOI 10.24963/kr.2020/78. Recent work. — [KR](https://doi.org/10.24963/kr.2020/78)
- **NEW** - R. Fagin, P. G. Kolaitis, R. J. Miller, L. Popa. "Data Exchange: Semantics and Query Answering." TCS 336(1):89-124, 2005. DOI 10.1016/j.tcs.2004.10.033. Certain answers over sets of solutions. — [Elsevier](https://doi.org/10.1016/j.tcs.2004.10.033)
- **NEW** - T. J. Green, V. Tannen. "Models for Incomplete and Probabilistic Information." EDBT Workshops 2006, LNCS 4254, pp. 278-296. DOI 10.1007/11896548_24. Representation systems for possible worlds. — [Springer](https://doi.org/10.1007/11896548_24)
- **NEW** - O. Benjelloun, A. Das Sarma, A. Halevy, M. Theobald, J. Widom. "Databases with Uncertainty and Lineage." VLDB Journal 17(2):243-264, 2008. DOI 10.1007/s00778-007-0080-z. ULDBs (Trio) combine alternatives (worlds) with lineage, the same pairing the paper makes between provenance and worlds. — [Springer](https://doi.org/10.1007/s00778-007-0080-z)
- **NEW** - D. Suciu, D. Olteanu, C. Re, C. Koch. *Probabilistic Databases.* Synthesis Lectures on Data Management, Morgan & Claypool/Springer, 2011. DOI 10.1007/978-3-031-01879-4. — [Springer](https://doi.org/10.1007/978-3-031-01879-4)
- **NEW** - N. Dalvi, D. Suciu. "The Dichotomy of Probabilistic Inference for Unions of Conjunctive Queries." JACM 59(6):1-87, 2012. DOI 10.1145/2395116.2395119. PODS 2007 version: DOI 10.1145/1265530.1265571. — [ACM](https://doi.org/10.1145/2395116.2395119)
- **NEW** - T. Sato. "A Statistical Learning Method for Logic Programs with Distribution Semantics." ICLP 1995, pp. 715-730 (MIT Press). DOI 10.7551/mitpress/4298.003.0069. The distribution semantics, which defines a probability over possible worlds. — [MIT Press](https://doi.org/10.7551/mitpress/4298.003.0069)
- **NEW (UNVERIFIED)** - L. De Raedt, A. Kimmig, H. Toivonen. "ProbLog: A Probabilistic Prolog and Its Application in Link Discovery." IJCAI 2007, pp. 2462-2467. URL https://www.ijcai.org/Proceedings/07/Papers/396.pdf (from memory; Crossref has no DOI for it). The verified alternative is De Raedt et al. "Compressing probabilistic Prolog programs," Machine Learning 70(2-3):151-168, 2008 (Crossref year 2007), DOI 10.1007/s10994-007-5030-x. — [Springer](https://doi.org/10.1007/s10994-007-5030-x)
- **NEW** - P. Totis, L. De Raedt, A. Kimmig. "smProbLog: Stable Model Semantics in ProbLog for Probabilistic Argumentation." TPLP 23(6):1198-1247, 2023. DOI 10.1017/S147106842300008X. — [CUP](https://doi.org/10.1017/s147106842300008x)
- **NEW** - C. Baral, M. Gelfond, N. Rushton. "Probabilistic Reasoning with Answer Sets." TPLP 9(1):57-144, 2009. DOI 10.1017/S1471068408003645 (P-log). — [CUP](https://doi.org/10.1017/s1471068408003645)
- **NEW (UNVERIFIED)** - J. Lee, Y. Wang. "Weighted Rules under the Stable Model Semantics." KR 2016, pp. 145-154 (LP^MLN). Crossref returned nothing; check on the AAAI/KR proceedings page.
- **NEW** - S. Hahn, T. Janhunen, R. Kaminski, J. Romero, N. Ruhling, T. Schaub. "Plingo: A System for Probabilistic Reasoning in Answer Set Programming." TPLP 25(2):134-167, 2025 (Crossref issued 2024, online first). DOI 10.1017/S1471068424000449. A clingo-based system, directly comparable to the paper's tool chain. — [CUP](https://doi.org/10.1017/s1471068424000449)
- **NEW** - F. G. Cozman, D. D. Maua. "The Joy of Probabilistic Answer Set Programming: Semantics, Complexity, Expressivity, Inference." IJAR 125:218-239, 2020. DOI 10.1016/j.ijar.2020.07.004. Credal semantics with lower/upper probabilities, the probabilistic analogue of cautious/brave. — [Elsevier](https://doi.org/10.1016/j.ijar.2020.07.004)
- **NEW** - D. D. Maua, F. G. Cozman. "Complexity Results for Probabilistic Answer Set Programming." IJAR 118:133-154, 2020. DOI 10.1016/j.ijar.2019.12.003. — [Elsevier](https://doi.org/10.1016/j.ijar.2019.12.003)
- **NEW** - X. Chen, M. Chen, W. Shi, Y. Sun, C. Zaniolo. "Embedding Uncertain Knowledge Graphs." AAAI 2019, 33(01):3363-3370. DOI 10.1609/aaai.v33i01.33013363. — [AAAI](https://doi.org/10.1609/aaai.v33i01.33013363)
- **NEW** - M. W. Chekol, G. Pirro, J. Schoenfisch, H. Stuckenschmidt. "Marrying Uncertainty and Time in Knowledge Graphs." AAAI 2017, 31(1). DOI 10.1609/aaai.v31i1.10495. Uncertain temporal KGs, the closest data model to the paper's typed temporal KG. — [AAAI](https://doi.org/10.1609/aaai.v31i1.10495)
- **NEW** - M. W. Chekol, H. Stuckenschmidt. "Towards Probabilistic Bitemporal Knowledge Graphs." WWW 2018 Companion, pp. 1757-1762. DOI 10.1145/3184558.3191637. — [ACM](https://doi.org/10.1145/3184558.3191637)
- **NEW** - A. P. Mukherjee, P. Xu, S. Tirthapura. "Mining Maximal Cliques from an Uncertain Graph." ICDE 2015, pp. 243-254, DOI 10.1109/ICDE.2015.7113288. Journal version: "Enumeration of Maximal Cliques from an Uncertain Graph," IEEE TKDE 29(3):543-555, 2017, DOI 10.1109/TKDE.2016.2527643. Cliques across possible worlds of a probabilistic graph. — [IEEE](https://doi.org/10.1109/icde.2015.7113288)
- **NEW** - F. Bonchi, F. Gullo, A. Kaltenbrunner, Y. Volkovich. "Core Decomposition of Uncertain Graphs." KDD 2014, pp. 1316-1325. DOI 10.1145/2623330.2623655. k-cores across possible worlds. — [ACM](https://doi.org/10.1145/2623330.2623655)

### Inferences
- Under finite-exhaustive-worlds, "cautious" equals the certain answer (Imielinski-Lipski, Libkin) and "brave" equals the possible answer. With a uniform or weighted distribution over scenarios, these become P = 1 and P > 0 in probabilistic-database terms (Suciu et al.), or lower/upper probability under credal semantics (Cozman-Maua). This is a clean way to place the paper's design.
- Uncertain-graph cliques and cores (Mukherjee et al.; Bonchi et al.) are the graph-mining counterpart. They use independent-edge probabilistic worlds (exponentially many), whereas the paper declares few explicit, source-induced worlds.

### Gaps
- I found no work that defines brave/cautious aggregation over source-induced scenarios specifically for KG analytics tasks such as cliques, motifs and modularity. This appears to be a genuine gap the paper fills, based on these searches only.

## Q3. Data provenance, trust, contextual reasoning, KG versioning, data fusion

### Takeaway
Nothing in this area is currently cited. The paper's "any/all sources trusted" policy is a Boolean evaluation of record provenance: "any" is a disjunction (the why-provenance witness set) and "all" a conjunction. This is exactly a valuation of the Green-Karvounarakis-Tannen provenance polynomials in the Boolean semiring. Named graphs, tSPARQL and annotated RDF are the semantic-web counterparts. Truth discovery and data fusion resolve conflicts between sources, whereas the paper enumerates trust scenarios.

### Cited Findings
- **NEW** - T. J. Green, G. Karvounarakis, V. Tannen. "Provenance Semirings." PODS 2007, pp. 31-40. DOI 10.1145/1265530.1265535. Gives the formal basis for the any/all policy as a Boolean semiring valuation. — [ACM](https://doi.org/10.1145/1265530.1265535)
- **NEW** - P. Buneman, S. Khanna, W.-C. Tan. "Why and Where: A Characterization of Data Provenance." ICDT 2001, LNCS 1973, pp. 316-330. DOI 10.1007/3-540-44503-X_20. — [Springer](https://doi.org/10.1007/3-540-44503-x_20)
- **NEW** - J. Cheney, L. Chiticariu, W.-C. Tan. "Provenance in Databases: Why, How, and Where." Foundations and Trends in Databases 1(4):379-474, 2009. DOI 10.1561/1900000006. — [Now](https://doi.org/10.1561/1900000006)
- **NEW** - Y. Amsterdamer, D. Deutch, V. Tannen. "Provenance for Aggregate Queries." PODS 2011, pp. 153-164. DOI 10.1145/1989284.1989302. Relevant because the tasks use aggregates and optimisation. — [ACM](https://doi.org/10.1145/1989284.1989302)
- **NEW** - J. J. Carroll, C. Bizer, P. Hayes, P. Stickler. "Named Graphs, Provenance and Trust." WWW 2005, p. 613 ff. DOI 10.1145/1060745.1060835. Trust policies over named graphs, the RDF analogue of trusted-source scenarios. — [ACM](https://doi.org/10.1145/1060745.1060835)
- **NEW** - O. Hartig. "Querying Trust in RDF Data with tSPARQL." ESWC 2009, LNCS 5554, pp. 5-20. DOI 10.1007/978-3-642-02121-3_5. — [Springer](https://doi.org/10.1007/978-3-642-02121-3_5)
- **NEW** - A. Zimmermann, N. Lopes, A. Polleres, U. Straccia. "A General Framework for Representing, Reasoning and Querying with Annotated Semantic Web Data." J. Web Semantics 11:72-95, 2012. DOI 10.1016/j.websem.2011.08.006. Annotated RDF over semirings (provenance, trust, time). — [Elsevier](https://doi.org/10.1016/j.websem.2011.08.006)
- **NEW** - C. Bourgaux, A. Ozaki. "Querying Attributed DL-Lite Ontologies Using Provenance Semirings." AAAI 2019, 33(01):2719-2726. DOI 10.1609/aaai.v33i01.33012719. Provenance semirings in KR. — [AAAI](https://doi.org/10.1609/aaai.v33i01.33012719)
- **NEW** - L. Serafini, M. Homola. "Contextualized Knowledge Repositories for the Semantic Web." J. Web Semantics 12-13:64-87, 2012. DOI 10.1016/j.websem.2011.12.003. Contextual KGs. — [Elsevier](https://doi.org/10.1016/j.websem.2011.12.003)
- **NEW** - G. Brewka, T. Eiter, M. Fink. "Nonmonotonic Multi-Context Systems: A Flexible Approach for Integrating Heterogeneous Knowledge Sources." In *Logic Programming, Knowledge Representation, and Nonmonotonic Reasoning* (Gelfond Festschrift), LNCS 6565, pp. 233-258, 2011. DOI 10.1007/978-3-642-20832-4_16. Per-source contexts. — [Springer](https://doi.org/10.1007/978-3-642-20832-4_16)
- **NEW** - J. D. Fernandez, J. Umbrich, A. Polleres, M. Knuth. "Evaluating Query and Storage Strategies for RDF Archives." Semantic Web 10(2):247-291, 2019. DOI 10.3233/SW-180309. SEMANTiCS 2016 version: DOI 10.1145/2993318.2993333. KG versions treated as worlds. — [IOS](https://doi.org/10.3233/sw-180309)
- **NEW** - X. Yin, J. Han, P. S. Yu. "Truth Discovery with Multiple Conflicting Information Providers on the Web." IEEE TKDE 20(6):796-808, 2008. DOI 10.1109/TKDE.2007.190745. KDD 2007 version: DOI 10.1145/1281192.1281309. — [IEEE](https://doi.org/10.1109/tkde.2007.190745)
- **NEW** - J. Bleiholder, F. Naumann. "Data Fusion." ACM Computing Surveys 41(1):1-41, 2009. DOI 10.1145/1456650.1456651. — [ACM](https://doi.org/10.1145/1456650.1456651)
- **NEW** - X. L. Dong, E. Gabrilovich, K. Murphy, V. Dang, W. Horn, C. Lugaresi, S. Sun, W. Zhang. "Knowledge-Based Trust: Estimating the Trustworthiness of Web Sources." PVLDB 8(9):938-949, 2015. DOI 10.14778/2777598.2777603. — [VLDB](https://doi.org/10.14778/2777598.2777603)
- **NEW** - X. Dong, E. Gabrilovich, G. Heitz, W. Horn, N. Lao, K. Murphy, T. Strohmann, S. Sun, W. Zhang. "Knowledge Vault: A Web-Scale Approach to Probabilistic Knowledge Fusion." KDD 2014, pp. 601-610. DOI 10.1145/2623330.2623623. — [ACM](https://doi.org/10.1145/2623330.2623623)

### Inferences
- Positioning sentence: unlike truth discovery and data fusion, which estimate source reliability and commit to one fused KG, the system keeps the trust decision with the user. It enumerates declared trust scenarios and reports which conclusions are invariant. Unlike tSPARQL and annotated RDF, which propagate trust values through queries, it re-solves NP-hard optimisation tasks per world, where provenance does not propagate compositionally.

### Gaps
- I did not verify a specific reference on provenance/metadata in property graphs (for example RDF-star, Hartig "Foundations of RDF* and SPARQL*", AMW 2017). It has no Crossref DOI and was not checked.

## Q4. Open- vs closed-world and local closed-world reasoning

### Takeaway
Etzioni-Golden-Weld 1997 (LCW) is already cited. Reiter's CWA and the hybrid MKNF line (Motik-Rosati; Knorr-Alferes-Hitzler) are the standard references for mixing local closed-world reading with open-world absence, and should be added.

### Cited Findings
- **ALREADY CITED** - O. Etzioni, K. Golden, D. S. Weld. "Sound and Efficient Closed-World Reasoning for Planning." AIJ 89(1-2):113-148, 1997. DOI 10.1016/S0004-3702(96)00026-4 (EtzioniGW97). (in bib; Crossref confirmed) — [Elsevier](https://doi.org/10.1016/s0004-3702(96)00026-4)
- **NEW** - O. Etzioni, K. Golden, D. Weld. "Tractable Closed World Reasoning with Updates." KR 1994, pp. 178-189. DOI 10.1016/B978-1-4832-1452-8.50113-5. — [Elsevier](https://doi.org/10.1016/b978-1-4832-1452-8.50113-5)
- **NEW** - R. Reiter. "On Closed World Data Bases." In H. Gallaire, J. Minker (eds.), *Logic and Data Bases*, Plenum, 1978, pp. 55-76. DOI 10.1007/978-1-4684-3384-5_3. — [Springer](https://doi.org/10.1007/978-1-4684-3384-5_3)
- **NEW** - B. Motik, R. Rosati. "Reconciling Description Logics and Rules." JACM 57(5):1-62, 2010 (Crossref date shows 2008, the online date; the JACM volume is 2010). DOI 10.1145/1754399.1754403. — [ACM](https://doi.org/10.1145/1754399.1754403)
- **NEW** - M. Knorr, J. J. Alferes, P. Hitzler. "Local Closed World Reasoning with Description Logics under the Well-Founded Semantics." AIJ 175(9-10):1528-1554, 2011. DOI 10.1016/j.artint.2011.01.007. — [Elsevier](https://doi.org/10.1016/j.artint.2011.01.007)
- **NEW** - M. Knorr, J. J. Alferes, P. Hitzler. "Towards Tractable Local Closed World Reasoning for the Semantic Web." EPIA 2007, LNAI 4874, pp. 3-14. DOI 10.1007/978-3-540-77002-2_1. — [Springer](https://doi.org/10.1007/978-3-540-77002-2_1)
- **NEW (related)** - L. Libkin, AIJ 2016 (see Q2): certain answers under CWA versus OWA.

### Inferences
- The paper's per-task choice (closed-world reading of motif absences under exhaustive worlds; open-world reading otherwise) is a form of local closed-world assumption declared per predicate or scope, which fits the MKNF "modally closed" atoms.

### Gaps
- None critical. Galárraga et al. "Completeness-aware rule mining / completeness of KGs" (partial-completeness assumption) could be relevant but was not verified.

## Q5. Robustness of network-analysis results under data uncertainty

### Takeaway
No such work is cited. The social-network literature shows that missing or erroneous ties change centrality and structure measures. This motivates reporting which elements are stable across worlds, as the paper does.

### Cited Findings
- **NEW** - G. Kossinets. "Effects of Missing Data in Social Networks." Social Networks 28(3):247-268, 2006. DOI 10.1016/j.socnet.2005.07.002. — [Elsevier](https://doi.org/10.1016/j.socnet.2005.07.002)
- **NEW** - S. P. Borgatti, K. M. Carley, D. Krackhardt. "On the Robustness of Centrality Measures under Conditions of Imperfect Data." Social Networks 28(2):124-136, 2006. DOI 10.1016/j.socnet.2005.05.001. — [Elsevier](https://doi.org/10.1016/j.socnet.2005.05.001)
- **NEW** - D. J. Wang, X. Shi, D. A. McFarland, J. Leskovec. "Measurement Error in Network Data: A Re-classification." Social Networks 34(4):396-409, 2012. DOI 10.1016/j.socnet.2012.01.003. — [Elsevier](https://doi.org/10.1016/j.socnet.2012.01.003)
- **NEW** - J. A. Smith, J. Moody. "Structural Effects of Network Sampling Coverage I: Nodes Missing at Random." Social Networks 35(4):652-668, 2013. DOI 10.1016/j.socnet.2013.09.003. — [Elsevier](https://doi.org/10.1016/j.socnet.2013.09.003)
- **NEW** - J. A. Smith, J. H. Morgan, J. Moody. "Network Sampling Coverage III: Imputation of Missing Network Data under Different Network and Missing Data Conditions." Social Networks 68:148-178, 2022. DOI 10.1016/j.socnet.2021.05.002. — [Elsevier](https://doi.org/10.1016/j.socnet.2021.05.002)
- **NEW** - R. W. Krause, M. Huisman, C. Steglich, T. Snijders. "Missing Data in Cross-Sectional Networks - An Extensive Comparison of Missing Data Treatment Methods." Social Networks 62:99-112, 2020. DOI 10.1016/j.socnet.2020.02.004. — [Elsevier](https://doi.org/10.1016/j.socnet.2020.02.004)
- **NEW (also Q2)** - Mukherjee et al. 2015/2017 and Bonchi et al. 2014: cliques and cores in uncertain graphs.

### Inferences
- These works treat measurement error statistically, by perturbation or imputation. The paper instead offers a symbolic, exact counterpart: invariance across declared source scenarios, with certification.

### Gaps
- I did not find work on the stability of modularity optima across data perturbations in Social Networks. There is a known literature on modularity degeneracy (Good, de Montjoye, Clauset, Phys. Rev. E 2010, "Performance of modularity maximization in practical contexts"), but it was not verified here. It is relevant to the "multiple optimal partitions" motivation.

---
**Count:** 7 already-cited entries confirmed relevant (AlvianoDR14, GebserKS09, AndresKMS12, EiterG95, ImielinskiL84, EtzioniGW97, ArenasBC99/Bertossi11). Roughly 60 NEW entries, of which 2 are flagged UNVERIFIED (ProbLog IJCAI 2007, LP^MLN KR 2016).
