const works = window.WORKS || [];

const posters = document.querySelector('#posters');
const progressFill = document.querySelector('#carousel-progress');
const seeAllBtn = document.querySelector('#see-all');
const seeAllLabel = seeAllBtn?.querySelector('.see-all-label');

let currentList = [];
let track = null;
let isLooping = false;
let autoScrollTimer;
let carouselInteracting = false;
let isDown = false;
let startX = 0;
let startScrollLeft = 0;
let dragged = false;
let activeFilter = 'all';

const mobileQuery = window.matchMedia('(max-width: 760px)');

function isMobileCenterMode() {
  return mobileQuery.matches && isLooping;
}

function getCenteredScrollLeft(card) {
  if (!card) return 0;
  return card.offsetLeft - (posters.clientWidth - card.offsetWidth) / 2;
}

function getClosestCardIndex() {
  if (!track || !track.children.length) return 0;
  const viewCenter = posters.scrollLeft + posters.clientWidth / 2;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < track.children.length; i++) {
    const card = track.children[i];
    const center = card.offsetLeft + card.offsetWidth / 2;
    const dist = Math.abs(center - viewCenter);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function updateActiveCard() {
  if (!track) return;
  const cards = track.children;
  if (!isMobileCenterMode()) {
    for (let i = 0; i < cards.length; i++) {
      cards[i].classList.remove('is-active');
    }
    return;
  }
  const activeIdx = getClosestCardIndex();
  for (let i = 0; i < cards.length; i++) {
    cards[i].classList.toggle('is-active', i === activeIdx);
  }
}

function getVisibleCount() {
  if (mobileQuery.matches) return 1;
  const val = parseFloat(getComputedStyle(posters).getPropertyValue('--visible'));
  return Number.isFinite(val) && val > 0 ? val : 4;
}

function getStep() {
  if (!track || track.children.length < 2) return 0;
  return track.children[1].offsetLeft - track.children[0].offsetLeft;
}

function getSetWidth() {
  const n = currentList.length;
  if (!isLooping || !track || track.children.length <= n) return 0;
  return track.children[n].offsetLeft - track.children[0].offsetLeft;
}

function createCard([image, title, type, video], idx, isClone = false) {
  const link = document.createElement('a');
  link.className = 'poster-card';
  link.href = 'https://www.youtube.com/watch?v=' + video;
  link.target = '_blank';
  link.rel = 'noopener';
  link.draggable = false;
  if (isClone) {
    link.setAttribute('aria-hidden', 'true');
    link.setAttribute('tabindex', '-1');
  } else {
    link.setAttribute('aria-label', `Watch ${title} on YouTube`);
  }
  link.innerHTML = `
    <div class="cover">
      <span class="cover-index">${String(idx + 1).padStart(2, '0')}</span>
      <span class="play-badge" aria-hidden="true"></span>
      <img src="assets/${image}.webp" alt="${isClone ? '' : title + ' poster'}" draggable="false" decoding="async">
    </div>
    <div class="poster-meta">
      <span class="poster-title">${title}</span>
    </div>
    <span class="poster-type">${type}</span>
  `;
  return link;
}

function normalizeLoopPosition() {
  if (!isLooping) return;
  const setWidth = getSetWidth();
  if (setWidth <= 0) return;
  const n = currentList.length;
  if (isMobileCenterMode()) {
    const idx = getClosestCardIndex();
    if (idx >= n * 2) {
      posters.scrollLeft -= setWidth;
    } else if (idx < n) {
      posters.scrollLeft += setWidth;
    }
  } else {
    if (posters.scrollLeft >= setWidth * 2) {
      posters.scrollLeft -= setWidth;
    } else if (posters.scrollLeft <= setWidth * 0.1) {
      posters.scrollLeft += setWidth;
    }
  }
}

function updateProgress() {
  if (!progressFill) return;
  const total = currentList.length;
  if (!isLooping || total <= 1) {
    progressFill.style.width = '100%';
    progressFill.style.transform = 'translateX(0)';
    return;
  }
  if (isMobileCenterMode()) {
    const realIdx = ((getClosestCardIndex() % total) + total) % total;
    const widthPct = Math.max(12, 100 / total);
    const ratio = realIdx / (total - 1);
    const maxTranslate = ((100 - widthPct) / widthPct) * 100;
    progressFill.style.width = widthPct + '%';
    progressFill.style.transform = `translateX(${ratio * maxTranslate}%)`;
    return;
  }
  const setWidth = getSetWidth();
  if (setWidth <= 0) return;
  const offset = ((posters.scrollLeft - setWidth) % setWidth + setWidth) % setWidth;
  const ratio = offset / setWidth;
  const widthPct = Math.max(12, 100 / total);
  const maxTranslate = ((100 - widthPct) / widthPct) * 100;
  progressFill.style.width = widthPct + '%';
  progressFill.style.transform = `translateX(${ratio * maxTranslate}%)`;
}

function updateSeeAllUI() {
  if (!seeAllLabel) return;
  const totalCount = (window.FULL_FILMOGRAPHY || works).length;
  seeAllLabel.textContent = `See all works (${totalCount})`;
}

function renderWorks(filter = 'all') {
  currentList = filter === 'all' ? works : works.filter(([, , type]) => type === filter);
  isLooping = currentList.length > Math.floor(getVisibleCount());
  posters.classList.toggle('static', !isLooping);
  posters.innerHTML = '';

  track = document.createElement('div');
  track.className = 'posters-track';

  if (isLooping) {
    // 3 identical sets give silky native infinite scrolling in both directions
    for (let copy = 0; copy < 3; copy++) {
      const isClone = copy !== 1;
      currentList.forEach((item, idx) => {
        track.append(createCard(item, idx, isClone));
      });
    }
  } else {
    currentList.forEach((item, idx) => {
      track.append(createCard(item, idx, false));
    });
  }

  posters.append(track);
  updateSeeAllUI();

  if (isLooping) {
    requestAnimationFrame(() => {
      if (isMobileCenterMode()) {
        const firstRealCard = track.children[currentList.length];
        posters.scrollLeft = getCenteredScrollLeft(firstRealCard);
      } else {
        posters.scrollLeft = getSetWidth();
      }
      updateActiveCard();
      updateProgress();
    });
  } else {
    posters.scrollLeft = 0;
    updateActiveCard();
    updateProgress();
  }
}

function slide(direction) {
  if (!isLooping || !track) return;
  normalizeLoopPosition();
  if (isMobileCenterMode()) {
    const idx = getClosestCardIndex();
    const targetCard = track.children[idx + direction];
    if (targetCard) {
      posters.scrollTo({ left: getCenteredScrollLeft(targetCard), behavior: 'smooth' });
    }
    return;
  }
  const step = getStep();
  if (step <= 0) return;
  posters.scrollBy({ left: direction * step, behavior: 'smooth' });
}

function canAutoScroll() {
  return (
    isLooping &&
    !carouselInteracting &&
    !isDown &&
    !document.hidden &&
    !document.body.classList.contains('paused')
  );
}

function stopAutoScroll() {
  clearInterval(autoScrollTimer);
  autoScrollTimer = undefined;
}

function startAutoScroll() {
  stopAutoScroll();
  if (!canAutoScroll()) return;
  autoScrollTimer = setInterval(() => {
    if (!canAutoScroll()) {
      stopAutoScroll();
      return;
    }
    slide(1);
  }, 2600);
}

function restartAutoScroll() {
  stopAutoScroll();
  if (canAutoScroll()) startAutoScroll();
}

renderWorks(activeFilter);

// Native scroll handler: seamless infinite wrap + live active center highlight + progress bar
let scrollIdleTimer;
posters.addEventListener('scroll', () => {
  updateActiveCard();
  updateProgress();
  clearTimeout(scrollIdleTimer);
  scrollIdleTimer = setTimeout(() => {
    normalizeLoopPosition();
    updateActiveCard();
    updateProgress();
  }, 120);
}, { passive: true });

// Prevent browser native image/link ghost dragging
posters.addEventListener('dragstart', e => e.preventDefault());

// Smooth mouse drag scrolling (desktop)
posters.addEventListener('mousedown', e => {
  if (!isLooping || e.button !== 0) return;
  isDown = true;
  dragged = false;
  carouselInteracting = true;
  stopAutoScroll();
  startX = e.clientX;
  startScrollLeft = posters.scrollLeft;
  posters.classList.add('dragging');
});
window.addEventListener('mousemove', e => {
  if (!isDown) return;
  const walk = e.clientX - startX;
  if (Math.abs(walk) > 5) dragged = true;
  if (dragged) {
    e.preventDefault();
    posters.scrollLeft = startScrollLeft - walk * 1.15;
  }
});
window.addEventListener('mouseup', () => {
  if (!isDown) return;
  isDown = false;
  carouselInteracting = false;
  posters.classList.remove('dragging');
  normalizeLoopPosition();
  updateProgress();
  restartAutoScroll();
});
posters.addEventListener('click', e => {
  if (dragged) {
    e.preventDefault();
    e.stopPropagation();
    dragged = false;
  }
}, true);

// Mouse wheel horizontal scroll support (Shift + wheel scrolls cleanly)
posters.addEventListener('wheel', e => {
  if (!isLooping) return;
  if (e.shiftKey && Math.abs(e.deltaY) > 0 && Math.abs(e.deltaX) === 0) {
    e.preventDefault();
    posters.scrollLeft += e.deltaY;
    restartAutoScroll();
  }
}, { passive: false });

// Filter tabs
const filterBtns = document.querySelectorAll('.filter');
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    activeFilter = btn.dataset.filter;
    renderWorks(activeFilter);
    restartAutoScroll();
  });
});

// Carousel arrows
document.querySelector('#prev').onclick = () => {
  slide(-1);
  restartAutoScroll();
};
document.querySelector('#next').onclick = () => {
  slide(1);
  restartAutoScroll();
};

// Pause cleanly while hovering, focusing, touching, or tab hidden
posters.addEventListener('mouseenter', () => {
  carouselInteracting = true;
  stopAutoScroll();
});
posters.addEventListener('mouseleave', () => {
  if (isDown) return;
  carouselInteracting = false;
  startAutoScroll();
});
posters.addEventListener('focusin', () => {
  carouselInteracting = true;
  stopAutoScroll();
});
posters.addEventListener('focusout', () => {
  carouselInteracting = false;
  startAutoScroll();
});
posters.addEventListener('touchstart', () => {
  carouselInteracting = true;
  stopAutoScroll();
}, { passive: true });
posters.addEventListener('touchend', () => {
  carouselInteracting = false;
  restartAutoScroll();
}, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAutoScroll();
  else startAutoScroll();
});

// Re-evaluate loop cleanly on resize
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const shouldLoopNow = currentList.length > Math.floor(getVisibleCount());
    if (shouldLoopNow !== isLooping) {
      renderWorks(activeFilter);
    } else if (isLooping) {
      if (isMobileCenterMode()) {
        const activeCard = track?.children[getClosestCardIndex()];
        if (activeCard) posters.scrollLeft = getCenteredScrollLeft(activeCard);
      }
      normalizeLoopPosition();
      updateActiveCard();
      updateProgress();
    }
    restartAutoScroll();
  }, 150);
});

// Sticky header glass transition & top scroll progress bar
const header = document.querySelector('#header');
const scrollBar = document.querySelector('#scroll-progress');
function onScrollHeader() {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 24);
  if (scrollBar) {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0;
    scrollBar.style.width = pct + '%';
  }
}
window.addEventListener('scroll', onScrollHeader, { passive: true });
onScrollHeader();

// Mobile menu
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = e => {
  e.stopPropagation();
  toggleMenu(!nav.classList.contains('open'));
};
document.addEventListener('click', e => {
  if (!nav.contains(e.target) && e.target !== menu) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') toggleMenu(false);
});
nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => toggleMenu(false));
});

// Scroll-spy active nav highlight
const navLinks = [...nav.querySelectorAll('a')];
const sectionMap = navLinks
  .map(link => {
    const target = link.hash === '#home'
      ? document.querySelector('.hero')
      : document.querySelector(link.hash);
    return target ? { hash: link.hash, el: target } : null;
  })
  .filter(Boolean);

const spy = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const match = sectionMap.find(item => item.el === entry.target);
    if (!match) continue;
    navLinks.forEach(link => link.classList.toggle('current', link.hash === match.hash));
  }
}, { rootMargin: '-35% 0px -50% 0px' });
sectionMap.forEach(item => spy.observe(item.el));

// Camera viewfinder timecode & motion toggle
const motion = document.querySelector('#motion');
const timecode = document.querySelector('#timecode');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let elapsed = 0;
let started;
let timer;

function renderTimecode() {
  const seconds = (elapsed + performance.now() - started) / 1000;
  const parts = [seconds / 3600, seconds / 60 % 60, seconds % 60, seconds % 1 * 24];
  timecode.textContent = parts.map(value => String(Math.floor(value)).padStart(2, '0')).join(':');
}

function setPaused(paused) {
  clearInterval(timer);
  if (started !== undefined) elapsed += performance.now() - started;
  started = undefined;
  document.body.classList.toggle('paused', paused);
  motion.title = paused ? 'Play animation' : 'Pause animation';
  motion.setAttribute('aria-label', motion.title);
  if (!paused) {
    started = performance.now();
    timer = setInterval(renderTimecode, 1000 / 24);
    startAutoScroll();
  } else {
    stopAutoScroll();
  }
}

setPaused(preference.matches);
motion.onclick = () => setPaused(!document.body.classList.contains('paused'));
preference.onchange = event => setPaused(event.matches);

// Copy email button
const copyBtn = document.querySelector('#copy-email');
if (copyBtn) {
  const label = copyBtn.querySelector('span');
  const defaultLabel = label.textContent;
  let copyTimer;
  copyBtn.addEventListener('click', async () => {
    const email = 'maidulrakib1@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const input = document.createElement('input');
      input.value = email;
      document.body.append(input);
      input.select();
      document.execCommand('copy');
      input.remove();
    }
    clearTimeout(copyTimer);
    copyBtn.classList.add('copied');
    label.textContent = 'Copied!';
    copyTimer = setTimeout(() => {
      copyBtn.classList.remove('copied');
      label.textContent = defaultLabel;
    }, 2000);
  });
}

// Theme toggle (dark / light mode)
const themeToggle = document.querySelector('#theme-toggle');
const root = document.documentElement;
function applyTheme(theme) {
  if (theme === 'light') {
    root.setAttribute('data-theme', 'light');
    themeToggle?.setAttribute('aria-label', 'Switch to dark mode');
  } else {
    root.removeAttribute('data-theme');
    themeToggle?.setAttribute('aria-label', 'Switch to light mode');
  }
}
const savedTheme = localStorage.getItem('mr-theme') || 'dark';
applyTheme(savedTheme);
themeToggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
  localStorage.setItem('mr-theme', next);
});

// Awards photo lightbox with prev / next navigation
const lightbox = document.querySelector('#lightbox');
const lightboxImg = document.querySelector('#lightbox-img');
const lightboxTitle = document.querySelector('#lightbox-title');
const lightboxSub = document.querySelector('#lightbox-sub');
const lightboxClose = document.querySelector('#lightbox-close');
const lightboxPrev = document.querySelector('#lightbox-prev');
const lightboxNext = document.querySelector('#lightbox-next');
const awardCards = [...document.querySelectorAll('.award-card[data-img]')];
let lightboxIdx = 0;

function showLightboxSlide(index) {
  if (!awardCards.length || !lightboxImg) return;
  lightboxIdx = ((index % awardCards.length) + awardCards.length) % awardCards.length;
  const card = awardCards[lightboxIdx];
  lightboxImg.src = card.dataset.img || '';
  lightboxImg.alt = card.dataset.title || '';
  if (lightboxTitle) lightboxTitle.textContent = card.dataset.title || '';
  if (lightboxSub) lightboxSub.textContent = card.dataset.sub || '';
}

function openLightbox(index) {
  if (!lightbox) return;
  showLightboxSlide(index);
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  lightboxClose?.focus();
}

function closeLightbox() {
  if (!lightbox || !lightbox.classList.contains('open')) return;
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

awardCards.forEach((card, idx) => {
  card.addEventListener('click', () => openLightbox(idx));
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox(idx);
    }
  });
});
lightboxPrev?.addEventListener('click', e => {
  e.stopPropagation();
  showLightboxSlide(lightboxIdx - 1);
});
lightboxNext?.addEventListener('click', e => {
  e.stopPropagation();
  showLightboxSlide(lightboxIdx + 1);
});
lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', e => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener('keydown', e => {
  if (!lightbox?.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  else if (e.key === 'ArrowLeft') showLightboxSlide(lightboxIdx - 1);
  else if (e.key === 'ArrowRight') showLightboxSlide(lightboxIdx + 1);
});

// Current year
const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Scroll reveal
const reveal = new IntersectionObserver(entries => {
  let delay = 0;
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    if (!document.body.classList.contains('paused')) {
      entry.target.style.setProperty('--delay', delay + 'ms');
      entry.target.classList.add('reveal');
      delay += 60;
    }
    reveal.unobserve(entry.target);
  }
}, { threshold: 0.08 });

document.querySelectorAll('.stat, .heading, #posters, #about > *, .award-card, footer .wrap')
  .forEach(element => reveal.observe(element));
