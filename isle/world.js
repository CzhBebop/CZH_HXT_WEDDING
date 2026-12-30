function makeIsland(T){
const P=Math.PI,TAU=P*2,V=(...v)=>new T.Vector3(...v),C=c=>new T.Color(c)
let seed=10301;function r(){seed=seed*16807%2147483647;return seed/2147483647}
const pick=a=>a[Math.floor(r()*a.length)],sin=Math.sin,cos=Math.cos
const bins={},spheres={},boxes=new T.BoxGeometry(),groups=[new T.Matrix4()],ao=[]
let key='',moving=''
function group(x,y,z,a,f,rx=0,rz=0){
 const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,a,rz,'YXZ')).setPosition(x,y,z)
 groups.push(m.premultiply(groups[groups.length-1]));f();groups.pop()
}
const v=V(),n=V(),mat=new T.Matrix4(),nm=new T.Matrix3(),scale=V(),q=new T.Quaternion()
function shape(g,c,x,y,z,w=1,h=1,d=1,rot=null,tex=''){
 let id=tex||moving||key||'rest',b=bins[id]??=( {name:id,texture:tex,v:[],i:[],uv:[],colors:[],norm:[]} )
 mat.compose(v.set(x,y,z),rot||q,scale.set(w,h,d)).premultiply(groups[groups.length-1]);nm.getNormalMatrix(mat)
 const {position,normal,uv}=g.attributes,off=b.v.length/3,col=C(c)
 for(let j=0;j<position.count;j++){
  v.fromBufferAttribute(position,j).applyMatrix4(mat);b.v.push(v.x,v.y,v.z)
  n.fromBufferAttribute(normal,j).applyMatrix3(nm).normalize();b.norm.push(n.x,n.y,n.z)
  if(tex)b.uv.push(uv.getX(j),uv.getY(j))
  b.colors.push(col.r,col.g,col.b)
 }
 if(g.index)for(let j of g.index.array)b.i.push(j+off);else for(let j=0;j<position.count;j++)b.i.push(j+off)
}
function turn(ax=0,ay=0,az=0){return new T.Quaternion().setFromEuler(new T.Euler(ax,ay,az,'YXZ'))}
function box(x,y,z,w,h,d,c,ax=0,ay=0,az=0){shape(boxes,c,x,y,z,w,h,d,turn(ax,ay,az))}
const rounded={}
function pad(x,y,z,w,h,d,c,b=.064,ax=0,ay=0,az=0){
 const id=[w,h,d,b].join();b=Math.min(w/2,h/2,d/2,b)
 if(!rounded[id]){
  const g=new T.BoxGeometry(w,h,d,5,5,5),p=g.attributes.position,N=g.attributes.normal
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i)
   for(let k=0;k<3;k++){const t=v.getComponent(k),s=[w,h,d][k]/2;v.setComponent(k,Math.sign(t)*(s-b+b*(Math.abs(t)/s-.2)/.8))}
   n.copy(v).clamp(V(-w/2+b,-h/2+b,-d/2+b),V(w/2-b,h/2-b,d/2-b));v.sub(n).normalize()
   N.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(b).add(n);p.setXYZ(i,v.x,v.y,v.z)}
  rounded[id]=g
 }
 shape(rounded[id],c,x,y,z,1,1,1,turn(ax,ay,az))
}
const cyls={}
function cy(x,y,z,rad,h,c,u=1,s=14,ax=0,ay=0,az=0){
 const g=cyls[[u,s]]??=new T.CylinderGeometry(u,1,1,s);shape(g,c,x,y,z,rad,h,rad,turn(ax,ay,az))
}
function ball(x,y,z,w,h,d,c,az=0,ay=0,ax=0,s=10){const g=spheres[s]??=new T.SphereGeometry(1,s,Math.ceil(s*.65));shape(g,c,x,y,z,w,h,d,turn(ax,ay,az))}
const unit=V(0,1,0)
function rod(a,b,rad,c,u=1,s=8){
 const g=cyls[[u,s]]??=new T.CylinderGeometry(u,1,1,s),dv=V(...b).sub(V(...a))
 shape(g,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,rad,dv.length(),rad,new T.Quaternion().setFromUnitVectors(unit,dv.normalize()))
}
function ring(x,y,z,rad,tube,c,ax=0,ay=0,arc=TAU,az=0){shape(new T.TorusGeometry(rad,tube,7,Math.max(5,Math.round(32*arc/TAU)),arc),c,x,y,z,1,1,1,turn(ax,ay,az))}
function patch(pts,idx,c){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));g.setIndex(idx);g.computeVertexNormals();shape(g,c,0,0,0)}
function shadow(x,y,z,w,d,o=.46){v.set(x,y,z).applyMatrix4(groups.at(-1));ao.push([v.x,v.y,v.z,w,d,o])}
const cream='#fff8e8',white='#fffdf7',sun='#ffbc48',butter='#ffe194',coral='#ff7454',rose='#f5978a',wood='#b6764e',oak='#d49762',pale='#efc797',dark='#794931',rope='#c99666',blue='#4796bb',navy='#193f52',lagoon='#138989',mint='#9ddacc',pool='#75c8c1',palmGreen=['#408f69','#76b660','#acd163','#3a9f7e','#5ba359','#bed960'],planks=['#edb97e','#f1c28c','#edbf86','#f4cd9d','#ecb984']
function photo(x,y,z,w,h,f,border=.045,frame=white,a=0,tilt=0){
 group(x,y,z,a,()=>{box(0,0,0,w+border*2,h+border*2.8,.05,frame)
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 const ratio=({'together.webp':.75,'summer.webp':.75,'pair.webp':.667,'breeze.webp':.75,'evening.webp':1.333,'amber.webp':1.333})[f]
 if(ratio){
 const rw=w/h,tw=Math.min(1,rw/ratio),th=Math.min(1,ratio/rw)
 let fx=f==='amber.webp'?.93:.5,fy=f==='together.webp'?.075:.5
 for(let n=0;n<uv.count;n++)uv.setXY(n,uv.getX(n)*tw+(1-tw)*fx,uv.getY(n)*th+(1-th)*fy)
 }
 shape(g,white,0,border*.32,.027,1,1,1,null,f)},0,tilt)
}
function garland(a,b,dip,count,flags=false){
 let prev=a
 for(let i=1;i<=count;i++){
 let t=i/count,pp=a.map((x,j)=>x+(b[j]-x)*t-(j===1?dip*sin(t*P):0));rod(prev,pp,.012,dark,1,5)
 if(i<count){
 let [x,y,z]=pp
 if(flags){let w=.135,dx=w*cos(Math.atan2(b[2]-a[2],b[0]-a[0])),dz=w*sin(Math.atan2(b[2]-a[2],b[0]-a[0]))
 patch([[x-dx,y,z-dz],[x+dx,y,z+dz],[x+.025,y-.31,z+.055]],[0,2,1],[white,sun,pool,coral][i%4])}
 else {cy(x,y-.042,z,.024,.086,wood,1,6);moving='bulb';ball(x,y-.115,z,.059,.073,.059,'#ffedb4',0,0,0,7);moving=''}
 }
 prev=pp}
}
function sprig(x,y,z,h,c,rot,bent,w){
 let pts=[],idx=[]
 for(let j=0;j<=5;j++){
  let t=j/5,l=t*h*bent,yy=y+h*(t-t*t*bent*.53),ww=sin(P*t)**.63*w+.001
  for(let k=-1;k<=1;k++)pts.push([x+l*sin(rot)+k*ww*cos(rot),yy+(1-Math.abs(k))*ww*.46,z+l*cos(rot)-k*ww*sin(rot)])
  if(j)for(let i=0;i<2;i++){let p=(j-1)*3+i;idx.push(p,p+3,p+1,p+1,p+3,p+4)}
 }
 patch(pts,idx,c)
}
function shrub(x,y,z,s=1,flowers=false){
 shadow(x,y+.01,z,.75*s,.66*s,.52)
 for(let j=0;j<12;j++)sprig(x,y,z,s*(.45+r()*.68),pick(palmGreen),j*2.4,.28+r()*.93,.075*s+r()*.105*s)
 if(flowers)for(let j=0;j<5;j++)flower(x+(r()-.5)*s*.79,y+(.36+r()*.28)*s,z+(r()-.5)*s*.78,s*.096,pick([white,rose,'#ff866d',butter]))
}
function flower(x,y,z,s,c){
 for(let j=0;j<5;j++){let a=j*1.257;ball(x+.67*s*cos(a),y+.56*s*sin(a),z-.3*s*sin(a),s*.63,s*.55,s*.5,c,0,0,0,5)}
 ball(x,y,z+s*.34,s*.46,s*.46,s*.41,sun,0,0,0,5)
}
function planter(x,y,z,s,c=cream){
 cy(x,y+.25*s,z,.22*s,.5*s,c,1.31);cy(x,y+.44*s,z,.306*s,.1*s,c)
 cy(x,y+.495*s,z,.26*s,.012,dark);shrub(x,y+.49*s,z,.86*s);shadow(x,y+.009,z,.51*s,.5*s)
}
function palm(x,z,h,lean,angle,span){
 group(x,.23,z,angle,()=>{
 shadow(0,.011,0,.94,.77)
 function p(t){return [lean*(1-cos(t*1.65)),h*t,.17*sin(P*t)]}
 for(let i=0;i<16;i++){
 let a=p(i/16),b=p((i+1.09)/16)
 rod(a,b,.193-i*.0055,i%2?'#bd8857':'#ce9861',.85,9)
 }
 const [X,Y,Z]=p(1)
 for(let j=0;j<12;j++){
 let a=j*2.399,sz=(.78+.29*r())*span,up=j<5?.53:j<9?.24:.03
 group(X,Y,Z,a,()=>{
 let k=.88+r()*.24
 function pt(t,side=0,dx=0){
  return [sz*(t+dx),sz*((up+1.17)*t-(1.40+.26*r0)*t*t-.09*Math.abs(side)),sz*(Math.sin(P*t)**.7*.175*side*k+.084*t*t)]
 }
 let r0=r(),leaf=pick(j<6?['#7dbb49','#83c653','#5cb66b','#a2cc52']:['#32946c','#59ac5d','#4cab76','#6cba55'])
 for(let i=0;i<9;i++){
 let a=i/9,b=(i+1)/9,m=(i+.5)/9
 rod(pt(a),pt(b),.025*(1.15-a),leaf,.78,5)
 for(let s of [-1,1]){
 let shift=sin(m*P)*(.08+r()*.025)
 patch([pt(a),pt(a,s,shift*.94),pt(m,s,shift),pt(b,s,shift*.76),pt(b)],[0,1,2,0,2,4,2,3,4],i%3?leaf:'#69b867')
 }
 }
 })
 }
 for(let j=0;j<4;j++)ball(X+.159*sin(j*2),Y-.13-.045*j,Z+.165*cos(j*2),.14,.19,.14,j%2?'#b37c32':'#e4b247')
 })
}
// A gently sloping sand shelf. The sea shader follows the same coast.
let pts=[[0,.23,0]],ind=[]
for(let [ix,t] of [.55,.8,.87,.91,.953,1,1.08,1.28].entries()){
 for(let j=0;j<144;j++){
 let a=TAU*j/144,R=t*(1+.036*sin(5*a)+.024*sin(8*a+.5)+.012*cos(13*a))
 pts.push([8.7*R*cos(a),[.23,.23,.214,.181,.102,.001,-.142,-.37][ix],6.2*R*sin(a)])
 let i=1+ix*144+j,k=i+1-(j===143?144:0)
 if(!ix)ind.push(0,k,i);else ind.push(i-144,k-144,k,i-144,k,i)
 }
}
key='sand';patch(pts,ind,'#ffe3b8');key=''
for(let i=0;i<195;i++){
 let a=r()*TAU,R=.66+r()*.229,x=8.7*cos(a)*R,z=6.2*sin(a)*R,s=.012+r()**3*.065
 ball(x,.23,z,s,.55*s,s*.8,pick(['#ffeccc','#e3ba87','#f6c281','#fff2d4']),0,0,0,5)
}
palm(-4.45,-2.35,4.8,-1.22,.22,2.25);palm(-6.42,-.95,3.5,-.84,-.6,1.74)
palm(5,-2.27,5.4,.86,.21,2.32);palm(6.5,-1.64,3.75,.9,-.56,1.88)
palm(2.87,-4.18,4.84,.78,1.2,1.76);palm(-2.95,-4.12,4.03,-.8,.14,1.97)
for(let i=0;i<37;i++){
 let a=P*(.79+i/38*1.36),x=6.74*cos(a)+r()*.93-.4,z=4.65*sin(a)+r()*.9-.5
 if(z<.32||x<-6.19||x>6.14)shrub(x,.23,z,.52+r()*.83,i%3===0)
}
for(let i=0;i<29;i++){
 let a=P*(.85+i/29*1.32),s=.2+r()*.46,x=8.46*cos(a),z=5.79*sin(a)
 shape(new T.DodecahedronGeometry(1),pick(['#d6bb98','#aaafa4','#d9c4a6','#eee1c5']),x,.056,z,s,.8*s,.96*s,turn(.13,r()*4,r()))
}

// Whitewashed timber cabin and a broad open deck
key='cabin'
box(0,.462,-1.35,7.08,.415,5.62,wood)
for(let i=0;i<28;i++)box(-3.51+(i+.5)*.251,.7,-1.35,.242,.12,5.76,pick(planks))
box(0,.575,1.544,7.14,.127,.11,pale);box(0,.39,1.544,7.14,.145,.11,oak)
for(let i=0;i<3;i++)box(0,.31+i*.164,2.27-i*.292,2.55-i*.057,.169,.373,pick(planks))
for(let i=0;i<10;i++){
 box(0,.912+.248*i,-4.07,6.87,.239,.12,i%2?'#a7dcd5':'#9cd6d0')
 for(let s of [-1,1]){
 if(i<4)box(s*3.392,.909+.248*i,-1.95,.112,.239,4.3,'#c4e6db')
 box(s*3.392,.909+.248*i,-3.56,.112,.239,1.06,'#b5e1d7')
 }
}
for(let s of [-1,1]){
 for(let z of [-4.12,-2.91,-1.03,.25]){
  box(s*3.38,2.072,z,.173,2.85,.173,white)
  box(s*3.38,.94,z,.218,.34,.228,cream)
  box(s*3.38,1.74,z,.238,.1,.218,white)
 }
 box(s*3.38,1.77,-1.66,.28,.078,3.82,white)
 box(s*3.38,3.42,-1.91,.24,.22,4.75,white)
 for(let i=0;i<6;i++)box(s*3.384,2.54,-2.856+.265*i,.078,1.58,.064,white)
 for(let i=0;i<10;i++)box(s*3.408,2.55,-.54,.092,.134,1.06,'#5ea7ab',0,0,-.23*s)
 // pleated linen curtains, tied on either side
 for(let i=0;i<7;i++){
 let points=[],ids=[]
 for(let j=0;j<=16;j++){
  let t=j/16,w=.14+.9*Math.abs(t-.56)**1.52
  for(let a=0;a<3;a++)points.push([s*(3.29-w*(i+a/2)/5),3.31-t*2.52,.02+sin(a*P*.5)*.089+.043*sin(t*5)+.022*i])
  if(j>0)for(let q=0;q<2;q++){let k=(j-1)*3+q;ids.push(k,k+3,k+1,k+1,k+3,k+4)}
 }
 patch(points,ids,i%2?'#fffdf4':'#fff5e5')
 }
 cy(s*3.18,1.862,.127,.151,.098,oak)
 // Sea blue standing seam roof with white fascia and exposed rafters
 let theta=Math.atan2(1.71,3.91)
 for(let i=0;i<18;i++){
 let z=-4.52+i*.216
 box(s*1.956,4.35,z,4.304,.145,.216,i%4===0?'#619fb8':'#6bafc5',0,0,-s*theta)
 box(s*1.956,4.461,z+.094,4.309,.059,.045,'#8ac3cf',0,0,-s*theta)
 }
 box(s*3.91,3.475,-2.67,.17,.245,4.01,cream)
 for(let z of [-4.59,-3.6,-2.38,-1.28,-.65,.37]){
 box(s*1.955,4.318,z,4.361,.204,.146,white,0,0,-s*theta)
 if(z===.37||z===-4.59)box(s*1.88,4.391,z+.077,4.24,.071,.058,pale,0,0,-s*theta)
 }
 for(let z of [.35,-4.01])box(s*2.924,3.018,z,.126,1.166,.14,white,0,0,s*.86)
}
box(0,5.227,-2.095,.255,.192,5.232,white)
for(let z of [-4.03,.34]){
 box(0,3.412,z,6.934,.19,.184,white)
 box(0,4.261,z,.133,1.677,.14,white)
 for(let s of [-1,1])box(s*.798,3.951,z,.124,1.779,.14,white,0,0,-s*1.01)
}
garland([-3.36,3.38,.44],[0,3.486,.44],.356,10)
garland([0,3.486,.44],[3.36,3.38,.44],.356,10)
garland([-3.32,3.762,-1.58],[3.32,3.762,-1.58],.271,18,true)
photo(0,3.796,.554,1.683,.657,'ch.png',.042,white)
for(let j of [-1.68,1.73]){
 cy(j,3.393,-2.144,.012,1.53,dark);cy(j,2.806,-2.144,.38,.394,'#dc9e5c',.35,22)
 for(let k=0;k<5;k++)cy(j,2.608+.068*k,-2.144,.387-.043*k,.023,pale,1,28)
 moving='bulb';ball(j,2.611,-2.144,.135,.135,.135,butter);moving=''
}
shadow(0,.771,-2.21,4.76,2.32,.39)
planter(-3.06,.761,.89,.95);planter(3.08,.761,.864,.86,'#d57253')
for(let s of [-1,1]){
 for(let j=0;j<2;j++) shrub(s*(3.42-.643*j),.23,1.814,.65+.386*r(),true)
 for(let j=0;j<3;j++) shrub(s*(3.9+.416*r()),.23,-1.667+j*.948,.883+.403*r(),j===0)
}
key='stay'
// Woven rug, upholstered sofa, and a guest book on the coffee table
for(let j=0;j<11;j++)box(.14,.777,-1.519+j*.155,3.375,.023,.157,j%4===0?'#83b4bc':cream)
for(let i=0;i<19;i++)for(let s of [-1,1])box(.14+s*1.753,.78,-1.528+i*.086,.157,.02,.032,cream)
pad(.12,1.021,-2.947,2.834,.422,.994,'#4b929e',.142)
pad(.12,1.415,-3.331,2.84,1,.287,'#67b5ba',.137,-.09)
for(let j of [-1,1]){
 pad(.12+j*1.262,1.355,-2.954,.34,.631,1.016,'#77c6c2',.161)
 pad(.12+j*.545,1.295,-2.838,1.059,.222,.826,'#b1dfd4',.1)
 pad(.12+j*.757,1.654,-2.951,.641,.57,.241,j===1?butter:cream,.117,-.23,-.16*j,j*.167)
}
box(.091,2.526,-3.957,1.988,1.592,.053,wood)
photo(.091,2.526,-3.901,1.794,1.343,'together.webp',.071)
box(.091,3.349,-3.754,1.189,.055,.082,'#e3b276')
shadow(0,.8,-1.133,1.19,.731)
for(let a=0;a<3;a++)rod([.41*sin(a*2.09),.781,-1.12+.391*cos(a*2.09)],[.276*sin(a*2.09),1.145,-1.12+.26*cos(a*2.09)],.046,wood)
cy(0,1.175,-1.12,.656,.106,cream,1,28)
box(.085,1.237,-.994,.531,.027,.356,'#ee9f74',0,.185);box(.107,1.258,-1.019,.45,.018,.334,white,0,-.035)
box(.105,1.271,-.972,.345,.009,.014,oak);box(.106,1.271,-.921,.225,.009,.012,oak)
ball(-.383,1.355,-1.209,.127,.17,.125,blue)
for(let i=0;i<5;i++){let x=-.383+.146*sin(i*2.39),y=1.663+r()*.141,z=-1.207+.156*cos(i*2.39);rod([-.38,1.38,-1.21],[x,y,z],.012,'#4e964f');flower(x,y,z,.067,i%2?white:sun)}
key='board'
for(let i=0;i<2;i++){
 let y=1.872+i*.852
 box(-2.273,y-.415,-3.828,1.853,.074,.263,pale)
 for(let j=0;j<2;j++)photo(-2.736+j*.821,y,-3.818,.617,.545,['palms.webp','fenjie.webp','lighthouse.webp','zhazha.webp'][j+2*i],.049,cream,0,r()*.146-.073)
}
planter(-2.79,.76,-2.86,1.068)
key='music'
group(-2.364,.76,-.87,.356,()=>{
 pad(0,.526,0,1.24,.066,.804,oak,.032)
 for(let s of [-1,1])for(let t of [-1,1])rod([s*.526,0,t*.296],[s*.414,.521,t*.253],.041,wood)
})
key='board'
group(2.452,.76,-1.291,-.49,()=>{
 for(let s of [-1,1])rod([s*.435,.01,.182],[s*.286,2.05,-.116],.04,wood)
 rod([0,0,-.43],[0,1.83,0],.04,oak);box(0,1.241,.01,1.596,1.377,.084,oak)
 box(0,1.249,.054,1.466,1.254,.028,'#f7deb7')
 for(let j=0;j<6;j++){
 let x=(j%3-1)*.465,y=1.536-Math.floor(j/3)*.592
 photo(x,y,.102,.365,.484,['evening.webp','together.webp','summer.webp','breeze.webp','pair.webp','amber.webp'][j],.030,white,0,.093*sin(j*2.3+.8))
 ball(x,y+.25,.164,.028,.028,.03,[coral,sun,blue][j%3])
 }
})
key=''
group(2.386,.765,-3.24,-.26,()=>{
 pad(0,.43,0,1.385,.87,.763,oak,.044)
 for(let i=0;i<12;i++)box(-.585+i*.106,.433,.393,.078,.701,.033,i%2?wood:dark)
})
// Mailbox on the veranda
key='rsvp'
group(1.94,.759,1.097,-.16,()=>{
 box(0,.47,0,.112,.973,.112,white);box(0,.061,0,.37,.12,.32,pale)
 pad(0,1.076,0,.756,.559,.532,coral,.121)
 box(0,1.152,.27,.476,.074,.016,dark)
 box(0,1.135,.329,.353,.04,.22,cream,.422,0,.018)
 box(0,.961,.275,.211,.09,.016,white)
 box(.407,1.311,0,.031,.636,.054,wood);box(.421,1.565,.102,.043,.156,.249,sun)
 shadow(0,.02,0,.466,.4)
})
key='notes'
group(-1.989,.76,1.052,.189,()=>{
 for(let i of [-1,1]) for(let j of [-1,1])box(i*.532,.275,j*.185,.064,.55,.075,wood)
 box(0,.585,0,1.236,.079,.632,pale)
 pad(0,.719,0,.66,.181,.437,lagoon,.058)
 cy(0,.892,-.091,.077,.624,'#293c45',1,10,0,0,P/2)
 box(0,1,-.128,.486,.336,.026,white,-.18)
 for(let i=0;i<3;i++)box(0,1.1-.038*i,-.117+i*.007,.302-i*.04,.012,.012,wood,-.18)
 for(let j=0;j<2;j++)for(let i=0;i<7;i++)cy(i*.073-.224,.827,.061+.081*j,.026,.041,cream,1,7)
 cy(-.46,.755,0,.079,.268,white)
 for(let j=0;j<3;j++)rod([-.456,.79,0],[-.5+.082*j,1.082,.048*j],.016,j%2?coral:sun)
})

// Flowers, ribbon and chairs on the sand
key='monday'
group(-5.24,.229,.68,.41,()=>{
 for(let j of [-1,1]){
  cy(1.109*j,.752,0,.052,1.5,pale)
  cy(1.109*j,.07,0,.196,.14,cream)
  shrub(j*1.139,.01,.02,.8,true)
 }
 ring(0,1.5,0,1.11,.054,pale,0,0,P)
 for(let i=0;i<46;i++){
  let t=.037+i/46*3.196,x=(1.09+r()*.11)*cos(t),y=1.5+(1.121+.138*r())*sin(t)
  ball(x,y,0,.211,.074,.112,pick(palmGreen),t+P/2+.622*(r()-.5),0,0,6)
  if(i%2===0)flower(x,y,.128,.079+r()*.065,pick([white,white,butter,rose]))
 }
 for(let i=0;i<2;i++)for(let s of [-1,1])for(let j=0;j<2;j++){
  group(s*(.648+j*.621),0,1.02+.836*i,s*-.119,()=>{
   shadow(0,.016,0,.451,.45,.4)
   for(let k of [-1,1]){rod([k*.191,0,.205],[k*.191,.409,-.167],.027,white);rod([k*.19,0,-.177],[k*.19,.743,.23],.029,white)}
   box(0,.367,0,.482,.046,.415,cream);box(0,.689,.197,.483,.169,.042,white,.122)
   box(0,.695,.223,.481,.07,.018,pool,.126)
  })
 }
 for(let i=0;i<30;i++)ball((r()-.5)*.882,.011,.24+r()*2.27,.047,.009,.036,i%3?rose:cream,0,0,0,5)
})
key='sunday'
group(5.126,.23,.873,-.25,()=>{
 shadow(0,.017,0,1.83,1.46,.354);cy(0,1.132,0,.044,2.264,oak)
 for(let j=0;j<16;j++){
 let a=j*P/8,b=a+P/8,m=(a+b)/2
 const v=(t,h,d)=>[d*sin(t),h,d*cos(t)]
 let col=j%2?'#60b5cd':white
 patch([[0,2.55,0],v(a,2.391,.719),v(m,2.426,.74),v(b,2.391,.719),v(a,2,1.406),v(m,2.037,1.464),v(b,2,1.406),v(a,1.93,1.406),v(m,1.816,1.464),v(b,1.93,1.406)],[0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,8,4,8,5,5,8,9,5,9,6],col)
 rod([0,1.79,0],v(a,2.115,1.068),.014,pale)
 }
 ball(0,2.583,0,.072,.083,.072,sun)
 for(let s of [-1,1])group(s*.793,0,.823,s*-.05,()=>{
 shadow(0,.018,0,.63,1.13)
 for(let j of [-1,1]){
 let x=j*.373;rod([x,.042,-.66],[x,.375,.41],.039,oak);rod([x,0,.744],[x,.934,-.913],.037,oak)
 rod([x,.269,-.351],[x,.205,.941],.034,pale)}
 for(let i=0;i<7;i++){
 let x=(i-3)*.094,c=i%2?cream:'#75b9c5'
 box(x,.332,.354,.096,.041,1.082,c,.138);box(x,.631,-.523,.096,.04,.948,c,.599)
 }
 pad(0,.844,-.709,.544,.125,.235,cream,.05,.599)
 })
 cy(0,.35,.916,.356,.085,white);cy(0,.2,.916,.046,.316,oak)
 for(let j=0;j<2;j++){let x=.152*(j?1:-1);cy(x,.491,.916,.063,.205,j?coral:sun,1.21);rod([x,.542,.916],[x+.039,.721,.916],.011,white)}
})
// Board rack
key='roam'
for(let i=0;i<3;i++)group(3.155+.462*i,.23,2.87-.245*i,.196,()=>{
 let col=[sun,coral,lagoon][i],ht=[1.178,.948,1.009][i]
 ball(0,ht*.912,0,.326,ht,.101,col,0,0,0,16)
 ball(0,ht*.91,.055,.057,ht*.88,.06,cream)
 box(0,ht*.591,.102,.467,.077,.026,cream)
 box(0,ht*.591+.108,.102,.474,.029,.028,cream)
 shadow(0,.017,0,.57,.44)
},-.184,-.174)
shrub(3.779,.23,3.089,.617,true);shrub(4.368,.23,2.825,.593)
key=''
garland([3.38,3.337,.351],[6.464,3.462,-1.634],.823,9,true)
garland([-3.38,3.337,.351],[-6.421,2.934,-1.033],.576,10,true)
for(let i=0;i<3;i++)box(.041*sin(i),.247,2.774+i*.396,1.53,.05,.302,pick(planks),0,r()*.137-.072)
// Rope pier
for(let i=0;i<22;i++)box(0,.306,3.938+i*.248,1.809,.146,.235,pick(planks))
for(let s of [-1,1]){
 box(s*.708,.179,6.534,.148,.146,5.544,wood)
 for(let j=0;j<4;j++){
 let z=4.112+j*1.69
 cy(s*.957,.322,z,.116,1.26,wood);cy(s*.957,.961,z,.118,.028,pale)
 for(let t=0;t<3;t++)cy(s*.957,.807+.039*t,z,.133,.033,'#fbeac7')
 if(j>0)for(let i=0;i<12;i++){
 let point=u=>[s*.971,.806-.243*sin(P*u),z-1.69*u]
 rod(point(i/12),point((i+1)/12),.025,'#efd6a1')
 }
 if(j===3){moving='bulb';cy(s*.957,1.116,z,.086,.233,butter);moving='';cy(s*.957,1.246,z,.139,.079,navy,.58)}
 }
}
ring(.992,.599,7.318,.305,.089,coral,0,1.128)
for(let i=0;i<4;i++)ring(.992,.599,7.318,.306,.094,cream,0,1.128,.388,i*P*.5+.049)
// A letter by the tide
for(let [x,z,s] of [[1.88,4.43,.192],[2.28,4.67,.123],[-3.225,3.871,.136],[5.17,3.541,.114]]){
 for(let j=0;j<5;j++)ball(x+s*.531*sin(j*1.256),.242,z+s*.531*cos(j*1.256),s*.286,.035,s*.716,'#f58b65',0,j*1.256,0,7)
 for(let j=0;j<3;j++)ball(x+.486+r()*.2,.24,z+.333*r(),.052,.036,.041,white)
}
key='letter'
group(-1.901,.23,4.532,.284,()=>{
 shadow(0,.011,0,.566,.42)
 ball(0,.151,0,.545,.096,.344,'#e5b272')
 group(0,.535,0,0,()=>{
 cy(0,0,0,.177,.607,'#0a918f',1,20)
 cy(0,.372,0,.182,.164,'#36b8ae',.417)
 cy(0,.526,0,.077,.179,'#2d9c97')
 cy(0,.616,0,.107,.064,lagoon);cy(0,.703,0,.061,.149,wood,1.36)
 cy(0,-.026,0,.181,.293,cream)
 cy(0,.487,0,.091,.049,sun)
 rod([-.09,-.196,.167],[-.09,.244,.167],.013,'#c3fff9')
 },0,-.36)
 for(let i=0;i<5;i++)ball(-.646+.077*sin(1.256*i),.025,.194+.077*cos(1.256*i),.044,.029,.122,coral,0,1.256*i)
})
key=''
function sailboat(x,z,s,a){
 group(x,0,z,a,()=>{
  let pts=[],idx=[]
  for(let j=0;j<=16;j++){
   let t=j/16,w=.618*(.439+.571*sin(P*t))*(1-t**5),h=.469+(t-.39)**2*.467
   for(let k of [-1,1])pts.push([k*w,h,3.69*(t-.5)],[k*w*.632,-.03,3.59*(t-.5)])
   if(j){let k=(j-1)*4;idx.push(k,k+1,k+4,k+4,k+1,k+5,k+2,k+6,k+3,k+6,k+7,k+3)}
  }
  patch(pts,idx,'#197c91');idx=[]
  for(let j=0;j<16;j++){
   let i=j*4;idx.push(i,i+4,i+2,i+2,i+4,i+6)
   for(let k of [0,2])rod(pts[i+k],pts[i+4+k],.054,cream)
  }
  patch(pts,idx,pale)
  box(0,.278,-1.819,.566,.489,.069,blue)
  pad(0,.673,-.494,.926,.364,1.441,white,.096)
  for(let k of [-1,1])box(k*.463,.704,-.486,.027,.15,1.147,navy)
  cy(0,2.288,.146,.036,3.748,wood)
  patch([[0,3.903,.168],[0,.699,1.718],[.226,1.193,.816],[0,.847,.189]],[0,1,2,2,3,0,1,3,2],cream)
  patch([[0,3.873,.085],[0,1.261,.085],[.256,1.872,-.665],[0,1.173,-1.587]],[0,2,1,0,3,2,2,3,1],white)
  rod([0,1.166,.146],[0,1.154,-1.633],.032,wood)
  rod([0,4.028,.139],[0,.666,1.8],.012,wood)
  patch([[0,4.1,.146],[0,3.843,.146],[.082,3.955,-.562]],[0,1,2],coral)
 })
}
moving='sail';sailboat(7.47,5.08,1,-.88)
moving='far';sailboat(-10.643,-3.643,1,.407)
moving=''
for(let j=0;j<22;j++){
 let a=j*2.399,h=1.58+r()*4.31,dist=83+r()*19
 ball(dist*cos(a),-.789,dist*sin(a),5+r()*7,h,6+r()*6,'#9a8eae',0,j*.318,0,10)
}
for(let j=0;j<9;j++){
 let x=j<4?-7.2+j*.76:6+j*.38,z=j<4?4-j*.38:-1-j*.626,y=j<4?3.26-.28*j:4.314+.11*j
 group(x,y,z,j*.721,()=>{
 for(let s of [-1,1])patch([[0,0,.108],[0,.035,-.054],[.206*s,.123,0],[.252*s,.088,.068],[s*.404,.009,.119]],[0,1,2,2,3,0,2,4,3],white)
 })
}
// The striped lighthouse beyond the jetty. Only the outer walls of adjoining tiers are needed.
const beacon=[15.73,3.81,41.6]
group(beacon[0],0,beacon[2],.28,()=>{
 const iron='#24415a',tile='#cf503e',stone=['#515673','#74738a','#686274','#917779']
 box(4.65,.07,0,11.95,.57,1.26,stone[0])
 box(4.27,.35,.02,10.81,.105,1.21,stone[2])
 const rock=new T.OctahedronGeometry(1)
 for(let i=0;i<39;i++){
   const x=-2.9+.334*i,y=.032+r()*.098,edge=Math.min(1,(x+3.14)*.59,(10.4-x)*.51)
   shape(rock,pick(stone),x,y,-.78-r()*.4,.47+r()*.6,(.26+r()*.52)*edge,.61+r()*.53,turn(r()*.49,r()*1.5,r()-.5))
 }
 cy(0,.384,0,1.31,.508,stone[1],.85,10)
 cy(0,.692,0,.826,.172,cream,.91,12)
 const course=(lo,hi,bot,top,c,k=12)=>shape(new T.CylinderGeometry(top,bot,hi-lo,k,1,true),c,0,(lo+hi)*.5,0)
 course(.756,1.11,.614,.578,cream)
 course(1.11,1.386,.578,.543,tile)
 course(1.386,1.81,.543,.505,white)
 course(1.81,2.074,.505,.482,tile)
 course(2.074,2.494,.482,.462,white)
 course(2.494,2.731,.462,.461,tile)
 course(2.731,3.037,.461,.537,cream)
 course(3.037,3.246,.537,.828,cream)
 cy(0,3.286,0,.831,.086,iron,1,12)
 course(3.32,3.627,.462,.425,'#43576e')
 moving='bulb';course(3.621,4.038,.411,.411,butter,8);moving=''
 for(let j=0;j<8;j++){
   let a=j*P/4
   box(.776*sin(a),3.452,.776*cos(a),.035,.274,.035,iron)
   box(.414*sin(a),3.842,.414*cos(a),.051,.429,.051,iron)
 }
 course(3.559,3.599,.783,.783,iron)
 cy(0,4.061,0,.56,.092,iron,1,10)
 course(4.1,4.497,.527,.057,'#34586a',10)
 cy(0,4.537,0,.066,.162,iron,.275,6)
})
return {meshes:Object.values(bins),ao,beacon}

}

