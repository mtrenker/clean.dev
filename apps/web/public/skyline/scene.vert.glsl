precision highp float;
attribute vec2 uv;
uniform vec4 rect, view;
uniform float time;
uniform vec3 pulse;
uniform vec4 flow[6], flee[3];
uniform int layer;
varying vec2 tex;
varying vec3 light;
mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
float sq(float x) { return x * x; }
void main() {
  tex = uv;
  vec2 p = rect.xy + uv * rect.zw;
  float t = time;
  float x = p.x, y = p.y;
  light = vec3(1.);
  if (layer == 0) {
    // sky
  } else if (layer <= 4) {
    vec2 center = vec2(1890., 525.);
    vec2 a = rot(-.41) * (p - center);
    float phase = t * 1.39 - .65;
    float height = clamp((a.y + 410.) / 460., 0., 1.4);
    float lag = max(a.y, 0.) / 450.;
    float wave = phase - lag * 1.75;
    float squeeze = exp((cos(phase - height * .74) - 1.) * 1.95);
    float flare = sin(phase - height * .74);
    float tail = smoothstep(-120., 450., a.y);
    float lift = cos(phase - 1.6) * 23. + sin(.55 * t) * 15.;
    a.x *= 1. + (.044 - .152 * squeeze) * min(height, 1.) * exp(-lag * 1.5);
    a.y += (-17. * squeeze + 6. * flare) * (1. - min(height, 1.)) +
           21. * squeeze * min(height, 1.) * exp(-lag);
    // impulse passes into the two sets of filaments at different speeds
    float side = layer == 1 ? .65 : -.6;
    a.x +=
        tail * (sin(wave + side + sin(a.x * .009)) * 29. + sin(.81 * t - lag * 2.7 + side) * 15. +
                sin(.56 * t + side * 2. - lag * 1.5) * 27.);
    a.y += tail * (sin(wave * 1.2 + side) * 13. + cos(a.x * .016 + side + wave) * 6.);
    a = rot(.41 + .05 * sin(.47 * t) + .013 * sin(phase)) * a;
    p = center + a + vec2(27. * sin(.49 * t) + lift * .38, -lift);
    float ripple = exp(-sq((length(vec2(a.x, a.y * 1.1)) - 420.) / 135.));
    float glow = exp(2.6 * (cos(phase - 1.1 - lag * 1.8) - 1.));
    light = vec3(.94) + vec3(.44, .34, .48) * glow * (.48 + ripple * .75);
    if (layer == 3)
      light *= .92 + .40 * sin(phase + a.x * .019 + lag * 3.);
    // Only motion stirs the loose ends. No radial displacement or hover light.
    if (layer <= 2) {
      vec2 drift = vec2(0.);
      for (int j = 0; j < 6; j++) {
        vec2 d = p - flow[j].xy;
        float w = exp(-dot(d, d) / 110000.);
        drift += flow[j].zw * w * (layer == 1 ? .33 - .05 * float(j) : .20 - .023 * float(j));
      }
      p += drift * smoothstep(-20., 300., (rot(-.41) * a).y);
    }
    // A pressure wave brightens the actual strands, not an overlay.
    if (pulse.z < 2.8) {
      vec2 q = p - pulse.xy;
      float radius = length(q);
      float front = radius - 710. * pulse.z;
      float fade = 1. - smoothstep(.85, 2.7, pulse.z);
      float crest = exp(-sq(front / 100.)) * fade;
      float echo = exp(-sq((front + 189.) / 156.)) * fade;
      float pressure = exp(-sq(front / 170.)) * fade;
      p += q / max(45., radius) * (pressure * 21. - echo * 11.);
      light += vec3(.74, 2.18, 2.7) * crest + vec3(1.45, .31, .89) * echo;
    }
  } else if (layer <= 7) {
    float k = float(layer);
    vec2 c = layer == 5 ? vec2(1160., 1030.) : layer == 6 ? vec2(2280., 1004.) : vec2(230., 1100.);
    float f = t * (1.17 + .28 * sin(k)) + k * 2.63;
    p.x += sin(f * .56) * 22. + (x - c.x) * .052 * sin(f - (y - c.y) * .005);
    p.y += cos(f) * 12. + 19. * sin(.48 * t + k * 2.);
    vec4 jump = layer == 5 ? flee[0] : (layer == 6 ? flee[1] : flee[2]);
    float drag = smoothstep(-40., 210., y - c.y);
    p += jump.xy - drag * jump.zw * .1;
    light += vec3(.4, .96, 1.3) * min(1., length(jump.zw) / 290.);
  } else if (layer <= 11) {
    float bend = clamp((740. - y) / 670., 0., 1.);
    float gust = sin(.85 * t - y * .003) + .42 * sin(1.45 * t + x * .007 - y * .006);
    p.x += bend * gust * 29.;
    p.y += bend * gust * (x - 1845.) * .044;
    float run = exp((cos(t * 1.56 + y * .008 - abs(x - 1845.) * .003) - 1.) * 4.);
    light = .86 + vec3(.46, .79, .53) * run;
    if (layer == 9) {
      p.x += smoothstep(600., 1200., y) * 23. * sin(.75 * t + x * .005 - y * .013);
    }
    if (layer == 10) {
      p += vec2(sin(t * 1.7 + x * .016 + y * .021), cos(1.32 * t + x * .019 - y * .013)) * 4.2;
      light *= 1.08 + .32 * sin(x * .02 + sin(y * .036 + t) * 1.3 + t * 2.);
    }
    if (layer == 11) {
      p.x += 46. * sin(.57 * t + y * .003);
      p.y += 18. * sin(.95 * t + x * .003);
      light *= .7 + .48 * sin(t * 1.1 + x * .006);
    }
  } else if (layer <= 15) {
    bool blue = layer <= 13;
    vec2 c = blue ? vec2(1650., 651.) : vec2(2085., 362.);
    vec2 q = p - c;
    if (layer == 12 || layer == 14) {
      p = c + rot(t * (blue ? .068 : -.092)) * q;
      light = vec3(.98 + .14 * cos(t * 1.2 + q.y * .01));
    } else {
      p = c + rot(.045 * sin(t * .71 + (blue ? 0. : 3.))) * q;
      light = vec3(.91 + .42 * sin(t * 1.5 + q.x * .009));
    }
    p += vec2(6. * sin(.61 * t), 10. * cos(.75 * t)) * (blue ? 1. : -1.);
  } else {
    float w = (x - 1867.) * .866 - (y - 510.) * .514;
    p.y -= cos(.75 * t) * 10. * clamp(w / 200., -1., 1.);
    light = vec3(.87 + 1.17 * exp(4. * (cos(w * .015 + t * 2.7) - 1.)));
  }
  gl_Position = vec4(((p - view.xy) / view.zw * 2. - 1.) * vec2(1., -1.), 0., 1.);
}
