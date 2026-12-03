# Inteligjenca Artificiale: A\*, SAT, CSP dhe metaheuristika në JavaScript

Projekti zgjidh katër probleme, secili me një teknikë tjetër:

| Detyra | Problemi | Teknika | Rezultati kryesor |
|---|---|---|---|
| 1 | Blocked N-Queens | A\* me 6 heuristika | Vendos edhe tri instancat zyrtare 48×48 |
| 2 | 100 mysafirë në 10 tavolina | SAT (zgjidhës CDCL) | Zgjidhje e verifikuar në rreth 45 ms |
| 3 | Killer Sudoku | CSP | Zgjidhje unike, e verifikuar |
| 4 | Torso Decompositions (ESA) | Simulated Annealing dhe algoritëm gjenetik | Më mirë se baza lakmitare në të tri grafet zyrtare |

**Përmbajtja:** [Ekzekutimi](#ekzekutimi) · [Detyra 1](#detyra-1-blocked-n-queens-me-a) · [Detyra 2](#detyra-2-sat-për-uljen-e-100-mysafirëve) · [Detyra 3](#detyra-3-killer-sudoku-si-csp) · [Detyra 4](#detyra-4-torso-decompositions-me-metaheuristika) · [Krahasime teorike](#krahasime-teorike) · [Burimet](#burimet)

## Ekzekutimi

Nevojitet vetëm Node.js 18 ose më i ri. Projekti nuk ka varësi të jashtme, prandaj `npm install` nuk është i nevojshëm.

| Komanda | Çfarë bën | Koha |
|---|---|---|
| `npm run task1` | Shembulli 4×4 nga faqja referuese dhe një instancë pa zgjidhje | < 1 s |
| `npm run task1:benchmark` | Krahason të gjitha heuristikat | rreth 3–4 min |
| `npm run task2` | Pesë skenarë uljeje | rreth 1 s |
| `npm run task3` | Tri enigma dhe krahasimi i teknikave | rreth 15 s |
| `npm run task4` | Grafi i vogël, 3 ekzekutime | rreth 10 s |
| `npm run task4:benchmark` | Të tri grafet zyrtare, 5 ekzekutime | rreth 7 min |
| `npm test` | 19 teste automatike | rreth 2 s |

Për të dhëna të tjera jepet një argument:

```bash
node task1-blocked-nqueens/index.js task1-blocked-nqueens/data/asp-48-2.dat
node task2-sat-seating/index.js dense            # emër skenari ose skedar JSON
node task3-killer-sudoku/index.js enigma.json
node task4-torso-decomposition/index.js medium 2000 5   # grafi, vlerësimet, ekzekutimet
```

**Për rezultatet.** Çdo numër në tabelat më poshtë është matur me këtë kod (Apple M2, Node.js 24). Daljet e plota janë në dosjen `results/`. Numri i nyjeve dhe vlerat e objektivit riprodhohen saktësisht, sepse gjeneratori i rastit ka farë (seed) fikse. Kohët ndryshojnë sipas kompjuterit.

```text
shared/random.js              gjeneratori i rastit me farë
task1-blocked-nqueens/        board, heuristics, astar, benchmark, index
task2-sat-seating/            variables, constraints, sat-solver, sample-data, index
task3-killer-sudoku/          constraints, heuristics, csp, sample-puzzle, index
task4-torso-decomposition/    problem, evaluation, search-space, simulated-annealing, genetic-algorithm, index
tests/                        një skedar testesh për secilën detyrë
results/                      rezultatet e matura
```

---

## Detyra 1: Blocked N-Queens me A\*

### 1. Përshkrimi i problemit

Në një fushë N×N duhet të vendosen N mbretëresha. Disa fusha janë të bllokuara dhe nuk mund të mbajnë mbretëreshë. Dy mbretëresha nuk guxojnë të ndajnë rreshtin, kolonën ose diagonalen.

### 2. Formulimi matematik

Le të jetë $q_r$ kolona e mbretëreshës në rreshtin $r$, dhe $B$ bashkësia e fushave të bllokuara. Kërkohet:

$$(r, q_r) \notin B, \qquad q_r \neq q_s, \qquad |q_r - q_s| \neq |r - s| \quad \text{për çdo } r \neq s$$

Si problem kërkimi:

- **Gjendja:** një vendosje e pjesshme e $k$ mbretëreshave pa konflikte.
- **Veprimi:** vendosja e një mbretëreshe në rreshtin e radhës, me kosto 1.
- **Qëllimi:** $k = N$.

Nga kjo rrjedh kostoja e saktë e mbetur $h^*$, që është çelësi për të kuptuar heuristikat:

$$h^*(s) = \begin{cases} N - k & \text{nëse } s \text{ mund të plotësohet} \\ \infty & \text{nëse } s \text{ është rrugë pa krye} \end{cases}$$

Çdo zgjidhje kushton saktësisht $N$. Prandaj heuristikat nuk dallojnë në koston e zgjidhjes, por në **sa herët i zbulojnë rrugët pa krye**.

### 3. Algoritmi

A\* zgjeron gjithmonë gjendjen me $f(s) = g(s) + h(s)$ më të vogël, ku $g$ është kostoja deri tani dhe $h$ vlerësimi i kostos së mbetur.

```text
open ← {gjendja fillestare}
derisa open nuk është bosh:
    s ← gjendja me f më të vogël (në barazim: h më e vogël)
    nëse s ka N mbretëresha: kthe s
    zgjidh një rresht bosh r
    për çdo kolonë të lirë c në r:
        s' ← s + mbretëresha (r, c)
        nëse h(s') < ∞: shto s' në open
kthe "pa zgjidhje"
```

Secila vendosje arrihet nga një rrugë e vetme, prandaj hapësira e kërkimit është pemë dhe nuk duhet listë "closed".

### 4. Heuristikat

| Heuristika | Ideja | E pranueshme? |
|---|---|---|
| `h0` zero | $h = 0$. A\* bëhet kërkim me kosto uniforme (bazë krahasimi) | Po |
| `h1` queens left | $h = N - k$ | Po |
| `h2` dead lines | $N-k$, ose $\infty$ kur një rresht a kolonë bosh nuk ka asnjë fushë të lirë | Po |
| `h3` matching | Injoron diagonalet mes mbretëreshave të ardhshme. Mbetet një çiftim rreshta–kolona në graf bipartit. Pa çiftim të plotë: $\infty$ | Po |
| `h4` congestion | $\sum_r \left(1 + \frac{1}{\lvert D_r \rvert}\right)$, ku $D_r$ janë fushat e lira të rreshtit $r$ | **Jo** |
| `h5` SAT propagation | Heuristika e propozuar, e bazuar në Detyrën 2 | Po |
| `h6` max(h3, h5) | Maksimumi i dy heuristikave të pranueshme | Po |

#### Heuristika e pranueshme e bazuar në "rezultatet e Detyrës 2"

Kërkesa është e paqartë dhe mund të lexohet në dy mënyra. Zgjidhja i mbulon të dyja:

1. **"Detyra 2" është problemi SAT.** `h5` e shkruan fushën si formulë SAT me të njëjtat kodime si në Detyrën 2 (`exactlyOne`, `atMostOne`). Mbretëreshat e vendosura merren si supozime dhe ekzekutohet *unit propagation* i zgjidhësit të Detyrës 2. Nëse del kontradiktë, $h = \infty$; përndryshe $h = N-k$.
2. **"Detyra 2" është pika e dytë e kësaj detyre**, pra tri heuristikat. `h6` merr maksimumin e `h3`, më të fortës prej heuristikave të thjeshta të pranueshme, dhe `h5`.

Lidhja është matematike, jo vetëm teknike: gjendja $s$ mund të plotësohet **atëherë dhe vetëm atëherë** kur formula $F \wedge \bigwedge_{r} x_{r,q_r}$ është e kënaqshme.

**Pse nuk e mbivlerëson kurrë koston?** Një heuristikë është e pranueshme kur $h(s) \le h^*(s)$ për çdo gjendje. Ka dy raste:

- *Propagation gjen kontradiktë.* Ai përdor vetëm rrjedhime logjike, prandaj formula vërtet nuk ka zgjidhje. Atëherë $h^*(s) = \infty$ dhe $h(s) = \infty \le h^*(s)$.
- *Nuk gjen kontradiktë.* Atëherë $h(s) = N-k$, dhe $h^*(s)$ është ose $N-k$ ose $\infty$. Në të dy rastet $h(s) \le h^*(s)$.

Maksimumi i dy funksioneve që nuk e kalojnë $h^*$ gjithashtu nuk e kalon atë, prandaj edhe `h6` është e pranueshme. Testi `heuristics marked admissible never overestimate` e kontrollon këtë kundrejt kostos së saktë, në çdo gjendje të arritshme të 10 fushave 6×6.

### 5. Funksionet kryesore

| Funksioni | Roli |
|---|---|
| `aStar` ([astar.js](task1-blocked-nqueens/astar.js)) | Kërkimi. Kthen `SOLVED`, `UNSOLVABLE` (e vërtetuar) ose `LIMIT` (e pavendosur) |
| `placeQueen` ([board.js](task1-blocked-nqueens/board.js)) | Krijon gjendjen e re dhe heq fushat e sulmuara |
| `isValidSolution` | Verifikon zgjidhjen drejtpërdrejt nga rregullat |
| `createSatHeuristic` ([heuristics.js](task1-blocked-nqueens/heuristics.js)) | Ndërton `h5` |

### 6. Strukturat e të dhënave

- `queens[r]`: kolona e mbretëreshës në rreshtin `r`, ose -1.
- `available[r]`: kolonat ende të lira të rreshtit `r`.
- `PriorityQueue`: heap binar i renditur sipas `f`, pastaj sipas `h`.

### 7–8. Shembull hyrjeje dhe daljeje

Hyrja ka formatin e ASP Competition, me indekse nga 1:

```text
num(1). num(2). num(3). num(4).
block(1,1). block(2,2). block(4,3).
```

Dalja (`#` është fushë e bllokuar). Është e njëjta zgjidhje si në faqen referuese:

```text
# . Q .
Q # . .
. . . Q
. Q # .
queen(1,3). queen(2,1). queen(3,4). queen(4,2).
Cost: 4. Valid: true
```

### 9. Vlerësimi i performancës

Tabela tregon **nyjet e zgjeruara / kohën në ms** (mediana e 5 matjeve). Tabelat e plota, me nyjet e gjeneruara, koston dhe madhësinë maksimale të listës open (treguesi i memories), janë në [results/task1-benchmark.txt](results/task1-benchmark.txt).

| Heuristika | 12×12, 30% | 12×12, 50% (pa zgjidhje) | 16×16, 60% | 20×20, 60% |
|---|---|---|---|---|
| `h0` | 21 477 / 12.9 | 621 / 0.2 | 25 970 / 11.8 | kufiri (300 000 nyje) |
| `h1` | 264 / 0.07 | 621 / 0.1 | 2 754 / 1.1 | kufiri (300 000 nyje) |
| `h2` | 70 / 0.2 | 31 / 0.1 | 619 / 1.2 | 47 559 / 112 |
| `h3` | 50 / 0.3 | 14 / 0.1 | 467 / 1.5 | 26 401 / 134 |
| `h4` | 364 / 0.6 | 137 / 0.1 | 1 901 / 2.3 | 1 710 / 4 |
| `h5` | **16** / 0.5 | **4** / 0.3 | **83** / 2.2 | 2 463 / 80 |
| `h6` | **16** / 0.6 | **4** / 0.3 | **83** / 2.9 | 2 459 / 132 |

Tri instancat zyrtare 48×48, ku vetëm rreth 15% e fushave janë të lira (kufiri 60 s, rreshti me më pak fusha të lira zgjidhet i pari):

| Instanca | `h3` matching | `h5` SAT propagation |
|---|---|---|
| asp-48-1 | pa përgjigje | **pa zgjidhje**, 31.9 s |
| asp-48-2 | zgjidhur, 19.7 s | **zgjidhur**, 9.7 s |
| asp-48-3 | pa përgjigje | **pa zgjidhje**, 18.3 s |

Përfundimet:

- `h5` zgjeron shumë më pak nyje, por çdo nyje kushton më shumë. Në fusha të vogla `h1` është më e shpejtë në kohë; në instancat e vështira fiton `h5`.
- `h6` nuk sjell pothuajse asgjë mbi `h5`: informacioni i `h3` është gati plotësisht i përfshirë në `h5`.
- `h4` nuk është e pranueshme. Këtu kjo nuk e prish optimalitetin, sepse çdo zgjidhje kushton $N$. Ishte më e shpejta në 20×20, por mban shumë më tepër gjendje në memorie (5 095 kundrejt 28 të `h5`).

### 10. Kufizimet dhe përmirësimet

- Rasti më i keq mbetet eksponencial.
- Memoria vlerësohet me numrin e gjendjeve në listën open, jo në bajt.
- Përmirësim i mundshëm: `h5` të mos e nisë propagation nga fillimi për çdo gjendje, por ta vazhdojë nga gjendja prind.

---

## Detyra 2: SAT për uljen e 100 mysafirëve

### 1. Përshkrimi i problemit

100 mysafirë (M1–M100) ulen në 10 tavolina me nga 10 karrige. Disa çifte nuk guxojnë të ulen bashkë, disa grupe duhet të ulen bashkë, dhe dallimi mes meshkujve e femrave në çdo tavolinë është më së shumti 3. Shkronja M në "M1" do të thotë mysafir; gjinia ruhet veçmas.

### 2. Formulimi matematik

Variabla $x_{i,t}$ është e vërtetë atëherë dhe vetëm atëherë kur mysafiri $i$ ulet në tavolinën $t$. Formula është konjuksioni i këtyre kufizimeve:

| Kufizimi | Formula |
|---|---|
| Së paku një tavolinë | $\bigvee_t x_{i,t}$ për çdo $i$ |
| Së shumti një tavolinë | $\neg x_{i,t} \vee \neg x_{i,u}$ për çdo $t < u$ |
| 10 mysafirë për tavolinë | $\sum_i x_{i,t} = 10$ |
| Baraspesha gjinore | $4 \le \sum_{i \in \text{meshkuj}} x_{i,t} \le 6$ |
| $a, b$ nuk ulen bashkë | $\neg x_{a,t} \vee \neg x_{b,t}$ për çdo $t$ |
| $a, b$ ulen bashkë | $(\neg x_{a,t} \vee x_{b,t}) \wedge (\neg x_{b,t} \vee x_{a,t})$ për çdo $t$ |

**Baraspesha gjinore.** Me $m$ meshkuj dhe $f = 10 - m$ femra:

$$|m - f| \le 3 \iff |2m - 10| \le 3 \iff 3.5 \le m \le 6.5 \iff m \in \{4, 5, 6\}$$

Mjafton të kufizohen meshkujt: meqë tavolina ka saktësisht 10 veta, femrat dalin vetvetiu mes 4 dhe 6.

**Shumat si klauzola.** SAT nuk njeh numra, prandaj përdoret *sequential counter*. Variabla ndihmëse $s_{i,k}$ do të thotë "së paku $k$ nga $i$ literalet e para janë të vërteta":

$$s_{i,k} \iff s_{i-1,k} \vee (x_i \wedge s_{i-1,k-1})$$

Në fund kërkohet $s_{n,\min}$ dhe $\neg s_{n,\max+1}$. Kështu shmanget numërimi i të gjitha nënbashkësive të mysafirëve, i cili do të jepte një numër astronomik klauzolash.

### 3. Algoritmi

Zgjidhësi është **CDCL**, zgjerimi modern i DPLL. U shkrua nga fillimi, pa librari, që çdo hap të mund të shpjegohet.

```text
përsërit:
    unit propagation: nëse në një klauzolë mbetet një literal, ai duhet të jetë i vërtetë
    nëse ka konflikt:
        nëse nuk ka asnjë vendim: kthe UNSAT
        analizo konfliktin, mëso një klauzolë të re, kthehu te niveli që e shkaktoi
    përndryshe, nëse të gjitha variablat kanë vlerë: kthe SAT
    përndryshe: zgjidh një variabël dhe provo një vlerë
```

DPLL i thjeshtë kthehet vetëm një hap prapa dhe mund ta përsërisë të njëjtin gabim. Klauzola e mësuar e ndalon këtë.

### 4–5. Implementimi dhe funksionet kryesore

| Funksioni | Roli |
|---|---|
| `buildSeatingFormula` ([constraints.js](task2-sat-seating/constraints.js)) | Ndërton krejt formulën |
| `cardinalityBetween` | Kodimi i shumave me sequential counter |
| `propagate`, `analyze`, `solve` ([sat-solver.js](task2-sat-seating/sat-solver.js)) | Pjesët e CDCL |
| `verifySeating` | Verifikon uljen drejtpërdrejt nga kërkesat, pa e përdorur formulën |

Dy vendime të rëndësishme:

- **Thyerja e simetrisë.** Tavolinat janë të këmbyeshme. Mysafirët që janë të gjithë të papajtueshëm mes vete fiksohen në T1, T2, … pa humbur asnjë zgjidhje.
- **Kontrolli i numrit të meshkujve.** Argumentet e numërimit janë eksponencialisht të vështira për zgjidhës të tillë, prandaj numri i përgjithshëm (40–60) kontrollohet me aritmetikë para SAT-it.

### 6. Strukturat e të dhënave

- Klauzola është varg numrash: `[5, -8]` do të thotë $v_5 \vee \neg v_8$.
- *Watched literals*: çdo klauzolë vëzhgon vetëm dy literale, prandaj propagation nuk i lexon të gjitha klauzolat.
- `ActivityHeap`: zgjedh i pari variablat që janë shfaqur në konfliktet e fundit.

### 7–8. Shembull hyrjeje dhe daljeje

```js
{
  tableCount: 10, seatsPerTable: 10, maxGenderDifference: 3,
  guests: [{ id: 'M1', gender: 'M' }, /* ... gjithsej 100 */],
  apart: [['M1', 'M2'], ['M4', 'M60']],
  together: [['M1', 'M54'], ['M16', 'M62', 'M63']],
}
```

```text
Result: SAT (44 ms)
variables: 15711, clauses: 63964, decisions: 953, conflicts: 215, ...
T1   M=6 F=4 | M1, M8, M13, M14, M22, M32, M54, M61, M77, M78
T2   M=6 F=4 | M2, M10, M12, M20, M29, M34, M55, M69, M71, M74
...
OK   every guest sits at exactly one table
OK   every table has exactly 10 guests
OK   gender difference is at most 3
OK   incompatible guests are separated
OK   groups sit together
```

### 9. Vlerësimi i performancës

| Skenari | Përshkrimi | Rezultati | Konflikte | Koha |
|---|---|---|---|---|
| `standard` | 20 çifte të ndara, 8 grupe | SAT | 215 | 44 ms |
| `dense` | 600 çifte të ndara, 8 grupe | SAT | 173 | 41 ms |
| `contradiction` | M1=M2 dhe M2=M3, por M1≠M3 | UNSAT | 0 | 20 ms |
| `pigeonhole` | 11 mysafirë të papajtueshëm mes vete | UNSAT | 0 | 10 ms |
| `tooManyMales` | 65 meshkuj (lejohen deri në 60) | UNSAT, me aritmetikë | – | < 1 ms |

Testet e krahasojnë zgjidhësin me provimin e të gjitha vlerave në 500 formula 3-SAT të rastit.

### 10. Kufizimet dhe përmirësimet

- Zgjidhësi nuk i fshin klauzolat e mësuara, prandaj ngadalësohet në instanca shumë të vështira.
- Pas 500 000 konflikteve kthen `UNKNOWN`, që nuk do të thotë "pa zgjidhje".
- Instancat pa zgjidhje që kërkojnë numërim më të ndërlikuar mund të mbeten të pavendosura.

---

## Detyra 3: Killer Sudoku si CSP

### 1. Përshkrimi i problemit

Vlejnë rregullat e Sudoku-së klasike. Përveç kësaj, fusha ndahet në *kafaze* (cages): shuma e shifrave të kafazit duhet të jetë sa numri i dhënë, dhe shifrat nuk përsëriten brenda kafazit.

### 2. Formulimi matematik

- **Variablat:** $X_{r,c}$ për $r, c \in \{1..9\}$, gjithsej 81.
- **Domenet:** $D_{r,c} = \{1, \dots, 9\}$.
- **Kufizimet:** AllDifferent për 9 rreshta, 9 kolona dhe 9 katrorë 3×3; dhe për çdo kafaz $K$ me shumë $S_K$:

$$\sum_{(r,c) \in K} X_{r,c} = S_K \quad \wedge \quad \text{AllDifferent}(K)$$

### 3. Algoritmi dhe teknikat

```text
search(gjendja):
    nëse të gjitha qelizat kanë vlerë: kthe zgjidhjen
    qeliza ← ajo me më pak vlera të mundshme (MRV)
    për çdo vlerë të qelizës:
        cakto vlerën dhe zvogëlo domenet e tjera
        nëse asnjë domen nuk u zbraz: search(gjendja e re)
```

| Teknika | Çfarë bën | Pse ndihmon |
|---|---|---|
| Backtracking | Cakton një vlerë dhe kthehet prapa kur ka shkelje | Garanton gjetjen e zgjidhjes, nëse ekziston |
| MRV | Zgjedh qelizën me më pak vlera | Gabimet zbulohen herët, kur pema është ende e vogël |
| Degree | Në barazim, zgjedh qelizën që kufizon më shumë të tjera | Zvogëlon më shumë domene përnjëherë |
| Forward checking | Pas caktimit, heq vlerat e pamundura te fqinjët | Rruga pa krye shihet para se të arrihet |
| Constraint propagation | E përsërit heqjen derisa asgjë nuk ndryshon (si AC-3) | Një zbulim shkakton zbulime të tjera |
| LCV | Provon e para vlerën që i kufizon më pak fqinjët | Zgjidhja mund të gjendet më herët |

Për kafazet, programi llogarit kombinimet e mundshme. P.sh. shuma 3 në dy qeliza lejon vetëm {1, 2}, prandaj 3–9 hiqen menjëherë nga të dyja.

### 4–5. Implementimi dhe funksionet kryesore

| Funksioni | Roli |
|---|---|
| `solveKillerSudoku` ([csp.js](task3-killer-sudoku/csp.js)) | Kërkimi; çdo teknikë mund të ndizet a fiket |
| `forwardCheck`, `propagate` | Dy nivelet e zvogëlimit të domeneve |
| `allowedCageDigits` ([constraints.js](task3-killer-sudoku/constraints.js)) | Shifrat e mundshme të një kafazi |
| `selectByMrv`, `orderByLcv` ([heuristics.js](task3-killer-sudoku/heuristics.js)) | MRV me Degree, dhe LCV |
| `verifySolution` | Verifikon rrjetën e plotësuar drejtpërdrejt nga rregullat |

### 6. Strukturat e të dhënave

Domeni ruhet si maskë 9-bitëshe: biti $d-1$ tregon nëse shifra $d$ është ende e mundshme. Kështu heqja e një vlere është një operacion i vetëm AND.

### 7–8. Shembull hyrjeje dhe daljeje

```js
{
  grid: [[0, 0, 0, 0, 0, 0, 0, 0, 0], /* ... 9 rreshta; 0 = bosh */],
  cages: [
    { sum: 3, cells: [[0, 0], [0, 1]] },          // [rreshti, kolona], nga 0
    { sum: 15, cells: [[0, 2], [0, 3], [0, 4]] }, // ...
  ],
}
```

```text
2 1 5 | 6 4 7 | 3 9 8
3 6 8 | 9 5 2 | 1 7 4
7 9 4 | 3 8 1 | 6 5 2
------+-------+------
5 8 6 | 2 7 4 | 9 3 1
1 4 2 | 5 9 3 | 8 6 7
9 7 3 | 8 1 6 | 4 2 5
------+-------+------
8 2 1 | 7 3 9 | 5 4 6
6 5 9 | 4 2 8 | 7 1 3
4 3 7 | 1 6 5 | 2 8 9
Unique solution: yes
```

### 9. Vlerësimi i performancës

Enigma `classic` është një shembull i njohur. Enigma `hard` u gjenerua për këtë projekt. Zgjidhësi vërteton se të dyja kanë zgjidhje unike.

| Teknika | `classic`: nyje | `hard`: nyje | `hard`: koha |
|---|---|---|---|
| Vetëm backtracking | 51 756 | 3 262 163 | rreth 12 s |
| Forward checking | 3 190 | 217 785 | rreth 160 ms |
| Forward checking + MRV | 518 | 63 723 | **rreth 70 ms** |
| Propagation | 106 | 33 657 | rreth 165 ms |
| Propagation + MRV | 114 | 16 313 | rreth 100 ms |
| Propagation + MRV + LCV | **84** | **12 260** | rreth 80 ms |

Propagation jep më së paku nyje, por puna për nyje është më e madhe. Prandaj forward checking me MRV del pak më i shpejtë në kohë te `hard`.

Enigma e tretë, `unsolvable`, raportohet saktë si pa zgjidhje.

### 10. Kufizimet dhe përmirësimet

- Faqja sudoku.com jep rregullat, por jo enigma në format të lexueshëm nga programi, prandaj enigmat janë futur me kafaze të gatshme.
- "Rregulla e 45-ës" nuk është programuar si kufizim i veçantë. Do të ishte përmirësimi i parë: shuma e çdo rreshti, kolone e katrori është 45.

---

## Detyra 4: Torso Decompositions me metaheuristika

### 1. Përshkrimi i problemit

Është sfida zyrtare e ESA-s, SpOC 3 (GECCO 2024). Jepet një graf dhe duhet gjetur një **renditje e kulmeve** dhe një **prag** $t$. Kulmet eliminohen një nga një sipas renditjes. Kur eliminohet një kulm, fqinjët e tij të mbetur lidhen të gjithë mes vete. $n-t$ kulmet e fundit quhen **torso**.

Duhet një torso sa më i madh, por me gjerësi sa më të vogël. Këto dy qëllime janë në konflikt.

Këtu zgjidhet problemi origjinal, pa thjeshtim: të tri grafet zyrtare, vektori zyrtar i vendimit dhe mënyra zyrtare e vlerësimit.

### 2. Formulimi matematik

Vektori i vendimit është $x = [p_1, \dots, p_n, t]$, ku $p$ është permutacion i kulmeve dhe $t \in \{0, \dots, n-1\}$. Nëse $d_i$ është numri i fqinjëve të mbetur të $p_i$ në çastin e eliminimit, minimizohen njëkohësisht:

$$\text{width}(x) = \max_{i > t} d_i \qquad \text{dhe} \qquad t$$

**Kufizimet:** $p$ nuk ka përsëritje, dhe një dorëzim ka më së shumti 20 vektorë. Nëse ndonjë $d_i > 500$, gjerësia llogaritet 501.

**Cilësia** matet me *hypervolume*: sipërfaqja që mbulojnë pikat (gjerësia, pragu) deri te pika referuese $(n, n)$. Më e madhe do të thotë më mirë. ESA e shfaq të njëjtën vlerë me shenjë negative.

### 3. Algoritmet

**Përfaqësimi.** Ndryshimi i drejtpërdrejtë i permutacionit nuk funksionoi mirë: në provat paraprake, lëvizja e një kulmi pothuajse kurrë nuk e ndryshonte gjerësinë maksimale. Prandaj kandidati është një vektor me një numër (*bias*) për çdo kulm. Një dekodues lakmitar eliminon gjithmonë kulmin me

$$\text{fqinjët e mbetur} + \text{bias}$$

më të vogël. Çdo vektor jep permutacion të vlefshëm, prandaj nuk duhet riparim. Nëse kalohet kufiri 500, kandidati merr dënimin zyrtar dhe natyrshëm humbet.

**Fqinjësia.** Zgjidhet një zonë e lidhur e grafit dhe bias-i i saj rritet ose zvogëlohet. Kështu e gjithë zona eliminohet më vonë ose më herët.

| | Simulated Annealing | Algoritmi gjenetik |
|---|---|---|
| Kandidati i ri | Fqinj i kandidatit aktual | Kryqëzim i dy prindërve (kopjohet një zonë), pastaj mutacion |
| Eksplorimi | Një rrugë; në fillim pranon edhe përkeqësime | Popullsi prej 20 kandidatësh |
| Pranimi | Gjithmonë kur është më i mirë; përndryshe me probabilitet $e^{-\Delta/T}$ | Zëvendëson më të dobëtin, nëse është më i mirë |
| Ruajtja e më të mirit | Variabla `best` | Më i miri nuk hiqet kurrë |
| Ndalimi | Pas numrit të caktuar të vlerësimeve | Pas numrit të caktuar të vlerësimeve |

```text
Simulated Annealing                      Algoritmi gjenetik
s ← min-degree                           P ← 20 kandidatë
përsërit:                                përsërit:
    s' ← fqinj(s)                            a, b ← turnir(P), turnir(P)
    Δ ← f(s) − f(s')                         c ← mutacion(kryqëzim(a, b))
    nëse Δ ≤ 0 ose rand < exp(−Δ/T):         nëse c është më i mirë se më i dobëti:
        s ← s'                                   zëvendëso më të dobëtin me c
    ul temperaturën T
```

### 4–5. Implementimi dhe funksionet kryesore

| Funksioni | Roli |
|---|---|
| `decode` ([search-space.js](task4-torso-decomposition/search-space.js)) | Kthen vektorin bias në permutacion |
| `neighbour`, `crossover` | Krijimi i kandidatëve të rinj |
| `paretoStaircase` ([evaluation.js](task4-torso-decomposition/evaluation.js)) | Nga një permutacion nxjerr të gjitha kompromiset (gjerësi, prag) |
| `hypervolume` | Funksioni objektiv |
| `selectBestPoints` | Zgjedh 20 pikat më të mira me programim dinamik |
| `buildSubmission` | Rivlerëson çdo vektor me rregullat zyrtare, pavarësisht nga kërkimi |

### 6. Strukturat e të dhënave

Grafi ruhet si matricë bitesh (32 kulme për numër). Lidhja e të gjithë fqinjëve mes vete bëhet me operacione OR, prandaj një vlerësim i grafit të vogël zgjat rreth 1.5 ms.

### 7–8. Shembull hyrjeje dhe daljeje

Hyrja është listë brinjësh. Për shembullin e faqes zyrtare:

```text
0 1
0 2
1 6
2 8
3 8
3 9
4 5
4 6
4 7
```

Vektori `[0,1,2,4,5,3,6,8,9,7, 6]` ka torso me madhësi 4 dhe gjerësi 2. Kodi jep të njëjtin rezultat si faqja zyrtare, dhe kjo kontrollohet me test.

Dalja ruhet në `results/torso-small-graph.json`, `torso-medium-graph.json` dhe `torso-large-graph.json`, me strukturën që përshkruan ESA. Zgjidhjet **nuk** janë dorëzuar në platformë. Çdo ekzekutim i `task4` e mbishkruan skedarin e grafit përkatës.

### 9. Vlerësimi i performancës

Pesë ekzekutime për algoritëm, me të njëjtin numër vlerësimesh. Të gjitha zgjidhjet ishin të vlefshme. Baza është renditja lakmitare min-degree.

| Grafi | Algoritmi | Më i miri | Mesatarja | Iteracione | Koha për ekzekutim |
|---|---|---|---|---|---|
| small (n=1357) | Baza | 1 814 518 | 1 814 518 | 1 | 0.01 s |
| | Simulated Annealing | **1 825 458** | 1 822 724 | 5 000 | 8.0 s |
| | Algoritmi gjenetik | 1 823 667 | **1 823 218** | 5 000 | 7.8 s |
| medium (n=1399) | Baza | 1 604 120 | 1 604 120 | 1 | 0.01 s |
| | Simulated Annealing | 1 629 185 | 1 619 739 | 2 000 | 15.5 s |
| | Algoritmi gjenetik | **1 635 894** | **1 624 036** | 2 000 | 15.0 s |
| large (n=2426) | Baza | 4 793 652 | 4 793 652 | 1 | 0.05 s |
| | Simulated Annealing | 4 824 608 | 4 810 961 | 400 | 15.3 s |
| | Algoritmi gjenetik | **4 863 993** | **4 830 248** | 400 | 14.9 s |

**Cili është më i mirë?** Algoritmi gjenetik ka mesataren më të mirë në të tri grafet. Simulated Annealing gjeti zgjidhjen më të mirë të vetme në grafin e vogël. Një shpjegim i mundshëm është se popullsia ruan disa renditje të mira njëkohësisht dhe kryqëzimi i bashkon zonat e tyre, kurse Simulated Annealing ndjek një rrugë të vetme. Me vetëm pesë ekzekutime, dallimet e vogla duhen lexuar me kujdes.

**Krahasimi me garën.** Rezultatet më të mira publike (3 dhjetor 2026) janë 1 829 919, 1 745 122 dhe 5 493 062. Zgjidhjet tona mbyllin përkatësisht rreth 71%, 23% dhe 10% të distancës mes bazës dhe liderit. Në grafin e vogël jemi afër; në dy të tjerat mbetet hapësirë e madhe.

### 10. Kufizimet dhe përmirësimet

- Grafi i madh kërkon rreth 40 ms për vlerësim, prandaj 400 iteracione janë pak.
- I gjithë dorëzimi vjen nga një permutacion i vetëm. Permutacione të ndryshme për gjerësi të ndryshme mund të jepnin rezultat më të mirë.
- Përmirësim tjetër: rillogaritja vetëm e pjesës së renditjes që ndryshon.

---

## Krahasime teorike

### A\* dhe kërkimi i painformuar

Kërkimi i painformuar (BFS, DFS, kosto uniforme) njeh vetëm koston deri tani, $g$. A\* shton një vlerësim të kostos së mbetur, $h$, dhe përqendrohet te gjendjet premtuese. Në Detyrën 1, fusha 12×12 me 30% bllokime kërkon 21 477 nyje me kosto uniforme dhe vetëm 16 me `h5`.

### SAT dhe CSP

| | SAT | CSP |
|---|---|---|
| Variablat | Vetëm e vërtetë / e gabuar | Domene të çfarëdoshme, p.sh. 1–9 |
| Kufizimet | Vetëm klauzola | Çdo relacion, p.sh. shuma ose AllDifferent |
| Përparësia | Zgjidhës i përgjithshëm që mëson nga konfliktet | Modelim i natyrshëm dhe propagation i specializuar |
| Në projekt | Shumat u kthyen në 63 964 klauzola (Detyra 2) | Shuma e kafazit përdoret drejtpërdrejt (Detyra 3) |

Çdo CSP me domene të fundme mund të shkruhet si SAT.

### Constraint propagation dhe backtracking

Backtracking **provon**: cakton një vlerë dhe kthehet prapa kur gabon. Propagation **nxjerr përfundime**: heq vlerat e pamundura pa provuar asgjë. Vetëm backtracking është i plotë, por i ngadaltë; vetëm propagation është i shpejtë, por zakonisht nuk mjafton. Bashkë, te enigma `hard`, e ulin kërkimin nga 3 262 163 në 12 260 nyje.

### Local search dhe metaheuristikat

Local search lëviz nga një zgjidhje te një fqinj më i mirë dhe ngec në optimumin e parë lokal (p.sh. hill climbing). Metaheuristikat janë strategji më të përgjithshme që e shmangin ngecjen: Simulated Annealing pranon ndonjëherë përkeqësime, kurse algoritmi gjenetik mban një popullsi. Asnjëra nuk garanton optimumin, ndryshe nga A\* me heuristikë të pranueshme.

### Heuristika të pranueshme dhe jo të pranueshme

Heuristika e pranueshme nuk e mbivlerëson kurrë koston ($h \le h^*$), prandaj A\* me të gjen zgjidhjen optimale. Heuristika jo e pranueshme e humb këtë garanci, por mund të jetë më e shpejtë. Shembull: `h4` në fushën 20×20 zgjidhi problemin në 4 ms, kundrejt 80 ms të `h5`.

## Burimet

- Blocked N-Queens: [ASP Competition](https://dtai.cs.kuleuven.be/events/ASP-competition/Benchmarks/BlockedQueens.shtml). Skedarët `asp-48-*.dat` janë instanca zyrtare nga arkivi i garës.
- Killer Sudoku: [sudoku.com/killer](https://sudoku.com/killer)
- Torso Decompositions: [faqja e ESA-s](https://optimise.esa.int/challenge/spoc-3-torso-decompositions/About) dhe [depoja zyrtare SpOC3](https://github.com/esa/SpOC3), prej nga janë marrë grafet.
