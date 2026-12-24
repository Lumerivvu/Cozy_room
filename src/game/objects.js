// Появление вещей, свет от них, сохранение
function spawn(o) {
  o.g = build(o.t);
  paint(o.g, o.t, o.c);
  o.g.position.set(o.x, o.y, o.z);
  o.g.rotation.y = (o.r * Math.PI) / 2;
  o.g.traverse((m) => {
    if (m.isMesh) {
      m.castShadow =
        !m.material.isMeshBasicMaterial && !['Торшер', 'Лампа', 'Свеча'].includes(items[o.t].n);
      m.receiveShadow = true;
    }
  });
  if (o.off) showPower(o);
  scene.add(o.g);
  placed.push(o);
  relight();
}
// то, что можно включать и выключать: всё со светом, а также гирлянда и ёлка
const isSource = (o) => !!o && (!!items[o.t].light || ['Гирлянда', 'Ёлка'].includes(items[o.t].n));

// светящиеся части: огоньки прячем, стекло и лампочки делаем тусклыми
function showPower(o) {
  o.g.traverse((m) => {
    if (!m.isMesh) return;
    const lit = m.userData.lit || (m.material.isMeshBasicMaterial && m.material);
    if (!lit) return;
    m.userData.lit = lit;
    if (m.name === 'fire' || m.name === 'flame' || m.geometry.parameters.radiusTop === 0)
      m.visible = !o.off;
    else m.material = o.off ? mat('#7a6a62') : lit;
  });
}
function relight() {
  const s = placed.filter((p) => items[p.t].light && !p.off);
  lamps.forEach((l, n) => {
    const p = s[n];
    l.intensity = p ? 0.85 : 0;
    l.shadow.autoUpdate = !!p;
    l.shadow.needsUpdate = true;
    l.children[0].visible = !!p;
    if (p) {
      l.color.set(items[p.t].light);
      l.children[0].material.color.set(items[p.t].light);
      l.position.set(p.x, p.y + items[p.t].ly, p.z);
      if (items[p.t].n === 'Камин') {
        const a = (p.r * Math.PI) / 2;
        l.position.x += Math.sin(a) * 0.8;
        l.position.z += Math.cos(a) * 0.8;
        l.position.x = Math.max(-3.95, Math.min(3.95, l.position.x));
        l.position.z = Math.max(-3.95, Math.min(3.95, l.position.z));
      }
    }
  });
}
function save() {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(placed.map(({ t, r, x, y, z, c, off }) => ({ t, r, x, y, z, c, off }))),
    );
  } catch (e) {}
}