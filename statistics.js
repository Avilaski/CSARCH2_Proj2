// Calculation function from stats-module.zip. Standalone demo UI omitted.
export function calculateStatistics(hits, misses, blockSize, readPolicy, cacheLatency = 1, memoryLatency = 10) {
  const totalAccesses = hits + misses;
  const hitTime = cacheLatency;

  // dito ko nilagay yung difference ng read miss time for both policies:
  // pag load-through: check muna sa cache (Tc) tapos diretso pasa na yung needed word from memory to CPU (Tm)
  const loadThroughMissTime = cacheLatency + memoryLatency;

  // pag non-load-through: check cache (Tc) + load muna buong block of K words to cache (K * Tm) + read ulit sa cache (Tc)
  const nonLoadThroughMissTime = cacheLatency + (blockSize * memoryLatency) + cacheLatency;

  const missTime = (readPolicy === "load-through")
    ? loadThroughMissTime
    : nonLoadThroughMissTime;

  // nilagyan ko ng check here para di mag divide by zero pag 0 pa yung accesses
  const hitRate = totalAccesses > 0 ? (hits / totalAccesses) : 0;
  const missRate = totalAccesses > 0 ? (misses / totalAccesses) : 0;

  // formulas for AMAT and Total Memory Access Time
  const amat = totalAccesses > 0
    ? (hitRate * hitTime) + (missRate * missTime)
    : 0;
  const totalMemoryAccessTime = (hits * hitTime) + (misses * missTime);

  return {
    totalAccesses,
    hits,
    misses,
    hitRatePercent: hitRate * 100,
    missRatePercent: missRate * 100,
    hitTime,
    missTime,
    loadThroughMissTime,
    nonLoadThroughMissTime,
    amat,
    totalMemoryAccessTime
  };
}

