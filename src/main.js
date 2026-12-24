// Загрузка сохранения и главный цикл
// Старое сохранение (комната 8×8) остаётся нетронутым; переносим его копию в новую
function fitOld(o) {
  const cut = (v, d) => Math.sign(v) * Math.max(0, Math.abs(v) - d);
  o.x = cut(o.x, 1);
  o.z = cut(o.z, 1.5);
  if (items[o.t].on[0] === 'wall') o.y = Math.min(o.y, 2.85 - items[o.t].wh / 2);
  if (items[o.t].on[0] === 'ceil') o.y = CEIL_Y;
  return o;
}
try {
  const now = localStorage.getItem(KEY),
    list = JSON.parse(now || localStorage.getItem('cozyroom-v1') || '[]');
  list.forEach((o) => {
    if (items[o.t]) spawn(now ? o : fitOld(o));
  });
} catch (e) {}

const blocked = (x, z) =>
  Math.abs(x) > 2.7 ||
  Math.abs(z) > 2.2 ||
  placed.some((p) => !items[p.t].flat && !items[p.t].small && !isWall(p) && covers(p, x, z, 0.22));
let last = 0,
  walk = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  const t = ms / 1000;
  const h = (down.KeyD || down.ArrowRight ? 1 : 0) - (down.KeyA || down.ArrowLeft ? 1 : 0),
    v = (down.KeyS || down.ArrowDown ? 1 : 0) - (down.KeyW || down.ArrowUp ? 1 : 0);
  if ((h || v) && pose) standUp();
  if (h || v) {
    const a = yaw;
    let x = h * Math.cos(a) + v * Math.sin(a),
      z = -h * Math.sin(a) + v * Math.cos(a);
    const l = Math.hypot(x, z);
    x /= l;
    z /= l;
    const p = hero.position,
      s = 2.6 * dt;
    if (!blocked(p.x + x * s, p.z)) p.x += x * s;
    if (!blocked(p.x, p.z + z * s)) p.z += z * s;
    walk += dt * 9;
  }
  cam.position.set(hero.position.x, 1.55 + (h || v ? Math.sin(walk) * 0.035 : 0), hero.position.z);
  cam.rotation.set(pitch, yaw, 0);
  interactTick(dt, t);
  cam.updateMatrixWorld();
  if (ghost) {
    const o = target(),
      ok = free(o);
    // призрак плавно скользит к цели и «дышит»
    const k = ghost.userData.fresh ? 1 : 1 - Math.exp(-dt * 22),
      turn = (o.r * Math.PI) / 2 - ghost.rotation.y;
    ghost.userData.fresh = false;
    ghost.position.lerp(new T.Vector3(o.x, o.y + 0.01, o.z), k);
    ghost.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
    ghost.traverse((m) => {
      if (m.isMesh) m.material.opacity = 0.5 + Math.sin(t * 5) * 0.12;
      if (m.isMesh) ok ? m.material.color.copy(m.userData.c) : m.material.color.set('#ff3b4d');
    });
  }
  drawView(t);
  placed.forEach((p) =>
    p.g.children.forEach((m, i) => {
      if (m.name === 'fire') m.scale.y = 1 + Math.sin(t * 9 + i * 2) * 0.2;
    }),
  );
  lamps.forEach((l, i) => {
    if (l.intensity)
      l.intensity = 0.85 + Math.sin(t * 7 + i) * 0.06 + Math.sin(t * 13 + i * 3) * 0.03;
  });
  breakTick(dt);
  fxTick(dt);
  motes.rotation.y = Math.sin(t * 0.05) * 0.15;
  motes.position.y = Math.sin(t * 0.3) * 0.08;
  ambient(t, dt);
  R.setRenderTarget(rt);
  R.render(scene, cam);
  R.setRenderTarget(null);
  R.render(post, pcam);
}
requestAnimationFrame(loop);