// Анимации установки и уборки вещей, пыль и искры
const anims = [],
  bits = [],
  puffGeo = new T.BoxGeometry(0.07, 0.07, 0.07),
  sparkGeo = new T.OctahedronGeometry(0.035);

function burst(x, y, z, n, colors, spread, up, gravity, geo = puffGeo) {
  for (let i = 0; i < n; i++) {
    const m = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, depthWrite: false }),
      ),
      a = (i / n) * Math.PI * 2 + Math.random() * 0.5,
      s = spread * (0.6 + Math.random() * 0.6);
    m.position.set(x + Math.cos(a) * 0.1, y, z + Math.sin(a) * 0.1);
    scene.add(m);
    bits.push({ m, vx: Math.cos(a) * s, vy: up * (0.4 + Math.random()), vz: Math.sin(a) * s, g: gravity, t: 0, life: 0.5 + Math.random() * 0.4 });
  }
}
const landDust = (o) => {
  const [w, d] = size(o.t, o.r);
  burst(o.x, o.y + 0.04, o.z, 14, ['#f2e3cf', '#c9b29a'], Math.max(w, d) * 0.7 + 0.3, 0.35, 0.8);
};
const sparkle = (o) =>
  burst(o.x, o.y + 0.35, o.z, 10, ['#fff6c8', '#ffd27a', '#ffb0a0'], 0.8, 1.2, 1.5, sparkGeo);

function animPlace(o) {
  o.g.scale.setScalar(0.01);
  anims.push({ o, g: o.g, t: 0, dur: 0.5, out: false, wall: isWall(o) || isCeil(o), landed: false });
  sparkle(o);
}
function animRemove(o) {
  // если вещь ещё приземляется, прежняя анимация отменяется
  const i = anims.findIndex((a) => a.g === o.g);
  if (i >= 0) anims.splice(i, 1);
  anims.push({ o, g: o.g, t: 0, dur: 0.38, out: true, wall: isWall(o) || isCeil(o) });
  sparkle(o);
}

function fxTick(dt) {
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i],
      { o, g } = a;
    a.t += dt;
    const p = Math.min(1, a.t / a.dur);
    if (a.out) {
      // лёгкий вдох, затем сжатие и взлёт
      const s = Math.max(0.01, 1 + Math.sin(p * Math.PI) * 0.25 - p * p * p);
      g.scale.set(s, s * (1 + p * 0.3), s);
      if (!a.wall) {
        g.position.y = o.y + p * p * 0.55;
        g.rotation.y = (o.r * Math.PI) / 2 + p * p * 2.5;
      }
      if (p === 1) {
        scene.remove(g);
        burst(o.x, g.position.y, o.z, 8, ['#f2e3cf', '#c9b29a'], 0.7, 0.5, 0.6);
      }
    } else if (a.wall) {
      const k = p - 1,
        s = 1 + 2.7 * k * k * k + 1.7 * k * k;
      g.scale.setScalar(Math.max(0.01, s));
    } else {
      // падение до 55% времени, потом мягкое пружинящее сплющивание
      const fall = Math.min(1, p / 0.55),
        q = Math.max(0, (p - 0.55) / 0.45),
        sq = Math.sin(q * Math.PI * 2) * (1 - q) * 0.18,
        s = 0.6 + 0.4 * fall;
      g.position.y = o.y + (1 - fall * fall) * 0.5;
      g.scale.set(s * (1 + sq), s * (1 - sq), s * (1 + sq));
      if (fall === 1 && !a.landed) {
        a.landed = true;
        landDust(o);
      }
    }
    if (p === 1) {
      if (!a.out) {
        g.scale.setScalar(1);
        g.position.y = o.y;
      }
      // тени ламп обновляются по запросу
      relight();
      anims.splice(i, 1);
    }
  }
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i],
      { m } = b;
    b.t += dt;
    b.vy -= b.g * dt;
    m.position.x += b.vx * dt;
    m.position.y += b.vy * dt;
    m.position.z += b.vz * dt;
    b.vx *= 1 - 3 * dt;
    b.vz *= 1 - 3 * dt;
    m.rotation.x += dt * 5;
    m.rotation.y += dt * 4;
    const k = Math.max(0, 1 - b.t / b.life);
    m.material.opacity = k;
    m.scale.setScalar(0.4 + k * 0.8);
    if (!k) {
      scene.remove(m);
      m.material.dispose();
      bits.splice(i, 1);
    }
  }
}