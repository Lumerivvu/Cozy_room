// Живая мебель: дверцы и ящики открываются, на стульях сидят, на кровати спят (клавиша E)
const SEAT = /^(Диван|Стул|Кресло|Скамеечка|Табурет|Банкетка|Пуфик)/;
const rigs = new Map(); // вещь -> подвижные части и «нутро»
let pose = null; // { o, bed, t }

// Описания открывающейся мебели. Координаты локальные, как в моделях каталога
const DARK = '#2a1a20';
const swing = (x, y, z, w, hinge, parts) => ({ kind: 'swing', x, y, z, w, hinge, parts });
const drawer = (x, y, z, w, h, parts, front) => ({ kind: 'drawer', x, y, z, w, h, parts, front });
const kitchen = (xs) =>
  xs.map((x, i) => {
    const s = i === xs.length - 1 ? 1 : -1;
    return swing(x, 0.45, 0.33, 0.38, x + s * 0.19, [[x, 0.45, 0.335], [x + 0.11, 0.55, 0.365]]);
  });
const OPEN = {
  Шкаф: () => [-1, 1].map((s) => ({ ...swing(s * 0.23, 1, 0.3, 0.42, s * 0.44, [[s * 0.23, 1, 0.31], [s * 0.05, 1, 0.35]]), h: 1.68 })),
  'Кухонная тумба': () => kitchen([-0.22, 0.22]),
  Мойка: () => kitchen([-0.22, 0.22]),
  Буфет: () => kitchen([-0.56, -0.14, 0.28]),
  Комод: () => [0.3, 0.64].flatMap((y) => [-0.39, 0.39].map((x) => drawer(x, y, 0.325, 0.72, 0.28, [[x, y, 0.34], [x, y, 0.38]]))),
  Тумбочка: () => [0.18, 0.43].map((y) => drawer(0, y, 0.325, 0.62, 0.21, [[0, y, 0.34]], '#a86f45')),
  'Письменный стол': () => [0.2, 0.42, 0.62].map((y) => drawer(0.55, y, 0.36, 0.44, 0.17, [[0.55, y, 0.38]], '#a86f45')),
  Холодильник: () => [{ ...swing(0, 0.91, 0.34, 0.78, -0.41, [[0.29, 1.4, 0.37], [0.29, 0.95, 0.37], [-0.2, 1.55, 0.35], [-0.02, 1.42, 0.35], [-0.22, 1.05, 0.35]]), h: 1.64, door: '#cfe0d4', inside: '#f4fbff' }],
  Плита: () => [{ kind: 'oven', x: 0, y: 0.38, z: 0.341, parts: [[0, 0.38, 0.345], [0, 0.38, 0.36], [0, 0.62, 0.37]] }],
  Сундук: () => [{ kind: 'lid', y: 0.43, z: -0.28, w: 0.84, d: 0.46, parts: [[0, 0.5, 0]], straps: true }],
  Шкатулка: () => [{ kind: 'lid', y: 0.12, z: -0.11, w: 0.26, d: 0.16, parts: [[0, 0.145, 0]] }],
};

const SLIDE = 0.28; // ход ящика

// Отсеки, в которые можно класть вещи (координаты мебели)
function compartments(o) {
  const make = OPEN[items[o.t].n];
  if (!make) return [];
  return make().flatMap((d, i) => {
    if (d.kind === 'drawer') return [{ i, x: d.x, y: d.y - d.h * 0.35 + 0.01, z: d.z - 0.15, w: d.w - 0.08, d: 0.3, h: d.h, slide: SLIDE }];
    if (d.kind === 'swing') {
      const h = d.h || 0.6;
      return [-h / 2 + 0.012, 0.012].map((dy) => ({ i, x: d.x, y: d.y + dy, z: d.z - 0.2, w: d.w - 0.04, d: 0.36, h: h / 2 - 0.04, slide: 0 }));
    }
    if (d.kind === 'lid') return [{ i, x: 0, y: d.y + 0.006, z: 0, w: d.w, d: d.d, h: 0.3, slide: 0 }];
    return [];
  });
}

// отсек в мировых координатах; out: насколько он выдвинут вперёд
function toWorld(o, c, out) {
  const q = (o.r * Math.PI) / 2,
    z = c.z + out,
    turned = o.r % 2 === 1;
  return {
    k: 'top',
    x: o.x + Math.cos(q) * c.x + Math.sin(q) * z,
    y: o.y + c.y,
    z: o.z - Math.sin(q) * c.x + Math.cos(q) * z,
    w: turned ? c.d : c.w,
    d: turned ? c.w : c.d,
    host: o,
  };
}

// на что можно ставить прямо сейчас: только открытые отсеки
function innerSurfaces() {
  const a = [];
  for (const [o, r] of rigs)
    for (const c of compartments(o)) if (r.parts[c.i].open) a.push(toWorld(o, c, c.slide));
  return a;
}

// Корпус — сплошной брусок. Пока что-то открыто, подменяем его пустым коробом с проёмами
function hollow(o, defs, extra) {
  let body, best = 0;
  const holes = defs.filter((d) => d.kind === 'drawer' || d.kind === 'swing').map((d) => ({ d, x: d.x, y: d.y, w: d.w, h: d.h || 0.6 }));
  if (!holes.length) return null;
  const size = new T.Vector3();
  for (const m of o.g.children) {
    if (!m.isMesh || m.geometry.type !== 'BoxGeometry') continue;
    m.geometry.computeBoundingBox();
    m.geometry.boundingBox.getSize(size).multiply(m.scale);
    const p = m.position,
      v = size.x * size.y * size.z;
    const fits = holes.some(({ d }) => Math.abs(p.z + size.z / 2 - d.z) < 0.03 && Math.abs(d.x - p.x) < size.x / 2 && Math.abs(d.y - p.y) < size.y / 2);
    if (fits && v > best) {
      best = v;
      body = { m, p, s: size.clone() };
    }
  }
  if (!body) return null;
  const { p, s } = body,
    walls = [],
    t = 0.025,
    x0 = p.x - s.x / 2, x1 = p.x + s.x / 2,
    y0 = p.y - s.y / 2, y1 = p.y + s.y / 2,
    front = p.z + s.z / 2;
  const wall = (w, h, d, x, y, z, c) => {
    const m = box(extra, w, h, d, c || DARK, x, y, z);
    if (!c) walls.push(m);
    return m;
  };
  wall(s.x, s.y, t, p.x, p.y, p.z - s.z / 2 + t / 2);
  wall(t, s.y, s.z, x0 + t / 2, p.y, p.z);
  wall(t, s.y, s.z, x1 - t / 2, p.y, p.z);
  wall(s.x, t, s.z, p.x, y0 + t / 2, p.z);
  wall(s.x, t, s.z, p.x, y1 - t / 2, p.z);
  // передняя стенка: всё, кроме проёмов
  const cuts = (lo, hi, list) => [...new Set([lo, hi, ...list.filter((v) => v > lo && v < hi)])].sort((a, b) => a - b);
  const xs = cuts(x0, x1, holes.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2])),
    ys = cuts(y0, y1, holes.flatMap((h) => [h.y - h.h / 2, h.y + h.h / 2]));
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < ys.length - 1; j++) {
      const x = (xs[i] + xs[i + 1]) / 2,
        y = (ys[j] + ys[j + 1]) / 2;
      if (!holes.some((h) => Math.abs(x - h.x) < h.w / 2 && Math.abs(y - h.y) < h.h / 2))
        wall(xs[i + 1] - xs[i], ys[j + 1] - ys[j], t, x, y, front - t / 2);
    }
  // полка посередине за каждой дверцей
  for (const { d, h } of holes.map((v) => ({ d: v.d, h: v.h })))
    if (d.kind === 'swing') wall(d.w, 0.02, 0.38, d.x, d.y, d.z - 0.21, '#b47c4c');
  return { m: body.m, walls };
}

function makeRig(o) {
  const extra = new T.Group();
  extra.position.copy(o.g.position);
  extra.rotation.y = o.g.rotation.y;
  extra.userData.o = o;
  scene.add(extra);
  const find = ([x, y, z]) =>
    o.g.children.find((m) => m.isMesh && Math.abs(m.position.y - y) < 0.02 && Math.abs(m.position.z - z) < 0.02 && Math.abs(m.position.x - x) < 0.02);
  const move = (m) => m && { m, p: m.position.clone(), s: m.scale.clone() };
  const defs = OPEN[items[o.t].n]();
  const shell = hollow(o, defs, extra);
  const parts = defs.map((d) => {
    const list = d.parts.map(find).filter(Boolean).map(move);
    const own = (mesh) => list.push(move(mesh));
    if (d.kind === 'swing') {
      if (d.door) own(box(extra, d.w, d.h || 0.6, 0.012, d.door, d.x, d.y, d.z + 0.008));
    } else if (d.kind === 'drawer') {
      if (d.front) own(box(extra, d.w, d.h, 0.02, d.front, d.x, d.y, d.z + 0.012));
      const low = d.y - d.h * 0.35;
      own(box(extra, d.w - 0.08, 0.02, 0.32, '#80512f', d.x, low, d.z - 0.15));
      [-1, 1].forEach((s) => own(box(extra, 0.02, d.h * 0.55, 0.32, '#8a5940', d.x + s * (d.w / 2 - 0.05), d.y - d.h * 0.1, d.z - 0.15)));
    } else if (d.kind === 'oven') {
      own(box(extra, 0.6, 0.34, 0.002, DARK, 0, d.y, d.z + 0.001));
    } else {
      own(box(extra, d.w, 0.004, d.d, DARK, 0, d.y + 0.003, 0));
      list.pop(); // дно сундука не двигается вместе с крышкой
    }
    const straps = d.straps ? [-0.3, 0.3].map((x) => move(find([x, 0.29, 0]))).filter(Boolean) : [];
    if (d.straps) [-0.3, 0.3].forEach((x) => own(box(extra, 0.08, 0.15, 0.58, '#4a3a3a', x, 0.5, 0)));
    // накладки видны только в открытом состоянии
    const hidden = list.filter((p) => p.m.parent === extra).map((p) => p.m);
    return { ...d, list, straps, hidden, k: 0, open: false };
  });
  const r = { extra, parts, shell };
  extra.visible = false;
  rigs.set(o, r);
  return r;
}

const ease = (k) => k * k * (3 - 2 * k);

function applyRig(r) {
  const any = r.parts.some((d) => d.k > 0);
  r.extra.visible = any;
  if (r.shell) {
    r.shell.m.visible = !any;
    r.shell.walls.forEach((w) => (w.material = r.shell.m.material));
  }
  for (const d of r.parts) {
    const k = ease(d.k),
      a = k * (d.kind === 'swing' ? 1.85 : d.kind === 'oven' ? 1.4 : 1.7);
    d.hidden.forEach((m) => (m.visible = d.k > 0));
    for (const { m, p } of d.list) {
      if (d.kind === 'drawer') m.position.set(p.x, p.y, p.z + k * SLIDE);
      else if (d.kind === 'swing') {
        const b = d.hinge < d.x ? -a : a,
          x = p.x - d.hinge,
          z = p.z - d.z;
        m.position.set(d.hinge + x * Math.cos(b) + z * Math.sin(b), p.y, d.z - x * Math.sin(b) + z * Math.cos(b));
        m.rotation.y = b;
      } else {
        const b = d.kind === 'lid' ? -a : a,
          hy = d.kind === 'oven' ? 0.18 : d.y,
          y = p.y - hy,
          z = p.z - d.z;
        m.position.set(p.x, hy + y * Math.cos(b) - z * Math.sin(b), d.z + y * Math.sin(b) + z * Math.cos(b));
        m.rotation.x = b;
      }
    }
    for (const { m, p, s } of d.straps) {
      const c = d.k > 0 ? 0.15 : 0;
      m.scale.y = s.y * (1 - c / 0.57);
      m.position.y = p.y - c / 2;
    }
  }
}

// какая дверца или ящик под прицелом
function aimPart(o) {
  const defs = OPEN[items[o.t].n](),
    r = rigs.get(o);
  o.g.updateMatrixWorld();
  const from = o.g.worldToLocal(cam.position.clone()),
    dir = o.g.worldToLocal(cam.getWorldDirection(new T.Vector3()).add(cam.position)).sub(from);
  let best = 0, score = Infinity;
  defs.forEach((d, i) => {
    if (d.x === undefined) return;
    const z = d.z + (d.kind === 'drawer' && r && r.parts[i].open ? SLIDE : 0),
      t = (z - from.z) / (dir.z || 1e-6),
      s = Math.hypot((from.x + dir.x * t - d.x) / (d.w || 1), (from.y + dir.y * t - d.y) / (d.h || 0.6));
    if (s < score) {
      score = s;
      best = i;
    }
  });
  return best;
}

// вещи внутри: прячем в закрытом, двигаем с ящиком, крупные уменьшаем
function stowTick() {
  for (const o of [...placed]) {
    if (!o.slot) {
      if (!(o.y > 0) || isWall(o) || isCeil(o)) continue;
      for (const h of placed) {
        if (h === o || !OPEN[items[h.t].n]) continue;
        const r = rigs.get(h);
        for (const c of compartments(h)) {
          const fits = (out) => {
            const f = toWorld(h, c, out);
            return Math.abs(o.y - f.y) < 0.008 && inside(f, o.x, o.z, 0.02);
          };
          const pulled = c.slide && r && r.parts[c.i].open && fits(c.slide);
          if (!pulled && !fits(0)) continue;
          if (pulled) {
            // храним положение как при закрытом ящике
            const q = (h.r * Math.PI) / 2;
            o.x -= Math.sin(q) * c.slide;
            o.z -= Math.cos(q) * c.slide;
          }
          o.g.scale.set(1, 1, 1);
          const s = new T.Box3().setFromObject(o.g).getSize(new T.Vector3()),
            f = toWorld(h, c, 0);
          o.slot = { h, c, scale: Math.min(1, c.h / s.y, f.w / s.x, f.d / s.z) };
          save();
          break;
        }
        if (o.slot) break;
      }
      if (!o.slot) continue;
    }
    const { h, c, scale } = o.slot;
    if (!placed.includes(h)) {
      removeObject(o); // мебель сломали вместе с содержимым
      continue;
    }
    const r = rigs.get(h),
      k = r ? ease(r.parts[c.i].k) : 0,
      q = (h.r * Math.PI) / 2;
    o.g.visible = k > 0.02;
    o.g.scale.setScalar(scale);
    o.g.position.set(o.x + Math.sin(q) * c.slide * k, o.y, o.z + Math.cos(q) * c.slide * k);
  }
}

// что произойдёт по E с вещью под прицелом: [подсказка, действие] или null
function furnitureAction(v) {
  if (!v) return null;
  const n = items[v.t].n;
  if (pose && pose.o === v) return null;
  if (n === 'Кровать') return ['лечь спать', () => (pose = { o: v, bed: true, t: 0 })];
  if (SEAT.test(n)) return ['сесть', () => (pose = { o: v, bed: false, t: 0 })];
  if (!OPEN[n]) return null;
  const i = aimPart(v),
    r = rigs.get(v),
    open = r && r.parts[i].open;
  return [
    open ? 'закрыть' : 'открыть',
    () => {
      const lid = n === 'Сундук' || n === 'Шкатулка';
      if (!open && lid && placed.some((p) => p !== v && !p.slot && Math.abs(p.x - v.x) < 0.45 && Math.abs(p.z - v.z) < 0.45 && p.y > v.y + 0.1 && p.y < v.y + 0.7 && !isWall(p))) {
        chime(140); // на крышке что-то стоит
        return;
      }
      const rr = r || makeRig(v);
      const d = rr.parts[i];
      d.open = !d.open;
      noise(0.08, d.open ? 900 : 600, 0.4);
    },
  ];
}

function standUp() {
  if (!pose) return;
  if (pose.o.g) pose.o.g.rotation.x = 0;
  pose = null;
  pitch = 0;
}

// E: выключатель, затем мебель; если прицел ни на чём подходящем, встать
function interact() {
  const v = aimObject(),
    f = !aimSwitch() && furnitureAction(v);
  if (f) {
    const was = pose;
    f[1]();
    if (pose !== was && pose) {
      if (was) was.o.g.rotation.x = 0;
      yaw = (pose.o.r * Math.PI) / 2 + Math.PI;
      pitch = pose.bed ? 0.75 : -0.15;
      noise(0.1, 400, 0.3);
    }
    return true;
  }
  if (pose && !aimSwitch() && !isSource(v)) {
    standUp();
    return true;
  }
  return false;
}

const useHint = document.createElement('div'),
  night = document.createElement('div');
useHint.style.cssText = 'position:fixed;left:50%;top:56%;transform:translateX(-50%);color:#fff6e8;font:14px monospace;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap';
night.style.cssText = 'position:fixed;inset:0;background:#0b0820;opacity:0;pointer-events:none;display:flex;align-items:center;justify-content:center;color:#ffd791;font:28px monospace';
night.textContent = 'z z z';
document.body.append(night, useHint);

function interactTick(dt, t) {
  for (const [o, r] of rigs) {
    if (!placed.includes(o)) {
      scene.remove(r.extra);
      rigs.delete(o);
      continue;
    }
    if (r.shell && r.shell.m.parent !== o.g) {
      // модель пересобрана (стыковка соседней мебели): создаём заново
      scene.remove(r.extra);
      const n = makeRig(o);
      n.parts.forEach((d, i) => Object.assign(d, { k: r.parts[i].k, open: r.parts[i].open }));
      continue;
    }
    for (const d of r.parts) d.k = Math.max(0, Math.min(1, d.k + (d.open ? dt : -dt) * 2.5));
    applyRig(r);
  }
  stowTick();
  if (pose && !placed.includes(pose.o)) standUp();
  if (pose) {
    const { o, bed } = pose,
      it = items[o.t],
      q = (o.r * Math.PI) / 2,
      soft = (it.surf || []).find((s) => s[0] === 'soft');
    pose.t += dt;
    const z = bed ? -0.85 : soft ? soft[4] : 0,
      y = bed ? 1.0 : (soft ? soft[1] : 0.42) + 0.62,
      breath = Math.sin(t * (bed ? 1.4 : 2)) * 0.008;
    const to = new T.Vector3(o.x + Math.sin(q) * z, o.y + y + breath, o.z + Math.cos(q) * z);
    // плавно опускаемся на место
    cam.position.lerp(to, Math.min(1, pose.t * 2));
    if (it.n === 'Кресло-качалка') {
      const s = Math.sin(t * 2) * 0.07;
      o.g.rotation.order = 'YXZ';
      o.g.rotation.x = s;
      cam.position.y += s * 0.15;
      cam.rotation.x += s * 0.6;
    }
  }
  // сон: комната медленно темнеет
  night.style.opacity = pose && pose.bed ? Math.max(0, Math.min(0.88, (pose.t - 1.5) / 4)) : 0;
  const f = !aimSwitch() && furnitureAction(aimObject());
  useHint.textContent = f ? 'E: ' + f[0] : pose ? 'E: встать' : '';
}