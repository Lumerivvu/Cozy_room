// Процедурные пиксельные текстуры
function tex(n, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  draw(c.getContext('2d'), n);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.magFilter = T.NearestFilter;
  return t;
}
function grain(g, n, k, a) {
  for (let i = 0; i < k; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(255,240,220,${a})` : `rgba(60,30,20,${a})`;
    g.fillRect((Math.random() * n) | 0, (Math.random() * n) | 0, 2, 1);
  }
}
const cloth = tex(64, (g, n) => {
  g.fillStyle = '#f6f2ee';
  g.fillRect(0, 0, n, n);
  grain(g, n, 900, 0.12);
});
const speck = (g, n, k, c, w = 1, h = 1) => {
  g.fillStyle = c;
  for (let i = 0; i < k; i++) g.fillRect((Math.random() * n) | 0, (Math.random() * n) | 0, w, h);
};
const fibers = (g, x0, w, n, k) => {
  for (let i = 0; i < k; i++) {
    const x = x0 + Math.random() * w,
      p = Math.random() * 9,
      y0 = Math.random() * n,
      l = 15 + Math.random() * 60;
    g.fillStyle = Math.random() < 0.65 ? 'rgba(45,22,10,.22)' : 'rgba(255,225,190,.13)';
    for (let y = 0; y < l; y++)
      g.fillRect((x + Math.sin(y * 0.07 + p) * 1.6) | 0, (y0 + y) % n | 0, 1, 1);
  }
};
const timber = tex(128, (g, n) => {
  g.fillStyle = '#e4dcd4';
  g.fillRect(0, 0, n, n);
  fibers(g, 0, n, n, 130);
  speck(g, n, 700, 'rgba(50,25,10,.18)');
});
const weave = tex(128, (g, n) => {
  g.fillStyle = '#e6e2dd';
  g.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 2)
    for (let x = ((y / 2) % 2) * 2; x < n; x += 4) {
      g.fillStyle = 'rgba(40,25,30,.2)';
      g.fillRect(x, y, 2, 2);
    }
  speck(g, n, 900, 'rgba(255,255,255,.35)');
  speck(g, n, 500, 'rgba(40,20,20,.22)', 3, 1);
});
const brick = tex(128, (g, n) => {
  g.fillStyle = '#d8d0c4';
  g.fillRect(0, 0, n, n);
  for (let r = 0; r < 8; r++)
    for (let i = -1; i < 4; i++) {
      const v = (150 + Math.random() * 90) | 0;
      g.fillStyle = `rgb(${v},${(v * 0.82) | 0},${(v * 0.74) | 0})`;
      g.fillRect(i * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
    }
  speck(g, n, 1500, 'rgba(40,20,15,.3)', 2, 1);
});
const rugTex = tex(128, (g, n) => {
  const r = (i, c) => {
    g.fillStyle = c;
    g.fillRect(i, i, n - i * 2, n - i * 2);
  };
  r(0, '#5e2a2c');
  r(5, '#b59a72');
  r(8, '#33394a');
  r(17, '#b59a72');
  r(19, '#6e3032');
  for (let y = 28; y < 100; y += 12)
    for (let x = 28; x < 100; x += 12) {
      g.fillStyle = (x + y) % 24 ? '#a9825a' : '#33394a';
      g.fillRect(x - 1, y - 3, 3, 7);
      g.fillRect(x - 3, y - 1, 7, 3);
    }
  for (let k = 0; k < 7; k++) {
    g.fillStyle = k % 2 ? '#33394a' : '#b59a72';
    const a = 22 - k * 3;
    for (let y = -a; y <= a; y++) {
      const w = a - Math.abs(y);
      g.fillRect(64 - w, 64 + y, w * 2, 1);
    }
  }
  speck(g, n, 3000, 'rgba(20,8,8,.28)');
  speck(g, n, 1200, 'rgba(255,230,200,.2)');
});
