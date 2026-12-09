document.addEventListener('DOMContentLoaded', function () {
  var header = document.querySelector('.site-header');
  var navToggle = document.getElementById('navToggle');
  var mobileNav = document.getElementById('mobileNav');

  if (navToggle && header && mobileNav) {
    function updateMenu(isOpen) {
      header.classList.toggle('nav-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    }

    navToggle.addEventListener('click', function () {
      updateMenu(!header.classList.contains('nav-open'));
    });

    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        updateMenu(false);
      });
    });
  }

  document.querySelectorAll('.project-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.project-card');
      var isOpen = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.textContent = isOpen ? 'Свернуть ↑' : 'Подробнее о проекте →';
    });
  });

  var path = location.pathname.split('/').pop() || 'index.html';
  initSectionNavigation(path);

  if (new URL(document.baseURI).searchParams.get('section') === 'projects') {
    var projectStories = document.getElementById('projects');
    if (projectStories) {
      var scrollToStories = function () {
        document.fonts.ready.then(function () {
          projectStories.scrollIntoView({ behavior: 'instant' });
        });
      };

      // An HTML preview can apply the stylesheet after this script runs.
      if (getComputedStyle(projectStories).scrollMarginTop === '0px' && 'ResizeObserver' in window) {
        var storiesLayout = new ResizeObserver(function () {
          if (getComputedStyle(projectStories).scrollMarginTop === '0px') return;
          storiesLayout.disconnect();
          scrollToStories();
        });
        storiesLayout.observe(document.body);
      } else {
        scrollToStories();
      }
    }
  }

  // FAQ accordion
  document.querySelectorAll('.accordion-item').forEach(function (item) {
    var q = item.querySelector('.accordion-q');
    if (!q) return;
    q.addEventListener('click', function () {
      var isOpen = item.classList.contains('is-open');
      item.closest('.accordion').querySelectorAll('.accordion-item').forEach(function (i) {
        i.classList.remove('is-open');
        var btn = i.querySelector('.accordion-q');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('is-open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Gallery filters (AND across groups)
  var filterGroups = document.querySelectorAll('[data-filter-group]');
  var baCards = document.querySelectorAll('.ba-card');
  if (filterGroups.length && baCards.length) {
    var active = {};
    var empty = document.getElementById('galleryEmpty');
    filterGroups.forEach(function (group) {
      active[group.dataset.filterGroup] = 'all';
    });

    function applyFilters() {
      var hasMatches = false;
      baCards.forEach(function (card) {
        var tags = (card.dataset.tags || '').split(' ');
        var visible = Object.keys(active).every(function (group) {
          return active[group] === 'all' || tags.indexOf(active[group]) !== -1;
        });
        card.hidden = !visible;
        hasMatches = hasMatches || visible;
      });
      if (empty) empty.hidden = hasMatches;
    }

    filterGroups.forEach(function (group) {
      group.querySelectorAll('.filter-btn').forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.classList.contains('is-active')));
        btn.addEventListener('click', function () {
          group.querySelectorAll('.filter-btn').forEach(function (button) {
            button.classList.toggle('is-active', button === btn);
            button.setAttribute('aria-pressed', String(button === btn));
          });
          active[group.dataset.filterGroup] = btn.dataset.filterValue;
          applyFilters();
        });
      });
    });
  }

  // Reveal on scroll
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  var estimate = document.getElementById('estimateForm');
  if (estimate) initEstimate(estimate);
  initMediaViewer();
});

function initSectionNavigation(path) {
  const primaryLinks = document.querySelectorAll('.nav a, .mobile-nav a');
  const sectionLinks = document.querySelectorAll('.portfolio-nav a[href^="#"], .services-subnav a[href^="#"]');
  const homeSections = { '#services': 'services.html', '#about': 'about.html', '#portfolio': 'gallery.html' };
  const fullDesignSections = new Set(['#estimate', '#implementation', '#design-examples']);
  const isPortfolioProject = path.startsWith('project-') || path === 'before-after.html';

  function updateActiveLinks() {
    const hash = location.hash;
    const primary = path === 'index.html' ? homeSections[hash] : (isPortfolioProject ? 'gallery.html' : path);
    const section = path === 'services.html' && fullDesignSections.has(hash)
      ? '#full'
      : hash || (path === 'gallery.html'
        ? (new URLSearchParams(location.search).get('section') === 'projects' ? '#projects' : '#featured')
        : '');

    primaryLinks.forEach((link) => {
      if (link.getAttribute('href') === primary) {
        link.setAttribute('aria-current', primary === path ? 'page' : 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    sectionLinks.forEach((link) => {
      if (link.getAttribute('href') === section) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  updateActiveLinks();
  window.addEventListener('hashchange', updateActiveLinks);
}

function initEstimate(form) {
  const area = form.elements.area;
  const format = form.elements.format;
  const result = document.getElementById('estimateResult');
  const hint = document.getElementById('estimateHint');
  const scope = document.getElementById('estimateScope');
  const stages = document.getElementById('estimateStages');
  const stageOptions = Array.from(stages.querySelectorAll('input'));
  const rate = Number(form.dataset.rate);
  const money = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const fullScope = Array.from(scope.children, (item) => item.textContent);

  function updatePrice() {
    const value = area.value.trim().replace(',', '.');
    const size = Number(value);
    const validArea = /^\d+(\.\d{1,2})?$/.test(value) && size > 0;
    const isPartial = format.value === 'partial';
    const selected = stageOptions.filter((option) => option.checked);
    const selectedRate = selected.reduce((sum, option) => sum + Number(option.dataset.rate), 0);

    if (isPartial && !selected.length) {
      result.value = 'Выберите хотя бы один этап';
    } else if (!value) {
      result.value = 'Введите площадь';
    } else if (!validArea) {
      result.value = 'Укажите площадь больше нуля, до двух знаков после запятой';
    } else {
      result.value = money.format(size * (isPartial ? selectedRate : rate)) + ' ₽';
    }

    const selectedNames = selected.map((option) => option.parentElement.querySelector('.estimate-stage-name').textContent);
    const items = isPartial
      ? (selected.length ? selectedNames : ['Отметьте этапы, которые хотите заказать'])
      : fullScope;
    scope.replaceChildren(...items.map((text) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));

    stageOptions.forEach((option) => {
      const cost = option.parentElement.querySelector('.estimate-stage-cost');
      const stageRate = Number(option.dataset.rate);
      cost.textContent = isPartial && option.checked && validArea
        ? `${money.format(stageRate * size)} ₽`
        : `${money.format(stageRate)} ₽/м²`;
    });
  }

  function updateFormat() {
    const isPartial = format.value === 'partial';
    stages.hidden = !isPartial;
    hint.textContent = isPartial
      ? `Расчёт выбранных этапов по указанным ставкам. Комплексный дизайн стоит ${money.format(rate)} ₽/м².`
      : 'В стоимость входит разработка дизайн-проекта. Ремонт и сопровождение обсуждаются отдельно.';
    updatePrice();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    updatePrice();
  });
  area.addEventListener('input', updatePrice);
  stages.addEventListener('change', updatePrice);
  format.addEventListener('change', updateFormat);
  document.getElementById('estimateExample').addEventListener('click', () => {
    format.value = 'full';
    area.value = '42';
    updateFormat();
    area.focus();
  });
  updateFormat();
}

function initMediaViewer() {
  const galleries = document.querySelectorAll('[data-media-gallery]');
  if (!galleries.length || typeof HTMLDialogElement === 'undefined') return;

  const dialog = document.createElement('dialog');
  dialog.className = 'media-dialog';
  dialog.setAttribute('aria-labelledby', 'mediaCaption');
  dialog.innerHTML = `
    <div class="media-dialog-bar">
      <span id="mediaCount" aria-live="polite"></span>
      <button class="btn btn-outline media-dialog-close" type="button" autofocus>Закрыть</button>
    </div>
    <figure>
      <img alt="">
      <figcaption id="mediaCaption"></figcaption>
    </figure>
    <div class="media-dialog-controls">
      <div>
        <button class="btn btn-outline" type="button" data-step="-1">Назад</button>
        <button class="btn btn-outline" type="button" data-step="1">Далее</button>
      </div>
      <a class="text-link" target="_blank" rel="noopener">Открыть в полном размере</a>
    </div>`;
  document.body.append(dialog);

  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  const counter = dialog.querySelector('#mediaCount');
  const fullSize = dialog.querySelector('a');
  const previous = dialog.querySelector('[data-step="-1"]');
  const next = dialog.querySelector('[data-step="1"]');
  let links = [];
  let index = 0;
  let opener;

  function showImage() {
    const link = links[index];
    const picture = link.querySelector('img');
    image.src = link.href;
    image.alt = picture.alt;
    caption.textContent = link.dataset.caption || link.closest('figure')?.querySelector('figcaption')?.textContent || picture.alt;
    counter.textContent = `${index + 1} из ${links.length}`;
    fullSize.href = link.href;
    previous.disabled = index === 0;
    next.disabled = index === links.length - 1;
  }

  function move(step) {
    const target = index + step;
    if (target < 0 || target >= links.length) return;
    index = target;
    showImage();
  }

  galleries.forEach((gallery) => {
    const galleryLinks = Array.from(gallery.querySelectorAll('figure a, .gallery-photo-link'));
    galleryLinks.forEach((link) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        links = galleryLinks.filter((candidate) => !candidate.closest('.ba-card')?.hidden);
        index = links.indexOf(link);
        opener = link;
        showImage();
        dialog.showModal();
      });
    });
  });

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  dialog.querySelector('.media-dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener.focus());
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
}
