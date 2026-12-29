/* 本地日程应用；不发送或同步健康记录。 */
(() => {
'use strict';
const C=window.FitnessCore,D=window.FITNESS_DATA,KEY='fitness-daily-v1';
const $=s=>document.querySelector(s), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>C.iso(new Date()), fmt=s=>{const d=C.date(s);return `${d.getMonth()+1}月${d.getDate()}日 · ${C.DAYS[d.getDay()]}`;};
const source=i=>`<a class="source-link" href="${D.sources[i].url}" target="_blank" rel="noopener noreferrer">${D.sources[i].title} ↗</a>`;
const link=(href,text)=>`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
let state=C.fresh(),blocked=false,rawBackup='',view='daily',selected=today(),search='',filter='all',noticeId,storedRaw=null,pendingImport=null,importToken=0;
try { const raw=localStorage.getItem(KEY);storedRaw=raw;if(raw){rawBackup=raw;state=C.parse(raw);} } catch(e){blocked=true;}
function notify(text){$('#notice').textContent=text;clearTimeout(noticeId);noticeId=setTimeout(()=>$('#notice').textContent='',3500);}
function warning(){const e=$('#storage-warning');e.hidden=!blocked;if(blocked)e.innerHTML='本地保存不可用，或旧记录无法读取。为保护旧记录，未覆盖原数据；当前修改只在本次页面中。请先导出。<button data-action="export">导出当前记录</button>'+(rawBackup?'<button data-action="export-raw">导出原始备份</button>':'');}
function persist(){if(blocked){warning();return false;}try{const raw=JSON.stringify(state);localStorage.setItem(KEY,raw);storedRaw=raw;return true;}catch(e){blocked=true;warning();return false;}}
function day(){if(!state.days[selected])state.days[selected]={};return state.days[selected];}
function record(){return state.days[selected]||{};}
const getPlan=(s=selected)=>C.effective(s,state);
const M=window.FitnessMenu;
const stage=()=>C.activePhase(state);
const historical=p=>p.phase!==stage()||!C.options(p.phase).includes(p.key);
const dayOptions=s=>C.options(C.setsDone(state.days[C.addDays(s,-1)])?'prep':stage(),s);
function freeze(){const r=day();if(!r.snapshot)r.snapshot=JSON.parse(JSON.stringify(getPlan()));return r;}
function phaseLabel(p){return C.PHASES[p.phase]||C.PHASES.restart;}
function route(target,s){const h=`#${target}${s?'?date='+encodeURIComponent(s):''}`;if(location.hash===h)render();else location.hash=h;}
function readRoute(){const [part,qs='']=location.hash.slice(1).split('?');view=['daily','growth','buddy','explore','me','today','week','library','records'].includes(part)?part:'daily';const params=new URLSearchParams(qs);selected=C.validDate(params.get('date'))?params.get('date'):today();if(view==='library'&&D.exercises[params.get('exercise')]){search=D.exercises[params.get('exercise')].title;filter='all';}render();const section=params.get('section');if(view==='today'&&['meals','recovery'].includes(section))requestAnimationFrame(()=>document.getElementById(section)?.scrollIntoView());}
function dateControls(){return `<div class="date-controls"><button data-action="previous-day" aria-label="前一天">←</button><label><span class="small muted">日期 </span><input id="chosen-date" type="date" value="${selected}" aria-label="查看日期"></label><button data-action="next-day" aria-label="后一天">→</button><button data-action="today">回今天</button></div>`;}
function heading(title,sub){return `<div class="page-heading row"><div><div class="eyebrow">训练手账 / 每天一步</div><h1>${title}</h1>${sub?`<p class="small muted" style="margin-top:9px">${sub}</p>`:''}</div>${dateControls()}</div>`;}
function strip(){return `<div class="week-strip" aria-label="按天查看">${C.week(selected).map(s=>{const d=C.date(s),p=getPlan(s);return `<button data-action="date" data-date="${s}" class="day-button ${s===today()?'is-today':''}" aria-pressed="${s===selected}"><span>${C.DAYS[d.getDay()]}</span><strong>${d.getDate()}</strong><small>${historical(p)?'回看':s===today()?'今天':p.kind==='strength'?'力量':p.kind==='walk'?'步行':p.kind==='rest'?'休息':p.kind==='circuit'?'循环':'核心'}</small></button>`;}).join('')}</div>`;}
function section(id,n,title,content,aside=''){return `<section class="section" id="${id}"><div class="section-heading"><h2><span class="step-no">${n}</span>${title}</h2>${aside}</div>${content}</section>`;}
function check(key,title,desc=''){return `<label class="check-row"><input type="checkbox" data-check="${key}" ${record().checks?.[key]?'checked':''}><span><strong>${title}</strong>${desc?`<small>${desc}</small>`:''}</span></label>`;}
function warmup(full=false){return `<div class="panel"><p class="small muted">一般参考流程，预留12–15分钟，可按耐受延长；微汗、鼻呼吸都不作为开练门槛。训练不适时停止，哮喘以个人行动计划为准。</p><ol class="steps"><li><strong>从轻松走到原地踏步 <span class="time">3–5分钟</span></strong><p>双脚轮流抬起、手臂自然摆动，逐渐提速；从轻松强度开始，不必原地跑或跳。</p></li><li><strong>脚跟点地＋轻柔抬膝 <span class="time">约2分钟</span></strong><p>交替脚跟向前点地约1分钟；再缓慢交替抬膝30–60秒，保持平衡，不追求抬高。</p></li><li><strong>肩绕环＋小幅屈膝 <span class="time">约2分钟</span></strong><p>肩向前5次、向后5次，重复一轮；双脚约肩宽，轻微屈膝10次，动作小而稳。</p></li><li><strong>排练今天第一个动作 <span class="time">余下时间</span></strong><p>做1–2组空手或很轻阻力的预备动作；重点检查平衡、幅度与固定点，不计入正式组。</p></li></ol>${source(0)}${full?'':check('warmup','已完成适合今天状态的热身','时间不够时减少主项，不压缩必要准备；没有“必须打满”的要求。')}</div>`;}
function stretch(full=false){return `<div class="panel"><p class="small muted">先轻松走动到呼吸逐渐平稳，再选下面舒适的动作；收尾可预留约5分钟。每个动作轻拉15–20秒/侧，不弹震、不屏气；疼痛就停止。</p><ol class="steps"><li><strong>小腿拉伸 <span class="time">15–20秒/侧</span></strong><p>扶墙，前腿屈膝、后腿伸直，后脚跟朝地面，双脚朝前。</p></li><li><strong>大腿后侧 <span class="time">15–20秒/侧</span></strong><p>仰卧，一腿屈膝踩地，双手扶另一腿膝后/大腿后侧，轻轻向身体靠近，膝可微屈。</p></li><li><strong>臀部拉伸 <span class="time">15–20秒/侧</span></strong><p>仰卧，把一侧脚踝搭在另一大腿上，双手扶下方大腿后侧，轻轻向胸口靠近。</p></li><li><strong>大腿前侧 <span class="time">15–20秒/侧</span></strong><p>侧卧，轻扶上侧脚背向臀部靠近，两膝接近，腰不后弓；够不到就跳过，不硬拉脚。</p></li></ol><p class="section-note">上肢训练后可轻柔活动肩部；不强扳关节，不把拉伸当作消除所有酸痛的保证。有伤病时先确认适用动作。</p>${source(1)}${full?'':check('cooldown','已完成舒适范围内的收尾','没有拉满全部动作也可以记录当天训练。')}</div>`;}
function teaching(e){const hasFrames=!!e.keyframes,isBase=e.group==='base';let html=`<details class="teach"><summary>展开动作教学${hasFrames?' · 含真实关键帧双图':isBase?' · 说明/跟练视频':' · 文字＋视频（暂无关键帧）'}</summary>`;if(hasFrames){html+=`<div class="frames">${e.keyframes.frames.map((f,i)=>`<figure><a href="${f.src}" data-image="${esc(e.id)}" data-frame="${i}" aria-label="放大${esc(e.title)}：${esc(f.label)}" aria-haspopup="dialog"><img src="${f.src}" alt="${esc(e.title)} · ${esc(f.label)}" loading="lazy"></a><figcaption>${i+1}. ${esc(f.label)} · ${time(f.time)}<br>${esc(f.caption)}</figcaption></figure>`).join('')}</div><p class="frame-note">${esc(e.keyframes.note)}<br>来源：${esc(e.keyframes.author)} · 静态图只供复习，先看完整动态示范。</p>`;}else if(isBase){html+=`<p class="section-note">此卡为器材/跟练资料视频，不设起止姿势双图；先看文字要点，再加载视频。</p>`;}else{html+=`<p class="section-note">此动作暂无真实关键帧双图；先看下面文字要点，再点「示范段」看原视频动态。</p>`;}
if(e.homeAlt)html+=`<p class="home-alt"><b>无锚点时：</b>${esc(e.homeAlt)}</p>`;html+=`<ul class="cues">${(e.cues||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>${e.check?`<p class="check"><b>观察与自检：</b>${esc(e.check)}</p>`:''}${e.error?`<p class="error"><b>避免：</b>${esc(e.error)}</p>`:''}`;
if(e.video){const t=e.keyframes?.frames[0].time||({anchor:81,pushup:127,press:106,plank:98,vacuum:110}[e.id]||0);html+=`<div class="exercise-actions"><button data-action="video" data-id="${e.id}" data-time="0">加载完整讲解</button>${t?`<button data-action="video" data-id="${e.id}" data-time="${t}">示范段 ${time(t)}</button>`:''}${link(`https://www.bilibili.com/video/${e.video}${t?'?t='+t:''}`,'B站原视频')}</div><div class="video-slot" data-video-slot="${e.id}"></div><p class="section-note">第三方视频需联网，内嵌播放可能受限制；加载失败请用B站原视频。${['follow','followlegs','dictionary'].includes(e.id)?'跟练视频仅供资料查询，不叠加到当天课表。':''}</p>`;}
return html+'</details>';}
function time(s){return C.formatTime(s);}
function exerciseCard(item,index,logging=true){const e=D.exercises[item.id],r=record().exercises?.[item.id]||{};return `<article class="exercise-card" id="ex-${item.id}"><div class="exercise-top"><h3><span class="exercise-index">${String(index+1).padStart(2,'0')}</span>${esc(logging?trainingTitles[item.id]||e.title:e.title)}</h3><div class="exercise-top-right"><span class="pill">${e.keyframes?'含双图':e.group==='base'?'资料视频':'文字＋视频'}</span>${item.sets?`<span class="target">${item.sets} × ${esc(item.reps)}</span>`:''}</div></div><ul class="cues">${(e.cues||[]).slice(0,2).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>${teaching(e)}${logging?`<div class="set-log"><label class="load-label">器材/版本 <input data-ex="${item.id}" data-load type="text" maxlength="100" value="${esc(r.load)}" placeholder="例：徒手 / 上斜高度 / 握点"></label><div class="sets">${Array.from({length:item.sets},(_,j)=>{const set=r.sets?.[j]||{};return `<div class="set-entry"><label for="reps-${item.id}-${j}">第${j+1}${getPlan().kind==='circuit'||getPlan().kind==='core'?'轮':'组'}实际次数/秒</label><input id="reps-${item.id}-${j}" data-ex="${item.id}" data-set="${j}" data-reps type="text" maxlength="24" value="${esc(set.value)}" placeholder="${esc(item.reps)}"><input type="checkbox" data-ex="${item.id}" data-set="${j}" data-done aria-label="${esc(e.title)}第${j+1}组完成" ${set.done?'checked':''}></div>`;}).join('')}</div><div class="flow"><button data-action="timer" data-seconds="60">休息60秒</button><button data-action="timer" data-seconds="90">休息90秒</button><small class="muted">需要可延长，不必赶计时</small></div></div>`:''}</article>`;}
const trainingTitles={squat:'自重深蹲',pushup:'墙面或上斜俯卧撑',row:'坐姿踩带划船',rdl:'扶稳徒手单腿髋铰链'};
function training(p){
 const r=record(), locked=!!r.snapshot;
 const old=historical(p);
 const select=locked?'<span class="pill">已保留当天课表</span>':`<label class="field">单日调整<select id="plan-override"><option value="">按阶段安排</option>${dayOptions(selected).map(k=>`<option value="${k}" ${r.override===k?'selected':''}>${C.PLANS[k].name}</option>`).join('')}</select></label>`;
 let out=`<div class="panel"><div class="row">${select}<span class="small muted" id="sets-summary">已标记 ${C.setsDone(r)} 组${old?'':' · 允许减量'}</span></div>`;
 if(old){
   const lines=p.items.map(i=>{
     const ex=r.exercises?.[i.id];
     const sets=Object.entries(ex?.sets||{}).map(([n,v])=>`第${Number(n)+1}组 ${esc(v.value||'—')}${v.done?' ✓':''}`).join(' / ');
     return `<li><b>${esc(D.exercises[i.id].title)}</b> · 原安排 ${i.sets} × ${esc(i.reps)}<br>${esc(ex?.load)} ${sets||'未记录'}</li>`;
   });
   return out+`<p class="notice">历史快照仅供回看，不能在此继续打卡。</p>${lines.length?`<ol class="compact">${lines.join('')}</ol>`:`<p>活动记录：${esc(r.activity||'—')} 分钟</p>`}</div>`;
 }
 if(p.items.length){
   if(!old)out+=`<p class="section-note">先用最轻版本，每组留几次余力。一次做一个动作，组间休息到呼吸恢复，必要时延长或结束。不同天调课后，力量课之间留恢复日。</p><p class="small">${p.key==='fullA'?'深蹲先不加带，俯卧撑可撑墙。':'髋铰链先扶稳、徒手、小幅度，不照图持重。'} 划船按厂商说明固定，穿防滑鞋；有滑脱风险就跳过。图示可能为进阶版。</p>`;
   return out+'</div>'+`<nav class="exercise-jump" aria-label="动作快跳">${p.items.map((i,n)=>`<a href="#ex-${i.id}" data-scroll="ex-${i.id}">${n+1}. ${esc(trainingTitles[i.id]||D.exercises[i.id].title)}</a>`).join('')}</nav>`+p.items.map((i,n)=>exerciseCard(i,n)).join('');
 }
 return out+`<p class="section-note">${p.kind==='rest'?'今天可以完全休息，不补练。':'按日常舒适速度走，不追步数、心率或时长。如有不适，立即停止。'}</p><label class="field">实际活动 / 分钟<input data-day-field="activity" type="number" min="0" max="300" step="1" value="${esc(r.activity)}" placeholder="可留空"></label>${check('activity','已按状态活动或休息')}</div>`;
}
function prep(){return `<ol class="compact">
 <li>周日备 5 份午餐、5 份公司晚餐。午餐鸡腿 3 份、牛肉 2 份；晚餐虾仁 3 份、豆腐鸡肉 2 份。周末另做，容量不够就周中补做。</li>
 <li>家用微波：米饭按包装或微波饭盒说明制作；生熟分开，肉切成均匀小块，蔬菜另做。微波适用浅盒加盖排气，小份分批，中途翻拌，静置后测温；不确定熟度就选全熟食材。肉与饭按熟重分装，蔬菜按处理后的生重。</li>
 <li>米饭分浅盒，尽快冷却，争取 1 小时内冷藏或冷冻。仅冷藏 24 小时内要吃的份，其余及时冷冻；前晚冷藏解冻，解冻后 24 小时内吃完。只复热一次。</li>
 <li>熟蛋、酸奶和饭盒全程冷藏（≤4°C），通勤用保冷袋加冰袋，到公司立即入冰箱。熟蛋常温不超过 2 小时，超过 32°C 不超过 1 小时；无法冷藏就不带。选包装即食熟蛋，按标签保存，不整颗微波。</li>
 <li>公司只复热熟食，同样翻拌、静置并用温度计测多处。饭菜复热及禽肉中心至少 74°C，牛肉末至少 71°C，鱼至少 63°C；虾肉应全部变成不透明的白色或珍珠色。时间、颜色和冒气不能代替测温。</li>
 <li>豆腐未开封按包装冷藏，开封后当餐用完。周日做熟的豆腐餐随饭冷冻，口感可能变化，或周中补做。</li></ol>`;}
function ingredients(items,cls='meal-items'){
 return `<ul class="${cls}">${Object.entries(items).map(([k,n])=>`<li><span>${M.foods[k][0]}</span><b>${n} ${M.foods[k][1]}</b></li>`).join('')}</ul>`;
}
function menuFor(s,i){return M.menu(i,state.days[s]?.diet||'rest');}
function shopping(){
 const days=C.week(selected).map((s,i)=>menuFor(s,i).meals);
 const list=M.sum(days), work=M.sum(days.slice(0,5));
 return `<details class="teach"><summary>标准菜单采购参考 · 7 天</summary><p class="notice">只计算标准菜单，不扣除偷懒餐或外卖。可以只备下一餐，不必一次做十盒；按实际用餐天数减少采购。</p><p class="small">已计入各天选择的饭量。工作日 10 盒用熟饭 ${work.rice} g；周末另留 ${list.rice-work.rice} g。酸奶按 400 g 买 ${Math.ceil(list.yogurt/400)} 桶。</p>${ingredients(list,'prep-list')}<p class="section-note">熟重为分装量，生鲜采购需预留烹调损耗；调味料和可选加餐另计。</p>${prep()}</details>`;
}
function meals(){
 const changed=Object.keys(record().swaps||{}).length>0;
 const mode=record().diet||'rest', i=C.week(selected).indexOf(selected),{meals,total}=menuFor(selected,i);
 return `<div class="panel"><div class="row"><h3>${changed?'标准菜单参考：约 '+Math.round(total.kcal)+' kcal（未计替换）':'三餐合计约 '+Math.round(total.kcal)+' kcal'}</h3><div class="flow meal-mode" role="group" aria-label="当日饭量">${[['rest','标准份'],['train','多一份饭']].map(([k,t])=>`<button data-action="diet" data-mode="${k}" aria-pressed="${mode===k}">${t}</button>`).join('')}</div></div>
 <div class="meal-targets">${[['protein','蛋白质'],['carbs','碳水'],['fat','脂肪']].map(([k,t])=>`<div><strong>${total[k].toFixed(1)} g</strong><small>${t}</small></div>`).join('')}</div>
 <p class="small muted">菜单估算，不是摄入上限或实测值。多一份饭＝午晚餐各加 50 g 熟饭。按饥饿与恢复调整，不因休息自动少吃。</p>
 <details class="teach"><summary>估算依据与品牌差异</summary><p class="small">蛋白质、碳水每克 4 kcal，脂肪每克 9 kcal，按未取整值计算。燕麦每袋暂按 6 / 32 / 5 g、酸奶每 100 g 暂按 9 / 5 / 0 g（蛋白质 / 碳水 / 脂肪），均为示例，非品牌检测值。以实际包装为准。调料、加餐和替换另计；旧勾选只表示已吃，不能还原历史克数。</p></details></div>
 <div class="meal-grid section">${meals.map((m,n)=>{
 const swap=record().swaps?.[m.id];
 const alternate=swap?M.flexible(i,mode,record().swaps).meals[n]:null,alt=alternate?.how||'';
 return `<article class="meal-card"><div class="meal-time">${['早餐 · 在家','午餐','晚餐'][n]}</div><div class="flow meal-choice" role="group" aria-label="${m.id}餐型">${[['','标准餐'],['quick','偷懒餐'],['out','外卖餐']].map(([k,t])=>`<button data-action="meal-swap" data-meal-id="${m.id}" data-mode="${k}" aria-pressed="${(swap||'')===k}">${t}</button>`).join('')}</div><div class="meal-head"><h3>${alternate?alternate.title:m.title}</h3>${swap?'':`<span class="meal-kcal">约 ${Math.round(M.nutrition(m.items).kcal)} kcal</span>`}</div>${swap?`<p class="meal-how">${alt}</p><p class="small muted">替换餐未称量，不估算营养；当天顶部仅展示标准菜单参考。</p>`:ingredients(m.items)+`<p class="meal-how">${m.how}</p>`}<label><input type="checkbox" data-meal="${m.id}" ${record().meals?.[m.id]?'checked':''}>已吃过这一餐</label></article>`;}).join('')}
 <article class="meal-card optional"><div class="meal-time">可选 · 不计入三餐</div><h3>饿了再补</h3><p>练前按需吃半根香蕉。下午不用固定加餐；无冰箱时可带未开封常温奶和完整水果。睡前不饿就不加餐。</p><p class="meal-how">米饭只冷藏 24 小时内要吃的份，其余及时冷冻。熟蛋、酸奶和饭盒保持冷藏；复热测中心温度 ≥74°C。</p></article></div>${shopping()}`;
}
function choice(key,label,values){const v=record()[key];return `<label class="field">${label}<select data-day-field="${key}"><option value="">未记录</option>${values.map(x=>`<option ${v===x?'selected':''}>${x}</option>`).join('')}</select></label>`;}

function logForm(){const r=record();return `<div class="panel"><p class="small muted">你正在记录 <b>${fmt(selected)}</b>，${selected===today()?'对应今天':'不是今天，请核对日期'}。可以只记有用的部分，不补填虚构数据。</p><div class="field-grid"><label class="field">晨起体重 / kg<input data-day-field="weight" type="number" min="20" max="400" step="0.1" value="${esc(r.weight)}" placeholder="可留空"></label><label class="field">腰围 / cm（周测）<input data-day-field="waist" type="number" min="30" max="250" step="0.1" value="${esc(r.waist)}" placeholder="同一位置测"></label><label class="field">昨夜睡眠 / 小时<input data-day-field="sleep" type="number" min="0" max="24" step="0.5" value="${esc(r.sleep)}" placeholder="可留空"></label></div><div class="two-col"><label class="field">今天整体用力感 RPE（可选）<select data-day-field="rpe"><option value="">未记录</option>${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option ${String(r.rpe)===String(n)?'selected':''}>${n}</option>`).join('')}</select></label><label class="field">呼吸与不适（可选）<select data-day-field="symptoms"><option value="">未记录</option>${['无异常','胸闷/喘鸣/异常气短，已停止','疼痛/头晕等不适，已停止'].map(v=>`<option ${r.symptoms===v?'selected':''}>${v}</option>`).join('')}</select></label></div><div class="field-grid">${choice('sleepQuality','睡眠质量',['好','一般','差'])}${choice('night','昨夜有呼吸不适吗',['无','有'])}${choice('recovery','恢复感受',['已恢复','仍疲劳','比平时慢'])}</div><label class="field">活动后呼吸恢复 / 分钟<input type="number" min="0" max="1440" step="0.5" data-day-field="recoveryMin" value="${esc(r.recoveryMin)}" placeholder="恢复到平常呼吸所需时间，未测留空"></label><p class="section-note">有胸闷、喘鸣或异常气短请立即停止、按行动计划处理，不要等计时结束。</p><label class="field" style="margin-top:14px">今日笔记<textarea data-day-field="notes" maxlength="2000" placeholder="例：上斜俯卧撑更稳；右侧平衡差；下次先减轻阻力。">${esc(r.notes)}</textarea></label><p class="section-note" id="save-status">填写后自动保存在此浏览器；不上传。换浏览器/地址/设备不会自动带过去，建议定期导出。</p><div class="flow"><button data-action="save-log" class="primary">保存当天记录</button><a href="#records?date=${selected}">查看复盘 →</a></div></div>`;}
function recoveryNotice(){
 const stats=C.summary(state,today());
 return stats.symptoms||stats.fatigue?C.review(state,today()).text:'';
}
function todayView(){
 const p=getPlan(),total=p.items.reduce((a,i)=>a+i.sets,0), strength=!!p.items.length;
 const archive=historical(p);
 const steps=strength&&!archive?[['prepare','练前'],['warmup','热身'],['training','训练'],['cooldown','拉伸']]:[['training',archive?'回看':'活动']];
 steps.push(['meals','饮食'],['recovery','记录']);
 let out=heading(fmt(selected),selected===today()?'':'正在浏览指定日期，填写前请核对。')+strip();
 out+=`<section class="hero"><div><span class="pill">${esc(phaseLabel(p))}${archive?' · 历史快照':''}</span><h1>${esc(p.name)}</h1><p class="small">${archive?'仅供回看，不按旧安排补练。':stage()==='prep'?'只做没有不适的日常活动。正式训练前先与医生确认。':strength?'先热身，再分组练习。呼吸自然，留有余力。':'今天留给恢复，不需要补练。'}</p><div class="flow hero-links"><button class="primary" data-action="scroll" data-target="${strength?'training':'recovery'}">${archive&&strength?'查看原记录':strength?'查看动作':'记录状态'} ↓</button><button data-action="scroll" data-target="meals">今天吃什么</button></div></div><div class="hero-side"><div class="hero-stat">${archive?'仅回看':strength?total+' 组':'按状态'}<small>${archive?'历史记录':strength?p.items.length+' 个动作':'不赶时长'}</small></div><a class="small" href="#week?date=${selected}">查看一周安排 →</a></div></section>`;
 out+=`<nav class="subnav" aria-label="今天的步骤">${steps.map(([id,t])=>`<a href="#${id}" data-scroll="${id}">${t}</a>`).join('')}</nav><div class="safety-line">胸闷、喘鸣或异常气短立即停止，按个人行动计划处理。<button data-action="safety">停止与求助条件</button></div>`;
 let content=selected===today()?`<p id="recovery-alert" class="notice" ${recoveryNotice()?'':'hidden'}>${recoveryNotice()}</p>`:'';
 if(strength&&!archive)content+=section('prepare','01','练前准备',`<div class="panel">${check('ready','确认当前状态','近期夜间症状、发热或身体不适时先暂停并评估。')}${check('equipment','检查器材与空间','避开回弹路径，不用临时锚点。')}${check('essentials','备好水和医嘱用品','按个人行动计划处理，不等到严重才停。')}<button data-action="anchor">弹力带固定要点</button></div>`)+section('warmup','02','循序热身',warmup());
 content+=section('training',strength&&!archive?'03':'01',archive?'保留的课表':strength?'全身力量':'今天的活动',training(p));
 if(strength&&!archive)content+=section('cooldown','04','收尾与拉伸',stretch());
 const n=strength&&!archive?5:2;
 content+=section('meals','0'+n,'全天饮食',meals())+section('recovery','0'+(n+1),'恢复与记录',logForm());
 return out+`<div class="today-layout"><div>${content}</div><aside class="side-note"><div class="panel stack"><div class="eyebrow">阶段复核 · 截至今天</div><h3>${C.STAGES[stage()]}</h3><p>${C.review(state,today()).text}</p><button data-action="settings">阶段设置</button><a href="#records?date=${selected}">对照近期表现 →</a><a href="#library">查看动作示范 →</a></div></aside></div>`;
}
function weekView(){const w=C.week(selected);return heading('一周安排','点一天进入完整流程；力量日可换 A/B、改轻松走或休息，其他日期不加力量课。')+`<div class="row week-controls" style="margin-bottom:16px"><button data-action="previous-week">← 上一周</button><p class="small muted">${fmt(w[0])} — ${fmt(w[6])}</p><button data-action="next-week">下一周 →</button></div><p class="notice" style="margin-bottom:18px">当前设置：${esc(C.STAGES[stage()])}。阶段需手动确认，不随时间自动升级；已开始的训练保留快照。力量课之间留恢复日，不把漏练叠到下一天。</p><div class="week-list">${w.map(s=>{const p=getPlan(s),r=state.days[s]||{},mode=r.diet||'rest';return `<article class="week-card ${s===today()?'today':''}"><div class="row"><span class="small muted">${fmt(s)}${s===today()?' · 今天':''}</span><span class="pill">${historical(p)?'历史快照':p.items.length?p.items.length+'个动作':'恢复'}</span></div><h3>${esc(p.name)}</h3><p class="small muted">${p.items.length?p.items.map(i=>(!historical(p)&&trainingTitles[i.id])||D.exercises[i.id].title.split('（')[0]).join(' / '):'轻松活动、恢复与饮食'}</p><p class="section-note">饮食：${mode==='train'?'多一份饭':'标准份'} · 已记${C.setsDone(r)}组/轮${dayOptions(s).includes(r.override)?' · 已调日程':''}</p><a class="day-link" href="#today?date=${s}">查看当天 / 调整 →</a></article>`;}).join('')}</div><section class="section panel"><h2>周日备餐与复盘</h2>${shopping()}<p class="section-note">不为漏练安排“双倍训练”。恢复不足时减少或跳过，阶段/负荷进阶先确认耐受。</p></section>`;}
function knowledge(){return `<div class="knowledge-grid"><article class="panel"><h3>动作从简单版本开始</h3><p>先确认固定方式，再看完整视频。双图用于复习，负重和幅度按当天课表调整。</p></article><article class="panel"><h3>如何加量</h3><p>记录握点、带型和动作版本。连续稳定完成、呼吸恢复正常时才考虑多一次或稍加阻力，不同时加组和加重。</p></article></div><details class="teach"><summary>热身和收尾</summary>${warmup(true)}${stretch(true)}</details><details class="teach"><summary>备餐与食品安全</summary>${prep()}</details><details class="teach"><summary>资料与参考来源</summary><p>资料库保留未排入当前课表的动作，仅供查阅。${link('动作手册.html','旧版动作资料')}</p>${D.sources.map((_,i)=>source(i)).join('<br>')}</details>`;}
function libraryCards(){const text=search.trim().toLowerCase();const list=Object.values(D.exercises).filter(e=>(filter==='all'||(filter==='frames'?!!e.keyframes:e.group===filter))&&(!text||[e.title,...(e.cues||[])].join(' ').toLowerCase().includes(text)));return `<p class="section-note" role="status">${list.length}张资料卡 · 学习不等于今天都要练</p><div class="library-list">${list.map((e,i)=>exerciseCard({id:e.id},i,false)).join('')}</div>${list.length?'':'<p class="empty">没有匹配动作，换个关键词或清除筛选。</p>'}`;}
function libraryView(){return `<div class="page-heading"><div class="eyebrow">动作资料 / 先学清楚</div><h1>动作与知识库</h1><p class="small muted" style="margin-top:10px">和每天的训练卡共用资料；不把整座资料库当成每日任务。</p></div>${knowledge()}<section class="section"><h2>查动作</h2><label class="field"><span class="small muted">按名称、器材或要点查找</span><input id="exercise-search" class="search" type="search" value="${esc(search)}" placeholder="例如：深蹲、门锚、对侧"></label><div class="filters" role="group" aria-label="动作筛选">${[['all','全部'],['frames',Object.values(D.exercises).filter(e=>e.keyframes).length+'组真实双图'],['base','器材/跟练'],['mon','推'],['tue','拉'],['thu','腿臀'],['sat','核心'],['fri','循环']].map(([id,text])=>`<button data-action="filter" data-filter="${id}" aria-pressed="${filter===id}">${text}</button>`).join('')}</div><div id="library-results">${libraryCards()}</div></section>`;}
function compare(a,b){
 const rows=[['weight','晨重','kg'],['waist','腰围','cm'],['sleep','睡眠','小时'],['recoveryMin','呼吸恢复','分钟']];
 const avg=v=>v.count?`${v.value.toFixed(1)} <small>(${v.count}天)</small>`:'—';
 return `<div class="trend"><b>日均 / 单位</b><b>前 7 天</b><b>近 7 天</b>${rows.map(([k,title,unit])=>`<span>${title} <small>${unit}</small></span><span>${avg(b[k])}</span><strong>${avg(a[k])}</strong>`).join('')}</div>`;
}
function performance(records){
 const recent={};
 for(const [s,r] of records)for(const [id,e] of Object.entries(r.exercises||{})){
   const sets=Object.values(e.sets).filter(v=>v.done);
   if(!sets.length)continue;
   const list=recent[id]??=[];
   if(list.length<2)list.push(`<div class="small">${s} · ${esc(e.load||'版本未填')} · ${sets.map(v=>esc(v.value||'✓')).join(' / ')}</div>`);
 }
 return Object.keys(recent).length?Object.entries(recent).map(([id,lines])=>`<div class="performance"><strong>${esc(D.exercises[id].title)}</strong>${lines.join('')}</div>`).join(''):'<p class="section-note">勾选实际完成的组后，这里会并列最近两次动作表现。</p>';
}
function recordsView(){
 const a=C.summary(state,selected),b=C.summary(state,C.addDays(selected,-7));
 const records=Object.entries(state.days).filter(([s,r])=>s<=selected&&Object.keys(r).some(k=>!['override','diet','rounds','weak'].includes(k))).sort(([x],[y])=>y.localeCompare(x));
 return heading('记录与复盘','统计截至所选日期，空白不计为零。')+`<div class="stats">${[[a.days,'活动天数'],[a.sets,'已完成组数'],[a.symptoms,'有不适的天数']].map(([v,t])=>`<div class="stat"><strong>${v}</strong><span>近7天 · ${t}</span></div>`).join('')}</div>
 <div class="two-col"><article class="panel"><h3>两周对照</h3>${compare(a,b)}<p class="section-note">括号为实际记录天数。腰围尽量同一时段、同一位置测量。呼吸恢复只在活动强度相近时比较。</p></article>
 <article class="panel stack"><h3>恢复与进阶</h3><p>${C.review(state,selected).text}</p><p class="small muted">睡眠不足、动作变形或恢复变慢，先减量。体重持平、腰围下降、同负荷表现改善时不用急着减餐。</p><button data-action="settings">复核当前阶段</button></article></div>
 <div class="two-col section"><article class="panel"><h3>动作表现</h3><p class="section-note">每个动作最近两次：日期 · 版本 · 各组次数或秒数。✓ 表示只勾选了完成。</p>${performance(records)}</article><article class="panel stack"><h3>保留自己的数据</h3><p class="small muted">自动保存只在此浏览器、此网站地址下有效，清理浏览器数据可能丢失；不做云同步。换手机、换浏览器或添加到桌面前先导出，必要时在新入口导入。备份包含健康记录，请妥善保管；建议每周备份一次。</p><div class="flow"><button data-action="export" class="primary">导出备份</button><button data-action="import">导入备份</button></div><p class="small muted">导入前可预览；只补入缺少的日期，同一天已有内容不覆盖。</p><a href="#today?date=${selected}" class="small">填写${fmt(selected)}的记录 →</a></article></div><section class="section panel"><h2>有记录的日期</h2>${records.length?`<ul class="record-list">${records.map(([s,r])=>`<li><div><a href="#today?date=${s}">${fmt(s)}</a><p>${esc(r.snapshot?.name||'日常记录')} · ${C.setsDone(r)}组/轮${r.weight?' · '+esc(r.weight)+'kg':''}${r.activity?' · '+esc(r.activity)+'分钟':''}${r.recoveryMin!==undefined&&r.recoveryMin!==''?' · 恢复'+esc(r.recoveryMin)+'分钟':''}${r.night==='有'?' · 夜间不适':''}${r.symptoms&&r.symptoms!=='无异常'?' · 有不适记录':''}</p></div><a href="#today?date=${s}">查看 →</a></li>`).join('')}</ul>`:'<p class="empty">还没有记录。可以从一次晨重或睡眠记录开始。</p>'}</section>`;}
const J=window.createJourney({C,D,esc,fmt,today,getState:()=>state,save:persist,render,notify,openPanel});
function render(){
 if($('#image-viewer').open)$('#image-viewer').close();
 const pages={daily:J.daily,growth:J.growth,buddy:J.buddy,explore:J.explore,me:J.me,today:todayView,week:weekView,library:libraryView,records:recordsView};
 document.body.dataset.page=view;
 document.querySelector('meta[name="theme-color"]').content='#faf9f6';
 $('#main').innerHTML=pages[view]();
 const current=['today','week','library'].includes(view)?'explore':view==='records'?'growth':view;
 document.querySelectorAll('.main-nav a').forEach(a=>{if(a.dataset.view===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 warning();document.title=`${{daily:'今天',growth:'成长',buddy:'伙伴',explore:'探索',me:'我的',today:'完整日程',week:'一周安排',library:'动作与知识',records:'记录与复盘'}[view]} · 小满日常`;
}
let modalOpener=null,modalScroll=[0,0],oldOverflow='';
function openPanel(title,html){if($('#panel').open){$('#panel-title').textContent=title;$('#panel-body').innerHTML=html;return;}modalOpener=document.activeElement;modalScroll=[scrollX,scrollY];$('#panel-title').textContent=title;$('#panel-body').innerHTML=html;oldOverflow=document.documentElement.style.overflow;$('#panel').showModal();document.documentElement.style.overflow='hidden';}
function safety(){openPanel('安全须知 · 先判断能不能练',`<div class="notice">本页不作医学判断。如有夜间或静息呼吸不适、运动后喘鸣，请尽快就医评估，确认适合后再开始正式训练。</div><h3>练前</h3><ul><li>与医生确认是否适合当前训练、运动诱发症状的处理方式和书面哮喘行动计划；救急/缓解药按医嘱备妥。</li><li>症状活跃、发热或身体不适时不硬撑；环境需通风舒适，尽量避开已知诱因，不一概“关窗训练”。</li><li>不用微汗、只能鼻呼吸、固定心率或“能说完整句子”作为哮喘安全证明。</li></ul><h3>出现症状时</h3><ul><li>胸闷、喘鸣、异常气短、头晕、胸痛或动作引起疼痛：立即停止训练，按个人行动计划处理；本页不规定药量，也不要求先等休息无效才用药。</li><li>呼吸困难加重、不能正常说话、按计划处理后未改善或缺少可用药物时，立即寻求急救；联系当地急救服务，不自行硬扛或继续训练。</li><li>症状缓解不代表当天应立即补练；与医生复盘诱因和控制情况。</li></ul>${source(2)}<h3 style="margin-top:18px">训练与饮食边界</h3><p>保持自然呼吸，失去姿势控制就停组；疼痛不当作有效刺激。菜单为示例，不自动适配疾病、孕期、饮食障碍或其他特殊情况；需要专业人员重新评估。</p>`);}
function settings(){
 const keys=Object.keys(C.STAGES),current=keys.indexOf(stage()),feedback=C.review(state,today());
 openPanel('阶段设置',`<p class="notice">${feedback.text}</p><p class="section-note">复核截至今天的记录。切换只影响没有课表快照的日期，不自动升级。</p>
 <label class="field">选择阶段<select id="phase-select">${keys.map((k,i)=>`<option value="${k}" ${i===current?'selected':''} ${i>current+Number(feedback.advance)?'disabled':''}>${C.STAGES[k]}</option>`).join('')}</select></label>
 <ol class="compact"><li>日常活动：无症状时轻松走，随时休息。</li><li>适应：周一、四全身 A / B，每个动作 1 组。</li><li>基础：周一、三、五交替 A / B，每个动作 1 组。</li><li>重组：保持 3 天，逐个动作从 1 组过渡到 2 组。</li><li>塑形：仍练 3 天，前两个动作最多 3 组。</li></ol>
 <p class="small">正式阶段周二、六轻松步行。进阶前复核睡眠、夜间症状、用力感和最近两次同版本表现。组数是上限，不为达标硬练。近 7 天有不适、恢复偏慢、用力≥8，或平均睡眠及昨夜睡眠任一不足 7 小时、昨夜睡眠质量差时暂不升阶。以上为保守提示，不是医学判定。</p>
 <label class="check-row"><input type="checkbox" id="phase-review"><span>仅升阶时勾选：已与医生确认适合训练和症状处理方式，近期无异常，动作与恢复稳定。</span></label><p id="phase-error" role="alert"></p><button class="primary" data-action="save-settings">保存阶段选择</button>`);
}
function saveSettings(){
 const next=$('#phase-select').value,keys=Object.keys(C.STAGES),delta=keys.indexOf(next)-keys.indexOf(stage());
 if(!Object.hasOwn(C.STAGES,next)||delta>1||(delta>0&&(!C.review(state,today()).advance||!$('#phase-review').checked))){
   $('#phase-error').textContent='请先完成阶段复核和确认，未改变当前安排。';return;
 }
 state.prefs={...state.prefs,phase:next,confirmed:true};const ok=persist();$('#panel').close();render();notify(ok?'阶段已保存，原课表快照不变。':'阶段仅临时生效，请导出记录。');
}
let imageOpener=null,imageScroll=[0,0],imageOverflow='';
function openImage(a){const e=D.exercises[a.dataset.image],f=e.keyframes.frames[Number(a.dataset.frame)],d=$('#image-viewer');imageOpener=a;imageScroll=[scrollX,scrollY];imageOverflow=document.documentElement.style.overflow;d.querySelector('img').src=f.src;d.querySelector('img').alt=e.title+' · '+f.label;$('#image-title').textContent=e.title;d.querySelector('figcaption').textContent=`${f.label} · ${time(f.time)} · 来源：${e.keyframes.author}。静态图仅供复习。`;d.showModal();document.documentElement.style.overflow='hidden';}
$('#panel').addEventListener('close',()=>{if($('#panel').open)return;pendingImport=null;document.documentElement.style.overflow=oldOverflow;if(modalOpener?.isConnected)modalOpener.focus({preventScroll:true});window.scrollTo(...modalScroll);});
$('#image-viewer').addEventListener('close',()=>{document.documentElement.style.overflow=imageOverflow;$('#image-viewer img').removeAttribute('src');if(imageOpener?.isConnected)imageOpener.focus({preventScroll:true});window.scrollTo(...imageScroll);});
for(const id of ['panel','image-viewer'])$('#'+id).addEventListener('click',ev=>{if(ev.target===$('#'+id)){const r=ev.target.getBoundingClientRect();if(id==='image-viewer'||ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)ev.target.close();}});
$('#image-viewer').addEventListener('keydown',ev=>{if(ev.key==='Tab'){ev.preventDefault();$('#image-viewer .close').focus();}});
let timerEnd=0,remaining=0,paused=false,ticker;
function drawTimer(){const s=paused?remaining:Math.max(0,Math.ceil((timerEnd-Date.now())/1000));$('#timer-value').textContent=time(s);if(!s&&!paused){clearInterval(ticker);$('#timer-value').textContent='休息到时';notify('参考休息时间到，可以继续休息。');}}
function startTimer(seconds){remaining=seconds;timerEnd=Date.now()+seconds*1000;paused=false;$('#timer').hidden=false;$('#timer-pause').textContent='暂停';clearInterval(ticker);ticker=setInterval(drawTimer,250);drawTimer();}
function exportData(raw=false){
 try{const value=raw?rawBackup:JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2);const blob=new Blob([value],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`健身记录${raw?'-原始备份':''}-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);notify('已请求导出，请确认备份文件已保存。');}
 catch(e){notify('未能导出，请保留此页面并检查浏览器下载权限。');}
}
function mobile(){
 const offline=window.FitnessOffline;
 openPanel('手机与离线使用',`<p class="notice" data-offline-detail>${esc(offline?.status.text||'正在检查离线准备…')}</p><p class="small">等这里显示“离线已就绪”，再尝试断网。课表、饮食、动作说明和全部动作关键帧可离线查看；B站视频和外部来源仍需联网。</p><div class="flow"><button data-action="retry-offline">重新检查离线准备</button><button data-action="install-app" ${offline?.canInstall?'':'hidden'}>添加到桌面</button></div><h3>iPhone</h3><p>用 Safari 打开正式网址 → 分享 → 添加到主屏幕；如有“作为网页 App 打开”，请开启。</p><h3>安卓</h3><p>用 Chrome 打开正式网址 → 浏览器菜单 → 安装应用或添加到主屏幕；名称随浏览器而异。</p><h3>先备份，再换入口</h3><p>浏览器、桌面入口、不同网址之间的记录不保证共用。添加后从桌面进入检查；没看到旧记录时，用导出与导入迁移。两台手机各记各的，不会同步。</p><p class="notice">正常关闭页面后仍可保留记录，但清理网站数据、卸载入口或系统清理可能使记录与离线资源丢失。请定期导出，不使用无痕模式长期记录。</p><p class="small muted">手机首次准备离线资源需要固定 HTTPS 网址。${['localhost','127.0.0.1','[::1]'].includes(location.hostname)||location.protocol==='file:'?'当前为电脑本机测试入口，不能直接复制到手机；此版本尚未发布到手机网址。':'请一直使用同一固定网址；离线资源被清理后，需联网重新准备。'}</p><button data-action="export">先导出本机备份</button>`);
}
function chooseBackup(){
 if(blocked){notify('本地保存不可用，暂不导入；请先导出当前记录与原始备份。');return;}
 const input=$('#backup-file');input.value='';input.click();
}
async function previewBackup(file){
 const token=++importToken;pendingImport=null;
 try{
  if(blocked)throw new Error('本地保存不可用，未执行导入；请先导出当前记录。');
  if(file.size>C.BACKUP_LIMIT)throw new Error('备份不能超过5MB');
  const incoming=C.readBackup(await file.text());if(token!==importToken)return;
  if(localStorage.getItem(KEY)!==storedRaw)throw new Error('其他页面已修改记录。请先导出本页记录，再刷新后导入。');
  const plan=C.mergeBackup(state,incoming);
  openPanel('导入预览 · 尚未写入',`<p class="small muted">文件：${esc(file.name)}</p><ul class="compact"><li>备份共 ${plan.total} 个日期${plan.total?'，'+esc(plan.first)+' 至 '+esc(plan.last):''}。</li><li>将补入 <b>${plan.added}</b> 个日期；本机已有 <b>${plan.skipped}</b> 个同日期将全部保留，不合并或覆盖当天内容。</li><li>${plan.restorePrefs?'本机尚无日期记录且未确认阶段，将恢复备份阶段；旧版阶段只保留历史，新日程默认日常活动。':'保留本机当前阶段，补入日期的原课表快照不变。'}</li></ul><p class="notice">导入只在本机进行，不上传文件。确认前不会修改记录；重复导入不会新增重复日期。</p><p id="import-error" role="alert" class="notice" hidden></p><div class="flow"><button data-action="confirm-import" class="primary">确认补入记录</button><button data-action="close-panel">取消</button></div>`);
  pendingImport={plan,base:JSON.stringify(state),raw:storedRaw};
 }catch(e){if(token!==importToken)return;openPanel('未导入 · 原记录保留',`<p class="notice">${esc(e.message||'文件无法读取，请选择本页导出的 JSON 备份。')}</p><p>没有修改本机记录。请选择由本页导出的完整 JSON 文件。</p><button data-action="close-panel">知道了</button>`);}
}
function confirmImport(){
 if(!pendingImport)return;
 const fail=text=>{const el=$('#import-error');el.hidden=false;el.textContent=text;};
 try{
  if(blocked)throw new Error('本地保存不可用，没有导入。请先导出记录。');
  if(JSON.stringify(state)!==pendingImport.base||localStorage.getItem(KEY)!==pendingImport.raw)throw new Error('记录在预览后发生变化，未导入。请取消、导出本页记录，再刷新重试。');
  const {plan}=pendingImport,raw=JSON.stringify(plan.state);
  localStorage.setItem(KEY,raw);
  state=plan.state;storedRaw=raw;pendingImport=null;
  $('#panel').close();render();notify(`已补入${plan.added}个日期；保留${plan.skipped}个本机已有日期。`);
 }catch(e){fail(e.message?.includes('记录')||e.message?.includes('导入')?e.message:'保存失败，未导入，原记录保留。请检查浏览器存储空间。');}
}
$('#backup-file').addEventListener('change',ev=>{const file=ev.target.files?.[0];if(file)previewBackup(file);});
window.addEventListener('fitness-offline-change',()=>{const el=$('[data-offline-detail]');if(el)el.textContent=window.FitnessOffline.status.text;const button=$('[data-action="install-app"]');if(button)button.hidden=!window.FitnessOffline.canInstall;});
document.addEventListener('click',ev=>{
 const scroll=ev.target.closest('[data-scroll]');if(scroll){ev.preventDefault();document.getElementById(scroll.dataset.scroll)?.scrollIntoView();return;}
 const img=ev.target.closest('[data-image]');if(img&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!ev.altKey){ev.preventDefault();openImage(img);return;}
 const j=ev.target.closest('[data-j]');if(j){J.click(j);return;}
 const b=ev.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
 if(action==='date')route(view==='week'?'week':'today',b.dataset.date);
 else if(action==='previous-day')route(view,C.addDays(selected,-1));
 else if(action==='next-day')route(view,C.addDays(selected,1));
 else if(action==='previous-week')route('week',C.addDays(selected,-7));
 else if(action==='next-week')route('week',C.addDays(selected,7));
 else if(action==='today')route(view,today());
 else if(action==='scroll')document.getElementById(b.dataset.target)?.scrollIntoView();
 else if(action==='settings')settings();
 else if(action==='safety')safety();
 else if(action==='close-panel')$('#panel').close();
 else if(action==='close-image')$('#image-viewer').close();
 else if(action==='anchor')openPanel('先确认固定方法',teaching(D.exercises.anchor));
 else if(action==='save-settings')saveSettings();
 else if(action==='filter'){filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.filter===filter)));$('#library-results').innerHTML=libraryCards();}
 else if(action==='meal-swap'){const r=day();r.swaps=r.swaps||{};if(b.dataset.mode)r.swaps[b.dataset.mealId]=b.dataset.mode;else delete r.swaps[b.dataset.mealId];persist();const y=scrollY;render();window.scrollTo(0,y);}
 else if(action==='diet'){day().diet=b.dataset.mode;persist();const y=scrollY;const section=$('#meals');section.innerHTML=section.firstElementChild.outerHTML+meals();window.scrollTo(scrollX,y);}
 else if(action==='timer')startTimer(Number(b.dataset.seconds));
 else if(action==='timer-close'){clearInterval(ticker);$('#timer').hidden=true;}
 else if(action==='timer-pause'){if(paused){timerEnd=Date.now()+remaining*1000;paused=false;ticker=setInterval(drawTimer,250);}else{remaining=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));paused=true;clearInterval(ticker);}b.textContent=paused?'继续':'暂停';drawTimer();}
 else if(action==='export')exportData();
 else if(action==='import')chooseBackup();
 else if(action==='confirm-import')confirmImport();
 else if(action==='mobile')mobile();
 else if(action==='retry-offline')window.FitnessOffline?.retry();
 else if(action==='install-app')window.FitnessOffline?.install();
 else if(action==='export-raw')exportData(true);
 else if(action==='save-log'){const ok=persist();notify(ok?'当天记录已保存在此浏览器。':'未能持久保存，请导出当前记录。');}
 else if(action==='video'){const e=D.exercises[b.dataset.id],slot=b.closest('details').querySelector('.video-slot');slot.innerHTML=`<button data-action="close-video">✕ 收起视频</button><iframe title="${esc(e.title)} · B站视频" src="https://player.bilibili.com/player.html?bvid=${e.video}&page=1&danmaku=0&autoplay=0&t=${Number(b.dataset.time)||0}" allowfullscreen loading="lazy"></iframe>`;}
 else if(action==='close-video')b.parentElement.innerHTML='';
});
function saveInput(el){let r=day();if(el.hasAttribute('data-day-field')){const k=el.dataset.dayField;if(el.type==='number'&&!el.validity.valid){el.reportValidity();return;}if(k==='activity')r=freeze();r[k]=el.value;}
 else if(el.hasAttribute('data-check')){r.checks=r.checks||{};r.checks[el.dataset.check]=el.checked;}
 else if(el.hasAttribute('data-meal')){r.meals=r.meals||{};r.meals[el.dataset.meal]=el.checked;}
 else if(el.hasAttribute('data-ex')){r=freeze();r.exercises=r.exercises||{};const id=el.dataset.ex;r.exercises[id]=r.exercises[id]||{sets:{}};const ex=r.exercises[id];if(el.hasAttribute('data-load'))ex.load=el.value;else{ex.sets=ex.sets||{};const i=el.dataset.set;ex.sets[i]=ex.sets[i]||{};if(el.hasAttribute('data-done'))ex.sets[i].done=el.checked;else ex.sets[i].value=el.value;}const sel=$('#plan-override');if(sel)sel.disabled=true;const sum=$('#sets-summary');if(sum)sum.textContent=`已标记 ${C.setsDone(r)} 组/轮 · 不要求打满`;}
 else return;
 if(r.snapshot){const select=$('#plan-override');if(select)select.disabled=true;}r.updatedAt=new Date().toISOString();const ok=persist();const alert=$('#recovery-alert');if(alert){alert.textContent=recoveryNotice();alert.hidden=!alert.textContent;}const hint=$('.side-note p');if(hint)hint.textContent=C.review(state,today()).text;const status=$('#save-status');if(status)status.textContent=ok?'已自动保存 · '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+' · 仅此浏览器':'保存不可用 · 当前只在内存，请导出';}
document.addEventListener('input',ev=>{const el=ev.target;if(el.id==='exercise-search'){search=el.value;$('#library-results').innerHTML=libraryCards();}else if(el.matches('[data-day-field],[data-ex]')&&el.type!=='checkbox')saveInput(el);});
document.addEventListener('change',ev=>{const el=ev.target;if(el.id==='chosen-date'){if(C.validDate(el.value))route(view,el.value);return;}if(el.id==='plan-override'){if(record().snapshot)return;day().override=el.value;persist();const y=scrollY;render();window.scrollTo(0,y);return;}if(el.matches('[data-check],[data-meal],[data-ex],[data-day-field]'))saveInput(el);});
window.addEventListener('hashchange',()=>{readRoute();window.scrollTo(0,0);});
readRoute();
})();
