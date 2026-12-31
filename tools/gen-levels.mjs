// 生成并验证关卡：每一关都用广度优先搜索算出最少步数，保证有解。
// 第一步，找房间：node tools/gen-levels.mjs find <种子> <秒数> > pool-1.json   （可同时开几个不同种子）
// 第二步，挑关卡：node tools/gen-levels.mjs pick pool-*.json                    （写入 levels.js）
// 第三步，复查：  node tools/gen-levels.mjs check
import { readFileSync, writeFileSync } from 'node:fs';
export const W = 6, H = 7;
const [,, mode, seedArg, secs] = process.argv;
let seed = Number(seedArg) || 20270101;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];

// k 种类, w/h 占格, m 可移动方向: a 任意 / x 只横 / y 只竖 / n 不能动
const KINDS = [
  { k: 'bed', w: 2, h: 3, m: 'a', max: 1 }, { k: 'table', w: 2, h: 2, m: 'a', max: 1 },
  { k: 'sofa', w: 3, h: 1, m: 'a', max: 1 }, { k: 'sofa', w: 1, h: 3, m: 'a', max: 1 },
  { k: 'desk', w: 2, h: 1, m: 'a', max: 1 }, { k: 'desk', w: 1, h: 2, m: 'a', max: 1 },
  { k: 'wardrobe', w: 2, h: 1, m: 'a', max: 1 }, { k: 'wardrobe', w: 1, h: 2, m: 'a', max: 1 },
  { k: 'box', w: 1, h: 1, m: 'a', max: 3 }, { k: 'plant', w: 1, h: 1, m: 'a', max: 2 },
];
const FRIDGE = { k: 'fridge', w: 1, h: 1, m: 'n' };
const RAILS = [{ k: 'shelf', w: 2, h: 1, m: 'x' }, { k: 'shelf', w: 1, h: 2, m: 'y' }];

const bit = (x, y) => 1n << BigInt(y * W + x);
const mask = (p, x, y) => { let m = 0n; for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) m |= bit(x + i, y + j); return m; };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function catPath(occ, cat, sun) {
  if (occ & bit(...sun)) return false;
  const seen = new Set([cat.join()]), q = [cat];
  while (q.length) { const [x, y] = q.shift(); if (x === sun[0] && y === sun[1]) return true;
    for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy, key = a + ',' + b;
      if (a < 0 || b < 0 || a >= W || b >= H || seen.has(key) || occ & bit(a, b)) continue; seen.add(key); q.push([a, b]); } }
  return false;
}
export function solve(level, cap = 4000) {
  const P = level.p, cat = level.cat, sun = level.sun, catBit = bit(...cat);
  const start = P.map(p => p.y * W + p.x), key = s => s.join();
  const q = [{ s: start, d: 0, prev: null, mv: null }], seen = new Set([key(start)]);
  for (let head = 0; head < q.length; head++) {
    const n = q[head], ms = n.s.map((v, i) => mask(P[i], v % W, v / W | 0));
    const all = ms.reduce((a, b) => a | b, 0n);
    if (catPath(all, cat, sun)) { const out = []; for (let c = n; c.mv; c = c.prev) out.unshift(c.mv); return out; }
    if (q.length > cap) return null;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.m === 'n') continue;
      const rest = (all ^ ms[i]) | catBit, st = [n.s[i]], vis = new Set(st);
      while (st.length) { const v = st.pop(), x = v % W, y = v / W | 0;
        for (const [dx, dy] of DIRS) { if (p.m === 'x' && dy || p.m === 'y' && dx) continue;
          const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a + p.w > W || b + p.h > H) continue;
          const nv = b * W + a; if (vis.has(nv) || mask(p, a, b) & rest) continue; vis.add(nv); st.push(nv);
          const s = n.s.slice(); s[i] = nv; const k = key(s); if (!seen.has(k)) { seen.add(k); q.push({ s, d: n.d + 1, prev: n, mv: [i, a, b] }); } } } }
  }
  return null;
}

// 随机摆一间房。fridge 是不能动的冰箱数，rail 是只能单向滑的件数；这两样决定难度。
function room(fridge, rail, goal) {
  const cat = [Math.floor(rnd() * W), H - 1], sun = [1 + Math.floor(rnd() * (W - 2)), 0], p = [], count = {};
  let occ = bit(...cat), cells = 0;
  for (let n = 0; n < 400 && cells < goal; n++) {
    const K = n < fridge ? FRIDGE : n < fridge + rail ? pick(RAILS) : n < fridge + rail + 6 && !count.bed ? KINDS[0] : pick(KINDS);
    if ((count[K.k] || 0) >= (K.max || 9)) continue;
    const x = Math.floor(rnd() * (W - K.w + 1)), y = Math.floor(rnd() * (H - K.h + 1)), m = mask(K, x, y);
    if (m & occ || (K.m === 'n' && m & bit(...sun))) continue;
    occ |= m; cells += K.w * K.h; count[K.k] = (count[K.k] || 0) + 1; p.push({ k: K.k, w: K.w, h: K.h, m: K.m, x, y });
  }
  return { cat, sun, p };
}
const pack = (L, s) => [L.cat[0], L.sun[0], L.p.map(p => [p.k, p.x, p.y, p.w, p.h, p.m]), s];
const unpack = a => ({ cat: [a[0], H - 1], sun: [a[1], 0], p: a[2].map(([k, x, y, w, h, m]) => ({ k, x, y, w, h, m })) });
const limits = a => a[2].filter(p => p[5] !== 'a').length;

if (mode === 'find') {
  const end = Date.now() + 1000 * (Number(secs) || 30), out = [], seen = { 1: 0, 2: 0 };
  while (Date.now() < end) {
    const [f, r, g] = pick([[0, 0, 24], [1, 1, 31], [2, 2, 33], [1, 3, 33], [2, 1, 32]]), L = room(f, r, g), s = solve(L, 5000);
    if (!s || !s.length || new Set(s.map(m => m[0])).size < s.length) continue;
    if (s.length < 3 && ++seen[s.length] > 60) continue;
    out.push(pack(L, s));
  }
  console.log(JSON.stringify(out));
} else if (mode === 'pick') {
  const pool = process.argv.slice(3).flatMap(f => JSON.parse(readFileSync(f, 'utf8'))), by = n => pool.filter(a => a[3].length === n);
  const take = (n, ok = () => true) => { const i = pool.findIndex(a => a[3].length === n && ok(a)); if (i < 0) throw new Error(`缺 ${n} 步的房间`); return pool.splice(i, 1)[0]; };
  console.log('候选', [1, 2, 3, 4, 5, 6].map(n => `${n}步:${by(n).length}`).join(' '));
  const easy = a => limits(a) === 0, some = a => limits(a) > 0 && limits(a) < 3;
  const MAIN = [take(1, easy), take(1, easy), take(2, easy), take(2, some), take(2, some), take(2), take(3), take(3), take(3), take(3), take(4), take(4)];
  const DAILY = []; for (let i = 0; i < 28; i++) DAILY.push(take(i % 7 > 4 && by(3).length ? 3 : 2));
  writeFileSync(new URL('../levels.js', import.meta.url), `// 由 tools/gen-levels.mjs 生成，不要手改。格式：[猫的列, 垫子的列, [[种类,x,y,宽,高,移动方式]…], 解法[[第几件,x,y]…]]\nwindow.LEVELS = {\nMAIN: [\n${MAIN.map(a => JSON.stringify(a)).join(',\n')}\n],\nDAILY: [\n${DAILY.map(a => JSON.stringify(a)).join(',\n')}\n]};\n`);
} else if (mode === 'check') {
  const box = {}; new Function('window', readFileSync(new URL('../levels.js', import.meta.url), 'utf8'))(box);
  let bad = 0; for (const [name, list] of Object.entries(box.LEVELS)) { const n = list.map(a => solve(unpack(a), 60000)?.length ?? 'x'); bad += n.filter((v, i) => v !== list[i][3].length).length; console.log(name, n.join(' ')); }
  console.log(bad ? `有 ${bad} 关不对` : '全部有解，步数一致'); process.exit(bad ? 1 : 0);
}
