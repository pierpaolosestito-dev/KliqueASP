# Related work for KliqueASP: network-analysis tools, mapping data to KGs, and digital humanities / historical networks

Legend
- **ALREADY CITED**: the work is in journal/references.bib (checked against the keys and titles in the file). **NEW**: the work is not there.
- **[V]**: the bibliographic data was checked in this session against a publisher, DBLP, IETF or W3C page, or a repository page (link given).
- **[K]**: the data comes from standard bibliographic knowledge. It was **not** re-checked in this session, because automated access to DBLP was blocked (Anubis bot protection) and the search budget ran out. Check every [K] DOI before it goes into the .bib file.
- The current related-work section (11-related.tex) has no paragraph on network-analysis software, data-to-KG mapping, DH/historical networks or benchmark provenance. The only ASP-web work it cites is ASP-Chef (`DBLP:journals/tplp/AlvianoRF25`), whose bib entry is not in the key list I extracted. Check that this key is actually defined in references.bib.

## Q1. Network-analysis software and libraries, temporal network tools, visual analytics of networks

### Takeaway
General-purpose network-analysis software splits into libraries (NetworkX, igraph, graph-tool, SNAP, statnet) and desktop or interactive applications (Gephi, Cytoscape, Pajek, UCINET, visone, NodeXL). Temporal tools (Teneto, Raphtory, tnetwork) are separate libraries. None of these tools has a declarative or logic-based analysis layer, explanations (witnesses, why-not, brave/cautious membership), or configuration-driven mapping of arbitrary JSON. Every relevant item here is NEW: references.bib cites no software tool.

### Cited Findings
- NEW [V] M. Bastian, S. Heymann, M. Jacomy. "Gephi: An Open Source Software for Exploring and Manipulating Networks." Proc. ICWSM 2009, vol. 3(1), pp. 361–362. DOI 10.1609/icwsm.v3i1.13937. Relevance: the reference interactive desktop tool for network exploration and visualization, without declarative or explainable analysis. — [AAAI OJS](https://ojs.aaai.org/index.php/ICWSM/article/view/13937). One ACM record gives the volume as "8"; AAAI says vol. 3 — [Gephi wiki](https://github.com/gephi/gephi/wiki/Official-papers)
- NEW [K] A. A. Hagberg, D. A. Schult, P. J. Swart. "Exploring Network Structure, Dynamics, and Function using NetworkX." Proc. 7th Python in Science Conf. (SciPy 2008), pp. 11–15. DOI 10.25080/TCWV9851. Relevance: the de facto Python library and a natural independent reference for checking results (KliqueASP's evaluation already checks against independent references). — not verified in this session
- NEW [K] G. Csárdi, T. Nepusz. "The igraph software package for complex network research." InterJournal Complex Systems, 1695, 2006. URL https://igraph.org. Relevance: a C/R/Python library with clique, k-core and community algorithms, i.e. the dedicated algorithms that 11-related.tex says are faster. — not verified
- NEW [K] T. P. Peixoto. "The graph-tool python library." figshare, 2014. DOI 10.6084/m9.figshare.1164194. Relevance: a high-performance C++/Python library (inference, motifs). — not verified
- NEW [K] J. Leskovec, R. Sosič. "SNAP: A General-Purpose Network Analysis and Graph-Mining Library." ACM TIST 8(1):1:1–1:20, 2016. DOI 10.1145/2898361. Relevance: SNAP is also the source of the Bitcoin OTC dataset used in the case studies. — not verified
- NEW [K] P. Shannon et al. "Cytoscape: A Software Environment for Integrated Models of Biomolecular Interaction Networks." Genome Research 13(11):2498–2504, 2003. DOI 10.1101/gr.1239303. Relevance: an extensible network-visualization platform with an app ecosystem; typed and attributed networks. — not verified
- NEW [K] V. Batagelj, A. Mrvar. "Pajek — Analysis and Visualization of Large Networks." In M. Jünger, P. Mutzel (eds.), Graph Drawing Software, Springer, 2004, pp. 77–103. DOI 10.1007/978-3-642-18638-7_4. Relevance: a classic SNA tool (cores, two-mode networks such as Davis). — not verified
- NEW [K] U. Brandes, D. Wagner. "visone — Analysis and Visualization of Social Networks." In Graph Drawing Software, Springer, 2004, pp. 321–340. DOI 10.1007/978-3-642-18638-7_15. Relevance: an SNA tool focused on analytic visualization (centrality layouts). — not verified
- NEW [K] S. P. Borgatti, M. G. Everett, L. C. Freeman. UCINET for Windows: Software for Social Network Analysis. Analytic Technologies, Harvard MA, 2002. Relevance: the standard SNA package (cliques, n-clans, k-plexes, cores), the closest in task set to KliqueASP's cohesive-subgraph tasks. — not verified
- NEW [K] M. Smith, B. Shneiderman, N. Milic-Frayling, E. Mendes Rodrigues, V. Barash, C. Dunne, T. Capone, A. Perer, E. Gleave. "Analyzing (social media) networks with NodeXL." Proc. Communities & Technologies 2009, pp. 255–264. DOI 10.1145/1556460.1556497. Also D. Hansen, B. Shneiderman, M. Smith, Analyzing Social Media Networks with NodeXL, Morgan Kaufmann 2011 (2nd ed. 2020). Relevance: a spreadsheet-driven network analysis tool for non-programmers. — not verified
- NEW [K] M. S. Handcock, D. R. Hunter, C. T. Butts, S. M. Goodreau, M. Morris. "statnet: Software Tools for the Representation, Visualization, Analysis and Simulation of Network Data." J. Statistical Software 24(1), 2008. DOI 10.18637/jss.v024.i01. Relevance: the R ecosystem for SNA. — not verified
- NEW (grey literature) Neo4j Graph Data Science library, documentation at https://neo4j.com/docs/graph-data-science/. Relevance: graph algorithms run inside a property-graph DBMS. I found no peer-reviewed paper; cite the documentation or M. Needham, A. Hodler, *Graph Algorithms*, O'Reilly 2019 [K].
- NEW [V for software and paper] Teneto, a Python package for temporal networks by W. H. Thompson. The reference paper is W. H. Thompson, P. Brantefors, P. Fransson, "From static to temporal network theory: Applications to functional brain connectivity", Network Neuroscience 1(2):69–99. DOI 10.1162/NETN_a_00011 — [MIT Press](https://cognet.mit.edu/journal/10.1162/netn_a_00011), [Zenodo](https://zenodo.org/records/2535994). The search snippet says 2018, but vol. 1(2) dates the article to 2017; check. No JOSS paper was found for Teneto.
- NEW [K] B. Steer et al. "Raphtory: The temporal graph engine for Rust and Python." J. Open Source Software 9(95):5940, 2024. DOI 10.21105/joss.05940. Relevance: a temporal-graph engine with time windows and views, comparable to KliqueASP's temporal windows. — not verified; check volume, issue and DOI
- NEW [V] T. von Landesberger, A. Kuijper, T. Schreck, J. Kohlhammer, J. J. van Wijk, J.-D. Fekete, D. W. Fellner. "Visual Analysis of Large Graphs: State-of-the-Art and Future Research Challenges." CGF 30(6):1719–1749, 2011. DOI 10.1111/j.1467-8659.2011.01898.x. [K: not re-verified]
- NEW [V] F. Beck, M. Burch, S. Diehl, D. Weiskopf. "A Taxonomy and Survey of Dynamic Graph Visualization." CGF 36(1):133–159, 2017 (online Jan 2016). DOI 10.1111/cgf.12791. Relevance: temporal and dynamic networks, animation vs. timeline. — [Wiley](https://onlinelibrary.wiley.com/doi/abs/10.1111/cgf.12791)
- NEW [V] C. Nobre, M. Meyer, M. Streit, A. Lex. "The State of the Art in Visualizing Multivariate Networks." CGF 38(3):807–832, 2019 (EuroVis STAR). DOI 10.1111/cgf.13728. Relevance: typed and attributed networks, i.e. KliqueASP's typed KGs with groups. Author order differs between sources; DBLP key NobreMSL19 implies Nobre, Meyer, Streit, Lex. — [Wiley](https://onlinelibrary.wiley.com/doi/abs/10.1111/cgf.13728), [DBLP](https://dblp.org/rec/journals/cgf/NobreMSL19.html)
- NEW [V] Origraph (K. Bigelow, C. Nobre, M. Meyer, A. Lex), "Origraph: Interactive Network Wrangling", IEEE VAST 2019, arXiv 1812.06337. DOI [K] 10.1109/VAST47406.2019.8986909. Relevance: deriving networks from tabular data interactively, the closest VIS analogue of KliqueASP's JSON-to-graph mapping. — [arXiv](https://arxiv.org/pdf/1812.06337)
- NEW [V] H. Li, G. Appleby, C. Brumar, R. Chang, A. Suh. "Knowledge Graphs in Practice: Characterizing their Users, Challenges, and Visualization Opportunities." IEEE TVCG 30(1), 2024 (VIS 2023), arXiv 2304.01311. DOI [K] 10.1109/TVCG.2023.3326904. Relevance: an interview study of KG practitioners' needs. — [arXiv](https://arxiv.org/pdf/2304.01311)
- NEW [V] R. A. Rossi et al. "Interactive Visual Graph Mining and Learning." ACM TIST 9(5), 2018. DOI 10.1145/3200764. Relevance: interactive graph analytics. — [ACM](https://dl.acm.org/doi/abs/10.1145/3200764). The full author list was not checked.

### Inferences
- A short "network-analysis software" paragraph could group the libraries (NetworkX, igraph, graph-tool, SNAP, statnet), the SNA applications (UCINET, Pajek, visone, Gephi, Cytoscape, NodeXL), DB-embedded analytics (Neo4j GDS) and temporal engines (Teneto, Raphtory). The contrast would be that they provide fast imperative algorithms and visualization, but no declarative specification, certificates, why-not or counterfactual explanations, or reasoning across alternative scenarios.
- Origraph and Nobre et al. support the multivariate (typed and grouped) network view; Beck et al. supports temporal windows.

### Gaps
- tnetwork (R. Cazabet): I could not verify a citable paper. The software is at https://github.com/Yquetzal/tnetwork.
- No peer-reviewed reference was found for the Neo4j GDS library.
- I did not find a survey on "explainable interactive graph analytics" in this session. GNN explainability surveys (e.g., Yuan et al., IEEE TPAMI 2023) are probably off-topic.

## Q2. Mapping heterogeneous data to KGs (R2RML, RML, YARRRML, JSON-LD, JSONPath, SPARQL-Generate, JSON Schema, OBDA/Ontop, PG-Schema)

### Takeaway
KliqueASP's JSON + JSONPath configuration is a lightweight declarative mapping from arbitrary JSON to a typed temporal property-graph model. Its closest relatives are RML/YARRRML, which use JSONPath iterators for JSON sources, and SPARQL-Generate. Its schema validation relates to JSON Schema, and its target model to PG-Schema. All of these works are NEW except the property-graph model (Angles18) and SHACL, which are ALREADY CITED.

### Cited Findings
- NEW [K] S. Das, S. Sundara, R. Cyganiak. *R2RML: RDB to RDF Mapping Language.* W3C Recommendation, 27 Sept 2012. https://www.w3.org/TR/r2rml/. Relevance: the standard declarative mapping, relational sources only.
- NEW [V] A. Dimou, M. Vander Sande, P. Colpaert, R. Verborgh, E. Mannens, R. Van de Walle. "RML: A Generic Language for Integrated RDF Mappings of Heterogeneous Data." LDOW 2014 (WWW workshop), CEUR-WS Vol-1184. Relevance: extends R2RML to JSON, XML and CSV, with JSONPath as the reference formulation for JSON. — [DBLP](https://dblp.org/rec/conf/www/DimouSCVMW14.html), [PDF](http://events.linkeddata.org/ldow2014/papers/ldow2014_paper_01.pdf)
- NEW [K] P. Heyvaert, B. De Meester, A. Dimou, R. Verborgh. "Declarative Rules for Linked Data Generation at Your Fingertips!" (YARRRML). ESWC 2018 Satellite Events, LNCS 11155, pp. 213–217. DOI 10.1007/978-3-319-98192-5_40. Relevance: a human-friendly YAML syntax for RML, an analogue of KliqueASP's JSON config. — not verified
- NEW [K] A. Iglesias-Molina et al. "The RML Ontology: A Community-Driven Modular Redesign After a Decade of Experience in Mapping Heterogeneous Data to RDF." ISWC 2023, LNCS 14266. DOI 10.1007/978-3-031-47243-5_9. — not verified
- NEW [K] D. Van Assche, T. Delva, G. Haesendonck, P. Heyvaert, B. De Meester, A. Dimou. "Declarative RDF graph generation from heterogeneous (semi-)structured data: A systematic literature review." J. Web Semantics 75:100753, 2023. DOI 10.1016/j.websem.2022.100753. Relevance: a survey to cite for the mapping-language landscape. — not verified
- NEW [K] M. Lefrançois, A. Zimmermann, N. Bakerally. "A SPARQL Extension for Generating RDF from Heterogeneous Formats." ESWC 2017, LNCS 10249, pp. 35–50. DOI 10.1007/978-3-319-58068-5_3 (SPARQL-Generate). — not verified
- NEW [K] M. Sporny, D. Longley, G. Kellogg, M. Lanthaler, P.-A. Champin, N. Lindström. *JSON-LD 1.1.* W3C Recommendation, 16 July 2020. https://www.w3.org/TR/json-ld11/. Relevance: JSON-LD annotates JSON with a context, whereas KliqueASP maps unannotated JSON through external paths.
- NEW [V] S. Gössner, G. Normington, C. Bormann (eds.). *JSONPath: Query Expressions for JSON.* RFC 9535, IETF Proposed Standard, Feb 2024. DOI 10.17487/RFC9535. Relevance: the standard for KliqueASP's path expressions. — [IETF datatracker](https://datatracker.ietf.org/doc/rfc9535/)
- NEW [V] F. Pezoa, J. L. Reutter, F. Suárez, M. Ugarte, D. Vrgoč. "Foundations of JSON Schema." WWW 2016, pp. 263–273. DOI 10.1145/2872427.2883029. Relevance: the formal basis for the schema validation of configs. — [WWW2016 proceedings PDF](https://archives.iw3c2.org/www2016/WWW2016-Proceedings/proceedings/p263.pdf)
- NEW [V] L. Attouche, M.-A. Baazizi, D. Colazzo, G. Ghelli, C. Sartiani, S. Scherzinger. "Validation of Modern JSON Schema: Formalization and Complexity." POPL 2024 (PACMPL 8). arXiv 2307.10034. DOI [K] 10.1145/3632891. — [arXiv](https://arxiv.org/pdf/2307.10034)
- NEW [K] P. Bourhis, J. L. Reutter, F. Suárez, D. Vrgoč. "JSON: Data model, Query languages and Schema specification." PODS 2017, pp. 123–135. DOI 10.1145/3034786.3056120. — not verified
- NEW [K] A. Wright, H. Andrews, B. Hutton, G. Dennis. *JSON Schema: A Media Type for Describing JSON Documents*, draft 2020-12. https://json-schema.org/draft/2020-12.
- NEW [V] R. Angles, A. Bonifati, S. Dumbrava, G. Fletcher, A. Green, J. Hidders, B. Li, L. Libkin, V. Marsault, W. Martens, F. Murlak, S. Plantikow, O. Savković, M. Schmidt, J. Sequeda, S. Staworko, D. Tomaszuk, H. Voigt, D. Vrgoč, M. Wu, D. Živković. "PG-Schema: Schemas for Property Graphs." Proc. ACM Manag. Data 1(2), Art. 198, 2023 (SIGMOD 2023). DOI 10.1145/3589778. Relevance: schemas for property graphs, comparable to KliqueASP's typed node and edge model. — [Edinburgh Research Explorer](https://www.research.ed.ac.uk/en/publications/pg-schemas-schemas-for-property-graphs/). The author list is from [K] knowledge; check it.
- NEW [K] R. Angles et al. "PG-Keys: Keys for Property Graphs." SIGMOD 2021, pp. 2423–2436. DOI 10.1145/3448016.3457561.
- NEW [K] ISO/IEC 39075:2024, *Information technology — Database languages — GQL.* Relevance: standard property-graph query language.
- ALREADY CITED: Angles18 ("The Property Graph Database Model"), AnglesABHRV17, KnublauchK17 (SHACL).
- NEW [K] A. Poggi, D. Lembo, D. Calvanese, G. De Giacomo, M. Lenzerini, R. Rosati. "Linking Data to Ontologies." J. Data Semantics X, LNCS 4900, pp. 133–173, 2008. DOI 10.1007/978-3-540-77688-8_5. Relevance: the founding OBDA paper. — not verified
- NEW [K] D. Calvanese, B. Cogrel, S. Komla-Ebri, R. Kontchakov, D. Lanti, M. Rezk, M. Rodriguez-Muro, G. Xiao. "Ontop: Answering SPARQL queries over relational databases." Semantic Web 8(3):471–487, 2017. DOI 10.3233/SW-160217. — not verified
- NEW [K] G. Xiao, D. Calvanese, R. Kontchakov, D. Lembo, A. Poggi, R. Rosati, M. Zakharyaschev. "Ontology-Based Data Access: A Survey." IJCAI 2018, pp. 5511–5519. DOI 10.24963/ijcai.2018/777. — not verified

### Inferences
- Suggested positioning: KliqueASP's configuration is a mapping in the R2RML/RML family (declarative and source-agnostic, using JSONPath per RFC 9535). Its target is a typed temporal property-graph projection rather than RDF, and it is materialized into ASP facts. The JSON Schema validation of configs relates to Pezoa et al. Capability gating is a schema-derived check of which tasks the mapped data can support, with no direct counterpart in RML or OBDA (an inference to state carefully).
- OBDA (Ontop) is virtual; KliqueASP materializes. This contrast fits in one sentence.

### Gaps
- I did not search for a mapping language that targets property graphs from JSON specifically (e.g., an RML-to-property-graph extension). The literature may exist but was not verified.

## Q3. KG definitions, surveys and quality

### Takeaway
Hogan et al. (ACM CSUR 2021) is the standard KG survey. Ehrlinger & Wöß (2016) and the Dagstuhl report (Bonatti et al.) cover definitions. Zaveri et al. and Paulheim cover quality and refinement. All are NEW; references.bib has no KG survey, only alviano2026declarative and the specific KG visualization works in 11-related.tex.

### Cited Findings
- NEW [V] A. Hogan, E. Blomqvist, M. Cochez, C. d'Amato, G. de Melo, C. Gutierrez, S. Kirrane, J. E. Labra Gayo, R. Navigli, S. Neumaier, A.-C. Ngonga Ngomo, A. Polleres, S. M. Rashid, A. Rula, L. Schmelzeisen, J. Sequeda, S. Staab, A. Zimmermann. "Knowledge Graphs." ACM Computing Surveys 54(4), Art. 71, 37 pp., 2021. DOI 10.1145/3447772. — [author PDF](http://gerard.demelo.org/papers/knowledge-graphs.pdf), [WU repository](https://research.wu.ac.at/en/publications/knowledge-graphs-12/)
- NEW [K] L. Ehrlinger, W. Wöß. "Towards a Definition of Knowledge Graphs." SEMANTiCS 2016 Posters & Demos, CEUR-WS Vol-1695, 2016. — not verified
- NEW [K] P. A. Bonatti, S. Decker, A. Polleres, V. Presutti. "Knowledge Graphs: New Directions for Knowledge Representation on the Semantic Web (Dagstuhl Seminar 18371)." Dagstuhl Reports 8(9):29–111, 2019. DOI 10.4230/DagRep.8.9.29. Relevance: frames KGs as a KR topic, a good fit for JLC. — not verified
- NEW [K] A. Zaveri, A. Rula, A. Maurino, R. Pietrobon, J. Lehmann, S. Auer. "Quality assessment for Linked Data: A Survey." Semantic Web 7(1):63–93, 2016. DOI 10.3233/SW-150175. Relevance: quality dimensions, related to the integrity and repair tasks. — not verified
- NEW [K] H. Paulheim. "Knowledge graph refinement: A survey of approaches and evaluation methods." Semantic Web 8(3):489–508, 2017. DOI 10.3233/SW-160218. — not verified
- NEW [K] S. Ji, S. Pan, E. Cambria, P. Marttinen, P. S. Yu. "A Survey on Knowledge Graphs: Representation, Acquisition, and Applications." IEEE TNNLS 33(2):494–514, 2022. DOI 10.1109/TNNLS.2021.3070843. — not verified

### Inferences
- For JLC, Hogan et al. and Bonatti et al. are enough to anchor the KG notion. Hogan et al. also covers temporal and contextual KGs and validation (SHACL), so it bridges to the cited SHACL and repair work.

### Gaps
- I did not search for temporal KG surveys specifically.

## Q4. Digital humanities and historical network research; networks in the history of science and psychology

### Takeaway
Historical network research has a well-established methodological literature (Wetherell 1998; Erickson 1997; Lemercier 2015; Düring & Eumann 2013; the Journal of Historical Network Research). Prosopographical KGs are the Linked Data counterpart (the Sampo series: BiographySampo, WarSampo). Network studies of the history of psychology exist (academic genealogies, journal-content networks), but **no network or KG study of the history of Italian psychology or of the Gestalt schools turned up**. That supports the novelty claim of use case 1 but needs a more careful search. All entries are NEW.

### Cited Findings
- NEW [V] B. H. Erickson. "Social Networks and History: A Review Essay." Historical Methods 30(3):149–157, 1997. DOI [K] 10.1080/01615449709601182. — found via [MDPI Religions special issue intro](https://www.mdpi.com/2077-1444/14/12/1543)
- NEW [V] C. Wetherell. "Historical Social Network Analysis." International Review of Social History 43 (Supplement), pp. 125–144, 1998. DOI 10.1017/S0020859000115123. — [Cambridge PDF](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/C432C5737BAFFD23AA668CFE6926E7F8/S0020859000115123a.pdf/historical-social-network-analysis.pdf)
- NEW [V] C. Lemercier. "Formal network methods in history: why and how?" In G. Fertig (ed.), Social Networks, Political Institutions, and Rural Societies, Brepols, 2015, pp. 281–310 (pages [K]). HAL halshs-00521527. — [HAL](https://shs.hal.science/halshs-00521527v1/document)
- NEW [V] M. Düring, U. Eumann. "Historische Netzwerkforschung. Ein neuer Ansatz in den Geschichtswissenschaften." Geschichte und Gesellschaft 39(3):369–390, 2013. DOI [K] 10.13109/gege.2013.39.3.369. — [ResearchGate](https://www.researchgate.net/publication/297440085_Historical_Network_Research_A_New_Approach_in_the_Historical_Sciences)
- NEW [V] Journal of Historical Network Research (open access, Univ. Luxembourg, since 2017), https://jhnr.net. A candidate venue to cite for the field. — [JHNR article](https://jhnr.net/articles/103/files/683daaf92a331.pdf)
- NEW [K] M. Düring, U. Eumann, M. Stark, L. von Keyserlingk (eds.). *Handbuch Historische Netzwerkforschung.* LIT Verlag, 2016.
- NEW [K] R. Ahnert, S. E. Ahnert, C. N. Coleman, S. B. Weingart. *The Network Turn: Changing Perspectives in the Humanities.* Cambridge Elements, Cambridge UP, 2020. DOI 10.1017/9781108866804. — not verified
- NEW [K] J. F. Padgett, C. K. Ansell. "Robust Action and the Rise of the Medici, 1400–1434." American J. Sociology 98(6):1259–1319, 1993. DOI 10.1086/230190. Relevance: the canonical historical SNA study with typed (marriage and economic) ties.
- NEW [K] C. N. Warren, D. Shore, J. Otis, L. Wang, M. Finegold, C. Shalizi. "Six Degrees of Francis Bacon: A Statistical Method for Reconstructing Large Historical Social Networks." DHQ 10(3), 2016. Relevance: reconstructing historical networks from sources with uncertainty.
- NEW [K] S. Graham, I. Milligan, S. Weingart. *Exploring Big Historical Data: The Historian's Macroscope.* Imperial College Press, 2016. DOI 10.1142/p981.
- NEW [K] F. Windhager, P. Federico, G. Schreder, K. Glinka, M. Dörk, S. Miksch, E. Mayr. "Visualization of Cultural Heritage Collection Data: State of the Art and Future Challenges." IEEE TVCG 25(6):2311–2330, 2019. DOI 10.1109/TVCG.2018.2830759.
- NEW [V] E. Hyvönen, P. Leskinen, M. Tamper, H. Rantala, E. Ikkala, J. Tuominen, K. Keravuori. "BiographySampo – Publishing and Enriching Biographies on the Semantic Web for Digital Humanities Research." ESWC 2019, LNCS 11503, pp. 574–589. DOI 10.1007/978-3-030-21348-0_37. Relevance: a prosopographical KG with network analysis of people, the closest analogue to the Psychology KG. — [Springer](https://link.springer.com/chapter/10.1007/978-3-030-21348-0_37). The full author list and volume are [K].
- NEW [V] E. Hyvönen. "Digital humanities on the Semantic Web: Sampo model and portal series." Semantic Web 14(4):729–744, 2023. DOI 10.3233/SW-223034. — [SAGE/IOS](https://journals.sagepub.com/doi/10.3233/SW-223034). Volume and pages are [K].
- NEW [K] M. Koho, E. Ikkala, P. Leskinen, M. Tamper, J. Tuominen, E. Hyvönen. "WarSampo knowledge graph: Finland in the Second World War as Linked Open Data." Semantic Web 12(2):265–278, 2021. DOI 10.3233/SW-200392. — not verified (the search did not surface it)
- NEW [V] M. Tamper, P. Leskinen, E. Hyvönen, R. Valjus, K. Keravuori. "Analyzing biography collections historiographically as Linked Data: Case National Biography of Finland." Semantic Web 14(2), 2023 (published online 2022). DOI not verified. — mentioned in [Aalto SeCo page](https://seco.cs.aalto.fi/projects/biografiasampo/en/)
- History of psychology and science (NEW):
  - [V] L. J. Wijsen, D. Borsboom, T. Cabaço, W. J. Heiser. "An Academic Genealogy of Psychometric Society Presidents." Psychometrika 84(2):562–588, 2019. DOI 10.1007/s11336-018-09651-4. Authors and pages are [K]. — [Springer](https://link.springer.com/article/10.1007/s11336-018-09651-4)
  - [K] C. D. Green, I. Feinerer, J. T. Burman. "Beyond the schools of psychology 1: A digital analysis of Psychological Review, 1894–1903." J. History of the Behavioral Sciences 49(2):167–189, 2013. DOI 10.1002/jhbs.21592. Relevance: a computational and network analysis of "schools" in early psychology, directly comparable to the Gestalt-school finding.
  - [K] S. V. David, B. Y. Hayden. "Neurotree: A Collaborative, Graphical Database of the Academic Genealogy of Neuroscience." PLoS ONE 7(10):e46608, 2012. DOI 10.1371/journal.pone.0046608.
  - [V] A co-authorship network of the Iberoamerican network of historians of psychology (RIPeHP), Interamerican Journal of Psychology, 2021 (Spanish). Authors not extracted. — [Redalyc](https://www.redalyc.org/journal/284/28474831006/html/)

### Inferences
- The DH literature stresses source criticism, incompleteness and uncertainty of historical data (Wetherell; Lemercier; Warren et al.). That maps directly onto KliqueASP's provenance projections, its brave/cautious reasoning across provenance scenarios, and its explicit world assumption. It is a strong argument for the DH relevance of section 07 (worlds).
- Sampo portals offer faceted search and fixed network views over prosopographical KGs. KliqueASP adds declarative cohesion and path tasks with explanations, which gives a clear contrast.

### Gaps
- I found no published network or KG study of the history of **Italian** psychology or of the **Gestalt** schools (Berlin, Graz, Trieste/Padua) in this session (one search). A targeted search in Italian (e.g., "storia della psicologia italiana rete", Giornale Italiano di Psicologia, Physis, Teorie & Modelli) is recommended.
- I did not find a specific peer-reviewed paper on uncertainty or fragmentary sources in historical network centrality (e.g., Düring's work in *The Connected Past*, OUP 2016). Its existence is plausible but unverified.
- Palladio (Stanford) and nodegoat are widely used DH network tools without canonical papers. Cite them by URL if needed (https://hdlab.stanford.edu/palladio/, https://nodegoat.net).

## Q5. ASP in web/browser deployments and ASP tools for end users

### Takeaway
clingo runs in the browser through the clingo-wasm (Emscripten) package. ASP Chef (Alviano et al.) is the main browser-based ASP environment and has a series of papers. Clingraph and earlier IDE and visualization tools (ASPIDE, Kara) are ASP visualization or end-user tools. ASP Chef (one paper) is ALREADY CITED; the rest are NEW.

### Cited Findings
- NEW [V] clingo-wasm: clingo compiled to WebAssembly with Emscripten. Solving runs in a web worker, all calls are asynchronous, and `restart()` aborts a long solve; npm version 0.3.2. https://github.com/domoritz/clingo-wasm. — [GitHub](https://github.com/domoritz/clingo-wasm), [npm](https://www.npmjs.com/package/clingo-wasm)
- ALREADY CITED (probably as `DBLP:journals/tplp/AlvianoRF25`; check the key) [V] M. Alviano, L. A. Rodriguez Reiners, D. Fusca(?). "ASP Chef Grows Mustache to Look Better." TPLP 25(4), 2025 (ICLP 2025), DOI 10.1017/S1471068425100094; arXiv 2505.24537. — [Cambridge](https://www.cambridge.org/core/journals/theory-and-practice-of-logic-programming/article/asp-chef-grows-mustache-to-look-better/A33A3F59D5A85B3361D323A15D7F1819). The co-author list beyond Alviano is [K]; check it.
- NEW [V] M. Alviano et al. "ASP Chef Chats with Large Language Models." IJCAI 2025 demo track. DOI 10.24963/ijcai.2025/1247. — [IJCAI](https://ijcai.org/proceedings/2025/1247)
- NEW [K] M. Alviano, D. Cirimele, L. A. Rodriguez Reiners. "Introducing ASP recipes and ASP Chef." ICLP 2023 Technical Communications, EPTCS 385, pp. 23–36(?). DOI 10.4204/EPTCS.385.23(?). — not verified
- NEW [K] M. Alviano, L. A. Rodriguez Reiners. "ASP Chef: Draw and Expand." KR 2024, pp. 720–730(?). DOI 10.24963/kr.2024/68(?). Relevance: graph drawing inside ASP Chef, the closest to KliqueASP's visualization of results. — not verified
- NEW [K] S. Hahn, O. Sabuncu, T. Schaub, T. Stolzmann. "Clingraph: ASP-based Visualization." LPNMR 2022, LNCS 13416, pp. 401–414. DOI 10.1007/978-3-031-15707-3_31(?). Relevance: renders answer sets as graphs. — not verified
- NEW [K] O. Febbraro, K. Reale, F. Ricca. "ASPIDE: Integrated Development Environment for Answer Set Programming." LPNMR 2011, LNCS 6645, pp. 317–330. DOI 10.1007/978-3-642-20895-9_37.
- NEW [K] C. Kloimüllner, J. Oetsch, J. Pührer, H. Tompits. "Kara: A System for Visualising and Visual Editing of Interpretations for Answer-Set Programs." INAP/WLP 2011, LNCS 7773, 2013. DOI 10.1007/978-3-642-41524-1_18.
- NEW [K] P. Cabalar, J. Fandinno, B. Muñiz. "A System for Explainable Answer Set Programming" (xclingo). ICLP 2020 TC, EPTCS 325, pp. 124–136. DOI 10.4204/EPTCS.325.19. Relevance: explanations for end users, complementary to the already-cited FandinnoS19.
- NEW [K] M. Gebser, B. Kaufmann, R. Kaminski, M. Ostrowski, T. Schaub, M. Schneider. "Potassco: The Potsdam Answer Set Solving Collection." AI Communications 24(2):107–124, 2011. DOI 10.3233/AIC-2011-0491.

### Inferences
- 11-related.tex could extend the "ASP in the browser" paragraph: clingo-wasm (the runtime), ASP Chef (recipes, Mustache rendering, drawing), Clingraph (visualization of answer sets) and xclingo (explanations). KliqueASP differs in having a fixed graph data model, generated programs, and task-specific explanations.

### Gaps
- Exact page ranges and DOIs of the ASP Chef ICLP 2023 TC and KR 2024 papers, and of Clingraph, were not verified (marked "(?)").
- I did not check whether "ASP-based visual tools by Alviano et al." includes further 2024–2026 papers (e.g., ASP Chef with Mustache in other venues).

## Q6. Benchmark datasets and their provenance

### Takeaway
The primary dataset papers are ALREADY CITED (Zachary77, DavisGG41, Read54, CartwrightH56, GenoisVFCSB15, GenoisB18, KumarSSF16). Useful NEW companions are Freeman's meta-analysis of Davis, Breiger's duality paper, Girvan–Newman (Karate community ground truth), the SNAP dataset collection, REV2 (Bitcoin OTC), Cattuto et al. (SocioPatterns infrastructure) and Hage & Harary (Gahuku-Gama signed graph).

### Cited Findings
- NEW [V] L. C. Freeman. "Finding Social Groups: A Meta-Analysis of the Southern Women Data." In R. Breiger, K. Carley, P. Pattison (eds.), *Dynamic Social Network Modeling and Analysis*, National Academies Press, 2003, pp. 39–97 (one source says 37–77; check). Relevance: compares 21 group-finding methods on Davis, a reference answer. — [ResearchGate](https://www.researchgate.net/publication/246188409_Finding_Groups_A_Meta-Analysis_of_the_Southern_Women_Data)
- NEW [K] R. L. Breiger. "The Duality of Persons and Groups." Social Forces 53(2):181–190, 1974. DOI 10.2307/2576011.
- NEW [K] M. Girvan, M. E. J. Newman. "Community structure in social and biological networks." PNAS 99(12):7821–7826, 2002. DOI 10.1073/pnas.122653799.
- NEW [K] J. Leskovec, A. Krevl. *SNAP Datasets: Stanford Large Network Dataset Collection.* http://snap.stanford.edu/data, 2014.
- NEW [K] S. Kumar, B. Hooi, D. Makhija, M. Kumar, C. Faloutsos, V. S. Subrahmanian. "REV2: Fraudulent User Prediction in Rating Platforms." WSDM 2018, pp. 333–341. DOI 10.1145/3159652.3159729. Relevance: the second paper that SNAP asks users of Bitcoin OTC to cite.
- NEW [K] C. Cattuto, W. Van den Broeck, A. Barrat, V. Colizza, J.-F. Pinton, A. Vespignani. "Dynamics of Person-to-Person Interactions from Distributed RFID Sensor Networks." PLoS ONE 5(7):e11596, 2010. DOI 10.1371/journal.pone.0011596.
- NEW [K] P. Hage, F. Harary. *Structural Models in Anthropology.* Cambridge UP, 1983. Relevance: the source of the signed Gahuku-Gama graph commonly used together with Read54.
- ALREADY CITED: Zachary77, DavisGG41, Read54, CartwrightH56, Heider46, GenoisVFCSB15, GenoisB18, KumarSSF16, alviano2026declarative.

### Inferences
- Citing Freeman (2003) and Girvan–Newman (2002) would back the claim that these benchmarks have "published answers" (09-case-studies.tex, line 4).

### Gaps
- Page range of Freeman 2003: sources disagree (37–77 vs. my recollection of 39–97). Check against the NAP book page.
- Whether SNAP's Bitcoin OTC page asks users to cite both KumarSSF16 and REV2 was not re-checked in this session.

---
Count: about 75 distinct entries (about 64 NEW, 11+ ALREADY CITED). Verification status: about 27 [V], the rest [K]. DBLP API and page access was blocked in this environment, so every [K] DOI should be checked against DBLP or the publisher before it is added to references.bib.
