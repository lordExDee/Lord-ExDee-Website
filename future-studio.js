(()=>{
const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const page=(location.pathname.split("/").pop()||"index.html").toLowerCase();
const sequences={
"index.html":["headphones","vinyl","keyboard","mic"],
"beats.html":["guitar","vinyl","keyboard"],
"drumkits.html":["drums","vinyl","headphones"],
"presets.html":["keyboard","headphones","mic"],
"tutorials.html":["keyboard","guitar","mic"],
"mixing.html":["mic","keyboard","headphones"],
"marketplace.html":["guitar","drums","keyboard","vinyl","mic","headphones"],
"producers.html":["headphones","keyboard","mic"],
"studio-preview.html":["keyboard","headphones","vinyl","mic"],
"creator-dashboard.html":["keyboard","drums","mic"],
"login.html":["headphones"],"signup.html":["headphones"]
};
const names={guitar:"ELECTRIC GUITAR",drums:"ACOUSTIC DRUM KIT",keyboard:"SYNTHESIZER",mic:"STUDIO MICROPHONE",vinyl:"TURNTABLE & VINYL",headphones:"REFERENCE HEADPHONES"};
const lines={guitar:"Strings, frets and body components pull apart into a suspended instrument assembly, then lock back into shape.",drums:"The shells, drum heads, cymbal and stands separate in space before rebuilding into a complete kit.",keyboard:"Keys, controls and chassis move through separate depth layers, then align into a playable instrument.",mic:"The capsule, grille, body and stand separate into precision layers and reconnect as one studio microphone.",vinyl:"The platter, record, centre label and tonearm orbit independently before settling into the deck.",headphones:"The headband, earcups and cushions separate in three dimensions, then reconnect into studio headphones."};
function part(cls,style=""){return '<i class="lx-part '+cls+'" style="'+style+'"></i>'}
function model(type){
if(type==="guitar")return '<div class="lx-model lx-guitar">'+part("g-body")+part("g-neck")+part("g-fret")+part("g-hole")+part("g-strings")+'</div>';
if(type==="drums")return '<div class="lx-model lx-drums">'+part("d-shell")+part("d-head")+part("d-snare")+part("d-cymbal")+part("d-stand")+part("d-foot")+'</div>';
if(type==="keyboard"){let keys="";for(let i=0;i<13;i++)keys+=part("k-white","left:"+(35+i*22)+"px;--dx:"+((i%2?1:-1)*35)+"px;--dz:"+(i%3*15)+"px");for(let i=0;i<12;i++)if(i%7!==2&&i%7!==6)keys+=part("k-black","left:"+(50+i*22)+"px;--dx:"+((i%2?-1:1)*45)+"px;--dz:85px");return '<div class="lx-model lx-keys">'+part("k-base")+part("k-panel")+part("k-knob","left:205px")+part("k-knob","left:230px;--dx:-50px;--dy:-40px")+keys+'</div>'}
if(type==="mic")return '<div class="lx-model lx-mic">'+part("m-capsule")+part("m-grille")+part("m-body")+part("m-arm")+part("m-base")+'</div>';
if(type==="vinyl")return '<div class="lx-model lx-vinyl-model">'+part("v-deck")+part("v-disc")+part("v-label")+part("v-arm")+part("v-head")+'</div>';
return '<div class="lx-model lx-head-model">'+part("h-band")+part("h-cup h-left")+part("h-cup h-right")+part("h-cushion h-left")+part("h-cushion h-right")+'</div>';
}
const sections=[...document.querySelectorAll("main section,body.homePage main section,.mp-hero")].filter(s=>!s.classList.contains("lx-experience-stage"));
const sequence=sequences[page]||["headphones","keyboard","mic"];
let count=0;
sections.forEach((section)=>{
if(section.querySelector(".lx-experience-stage"))return;
const type=sequence[count%sequence.length];count++;
const stage=document.createElement("section");stage.className="lx-experience-stage";stage.setAttribute("aria-label",names[type]+" 3D assembly experience");
stage.innerHTML='<div class="lx-stage-copy"><div class="lx-stage-kicker">LORD EXDEE / OBJECT STUDY '+String(count).padStart(2,"0")+'</div><h3>'+names[type]+'</h3><p>'+lines[type]+'</p><span class="lx-stage-index">SCROLL TO DISASSEMBLE · RETURN TO REBUILD</span></div><div class="lx-stage-viewport" aria-hidden="true">'+model(type)+'</div>';
section.appendChild(stage);
});
const stages=[...document.querySelectorAll(".lx-experience-stage")];
let ticking=false;
function update(){
const vh=window.innerHeight||800;
stages.forEach(stage=>{
const r=stage.getBoundingClientRect();
const center=r.top+r.height*.5;
const distance=Math.abs(center-vh*.5);
const scatter=reduced?0:Math.max(0,Math.min(1,(distance-vh*.08)/(vh*.78)));
stage.style.setProperty("--scatter",scatter.toFixed(3));
const modelEl=stage.querySelector(".lx-model");
if(modelEl&&!reduced){const tilt=((center-vh*.5)/vh)*8;modelEl.style.transform=(window.matchMedia&&window.matchMedia("(max-width:720px)").matches?"scale(.83) ":"")+"rotateX("+( -8+tilt).toFixed(2)+"deg) rotateY("+(-17-tilt*.7).toFixed(2)+"deg)"} 
});
ticking=false;
}
function requestUpdate(){if(!ticking){ticking=true;requestAnimationFrame(update)}}
window.addEventListener("scroll",requestUpdate,{passive:true});window.addEventListener("resize",requestUpdate,{passive:true});update();
if(!reduced&&"IntersectionObserver"in window){const obs=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add("lx-stage-active");else e.target.classList.remove("lx-stage-active")}),{threshold:.18});stages.forEach(s=>obs.observe(s))}
const control=document.createElement("button");control.className="lx-sound-control";control.type="button";control.setAttribute("aria-pressed","false");control.setAttribute("aria-label","Turn ambient studio sound on");control.innerHTML='<span class="lx-sound-dot"></span><span class="lx-sound-label">AMBIENT SOUND OFF</span><span class="lx-meter"><i></i><i></i><i></i><i></i></span>';document.body.append(control);
let ctx=null,master=null,active=false;
async function start(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error("Audio unavailable");ctx=new AC();await ctx.resume();master=ctx.createGain();master.gain.value=.0001;master.connect(ctx.destination);const filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=480;filter.connect(master);[55,82.41,110,164.81].forEach((hz,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i%2?"sine":"triangle";o.frequency.value=hz;o.detune.value=(i-1.5)*4;g.gain.value=[.18,.08,.035,.018][i];o.connect(g);g.connect(filter);o.start()});master.gain.setTargetAtTime(.12,ctx.currentTime,1.2);active=true}
control.addEventListener("click",async()=>{if(active){active=false;master.gain.setTargetAtTime(.0001,ctx.currentTime,.25);control.setAttribute("aria-pressed","false");control.querySelector(".lx-sound-label").textContent="AMBIENT SOUND OFF";setTimeout(()=>{if(!active&&ctx){ctx.close().catch(()=>{});ctx=null}},800)}else{try{await start();control.setAttribute("aria-pressed","true");control.querySelector(".lx-sound-label").textContent="AMBIENT SOUND ON"}catch(e){control.querySelector(".lx-sound-label").textContent="AUDIO BLOCKED"}}});
document.addEventListener("visibilitychange",()=>{if(ctx&&document.hidden)ctx.suspend();else if(ctx&&!document.hidden&&active)ctx.resume()});
})();