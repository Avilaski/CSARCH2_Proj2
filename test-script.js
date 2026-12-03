const { CacheSimulator } = require("./CacheSimulator.js");
const { sequential, midRepeat, random } = require("./sequence.js");

let testNum = 0;
let numPass = 0;

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function printResult(name, expected, actual) {
  testNum++;
  const ok = same(expected, actual);
  if (ok) numPass++;
  console.log(`Test ${testNum}: ${name}`);
  console.log(`  Expected: ${JSON.stringify(expected)}`);
  console.log(`  Got:      ${JSON.stringify(actual)}`);
  console.log(`  ${ok ? "PASS" : "FAIL"}\n`);
}

function throwsError(fn) {
  try { fn(); return false; }
  catch { return true; }
}

function simulate(policy, seq, numBlocks) {
  const cache = new CacheSimulator({ numBlocks, ways: 4, policy });
  const steps = cache.run([...seq]);
  const hits = steps.filter(s => s.hit).length;
  return {
    steps,
    hits,
    misses: steps.length - hits,
    evicted: steps.map(s => s.evicted),
    contents: cache.sets.map(set => set.map(w => (w.valid ? w.block : null))),
  };
}

console.log("---------------- SEQUENCES ----------------\n");

printResult("sequential(4)", [0,1,2,3,4,5,6,7,0,1,2,3,4,5,6,7], sequential(4));

printResult("midRepeat(4)",
  [0,1,2,3, 0,1,2,3,4,5,6,7, 0,1,2,3,4,5,6,7, 3,2,1,0, 7,6,5,4,3,2,1,0, 7,6,5,4,3,2,1,0],
  midRepeat(4));

printResult("lengths when n = 16 [sequential, midRepeat]",
  [64, 160], [sequential(16).length, midRepeat(16).length]);

const r1 = random(64, 42);
const r2 = random(64, 42);
printResult("random: [length, all in 0-1023, same seed same output]",
  [64, true, true],
  [r1.length, r1.every(b => b >= 0 && b <= 1023), same(r1, r2)]);

printResult("n = 6 and n = 2 are rejected",
  [true, true],
  [throwsError(() => sequential(6)), throwsError(() => midRepeat(2))]);

console.log("------------ EXAMPLE A (n = 4, 1 set) ------------");
console.log("Sequence: 0 1 2 3 4 0 1 2\n");

const exA = [0,1,2,3,4,0,1,2];
const lruA = simulate("LRU", exA, 4);
const mruA = simulate("MRU", exA, 4);

printResult("LRU [hits, misses]", [0, 8], [lruA.hits, lruA.misses]);
printResult("LRU evicted per step", [null,null,null,null,0,1,2,3], lruA.evicted);
printResult("LRU final cache", [[4,0,1,2]], lruA.contents);

printResult("MRU [hits, misses]", [3, 5], [mruA.hits, mruA.misses]);
printResult("MRU evicted per step", [null,null,null,null,3,null,null,null], mruA.evicted);
printResult("MRU final cache", [[0,1,2,4]], mruA.contents);

console.log("------------ EXAMPLE B (n = 8, 2 sets) ------------");
console.log("Sequence: 0 1 2 3 4 5 6 7 8 9 0 1\n");

const exB = [0,1,2,3,4,5,6,7,8,9,0,1];
const lruB = simulate("LRU", exB, 8);
const mruB = simulate("MRU", exB, 8);

printResult("set of each block", [0,1,0,1,0,1,0,1,0,1,0,1], lruB.steps.map(s => s.set));
printResult("tag of each block", [0,0,1,1,2,2,3,3,4,4,0,0], lruB.steps.map(s => s.tag));

const c = new CacheSimulator({ numBlocks: 8, ways: 4, policy: "LRU" });
c.run(exB.slice(0, 8));
const set1Before = JSON.stringify(c.sets[1]);
const step9 = c.access(8);
printResult("block 8: [set, evicted, set 1 unchanged]",
  [0, 0, true],
  [step9.set, step9.evicted, JSON.stringify(c.sets[1]) === set1Before]);

printResult("LRU [hits, misses]", [0, 12], [lruB.hits, lruB.misses]);
printResult("LRU final cache [set 0, set 1]", [[8,0,4,6],[9,1,5,7]], lruB.contents);

printResult("MRU [hits, misses]", [2, 10], [mruB.hits, mruB.misses]);
printResult("MRU final cache [set 0, set 1]", [[0,2,4,8],[1,3,5,9]], mruB.contents);

const big = new CacheSimulator({ numBlocks: 16, ways: 4 });
const last = big.access(1023);
printResult("block 1023 when n = 16: [set, tag, block 1024 rejected]",
  [3, 255, true],
  [last.set, last.tag, throwsError(() => big.access(1024))]);

console.log("------------ SPEC TEST CASES ------------\n");

const cases = [
  ["Sequential, n = 4",  4,  sequential(4),  [0, 16],   [4, 12]],
  ["Sequential, n = 16", 16, sequential(16), [0, 64],   [16, 48]],
  ["Mid-repeat, n = 16", 16, midRepeat(16),  [16, 144], [68, 92]],
];

for (const [name, n, seq, lruExp, mruExp] of cases) {
  const lru = simulate("LRU", seq, n);
  const mru = simulate("MRU", seq, n);
  printResult(`${name} LRU [hits, misses]`, lruExp, [lru.hits, lru.misses]);
  printResult(`${name} MRU [hits, misses]`, mruExp, [mru.hits, mru.misses]);
}

const randSeq = random(64, 2026);
const copy = [...randSeq];
const lruR = simulate("LRU", randSeq, 16);
const mruR = simulate("MRU", randSeq, 16);
printResult("Random, n = 16: [LRU total, MRU total, same input, input unchanged]",
  [64, 64, true, true],
  [lruR.hits + lruR.misses, mruR.hits + mruR.misses,
   same(lruR.steps.map(s => s.block), mruR.steps.map(s => s.block)), same(randSeq, copy)]);

console.log("==========================================");
console.log(`${numPass} / ${testNum} tests passed`);
console.log("==========================================");
