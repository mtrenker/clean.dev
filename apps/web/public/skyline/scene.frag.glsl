precision mediump float;
precision highp int;
uniform sampler2D img;
uniform int layer;
varying vec2 tex;
varying vec3 light;
void main() {
  vec3 c = texture2D(img, tex).rgb;
  vec2 edge = min(tex, 1. - tex);
  float alpha = layer == 0 ? 1. : smoothstep(0., .018, min(edge.x, edge.y));
  gl_FragColor = vec4(c * light * alpha, 1.);
}
