precision mediump float;
precision highp int;
varying vec3 light;
varying float shape;
void main() {
  vec2 d = gl_PointCoord * 2. - 1.;
  float r = dot(d, d);
  float e = d.y + shape * d.x;
  float core = shape > 0. ? exp(-33. * e * e - 5. * d.x * d.x) : exp(-52. * r);
  gl_FragColor = vec4(light * (core + .24 * exp(-4. * r)), 1.);
}
