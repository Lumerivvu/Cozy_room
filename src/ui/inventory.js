// Быстрая панель, каталог с поиском и превью, призрак выбранной вещи
function regh() {
  if (ghost) scene.remove(ghost);
  ghost = null;
  if (sel < 0) return;
  ghost = build(sel);
  paint(ghost, sel, tone);
  ghost.traverse((m) => {
    if (m.isMesh) {
      const color = m.material.color.clone();
      m.material = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false });
      m.userData.c = color.clone();
    }
  });
  ghost.userData.fresh = true;
  scene.add(ghost);
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

// превью рисуются один раз отдельным рендерером, по мере надобности
const thumbs = {};
let shot;
function thumb(i) {
  if (thumbs[i]) return thumbs[i];
  if (!shot) {
    const r = new T.WebGLRenderer({ alpha: true, antialias: false });
    r.setSize(96, 96);
    r.outputEncoding = T.sRGBEncoding;
    const s = new T.Scene(),
      sun = new T.DirectionalLight('#fff2dd', 0.7);
    sun.position.set(2, 4, 3);
    s.add(new T.HemisphereLight('#fff4e6', '#6a4a55', 0.8), sun);
    shot = { r, s, c: new T.PerspectiveCamera(30, 1, 0.01, 50) };
  }
  const g = build(i),
    s = new T.Box3().setFromObject(g).getBoundingSphere(new T.Sphere()),
    k = s.radius * 3.5,
    wall = items[i].on[0] === 'wall';
  shot.c.position
    .set(wall ? 0.25 : 0.65, wall ? 0.15 : 0.55, 1)
    .normalize()
    .multiplyScalar(k)
    .add(s.center);
  shot.c.lookAt(s.center);
  shot.s.add(g);
  shot.r.render(shot.s, shot.c);
  shot.s.remove(g);
  g.traverse((m) => m.geometry && m.geometry.dispose());
  return (thumbs[i] = shot.r.domElement.toDataURL());
}

// быстрая панель: вещи не прыгают, новая заменяет самую давнюю
const HOT_KEY = 'cozyroom-hotbar',
  SLOTS = matchMedia('(pointer: coarse)').matches ? 5 : 8;
let hot = [],
  used = {},
  tick = 0;
try {
  hot = JSON.parse(localStorage.getItem(HOT_KEY) || '[]')
    .map((n) => items.findIndex((it) => it.n === n))
    .filter((i) => i >= 0);
} catch (e) {}
// убранные из игры вещи остаются в списке ради номеров в сохранениях, но нигде не предлагаются
const shown = () => items.map((_, i) => i).filter((i) => !items[i].hidden);
hot = [...new Set([...hot, ...shown()])].filter((i) => !items[i].hidden).slice(0, SLOTS);
const ids = () => hot;

const inv = document.getElementById('inv'),
  bar = el('div', 'bar'),
  caption = el('div', 'caption'),
  openBtn = el('button', 'slot more'),
  cata = el('div', 'catalog'),
  box_ = el('div', 'cat-box'),
  search = el('input'),
  tabs = el('div', 'cat-tabs'),
  grid = el('div', 'cat-grid'),
  close = el('button', 'cat-close', '✕');
search.type = 'search';
search.placeholder = 'Поиск…';
const head = el('div', 'cat-head');
head.append(search, close);
box_.append(head, tabs, grid);
cata.append(box_);
cata.hidden = true;
document.body.append(cata);
inv.append(caption, bar);
openBtn.append(el('span', 'plus', '☰'), el('span', 'num', 'Tab'));
openBtn.title = 'Каталог';
openBtn.onclick = () => openCatalog(true);
let cat = 'Все';

function card(i, cls, num) {
  const b = el('button', cls + (i === sel ? ' on' : '')),
    img = el('img');
  img.src = thumb(i);
  img.alt = items[i].n;
  b.title = items[i].n;
  b.append(img);
  if (num) b.append(el('span', 'num', num));
  return b;
}
function renderPanel() {
  bar.replaceChildren(
    ...hot.map((i, n) => {
      const b = card(i, 'slot', n < 10 ? String((n + 1) % 10) : '');
      b.onclick = () => pick(sel === i ? -1 : i);
      return b;
    }),
    openBtn,
  );
  caption.textContent = sel < 0 ? '' : items[sel].n;
}
function renderCatalog() {
  const cats = ['Все', ...new Set(shown().map((i) => items[i].cat))],
    q = search.value.trim().toLowerCase().replace(/ё/g, 'е');
  tabs.replaceChildren(
    ...cats.map((c) => {
      const n = shown().filter((i) => c === 'Все' || items[i].cat === c).length,
        b = el('button', !q && c === cat ? 'on' : '', c + ' · ' + n);
      b.onclick = () => {
        cat = c;
        search.value = '';
        grid.scrollTop = 0;
        renderCatalog();
      };
      return b;
    }),
  );
  // при поиске ищем по всем категориям
  const found = shown()
    .filter((i) =>
      q
        ? items[i].n.toLowerCase().replace(/ё/g, 'е').includes(q)
        : cat === 'Все' || items[i].cat === cat,
    );
  grid.replaceChildren(
    ...found.map((i) => {
      const b = card(i, 'card');
      b.append(el('span', 'name', items[i].n));
      b.onclick = () => {
        pick(i);
        openCatalog(false);
      };
      return b;
    }),
  );
  if (!found.length) grid.append(el('p', '', 'Ничего не нашлось'));
}
function openCatalog(open) {
  cata.hidden = !open;
  if (!open) return search.blur();
  if (document.pointerLockElement) document.exitPointerLock();
  search.value = '';
  renderCatalog();
  if (SLOTS > 5) search.focus();
}
function pick(i) {
  sel = i;
  rot = 0;
  if (i >= 0) {
    if (!hot.includes(i)) {
      let old = 0;
      hot.forEach((h, n) => {
        if ((used[h] || 0) < (used[hot[old]] || 0)) old = n;
      });
      hot[old] = i;
      try {
        localStorage.setItem(HOT_KEY, JSON.stringify(hot.map((h) => items[h].n)));
      } catch (e) {}
    }
    used[i] = ++tick;
  }
  renderPanel();
  regh();
}
close.onclick = () => openCatalog(false);
cata.onclick = (e) => e.target === cata && openCatalog(false);
// подключается раньше controls.js, поэтому может перехватить клавиши игры
addEventListener('keydown', (e) => {
  const toggle = e.code === 'Tab' || (e.code === 'KeyI' && cata.hidden);
  if (cata.hidden && !toggle) return;
  e.stopImmediatePropagation();
  if (toggle || e.code === 'Escape') {
    e.preventDefault();
    if (!e.repeat) openCatalog(cata.hidden);
  }
});
renderPanel();