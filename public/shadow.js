/* 실제 같은 그림자: 물체에 가까운 곳은 또렷하고 멀어질수록 흐려진다. 렌즈가 클수록 더 흐리다(settings.js의 LENS).
   three.js의 그림자 계산(getShadow)을 바꿔 끼운다. shadowRadius가 0보다 크면 새 방법, 아니면 원래의 가벼운 방법을 쓴다 */
import * as THREE from 'three';
import { LENS, FADE, PLAN } from './settings.js';
import { hub, plan } from './core.js';
import { phone } from './kit.js';

// 무대의 범위. 이 안에 든 것(무대 바닥과 벽, 앞면, 그 위의 배우와 물건)에만 그림자를 만들고 받는다. 객석, 뒤쪽 벽, 조명실, 바깥은 빛만 받는다(theater.js의 lighten)
export const zone = (() => { const G = plan(PLAN); return { x: G.w / 2 + .3, z0: -G.d / 2 - .3, z1: G.d / 2 + .5 }; })();
const NEAR = .2, FAR = 40, NAME = 'float getShadow(', CHUNK = 'shadowmap_pars_fragment', old = THREE.ShaderChunk[CHUNK], from = old.indexOf(NAME), to = old.indexOf('vec2 cubeToUV');
/* 1) 빛을 막는 것이 얼마나 앞에 있는지 몇 군데 재 보고  2) 그 거리와 렌즈 크기로 흐린 폭을 정한 다음  3) 그 폭 안에서 빛이 얼마나 들어오는지 센다.
   길이는 모두 미터. 표면이 스스로를 가려 얼룩지지 않도록, 표면이 기운 만큼 비교하는 깊이도 기울인다 */
const SOFT = `
  #if NUM_SPOT_LIGHT_SHADOWS > 6
    #define LOOK 8
    #define FEEL 10
  #else
    #define LOOK 10
    #define FEEL 16
  #endif
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    if ( shadowRadius <= 0.0 ) return getShadowLight( shadowMap, shadowMapSize, shadowBias, 1.0, shadowCoord );
    #ifdef TREAD
      shadowRadius *= 3.0; // 계단: 여러 조명이 만든 무대 모서리 그림자가 네모난 얼룩으로 겹쳐 보이지 않게 경계를 더 풀어 준다
    #endif
    float z = shadowCoord.w, w = 1.0 / z; vec2 p = shadowCoord.xy * w, dx = dFdx( p ), dy = dFdy( p ), dw = vec2( dFdx( w ), dFdy( w ) );
    if ( z <= 0.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 ) return 1.0;
    float det = dx.x * dy.y - dx.y * dy.x; vec2 tilt = abs( det ) > 1e-14 ? vec2( dw.x * dy.y - dw.y * dx.y, dx.x * dw.y - dy.x * dw.x ) / det : vec2( 0.0 ); tilt *= min( 1.0, 3.0 * w / max( length( tilt ), 1e-6 ) );
    // 그림자 그림에 적힌 깊이는 1/거리에 비례한다. 그래서 비교할 깊이(edge)도 나누기 없이 구한다. 0.03은 스스로를 가리지 않게 봐주는 3cm
    const float A = ${(FAR / (FAR - NEAR)).toFixed(8)}, B = ${(NEAR * FAR / (FAR - NEAR)).toFixed(8)}; const mat2 TURN = mat2( -0.73736888, 0.67549029, -0.67549029, -0.73736888 );
    float edge = A - B * ( w + 0.03 * w * w ); tilt *= - B;
    float spin = 6.2832 * fract( 52.98 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) ), front = max( z * 0.4, z - 3.5 ), wide = shadowRadius * ( z - front ) * w / front, sum = 0.0, count = 0.0; vec2 ray = vec2( cos( spin ), sin( spin ) );
    for ( int i = 0; i < LOOK; i ++ ) { vec2 o = ray * sqrt( ( float( i ) + 0.5 ) / float( LOOK ) ) * wide; ray = TURN * ray; float d = unpackRGBAToDepth( textureLod( shadowMap, p + o, 0.0 ) ); if ( d < edge + dot( tilt, o ) ) { sum += d; count += 1.0; } }
    if ( count < 0.5 ) return 1.0; if ( count > float( LOOK ) - 0.5 ) return 0.0;
    float block = B / ( A - sum / count ), blur = max( shadowRadius * ( z - block ) * w / block, 1.2 / shadowMapSize.x ), lit = 0.0;
    for ( int i = 0; i < FEEL; i ++ ) { vec2 o = ray * sqrt( ( float( i ) + 0.5 ) / float( FEEL ) ) * blur; ray = TURN * ray; lit += step( edge + dot( tilt, o ), unpackRGBAToDepth( textureLod( shadowMap, p + o, 0.0 ) ) ); }
    return lit / float( FEEL );
  }
`;
const able = !phone && from > 0 && to > from; // 휴대폰은 원래 방법만 쓴다
// 빛이 닿지 않는 점(빛 원뿔 밖이거나 빛을 등진 면)은 그 조명을 통째로 건너뛴다. 결과는 같고 계산만 준다
const LIGHTS = 'lights_fragment_begin', TEST = 'directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0', LUM = 'dot( directLight.color, vec3( 0.2126, 0.7152, 0.0722 ) ) * dot( geometryNormal, directLight.direction )'; {
  let c = THREE.ShaderChunk[LIGHTS]; const at = c.indexOf('getSpotLightInfo('), hit = c.indexOf('RE_Direct( directLight', at);
  if (at > 0 && hit > 0) { c = c.slice(0, hit) + `if ( ${TEST} ) open += ${LUM}; if ( ${TEST} ) ` + c.slice(hit); c = c.replace('( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap', `( ${TEST} && receiveShadow ) ? getShadow( spotShadowMap`); }
  // 무대 밖의 재료(far)는 그림자 계산을 아예 빼고 만든다
  const own = '( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )\n\t\tspotLightShadow'; c = c.replace(own, own.replace(' )', ' ) && ! defined( FARSIDE )'));
  /* 그림자 속으로 다른 빛이 들어오면 그림자를 더 옅게 한다. 막힌 빛(held)과 그 자리에 닿은 빛(open)을 재서, 닿은 빛을 최대 FADE만큼 키운다.
     닿은 빛이 없으면 어두운 그대로이고, 아무리 옅어져도 그림자 밖보다 밝아지지는 않는다. 색은 들어온 빛의 색을 따른다 */
  const a = c.indexOf('directLight.color *= ', at), b = c.indexOf(';', a), loop = 'SpotLight spotLight;', on = 'defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0 && defined( RE_IndirectDiffuse ) && ! defined( FARSIDE )';
  if (at > 0 && a > 0 && c.includes(loop)) {
    c = c.slice(0, a) + `shade = ${c.slice(a + 21, b)}; if ( shade < 1.0 ) held += ( 1.0 - shade ) * ${LUM}; directLight.color *= shade` + c.slice(b);
    c = 'float open = 0.0, held = 0.0, shade = 1.0;\n' + c + `
#if ${on}
	if ( held > 0.0 ) { open += dot( irradiance, vec3( 0.2126, 0.7152, 0.0722 ) ); float gain = 1.0 + ${FADE.toFixed(3)} * held / ( held + open ); reflectedLight.directDiffuse *= gain; reflectedLight.indirectDiffuse *= gain; }
#endif
`; }
  THREE.ShaderChunk[LIGHTS] = c; }
if (able) THREE.ShaderChunk[CHUNK] = old.slice(0, from) + 'float getShadowLight(' + old.slice(from + NAME.length, to) + SOFT + old.slice(to);

// 무대 밖 물건의 재료: 색은 같고 그림자와 반짝임 계산이 없는 가벼운 짝을 만들어 쓴다
const pairs = new WeakMap();
export function far(m) {
  if (!m.isMeshLambertMaterial && !m.isMeshStandardMaterial || m.transparent) return m; if (pairs.has(m)) return pairs.get(m);
  const q = m.isMeshLambertMaterial ? m.clone() : new THREE.MeshLambertMaterial({ color: m.color, map: m.map, side: m.side, vertexColors: m.vertexColors, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity });
  q.onBeforeCompile = m.onBeforeCompile; q.defines = { FARSIDE: '' }; pairs.set(m, q); pairs.set(q, q); return q;
}

// 계단 디딤판의 재료: 색은 같고 그림자 경계만 더 부드럽다
const treads = new WeakMap();
export function treadOf(m) { if (treads.has(m)) return treads.get(m); const q = m.clone(); treads.set(m, q); q.onBeforeCompile = m.onBeforeCompile; q.defines = { ...m.defines, TREAD: '' }; return q; }
// 지금 실제 같은 그림자를 쓰는지. 느려서 줄였거나(few) 가벼운 모드이면 쓰지 않는다
export const soft = () => able && hub.soft && !hub.few && !hub.lite;
// 그림자와 고보 그림을 함께 몇 장까지 쓸 수 있는지. 기기의 한도에서 벽과 바닥 무늬가 쓸 자리를 남긴다. 한도를 넘기면 화면이 까맣게 되므로 꼭 지킨다
export function room() { const c = hub.renderer?.capabilities; return c ? Math.max(4, Math.min(c.maxTextures - 3, c.maxVaryings - 9)) : 4; }
// 조명은 한 번 만들어 두고 다시 쓴다. 그래서 조명을 끌어서 옮길 때마다 그림자 그림을 새로 만들지 않는다
const pool = [];
export function spot(k) { const s = pool[k] ||= new THREE.SpotLight(); s.dispose = () => {}; s.castShadow = false; s.map = null; return s; }
export function cast(s, l, map) {
  const h = s.shadow, size = phone ? 512 : 1024; s.castShadow = true; s.map = map; if (h.mapSize.x !== size) { h.mapSize.setScalar(size); h.map?.dispose(); h.map = null; }
  h.bias = -.002; h.normalBias = .03; h.camera.near = NEAR; h.camera.far = FAR; h.radius = soft() ? LENS[l.type] / 2 / Math.tan(s.angle) : able ? -1 : 1;
}
