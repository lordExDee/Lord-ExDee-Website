(()=>{ 
if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js").then(THREE=>{
const canvas=document.createElement("canvas");canvas.id="lx-immersive-world";canvas.setAttribute("aria-hidden","true");document.body.prepend(canvas);
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2("#090510",.035);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);camera.position.set(0,0,13);
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:innerWidth>720,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight("#e7d4ff","#12091e",2.0));
const key=new THREE.DirectionalLight("#fff1ff",2.7);key.position.set(-4,7,8);scene.add(key);
const rim=new THREE.PointLight("#a53dff",85,30);rim.position.set(4,1,5);scene.add(rim);
const fill=new THREE.PointLight("#6730a6",65,28);fill.position.set(-6,-3,1);scene.add(fill);
const mat=(color,metalness=.7,roughness=.24)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const obs=mat("#130d1b",.48,.24),purple=mat("#7930a9",.78,.2),violet=mat("#c17cff",.72,.19),silver=mat("#c6c2d0",.9,.18),rubber=mat("#08070b",.05,.72),gold=mat("#c99a51",.82,.22),wood=mat("#69432f",.35,.32);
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
const layout=[["headphones",-4.1,1.1,-1,.95],["vinyl",3.9,1.35,-2,.95],["keyboard",0,-2.25,-2,.78],["mic",-4.2,-2.0,-3,.82],["drums",4.25,-2.0,-3,.8],["guitar",0,2.7,-5,.9]];
layout.forEach(v=>rigs.push(instrument(...v)));
const particles=new THREE.Group();scene.add(particles);for(let i=0;i<140;i++){const p=mesh(particles,new THREE.SphereGeometry(.012+Math.random()*.018,8,8),i%4?violet:silver,[(Math.random()-.5)*18,(Math.random()-.5)*11,-Math.random()*8]);p.userData={phase:Math.random()*6.28,speed:.25+Math.random()*.55};}
const grid=new THREE.GridHelper(40,40,"#7034a0","#321747");grid.position.y=-4.1;grid.material.transparent=true;grid.material.opacity=.19;scene.add(grid);
let scroll=0,targetScroll=0;addEventListener("scroll",()=>{targetScroll=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)},{passive:true});
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65))});
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);if(document.hidden)return;const t=clock.getElapsedTime();scroll+=(targetScroll-scroll)*.035;camera.position.y=-scroll*2.2;camera.position.x=Math.sin(t*.09)*.22;camera.lookAt(0,camera.position.y,0);
 rigs.forEach((r,i)=>{const wave=Math.sin(t*.7+r.seed)*.5+.5;const orbit=t*(.12+i*.012)+r.seed;r.root.position.x=r.origin.x+Math.sin(orbit)*.22;r.root.position.y=r.origin.y+Math.sin(t*.48+r.seed)*.24;r.root.rotation.y=t*.16*(i%2?-1:1)+Math.sin(t*.22+i)*.12;r.root.rotation.x=Math.sin(t*.31+i)*.12;r.root.rotation.z=Math.cos(t*.25+i)*.07;
 r.pieces.forEach((p,j)=>{const pulse=Math.max(0,Math.sin(t*.42+r.seed+j*.31))*.12;p.o.position.x=p.base.x+p.axis.x*pulse*2;p.o.position.y=p.base.y+p.axis.y*pulse*2+Math.sin(t*.9+p.phase)*.018;p.o.position.z=p.base.z+p.axis.z*pulse*2;p.o.rotation.x=p.rot.x+Math.sin(t*.6+p.phase)*.025;p.o.rotation.y=p.rot.y+Math.cos(t*.55+p.phase)*.035;});});
 particles.children.forEach(p=>{p.position.y+=Math.sin(t*p.userData.speed+p.userData.phase)*.0008;p.position.x+=Math.cos(t*.2+p.userData.phase)*.0005});
 grid.position.z=(t*.12)%1;renderer.render(scene,camera)}
frame();
}).catch(e=>console.warn("3D background failed to load",e));
})();