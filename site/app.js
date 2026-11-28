// Page templates. Each kit has its own colour (tile + ink) that follows it into tiles,
// headers and the 3D background. Pictures carry a view-transition-name so they glide
// between pages; build steps are one card at a time that you can drag or flick.
import { KITS, STATS, COPY, HERO, FEATURE, PLANS, CURRICULUM, CLUB, B, esc, shortTitle, store, details, setPages, route, bindHero, bindJumps, bindBuild, reduced, pad, applyLang } from './core.js';
import { t, isEs, applyDocument } from './i18n.js';
import { bindMotion, bindSpotlight } from './motion.js';

const kitsTitle = () => t('Choose your kind of engineering', 'Elige tu tipo de ingeniería');
const KC = {
  ece: { tile: '#E6ECFF', hex: 0xe6ecff, ink: '#3451C7' },
  meche: { tile: '#FFE8DA', hex: 0xffe8da, ink: '#B93D0B' },
  aero: { tile: '#DCF1EE', hex: 0xdcf1ee, ink: '#0B6E80' },
  bme: { tile: '#E3F1DF', hex: 0xe3f1df, ink: '#237A38' },
};
const theme = (kitId) => ({ bg: KC[kitId]?.hex ?? 0xf3f1ec, shadow: 0.14 });
const kvars = (id) => `--kc:${KC[id].tile};--ki:${KC[id].ink}`;
const pic = (name) => B.vt(name);
const sections = () => [['builds', t('Builds', 'Construcciones')], ['materials', t('Materials', 'Materiales')], ['concepts', t('Concepts', 'Conceptos')], ['bonus', t('Bonus builds', 'Construcciones extra')], ['plan', t('Lesson plan', 'Plan de clases')]];

// ---------- build page: one card per step ----------
const stepCard = (k, p) => `
  <div class="steps-col focus-col">
    <div class="pips" role="group" aria-label="${t('Steps', 'Pasos')}">${p.steps.map((s, j) => `<button data-step="${j + 1}" aria-label="${t('Step', 'Paso')} ${j + 1}">${j + 1}</button>`).join('')}</div>
    <div class="fcard-wrap"><article class="fcard" data-fcard aria-live="polite">
      <p class="fno">${t('Step', 'Paso')} ${B.count(p)}</p><p class="fstep" data-ftext>${esc(p.steps[0])}</p><p class="fdetail" data-fdetail>${esc(details(k, p)[0] ?? '')}</p>
    </article></div>
    <div class="stepnav"><span class="hint-s">${t('Drag the card, or use the buttons', 'Arrastra la tarjeta o usa los botones')}</span>${B.stepbtns()}</div>
    <details class="all"><summary>${t(`All ${p.steps.length} steps`, `Los ${p.steps.length} pasos`)}</summary>${B.steplist(p, k)}</details>
  </div>`;

// Drag the step card: it follows the pointer 1:1, resists past the first/last step
// (rubber-band), and a flick commits on velocity, not just distance.
function bindDrag(root, p, getCtl) {
  const card = root.querySelector('[data-fcard]');
  const rubber = (x, d, c = 0.55) => (x * d * c) / (d + c * Math.abs(x));
  let drag = null;
  card.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    card.setPointerCapture(e.pointerId);
    card.style.transition = 'none';
    drag = { x0: e.clientX, dx: 0, hist: [{ x: e.clientX, t: e.timeStamp }] };
  });
  card.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const ctl = getCtl();
    let dx = e.clientX - drag.x0;
    if ((dx > 0 && ctl.step === 1) || (dx < 0 && ctl.step === p.steps.length)) dx = rubber(dx, card.clientWidth);
    drag.dx = dx;
    drag.hist.push({ x: e.clientX, t: e.timeStamp }); if (drag.hist.length > 5) drag.hist.shift();
    card.style.transform = `translateX(${dx}px) rotate(${dx * 0.02}deg)`;
  });
  const end = () => {
    if (!drag) return;
    const { dx, hist } = drag; drag = null;
    const a = hist[0]; const b = hist[hist.length - 1];
    const v = (b.x - a.x) / Math.max(1, b.t - a.t);
    const w = card.clientWidth; const ctl = getCtl();
    card.style.transition = '';
    if ((dx < -w * 0.25 || v < -0.45) && ctl.step < p.steps.length) ctl.show(ctl.step + 1, 'swipe-next');
    else if ((dx > w * 0.25 || v > 0.45) && ctl.step > 1) ctl.show(ctl.step - 1, 'swipe-prev');
    else card.style.transform = ''; // settle back from where it was released
  };
  card.addEventListener('pointerup', end);
  card.addEventListener('pointercancel', end);
}

function cardPainter(root, k, p) {
  const card = root.querySelector('[data-fcard]');
  const text = root.querySelector('[data-ftext]');
  const det = root.querySelector('[data-fdetail]');
  let last = 1;
  return (s, how) => {
    text.textContent = p.steps[s - 1];
    det.textContent = details(k, p)[s - 1] ?? '';
    // Spatial consistency: the next step comes in from the right, the previous from the left.
    const dir = how === 'swipe-next' ? 1 : how === 'swipe-prev' ? -1 : how === 'click' ? Math.sign(s - last) : 0;
    last = s;
    card.style.transform = '';
    if (dir && !reduced()) {
      card.animate([{ transform: `translateX(${dir * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    }
  };
}

// Language switch, top right of the header. A real switch: EN on the left, ES on the right.
const langSwitch = () => `
      <button class="lang" role="switch" aria-checked="${isEs()}" data-lang aria-label="Español / Spanish" title="${t('Leer en español', 'Read in English')}">
        <span aria-hidden="true">EN</span><span class="lang-track" aria-hidden="true"></span><span aria-hidden="true">ES</span></button>`;

// The header is outside <main>, so its click is handled once on the document.
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b) return;
  applyLang(isEs() ? 'en' : 'es');
  route(true); // re-render the current page in place, keeping the scroll position and step
  document.querySelector('[data-lang]')?.focus();
});

const pages = {
  vt: 'morph',
  theme,
  top: (ctx) => `
    <header class="top"><div class="wrap top-in">
      <a class="brand" href="#/"><img src="logo.png" alt="" width="583" height="494"><span>${esc(CLUB)}</span></a>
      <nav aria-label="${t('Main', 'Principal')}">
        <a href="#/" ${ctx.nav === 'home' ? 'aria-current="page"' : ''}>${t('Home', 'Inicio')}</a>
        <a href="#/kits" ${ctx.nav === 'kits' ? 'aria-current="page"' : ''}>${t('Kits', 'Kits')}</a>
        <a href="#/about" ${ctx.nav === 'about' ? 'aria-current="page"' : ''}>${t('About', 'Nosotros')}</a>
      </nav>
      <a class="btn" href="https://whs-engineering-club.github.io/eng-club-website/" target="_blank" rel="noopener">${t('Visit the club website', 'Visita el sitio del club')}</a>
      ${langSwitch()}</div></header>`,
  bottom: () => `
    <footer class="foot"><div class="wrap foot-in">
      <p>${t('Made by the WHS Engineering Club for Title I classrooms.', 'Hecho por el Club de Ingeniería de WHS para salones Title I.')} <a href="https://whs-engineering-club.github.io/eng-club-website/" target="_blank" rel="noopener">${t('Engineering Club website', 'Sitio del Club de Ingeniería')}</a> · <a href="https://github.com/whs-engineering-club/kits-website" target="_blank" rel="noopener">GitHub</a></p>
    </div></footer>`,

  home: () => ({
    html: `
    <section class="stage-hero" data-hero-stage style="${kvars(HERO[0][0])}">
      <div data-hero-viewer></div>
      <div class="wrap hero-over">
        <h1 class="display">${t('Engineering for every kid, not just the ones with a lab.', 'Ingeniería para todos los niños, no solo para los que tienen un laboratorio.')}</h1>
        <p class="lead">${t('Four low-cost kits for Title I classrooms. A bag of parts for each student, a plan for every week, and a 3D model for every step of every build.', 'Cuatro kits de bajo costo para salones Title I. Una bolsa de materiales para cada estudiante, un plan para cada semana y un modelo 3D para cada paso de cada construcción.')}</p>
        <div class="hero-row">
          <a class="btn big" href="https://whs-engineering-club.github.io/eng-club-website/" target="_blank" rel="noopener">${t('Visit the club website', 'Visita el sitio del club')}</a>
          <div class="seg" data-hero-chips role="group" aria-label="${t('Featured build', 'Construcción destacada')}">${HERO.map(([k, p, l], i) => `<button aria-pressed="${i === 0}" data-k="${k}" data-p="${p}" style="${kvars(k)}">${l}</button>`).join('')}</div>
          <a class="open" data-hero-open href="#/kits/meche/bridge">${t('Open this build', 'Abrir esta construcción')} →</a>
        </div>
      </div>
    </section>

    <section class="wrap sec" id="mission">
      <p class="big-copy">${esc(COPY.mission)} <span>${esc(COPY.missionMore)}</span></p>
      <div class="numbers">
        <div><b data-countup="${STATS.kits}">${STATS.kits}</b>${t('kits', 'kits')}</div><div><b data-countup="${STATS.builds}">${STATS.builds}</b>${t('builds', 'construcciones')}</div>
        <div><b data-countup="${STATS.steps}">${STATS.steps}</b>${t('steps in 3D', 'pasos en 3D')}</div><div><b data-countup="${STATS.bonus}">${STATS.bonus}</b>${t('bonus lessons', 'lecciones extra')}</div>
      </div>
      <div class="two"><p>${esc(COPY.kitsPara)}</p><p>${esc(COPY.clubPara)}</p></div>
    </section>

    <section class="wrap sec" id="kits">
      <h2 class="h2">${esc(kitsTitle())}</h2>
      <div class="spot-pin"><div class="spot-view">
        <div class="spot-bar" aria-hidden="true"><span class="spot-eyebrow">${esc(kitsTitle())}</span>
          <span class="spot-count"><span class="spot-roll"><ul>${KITS.map((_, i) => `<li>${pad(i + 1)}</li>`).join('')}</ul></span><span>/ ${pad(KITS.length)}</span></span></div>
        <div class="spot-segs" aria-hidden="true">${KITS.map(() => '<i></i>').join('')}</div>
        <div class="kit-blocks">${KITS.map((k) => `
          <a class="kblock" href="#/kits/${k.id}" data-kit="${k.id}" style="${kvars(k.id)}">
            <div class="tile" ${pic(`pic-${k.id}`)}>${B.render(k.id, FEATURE[k.id])}<div class="spot-viz viewer" aria-hidden="true"></div></div>
            <div class="kb-txt"><h3>${esc(k.short)}</h3><p class="spot-sub">${esc(k.subject)}</p><p class="spot-desc">${esc(k.tagline)}</p>
              <ul class="spot-tags" aria-label="${t('Ideas covered', 'Ideas que cubre')}">${k.concepts.slice(0, 4).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
              <span>${k.projects.length} ${t('builds', 'construcciones')} · ${k.weeks.length} ${t('weeks', 'semanas')} →</span></div>
          </a>`).join('')}</div>
      </div></div>
    </section>

    <section class="wrap sec"><h2 class="h2">${t('How a unit runs', 'Cómo funciona una unidad')}</h2>
      <div class="how">${COPY.how.map(([t, d], i) => `<div style="${kvars(KITS[i].id)}"><span class="n">${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
    </section>
    <section class="wrap sec narrow"><h2 class="h2">${t('Questions', 'Preguntas')}</h2>${B.faq()}</section>`,
    after: (root) => {
      bindHero(root, theme);
      bindMotion(root);
      bindSpotlight(root, theme);
      const stage = root.querySelector('[data-hero-stage]');
      root.querySelector('[data-hero-chips]').addEventListener('click', (e) => {
        const c = e.target.closest('[data-k]');
        if (c) stage.setAttribute('style', kvars(c.dataset.k)); // stage colour eases to the new kit
      });
    },
  }),

  kits: () => ({
    title: t('Kits', 'Kits'),
    html: `<div class="wrap">${B.crumbs([[t('Home', 'Inicio'), '#/'], ['Kits']])}<h1 class="h1 page-title">${t('Choose a kit', 'Elige un kit')}</h1>
      <div class="kit-blocks">${KITS.map((k) => `
        <a class="kblock" href="#/kits/${k.id}" style="${kvars(k.id)}"><div class="tile" ${pic(`pic-${k.id}`)}>${B.render(k.id, FEATURE[k.id])}</div>
          <div class="kb-txt"><h3>${esc(k.short)}</h3><p>${esc(k.tagline)}</p><span>${k.projects.length} ${t('builds', 'construcciones')} · ${k.studentKit.length} ${t('parts', 'materiales')} · ${k.weeks.length} ${t('weeks', 'semanas')} →</span></div></a>`).join('')}</div></div>`,
  }),

  kit: (k) => ({
    title: t(`${k.short} kit`, k.name),
    html: `
    <div class="kit-band" style="${kvars(k.id)}"><div class="wrap band-in">
      <div>${B.crumbs([[t('Home', 'Inicio'), '#/'], ['Kits', '#/kits'], [k.short]])}<h1 class="h1">${esc(k.subject)}</h1><p class="lead">${esc(k.tagline)}</p>
        <p class="facts"><span>${k.projects.length} ${t('builds', 'construcciones')}</span><span>${k.weeks.length} ${t('weeks', 'semanas')}</span></p></div>
      <div class="tile band-tile" ${pic(`pic-${k.id}`)}>${B.render(k.id, FEATURE[k.id])}</div></div></div>
    <div class="wrap" style="${kvars(k.id)}">
      <nav class="subnav" aria-label="${t('On this page', 'En esta página')}">${sections().map(([id, l]) => `<a href="#/kits/${k.id}" data-scroll="${id}">${l}</a>`).join('')}</nav>
      <section class="sec anchor" id="builds"><h2 class="h2">${t('Builds', 'Construcciones')}</h2>
        <div class="grid-3">${k.projects.map((p, i) => `
          <a class="bcard" href="#/kits/${k.id}/${p.id}"><div class="tile" ${pic(`pic-${k.id}-${p.id}`)}>${B.render(k.id, p.id)}<span class="badge">${i + 1}</span></div>
            <h3>${esc(shortTitle(p.title))}</h3><p>${esc(p.level)} · ${esc(p.time)} · ${p.steps.length} ${t('steps', 'pasos')}</p></a>`).join('')}</div></section>
      <section class="sec anchor" id="materials"><h2 class="h2">${t("What's in the bag", 'Qué hay en la bolsa')}</h2>${B.materials(k)}</section>
      <section class="sec anchor" id="concepts"><h2 class="h2">${t('Concepts covered', 'Conceptos que cubre')}</h2>${B.concepts(k)}</section>
      <section class="sec anchor" id="bonus"><h2 class="h2">${t('Bonus builds', 'Construcciones extra')}</h2><p class="intro">${t('For classrooms with the shared toolbox.', 'Para salones con la caja de herramientas compartida.')}</p>${B.bonus(k)}</section>
      <section class="sec anchor narrow" id="plan"><h2 class="h2">${t('Lesson plan', 'Plan de clases')}</h2><p class="intro">${esc(PLANS.format)}</p>${B.plan(k)}
        ${CURRICULUM.kit === k.id ? `<a class="extra" href="#/curriculum"><b>${esc(CURRICULUM.title)}</b><span>${esc(CURRICULUM.summary)}</span></a>` : ''}</section>
    </div>`,
    after: bindJumps,
  }),

  build: (k, p, ctx, step) => {
    const on = store.get('kits-3d', true);
    const i = k.projects.indexOf(p);
    const stage = B.stage(p).replace('class="stage3d"', `class="stage3d" ${pic(`pic-${k.id}-${p.id}`)}`);
    return {
      title: p.title,
      html: `
      <div class="wrap" style="${kvars(k.id)}">
        ${B.crumbs([[t('Home', 'Inicio'), '#/'], ['Kits', '#/kits'], [k.short, `#/kits/${k.id}`], [`${t('Build', 'Construcción')} ${i + 1}`]])}
        <div class="build-head"><div><h1 class="h1">${esc(p.title)}</h1><p class="lead">${esc(p.summary)}</p></div>${B.toggle3d(on)}</div>
        <div class="bench${on ? '' : ' no3d'}" data-bench>${stage}${stepCard(k, p)}</div>
        ${B.after(p)}
        ${B.pager(k, p)}
      </div>`,
      after: (root) => {
        let ctl = null;
        ctl = bindBuild(root, k, p, step, theme, { paint: cardPainter(root, k, p) });
        bindDrag(root, p, () => ctl);
      },
    };
  },

  // The three-class Intro to Arduino mini-unit (ECE kit).
  curriculum: () => {
    const k = KITS.find((x) => x.id === CURRICULUM.kit);
    return {
      title: CURRICULUM.title,
      html: `
      <div class="kit-band" style="${kvars(k.id)}"><div class="wrap band-in solo">
        <div>${B.crumbs([[t('Home', 'Inicio'), '#/'], ['Kits', '#/kits'], [k.short, `#/kits/${k.id}`], [t('Intro to Arduino', 'Introducción a Arduino')]])}<h1 class="h1">${esc(CURRICULUM.title)}</h1><p class="lead">${esc(CURRICULUM.summary)}</p></div></div></div>
      <div class="wrap narrow lessons" style="${kvars(k.id)}">
        ${CURRICULUM.lessons.map((l, i) => `
        <details class="lesson"${i === 0 ? ' open' : ''}><summary><span class="ln">${t('Class', 'Clase')} ${l.n}</span><span class="lt">${esc(l.title)}${l.length ? `<small>${esc(l.length)}${l.topic ? ` · ${esc(l.topic)}` : ''}</small>` : ''}</span></summary>
          <div class="lesson-body">
            <h3>${t('Goal', 'Meta')}</h3><p>${esc(l.goal)}</p>
            <h3>${t('Big idea', 'Idea principal')}</h3><p>${esc(l.bigIdea)}</p>
            ${l.materials ? `<h3>${t('Materials', 'Materiales')}</h3><p>${esc(l.materials.join(', '))}</p>` : ''}
            ${l.objectives ? `<h3>${t('Learning objectives', 'Objetivos de aprendizaje')}</h3><ul>${l.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
            <h3>${t('Vocabulary', 'Vocabulario')}</h3><dl>${l.vocabulary.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl>
            ${l.sections.map((s) => `<h3>${esc(s.heading)}</h3>${s.body.map((b) => `<p>${esc(b)}</p>`).join('')}`).join('')}
          </div></details>`).join('')}
        <p class="see">${t('See these circuits in 3D:', 'Mira estos circuitos en 3D:')} <a class="textlink" href="#/kits/ece/led-circuit">${t('LED circuit', 'Circuito LED')} →</a> <a class="textlink" href="#/kits/ece/mcu-led">${t('LED controlled by code', 'LED controlado por código')} →</a></p>
      </div>`,
    };
  },

  notFound: () => `<div class="wrap">${B.crumbs([[t('Home', 'Inicio'), '#/']])}<h1 class="h1 page-title">${t('Page not found', 'Página no encontrada')}</h1><a class="btn" href="#/">${t('Go home', 'Ir al inicio')}</a></div>`,
};

setPages(pages);
window.addEventListener('hashchange', () => { route(); document.getElementById('main').focus({ preventScroll: true }); });
applyDocument();
route();
