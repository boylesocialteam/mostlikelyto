// The winner walks an arc in front of the stand. Track the nose by arc length.
export function returnPath(seconds){
 const a=(Math.min(7,Math.max(0,seconds))-3)*1.55/16
 return {x:752+16*Math.sin(a),z:16*(1-Math.cos(a)),heading:a}
}
export function ring(scene,{Group,Mesh,Box,Material,Plane,Texture,Basic,sRGB}){
 const root=new Group(),cube=new Box(1,1,1)
 root.visible=false;scene.add(root)
 const paint=color=>new Material({color,roughness:.73})
 const rail=paint(0xf6f5e8),trim=paint(0xeab743),hedge=paint(0x254f29)
 function box(parent,mat,x,y,z,w,h,d){
  const b=new Mesh(cube,mat);b.position.set(x,y,z);b.scale.set(w,h,d)
  b.castShadow=true;b.receiveShadow=true;parent.add(b)
 }
 const label=document.createElement('canvas');label.width=1024;label.height=128
 const c=label.getContext('2d')
 c.fillStyle='#0b2242';c.fillRect(0,0,1024,128)
 c.fillStyle='#ffce60';c.fillRect(0,0,1024,6);c.fillRect(0,122,1024,6)
 c.font='bold 52px Arial';c.textAlign='center';c.fillText('KINGSWOOD PARK',512,82)
 const tex=new Texture(label);tex.colorSpace=sRGB
 const board=new Basic({map:tex,toneMapped:false})
 for(let i=-5;i<=5;i++){
  const arc=.156*i,section=new Group()
  section.position.set(752+19.5*Math.sin(arc),0,16-19.5*Math.cos(arc));section.rotation.y=-arc
  root.add(section)
  box(section,hedge,0,.34,-.27,3.16,.68,.54)
  box(section,rail,0,1.03,0,3.09,.072,.076)
  box(section,rail,-1.522,.54,0,.068,1.08,.072)
  box(section,trim,-1.522,1.09,0,.087,.08,.087)
  if(i%2===0){
   const sign=new Mesh(new Plane(2.95,.37),board)
   sign.position.set(0,.78,.055);section.add(sign)
  }
 }
 return root
}
