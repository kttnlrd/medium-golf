// GLSL shared by the terrain, grass and water shaders.

/** Hash, value noise and fbm. */
export const NOISE_GLSL = `
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;

/** Drifting cloud shadows on the ground (needs NOISE_GLSL and uTime). */
export const CLOUD_LIGHT_GLSL = `
float cloudLight(vec2 xz) {
  float c = vnoise(xz * 0.0065 + vec2(uTime * 0.012, uTime * 0.004));
  return 1.0 - 0.28 * smoothstep(0.52, 0.78, c);
}
`;

/** The ground colour by surface: rough, fringe, striped fairway, checked green, sand, mud.
 * The palette is uniforms (groundUniforms in world/terrain.ts: the hole's style, game/style.ts;
 * the meadow's are the numbers this shader always had).
 * TERRAIN_DETAIL (the quality tier, render/quality.ts): 2 the full look; 1 without the dry
 * patches; 0 also without the edge jitter, the fine noise and the sand grain. */
export const GROUND_COLOR_GLSL = `
#ifndef TERRAIN_DETAIL
#define TERRAIN_DETAIL 2
#endif
uniform vec3 uRough0, uRough1, uDry, uFair0, uFair1, uFringe, uSand0, uSand1;
// 1 on an island hole: a beach where the ground meets the sea (the look only; the ball plays
// the surface under it)
uniform float uBeach;
vec3 groundColor(vec3 wp) {
  vec2 xz = wp.xz;
#if TERRAIN_DETAIL > 0
  // jitter the mask lookup so surface edges are irregular, not pixel-straight
  vec2 j = vec2(vnoise(xz * 0.9), vnoise(xz * 0.9 + 31.7)) - 0.5;
  vec4 m = bakeMask(xz + j * 0.7);
  float micro = vnoise(xz * 3.1);
#else
  vec4 m = bakeMask(xz);
  float micro = 0.5;
#endif
  float macro = fbm(xz * 0.035);

  vec3 rough = mix(uRough0, uRough1, macro);
#if TERRAIN_DETAIL > 1
  rough = mix(rough, uDry, smoothstep(0.62, 0.8, fbm(xz * 0.08 + 9.0)) * 0.6); // dry patches
#endif
  rough *= 0.92 + 0.12 * micro;

  float stripe = step(0.5, fract(xz.y / 12.0));
  vec3 fairway = mix(uFair0, uFair1, stripe);
  fairway *= 0.94 + 0.1 * micro + 0.08 * (macro - 0.5);

  float check = step(0.5, fract(xz.y / 4.0)) * 0.5 + step(0.5, fract(xz.x / 4.0)) * 0.5;
  vec3 green = mix(vec3(0.44, 0.86, 0.26), vec3(0.52, 0.93, 0.32), check);
#if TERRAIN_DETAIL > 0
  green *= 0.97 + 0.05 * vnoise(xz * 8.0);
#endif

  vec3 fringe = uFringe * (0.95 + 0.08 * micro);

#if TERRAIN_DETAIL > 0
  float grain = vnoise(xz * 22.0) * 0.6 + vnoise(xz * 5.0) * 0.4;
#else
  float grain = 0.5;
#endif
  vec3 sand = mix(uSand0, uSand1, grain);

  vec3 c = rough;
  c = mix(c, fringe, smoothstep(0.2, 0.8, m.a));
  c = mix(c, fairway, smoothstep(0.25, 0.75, m.r));
  c = mix(c, green, smoothstep(0.3, 0.7, m.g));
  c = mix(c, sand, smoothstep(0.35, 0.65, m.b));

  // the island's beach: a band of sand just above the sea, wetter and darker at the water
  float above = wp.y - uWaterY;
  float beach = uBeach * (1.0 - smoothstep(1.0, 1.4, above));
  c = mix(c, sand * vec3(1.04, 1.0, 0.92), beach);
  c *= 1.0 - beach * 0.2 * (1.0 - smoothstep(0.0, 0.18, above));

  // underwater: muddy and darker with depth
  // (only in the pond's square: on a sloping hole, ground far off may lie below its level)
  float inPond = step(uWaterBox.x, wp.x) * step(wp.x, uWaterBox.z) * step(uWaterBox.y, wp.z) * step(wp.z, uWaterBox.w);
  float depth = mix(-1.0, uWaterY - wp.y, inPond);
  c = mix(c, vec3(0.23, 0.24, 0.14), smoothstep(-0.05, 0.25, depth));
  c *= 1.0 - smoothstep(0.0, 1.5, depth) * 0.5;
  return c;
}
`;
