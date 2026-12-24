// Материалы и PS1-дрожание вершин
const WOOD = ['#7b4b3a', '#a86f45', '#80512f', '#b47c4c', '#6d4434', '#8a5940'],
  FABRIC = ['#c25b62', '#5f8a76', '#547b69', '#476a5a', '#e8b45c', '#f2e3cf', '#fff6e8', '#8e4a5e'];
// материалы с PS1-дрожанием вершин
const cache = {};
function mat(c, glow) {
  const k = c + (glow ? 'g' : '');
  if (cache[k]) return cache[k];
  const m = glow
    ? new T.MeshBasicMaterial({ color: c, fog: false })
    : new T.MeshPhongMaterial({
        color: c === 'rug' ? '#ffffff' : c,
        map:
          c === 'rug'
            ? rugTex
            : WOOD.includes(c)
              ? timber
              : FABRIC.includes(c)
                ? weave
                : c === '#9a6258'
                  ? brick
                  : cloth,
        flatShading: true,
        fog: false,
        shininess: 8,
        specular: 0x120c08,
      });
  if (!glow && c !== 'rug') m.color.offsetHSL(0, -0.07, FABRIC.includes(c) ? 0.04 : 0);
  m.color.convertSRGBToLinear();
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvec2 sn=vec2(280.,190.);gl_Position.xy=floor(gl_Position.xy/gl_Position.w*sn+.5)/sn*gl_Position.w;',
    );
  };
  return (cache[k] = m);
}
