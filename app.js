import { CatalogFlight } from './catalog-flight.js';
import { catalog } from './catalog-data.js';
import { catalogPath } from './catalog-routes.js';

const materials = [
  { id: 'brass', name: 'Латунь', adjective: 'Латунный', color: '#ac8646' },
  { id: 'bronze', name: 'Бронза', adjective: 'Бронзовый', color: '#92704f' },
  { id: 'copper', name: 'Медь', adjective: 'Медный', color: '#bc7655' },
  { id: 'aluminum', name: 'Алюминий', adjective: 'Алюминиевый', color: '#819597' },
];
const kinds = [
  { id: 'sheet', name: 'Листы' }, { id: 'wire', name: 'Проволока' },
  { id: 'rod', name: 'Прутки' }, { id: 'hex', name: 'Шестигранники' },
  { id: 'tube', name: 'Трубы' }, { id: 'ingot', name: 'Чушки' },
];
const pad = value => String(value).padStart(2, '0');
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pagesRoot = document.querySelector('#pages');

for (const [index, material] of materials.entries()) {
  material.order = index + 1;
  material.types = kinds.filter(kind => !(material.id === 'copper' && kind.id === 'ingot'));
  const section = document.createElement('section');
  section.className = 'page material-page';
  section.id = material.id;
  section.style.setProperty('--accent', material.color);
  section.setAttribute('aria-labelledby', `${material.id}-title`);
  section.innerHTML = `${index === 0 ? '<span id="catalog"></span>' : ''}
    <div class="page-copy">
      <div class="eyebrow"><span class="tiny-cross">+</span> ${pad(material.order)} / ЦВЕТНЫЕ МЕТАЛЛЫ</div>
      <h2 class="catalog-title" id="${material.id}-title">${material.adjective}<br><span>металлопрокат</span></h2>
      <p class="catalog-intro">${catalog[material.id].intro}</p>
      <ul class="catalog-grid" aria-label="${material.name}: ассортимент">${material.types.map(kind => `<li class="catalog-card" data-product="${material.id}-${kind.id}"><a class="catalog-open" href="${catalogPath(material.id, kind.id)}"><span class="catalog-picture" data-thumbnail="${material.id}-${kind.id}"></span><span>${kind.name} <span aria-hidden="true">↗</span></span></a></li>`).join('')}</ul>
      <a class="catalog-all-link" href="${catalogPath(material.id)}">Весь ${material.adjective.toLowerCase()} металлопрокат ↗</a>
    </div>`;
  pagesRoot.append(section);
}
const finish = document.createElement('section');
finish.className = 'page finish';
finish.id = 'complete';
finish.setAttribute('aria-labelledby', 'finish-title');
finish.innerHTML = `<div class="page-copy"><div class="eyebrow"><span class="tiny-cross">+</span> КАЖДАЯ ГРУППА НА СВОЁМ МЕСТЕ</div><h2 class="finish-title" id="finish-title">Разные металлы.<br>Один надёжный<br>партнёр.</h2><p class="intro">Всё необходимое — в одной поставке.<br>Межрегиональный центр металлопроката.</p><div class="finish-meta">4 металла <span> / </span> 23 позиции</div><a class="primary-link" href="#home">Собрать ещё раз <span>↺</span></a></div>`;
pagesRoot.append(finish);

const pages = [...document.querySelectorAll('.page')];
pages.forEach((page, index) => page.dataset.page = index);
document.querySelector('#page-total').textContent = pad(pages.length);
const scene = document.querySelector('#scene');
const objects = document.querySelector('#objects');
const previousButton = document.querySelector('#previous');
const nextButton = document.querySelector('#next');
const stage = document.querySelector('.scene-area');
const sceneStatus = document.querySelector('#scene-status');
let groups = [];
let currentIndex = 0;
let lastCount = -1;
let animationFrame = 0;
let ready = false;
let navigatingUntil = 0;
let wheelSum = 0;
let wheelTime = 0;
let flight = null;
let stagedOrder = 0;
let touchStart = null;

function performScroll(index, smooth) {
  navigatingUntil = performance.now() + (smooth && !reducedMotion.matches ? 850 : 30);
  scrollTo({ top: pages[index].offsetTop, behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant' });
  scheduleRender();
}

function navigate(index, smooth = true) {
  index = clamp(index, 0, pages.length - 1);
  if (flight?.active) return;
  wheelSum = 0;
  const material = materials[currentIndex - 1];
  if (ready && smooth && !reducedMotion.matches && material && index > currentIndex && Math.abs(pagePosition() - currentIndex) < .05) {
    navigatingUntil = performance.now() + 2100;
    flight.start(material, () => {
      stagedOrder = material.order;
      performScroll(index, smooth);
    });
  } else {
    flight?.restoreCards();
    stagedOrder = 0;
    performScroll(index, smooth);
  }
}

function updatePage(index) {
  currentIndex = index;
  const material = materials[index - 1];
  document.documentElement.style.setProperty('--accent', material?.color || '#ac8646');
  document.querySelector('#page-number').textContent = pad(index + 1);
  previousButton.disabled = index === 0;
  nextButton.disabled = index === pages.length - 1;
  document.querySelectorAll('.material-nav a').forEach(link => {
    const active = link.dataset.material === material?.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'step'); else link.removeAttribute('aria-current');
  });
  document.querySelector('.scene-baseline span:first-child').textContent = material ? `${pad(material.order)} / 04 ${material.name.toLocaleUpperCase('ru-RU')}` : index === 0 ? 'ЧЕТЫРЕ МЕТАЛЛА — ОДНА ПОСТАВКА' : '04 / 04 МАТЕРИАЛА';
  document.querySelector('#scroll-hint-text').textContent = index === 5 ? 'Поставка собрана' : index === 0 ? 'Листайте вниз — открывайте каталог' : 'Листайте — товары перелетят на паллет';
  document.querySelector('#page-announcement').textContent = material ? `${material.adjective} металлопрокат. ${material.types.map(kind => kind.name).join(', ')}. Экран ${index + 1} из ${pages.length}.` : index === 0 ? 'Межрегиональный центр металлопроката' : 'Поставка собрана. Четыре группы металлов.';
}

function pagePosition() {
  const y = scrollY;
  let index = Math.min(pages.length - 1, Math.max(0, Math.floor(y / pages[0].offsetHeight)));
  while (index < pages.length - 1 && pages[index + 1].offsetTop <= y) index++;
  while (index > 0 && pages[index].offsetTop > y) index--;
  const distance = pages[index + 1] ? pages[index + 1].offsetTop - pages[index].offsetTop : pages[index].offsetHeight;
  return clamp(index + (y - pages[index].offsetTop) / distance, 0, pages.length - 1);
}

function render() {
  animationFrame = 0;
  const position = pagePosition();
  if (stagedOrder && (position >= stagedOrder + .995 || position < stagedOrder - .05)) {
    stagedOrder = 0;
    flight?.restoreCards();
  }
  const index = Math.round(position);
  if (index !== currentIndex) updatePage(index);
  const progress = position / (pages.length - 1);
  document.querySelector('#progress-fill').style.transform = `scaleX(${progress})`;
  document.querySelector('.progress-track').setAttribute('aria-valuenow', String(Math.round(progress * 100)));
  const count = Math.max(stagedOrder, clamp(Math.floor(position - .995), 0, 4));
  if (count !== lastCount) {
    lastCount = count;
    document.querySelector('#scene-count').innerHTML = `${pad(count)} <em>/ 04</em>`;
    sceneStatus.textContent = count === 4 ? 'Всё на своём месте' : count === 0 ? 'Готов к сборке' : 'Поставка собирается';
    stage.setAttribute('aria-label', `Сборка на паллете: размещено ${count} из четырёх групп металлов`);
  }
  for (const group of groups) {
    const raw = clamp(position - group.material.order);
    const isFlying = flight?.active && flight.material.id === group.material.id;
    const landed = raw >= .995 || stagedOrder === group.material.order;
    const opacity = landed ? 1 : isFlying ? clamp((flight.progress - .78) / .22) : clamp((raw - .78) / .22);
    group.element.style.transform = 'translateY(0px)';
    group.element.style.opacity = String(opacity);
    group.element.style.visibility = opacity ? 'visible' : 'hidden';
    group.element.dataset.landed = String(landed);
    group.element.style.zIndex = '5';
  }
  window.__mcm = { ready, page: index, pages: pages.length, completed: count, totalGroups: 4, totalProducts: 23, position, reducedMotion: reducedMotion.matches, flying: Boolean(flight?.active), flightProgress: flight?.progress || 0 };
}
function scheduleRender() { if (!animationFrame) animationFrame = requestAnimationFrame(render); }

function makeSceneLayer(layout, id, image, path) {
  const element = document.createElement('div');
  element.className = 'composition-layer';
  element.dataset.sprite = id;
  element.setAttribute('aria-hidden', 'true');
  const clipId = `group-clip-${id}`;
  element.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${layout.viewBox.join(' ')}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${path ? `<defs><clipPath id="${clipId}"><path d="${path}"/></clipPath></defs>` : ''}<image href="${image}" width="${layout.width}" height="${layout.height}" ${path ? `clip-path="url(#${clipId})"` : ''}/></svg>`;
  objects.append(element);
  return element;
}

function addCatalogThumbnail(atlas, target) {
  const id = target.dataset.thumbnail;
  const item = atlas.sprites[id];
  if (!item) throw new Error(`Missing thumbnail: ${id}`);
  const clipId = `thumbnail-clip-${id}`;
  // Meet retains the original aspect ratio. No independent-axis scaling.
  target.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${item.width} ${item.height}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><clipPath id="${clipId}"><polygon points="${item.polygon}"/></clipPath></defs><g clip-path="url(#${clipId})"><image href="${atlas.image}" x="${-item.x}" y="${-item.y}" width="${atlas.width}" height="${atlas.height}"/></g></svg>`;
}

async function setupScene() {
  try {
    const [layout, atlas] = await Promise.all(['./assets/material-groups.json', './assets/atlas.json'].map(async url => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Asset unavailable: ${url}`);
      return response.json();
    }));
    await Promise.all([layout.image, layout.pallet].map(async src => { const image = new Image(); image.src = src; await image.decode(); }));
    makeSceneLayer(layout, 'pallet', layout.pallet).style.zIndex = '1';
    groups = materials.map(material => {
      const definition = layout.groups.find(group => group.id === material.id);
      const element = makeSceneLayer(layout, material.id, layout.image, definition.clip);
      element.dataset.group = material.id;
      element.style.opacity = '0';
      return { material, element };
    });
    document.querySelectorAll('[data-thumbnail]').forEach(target => addCatalogThumbnail(atlas, target));
    flight = new CatalogFlight(atlas, scheduleRender);
    ready = true;
    scheduleRender();
  } catch (error) {
    document.querySelector('#scene-error').hidden = false;
    console.error(error);
  }
}

function resizeScene() {
  // On portrait phones, reserve the space below the tallest screen's content.
  // Keeping the same scene size on all screens also keeps flight targets stable.
  if (matchMedia('(max-width: 700px) and (orientation: portrait)').matches) {
    const contentBottom = Math.max(...pages.map(page => {
      const copy = page.querySelector('.page-copy');
      return copy.getBoundingClientRect().bottom - page.getBoundingClientRect().top;
    }));
    const navTop = document.querySelector('.material-nav').getBoundingClientRect().top;
    const baseline = document.querySelector('.scene-baseline').offsetHeight;
    const availableHeight = Math.max(0, navTop - contentBottom - baseline - 24);
    stage.style.setProperty('--mobile-scene-width', `${Math.floor(availableHeight * 700 / 570)}px`);
  } else {
    stage.style.removeProperty('--mobile-scene-width');
  }
  if (flight?.active) {
    flight.cancel();
    navigatingUntil = 0;
  }
  scene.style.transform = `scale(${document.querySelector('.scene-container').clientWidth / 700})`;
  scheduleRender();
}
new ResizeObserver(resizeScene).observe(document.querySelector('.scene-container'));
const copyObserver = new ResizeObserver(resizeScene);
pages.forEach(page => copyObserver.observe(page.querySelector('.page-copy')));
addEventListener('scroll', scheduleRender, { passive: true });
addEventListener('scrollend', () => {
  if (flight?.active) return;
  flight?.restoreCards();
  navigatingUntil = Math.min(navigatingUntil, performance.now() + 90);
});
addEventListener('resize', resizeScene, { passive: true });
reducedMotion.addEventListener('change', () => {
  flight?.cancel();
  stagedOrder = 0;
  navigatingUntil = 0;
  scheduleRender();
});

document.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
}, { passive: true });
document.addEventListener('touchmove', event => {
  if (event.touches.length !== 1) { touchStart = null; return; }
  if (!touchStart) return;
  const dx = event.touches[0].clientX - touchStart.x;
  const dy = event.touches[0].clientY - touchStart.y;
  if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) event.preventDefault();
}, { passive: false });
document.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const delta = touchStart.y - end.clientY;
  const horizontal = Math.abs(touchStart.x - end.clientX);
  touchStart = null;
  if (Math.abs(delta) > 45 && Math.abs(delta) > horizontal && performance.now() >= navigatingUntil) navigate(currentIndex + Math.sign(delta));
}, { passive: true });
document.addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });
document.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  event.preventDefault();
  const now = performance.now();
  if (now < navigatingUntil) return;
  if (now - wheelTime > 180 || Math.sign(wheelSum) !== Math.sign(event.deltaY)) wheelSum = 0;
  wheelTime = now;
  wheelSum += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  if (Math.abs(wheelSum) >= 32) navigate(currentIndex + Math.sign(wheelSum));
}, { passive: false });
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
  const page = target?.closest('.page');
  if (!page) return;
  event.preventDefault();
  navigate(Number(page.dataset.page));
  history.replaceState(null, '', link.getAttribute('href'));
});
previousButton.addEventListener('click', () => navigate(currentIndex - 1));
nextButton.addEventListener('click', () => navigate(currentIndex + 1));
document.addEventListener('keydown', event => {
  if (event.target.closest('button,input,textarea,select,[contenteditable="true"]') || event.altKey || event.ctrlKey || event.metaKey) return;
  const directions = { ArrowDown: 1, PageDown: 1, ' ': event.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 };
  if (event.key in directions) { event.preventDefault(); navigate(currentIndex + directions[event.key]); }
  else if (event.key === 'Home') { event.preventDefault(); navigate(0); }
  else if (event.key === 'End') { event.preventDefault(); navigate(pages.length - 1); }
});
updatePage(0);
resizeScene();
setupScene();
if (location.hash) {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))?.closest('.page');
  if (target) requestAnimationFrame(() => navigate(Number(target.dataset.page), false));
}
