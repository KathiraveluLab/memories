// NPC and jogger spawns use Math.random, so a fixed seed keeps test runs repeatable.
// Run with SEED=<n> to try another layout.
let state = Number(process.env.SEED ?? 1) >>> 0;

Math.random = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
