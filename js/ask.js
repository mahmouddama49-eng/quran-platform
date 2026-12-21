{
'use strict';
const { $, $$, ar, esc, V, S, vIndex, playQueue, verseItems, sayEg, toast, openAyah, surahName, save } = window.APP;
const APP = window.APP;
/* ============ اسأل: مشكلتك أو سؤالك ← إجابة من القرآن + تتصرف إزاي ============
   ١) مكتبة مشاكل جاهزة (data/topics.js) + بحث في معاني كل آيات المصحف (من غير نت)
   ٢) اختياري: ذكاء اصطناعي كامل بمفتاح المستخدم نفسه (Claude أو Gemini)، والآيات بتتعرض من المصحف نفسه مش من كلام الذكاء الاصطناعي */

/* ---------- تجهيز الكلام العربي للبحث ---------- */
const AR_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F2\u0640]/g;
const normAr = s => String(s || '').replace(AR_MARKS, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\u0621-\u064Aa-z0-9\s]/gi, ' ').toLowerCase();
const STOP = new Set('في من على علي عن الي الى ان انا انت انتي هو هي احنا انتو هما ده دي دا دول اللي الذي التي ايه اي ازاي ازاى ليه مش مو و يا كده كدا عشان علشان لما لو بس كل حاجه حاجة حد مع بعد قبل عند فيه فيها ما لا لم لن قد كان كانت يكون هذا هذه ذلك تلك ثم او أو بين اني انه انها كنت عايز عاوز محتاج نفسي ممكن اعمل اعمله اتصرف اتصرف ازاي يعني طب طيب جدا اوي خالص برضه برده لسه حتى غير'.split(' ').map(normAr));
function stemAr(w) {
  if (w.length > 4) w = w.replace(/^(وال|بال|فال|كال|لل|ال)/, '');
  if (w.length > 4) w = w.replace(/^(و|ف|ب|ه|ح)(?=...)/, '');
  if (w.length > 4) w = w.replace(/(هما|كما|ها|هم|هن|كم|كن|نا|ني|ات|ون|ين|ان|وا|تي|ته|ش)$/, '');
  else if (w.length > 3) w = w.replace(/(ه|ي|ك|ش)$/, '');
  return w;
}
const toks = s => normAr(s).split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
// كلمات عامية ← كلمات القرآن والتفسير
const SYN = {
  زعلان: 'حزن', حزين: 'حزن', مخنوق: 'ضيق صدر', متضايق: 'ضيق', قلقان: 'خوف', خايف: 'خوف', مرعوب: 'خوف',
  فلوس: 'مال رزق', شغل: 'عمل رزق', وظيفه: 'رزق عمل', مرتب: 'رزق', مراتي: 'زوج نساء', جوزي: 'زوج', خطيبتي: 'نكاح',
  ابويا: 'والد اب', امي: 'ام والد', عيالي: 'اولاد ولد', ولادي: 'اولاد ولد', ابني: 'ولد ابن', بنتي: 'بنات ولد', اخويا: 'اخ', اختي: 'اخت',
  كدب: 'كذب', بكدب: 'كذب', اتظلمت: 'ظلم', ظلمني: 'ظلم', مديون: 'دين', عيان: 'مرض شفاء', تعبان: 'مرض ضر', مات: 'موت', ماتت: 'موت',
  اتخانقت: 'خصام غضب', خناقه: 'غضب', عصبي: 'غضب', زهقان: 'صبر', ربنا: 'الله رب', سرقت: 'سرق', سرقني: 'سرق', حرامي: 'سرق',
  بصلي: 'صلاه', صلاتي: 'صلاه', بذاكر: 'علم', امتحان: 'علم', سجاير: 'تهلكه خبائث', مخدرات: 'خمر تهلكه', صاحبي: 'خليل', صحابي: 'خليل',
  جاري: 'جار', الجيران: 'جار', كسلان: 'سعي', ذنب: 'ذنب توبه مغفره', ذنوبي: 'ذنب توبه مغفره', حسد: 'حسد', غيران: 'حسد', طلاق: 'طلاق',
  جواز: 'نكاح زوج', اتجوز: 'نكاح زوج', وحيد: 'قريب', لوحدي: 'قريب', يتيم: 'يتيم', مسكين: 'مسكين', فقير: 'فقر', خلفه: 'ذريه ولد'
};
const SYN_N = {}; Object.keys(SYN).forEach(k => SYN_N[normAr(k)] = SYN[k]);
function expand(q) {
  const out = [];
  toks(q).forEach(w => { out.push(w); if (SYN_N[w]) out.push(...SYN_N[w].split(' ')); const s = stemAr(w); if (SYN_N[s]) out.push(...SYN_N[s].split(' ')); });
  return out;
}

/* ---------- ١) مواضيع جاهزة ---------- */
let TOPIC_IDX = null;
function topicIdx() {
  if (TOPIC_IDX) return TOPIC_IDX;
  return TOPIC_IDX = window.TOPICS.map(t => ({ t, phr: t.k.map(normAr).map(x => x.trim()), title: toks(t.t).map(stemAr) }));
}
function matchTopics(q) {
  const nq = ' ' + normAr(q).replace(/\s+/g, ' ') + ' ';
  const qs = toks(q).map(stemAr);
  const res = [];
  for (const it of topicIdx()) {
    let sc = 0;
    for (const p of it.phr) {
      if (p.includes(' ')) { if (nq.includes(' ' + p + ' ') || nq.includes(' ' + p)) sc += 3; continue; }
      const ps = stemAr(p);
      if (qs.some(w => w === ps || (ps.length >= 3 && w.startsWith(ps)) || (w.length >= 4 && ps.startsWith(w)))) sc += 2;
    }
    for (const w of it.title) if (w.length >= 3 && qs.includes(w)) sc += 1;
    if (sc) res.push({ t: it.t, sc: sc + (it.t.urgent ? 5 : 0) });
  }
  return res.sort((a, b) => b.sc - a.sc);
}

/* ---------- ٢) البحث في معاني المصحف كله (BM25) ---------- */
let BM = null;
function bmBuild() {
  if (BM) return BM;
  const docs = [], df = new Map(); let tot = 0;
  for (let g = 0; g < V.length; g++) {
    const key = V[g][0] + ':' + V[g][1];
    const text = (window.TAFSIR_EG[key] || '') + ' ' + (window.TAFSIR[g] || '') + ' ' + V[g][2];
    const tf = new Map(); let len = 0;
    for (const w of toks(text)) { const s = stemAr(w); tf.set(s, (tf.get(s) || 0) + 1); len++; }
    for (const s of tf.keys()) df.set(s, (df.get(s) || 0) + 1);
    docs.push({ tf, len }); tot += len;
  }
  return BM = { docs, df, avg: tot / docs.length, N: docs.length };
}
function bmSearch(q, k = 12) {
  const { docs, df, avg, N } = bmBuild();
  const terms = [...new Set(expand(q).map(stemAr))].filter(t => t.length >= 2 && df.has(t));
  if (!terms.length) return [];
  const idf = t => Math.log(1 + (N - df.get(t) + .5) / (df.get(t) + .5));
  const sc = [];
  for (let g = 0; g < N; g++) {
    const d = docs[g]; let s = 0;
    for (const t of terms) { const f = d.tf.get(t); if (f) s += idf(t) * f * 2.2 / (f + 1.2 * (.25 + .75 * d.len / avg)); }
    if (s > 0) sc.push([g, s]);
  }
  sc.sort((a, b) => b[1] - a[1]);
  return sc.slice(0, k);
}

/* ---------- عرض آية من المصحف (النص دايمًا من المصحف نفسه) ---------- */
function refRange(ref) {
  const m = String(ref).match(/^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/); if (!m) return null;
  const s = +m[1], a = +m[2], b = +(m[3] || m[2]);
  if (!S[s - 1] || a < 1 || b < a || b > S[s - 1][3] || b - a > 12) return null;
  return [vIndex[s + ':' + a], vIndex[s + ':' + b]];
}
function ayahCard(ref, withEg = true) {
  const r = refRange(ref); if (!r) return '';
  const [g1, g2] = r; let txt = '', eg = '';
  for (let g = g1; g <= g2; g++) { txt += V[g][2] + ` <span class="ae">${ar(V[g][1])}</span> `; const e = window.TAFSIR_EG[V[g][0] + ':' + V[g][1]]; if (e) eg += (eg ? ' ' : '') + e; }
  const [s] = V[g1];
  return `<div class="acard"><div class="qw">${txt}</div>
    <div class="aref"><span>سورة ${surahName(s)} — ${g1 === g2 ? 'آية ' + ar(V[g1][1]) : 'الآيات ' + ar(V[g1][1]) + '–' + ar(V[g2][1])}</span>
    <span class="row gap"><button class="btn ghost sm" data-aplay="${g1}-${g2}">🔊 الحصري</button><button class="btn ghost sm" data-ataf="${g1}">تفسير</button></span></div>
    ${withEg && eg ? `<p class="egt sm">${esc(eg)}</p>` : ''}</div>`;
}
function topicHTML(t) {
  return `<article class="card topic ${t.urgent ? 'urgent' : ''}">
    <h2>${esc(t.t)}</h2>
    <h3>📖 ربنا بيقولك إيه؟</h3><p class="egt">${esc(t.x)}</p>
    ${t.a.map(r => ayahCard(r)).join('')}
    <h3>✅ تتصرف إزاي؟</h3><ol class="steps">${t.do.map(d => `<li><span>${esc(d)}</span></li>`).join('')}</ol>
    ${t.d ? `<h3>🤲 دعاء من القرآن</h3>${ayahCard(t.d, false)}` : ''}
    <button class="btn ghost sm" data-say="${t.id}">🔈 اسمع الإجابة بصوت مصري</button>
  </article>`;
}

/* ---------- ٣) الذكاء الاصطناعي (اختياري، بمفتاح المستخدم) ---------- */
const AI_SYS = `إنت مرشد مسلم مصري طيب وحكيم. شغلتك تساعد الناس يلاقوا إجابة مشكلتهم أو سؤالهم من القرآن الكريم، وتقولهم يتصرفوا إزاي عمليًا في حياتهم.

القواعد:
1. اتكلم بالعامية المصرية البسيطة، بحنان واحترام، من غير وعظ تقيل ولا تخويف ولا حكم على الشخص.
2. اعتمد على القرآن أولًا. أي آية تستشهد بيها اكتب مرجعها بالشكل ده بالظبط: [[رقم السورة:رقم الآية]] أو [[رقم السورة:من-لحد]]، مثلًا [[94:5-6]] أو [[2:153]]. متكتبش نص الآية بنفسك أبدًا، الموقع هيعرض النص الصحيح من المصحف مكان المرجع. اكتب بعد المرجع معناها بالمصري وإزاي بتنطبق على حالته.
3. استخدم الآيات المقترحة اللي في الرسالة لو مناسبة، وتقدر تستشهد بآيات تانية بس لو متأكد تمامًا من رقم السورة والآية.
4. متألفش أحاديث. لو ذكرت حديث يبقى مشهور وصحيح وقول مين رواه، ولو مش متأكد متذكروش.
5. الأسئلة الفقهية اللي محتاجة فتوى دقيقة (طلاق، ميراث، معاملات بنكية، كفارات، أحكام تفصيلية): اديله اللي القرآن بيقوله بشكل عام، وقوله يسأل دار الإفتاء المصرية على رقم 107.
6. لو فيه أي إشارة لأذى النفس أو الانتحار أو عنف أو خطر: ابدأ بطمأنته إنه غالي، وقوله يكلم حد قريب فورًا، وخط الدعم النفسي في مصر 08008880700، والإسعاف 123. وبعدين كمّل.
7. لو المشكلة طبية أو نفسية شديدة، وجّهه للدكتور المتخصص جنب الإيمان والدعاء، ووضّح إن ده مش ضد التوكل.
8. لو السؤال ملوش علاقة بالدين أو الحياة (زي برمجة أو حسابات)، قوله بلطف إن القسم ده للمشاكل والأسئلة اللي ليها إجابة في القرآن.
9. خليك مختصر ومفيد. الشكل:
## الفكرة باختصار
سطرين بيطمنوه ويلخصوا.
## ربنا بيقولك إيه
- [[س:آ]] — المعنى بالمصري وإزاي ينطبق عليه
(من 3 لـ 5 آيات)
## تتصرف إزاي
- خطوات عملية محددة (من 4 لـ 6)، كل خطوة يقدر يعملها النهارده
## دعاء من القرآن
[[س:آ]] وجملة صغيرة`;
let askHist = [];
const aiCfg = () => APP.st.ai || {};
function aiContext(q, topics, hits) {
  let c = 'آيات ممكن تكون مناسبة (من البحث في المصحف، رقم السورة:الآية ثم معناها):\n';
  const seen = new Set();
  topics.slice(0, 2).forEach(({ t }) => { c += `\n[موضوع: ${t.t}]\n`; t.a.forEach(r => { if (!seen.has(r)) { seen.add(r); c += `- [[${r}]]\n`; } }); });
  hits.slice(0, 10).forEach(([g]) => { const r = V[g][0] + ':' + V[g][1]; if (seen.has(r)) return; seen.add(r); c += `- [[${r}]] ${(window.TAFSIR_EG[r] || '').slice(0, 180)}\n`; });
  return c;
}
async function* sse(res) {
  const rd = res.body.getReader(), dec = new TextDecoder(); let buf = '';
  for (; ;) {
    const { value, done } = await rd.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    let i; while ((i = buf.indexOf('\n\n')) >= 0) { const ev = buf.slice(0, i); buf = buf.slice(i + 2); const d = ev.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join(''); if (d && d !== '[DONE]') { try { yield JSON.parse(d); } catch (e) { } } }
  }
}
async function aiAsk(messages, onText) {
  const cfg = aiCfg();
  if (cfg.prov === 'gemini') {
    const model = cfg.model || 'gemini-flash-latest';
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(cfg.key)}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: AI_SYS }] }, contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), generationConfig: { temperature: 0.4, maxOutputTokens: 4096 } })
    });
    if (!res.ok) throw new Error(await aiErr(res));
    for await (const ev of sse(res)) { const parts = ev.candidates && ev.candidates[0] && ev.candidates[0].content && ev.candidates[0].content.parts; if (parts) parts.forEach(p => p.text && onText(p.text)); }
    return;
  }
  // Claude (Anthropic API) — من المتصفح مباشرة بمفتاح المستخدم
  const body = { model: cfg.model || 'claude-opus-5-5', max_tokens: 8000, stream: true, output_config: { effort: 'medium' }, system: AI_SYS, messages, fallbacks: 'default' };
  const send = b => fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': cfg.key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true', ...(b.fallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) },
    body: JSON.stringify(b)
  });
  let res = await send(body);
  if (res.status === 400) { const t = await res.clone().text(); if (/fallback/i.test(t)) { delete body.fallbacks; res = await send(body); } }
  if (!res.ok) throw new Error(await aiErr(res));
  for await (const ev of sse(res)) {
    if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') onText(ev.delta.text);
    else if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason === 'refusal') onText('\n\n(الذكاء الاصطناعي اعتذر عن الإجابة على السؤال ده. جرّب تكتبه بشكل تاني، أو اعتمد على الآيات اللي تحت.)');
    else if (ev.type === 'error') throw new Error(ev.error && ev.error.message || 'خطأ');
  }
}
async function aiErr(res) {
  let m = ''; try { const j = await res.json(); m = (j.error && (j.error.message || j.error.status)) || ''; } catch (e) { }
  if (res.status === 401 || res.status === 403 || /API key|api_key|permission/i.test(m)) return 'المفتاح مش شغال. اتأكد إنك نسخته صح.';
  if (res.status === 429) return 'الطلبات كتير دلوقتي أو الرصيد خلص. استنى شوية وجرّب تاني.';
  if (res.status === 404) return 'اسم الموديل مش موجود. امسح خانة الموديل وجرّب تاني.';
  return 'حصلت مشكلة (' + res.status + ') ' + m;
}
// تحويل رد الذكاء الاصطناعي لصفحة: عناوين، نقط، والآيات من المصحف
function aiHTML(t) {
  const lines = esc(t).split('\n'); let h = '', inList = false;
  const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[\s*(\d{1,3}\s*:\s*\d{1,3}(?:\s*-\s*\d{1,3})?)\s*\]\]/g, (m, r) => { const c = ayahCard(r.replace(/\s/g, ''), false); return c ? `</p>${c}<p>` : ''; });
  for (let ln of lines) {
    ln = ln.trim();
    if (/^#{1,4}\s/.test(ln)) { if (inList) { h += '</ul>'; inList = false; } h += `<h3>${inline(ln.replace(/^#+\s*/, ''))}</h3>`; }
    else if (/^[-*•]\s/.test(ln) || /^\d+[.)]\s/.test(ln)) { if (!inList) { h += '<ul class="ailist">'; inList = true; } h += `<li><p>${inline(ln.replace(/^([-*•]|\d+[.)])\s*/, ''))}</p></li>`; }
    else if (ln) { if (inList) { h += '</ul>'; inList = false; } h += `<p>${inline(ln)}</p>`; }
  }
  if (inList) h += '</ul>';
  return h.replace(/<p>\s*<\/p>/g, '');
}

/* ---------- الصفحة ---------- */
const ASK_EX = ['أنا زعلان ومخنوق ومش عارف ليه', 'مش لاقي شغل والفلوس مش مكفية', 'اتخانقت مع أبويا وزعقتله', 'عايز أبطل سجاير', 'حد ظلمني في الشغل', 'عملت ذنب كبير وحاسس إن ربنا مش هيسامحني', 'قلقان من الامتحانات', 'مراتي وأنا على طول بنتخانق'];
function renderAsk() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const cfg = aiCfg(), on = !!cfg.key;
  $('#v-ask').innerHTML = `
  <div class="band"><div class="wrap"><h1>اسأل… والقرآن يجاوبك</h1>
    <p class="mute">احكي مشكلتك أو اسأل عن أي حاجة بالمصري. هتلاقي إيه اللي ربنا قاله في القرآن عنها، بالآيات بصوت الحصري، وتتصرف إزاي خطوة خطوة.</p></div></div>
  <div class="wrap">
    <div class="card askbox">
      <textarea id="askQ" rows="3" placeholder="مثلًا: أنا متضايق عشان اتخانقت مع أمي ومش عارف أصالحها إزاي…">${esc(APP.st.lastQ || '')}</textarea>
      <div class="row gap">
        <button class="btn gold big" id="askGo">اسأل</button>
        <button class="btn ghost" id="askMic">🎤 قولها بصوتك</button>
        ${askHist.length ? '<button class="btn ghost" id="askNew">سؤال جديد</button>' : ''}
      </div>
      <div class="exs">${ASK_EX.map(x => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="note aistat">${on ? `✅ الذكاء الاصطناعي الكامل شغّال (${cfg.prov === 'gemini' ? 'Gemini' : 'Claude'}) وهيكتبلك إجابة مخصوصة لسؤالك، والآيات بتتعرض من المصحف نفسه.` : 'الإجابة دلوقتي من مكتبة فيها أكتر من ٤٠ مشكلة من مشاكل الحياة، ومن البحث في معاني كل آيات المصحف. وعشان تاخد إجابة ذكاء اصطناعي مكتوبة مخصوص لسؤالك أيًّا كان، شغّل الذكاء الاصطناعي من تحت.'}</p>
      <details class="aiset" ${on ? '' : ''}><summary>⚙️ ${on ? 'إعدادات الذكاء الاصطناعي' : 'شغّل الذكاء الاصطناعي الكامل (اختياري)'}</summary>
        <label class="field">الخدمة
          <select id="aiProv"><option value="gemini" ${cfg.prov !== 'claude' ? 'selected' : ''}>Google Gemini (فيه استخدام مجاني)</option><option value="claude" ${cfg.prov === 'claude' ? 'selected' : ''}>Claude من Anthropic (أقوى، بفلوس)</option></select></label>
        <label class="field">المفتاح (API key)<input id="aiKey" type="password" autocomplete="off" value="${esc(cfg.key || '')}" placeholder="الصق المفتاح هنا"></label>
        <details><summary class="note">متقدم: اسم الموديل</summary><input id="aiModel" value="${esc(cfg.model || '')}" placeholder="سيبها فاضية للاختيار التلقائي"></details>
        <ol class="steps sm" id="aiHow"></ol>
        <p class="note">🔒 المفتاح بيتحفظ على جهازك ده بس، ومش بيتبعت لأي حد غير الخدمة اللي اخترتها. سؤالك بيتبعت للخدمة دي عشان تكتب الإجابة.</p>
        <div class="row gap"><button class="btn" id="aiSave">احفظ وجرّب</button>${on ? '<button class="btn ghost danger" id="aiOff">اقفل الذكاء الاصطناعي</button>' : ''}</div>
        <div id="aiTest"></div>
      </details>
    </div>
    <div id="askOut"></div>
    <div class="card" style="margin-top:20px"><h3>أو اختار من المواضيع</h3><div class="exs">${window.TOPICS.map(t => `<button class="chip" data-tp="${t.id}">${esc(t.t)}</button>`).join('')}</div></div>
  </div>`;
  const root = $('#v-ask');
  const how = () => { $('#aiHow').innerHTML = $('#aiProv').value === 'gemini'
    ? '<li><span>ادخل على <b>aistudio.google.com</b> بحساب جوجل بتاعك.</span></li><li><span>دوس <b>Get API key</b> وبعدين <b>Create API key</b>.</span></li><li><span>انسخ المفتاح والصقه هنا. فيه حد استخدام مجاني كل يوم.</span></li>'
    : '<li><span>ادخل على <b>platform.claude.com</b> واعمل حساب.</span></li><li><span>اشحن رصيد صغير، وبعدين من <b>API Keys</b> دوس <b>Create Key</b>.</span></li><li><span>انسخ المفتاح (بيبدأ بـ sk-ant-) والصقه هنا.</span></li>'; };
  how(); $('#aiProv').onchange = how;
  $('#aiSave').onclick = async () => {
    const key = $('#aiKey').value.trim(); if (!key) return toast('الصق المفتاح الأول');
    APP.st.ai = { prov: $('#aiProv').value, key, model: $('#aiModel').value.trim() }; save();
    const out = $('#aiTest'); out.innerHTML = '<p class="listening">بجرّب المفتاح…</p>';
    try { let t = ''; await aiAsk([{ role: 'user', content: 'قول «تمام، أنا جاهز» بس.' }], x => t += x); out.innerHTML = `<p class="res ok">✓ شغال! ${esc(t.slice(0, 60))}</p>`; setTimeout(renderAsk, 900); }
    catch (e) { out.innerHTML = `<p class="res bad">${esc(e.message)}</p>`; }
  };
  const off = $('#aiOff'); if (off) off.onclick = () => { delete APP.st.ai; save(); renderAsk(); };
  root.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#askQ').value = b.dataset.ex; askHist = []; doAsk(); });
  root.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { const t = window.TOPICS.find(x => x.id === b.dataset.tp); $('#askOut').innerHTML = topicHTML(t); $('#askOut').scrollIntoView({ behavior: 'smooth' }); });
  $('#askGo').onclick = () => doAsk();
  $('#askQ').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) doAsk(); };
  const nw = $('#askNew'); if (nw) nw.onclick = () => { askHist = []; APP.st.lastQ = ''; save(); renderAsk(); $('#askQ').focus(); };
  $('#askMic').onclick = async () => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition; if (!R) return toast('المتصفح ده مش بيدعم الكلام بالصوت. استخدم Chrome.');
    const r = new R(); r.lang = 'ar-EG'; r.interimResults = false; const b = $('#askMic'); b.textContent = '🎤 بسمعك…';
    r.onresult = e => { $('#askQ').value = ($('#askQ').value + ' ' + e.results[0][0].transcript).trim(); };
    r.onend = () => { b.textContent = '🎤 قولها بصوتك'; };
    try { r.start(); } catch (e) { }
  };
  root.addEventListener('click', e => {
    const p = e.target.closest('[data-aplay]'), t = e.target.closest('[data-ataf]'), s = e.target.closest('[data-say]');
    if (p) { const [a, b] = p.dataset.aplay.split('-').map(Number); playQueue(verseItems(a, b, false), { title: 'الحصري', noSave: true }); }
    if (t) openAyah(+t.dataset.ataf);
    if (s) { const tp = window.TOPICS.find(x => x.id === s.dataset.say); sayEg(`${tp.t}. ${tp.x} وتتصرف إزاي: ${tp.do.join(' ')}`, s); }
  });
}
async function doAsk() {
  const q = $('#askQ').value.trim(); if (q.length < 3) return toast('اكتب سؤالك أو مشكلتك الأول');
  APP.st.lastQ = q; save();
  const topics = matchTopics(q), hits = bmSearch(q, 12);
  const cfg = aiCfg(), out = $('#askOut');
  const top = topics.filter(t => t.sc >= 2).slice(0, 2);
  const urgent = top.find(x => x.t.urgent);
  let local = '';
  if (top.length) local += top.map(x => topicHTML(x.t)).join('');
  const shown = new Set(top.flatMap(x => x.t.a));
  const rel = hits.filter(([g]) => !shown.has(V[g][0] + ':' + V[g][1])).slice(0, top.length ? 5 : 8);
  if (rel.length) local += `<div class="card"><h3>🔎 آيات تانية قريبة من سؤالك</h3>${rel.map(([g]) => ayahCard(V[g][0] + ':' + V[g][1])).join('')}</div>`;
  if (!top.length && !rel.length) local = '<div class="card"><p>ملقتش آيات قريبة من الكلام ده. جرّب تكتب مشكلتك بكلام أكتر، أو اختار من المواضيع تحت.</p></div>';
  const note = '<p class="note disclaimer">ده توجيه عام من القرآن الكريم ومش فتوى. الأسئلة الفقهية الدقيقة اسأل فيها دار الإفتاء المصرية (١٠٧).</p>';
  if (!cfg.key) {
    out.innerHTML = (top.length ? '' : '<p class="note">ملقتش موضوع جاهز مطابق بالظبط، فدي أقرب آيات لسؤالك من معاني المصحف كله. لإجابة مكتوبة مخصوص لسؤالك شغّل الذكاء الاصطناعي من فوق.</p>') + local + note;
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  out.innerHTML = `${urgent ? topicHTML(urgent.t) : ''}<div class="card aians"><h2>🤖 الإجابة</h2><div id="aiBody"><p class="listening">بيفكر ويدوّر في القرآن…</p></div></div>
    <details class="card"><summary><b>📚 الآيات والمواضيع اللي لقيناها في المصحف لسؤالك</b></summary>${local}</details>${note}`;
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const msg = `${aiContext(q, topics, hits)}\n\nسؤال/مشكلة الشخص:\n${q}`;
  const messages = askHist.concat([{ role: 'user', content: msg }]);
  let txt = '', t0 = 0; const body = $('#aiBody');
  try {
    await aiAsk(messages, x => { txt += x; const now = performance.now(); if (now - t0 > 120) { t0 = now; body.innerHTML = aiHTML(txt); } });
    body.innerHTML = aiHTML(txt) + '<button class="btn ghost sm" id="aiSay">🔈 اسمع الإجابة بصوت مصري</button>';
    $('#aiSay').onclick = () => sayEg(txt.replace(/\[\[[^\]]+\]\]/g, '').replace(/[#*]/g, ''), $('#aiSay'));
    askHist = messages.concat([{ role: 'assistant', content: txt }]).slice(-8);
    const nb = $('#askNew'); if (!nb) { const b = document.createElement('button'); b.className = 'btn ghost'; b.id = 'askNew'; b.textContent = 'سؤال جديد'; b.onclick = () => { askHist = []; APP.st.lastQ = ''; save(); renderAsk(); }; $('#askGo').after(b); }
    $('#askQ').value = ''; $('#askQ').placeholder = 'عايز تسأل سؤال متابعة؟ اكتبه هنا…';
  } catch (e) {
    body.innerHTML = `<p class="res bad">${esc(e.message || 'مقدرتش أوصل للذكاء الاصطناعي.')}</p><p>دي الإجابة من مكتبة المنصة:</p>` + local;
  }
}

window.renderAsk = renderAsk;
}
