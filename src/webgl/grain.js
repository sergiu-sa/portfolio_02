// Moving film grain over the stage. The stage itself (its colour, the lamp's
// light and the dark edges) is CSS, so the page looks the same when this never
// runs: under reduced motion, without WebGL, or with the lights on. It draws
// on the GSAP ticker at film rate, and only while it can be seen.
import gsap from 'gsap';

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform float u_time;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float n = hash(gl_FragCoord.xy + fract(u_time) * vec2(91.7, 47.3)) - 0.5;
  // premultiplied alpha: light specks show on the black, dark ones on the lit pool
  gl_FragColor = n > 0.0
    ? vec4(vec3(n * 0.05), n * 0.05)
    : vec4(0.0, 0.0, 0.0, -n * 0.3);
}
`;

const STEP = 1 / 24;

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.warn('[grain] shader compile failed:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

// The canvas stays hidden (see .stage-gl) until this adds .is-on, so every
// way out below leaves the CSS stage showing on its own.
export function initGrain(
  canvas,
  {
    ticker = gsap.ticker,
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  } = {},
) {
  const none = () => {};
  if (reduced) return none;

  let gl = null;
  try {
    gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
  } catch {
    gl = null;
  }
  if (!gl) return none;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return none;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('[grain] program link failed:', gl.getProgramInfoLog(prog));
    return none;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uTime = gl.getUniformLocation(prog, 'u_time');

  let sized = false;
  const onResize = () => {
    sized = false;
  };
  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    sized = true;
  }

  let next = 0;
  function frame(time) {
    if (time + 0.001 < next) return;
    // after a pause, start again from now instead of catching up
    next = time - next > STEP ? time + STEP : next + STEP;
    if (!sized) fit();
    gl.uniform1f(uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const root = document.documentElement;
  let lost = false;
  let running = false;
  function update() {
    const run = !lost && root.getAttribute('data-theme') !== 'light';
    if (run === running) return;
    running = run;
    canvas.classList.toggle('is-on', run);
    if (run) ticker.add(frame);
    else ticker.remove(frame);
  }
  const onLost = () => {
    lost = true;
    update();
  };

  const theme = new MutationObserver(update);
  theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', onLost);
  window.addEventListener('resize', onResize);
  update();

  // The context itself stays: in development React mounts the shell twice,
  // and a lost context would leave the second mount with no grain.
  return () => {
    theme.disconnect();
    canvas.removeEventListener('webglcontextlost', onLost);
    window.removeEventListener('resize', onResize);
    ticker.remove(frame);
    canvas.classList.remove('is-on');
    gl.deleteBuffer(buf);
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };
}
