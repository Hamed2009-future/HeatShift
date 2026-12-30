// NWS heat-index method. Heat index describes shaded, light-wind conditions.
// It is NOT a safety clearance or a substitute for on-site WBGT or local policy.
export const F = c => c * 9 / 5 + 32;
export const C = f => (f - 32) * 5 / 9;
export const LIMITS = Object.freeze({minTemp:20,maxTemp:40,minRH:20,maxRH:90});
export const SOURCES = [
  {id:'nws',name:'National Weather Service',title:'Heat index equation & limitations',url:'https://www.weather.gov/ctp/heat',detail:'Rothfusz regression, low- and high-humidity adjustments and shaded-condition limitations.'},
  {id:'wbgt',name:'National Weather Service',title:'Wet Bulb Globe Temperature (WBGT)',url:'https://www.weather.gov/mpx/wbgt',detail:'WBGT accounts for sun, wind and other conditions that heat index does not.'},
  {id:'who',name:'World Health Organization',title:'Heat and health',url:'https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health',detail:'Global heat-health burden and the importance of preparedness.'},
  {id:'cdc',name:'Centers for Disease Control and Prevention',title:'Heat and athletes',url:'https://www.cdc.gov/heat-health/risk-factors/heat-and-athletes.html',detail:'Cooler scheduling, water access, pacing, monitoring and stopping activity if unwell.'},
  {id:'unicef',name:'UNICEF',title:'Protecting children from heat stress (technical note, 2023)',url:'https://www.unicef.org/media/139926/file/Protecting-children-from-heat-stress-A-technical-note-2023.pdf',detail:'Adjust play times, provide shade and cooling, and prepare teachers and school infrastructure.'}
];
export const DEMO = Object.freeze({
  event:'School sports practice',students:32,duration:45,activity:'vigorous',
  timeA:'12:30',timeB:'08:00',tempA:37,rhA:55,tempB:29,rhB:55,
  settingA:'unshaded',settingB:'shaded',minutesA:45,minutesB:25,
  water:true,shade:false,cooling:true,alert:'unknown'
});
export function heatIndex(tempC,rh){
  if(typeof tempC!=='number'||typeof rh!=='number'||!Number.isFinite(tempC)||!Number.isFinite(rh)||
    tempC<LIMITS.minTemp||tempC>LIMITS.maxTemp||rh<LIMITS.minRH||rh>LIMITS.maxRH)
      return {valid:false,reason:'Enter an air temperature of 20–40°C and relative humidity of 20–90%.'};
  const t=F(tempC),r=rh;
  const simple=.5*(t+61+(t-68)*1.2+r*.094);
  let h=(simple+t)/2;
  if(h>=80){
    h=-42.379+2.04901523*t+10.14333127*r-.22475541*t*r-.00683783*t*t-.05481717*r*r+.00122874*t*t*r+.00085282*t*r*r-.00000199*t*t*r*r;
    if(r<13&&t>=80&&t<=112)h-=((13-r)/4)*Math.sqrt((17-Math.abs(t-95))/17);
    if(r>85&&t>=80&&t<=87)h+=((r-85)/10)*((87-t)/5);
  }
  // The NWS explicitly warns against regression extrapolation. The UI limits the
  // input domain and suppresses extremely high estimates rather than displaying
  // misleading numerical precision. This display cap is a prototype safeguard.
  if(h>140)return {valid:false,extreme:true,reason:'Very high modeled heat index; outside this prototype’s numeric display range. Check official warnings and on-site assessment.'};
  const category=h>=125?'extreme':h>=103?'danger':h>=90?'high':h>=80?'caution':'below';
  return {valid:true,c:C(h),f:h,category};
}
export const CATEGORIES={
  below:{label:'Below 80°F chart threshold',short:'Below threshold',tone:'low',detail:'Not a safety clearance. Sun, humidity, activity, wind, local policy and individual susceptibility still matter.'},
  caution:{label:'Caution',short:'Caution',tone:'caution',detail:'Prolonged heat exposure or physical activity can lead to fatigue.'},
  high:{label:'Extreme caution',short:'Extreme caution',tone:'high',detail:'Prolonged activity or exposure may cause heat illness.'},
  danger:{label:'Danger',short:'Danger',tone:'danger',detail:'Heat illness is a serious concern with prolonged exposure or activity.'},
  extreme:{label:'Extreme danger',short:'Extreme danger',tone:'extreme',detail:'Severe heat stress is a major concern. Consult local alerts and on-site procedures.'}
};
export function sanitize(raw){
  const n=(v,min,max,fallback)=>Number.isFinite(Number(v))&&String(v).trim()!==''?Math.min(max,Math.max(min,Number(v))):fallback;
  const str=(v,fallback,max)=>typeof v==='string'?v.trim().slice(0,max)||fallback:fallback;
  const one=(v,options,fallback)=>options.includes(v)?v:fallback;
  const time=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)?t:'';
  let duration=Math.round(n(raw.duration,5,180,DEMO.duration));
  return {
    event:str(raw.event,DEMO.event,70),students:Math.round(n(raw.students,1,300,DEMO.students)),duration,
    activity:one(raw.activity,['light','moderate','vigorous'],DEMO.activity),
    timeA:time(raw.timeA)||DEMO.timeA,timeB:time(raw.timeB)||DEMO.timeB,
    tempA:n(raw.tempA,20,40,DEMO.tempA),tempB:n(raw.tempB,20,40,DEMO.tempB),
    rhA:n(raw.rhA,20,90,DEMO.rhA),rhB:n(raw.rhB,20,90,DEMO.rhB),
    settingA:one(raw.settingA,['unshaded','shaded','indoor'],DEMO.settingA),settingB:one(raw.settingB,['unshaded','shaded','indoor'],DEMO.settingB),
    minutesA:Math.round(n(raw.minutesA,0,duration,Math.min(duration,DEMO.minutesA))),
    minutesB:Math.round(n(raw.minutesB,0,duration,Math.min(duration,DEMO.minutesB))),
    water:raw.water===true,shade:raw.shade===true,cooling:raw.cooling===true,
    alert:one(raw.alert,['unknown','active','checked'],DEMO.alert)
  };
}
export function analyze(s){
  const a=heatIndex(s.tempA,s.rhA),b=heatIndex(s.tempB,s.rhB);
  const outdoorA=s.settingA==='indoor'?0:s.minutesA,outdoorB=s.settingB==='indoor'?0:s.minutesB;
  const minutesSaved=outdoorA-outdoorB;
  return {a,b,outdoorA,outdoorB,minutesSaved,personMinutes:minutesSaved*s.students,
    difference:a.valid&&b.valid?a.c-b.c:null,
    blockers:[
      ...(s.alert==='active'?['An official heat alert is active. Follow local policy before considering outdoor activity.']:s.alert==='unknown'?['Check current local weather warnings and school heat policy.']:[]),
      ...(!s.water?['Arrange accessible drinking water before the activity.']:[]),
      ...(!s.shade?['Confirm reliable shade or a cooler rest location.']:[]),
      ...(!s.cooling?['Confirm access to a cooled indoor backup and a trained adult.']:[]),
      ...(s.activity==='vigorous'||s.settingA==='unshaded'||s.settingB==='unshaded'?['For vigorous activity or direct sun, assess on-site WBGT and follow applicable school procedures.']:[])
    ]};
}
export function planText(s,r){
  const fmt=h=>h.valid?`${h.c.toFixed(1)} °C (${CATEGORIES[h.category].short})`:h.reason;
  return [
    'HEATSHIFT — DRAFT ACTIVITY REVIEW', 'Illustrative planning record; not medical advice or clearance.',
    `Activity: ${s.event} | ${s.students} participants | ${s.duration} min | ${s.activity} exertion`,
    `Plan A ${s.timeA}: ${s.tempA}°C, ${s.rhA}% RH, shade heat index: ${fmt(r.a)}, planned outdoor time: ${r.outdoorA} min, setting: ${s.settingA}.`,
    `Plan B ${s.timeB}: ${s.tempB}°C, ${s.rhB}% RH, shade heat index: ${fmt(r.b)}, planned outdoor time: ${r.outdoorB} min, setting: ${s.settingB}.`,
    `Outdoor participant-minutes difference (A minus B): ${r.personMinutes}. This is an exposure proxy, not an estimate of health outcomes.`,
    'Before approving any activity:',...r.blockers.map(x=>'- '+x),
    '- Recheck conditions at the venue; follow official warnings and school policy.',
    '- Arrange monitoring, rest and cooling. Stop activity and seek appropriate help if participants feel unwell.',
    'Sources:',...SOURCES.map(x=>x.name+' — '+x.url)
  ].join('\n');
}
