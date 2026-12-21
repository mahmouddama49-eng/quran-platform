{
'use strict';
const { $, $$, ar, esc, V, S, vIndex, playQueue, verseItems, sayEg, toast, openAyah, surahName, save } = window.APP;
const APP = window.APP;
/* ============ كيفية الوضوء: رسم + شرح بالمصري ============ */
// بيستخدم من app.js وقت الرسم بس: $, $$, ar, V, vIndex, playQueue, sayEg, toast, st, save, esc
const WUDU_STEPS = [
  { t: 'النية وبسم الله', n: 0, parts: ['heart'],
    eg: 'انوي في قلبك إنك هتتوضى عشان تصلي، والنية مكانها القلب، مش لازم تقولها بصوت. وقبل ما تبدأ قول: بسم الله.',
    tip: 'لو نسيت «بسم الله» وضوءك صحيح، بس قولها أول ما تفتكر.' },
  { t: 'اغسل كفوفك', n: 3, parts: ['handR', 'handL'],
    eg: 'اغسل إيدك الاتنين لحد الرسغ تلات مرات، ودخّل صوابعك في بعض عشان المية توصل ما بينهم.',
    tip: 'لو صحيت من النوم، اغسل إيدك قبل ما تدخلها في أي إناء فيه مية.' },
  { t: 'المضمضة', n: 3, parts: ['mouth'],
    eg: 'خد مية بإيدك اليمين، حطها في بقك، لفّها جوه بقك كويس، وبعدين ارميها. تلات مرات.',
    tip: 'لو صايم: مضمض بالراحة ومتبالغش عشان المية متنزلش زورك.' },
  { t: 'الاستنشاق والاستنثار', n: 3, parts: ['nose'],
    eg: 'خد مية بإيدك اليمين، وشمّها بمناخيرك بالراحة، وبعدين طلّعها وانت ماسك مناخيرك بإيدك الشمال. تلات مرات.',
    tip: 'ممكن تعمل المضمضة والاستنشاق مع بعض من نفس الكفّ، زي ما النبي ﷺ كان بيعمل.' },
  { t: 'اغسل وشك', n: 3, parts: ['face'],
    eg: 'اغسل وشك كله تلات مرات: من أول شعر راسك من قدام لحد تحت دقنك، ومن ودنك اليمين لحد ودنك الشمال.',
    tip: 'لو ليك دقن خفيفة خلّي المية توصل لجلدك، ولو كثيفة خلّل فيها بصوابعك.' },
  { t: 'إيدك اليمين للكوع', n: 3, parts: ['armR', 'handR'],
    eg: 'اغسل دراعك اليمين من أطراف صوابعك لحد الكوع، والكوع نفسه لازم يتغسل. تلات مرات.',
    tip: 'اقلع الساعة أو حرّك الخاتم الضيق عشان المية توصل تحته.' },
  { t: 'إيدك الشمال للكوع', n: 3, parts: ['armL', 'handL'],
    eg: 'نفس الكلام في إيدك الشمال: من أطراف صوابعك لحد الكوع، والكوع معاها. تلات مرات.',
    tip: 'ابدأ دايمًا باليمين، النبي ﷺ كان بيحب يبدأ باليمين في كل حاجة.' },
  { t: 'امسح راسك', n: 1, parts: ['head'], move: 'head',
    eg: 'بلّ إيدك بالمية وامسح راسك مرة واحدة: ابدأ من قدام عند جبهتك، وروح بإيدك لورا لحد قفاك، وارجع بيها تاني لقدام.',
    tip: 'ده مسح مش غسل، يعني إيد مبلولة بس، مش تصب مية على راسك.' },
  { t: 'امسح ودانك', n: 1, parts: ['ears'],
    eg: 'بنفس البلل امسح ودانك: صباعك السبابة جوه الودن، وصباعك الكبير من ورا الودن. مرة واحدة.',
    tip: '' },
  { t: 'رجلك اليمين للكعب', n: 3, parts: ['footR'],
    eg: 'اغسل رجلك اليمين لحد الكعبين، وهما العضمتين البارزين اللي على جنب رجلك. تلات مرات، وخلّل بين صوابع رجلك.',
    tip: 'خلي بالك من كعب رجلك من ورا، النبي ﷺ حذّر وقال: «ويلٌ للأعقاب من النار» (متفق عليه)، يعني اللي بيسيب كعبه ناشف.' },
  { t: 'رجلك الشمال للكعب', n: 3, parts: ['footL'],
    eg: 'نفس الكلام في رجلك الشمال: لحد الكعبين، تلات مرات، وخلّل بين الصوابع.',
    tip: '' },
  { t: 'الدعاء بعد الوضوء', n: 0, parts: ['heart', 'sky'],
    eg: 'لما تخلص قول: أشهد أن لا إله إلا الله وحده لا شريك له، وأشهد أن محمدًا عبده ورسوله. النبي ﷺ قال إن اللي يقولها بعد الوضوء تتفتح له أبواب الجنة التمانية يدخل من أي باب يحبه.',
    tip: 'الحديث رواه مسلم. وتقدر تزود: «اللهم اجعلني من التوابين واجعلني من المتطهرين» (رواه الترمذي).' }
];

function wuduFigure() {
  const sk = '#e8b58c', cl = '#3b4a8f';
  return `<svg viewBox="0 0 220 410" class="wfig" role="img" aria-label="رسم شخص بيتوضى">
  <defs><filter id="wglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <g class="sky p" data-p="sky"><path d="M110 4 L110 -10" /></g>
  <!-- الرجلين -->
  <line x1="92" y1="236" x2="89" y2="330" stroke="${cl}" stroke-width="28" stroke-linecap="round"/>
  <line x1="128" y1="236" x2="131" y2="330" stroke="${cl}" stroke-width="28" stroke-linecap="round"/>
  <g class="p" data-p="footR"><line x1="89" y1="332" x2="88" y2="362" stroke="${sk}" stroke-width="16" stroke-linecap="round"/><ellipse cx="80" cy="372" rx="20" ry="9" fill="${sk}"/></g>
  <g class="p" data-p="footL"><line x1="131" y1="332" x2="132" y2="362" stroke="${sk}" stroke-width="16" stroke-linecap="round"/><ellipse cx="140" cy="372" rx="20" ry="9" fill="${sk}"/></g>
  <!-- الجسم -->
  <path d="M64 116 Q110 100 156 116 L150 240 Q110 250 70 240 Z" fill="#f3efe6" stroke="#cfc6b3"/>
  <g class="p" data-p="heart"><path d="M110 168 C102 158 90 164 96 176 L110 188 L124 176 C130 164 118 158 110 168 Z" fill="#e0b84f"/></g>
  <!-- الدراعين -->
  <g class="p" data-p="armR"><line x1="64" y1="120" x2="48" y2="184" stroke="${sk}" stroke-width="18" stroke-linecap="round"/><line x1="48" y1="184" x2="40" y2="250" stroke="${sk}" stroke-width="16" stroke-linecap="round"/><circle cx="48" cy="184" r="9" fill="${sk}"/></g>
  <g class="p" data-p="armL"><line x1="156" y1="120" x2="172" y2="184" stroke="${sk}" stroke-width="18" stroke-linecap="round"/><line x1="172" y1="184" x2="180" y2="250" stroke="${sk}" stroke-width="16" stroke-linecap="round"/><circle cx="172" cy="184" r="9" fill="${sk}"/></g>
  <path d="M64 116 L58 150 L74 154 Z M156 116 L162 150 L146 154 Z" fill="#f3efe6" stroke="#cfc6b3"/>
  <g class="p" data-p="handR"><ellipse cx="38" cy="264" rx="11" ry="15" fill="${sk}"/></g>
  <g class="p" data-p="handL"><ellipse cx="182" cy="264" rx="11" ry="15" fill="${sk}"/></g>
  <!-- الرقبة والراس -->
  <rect x="100" y="94" width="20" height="18" fill="${sk}"/>
  <g class="p" data-p="ears"><ellipse cx="79" cy="62" rx="7" ry="12" fill="${sk}"/><ellipse cx="141" cy="62" rx="7" ry="12" fill="${sk}"/></g>
  <g class="p" data-p="face"><ellipse cx="110" cy="64" rx="31" ry="36" fill="${sk}"/></g>
  <g class="p" data-p="head"><path d="M79 56 C78 22 142 22 141 56 C134 40 86 40 79 56 Z" fill="#2c2a35"/></g>
  <circle cx="99" cy="60" r="3" fill="#2c2a35"/><circle cx="121" cy="60" r="3" fill="#2c2a35"/>
  <g class="p" data-p="nose"><path d="M110 62 L105 78 Q110 81 115 78 Z" fill="#d49d74"/></g>
  <g class="p" data-p="mouth"><path d="M100 87 Q110 94 120 87 Q110 90 100 87 Z" fill="#a8434f" stroke="#a8434f" stroke-width="3"/></g>
  <g class="motion" data-m="head"><path d="M90 30 C100 20 120 20 132 34" fill="none" stroke="#3aa7ff" stroke-width="4" marker-end="url(#arr)"/></g>
  <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#3aa7ff"/></marker></defs>
  <g class="drops"></g>
</svg>`;
}
// مكان المية بتنزل على كل جزء
const DROP_AT = { handR: [38, 240], handL: [182, 240], mouth: [110, 76], nose: [110, 56], face: [110, 30], armR: [52, 150], armL: [168, 150], head: [110, 10], ears: [110, 40], footR: [86, 334], footL: [134, 334] };

let wStep = 0, wAuto = false;
function renderWudu() {
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const g6 = vIndex['5:6'];
  $('#v-wudu').innerHTML = `
  <div class="band"><div class="wrap"><h1>كيفية الوضوء للصلاة</h1>
    <p class="mute">خطوة خطوة بالرسم، وكل خطوة شرحها بالمصري. الجزء اللي بيتغسل بينوّر باللون الأزرق.</p></div></div>
  <div class="wrap">
    <div class="wudu">
      <div class="wstage card">
        ${wuduFigure()}
        <div class="wcount" id="wCount"></div>
      </div>
      <div class="wpanel">
        <div class="wsteps" role="tablist">${WUDU_STEPS.map((s, i) => `<button class="chip ${i === wStep ? 'on' : ''}" data-ws="${i}">${ar(i + 1)}</button>`).join('')}</div>
        <div class="card wcard" id="wCard"></div>
        <div class="row gap">
          <button class="btn ghost" id="wPrev">→ اللي قبلها</button>
          <button class="btn gold" id="wSay">🔈 اسمع الشرح بالمصري</button>
          <button class="btn" id="wNext">الخطوة اللي بعدها ←</button>
        </div>
        <button class="btn ghost" id="wAuto" style="margin-top:10px">▶ شغّل كل الخطوات ورا بعض بالصوت</button>
      </div>
    </div>

    <div class="card" style="margin-top:20px">
      <h2>الوضوء في القرآن</h2>
      <p>ربنا ذكر الوضوء بنفسه في سورة المائدة، آية ٦:</p>
      <p class="qw wayah">${V[g6][2]} <span class="ae">${ar(6)}</span></p>
      <div class="row gap"><button class="btn" id="wAyah">🔊 اسمعها بصوت الحصري</button><button class="btn ghost" id="wAyahT">تفسيرها بالمصري</button></div>
      <p class="note">الآية فيها الأربع حاجات اللي هي «فرض»: الوش، والإيدين للكوعين، ومسح الراس، والرجلين للكعبين. وفي آخرها التيمم لو مفيش مية.</p>
    </div>

    <div class="grid wgrid">
      <div class="card"><h3>✅ فرائض الوضوء (لازم يتعملوا)</h3><ol class="steps">
        <li><span>غسل الوش كله.</span></li><li><span>غسل الإيدين لحد الكوعين.</span></li><li><span>مسح الراس.</span></li><li><span>غسل الرجلين لحد الكعبين.</span></li>
        <li><span>النية في القلب، والترتيب زي ما الآية قالت، ومتسيبش عضو ينشف قبل ما تغسل اللي بعده (عند كتير من العلماء).</span></li></ol></div>
      <div class="card"><h3>⭐ سنن (ليها ثواب)</h3><ol class="steps">
        <li><span>«بسم الله» في الأول.</span></li><li><span>السواك أو فرشة السنان.</span></li><li><span>غسل الكفوف في الأول، والمضمضة والاستنشاق.</span></li>
        <li><span>تبدأ باليمين، وتغسل كل حاجة ٣ مرات.</span></li><li><span>تخلّل بين صوابع الإيدين والرجلين.</span></li><li><span>الدعاء بعد الوضوء.</span></li></ol></div>
      <div class="card"><h3>❌ حاجات بتنقض الوضوء</h3><ol class="steps">
        <li><span>أي حاجة تخرج من قدام أو من ورا: بول، براز، ريح.</span></li><li><span>النوم العميق اللي مبتحسش فيه باللي حواليك.</span></li>
        <li><span>إنك تفقد الوعي (إغماء مثلًا).</span></li>
        <li><span>فيه حاجات العلماء اختلفوا فيها (زي لمس العورة من غير حايل، وأكل لحم الجمل). لو حصل منك حاجة زي كده اسأل شيخ تثق فيه أو دار الإفتاء (١٠٧).</span></li></ol></div>
      <div class="card"><h3>⚠️ أخطاء ناس كتير بتقع فيها</h3><ol class="steps">
        <li><span>مبيغسلش الكوع نفسه، والكوع لازم يتغسل.</span></li><li><span>بيسيب كعب رجله من ورا ناشف.</span></li>
        <li><span>بيسرف في المية: النبي ﷺ كان بيتوضى بمية قليلة جدًا.</span></li>
        <li><span>بيقول النية بصوت عالي، والنية في القلب كفاية.</span></li>
        <li><span>الوسوسة: لو شاكك إنك غسلت عضو ولا لأ بعد ما خلصت، متعيدش، كمّل وصلّي.</span></li></ol></div>
    </div>
    <div class="card" style="margin-top:16px"><h3>💧 مفيش مية أو مش قادر تستعملها؟ (التيمم)</h3>
      <p>اضرب بإيدك الاتنين على تراب نضيف (أو حيطة عليها تراب) ضربة واحدة، وامسح بيهم وشك، وبعدين امسح كفوفك (ظهر كل إيد بالتانية). ده مذكور في نفس آية المائدة.</p></div>
  </div>`;
  const root = $('#v-wudu');
  const show = i => {
    wStep = (i + WUDU_STEPS.length) % WUDU_STEPS.length;
    const s = WUDU_STEPS[wStep];
    root.querySelectorAll('[data-ws]').forEach(b => b.classList.toggle('on', +b.dataset.ws === wStep));
    root.querySelectorAll('.wfig .p').forEach(g => g.classList.toggle('lit', s.parts.includes(g.dataset.p)));
    root.querySelectorAll('.wfig .motion').forEach(g => g.classList.toggle('on', g.dataset.m === s.move));
    const drops = root.querySelector('.wfig .drops'); let h = '';
    s.parts.forEach(p => { const d = DROP_AT[p]; if (!d) return; for (let k = 0; k < 3; k++) h += `<circle class="drop" cx="${d[0] + (k - 1) * 9}" cy="${d[1]}" r="3.4" style="animation-delay:${k * .35}s"/>`; });
    drops.innerHTML = h;
    $('#wCount').innerHTML = s.n ? `<b>${ar(s.n)}</b> ${s.n === 1 ? 'مرة واحدة' : 'مرات'}` : '';
    $('#wCard').innerHTML = `<p class="mute">الخطوة ${ar(wStep + 1)} من ${ar(WUDU_STEPS.length)}</p><h2>${s.t}</h2><p class="egt">${esc(s.eg)}</p>${s.tip ? `<p class="tip">💡 ${esc(s.tip)}</p>` : ''}`;
  };
  show(wStep);
  root.querySelectorAll('[data-ws]').forEach(b => b.onclick = () => { wAuto = false; show(+b.dataset.ws); });
  $('#wPrev').onclick = () => { wAuto = false; show(wStep - 1); };
  $('#wNext').onclick = () => { wAuto = false; show(wStep + 1); };
  const say = (done) => { const s = WUDU_STEPS[wStep]; sayEg(`${s.t}. ${s.eg} ${s.tip}`, $('#wSay'), done); };
  $('#wSay').onclick = () => { wAuto = false; say(); };
  $('#wAuto').onclick = () => {
    wAuto = true; show(0);
    const next = () => { if (!wAuto || location.hash !== '#wudu') return; if (wStep >= WUDU_STEPS.length - 1) { wAuto = false; return toast('تقبّل الله، كده الوضوء خلص'); } show(wStep + 1); say(next); };
    say(next);
  };
  $('#wAyah').onclick = () => playQueue([{ g: g6 }], { title: 'آية الوضوء — المائدة ٦', noSave: true });
  $('#wAyahT').onclick = () => openAyah(g6);
}

window.renderWudu = renderWudu;
}
