'use strict';
/* 轻量入口与成长视图。所有分值均从日期记录重算。 */
window.createJourney=({C,D,esc,fmt,today,getState,save,render,notify,openPanel})=>{
  const $=s=>document.querySelector(s);
  const moods={low:'有点累',ok:'还不错',great:'精神好',stop:'不舒服'};
  const names=['初遇','发芽','新叶','花开','满园'];
  const goal=state=>state.prefs.goal||3;
  const reward=state=>state.prefs.reward||'看一集喜欢的剧';
  let pick=0, showing='', drawn='';
  function scene(level,done){
    const fir=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v-58" stroke="#506f58" stroke-width="5"/><path d="M-26 -14L-12 -36H-21L0 -85L21 -36H12L26 -14Z"/></g>`;
    const bloom=(x,y,c)=>`<g transform="translate(${x} ${y})"><path d="M0 11V0" stroke="#639051" stroke-width="2"/><path d="M-3 3Q-13 1 -6 -5Q-3 -13 2 -6Q12 -8 7 1Q8 8 0 5Q-5 10 -3 3" fill="${c}"/><circle r="2.5" fill="#ee9b45"/></g>`;
    return `<svg class="meadow" aria-hidden="true" viewBox="0 0 460 240" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c0e1dc"/><stop offset=".69" stop-color="#fff3cb"/></linearGradient></defs>
    <path fill="url(#sky)" d="M0 0H460V240H0Z"/><circle cx="337" cy="68" r="33" fill="#fff3bc"/>
    <path fill="#fffff0" opacity=".82" d="M58 68q2-11 17-11q18-32 39-4q20-3 24 15zM327 97q4-11 20-10q13-24 34-4q17-2 24 14z"/>
    <path fill="#a6c9b3" d="M0 88Q70 92 134 128T270 126Q387 77 460 101V221H0"/>
    <path fill="#83b093" d="M0 132Q90 107 173 148Q290 203 460 112V230H0"/>
    <g fill="#4f8970">${fir(18,177,1.23)+fir(69,169,.8)+fir(86,161,.48)+fir(394,164,.8)+fir(435,168,1.45)}</g>
    <path fill="#bbd787" d="M0 164Q93 153 158 173T460 155V240H0"/><path fill="#99c477" d="M0 200Q100 174 213 207Q349 155 460 175V250H0"/>
    <ellipse fill="#75a462" cx="230" cy="205" rx="78" ry="10"/>
    <g class="friend" stroke-linejoin="round" stroke-linecap="round" stroke="#684933" stroke-width="3.4">
    <path fill="#d99a59" d="M173 171Q143 174 147 195Q151 204 168 197"/>
    <path fill="#efba78" d="M171 137Q176 81 232 80Q287 78 294 137Q302 180 286 197Q280 211 256 204H202Q178 211 168 197Q158 183 171 137Z"/>
    <path fill="#e8a667" d="M183 100C160 79 193 59 201 87M258 86C270 58 298 81 278 99"/>
    <ellipse cx="230" cy="175" rx="40" ry="28" fill="#ffdda4" stroke="none"/>
    <path fill="#efba78" d="M183 169q21 23 25-1m67 1q-21 23-25-1M201 203l-1-7m57 7 1-7"/>
    <ellipse cx="230" cy="133" rx="26" ry="18" fill="#ffe1ad" stroke="none"/>
    <g fill="#553d32">${done?'<path fill="none" d="M190 122q6-9 13 0m54 0q7-9 13 0"/>':'<circle cx="196" cy="119" r="3"/><circle cx="264" cy="119" r="3"/>'}<path d="M222 126Q230 123 238 126L230 131Z"/></g>
    <path fill="none" stroke-width="2.5" d="M230 131v5m-9 0q4 5 9 0q5 5 9 0"/>
    <path stroke="#e69669" stroke-width="6" d="M188 133h9m66 0h9"/>
    ${level>=2?'<path fill="#e57648" d="M174 151Q225 167 286 151L285 163Q234 179 174 163ZM266 164l11 21 12-6-12-19Z"/>':''}
    <path fill="#82b350" stroke="#476e3e" d="M230 79Q229 52 261 53Q252 74 230 72Q230 55 205 59Q214 74 230 72Z"/>
    </g>${level>=3?bloom(237,55,'#fff5ce'):''}
    <g stroke="#689959" stroke-width="3" fill="none" stroke-linecap="round"><path d="M118 192l-5-6m7 4 3-7m190 31 4-8m-1 9 7-5m81-18 7-5m-12 5-3-7"/></g>
    ${bloom(70,207,'#fffcee')+bloom(354,186,'#fffcee')+bloom(375,197,'#ffdd72')+bloom(132,222,'#ffec86')}
    ${level>=4?bloom(100,200,'#ffb59b')+bloom(326,197,'#fff3cc'):''}${level>=5?bloom(155,200,'#fff3cc')+bloom(293,220,'#ffb59b'):''}
    ${done?'<path fill="#fffdda" d="M151 76l4 11 10 4-10 4-4 11-4-11-10-4 10-4zM315 112l3 10 9 3-9 3-3 10-3-10-9-3 9-3z"/>':''}</svg>`;
  }
  function portrait(g,done){
    return `<div class="portrait">${scene(g.level,done)}<div class="level"><div class="row"><strong>小满 · Lv.${g.level}　${names[Math.min(4,g.level-1)]}</strong><small>${g.xp%50} / 50 XP</small></div><div class="meter"><i style="width:${g.xp%50*2}%"></i></div></div></div>`;
  }
  function daily(){
    const state=getState(),s=today(),r=state.days[s]||{},g=C.progress(state,s),h=new Date().getHours();
    if(drawn!==s)pick=0;drawn=s;
    const fun=esc(state.prefs.fun||'喜欢的播客');
    const tasks={
      pause:['给自己两分钟','把手机扣在桌上，靠着椅背，什么都不用做。'],
      meal:h<11?['吃一碗燕麦酸奶','即食燕麦拌上酸奶就好。没备餐？手边的早餐也可以。']:['好好吃一顿饭','没带饭就点份喜欢的盖饭，加点蔬菜。今天不必称重。'],
      sleep:['给今晚留点时间','把睡前提醒调早 15 分钟，到点就收起手机。'],
      listen:['听一小段就好',`放一段${fun}，坐下来享受自己的时间。`],
      walk:['散步听一段',`仅在没有不适时，找个安全的地方轻松走走，听听${fun}。随时可以停。`],
      rest:['今天安心休息','放下训练计划，给自己留点恢复时间。不用补练。']};
    const options=C.suggestions(state,s,h),pts=C.points(r),auto=C.logged(r),warn=C.summary(state,s).symptoms||r.mood==='stop';
    showing=options[pick%options.length];
    const [title,desc]=tasks[showing],gap=g.earned.filter(d=>d<s).at(-1);
    const hello=pts?'今天就到这里':gap&&gap<C.addDays(s,-6)?'欢迎回来':h<11?'早上好':h<18?'下午好':'晚上好';
    const date=new Date(s+'T12:00:00'),week=['周日','周一','周二','周三','周四','周五','周六'][date.getDay()];
    const stamp=`<svg viewBox="0 0 72 72" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 25c-9-12 5-19 10-8m16 0c6-11 19-3 10 8M17 32c1-14 37-19 40 0l3 19c1 13-49 13-48 0z"/><path d="M29 14c0-6-4-9-9-9 0 7 4 9 9 9m0 0c3-7 10-9 15-7-3 6-9 8-15 7"/><path d="M33 43h6l-3 3zm3 3v4m-5 0q5 4 10 0"/>${pts?'<path d="M23 35q3-4 6 0m14 0q3-4 6 0"/>':'<path d="M26 34v2m20-2v2"/>'}<path d="m21 51 5 4m25-4-5 4"/></g></svg>`;
    return `<section class="journal journey" aria-label="今日日常手记">
    <div class="journal-date"><span><time datetime="${s}">${date.getMonth()+1}月${date.getDate()}日</time><span class="date-divider">/</span>${week}</span><span class="journal-edition">日常手记 <span aria-hidden="true">NO. 01</span></span></div>
    <header class="journal-intro"><div><p class="journal-hello">${hello}${pts?'，已经很好了。':'，按自己的节奏来。'}</p><h1>${pts?'今天的小事，<br>就到这里。':'今天，<br>只做一件事。'}</h1></div><div class="journal-side-note"><span class="phase-dot" aria-hidden="true"></span>${C.STAGES[C.activePhase(state)]}<p>活动 / 饮食 / 恢复</p></div></header>
    <div class="journal-grid"><div class="journal-main">
    <section class="mood-section" aria-labelledby="mood-heading"><div class="section-caption"><span class="journal-label" id="mood-heading">现在感觉怎么样？</span><span class="section-aside">跟着身体的状态来</span></div><div class="moods" role="group" aria-label="现在的状态">${Object.entries(moods).map(([k,v])=>`<button data-j="mood" data-value="${k}" aria-pressed="${r.mood===k}"><span class="mood-dot mood-${k}" aria-hidden="true"></span>${v}</button>`).join('')}</div></section>
    ${warn?`<div class="notice journal-warning">${r.mood==='stop'?'今天先停下来，按个人行动计划处理。':C.review(state,s).text} <button data-action="safety">停止与求助条件 →</button></div>`:''}
    <section class="journal-task" aria-label="今天的一件小事"><div class="section-caption"><p class="journal-label"><span class="task-index">01</span> / ${pts?'今日已记下':'今日小事'}</p>${!pts&&options.length>1?'<button class="text-btn" data-j="swap">换一件 <span aria-hidden="true">↗</span></button>':''}</div>
    <div class="one-thing" aria-live="polite">${pts?`<span class="win">✓ 今日 +${pts} XP</span><h2>${auto?'今天已经记过了':pts===5?'做了一点，<br>也算数。':r.step?.task==='rest'?'休息，也是<br>照顾自己。':'今天的小事<br>完成了。'}</h2><p>${auto?'从当天的饮食、活动或休息记录自动计入，不用重复打卡。':`这周已经有 ${g.weekDays.length} 天照顾了自己。明天见，不用加练。`}</p>`:`<h2>${title}</h2><p>${desc}</p>`}</div>
    ${pts?`<div class="journal-complete"><a class="solid-link" href="#growth">看看本周变化 <span aria-hidden="true">↗</span></a>${auto?`<a href="#today?date=${s}">查看原记录</a>`:''}${r.step?'<button class="text-btn" data-j="undo">撤销手动打卡</button>':''}</div>`:`<div class="finish"><button class="primary" data-j="done" data-value="10"><span>${showing==='rest'?'决定休息':'完成了'}</span><span class="button-score">+10 XP <span aria-hidden="true">↗</span></span></button>${showing==='rest'?'':'<button data-j="done" data-value="5">做了一点 <span class="partial-score">+5</span></button>'}</div>`}
    <p class="task-footnote">一天一件就好，中断也不会清零。</p></section></div>
    <aside class="journal-rail" aria-label="伙伴与日常入口"><a class="companion-stamp portrait" href="#buddy" aria-label="看看伙伴小满，等级 ${g.level}"><span class="companion-drawing">${stamp}</span><span class="companion-copy"><span class="companion-label">小满和你一起</span><strong>慢慢来，也在长大。</strong><span class="companion-progress"><span>Lv.${g.level} · ${names[Math.min(4,g.level-1)]}</span><span>${g.xp%50} / 50 XP</span></span><span class="companion-meter" aria-hidden="true"><i style="width:${g.xp%50*2}%"></i></span></span><span class="companion-arrow" aria-hidden="true">↗</span></a>
    <section class="journal-links" aria-labelledby="daily-more"><div class="section-caption"><h2 id="daily-more" class="journal-label">也可以，从这里开始</h2><span class="section-aside" aria-hidden="true">02 — 04</span></div><a href="#today?date=${s}&section=meals"><span class="link-number" aria-hidden="true">02</span><span>今天吃什么<small>三餐安排 · 简单吃好</small></span><span class="link-arrow" aria-hidden="true">↗</span></a><a href="#today?date=${s}&section=recovery"><span class="link-number" aria-hidden="true">03</span><span>记一下状态<small>身体感受 · 留个记录</small></span><span class="link-arrow" aria-hidden="true">↗</span></a><a href="#today?date=${s}"><span class="link-number" aria-hidden="true">04</span><span>完整日程<small>活动与训练 · 按需展开</small></span><span class="link-arrow" aria-hidden="true">↗</span></a></section></aside></div>
    <div class="journal-bottom"><p>${C.activePhase(state)==='prep'?'仅保留无不适的日常活动，正式训练前先与医生确认。':'按状态安排，不为经验加量。'}${C.summary(state,s).fatigue?' 近期恢复不足，优先休息。':''}</p><div><button data-action="safety" class="text-btn">安全须知 ↗</button><button data-action="mobile" class="text-btn">手机与离线 ↗</button></div></div></section>`;
  }
  const title=(v,sub)=>`<header class="welcome"><div class="eyebrow">${({'我的成长':'02 / 成长记录','小满的草地':'03 / 伙伴时光','探索':'04 / 按需翻阅','我的':'05 / 关于自己'})[v]||'小满日常'}</div><h1>${v}</h1><p>${sub}</p></header>`;
  function chart(label,unit,data){
    const rows=data.slice(-12),last=rows.at(-1),values=rows.map(r=>r[1]),min=Math.min(...values),max=Math.max(...values);
    const coords=rows.map(([,v],i)=>`${10+280*i/Math.max(1,rows.length-1)},${max===min?39:68-58*(v-min)/(max-min)}`);
    return `<article class="panel chart"><div class="row"><h3>${label}</h3><b>${last?`${last[1]} ${unit}`:'还没有记录'}</b></div>${rows.length<2?`<p>${last?last[0]+' · 再记一次就能看到趋势':'从第一次实际记录开始，没记的日子留白。'}</p>`:`<svg role="img" aria-label="${label}趋势" viewBox="0 0 300 80"><path d="M10 10H290M10 39H290M10 68H290" stroke="var(--line)"/><polyline points="${coords.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="3"/>${coords.map((a,i)=>`<circle cx="${a.split(',')[0]}" cy="${a.split(',')[1]}" r="4" fill="var(--accent)"><title>${rows[i].join(' · ')}</title></circle>`).join('')}</svg><div class="row muted small"><span>${rows[0].join(' · ')}</span><span>${last[0]}</span></div><details class="teach"><summary>最近 ${rows.length} 次记录</summary>${rows.map(([d,n])=>`<p>${d}　${n} ${unit}</p>`).join('')}</details>`}</article>`;
  }
  function growth(){
    const state=getState(),s=today(),g=C.progress(state,s),stats=C.summary(state,s);
    const rows=Object.entries(state.days).filter(([d])=>d<=s).sort(([a],[b])=>a.localeCompare(b));
    const series=k=>rows.filter(([,r])=>Number(r[k])>0).map(([d,r])=>[d,Number(r[k])]);
    const groups=new Map();
    for(const [d,r] of rows)for(const [id,e] of Object.entries(r.exercises||{})){
      const best=Math.max(0,...Object.values(e.sets).filter(x=>x.done&&/^\d{1,3}$/.test(x.value)).map(x=>Number(x.value)));
      if(!best||!e.load?.trim()||!['fullA','fullB'].includes(r.snapshot?.key)||!r.snapshot.items.some(i=>i.id===id))continue;
      const key=`${D.exercises[id].title.split('（')[0]} · ${e.load.trim()}`;
      if(!groups.has(key))groups.set(key,[]);groups.get(key).push([d,best]);
    }
    const week=C.week(s),days=g.weekDays.length;
    return `${title('我的成长','每一笔都是实际记录。体重和腰围不计分。')}
    <div class="panel week-report"><div class="row"><h2>本周照顾自己 <strong>${days}</strong> 天</h2><small>心愿 ${goal(state)} 天 · 不用补签</small></div>
    <div class="week-dots">${week.map((d,i)=>`<span>${'一二三四五六日'[i]}<b class="${g.weekDays.includes(d)?'marked':''}">${g.weekDays.includes(d)?'✓':d===s?'今':'·'}</b></span>`).join('')}</div>
    <p>${stats.symptoms||stats.fatigue?C.review(state,s).text:days>=goal(state)?'这周的心愿达成了。留点时间做喜欢的事吧。':days?'已经有了自己的节奏。下次选最不费力的那件就好。':'还没有记录，今天从一件小事开始就好。'} 本周 +${g.weekDays.reduce((n,d)=>n+C.points(state.days[d]),0)} XP。</p></div>
    <div class="two-col section body-charts">${chart('腰围','cm',series('waist'))+chart('晨重','kg',series('weight'))}</div>
    <div class="section"><h2>力量表现</h2><p class="section-note">按记录次序显示同动作、同负荷描述的单组最高次数。只计新版力量课已勾选的纯数字次数。</p><div class="two-col">${[...groups].map(([k,data])=>chart(esc(k),'次',data)).join('')||'<p class="panel">有了动作版本、负荷和次数，就能在这里对照。</p>'}</div></div>
    <div class="flow section"><span class="small muted">照片对比暂未加入；目前不读取或保存照片。</span><a href="#today?date=${s}&section=recovery">记录身体数据</a><a href="#records">记录与复盘 →</a></div>`;
  }
  function buddy(){
    const state=getState(),s=today(),g=C.progress(state,s),next=30*(g.claimed.length+1)-g.xp;
    const badges=[[g.earned.length>0,'初次见面','第一次行动'],[g.earned.length>=3,'常来坐坐','累计 3 天'],[g.earned.some(d=>state.days[d].step?.task==='rest'||state.days[d].checks?.activity),'留白','记下活动或休息'],[g.earned.length>=12,'小森林','累计 12 天']];
    return title('小满的草地',`一起走过 ${g.earned.length} 天 · 累计 ${g.xp} XP`)+`<div class="daily-grid">${portrait(g,C.points(state.days[s]))}<article class="panel stack gift"><div class="eyebrow">留一点期待 / 我的奖励</div><h2>${esc(reward(state))}</h2><p>每 30 XP 换一次自己定的小奖励，每天最多一次。兑换只做记录，不会花钱或影响等级。</p><button class="primary" data-j="claim" ${g.canClaim?'':'disabled'}>${g.canClaim?'领取我的奖励':state.days[s]?.gift?'今天已经领过了':`再攒 ${next} XP`}</button> <a href="#me">改奖励</a><p class="muted">每天最多 10 XP。每 50 XP 升一级，前五级会长出新装饰。中断不清零，等级不改变训练阶段。</p></article></div>
    <div class="badges section">${badges.map(([yes,k,v])=>`<div class="panel ${yes?'earned':''}"><b>${yes?'✦':'◇'} ${k}</b><p>${v}</p></div>`).join('')}</div>
    ${g.claimed.length?`<details class="teach"><summary>已领取 ${g.claimed.length} 次</summary>${g.claimed.reverse().map(d=>`<p>${d} · ${esc(state.days[d].gift)}</p>`).join('')}</details>`:''}`;
  }
  function explore(){
    const s=today();return title('探索','需要的时候，再打开详细计划。')+`<div class="paths">${[[`today?date=${s}&section=meals`,'今天吃什么','每餐可换标准餐、偷懒餐或外卖'],['week','一周安排','按天看日程、调整饭量与采购'],[`today?date=${s}`,'完整日程','活动、休息与阶段安排'],['library','动作与知识','动作示范、关键帧和器材说明']].map(([href,k,v],i)=>`<a href="#${href}" class="path-entry"><span class="path-number" aria-hidden="true">0${i+1}</span><div><h2>${k}</h2><p>${v}</p></div><span class="path-arrow" aria-hidden="true">↗</span></a>`).join('')}</div>`;
  }
  function me(){
    const state=getState(),s=today();return title('我的','目标可以随时改，少一天也不扣分。')+`<div class="two-col personal-layout"><div class="panel stack"><div class="eyebrow">01 / 留给自己</div><h2>我的小心愿</h2><label class="field">每周照顾自己<select id="goal">${Array.from({length:7},(_,i)=>`<option value="${i+1}" ${i+1===goal(state)?'selected':''}>${i+1} 天</option>`).join('')}</select></label>
    <label class="field">每攒 30 XP，奖励自己<input id="reward" maxlength="36" value="${esc(reward(state))}"></label><label class="field">放松时想听什么？<input id="fun" maxlength="36" placeholder="喜欢的播客、小说或歌单" value="${esc(state.prefs.fun)}"></label><button class="primary" data-j="prefs">保存心愿</button></div>
    <div class="panel stack"><div class="eyebrow">02 / 随时翻看</div><h2>自己的记录</h2><div class="personal-links"><a href="#today?date=${s}&section=recovery">记体重、腰围和恢复 →</a><p><a href="#records">记录与复盘 · 历史日程 →</a></p><p><a href="#buddy">伙伴与奖励 →</a></p></div><div class="flow"><button data-action="export">导出备份</button><button data-action="import">导入备份</button></div><p class="muted">JSON 包含健康记录、心愿和奖励，不含照片。不同网址和设备不会自动同步。</p><button data-action="mobile">手机与离线</button></div></div>`;
  }
  function click(b){
    const state=getState(),s=today(),key=b.dataset.j,value=b.dataset.value,r=state.days[s]||{};
    if(['mood','done','undo','swap'].includes(key)&&drawn!==s){render();notify('日期已切换，请重新选择。');return;}
    if(key==='swap'){pick++;render();return;}
    if(key==='prefs'){
      const word=$('#reward').value.trim(),fun=$('#fun').value.trim();
      if(!word){notify('写一个喜欢的小奖励吧。');return;}
      state.prefs.goal=Number($('#goal').value);state.prefs.reward=word;
      if(fun)state.prefs.fun=fun;else delete state.prefs.fun;
    }else{
      if(key==='mood'){r.mood=value;pick=0;}
      else if(key==='done'){
        if(C.points(r)||!C.suggestions(state,s,new Date().getHours()).includes(showing)){render();return;}
        if(![5,10].includes(Number(value)))return;
        r.step={task:showing,points:Number(value)};
      }else if(key==='undo'){delete r.step;pick=0;}
      else if(key==='claim'){if(!C.progress(state,s).canClaim)return;r.gift=reward(state);}
      else return;
      state.days[s]=r;
    }
    const ok=save();render();
    if(!ok)notify('仅临时记下，请导出备份。');
    else if(key==='prefs')notify('心愿已保存。');
    else if(key==='claim')notify('已记下奖励，好好享受吧。');
  }
  return {daily,growth,buddy,explore,me,click};
};
