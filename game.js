(function () {
'use strict';
const { r, p, c, t, cat, win, boards, furniture, SKIN } = window.ART, { MAIN, DAILY } = window.LEVELS;
const W = 6, H = 7, CELL = 112, OX = 114, OY = 286, LIMIT = 30;
const $ = id => document.getElementById(id), svg = $('room');
const NAMES = { bed: '床', table: '圆桌', sofa: '沙发', desk: '书桌', wardrobe: '衣柜', box: '纸箱', plant: '绿植', fridge: '房东的冰箱', shelf: '带轨书架' };
const CATS = [['橘猫', 0], ['奶牛', 8], ['黑猫', 18], ['蓝猫', 28]];

/* ---------- 存档：换平台时只改这两个函数 ---------- */
const KEY = 'sunbeam-cat-1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = Object.assign({ stars: {}, daily: {}, stats: {}, cat: '橘猫', mute: false, streak: 0, last: '' }, load());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 隐私模式下不存档，照样能玩 */ } };

/* ---------- 声音：全部现场合成 ---------- */
let ac;
function tone(f0, f1, dur, type = 'sine', vol = .15, delay = 0) {
  if (save.mute) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const s = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(f1, s + dur);
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .012); g.gain.exponentialRampToValueAtTime(.0001, s + dur);
    o.connect(g).connect(ac.destination); o.start(s); o.stop(s + dur + .02);
  } catch (e) { /* 没有声音也能玩 */ }
}
const SFX = {
  slide: () => tone(210, 170, .05, 'triangle', .08), drop: () => tone(150, 60, .13, 'sine', .3), no: () => { tone(130, 95, .1, 'square', .06); tone(110, 80, .12, 'square', .06, .11); },
  tick: () => tone(900, 880, .05, 'square', .04), meow: () => { tone(520, 820, .14, 'sawtooth', .05); tone(820, 430, .3, 'sawtooth', .05, .13); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .28, 'triangle', .14, i * .09)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .97, .34, 'triangle', .12, i * .16)),
};
const buzz = ms => { if (!save.mute && navigator.vibrate) navigator.vibrate(ms); };

/* ---------- 规则 ---------- */
let mode = 'main', index = 0, L, pos, first, state, left, startedAt, tries = {}, held = null, moves = 0, timers = [], run = 0;
const dayNumber = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const parse = a => ({ cat: [a[0], H - 1], sun: [a[1], 0], p: a[2].map(([k, x, y, w, h, m]) => ({ k, x, y, w, h, m })), s: a[3] });
const id = () => mode === 'daily' ? 'd' + dayNumber() : 'm' + index;
const stat = () => save.stats[id()] = save.stats[id()] || { plays: 0, wins: 0, fails: 0, oneStep: 0, stuck: 0 };

function grid(at, skip = -1) { const o = new Uint8Array(W * H); L.p.forEach((f, i) => { if (i === skip) return; const [x, y] = at[i]; for (let a = 0; a < f.w; a++) for (let b = 0; b < f.h; b++) o[(y + b) * W + x + a] = 1; }); return o; }
const near = v => { const x = v % W, y = v / W | 0; return [x > 0 && v - 1, x < W - 1 && v + 1, y > 0 && v - W, y < H - 1 && v + W].filter(n => n !== false); };
function route(at) {
  const o = grid(at), a = L.cat[1] * W + L.cat[0], z = L.sun[1] * W + L.sun[0]; if (o[z]) return null;
  const from = { [a]: -1 }, q = [a];
  for (const v of q) { if (v === z) { const out = []; for (let n = v; n !== -1; n = from[n]) out.unshift([n % W, n / W | 0]); return out; } for (const n of near(v)) if (!o[n] && !(n in from)) { from[n] = v; q.push(n); } }
  return null;
}
function fits(i, x, y, o) {
  const f = L.p[i]; if (x < 0 || y < 0 || x + f.w > W || y + f.h > H) return false;
  for (let a = 0; a < f.w; a++) for (let b = 0; b < f.h; b++) if (o[(y + b) * W + x + a] || (x + a === L.cat[0] && y + b === L.cat[1])) return false;
  return true;
}
const allowed = (f, dx, dy) => f.m === 'a' || (f.m === 'x' && !dy) || (f.m === 'y' && !dx);
// 失败时看看是不是只差一步
function oneStepAway() {
  return L.p.some((f, i) => { if (f.m === 'n') return false; const o = grid(pos, i), seen = new Set([pos[i].join()]), q = [pos[i]];
    for (const [x, y] of q) { const at = pos.slice(); at[i] = [x, y]; if (route(at)) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [x + dx, y + dy]; if (allowed(f, dx, dy) && !seen.has(n.join()) && fits(i, n[0], n[1], o)) { seen.add(n.join()); q.push(n); } } }
    return false; });
}
const starsFor = used => used <= 4 + 3 * L.s.length ? 3 : used <= 8 + 5 * L.s.length ? 2 : 1;

/* ---------- 画面 ---------- */
const px = (x, y) => [OX + x * CELL, OY + y * CELL], move = (x, y) => { const q = px(x, y); return `translate(${q[0]}px,${q[1]}px)`; };
const shadow = (x, y, w, h) => r(x + 8, y + 10, w * CELL - 12, h * CELL - 12, '#1c2340', { n: 1, a: .25, rx: 18 });
function roomBack() {
  const [sx, sy] = px(L.sun[0], 0), [cx] = px(L.cat[0], 0), wx = Math.max(OX - 20, Math.min(OX + W * CELL - 230, sx - 69));
  return r(70, 130, 760, 960, '#2f6f73', { rx: 26, s: 7 }) + win(wx, 150, 250, 110, .42, 'w') + boards(OX, OY, W * CELL, H * CELL, CELL) + p(`M${OX} ${OY}h${W * CELL}v${H * CELL}H${OX}z`, 'none', { s: 6 })
    + r(cx + 11, 1066, 90, 26, '#c97b3f', { rx: 4 }) + `<g id="beam">${p(`M${Math.max(OX, sx - 56)} ${OY}H${Math.min(OX + W * CELL, sx + 168)}L${Math.min(OX + W * CELL, sx + 240)} 700H${Math.max(OX, sx - 128)}Z`, '#ffe36b', { n: 1, a: .5 })}</g>`
    + `<g transform="translate(${sx + 56} ${sy + 60})">${c(0, 0, 50, '#e5533d', { b: 40 }) + c(0, -4, 34, '#ff8d78', { b: 24, s: 3 })}</g>`;
}
const catAt = (x, y) => { const q = px(x, y); return [q[0] + 56, q[1] + 58]; };
function setCat(pose, x, y, flip = 1, extra = '') {
  const [a, b] = catAt(x, y), s = pose === 'sleep' ? .6 : pose === 'run' ? .52 : .6;
  $('cat').style.transform = `translate(${a}px,${b}px)`;
  $('cat').innerHTML = `<g class="${pose === 'run' ? 'trot' : 'breath'}"><g transform="scale(${flip * s} ${s})">${cat(0, 0, 1, pose, save.cat)}</g></g>${extra}`;
}
function draw() {
  svg.innerHTML = roomBack() + '<g id="items"></g><g id="ghostBox"></g><g id="cat"></g>' + `<rect id="dusk" x="70" y="130" width="760" height="960" rx="26" fill="#20245c" opacity="0" pointer-events="none"/><g id="say"></g>`;
  const ns = 'http://www.w3.org/2000/svg';
  L.p.forEach((f, i) => {
    const e = document.createElementNS(ns, 'g'); e.setAttribute('class', 'item' + (f.m === 'n' ? ' fixed' : '')); e.dataset.i = i; e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button');
    e.setAttribute('aria-label', NAMES[f.k] + (f.m === 'n' ? '，不能动' : f.m === 'x' ? '，只能横着滑' : f.m === 'y' ? '，只能竖着滑' : ''));
    e.innerHTML = `<g class="body">${shadow(0, 0, f.w, f.h)}${furniture(f.k, f.w, f.h)}</g><rect class="ring" x="2" y="2" width="${f.w * CELL - 4}" height="${f.h * CELL - 4}" rx="20"/>`;
    $('items').appendChild(e);
  });
  place(); setCat('sit', ...L.cat);
}
const item = i => $('items').children[i];
function place(i = -1, ex = 0, ey = 0) { L.p.forEach((f, k) => { if (i >= 0 && k !== i) return; const q = px(...pos[k]); item(k).style.transform = `translate(${q[0] + ex}px,${q[1] + ey}px)`; }); }
function look(i) { const e = $('cat').querySelector('.eyes'); if (!e) return; const f = L.p[i], a = pos[i][0] + f.w / 2 - L.cat[0] - .5, b = pos[i][1] + f.h / 2 - L.cat[1] - .5, d = Math.hypot(a, b) || 1; e.style.transform = `translate(${a / d * 6}px,${b / d * 5}px)`; }
function say(text, ms = 1500) {
  const [x, y] = catAt(...L.cat), w = text.length * 34 + 44, lx = Math.max(84, Math.min(816 - w, x + 40)), ty = y - 128;
  $('say').innerHTML = p(`M${lx + w / 2 - 14} ${ty + 58}L${x + 12} ${y - 48}L${lx + w / 2 + 20} ${ty + 58}Z`, '#fff') + r(lx, ty, w, 64, '#fff', { rx: 22 }) + t(lx + w / 2, ty + 43, text, 32, { m: 'middle' });
  later(() => { const e = $('say'); if (e) e.innerHTML = ''; }, ms);
}
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
function light(k) { // k：0 是下午，1 是天黑
  document.documentElement.style.setProperty('--sky', k < .7 ? mix('#f0a04b', '#e0643f', k / .7) : mix('#e0643f', '#2f2f66', (k - .7) / .3));
  $('beam').setAttribute('opacity', 1 - k * .8); $('dusk').setAttribute('opacity', (k ** 3 * .5).toFixed(3));
  const sun = svg.querySelector('#kw + g ellipse'); if (sun) sun.setAttribute('cy', 150 + 22 + k * 96);
}
const later = (fn, ms) => { const mine = run; timers.push(setTimeout(() => mine === run && fn(), ms)); };
const tip = s => { $('tip').textContent = s; };

/* ---------- 流程 ---------- */
function start(m, i, showHint = false) {
  run++; timers.forEach(clearTimeout); timers = []; mode = m; index = i; held = null; moves = 0;
  L = parse(m === 'daily' ? DAILY[dayNumber() % DAILY.length] : MAIN[i]);
  pos = L.p.map(f => [f.x, f.y]); first = pos.map(q => q.slice()); state = 'ready'; left = LIMIT;
  $('levelName').textContent = m === 'daily' ? '今日一关' : `第 ${i + 1} 关`; $('clock').textContent = LIMIT; $('clock').classList.remove('hurry'); $('result').hidden = true;
  draw(); light(0);
  const rail = L.p.some(f => f.m === 'x' || f.m === 'y'), fixed = L.p.some(f => f.m === 'n');
  tip(m === 'main' && i === 0 ? '拖开家具，让猫走到红垫子上' : m === 'main' && i === 3 && (rail || fixed) ? (rail && fixed ? '书架只能沿箭头滑，冰箱不能动' : rail ? '书架只能沿箭头滑' : '房东的冰箱不能动') : '碰到家具才开始计时');
  if (showHint || (m === 'main' && i === 0 && !save.stars.m0)) hint();
  later(() => state === 'ready' && say('借过，喵'), 700);
}
function hint() {
  const [i, x, y] = L.s[0], f = L.p[i], g = $('ghostBox');
  g.innerHTML = `<g id="ghost" style="--from:${move(...pos[i])};--to:${move(x, y)}">${r(6, 6, f.w * CELL - 12, f.h * CELL - 12, '#fff', { rx: 20, a: .55 })}<g transform="translate(${f.w * 56 - 14} ${f.h * 56 - 6})">${p('M0 0Q-4-20 12-22Q24-22 24-4V34Q60 28 74 44Q84 56 78 92Q72 124 40 126Q10 126-6 96L-26 62Q-26 46-10 50L0 60Z', '#fff')}</g></g>`;
}
function begin() { if (state !== 'ready') return; state = 'play'; startedAt = performance.now(); lastTick = 0; lastSec = LIMIT; stat().plays++; store(); requestAnimationFrame(tick); }
let lastTick = 0, lastSec = LIMIT;
function tick(now) {
  if (state !== 'play') return;
  if (lastTick && (now - lastTick > 400 || $('menu').open)) startedAt += now - lastTick; // 切到后台或打开选关页时暂停
  lastTick = now; left = Math.max(0, LIMIT - (now - startedAt) / 1000);
  const sec = Math.ceil(left); if (sec !== lastSec) { lastSec = sec; $('clock').textContent = sec; $('clock').classList.toggle('hurry', sec <= 5); if (sec <= 5 && sec) SFX.tick(); if (sec === 12) say('快点嘛'); }
  light(1 - left / LIMIT);
  if (left <= 0) return lose();
  requestAnimationFrame(tick);
}
function blocked(i) { const e = item(i); e.classList.remove('no'); void e.getBoundingClientRect(); e.classList.add('no'); SFX.no(); buzz(20); }
function step(i, dx, dy) {
  const f = L.p[i], n = [pos[i][0] + dx, pos[i][1] + dy]; if (!allowed(f, dx, dy) || !fits(i, n[0], n[1], grid(pos, i))) return false;
  pos[i] = n; $('ghostBox').innerHTML = ''; SFX.slide(); look(i); const way = route(pos); if (way) winRound(way); return true;
}
function grab(i) {
  if (state !== 'ready' && state !== 'play') return false;
  if (L.p[i].m === 'n') { blocked(i); stat().stuck++; store(); say('那是房东的'); return false; }
  begin(); return true;
}
const toBoard = e => { const m = svg.getScreenCTM(); return [(e.clientX - m.e) / m.a / CELL, (e.clientY - m.f) / m.d / CELL]; };
svg.addEventListener('pointerdown', e => {
  const el = e.target.closest('.item'); if (!el || held) return; e.preventDefault(); const i = +el.dataset.i; if (!grab(i)) return;
  const q = toBoard(e); held = { i, id: e.pointerId, ox: q[0] - pos[i][0], oy: q[1] - pos[i][1], from: pos[i].join() }; el.classList.add('held'); look(i); try { svg.setPointerCapture(e.pointerId); } catch (x) { /* 指针已抬起 */ }
});
svg.addEventListener('pointermove', e => {
  if (!held || e.pointerId !== held.id || state !== 'play') return;
  const q = toBoard(e), i = held.i, tx = q[0] - held.ox, ty = q[1] - held.oy;
  for (let n = 0; n < 14 && state === 'play'; n++) {
    const dx = tx - pos[i][0], dy = ty - pos[i][1], a = Math.abs(dx) > .5 ? Math.sign(dx) : 0, b = Math.abs(dy) > .5 ? Math.sign(dy) : 0; if (!a && !b) break;
    const order = Math.abs(dx) >= Math.abs(dy) ? [[a, 0], [0, b]] : [[0, b], [a, 0]];
    if (!order.some(([u, v]) => (u || v) && step(i, u, v))) break;
  }
  if (!held) return;
  const f = L.p[i], pull = v => Math.max(-1, Math.min(1, v)) * 16; place(i, f.m === 'y' ? 0 : pull(tx - pos[i][0]), f.m === 'x' ? 0 : pull(ty - pos[i][1]));
});
function release(e) {
  if (!held || (e && e.pointerId !== held.id)) return; const { i, from } = held; held = null; const el = item(i); el.classList.remove('held'); place(i);
  if (pos[i].join() !== from) { moves++; el.classList.remove('drop'); void el.getBoundingClientRect(); el.classList.add('drop'); SFX.drop(); buzz(12); }
}
svg.addEventListener('pointerup', release); svg.addEventListener('pointercancel', release);
svg.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], el = e.target.closest('.item'); if (!d || !el) return; e.preventDefault();
  const i = +el.dataset.i; if (!grab(i)) return; if (step(i, ...d)) { place(i); moves++; } else blocked(i);
});

function winRound(way) {
  state = 'win'; const used = LIMIT - left, stars = starsFor(used), key = id(); lastTick = 0; lastSec = LIMIT; release();
  const s = stat(); s.wins++; tries[key] = 0;
  if (mode === 'daily') { const day = dayNumber(); if (save.last !== day) { save.streak = save.last === day - 1 ? save.streak + 1 : 1; save.last = day; } save.daily[day] = Math.max(save.daily[day] || 0, stars); }
  else save.stars[key] = Math.max(save.stars[key] || 0, stars);
  store(); $('clock').classList.remove('hurry'); $('say').innerHTML = ''; SFX.meow(); tip('路通了');
  let flip = 1; way.forEach(([x, y], n) => later(() => { if (n && x !== way[n - 1][0]) flip = Math.sign(x - way[n - 1][0]); $('cat').style.transition = 'transform .13s linear'; setCat('run', x, y, flip); }, 180 + n * 130));
  later(() => {
    setCat('sleep', ...L.sun, 1, `<g class="zzz">${t(36, -20, 'z', 40)}${t(60, -46, 'z', 28)}</g>`); light(.25); SFX.win(); buzz([20, 40, 20]); $('clock').textContent = Math.ceil(left);
  }, 320 + way.length * 130);
  later(() => showWin(used, stars), 1050 + way.length * 130);
}
function panel(title, stars, text, next, alt) { $('resTitle').textContent = title; $('resStars').textContent = stars; $('resStars').hidden = !stars; $('resText').textContent = text; $('btnNext').textContent = next[0]; $('btnNext').onclick = next[1]; $('btnAlt').textContent = alt[0]; $('btnAlt').onclick = alt[1]; $('result').hidden = false; $('btnNext').focus({ preventScroll: true }); }
function showWin(used, stars) {
  const total = totalStars(), fresh = CATS.find(k => k[1] && total >= k[1] && !(save.seen || []).includes(k[0]));
  let text = `用了 ${used.toFixed(1)} 秒，最少 ${L.s.length} 步能通`; if (mode === 'daily') text += `，已连续 ${save.streak} 天`;
  if (fresh) { save.seen = (save.seen || []).concat(fresh[0]); store(); text = `新朋友来了：${fresh[0]}。去选关页换上它`; }
  const last = mode === 'main' && index === MAIN.length - 1, next = mode === 'daily' ? ['去闯关', openMenu] : last ? ['看看今日一关', () => start('daily', 0)] : ['下一关', () => start('main', index + 1)];
  panel(last ? '全部房间都亮了' : ['晒到了', '晒得正好', '晒到最好的太阳'][stars - 1], '★'.repeat(stars) + '☆'.repeat(3 - stars), text, next, ['晒一晒战绩', () => share(used, stars)]);
}
function lose() {
  state = 'lose'; lastTick = 0; lastSec = LIMIT; left = 0; release(); const close = oneStepAway(), key = id(), s = stat(); s.fails++; if (close) s.oneStep++; tries[key] = (tries[key] || 0) + 1; store();
  $('clock').textContent = 0; $('clock').classList.remove('hurry'); light(1); $('say').innerHTML = ''; setCat('sulk', ...L.cat); SFX.lose(); buzz(60); tip('太阳下山了');
  later(() => panel(close ? '就差一步，天黑了' : '天黑了', '', close ? '再挪一件，猫就过去了' : '猫还在门口等你', ['再来一次', () => start(mode, index)], ['看第一步', () => start(mode, index, true)]), 900);
}

/* ---------- 结算图：改造前后对照 ---------- */
function picture(at, done) {
  const keep = pos; pos = at; let s = roomBack().replace(/id="kw"/, 'id="kz"').replace('url(#kw)', 'url(#kz)');
  L.p.forEach((f, i) => { const q = px(...at[i]); s += `<g transform="translate(${q[0]} ${q[1]})">${shadow(0, 0, f.w, f.h)}${furniture(f.k, f.w, f.h)}</g>`; }); pos = keep;
  const [x, y] = catAt(...(done ? L.sun : L.cat)); s += cat(x, y, .6, done ? 'sleep' : 'sit', save.cat);
  if (!done) s += r(70, 130, 760, 960, '#20245c', { n: 1, a: .28, rx: 26 });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="58 118 784 984" width="784" height="984">${s}</svg>`;
}
const image = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
let shareUrl = '';
async function share(used, stars) {
  const end = pos.map(q => q.slice()), [a, b] = await Promise.all([image(picture(first, false)), image(picture(end, true))]);
  const k = document.createElement('canvas'); k.width = 1080; k.height = 1010; const x = k.getContext('2d'), font = getComputedStyle(document.body).fontFamily;
  x.fillStyle = '#f0a04b'; x.fillRect(0, 0, 1080, 1010); x.fillStyle = '#1c2340'; x.textAlign = 'center';
  x.font = `700 58px ${font}`; x.fillText(`${used.toFixed(1)} 秒，猫晒到太阳了`, 540, 92); x.font = `700 34px ${font}`; x.fillText(`${mode === 'daily' ? '今日一关' : `第 ${index + 1} 关`}　${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`, 540, 150);
  x.drawImage(a, 24, 186, 506, 635); x.drawImage(b, 550, 186, 506, 635); x.fillText('改造前', 277, 872); x.fillText('改造后', 803, 872);
  x.font = `700 38px ${font}`; x.fillText('《借过，猫要晒太阳》', 540, 938); x.font = `500 26px ${font}`; if (/^http/.test(location.protocol)) x.fillText(location.host + location.pathname.replace(/index\.html$/, ''), 540, 980);
  shareUrl = k.toDataURL('image/png'); $('shareImg').src = shareUrl; $('share').showModal();
}
$('btnSave').addEventListener('click', () => { const a = document.createElement('a'); a.href = shareUrl; a.download = '猫晒到太阳了.png'; a.click(); });
$('btnShareClose').addEventListener('click', () => $('share').close());

/* ---------- 选关 ---------- */
const totalStars = () => Object.values(save.stars).concat(Object.values(save.daily)).reduce((a, b) => a + b, 0);
function openMenu() {
  const day = save.daily[dayNumber()], total = totalStars();
  $('btnDaily').textContent = day ? `今日一关　${'★'.repeat(day)}　连续 ${save.streak} 天` : '今日一关：所有人同一间房';
  $('levels').innerHTML = ''; MAIN.forEach((_, i) => { const b = document.createElement('button'), s = save.stars['m' + i] || 0, prev = i === 0 || save.stars['m' + (i - 1)] || (save.stats['m' + (i - 1)] || {}).fails >= 3;
    b.innerHTML = `${i + 1}<small>${s ? '★'.repeat(s) : ''}</small>`; b.disabled = !prev && !s; b.setAttribute('aria-label', `第 ${i + 1} 关${s ? `，${s} 星` : b.disabled ? '，未解锁' : ''}`); if (mode === 'main' && i === index) b.className = 'on'; b.addEventListener('click', () => { $('menu').close(); start('main', i); }); $('levels').appendChild(b); });
  $('cats').innerHTML = ''; CATS.forEach(([name, need]) => { const b = document.createElement('button'); b.innerHTML = `<svg viewBox="-75 -85 165 185">${cat(0, 0, 1, 'sit', name)}</svg>${total >= need ? name : `${need} 星`}`; b.disabled = total < need; if (save.cat === name) b.className = 'on'; b.addEventListener('click', () => { save.cat = name; store(); openMenu(); if (state === 'ready' || state === 'play') setCat('sit', ...L.cat); }); $('cats').appendChild(b); });
  $('btnSound').textContent = save.mute ? '声音：关' : '声音：开'; if (!$('menu').open) $('menu').showModal();
}
$('btnMenu').addEventListener('click', openMenu); $('btnClose').addEventListener('click', () => $('menu').close());
$('btnDaily').addEventListener('click', () => { $('menu').close(); start('daily', 0); });
$('btnSound').addEventListener('click', () => { save.mute = !save.mute; store(); openMenu(); });
$('btnReset').addEventListener('click', () => start(mode, index));

// 打开就在第一个没过的关里，不放开始页
const next = MAIN.findIndex((_, i) => !save.stars['m' + i]); start('main', next < 0 ? 0 : next);
if (/[?&]stats/.test(location.search)) console.table(save.stats);
})();
