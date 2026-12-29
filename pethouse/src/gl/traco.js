// O hero em WebGL: cada quadro do vídeo vira uma impressão de duas tintas. O shader separa papel, tinta (o azul do
// desenho) e preto; o papel sai transparente (fica o fundo do hero), a tinta é repintada na cor do tema e, a cada
// quarto do loop, o mesmo desenho troca de acabamento: riso (como foi
// desenhado), só traço (a tinta vira contorno), negativo (tinta e preto trocam de lugar) e carimbo de uma tinta só
// (o traço vira tinta e o cheio vira retícula).
const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float;
varying vec2 uv;
uniform sampler2D v;
uniform vec3 tinta;
uniform float estilo;
uniform vec2 res;
const vec3 PRETO = vec3(0.063, 0.063, 0.086);
float ruido(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float tintaEm(vec2 q){ vec3 c = texture2D(v, q).rgb; return clamp((c.b - max(c.r, c.g)) * 2.3 - 0.08, 0.0, 1.0); }
void main(){
  vec3 c = texture2D(v, uv).rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  float azul = clamp((c.b - max(c.r, c.g)) * 2.3 - 0.08, 0.0, 1.0);
  float preto = clamp((0.62 - l) * 2.4, 0.0, 1.0) * (1.0 - azul);
  vec3 cor = vec3(0.0); float a = 0.0;
  vec2 px = uv * res;
  if (estilo < 0.5) {                       // riso
    a = max(azul, preto);
    cor = mix(tinta, PRETO, preto / max(a, 0.001));
  } else if (estilo < 1.5) {                // só traço: o cheio de tinta vira contorno (letras vazadas) e um véu granulado
    vec2 d = 1.6 / vec2(1280.0, 720.0);
    float viz = (tintaEm(uv + vec2(d.x, 0.0)) + tintaEm(uv - vec2(d.x, 0.0)) + tintaEm(uv + vec2(0.0, d.y)) + tintaEm(uv - vec2(0.0, d.y))) * 0.25;
    float borda = clamp(abs(azul - viz) * 5.0, 0.0, 1.0);
    float veu = azul * 0.18 * step(0.5, ruido(floor(px / 2.0)));
    float t = max(borda, veu);
    a = max(preto, t);
    cor = mix(tinta, PRETO, preto / max(a, 0.001));
  } else if (estilo < 2.5) {                // negativo: tinta vira preto e o traço vira tinta
    a = max(azul, preto);
    cor = mix(PRETO, tinta, preto / max(a, 0.001));
  } else {                                  // carimbo de uma tinta só: o traço preto vira tinta e o cheio vira retícula
    float s = 0.2588, k = 0.9659;
    vec2 r = mat2(k, -s, s, k) * px;
    float cel = 10.0 * (res.x / 1600.0) + 3.0;
    vec2 g = fract(r / cel) - 0.5;
    float raio = sqrt(azul) * 0.6;
    float ponto = 1.0 - smoothstep(raio - 0.07, raio + 0.07, length(g));
    a = max(ponto * step(0.04, azul), preto);
    cor = tinta;
  }
  gl_FragColor = vec4(cor * a, a);
}`;

function corCss(nome) {
  const s = getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.fillStyle = s; ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

/** liga o vídeo a um canvas; devolve null se não houver WebGL */
export function criarTraco({ video, canvas, quadros = 4 }) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return null;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = (n) => gl.getUniformLocation(prog, n);
  const uTinta = u('tinta'), uEstilo = u('estilo'), uRes = u('res');
  gl.uniform1i(u('v'), 0);
  gl.uniform3fv(uTinta, corCss('--tinta'));
  gl.clearColor(0, 0, 0, 0);

  let fixo = null; // ?estilo=0..3 prende um acabamento (para comparar)
  const q = new URLSearchParams(location.search).get('estilo');
  if (q !== null && !Number.isNaN(+q)) fixo = +q;

  function desenhar() {
    if (video.readyState < 2) return false;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    const dur = video.duration || 5;
    const e = fixo ?? Math.min(quadros - 1, Math.floor((video.currentTime / dur) * quadros));
    gl.uniform1f(uEstilo, e);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
  return { desenhar, gl };
}
