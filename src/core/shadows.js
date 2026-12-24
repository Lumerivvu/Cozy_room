// Мягкие тени: подмена шейдерного куска three.js
// мягкие тени: 16 выборок по спирали, повёрнутой шумом в каждом пикселе; shadow.radius задаёт ширину размытия
{
  const ch = T.ShaderChunk,
    k = 'shadowmap_pars_fragment',
    end = ch[k].lastIndexOf('#endif');
  ch[k] =
    ch[k]
      .slice(0, end)
      .replace('float getShadow(', 'float getShadowHard(')
      .replace('float getPointShadow(', 'float getPointShadowHard(') +
    `
vec2 spiral(int i){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float r=sqrt((float(i)+.5)/16.),a=float(i)*2.399963+n*6.283185;return r*vec2(cos(a),sin(a));}
float getShadow(sampler2D map,vec2 size,float bias,float radius,vec4 c){
 c.xyz/=c.w;c.z+=bias;
 if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.;
 float s=0.;for(int i=0;i<16;i++)s+=texture2DCompare(map,c.xy+spiral(i)*radius/size,c.z);
 return s/16.;}
float getPointShadow(sampler2D map,vec2 size,float bias,float radius,vec4 c,float near,float far){
 float texel=1./(size.y*2.),dp=(length(c.xyz)-near)/(far-near)+bias;
 if(dp>1.)return 1.;
 vec3 d=normalize(c.xyz),u=normalize(cross(d,abs(d.y)<.99?vec3(0.,1.,0.):vec3(1.,0.,0.))),v=cross(d,u);
 float s=0.;for(int i=0;i<16;i++){vec2 o=spiral(i)*radius*texel;s+=texture2DCompare(map,cubeToUV(normalize(d+u*o.x+v*o.y),texel),dp);}
 return s/16.;}
#endif` +
    ch[k].slice(end + 6);
}
