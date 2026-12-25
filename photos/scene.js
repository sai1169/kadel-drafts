// Two places in Hyderabad, in true 3D, dressed in real photographs. No library.
// "charminar": over the night bazaar, down to the gate, and in under the arch.
// "buddha": a full circle around the statue in Hussain Sagar.
// Shapes were measured from the photographs (tools/monuments), so each photo fits the shape it is laid on.
// Metres. x: right, y: away from us, z: up. The monument stands at 0,0.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v || 0));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uEye; uniform float uTime, uFade;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// where a point lands in a photo: a is the camera's pitch, yaw and roll
vec3 seen(vec3 P,vec3 c,vec3 a){P-=c;float s=sin(a.y),k=cos(a.y);vec2 q=vec2(k*P.x-s*P.y,s*P.x+k*P.y);s=sin(a.x);k=cos(a.x);float y=k*q.y+s*P.z,z=-s*q.y+k*P.z;
  vec2 u=vec2(q.x,-z)/y;s=sin(a.z);k=cos(a.z);return vec3(k*u.x-s*u.y,s*u.x+k*u.y,y);}
`;
const FRAG = `out vec4 o; vec3 grain(vec3 c){return c+(h(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.022;}
`;

/* ---------- shapes ---------- */
class Shape {
  constructor() { this.v = []; this.i = []; }
  add(p, n, c = [0, 0]) { this.v.push(...p, ...n, ...c); return this.v.length / 8 - 1; }
  quad(a, b, c, d, n, k) { const s = [a, b, c, d].map((p) => this.add(p, n, k)); this.i.push(s[0], s[1], s[2], s[0], s[2], s[3]); }
}
// The gate, from the outline traced in the photograph.
const MINARET = [[0,2.35],[.6,2.3],[.9,2.05],[13.6,1.95],[13.75,1.96],[14,2.2],[14.5,2.42],[14.75,2.8],[15,2.9],[16.25,2.92],[16.75,2.76],[17.25,2.76],[17.75,2.84],[18,3],[18.5,3],[19.25,2.96],[19.5,2.78],[20,2.78],[20.5,2.96],[21,2.92],[21.5,3.02],[22.25,3],[22.5,2.92],[23.5,1.62],[25.5,1.62],[26.5,1.66],[26.75,1.94],[27.5,2.38],[27.75,2.62],[28.25,2.74],[29.5,2.68],[30,2.54],[30.5,2.54],[31,2.68],[32.5,2.66],[33,2.5],[34,1.64],[36,1.7],[36.25,1.94],[37.75,2.48],[39.5,2.32],[39.75,2.42],[40.25,2.42],[41.75,2.3],[42.25,1.86],[42.5,1.78],[43.5,1.78],[44.5,2.02],[45,2.04],[46.5,1.86],[47.25,1.56],[47.75,1.18],[48,.84],[48.25,.22],[49.5,.1]];
const ARCH = [[5.62, 0], [5.62, 6.4], [5.5, 7.6], [5.2, 8.8], [4.7, 9.7], [4, 10.45], [3.1, 11.15], [2, 11.75], [1, 12.2], [0, 12.62]];
const WALL = 10.1, TOWER = 12.85;
function gateShape() {
  const s = new Shape(), side = (k) => (x, y, z) => [[x, y, z], [-y, x, z], [-x, -y, z], [y, -x, z]][k];
  // how far the ledges stand out from the wall, by height
  const ledge = [[0, 0], [14.3, 0], [15, .45], [15.9, .7], [16, .1], [20.2, .1], [20.9, .5], [21.9, .6], [22, .1], [23.3, .1], [23.7, .45], [23.8, .2], [25.55, .2]];
  for (let k = 0; k < 4; k++) {
    const P = side(k), N = P(0, -1, 0);
    for (let j = 0; j < ARCH.length - 1; j++) for (const m of [-1, 1]) {
      const [w0, z0] = ARCH[j], [w1, z1] = ARCH[j + 1];
      s.quad(P(m * w0, -WALL, z0), P(m * 11, -WALL, z0), P(m * 11, -WALL, z1), P(m * w1, -WALL, z1), N);
      const dx = z1 - z0, dz = w0 - w1, l = Math.hypot(dx, dz) || 1;                 // the thickness of the arch
      s.quad(P(m * w0, -WALL, z0), P(m * w1, -WALL, z1), P(m * w1, -6.6, z1), P(m * w0, -6.6, z0), P(-m * dx / l, 0, -dz / l));
    }
    for (const m of [-1, 1]) for (const [z0, z1] of [[0, 23.6]]) s.quad(P(m * 10.4, -WALL, z0), P(m * 12.6, -TOWER + .1, z0), P(m * 12.6, -TOWER + .1, z1), P(m * 10.4, -WALL, z1), N);   // the wall runs into the tower
    const top = [[12.62, 0], ...ledge.filter((l) => l[0] > 12.62)];
    for (let j = 0; j < top.length - 1; j++) { const [z0, d0] = top[j], [z1, d1] = top[j + 1]; s.quad(P(-11, -WALL - d0, z0), P(11, -WALL - d0, z0), P(11, -WALL - d1, z1), P(-11, -WALL - d1, z1), N); }
  }
  s.quad([-11, -11, 23.6], [11, -11, 23.6], [11, 11, 23.6], [-11, 11, 23.6], [0, 0, 1]);
  const M = 40;
  for (const cx of [-TOWER, TOWER]) for (const cy of [-TOWER, TOWER]) {
    const base = s.v.length / 8;
    for (const [z, r] of MINARET) for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI; s.add([cx + r * Math.cos(a), cy + r * Math.sin(a), z], [Math.cos(a), Math.sin(a), 0], [cx, cy]); }
    for (let j = 0; j < MINARET.length - 1; j++) for (let i = 0; i < M; i++) { const a = base + j * (M + 1) + i, b = a + M + 1; s.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  return s;
}

/* ---------- Charminar ---------- */
const GATE_CAM = { c: [-1.63095, -45.33636, 1.7], a: [.412387, .0564826, -.0430192] };
const CHARMINAR = {
  near: ["bazaar", "bazaar-d", "gate", "people"], later: ["inside", "inside-d"], sky: [.030, .034, .045],
  build(g) {
    this.gate = g.mesh(gateShape());
    this.pGate = g.program(`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aC; out vec3 P,N; flat out vec2 C;
      void main(){P=aP;N=aN;C=aC;gl_Position=uVP*vec4(aP,1.);}`, `in vec3 P,N; flat in vec2 C; uniform sampler2D tGate; uniform vec3 gC,gA; uniform float uIn;
      vec2 spin(vec2 p,int k){return k==0?p:k==1?vec2(-p.y,p.x):k==2?-p:vec2(p.y,-p.x);}
      vec3 face(int k,float lod){vec3 q=vec3(spin(P.xy,k),P.z);
        if(C.x!=0.){vec2 c=spin(C,k);q.y+=-abs(c.y)-c.y;}                              // each tower borrows the photo of a front tower
        vec3 s=seen(q,gC,gA); vec2 px=s.xy*1538.7377+vec2(829.5,1106.); return texture(tGate,(px-vec2(60.,90.))/vec2(1500.,1740.)).rgb;}
      void main(){
        if(uIn>0.&&C.x==0.&&P.y>-8.2&&abs(P.x)<mix(9.7,14.,uIn-1.)&&P.z<mix(13.6,40.,uIn-1.))discard;                           // inside, the photo of the hall takes over
        vec3 m=normalize(N); float wx=abs(m.x),wy=abs(m.y); wx=smoothstep(.30,.86,wx/(wx+wy+1e-4)); if(C.x==0.&&abs(m.z)<.99)wx=step(wy+.001,abs(m.x));
        vec3 a=face(m.y<0.?0:2,0.), b=face(m.x<0.?1:3,0.); vec3 c=mix(a,b,wx); c=c*c;
        // flood lamps at the foot, brighter on the side that faces the street
        float lamp=.62+.50*exp(-pow((P.z-15.)/15.,2.))+.16*smoothstep(30.,46.,P.z);
        float turn=.50+.62*clamp(dot(m,normalize(vec3(-.45,-.85,.12))),0.,1.); c*=lamp*turn*1.12;
        c*=mix(vec3(1.),vec3(.34,.30,.30),step(.9,m.z));
        float tunnel=smoothstep(-10.05,-7.2,-max(abs(P.x),abs(P.y)))*step(C.x*C.x,1.)*step(P.z,12.7); float under=smoothstep(-10.04,-9.7,-max(abs(P.x),abs(P.y)))*step(C.x*C.x,1.)*step(P.z,12.7); c=mix(c,vec3(.36,.19,.075)*(.75+.35*n(vec2(P.z*2.1,(P.x+P.y)*2.3)))*mix(1.,.55,smoothstep(8.,12.6,P.z)),under*.9); c*=1.-.72*tunnel;
        c=mix(c,vec3(.030,.034,.045),1.-exp(-max(length(P-uEye)-30.,0.)*.0011));
        o=vec4(grain(sqrt(c)),1.);}`);
    // A photograph pushed into relief by its measured depth.
    this.grid = g.grid(220, 150);
    this.pSky = g.program(`layout(location=0) in vec3 aP; uniform vec3 uR,uU,uF; out vec3 D; void main(){vec2 q=vec2(aP.x,aP.z*2.-1.);D=uF+uR*q.x+uU*q.y;gl_Position=vec4(q,.9999,1.);}`,
      `in vec3 D; void main(){vec3 d=normalize(D);float w=exp(-max(d.z,0.)*7.);vec3 c=mix(vec3(.026,.032,.052),vec3(.125,.078,.046),w*(.75+.25*d.y));o=vec4(grain(c),1.);}`);
    this.pRelief = g.program(`layout(location=0) in vec2 aU; uniform sampler2D tD; uniform vec3 cC,cA; uniform vec4 uK; uniform vec2 uFar; out vec2 U; out vec3 P;
      void main(){U=aU; float d=textureLod(tD,aU,0.).r*uK.z, Z=1./(uK.x*d+uK.y); Z=mix(uFar.x,Z,smoothstep(uFar.y*.3,uFar.y,d));
        vec2 u=vec2(aU.x-.5,(aU.y-.5)*uK.w)*${"1."}; float s=sin(-cA.z),k=cos(-cA.z); u=vec2(k*u.x-s*u.y,s*u.x+k*u.y); u/=FOCAL;
        s=sin(cA.x);k=cos(cA.x); float y=k+s*u.y, z=s-k*u.y; s=sin(cA.y);k=cos(cA.y); vec3 r=vec3(k*u.x+s*y,-s*u.x+k*y,z);
        P=cC+r*Z; gl_Position=uVP*vec4(P,1.);}`.replace("uniform vec2 uFar;", "uniform vec2 uFar; uniform float FOCAL;"), `in vec2 U; in vec3 P; uniform sampler2D tC; uniform vec4 uCut; uniform float uSoft,uLive,uNear,uBox;
      void main(){ if(P.y<uCut.x)discard; vec3 c=texture(tC,U,uSoft).rgb; float l=max(c.r,max(c.g,c.b));
        c*=1.+uLive*smoothstep(.62,1.,l)*(n(U*vec2(150.,96.)+uTime*vec2(.9,1.3))-.5)*.42;
        vec2 e=min(U,1.-U); float a=uFade*smoothstep(0.,.02,e.x)*mix(1.,smoothstep(uCut.z,uCut.y,P.y),step(.5,uCut.w))*smoothstep(0.,.04,U.y)*mix(1.,smoothstep(14.,60.,P.y-uEye.y)*(1.-smoothstep(20.,36.,abs(P.x))),uNear);
        a*=mix(1.,smoothstep(0.,.055,max(.386-U.x,U.x-.582)),uBox*(1.-smoothstep(.497,.513,U.y)));   // the photo was cut in a box around the gate, so its edges melt into the night
        if(a<.012)discard; o=vec4(grain(c),a);}`);
    // Street at the foot of the gate.
    this.quad = g.mesh((() => { const s = new Shape(); s.quad([-1, 0, 0], [1, 0, 0], [1, 0, 1], [-1, 0, 1], [0, 0, 1]); return s; })());
    this.pStreet = g.program(`layout(location=0) in vec3 aP; out vec3 P; void main(){P=vec3(aP.x*140.,mix(-190.,60.,aP.z),-.15);gl_Position=uVP*vec4(P,1.);}`, `in vec3 P;
      void main(){float d=max(abs(P.x)-9.,0.)+max(-10.-P.y,0.); float g=exp(-d*.055); vec2 q=P.xy; float s=n(q*vec2(1.7,.35))*.6+n(q*vec2(7.,1.6))*.4;
        vec2 t=abs(fract(q/vec2(1.5,1.1)+vec2(.5*mod(floor(q.y/1.1),2.),0.))-.5); float far=length(P-uEye); float j=smoothstep(.44,.5,max(t.x,t.y))*(1.-smoothstep(8.,40.,far));
        vec3 c=vec3(.050,.040,.036)+vec3(1.,.60,.24)*g*(.10+.30*s*s); c*=1.-.45*j; c=mix(c,vec3(.112,.071,.044),smoothstep(50.,150.,far));
        c+=vec3(.20,.115,.05)*(.45+.9*s)*exp(-length(max(abs(q)-13.,0.))*.05)*smoothstep(38.,105.,far);   // floodlight on the street, seen from afar
        o=vec4(grain(c),1.);}`);
    // Real people from a photograph, in the evening shadow.
    this.pPeople = g.program(`layout(location=0) in vec3 aP; uniform vec4 uAt; uniform float uFlip; out vec2 U; void main(){U=vec2(.5+aP.x*.5*uFlip,1.-aP.z);gl_Position=uVP*vec4(uAt.x+aP.x*8.9*uAt.w,uAt.y,aP.z*4.3*uAt.w-.1,1.);}`,
      `in vec2 U; uniform sampler2D tC; void main(){vec4 c=texture(tC,U);o=vec4(c.rgb,c.a*uFade);if(o.a<.01)discard;}`);
    // Bazaar lamps, out of focus as the eye settles on the gate.
    const L = [], col = [[1, .72, .36], [1, .60, .22], [1, .86, .62], [1, .42, .20], [.55, .95, .62], [.55, .80, 1], [1, .30, .34]]; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) { const y = 26 - rnd() * 95, sd = rnd() < .5 ? -1 : 1, k = col[(rnd() ** 1.7 * col.length) | 0], in_ = y > -20 ? 19 : 5; L.push(sd * (in_ + rnd() ** 1.4 * 52), y, 1 + rnd() ** 2 * 6, ...k, .2 + rnd() * .34, rnd()); }
    this.lamps = g.points(L, 420);
    this.pLamp = g.program(`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aC; uniform float uPx; out vec4 K;
      void main(){gl_Position=uVP*vec4(aP,1.); float d=max(gl_Position.w,.1); gl_PointSize=clamp(uPx*(aC.x*1.5/d+.006*aC.x*4.),2.,uPx*.075); K=vec4(aN,(.55+.45*sin(uTime*(1.5+aC.y*4.)+aC.y*40.)*.35)*smoothstep(1.,7.,d)*min(1.,16./d+.25));}`,
      `in vec4 K; void main(){float d=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(.86,1.,d))*(.42+.40*smoothstep(.5,.95,d))+.35*exp(-d*d*9.); o=vec4(K.rgb*K.a*a*uFade*1.05,0.);}`);
  },
  path: [ // progress, eye, look at, lens (degrees, up and down)
    [0, [3.98, -171.2, 15], [3.98, 0, 2], 45], [.16, [0, -162, 15.5], [1.5, 0, 15], 31], [.34, [-15, -112, 12.5], [0, 0, 20], 30], [.52, [-13, -60, 6.5], [-1, -6, 20], 46], [.70, [-3, -28, 2.6], [0, -6, 14], 60], [.84, [.2, -16.6, 2.1], [.2, 4, 10.4], 60], [1, [.6, -11, 2.1], [.3, 8, 13], 62],
  ],
  // the words come first at the top left, then at the bottom, so the gate makes room for them
  shift(p, W, H) { return H > W ? [0, mix(-.20, 0, ease(.16, .42, p)) + .20 * ease(.64, .8, p)] : [.13 * (1 - ease(.16, .4, p)) + .10 * ease(.62, .8, p), 0]; },
  lens(f, W, H, p) { const tall = H > W; return tall ? f + 9 * ease(.3, .6, p) - 5 * ease(.8, 1, p) : Math.min(f, 2 * Math.atan(Math.tan(31.5 * Math.PI / 180) * H / W) * 180 / Math.PI + 30 * ease(.15, .5, p)); },
  draw(g, p, cam) {
    const { gl } = g, inside = p > .3 && g.has("inside") && g.has("inside-d") ? 1 : 0;
    gl.depthMask(false); g.use(this.pSky, cam.frame); this.quad(); g.use(this.pStreet, { uFade: 1 }); this.quad(); gl.depthMask(true);
    if (inside) { g.use(this.pRelief, { tC: g.tex("inside"), tD: g.tex("inside-d"), cC: [1.75075, -17.05461, 1.6], cA: [.3466996, -.089426, -.0325516], FOCAL: .6837235, uK: [.0154813, .0227705, 5.53419, .75], uFar: [60, .3], uCut: [-9.9, 0, 0, 0], uBox: 0, uSoft: 0, uLive: 0, uNear: 0, uFade: 1 }); this.grid(); }
    g.use(this.pGate, { tGate: g.tex("gate"), gC: GATE_CAM.c, gA: GATE_CAM.a, uIn: inside && 1 + ease(-46, -32, cam.eye[1]), uFade: 1 }); this.gate();
    gl.depthMask(false);
    const near = (y) => ease(3.2, 6, y - cam.eye[1]) * ease(.17, .26, p);
    for (const [x, y, s, fl] of [[-15.5, -17, 1.02, -1], [15.5, -18, 1.02, -1], [0, -13.4, .86, 1]]) { const a = near(y); if (a > 0) { g.use(this.pPeople, { tC: g.tex("people"), uAt: [x, y, 0, s], uFlip: fl, uFade: a }); this.quad(); } }
    // the bazaar, seen from the roof where the photo was taken. It comes after the gate and its people, so it melts over them
    const f = 1 - ease(.20, .36, p);
    if (f > 0) { gl.depthMask(true); g.use(this.pRelief, { tC: g.tex("bazaar"), tD: g.tex("bazaar-d"), cC: [3.98169, -171.19365, 15], cA: [-.07665, 0, 0], FOCAL: .69, uK: [.00905194, .00557898, 6.334568, .64383562], uFar: [420, .1], uCut: [-1e3, -40, -20, 1], uBox: 1, uSoft: 1.8 * ease(.12, .36, p), uLive: 1, uNear: ease(.09, .20, p), uFade: f }); this.grid(); gl.depthMask(false); }
    const b = ease(.14, .3, p) * (1 - ease(.84, .95, p));
    if (b > 0) { gl.blendFunc(gl.ONE, gl.ONE); g.use(this.pLamp, { uPx: g.H, uFade: b }); this.lamps(); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }
    gl.depthMask(true);
  },
};

/* ---------- The Buddha of Hussain Sagar ---------- */
const LAKE = -6.3, SUN = [.10, .985, .14];
function pedestal() {
  const s = new Shape(), side = (k) => (x, y, z) => [[x, y, z], [-y, x, z], [-x, -y, z], [y, -x, z]][k];
  // tiers: half width, bottom, top (measured from the photo)
  for (const [w, a, b] of [[10.35, -.9, .34], [9.9, .34, 1.66], [8.72, 1.66, 4.5], [8.95, 4.4, 5.36], [7.35, 5.36, 6.86]]) {
    for (let k = 0; k < 4; k++) { const P = side(k); s.quad(P(-w, -w, a), P(w, -w, a), P(w, -w, b), P(-w, -w, b), P(0, -1, 0)); }
    s.quad([-w, -w, b], [w, -w, b], [w, w, b], [-w, w, b], [0, 0, 1]);
  }
  s.quad([-24, -22, -1], [27, -22, -1], [27, 22, -1], [-24, 22, -1], [0, 0, 1], [3, 0]);
  const round = [[6.25, 6.86], [6.3, 7.2], [6.1, 7.7], [5.75, 8.15], [5.95, 8.2], [6.1, 8.6], [6.12, 9.1], [5.9, 9.3], [5, 9.45], [3.9, 9.5], [3.9, 9.85], [3.3, 9.9], [3.3, 10.25], [2.95, 10.3], [2.95, 10.62], [.1, 10.62]], M = 72, base = s.v.length / 8;
  round.forEach(([r, z], j) => { const [r1, z1] = round[Math.min(j + 1, round.length - 1)], up = clamp((r - r1) / (Math.hypot(r - r1, z1 - z) || 1)); for (let i = 0; i <= M; i++) { const a = i / M * 2 * Math.PI; s.add([r * Math.cos(a), r * Math.sin(a), z], [Math.cos(a) * (1 - up * .8), Math.sin(a) * (1 - up * .8), up]); } });
  for (let j = 0; j < round.length - 1; j++) for (let i = 0; i < M; i++) { const a = base + j * (M + 1) + i, b = a + M + 1; s.i.push(a, a + 1, b + 1, a, b + 1, b); }
  return s;
}
// The statue was shaped to match a photograph taken straight on. The file is delta-coded and gzipped.
async function statueShape() {
  const buf = await new Response((await file("statue.bin")).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), u = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl)));
  let o = 4 + hl; const n = h.v * 5, v = new Float32Array(h.v * 8), idx = new Uint32Array(h.i), q = h.scale / 8191;
  for (let k = 0; k < 5; k++) for (let i = 0, a = 0, j = k * h.v; i < h.v; i++, j++) { a = (a + (u[o + j] | (u[o + n + j] << 8))) & 65535; v[i * 8 + k] = k < 3 ? a * q + h.min[k] : a / 63 * 2 - 1; }
  for (let i = 0; i < h.v; i++) { let x = v[i * 8 + 3], y = v[i * 8 + 4]; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z); v.set([x / l, y / l, z / l, 1, 0], i * 8 + 3); }
  o += n * 2;
  for (let i = 0, a = 0; i < h.i; i++) { const z = u[o + i] | (u[o + h.i + i] << 8) | (u[o + 2 * h.i + i] << 16) | (u[o + 3 * h.i + i] << 24); a += z & 1 ? -((z >>> 1) + 1) : z >>> 1; idx[i] = a; }
  return { v, i: idx };
}
const PANO = `uniform sampler2D tShore; vec3 pano(vec3 d,float lod){float el=degrees(asin(clamp(d.z,-1.,1.))),az=atan(d.x,d.y)/6.2831853; vec2 g=vec2(fract(az),(36.-el)/37.2);
  vec3 c=textureGrad(tShore,vec2(fract(az),clamp(g.y,.004,.996)),dFdx(vec2(d.x,0.))*.16*exp2(lod),vec2(0.,exp2(lod)/634.)).rgb; c*=c; return mix(c,vec3(.115,.125,.165),smoothstep(24.,38.,el));}
`;
const BUDDHA = {
  near: ["shore", "statue", "base", "island", "lions"], later: [], files: ["statue.bin"], sky: [.35, .30, .28],
  async build(g) {
    this.base = g.mesh(pedestal());
    this.quad = g.mesh((() => { const s = new Shape(); s.quad([-1, 0, 0], [1, 0, 0], [1, 0, 1], [-1, 0, 1], [0, 0, 1]); return s; })());
    this.pSky = g.program(`layout(location=0) in vec3 aP; uniform vec3 uR,uU,uF; out vec3 D; void main(){vec2 q=vec2(aP.x,aP.z*2.-1.);D=uF+uR*q.x+uU*q.y;gl_Position=vec4(q,.9999,1.);}`, `in vec3 D; ${PANO} void main(){o=vec4(grain(sqrt(pano(normalize(D),0.))),1.);}`);
    this.pStone = g.program(`layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aC; uniform float uMirror; out vec3 P,N; flat out float C;
      void main(){P=aP;N=aN;C=aC.x;vec3 q=aP; if(uMirror>0.){q.z=2.*uLake-q.z; q.x+=(sin(aP.z*2.1+uTime*1.3)*.10+sin(aP.z*5.7-uTime*1.9)*.05)*clamp((aP.z-uLake)*.12,.2,1.);} gl_Position=uVP*vec4(q,1.);}`.replace("uniform float uMirror;", "uniform float uMirror,uLake;"), `in vec3 P,N; flat in float C; uniform sampler2D tStatue,tBase; uniform vec3 uSun; uniform float uMirror;
      vec2 spin(vec2 p,int k){return k==0?p:k==1?vec2(-p.y,p.x):k==2?-p:vec2(p.y,-p.x);}
      vec3 face(int k){vec3 s=seen(vec3(spin(P.xy,k),P.z),vec3(.61,-83.,.46),vec3(.18697,0.,0.));vec2 px=s.xy*5360.+vec2(829.5,1106.);return texture(tBase,(px-vec2(20.,1440.))/vec2(1580.,772.)).rgb;}
      void main(){
        vec3 m=normalize(N),c; float hi=1.;
        if(C>2.5){c=mix(vec3(.030,.040,.018),vec3(.085,.070,.042),n(P.xy*.6))*(.55+.7*n(P.xy*3.1));}
        else if(C>.5){
          vec2 u=vec2(P.x*65.625+300.,1100.-(P.z-10.6)*65.625); vec2 t=vec2((u.x-60.)/460.*(532./636.),(u.y-40.)/1072.);
          vec3 f=texture(tStatue,t).rgb; f*=f;
          // the sides and back: the same pleated stone, carried round
          float a=atan(P.x+.1,P.y), w=abs(fract(a*.72)*2.-1.); vec3 b=textureGrad(tStatue,vec2(mix(.858,.995,w),t.y),vec2(dFdx(P.x+P.y)*.05,0.),vec2(0.,dFdy(P.z)/17.)).rgb; b=b*b*vec3(1.02,1.,.92)*.86; float hd=smoothstep(23.2,23.9,P.z); b=mix(b,vec3(.30,.285,.245)*(.80+.4*n(vec2(a*14.,P.z*9.))),hd);
          c=mix(b,f,smoothstep(.12,.52,-m.y));
        } else {
          float wx=abs(m.x),wy=abs(m.y); wx=smoothstep(.36,.72,wx/(wx+wy+1e-4)); vec3 a=face(m.y<0.?0:2),b=face(m.x<0.?1:3); c=mix(a,b,wx); c*=c; if(m.z>.9)c=vec3(.34,.32,.27)*(.7+.5*n(P.xy*2.3));
        }
        // evening: cool sky above, lamps at the foot, the sun low behind the city
        float lamp=max(0.,dot(m,normalize(vec3(P.xy*.55,-7.+(P.z-10.)*.0)/9.+vec3(m.xy*.8,0.)))); float up=smoothstep(27.,8.,P.z);
        vec3 l=vec3(.30,.30,.37)*(.62+.38*m.z)+vec3(1.,.71,.42)*(.52+.66*up)*lamp*(.55+.45*max(0.,dot(m,normalize(vec3(-.55,-.8,.1)))))+vec3(1.15,.52,.17)*pow(max(0.,dot(m,uSun)),1.3);
        l+=vec3(1.,.55,.2)*.8*pow(1.-abs(dot(m,normalize(uEye-P))),3.)*smoothstep(-.35,.6,dot(m,uSun));
        c=pow(c,vec3(1.18))*l*1.42; c=c/(1.+c*.25); o=vec4(grain(sqrt(c)),uFade);}`);
    // Real cut-outs: the island's edge with its palms and boats, and the stone lions.
    this.pCard = g.program(`layout(location=0) in vec3 aP; uniform vec3 uO,uX; uniform vec2 uZ; uniform vec4 uUV; uniform float uMirror,uLake; out vec2 U; out vec3 P;
      void main(){vec3 p=uO+uX*aP.x; p.z=mix(uZ.x,uZ.y,aP.z); P=p; U=mix(uUV.xy,uUV.zw,vec2(aP.x*.5+.5,1.-aP.z)); if(uMirror>0.)p.z=2.*uLake-p.z; gl_Position=uVP*vec4(p,1.);}`, `in vec2 U; in vec3 P; uniform sampler2D tC; uniform vec3 uTone; void main(){vec4 c=texture(tC,U); if(c.a<.35)discard; vec3 k=c.rgb*c.rgb*uTone; o=vec4(grain(sqrt(k)),smoothstep(.35,.75,c.a)*uFade);}`);
    this.pWater = g.program(`layout(location=0) in vec3 aP; uniform float uLake; out vec3 P; void main(){float r=mix(.0,1400.,aP.z*aP.z);P=vec3(aP.x*1400.,(aP.z*2.-1.)*1400.,uLake);gl_Position=uVP*vec4(P,1.);}`, `in vec3 P; ${PANO}
      void main(){vec3 v=P-uEye;float d=length(v);v/=d; vec2 q=P.xy; float k=1./(1.+d*.010);
        vec2 r=vec2(n(q*vec2(.55,.9)+uTime*vec2(.35,.5))-.5,n(q*vec2(.8,.6)+vec2(9.,uTime*.55))-.5)+.6*vec2(n(q*vec2(1.9,2.6)-uTime*.7)-.5,n(q*vec2(2.3,1.7)+uTime*.8+5.)-.5)+.5*vec2(n(q*.13+uTime*.05)-.5,n(q*.11-uTime*.06)-.5);
        vec3 m=normalize(vec3(r*vec2(.16,.24)*k+r*.02,1.)); vec3 q3=reflect(v,m); q3.z=abs(q3.z)+.01; q3=normalize(q3); float f=.06+.94*pow(1.-max(dot(-v,m),0.),3.2);
        vec3 c=mix(vec3(.018,.030,.036),pano(q3,2.6)*.92,clamp(f,0.,1.)); float far=smoothstep(200.,1100.,d); c=mix(c,pano(normalize(vec3(v.xy,.012)),2.)*.8,far*.6);
        o=vec4(grain(sqrt(c)),mix(.80,1.,smoothstep(60.,220.,d)));}`);
    this.statue = g.mesh(await statueShape());
    // home only: the side with the words goes dark, and stays warm while it does
    this.pShade = g.program(`layout(location=0) in vec3 aP; out vec2 U; void main(){U=vec2(aP.x*.5+.5,aP.z);gl_Position=vec4(aP.x,aP.z*2.-1.,0.,1.);}`, `in vec2 U; uniform float uTall,uAdd; void main(){float t=uTall>.5?1.-smoothstep(.34,.66,U.y):smoothstep(.40,.74,U.x);o=vec4(uAdd>.5?vec3(.092,.050,.027)*t:pow(vec3(.13,.055,.026),vec3(t)),1.);}`);
  },
  where(p, W, H, pass, time) {
    if (pass) {                                                       // home: one screen, and the statue turns as the page goes by
      const up = W <= 760, a = mix(-.75, .55, p) + Math.sin(time * .16) * .03, R = up ? 66 : 60;
      return { eye: [Math.sin(a) * R, -Math.cos(a) * R, mix(2.4, 8, p)], at: [0, 0, 14.2], fov: up ? 50 : 38, shift: up ? [0, .31] : [-.29, 0] };
    }
    const tall = H > W, turn = -.42 + p * 6.98, a = turn;          // a little more than once around, ending at the face
    const e = ease(0, 1, p), R = mix(mix(70, 52, ease(0, .22, p)), 39, ease(.3, 1, p)) * (tall ? 1.18 : 1), z = 1.6 + 6.3 * Math.sin(Math.PI * clamp(p * 1.05)) + 4 * e;
    const at = [0, 0, mix(12.5, 17.4, e)], eye = [Math.sin(a) * R, -Math.cos(a) * R, z];
    // the words sit on one side, so the statue stands on the other
    const s = tall ? [0, mix(-.02, .24, ease(.42, .56, p))] : [mix(-.34, .36, ease(.36, .52, p)), 0];
    return { eye, at, fov: tall ? 50 : mix(38, 37, e), shift: s };
  },
  draw(g, p, cam) {
    const { gl } = g, stone = { tStatue: g.tex("statue"), tBase: g.tex("base"), uSun: SUN, uLake: LAKE }, tone = [1.5, 1.35, 1.2], pic = g.tex("island"), lion = g.tex("lions");
    // the island's edge, the same real photo on each of its four sides
    const edges = [[[1.5, -22, 0], [26, 0, 0], 0], [[27.5, 0, 0], [0, 26, 0], 1], [[1.5, 22, 0], [-26, 0, 0], 0], [[-24.5, 0, 0], [0, -26, 0], 1]];
    const cards = (mirror) => {
      const far = edges.map((k) => [k, (k[0][0] - cam.eye[0]) ** 2 + (k[0][1] - cam.eye[1]) ** 2]).sort((x, y) => y[1] - x[1]);
      for (const [[o, x, flip], d] of far) { const off = Math.abs(x[0] ? cam.eye[1] - o[1] : cam.eye[0] - o[0]), out = x[0] ? cam.eye[1] * o[1] > 0 && Math.abs(cam.eye[1]) > 22 : cam.eye[0] * o[0] > 0 && Math.abs(cam.eye[0]) > 25, clear = out ? ease(15, 27, off) : 1; if (clear < .02) continue; const back = far.indexOf(far.find((f) => f[0][0] === o)) < 2; g.use(this.pCard, { tC: pic, uO: o, uX: x, uZ: [LAKE - .1, 4.1], uUV: flip ? [1, 0, 0, 1] : [0, 0, 1, 1], uTone: back ? [.8, .8, .8] : tone, uMirror: mirror, uLake: LAKE, uFade: clear }); this.quad(); }
    };
    gl.depthMask(false); g.use(this.pSky, { ...cam.frame, tShore: g.tex("shore") }); this.quad(); gl.depthMask(true);
    g.use(this.pStone, { ...stone, uMirror: 1, uFade: 1 }); this.base(); this.statue(); cards(1);
    gl.depthMask(false); g.use(this.pWater, { tShore: g.tex("shore"), uLake: LAKE, uFade: 1 }); this.quad(); gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    g.use(this.pStone, { ...stone, uMirror: 0, uFade: 1 }); this.base(); this.statue();
    const r = cam.frame.uR, l = Math.hypot(r[0], r[1]);
    for (const [w, z] of [[8.35, 5.36], [6.8, 6.86]]) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const right = (sx * w * r[0] + sy * w * r[1]) > 0, u = right ? (w > 8 ? .75 : .5) : (w > 8 ? 0 : .25); g.use(this.pCard, { tC: lion, uO: [sx * w, sy * w, 0], uX: [r[0] / l * .47, r[1] / l * .47, 0], uZ: [z - .06, z + 1.18], uUV: [u + .004, 0, u + .246, 1], uTone: [.95, .82, .68], uMirror: 0, uLake: LAKE, uFade: 1 }); this.quad();
    }
    cards(0);
    if (g.pass) { gl.disable(gl.DEPTH_TEST); const uTall = g.narrow ? 1 : 0; gl.blendFunc(gl.DST_COLOR, gl.ZERO); g.use(this.pShade, { uTall, uAdd: 0 }); this.quad(); gl.blendFunc(gl.ONE, gl.ONE); g.use(this.pShade, { uTall, uAdd: 1 }); this.quad(); }
  },
};

const SCENES = { charminar: CHARMINAR, buddha: BUDDHA };

/* ---------- the small engine ---------- */
const small = () => matchMedia("(max-width:760px), (pointer:coarse)").matches;
const SMALLER = new Set(["bazaar", "gate", "inside", "shore", "base"]), KEPT = new Map();
function file(name, priority = "auto") {
  const url = `images/3d/${name.includes(".") ? name : name + (small() && SMALLER.has(name) ? "-s" : "") + ".webp"}`;
  if (!KEPT.has(url)) KEPT.set(url, fetch(url, { priority }).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.blob(); }).catch((e) => { KEPT.delete(url); throw e; }));
  return KEPT.get(url);
}
const picture = async (name) => createImageBitmap(await file(name), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
// Fetch a scene's files without drawing anything.
export function prepare(which) { return Promise.all([...SCENES[which].near, ...(SCENES[which].files || []), ...SCENES[which].later].map((n) => file(n, "low"))).catch(() => {}); }
function engine(gl) {
  const T = {}, P = [], ext = gl.getExtension("EXT_texture_filter_anisotropic");
  const g = {
    gl, H: 0, common: {},
    program(vs, fs) {
      const c = (t, s) => { const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k); return k; }, p = gl.createProgram(), a = c(gl.VERTEX_SHADER, HEAD + vs), b = c(gl.FRAGMENT_SHADER, HEAD + FRAG + fs);
      gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p));
      return { p, at: {} };
    },
    use(k, u) {
      gl.useProgram(k.p); let unit = 0;
      for (const [n, v] of [...Object.entries(g.common), ...Object.entries(u)]) {
        const l = n in k.at ? k.at[n] : (k.at[n] = gl.getUniformLocation(k.p, n)); if (l === null) continue;
        if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); }
        else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length) gl[`uniform${v.length}fv`](l, v); else gl.uniform1f(l, v);
      }
    },
    attach(data, sizes, idx) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const st = sizes.reduce((a, b) => a + b) * 4; let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); o += n * 4; });
      if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
      return vao;
    },
    mesh(s) { const v = g.attach(s.v instanceof Float32Array ? s.v : new Float32Array(s.v), [3, 3, 2], s.i instanceof Uint32Array ? s.i : new Uint32Array(s.i)), n = s.i.length; return () => { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); }; },
    points(a, n) { const v = g.attach(new Float32Array(a), [3, 3, 2]); return () => { gl.bindVertexArray(v); gl.drawArrays(gl.POINTS, 0, n); }; },
    grid(a, b) {
      const u = [], i = []; for (let y = 0; y <= b; y++) for (let x = 0; x <= a; x++) u.push(x / a, y / b);
      for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const k = y * (a + 1) + x; i.push(k, k + 1, k + a + 2, k, k + a + 2, k + a + 1); }
      const v = g.attach(new Float32Array(u), [2], new Uint32Array(i)); return () => { gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, i.length, gl.UNSIGNED_INT, 0); };
    },
    put(name, im) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === "shore" ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 4); T[name] = t; im.close?.();
    },
    tex: (n) => T[n], has: (n) => n in T,
  };
  return g;
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function camera(eye, at, fov, aspect, shift = [0, 0]) {
  const f = unit(at.map((v, i) => v - eye[i])), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), t = 1 / Math.tan(fov * Math.PI / 360), a = .4, b = 1500, A = (b + a) / (a - b), B = 2 * a * b / (a - b);
  const V = [r[0], u[0], -f[0], r[1], u[1], -f[1], r[2], u[2], -f[2]], e = [-dot(r, eye), -dot(u, eye), dot(f, eye)], sx = t / aspect, m = new Float32Array(16);
  for (let c = 0; c < 4; c++) { const x = c < 3 ? V[c * 3] : e[0], y = c < 3 ? V[c * 3 + 1] : e[1], z = c < 3 ? V[c * 3 + 2] : e[2]; m.set([sx * x - shift[0] * z, t * y - shift[1] * z, A * z + (c === 3 ? B : 0), -z], c * 4); }
  return { eye, vp: m, frame: { uR: r.map((v) => v * aspect / t), uU: u.map((v) => v / t), uF: f } };
}
// A smooth line through the stops of a path.
function along(path, p) {
  let i = 0; while (i < path.length - 2 && p > path[i + 1][0]) i++;
  const K = (j) => path[clamp(j, 0, path.length - 1)], [a, b, c, d] = [K(i - 1), K(i), K(i + 1), K(i + 2)], t = clamp((p - b[0]) / (c[0] - b[0])), w = c[0] - b[0];
  const go = (q) => { const [y0, y1, y2, y3] = [a, b, c, d].map(q), m1 = a === b ? (y2 - y1) : (y2 - y0) / (c[0] - a[0]) * w, m2 = c === d ? (y2 - y1) : (y3 - y1) / (d[0] - b[0]) * w, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * y2 + (t3 - t2) * m2; };
  return { eye: [0, 1, 2].map((k) => go((s) => s[1][k])), at: [0, 1, 2].map((k) => go((s) => s[2][k])), fov: go((s) => s[3]) };
}

export async function start({ canvas, which, pass, onReady }) {
  const scene = SCENES[which], phone = small();
  const loads = scene.near.map((n) => picture(n));
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl2");
  const g = engine(gl), built = scene.build(g);
  let dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.6), W = 0, H = 0, p = 0, target = 0, time = 0, live = false, gone = false, raf = 0, last = 0, slow = 16;
  (await Promise.all(loads)).forEach((im, i) => g.put(scene.near[i], im));
  await built;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (gone || !w || !h || (w === W && Math.abs(h - H) < 90)) return;       // ignore the phone's address bar moving
    W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  function draw() {
    if (gone || !W) return;
    const w = canvas.width, h = canvas.height, at = scene.where ? scene.where(p, W, H, pass, time) : along(scene.path, p), cam = camera(at.eye, at.at, scene.lens ? scene.lens(at.fov, W, H, p) : at.fov, w / h, at.shift || scene.shift(p, W, H));
    gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    gl.clearColor(...scene.sky, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    g.H = h; g.pass = pass; g.narrow = W <= 760; g.common = { uVP: cam.vp, uEye: cam.eye, uTime: time }; scene.draw(g, p, cam);
  }
  function frame(now) {
    raf = live ? requestAnimationFrame(frame) : 0;
    const dt = clamp(now - last, 0, 100); last = now; slow = slow * .95 + dt * .05; time += dt / 1000;
    if (slow > 28 && dpr > .9) { dpr = Math.max(.9, dpr - .25); W = 0; resize(); slow = 16; }  // a struggling phone draws fewer pixels
    p = clamp(p + (target - p) * (1 - Math.exp(-dt / 130))); draw();
  }
  addEventListener("resize", resize); resize(); draw(); onReady?.();
  const rest = Promise.all((scene.later || []).map(async (n) => { const im = await picture(n); if (!gone) { g.put(n, im); draw(); } }));
  rest.catch((e) => console.warn("3D scene: a part did not load", e));
  return {
    set(v) { target = clamp(v); },
    jump(v) { target = p = clamp(v); resize(); draw(); },
    run(on) { if (gone || on === live) return; live = on; if (on) { resize(); last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); },
    dispose() { gone = true; live = false; cancelAnimationFrame(raf); removeEventListener("resize", resize); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    all: rest, stats: () => ({ dpr, frameMs: +slow.toFixed(1), size: [canvas.width, canvas.height] }),
  };
}
