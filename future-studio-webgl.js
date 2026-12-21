(()=>{ 
const stages=[...document.querySelectorAll(".lx-experience-stage")];if(!stages.length)return;
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const types=["headphones","vinyl","keyboard","mic","drums","guitar"];
const pick=i=>types[i%types.length];
import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js").then(THREE=>{
const rigs=[];
const mat=(color,metalness=.55,roughness=.28)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
const purple=mat("#8c36c8",.72,.24),bright=mat("#d7a5ff",.7,.2),black=mat("#100b18",.35,.3),silver=mat("#b7a9c5",.85,.2),wood=mat("#75452f",.35,.34);
function add(g,geo,m,pos,rot=[0,0,0],scale=[1,1,1]){const o=new THREE.Mesh(geo,m);o.position.set(...pos);o.rotation.set(...rot);o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;g.add(o);return o}
function build(type,scene){
 const root=new THREE.Group();scene.add(root);const pieces=[];
 const put=(geo,m,p,r,s)=>{const o=add(root,geo,m,p,r,s);pieces.push({o,base:o.position.clone(),rot:o.rotation.clone(),scatter:new THREE.Vector3((Math.random()-.5)*2.5,(Math.random()-.5)*2.3,(Math.random()-.5)*2.8)});return o};
 const box=(m,p,s,r)=>put(new THREE.BoxGeometry(...s),m,p,r);
 const cyl=(m,p,rad,h,r=[0,0,0],seg=32)=>put(new THREE.CylinderGeometry(rad,rad,h,seg),m,p,r);
 const tor=(m,p,rad,t,r=[0,0,0])=>put(new THREE.TorusGeometry(rad,t,12,48),m,p,r);
 if(type==="headphones"){tor(purple,[0,.45,0],.95,.105,[0,0,Math.PI]);box(black,[-.91,-.12,0],[.34,.66,.42]);box(black,[.91,-.12,0],[.34,.66,.42]);for(const x of [-.91,.91]){cyl(bright,[x,-.12,.23],.22,.07,[Math.PI/2,0,0]);cyl(purple,[x,-.12,.29],.12,.08,[Math.PI/2,0,0])}}
 else if(type==="vinyl"){cyl(black,[0,0,0],1.12,.18);cyl(black,[0,.13,0],.94,.035);tor(bright,[0,.16,0],.91,.012);cyl(purple,[0,.18,0],.28,.04);cyl(bright,[0,.21,0],.055,.03);box(silver,[.82,.38,.04],[.08,.65,.08],[0,0,-.55]);cyl(bright,[.54,.12,.04],.12,.08,[Math.PI/2,0,0])}
 else if(type==="keyboard"){box(black,[0,0,0],[2.5,.28,.8]);box(purple,[0,.18,-.25],[2.4,.12,.28]);for(let i=0;i<14;i++){box(bright,[-1.08+i*.165,-.2,.13],[.145,.12,.48]);if(i%7!==2&&i%7!==6)box(black,[-1.0+i*.165,-.1,-.03],[.075,.13,.29])}for(let i=0;i<4;i++)cyl(bright,[.75+i*.17,.3,-.25],.055,.1)}
 else if(type==="mic"){cyl(black,[0,-.2,0],.1,.95);cyl(silver,[0,.35,0],.19,.58);tor(bright,[0,.65,0],.18,.025);for(let i=0;i<5;i++)box(bright,[-.12+i*.06,.35,.17],[.012,.42,.012]);cyl(purple,[0,-.7,0],.38,.08);box(black,[0,-.58,0],[.08,.25,.08])}
 else if(type==="drums"){for(const [x,z,r] of [[-.55,0,.42],[.4,0,.48],[0,.5,.3]]){cyl(purple,[x,0,z],r,.48,[Math.PI/2,0,0]);tor(bright,[x,.25,z],r,.025);cyl(black,[x,.27,z],r*.92,.035,[0,0,0])}cyl(silver,[-.9,.75,0],.58,.035,[0,0,0]);cyl(silver,[.85,.95,.1],.46,.035);box(black,[0,-.55,0],[1.9,.08,.08])}
 else {const body=put(new THREE.SphereGeometry(.65,32,24),purple,[0,-.35,0],[0,0,.3],[.75,1.15,.22]);box(wood,[0,.65,0],[.18,1.8,.14],[0,0,-.13]);for(let i=0;i<6;i++)box(silver,[-.12+i*.045,.65,.09],[.012,1.45,.025]);cyl(black,[0,-.3,.16],.22,.025,[Math.PI/2,0,0]);}
 root.rotation.set(-.2,-.4,.04);return {root,pieces};
}
stages.forEach((stage,i)=>{
 const viewport=stage.querySelector(".lx-stage-viewport");if(!viewport)return;
 const canvas=document.createElement("canvas");canvas.className="lx-webgl-canvas";canvas.setAttribute("aria-hidden","true");viewport.append(canvas);
 const scene=new THREE.Scene();scene.background=null;
 const camera=new THREE.PerspectiveCamera(34,1,.1,100);camera.position.set(0,.15,6.6);
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:innerWidth>720,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene.add(new THREE.AmbientLight("#c9a7ff",1.25));const key=new THREE.DirectionalLight("#fff1ff",2.4);key.position.set(3,4,5);scene.add(key);const rim=new THREE.PointLight("#a43dff",24,12);rim.position.set(-3,1,2);scene.add(rim);
 const built=build(pick(i),scene);stage.classList.add("lx-webgl-ready");
 const resize=()=>{const w=viewport.clientWidth||300,h=viewport.clientHeight||260;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};new ResizeObserver(resize).observe(viewport);resize();
 rigs.push({stage,scene,camera,renderer,...built,viewport});
});
let active=false;const obs=new IntersectionObserver(es=>{active=es.some(e=>e.isIntersecting)},{rootMargin:"150px"});stages.forEach(s=>obs.observe(s));
const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);if(!active)return;const t=clock.getElapsedTime();for(const r of rigs){const rect=r.stage.getBoundingClientRect(),vh=innerHeight;const d=Math.max(0,Math.min(1,Math.abs(rect.top+rect.height*.5-vh*.5)/(vh*.85)));const scatter=reduced?0:d; r.pieces.forEach((p,j)=>{const target=p.base.clone().addScaledVector(p.scatter,scatter);p.o.position.lerp(target,.13);p.o.rotation.x=p.rot.x+scatter*(j%2?1:-1)*.65;p.o.rotation.y=p.rot.y+scatter*.75});r.root.rotation.y=-.42+Math.sin(t*.25+r.stage.offsetTop*.0002)*.12+(rect.top/vh)*.12;r.root.rotation.x=-.18+(rect.top/vh)*.06;r.renderer.render(r.scene,r.camera)}}
frame();
}).catch(err=>{console.warn("Lord ExDee 3D renderer unavailable; CSS assembly remains active.",err)});
})();