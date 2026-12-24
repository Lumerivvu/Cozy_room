// Пиксельный свет: освещение считается по «текселям» в мире и ложится ступенями.
// Отключить: убрать подключение этого файла из index.html
{
  const DENSITY = 18, // пикселей света на метр: меньше число — крупнее квадраты
    STEPS = 24; // ступеней яркости: меньше число — резче кольца
  const ch = T.ShaderChunk;
  ch.lights_fragment_begin =
    ch.lights_fragment_begin
      .replace(
        'geometry.position = - vViewPosition;',
        `vec3 pxP = - vViewPosition;
vec3 pxW = pxP * mat3( viewMatrix ) + cameraPosition;
vec3 pxS = ( floor( pxW * ${DENSITY}.0 + 0.001 ) + 0.5 ) / ${DENSITY}.0;
vec3 pxV = ( viewMatrix * vec4( pxS, 1.0 ) ).xyz;
pxV -= normal * dot( pxV - pxP, normal ); // остаёмся на поверхности
vec3 pxD = ( pxV - pxP ) * mat3( viewMatrix );
#ifdef USE_SHADOWMAP
pxSeed = floor( ( pxW.xz + pxW.y ) * ${DENSITY}.0 + 0.001 );
#endif
geometry.position = pxV;`,
      )
      .replace(/vPointShadowCoord\[ i \]/g, '( vPointShadowCoord[ i ] + vec4( pxD, 0.0 ) )');
  // шум теней тоже по текселям, иначе он дробит квадраты
  ch.shadowmap_pars_fragment = ch.shadowmap_pars_fragment
    .replace('vec2 spiral(int i)', 'vec2 pxSeed = vec2(0.);\nvec2 spiral(int i)')
    .replace('dot(gl_FragCoord.xy,', 'dot(pxSeed,');
  ch.lights_fragment_end += `
{ vec3 pxC = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  // ступени только для света: цвет самой поверхности вычитаем, чтобы не портить текстуры
  float pxL = max( dot( pxC, vec3( 0.333 ) ) / max( dot( material.diffuseColor, vec3( 0.333 ) ), 0.001 ), 0.00001 );
  float pxQ = max( floor( sqrt( pxL ) * ${STEPS}.0 + 0.5 ), 0.6 ) / ${STEPS}.0;
  float pxK = pxQ * pxQ / pxL;
  reflectedLight.directDiffuse *= pxK;
  reflectedLight.indirectDiffuse *= pxK; }`;
}