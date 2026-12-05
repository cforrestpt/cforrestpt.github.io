'use strict';
/* xp quest — all data stays in localStorage on this device */
const KEY = 'xpq.v1';
const CAP = 100, FEELING_XP = 10, WILD_XP = 15, COMEBACK_XP = 50, DOUBLE_CHANCE = 0.2, BANK_DRIP = 30;
const DAY_MULT = {red: 2.5, yellow: 1.5, green: 1};
const COLORS = {
  red: {name: 'red', emoji: '🔴', blurb: 'rough one. mini stuff only, showing up is the win'},
  yellow: {name: 'yellow', emoji: '🟡', blurb: 'meh. one tiny thing is plenty'},
  green: {name: 'green', emoji: '🟢', blurb: 'good to go. pick a bigger quest if you want'}
};
const SIZE_HARD = {mini: 1, plus: 2, elite: 3};
const RUBRIC = [
  {k: 'hard', label: 'hard for today', hint: 'how big was it, today'},
  {k: 'dir', label: 'on direction', hint: 'moves dad / body / business / freedom'},
  {k: 'courage', label: 'courage', hint: 'faced the boring, scary or avoided thing'},
  {k: 'new', label: 'new', hint: 'fresh format or first time'}
];
const FEELINGS = ['flat', 'bored', 'itchy', 'wired', 'angry', 'tired', 'stuck', 'anxious', 'numb', 'lonely'];
const WILDCARDS = ['outside', 'with music blasting', 'with a kid as sidekick', 'as a voice note', 'in half the time', 'in a new spot',
  'against a timer', 'narrating it like a nature doco', 'with zero phone', 'on a new route', 'standing up', 'with a mate on the phone'];
const URGES = [
  {t: 'cold shower, 60 seconds', e: '🚿'}, {t: '20 pushups', e: '💪'}, {t: 'walk round the block', e: '🚶'},
  {t: '2-min voice rant to the coach', e: '🎙️'}, {t: 'ice cube in your hand till it melts', e: '🧊'},
  {t: 'call or text someone', e: '📱'}, {t: 'sauna, if you\'re near one', e: '🔥'}
];
const DEFAULT_DIRS = [
  {id: 'dad', name: 'dad', emoji: '👨‍👧', pool: 'dad'}, {id: 'body', name: 'body', emoji: '💪', pool: 'body'},
  {id: 'business', name: 'business', emoji: '💼', pool: 'business'}, {id: 'freedom', name: 'freedom', emoji: '🦅', pool: 'freedom'}
];
const POOL = {
  dad: [
    ['mini', '5 min floor play, phone in another room', 1], ['mini', 'ask the kids one weird question', 1], ['mini', 'big hug + high five at the door', 1],
    ['mini', 'read one book with a kid', 1], ['plus', 'walk round the block with the kids', 1], ['plus', '20 min lego or building together', 1],
    ['plus', 'cook something together', 2], ['plus', 'one-on-one time with one kid', 2], ['elite', 'plan a mini adventure this weekend', 2],
    ['elite', '1 hour no-phone outing with the kids', 2], ['elite', 'set up a family game night', 2]
  ],
  body: [
    ['mini', '10 pushups', 1], ['mini', 'big glass of water', 1], ['mini', '2 min stretch', 1], ['mini', '5 min outside in the sun', 1],
    ['plus', '10 min walk', 1], ['plus', '20 min ride', 2], ['plus', '15 min mobility', 1], ['plus', 'cold shower', 3],
    ['elite', 'full workout', 2], ['elite', 'trail ride', 2], ['elite', 'sauna + ice bath', 3]
  ],
  business: [
    ['mini', 'reply to one message you\'ve been dodging', 3], ['mini', 'write one line of the outline', 1], ['mini', 'clear 5 emails', 1],
    ['mini', 'write the next step on a sticky note', 1], ['plus', '25 min focus block on one thing', 2], ['plus', 'record one clip', 2],
    ['plus', 'send one follow-up', 2], ['elite', 'ship one thing that\'s been sitting', 3], ['elite', '90 min deep work', 2],
    ['elite', 'pitch one new client', 3]
  ],
  freedom: [
    ['mini', 'write one thing that\'s better', 1], ['mini', '2 min voice note: what\'s lighting me up', 1], ['mini', '3 slow breaths, eyes closed', 1],
    ['plus', '10 min free-write, no rules', 1], ['plus', 'read 10 pages', 1], ['plus', 'tidy one small zone', 1],
    ['elite', 'half a day on something that excites you', 2], ['elite', 'plan next season\'s quest', 2], ['elite', 'an hour learning a new skill', 2]
  ],
  generic: [
    ['mini', '5 min on {d}', 1], ['mini', 'one tiny step for {d}', 1], ['plus', '20 min on {d}', 2], ['plus', 'tell someone about {d}', 2],
    ['elite', 'an hour on {d}', 2], ['elite', 'the scary {d} thing', 3]
  ]
};
const DEFAULT_REWARDS = [
  ['small', 'coffee out', '☕'], ['small', 'ice bath', '🧊'], ['medium', 'cinema', '🎬'], ['medium', 'sauna session', '🔥'],
  ['medium', 'trail ride', '🚵'], ['big', 'bike gear upgrade', '🚲']
];
const REWARD_COST = {small: 60, medium: 200, big: 600};
const FF_STEPS = [
  {k: 'story', q: 'the story', p: 'what story am i telling myself right now?'},
  {k: 'shadow', q: 'the shadow', p: 'what am i avoiding or numbing?'},
  {k: 'hero', q: 'the hero', p: 'what would hero me do next?'},
  {k: 'proof', q: 'the proof', p: 'one small proof action i could do today'}
];

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => ymd(new Date());
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const uid = () => Math.random().toString(36).slice(2, 9);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function needFor(n) { return n === 1 ? 50 : 40 + 30 * (n - 1); } // 50, 70, 100, 130 ... => 50, 120, 220, 350 cumulative
function levelFrom(xp, scale = 1) {
  let lvl = 1, acc = 0, need = needFor(1) * scale;
  while (xp >= acc + need) { acc += need; lvl++; need = needFor(lvl) * scale; }
  return {lvl, into: xp - acc, need};
}
function heroFace(l) { return l >= 15 ? '🐉' : l >= 10 ? '🦅' : l >= 6 ? '🦁' : l >= 3 ? '🦊' : '🐣'; }

/* ---------- state ---------- */
function fresh() {
  return {
    version: 1, created: today(), seasonStart: today(), lastActive: null,
    directions: DEFAULT_DIRS.map(d => ({...d})), customActions: [],
    rewards: DEFAULT_REWARDS.map(([size, name, emoji]) => ({id: uid(), size, name, emoji, cost: REWARD_COST[size]})),
    days: {}, log: [], purchases: [], totalXp: 0, spent: 0, bank: 0, dirXp: {}, suggest: null
  };
}
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.version === 1) return Object.assign(fresh(), s); } catch (e) {}
  return fresh();
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
function day(d = today()) { return S.days[d] || (S.days[d] = {color: null, counted: 0, banked: 0, feeling: false}); }
const wallet = () => S.totalXp - S.spent;

function allActions() {
  const out = [];
  for (const d of S.directions) {
    const pool = POOL[d.pool] || POOL.generic;
    pool.forEach(([s, t, c], i) => out.push({id: d.id + ':' + i, t: t.replace('{d}', d.name), d: d.id, s, c}));
  }
  for (const a of S.customActions) if (S.directions.some(d => d.id === a.d)) out.push({...a, custom: true});
  return out;
}
const actionById = id => allActions().find(a => a.id === id);
const dirOf = id => S.directions.find(d => d.id === id) || {name: '?', emoji: '⭐'};

/* ---------- xp maths ---------- */
function calcXp(scores, color, wild, double) {
  const sum = RUBRIC.reduce((n, r) => n + scores[r.k], 0);
  const base = sum * 5;
  const mult = DAY_MULT[color] || 1;
  const afterDay = Math.round(base * mult);
  const withWild = afterDay + (wild ? WILD_XP : 0);
  return {sum, base, mult, afterDay, withWild, total: double ? withWild * 2 : withWild};
}
/** credit xp to today, respecting the soft cap. returns {counted, banked} */
function credit(xp, dirId, entry, capped = true) {
  const d = day();
  let counted = xp, banked = 0;
  if (capped) { counted = Math.max(0, Math.min(xp, CAP - d.counted)); banked = xp - counted; d.counted += counted; d.banked += banked; }
  S.totalXp += counted; S.bank += banked;
  if (dirId) S.dirXp[dirId] = (S.dirXp[dirId] || 0) + counted;
  S.log.unshift({id: uid(), ts: Date.now(), date: today(), color: d.color, xp, counted, banked, dir: dirId || null, ...entry});
  save();
  return {counted, banked};
}
function capRun() { // consecutive days (ending today or yesterday) at the cap
  let n = 0, d = today();
  if (!(S.days[d] && S.days[d].counted >= CAP)) d = addDays(d, -1);
  while (S.days[d] && S.days[d].counted >= CAP) { n++; d = addDays(d, -1); }
  return n;
}

/* ---------- daily open: comeback bonus + bank drip ---------- */
function onOpen() {
  const t = today(), msgs = [];
  if (S.lastActive && S.lastActive !== t) {
    const gap = daysBetween(S.lastActive, t);
    if (gap >= 3) { credit(COMEBACK_XP, null, {type: 'comeback', title: 'came back 👋'}, false); msgs.push(`welcome back! +${COMEBACK_XP} xp just for coming back 👋`); }
    if (S.bank > 0) { const drip = Math.min(S.bank, BANK_DRIP); S.bank -= drip; credit(drip, null, {type: 'bank', title: 'bank payout 🏦'}, false); msgs.push(`+${drip} xp paid out from your bank 🏦`); }
  }
  S.lastActive = t; save();
  if (msgs.length) setTimeout(() => toast(msgs.join(' · ')), 400);
}

/* ---------- suggestions ---------- */
function suggestions() {
  const t = today(), d = day();
  if (!d.color) return [];
  if (S.suggest && S.suggest.date === t && S.suggest.color === d.color && S.suggest.ids.every(actionById)) return S.suggest.ids.map(actionById);
  return reroll();
}
function reroll() {
  const d = day(), sizes = d.color === 'red' ? ['mini', 'mini', 'mini'] : d.color === 'yellow' ? ['mini', 'mini', 'plus'] : ['mini', 'plus', 'elite'];
  const all = shuffle(allActions()), used = new Set(), usedDirs = new Set(), picked = [];
  for (const s of sizes) {
    let a = all.find(x => x.s === s && !used.has(x.id) && !usedDirs.has(x.d)) || all.find(x => x.s === s && !used.has(x.id)) || all.find(x => !used.has(x.id));
    if (!a) break;
    used.add(a.id); usedDirs.add(a.d); picked.push(a);
  }
  S.suggest = {date: today(), color: d.color, ids: picked.map(a => a.id), wild: {}};
  save();
  return picked;
}
function suggestScores(a, wild, extra = {}) {
  const doneBefore = S.log.filter(l => l.actionId === a.id);
    return Object.assign({
    hard: SIZE_HARD[a.s] || 1,
    dir: a.s === 'mini' ? 1 : 2,
    courage: Math.min(3, Math.max(1, a.c || 1)),
    new: wild ? 3 : (doneBefore.length === 0 && a.s !== 'mini') ? 2 : 1
  }, extra);
}

/* ---------- render ---------- */
let tab = 'quest';
function render() { renderHero(); ({quest: viewQuest, log: viewLog, week: viewWeek, shop: viewShop, settings: viewSettings})[tab](); }
function renderHero(pop) {
  const L = levelFrom(S.totalXp, 3), d = day();
  $('#hero').innerHTML = `<div class="herobox ${pop ? 'hero-pop' : ''}">
    <div class="avatar">${heroFace(L.lvl)}<span class="lv">lv ${L.lvl}</span></div>
    <div class="herometa"><div class="big" data-testid="total-xp">${S.totalXp} xp</div>
      <div class="bar"><i style="width:${Math.min(100, L.into / L.need * 100)}%"></i></div>
      <div class="mut" style="color:#fff">${L.need - L.into} xp to lv ${L.lvl + 1}</div>
      <div class="pills"><span class="pill">today ${d.counted}/${CAP}</span>${S.bank ? `<span class="pill" data-testid="bank">🏦 ${S.bank} banked</span>` : ''}<span class="pill">🪙 ${wallet()}</span>${d.color ? `<span class="pill">${COLORS[d.color].emoji} ${d.color} ×${DAY_MULT[d.color]}</span>` : ''}</div>
    </div></div>`;
}
function viewQuest() {
  const d = day(), v = $('#view');
  if (!d.color) {
    v.innerHTML = `<h2>how's today, honestly?</h2><p class="mut" style="margin:0 4px 12px">pick before you see anything. it locks for the day, and red pays the most.</p>
      <div class="colors">${['red', 'yellow', 'green'].map(c => `<button class="cbtn c-${c}" data-act="color" data-c="${c}" data-testid="color-${c}">${COLORS[c].emoji} ${c} <small>${COLORS[c].blurb} · xp ×${DAY_MULT[c]}</small></button>`).join('')}</div>`;
    return;
  }
  const sug = suggestions(), wild = (S.suggest && S.suggest.wild) || {}, doneIds = new Set(S.log.filter(l => l.date === today()).map(l => l.actionId));
  let h = `<div class="daybanner c-${d.color}" style="margin-top:6px">${COLORS[d.color].emoji} ${d.color} day <span>locked · xp ×${DAY_MULT[d.color]}</span></div>`;
  if (capRun() >= 3) h += `<div class="note">💙 you've hit the cap ${capRun()} days running. big energy. maybe mention it to your psychiatrist next time you see them.</div>`;
  if (d.color === 'red') {
    h += `<h2>name the feeling ${d.feeling ? '✅' : '<span class="mut">+10 xp</span>'}</h2>`;
    if (!d.feeling) h += `<div class="card redcard"><div class="chips">${FEELINGS.map(f => `<button class="chip" data-act="feel" data-f="${f}" data-testid="feel-${f}">${f}</button>`).join('')}</div>
      <input id="feel-other" placeholder="or type it…"><button class="go wide" style="margin-top:10px" data-act="feel-save" data-testid="feel-save">that's it, i named it</button></div>`;
    h += `<div class="card acard"><div class="emo">✨</div><div class="body"><div class="t">what's better?</div><div class="mut">one thing that's better than it was. tiny counts.</div>
      <input id="better" placeholder="e.g. got outside for 2 min" style="margin-top:8px"></div></div>
      <button class="go wide" style="margin-bottom:12px" data-act="better" data-testid="better-save">log it</button>`;
  }
  if (d.color === 'green') {
    h += `<div class="card feature acard"><div class="emo">🦅</div><div class="body"><div class="t">freedom framework run</div><div class="mut" style="color:#fff">story → shadow → hero → proof. 4 quick prompts.</div></div>
      <button class="go" data-act="ff">go</button></div>`;
  }
  h += `<h2>${d.color === 'red' ? 'mini quests' : d.color === 'yellow' ? 'one tiny thing (or pick another)' : 'quests'}</h2>`;
  sug.forEach((a, i) => {
    const dir = dirOf(a.d), w = wild[a.id], dn = doneIds.has(a.id);
    h += `<div class="card acard ${i === 0 && d.color === 'yellow' ? 'feature' : ''} ${dn ? 'done' : ''}" data-testid="action-card">
      <div class="emo">${dir.emoji}</div><div class="body"><div class="t">${esc(a.t)}</div>
      <span class="tag s-${a.s}">${a.s}</span><span class="tag">${esc(dir.name)}</span>${w ? `<span class="tag wild">🃏 ${esc(w)} +${WILD_XP}</span>` : ''}
      <div class="row" style="margin-top:10px">${dn ? '<span class="mut">done ✅</span>' : `<button class="ghost" data-act="wild" data-id="${a.id}">🃏 ${w ? 'reroll' : 'wild card'}</button><button class="go" data-act="done" data-id="${a.id}" data-testid="action-done">done!</button>`}</div></div></div>`;
  });
  h += `<div class="row"><button class="ghost" data-act="reroll">🎲 new quests</button><button class="ghost" data-act="own">➕ my own</button></div>`;
  h += `<h2>directions</h2><div class="dirlv">${S.directions.map(dd => { const L = levelFrom(S.dirXp[dd.id] || 0); return `<div class="card"><b>${dd.emoji} ${esc(dd.name)}</b> <span class="mut">lv ${L.lvl}</span><div class="bar"><i style="width:${L.into / L.need * 100}%"></i></div><span class="mut">${L.into}/${L.need}</span></div>`; }).join('')}</div>`;
  v.innerHTML = h;
}
function viewLog() {
  const items = S.log.slice(0, 200);
  $('#view').innerHTML = `<h2>proof log 📜</h2><p class="mut" style="margin:0 4px 12px">everything you did. this is what feeds your hero.</p>
    <div class="card log">${items.length ? `<ul>${items.map(l => `<li><div style="flex:1"><b>${esc(l.title)}</b><div class="mut">${l.date}${l.color ? ' · ' + COLORS[l.color].emoji : ''}${l.dir ? ' · ' + esc(dirOf(l.dir).name) : ''}${l.double ? ' · 🎰 double' : ''}${l.wild ? ' · 🃏 ' + esc(l.wild) : ''}${l.banked ? ` · 🏦 ${l.banked} banked` : ''}</div></div><span class="x">${l.type === 'buy' ? '🪙 −' + l.cost : '+' + l.counted}</span></li>`).join('')}</ul>` : '<p class="mut">nothing yet. first proof is the best proof.</p>'}</div>`;
}
function viewWeek() {
  const t = today(), dow = (new Date(t + 'T12:00:00').getDay() + 6) % 7, mon = addDays(t, -dow);
  const days = [...Array(7)].map((_, i) => addDays(mon, i));
  const reds = days.filter(d => S.days[d] && S.days[d].color === 'red').length;
  const cols = {red: 'var(--red)', yellow: 'var(--yel)', green: 'var(--grn)'};
  const sIdx = Math.floor(Math.max(0, daysBetween(S.seasonStart, t)) / 28), sStart = addDays(S.seasonStart, sIdx * 28), sEnd = addDays(sStart, 27);
  const sXp = S.log.filter(l => l.date >= sStart && l.date <= sEnd && l.type !== 'buy').reduce((n, l) => n + l.counted, 0);
  const weekXp = days.reduce((n, d) => n + (S.days[d] ? S.days[d].counted : 0), 0);
  $('#view').innerHTML = `<h2>this week</h2><div class="card"><div class="week">${days.map((d, i) => { const x = S.days[d]; return `<div class="wd">${'mtwtfss'[i]}<div class="dot" style="${x && x.color ? 'background:' + cols[x.color] : ''}">${x && x.counted ? x.counted : ''}</div></div>`; }).join('')}</div>
    <p class="mut" style="margin:12px 0 0">${weekXp} xp this week · ${reds} red ${reds === 1 ? 'day' : 'days'} showed up for</p></div>
    ${reds >= 5 ? `<div class="note" data-testid="rough-week">💙 rough week? maybe worth talking to someone. you still showed up ${reds} times.</div>` : ''}
    <h2>season ${sIdx + 1} 🏆</h2><div class="card"><b>${sXp} xp this season</b><div class="mut">${sStart} → ${sEnd} · ${daysBetween(t, sEnd)} days left · your xp always carries over</div></div>`;
}
function viewShop() {
  const w = wallet();
  const grp = s => S.rewards.filter(r => r.size === s).map(r => `<div class="card rw" data-testid="reward"><span style="font-size:28px">${esc(r.emoji || '🎁')}</span><span class="n">${esc(r.name)}<div class="mut">${r.cost} 🪙</div></span>
    <button class="buy" data-act="buy" data-id="${r.id}" data-testid="reward-buy" ${w < r.cost ? 'disabled' : ''}>${w < r.cost ? `${r.cost - w} to go` : 'buy'}</button></div>`).join('') || '<p class="mut">nothing here yet</p>';
  $('#view').innerHTML = `<h2>reward shop 🎁</h2><div class="card"><div class="mut">your coins (xp earned − spent)</div><div class="wallet" data-testid="wallet">🪙 ${w}</div><div class="mut">spending never lowers your level.</div></div>
    <h2>small</h2>${grp('small')}<h2>medium</h2>${grp('medium')}<h2>big</h2>${grp('big')}
    <h2>edit your menu</h2><div class="card">${S.rewards.map(r => `<div class="row" style="margin-bottom:8px"><input value="${esc(r.emoji)}" style="flex:0 0 58px" data-rw="${r.id}" data-f="emoji"><input value="${esc(r.name)}" data-rw="${r.id}" data-f="name"><input type="number" value="${r.cost}" style="flex:0 0 84px" data-rw="${r.id}" data-f="cost"><button class="ghost" style="flex:0 0 48px" data-act="rw-del" data-id="${r.id}">✕</button></div>`).join('')}
      <div class="row" style="margin-top:12px"><input id="rw-name" placeholder="new reward"><select id="rw-size" style="flex:0 0 110px"><option>small</option><option>medium</option><option>big</option></select></div>
      <button class="go wide" style="margin-top:10px" data-act="rw-add">add reward</button></div>`;
}
function viewSettings() {
  $('#view').innerHTML = `<h2>directions (2–4)</h2><div class="card">${S.directions.map(d => `<div class="row" style="margin-bottom:8px"><input value="${esc(d.emoji)}" style="flex:0 0 58px" data-dir="${d.id}" data-f="emoji"><input value="${esc(d.name)}" data-dir="${d.id}" data-f="name"><button class="ghost" style="flex:0 0 48px" data-act="dir-del" data-id="${d.id}" ${S.directions.length <= 2 ? 'disabled' : ''}>✕</button></div>`).join('')}
    ${S.directions.length < 4 ? `<div class="row"><input id="dir-new" placeholder="new direction"><button class="go" style="flex:0 0 80px" data-act="dir-add">add</button></div>` : ''}</div>
    <h2>my own quests</h2><div class="card">${S.customActions.map(a => `<div class="row" style="margin-bottom:6px"><span>${dirOf(a.d).emoji} ${esc(a.t)} <span class="tag s-${a.s}">${a.s}</span></span><button class="ghost" style="flex:0 0 48px" data-act="own-del" data-id="${a.id}">✕</button></div>`).join('') || '<p class="mut">none yet</p>'}
      <button class="go wide" data-act="own">➕ add my own</button></div>
    <h2>backup</h2><div class="card"><p class="mut" style="margin-top:0">everything lives only on this phone. export now and then so you don't lose it.</p>
      <div class="row"><button class="go" data-act="export" data-testid="export">⬇️ export</button><button class="ghost" data-act="import">⬆️ import</button></div>
      <input type="file" id="import-file" accept="application/json,.json" class="hidden"></div>
    <h2>how xp works</h2><div class="card mut" style="line-height:1.55">rubric: 4 scores of 1–3, summed (4–12) × 5 = 20–60.<br>day: 🟢 ×1 · 🟡 ×1.5 · 🔴 ×2.5 (so a basic walk ≈ 20 / 30 / 50).<br>🃏 wild card +${WILD_XP} · 🎰 1 in 5 doubles it · 👋 +${COMEBACK_XP} after 2+ days away · naming the feeling +${FEELING_XP}.<br>soft cap ${CAP}/day, extra gets banked and paid out ${BANK_DRIP}/day.<br>no streaks. xp only goes up.</div>
    <button class="ghost wide" style="margin-top:12px;color:#ff9db5" data-act="reset">start over (wipes this phone)</button>`;
}

/* ---------- modal flows ---------- */
function openModal(html) { $('#toast').classList.add('hidden'); $('#modal-card').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); $('#modal-card').innerHTML = ''; }
let pending = null; // {action, scores, wild, extra}
function openRubric(a, opts = {}) {
  const wild = opts.wild !== undefined ? opts.wild : (S.suggest && S.suggest.wild && S.suggest.wild[a.id]) || null;
  pending = {a, wild, scores: suggestScores(a, wild, opts.scores), title: opts.title || a.t, type: opts.type || 'action', notes: opts.notes};
  drawRubric();
}
function drawRubric() {
  const p = pending, c = day().color || 'green', x = calcXp(p.scores, c, !!p.wild, false);
  openModal(`<h3>score it ⚡</h3><div class="mut">${esc(p.title)}${p.wild ? ` · 🃏 ${esc(p.wild)}` : ''}</div><div class="mut" style="margin-top:4px">i guessed. tap to bump.</div>
    ${RUBRIC.map(r => `<div class="rub"><div><b>${r.label}</b><small>${r.hint}</small></div><div class="pips">${[1, 2, 3].map(n => `<button class="pip ${p.scores[r.k] === n ? 'on' : ''}" data-act="pip" data-k="${r.k}" data-n="${n}" data-testid="pip-${r.k}-${n}">${n}</button>`).join('')}</div></div>`).join('')}
    <div class="calc" data-testid="calc">rubric ${x.sum} × 5 = ${x.base}<br>${COLORS[c].emoji} ${c} day × ${x.mult} = ${x.afterDay}${p.wild ? `<br>🃏 wild card + ${WILD_XP} = ${x.withWild}` : ''}<br><span class="tot" data-testid="calc-total">${x.withWild} xp</span> <span class="mut">(1 in 5 chance it doubles 🎰)</span></div>
    <div class="row"><button class="ghost" data-act="close">not yet</button><button class="go" data-act="rubric-save" data-testid="rubric-save">bank it!</button></div>`);
}
function finishRubric() {
  const p = pending, c = day().color || 'green', dbl = Math.random() < DOUBLE_CHANCE, x = calcXp(p.scores, c, !!p.wild, dbl);
  const res = credit(x.total, p.a.d, {type: p.type, title: p.title, actionId: p.a.id, scores: p.scores, wild: p.wild, double: dbl, size: p.a.s, notes: p.notes});
  pending = null;
  if (dbl) {
    openModal(`<div class="slot" data-testid="slot">🎰 ${pick(['🍒', '⭐', '💎'])}${pick(['🍒', '⭐', '💎'])}${pick(['🍒', '⭐', '💎'])}</div>`);
    setTimeout(() => showResult(x, res, c, true), 1100);
  } else showResult(x, res, c, false);
}
function showResult(x, res, c, dbl) {
  const redMsg = pick(['you showed up when it was hard. that\'s the real stuff.', 'red day and you still did it. that\'s the win.', 'anyone can smash it on green. this one counts double in my book.']);
  const msg = c === 'red' ? redMsg : c === 'yellow' ? pick(['nice. small and done beats big and someday.', 'tidy. proof logged.']) : pick(['nice one, keep rolling if you feel like it.', 'proof logged 💪']);
  openModal(`<div class="result">${dbl ? '<div class="double" data-testid="double">🎰 DOUBLE XP!</div>' : ''}${c === 'red' ? '<div class="redwin">🔴 red day win</div>' : ''}<div class="xp" data-testid="result-xp">+${res.counted + res.banked}</div>
    ${res.banked ? `<div class="mut" data-testid="result-banked">soft cap hit: ${res.counted} counts today, ${res.banked} went to your bank 🏦 (pays out ${BANK_DRIP} a day)</div>` : ''}
    <div class="msg">${c === 'red' ? '🔴🔥 ' : ''}${msg}</div>
    <button class="go wide" data-act="close" data-testid="result-close">${c === 'red' ? 'hell yeah' : 'sweet'}</button></div>`);
  if (c === 'red') confetti(220); else if (dbl) confetti(90);
  render(); renderHero(true);
}
function openUrge() {
  let u = pick(URGES);
  for (let i = 0; i < 10 && S._urge && u.t === S._urge.t; i++) u = URGES[(URGES.indexOf(u) + 1 + Math.floor(Math.random() * (URGES.length - 1))) % URGES.length];
  S._urge = u;
  openModal(`<h3>urge hit? all good.</h3><div class="mut">roll something else to ride it out. no judgement.</div>
    <div class="card redcard" style="margin-top:14px;text-align:center"><div style="font-size:56px">${u.e}</div><div style="font-size:1.4rem;font-weight:900" data-testid="urge-text">${esc(u.t)}</div></div>
    <div class="row"><button class="ghost" data-act="urge-roll" data-testid="urge-roll">🎲 roll again</button><button class="go" data-act="urge-done" data-testid="urge-done">did it!</button></div>
    <button class="ghost wide" style="margin-top:10px" data-act="close">close</button>`);
}
function openOwn() {
  openModal(`<h3>add my own quest</h3><input id="own-t" placeholder="e.g. 10 min on the guitar" style="margin:12px 0 8px">
    <div class="row"><select id="own-d">${S.directions.map(d => `<option value="${d.id}">${d.emoji} ${esc(d.name)}</option>`).join('')}</select>
    <select id="own-s"><option>mini</option><option>plus</option><option>elite</option></select></div>
    <div class="row" style="margin-top:12px"><button class="ghost" data-act="close">cancel</button><button class="go" data-act="own-save">save</button></div>`);
}
let ffStep = 0, ffAns = {};
function openFF() {
  const s = FF_STEPS[ffStep];
  openModal(`<div class="mut">freedom framework · ${ffStep + 1}/4</div><h3 style="font-size:1.5rem;margin-top:6px">${s.q}</h3><p class="mut">${s.p}</p>
    <textarea id="ff-a" placeholder="say it messy, it's just for you">${esc(ffAns[s.k] || '')}</textarea>
    <div class="row" style="margin-top:12px"><button class="ghost" data-act="close">later</button><button class="go" data-act="ff-next">${ffStep < 3 ? 'next →' : 'done, score it'}</button></div>`);
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
  if (t.dataset.tab) { tab = t.dataset.tab; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b === t)); render(); window.scrollTo(0, 0); return; }
  const act = t.dataset.act, d = day();
  switch (act) {
    case 'color': if (!d.color) { d.color = t.dataset.c; S.suggest = null; save(); render(); toast(`${COLORS[d.color].emoji} locked in for today`); } break;
    case 'feel': t.classList.toggle('on'); break;
    case 'feel-save': {
      const fs = [...document.querySelectorAll('.chip.on')].map(b => b.dataset.f), other = ($('#feel-other').value || '').trim();
      if (other) fs.push(other);
      if (!fs.length) { toast('tap a chip or type a word'); break; }
      d.feeling = true;
      const r = credit(FEELING_XP, null, {type: 'feeling', title: 'named it: ' + fs.join(', ')});
      toast(`+${r.counted} xp · naming it is a skill 🧠`); render(); renderHero(true); break;
    }
    case 'better': {
      const v = ($('#better').value || '').trim(); if (!v) { toast('type one tiny thing'); break; }
      const fd = S.directions.find(x => x.pool === 'freedom') || S.directions[0];
      openRubric({id: 'better', t: v, d: fd.id, s: 'mini', c: 1}, {title: 'what\'s better: ' + v, type: 'better', wild: null}); break;
    }
    case 'done': { const a = actionById(t.dataset.id); if (a) openRubric(a); break; }
    case 'wild': { S.suggest.wild[t.dataset.id] = pick(WILDCARDS); save(); viewQuest(); break; }
    case 'reroll': reroll(); viewQuest(); break;
    case 'pip': pending.scores[t.dataset.k] = +t.dataset.n; drawRubric(); break;
    case 'rubric-save': finishRubric(); break;
    case 'close': closeModal(); pending = null; break;
    case 'urge-roll': openUrge(); break;
    case 'urge-done': {
      const u = S._urge || URGES[0], bd = S.directions.find(x => x.pool === 'body') || S.directions[0];
      openRubric({id: 'urge:' + u.t, t: u.t, d: bd.id, s: 'mini', c: 3}, {title: '⚡ rode the urge: ' + u.t, type: 'urge', wild: null, scores: {courage: 3}}); break;
    }
    case 'own': openOwn(); break;
    case 'own-save': {
      const tt = ($('#own-t').value || '').trim(); if (!tt) { toast('give it a name'); break; }
      S.customActions.push({id: 'c:' + uid(), t: tt, d: $('#own-d').value, s: $('#own-s').value, c: 2}); save(); closeModal(); toast('added ✅'); render(); break;
    }
    case 'own-del': S.customActions = S.customActions.filter(a => a.id !== t.dataset.id); save(); render(); break;
    case 'ff': ffStep = 0; ffAns = {}; openFF(); break;
    case 'ff-next': {
      ffAns[FF_STEPS[ffStep].k] = $('#ff-a').value;
      if (ffStep < 3) { ffStep++; openFF(); break; }
      const fd = S.directions.find(x => x.pool === 'freedom') || S.directions[0];
      openRubric({id: 'ff', t: 'freedom framework run', d: fd.id, s: 'plus', c: 2}, {type: 'ff', wild: null, notes: {...ffAns}}); break;
    }
    case 'buy': {
      const r = S.rewards.find(x => x.id === t.dataset.id); if (!r || wallet() < r.cost) break;
      S.spent += r.cost; S.purchases.push({id: uid(), ts: Date.now(), date: today(), reward: r.name, cost: r.cost});
      S.log.unshift({id: uid(), ts: Date.now(), date: today(), type: 'buy', title: '🎁 bought: ' + r.name, cost: r.cost, xp: 0, counted: 0, banked: 0});
      save(); confetti(120); toast(`enjoy it 🎉 ${r.name} is yours`); render(); break;
    }
    case 'rw-add': { const n = ($('#rw-name').value || '').trim(), s = $('#rw-size').value; if (!n) break; S.rewards.push({id: uid(), name: n, size: s, emoji: '🎁', cost: REWARD_COST[s]}); save(); render(); break; }
    case 'rw-del': S.rewards = S.rewards.filter(r => r.id !== t.dataset.id); save(); render(); break;
    case 'dir-add': {
      const n = ($('#dir-new').value || '').trim(); if (!n || S.directions.length >= 4) break;
      const key = n.toLowerCase(); S.directions.push({id: 'd' + uid(), name: n, emoji: '⭐', pool: POOL[key] ? key : 'generic'}); S.suggest = null; save(); render(); break;
    }
    case 'dir-del': if (S.directions.length > 2 && confirm('remove this direction? its xp stays in your total.')) { S.directions = S.directions.filter(x => x.id !== t.dataset.id); S.suggest = null; save(); render(); } break;
    case 'export': {
      const blob = new Blob([JSON.stringify(S, null, 2)], {type: 'application/json'}), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `xp-quest-backup-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('backup downloaded ⬇️'); break;
    }
    case 'import': $('#import-file').click(); break;
    case 'reset': if (confirm('wipe everything on this phone? export first if you want a copy.')) { S = fresh(); save(); onOpen(); render(); } break;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'import-file' && t.files[0]) {
    t.files[0].text().then(txt => { const s = JSON.parse(txt); if (!s || s.version !== 1) throw new Error('bad'); S = Object.assign(fresh(), s); save(); toast('backup loaded ✅'); render(); }).catch(() => toast('that file didn\'t look like an xp quest backup'));
  }
  if (t.dataset.rw) { const r = S.rewards.find(x => x.id === t.dataset.rw); if (r) { r[t.dataset.f] = t.dataset.f === 'cost' ? Math.max(1, +t.value || 1) : t.value; save(); viewShop(); renderHero(); } }
  if (t.dataset.dir) { const d = S.directions.find(x => x.id === t.dataset.dir); if (d && t.value.trim()) { d[t.dataset.f] = t.value.trim(); save(); } }
});
$('#urge-btn').addEventListener('click', openUrge);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') { closeModal(); pending = null; } });

/* ---------- fx ---------- */
let toastT;
function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 2600); }
function confetti(n) {
  const cv = $('#confetti'), cx = cv.getContext('2d'); cv.width = innerWidth; cv.height = innerHeight;
  const cols = ['#ff3b6b', '#ffc93c', '#2ee59d', '#3cc8ff', '#8b5cff', '#fff'];
  const R = Math.random, ps = [...Array(n)].map((_, i) => ({x: R() * cv.width, y: -10 - R() * 160, vx: (R() - .5) * 3, vy: 2 + R() * 3, r: R() * 7 + 5, c: cols[i % cols.length], a: R() * 6, s: R() * .3 - .15}));
  let f = 0;
  (function step() {
    cx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) { p.vy += .06; p.x += p.vx + Math.sin(f / 10 + p.a) * .8; p.y += p.vy; p.a += p.s; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.6); cx.restore(); }
    if (++f < 200) requestAnimationFrame(step); else cx.clearRect(0, 0, cv.width, cv.height);
  })();
}

/* ---------- boot ---------- */
onOpen(); render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__xpq = {get state() { return S; }, calcXp, levelFrom};
