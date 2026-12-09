# Related work for KliqueASP: explanations, counterfactuals, integrity constraints and repairs

How to read this file:
- **ALREADY CITED** means the work is already in `journal/references.bib`, with its key. **NEW** means it is not there yet.
- Verification: unless a line says otherwise, bibliographic data come from Crossref metadata (`api.crossref.org`, queried by title and author), and the DOI link is the source. Some were also cross-checked with web search hits on publisher, PMLR or KR pages.
- DBLP itself could not be queried automatically, because it shows a bot-check page.
- Items marked "(metadata from memory, verify)" were NOT checked online. Check them before you cite.

Works already in the bib that this survey touches: EiterGL97, EiterG95, FandinnoS19, ChapmanJ09, ArenasBC99, Bertossi11, LopatenkoB07, AhmetajDPS22, KnublauchK17, Reiter87, McConnellMNS11, ImielinskiL84, EtzioniGW97.

## Q1. Explanation in ASP: justifications, xclingo/xASP, s(CASP), debugging and unsatisfiability, contrastive explanations, abstraction

### Takeaway
ASP has a mature line of work on explanations in three families:
- **Justification and derivation graphs:** Pontelli/Son/El-Khatib, then xASP/xASP2 and xclingo; s(CASP) justification trees.
- **Debugging and unsatisfiability:** spock, Ouroboros, stepwise debugging, DWASP, inconsistent cores, MUS via ASP.
- **Newer forms:** contrastive explanations and abstraction-based explanations.

These works are generic: they explain any atom in any program. KliqueASP's explanations are task-specific certificates, produced by stratified rules or by re-optimisation. xASP2 appeared in the *Journal of Logic and Computation*, the target venue, so it should certainly be cited.

### Cited Findings
- **NEW.** E. Pontelli, T. C. Son, O. Elkhatib, "Justifications for logic programs under answer set semantics", *TPLP* 9(1), 2009. Off-line and on-line justifications: graph-based explanations of why an atom is true or false in an answer set. This is the classic precursor of the witness/certificate idea. — [DOI 10.1017/s1471068408003633](https://doi.org/10.1017/s1471068408003633)
- **NEW.** E. Pontelli, T. C. Son, "Justifications for Logic Programs Under Answer Set Semantics", ICLP 2006, LNCS 4079. The conference version of the above. — [DOI 10.1007/11799573_16](https://doi.org/10.1007/11799573_16)
- **NEW.** L. L. Trieu, T. C. Son, M. Balduccini, "xASP: An Explanation Generation System for Answer Set Programming", LPNMR 2022, LNCS 13416, pp. 363–369. Explanation graphs for why an atom is, or is not, in an answer set. — [DOI 10.1007/978-3-031-15707-3_28](https://doi.org/10.1007/978-3-031-15707-3_28); venue confirmed via [NSF PAR](https://par.nsf.gov/servlets/purl/10443250)
- **NEW.** M. Alviano, L. L. Trieu, T. C. Son, M. Balduccini, "Explanations for Answer Set Programming", ICLP 2023 Technical Communications, EPTCS 385. — [DOI 10.4204/eptcs.385.4](https://doi.org/10.4204/eptcs.385.4)
- **NEW, high priority because it is in the same journal.** M. Alviano, L. L. Trieu, T. C. Son, M. Balduccini, "The XAI system for answer set programming xASP2", *Journal of Logic and Computation* 34(8), 2024. It produces minimal assumption sets, explanation sequences and DAGs, and it supports choice rules, constraints and aggregates (#sum, #min). — [DOI 10.1093/logcom/exae036](https://doi.org/10.1093/logcom/exae036); [NSF PAR record](https://par.nsf.gov/biblio/10616170)
- **NEW.** P. Cabalar, J. Fandinno, B. Muñiz, "A System for Explainable Answer Set Programming" (xclingo), ICLP 2020 Technical Communications, EPTCS 325. Derivation trees driven by user annotations; close to KliqueASP's idea of labelled witnesses. — [DOI 10.4204/eptcs.325.19](https://doi.org/10.4204/eptcs.325.19)
- **NEW.** J. Arias, M. Carro, Z. Chen, G. Gupta, "Justifications for Goal-Directed Constraint Answer Set Programming" (s(CASP)), ICLP 2020, EPTCS 325. Natural-language justification trees from top-down execution. — [DOI 10.4204/eptcs.325.12](https://doi.org/10.4204/eptcs.325.12)
- **ALREADY CITED (FandinnoS19).** J. Fandinno, C. Schulz, "Answering the 'why' in ASP – A survey of explanation approaches", *TPLP* 2019. — [arXiv 1809.08034](https://arxiv.org/pdf/1809.08034)
- **NEW.** M. Gebser, J. Pührer, T. Schaub, H. Tompits, S. Woltran, "spock: A Debugging Support Tool for Logic Programs under the Answer-Set Semantics", LPNMR 2009 (LNCS). Meta-programming that explains why an expected answer set is missing; a debugging analogue of why-not. — [DOI 10.1007/978-3-642-00675-3_17](https://doi.org/10.1007/978-3-642-00675-3_17)
- **NEW.** J. Oetsch, J. Pührer, H. Tompits, "Catching the Ouroboros: On debugging non-ground answer-set programs", *TPLP* 10(4–6), 2010. — [DOI 10.1017/s1471068410000256](https://doi.org/10.1017/s1471068410000256)
- **NEW.** J. Oetsch, J. Pührer, H. Tompits, "Stepwise debugging of answer-set programs", *TPLP* 18(1), 2018 (online 2017). — [DOI 10.1017/s1471068417000217](https://doi.org/10.1017/s1471068417000217)
- **NEW.** M. Frühstück, J. Pührer, G. Friedrich, "Debugging Answer-Set Programs with Ouroboros – Extending the SeaLion Plugin", LPNMR 2013 (LNCS). — [DOI 10.1007/978-3-642-40564-8_32](https://doi.org/10.1007/978-3-642-40564-8_32)
- **NEW.** C. Dodaro, P. Gasteiger, K. Reale, F. Ricca, K. Schekotihin, "Debugging Non-ground ASP Programs: Technique and Graphical Tools", *TPLP* 19(2), 2019. Debugging based on unsatisfiable cores (DWASP). — [DOI 10.1017/s1471068418000492](https://doi.org/10.1017/s1471068418000492)
- **NEW.** C. Dodaro, P. Gasteiger, B. Musitsch, F. Ricca, K. Shchekotykhin, "Interactive Debugging of Non-ground ASP Programs", LPNMR 2015 (LNCS). — [DOI 10.1007/978-3-319-23264-5_24](https://doi.org/10.1007/978-3-319-23264-5_24)
- **NEW.** K. Shchekotykhin, "Interactive Query-Based Debugging of ASP Programs", AAAI 2015. — [DOI 10.1609/aaai.v29i1.9394](https://doi.org/10.1609/aaai.v29i1.9394)
- **NEW.** J. K. Fichte, M. Hecher, S. Szeider, "Inconsistent Cores for ASP: The Perks and Perils of Non-monotonicity", AAAI 2023. An inconsistent core is an inconsistent subset of rules. Deciding whether one exists is already on the second level of the polynomial hierarchy for tight programs. Relevant to KliqueASP's infeasibility certificates, which avoid that cost by relying on monotonicity. — [DOI 10.1609/aaai.v37i5.25783](https://doi.org/10.1609/aaai.v37i5.25783); [AAAI page](https://ojs.aaai.org/index.php/AAAI/article/view/25783)
- **NEW.** M. Alviano, C. Dodaro, S. Fiorentino, A. Previti, F. Ricca, "ASP and subset minimality: Enumeration, cautious reasoning and MUSes", *Artificial Intelligence* 2023. Computes MUSes with respect to objective atoms through ASP. — [DOI 10.1016/j.artint.2023.103931](https://doi.org/10.1016/j.artint.2023.103931)
- **NEW.** M. Alviano, C. Dodaro, M. Järvisalo, M. Maratea, A. Previti, "Cautious reasoning in ASP via minimal models and unsatisfiable cores", *TPLP* 18(3–4), 2018. — [DOI 10.1017/s1471068418000145](https://doi.org/10.1017/s1471068418000145)
- **NEW.** M. Alviano, C. Dodaro, "Anytime answer set optimization via unsatisfiable core shrinking", *TPLP* 16(5–6), 2016. Core-based optimisation, relevant to the re-optimisation behind why-not. — [DOI 10.1017/s147106841600020x](https://doi.org/10.1017/s147106841600020x)
- **NEW.** T. Eiter, T. Geibinger, J. Oetsch, "Contrastive Explanations for Answer-Set Programs", JELIA 2023 (LNCS). "Why P rather than Q" explanations. This is the closest ASP analogue of KliqueASP's why-not explanations obtained by re-optimisation. — [DOI 10.1007/978-3-031-43619-2_6](https://doi.org/10.1007/978-3-031-43619-2_6)
- **NEW.** Z. G. Saribatur, T. Eiter, P. Schüller, "Abstraction for non-ground answer set programs", *Artificial Intelligence* 300, 2021. Abstraction used to explain unsatisfiability. — [DOI 10.1016/j.artint.2021.103563](https://doi.org/10.1016/j.artint.2021.103563)
- **NEW.** Z. G. Saribatur, T. Eiter, "Omission-Based Abstraction for Answer Set Programs", *TPLP* 21(2), 2021 (online 2020). Omitting atoms to find a small unsatisfiable abstraction that explains the inconsistency. — [DOI 10.1017/s1471068420000095](https://doi.org/10.1017/s1471068420000095)
- **NEW.** J. K. Fichte, S. A. Gaggl, D. Rusovac, "Rushing and Strolling among Answer Sets – Navigation Made Easy", AAAI 2022. Interactive exploration of the solution space, the counterpart of KliqueASP's interactive what-if analysis. — [DOI 10.1609/aaai.v36i5.20506](https://doi.org/10.1609/aaai.v36i5.20506)
- **NEW.** V. Nguyen, S. L. Vasileiou, T. C. Son, W. Yeoh, "Explainable Planning Using Answer Set Programming", KR 2020. Model reconciliation and contrastive explanation in ASP. — [DOI 10.24963/kr.2020/66](https://doi.org/10.24963/kr.2020/66)
- **ALREADY CITED (McConnellMNS11).** Certifying algorithms.

### Inferences
- Positioning sentence: generic ASP explainers (justifications, xclingo, xASP2, s(CASP)) explain atom membership in arbitrary programs. KliqueASP's witnesses are compact, problem-level certificates: missing ties, peeling supports and monotonicity arguments, which a user can check directly.
- For unsatisfiability, inconsistent cores and MUS-based debugging (Fichte et al. 2023; Alviano et al. 2023; Dodaro et al. 2019) are the generic alternative. KliqueASP's monotonicity-based infeasibility certificates avoid enumerating cores because they exploit the structure of the graph property.
- Contrastive explanations (Eiter et al. 2023) are the closest match to why-not explanations by constrained re-optimisation.

### Gaps
- I did not find a dedicated paper on "explaining optimal answer sets", that is, why a given solution is optimal. Fandinno & Schulz and xASP2 touch on it only indirectly. Worth a targeted DBLP search.
- Not verified: Brain, Gebser, Pührer, Schaub, Tompits, Woltran, "Debugging ASP programs by means of ASP", LPNMR 2007, and Gebser et al., "A meta-programming technique for debugging answer-set programs", AAAI 2008 (metadata from memory, verify).

## Q2. Why-not questions and provenance-based explanations in databases, graph queries and Datalog

### Takeaway
Why-not questions have their own literature. It starts with ChapmanJ09 (already cited) and Huang et al. 2008, and includes Artemis (Herschel), unified why/why-not provenance (PUG), causality and responsibility (Meliou et al.), and versions for graph queries: "why empty / why so many", why-questions on subgraph queries, and why-not for SPARQL. Under existential rules and description logics, explanations of negative answers are framed as abduction. This supports reading KliqueASP's why-not explanations as abductive.

### Cited Findings
- **ALREADY CITED (ChapmanJ09).** A. Chapman, H. V. Jagadish, "Why not?", SIGMOD 2009.
- **NEW.** J. Huang, T. Chen, A. Doan, J. F. Naughton, "On the provenance of non-answers to queries over extracted data", *PVLDB* 1(1), 2008. — [DOI 10.14778/1453856.1453936](https://doi.org/10.14778/1453856.1453936)
- **NEW.** M. Herschel, M. A. Hernández, W.-C. Tan, "Artemis: a system for analyzing missing answers", *PVLDB* 2(2), 2009. Instance-based why-not. — [DOI 10.14778/1687553.1687588](https://doi.org/10.14778/1687553.1687588)
- **NEW.** Z. He, E. Lo, "Answering Why-not Questions on Top-k Queries", ICDE 2012. Query refinement with minimal penalty, analogous to cheapest re-optimisation. — [DOI 10.1109/icde.2012.8](https://doi.org/10.1109/icde.2012.8)
- **NEW.** S. Lee, B. Ludäscher, B. Glavic, "PUG: a framework and practical implementation for why and why-not provenance", *VLDB Journal* 28, 2019 (online 2018). Game-based provenance for Datalog with negation. — [DOI 10.1007/s00778-018-0518-5](https://doi.org/10.1007/s00778-018-0518-5)
- **NEW.** S. Lee, S. Köhler, B. Ludäscher, B. Glavic, "A SQL-Middleware Unifying Why and Why-Not Provenance for First-Order Queries", ICDE 2017. — [DOI 10.1109/icde.2017.105](https://doi.org/10.1109/icde.2017.105)
- **NEW.** S. Lee, B. Ludäscher, B. Glavic, "Provenance summaries for answers and non-answers", *PVLDB* 11(12), 2018. — [DOI 10.14778/3229863.3236233](https://doi.org/10.14778/3229863.3236233)
- **NEW.** T. J. Green, G. Karvounarakis, V. Tannen, "Provenance semirings", PODS 2007. — [DOI 10.1145/1265530.1265535](https://doi.org/10.1145/1265530.1265535)
- **NEW.** J. Cheney, L. Chiticariu, W.-C. Tan, "Provenance in Databases: Why, How, and Where", *Foundations and Trends in Databases* 1(4), 2009. — [DOI 10.1561/1900000006](https://doi.org/10.1561/1900000006)
- **NEW.** A. Meliou, W. Gatterbauer, K. F. Moore, D. Suciu, "The complexity of causality and responsibility for query answers and non-answers", *PVLDB* 4(1), 2010. — [DOI 10.14778/1880172.1880176](https://doi.org/10.14778/1880172.1880176)
- **NEW.** S. Roy, L. Orr, D. Suciu, "Explaining query answers with explanation-ready databases", *PVLDB* 9(4), 2015. — [DOI 10.14778/2856318.2856329](https://doi.org/10.14778/2856318.2856329)
- **NEW.** S. Oppold, M. Herschel, "Provenance-based explanations: are they useful?", TaPP 2022. — [DOI 10.1145/3530800.3534529](https://doi.org/10.1145/3530800.3534529)
- **NEW.** E. Vasilyeva, M. Thiele, C. Bornhövd, W. Lehner, "Answering 'Why Empty?' and 'Why So Many?' queries in graph databases", *JCSS* 82(1), 2016. Why-not for graph pattern queries. — [DOI 10.1016/j.jcss.2015.06.007](https://doi.org/10.1016/j.jcss.2015.06.007)
- **NEW.** Q. Song, M. H. Namaki, Y. Wu, "Answering Why-Questions for Subgraph Queries in Multi-attributed Graphs", ICDE 2019. — [DOI 10.1109/icde.2019.00013](https://doi.org/10.1109/icde.2019.00013)
- **NEW.** M. H. Namaki, Q. Song, Y. Wu, S. Yang, "Answering Why-questions by Exemplars in Attributed Graphs", SIGMOD 2019. — [DOI 10.1145/3299869.3319890](https://doi.org/10.1145/3299869.3319890)
- **NEW.** M. Wang, J. Liu, B. Wei, S. Yao, H. Zeng, L. Shi, "Answering why-not questions on SPARQL queries", *Knowledge and Information Systems* 58, 2019 (online 2018). Why-not for KG/RDF queries. — [DOI 10.1007/s10115-018-1155-4](https://doi.org/10.1007/s10115-018-1155-4)
- **NEW.** A. Elhalawati, M. Krötzsch, S. Mennicke, "An Existential Rule Framework for Computing Why-Provenance On-Demand for Datalog", RuleML+RR 2022 (LNCS). — [DOI 10.1007/978-3-031-21541-4_10](https://doi.org/10.1007/978-3-031-21541-4_10)
- **NEW.** İ. İ. Ceylan, T. Lukasiewicz, E. Malizia, C. Molinaro, A. Vaicenavičius, "Explanations for Negative Query Answers under Existential Rules", KR 2020. — [DOI 10.24963/kr.2020/23](https://doi.org/10.24963/kr.2020/23)
- **NEW.** İ. İ. Ceylan, T. Lukasiewicz, E. Malizia, A. Vaicenavičius, "Explanations for query answers under existential rules", *Artificial Intelligence*, 2025. — [DOI 10.1016/j.artint.2025.104294](https://doi.org/10.1016/j.artint.2025.104294)
- **NEW.** D. Calvanese, M. Ortiz, M. Šimkus, G. Stefanoni, "Reasoning about Explanations for Negative Query Answers in DL-Lite", *JAIR* 48, 2013. Why-not answered by abduction. — [DOI 10.1613/jair.3870](https://doi.org/10.1613/jair.3870)
- **NEW.** A. Borgida, D. Calvanese, M. Rodriguez-Muro, "Explanation in the DL-Lite Family of Description Logics", OTM 2008 (LNCS). — [DOI 10.1007/978-3-540-88873-4_35](https://doi.org/10.1007/978-3-540-88873-4_35)

### Inferences
- In the database literature, why-not explanations are either instance-based (which missing tuples are needed) or query-based (how to refine the query). KliqueASP's why-not covers both:
  - constrained re-optimisation corresponds to query-based explanation;
  - counterfactual candidate edges correspond to instance-based explanation.
- Calvanese et al. 2013 and Ceylan et al. 2020 frame negative answers as abduction, the same reading KliqueASP gives its counterfactuals.

### Gaps
- I found little 2020–2024 work specifically on why-not for property-graph or KG pattern queries, apart from the SPARQL and subgraph lines above.

## Q3. Counterfactual explanations, abduction and edge-addition problems

### Takeaway
Counterfactual explanation in the sense of Wachter et al. ("the smallest change to the world that yields the desired outcome") is now applied to graphs mostly in the GNN setting (CF-GNNExplainer, CLEAR, the survey by Prado-Romero et al.). There the perturbations are usually edge deletions on a black-box model, not additions drawn from a declared hypothesis space.

The logic-based foundation is abduction (Eiter & Gottlob 1995; EGL97, already cited; Kakas–Kowalski–Toni in *J. Logic Comput.*). On the algorithmic side, the anchored k-core problem, k-core maximisation by edge addition, k-core minimisation and collapsed k-core are the direct combinatorial counterparts of KliqueASP's "cheapest edge addition to reach k-core membership". Eswaran–Tarjan augmentation is the classic for connectivity.

### Cited Findings
- **NEW.** S. Wachter, B. Mittelstadt, C. Russell, "Counterfactual Explanations Without Opening the Black Box: Automated Decisions and the GDPR", *Harvard Journal of Law & Technology* 31(2), 2018. SSRN version DOI below. — [DOI 10.2139/ssrn.3063289](https://doi.org/10.2139/ssrn.3063289); [arXiv 1711.00399](https://arxiv.org/abs/1711.00399v2)
- **NEW.** J. Y. Halpern, J. Pearl, "Causes and Explanations: A Structural-Model Approach. Part I: Causes" and "Part II: Explanations", *British Journal for the Philosophy of Science* 56(4), 2005. — [DOI 10.1093/bjps/axi147](https://doi.org/10.1093/bjps/axi147); [DOI 10.1093/bjps/axi148](https://doi.org/10.1093/bjps/axi148)
- **NEW.** A. Lucic, M. ter Hoeve, G. Tolomei, M. de Rijke, F. Silvestri, "CF-GNNExplainer: Counterfactual Explanations for Graph Neural Networks", AISTATS 2022, PMLR 151:4499–4511. Minimal edge deletions that flip a prediction. — [PMLR](https://proceedings.mlr.press/v151/lucic22a.html)
- **NEW.** R. Ying, D. Bourgeois, J. You, M. Zitnik, J. Leskovec, "GNNExplainer: Generating Explanations for Graph Neural Networks", NeurIPS 2019, pp. 9240–9251. A factual, subgraph-based baseline. — [PMC record](https://pmc.ncbi.nlm.nih.gov/articles/PMC7138248); [arXiv 1903.03894](https://arxiv.org/abs/1903.03894v4)
- **NEW.** J. Ma, R. Guo, S. Mishra, A. Zhang, J. Li, "CLEAR: Generative Counterfactual Explanations on Graphs", NeurIPS 2022. — [DOI 10.52202/068431-1878](https://doi.org/10.52202/068431-1878)
- **NEW.** M. A. Prado-Romero, B. Prenkaj, G. Stilo, F. Giannotti, "A Survey on Graph Counterfactual Explanations: Definitions, Methods, Evaluation, and Research Challenges", *ACM Computing Surveys* 56(7), 2024. — [DOI 10.1145/3618105](https://doi.org/10.1145/3618105)
- **NEW.** D. Numeroso, D. Bacciu, "MEG: Generating Molecular Counterfactual Explanations for Deep Graph Networks", IJCNN 2021. — [DOI 10.1109/ijcnn52387.2021.9534266](https://doi.org/10.1109/ijcnn52387.2021.9534266)
- **NEW.** T. Eiter, G. Gottlob, "The complexity of logic-based abduction", *Journal of the ACM* 42(1), 1995. This is a different paper from EiterG95 in the bib, which is about disjunctive logic programming. — [DOI 10.1145/200836.200838](https://doi.org/10.1145/200836.200838)
- **ALREADY CITED (EiterGL97).** T. Eiter, G. Gottlob, N. Leone, "Abduction from logic programs: Semantics and complexity", *TCS* 189, 1997. — [DOI 10.1016/s0304-3975(96)00179-x](https://doi.org/10.1016/s0304-3975(96)00179-x)
- **NEW.** T. Eiter, G. Gottlob, N. Leone, "Semantics and complexity of abduction from default theories", *Artificial Intelligence* 90, 1997. — [DOI 10.1016/s0004-3702(96)00040-9](https://doi.org/10.1016/s0004-3702(96)00040-9)
- **NEW, fits the venue.** A. C. Kakas, R. A. Kowalski, F. Toni, "Abductive Logic Programming", *Journal of Logic and Computation* 2(6), 1992. — [DOI 10.1093/logcom/2.6.719](https://doi.org/10.1093/logcom/2.6.719)
- **NEW.** A. C. Kakas, R. A. Kowalski, "The Role of Abduction in Logic Programming", in *Handbook of Logic in AI and Logic Programming*, Vol. 5, OUP 1998. — [DOI 10.1093/oso/9780198537922.003.0007](https://doi.org/10.1093/oso/9780198537922.003.0007)
- **ALREADY CITED (Reiter87).** Reiter, "A theory of diagnosis from first principles".
- **NEW.** K. Bhawalkar, J. Kleinberg, K. Lewi, T. Roughgarden, A. Sharma, "Preventing Unraveling in Social Networks: The Anchored k-Core Problem", *SIAM J. Discrete Math.* 29(3):1452–1475, 2015 (ICALP 2012 version: DOI 10.1007/978-3-642-31585-5_40). Polynomial for k≤2, NP-hard for k≥3. It is the theoretical counterpart of KliqueASP's k-core counterfactual. — [DOI 10.1137/14097032x](https://doi.org/10.1137/14097032x); [DBLP](https://dblp.org/rec/journals/siamdm/BhawalkarKLRS15)
- **NEW.** Z. Zhou, F. Zhang, X. Lin, W. Zhang, C. Chen, "K-Core Maximization: An Edge Addition Approach", IJCAI 2019. A budget b of added edges; NP-hard and APX-hard. This is the closest algorithmic analogue to the "cheapest addition of candidate edges" counterfactual. — [DOI 10.24963/ijcai.2019/676](https://doi.org/10.24963/ijcai.2019/676)
- **NEW.** "Fast Algorithms for Core Maximization on Large Graphs", *PVLDB* 15(7):1350–1362, 2022. Reported to run 27,000× faster than EKC. The authors were not confirmed online; the PDF name suggests first author Sun. — [PVLDB PDF](https://www.vldb.org/pvldb/vol15/p1350-sun.pdf)
- **NEW.** F. Zhang, Y. Zhang, L. Qin, W. Zhang, X. Lin, "Finding Critical Users for Social Network Engagement: The Collapsed k-Core Problem", AAAI 2017. — [DOI 10.1609/aaai.v31i1.10482](https://doi.org/10.1609/aaai.v31i1.10482)
- **NEW.** W. Zhu, C. Chen, X. Wang, X. Lin, "K-core Minimization: An Edge Manipulation Approach", CIKM 2018. Crossref gives the title as "K-core Minimization". — [DOI 10.1145/3269206.3269254](https://doi.org/10.1145/3269206.3269254)
- **NEW.** C. Chen, Q. Zhu, R. Sun, X. Wang, Y. Wu, "Edge Manipulation Approaches for K-core Minimization: Metrics and Analytics", *IEEE TKDE*, 2021. — [DOI 10.1109/tkde.2021.3085570](https://doi.org/10.1109/tkde.2021.3085570)
- **NEW.** K. P. Eswaran, R. E. Tarjan, "Augmentation problems", *SIAM J. Comput.* 5(4):653–665, 1976. The classic minimum edge addition for connectivity. — [DOI 10.1137/0205044](https://doi.org/10.1137/0205044)
- **NEW (optional).** L. Bozzato, T. Eiter, R. Kiesel, "Reasoning on Multirelational Contextual Hierarchies via ASP with Algebraic Measures", *TPLP* 21(5), 2021. Only marginal; it was the closest hit for "counterfactual reasoning in ASP". — [DOI 10.1017/s1471068421000284](https://doi.org/10.1017/s1471068421000284)

### Inferences
- GNN counterfactuals:
  - explain a learned model, not a declarative property;
  - mostly use deletions;
  - have no explicit hypothesis space.

  KliqueASP's counterfactuals are exact, model-free and restricted to user-declared candidates, which is abduction with a cost function (EGL97, Eiter & Gottlob 1995).
- The anchored k-core and edge k-core problems show that the k-core counterfactual is NP-hard for k≥3 in general. That justifies an ASP/optimisation encoding and links the paper to the graph-algorithms literature.

### Gaps
- I did not find a specific paper on counterfactual reasoning in ASP, for example Pearl-style counterfactuals in LP; Kiesel et al. and Bochman were not confirmed. I also did not verify:
  - minimum edge addition to create a motif or a typed path;
  - edge addition for s-plex completion.

  Both may have no direct precedent.

## Q4. Integrity constraints and repairs: consistent query answering, repairs via ASP, cost-based repairs, graph constraints, SHACL/ShEx, and diagnosis of incompatible constraints

### Takeaway
The repair line runs from Arenas–Bertossi–Chomicki (already cited) through ASP repair programs (Arenas et al. TPLP 2003, Greco et al., INFOMIX) and cost-based repairs (Bohannon et al. 2005, Wijsen 2005, Chomicki–Marcinkowski) to graph dependencies (Fan et al.: GFDs, keys for graphs; Cheng et al. on rule-based graph repairing) and property-graph schemas (PG-Keys, PG-Schema).

Very recently, Spinrath–Bonifati–Echahed (PVLDB 2026) studied repairing property graphs under PG-Constraints. That is the most direct competitor of KliqueASP's integrity layer and is NEW.

On SHACL:
- semantics: Corman et al. 2018; Andresel et al. WWW 2020, a stable-model semantics;
- explanations of non-validation via repairs: Ahmetaj et al. KR 2021;
- consistent query answering (CQA) over SHACL: Ahmetaj, Merkl, Pichler KR 2024.

For constraint diagnosis (cheapest relaxation of incompatible must-link and cannot-link constraints), the relevant works are MUS/MCS and MaxSAT relaxation, and Davidson–Ravi on the feasibility of constrained clustering.

### Cited Findings
**Consistent query answering and repair programs**
- **ALREADY CITED (ArenasBC99, Bertossi11, LopatenkoB07).**
- **NEW.** M. Arenas, L. Bertossi, J. Chomicki, "Answer sets for consistent query answering in inconsistent databases", *TPLP* 3(4–5), 2003. Repairs specified as answer sets. — [DOI 10.1017/s1471068403001832](https://doi.org/10.1017/s1471068403001832)
- **NEW.** M. Arenas, L. Bertossi, J. Chomicki, "Specifying and Querying Database Repairs using Logic Programs with Exceptions", FQAS 2000 (Springer 2001). — [DOI 10.1007/978-3-7908-1834-5_3](https://doi.org/10.1007/978-3-7908-1834-5_3)
- **NEW.** G. Greco, S. Greco, E. Zumpano, "A Logic Programming Approach to the Integration, Repairing and Querying of Inconsistent Databases", ICLP 2001 (LNCS). — [DOI 10.1007/3-540-45635-x_31](https://doi.org/10.1007/3-540-45635-x_31)
- **NEW.** M. Caniupán, L. Bertossi, "Optimizing Repair Programs for Consistent Query Answering", SCCC 2005. The extended journal version (Caniupán Marileo & Bertossi, *Data & Knowledge Engineering* 69, 2010) has metadata from memory; verify it. — [DOI 10.1109/sccc.2005.1587860](https://doi.org/10.1109/sccc.2005.1587860)
- **NEW.** N. Leone et al. (Greco, Ianni, Lio, Terracina, Eiter, Faber, Fink, Gottlob, Rosati, Lembo, Lenzerini, Ruzzi, Kalka, Nowicki, Staniszkis), "The INFOMIX system for advanced integration of incomplete and inconsistent data", SIGMOD 2005. — [DOI 10.1145/1066157.1066286](https://doi.org/10.1145/1066157.1066286)
- **NEW.** N. Leone et al., "Data Integration: a Challenging ASP Application", LPNMR 2005 (LNCS). — [DOI 10.1007/11546207_31](https://doi.org/10.1007/11546207_31)
- **NEW.** J. Chomicki, J. Marcinkowski, "On the Computational Complexity of Minimal-Change Integrity Maintenance in Relational Databases", in *Inconsistency Tolerance*, LNCS 3300, 2005. — [DOI 10.1007/978-3-540-30597-2_5](https://doi.org/10.1007/978-3-540-30597-2_5)
- **NEW.** S. Staworko, J. Chomicki, J. Marcinkowski, "Prioritized repairing and consistent query answering in relational databases", *Annals of Mathematics and Artificial Intelligence* 64, 2012. — [DOI 10.1007/s10472-012-9288-8](https://doi.org/10.1007/s10472-012-9288-8)
- **NEW.** F. N. Afrati, P. G. Kolaitis, "Repair checking in inconsistent databases: algorithms and complexity", ICDT 2009. — [DOI 10.1145/1514894.1514899](https://doi.org/10.1145/1514894.1514899)
- **NEW.** J. Wijsen, "Database repairing using updates", *ACM TODS* 30(3), 2005. Update-based (value-modifying) repairs, as opposed to deletion-only repairs. — [DOI 10.1145/1093382.1093385](https://doi.org/10.1145/1093382.1093385)
- **NEW.** P. Bohannon, W. Fan, M. Flaster, R. Rastogi, "A cost-based model and effective heuristic for repairing constraints by value modification", SIGMOD 2005. Minimum-cost repairs. — [DOI 10.1145/1066157.1066175](https://doi.org/10.1145/1066157.1066175)
- **NEW.** X. Chu, I. F. Ilyas, P. Papotti, "Holistic data cleaning: Putting violations into context", ICDE 2013. — [DOI 10.1109/icde.2013.6544847](https://doi.org/10.1109/icde.2013.6544847)
- **NEW.** A. A. Dixit, P. G. Kolaitis, "CAvSAT: Answering Aggregation Queries over Inconsistent Databases via SAT Solving", SIGMOD 2021. CQA with a solver back-end. — [DOI 10.1145/3448016.3452749](https://doi.org/10.1145/3448016.3452749)
- **NEW.** L. Bertossi, "Specifying and computing causes for query answers in databases via database repairs and repair-programs", *Knowledge and Information Systems* 63, 2021 (online 2020). Connects causes, repairs and ASP repair programs. Crossref gives online year 2020; volume 63 is from memory. — [DOI 10.1007/s10115-020-01516-6](https://doi.org/10.1007/s10115-020-01516-6); FoIKS 2018 version: [DOI 10.1007/978-3-319-90050-6_4](https://doi.org/10.1007/978-3-319-90050-6_4)

**Inconsistency-tolerant semantics for knowledge bases and ontologies**
- **NEW.** D. Lembo, M. Lenzerini, R. Rosati, M. Ruzzi, D. F. Savo, "Inconsistency-tolerant query answering in ontology-based data access", *Journal of Web Semantics* 33, 2015. — [DOI 10.1016/j.websem.2015.04.002](https://doi.org/10.1016/j.websem.2015.04.002)
- **NEW.** M. Bienvenu, C. Bourgaux, F. Goasdoué, "Explaining Inconsistency-Tolerant Query Answering over Description Logic Knowledge Bases", AAAI 2016. — [DOI 10.1609/aaai.v30i1.10092](https://doi.org/10.1609/aaai.v30i1.10092)
- **NEW.** M. Bienvenu, C. Bourgaux, "Inconsistency-Tolerant Querying of Description Logic Knowledge Bases", Reasoning Web 2016 (LNCS 9885). — [DOI 10.1007/978-3-319-49493-7_5](https://doi.org/10.1007/978-3-319-49493-7_5)

**Graph dependencies and property-graph constraints**
- **NEW.** W. Fan, Y. Wu, J. Xu, "Functional Dependencies for Graphs", SIGMOD 2016 (GFDs). — [DOI 10.1145/2882903.2915232](https://doi.org/10.1145/2882903.2915232)
- **NEW.** W. Fan, Z. Fan, C. Tian, X. L. Dong, "Keys for graphs", *PVLDB* 8(12), 2015. — [DOI 10.14778/2824032.2824056](https://doi.org/10.14778/2824032.2824056)
- **NEW.** W. Fan, C. Hu, X. Liu, P. Lu, "Discovering Graph Functional Dependencies", SIGMOD 2018. — [DOI 10.1145/3183713.3196916](https://doi.org/10.1145/3183713.3196916)
- **NEW.** Y. Cheng, L. Chen, Y. Yuan, G. Wang, "Rule-Based Graph Repairing: Semantic and Efficient Repairing Methods", ICDE 2018. — [DOI 10.1109/icde.2018.00075](https://doi.org/10.1109/icde.2018.00075)
- **NEW.** Y. Cheng, L. Chen, Y. Yuan, G. Wang, B. Li, F. Jin, "Strict and Flexible Rule-Based Graph Repairing", *IEEE TKDE*, 2020 (online). — [DOI 10.1109/tkde.2020.3019817](https://doi.org/10.1109/tkde.2020.3019817)
- **NEW.** R. Angles, A. Bonifati, S. Dumbrava, G. Fletcher, K. W. Hare, J. Hidders, V. E. Lee, B. Li, L. Libkin, W. Martens, F. Murlak, J. Perryman, O. Savković, M. Schmidt, J. Sequeda, S. Staworko, D. Tomaszuk, "PG-Keys: Keys for Property Graphs", SIGMOD 2021. — [DOI 10.1145/3448016.3457561](https://doi.org/10.1145/3448016.3457561)
- **NEW.** R. Angles, A. Bonifati, S. Dumbrava, G. Fletcher, A. Green, J. Hidders, B. Li, L. Libkin, V. Marsault, W. Martens, F. Murlak, S. Plantikow, O. Savković, M. Schmidt, J. Sequeda, S. Staworko, D. Tomaszuk, H. Voigt, D. Vrgoč, M. Wu, D. Živković, "PG-Schema: Schemas for Property Graphs", *Proc. ACM Manag. Data (SIGMOD)* 1(2), 2023. — [DOI 10.1145/3589778](https://doi.org/10.1145/3589778)
- **NEW, most direct competitor.** C. Spinrath, A. Bonifati, R. Echahed, "Repairing Property Graphs under PG-Constraints", *PVLDB* 19:1212–1225, 2026.
  - Covers recursive denial constraints and repairs by deleting nodes, edges and labels.
  - Solved with ILP and an LP-guided greedy method.
  - KliqueASP differs: it allows insertions or declared actions, uses ASP, and works on reified multi-records.
  - [DOI 10.14778/3797919.3797929](https://doi.org/10.14778/3797919.3797929); [arXiv 2602.05503](https://arxiv.org/abs/2602.05503)

**SHACL and ShEx**
- **ALREADY CITED (KnublauchK17, AhmetajDPS22).**
- **NEW.** J. Corman, J. L. Reutter, O. Savković, "Semantics and Validation of Recursive SHACL", ISWC 2018 (LNCS). — [DOI 10.1007/978-3-030-00671-6_19](https://doi.org/10.1007/978-3-030-00671-6_19)
- **NEW.** M. Andresel, J. Corman, M. Ortiz, J. L. Reutter, O. Savković, M. Šimkus, "Stable Model Semantics for Recursive SHACL", The Web Conference (WWW) 2020. Ties SHACL to ASP-style semantics. — [DOI 10.1145/3366423.3380229](https://doi.org/10.1145/3366423.3380229)
- **NEW.** J. Corman, F. Florenzano, J. L. Reutter, O. Savković, "Validating SHACL Constraints over a SPARQL Endpoint", ISWC 2019 (LNCS). — [DOI 10.1007/978-3-030-30793-6_9](https://doi.org/10.1007/978-3-030-30793-6_9)
- **NEW.** S. Ahmetaj, R. David, M. Ortiz, A. Polleres, B. Shehu, M. Šimkus, "Reasoning about Explanations for Non-validation in SHACL", KR 2021, pp. 12–21.
  - Explanations are repairs, made of additions and deletions, and are minimal by cardinality or by set inclusion.
  - The paper explicitly draws on abduction and database repairs.
  - [DOI 10.24963/kr.2021/2](https://doi.org/10.24963/kr.2021/2); [KR proceedings](https://proceedings.kr.org/2021/2)
- **NEW.** S. Ahmetaj, T. C. Merkl, R. Pichler, "Consistent Query Answering over SHACL Constraints", KR 2024. — [DOI 10.24963/kr.2024/1](https://doi.org/10.24963/kr.2024/1)
- **NEW.** N. Ferranti, J. F. de Souza, S. Ahmetaj, A. Polleres, "Formalizing and validating Wikidata's property constraints using SHACL and SPARQL", *Semantic Web* journal, 2024. A real KG with cardinality and type constraints. — [DOI 10.3233/sw-243611](https://doi.org/10.3233/sw-243611)
- **NEW.** S. Ahmetaj, D. Calvanese, M. Ortiz, M. Šimkus, "Managing Change in Graph-Structured Data Using Description Logics", AAAI 2014. — [DOI 10.1609/aaai.v28i1.8857](https://doi.org/10.1609/aaai.v28i1.8857)
- **NEW.** E. Prud'hommeaux, J. E. Labra Gayo, H. Solbrig, "Shape expressions: an RDF validation and transformation language", SEMANTiCS 2014. — [DOI 10.1145/2660517.2660523](https://doi.org/10.1145/2660517.2660523)
- **NEW.** J. E. Labra Gayo, E. Prud'hommeaux, I. Boneva, D. Kontokostas, *Validating RDF Data*, Synthesis Lectures on Data, Semantics, and Knowledge, Morgan & Claypool/Springer, 2018 (chapter 7: "Comparing ShEx and SHACL"). — [DOI 10.1007/978-3-031-79478-0](https://doi.org/10.1007/978-3-031-79478-0)
- The core paper on ShEx semantics, Staworko, Boneva, Labra Gayo et al., "Complexity and Expressiveness of ShEx for RDF", ICDT 2015, was not found by Crossref. Metadata from memory, verify (LIPIcs vol. 31).

**Diagnosis of incompatible constraints, as for must-link and cannot-link**
- **ALREADY CITED (Reiter87).**
- **NEW.** M. H. Liffiton, K. A. Sakallah, "Algorithms for Computing Minimal Unsatisfiable Subsets of Constraints", *Journal of Automated Reasoning* 40(1), 2008 (online 2007). MUS/MCS duality: the minimum correction set is the cheapest relaxation. — [DOI 10.1007/s10817-007-9084-z](https://doi.org/10.1007/s10817-007-9084-z)
- **NEW.** M. H. Liffiton, K. A. Sakallah, "On Finding All Minimally Unsatisfiable Subformulas", SAT 2005 (LNCS). — [DOI 10.1007/11499107_13](https://doi.org/10.1007/11499107_13)
- **NEW.** I. Lynce, J. Marques-Silva, "Restoring CSP Satisfiability with MaxSAT", *Fundamenta Informaticae* 107(2–3), 2011. Cheapest relaxation of an over-constrained problem, the same pattern as KliqueASP's constraint diagnosis. — [DOI 10.3233/fi-2011-402](https://doi.org/10.3233/fi-2011-402)
- **NEW.** U. Junker, "QUICKXPLAIN: Preferred Explanations and Relaxations for Over-Constrained Problems", AAAI 2004, pp. 167–172. Metadata from memory; Crossref did not return it, so verify on DBLP or AAAI.
- **NEW.** I. Davidson, S. S. Ravi, "Clustering With Constraints: Feasibility Issues and the k-Means Algorithm", SDM 2005. Shows that checking feasibility of must-link and cannot-link constraints is NP-complete in general. — [DOI 10.1137/1.9781611972757.13](https://doi.org/10.1137/1.9781611972757.13)
- **NEW.** I. Davidson, S. S. Ravi, "Intractability and clustering with constraints", ICML 2007. — [DOI 10.1145/1273496.1273522](https://doi.org/10.1145/1273496.1273522)

### Inferences
- Use three references to frame KliqueASP's integrity layer:
  1. Arenas et al. TPLP 2003 / INFOMIX: repairs specified as answer sets;
  2. Bohannon et al. 2005 / LopatenkoB07: minimum cost;
  3. Ahmetaj et al. KR 2021 and ISWC 2022: SHACL repairs with insertions, framed as abduction.
- The new PVLDB 2026 paper by Spinrath, Bonifati and Echahed repairs property graphs but only by deletion. Contrasting with it strengthens the claim that KliqueASP handles property graphs with reified multi-records and declared insertion actions.
- Constraint diagnosis maps to the minimum correction set (MCS) and MaxSAT relaxation. Davidson & Ravi show that inconsistent must-link and cannot-link sets are an NP-hard feasibility problem in general. That justifies solving the cheapest relaxation in ASP.

### Gaps
- Not verified: Barceló & Bertossi, "Logic programs for querying inconsistent databases" (PADL 2003), and Eiter, Fink, Greco, Lembo, "Efficient evaluation of logic programs for querying data integration systems" (ICLP 2003). Both are relevant to repairs via logic programs; metadata from memory, verify.
- No recent survey on graph data repair was found. Fan's book *Foundations of Data Quality Management* (2012) and Ilyas & Chu, *Data Cleaning* (ACM Books 2019, [DOI 10.1145/3310205](https://doi.org/10.1145/3310205)) are general references.
