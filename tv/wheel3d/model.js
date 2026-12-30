// The physical wheel. Every part is built from measured cross-sections, not flat discs.
import {ShaderMaterial, BufferGeometry, Float32BufferAttribute, Mesh, Group, Scene, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, BoxGeometry, PlaneGeometry, CircleGeometry, OctahedronGeometry, InstancedMesh, Object3D, Vector3, Color, SpotLight, HemisphereLight, PMREMGenerator, WebGLCubeRenderTarget, CubeCamera, HalfFloatType, DoubleSide, BackSide, Matrix4, Quaternion} from '../vendor/three.js'
import {TAU, STEP, ORDER, BALL, BOWL, ROTOR, POCKET, NUMBER, DEFLECTORS} from './shape.js'
import {wood, felt, turned, numerals} from './textures.js'

// Shared by every dressed material: ball position for its contact shadow, and the winning pocket.
export const live = {ball: {value: new Vector3(0, -9, 0)}, lit: {value: 0}, hot: {value: -1}}
const wave = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }

// ---- True ambient occlusion for a round object: measure how much sky each radius can see.
const CONE = [[2.12, .125], [2.02, .15], [1.8, .195], [1.5, .265], [1.2, .36], [.95, .475], [.8, .585], [.74, .64]]
const TOP = [[5.03, .48], [4.98, .80], [4.7, .89], ...BOWL, ...ROTOR, ...CONE, [.72, .7], [.5, .85], [.3, 1.1], [.2, 1.9], [0, 2]]
const height = r => { if (r > 5.03) return -.55; for (let i = 1; i < TOP.length; i++) { const [a, ya] = TOP[i - 1], [b, yb] = TOP[i]; if (r <= a && r >= b) return a === b ? Math.max(ya, yb) : ya + (yb - ya) * (a - r) / (a - b) } return -.55 }
const rays = Array.from({length: 72}, (_, i) => { const u = (i + .5) / 72, a = i * 2.399963; return [Math.sqrt(u) * Math.cos(a), Math.sqrt(1 - u), Math.sqrt(u) * Math.sin(a)] })
const cache = new Map()
function sky(r, y, nr, ny) {
  const key = [r.toFixed(3), y.toFixed(3), nr.toFixed(2), ny.toFixed(2)].join()
  if (cache.has(key)) return cache.get(key)
  let open = 0
  for (const [a, b, c] of rays) { // tangent frame: n=(nr,ny,0), t=(ny,-nr,0), s=(0,0,1)
    const dx = nr * b + ny * a, dy = ny * b - nr * a, dz = c
    let clear = dy > -.02
    for (let d = .06; clear && d < 6; d *= 1.28) { const x = r + dx * d, h = y + dy * d; if (h > 2) break; if (h < height(Math.hypot(x, dz * d)) - .012) clear = false }
    if (clear) open++
  }
  const v = open / rays.length; cache.set(key, v); return v
}

// ---- Turned parts. pts run outside to inside; corners sharper than ~35° stay crisp.
function turnedPart(pts, {around = 192, panels = 1, grain = 'around', scale = 1, gap = 0, idx = null, tint = .16, mirror = false, from = 0, ao = true, colour = null} = {}) {
  const rows = [], len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const nrm = i => { const [a, b] = [pts[i], pts[i + 1]], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l] }
  for (let i = 0; i < pts.length - 1; i++) {
    const n = nrm(i), p = i ? nrm(i - 1) : n, q = i < pts.length - 2 ? nrm(i + 1) : n
    const soft = (u, v) => { if (u[0] * v[0] + u[1] * v[1] < .8) return u; const x = u[0] + v[0], y = u[1] + v[1], l = Math.hypot(x, y); return [x / l, y / l] }
    rows.push([pts[i], soft(n, p), len[i]], [pts[i + 1], soft(n, q), len[i + 1]])
  }
  const pos = [], nor = [], uv = [], col = [], occ = [], ids = [], tri = [], per = Math.max(1, Math.round(around / panels)), step = TAU / panels
  for (let k = 0; k < panels; k++) {
    const base = pos.length / 3, shade = colour ? 1 : 1 - tint * wave(k + pts[0][0] * 7), c = colour ? colour(k) : [shade, shade, shade], off = wave(k + pts.length) * 5
    for (let j = 0; j <= per; j++) {
      const a = from + (k - .5) * step + gap / 2 + (step - gap) * j / per, ca = Math.cos(a), sa = Math.sin(a), side = mirror && k % 2 ? 1 - j / per : j / per
      for (const [[r, y], [nr, ny], l] of rows) {
        pos.push(r * ca, y, r * sa); nor.push(nr * ca, ny, nr * sa)
        const arc = side * step * pts[0][0] * scale
        grain === 'around' ? uv.push(arc / 4 + off, l * scale + off) : uv.push(l * scale / 4 + off, arc * .8 + off)
        col.push(...c); occ.push(ao ? sky(r + nr * .01, y + ny * .01, nr, ny) : 1); ids.push(idx === null ? -9 : k)
      }
    }
    const w = rows.length
    for (let j = 0; j < per; j++) for (let i = 0; i < w; i += 2) { const p = base + j * w + i, q = p + w; tri.push(p, p + 1, q, q, p + 1, q + 1) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setAttribute('sky', new Float32BufferAttribute(occ, 1)); g.setAttribute('slot', new Float32BufferAttribute(ids, 1)); g.setIndex(tri)
  return g
}
const round = (cx, cy, rad, a0, a1, n = 6) => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)] })

// ---- Adds measured occlusion, the ball's contact shadow and the pocket highlight to a material.
function dress(m, {still = 1} = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uBall = live.ball; s.uniforms.uLit = live.lit; s.uniforms.uHot = live.hot
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sky;attribute float slot;varying float vSky;varying float vSlot;varying vec3 vAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSky=sky;vSlot=slot;vAt=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vSky;varying float vSlot;varying vec3 vAt;uniform vec3 uBall;uniform float uLit;uniform float uHot;
float nearBall(vec3 n){vec3 d=uBall-vAt;float l=length(d);return clamp(max(0.,dot(n,d/l)+.25)*${(BALL * BALL * 1.25).toFixed(5)}/(l*l),0.,.92);}`)
      .replace('#include <aomap_fragment>', `
vec3 upN=inverseTransformDirection(normal,viewMatrix);
float shade=1.-nearBall(upN);
float ambientOcclusion=vSky*shade;
reflectedLight.indirectDiffuse*=ambientOcclusion;
reflectedLight.directDiffuse*=mix(1.,shade,.55);
float specOcc=clamp(pow(ambientOcclusion+.12,1.35)*1.05,0.,1.);
reflectedLight.indirectSpecular*=specOcc;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect*=specOcc;
#endif`)
      .replace('#include <opaque_fragment>', `
if(vSlot>-1.&&uLit>0.){float on=1.-step(.5,abs(vSlot-uHot));
 outgoingLight*=mix(1.,mix(.36,1.1,on),uLit);outgoingLight+=on*uLit*diffuseColor.rgb*.22;}
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'dress'
  return m
}

export function buildWheel(renderer, {size = 1024, shadow = 2048} = {}) {
  const scene = new Scene(), rotor = new Group(), fixed = new Group(); scene.add(fixed, rotor)
  scene.background = new Color('#02110d')
  // Textures
  const walnut = wood(renderer, size, '.044,.0125,.005', '.135,.042,.0155', '.30,.112,.043')
  const burr = wood(renderer, size, '.026,.007,.0033', '.082,.022,.009', '.185,.060,.023')
  const lathe = turned(renderer), cloth = felt(renderer, 1024), digits = numerals(renderer)
  // Materials
  const lacquer = (map, o = {}) => dress(new MeshPhysicalMaterial({map, vertexColors: true, roughness: .42, metalness: 0, clearcoat: 1, clearcoatRoughness: .045, envMapIntensity: 1, ...o}))
  const brass = (o = {}) => new MeshPhysicalMaterial({color: '#d9a253', metalness: 1, roughness: .2, roughnessMap: lathe, bumpMap: lathe, bumpScale: .25, envMapIntensity: 1.15, ...o})
  const mats = {
    rim: lacquer(walnut), track: lacquer(burr, {roughness: .3, clearcoatRoughness: .03}), slope: lacquer(walnut, {clearcoatRoughness: .13}), cone: lacquer(walnut), side: lacquer(burr),
    brass: dress(brass()), polished: dress(brass({roughness: .11, color: '#e0ab5c'})), fret: new MeshPhysicalMaterial({color: '#ecd09a', metalness: 1, roughness: .16, envMapIntensity: .95}),
    number: dress(new MeshPhysicalMaterial({map: digits.texture, vertexColors: true, roughness: .42, clearcoat: .55, clearcoatRoughness: .16, envMapIntensity: .6})),
    pocket: dress(new MeshPhysicalMaterial({vertexColors: true, roughness: .45, clearcoat: .5, clearcoatRoughness: .16}))
  }
  const put = (parent, geo, mat, cast = false, receive = true) => { const m = new Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; parent.add(m); return m }

  // ---- Fixed bowl: layered foot, bulged side, brass band, rounded rim, track wall, track and slope.
  put(fixed, turnedPart([[4.62, -.55], ...round(4.72, -.47, .08, -Math.PI / 2, 0), [4.8, -.38], ...round(4.7, -.05, .33, -.8, .25, 8), [5.0, .22]].reverse().map(p => p).reverse(), {ao: true, panels: 12}), mats.side, true)
  put(fixed, turnedPart([[5.0, .22], ...round(4.985, .26, .035, -1.3, 1.3)]), mats.brass)
  put(fixed, turnedPart([[4.99, .3], [5.015, .37], [5.03, .45], [5.03, .53]], {panels: 12}), mats.side, true)
  put(fixed, turnedPart(round(5.02, .57, .04, -1.45, 1.45)), mats.polished)
  put(fixed, turnedPart([[5.025, .615], [5.02, .71], ...round(4.89, .755, .125, -.15, Math.PI / 2, 9), [4.74, .885], [4.695, .887]], {panels: 12, scale: 1.1}), mats.rim, true)
  put(fixed, turnedPart([[4.695, .887], ...round(4.675, .882, .018, .7, 2.45, 5), [4.655, .886]]), mats.polished) // inlaid line
  put(fixed, turnedPart([[4.655, .886], [4.62, .88], ...round(4.612, .842, .038, 1.35, 2.7, 5)], {panels: 12}), mats.rim)
  put(fixed, turnedPart([[4.578, .835], [4.561, .822], [4.56, .795]]), mats.brass)
  put(fixed, turnedPart([[4.56, .795], ...BOWL.slice(1, 9)], {panels: 6, tint: .06}), mats.track)
  put(fixed, turnedPart([[4.213, .417], ...round(4.198, .412, .014, .5, 2.6, 4), [4.182, .404]]), mats.polished)
  put(fixed, turnedPart([[4.182, .404], [4.05, .351], [3.9, .291], [3.75, .231], [3.612, .176]], {panels: 16, grain: 'out', mirror: true, tint: .22, scale: 1.3}), mats.slope)
  put(fixed, turnedPart([[3.612, .176], ...round(3.59, .162, .02, 1.1, Math.PI, 5), [3.57, .02]]), mats.brass)
  // Deflectors: faceted brass diamonds on a thin plate.
  const gem = facet(), plate = new OctahedronGeometry(1, 0)
  const slope = Math.atan(.398)
  for (const d of DEFLECTORS) {
    const g = new Group(); g.position.set(d.r * Math.cos(d.a), .16 + (d.r - 3.57) * .398, d.r * Math.sin(d.a)); g.rotation.order = 'YZX'; g.rotation.y = -d.a; g.rotation.z = slope
    const [x, z] = d.along ? [d.long, d.wide] : [d.wide, d.long]
    const a = put(g, gem, new MeshPhysicalMaterial({color: '#e2b066', metalness: 1, roughness: .17, envMapIntensity: 1.15}), true); a.scale.set(x, d.tall, z)
    const b = put(g, plate, mats.fret); b.scale.set(x * 1.16, .014, z * 1.22); b.position.y = .008; fixed.add(g)
  }

  // ---- Rotor
  put(rotor, turnedPart([[3.548, .02], ...round(3.536, .118, .014, 0, Math.PI, 6), [3.52, .128]]), mats.polished)
  // Number panels, one per pocket, separated by brass fillets.
  { const g = turnedPart([[3.52, .13], [3.21, .09], [2.9, .05]], {around: 37 * 6, panels: 37, idx: 1, gap: .0045, colour: () => [1, 1, 1]}), uv = g.attributes.uv, per = uv.count / 37, rows = 4
    for (let k = 0; k < 37; k++) for (let j = 0; j < per / rows; j++) for (let i = 0; i < rows; i++) {
      const u = 1 - j / (per / rows - 1), v = [0, .5, .5, 1][i], col = k % digits.cols, row = Math.floor(k / digits.cols), pad = .004
      uv.setXY(k * per + j * rows + i, (col + pad + u * (1 - 2 * pad)) / digits.cols, 1 - (row + 1 - pad - v * (1 - 2 * pad)) / digits.rows)
    }
    put(rotor, g, mats.number) }
  put(rotor, turnedPart([[2.902, .05], ...round(2.885, .05, .016, .3, Math.PI - .3, 5), [2.869, .045]]), mats.polished)
  const ink = i => (i === 0 ? [.002, .13, .06] : i % 2 ? [.30, .006, .012] : [.0085, .009, .011])
  put(rotor, turnedPart([[2.869, .045], [2.86, POCKET.floor + .05], [2.835, POCKET.floor + .02], [2.6, POCKET.floor], [2.35, POCKET.floor + .012], [2.31, POCKET.floor + .035], [2.262, .065]], {around: 37 * 5, panels: 37, idx: 1, colour: ink}), mats.pocket)
  put(rotor, turnedPart([[2.262, .065], ...round(2.23, .075, .032, .35, 2.3, 6), [2.2, .096], [2.13, .122]]), mats.polished)
  // Separators and fillets.
  const at = new Object3D()
  const many = (geo, mat, place, cast) => { const m = new InstancedMesh(geo, mat, 37); for (let i = 0; i < 37; i++) { place(at, (i + .5) * STEP); at.updateMatrix(); m.setMatrixAt(i, at.matrix) } m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; rotor.add(m) }
  const blade = turnedBlade(.61, POCKET.top - POCKET.floor + .01, POCKET.fret)
  many(blade, mats.fret, (o, a) => { o.position.set(2.57 * Math.cos(a), POCKET.floor - .01, 2.57 * Math.sin(a)); o.rotation.set(0, -a, 0) }, true)
  const fillet = turnedBlade(.62, .02, .009)
  many(fillet, mats.fret, (o, a) => { o.rotation.order = 'YZX'; o.position.set(3.21 * Math.cos(a), .081, 3.21 * Math.sin(a)); o.rotation.set(0, -a, Math.atan(.129)) }, false)
  // Cone: book-matched walnut wedges with two brass lines.
  const split = (a, b) => CONE.filter(p => p[0] <= a && p[0] >= b)
  const conePt = r => [r, height(r)]
  put(rotor, turnedPart([[2.13, .122], ...split(2.05, 1.84), conePt(1.79)], {panels: 8, grain: 'around', tint: .1}), mats.side)
  put(rotor, turnedPart([conePt(1.79), [1.775, height(1.775) + .008], conePt(1.755)]), mats.polished)
  put(rotor, turnedPart([conePt(1.755), conePt(1.62), ...split(1.55, .9), conePt(.86)], {panels: 16, grain: 'out', mirror: true, tint: .3, scale: 1.25}), mats.cone, true)
  put(rotor, turnedPart([conePt(.862), [.85, height(.85) + .012], [.8, .6], ...round(.77, .625, .04, .3, 2.2, 6), [.72, .672]]), mats.polished, true)
  // Turret: stepped flange, ogee, waist, hub and finial.
  const bell = [[.72, .672], [.7, .7], [.655, .712], [.64, .74], ...round(.59, .745, .05, 0, 1.45, 5), [.55, .8], [.47, .83], [.38, .885], [.3, .965], [.245, 1.06], [.215, 1.16], [.21, 1.2], ...round(.215, 1.225, .035, -1.2, 1.2, 5), [.215, 1.262], [.25, 1.285], ...round(.25, 1.37, .085, -1.45, 1.45, 9), [.25, 1.457], [.2, 1.475], [.15, 1.5], [.118, 1.545], [.112, 1.6], ...round(.12, 1.625, .024, -1.2, 1.2, 4), [.125, 1.655], [.165, 1.695], [.188, 1.755], [.178, 1.82], [.14, 1.875], [.085, 1.915], [.05, 1.945], [.045, 1.965], [.055, 1.985], [.05, 2.015], [.02, 2.035], [.0005, 2.038]]
  put(rotor, turnedPart(bell, {around: 128, ao: false}), mats.polished, true)
  const armProfile = [[.0005, 1.02], ...round(.0, .9, .118, 1.3, -1.15, 12).map(([x, y]) => [Math.max(.0005, x), y]), [.05, .79], [.058, .775], [.05, .76], [.04, .74], [.043, .5], [.05, .3], [.062, .24], [.07, .2]]
  const arm = turnedPart(armProfile.map(([r, y]) => [r, y]), {around: 40, ao: false})
  for (let i = 0; i < 4; i++) { const m = put(rotor, arm, mats.polished, true); m.position.y = 1.37; m.rotation.order = 'YXZ'; m.rotation.set(Math.PI / 2, i * Math.PI / 2 + .3, 0) }

  // Winning pocket: a fine line of lit brass around the number and its pocket, with a soft halo.
  const glowMat = new ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uLit: live.lit}, side: DoubleSide,
    vertexShader: 'attribute float edge;varying float vE;void main(){vE=edge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float vE;uniform float uLit;void main(){float l=smoothstep(.42,.5,vE)*(1.-smoothstep(.5,.58,vE)),h=exp(-pow(abs(vE-.5)*7.,1.4));gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(1.,.93,.72),l),max(l,h*.17)*uLit);}'})
  const halo = new Mesh(frameAround(), glowMat); halo.renderOrder = 3; rotor.add(halo)
  // ---- Table
  const cloth2 = new MeshPhysicalMaterial({color: '#0b4a3a', map: cloth, roughness: .97, sheen: .35, sheenRoughness: .6, sheenColor: new Color('#2a7a62'), envMapIntensity: .34, bumpMap: cloth, bumpScale: .5})
  cloth.repeat.set(9, 9)
  cloth2.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
    // The bowl grounds itself with a soft pool of shade. Light falls away towards the edges of the table.
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <opaque_fragment>', 'float rr=length(vAt.xz);outgoingLight*=mix(.16,1.,smoothstep(4.7,6.6,rr))*mix(1.,.34,smoothstep(6.,17.,length(vAt.xz-vec2(-1.5,-1.))));\n#include <opaque_fragment>')
  }
  const table = put(fixed, new PlaneGeometry(90, 90), cloth2); table.rotation.x = -Math.PI / 2; table.position.y = -.55

  // ---- Ball
  const ivory = new MeshPhysicalMaterial({color: '#eadfc6', roughness: .3, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: .8, emissive: '#ffe9c4', emissiveIntensity: .02, transparent: true})
  const ball = new Mesh(new SphereGeometry(BALL, 48, 32), ivory); ball.castShadow = true; scene.add(ball)
  const GHOSTS = 14, trail = new InstancedMesh(new SphereGeometry(BALL, 24, 16), new MeshStandardMaterial({color: '#f3ead6', roughness: .4, transparent: true, depthWrite: false}), GHOSTS); trail.frustumCulled = false; trail.renderOrder = 2; scene.add(trail)

  // ---- Light: a warm softbox overhead, edge strips and small lamps for the brass to catch.
  const key = new SpotLight('#ffe2b8', 520, 40, .47, .75, 2); key.position.set(-4.2, 12.5, 5.2); key.target.position.set(.2, 0, 0)
  key.castShadow = shadow > 0; if (shadow) { key.shadow.mapSize.set(shadow, shadow); key.shadow.camera.near = 6; key.shadow.camera.far = 22; key.shadow.bias = -.0002; key.shadow.normalBias = .018; key.shadow.radius = 5; key.shadow.blurSamples = 12 }
  const rimLight = new SpotLight('#dfe6f2', 34, 40, .5, .9, 2); rimLight.position.set(7, 7, -11); rimLight.target.position.set(0, .3, 0)
  scene.add(key, key.target, rimLight, rimLight.target)

  const room = new Scene(), glow = (c, k) => new MeshBasicMaterial({color: new Color(c).multiplyScalar(k), side: DoubleSide})
  const box = (w, h, az, el, dist, c, k) => { const m = new Mesh(new PlaneGeometry(w, h), glow(c, k)), a = az * Math.PI / 180, e = el * Math.PI / 180; m.position.set(dist * Math.cos(e) * Math.sin(a), dist * Math.sin(e), dist * Math.cos(e) * Math.cos(a)); m.lookAt(0, 0, 0); room.add(m) }
  const dome = new Mesh(new SphereGeometry(40, 32, 24), new MeshBasicMaterial({side: BackSide, vertexColors: true}))
  { const p = dome.geometry.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const e = p.getY(i) / 40, k = e < 0 ? .012 : .02 + .10 * e * e; c.push(k * 1.15, k * .95, k * .72) } dome.geometry.setAttribute('color', new Float32BufferAttribute(c, 3)) }
  room.add(dome)
  box(15, 8, -28, 66, 20, '#ffe3bd', 7.5)      // main softbox
  box(17, 2.2, 180, 40, 22, '#ffd6a0', 2.9)    // back strip, gives the long highlight across the rim
  box(5, 13, 96, 36, 22, '#cfe0ff', 1.3)       // cool window on the right
  box(5, 12, -100, 33, 22, '#ffcf94', 1.5)   // warm strip on the left
  for (let i = 0; i < 11; i++) box(.75, .75, i * 33 + 12, 27 + 13 * wave(i), 21, '#ffd9a0', 42)
  const pm = new PMREMGenerator(renderer), first = pm.fromScene(room, 0, .1, 100)
  scene.environment = first.texture
  // Second pass: photograph the finished wheel in its room, so the brass reflects real wood, red and black.
  dome.material.vertexColors = true
  const cube = new WebGLCubeRenderTarget(256, {type: HalfFloatType}), eye = new CubeCamera(.05, 100, cube)
  eye.position.set(0, 1.25, 0)
  const hidden = rotor.children.filter(m => m.geometry === arm || m.material === mats.polished && m.geometry.boundingSphere === null)
  const parts = [...room.children]; ball.visible = trail.visible = false
  const turret = rotor.children.filter(m => { m.geometry.computeBoundingBox(); return m.geometry === arm || m.geometry.boundingBox.max.y > 1.5 && m.geometry !== arm })
  turret.forEach(m => { m.visible = false }); scene.add(...parts)
  const bg = scene.background; scene.background = null; eye.update(renderer, scene); scene.background = bg
  room.add(...parts); turret.forEach(m => { m.visible = true }); ball.visible = trail.visible = true
  scene.environment = pm.fromCubemap(cube.texture).texture
  first.dispose(); cube.dispose(); pm.dispose()
  scene.environmentIntensity = .92
  return {scene, rotor, halo, ball, trail, GHOSTS, key, ivory}
}
// A ribbon that follows the edge of one pocket and its number, 0.2 units wide.
function frameAround() {
  const y = r => r > 2.9 ? .062 + (r - 2.9) * .129 : POCKET.top + .012, line = [], h = STEP / 2 - .004, n = 8
  for (let i = 0; i <= n; i++) line.push([2.3 + 1.2 * i / n, -h])
  for (let i = 1; i <= 4; i++) line.push([3.5, -h + 2 * h * i / 4])
  for (let i = 1; i <= n; i++) line.push([3.5 - 1.2 * i / n, h])
  for (let i = 1; i < 4; i++) line.push([2.3, h - 2 * h * i / 4])
  const pos = [], edge = [], tri = [], w = .11, m = line.length
  line.forEach(([r, a], i) => {
    const out = [i <= n ? -1 : i >= n + 4 && i <= 2 * n + 4 ? 1 : 0, i === 0 || i > 2 * n + 3 ? -1 : i >= n && i <= n + 4 ? 1 : 0]
    for (const k of [-1, 1]) { const rr = r + k * w * out[1], aa = a + k * w * out[0] / r; pos.push(rr * Math.cos(aa), y(rr) + .004, rr * Math.sin(aa)); edge.push((k + 1) / 2) }
  })
  for (let i = 0; i < m; i++) { const a = i * 2, b = (i + 1) % m * 2; tri.push(a, a + 1, b, b, a + 1, b + 1) }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('edge', new Float32BufferAttribute(edge, 1)); g.setIndex(tri); return g
}
// A cut brass diamond. Normals lean towards a curve so each face carries a gradient, as polished metal does.
function facet() {
  const g = new OctahedronGeometry(1, 4), flat = new OctahedronGeometry(1, 0), p = g.attributes.position, n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const v = new Vector3().fromBufferAttribute(p, i), s = Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z), t = Math.floor(i / 3) * 3
    const c = new Vector3().fromBufferAttribute(p, t).add(new Vector3().fromBufferAttribute(p, t + 1)).add(new Vector3().fromBufferAttribute(p, t + 2))
    const f = new Vector3(Math.sign(c.x), Math.sign(c.y), Math.sign(c.z)).normalize(), o = v.clone().normalize()
    v.divideScalar(s).lerp(o, .1); p.setXYZ(i, v.x, v.y, v.z); f.lerp(o, .3).normalize(); n.setXYZ(i, f.x, f.y, f.z)
  }
  flat.dispose(); return g
}
// A thin plate with a rounded top edge, lying along x.
function turnedBlade(length, tall, half) {
  const prof = [[-half, 0], [-half, tall - half], ...Array.from({length: 7}, (_, i) => { const a = Math.PI - Math.PI * i / 6; return [half * Math.cos(a), tall - half + half * Math.sin(a)] }), [half, 0]], pos = [], nor = [], tri = []
  prof.forEach(([z, y], i) => { const p = prof[Math.max(0, i - 1)], q = prof[Math.min(prof.length - 1, i + 1)]; let nz = -(q[1] - p[1]), ny = q[0] - p[0]; const l = Math.hypot(nz, ny); nz /= l; ny /= l; for (const x of [-length / 2, length / 2]) { pos.push(x, y, z); nor.push(0, ny, nz) } })
  for (let i = 0; i < prof.length - 1; i++) { const a = i * 2; tri.push(a, a + 1, a + 2, a + 2, a + 1, a + 3) }
  for (const s of [0, 1]) { const b = pos.length / 3; prof.forEach(([z, y]) => { pos.push((s - .5) * length, y, z); nor.push(s ? 1 : -1, 0, 0) }); for (let i = 1; i < prof.length - 1; i++) s ? tri.push(b, b + i + 1, b + i) : tri.push(b, b + i, b + i + 1) }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setIndex(tri); return g
}
