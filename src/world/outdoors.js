// Вид за окном: небо, дома, вышки, туман, метель
// настоящий пейзаж за окном: свой неосвещаемый мир позади стены
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const flat = (c) =>
  new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear(), toneMapped: false });
const world = new T.Group();
world.position.y = 0.75;
scene.add(world);
const out = (geo, m, x, y, z) => {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  world.add(o);
  return o;
};
scene.fog = new T.Fog('#394057', 1, 27);
const skyTex = tex(256, (g, n) => {
  const r = g.createLinearGradient(0, 0, 0, n);
  [
    [0, '#121728'],
    [0.3, '#252c42'],
    [0.46, '#394057'],
    [1, '#394057'],
  ].forEach((a) => r.addColorStop(...a));
  g.fillStyle = r;
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * n,
      y = 30 + rnd() * 95,
      w = 8 + rnd() * 26;
    g.fillStyle = rnd() < 0.6 ? 'rgba(20,26,40,.07)' : 'rgba(140,150,175,.05)';
    for (let k = -1; k < 2; k++) {
      g.beginPath();
      g.ellipse(x + k * n, y, w, w * 0.28, 0, 0, 7);
      g.fill();
    }
  }
});
const skyMat = new T.MeshBasicMaterial({
  map: skyTex,
  side: T.BackSide,
  toneMapped: false,
  fog: false,
});
out(new T.SphereGeometry(70, 24, 24), skyMat, 0, 0, 0);
const GY = -16; // высокий этаж: низ домов теряется в тумане
const panel = (cols, floors, base) => {
  const c = document.createElement('canvas');
  c.width = cols * 24;
  c.height = floors * 24;
  const g = c.getContext('2d');
  const px = (col, x, y, w, h) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  px(base, 0, 0, c.width, c.height);
  for (let y = 0; y < floors; y++)
    for (let x = 0; x < cols; x++) {
      const X = x * 24,
        Y = y * 24;
      px('rgba(20,24,34,.35)', X, Y, 24, 1);
      px('rgba(20,24,34,.25)', X, Y, 1, 24);
      const r = rnd(),
        lit = r < 0.42;
      px(
        lit ? ['#ffc46e', '#ffd998', '#f0a860', '#b8d4e8'][(rnd() * 4) | 0] : '#242c3e',
        X + 5,
        Y + 6,
        14,
        12,
      );
      px(lit ? '#6a4830' : '#56627a', X + 11, Y + 6, 1, 12);
      px('#b9c2d6', X + 4, Y + 18, 16, 2);
      if (x % 4 === 2) {
        px('#4a5266', X + 2, Y + 14, 20, 8);
        px('#c3cce0', X + 2, Y + 13, 20, 2);
      } else if (r > 0.9) px('#8a90a0', X + 19, Y + 12, 4, 4);
    }
  for (let k = 0; k < cols * floors * 6; k++)
    px('rgba(30,30,40,.12)', rnd() * c.width, rnd() * c.height, 2, 3);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.magFilter = T.NearestFilter;
  return t;
};
const block = (x, z, cols, floors, base, ry = 0) => {
  const w = cols * 0.8,
    h = floors * 1.05,
    side = flat('#2b3146'),
    face = new T.MeshBasicMaterial({
      map: panel(cols, floors, base),
      color: '#c4c8d4',
      toneMapped: false,
    });
  const b = out(
    new T.BoxGeometry(w, h, 2.5),
    [side, side, flat('#737d9b'), side, face, side],
    x,
    GY + h / 2,
    z,
  );
  b.rotation.y = ry;
  const roof = out(new T.BoxGeometry(w + 0.15, 0.2, 2.65), flat('#7d87a5'), x, GY + h + 0.1, z);
  roof.rotation.y = ry;
  for (let k = 1; k < cols; k += 5)
    out(
      new T.BoxGeometry(0.8, 0.6, 0.8),
      flat('#363c52'),
      x - w / 2 + k * 0.8,
      GY + h + 0.45,
      z - 0.3,
    );
};
block(1, -18, 12, 18, '#5b6074');
block(-10, -19, 9, 17, '#655c60', 0.5);
block(12, -23, 10, 19, '#596270', -0.4);
block(-6, -33, 14, 21, '#4f5972');
block(9, -35, 12, 22, '#60586a');
block(24, -30, 8, 18, '#5b6074', -0.6);
// телевышки далеко за домами: бледные силуэты с красными огнями
const steel = new T.LineBasicMaterial({
    color: new T.Color('#323b52').convertSRGBToLinear(),
    fog: false,
    toneMapped: false,
  }),
  beacons = [];
[
  [-7, -44, 30, '#222940'],
  [5, -57, 32, '#272e44'],
  [15, -49, 28, '#252c42'],
].forEach(([x, z, h, col]) => {
  const mine = steel.clone();
  mine.color.set(col).convertSRGBToLinear();
  const a = [],
    N = 12,
    P = (k, i) => {
      const w = 1.7 * (1 - k / N) + 0.18;
      return [x + (i % 3 ? w : -w), GY + (h * k) / N, z + (i > 1 ? w : -w) * 0.3];
    };
  for (let k = 0; k < N; k++)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      a.push(
        ...P(k, i),
        ...P(k + 1, i),
        ...P(k + 1, i),
        ...P(k + 1, j),
        ...P(k, i),
        ...P(k + 1, j),
      );
    }
  a.push(x, GY + h, z, x, GY + h + 2.5, z);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  world.add(new T.LineSegments(g, mine));
  [-0.45, 0.45].forEach((d) =>
    out(
      new T.BoxGeometry(0.3, 0.8, 0.2),
      new T.MeshBasicMaterial({ color: mine.color, fog: false, toneMapped: false }),
      x + d,
      GY + h - 1.2,
      z + 0.3,
    ),
  );
  [h + 2.5, h * 0.8].forEach((y) =>
    beacons.push(
      out(
        new T.SphereGeometry(0.11, 6, 4),
        new T.MeshBasicMaterial({ color: '#ff2a1d', fog: false, toneMapped: false }),
        x,
        GY + y,
        z + 0.6,
      ),
    ),
  );
});
// клочья тумана
const puff = tex(64, (g, n) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, n, n);
});
const mist = [...Array(60)].map((_, i) => {
  const m = new T.Sprite(
    new T.SpriteMaterial({
      map: puff,
      color: '#4c546c',
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.scale.set(6 + rnd() * 5, 1.3 + rnd(), 1);
  m.position.set(-12 + rnd() * 28, -9 + rnd() * 11, -7 - rnd() * 20);
  world.add(m);
  return m;
});
// ночь за окном: чем меньше NIGHT, тем темнее; горящие окна и маяки остаются яркими
const NIGHT = 0.32;
scene.fog.color.multiplyScalar(NIGHT + 0.1);
{
  const done = new Set();
  world.traverse((o) =>
    [].concat(o.material || []).forEach((m) => {
      if (done.has(m) || beacons.includes(o)) return;
      done.add(m);
      m.color.multiplyScalar(o.isSprite || !m.map || m === skyMat ? NIGHT : NIGHT + 0.3);
    }),
  );
}
// метель
const pts = (a, c, sz) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3));
  const p = new T.Points(g, new T.PointsMaterial({ color: c, size: sz, toneMapped: false }));
  world.add(p);
  return p;
};
const flakes = (n, sz, o) => {
  const a = [];
  for (let i = 0; i < n; i++) a.push(-4 + rnd() * 12, -0.5 + rnd() * 6, -4.4 - rnd() * 9);
  const p = pts(a, '#b4bedb', sz);
  world.remove(p);
  p.position.z = 1.5;
  scene.add(p);
  p.material.fog = false;
  p.material.transparent = true;
  p.material.opacity = o;
  p.frustumCulled = false;
  return p;
};
const snow = [flakes(2600, 0.028, 0.8), flakes(550, 0.05, 0.9)];
let prev = 0;
function drawView(t) {
  beacons.forEach((b, i) => (b.visible = (t * 0.7 + (i >> 1) * 0.33) % 1 < 0.55));
  const dt = Math.min(0.05, t - prev);
  prev = t;
  const gust = 0.7 + Math.sin(t * 0.37) * 0.5 + Math.sin(t * 1.3) * 0.2;
  snow.forEach((p, k) => {
    const a = p.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let x = a.getX(i) + dt * (gust * (1 + k * 0.5) + Math.sin(t * 2 + i) * 0.3),
        y = a.getY(i) - dt * (0.5 + (i % 5) * 0.12 + k * 0.25);
      if (y < -0.5) y += 6;
      if (x > 8) x -= 12;
      a.setXY(i, x, y);
    }
    a.needsUpdate = true;
  });
  mist.forEach((m, i) => {
    m.position.x += dt * (0.3 + (i % 3) * 0.15);
    if (m.position.x > 18) m.position.x = -14;
  });
}
