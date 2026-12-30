function buildScene(T,renderer,texture){
 const sc=new T.Scene(),model=makeIsland(T),obj={},hit=[]
 sc.fog=new T.FogExp2('#ffc9be',.0095)
 const sun=new T.DirectionalLight(0xffc185,2.7)
 sun.position.set(2.24,6.5,-13.2);sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:.4,far:34,left:-11,right:11,top:10,bottom:-11})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00019;sun.shadow.normalBias=.017;sun.shadow.radius=2.8
 sc.add(sun,new T.HemisphereLight(0xffedfc,0xffc4ad,1.44))
 const windowLight=new T.PointLight(0xffdfa9,7.2,6.25,1.9)
 windowLight.position.set(-0.12,2.92,-1.14);sc.add(windowLight)
 const rim=new T.DirectionalLight(0xc8edff,.71);rim.position.set(4,5,-6);rim.position.set(-3,3.5,5.7);sc.add(rim)
 const apricot=new T.PointLight(0xffad71,5.2,7.75,1.8);apricot.position.set(.05,3.1,.91);sc.add(apricot)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 for(let m of model.meshes){
  const g=new T.BufferGeometry()
  for(const [k,values,count] of [['position',m.v,3],['color',m.colors,3],['normal',m.norm,3],['uv',m.uv,2]])if(values.length)g.setAttribute(k,new T.Float32BufferAttribute(values,count))
  g.setIndex(m.i)
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:m.texture?texture(m.texture):null})
  mat.shadowSide=T.DoubleSide
  if(m.texture){mat.emissive.set('#95959d');mat.emissiveMap=mat.map}
  if(m.name==='bulb'){mat.emissive.set('#ffefb7');mat.emissiveIntensity=1.45}
  if(m.name==='sail'||m.name==='far')mat.emissive.set('#1c2f32')
  const o=new T.Mesh(g,mat);o.receiveShadow=true;o.castShadow=m.name!=='sand'
  o.name=m.name;obj[m.name]=o;sc.add(o);hit.push(o)
 }
 const disc=new T.PlaneGeometry(2,2);disc.rotateX(-Math.PI/2)
 const sh=new T.ShaderMaterial({vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){vec2 p=v*2.-1.;gl_FragColor=vec4(.29,.17,.08,.32*pow(max(0.,1.-dot(p,p)),2.1));}',transparent:true,depthWrite:false})
 const shadows=new T.InstancedMesh(disc,sh,model.ao.length)
 model.ao.forEach(([x,y,z,w,d,o],i)=>shadows.setMatrixAt(i,new T.Matrix4().makeScale(w,1,d).setPosition(x,y,z)))
 sc.add(shadows)
 const clock={value:0}
 const vert='varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}'
 const beam={value:1},lamp=new T.Vector3(...model.beacon)
 const glow=new T.ShaderMaterial({uniforms:{beam},vertexShader:`varying vec2 v;varying float power;uniform float beam;void main(){v=uv;power=instanceMatrix[3][2]>30.?beam:1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*p;}`,fragmentShader:`varying vec2 v;varying float power;void main(){float d=length(v-.5);gl_FragColor=vec4(1.,.59,.19,power*(.42*exp(-29.*d*d)+.065*exp(-8.*d*d)));}`,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const lights=[[lamp.x-.23,lamp.y,lamp.z-.53,2.5]]
 for(let side of [-1,1]){
  for(let j=1;j<10;j++){let q=j/10;lights.push([side*3.36*q,3.486-.106*q-.115-.356*Math.sin(Math.PI*q),.501,.39])}
  lights.push([side*1.68,2.54,-2.07,.85],[side*.957,1.127,9.183,.57])
 }
 const halos=new T.InstancedMesh(new T.PlaneGeometry(2,2),glow,lights.length)
 lights.forEach(([x,y,z,w],i)=>halos.setMatrixAt(i,new T.Matrix4().makeScale(w,w,w).setPosition(x,y,z)))
 sc.add(halos)
 const uniforms={t:clock,beam,lamp:{value:lamp},evening:{value:texture('evening.webp')}}
 const skycode=`
 uniform sampler2D evening;
 uniform float t;
 const vec3 sunlight=vec3(.021,.052,-.99842);
 vec3 cloud(vec3 w){
   float h=max(0.,w.y+.035);
   float front=smoothstep(-.42,.50,-w.z);
   float u=.496+.479*sin(2.41*w.x+.48+.007*sin(t*.063));
   float v=.238+.741*(1.-exp(-4.69*h));
   vec3 sky=pow(max(texture2D(evening,vec2(u,v)).rgb,vec3(0.)),vec3(.45455));
   vec3 base=mix(vec3(1.,.753,.625),vec3(.875,.576,.693),smoothstep(.015,.24,h));
   base=mix(base,vec3(.43,.55,.811),smoothstep(.19,.54,h));
   sky=mix(base,sky*vec3(1.04,1.06,1.08)+vec3(.085,.051,.079),.745+.065*front);
   sky=mix(sky,vec3(.414,.49,.771),smoothstep(.4,.74,h));
   float a=length(w-sunlight);
   sky+=vec3(.186,.159,.125)*exp(-8.0*a);
   sky=mix(vec3(1.,.778,.643),sky,.75+.25*smoothstep(.0,.055,h));
   return sky;
 }`
 const water=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:`
 varying vec3 pos; ${skycode}
 uniform vec3 lamp;uniform float beam;
 float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973)); v+=dot(v,v.yzx+19.19); return fract((v.x+v.y)*v.z);}
 float perlin(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float caustic(vec2 p){float a=sin(p.x+sin(p.y*.83+t*.34))+cos(p.y*1.12-sin(p.x*.81-t*.19));return pow(max(0.,1.-abs(a)*.59),8.);}
 void main(){
 vec2 p=pos.xz,b=p/vec2(8.7,6.2);float a=atan(b.y,b.x);
 float d=length(b)/(1.+.036*sin(5.*a)+.024*sin(8.*a+.5)+.012*cos(13.*a));
 float n=perlin(p*1.78+vec2(.1*t,.18*t)),n2=perlin(p*4.6-.127*t);
 float w=d+.008*sin(a*27.+t)+.029*(n-.5)+.011*(n2-.5);
 float depth=smoothstep(1.,2.05,d+.176*(perlin(p*.66)-.5));
 vec3 c=mix(vec3(.428,.812,.8),vec3(.232,.614,.706),depth);
 c=mix(c,vec3(.26,.43,.644),smoothstep(2.,4.,d));
 c=mix(vec3(.875,.955,.838),c,smoothstep(.996,1.202,w));
 float foo=caustic(p*4.31+vec2(.136*t,.086*t)+.65*n)+.68*caustic(p*6.76-.132*t+n2*.38);
 c+=vec3(.41,.33,.22)*(.11+.159*foo)*(1.-depth*.74);
 c+=.058*(n-.44)+.04*(n2-.55);
 float foam=1.-smoothstep(.003,.014,abs(w-1.023-.008*sin(1.32*t+a*6.)));
 foam+=.65*(1.-smoothstep(.002,.009,abs(w-1.066-.016*sin(t+3.*a))))*smoothstep(.36,.7,n);
 foam+=.36*(1.-smoothstep(.001,.008,abs(w-1.133-.022*sin(t*.76+a*7.))))*smoothstep(.39,.8,n2);
 float spark=perlin(p*vec2(3.,16.)+vec2(.5*t,.284*t));
 c=mix(c,vec3(1.,1.,.966),min(1.,foam+.66*smoothstep(.895,.992,spark)));
 c=mix(c,vec3(.121,.49,.52),.32*(1.-smoothstep(.0,.34,abs(p.x-0.17)-.85))*step(4.,p.y)*(1.-smoothstep(9.,9.53,p.y)));
 c*=1.-.25*(1.-smoothstep(.05,1.35,length((p-vec2(7.65,5.02))*vec2(.79,1.18))));
 vec2 q=p-vec2(-10.48,-3.68);
 c*=1.-.224*(1.-smoothstep(.05,1.29,length(q*vec2(1.16,.72))));
 vec3 r=normalize(pos-cameraPosition);
 float fac=-r.y, dist=length(p);
 float wind=perlin(p*vec2(2.4,14.)-vec2(.23*t,1.9*t));
 float rib=perlin(p*vec2(1.23,5.6)+vec2(.29*t,.64*t));
 float da=(wind-.48)*.15+(rib-.5)*.20;
 vec3 refl=normalize(vec3(r.x+.44*da,fac+.02+da,r.z+.14*da));
 vec3 reflected=cloud(refl);
 float proximity=1.-smoothstep(.02,.43,fac);
 float faraway=smoothstep(11.,45.,dist);
 float fres=.065+.5*proximity+.22*faraway;
 c=mix(c,reflected*vec3(.98,.933,1.0),fres);
 float sunx=length(normalize(r.xz)-normalize(sunlight.xz));
 float band=exp(-pow(sunx/(.081+fac*.26),2.));
 float glint=exp(-pow(sunx/(.018+fac*.28),2.));
 float flecks=smoothstep(.445,.66,.65*wind+.35*rib);
 c+=vec3(1.,.51,.201)*(.43*band+.32*glint+flecks*(.21*band+1.22*glint))*(1.-smoothstep(.13,.68,fac));
 c+=vec3(1.,.8,.65)*.58*smoothstep(.86,.93,spark)*(1.-.31*depth);
 c=mix(c,vec3(.99,.748,.644),.6*smoothstep(62.,149.,dist));
 // Break up the beacon's reflection with the existing ripple field.
 if(p.y>9.&&p.y<lamp.z){
   vec2 axis=lamp.xz-cameraPosition.xz, dp=p-cameraPosition.xz;
   float off=abs(dot(vec2(axis.y,-axis.x),dp)*.022+da*5.);
   float fall=smoothstep(9.,35.,p.y)*(1.-smoothstep(lamp.z-3.,lamp.z,p.y));
   c+=vec3(1.,.58,.209)*beam*fall*flecks*(.06+.4*flecks)*(1.-smoothstep(.04,1.1,off));
 }
 gl_FragColor=vec4(c,1.);
 }`})
 const sea=new T.Mesh(new T.PlaneGeometry(390,390),water);sea.rotation.x=-Math.PI/2;sc.add(sea)
 const sky=new T.Mesh(new T.SphereGeometry(148,44,26),new T.ShaderMaterial({side:T.BackSide,uniforms,vertexShader:vert,fragmentShader:`
 varying vec3 pos;
 ${skycode}
 void main(){vec3 r=normalize(pos-cameraPosition);
 vec3 c=cloud(r);float d=length(r-sunlight);
 c+=vec3(.343,.247,.155)*exp(-28.*d)+vec3(.056,.032,.018)*exp(-12.*d);
 c=mix(c,vec3(1.,1.,.912),1.-smoothstep(.021,.0225,d));
 gl_FragColor=vec4(c,1.);}`}))
 sc.add(sky)
 const gram=makeGram(T,sc)
 const kitty=makeKitty(T,sc)
 hit.push(...gram.hit,...kitty.hit)
 return {sc,hit,gram,kitty,update(t,cam,playing=false,hold=false){
  beam.value=.185+1.15*Math.pow(.5+.5*Math.cos(1.56*(t-2)),4)
  clock.value=t;obj.sail.position.y=.047*Math.sin(t*1.46);obj.far.position.y=.076*Math.cos(t);obj.sail.rotation.y=.012*Math.cos(.537*t)
  gram.update(t,playing,cam);kitty.update(t,cam,hold)
 }}
}
