// Источники света: луна, лампы, тени
const hemi = new T.HemisphereLight('#ffc89a', '#4a2416', 0.22);
scene.add(hemi);
const shade = (l) => {
  l.castShadow = true;
  l.shadow.mapSize.set(512, 512);
  l.shadow.bias = -0.004;
  l.shadow.normalBias = 0.035;
  l.shadow.radius = l.isPointLight ? 28 : 6;
  l.shadow.camera.near = 0.1;
};
const moon = new T.SpotLight('#6f8cff', 1.1, 9, 0.6, 0.8, 1);
moon.position.set(1, 2.5, -3.7);
moon.target.position.set(0.2, 0, -1);
scene.add(moon, moon.target);
const halo = tex(16, (g, n) => {
  const r = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, n, n);
});
const gl = R.getContext(),
  SH = Math.max(
    3,
    Math.min(8, R.capabilities.maxTextures - 8, gl.getParameter(gl.MAX_VARYING_VECTORS) - 8),
  );
const lamps = [...Array(8)].map((_, i) => {
  const l = new T.PointLight('#fff', 0, 6, 2);
  if (i < SH) {
    shade(l);
    l.shadow.autoUpdate = false;
    l.shadow.needsUpdate = true;
  }
  const h = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      transparent: true,
      opacity: 0.22,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  h.scale.set(1.7, 1.7, 1);
  h.visible = false;
  l.add(h);
  scene.add(l);
  return l;
});