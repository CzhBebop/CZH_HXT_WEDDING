// Zhāzhā. The joints are kept separate, the coloured parts in each joint share a single draw.
function makeKitty(T,sc,random=Math.random){
 const {sin,cos,PI,abs,min,max,atan2,hypot}=Math,V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c)
 const clamp=(v,a=0,b=1)=>max(a,min(v,b)),sfun=t=>t*t*(3-2*t),ease=t=>sfun(clamp(t)),delta=(a,b)=>atan2(sin(b-a),cos(b-a))
 function node(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 const root=node(sc),body=node(root),head=node(body,0,.69,.242),anchor=V(),hit=[]
 const fur=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const glass=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const spheres={},ivory='#fff0d9',coffee='#483238',ink='#281e2a'
 const P=V(),N=V(),Q=new T.Quaternion(),transform=new T.Matrix4(),normal=new T.Matrix3()
 function part(parent,paint,mat=fur,interactive=true){
   const pos=[],col=[],norm=[],ids=[]
   function shape(g,c,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
     transform.compose(V(x,y,z),Q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(w,h,d));normal.getNormalMatrix(transform)
     let p=g.attributes.position,n=g.attributes.normal,base=pos.length/3,baseColor=typeof c==='string'?C(c):null
     for(let k=0;k<p.count;k++){
       P.fromBufferAttribute(p,k)
       let color=baseColor||c(P)
       P.applyMatrix4(transform);N.fromBufferAttribute(n,k).applyMatrix3(normal).normalize()
       pos.push(P.x,P.y,P.z);norm.push(N.x,N.y,N.z);col.push(color.r,color.g,color.b)
     }
     if(g.index)for(let i of g.index.array)ids.push(base+i);else for(let i=0;i<p.count;i++)ids.push(base+i)
   }
   function b(x,y,z,w,h,d,c,rz=0,ry=0,rx=0,k=12){
     let g=spheres[k]??=new T.SphereGeometry(1,k,Math.ceil(k*.67))
     shape(g,c,x,y,z,w,h,d,rx,ry,rz)
   }
   function arc(points,r,c,l=7){shape(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),l,r,6,false),c)}
   paint(b,arc,shape)
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(ids)
   const m=new T.Mesh(g,mat)
   parent.add(m);if(interactive){m.name='kitty';hit.push(m)}
   return m
 }
 // Elongated cream torso with a darker saddle and a lighter breast.
 const trunk=node(body),neck=node(body)
 part(trunk,b=>{
   b(0,.397,-.049,.184,.181,.412,p=>C('#fff0d7').lerp(C('#ba8b6f'),.62*ease(.52+.69*p.y-.32*p.z)),0,0,0,16)
   b(0,.41,-.285,.181,.189,.2,p=>C('#f6dcc0').lerp(C('#bc886c'),.47*ease(.76*p.y+.66)),0,0,0,12)
 })
 // Rotate the neck, collar and bell about the same pivot when she lowers her head.
 part(neck,(b,arc,shape)=>{
   b(0,0,0,.131,.228,.133,p=>C('#ffefd5').lerp(C('#c09879'),.32*ease(.6-p.z)),0,0,.345,14)
   shape(new T.TorusGeometry(.139,.018,8,24),'#23827b',0,.061,.022,1,1,1,PI*.5+.345)
   b(0,-.019,.162,.037,.04,.036,'#eaa130',0,0,0,9)
   b(-.009,-.011,.197,.011,.008,.003,'#fff3a8',0,0,0,6)
   b(.002,-.033,.195,.005,.005,.003,coffee,0,0,0,6)
 })
 // Both eyes are painted on concave-sided patches that hug the facial surface.
 // Their lids close across the iris, without any protruding geometry.
 const eyes={open:{value:1},look:{value:new T.Vector2()}}
 const faceMat=new T.ShaderMaterial({uniforms:eyes,
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 st;uniform float open;uniform vec2 look;
 void main(){
  float s=sign(st.x);
  vec2 p=vec2(st.x-s*3.,st.y);
  float k=1.-p.x*p.x;
  float arch=s*(.043+.063*open)*p.x+(.245-.21*open)*k+.033;
  float q=sqrt(max(k,.0))*(.972+.028*k);
  float top=arch+(.17+.768*open)*q;
  float lower=arch+(.02-1.01*open)*q;
  if(abs(p.x)>1.||p.y>top||p.y<lower)discard;
  vec2 g=p-vec2(.052*-s,.012)-look*vec2(.14,.13);
  float r=length(g*vec2(1.,1.013));
  vec3 edge=vec3(.122,.093,.131);
  vec3 blue=mix(vec3(.445,.704,.831),vec3(.10,.203,.325),smoothstep(-.68,.64,p.y));
  vec3 color=mix(blue,edge,smoothstep(.825,1.00,r));
  float pupil=length(g*vec2(1.38,1.37));
  color=mix(vec3(.055,.052,.089),color,smoothstep(.97,1.05,pupil));
  color+=vec3(.116,.121,.157)*exp(-5.*dot(g-vec2(.05,.31),g-vec2(.05,.31)));
  color=mix(color,vec3(1.,.995,.936),1.-smoothstep(.118,.159,length(g-vec2(-.279,.342))));
  color=mix(color,vec3(.88,.97,1.),.88*(1.-smoothstep(.052,.082,length(g-vec2(.305,-.325)))));
  float inset=min(top-p.y-.084*q,p.y-lower-.036*q);
  float mask=smoothstep(.00,.055,inset)*smoothstep(.06,.21,open);
  gl_FragColor=vec4(mix(edge,color,mask),1.);
 }`})
 {
   const pos=[],uv=[],id=[]
   for(let s of [-1,1]){
    const base=pos.length/3
    for(let j=0;j<=5;j++)for(let i=0;i<=7;i++){
     const u=i/3.5-1,v=j*.45-1.125,x=.099*s+.0465*u,y=.0235+.0465*v
     pos.push(x,y,.204*Math.sqrt(1-(x/.231)**2-(y/.198)**2)+.0024)
     uv.push(u+3*s,v)
     if(i&&j){const a=base+8*j+i;id.push(a-9,a-8,a,a-9,a,a-1)}
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(id)
   head.add(new T.Mesh(g,faceMat))
 }
 part(head,(b,arc)=>{
   b(0,0,0,.231,.198,.204,p=>{
    // Dark seal point and nose bridge, with two paler brows like Zhazha's.
    const x=abs(p.x),y=p.y,b=max(0,.85-p.z)
    const cheek=hypot((x-.432)*1.03,(y-.048)*1.04,b)
    const point=hypot(x*1.38,(y+.16)*1.03,b)
    const bridge=hypot(x*2.67,(y-.055)*1.02,b)
    const brow=hypot((x-.415)*1.64,(y-.394)*3.18,b)
    const cream=C('#fff3e0').lerp(C('#d1b597'),.37*ease(.52-p.y))
    const coverage=max(ease((1.045-point)*2.32),ease((.745-bridge)*2.55),ease((.70-cheek)*2.26))
    const mask=C('#352732').lerp(C('#916d58'),.79*ease((point-.16)*1.12))
    mask.lerp(C('#211d28'),.96*ease((.745-bridge)*2.05))
    mask.lerp(C('#332934'),.71*ease((.55-cheek)*2.40))
    mask.lerp(C('#a28c76'),.23*ease((.46-brow)*2.2))
    return cream.lerp(mask,coverage)
   },0,0,0,34)
   for(let s of [-1,1]){
     b(.036*s,-.079,.175,.056,.043,.046,p=>C('#3a2d31').lerp(C('#795843'),.31*ease(.67-p.y)),0,.14*s,0,11)
     arc([[0,-.084,.216],[.018*s,-.097,.221],[.045*s,-.09,.221]],.0028,'#181521',4)
     for(let i=0;i<3;i++){
      const y=-.071-i*.015
      arc([[.071*s,y,.206],[.159*s,y+.014,.208],[s*(.259-.009*i),y+.025-i*.026,.19]],.00116,'#e3d5c3',3)
     }
   }
   b(0,-.051,.213,.023,.013,.014,'#17151f',0,0,0,10)
   b(0,-.059,.216,.013,.011,.01,'#191624',0,0,0,8)
   b(-.005,-.046,.226,.008,.0024,.001,'#94808a',0,0,0,6)
   arc([[0,-.063,.221],[0,-.086,.216]],.00225,ink,2)
 })
 const ears=[],legs=[]
 for(let s of [-1,1]){
   const ear=node(head,s*.143,.102,-.02);ears.push(ear)
   part(ear,(b,a,shape)=>{
    const verts=[],idx=[],rows=[[-.045,.102],[.025,.102],[.097,.069],[.166,.027],[.181,.01],[.184,.001]]
    for(let j=0;j<rows.length;j++){
     let [y,r]=rows[j]
     for(let k=0;k<12;k++){
      let x=r*cos(PI*k/6),z=.6*r*sin(PI*k/6)
      if(z>0)z*=.78-.29*sin(PI*k/6)
      verts.push(x+s*y*.41,y,z-y*.13)
      if(j){let n=(j-1)*12+k,m=(j-1)*12+(k+1)%12;idx.push(n,n+12,m,n+12,m+12,m)}
     }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals()
    shape(g,p=>C('#684539').lerp(C('#312330'),ease(p.y*8)),0,0,0,1,1,1,0,-s*.23)
    const a1=new T.BufferGeometry(),v1=[],id=[]
    for(let [j,[y,r,d]] of [[.008,.067,.036],[.055,.065,.035],[.104,.042,.025],[.154,.003,.015]].entries()){
     v1.push(s*y*.41-r,y,d-.13*y,s*y*.41,y,d-.13*y-.004,s*y*.41+r,y,d-.13*y)
     if(j)for(let n of [3*j,3*j+1])id.push(n-3,n-2,n,n,n-2,n+1)
    }
    a1.setAttribute('position',new T.Float32BufferAttribute(v1,3));a1.setIndex(id);a1.computeVertexNormals()
    shape(a1,p=>C('#9a6256').lerp(C('#ecae97'),ease(p.y*6)),0,0,0,1,1,1,0,-s*.23)
   })
 }
 // Four tapered legs. Each leg and paw share a buffer, with a planted-foot phase in the gait.
 for(const s of [-1,1])for(const j of [-1,1]){
  const leg=node(root,s*.102,0,j===1?.205:-.277)
  const shaft=part(leg,(b,a,shape)=>{
   const v=[],id=[],profile=j===1?[[.04,.044],[.075,.047],[.139,.042],[.191,.044],[.24,.053],[.345,.07],[.413,.068],[.452,.01]]:[[.047,.045],[.086,.045],[.143,.043],[.184,.047],[.238,.059],[.325,.091],[.397,.096],[.47,.058],[.492,.01]]
   for(let [k,[y,w]] of profile.entries())for(let m=0;m<9;m++){
    const th=m*PI*2/9
    v.push(w*cos(th),y,w*sin(th)*(j===1?1.04:1.21))
    if(k){let n=(k-1)*9+m,l=(k-1)*9+(m+1)%9;id.push(n,n+9,l,n+9,l+9,l)}
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(id);g.computeVertexNormals()
   shape(g,p=>C('#432e31').lerp(C('#896354'),ease((p.y-.06)*9)).lerp(C(j===1?'#fff0d7':'#e8c7a5'),ease((p.y-.131)*8)))
   b(0,.046,.019,.056,.046,.081,p=>C('#392c34').lerp(C('#654538'),.55*ease(p.y+.7)),0,0,0,10)
  })
  const buf=shaft.geometry.attributes.position;buf.setUsage(T.DynamicDrawUsage)
  shaft.frustumCulled=false
  shaft.geometry.boundingSphere=new T.Sphere(V(0,.24,0),.56)
  legs.push({s,j,leg,buf,flat:buf.array.slice()})
 }
 // The tail flexes progressively towards the tip, with a short delay at the curl.
 const tail=node(root,0,.395,-.386)
 const tailMesh=part(tail,(b,arc)=>{
  arc([[0,0,0],[.02,.038,-.162],[.032,.204,-.269],[.054,.426,-.293],[.096,.586,-.251],[.185,.631,-.199],[.24,.568,-.14]],.035,p=>C('#9c6b52').lerp(C('#372837'),ease(.24-3*p.z+.87*p.y)),18)
  b(.24,.568,-.14,.035,.035,.035,coffee,0,0,0,8)
 })
 const tailBuf=tailMesh.geometry.attributes.position,tailRest=tailBuf.array.slice()
 tailBuf.setUsage(T.DynamicDrawUsage);tailMesh.frustumCulled=false
 tailMesh.geometry.boundingSphere=new T.Sphere(V(0,.3,0),.82)

 // One low-poly hand for both tricks. Its local origin is the top of the open palm.
 const palm=node(root),biscuit=node(root),lick=node(head)
 part(palm,(b,arc,shape)=>{
   const peach='#ffc09b',sun='#ffd2ae',shade='#ef9879'
   b(0,-.049,.012,.116,.052,.141,peach,0,0,.15,12)
   b(0,-.067,.123,.082,.053,.112,peach,0,0,.21,10)
   // Thumb and four fingers with rounded tips and an offset at the knuckles.
   b(.1,-.032,.012,.037,.036,.098,peach,0,-.51,.19,10)
   b(.143,-.018,-.076,.03,.029,.06,sun,0,.044,.29,9)
   for(let i=0;i<4;i++){
     const x=-.078+.052*i,d=[.079,.094,.103,.093][i]
     b(x,-.025,-.083-d*.45,.028,.027,d,sun,0,.071-.048*i,.23,9)
   }
   // Sea-blue linen cuff edged with two fine ivory stripes.
   const band=(z,r,length,c,k=12)=>shape(new T.CylinderGeometry(r,r*.98,length,k),c,0,-.083-(z-.188)*.26,z,1,1,.83,1.825)
   band(.155,.084,.024,'#f9b544')
   band(.192,.1,.051,'#ffefce')
   band(.228,.102,.025,'#348d91')
   band(.246,.103,.012,'#fff6dc')
   band(.263,.106,.022,'#348d91')
   shape(new T.CylinderGeometry(.158,.101,1.13,12),'#60b8bc',0,-.25,.806,1,1,.85,1.825)
 },fur,false)
 // A toasted fish-shaped cookie, made from the same vertex-colour material as the kitten.
 part(biscuit,(b,arc,shape)=>{
   const outline=new T.Shape()
   outline.moveTo(-.112,0);outline.bezierCurveTo(-.076,.069,.003,.068,.067,.012)
   outline.lineTo(.107,.044);outline.quadraticCurveTo(.12,.045,.115,.033)
   outline.lineTo(.106,0);outline.lineTo(.115,-.039)
   outline.quadraticCurveTo(.114,-.049,.104,-.044);outline.lineTo(.065,-.012)
   outline.bezierCurveTo(.018,-.061,-.074,-.068,-.112,0)
   shape(new T.ExtrudeGeometry(outline,{depth:.019,bevelSize:.004,bevelThickness:.004,bevelSegments:1,curveSegments:6}),p=>C('#c56524').lerp(C('#ffba4d'),ease((p.z+.004)*50)),0,0,-.009)
   b(-.066,.01,.016,.009,.009,.003,'#803e1f',0,0,0,7)
   for(let j=0;j<2;j++){
     const x=-.031+j*.039
     arc([[x,.023,.015],[x+.009,0,.015],[x,-.023,.015]],.004,'#da782a',3)
   }
 },fur,false)
 part(lick,b=>b(0,0,0,.022,.022,.009,'#f78283',0,0,.22,9),fur,false)
 palm.visible=biscuit.visible=lick.visible=false

 const shadow=new T.Mesh(new T.PlaneGeometry(.85,1.18),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{weight:{value:1}},vertexShader:'varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float weight;void main(){float p=max(0.,1.-dot(v,v));gl_FragColor=vec4(.24,.13,.12,.37*weight*p*p);}' }))
 shadow.rotation.x=-PI/2;root.add(shadow);shadow.position.y=.009
 const hs=new T.Shape()
 hs.moveTo(0,.024);hs.bezierCurveTo(-.064,.13,-.175,.027,0,-.105);hs.bezierCurveTo(.175,.027,.064,.13,0,.024)
 const hearts=Array.from({length:2},(_,i)=>{
  let m=new T.Mesh(new T.ShapeGeometry(hs,7),new T.MeshBasicMaterial({color:['#f85d78','#fff3b9','#ff8f86'][i],transparent:true,depthWrite:false,side:T.DoubleSide}))
  sc.add(m);m.visible=false;return m
 })
 // A graph of clear sand, the centre of the pier and the short run of stairs.
 const stops=[[1.92,2.8],[2.18,3.93],[1.28,3.73],[0,3.21],[-1.93,3.02],[-2.95,3.31],[-2.51,2.46],[0,5.56],[.06,8.28],[0,.86],[.78,.14],[-.93,.12]]
 const paths=[[1,2,3],[0,2],[0,1,3],[0,2,4,7,9],[3,5,6],[4,6],[4,5],[3,8],[7],[3,10,11],[9,11],[9,10]]
 function floor(x,z){
   if(abs(x)>1.24)return .23
   if(z>3.72)return .27+.11*ease((z-3.72)/.18)
   if(z>2.51)return .23+.04*ease((.89-abs(x))/.23)
   return .248+.148*ease((2.55-z)/.2)+.164*ease((2.265-z)/.217)+.164*ease((1.978-z)/.217)+.038*ease((1.66-z)/.18)
 }
 let speed=0,last=-1,clock=0,lastPet=-20,waitUntil=4,nodeId=0,prev=-1,yaw=-.52,face=-.52,depart=0,dist=0,steps=0,route=null
 root.position.set(1.92,.23,2.8)
 let pat=0,requested=0,hoverX=0,hoverY=0,gazeX=0,gazeY=0
 let lean=0,aim=0,pointAt=-100,touchAt=-100,settle=0
 let knead=0,cuddle=0,press=0,lids=0
 function pet(t=last,kind){
   if(kind==null||kind<3){if(t-lastPet<(requested===3?2.74:requested===4?3.45:.37))return}
   requested=kind==null?pat++%3:kind
   lastPet=t
 }
 function cancelTrick(){
   if(requested<3)return
   requested=0;lastPet=-100;pointAt=touchAt=-100
   palm.visible=biscuit.visible=lick.visible=false
   for(const h of hearts)h.visible=false
 }
 function watch(x=0,y=0,touch=false){
   pointAt=last;hoverX=clamp(x,-1,1);hoverY=clamp(y,-1,1)
   if(touch)touchAt=last
 }
 const bell=(x,a,b,c,d)=>ease((x-a)/(b-a))*(1-ease((x-c)/(d-c)))
 function pose(t,step,walk,happy,camera,dt=.04){
   const shake=requested===3,feed=requested===4,trick=shake||feed
   const pulse=bell(happy,0,.39,1.25,2.20),sigh=trick?0:bell(happy,.05,.62,.79,1.72)
   const reach=shake?bell(happy,.28,.99,2.06,2.65):0
   const contact=shake?bell(happy,.93,1.08,1.93,2.16):0
   const pump=contact*.034*sin((happy-.96)*PI*3.56)
   const lift=shake?bell(happy,.35,.68,.74,1.025)+.75*bell(happy,2.02,2.21,2.31,2.57):0
   const nod=feed?bell(happy,.31,1.24,2.04,2.68):0
   const chew=feed?bell(happy,1.08,1.32,2.08,2.30):0
   const nibble=chew*sin((happy-1.19)*PI*5.5)
   const taste=feed?bell(happy,2.22,2.57,2.74,3.31):0
   const alert=shake?bell(happy,0,.41,1.98,2.64):feed?bell(happy,0,.42,2.15,2.72):0
   palm.visible=happy>=0&&((shake&&happy<2.69)||(feed&&happy<2.94))
   biscuit.visible=feed&&happy>=0&&happy<2.04
   lick.visible=feed&&happy>2.30&&happy<2.92
   if(palm.visible){
     if(shake){
       // The paw comes down onto the hand first. Both then move by the same distance.
       const out=1-bell(happy,.04,.92,2.055,2.71)
       palm.position.set(.177+.55*out,.228+pump-.51*out,.472+1.04*out)
       palm.rotation.set(.062,.586+.24*out,-.055)
     }else{
       const out=1-bell(happy,0,1.15,2.10,2.98)
       const present=bell(happy,.1,.58,.65,1.22)
       palm.position.set(.018+.74*out+.13*present,.389-.563*out-.011*nibble,.685+1.00*out+.031*present)
       palm.rotation.set(.094,.685+.18*out,-.065)
       if(biscuit.visible){
         const eaten=.43*ease((happy-1.20)/.22)+.33*ease((happy-1.59)/.21)+.24*ease((happy-1.88)/.16)
         biscuit.position.copy(palm.position);biscuit.position.y+=.044*(1-eaten)+.003
         biscuit.position.z-=.038;biscuit.position.x+=.009
         biscuit.scale.setScalar(1-eaten)
         biscuit.rotation.set(-.55+.14*present,.093,-.13-.071*nibble)
       }
     }
   }
   if(lick.visible){
     const n=bell(happy,2.305,2.41,2.455,2.563)+.72*bell(happy,2.66,2.75,2.78,2.9)
     lick.position.set(-.01*sin(13*happy),-.094-.013*n,.22)
     lick.scale.setScalar(n)
   }
   const phase=happy*PI,side=requested===1?-1:1
   const breath=sin(t*2.22),stride=sin(step),touch=1-ease((t-touchAt-.08)/.47)
   const relax=1-Math.exp(-dt*15)
   press+=(max(sigh,touch)-press)*relax
   knead+=((requested===1?bell(happy,.21,.8,1.19,1.81):0)-knead)*relax
   cuddle+=((requested===2?bell(happy,.19,.81,1.02,1.89):0)-cuddle)*relax
   const idle=1-walk
   let targetX=(1-ease((t-pointAt-1.3)/.9))*hoverX,targetY=(1-ease((t-pointAt-1.3)/.9))*hoverY
   targetX=targetX*(1-alert)+(shake?.73:.2)*alert;targetY=targetY*(1-alert)+.89*alert
   gazeX+=(targetX-gazeX)*(1-Math.exp(-dt*6.6))
   gazeY+=(targetY-gazeY)*(1-Math.exp(-dt*6.6))
   const camYaw=camera?atan2(camera.position.x-root.position.x,camera.position.z-root.position.z):0
   aim+=(clamp(delta(root.rotation.y,camYaw),-.76,.76)*idle-aim)*(1-Math.exp(-dt*6))
   const closeness=max(press*.8,pulse*.26)
   lean+=((.13*sigh*side+.19*press*sin(phase+.5)+.33*gazeX*touch)-lean)*(1-Math.exp(-dt*6.6))
   const shift=.036*nod-.018*reach-.029*knead-.044*cuddle+.01*walk*cos(step*2),rise=.0051*breath-.008*walk*cos(2*step)+.017*press-.068*cuddle-.042*nod+.009*reach+.019*taste
   const bodySwing=(-.009*stride*walk+.008*sigh*side)-knead*.028-.035*reach
   body.position.set(bodySwing,rise,shift)
   trunk.scale.y=1+.018*breath+.046*press
   trunk.rotation.x=-.061*cuddle-.015*walk*sin(2*step)
   neck.position.set(.040*lean+.027*reach,.49+.004*breath-.045*nod-.008*walk-.021*cuddle-.016*reach,.207+.012*press+.012*walk+.037*nod-.008*cuddle)
   neck.rotation.x=.34*walk+.30*nod+.18*cuddle+.115*reach
   head.position.set(.11*lean+.011*walk*stride,.716+.005*breath-.062*walk+.024*press-.05*cuddle+.011*pulse*sin(2*phase),.297+.073*walk+.046*press-.01*cuddle)
   head.position.x+=.036*reach
   head.position.y+=-.074*nod+.032*taste+.009*nibble+.30*pump-.014*reach
   head.position.z+=.071*nod+.015*reach
   let pitch=-.127
   if(camera)pitch=-clamp(atan2(camera.position.y-root.position.y-.7,max(.12,hypot(camera.position.x-root.position.x,camera.position.z-root.position.z))),-.27,.46)
   head.rotation.set(pitch*(1-.89*walk)+.058*walk+.024*sin(t*1.51)+.15*gazeY-.185*press+.15*cuddle-.045*pulse*cos(phase*2.1),
     aim+.31*gazeX+.05*sin(1.64*t)+.113*lean+.032*stride*walk,
     .028*cos(t*1.289)+lean+.13*cuddle+.075*knead-.07*gazeX,'YXZ')
   if(trick){
     const focusOnPaw=shake?bell(happy,.1,.42,.82,1.28):0
     head.rotation.x+=(.346-head.rotation.x)*nod+.079*nibble-.119*taste-.153*(shake?alert:0)+.198*focusOnPaw
     head.rotation.y*=1-.975*nod
     head.rotation.y+=.036*focusOnPaw-.171*reach
     head.rotation.z+=-.129*reach+.093*taste
   }
   const blink=bell((t+1.19)%4.77,0,.082,.12,.278)
   const slow=shake?bell(happy,1.34,1.57,1.67,1.96):feed?max(.93*chew,bell(happy,2.36,2.61,2.76,3.11)):bell(happy,.14,.43,.98,1.61)
   const rest=bell((t+3.34)%8.71,0,.18,.22,.49)
   lids+=(max(slow*(1-.28*knead),touch*.99)-lids)*relax
   eyes.open.value=1-max(blink,lids,rest)
   eyes.look.value.set(gazeX,-gazeY)
   for(let k=0;k<2;k++){
    const s=k?1:-1,e=ears[k],flick=max(0,sin(t*3.67+s*1.93))**16
    e.rotation.z=-s*(.013+.128*closeness+.104*flick+.041*walk)
    e.rotation.x=-.054+.117*sin(t*1.52+s)-.12*press+.12*flick
   }
   const yawCos=cos(root.rotation.y),yawSin=sin(root.rotation.y)
   for(const {j,s,leg,buf,flat} of legs){
    // Stance lasts 58% of a full four-beat walking cycle.
    const q=(step/(2*PI)+(s>0?.5:0)+(j<0?.235:0))%1
    const f=Math.max(0,(q-.58)/.42),liftPhase=sin(PI*f)**2
    const paw=j>0&&s>0,grip=paw?reach:0,reaching=paw?knead:0
    const off=walk*.314*(q<.58?.5-q/.58:ease(f)-.5)+grip*.24+reaching*.156+.036*cuddle*j
    // Project each foot to the pier or step under it, decoupled from the height of the torso.
    const zToe=leg.position.z+off+.022,xToe=leg.position.x
    const height=root.position.y<.18?0:floor(root.position.x+xToe*yawCos+zToe*yawSin,root.position.z-xToe*yawSin+zToe*yawCos)-root.position.y
    const up=(paw?pump+.070*lift:0)+.229*grip+.075*walk*liftPhase+reaching*(.193+.029*cos(phase*2.1))+clamp(height,-.103,.175)*(1-max(reaching,grip))
    const diag=(j>0?1:-1)*.019*walk*stride
    const a=buf.array
    for(let n=0;n<a.length;n+=3){
      const y=flat[n+1],u=ease((y-.082)/.313),hinge=4*u*(1-u)
      a[n]=flat[n]+(bodySwing+diag)*u+s*(.012*hinge+(.049*reaching+.071*grip)*(1-u))
      a[n+1]=y+rise*u+up*(1-u)+.015*hinge*reaching
      a[n+2]=flat[n+2]+shift*u+(1-u)*off+hinge*(j>0?-.024-.042*reaching-.036*grip:.038+.025*liftPhase*walk)
    }
    buf.needsUpdate=true
   }
   tail.position.y=.406+rise
   tail.rotation.set(-.068+.197*walk-.064*press,-.42+.198*sin(t*1.51)+.125*stride*walk,-.02+.09*cos(t*1.88))
   const points=tailBuf.array
   for(let i=0;i<points.length;i+=3){
    const y=tailRest[i+1],q=clamp(y/.6)
    points[i]=tailRest[i]+q*(.129*sin(t*2.71-2.4*q)+.087*press+.046*pulse*sin(6*happy-2*q))
    points[i+1]=y+q*(.027*sin(t*1.7-q)-.12*walk+.044*press)
    points[i+2]=tailRest[i+2]+q*(.068*cos(t*2.01-2.27*q)-.27*walk)
   }
   tailBuf.needsUpdate=true
   shadow.visible=abs(root.position.x)>1.2||!(root.position.z>1.51&&root.position.z<2.505)
   root.updateMatrixWorld();anchor.setFromMatrixPosition(head.matrixWorld)
   for(let [i,h] of hearts.entries()){
     const u=(happy-(shake?.96:feed?2.05:.22)-i*.244)/1.57
     h.visible=u>0&&u<1
     if(!h.visible)continue
     h.position.copy(anchor);h.position.y+=.314+.44*u
     if(camera)h.quaternion.copy(camera.quaternion)
     h.translateX((i===0?.207:-.217)*side+.05*sin(5*u+i))
     h.rotateZ(.18*sin(5*u+i))
     h.scale.setScalar((i===0?.81:.55)*ease(u*5)*(.98+.09*sin(u*PI*3)))
     h.material.opacity=ease((1-u)*3)
   }
 }
 function update(t,camera,hold=false){
   const dt=last<0?0:clamp(t-last,0,.09)
   last=t
   const happy=t-lastPet
   let walk=0
   const pause=hold||(happy>=0&&happy<(requested===3?2.83:requested===4?3.56:2.28))
   if(pause){
     if(camera){
       const target=atan2(camera.position.x-root.position.x,camera.position.z-root.position.z)
       yaw+=delta(yaw,target)*(1-Math.exp(-dt*4.65))
     }
     settle=.26
   }else{
     let easing=1-ease(settle/.26)
     settle=max(0,settle-dt)
     if(route&&abs(delta(yaw,face))>1.1)easing=0
     clock+=dt*easing
     if(clock>=waitUntil&&!route){
       const next=paths[nodeId],choices=next.filter(v=>v!==prev||next.length===1)
       const end=choices[Math.floor(random()*choices.length)]
       const [x,z]=stops[nodeId],[X,Z]=stops[end]
       dist=hypot(X-x,Z-z);face=atan2(X-x,Z-z)
       route={end,x,z,dx:X-x,dz:Z-z,duration:dist/(.64+.17*random())+.36}
       depart=clock+.12+abs(delta(yaw,face))*.06
     }
     if(route){
       yaw+=delta(yaw,face)*(1-Math.exp(-dt*6.3))
       const {end,x,z,dx,dz,duration}=route
       const q=clamp((clock-depart)/duration),edge=min(.27,.34/duration)
       const f=q<edge?q*q/(2*edge):q>1-edge?1-edge-(1-q)**2/(2*edge):q-edge/2
       const s=f/(1-edge)
       walk=easing*clamp(min(q,1-q)/edge)
       const nx=x+s*dx,nz=z+s*dz
       steps+=hypot(nx-root.position.x,nz-root.position.z)*PI/.272
       root.position.set(nx,floor(nx,nz),nz)
       if(q>=1){prev=nodeId;nodeId=end;route=null;waitUntil=clock+1+random()*3}
     }else if(camera){
       const target=atan2(camera.position.x-root.position.x,camera.position.z-root.position.z)
       yaw+=delta(yaw,target)*(1-Math.exp(-dt*.87))
     }
   }
   speed+=(walk-speed)*(1-Math.exp(-dt*13))
   root.rotation.y=yaw;pose(t,steps,speed,happy,camera,dt)
 }
 update(0)
 return {root,hit,anchor,pet,watch,update,cancelTrick,get step(){return steps},get walk(){return speed}}
}
