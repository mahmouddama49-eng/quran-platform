/* ============ البُق: رسم مخرج كل حرف + وش بيتحرك ببطء مع صوت الحصري ============ */
(function () {
  'use strict';

  /* ---------- 1) شرح كل حرف بالمصري: البق بيعمل إيه + غلطة المصريين ---------- */
  // [المنطقة، إزاي تنطقه بالمصري، تحذير من نطقنا العامي]
  const LT = {
    'ا': ['jawf', 'افتح بقك براحتك والصوت يطلع من جوه صدرك وزورك، من غير ما لسانك يلمس حاجة.', 'الألف مفيهاش ضغط ولا تقطيع، هي مدّ للفتحة اللي قبلها.'],
    'ء': ['glottal', 'اقفل زورك لحظة صغيرة وافتحه فجأة، زي أول «أ» في «أنا».', 'متبلعهاش زي ما بنقول «سال» بدل «سأل»، لازم تبان.'],
    'ب': ['lips', 'اقفل شفايفك على بعض كويس، وبعدين افتحهم مرة واحدة.', 'لو ساكنة خليها تنطّ نطة صغيرة (قلقلة).'],
    'ت': ['alveolar', 'طرف لسانك يلمس ورا سنانك اللي فوق من جوه، وبعدين يسيب، ويطلع نَفَس خفيف.', 'خفيفة ومش مفخّمة، متقلبهاش «ط».'],
    'ث': ['dental', 'طلّع طرف لسانك شوية بين سنانك اللي فوق واللي تحت، وطلّع هوا خفيف.', 'إحنا في مصر بنقولها «س» أو «ت» (زي «تلاتة»)، لكن في القرآن لازم لسانك يطلع.'],
    'ج': ['palatal', 'وسط لسانك يلزق في سقف بقك، وبعدين يسيب مع صوت.', 'مش «g» بتاعة «جمل» المصري. هي «جيم» معطّشة زي ما الشيخ بيقولها، ولو ساكنة اعمل قلقلة.'],
    'ح': ['pharynx', 'من نص زورك، نَفَس دافي من غير خشونة، زي ما تنفخ على إزاز النضارة عشان تمسحه.', 'متخليهاش «هـ» خفيفة ولا «خ» خشنة.'],
    'خ': ['uvular', 'من آخر زورك ناحية بقك، صوت خشن شوية ومفخّم، آخر لسانك قريب من سقف بقك من ورا.', 'خليها تقيلة (مفخمة)، خصوصًا لو بعدها فتحة.'],
    'د': ['alveolar', 'طرف لسانك ورا سنانك اللي فوق، والصوت طالع من زورك.', 'لو ساكنة اعمل قلقلة (نطة صغيرة) زي «قَدْ».'],
    'ذ': ['dental', 'طلّع طرف لسانك بين سنانك، والصوت طالع من زورك.', 'إحنا بنقولها «ز» أو «د» (زي «ده»)، لكن في القرآن لسانك لازم يطلع شوية.'],
    'ر': ['alveolar', 'طرف لسانك يخبط خبطة خفيفة في سقف بقك ورا السنان.', 'متكرّرهاش وترعّش لسانك كتير. بتتفخّم مع الفتحة والضمة، وبتترقّق مع الكسرة.'],
    'ز': ['sibilant', 'سنانك قريبة من بعض، وطرف لسانك ورا سنانك التحتانية، والصوت زي الزنّ «زززز».', 'خفيفة، متخليهاش «ظ».'],
    'س': ['sibilant', 'زي الزاي بالظبط بس من غير صوت من الزور، صفير خفيف «سسسس».', 'خفيفة ومرققة، متقلبهاش «ص».'],
    'ش': ['palatal', 'قدّم شفايفك لقدام شوية، ووسط لسانك قريب من سقف بقك، والهوا يتفرّش «شششش».', ''],
    'ص': ['sibilant', 'زي السين بس تقيلة: ارفع آخر لسانك لفوق، وبقك يتملي صوت.', 'متخليهاش «س»: «صراط» مش «سراط».'],
    'ض': ['lateral', 'جنب لسانك (أو الجنبين) يلمس ضروسك اللي فوق، والصوت تقيل وطويل شوية.', 'مش «د» تقيلة ولا «ظ». لسانك لازم يكون مرفوع ومفخّم.'],
    'ط': ['alveolar', 'زي التاء بس تقيلة جدًا: لسانك كله مرفوع لسقف بقك، ولو ساكنة اعمل قلقلة.', 'أتقل حرف في العربي، متخليهاش «ت».'],
    'ظ': ['dental', 'طلّع طرف لسانك بين سنانك وفخّمها (ارفع آخر لسانك).', 'إحنا بنقولها «ز» تقيلة زي «زالم»، لكن الصح لسانك يطلع: «ظالم».'],
    'ع': ['pharynx', 'من نص زورك، اضغط زورك شوية والصوت يطلع.', 'متخليهاش «أ»: «عليم» مش «أليم».'],
    'غ': ['uvular', 'من آخر زورك، زي صوت الغرغرة الخفيفة.', 'خليها مفخّمة.'],
    'ف': ['labiodental', 'سنانك اللي فوق تلمس شفتك التحتانية من جوه، والهوا يعدّي.', ''],
    'ق': ['uvular', 'آخر لسانك يلزق في آخر سقف بقك من ورا، صوت تقيل، ولو ساكنة اعمل قلقلة.', 'مش همزة زي ما بنقول «ءال» بدل «قال»، ومش «g». القاف في القرآن قاف.'],
    'ك': ['velar', 'آخر لسانك يلمس سقف بقك (قدام القاف شوية)، وفيها نَفَس خفيف.', 'خفيفة، متخليهاش «ق».'],
    'ل': ['alveolar', 'طرف لسانك يلزق في اللثة اللي ورا سنانك اللي فوق، والصوت يعدّي من الجناب.', 'لام لفظ الجلالة «الله» بتتفخّم بعد الفتحة والضمة.'],
    'م': ['lips', 'اقفل شفايفك على بعض والصوت يطلع من مناخيرك (غنّة).', 'لو مشددة طوّل الغنّة حركتين.'],
    'ن': ['alveolar', 'طرف لسانك ورا سنانك اللي فوق، والصوت يطلع من مناخيرك (غنّة).', 'لو مشددة طوّل الغنّة حركتين.'],
    'ه': ['glottal', 'نَفَس خفيف من آخر زورك، زي ما تتنهد.', 'متبلعهاش في آخر الكلمة، لازم تبان.'],
    'و': ['round', 'ضمّ شفايفك لقدام زي ما هتدي بوسة، من غير ما تقفلهم.', ''],
    'ي': ['palatal', 'افرد شفايفك ووسط لسانك يقرّب من سقف بقك.', '']
  };
  const HEAVY = 'صضطظقغخ';
  const ZONE = {
    jawf: ['الجوف', 'الفراغ اللي جوه بقك وزورك'], glottal: ['أقصى الحلق', 'آخر زورك من تحت، جنب صدرك'],
    pharynx: ['وسط الحلق', 'نص زورك'], uvular: ['أدنى الحلق / أقصى اللسان', 'آخر زورك ناحية بقك وآخر لسانك'],
    velar: ['أقصى اللسان', 'آخر لسانك مع سقف بقك'], palatal: ['وسط اللسان', 'نص لسانك مع سقف بقك'],
    lateral: ['حافة اللسان', 'جنب لسانك مع الضروس اللي فوق'], alveolar: ['طرف اللسان', 'طرف لسانك ورا سنانك اللي فوق'],
    sibilant: ['طرف اللسان (صفير)', 'طرف لسانك ورا سنانك التحتانية وسنانك قريبة من بعض'],
    dental: ['طرف اللسان مع أطراف السنان', 'طرف لسانك طالع بين سنانك'],
    labiodental: ['الشفة مع السنان', 'سنانك اللي فوق على شفتك التحتانية'], lips: ['الشفتان', 'شفايفك الاتنين على بعض'],
    round: ['الشفتان مضمومتان', 'شفايفك مضمومة لقدام']
  };

  /* ---------- 2) رسم جانبي للبق والزور (المخرج) ---------- */
  // نقطة المخرج على الرسم
  const ZP = { jawf: [140, 140], glottal: [76, 214], pharynx: [70, 172], uvular: [86, 118], velar: [104, 96], palatal: [146, 86], lateral: [160, 100], alveolar: [186, 100], sibilant: [190, 124], dental: [204, 114], labiodental: [208, 122], lips: [216, 116], round: [220, 116] };
  // شكل اللسان: طرف، تحكم1، تحكم2، جذر
  const TONGUE = {
    rest: 'M182,130 C168,110 120,104 96,120',
    alveolar: 'M188,100 C176,92 130,112 96,122',
    sibilant: 'M190,128 C176,104 128,108 96,122',
    dental: 'M210,116 C186,104 130,110 96,122',
    palatal: 'M182,128 C168,62 128,62 96,120',
    lateral: 'M182,126 C170,76 130,76 96,120',
    velar: 'M182,132 C150,130 118,58 92,112',
    uvular: 'M182,134 C150,132 104,66 88,112',
    pharynx: 'M182,132 C160,118 104,110 80,160',
    glottal: 'M182,130 C168,110 120,104 96,120',
    jawf: 'M182,134 C168,122 120,118 96,126',
    lips: 'M182,130 C168,110 120,104 96,120', labiodental: 'M182,130 C168,110 120,104 96,120', round: 'M182,130 C168,110 120,104 96,120'
  };
  function sideSVG(L) {
    const z = (LT[L] || LT['ا'])[0], heavy = HEAVY.includes(L);
    const nasal = L === 'م' || L === 'ن';
    let tg = TONGUE[z] || TONGUE.rest;
    if (heavy && z !== 'uvular') tg = tg.replace(/C(\d+),(\d+) (\d+),(\d+)/, (m, a, b, c, d) => `C${a},${b} ${c},${Math.min(+d, 88)}`); // التفخيم: آخر اللسان مرفوع
    const [px, py] = ZP[z];
    // الشفايف
    const closed = z === 'lips', round = z === 'round', bite = z === 'labiodental';
    const upLip = round ? 'M212,96 C226,98 228,108 222,112 C216,113 212,111 210,110' : 'M210,96 C220,98 222,106 218,111 C214,112 211,111 208,110';
    const loLip = closed ? 'M208,112 C216,112 222,116 220,124 C214,132 206,132 200,134' : round ? 'M210,122 C222,122 226,130 220,136 C212,140 204,140 198,142' : bite ? 'M200,118 C206,118 210,124 208,130 C204,136 200,138 196,140' : 'M206,126 C216,126 220,134 214,140 C208,144 202,144 196,146';
    return `<svg viewBox="0 0 250 250" class="side" role="img" aria-label="رسم جانبي يوضح مخرج الحرف">
      <defs><radialGradient id="glow"><stop offset="0" stop-color="#ff4d4d" stop-opacity=".95"/><stop offset="1" stop-color="#ff4d4d" stop-opacity="0"/></radialGradient></defs>
      <path class="skin" d="M150,10 C190,10 214,30 220,60 L236,84 C238,88 236,92 230,92 L222,94 C226,100 226,140 222,150 C220,170 214,196 200,206 L188,214 C170,222 150,226 140,240 L60,240 C62,210 56,180 50,150 C44,110 60,40 110,16 Z"/>
      <path class="cav" d="M196,98 C180,86 150,78 120,80 C100,82 88,92 84,104 C80,120 76,150 74,180 C72,200 74,220 76,240 L96,240 C94,210 92,180 96,150 C100,138 110,130 130,128 C160,128 180,132 198,140 Z"/>
      <path class="nose-air" d="M96,96 C100,70 130,52 170,52 C200,52 222,66 232,86"/>
      ${nasal ? '<path class="air" d="M100,100 C104,72 132,56 170,56 C198,56 220,68 236,80"/>' : ''}
      <path class="pal" d="M198,98 C182,86 150,80 122,82 C104,84 94,92 90,104"/>
      <path class="tongue" d="${tg} C92,150 100,180 104,200 L140,200 C150,170 170,150 182,140 Z"/>
      <rect class="tooth" x="196" y="96" width="8" height="15" rx="3"/>
      <rect class="tooth" x="194" y="${closed ? 114 : bite ? 114 : 122}" width="8" height="14" rx="3"/>
      <path class="lip" d="${upLip}"/><path class="lip" d="${loLip}"/>
      <circle cx="${px}" cy="${py}" r="20" fill="url(#glow)"><animate attributeName="r" values="14;22;14" dur="1.4s" repeatCount="indefinite"/></circle>
      <circle cx="${px}" cy="${py}" r="5" class="dot"/>
      <text x="${Math.min(px, 160)}" y="${py > 150 ? py + 28 : py - 18}" class="lbl" text-anchor="middle">${ZONE[z][0]}</text>
    </svg>`;
  }

  /* ---------- 3) الوش من قدام: شكل البق لكل حرف وحركة ---------- */
  const VIS = {
    rest: { open: .08, wide: 1, round: 0, bite: 0, tongue: 0, teeth: 0 },
    lips: { open: 0, wide: .95, round: .05, bite: 0, tongue: 0, teeth: 0 },
    labiodental: { open: .1, wide: 1, round: 0, bite: 1, tongue: 0, teeth: 1 },
    round: { open: .22, wide: .9, round: .95, bite: 0, tongue: 0, teeth: 0 },
    dental: { open: .3, wide: 1, round: 0, bite: 0, tongue: 2, teeth: 1 },
    alveolar: { open: .28, wide: 1, round: 0, bite: 0, tongue: 1, teeth: 1 },
    sibilant: { open: .12, wide: 1.12, round: 0, bite: 0, tongue: 0, teeth: 1 },
    palatal: { open: .22, wide: 1.05, round: .25, bite: 0, tongue: 0, teeth: 1 },
    lateral: { open: .3, wide: 1.05, round: .1, bite: 0, tongue: 1, teeth: 1 },
    velar: { open: .38, wide: 1, round: 0, bite: 0, tongue: 3, teeth: 1 },
    uvular: { open: .42, wide: .98, round: .1, bite: 0, tongue: 3, teeth: 1 },
    pharynx: { open: .48, wide: 1, round: 0, bite: 0, tongue: 3, teeth: 1 },
    glottal: { open: .45, wide: 1, round: 0, bite: 0, tongue: 0, teeth: 1 },
    jawf: { open: .6, wide: 1.05, round: 0, bite: 0, tongue: 0, teeth: 1 },
    a: { open: .68, wide: 1.06, round: 0, bite: 0, tongue: 0, teeth: 1 },
    i: { open: .26, wide: 1.22, round: 0, bite: 0, tongue: 0, teeth: 1 },
    u: { open: .26, wide: .86, round: .9, bite: 0, tongue: 0, teeth: 0 },
    aa: { open: .82, wide: 1.08, round: 0, bite: 0, tongue: 0, teeth: 1 },
    ii: { open: .22, wide: 1.3, round: 0, bite: 0, tongue: 0, teeth: 1 },
    uu: { open: .22, wide: .8, round: 1, bite: 0, tongue: 0, teeth: 0 }
  };
  const VOW = { a: 'افتح بقك', i: 'افرد شفايفك ونزّل فكك', u: 'ضمّ شفايفك', aa: 'افتح بقك وطوّل حركتين', ii: 'افرد شفايفك وطوّل حركتين', uu: 'ضمّ شفايفك وطوّل حركتين' };
  const VOWN = { a: 'فتحة', i: 'كسرة', u: 'ضمة', aa: 'مدّ بالألف', ii: 'مدّ بالياء', uu: 'مدّ بالواو' };

  function mouthSVG(id) {
    return `<svg viewBox="0 0 320 300" class="face" id="${id}" role="img" aria-label="وش بيوضح حركة البق">
      <defs>
        <radialGradient id="${id}sk" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#f1c9a0"/><stop offset="1" stop-color="#d9a273"/></radialGradient>
        <clipPath id="${id}cl"><path class="inner-c"/></clipPath>
      </defs>
      <path d="M20,0 L300,0 C318,80 310,170 280,226 C250,276 206,300 160,300 C114,300 70,276 40,226 C10,170 2,80 20,0 Z" fill="url(#${id}sk)"/>
      <path d="M140,10 C142,40 132,58 128,70 C124,82 136,90 150,88 C154,94 166,94 170,88 C184,90 196,82 192,70 C188,58 178,40 180,10" fill="none" stroke="#b97f55" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="141" cy="80" rx="7" ry="4" fill="#9b6340"/><ellipse cx="179" cy="80" rx="7" ry="4" fill="#9b6340"/>
      <path d="M150,96 C152,110 168,110 170,96" fill="none" stroke="#c58b62" stroke-width="2"/>
      <path class="nasal" d="M160,60 L160,30" stroke="#6ad0ff" stroke-width="4" stroke-dasharray="4 6" opacity="0"/>
      <path class="inner" fill="#4a0f1a"/>
      <g clip-path="url(#${id}cl)">
        <path class="tng-low" fill="#c9435c"/>
        <rect class="teethU" fill="#fbf8f0"/><rect class="teethL" fill="#f1ece0"/>
        <ellipse class="tng" fill="#e0607a"/>
      </g>
      <path class="lipU" fill="#b4545c"/><path class="lipL" fill="#c25e66"/>
      <rect class="biteT" fill="#fbf8f0" rx="3"/>
      <path class="tngOut" fill="#e0607a"/>
      <path d="M100,250 C130,268 190,268 220,250" fill="none" stroke="#c58b62" stroke-width="2" opacity=".6"/>
    </svg>`;
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  function drawMouth(svg, p) {
    if (!svg) return;
    const cx = 160, cy = 160;
    const W = 118 * p.wide * (1 - .4 * p.round), h = W / 2;
    const gap = p.open * 78;
    const uy = cy - gap * .32, ly = cy + gap * .68;
    const L = cx - h, R = cx + h;
    const pr = p.round * 8; // الشفايف قدام
    const innerUp = `C${cx + h * .5},${uy} ${cx - h * .5},${uy} ${L},${cy}`;
    const inner = `M${L},${cy} C${cx - h * .5},${uy} ${cx + h * .5},${uy} ${R},${cy} C${cx + h * .5},${ly} ${cx - h * .5},${ly} ${L},${cy} Z`;
    svg.querySelector('.inner').setAttribute('d', gap < 2 ? '' : inner);
    svg.querySelector('.inner-c').setAttribute('d', inner);
    const ut = 15 + pr, lt = 19 + pr;
    svg.querySelector('.lipU').setAttribute('d', `M${L - 3},${cy} Q${cx - h * .55},${uy - ut - 2} ${cx - 11},${uy - ut} Q${cx},${uy - ut + 7} ${cx + 11},${uy - ut} Q${cx + h * .55},${uy - ut - 2} ${R + 3},${cy} ${innerUp} Z`);
    const lyy = gap < 2 ? cy : ly;
    svg.querySelector('.lipL').setAttribute('d', `M${L - 3},${cy} C${cx - h * .5},${lyy} ${cx + h * .5},${lyy} ${R + 3},${cy} C${cx + h * .62},${lyy + lt + 4} ${cx - h * .62},${lyy + lt + 4} ${L - 3},${cy} Z`);
    const tw = W * .62;
    const show = p.teeth > .5 && gap > 5;
    const tu = svg.querySelector('.teethU'), tl = svg.querySelector('.teethL');
    tu.setAttribute('x', cx - tw / 2); tu.setAttribute('y', uy - 4); tu.setAttribute('width', tw); tu.setAttribute('height', show ? Math.min(13, gap * .4) + 4 : 0);
    tl.setAttribute('x', cx - tw * .45); tl.setAttribute('y', ly - Math.min(10, gap * .3) - 2); tl.setAttribute('width', tw * .9); tl.setAttribute('height', show && gap > 22 ? Math.min(10, gap * .3) + 4 : 0);
    // اللسان
    const tg = svg.querySelector('.tng'), low = svg.querySelector('.tng-low');
    low.setAttribute('d', `M${L + 8},${ly + 4} C${cx - h * .4},${ly - gap * .35} ${cx + h * .4},${ly - gap * .35} ${R - 8},${ly + 4} Z`);
    if (p.tongue === 1) { tg.setAttribute('cx', cx); tg.setAttribute('cy', uy + 9); tg.setAttribute('rx', W * .2); tg.setAttribute('ry', 8); }
    else if (p.tongue === 3) { tg.setAttribute('cx', cx); tg.setAttribute('cy', ly - gap * .2); tg.setAttribute('rx', W * .32); tg.setAttribute('ry', Math.max(4, gap * .22)); }
    else { tg.setAttribute('rx', 0); tg.setAttribute('ry', 0); }
    const out = svg.querySelector('.tngOut');
    out.setAttribute('d', p.tongue === 2 ? `M${cx - W * .2},${uy + 4} C${cx - W * .2},${cy + 14} ${cx + W * .2},${cy + 14} ${cx + W * .2},${uy + 4} Z` : '');
    const bt = svg.querySelector('.biteT');
    if (p.bite > .5) { bt.setAttribute('x', cx - tw / 2); bt.setAttribute('y', cy - 6); bt.setAttribute('width', tw); bt.setAttribute('height', 11); } else bt.setAttribute('height', 0);
    svg.querySelector('.nasal').setAttribute('opacity', p.nasal ? .9 : 0);
  }

  /* ---------- 4) تقطيع الكلمة لمقاطع (حرف + حركة) ---------- */
  const BASE = /[\u0621-\u064A\u0671]/;
  const isVowel = c => /[\u064E\u064F\u0650\u064B\u064C\u064D\u08F0\u08F1\u08F2\u0656\u0657\u065E]/.test(c);
  function segment(word) {
    word = word.replace(/[\u06D6-\u06DC\u06DE\u06E9\u0640]/g, '');
    const units = []; // {b: الحرف, m: العلامات}
    for (const ch of word) {
      if (BASE.test(ch)) units.push({ b: ch, m: '' });
      else if (units.length) units[units.length - 1].m += ch;
    }
    const VA = /[\u064E\u064B\u0657]/, VI = /[\u0650\u064D\u0656]/, VU = /[\u064F\u064C\u065E]/, TN = /[\u064B\u064C\u064D\u0656\u0657\u065E]/;
    const segs = [];
    for (let i = 0; i < units.length; i++) {
      const { b, m } = units[i];
      const prev = segs[segs.length - 1];
      const bare = !/[\u064B-\u0651\u0656\u0657\u065E\u06E1\u0670]/.test(m);
      const silent = /[\u0652\u06DF]/.test(m);
      // حروف المد اللي من غير حركة بتطوّل الحركة اللي قبلها
      if (prev && prev.v && !prev.tn && !silent) {
        if ((b === 'ا' || b === 'ى' || b === 'آ') && prev.v === 'a' && bare) { prev.v = 'aa'; prev.t += b + m; continue; }
        if (b === 'و' && prev.v === 'u' && bare) { prev.v = 'uu'; prev.t += b + m; continue; }
        if (b === 'ي' && prev.v === 'i' && bare) { prev.v = 'ii'; prev.t += b + m; continue; }
      }
      // حرف مش بيتنطق: همزة الوصل، والحرف اللي عليه علامة السكت، والحرف اللي من غير أي حركة (زي لام «ٱلرَّحۡمَٰن»)
      if (b === 'ٱ' || silent || (bare && b !== 'آ' && (i < units.length - 1 || 'اىوي'.includes(b)))) { if (prev) prev.t += b + m; else units[i + 1] && (units[i + 1].pre = (units[i].pre || '') + b + m); continue; }
      let v = '';
      if (VA.test(m)) v = 'a'; else if (VI.test(m)) v = 'i'; else if (VU.test(m)) v = 'u';
      if (/\u0670/.test(m)) v = 'aa'; // ألف صغيرة
      if (/\u06E5/.test(m) && v === 'u') v = 'uu';
      if (/\u06E6/.test(m) && v === 'i') v = 'ii';
      if (b === 'آ') v = 'aa';
      const L = 'أإآؤئ'.includes(b) ? 'ء' : b === 'ة' ? 'ت' : b === 'ى' ? 'ا' : b;
      segs.push({ l: L, t: (units[i].pre || '') + b + m, v, sh: /\u0651/.test(m), tn: TN.test(m) });
    }
    return segs;
  }
  // مقاطع للعرض: حركة + الساكن اللي بعدها
  function syllables(segs) {
    const out = []; let cur = null;
    segs.forEach((s, i) => {
      if (s.v && !(cur && !cur.hv)) { cur = { t: s.t, from: i, to: i, hv: true }; out.push(cur); }
      else if (!cur) { cur = { t: s.t, from: i, to: i, hv: !!s.v }; out.push(cur); }
      else { cur.t += s.t; cur.to = i; if (s.v) cur.hv = true; }
    });
    return out;
  }
  // خطة الحركة: إطار للحرف وإطار للحركة، بأوزان زمنية
  function plan(segs) {
    const kf = [];
    segs.forEach((s, i) => {
      const lt = LT[s.l] || LT['ا'];
      let z = lt[0];
      const cv = Object.assign({}, VIS[z] || VIS.rest);
      if (HEAVY.includes(s.l)) { cv.round = Math.min(1, cv.round + .22); cv.open = Math.max(cv.open, .3); }
      cv.nasal = s.l === 'م' || s.l === 'ن';
      kf.push({ p: cv, w: s.sh ? 1.9 : 1, seg: i, part: 'c' });
      if (s.v) {
        const vv = Object.assign({}, VIS[s.v]);
        if (HEAVY.includes(s.l) && s.v === 'a') vv.round = .2;
        kf.push({ p: vv, w: s.v.length === 2 ? 2.4 : 1.1, seg: i, part: 'v' });
        if (s.tn) kf.push({ p: Object.assign({}, VIS.alveolar, { nasal: true }), w: .8, seg: i, part: 'n' });
      }
    });
    const tot = kf.reduce((a, k) => a + k.w, 0) || 1; let acc = 0;
    kf.forEach(k => { k.a = acc / tot; acc += k.w; k.b = acc / tot; });
    return kf;
  }
  const segHint = s => {
    const lt = LT[s.l] || LT['ا'];
    let h = `<b>${s.t}</b> — ${lt[1]}`;
    if (s.sh) h += ' <em>(مشددة: اضغط عليها وخليها حرفين)</em>';
    if (s.v) h += ` ثم <b>${VOWN[s.v]}</b>: ${VOW[s.v]}.`; else h += ' <em>(ساكنة: من غير حركة)</em>';
    if (lt[2]) h += `<br><span class="warn">⚠️ ${lt[2]}</span>`;
    return h;
  };

  /* ---------- 5) المرآة: وش بيتحرك مع صوت الحصري ---------- */
  // tl: [{t0,t1 (ثواني الصوت), kf (من plan), segs, w (رقم الكلمة)}]
  let mirror = null;
  function startMirror(box, tl, au) {
    stopMirror();
    const svg = box.querySelector('svg.face');
    const cur = Object.assign({}, VIS.rest), cap = box.querySelector('.mcap'), hint = box.querySelector('.mhint');
    let lastKey = '';
    const loop = () => {
      if (!mirror || mirror.box !== box) return;
      const t = au.currentTime; let target = VIS.rest, key = '';
      if (!au.paused) {
        for (const W of tl) {
          if (t >= W.t0 && t < W.t1) {
            const x = (t - W.t0) / (W.t1 - W.t0);
            const k = W.kf.find(k => x >= k.a && x < k.b) || W.kf[W.kf.length - 1];
            if (k) { target = k.p; key = W.i + ':' + k.seg; }
            break;
          }
        }
      }
      for (const n of ['open', 'wide', 'round', 'bite', 'teeth']) cur[n] = lerp(cur[n], target[n], .28);
      cur.tongue = target.tongue; cur.nasal = target.nasal;
      drawMouth(svg, cur);
      if (key && key !== lastKey) {
        lastKey = key; const [wi, si] = key.split(':').map(Number); const W = tl.find(x => x.i === wi);
        box.querySelectorAll('.syl.on').forEach(e => e.classList.remove('on'));
        const el = [...box.querySelectorAll(`.syl[data-w="${wi}"]`)].find(e => si >= +e.dataset.s && si <= +e.dataset.e); if (el) el.classList.add('on');
        if (W && cap) { cap.textContent = W.segs[si].t; }
        if (W && hint) hint.innerHTML = segHint(W.segs[si]);
      }
      mirror.raf = requestAnimationFrame(loop);
    };
    mirror = { box, raf: requestAnimationFrame(loop) };
  }
  function stopMirror() { if (mirror) cancelAnimationFrame(mirror.raf); mirror = null; }

  // صف المقاطع تحت البق، مكتوبة بالطريقة اللي تتنطق بيها
  function sylRow(words) {
    return words.map((w, wi) => {
      const sy = syllables(w.segs);
      return `<span class="sylw">${sy.map(s => s.t && `<span class="syl" data-w="${w.i}" data-s="${s.from}" data-e="${s.to}">${s.t}</span>`).join('<i>·</i>')}</span>`;
    }).join('<span class="sylsep"></span>');
  }
  // ربط كل مقطع بالمقطع اللي بيبتدي بيه عشان التمييز
  function egSpell(word) {
    const sy = syllables(segment(word));
    return sy.map(s => s.t).join(' - ');
  }

  window.MOUTH = { LT, ZONE, HEAVY, sideSVG, mouthSVG, drawMouth, VIS, segment, syllables, plan, segHint, startMirror, stopMirror, sylRow, egSpell };
})();
