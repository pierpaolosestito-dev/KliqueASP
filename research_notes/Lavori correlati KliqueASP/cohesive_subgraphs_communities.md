# Related work: exact and declarative methods for cohesive subgraphs, communities and combinatorial graph problems (KliqueASP, JLC)

How to read these notes:
- **ALREADY CITED** means the work is in `journal/references.bib` and is cited in 11-related.tex, 05a-cohesive.tex or 05e-communities.tex. **NEW** means it is not.
- **[V]** means the bibliographic data was checked in this session against Crossref API records, arXiv or publisher/aggregator search results. The source link is given.
- **[K]** means the data comes from domain knowledge. The DOI or URL was NOT opened in this session, so check volume, pages and DOI before using it.
- The DBLP API (dblp.org/search/publ/api) blocked automated access during this session (Anubis bot protection). Crossref also rate-limited (HTTP 429) several queries. So many classics are [K] and need a quick DBLP/publisher check before submission.

What the paper already cites in this area: BronK73, SeidmanF78, Seidman83, BatageljZ03, BalasundaramBH11, GareyJ79, NewmanG04, Fortunato10, BrandesDGGHNW08, AloiseCCPHP10, BlondelGLL08, GrotschelW89, Zachary77, DavisGG41, Read54, MiloSIKCA02, ParanjapeBL17, HolmeS12, KempeKK02, ViardLM16, CalimeriFGIKKLM20 (ASP Competition), GebserKKS12.

---

## Q1. Cohesive subgraph models, exact solvers and surveys (cliques, k/s-plexes, k-cores, clique relaxations, community search)

### Takeaway
The paper cites the founding definitions (Bron–Kerbosch, Seidman–Foster, Seidman, Batagelj–Zaversnik, Balasundaram et al.). It cites none of the exact solver lines (Tomita, MaxSAT-based clique solvers by Li et al., the k-plex branch-and-bound family BS/Maplex/KPLEX/kPlexS/kPlexT/kPEX) and none of the surveys (Pattillo et al., Wu & Hao, Malliaros et al., Fang et al.). Citing a few of these would support the sentence "dedicated algorithms are faster" in 11-related.tex.

### Cited Findings
**Maximal and maximum clique**
- ALREADY CITED [K]: Bron, Kerbosch. Algorithm 457: Finding all cliques of an undirected graph. CACM 16(9):575–577, 1973. https://doi.org/10.1145/362342.362367. Relevance: the baseline for enumerating maximal cliques (KliqueASP's maximal mode).
- NEW [K]: Tomita, Tanaka, Takahashi. The worst-case time complexity for generating all maximal cliques and computational experiments. Theoretical Computer Science 363(1):28–42, 2006. https://doi.org/10.1016/j.tcs.2006.06.015. Relevance: pivoted Bron–Kerbosch with an O(3^{n/3}) bound, which is optimal; the reference point for maximal-clique enumeration.
- NEW [K]: Eppstein, Löffler, Strash. Listing all maximal cliques in large sparse real-world graphs. ACM Journal of Experimental Algorithmics 18, 2013 (conference version ISAAC 2010). https://doi.org/10.1145/2543629. Relevance: degeneracy-ordered Bron–Kerbosch; links clique enumeration to k-core / degeneracy.
- NEW [V]: Tomita, Seki. An efficient branch-and-bound algorithm for finding a maximum clique. DMTCS 2003, LNCS 2731, pp. 278–289. https://doi.org/10.1007/3-540-45066-1_22 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+clique+algorithm+MaxSAT+reasoning+incremental+upper+bound). Relevance: the colouring-bound MCQ family of exact max-clique solvers.
- NEW [V]: Fahle. Simple and fast: Improving a branch-and-bound algorithm for maximum clique. ESA 2002, LNCS 2461, pp. 485–498. https://doi.org/10.1007/3-540-45749-6_44 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+clique+algorithm+MaxSAT+reasoning+incremental+upper+bound). Relevance: constraint-propagation-style filtering for max clique, close to CP.
- NEW [V]: Pardalos, Rodgers. A branch and bound algorithm for the maximum clique problem. Computers & Operations Research 19:363–375, 1992. https://doi.org/10.1016/0305-0548(92)90067-F — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+clique+algorithm+MaxSAT+reasoning+incremental+upper+bound). Relevance: classic OR exact method.
- NEW [K]: Östergård. A fast algorithm for the maximum clique problem. Discrete Applied Mathematics 120(1–3):197–207, 2002. https://doi.org/10.1016/S0166-218X(01)00290-6. Relevance: Cliquer, a widely used exact baseline.
- NEW [V]: Li, Quan. An efficient branch-and-bound algorithm based on MaxSAT for the maximum clique problem. AAAI 2010, vol. 24, pp. 128–133. https://doi.org/10.1609/aaai.v24i1.7536 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+clique+algorithm+MaxSAT+reasoning+incremental+upper+bound). Relevance: MaxSAT reasoning as the bounding procedure for max clique. A logic-based method, so a natural neighbour of ASP optimization.
- NEW [V]: Li, Fang, Xu. Combining MaxSAT reasoning and incremental upper bound for the maximum clique problem. ICTAI 2013, pp. 939–946. https://doi.org/10.1109/ICTAI.2013.143 — [Crossref](same query). Relevance: IncMaxCLQ.
- NEW [V]: Li, Fang, Jiang, Xu. Incremental upper bound for the maximum clique problem. INFORMS Journal on Computing 30(1):137–153, 2018. https://doi.org/10.1287/ijoc.2017.0770 — [Crossref](same query). Relevance: a recent journal version of the MaxSAT-based clique line.
- NEW [V]: Fang, Li, Xu. An exact algorithm based on MaxSAT reasoning for the maximum weight clique problem. JAIR 55:799–833, 2016. https://doi.org/10.1613/jair.4953 — [Crossref](same query). Relevance: the weighted variant; KliqueASP has weighted objectives.
- NEW [V]: Jiang, Li, Liu, Manyà. A two-stage MaxSAT reasoning approach for the maximum weight clique problem. AAAI 2018, vol. 32. https://doi.org/10.1609/aaai.v32i1.11527 — [Crossref](same query).
- NEW [V]: Hosseinian, Fontes, Butenko. A Lagrangian bound on the clique number and an exact algorithm for the maximum edge weight clique problem. INFORMS JoC 32:747–762, 2020. https://doi.org/10.1287/ijoc.2019.0898 — [Crossref](same query).
- NEW [V]: Jin, Zheng, He. KD-Club: an efficient exact algorithm with new coloring-based upper bound for the maximum k-defective clique problem. AAAI 2024, 38:20735–20742. https://doi.org/10.1609/aaai.v38i18.30061 — [Crossref](same query). Relevance: a recent exact solver for another clique relaxation (k-defective clique).
- NEW [K]: Régin. Using constraint programming to solve the maximum clique problem. CP 2003, LNCS 2833, pp. 634–648. https://doi.org/10.1007/978-3-540-45193-8_43. Relevance: a direct declarative (CP) treatment of max clique, the closest analogue of an ASP encoding.
- NEW [K]: Prosser. Exact algorithms for maximum clique: A computational study. Algorithms 5(4):545–587, 2012. https://doi.org/10.3390/a5040545. Relevance: empirical comparison of exact MC solvers.
- NEW [K]: Wu, Hao. A review on algorithms for maximum clique problems. European Journal of Operational Research 242(3):693–709, 2015. https://doi.org/10.1016/j.ejor.2014.09.064. Relevance: survey of exact and heuristic max-clique methods.
- NEW [K]: Himmel, Molter, Niedermeier, Sorge. Adapting the Bron–Kerbosch algorithm for enumerating maximal cliques in temporal graphs. Social Network Analysis and Mining 7:35, 2017. https://doi.org/10.1007/s13278-017-0455-0. Relevance: temporal cliques; complements ViardLM16, which is already cited.

**k-plex / s-plex**
- ALREADY CITED: Seidman, Foster 1978 (J. Math. Sociology 6(1):139–154) and Balasundaram, Butenko, Hicks 2011 (Operations Research 59(1):133–142, https://doi.org/10.1287/opre.1100.0851 [K]).
- NEW [K]: McClosky, Hicks. Combinatorial algorithms for the maximum k-plex problem. Journal of Combinatorial Optimization 23(1):29–49, 2012. https://doi.org/10.1007/s10878-010-9338-2. Relevance: early exact combinatorial k-plex algorithms.
- NEW [K]: Xiao, Lin, Liu, Yuan. A fast algorithm to compute maximum k-plexes in social network analysis. AAAI 2017 (the "BS" algorithm). Relevance: the first exact k-plex algorithm beating the trivial O*(2^n) bound.
- NEW [V]: Zhou, Hu, Xiao, Fu. Improving maximum k-plex solver via second-order reduction and graph color bounding (Maplex). AAAI 2021, 35(14). AAAI OJS article 17477 — [AAAI](https://ojs.aaai.org/index.php/AAAI/article/download/17477/17284). Page range not checked.
- NEW [V]: Jiang, Zhu, Xie, Yao, Fu. A new upper bound based on vertex partitioning for the maximum k-plex problem (KPLEX). IJCAI 2021, pp. 1689–1696. https://doi.org/10.24963/ijcai.2021/233 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+k-plex+exact+branch+and+bound&rows=25&select=DOI,title,author,container-title,issued,volume,page).
- NEW [V]: Chang, Xu, Strash. Efficient maximum k-plex computation over large sparse graphs (kPlexS). PVLDB 16(2):127–139, 2022. [VLDB PDF](https://www.vldb.org/pvldb/vol16/p127-chang.pdf). The paper reports that kPlexS outperforms BnB, Maplex and KpLeX.
- NEW [V/K]: Chang, Yao. Maximum k-plex computation: theory and practice (kPlexT). The search confirmed the title and the two-stage approach ([arXiv 2306.13258](https://arxiv.org/pdf/2306.13258v3.pdf)). The venue (I believe Proc. ACM Manag. Data / SIGMOD 2024) was NOT confirmed.
- NEW [V]: Jiang, Xu, Zheng, Wang, Zhou. A refined upper bound and inprocessing for the maximum k-plex problem. IJCAI 2023, pp. 5613–5621. https://doi.org/10.24963/ijcai.2023/623 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+k-plex+exact+branch+and+bound&rows=25&select=DOI,title,author,container-title,issued,volume,page).
- NEW [V]: Wang, Zhou, Luo, Xiao. A fast maximum k-plex algorithm parameterized by the degeneracy gap. IJCAI 2023 — [IJCAI](https://ijcai.org/proceedings/2023/627.md). Pages not checked.
- NEW [V]: Gao, Yu, Liu, Long. Maximum k-plex search: an alternated reduction-and-bound method (kPEX). PVLDB 18:363–376, 2024. https://doi.org/10.14778/3705829.3705851 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+k-plex+exact+branch+and+bound&rows=25&select=DOI,title,author,container-title,issued,volume,page). The paper claims speedups of up to two orders of magnitude over kPlexT and kPlexS ([arXiv](https://arxiv.org/html/2406.00617v1)).
- NEW [V]: Zheng, Jin, He. Exact algorithms with new upper bounds for the maximum k-plex problem. IJCAI 2025, pp. 9014–9021. https://doi.org/10.24963/ijcai.2025/1002 — [Crossref](same query). Relevance: the most recent exact k-plex work found.
- NEW [V]: Wu, Gao, Chen, Cui. Vertex selection heuristics in branch-and-bound algorithms for the maximum k-plex problem. Int. J. on AI Tools 28:1950015, 2019. https://doi.org/10.1142/S0218213019500155 — [Crossref](same query). Lower priority.

**k-core and degeneracy**
- ALREADY CITED: Seidman 1983; Batagelj, Zaversnik 2003, cited as arXiv cs/0310049. Note: there is also a journal version, Batagelj & Zaveršnik, "Fast algorithms for determining (generalized) core groups in social networks", Advances in Data Analysis and Classification 5(2):129–145, 2011, https://doi.org/10.1007/s11634-010-0079-y [K]. A refereed venue may be preferred.
- NEW [K]: Matula, Beck. Smallest-last ordering and clustering and graph coloring algorithms. JACM 30(3):417–427, 1983. https://doi.org/10.1145/2402.322385. Relevance: origin of the peeling order and degeneracy. It is the algorithmic basis of KliqueASP's synchronous peeling rounds.
- NEW [K]: Malliaros, Giatsidis, Papadopoulos, Vazirgiannis. The core decomposition of networks: theory, algorithms and applications. The VLDB Journal 29(1):61–92, 2020. https://doi.org/10.1007/s00778-019-00587-4. Relevance: the standard core-decomposition survey.
- NEW [K]: Kong, Shi, Wu, Zhang. k-core: Theories and applications. Physics Reports 832:1–32, 2019. https://doi.org/10.1016/j.physrep.2019.10.004. Relevance: network-science survey of k-core.

**Clique relaxations and community search surveys**
- NEW [K]: Pattillo, Youssef, Butenko. On clique relaxation models in network analysis. EJOR 226(1):9–18, 2013. https://doi.org/10.1016/j.ejor.2012.10.021. Relevance: taxonomy of clique relaxations (s-plex, s-defective, s-club, quasi-clique, k-core); the natural citation for KliqueASP's family of cohesive models.
- NEW [K]: Sozio, Gionis. The community-search problem and how to plan a successful cocktail party. KDD 2010, pp. 939–948. https://doi.org/10.1145/1835804.1835923. Relevance: query-dependent cohesive subgraphs, similar in spirit to KliqueASP's membership diagnosis and contextual cliques.
- NEW [K]: Fang, Huang, Qin, Zhang, Zhang, Cheng, Lin. A survey of community search over big graphs. The VLDB Journal 29(1):353–392, 2020. https://doi.org/10.1007/s00778-019-00556-x.
- NEW [K]: Chang, Qin. Cohesive Subgraph Computation over Large Sparse Graphs. Springer Series in the Data Sciences, 2018. https://doi.org/10.1007/978-3-030-03599-0. Relevance: monograph on cliques, cores, trusses and k-plexes.
- NEW [K]: Cohen. Trusses: cohesive subgraphs for social network analysis. NSA technical report, 2008. Relevance: k-truss as an alternative cohesive model. Optional.

### Inferences
- KliqueASP's "maximum s-plex via decision queries" can be placed against the BS → Maplex → KPLEX → kPlexS → kPlexT → kPEX line. Those solvers are orders of magnitude faster on large sparse graphs. KliqueASP's contribution is explanations and witnesses (missing ties), not speed. This matches the existing admission in 11-related.tex.
- The MaxSAT-based clique solvers (Li & Quan; Li et al.) are the closest logic-based exact relatives of an ASP optimization encoding. They are the strongest candidates to cite next to the ASP Competition reference.
- Malliaros et al. (2020) and Pattillo et al. (2013) are the two surveys a JLC reviewer would most likely expect.

### Gaps
- Venues and pages for Maplex (AAAI 2021 pages), BS (AAAI 2017 pages), kPlexT (venue) and the McClosky–Hicks pages were not confirmed, because DBLP was blocked.
- No ASP- or SAT-specific k-plex encoding paper was found. I am not aware of one, but the search was not exhaustive.

---

## Q2. Exact modularity maximization, constrained/semi-supervised community detection, constraint-based clustering

### Takeaway
The paper cites NP-hardness (Brandes et al.), column generation (Aloise et al.) and the clique-partitioning ILP (Grötschel–Wakabayashi). It misses the other exact lines: Agarwal–Kempe LP/VP, Xu et al. MIP, Miyauchi et al. IP+MaxSAT, Dinh–Thai, and the recent Bayan branch-and-cut (PRE 2024). It also misses the CP/SAT constrained-clustering literature (Dao–Duong–Vrain; Davidson–Ravi; Berg–Järvisalo MaxSAT), which is the closest declarative analogue of must-link/cannot-link modularity in ASP.

### Cited Findings
**Exact modularity**
- ALREADY CITED: Newman, Girvan, PRE 69:026113, 2004. Brandes et al., IEEE TKDE 20(2):172–188, 2008 (NP-completeness, ILP). Aloise et al., PRE 82:046112, 2010. Grötschel, Wakabayashi, Math. Prog. 45:59–96, 1989. Blondel et al. 2008 (Louvain).
- NEW [V]: Aref, Mostajabdaveh, Chheda. Bayan algorithm: detecting communities in networks through exact and approximate optimization of modularity. Physical Review E 110(4):044315, 2024. https://doi.org/10.1103/PhysRevE.110.044315 — [arXiv abs](https://arxiv.org/abs/2209.04562). Relevance: an integer-programming branch-and-cut that finds globally optimal partitions for small networks. Per the search-result summary of the paper, it handles networks with up to about 3000 edges in the largest connected component and was compared against 29 community-detection methods. It is the most recent exact modularity solver and the strongest NEW citation for KliqueASP's exact-modularity task.
- NEW [V/K]: Aref, Mostajabdaveh. Analyzing modularity maximization in approximation, heuristic, and graph neural network algorithms for community detection. Journal of Computational Science, 2024. Existence confirmed via [Polytechnique Montréal repository](https://publications.polymtl.ca/58198/1/2024_Aref_Analyzing_Modularity_Maximization_Approximation_Heuristic.pdf). Volume and article number not confirmed (I believe vol. 78, art. 102283). Search results report that heuristics reach the optimal partition in only 43.9% of 104 networks ([search summary of arXiv 2310.10898](https://pdf.arxiv.org/abs/2310.10898)). Relevance: an empirical argument for exact optimization on small networks.
- NEW [K]: Agarwal, Kempe. Modularity-maximizing graph communities via mathematical programming. European Physical Journal B 66(3):409–418, 2008. https://doi.org/10.1140/epjb/e2008-00425-1. Relevance: LP relaxation plus rounding, and a vector-programming formulation; LP upper bounds.
- NEW [K]: Xu, Tsoka, Papageorgiou. Finding community structures in complex networks using mixed integer optimisation. European Physical Journal B 60(2):231–239, 2007. https://doi.org/10.1140/epjb/e2007-00331-0. Relevance: MIQP/MILP formulation of modularity.
- NEW [K]: Miyauchi, Sonobe, Sukegawa. Exact clustering via integer programming and maximum satisfiability. AAAI 2018, 32(1). https://doi.org/10.1609/aaai.v32i1.11519 (DOI suffix unverified). Relevance: a MaxSAT plus IP hybrid for exact modularity and clique partitioning; the closest logic-based prior work to an ASP modularity encoding.
- NEW [K]: Miyauchi, Miyamoto. Computing an upper bound of modularity. European Physical Journal B 86:302, 2013. https://doi.org/10.1140/epjb/e2013-40006-7. Relevance: bounds that certify optimality.
- NEW [K]: Dinh, Thai. Community detection in scale-free networks: approximation algorithms for maximizing modularity. IEEE Journal on Selected Areas in Communications 31(6):997–1006, 2013. https://doi.org/10.1109/JSAC.2013.130602. Relevance: approximation guarantees. arXiv:1108.4034 confirmed as related ([arXiv](https://arxiv.org/abs/1108.4034)).
- NEW [V/K]: Dinh, Li, Thai. Network clustering via maximizing modularity: approximation algorithms and theoretical limits. ICDM 2015 ([arXiv 1602.01016](https://arxiv.org/abs/1602.01016v1)). Relevance: shows that a clustering with modularity arbitrarily close to the maximum may bear no similarity to the optimal one. This directly motivates KliqueASP's pair probes across optima. Pages not confirmed.
- NEW [V]: Weng, Hahn. Exact computation of the network modularity with branch-and-bound. Algorithms 19:926, 2026. https://doi.org/10.3390/a19110926 — [Crossref](https://api.crossref.org/works?query.bibliographic=maximum+k-plex+exact+branch+and+bound&rows=25&select=DOI,title,author,container-title,issued,volume,page). Relevance: a very recent exact modularity work. Only the Crossref metadata was seen; content not read.
- NEW [K]: Cafieri, Costa, Hansen. Reformulation of a model for hierarchical divisive graph modularity maximization. Annals of Operations Research 222:213–226, 2014. https://doi.org/10.1007/s10479-012-1286-z. Relevance: MIQP bipartition. Optional.

**Constrained clustering with CP/SAT/ILP (declarative clustering)**
- NEW [V]: Dao, Duong, Vrain. Constrained clustering by constraint programming. Artificial Intelligence 244:70–94, 2017. https://doi.org/10.1016/j.artint.2015.05.006 — [Crossref](https://api.crossref.org/works?query.bibliographic=constrained+clustering+constraint+programming+Dao+Duong+Vrain&rows=20&select=DOI,title,author,container-title,issued,volume,page). Relevance: a CP framework with must-link/cannot-link and several exact objectives; the main declarative analogue.
- NEW [V]: Dao, Duong, Vrain. A declarative framework for constrained clustering. ECML PKDD 2013, LNCS 8190, pp. 419–434. https://doi.org/10.1007/978-3-642-40994-3_27 — [Crossref](same).
- NEW [V]: Dao, Vrain. A review on declarative approaches for constrained clustering. International Journal of Approximate Reasoning 171:109135, 2024. https://doi.org/10.1016/j.ijar.2024.109135 — [Crossref](same). Relevance: a recent survey of SAT/CP/ILP clustering; a single citation that covers the area.
- NEW [V]: Kuo, Ravi, Dao, Vrain, Davidson. A framework for minimal clustering modification via constraint programming. AAAI 2017, vol. 31. https://doi.org/10.1609/aaai.v31i1.10765 — [Crossref](same). Relevance: minimal modification of a clustering, close to KliqueASP's counterfactual/repair-style edits.
- NEW [V]: Guilbert, Vrain, Dao. A constrained declarative based approach for explainable clustering. IDA 2025, LNCS, pp. 469–483. https://doi.org/10.1007/978-3-031-91398-3_35 — [Crossref](same). Relevance: declarative clustering that also targets explainability, the closest to KliqueASP's explanation goal.
- NEW [V]: Guns, Dao, Vrain, Duong. Repetitive branch-and-bound using constraint programming for constrained minimum sum-of-squares clustering. ECAI 2016. https://doi.org/10.3233/978-1-61499-672-9-462 — [Crossref](same).
- NEW [K]: Berg, Järvisalo. Cost-optimal constrained correlation clustering via weighted partial maximum satisfiability. Artificial Intelligence 244:110–142, 2017. https://doi.org/10.1016/j.artint.2015.07.001. Relevance: MaxSAT exact correlation clustering with constraints, the direct SAT analogue.
- NEW [K]: Davidson, Ravi. Clustering with constraints: feasibility issues and the k-means algorithm. SIAM SDM 2005, pp. 138–149. https://doi.org/10.1137/1.9781611972757.13. Relevance: NP-hardness of feasibility under must-link/cannot-link. Supports KliqueASP's handling of infeasible constraint sets.
- NEW [K]: Davidson, Ravi. The complexity of non-hierarchical clustering with instance and cluster level constraints. Data Mining and Knowledge Discovery 14(1):25–61, 2007. https://doi.org/10.1007/s10618-006-0053-7.
- NEW [K]: Wagstaff, Cardie, Rogers, Schrödl. Constrained k-means clustering with background knowledge. ICML 2001, pp. 577–584. Relevance: introduced must-link/cannot-link (COP-KMeans).
- NEW [K]: Basu, Davidson, Wagstaff (eds.). Constrained Clustering: Advances in Algorithms, Theory, and Applications. Chapman & Hall/CRC, 2008. https://doi.org/10.1201/9781584889977.
- NEW [K]: Davidson, Ravi, Shamis. A SAT-based framework for efficient constrained clustering. SIAM SDM 2010, pp. 94–105. https://doi.org/10.1137/1.9781611972801.9.
- NEW [K]: Babaki, Guns, Nijssen. Constrained clustering using column generation. CPAIOR 2014, LNCS 8451, pp. 438–454. https://doi.org/10.1007/978-3-319-07046-9_31. Relevance: links Aloise-style column generation with must-link/cannot-link.
- NEW [K]: Bansal, Blum, Chawla. Correlation clustering. Machine Learning 56(1–3):89–113, 2004. https://doi.org/10.1023/B:MACH.0000033116.57574.95. Relevance: the clique-partitioning objective closely related to modularity; also relevant to signed graphs.
- NEW [K]: Eaton, Mansbach. A spin-glass model for semi-supervised community detection. AAAI 2012, pp. 900–906. Relevance: modularity with must-link/cannot-link priors, the closest non-declarative analogue.
- NEW [K]: Allahverdyan, Ver Steeg, Galstyan. Community detection with and without prior information. EPL 90(1):18002, 2010. https://doi.org/10.1209/0295-5075/90/18002.

### Inferences
- Several points place KliqueASP's constrained modularity between the OR line and the declarative-clustering line. The OR line includes Aloise, Agarwal–Kempe, Miyauchi et al. and Bayan. The declarative line includes Dao–Duong–Vrain, Berg–Järvisalo and Davidson–Ravi. Miyauchi et al. (IP+MaxSAT) bridges the two and is the single most pertinent missing citation for "exact modularity in a logic formalism".
- Dinh–Li–Thai's non-similarity result and the Good et al. degeneracy result together justify the pair probes for co-membership across optima.

### Gaps
- Using Crossref and web search, I found no paper that maximizes modularity in ASP specifically. The Crossref modularity query was rate-limited, so this absence is not confirmed.
- The page ranges and DOIs of Agarwal–Kempe, Xu et al., Miyauchi et al. and Dinh–Thai are from memory.
- Two widely reported values could not be verified in this session against Brandes et al. or Aloise et al.: the Karate-club optimum Q = 0.4198 and the optimum having 4 communities.

---

## Q3. Declarative (ASP, SAT, CP, ILP) encodings of clique, dominating set, separators, k-plex, partitioning

### Takeaway
Declarative encodings of these problems exist mainly as solver benchmarks (ASP Competition, already cited) and in CP/MaxSAT papers (Régin 2003; Li–Quan; Berg–Järvisalo; Miyauchi et al.). The OR literature supplies the polyhedral/ILP models for separators and domination. I found no unified, explanation-oriented declarative system like KliqueASP.

### Cited Findings
- ALREADY CITED: Calimeri et al. (ASP Competition, TPLP 2020) and Gebser et al. 2012 (textbook guess-and-check patterns).
- NEW [K]: Balas, de Souza. The vertex separator problem: a polyhedral investigation. Mathematical Programming 103(3):583–608, 2005. https://doi.org/10.1007/s10107-005-0574-7. Relevance: ILP for minimum (weighted) vertex separators; the counterpart of KliqueASP's separator task.
- NEW [K]: Ford, Fulkerson. Maximal flow through a network. Canadian Journal of Mathematics 8:399–404, 1956. https://doi.org/10.4153/CJM-1956-045-5. Relevance: polynomial min s–t cut. This marks which separator variants are tractable, a useful point for complexity discussion.
- NEW [K]: Haynes, Hedetniemi, Slater. Fundamentals of Domination in Graphs. Marcel Dekker, 1998. Relevance: standard reference for dominating sets.
- NEW [K]: Fomin, Grandoni, Kratsch. A measure & conquer approach for the analysis of exact algorithms. JACM 56(5):25, 2009. https://doi.org/10.1145/1552285.1552286. Relevance: exact exponential algorithms for minimum dominating set.
- NEW [K]: McCreesh, Prosser, Trimble. The Glasgow Subgraph Solver: using constraint programming to tackle hard subgraph isomorphism problem variants. ICGT 2020, LNCS 12150, pp. 316–324. https://doi.org/10.1007/978-3-030-51372-6_19. Relevance: a CP solver for subgraph problems (motifs, cliques).
- NEW [K]: Bacchus, Järvisalo, Martins. Maximum satisfiability. In Handbook of Satisfiability (2nd ed.), IOS Press, 2021, ch. 24. https://doi.org/10.3233/FAIA201008. Relevance: background on the MaxSAT techniques used by the clique and clustering solvers above.
- See also Régin 2003 (CP max clique), Li–Quan 2010 (MaxSAT clique), Miyauchi et al. 2018 (MaxSAT/IP modularity), Berg–Järvisalo 2017 (MaxSAT correlation clustering) and Dao et al. 2017 (CP clustering) in Q1/Q2.

### Inferences
- The related-work paragraph "ASP for graph problems" could add one sentence: "Beyond ASP, clique and clustering problems have been encoded in CP~[Régin03, DaoDV17], MaxSAT~[LiQ10, BergJ17, MiyauchiSS18] and ILP~[GrotschelW89, AloiseCCPHP10, ArefMC24]". This would place KliqueASP in the declarative-exact landscape.

### Gaps
- No peer-reviewed ASP encoding of k-plex, k-core peeling or modularity was found. Not finding one is weak evidence that none exists, since the search was limited (DBLP blocked).

---

## Q4. Network science foundations

### Takeaway
Zachary, Davis et al., Newman–Girvan and Fortunato 2010 are already cited. Newman 2006 (PNAS), the resolution limit (Fortunato–Barthélemy) and the Fortunato–Hric user guide are standard additions.

### Cited Findings
- ALREADY CITED: Zachary 1977; Davis, Gardner, Gardner 1941; Read 1954; Newman–Girvan 2004; Fortunato 2010 (Physics Reports 486:75–174).
- NEW [K]: Newman. Modularity and community structure in networks. PNAS 103(23):8577–8582, 2006. https://doi.org/10.1073/pnas.0601602103. Relevance: the standard modularity / spectral reference.
- NEW [K]: Fortunato, Barthélemy. Resolution limit in community detection. PNAS 104(1):36–41, 2007. https://doi.org/10.1073/pnas.0605965104. Relevance: a known limitation of the modularity objective KliqueASP optimizes exactly.
- NEW [K]: Fortunato, Hric. Community detection in networks: a user guide. Physics Reports 659:1–44, 2016. https://doi.org/10.1016/j.physrep.2016.09.002.
- NEW [K]: Traag, Waltman, van Eck. From Louvain to Leiden: guaranteeing well-connected communities. Scientific Reports 9:5233, 2019. https://doi.org/10.1038/s41598-019-41695-z. Relevance: the heuristic state of the art, contrasting with exact optimization.
- NEW [K]: Freeman. Finding social groups: a meta-analysis of the Southern Women data. In Dynamic Social Network Modeling and Analysis, National Academies Press, 2003, pp. 39–97. Relevance: compares 21 analyses of the Davis dataset. Useful if the case study discusses it.

### Inferences
- If the Karate optimum 0.4198 is reported, cite Brandes et al. 2008 and/or Aloise et al. 2010 for it; both are already cited.

### Gaps
- Bibliographic details of the Freeman (2003) chapter are from memory.

---

## Q5. Degeneracy, robustness and stability of optimal partitions; enumerating multiple optima

### Takeaway
Good, de Montjoye and Clauset (2010) is the key reference: modularity has an exponential number of near-optimal partitions and usually no clear global maximum. Consensus and solution-landscape work (Lancichinetti–Fortunato; Calatayud et al.; Riolo–Newman; Peixoto) addresses aggregating across solutions. KliqueASP's pair probes over all optima are an exact, logic-based form of this analysis, related to cautious/brave reasoning (AlvianoDR14, already cited).

### Cited Findings
- NEW [V]: Good, de Montjoye, Clauset. Performance of modularity maximization in practical contexts. Physical Review E 81(4):046106, 2010. https://doi.org/10.1103/PhysRevE.81.046106 — [APS](https://link.aps.org/doi/10.1103/PhysRevE.81.046106), [ADS](https://ui.adsabs.harvard.edu/abs/2010PhRvE..81d6106G). Findings: modularity has "extreme degeneracies", an exponential number of distinct high-scoring solutions and typically no clear global maximum. Degenerate solutions can disagree on module composition. The authors suggest combining information from many degenerate solutions.
- NEW [V/K]: Dinh, Li, Thai, ICDM 2015 (see Q2). Near-optimal modularity does not imply similarity to the optimum ([arXiv](https://arxiv.org/abs/1602.01016v1)).
- NEW [K]: Lancichinetti, Fortunato. Consensus clustering in complex networks. Scientific Reports 2:336, 2012. https://doi.org/10.1038/srep00336. Relevance: co-membership (consensus) matrices across runs, the heuristic counterpart of KliqueASP's pair probes across optima.
- NEW [K]: Calatayud, Bernardo-Madrid, Neuman, Rojas, Rosvall. Exploring the solution landscape enables more reliable network community detection. Physical Review E 100:052308, 2019. https://doi.org/10.1103/PhysRevE.100.052308.
- NEW [K]: Riolo, Newman. Consistency of community structure in complex networks. Physical Review E 101:052306, 2020. https://doi.org/10.1103/PhysRevE.101.052306.
- NEW [K]: Peixoto. Revealing consensus and dissensus between network partitions. Physical Review X 11:021003, 2021. https://doi.org/10.1103/PhysRevX.11.021003.
- NEW [K]: Karrer, Levina, Newman. Robustness of community structure in networks. Physical Review E 77:046119, 2008. https://doi.org/10.1103/PhysRevE.77.046119. Relevance: stability under perturbation, related to KliqueASP's counterfactual edits.
- ALREADY CITED (relevant here): Gebser, Kaufmann, Schaub 2009 (projected enumeration) and Alviano, Dodaro, Ricca 2014 (cautious consequences). These are the ASP mechanisms for enumerating optima and computing pair-level invariants.

### Inferences
- Combined, Good et al., Dinh et al. and Lancichinetti–Fortunato support this claim: "co-membership that holds in all optimal partitions (cautious) versus in some (brave) is a principled, exact answer to the degeneracy problem, which existing work handles by sampling heuristic runs." Phrase this as the paper's own positioning, since none of these sources states it.

### Gaps
- No prior work was found that computes co-membership invariants exactly over all modularity-optimal partitions. This is plausibly novel, but it was not exhaustively checked.

---

### Count
About 75 entries: about 22 ALREADY CITED, about 53 NEW. About 25 of the NEW entries are [V] (verified via Crossref/arXiv/publisher in this session) and the rest are [K] (check on DBLP before inserting).
