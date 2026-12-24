// Правила расстановки: прицел, поверхности, коллизии
const SILL = { k: 'top', x: 1, y: 0.995, z: -2.34, w: 2.5, d: 0.32 };
const isWall = (o) => items[o.t].on[0] === 'wall';
const isCeil = (o) => items[o.t].on[0] === 'ceil';
const CEIL_Y = 2.9;
function surfaces() {
  const a = [SILL];
  for (const p of placed)
    for (const [k, y, w, d, off] of items[p.t].surf || []) {
      const q = (p.r * Math.PI) / 2;
      a.push({
        k,
        y: isWall(p) ? p.y + y : y,
        x: p.x + Math.sin(q) * off,
        z: p.z + Math.cos(q) * off,
        w: p.r % 1 ? Math.min(w, d) : p.r % 2 ? d : w,
        d: p.r % 1 ? Math.min(w, d) : p.r % 2 ? w : d,
        host: p,
      });
    }
  return a.concat(innerSurfaces());
}
const inside = (f, x, z, m = 0.05) =>
  Math.abs(x - f.x) <= f.w / 2 + m && Math.abs(z - f.z) <= f.d / 2 + m;
// участки стен, занятые окном с батареей, дверью и выключателем: [стена, u0, u1, y0, y1]
const BUSY = [
  [0, -0.8, 2.3, 0, 2.75],
  [2, -2.25, -0.75, 0, 2.62],
  [2, -0.68, -0.42, 1.2, 1.5],
];
function size(t, r) {
  const i = items[t];
  if (freeMode && i.fp) return [i.fp, i.fp];
  // по диагонали берём общий габарит
  if (r % 1) return [(i.w + i.d) * 0.7, (i.w + i.d) * 0.7];
  return r % 2 ? [i.d, i.w] : [i.w, i.d];
}
function build(t) {
  const g = new T.Group();
  items[t].make(g);
  return g;
}
const covers = (o, x, z, pad = 0) => {
  const [w, d] = size(o.t, o.r);
  return Math.abs(x - o.x) < w / 2 + pad && Math.abs(z - o.z) < d / 2 + pad;
};
const hit = (a, b) => {
  const [w, d] = size(a.t, a.r),
    [W, D] = size(b.t, b.r);
  return Math.abs(a.x - b.x) < (w + W) / 2 - 0.01 && Math.abs(a.z - b.z) < (d + D) / 2 - 0.01;
};
function aim(y) {
  const d = cam.getWorldDirection(new T.Vector3()),
    k =
      d.y < -0.05
        ? Math.min(4, Math.max(0.8, ((y - cam.position.y) / d.y) * Math.hypot(d.x, d.z)))
        : 3,
    l = Math.hypot(d.x, d.z) || 1;
  return [cam.position.x + (d.x / l) * k, cam.position.z + (d.z / l) * k];
}
function target() {
  const it = items[sel],
    O = cam.position,
    D = cam.getWorldDirection(new T.Vector3());
  if (it.on[0] === 'wall') {
    let best;
    [
      ['z', -2.48],
      ['x', -2.98],
      ['z', 2.48],
      ['x', 2.98],
    ].forEach(([ax, v], r) => {
      const t = (v - O[ax]) / D[ax];
      if (t > 0 && (!best || t < best.t)) best = { t, r, ax, v };
    });
    const { t, r, ax, v } = best,
      along = ax === 'z' ? 'x' : 'z',
      u = clamp(tidy(O[along] + D[along] * t), (along === 'x' ? -2.95 : -2.45) + it.ww / 2, (along === 'x' ? 2.95 : 2.45) - it.ww / 2),
      y = clamp(tidy(O.y + D.y * t), it.wh / 2 + 0.2, 2.85 - it.wh / 2);
    return { t: sel, r, x: ax === 'z' ? u : v, y, z: ax === 'z' ? v : u };
  }
  if (it.on[0] === 'ceil') {
    // точка на потолке под прицелом; если смотрим не вверх, берём место впереди
    const flat = Math.hypot(D.x, D.z) || 1,
      k = D.y > 0.05 ? Math.min(4.5, ((CEIL_Y - O.y) / D.y) * flat) : 2,
      cut = Math.min(it.fp, 1) / 2,
      at = (v, h) => clamp(tidy(v), cut - h, h - cut);
    return { t: sel, r: rot, x: at(O.x + (D.x / flat) * k, 3), y: CEIL_Y, z: at(O.z + (D.z / flat) * k, 2.5) };
  }
  let hitS;
  for (const f of surfaces()) {
    if (!it.on.includes(f.k)) continue;
    const t = (f.y - O.y) / D.y,
      x = O.x + D.x * t,
      z = O.z + D.z * t;
    if (t > 0 && t < 4.5 && inside(f, x, z, 0.1) && (!hitS || t < hitS.t)) hitS = { t, f, x, z };
  }
  if (hitS) {
    const { f, x, z } = hitS,
      e = (it.fp || 0.4) / 2,
      fit = (v, c, w) => (w / 2 > e ? clamp(tidy(v), c - w / 2 + e, c + w / 2 - e) : c);
    return { t: sel, r: rot, x: fit(x, f.x, f.w), y: f.y, z: fit(z, f.z, f.d) };
  }
  return floorTarget();
}
function floorTarget() {
  const [w, d] = sel < 0 ? [1, 1] : size(sel, rot);
  const snap = (p, s, h) =>
    clamp(freeMode ? tidy(p) : Math.round(p + h - s / 2) - h + s / 2, s / 2 - h, h - s / 2);
  const at = ([x, z], y) => ({ t: sel, r: rot, x: snap(x, w, 3), z: snap(z, d, 2.5), y });
  return at(aim(0), 0);
}
function free(o) {
  const i = items[o.t];
  if (isWall(o)) {
    const u = o.r % 2 ? o.z : o.x,
      hitR = (a, b, c, d) =>
        u + i.ww / 2 > a && u - i.ww / 2 < b && o.y + i.wh / 2 > c && o.y - i.wh / 2 < d;
    if (BUSY.some(([r, ...q]) => r === o.r && hitR(...q))) return false;
    return !placed.some((p) => {
      if (!isWall(p) || p.r !== o.r) return false;
      const j = items[p.t],
        v = p.r % 2 ? p.z : p.x;
      return hitR(v - j.ww / 2, v + j.ww / 2, p.y - j.wh / 2, p.y + j.wh / 2);
    });
  }
  if (isCeil(o))
    // центр занят люстрой; подвесные вещи не должны пересекаться друг с другом
    return (
      Math.hypot(o.x, o.z) > 0.36 + Math.min(i.fp, 0.7) / 2 &&
      !placed.some((p) => isCeil(p) && Math.hypot(p.x - o.x, p.z - o.z) < (i.fp + items[p.t].fp) * 0.4)
    );
  if (o.y === 0 && !i.on.includes('floor')) return false;
  if (o.y > 0)
    return !placed.some(
      (p) =>
        !isWall(p) &&
        Math.abs(p.y - o.y) < 0.2 &&
        items[p.t].fp &&
        Math.hypot((p.g ? p.g.position.x : p.x) - o.x, (p.g ? p.g.position.z : p.z) - o.z) < (i.fp + items[p.t].fp) * 0.4,
    );
  if (!i.flat && !i.small && covers(o, hero.position.x, hero.position.z, 0.25)) return false;
  return !placed.some((p) => {
    const j = items[p.t];
    if (isWall(p) || p.y > 0 || !hit(o, p)) return false;
    if (i.flat || j.flat) return i.flat && j.flat;
    return true;
  });
}