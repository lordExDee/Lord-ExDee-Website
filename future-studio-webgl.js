(()=>{ 
if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
Promise.all([import("https://esm.sh/three@0.170.0"),import("https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js")]).then(([THREE,GLTF])=>{const gltfLoader=new GLTF.GLTFLoader();const gltfMixers=[];
const canvas=document.createElement("canvas");canvas.id="lx-immersive-world";canvas.setAttribute("aria-hidden","true");document.body.prepend(canvas);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2("#090510",.035);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);camera.position.set(0,0,13);
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:innerWidth>720,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.45));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
scene.add(new THREE.HemisphereLight("#e7d4ff","#12091e",2.0));
const key=new THREE.DirectionalLight("#fff1ff",2.7);key.position.set(-4,7,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
const rim=new THREE.PointLight("#a53dff",85,30);rim.position.set(4,1,5);scene.add(rim);
const fill=new THREE.PointLight("#6730a6",65,28);fill.position.set(-6,-3,1);scene.add(fill);
const mat=(color,metalness=.7,roughness=.24)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const obs=mat("#130d1b",.48,.24),purple=mat("#7930a9",.78,.2),violet=mat("#c17cff",.72,.19),silver=mat("#c6c2d0",.9,.18),rubber=mat("#08070b",.05,.72),gold=mat("#c99a51",.82,.22),wood=mat("#69432f",.35,.32);

/* Immersive studio architecture: all room elements sit behind the translucent page UI. */
const room=new THREE.Group();scene.add(room);
const wallMat=new THREE.MeshStandardMaterial({color:"#100b18",metalness:.28,roughness:.72});
const panelMat=new THREE.MeshStandardMaterial({color:"#21112f",metalness:.18,roughness:.88});
const floorMat=new THREE.MeshStandardMaterial({color:"#09070e",metalness:.58,roughness:.3});
const floor=mesh(room,new THREE.PlaneGeometry(34,28),floorMat,[0,-4.25,-3.5],[-Math.PI/2,0,0]);floor.receiveShadow=true;
mesh(room,new THREE.PlaneGeometry(34,16),wallMat,[0,3.8,-8.5]);
mesh(room,new THREE.PlaneGeometry(16,16),wallMat,[-8.5,-.1,-.5],[0,Math.PI/2,0]);
mesh(room,new THREE.PlaneGeometry(16,16),wallMat,[8.5,-.1,-.5],[0,-Math.PI/2,0]);
/* Repeating acoustic diffuser blocks and bass-trap columns. */
for(let row=0;row<3;row++)for(let col=0;col<11;col++){
 const x=-6.6+col*1.32,y=1.55-row*1.25;
 const depth=.12+((row+col)%3)*.07;
 mesh(room,new THREE.BoxGeometry(.92,.86,depth),panelMat,[x,y,-8.28]);
 mesh(room,new THREE.BoxGeometry(.72,.055,depth+.025),purple,[x,y-.35,-8.18]);
}
for(const x of [-7.8,7.8]){
 mesh(room,new THREE.BoxGeometry(.48,6.6,.65),obs,[x,-.15,-7.95]);
 for(let k=0;k<8;k++)mesh(room,new THREE.BoxGeometry(.5,.055,.68),purple,[x,-2.8+k*.78,-7.55]);
}
/* Producer desk, illuminated front edge and dual nearfield monitors. */
mesh(room,new THREE.BoxGeometry(8.6,.22,1.65),obs,[0,-2.72,-2.5]);
mesh(room,new THREE.BoxGeometry(8.2,.055,1.48),silver,[0,-2.58,-2.5]);
mesh(room,new THREE.BoxGeometry(8.3,.07,.07),violet,[0,-2.86,-1.69]);
for(const x of [-3.35,3.35]){
 mesh(room,new THREE.BoxGeometry(.16,1.45,.18),silver,[x,-3.48,-2.5]);
 const speaker=new THREE.Group();room.add(speaker);speaker.position.set(x,-1.82,-3.05);
 mesh(speaker,new THREE.BoxGeometry(.92,1.48,.78),obs,[0,0,0]);
 mesh(speaker,new THREE.CylinderGeometry(.29,.29,.12,48),rubber,[0,.22,.42],[Math.PI/2,0,0]);
 mesh(speaker,new THREE.TorusGeometry(.3,.035,12,48),purple,[0,.22,.49],[Math.PI/2,0,0]);
 mesh(speaker,new THREE.CylinderGeometry(.105,.105,.1,32),silver,[0,-.39,.42],[Math.PI/2,0,0]);
 mesh(speaker,new THREE.TorusGeometry(.12,.018,10,32),violet,[0,-.39,.48],[Math.PI/2,0,0]);
}
/* Wide control surface and rack hardware along the rear wall. */
mesh(room,new THREE.BoxGeometry(4.2,.16,.9),obs,[0,-1.9,-5.7]);
for(let i=0;i<16;i++){
 const x=-1.85+i*.245;
 mesh(room,new THREE.CylinderGeometry(.055,.055,.07,20),i%4===0?violet:silver,[x,-1.78,-5.2]);
}
for(const x of [-5.7,5.7]){
 mesh(room,new THREE.BoxGeometry(1.05,2.4,.62),obs,[x,-2.3,-6.8]);
 for(let k=0;k<5;k++){
  mesh(room,new THREE.BoxGeometry(.82,.025,.035),silver,[x,-1.55-k*.34,-6.45]);
  for(let n=0;n<3;n++)mesh(room,new THREE.CylinderGeometry(.035,.035,.045,16),n===1?violet:purple,[x-.25+n*.25,-1.7-k*.34,-6.4]);
 }
}
/* Ceiling rails and practical purple studio strip lights. */
for(const x of [-6.5,0,6.5]){
 mesh(room,new THREE.BoxGeometry(.055,.055,13),silver,[x,5.5,-2]);
 const lamp=new THREE.PointLight("#a84cff",x===0?42:25,15);lamp.position.set(x,4.9,-2);scene.add(lamp);
 mesh(room,new THREE.BoxGeometry(2.2,.055,.22),violet,[x,5.12,-2]);
}

const rigs=[];
function mesh(g,geo,m,p,r=[0,0,0],s=[1,1,1]){const o=new THREE.Mesh(geo,m);o.position.set(...p);o.rotation.set(...r);o.scale.set(...s);o.castShadow=true;g.add(o);return o}
function instrument(type,x,y,z,scale){
 const root=new THREE.Group();scene.add(root);root.position.set(x,y,z);root.scale.setScalar(scale);const pieces=[];
 const put=(geo,m,p,r,s)=>{const o=mesh(root,geo,m,p,r,s);pieces.push({o,base:o.position.clone(),rot:o.rotation.clone(),phase:Math.random()*6.28,axis:new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize()});return o};
 const box=(m,p,s,r)=>put(new THREE.BoxGeometry(...s),m,p,r);
 const cyl=(m,p,rad,h,r=[0,0,0],seg=48)=>put(new THREE.CylinderGeometry(rad,rad,h,seg),m,p,r);
 const tor=(m,p,rad,t,r=[0,0,0])=>put(new THREE.TorusGeometry(rad,t,16,64),m,p,r);
 if(type==="headphones"){
 tor(violet,[0,.55,0],.92,.105,[0,0,Math.PI]);box(obs,[-.9,-.08,0],[.34,.72,.48]);box(obs,[.9,-.08,0],[.34,.72,.48]);
 for(const x of [-.9,.9]){cyl(rubber,[x,-.08,.27],.25,.12,[Math.PI/2,0,0]);cyl(silver,[x,-.08,.34],.16,.045,[Math.PI/2,0,0]);tor(purple,[x,-.08,.36],.17,.025,[Math.PI/2,0,0]);}
 box(silver,[0,.54,0],[.11,.1,.12]);
 }else if(type==="vinyl"){
 cyl(obs,[0,0,0],1.05,.18);cyl(rubber,[0,.11,0],.95,.025);for(let i=0;i<8;i++)tor(purple,[0,.13+i*.001,0],.25+i*.085,.006);cyl(violet,[0,.15,0],.23,.035);cyl(silver,[0,.18,0],.045,.025);box(silver,[.82,.31,.05],[.055,.58,.055],[0,0,-.55]);cyl(gold,[.57,.1,.06],.1,.08,[Math.PI/2,0,0]);
 }else if(type==="keyboard"){
 box(obs,[0,0,0],[2.65,.3,.92]);box(purple,[0,.2,-.28],[2.55,.12,.28]);
 for(let i=0;i<15;i++){box(silver,[-1.2+i*.17,-.18,.16],[.155,.13,.52]);if(i%7!==2&&i%7!==6)box(rubber,[-1.12+i*.17,-.07,-.04],[.08,.16,.31]);}
 for(let i=0;i<6;i++){cyl(violet,[.55+i*.19,.31,-.27],.065,.11);tor(silver,[.55+i*.19,.37,-.27],.045,.008);}
 }else if(type==="mic"){
 cyl(obs,[0,-.2,0],.11,.9);cyl(silver,[0,.36,0],.2,.62);tor(violet,[0,.68,0],.18,.025);for(let i=0;i<9;i++)box(rubber,[-.13+i*.032,.37,.18],[.009,.42,.009]);cyl(purple,[0,-.72,0],.4,.09);box(silver,[0,-.59,0],[.07,.23,.07]);tor(silver,[0,.05,0],.15,.025,[Math.PI/2,0,0]);
 }else if(type==="drums"){
 for(const [x,z,r] of [[-.58,0,.43],[.42,0,.48],[0,.52,.3]]){cyl(purple,[x,0,z],r,.48,[Math.PI/2,0,0]);tor(silver,[x,.25,z],r,.025);cyl(obs,[x,.27,z],r*.92,.035);for(let k=0;k<6;k++)box(silver,[x+Math.cos(k*Math.PI/3)*r,.01,z+Math.sin(k*Math.PI/3)*r],[.035,.035,.035]);}
 cyl(gold,[-.95,.78,0],.58,.035);cyl(gold,[.86,.98,.12],.46,.035);box(silver,[0,-.55,0],[1.9,.06,.06]);
 }else{
 put(new THREE.SphereGeometry(.65,48,32),purple,[0,-.35,0],[0,0,.3],[.75,1.15,.25]);box(wood,[0,.65,0],[.18,1.8,.14],[0,0,-.13]);for(let i=0;i<6;i++)box(silver,[-.12+i*.045,.65,.1],[.012,1.45,.025]);cyl(obs,[0,-.3,.19],.22,.025,[Math.PI/2,0,0]);box(gold,[0,-1,.1],[.7,.08,.2]);
 }
 return {root,pieces,type,origin:new THREE.Vector3(x,y,z),seed:Math.random()*10};
}
const pageName=(location.pathname.split("/").pop()||"index.html").toLowerCase();
const roomLayouts={
 "index.html":[["headphones",-4.1,1.35,-1,1.08],["vinyl",3.9,1.35,-2,.88],["keyboard",0,-2.25,-2,.72],["mic",-4.2,-2,-3,.72],["drums",4.25,-2,-3,.68],["guitar",0,2.7,-5,.72]],
 "beats.html":[["vinyl",0,.45,-2,1.2],["headphones",-4.2,1.3,-2,.72],["guitar",4,1,-3,.95],["keyboard",0,-2.5,-4,.6]],
 "drumkits.html":[["drums",0,.15,-2,1.15],["headphones",-4.1,1.2,-3,.7],["vinyl",4,1,-3,.72],["keyboard",0,-2.6,-4,.62]],
 "presets.html":[["keyboard",0,.2,-2,1.12],["headphones",-4.1,1.2,-3,.72],["vinyl",4,1,-3,.7],["mic",0,-2.5,-4,.62]],
 "tutorials.html":[["keyboard",-2,.15,-2,.92],["mic",3.3,.25,-3,.9],["guitar",0,-2.6,-4,.78],["headphones",-4,1.2,-4,.6]],
 "mixing.html":[["mic",0,.3,-2,1.12],["keyboard",-3,-2,-3,.72],["headphones",3.2,-1.8,-3,.72],["vinyl",0,2.5,-5,.65]],
 "marketplace.html":[["headphones",-4.1,1.2,-2,.82],["vinyl",3.9,1.35,-2,.85],["keyboard",0,-2.25,-2,.72],["mic",-4.2,-2,-3,.72],["drums",4.25,-2,-3,.72],["guitar",0,2.7,-5,.78]],
 "producers.html":[["headphones",0,.6,-2,1.05],["mic",-3,-2,-3,.82],["keyboard",3,-2,-3,.78],["guitar",0,2.7,-5,.7]],
 "creator-dashboard.html":[["keyboard",0,.2,-2,1.02],["drums",-3,-2,-3,.8],["mic",3,-2,-3,.8],["headphones",0,2.7,-5,.7]],
 "artist-dashboard.html":[["keyboard",0,.2,-2,.98],["headphones",-3.5,1.1,-3,.8],["mic",3.3,-1.8,-3,.78],["guitar",0,2.7,-5,.68]],
 "seller-dashboard.html":[["vinyl",0,.2,-2,.98],["headphones",-3.5,1.1,-3,.78],["keyboard",3.2,-1.8,-3,.72],["drums",0,2.7,-5,.68]],
 "pricing.html":[["headphones",0,.6,-2,1.02],["vinyl",-3.5,-1.8,-3,.76],["mic",3.5,-1.8,-3,.76]],
 "shop.html":[["vinyl",0,.4,-2,1.05],["guitar",-3.5,-1.8,-3,.78],["headphones",3.5,-1.8,-3,.76]],
 "settings.html":[["headphones",0,.5,-2,.95],["keyboard",-3.4,-1.8,-3,.72],["mic",3.4,-1.8,-3,.72]]
};
const layout=roomLayouts[pageName]||roomLayouts["marketplace.html"];
layout.forEach(v=>rigs.push(instrument(...v)));
/* Detailed CC0 GLB instruments are loaded over the fallback geometry. */
const assetDefs=[
 {type:"headphones",url:"https://tevy.dev/models/over-ear-headphones/v1/lod2.glb",position:[-4.1,1.1,-1],height:1.05,rotation:[0,.25,0]},
 {type:"dj",url:"https://tevy.dev/models/dj-booth/v1/lod2.glb",position:[0,-2.25,-3.1],height:1.9,rotation:[0,0,0],fallback:"keyboard"},
 {type:"mic",url:"https://tevy.dev/models/microphone-set/v1/lod2.glb",position:[-4.2,-2,-3],height:1.75,rotation:[0,.25,0]},
 {type:"drums",url:"https://tevy.dev/models/drum-kit/v1/lod2.glb",position:[4.25,-2,-3],height:1.8,rotation:[0,-.25,0]},
 {type:"guitar",url:"https://tevy.dev/models/acoustic-guitar/v1/lod2.glb",position:[0,2.7,-5],height:2.15,rotation:[0,0,.12]}
];
const fallbackByType=type=>rigs.find(r=>r.type===type);
assetDefs.forEach(def=>{
 const fallback=fallbackByType(def.fallback||def.type);
 gltfLoader.load(def.url,gltf=>{
  const model=gltf.scene;model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3());const center=bounds.getCenter(new THREE.Vector3());
  model.position.sub(center);
  const wrapper=new THREE.Group();wrapper.add(model);wrapper.position.set(...def.position);wrapper.rotation.set(...def.rotation);wrapper.scale.setScalar(def.height/Math.max(size.y,.001));scene.add(wrapper);
  if(fallback)fallback.root.visible=false;
  if(gltf.animations&&gltf.animations.length){const mixer=new THREE.AnimationMixer(model);gltf.animations.forEach(clip=>mixer.clipAction(clip).play());gltfMixers.push(mixer);}
  rigs.push({root:wrapper,pieces:[],origin:new THREE.Vector3(...def.position),seed:Math.random()*10,type:"loaded-"+def.type});
 },undefined,error=>console.warn("CC0 studio model unavailable; keeping procedural fallback:",def.type,error));
});

/* Expanding sound-pressure rings from both nearfield monitors. */
const waveRings=[];
for(const sx of [-3.35,3.35]){
 for(let i=0;i<3;i++){
  const material=new THREE.MeshBasicMaterial({color:i===1?"#c18cff":"#8e45d4",transparent:true,opacity:.0,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.012,8,64),material);
  ring.position.set(sx,-1.58,-2.45);scene.add(ring);
  waveRings.push({mesh:ring,material,phase:i*.9+(sx>0?1.4:0)});
 }
}
const particles=new THREE.Group();scene.add(particles);for(let i=0;i<140;i++){const p=mesh(particles,new THREE.SphereGeometry(.012+Math.random()*.018,8,8),i%4?violet:silver,[(Math.random()-.5)*18,(Math.random()-.5)*11,-Math.random()*8]);p.userData={phase:Math.random()*6.28,speed:.25+Math.random()*.55};}
const grid=new THREE.GridHelper(40,40,"#7034a0","#321747");grid.position.y=-4.1;grid.material.transparent=true;grid.material.opacity=.19;scene.add(grid);
let scroll=0,targetScroll=0;addEventListener("scroll",()=>{targetScroll=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)},{passive:true});
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65))});
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);if(document.hidden)return;const delta=clock.getDelta();const t=clock.elapsedTime;gltfMixers.forEach(m=>m.update(delta));scroll+=(targetScroll-scroll)*.035;camera.position.y=-scroll*2.2;camera.position.x=Math.sin(t*.09)*.22;camera.lookAt(0,camera.position.y,0);
 rigs.forEach((r,i)=>{const wave=Math.sin(t*.7+r.seed)*.5+.5;const orbit=t*(.12+i*.012)+r.seed;r.root.position.x=r.origin.x+Math.sin(orbit)*.22;r.root.position.y=r.origin.y+Math.sin(t*(r.type.includes("headphones")?.46:.48)+r.seed)*(r.type.includes("headphones")?.62:.24);r.root.rotation.y=t*.16*(i%2?-1:1)+Math.sin(t*.22+i)*.12;r.root.rotation.x=Math.sin(t*.31+i)*.12;r.root.rotation.z=Math.cos(t*.25+i)*.07;
 r.pieces.forEach((p,j)=>{const pulse=Math.max(0,Math.sin(t*.42+r.seed+j*.31))*.12;p.o.position.x=p.base.x+p.axis.x*pulse*2;p.o.position.y=p.base.y+p.axis.y*pulse*2+Math.sin(t*.9+p.phase)*.018;p.o.position.z=p.base.z+p.axis.z*pulse*2;p.o.rotation.x=p.rot.x+Math.sin(t*.6+p.phase)*.025;p.o.rotation.y=p.rot.y+Math.cos(t*.55+p.phase)*.035;});});
 particles.children.forEach(p=>{p.position.y+=Math.sin(t*p.userData.speed+p.userData.phase)*.0008;p.position.x+=Math.cos(t*.2+p.userData.phase)*.0005});waveRings.forEach(w=>{const cycle=((t*.42+w.phase)%(Math.PI*2))/(Math.PI*2);const scale=.45+cycle*2.35;w.mesh.scale.setScalar(scale);w.material.opacity=Math.max(0,.22*(1-cycle));w.mesh.rotation.z=Math.sin(t*.3+w.phase)*.05;});
 grid.position.z=(t*.12)%1;renderer.render(scene,camera)}
frame();
}).catch(e=>console.warn("3D background failed to load",e));
})();