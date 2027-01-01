// Local course axes: +X down the track, Z across the draw. Reuse one rig.
export function starter(scene,{Group,Mesh,Box,Material,Plane,Texture,Basic,sRGB}){
 const root=new Group(),stalls=new Group(),tapes=new Group(),cube=new Box(1,1,1)
 const paint=color=>new Material({color,roughness:.55,metalness:.18})
 const blue=paint(0x103259),white=paint(0xe9edf1),green=paint(0x00684e),gold=paint(0xffba34),red=paint(0xde343c)
 const doors=[],numbers=[]
 root.add(stalls,tapes);scene.add(root);root.visible=false
 function block(parent,mat,x,y,z,w,h,d){
  const mesh=new Mesh(cube,mat)
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true
  parent.add(mesh);return mesh
 }
 for(let i=0;i<=8;i++){
  const z=(i-4)*1.32
  block(stalls,green,-1.29,.95,z,3.42,1.56,.065)
  for(const x of [-3,.42])block(stalls,white,x,1.52,z,.085,3.02,.085)
  block(stalls,green,-1.29,3,z,3.5,.12,.09)
  if(i===8)continue
  block(stalls,blue,.42,3.04,z+.66,.18,.36,1.29)
  const label=document.createElement('canvas');label.width=128;label.height=64
  const tex=new Texture(label);tex.colorSpace=sRGB
  const board=new Mesh(new Plane(.66,.33),new Basic({map:tex,toneMapped:false}))
  board.rotation.y=Math.PI/2;board.position.set(.53,3.04,z+.66)
  stalls.add(board);numbers.push({ctx:label.getContext('2d'),tex})
  for(const side of [-1,1]){
   const pivot=new Group()
   pivot.position.set(.48,0,z+.66-side*.61)
   stalls.add(pivot);doors.push({pivot,side})
   block(pivot,green,0,.98,.30*side,.06,1.28,.59)
   block(pivot,white,0,1.67,.30*side,.08,.11,.60)
   block(pivot,white,0,1.99,.57*side,.045,.61,.04)
   block(pivot,white,0,2.29,.3*side,.048,.045,.59)
  }
 }
 block(stalls,gold,.53,2.84,0,.06,.05,10.65)
 for(const z of [-5.72,5.72]){
  block(tapes,white,1.2,1.98,z,.087,3.96,.087)
  block(tapes,red,1.2,3.77,z,.13,.37,.13)
 }
 const tape=block(tapes,white,1.2,1.2,0,.036,.085,11.44)
 for(let j=-5;j<=5;j++)block(tape,red,0,0,j/11.44,1.15,1.05,.035)
 return function show(course,time,toWorld){
  root.visible=time<3.4
  if(!root.visible)return
  const point=toWorld(course.start,0,course.type.round)
  root.position.set(point.x,0,point.z);root.rotation.y=-point.h
  stalls.visible=course.type.kind==='flat';tapes.visible=!stalls.visible
  if(stalls.visible)for(const h of course.field){
   const item=numbers[h.d]
   if(item.value===h.number)continue
   const c=item.ctx
   c.fillStyle='#102d54';c.fillRect(0,0,128,64)
   c.fillStyle='white';c.font='bold 56px Arial';c.textAlign='center';c.fillText(h.number,64,52)
   item.tex.needsUpdate=true;item.value=h.number
  }
  const p=Math.max(0,Math.min(1,time/.23))
  for(const {pivot,side} of doors)pivot.rotation.y=side*1.52*(1-(1-p)**3)
  tape.position.y=1.26+2.55*(1-(1-p)**2)
 }
}
