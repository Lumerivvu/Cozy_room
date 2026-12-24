// Пол, стены, плинтусы, оконный проём
// комната
const room = new T.Group();
scene.add(room);
box(room, 6.4, 0.4, 5.4, '#5a3a30', 0, -0.22, 0);
const wood = tex(
  256,
  (g, n) => {
    for (let i = 0; i < 10; i++) {
      const x = (i * 25.6) | 0;
      for (let y = -((i * 67) % 128); y < n; y += 128) {
        const v = (Math.random() * 18) | 0;
        g.fillStyle = `rgb(${112 + v},${(78 + v * 0.8) | 0},${(56 + v * 0.6) | 0})`;
        g.fillRect(x, y, 26, 128);
        g.fillStyle = '#2c1a12';
        g.fillRect(x, y, 26, 1);
        g.fillRect(x + 3, y + 4, 1, 1);
        g.fillRect(x + 21, y + 4, 1, 1);
      }
      fibers(g, x + 2, 22, n, 26);
      if (i % 3 === 0) {
        const ky = (i * 53) % 240;
        g.fillStyle = 'rgba(40,20,10,.55)';
        g.fillRect(x + 9, ky, 6, 4);
        g.fillRect(x + 10, ky - 2, 4, 8);
      }
      g.fillStyle = '#2c1a12';
      g.fillRect(x, 0, 1, n);
    }
    speck(g, n, 3000, 'rgba(30,15,8,.22)');
    speck(g, n, 900, 'rgba(255,225,190,.12)', 3, 1);
  },
  2,
  2,
);
const floor = box(room, 6, 0.04, 5, '#fff', 0, -0.02, 0);
floor.geometry = new T.BoxGeometry(6, 0.04, 5, 22, 1, 22);
floor.material = new T.MeshPhongMaterial({ specular: 0, map: wood, fog: false });
const paper = tex(
  128,
  (g, n) => {
    g.fillStyle = '#96796c';
    g.fillRect(0, 0, n, n);
    for (let x = 0; x < n; x += 32) {
      g.fillStyle = '#8d7065';
      g.fillRect(x, 0, 14, n);
      g.fillStyle = '#a88e7a';
      g.fillRect(x + 14, 0, 1, n);
      g.fillRect(x + 31, 0, 1, n);
    }
    for (let y = 0; y < n; y += 32)
      for (let x = 23; x < n; x += 32) {
        g.fillStyle = '#6f5a4e';
        g.fillRect(x, y + 6, 1, 18);
        [
          [-4, 9],
          [2, 9],
          [-5, 15],
          [3, 15],
        ].forEach(([a, b]) => g.fillRect(x + a, y + b, 3, 2));
        g.fillRect(x - 2, y + 11, 5, 1);
        g.fillStyle = '#b39a80';
        g.fillRect(x - 1, y + 4, 3, 3);
      }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(70,45,30,.06)';
      g.fillRect(
        Math.random() * n,
        Math.random() * n,
        10 + Math.random() * 30,
        8 + Math.random() * 20,
      );
    }
    speck(g, n, 2200, 'rgba(40,25,18,.2)');
    speck(g, n, 900, 'rgba(255,235,210,.14)');
  },
  5,
  2,
);
const wallMat = new T.MeshPhongMaterial({ map: paper, fog: false, shininess: 0 });
const wall = (w, d, x, z) => {
  box(room, w, 3.1, d, '#fff', x, 1.35, z).material = wallMat;
};
[
  [-3.2, -0.025, -0.2, 2.9],
  [2.025, 3.2, -0.2, 2.9],
  [-0.025, 2.025, -0.2, 1.125],
  [-0.025, 2.025, 2.675, 2.9],
].forEach(([a, b, c, d]) => {
  const m = box(room, b - a, d - c, 0.2, '#fff', (a + b) / 2, (c + d) / 2, -4.1);
  m.material = wallMat;
  const p = m.geometry.attributes.position,
    u = m.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++)
    u.setXY(i, (p.getX(i) + m.position.x + 3.2) / 6.4, (p.getY(i) + m.position.y + 0.2) / 3.1);
});
// профильные плинтусы: пол и потолок, в углах стык под 45°
const skirt = [
  [0, 0],
  [0.055, 0],
  [0.055, 0.16],
  [0.025, 0.2],
  [0, 0.2],
];
const crown = [
  [0, 2.74],
  [0.1, 2.86],
  [0.1, 2.9],
  [0, 2.9],
];
function trim(prof, c, x, z, ry, len, m0 = 1, m1 = 1) {
  const geo = new T.ExtrudeGeometry(new T.Shape(prof.map((q) => new T.Vector2(...q))), {
      depth: len,
      bevelEnabled: false,
    }),
    a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const d = a.getX(i);
    if (a.getZ(i) < len / 2) {
      if (m0) a.setZ(i, d);
    } else if (m1) a.setZ(i, len - d);
  }
  geo.computeVertexNormals();
  add(room, geo, c, x, 0, z).rotation.y = ry;
}
[
  [-3, -2.5, 0, 6],
  [3, 2.5, Math.PI, 6],
  [3, -2.5, -Math.PI / 2, 5],
].forEach(([x, z, r, len]) => {
  trim(skirt, '#6d4434', x, z, r, len);
  trim(crown, '#6d4434', x, z, r, len);
});
trim(crown, '#6d4434', -3, 2.5, Math.PI / 2, 5);
trim(skirt, '#6d4434', -3, 2.5, Math.PI / 2, 0.75, 1, 0);
trim(skirt, '#6d4434', -0.75, 2.5, Math.PI / 2, 3.75, 0, 1);
wall(0.2, 5.4, -3.1, 0);
[
  [2.3, 0.11, 1, 2.73],
  [2.3, 0.11, 1, 1.07],
  [0.11, 1.55, -0.09, 1.9],
  [0.11, 1.55, 2.09, 1.9],
].forEach(([w, h, x, y]) => box(room, w, h, 0.34, '#e8dcc4', x, y, -4.03));
