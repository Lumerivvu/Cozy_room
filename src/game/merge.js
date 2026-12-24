// Соединение вещей: одинаковая мебель, стоящая вплотную, выглядит как одна.
// Каждая часть остаётся отдельной вещью: сломаете одну, соседние снова станут обычными.
// edge: всё узкое дальше этой линии от центра (ножки, подлокотники) убирается на стыке
const JOIN = {
  Стол: { edge: 0.7, deep: true, flip: true },
  'Письменный стол': { edge: 0.7 },
  Комод: { edge: 0.7 },
  Диван: { edge: 0.8 },
  Кровать: { edge: 0.8 },
  Банкетка: { edge: 0.6, flip: true },
  Полка: { edge: 0.8, divider: true },
  'Кухонная тумба': { group: 'kitchen' },
  Мойка: { group: 'kitchen' },
  Плита: { group: 'kitchen' },
  Ковёр: { kind: 'rug', deep: true, flip: true },
  // half: где кончается полотно ковра (дальше только бахрома)
  'Лоскутный ковёр': { kind: 'tiles', half: [0.88, 0.88], deep: true, flip: true },
  'Полосатый половик': { kind: 'tiles', half: [0.84, 0.4], deep: true, flip: true },
  'Навесная полка': { kind: 'shelf' },
  'Длинная навесная полка': { kind: 'shelf' },
  'Двойная навесная полка': { kind: 'shelf' },
};

// соседи вещи: расстояние до центра соседа слева, справа, сзади и спереди (0: соседа нет)
function neighbours(o) {
  const it = items[o.t],
    rule = JOIN[it.n],
    n = { l: 0, r: 0, b: 0, f: 0 };
  const wall = isWall(o);
  if (!rule || (!wall && o.y !== 0) || o.r % 1) return n;
  const span = wall ? it.ww : it.w;
  const q = (o.r * Math.PI) / 2,
    cos = Math.round(Math.cos(q)),
    sin = Math.round(Math.sin(q));
  for (const p of placed) {
    const other = JOIN[items[p.t].n];
    const same = rule.group ? other && other.group === rule.group : p.t === o.t;
    const turned = rule.flip ? p.r % 2 === o.r % 2 : p.r === o.r;
    if (p === o || Math.abs(p.y - o.y) > 0.05 || !same || !turned) continue;
    const dx = (p.x - o.x) * cos - (p.z - o.z) * sin,
      dz = (p.x - o.x) * sin + (p.z - o.z) * cos;
    if (Math.abs(dz) < 0.12 && Math.abs(Math.abs(dx) - span) < 0.15)
      n[dx < 0 ? 'l' : 'r'] = Math.abs(dx);
    if (rule.deep && Math.abs(dx) < 0.12 && Math.abs(Math.abs(dz) - it.d) < 0.15)
      n[dz < 0 ? 'b' : 'f'] = Math.abs(dz);
  }
  return n;
}

// ковёр с узором: на стыке новое полотно без каймы
function joinRug(o, n) {
  const l = n.l ? n.l / 2 : 1.45,
    r = n.r ? n.r / 2 : 1.45,
    b = n.b ? n.b / 2 : 0.95,
    f = n.f ? n.f / 2 : 0.95;
  o.parts.forEach(({ m }) => o.g.remove(m));
  const m = box(o.g, l + r, 0.03, b + f, 'rug', (r - l) / 2, 0.015, (f - b) / 2);
  m.geometry = m.geometry.clone();
  const uv = m.geometry.attributes.uv,
    k = 22 / 128; // ширина каймы в текстуре
  // вершины 8..11 это верхняя грань
  for (let i = 8; i < 12; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    uv.setXY(
      i,
      u < 0.5 ? (n.l ? k : 0) : n.r ? 1 - k : 1,
      v < 0.5 ? (n.f ? k : 0) : n.b ? 1 - k : 1,
    );
  }
  m.receiveShadow = true;
}

// ковры из лоскутов и полос: растягиваем до стыка, бахрому на стыке убираем
function joinTiles(o, n, [hx, hz]) {
  const axis = (m, a, h, lo, hi) => {
    const from = lo ? -lo / 2 : -h,
      to = hi ? hi / 2 : h,
      k = (to - from) / (2 * h);
    m.position[a] = from + (m.position[a] + h) * k;
    m.scale[a] *= k;
  };
  o.parts.forEach(({ m }) => {
    const { x, z } = m.position;
    if (Math.abs(x) > hx && (x < 0 ? n.l : n.r)) return o.g.remove(m);
    axis(m, 'x', hx, n.l, n.r);
    axis(m, 'z', hz, n.b, n.f);
  });
}

// полки: доски смыкаются, на стыке остаётся один кронштейн
function joinShelf(o, n) {
  o.parts.forEach(({ m }) => {
    const { width } = m.geometry.parameters;
    if (width > 0.8) stretch(m, 'x', width, n.l, n.r);
    else if (n.l && m.position.x < 0) o.g.remove(m);
  });
}

// дотянуть деталь до стыка по одной оси (lo и hi: расстояние до соседа в обе стороны)
function stretch(m, axis, size, lo, hi) {
  const c = m.position[axis],
    a = lo ? -lo / 2 : c - size / 2,
    b = hi ? hi / 2 : c + size / 2;
  m.position[axis] = (a + b) / 2;
  m.scale[axis] = (b - a) / size;
}

function reshape(o) {
  const rule = JOIN[items[o.t].n],
    n = o.join;
  // сначала возвращаем обычный вид
  if (!o.parts)
    o.parts = o.g.children.map((m) => ({ m, p: m.position.clone(), s: m.scale.clone() }));
  o.g.children.slice().forEach((m) => o.g.remove(m));
  o.parts.forEach(({ m, p, s }) => {
    m.position.copy(p);
    m.scale.copy(s);
    o.g.add(m);
  });
  if (!(n.l || n.r || n.b || n.f)) return;
  const extra = [];

  if (rule.kind === 'rug') joinRug(o, n);
  else if (rule.kind === 'tiles') joinTiles(o, n, rule.half);
  else if (rule.kind === 'shelf') joinShelf(o, n);
  else if (rule.group) {
    // кухня: общая столешница и бортик вдоль всего ряда
    const l = n.l ? n.l / 2 : 0.49,
      r = n.r ? n.r / 2 : 0.49,
      x = (r - l) / 2;
    if (items[o.t].n !== 'Плита') extra.push(box(o.g, l + r, 0.079, 0.739, '#b47c4c', x, 0.88, 0));
    extra.push(box(o.g, l + r, 0.2, 0.05, '#8a5940', x, 1.02, -0.345));
  } else
    o.parts.forEach(({ m }) => {
      const { width, depth } = m.geometry.parameters;
      if (!width) return;
      const { x, z } = m.position;
      if (width < 0.3 && Math.abs(x) > rule.edge && (x < 0 ? n.l : n.r)) {
        // у полок на стыке остаётся одна общая перегородка
        if (rule.divider && x < 0) m.position.x = -n.l / 2;
        else o.g.remove(m);
      }
      if (width < 0.3 && Math.abs(z) > 0.2 && (z < 0 ? n.b : n.f)) o.g.remove(m);
      if (width > 1.32) stretch(m, 'x', width, n.l, n.r);
      if (depth > 0.6 && (n.b || n.f)) stretch(m, 'z', depth, n.b, n.f);
    });

  extra.forEach((m) => (m.castShadow = m.receiveShadow = true));
  paint(o.g, o.t, o.c);
}

function joinAll() {
  for (const o of placed) {
    if (!JOIN[items[o.t].n]) continue;
    const n = neighbours(o),
      key = [n.l, n.r, n.b, n.f].join();
    if (key === (o.joinKey || '0,0,0,0')) continue;
    o.join = n;
    o.joinKey = key;
    reshape(o);
  }
}

// relight вызывается после каждой установки и уборки вещи: тут же пересчитываем стыки
const relightOnly = relight;
relight = () => {
  relightOnly();
  joinAll();
};

// поверхности соединённых вещей тоже смыкаются, чтобы на стык можно было ставить предметы
const separateSurfaces = surfaces;
surfaces = () =>
  separateSurfaces().map((f) => {
    const n = f.host && f.host.join;
    if (!n) return f;
    const q = (f.host.r * Math.PI) / 2;
    let { x, z, w, d } = f;
    for (const [dist, ux, uz] of [
      [n.l, -Math.cos(q), Math.sin(q)],
      [n.r, Math.cos(q), -Math.sin(q)],
      [n.b, -Math.sin(q), -Math.cos(q)],
      [n.f, Math.sin(q), Math.cos(q)],
    ]) {
      if (!dist) continue;
      const alongX = Math.abs(ux) > 0.5,
        half = alongX ? w / 2 : d / 2,
        center = alongX ? x - f.host.x : z - f.host.z,
        add = Math.max(0, dist / 2 - center * Math.sign(alongX ? ux : uz) - half);
      if (alongX) {
        x += (Math.sign(ux) * add) / 2;
        w += add;
      } else {
        z += (Math.sign(uz) * add) / 2;
        d += add;
      }
    }
    return { ...f, x, z, w, d };
  });