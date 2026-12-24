// Выключатель света, плавное освещение, пылинки
// свет
let lightOn = true,
  lightK = 1;
const hint = document.createElement('div');
hint.textContent = 'Клик или E: свет';
hint.style.cssText =
  'position:fixed;left:50%;top:54%;transform:translateX(-50%);text-shadow:2px 2px #000;pointer-events:none;display:none';
document.body.appendChild(hint);
const aimSwitch = () => {
  const r = new T.Raycaster();
  r.setFromCamera({ x: 0, y: 0 }, cam);
  r.far = 3;
  return r.intersectObject(sw, true).length > 0;
};
function toggleLight() {
  lightOn = !lightOn;
  key.rotation.x = lightOn ? 0 : 0.35;
  noise(0.03, 2200, 0.35);
}
function ambient(t, dt) {
  lightK += ((lightOn ? 1 : 0) - lightK) * Math.min(1, dt * 12);
  ceil.intensity = 0.32 * lightK;
  hemi.intensity = 0.11 + 0.03 * lightK;
  bulb.material.color.set('#ffb866').multiplyScalar(0.15 + 0.85 * lightK);
  // лампы и люстра перебивают лунный свет: чем ближе к окну, тем слабее блик
  let wash = 0.25 * lightK;
  for (const l of lamps)
    if (l.intensity)
      wash += Math.max(
        0,
        1 -
          Math.min(
            l.position.distanceTo(moon.position),
            l.position.distanceTo(moon.target.position),
          ) /
            6,
      );
  moon.intensity = 1.1 * Math.max(0, 1 - 1.5 * wash);
  const sw_ = aimSwitch(),
    v = sw_ ? null : aimObject();
  hint.textContent = sw_ ? 'Клик или E: свет' : v && v.off ? 'E: включить' : 'E: выключить';
  hint.style.display = sw_ || isSource(v) ? 'block' : 'none';
}
// окно и дверь придвигаем вместе с дальней и ближней стенами
room.children.forEach((o) => {
  if (o.position.z < -3.5) o.position.z += 1.5;
  else if (o.position.z > 3.5) o.position.z -= 1.5;
});
world.position.z = 1.5;
moon.position.z += 1.5;
room.traverse((m) => {
  if (m.isMesh) m.receiveShadow = true;
});
const dust = new T.BufferGeometry();
dust.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [...Array(450)].map((_, i) => (i % 3 === 1 ? Math.random() * 3 : Math.random() * 5 - 2.5)),
    3,
  ),
);
const motes = new T.Points(
  dust,
  new T.PointsMaterial({
    color: '#ffd9a0',
    size: 0.014,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  }),
);
scene.add(motes);