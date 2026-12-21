{
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const V = window.VERSES, S = window.SURAHS, P = window.MUSHAF_PAGES, MK = window.MUSHAF_MARKS, AD = window.ADHKAR;
const NP = P.length; // 569
const ar = n => Number(n).toLocaleString('ar-EG', { useGrouping: false });
const p3 = n => String(n).padStart(3, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- indexes ---------- */
const vIndex = {}; // "s:a" -> global index
V.forEach((v, i) => { vIndex[v[0] + ':' + v[1]] = i; });
const pageOf = new Int16Array(V.length);
P.forEach(([a, b], p) => { for (let i = a; i <= b; i++) pageOf[i] = p + 1; });
const surahPage = S.map((_, i) => pageOf[vIndex[(i + 1) + ':1']]);
const pageJuz = P.map(([a]) => V[a][4]);
const juzPage = []; pageJuz.forEach((j, i) => { if (!juzPage[j]) juzPage[j] = i + 1; });
const pageSurahs = p => { const [a, b] = P[p - 1]; const set = []; for (let i = a; i <= b; i++) if (!set.includes(V[i][0])) set.push(V[i][0]); return set; };
const surahName = s => S[s - 1][0];
const pageTitle = p => pageSurahs(p).map(s => 'سورة ' + surahName(s)).join(' · ');

/* ---------- storage ---------- */
const KEY = 'quran-platform-v1';
const DEF = { rate: 1, dir: 'b', daily: 1, font: 36, mem: {}, rev: {}, log: {}, dk: {}, lastPage: 1, rep: 3, link: true, pos: null, view: 'home', hifzPage: null, hideMode: 'show', hifzView: 'txt', readMode: 'img', lastWird: null, vol: 0.85, tapMode: 'w', qf: 'sch' };
let st;
try { st = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { st = Object.assign({}, DEF); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };

const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const logAdd = (type, p) => { const t = today(); (st.log[t] = st.log[t] || []).push([type, p]); };

/* ---------- memorization plan ---------- */
const INTERVALS = [1, 3, 7, 14, 30, 60];
function sequence() {
  if (st.dir === 'f') return Array.from({ length: NP }, (_, i) => i + 1);
  const seq = [], seen = new Set();
  for (let j = 30; j >= 1; j--) for (let p = 1; p <= NP; p++) {
    const [a, b] = P[p - 1];
    if (!seen.has(p) && (V[a][4] === j || V[b][4] === j)) { seen.add(p); seq.push(p); }
  }
  return seq;
}
function todayPages() {
  const t = today();
  const doneToday = Object.keys(st.mem).filter(p => st.mem[p] === t).map(Number);
  const list = [...doneToday];
  for (const p of sequence()) { if (list.length >= st.daily) break; if (!st.mem[p]) list.push(p); }
  return { list, done: doneToday.length >= st.daily };
}
const dueReviews = () => { const t = today(); return Object.keys(st.rev).map(Number).filter(p => st.rev[p].due <= t && st.mem[p] !== t).sort((a, b) => a - b); };
function streak() {
  let d = today(), n = 0;
  if (!st.log[d]) d = addDays(d, -1);
  while (st.log[d] && st.log[d].length) { n++; d = addDays(d, -1); }
  return n;
}
function markMemorized(p) {
  st.mem[p] = today(); st.rev[p] = { s: 0, due: addDays(today(), INTERVALS[0]) };
  st.lastWird = { p, d: today() };
  logAdd('m', p); save();
}
function unmarkMemorized(p) {
  delete st.mem[p]; delete st.rev[p];
  const t = today(); if (st.log[t]) { st.log[t] = st.log[t].filter(x => !(x[0] === 'm' && x[1] === p)); if (!st.log[t].length) delete st.log[t]; }
  if (st.lastWird && st.lastWird.p === p) { const ks = Object.keys(st.mem).map(Number).sort((a, b) => st.mem[b].localeCompare(st.mem[a])); st.lastWird = ks.length ? { p: ks[0], d: st.mem[ks[0]] } : null; }
  save();
}
const nextInSeq = p => { const q = sequence(); const i = q.indexOf(p); return q[i + 1] || q.find(x => !st.mem[x]) || p; };
const fmtDay = k => k === today() ? 'النهارده' : k === addDays(today(), -1) ? 'امبارح' : toDate(k).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
const posText = () => {
  if (!st.pos) return ''; const { g, a, b, m } = st.pos; const [s, n] = V[g];
  const ws = V[g][2].split(' ');
  const part = m && m !== 'a' && a ? ` — عند ${m === 's' ? 'الجملة' : 'الكلمة'} «${ws.slice(a - 1, Math.min(b, a + 5)).join(' ')}${b > a + 5 ? '…' : ''}»` : '';
  return `سورة ${surahName(s)} — آية ${ar(n)}${part} (صفحة ${ar(pageOf[g])})`;
};
let resumeNow = false; // لما يدوس "كمّل من مكانك": افتح شريط مكانه على طول
const resumeStrip = (a, b, id) => st.pos && st.pos.g >= a && st.pos.g <= b ? `<div class="resume-bar"><span>📌 كنت واقف هنا: <b>${posText()}</b></span><button class="btn gold" id="${id}">كمّل من هنا</button></div>` : '';
function afterRender(tx, ctx, btnId, onBtn) {
  paintPos();
  const p = st.pos;
  const open = () => { if (!st.pos) return; const { g, a, m } = st.pos; select(g, a || 1, m || 'a', tx, ctx); };
  const bt = document.getElementById(btnId); if (bt) bt.onclick = onBtn && !tx ? onBtn : open;
  if (p && resumeNow) {
    resumeNow = false;
    const el = (tx && (tx.querySelector('.w.mk') || tx.querySelector('.v.last'))) || document.querySelector('.view.on .mimg');
    if (el) setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
    select(p.g, p.a || 1, p.m || 'a', tx, ctx, false);
  } else if (p && tx) { const el = tx.querySelector('.v.last'); if (el && scrolledFor !== p.g) { scrolledFor = p.g; setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60); } }
}
function markReviewed(p) {
  const r = st.rev[p] || { s: 0 }; const s = Math.min(r.s + 1, INTERVALS.length - 1);
  st.rev[p] = { s, due: addDays(today(), INTERVALS[s]) }; logAdd('r', p); save();
}

/* ---------- toast & confirm ---------- */
let tt;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
function ask(msg, yes = 'نعم', no = 'إلغاء') {
  return new Promise(res => {
    const m = $('#confirm'); $('#cMsg').textContent = msg; $('#cYes').textContent = yes; $('#cNo').textContent = no; m.hidden = false;
    const done = v => { m.hidden = true; $('#cYes').onclick = $('#cNo').onclick = null; res(v); };
    $('#cYes').onclick = () => done(true); $('#cNo').onclick = () => done(false);
  });
}

/* ---------- audio: الحصري فقط، صوت منقّى ---------- */
const WT = window.WORD_TIMES, TF = window.TAFSIR, SI = window.SURAH_INFO;
const au = $('#au');
const CAN_OPUS = !!au.canPlayType('audio/webm; codecs="opus"');
let remote = !CAN_OPUS;
const verseSrc = (g, rem) => { const [s, a] = V[g]; const k = p3(s) + p3(a); return remote || rem ? `https://everyayah.com/data/Husary_128kbps/${k}.mp3` : `audio/${k}.webm`; };
const wordTime = (g, w) => [WT[g][(w - 1) * 2], WT[g][(w - 1) * 2 + 1]];
const pl = { items: [], i: 0, c: 0, rep: 1, title: '', onStep: null, onEnd: null, onWord: null, active: false, rate: null };
let curSrc = '', raf = 0, lastW = -1;

function playQueue(items, o = {}) {
  cancelAnimationFrame(raf);
  Object.assign(pl, { items, i: 0, c: 0, rep: o.rep || 1, title: o.title || '', onStep: o.onStep || null, onEnd: o.onEnd || null, onWord: o.onWord || null, active: true, rate: o.rate || null, noSave: !!o.noSave });
  $('#player').hidden = false; playCur();
}
function playCur() {
  const it = pl.items[pl.i]; if (!it) return finish();
  const g = it.basm ? 0 : it.g;
  const src = verseSrc(g, it.remote);
  let t0 = 0; it.t1 = null;
  if (it.w) { const a = wordTime(g, it.w)[0], b = wordTime(g, it.w2 || it.w)[1]; t0 = Math.max(0, a - 10) / 1000; it.t1 = (b + 60) / 1000; }
  const start = () => { try { au.currentTime = t0; } catch (e) { } au.playbackRate = pl.rate || st.rate; au.volume = 0; const p = au.play(); if (p) p.catch(() => { }); fadeTo(st.vol, 120); };
  if (curSrc !== src) { curSrc = src; au.src = src; au.addEventListener('loadedmetadata', start, { once: true }); au.load(); } else start();
  $('#pTitle').textContent = pl.title || 'الشيخ محمود خليل الحصري';
  $('#pSub').textContent = (it.basm ? 'البسملة' : `${surahName(V[g][0])} — آية ${ar(V[g][1])}`) + (it.w ? ` — كلمة ${ar(it.w)}` : '') + ((it.rep || pl.rep) > 1 ? ` — مرة ${ar(pl.c + 1)} من ${ar(it.rep || pl.rep)}` : '');
  setIcon(true);
  if (!it.basm && it.g >= 0 && !pl.noSave) { if (it.w) { if (!st.pos || st.pos.g !== it.g || st.pos.a !== it.w || st.pos.b !== (it.w2 || it.w)) setPos(it.g, it.w, it.w2 || it.w); } else if (!st.pos || st.pos.g !== it.g) setPos(it.g, null, null, 'a'); }
  lastW = -1; pl.onStep && pl.onStep(it);
  tick();
}
let fadeT = 0;
function fadeTo(v, ms) { clearInterval(fadeT); const from = au.volume, t0 = performance.now(); fadeT = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); try { au.volume = Math.max(0, Math.min(1, from + (v - from) * k)); } catch (e) { } if (k >= 1) clearInterval(fadeT); }, 16); }
function tick() {
  cancelAnimationFrame(raf);
  const loop = () => {
    if (!pl.active) return;
    const it = pl.items[pl.i]; if (!it) return;
    const t = au.currentTime;
    if (it.t1 != null && t >= it.t1 - 0.07 && !it.fading && !au.paused) { it.fading = true; fadeTo(0, 60); }
    if (it.t1 != null && t >= it.t1 && !au.paused) { au.pause(); it.fading = false; return advance(); }
    if (!it.w && !it.basm && pl.onWord && !au.paused) {
      const ms = t * 1000, arr = WT[it.g]; let w = -1;
      for (let k = 0; k < arr.length; k += 2) if (ms >= arr[k] - 40 && ms < arr[k + 1] + 40) { w = k / 2 + 1; break; }
      if (w > 0 && w !== lastW) { lastW = w; pl.onWord(it.g, w); }
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}
function advance() {
  const it = pl.items[pl.i]; if (!it) return;
  pl.c++;
  if (pl.c < (it.rep || pl.rep)) return playCur();
  pl.c = 0; pl.i++; playCur();
}
au.addEventListener('ended', () => { if (pl.active) advance(); });
au.addEventListener('error', () => {
  if (!pl.active || !curSrc) return;
  const it = pl.items[pl.i]; if (it && !it.remote && !remote) { it.remote = true; curSrc = ''; return playCur(); } // احتياطي: نفس صوت الحصري من everyayah
  toast('تعذّر تحميل الصوت — تأكد من اتصالك بالإنترنت');
  stop();
});
function finish() { const cb = pl.onEnd; stop(); cb && cb(); }
function stop() {
  cancelAnimationFrame(raf);
  pl.active = false; au.pause(); au.removeAttribute('src'); curSrc = ''; au.load(); $('#player').hidden = true;
  $$('.on.v,.w.now').forEach(e => e.classList.remove('on', 'now')); $$('.mimg .hl:not(.hid):not(.pos)').forEach(e => e.remove());
  pl.onStep = pl.onWord = null;
}
function setIcon(playing) { $('#pIcon').innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 4l13 8-13 8z"/>'; }
$('#pPlay').onclick = () => { if (au.paused) { au.play().catch(() => { }); setIcon(true); tick(); } else { au.pause(); setIcon(false); } };
$('#pStop').onclick = stop;
function stepAyah(d) {
  const it = pl.items[pl.i]; let g = it && it.g >= 0 ? it.g : (st.pos ? st.pos.g : 0);
  g = Math.min(V.length - 1, Math.max(0, g + d));
  const root = $('.view.on .qtext');
  playQueue([{ g }], { title: 'تلاوة الآية', onStep: x => markVerse(root, x), onWord: root ? (gg, w) => markNow(root, gg, w) : null });
  const m = $('#ayahM'); if (!m.hidden) openAyah(g);
}
$('#pNext').onclick = () => stepAyah(1);
$('#pPrev').onclick = () => stepAyah(-1);

const verseItems = (from, to, withBasm = true) => {
  const out = [];
  for (let i = from; i <= to; i++) {
    const [s, a] = V[i];
    if (withBasm && a === 1 && s !== 1 && s !== 9) out.push({ basm: true, rep: 1, g: -1 });
    out.push({ g: i });
  }
  return out;
};
const wordItems = (from, to) => {
  const out = [];
  for (let i = from; i <= to; i++) V[i][2].split(' ').forEach((_, k) => out.push({ g: i, w: k + 1 }));
  return out;
};

/* ---------- المايك: نطقك صح ولا غلط ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listen() {
  return new Promise((res, rej) => {
    if (!SR) return rej('nosr');
    const r = new SR(); r.lang = 'ar-SA'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
    let got = false;
    r.onresult = e => { got = true; res([...e.results[0]].map(x => x.transcript)); };
    r.onerror = e => { if (!got) rej(e.error || 'err'); };
    r.onend = () => { if (!got) rej('no-speech'); };
    try { r.start(); } catch (e) { rej('busy'); }
    setTimeout(() => { if (!got) { try { r.abort(); } catch (e) { } rej('no-speech'); } }, 9000);
  });
}
const micErr = e => e === 'nosr' ? 'المتصفح ده مش بيدعم التعرّف على الصوت. استخدم Google Chrome على الموبايل أو الكمبيوتر.'
  : e === 'not-allowed' || e === 'service-not-allowed' ? 'لازم تسمح للموقع يستخدم المايك (من علامة القفل جنب الرابط).'
  : e === 'no-speech' ? 'ما سمعتكش 🙂 دوس تاني وقول الكلمة بصوت واضح.'
  : e === 'network' ? 'التعرّف على الصوت محتاج إنترنت.' : 'حصلت مشكلة في المايك، جرّب تاني.';
const skel = s => s.normalize('NFC').replace(/و\u0670/g, '').replace(/[\u0670\u064B-\u065F\u06D6-\u06ED\u0640\u08F0-\u08F2]/g, '')
  .replace(/[ٱأإآءؤئا]/g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A ]/g, '').replace(/\s+/g, ' ').trim();
function lev(a, b) { const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n); let p = Array.from({ length: n + 1 }, (_, j) => j); for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
const sim = (a, b) => { a = skel(a); b = skel(b); if (!a && !b) return 1; return 1 - lev(a, b) / Math.max(a.length, b.length); };
function judgeWord(target, alts) {
  let best = 0, heard = alts[0] || '';
  for (const t of alts) { const cands = [t, ...t.split(/\s+/)]; for (const c of cands) { const x = sim(target, c); if (x > best) { best = x; heard = c; } } }
  return { score: best, heard, ok: best >= 0.8, near: best >= 0.5 };
}
function judgeAyah(g, alts) {
  const words = V[g][2].split(' ');
  let bestRes = null;
  for (const t of alts) {
    const heard = t.split(/\s+/).filter(Boolean); let j = 0; const res = words.map(w => {
      for (let k = j; k < Math.min(heard.length, j + 3); k++) if (sim(w, heard[k]) >= 0.7) { j = k + 1; return true; }
      return false;
    });
    const n = res.filter(Boolean).length; if (!bestRes || n > bestRes.n) bestRes = { n, res, text: t };
  }
  return bestRes;
}
/* شرح نطق الكلمة حرف حرف */
const LNAME = { 'ا': 'ألف', 'ب': 'باء', 'ت': 'تاء', 'ث': 'ثاء', 'ج': 'جيم', 'ح': 'حاء', 'خ': 'خاء', 'د': 'دال', 'ذ': 'ذال', 'ر': 'راء', 'ز': 'زاي', 'س': 'سين', 'ش': 'شين', 'ص': 'صاد', 'ض': 'ضاد', 'ط': 'طاء', 'ظ': 'ظاء', 'ع': 'عين', 'غ': 'غين', 'ف': 'فاء', 'ق': 'قاف', 'ك': 'كاف', 'ل': 'لام', 'م': 'ميم', 'ن': 'نون', 'ه': 'هاء', 'و': 'واو', 'ي': 'ياء', 'ى': 'ألف', 'ة': 'تاء مربوطة', 'ء': 'همزة', 'أ': 'همزة', 'إ': 'همزة', 'ؤ': 'همزة', 'ئ': 'همزة', 'آ': 'همزة ممدودة', 'ٱ': 'همزة وصل' };
function breakdown(word) {
  const w = word.replace(/[\u06D6-\u06DC\u06DE\u06E9]/g, '');
  const parts = []; let cur = null;
  for (const ch of w) { if (LNAME[ch]) { cur && parts.push(cur); cur = { b: ch, m: '' }; } else if (cur) cur.m += ch; }
  cur && parts.push(cur);
  return parts.map((p, i) => {
    const m = p.m, prev = parts[i - 1], next = parts[i + 1];
    let d;
    if (p.b === 'ٱ') d = i === 0 ? 'همزة وصل: بتتنطق «أَ» لو بدأت بيها، وبتسقط لو وصلت الكلام' : 'همزة وصل: ما بتتنطقش';
    else if (/\u0651/.test(m)) d = `${LNAME[p.b]} مشدّدة: بتتنطق مرتين (ساكنة ثم ${/\u064E/.test(m) ? 'مفتوحة' : /\u0650/.test(m) ? 'مكسورة' : /\u064F/.test(m) ? 'مضمومة' : 'متحركة'})`;
    else if (/[\u064B\u0657\u08F0]/.test(m)) d = `${LNAME[p.b]} بتنوين فتح: «${p.b}َنْ»`;
    else if (/[\u064D\u0656\u08F2]/.test(m)) d = `${LNAME[p.b]} بتنوين كسر: «${p.b}ِنْ»`;
    else if (/[\u064C\u065E\u08F1]/.test(m)) d = `${LNAME[p.b]} بتنوين ضم: «${p.b}ُنْ»`;
    else if (/\u064E/.test(m)) d = `${LNAME[p.b]} مفتوحة${/\u0670/.test(m) ? ' وبعدها مدّ (ألف صغيرة) حركتين' : ''}`;
    else if (/\u0650/.test(m)) d = `${LNAME[p.b]} مكسورة`;
    else if (/\u064F/.test(m)) d = `${LNAME[p.b]} مضمومة`;
    else if (/[\u0652\u06E1]/.test(m)) d = `${LNAME[p.b]} ساكنة${'قطبجد'.includes(p.b) ? ' — فيها قلقلة (اهتزاز خفيف)' : ''}`;
    else if (/\u0653/.test(m) || p.b === 'آ') d = `${LNAME[p.b]} عليها مدّ طويل (٤–٦ حركات)`;
    else if (p.b === 'ا' && prev && /\u064E/.test(prev.m)) d = 'ألف مدّ: طوّل الفتحة حركتين';
    else if (p.b === 'و' && prev && /\u064F/.test(prev.m)) d = 'واو مدّ: طوّل الضمة حركتين';
    else if ((p.b === 'ي' || p.b === 'ى') && prev && /\u0650/.test(prev.m)) d = 'ياء مدّ: طوّل الكسرة حركتين';
    else if (next && /\u0651/.test(next.m)) d = `${LNAME[p.b]} ما بتتنطقش (بتدخل في الحرف المشدّد اللي بعدها)`;
    else if (p.b === 'ا' || p.b === 'ى') d = 'ألف ما بتتنطقش هنا';
    else d = `${LNAME[p.b]} ${i === parts.length - 1 ? 'آخر الكلمة' : 'ساكنة'}`;
    return [p.b + m, d];
  });
}

/* ---------- Quran text rendering ---------- */
const BASM = V[0][2];
const firstHint = w => { const m = w.match(/^[^\u0621-\u064A\u0671]*[\u0621-\u064A\u0671][\u064B-\u065F\u0670\u06D6-\u06ED]*/); return (m ? m[0] : w.slice(0, 1)) + 'ـ'; };
function renderText(p) {
  const [a, b] = P[p - 1]; let h = '';
  const last = st.pos && st.pos.g;
  for (let i = a; i <= b; i++) {
    const [s, n, t] = V[i];
    if (n === 1) {
      h += `<span class="sh">سورة ${surahName(s)}</span>`;
      if (s !== 1 && s !== 9) h += `<span class="bs">${BASM}</span>`;
    }
    h += `<span class="v${i === last ? ' last' : ''}" data-g="${i}">` + t.split(' ').map((w, k) => `<span class="w" data-g="${i}" data-w="${k + 1}"><span class="t">${w}</span><span class="h">${firstHint(w)}</span></span>`).join(' ') + ` <span class="ae" data-g="${i}" title="استمع للآية">${ar(n)}</span><button class="tf" data-g="${i}" aria-label="تفسير الآية ${ar(n)}">تفسير</button></span> `;
  }
  return h;
}
function bindText(root, ctx) {
  root.addEventListener('click', e => {
    const w = e.target.closest('.w'), ae = e.target.closest('.ae'), tf = e.target.closest('.tf');
    if (tf) return openAyah(+tf.dataset.g);
    if (w) {
      const g = +w.dataset.g, n = +w.dataset.w;
      if ((root.classList.contains('hint') || root.classList.contains('hide')) && !w.classList.contains('shown')) w.classList.add('shown');
      select(g, n, st.tapMode || 'w', root, ctx);
    } else if (ae) select(+ae.dataset.g, 1, 'a', root, ctx);
  });
}
function markVerse(root, it) {
  $$('.v.on').forEach(e => e.classList.remove('on')); $$('.w.now').forEach(e => e.classList.remove('now'));
  const el = root && root.querySelector(`.v[data-g="${it.g}"]`); if (el) { el.classList.add('on'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  drawHl(it.g);
}
function markNow(root, g, w) {
  root.querySelectorAll('.w.now').forEach(e => e.classList.remove('now'));
  const el = root.querySelector(`.w[data-g="${g}"][data-w="${w}"]`); if (el) el.classList.add('now');
}
function markWord(root, it) {
  $$('.w.now').forEach(e => e.classList.remove('now')); $$('.v.on').forEach(e => e.classList.remove('on'));
  const el = root && root.querySelector(`.w[data-g="${it.g}"][data-w="${it.w}"]`); if (el) { el.classList.add('now'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  drawHl(it.g);
}

/* الجملة = الكلام بين علامات الوقف داخل الآية */
const WAQF = /[\u06D6-\u06DC]/;
function sentenceRange(g, n) {
  const ws = V[g][2].split(' '); let a = n, b = n;
  while (a > 1 && !WAQF.test(ws[a - 2])) a--;
  while (b < ws.length && !WAQF.test(ws[b - 1])) b++;
  return [a, b];
}
function playSentence(g, n, root) {
  const [a, b] = sentenceRange(g, n);
  root.querySelectorAll('.w.now,.w.sen').forEach(e => e.classList.remove('now', 'sen'));
  for (let k = a; k <= b; k++) { const el = root.querySelector(`.w[data-g="${g}"][data-w="${k}"]`); if (el) el.classList.add('sen'); }
  playQueue([{ g, w: a, w2: b }], { title: 'الجملة — الحصري', onEnd: () => root.querySelectorAll('.w.sen').forEach(e => e.classList.remove('sen')) });
}
const tapBar = () => `<div class="seg tapm" role="group" aria-label="لما أدوس على الكلام">
  <span class="lbl">لما أدوس:</span>${[['w', 'كلمة'], ['s', 'جملة'], ['a', 'آية']].map(([k, l]) => `<button class="chip ${st.tapMode === k ? 'on' : ''}" data-tap="${k}">${l}</button>`).join('')}</div>`;
const bindTap = (root, rerender) => root.querySelectorAll('[data-tap]').forEach(b => b.onclick = () => { st.tapMode = b.dataset.tap; save(); rerender(); });

/* ---------- صوت مصري بيقرا الشرح ---------- */
let egVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  egVoice = vs.find(v => /ar[-_]EG/i.test(v.lang) && /natural|online/i.test(v.name)) || vs.find(v => /ar[-_]EG/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang) && /natural|online|google/i.test(v.name)) || vs.find(v => /^ar/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
let speakingBtn = null;
function sayEg(text, btn, done) {
  if (!('speechSynthesis' in window)) return toast('المتصفح ده مش بيدعم القراية بالصوت');
  if (speakingBtn === btn && speechSynthesis.speaking) { speechSynthesis.cancel(); btn.classList.remove('on'); speakingBtn = null; return; }
  speechSynthesis.cancel(); if (pl.active) stop(); pickVoice();
  if (!egVoice) { toast('جهازك مفيهوش صوت عربي. افتح الموقع من Microsoft Edge عشان تسمع صوت مصري.'); return; }
  const parts = text.replace(/[«»()]/g, '').split(/(?<=[.؟!:،])\s+/).filter(Boolean);
  if (speakingBtn) speakingBtn.classList.remove('on');
  speakingBtn = btn; btn && btn.classList.add('on');
  parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.voice = egVoice; u.lang = egVoice.lang; u.rate = 0.92; u.pitch = 1; if (i === parts.length - 1) u.onend = () => { btn && btn.classList.remove('on'); speakingBtn = null; done && done(); }; speechSynthesis.speak(u); });
  if (!/EG/i.test(egVoice.lang) && !st.egTip) { st.egTip = 1; save(); toast('ده صوت عربي عام. لصوت مصري طبيعي افتح الموقع من متصفح Microsoft Edge.'); }
}
const EG = window.TAFSIR_EG || {}, PEG = window.PAGE_EG || {};
const egOf = g => EG[V[g][0] + ':' + V[g][1]];

/* ---------- مكانك: آية + كلمة/جملة، ومحفوظ دايمًا ---------- */
const MODE_N = { w: 'الكلمة', s: 'الجملة', a: 'الآية' };
const selText = pos => { const ws = V[pos.g][2].split(' '); return pos.m === 'a' || !pos.a ? V[pos.g][2] : ws.slice(pos.a - 1, pos.b).join(' '); };
function setPos(g, a, b, m) {
  st.pos = { g, a: a || null, b: b || a || null, m: m || (a ? (b && b !== a ? 's' : 'w') : 'a'), t: Date.now() }; save(); paintPos();
}
function paintPos() {
  $$('.v.last').forEach(e => e.classList.remove('last')); $$('.w.mk').forEach(e => e.classList.remove('mk'));
  $$('.mimg .hl.pos').forEach(e => e.remove());
  if (!st.pos) return;
  const { g, a, b, m } = st.pos;
  $$(`.view.on .v[data-g="${g}"]`).forEach(e => e.classList.add('last'));
  if (m !== 'a' && a) for (let k = a; k <= b; k++) $$(`.view.on .w[data-g="${g}"][data-w="${k}"]`).forEach(e => e.classList.add('mk'));
  drawHl(g, 'pos');
}
const REPS = [1, 3, 5, 7, 10, 999];
const repLbl = n => n === 999 ? '∞' : ar(n) + '×';
let sel = null; // {g,a,b,m,root,ctx}
// ctx.goTo(g): لو الآية في صفحة تانية، افتح الصفحة دي ورجّع النص الجديد
function select(g, n, m, root, ctx, autoplay = true) {
  const len = V[g][2].split(' ').length;
  let a = n || 1, b = a;
  if (m === 's') [a, b] = sentenceRange(g, a);
  if (m === 'a') { a = 1; b = len; }
  sel = { g, a, b, m, root, ctx };
  setPos(g, m === 'a' ? null : a, m === 'a' ? null : b, m);
  showSelBar();
  if (autoplay) playSel();
}
function playSel(rate) {
  const { g, a, b, m, root } = sel;
  const it = m === 'a' ? { g } : { g, w: a, w2: b };
  playQueue([it], {
    title: (m === 'a' ? 'الآية' : m === 's' ? 'الجملة' : 'الكلمة') + ' — الحصري', rep: st.selRep || 1, rate,
    onStep: () => {
      if (!root) return drawHl(g);
      root.querySelectorAll('.w.now,.w.sen').forEach(e => e.classList.remove('now', 'sen'));
      if (m === 'a') return markVerse(root, { g });
      for (let k = a; k <= b; k++) { const el = root.querySelector(`.w[data-g="${g}"][data-w="${k}"]`); if (el) el.classList.add(m === 's' ? 'sen' : 'now'); }
      drawHl(g);
    },
    onWord: root && m === 'a' ? (gg, w) => markNow(root, gg, w) : null,
    onEnd: () => root && root.querySelectorAll('.w.sen').forEach(e => e.classList.remove('sen'))
  });
}
// التالي / السابق: كلمة أو جملة أو آية
function stepSel(d) {
  let { g, a, b, m } = sel;
  const len = x => V[x][2].split(' ').length;
  if (m === 'a') g += d;
  else if (d > 0) { if (b < len(g)) a = b + 1; else { g++; a = 1; } }
  else { if (a > 1) a = m === 's' ? sentenceRange(g, a - 1)[0] : a - 1; else { g--; if (g >= 0) a = m === 's' ? sentenceRange(g, len(g))[0] : len(g); } }
  if (g < 0 || g >= V.length) return toast(d > 0 ? 'دي آخر آية في المصحف' : 'دي أول آية في المصحف');
  const root = sel.ctx && sel.ctx.goTo ? sel.ctx.goTo(g) : sel.root;
  select(g, a, m, root, sel.ctx);
}
function showSelBar() {
  const { g, a, b, m } = sel; const [su, ay] = V[g];
  const text = selText({ g, a, b, m });
  const bar = $('#wbar');
  const lastG = Math.min(V.length - 1, g + 30);
  const unit = m === 'a' ? 'الآية' : m === 's' ? 'الجملة' : 'الكلمة';
  bar.innerHTML = `<div class="wb-top"><span class="wb-lbl">📌 ${MODE_N[m]} — ${surahName(su)} آية ${ar(ay)}${m === 'w' ? ` — كلمة ${ar(a)}` : ''}</span><button class="icon-btn" id="wbX" aria-label="إغلاق">✕</button></div>
    <b class="wb-word ${m !== 'w' ? 'long' : ''}">${text}</b>
    <div class="row gap wb-acts">
      <button class="btn" id="wbAgain">🔊 اسمع</button>
      <button class="btn ghost" id="wbSlow">🐢 ببطء</button>
      <button class="btn ghost" id="wbFace">👄 شوف البُق</button>
      <button class="btn gold" id="wbMic">🎤 قولها انت</button>
      <button class="btn ghost" id="wbTf">تفسير</button>
    </div>
    <div class="wb-rep"><span>كرّر ${unit}:</span>${REPS.map(n => `<button class="chip ${(st.selRep || 1) === n ? 'on' : ''}" data-r="${n}">${repLbl(n)}</button>`).join('')}</div>
    ${m === 'a' ? `<div class="wb-rep"><span>كرّر من الآية دي لحد:</span><select id="wbTo">${Array.from({ length: lastG - g + 1 }, (_, k) => g + k).filter(x => V[x][0] === su).map(x => `<option value="${x}">آية ${ar(V[x][1])}</option>`).join('')}</select><button class="btn ghost" id="wbRange">ابدأ</button></div>` : ''}
    <div class="row gap wb-nav"><button class="btn ghost" id="wbPrev">→ ${unit} اللي قبلها</button><button class="btn" id="wbNext">${unit} اللي بعدها ←</button></div>
    <div id="wbRes"></div>`;
  bar.hidden = false;
  $('#wbX').onclick = () => { bar.hidden = true; };
  $('#wbAgain').onclick = () => playSel();
  $('#wbSlow').onclick = () => playSel(0.7);
  $('#wbFace').onclick = () => openMirror(g, m === 'a' ? null : a, m === 'a' ? null : b);
  $('#wbTf').onclick = () => openAyah(g);
  $('#wbMic').onclick = () => micWord(text, $('#wbRes'), () => playSel(0.7));
  bar.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { st.selRep = +x.dataset.r; save(); showSelBar(); playSel(); });
  $('#wbPrev').onclick = () => stepSel(-1);
  $('#wbNext').onclick = () => stepSel(1);
  const rg = $('#wbRange'); if (rg) rg.onclick = () => {
    const to = +$('#wbTo').value, root = sel.root, rep = st.selRep || 1;
    // كل الآيات من هنا لحد الآية المختارة، والمجموعة كلها تتكرر
    const items = []; for (let c = 0; c < rep; c++) for (let x = g; x <= to; x++) items.push({ g: x, rep: 1 });
    playQueue(items, { title: `تكرار من آية ${ar(V[g][1])} لآية ${ar(V[to][1])}`, onStep: it => root ? markVerse(root, it) : drawHl(it.g), onWord: root ? (gg, w) => markNow(root, gg, w) : null });
  };
}
// للتوافق: تشغيل كلمة من أماكن تانية
function playWord(g, n, root, rate) { select(g, n, 'w', root, sel && sel.ctx, false); playSel(rate); }

/* ---------- مرآة النطق: وش بيتحرك ببطء مع صوت الحصري ---------- */
const mirrorBox = id => `<div class="mirror" id="${id}"><div class="mface">${MOUTH.mouthSVG(id + 'f')}<div class="mcap" aria-live="polite"></div></div><div class="mside"><div class="msyl"></div><div class="mhint">دوس «شغّل» وبص على البق وهو بيتحرك مع صوت الشيخ.</div></div></div>`;
function mirrorTL(g, a, b) {
  const ws = V[g][2].split(' '); const out = [];
  const from = a || 1, to = b || ws.length;
  for (let k = from; k <= to; k++) {
    const segs = MOUTH.segment(ws[k - 1]); if (!segs.length) continue;
    const [t0, t1] = wordTime(g, k);
    out.push({ i: k, t0: t0 / 1000, t1: t1 / 1000, segs, kf: MOUTH.plan(segs), text: ws[k - 1] });
  }
  return out;
}
function runMirror(box, g, a, b, rate, rep = 1) {
  const tl = mirrorTL(g, a, b);
  box.querySelector('.msyl').innerHTML = MOUTH.sylRow(tl);
  MOUTH.drawMouth(box.querySelector('svg.face'), MOUTH.VIS.rest);
  playQueue([a ? { g, w: a, w2: b, rep } : { g, rep }], { title: 'مرآة النطق — الحصري ببطء', rate, noSave: true });
  MOUTH.startMirror(box, tl, au);
}
function openMirror(g, a, b) {
  const m = $('#mirM'); $('#wbar').hidden = true;
  const ws = V[g][2].split(' ');
  const text = a ? ws.slice(a - 1, b).join(' ') : V[g][2];
  const spell = (a ? ws.slice(a - 1, b) : ws).map(w => MOUTH.egSpell(w)).join('  ·  ');
  m.querySelector('.sheet').innerHTML = `<div class="sheet-h"><h2>👄 مرآة النطق</h2><button class="icon-btn" data-close aria-label="إغلاق">✕</button></div>
    <p class="qw mirror-t">${text}</p>
    ${mirrorBox('mm')}
    <div class="row gap" style="margin-top:12px"><span class="lbl">السرعة:</span>
      ${[[0.5, 'بطيء جدًا'], [0.65, 'بطيء'], [0.85, 'قريب من العادي']].map(([r, l]) => `<button class="chip ${r === (st.mrate || 0.5) ? 'on' : ''}" data-mr="${r}">${l}</button>`).join('')}
      <button class="btn gold" id="mmPlay">▶ شغّل تاني</button></div>
    <h3>تتنطق إزاي؟ مقطع مقطع</h3><p class="eg-spell qw">${spell}</p>
    <p class="note">قسّمنالك الكلام لمقاطع. المقطع اللي الشيخ بيقوله دلوقتي بيتلوّن، وجنب البق مكتوب بالمصري تعمل إيه بشفايفك ولسانك. ردّد ورا الشيخ وانت باصص على البق.</p>`;
  m.hidden = false;
  const box = $('#mm');
  const go = () => runMirror(box, g, a, b, st.mrate || 0.5);
  m.querySelectorAll('[data-mr]').forEach(x => x.onclick = () => { st.mrate = +x.dataset.mr; save(); m.querySelectorAll('[data-mr]').forEach(y => y.classList.toggle('on', y === x)); go(); });
  $('#mmPlay').onclick = go;
  go();
}
$('#mirM').addEventListener('click', e => { if (e.target.id === 'mirM' || e.target.closest('[data-close]')) { $('#mirM').hidden = true; MOUTH.stopMirror(); stop(); if (sel && $('.view.on #wbar, .view.on .qtext')) $('#wbar').hidden = false; } });

async function micWord(word, out, replaySlow) {
  if (pl.active) stop();
  out.innerHTML = '<p class="listening">🎤 بسمعك… قول الكلمة دلوقتي</p>';
  let alts;
  try { alts = await listen(); } catch (e) { out.innerHTML = `<p class="res bad">${micErr(e)}</p>`; return; }
  const r = judgeWord(word, alts);
  const bd = breakdown(word);
  out.innerHTML = r.ok
    ? `<p class="res ok">✓ صح! نطقتها كويس ما شاء الله.</p><p class="note">اللي سمعته: «${esc(r.heard)}»</p>`
    : `<p class="res ${r.near ? 'near' : 'bad'}">${r.near ? '≈ قريب، بس محتاج تظبطها' : '✗ مش مظبوطة'}</p>
       <p class="note">اللي سمعته منك: «${esc(r.heard)}» — والصح: «${word}»</p>
       <h4>تقولها صح إزاي؟ حرف حرف:</h4>
       <ol class="bd">${bd.map(([c, d]) => `<li><b>${c}</b><span>${d}</span></li>`).join('')}</ol>
       <button class="btn ghost" id="wbHear">اسمع الحصري ببطء وردّد وراه</button>`;
  const h = out.querySelector('#wbHear'); if (h) h.onclick = replaySlow;
}

/* ---------- نافذة الآية: التفسير + سمّع الآية ---------- */
function tafsirOf(g) {
  if (TF[g]) return { text: TF[g], from: g };
  let k = g; while (k > 0 && !TF[k] && V[k - 1][0] === V[g][0]) k--;
  return { text: TF[k] || '', from: k };
}
function openAyah(g) {
  const [s, n, t] = V[g]; const info = SI[s - 1]; const tf = tafsirOf(g); const eg = egOf(g);
  const pgN = pageOf[g], pe = PEG[pgN];
  const m = $('#ayahM');
  m.querySelector('.sheet').innerHTML = `
    <div class="sheet-h"><h2>سورة ${surahName(s)} — آية ${ar(n)}</h2><button class="icon-btn" data-close aria-label="إغلاق">✕</button></div>
    <div class="qtext small" id="aText">${t.split(' ').map((w, k) => `<span class="w" data-g="${g}" data-w="${k + 1}"><span class="t">${w}</span></span>`).join(' ')} <span class="ae">${ar(n)}</span></div>
    <div class="row gap"><button class="btn" id="aPlay">🔊 اسمع الآية (الحصري)</button><button class="btn gold" id="aMic">🎤 سمّع الآية</button><button class="btn ghost" id="aFace">👄 شوف البُق وهو بيقراها ببطء</button></div>
    <div id="aRes"></div>
    <section class="tafs eg">
      <div class="row gap" style="justify-content:space-between"><h3>معناها بالمصري</h3>${eg ? '<button class="btn ghost say" id="aSay">🔊 اسمع الشرح</button>' : ''}</div>
      ${eg ? `<p class="egt">${esc(eg)}</p>` : `<p>${esc(tf.text)}</p><p class="note">الشرح بالمصري للآية دي لسه بيتكتب. هنا التفسير الميسّر بالفصحى.</p>`}
      ${eg && pe ? `<p class="goal">🎯 ${esc(pe[1])}</p>` : ''}
    </section>
    ${eg ? `<details class="tafs"><summary>التفسير بالفصحى (التفسير الميسّر)</summary><p>${esc(tf.text)}</p>${tf.from !== g ? `<p class="note">التفسير ده بيشرح الآيات من ${ar(V[tf.from][1])} لحد ${ar(n)} مع بعض.</p>` : ''}</details>` : (tf.from !== g ? `<p class="note">التفسير ده بيشرح الآيات من ${ar(V[tf.from][1])} لحد ${ar(n)} مع بعض.</p>` : '')}
    <section class="tafs"><h3>السورة دي نزلت فين وإمتى؟</h3><p><b>${info[2]}</b></p><p>${esc(info[3])}</p></section>
    <div class="row gap navx">
      <button class="btn ghost" id="aPrev" ${g === 0 ? 'disabled' : ''}>→ الآية اللي قبلها</button>
      <button class="btn ghost" id="aPage">📖 تفسير الصفحة كلها</button>
      <button class="btn" id="aNext" ${g === V.length - 1 ? 'disabled' : ''}>الآية اللي بعدها ←</button>
    </div>`;
  m.hidden = false; m.querySelector('.sheet').scrollTop = 0;
  const box = $('#aText');
  box.addEventListener('click', e => { const w = e.target.closest('.w'); if (!w) return; select(g, +w.dataset.w, st.tapMode === 'a' ? 'w' : (st.tapMode || 'w'), box, null); });
  $('#aFace').onclick = () => openMirror(g);
  $('#aPlay').onclick = () => playQueue([{ g }], { title: 'تلاوة الآية', onWord: (gg, w) => markNow(box, gg, w), onEnd: () => box.querySelectorAll('.now').forEach(x => x.classList.remove('now')) });
  const sy = $('#aSay'); if (sy) sy.onclick = () => sayEg(eg, sy);
  $('#aPrev').onclick = () => { speechSynthesis && speechSynthesis.cancel(); openAyah(g - 1); };
  $('#aNext').onclick = () => { speechSynthesis && speechSynthesis.cancel(); openAyah(g + 1); };
  $('#aPage').onclick = () => openPage(pgN);
  $('#aMic').onclick = async () => {
    if (pl.active) stop();
    const out = $('#aRes'); out.innerHTML = '<p class="listening">🎤 بسمعك… اقرا الآية من حفظك</p>';
    let alts; try { alts = await listen(); } catch (e) { out.innerHTML = `<p class="res bad">${micErr(e)}</p>`; return; }
    const r = judgeAyah(g, alts); const tot = r.res.length;
    box.querySelectorAll('.w').forEach((el, i) => { el.classList.remove('okw', 'badw'); el.classList.add(r.res[i] ? 'okw' : 'badw'); });
    out.innerHTML = `<p class="res ${r.n === tot ? 'ok' : r.n >= tot * 0.7 ? 'near' : 'bad'}">${r.n === tot ? '✓ ممتاز! قريتها كاملة صح' : `قريت ${ar(r.n)} كلمة صح من ${ar(tot)}`}</p><p class="note">الكلمات اللي باللون الأحمر فاتتك أو ما اتسمعتش كويس. دوس عليها تسمعها.</p>`;
  };
}
/* تفسير الصفحة كلها */
function openPage(p) {
  const [a, b] = P[p - 1]; const pe = PEG[p];
  const m = $('#ayahM');
  let list = '';
  for (let i = a; i <= b; i++) { const eg = egOf(i); const tf = tafsirOf(i); list += `<li><button class="lnk" data-g="${i}"><b>${surahName(V[i][0])} ${ar(V[i][1])}</b></button> ${esc(eg || (tf.from === i ? tf.text : '(تفسيرها مع اللي قبلها)'))}</li>`; }
  m.querySelector('.sheet').innerHTML = `
    <div class="sheet-h"><h2>تفسير صفحة ${ar(p)} — ${pageTitle(p)}</h2><button class="icon-btn" data-close aria-label="إغلاق">✕</button></div>
    ${pe ? `<section class="tafs eg"><div class="row gap" style="justify-content:space-between"><h3>الصفحة دي بتقول إيه؟</h3><button class="btn ghost say" id="pSay">🔊 اسمع الشرح</button></div><p class="egt">${esc(pe[0])}</p><p class="goal">🎯 ${esc(pe[1])}</p></section>`
      : `<p class="note">ملخص الصفحة دي بالمصري لسه بيتكتب. تحت التفسير الميسّر لكل آية في الصفحة.</p>`}
    <section class="tafs"><h3>آية آية</h3><ol class="plist">${list}</ol></section>
    <div class="row gap navx"><button class="btn ghost" id="ppPrev" ${p === 1 ? 'disabled' : ''}>→ الصفحة اللي قبلها</button><button class="btn" id="ppNext" ${p === NP ? 'disabled' : ''}>الصفحة اللي بعدها ←</button></div>`;
  m.hidden = false; m.querySelector('.sheet').scrollTop = 0;
  const ps = $('#pSay'); if (ps) ps.onclick = () => sayEg(pe[0] + ' ' + pe[1], ps);
  m.querySelectorAll('.lnk').forEach(x => x.onclick = () => openAyah(+x.dataset.g));
  $('#ppPrev').onclick = () => openPage(p - 1); $('#ppNext').onclick = () => openPage(p + 1);
}
document.addEventListener('click', e => { const m = e.target.closest('.modal'); if (m && m.id === 'ayahM' && (e.target === m || e.target.closest('[data-close]'))) { m.hidden = true; if ('speechSynthesis' in window) speechSynthesis.cancel(); } });

/* ---------- Mushaf image with ayah overlay ---------- */
const IMG_W = 910, IMG_H = 1287, L0 = 148, LH = 68.65, XL = 118 / IMG_W, XR = 792 / IMG_W, MW = 0.026;
let curImgPage = 0;
function imgHTML(p) { return `<div class="mimg${p <= 2 ? ' color' : ''}" data-p="${p}"><img src="mushaf/${p3(p)}.webp" alt="صفحة ${ar(p)} من المصحف" draggable="false"></div>`; }
function segs(p, k) { // k: index of ayah within page
  const m = MK[p - 1]; if (!m || !m.length) return [];
  const prev = k > 0 ? m[k - 1] : [0, XR + MW];
  const end = m[k] || [14, XL];
  const out = [];
  const add = (L, x1, x2) => { if (x2 - x1 > 0.005) out.push([L, x1, x2]); };
  if (prev[0] === end[0]) add(end[0], end[1] - MW, prev[1] - MW);
  else {
    add(prev[0], XL, prev[1] - MW);
    for (let L = prev[0] + 1; L < end[0]; L++) add(L, XL, XR);
    add(end[0], end[1] - MW, XR);
  }
  return out;
}
function drawHl(g, cls = '') {
  const box = $('.view.on .mimg'); if (!box) return;
  const p = +box.dataset.p; const [a, b] = P[p - 1];
  if (!cls) box.querySelectorAll('.hl:not(.hid):not(.pos)').forEach(e => e.remove());
  if (g < a || g > b) return;
  for (const [L, x1, x2] of segs(p, g - a)) {
    const d = document.createElement('i'); d.className = 'hl ' + cls;
    d.style.cssText = `top:${(L0 + LH * L) / IMG_H * 100}%;height:${LH / IMG_H * 100}%;left:${x1 * 100}%;width:${(x2 - x1) * 100}%`;
    box.appendChild(d);
  }
}
function ayahAt(p, ev, box) {
  const r = box.getBoundingClientRect();
  const xn = (ev.clientX - r.left) / r.width, yp = (ev.clientY - r.top) / r.height * IMG_H;
  const [a, b] = P[p - 1]; const m = MK[p - 1];
  if (!m || !m.length) return a;
  const L = Math.round((yp - L0 - LH / 2) / LH);
  for (let k = 0; k < m.length; k++) if (m[k][0] > L || (m[k][0] === L && m[k][1] - MW <= xn)) return a + k;
  return b + 1 < V.length ? b + 1 : b;
}
function bindImg(box, onAyah) {
  box.addEventListener('click', e => { const p = +box.dataset.p; onAyah(ayahAt(p, e, box)); });
}

/* ---------- router ---------- */
const views = ['home', 'hifz', 'mushaf', 'letters', 'adhkar', 'wudu', 'ask'];
function route() {
  let v = location.hash.slice(1); if (!views.includes(v)) v = 'home';
  if (pl.active) stop();
  $('#wbar').hidden = true; MOUTH.stopMirror(); if ('speechSynthesis' in window) speechSynthesis.cancel();
  st.view = v; save();
  $$('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v));
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  ({ home: renderHome, hifz: renderHifz, mushaf: renderMushaf, letters: renderLetters, adhkar: renderAdhkar, wudu: () => window.renderWudu(), ask: () => window.renderAsk() })[v]();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };

/* ---------- HOME ---------- */
function partOfDay() { const h = new Date().getHours(); return h < 4 ? 'e' : h < 15 ? 'm' : 'e'; }
function renderHome() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const { list, done } = todayPages(); const p = list[0] || 1;
  const memN = Object.keys(st.mem).length, rev = dueReviews().length;
  const h = new Date().getHours();
  const greet = h < 12 ? 'صباح الخير' : h < 18 ? 'مساء الخير' : 'مساء النور';
  $('#v-home').innerHTML = `
  <div class="band"><div class="wrap hero">
    <div>
      <p class="mute">${greet} — ${new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1>${done ? 'أتممت ورد اليوم <span>بارك الله فيك</span>' : `وردك اليوم: <span>صفحة ${ar(p)}</span>`}</h1>
      <p class="mute">${pageTitle(p)} — الجزء ${ar(pageJuz[p - 1])}${list.length > 1 ? ` (+ صفحة ${ar(list[1])})` : ''}</p>
      <div class="stats">
        <div><b>${ar(memN)}</b><span>صفحة محفوظة من ${ar(NP)}</span></div>
        <div><b>${ar(streak())}</b><span>يوم متتالي</span></div>
        <div><b>${ar(rev)}</b><span>مراجعة مطلوبة اليوم</span></div>
      </div>
      <div class="bar" aria-label="نسبة الحفظ"><i style="width:${Math.max(memN / NP * 100, 0.6)}%"></i></div>
      <p class="mute" style="margin-top:6px">${ar((memN / NP * 100).toFixed(1))}٪ من المصحف</p>
      <div class="row gap" style="margin-top:14px">
        <button class="btn gold big" id="hStart">${done ? (rev ? 'ابدأ المراجعة' : 'احفظ صفحة إضافية') : 'ابدأ حفظ ورد اليوم'}</button>
        <button class="btn ghost" id="hRead">اقرأ في المصحف</button>
      </div>
    </div>
    <button class="thumb" id="hThumb" aria-label="افتح صفحة الورد"><img src="mushaf/${p3(p)}.webp" alt="صفحة ورد اليوم"></button>
  </div></div>
  <div class="wrap grid home-cards">
    <div class="card"><h3>${partOfDay() === 'm' ? 'أذكار الصباح' : 'أذكار المساء'}</h3><p class="mute">${dkProgressText(partOfDay())}</p><a class="btn" href="#adhkar">افتح الأذكار</a></div>
    <div class="card"><h3>تعلّم نطق الحروف</h3><p class="mute">مخرج كل حرف، ونطقه بالحركات بصوت الشيخ الحصري، وتقدر تقوله بالمايك وتعرف صح ولا غلط.</p><a class="btn" href="#letters">ابدأ بالحروف</a></div>
    <div class="card resume"><h3>كمّل من حيث وقفت</h3>
      <p class="mute">${st.pos ? 'كنت واقف عند: <b>' + posText() + '</b>' : 'لسه ما بدأتش.'}</p>
      <p class="mute">${st.lastWird ? `آخر ورد حفظته: <b>صفحة ${ar(st.lastWird.p)}</b> — ${pageTitle(st.lastWird.p)} — ${fmtDay(st.lastWird.d)}` : 'لسه ما سجّلتش صفحة محفوظة.'}</p>
      ${st.pos ? '<div class="row gap"><button class="btn gold" id="hResume">كمّل في الحفظ</button><button class="btn ghost" id="hResume2">كمّل في المصحف</button></div>' : '<a class="btn" href="#hifz">ابدأ</a>'}</div>
    <div class="card"><h3>💧 كيفية الوضوء</h3><p class="mute">خطوة خطوة بالرسم، وكل خطوة شرحها بالمصري وبصوت مصري.</p><a class="btn" href="#wudu">اتعلم الوضوء</a></div>
    <div class="card"><h3>💬 اسأل والقرآن يجاوبك</h3><p class="mute">احكي مشكلتك بالمصري، وشوف ربنا قال إيه عنها في القرآن، وتتصرف إزاي.</p><a class="btn" href="#ask">اسأل دلوقتي</a></div>
    <div class="card"><h3>طريقة الحفظ</h3><p class="mute">استمع، كرّر كل آية، اربطها بما قبلها، ثم اختبر نفسك بإخفاء الكلمات. نذكّرك بالمراجعة بعد ١، ٣، ٧، ١٤، ٣٠ يومًا.</p><a class="btn" href="#hifz">ورد الحفظ</a></div>
  </div>`;
  $('#hStart').onclick = () => { if (done && rev) hifzPage = dueReviews()[0], hifzMode = 'r'; else if (done) { hifzPage = sequence().find(x => !st.mem[x]) || p; hifzMode = 'n'; } else { hifzPage = p; hifzMode = 'n'; } go('hifz'); };
  $('#hRead').onclick = () => { readPage = p; go('mushaf'); };
  const hr = $('#hResume'); if (hr) hr.onclick = () => { hifzPage = pageOf[st.pos.g]; hifzMode = st.mem[hifzPage] ? 'r' : 'n'; hifzView = 'txt'; resumeNow = true; go('hifz'); };
  const hr2 = $('#hResume2'); if (hr2) hr2.onclick = () => { readPage = pageOf[st.pos.g]; readMode = st.readMode = 'txt'; resumeNow = true; go('mushaf'); };
  $('#hThumb').onclick = () => { readPage = p; go('mushaf'); };
}

/* ---------- MUSHAF (reader) ---------- */
let readPage = st.lastPage || 1, readMode = st.readMode || 'img';
function pageBar(p, id) {
  return `<div class="pagebar">
    <div class="row">
      <button class="btn ghost" data-nav="-1">الصفحة السابقة</button>
      <input class="pageno" type="number" id="${id}No" min="1" max="${NP}" value="${p}" aria-label="رقم الصفحة">
      <button class="btn ghost" data-nav="1">الصفحة التالية</button>
    </div>
    <div class="row">
      <select id="${id}Sur" aria-label="اذهب إلى سورة"><option value="">السورة…</option>${S.map((s, i) => `<option value="${i + 1}">${ar(i + 1)}. ${s[0]}</option>`).join('')}</select>
      <select id="${id}Juz" aria-label="اذهب إلى جزء"><option value="">الجزء…</option>${Array.from({ length: 30 }, (_, i) => `<option value="${i + 1}">الجزء ${ar(i + 1)}</option>`).join('')}</select>
    </div></div>`;
}
function bindPageBar(root, id, get, set) {
  root.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => set(Math.min(NP, Math.max(1, get() + +b.dataset.nav))));
  root.querySelector('#' + id + 'No').onchange = e => { const v = +e.target.value; if (v >= 1 && v <= NP && v !== get()) set(v); };
  root.querySelector('#' + id + 'Sur').onchange = e => e.target.value && set(surahPage[e.target.value - 1]);
  root.querySelector('#' + id + 'Juz').onchange = e => e.target.value && set(juzPage[e.target.value]);
}
function renderMushaf() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const p = readPage; st.lastPage = p; save();
  const [a, b] = P[p - 1];
  const memo = st.mem[p] ? `<span class="done-badge">✓ محفوظة</span>` : '';
  $('#v-mushaf').innerHTML = `<div class="wrap">
    ${pageBar(p, 'r')}
    <div class="row gap" style="justify-content:space-between;margin-bottom:12px">
      <div><h2 style="margin:0">${pageTitle(p)}</h2><span class="mute">صفحة ${ar(p)} — الجزء ${ar(pageJuz[p - 1])} — الآيات ${ar(V[a][1])}–${ar(V[b][1])}</span> ${memo}</div>
      <div class="seg" role="group" aria-label="طريقة العرض">
        <button class="chip ${readMode === 'img' ? 'on' : ''}" data-m="img">صفحة المصحف</button>
        <button class="chip ${readMode === 'txt' ? 'on' : ''}" data-m="txt">نص تفاعلي كلمة بكلمة</button>
      </div>
    </div>
    ${resumeStrip(a, b, 'rCont')}
    <div class="mwrap">
      <div id="rMain">${readMode === 'img' ? imgHTML(p) : `<div class="qtext" id="rText">${renderText(p)}</div>`}</div>
      <div class="side">
        <div class="card"><h3>استمع</h3>
          <div class="row gap">
            <button class="btn" id="rPlay">تلاوة الصفحة</button>
            <button class="btn ghost" id="rWords">كلمة بكلمة</button>
          </div>
          <p class="note" style="margin-top:10px">${readMode === 'img' ? 'اضغط على أي آية في الصفحة لتسمعها وتظهر مظلّلة.' : 'اضغط على أي كلمة لتسمع نطقها، وعلى رقم الآية لتسمع الآية كاملة.'}</p>
        </div>
        <button class="btn gold" id="rPage">📖 تفسير الصفحة كلها بالمصري</button>
        ${readMode === 'img' ? '<button class="btn ghost" id="rTaf">تفسير الآية</button>' : tapBar()}
        <div class="tip">للتعلّم: اختر «نص تفاعلي» ودوس على أي كلمة: هتسمعها بصوت الحصري، وتقدر تقولها بالمايك وتعرف نطقك صح ولا غلط. وتحت كل آية زرار «تفسير».</div>
        <button class="btn ghost" id="rHifz">احفظ هذه الصفحة</button>
      </div>
    </div></div>`;
  const root = $('#v-mushaf');
  bindPageBar(root, 'r', () => readPage, v => { readPage = v; stop(); renderMushaf(); });
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { readMode = st.readMode = b.dataset.m; save(); stop(); renderMushaf(); });
  const ctx = { goTo: g => { if (pageOf[g] !== readPage) { readPage = pageOf[g]; renderMushaf(); } return $('#rText'); } };
  const tx = $('#rText'); if (tx) bindText(tx, ctx);
  const box = root.querySelector('.mimg');
  if (box) bindImg(box, g => { curAyah = g; updAyahBtn(); select(g, null, 'a', null, ctx); });
  $('#rPlay').onclick = () => playQueue(verseItems(a, b), { title: 'تلاوة الصفحة ' + ar(p), onStep: it => { if (it.g >= 0) { curAyah = it.g; updAyahBtn(); } tx ? markVerse(tx, it) : drawHl(it.g); }, onWord: tx ? (g, w) => markNow(tx, g, w) : null, onEnd: () => toast('انتهت الصفحة') });
  let curAyah = a; const updAyahBtn = () => { const bt = $('#rTaf'); if (bt) bt.textContent = `تفسير آية ${ar(V[curAyah][1])} (${surahName(V[curAyah][0])})`; };
  const rt = $('#rTaf'); if (rt) { updAyahBtn(); rt.onclick = () => openAyah(curAyah); }
  $('#rPage').onclick = () => openPage(p);
  bindTap(root, renderMushaf);
  $('#rWords').onclick = () => {
    if (readMode === 'img') { readMode = st.readMode = 'txt'; save(); renderMushaf(); $('#rWords').click(); return; }
    playQueue(wordItems(a, b), { title: 'كلمة بكلمة — صفحة ' + ar(p), onStep: it => markWord($('#rText'), it) });
  };
  $('#rHifz').onclick = () => { hifzPage = p; hifzMode = st.mem[p] ? 'r' : 'n'; go('hifz'); };
  afterRender(tx, ctx, 'rCont');
}
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  const v = location.hash.slice(1);
  if (v === 'mushaf' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { readPage = Math.min(NP, Math.max(1, readPage + (e.key === 'ArrowLeft' ? 1 : -1))); stop(); renderMushaf(); }
});

/* ---------- HIFZ ---------- */
let scrolledFor = 0;
let hifzPage = st.hifzPage || null, hifzMode = 'n', hideMode = st.hideMode || 'show', hifzView = st.hifzView || 'txt';
function renderHifz() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const { list, done } = todayPages();
  if (!hifzPage) { hifzPage = done ? (dueReviews()[0] || list[0]) : list[0]; hifzMode = done && dueReviews().length ? 'r' : 'n'; }
  if (st.mem[hifzPage] && st.mem[hifzPage] !== today()) hifzMode = 'r';
  st.hifzPage = hifzPage; st.hideMode = hideMode; st.hifzView = hifzView; save();
  const p = hifzPage, [a, b] = P[p - 1];
  const isMem = !!st.mem[p], revs = dueReviews(), due = revs.includes(p);
  const posHere = st.pos && st.pos.g >= a && st.pos.g <= b ? st.pos.g : null;
  const title = isMem ? (due ? 'مراجعة' : 'صفحة محفوظة') : (list.includes(p) ? 'ورد اليوم' : 'حفظ');
  $('#v-hifz').innerHTML = `
  <div class="band"><div class="wrap">
    <p class="mute">${title} — ${pageTitle(p)} — الجزء ${ar(pageJuz[p - 1])}</p>
    <h1>صفحة ${ar(p)} ${isMem ? `<span class="done-badge" style="font-size:16px;vertical-align:middle">✓ محفوظة ${fmtDay(st.mem[p])}</span>` : '<span class="todo-badge">لسه ما اتحفظتش</span>'}</h1>
    <p class="mute">${ar(b - a + 1)} آيات (${surahName(V[a][0])} ${ar(V[a][1])} ← ${surahName(V[b][0])} ${ar(V[b][1])}). ${done ? 'خلّصت ورد النهارده ✓' : `ورد النهارده: ${list.map(x => 'صفحة ' + ar(x)).join(' و')}`}</p>
    ${st.lastWird ? `<p class="mute">آخر ورد حفظته: صفحة ${ar(st.lastWird.p)} — ${fmtDay(st.lastWird.d)}</p>` : ''}
  </div></div>
  <div class="wrap">
    ${pageBar(p, 'h')}
    ${resumeStrip(a, b, 'hCont2')}
    <div class="mwrap">
      <div>
        <div class="row gap" style="justify-content:space-between;margin-bottom:10px">
          <div class="seg" role="group" aria-label="العرض">
            <button class="chip ${hifzView === 'txt' ? 'on' : ''}" data-hv="txt">النص</button>
            <button class="chip ${hifzView === 'img' ? 'on' : ''}" data-hv="img">صفحة المصحف</button>
          </div>
          <div class="seg" role="group" aria-label="اختبر نفسك">
            <button class="chip ${hideMode === 'show' ? 'on' : ''}" data-hm="show">ظاهر</button>
            <button class="chip ${hideMode === 'hint' ? 'on' : ''}" data-hm="hint">أول حرف</button>
            <button class="chip ${hideMode === 'hide' ? 'on' : ''}" data-hm="hide">مخفي</button>
          </div>
        </div>
        <div id="hMain">${hifzView === 'img' ? imgHTML(p) : `<div class="qtext ${hideMode === 'show' ? '' : hideMode}" id="hText">${renderText(p)}</div>`}</div>
        <p class="note">${hideMode === 'show' ? 'دوس على أي كلمة تسمعها بصوت الحصري وتقولها بالمايك. وزرار «تفسير» تحت كل آية بيشرح معناها.' : 'حاول تفتكر الكلمة الأول، وبعدين دوس عليها تتأكد. أو افتح «تفسير» ودوس «سمّع الآية» واقراها من حفظك بالمايك.'}</p>
      </div>
      <div class="side">
        <div class="hifz-actions">
          ${isMem
            ? `${due ? '<button class="btn gold big" id="hRev">راجعتها ✓</button>' : ''}
               <button class="btn ghost danger big" id="hUndo">✗ محفظتهاش</button>`
            : '<button class="btn gold big" id="hDone">✓ حفظتها</button>'}
          <button class="btn big" id="hNextP">التالي ←</button>
        </div>
        <button class="btn gold" id="hPage">📖 تفسير الصفحة كلها بالمصري</button>
        ${hifzView === 'txt' ? tapBar() : ''}
        <div class="card">
          <h3>التكرار مع الشيخ الحصري</h3>
          <label class="field">كرّر كل آية
            <div class="seg">${[1, 3, 5, 7, 10].map(n => `<button class="chip ${st.rep === n ? 'on' : ''}" data-rep="${n}">${ar(n)}×</button>`).join('')}</div>
          </label>
          <label class="row gap" style="margin:10px 0"><input type="checkbox" id="hLink" ${st.link ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--gold)"> اربط كل آية باللي قبلها</label>
          <div class="row gap">
            <button class="btn" id="hDrill">ابدأ التكرار</button>
            <button class="btn ghost" id="hListen">استمع للصفحة</button>
            <button class="btn ghost" id="hWords">كلمة بكلمة</button>
          </div>
        </div>
        <div class="card">
          <h3>الطريقة السهلة للحفظ</h3>
          <ol class="steps">
            <li><span>اسمع الصفحة كاملة مرتين وعينك على الكلمات.</span></li>
            <li><span>افتح «تفسير» لكل آية عشان تفهم معناها، الفهم بيثبّت الحفظ.</span></li>
            <li><span>دوس «ابدأ التكرار»: كل آية هتتكرر ${ar(st.rep)} مرات، ردّدها مع الشيخ.</span></li>
            <li><span>اختبر نفسك بـ«أول حرف» وبعدين «مخفي»، وسمّع كل آية بالمايك.</span></li>
            <li><span>لو قريتها من غير غلط دوس «حفظتها»، ولو حسّيت إنها لسه مش ثابتة دوس «محفظتهاش».</span></li>
          </ol>
        </div>
        <div class="card"><h3>مراجعات النهارده</h3>${revs.length ? `<div class="rev-list">${revs.map(x => `<button class="chip ${x === p ? 'on' : ''}" data-rv="${x}">صفحة ${ar(x)}</button>`).join('')}</div>` : '<p class="mute">مفيش مراجعات مطلوبة النهارده.</p>'}</div>
      </div>
    </div>
  </div>`;
  const root = $('#v-hifz');
  const goPage = v => { hifzPage = v; hifzMode = st.mem[v] ? 'r' : 'n'; stop(); renderHifz(); window.scrollTo(0, 0); };
  // لو رايح لصفحة بعد صفحة لسه ما اتحفظتش: نبّهه
  const tryForward = async v => {
    const q = sequence(), iv = q.indexOf(v);
    const pending = q.slice(0, Math.max(0, iv)).find(x => !st.mem[x]);
    if (pending && pending !== v && !st.mem[v]) {
      const back = await ask(`لازم تحفظ صفحة ${ar(pending)} الأول (${pageTitle(pending)})، لأنك لسه ما سجّلتهاش محفوظة. الحفظ بالترتيب بيثبّت أكتر.`, 'ارجع احفظها', 'كمّل برضه');
      return goPage(back ? pending : v);
    }
    goPage(v);
  };
  bindPageBar(root, 'h', () => hifzPage, v => v > hifzPage || (st.dir === 'b' && sequence().indexOf(v) > sequence().indexOf(hifzPage)) ? tryForward(v) : goPage(v));
  root.querySelectorAll('[data-hv]').forEach(x => x.onclick = () => { hifzView = x.dataset.hv; stop(); renderHifz(); });
  root.querySelectorAll('[data-hm]').forEach(x => x.onclick = () => { hideMode = x.dataset.hm; if (hifzView === 'img') hifzView = 'txt'; stop(); renderHifz(); });
  root.querySelectorAll('[data-rep]').forEach(x => x.onclick = () => { st.rep = +x.dataset.rep; save(); renderHifz(); });
  root.querySelectorAll('[data-rv]').forEach(x => x.onclick = () => goPage(+x.dataset.rv));
  $('#hLink').onchange = e => { st.link = e.target.checked; save(); };
  const ctx = { goTo: g => { if (pageOf[g] !== hifzPage) { hifzPage = pageOf[g]; hifzMode = st.mem[hifzPage] ? 'r' : 'n'; renderHifz(); } return $('#hText'); } };
  const tx = $('#hText'); if (tx) bindText(tx, ctx);
  const box = root.querySelector('.mimg');
  if (box) bindImg(box, g => select(g, null, 'a', null, ctx));
  const step = it => tx ? markVerse(tx, it) : drawHl(it.g);
  const onWord = tx ? (g, w) => markNow(tx, g, w) : null;
  $('#hListen').onclick = () => playQueue(verseItems(a, b), { title: 'استماع — صفحة ' + ar(p), onStep: step, onWord });
  $('#hWords').onclick = () => { if (!tx) { hifzView = 'txt'; renderHifz(); $('#hWords').click(); return; } playQueue(wordItems(a, b), { title: 'كلمة بكلمة', onStep: it => markWord(tx, it) }); };
  const drill = from => {
    const items = [];
    for (let i = from; i <= b; i++) {
      const [s, n] = V[i];
      if (n === 1 && s !== 1 && s !== 9) items.push({ basm: true, rep: 1, g: -1 });
      items.push({ g: i, rep: st.rep });
      if (st.link && i > from) for (let k = from; k <= i; k++) items.push({ g: k, rep: 1 });
    }
    playQueue(items, { title: 'تكرار الحفظ — صفحة ' + ar(p), rep: st.rep, onStep: step, onWord, onEnd: () => toast('أحسنت! دلوقتي اختبر نفسك بوضع «أول حرف»') });
  };
  $('#hDrill').onclick = () => drill(a);
  afterRender(tx, ctx, 'hCont2', () => drill(st.pos.g));
  const d = $('#hDone'); if (d) d.onclick = () => { markMemorized(p); stop(); toast('ما شاء الله! اتسجّلت صفحة ' + ar(p) + ' محفوظة'); renderHifz(); };
  const u = $('#hUndo'); if (u) u.onclick = async () => { if (await ask(`تشيل صفحة ${ar(p)} من المحفوظ؟ هترجع تظهر لك في ورد الحفظ.`)) { unmarkMemorized(p); stop(); hifzMode = 'n'; toast('اتشالت. خد وقتك وكررها تاني 💪'); renderHifz(); } };
  const r = $('#hRev'); if (r) r.onclick = () => { markReviewed(p); stop(); toast('أحسنت، المراجعة الجاية بعد ' + ar(INTERVALS[st.rev[p].s]) + ' يوم'); const n = dueReviews()[0]; if (n) goPage(n); else renderHifz(); };
  $('#hNextP').onclick = () => tryForward(nextInSeq(p));
  $('#hPage').onclick = () => openPage(p);
  bindTap(root, renderHifz);

}

/* ---------- LETTERS ---------- */
const LET = [
  ['ا', 'ألف', 'الجوف — تخرج من الفراغ الداخلي للفم والحلق، وهي حرف مدّ لا يُنطق إلا بعد فتحة.', 'أ'],
  ['ء', 'همزة', 'أقصى الحلق (أبعده عن الفم). حرف شديد مجهور.', 'أ'],
  ['ب', 'باء', 'الشفتان معًا بانطباقهما. فيها قلقلة إذا سكنت.'],
  ['ت', 'تاء', 'طرف اللسان مع أصول الثنايا العليا.'],
  ['ث', 'ثاء', 'طرف اللسان مع أطراف الثنايا العليا — يخرج اللسان قليلًا.'],
  ['ج', 'جيم', 'وسط اللسان مع ما يحاذيه من الحنك الأعلى. فيها قلقلة إذا سكنت.'],
  ['ح', 'حاء', 'وسط الحلق — صوت مهموس بلا خشونة.'],
  ['خ', 'خاء', 'أدنى الحلق (أقربه إلى الفم) — حرف مُفخَّم.'],
  ['د', 'دال', 'طرف اللسان مع أصول الثنايا العليا. فيها قلقلة إذا سكنت.'],
  ['ذ', 'ذال', 'طرف اللسان مع أطراف الثنايا العليا.'],
  ['ر', 'راء', 'طرف اللسان مع ظهره قريبًا من مخرج النون. تُفخَّم وتُرقَّق حسب حركتها.'],
  ['ز', 'زاي', 'طرف اللسان مع ما بين الثنايا العليا والسفلى — حرف صفير.'],
  ['س', 'سين', 'طرف اللسان مع ما بين الثنايا العليا والسفلى — حرف صفير مهموس.'],
  ['ش', 'شين', 'وسط اللسان مع ما يحاذيه من الحنك الأعلى — فيه تفشٍّ (انتشار الهواء).'],
  ['ص', 'صاد', 'طرف اللسان مع ما بين الثنايا — حرف صفير مُفخَّم.'],
  ['ض', 'ضاد', 'إحدى حافتي اللسان أو كلتاهما مع ما يحاذيها من الأضراس العليا — حرف مُفخَّم مستطيل.'],
  ['ط', 'طاء', 'طرف اللسان مع أصول الثنايا العليا — أقوى الحروف تفخيمًا، وفيها قلقلة.'],
  ['ظ', 'ظاء', 'طرف اللسان مع أطراف الثنايا العليا — حرف مُفخَّم.'],
  ['ع', 'عين', 'وسط الحلق — صوت مجهور.'],
  ['غ', 'غين', 'أدنى الحلق — حرف مُفخَّم مجهور.'],
  ['ف', 'فاء', 'باطن الشفة السفلى مع أطراف الثنايا العليا.'],
  ['ق', 'قاف', 'أقصى اللسان مع ما يحاذيه من الحنك الأعلى — مُفخَّم، وفيه قلقلة.'],
  ['ك', 'كاف', 'أقصى اللسان أسفل مخرج القاف قليلًا — مُرقَّق مهموس.'],
  ['ل', 'لام', 'حافتا اللسان من أدناهما إلى طرفه مع ما يحاذيهما من اللثة العليا.'],
  ['م', 'ميم', 'الشفتان بانطباقهما، مع غنّة من الخيشوم.'],
  ['ن', 'نون', 'طرف اللسان تحت مخرج اللام قليلًا، مع غنّة من الخيشوم.'],
  ['ه', 'هاء', 'أقصى الحلق — صوت مهموس خفيف.'],
  ['و', 'واو', 'الشفتان بانضمامهما دون إطباق. وإذا سكنت بعد ضمة فهي حرف مدّ من الجوف.'],
  ['ي', 'ياء', 'وسط اللسان مع ما يحاذيه من الحنك الأعلى. وإذا سكنت بعد كسرة فهي حرف مدّ من الجوف.']
];
const NOJOIN = 'اءدذرزو';
const MARKS = '[\\u064B-\\u0652\\u0656\\u0657\\u065E\\u0670\\u06E1\\u08F0-\\u08F2]';
const TANW = '[\\u064B\\u064C\\u064D\\u0656\\u0657\\u065E\\u08F0-\\u08F2]';
// كل نوع نطق: [الاسم، الشرح، دالة بتبني التعبير المنتظم للحرف]
const KINDS = [
  ['fatha', 'فتحة', 'افتح بُقّك: «َ»', L => `^${L}\\u064E`],
  ['kasra', 'كسرة', 'انزل بالفك: «ِ»', L => `^${L}\\u0650`],
  ['damma', 'ضمة', 'ضُمّ شفايفك: «ُ»', L => `^${L}\\u064F`],
  ['sukun', 'سكون', 'الحرف ساكن من غير حركة', L => `(?<=.)${L}\\u06E1`],
  ['shadda', 'شدّة', 'الحرف بيتنطق مرتين', L => `(?<=.)${L}\\u0651`],
  ['tanwin', 'تنوين', 'آخر الكلمة بنون ساكنة', L => `${L}${TANW}$`],
  ['maddA', 'مدّ بالألف', 'فتحة ممدودة حركتين', L => `${L}\\u064Eا(?!${MARKS})`],
  ['maddY', 'مدّ بالياء', 'كسرة ممدودة حركتين', L => `${L}\\u0650ي(?!${MARKS})`],
  ['maddW', 'مدّ بالواو', 'ضمة ممدودة حركتين', L => `${L}\\u064Fو(?!${MARKS})`]
];
const exCache = {};
const ORDER = (() => { const o = []; for (let s = 78; s <= 114; s++) o.push(s); for (let s = 1; s < 78; s++) o.push(s); return o; })();
const baseLen = w => (w.match(/[\u0621-\u064A\u0671]/g) || []).length;
function husaryExamples(Lc) {
  if (exCache[Lc]) return exCache[Lc];
  const L = Lc === 'ء' ? '[أإؤئء]' : Lc === 'ا' ? '[^\\s]' : Lc;
  const kinds = Lc === 'ا' ? KINDS.filter(k => k[0] === 'maddA') : KINDS;
  const res = {};
  for (const [key, , , mk] of kinds) {
    const re = new RegExp(mk(L)); let best = null;
    for (const s of ORDER) {
      for (let a = 1; a <= S[s - 1][3]; a++) {
        const g = vIndex[s + ':' + a]; const ws = V[g][2].split(' ');
        for (let k = 0; k < ws.length; k++) {
          const w = ws[k].replace(/[\u06D6-\u06DC\u06DE\u06E9]/g, '');
          const m = w.match(re); if (!m) continue;
          const len = baseLen(w);
          if (!best || len < best.len) best = { g, w: k + 1, t: w, i: m.index, l: m[0].length, len };
        }
      }
      if (best && best.len <= 3) break;
    }
    if (best) res[key] = best;
  }
  return exCache[Lc] = res;
}
const markWordHTML = ex => {
  // نلوّن الحرف المقصود (مع حركته) جوّا الكلمة
  const t = ex.t; let i = ex.i, l = ex.l;
  return `${t.slice(0, i)}<mark>${t.slice(i, i + l)}</mark>${t.slice(i + l)}`;
};
let curLetter = 2;
function renderLetters() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const [L, name, mk] = LET[curLetter];
  const joins = !NOJOIN.includes(L);
  const forms = L === 'ء' ? ['ء', 'أ', 'ؤ', 'ئ'] : joins ? [L, L + 'ـ', 'ـ' + L + 'ـ', 'ـ' + L] : [L, 'ـ' + L];
  const ex = husaryExamples(L);
  const kinds = KINDS.filter(k => ex[k[0]]);
  $('#v-letters').innerHTML = `
  <div class="band"><div class="wrap"><h1>تعلّم نطق الحروف</h1><p class="mute">كل الأصوات هنا بصوت الشيخ محمود خليل الحصري من تلاوته، منقّاة من الضوضاء. اختار حرف، اسمعه بكل حركة، وبعدين قوله انت بالمايك.</p></div></div>
  <div class="wrap" style="margin-top:20px">
    <div class="lgrid" role="list">${LET.map((l, i) => `<button class="lbtn ${i === curLetter ? 'on' : ''}" data-i="${i}" role="listitem" aria-label="${l[1]}">${l[0]}<small>${l[1]}</small></button>`).join('')}</div>
    <div class="card lpanel" style="margin-top:20px" id="lPanel">
      <div>
        <button class="lbig" id="lSay" aria-label="اسمع الحرف">${L}</button>
        <div class="forms" aria-label="أشكال الحرف">${forms.map(f => `<span>${f}</span>`).join('')}</div>
        <p class="note" style="text-align:center">أشكال الحرف في أول ووسط وآخر الكلمة</p>
      </div>
      <div>
        <h2>حرف ${name}</h2>
        <p><b>بيطلع منين (المخرج):</b> ${mk}</p>
        <div class="mouth-card">
          <figure class="side-wrap">${MOUTH.sideSVG(L)}<figcaption>رسم من جنب الراس. النقطة الحمرا بتنوّر = المكان اللي الحرف بيطلع منه</figcaption></figure>
          <div><h3>👄 بقك ولسانك بيعملوا إيه؟</h3><p class="egt">${MOUTH.LT[L][1]}</p>${MOUTH.LT[L][2] ? `<p class="warn">⚠️ ${MOUTH.LT[L][2]}</p>` : ''}
            <p class="note">المنطقة: <b>${MOUTH.ZONE[MOUTH.LT[L][0]][0]}</b> — ${MOUTH.ZONE[MOUTH.LT[L][0]][1]}</p>
            <button class="btn ghost" id="lSayEg">🔈 اسمع الشرح ده بصوت مصري</button></div>
        </div>
        <div class="row gap" style="margin:8px 0"><label class="row gap"><input type="checkbox" id="lSlow" ${st.lslow !== false ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--gold)"> اسمع ببطء</label></div>
        <h3>شوف البق وهو بينطق الحرف ببطء</h3>
        ${mirrorBox('lm')}
        <p class="note">دوس على أي كلمة تحت: الشيخ هيقولها ببطء والوش هيتحرك معاه، والمقطع اللي بيتقال بيتلوّن، وجنبه مكتوب تعمل إيه.</p>
        <h3 style="margin-top:6px">اسمع الحرف بكل حركة (الحصري)</h3>
        <div class="harakat">${kinds.map(([k, lbl, tip]) => `<button class="hk" data-k="${k}"><b class="qw">${markWordHTML(ex[k])}</b><span><strong>${lbl}</strong> — ${tip}</span></button>`).join('')}</div>
        <p class="note">الحرف اللي بنتعلمه ملوّن جوّا الكلمة، والكلمة متقطّعة من تلاوة الشيخ للقرآن. دوس على أي كلمة تسمعها مرتين، وبعدين قولها انت بالمايك.</p>
        <div id="lRes"></div>
      </div>
    </div>
  </div>`;
  const root = $('#v-letters');
  const slow = () => $('#lSlow').checked ? 0.55 : 0.9;
  $('#lSayEg').onclick = () => sayEg(`حرف ${name}. ${MOUTH.LT[L][1]} ${MOUTH.LT[L][2] || ''}`, $('#lSayEg'));
  $('#lSlow').onchange = e => { st.lslow = e.target.checked; save(); };
  const playEx = k => {
    const e = ex[k];
    runMirror($('#lm'), e.g, e.w, e.w, slow(), 2);
    $('#pTitle').textContent = `حرف ${name} — ${KINDS.find(x => x[0] === k)[1]}`;
    const out = $('#lRes');
    out.innerHTML = `<div class="card lmic"><p>دلوقتي قولها انت: <b class="qw big">${e.t}</b></p><button class="btn gold" id="lMic">🎤 قولها انت</button><div id="lMicRes"></div></div>`;
    $('#lMic').onclick = () => micWord(e.t, $('#lMicRes'), () => runMirror($('#lm'), e.g, e.w, e.w, 0.55));
  };
  root.querySelectorAll('.lbtn').forEach(b => b.onclick = () => { curLetter = +b.dataset.i; renderLetters(); $('#lPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#lSay').onclick = () => playEx(kinds[0][0]);
  root.querySelectorAll('.hk').forEach(b => b.onclick = () => playEx(b.dataset.k));
}

/* ---------- ADHKAR ---------- */
let dkTab = null;
const DK_TABS = [['m', 'أذكار الصباح'], ['e', 'أذكار المساء'], ['p', 'بعد الصلاة'], ['s', 'قبل النوم']];
function dkList(tab) {
  if (tab === 'p') return AD.prayer; if (tab === 's') return AD.sleep;
  return AD.morning_evening.filter(d => !d.only || d.only === tab);
}
const dkText = (d, tab) => d.q ? null : (tab === 'e' && d.e ? d.e : d.m);
function dkState(tab) { const k = today() + ':' + tab; return (st.dk[k] = st.dk[k] || {}); }
function dkProgressText(tab) {
  const list = dkList(tab), s = dkState(tab); const fin = list.filter((d, i) => (s[i] || 0) >= d.n).length;
  return fin === list.length ? 'أتممتها اليوم ✓ تقبّل الله' : `أنجزت ${ar(fin)} من ${ar(list.length)} ذكرًا اليوم`;
}
function renderAdhkar() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (!dkTab) dkTab = partOfDay();
  // prune old adhkar days
  const t = today(); Object.keys(st.dk).forEach(k => { if (!k.startsWith(t)) delete st.dk[k]; });
  const list = dkList(dkTab), s = dkState(dkTab);
  const fin = list.filter((d, i) => (s[i] || 0) >= d.n).length;
  $('#v-adhkar').innerHTML = `
  <div class="band"><div class="wrap"><h1>الأذكار</h1><p class="mute">اضغط على العدّاد بعد كل مرة. يبدأ العدّ من جديد كل يوم.</p>
    <div class="seg" style="margin-top:12px">${DK_TABS.map(([k, l]) => `<button class="chip ${k === dkTab ? 'on' : ''}" data-t="${k}">${l}</button>`).join('')}</div>
  </div></div>
  <div class="wrap">
    <div class="row gap" style="margin-top:18px;justify-content:space-between"><b>${ar(fin)} / ${ar(list.length)}</b><button class="btn ghost" id="dkReset">ابدأ من جديد</button></div>
    <div class="bar" style="margin-top:8px"><i style="width:${fin / list.length * 100}%"></i></div>
    <div class="dk">${list.map((d, i) => {
    const c = s[i] || 0, done = c >= d.n;
    const body = d.q ? (() => { const [su, f, to] = d.q; let h = ''; for (let a = f; a <= to; a++) h += V[vIndex[su + ':' + a]][2] + ` <span class="ae">${ar(a)}</span> `; return (d.q[1] === 1 && su !== 9 ? BASM + '<br>' : '') + h; })() : esc(dkText(d, dkTab));
    return `<article class="dcard ${done ? 'fin' : ''}">
        ${d.q ? `<div class="src"><b>سورة ${surahName(d.q[0])}</b></div>` : ''}
        <div class="dt ${d.q ? 'q' : ''}">${body}</div>
        <div class="row gap" style="justify-content:space-between">
          <span class="src">${esc(d.src || '')}</span>
          <div class="row gap">
            ${d.q ? `<button class="btn ghost" data-play="${i}">استمع</button>` : ''}
            <button class="cnt" data-i="${i}">${done ? '✓ تم' : ar(d.n - c)} <small>${done ? '' : d.n > 1 ? 'مرة متبقية' : 'مرة'}</small></button>
          </div>
        </div></article>`;
  }).join('')}</div>
  </div>`;
  const root = $('#v-adhkar');
  root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { dkTab = b.dataset.t; stop(); renderAdhkar(); });
  root.querySelectorAll('.cnt').forEach(b => b.onclick = () => {
    const i = +b.dataset.i, d = list[i]; const c = (s[i] || 0);
    if (c >= d.n) return;
    s[i] = c + 1; save();
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { }
    if (s[i] >= d.n) { renderAdhkar(); const next = root.querySelector('.dcard:not(.fin)'); if (next) next.scrollIntoView({ behavior: 'smooth', block: 'center' }); else toast('أتممت الأذكار — تقبّل الله منك'); }
    else { b.firstChild.textContent = ar(d.n - s[i]) + ' '; }
  });
  root.querySelectorAll('[data-play]').forEach(b => b.onclick = () => { const [su, f, to] = list[+b.dataset.play].q; playQueue(verseItems(vIndex[su + ':' + f], vIndex[su + ':' + to]), { title: 'سورة ' + surahName(su) }); });
  $('#dkReset').onclick = async () => { if (await ask('تصفير عدّاد هذه الأذكار؟')) { st.dk[today() + ':' + dkTab] = {}; save(); renderAdhkar(); } };
}

/* ---------- settings ---------- */
function applyFont() { const r = document.documentElement; r.style.setProperty('--qfont', st.font + 'px'); r.dataset.qf = st.qf; }
if (!st.fontV2) { st.font = Math.max(st.font, 46); st.fontV2 = 1; save(); }
$('#openSettings').onclick = () => {
  $('#sRate').value = String(st.rate); $('#sDir').value = st.dir; $('#sDaily').value = String(st.daily); $('#sFont').value = st.font; $('#sVol').value = st.vol; $('#sQf').value = st.qf;
  $('#settings').hidden = false;
};
$('#settings').addEventListener('click', e => { if (e.target.id === 'settings' || e.target.closest('[data-close]')) { $('#settings').hidden = true; route(); } });
$('#sRate').onchange = e => { st.rate = +e.target.value; save(); };
$('#sDir').onchange = e => { st.dir = e.target.value; hifzPage = null; save(); };
$('#sDaily').onchange = e => { st.daily = +e.target.value; hifzPage = null; save(); };
$('#sFont').oninput = e => { st.font = +e.target.value; applyFont(); save(); };
$('#sVol').oninput = e => { st.vol = +e.target.value; try { au.volume = st.vol; } catch (x) { } save(); };
$('#sQf').onchange = e => { st.qf = e.target.value; applyFont(); save(); };
$('#sReset').onclick = async () => {
  $('#settings').hidden = true;
  if (await ask('سيُمسح كل تقدّم الحفظ والمراجعات والأذكار على هذا الجهاز. هل أنت متأكد؟')) { const keep = { rate: st.rate, font: st.font }; st = Object.assign({}, DEF, keep); save(); hifzPage = null; route(); toast('تم مسح التقدّم'); }
};
addEventListener('keydown', e => { if (e.key === 'Escape') { $('#settings').hidden = true; $('#confirm').hidden = true; } });

/* swipe on mushaf image to change page (RTL: swipe right = next page) */
let sx = null;
document.addEventListener('touchstart', e => { if (e.target.closest('.mimg')) sx = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend', e => {
  if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
  if (Math.abs(dx) < 60) return;
  const v = location.hash.slice(1), d = dx > 0 ? 1 : -1;
  if (v === 'mushaf') { readPage = Math.min(NP, Math.max(1, readPage + d)); stop(); renderMushaf(); }
  else if (v === 'hifz') { hifzPage = Math.min(NP, Math.max(1, hifzPage + d)); hifzMode = st.mem[hifzPage] ? 'r' : 'n'; stop(); renderHifz(); }
}, { passive: true });

/* ---------- تثبيت التطبيق (أيقونة على سطح المكتب / الموبايل) ---------- */
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (standalone()) $('#installBtn').hidden = true;
addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('اتثبّت! هتلاقي أيقونة «منصة القرآن» على سطح المكتب أو الموبايل'); });
$('#installBtn').onclick = async () => {
  if (deferredPrompt) { deferredPrompt.prompt(); const r = await deferredPrompt.userChoice; deferredPrompt = null; if (r.outcome === 'accepted') $('#installBtn').hidden = true; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  $('#instHow').innerHTML = ios
    ? '<li>دوس على زرار المشاركة <b>⬆️</b> تحت في Safari.</li><li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li><li>دوس <b>إضافة</b>، وهتلاقي الأيقونة على الموبايل.</li>'
    : '<li>في Chrome: دوس على علامة التثبيت <b>⊕</b> في آخر خانة الرابط فوق، أو من القائمة <b>⋮</b> اختار <b>«حفظ ومشاركة» ← «تثبيت الصفحة كتطبيق»</b>.</li><li>في Edge: من القائمة <b>…</b> اختار <b>«التطبيقات» ← «تثبيت هذا الموقع كتطبيق»</b>.</li><li>على الموبايل: من القائمة <b>⋮</b> اختار <b>«إضافة إلى الشاشة الرئيسية»</b> أو <b>«تثبيت التطبيق»</b>.</li>';
  $('#instM').hidden = false;
};
$('#instM').addEventListener('click', e => { if (e.target.id === 'instM' || e.target.closest('[data-close]')) $('#instM').hidden = true; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });

applyFont();
if (!location.hash && st.view && st.view !== 'home') history.replaceState(null, '', '#' + st.view);
// الأقسام اللي في ملفات لوحدها (الوضوء واسأل) بتستخدم دول
window.APP = { $, $$, ar, esc, V, S, vIndex, playQueue, verseItems, sayEg, toast, openAyah, surahName, save, get st() { return st; } };
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', route); else route();
}
