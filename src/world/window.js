// Батарея, подоконник, изморозь и рама окна
// чугунная батарея и труба
// секции: две колонки и круглые утолщения сверху и снизу
const side = (a, b, h, c, x, y, z) => {
  const m = cyl(room, a, b, h, c, x, y, z);
  m.rotation.z = Math.PI / 2;
  return m;
};
for (let i = 0; i < 13; i++) {
  const x = 0.28 + i * 0.12;
  [-3.935, -3.865].forEach((z) => cyl(room, 0.026, 0.026, 0.44, '#d9c3a5', x, 0.52, z));
  [0.3, 0.74].forEach((y) => side(0.074, 0.074, 0.085, '#d9c3a5', x, y, -3.9));
}
// заглушки, кронштейны, вентиль с красным маховиком
[0.225, 1.775].forEach((x) =>
  [0.3, 0.74].forEach((y) => side(0.042, 0.042, 0.03, '#b89a78', x, y, -3.9)),
);
[0.52, 1.48].forEach((x) => box(room, 0.05, 0.04, 0.12, '#4a3440', x, 0.205, -3.94));
side(0.048, 0.048, 0.12, '#b89a78', -0.18, 0.74, -3.9);
cyl(room, 0.014, 0.014, 0.09, '#b89a78', -0.18, 0.81, -3.9);
cyl(room, 0.055, 0.055, 0.025, '#c25b62', -0.18, 0.865, -3.9);
[0.3, 0.74].forEach((y) => {
  cyl(room, 0.03, 0.03, 2.42, '#d9c3a5', 0.51, y, -3.9).rotation.z = Math.PI / 2;
  ball(room, 0.042, '#d9c3a5', -0.7, y, -3.9);
});
cyl(room, 0.03, 0.03, 3.4, '#d9c3a5', -0.7, 1.7, -3.9);
// подоконник
box(room, 2.5, 0.09, 0.32, '#d9c3a5', 1, 0.95, -3.85); // изморозь: намерзает снизу и по углам каждой створки
[0.46, 1.54].forEach((cx) => {
  const frost = tex(64, (g, n) => {
    const dot = (x, y, al) => {
      g.fillStyle = `rgba(205,225,255,${al})`;
      g.fillRect(x | 0, y | 0, 1, 1);
    };
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const ex = Math.min(x, n - 1 - x) / n,
          ey = Math.min((n - 1 - y) / n, (y / n) * 2.5),
          f = 1 - Math.hypot(ex * 1.6, ey * 1.3) * 3.2;
        if (f > 0 && Math.random() < f * 1.3) dot(x, y, f > 0.55 ? 0.75 : 0.4);
      }
    [
      [0, n - 1, -0.8],
      [n - 1, n - 1, -2.35],
      [0, 0, 0.8],
      [n - 1, 0, 2.35],
    ].forEach(([x0, y0, dir], k) => {
      for (let b = 0; b < 5; b++) {
        let x = x0,
          y = y0,
          d = dir + (b - 2) * 0.32;
        const len = (k < 2 ? 26 : 13) * (0.5 + Math.random() * 0.6);
        for (let i = 0; i < len; i++) {
          x += Math.cos(d);
          y += Math.sin(d);
          d += (Math.random() - 0.5) * 0.2;
          const al = 0.8 * (1 - i / len) + 0.15;
          dot(x, y, al);
          if (i % 4 === 2)
            [-1, 1].forEach((q) => {
              for (let j = 1; j < 4; j++)
                dot(x + Math.cos(d + q) * j, y + Math.sin(d + q) * j, al * 0.7);
            });
        }
      }
    });
  });
  const m = new T.Mesh(
    new T.PlaneGeometry(0.99, 1.55),
    new T.MeshBasicMaterial({
      map: frost,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.position.set(cx, 1.9, -3.95);
  room.add(m);
});
// рама: две створки, средний брус, форточка, ручки
box(room, 0.09, 1.55, 0.07, '#e8dcc4', 1, 1.9, -3.9);
[
  [-0.035, 0.955],
  [1.045, 2.035],
].forEach(([a, b]) => {
  const c = (a + b) / 2,
    w = b - a - 0.11;
  [a + 0.0275, b - 0.0275].forEach((x) => box(room, 0.055, 1.55, 0.045, '#f0e6d2', x, 1.9, -3.91));
  [1.155, 2.25, 2.645].forEach((y) => box(room, w, 0.06, 0.045, '#f0e6d2', c, y, -3.91));
});
// форточка в правой створке
[1.33, 1.75].forEach((x) => box(room, 0.035, 0.335, 0.03, '#d9c3a5', x, 2.4475, -3.89));
[2.2975, 2.5975].forEach((y) => box(room, 0.385, 0.035, 0.03, '#d9c3a5', 1.54, y, -3.89));
[0.93, 1.07].forEach((x) => box(room, 0.022, 0.11, 0.03, '#c9a15a', x, 1.75, -3.862));
box(room, 0.05, 0.022, 0.03, '#c9a15a', 1.72, 2.45, -3.862);
