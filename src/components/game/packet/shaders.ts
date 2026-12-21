// GLSL for the daily packet: die-cut vinyl that curls off a surface, and a
// crimped foil packet that rips open where a sticker comes away.

/** Rips the foil can hold at once: five stickers, one spare, one for the burst. */
export const HOLES = 8;
/** The packet, in scene units. The painting inside it is 1 x 1.32. */
export const PACKET_W = 1.13;
export const PACKET_H = 1.62;

/**
 * Vinyl. The sheet rolls back along `uDir` around a cylinder of radius `uR`,
 * `uP` of the way (0 stuck flat, 1 right off). The same shader draws the soft
 * shadow under it, flattened onto the surface, when `uShadow` is 1.
 */
export const VINYL_VERT = `
uniform float uP, uR, uShadow;
uniform vec2 uDir, uExt;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;
varying float vZ;
void main() {
  vUv = uv;
  vec3 q = position;
  float s = dot(q.xy, uDir);
  float line = mix(uExt.y, uExt.x - 3.2 * uR, uP);
  float d = s - line;
  vec3 n = vec3(0., 0., 1.);
  float z = 0.;
  float ns = s;
  if (d > 0.) {
    float most = mix(1.15, 2.62, smoothstep(.0, .30, uP));
    float a = min(d / uR, most), rest = max(d - most * uR, 0.);
    ns = line + uR * sin(a) + rest * cos(a);
    z = uR * (1. - cos(a)) + rest * sin(a);
    n = vec3(-uDir * sin(a), cos(a));
  }
  q.xy += uDir * (ns - s);
  q.z += z;
  vZ = q.z;
  vN = normalize(mat3(modelMatrix) * n);
  if (uShadow > .5) {
    q.xy += vec2(.10, -.16) * q.z + vec2(.002, -.004);
    q.z = .0004;
  }
  vec4 w = modelMatrix * vec4(q, 1.);
  if (uShadow > .5) w.z = modelMatrix[3][2] - .0006;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const VINYL_FRAG = `
uniform sampler2D uT, uB;
uniform float uGold, uPx, uShadow, uFoil, uAlpha;
uniform vec3 uLight;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vW;
varying float vZ;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 t = texture2D(uT, vUv);
  if (uShadow > .5) {
    float a = 0.;
    for (int i = 0; i < 12; i++) {
      float g = float(i) * .5236;
      float r = .006 + vZ * .10;
      a += texture2D(uT, vUv + r * vec2(cos(g), sin(g)) * (i % 2 == 0 ? 1. : .5)).a;
    }
    gl_FragColor = vec4(.015, .04, .06, a / 12. * mix(.62, .20, clamp(vZ * 3.2, 0., 1.)) * uAlpha);
    return;
  }
  if (t.a < .08) discard;
  float cut = smoothstep(.30, .62, t.a);
  vec3 n = normalize(vN);
  bool back = !gl_FrontFacing;
  vec3 V = normalize(cameraPosition - vW);
  if (back) n = -n;
  // the cut edge: a bevel read from the alpha, so the vinyl has a thickness that catches light
  float ax = texture2D(uT, vUv + vec2(uPx * 2.2, 0.)).a - texture2D(uT, vUv - vec2(uPx * 2.2, 0.)).a;
  float ay = texture2D(uT, vUv + vec2(0., uPx * 2.2)).a - texture2D(uT, vUv - vec2(0., uPx * 2.2)).a;
  vec3 nb = normalize(n + vec3(-ax, -ay, 0.) * 1.6);
  vec3 L = normalize(vec3(-.45, .75, .62));
  float lit = clamp(.30 + .70 * dot(n, L) / .62, .0, 1.35);
  float edge = dot(nb, L) - dot(n, L);
  vec3 c;
  if (back) {
    // printed backing paper
    float k = clamp(.74 + .34 * dot(n, L), .60, 1.05);
    c = texture2D(uB, vUv * 1.7).rgb * (.975 + .025 * hash(floor(vUv * 520.)));
    c = c * vec3(k, k * .985, k * .955) + edge * .10;
  } else {
    c = t.rgb * mix(1., lit, .85) + edge * .42 * vec3(1., .98, .94);
    // two soft-box panes sliding over the gloss
    vec3 R = reflect(-V, n);
    float g = R.x * .92 + R.y * .55 - uLight.x * .34 - uLight.y * .10;
    float pane = smoothstep(.02, .035, g) * smoothstep(.17, .155, g)
      + .55 * smoothstep(.20, .212, g) * smoothstep(.25, .238, g);
    float curl = 1. - clamp(n.z, 0., 1.);
    float hot = exp(-pow((acos(clamp(n.z, -1., 1.)) - .62) / .16, 2.)) * smoothstep(.02, .2, curl);
    c += c * pane * .16 + vec3(1., .99, .96) * (pane * .028 + hot * .5);
    if (uFoil > .01) {
      float f = vW.x * 1.9 + vW.y * 1.3 + uLight.x * .5 + uLight.y * .3 + n.x * 1.6 + n.y * 1.2;
      vec3 ir = .5 + .5 * cos(6.2831 * (f + vec3(0., .33, .67)));
      if (uGold > .5) ir = mix(vec3(.93, .66, .20), vec3(1., .93, .66), .5 + .5 * sin(f * 9.));
      float sat = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b));
      float rim = smoothstep(.86, .97, dot(t.rgb, vec3(.3, .6, .1))) * (1. - smoothstep(.04, .12, sat));
      float on = uFoil * max(rim, smoothstep(.12, .4, sat) * .30);
      c = mix(c, c * (.72 + .62 * ir) + ir * .10, on);
    }
  }
  gl_FragColor = vec4(c, uAlpha * cut);
#include <colorspace_fragment>
}`;

export const FOIL_VERT = `
varying vec2 vP;
varying mat3 vM;
varying vec3 vWp;
void main() {
  vP = position.xy;
  vM = mat3(modelMatrix);
  vec4 w = modelMatrix * vec4(position, 1.);
  vWp = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/**
 * The packet. `rips` is a signed field: negative where the foil is gone. It is
 * the union of the round tears in `uH`, minus a guard around the face, so the
 * one thing that would give the game away stays covered until the end.
 */
export const FOIL_FRAG = `
uniform sampler2D uPat;
uniform vec3 uH[${HOLES}];
uniform vec3 uFace;
uniform vec3 uLight;
uniform float uEdge, uGlint;
varying vec2 vP;
varying mat3 vM;
varying vec3 vWp;
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y);
}
float fb(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 7.) * .28 + vn(p * 4.3 + 3.) * .17; }
float ridge(vec2 p) { float v = 2. * vn(p) - 1.; return 1. - sqrt(v * v + .012); }
vec3 srgb(float r, float g, float b) { return pow(vec3(r, g, b), vec3(2.2)); }
float rips(vec2 p) {
  float d = 9.;
  for (int i = 0; i < ${HOLES}; i++) {
    if (uH[i].z > .001) {
      float e = length(p - uH[i].xy) - uH[i].z;
      float k = .06, q = max(k - abs(d - e), 0.) / k;
      d = min(d, e) - q * q * k * .25;
    }
  }
  d += (fb(p * 7.) - .5) * .13 + (vn(p * 38.) - .5) * .012;
  float guard = uFace.z - length((p - uFace.xy) * vec2(1., .86)) + (fb(p * 8. + 20.) - .5) * .08;
  vec2 q = abs(p) - vec2(.488, .648);
  return max(max(d, guard), max(q.x, q.y) + (vn(p * 16.) - .5) * .02 - uEdge);
}
float creases(vec2 p) {
  float t = .73 - abs(p.y), s = sign(p.y);
  float fan = exp(-t * 6.) * smoothstep(.62, .25, t)
    * sin(p.x * 27. + 3. * vn(vec2(p.x * 4., s * 3. + p.y * 1.2))) * .0026;
  vec2 k = mat2(.82, .57, -.57, .82) * p;
  return fan + ridge(k * vec2(2.1, 1.2) + 3.1) * .034 + ridge(p * vec2(3.1, 2.0) + 9.4) * .013
    + ridge(k.yx * 5.2 + 2.) * .0030;
}
// a small photo studio: a bright strip left, a thinner one right, a top light. Nothing
// dark in it: as the packet tilts, a dark band closes up into a scorch mark
float studio(vec3 R) {
  float e = .23 + .36 * smoothstep(-.35, .95, R.y);
  float x = R.x - uLight.x * .20;
  e += 1.25 * smoothstep(.17, .03, abs(x + .34 + R.y * .20));
  e += .62 * smoothstep(.06, .015, abs(x - .46 + R.y * .20));
  e += .55 * smoothstep(.12, .0, abs(R.y - .62));
  return max(e, .02);
}
void main() {
  vec2 p = vP;
  float ay = abs(p.y);
  float hw = .5 * ${PACKET_W.toFixed(3)} - .030 * (1. - pow(ay / .81, 2.4)) - .004 * vn(vec2(p.y * 22., sign(p.x) * 4.));
  float zig = .5 * ${PACKET_H.toFixed(3)} - .013 * abs(fract(p.x * 27.) * 2. - 1.);
  float outside = max(abs(p.x) - hw, ay - zig);
  float aa = fwidth(outside) * .8;
  float inside = 1. - smoothstep(-aa, aa, outside);
  if (inside < .004) discard;
  float d = rips(p);
  if (d < 0.) {
    if (abs(p.x) >= .5 || ay >= .66) discard;
    // the torn edge throws a shadow onto the painting
    float o = rips(p + vec2(-.014, .026));
    float sh = smoothstep(-.050, .012, o) * .62 + smoothstep(-.012, .0, d) * .22;
    gl_FragColor = vec4(.01, .02, .03, sh);
    return;
  }
  float e0 = .0045, w0 = creases(p);
  vec2 g = vec2(creases(p + vec2(e0, 0.)) - w0, creases(p + vec2(0., e0)) - w0) / e0;
  float crimp = smoothstep(.722, .730, ay);
  vec2 pillow = vec2(pow(abs(p.x) / hw, 5.) * sign(p.x) * .95, pow(ay / .73, 9.) * sign(p.y) * .80);
  g = mix(g * 1.35 - pillow, vec2(0., sin(p.y * 430.) * .62), crimp);
  // the foil lifts a little where it has torn
  float lip = smoothstep(.055, .0, d);
  if (lip > 0.) {
    vec2 gd = vec2(rips(p + vec2(.012, 0.)) - d, rips(p + vec2(0., .012)) - d) / .012;
    g -= gd * lip * .55;
  }
  vec3 n = normalize(vM * normalize(vec3(-g, 1.)));
  vec3 V = normalize(cameraPosition - vWp);
  float e = studio(reflect(-V, n));
  e += exp(-pow((p.x * .86 + p.y * .42 - uGlint) / .075, 2.)) * .85;
  e *= 1. - .30 * smoothstep(.70, .722, ay) * (1. - crimp);
  vec3 c = mix(srgb(.20, .055, .025), srgb(.78, .27, .09), smoothstep(.06, .42, e));
  c = mix(c, srgb(.945, .47, .20), smoothstep(.40, .72, e));
  c = mix(c, srgb(1., .80, .60), smoothstep(.80, 1.35, e));
  c = mix(c, vec3(1., .97, .92), smoothstep(1.35, 1.9, e));
  vec4 pt = texture2D(uPat, vec2(p.x / ${PACKET_W.toFixed(3)} + .5, p.y / ${PACKET_H.toFixed(3)} + .5));
  vec3 ink = pt.rgb / max(pt.a, .001);
  c = mix(c, ink * (.55 + .55 * min(e, 1.3)) + vec3(.5, .6, .65) * smoothstep(1.1, 1.9, e) * .35, pt.a * (1. - crimp));
  // the silver inside of the foil, showing along the tear
  float w = .005 + .017 * vn(p * 15. + 5.) * vn(p * 4. + 9.) * 1.6;
  float core = 1. - smoothstep(w - .002, w, d);
  vec3 silver = vec3(.80, .82, .83) * (.62 + .55 * vn(p * vec2(70., 60.))) * (.72 + .35 * smoothstep(0., w, d));
  c *= 1. - .45 * smoothstep(w + .016, w, d) * (1. - core);
  c = mix(c, silver, core);
  gl_FragColor = vec4(c, inside);
#include <colorspace_fragment>
}`;

export const SHADOW_VERT = `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;

export const SHADOW_FRAG = `
varying vec2 vP;
uniform float uA;
void main() {
  vec2 q = abs(vP - vec2(.012, -.045)) - vec2(.47, .71);
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  gl_FragColor = vec4(.005, .015, .022, uA * .72 * pow(1. - smoothstep(-.10, .17, d), 1.6));
}`;
