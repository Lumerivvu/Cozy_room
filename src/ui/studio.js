// Мастерская: обои, пол, расцветки вещей и свободная расстановка
let tone = 0,
  freeMode = false;

// расцветки: чем заменить акцентные цвета модели (0 — как задумано)
const ACCENTS = ['#c25b62', '#8e4a5e', '#5f8a76', '#547b69', '#476a5a', '#e8b45c', '#6b78a8'];
const TONES = [
  ['Как есть'],
  ['Пыльная роза', '#c9808a', '#9c5a6c', '#d9a7a0'],
  ['Шалфей', '#8a9a70', '#5e7052', '#c4bd8a'],
  ['Сумеречный синий', '#647a9e', '#46597c', '#a9b4c8'],
  ['Горчица', '#cf9a3f', '#9a6a32', '#e8c77a'],
  ['Молоко и какао', '#a97c62', '#77523f', '#e3cfb4'],
];
TONES.forEach((t) => FABRIC.push(...t.slice(1)));
const NATURAL = ['Ёлка', 'Растение', 'Кактус', 'Монстера', 'Венок', 'Плющ в кашпо', 'Ваза с мандаринами', 'Папоротник', 'Фикус', 'Лаванда', 'Суккуленты', 'Лимонное дерево',
  'Флорариум', 'Бонсай', 'Ящик с травами', 'Моховой камень', 'Ветки в бутыли', 'Гирлянда из листьев', 'Гербарий'];
function paint(g, t, c) {
  if (!c || !TONES[c] || NATURAL.includes(items[t].n)) return;
  const [, main, dark, light] = TONES[c],
    next = [main, dark, main, dark, dark, light, main];
  g.traverse((m) => {
    if (!m.isMesh) return;
    const i = ACCENTS.findIndex((a) => cache[a] === m.material);
    if (i >= 0) m.material = mat(next[i]);
  });
}

// обои: [название, фон, узор, вид узора]
const PAPERS = [
  ['Прежние'],
  ['Сливочные в полоску', '#cdb89a', '#bfa686', 'stripe'],
  ['Шалфей в горошек', '#7f8c72', '#c9c6a8', 'dot'],
  ['Ночная синева', '#4d5878', '#d9c58f', 'dot'],
  ['Терракота в клетку', '#a96a55', '#9a5c4a', 'check'],
  ['Пудровая полоска', '#b98a8a', '#c99e9a', 'stripe'],
];
const papers = PAPERS.map(([, bg, fg, kind], i) =>
  i
    ? tex(128, (g, n) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, n, n);
        g.fillStyle = fg;
        for (let a = 0; a < n; a += 32) {
          if (kind !== 'dot') g.fillRect(a, 0, 12, n);
          if (kind === 'check') g.fillRect(0, a, n, 12);
          if (kind === 'dot')
            for (let b = 0; b < n; b += 32) g.fillRect(a + ((b / 32) % 2) * 16 + 6, b + 12, 4, 4);
        }
        speck(g, n, 1500, 'rgba(40,25,18,.14)');
      }, 5, 2)
    : paper,
);
// пол: тонируем прежние доски
const FLOORS = [
  ['Тёплые доски', '#ffffff'],
  ['Тёмный орех', '#8f7a72'],
  ['Медовый', '#ffd9a0'],
  ['Вишня', '#e0968a'],
  ['Дымчатый', '#b9c0c8'],
];

const STUDIO_KEY = 'cozyroom-studio';
const look_ = { wall: 0, floor: 0 };
try {
  Object.assign(look_, JSON.parse(localStorage.getItem(STUDIO_KEY) || '{}'));
} catch (e) {}
function decorate() {
  wallMat.map = papers[look_.wall] || paper;
  floor.material.color.set((FLOORS[look_.floor] || FLOORS[0])[1]);
  try {
    localStorage.setItem(STUDIO_KEY, JSON.stringify(look_));
  } catch (e) {}
}

const studioBox = el('div', 'studio'),
  toggle = el('button', 'studio-open', '🎨 Дизайн (B)');
studioBox.hidden = true;
const css = el('style');
css.textContent = `
.studio-open,.studio{position:fixed;right:10px;z-index:9;font:inherit;color:#fff0dc;background:#2a1d30f0;border:2px solid #7a5668;border-radius:10px}
.studio-open{top:10px;padding:6px 10px;cursor:pointer}
.studio{top:56px;width:min(260px,80vw);max-height:65vh;overflow:auto;padding:10px}
.studio[hidden]{display:none}
.studio p{margin:8px 0 4px}
.studio button{font:inherit;font-size:13px;color:inherit;background:#1d1622;border:2px solid #5a4256;border-radius:7px;margin:2px;padding:4px 7px;cursor:pointer}
.studio button.on{border-color:#ffd791;background:#5a3a4a}`;
document.head.append(css);
document.body.append(toggle, studioBox);

function renderStudio() {
  const row = (title, list, now, choose) => {
    const box = el('div');
    box.append(el('p', '', title));
    list.forEach(([name, color], i) => {
      const b = el('button', i === now ? 'on' : '', name);
      if (color) b.style.borderLeft = '12px solid ' + color;
      b.onclick = () => {
        choose(i);
        b.blur();
      };
      box.append(b);
    });
    return box;
  };
  const free_ = el('button', freeMode ? 'on' : '', freeMode ? 'Включена (G)' : 'Выключена (G)');
  free_.onclick = () => setFree(!freeMode);
  studioBox.replaceChildren(
    row('Обои', PAPERS, look_.wall, (i) => ((look_.wall = i), decorate(), renderStudio())),
    row('Пол', FLOORS, look_.floor, (i) => ((look_.floor = i), decorate(), renderStudio())),
    row('Расцветка вещи (C)', TONES, tone, setTone),
    el('p', '', 'Свободная расстановка и поворот на 45°'),
    free_,
  );
}
function setTone(i) {
  tone = i;
  regh();
  renderStudio();
}
function setFree(v) {
  freeMode = v;
  if (!v) rot = Math.floor(rot);
  renderStudio();
}
function openStudio() {
  if (!SHOW_STUDIO) return;
  studioBox.hidden = !studioBox.hidden;
  if (!studioBox.hidden && document.pointerLockElement) document.exitPointerLock();
}
// вернуть вкладку «Дизайн»: поставить true
const SHOW_STUDIO = false;
toggle.hidden = !SHOW_STUDIO;
toggle.onclick = () => {
  openStudio();
  toggle.blur();
};
addEventListener('keydown', (e) => {
  if (e.repeat || e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyB') openStudio();
  if (e.code === 'KeyC') setTone((tone + 1) % TONES.length);
  if (e.code === 'KeyG') setFree(!freeMode);
});
decorate();
renderStudio();