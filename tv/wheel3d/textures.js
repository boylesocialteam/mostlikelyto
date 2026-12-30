// Materials are painted by the GPU once at start-up, so there are no image files to load or license.
import {WebGLRenderTarget, HalfFloatType, RepeatWrapping, LinearMipmapLinearFilter, Scene, OrthographicCamera, Mesh, PlaneGeometry, ShaderMaterial, CanvasTexture, SRGBColorSpace, NoToneMapping} from '../vendor/three.js'
import {ORDER} from './shape.js'

const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p,vec2 w){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 #define C(a,b) h1(mod(i+vec2(a,b),w))
 return mix(mix(C(0.,0.),C(1.,0.),f.x),mix(C(0.,1.),C(1.,1.),f.x),f.y);}
float fb(vec2 p,vec2 w){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,w);p*=2.;w*=2.;a*=.5;}return s;}`
function bake(renderer, w, h, body) {
  const rt = new WebGLRenderTarget(w, h, {type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), depthBuffer: false})
  const mat = new ShaderMaterial({vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,0.,1.);}', fragmentShader: `varying vec2 v;${NOISE}\nvoid main(){${body}}`, depthTest: false, depthWrite: false})
  const scene = new Scene(), quad = new Mesh(new PlaneGeometry(1, 1), mat); quad.frustumCulled = false; scene.add(quad)
  const tone = renderer.toneMapping; renderer.toneMapping = NoToneMapping
  renderer.setRenderTarget(rt); renderer.render(scene, new OrthographicCamera()); renderer.setRenderTarget(null); renderer.toneMapping = tone
  mat.dispose(); quad.geometry.dispose()
  return rt.texture
}
// Grain runs along u. One tile is about 4 units long and 1 unit across.
export const wood = (r, size, dark, mid, light) => bake(r, size, size, `
 vec2 p=v;
 float drift=fb(p*vec2(2.,2.),vec2(2.));
 float bend=p.y+.16*(drift-.5)+.03*vn(p*vec2(6.,4.),vec2(6.,4.));
 // Growth rings of uneven width: summed noise across the grain, not a regular wave.
 float ring=.55*vn(vec2(p.x*2.,bend*13.),vec2(2.,4096.))+.45*vn(vec2(p.x*3.,bend*37.),vec2(3.,4096.));
 ring=smoothstep(.12,.9,ring);
 float line=vn(vec2(p.x*6.,bend*120.),vec2(6.,4096.));
 float fine=vn(vec2(p.x*20.,bend*390.),vec2(20.,4096.));
 float pore=smoothstep(.78,.97,vn(vec2(p.x*34.,p.y*300.),vec2(34.,300.)))*(.35+.65*ring);
 float flame=fb(vec2(p.x*7.,p.y*3.),vec2(7.,3.));
 float k=clamp(.10+.50*ring+.20*(line-.5)+.15*(fine-.5)+.75*(flame-.42),0.,1.);
 vec3 c=mix(vec3(${dark}),vec3(${mid}),smoothstep(0.,.52,k));c=mix(c,vec3(${light}),smoothstep(.45,1.,k));
 c*=1.-.42*pore;
 gl_FragColor=vec4(c,1.);`)
// Woven wool: soft mottling plus short crossing fibres. rgb is a tint, not a pattern.
export const felt = (r, size) => bake(r, size, size, `
 float a=vn(v*vec2(500.,170.),vec2(500.,170.)),b=vn(v.yx*vec2(490.,160.)+7.,vec2(490.,160.)),m=fb(v*5.,vec2(5.));
 float n=.72+.30*a*b+.24*(a-.5)*(b-.2)+.20*(m-.5);
 gl_FragColor=vec4(vec3(n),1.);`)
// Fine turning marks left by a lathe. Used as bump and roughness for the brass.
export const turned = r => bake(r, 64, 1024, `
 float n=vn(vec2(1.,v.y*512.),vec2(2.,512.))*.6+vn(vec2(1.,v.y*170.),vec2(2.,170.))*.4;
 gl_FragColor=vec4(n,.72+.45*n,n,1.);`)

// Crisp numerals. One 512 pixel cell per pocket. Times has full-height figures; Georgia's 0, 1 and 2 are too small to read across a room.
export function numerals(renderer) {
  const cell = 512, cols = 8, rows = 5, canvas = document.createElement('canvas')
  canvas.width = cell * cols; canvas.height = cell * rows
  const c = canvas.getContext('2d')
  ORDER.forEach((n, i) => {
    const x = i % cols * cell, y = Math.floor(i / cols) * cell, label = String(n)
    c.save(); c.beginPath(); c.rect(x, y, cell, cell); c.clip()
    c.fillStyle = n === 0 ? '#00713f' : i % 2 ? '#a60f1c' : '#0c0d10'; c.fillRect(x, y, cell, cell)
    c.font = 'bold 350px "Times New Roman", Times, serif'; c.textBaseline = 'alphabetic'
    const m = c.measureText(label), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent
    // Centre the ink, and narrow double digits slightly so they clear the brass on both sides.
    const s = Math.min(1, 350 / (l + r))
    c.translate(x + cell / 2, y + cell / 2 + 4); c.scale(s, 1.04)
    c.fillStyle = '#fff3d3'; c.fillText(label, (l - r) / 2, (a - d) / 2); c.restore()
  })
  const t = new CanvasTexture(canvas); t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy())
  return {texture: t, cols, rows}
}
