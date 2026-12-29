/* 日期、课表与记录计算：无浏览器依赖。 */
(function (root) {
  'use strict';
  const DAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const STAGES = {
    prep: '日常活动', adapt: '适应期', base: '基础期', recompose: '重组期', shape: '塑形期'
  };
  const PHASES = {...STAGES, restart:'旧版重启', build:'旧版建量', advanced:'旧版进阶'};
  // 旧课表只用于识别 v1 快照和旧版调日键，不再作为新日程选项。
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
  const fullBody = {
    fullA: {name:'全身 A · 蹲与推拉',kind:'strength',items:[['squat',1,'6–8'],['pushup',1,'5–8'],['row',1,'6–8'],['deadbug',1,'4–6/侧']]},
    fullB: {name:'全身 B · 髋与稳定',kind:'strength',items:[['rdl',1,'5–6/侧'],['row',1,'6–8'],['pushup',1,'5–8'],['birddog',1,'4–6/侧']]},
    easy: {name:'轻松步行',kind:'walk',items:[]},
    off: {name:'休息与恢复',kind:'rest',items:[]}
  };
  Object.assign(PLANS,fullBody);
  const weeks = {
    prep: ['easy','off','easy','off','easy','easy','off'],
    adapt:['fullA','easy','off','fullB','off','easy','off'],
    base: ['fullA','easy','fullB','off','fullA','easy','off'],
    recompose:['fullA','easy','fullB','off','fullA','easy','off'],
    shape:['fullA','easy','fullB','off','fullA','easy','off']
  };
  function formatTime(seconds) { const t=Math.max(0,Math.round(Number(seconds)*10)||0);return `${Math.floor(t/600)}:${String(Math.floor(t/10)%60).padStart(2,'0')}${t%10?'.'+t%10:''}`; }
  function iso(date) { return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-'); }
  function validDate(s) { if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false; const d=new Date(s+'T12:00:00'); return !isNaN(d)&&iso(d)===s; }
  function date(s) { if(!validDate(s))throw new Error('无效日期');return new Date(s+'T12:00:00'); }
  function addDays(s,n) { const d=date(s);d.setDate(d.getDate()+n);return iso(d); }
  function week(s) { const dow=date(s).getDay(); const monday=addDays(s,-((dow+6)%7));return Array.from({length:7},(_,i)=>addDays(monday,i)); }
  function activePhase(state){
    const {phase,confirmed}=state.prefs;
    return confirmed && Object.hasOwn(STAGES,phase) ? phase : 'prep';
  }
  function options(phase,s){
    const scheduled=Object.hasOwn(weeks,phase) && (!s||weeks[phase][(date(s).getDay()+6)%7].startsWith('full'));
    return scheduled&&phase!=='prep'?Object.keys(fullBody):['easy','off'];
  }
  function plan(s,phase='prep',override='') {
    if(!Object.hasOwn(STAGES,phase))phase='prep';
    const dow=(date(s).getDay()+6)%7;
    let key=weeks[phase][dow];
    // 用本地日历日期转 UTC 日序，避免夏令时使周轮换错位。
    if(!['prep','adapt'].includes(phase) && key.startsWith('full') && Math.floor((Date.parse(week(s)[0])-Date.UTC(2026,11,28))/604800000)%2)key=key==='fullA'?'fullB':'fullA';
    if(options(phase,s).includes(override))key=override;
    const p=fullBody[key];
    const items=p.items.map(([id,sets,reps],i)=>({id,sets:phase==='shape'&&i<2?3:['recompose','shape'].includes(phase)?2:sets,reps}));
    return {key,name:p.name,kind:p.kind,minutes:'',phase,items};
  }
  function fresh() { return {version:1,prefs:{phase:'prep',confirmed:false},days:{}}; }
  const BACKUP_LIMIT = 5 * 1024 * 1024;
  const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function fields(value, allowed) { return object(value) && Object.keys(value).every(k => allowed.includes(k)); }
  function parse(text) {
    const x=JSON.parse(text, (key,value)=>{if(['__proto__','constructor','prototype'].includes(key))throw new Error('记录包含不安全字段');return value;});
    if(!fields(x,['version','prefs','days','exportedAt'])||x.version!==1||!fields(x.prefs,['phase','confirmed','reward','fun','goal'])||!Object.hasOwn(PHASES,x.prefs.phase)||typeof x.prefs.confirmed!=='boolean'||!object(x.days))throw new Error('记录格式无法识别');
    const short=v=>typeof v==='string'&&v.trim().length>0&&v.length<=36;
    for(const k of ['reward','fun'])if(x.prefs[k]!==undefined&&!short(x.prefs[k]))throw new Error('偏好文字损坏');
    if(x.prefs.goal!==undefined&&![1,2,3,4,5,6,7].includes(x.prefs.goal))throw new Error('每周目标损坏');
    if(x.exportedAt!==undefined&&(typeof x.exportedAt!=='string'||x.exportedAt.length>40||!Number.isFinite(Date.parse(x.exportedAt))))throw new Error('备份日期损坏');
    const known=new Set(Object.values(PLANS).flatMap(p=>p.items.map(i=>i[0])));
    for(const [k,v] of Object.entries(x.days)){
      if(!validDate(k)||!fields(v,['weight','waist','sleep','sleepQuality','recoveryMin','recovery','night','activity','rpe','notes','symptoms','checks','meals','diet','override','weak','rounds','snapshot','exercises','updatedAt','mood','step','gift','swaps']))throw new Error('日期记录损坏');
      for(const [n,min,max] of [['weight',20,400],['waist',30,250],['sleep',0,24],['recoveryMin',0,1440],['activity',0,300],['rpe',1,10]])if(v[n]!==undefined&&v[n]!==''&&(!['string','number'].includes(typeof v[n])||!String(v[n]).trim()||!Number.isFinite(Number(v[n]))||Number(v[n])<min||Number(v[n])>max))throw new Error('测量记录损坏');
      for(const [n,max] of [['notes',2000],['symptoms',100],['updatedAt',40]])if(v[n]!==undefined&&(typeof v[n]!=='string'||v[n].length>max))throw new Error('文字记录损坏');
      for(const name of ['checks','meals'])if(v[name]!==undefined&&(!object(v[name])||Object.values(v[name]).some(b=>typeof b!=='boolean')))throw new Error('勾选记录损坏');
      for(const [key,allowed] of Object.entries({sleepQuality:['好','一般','差'],night:['无','有'],recovery:['已恢复','仍疲劳','比平时慢']})){
        if(v[key]!==undefined&&v[key]!==''&&!allowed.includes(v[key]))throw new Error('恢复记录损坏');
      }
      if(v.mood!==undefined&&!['low','ok','great','stop'].includes(v.mood))throw new Error('今日状态损坏');
      if(v.step!==undefined&&(!fields(v.step,['task','points'])||!['meal','pause','sleep','walk','rest','listen'].includes(v.step.task)||![5,10].includes(v.step.points)))throw new Error('小事记录损坏');
      if(v.gift!==undefined&&!short(v.gift))throw new Error('奖励记录损坏');
      if(v.swaps!==undefined&&(!fields(v.swaps,['breakfast','lunch','dinner'])||Object.values(v.swaps).some(x=>!['quick','out'].includes(x))))throw new Error('换餐记录损坏');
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
    // 本机设置优先，首次恢复阶段时也不覆盖已经自定义的目标与奖励。
    if(restorePrefs)local.prefs={...incoming.prefs,...local.prefs,phase:incoming.prefs.phase,confirmed:incoming.prefs.confirmed};
    for(const d of added)local.days[d]=incoming.days[d];
    delete local.exportedAt;
    return {state:local,total:dates.length,added:added.length,skipped:dates.length-added.length,first:dates[0]||'',last:dates.at(-1)||'',restorePrefs};
  }
  function effective(s,state) {
    const r=state.days[s];
    if(r?.snapshot)return r.snapshot;
    const phase=activePhase(state),p=plan(s,phase,r?.override);
    // 从周四训练的适应期切到周五训练的基础期时，不能连续安排力量课。
    if(p.kind==='strength'&&setsDone(state.days[addDays(s,-1)]))return plan(s,phase,'off');
    return p;
  }
  function meanWeight(state,end) { const start=addDays(end,-6);const values=Object.entries(state.days).filter(([d,r])=>d>=start&&d<=end&&r.weight!==''&&Number(r.weight)>0).map(([,r])=>Number(r.weight));return {count:values.length,value:values.length?values.reduce((a,b)=>a+b,0)/values.length:null}; }
  function setsDone(r) { return Object.values(r?.exercises||{}).reduce((n,e)=>n+Object.values(e.sets||{}).filter(s=>s.done).length,0); }
  function summary(state,end){
    const rows=Array.from({length:7},(_,i)=>state.days[addDays(end,-i)]||{});
    const avg=k=>{const values=rows.map(r=>r[k]).filter(v=>v!==undefined&&v!=='').map(Number);
      return {count:values.length,value:values.length?values.reduce((a,b)=>a+b,0)/values.length:null};};
    return {weight:avg('weight'),waist:avg('waist'),sleep:avg('sleep'),recoveryMin:avg('recoveryMin'),
      sets:rows.reduce((n,r)=>n+setsDone(r),0),days:rows.filter(r=>setsDone(r)>0||Number(r.activity)>0).length,
      symptoms:rows.filter(r=>r.mood==='stop'||r.night==='有'||(r.symptoms&&r.symptoms!=='无异常')).length,
      fatigue:rows[0].mood==='low'||(avg('sleep').value??7)<7||rows[0].sleepQuality==='差'||
        (rows[0].sleep!==undefined&&rows[0].sleep!==''&&Number(rows[0].sleep)<7)||
        rows.some(r=>Number(r.rpe)>=8||['仍疲劳','比平时慢'].includes(r.recovery))};
  }
  // 复盘只提供保守提示；不根据日期、呼吸分钟数或完成组数自动换阶段。
  function review(state,end){
    const phase=activePhase(state),stats=summary(state,end);
    const hold=text=>({advance:false,text});
    if(stats.symptoms)return hold('近期记录了不舒服、夜间呼吸症状或活动不适。暂停加量，按行动计划处理并联系医生评估。');
    if(stats.fatigue)return hold('近期有睡眠不足、恢复变慢或用力偏高的记录。先休息或减量。');
    if(phase==='prep')return {advance:true,text:'只做无症状的日常活动。完成医疗评估、确认可练并明确应对方案后，再手动进入适应期。'};
    if(phase==='shape')return hold('保持当前阶段。若动作稳定、恢复良好，一次只微调一个变量。');
    const sessions=Array.from({length:14},(_,i)=>state.days[addDays(end,-i)])
      .filter(r=>r?.snapshot?.phase===phase&&r.snapshot.kind==='strength'&&setsDone(r)>0).slice(0,2);
    if(sessions.length<2||sessions.some(r=>!['fullA','fullB'].includes(r.snapshot.key)||r.snapshot.items.length!==4||
        !r.snapshot.items.every(i=>Array.from({length:i.sets},(_,j)=>r.exercises?.[i.id]?.sets?.[j]).every(set=>set?.done&&set.value?.trim()))
        ||!r.sleep||Number(r.sleep)<7||!['好','一般'].includes(r.sleepQuality)||r.night!=='无'||r.symptoms!=='无异常'||r.recovery!=='已恢复'
        ||!r.rpe||Number(r.rpe)>7||r.recoveryMin===undefined||r.recoveryMin===''))
      return hold('先维持。对照近14天本阶段最近两次力量课：各组有实际次数且已勾选，用力≤7、睡眠≥7小时且质量不差，无不适、已恢复且记录了恢复分钟；不为升级补练。');
    return {advance:true,text:'可复核下一阶段。请比较同版本动作的次数、控制和呼吸恢复时间；表现下降或仍有不适就维持或退阶。'};
  }
  // 一天一份经验。从原始记录推导，勾选、撤销、换任务和重复导入不会叠加。
  function logged(r){
    return r?.checks?.activity||Number(r?.activity)>0||setsDone(r)>0||['breakfast','lunch','dinner'].some(k=>r?.meals?.[k]);
  }
  function points(r){return logged(r)?10:r?.step?.points||0;}
  function progress(state,end){
    const dates=Object.keys(state.days).filter(s=>s<=end).sort();
    const earned=dates.filter(s=>points(state.days[s]));
    const claimed=dates.filter(s=>state.days[s].gift);
    const xp=earned.reduce((n,s)=>n+points(state.days[s]),0);
    const weekDays=week(end).filter(s=>s<=end&&points(state.days[s]));
    return {xp,earned,claimed,weekDays,level:1+Math.floor(xp/50),balance:Math.max(0,xp-30*claimed.length),
      canClaim:xp>=30*(claimed.length+1)&&!state.days[end]?.gift};
  }
  function suggestions(state,end,hour){
    const mood=state.days[end]?.mood, stats=summary(state,end);
    if(stats.symptoms||mood==='stop')return ['rest'];
    const prev=addDays(end,-1);
    const quiet=progress(state,prev).earned.filter(s=>s>=addDays(end,-7)).length<2;
    if(stats.fatigue||mood==='low')return ['pause','rest','sleep','listen'];
    const p=effective(end,state);
    const walk=p.key==='easy'&&activePhase(state)===p.phase&&mood==='great';
    const first=hour>=21?'sleep':walk?'walk':quiet&&hour>=11?'pause':'meal';
    return [...new Set([first,'meal','pause','listen','sleep','rest',...(walk?['walk']:[])])];
  }
  const api={points,logged,progress,suggestions,STAGES,activePhase,options,review,summary,DAYS,PHASES,PLANS,formatTime,iso,validDate,date,addDays,week,plan,fresh,parse,BACKUP_LIMIT,readBackup,mergeBackup,effective,meanWeight,setsDone};
  root.FitnessCore=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
