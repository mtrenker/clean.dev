precision highp float;
attribute vec2 uv;
attribute vec2 life;
uniform vec4 view;
uniform vec3 pulse;
uniform float time, scale;
uniform int layer;
varying vec3 light;
varying float shape;
void main() {
  float i = uv.x, z = uv.y, t = time;
  vec2 p;
  float radius;
  shape = 0.;
  if (layer == 4) {
    float age = life.x;
    float seed = life.y;
    p = uv;
    radius = (9. + seed * 11.) * (1. - age * .6);
    light = mix(vec3(.32, .94, 1.), vec3(1., .43, .93), seed * seed) * (1. - age) *
            (1. + .42 * sin(seed * 54. + age * 13.));
  } else if (layer == 1) {
    float f = fract(i * .618 + t * .035 * (.78 + z));
    p = vec2(1880. + sin(i * 8.52) * 485. + sin(6. * f + i * 327.) * 122. - f * 570.,
             100. + f * 1130. + sin(i * 346.) * 140.);
    radius = 4. + z * 9.;
    light = mix(vec3(.29, .92, 1.), vec3(1., .26, .62), z) * (.42 + .35 * sin(t * 1.95 + i)) *
            sin(3.14 * f);
    float flash = exp(-pow(abs((length(p - pulse.xy) - 710. * pulse.z) / 110.), 2.)) *
                  (1. - smoothstep(.85, 2.65, pulse.z));
    light += vec3(.55, .88, 1.) * flash;
    radius += flash * 12.;
  } else if (layer == 2) {
    float f = fract(i * .382 + t * .077 * (.61 + z * .8));
    float r = sin(i * 67.32);
    p = vec2(1810. + r * 325. - 660. * f + sin(f * 13. + i) * 45.,
             295. + cos(i * 123.) * 142. + 725. * f + sin(i + f * 22.) * 15.);
    radius = 8. + z * 16.;
    shape = .8 + .7 * sin(i * 3. + t * 2.);
    light = mix(vec3(1., .21, .56), vec3(1., .79, .44), z * z) * smoothstep(0., .09, f) *
            (1. - smoothstep(.65, 1., f));
  } else {
    float n = floor(i / 40.), u = mod(i, 40.) / 40.;
    float a = t * 1.23 + n * 2.094 - u * .42;
    float x = sin(a) * 488., y = sin(2. * a) * 279.;
    p = vec2(1867. + x * .8577 + y * .514, 510. + y * .8577 - x * .514);
    p.y -= cos(.75 * t) * 10. * clamp(x / 200., -1., 1.);
    radius = 11. + (1. - u) * 18.;
    light = mix(vec3(.1, .77, 1.), vec3(1., .52, .11), .5 + .5 * sin(a)) * pow(1. - u, 2.) *
            (u == 0. ? 2.2 : .26);
  }
  gl_Position = vec4(((p - view.xy) / view.zw * 2. - 1.) * vec2(1., -1.), 0., 1.);
  gl_PointSize = max(1., radius * scale);
}
