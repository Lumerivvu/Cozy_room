// Пиксельный постэффект и изменение размера окна
const rt = new T.WebGLRenderTarget(4, 4, {
  minFilter: T.NearestFilter,
  magFilter: T.NearestFilter,
});
rt.texture.encoding = T.sRGBEncoding;
const post = new T.Scene(),
  pcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
post.add(
  new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { map: { value: rt.texture } },
      depthTest: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'uniform sampler2D map;varying vec2 v;float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}void main(){float d=b2(.5*gl_FragCoord.xy)*.25+b2(gl_FragCoord.xy);gl_FragColor=vec4(floor(texture2D(map,v).rgb*40.+d)/40.,1.);}',
    }),
  ),
);
function resize() {
  const w = innerWidth,
    h = innerHeight,
    s = Math.max(2, Math.round(h / 360));
  R.setSize(w / s, h / s, false);
  rt.setSize(Math.floor(w / s), Math.floor(h / s));
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
