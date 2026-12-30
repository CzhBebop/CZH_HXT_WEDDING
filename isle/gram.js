/* Coral & brass shell-horn phonograph. All parts are local procedural geometry. */
function makeGram(T,sc) {
 const V=(...p)=>new T.Vector3(...p),pi=Math.PI, sin=Math.sin,cos=Math.cos
 const m=new T.Group(), hit=[], anchor=V(-2.46,2.18,-.84)
 m.position.set(-2.364,1.319,-.87); m.rotation.y=.356; sc.add(m)
 const honey='#efaa4c',lime='#ffde86',glint='#fff3b0',brown='#81462c',dark='#513025',teal='#147276',coral='#fa6553',ivory='#fff7d7'
 // Bake decorative fittings and horn panels into one lit geometry.
 let xyz=[],rgb=[],indices=[],norm=[]
 function add(g,tint,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
  const {position:a,normal:n}=g.attributes,b=xyz.length/3
  const c=new T.Color(typeof tint==='function'?'white':tint)
  for(let i=0;i<a.count;i++){
   xyz.push(x+a.getX(i),y+a.getY(i),z+a.getZ(i));norm.push(n.getX(i),n.getY(i),n.getZ(i))
   const k=typeof tint==='function'?tint(i):c;rgb.push(k.r,k.g,k.b)
  }
  if(g.index)for(let j of g.index.array)indices.push(j+b)
  else for(let i=0;i<a.count;i++)indices.push(i+b)
  g.dispose()
 }
 function bake(mat,interactive=true){
  const g=new T.BufferGeometry()
  for(let [key,array] of [['position',xyz],['normal',norm],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(array,3))
  g.setIndex(indices); xyz=[];rgb=[];indices=[];norm=[]
  const mesh=new T.Mesh(g,mat)
  if(interactive){mesh.name='music';mesh.castShadow=true;mesh.receiveShadow=true;hit.push(mesh)}
  m.add(mesh);return mesh
 }
 const bodyMat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x423428,shininess:44})
 const box=(x,y,z,w,h,d,c,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)
 const disk=(x,y,z,r,h,c,n=20,rx=0,rz=0)=>add(new T.CylinderGeometry(r,r,h,n),c,x,y,z,rx,0,rz)
 const bead=(x,y,z,w,h,d,c,rz=0)=>add(new T.SphereGeometry(1,10,6).scale(w,h,d),c,x,y,z,0,0,rz)
 const wire=(pts,r,c,num=14,loop=false)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),loop),num,r,6,loop),c)
 function rim(x,y,z,r,tube,c,arc=2*pi){add(new T.TorusGeometry(r,tube,5,32,arc),c,x,y,z,pi/2)}
 for(let s of [-1,1])for(let t of [-1,1]){
  const x=.417*s,z=.261*t
  bead(x,.036,z,.049,.037,.049,honey)
  disk(x,.179,z,.044,.178,honey,10)
  disk(x,.175,z,.045,.104,brown,10)
 }
 box(0,.078,0,1.04,.059,.70,brown)
 box(0,.112,0,1.012,.021,.672,honey)
 box(0,.18,0,.907,.146,.588,dark)
 box(0,.181,.294,.77,.125,.012,teal)
 box(0,.178,.305,.392,.082,.02,honey)
 box(0,.178,.32,.37,.066,.012,'#fff0b6')
 for(let i=-3;i<=3;i++)box(.038*i,.173,.328,.014,.031,.007,teal,0,0,-i*.22)
 for(let s of [-1,1])disk(.309*s,.177,.312,.024,.026,lime,12,pi/2)
 box(0,.247,0,.977,.018,.641,lime)
 box(0,.279,0,1.022,.052,.672,'#a75c39')
 box(0,.309,0,.962,.019,.626,'#6d372c')
 box(0,.323,0,.918,.012,.599,teal)
 for(const s of [-1,1])disk(.433*s,.337,.257,.024,.019,lime,12)
 disk(-.039,.344,.013,.299,.044,dark,44);disk(-.039,.361,.013,.298,.018,honey,44)
 // Hand crank, pivot and offset reprograph head.
 disk(.478,.18,.083,.047,.078,honey,16,0,pi/2)
 wire([[.499,.18,.083],[.548,.18,.083],[.56,.109,.128],[.57,.082,.16],[.62,.082,.16]],.014,honey)
 bead(.626,.082,.16,.062,.03,.03,dark)
 disk(.356,.386,-.202,.056,.131,honey)
 disk(.356,.459,-.202,.048,.04,dark)
 disk(.356,.484,-.202,.039,.014,lime)
 wire([[.356,.458,-.206],[.365,.471,-.075],[.326,.466,.073],[.257,.468,.134],[.189,.457,.108]],.018,lime,19)
 disk(.183,.454,.104,.041,.044,brown,16,pi/2)
 disk(.183,.454,.126,.035,.007,lime,16,pi/2)
 disk(.183,.454,.133,.023,.007,teal,16,pi/2)
 wire([[.185,.44,.101],[.166,.397,.094],[.156,.385,.092]],.007,glint,4)
 // A gently curled crook leads into a ten-lobed, fluted flower bell.
 disk(-.385,.39,-.222,.074,.13,brown)
 for(let j=0;j<3;j++)disk(-.385,.359+j*.05,-.222,.078-j*.005,.022,lime)
 const rad=V(.46,.46,.76).normalize(), across=V(rad.z,0,-rad.x).normalize(),up=V().crossVectors(rad,across)
 const throat=V(-.303,.714,-.415)
 wire([[-.385,.436,-.222],[-.385,.547,-.279],[-.405,.596,-.427],[-.408,.634,-.508],[-.361,.679,-.495],throat.toArray()],.053,honey,18)
 const pattern=[ [.057,0,'#351e20'],[.06,.058,'#60301e'],[.07,.121,'#8d4425'],[.092,.216,'#bc5b25'],[.128,.298,'#dd7829'],[.194,.382,'#faab3c'],[.271,.437,'#ffc75e'],[.344,.472,'#ffe895'],[.39,.482,'#ffd462'],[.423,.475,'#ffc151'] ]
 const points=[],faces=[],colors=[],n=80
 for(let j=0;j<pattern.length;j++){
  const [r,z,color]=pattern[j]
  for(let i=0;i<n;i++){
   const a=2*pi*i/n,s=.5+.5*cos(10*a+.45),k=r/.423
   const l=r*(1-.105*k*k*s),p=throat.clone().addScaledVector(rad,z-.042*s*k*k)
    .addScaledVector(across,l*cos(a)).addScaledVector(up,l*sin(a))
   points.push(p.toArray())
   colors.push(new T.Color(color).multiplyScalar(1-.31*s+.07*sin(a*10)))
   const b=j*n+i,d=j*n+(i+1)%n
   if(j)faces.push(b-n,b,d,d,d-n,b-n)
  }
 }
 const bell=new T.BufferGeometry()
 bell.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));bell.setIndex(faces);bell.computeVertexNormals()
 add(bell,i=>colors[i])
 wire(points.slice(-n),.015,glint,n,true)
 for(let i=0;i<n;i+=8)wire(pattern.slice(2).map((r,j)=>points[(j+2)*n+i]),.004,honey,8)
 bead(...throat.toArray(),.058,.059,.058,'#301c20')
 bake(bodyMat)
 // The coral label and little reflections rotate with the record.
 disk(0,0,0,.284,.017,'#151c2a',48)
 for(let j=0;j<5;j++)rim(0,.008,0,.133+j*.032,.0016,'#364057')
 for(let j=0;j<2;j++)add(new T.RingGeometry(.12,.27,6,1,pi*j,.31),'#4c5b65',0,.009,0,-pi/2)
 disk(0,.01,0,.108,.005,coral,28);rim(0,.013,0,.093,.003,ivory)
 box(0,.013,.054,.098,.002,.015,ivory);box(.032,.014,-.051,.045,.003,.008,teal)
 disk(0,.021,0,.013,.033,lime,10)
 const record=bake(bodyMat);record.position.set(-.039,.379,.013)
 // Bevel-like highlights and real depth keep the notes crisp against the sky.
 function note(dbl,tint){
  for(let k=0;k<(dbl?2:1);k++){
   let x=dbl?k*.119-.073:-.023,y=k*.033
   bead(x,y,0,.063,.043,.022,tint,.39)
   box(x+.048,y+.104,0,.026,.22,.03,tint)
   bead(x-.022,y+.012,.019,.013,.007,.005,glint,.37)
  }
  if(dbl)box(.036,.211,0,.145,.053,.03,tint,0,0,.26)
  else wire([[.024,.199,0],[.083,.179,0],[.108,.155,0],[.112,.122,0]],.021,tint,8)
  const o=bake(new T.MeshBasicMaterial({vertexColors:true}),false)
  o.visible=false
  return o
 }
 const notes=[note(true,'#ff6957'),note(false,'#fff9da'),note(true,'#ffda62')]
 const inverse=m.quaternion.clone().invert()
 let prev=0
 function update(t,playing,camera){
  const delta=Math.max(0,Math.min(.12,t-prev));prev=t
  if(playing)record.rotation.y-=delta*(pi*10/9)
  for(let j=0;j<notes.length;j++){
   const o=notes[j]
   o.visible=!!playing
   if(!playing)continue
   const u=(t*.389+j/3)%1, p=2*pi*u+1.8*j
   o.position.set(-.02+u*.49+.123*sin(p),1.158+.776*u,.15+.066*cos(p))
   o.scale.setScalar(.97*Math.min(1,7*u,5*(1-u)))
   if(camera)o.quaternion.copy(inverse).multiply(camera.quaternion)
   else o.rotation.set(-.1,0,0)
   o.rotateZ(.32*sin(p+.15)-.12)
  }
 }
 return {hit,anchor,update}
}
