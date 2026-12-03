# CSARCH2 Simulation Project: Cache Memory Simulator (Machine 7)
**Configuration:** 4-Way Block Set Associative (BSA) — LRU vs. MRU

## Project Links
* **Live Web Application:** *(link)*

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
*(--)*

---

## Benchmark Results
*All benchmarks below were executed using `numBlocks = 16` (`4` sets, `4` ways per set) and `blockSize = 16` words, starting from an empty cache.*

### Test Case 1: Sequential Sequence (`0` to `2n - 1`, repeated 2x)
* **Sequence Length:** 64 accesses (`0..31` repeated twice)

| Metric | 4-Way BSA + LRU | 4-Way BSA + MRU |
| :--- | :---: | :---: |
| **Total Memory Accesses** | 64 | 64 |
| **Cache Hits** | 0 | 16 |
| **Cache Misses** | 64 | 48 |
| **Cache Hit Rate (%)** | 0.00% | 25.00% |
| **Cache Miss Rate (%)** | 100.00% | 75.00% |
| **AMAT (Non-Load-Through)** | | |
| **Total Access Time (Non-Load-Through)** | | |
| **AMAT (Load-Through)** | | |
| **Total Access Time (Load-Through)** | | |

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
| **AMAT (Non-Load-Through)** | | |
| **Total Access Time (Non-Load-Through)** | | |
| **AMAT (Load-Through)** | | |
| **Total Access Time (Load-Through)** | | |

### Test Case 3: Random Sequence (64 Accesses, Seed `2026`)
* **Generated Sequence (`random(64, 2026)`):** 

| Metric | 4-Way BSA + LRU | 4-Way BSA + MRU |
| :--- | :---: | :---: |
| **Total Memory Accesses** | 64 | 64 |
| **Cache Hits** | | |
| **Cache Misses** | | |
| **Cache Hit Rate (%)** | | |
| **Cache Miss Rate (%)** | | |
| **AMAT (Non-Load-Through)** | | |
| **Total Access Time (Non-Load-Through)** | | |
| **AMAT (Load-Through)** | | |
| **Total Access Time (Load-Through)** | | |

---

## Snapshots & Outputs

*(--)*
---

## Analysis & Trace Walkthrough

### 1. Sequential Sequence Analysis (`0%` LRU vs. `25%` MRU)
With `n = 16` cache blocks organized into 4 sets of 4 ways, accessing `0..31` maps 8 distinct blocks into each set (`0, 4, 8, 12, 16, 20, 24, 28` all map to **Set 0**). Because each set can only hold 4 blocks at a time, eviction policy dictates whether any blocks survive into the second pass:
* **LRU Behavior (`0` hits):** After blocks `0, 4, 8, 12` fill Ways 0–3 of Set 0, block `16` evicts the oldest block (`0`), block `20` evicts `4`, block `24` evicts `8`, and block `28` evicts `12`. By the time the second sequential pass starts back at block `0`, Set 0 holds `[16, 20, 24, 28]`, causing every single access to miss.
* **MRU Behavior (`16` hits):** When Set 0 fills with `[0, 4, 8, 12]`, block `16` evicts the most recently used block (`12` in Way 3). Subsequent blocks (`20, 24, 28`) continue evicting only Way 3, leaving blocks `0, 4, 8` pinned in Ways 0–2. On the second pass, blocks `0, 4, 8` hit across all 4 sets (`12` hits), and when block `12` misses and replaces `28` in Way 3, block `28` is later evicted while the preserved ways stay intact—yielding `16` total hits (`25.00%`).

### 2. Mid-Repeat Sequence Analysis (`10%` LRU vs. `42.5%` MRU)
* **Forward Cyclic Loops (`0..15`, `0..31`, `0..31`):** **MRU** outperforms LRU by pinning the early blocks (`0..11` across Sets 0–3) in Ways 0–2 while thrashing Way 3 during the `0..31` sweeps, allowing repeated hits whenever the loop restarts at `0`.
* **Reverse Pattern Transition (`15..0`, `31..0`, `31..0`):** **LRU** captures all `16` of its hits during immediate backward reversals because the most recently accessed blocks from the end of a forward sweep (`15..0` or `31..16`) remain in the cache when the sequence immediately reverses direction. MRU, having evicted the most recent tail blocks, misses on the initial reverse steps before re-stabilizing.

### 3. Random Sequence Analysis
*(--)*

---

## Manual Verification & Hand-Traced Examples 
*(--)*
