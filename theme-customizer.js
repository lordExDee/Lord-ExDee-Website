(()=>{'use strict';
if(!document.querySelector('link[href="marketplace-pages.css"]')){const themeCss=document.createElement('link');themeCss.rel='stylesheet';themeCss.href='marketplace-pages.css';document.head.appendChild(themeCss)}
const KEY='lordexdee_user_theme_v1';
const defaults={preset:'midnight',bg:'#09060f',panel:'#140d1d',panel2:'#1d1229',line:'#39254a',accent:'#a855f7',accent2:'#d8a5ff',text:'#f8f4ff',muted:'#b3a5bf',font:'DM Sans',density:'comfortable',shape:'standard'};
const presets={
midnight:{...defaults,preset:'midnight'},
purple:{...defaults,preset:'purple',bg:'#090512',panel:'#170b28',panel2:'#26113d',line:'#4d2670',accent:'#9b4dff',accent2:'#d8b4ff'},
ocean:{...defaults,preset:'ocean',bg:'#06121b',panel:'#0b202c',panel2:'#123448',line:'#20536a',accent:'#00a6c7',accent2:'#83e9ff'},
emerald:{...defaults,preset:'emerald',bg:'#07140f',panel:'#0d2118',panel2:'#153626',line:'#285b40',accent:'#17a66a',accent2:'#9cf2c5'},
sunset:{...defaults,preset:'sunset',bg:'#1a0b10',panel:'#2b1119',panel2:'#451a25',line:'#713344',accent:'#ef5b70',accent2:'#ffb58a'},
mono:{...defaults,preset:'mono',bg:'#101010',panel:'#1b1b1b',panel2:'#292929',line:'#444444',accent:'#d0d0d0',accent2:'#ffffff',text:'#f5f5f5',muted:'#b7b7b7'},
light:{...defaults,preset:'light',bg:'#f4f1f8',panel:'#ffffff',panel2:'#ece7f3',line:'#d8cfe2',accent:'#7136b5',accent2:'#8c55ca',text:'#21172b',muted:'#655b70'}
};
let config={...defaults};try{config={...config,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const apply=()=>{const r=document.documentElement;const map={bg:'--user-bg',panel:'--user-panel',panel2:'--user-panel2',line:'--user-line',accent:'--user-accent',accent2:'--user-accent2',text:'--user-text',muted:'--user-muted'};const legacy={bg:'--bg',accent:'--purple',text:'--white',line:'--line'};Object.entries(legacy).forEach(([k,v])=>r.style.setProperty(v,config[k]));Object.entries(map).forEach(([k,v])=>r.style.setProperty(v,config[k]));document.body.style.background='radial-gradient(ellipse at 50% -20%, '+config.accent+'33 0%, '+config.bg+' 52%)';document.body.style.color=config.text;document.body.style.fontFamily="'"+config.font+"',sans-serif";document.body.classList.toggle('lx-compact',config.density==='compact');document.body.classList.toggle('lx-rounded',config.shape==='rounded');try{localStorage.setItem(KEY,JSON.stringify(config))}catch(e){}};
const setPreset=name=>{if(presets[name]){config={...presets[name]};apply();render()}};
const panel=document.createElement('aside');panel.id='lxThemePanel';panel.className='lx-theme-panel';panel.hidden=true;
const launcher=document.createElement('button');launcher.id='lxThemeLauncher';launcher.type='button';launcher.textContent='✦ Customize';launcher.setAttribute('aria-expanded','false');
const field=(label,key)=>'<label class="lx-theme-field"><span>'+label+'</span><input type="color" data-color="'+key+'" value="'+config[key]+'"></label>';
function render(){panel.innerHTML='<div class="lx-theme-head"><span>✦ Your website style</span><button class="lx-theme-close" type="button" aria-label="Close">×</button></div><div style="font-size:11px;color:var(--user-muted)">Choose a ready-made theme or create your own colour combination.</div><div class="lx-theme-presets">'+[['midnight','Midnight'],['purple','Purple Glow'],['ocean','Ocean'],['emerald','Emerald'],['sunset','Sunset'],['mono','Monochrome'],['light','Light']].map(([k,n])=>'<button type="button" data-preset="'+k+'">'+n+'</button>').join('')+'</div><strong>Custom colours</strong>'+field('Page background','bg')+field('Panels & cards','panel')+field('Secondary panels','panel2')+field('Borders','line')+field('Buttons & accents','accent')+field('Highlights','accent2')+field('Main text','text')+field('Muted text','muted')+'<label class="lx-theme-field"><span>Font style</span><select id="lxFont"><option>DM Sans</option><option>Space Grotesk</option><option>Arial</option><option>Georgia</option></select></label><label class="lx-theme-field"><span>Layout spacing</span><select id="lxDensity"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label><label class="lx-theme-field"><span>Card corners</span><select id="lxShape"><option value="standard">Standard</option><option value="rounded">Extra rounded</option></select></label><div class="lx-theme-actions"><button type="button" id="lxReset">Reset</button><button type="button" class="primary" id="lxDone">Save style</button></div><p style="font-size:10px;color:var(--user-muted);margin:10px 0 0">Saved on this device for now. Account sync across devices will be connected with user profiles later.</p>';
panel.querySelector('.lx-theme-close').onclick=()=>toggle(false);
panel.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>setPreset(b.dataset.preset));
panel.querySelectorAll('[data-color]').forEach(i=>i.oninput=()=>{config[i.dataset.color]=i.value;apply()});
panel.querySelector('#lxFont').value=config.font;panel.querySelector('#lxFont').onchange=e=>{config.font=e.target.value;apply()};
panel.querySelector('#lxDensity').value=config.density;panel.querySelector('#lxDensity').onchange=e=>{config.density=e.target.value;apply()};
panel.querySelector('#lxShape').value=config.shape;panel.querySelector('#lxShape').onchange=e=>{config.shape=e.target.value;apply()};
panel.querySelector('#lxReset').onclick=()=>{config={...defaults};apply();render()};
panel.querySelector('#lxDone').onclick=()=>{apply();toggle(false)};
}
function toggle(open){panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open))}
launcher.onclick=()=>toggle(panel.hidden);
document.body.append(launcher,panel);apply();render();
if(location.pathname.endsWith('settings.html')){launcher.click();const intro=document.querySelector('[data-theme-intro]');if(intro)intro.textContent='Personalise the look and feel of Lord ExDee Studio. Your settings are saved in this browser.'}
})();