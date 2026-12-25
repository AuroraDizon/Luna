// The Sun and the Moon as they are now. The graphics card draws them a dot at a time, so that the Sun's
// surface can churn all day without keeping the computer busy.

const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const COMMON = `precision highp float;
varying vec2 v; uniform float time,reach,edge; uniform vec3 shade; uniform sampler2D grain,map;
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); vec2 u=(i.xy+vec2(37.,17.)*i.z)+f.xy; vec2 g=texture2D(grain,(u+.5)/256.).yx; return mix(g.x,g.y,f.z); }
float fbm(vec3 x){ float s=0.,k=.5; for(int i=0;i<5;i++){ s+=k*n3(x); x=x*2.03+vec3(11.3,5.7,3.1); k*=.5; } return s/.96875; }
float fbm3(vec3 x){ return (n3(x)*.5+n3(x*2.03+7.1)*.25+n3(x*4.1+3.7)*.125)/.875; }
`;

// Like NASA's pictures of the Sun in extreme ultraviolet, with the sunspots of ordinary light.
const SUN = COMMON + `
const int SPOTS=5; uniform vec4 spot[SPOTS]; // direction, and how big it is just now
vec3 ramp(float t){ // from the deep color of the shade, through it, to nearly white
  vec3 deep=shade*shade*shade*.42+shade*.035, light=mix(shade,vec3(1.,.97,.86),.80);
  t=clamp(t,0.,1.3); vec3 c=mix(deep*.12,deep,smoothstep(0.,.26,t)); c=mix(c,shade*.80,smoothstep(.14,.66,t)); c=mix(c,mix(shade,light,.30),smoothstep(.50,.92,t)); return mix(c,light,smoothstep(.80,1.30,t));
}
void main(){
  vec2 q=v*reach; float d=length(q); vec3 col=vec3(0.); float a=0.;
  float cover=clamp((1.-d)*edge+.5,0.,1.);
  if(cover>0.){
    float z=sqrt(max(0.,1.-d*d)); vec3 n=vec3(q,z);
    float turn=time*.0006, c=cos(turn), s=sin(turn); vec3 P=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c); // it turns, very slowly
    vec3 w=vec3(fbm3(P*4.+vec3(0.,0.,time*.012)),fbm3(P*4.+vec3(9.,2.,time*.011)),fbm3(P*4.+vec3(4.,7.,-time*.012)))-.5;
    vec3 F=P+w*.10;
    float broad=fbm3(F*2.3+vec3(0.,time*.004,5.)), cells=fbm(F*15.+vec3(time*.035,0.,time*.02)), fine=fbm(P*52.+w*5.+vec3(0.,time*.09,-time*.06));
    float net=1.-abs(2.*fbm3(F*21.+vec3(time*.03,3.,0.))-1.); net*=net*net; // the bright net between the cells
    float t=.41+.44*(broad-.5)+.66*(cells-.5)+.62*(fine-.5)+.20*(net-.5);
    // a few long, dark filaments
    float line=abs(fbm(P*vec3(1.6,3.1,1.6)+w*.55+20.)-.5); t-=.20*(1.-smoothstep(.004,.030,line+.035*fine-.012))*smoothstep(.50,.60,fbm3(P*2.7+44.));
    float umbra=0., penumbra=0., plage=0., loops=0.;
    for(int i=0;i<SPOTS;i++){ vec4 S=spot[i]; if(S.w<=0.) continue;
      float g=distance(P,S.xyz); if(g>S.w*10.) continue;
      float ragged=g/S.w+1.5*(fbm(P*38.+S.xyz*9.+time*.004)-.5)+.6*(fine-.5);
      // each is trailed by a smaller one, as they mostly are
      vec3 m=S.xyz+normalize(cross(vec3(0.,1.,.12),S.xyz))*S.w*2.7; float r2=distance(P,m)/(S.w*.55)+2.4*(fbm(P*44.+S.xyz*5.)-.5);
      umbra=max(umbra,max(1.-smoothstep(.44,.60,ragged),1.-smoothstep(.36,.62,r2)));
      vec3 e=normalize(P-S.xyz+1e-5), side=normalize(cross(vec3(0.,1.,.12),S.xyz)); float ray=.5+.5*sin(atan(dot(e,cross(S.xyz,side)),dot(e,side))*38.+5.*cells);
      penumbra=max(penumbra,max(1.-smoothstep(.72,1.22+.12*ray,ragged),1.-smoothstep(.72,1.3,r2))*.92);
      vec3 mid=mix(S.xyz,m,.5); float far=distance(P,mid)/S.w, near=exp(-far*far*.045);
      plage+=near*smoothstep(.36,.66,cells*.75+net*.30+.05*sin(time*.23+float(i)*2.));
      // loops of hot gas arch from one to the other
      float oval=length(vec2(dot(P-mid,side),2.1*dot(P-mid,cross(S.xyz,side))))/S.w+.5*(cells-.5); loops+=near*pow(.5+.5*sin(oval*9.-time*.12),5.)*smoothstep(1.2,1.9,oval)*(1.-smoothstep(3.6,5.2,oval));
    }
    t+=(.40*min(plage,1.15)+.16*min(loops,1.))*(1.-penumbra); t=mix(t,.20+.16*fine+.05*cells,penumbra*(1.-umbra)); t=mix(t,.02+.05*fine,umbra);
    t*=.50+.60*pow(z,.55); t+=.26*pow(1.-z,5.)*(.5+.9*cells); // darker towards the edge, with a thin bright skin
    col=ramp(t*1.18+.05); a=1.;
  }
  if(cover<1.){
    float h=max(0.,d-1.), g=atan(q.y,q.x); vec2 o=q/d; vec3 R=vec3(o*3.2,time*.004), w0=vec3(fbm3(vec3(o*9.,h*9.)))*1.6;
    float wide=fbm(R+3.), thread=fbm(vec3(o*15.,h*2.2-time*.016)), k=exp(-h*30.)*.62+exp(-h*7.)*.30*(.35+1.2*wide)*(.45+1.1*thread)+exp(-h*2.7)*.075;
    // prominences: glowing gas held up in arches at the edge
    float up=smoothstep(.58,.70,fbm(vec3(o*2.6,time*.0035)+31.)), tall=.03+.13*fbm3(vec3(o*6.,time*.006+8.));
    float wisp=fbm(vec3(o*22.+vec2(h*7.,-h*9.),h*15.-time*.04)), strand=1.-abs(2.*fbm(vec3(o*13.,h*17.+time*.02)+w0)-1.);
    float flame=up*(1.-smoothstep(tall*.2,tall,h))*smoothstep(.62,.98,strand*.72+wisp*.55);
    k*=1.-smoothstep(reach*.72,reach,d);
    vec3 halo=mix(shade,vec3(1.),.25*exp(-h*22.))*k; halo+=shade*vec3(1.,.72,.62)*flame*.80; float al=clamp(max(max(halo.r,halo.g),halo.b),0.,1.);
    col=col*cover+halo*(1.-cover); a=cover+al*(1.-cover);
  }
  gl_FragColor=vec4(min(col,vec3(1.)),a);
}`;

// NASA's map of the Moon, lit from where the Sun is.
const MOON = COMMON + `
uniform vec2 sun; uniform float glow,up,there; const float PI=3.14159265;
vec3 look(vec2 u){ return texture2D(map,vec2(fract(u.x),clamp(u.y,.001,.999))).rgb; }
float shine(vec2 u){ return dot(look(u),vec3(.3333)); }
void main(){
  vec2 q=v*reach*up; float d=length(q); vec3 col=vec3(0.); float a=0.;
  float cover=clamp((1.-d)*edge+.5,0.,1.), full=.5+.5*sun.y;
  if(cover>0.){
    float z=sqrt(max(0.,1.-d*d)); vec2 u=vec2(atan(q.x,z)/(2.*PI)+.5,acos(clamp(q.y,-1.,1.))/PI); vec2 e=vec2(1.1/1024.,0.);
    float gx=shine(u+e.xy)-shine(u-e.xy), gy=shine(u+e.yx)-shine(u-e.yx);
    float grit=(fbm(vec3(q,z)*62.)-.5)*.035; vec3 m=look(u)*(1.+grit*2.);
    float flat_=q.x*sun.x+z*sun.y, low=1.-smoothstep(.05,.75,flat_), rough=flat_-(gx+grit*low)*(1.1*low+.35)*sun.x*1.5-(gx+gy)*.35*.55;
    float lit=smoothstep(-.03,.30,rough)*(.30+.70*pow(clamp(rough,0.,1.),.62));
    vec3 full_=pow(clamp(pow(m,vec3(1.22))*1.62*(lit+.030*vec3(.75,.95,1.35)),0.,1.),vec3(.96))*shade; full_=min(full_,vec3(1.));
    // below the horizon it's a ghost of itself: the same phase, hardly there, with the stars showing through
    float pale=dot(pow(m,vec3(.8)),vec3(.3333))*(.035+.13*smoothstep(-.05,.45,rough)); vec3 silver=mix(shade,vec3(.80,.86,.95),.55);
    col=mix(silver*pale,full_,there); a=mix(.42,1.,there);
  }
  float rim=(1.-there)*exp(-pow((d-1.+1.2/edge)*edge/1.15,2.))*(.30+.38*smoothstep(-.6,.9,q.x*sun.x+sun.y*.6)); // a thin silver outline
  col*=cover; a*=cover;
  if(cover<1.&&glow*there>0.){ // moonlight in thin air: strongest beside the part that's lit
    float h=max(0.,d-1.), side=smoothstep(-.9,.9,(q.x/d)*sun.x+sun.y), k=(exp(-h*15.)*.42+exp(-h*4.2)*.20+exp(-h*1.7)*.05)*(.12+.88*full)*side;
    k*=glow*there*(.92+.16*fbm3(vec3(q*2.2,time*.05)))*(1.-smoothstep(reach*.70,reach,d));
    vec3 light=shade*vec3(.86,.93,1.); col+=light*k*(1.-cover); a+=k*(1.-cover);
  }
  col+=mix(shade,vec3(.80,.86,.95),.55)*rim*(1.-col); a=max(a,a+rim*(1.-a));
  gl_FragColor=vec4(min(col,vec3(1.)),a);
}`;

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
export const REACH = 1.9; // how far the picture goes, in radii of the Sun or Moon: there's light round both

function dice(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }
// Sunspots come up near the equator, live for a while and fade; another then comes up somewhere else.
const LIFE = 1500; // seconds
function spots(time) {
  const out = [];
  for (let i = 0; i < 5; i++) {
    const n = Math.floor(time / LIFE + i / 5 + 4), age = time / LIFE + i / 5 + 4 - n, r = dice(n * 131 + i * 7919 + 11); r(); r(); r();
    const lat = (n + i & 1 ? -1 : 1) * (.12 + .42 * r()), lon = ((i * 2 % 5) / 5 - .4 + .3 * (r() - .5)) * 2 - (n - 4 - i / 5 + .5) * LIFE * .0006, size = (.020 + .030 * r() ** 2) * Math.min(1, Math.sin(Math.PI * age) * 2.2);
    out.push(Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat), size);
  }
  return out;
}

/** Draws into a canvas. Gives nothing back if the graphics card can't; the faces then use a still picture. */
export function liveSky(canvas, moonMap) {
  const gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power'}); if (!gl) return null;
  const compile = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const program = text => {
    const p = gl.createProgram(); gl.attachShader(p, compile(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, text)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]));
    const at = {}; return {p, at: n => at[n] ??= gl.getUniformLocation(p, n)};
  };
  let made = {};
  const texture = (unit, wrap, fill) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); fill(); for (const [k, x] of [['TEXTURE_WRAP_S', wrap], ['TEXTURE_WRAP_T', wrap], ['TEXTURE_MIN_FILTER', 'LINEAR'], ['TEXTURE_MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl[k], gl[x]); };
  function begin() {
    made = {}; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    // noise, laid out so that one look at it gives two neighbouring layers
    const r = dice(77), base = Uint8Array.from({length: 65536}, () => r() * 256), px = new Uint8Array(65536 * 4);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y * 256 + x; px[i * 4 + 1] = base[i]; px[i * 4] = base[(y + 17 & 255) * 256 + (x + 37 & 255)]; px[i * 4 + 3] = 255; }
    texture(0, 'REPEAT', () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, px));
    if (moonMap) texture(1, 'REPEAT', () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, moonMap));
  }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', begin);
  begin();
  /** what: 'sun' or 'moon'. time is in seconds; angle is the Moon's, 0 new and 180 full; glow is 0 to about 1; there is 1 when it's up and 0 when it's a ghost. */
  return function draw(what, {time, size, shade, angle = 0, glow = 1, south = false, there = 1}) {
    if (gl.isContextLost()) return;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    const {p, at} = made[what] ||= program(what === 'sun' ? SUN : MOON); gl.useProgram(p); gl.viewport(0, 0, size, size);
    gl.uniform1i(at('grain'), 0); gl.uniform1f(at('time'), time); gl.uniform1f(at('reach'), REACH); gl.uniform1f(at('edge'), size / 2 / REACH); gl.uniform3fv(at('shade'), hex(shade));
    if (what === 'sun') gl.uniform4fv(at('spot'), spots(time));
    else { const a = angle * Math.PI / 180; gl.uniform1i(at('map'), 1); gl.uniform2f(at('sun'), Math.sin(a), -Math.cos(a)); gl.uniform1f(at('glow'), glow); gl.uniform1f(at('there'), there); gl.uniform1f(at('up'), south ? -1 : 1); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
