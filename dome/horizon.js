// Horizon plates contain only terrestrial light. Their north seam and
// angular scale are fixed. The clocks and star catalogue never rotate them.
const observatoryHorizon = (() => {
  'use strict';
  const { sin, cos, atan2, asin, min, max, round, floor, PI } = Math,
    R = PI / 180,
    TAU = 2 * PI;
  const memory = new Map(),
    ready = new Map();
  let wanted = '',
    current = null,
    pending = '',
    last = '',
    lastFrame = null;
  const land = document.createElement('canvas'),
    surface = land.getContext('2d');
  // CPU fallback and hit testing use the same local ray as the fragment
  // program. A small coverage mask also stops labels on foreground masonry.
  const read = document.createElement('canvas'),
    context = read.getContext('2d', { willReadFrequently: true });
  const screen = document.createElement('canvas');
  let gl, tex, program;
  const vertex = `#version 300 es
 out vec2 p;
 void main(){
  vec2 xy=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  p=vec2(xy.x,1.-xy.y);
  gl_Position=vec4(2.*xy-1.,0.,1.);
 }`;
  const fragment = `#version 300 es
 precision highp float;
 uniform sampler2D hills;
 uniform vec4 projection;
 uniform vec4 local;
 uniform float twilight;
 uniform float ceiling;
 in vec2 p;
 out vec4 paint;
 void main(){
  vec2 uv=p*projection.xy+projection.zw;
  float x=uv.x, y=uv.y, z=1.-dot(uv,uv);
  float h=(z*local.z+2.*y*local.w)/(2.-z);
  // Some lookouts stand directly beneath high masonry.
  float a=z*local.w-2.*y*local.z;
  float n=local.y*a-2.*x*local.x, e=local.x*a+2.*x*local.y;
  vec2 pos=vec2(atan(e,n)/6.28318530718,(ceiling-asin(clamp(h,-1.,1.)))/(ceiling+1.570796327));
  // The opposite meridian jumps from +1/2 to -1/2. Keep the
  // footprint continuous there instead of sampling the coarsest mip.
  vec2 du=dFdx(pos),dv=dFdy(pos);
  du.x-=round(du.x);dv.x-=round(dv.x);
  // At the nadir a pixel can span many degrees of longitude but only a
  // sliver of floor. Use the actual arc length there, so the mip filter
  // does not smear the centre of the compass rose across several rings.
  float parallel=length(vec2(e,n))/(2.-z);
  float arc=mix(parallel,1.,smoothstep(-.99,-.92,h));
  du.x*=arc;dv.x*=arc;
  vec4 c=textureGrad(hills,pos,du,dv);
  if(h>sin(ceiling)||c.a<=.001){paint=vec4(0.);return;}
  float s=twilight*max(0.,1.-1.4*abs(h));
  c.rgb=c.rgb*(.86+.25*twilight)+c.a*vec3(.049,.046,.069)*s;
  paint=c;
 }`;
  const compile = (type, source) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program, sh);
    gl.deleteShader(sh);
  };
  function hardware() {
    if (gl !== undefined) return gl;
    try {
      gl = screen.getContext('webgl2', {
        alpha: true,
        antialias: false,
        preserveDrawingBuffer: true,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
      });
      if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 3072) return (gl = null);
      program = gl.createProgram();
      compile(gl.VERTEX_SHADER, vertex);
      compile(gl.FRAGMENT_SHADER, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      screen.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        gl = null;
        last = '';
        current = null;
        pending = '';
        refresh();
      });
    } catch {
      gl = null;
    }
    return gl;
  }
  function textureLimit() {
    // At 4096 a mobile sphere takes 32 MiB before mip levels. Avoid
    // decoding a desktop-size image on a phone when served over HTTP.
    const compact = innerWidth < 700 || (matchMedia('(pointer:coarse)').matches && innerHeight < 600);
    const cap = hardware() ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096;
    if (cap < 4096 || navigator.deviceMemory <= 2) return 3072;
    return cap < 6144 || compact ? 4096 : 6144;
  }
  function upload(img, info) {
    const W = min(textureLimit(), img.naturalWidth),
      H = (W * img.naturalHeight) / img.naturalWidth;
    if (H * 360 !== W * ((info.ceiling ?? 45) + 90)) throw Error('Incorrect plate scale at ' + info.key);
    const result = { info, W, H };
    if (hardware()) {
      if (W !== img.naturalWidth) {
        read.width = W;
        read.height = H;
        context.drawImage(img, 0, 0, W, H);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, W === img.naturalWidth ? img : read);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (gl.getError() !== gl.NO_ERROR) gl = null;
    }
    read.width = gl ? 1536 : W;
    read.height = (read.width * H) / W;
    context.drawImage(img, 0, 0, read.width, read.height);
    result.mask = context.getImageData(0, 0, read.width, read.height).data;
    result.stride = read.width;
    read.width = read.height = 1;
    return result;
  }
  let refresh = () => {};
  function register(info, uri) {
    // Keep only a few of the offline data URIs. The remote edition
    // requests binary textures directly from the same origin.
    memory.delete(info.key);
    memory.set(info.key, uri);
    while (memory.size > 3) memory.delete(memory.keys().next().value);
    ready.get(info.key)?.();
    ready.delete(info.key);
  }
  function prepare(key, redraw) {
    refresh = redraw;
    wanted = key;
    if (current?.info.key === key) {
      pending = '';
      return;
    }
    if (pending === key) return;
    pending = key;
    last = '';
    const remote = horizonIndex[key].textures;
    const get =
      remote || memory.has(key)
        ? Promise.resolve()
        : new Promise((resolve, reject) => {
            ready.set(key, resolve);
            const js = document.createElement('script');
            js.src = 'horizons/' + key + '.js';
            js.onload = () => js.remove();
            js.onerror = () => {
              js.remove();
              reject(new Error('Cannot open ' + js.src));
            };
            document.head.append(js);
          });
    get
      .then(async () => {
        if (wanted !== key) {
          if (pending === key) pending = '';
          return;
        }
        const img = new Image();
        img.decoding = 'async';
        img.src = remote ? remote[textureLimit() < 6144 ? 1 : 0] : memory.get(key);
        try {
          await img.decode();
        } catch (error) {
          if (!remote || wanted !== key || img.getAttribute('src') === remote[1]) throw error;
          img.src = remote[1];
          await img.decode();
        }
        if (wanted !== key) return;
        current = upload(img, horizonIndex[key]);
        last = '';
        pending = '';
        refresh();
      })
      .catch((error) => {
        if (wanted === key) {
          pending = '';
          failed.add(key);
          console.warn(error);
          refresh();
        }
      });
  }
  const failed = new Set();
  function occulted(a, b) {
    if (b < 0) return true;
    if (!current || current.info.key !== wanted || b >= (current.info.ceiling ?? 45)) return false;
    const { mask, stride: W } = current;
    const x = floor(((((a % 360) + 360) % 360) * W) / 360),
      y = floor((((current.info.ceiling ?? 45) - b) * W) / 360);
    return mask[4 * (y * W + x) + 3] >= 153;
  }
  function software(W, H, v, l, dusk) {
    if (land.width !== W || land.height !== H) {
      land.width = W;
      land.height = H;
    }
    const out = surface.createImageData(W, H),
      pix = out.data;
    const { mask: src, W: width, H: height } = current;
    const [sa, ca, se, ce] = l;
    const ceiling = (current.info.ceiling ?? 45) * R,
      limit = sin(ceiling);
    for (let j = 0, k = 0; j < H; j++) {
      const y = ((j + 0.5) / H) * v[1] + v[3];
      for (let i = 0; i < W; i++, k += 4) {
        const x = ((i + 0.5) / W) * v[0] + v[2],
          z = 1 - x * x - y * y;
        const h = (z * se + y * 2 * ce) / (2 - z);
        if (h > limit) continue;
        const a = z * ce - y * 2 * se,
          N = ca * a - 2 * x * sa,
          E = sa * a + 2 * x * ca;
        const s = (atan2(E, N) * width) / TAU + width - 0.5,
          q = ((ceiling - asin(max(-1, min(h, 1)))) * width) / TAU - 0.5;
        const ix = floor(s),
          iy = max(0, min(height - 2, floor(q)));
        const p = (iy * width + (ix % width)) * 4,
          r = (iy * width + ((ix + 1) % width)) * 4,
          w4 = width * 4;
        const b = s - ix,
          c = min(1, max(0, q - iy));
        const a0 = (1 - b) * (1 - c),
          a1 = b * (1 - c),
          a2 = (1 - b) * c,
          a3 = b * c;
        const alpha = src[p + 3] * a0 + src[r + 3] * a1 + src[p + w4 + 3] * a2 + src[r + w4 + 3] * a3;
        if (alpha < 1) continue;
        pix[k + 3] = alpha;
        const glow = dusk * max(0, 1 - 1.4 * Math.abs(h));
        for (let n = 0; n < 3; n++)
          pix[k + n] =
            (src[p + n] * a0 + src[r + n] * a1 + src[p + w4 + n] * a2 + src[r + w4 + n] * a3) *
              (0.86 + 0.25 * dusk) +
            glow * (n === 2 ? 17 : 12);
      }
    }
    surface.putImageData(out, 0, 0);
    return land;
  }
  function paint(g, key, view, redraw) {
    if (failed.has(key)) return false;
    prepare(key, redraw);
    if (current?.info.key !== key) return false;
    const { w, h, x, y, az, el, scale, twi, ratio, fast } = view;
    const cap = gl ? 3300000 : fast ? 280000 : 1550000;
    const r = min(ratio, Math.sqrt(cap / (w * h)));
    const W = round(w * r),
      H = round(h * r),
      light = round(twi * 36) / 36;
    const id = [key, W, H, w, h, x, y, az, el, scale, light].join();
    if (last !== id) {
      const v = [w / scale, -h / scale, -x / scale, y / scale],
        local = [sin(az * R), cos(az * R), sin(el * R), cos(el * R)];
      if (gl) {
        if (screen.width !== W || screen.height !== H) {
          screen.width = W;
          screen.height = H;
        }
        gl.viewport(0, 0, W, H);
        gl.uniform4fv(gl.getUniformLocation(program, 'projection'), v);
        gl.uniform4fv(gl.getUniformLocation(program, 'local'), local);
        gl.uniform1f(gl.getUniformLocation(program, 'twilight'), light);
        gl.uniform1f(gl.getUniformLocation(program, 'ceiling'), (current.info.ceiling ?? 45) * R);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        lastFrame = screen;
      } else lastFrame = software(W, H, v, local, light);
      last = id;
    }
    g.drawImage(lastFrame, 0, 0, w, h);
    return true;
  }
  return Object.assign(register, {
    paint,
    occulted,
    failed,
    ready: (key) => current?.info.key === key,
    engine: () => (gl ? 'WebGL' : 'Canvas'),
  });
})();
