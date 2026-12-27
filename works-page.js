const postersList = window.WORKS || [];
const catalogList = window.FULL_FILMOGRAPHY || [];

const grid = document.querySelector('#all-works-grid');
const catalogEl = document.querySelector('#catalog-list');
const countEl = document.querySelector('#works-count');
const emptyEl = document.querySelector('#empty-state');
const searchInput = document.querySelector('#work-search');
const sortSelect = document.querySelector('#work-sort');
const filterBtns = document.querySelectorAll('.filter');

let activeFilter = 'all';
let sortBy = 'views';
let query = '';

function sortItems(items) {
  const copy = [...items];
  if (sortBy === 'newest') {
    copy.sort((a, b) => (parseInt(b.year || '0', 10) - parseInt(a.year || '0', 10)) || (b.numericViews - a.numericViews));
  } else if (sortBy === 'az') {
    copy.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    copy.sort((a, b) => b.numericViews - a.numericViews);
  }
  return copy;
}

function renderAllWorks() {
  const normalized = query.trim().toLowerCase();

  // Featured poster cards
  const filteredPosters = postersList.filter(([, title, type, , meta]) => {
    const matchesFilter = activeFilter === 'all' || type === activeFilter;
    const matchesQuery =
      !normalized ||
      title.toLowerCase().includes(normalized) ||
      type.toLowerCase().includes(normalized) ||
      (meta || '').toLowerCase().includes(normalized);
    return matchesFilter && matchesQuery;
  });

  grid.innerHTML = '';
  filteredPosters.forEach(([image, title, type, video, meta], idx) => {
    const link = document.createElement('a');
    link.className = 'poster-card';
    link.href = 'https://www.youtube.com/watch?v=' + video;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', `Watch ${title} on YouTube`);
    link.innerHTML = `
      <div class="cover">
        <span class="cover-index">${String(idx + 1).padStart(2, '0')}</span>
        <span class="play-badge" aria-hidden="true"></span>
        <img src="assets/${image}.webp" alt="${title} poster" loading="lazy">
      </div>
      <div class="poster-meta">
        <span class="poster-title">${title}</span>
      </div>
      <span class="poster-type">${type}${meta ? ' · ' + meta : ''}</span>
    `;
    grid.append(link);
  });

  // Complete archive list
  const filteredCatalog = sortItems(catalogList.filter(item => {
    const matchesFilter = activeFilter === 'all' || item.type === activeFilter;
    const matchesQuery =
      !normalized ||
      item.title.toLowerCase().includes(normalized) ||
      item.type.toLowerCase().includes(normalized) ||
      (item.cast || '').toLowerCase().includes(normalized) ||
      (item.year || '').includes(normalized);
    return matchesFilter && matchesQuery;
  }));

  if (catalogEl) {
    catalogEl.innerHTML = '';
    filteredCatalog.forEach((item, idx) => {
      const row = item.video ? document.createElement('a') : document.createElement('div');
      row.className = 'catalog-row' + (item.video ? ' has-link' : '');
      if (item.video) {
        row.href = 'https://www.youtube.com/watch?v=' + item.video;
        row.target = '_blank';
        row.rel = 'noopener';
        row.setAttribute('aria-label', `Watch ${item.title} on YouTube`);
      }
      row.innerHTML = `
        <span class="cat-idx">${String(idx + 1).padStart(2, '0')}</span>
        <div class="cat-main">
          <strong>${item.title}</strong>
          <small>${item.cast || ''}</small>
        </div>
        <span class="cat-type">${item.type}</span>
        <span class="cat-year">${item.year || '—'}</span>
        <span class="cat-views">${item.views}${item.video ? ' ↗' : ''}</span>
      `;
      catalogEl.append(row);
    });
  }

  if (countEl) {
    countEl.textContent = `Showing ${filteredCatalog.length} of ${catalogList.length} productions`;
  }
  if (emptyEl) emptyEl.hidden = filteredCatalog.length > 0;
}

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    activeFilter = btn.dataset.filter;
    renderAllWorks();
  });
});

sortSelect?.addEventListener('change', () => {
  sortBy = sortSelect.value;
  renderAllWorks();
});

searchInput?.addEventListener('input', () => {
  query = searchInput.value;
  renderAllWorks();
});

renderAllWorks();

// Mobile menu
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu?.addEventListener('click', e => {
  e.stopPropagation();
  toggleMenu(!nav.classList.contains('open'));
});
document.addEventListener('click', e => {
  if (!nav.contains(e.target) && e.target !== menu) toggleMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') toggleMenu(false);
});

// Theme toggle synced with index.html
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
applyTheme(localStorage.getItem('mr-theme') || 'dark');
themeToggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
  localStorage.setItem('mr-theme', next);
});

// Back to top & year
document.querySelector('#works-top')?.addEventListener('click', e => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
