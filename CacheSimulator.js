class CacheSimulator {
  constructor(cfg = {}) { // Using cfg as an array instead of inputting parametres to allow for null values.
    this.numBlocks = cfg.numBlocks ?? 16;
    this.blockSize = cfg.blockSize ?? 16;
    this.policy    = (cfg.policy || "LRU").toUpperCase();
    this.ways      = cfg.ways ?? 4;
    this.memBlocks = cfg.memBlocks ?? 1024;

    // Error checking
    const isPow2 = n => Number.isInteger(n) && n > 0 && (n & (n - 1)) === 0;
    if (!isPow2(this.numBlocks) || this.numBlocks < 4) throw new Error("numBlocks must be a power of 2, >= 4");
    if (!isPow2(this.blockSize) || this.blockSize < 2) throw new Error("blockSize must be a power of 2, >= 2");
    if (this.numBlocks % this.ways !== 0) throw new Error("numBlocks must be divisible by ways");
    if (!["LRU", "MRU"].includes(this.policy)) throw new Error("policy must be LRU or MRU");

    this.numSets = this.numBlocks / this.ways;
    this.reset();
  }

  // Resetting the clock to 0. Helper function.
  reset() {
    this.clock = 0; 
    this.sets = Array.from({ length: this.numSets }, () =>
      Array.from({ length: this.ways }, () => ({ valid: false, tag: null, block: null, lastUsed: -1 }))
    );

  }
  // Look for the block that will be chosen for eviction.
  _victim(set) {
    let v = 0;
    for (let w = 1; w < set.length; w++) {
      const older = set[w].lastUsed < set[v].lastUsed;
      const newer = set[w].lastUsed > set[v].lastUsed;
      if (this.policy === "LRU" ? older : newer) v = w;
    }
    return v;
  }

  // Accessing the block.
  access(block) {
    if (!Number.isInteger(block) || block < 0 || block >= this.memBlocks)
      throw new RangeError(`block ${block} outside 0..${this.memBlocks - 1}`);

    // Find which this belongs to.
    const setIdx = block % this.numSets;
    const tag    = Math.floor(block / this.numSets);
    const set    = this.sets[setIdx];
    this.clock++;

    const ev = { step: this.clock, block, set: setIdx, tag, hit: false, way: -1, evicted: null, action: "" };

    let way = set.findIndex(l => l.valid && l.tag === tag);
    if (way !== -1) {
      ev.hit = true;
      ev.action = "HIT";
    } else {

      way = set.findIndex(l => !l.valid);
      if (way !== -1) {
        ev.action = "MISS (filled empty way)";
      } else {
        way = this._victim(set);
        ev.evicted = set[way].block;
        ev.action = `MISS (evicted block ${ev.evicted} via ${this.policy})`;
      }
      set[way] = { valid: true, tag, block, lastUsed: this.clock };
    }
    set[way].lastUsed = this.clock;
    ev.way = way;

    return ev;
  }

  run(sequence) { return sequence.map(b => this.access(b)); }

}

if (typeof module !== "undefined") module.exports = { CacheSimulator };
if (typeof window !== "undefined") window.CacheSimulator = CacheSimulator;
