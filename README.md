# CSARCH2 Simulation Project: Cache Memory Simulator (Machine 7)
**Configuration:** 4-Way Block Set Associative (BSA) — LRU vs. MRU

## Project Links
* **Live Web Application:** (https://avilaski.github.io/CSARCH2_Proj2/)

---

## Specifications & Parameters
* **Cache Mapping:** 4-Way Block Set Associative (`Number of Sets = Number of Cache Blocks / 4`)
* **Main Memory Size:** 1,024 blocks (Fixed, indexed `0` to `1023`)
* **Number of Cache Blocks (`n`):** Parameterized (Power of 2, minimum `4` blocks; benchmarked at `16` blocks / `4` sets)
* **Block Size:** Parameterized (Power of 2, minimum `2` words; benchmarked at `16` words)
* **Set & Tag Mapping Formula:**
  * `Set Index = Block Number mod Number of Sets`
  * `Tag = floor(Block Number / Number of Sets)`
* **Replacement Policies:** Least Recently Used (`LRU`) vs. Most Recently Used (`MRU`)
* **Read Policies:** Non-Load-Through vs. Load-Through

### Latency Constants & Access Time Formulas
From `statistics.js` and the simulator defaults (`blockSize = 16` words):
* **Cache Access Latency (`Tc`):** `1 ns`
* **Main Memory Latency (`Tm`):** `10 ns / word`
* **Cache Hit Time (`T_hit`):** `Tc = 1 ns`
* **Load-Through Miss Penalty (`T_miss_LT`):** Check cache (`Tc`), then immediately forward the requested word from main memory to the CPU (`Tm`):
  * `T_miss_LT = Tc + Tm = 1 + 10 = 11 ns`
* **Non-Load-Through Miss Penalty (`T_miss_NLT`):** Check cache (`Tc`), transfer the entire block of `K` words from main memory to cache (`K * Tm`), then read the requested word from cache (`Tc`):
  * `T_miss_NLT = Tc + (blockSize * Tm) + Tc = 1 + (16 * 10) + 1 = 162 ns`
* **Average Memory Access Time (`AMAT`):**
  * `AMAT = (Hit Rate * T_hit) + (Miss Rate * T_miss)`
* **Total Memory Access Time (`T_total`):**
  * `T_total = (Hits * T_hit) + (Misses * T_miss)`

---

## Benchmark Results
*All benchmarks below were executed using `numBlocks = 16` (`4` sets, `4` ways per set), `blockSize = 16` words, `cacheLatency = 1 ns`, and `memoryLatency = 10 ns/word`, starting from an empty cache.*

### Test Case 1: Sequential Sequence (`0` to `2n - 1`, repeated 2x)
* **Sequence Length:** 64 accesses (`0..31` repeated twice)

| Metric | 4-Way BSA + LRU | 4-Way BSA + MRU |
| :--- | :---: | :---: |
| **Total Memory Accesses** | 64 | 64 |
| **Cache Hits** | 0 | 16 |
| **Cache Misses** | 64 | 48 |
| **Cache Hit Rate (%)** | 0.00% | 25.00% |
| **Cache Miss Rate (%)** | 100.00% | 75.00% |
| **AMAT (Non-Load-Through)** | 162.00 ns | 121.75 ns |
| **Total Access Time (Non-Load-Through)** | 10,368.00 ns | 7,792.00 ns |
| **AMAT (Load-Through)** | 11.00 ns | 8.50 ns |
| **Total Access Time (Load-Through)** | 704.00 ns | 544.00 ns |

### Test Case 2: Mid-Repeat Sequence
* **Sequence Pattern:** `0..15`, `0..31` (2x), `15..0`, `31..0` (2x)
* **Sequence Length:** 160 accesses

| Metric | 4-Way BSA + LRU | 4-Way BSA + MRU |
| :--- | :---: | :---: |
| **Total Memory Accesses** | 160 | 160 |
| **Cache Hits** | 16 | 68 |
| **Cache Misses** | 144 | 92 |
| **Cache Hit Rate (%)** | 10.00% | 42.50% |
| **Cache Miss Rate (%)** | 90.00% | 57.50% |
| **AMAT (Non-Load-Through)** | 145.90 ns | 93.58 ns |
| **Total Access Time (Non-Load-Through)** | 23,344.00 ns | 14,972.00 ns |
| **AMAT (Load-Through)** | 10.00 ns | 6.75 ns |
| **Total Access Time (Load-Through)** | 1,600.00 ns | 1,080.00 ns |

### Test Case 3: Random Sequence (64 Accesses, Seed `2026`)
* **Generated Sequence (`random(64, 2026)`):**
  `[396, 672, 165, 297, 819, 987, 745, 761, 882, 540, 298, 224, 986, 513, 848, 390, 829, 773, 41, 882, 1007, 456, 360, 725, 250, 916, 404, 151, 932, 344, 650, 620, 658, 709, 250, 229, 240, 775, 588, 695, 198, 745, 769, 439, 987, 364, 886, 17, 175, 969, 57, 795, 148, 297, 738, 127, 845, 435, 319, 807, 74, 341, 90, 98]`

| Metric | 4-Way BSA + LRU | 4-Way BSA + MRU |
| :--- | :---: | :---: |
| **Total Memory Accesses** | 64 | 64 |
| **Cache Hits** | 3 | 1 |
| **Cache Misses** | 61 | 63 |
| **Cache Hit Rate (%)** | 4.69% | 1.56% |
| **Cache Miss Rate (%)** | 95.31% | 98.44% |
| **AMAT (Non-Load-Through)** | 154.45 ns | 159.48 ns |
| **Total Access Time (Non-Load-Through)** | 9,885.00 ns | 10,207.00 ns |
| **AMAT (Load-Through)** | 10.53 ns | 10.84 ns |
| **Total Access Time (Load-Through)** | 674.00 ns | 694.00 ns |

---

## Snapshots & Outputs

### Default UI View
<img width="496" height="870" alt="default" src="https://github.com/user-attachments/assets/7ede8f63-c40b-47fa-833d-4eb77896501d" />


### Test Case 1 Result (Sequential, LRU, Non-load-through)
<img width="522" height="896" alt="test1" src="https://github.com/user-attachments/assets/fdd3f071-9bb0-497c-bd60-77ffc4061182" />

---

## Analysis & Trace Walkthrough

### 1. Sequential Sequence Analysis (`0%` LRU vs. `25%` MRU)
With `n = 16` cache blocks organized into 4 sets of 4 ways, accessing `0..31` maps 8 distinct blocks into each set (`0, 4, 8, 12, 16, 20, 24, 28` all map to **Set 0**). Because each set can only hold 4 blocks at a time, eviction policy dictates whether any blocks survive into the second pass:
* **LRU Behavior (`0` hits):** After blocks `0, 4, 8, 12` fill Ways 0–3 of Set 0, block `16` evicts the oldest block (`0`), block `20` evicts `4`, block `24` evicts `8`, and block `28` evicts `12`. By the time the second sequential pass starts back at block `0`, Set 0 holds `[16, 20, 24, 28]`, causing every single access to miss (`10,368.00 ns` NLT / `704.00 ns` LT).
* **MRU Behavior (`16` hits):** When Set 0 fills with `[0, 4, 8, 12]`, block `16` evicts the most recently used block (`12` in Way 3). Subsequent blocks (`20, 24, 28`) continue evicting only Way 3, leaving blocks `0, 4, 8` pinned in Ways 0–2. On the second pass, blocks `0, 4, 8` hit across all 4 sets (`12` hits), and when block `12` misses and replaces `28` in Way 3, block `28` is later evicted while the preserved ways stay intact—yielding `16` total hits (`25.00%`) and cutting Non-Load-Through total access time down to `7,792.00 ns`.

### 2. Mid-Repeat Sequence Analysis (`10%` LRU vs. `42.5%` MRU)
* **Forward Cyclic Loops (`0..15`, `0..31`, `0..31`):** **MRU** outperforms LRU by pinning the early blocks (`0..11` across Sets 0–3) in Ways 0–2 while thrashing Way 3 during the `0..31` sweeps, allowing repeated hits whenever the loop restarts at `0`.
* **Reverse Pattern Transition (`15..0`, `31..0`, `31..0`):** **LRU** captures all `16` of its hits during immediate backward reversals because the most recently accessed blocks from the end of a forward sweep (`15..0` or `31..16`) remain in the cache when the sequence immediately reverses direction. MRU, having evicted the most recent tail blocks, misses on the initial reverse steps before re-stabilizing.

### 3. Random Sequence Analysis (`4.69%` LRU vs. `1.56%` MRU)
* **Lack of Spatial/Temporal Locality:** With 64 uniformly distributed block requests spanning `0..1023` (`seed = 2026`), very few blocks repeat before their target set fills up. Only 5 blocks appear more than once in the sequence (`882` at steps 9 & 20; `250` at steps 25 & 35; `745` at steps 7 & 42; `987` at steps 6 & 45; `297` at steps 4 & 54).
* **Trace Divergence (`882`, `250`, `745`):**
  * **Block `882` (Set 2):** Enters Set 2 at Step 9. Before it repeats at Step 20, Set 2 receives blocks `540, 298, 224, 390, 829, 456`. Under **LRU**, `882` is evicted early as the oldest entry and misses at Step 20. Under **MRU**, `882` survives in Way 0 while newer entries thrash Way 3, scoring MRU's lone hit (`1.56%`).
  * **Blocks `250` (Set 2), `745` (Set 1), and `987` (Set 3):** When a block is accessed and only 1 to 3 other blocks map to the same set before its repeat, **LRU** preserves it while **MRU** immediately evicts it as the newest entry—allowing LRU to hit on `250` (Step 35), `745` (Step 42), and `987` (Step 45) for `3` total hits (`4.69%`).
* **Impact of Read Policy:** Because miss rates exceed `95%` on random workloads, **Load-Through** dramatically reduces total execution time compared to **Non-Load-Through** (`674.00 ns` vs. `9,885.00 ns` under LRU) by bypassing the full 16-word block transfer delay (`11 ns` vs. `162 ns` per miss).

