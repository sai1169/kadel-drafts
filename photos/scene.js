// Real photographs, joined into one continuous move as the person scrolls. No 3D models and no library.
// "charminar": over the night bazaar, up to the gate, and in under the arch.
// "buddha": across Hussain Sagar at sunset, then up the statue.
// Every photo is placed on one shared drawing, measured so that a door in one picture is the same door in the next.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v || 0));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const COMMON = `#version 300 es
precision highp float; out vec4 o; uniform vec2 uSize; uniform float uTime, uZ; uniform vec2 uAt;
uniform sampler2D a, b, c;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 here(){return vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);}
vec4 finish(vec3 c){vec2 q=gl_FragCoord.xy/uSize-.5;c*=1.-dot(q,q)*.42;c+=(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.030;return vec4(c,1.);}
`;

const SCENES = {
  charminar: {
    files: ["bazaar", "gate", "inside"],
    // One unit is the width of the gate photo. The origin is the far doorway, straight ahead.
    shader: `uniform float uGate, uPass, uGone, uSoft;
      void main(){
        vec2 d=(here()-uAt)/uZ;
        // bazaar: the ground and the side buildings come towards us faster than the far gate
        float near=smoothstep(.1,3.0,d.y)*.95+smoothstep(1.3,4.6,abs(d.x))*.45;
        vec2 dA=d/(1.+uPass*near), uA=(dA-vec2(-4.645,-3.075))/vec2(9.6,6.145);
        vec3 A=texture(a,uA,uSoft).rgb; float lum=max(A.r,max(A.g,A.b));
        A*=1.+smoothstep(.62,1.,lum)*(n(uA*vec2(150.,96.)+uTime*vec2(.9,1.3))-.5)*.42;     // lamps shimmer
        // inside the arch: walls open out as we walk in
        float r2=dot(d*vec2(1.,1.15),d*vec2(1.,1.15)); vec2 dC=d/(1.+uGone*.55*r2), uC=(dC-vec2(-.525,-.474))/vec2(1.03,.7725);
        vec3 C=texture(c,uC).rgb;
        // the gate, with its doorway cut out so the inside shows through
        vec2 dB=d/uGate, uB=(dB-vec2(-.515,-.692))/vec2(1.,.961); vec4 B=texture(b,uB);
        vec2 e=min(uB,1.-uB); float edge=smoothstep(0.,.13,e.x)*smoothstep(0.,.10,uB.y)*smoothstep(0.,.16,1.-uB.y);
        vec3 G=mix(C,B.rgb,B.a*(1.-smoothstep(.55,1.,uGone)));
        float full=step(1.0001,uGate); edge=mix(edge,1.,full*smoothstep(1.,1.12,uGate));
        o=finish(mix(A,G,edge*smoothstep(0.,1.,uSoft/1.5)));
      }`,
    place(p, W, H, set) {
      const tall = H > W, e = ease(0, 1, p) * 0.35 + p * 0.65;
      const z0 = Math.max(W / 9.6, H / 6.145) * 1.03, z1 = tall ? Math.max(W * 3.2, H / 0.7725 * 1.12) : Math.max(W * 1.24, H / 0.7725 * 1.10);
      const z = z0 * (z1 / z0) ** e, w = z / W;                     // w: how much of the screen the gate fills
      const zb = tall ? 1.05 : 0.78, gate = w > zb ? (w / zb) ** (tall ? 0.35 : 0.85) : 1;
      const soft = ease(0.22, 0.52, w) * 1.5;
      const gone = tall ? ease(1.35, 2.6, w) : ease(0.92, 1.22, w);
      const cx = mix(0.484, 0.5, e), cy = mix(tall ? 0.60 : 0.5, tall ? 0.45 : 0.56, ease(0.15, 1, e));
      set({ uZ: z, uAt: [cx * W, cy * H], uGate: gate, uPass: e * 1.15, uGone: gone, uSoft: soft });
    },
  },
  buddha: {
    files: ["lake-real", "buddha-close", "evening-sky"],
    // One unit is the width of the lake photo. The origin is the statue.
    shader: `uniform float uCut, uNear; uniform vec3 uUp;
      void main(){
        vec2 f=here(), d=(f-uAt)/uZ; float w=max(0.,d.y+.347-.4215);
        vec2 q=d/(1.+uNear*smoothstep(0.,.26,w)); vec2 u=(q+vec2(.2466,.347))/vec2(1.,.667);
        // the lake moves; the island does not
        float y=max(0.,u.y-.632), isl=smoothstep(.125,.150,u.x)*(1.-smoothstep(.355,.380,u.x))*(1.-smoothstep(.684,.692,u.y));
        float k=smoothstep(0.,.02,y)*(1.-isl), s=1.+y*7.;
        vec2 m=vec2(n(vec2(u.x*120./s,y*900./s-uTime*.9))-.5,n(vec2(u.x*90./s+7.,y*700./s-uTime*1.2))-.5);
        vec3 L=texture(a,u+m*vec2(.0035,.0045)*(.35+y*3.)*k).rgb; L*=1.+m.y*.34*k;
        if(uCut>0.){
          // looking up from the foot of the statue, under the same evening sky
          vec2 v=(f-uUp.xy)/uUp.z; vec4 S=texture(b,v/vec2(1.,.75));
          vec2 t=vec2(.40+(f.x/uSize.x-.5)*min(.74,.42*uSize.x/uSize.y),.47+(f.y/uSize.y-.5)*.80+(uUp.y/uSize.y)*.06);
          vec3 sky=texture(c,t,.6).rgb*.94; float in_=step(0.,v.x)*step(v.x,1.)*step(0.,v.y)*step(v.y,.75);
          L=mix(L,mix(sky,S.rgb,S.a*in_),uCut);
        }
        o=finish(L);
      }`,
    place(p, W, H, set) {
      const tall = H > W, t = clamp(p / 0.60), e = ease(0, 1, t) * 0.5 + t * 0.5;
      const z0 = Math.max(W, H / 0.667) * 1.06, z = z0 * ((tall ? 2.5 : 2.45) ** e);
      // keep the photo covering the screen while the statue moves to its place
      const wantX = tall ? 0.5 : mix(0.26, 0.30, t), ax = clamp(wantX, 1 - 0.7534 * z / W, 0.2466 * z / W);
      const ay = clamp(mix(0.50, tall ? 0.40 : 0.50, e), 1 - 0.32 * z / H, 0.347 * z / H);
      const s = clamp((p - 0.50) / 0.50), g = ease(0, 1, s), zoom = tall ? H * 1.42 : Math.max(W * 0.92, H * 1.52);
      const foot = H - 0.75 * zoom, top = H * (tall ? 0.13 : 0.12) - 0.07 * zoom;   // from the carvings up to the raised hand
      set({ uZ: z, uAt: [ax * W, ay * H], uNear: e * 0.8, uCut: ease(0.50, 0.61, p), uUp: [(tall ? 0.5 : 0.70) * W - 0.505 * zoom, mix(foot, top, g), zoom] });
    },
  },
};

async function picture(name, small) {
  const im = new Image();
  im.src = `images/hyderabad/${name}${small ? "-s" : ""}.webp`;
  await im.decode();
  return im;
}

export async function start({ canvas, which, onReady }) {
  const scene = SCENES[which], gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl2");
  const small = matchMedia("(max-width:760px), (pointer:coarse)").matches || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
  const pics = await Promise.all(scene.files.map((f) => picture(f, small)));

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}"));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, COMMON + scene.shader));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const textures = pics.map((im, i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(prog, "abc"[i]), i);
    return t;
  });
  const where = {}, at = (k) => (k in where ? where[k] : (where[k] = gl.getUniformLocation(prog, k)));
  const set = (u) => { for (const k in u) { const v = u[k], l = at(k); if (!Array.isArray(v)) gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2f(l, ...v); else gl.uniform3f(l, ...v); } };

  let dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75), W = 0, H = 0, p = 0, target = 0, time = 0, live = false, gone = false, raf = 0, last = 0, slow = 16;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (gone || !w || !h || (w === W && Math.abs(h - H) < 90)) return;       // ignore the phone's address bar moving
    W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  function draw() {
    if (gone || !W) return;
    const w = canvas.width, h = canvas.height;
    gl.viewport(0, 0, w, h); set({ uSize: [w, h], uTime: time }); scene.place(p, w, h, set); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    raf = live ? requestAnimationFrame(frame) : 0;
    const dt = clamp(now - last, 0, 100); last = now; slow = slow * 0.95 + dt * 0.05; time += dt / 1000;
    if (slow > 30 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); W = 0; resize(); slow = 16; }  // a struggling phone draws fewer pixels
    p = clamp(p + (target - p) * (1 - Math.exp(-dt / 120))); draw();
  }
  addEventListener("resize", resize); resize(); draw(); onReady?.();
  return {
    set(v) { target = clamp(v); },
    jump(v) { target = p = clamp(v); resize(); draw(); },
    run(on) { if (gone || on === live) return; live = on; if (on) { resize(); last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); },
    dispose() { gone = true; live = false; cancelAnimationFrame(raf); removeEventListener("resize", resize); textures.forEach((t) => gl.deleteTexture(t)); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    stats: () => ({ dpr, frameMs: +slow.toFixed(1), size: [canvas.width, canvas.height] }),
  };
}
