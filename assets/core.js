/* 日期、课表与记录计算：无浏览器依赖。 */
(function (root) {
  'use strict';
  const DAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const PHASES = { restart: '重启 · 第1–2周参考', build: '建量 · 第3–6周参考', advanced: '进阶 · 第7周起参考' };
  const PLANS = {
    mon: { name: '推 · 胸肩三头', kind: 'strength', items: [['pushup',4,'8–12'],['press',4,'10–12'],['lateral',3,'12–15'],['triceps',3,'12–15'],['plank',3,'40–60秒']] },
    tue: { name: '拉 · 背二头', kind: 'strength', items: [['row',4,'10–12'],['pulldown',4,'10–12'],['facepull',3,'15'],['curl',3,'12–15'],['deadbug',3,'10/侧']] },
    wed: { name: '有氧与恢复', kind: 'walk', minutes: '30–40', items: [] },
    thu: { name: '腿臀 · 稳定与控制', kind: 'strength', items: [['squat',4,'12–15'],['split',3,'8–10/腿'],['rdl',3,'10/腿'],['sidewalk',3,'15/方向'],['calf',3,'15–20']] },
    fri: { name: '全身循环', kind: 'circuit', items: [['squat',3,'12'],['pushup',3,'10'],['row',3,'12'],['lunge',3,'10/腿'],['climber',3,'20'],['highknees',3,'30秒']] },
    sat: { name: '补弱与核心', kind: 'core', items: [['crunch',3,'15'],['legraise',3,'12'],['twist',3,'20'],['birddog',3,'8/侧']] },
    walk: { name: '轻松快走与恢复', kind: 'walk', minutes: '30–40', items: [] },
    rest: { name: '休息与恢复', kind: 'rest', minutes: '20–30', items: [] }
  };
  const LATER = new Set(['lateral','triceps','curl','sidewalk','calf']);
  function formatTime(seconds) { const t=Math.max(0,Math.round(Number(seconds)*10)||0);return `${Math.floor(t/600)}:${String(Math.floor(t/10)%60).padStart(2,'0')}${t%10?'.'+t%10:''}`; }
  function iso(date) { return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'); }
  function validDate(s) { if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false; const d=new Date(s+'T12:00:00'); return !isNaN(d)&&iso(d)===s; }
  function date(s) { if(!validDate(s))throw new Error('无效日期');return new Date(s+'T12:00:00'); }
  function addDays(s,n) { const d=date(s);d.setDate(d.getDate()+n);return iso(d); }
  function week(s) { const dow=date(s).getDay(); const monday=addDays(s,-((dow+6)%7));return Array.from({length:7},(_,i)=>addDays(monday,i)); }
  function defaultKey(s,phase) { const d=date(s).getDay();if(phase==='restart'&&[3,6].includes(d))return 'walk';if(phase==='restart'&&d===5)return 'rest';return ['rest','mon','tue','wed','thu','fri','sat'][d]; }
  function plan(s,phase='restart',override='') { if(!PHASES[phase])phase='restart';const key=PLANS[override]?override:defaultKey(s,phase); const p=PLANS[key];return {key,name:p.name,kind:p.kind,minutes:p.minutes||'',phase,items:p.items.filter(i=>phase!=='restart'||!LATER.has(i[0])).map(i=>({id:i[0],sets:i[1],reps:i[2]}))}; }
  function fresh() { return {version:1,prefs:{phase:'restart',confirmed:false},days:{}}; }
  const BACKUP_LIMIT = 5 * 1024 * 1024;
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function fields(value, allowed) { return object(value) && Object.keys(value).every(k => allowed.includes(k)); }
  function parse(text) {
    const x=JSON.parse(text, (key,value)=>{if(['__proto__','constructor','prototype'].includes(key))throw new Error('记录包含不安全字段');return value;});
    if(!fields(x,['version','prefs','days','exportedAt'])||x.version!==1||!fields(x.prefs,['phase','confirmed'])||!Object.hasOwn(PHASES,x.prefs.phase)||typeof x.prefs.confirmed!=='boolean'||!object(x.days))throw new Error('记录格式无法识别');
    if(x.exportedAt!==undefined&&(typeof x.exportedAt!=='string'||x.exportedAt.length>40||!Number.isFinite(Date.parse(x.exportedAt))))throw new Error('备份日期损坏');
    const known=new Set(Object.values(PLANS).flatMap(p=>p.items.map(i=>i[0])));
    for(const [k,v] of Object.entries(x.days)){
      if(!validDate(k)||!fields(v,['weight','waist','sleep','activity','rpe','notes','symptoms','checks','meals','diet','override','weak','rounds','snapshot','exercises','updatedAt']))throw new Error('日期记录损坏');
      for(const [n,min,max] of [['weight',20,400],['waist',30,250],['sleep',0,24],['activity',0,300],['rpe',1,10]])if(v[n]!==undefined&&v[n]!==''&&(!['string','number'].includes(typeof v[n])||!Number.isFinite(Number(v[n]))||Number(v[n])<min||Number(v[n])>max))throw new Error('测量记录损坏');
      for(const [n,max] of [['notes',2000],['symptoms',100],['updatedAt',40]])if(v[n]!==undefined&&(typeof v[n]!=='string'||v[n].length>max))throw new Error('文字记录损坏');
      for(const name of ['checks','meals'])if(v[name]!==undefined&&(!object(v[name])||Object.values(v[name]).some(b=>typeof b!=='boolean')))throw new Error('勾选记录损坏');
      if(v.diet!==undefined&&!['train','rest'].includes(v.diet))throw new Error('饮食模板损坏');
      if(v.override!==undefined&&v.override!==''&&!Object.hasOwn(PLANS,v.override))throw new Error('日程损坏');
      if(v.weak!==undefined&&(!Array.isArray(v.weak)||v.weak.length!==2||v.weak.some(id=>id!==''&&!['pushup','press','lateral','triceps','row','pulldown','facepull','curl'].includes(id))||(v.weak[0]&&v.weak[0]===v.weak[1])))throw new Error('弱项选择损坏');
      if(v.rounds!==undefined&&![3,4].includes(v.rounds))throw new Error('轮数记录损坏');
      if(v.snapshot!==undefined){const p=v.snapshot;if(!fields(p,['key','phase','kind','name','minutes','items'])||!Object.hasOwn(PLANS,p.key)||!Object.hasOwn(PHASES,p.phase)||p.kind!==PLANS[p.key].kind||typeof p.name!=='string'||p.name.length>100||typeof p.minutes!=='string'||p.minutes.length>24||!Array.isArray(p.items)||p.items.length>8||new Set(p.items.map(i=>i?.id)).size!==p.items.length||p.items.some(i=>!fields(i,['id','sets','reps'])||!known.has(i.id)||!Number.isInteger(i.sets)||i.sets<1||i.sets>4||typeof i.reps!=='string'||i.reps.length>100))throw new Error('课表快照损坏');}
      if(v.exercises!==undefined){if(!object(v.exercises))throw new Error('动作记录损坏');for(const [id,e] of Object.entries(v.exercises)){if(!known.has(id)||!fields(e,['load','sets'])||(e.load!==undefined&&(typeof e.load!=='string'||e.load.length>100))||!object(e.sets))throw new Error('动作记录损坏');for(const [n,set] of Object.entries(e.sets))if(!/^[0-3]$/.test(n)||!fields(set,['value','done'])||(set.value!==undefined&&(typeof set.value!=='string'||set.value.length>24))||(set.done!==undefined&&typeof set.done!=='boolean'))throw new Error('组数记录损坏');}}
    }
    return x;
  }
  function readBackup(text) {
    if(typeof text!=='string'||new TextEncoder().encode(text).length>BACKUP_LIMIT)throw new Error('备份不能超过5MB');
    return parse(text.replace(/^\uFEFF/,''));
  }
  function mergeBackup(current, backup) {
    const local=parse(JSON.stringify(current)), incoming=parse(JSON.stringify(backup));
    const dates=Object.keys(incoming.days).sort(), added=dates.filter(d=>!Object.hasOwn(local.days,d));
    const restorePrefs=Object.keys(local.days).length===0&&!local.prefs.confirmed;
    if(restorePrefs)local.prefs=incoming.prefs;
    for(const d of added)local.days[d]=incoming.days[d];
    delete local.exportedAt;
    return {state:local,total:dates.length,added:added.length,skipped:dates.length-added.length,first:dates[0]||'',last:dates.at(-1)||'',restorePrefs};
  }
  function effective(s,state) { const r=state.days[s];return r?.snapshot||plan(s,state.prefs.phase,r?.override); }
  function meanWeight(state,end) { const start=addDays(end,-6);const values=Object.entries(state.days).filter(([d,r])=>d>=start&&d<=end&&r.weight!==''&&Number(r.weight)>0).map(([,r])=>Number(r.weight));return {count:values.length,value:values.length?values.reduce((a,b)=>a+b,0)/values.length:null}; }
  function setsDone(r) { return Object.values(r?.exercises||{}).reduce((n,e)=>n+Object.values(e.sets||{}).filter(s=>s.done).length,0); }
  const api={DAYS,PHASES,PLANS,formatTime,iso,validDate,date,addDays,week,plan,fresh,parse,BACKUP_LIMIT,readBackup,mergeBackup,effective,meanWeight,setsDone};
  root.FitnessCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
