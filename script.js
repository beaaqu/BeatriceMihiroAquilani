/* ================================================================
   BEATRICE MIHIRO AQUILANI – PORTFOLIO SCRIPT
   ----------------------------------------------------------------
   1. Utilities                 5. Jelly background & cursor
   2. Page transition           6. Tarot cards
   3. Heading split & reveal    7. Stepper (shared by slides & books)
   4. Parallax & magnetic       8. Slide deck, flip books
   ================================================================ */

/* ---------------------------------------------------------------
   1. UTILITIES
   --------------------------------------------------------------- */
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer  = matchMedia('(pointer: fine)').matches;   // mouse, not touch

/* data-src="images/x_{n}.png" + data-total="7"  ->  [x_1.png ... x_7.png] */
const pageUrls = el =>
  Array.from({ length: +el.dataset.total }, (_, i) => el.dataset.src.replace('{n}', i + 1));

/* load one image to read its proportions: ok(ratio, img), or bad() if it is missing */
const probe = (url, ok, bad) => {
  const img = new Image();
  img.onload  = () => ok(`${img.naturalWidth}/${img.naturalHeight}`, img);
  img.onerror = bad;
  img.src = url;
};

/* if the images are not found, hide the viewer and point to the PDF button */
const showMissing = root => {
  $$('[data-stage], .bctl', root).forEach(el => (el.hidden = true));
  root.insertAdjacentHTML('afterbegin', '<p class="note k">Images not found – use the PDF button below.</p>');
};


/* ---------------------------------------------------------------
   2. PAGE TRANSITION (curtain wipes in on click, out on arrival)
   --------------------------------------------------------------- */
const curtain = $('.curtain');
curtain.classList.add('enter');

addEventListener('pageshow', e => {                // back button restores the page
  if (e.persisted) curtain.className = 'curtain enter';
});

document.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return;

  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return;   // same page: normal scroll

  e.preventDefault();
  curtain.className = 'curtain cover';
  setTimeout(() => (location.href = url.href), reduceMotion ? 0 : 650);
});


/* ---------------------------------------------------------------
   3. HEADING SPLIT & SCROLL REVEAL
   --------------------------------------------------------------- */
/* wrap each word of [data-split] headings so the words can slide up one by one */
$$('[data-split]').forEach(el => {
  el.innerHTML = el.textContent.trim().split(/\s+/)
    .map((word, i) => `<span class="w"><span style="--i:${i}">${word}</span></span>`)
    .join(' ');
});

/* add .in to .reveal elements when they enter the viewport */
const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add('in'); revealObserver.unobserve(entry.target); }
}), { threshold: .15 });

$$('.reveal').forEach((el, i) => {
  el.style.transitionDelay = (i % 2) * .12 + 's';
  revealObserver.observe(el);
});


/* ---------------------------------------------------------------
   4. IMAGE PARALLAX & MAGNETIC BUTTONS
   --------------------------------------------------------------- */
const parallaxImgs = $$('.card .im img, .about .im img');
if (!reduceMotion && parallaxImgs.length) {
  addEventListener('scroll', () => parallaxImgs.forEach(img => {
    const r = img.parentElement.getBoundingClientRect();
    const offset = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    img.style.translate = `0 ${offset * -30}px`;
  }), { passive: true });
}

if (finePointer && !reduceMotion) {
  $$('.btn').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
    });
    btn.addEventListener('pointerleave', () => (btn.style.transform = ''));
  });
}


/* ---------------------------------------------------------------
   5. JELLY BACKGROUND & CUSTOM CURSOR
   --------------------------------------------------------------- */
const jelly = $('#jelly');
const mouse = { x: innerWidth / 2, y: innerHeight / 2, moved: false };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true; });

/* each blob follows the pointer with its own delay (ease) and orbit */
const blobs = [220, 140, 190, 110, 160, 90, 130].map((size, i) => {
  const el = document.createElement('div');
  el.className = 'blob';
  el.style.setProperty('--s', size + 'px');
  jelly.appendChild(el);
  return { el, size, x: innerWidth / 2, y: innerHeight / 2, ease: .018 + i * .014, phase: i * 1.7 };
});

const dot = $('.dot');
let dotX = 0, dotY = 0, time = 0;

if (finePointer) {                                  // grow the dot over clickable things
  $$('a, .btn, button, .deck, .tc').forEach(el => {
    el.addEventListener('mouseenter', () => dot.classList.add('big'));
    el.addEventListener('mouseleave', () => dot.classList.remove('big'));
  });
}

(function animate() {
  time += .01;

  blobs.forEach(b => {
    // target: orbit around the pointer (or the screen centre until the mouse moves)
    const radius = 80 + b.size * .4;
    const tx = (mouse.moved ? mouse.x : innerWidth  / 2) + Math.cos(time * 2   + b.phase) * radius;
    const ty = (mouse.moved ? mouse.y : innerHeight / 2) + Math.sin(time * 2.4 + b.phase) * radius;

    b.x += (tx - b.x) * b.ease;
    b.y += (ty - b.y) * b.ease;

    const squash = 1 + Math.abs(tx - b.x) / 900;    // squash & stretch while moving
    b.el.style.transform = `translate(${b.x - b.size / 2}px, ${b.y - b.size / 2}px) scale(${squash}, ${2 - squash})`;
  });

  dotX += (mouse.x - dotX) * .35;
  dotY += (mouse.y - dotY) * .35;
  if (finePointer) dot.style.transform = `translate(${dotX}px, ${dotY}px)`;

  if (!reduceMotion) requestAnimationFrame(animate);
})();


/* ---------------------------------------------------------------
   6. TAROT CARDS (hover flips with CSS; tap flips on touch screens)
   --------------------------------------------------------------- */
const tarot = $('.tarot');
if (tarot) {
  $$('.tc', tarot).forEach(card => card.addEventListener('click', () => card.classList.toggle('on')));
  probe($('.tc img', tarot).src, ar => tarot.style.setProperty('--ar', ar), () => {});
}


/* ---------------------------------------------------------------
   7. STEPPER – shared controls for the slide deck and the flip books
      root  : element holding [data-stage], [data-prev], [data-next], [data-label]
      max   : highest state index
      apply : (state, instant) => update the visuals
      label : state => text for the counter
      isBack: (event, stageRect) => true if the click means "go back"
   --------------------------------------------------------------- */
const halfBack = (e, rect) => e.clientX < rect.left + rect.width / 2;

function stepper(root, { max, apply, label, isBack = halfBack }) {
  const stage = $('[data-stage]', root);
  const prev  = $('[data-prev]',  root);
  const next  = $('[data-next]',  root);
  const text  = $('[data-label]', root);
  let state = 0;

  const go = (to, instant) => {
    state = Math.min(max, Math.max(0, to));
    apply(state, instant);
    text.textContent = label(state);
    prev.disabled = state === 0;
    next.disabled = state === max;
  };

  prev.onclick = () => go(state - 1);
  next.onclick = () => go(state + 1);

  stage.addEventListener('click', e => go(state + (isBack(e, stage.getBoundingClientRect()) ? -1 : 1)));

  addEventListener('keydown', e => {                // arrow keys, only while the widget is on screen
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const r = root.getBoundingClientRect();
    if (r.top < innerHeight * .75 && r.bottom > innerHeight * .25) go(state + (e.key === 'ArrowRight' ? 1 : -1));
  });

  let startX = 0;                                   // swipe
  stage.addEventListener('touchstart', e => (startX = e.touches[0].clientX), { passive: true });
  stage.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) go(state + (dx < 0 ? 1 : -1));
  });

  go(0, true);
}

/* bring the page being turned to the top once the flip is half way (avoids overlap glitches) */
function layerLeaves(leaves, state, instant) {
  leaves.forEach((leaf, i) => {
    const turned = i < state;
    leaf.classList.toggle('flipped', turned);
    const z = turned ? i : leaves.length - i;
    clearTimeout(leaf._z);
    if (instant) leaf.style.zIndex = z;
    else leaf._z = setTimeout(() => (leaf.style.zIndex = z), 450);
  });
}


/* ---------------------------------------------------------------
   8a. SLIDE DECK – the next slide slides in from the right
       <div class="dw" data-src="images/x_{n}.png" data-total="15">
   --------------------------------------------------------------- */
$$('.dw').forEach(root => {
  const urls = pageUrls(root);
  const deck = $('.deck', root);

  deck.innerHTML = urls
    .map((u, i) => `<div class="sl" style="--i:${i}"><img src="${u}" alt="Slide ${i + 1}"></div>`)
    .join('');

  probe(urls[0], ar => (deck.style.aspectRatio = ar), () => showMissing(root));

  stepper(root, {
    max: urls.length - 1,
    label: k => `${k + 1} / ${urls.length}`,
    apply: k => deck.style.setProperty('--k', k),    // CSS moves every slide to (i - k) * 100%
  });
});


/* ---------------------------------------------------------------
   8b. FLIP BOOKS – archive catalog and Canepardo booklet
       Both use the same markup and animation: a one-page-wide .book made of
       .leaf elements (front + back). The book slides sideways as it opens.

       a) Archive catalog: the leaves are written in the HTML.
       b) Canepardo booklet: leaves are built from single page images
          <div class="bw" data-src="images/zanzara/{n}.jpg" data-total="14">
          It starts already open on pages 1-2, then 3-4, 5-6 ... (no single cover).
          Pages 1 and 14 sit on two extra leaves (an already-turned one for page 1,
          one that never turns for the last page) so every page is drawn exactly the
          same way and lines up perfectly.
   --------------------------------------------------------------- */
$$('.bw').forEach(root => {
  const book  = $('.book', root);
  const pages = root.dataset.src ? pageUrls(root) : null;
  const n     = pages ? pages.length : $$('.leaf', book).length;
  const spreads = Math.ceil(n / 2);                  // booklet only: 14 pages = 7 spreads

  if (pages) {
    const side = (url, alt, cls = '') => url
      ? `<img ${cls ? `class="${cls}" ` : ''}src="${url}" alt="${alt}">`
      : `<div class="blank ${cls}"></div>`;
    let html = `<div class="leaf">${side()}${side(pages[0], 'Page 1', 'b')}</div>`;           // page 1 (left, turned from the start)
    for (let r = 1; r < spreads; r++) {                                                       // front = page 2r, back = page 2r + 1
      html += `<div class="leaf">${side(pages[2 * r - 1], `Page ${2 * r}`)}${side(pages[2 * r], `Page ${2 * r + 1}`, 'b')}</div>`;
    }
    html += `<div class="leaf">${side(pages[2 * spreads - 1], `Page ${2 * spreads}`)}${side(null, '', 'b')}</div>`;  // last page (right, never turns)
    book.innerHTML = html;
  }

  const leaves = $$('.leaf', book);
  probe(pages ? pages[0] : $('img', book).src, ar => book.style.setProperty('--ar', ar), () => pages && showMissing(root));

  const mode = pages
    ? {                                              // booklet: always open, state k = spread k
        max: spreads - 1,
        label: k => { const a = 2 * k + 1, b = Math.min(2 * k + 2, n); return a === b ? `Page ${a}` : `Pages ${a}–${b}`; },
        apply: (k, instant) => {
          layerLeaves(leaves, k + 1, instant);       // +1: the first leaf (page 1) is already turned
          book.style.transform = 'translateX(50%)';
        },
      }
    : {                                              // catalog: cover -> spreads -> back cover
        max: n,
        label: k => (k === 0 ? 'Cover' : k === n ? 'Back cover' : `Pages ${2 * k}–${2 * k + 1}`),
        apply: (k, instant) => {
          layerLeaves(leaves, k, instant);
          // closed = cover centred, open = spread centred, finished = back cover centred
          book.style.transform = `translateX(${k === 0 ? 0 : k === n ? 100 : 50}%)`;
        },
      };

  stepper(root, { ...mode, isBack: (e, rect) => e.clientX < rect.left });   // left page = back, right page = forward
});
