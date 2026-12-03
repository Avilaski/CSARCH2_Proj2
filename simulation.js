import './CacheSimulator.js';
import './sequence.js';
import { calculateStatistics } from './statistics.js';

export const defaultSettings = {
  blockSize: 16,
  cacheBlocks: 8,
  replacementPolicy: 'LRU',
  readPolicy: 'non-load-through',
  sequence: 'sequential',
  cacheLatency: 1,
  memoryLatency: 10,
  seed: 2026
};

export function runSimulation(settings) {
  const sequences = window.Sequences;
  const generators = {
    sequential: () => sequences.sequential(settings.cacheBlocks),
    'mid-repeat': () => sequences.midRepeat(settings.cacheBlocks),
    random: () => sequences.random(64, settings.seed)
  };
  const generator = generators[settings.sequence];
  if (!generator) throw new Error('Choose a supported access sequence.');
  const sequence = generator();
  const simulator = new window.CacheSimulator({
    numBlocks: settings.cacheBlocks,
    blockSize: settings.blockSize,
    policy: settings.replacementPolicy,
    ways: 4,
    memBlocks: 1024
  });
  let hits = 0;
  return sequence.map(block => {
    const event = simulator.access(block);
    if (event.hit) hits += 1;
    return {
      step: event.step,
      blockNumber: event.block,
      setIndex: event.set,
      wayIndex: event.way,
      hit: event.hit,
      evictedBlock: event.evicted,
      // Copy each state before the next access changes the simulator.
      cache: simulator.sets.map(set => set.map(line => line.valid ? line.block : null)),
      statistics: calculateStatistics(hits, event.step - hits, settings.blockSize,
        settings.readPolicy, settings.cacheLatency, settings.memoryLatency)
    };
  });
}
