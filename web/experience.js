/* Interaction enhancements share the existing app state, not a second settings store. */
'use strict';
function mountStoryScroll(strip) {
  if(!strip)return;
  let amount=0,last=0,lockUntil=0,dir=0,consumed=false;
  strip.tabIndex=0;strip.setAttribute('aria-label','Карточки для сторис');
  function step(d) {
    const cards=[...strip.querySelectorAll('.wr-card')];if(!cards.length)return;
    const current=cards.reduce((best,c,i)=>Math.abs(c.offsetLeft-strip.scrollLeft)<Math.abs(cards[best].offsetLeft-strip.scrollLeft)?i:best,0);
    const next=Math.max(0,Math.min(cards.length-1,current+d));
    strip.scrollTo({left:cards[next].offsetLeft-2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  strip.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return; // preserve browser zoom
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return; // trackpad's native horizontal scrolling
    if(!e.deltaY||strip.scrollWidth<=strip.clientWidth+2)return;
    e.preventDefault();const now=performance.now(),d=Math.sign(e.deltaY);
    if(now-last>180||d!==dir){amount=0;consumed=false;}last=now;dir=d;
    if(consumed||now<lockUntil)return;
    amount+=Math.abs(e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?strip.clientHeight:1);
    if(amount>=38){amount=0;consumed=true;lockUntil=now+520;step(d);}
  },{passive:false});
  strip.addEventListener('keydown',e=>{if(e.target!==strip||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();if(e.key==='Home'||e.key==='End')strip.scrollTo({left:e.key==='Home'?0:strip.scrollWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});else step(e.key==='ArrowRight'?1:-1);});
}
function openAccentEditor() {
  const C=PulseColors;let draft=C.validate(S.cfg.customAccent),selected=0,undo=[],invalid=false;
  let saved=(Array.isArray(S.cfg.customAccentPresets)?S.cfg.customAccentPresets:[]).slice(0,8).map(C.validate);
  const remember=()=>{undo.push(JSON.stringify(draft));if(undo.length>40)undo.shift();};
  modal(`<div class="ac-body"><div class="ac-heading"><div class="eyebrow">Serein · ЦВЕТА</div><h3>Свой акцент</h3><p>Выберите цвета интерфейса.</p></div>
    <div class="ac-layout"><section class="ac-preview" aria-label="Предпросмотр"><div class="ac-preview-top">Serein<span>Предпросмотр</span></div><div class="ac-preview-content"><div class="ac-orb" aria-hidden="true"><img src="brand/Serein-mark.svg" alt="" width="64" height="64"></div><small>ВАША ПАЛИТРА</small><strong>Ваша палитра<br> в интерфейсе Serein</strong><p>Предпросмотр · настройки пока не изменены</p><div class="ac-preview-actions"><button type="button" class="ac-play" tabindex="-1" aria-hidden="true">▶</button><span class="ac-preview-chip">Serein</span></div><div class="ac-progress"><i></i></div><div class="ac-palette-code"></div></div></section>
    <section class="ac-controls"><div class="seg ac-modes" role="group" aria-label="Тип акцента"><button data-ac-mode="solid">Один цвет</button><button data-ac-mode="gradient">Градиент</button></div>
      <div class="ac-stops" role="group" aria-label="Цвета градиента">${[0,1,2].map(i=>`<button data-ac-stop="${i}" aria-label="Цвет ${i+1}"><i></i><span>${i+1}</span></button>`).join('')}</div>
      <div class="ac-fields"><label class="ac-color-label">Палитра<input type="color" id="acPicker" aria-label="Выбрать цвет"></label><label>HEX<input class="inp" id="acHex" maxlength="7" autocomplete="off" spellcheck="false"></label><button class="btn" id="acCopy" title="Скопировать HEX">Копировать</button></div>
      <div class="ac-rgb">${['R','G','B'].map((x,i)=>`<label>${x}<input class="inp" type="number" min="0" max="255" step="1" data-ac-rgb="${i}" aria-label="${x}"></label>`).join('')}</div>
      <div class="ac-sliders">${[['h','Тон',360],['s','Насыщенность',100],['l','Светлота',100]].map(([id,label,max])=>`<label>${label}<output data-ac-out="${id}"></output><input type="range" min="0" max="${max}" id="ac${id}" aria-label="${label}"></label>`).join('')}</div>
      <label class="ac-range-label">Угол градиента<output id="acAngleValue"></output><input type="range" min="0" max="360" id="acAngle"></label>
      <label class="ac-range-label">Свечение<output id="acGlowValue"></output><input type="range" min="0" max="70" id="acGlow"></label>
      <div class="ac-harmony"><span>Сочетание</span><div class="seg"><button data-ac-harmony="analog">Мягкое</button><button data-ac-harmony="complement">Контрастное</button><button data-ac-harmony="triad">Триада</button></div></div>
      <p class="ac-contrast" role="status"></p><p class="ac-error" role="alert" hidden></p>
    </section></div>
    <div class="ac-favorites-head"><h4>Избранные палитры</h4><button class="btn" data-ac-save>+ Сохранить палитру</button></div><div class="ac-favorites"></div>
    <div class="ac-tools"><button class="btn" data-ac-undo>Отменить шаг</button><button class="btn" data-ac-reset>Сбросить палитру</button><button class="btn" data-ac-export>Экспорт палитры</button><button class="btn" data-ac-import>Импорт палитры</button><input type="file" id="acImport" accept="application/json,.json" hidden></div>
    </div><div class="row ac-footer"><button class="btn" data-ac-cancel>Отмена</button><button class="btn pri" data-ac-apply>Применить</button></div>`,m=>{
    m.classList.add('accent-editor'); const q=s=>m.querySelector(s),qq=s=>[...m.querySelectorAll(s)];
    function error(text='') {q('.ac-error').hidden=!text;q('.ac-error').textContent=text;}
    function validField(el,on) {el.setAttribute('aria-invalid',String(!on));invalid=!on;q('[data-ac-apply]').disabled=!on;error(on?'':'Введите цвет: #RRGGBB, #RGB или RGB от 0 до 255');}
    function paint(fields=true) {
      const p=C.palette(draft),[h,s,l]=C.hsl(draft.colors[selected]),t=C.tokens(p),preview=q('.ac-preview');
      m.style.setProperty('--ac-ui',t.ui);m.style.setProperty('--ac-ink',t.ink);
      preview.style.setProperty('--ac-ink',t.ink);p.forEach((v,i)=>preview.style.setProperty('--ac'+(i+1),v));preview.style.setProperty('--ac-angle',draft.angle+'deg');preview.style.setProperty('--ac-glow',draft.glow/100);
      q('.ac-palette-code').textContent=p.filter((v,i,a)=>a.indexOf(v)===i).join(' · ');
      q('.ac-play').style.background=p[0];q('.ac-play').style.color=t.ink;
      qq('[data-ac-stop]').forEach((b,i)=>{b.classList.toggle('on',i===selected);b.setAttribute('aria-pressed',String(i===selected));b.querySelector('i').style.background=draft.colors[i];b.hidden=draft.mode==='solid'&&i>0;});
      qq('[data-ac-mode]').forEach(b=>{const on=b.dataset.acMode===draft.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});
      if(fields){q('#acPicker').value=draft.colors[selected];q('#acHex').value=draft.colors[selected];C.rgb(draft.colors[selected]).forEach((v,i)=>q(`[data-ac-rgb="${i}"]`).value=v);[h,s,l].forEach((v,i)=>q('#ac'+['h','s','l'][i]).value=v);qq('[aria-invalid]').forEach(x=>x.removeAttribute('aria-invalid'));invalid=false;q('[data-ac-apply]').disabled=false;}
      [h,s,l].forEach((v,i)=>q(`[data-ac-out="${['h','s','l'][i]}"]`).textContent=v+(i?'%':'°'));
      q('#acAngle').value=draft.angle;q('#acAngle').disabled=draft.mode==='solid';q('#acAngleValue').textContent=draft.angle+'°';q('#acGlow').value=draft.glow;q('#acGlowValue').textContent=draft.glow+'%';
      q('.ac-contrast').textContent=(window.I18N?I18N.tr('✓ Читаемые кнопки · контраст'):'✓ Читаемые кнопки · контраст')+' '+t.ratio.toFixed(1)+':1';
      q('[data-ac-undo]').disabled=!undo.length;
    }
    function favorites(){q('.ac-favorites').innerHTML=saved.length?saved.map((v,i)=>`<div class="ac-fav"><button data-ac-load="${i}" aria-label="Палитра ${i+1}" style="background:linear-gradient(${v.angle}deg,${C.palette(v).join(',')})"></button><button data-ac-delete="${i}" aria-label="Удалить палитру ${i+1}">×</button></div>`).join(''):'<small>Сохраните любимое сочетание, чтобы вернуться к нему.</small>';q('[data-ac-save]').disabled=saved.length>=8;}
    function change(fn,fields=true){remember();fn();error();paint(fields);}
    q('#acPicker').oninput=e=>change(()=>draft.colors[selected]=e.target.value);
    q('#acHex').oninput=e=>{const v=C.hex(e.target.value);validField(e.target,!!v);if(!v)return;change(()=>draft.colors[selected]=v,false);q('#acPicker').value=v;C.rgb(v).forEach((n,i)=>q(`[data-ac-rgb="${i}"]`).value=n);C.hsl(v).forEach((n,i)=>q('#ac'+['h','s','l'][i]).value=n);};
    qq('[data-ac-rgb]').forEach(el=>el.oninput=()=>{const values=qq('[data-ac-rgb]').map(e=>e.value.trim());const valid=values.every(v=>/^\d{1,3}$/.test(v)&&+v<=255);validField(el,valid);if(!valid)return;change(()=>draft.colors[selected]=C.fromRGB(values),false);q('#acHex').value=draft.colors[selected];q('#acPicker').value=draft.colors[selected];C.hsl(draft.colors[selected]).forEach((v,i)=>q('#ac'+['h','s','l'][i]).value=v);});
    ['h','s','l'].forEach(k=>q('#ac'+k).oninput=()=>{const v=['h','s','l'].map(k=>q('#ac'+k).value);change(()=>draft.colors[selected]=C.fromHSL(...v));});
    q('#acAngle').oninput=e=>change(()=>draft.angle=+e.target.value,false);q('#acGlow').oninput=e=>change(()=>draft.glow=+e.target.value,false);
    q('#acCopy').onclick=async()=>{try{await navigator.clipboard.writeText(draft.colors[selected]);toast('Цвет скопирован');}catch{q('#acHex').select();toast('Выделен HEX — скопируйте цвет');}};
    q('[data-ac-apply]').onclick=()=>{if(invalid)return;S.cfg.customAccent=C.validate(draft);S.cfg.customAccentPresets=saved;S.cfg.accent='custom';S.cfg.dynColors=false;saveCfg();lastColorFor=null;applyLook();closeModal();render(true);toast('Ваш акцент сохранён');};
    q('[data-ac-cancel]').onclick=closeModal;
    q('[data-ac-save]').onclick=()=>{if(invalid||saved.length>=8)return;const value=JSON.stringify(C.validate(draft));if(saved.some(x=>JSON.stringify(x)===value))return toast('Эта палитра уже сохранена');saved.push(C.validate(draft));favorites();};
    q('[data-ac-undo]').onclick=()=>{if(undo.length){draft=JSON.parse(undo.pop());error();paint();}};
    q('[data-ac-reset]').onclick=()=>change(()=>{draft=C.defaults();selected=0;});
    q('[data-ac-export]').onclick=()=>{if(!invalid)saveFile('Serein-palette.json','application/json',JSON.stringify({app:'Serein',type:'accent',version:1,palette:C.validate(draft)},null,2));};
    q('[data-ac-import]').onclick=()=>q('#acImport').click();
    q('#acImport').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8192)throw Error();const value=C.parse(await f.text());change(()=>{draft=value;selected=0;});}catch{error('Не удалось прочитать палитру Serein');}e.target.value='';};
    m.onclick=e=>{const stop=e.target.closest('[data-ac-stop]'),mode=e.target.closest('[data-ac-mode]'),harm=e.target.closest('[data-ac-harmony]'),load=e.target.closest('[data-ac-load]'),del=e.target.closest('[data-ac-delete]');if(stop){selected=+stop.dataset.acStop;error();paint();}if(mode)change(()=>{draft.mode=mode.dataset.acMode;selected=0;});if(harm)change(()=>{draft.colors=C.harmony(draft.colors[selected],harm.dataset.acHarmony);draft.mode='gradient';selected=0;});if(load)change(()=>{draft=C.validate(saved[+load.dataset.acLoad]);selected=0;});if(del){saved.splice(+del.dataset.acDelete,1);favorites();}};
    paint();favorites();
  });
}

function openPresenceLink() { const id=pulseVideoId(location.href);if(id)showPulseTrack(id); }

/* 1.9.50: sidebar density is a device preference, not a separate player. */
function initCompactSidebar() {
  const btn = document.getElementById('btnCompactSide'); if (!btn) return;
  const apply = on => {
    document.body.classList.toggle('side-compact', on);
    btn.setAttribute('aria-expanded', String(!on));
    btn.setAttribute('aria-label', I18N.tr(on ? 'Развернуть панель' : 'Свернуть панель'));
    btn.title = btn.getAttribute('aria-label');
  };
  let on=false; try { on=localStorage.getItem('pulse.sideCompact')==='1'; } catch {}
  apply(on);
  // Keep labels in the DOM: their width and opacity follow the rail instead of display:none.
  document.querySelectorAll('.side .nav button,.side-actions button').forEach(el=>{
    [...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).forEach(n=>{
      const label=document.createElement('span');label.className='side-label';n.replaceWith(label);label.append(n);
    });
  });
  const motionNodes = [...document.querySelectorAll('.side .logo>svg,.side .nav button>svg,.side-actions button>svg,.side .pl-cov,.side .acc-av,#btnCompactSide')];
  const names = on => motionNodes.forEach((el, i) => { if (el.isConnected) el.style.viewTransitionName = on ? 'pulse-rail-item-' + i : ''; });
  let transition=null;
  btn.onclick=()=>{
    on=!on;
    const target = on, change=()=>apply(target),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    transition?.skipTransition();
    if(document.startViewTransition&&!reduced&&innerWidth>820){
      document.body.classList.add('rail-transition'); names(true);
      const own=transition=document.startViewTransition(change);
      own.ready.catch(()=>{});own.updateCallbackDone.catch(()=>{});
      own.finished.catch(()=>{}).finally(()=>{if(transition===own){transition=null;names(false);document.body.classList.remove('rail-transition');paintSettingsTabs();}});
    }else{
      names(false); document.body.classList.remove('rail-transition'); change();
      // No artificial shove in the non-snapshot fallback.
      if(!reduced&&innerWidth>820){document.body.classList.add('rail-fallback');clearTimeout(btn._railTimer);btn._railTimer=setTimeout(()=>document.body.classList.remove('rail-fallback'),480);}
      paintSettingsTabs();
    }
    try{localStorage.setItem('pulse.sideCompact',on?'1':'0');}catch{}
  };
  document.querySelectorAll('.side .nav button,.side-actions button').forEach(el=>{el.title=el.textContent.trim();el.setAttribute('aria-label',el.title);});
}
const SETTINGS_CATEGORIES = [['all','Все настройки'],['appearance','Оформление'],['playback','Звук и поиск'],['library','Медиатека и загрузки'],['account','Аккаунт и синхронизация'],['integrations','Интеграции'],['general','Основные']];
let settingsCategory = 'all';
function settingsCategoriesHTML() {
  return `<nav class="settings-nav" aria-label="Категории настроек">${SETTINGS_CATEGORIES.map(([id,label])=>`<button type="button" data-settings-tab="${id}" aria-pressed="${settingsCategory===id}">${label}</button>`).join('')}</nav>`;
}
let settingsMotion=0,settingsPaintFrame=0,settingsResizeObserver=null;
function paintSettingsTabs(){
  const nav=document.querySelector('.settings-nav');if(!nav)return;
  nav.querySelectorAll('[data-settings-tab]').forEach(el=>{const value=String(el.dataset.settingsTab===settingsCategory);if(el.getAttribute('aria-pressed')!==value)el.setAttribute('aria-pressed',value);});
  cancelAnimationFrame(settingsPaintFrame);
  settingsPaintFrame=requestAnimationFrame(()=>{
    if(!nav.isConnected)return;
    const active=nav.querySelector('[data-settings-tab][aria-pressed=true]');if(!active)return;
    let marker=nav.querySelector('.settings-indicator');const fresh=!marker;
    if(fresh){marker=document.createElement('span');marker.className='settings-indicator';marker.setAttribute('aria-hidden','true');nav.append(marker);}
    const x=active.offsetLeft,y=active.offsetTop,w=active.offsetWidth,h=active.offsetHeight;
    const target=[x,y,w,h].join(',');if(marker.dataset.target===target)return;
    marker.dataset.target=target;if(fresh)marker.style.transition='none';
    marker.style.width=w+'px';marker.style.height=h+'px';marker.style.transform=`translate3d(${x}px,${y}px,0)`;
    if(fresh)requestAnimationFrame(()=>{if(marker.isConnected)marker.style.transition='';});
    if(!nav.dataset.observed&&window.ResizeObserver){settingsResizeObserver?.disconnect();settingsResizeObserver=new ResizeObserver(paintSettingsTabs);settingsResizeObserver.observe(nav);nav.querySelectorAll('button').forEach(b=>settingsResizeObserver.observe(b));nav.dataset.observed='1';}
  });
}
function applySettingsCategory(){
  document.querySelectorAll('#main [data-settings-category]').forEach(el=>{el.hidden=settingsCategory!=='all'&&el.dataset.settingsCategory!==settingsCategory;});paintSettingsTabs();
}
addEventListener('resize',paintSettingsTabs);document.fonts?.ready.then(paintSettingsTabs);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-settings-tab]');if(!b||settingsCategory===b.dataset.settingsTab)return;
 ++settingsMotion;const stage=document.querySelector('.settings-panels'),main=document.getElementById('main');
 // Apply immediately: a settings filter should feel responsive, not wait for
 // an exit animation before showing the selected content.
 stage?.getAnimations({subtree:true}).forEach(a=>a.cancel());settingsCategory=b.dataset.settingsTab;
 applySettingsCategory();main?.scrollTo({top:0,behavior:'instant'});
 if(!stage||document.body.dataset.anim==='none'||document.hidden||document.body.classList.contains('bg-paused')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 // A restrained top-to-bottom reveal, rather than another floating page slide.
 const enter=stage.animate([{opacity:.6,clipPath:'inset(0 0 14px 0 round 12px)'},{opacity:1,clipPath:'inset(0 0 0 0 round 0px)'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'});
 enter.finished.catch(()=>{});
});
const PULSE_SHARE_ORIGIN='https://music.pulse-apps.workers.dev';
function pulseVideoId(value) {
  try {
    const u=new URL(String(value));
    const v = u.protocol==='pulse:'&&u.hostname==='track' ? u.searchParams.get('id') : u.origin===PULSE_SHARE_ORIGIN&&u.pathname==='/' ? u.searchParams.get('play') : null;
    return /^[A-Za-z0-9_-]{11}$/.test(v||'')?v:null;
  } catch {return null;}
}
function pulseTrackURL(id) { return /^[A-Za-z0-9_-]{11}$/.test(id||'') ? PULSE_SHARE_ORIGIN+'/?play='+id : ''; }
async function copyPulseTrack(id) {
  const url=pulseTrackURL(id);if(!url)return;
  try{await navigator.clipboard.writeText(url);toast('Ссылка Serein скопирована');}
  catch{
    modal(`<h3>Ссылка на трек</h3><p>Скопируйте ссылку и отправьте её другу.</p><input class="inp sync-code" readonly value="${esc(url)}" aria-label="Ссылка Serein"><div class="row"><button class="btn" data-share-close>Готово</button></div>`,m=>{m.querySelector('input').select();m.querySelector('[data-share-close]').onclick=closeModal;});
  }
}
let pulseLinkPending=null, pulseLinkWait=null;
function showPulseTrack(id) {
  if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return;
  pulseLinkPending=id; clearTimeout(pulseLinkWait);
  const ready=()=>{
    if(!pulseLinkPending)return;
    if(typeof S==='undefined'||typeof DB==='undefined'||!DB.db||!document.querySelector('.view')||document.documentElement.matches('.gated,.splashing,.native-splash')){pulseLinkWait=setTimeout(ready,200);return;}
    const video=pulseLinkPending;pulseLinkPending=null;
    const existing=[...S.tracks.values()].find(t=>t.ytId===video);
    const native=!!(window.PulseNative||window.PulseDesktop);
    modal(`<h3>${existing?esc(existing.title):'Трек в Serein'}</h3><p>Воспроизведение начнётся только после нажатия.</p>${!native?`<a class="btn" href="pulse://track?id=${video}" data-native-link>Открыть в приложении Serein</a><p class="set-sub">Приложение должно быть установлено. Или слушайте в браузере.</p>`:''}<div class="row"><button class="btn" data-link-cancel>Закрыть</button><button class="btn pri" data-link-play>${native?'Слушать в Serein':'Слушать в браузере'}</button></div>`,m=>{
      m.querySelector('[data-link-cancel]').onclick=closeModal;
      m.querySelector('[data-link-play]').onclick=async()=>{
        const btn=m.querySelector('[data-link-play]');btn.disabled=true;
        try{const ids=existing?[existing.id]:await addYTVideos([video]);if(!ids.length)throw Error();closeModal();playList(ids,0);}
        catch{if(btn.isConnected)btn.disabled=false;toast('Не удалось открыть трек. Попробуйте ещё раз');}
      };
    });
  }; ready();
}
if(window.PulseDesktop?.onTrackLink)PulseDesktop.onTrackLink(id=>showPulseTrack(id));

/* Portable unlisted snapshot. No server upload, access control or revocation. */
function playlistPayload(p){
  const ids=p.trackIds.map(id=>S.tracks.get(id)).filter(t=>t?.kind==='yt'&&/^[A-Za-z0-9_-]{11}$/.test(t.ytId)).map(t=>t.ytId);
  if(!ids.length || ids.length>100)return null;
  const body=JSON.stringify({v:1,n:String(p.name||'Плейлист').slice(0,80),i:ids});
  const bytes=new TextEncoder().encode(body);let str='';for(const b of bytes)str+=String.fromCharCode(b);
  return 'serein://playlist?d='+btoa(str).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function parsePulsePlaylist(raw){
  try{const u=new URL(String(raw).trim());if(!['pulse:','serein:'].includes(u.protocol)||u.hostname!=='playlist')return null;
    const d=u.searchParams.get('d');if(!d||d.length>3000||!/^[A-Za-z0-9_-]+$/.test(d))return null;
    const encoded=d.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(encoded+'='.repeat((4-encoded.length%4)%4));
    const obj=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));
    if(obj.v!==1||typeof obj.n!=='string'||obj.n.length>80||!Array.isArray(obj.i)||!obj.i.length||obj.i.length>100||!obj.i.every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{11}$/.test(x)))return null;
    return {name:obj.n,ids:obj.i};
  }catch{return null;}
}
function managedShareId(raw){
  try{const u=new URL(String(raw).trim()), base=new URL(API || location.origin);if(u.origin!==base.origin)return '';const m=u.hash.match(/^#share=([A-Za-z0-9_-]{24})$/);return m?m[1]:'';}catch{return '';}
}
async function openManagedPlaylist(id){
  if(!/^[A-Za-z0-9_-]{24}$/.test(id))return;
  try{const d=await Cloud.shareLoad(id);if(typeof d.name!=='string'||d.name.length>80||!Array.isArray(d.ids)||!d.ids.length||d.ids.length>2000||!d.ids.every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v)))throw Error('Некорректный ответ сервера');showPulsePlaylist(d);}catch(e){toast(shareText('Не удалось открыть плейлист. Проверьте ссылку и подключение.','Could not open the playlist. Check the link and your connection.','Не вдалося відкрити плейлист. Перевірте посилання та з’єднання.'),6000);}
}
function shareText(ru,en,uk){const l=S.cfg.lang||window.I18N?.lang||'ru';return l==='en'?en:l==='uk'?uk:ru;}
function shareCount(n){const l=S.cfg.lang||window.I18N?.lang||'ru';if(l==='en')return `${n} YouTube ${n===1?'track':'tracks'}`;const a=n%10,b=n%100;return l==='uk'?`${n} ${a===1&&b!==11?'трек':a>=2&&a<=4&&(b<12||b>14)?'треки':'треків'} YouTube`:`${n} ${a===1&&b!==11?'трек':a>=2&&a<=4&&(b<12||b>14)?'трека':'треков'} YouTube`;}
function shareIds(p){return p.trackIds.map(id=>S.tracks.get(id)).filter(t=>t?.kind==='yt'&&/^[A-Za-z0-9_-]{11}$/.test(t.ytId||'')).map(t=>t.ytId);}
function sharePulsePlaylist(p, notice=''){
  const T=shareText, ids=shareIds(p), omitted=p.trackIds.length-ids.length, snapshot=playlistPayload(p);
  const managed=typeof Cloud!=='undefined'&&Cloud.ON&&!!Cloud.user, owns=!!(managed&&p.shareId&&p.shareOwner===Cloud.user.id);
  const link=owns?(API||location.origin)+'/shared/#share='+p.shareId:'';
  const counts=shareCount(ids.length);
  const last=omitted%10, teens=omitted%100, one=last===1&&teens!==11, few=last>=2&&last<=4&&(teens<12||teens>14);
  const missing=omitted?T(`${omitted} ${one?'трек не попадёт':few?'трека не попадут':'треков не попадут'} в ссылку: передаются только треки YouTube.`,`${omitted} ${omitted===1?'track will':'tracks will'} not be included: only YouTube tracks can be shared.`,`${omitted} ${one?'трек не потрапить':few?'треки не потраплять':'треків не потраплять'} у посилання: передаються лише треки YouTube.`):'';
  const disabled=!ids.length||ids.length>2000;
  const accountTitle=T('Управляемая ссылка','Account link','Кероване посилання');
  const portableTitle=T('Ссылка без аккаунта','Link without an account','Посилання без акаунта');
  const copyLabel=T('Копировать ссылку','Copy link','Копіювати посилання');
  const description=owns?T('Доступна всем, у кого есть ссылка. Изменения плейлиста нужно обновлять вручную.', 'Anyone with the link can open it. Update the link manually after changing the playlist.', 'Доступна всім, хто має посилання. Після змін плейлиста оновіть посилання вручну.') : T('Для создания нужен аккаунт Serein. Ссылку можно обновить или закрыть доступ.', 'Requires a Serein account. You can update the link or revoke access.', 'Для створення потрібен акаунт Serein. Посилання можна оновити або закрити доступ.');
  modal(`<header class="share-head"><div class="share-kicker">SEREIN · ${esc(T('ПЛЕЙЛИСТ','PLAYLIST','ПЛЕЙЛИСТ'))}</div><h3>${esc(T('Поделиться плейлистом','Share playlist','Поділитися плейлистом'))}</h3><div class="share-name" translate="no">${esc(p.name||T('Плейлист','Playlist','Плейлист'))}</div><div class="share-count">${esc(counts)}</div></header>
    ${missing?`<div class="share-notice">${esc(missing)}</div>`:''}
    ${!ids.length?`<div class="share-notice">${esc(T('В этом плейлисте нет треков YouTube, которыми можно поделиться.','There are no YouTube tracks in this playlist to share.','У цьому плейлисті немає треків YouTube, якими можна поділитися.'))}</div>`:''}
    ${ids.length>2000?`<div class="share-notice">${esc(T('В управляемой ссылке может быть не больше 2000 треков.','A manageable link can include up to 2,000 tracks.','Кероване посилання може містити не більше 2000 треків.'))}</div>`:''}
    <section class="share-card" aria-label="${esc(accountTitle)}"><div class="share-card-heading"><span class="share-card-icon" aria-hidden="true">↗</span><div><h4>${esc(accountTitle)}</h4><p>${esc(description)}</p></div></div>
      ${owns?`<label class="share-link-label">${esc(T('Ваша ссылка','Your link','Ваше посилання'))}<input class="inp sync-code share-link" data-managed-link readonly value="${esc(link)}" aria-label="${esc(accountTitle)}"></label>`:''}
      ${managed?`<div class="share-actions">${owns?`<button class="btn pri" data-copy-managed>${esc(copyLabel)}</button>`:''}<button class="btn ${owns?'':'pri'}" data-managed ${disabled?'disabled':''}>${esc(owns?T('Обновить','Update','Оновити'):T('Создать ссылку','Create link','Створити посилання'))}</button>${owns?`<button class="btn share-revoke" data-revoke>${esc(T('Закрыть доступ','Revoke access','Закрити доступ'))}</button>`:''}</div>`:`<div class="share-inline">${esc(T('Войдите в аккаунт в настройках, чтобы создать такую ссылку.','Sign in from Settings to create this link.','Увійдіть в акаунт у налаштуваннях, щоб створити таке посилання.'))}</div>`}
    </section>
    <section class="share-card" aria-label="${esc(portableTitle)}"><div class="share-card-heading"><span class="share-card-icon share-card-icon-soft" aria-hidden="true">↗</span><div><h4>${esc(portableTitle)}</h4><p>${esc(T('Открывается в обновлённой версии Serein. Список не обновляется, а ссылку нельзя отозвать.','Opens in the updated version of Serein. The list does not update and the link cannot be revoked.','Відкривається в оновленій версії Serein. Список не оновлюється, а посилання не можна відкликати.'))}</p></div></div>
      ${snapshot?`<label class="share-link-label">${esc(T('Ваша ссылка','Your link','Ваше посилання'))}<input class="inp sync-code share-link" data-portable-link readonly value="${esc(snapshot)}" aria-label="${esc(portableTitle)}"></label><div class="share-actions"><button class="btn" data-copy>${esc(copyLabel)}</button></div>`:`<div class="share-inline">${esc(ids.length>100?T('Доступна для плейлистов до 100 треков YouTube.','Available for playlists with up to 100 YouTube tracks.','Доступна для плейлистів до 100 треків YouTube.'):T('Добавьте треки YouTube, чтобы создать ссылку.','Add YouTube tracks to create a link.','Додайте треки YouTube, щоб створити посилання.'))}</div>`}
    </section><p class="share-status" data-status role="status" aria-live="polite">${esc(notice)}</p><div class="share-footer"><button class="btn" data-x>${esc(T('Готово','Done','Готово'))}</button></div>`,m=>{
    m.classList.add('playlist-share-modal');const status=m.querySelector('[data-status]');
    m.querySelector('[data-x]').onclick=closeModal;
    const copy=async (text,input)=>{try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(text);status.textContent=T('Ссылка скопирована','Link copied','Посилання скопійовано');}catch{input?.focus();input?.select();status.textContent=T('Не удалось скопировать автоматически. Скопируйте выделенную ссылку вручную.','Could not copy automatically. Copy the selected link manually.','Не вдалося скопіювати автоматично. Скопіюйте виділене посилання вручну.');}};
    m.querySelector('[data-copy]')?.addEventListener('click',()=>copy(snapshot,m.querySelector('[data-portable-link]')));
    m.querySelector('[data-copy-managed]')?.addEventListener('click',()=>copy(link,m.querySelector('[data-managed-link]')));
    const create=m.querySelector('[data-managed]');if(create)create.onclick=async()=>{create.disabled=true;status.textContent=T('Сохраняем ссылку…','Saving link…','Зберігаємо посилання…');try{const current=S.playlists.find(x=>x.id===p.id);if(!current)throw Error('missing');const nextIds=shareIds(current);if(!nextIds.length||nextIds.length>2000)throw Error('invalid');const owner=Cloud.user?.id;if(!owner)throw Error('account');const old=current.shareOwner===owner?(current.shareId||''):'',r=await Cloud.shareCreate({id:old,name:current.name||'Плейлист',ids:nextIds});if(!/^[A-Za-z0-9_-]{24}$/.test(r.id))throw Error('invalid');if(Cloud.user?.id!==owner)throw Error('account-changed');const priorOwner=current.shareOwner;current.shareId=r.id;current.shareOwner=owner;try{await savePlaylists();}catch(e){if(!old)await Cloud.shareRevoke(r.id).catch(()=>{});if(old)current.shareId=old;else delete current.shareId;if(priorOwner)current.shareOwner=priorOwner;else delete current.shareOwner;throw e;}if($('#modalBg').classList.contains('show')&&m.isConnected&&m.querySelector('[data-managed]')===create){sharePulsePlaylist(current,T('Ссылка готова. Её можно скопировать ниже.','Your link is ready to copy.','Посилання готове. Його можна скопіювати нижче.'));}}catch{if(m.isConnected)status.textContent=T('Не удалось сохранить ссылку. Проверьте подключение и попробуйте снова.','Could not save the link. Check your connection and try again.','Не вдалося зберегти посилання. Перевірте з’єднання та спробуйте ще раз.');}finally{create.disabled=false;}};
    const revoke=m.querySelector('[data-revoke]');if(revoke)revoke.onclick=()=>{modal(`<div class="share-confirm"><h3>${esc(T('Закрыть доступ?','Revoke access?','Закрити доступ?'))}</h3><p>${esc(T('Ссылка перестанет открываться. Плейлисты, уже сохранённые другими людьми, останутся у них.','The link will stop working. Copies already saved by other people will remain.','Посилання перестане відкриватися. Плейлисти, які інші люди вже зберегли, залишаться в них.'))}</p><div class="share-actions"><button class="btn" data-back>${esc(T('Назад','Back','Назад'))}</button><button class="btn pri" data-confirm>${esc(T('Закрыть доступ','Revoke access','Закрити доступ'))}</button></div><p class="share-status" data-error role="alert"></p></div>`,box=>{box.classList.add('playlist-share-modal');box.querySelector('[data-back]').onclick=()=>sharePulsePlaylist(S.playlists.find(x=>x.id===p.id)||p);box.querySelector('[data-confirm]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;let revoked=false;try{const current=S.playlists.find(x=>x.id===p.id);if(!current?.shareId||current.shareOwner!==Cloud.user?.id)throw Error();await Cloud.shareRevoke(current.shareId);revoked=true;delete current.shareId;delete current.shareOwner;await savePlaylists();sharePulsePlaylist(current,T('Доступ по ссылке закрыт','Link access revoked','Доступ за посиланням закрито'));}catch{box.querySelector('[data-error]').textContent=revoked?T('Доступ закрыт, но не удалось сохранить это на устройстве.','Access was revoked, but the change could not be saved on this device.','Доступ закрито, але не вдалося зберегти цю зміну на пристрої.'):T('Не удалось закрыть доступ. Попробуйте снова.','Could not revoke access. Try again.','Не вдалося закрити доступ. Спробуйте ще раз.');b.disabled=revoked;}};});};
  });
}
window.addEventListener('DOMContentLoaded',()=>{const id=managedShareId(location.href);if(id){history.replaceState(null,'',location.pathname+location.search);setTimeout(()=>openManagedPlaylist(id),100);}});

let playlistLinkWait=0;
function showPulsePlaylist(data){
  if(!data||!Array.isArray(data.ids))return;clearTimeout(playlistLinkWait);
  const ready=()=>{if(typeof S==='undefined'||typeof DB==='undefined'||!DB.db||!document.querySelector('.view')||document.documentElement.matches('.gated,.splashing,.native-splash')){playlistLinkWait=setTimeout(ready,200);return;}
    const T=shareText;
    modal(`<header class="share-head"><div class="share-kicker">SEREIN · ${esc(T('ПЛЕЙЛИСТ','PLAYLIST','ПЛЕЙЛИСТ'))}</div><h3>${esc(T('Плейлист по ссылке','Shared playlist','Плейлист за посиланням'))}</h3><div class="share-name" translate="no">${esc(data.name||T('Плейлист','Playlist','Плейлист'))}</div><div class="share-count">${esc(shareCount(data.ids.length))}</div></header><section class="share-card"><p>${esc(T('После добавления у вас появится отдельная копия. Музыка не включится автоматически.','Adding creates your own copy. Playback will not start automatically.','Після додавання у вас з’явиться окрема копія. Музика не увімкнеться автоматично.'))}</p></section><p class="share-status" data-status role="status" aria-live="polite"></p><div class="share-actions share-import-actions"><button class="btn" data-x>${esc(T('Отмена','Cancel','Скасувати'))}</button><button class="btn pri" data-add>${esc(T('Добавить плейлист','Add playlist','Додати плейлист'))}</button></div>`,m=>{
      m.classList.add('playlist-share-modal');m.querySelector('[data-x]').onclick=closeModal;m.querySelector('[data-add]').onclick=async()=>{const b=m.querySelector('[data-add]');b.disabled=true;try{const ids=await addYTVideos(data.ids.map(v=>({v})),null,false);if(!ids.length)throw Error();const p={id:uid(),name:data.name||'Плейлист',trackIds:ids,createdAt:Date.now()};S.playlists.push(p);try{await savePlaylists();}catch(e){S.playlists=S.playlists.filter(x=>x.id!==p.id);throw e;}closeModal();go2({name:'playlist',id:p.id});toast(T('Плейлист добавлен','Playlist added','Плейлист додано'));}catch{b.disabled=false;m.querySelector('[data-status]').textContent=T('Не удалось добавить плейлист. Попробуйте снова.','Could not add the playlist. Try again.','Не вдалося додати плейлист. Спробуйте знову.');}};
    });
  };ready();
}
window.PulseDesktop?.onPlaylistLink?.(raw=>{const p=parsePulsePlaylist(raw);if(p)showPulsePlaylist(p);});
