// Помощники для сборки моделей из примитивов
function add(g, geo, c, x, y, z, glow) {
  const m = new T.Mesh(geo, mat(c, glow));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}
const box = (g, w, h, d, c, x, y, z, gl) => add(g, new T.BoxGeometry(w, h, d), c, x, y, z, gl);
const cyl = (g, a, b, h, c, x, y, z, gl) =>
  add(g, new T.CylinderGeometry(a, b, h, 8), c, x, y, z, gl);
const ball = (g, r, c, x, y, z, gl) => add(g, new T.SphereGeometry(r, 7, 5), c, x, y, z, gl);
const legs = (g, w, d, h, c) =>
  [-1, 1].forEach((i) => [-1, 1].forEach((j) => box(g, 0.1, h, 0.1, c, i * w, h / 2, j * d)));
