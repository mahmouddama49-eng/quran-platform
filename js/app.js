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
const DEF = { reciter: 'Husary_Muallim_128kbps', rate: 1, dir: 'b', daily: 1, font: 36, mem: {}, rev: {}, log: {}, dk: {}, lastPage: 1, rep: 3, link: true };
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
  logAdd('m', p); save();
}
function markReviewed(p) {
  const r = st.rev[p] || { s: 0 }; const s = Math.min(r.s + 1, INTERVALS.length - 1);
  st.rev[p] = { s, due: addDays(today(), INTERVALS[s]) }; logAdd('r', p); save();
}

/* ---------- toast & confirm ---------- */
let tt;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
function ask(msg) {
  return new Promise(res => {
    const m = $('#confirm'); $('#cMsg').textContent = msg; m.hidden = false;
    const done = v => { m.hidden = true; $('#cYes').onclick = $('#cNo').onclick = null; res(v); };
    $('#cYes').onclick = () => done(true); $('#cNo').onclick = () => done(false);
  });
}

/* ---------- audio ---------- */
const RECITERS = [
  ['Husary_Muallim_128kbps', 'محمود خليل الحصري — المصحف المعلِّم (للتعليم)'],
  ['Husary_128kbps', 'محمود خليل الحصري — مرتّل'],
  ['Alafasy_128kbps', 'مشاري راشد العفاسي'],
  ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي — مرتّل'],
  ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد — مرتّل']
];
const au = $('#au');
const verseUrl = (s, a) => `https://everyayah.com/data/${st.reciter}/${p3(s)}${p3(a)}.mp3`;
const wordUrl = (s, a, w) => `https://audio.qurancdn.com/wbw/${p3(s)}_${p3(a)}_${p3(w)}.mp3`;
const pl = { items: [], i: 0, c: 0, rep: 1, title: '', onStep: null, onEnd: null, active: false };

function playQueue(items, { rep = 1, title = '', onStep = null, onEnd = null } = {}) {
  Object.assign(pl, { items, i: 0, c: 0, rep, title, onStep, onEnd, active: true });
  $('#player').hidden = false; playCur();
}
function playCur() {
  const it = pl.items[pl.i]; if (!it) return finish();
  au.src = it.w ? wordUrl(it.s, it.a, it.w) : verseUrl(it.s, it.a);
  au.playbackRate = it.w ? Math.min(st.rate, 1) : st.rate;
  const p = au.play(); if (p) p.catch(() => { });
  $('#pTitle').textContent = pl.title || 'تلاوة';
  $('#pSub').textContent = (it.basm ? 'البسملة' : `${surahName(it.s)} — آية ${ar(it.a)}`) + (it.w ? ` — كلمة ${ar(it.w)}` : '') + (pl.rep > 1 ? ` — تكرار ${ar(pl.c + 1)} من ${ar(pl.rep)}` : '');
  setIcon(true);
  pl.onStep && pl.onStep(it);
}
au.addEventListener('ended', () => {
  if (!pl.active) return;
  const it = pl.items[pl.i];
  pl.c++;
  if (pl.c < (it.rep || pl.rep)) return playCur();
  pl.c = 0; pl.i++; playCur();
});
let errCount = 0;
au.addEventListener('error', () => {
  if (!pl.active || !au.src) return;
  const it = pl.items[pl.i];
  if (it && !it.w && st.reciter !== 'Alafasy_128kbps' && errCount === 0) {
    errCount++; st.reciter = 'Alafasy_128kbps'; save(); toast('تعذّر صوت هذا القارئ، تم التحويل إلى العفاسي'); return playCur();
  }
  toast('تعذّر تحميل الصوت — تأكد من اتصالك بالإنترنت');
  stop();
});
au.addEventListener('playing', () => { errCount = 0; });
function finish() { const cb = pl.onEnd; stop(); cb && cb(); }
function stop() {
  pl.active = false; au.pause(); au.removeAttribute('src'); au.load(); $('#player').hidden = true;
  $$('.on.v,.w.now').forEach(e => e.classList.remove('on', 'now')); $$('.mimg .hl:not(.hid)').forEach(e => e.remove());
  pl.onStep = null;
}
function setIcon(playing) { $('#pIcon').innerHTML = playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M7 4l13 8-13 8z"/>'; }
$('#pPlay').onclick = () => { if (au.paused) { au.play().catch(() => { }); setIcon(true); } else { au.pause(); setIcon(false); } };
$('#pStop').onclick = stop;

const verseItems = (from, to, withBasm = true) => {
  const out = [];
  for (let i = from; i <= to; i++) {
    const [s, a] = V[i];
    if (withBasm && a === 1 && s !== 1 && s !== 9) out.push({ s: 1, a: 1, basm: true, rep: 1, g: -1 });
    out.push({ s, a, g: i });
  }
  return out;
};
const wordItems = (from, to) => {
  const out = [];
  for (let i = from; i <= to; i++) { const [s, a, t] = V[i]; t.split(' ').forEach((_, k) => out.push({ s, a, w: k + 1, g: i })); }
  return out;
};

/* ---------- speech (letters) ---------- */
let arVoice = null;
function loadVoices() { const vs = speechSynthesis.getVoices(); arVoice = vs.find(v => /^ar/i.test(v.lang)) || null; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function speak(text) {
  if (!('speechSynthesis' in window)) return toast('المتصفح لا يدعم النطق الآلي — استمع للأمثلة القرآنية');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; if (arVoice) u.voice = arVoice; u.rate = 0.7;
  speechSynthesis.speak(u);
  if (!arVoice && speechSynthesis.getVoices().length) toast('لا يوجد صوت عربي في جهازك للنطق الآلي — استمع للأمثلة القرآنية بصوت القارئ');
}

/* ---------- Quran text rendering ---------- */
const BASM = V[0][2];
const firstHint = w => { const m = w.match(/^[^\u0621-\u064A\u0671]*[\u0621-\u064A\u0671][\u064B-\u065F\u0670\u06D6-\u06ED]*/); return (m ? m[0] : w.slice(0, 1)) + 'ـ'; };
function renderText(p) {
  const [a, b] = P[p - 1]; let h = '';
  for (let i = a; i <= b; i++) {
    const [s, n, t] = V[i];
    if (n === 1) {
      h += `<span class="sh">سورة ${surahName(s)}</span>`;
      if (s !== 1 && s !== 9) h += `<span class="bs">${BASM}</span>`;
    }
    h += `<span class="v" data-g="${i}">` + t.split(' ').map((w, k) => `<span class="w" data-g="${i}" data-w="${k + 1}"><span class="t">${w}</span><span class="h">${firstHint(w)}</span></span>`).join(' ') + ` <span class="ae" data-g="${i}" title="استمع للآية">${ar(n)}</span></span> `;
  }
  return h;
}
function bindText(root, { reveal = false } = {}) {
  root.addEventListener('click', e => {
    const w = e.target.closest('.w'), ae = e.target.closest('.ae');
    if (w) {
      const g = +w.dataset.g, [s, a] = V[g];
      if ((root.classList.contains('hint') || root.classList.contains('hide')) && !w.classList.contains('shown')) { w.classList.add('shown'); }
      playQueue([{ s, a, w: +w.dataset.w, g }], { title: 'نطق الكلمة', onStep: it => markWord(root, it) });
    } else if (ae) {
      const g = +ae.dataset.g;
      playQueue(verseItems(g, g, false), { title: 'تلاوة الآية', rep: 1, onStep: it => markVerse(root, it) });
    }
  });
}
function markVerse(root, it) {
  $$('.v.on').forEach(e => e.classList.remove('on')); $$('.w.now').forEach(e => e.classList.remove('now'));
  const el = root.querySelector(`.v[data-g="${it.g}"]`); if (el) { el.classList.add('on'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  drawHl(it.g);
}
function markWord(root, it) {
  $$('.w.now').forEach(e => e.classList.remove('now')); $$('.v.on').forEach(e => e.classList.remove('on'));
  const el = root.querySelector(`.w[data-g="${it.g}"][data-w="${it.w}"]`); if (el) { el.classList.add('now'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  drawHl(it.g);
}

/* ---------- Mushaf image with ayah overlay ---------- */
const IMG_W = 910, IMG_H = 1287, L0 = 148, LH = 68.65, XL = 118 / IMG_W, XR = 792 / IMG_W, MW = 0.026;
let curImgPage = 0;
function imgHTML(p) { return `<div class="mimg" data-p="${p}"><img src="mushaf/${p3(p)}.webp" alt="صفحة ${ar(p)} من المصحف" draggable="false"></div>`; }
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
  if (!cls) box.querySelectorAll('.hl:not(.hid)').forEach(e => e.remove());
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
const views = ['home', 'hifz', 'mushaf', 'letters', 'adhkar'];
function route() {
  let v = location.hash.slice(1); if (!views.includes(v)) v = 'home';
  if (pl.active) stop();
  $$('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v));
  $$('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  ({ home: renderHome, hifz: renderHifz, mushaf: renderMushaf, letters: renderLetters, adhkar: renderAdhkar })[v]();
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
    <div class="card"><h3>تعلّم نطق الحروف</h3><p class="mute">مخرج كل حرف، نطقه بالحركات، وأمثلة من القرآن بصوت القارئ.</p><a class="btn" href="#letters">ابدأ بالحروف</a></div>
    <div class="card"><h3>تابع القراءة</h3><p class="mute">آخر صفحة فتحتها: ${ar(st.lastPage)} — ${pageTitle(st.lastPage)}</p><a class="btn" href="#mushaf">أكمل القراءة</a></div>
    <div class="card"><h3>طريقة الحفظ</h3><p class="mute">استمع، كرّر كل آية، اربطها بما قبلها، ثم اختبر نفسك بإخفاء الكلمات. نذكّرك بالمراجعة بعد ١، ٣، ٧، ١٤، ٣٠ يومًا.</p><a class="btn" href="#hifz">ورد الحفظ</a></div>
  </div>`;
  $('#hStart').onclick = () => { if (done && rev) hifzPage = dueReviews()[0], hifzMode = 'r'; else if (done) { hifzPage = sequence().find(x => !st.mem[x]) || p; hifzMode = 'n'; } else { hifzPage = p; hifzMode = 'n'; } go('hifz'); };
  $('#hRead').onclick = () => { readPage = p; go('mushaf'); };
  $('#hThumb').onclick = () => { readPage = p; go('mushaf'); };
}

/* ---------- MUSHAF (reader) ---------- */
let readPage = st.lastPage || 1, readMode = 'img';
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
        <div class="tip">للتعلّم: اختر «نص تفاعلي» واضغط «كلمة بكلمة» لتسمع كل كلمة منفصلة وهي مظلّلة، ثم ردّدها بعد القارئ.</div>
        <button class="btn ghost" id="rHifz">احفظ هذه الصفحة</button>
      </div>
    </div></div>`;
  const root = $('#v-mushaf');
  bindPageBar(root, 'r', () => readPage, v => { readPage = v; stop(); renderMushaf(); });
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { readMode = b.dataset.m; stop(); renderMushaf(); });
  const tx = $('#rText'); if (tx) bindText(tx);
  const box = root.querySelector('.mimg');
  if (box) bindImg(box, g => playQueue(verseItems(g, g, false), { title: 'تلاوة الآية', onStep: it => drawHl(it.g) }));
  $('#rPlay').onclick = () => playQueue(verseItems(a, b), { title: 'تلاوة الصفحة ' + ar(p), onStep: it => tx ? markVerse(tx, it) : drawHl(it.g), onEnd: () => toast('انتهت الصفحة') });
  $('#rWords').onclick = () => {
    if (readMode === 'img') { readMode = 'txt'; renderMushaf(); $('#rWords').click(); return; }
    playQueue(wordItems(a, b), { title: 'كلمة بكلمة — صفحة ' + ar(p), onStep: it => markWord($('#rText'), it) });
  };
  $('#rHifz').onclick = () => { hifzPage = p; hifzMode = st.mem[p] ? 'r' : 'n'; go('hifz'); };
}
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  const v = location.hash.slice(1);
  if (v === 'mushaf' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { readPage = Math.min(NP, Math.max(1, readPage + (e.key === 'ArrowLeft' ? 1 : -1))); stop(); renderMushaf(); }
});

/* ---------- HIFZ ---------- */
let hifzPage = null, hifzMode = 'n', hideMode = 'show', hifzView = 'txt';
function renderHifz() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const { list, done } = todayPages();
  if (!hifzPage) { hifzPage = done ? (dueReviews()[0] || list[0]) : list[0]; hifzMode = done && dueReviews().length ? 'r' : 'n'; }
  const p = hifzPage, [a, b] = P[p - 1];
  const isMem = !!st.mem[p], revs = dueReviews();
  const title = hifzMode === 'r' ? 'مراجعة' : (list.includes(p) ? 'ورد اليوم' : 'حفظ');
  $('#v-hifz').innerHTML = `
  <div class="band"><div class="wrap">
    <p class="mute">${title} — ${pageTitle(p)} — الجزء ${ar(pageJuz[p - 1])}</p>
    <h1>صفحة ${ar(p)} ${isMem ? '<span class="done-badge" style="font-size:16px;vertical-align:middle">✓ محفوظة</span>' : ''}</h1>
    <p class="mute">${ar(b - a + 1)} آيات (${surahName(V[a][0])} ${ar(V[a][1])} ← ${surahName(V[b][0])} ${ar(V[b][1])}). ${done ? 'أتممت ورد اليوم ✓' : `ورد اليوم: ${list.map(x => 'صفحة ' + ar(x)).join(' و')}`}</p>
  </div></div>
  <div class="wrap">
    ${pageBar(p, 'h')}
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
        <p class="note">${hideMode === 'show' ? 'اختر «أول حرف» أو «مخفي» لتختبر حفظك. اضغط على الكلمة المخفية لتظهر وتسمعها.' : 'حاول أن تتذكّر الكلمة أولًا، ثم اضغط عليها لتتأكّد.'}</p>
      </div>
      <div class="side">
        <div class="card">
          <h3>التكرار مع القارئ</h3>
          <label class="field">كرّر كل آية
            <div class="seg">${[1, 3, 5, 7, 10].map(n => `<button class="chip ${st.rep === n ? 'on' : ''}" data-rep="${n}">${ar(n)}×</button>`).join('')}</div>
          </label>
          <label class="row gap" style="margin:10px 0"><input type="checkbox" id="hLink" ${st.link ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--gold)"> اربط كل آية بما قبلها</label>
          <div class="row gap">
            <button class="btn" id="hDrill">ابدأ التكرار</button>
            <button class="btn ghost" id="hListen">استمع للصفحة</button>
            <button class="btn ghost" id="hWords">كلمة بكلمة</button>
          </div>
        </div>
        <div class="card">
          <h3>الطريقة السهلة للحفظ</h3>
          <ol class="steps">
            <li><span>استمع للصفحة كاملة مرتين وعينك على الكلمات.</span></li>
            <li><span>اضغط «ابدأ التكرار»: كل آية تتكرر ${ar(st.rep)} مرات، ردّدها مع القارئ.</span></li>
            <li><span>مع «الربط» يقرأ القارئ الآيات من أولها بعد كل آية جديدة.</span></li>
            <li><span>اختبر نفسك بـ«أول حرف» ثم «مخفي» واقرأ الصفحة من ذاكرتك.</span></li>
            <li><span>إذا قرأتها بلا خطأ سجّلها محفوظة، وسنذكّرك بمراجعتها.</span></li>
          </ol>
        </div>
        ${st.mem[p] === today()
      ? `<div class="card"><span class="done-badge">✓ حفظتها اليوم</span><p class="mute">ستظهر لك في المراجعة غدًا إن شاء الله.</p><button class="btn ghost" id="hNext">احفظ صفحة إضافية</button></div>`
      : hifzMode === 'r' || isMem
      ? `<button class="btn gold big" id="hRev">راجعت الصفحة ✓</button>`
      : `<button class="btn gold big" id="hDone">حفظت الصفحة ✓</button>`}
        <div class="card"><h3>مراجعات اليوم</h3>${revs.length ? `<div class="rev-list">${revs.map(x => `<button class="chip ${x === p ? 'on' : ''}" data-rv="${x}">صفحة ${ar(x)}</button>`).join('')}</div>` : '<p class="mute">لا توجد مراجعات مطلوبة اليوم.</p>'}</div>
      </div>
    </div>
  </div>`;
  const root = $('#v-hifz');
  bindPageBar(root, 'h', () => hifzPage, v => { hifzPage = v; hifzMode = st.mem[v] ? 'r' : 'n'; stop(); renderHifz(); });
  root.querySelectorAll('[data-hv]').forEach(x => x.onclick = () => { hifzView = x.dataset.hv; stop(); renderHifz(); });
  root.querySelectorAll('[data-hm]').forEach(x => x.onclick = () => { hideMode = x.dataset.hm; if (hifzView === 'img') hifzView = 'txt'; stop(); renderHifz(); });
  root.querySelectorAll('[data-rep]').forEach(x => x.onclick = () => { st.rep = +x.dataset.rep; save(); renderHifz(); });
  root.querySelectorAll('[data-rv]').forEach(x => x.onclick = () => { hifzPage = +x.dataset.rv; hifzMode = 'r'; stop(); renderHifz(); });
  $('#hLink').onchange = e => { st.link = e.target.checked; save(); };
  const tx = $('#hText'); if (tx) bindText(tx);
  const box = root.querySelector('.mimg');
  if (box) bindImg(box, g => playQueue(verseItems(g, g, false), { title: 'تلاوة الآية', rep: st.rep, onStep: it => drawHl(it.g) }));
  const step = it => tx ? markVerse(tx, it) : drawHl(it.g);
  $('#hListen').onclick = () => playQueue(verseItems(a, b), { title: 'استماع — صفحة ' + ar(p), onStep: step });
  $('#hWords').onclick = () => { if (!tx) { hifzView = 'txt'; renderHifz(); $('#hWords').click(); return; } playQueue(wordItems(a, b), { title: 'كلمة بكلمة', onStep: it => markWord(tx, it) }); };
  $('#hDrill').onclick = () => {
    const items = [];
    for (let i = a; i <= b; i++) {
      const [s, n] = V[i];
      if (n === 1 && s !== 1 && s !== 9) items.push({ s: 1, a: 1, basm: true, rep: 1, g: -1 });
      items.push({ s, a: n, g: i, rep: st.rep });
      if (st.link && i > a) for (let k = a; k <= i; k++) items.push({ s: V[k][0], a: V[k][1], g: k, rep: 1 });
    }
    playQueue(items, { title: 'تكرار الحفظ — صفحة ' + ar(p), rep: st.rep, onStep: step, onEnd: () => toast('أحسنت! الآن اختبر نفسك بوضع «أول حرف»') });
  };
  const d = $('#hDone'); if (d) d.onclick = () => { markMemorized(p); stop(); toast('ما شاء الله! سُجّلت الصفحة ' + ar(p) + ' محفوظة'); const t = todayPages(); hifzPage = t.done ? null : t.list.find(x => !st.mem[x]) || null; hifzMode = 'n'; renderHifz(); };
  const nx = $('#hNext'); if (nx) nx.onclick = () => { hifzPage = sequence().find(x => !st.mem[x]) || p; hifzMode = 'n'; renderHifz(); };
  const r = $('#hRev'); if (r) r.onclick = () => { markReviewed(p); stop(); toast('أحسنت، المراجعة القادمة بعد ' + ar(INTERVALS[st.rev[p].s]) + ' يوم'); const n = dueReviews()[0]; hifzPage = n || null; hifzMode = n ? 'r' : 'n'; renderHifz(); };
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
const normW = w => w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱآ]/g, 'ا').replace(/[أإؤئ]/g, 'ء');
const exCache = {};
function examples(L) {
  if (exCache[L]) return exCache[L];
  const found = { start: null, mid: null, end: null };
  const order = []; for (let s = 78; s <= 114; s++) order.push(s); for (let s = 1; s < 78; s++) order.push(s);
  outer: for (const s of order) {
    for (let a = 1; a <= S[s - 1][3]; a++) {
      const g = vIndex[s + ':' + a];
      const ws = V[g][2].split(' ');
      for (let k = 0; k < ws.length; k++) {
        const n = normW(ws[k]); if (n.length < 2) continue;
        const pos = n[0] === L ? 'start' : n[n.length - 1] === L ? 'end' : n.slice(1, -1).includes(L) ? 'mid' : null;
        if (pos && !found[pos] && !(L === 'ا' && pos === 'start')) found[pos] = { s, a, w: k + 1, t: ws[k], g };
        if (found.start && found.mid && found.end) break outer;
        if (L === 'ا' && found.mid && found.end) break outer;
      }
    }
  }
  return exCache[L] = found;
}
let curLetter = 2;
function renderLetters() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const [L, name, mk, base] = LET[curLetter]; const B = base || L;
  const joins = !NOJOIN.includes(L);
  const forms = L === 'ء' ? ['ء', 'أ', 'ؤ', 'ئ'] : joins ? [L, L + 'ـ', 'ـ' + L + 'ـ', 'ـ' + L] : [L, 'ـ' + L];
  const hk = L === 'ا'
    ? [['بَا', 'مدّ بالألف'], ['قَا', 'مدّ بعد مُفخَّم'], ['نَا', 'مدّ'], ['آ', 'ألف ممدودة']]
    : [[B + 'َ', 'فتحة'], [B + 'ِ', 'كسرة'], [B + 'ُ', 'ضمة'], ['أَ' + B + 'ْ', 'سكون'], [B + 'ً', 'تنوين فتح'], [B + 'ٍ', 'تنوين كسر'], [B + 'ٌ', 'تنوين ضم'], [B + 'َا', 'مدّ بالألف'], [B + 'ِي', 'مدّ بالياء'], [B + 'ُو', 'مدّ بالواو'], [B + 'َّ', 'شدّة']];
  const ex = examples(L);
  const exHTML = [['start', 'في أول الكلمة'], ['mid', 'في وسط الكلمة'], ['end', 'في آخر الكلمة']].filter(([k]) => ex[k]).map(([k, lbl]) => `<button class="exw" data-s="${ex[k].s}" data-a="${ex[k].a}" data-w="${ex[k].w}"><b>${ex[k].t}</b><span>${lbl} — ${surahName(ex[k].s)} ${ar(ex[k].a)}</span></button>`).join('');
  $('#v-letters').innerHTML = `
  <div class="band"><div class="wrap"><h1>تعلّم نطق الحروف</h1><p class="mute">اختر حرفًا لتعرف مخرجه وتسمع نطقه بالحركات، ثم استمع لأمثلة من القرآن بصوت القارئ.</p></div></div>
  <div class="wrap" style="margin-top:20px">
    <div class="lgrid" role="list">${LET.map((l, i) => `<button class="lbtn ${i === curLetter ? 'on' : ''}" data-i="${i}" role="listitem" aria-label="${l[1]}">${l[0]}<small>${l[1]}</small></button>`).join('')}</div>
    <div class="card lpanel" style="margin-top:20px" id="lPanel">
      <div>
        <button class="lbig" id="lSay" aria-label="انطق اسم الحرف">${L}</button>
        <div class="forms" aria-label="أشكال الحرف">${forms.map(f => `<span>${f}</span>`).join('')}</div>
      </div>
      <div>
        <h2>حرف ${name}</h2>
        <p><b>المخرج:</b> ${mk}</p>
        <h3 style="margin-top:14px">انطق الحرف بالحركات</h3>
        <div class="harakat">${hk.map(([t, d]) => `<button class="hk" data-say="${t}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
        <p class="note">النطق بالحركات صوتٌ آليٌّ من جهازك للتدريب. النطق الصحيح المعتمد هو صوت القارئ في الأمثلة القرآنية بالأسفل.</p>
        <h3 style="margin-top:14px">أمثلة من القرآن (بصوت القارئ)</h3>
        <div class="ex">${exHTML || '<p class="mute">—</p>'}</div>
      </div>
    </div>
  </div>`;
  const root = $('#v-letters');
  root.querySelectorAll('.lbtn').forEach(b => b.onclick = () => { curLetter = +b.dataset.i; renderLetters(); $('#lPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#lSay').onclick = () => speak(L === 'ء' ? 'هَمْزَة' : name);
  root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));
  root.querySelectorAll('.exw').forEach(b => b.onclick = () => playQueue([{ s: +b.dataset.s, a: +b.dataset.a, w: +b.dataset.w }], { title: 'مثال حرف ' + name, rep: 2 }));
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
function applyFont() { document.documentElement.style.setProperty('--qfont', st.font + 'px'); }
$('#sReciter').innerHTML = RECITERS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('#openSettings').onclick = () => {
  $('#sReciter').value = st.reciter; $('#sRate').value = String(st.rate); $('#sDir').value = st.dir; $('#sDaily').value = String(st.daily); $('#sFont').value = st.font;
  $('#settings').hidden = false;
};
$('#settings').addEventListener('click', e => { if (e.target.id === 'settings' || e.target.closest('[data-close]')) { $('#settings').hidden = true; route(); } });
$('#sReciter').onchange = e => { st.reciter = e.target.value; save(); };
$('#sRate').onchange = e => { st.rate = +e.target.value; save(); };
$('#sDir').onchange = e => { st.dir = e.target.value; hifzPage = null; save(); };
$('#sDaily').onchange = e => { st.daily = +e.target.value; hifzPage = null; save(); };
$('#sFont').oninput = e => { st.font = +e.target.value; applyFont(); save(); };
$('#sReset').onclick = async () => {
  $('#settings').hidden = true;
  if (await ask('سيُمسح كل تقدّم الحفظ والمراجعات والأذكار على هذا الجهاز. هل أنت متأكد؟')) { const keep = { reciter: st.reciter, rate: st.rate, font: st.font }; st = Object.assign({}, DEF, keep); save(); hifzPage = null; route(); toast('تم مسح التقدّم'); }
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

applyFont();
route();
}
