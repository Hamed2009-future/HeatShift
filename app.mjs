import {DEMO,CATEGORIES,SOURCES,F,C,heatIndex,sanitize,analyze,planText} from './heat.mjs';
const form=document.querySelector('#plan-form'),by=id=>document.getElementById(id),storageKey='heatshift.plan.v1';
let units='C',state={...DEMO},result=analyze(state),saved=false;
try{const item=localStorage.getItem(storageKey);if(item){state=sanitize(JSON.parse(item));saved=true}}catch{}
const n=m=>new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(m);
const signed=m=>m>0?'−'+n(m):m<0?'+'+n(-m):'0';
function displayTemperature(c){return units==='C'?c:F(c)}
function formValues(){
 const raw=Object.fromEntries(new FormData(form));for(const key of ['water','shade','cooling'])raw[key]=form.elements[key].checked;
 for(const suffix of ['A','B']){const v=form.elements['temp'+suffix].value;raw['temp'+suffix]=v===''?NaN:(units==='C'?Number(v):C(Number(v)))}
 return sanitize(raw);
}
function fill(current){
 for(const [k,v] of Object.entries(current)){
  const input=form.elements[k];if(!input)continue;
  if(input.type==='checkbox')input.checked=v;
  else if(k==='tempA'||k==='tempB')input.value=Number(displayTemperature(v).toFixed(2));
  else input.value=v;
 }
 for(const key of ['A','B']){const t=form.elements['temp'+key];t.min=displayTemperature(20);t.max=displayTemperature(40);t.step='any';form.elements['minutes'+key].max=current.duration;}
 document.querySelectorAll('[data-temp-label]').forEach(el=>el.textContent='Air temp (°'+units+')');
}
function render(current){
 result=analyze(current);
 for(const suffix of ['A','B']){
  const h=result[suffix.toLowerCase()],cat=h.valid?CATEGORIES[h.category]:null;
  by('result'+suffix).dataset.tone=cat?.tone??'invalid';
  by('reading'+suffix).textContent=h.valid?n(units==='C'?h.c:h.f)+'°'+units:'Estimate unavailable';
  by('risk'+suffix).textContent=cat?.label??'Review official conditions';
  by('risk-detail'+suffix).textContent=cat?.detail??h.reason;
  const setting=current['setting'+suffix];by('context'+suffix).textContent=setting==='indoor'?'Outdoor minutes count as zero; heat index shown describes outdoor weather, not the room.':setting==='unshaded'?'Direct sun may increase apparent warmth; use on-site WBGT and local policy.':'Shade estimate only — actual heat stress may differ.';
  form.elements['minutes'+suffix].disabled=setting==='indoor';
  form.elements['minutes'+suffix].max=current.duration;
 }
 const delta=result.difference===null?null:(units==='C'?result.difference:result.difference*9/5);
 by('delta').textContent=delta===null?'N/A':signed(delta)+'°'+units;
 by('delta-caption').textContent=delta===null?'Numeric comparison unavailable':delta>0?'Plan B lower than A':delta<0?'Plan B higher than A':'No difference';
 by('minutes').textContent=signed(result.minutesSaved)+' min';
 by('person-minutes').textContent=signed(result.personMinutes);
 by('total-label').textContent='Total: '+current.duration+' min';
 for(const suf of ['A','B']){
   const time=result['outdoor'+suf];by('bar'+suf).style.width=100*time/current.duration+'%';
   by('bar-label'+suf).textContent=time+' min';
 }
 by('review-count').textContent=result.blockers.length+' item'+(result.blockers.length===1?'':'s')+' to review';
 by('blockers').replaceChildren(...(result.blockers.length?result.blockers:['No listed preparedness gap flagged by these inputs. Continue with the verification steps.']).map(text=>{
   const el=document.createElement('div');el.className='blocker'+(result.blockers.length?'':' good');const icon=document.createElement('b');icon.textContent=result.blockers.length?'!':'✓';icon.setAttribute('aria-hidden','true');const span=document.createElement('span');span.textContent=text;el.append(icon,span);return el;
 }));
}
function inputValid(){
 let ok=true;
 const total=Number(form.elements.duration.value);
 for(const key of ['A','B']){
  form.elements['minutes'+key].max=Number.isFinite(total)&&total>=5?total:180;
 }
 if(!form.checkValidity())ok=false;
 by('form-error').textContent=ok?'':'Enter valid values within the displayed ranges; planned outdoor minutes must not exceed duration.';
 for(const id of ['save-plan','download','print'])by(id).disabled=!ok;
 return ok;
}
function update(){if(!inputValid()){by('save-state').textContent='Invalid inputs · last valid comparison shown';return;}state=formValues();saved=false;by('save-state').textContent='Unsaved changes · local only';render(state)}
for(const event of ['input','change'])form.addEventListener(event,()=>{for(const s of ['A','B']){const out=form.elements['minutes'+s];out.disabled=form.elements['setting'+s].value==='indoor';if(out.disabled)out.value=0;}update()});
function loadExample(){state={...DEMO};saved=false;fill(state);render(state);inputValid();by('save-state').textContent='Example · local only'}
by('load-demo').addEventListener('click',()=>{loadExample();by('compare').scrollIntoView({behavior:'smooth'})});
by('reset').addEventListener('click',()=>loadExample());
by('units').addEventListener('click',()=>{if(!inputValid())return;state=formValues();units=units==='C'?'F':'C';fill(state);render(state);by('units').textContent=units==='C'?'°C / °F':'°F / °C';by('units').setAttribute('aria-label','Switch to degrees '+(units==='C'?'Fahrenheit':'Celsius'))});
form.addEventListener('submit',e=>{e.preventDefault();if(!inputValid())return;state=formValues();render(state);try{localStorage.setItem(storageKey,JSON.stringify(state));saved=true;by('save-state').textContent='Saved on this device';}catch{by('save-state').textContent='Storage unavailable — download review instead'}});
by('download').addEventListener('click',()=>{if(!inputValid())return;state=formValues();const blob=new Blob([planText(state,analyze(state))],{type:'text/plain'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='heatshift-review.txt';a.click();URL.revokeObjectURL(url)});
by('print').addEventListener('click',()=>{if(!inputValid())return;const w=window.open('','_blank');if(!w){window.print();return;}w.document.title='HeatShift · Activity review';const style=w.document.createElement('style');style.textContent='body{font:15px system-ui;max-width:850px;margin:28px auto;padding:20px;color:#253e40}pre{white-space:pre-wrap;font:inherit;line-height:1.55}';w.document.head.append(style);const pre=w.document.createElement('pre');pre.textContent=planText(formValues(),analyze(formValues()));w.document.body.append(pre);w.print();});
for(const source of SOURCES){const el=document.createElement('article');el.className='source';const p=document.createElement('div');p.className='publisher';p.textContent=source.name;const h=document.createElement('h3');h.textContent=source.title;const desc=document.createElement('p');desc.textContent=source.detail;const a=document.createElement('a');a.textContent='Read original source';a.href=source.url;a.target='_blank';a.rel='noopener';el.append(p,h,desc,a);by('sources').append(el)}
document.querySelectorAll('.nav-link').forEach(a=>a.addEventListener('click',()=>{document.querySelectorAll('.nav-link').forEach(b=>b.classList.remove('active'));a.classList.add('active')}));
fill(state);render(state);inputValid();if(saved)by('save-state').textContent='Saved on this device';
