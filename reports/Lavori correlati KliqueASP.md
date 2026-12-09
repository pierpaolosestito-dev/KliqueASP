# Mappare i lavori correlati per KliqueASP su JLC

**In sintesi.** Le note contengono circa **330 lavori distinti** pertinenti al paper KliqueASP per il *Journal of Logic and Computation*, dopo l'eliminazione dei duplicati. Circa **60 sono già citati**, ma **29 chiavi usate nel testo non hanno una voce in `references.bib`**. Gli altri **circa 270 sono nuovi**. Le lacune più gravi per un revisore JLC sono cinque. Primo, il paper cita pochissimi lavori sulle spiegazioni in ASP; ne manca uno pubblicato **nella stessa rivista** (xASP2, *J. Logic Comput.* 2024). Secondo, mancano i riferimenti di complessità per i vincoli deboli e per il ragionamento brave/cautious sugli ottimi (Buccafurri–Leone–Rullo, Wagner, Krentel). Terzo, mancano le linee esatte e dichiarative per modularità e clustering vincolato (Miyauchi et al., Bayan, Dao–Duong–Vrain, Davidson–Ravi). Quarto, mancano i modelli di grafi temporali con semantica dei cammini (T-GQL, Temporal RPQ, Gradoop). Quinto, manca la letteratura algoritmica sui grafi temporali (cammini vs walk, separatori temporali). Le ricerche sostengono quattro punti di novità: nessun encoding ASP di modularità, s-plex o k-core; nessuna aggregazione brave/cautious su mondi di provenienza; nessuna co-appartenenza cautious esatta tra gli ottimi di modularità; nessun motivo tipato e temporale con assenze locali a mondo chiuso. **Questi punti poggiano però sull'assenza di risultati, non su una prova.** DBLP ha bloccato l'accesso automatico per tutta la sessione, quindi la verifica è passata da Crossref e dalle pagine degli editori. Le voci [K] vanno controllate prima di entrare nel `.bib`. Le note segnalano anche problemi concreti nel paper: il file `sample-ceur.bib`, da cui dipendono 29 chiavi, non è nel repository. `CalimeriFGIKKLM20` è usato per un'affermazione che non sostiene. L'affermazione Θ₂ᵖ in `07-worlds.tex` è priva di citazione. Una frase di `11-related.tex` è contraddetta dalla letteratura sui grafi temporali.

**Legenda.** **GIÀ CITATO** significa che la chiave compare nei `\cite` di `journal/sections/*.tex` o `main.tex`. Tra parentesi c'è la chiave; "†" indica che la chiave è usata nel testo ma non è definita in `references.bib`. **NUOVO** significa che il lavoro non è citato. **[V]** indica metadati controllati in sessione su Crossref, sull'editore, su arXiv, su IETF/W3C o su un repository; il link DOI è la fonte. **[K]** indica metadati dalla memoria del ricercatore, non riaperti in sessione: vanno verificati. **[V/K]** indica che l'esistenza è confermata ma alcuni campi (pagine, volume, sede) non lo sono.

## Trenta lavori nuovi da aggiungere per primi

La selezione privilegia quattro criteri: l'affinità con la rivista (logica e KR), il sostegno ad affermazioni già presenti nel testo, il confronto diretto con un task di KliqueASP, e il rischio che un revisore ne noti l'assenza. Le voci sono raggruppate per obiettivo. Il dettaglio bibliografico è nelle tabelle tematiche più sotto.

| # | Lavoro | Ver. | Perché è prioritario |
|---|---|---|---|
| 1 | Alviano, Trieu, Son, Balduccini. *The XAI system for answer set programming xASP2*. J. Logic Comput. 34(8), 2024. [10.1093/logcom/exae036](https://doi.org/10.1093/logcom/exae036) | [V] | Stessa rivista; coautore Alviano; il sistema esplicativo ASP generico a cui contrapporre i certificati specifici per task |
| 2 | Kakas, Kowalski, Toni. *Abductive Logic Programming*. J. Logic Comput. 2(6), 1992. [10.1093/logcom/2.6.719](https://doi.org/10.1093/logcom/2.6.719) | [V] | Stessa rivista; base dei controfattuali come abduzione |
| 3 | Buccafurri, Leone, Rullo. *Enhancing Disjunctive Datalog by Constraints*. IEEE TKDE 12(5), 2000. [10.1109/69.877512](https://doi.org/10.1109/69.877512) | [V] | Introduce i vincoli deboli e la complessità di brave/cautious sugli ottimi |
| 4 | Wagner. *Bounded Query Classes*. SIAM J. Comput. 19(5), 1990. [10.1137/0219058](https://doi.org/10.1137/0219058) | [V] | Riferimento per Θ₂ᵖ = P^NP[log], oggi non citato in 07-worlds |
| 5 | Krentel. *The Complexity of Optimization Problems*. STOC 1986. [10.1145/12130.12138](https://doi.org/10.1145/12130.12138) | [V] | Valori di ottimo in FP^NP[log]; sostiene l'argomento delle "tre chiamate di ottimizzazione" |
| 6 | Good, de Montjoye, Clauset. *Performance of modularity maximization in practical contexts*. Phys. Rev. E 81, 046106, 2010. [10.1103/PhysRevE.81.046106](https://doi.org/10.1103/PhysRevE.81.046106) | [V] | Degenerazione degli ottimi di modularità; motiva le sonde di coppia |
| 7 | Miyauchi, Sonobe, Sukegawa. *Exact clustering via integer programming and maximum satisfiability*. AAAI 2018. [10.1609/aaai.v32i1.11519](https://doi.org/10.1609/aaai.v32i1.11519) | [K] | Modularità esatta con MaxSAT+IP: il precedente logico più vicino |
| 8 | Aref, Mostajabdaveh, Chheda. *Bayan algorithm…*. Phys. Rev. E 110, 044315, 2024. [10.1103/PhysRevE.110.044315](https://doi.org/10.1103/PhysRevE.110.044315) | [V] | Lo stato dell'arte della modularità esatta (branch-and-cut) |
| 9 | Dao, Duong, Vrain. *Constrained clustering by constraint programming*. Artif. Intell. 244, 2017. [10.1016/j.artint.2015.05.006](https://doi.org/10.1016/j.artint.2015.05.006) | [V] | Must-link/cannot-link in un framework dichiarativo (CP) |
| 10 | Davidson, Ravi. *Clustering with constraints: feasibility issues and the k-means algorithm*. SIAM SDM 2005. [10.1137/1.9781611972757.13](https://doi.org/10.1137/1.9781611972757.13) | [V] | La fattibilità di must-link/cannot-link è NP-completa; giustifica la diagnosi dei vincoli |
| 11 | Ganji, Bailey, Stuckey. *A Declarative Approach to Constrained Community Detection*. CP 2017. [10.1007/978-3-319-66158-2_31](https://doi.org/10.1007/978-3-319-66158-2_31) | [V] | Il controaltare dichiarativo (CP/MiniZinc) più vicino al task delle comunità |
| 12 | Régin. *Using Constraint Programming to Solve the Maximum Clique Problem*. CP 2003. [10.1007/978-3-540-45193-8_43](https://doi.org/10.1007/978-3-540-45193-8_43) | [V] | Clique massima in CP |
| 13 | Li, Quan. *An Efficient Branch-and-Bound Algorithm Based on MaxSAT for the Maximum Clique Problem*. AAAI 2010. [10.1609/aaai.v24i1.7536](https://doi.org/10.1609/aaai.v24i1.7536) | [V] | Clique massima con ragionamento MaxSAT, il parente logico dell'ottimizzazione ASP |
| 14 | Pattillo, Youssef, Butenko. *On clique relaxation models in network analysis*. EJOR 226(1), 2013. [10.1016/j.ejor.2012.10.021](https://doi.org/10.1016/j.ejor.2012.10.021) | [K] | Tassonomia delle rilassazioni (s-plex, k-core, ecc.) |
| 15 | Malliaros, Giatsidis, Papadopoulos, Vazirgiannis. *The core decomposition of networks*. VLDB J. 29(1), 2020. [10.1007/s00778-019-00587-4](https://doi.org/10.1007/s00778-019-00587-4) | [K] | Il survey di riferimento sui k-core |
| 16 | Chang, Xu, Strash (kPlexS), PVLDB 16(2), 2022 **e** Gao et al. (kPEX), PVLDB 18, 2024. [PDF](https://www.vldb.org/pvldb/vol16/p127-chang.pdf), [10.14778/3705829.3705851](https://doi.org/10.14778/3705829.3705851) | [V] | Sostengono la frase "dedicated algorithms are faster", oggi senza citazione |
| 17 | Arenas, Bahamondes, Aghasadeghi, Stoyanovich. *Temporal Regular Path Queries*. ICDE 2022. [10.1109/ICDE53745.2022.00226](https://doi.org/10.1109/icde53745.2022.00226) | [V] | Smentisce la frase di 11-related sui cammini temporali |
| 18 | Debrouvier et al. *A model and query language for temporal graph databases* (T-GQL). VLDB J. 30(5), 2021. [10.1007/s00778-021-00675-4](https://doi.org/10.1007/s00778-021-00675-4) | [V] | Property graph a intervalli con cammini temporali |
| 19 | Angles et al. *PG-Schema*. PACMMOD 1(2), 2023. [10.1145/3589778](https://doi.org/10.1145/3589778) **e** *PG-Keys*. SIGMOD 2021. [10.1145/3448016.3457561](https://doi.org/10.1145/3448016.3457561) | [V] | Standard per schemi e vincoli di property graph tipati |
| 20 | Spinrath, Bonifati, Echahed. *Repairing Property Graphs under PG-Constraints*. PVLDB 19, 2026. [10.14778/3797919.3797929](https://doi.org/10.14778/3797919.3797929) | [V] | Il concorrente più diretto del livello integrità/riparazioni |
| 21 | Ahmetaj, David, Ortiz, Polleres, Shehu, Šimkus. *Reasoning about Explanations for Non-validation in SHACL*. KR 2021. [10.24963/kr.2021/2](https://doi.org/10.24963/kr.2021/2) | [V] | Riparazioni SHACL come spiegazioni, legate all'abduzione |
| 22 | Arenas, Bertossi, Chomicki. *Answer sets for consistent query answering in inconsistent databases*. TPLP 3(4–5), 2003. [10.1017/s1471068403001832](https://doi.org/10.1017/s1471068403001832) | [V] | Riparazioni specificate come answer set |
| 23 | Allen. *Maintaining knowledge about temporal intervals*. CACM 26(11), 1983. [10.1145/182.358434](https://doi.org/10.1145/182.358434) | [V] | coValid e orderedByStart sono (unioni di) relazioni di Allen |
| 24 | Casteigts, Himmel, Molter, Zschoche. *Finding temporal paths under waiting time constraints*. Algorithmica 83(9), 2021. [10.1007/s00453-021-00831-w](https://doi.org/10.1007/s00453-021-00831-w) | [V] | Cammini temporali NP-hard, walk polinomiali: la distinzione usata dal sistema |
| 25 | Zschoche, Fluschnik, Molter, Niedermeier. *The complexity of finding small separators in temporal graphs*. JCSS 107, 2020. [10.1016/j.jcss.2019.07.006](https://doi.org/10.1016/j.jcss.2019.07.006) | [V] | I separatori temporali sono NP-hard; base delle spiegazioni "nessun percorso" |
| 26 | Bhawalkar et al. *The Anchored k-Core Problem*. SIAM J. Discrete Math. 29(3), 2015. [10.1137/14097032x](https://doi.org/10.1137/14097032x) **e** Zhou et al. *K-Core Maximization: An Edge Addition Approach*. IJCAI 2019. [10.24963/ijcai.2019/676](https://doi.org/10.24963/ijcai.2019/676) | [V] | Controparte algoritmica del controfattuale k-core |
| 27 | Eiter, Geibinger, Oetsch. *Contrastive Explanations for Answer-Set Programs*. JELIA 2023. [10.1007/978-3-031-43619-2_6](https://doi.org/10.1007/978-3-031-43619-2_6) | [V] | L'analogo ASP più vicino del why-not per ri-ottimizzazione |
| 28 | Green, Karvounarakis, Tannen. *Provenance Semirings*. PODS 2007. [10.1145/1265530.1265535](https://doi.org/10.1145/1265530.1265535) | [V] | La politica any/all sulle fonti è una valutazione nel semianello booleano |
| 29 | Fichte, Gaggl, Rusovac. *Rushing and Strolling among Answer Sets*. AAAI 2022. [10.1609/aaai.v36i5.20506](https://doi.org/10.1609/aaai.v36i5.20506) **e** Alrabbaa, Rudolph, Schweizer. *Faceted Answer-Set Navigation*. RuleML+RR 2018. [10.1007/978-3-319-99906-7_14](https://doi.org/10.1007/978-3-319-99906-7_14) | [V] | Le "facets" coincidono con la categoria brave-only del sistema |
| 30 | Kovanen et al. *Temporal motifs in time-dependent networks*. J. Stat. Mech. 2011. [10.1088/1742-5468/2011/11/P11005](https://doi.org/10.1088/1742-5468/2011/11/p11005) **e** Liu, Guarrasi, Sarıyüce. *Temporal network motifs: models, limitations, evaluation*. IEEE TKDE 35(1), 2023. [10.1109/TKDE.2021.3077495](https://doi.org/10.1109/tkde.2021.3077495) | [V] | Definizione originale dei motivi temporali e limiti dei modelli a finestra singola |

Dopo questi, i candidati più utili sono quattro gruppi. Il primo è Potassco (AI Commun. 2011) e Potassco 5.0 (KI 2018), per citare clingo come sistema. Il secondo è la triade Datalog di contrasto: Temporal Vadalog (TPLP 2025), KG-Roar (PVLDB 2023) e SociaLite (ICDE 2013). Il terzo sono le coppie Davis 1967 / Aref–Mason–Wilson 2020 per le triadi segnate, e Galimberti et al. 2018 / Cattuto et al. 2010 per SocioPatterns. Il quarto è RML / RFC 9535 per la mappatura JSON.

### Punti di novità sostenuti dalle ricerche, con riserva

Le note convergono su sei punti che il paper può rivendicare. Vanno però formulati come "per quanto ci risulta", perché **si basano sull'assenza di risultati in ricerche non esaustive, con DBLP inaccessibile e Crossref limitato da rate limit**.

- **Nessun encoding ASP pubblicato di massimizzazione della modularità, di s-plex/k-plex o di peeling k-core.** Le ricerche hanno restituito solo approcci CP, ILP e MaxSAT. I precedenti logici più vicini sono Miyauchi et al. 2018 (MaxSAT+IP) e Ganji et al. 2017 (CP).
- **Nessun lavoro calcola in modo esatto la co-appartenenza cautious/brave su tutte le partizioni che massimizzano la modularità.** La letteratura affronta la degenerazione campionando esecuzioni euristiche (consensus clustering, esplorazione del paesaggio delle soluzioni). Nessuna fonte formula la lettura "cautious = in ogni ottimo": è il posizionamento proprio del paper.
- **Nessuna aggregazione brave/cautious su scenari di provenienza indotti dalle fonti**, per task di analisi di KG come clique, motivi e modularità. Il lavoro più vicino sui grafi incerti usa mondi probabilistici con archi indipendenti, in numero esponenziale (Mukherjee et al.; Bonchi et al.).
- **Nessuno studio di bilanciamento strutturale tra mondi di provenienza alternativi.** Il più vicino è il bilanciamento multirelazionale di Szell et al. 2010.
- **Nessun motivo definito con archi negati espliciti (assenze) in grafi tipati e temporali.** La negazione nei pattern esiste solo nei linguaggi di query (`NOT EXISTS` in Cypher/GQL). Gli unici precedenti per i quasi-match con difetti minimi sono il matching approssimato (TALE) e i graphlet tipati.
- **Nessun precedente diretto per due problemi di aggiunta di archi:** l'aggiunta minima per creare un motivo o un cammino tipato, e quella per completare un s-plex. Per il k-core i precedenti esistono (anchored k-core, k-core maximization).

Due ulteriori assenze sono più deboli. Non è stato trovato uno studio di rete o di KG sulla storia della psicologia italiana o delle scuole della Gestalt (una sola ricerca, solo in inglese). Non è stato trovato un articolo sulla spiegazione del perché un answer set è ottimo.

## Problemi trovati nel paper attuale

Questa sezione elenca soltanto i problemi. Non propone modifiche ai file.

**1. `sample-ceur.bib` manca dal repository e 29 chiavi restano indefinite.** `main.tex` usa `\bibliography{sample-ceur,references}`. Il commento in testa a `references.bib` e `journal/README.md` dicono di copiare `sample-ceur.bib` dai sorgenti CILC. Il file però non esiste in nessuna cartella del repository. Il confronto tra le chiavi usate nei `\cite` e quelle definite in `references.bib` dà **29 chiavi non definite**:

- **ASP e fondamenti:** `DBLP:journals/tplp/CalimeriFGIKKLM20`, `DBLP:journals/tplp/AlvianoRF25`, `DBLP:journals/cacm/BrewkaET11`, `DBLP:journals/aim/ErdemGL16`, `DBLP:books/sp/Lifschitz19`, `DBLP:journals/tplp/KaminskiRSW23`, `DBLP:journals/ai/AlvianoDFPR23`.
- **Applicazioni:** `DBLP:conf/ieaaie/Wotawa20`, `DBLP:conf/confws/TaupeFSW21`, `DBLP:journals/apin/WotawaK22`, `DBLP:conf/dx/PriklerW24`.
- **KG e visualizzazione:** `hogan2021knowledge`, `iglesias2023scaling`, `koho2022digital`, `chu2023supplier`, `mofatteh2025smart`, `nararatwong2020knowledge`, `li2023knowledge`, `sun2016visualization`, `khoo2024knowledge`, `wang2024framework`, `he2019aloha`, `lin2020hydro`, `li2021kg4vis`, `ghosh2021kg`, `ehrhart2021kg`, `mccusker2024customizable`, `10.1007/978-3-030-59833-4_5`, `10.1007/978-3-030-62466-8_18` (KGTK).

Senza quel file, queste citazioni compaiono come "?" nel PDF. Per JLC conviene comunque un unico `.bib` autonomo. Due voci invece sono definite in `references.bib` ma **mai citate**: `GebserKS12` (clasp, AIJ 2012, che le note davano per già citato) e `OikarinenJ08`. Ne segue che alcune opere che le note indicavano come "NUOVE" sono in realtà già citate tramite chiavi indefinite: Brewka–Eiter–Truszczyński 2011, Erdem–Gelfond–Leone 2016, Lifschitz 2019, Alviano et al. AIJ 2023 (*ASP and subset minimality*) e Hogan et al. 2021. Le tabelle sotto le riportano come GIÀ CITATO†.

**2. `CalimeriFGIKKLM20` non sostiene "Graph problems are standard ASP benchmarks".** La chiave corrisponde a *ASP-Core-2 Input Language Format* (TPLP 20(2), 2020, online 2019, [10.1017/s1471068419000450](https://doi.org/10.1017/s1471068419000450)). È lo standard del linguaggio, non un rapporto di benchmark o di competizione. In `02-background.tex` (riga 22) l'uso è corretto. In `11-related.tex` (riga 14) non lo è. Le note di `cohesive_subgraphs_communities.md` la etichettano erroneamente come "ASP Competition". Per quell'affermazione servirebbe un rapporto di una ASP Competition, che le note non hanno identificato né verificato, oppure Niemelä 1999, che usa i problemi su grafi come esempi fondativi del paradigma ([10.1023/a:1018930122475](https://doi.org/10.1023/a:1018930122475)).

**3. `alviano2026declarative` non ha dati di sede.** La voce è un `@article` senza `journal`, `booktitle` né `volume`, solo con l'URL. Il lavoro è un contributo a **CILC 2025**, pubblicato in **CEUR Workshop Proceedings, Vol-4244, paper 16, 2026** ([CEUR-WS](https://ceur-ws.org/Vol-4244/paper16.pdf)). Andrebbe resa `@inproceedings` con `booktitle`, `series` e `volume`.

**4. L'affermazione Θ₂ᵖ in `07-worlds.tex` (riga 19) non ha citazioni.** La frase "Three optimization calls thus decide the brave and cautious status of a pair, a $\Theta_2^p$ computation" ha quattro ancore naturali: Wagner 1990 (Θ₂ᵖ = P^NP[log]), Krentel 1986 (valori di ottimo in FP^NP[log]), Buccafurri–Leone–Rullo 2000 (brave/cautious sotto vincoli deboli) e Dantsin et al. 2001 (survey). Non è stato trovato un risultato di **hardness** per il problema di coppia sulla modularità. L'affermazione va quindi letta e presentata come appartenenza (upper bound).

**5. In `11-related.tex` (riga 8) una frase è contraddetta dalla letteratura.** La frase dice che i cammini tipati "combine with temporal semantics and counterfactual edits, which path query engines do not provide". Almeno quattro sistemi offrono semantica temporale dei cammini su property graph:

- T-GQL (VLDB J. 2021), implementato su Neo4j;
- Temporal Regular Path Queries (ICDE 2022);
- Gradoop TPGM (VLDB J. 2022);
- Temporal Graph Algebra (DBPL 2017).

Resta valida la differenza sui **controfattuali, sull'ottimizzazione e sulle spiegazioni**. La frase va ristretta a quegli aspetti.

**6. Altre affermazioni non citate o deboli.**

- "Dedicated algorithms are faster…" (`11-related.tex`, riga 11) non ha riferimenti. Candidati: Tomita et al. 2006, Eppstein et al. 2013, kPlexS/kPEX, Bayan, Leiden.
- La scelta tra bilanciamento forte e debole per le triadi (−,−,−) va esplicitata citando Davis 1967 accanto a Cartwright–Harary.
- I valori del Karate club (Q = 0,4198, 4 comunità) non sono stati verificati in sessione. Se riportati, vanno attribuiti a Brandes et al. 2008 o Aloise et al. 2010, già citati.
- `BatageljZ03` è citato come arXiv cs/0310049. Esiste una versione su rivista: *Adv. Data Anal. Classif.* 5(2):129–145, 2011, [10.1007/s11634-010-0079-y](https://doi.org/10.1007/s11634-010-0079-y) [K].
- Per Bitcoin OTC, SNAP chiede di citare anche REV2 (WSDM 2018); non ricontrollato.

**7. Metadati da controllare prima di inserirli nel `.bib`.**

*Anno online o anno del fascicolo (TPLP):*
- `GebserKKS19`: online 2018, fascicolo 2019.
- `CalimeriFGIKKLM20`: online 2019, fascicolo 2020.
- Aguado et al.: online 2021, fascicolo 2023.
- Plingo: online 2024, fascicolo 2025.
- Eiter et al. *Similar/Diverse Solutions*: online 2011, fascicolo 2013.
- Motik–Rosati, JACM: 2010; Crossref riporta 2008.
- Rossi et al. *Heterogeneous graphlets*: 2020 o 2021.
- Teneto, *Network Neuroscience* 1(2): 2017 o 2018.

*Dati in conflitto o incompleti:*
- *ASP Chef Chats with LLMs*: una nota dice IJCAI 2024 (10.24963/ijcai.2024/1247), un'altra IJCAI 2025 (10.24963/ijcai.2025/1247).
- `AlvianoRF25`: coautori oltre Alviano da confermare.
- Abiteboul et al., TCS 1991: DOI con un apparente refuso in Crossref.
- Miyauchi et al.: suffisso del DOI.
- Freeman 2003: pagine 39–97 o 37–77.
- Ciaperoni et al. 2020: numero dell'articolo.
- kPlexT: sede.
- Maplex e BS: pagine.
- Gephi: volume 3 o 8.
- Nobre et al.: ordine degli autori.
- *Temporal ASP… with telingo* (Reasoning Web 2021): autori.
- *Fast Algorithms for Core Maximization* (PVLDB 2022): autori.
- Marra et al., KAIS 2016: DOI.

*Senza DOI, da verificare a mano:* ProbLog (IJCAI 2007), LP^MLN (KR 2016), QuickXplain (AAAI 2004).

**Nota metodologica.** DBLP (sito e API) ha risposto con la protezione anti-bot Anubis a tutte le richieste automatiche della sessione. La verifica è quindi passata dall'API Crossref, dalle pagine degli editori, da arXiv, da IETF/W3C e dai repository istituzionali. In alcune ricerche Crossref ha restituito HTTP 429. Le chiavi in stile DBLP vanno create a mano, e ogni voce [K] va controllata su DBLP o sull'editore prima dell'inserimento.

## Fondamenti ASP, solver e collo di bottiglia del grounding

Il paper cita già il nucleo operativo di clingo: multi-shot, ottimizzazione core-guided, enumerazione proiettata, aggregati e brave/cautious. Mancano tre cose. La prima è la citazione di sistema di Potassco. La seconda è la famiglia DLV/WASP, che include il lavoro di Alviano. La terza è la linea sul collo di bottiglia del grounding, utile per posizionare i risultati di dimensione del grounding in `evaluator_rq5`: la riachability su tutte le coppie, le triadi e la modularità sono dominate dal grounding.

### Solver, linguaggio e panoramiche

| Lavoro | DOI/URL | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Gebser, Kaminski, Kaufmann, Schaub. *Multi-shot ASP solving with clingo*. TPLP 19(1), 2019 | [10.1017/s1471068418000054](https://doi.org/10.1017/s1471068418000054) | GIÀ CITATO (GebserKKS19) | [V] | API multi-shot |
| Gebser, Kaufmann, Schaub. *Conflict-driven answer set solving: From theory to practice*. Artif. Intell. 187–188, 2012 | [10.1016/j.artint.2012.04.001](https://doi.org/10.1016/j.artint.2012.04.001) | IN BIB, NON CITATO (GebserKS12) | [V] | Algoritmo di clasp |
| Gebser, Kaminski, Kaufmann, Schaub. *Answer Set Solving in Practice*. Morgan & Claypool, 2012 | — | GIÀ CITATO (GebserKKS12) | — | Pattern guess-and-check |
| Andres, Kaufmann, Matheis, Schaub. *Unsatisfiability-based optimization in clasp*. ICLP TC 2012 | — | GIÀ CITATO (AndresKMS12) | — | Ottimizzazione core-guided |
| Gebser, Kaufmann, Schaub. *Solution Enumeration for Projected Boolean Search Problems*. CPAIOR 2009 | — | GIÀ CITATO (GebserKS09) | — | `#project` |
| Faber, Pfeifer, Leone. Aggregati (AIJ 2011) | — | GIÀ CITATO (FaberPL11) | — | Semantica degli aggregati |
| Alviano, Dodaro, Ricca. *Anytime Computation of Cautious Consequences in ASP*. TPLP 14(4–5), 2014 | — | GIÀ CITATO (AlvianoDR14) | — | Brave/cautious |
| Gelfond, Lifschitz. Modelli stabili, 1988 | — | GIÀ CITATO (GelfondL88) | — | Semantica |
| Calimeri et al. *ASP-Core-2 Input Language Format*. TPLP 20(2), 2020 | [10.1017/s1471068419000450](https://doi.org/10.1017/s1471068419000450) | GIÀ CITATO† (CalimeriFGIKKLM20) | [V] | Standard del linguaggio (vedi problema 2) |
| Brewka, Eiter, Truszczyński. *Answer set programming at a glance*. CACM 54(12), 2011 | [10.1145/2043174.2043195](https://doi.org/10.1145/2043174.2043195) | GIÀ CITATO† (BrewkaET11) | [V] | Panoramica ASP |
| Erdem, Gelfond, Leone. *Applications of Answer Set Programming*. AI Magazine 37(3), 2016 | [10.1609/aimag.v37i3.2678](https://doi.org/10.1609/aimag.v37i3.2678) | GIÀ CITATO† (ErdemGL16) | [V] | Survey delle applicazioni |
| Lifschitz. *Answer Set Programming*. Springer, 2019 | [10.1007/978-3-030-24658-7](https://doi.org/10.1007/978-3-030-24658-7) | GIÀ CITATO† (Lifschitz19) | [V] | Manuale con sintassi clingo |
| Gebser, Kaufmann, Kaminski, Ostrowski, Schaub, Schneider. *Potassco: The Potsdam Answer Set Solving Collection*. AI Commun. 24(2), 2011 | [10.3233/aic-2011-0491](https://doi.org/10.3233/aic-2011-0491) | NUOVO | [V] | Citazione standard della suite clingo |
| Gebser, Kaminski, Kaufmann, Lühne, Obermeier, Ostrowski, Romero, Schaub, Schellhorn, Wanko. *The Potsdam Answer Set Solving Collection 5.0*. KI 32, 2018 | [10.1007/s13218-018-0528-x](https://doi.org/10.1007/s13218-018-0528-x) | NUOVO | [V] | clingo 5, la linea usata nel browser |
| Gebser, Harrison, Kaminski, Lifschitz, Schaub. *Abstract Gringo*. TPLP 15(4–5), 2015 | [10.1017/s1471068415000150](https://doi.org/10.1017/s1471068415000150) | NUOVO | [V] | Semantica formale di aggregati e letterali condizionali |
| Kaminski, Schaub. *On the Foundations of Grounding in ASP*. TPLP 2022 | [10.1017/s1471068422000308](https://doi.org/10.1017/s1471068422000308) | NUOVO | [V] | Teoria del grounding |
| Janhunen, Kaminski, Ostrowski, Schellhorn, Wanko, Schaub. *Clingo goes linear constraints over reals and integers*. TPLP 17(5–6), 2017 | [10.1017/s1471068417000242](https://doi.org/10.1017/s1471068417000242) | NUOVO | [V] | ASP ibrido per costi e intervalli |
| Leone, Pfeifer, Faber, Eiter, Gottlob, Perri, Scarcello. *The DLV system for knowledge representation and reasoning*. ACM TOCL 7(3), 2006 | [10.1145/1149114.1149117](https://doi.org/10.1145/1149114.1149117) | NUOVO | [V] | DLV; vincoli deboli e query brave/cautious |
| Alviano, Calimeri, Dodaro, Fuscà, Leone, Perri, Ricca, Veltri, Zangari. *The ASP System DLV2*. LPNMR 2017 | [10.1007/978-3-319-61660-5_19](https://doi.org/10.1007/978-3-319-61660-5_19) | NUOVO | [V] | Sistema alternativo (coautore Alviano) |
| Calimeri, Fuscà, Perri, Zangari. *I-DLV: The new intelligent grounder of DLV*. Intelligenza Artificiale 11(1), 2017 | [10.3233/ia-170104](https://doi.org/10.3233/ia-170104) | NUOVO | [V] | Grounder alternativo |
| Calimeri, Ianni, Pacenza, Perri, Zangari. *ASP-Based Multi-Shot Reasoning via DLV2 with Incremental Grounding*. TPLP 2025 (versione PPDP 2022: 10.1145/3551357.3551371) | [10.1017/s1471068425000067](https://doi.org/10.1017/s1471068425000067) | NUOVO | [V] | Grounding incrementale per query ripetute |
| Alviano, Dodaro, Leone, Ricca. *Advances in WASP*. LPNMR 2015 | [10.1007/978-3-319-23264-5_5](https://doi.org/10.1007/978-3-319-23264-5_5) | NUOVO | [V] | Solver di Alviano con ottimizzazione core-guided |
| Alviano, Dodaro. *Anytime answer set optimization via unsatisfiable core shrinking*. TPLP 16(5–6), 2016 (versione IJCAI 2017: 10.24963/ijcai.2017/666) | [10.1017/s147106841600020x](https://doi.org/10.1017/s147106841600020x) | NUOVO | [V] | Ottimizzazione anytime per modularità e riparazioni |
| Alviano, Dodaro. *Unsatisfiable Core Analysis and Aggregates for Optimum Stable Model Search*. Fundam. Inform. 176(3–4), 2020 | [10.3233/fi-2020-1974](https://doi.org/10.3233/fi-2020-1974) | NUOVO | [V] | Ricerca dell'ottimo usata dalle tre sonde |
| Alviano, Faber. *Aggregates in Answer Set Programming*. KI 32, 2018 | [10.1007/s13218-018-0545-9](https://doi.org/10.1007/s13218-018-0545-9) | NUOVO | [V] | Survey sugli aggregati (s-plex, k-core, somme di modularità) |
| Alviano, Faber, Gebser. *Rewriting recursive aggregates in ASP: back to monotonicity*. TPLP 15(4–5), 2015 | [10.1017/s1471068415000228](https://doi.org/10.1017/s1471068415000228) | NUOVO | [V] | Aggregati ricorsivi |
| Alviano, Dodaro, Fiorentino, Maratea. *AMO-aware Aggregates in ASP*. IJCAI 2024 | [10.24963/ijcai.2024/356](https://doi.org/10.24963/ijcai.2024/356) | NUOVO | [V] | Efficienza degli aggregati |
| Niemelä. *Logic programs with stable model semantics as a constraint programming paradigm*. AMAI 25, 1999 | [10.1023/a:1018930122475](https://doi.org/10.1023/a:1018930122475) | NUOVO | [V] | Paper fondativo; problemi su grafi come esempi |
| Marek, Truszczyński. *Stable Models and an Alternative Logic Programming Paradigm*. In *The Logic Programming Paradigm*, Springer, 1999 | [10.1007/978-3-642-60085-2_17](https://doi.org/10.1007/978-3-642-60085-2_17) | NUOVO | [V] | L'altro paper fondativo |
| Falkner, Friedrich, Schekotihin, Taupe, Teppan. *Industrial Applications of ASP*. KI 32, 2018 | [10.1007/s13218-018-0548-6](https://doi.org/10.1007/s13218-018-0548-6) | NUOVO | [V] | Applicazioni industriali |
| Eiter, Ianni, Krennwallner. *Answer Set Programming: A Primer*. Reasoning Web 2009, LNCS 5689 | [10.1007/978-3-642-03754-2_2](https://doi.org/10.1007/978-3-642-03754-2_2) | NUOVO (opzionale) | [V] | Definisce brave e cautious |
| Kaminski, Romero, Schaub, Wanko (chiave KaminskiRSW23), TPLP 2023 | — | GIÀ CITATO† | [K] | Introduzione; metadati in sample-ceur.bib |
| Wotawa 2020; Taupe et al. 2021; Wotawa & Kaufmann 2022; Prikler & Wotawa 2024 (applicazioni) | — | GIÀ CITATI† | [K] | Introduzione; metadati in sample-ceur.bib |

### Collo di bottiglia del grounding

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Weinzierl. *Blending Lazy-Grounding and CDNL Search for Answer-Set Solving* (Alpha). LPNMR 2017 | [10.1007/978-3-319-61660-5_17](https://doi.org/10.1007/978-3-319-61660-5_17) | NUOVO | [V] | Lazy grounding |
| Bogaerts, Weinzierl. *Exploiting Justifications for Lazy Grounding of Answer Set Programs*. IJCAI 2018 | [10.24963/ijcai.2018/240](https://doi.org/10.24963/ijcai.2018/240) | NUOVO | [V] | Lazy grounding |
| Bomanson, Janhunen, Weinzierl. *Enhancing Lazy Grounding with Lazy Normalization in ASP*. AAAI 2019 | [10.1609/aaai.v33i01.33012694](https://doi.org/10.1609/aaai.v33i01.33012694) | NUOVO | [V] | Lazy grounding |
| Eiter, Kaminski, Weinzierl. *Lazy-Grounding for Answer Set Programs with External Source Access*. IJCAI 2017 | [10.24963/ijcai.2017/141](https://doi.org/10.24963/ijcai.2017/141) | NUOVO | [V] | Lazy grounding |
| Cuteri, Dodaro, Ricca, Schüller. *Partial Compilation of ASP Programs*. TPLP 19(5–6), 2019 | [10.1017/s1471068419000231](https://doi.org/10.1017/s1471068419000231) | NUOVO | [V] | Compilazione |
| Cuteri, Dodaro, Ricca, Schüller. *Overcoming the Grounding Bottleneck Due to Constraints in ASP Solving: Constraints Become Propagators*. IJCAI 2020 | [10.24963/ijcai.2020/234](https://doi.org/10.24963/ijcai.2020/234) | NUOVO | [V] | Mira proprio ai vincoli di non-adiacenza e alle triadi |
| Dodaro, Mazzotta, Ricca. *Blending Grounding and Compilation for Efficient ASP Solving*. KR 2024 | [10.24963/kr.2024/30](https://doi.org/10.24963/kr.2024/30) | NUOVO | [V] | Grounding ibrido |
| Beiser, Hecher, Unalan, Woltran. *Bypassing the ASP Bottleneck: Hybrid Grounding by Splitting and Rewriting*. IJCAI 2024 | [10.24963/ijcai.2024/360](https://doi.org/10.24963/ijcai.2024/360) | NUOVO | [V] | Grounding ibrido |
| Besin, Hecher, König, Woltran. *Body-decoupled grounding via reduction*. Artif. Intell., 2026 | [10.1016/j.artint.2026.104600](https://doi.org/10.1016/j.artint.2026.104600) | NUOVO | [V] | Grounding disaccoppiato |
| Besin, Hecher, Woltran. *On the Structural Complexity of Grounding…*. ECAI 2023 | [10.3233/faia230277](https://doi.org/10.3233/faia230277) | NUOVO | [V] | Complessità del grounding |

## ASP su grafi e KG, lavori degli autori, ASP nel browser e motori Datalog

Il quadro che emerge è netto. **L'ASP è stata applicata alla social network analysis solo per singoli task**: diffusione dell'informazione e link prediction. **Nessun sistema ASP risulta fare analisi interattiva multi-task su property graph tipati e temporali.** I motori Datalog (Vadalog, SociaLite, BigDatalog, Nemo) gestiscono ricorsione e aggregati su grafi su larga scala, ma restano nel polinomiale stratificato. Non offrono guess-and-check, ottimizzazione o brave/cautious, ed è questo il contrasto che giustifica la scelta dell'ASP.

### ASP applicata a grafi, reti sociali e KG

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Marra, Nocera, Ricca, Terracina, Ursino. *Investigating Information Diffusion in a Multi-Social-Network Scenario via ASP*. RR 2014 | [10.1007/978-3-319-11113-1_15](https://doi.org/10.1007/978-3-319-11113-1_15) | NUOVO | [V] | ASP per la SNA |
| Marra, Ricca, Terracina, Ursino. *Exploiting ASP for Handling Information Diffusion in a Multi-Social-Network Scenario*. JELIA 2014 (versione KAIS 48(3), 2016, DOI non verificato) | [10.1007/978-3-319-11558-0_45](https://doi.org/10.1007/978-3-319-11558-0_45) | NUOVO | [V] | ASP per la SNA |
| Güven, Atzmueller. *Applying ASP for Knowledge-Based Link Prediction on Social Interaction Networks*. Front. Big Data 2, 2019 | [10.3389/fdata.2019.00015](https://doi.org/10.3389/fdata.2019.00015) | NUOVO | [V] | ASP che combina struttura e conoscenza di dominio |
| Chu et al. 2023 (supplier); Mofatteh et al. 2025 (smart) | — | GIÀ CITATI† | [K] | ASP + KG per ottimizzazioni specifiche |
| Ahmetaj et al. Riparazioni SHACL in ASP, ISWC 2022 | — | GIÀ CITATO (AhmetajDPS22) | — | Riparazioni con inserimenti |
| Eiter, Ianni, Lukasiewicz, Schindlauer, Tompits. *Combining ASP with description logics for the Semantic Web*. Artif. Intell. 172(12–13), 2008 | [10.1016/j.artint.2008.04.002](https://doi.org/10.1016/j.artint.2008.04.002) | NUOVO | [V] | dl-programs |
| Calì, Gottlob, Lukasiewicz, Pieris. *Datalog±: A Family of Languages for Ontology Querying*. Datalog Reloaded, LNCS 6702, 2011 | [10.1007/978-3-642-24206-9_20](https://doi.org/10.1007/978-3-642-24206-9_20) | NUOVO | [V] | Base del ragionamento su KG stile Vadalog |
| Yang, Ishay, Lee. *NeurASP*. IJCAI 2020 | [10.24963/ijcai.2020/243](https://doi.org/10.24963/ijcai.2020/243) | NUOVO (opzionale) | [V] | Prospettiva neuro-simbolica |

### Lavori precedenti degli autori e strumenti ASP per utenti finali

| Lavoro | DOI/URL | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Alviano, Bilotta, Sestito. *A Declarative Framework for Constrained Clique Detection in Heterogeneous Knowledge Graphs via ASP*. CILC 2025, CEUR-WS Vol-4244, paper 16, 2026 | [CEUR-WS](https://ceur-ws.org/Vol-4244/paper16.pdf) | GIÀ CITATO (alviano2026declarative; vedi problema 3) | [V] | Predecessore (KG della psicologia italiana: 335 nodi, 1.365 archi) |
| Alviano, Rodriguez Reiners, ?. *ASP Chef Grows Mustache to Look Better*. TPLP 25(4), 2025 (ICLP 2025); arXiv 2505.24537 | [10.1017/S1471068425100094](https://www.cambridge.org/core/journals/theory-and-practice-of-logic-programming/article/asp-chef-grows-mustache-to-look-better/A33A3F59D5A85B3361D323A15D7F1819) | GIÀ CITATO† (AlvianoRF25, probabile) | [V/K] | ASP nel browser; coautori da verificare |
| Alviano, Rodriguez Reiners. *ASP Chef: Draw and Expand*. KR 2024 | [10.24963/kr.2024/68](https://doi.org/10.24963/kr.2024/68) | NUOVO | [V] | Disegno di grafi da answer set, vicino alla vista grafica |
| Alviano, Macrì, Rodriguez Reiners. *ASP Chef Chats with Large Language Models*. IJCAI demo, 2024 **o** 2025 (conflitto: 10.24963/ijcai.2024/1247 vs [10.24963/ijcai.2025/1247](https://ijcai.org/proceedings/2025/1247)) | vedi testo | NUOVO | [V/K] | Ecosistema ASP Chef |
| Alviano, Cirimele, Rodriguez Reiners. *Introducing ASP recipes and ASP Chef*. ICLP 2023 TC, EPTCS 385 | 10.4204/EPTCS.385.23 (?) | NUOVO | [K] | Primo paper su ASP Chef |
| Alviano, Guarasci. *Symbolic Analysis and LLM-Guided Debugging of Digital Twin Models with ASP Chef and DTDL*. Information 17(5), 2026 | [10.3390/info17050506](https://doi.org/10.3390/info17050506) | NUOVO | [V] | Analisi ASP di modelli tipati configurati in modo dichiarativo |
| Rodriguez Reiners, Tarzariol, Alviano, Borroto Santana, Schekotihin. *ALM–ASP: A Functional Agentic Architecture for ASP*. KR 2026 | [10.24963/kr.2026/103](https://doi.org/10.24963/kr.2026/103) | NUOVO (opzionale) | [V] | Lavoro recente del gruppo |
| clingo-wasm (D. Moritz), clingo compilato in WebAssembly, npm 0.3.2 | [GitHub](https://github.com/domoritz/clingo-wasm) | NUOVO (software) | [V] | Il runtime nel browser |
| Hahn, Sabuncu, Schaub, Stolzmann. *Clingraph: ASP-based Visualization*. LPNMR 2022 | 10.1007/978-3-031-15707-3_31 (?) | NUOVO | [K] | Answer set resi come grafi |
| Febbraro, Reale, Ricca. *ASPIDE: Integrated Development Environment for ASP*. LPNMR 2011 | 10.1007/978-3-642-20895-9_37 | NUOVO | [K] | IDE ASP |
| Kloimüllner, Oetsch, Pührer, Tompits. *Kara: A System for Visualising and Visual Editing of Interpretations for Answer-Set Programs*. INAP/WLP 2011, LNCS 7773, 2013 | 10.1007/978-3-642-41524-1_18 | NUOVO | [K] | Visualizzazione di interpretazioni |

Le ricerche su Bilotta e Sestito non hanno restituito altri lavori KG/ASP. Una verifica manuale su DBLP è consigliata.

### Motori Datalog per analisi di grafi e KG

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Bellomarini, Sallinger, Gottlob. *The Vadalog System*. PVLDB 11(9), 2018 | [10.14778/3213880.3213888](https://doi.org/10.14778/3213880.3213888) | NUOVO | [V] | Ragionamento su KG in Datalog± |
| Bellomarini, Gottlob, Pieris, Sallinger. *Swift Logic for Big Data and Knowledge Graphs*. IJCAI 2017 | [10.24963/ijcai.2017/1](https://doi.org/10.24963/ijcai.2017/1) | NUOVO | [V] | Warded Datalog± |
| Bellomarini, Blasi, Nissl, Sallinger. *The Temporal Vadalog System*. TPLP 2025 | [10.1017/s1471068425000018](https://doi.org/10.1017/s1471068425000018) | NUOVO | [V] | La controparte Datalog più vicina per la semantica a intervalli |
| Bellomarini, Benedetto, Brandetti, Sallinger, Vlad. *The Vadalog Parallel System*. PVLDB 17, 2024 | [10.14778/3704965.3704970](https://doi.org/10.14778/3704965.3704970) | NUOVO | [V] | Vadalog distribuito |
| Bellomarini, Benedetti, Gentili, Magnanimi, Sallinger. *KG-Roar: Interactive Datalog-Based Reasoning on Virtual KGs*. PVLDB 16(12), 2023 | [10.14778/3611540.3611609](https://doi.org/10.14778/3611540.3611609) | NUOVO | [V] | Esplorazione logica interattiva di KG: il più vicino come obiettivo |
| Jordan, Scholz, Subotić. *Soufflé*. CAV 2016 | [10.1007/978-3-319-41540-6_23](https://doi.org/10.1007/978-3-319-41540-6_23) | NUOVO | [V] | Motore Datalog |
| Aref et al. *Design and Implementation of the LogicBlox System*. SIGMOD 2015 | [10.1145/2723372.2742796](https://doi.org/10.1145/2723372.2742796) | NUOVO | [V] | Motore Datalog |
| Shkapsky et al. *Big Data Analytics with Datalog Queries on Spark* (BigDatalog). SIGMOD 2016 | [10.1145/2882903.2915229](https://doi.org/10.1145/2882903.2915229) | NUOVO | [V] | Datalog distribuito |
| Shkapsky, Yang, Zaniolo. *Optimizing recursive queries with monotonic aggregates in DeALS*. ICDE 2015 | [10.1109/icde.2015.7113340](https://doi.org/10.1109/icde.2015.7113340) | NUOVO | [V] | Aggregati nella ricorsione |
| Gu et al. *RaSQL*. SIGMOD 2019 | [10.1145/3299869.3324959](https://doi.org/10.1145/3299869.3324959) | NUOVO | [V] | SQL ricorsivo con aggregati |
| Ross, Sagiv. *Monotonic Aggregation in Deductive Databases*. PODS 1992 (JCSS 54(1), 1997: 10.1006/jcss.1997.1453) | [10.1145/137097.137852](https://doi.org/10.1145/137097.137852) | NUOVO | [V] | Fondamenti degli aggregati ricorsivi |
| Seo, Guo, Lam. *SociaLite: Datalog extensions for efficient social network analysis*. ICDE 2013 | [10.1109/icde.2013.6544832](https://doi.org/10.1109/icde.2013.6544832) | NUOVO | [V] | Datalog per la SNA: controparte diretta |
| Seo, Guo, Lam. *SociaLite: An Efficient Graph Query Language Based on Datalog*. IEEE TKDE 27(7), 2015 | [10.1109/tkde.2015.2405562](https://doi.org/10.1109/tkde.2015.2405562) | NUOVO | [V] | Versione su rivista |
| Seo, Park, Shin, Lam. *Distributed SociaLite*. PVLDB 6(14), 2013 | [10.14778/2556549.2556572](https://doi.org/10.14778/2556549.2556572) | NUOVO | [V] | Versione distribuita |
| Halperin et al. *Demonstration of the Myria big data management service*. SIGMOD 2014 | [10.1145/2588555.2594530](https://doi.org/10.1145/2588555.2594530) | NUOVO | [V] | Datalog su larga scala |
| Moustafa, Papavasileiou, Yocum, Deutsch. *Datalography*. IEEE BigData 2016 | [10.1109/bigdata.2016.7840589](https://doi.org/10.1109/bigdata.2016.7840589) | NUOVO | [V] | Datalog su sistemi a grafo |
| Fan et al. *Scaling-up in-memory Datalog processing* (RecStep). PVLDB 12(6), 2019 | [10.14778/3311880.3311886](https://doi.org/10.14778/3311880.3311886) | NUOVO | [V] | Datalog in memoria |
| Aberger, Tu, Olukotun, Ré. *EmptyHeaded*. SIGMOD 2016 (TODS 2017: 10.1145/3129246) | [10.1145/2882903.2915213](https://doi.org/10.1145/2882903.2915213) | NUOVO | [V] | Pattern su grafi con join worst-case optimal |
| Nenov et al. *RDFox: A Highly-Scalable RDF Store*. ISWC 2015 | [10.1007/978-3-319-25010-6_1](https://doi.org/10.1007/978-3-319-25010-6_1) | NUOVO | [V] | Ragionamento su RDF |
| Carral et al. *VLog: A Rule Engine for Knowledge Graphs*. ISWC 2019 | [10.1007/978-3-030-30796-7_2](https://doi.org/10.1007/978-3-030-30796-7_2) | NUOVO | [V] | Motore di regole su KG |
| Ivliev, Gerlach, Meusel, Steinberg, Krötzsch. *Nemo: Your Friendly and Versatile Rule Reasoning Toolkit*. KR 2024 | [10.24963/kr.2024/70](https://doi.org/10.24963/kr.2024/70) | NUOVO | [V] | Datalog anche in WASM/browser: confronto diretto per il deployment |
| Maier, Tekle, Kifer, Warren. *Datalog: concepts, history, and outlook*. ACM Books, 2018 | [10.1145/3191315.3191317](https://doi.org/10.1145/3191315.3191317) | NUOVO | [V] | Panoramica Datalog |
| Hu, Urbani, Motik, Horrocks. *Datalog Reasoning over Compressed RDF Knowledge Bases*. CIKM 2019 | [10.1145/3357384.3358147](https://doi.org/10.1145/3357384.3358147) | NUOVO | [V] | Datalog su RDF compresso |

Logica (il Datalog di Google) non ha un paper di sistema peer-reviewed rintracciato su Crossref. Se citato, andrebbe citato via URL.

## Query su grafi, property graph tipati e modelli temporali

Il paragrafo "Graph queries and constraints" cita oggi solo le RPQ, Angles et al. e SHACL. Gli standard dei property graph tipati (Cypher, G-CORE, GQL/SQL-PGQ, PG-Schema, PG-Keys) e i modelli temporali a intervalli sono i riferimenti che un revisore si aspetta. Sono anche quelli che obbligano a riformulare la frase sui cammini temporali (problema 5).

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Mendelzon, Wood. RPQ, 1995 | — | GIÀ CITATO (MendelzonW95) | — | Cammini tipati come RPQ a parola singola |
| Angles et al. *Foundations of Modern Query Languages for Graph Databases*. ACM CSUR 50(5), 2017 | [10.1145/3104031](https://doi.org/10.1145/3104031) | GIÀ CITATO (AnglesABHRV17) | [V] | Linguaggi di query su grafi |
| Angles. *The Property Graph Database Model*. AMW 2018 | — | GIÀ CITATO (Angles18) | — | Modello property graph |
| Francis et al. *Cypher: An Evolving Query Language for Property Graphs*. SIGMOD 2018 | [10.1145/3183713.3190657](https://doi.org/10.1145/3183713.3190657) | NUOVO | [V] | Cypher |
| Angles et al. *G-CORE: A Core for Future Graph Query Languages*. SIGMOD 2018 | [10.1145/3183713.3190654](https://doi.org/10.1145/3183713.3190654) | NUOVO | [V] | Nucleo dei linguaggi a grafo |
| Deutsch et al. *Graph Pattern Matching in GQL and SQL/PGQ*. SIGMOD 2022 | [10.1145/3514221.3526057](https://doi.org/10.1145/3514221.3526057) | NUOVO | [V] | Standard ISO GQL e SQL/PGQ |
| ISO/IEC 39075:2024 (GQL); ISO/IEC 9075-16:2023 (SQL/PGQ) | — | NUOVO | [K] | Standard non verificati su iso.org |
| Angles et al. *PG-Schema: Schemas for Property Graphs*. PACMMOD 1(2), art. 198, 2023 | [10.1145/3589778](https://doi.org/10.1145/3589778) | NUOVO | [V] | Lo standard più vicino allo schema tipato di nodi e record |
| Angles et al. *PG-Keys: Keys for Property Graphs*. SIGMOD 2021, pp. 2423–2436 | [10.1145/3448016.3457561](https://doi.org/10.1145/3448016.3457561) | NUOVO | [V] | Vincoli su property graph |
| Bonifati, Fletcher, Voigt, Yakovets. *Querying Graphs*. Synthesis Lectures, 2018 | [10.1007/978-3-031-01864-0](https://doi.org/10.1007/978-3-031-01864-0) | NUOVO | [V] | Monografia |
| Wood. *Query languages for graph databases*. SIGMOD Record 41(1), 2012 | [10.1145/2206869.2206879](https://doi.org/10.1145/2206869.2206879) | NUOVO | [V] | Survey |
| Debrouvier, Parodi, Perazzo, Soliani, Vaisman. *A model and query language for temporal graph databases* (T-GQL). VLDB J. 30(5):825–858, 2021 | [10.1007/s00778-021-00675-4](https://doi.org/10.1007/s00778-021-00675-4) | NUOVO | [V] | Property graph a intervalli con cammini temporali su Neo4j |
| Moffitt, Stoyanovich. *Temporal Graph Algebra*. DBPL 2017 | [10.1145/3122831.3122838](https://doi.org/10.1145/3122831.3122838) | NUOVO | [V] | Algebra per grafi a intervalli (TGraph) |
| Arenas, Bahamondes, Aghasadeghi, Stoyanovich. *Temporal Regular Path Queries*. ICDE 2022, pp. 2412–2425 | [10.1109/icde53745.2022.00226](https://doi.org/10.1109/icde53745.2022.00226) | NUOVO | [V] | La controparte DB più vicina ai cammini tipati temporali |
| Aghasadeghi, Van den Bussche, Stoyanovich. *Temporal graph patterns by timed automata*. VLDB J. 33(1), 2024 | [10.1007/s00778-023-00795-z](https://doi.org/10.1007/s00778-023-00795-z) | NUOVO | [V] | Pattern temporali con vincoli di clock |
| Rost et al. *Distributed temporal graph analytics with GRADOOP*. VLDB J. 31(2):375–401, 2022 | [10.1007/s00778-021-00667-4](https://doi.org/10.1007/s00778-021-00667-4) | NUOVO | [V] | TPGM: valid time, operatori di snapshot e finestra |
| Junghanns et al. *Declarative and distributed graph analytics with GRADOOP*. PVLDB 11(12), 2018 | [10.14778/3229863.3236246](https://doi.org/10.14778/3229863.3236246) | NUOVO | [V] | Analitica dichiarativa |
| Hodler, Needham. *Graph Data Science Using Neo4j*. In *Massive Graph Analytics*, CRC, 2022 | [10.1201/9781003033707-20](https://doi.org/10.1201/9781003033707-20) | NUOVO | [V] | Fonte citabile per Neo4j GDS (algoritmi procedurali) |
| Vrgoč et al. *MillenniumDB*. SIGMOD Companion 2024 | DOI troncato | NUOVO (opzionale) | [K] | Database a grafo multimodello |

## Sottografi coesi, modularità e network science

Il paper cita le definizioni fondative: Bron–Kerbosch, Seidman–Foster, Seidman, Batagelj–Zaveršnik e Balasundaram et al. **Non cita nessuna delle linee di solver esatti né i survey.** Questo lascia senza appoggio la frase sulla maggiore velocità degli algoritmi dedicati. Per la modularità vincolata il paper si colloca tra due linee: quella di ricerca operativa (Aloise, Agarwal–Kempe, Miyauchi, Bayan) e quella del clustering dichiarativo (Dao–Duong–Vrain, Berg–Järvisalo, Davidson–Ravi). **Miyauchi et al. (IP+MaxSAT) fa da ponte tra le due ed è la citazione mancante più pertinente per la "modularità esatta in un formalismo logico".** Good et al. e Dinh–Li–Thai giustificano insieme le sonde di coppia sugli ottimi. Il primo mostra la degenerazione esponenziale degli ottimi; il secondo mostra che una partizione quasi ottima può non somigliare affatto a quella ottima.

### Clique, s-plex, k-core e survey

| Lavoro | DOI/URL | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Bron, Kerbosch. *Algorithm 457*. CACM 16(9), 1973 | [10.1145/362342.362367](https://doi.org/10.1145/362342.362367) | GIÀ CITATO (BronK73) | [K] | Clique massimali |
| Seidman, Foster 1978; Seidman 1983; Batagelj, Zaveršnik 2003; Balasundaram, Butenko, Hicks 2011 | — | GIÀ CITATI | — | Definizioni di s-plex e k-core |
| Batagelj, Zaveršnik. *Fast algorithms for determining (generalized) core groups in social networks*. ADAC 5(2), 2011 | [10.1007/s11634-010-0079-y](https://doi.org/10.1007/s11634-010-0079-y) | NUOVO (sostituto) | [K] | Versione su rivista di BatageljZ03 |
| Tomita, Tanaka, Takahashi. *The worst-case time complexity for generating all maximal cliques*. TCS 363(1), 2006 | [10.1016/j.tcs.2006.06.015](https://doi.org/10.1016/j.tcs.2006.06.015) | NUOVO | [K] | Bron–Kerbosch con pivot, O(3^{n/3}) |
| Eppstein, Löffler, Strash. *Listing all maximal cliques in large sparse real-world graphs*. ACM JEA 18, 2013 | [10.1145/2543629](https://doi.org/10.1145/2543629) | NUOVO | [K] | Ordine per degenerazione |
| Tomita, Seki. *An efficient branch-and-bound algorithm for finding a maximum clique*. DMTCS 2003 | [10.1007/3-540-45066-1_22](https://doi.org/10.1007/3-540-45066-1_22) | NUOVO | [V] | Famiglia MCQ |
| Fahle. *Simple and fast: Improving a branch-and-bound algorithm for maximum clique*. ESA 2002 | [10.1007/3-540-45749-6_44](https://doi.org/10.1007/3-540-45749-6_44) | NUOVO | [V] | Filtraggio in stile CP |
| Pardalos, Rodgers. *A branch and bound algorithm for the maximum clique problem*. Comput. Oper. Res. 19, 1992 | [10.1016/0305-0548(92)90067-F](https://doi.org/10.1016/0305-0548(92)90067-F) | NUOVO | [V] | Metodo OR classico |
| Östergård. *A fast algorithm for the maximum clique problem*. DAM 120, 2002 | [10.1016/S0166-218X(01)00290-6](https://doi.org/10.1016/S0166-218X(01)00290-6) | NUOVO | [K] | Cliquer |
| Régin. *Using Constraint Programming to Solve the Maximum Clique Problem*. CP 2003, LNCS 2833, pp. 634–648 | [10.1007/978-3-540-45193-8_43](https://doi.org/10.1007/978-3-540-45193-8_43) | NUOVO | [V] | Clique massima in CP |
| Li, Quan. *An Efficient Branch-and-Bound Algorithm Based on MaxSAT for the Maximum Clique Problem*. AAAI 2010, pp. 128–133 | [10.1609/aaai.v24i1.7536](https://doi.org/10.1609/aaai.v24i1.7536) | NUOVO | [V] | Bound MaxSAT |
| Li, Fang, Xu. *Combining MaxSAT reasoning and incremental upper bound for the maximum clique problem*. ICTAI 2013 | [10.1109/ICTAI.2013.143](https://doi.org/10.1109/ICTAI.2013.143) | NUOVO | [V] | IncMaxCLQ |
| Li, Fang, Jiang, Xu. *Incremental upper bound for the maximum clique problem*. INFORMS JoC 30(1), 2018 | [10.1287/ijoc.2017.0770](https://doi.org/10.1287/ijoc.2017.0770) | NUOVO | [V] | Versione su rivista |
| Fang, Li, Xu. *An exact algorithm based on MaxSAT reasoning for the maximum weight clique problem*. JAIR 55, 2016 | [10.1613/jair.4953](https://doi.org/10.1613/jair.4953) | NUOVO | [V] | Variante pesata |
| Jiang, Li, Liu, Manyà. *A two-stage MaxSAT reasoning approach for the maximum weight clique problem*. AAAI 2018 | [10.1609/aaai.v32i1.11527](https://doi.org/10.1609/aaai.v32i1.11527) | NUOVO | [V] | Variante pesata |
| McCreesh, Prosser, Simpson, Trimble. *On Maximum Weight Clique Algorithms, and How They Are Evaluated*. CP 2017 | [10.1007/978-3-319-66158-2_14](https://doi.org/10.1007/978-3-319-66158-2_14) | NUOVO | [V] | Confronto tra CP, MaxSAT e solver dedicati |
| Hosseinian, Fontes, Butenko. *A Lagrangian bound on the clique number…*. INFORMS JoC 32, 2020 | [10.1287/ijoc.2019.0898](https://doi.org/10.1287/ijoc.2019.0898) | NUOVO | [V] | Clique pesata sugli archi |
| Jin, Zheng, He. *KD-Club*. AAAI 2024 | [10.1609/aaai.v38i18.30061](https://doi.org/10.1609/aaai.v38i18.30061) | NUOVO | [V] | k-defective clique |
| Prosser. *Exact algorithms for maximum clique: A computational study*. Algorithms 5(4), 2012 | [10.3390/a5040545](https://doi.org/10.3390/a5040545) | NUOVO | [K] | Studio empirico |
| Wu, Hao. *A review on algorithms for maximum clique problems*. EJOR 242(3), 2015 | [10.1016/j.ejor.2014.09.064](https://doi.org/10.1016/j.ejor.2014.09.064) | NUOVO | [K] | Survey sulla clique massima |
| McClosky, Hicks. *Combinatorial algorithms for the maximum k-plex problem*. J. Comb. Optim. 23(1), 2012 | [10.1007/s10878-010-9338-2](https://doi.org/10.1007/s10878-010-9338-2) | NUOVO | [K] | k-plex esatto |
| Xiao, Lin, Liu, Yuan. *A fast algorithm to compute maximum k-plexes in social network analysis* (BS). AAAI 2017 | — | NUOVO | [K] | Primo k-plex esatto sotto O*(2^n) |
| Zhou, Hu, Xiao, Fu. *Improving maximum k-plex solver via second-order reduction and graph color bounding* (Maplex). AAAI 2021, 35(14) | [AAAI](https://ojs.aaai.org/index.php/AAAI/article/download/17477/17284) | NUOVO | [V/K] | Pagine non verificate |
| Jiang, Zhu, Xie, Yao, Fu. *A new upper bound based on vertex partitioning for the maximum k-plex problem* (KPLEX). IJCAI 2021 | [10.24963/ijcai.2021/233](https://doi.org/10.24963/ijcai.2021/233) | NUOVO | [V] | k-plex esatto |
| Chang, Xu, Strash. *Efficient maximum k-plex computation over large sparse graphs* (kPlexS). PVLDB 16(2):127–139, 2022 | [PDF](https://www.vldb.org/pvldb/vol16/p127-chang.pdf) | NUOVO | [V] | Più veloce di BnB, Maplex e KPLEX |
| Chang, Yao. *Maximum k-plex computation: theory and practice* (kPlexT) | [arXiv 2306.13258](https://arxiv.org/pdf/2306.13258v3.pdf) | NUOVO | [V/K] | Sede non confermata |
| Jiang, Xu, Zheng, Wang, Zhou. *A refined upper bound and inprocessing for the maximum k-plex problem*. IJCAI 2023 | [10.24963/ijcai.2023/623](https://doi.org/10.24963/ijcai.2023/623) | NUOVO | [V] | k-plex esatto |
| Wang, Zhou, Luo, Xiao. *A fast maximum k-plex algorithm parameterized by the degeneracy gap*. IJCAI 2023 | [IJCAI](https://ijcai.org/proceedings/2023/627.md) | NUOVO | [V/K] | Pagine non verificate |
| Gao, Yu, Liu, Long. *Maximum k-plex search: an alternated reduction-and-bound method* (kPEX). PVLDB 18:363–376, 2024 | [10.14778/3705829.3705851](https://doi.org/10.14778/3705829.3705851) | NUOVO | [V] | Fino a due ordini di grandezza più veloce di kPlexT e kPlexS ([arXiv](https://arxiv.org/html/2406.00617v1)) |
| Zheng, Jin, He. *Exact algorithms with new upper bounds for the maximum k-plex problem*. IJCAI 2025 | [10.24963/ijcai.2025/1002](https://doi.org/10.24963/ijcai.2025/1002) | NUOVO | [V] | Il lavoro più recente |
| Wu, Gao, Chen, Cui. *Vertex selection heuristics in branch-and-bound algorithms for the maximum k-plex problem*. IJAIT 28, 2019 | [10.1142/S0218213019500155](https://doi.org/10.1142/S0218213019500155) | NUOVO (bassa priorità) | [V] | Euristiche |
| Matula, Beck. *Smallest-last ordering and clustering and graph coloring algorithms*. JACM 30(3), 1983 | [10.1145/2402.322385](https://doi.org/10.1145/2402.322385) | NUOVO | [K] | Origine del peeling e della degenerazione |
| Malliaros, Giatsidis, Papadopoulos, Vazirgiannis. *The core decomposition of networks*. VLDB J. 29(1), 2020 | [10.1007/s00778-019-00587-4](https://doi.org/10.1007/s00778-019-00587-4) | NUOVO | [K] | Survey sui k-core |
| Kong, Shi, Wu, Zhang. *k-core: Theories and applications*. Physics Reports 832, 2019 | [10.1016/j.physrep.2019.10.004](https://doi.org/10.1016/j.physrep.2019.10.004) | NUOVO | [K] | Survey di network science |
| Pattillo, Youssef, Butenko. *On clique relaxation models in network analysis*. EJOR 226(1), 2013 | [10.1016/j.ejor.2012.10.021](https://doi.org/10.1016/j.ejor.2012.10.021) | NUOVO | [K] | Tassonomia delle rilassazioni |
| Sozio, Gionis. *The community-search problem and how to plan a successful cocktail party*. KDD 2010 | [10.1145/1835804.1835923](https://doi.org/10.1145/1835804.1835923) | NUOVO | [K] | Coesione dipendente dalla query, vicina alle clique contestuali |
| Fang et al. *A survey of community search over big graphs*. VLDB J. 29(1), 2020 | [10.1007/s00778-019-00556-x](https://doi.org/10.1007/s00778-019-00556-x) | NUOVO | [K] | Survey sulla community search |
| Chang, Qin. *Cohesive Subgraph Computation over Large Sparse Graphs*. Springer, 2018 | [10.1007/978-3-030-03599-0](https://doi.org/10.1007/978-3-030-03599-0) | NUOVO | [K] | Monografia |
| Cohen. *Trusses: cohesive subgraphs for social network analysis*. Rapporto tecnico NSA, 2008 | — | NUOVO (opzionale) | [K] | k-truss |

### Modularità esatta, clustering vincolato e degenerazione degli ottimi

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Newman, Girvan 2004; Brandes et al. 2008; Aloise et al. 2010 (Phys. Rev. E 82:046112, [10.1103/physreve.82.046112](https://doi.org/10.1103/physreve.82.046112)); Grötschel, Wakabayashi 1989; Blondel et al. 2008 | — | GIÀ CITATI | — | Modularità, NP-hardness, ILP, column generation, Louvain |
| Aref, Mostajabdaveh, Chheda. *Bayan algorithm*. Phys. Rev. E 110(4):044315, 2024 | [10.1103/PhysRevE.110.044315](https://doi.org/10.1103/PhysRevE.110.044315) | NUOVO | [V] | Branch-and-cut con ottimo globale (circa 3000 archi; [arXiv](https://arxiv.org/abs/2209.04562)) |
| Aref, Mostajabdaveh. *Analyzing modularity maximization in approximation, heuristic, and GNN algorithms*. J. Comput. Sci., 2024 (vol. 78?) | [repository](https://publications.polymtl.ca/58198/1/2024_Aref_Analyzing_Modularity_Maximization_Approximation_Heuristic.pdf) | NUOVO | [V/K] | Le euristiche trovano l'ottimo solo nel 43,9% di 104 reti ([arXiv](https://pdf.arxiv.org/abs/2310.10898)) |
| Agarwal, Kempe. *Modularity-maximizing graph communities via mathematical programming*. EPJ B 66(3), 2008 | [10.1140/epjb/e2008-00425-1](https://doi.org/10.1140/epjb/e2008-00425-1) | NUOVO | [K] | Rilassamento LP e bound |
| Xu, Tsoka, Papageorgiou. *Finding community structures in complex networks using mixed integer optimisation*. EPJ B 60(2), 2007 | [10.1140/epjb/e2007-00331-0](https://doi.org/10.1140/epjb/e2007-00331-0) | NUOVO | [K] | MILP/MIQP |
| Miyauchi, Sonobe, Sukegawa. *Exact clustering via integer programming and maximum satisfiability*. AAAI 2018 | [10.1609/aaai.v32i1.11519](https://doi.org/10.1609/aaai.v32i1.11519) | NUOVO | [K] | Ibrido MaxSAT+IP; suffisso DOI da verificare |
| Miyauchi, Miyamoto. *Computing an upper bound of modularity*. EPJ B 86:302, 2013 | [10.1140/epjb/e2013-40006-7](https://doi.org/10.1140/epjb/e2013-40006-7) | NUOVO | [K] | Bound che certificano l'ottimalità |
| Dinh, Thai. *Community detection in scale-free networks: approximation algorithms for maximizing modularity*. IEEE JSAC 31(6), 2013 | [10.1109/JSAC.2013.130602](https://doi.org/10.1109/JSAC.2013.130602) | NUOVO | [K] | Garanzie di approssimazione |
| Dinh, Li, Thai. *Network clustering via maximizing modularity: approximation algorithms and theoretical limits*. ICDM 2015 | [arXiv 1602.01016](https://arxiv.org/abs/1602.01016v1) | NUOVO | [V/K] | Una partizione quasi ottima può essere dissimile da quella ottima |
| Weng, Hahn. *Exact computation of the network modularity with branch-and-bound*. Algorithms 19:926, 2026 | [10.3390/a19110926](https://doi.org/10.3390/a19110926) | NUOVO | [V] | Modularità esatta recente (solo metadati visti) |
| de Santiago, Lamb. *Exact computational solution of Modularity Density Maximization by effective column generation*. Comput. Oper. Res. 86, 2017 | [10.1016/j.cor.2017.04.013](https://doi.org/10.1016/j.cor.2017.04.013) | NUOVO | [V] | Column generation |
| Cafieri, Costa, Hansen. *Reformulation of a model for hierarchical divisive graph modularity maximization*. Ann. Oper. Res. 222, 2014 | [10.1007/s10479-012-1286-z](https://doi.org/10.1007/s10479-012-1286-z) | NUOVO (opzionale) | [K] | Bipartizione MIQP |
| Dao, Duong, Vrain. *Constrained clustering by constraint programming*. Artif. Intell. 244:70–94, 2017 | [10.1016/j.artint.2015.05.006](https://doi.org/10.1016/j.artint.2015.05.006) | NUOVO | [V] | CP con must-link/cannot-link |
| Dao, Duong, Vrain. *A declarative framework for constrained clustering*. ECML PKDD 2013 | [10.1007/978-3-642-40994-3_27](https://doi.org/10.1007/978-3-642-40994-3_27) | NUOVO | [V] | Versione da conferenza |
| Dao, Vrain. *A review on declarative approaches for constrained clustering*. IJAR 171:109135, 2024 | [10.1016/j.ijar.2024.109135](https://doi.org/10.1016/j.ijar.2024.109135) | NUOVO | [V] | Survey SAT/CP/ILP |
| Kuo, Ravi, Dao, Vrain, Davidson. *A framework for minimal clustering modification via constraint programming*. AAAI 2017 | [10.1609/aaai.v31i1.10765](https://doi.org/10.1609/aaai.v31i1.10765) | NUOVO | [V] | Modifica minima, vicina ai controfattuali |
| Guilbert, Vrain, Dao. *A constrained declarative based approach for explainable clustering*. IDA 2025 | [10.1007/978-3-031-91398-3_35](https://doi.org/10.1007/978-3-031-91398-3_35) | NUOVO | [V] | Clustering dichiarativo spiegabile |
| Guns, Dao, Vrain, Duong. *Repetitive branch-and-bound using CP for constrained minimum sum-of-squares clustering*. ECAI 2016 | [10.3233/978-1-61499-672-9-462](https://doi.org/10.3233/978-1-61499-672-9-462) | NUOVO | [V] | CP per il clustering |
| Berg, Järvisalo. *Cost-optimal constrained correlation clustering via weighted partial MaxSAT*. Artif. Intell. 244, 2017 | [10.1016/j.artint.2015.07.001](https://doi.org/10.1016/j.artint.2015.07.001) | NUOVO | [K] | Analogo diretto in SAT |
| Davidson, Ravi. *Clustering with constraints: feasibility issues and the k-means algorithm*. SIAM SDM 2005, pp. 138–149 | [10.1137/1.9781611972757.13](https://doi.org/10.1137/1.9781611972757.13) | NUOVO | [V] | Fattibilità NP-completa |
| Davidson, Ravi. *Intractability and clustering with constraints*. ICML 2007 | [10.1145/1273496.1273522](https://doi.org/10.1145/1273496.1273522) | NUOVO | [V] | Intrattabilità |
| Davidson, Ravi. *The complexity of non-hierarchical clustering with instance and cluster level constraints*. DMKD 14(1), 2007 | [10.1007/s10618-006-0053-7](https://doi.org/10.1007/s10618-006-0053-7) | NUOVO | [K] | Complessità |
| Davidson, Ravi, Shamis. *A SAT-based framework for efficient constrained clustering*. SIAM SDM 2010 | [10.1137/1.9781611972801.9](https://doi.org/10.1137/1.9781611972801.9) | NUOVO | [K] | Clustering via SAT |
| Wagstaff, Cardie, Rogers, Schrödl. *Constrained k-means clustering with background knowledge*. ICML 2001 | — | NUOVO | [K] | Introduce must-link/cannot-link |
| Basu, Davidson, Wagstaff (a cura di). *Constrained Clustering*. CRC, 2008 | [10.1201/9781584889977](https://doi.org/10.1201/9781584889977) | NUOVO | [K] | Monografia |
| Babaki, Guns, Nijssen. *Constrained clustering using column generation*. CPAIOR 2014 | [10.1007/978-3-319-07046-9_31](https://doi.org/10.1007/978-3-319-07046-9_31) | NUOVO | [K] | Column generation con vincoli |
| Bansal, Blum, Chawla. *Correlation clustering*. Mach. Learn. 56(1–3), 2004 (FOCS 2002) | [10.1023/B:MACH.0000033116.57574.95](https://doi.org/10.1023/b:mach.0000033116.57574.95) | NUOVO | [V] | Partizionamento in clique; equivale al bilanciamento debole nei grafi segnati |
| Eaton, Mansbach. *A spin-glass model for semi-supervised community detection*. AAAI 2012 | — | NUOVO | [K] | Modularità con must-link/cannot-link (non dichiarativa) |
| Allahverdyan, Ver Steeg, Galstyan. *Community detection with and without prior information*. EPL 90(1), 2010 | [10.1209/0295-5075/90/18002](https://doi.org/10.1209/0295-5075/90/18002) | NUOVO | [K] | Informazione a priori |
| Good, de Montjoye, Clauset. *Performance of modularity maximization in practical contexts*. Phys. Rev. E 81(4):046106, 2010 | [10.1103/PhysRevE.81.046106](https://link.aps.org/doi/10.1103/PhysRevE.81.046106) | NUOVO | [V] | Degenerazioni estreme; suggerisce di combinare più soluzioni |
| Lancichinetti, Fortunato. *Consensus clustering in complex networks*. Sci. Rep. 2:336, 2012 | [10.1038/srep00336](https://doi.org/10.1038/srep00336) | NUOVO | [K] | Matrici di co-appartenenza euristiche |
| Calatayud, Bernardo-Madrid, Neuman, Rojas, Rosvall. *Exploring the solution landscape enables more reliable network community detection*. Phys. Rev. E 100:052308, 2019 | [10.1103/PhysRevE.100.052308](https://doi.org/10.1103/PhysRevE.100.052308) | NUOVO | [K] | Paesaggio delle soluzioni |
| Riolo, Newman. *Consistency of community structure in complex networks*. Phys. Rev. E 101:052306, 2020 | [10.1103/PhysRevE.101.052306](https://doi.org/10.1103/PhysRevE.101.052306) | NUOVO | [K] | Consistenza |
| Peixoto. *Revealing consensus and dissensus between network partitions*. Phys. Rev. X 11:021003, 2021 | [10.1103/PhysRevX.11.021003](https://doi.org/10.1103/PhysRevX.11.021003) | NUOVO | [K] | Consenso e dissenso tra partizioni |
| Karrer, Levina, Newman. *Robustness of community structure in networks*. Phys. Rev. E 77:046119, 2008 | [10.1103/PhysRevE.77.046119](https://doi.org/10.1103/PhysRevE.77.046119) | NUOVO | [K] | Stabilità sotto perturbazione |

### Fondamenti di network science

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Zachary 1977; Davis, Gardner, Gardner 1941; Read 1954; Newman–Girvan 2004; Fortunato 2010 | — | GIÀ CITATI | — | Dataset e community detection |
| Newman. *Modularity and community structure in networks*. PNAS 103(23), 2006 | [10.1073/pnas.0601602103](https://doi.org/10.1073/pnas.0601602103) | NUOVO | [K] | Modularità spettrale |
| Fortunato, Barthélemy. *Resolution limit in community detection*. PNAS 104(1), 2007 | [10.1073/pnas.0605965104](https://doi.org/10.1073/pnas.0605965104) | NUOVO | [K] | Limite noto dell'obiettivo ottimizzato in modo esatto |
| Fortunato, Hric. *Community detection in networks: a user guide*. Physics Reports 659, 2016 | [10.1016/j.physrep.2016.09.002](https://doi.org/10.1016/j.physrep.2016.09.002) | NUOVO | [K] | Guida all'uso |
| Traag, Waltman, van Eck. *From Louvain to Leiden*. Sci. Rep. 9:5233, 2019 | [10.1038/s41598-019-41695-z](https://doi.org/10.1038/s41598-019-41695-z) | NUOVO | [K] | Stato dell'arte euristico |
| Girvan, Newman. *Community structure in social and biological networks*. PNAS 99(12), 2002 | [10.1073/pnas.122653799](https://doi.org/10.1073/pnas.122653799) | NUOVO | [K] | Ground truth del Karate club |

### Programmazione a vincoli, SAT, MaxSAT e problemi correlati

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Ganji, Bailey, Stuckey. *A Declarative Approach to Constrained Community Detection*. CP 2017 | [10.1007/978-3-319-66158-2_31](https://doi.org/10.1007/978-3-319-66158-2_31) | NUOVO | [V] | Controparte CP/MiniZinc più vicina |
| Guns, Nijssen, De Raedt. *Itemset mining: A constraint programming perspective*. Artif. Intell. 175(12–13), 2011 | [10.1016/j.artint.2011.05.002](https://doi.org/10.1016/j.artint.2011.05.002) | NUOVO | [V] | Paradigma del mining dichiarativo |
| Guns. *Declarative pattern mining using constraint programming*. Constraints 20(4), 2015 | [10.1007/s10601-015-9220-z](https://doi.org/10.1007/s10601-015-9220-z) | NUOVO | [V] | Mining dichiarativo |
| Eiter, Geibinger, Musliu, Oetsch, Kaminski. *ASP-FZN: A Translation-Based Constraint Answer Set Solver*. TPLP 2025 | [10.1017/s1471068425100264](https://doi.org/10.1017/s1471068425100264) | NUOVO | [V] | Ponte tra ASP e MiniZinc |
| Bacchus, Järvisalo, Martins. *Maximum satisfiability*. Handbook of Satisfiability (2ª ed.), cap. 24, 2021 | [10.3233/FAIA201008](https://doi.org/10.3233/FAIA201008) | NUOVO | [K] | Background sul MaxSAT |
| Balas, de Souza. *The vertex separator problem: a polyhedral investigation*. Math. Program. 103(3), 2005 | [10.1007/s10107-005-0574-7](https://doi.org/10.1007/s10107-005-0574-7) | NUOVO | [K] | ILP per i separatori |
| Ford, Fulkerson. *Maximal flow through a network*. Can. J. Math. 8, 1956 | [10.4153/CJM-1956-045-5](https://doi.org/10.4153/CJM-1956-045-5) | NUOVO | [K] | Taglio s–t polinomiale: quali separatori sono trattabili |
| Haynes, Hedetniemi, Slater. *Fundamentals of Domination in Graphs*. Marcel Dekker, 1998 | — | NUOVO | [K] | Insiemi dominanti |
| Fomin, Grandoni, Kratsch. *A measure & conquer approach for the analysis of exact algorithms*. JACM 56(5), 2009 | [10.1145/1552285.1552286](https://doi.org/10.1145/1552285.1552286) | NUOVO | [K] | Dominating set esatto |
| Velev. ICCAD 2007 (encoding SAT per la colorazione) | [10.1109/iccad.2007.4397256](https://doi.org/10.1109/iccad.2007.4397256) | NUOVO (marginale) | [V] | Encoding SAT |

## Reti temporali, motivi, reti segnate e ragionamento sugli intervalli

Questo è il blocco con la letteratura mancante più ampia. Il paper cita quattro riferimenti: Holme–Saramäki, Kempe–Kleinberg–Kumar, Viard et al. e Paranjape et al. Mancano tre filoni. Il primo è quello algoritmico sui viaggi temporali e sui separatori: **Casteigts et al. 2021 sostiene direttamente la distinzione cammini/walk**, mentre **Zschoche et al. 2020 e Kempe et al. 2002 mostrano che la separazione temporale è NP-hard e che il teorema di Menger non vale**. Il secondo è quello dei motivi tipati e temporali. Il terzo è l'intera famiglia delle logiche temporali: Allen, DatalogMTL, telingo e LARS. La differenza da evidenziare rispetto a queste logiche è precisa: **KliqueASP valuta un KG annotato a intervalli su un dominio temporale finito ed esplicito, in un'unica soluzione. DatalogMTL, telingo e LARS ragionano invece su linee temporali illimitate, tracce o stream.**

### Reti temporali: survey, cammini, raggiungibilità, separatori, coesione temporale

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Holme, Saramäki. *Temporal networks*. Physics Reports 519(3), 2012 | [10.1016/j.physrep.2012.03.001](https://doi.org/10.1016/j.physrep.2012.03.001) | GIÀ CITATO (HolmeS12) | — | Survey |
| Kempe, Kleinberg, Kumar. *Connectivity and inference problems for temporal networks*. JCSS 64(4), 2002 | — | GIÀ CITATO (KempeKK02) | — | Cammini che rispettano il tempo; Menger non vale |
| Viard, Latapy, Magnien. *Computing maximal cliques in link streams*. TCS 609, 2016 | [10.1016/j.tcs.2015.09.030](https://doi.org/10.1016/j.tcs.2015.09.030) | GIÀ CITATO (ViardLM16) | — | Clique temporali |
| Holme. *Modern temporal network theory: a colloquium*. EPJ B 88(9):234, 2015 | [10.1140/epjb/e2015-60657-4](https://doi.org/10.1140/epjb/e2015-60657-4) | NUOVO | [V] | Aggiornamento del survey |
| Holme, Saramäki (a cura di). *Temporal Network Theory*. Springer, 2019 (2ª ed. 2023: [10.1007/978-3-031-30399-9](https://doi.org/10.1007/978-3-031-30399-9)) | [10.1007/978-3-030-23495-9](https://doi.org/10.1007/978-3-030-23495-9) | NUOVO | [V] | Libro con capitoli su cammini e motivi |
| Casteigts, Flocchini, Quattrociocchi, Santoro. *Time-varying graphs and dynamic networks*. IJPEDS 27(5), 2012 | [10.1080/17445760.2012.668546](https://doi.org/10.1080/17445760.2012.668546) | NUOVO | [V] | Funzioni di presenza, simili ai record con validità |
| Michail. *An introduction to temporal graphs: an algorithmic perspective*. Internet Math. 12(4), 2016 | [10.1080/15427951.2016.1177801](https://doi.org/10.1080/15427951.2016.1177801) | NUOVO | [V] | Survey algoritmico |
| Latapy, Viard, Magnien. *Stream graphs and link streams for the modeling of interactions over time*. SNAM 8(1):61, 2018 | [10.1007/s13278-018-0537-7](https://doi.org/10.1007/s13278-018-0537-7) | NUOVO | [V] | Teoria formale degli stream graph, compagna di ViardLM16 |
| Bui Xuan, Ferreira, Jarry. *Computing shortest, fastest, and foremost journeys in dynamic networks*. IJFCS 14(2), 2003 | [10.1142/S0129054103001728](https://doi.org/10.1142/s0129054103001728) | NUOVO | [V] | Criteri di ottimizzazione dei cammini temporali |
| Wu, Cheng, Huang, Ke, Lu, Xu. *Path problems in temporal graphs*. PVLDB 7(9), 2014 | [10.14778/2732939.2732945](https://doi.org/10.14778/2732939.2732945) | NUOVO | [V] | Algoritmi per i cammini temporali |
| Wu, Huang, Cheng, Li, Ke. *Reachability and time-based path queries in temporal graphs*. ICDE 2016 | [10.1109/ICDE.2016.7498236](https://doi.org/10.1109/icde.2016.7498236) | NUOVO | [V] | Indici per la raggiungibilità |
| Holme. *Network reachability of real-world contact sequences*. Phys. Rev. E 71(4), 2005 | [10.1103/PhysRevE.71.046119](https://doi.org/10.1103/physreve.71.046119) | NUOVO | [V] | Raggiungibilità su dati di contatto |
| Pan, Saramäki. *Path lengths, correlations, and centrality in temporal networks*. Phys. Rev. E 84(1), 2011 | [10.1103/PhysRevE.84.016105](https://doi.org/10.1103/physreve.84.016105) | NUOVO | [V] | Distanze temporali |
| Whitbeck, Dias de Amorim, Conan, Guillaume. *Temporal reachability graphs*. MobiCom 2012 | [10.1145/2348543.2348589](https://doi.org/10.1145/2348543.2348589) | NUOVO | [V] | Raggiungibilità a finestra |
| Badie-Modiri, Karsai, Kivelä. *Efficient limited-time reachability estimation in temporal networks*. Phys. Rev. E 101(5), 2020 | [10.1103/PhysRevE.101.052303](https://doi.org/10.1103/physreve.101.052303) | NUOVO | [V] | Attesa massima |
| Casteigts, Himmel, Molter, Zschoche. *Finding temporal paths under waiting time constraints*. Algorithmica 83(9), 2021 | [10.1007/s00453-021-00831-w](https://doi.org/10.1007/s00453-021-00831-w) | NUOVO | [V] | Cammini NP-hard, walk polinomiali |
| Zschoche, Fluschnik, Molter, Niedermeier. *The complexity of finding small separators in temporal graphs*. JCSS 107, 2020 | [10.1016/j.jcss.2019.07.006](https://doi.org/10.1016/j.jcss.2019.07.006) | NUOVO | [V] | Separatori temporali NP-hard |
| Fluschnik, Molter, Niedermeier, Renken, Zschoche. *Temporal graph classes: a view through temporal separators*. TCS 806, 2020 | [10.1016/j.tcs.2019.03.031](https://doi.org/10.1016/j.tcs.2019.03.031) | NUOVO | [V] | Casi trattabili |
| Molter. *The complexity of finding temporal separators under waiting time constraints*. IPL 175, 2022 | [10.1016/j.ipl.2021.106229](https://doi.org/10.1016/j.ipl.2021.106229) | NUOVO | [V] | Separatori con attesa limitata |
| Mertzios, Michail, Spirakis. *Temporal network optimization subject to connectivity constraints*. Algorithmica 81(4), 2019 | [10.1007/s00453-018-0478-6](https://doi.org/10.1007/s00453-018-0478-6) | NUOVO | [V] | Etichette temporali per ripristinare la connettività ("contatti ipotetici") |
| Himmel, Molter, Niedermeier, Sorge. *Adapting the Bron–Kerbosch algorithm for enumerating maximal cliques in temporal graphs*. SNAM 7(1):35, 2017 (ASONAM 2016: 10.1109/ASONAM.2016.7752255) | [10.1007/s13278-017-0455-0](https://doi.org/10.1007/s13278-017-0455-0) | NUOVO | [V] | Δ-clique temporali |
| Bentert et al. *Listing all maximal k-plexes in temporal graphs*. ACM JEA 24, 2019 | [10.1145/3325859](https://doi.org/10.1145/3325859) | NUOVO | [V] | s-plex temporali |
| Wu et al. *Core decomposition in large temporal graphs*. IEEE BigData 2015 | [10.1109/BigData.2015.7363809](https://doi.org/10.1109/bigdata.2015.7363809) | NUOVO | [V] | (k,h)-core |
| Galimberti, Barrat, Bonchi, Cattuto, Gullo. *Mining (maximal) span-cores from temporal networks*. CIKM 2018 | [10.1145/3269206.3271767](https://doi.org/10.1145/3269206.3271767) | NUOVO | [V] | k-core su intervalli, su dati SocioPatterns |
| Ciaperoni, Galimberti, Bonchi, Cattuto, Gullo, Barrat. *Relevance of temporal cores for epidemic spread in temporal networks*. Sci. Rep. 10:12529, 2020 | [10.1038/s41598-020-69464-3](https://doi.org/10.1038/s41598-020-69464-3) | NUOVO | [V/K] | Core temporali su dati di contatto; numero dell'articolo da verificare |
| Li, Su, Qin, Yu, Dai. *Persistent community search in temporal networks*. ICDE 2018 | [10.1109/ICDE.2018.00077](https://doi.org/10.1109/icde.2018.00077) | NUOVO | [V] | k-core persistenti |
| Yang et al. *Scalable time-range k-core query on temporal graphs*. PVLDB 16(5), 2023 | [10.14778/3579075.3579089](https://doi.org/10.14778/3579075.3579089) | NUOVO | [V] | k-core su finestra arbitraria: analogo delle finestre come proiezioni |
| Rossetti, Cazabet. *Community discovery in dynamic networks: a survey*. ACM CSUR 51(2), 2018 | [10.1145/3172867](https://doi.org/10.1145/3172867) | NUOVO | [V] | Comunità temporali |

### Motivi: classici, tipati, temporali, isomorfismo di sottografi

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Milo et al. *Network motifs*. Science 298, 2002 | — | GIÀ CITATO (MiloSIKCA02) | — | Motivi classici |
| Paranjape, Benson, Leskovec. *Motifs in temporal networks*. WSDM 2017 | [10.1145/3018661.3018731](https://doi.org/10.1145/3018661.3018731) | GIÀ CITATO (ParanjapeBL17) | — | Motivi temporali |
| Yeger-Lotem et al. *Network motifs in integrated cellular networks…*. PNAS 101(16), 2004 | [10.1073/pnas.0306752101](https://doi.org/10.1073/pnas.0306752101) | NUOVO | [V] | Primi motivi con più tipi di arco |
| Pržulj. *Biological network comparison using graphlet degree distribution*. Bioinformatics 23(2), 2007 | [10.1093/bioinformatics/btl301](https://doi.org/10.1093/bioinformatics/btl301) | NUOVO | [V] | Graphlet |
| Benson, Gleich, Leskovec. *Higher-order organization of complex networks*. Science 353, 2016 | [10.1126/science.aad9029](https://doi.org/10.1126/science.aad9029) | NUOVO | [V] | Clustering basato su motivi |
| Ribeiro et al. *A survey on subgraph counting*. ACM CSUR 54(2), 2021 | [10.1145/3433652](https://doi.org/10.1145/3433652) | NUOVO | [V] | Survey |
| Bressan et al. *Counting graphlets: space vs time*. WSDM 2017 (TKDD 12(4), 2018: 10.1145/3186586) | [10.1145/3018661.3018732](https://doi.org/10.1145/3018661.3018732) | NUOVO | [V] | Conteggio |
| Lacroix, Fernandes, Sagot. *Motif search in graphs: application to metabolic networks*. IEEE/ACM TCBB 3(4), 2006 | [10.1109/TCBB.2006.55](https://doi.org/10.1109/tcbb.2006.55) | NUOVO | [V] | Motivi come multiinsiemi di colori (tipi) |
| Rossi et al. *Heterogeneous graphlets*. ACM TKDD 15(1), 2020/2021 | [10.1145/3418773](https://doi.org/10.1145/3418773) | NUOVO | [V] | Graphlet tipati, vicini ai motivi con ruoli |
| Rossi, Rao, Mai, Ahmed. *Fast and accurate estimation of typed graphlets*. WWW Companion 2020 | [10.1145/3366424.3382683](https://doi.org/10.1145/3366424.3382683) | NUOVO | [V] | Graphlet tipati |
| Shi, Li, Zhang, Sun, Yu. *A survey of heterogeneous information network analysis*. IEEE TKDE 29(1), 2017 | [10.1109/TKDE.2016.2598561](https://doi.org/10.1109/tkde.2016.2598561) | NUOVO | [V] | Reti tipate e meta-path |
| Sun, Han, Yan, Yu, Wu. *PathSim*. PVLDB 4(11), 2011 | [10.14778/3402707.3402736](https://doi.org/10.14778/3402707.3402736) | NUOVO | [V] | Il meta-path è un cammino tipato |
| Kovanen, Karsai, Kaski, Kertész, Saramäki. *Temporal motifs in time-dependent networks*. J. Stat. Mech. 2011, P11005 | [10.1088/1742-5468/2011/11/P11005](https://doi.org/10.1088/1742-5468/2011/11/p11005) | NUOVO | [V] | Definizione originale con Δt |
| Kovanen, Kaski, Kertész, Saramäki. *Temporal motifs reveal homophily…*. PNAS 110(45), 2013 | [10.1073/pnas.1307941110](https://doi.org/10.1073/pnas.1307941110) | NUOVO | [V] | Motivi tipati e temporali insieme |
| Zhao et al. *Communication motifs*. CIKM 2010 | [10.1145/1871437.1871694](https://doi.org/10.1145/1871437.1871694) | NUOVO | [V] | Motivi di comunicazione |
| Liu, Benson, Charikar. *Sampling methods for counting temporal motifs*. WSDM 2019 | [10.1145/3289600.3290988](https://doi.org/10.1145/3289600.3290988) | NUOVO | [V] | Conteggio per campionamento |
| Pashanasangi, Seshadhri. *Faster and generalized temporal triangle counting, via degeneracy ordering*. KDD 2021 | [10.1145/3447548.3467374](https://doi.org/10.1145/3447548.3467374) | NUOVO | [V] | Triangoli temporali |
| Liu, Guarrasi, Sarıyüce. *Temporal network motifs: models, limitations, evaluation*. IEEE TKDE 35(1), 2023 | [10.1109/TKDE.2021.3077495](https://doi.org/10.1109/tkde.2021.3077495) | NUOVO | [V] | Limiti dei modelli a finestra singola |
| Boekhout, Kosters, Takes. *Efficiently counting complex multilayer temporal motifs*. Comput. Soc. Netw. 6(1), 2019 | [10.1186/s40649-019-0068-z](https://doi.org/10.1186/s40649-019-0068-z) | NUOVO | [V] | Motivi temporali multilivello (archi tipati) |
| Kumar, Calders. *2SCENT*. PVLDB 11(11), 2018 | [10.14778/3236187.3236197](https://doi.org/10.14778/3236187.3236197) | NUOVO | [V] | Cicli temporali |
| Redmond, Cunningham. *Temporal subgraph isomorphism*. ASONAM 2013 | [10.1145/2492517.2492586](https://doi.org/10.1145/2492517.2492586) | NUOVO | [V] | Isomorfismo temporale |
| Mackey et al. *A chronological edge-driven approach to temporal subgraph isomorphism*. IEEE BigData 2018 | [10.1109/BigData.2018.8622100](https://doi.org/10.1109/bigdata.2018.8622100) | NUOVO | [V] | Isomorfismo temporale |
| Ullmann. *An algorithm for subgraph isomorphism*. JACM 23(1), 1976 | [10.1145/321921.321925](https://doi.org/10.1145/321921.321925) | NUOVO | [V] | Classico |
| Cordella, Foggia, Sansone, Vento. *A (sub)graph isomorphism algorithm for matching large graphs* (VF2). IEEE TPAMI 26(10), 2004 | [10.1109/TPAMI.2004.75](https://doi.org/10.1109/tpami.2004.75) | NUOVO | [V] | VF2 |
| Solnon. *AllDifferent-based filtering for subgraph isomorphism*. Artif. Intell. 174, 2010 (*LAD2025*, AIJ 352, 2026: [10.1016/j.artint.2025.104474](https://doi.org/10.1016/j.artint.2025.104474)) | [10.1016/j.artint.2010.05.002](https://doi.org/10.1016/j.artint.2010.05.002) | NUOVO | [V] | Solver LAD in CP |
| Zampelli, Deville, Solnon. *Solving subgraph isomorphism problems with constraint programming*. Constraints 15(3), 2010 | [10.1007/s10601-009-9074-3](https://doi.org/10.1007/s10601-009-9074-3) | NUOVO | [V] | CP |
| McCreesh, Prosser, Trimble. *The Glasgow Subgraph Solver*. ICGT 2020, LNCS 12150 | [10.1007/978-3-030-51372-6_19](https://doi.org/10.1007/978-3-030-51372-6_19) | NUOVO | [V] | Concorrente dichiarativo non-ASP per il matching tipato |
| Tian, Patel. *TALE: a tool for approximate large graph matching*. ICDE 2008 | [10.1109/ICDE.2008.4497505](https://doi.org/10.1109/icde.2008.4497505) | NUOVO | [V] | Precedente dei "quasi-match a difetti minimi" |
| Fan. *Graph pattern matching revised for social network analysis*. ICDT 2012 | [10.1145/2274576.2274578](https://doi.org/10.1145/2274576.2274578) | NUOVO | [V] | Bounded simulation |

### Reti segnate e bilanciamento strutturale

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Heider 1946; Cartwright, Harary 1956; Read 1954; Kumar, Spezzano, Subrahmanian, Faloutsos 2016 | — | GIÀ CITATI | — | Teoria e dataset |
| Harary. *On the notion of balance of a signed graph*. Michigan Math. J. 2(2), 1953 | [10.1307/mmj/1028989917](https://doi.org/10.1307/mmj/1028989917) | NUOVO | [V] | Teorema di struttura |
| Davis. *Clustering and structural balance in graphs*. Human Relations 20(2), 1967 | [10.1177/001872676702000206](https://doi.org/10.1177/001872676702000206) | NUOVO | [V] | Bilanciamento debole: serve per decidere come trattare (−,−,−) |
| Doreian, Mrvar. *A partitioning approach to structural balance*. Social Networks 18(2), 1996 | [10.1016/0378-8733(95)00259-6](https://doi.org/10.1016/0378-8733(95)00259-6) | NUOVO | [V] | Bilanciamento come ottimizzazione |
| Leskovec, Huttenlocher, Kleinberg. *Signed networks in social media*. CHI 2010 | [10.1145/1753326.1753532](https://doi.org/10.1145/1753326.1753532) | NUOVO | [V] | Teoria dello status |
| Leskovec, Huttenlocher, Kleinberg. *Predicting positive and negative links in online social networks*. WWW 2010 | [10.1145/1772690.1772756](https://doi.org/10.1145/1772690.1772756) | NUOVO | [V] | Predizione del segno |
| Guha, Kumar, Raghavan, Tomkins. *Propagation of trust and distrust*. WWW 2004 | [10.1145/988672.988727](https://doi.org/10.1145/988672.988727) | NUOVO | [V] | Fiducia e sfiducia |
| Tang, Chang, Aggarwal, Liu. *A survey of signed network mining in social media*. ACM CSUR 49(3), 2016 | [10.1145/2956185](https://doi.org/10.1145/2956185) | NUOVO | [V] | Survey |
| Szell, Lambiotte, Thurner. *Multirelational organization of large-scale social networks in an online world*. PNAS 107(31), 2010 | [10.1073/pnas.1004008107](https://doi.org/10.1073/pnas.1004008107) | NUOVO | [V] | Bilanciamento per tipo di relazione: triadi segnate tipate |
| Derr, Aggarwal, Tang. *Signed network modeling based on structural balance theory*. CIKM 2018 | [10.1145/3269206.3271746](https://doi.org/10.1145/3269206.3271746) | NUOVO | [V] | Modellazione |
| Aref, Mason, Wilson. *Computing the line index of balance using integer programming optimisation*. Springer, 2018 | [10.1007/978-3-319-94830-0_3](https://doi.org/10.1007/978-3-319-94830-0_3) | NUOVO | [V] | Indice di frustrazione via IP |
| Aref, Mason, Wilson. *A modeling and computational study of the frustration index in signed networks*. Networks 75(1), 2020 | [10.1002/net.21907](https://doi.org/10.1002/net.21907) | NUOVO | [V] | Analogo diretto di una riparazione ASP del bilanciamento |
| Aref, Wilson. *Measuring partial balance in signed networks*. J. Complex Netw. 6(4), 2018 | [10.1093/comnet/cnx044](https://doi.org/10.1093/comnet/cnx044) | NUOVO | [V] | Misure di bilanciamento |
| Aref, Wilson. *Balance and frustration in signed networks*. J. Complex Netw. 7(2), 2019 | [10.1093/comnet/cny015](https://doi.org/10.1093/comnet/cny015) | NUOVO | [V] | Frustrazione |
| Facchetti, Iacono, Altafini. *Computing global structural balance in large-scale signed social networks*. PNAS 108(52), 2011 | [10.1073/pnas.1109521108](https://doi.org/10.1073/pnas.1109521108) | NUOVO | [V] | Minimizzazione di tipo Ising |
| Estrada. *Rethinking structural balance in signed social networks*. DAM 268, 2019 | [10.1016/j.dam.2019.04.019](https://doi.org/10.1016/j.dam.2019.04.019) | NUOVO | [V] | Critica |
| Kirkley, Cantwell, Newman. *Balance in signed networks*. Phys. Rev. E 99(1), 2019 | [10.1103/PhysRevE.99.012320](https://doi.org/10.1103/physreve.99.012320) | NUOVO | [V] | Misure |
| Antal, Krapivsky, Redner. *Dynamics of social balance on networks*. Phys. Rev. E 72(3), 2005 | [10.1103/PhysRevE.72.036121](https://doi.org/10.1103/physreve.72.036121) | NUOVO | [V] | Dinamica |
| Marvel, Kleinberg, Kleinberg, Strogatz. *Continuous-time model of structural balance*. PNAS 108(5), 2011 | [10.1073/pnas.1013213108](https://doi.org/10.1073/pnas.1013213108) | NUOVO | [V] | Dinamica |
| Hage, Harary. *Structural Models in Anthropology*. Cambridge UP, 1983 | — | NUOVO | [K] | Fonte del grafo segnato Gahuku-Gama |

### Intervalli, Datalog temporale, ASP temporale, stream reasoning, KG temporali

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Allen. *Maintaining knowledge about temporal intervals*. CACM 26(11), 1983 | [10.1145/182.358434](https://doi.org/10.1145/182.358434) | NUOVO | [V] | Le 13 relazioni tra intervalli |
| Janhunen, Sioutis. *Allen's interval algebra makes the difference*. DECLARE 2019, LNCS 12057, 2020 | [10.1007/978-3-030-46714-2_6](https://doi.org/10.1007/978-3-030-46714-2_6) | NUOVO | [V] | Allen in ASP (clingo-dl) |
| Chomicki, Imieliński. *Temporal deductive databases and infinite objects*. PODS 1988 | [10.1145/308386.308416](https://doi.org/10.1145/308386.308416) | NUOVO | [V] | Datalog temporale fondativo |
| Brandt, Kalaycı, Ryzhikov, Xiao, Zakharyaschev. *Querying log data with metric temporal logic*. JAIR 62, 2018 | [10.1613/jair.1.11229](https://doi.org/10.1613/jair.1.11229) | NUOVO | [V] | Introduce DatalogMTL |
| Wałęga, Cuenca Grau, Kaminski, Kostylev. *DatalogMTL: Computational Complexity and Expressive Power*. IJCAI 2019 | [10.24963/ijcai.2019/261](https://doi.org/10.24963/ijcai.2019/261) | NUOVO | [V] | Complessità |
| Wałęga, Tena Cucala, Kostylev, Cuenca Grau. *DatalogMTL with Negation Under Stable Models Semantics*. KR 2021 | [10.24963/kr.2021/58](https://doi.org/10.24963/kr.2021/58) | NUOVO | [V] | Punto d'incontro tra intervalli e modelli stabili |
| Wałęga, Zawidzki, Cuenca Grau. *Finitely materialisable Datalog programs with metric temporal operators*. KR 2021 | [10.24963/kr.2021/59](https://doi.org/10.24963/kr.2021/59) | NUOVO | [V] | Materializzazione |
| Wang, Hu, Wałęga, Cuenca Grau. *MeTeoR*. AAAI 2022 | [10.1609/aaai.v36i5.20535](https://doi.org/10.1609/aaai.v36i5.20535) | NUOVO | [V] | Ragionatore DatalogMTL |
| Ronca, Kaminski, Cuenca Grau, Motik, Horrocks. *Stream reasoning in temporal Datalog*. AAAI 2018 | [10.1609/aaai.v32i1.11537](https://doi.org/10.1609/aaai.v32i1.11537) | NUOVO | [V] | Stream reasoning |
| Ronca, Kaminski, Cuenca Grau, Horrocks. *The delay and window size problems in rule-based stream reasoning*. Artif. Intell. 306, 2022 | [10.1016/j.artint.2022.103668](https://doi.org/10.1016/j.artint.2022.103668) | NUOVO | [V] | Finestre formali |
| Cabalar, Kaminski, Morkisch, Schaub. *telingo = ASP + time*. LPNMR 2019 | [10.1007/978-3-030-20528-7_19](https://doi.org/10.1007/978-3-030-20528-7_19) | NUOVO | [V] | ASP temporale |
| Aguado et al. *Linear-time temporal answer set programming*. TPLP 23(1), 2023 | [10.1017/S1471068421000557](https://doi.org/10.1017/s1471068421000557) | NUOVO | [V] | ASP temporale lineare |
| Cabalar et al. *Temporal ASP: from logical foundations to practical use with telingo*. Reasoning Web 2021, LNCS 13100, 2022 | [10.1007/978-3-030-95481-9_5](https://doi.org/10.1007/978-3-030-95481-9_5) | NUOVO | [V/K] | Autori da verificare |
| Cabalar, Diéguez, Schaub, Schuhmann. *Towards Metric Temporal Answer Set Programming*. TPLP 20(5), 2020 | [10.1017/s1471068420000307](https://doi.org/10.1017/s1471068420000307) | NUOVO | [V] | ASP con tempo metrico |
| Beck, Dao-Tran, Eiter. *LARS: A Logic-based framework for Analytic Reasoning over Streams*. Artif. Intell. 261:16–70, 2018 | [10.1016/j.artint.2018.04.003](https://doi.org/10.1016/j.artint.2018.04.003) | NUOVO | [V] | Finestre come costrutti logici |
| Beck, Eiter, Folie. *Ticker*. TPLP 17(5–6), 2017 | [10.1017/S1471068417000370](https://doi.org/10.1017/s1471068417000370) | NUOVO | [V] | Stream ASP incrementale |
| Gebser, Grote, Kaminski, Schaub. *Reactive answer set programming*. LPNMR 2011 | [10.1007/978-3-642-20895-9_7](https://doi.org/10.1007/978-3-642-20895-9_7) | NUOVO | [V] | ASP reattivo |
| Heintz, Kvarnström, Doherty. *DyKnow*. Adv. Eng. Inform. 24(1), 2010 | [10.1016/j.aei.2009.08.007](https://doi.org/10.1016/j.aei.2009.08.007) | NUOVO | [V] | Middleware di stream |
| Dell'Aglio, Della Valle, van Harmelen, Bernstein. *Stream reasoning: a survey and outlook*. Data Science 1(1–2), 2017 | [10.3233/DS-170006](https://doi.org/10.3233/ds-170006) | NUOVO | [V] | Survey |
| Gutierrez, Hurtado, Vaisman. *Introducing time into RDF*. IEEE TKDE 19(2), 2007 | [10.1109/TKDE.2007.34](https://doi.org/10.1109/tkde.2007.34) | NUOVO | [V] | RDF temporale con intervalli di validità |
| Hoffart, Suchanek, Berberich, Weikum. *YAGO2*. Artif. Intell. 194, 2013 | [10.1016/j.artint.2012.06.001](https://doi.org/10.1016/j.artint.2012.06.001) | NUOVO | [V] | Fatti con intervalli di validità |
| Chekol, Pirrò, Schoenfisch, Stuckenschmidt. *Marrying uncertainty and time in knowledge graphs*. AAAI 2017 | [10.1609/aaai.v31i1.10495](https://doi.org/10.1609/aaai.v31i1.10495) | NUOVO | [V] | KG incerti e temporali con vincoli di Allen |
| Chekol, Stuckenschmidt. *Towards Probabilistic Bitemporal Knowledge Graphs*. WWW Companion 2018 | [10.1145/3184558.3191637](https://doi.org/10.1145/3184558.3191637) | NUOVO | [V] | KG bitemporali |
| Leblay, Chekol. *Deriving validity time in knowledge graph*. WWW Companion 2018 | [10.1145/3184558.3191639](https://doi.org/10.1145/3184558.3191639) | NUOVO | [V] | Tempo di validità |
| Lacroix, Obozinski, Usunier. *Tensor decompositions for temporal knowledge base completion*. ICLR 2020 | — | NUOVO (probabilmente fuori tema) | [K] | Embedding di KG temporali |

## Spiegazioni, why-not, controfattuali e riparazioni

Il paper cita FandinnoS19, ChapmanJ09, EiterGL97, i lavori sulle riparazioni (ArenasBC99, Bertossi11, LopatenkoB07, AhmetajDPS22) e McConnellMNS11. Le spiegazioni ASP generiche si dividono in tre famiglie: giustificazioni e grafi di derivazione, debugging e insoddisfacibilità, spiegazioni contrastive e per astrazione. **Spiegano l'appartenenza di un atomo in un programma qualsiasi. KliqueASP produce invece certificati a livello di problema** (legami mancanti, supporti di peeling, argomenti di monotonia), che l'utente verifica direttamente. Nei database il why-not è di due tipi: basato sull'istanza (quali tuple mancano) o sulla query (come rifinire la query). KliqueASP copre entrambi i tipi. La ri-ottimizzazione vincolata è una spiegazione basata sulla query. Gli archi candidati controfattuali sono una spiegazione basata sull'istanza. I controfattuali su GNN spiegano un modello appreso, usano soprattutto cancellazioni e non hanno uno spazio di ipotesi esplicito. **Quelli di KliqueASP sono abduzione con costo su candidati dichiarati.** Lo spazio delle riparazioni ha un nuovo concorrente diretto: Spinrath–Bonifati–Echahed (PVLDB 2026). Quel lavoro ripara property graph **solo per cancellazione**, mentre KliqueASP ammette inserimenti e azioni dichiarate su multi-record reificati.

### Spiegazioni e debugging in ASP

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Fandinno, Schulz. *Answering the "why" in ASP*. TPLP 2019 | [arXiv 1809.08034](https://arxiv.org/pdf/1809.08034) | GIÀ CITATO (FandinnoS19) | — | Survey |
| McConnell, Mehlhorn, Näher, Schweitzer. Certifying algorithms, 2011 | — | GIÀ CITATO (McConnellMNS11) | — | Certificati |
| Pontelli, Son, Elkhatib. *Justifications for logic programs under answer set semantics*. TPLP 9(1), 2009 (ICLP 2006: [10.1007/11799573_16](https://doi.org/10.1007/11799573_16)) | [10.1017/s1471068408003633](https://doi.org/10.1017/s1471068408003633) | NUOVO | [V] | Precursore di testimoni e certificati |
| Trieu, Son, Balduccini. *xASP*. LPNMR 2022, pp. 363–369 | [10.1007/978-3-031-15707-3_28](https://doi.org/10.1007/978-3-031-15707-3_28) | NUOVO | [V] | Grafi di spiegazione |
| Alviano, Trieu, Son, Balduccini. *Explanations for Answer Set Programming*. ICLP 2023 TC, EPTCS 385 | [10.4204/eptcs.385.4](https://doi.org/10.4204/eptcs.385.4) | NUOVO | [V] | Spiegazioni |
| Alviano, Trieu, Son, Balduccini. *The XAI system for answer set programming xASP2*. J. Logic Comput. 34(8), 2024 | [10.1093/logcom/exae036](https://doi.org/10.1093/logcom/exae036) | NUOVO | [V] | Stessa rivista; supporta aggregati e vincoli |
| Trieu, Son, Balduccini. *exp(ASPc)*. ICLP 2021 TC, EPTCS 345 | [10.4204/eptcs.345.28](https://doi.org/10.4204/eptcs.345.28) | NUOVO | [V] | Choice e vincoli |
| Cabalar, Fandinno, Muñiz. *A System for Explainable Answer Set Programming* (xclingo). ICLP 2020 TC, EPTCS 325, pp. 124–136 | [10.4204/eptcs.325.19](https://doi.org/10.4204/eptcs.325.19) | NUOVO | [V] | Derivazioni annotate, vicine ai testimoni etichettati |
| Arias, Carro, Chen, Gupta. *Justifications for Goal-Directed Constraint ASP* (s(CASP)). ICLP 2020 TC, EPTCS 325 | [10.4204/eptcs.325.12](https://doi.org/10.4204/eptcs.325.12) | NUOVO | [V] | Giustificazioni top-down |
| Alviano, Hahn, Sabuncu, Weichelt. *Answer Set Explanations via Preferred Unit-Provable Unsatisfiable Subsets*. LPNMR 2024 | [10.1007/978-3-031-74209-5_15](https://doi.org/10.1007/978-3-031-74209-5_15) | NUOVO | [V] | Spiegazioni di answer set (Alviano) |
| Eiter, Geibinger. *A Sequent Calculus for Answer Set Entailment*. IJCAI 2025 | [10.24963/ijcai.2025/497](https://doi.org/10.24963/ijcai.2025/497) | NUOVO | [V] | Certificazione delle conseguenze cautious |
| Gebser, Pührer, Schaub, Tompits, Woltran. *spock*. LPNMR 2009 | [10.1007/978-3-642-00675-3_17](https://doi.org/10.1007/978-3-642-00675-3_17) | NUOVO | [V] | Analogo del why-not nel debugging |
| Oetsch, Pührer, Tompits. *Catching the Ouroboros*. TPLP 10(4–6), 2010 | [10.1017/s1471068410000256](https://doi.org/10.1017/s1471068410000256) | NUOVO | [V] | Debugging non ground |
| Oetsch, Pührer, Tompits. *Stepwise debugging of answer-set programs*. TPLP 18(1), 2018 | [10.1017/s1471068417000217](https://doi.org/10.1017/s1471068417000217) | NUOVO | [V] | Debugging passo-passo |
| Frühstück, Pührer, Friedrich. *Debugging Answer-Set Programs with Ouroboros*. LPNMR 2013 | [10.1007/978-3-642-40564-8_32](https://doi.org/10.1007/978-3-642-40564-8_32) | NUOVO | [V] | Plugin SeaLion |
| Dodaro, Gasteiger, Reale, Ricca, Schekotihin. *Debugging Non-ground ASP Programs: Technique and Graphical Tools*. TPLP 19(2), 2019 | [10.1017/s1471068418000492](https://doi.org/10.1017/s1471068418000492) | NUOVO | [V] | Debugging con core (DWASP) |
| Dodaro et al. *Interactive Debugging of Non-ground ASP Programs*. LPNMR 2015 | [10.1007/978-3-319-23264-5_24](https://doi.org/10.1007/978-3-319-23264-5_24) | NUOVO | [V] | Debugging interattivo |
| Shchekotykhin. *Interactive Query-Based Debugging of ASP Programs*. AAAI 2015 | [10.1609/aaai.v29i1.9394](https://doi.org/10.1609/aaai.v29i1.9394) | NUOVO | [V] | Debugging basato su query |
| Brain et al. *Debugging ASP programs by means of ASP*. LPNMR 2007; Gebser et al. *A meta-programming technique for debugging answer-set programs*. AAAI 2008 | — | NUOVO | [K] | Meta-programmazione |
| Fichte, Hecher, Szeider. *Inconsistent Cores for ASP*. AAAI 2023 | [10.1609/aaai.v37i5.25783](https://doi.org/10.1609/aaai.v37i5.25783) | NUOVO | [V] | Già Σ₂ᵖ per programmi tight; i certificati di monotonia evitano questo costo |
| Alviano, Dodaro, Fiorentino, Previti, Ricca. *Enumeration of Minimal Models and MUSes in WASP*. LPNMR 2022 | [10.1007/978-3-031-15707-3_3](https://doi.org/10.1007/978-3-031-15707-3_3) | NUOVO | [V] | Enumerazione di MUS |
| Eiter, Geibinger, Oetsch. *Contrastive Explanations for Answer-Set Programs*. JELIA 2023 | [10.1007/978-3-031-43619-2_6](https://doi.org/10.1007/978-3-031-43619-2_6) | NUOVO | [V] | "Perché P invece di Q" |
| Saribatur, Eiter, Schüller. *Abstraction for non-ground answer set programs*. Artif. Intell. 300, 2021 | [10.1016/j.artint.2021.103563](https://doi.org/10.1016/j.artint.2021.103563) | NUOVO | [V] | Astrazione |
| Saribatur, Eiter. *Omission-Based Abstraction for Answer Set Programs*. TPLP 21(2), 2021 | [10.1017/s1471068420000095](https://doi.org/10.1017/s1471068420000095) | NUOVO | [V] | Astrazione per omissione |
| Nguyen, Vasileiou, Son, Yeoh. *Explainable Planning Using Answer Set Programming*. KR 2020 | [10.24963/kr.2020/66](https://doi.org/10.24963/kr.2020/66) | NUOVO | [V] | Riconciliazione di modelli |

### Why-not e provenance nei database, nei grafi e in Datalog

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Chapman, Jagadish. *Why not?*. SIGMOD 2009 | — | GIÀ CITATO (ChapmanJ09) | — | Why-not |
| Huang, Chen, Doan, Naughton. *On the provenance of non-answers to queries over extracted data*. PVLDB 1(1), 2008 | [10.14778/1453856.1453936](https://doi.org/10.14778/1453856.1453936) | NUOVO | [V] | Non-risposte |
| Herschel, Hernández, Tan. *Artemis*. PVLDB 2(2), 2009 | [10.14778/1687553.1687588](https://doi.org/10.14778/1687553.1687588) | NUOVO | [V] | Why-not basato sull'istanza |
| He, Lo. *Answering Why-not Questions on Top-k Queries*. ICDE 2012 | [10.1109/icde.2012.8](https://doi.org/10.1109/icde.2012.8) | NUOVO | [V] | Rifinitura con penalità minima |
| Lee, Ludäscher, Glavic. *PUG*. VLDB J. 28, 2019 | [10.1007/s00778-018-0518-5](https://doi.org/10.1007/s00778-018-0518-5) | NUOVO | [V] | Why/why-not per Datalog con negazione |
| Lee, Köhler, Ludäscher, Glavic. *A SQL-Middleware Unifying Why and Why-Not Provenance*. ICDE 2017 | [10.1109/icde.2017.105](https://doi.org/10.1109/icde.2017.105) | NUOVO | [V] | Unificazione |
| Lee, Ludäscher, Glavic. *Provenance summaries for answers and non-answers*. PVLDB 11(12), 2018 | [10.14778/3229863.3236233](https://doi.org/10.14778/3229863.3236233) | NUOVO | [V] | Riassunti |
| Meliou, Gatterbauer, Moore, Suciu. *The complexity of causality and responsibility for query answers and non-answers*. PVLDB 4(1), 2010 | [10.14778/1880172.1880176](https://doi.org/10.14778/1880172.1880176) | NUOVO | [V] | Causalità |
| Roy, Orr, Suciu. *Explaining query answers with explanation-ready databases*. PVLDB 9(4), 2015 | [10.14778/2856318.2856329](https://doi.org/10.14778/2856318.2856329) | NUOVO | [V] | Spiegazioni |
| Oppold, Herschel. *Provenance-based explanations: are they useful?*. TaPP 2022 | [10.1145/3530800.3534529](https://doi.org/10.1145/3530800.3534529) | NUOVO | [V] | Utilità |
| Vasilyeva, Thiele, Bornhövd, Lehner. *Answering "Why Empty?" and "Why So Many?" queries in graph databases*. JCSS 82(1), 2016 | [10.1016/j.jcss.2015.06.007](https://doi.org/10.1016/j.jcss.2015.06.007) | NUOVO | [V] | Why-not su pattern a grafo |
| Song, Namaki, Wu. *Answering Why-Questions for Subgraph Queries in Multi-attributed Graphs*. ICDE 2019 | [10.1109/icde.2019.00013](https://doi.org/10.1109/icde.2019.00013) | NUOVO | [V] | Grafi con attributi |
| Namaki, Song, Wu, Yang. *Answering Why-questions by Exemplars in Attributed Graphs*. SIGMOD 2019 | [10.1145/3299869.3319890](https://doi.org/10.1145/3299869.3319890) | NUOVO | [V] | Esemplari |
| Wang et al. *Answering why-not questions on SPARQL queries*. KAIS 58, 2019 | [10.1007/s10115-018-1155-4](https://doi.org/10.1007/s10115-018-1155-4) | NUOVO | [V] | Why-not su RDF |
| Elhalawati, Krötzsch, Mennicke. *An Existential Rule Framework for Computing Why-Provenance On-Demand for Datalog*. RuleML+RR 2022 | [10.1007/978-3-031-21541-4_10](https://doi.org/10.1007/978-3-031-21541-4_10) | NUOVO | [V] | Provenance in Datalog |
| Ceylan, Lukasiewicz, Malizia, Molinaro, Vaicenavičius. *Explanations for Negative Query Answers under Existential Rules*. KR 2020 | [10.24963/kr.2020/23](https://doi.org/10.24963/kr.2020/23) | NUOVO | [V] | Risposte negative come abduzione |
| Ceylan, Lukasiewicz, Malizia, Vaicenavičius. *Explanations for query answers under existential rules*. Artif. Intell., 2025 | [10.1016/j.artint.2025.104294](https://doi.org/10.1016/j.artint.2025.104294) | NUOVO | [V] | Versione su rivista |
| Calvanese, Ortiz, Šimkus, Stefanoni. *Reasoning about Explanations for Negative Query Answers in DL-Lite*. JAIR 48, 2013 | [10.1613/jair.3870](https://doi.org/10.1613/jair.3870) | NUOVO | [V] | Why-not per abduzione |
| Borgida, Calvanese, Rodriguez-Muro. *Explanation in the DL-Lite Family of Description Logics*. OTM 2008 | [10.1007/978-3-540-88873-4_35](https://doi.org/10.1007/978-3-540-88873-4_35) | NUOVO | [V] | Spiegazioni in DL |

### Controfattuali, abduzione, aggiunta di archi

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Eiter, Gottlob, Leone. *Abduction from logic programs: Semantics and complexity*. TCS 189, 1997 | [10.1016/s0304-3975(96)00179-x](https://doi.org/10.1016/s0304-3975(96)00179-x) | GIÀ CITATO (EiterGL97) | [V] | Abduzione |
| Reiter. *A theory of diagnosis from first principles*, 1987 | — | GIÀ CITATO (Reiter87) | — | Diagnosi |
| Eiter, Gottlob. *The complexity of logic-based abduction*. JACM 42(1), 1995 | [10.1145/200836.200838](https://doi.org/10.1145/200836.200838) | NUOVO | [V] | Lavoro diverso da EiterG95, già nel bib |
| Eiter, Gottlob, Leone. *Semantics and complexity of abduction from default theories*. Artif. Intell. 90, 1997 | [10.1016/s0004-3702(96)00040-9](https://doi.org/10.1016/s0004-3702(96)00040-9) | NUOVO | [V] | Abduzione |
| Kakas, Kowalski, Toni. *Abductive Logic Programming*. J. Logic Comput. 2(6), 1992 | [10.1093/logcom/2.6.719](https://doi.org/10.1093/logcom/2.6.719) | NUOVO | [V] | Stessa rivista |
| Kakas, Kowalski. *The Role of Abduction in Logic Programming*. Handbook of Logic in AI and LP, vol. 5, OUP 1998 | [10.1093/oso/9780198537922.003.0007](https://doi.org/10.1093/oso/9780198537922.003.0007) | NUOVO | [V] | Capitolo di riferimento |
| Wachter, Mittelstadt, Russell. *Counterfactual Explanations Without Opening the Black Box*. Harv. J. Law Technol. 31(2), 2018 | [10.2139/ssrn.3063289](https://doi.org/10.2139/ssrn.3063289) | NUOVO | [V] | Definizione di "minimo cambiamento" |
| Halpern, Pearl. *Causes and Explanations: A Structural-Model Approach*, parti I e II. BJPS 56(4), 2005 | [10.1093/bjps/axi147](https://doi.org/10.1093/bjps/axi147), [10.1093/bjps/axi148](https://doi.org/10.1093/bjps/axi148) | NUOVO | [V] | Causalità strutturale |
| Lucic et al. *CF-GNNExplainer*. AISTATS 2022, PMLR 151 | [PMLR](https://proceedings.mlr.press/v151/lucic22a.html) | NUOVO | [V] | Controfattuali su GNN per cancellazione |
| Ying et al. *GNNExplainer*. NeurIPS 2019 | [arXiv 1903.03894](https://arxiv.org/abs/1903.03894v4) | NUOVO | [V] | Baseline fattuale |
| Ma, Guo, Mishra, Zhang, Li. *CLEAR: Generative Counterfactual Explanations on Graphs*. NeurIPS 2022 | [10.52202/068431-1878](https://doi.org/10.52202/068431-1878) | NUOVO | [V] | Controfattuali generativi |
| Prado-Romero, Prenkaj, Stilo, Giannotti. *A Survey on Graph Counterfactual Explanations*. ACM CSUR 56(7), 2024 | [10.1145/3618105](https://doi.org/10.1145/3618105) | NUOVO | [V] | Survey |
| Numeroso, Bacciu. *MEG*. IJCNN 2021 | [10.1109/ijcnn52387.2021.9534266](https://doi.org/10.1109/ijcnn52387.2021.9534266) | NUOVO (opzionale) | [V] | Controfattuali molecolari |
| Bhawalkar, Kleinberg, Lewi, Roughgarden, Sharma. *Preventing Unraveling in Social Networks: The Anchored k-Core Problem*. SIAM J. Discrete Math. 29(3), 2015 (ICALP 2012: 10.1007/978-3-642-31585-5_40) | [10.1137/14097032x](https://doi.org/10.1137/14097032x) | NUOVO | [V] | Polinomiale per k≤2, NP-hard per k≥3 |
| Zhou, Zhang, Lin, Zhang, Chen. *K-Core Maximization: An Edge Addition Approach*. IJCAI 2019 | [10.24963/ijcai.2019/676](https://doi.org/10.24963/ijcai.2019/676) | NUOVO | [V] | Aggiunta di archi con budget; NP-hard e APX-hard |
| Sun? et al. *Fast Algorithms for Core Maximization on Large Graphs*. PVLDB 15(7), 2022 | [PDF](https://www.vldb.org/pvldb/vol15/p1350-sun.pdf) | NUOVO | [V/K] | Autori non confermati |
| Zhang, Zhang, Qin, Zhang, Lin. *Finding Critical Users for Social Network Engagement: The Collapsed k-Core Problem*. AAAI 2017 | [10.1609/aaai.v31i1.10482](https://doi.org/10.1609/aaai.v31i1.10482) | NUOVO | [V] | Collapsed k-core |
| Zhu, Chen, Wang, Lin. *K-core Minimization: An Edge Manipulation Approach*. CIKM 2018 | [10.1145/3269206.3269254](https://doi.org/10.1145/3269206.3269254) | NUOVO | [V] | Minimizzazione del k-core |
| Chen, Zhu, Sun, Wang, Wu. *Edge Manipulation Approaches for K-core Minimization*. IEEE TKDE, 2021 | [10.1109/tkde.2021.3085570](https://doi.org/10.1109/tkde.2021.3085570) | NUOVO | [V] | Versione su rivista |
| Eswaran, Tarjan. *Augmentation problems*. SIAM J. Comput. 5(4), 1976 | [10.1137/0205044](https://doi.org/10.1137/0205044) | NUOVO | [V] | Aggiunta minima di archi per la connettività |
| Bozzato, Eiter, Kiesel. *Reasoning on Multirelational Contextual Hierarchies via ASP with Algebraic Measures*. TPLP 21(5), 2021 | [10.1017/s1471068421000284](https://doi.org/10.1017/s1471068421000284) | NUOVO (marginale) | [V] | Il risultato più vicino a "controfattuali in ASP" |

### Vincoli di integrità e riparazioni

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Arenas, Bertossi, Chomicki 1999; Bertossi 2011; Lopatenko, Bertossi 2007; Ahmetaj et al. 2022; Knublauch, Kontokostas 2017 (SHACL) | — | GIÀ CITATI | — | CQA, riparazioni a costo minimo, SHACL |
| Arenas, Bertossi, Chomicki. *Answer sets for consistent query answering in inconsistent databases*. TPLP 3(4–5), 2003 | [10.1017/s1471068403001832](https://doi.org/10.1017/s1471068403001832) | NUOVO | [V] | Riparazioni come answer set |
| Arenas, Bertossi, Chomicki. *Specifying and Querying Database Repairs using Logic Programs with Exceptions*. FQAS 2000 | [10.1007/978-3-7908-1834-5_3](https://doi.org/10.1007/978-3-7908-1834-5_3) | NUOVO | [V] | Programmi di riparazione |
| Greco, Greco, Zumpano. *A Logic Programming Approach to the Integration, Repairing and Querying of Inconsistent Databases*. ICLP 2001 | [10.1007/3-540-45635-x_31](https://doi.org/10.1007/3-540-45635-x_31) | NUOVO | [V] | Riparazioni con LP |
| Caniupán, Bertossi. *Optimizing Repair Programs for Consistent Query Answering*. SCCC 2005 (DKE 69, 2010 [K]) | [10.1109/sccc.2005.1587860](https://doi.org/10.1109/sccc.2005.1587860) | NUOVO | [V] | Ottimizzazione dei programmi di riparazione |
| Leone et al. *The INFOMIX system*. SIGMOD 2005 | [10.1145/1066157.1066286](https://doi.org/10.1145/1066157.1066286) | NUOVO | [V] | Integrazione in ASP |
| Leone et al. *Data Integration: a Challenging ASP Application*. LPNMR 2005 | [10.1007/11546207_31](https://doi.org/10.1007/11546207_31) | NUOVO | [V] | Integrazione in ASP |
| Barceló, Bertossi. *Logic programs for querying inconsistent databases*. PADL 2003; Eiter, Fink, Greco, Lembo. *Efficient evaluation of logic programs for querying data integration systems*. ICLP 2003 | — | NUOVO | [K] | Riparazioni tramite LP |
| Chomicki, Marcinkowski. *On the Computational Complexity of Minimal-Change Integrity Maintenance…*. LNCS 3300, 2005 | [10.1007/978-3-540-30597-2_5](https://doi.org/10.1007/978-3-540-30597-2_5) | NUOVO | [V] | Complessità del cambiamento minimo |
| Staworko, Chomicki, Marcinkowski. *Prioritized repairing and consistent query answering*. AMAI 64, 2012 | [10.1007/s10472-012-9288-8](https://doi.org/10.1007/s10472-012-9288-8) | NUOVO | [V] | Riparazioni con priorità |
| Afrati, Kolaitis. *Repair checking in inconsistent databases*. ICDT 2009 | [10.1145/1514894.1514899](https://doi.org/10.1145/1514894.1514899) | NUOVO | [V] | Verifica delle riparazioni |
| Wijsen. *Database repairing using updates*. ACM TODS 30(3), 2005 | [10.1145/1093382.1093385](https://doi.org/10.1145/1093382.1093385) | NUOVO | [V] | Riparazioni per aggiornamento |
| Bohannon, Fan, Flaster, Rastogi. *A cost-based model and effective heuristic for repairing constraints by value modification*. SIGMOD 2005 | [10.1145/1066157.1066175](https://doi.org/10.1145/1066157.1066175) | NUOVO | [V] | Riparazioni a costo minimo |
| Chu, Ilyas, Papotti. *Holistic data cleaning*. ICDE 2013 | [10.1109/icde.2013.6544847](https://doi.org/10.1109/icde.2013.6544847) | NUOVO | [V] | Data cleaning |
| Dixit, Kolaitis. *CAvSAT*. SIGMOD 2021 | [10.1145/3448016.3452749](https://doi.org/10.1145/3448016.3452749) | NUOVO | [V] | CQA con solver SAT |
| Bertossi. *Specifying and computing causes for query answers in databases via database repairs and repair-programs*. KAIS 63, 2021 (FoIKS 2018: [10.1007/978-3-319-90050-6_4](https://doi.org/10.1007/978-3-319-90050-6_4)) | [10.1007/s10115-020-01516-6](https://doi.org/10.1007/s10115-020-01516-6) | NUOVO | [V/K] | Cause e riparazioni in ASP; volume da verificare |
| Ilyas, Chu. *Data Cleaning*. ACM Books, 2019 | [10.1145/3310205](https://doi.org/10.1145/3310205) | NUOVO (generale) | [V] | Riferimento generale |
| Fan. *Foundations of Data Quality Management*, 2012 | — | NUOVO (generale) | [K] | Riferimento generale |
| Lembo, Lenzerini, Rosati, Ruzzi, Savo. *Inconsistency-tolerant query answering in ontology-based data access*. J. Web Semant. 33, 2015 | [10.1016/j.websem.2015.04.002](https://doi.org/10.1016/j.websem.2015.04.002) | NUOVO | [V] | Semantiche tolleranti all'inconsistenza |
| Bienvenu, Bourgaux, Goasdoué. *Explaining Inconsistency-Tolerant Query Answering over DL Knowledge Bases*. AAAI 2016 | [10.1609/aaai.v30i1.10092](https://doi.org/10.1609/aaai.v30i1.10092) | NUOVO | [V] | Spiegazioni |
| Bienvenu, Bourgaux. *Inconsistency-Tolerant Querying of Description Logic Knowledge Bases*. Reasoning Web 2016 | [10.1007/978-3-319-49493-7_5](https://doi.org/10.1007/978-3-319-49493-7_5) | NUOVO | [V] | Tutorial |
| Fan, Wu, Xu. *Functional Dependencies for Graphs*. SIGMOD 2016 | [10.1145/2882903.2915232](https://doi.org/10.1145/2882903.2915232) | NUOVO | [V] | GFD |
| Fan, Fan, Tian, Dong. *Keys for graphs*. PVLDB 8(12), 2015 | [10.14778/2824032.2824056](https://doi.org/10.14778/2824032.2824056) | NUOVO | [V] | Chiavi su grafi |
| Fan, Hu, Liu, Lu. *Discovering Graph Functional Dependencies*. SIGMOD 2018 | [10.1145/3183713.3196916](https://doi.org/10.1145/3183713.3196916) | NUOVO | [V] | Scoperta di GFD |
| Cheng, Chen, Yuan, Wang. *Rule-Based Graph Repairing*. ICDE 2018 | [10.1109/icde.2018.00075](https://doi.org/10.1109/icde.2018.00075) | NUOVO | [V] | Riparazione di grafi |
| Cheng et al. *Strict and Flexible Rule-Based Graph Repairing*. IEEE TKDE, 2020 | [10.1109/tkde.2020.3019817](https://doi.org/10.1109/tkde.2020.3019817) | NUOVO | [V] | Versione su rivista |
| Spinrath, Bonifati, Echahed. *Repairing Property Graphs under PG-Constraints*. PVLDB 19:1212–1225, 2026 ([arXiv 2602.05503](https://arxiv.org/abs/2602.05503)) | [10.14778/3797919.3797929](https://doi.org/10.14778/3797919.3797929) | NUOVO | [V] | Concorrente diretto (ILP, solo cancellazioni) |
| Corman, Reutter, Savković. *Semantics and Validation of Recursive SHACL*. ISWC 2018 | [10.1007/978-3-030-00671-6_19](https://doi.org/10.1007/978-3-030-00671-6_19) | NUOVO | [V] | Semantica SHACL |
| Andresel, Corman, Ortiz, Reutter, Savković, Šimkus. *Stable Model Semantics for Recursive SHACL*. WWW 2020 | [10.1145/3366423.3380229](https://doi.org/10.1145/3366423.3380229) | NUOVO | [V] | SHACL con semantica a modelli stabili |
| Corman, Florenzano, Reutter, Savković. *Validating SHACL Constraints over a SPARQL Endpoint*. ISWC 2019 | [10.1007/978-3-030-30793-6_9](https://doi.org/10.1007/978-3-030-30793-6_9) | NUOVO | [V] | Validazione |
| Ahmetaj, David, Ortiz, Polleres, Shehu, Šimkus. *Reasoning about Explanations for Non-validation in SHACL*. KR 2021, pp. 12–21 | [10.24963/kr.2021/2](https://doi.org/10.24963/kr.2021/2) | NUOVO | [V] | Riparazioni come spiegazioni (abduzione) |
| Ahmetaj, Merkl, Pichler. *Consistent Query Answering over SHACL Constraints*. KR 2024 | [10.24963/kr.2024/1](https://doi.org/10.24963/kr.2024/1) | NUOVO | [V] | CQA su SHACL |
| Ferranti, de Souza, Ahmetaj, Polleres. *Formalizing and validating Wikidata's property constraints using SHACL and SPARQL*. Semantic Web, 2024 | [10.3233/sw-243611](https://doi.org/10.3233/sw-243611) | NUOVO | [V] | Vincoli su un KG reale |
| Ahmetaj, Calvanese, Ortiz, Šimkus. *Managing Change in Graph-Structured Data Using Description Logics*. AAAI 2014 | [10.1609/aaai.v28i1.8857](https://doi.org/10.1609/aaai.v28i1.8857) | NUOVO | [V] | Cambiamenti su grafi |
| Prud'hommeaux, Labra Gayo, Solbrig. *Shape expressions*. SEMANTiCS 2014 | [10.1145/2660517.2660523](https://doi.org/10.1145/2660517.2660523) | NUOVO | [V] | ShEx |
| Labra Gayo, Prud'hommeaux, Boneva, Kontokostas. *Validating RDF Data*. Synthesis Lectures, 2018 | [10.1007/978-3-031-79478-0](https://doi.org/10.1007/978-3-031-79478-0) | NUOVO | [V] | Confronto tra ShEx e SHACL |
| Staworko, Boneva, Labra Gayo et al. *Complexity and Expressiveness of ShEx for RDF*. ICDT 2015, LIPIcs 31 | — | NUOVO | [K] | Semantica di ShEx |
| Liffiton, Sakallah. *Algorithms for Computing Minimal Unsatisfiable Subsets of Constraints*. JAR 40(1), 2008 | [10.1007/s10817-007-9084-z](https://doi.org/10.1007/s10817-007-9084-z) | NUOVO | [V] | Dualità MUS/MCS: rilassamento minimo |
| Liffiton, Sakallah. *On Finding All Minimally Unsatisfiable Subformulas*. SAT 2005 | [10.1007/11499107_13](https://doi.org/10.1007/11499107_13) | NUOVO | [V] | Enumerazione di MUS |
| Lynce, Marques-Silva. *Restoring CSP Satisfiability with MaxSAT*. Fundam. Inform. 107(2–3), 2011 | [10.3233/fi-2011-402](https://doi.org/10.3233/fi-2011-402) | NUOVO | [V] | Rilassamento più economico |
| Junker. *QUICKXPLAIN*. AAAI 2004, pp. 167–172 | — | NUOVO | [K] | Rilassamenti preferiti |

## Mondi, ottimi, provenienza e mondo chiuso

**Il paper oggi cita solo AlvianoDR14, GebserKS09, AndresKMS12, EiterG95, ImielinskiL84 ed EtzioniGW97 per l'intero Capitolo 7.** Sotto l'assunzione di mondi finiti ed esaustivi, "cautious" coincide con la risposta certa (Imieliński–Lipski, Libkin) e "brave" con la risposta possibile. Con una distribuzione sugli scenari diventerebbero P = 1 e P > 0 nei database probabilistici, oppure probabilità inferiore e superiore nella semantica credale (Cozman–Mauá). La politica "any/all" sulle fonti è una valutazione booleana dei polinomi di provenance di Green–Karvounarakis–Tannen. La lettura a mondo chiuso delle assenze nei motivi, dichiarata per task, è un'assunzione locale di mondo chiuso, in linea con gli atomi "modalmente chiusi" di MKNF.

### Brave/cautious, ottimi, navigazione, conteggio e complessità

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Eiter, Gottlob. *On the computational cost of disjunctive logic programming: Propositional case*. AMAI 1995 | — | GIÀ CITATO (EiterG95) | — | Complessità |
| Buccafurri, Leone, Rullo. *Enhancing Disjunctive Datalog by Constraints*. IEEE TKDE 12(5):845–860, 2000 | [10.1109/69.877512](https://doi.org/10.1109/69.877512) | NUOVO | [V] | Vincoli deboli; complessità Δ₂ᵖ/Δ₃ᵖ |
| Buccafurri, Leone, Rullo. *Strong and Weak Constraints in Disjunctive Datalog*. LPNMR 1997 | [10.1007/3-540-63255-7_2](https://doi.org/10.1007/3-540-63255-7_2) | NUOVO | [V] | Precursore |
| Dantsin, Eiter, Gottlob, Voronkov. *Complexity and Expressive Power of Logic Programming*. ACM CSUR 33(3), 2001 | [10.1145/502807.502810](https://doi.org/10.1145/502807.502810) | NUOVO | [V] | Survey di complessità |
| Krentel. *The Complexity of Optimization Problems*. STOC 1986 | [10.1145/12130.12138](https://doi.org/10.1145/12130.12138) | NUOVO | [V] | FP^NP[log] |
| Wagner. *Bounded Query Classes*. SIAM J. Comput. 19(5), 1990 | [10.1137/0219058](https://doi.org/10.1137/0219058) | NUOVO | [V] | Θ₂ᵖ |
| Alviano, Dodaro, Järvisalo, Maratea, Previti. *Cautious Reasoning in ASP via Minimal Models and Unsatisfiable Cores*. TPLP 18(3–4), 2018 | [10.1017/s1471068418000145](https://doi.org/10.1017/s1471068418000145) | NUOVO | [V] | Successore di AlvianoDR14 |
| Alviano, Dodaro, Fiorentino, Previti, Ricca. *ASP and subset minimality: Enumeration, cautious reasoning and MUSes*. Artif. Intell. 320:103931, 2023 | [10.1016/j.artint.2023.103931](https://doi.org/10.1016/j.artint.2023.103931) | GIÀ CITATO† (AlvianoDFPR23, introduzione) | [V] | Enumerazione e cautious; si può citare anche nel Cap. 7 |
| Eiter, Erdem, Erdoğan, Fink. *Finding Similar/Diverse Solutions in ASP*. TPLP 13(3), 2013 (ICLP 2009: 10.1007/978-3-642-02846-5_29) | [10.1017/S1471068411000548](https://doi.org/10.1017/s1471068411000548) | NUOVO | [V] | Soluzioni diverse come alternativa all'enumerazione |
| Romero, Schaub, Wanko. *Computing diverse optimal stable models*. ICLP TC 2016 | — | NUOVO | [K] | Ottimi diversi |
| Brewka, Delgrande, Romero, Schaub. *asprin*. AAAI 2015 (AIJ 325, 2023: [10.1016/j.artint.2023.104023](https://doi.org/10.1016/j.artint.2023.104023)) | [10.1609/aaai.v29i1.9398](https://doi.org/10.1609/aaai.v29i1.9398) | NUOVO | [V] | Preferenze generali |
| Fichte, Gaggl, Rusovac. *Rushing and Strolling among Answer Sets*. AAAI 2022, 36(5):5651–5659 | [10.1609/aaai.v36i5.20506](https://doi.org/10.1609/aaai.v36i5.20506) | NUOVO | [V] | Navigazione; facets = brave ma non cautious |
| Alrabbaa, Rudolph, Schweizer. *Faceted Answer-Set Navigation*. RuleML+RR 2018 | [10.1007/978-3-319-99906-7_14](https://doi.org/10.1007/978-3-319-99906-7_14) | NUOVO | [V] | Origine delle facets |
| Fichte, Gaggl, Hecher, Rusovac. *IASCAR*. TPLP 24(3), 2024 (LPNMR 2022: 10.1007/978-3-031-15707-3_17) | [10.1017/S1471068424000036](https://doi.org/10.1017/s1471068424000036) | NUOVO | [V] | Conteggio per facets |
| Fichte, Hecher, Nadeem. *Plausibility Reasoning via Projected Answer Set Counting*. IJCAI 2022 | [10.24963/ijcai.2022/363](https://doi.org/10.24963/ijcai.2022/363) | NUOVO | [V] | Raffinamento quantitativo di brave/cautious |
| Fichte, Hecher. *Treewidth and Counting Projected Answer Sets*. LPNMR 2019 | [10.1007/978-3-030-20528-7_9](https://doi.org/10.1007/978-3-030-20528-7_9) | NUOVO | [V] | Conteggio |
| Kabir et al. *ApproxASP*. AAAI 2022 | [10.1609/aaai.v36i5.20518](https://doi.org/10.1609/aaai.v36i5.20518) | NUOVO | [V] | Conteggio approssimato |
| Shen, Eiter. *Evaluating Epistemic Negation in ASP*. Artif. Intell. 237, 2016 | [10.1016/j.artint.2016.04.004](https://doi.org/10.1016/j.artint.2016.04.004) | NUOVO | [V] | World view: analogo a livello oggetto |

### Database incompleti e probabilistici, programmazione logica probabilistica, grafi incerti

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Imieliński, Lipski. *Incomplete Information in Relational Databases*. JACM 31(4), 1984 | — | GIÀ CITATO (ImielinskiL84) | — | Risposte certe |
| Abiteboul, Kanellakis, Grahne. *On the Representation and Querying of Sets of Possible Worlds*. SIGMOD 1987 (TCS 78(1), 1991; DOI da ricontrollare) | [10.1145/38714.38724](https://doi.org/10.1145/38714.38724) | NUOVO | [V] | Insieme finito ed esplicito di mondi |
| Libkin. *Incomplete Data: What Went Wrong, and How to Fix It*. PODS 2014 | [10.1145/2594538.2594561](https://doi.org/10.1145/2594538.2594561) | NUOVO | [V] | Survey sulle risposte certe |
| Libkin. *Certain Answers as Objects and Knowledge*. Artif. Intell. 232, 2016 | [10.1016/j.artint.2015.11.004](https://doi.org/10.1016/j.artint.2015.11.004) | NUOVO | [V] | Letture CWA e OWA |
| Toussaint, Guagliardo, Libkin. *Knowledge-Preserving Certain Answers for SQL-like Queries*. KR 2020 | [10.24963/kr.2020/78](https://doi.org/10.24963/kr.2020/78) | NUOVO | [V] | Risposte certe |
| Fagin, Kolaitis, Miller, Popa. *Data Exchange: Semantics and Query Answering*. TCS 336(1), 2005 | [10.1016/j.tcs.2004.10.033](https://doi.org/10.1016/j.tcs.2004.10.033) | NUOVO | [V] | Risposte certe su insiemi di soluzioni |
| Green, Tannen. *Models for Incomplete and Probabilistic Information*. EDBT Workshops 2006 | [10.1007/11896548_24](https://doi.org/10.1007/11896548_24) | NUOVO | [V] | Sistemi di rappresentazione |
| Benjelloun, Das Sarma, Halevy, Theobald, Widom. *Databases with Uncertainty and Lineage*. VLDB J. 17(2), 2008 | [10.1007/s00778-007-0080-z](https://doi.org/10.1007/s00778-007-0080-z) | NUOVO | [V] | ULDB: mondi più lineage, lo stesso accoppiamento del paper |
| Suciu, Olteanu, Ré, Koch. *Probabilistic Databases*. Synthesis Lectures, 2011 | [10.1007/978-3-031-01879-4](https://doi.org/10.1007/978-3-031-01879-4) | NUOVO | [V] | Monografia |
| Dalvi, Suciu. *The Dichotomy of Probabilistic Inference for Unions of Conjunctive Queries*. JACM 59(6), 2012 | [10.1145/2395116.2395119](https://doi.org/10.1145/2395116.2395119) | NUOVO | [V] | Dicotomia |
| Sato. *A Statistical Learning Method for Logic Programs with Distribution Semantics*. ICLP 1995 | [10.7551/mitpress/4298.003.0069](https://doi.org/10.7551/mitpress/4298.003.0069) | NUOVO | [V] | Semantica della distribuzione |
| De Raedt, Kimmig, Toivonen. *ProbLog*. IJCAI 2007 | [PDF](https://www.ijcai.org/Proceedings/07/Papers/396.pdf) | NUOVO | [K] | Alternativa verificata: De Raedt et al., Mach. Learn. 70, 2008, [10.1007/s10994-007-5030-x](https://doi.org/10.1007/s10994-007-5030-x) |
| Totis, De Raedt, Kimmig. *smProbLog*. TPLP 23(6), 2023 | [10.1017/S147106842300008X](https://doi.org/10.1017/s147106842300008x) | NUOVO | [V] | ProbLog con modelli stabili |
| Baral, Gelfond, Rushton. *Probabilistic Reasoning with Answer Sets* (P-log). TPLP 9(1), 2009 | [10.1017/S1471068408003645](https://doi.org/10.1017/s1471068408003645) | NUOVO | [V] | P-log |
| Lee, Wang. *Weighted Rules under the Stable Model Semantics* (LP^MLN). KR 2016 | — | NUOVO | [K] | LP^MLN |
| Hahn, Janhunen, Kaminski, Romero, Rühling, Schaub. *Plingo*. TPLP 25(2), 2025 | [10.1017/S1471068424000449](https://doi.org/10.1017/s1471068424000449) | NUOVO | [V] | Basato su clingo, confrontabile con la toolchain |
| Cozman, Mauá. *The Joy of Probabilistic Answer Set Programming*. IJAR 125, 2020 | [10.1016/j.ijar.2020.07.004](https://doi.org/10.1016/j.ijar.2020.07.004) | NUOVO | [V] | Semantica credale: analogo probabilistico di brave/cautious |
| Mauá, Cozman. *Complexity Results for Probabilistic Answer Set Programming*. IJAR 118, 2020 | [10.1016/j.ijar.2019.12.003](https://doi.org/10.1016/j.ijar.2019.12.003) | NUOVO | [V] | Complessità |
| Chen, Chen, Shi, Sun, Zaniolo. *Embedding Uncertain Knowledge Graphs*. AAAI 2019 | [10.1609/aaai.v33i01.33013363](https://doi.org/10.1609/aaai.v33i01.33013363) | NUOVO | [V] | KG incerti |
| Mukherjee, Xu, Tirthapura. *Mining Maximal Cliques from an Uncertain Graph*. ICDE 2015 (TKDE 29(3), 2017: 10.1109/TKDE.2016.2527643) | [10.1109/ICDE.2015.7113288](https://doi.org/10.1109/icde.2015.7113288) | NUOVO | [V] | Clique su mondi possibili |
| Bonchi, Gullo, Kaltenbrunner, Volkovich. *Core Decomposition of Uncertain Graphs*. KDD 2014 | [10.1145/2623330.2623655](https://doi.org/10.1145/2623330.2623655) | NUOVO | [V] | k-core su mondi possibili |

### Provenance, fiducia, contesti, versioni e fusione

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Green, Karvounarakis, Tannen. *Provenance Semirings*. PODS 2007 | [10.1145/1265530.1265535](https://doi.org/10.1145/1265530.1265535) | NUOVO | [V] | La politica any/all come valutazione booleana |
| Buneman, Khanna, Tan. *Why and Where: A Characterization of Data Provenance*. ICDT 2001 | [10.1007/3-540-44503-X_20](https://doi.org/10.1007/3-540-44503-x_20) | NUOVO | [V] | Provenance why e where |
| Cheney, Chiticariu, Tan. *Provenance in Databases: Why, How, and Where*. FnT Databases 1(4), 2009 | [10.1561/1900000006](https://doi.org/10.1561/1900000006) | NUOVO | [V] | Survey |
| Amsterdamer, Deutch, Tannen. *Provenance for Aggregate Queries*. PODS 2011 | [10.1145/1989284.1989302](https://doi.org/10.1145/1989284.1989302) | NUOVO | [V] | Aggregati |
| Carroll, Bizer, Hayes, Stickler. *Named Graphs, Provenance and Trust*. WWW 2005 | [10.1145/1060745.1060835](https://doi.org/10.1145/1060745.1060835) | NUOVO | [V] | Politiche di fiducia su RDF |
| Hartig. *Querying Trust in RDF Data with tSPARQL*. ESWC 2009 | [10.1007/978-3-642-02121-3_5](https://doi.org/10.1007/978-3-642-02121-3_5) | NUOVO | [V] | Fiducia propagata nelle query |
| Hartig. *Foundations of RDF* and SPARQL**. AMW 2017 | — | NUOVO | [K] | Metadati sugli archi |
| Zimmermann, Lopes, Polleres, Straccia. *A General Framework for … Annotated Semantic Web Data*. J. Web Semant. 11, 2012 | [10.1016/j.websem.2011.08.006](https://doi.org/10.1016/j.websem.2011.08.006) | NUOVO | [V] | RDF annotato (provenance, fiducia, tempo) |
| Bourgaux, Ozaki. *Querying Attributed DL-Lite Ontologies Using Provenance Semirings*. AAAI 2019 | [10.1609/aaai.v33i01.33012719](https://doi.org/10.1609/aaai.v33i01.33012719) | NUOVO | [V] | Semianelli nella KR |
| Serafini, Homola. *Contextualized Knowledge Repositories for the Semantic Web*. J. Web Semant. 12–13, 2012 | [10.1016/j.websem.2011.12.003](https://doi.org/10.1016/j.websem.2011.12.003) | NUOVO | [V] | KG contestuali |
| Brewka, Eiter, Fink. *Nonmonotonic Multi-Context Systems*. LNCS 6565, 2011 | [10.1007/978-3-642-20832-4_16](https://doi.org/10.1007/978-3-642-20832-4_16) | NUOVO | [V] | Contesti per fonte |
| Fernández, Umbrich, Polleres, Knuth. *Evaluating Query and Storage Strategies for RDF Archives*. Semantic Web 10(2), 2019 | [10.3233/SW-180309](https://doi.org/10.3233/sw-180309) | NUOVO | [V] | Versioni di KG come mondi |
| Yin, Han, Yu. *Truth Discovery with Multiple Conflicting Information Providers on the Web*. IEEE TKDE 20(6), 2008 | [10.1109/TKDE.2007.190745](https://doi.org/10.1109/tkde.2007.190745) | NUOVO | [V] | Truth discovery |
| Bleiholder, Naumann. *Data Fusion*. ACM CSUR 41(1), 2009 | [10.1145/1456650.1456651](https://doi.org/10.1145/1456650.1456651) | NUOVO | [V] | Fusione dei dati |
| Dong et al. *Knowledge-Based Trust*. PVLDB 8(9), 2015 | [10.14778/2777598.2777603](https://doi.org/10.14778/2777598.2777603) | NUOVO | [V] | Fiducia nelle fonti |
| Dong et al. *Knowledge Vault*. KDD 2014 | [10.1145/2623330.2623623](https://doi.org/10.1145/2623330.2623623) | NUOVO | [V] | Fusione probabilistica |

### Mondo aperto, mondo chiuso, mondo chiuso locale

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Etzioni, Golden, Weld. *Sound and Efficient Closed-World Reasoning for Planning*. Artif. Intell. 89, 1997 | [10.1016/S0004-3702(96)00026-4](https://doi.org/10.1016/s0004-3702(96)00026-4) | GIÀ CITATO (EtzioniGW97) | [V] | LCW |
| Etzioni, Golden, Weld. *Tractable Closed World Reasoning with Updates*. KR 1994 | [10.1016/B978-1-4832-1452-8.50113-5](https://doi.org/10.1016/b978-1-4832-1452-8.50113-5) | NUOVO | [V] | LCW con aggiornamenti |
| Reiter. *On Closed World Data Bases*. In *Logic and Data Bases*, Plenum, 1978 | [10.1007/978-1-4684-3384-5_3](https://doi.org/10.1007/978-1-4684-3384-5_3) | NUOVO | [V] | CWA |
| Motik, Rosati. *Reconciling Description Logics and Rules*. JACM 57(5), 2010 | [10.1145/1754399.1754403](https://doi.org/10.1145/1754399.1754403) | NUOVO | [V] | MKNF ibrido |
| Knorr, Alferes, Hitzler. *Local Closed World Reasoning with Description Logics under the Well-Founded Semantics*. Artif. Intell. 175(9–10), 2011 | [10.1016/j.artint.2011.01.007](https://doi.org/10.1016/j.artint.2011.01.007) | NUOVO | [V] | LCW nelle DL |
| Knorr, Alferes, Hitzler. *Towards Tractable Local Closed World Reasoning for the Semantic Web*. EPIA 2007 | [10.1007/978-3-540-77002-2_1](https://doi.org/10.1007/978-3-540-77002-2_1) | NUOVO | [V] | LCW |
| Galárraga et al. Assunzione di completezza parziale nel rule mining | — | NUOVO | [K] | Completezza dei KG, non verificato |

### Robustezza dell'analisi di rete con dati imperfetti

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Kossinets. *Effects of Missing Data in Social Networks*. Social Networks 28(3), 2006 | [10.1016/j.socnet.2005.07.002](https://doi.org/10.1016/j.socnet.2005.07.002) | NUOVO | [V] | Dati mancanti |
| Borgatti, Carley, Krackhardt. *On the Robustness of Centrality Measures under Conditions of Imperfect Data*. Social Networks 28(2), 2006 | [10.1016/j.socnet.2005.05.001](https://doi.org/10.1016/j.socnet.2005.05.001) | NUOVO | [V] | Robustezza delle centralità |
| Wang, Shi, McFarland, Leskovec. *Measurement Error in Network Data: A Re-classification*. Social Networks 34(4), 2012 | [10.1016/j.socnet.2012.01.003](https://doi.org/10.1016/j.socnet.2012.01.003) | NUOVO | [V] | Errore di misura |
| Smith, Moody. *Structural Effects of Network Sampling Coverage I*. Social Networks 35(4), 2013 | [10.1016/j.socnet.2013.09.003](https://doi.org/10.1016/j.socnet.2013.09.003) | NUOVO | [V] | Copertura del campione |
| Smith, Morgan, Moody. *Network Sampling Coverage III*. Social Networks 68, 2022 | [10.1016/j.socnet.2021.05.002](https://doi.org/10.1016/j.socnet.2021.05.002) | NUOVO | [V] | Imputazione |
| Krause, Huisman, Steglich, Snijders. *Missing Data in Cross-Sectional Networks*. Social Networks 62, 2020 | [10.1016/j.socnet.2020.02.004](https://doi.org/10.1016/j.socnet.2020.02.004) | NUOVO | [V] | Trattamento dei dati mancanti |

## Strumenti, mappatura, KG, Digital Humanities e dataset

`11-related.tex` non ha paragrafi su software di analisi di rete, mappatura dati→KG, Digital Humanities o provenienza dei benchmark. Gli strumenti si dividono in tre gruppi: librerie (NetworkX, igraph, graph-tool, SNAP, statnet), applicazioni SNA (UCINET, Pajek, visone, Gephi, Cytoscape, NodeXL) e motori temporali (Teneto, Raphtory). **Offrono algoritmi imperativi veloci e visualizzazione, ma nessuna specifica dichiarativa, nessun certificato, nessun why-not o controfattuale, nessun ragionamento tra scenari.** La configurazione JSON+JSONPath appartiene alla famiglia R2RML/RML, ma ha come target una proiezione property graph tipata e temporale materializzata in fatti ASP. L'OBDA (Ontop), al contrario, è virtuale. La letteratura di Digital Humanities insiste su critica delle fonti, incompletezza e incertezza. **È l'argomento più forte per la rilevanza del Cap. 7 (mondi) nel caso di studio storico.**

### Software di analisi di rete e visual analytics

| Lavoro | DOI/URL | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Bastian, Heymann, Jacomy. *Gephi*. ICWSM 2009, vol. 3(1), pp. 361–362 | [10.1609/icwsm.v3i1.13937](https://ojs.aaai.org/index.php/ICWSM/article/view/13937) | NUOVO | [V] | Strumento interattivo di riferimento |
| Hagberg, Schult, Swart. *Exploring Network Structure, Dynamics, and Function using NetworkX*. SciPy 2008 | 10.25080/TCWV9851 | NUOVO | [K] | Libreria Python; riferimento indipendente |
| Csárdi, Nepusz. *The igraph software package for complex network research*. InterJournal Complex Systems 1695, 2006 | [igraph.org](https://igraph.org) | NUOVO | [K] | Algoritmi dedicati |
| Peixoto. *The graph-tool python library*. figshare, 2014 | 10.6084/m9.figshare.1164194 | NUOVO | [K] | Libreria C++/Python |
| Leskovec, Sosič. *SNAP*. ACM TIST 8(1), 2016 | 10.1145/2898361 | NUOVO | [K] | Fonte anche di Bitcoin OTC |
| Shannon et al. *Cytoscape*. Genome Res. 13(11), 2003 | 10.1101/gr.1239303 | NUOVO | [K] | Piattaforma estendibile |
| Batagelj, Mrvar. *Pajek*. In *Graph Drawing Software*, Springer, 2004 | 10.1007/978-3-642-18638-7_4 | NUOVO | [K] | Core, reti bimodali |
| Brandes, Wagner. *visone*. In *Graph Drawing Software*, Springer, 2004 | 10.1007/978-3-642-18638-7_15 | NUOVO | [K] | Visualizzazione analitica |
| Borgatti, Everett, Freeman. *UCINET for Windows*. Analytic Technologies, 2002 | — | NUOVO | [K] | Clique, n-clan, k-plex, core: il più vicino come insieme di task |
| Smith et al. *Analyzing (social media) networks with NodeXL*. C&T 2009 (libro Morgan Kaufmann 2011/2020) | 10.1145/1556460.1556497 | NUOVO | [K] | Strumento per non programmatori |
| Handcock et al. *statnet*. J. Stat. Softw. 24(1), 2008 | 10.18637/jss.v024.i01 | NUOVO | [K] | Ecosistema R |
| Neo4j Graph Data Science (documentazione); Needham, Hodler. *Graph Algorithms*. O'Reilly, 2019 | [docs](https://neo4j.com/docs/graph-data-science/) | NUOVO | [K] | Analitica dentro il DBMS (vedi anche Hodler & Needham 2022 [V]) |
| Thompson, Brantefors, Fransson. *From static to temporal network theory* (Teneto). Netw. Neurosci. 1(2), 2017/2018 | [10.1162/NETN_a_00011](https://cognet.mit.edu/journal/10.1162/netn_a_00011) | NUOVO | [V/K] | Libreria temporale; anno da verificare |
| Steer et al. *Raphtory*. JOSS 9(95):5940, 2024 | 10.21105/joss.05940 | NUOVO | [K] | Motore temporale con finestre |
| Cazabet. tnetwork (software) | [GitHub](https://github.com/Yquetzal/tnetwork) | NUOVO (software) | [K] | Nessun paper citabile |
| von Landesberger et al. *Visual Analysis of Large Graphs*. CGF 30(6), 2011 | 10.1111/j.1467-8659.2011.01898.x | NUOVO | [V/K] | Survey |
| Beck, Burch, Diehl, Weiskopf. *A Taxonomy and Survey of Dynamic Graph Visualization*. CGF 36(1), 2017 | [10.1111/cgf.12791](https://onlinelibrary.wiley.com/doi/abs/10.1111/cgf.12791) | NUOVO | [V] | Visualizzazione di grafi dinamici |
| Nobre, Meyer, Streit, Lex. *The State of the Art in Visualizing Multivariate Networks*. CGF 38(3), 2019 | [10.1111/cgf.13728](https://onlinelibrary.wiley.com/doi/abs/10.1111/cgf.13728) | NUOVO | [V] | Reti tipate e con attributi; ordine degli autori da verificare |
| Bigelow, Nobre, Meyer, Lex. *Origraph: Interactive Network Wrangling*. IEEE VAST 2019 | [arXiv 1812.06337](https://arxiv.org/pdf/1812.06337) (DOI [K] 10.1109/VAST47406.2019.8986909) | NUOVO | [V/K] | Analogo VIS della mappatura JSON→grafo |
| Li, Appleby, Brumar, Chang, Suh. *Knowledge Graphs in Practice*. IEEE TVCG 30(1), 2024 | [arXiv 2304.01311](https://arxiv.org/pdf/2304.01311) (DOI [K] 10.1109/TVCG.2023.3326904) | NUOVO | [V/K] | Bisogni dei professionisti dei KG |
| Rossi et al. *Interactive Visual Graph Mining and Learning*. ACM TIST 9(5), 2018 | [10.1145/3200764](https://dl.acm.org/doi/abs/10.1145/3200764) | NUOVO | [V/K] | Analitica interattiva |
| Palladio (Stanford), nodegoat | [Palladio](https://hdlab.stanford.edu/palladio/), [nodegoat](https://nodegoat.net) | NUOVO (URL) | — | Strumenti DH senza paper canonici |
| Sistemi di visualizzazione di KG (Nararatwong 2020, Li 2023, Sun 2016, Khoo 2024, Wang 2024, He 2019, Lin 2020, KG4Vis 2021, Ghosh 2021, Ehrhart 2021, McCusker 2024, KGTK 2020, 10.1007/978-3-030-59833-4_5) | — | GIÀ CITATI† | [K] | Metadati in sample-ceur.bib |

### Mappatura di dati eterogenei verso KG

| Lavoro | DOI/URL | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Das, Sundara, Cyganiak. *R2RML*. W3C Recommendation, 2012 | [w3.org/TR/r2rml](https://www.w3.org/TR/r2rml/) | NUOVO | [K] | Mappatura standard (solo relazionale) |
| Dimou et al. *RML: A Generic Language for Integrated RDF Mappings of Heterogeneous Data*. LDOW 2014, CEUR Vol-1184 | [PDF](http://events.linkeddata.org/ldow2014/papers/ldow2014_paper_01.pdf) | NUOVO | [V] | JSONPath come formulazione di riferimento per JSON |
| Heyvaert, De Meester, Dimou, Verborgh. *Declarative Rules for Linked Data Generation at Your Fingertips!* (YARRRML). ESWC 2018 Satellite | 10.1007/978-3-319-98192-5_40 | NUOVO | [K] | Sintassi YAML, analoga alla config JSON |
| Iglesias-Molina et al. *The RML Ontology*. ISWC 2023 | 10.1007/978-3-031-47243-5_9 | NUOVO | [K] | Riprogettazione di RML |
| Van Assche et al. *Declarative RDF graph generation from heterogeneous (semi-)structured data: A systematic literature review*. J. Web Semant. 75, 2023 | 10.1016/j.websem.2022.100753 | NUOVO | [K] | Survey sui linguaggi di mappatura |
| Lefrançois, Zimmermann, Bakerally. *A SPARQL Extension for Generating RDF from Heterogeneous Formats* (SPARQL-Generate). ESWC 2017 | 10.1007/978-3-319-58068-5_3 | NUOVO | [K] | SPARQL-Generate |
| Sporny et al. *JSON-LD 1.1*. W3C Recommendation, 2020 | [w3.org/TR/json-ld11](https://www.w3.org/TR/json-ld11/) | NUOVO | [K] | JSON annotato con un contesto (contrasto) |
| Gössner, Normington, Bormann. *JSONPath: Query Expressions for JSON*. RFC 9535, 2024 | [10.17487/RFC9535](https://datatracker.ietf.org/doc/rfc9535/) | NUOVO | [V] | Standard delle espressioni di cammino |
| Pezoa, Reutter, Suárez, Ugarte, Vrgoč. *Foundations of JSON Schema*. WWW 2016 | [10.1145/2872427.2883029](https://archives.iw3c2.org/www2016/WWW2016-Proceedings/proceedings/p263.pdf) | NUOVO | [V] | Base formale della validazione delle config |
| Attouche et al. *Validation of Modern JSON Schema: Formalization and Complexity*. POPL 2024 | [arXiv 2307.10034](https://arxiv.org/pdf/2307.10034) (DOI [K] 10.1145/3632891) | NUOVO | [V/K] | Complessità di JSON Schema |
| Bourhis, Reutter, Suárez, Vrgoč. *JSON: Data model, Query languages and Schema specification*. PODS 2017 | 10.1145/3034786.3056120 | NUOVO | [K] | Fondamenti JSON |
| Wright, Andrews, Hutton, Dennis. *JSON Schema*, draft 2020-12 | [json-schema.org](https://json-schema.org/draft/2020-12) | NUOVO | [K] | Specifica |
| Poggi et al. *Linking Data to Ontologies*. J. Data Semant. X, 2008 | 10.1007/978-3-540-77688-8_5 | NUOVO | [K] | OBDA fondativo |
| Calvanese et al. *Ontop*. Semantic Web 8(3), 2017 | 10.3233/SW-160217 | NUOVO | [K] | OBDA virtuale (contrasto) |
| Xiao et al. *Ontology-Based Data Access: A Survey*. IJCAI 2018 | 10.24963/ijcai.2018/777 | NUOVO | [K] | Survey OBDA |

Il target property graph (PG-Schema, PG-Keys, GQL) è elencato nella sezione sulle query su grafi.

### KG: definizioni, survey e qualità

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Hogan et al. (18 autori). *Knowledge Graphs*. ACM CSUR 54(4), art. 71, 2021 | [10.1145/3447772](https://doi.org/10.1145/3447772) | GIÀ CITATO† (hogan2021knowledge) | [V] | Survey standard (copre anche KG temporali e SHACL) |
| Ehrlinger, Wöß. *Towards a Definition of Knowledge Graphs*. SEMANTiCS 2016, CEUR Vol-1695 | — | NUOVO | [K] | Definizione |
| Bonatti, Decker, Polleres, Presutti. *Knowledge Graphs: New Directions for KR on the Semantic Web* (Dagstuhl 18371). Dagstuhl Rep. 8(9), 2019 | 10.4230/DagRep.8.9.29 | NUOVO | [K] | KG come tema di KR: adatto a JLC |
| Zaveri et al. *Quality assessment for Linked Data: A Survey*. Semantic Web 7(1), 2016 | 10.3233/SW-150175 | NUOVO | [K] | Dimensioni di qualità |
| Paulheim. *Knowledge graph refinement*. Semantic Web 8(3), 2017 | 10.3233/SW-160218 | NUOVO | [K] | Raffinamento |
| Ji, Pan, Cambria, Marttinen, Yu. *A Survey on Knowledge Graphs*. IEEE TNNLS 33(2), 2022 | 10.1109/TNNLS.2021.3070843 | NUOVO | [K] | Survey |
| iglesias2023scaling; koho2022digital (KG in DH) | — | GIÀ CITATI† | [K] | Metadati in sample-ceur.bib |

### Digital Humanities, reti storiche, storia della psicologia

| Lavoro | DOI/URL | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Erickson. *Social Networks and History: A Review Essay*. Historical Methods 30(3), 1997 | 10.1080/01615449709601182 [K] | NUOVO | [V/K] | Reti e storia ([fonte](https://www.mdpi.com/2077-1444/14/12/1543)) |
| Wetherell. *Historical Social Network Analysis*. Int. Rev. Soc. Hist. 43 (Suppl.), 1998 | [10.1017/S0020859000115123](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/C432C5737BAFFD23AA668CFE6926E7F8/S0020859000115123a.pdf/historical-social-network-analysis.pdf) | NUOVO | [V] | Metodologia |
| Lemercier. *Formal network methods in history: why and how?*. Brepols, 2015 | [HAL](https://shs.hal.science/halshs-00521527v1/document) | NUOVO | [V/K] | Pagine [K] |
| Düring, Eumann. *Historische Netzwerkforschung*. Geschichte und Gesellschaft 39(3), 2013 | 10.13109/gege.2013.39.3.369 [K] | NUOVO | [V/K] | Metodologia ([fonte](https://www.researchgate.net/publication/297440085_Historical_Network_Research_A_New_Approach_in_the_Historical_Sciences)) |
| *Journal of Historical Network Research* (dal 2017) | [jhnr.net](https://jhnr.net) | NUOVO | [V] | Rivista del settore |
| Düring, Eumann, Stark, von Keyserlingk (a cura di). *Handbuch Historische Netzwerkforschung*. LIT, 2016 | — | NUOVO | [K] | Manuale |
| Ahnert, Ahnert, Coleman, Weingart. *The Network Turn*. Cambridge UP, 2020 | 10.1017/9781108866804 | NUOVO | [K] | Reti nelle humanities |
| Padgett, Ansell. *Robust Action and the Rise of the Medici, 1400–1434*. AJS 98(6), 1993 | 10.1086/230190 | NUOVO | [K] | SNA storica canonica con legami tipati |
| Warren et al. *Six Degrees of Francis Bacon*. DHQ 10(3), 2016 | — | NUOVO | [K] | Reti storiche ricostruite con incertezza |
| Graham, Milligan, Weingart. *Exploring Big Historical Data*. Imperial College Press, 2016 | 10.1142/p981 | NUOVO | [K] | Macroscopio dello storico |
| Windhager et al. *Visualization of Cultural Heritage Collection Data*. IEEE TVCG 25(6), 2019 | 10.1109/TVCG.2018.2830759 | NUOVO | [K] | Visualizzazione del patrimonio culturale |
| Hyvönen et al. *BiographySampo*. ESWC 2019, LNCS 11503 | [10.1007/978-3-030-21348-0_37](https://link.springer.com/chapter/10.1007/978-3-030-21348-0_37) | NUOVO | [V/K] | KG prosopografico: l'analogo più vicino al KG della psicologia |
| Hyvönen. *Digital humanities on the Semantic Web: Sampo model and portal series*. Semantic Web 14(4), 2023 | [10.3233/SW-223034](https://journals.sagepub.com/doi/10.3233/SW-223034) | NUOVO | [V/K] | Serie Sampo |
| Koho et al. *WarSampo knowledge graph*. Semantic Web 12(2), 2021 | 10.3233/SW-200392 | NUOVO | [K] | KG storico |
| Tamper et al. *Analyzing biography collections historiographically as Linked Data*. Semantic Web 14(2), 2023 | [Aalto SeCo](https://seco.cs.aalto.fi/projects/biografiasampo/en/) | NUOVO | [V/K] | DOI non verificato |
| Wijsen, Borsboom, Cabaço, Heiser. *An Academic Genealogy of Psychometric Society Presidents*. Psychometrika 84(2), 2019 | [10.1007/s11336-018-09651-4](https://link.springer.com/article/10.1007/s11336-018-09651-4) | NUOVO | [V/K] | Genealogie accademiche in psicologia |
| Green, Feinerer, Burman. *Beyond the schools of psychology 1*. J. Hist. Behav. Sci. 49(2), 2013 | 10.1002/jhbs.21592 | NUOVO | [K] | Analisi di rete delle "scuole" della prima psicologia: confrontabile con le scuole della Gestalt |
| David, Hayden. *Neurotree*. PLoS ONE 7(10), 2012 | 10.1371/journal.pone.0046608 | NUOVO | [K] | Genealogia accademica |
| Rete di coautorialità degli storici della psicologia iberoamericani (RIPeHP). Rev. Interam. Psicol., 2021 | [Redalyc](https://www.redalyc.org/journal/284/28474831006/html/) | NUOVO | [V/K] | Autori non estratti |

### SocioPatterns e dataset di benchmark

| Lavoro | DOI | Stato | Ver. | Rilevanza |
|---|---|---|---|---|
| Génois et al. *Data on face-to-face contacts in an office building…*. Netw. Sci. 3(3), 2015 | — | GIÀ CITATO (GenoisVFCSB15) | — | InVS13 |
| Génois, Barrat. *Can co-location be used as a proxy for face-to-face contacts?*. EPJ Data Sci. 7:11, 2018 | — | GIÀ CITATO (GenoisB18) | — | InVS15 |
| Zachary 1977; Davis et al. 1941; Read 1954; Cartwright–Harary 1956; Heider 1946; Kumar et al. 2016 | — | GIÀ CITATI | — | Dataset |
| Cattuto et al. *Dynamics of person-to-person interactions from distributed RFID sensor networks*. PLoS ONE 5(7), 2010 | [10.1371/journal.pone.0011596](https://doi.org/10.1371/journal.pone.0011596) | NUOVO | [V] | Metodologia SocioPatterns; risoluzione di 20 s |
| Isella et al. *What's in a crowd?*. J. Theor. Biol. 271(1), 2011 | [10.1016/j.jtbi.2010.11.033](https://doi.org/10.1016/j.jtbi.2010.11.033) | NUOVO | [V] | Reti faccia a faccia |
| Stehlé et al. *High-resolution measurements of face-to-face contact patterns in a primary school*. PLoS ONE 6(8), 2011 | [10.1371/journal.pone.0023176](https://doi.org/10.1371/journal.pone.0023176) | NUOVO | [V] | Dataset |
| Barrat et al. *Empirical temporal networks of face-to-face human interactions*. EPJ ST 222(6), 2013 | [10.1140/epjst/e2013-01927-7](https://doi.org/10.1140/epjst/e2013-01927-7) | NUOVO | [V] | Dataset |
| Barrat, Cattuto. *Temporal networks of face-to-face human interactions*. In *Temporal Networks*, Springer, 2013 | [10.1007/978-3-642-36461-7_10](https://doi.org/10.1007/978-3-642-36461-7_10) | NUOVO | [V] | Capitolo |
| Mastrandrea, Fournet, Barrat. *Contact patterns in a high school*. PLoS ONE 10(9), 2015 | [10.1371/journal.pone.0136497](https://doi.org/10.1371/journal.pone.0136497) | NUOVO | [V] | Dataset |
| Freeman. *Finding Social Groups: A Meta-Analysis of the Southern Women Data*. In *Dynamic Social Network Modeling and Analysis*, NAP, 2003 | [ResearchGate](https://www.researchgate.net/publication/246188409_Finding_Groups_A_Meta-Analysis_of_the_Southern_Women_Data) | NUOVO | [V/K] | 21 metodi sui dati di Davis ("risposte pubblicate"); pagine da verificare |
| Breiger. *The Duality of Persons and Groups*. Social Forces 53(2), 1974 | 10.2307/2576011 | NUOVO | [K] | Reti bimodali (Davis) |
| Leskovec, Krevl. *SNAP Datasets*, 2014 | [snap.stanford.edu/data](http://snap.stanford.edu/data) | NUOVO | [K] | Collezione di dataset |
| Kumar et al. *REV2: Fraudulent User Prediction in Rating Platforms*. WSDM 2018 | 10.1145/3159652.3159729 | NUOVO | [K] | Seconda citazione richiesta per Bitcoin OTC |

(Galimberti et al. 2018 e Ciaperoni et al. 2020, che analizzano dati SocioPatterns con core temporali, sono nella tabella sulle reti temporali. Girvan–Newman 2002 e Hage–Harary 1983 compaiono rispettivamente sotto network science e reti segnate.)

## Conclusione

La mappa cambia il modo di leggere il posizionamento del paper. Oggi la sezione 11 difende KliqueASP soprattutto contro i sistemi di visualizzazione di KG e contro gli algoritmi dedicati. Le note mostrano però che i veri vicini, per un revisore JLC, sono altrove. Sono le altre formulazioni esatte e dichiarative degli stessi problemi: CP e MaxSAT per clique e clustering, IP e MaxSAT per la modularità. Sono i sistemi esplicativi ASP generici, tra cui uno pubblicato proprio su JLC. Sono i modelli temporali a intervalli, sia DB sia logici. Ed è la teoria classica di vincoli deboli, risposte certe e provenance. Rispetto a ciascuno di questi gruppi la differenza di KliqueASP è netta. Il sistema mette in **un unico strato ASP** ricerca NP-hard, ricorsione, spiegazioni certificate e quantificazione su ottimi e mondi. Nessuno di questi vicini combina tutte queste capacità. Questo rende i punti di novità rivendicabili, a patto di formularli come assenze riscontrate e non come fatti dimostrati.

Il lavoro va fatto in un ordine preciso, per due motivi. Il primo è che alcune lacune sono rischi editoriali più che bibliografici: il `.bib` incompleto, l'affermazione Θ₂ᵖ senza fonte, la frase sui cammini temporali e l'uso di ASP-Core-2 come fonte sui benchmark sono tutti difetti che un revisore individua subito. Vanno sistemati prima di aggiungere nuove voci. Il secondo è che metà circa delle voci suggerite è [K] o ha metadati in conflitto. La verifica manuale su DBLP non è un dettaglio: è una condizione per inserirle.
