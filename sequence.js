const MEM_BLOCKS = 1024;

const up = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const down = (a, b) => Array.from({ length: a - b + 1 }, (_, i) => a - i);

function checkN(n) {
  if (!Number.isInteger(n) || n < 4 || (n & (n - 1)) !== 0)
    throw new Error("n must be a power of 2, >= 4");
  if (2 * n > MEM_BLOCKS) throw new Error("2n must fit in main memory (n <= 512)");
}

function sequential(n) {
  checkN(n);
  const once = up(0, 2 * n - 1);
  return [...once, ...once];
}

function midRepeat(n) {
  checkN(n);
  const forward = [...up(0, n - 1), ...up(0, 2 * n - 1), ...up(0, 2 * n - 1)];
  const reverse = [...down(n - 1, 0), ...down(2 * n - 1, 0), ...down(2 * n - 1, 0)];
  return [...forward, ...reverse];
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function random(count = 64, seed = Date.now()) {
  const rand = mulberry32(seed);
  return Array.from({ length: count }, () => Math.floor(rand() * MEM_BLOCKS));
}

function allSequences(n, seed = 2026) {
  return {
    sequential: sequential(n),
    midRepeat: midRepeat(n),
    random: random(64, seed),
  };
}

const api = { sequential, midRepeat, random, allSequences, mulberry32, MEM_BLOCKS };
if (typeof module !== "undefined") module.exports = api;
if (typeof window !== "undefined") window.Sequences = api;
